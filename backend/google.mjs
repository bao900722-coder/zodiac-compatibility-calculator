// Google sign-in: readiness, the authorization redirect with a 10-minute
// one-time browser-bound state, the atomic callback consume, /api/auth/me
// and logout. Every failure lands the browser on /?sign_in=failed, which the
// home page renders as a plain sign-in-failed hint.
import { errors, jsonResponse, redirect, sha256Hex, sameOrigin, rateLimit, visitorHash } from "./util.mjs";
import { currentSession, createSession, destroySession, sessionSetCookie, sessionClearCookie } from "./session.mjs";

export function signInReady(env) {
  return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
}

// GET /api/auth/config — the readiness the header and pricing page render
// from; it stays a read-only probe.
export function handleAuthConfig(env) {
  return jsonResponse({ sign_in_ready: signInReady(env) });
}

const OAUTH_STATE_TTL_MS = 10 * 60 * 1000;

function browserHash(request) {
  const ip = request.headers.get("cf-connecting-ip") || "";
  return sha256Hex(`${ip}|${request.headers.get("user-agent") || ""}`);
}

// GET /api/auth/google/start — a browser is sent to Google when configured,
// and to a redirect that lands on the home page's not-set-up hint when not;
// scripts get the 409 JSON.
export async function handleGoogleStart(request, env) {
  const wantsHtml = /text\/html/i.test(request.headers.get("accept") || "");
  if (!signInReady(env)) {
    return wantsHtml ? redirect("/?sign_in=google_auth_not_configured") : errors.google();
  }
  const allowed = await rateLimit(env, {
    scope: "visitor",
    subject: visitorHash(request),
    operation: "auth_google_start",
    windowMs: 60000,
    limit: 10,
  });
  if (!allowed) return errors.rate();
  const url = new URL(request.url);
  const stateBytes = new Uint8Array(24);
  crypto.getRandomValues(stateBytes);
  let state = "";
  for (const byte of stateBytes) state += byte.toString(16).padStart(2, "0");
  await env.DB.prepare(
    `INSERT OR REPLACE INTO oauth_states (state_hash, browser_hash, expires_at) VALUES (?1, ?2, ?3)`
  ).bind(sha256Hex(state), browserHash(request), Date.now() + OAUTH_STATE_TTL_MS).run();
  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.searchParams.set("client_id", env.GOOGLE_CLIENT_ID);
  authUrl.searchParams.set("redirect_uri", `${url.origin}/api/auth/google/callback`);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", "openid email");
  authUrl.searchParams.set("state", state);
  return redirect(authUrl.toString());
}

// GET /api/auth/google/callback — consume the state atomically, exchange the
// code, verify sub + email_verified, upsert the account, open a session.
export async function handleGoogleCallback(request, env) {
  const fail = () => redirect("/?sign_in=failed");
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  if (!code || !state) return fail();
  const stateRow = await env.DB.prepare(
    `DELETE FROM oauth_states WHERE state_hash = ?1 AND expires_at > ?2 RETURNING browser_hash`
  ).bind(sha256Hex(state), Date.now()).first();
  if (!stateRow || stateRow.browser_hash !== browserHash(request)) return fail();
  let userInfo = null;
  try {
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: env.GOOGLE_CLIENT_ID,
        client_secret: env.GOOGLE_CLIENT_SECRET,
        redirect_uri: `${url.origin}/api/auth/google/callback`,
        grant_type: "authorization_code",
      }),
    });
    if (!tokenResponse.ok) return fail();
    const tokens = await tokenResponse.json();
    if (!tokens?.access_token) return fail();
    const profileResponse = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { authorization: `Bearer ${tokens.access_token}` },
    });
    if (!profileResponse.ok) return fail();
    userInfo = await profileResponse.json();
  } catch {
    return fail();
  }
  if (!userInfo?.sub || userInfo.email_verified !== true || !userInfo.email) return fail();
  await env.DB.prepare(
    `INSERT INTO accounts (id, google_sub, verified_email, created_at)
     VALUES (?1, ?2, ?3, ?4)
     ON CONFLICT (google_sub) DO UPDATE SET verified_email = ?3`
  ).bind(crypto.randomUUID(), userInfo.sub, userInfo.email, new Date().toISOString()).run();
  const session = await createSession(env, { userSub: userInfo.sub, userEmail: userInfo.email });
  const response = redirect("/");
  response.headers.append("set-cookie", sessionSetCookie(session.token, session.expiresAt));
  return response;
}

// GET /api/auth/me — read-only; answers from the shipsite_session cookie.
export async function handleMe(request, env) {
  const session = await currentSession(env, request);
  if (!session) return errors.session();
  return jsonResponse({ email: session.userEmail }, 200, { "cache-control": "private, no-store" });
}

// POST /api/auth/logout — same-origin browser writes only; 204 even without
// a session.
export async function handleLogout(request, env) {
  if (!sameOrigin(request)) return errors.origin();
  const allowed = await rateLimit(env, {
    scope: "visitor",
    subject: visitorHash(request),
    operation: "auth_logout",
    windowMs: 60000,
    limit: 20,
  });
  if (!allowed) return errors.rate();
  await destroySession(env, request);
  const response = new Response(null, { status: 204 });
  response.headers.append("set-cookie", sessionClearCookie());
  return response;
}

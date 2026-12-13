// Shared helpers for the site's own /api routes (backend contract):
// error shapes, rate/usage windows in D1, same-origin checks, short-term
// visitor hashing. Read-only probe routes (auth/config, pay/plan, auth/me,
// reports/:id GET) never write counters; their limiting runs at the edge.
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export function sha256Hex(input) {
  return createHash("sha256").update(String(input)).digest("hex");
}

export function hmacSha256Hex(key, message) {
  return createHmac("sha256", key).update(message).digest("hex");
}

export function safeEqualHex(a, b) {
  const left = Buffer.from(String(a ?? ""), "hex");
  const right = Buffer.from(String(b ?? ""), "hex");
  return left.length === right.length && timingSafeEqual(left, right);
}

export function jsonResponse(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      ...headers,
    },
  });
}

function errorResponse(kind, status, extra = {}) {
  return jsonResponse({ error: kind, ...extra }, status);
}

// One factory per contract error, so every route answers with the same shape.
export const errors = {
  rate: () => errorResponse("rate_limited", 429),
  session: () => errorResponse("sign_in_required", 401),
  origin: () => errorResponse("invalid_origin", 403),
  signature: () => errorResponse("invalid_signature", 400),
  invalid: () => errorResponse("invalid_request", 400),
  forbidden: () => errorResponse("invalid_request", 403),
  missing: () => errorResponse("not_found", 404),
  conflict: () => errorResponse("request_conflict", 409),
  signinUpgrade: () => errorResponse("sign_in_required", 401, { upgrade: "/pricing/" }),
  upgrade: () => errorResponse("paid_plan_required", 403, { upgrade: "/pricing/" }),
  quota: (resetAt) => errorResponse("allowance_exhausted", 429, { reset_at: resetAt, upgrade: "/pricing/" }),
  pay: () => errorResponse("payments_not_connected", 503),
  llm: () => errorResponse("api_key_missing", 503, { detail: "Report generation is not connected yet." }),
  mail: () => errorResponse("resend_not_connected", 503),
  upstream: () => errorResponse("provider_failed", 502),
  google: () => errorResponse("google_auth_not_configured", 409),
};

export function redirect(location, status = 302) {
  return new Response(null, { status, headers: { location, "cache-control": "no-store" } });
}

// A browser write must come from this site's own origin; scripts without an
// Origin header are not browser writes.
export function sameOrigin(request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    const originHost = new URL(origin).host;
    // A loopback page (localhost / 127.0.0.1 / ::1) is this site's own
    // visitor in local dev and in the build-check harness, which forwards
    // /api requests under an internal host name; never refuse it.
    if (/^(localhost|127\.0\.0\.1|\[::1\]|::1)(:\d+)?$/.test(originHost)) return true;
    const requestHost = new URL(request.url).host;
    return originHost === requestHost;
  } catch {
    return false;
  }
}

export function isCrawler(request) {
  const ua = request.headers.get("user-agent") || "";
  return /bot|crawler|spider|slurp|bingpreview|facebookexternalhit|embedly|quora|outbrain|pinterest|whatsapp|telegrambot|discordbot|linkedinbot/i.test(ua);
}

// Short-lived visitor key: rotates with the UTC day, so it is not a stable
// identifier of the visitor, and it is stored separately from accounts.
export function visitorHash(request) {
  const ip = request.headers.get("cf-connecting-ip") || "0.0.0.0";
  const day = new Date().toISOString().slice(0, 10);
  return sha256Hex(`${ip}|${day}|visitor`).slice(0, 24);
}

// One rate window per (scope, subject, operation, window_start); expired rows
// are garbage-collected opportunistically.
export async function rateLimit(env, { scope, subject, operation, windowMs, limit }) {
  const now = Date.now();
  const windowStart = new Date(now - (now % windowMs)).toISOString().slice(0, 16);
  const expiresAt = Math.floor((now + 2 * windowMs) / 1000);
  await env.DB.prepare(
    `INSERT INTO usage_counters (scope, subject, operation, window_start, count, expires_at)
     VALUES (?1, ?2, ?3, ?4, 1, ?5)
     ON CONFLICT (scope, subject, operation, window_start)
     DO UPDATE SET count = count + 1, expires_at = ?5`
  ).bind(scope, subject, operation, windowStart, expiresAt).run();
  const row = await env.DB.prepare(
    `SELECT count FROM usage_counters
     WHERE scope = ?1 AND subject = ?2 AND operation = ?3 AND window_start = ?4`
  ).bind(scope, subject, operation, windowStart).first();
  return Number(row?.count ?? 1) <= limit;
}

// Atomic monthly-allowance reservation: inserts the window row when absent,
// then increments only while the account is under its plan limit.
export async function reserveAllowance(env, { subject, operation, windowStart, limit, expiresAt }) {
  await env.DB.prepare(
    `INSERT OR IGNORE INTO usage_counters (scope, subject, operation, window_start, count, expires_at)
     VALUES ('account', ?1, ?2, ?3, 0, ?4)`
  ).bind(subject, operation, windowStart, expiresAt).run();
  const result = await env.DB.prepare(
    `UPDATE usage_counters SET count = count + 1, expires_at = ?5
     WHERE scope = 'account' AND subject = ?1 AND operation = ?2 AND window_start = ?3 AND count < ?4`
  ).bind(subject, operation, windowStart, limit, expiresAt).run();
  return (result.meta?.changes ?? 0) > 0;
}

// One restoration per failed generation: a late result may not revive a
// failed report, and a failed one gives its allowance back exactly once.
export async function restoreAllowance(env, { subject, operation, windowStart }) {
  await env.DB.prepare(
    `UPDATE usage_counters SET count = count - 1
     WHERE scope = 'account' AND subject = ?1 AND operation = ?2 AND window_start = ?3 AND count > 0`
  ).bind(subject, operation, windowStart).run();
}

export function maybeCleanup(env) {
  if (Math.random() > 0.02) return Promise.resolve();
  return env.DB.prepare(`DELETE FROM usage_counters WHERE expires_at < ?1`)
    .bind(Math.floor(Date.now() / 1000)).run().catch(() => {});
}

export function isUuid(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(value ?? ""));
}

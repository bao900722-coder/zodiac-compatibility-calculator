// Unified sessions: the standard shipsite_sessions table (id, token_hash =
// SHA-256 of the token, user_sub, user_email, expires_at as an ISO time) and
// its shipsite_session cookie (Secure, HttpOnly, SameSite=Lax).
import { sha256Hex } from "./util.mjs";

export const SESSION_COOKIE = "shipsite_session";

function readCookie(request, name) {
  const header = request.headers.get("cookie") || "";
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return rest.join("=");
  }
  return null;
}

export function newSessionToken() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function currentSession(env, request) {
  const token = readCookie(request, SESSION_COOKIE);
  if (!token || !/^[A-Za-z0-9_-]{20,128}$/.test(token)) return null;
  const row = await env.DB.prepare(
    `SELECT id, user_sub, user_email, expires_at FROM shipsite_sessions WHERE token_hash = ?1`
  ).bind(sha256Hex(token)).first();
  if (!row) return null;
  const expiresAt = Date.parse(row.expires_at);
  if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) return null;
  return { id: row.id, userSub: row.user_sub, userEmail: row.user_email, expiresAt };
}

const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export async function createSession(env, { userSub, userEmail }) {
  const token = newSessionToken();
  const expiresAt = Date.now() + SESSION_TTL_MS;
  await env.DB.prepare(
    `INSERT INTO shipsite_sessions (id, token_hash, user_sub, user_email, expires_at)
     VALUES (?1, ?2, ?3, ?4, ?5)`
  ).bind(crypto.randomUUID(), sha256Hex(token), userSub, userEmail, new Date(expiresAt).toISOString()).run();
  return { token, expiresAt };
}

export async function destroySession(env, request) {
  const token = readCookie(request, SESSION_COOKIE);
  if (!token) return;
  await env.DB.prepare(`DELETE FROM shipsite_sessions WHERE token_hash = ?1`)
    .bind(sha256Hex(token)).run();
}

export function sessionSetCookie(token, expiresAt) {
  return `${SESSION_COOKIE}=${token}; Path=/; Secure; HttpOnly; SameSite=Lax; Expires=${new Date(expiresAt).toUTCString()}`;
}

export function sessionClearCookie() {
  return `${SESSION_COOKIE}=; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=0`;
}

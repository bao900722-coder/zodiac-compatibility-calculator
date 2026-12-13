// POST /api/_site/contact — the contact form's store: same-origin browser
// writes, three per visitor hour, one message row per valid submission, and
// the confirmation only after the row is in D1. Each row carries the page
// path and a payload object (name, email, message) so the owner's inbox
// reader gets the whole message.
import { errors, jsonResponse, sameOrigin, rateLimit, visitorHash } from "./util.mjs";

const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]+[^\s@]*\.[^\s@]{2,}$/;

export async function handleContactPost(request, env) {
  if (!sameOrigin(request)) return errors.origin();
  const allowed = await rateLimit(env, {
    scope: "visitor",
    subject: visitorHash(request),
    operation: "contact_visitor",
    windowMs: 3600000,
    limit: 3,
  });
  if (!allowed) return errors.rate();
  let body;
  try {
    body = await request.json();
  } catch {
    return errors.invalid();
  }
  const name = String(body?.name ?? "").trim().slice(0, 120);
  const email = String(body?.email ?? "").trim();
  const message = String(body?.message ?? "").trim();
  const path = String(body?.path ?? "").trim();
  if (!EMAIL_RE.test(email) || email.length > 254 || message.length < 1 || message.length > 4000) {
    return errors.invalid();
  }
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  const id = "msg_" + Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  await env.DB.prepare(
    `INSERT INTO shipsite_contact_messages (id, path, payload, created_at) VALUES (?1, ?2, ?3, ?4)`
  ).bind(
    id,
    path.startsWith("/") ? path.slice(0, 200) : "",
    JSON.stringify({ name, email, message }),
    new Date().toISOString()
  ).run();
  return jsonResponse({ ok: true });
}

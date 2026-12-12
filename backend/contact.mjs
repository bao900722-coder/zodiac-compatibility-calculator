// POST /api/_site/contact — the contact form's store: same-origin browser
// writes, three per visitor hour, one message row per valid submission, and
// the confirmation only after the row is in D1.
import { errors, jsonResponse, sameOrigin, rateLimit, visitorHash } from "./util.mjs";

const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/;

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
  const email = String(body?.email ?? "").trim();
  const message = String(body?.message ?? "").trim();
  if (!EMAIL_RE.test(email) || email.length > 254 || message.length < 1 || message.length > 4000) {
    return errors.invalid();
  }
  await env.DB.prepare(
    `INSERT INTO shipsite_contact_messages (id, email, message, created_at) VALUES (?1, ?2, ?3, ?4)`
  ).bind(crypto.randomUUID(), email, message, new Date().toISOString()).run();
  return jsonResponse({ accepted: true });
}

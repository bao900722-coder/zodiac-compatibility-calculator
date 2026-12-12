// Deep-dive report generation: allowance-reserved, request-key deduped,
// lease-held LLM generation through the owner's key (Gemini Flash via its
// OpenAI-compatible endpoint), with email delivery of the logged-in link.
// While no session can exist (sign-in not configured) every route answers
// the honest auth state without consuming anything.
import {
  errors, jsonResponse, sameOrigin, rateLimit, visitorHash,
  reserveAllowance, restoreAllowance, sha256Hex,
} from "./util.mjs";
import { currentSession } from "./session.mjs";
import { TIERS, monthWindowStart, nextMonthBoundaryIso } from "./pay.mjs";

const SIGNS = [
  "aries", "taurus", "gemini", "cancer", "leo", "virgo",
  "libra", "scorpio", "sagittarius", "capricorn", "aquarius", "pisces",
];
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LEASE_MS = 180 * 1000;

function monthWindow() {
  return monthWindowStart();
}

function llmConfig(env) {
  const baseUrl = String(env.LLM_BASE_URL || "https://generativelanguage.googleapis.com/v1beta/openai").replace(/\/+$/, "");
  const model = String(env.LLM_MODEL || "gemini-flash-latest");
  return { key: env.LLM_API_KEY || "", baseUrl, model };
}

const SYSTEM_PROMPT = [
  "You write zodiac compatibility deep-dive reports for a consumer astrology site, for entertainment only.",
  "Write in English, about 1500 words, warm and plain: how the two signs relate, what works, what rubs, and practical advice for the pair.",
  "Never give medical, financial or legal advice, never claim scientific fact, and say nothing about the readers' ages or identities.",
].join(" ");

async function entitlementFor(env, userSub) {
  const row = await env.DB.prepare(
    `SELECT tier, status FROM pay_entitlements WHERE user_sub = ?1`
  ).bind(userSub).first();
  if (row && row.status === "active" && row.tier && TIERS[row.tier]) return row.tier;
  return "free";
}

async function monthUsage(env, userSub, window) {
  const row = await env.DB.prepare(
    `SELECT count FROM usage_counters
     WHERE scope = 'account' AND subject = ?1 AND operation = 'reports_month' AND window_start = ?2`
  ).bind(userSub, window).first();
  return Number(row?.count ?? 0);
}

// POST /api/reports — 10/min per visitor, then 5/min per account; the same
// account + request key returns the original report without regenerating.
export async function handleReportsPost(request, env, ctx) {
  if (!sameOrigin(request)) return errors.origin();
  const visitorAllowed = await rateLimit(env, {
    scope: "visitor", subject: visitorHash(request), operation: "reports_visitor", windowMs: 60000, limit: 10,
  });
  if (!visitorAllowed) return errors.rate();
  const session = await currentSession(env, request);
  if (!session) return errors.signinUpgrade();
  const accountAllowed = await rateLimit(env, {
    scope: "account", subject: session.userSub, operation: "reports_account", windowMs: 60000, limit: 5,
  });
  if (!accountAllowed) return errors.rate();
  let body;
  try {
    body = await request.json();
  } catch {
    return errors.invalid();
  }
  const { a, b, key } = body ?? {};
  if (!SIGNS.includes(a) || !SIGNS.includes(b) || !UUID_RE.test(key)) return errors.invalid();
  const tier = await entitlementFor(env, session.userSub);
  const limit = TIERS[tier].reportsPerMonth;
  if (!limit) return errors.upgrade();
  const window = monthWindow();
  const digest = sha256Hex(`${a}|${b}`);
  const existing = await env.DB.prepare(
    `SELECT id, status, input_digest FROM reports WHERE account_id = ?1 AND request_key = ?2`
  ).bind(session.userSub, key).first();
  if (existing) {
    if (existing.input_digest !== digest) return errors.conflict();
    return jsonResponse({ id: existing.id, status: existing.status }, 200, { "cache-control": "private, no-store" });
  }
  const { key: llmKey } = llmConfig(env);
  if (!llmKey) return errors.llm();
  const reserved = await reserveAllowance(env, {
    subject: session.userSub,
    operation: "reports_month",
    windowStart: window,
    limit,
    expiresAt: Math.floor(Date.now() / 1000) + 40 * 24 * 3600,
  });
  if (!reserved) return errors.quota(nextMonthBoundaryIso());
  const id = crypto.randomUUID();
  try {
    await env.DB.prepare(
      `INSERT INTO reports (id, account_id, request_key, input_digest, window_start, status, lease_until, created_at)
       VALUES (?1, ?2, ?3, ?4, ?5, 'pending', ?6, ?7)`
    ).bind(id, session.userSub, key, digest, window, Date.now() + LEASE_MS, Date.now()).run();
  } catch {
    const raced = await env.DB.prepare(
      `SELECT id, status FROM reports WHERE account_id = ?1 AND request_key = ?2`
    ).bind(session.userSub, key).first();
    if (raced) return jsonResponse({ id: raced.id, status: raced.status }, 200, { "cache-control": "private, no-store" });
    return errors.conflict();
  }
  ctx?.waitUntil?.(generateReport(env, { id, a, b, window, userSub: session.userSub }));
  return jsonResponse({ id, status: "pending" }, 200, { "cache-control": "private, no-store" });
}

async function generateReport(env, { id, a, b, window, userSub }) {
  const { key, baseUrl, model } = llmConfig(env);
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: `Write the full compatibility deep dive for the pair ${cap(a)} and ${cap(b)}.` },
        ],
        temperature: 0.8,
      }),
    });
    if (!response.ok) throw new Error(`llm_status_${response.status}`);
    const data = await response.json();
    const text = data?.choices?.[0]?.message?.content;
    if (typeof text !== "string" || !text.trim()) throw new Error("llm_empty");
    await env.DB.prepare(
      `UPDATE reports SET status = 'ready', text = ?2, lease_until = NULL WHERE id = ?1 AND status = 'pending'`
    ).bind(id, text).run();
  } catch (error) {
    console.error("report_generation_failed", error);
    await env.DB.prepare(
      `UPDATE reports SET status = 'failed', lease_until = NULL WHERE id = ?1 AND status = 'pending'`
    ).bind(id).run();
    await restoreAllowance(env, { subject: userSub, operation: "reports_month", windowStart: window });
  }
}

// GET /api/reports/:id — read-only, owner account only, never regenerates.
export async function handleReportGet(request, env, id) {
  const session = await currentSession(env, request);
  if (!session) return errors.session();
  const row = await env.DB.prepare(
    `SELECT status, text FROM reports WHERE id = ?1 AND account_id = ?2`
  ).bind(id, session.userSub).first();
  if (!row) return errors.missing();
  return jsonResponse(
    { status: row.status, text: row.text ?? null },
    200,
    { "cache-control": "private, no-store" },
  );
}

// POST /api/reports/:id/email — one delivery per report; only the logged-in
// report link is sent, never the text.
export async function handleReportEmail(request, env, id) {
  if (!sameOrigin(request)) return errors.origin();
  const session = await currentSession(env, request);
  if (!session) return errors.session();
  const allowed = await rateLimit(env, {
    scope: "account", subject: session.userSub, operation: "report_email", windowMs: 3600000, limit: 3,
  });
  if (!allowed) return errors.rate();
  const row = await env.DB.prepare(
    `SELECT status, delivery_state FROM reports WHERE id = ?1 AND account_id = ?2`
  ).bind(id, session.userSub).first();
  if (!row) return errors.missing();
  if (row.delivery_state === "sent") return jsonResponse({ sent: true }, 200, { "cache-control": "private, no-store" });
  if (row.status !== "ready") return errors.conflict();
  const resendKey = env.RESEND_API_KEY;
  if (!resendKey) return errors.mail();
  const claimed = await env.DB.prepare(
    `UPDATE reports SET delivery_state = 'sending' WHERE id = ?1 AND delivery_state IS NULL`
  ).bind(id).run();
  if ((claimed.meta?.changes ?? 0) === 0) return errors.conflict();
  const origin = new URL(request.url).origin;
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${resendKey}` },
      body: JSON.stringify({
        from: env.RESEND_FROM || "Zodiac Compatibility Calculator <reports@resend.dev>",
        to: [session.userEmail],
        subject: "Your compatibility report is ready",
        html: `<p>Your report is ready. Open it signed in: <a href="${origin}/?report=${encodeURIComponent(id)}">${origin}/?report=${encodeURIComponent(id)}</a></p>`,
      }),
    });
    if (!response.ok) throw new Error(`resend_status_${response.status}`);
  } catch (error) {
    console.error("report_email_failed", error);
    await env.DB.prepare(`UPDATE reports SET delivery_state = NULL WHERE id = ?1`).bind(id).run();
    return errors.upstream();
  }
  await env.DB.prepare(`UPDATE reports SET delivery_state = 'sent' WHERE id = ?1`).bind(id).run();
  return jsonResponse({ sent: true }, 200, { "cache-control": "private, no-store" });
}

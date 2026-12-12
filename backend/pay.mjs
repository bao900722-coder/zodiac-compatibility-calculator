// The site's pay routes: plan status with every priced tier of the pricing
// contract, Stripe checkout/portal through the owner's connected Stripe
// ("Connections" keys; the Worker picks its key by environment, never by
// which keys it finds), the signed webhook, and the post-payment return.
// While the owner has not connected a provider every paid route answers the
// honest not-connected state, and no page offers a buy control.
import {
  errors, jsonResponse, redirect, sameOrigin, isCrawler, isUuid,
  rateLimit, visitorHash, sha256Hex, hmacSha256Hex, safeEqualHex,
} from "./util.mjs";
import { currentSession } from "./session.mjs";

export const TIERS = {
  free: { label: "Free", reportsPerMonth: 0, price: { month: 0, year: 0 } },
  insight: { label: "Insight", reportsPerMonth: 30, price: { month: 6.99, year: 69.9 } },
  pro: { label: "Pro", reportsPerMonth: 90, price: { month: 12.99, year: 129.9 } },
};

export function stripeSecretKey(env) {
  return env.SHIPSITE_ENVIRONMENT === "preview" ? env.PAYMENT_TEST_SECRET_KEY : env.PAYMENT_SECRET_KEY;
}

function webhookSecret(env) {
  return env.SHIPSITE_ENVIRONMENT === "preview" ? env.PAYMENT_TEST_WEBHOOK_SECRET : env.PAYMENT_WEBHOOK_SECRET;
}

export function monthWindowStart() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString().slice(0, 10);
}

export function nextMonthBoundaryIso() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)).toISOString();
}

export function plansPayload() {
  const plans = {};
  for (const [tierId, tier] of Object.entries(TIERS)) {
    plans[tierId] = {
      label: tier.label,
      limits: { reports_per_month: tier.reportsPerMonth },
      price_usd: { month: tier.price.month, year: tier.price.year },
    };
  }
  return plans;
}

async function entitlementTier(env, userSub) {
  const row = await env.DB.prepare(
    `SELECT tier, status FROM pay_entitlements WHERE user_sub = ?1`
  ).bind(userSub).first();
  if (row && row.status === "active" && row.tier && TIERS[row.tier]) return row.tier;
  return "free";
}

// GET /api/pay/plan — probe-safe read: tier + remaining for the caller, and
// every tier of the pricing contract with its limits and prices.
export async function handlePayPlan(request, env) {
  const session = await currentSession(env, request);
  if (!session) {
    return jsonResponse({
      paid: false, plan: "free", tier: "free", limit: 0, remaining: 0,
      reset_at: null, limits: { reports_per_month: 0 }, used: { reports_this_month: 0 },
      plans: plansPayload(),
    });
  }
  const tier = await entitlementTier(env, session.userSub);
  const limit = TIERS[tier].reportsPerMonth;
  const window = monthWindowStart();
  const usedRow = await env.DB.prepare(
    `SELECT count FROM usage_counters
     WHERE scope = 'account' AND subject = ?1 AND operation = 'reports_month' AND window_start = ?2`
  ).bind(session.userSub, window).first();
  const used = Number(usedRow?.count ?? 0);
  return jsonResponse({
    paid: tier !== "free", plan: tier, tier, limit,
    remaining: Math.max(0, limit - used), reset_at: nextMonthBoundaryIso(),
    limits: { reports_per_month: limit }, used: { reports_this_month: used },
    plans: plansPayload(),
  }, 200, { "cache-control": "private, no-store" });
}

async function stripeRequest(key, method, path, params) {
  const response = await fetch(`https://api.stripe.com${path}`, {
    method,
    headers: {
      authorization: `Bearer ${key}`,
      "content-type": "application/x-www-form-urlencoded",
    },
    body: params ? params.toString() : undefined,
  });
  if (!response.ok) return null;
  return response.json();
}

const priceCache = new Map();

async function findPrice(env, key, tierId, period) {
  const cacheKey = `${env.SHSIPSITE_PROJECT_ID}|${tierId}|${period}`;
  const cached = priceCache.get(cacheKey);
  if (cached && Date.now() - cached.at < 60000) return cached.price;
  let found = null;
  const list = await stripeRequest(key, "GET", "/v1/prices?active=true&limit=100&expand[]=data.product");
  for (const price of list?.data ?? []) {
    const meta = price?.product?.metadata ?? {};
    if (meta.shipsite_project_id !== env.SHSIPSITE_PROJECT_ID) continue;
    if (meta.shipsite_tier_id !== tierId) continue;
    const interval = price?.recurring?.interval;
    if ((period === "month" && interval === "month") || (period === "year" && interval === "year")) {
      found = price;
      break;
    }
  }
  priceCache.set(cacheKey, { at: Date.now(), price: found });
  return found;
}

async function sessionFromRequest(env, request) {
  return currentSession(env, request);
}

async function accountRate(env, userSub, limit) {
  return rateLimit(env, {
    scope: "account",
    subject: userSub,
    operation: "checkout_account",
    windowMs: 60000,
    limit,
  });
}

function browserWants(request) {
  return /text\/html/i.test(request.headers.get("accept") || "");
}

// POST /api/pay/checkout — signed-in only; the site's own key reuses a
// standard checkout session for the same account + request key + price.
export async function handleCheckoutPost(request, env) {
  if (!sameOrigin(request)) return errors.origin();
  const session = await sessionFromRequest(env, request);
  if (!session) return errors.session();
  const allowed = await accountRate(env, session.userSub, 5);
  if (!allowed) return errors.rate();
  const key = stripeSecretKey(env);
  if (!key) return errors.pay();
  let body;
  try {
    body = await request.json();
  } catch {
    return errors.invalid();
  }
  const tier = body?.tier;
  const period = body?.period;
  const requestKey = body?.key;
  if (!TIERS[tier] || tier === "free" || !["month", "year"].includes(period) || !isUuid(requestKey)) {
    return errors.invalid();
  }
  const price = await findPrice(env, key, tier, period);
  if (!price) return errors.upstream();
  const existing = await env.DB.prepare(
    `SELECT price_id, checkout_url FROM pay_checkouts WHERE request_key = ?1 AND user_sub = ?2`
  ).bind(requestKey, session.userSub).first();
  if (existing) {
    if (existing.price_id !== price.id) return errors.conflict();
    return jsonResponse({ url: existing.checkout_url }, 200, { "cache-control": "private, no-store" });
  }
  const origin = new URL(request.url).origin;
  const created = await stripeRequest(key, "POST", "/v1/checkout/sessions", new URLSearchParams({
    mode: "subscription",
    "line_items[0][price]": price.id,
    "line_items[0][quantity]": "1",
    success_url: `${origin}/api/pay/return?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/pricing/`,
    client_reference_id: session.userSub,
    customer_email: session.userEmail,
    "metadata[shipsite_project_id]": env.SHSIPSITE_PROJECT_ID ?? "",
    "metadata[shipsite_tier_id]": tier,
    "metadata[return_to]": "/",
    "subscription_data[metadata][shipsite_project_id]": env.SHSIPSITE_PROJECT_ID ?? "",
    "subscription_data[metadata][shipsite_tier_id]": tier,
    "subscription_data[metadata][shipsite_user_sub]": session.userSub,
  }));
  if (!created?.url) return errors.upstream();
  await env.DB.prepare(
    `INSERT OR IGNORE INTO pay_checkouts (request_key, user_sub, price_id, checkout_url, created_at)
     VALUES (?1, ?2, ?3, ?4, ?5)`
  ).bind(requestKey, session.userSub, price.id, created.url, Date.now()).run();
  return jsonResponse({ url: created.url }, 200, { "cache-control": "private, no-store" });
}

// GET /api/pay/checkout — the buy link a crawler must never open: navigation
// goes through sign-in first, scripts get JSON, crawlers are refused.
export async function handleCheckoutGet(request, env) {
  if (isCrawler(request)) return errors.forbidden();
  const key = stripeSecretKey(env);
  if (!key) {
    return browserWants(request)
      ? redirect("/pricing/?payments=not_connected")
      : errors.pay();
  }
  const session = await sessionFromRequest(env, request);
  if (!session) return browserWants(request) ? redirect("/api/auth/google/start") : errors.session();
  const tier = new URL(request.url).searchParams.get("plan");
  const period = new URL(request.url).searchParams.get("period") || "month";
  if (!TIERS[tier] || tier === "free") return browserWants(request) ? redirect("/pricing/") : errors.invalid();
  const fakeRequest = { url: request.url, headers: request.headers, json: async () => ({ tier, period, key: crypto.randomUUID() }) };
  const response = await handleCheckoutPost(fakeRequest, env);
  if (response.status === 200) {
    const data = await response.json();
    if (data?.url) return redirect(data.url);
  }
  return response;
}

// POST /api/pay/portal — signed-in accounts with a Stripe customer only.
export async function handlePortalPost(request, env) {
  if (!sameOrigin(request)) return errors.origin();
  const session = await sessionFromRequest(env, request);
  if (!session) return errors.session();
  const allowed = await accountRate(env, session.userSub, 5);
  if (!allowed) return errors.rate();
  const key = stripeSecretKey(env);
  if (!key) return errors.pay();
  const customer = await env.DB.prepare(
    `SELECT stripe_customer_id FROM pay_customers WHERE user_sub = ?1`
  ).bind(session.userSub).first();
  if (!customer?.stripe_customer_id) return errors.missing();
  const origin = new URL(request.url).origin;
  const portal = await stripeRequest(key, "POST", "/v1/billing_portal/sessions", new URLSearchParams({
    customer: customer.stripe_customer_id,
    return_url: `${origin}/pricing/`,
  }));
  if (!portal?.url) return errors.upstream();
  return jsonResponse({ url: portal.url }, 200, { "cache-control": "private, no-store" });
}

// GET /api/pay/portal — the manage-billing link: navigation through sign-in,
// scripts JSON, crawlers refused.
export async function handlePortalGet(request, env) {
  if (isCrawler(request)) return errors.forbidden();
  const session = await sessionFromRequest(env, request);
  if (!session) return browserWants(request) ? redirect("/api/auth/google/start") : errors.session();
  const response = await handlePortalPost(request, env);
  if (response.status === 200) {
    const data = await response.json();
    if (data?.url) return redirect(data.url);
  }
  return response;
}

// GET /api/pay/return — the buyer lands back here after Stripe; entitlement
// confirmation stays with the signed webhook, so the return only verifies
// the session's payment and sends the visitor back to the tool.
export async function handlePayReturn(request, env) {
  const key = stripeSecretKey(env);
  if (!key) return redirect("/?pay=not_connected");
  const sessionId = new URL(request.url).searchParams.get("session_id");
  if (!sessionId) return redirect("/?pay=return_invalid");
  const checkout = await stripeRequest(key, "GET", `/v1/checkout/sessions/${encodeURIComponent(sessionId)}`);
  if (!checkout || checkout.payment_status !== "paid") return redirect("/?pay=return_invalid");
  const target = typeof checkout?.metadata?.return_to === "string" && checkout.metadata.return_to.startsWith("/")
    ? checkout.metadata.return_to
    : "/";
  return redirect(`${target}${target.includes("?") ? "&" : "?"}payment=success`);
}

async function upsertEntitlementFromSubscription(env, key, subscription) {
  const project = env.SHSIPSITE_PROJECT_ID ?? "";
  const item = subscription?.items?.data?.[0];
  const price = item?.price;
  const meta = price?.product?.metadata ?? price?.metadata ?? {};
  if (meta.shipsite_project_id && meta.shipsite_project_id !== project) return;
  const userSub = subscription?.metadata?.shipsite_user_sub
    || (await env.DB.prepare(
      `SELECT user_sub FROM pay_customers WHERE stripe_customer_id = ?1`
    ).bind(subscription?.customer ?? "").first())?.user_sub;
  if (!userSub) return;
  const interval = price?.recurring?.interval;
  const period = interval === "year" ? "year" : interval === "month" ? "month" : null;
  const deleted = subscription?.status === "canceled" || subscription?.status === "unpaid" && false;
  const active = ["active", "trialing", "past_due"].includes(subscription?.status);
  const tier = deleted || !active ? null : meta.shipsite_tier_id ?? null;
  const now = Date.now();
  await env.DB.prepare(
    `INSERT INTO pay_entitlements (user_sub, tier, period, status, current_period_start, current_period_end, price_id, updated_at)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)
     ON CONFLICT (user_sub) DO UPDATE SET
       tier = ?2, period = ?3, status = ?4, current_period_start = ?5,
       current_period_end = ?6, price_id = ?7, updated_at = ?8`
  ).bind(
    userSub,
    tier,
    period,
    deleted ? "canceled" : subscription?.status ?? "unknown",
    subscription?.current_period_start ? subscription.current_period_start * 1000 : null,
    subscription?.current_period_end ? subscription.current_period_end * 1000 : null,
    price?.id ?? null,
    now,
  ).run();
  await env.DB.prepare(
    `INSERT OR IGNORE INTO pay_customers (user_sub, stripe_customer_id, updated_at) VALUES (?1, ?2, ?3)`
  ).bind(userSub, subscription?.customer ?? "", now).run();
}

async function applyPayEvent(env, event) {
  const key = stripeSecretKey(env);
  const project = env.SHSIPSITE_PROJECT_ID ?? "";
  const type = event?.type ?? "";
  const object = event?.data?.object ?? {};
  if (type === "checkout.session.completed") {
    const meta = object?.metadata ?? {};
    if (meta.shipsite_project_id && meta.shipsite_project_id !== project) return;
    const userSub = object?.client_reference_id ?? meta.shipsite_user_sub;
    if (!userSub) return;
    if (object?.customer) {
      await env.DB.prepare(
        `INSERT OR IGNORE INTO pay_customers (user_sub, stripe_customer_id, updated_at) VALUES (?1, ?2, ?3)`
      ).bind(userSub, object.customer, Date.now()).run();
    }
    if (object?.subscription && key) {
      const subscription = await stripeRequest(key, "GET", `/v1/subscriptions/${encodeURIComponent(object.subscription)}?expand[]=items.data.price.product`);
      if (subscription) await upsertEntitlementFromSubscription(env, key, subscription);
    }
    return;
  }
  if (type === "customer.subscription.created" || type === "customer.subscription.updated" || type === "customer.subscription.deleted") {
    if (!key) return;
    const subscription = await stripeRequest(key, "GET", `/v1/subscriptions/${encodeURIComponent(object?.id ?? "")}?expand[]=items.data.price.product`);
    if (subscription) await upsertEntitlementFromSubscription(env, key, subscription);
    return;
  }
  if (type === "invoice.paid") {
    if (!key || !object?.subscription) return;
    const subscription = await stripeRequest(key, "GET", `/v1/subscriptions/${encodeURIComponent(object.subscription)}?expand[]=items.data.price.product`);
    if (subscription) await upsertEntitlementFromSubscription(env, key, subscription);
    return;
  }
  // Unrelated event types confirm receipt without granting anything.
}

// POST /api/pay/webhook — Stripe-signature verified, idempotent by event id.
export async function handleWebhook(request, env) {
  const allowed = await rateLimit(env, {
    scope: "visitor",
    subject: visitorHash(request),
    operation: "pay_webhook",
    windowMs: 60000,
    limit: 600,
  });
  if (!allowed) return errors.rate();
  const secret = webhookSecret(env);
  if (!secret) return errors.signature();
  const header = request.headers.get("stripe-signature") || "";
  const parts = {};
  for (const piece of header.split(",")) {
    const [name, ...rest] = piece.trim().split("=");
    if (name && rest.length) parts[name] = rest.join("=");
  }
  const timestamp = Number(parts.t);
  const provided = parts.v1;
  if (!Number.isFinite(timestamp) || !provided) return errors.signature();
  if (Math.abs(Date.now() / 1000 - timestamp) > 300) return errors.signature();
  const payload = await request.text();
  if (!safeEqualHex(hmacSha256Hex(secret, `${timestamp}.${payload}`), provided)) return errors.signature();
  let event;
  try {
    event = JSON.parse(payload);
  } catch {
    return errors.invalid();
  }
  if (!event?.id || !event?.type) return errors.invalid();
  try {
    await applyPayEvent(env, event);
    await env.DB.prepare(
      `INSERT OR IGNORE INTO pay_events (event_id, type, received_at) VALUES (?1, ?2, ?3)`
    ).bind(event.id, event.type, Date.now()).run();
  } catch (error) {
    // Let the replay retry: drop the claim so the next delivery applies.
    await env.DB.prepare(`DELETE FROM pay_events WHERE event_id = ?1`).bind(event.id).run().catch(() => {});
    console.error("webhook_apply_failed", error);
    return errorResponse500();
  }
  return jsonResponse({ received: true });
}

function errorResponse500() {
  return jsonResponse({ error: "provider_failed" }, 502);
}

// GET /api/pay/status — the standard probe: which key checkout charges with,
// this site's project id, and the product ids per tier.
export async function handlePayStatus(env) {
  const key = stripeSecretKey(env);
  const products = {};
  if (key) {
    const list = await stripeRequest(key, "GET", "/v1/products?active=true&limit=100");
    for (const product of list?.data ?? []) {
      const meta = product?.metadata ?? {};
      if (meta.shipsite_project_id === env.SHSIPSITE_PROJECT_ID && meta.shipsite_tier_id) {
        products[meta.shipsite_tier_id] = product.id;
      }
    }
  }
  return jsonResponse({
    keysBound: Boolean(key),
    mode: key ? (/^(sk|rk)_live_/.test(key) ? "live" : "test") : "test",
    project: env.SHSIPSITE_PROJECT_ID ?? null,
    products,
  });
}

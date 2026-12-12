// The /api dispatch for the site's own backend contract. Unknown routes
// answer 404 JSON; every declared route keeps its contract error shape.
import { errors, maybeCleanup } from "./util.mjs";
import { handleAuthConfig, handleGoogleStart, handleGoogleCallback, handleMe, handleLogout } from "./google.mjs";
import {
  handlePayPlan, handleCheckoutPost, handleCheckoutGet, handlePortalPost,
  handlePortalGet, handlePayReturn, handleWebhook, handlePayStatus,
} from "./pay.mjs";
import { handleReportsPost, handleReportGet, handleReportEmail } from "./reports.mjs";
import { handleContactPost } from "./contact.mjs";
import { handleEventsPost } from "./events.mjs";

export async function handleApi(request, env, ctx) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const method = request.method.toUpperCase();
  if (method === "OPTIONS") return new Response(null, { status: 204 });
  try {
    if (method === "POST" && ctx?.waitUntil) ctx.waitUntil(maybeCleanup(env));
    switch (`${method} ${path}`) {
      case "GET /api/auth/config":
        return handleAuthConfig(env);
      case "GET /api/auth/google/start":
        return await handleGoogleStart(request, env);
      case "GET /api/auth/google/callback":
        return await handleGoogleCallback(request, env);
      case "GET /api/auth/me":
        return await handleMe(request, env);
      case "POST /api/auth/logout":
        return await handleLogout(request, env);
      case "GET /api/pay/plan":
        return await handlePayPlan(request, env);
      case "POST /api/pay/checkout":
        return await handleCheckoutPost(request, env);
      case "GET /api/pay/checkout":
        return await handleCheckoutGet(request, env);
      case "POST /api/pay/portal":
        return await handlePortalPost(request, env);
      case "GET /api/pay/portal":
        return await handlePortalGet(request, env);
      case "GET /api/pay/return":
        return await handlePayReturn(request, env);
      case "POST /api/pay/webhook":
        return await handleWebhook(request, env);
      case "GET /api/pay/status":
        return await handlePayStatus(env);
      case "POST /api/reports":
        return await handleReportsPost(request, env, ctx);
      case "POST /api/_site/contact":
        return await handleContactPost(request, env);
      case "POST /api/_site/events":
        return await handleEventsPost(request, env, ctx);
      default: {
        const reportMatch = /^(GET|POST) \/api\/reports\/([A-Za-z0-9-]+)$/.exec(`${method} ${path}`);
        if (reportMatch) {
          return reportMatch[1] === "GET"
            ? await handleReportGet(request, env, reportMatch[2])
            : await handleReportEmail(request, env, reportMatch[2]);
        }
        return errors.missing();
      }
    }
  } catch (error) {
    console.error("api_error", method, path, error);
    return jsonResponse500();
  }
}

function jsonResponse500() {
  return new Response(JSON.stringify({ error: "provider_failed" }), {
    status: 500,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

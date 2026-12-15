// The measurement kit's own endpoint: the in-page kit (lib/shipsite-events.ts)
// POSTs its events here; the site's own record is the D1 event log. The kit
// reads nothing from the response, so an accepted write answers 204 empty.
import { sameOrigin } from "./util.mjs";

export async function handleEventsPost(request, env, ctx) {
  if (!sameOrigin(request)) return jsonResponse400();
  let payload;
  try {
    payload = await request.json();
  } catch {
    return jsonResponse400();
  }
  if (!payload || typeof payload !== "object") return jsonResponse400();
  const name = typeof payload.name === "string" ? payload.name : "";
  if (!/^[a-z][a-z0-9_]{1,39}$/.test(name)) return jsonResponse400();
  const row = {
    name: name.slice(0, 40),
    path: String(payload.path ?? "").slice(0, 300),
    sid: String(payload.sid ?? "").slice(0, 64),
    props: safeJson(payload.props),
    at: Math.floor(Date.now() / 1000),
  };
  try {
    // The record table is shipsite_events: one row per event, id "evt_" +
    // 16 hex, as the platform's review reads it. A failed write (missing
    // table, quota) never blocks the visitor's task.
    await env.DB.prepare(
      `INSERT INTO shipsite_events (id, name, path, sid, props, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6)`
    ).bind(newEventId(), row.name, row.path, row.sid, row.props, row.at).run();
  } catch (error) {
    // The page already keeps its own record; a log write that cannot run
    // (missing table, quota) never blocks the visitor's task.
    console.error("event_write_failed", error);
  }
  return new Response(null, { status: 204 });
}

function newEventId() {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return "evt_" + Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function safeJson(value) {
  try {
    return JSON.stringify(value ?? null).slice(0, 2000);
  } catch {
    return "null";
  }
}

function jsonResponse400() {
  return new Response(JSON.stringify({ error: "invalid_request" }), {
    status: 400,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

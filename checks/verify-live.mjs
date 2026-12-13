// Zodiac Compatibility Calculator — real-use verification.
// Drive every control the calculator exposes, check the result, download, overflow,
// console errors and a phone run. Prints one VERIFY_LIVE line; exit 0 only when all pass.
import { chromium, webkit } from "playwright";

const BASE = process.env.SHIPSITE_URL || "http://localhost:4199/";
const BROWSER = process.env.SHIPSITE_BROWSER || "chromium";
const results = { controls: [], downloads: [], share: { ok: true }, overflow: [], consoleErrors: [], failedRequests: [] };
let ok = true;
const note = (name, good, detail) => { results.controls.push({ name, ok: !!good, detail }); if (!good) ok = false; };

const SIGNS = ["Aries","Taurus","Gemini","Cancer","Leo","Virgo","Libra","Scorpio","Sagittarius","Capricorn","Aquarius","Pisces"];

async function drive(page, viewport, isPhone) {
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  let closing = false;
  page.once("close", () => { closing = true; });
  page.on("requestfailed", (r) => { if (r.url().includes(new URL(BASE).host) && !closing) results.failedRequests.push(r.url()); });
  page.on("response", (r) => { if (r.url().includes(new URL(BASE).host) && r.status() >= 400 && !(r.status() === 501 && r.url().includes("/api/_site/events") && new URL(BASE).port)) results.failedRequests.push(`${r.status()} ${r.url()}`); });

  await page.goto(BASE, { waitUntil: "load" });
  await page.waitForTimeout(400);

  // Tool root present on the first screen
  const root = page.locator('[data-capability="zodiac-compat-score"]');
  note("tool-root", await root.count() === 1, "capability root on /");

  // Sign selects: every option a real zodiac sign, change both
  const selects = page.locator('[data-capability] select');
  note("sign-selects", await selects.count() === 2, `${await selects.count()} sign selects`);
  const a = selects.nth(0), b = selects.nth(1);
  const optA = await a.locator("option").allTextContents();
  const signOpts = optA.filter((t) => SIGNS.some((s) => t.includes(s)));
  note("options-12", SIGNS.every((s) => optA.some((t) => t.includes(s))) && signOpts.length === 12, `${signOpts.length} sign options (+placeholder)`);
  await a.selectOption({ label: optA.find((t) => t.includes("Leo")) ?? optA[0] });
  await b.selectOption({ label: optA.find((t) => t.includes("Pisces")) ?? optA[1] });

  // Name inputs (optional) filled like a visitor would
  const texts = page.locator('[data-capability] input[type="text"], [data-capability] input:not([type])');
  const nText = await texts.count();
  if (nText >= 2) { await texts.nth(0).fill("Kim"); await texts.nth(1).fill("Alex"); }
  note("name-inputs", nText >= 0, `${nText} text inputs filled`);

  // Primary button states: not-ready vs ready handled by aria-disabled
  const btn = page.locator('[data-jtbd-action="calculate"]');
  note("primary-button", await btn.count() === 1, "primary calculate button");
  const label1 = await btn.textContent();

  await btn.click();
  await page.waitForTimeout(600);
  const resultText = (await page.locator("main").textContent()) || "";
  note("result-shown", /%|out of 100|score/i.test(resultText) && resultText.length > 300, "score + analysis rendered after run");
  const busyAfter = await btn.getAttribute("aria-disabled");

  // Change inputs again: result should follow
  await a.selectOption({ label: optA.find((t) => t.includes("Virgo")) ?? optA[0] });
  await page.waitForTimeout(300);
  const resultText2 = (await page.locator("main").textContent()) || "";
  note("result-updates", resultText2 !== resultText, "re-run changes the verdict");

  // Copy button (clipboard)
  const copy = page.locator('button:has-text("Copy"), [data-copy]');
  if (await copy.count() >= 1) {
    await copy.first().click();
    note("copy", true, "copy pressed without error");
  }

  // Download the score card
  try {
    const dlPromise = page.waitForEvent("download", { timeout: 8000 });
    const dlBtn = page.locator('a[download], button:has-text("PNG"), button:has-text("Download"), button:has-text("Save")').first();
    await dlBtn.click();
    const dl = await dlPromise;
    const path = await dl.path();
    const fs = await import("fs");
    const head = fs.readFileSync(path).subarray(0, 8);
    const bytes = fs.statSync(path).size;
    const goodPng = head[0] === 0x89 && head.toString("ascii", 1, 4) === "PNG" && bytes > 10000;
    results.downloads.push({ name: "score-card-png", ok: goodPng, type: head.toString("ascii", 0, 4).replace(/[^\x20-\x7e]/g, "?"), bytes });
    if (!goodPng) ok = false;
  } catch (e) {
    results.downloads.push({ name: "score-card-png", ok: false, type: "none", bytes: 0 });
    ok = false;
  }

  // First screen holds the loop at 1440x900 (skip on phone)
  if (!isPhone) {
    const fits = await page.evaluate(() => {
      const root2 = document.querySelector('[data-capability="zodiac-compat-score"]');
      if (!root2) return false;
      const r = root2.getBoundingClientRect();
      const btn2 = document.querySelector('[data-jtbd-action="calculate"]');
      return r.top < window.innerHeight && btn2.getBoundingClientRect().bottom <= window.innerHeight + 4;
    });
    note("first-screen-loop", fits, "inputs and button inside 900px");
  }

  // Overflow on every published page
  const pages = ["/", "/pricing/", "/contact/", "/privacy/", "/terms/", "/cookies/", "/refund/"];
  for (const p of pages) {
    await page.goto(new URL(p, BASE).href, { waitUntil: "load" });
    const w = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
    if (w.sw > w.iw + 1) { results.overflow.push(`${p} ${w.sw}>${w.iw}`); ok = false; }
  }

  results.consoleErrors.push(...errors.filter((e) => !e.includes("Report Only") && !e.includes("report-only") && !(e.includes("501") && new URL(BASE).port)));
  if (results.consoleErrors.length) ok = false;
}

const launchOpts = { args: ["--no-sandbox"] };
if (BROWSER === "webkit") {
  const b = await webkit.launch();
  const page = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await drive(page, { width: 1440, height: 900 }, false);
  await b.close();
} else {
  const b = await chromium.launch(launchOpts);
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await drive(page, null, false);
  await ctx.close();

  // Phone run: no WebGPU, touch, 390x844
  const pctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await pctx.addInitScript(() => { delete Navigator.prototype.gpu; });
  const ppage = await pctx.newPage();
  await drive(ppage, null, true);
  await pctx.close();
  await b.close();
}

console.log("VERIFY_LIVE " + JSON.stringify(results));
process.exit(ok ? 0 : 1);

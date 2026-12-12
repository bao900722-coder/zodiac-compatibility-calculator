// Platform-owned selling funnel delegate (contract: lib/shipsite-funnel.d.ts) —
// the platform's build writes this file from FUNNEL_RUNTIME_SOURCE every time;
// this copy implements exactly the declared behaviour so `next build` works
// outside that writer: it reports paywall_shown and cta_click from the
// data-shipsite-paywall / data-shipsite-cta marks; the first install wins.

function markProps(el) {
  const props = {};
  if (!el) return props;
  const moment = el.getAttribute("data-shipsite-moment");
  const offer = el.getAttribute("data-shipsite-offer");
  const variant = el.getAttribute("data-shipsite-variant");
  const product = el.getAttribute("data-product");
  if (moment) { props.moment = moment; props.where = moment; }
  if (offer) props.offer = offer;
  if (variant) props.variant = variant;
  if (product) props.product = product;
  return props;
}

export function installShipsiteFunnel(track) {
  if (typeof window === "undefined" || typeof document === "undefined") return null;
  if (window.__shipsiteFunnel) return window.__shipsiteFunnel;
  const shown = new Set();
  let observer = null;

  const reportShown = (el) => {
    if (!el || el.nodeType !== 1) return;
    const props = markProps(el);
    const key = (props.moment || "") + "|" + (props.offer || "");
    if (shown.has(key)) return;
    shown.add(key);
    try { track("paywall_shown", props); } catch {}
  };

  const scan = () => {
    document.querySelectorAll("[data-shipsite-paywall]").forEach((el) => {
      if (el.getClientRects().length) reportShown(el);
      else if (observer) observer.observe(el);
    });
  };

  const onClick = (event) => {
    const target = event.target;
    const el = target && target.closest ? target.closest("[data-shipsite-cta]") : null;
    if (!el) return;
    try { track("cta_click", markProps(el)); } catch {}
  };

  if ("IntersectionObserver" in window) {
    observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => { if (entry.isIntersecting) reportShown(entry.target); });
    });
  }
  document.addEventListener("click", onClick, true);
  scan();
  const mo = new MutationObserver(() => scan());
  mo.observe(document.documentElement, { childList: true, subtree: true });

  const handle = {
    stop() {
      document.removeEventListener("click", onClick, true);
      mo.disconnect();
      if (observer) observer.disconnect();
      delete window.__shipsiteFunnel;
    },
  };
  window.__shipsiteFunnel = handle;
  return handle;
}

"use client";

// The site's analytics loader. It renders nothing; on a production build only
// it reads the owner's current analyticsTags from lib/site-config.json and
// appends each vendor's bootstrap from the client, so Shipsite can update the
// tags without a code change and no id is stamped into markup or baked in at
// build time. The vendor bootstraps are ordinary code here, never script text.
// Hosts loaded here are already covered by the worker's measurement script-src
// and connect-src (worker.mjs MEASUREMENT_SCRIPT_HOSTS / MEASUREMENT_CONNECT_HOSTS).
import { useEffect } from "react";
import { siteConfig } from "@/lib/site-config";

type AnalyticsTagConfig = {
  ga4?: string;
  gtm?: string;
  clarity?: string;
  cloudflare?: string;
  plausible?: { src?: string; domain?: string };
};

type VendorWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  clarity?: { q?: unknown[] } & ((...args: unknown[]) => void);
};

export default function AnalyticsTags() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    const tags = (siteConfig.analyticsTags ?? {}) as AnalyticsTagConfig;
    const w = window as VendorWindow;

    const addScript = (src: string, attrs: Record<string, string> = {}) => {
      const script = document.createElement("script");
      script.src = src;
      script.async = true;
      for (const [name, value] of Object.entries(attrs)) {
        script.setAttribute(name, value);
      }
      document.head.appendChild(script);
    };

    // GA4
    if (tags.ga4) {
      w.dataLayer = w.dataLayer || [];
      w.gtag = function gtag(...args: unknown[]) {
        w.dataLayer!.push(args);
      };
      w.gtag("js", new Date());
      w.gtag("config", tags.ga4);
      addScript(`https://www.googletagmanager.com/gtag/js?id=${tags.ga4}`);
    }

    // Google Tag Manager
    if (tags.gtm) {
      w.dataLayer = w.dataLayer || [];
      w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      addScript(`https://www.googletagmanager.com/gtm.js?id=${tags.gtm}`);
    }

    // Microsoft Clarity
    if (tags.clarity) {
      w.clarity =
        w.clarity ||
        function clarity(...args: unknown[]) {
          const q = (w.clarity!.q = w.clarity!.q || []);
          q.push(args);
        };
      addScript(`https://www.clarity.ms/tag/${tags.clarity}`);
    }

    // Cloudflare Web Analytics beacon
    if (tags.cloudflare) {
      addScript("https://static.cloudflareinsights.com/beacon.min.js", {
        "data-cf-beacon": JSON.stringify({ token: tags.cloudflare }),
      });
    }

    // Plausible
    if (tags.plausible?.src && tags.plausible?.domain) {
      addScript(tags.plausible.src, { "data-domain": tags.plausible.domain });
    }
  }, []);

  return null;
}

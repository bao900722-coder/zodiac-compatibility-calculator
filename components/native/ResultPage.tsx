import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import Calculator from "./Calculator";
import { uiStringsFor } from "@/lib/ui-strings";
import { renderCopy } from "@/lib/render-copy";
import type { NativeRouteProps } from "./registry";

export default function ResultPage({ route, content, config }: NativeRouteProps) {
  return <>
    <SiteHeader config={config} currentPath={route.path} />
    <main id="main" className="zdc-result-main" style={{ display: "block", width: "100%", maxWidth: "none" }}>
      <header className="zdc-result-heading">
        <p className="zdc-result-eyebrow">A closer look at your connection</p>
        <h1>{content.h1}</h1>
        <p>{renderCopy(content.heroText)}</p>
      </header>
      <div className="zdc-result-page" style={{ display: "block", width: "min(calc(100vw - 48px), 900px)", maxWidth: "900px", marginInline: "auto" }}>
        <Calculator strings={uiStringsFor(config.language || "en")} brand={config.brandName} resultOnly />
      </div>
    </main>
    <SiteFooter config={config} />
  </>;
}

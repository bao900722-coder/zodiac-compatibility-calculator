import { Section, Points } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { renderCopy } from "@/lib/render-copy";
import type { NativeRouteProps } from "./registry";

type LegalSection = { id: string; title: string; body: string; items?: { title: string; body: string }[] };

/**
 * A legal page: the document's title and its updated line, then every section of the
 * approved copy in its approved order. Plain, readable, in the site's own type and
 * palette — no bands, no cards; the sections themselves carry the page.
 */
export default function LegalDoc({ route, content, config }: NativeRouteProps) {
  const sections = (content.sections ?? []) as LegalSection[];
  return (
    <>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main">
        <Section id="document" level={1} title={content.h1} lead={content.heroText} />
        {sections.map((section) =>
          section.items?.length ? (
            <Section key={section.id} id={section.id} title={section.title} lead={section.body}>
              <Points items={section.items.map((item) => ({ title: item.title, text: item.body }))} />
            </Section>
          ) : (
            <Section key={section.id} id={section.id} title={section.title}>
              <p>{renderCopy(section.body)}</p>
            </Section>
          ),
        )}
      </main>
      <SiteFooter config={config} />
    </>
  );
}

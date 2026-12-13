import { HeroTool, Section, Points, Faq } from "../Layout";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import Calculator from "./Calculator";
import { uiStringsFor } from "@/lib/ui-strings";
import { renderCopy } from "@/lib/render-copy";
import type { PageSection } from "@/lib/content";
import type { NativeRouteProps } from "./registry";

function SectionTable({ table }: { table: NonNullable<PageSection["table"]> }) {
  return (
    <figure className="zdc-table">
      <figcaption>
        {table.caption}
        {table.lastCheckedAt ? (
          <>
            {" "}Checked <time dateTime={table.lastCheckedAt}>{table.lastCheckedAt}</time>.
          </>
        ) : null}
      </figcaption>
      <div className="ss-scroll">
        <table>
          <thead>
            <tr>{table.columns.map((column) => <th key={column} scope="col">{column}</th>)}</tr>
          </thead>
          <tbody>
            {table.rows.map((row, index) => (
              <tr key={row.recordKey ?? index}>
                <th scope="row">{row.cells[0]}</th>
                {row.cells.slice(1).map((cell, cellIndex) => <td key={cellIndex}>{cell}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}

/**
 * A tool page whose main instrument is the site's real pair-score calculator,
 * with the page's approved guide copy below it. Used where the route's role is
 * "tool" but the page also carries long editorial sections (article_guide).
 */
export default function ToolArticlePage({ route, content, config }: NativeRouteProps) {
  const strings = uiStringsFor(config.language || "en");
  const faq = (content.faq ?? []) as { question: string; answer: string }[];
  return (
    <>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main">
        <HeroTool id="tool" title={content.h1} intro={content.heroText}>
          <Calculator strings={strings} brand={config.brandName} />
        </HeroTool>
        {content.ctas?.length ? (
          <nav className="home-ctas" aria-label="Page links">
            {content.ctas.map((cta) => (
              <a key={cta.href} href={cta.href}>{cta.label}</a>
            ))}
          </nav>
        ) : null}
        {(content.sections ?? []).map((section) => {
          if (section.id === "faq") {
            return (
              <Section key={section.id} id={section.id} title={section.title} lead={section.body}>
                <Faq items={faq} />
                <p className="back-tool">
                  <a href="#tool">{strings.backToTool}</a>
                </p>
              </Section>
            );
          }
          return (
            <Section key={section.id} id={section.id} title={section.title} lead={section.body || undefined}>
              {section.items?.length ? <Points items={section.items.map((item) => ({ title: item.title, text: item.body }))} /> : null}
              {section.steps?.length ? (
                <ol className="zdc-steps">
                  {section.steps.map((step) => (
                    <li key={step.title}><h3>{step.title}</h3><p>{renderCopy(step.body)}</p></li>
                  ))}
                </ol>
              ) : null}
              {section.table ? <SectionTable table={section.table} /> : null}
            </Section>
          );
        })}
      </main>
      <SiteFooter config={config} />
    </>
  );
}

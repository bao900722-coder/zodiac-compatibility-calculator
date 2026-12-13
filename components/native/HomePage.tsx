import { HeroTool, Section, Faq, Points } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import Calculator from "./Calculator";
import { uiStringsFor } from "@/lib/ui-strings";
import { renderCopy } from "@/lib/render-copy";
import type { NativeRouteProps } from "./registry";

type HomeSection = {
  id: string;
  title: string;
  body?: string;
  items?: { title: string; body: string }[];
  steps?: { title: string; body: string }[];
  table?: {
    caption: string;
    columns: string[];
    rows: { cells: string[]; sourceUrl?: string; status?: string; observedAt?: string }[];
    lastCheckedAt?: string;
  };
};

/** The rule table from the approved copy, with its sources and check date. */
function RuleTable({ table }: { table: NonNullable<HomeSection["table"]> }) {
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
            <tr>
              {table.columns.map((column) => (
                <th key={column} scope="col">{column}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row) => (
              <tr key={row.cells.join("|")}>
                <th scope="row">{row.cells[0]}</th>
                {row.cells.slice(1).map((cell, index) => (
                  <td key={index}>
                    {cell}
                    {index === row.cells.length - 2 && row.sourceUrl ? (
                      <>
                        {" "}
                        <a href={row.sourceUrl}>source</a>
                      </>
                    ) : null}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}

export default function HomePage({ route, content, config }: NativeRouteProps) {
  const strings = uiStringsFor(config.language || "en");
  const sections = (content.sections ?? []) as HomeSection[];
  const faq = (content.faq ?? []) as { question: string; answer: string }[];
  const ctas = content.ctas ?? [];
  return (
    <>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main">
        <HeroTool id="tool" title={content.h1} intro={content.heroText}>
          <Calculator strings={strings} brand={config.brandName} />
        </HeroTool>
        {ctas.length ? (
          <p className="home-ctas">
            {ctas.map((cta) => (
              <a key={cta.href} href={cta.href}>{cta.label}</a>
            ))}
          </p>
        ) : null}
        <figure className="zdc-band-scale">
          <figcaption>How the calculator reads its scores</figcaption>
          <div className="zdc-band"><span className="zdc-band-chip zdc-band-mixed">Below 55</span><span>Mixed: different rhythms, work at it together</span></div>
          <div className="zdc-band"><span className="zdc-band-chip zdc-band-workable">55–74</span><span>Workable: real effort pays off</span></div>
          <div className="zdc-band"><span className="zdc-band-chip zdc-band-strong">75+</span><span>Strong: a natural shared rhythm</span></div>
        </figure>
        {sections.map((section) => {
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
            <Section key={section.id} id={section.id} title={section.title} lead={section.body}>
              {section.steps?.length ? (
                <ol className="zdc-steps">
                  {section.steps.map((step) => (
                    <li key={step.title}>
                      <h3>{step.title}</h3>
                      <p>{renderCopy(step.body)}</p>
                    </li>
                  ))}
                </ol>
              ) : null}
              {section.table ? <RuleTable table={section.table} /> : null}
              {section.items?.length ? (
                <Points items={section.items.map((item) => ({ title: item.title, text: item.body }))} />
              ) : null}
            </Section>
          );
        })}
      </main>
      <SiteFooter config={config} />
    </>
  );
}

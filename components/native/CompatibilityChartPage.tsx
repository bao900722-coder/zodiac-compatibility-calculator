import { Faq, Points, Section } from "../Layout";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { renderCopy } from "@/lib/render-copy";
import type { PageContent } from "@/lib/content";
import type { NativeRouteProps } from "./registry";
import { SIGNS, computePair, type Sign } from "@/lib/match";

const MONTH_ABBR = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** A sign's date range as it is printed beside its matrix row. */
function dateRange(s: Sign): string {
  return `${MONTH_ABBR[s.start.m - 1]} ${s.start.d} – ${MONTH_ABBR[s.end.m - 1]} ${s.end.d}`;
}

/** The matrix section's 12×12 table is computed here from the same engine the
 * calculator uses (lib/match.ts), so this page never carries its own scores. */
function CompatibilityMatrix() {
  return (
    <div className="ss-scroll zdc-editorial-table zdc-matrix-table">
      <table>
        <caption className="ss-visually-hidden">Compatibility score of every sun-sign pairing, 0–100. Each cell opens the calculator with that pair preselected.</caption>
        <thead>
          <tr>
            <th scope="col">Sign</th>
            {SIGNS.map((sign) => (
              <th scope="col" key={sign.id} className={`zdc-matrix-col zdc-el-${sign.element}`}>{sign.name}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {SIGNS.map((row) => (
            <tr key={row.id} className={`zdc-matrix-row zdc-el-${row.element}`}>
              <th scope="row">
                <span className={`zdc-el-dot zdc-el-${row.element}`} aria-hidden="true"></span>
                <span className="zdc-matrix-name">{row.name}</span>
                <span className="zdc-matrix-dates">{dateRange(row)}</span>
              </th>
              {SIGNS.map((col) => {
                const pair = computePair(row.id, col.id);
                if (!pair) return <td key={col.id}>—</td>;
                return (
                  <td key={col.id} className={`zdc-matrix-cell band-${pair.band}`}>
                    <a href={`/?sign1=${row.id}&sign2=${col.id}`} title={`${row.name} and ${col.name}: ${pair.bandLabel}`}>
                      <span className="zdc-matrix-score">{pair.score}</span>
                      <span className="ss-visually-hidden">{`${row.name} and ${col.name}: ${pair.score} out of 100, ${pair.bandLabel.toLowerCase()}`}</span>
                    </a>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ContentSections({ content }: { content: PageContent }) {
  return <>
    {(content.sections ?? []).map((section) => (
      <Section key={section.id} id={section.id} title={section.title} lead={section.body || undefined}>
        {section.id === "matrix" ? <CompatibilityMatrix /> : null}
        {section.items?.length ? <Points items={section.items.map((item) => ({ title: item.title, text: item.body }))} /> : null}
      </Section>
    ))}
    {content.faq?.length ? <Section id="faq" title="Common questions"><Faq items={content.faq} /></Section> : null}
  </>;
}

export default function CompatibilityChartPage({ route, content, config }: NativeRouteProps) {
  return <>
    <SiteHeader config={config} currentPath={route.path} />
    <main id="main">
      <Section id="intro" level={1} title={content.h1} lead={content.heroText}>
        {content.ctas?.length ? <nav className="home-ctas" aria-label="Page links">
          {content.ctas.map((cta) => cta.disabled
            ? <div className="home-cta-disabled" key={cta.label}><button className="ss-primary" type="button" disabled>{cta.label}</button>{cta.hint ? <span className="home-cta-hint">{cta.hint}</span> : null}</div>
            : <a key={cta.href} href={cta.href}>{cta.label}</a>)}
        </nav> : null}
      </Section>
      <ContentSections content={content} />
    </main>
    <SiteFooter config={config} />
  </>;
}

import { Faq, Points, Section } from "../Layout";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { renderCopy } from "@/lib/render-copy";
import type { PageContent } from "@/lib/content";
import type { NativeRouteProps } from "./registry";

type ChartSection = {
  id: string;
  title: string;
  body?: string;
  items?: { title: string; body: string }[];
  table?: { caption?: string; columns: string[]; rows: { cells: string[] }[] };
};

function SectionTable({ table }: { table: NonNullable<ChartSection["table"]> }) {
  return (
    <div className="ss-scroll zdc-editorial-table">
      <table>
        {table.caption ? <caption>{table.caption}</caption> : null}
        <thead><tr>{table.columns.map((column) => <th key={column} scope="col">{column}</th>)}</tr></thead>
        <tbody>{table.rows.map((row, index) => (
          <tr key={index}>
            <th scope="row">{row.cells[0]}</th>
            {row.cells.slice(1).map((cell, cellIndex) => <td key={cellIndex}>{cell}</td>)}
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}

/** The frozen "full-chart" body: one lede paragraph, then the 78-row markdown table. */
function FullChart({ body }: { body: string }) {
  const [lede, tableMarkdown] = body.split("\n\n|");
  const lines = tableMarkdown
    ?.split("\n")
    .map((line) => line.trim())
    .filter((line) => line.startsWith("|"))
    .filter((line) => !/^\|[\s\-|]+\|$/.test(line));
  const rows = (lines ?? []).map((line) =>
    line.split("|").slice(1, -1).map((cell) => cell.trim())
  );
  const [head, ...data] = rows;
  return (
    <>
      <p>{renderCopy(lede)}</p>
      {head ? (
        <figure className="zdc-table">
          <figcaption>
            All 78 zodiac sign pairs with overall, element and pace scores.
          </figcaption>
          <div className="ss-scroll">
            <table>
              <thead>
                <tr>
                  {head.map((cell) => (
                    <th key={cell} scope="col">{cell}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.map((cells) => (
                  <tr key={cells[0]}>
                    <th scope="row">{cells[0]}</th>
                    {cells.slice(1).map((cell, index) => (
                      <td key={index}>{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </figure>
      ) : null}
    </>
  );
}

export default function CompatibilityChartPage({ route, content, config }: NativeRouteProps) {
  const sections = (content.sections ?? []) as ChartSection[];
  const faq = (content.faq ?? []) as { question: string; answer: string }[];
  const ctas = content.ctas ?? [];
  return (
    <>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main">
        <Section id="chart" level={1} title={content.h1} lead={content.heroText}>
          {ctas.length ? (
            <p className="home-ctas">
              {ctas.map((cta) => (
                <a key={cta.href} className={cta.primary ? "ss-primary" : undefined} href={cta.href}>{cta.label}</a>
              ))}
            </p>
          ) : null}
        </Section>
        {sections.map((section) => (
          <Section key={section.id} id={section.id} title={section.title} lead={section.id === "full-chart" ? undefined : section.body}>
            {section.id === "full-chart" && section.body ? <FullChart body={section.body} /> : null}
            {section.items?.length ? (
              <Points items={section.items.map((item) => ({ title: item.title, text: item.body }))} />
            ) : null}
            {section.table ? <SectionTable table={section.table} /> : null}
          </Section>
        ))}
        {faq.length ? (
          <Section id="faq" title="Common questions">
            <Faq items={faq} />
          </Section>
        ) : null}
        <Section id="related" title="Related pages">
          <ul className="zdc-pair-links">
            <li><a href="/">Open the compatibility calculator</a></li>
            <li><a href="/zodiac/">Browse the twelve zodiac signs</a></li>
            <li><a href="/zodiac/aries-and-leo/">Aries &amp; Leo pairing guide</a></li>
          </ul>
        </Section>
      </main>
      <SiteFooter config={config} />
    </>
  );
}

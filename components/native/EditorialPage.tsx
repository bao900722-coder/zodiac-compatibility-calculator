import { Faq, Points, Section } from "../Layout";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { renderCopy } from "@/lib/render-copy";
import type { PageContent, PageSection } from "@/lib/content";
import type { NativeRouteProps } from "./registry";

function SectionTable({ table }: { table: NonNullable<PageSection["table"]> }) {
  return (
    <div className="ss-scroll zdc-editorial-table">
      <table>
        {table.caption ? <caption>{table.caption}</caption> : null}
        <thead><tr>{table.columns.map((column) => <th key={column} scope="col">{column}</th>)}</tr></thead>
        <tbody>{table.rows.map((row, index) => (
          <tr key={row.recordKey ?? index}>
            <th scope="row">{row.cells[0]}</th>
            {row.cells.slice(1).map((cell, cellIndex) => (
              <td key={cellIndex}>
                {cell}
                {cellIndex === row.cells.length - 2 && row.sourceUrl ? (
                  <> <a href={row.sourceUrl}>source</a></>
                ) : null}
              </td>
            ))}
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}

function ContentSections({ content }: { content: PageContent }) {
  return <>
    {(content.sections ?? []).map((section) => (
      <Section key={section.id} id={section.id} title={section.title} lead={section.body || undefined}>
        {section.items?.length ? <Points items={section.items.map((item) => ({ title: item.title, text: item.body }))} /> : null}
        {section.steps?.length ? <ol className="zdc-steps">{section.steps.map((step) => (
          <li key={step.title}><h3>{step.title}</h3><p>{renderCopy(step.body)}</p></li>
        ))}</ol> : null}
        {section.table ? <SectionTable table={section.table} /> : null}
      </Section>
    ))}
    {content.faq?.length ? <Section id="faq" title="Common questions"><Faq items={content.faq} /></Section> : null}
  </>;
}

export default function EditorialPage({ route, content, config }: NativeRouteProps) {
  return <>
    <SiteHeader config={config} currentPath={route.path} />
    <main id="main">
      <Section id="intro" level={1} title={content.h1} lead={content.heroText}>
        {content.ctas?.length ? <nav className="home-ctas" aria-label="Page links">
          {content.ctas.map((cta) => cta.disabled ? <div className="home-cta-disabled" key={cta.label}>
            <button className="ss-primary" type="button" disabled aria-describedby={cta.hint ? `cta-hint-${cta.label.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}` : undefined}>{cta.label}</button>
            {cta.hint ? <span className="home-cta-hint" id={`cta-hint-${cta.label.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}`}>{cta.hint}</span> : null}
          </div> : <a key={cta.href} href={cta.href}>{cta.label}</a>)}
        </nav> : null}
      </Section>
      <ContentSections content={content} />
    </main>
    <SiteFooter config={config} />
  </>;
}

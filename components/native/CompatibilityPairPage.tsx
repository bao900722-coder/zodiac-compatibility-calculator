import { Closing, Faq, Points, Section } from "../Layout";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import { renderCopy } from "@/lib/render-copy";
import type { PageContent, PageSection } from "@/lib/content";
import type { NativeRouteProps } from "./registry";

/** Same table style as the editorial pages, for a section that carries one. */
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
              <td key={cellIndex}>{cell}</td>
            ))}
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}

function ContentSections({ content }: { content: PageContent }) {
  const strings = uiStringsFor("en");
  return (
    <>
      <Section id="intro" level={1} title={content.h1} lead={content.heroText} />
      {(content.sections ?? []).map((section) => {
        // The guide hands the reader to the calculator's own page, preloaded
        // with this pair, instead of embedding the whole tool here.
        if (section.id === "calculator") {
          return (
            <Section key={section.id} id={section.id} title={section.title} lead={section.body || undefined}>
              <a className="ss-primary" href="/?sign1=aries&sign2=taurus">{strings.calculate}</a>
            </Section>
          );
        }
        return (
          <Section key={section.id} id={section.id} title={section.title} lead={section.body || undefined}>
            {section.items?.length ? <Points items={section.items.map((item) => ({ title: item.title, text: item.body }))} /> : null}
            {section.steps?.length ? (
              <ol className="zdc-steps">{section.steps.map((step) => (
                <li key={step.title}><h3>{step.title}</h3><p>{renderCopy(step.body)}</p></li>
              ))}</ol>
            ) : null}
            {section.table ? <SectionTable table={section.table} /> : null}
          </Section>
        );
      })}
      {content.faq?.length ? <Section id="faq" title="Common questions"><Faq items={content.faq} /></Section> : null}
      <Closing
        id="closing"
        title="Score your pair"
        line={strings.pairClosingLine}
        action={<a className="ss-primary" href="/?sign1=aries&sign2=taurus">{strings.calculate}</a>}
      />
    </>
  );
}

export default function CompatibilityPairPage({ route, content, config }: NativeRouteProps) {
  return (
    <>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main">
        <ContentSections content={content} />
      </main>
      <SiteFooter config={config} />
    </>
  );
}

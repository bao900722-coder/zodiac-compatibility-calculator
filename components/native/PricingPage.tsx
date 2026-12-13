import { Faq, Points, Section } from "../Layout";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import PaymentsNote from "./PaymentsNote";
import { renderCopy } from "@/lib/render-copy";
import type { PageContent, PageSection } from "@/lib/content";
import type { NativeRouteProps } from "./registry";

type Cta = { label: string; href?: string; primary?: boolean; product?: string; comingSoon?: boolean };

function CheckoutButton({ cta }: { cta: Cta }) {
  if (cta.comingSoon || !cta.href) {
    return <p className="price-cta price-cta-soon">{cta.label}</p>;
  }
  return (
    <a className="ss-primary price-cta" href={cta.href}>
      {cta.label}
    </a>
  );
}

function ComparisonTable({ table }: { table: NonNullable<PageSection["table"]> }) {
  return (
    <figure className="zdc-table">
      <figcaption>
        {table.caption}
        {table.lastCheckedAt ? (
          <>
            {" "}
            Checked <time dateTime={table.lastCheckedAt}>{table.lastCheckedAt}</time>.
          </>
        ) : null}
      </figcaption>
      <div className="ss-scroll">
        <table>
          <thead>
            <tr>
              <th scope="col"><span className="ss-visually-hidden">Feature</span></th>
              {table.columns.map((column) => (
                <th key={column} scope="col">{column}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row) => (
              <tr key={row.recordKey ?? row.cells[0]}>
                <th scope="row">{row.cells[0]}</th>
                {row.cells.slice(1).map((cell, index) => (
                  <td key={index}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}

function ctaForPlan(title: string, ctas: Cta[]) {
  if (/full report/i.test(title)) return ctas.find((c) => c.product === "full-report");
  if (/pack/i.test(title)) return ctas.find((c) => c.product === "report-pack");
  return undefined;
}

/** Pricing: the conventional page — tier cards side by side, each with its own call to action. */
export default function PricingPage({ route, content, config }: NativeRouteProps) {
  const sections = (content.sections ?? []) as PageSection[];
  const ctas = (content.ctas ?? []) as Cta[];
  const plans = sections.find((section) => section.id === "plans");
  const rest = sections.filter((section) => section.id !== "plans");
  return (
    <>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main">
        <Section id="intro" level={1} title={content.h1} lead={content.heroText} />
        <PaymentsNote />
        {plans ? (
          <Section id={plans.id} title={plans.title} lead={plans.body}>
            <div className="price-grid">
              {plans.items?.map((item) => {
                const cta = ctaForPlan(item.title, ctas);
                return (
                  <article key={item.title} className="price-card">
                    <h3>{item.title}</h3>
                    <p>{renderCopy(item.body)}</p>
                    {cta ? (
                      <CheckoutButton cta={cta} />
                    ) : (
                      <a className="price-cta price-cta-quiet" href="/">Calculate free</a>
                    )}
                  </article>
                );
              })}
            </div>
          </Section>
        ) : null}
        {rest.map((section) => (
          <Section key={section.id} id={section.id} title={section.title} lead={section.table ? undefined : section.body || undefined}>
            {section.table ? <ComparisonTable table={section.table} /> : null}
            {section.items?.length ? (
              <Points items={section.items.map((item) => ({ title: item.title, text: renderCopy(item.body), key: item.title }))} />
            ) : null}
          </Section>
        ))}
        {content.faq?.length ? (
          <Section id="faq" title="Pricing questions">
            <Faq items={content.faq} />
          </Section>
        ) : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}

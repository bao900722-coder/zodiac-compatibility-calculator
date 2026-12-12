import { Section, Plans, PlanCard, Faq } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { renderCopy } from "@/lib/render-copy";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";

type PricingSection = { id: string; title: string; body: string };
type CompareTable = {
  caption: string;
  columns: string[];
  rows: { cells: string[]; recordKey?: string }[];
  lastCheckedAt?: string;
};

function checkoutHref(plan: string) {
  return `/api/pay/checkout?plan=${plan}`;
}

/** The pricing page: free beside the two paid plans, monthly/yearly switch, the comparison, the FAQ. */
export default function PricingPage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language || "en");
  const sections = (content.sections ?? []) as PricingSection[];
  const faq = (content.faq ?? []) as { question: string; answer: string }[];
  const freeCta = content.ctas?.[0];
  return (
    <>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main">
        <Section id="plans" level={1} title={content.h1} lead={content.heroText}>
          <Plans periods={{ month: t.billingMonthly, year: t.billingYearly }}>
            <PlanCard
              name="Free"
              price="$0"
              features={[
                "Free score in your browser",
                "No account, no sign-in",
                "No monthly count",
              ]}
              action={freeCta ? <a className="ss-secondary" href={freeCta.href}>{freeCta.label}</a> : undefined}
            />
            <PlanCard
              name="Insight"
              featured
              billing="month"
              price="$6.99"
              period="/ month"
              terms="$6.99 billed monthly"
              features={[
                "30 cloud reports a month",
                "Report written for your two signs",
                "Cancel any time",
              ]}
              action={
                <a className="ss-primary" href={checkoutHref("insight")} data-shipsite-checkout data-product="insight">
                  {t.checkoutInsight}
                </a>
              }
            />
            <PlanCard
              name="Pro"
              billing="month"
              price="$12.99"
              period="/ month"
              terms="$12.99 billed monthly"
              features={[
                "90 cloud reports a month",
                "Report written for your two signs",
                "Cancel any time",
              ]}
              action={
                <a className="ss-primary" href={checkoutHref("pro")} data-shipsite-checkout data-product="pro">
                  {t.checkoutPro}
                </a>
              }
            />
            <PlanCard
              name="Insight yearly"
              billing="year"
              price="$5.83"
              period="/ month"
              terms="Billed $69.90 yearly"
              features={[
                "30 cloud reports a month",
                "Save 16% against monthly billing",
                "Cancel any time",
              ]}
              action={
                <a className="ss-primary" href={checkoutHref("insight-annual")} data-shipsite-checkout data-product="insight-annual">
                  {t.checkoutInsight}
                </a>
              }
            />
            <PlanCard
              name="Pro yearly"
              billing="year"
              price="$10.83"
              period="/ month"
              terms="Billed $129.90 yearly"
              features={[
                "90 cloud reports a month",
                "Save 17% against monthly billing",
                "Cancel any time",
              ]}
              action={
                <a className="ss-primary" href={checkoutHref("pro-annual")} data-shipsite-checkout data-product="pro-annual">
                  {t.checkoutPro}
                </a>
              }
            />
          </Plans>
        </Section>
        {sections.map((section) => {
          const table = (section as { table?: CompareTable }).table;
          if (table) {
            return (
              <Section key={section.id} id={section.id} title={section.title}>
                <div className="ss-scroll">
                  <table>
                    <caption>{table.caption}</caption>
                    <thead>
                      <tr>
                        <th scope="col">Plan</th>
                        {table.columns.map((column) => (
                          <th key={column} scope="col">{column}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {table.rows.map((row, index) => (
                        <tr key={row.recordKey ?? index}>
                          <th scope="row">{row.cells[0]}</th>
                          {row.cells.slice(1).map((cell, cellIndex) => (
                            <td key={cellIndex}>{cell}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {table.lastCheckedAt ? (
                  <p className="zdc-checked">
                    {t.checkedLabel} <time dateTime={table.lastCheckedAt}>{table.lastCheckedAt}</time>
                  </p>
                ) : null}
              </Section>
            );
          }
          return (
            <Section key={section.id} id={section.id} title={section.title}>
              <p>{renderCopy(section.body)}</p>
            </Section>
          );
        })}
        {faq.length ? (
          <Section id="faq">
            <Faq items={faq.map((item) => ({ question: item.question, answer: item.answer }))} />
          </Section>
        ) : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}

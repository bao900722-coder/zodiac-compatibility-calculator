import { Faq, Section } from "../Layout";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { renderCopy } from "@/lib/render-copy";
import type { NativeRouteProps } from "./registry";

type PricingItem = { title: string; body: string };

/**
 * Pricing: the whole site is free, and the page says it the conventional way —
 * the one plan as a card with its price and what it includes, then why it can
 * be free, then the FAQ. No checkout anywhere: there is nothing to sell.
 */
export default function PricingPage({ route, content, config }: NativeRouteProps) {
  const sections = (content.sections ?? []) as (PageSectionLike)[];
  const plans = sections.find((section) => section.id === "plans");
  const rest = sections.filter((section) => section.id !== "plans");
  const cta = (content.ctas ?? []).find((c) => c.primary) ?? (content.ctas ?? [])[0];
  return (
    <>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main">
        <Section id="intro" level={1} title={content.h1} lead={content.heroText}>
          {cta ? (
            <a className="ss-primary zdc-pricing-cta" href={cta.href ?? "/"}>
              {cta.label}
            </a>
          ) : null}
        </Section>
        {plans ? (
          <Section id={plans.id} title={plans.title} lead={plans.body}>
            <div className="price-grid">
              {plans.items?.map((item) => (
                <article key={item.title} className="price-card price-card-single">
                  <h3>{item.title}</h3>
                  <p className="price-amount">$0</p>
                  <p>{renderCopy(item.body)}</p>
                  <a className="ss-primary price-cta" href="/">
                    Use the calculator
                  </a>
                </article>
              ))}
            </div>
          </Section>
        ) : null}
        {rest.map((section) => (
          <Section key={section.id} id={section.id} title={section.title}>
            <p>{renderCopy(section.body)}</p>
            {section.items?.length ? (
              <ul className="zdc-plain-list">
                {section.items.map((item) => (
                  <li key={item.title}>
                    <strong>{item.title}:</strong> {renderCopy(item.body)}
                  </li>
                ))}
              </ul>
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

type PageSectionLike = { id: string; title: string; body: string; items?: PricingItem[] };

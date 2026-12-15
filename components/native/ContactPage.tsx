import { Section, Points } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { renderCopy } from "@/lib/render-copy";
import ContactForm from "./ContactForm";
import type { NativeRouteProps } from "./registry";

type ContactSection = { id: string; title: string; body: string; items?: { title: string; body: string }[] };

/**
 * Contact: the working form first — it is the one thing this page asks a visitor to
 * do — then the approved sections in their approved order: what to send, what we
 * cannot help with.
 */
export default function ContactPage({ route, content, config }: NativeRouteProps) {
  const sections = (content.sections ?? []) as ContactSection[];
  const language = config.language || "en";
  const cta = (content.ctas ?? []).find((c) => c.primary) ?? (content.ctas ?? [])[0];
  return (
    <>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main">
        <Section id="reach" level={1} title={content.h1} lead={content.heroText}>
          {cta ? (
            <a className="ss-primary zdc-pricing-cta" href={cta.href ?? "/"}>
              {cta.label}
            </a>
          ) : null}
        </Section>
        <Section id="form">
          <ContactForm language={language} />
          {typeof content.lastChecked === "string" ? (
            <p className="zdc-updated">
              Page last updated <time dateTime={content.lastChecked}>{content.lastChecked}</time>.
            </p>
          ) : null}
        </Section>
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

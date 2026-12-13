import { Faq, Section } from "../Layout";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { computePair, verdictKey } from "@/lib/match";
import { uiStringsFor } from "@/lib/ui-strings";
import { renderCopy } from "@/lib/render-copy";
import type { PageContent } from "@/lib/content";
import type { NativeRouteProps } from "./registry";

export default function PairGuidePage({ route, content, config }: NativeRouteProps) {
  const pathSegments = route.path.split("/").filter(Boolean);
  const slug = pathSegments[pathSegments.length - 1] ?? "";
  const [aId, bId] = slug.split("-and-");
  const pair = aId && bId ? computePair(aId, bId) : null;
  const strings = uiStringsFor(config.language || "en");
  const details = (content.sections ?? []) as PageContent["sections"];
  if (!pair) return null;

  return <>
    <SiteHeader config={config} currentPath={route.path} />
    <main id="main">
      <Section id="pair" level={1} title={content.h1} lead={content.heroText}>
        <article className="zdc-pair-summary">
          <div className="zdc-pair-score"><strong>{pair.score}%</strong><span>{String(strings[verdictKey(pair.score)])}</span></div>
          <dl>
            <div><dt>{strings.temperament}</dt><dd>{pair.temperamentScore}</dd></div>
            <div><dt>{strings.everydayPace}</dt><dd>{pair.paceScore}</dd></div>
          </dl>
          <p>{pair.reading}</p>
          <p className="zdc-credit">
            <a href="https://huggingface.co/datasets/fatesight/sun-sign-compatibility">{strings.scoreSource}</a>
            {" · "}<a href={pair.sourceUrl}>{strings.sourcePair}</a>
            {" · "}<a href="/methodology/">{strings.methodology}</a>
          </p>
        </article>
      </Section>
      {details.map((section) => <Section key={section.id} id={section.id} title={section.title} lead={section.body || undefined}>
        {section.items?.map((item) => <article className="zdc-guide-note" key={item.title}>
          <h3>{item.title}</h3><p>{renderCopy(item.body)}</p>
        </article>)}
      </Section>)}
      {content.faq?.length ? <Section id="faq" title="Common questions"><Faq items={content.faq} /></Section> : null}
      <Section id="calculate-pair" title="Calculate this pairing">
        <p><a className="ss-primary" href="/">Open the free calculator</a></p>
        <p className="zdc-credit">See how this pair scores against all others on the <a href="/compatibility/">zodiac compatibility chart</a>.</p>
      </Section>
    </main>
    <SiteFooter config={config} />
  </>;
}

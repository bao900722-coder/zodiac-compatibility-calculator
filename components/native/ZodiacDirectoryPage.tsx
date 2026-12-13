import { SIGNS } from "@/lib/match";
import { Faq, Section } from "../Layout";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import type { NativeRouteProps } from "./registry";

const MONTHS = ["", "January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const POPULAR_PAIRS = [
  { a: "aries", b: "leo", href: "/zodiac/aries-and-leo/" },
  { a: "taurus", b: "virgo", href: "/zodiac/taurus-and-virgo/" },
  { a: "aries", b: "libra", href: "/zodiac/aries-and-libra/" },
  { a: "gemini", b: "scorpio", href: "/zodiac/gemini-and-scorpio/" },
];

function dateRange(sign: (typeof SIGNS)[number]) {
  return `${MONTHS[sign.start.m]} ${sign.start.d} – ${MONTHS[sign.end.m]} ${sign.end.d}`;
}

export default function ZodiacDirectoryPage({ route, content, config }: NativeRouteProps) {
  return <>
    <SiteHeader config={config} currentPath={route.path} />
    <main id="main">
      <Section id="zodiac-index" level={1} title={content.h1} lead={content.heroText}>
        <ul className="zdc-sign-grid">
          {SIGNS.map((sign) => <li key={sign.id}>
            <span className={`element-dot ${sign.element}`} aria-hidden="true" />
            <div><strong>{sign.name}</strong><span>{dateRange(sign)}</span></div>
            <small>{sign.element} · {sign.modality}</small>
          </li>)}
        </ul>
      </Section>
      <Section id="pair-guides" title="A few pairings to explore" lead="Every score uses the same published rule table. These guides explain a handful of combinations in more detail.">
        <ul className="zdc-pair-links">
          {POPULAR_PAIRS.map(({ a, b, href }) => {
            const signA = SIGNS.find((sign) => sign.id === a)!;
            const signB = SIGNS.find((sign) => sign.id === b)!;
            return <li key={href}><a href={href}>{signA.name} &amp; {signB.name}</a></li>;
          })}
        </ul>
      </Section>
      <Section id="faq" title="Common questions">
        <Faq items={[
          { question: "What does the score describe?", answer: "It compares broad Sun-sign element and modality patterns. It is a rule-based astrology model, not a measure of whether a relationship will succeed." },
          { question: "Why are there 78 combinations?", answer: "There are 12 signs, and each unordered pair is listed once, including the 12 same-sign pairs." },
        ]} />
      </Section>
      <Section id="calculator-link" title="Try a pairing">
        <p><a className="ss-primary" href="/">Open the free compatibility calculator</a></p>
        <p className="zdc-credit">Prefer to scan every score at once? The <a href="/compatibility/">zodiac compatibility chart</a> lists all 78 pairs in one table.</p>
      </Section>
    </main>
    <SiteFooter config={config} />
  </>;
}

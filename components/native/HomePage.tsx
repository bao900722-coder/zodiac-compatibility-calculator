import { HeroTool, Section, Faq, Points, Closing } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import Calculator from "./Calculator";
import SignLookup from "./SignLookup";
import { uiStringsFor } from "@/lib/ui-strings";
import { renderCopy } from "@/lib/render-copy";
import { computePair, SIGNS } from "@/lib/match";
import type { NativeRouteProps } from "./registry";

type HomeSection = {
  id: string;
  title: string;
  body?: string;
  cta?: { label: string; href: string };
  items?: { title: string; body: string }[];
  steps?: { title: string; body: string }[];
  table?: {
    caption: string;
    columns: string[];
    rows: { cells: string[]; sourceUrl?: string; status?: string; observedAt?: string }[];
    lastCheckedAt?: string;
  };
  image?: { src: string; alt: string; credit: string; sourceUrl: string };
};

/** The section's own photograph, with the licence credit the copy asks for. */
function SectionImage({ image }: { image: NonNullable<HomeSection["image"]> }) {
  return (
    <figure className="zdc-section-image">
      <img src={image.src} alt={image.alt} loading="lazy" />
      <figcaption>
        Photo: <a href={image.sourceUrl} rel="noopener">{image.credit}</a>
      </figcaption>
    </figure>
  );
}

/** The rule table from the approved copy, with its sources and check date. */
function RuleTable({ table }: { table: NonNullable<HomeSection["table"]> }) {
  return (
    <figure className="zdc-table">
      <figcaption>
        {table.caption}
        {table.lastCheckedAt ? (
          <>
            {" "}Checked <time dateTime={table.lastCheckedAt}>{table.lastCheckedAt}</time>.
          </>
        ) : null}
      </figcaption>
      <div className="ss-scroll">
        <table>
          <thead>
            <tr>
              {table.columns.map((column) => (
                <th key={column} scope="col">{column}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row) => (
              <tr key={row.cells.join("|")}>
                <th scope="row">{row.cells[0]}</th>
                {row.cells.slice(1).map((cell, index) => (
                  <td key={index}>
                    {cell}
                    {index === row.cells.length - 2 && row.sourceUrl ? (
                      <>
                        {" "}
                        <a href={row.sourceUrl}>source</a>
                      </>
                    ) : null}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}

/** The product's own result, drawn in code: the calculator's real output for one pair. */
function ScoreFigure({ a, b, caption }: { a: string; b: string; caption: string }) {
  const pair = computePair(a, b);
  if (!pair) return null;
  const bars = [
    { label: "Overall match", value: pair.score },
    { label: "Temperament", value: pair.temperamentScore },
    { label: "Everyday pace", value: pair.paceScore },
  ];
  const dims = pair.dimensionScores.map((d) => `${stringsForDimension(d.id)} ${d.score}`).join(" · ");
  return (
    <figure className="zdc-scorefig">
      <figcaption>{caption}</figcaption>
      <div className="zdc-scorefig-bars">
        {bars.map((bar) => (
          <div key={bar.label} className="zdc-scorefig-row">
            <span className="zdc-scorefig-label">{bar.label}</span>
            <span
              className="zdc-scorefig-track"
              role="meter"
              aria-label={bar.label}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={bar.value}
            >
              <span style={{ width: `${bar.value}%` }} />
            </span>
            <strong className="zdc-scorefig-value">{bar.value}</strong>
          </div>
        ))}
      </div>
      <p className="zdc-scorefig-dims">{pair.bandLabel}: {dims}</p>
    </figure>
  );
}

/** The dimension label from the calculator's own strings. */
function stringsForDimension(id: string): string {
  const s = (uiStringsFor("en") as unknown as Record<string, string>)[id];
  return s ?? id;
}

/** The engine's real aspect scores for one example sign, from the same table the tool uses. */
function AspectScoreTable() {
  const rows = SIGNS.slice(0, 7).map((sign, k) => {
    const pair = computePair("aries", sign.id);
    return pair ? { angle: `${pair.aspect.degrees}°`, aspect: pair.aspect.name, example: `Aries & ${sign.name}`, score: pair.score } : null;
  }).filter(Boolean) as { angle: string; aspect: string; example: string; score: number }[];
  return (
    <figure className="zdc-table">
      <figcaption>The classical aspect sets the base score. These are the tool's own values for pairs with Aries.</figcaption>
      <div className="ss-scroll">
        <table>
          <thead>
            <tr>
              <th scope="col">Angle between the signs</th>
              <th scope="col">Aspect</th>
              <th scope="col">Example pair</th>
              <th scope="col">Base score</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.example}>
                <th scope="row">{row.angle}</th>
                <td>{row.aspect}</td>
                <td>{row.example}</td>
                <td>{row.score}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}

/** A code-drawn zodiac wheel with the aspect angles from Aries, in the site's palette. */
function AspectWheel() {
  const cx = 130, cy = 130, r = 96;
  const point = (i: number) => {
    const a = (i * 30 - 90) * (Math.PI / 180);
    return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
  };
  const flow: [number, string][] = [[2, "var(--accent)"], [4, "var(--accent)"], [1, "var(--line)"], [6, "var(--line)"]];
  const chord: [number, string][] = [[3, "var(--muted)"], [5, "var(--muted)"]];
  const chords = [...flow, ...chord].map(([k, color], index) => {
    const p = point(k);
    return <line key={index} x1={point(0).x} y1={point(0).y} x2={p.x} y2={p.y} stroke={color} strokeWidth={2} />;
  });
  const dots = SIGNS.map((sign, i) => {
    const p = point(i);
    return (
      <g key={sign.id}>
        <circle cx={p.x} cy={p.y} r={4} fill="var(--accent)" />
        <text
          x={cx + (r + 18) * Math.cos((i * 30 - 90) * (Math.PI / 180))}
          y={cy + (r + 18) * Math.sin((i * 30 - 90) * (Math.PI / 180))}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize="10"
          fill="var(--text)"
        >
          {sign.name.slice(0, 3)}
        </text>
      </g>
    );
  });
  return (
    <figure className="zdc-aspectwheel">
      <figcaption>
        The zodiac wheel, seen from Aries: flowing angles (trine 120°, sextile 60°) score high;
        tense ones (square 90°, quincunx 150°) score low.
      </figcaption>
      <svg viewBox="0 0 260 260" width={260} height={260} role="img" aria-label="Zodiac wheel diagram showing the aspect angles from Aries to the other eleven signs">
        <circle cx={cx} cy={cy} r={r} fill="var(--surface-alt)" stroke="var(--line)" />
        {chords}
        {dots}
        <circle cx={point(0).x} cy={point(0).y} r={6} fill="var(--accent)" />
        <circle cx={cx} cy={cy} r={3} fill="var(--muted)" />
      </svg>
      <div className="zdc-legend">
        <span><i style={{ background: "var(--accent)" }} /> flows easily</span>
        <span><i style={{ background: "var(--line)" }} /> adjacent, needs adjustment</span>
        <span><i style={{ background: "var(--muted)" }} /> friction, scored honestly</span>
      </div>
    </figure>
  );
}

export default function HomePage({ route, content, config }: NativeRouteProps) {
  const strings = uiStringsFor(config.language || "en");
  const sections = (content.sections ?? []) as HomeSection[];
  const faq = (content.faq ?? []) as { question: string; answer: string }[];
  const ctas = content.ctas ?? [];
  return (
    <>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main">
        <HeroTool id="tool" title={content.h1} intro={content.heroText}>
          <Calculator strings={strings} brand={config.brandName} />
        </HeroTool>
        {ctas.length ? (
          <p className="home-ctas">
            {ctas.map((cta) => (
              <a key={cta.href} href={cta.href}>{cta.label}</a>
            ))}
          </p>
        ) : null}
        {sections.map((section) => {
          if (section.id === "faq") {
            return (
              <Section key={section.id} id={section.id} title={section.title} lead={section.body}>
                <Faq items={faq} />
                <p className="back-tool">
                  <a href="#tool">{strings.backToTool}</a>
                </p>
              </Section>
            );
          }
          if (section.cta) {
            return (
              <Closing
                key={section.id}
                id={section.id}
                title={section.title}
                line={section.body}
                action={
                  <a className="ss-primary" href={section.cta.href}>
                    {section.cta.label}
                  </a>
                }
              />
            );
          }
          return (
            <Section key={section.id} id={section.id} title={section.title} lead={section.body}>
              {section.steps?.length ? (
                <ol className="zdc-steps">
                  {section.steps.map((step) => (
                    <li key={step.title}>
                      <h3>{step.title}</h3>
                      <p>{renderCopy(step.body)}</p>
                    </li>
                  ))}
                </ol>
              ) : null}
              {section.id === "how-it-works" ? <AspectScoreTable /> : null}
              {section.id === "how-it-works" ? <AspectWheel /> : null}
              {section.image ? <SectionImage image={section.image} /> : null}
              {section.table ? <RuleTable table={section.table} /> : null}
              {section.id === "sign-dates" ? <SignLookup strings={strings} /> : null}
              {section.items?.length ? (
                <Points items={section.items.map((item) => ({ title: item.title, text: item.body }))} />
              ) : null}
              {section.id === "checked-example" ? (
                <ScoreFigure
                  a="leo"
                  b="aquarius"
                  caption="The calculator's own output for Leo & Aquarius, checked December 15, 2026."
                />
              ) : null}
            </Section>
          );
        })}
      </main>
      <SiteFooter config={config} />
    </>
  );
}

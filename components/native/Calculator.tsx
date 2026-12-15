"use client";

import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { Field, Fields, PrimaryAction, ToolFrame } from "../Layout";
import { formatMessage, type UiStrings } from "@/lib/ui-strings";
import { SIGNS, computePair, isNearSignBoundary, parseBirthday, verdictKey } from "@/lib/match";
import { buildPairInterpretation } from "@/lib/interpretation";

type PairResult = NonNullable<ReturnType<typeof computePair>>;
type Sign = (typeof SIGNS)[number];

/** Element colours, shared by the wheel's nodes and the shareable card. */
const DOT: Record<string, string> = {
  fire: "#E4693B",
  earth: "#7C9A5A",
  air: "#D9C25E",
  water: "#5E9BB0",
};

function ElementReadout({ sign }: { sign: Sign }) {
  return (
    <span className="zdc-element">
      <span className={`element-dot ${sign.element}`} aria-hidden="true" />
      {sign.element}
    </span>
  );
}

/** The aspect wheel: twelve ticks, the pair's chord, the score at the centre. */
function Ring({ result, strings }: { result: PairResult; strings: UiStrings }) {
  const at = (index: number, radius: number) => {
    const rad = ((index * 30 - 90) * Math.PI) / 180;
    return { x: 140 + radius * Math.cos(rad), y: 140 + radius * Math.sin(rad) };
  };
  const indexA = SIGNS.findIndex((sign) => sign.id === result.a.id);
  const indexB = SIGNS.findIndex((sign) => sign.id === result.b.id);
  return (
    <svg
      className="zdc-ring"
      viewBox="0 0 280 280"
      role="img"
      aria-label={formatMessage(strings.ariaResult, {
        a: result.a.name,
        b: result.b.name,
        score: result.score,
        aspect: result.aspect.name,
      })}
    >
      <circle className="zdc-ring-track" cx="140" cy="140" r="112" />
      {SIGNS.map((sign, index) => {
        const inner = at(index, 106);
        const outer = at(index, 118);
        const label = at(index, 133);
        const inPair = index === indexA || index === indexB;
        return (
          <g key={sign.id} className={`zdc-tick${inPair ? " is-in" : ""}`}>
            <line x1={inner.x} y1={inner.y} x2={outer.x} y2={outer.y} />
            <text x={label.x} y={label.y} textAnchor="middle" dominantBaseline="central">
              {sign.name.slice(0, 3)}
            </text>
          </g>
        );
      })}
      {indexA === indexB ? (
        <circle className={`zdc-node ${result.a.element}`} cx={at(indexA, 112).x} cy={at(indexA, 112).y} r="9" />
      ) : (
        <>
          <line
            className="zdc-chord"
            x1={at(indexA, 112).x}
            y1={at(indexA, 112).y}
            x2={at(indexB, 112).x}
            y2={at(indexB, 112).y}
          />
          <circle className={`zdc-node ${result.a.element}`} cx={at(indexA, 112).x} cy={at(indexA, 112).y} r="7" />
          <circle className={`zdc-node ${result.b.element}`} cx={at(indexB, 112).x} cy={at(indexB, 112).y} r="7" />
        </>
      )}
      <text className="zdc-score" x="140" y="136">{result.score}%</text>
      <text className="zdc-score-word" x="140" y="168">{strings.matchWord}</text>
    </svg>
  );
}

/** The shareable result card, drawn on a canvas from the real result. */
async function drawCard(pair: PairResult, strings: UiStrings, brand: string | undefined, nameA: string, nameB: string): Promise<Blob | null> {
  try {
    await Promise.all([
      document.fonts.load("64px Gloock"),
      document.fonts.load("500 30px 'Instrument Sans'"),
    ]).catch(() => undefined);
  } catch {
    /* the fallback serif is fine */
  }
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const cx = W / 2;
  const cy = 560;
  const r = 300;
  const at = (index: number, radius: number) => {
    const rad = ((index * 30 - 90) * Math.PI) / 180;
    return { x: cx + radius * Math.cos(rad), y: cy + radius * Math.sin(rad) };
  };
  ctx.fillStyle = "#0E262B";
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#EFE9DB";
  ctx.font = "64px Gloock, Georgia, serif";
  ctx.fillText(`${nameA || pair.a.name} & ${nameB || pair.b.name}`, cx, 106);
  ctx.strokeStyle = "#3C6A6E";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = "26px 'Instrument Sans', Arial, sans-serif";
  SIGNS.forEach((sign, index) => {
    const inner = at(index, r - 8);
    const outer = at(index, r + 8);
    const label = at(index, r + 38);
    ctx.beginPath();
    ctx.moveTo(inner.x, inner.y);
    ctx.lineTo(outer.x, outer.y);
    ctx.stroke();
    ctx.fillStyle = "#9FC9C4";
    ctx.fillText(sign.name.slice(0, 3), label.x, label.y);
  });
  const ia = SIGNS.findIndex((sign) => sign.id === pair.a.id);
  const ib = SIGNS.findIndex((sign) => sign.id === pair.b.id);
  ctx.lineCap = "round";
  if (ia === ib) {
    const p = at(ia, r);
    ctx.fillStyle = DOT[SIGNS[ia].element];
    ctx.beginPath();
    ctx.arc(p.x, p.y, 15, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const pa = at(ia, r);
    const pb = at(ib, r);
    ctx.strokeStyle = "#E7B04A";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(pa.x, pa.y);
    ctx.lineTo(pb.x, pb.y);
    ctx.stroke();
    ctx.fillStyle = DOT[SIGNS[ia].element];
    ctx.beginPath();
    ctx.arc(pa.x, pa.y, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = DOT[SIGNS[ib].element];
    ctx.beginPath();
    ctx.arc(pb.x, pb.y, 13, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#E7B04A";
  ctx.font = "150px Gloock, Georgia, serif";
  ctx.fillText(`${pair.score}%`, cx, cy + 8);
  ctx.fillStyle = "#EFE9DB";
  ctx.font = "500 34px 'Instrument Sans', Arial, sans-serif";
  ctx.fillText(strings.matchWord, cx, cy + 112);
  const base = cy + r + 92;
  ctx.fillStyle = "#EFE9DB";
  ctx.font = "600 44px 'Instrument Sans', Arial, sans-serif";
  ctx.fillText(String(strings[verdictKey(pair.score)]), cx, base);
  ctx.fillStyle = "#9FC9C4";
  ctx.font = "30px 'Instrument Sans', Arial, sans-serif";
  ctx.fillText(`${pair.aspect.name} (${pair.aspect.degrees}\u00B0)`, cx, base + 58);
  ctx.fillStyle = "#9FC9C4";
  ctx.font = "28px 'Instrument Sans', Arial, sans-serif";
  ctx.fillText(brand || "Zodiac Compatibility Calculator", cx, H - 72);
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
}

export default function Calculator({ strings, brand, resultOnly = false, initialA = "", initialB = "", autoRun = false }: { strings: UiStrings; brand?: string; resultOnly?: boolean; initialA?: string; initialB?: string; autoRun?: boolean }) {
  const [a, setA] = useState(initialA || "leo");
  const [b, setB] = useState(initialB || "aries");
  const [nameA, setNameA] = useState("");
  const [nameB, setNameB] = useState("");
  const [birthA, setBirthA] = useState("");
  const [birthB, setBirthB] = useState("");
  const [badA, setBadA] = useState(false);
  const [badB, setBadB] = useState(false);
  const [entryMode, setEntryMode] = useState<"sign" | "birth">("sign");
  const [result, setResult] = useState<PairResult | null>(() =>
    // Pair pages (autoRun) render their fixed pair's real score on the server,
    // so the preloaded result is in the HTML before any script runs.
    autoRun && initialA && initialB ? computePair(initialA, initialB) : null,
  );
  const [resultLoaded, setResultLoaded] = useState(!resultOnly);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const timer = useRef<number | null>(null);
  const latest = useRef({ a, b, live: false, busy: false });
  const derivedA = birthA.trim() ? parseBirthday(birthA.trim()) : null;
  const derivedB = birthB.trim() ? parseBirthday(birthB.trim()) : null;
  const interpretation = result ? buildPairInterpretation(result) : null;
  latest.current = { a, b, live: result !== null, busy };

  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);

  useEffect(() => {
    if (!resultOnly) return;
    try {
      const saved = sessionStorage.getItem("zdc:last-result");
      const value = saved ? JSON.parse(saved) as { a?: string; b?: string; nameA?: string; nameB?: string } : null;
      if (value?.a && value?.b) {
        const pair = computePair(value.a, value.b);
        if (pair) {
          setA(value.a); setB(value.b);
          setNameA(value.nameA ?? ""); setNameB(value.nameB ?? "");
          setResult(pair);
        }
      }
    } catch {
      sessionStorage.removeItem("zdc:last-result");
    } finally {
      setResultLoaded(true);
    }
  }, [resultOnly]);

  const run = () => {
    if (latest.current.busy) return;
    if (!latest.current.a || !latest.current.b) return;
    setBusy(true);
    setNotice(null);
    timer.current = window.setTimeout(() => {
      const pair = computePair(latest.current.a, latest.current.b);
      if (!pair) { setResult(null); setBusy(false); return; }
      setBusy(false);
      setResult(pair);
    }, 420);
  };

  // After the first result the tool re-scores in place as either input changes.
  useEffect(() => {
    if (!latest.current.live || latest.current.busy) return;
    if (!a || !b) { setResult(null); return; }
    setResult(computePair(a, b));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [a, b]);

  // Pair pages preload a fixed pair (e.g. Aries & Taurus): show that pair's
  // real score at once, through the same engine and live-update path.
  const bootstrapped = useRef(false);
  useEffect(() => {
    if (!autoRun || bootstrapped.current) return;
    bootstrapped.current = true;
    const pair = initialA && initialB ? computePair(initialA, initialB) : null;
    if (pair) { latest.current.live = true; setResult(pair); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setBirth = (side: "a" | "b", raw: string) => {
    const text = raw.trim();
    // A birth date arriving in sign mode (typed, autofilled or restored)
    // switches the tool to birth mode: the field becomes visible at once.
    if (text) setEntryMode("birth");
    if (side === "a") {
      setBirthA(raw);
      if (!text) { setBadA(false); return; }
      const sign = parseBirthday(text);
      setBadA(!sign);
      if (sign) setA(sign.id);
    } else {
      setBirthB(raw);
      if (!text) { setBadB(false); return; }
      const sign = parseBirthday(text);
      setBadB(!sign);
      if (sign) setB(sign.id);
    }
  };

  const copy = async () => {
    if (!result) return;
    const text = `${nameA.trim() || result.a.name} & ${nameB.trim() || result.b.name}: ${result.score}% match — ${result.aspect.name} (${result.aspect.degrees}\u00B0). ${result.reading}`;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      try {
        const area = document.createElement("textarea");
        area.value = text;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        document.execCommand("copy");
        area.remove();
      } catch {
        setNotice(strings.copyFailed);
        return;
      }
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2500);
  };

  const download = async () => {
    if (!result) return;
    try {
      const blob = await drawCard(result, strings, brand, nameA.trim(), nameB.trim());
      if (!blob) { setNotice(strings.saveFailed); return; }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `zodiac-${result.a.id}-${result.b.id}-${result.score}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    } catch {
      setNotice(strings.saveFailed);
    }
  };

  const reset = () => {
    if (timer.current) window.clearTimeout(timer.current);
    setBusy(false);
    setResult(null);
    setA("");
    setB("");
    setBirthA("");
    setBirthB("");
    setBadA(false);
    setBadB(false);
    setEntryMode("sign");
    setCopied(false);
    setNotice(null);
  };

  // The example pair: fills every input the tool reads (names, birthdays; the
  // signs follow from the birthdays), so a visitor sees a real result at once.
  const example = () => {
    if (timer.current) window.clearTimeout(timer.current);
    setBusy(false);
    setResult(null);
    setNameA("Maya");
    setNameB("Theo");
    setBirthA("1990-08-04");
    setBirthB("1992-02-09");
    setBadA(false);
    setBadB(false);
    setCopied(false);
    setNotice(null);
    setA("leo");
    setB("aquarius");
    setEntryMode("birth");
  };

  const notReady = !a || !b;

  const signField = (
    side: "a" | "b",
    id: string,
    hook: string,
    label: string,
    value: string,
    onChange: (event: ChangeEvent<HTMLSelectElement>) => void,
  ) => {
    const chosen = SIGNS.find((sign) => sign.id === value);
    return (
      <Field
        label={label}
        htmlFor={id}
        value={chosen ? <ElementReadout sign={chosen} /> : null}
      >
        <select id={id} data-tool-input={hook} value={value} onChange={onChange}>
          <option value="" disabled>{strings.signPlaceholder}</option>
          {SIGNS.map((sign) => (
            <option key={sign.id} value={sign.id}>{sign.name}</option>
          ))}
        </select>
      </Field>
    );
  };

  const birthField = (
    side: "a" | "b",
    id: string,
    hook: string,
    label: string,
    value: string,
    bad: boolean,
    derived: ReturnType<typeof parseBirthday>,
    onChange: (raw: string) => void,
  ): ReactNode => (
    <Field
      label={label}
      htmlFor={id}
      value={
        derived && !bad ? (
          <span className="zdc-derived-wrap">
            <span className="zdc-derived">{formatMessage(strings.derivedSign, { sign: derived.name })}</span>
            {isNearSignBoundary(value) ? <span className="zdc-cusp">{strings.cuspNotice}</span> : null}
          </span>
        ) : bad ? (
          <span className="zdc-warn">{strings.birthdayBad}</span>
        ) : null
      }
    >
      <input
        id={id}
        type="text"
        data-tool-input={hook}
        autoComplete="off"
        inputMode="numeric"
        maxLength={10}
        placeholder={strings.birthdayPlaceholder}
        value={value}
        aria-invalid={bad || undefined}
        onChange={(event) => onChange(event.target.value)}
      />
    </Field>
  );

  return (
    <div data-capability="pair-match" data-operation="score" data-state={busy ? "working" : result ? "success" : "idle"}>
      <ToolFrame
      label={strings.toolLabel}
      state={busy ? "working" : result ? "success" : "idle"}
      input={!resultOnly ? (
        <div
          className="zdc-form"
          onKeyDown={(event) => {
            if (event.key === "Enter") run();
          }}
        >
          <div className="zdc-mode-toggle" role="group" aria-label={strings.toolLabel}>
            <button
              type="button"
              className={`zdc-mode-btn${entryMode === "sign" ? " is-active" : ""}`}
              aria-pressed={entryMode === "sign"}
              onClick={() => setEntryMode("sign")}
            >
              {strings.entryModeSign}
            </button>
            <button
              type="button"
              className={`zdc-mode-btn${entryMode === "birth" ? " is-active" : ""}`}
              aria-pressed={entryMode === "birth"}
              onClick={() => setEntryMode("birth")}
            >
              {strings.entryModeBirth}
            </button>
          </div>
          <Fields className="zdc-people">
            <div className="zdc-person">
              <div className={`zdc-pane${entryMode === "sign" ? "" : " zdc-off"}`}>
                {signField("a", "zdc-sign-a", "sign-a", strings.yourSign, a, (event) => setA(event.target.value))}
              </div>
              <div className={`zdc-pane${entryMode === "birth" ? "" : " zdc-off"}`}>
                {birthField("a", "zdc-birth-a", "date-a", strings.orYourBirthday, birthA, badA, derivedA, (raw) => setBirth("a", raw))}
              </div>
            </div>
            <div className="zdc-person">
              <div className={`zdc-pane${entryMode === "sign" ? "" : " zdc-off"}`}>
                {signField("b", "zdc-sign-b", "sign-b", strings.theirSign, b, (event) => setB(event.target.value))}
              </div>
              <div className={`zdc-pane${entryMode === "birth" ? "" : " zdc-off"}`}>
                {birthField("b", "zdc-birth-b", "date-b", strings.orTheirBirthday, birthB, badB, derivedB, (raw) => setBirth("b", raw))}
              </div>
            </div>
          </Fields>
          <details className="zdc-more">
            <summary>{strings.moreOptions}</summary>
            <div className="zdc-more-grid">
              <div className="zdc-person">
                <label htmlFor="zdc-name-a">{strings.yourName}</label>
                <input id="zdc-name-a" type="text" autoComplete="given-name" value={nameA} onChange={(event) => setNameA(event.target.value)} />
              </div>
              <div className="zdc-person">
                <label htmlFor="zdc-name-b">{strings.theirName}</label>
                <input id="zdc-name-b" type="text" autoComplete="off" value={nameB} onChange={(event) => setNameB(event.target.value)} />
              </div>
            </div>
          </details>
          <PrimaryAction
            type="button"
            onClick={run}
            data-jtbd-action="calculate"
            aria-disabled={notReady || undefined}
            aria-busy={busy || undefined}
          >
            {busy ? strings.working : notReady ? strings.calculateNeed : strings.calculate}
          </PrimaryAction>
          <div className="zdc-example-row">
            <button
              type="button"
              className="zdc-example-link"
              data-shipsite-example
              onClick={example}
            >
              {strings.tryExample}
            </button>
            <span className="zdc-example-credit" data-shipsite-example-credit>
              {strings.exampleCredit}
            </span>
          </div>
        </div>
      ) : undefined}
      result={result ? (
        <div className="zdc-result" aria-live="polite">
          {result ? (
            <div className="zdc-well" data-tool-output>
              <div className="zdc-ring-wrap" key={`${result.a.id}-${result.b.id}`}>
                <Ring result={result} strings={strings} />
              </div>
              <div className="zdc-answer">
                <p className="zdc-pair">{nameA.trim() || result.a.name} &amp; {nameB.trim() || result.b.name}</p>
                <p className="zdc-verdict">{String(strings[verdictKey(result.score)])}</p>
                <div className="zdc-score-breakdown" role="group" aria-label="Score breakdown">
                  <div><span>{strings.temperament}</span><strong>{result.temperamentScore}</strong></div>
                  <div><span>{strings.everydayPace}</span><strong>{result.paceScore}</strong></div>
                </div>
                <p className="zdc-aspect">{strings.wheelContext}: {result.aspect.name} ({result.aspect.degrees}°), {strings.wheelNotScored}.</p>
                <p className="zdc-reading">{result.reading}</p>
                <div className="zdc-actions">
                  <button type="button" className="ss-secondary" onClick={() => void copy()}>
                    {copied ? strings.copied : strings.copyResult}
                  </button>
                  <button type="button" className="ss-secondary" data-shipsite-export="png" onClick={() => void download()}>
                    {strings.downloadCard}
                  </button>
                  {resultOnly ? (
                    <a className="ss-link" href="/">{strings.calculateAnother}</a>
                  ) : (
                    <button type="button" className="ss-link" onClick={reset}>{strings.startOver}</button>
                  )}
                </div>
                {notice ? <p className="zdc-notice" role="status">{notice}</p> : null}
                <details className="zdc-fold">
                  <summary>{strings.fullReading}</summary>
                  <section className="zdc-story-section" aria-labelledby="zdc-overview-title">
                  <h3 id="zdc-overview-title">{strings.overviewTitle}</h3>
                  {interpretation?.overview.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
                </section>
                <section className="zdc-dimensions" aria-labelledby="zdc-dimensions-title">
                  <h3 id="zdc-dimensions-title">{strings.dimensionTitle}</h3>
                  <div className="zdc-dimension-grid">
                    {result.dimensionScores.map(({ id, score }) => (
                      <div className="zdc-dimension" key={id}>
                        <div className="zdc-dimension-label"><span>{strings[id as keyof UiStrings]}</span><span>{score}%</span></div>
                        <div className="zdc-dimension-track" role="meter" aria-label={strings[id as keyof UiStrings]} aria-valuemin={0} aria-valuemax={100} aria-valuenow={score}>
                          <span style={{ width: `${score}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="zdc-dimension-note">{strings.dimensionNote}</p>
                </section>
                <p className="zdc-credit">
                  <a href="https://huggingface.co/datasets/fatesight/sun-sign-compatibility">{strings.scoreSource}</a>
                  {" · "}<a href={result.sourceUrl}>{strings.sourcePair}</a>
                  {" · "}<a href="https://huggingface.co/datasets/fatesight/sun-sign-compatibility">CC BY 4.0</a>
                </p>
                <aside className="zdc-next-step">
                  <p className="zdc-next-step-kicker">{strings.nextStepTitle}</p>
                  <p>{strings.nextStepCopy}</p>
                  <div className="zdc-next-offer">
                    <a
                      className="ss-link"
                      href="/pricing/"
                    >{strings.deepDiveCta}</a>
                    <p>{strings.deepDiveHint}</p>
                  </div>
                </aside>
                <section className="zdc-dimension-readings" aria-label={strings.dimensionTitle}>
                  {interpretation?.dimensions.map((dimension) => (
                    <article className="zdc-dimension-reading" key={dimension.id}>
                      <header>
                        <h3>{strings[dimension.id as keyof UiStrings]}</h3>
                        <strong>{dimension.score}%</strong>
                      </header>
                      {dimension.paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
                    </article>
                  ))}
                </section>
                <div className="zdc-takeaways">
                  {[
                    { title: strings.strengthsTitle, items: interpretation?.strengths ?? [], className: "is-strength" },
                    { title: strings.challengesTitle, items: interpretation?.challenges ?? [], className: "is-challenge" },
                    { title: strings.tipsTitle, items: interpretation?.tips ?? [], className: "is-tip" },
                  ].map((group) => (
                    <section className={`zdc-takeaway ${group.className}`} key={group.title}>
                      <h3>{group.title}</h3>
                      <ul>{group.items.map((item, index) => <li key={index}>{item}</li>)}</ul>
                    </section>
                  ))}
                </div>
              </details>
            </div>
            </div>
          ) : resultOnly && resultLoaded ? (
            <div className="zdc-result-empty">
              <p>{strings.resultPageEmpty}</p>
              <a className="zdc-next-primary" href="/">{strings.calculateAnother}</a>
            </div>
          ) : resultOnly ? null : (
            <div className="zdc-result" aria-live="polite">
              <p className="zdc-idle">{strings.resultPlaceholder}</p>
            </div>
          )}
        </div>
      ) : undefined}
    />
    </div>
  );
}

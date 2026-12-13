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

export default function Calculator({ strings, brand, resultOnly = false }: { strings: UiStrings; brand?: string; resultOnly?: boolean }) {
  const [a, setA] = useState("leo");
  const [b, setB] = useState("aries");
  const [nameA, setNameA] = useState("");
  const [nameB, setNameB] = useState("");
  const [birthA, setBirthA] = useState("");
  const [birthB, setBirthB] = useState("");
  const [mode, setMode] = useState<"two-signs" | "two-birthdays" | "own-sign">("two-signs");
  const [own, setOwn] = useState("");
  const [single, setSingle] = useState<{ sign: string; best: { id: string; name: string; score: number }[] } | null>(null);
  const [badA, setBadA] = useState(false);
  const [badB, setBadB] = useState(false);
  const [result, setResult] = useState<PairResult | null>(null);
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

  const topFor = (id: string) =>
    SIGNS.filter((s) => s.id !== id)
      .map((s) => ({ id: s.id, name: s.name, score: computePair(id, s.id)?.score ?? 0 }))
      .sort((x, y) => y.score - x.score)
      .slice(0, 3);

  const run = () => {
    if (latest.current.busy) return;
    if (mode === "own-sign") {
      if (!own) return;
      setBusy(true);
      setNotice(null);
      timer.current = window.setTimeout(() => {
        setSingle({ sign: own, best: topFor(own) });
        setResult(null);
        setBusy(false);
      }, 420);
      return;
    }
    if (!latest.current.a || !latest.current.b) {
      const only =
        mode === "two-birthdays" && derivedA && !derivedB ? derivedA
        : mode === "two-birthdays" && derivedB && !derivedA ? derivedB
        : null;
      if (!only) return;
      setBusy(true);
      setNotice(null);
      timer.current = window.setTimeout(() => {
        setSingle({ sign: only.id, best: topFor(only.id) });
        setResult(null);
        setBusy(false);
      }, 420);
      return;
    }
    setBusy(true);
    setNotice(null);
    timer.current = window.setTimeout(() => {
      const pair = computePair(latest.current.a, latest.current.b);
      if (!pair) { setResult(null); setBusy(false); return; }
      setSingle(null);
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

  const setBirth = (side: "a" | "b", raw: string) => {
    const text = raw.trim();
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
    setSingle(null);
    setOwn("");
    setA("");
    setB("");
    setBirthA("");
    setBirthB("");
    setBadA(false);
    setBadB(false);
    setCopied(false);
    setNotice(null);
  };

  const notReady =
    mode === "own-sign" ? !own
    : mode === "two-birthdays" ? !derivedA && !derivedB
    : !a || !b;
  const needLabel =
    mode === "own-sign" ? strings.calculateNeedOwn
    : mode === "two-birthdays" ? strings.calculateNeedBirthday
    : strings.calculateNeed;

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
        className="ss-field"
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
    <div data-capability="pair-score" data-operation="score">
      <ToolFrame
      label={strings.toolLabel}
            state={busy ? "working" : (result || single) ? "success" : "idle"}
      input={!resultOnly ? (
        <div
          className="zdc-form"
          onKeyDown={(event) => {
            if (event.key === "Enter") run();
          }}
        >
          <Field label={strings.modeLabel} htmlFor="zdc-mode">
            <select
              id="zdc-mode"
              data-tool-input="mode"
              value={mode}
              onChange={(event) => setMode(event.target.value as "two-signs" | "two-birthdays" | "own-sign")}
            >
              <option value="two-signs">{strings.modeTwoSigns}</option>
              <option value="two-birthdays">{strings.modeTwoBirthdays}</option>
              <option value="own-sign">{strings.modeOwnSign}</option>
            </select>
          </Field>

          <Fields className="zdc-people">
            <div className={"zdc-group zdc-group-signs" + (mode === "two-signs" ? "" : " zdc-off")} hidden={mode !== "two-signs"}>
              <div className="zdc-person">
                <label htmlFor="zdc-name-a">{strings.yourName}</label>
                <input id="zdc-name-a" className="ss-field" type="text" autoComplete="given-name" value={nameA} onChange={(event) => setNameA(event.target.value)} />
                {signField("a", "zdc-sign-a", "sign1", strings.yourSign, a, (event) => setA(event.target.value))}
              </div>
              <div className="zdc-person">
                <label htmlFor="zdc-name-b">{strings.theirName}</label>
                <input id="zdc-name-b" className="ss-field" type="text" autoComplete="off" value={nameB} onChange={(event) => setNameB(event.target.value)} />
                {signField("b", "zdc-sign-b", "sign2", strings.theirSign, b, (event) => setB(event.target.value))}
              </div>
            </div>
            <div className={"zdc-group zdc-group-births" + (mode === "two-birthdays" ? "" : " zdc-off")} hidden={mode !== "two-birthdays"}>
              <div className="zdc-person">
                <label htmlFor="zdc-name-a">{strings.yourName}</label>
                <input id="zdc-name-a" className="ss-field" type="text" autoComplete="given-name" value={nameA} onChange={(event) => setNameA(event.target.value)} />
                {birthField("a", "zdc-birth-a", "birth1", strings.orYourBirthday, birthA, badA, derivedA, (raw) => setBirth("a", raw))}
              </div>
              <div className="zdc-person">
                <label htmlFor="zdc-name-b">{strings.theirName}</label>
                <input id="zdc-name-b" className="ss-field" type="text" autoComplete="off" value={nameB} onChange={(event) => setNameB(event.target.value)} />
                {birthField("b", "zdc-birth-b", "birth2", strings.orTheirBirthday, birthB, badB, derivedB, (raw) => setBirth("b", raw))}
              </div>
            </div>
            <div className={"zdc-group zdc-group-own" + (mode === "own-sign" ? "" : " zdc-off")} hidden={mode !== "own-sign"}>
              <div className="zdc-person">
                {signField("a", "zdc-own-sign", "ownsign", strings.ownSignLabel, own, (event) => setOwn(event.target.value))}
              </div>
            </div>
          </Fields>
          <PrimaryAction
            type="button"
            onClick={run}
            data-jtbd-action="calculate"
            aria-disabled={notReady || undefined}
            aria-busy={busy || undefined}
          >
            {busy ? strings.working : notReady ? needLabel : strings.calculate}
          </PrimaryAction>
        </div>
      ) : undefined}
      result={
        (result || single || (resultOnly && resultLoaded)) ? (
        <div className="zdc-result" aria-live="polite">
          {result ? (
            <div className="zdc-well" data-tool-output
              data-score={result.score}
              data-verdict={String(strings[verdictKey(result.score)])}
              data-aspect={result.aspect.name.toLowerCase()}>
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
                <div className="zdc-actions">
                  <button type="button" className="ss-secondary" onClick={() => void copy()}>
                    {copied ? strings.copied : strings.copyResult}
                  </button>
                  <button type="button" className="ss-secondary" onClick={() => void download()}>
                    {strings.downloadCard}
                  </button>
                  {resultOnly ? (
                    <a className="ss-link" href="/">{strings.calculateAnother}</a>
                  ) : (
                    <button type="button" className="ss-link" onClick={reset}>{strings.startOver}</button>
                  )}
                </div>
                {notice ? <p className="zdc-notice" role="status">{notice}</p> : null}
              </div>
            </div>
          ) : resultOnly && resultLoaded ? (
            <div className="zdc-result-empty">
              <p>{strings.resultPageEmpty}</p>
              <a className="zdc-next-primary" href="/">{strings.calculateAnother}</a>
            </div>
          ) : null}
        </div>
        ) : undefined
      }
    />
    </div>
  );
}

"use client";

// Birthday-to-sign lookup: the site's second tool. One text input, one
// submit, one result drawn from the same dataset the calculator reads.
// Nothing leaves the browser (lib/match runs in-page).
import { useMemo, useState, type FormEvent } from "react";
import { SIGNS, parseBirthday, isNearSignBoundary, type Sign } from "@/lib/match";
import type { UiStrings } from "@/lib/ui-strings";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function fmtDate(d: { m: number; d: number }): string {
  return `${MONTH_NAMES[d.m - 1]} ${d.d}`;
}

function fmtRange(sign: Sign): string {
  return `${fmtDate(sign.start)} – ${fmtDate(sign.end)}`;
}

function bestMatches(sign: Sign): string {
  return SIGNS
    .filter((s) => s.element === sign.element && s.id !== sign.id)
    .map((s) => s.name)
    .join(", ");
}

export default function SignLookup({ strings }: { strings: UiStrings }) {
  const [value, setValue] = useState("");
  const [result, setResult] = useState<Sign | null>(null);
  const [failed, setFailed] = useState(false);
  const nearBoundary = useMemo(() => isNearSignBoundary(value), [value]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const sign = parseBirthday(value);
    setFailed(sign === null);
    setResult(sign === null ? null : sign);
  }

  const ready = value.trim().length > 0;
  const state = failed ? "error" : result ? "success" : ready ? "ready" : "empty";

  return (
    <section
      className="zdc-lookup capability"
      data-capability="sign-lookup"
      data-operation="lookup"
      data-state={state}
      aria-label={strings.lookupTitle}
    >
      <h2 className="zdc-lookup-title">{strings.lookupTitle}</h2>
      <p className="zdc-lookup-hint">{strings.lookupHint}</p>
      <form className="capability-actions zdc-lookup-form" onSubmit={submit}>
        <label className="zdc-lookup-label" htmlFor="birth-date">
          {strings.lookupBirthdayLabel}
        </label>
        <input
          id="birth-date"
          name="birth-date"
          data-tool-input="birth-date"
          type="text"
          className="ss-field zdc-lookup-input"
          autoComplete="off"
          placeholder="1995-08-01 or August 1"
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        <button
          type="submit"
          className="ss-secondary zdc-lookup-btn"
          data-jtbd-action="lookup"
          aria-disabled={!ready}
          onClick={(e) => {
            if (!ready) {
              e.preventDefault();
              document.getElementById("birth-date")?.focus();
            }
          }}
        >
          {ready ? strings.lookupCta : strings.lookupNeed}
        </button>
        <div className="zdc-example-row">
          <button
            type="button"
            className="zdc-example-link"
            data-shipsite-example
            onClick={() => {
              setValue("August 4");
              setFailed(false);
              setResult(null);
            }}
          >
            {strings.tryExample}
          </button>
          <span className="zdc-example-credit" data-shipsite-example-credit>
            {strings.lookupExampleCredit}
          </span>
        </div>
      </form>
      {failed && !result ? (
        <p className="zdc-lookup-output zdc-lookup-error" data-tool-output>
          {strings.lookupBad}
        </p>
      ) : null}
      {result ? (
        <div className="zdc-lookup-output zdc-lookup-result" data-tool-output>
          <p className="zdc-lookup-sign">
            {strings.lookupYourSign}: <strong>{result.name}</strong>
          </p>
          <dl className="zdc-lookup-facts">
            <div>
              <dt>{strings.lookupDates}</dt>
              <dd>{fmtRange(result)}</dd>
            </div>
            <div>
              <dt>{strings.lookupElement}</dt>
              <dd>
                {result.element.charAt(0).toUpperCase() + result.element.slice(1)}
                <span className="zdc-lookup-matches"> · {strings.lookupBest}: {bestMatches(result)}</span>
              </dd>
            </div>
          </dl>
          {nearBoundary ? (
            <p className="zdc-lookup-cusp">{strings.cuspNotice}</p>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

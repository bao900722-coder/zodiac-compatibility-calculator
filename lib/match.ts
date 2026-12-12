// Western sun-sign compatibility engine.
//
// Two signs make one aspect by their distance on the zodiac wheel; the aspect,
// weighted by the pair's elements, becomes the 0–100 score. The rules are the
// classic ones Western astrology publishes for love compatibility (elements,
// modalities, opposite signs) — computed locally in the visitor's browser,
// no network, nothing stored.
import dataset from "./datasets/sign-pairs";

export type Element = "fire" | "earth" | "air" | "water";
export type Modality = "cardinal" | "fixed" | "mutable";

export type Sign = {
  id: string; // "aries"
  name: string; // "Aries"
  element: Element;
  modality: Modality;
  start: { m: number; d: number };
  end: { m: number; d: number };
};

const MONTHS: Record<string, number> = {
  jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4,
  may: 5, jun: 6, june: 6, jul: 7, july: 7, aug: 8, august: 8, sep: 9, sept: 9,
  september: 9, oct: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12,
};

const ELEMENTS: Element[] = ["fire", "earth", "air", "water"];
const MODALITIES: Modality[] = ["cardinal", "fixed", "mutable"];

/** Parse a dataset date range like "March 21 - April 19" into start/end. */
function parseRange(range: string): { start: { m: number; d: number }; end: { m: number; d: number } } | null {
  const m = range.match(/([A-Za-z]+)\s+(\d{1,2})\s*-\s*([A-Za-z]+)\s+(\d{1,2})/);
  if (!m) return null;
  const sm = MONTHS[m[1].toLowerCase()];
  const em = MONTHS[m[3].toLowerCase()];
  if (!sm || !em) return null;
  return { start: { m: sm, d: Number(m[2]) }, end: { m: em, d: Number(m[4]) } };
}

/** The twelve signs in zodiacal order (Aries first), dates from the dataset. */
export const SIGNS: Sign[] = dataset.records
  .map((r, i) => {
    const range = parseRange(r.fields["date-range"] ?? "") ?? { start: { m: 3, d: 21 }, end: { m: 4, d: 19 } };
    return {
      id: r.name.toLowerCase(),
      name: r.name,
      element: ELEMENTS[i % 4],
      modality: MODALITIES[i % 3],
      start: range.start,
      end: range.end,
    };
  });

export function signById(id: string): Sign | undefined {
  return SIGNS.find((s) => s.id === id);
}

/** The sign a date falls in; month 1–12, day 1–31, else null. */
export function signForDate(m: number, d: number): Sign | null {
  if (!Number.isInteger(m) || !Number.isInteger(d) || m < 1 || m > 12 || d < 1 || d > 31) return null;
  for (const s of SIGNS) {
    const { start, end } = s;
    if (start.m <= end.m) {
      const after = m > start.m || (m === start.m && d >= start.d);
      const before = m < end.m || (m === end.m && d <= end.d);
      if (after && before) return s;
    } else {
      // Capricorn wraps the year: Dec 22 – Jan 19.
      const tail = m > start.m || (m === start.m && d >= start.d);
      const head = m < end.m || (m === end.m && d <= end.d);
      if (tail || head) return s;
    }
  }
  return null;
}

/** Read a birthday the way a visitor writes it: "March 21", "21 March",
 * "3/21", "1998-03-21". Returns the sign, or null when unreadable. */
export function parseBirthday(input: string): Sign | null {
  const text = input.trim().toLowerCase();
  if (!text) return null;
  let m: number | null = null;
  let d: number | null = null;
  const iso = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  const dayFirst = text.match(/^(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]+)/);
  const monthFirst = text.match(/^([a-z]+)\.?\s+(\d{1,2})(?:st|nd|rd|th)?/);
  const numeric = text.match(/^(\d{1,2})[\/.\-](\d{1,2})/);
  if (iso) {
    m = Number(iso[2]); d = Number(iso[3]);
  } else if (dayFirst && MONTHS[dayFirst[2]]) {
    d = Number(dayFirst[1]); m = MONTHS[dayFirst[2]];
  } else if (monthFirst && MONTHS[monthFirst[1]]) {
    m = MONTHS[monthFirst[1]]; d = Number(monthFirst[2]);
  } else if (numeric) {
    m = Number(numeric[1]); d = Number(numeric[2]);
  }
  if (m === null || d === null) return null;
  return signForDate(m, d);
}

export type Aspect = { k: number; name: string; degrees: number; score: number };

/** The six aspects by circular distance on the wheel, with their base score. */
export const ASPECTS: Aspect[] = [
  { k: 0, name: "Conjunction", degrees: 0, score: 85 },
  { k: 1, name: "Semi-sextile", degrees: 30, score: 60 },
  { k: 2, name: "Sextile", degrees: 60, score: 84 },
  { k: 3, name: "Square", degrees: 90, score: 64 },
  { k: 4, name: "Trine", degrees: 120, score: 90 },
  { k: 5, name: "Quincunx", degrees: 150, score: 45 },
  { k: 6, name: "Opposition", degrees: 180, score: 75 },
];

/** The plain-English reading: names the aspect, the two elements, what the
 * pair tends to bring out. The aspect word stays lowercase in the sentence. */
function readingFor(k: number, a: Sign, b: Sign): string {
  switch (k) {
    case 0:
      return `A conjunction pairs the same sign twice: ${a.name} and ${b.name} share one ${a.element} rhythm, so the match feels immediate — and the blind spots are shared too.`;
    case 1:
      return `A semi-sextile sets neighbours side by side — ${a.element} next to ${b.element}. ${a.name} and ${b.name} rarely clash, but each has to slow down and explain themselves.`;
    case 2:
      return `A sextile links complementary elements, ${a.element} and ${b.element}: ${a.name} and ${b.name} spark each other's ideas and build the match at an easy, curious pace.`;
    case 3:
      return `A square puts ${a.element} against ${b.element} — ${a.name} and ${b.name} want the same goal by different means, which keeps the match lively, productive and demanding in equal measure.`;
    case 4:
      return `A trine between two ${a.element} signs flows without translation: ${a.name} and ${b.name} encourage each other's instincts from the first hour.`;
    case 5:
      return `A quincunx joins signs with nothing structurally in common — ${a.element} and ${b.element}. ${a.name} and ${b.name} keep adjusting, which makes the match interesting work.`;
    default:
      return `An opposition pairs complementary ${a.element} and ${b.element} signs across the wheel: ${a.name} and ${b.name} differ in temperament and pull on each other all the same.`;
  }
}

export type PairResult = {
  a: Sign;
  b: Sign;
  aspect: Aspect;
  score: number;
  reading: string;
};

/** Score one pair: the aspect between the two signs, weighted by element. */
export function computePair(aId: string, bId: string): PairResult | null {
  const a = signById(aId);
  const b = signById(bId);
  if (!a || !b) return null;
  const raw = Math.abs(SIGNS.findIndex((s) => s.id === a.id) - SIGNS.findIndex((s) => s.id === b.id));
  const k = Math.min(raw, 12 - raw);
  const aspect = ASPECTS[k];
  return { a, b, aspect, score: aspect.score, reading: readingFor(k, a, b) };
}

/** Which verdict string the result shows, by score. */
export function verdictKey(score: number): "verdictStrong" | "verdictPromising" | "verdictGrowing" | "verdictDemanding" {
  if (score >= 85) return "verdictStrong";
  if (score >= 70) return "verdictPromising";
  if (score >= 55) return "verdictGrowing";
  return "verdictDemanding";
}

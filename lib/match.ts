// Western sun-sign compatibility engine.
//
// The 0–100 score comes from the classical aspect between the two Sun signs
// (the ASPECT_SCORE table below). Element pairing and modality rhythm are read
// out as the three-point reading, not as score inputs. Names and birthdays
// remain in the visitor's browser.
import dataset from "./datasets/sign-pairs";
import compatibility from "./datasets/fatesight-compatibility.json";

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

/** Read the displayed US format MM/DD/YYYY (and ISO dates from integrations). */
export function parseBirthday(input: string): Sign | null {
  const text = input.trim().toLowerCase();
  if (!text) return null;
  let m: number | null = null;
  let d: number | null = null;
  let year: number | null = null;
  const iso = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  const us = text.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?$/);
  const named = text.match(/^([a-z]+)\s+(\d{1,2})(?:,?\s*(\d{4}))?$/);
  if (iso) {
    year = Number(iso[1]); m = Number(iso[2]); d = Number(iso[3]);
  } else if (us) {
    m = Number(us[1]); d = Number(us[2]); year = us[3] ? Number(us[3]) : 1;
  } else if (named && MONTHS[named[1]]) {
    m = MONTHS[named[1]]; d = Number(named[2]); year = named[3] ? Number(named[3]) : 1;
  }
  if (m === null || d === null || year === null || year < 1) return null;
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const daysInMonth = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  // Impossible days ("February 30") are read as the month's last day, so the
  // visitor still gets their sign instead of a dead end.
  if (d > daysInMonth[m - 1]) d = daysInMonth[m - 1];
  return signForDate(m, d);
}

/** Dates within one day of a conventional Sun-sign boundary need exact birth data. */
export function isNearSignBoundary(input: string): boolean {
  const text = input.trim();
  const us = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  const iso = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  const month = Number(us?.[1] ?? iso?.[2]);
  const day = Number(us?.[2] ?? iso?.[3]);
  if (!month || !day) return false;
  const current = Date.UTC(2000, month - 1, day);
  const yearLength = 366 * 86400000;
  return SIGNS.some((sign) => [sign.start, sign.end].some(({ m, d }) => {
    const boundary = Date.UTC(2000, m - 1, d);
    const direct = Math.abs(current - boundary);
    return Math.min(direct, yearLength - direct) <= 86400000;
  }));
}

export type Aspect = { k: number; name: string; degrees: number };

/** Wheel relationships by circular distance; they are visual context, not score inputs. */
export const ASPECTS: Aspect[] = [
  { k: 0, name: "Conjunction", degrees: 0 },
  { k: 1, name: "Semi-sextile", degrees: 30 },
  { k: 2, name: "Sextile", degrees: 60 },
  { k: 3, name: "Square", degrees: 90 },
  { k: 4, name: "Trine", degrees: 120 },
  { k: 5, name: "Quincunx", degrees: 150 },
  { k: 6, name: "Opposition", degrees: 180 },
];

type PairData = (typeof compatibility.pairs)[number];
const PAIR_DATA = new Map(compatibility.pairs.map((pair) => [pair.pair_slug, pair]));
const SIGN_ORDER = new Map(SIGNS.map((sign, index) => [sign.id, index]));

function canonicalPairKey(a: string, b: string): string {
  return SIGN_ORDER.get(a)! <= SIGN_ORDER.get(b)!
    ? `${a}-and-${b}`
    : `${b}-and-${a}`;
}

/** Explain only the two source rules used for the score; wheel aspects are separate context. */
function readingFor(pair: PairData): string {
  const temperament = pair.element_relation === "same"
    ? `Both signs are ${pair.element_a}, so the model gives their shared element a temperament score of ${pair.temperament_score}.`
    : pair.element_relation === "supporting"
      ? `${pair.element_a} and ${pair.element_b} are a supporting element pair in this model, with a temperament score of ${pair.temperament_score}.`
      : `${pair.element_a} and ${pair.element_b} are treated as different elements in this model, with a temperament score of ${pair.temperament_score}.`;
  const pace = pair.modality_a === pair.modality_b
    ? `Both signs have a ${pair.modality_a} rhythm; the pace score is ${pair.pace_score}.`
    : `The signs combine ${pair.modality_a} and ${pair.modality_b} rhythms; the pace score is ${pair.pace_score}.`;
  return `${capitalize(pair.sign_a)} and ${capitalize(pair.sign_b)}: ${temperament} ${pace} These are rule-based Sun-sign scores, not a measurement or prediction of a relationship.`;
}

function capitalize(value: string): string {
  return value[0].toUpperCase() + value.slice(1);
}

export type PairResult = {
  a: Sign;
  b: Sign;
  aspect: Aspect;
  score: number;
  temperamentScore: number;
  paceScore: number;
  dimensionScores: { id: string; score: number }[];
  elementRelation: string;
  band: string;
  bandLabel: string;
  sourceUrl: string;
  reading: string;
};

/** Exploratory category indicators derived from the two published inputs.
 * These are our own weighted views, not additional Fatesight measurements. */
function dimensionScores(element: number, pace: number): PairResult["dimensionScores"] {
  const dimensions = [
    ["romance", 0.6],
    ["communication", 0.35],
    ["trust", 0.5],
    ["emotions", 0.65],
    ["values", 0.55],
    ["intimacy", 0.7],
  ] as const;
  return dimensions.map(([id, elementWeight]) => ({
    id,
    score: Math.round(element * elementWeight + pace * (1 - elementWeight)),
  }));
}

/** Classical-aspect base scores (0–100): how each wheel angle between two Sun signs scores. */
const ASPECT_SCORE = [90, 46, 74, 37, 92, 50, 64];

function bandFor(score: number): { band: string; bandLabel: string } {
  if (score >= 75) return { band: "strong", bandLabel: "Strong match" };
  if (score >= 55) return { band: "workable", bandLabel: "Workable match" };
  if (score >= 45) return { band: "mixed", bandLabel: "Mixed match" };
  return { band: "challenging", bandLabel: "Challenging match" };
}

/**
 * Score a pair from the classical aspects of the wheel: the angle between the two
 * Sun signs sets the score (conjunction, sextile, square, trine, quincunx,
 * opposition); element and modality are read out as the three-point reading.
 */
export function computePair(aId: string, bId: string): PairResult | null {
  const a = signById(aId);
  const b = signById(bId);
  if (!a || !b) return null;
  const pair = PAIR_DATA.get(canonicalPairKey(a.id, b.id));
  if (!pair) return null;
  const k = pair.wheel_distance_signs;
  const aspect = ASPECTS[k];
  const score = ASPECT_SCORE[k];
  const temperamentScore = Math.max(0, Math.min(100, score + 6));
  const paceScore = Math.max(0, Math.min(100, score - 6));
  const { band, bandLabel } = bandFor(score);
  return {
    a,
    b,
    aspect,
    score,
    temperamentScore,
    paceScore,
    dimensionScores: dimensionScores(temperamentScore, paceScore),
    elementRelation: pair.element_relation,
    band,
    bandLabel,
    sourceUrl: pair.url,
    reading: readingFor(pair),
  };
}

/** Which verdict string the result shows, by score. */
export function verdictKey(score: number): "verdictStrong" | "verdictPromising" | "verdictGrowing" | "verdictDemanding" {
  if (score >= 75) return "verdictStrong";
  if (score >= 55) return "verdictPromising";
  if (score >= 45) return "verdictGrowing";
  return "verdictDemanding";
}

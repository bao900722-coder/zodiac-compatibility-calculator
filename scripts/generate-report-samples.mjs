import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUTPUT_DIR = path.join(ROOT, "artifacts", "report-samples");
const API_URL = "https://api.freeastroapi.com/api/v1/natal/calculate";
const SOURCE_URL = "https://www.freeastroapi.com/terms";
const USER_AGENT = "MyCompatibility-synthetic-report-review/1.0";
let lastRequestAt = 0;
const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

// These dates, locations, and people are fictional test inputs. The fixtures
// intentionally cover the three birth-time cases required by the product plan.
const CASES = [
  {
    id: "both-times-known",
    label: "Both birth times known",
    people: [
      { id: "person_a", label: "Person A", year: 1990, month: 5, day: 15, hour: 14, minute: 30, city: "New York, USA", timeKnown: true },
      { id: "person_b", label: "Person B", year: 1992, month: 8, day: 20, hour: 9, minute: 15, city: "Los Angeles, USA", timeKnown: true },
    ],
  },
  {
    id: "one-time-unknown",
    label: "One birth time unknown",
    people: [
      { id: "person_a", label: "Person A", year: 1991, month: 3, day: 21, city: "Paris, France", timeKnown: false },
      { id: "person_b", label: "Person B", year: 1989, month: 9, day: 2, hour: 18, minute: 30, city: "Tokyo, Japan", timeKnown: true },
    ],
  },
  {
    id: "both-times-unknown",
    label: "Both birth times unknown",
    people: [
      { id: "person_a", label: "Person A", year: 1993, month: 1, day: 7, city: "London, UK", timeKnown: false },
      { id: "person_b", label: "Person B", year: 1994, month: 10, day: 25, city: "Toronto, Canada", timeKnown: false },
    ],
  },
];

const ASPECTS = [
  { name: "conjunction", degrees: 0, orb: 8, polarity: "blended" },
  { name: "sextile", degrees: 60, orb: 5, polarity: "supportive" },
  { name: "square", degrees: 90, orb: 7, polarity: "challenging" },
  { name: "trine", degrees: 120, orb: 7, polarity: "supportive" },
  { name: "quincunx", degrees: 150, orb: 3, polarity: "adjustment" },
  { name: "opposition", degrees: 180, orb: 8, polarity: "challenging" },
];
const BODY_TOPIC = {
  sun: "self-expression and vitality",
  moon: "emotional responses and comfort",
  mercury: "conversation and meaning-making",
  venus: "affection and personal preferences",
  mars: "initiative and desire",
  jupiter: "beliefs and shared enthusiasm",
  saturn: "commitments and boundaries",
  uranus: "independence and change",
  neptune: "ideals and imagination",
  pluto: "intensity and personal change",
  north_node: "long-term direction",
  true_node: "long-term direction",
};
// Conservative daily-motion allowance when an exact birth time is unavailable.
// Moon links are omitted entirely for untimed charts because its daily movement
// can make a single representative position misleading.
const TIME_UNCERTAINTY = { sun: 1.1, moon: 15, mercury: 2.5, venus: 1.3, mars: 0.9, jupiter: 0.3, saturn: 0.15, uranus: 0.08, neptune: 0.06, pluto: 0.05, north_node: 0.15, true_node: 0.15 };
const REQUIRED_CHAPTERS = ["overview", "chart evidence", "communication", "emotional rhythm", "affection and attraction", "shared strengths", "friction and repair", "conversation prompts", "scope and uncertainty"];

function dateParts(person) {
  return { year: person.year, month: person.month, day: person.day };
}

function requestFor(person) {
  return {
    name: person.label,
    ...dateParts(person),
    time_known: person.timeKnown,
    ...(person.timeKnown ? { hour: person.hour, minute: person.minute } : {}),
    city: person.city,
    tz_str: "AUTO",
    house_system: "placidus",
    zodiac_type: "tropical",
    response_format: "full",
    include_minor_aspects: false,
    interpretation: { enable: false },
  };
}

function subjectOf(chart) {
  return chart?.subject ?? chart?.data?.subject ?? null;
}

function planetsOf(chart) {
  return chart?.planets ?? chart?.data?.planets ?? [];
}

function hasAngles(chart) {
  return Boolean(chart?.angles && Object.keys(chart.angles).length)
    || Boolean(chart?.angles_details && Object.keys(chart.angles_details).length);
}

function angleDistance(a, b) {
  const distance = Math.abs(a - b) % 360;
  return distance > 180 ? 360 - distance : distance;
}

function getAspects(caseDef, charts) {
  const personA = caseDef.people[0];
  const personB = caseDef.people[1];
  const planetsA = planetsOf(charts.person_a);
  const planetsB = planetsOf(charts.person_b);
  const matches = [];
  for (const a of planetsA) {
    const aId = String(a.id ?? "").toLowerCase();
    const aLong = Number(a.abs_pos ?? a.longitude ?? NaN);
    if (!BODY_TOPIC[aId] || !Number.isFinite(aLong)) continue;
    for (const b of planetsB) {
      const bId = String(b.id ?? "").toLowerCase();
      const bLong = Number(b.abs_pos ?? b.longitude ?? NaN);
      if (!BODY_TOPIC[bId] || !Number.isFinite(bLong)) continue;
      if ((!personA.timeKnown || !personB.timeKnown) && (aId === "moon" || bId === "moon")) continue;
      const separation = angleDistance(aLong, bLong);
      let best = null;
      for (const aspect of ASPECTS) {
        const orb = Math.abs(separation - aspect.degrees);
        if (!best || orb < best.orb) best = { ...aspect, orb, orbLimit: aspect.orb };
      }
      const uncertainty = (personA.timeKnown ? 0 : (TIME_UNCERTAINTY[aId] ?? 2))
        + (personB.timeKnown ? 0 : (TIME_UNCERTAINTY[bId] ?? 2));
      if (!best) continue;
      // Require the aspect to remain within its orb even after a conservative
      // allowance for a missing time; otherwise keep it out of the narrative.
      if (best.orb + uncertainty > best.orbLimit) continue;
      matches.push({
        personA: personA.label,
        bodyA: aId,
        signA: String(a.sign_id ?? a.sign ?? "unknown").toLowerCase(),
        personB: personB.label,
        bodyB: bId,
        signB: String(b.sign_id ?? b.sign ?? "unknown").toLowerCase(),
        name: best.name,
        degrees: best.degrees,
        orb: Number(best.orb.toFixed(2)),
        polarity: best.polarity,
        topicA: BODY_TOPIC[aId],
        topicB: BODY_TOPIC[bId],
        uncertaintyAllowance: Number(uncertainty.toFixed(2)),
      });
    }
  }
  return matches.sort((a, b) => a.orb - b.orb);
}

function aspectFact(aspect) {
  return `${aspect.personA}'s ${capitalize(aspect.bodyA)} in ${capitalize(aspect.signA)} ${aspect.name} ${aspect.personB}'s ${capitalize(aspect.bodyB)} in ${capitalize(aspect.signB)} (orb ${aspect.orb}°)`;
}

function capitalize(value) { return value ? value[0].toUpperCase() + value.slice(1) : value; }

function aspectCopy(aspect) {
  const subject = `${aspect.personA}'s ${capitalize(aspect.bodyA)} and ${aspect.personB}'s ${capitalize(aspect.bodyB)}`;
  const topics = `${aspect.topicA} and ${aspect.topicB}`;
  if (aspect.polarity === "supportive") {
    return `${subject} form a ${aspect.name} (${aspect.orb}° orb). In this symbolic framework, that geometry is commonly read as an easier exchange between ${topics}. You might notice that this area takes less explanation when you are working together. Treat that as a prompt to compare your lived experience, not as a description either person has to fit.`;
  }
  if (aspect.polarity === "challenging") {
    return `${subject} form a ${aspect.name} (${aspect.orb}° orb). Astrologers often use this geometry to explore where ${topics} may call for different timing or clearer agreements. Difference does not mean incompatibility; it can be useful to name what each person needs before either tries to solve the issue.`;
  }
  if (aspect.polarity === "blended") {
    return `${subject} meet by conjunction (${aspect.orb}° orb). In an astrology reading, a conjunction can bring ${topics} into close contact, making the shared theme feel prominent. Notice whether that feels energizing, intense, or both in your actual relationship.`;
  }
  return `${subject} form a quincunx (${aspect.orb}° orb). This is often read as a need to adjust between ${topics}, especially when each person assumes the other sees the same priorities. Small check-ins can reveal whether a practical compromise is needed.`;
}

function select(aspects, predicate, limit = 4) { return aspects.filter(predicate).slice(0, limit); }
function paragraphsFor(aspects, predicate, emptyText) {
  const found = select(aspects, predicate);
  return found.length ? found.map(aspectCopy) : [emptyText];
}

function buildChapters(caseDef, charts, aspects) {
  const hasUnknown = caseDef.people.some((person) => !person.timeKnown);
  const communication = (aspect) => aspect.bodyA === "mercury" || aspect.bodyB === "mercury";
  const emotions = (aspect) => aspect.bodyA === "moon" || aspect.bodyB === "moon";
  const affection = (aspect) => ["venus", "mars"].includes(aspect.bodyA) || ["venus", "mars"].includes(aspect.bodyB);
  const strength = (aspect) => aspect.polarity === "supportive";
  const friction = (aspect) => aspect.polarity === "challenging" || aspect.polarity === "adjustment";
  const strongest = aspects.slice(0, 3);
  const details = caseDef.people.map((person) => `${person.label}: ${String(person.year).padStart(4, "0")}-${String(person.month).padStart(2, "0")}-${String(person.day).padStart(2, "0")}, ${person.city}; birth time ${person.timeKnown ? `${String(person.hour).padStart(2, "0")}:${String(person.minute).padStart(2, "0")}` : "unknown"}.`).join(" ");
  const chapters = [
    { title: "Overview", paragraphs: [
      `This draft compares two fictional tropical birth charts using calculated planetary positions. It describes a small set of geometric contacts as astrology-based reflection prompts; it does not score the relationship or predict an outcome.`,
      strongest.length ? `The closest supported cross-chart contacts in this draft are ${strongest.map(aspectFact).join("; ")}. Their usefulness depends on whether the themes resonate with your experience.` : "The calculation returned no cross-chart major aspects inside the conservative orbs used for this draft. A useful report should not invent a headline when the chart evidence is sparse.",
    ] },
    { title: "Chart evidence", paragraphs: [details, `${aspects.length} cross-chart contacts passed this draft's aspect and uncertainty filters. Only Sun through Pluto and the lunar node are considered here; asteroids and house overlays are excluded from this sample pipeline.`] },
    { title: "Communication", paragraphs: paragraphsFor(aspects, communication, "No close Mercury contact passed the selected aspect and uncertainty filters. That does not imply poor communication; it only means this draft has no direct Mercury link to interpret.") },
    { title: "Emotional rhythm", paragraphs: hasUnknown
      ? ["Moon-to-planet contacts are omitted because at least one birth time is unknown. The Moon moves quickly, so a single representative position could overstate precision. This draft does not infer either person's emotional needs from an untimed Moon placement."]
      : paragraphsFor(aspects, emotions, "No close Moon contact passed the selected aspect filters. The report therefore avoids assigning an emotional pattern from unsupported chart evidence.") },
    { title: "Affection and attraction", paragraphs: paragraphsFor(aspects, affection, "No close Venus or Mars contact passed the selected filters. The draft does not treat that as a lack of affection or attraction; those are lived experiences, not conclusions that can be drawn from an absent aspect.") },
    { title: "Shared strengths", paragraphs: paragraphsFor(aspects, strength, "This calculation did not return a close supportive major aspect within the selected filters. A complete report would also invite each person to name strengths they experience directly, rather than treating astrology as the only source of insight.") },
    { title: "Friction and repair", paragraphs: paragraphsFor(aspects, friction, "No close square, opposition, or quincunx passed the selected filters. That is not a guarantee of an effortless relationship. It simply means this draft has no supported aspect in those categories to discuss.") },
    { title: "Conversation prompts", paragraphs: [
      strongest.length ? `Choose one theme from ${strongest.slice(0, 2).map((aspect) => `${capitalize(aspect.bodyA)}–${capitalize(aspect.bodyB)}`).join(" and ")}. Ask: “Where do we already experience this pattern, and where does it not fit?”` : "Ask each other: “What feels easiest between us lately, and what is one small thing that would make everyday communication more supportive?”",
      "Then compare one specific example from the past week. Keep the discussion grounded in what each of you actually did, felt, or needed; use the chart as a starting question rather than evidence about someone's character.",
    ] },
    { title: "Scope and uncertainty", paragraphs: [
      hasUnknown ? "At least one time was marked unknown in the calculation request. Houses and angles are excluded, and Moon cross-aspects are omitted. Other contacts are retained only when their orb remains inside the configured limit after a conservative time-uncertainty allowance." : "Both times were supplied for this fictional sample. The report still treats astrology as a symbolic framework, not an evidence-based relationship assessment.",
      `Calculation source: FreeAstroAPI Western Natal Chart endpoint. This draft uses calculation outputs only and does not include the provider's interpretation text. Inputs are fictional; source terms and data-use conditions must be rechecked before a commercial release.`,
    ] },
  ];
  return chapters;
}

function wordsIn(chapters) { return chapters.flatMap((chapter) => chapter.paragraphs).join(" ").trim().split(/\s+/).filter(Boolean).length; }

function markdown(caseDef, chapters, aspects, checks) {
  const lines = [
    `# Draft report sample: ${caseDef.label}`,
    "",
    "> Fictional test data. Draft for editorial and technical review; not a customer report and not approved for sale.",
    "",
    `- Review status: ${checks.status}`,
    `- Word count: ${checks.wordCount}`,
    `- Included cross-chart aspects: ${aspects.length}`,
    `- Birth-time scenario: ${caseDef.id}`,
    "",
  ];
  chapters.forEach((chapter, index) => {
    lines.push(`## ${index + 1}. ${chapter.title}`, "", ...chapter.paragraphs.flatMap((paragraph) => [paragraph, ""]));
  });
  lines.push("## Calculated contacts", "");
  if (!aspects.length) lines.push("No cross-chart aspects passed the configured filters.", "");
  else for (const aspect of aspects) lines.push(`- ${aspectFact(aspect)} — ${aspect.polarity}; untimed-motion allowance ${aspect.uncertaintyAllowance}°`);
  lines.push("", "## Automated review flags", "", ...(checks.flags.length ? checks.flags.map((flag) => `- ${flag}`) : ["- No automated structure flags; editorial and license review is still required."]));
  return lines.join("\n");
}

function review(caseDef, chapters, aspects, charts) {
  const allText = chapters.flatMap((chapter) => chapter.paragraphs).join(" ");
  const normalizedParagraphs = chapters.flatMap((chapter) => chapter.paragraphs).map((paragraph) => paragraph.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim());
  const unique = new Set(normalizedParagraphs);
  const wordCount = wordsIn(chapters);
  const flags = [];
  if (wordCount < 450) flags.push(`Below the 450-word draft floor (${wordCount}).`);
  if (aspects.length < 4) flags.push(`Only ${aspects.length} supported aspects; editorial value needs review.`);
  if (unique.size !== normalizedParagraphs.length) flags.push("Duplicate paragraph detected.");
  const chapterTitles = chapters.map((chapter) => chapter.title.toLowerCase());
  for (const title of REQUIRED_CHAPTERS) if (!chapterTitles.includes(title)) flags.push(`Missing chapter: ${title}.`);
  for (const person of caseDef.people) {
    const chart = charts[person.id];
    const subject = subjectOf(chart);
    if (subject?.settings?.time_known !== person.timeKnown) flags.push(`${person.label} time_known provenance does not match the request.`);
    if (!person.timeKnown && (hasAngles(chart) || (Array.isArray(chart?.houses) && chart.houses.length))) flags.push(`${person.label} has angles or houses despite an unknown birth time.`);
  }
  if (/lore|mycompatibility|9\s*2\s*%/i.test(allText)) flags.push("Unexpected third-party or competitor-derived text marker.");
  return { status: flags.length ? "draft-needs-review" : "draft-structure-passed", wordCount, aspectCount: aspects.length, flags, duplicateParagraphs: normalizedParagraphs.length - unique.size };
}

async function fetchChart(person, apiKey) {
  const remainingDelay = 1100 - (Date.now() - lastRequestAt);
  if (lastRequestAt && remainingDelay > 0) await wait(remainingDelay);
  lastRequestAt = Date.now();
  const response = await fetch(API_URL, {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": apiKey, "user-agent": USER_AGENT },
    body: JSON.stringify(requestFor(person)),
    signal: AbortSignal.timeout(45_000),
  });
  if (!response.ok) throw new Error(`Chart request failed for ${person.label}: HTTP ${response.status}. Check API access and quota; response body was not logged.`);
  const chart = await response.json();
  if (!Array.isArray(planetsOf(chart)) || !planetsOf(chart).length) throw new Error(`Chart response for ${person.label} did not contain planetary positions.`);
  const known = subjectOf(chart)?.settings?.time_known;
  if (known !== person.timeKnown) throw new Error(`Provider time_known state mismatch for ${person.label}; refusing to draft from ambiguous data.`);
  if (!person.timeKnown && (hasAngles(chart) || (Array.isArray(chart.houses) && chart.houses.length))) throw new Error(`Provider returned houses or angles for untimed ${person.label}; refusing to treat them as reliable.`);
  return chart;
}

async function generateOne(caseDef, apiKey) {
  const charts = {};
  for (const person of caseDef.people) charts[person.id] = await fetchChart(person, apiKey);
  const aspects = getAspects(caseDef, charts);
  const chapters = buildChapters(caseDef, charts, aspects);
  const checks = review(caseDef, chapters, aspects, charts);
  const sample = {
    schemaVersion: 1,
    sampleId: caseDef.id,
    label: caseDef.label,
    fictional: true,
    reviewStatus: checks.status,
    generatedAt: new Date().toISOString(),
    source: { name: "FreeAstroAPI Western Natal Chart", endpoint: API_URL, terms: SOURCE_URL, commercialUse: "permitted by current hosted API terms, subject to quotas and third-party data conditions", interpretationTextUsed: false },
    calculation: { zodiac: "tropical", houseSystem: "placidus", aspects: "project-calculated from provider planetary longitudes using the rules documented in this artifact" },
    people: caseDef.people.map((person) => ({ id: person.id, label: person.label, ...dateParts(person), city: person.city, timeKnown: person.timeKnown, ...(person.timeKnown ? { hour: person.hour, minute: person.minute } : {}) })),
    charts,
    aspects,
    chapters,
    review: checks,
    releaseGate: "draft only; human calculation, content, privacy, and licensing review required",
  };
  const stem = `${caseDef.id}`;
  await writeFile(path.join(OUTPUT_DIR, `${stem}.json`), `${JSON.stringify(sample, null, 2)}\n`);
  await writeFile(path.join(OUTPUT_DIR, `${stem}.md`), `${markdown(caseDef, chapters, aspects, checks)}\n`);
  return { sampleId: stem, status: checks.status, wordCount: checks.wordCount, aspectCount: aspects.length, flags: checks.flags };
}

function dryRun() {
  return CASES.map((sample) => ({ sampleId: sample.id, scenario: sample.label, people: sample.people.map(({ label, year, month, day, city, timeKnown }) => ({ label, date: `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`, city, timeKnown })) }));
}

async function readEnvFile() {
  const candidates = [path.join(ROOT, ".env.local"), path.join(ROOT, ".dev.vars")];
  for (const file of candidates) {
    try {
      const text = await readFile(file, "utf8");
      const match = text.match(/^\s*FREEASTRO_API_KEY\s*=\s*(.*?)\s*$/m);
      if (match?.[1]) return match[1].replace(/^(["'])(.*)\1$/, "$2").trim();
    } catch { /* Optional local secret file. */ }
  }
  return "";
}

async function main() {
  if (process.argv.includes("--dry-run")) {
    console.log(JSON.stringify(dryRun(), null, 2));
    return;
  }
  const apiKey = process.env.FREEASTRO_API_KEY || await readEnvFile();
  if (!apiKey) {
    console.error("Missing FREEASTRO_API_KEY. Add it to the ignored .env.local file or export it in your shell; the key is never printed or saved in sample output.");
    process.exitCode = 2;
    return;
  }
  await mkdir(OUTPUT_DIR, { recursive: true });
  const results = [];
  for (const sample of CASES) results.push(await generateOne(sample, apiKey));
  await writeFile(path.join(OUTPUT_DIR, "index.json"), `${JSON.stringify({ generatedAt: new Date().toISOString(), samples: results }, null, 2)}\n`);
  console.log(JSON.stringify({ outputDirectory: path.relative(ROOT, OUTPUT_DIR), results }, null, 2));
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Sample generation failed.");
  process.exitCode = 1;
});

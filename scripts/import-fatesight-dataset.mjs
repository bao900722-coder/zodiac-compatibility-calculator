import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const datasetDir = path.resolve(here, "../lib/datasets");
const sourcePath = path.join(datasetDir, "fatesight-sun-sign-compatibility-78-pairs.csv");
const outputPath = path.join(datasetDir, "fatesight-compatibility.json");

function parseLine(line) {
  const values = [];
  let value = "";
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '"' && quoted && line[i + 1] === '"') {
      value += '"';
      i += 1;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === "," && !quoted) {
      values.push(value);
      value = "";
    } else {
      value += char;
    }
  }
  if (quoted) throw new Error("Unclosed quote in Fatesight CSV row");
  values.push(value);
  return values;
}

const lines = (await readFile(sourcePath, "utf8")).trim().split(/\r?\n/);
const headers = parseLine(lines.shift());
const rows = lines.map((line) => {
  const values = parseLine(line);
  if (values.length !== headers.length) throw new Error("Unexpected Fatesight CSV column count");
  return Object.fromEntries(headers.map((header, index) => [header, values[index]]));
});

const signOrder = ["aries", "taurus", "gemini", "cancer", "leo", "virgo", "libra", "scorpio", "sagittarius", "capricorn", "aquarius", "pisces"];
const expectedCount = (signOrder.length * (signOrder.length + 1)) / 2;
if (rows.length !== expectedCount) throw new Error(`Expected ${expectedCount} pairs, received ${rows.length}`);

const numericFields = ["overall_score", "temperament_score", "pace_score", "wheel_distance_signs", "angle_degrees"];
const pairs = rows.map((row) => Object.fromEntries(Object.entries(row).map(([key, value]) => [
  key,
  numericFields.includes(key) ? Number(value) : value,
])));
const seen = new Set();
for (const pair of pairs) {
  if (!signOrder.includes(pair.sign_a) || !signOrder.includes(pair.sign_b)) throw new Error(`Unknown sign in ${pair.pair_slug}`);
  const rankA = signOrder.indexOf(pair.sign_a);
  const rankB = signOrder.indexOf(pair.sign_b);
  if (rankA > rankB || seen.has(pair.pair_slug)) throw new Error(`Noncanonical or duplicate pair ${pair.pair_slug}`);
  seen.add(pair.pair_slug);
}

const dataset = {
  source: {
    name: "Fatesight",
    url: "https://www.fatesight.com",
    datasetUrl: "https://huggingface.co/datasets/fatesight/sun-sign-compatibility",
    license: "CC BY 4.0",
    scoringRules: "fatesight-rules.md",
    sourceVersion: "2026-11-24",
    retrievedAt: "2026-12-12",
    conversion: "CSV converted to JSON; score values and labels are unchanged.",
  },
  recordCount: pairs.length,
  pairs,
};

await writeFile(outputPath, `${JSON.stringify(dataset, null, 2)}\n`);
console.log(`Imported ${pairs.length} Fatesight compatibility pairs.`);

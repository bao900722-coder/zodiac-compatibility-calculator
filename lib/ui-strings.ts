// The words the site's own code writes, in every language the site serves.
//
// Page copy lives in content/*.json. Everything else a visitor reads comes
// from here: a tool's labels, buttons, placeholders, progress and result
// states, error messages and their fixes, aria-labels, the header's and the
// footer's own words. A component never writes a sentence inline.
//
// How a page uses it: the page (a server component) knows its language
// (the resolved locale's code, or siteConfig.language) and passes
// `uiStringsFor(language)` to its "use client" tool as a prop; the tool
// renders `t.someKey`. This module imports nothing, so a client component
// that does import it ships only these strings, never lib/site-config.json.

/** Every string the site's code uses, in the primary language. */
const primary = {
  // Chrome
  skipToContent: "Skip to content",
  menu: "Menu",

  // Calculator
  toolLabel: "Compatibility calculator",
  yourName: "Your name (optional)",
  theirName: "Their name (optional)",
  yourSign: "Your sign",
  theirSign: "Their sign",
  orYourBirthday: "Or your birthday",
  orTheirBirthday: "Or their birthday",
  birthdayPlaceholder: "MM/DD/YYYY",
  birthdayBad: "Couldn't read that date — use MM/DD/YYYY.",
  cuspNotice: "If you were born close to a sign change, your exact Sun sign can depend on your birth year, time, and place.",
  temperament: "Element pairing",
  everydayPace: "Everyday pace",
  wheelContext: "Wheel context",
  wheelNotScored: "shown for context; not included in the score",
  scoreSource: "Score data: Fatesight, CC BY 4.0",
  sourcePair: "View source pair",
  methodology: "How this score works",
  dimensionTitle: "Relationship dimensions",
  romance: "Love & romance",
  communication: "Communication",
  trust: "Trust",
  emotions: "Emotions",
  values: "Shared values",
  intimacy: "Sex & intimacy",
  dimensionNote: "Exploratory estimates created from weighted element and pace scores. These dimensions are not in the source dataset and have not been validated against relationship outcomes.",
  overviewTitle: "Overview",
  strengthsTitle: "Strengths",
  challengesTitle: "Challenges",
  tipsTitle: "Relationship tips",
  resultPageTitle: "Your compatibility reading",
  resultPageIntro: "Your names and signs stay in this browser tab. Use the breakdown as a conversation starter, not a prediction.",
  resultPageEmpty: "No saved result in this tab yet. Go back to the calculator and choose two signs.",
  resultPageFailed: "Couldn't open the result page. Please allow session storage for this site and try again.",
  calculateAnother: "Change signs and calculate again",
  nextStepTitle: "Your next step together",
  nextStepCopy: "A score is a starting point. The Full Report turns this pair into a complete written reading — all three dimensions in depth, the strengths, the frictions and three tips for your signs.",
  deepDiveCta: "Full Report details and price",
  deepDiveHint: "The paid report is not on sale yet — its price and terms are on the pricing page.",
  fullReading: "Full reading: overview, dimensions and tips",
  calculate: "Calculate compatibility",
  matchWord: "match",
  verdictStrong: "A natural pairing",
  verdictPromising: "A strong pairing",
  verdictGrowing: "A pairing that grows with care",
  verdictDemanding: "A pairing that takes work",
  copyResult: "Copy result",
  copied: "Copied",
  backToTool: "Calculate another match",
  pairClosingLine: "Convinced by the read? Score your own pair in the calculator — free, in seconds, no sign-up.",
  ariaResult: "{a} and {b}: {score}% match, {aspect} aspect.",
  derivedSign: "→ {sign}",
  moreOptions: "More options",
  signPlaceholder: "Choose a sign",
  entryModeSign: "By zodiac sign",
  entryModeBirth: "By birth date",
  useBirthdates: "Use birth dates instead",
  useSigns: "Use zodiac signs instead",
  modeHint: "Enter birth dates if you don't know the sign",

  // Sign lookup (birthday to sign)
  lookupTitle: "Birthday to sign",
  lookupHint: "Not sure of your sign? Enter your birthday.",
  lookupBirthdayLabel: "Your birthday",
  lookupCta: "Find my sign",
  lookupNeed: "Enter a birthday",
  tryExample: "Try an example",
  exampleCredit: "The example pair uses the site's own zodiac sign data (Leo and Aquarius).",
  lookupExampleCredit: "The example date, August 4, falls under Leo in the site's own zodiac sign data.",
  lookupYourSign: "Your sign",
  lookupDates: "Dates",
  lookupElement: "Element",
  lookupBest: "Best matches",
  lookupBad: "Couldn't read that date — try a month and day, like August 1 or 08/01/1995.",

  // Pricing
  billingMonthly: "Monthly",
  billingYearly: "Yearly",
  checkoutInsight: "Get Insight",
  checkoutPro: "Get Pro",
  checkedLabel: "Checked",

  // Contact form
  contactNameLabel: "Your name (optional)",
  contactEmailLabel: "Your email (for the reply)",
  contactMessageLabel: "Your message",
  contactSend: "Send message",
  contactSending: "Sending…",
  contactSent: "Message stored — we reply within a few days.",
  contactFailed: "The message could not be stored — please try again.",
  calculateNeed: "Pick both signs",
  calculateNeedBirthday: "Enter both birthdays",
  working: "Reading the wheel…",
  resultPlaceholder: "Your score and reading for the two signs you pick will appear here.",
  startOver: "Start over",
  downloadCard: "Download card",
  copyFailed: "Copy didn't work — select the result text and copy it by hand.",
  saveFailed: "The card didn't save — try again, or screenshot the result.",
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

/** Each secondary language, keyed by its locale code ("es", "pt"). Written
 * for that market, not translated word for word: its examples, units and
 * genres are the ones its visitors know. A key left out shows the primary
 * text, which QA reports on that locale's pages. */
const translations: Record<string, Partial<UiStrings>> = {};

/** The strings of one language, the primary text filling any key it lacks. */
export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = translations[code] ?? translations[code.split("-")[0]] ?? {};
  return { ...primary, ...own } as UiStrings;
}

/** Fill "{name}" slots: formatMessage(t.ariaResult, { a: "Leo", score: 93 }). */
export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot));
}

/** A number as this language writes it (1,234.5 or 1.234,5). */
export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

/** A price in its own currency, as this language writes it (R$ 29,90, 9,99 €). */
export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language || "en", { style: "currency", currency }).format(amount);
}

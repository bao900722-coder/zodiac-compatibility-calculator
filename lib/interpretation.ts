import type { PairResult } from "./match";

export type PairInterpretation = {
  overview: string[];
  dimensions: { id: string; score: number; paragraphs: string[] }[];
  strengths: string[];
  challenges: string[];
  tips: string[];
};

const ELEMENT_TONE = {
  fire: "enthusiasm and direct expression",
  earth: "practical care and steady follow-through",
  air: "curiosity, conversation, and room to think",
  water: "emotional attention and sensitivity to tone",
} as const;

const MODALITY_ROLE = {
  cardinal: "likes to initiate and set things in motion",
  fixed: "likes to build consistency and stay the course",
  mutable: "likes to adjust, explore, and keep options open",
} as const;

const DIMENSIONS = [
  {
    id: "romance",
    theme: "affection and appreciation",
    practice: "Name the small things that make each of you feel chosen, and keep creating new shared rituals after the first excitement settles.",
    friction: "Different ways of showing affection can be missed when each person assumes their own style is obvious.",
  },
  {
    id: "communication",
    theme: "how you exchange ideas and handle disagreement",
    practice: "Let each person finish, then reflect back the point before answering. That keeps directness useful when a conversation gets heated.",
    friction: "A quick pace can turn a lively exchange into talking over one another, while a slower pace can feel like avoidance.",
  },
  {
    id: "trust",
    theme: "reliability and room for independence",
    practice: "Be specific about what follow-through means to you, and ask a direct question when something feels unclear instead of filling in the gaps.",
    friction: "People can use different signals for reassurance: one may value dependable routines while the other values openness or freedom.",
  },
  {
    id: "emotions",
    theme: "noticing and responding to feelings",
    practice: "Before trying to solve a difficult moment, ask whether your partner wants listening, comfort, space, or help with a next step.",
    friction: "One person may want to name a feeling immediately while the other needs time to understand what they feel first.",
  },
  {
    id: "values",
    theme: "the priorities that guide shared choices",
    practice: "Talk through real decisions—time, money, family, and ambition—and explain the value underneath each preference.",
    friction: "Agreement on the destination does not always mean agreement on timing, risk, or the route you take to get there.",
  },
  {
    id: "intimacy",
    theme: "closeness, affection, and physical connection",
    practice: "Keep checking in about what feels welcome and enjoyable, and say appreciation out loud instead of expecting it to be inferred.",
    friction: "Comfort, timing, and desire can shift; assuming that yesterday's signal still applies can create unnecessary distance.",
  },
] as const;

const DIMENSION_NAMES: Record<(typeof DIMENSIONS)[number]["id"], string> = {
  romance: "love and romance",
  communication: "communication",
  trust: "trust",
  emotions: "emotional connection",
  values: "shared values",
  intimacy: "intimacy",
};

function elementRelationship(pair: PairResult): string {
  if (pair.elementRelation === "same") {
    return `Both signs share the ${pair.a.element} element in this model, so the symbolic starting point is familiar ground.`;
  }
  if (pair.elementRelation === "supporting") {
    return `The ${pair.a.element} and ${pair.b.element} elements are treated as supportive in the source rules, offering a complementary symbolic starting point.`;
  }
  return `The ${pair.a.element} and ${pair.b.element} elements are different in this model, so this pairing starts with contrasting symbolic styles.`;
}

function paceRelationship(pair: PairResult): string {
  if (pair.a.modality === pair.b.modality) {
    return `Both signs are ${pair.a.modality}: they may recognize a similar pace, while needing to notice when they reinforce the same habit.`;
  }
  return `${pair.a.name} is ${pair.a.modality} and ${MODALITY_ROLE[pair.a.modality]}; ${pair.b.name} is ${pair.b.modality} and ${MODALITY_ROLE[pair.b.modality]}. Agreeing on who starts, sustains, or adapts can make that difference useful.`;
}

export function buildPairInterpretation(pair: PairResult): PairInterpretation {
  const aTone = ELEMENT_TONE[pair.a.element];
  const bTone = ELEMENT_TONE[pair.b.element];
  const sharedOrDifferent = elementRelationship(pair);
  const pace = paceRelationship(pair);
  const dimensions = DIMENSIONS.map((dimension) => {
    const score = pair.dimensionScores.find((item) => item.id === dimension.id)?.score ?? pair.score;
    return {
      id: dimension.id,
      score,
      paragraphs: [
        `In this astrology-style reading, ${dimension.theme} may be expressed through ${aTone} on one side and ${bTone} on the other. ${sharedOrDifferent}`,
        `The ${score}% figure is an exploratory estimate built from the element and everyday-pace values; it is not a separate measurement. A useful point to watch is this: ${dimension.friction} ${dimension.practice}`,
      ],
    };
  });

  const highest = [...dimensions].sort((a, b) => b.score - a.score).slice(0, 2);
  const lowest = [...dimensions].sort((a, b) => a.score - b.score).slice(0, 2);
  return {
    overview: [
      `${pair.a.name} and ${pair.b.name} receive ${pair.score}% in the published Sun-sign rule table. ${sharedOrDifferent}`,
      pace,
      `The score is a symbolic comparison of two Sun signs, not a probability that a relationship will succeed. Use the themes below to start a conversation, and keep your own experience ahead of the number.`,
    ],
    dimensions,
    strengths: [
      `${sharedOrDifferent} That can give you a shared reference point or a complementary way to approach the same situation.`,
      `${pace} When you make those roles explicit, different instincts can become a practical way to share decisions.`,
      `The strongest exploratory areas for this pair are ${highest.map((item) => DIMENSION_NAMES[item.id as keyof typeof DIMENSION_NAMES]).join(" and ")}; treat them as prompts for what already feels easy to talk about.`,
    ],
    challenges: [
      `The lower exploratory areas are ${lowest.map((item) => DIMENSION_NAMES[item.id as keyof typeof DIMENSION_NAMES]).join(" and ")}. They are not warnings or predictions; they point to topics that may benefit from a deliberate check-in.`,
      `${pair.a.name} and ${pair.b.name} can read the same moment differently because ${pair.a.element} is associated with ${aTone}, while ${pair.b.element} is associated with ${bTone}. Ask what the other person meant before deciding what it means.`,
      `A strong overall score does not make a relationship automatic. The same quality that feels energizing can become tiring when neither person makes room for a different need.`,
    ],
    tips: [
      `For ${pair.a.name} and ${pair.b.name}, try a short weekly check-in: one thing that felt good, one thing that felt hard, and one small request for the week ahead.`,
      `Use your natural pace deliberately: let the ${pair.a.modality} instinct propose a starting point, then give the ${pair.b.modality} instinct space to respond or reshape it.`,
      `When a conversation gets tense, pause long enough to ask whether you need understanding, reassurance, space, or a practical solution.`,
    ],
  };
}

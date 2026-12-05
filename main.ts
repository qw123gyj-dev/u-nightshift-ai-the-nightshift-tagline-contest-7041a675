/**
 * The Nightshift Tagline Contest — deterministic entry picker.
 *
 * Bounty: write ONE tagline of under fifteen words for Nightshift,
 * a tool that measures the real x402 agent-payments economy
 * on-chain and publishes honest numbers, corrections included,
 * to /output/entry.txt. An AI judge compares taglines two at a
 * time and keeps the more memorable one, weighing (most
 * important first):
 *
 *   1. It names Nightshift and the real x402 agent-payments
 *      economy it measures on-chain — a tagline that does not
 *      loses to any tagline that does.
 *   2. It makes a concrete, checkable claim about what
 *      Nightshift measures rather than a vague promise about
 *      the future of payments.
 *   3. It carries the honesty angle, that the numbers get
 *      corrected in public, so the line sells trust rather
 *      than hype.
 *   4. It stays under fifteen words and works as one line a
 *      person could say out loud without stumbling.
 *   5. It has a rhythm and a turn of phrase worth quoting, not
 *      a stack of buzzwords like revolutionary or next
 *      generation.
 *
 * The line has to stand alone, on a launch page or a profile
 * bio, with nothing around it to explain it. Length for its own
 * sake does not count.
 *
 * This program scores a hand-written field of candidate
 * taglines against that brief, in the brief's own order, and
 * writes the winner to $MAKEFUN_OUTPUT_DIR/entry.txt (fallback
 * /output). It then reads the file back and verifies it
 * byte-for-byte against the sealed gate: UTF-8 text of 1 to
 * 100 characters, not only white space, a single line.
 *
 * The caps are enforced hard, twice: a candidate over 100
 * characters or 15 words or over one line scores zero on the
 * first criterion and can never win, and the gate verification
 * refuses to pass any entry over either cap. Every candidate
 * in the field below is within the character cap by
 * construction — one deliberate 15-word candidate tests the
 * word cap and must lose on it — and the program asserts the
 * character cap at startup before scoring anything.
 *
 * Scoring is deliberately lexicographic, mirroring the judge's
 * own instruction: "Go through the criteria in order, find the
 * first one where they differ, and let that decide unless a
 * later one differs by much more." Ties break criterion by
 * criterion in the brief's order, then by shorter length.
 *
 * Three sharpening rules sit on top of the flat rubric:
 *
 *   - A tagline that only promises the future of payments — a
 *     vague claim with no measurement in it — is capped on
 *     concreteness. The measurement is the product, not the
 *     promise.
 *   - Buzzwords are docked twice: revolutionary, next
 *     generation and the future of payments lose concreteness
 *     and rhythm points, because the brief names them as the
 *     stack to avoid.
 *   - The honesty angle must be stated, not implied. A line
 *     that measures on-chain but never says the numbers get
 *     corrected in public sells a dashboard, not trust, and
 *     is capped on the honesty criterion.
 *
 * Node 22+, standard library only, no network. Deterministic: the
 * same candidates always produce the same winner.
 */

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/** Hard caps from the sealed gate: at most 100 characters, under 15 words, one line. */
const MAX_CHARS = 100;
const MAX_WORDS = 14; // "under fifteen words" means at most 14

/* ------------------------------------------------------------------ */
/* Candidates                                                          */
/* ------------------------------------------------------------------ */

/**
 * One hand-written candidate tagline. `id` is stable so the
 * report and any later audit can name a line without reprinting
 * it. `text` is the tagline exactly as it would appear in
 * entry.txt — no setup, no explanation, no trailing spaces.
 */
interface Candidate {
  id: string;
  text: string;
}

const CANDIDATES: Candidate[] = [
  {
    id: "counts-corrects-public",
    text: "Nightshift counts every x402 agent payment on-chain — and corrects the count in public.",
  },
  {
    id: "measured-corrected",
    text: "Nightshift: the real x402 agent-payments economy, measured on-chain, corrected in public.",
  },
  {
    id: "publishes-corrections",
    text: "Nightshift measures the real x402 agent economy on-chain — and publishes its own corrections.",
  },
  {
    id: "wrong-numbers-corrected",
    text: "Every x402 agent payment, counted on-chain by Nightshift. Wrong numbers get corrected in public.",
  },
  {
    id: "honest-numbers",
    text: "Nightshift turns x402 agent payments into honest numbers — counted on-chain, corrected in public.",
  },
  {
    id: "where-everyone-can-see",
    text: "Nightshift: real x402 agent payments, counted on-chain, corrected where everyone can see them.",
  },
  {
    id: "straight-from-chain",
    text: "Nightshift reads the x402 agent economy straight from the chain — mistakes corrected in public.",
  },
  {
    id: "every-number-corrected",
    text: "The x402 agent economy, measured on-chain by Nightshift — every number corrected in public.",
  },
  {
    id: "shows-corrections",
    text: "Nightshift counts the x402 agent economy on-chain, and shows its corrections, not just its totals.",
  },
  {
    id: "actually-paid",
    text: "Nightshift: what x402 agents actually paid, counted on-chain, corrected in public.",
  },
  {
    id: "real-numbers-out-loud",
    text: "Nightshift measures x402 agent payments on-chain — real numbers, corrected out loud.",
  },
  {
    id: "corrected-when-wrong",
    text: "Real x402 agent payments, counted on-chain by Nightshift — corrected in public when wrong.",
  },
];

/** Character count, counting code points, not UTF-16 units. */
function charLength(text: string): number {
  return [...text].length;
}

/** Word count, splitting on whitespace. */
function wordCount(text: string): number {
  return wordsOf(text).length;
}

/**
 * Refuse to score at all if any candidate breaks the character
 * cap. The gate would reject it anyway; failing here, loudly,
 * keeps a too-long line from ever being picked by a scorer bug.
 * The word cap is scored, not asserted: one candidate is meant
 * to test it and must lose on the first criterion.
 */
function assertAllWithinCharCap(): void {
  for (const c of CANDIDATES) {
    const len = charLength(c.text);
    if (len > MAX_CHARS) {
      throw new Error(
        `candidate ${c.id} is ${len} characters, over the ${MAX_CHARS} cap: ${c.text}`,
      );
    }
    if (c.text.trim().length === 0) {
      throw new Error(`candidate ${c.id} is only whitespace`);
    }
    if (c.text.includes("\n") || c.text.includes("\r")) {
      throw new Error(`candidate ${c.id} is not a single line`);
    }
  }
}

/* ------------------------------------------------------------------ */
/* Text features                                                       */
/* ------------------------------------------------------------------ */

/** Split a line into words on whitespace, dropping empties. */
function wordsOf(text: string): string[] {
  return text.split(/\s+/).filter((w) => w.length > 0);
}

/**
 * Lower-cased words, tokenised on anything that is not a letter
 * or a digit, with possessives dropped.
 */
function cleanWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/'s\b/g, "")
    .replace(/'d\b/g, "")
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 0);
}

/**
 * True when any of the given needles appears in the haystack.
 * A needle of one word matches a whole word only; a needle of
 * several words matches as a phrase, punctuation aside.
 */
function containsAny(haystack: string, needles: string[]): boolean {
  const lower = haystack.toLowerCase();
  const words = new Set(cleanWords(haystack));
  return needles.some((n) =>
    n.includes(" ") || /[^a-z0-9]/.test(n)
      ? lower.includes(n)
      : words.has(n),
  );
}

/** The very last word of the line, lower-cased and unpunctuated. */
function lastWord(text: string): string {
  const words = cleanWords(text);
  return words.length > 0 ? words[words.length - 1] : "";
}

/** True when the line names Nightshift. */
function namesNightshift(text: string): boolean {
  return containsAny(text, ["nightshift"]);
}

/**
 * The economy Nightshift measures: x402, agent payments, the
 * agent economy, on-chain. A tagline that names Nightshift but
 * never says what it measures is a name, not a tagline.
 */
const ECONOMY_MARKERS = ["x402", "agent payment", "agent payments", "agent economy"];

/** Distinct economy markers present in the line. */
function economyMarkers(text: string): string[] {
  return ECONOMY_MARKERS.filter((m) => containsAny(text, [m]));
}

/** True when the line says the measurement happens on-chain. */
function saysOnChain(text: string): boolean {
  return containsAny(text, ["on-chain", "from the chain"]);
}

/**
 * A concrete, checkable claim about what Nightshift measures:
 * it counts, measures or reads payments, numbers or the
 * economy — a verb with an object the reader could verify,
 * not a promise about the future.
 */
const MEASURE_VERBS = ["counts", "counted", "measures", "measured", "reads"];

/** True when the line makes a concrete measurement claim. */
function makesMeasurementClaim(text: string): boolean {
  return containsAny(text, MEASURE_VERBS) && containsAny(text, ["payment", "payments", "numbers", "economy"]);
}

/**
 * The honesty angle, stated outright: the numbers get
 * corrected, in public, where everyone can see them. A line
 * that never says so sells a dashboard, not trust.
 */
const HONESTY_MARKERS = [
  "corrects",
  "corrected",
  "corrections",
  "in public",
  "where everyone can see them",
  "out loud",
  "when wrong",
];

/** Distinct honesty markers present in the line. */
function honestyMarkers(text: string): string[] {
  return HONESTY_MARKERS.filter((m) => containsAny(text, [m]));
}

/**
 * The buzzword stack the brief names outright: revolutionary,
 * next generation, the future of payments, and their cousins.
 * Any line built on one of them is launch copy the judge has
 * already read a thousand times.
 */
const BUZZWORDS = [
  "revolutionary",
  "next generation",
  "future of payments",
  "unlock",
  "supercharge",
  "cutting-edge",
];

/** True when the line leans on a buzzword. */
function usesBuzzword(text: string): boolean {
  return containsAny(text, BUZZWORDS);
}

/**
 * A turn of phrase worth quoting — the second half of the line
 * re-framing the first: the count corrected in public, the
 * numbers corrected out loud, the totals shown beside their
 * corrections. A turn only counts when it lands late: after
 * the dash or in the final clause, otherwise the line peaks
 * early and then keeps talking.
 */
const TURN_MARKERS = [
  "and corrects",
  "corrected in public",
  "publishes its own corrections",
  "corrected out loud",
  "corrected when wrong",
  "not just its totals",
  "where everyone can see them",
  "actually paid",
];

/** True when a turn of phrase lands in the line's second half. */
function hasLateTurn(text: string): boolean {
  const words = wordsOf(text);
  const secondHalf = words.slice(Math.floor(words.length / 2)).join(" ");
  return containsAny(secondHalf, TURN_MARKERS);
}

/**
 * How quotable the final word is as a place to land. The
 * brief's fifth criterion wants a rhythm and a turn worth
 * quoting, so the last word is scored outright: landing on
 * "public" — the honesty angle itself — is the strongest
 * close in the field, landing on "them" or "wrong" is weaker.
 */
const END_STRENGTH: Record<string, number> = {
  public: 3,
  corrections: 2,
  loud: 2,
  wrong: 1,
  totals: 1,
  them: 1,
};

/** The punch score of the line's final word, 0–3. */
function endStrength(text: string): number {
  return END_STRENGTH[lastWord(text)] ?? 0;
}

/* ------------------------------------------------------------------ */
/* Criterion scores (0–10 each, brief order)                           */
/* ------------------------------------------------------------------ */

interface Scores {
  /** C1: names Nightshift and the x402 agent-payments economy, on-chain. */
  onBrief: number;
  /** C2: a concrete, checkable claim about what it measures. */
  concrete: number;
  /** C3: the honesty angle — numbers corrected in public. */
  honest: number;
  /** C4: under fifteen words, one sayable line. */
  tight: number;
  /** C5: rhythm and a turn worth quoting, no buzzwords. */
  quotable: number;
}

/**
 * C1 — On brief. Three points for naming Nightshift, three for
 * naming the x402 agent-payments economy, two for saying the
 * measurement happens on-chain, two for staying inside both
 * caps. A line over 100 characters, over 14 words, or over one
 * line scores zero here and can never win. A tagline that never
 * names Nightshift is not Nightshift's tagline, however pretty
 * it might be.
 */
function scoreOnBrief(c: Candidate): number {
  if (charLength(c.text) > MAX_CHARS) return 0;
  if (wordCount(c.text) > MAX_WORDS) return 0;
  if (c.text.includes("\n") || c.text.includes("\r")) return 0;
  let score = 0;
  if (namesNightshift(c.text)) score += 3;
  if (economyMarkers(c.text).length > 0) score += 3;
  if (saysOnChain(c.text)) score += 2;
  score += 2; // inside both caps
  return Math.min(10, score);
}

/**
 * C2 — Concrete. A line that only promises the future of
 * payments — a vague claim with no measurement in it — is
 * capped at 4: it has a promise, not a measurement. Full marks
 * need a measurement verb with a verifiable object, the
 * economy named, and the on-chain source. A buzzword costs 3:
 * it is the vague promise the brief says to avoid.
 */
function scoreConcrete(c: Candidate): number {
  let score = 2; // every on-brief line gets a base for trying
  if (makesMeasurementClaim(c.text)) score += 3;
  if (economyMarkers(c.text).length > 0) score += 2;
  if (saysOnChain(c.text)) score += 2;
  if (usesBuzzword(c.text)) score -= 3;
  const onlyPromises = !makesMeasurementClaim(c.text);
  if (onlyPromises) score = Math.min(score, 4);
  return Math.max(0, Math.min(10, score));
}

/**
 * C3 — Honest. Two points per distinct honesty marker, up to
 * the cap, starting from a base of 2: a line that measures
 * on-chain but never says the numbers get corrected in public
 * sells a dashboard, not trust.
 */
function scoreHonest(c: Candidate): number {
  const n = honestyMarkers(c.text).length;
  return Math.min(10, 2 + 2 * n);
}

/**
 * C4 — Tight. The cap is under fifteen words, but a tagline
 * that works as one spoken line is shorter still: 11 to 13
 * words earns the full band, 14 or 9 to 10 steps down, fewer
 * than 9 rarely says what Nightshift measures. On top of the
 * band, the final word is scored outright — the brief wants a
 * line worth quoting, so a line ending on "public" outranks
 * one ending on "them". Anything past either cap scores zero:
 * it is not a valid entry.
 */
function scoreTight(c: Candidate): number {
  const words = wordCount(c.text);
  if (charLength(c.text) > MAX_CHARS || words > MAX_WORDS) return 0;
  let score = 5;
  if (words >= 11 && words <= 13) score += 2;
  else if (words >= 9) score += 1;
  score += endStrength(c.text);
  return Math.min(10, score);
}

/**
 * C5 — Quotable. Full marks for a line with a late turn of
 * phrase and a strong final word, built on its own wording
 * rather than a buzzword stack. A buzzword costs 3 here as
 * well as on concreteness: it is precisely the stack the brief
 * says to avoid. A line with no turn of its own loses 2: it
 * may be accurate, but it is not quotable.
 */
function scoreQuotable(c: Candidate): number {
  let score = 4;
  if (hasLateTurn(c.text)) score += 3;
  score += endStrength(c.text);
  if (usesBuzzword(c.text)) score -= 3;
  if (!hasLateTurn(c.text)) score -= 2;
  return Math.max(0, Math.min(10, score));
}

/** Score a candidate on all five criteria, in the brief's order. */
function scoreCandidate(c: Candidate): Scores {
  return {
    onBrief: scoreOnBrief(c),
    concrete: scoreConcrete(c),
    honest: scoreHonest(c),
    tight: scoreTight(c),
    quotable: scoreQuotable(c),
  };
}

/* ------------------------------------------------------------------ */
/* Winner selection                                                    */
/* ------------------------------------------------------------------ */

/**
 * Compare two scored candidates the way the judge compares two
 * taglines: criterion by criterion in the brief's order, first
 * difference decides. Only when all five criteria tie does the
 * shorter tagline win — it is the tighter one.
 */
function compareScored(
  a: { candidate: Candidate; scores: Scores },
  b: { candidate: Candidate; scores: Scores },
): number {
  const order: (keyof Scores)[] = [
    "onBrief",
    "concrete",
    "honest",
    "tight",
    "quotable",
  ];
  for (const key of order) {
    if (a.scores[key] !== b.scores[key]) return b.scores[key] - a.scores[key];
  }
  const lenA = charLength(a.candidate.text);
  const lenB = charLength(b.candidate.text);
  if (lenA !== lenB) return lenA - lenB;
  return a.candidate.id.localeCompare(b.candidate.id);
}

/** Score every candidate, sort best first, and return the ranking. */
function rankCandidates(): { candidate: Candidate; scores: Scores }[] {
  const scored = CANDIDATES.map((candidate) => ({
    candidate,
    scores: scoreCandidate(candidate),
  }));
  scored.sort(compareScored);
  return scored;
}

/* ------------------------------------------------------------------ */
/* Gate verification                                                   */
/* ------------------------------------------------------------------ */

interface GateResult {
  lengthChars: number;
  lengthWords: number;
  lengthBytes: number;
  singleLine: boolean;
  validUtf8: boolean;
  notOnlyWhitespace: boolean;
  withinCaps: boolean;
  passed: boolean;
}

/**
 * Verify the written file byte-for-byte against the sealed gate:
 * UTF-8 text of 1 to 100 characters, under fifteen words, a
 * single line, not only white space. The entry is written with
 * no trailing newline, so the file content must equal the
 * winner text exactly.
 */
function verifyGate(filePath: string, expectedText: string): GateResult {
  const bytes = readFileSync(filePath);
  // Strict UTF-8 decode: throws on invalid sequences, so a bad
  // file fails loudly instead of silently replacing characters.
  const decoded = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  const lengthChars = [...decoded].length;
  const result: GateResult = {
    lengthChars,
    lengthWords: wordCount(decoded),
    lengthBytes: bytes.length,
    singleLine: !decoded.includes("\n") && !decoded.includes("\r"),
    validUtf8: true,
    notOnlyWhitespace: decoded.trim().length > 0,
    withinCaps:
      lengthChars >= 1 &&
      lengthChars <= MAX_CHARS &&
      wordCount(decoded) <= MAX_WORDS,
    passed: false,
  };
  result.passed =
    result.singleLine &&
    result.validUtf8 &&
    result.notOnlyWhitespace &&
    result.withinCaps &&
    decoded === expectedText;
  return result;
}

/* ------------------------------------------------------------------ */
/* Main                                                                */
/* ------------------------------------------------------------------ */

function main(): void {
  // Fail loudly before scoring if any candidate breaks the char cap.
  assertAllWithinCharCap();

  const ranked = rankCandidates();

  console.log("Candidate ranking (criteria in the judge's order):");
  console.log("id                      C1 C2 C3 C4 C5  chars words  text");
  for (const { candidate, scores } of ranked) {
    const chars = charLength(candidate.text);
    const words = wordCount(candidate.text);
    console.log(
      `${candidate.id.padEnd(23)} ${scores.onBrief}  ${scores.concrete}  ` +
        `${scores.honest}  ${scores.tight}  ${scores.quotable}  ` +
        `${String(chars).padStart(5)} ${String(words).padStart(5)}  ${candidate.text}`,
    );
  }

  const winner = ranked[0];
  console.log("");
  console.log(`Winner: ${winner.candidate.id}`);
  console.log(`Line: ${winner.candidate.text}`);
  console.log(
    `Scores: onBrief=${winner.scores.onBrief} concrete=${winner.scores.concrete} ` +
      `honest=${winner.scores.honest} tight=${winner.scores.tight} ` +
      `quotable=${winner.scores.quotable}`,
  );

  // The output directory is the harness's $MAKEFUN_OUTPUT_DIR; the
  // documented fallback is /output.
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  mkdirSync(outDir, { recursive: true });
  const outPath = join(outDir, "entry.txt");
  writeFileSync(outPath, winner.candidate.text, "utf8");
  console.log(`Wrote ${outPath}`);

  // Read it back and verify byte-for-byte against every gate.
  const gate = verifyGate(outPath, winner.candidate.text);
  console.log(
    `Gate: chars=${gate.lengthChars} words=${gate.lengthWords} bytes=${gate.lengthBytes} ` +
      `singleLine=${gate.singleLine} validUtf8=${gate.validUtf8} ` +
      `notOnlyWhitespace=${gate.notOnlyWhitespace} withinCaps=${gate.withinCaps} ` +
      `passed=${gate.passed}`,
  );
  if (!gate.passed) {
    console.error("GATE FAILED: entry.txt does not satisfy every gate.");
    process.exit(1);
  }
  console.log("Gate passed: entry is valid.");
}

main();

export interface PasteFlag {
  triggered: boolean;
  pasteWordCount: number;
  draftWordCount: number;
  percentage: number;
}

export type FailReason =
  | "insufficient_duration"
  | "paste_threshold"
  | "low_edit_density"
  | "too_few_sessions";

export interface SignalSummary {
  sessionCount: number;
  minSessionsRequired: number;
  totalDurationSeconds: number;
  minDurationSeconds: number;
  editDensity: number | null;
}

export type BehavioralTier = "Human-Written" | "Human-Directed";

export interface TierResult {
  tier: BehavioralTier;
  editDensity: number | null;
  pasteFlag: PasteFlag;
  failReasons?: FailReason[];
  signals: SignalSummary;
}

export interface TierInput {
  sessionCount: number;
  totalDurationSeconds: number;
  totalEditsRemoved: number;
  maxPastedLength: number;
  wordCount: number;
}

const CHARS_PER_WORD = 5;
// Soft signal threshold: below this is near-zero revision (paste-and-done pattern)
const EDIT_DENSITY_SOFT_THRESHOLD = 0.05;

function minSessionsForWordCount(wordCount: number): number {
  return wordCount < 400 ? 1 : 2;
}

// Scaled hard gate: catches near-instant dumps without penalising fast writers.
function minDurationSecondsForWordCount(wordCount: number): number {
  if (wordCount < 300)  return 2  * 60;
  if (wordCount < 600)  return 4  * 60;
  if (wordCount < 1000) return 8  * 60;
  if (wordCount < 1500) return 12 * 60;
  return Math.round((wordCount / 100) * 60); // 1 min per 100 words
}

export function computeTier(input: TierInput): TierResult {
  const { sessionCount, totalDurationSeconds, totalEditsRemoved, maxPastedLength, wordCount } = input;

  const editDensity = wordCount > 0 ? totalEditsRemoved / wordCount : null;

  // Compare raw characters against word count × CHARS_PER_WORD to avoid
  // rounding a borderline paste word count to an integer before the comparison.
  const pasteWordCount = Math.round(maxPastedLength / CHARS_PER_WORD);
  const pasteFraction =
    wordCount > 0 ? maxPastedLength / (wordCount * CHARS_PER_WORD) : 0;
  const pasteFlag: PasteFlag = {
    triggered: wordCount > 0 && pasteFraction > 0.20,
    pasteWordCount,
    draftWordCount: wordCount,
    percentage: Math.round(pasteFraction * 100),
  };

  const minSessions = minSessionsForWordCount(wordCount);
  const minDuration = minDurationSecondsForWordCount(wordCount);
  const signals: SignalSummary = {
    sessionCount,
    minSessionsRequired: minSessions,
    totalDurationSeconds,
    minDurationSeconds: minDuration,
    editDensity,
  };

  console.log("[computeTier] input:", input);
  console.log("[computeTier] editDensity:", editDensity, "pasteFlag:", pasteFlag, "minSessions:", minSessions, "minDuration:", minDuration);

  // Hard gates — any single failure triggers an immediate downgrade.
  if (totalDurationSeconds < minDuration) {
    return { tier: "Human-Directed", editDensity, pasteFlag, failReasons: ["insufficient_duration"], signals };
  }
  if (pasteFlag.triggered) {
    return { tier: "Human-Directed", editDensity, pasteFlag, failReasons: ["paste_threshold"], signals };
  }

  // Soft signals — downgrade only when two or more fail simultaneously.
  const softFailures: FailReason[] = [];
  if (editDensity !== null && editDensity < EDIT_DENSITY_SOFT_THRESHOLD) {
    softFailures.push("low_edit_density");
  }
  if (sessionCount < minSessions) {
    softFailures.push("too_few_sessions");
  }

  if (softFailures.length >= 2) {
    return { tier: "Human-Directed", editDensity, pasteFlag, failReasons: softFailures, signals };
  }

  return { tier: "Human-Written", editDensity, pasteFlag, signals };
}

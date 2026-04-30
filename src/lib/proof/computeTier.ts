export interface PasteFlag {
  triggered: boolean;
  pasteWordCount: number;
  draftWordCount: number;
  percentage: number;
}

export interface TierResult {
  tier: "Human-Written" | "Human-Directed";
  editDensity: number | null;
  pasteFlag: PasteFlag;
  failReason?: "too_few_sessions" | "insufficient_duration" | "low_edit_density";
}

export interface TierInput {
  sessionCount: number;
  totalDurationSeconds: number;
  totalEditsRemoved: number;
  maxPastedLength: number;
  wordCount: number;
}

const CHARS_PER_WORD = 5;
const MIN_SESSIONS = 2;
const MIN_DURATION_SECONDS = 600;
const MIN_EDIT_DENSITY = 0.05;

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

  console.log("[computeTier] input:", input);
  console.log("[computeTier] editDensity:", editDensity, "pasteFlag:", pasteFlag);

  if (sessionCount < MIN_SESSIONS) {
    return { tier: "Human-Directed", editDensity, pasteFlag, failReason: "too_few_sessions" };
  }
  if (totalDurationSeconds < MIN_DURATION_SECONDS) {
    return { tier: "Human-Directed", editDensity, pasteFlag, failReason: "insufficient_duration" };
  }
  if (editDensity !== null && editDensity < MIN_EDIT_DENSITY) {
    return { tier: "Human-Directed", editDensity, pasteFlag, failReason: "low_edit_density" };
  }

  return { tier: "Human-Written", editDensity, pasteFlag };
}

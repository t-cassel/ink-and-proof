type DisclosureValue = boolean | string | null | undefined;

interface AiDisclosure {
  research?: DisclosureValue;
  factcheck?: DisclosureValue;
  editing?: DisclosureValue;
  drafting?: DisclosureValue;
  [key: string]: unknown;
}

const CATEGORY_LABELS: Record<string, string> = {
  research: "research",
  factcheck: "fact-checking",
  editing: "copyediting",
  drafting: "drafting",
};

const KEYS = ["research", "factcheck", "editing", "drafting"] as const;

function isUsed(val: DisclosureValue): boolean {
  if (val === null || val === undefined || val === false) return false;
  return true;
}

function descriptionFor(val: DisclosureValue): string | null {
  if (typeof val === "string" && val.trim().length > 0 && val.trim().length <= 80) {
    return val.trim();
  }
  return null;
}

function formatList(items: string[]): string {
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1]}`;
}

function formatListOr(items: string[]): string {
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} or ${items[1]}`;
  return `${items.slice(0, -1).join(", ")}, or ${items[items.length - 1]}`;
}

export function formatDisclosure(disclosure: AiDisclosure | null | undefined): string {
  if (!disclosure) return "No AI was used in the creation of this work.";

  const used: string[] = [];
  const unused: string[] = [];

  for (const key of KEYS) {
    const val = disclosure[key];
    const label = CATEGORY_LABELS[key];
    if (isUsed(val)) {
      const desc = descriptionFor(val as DisclosureValue);
      used.push(desc ? `${label} (${desc})` : label);
    } else {
      unused.push(label);
    }
  }

  if (used.length === 0) return "No AI was used in the creation of this work.";

  const s1 = `The author used AI for ${formatList(used)}.`;

  if (unused.length === 0) return s1;

  const s2 = `The author did not use AI for ${formatListOr(unused)}.`;
  return `${s1} ${s2}`;
}

export function formatDuration(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.round((totalSeconds % 3600) / 60);
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatDateLong(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export const TIER_LABELS: Record<string, string> = {
  written_by_hand: "Written by Hand",
  ai_research: "Written by Hand, AI-Assisted Research",
  ai_editing: "Written by Hand, AI-Assisted Editing",
  human_directed: "Human-Directed",
};

export const TIER_DEFINITIONS: Record<string, string> = {
  written_by_hand:
    "Every word in this piece was written by the author directly, without AI assistance in research, editing, or drafting.",
  ai_research:
    "The prose was written entirely by the author; AI was used only for research or fact-checking support.",
  ai_editing:
    "The prose was written entirely by the author; AI assisted with editing or proofreading after the draft was complete.",
  human_directed:
    "The author directed the overall work, with AI contributing substantively to the writing, editing, or research process.",
};

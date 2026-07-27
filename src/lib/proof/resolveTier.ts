import type { BehavioralTier } from "./computeTier";

export type DbTier = "written_by_hand" | "ai_research" | "ai_editing" | "human_directed";

export interface AiDisclosureFlags {
  research?: boolean | null;
  factcheck?: boolean | null;
  editing?: boolean | null;
  drafting?: boolean | null;
}

/**
 * Reconcile the behavioral tier with the author's AI disclosure to produce the
 * final, persisted tier.
 *
 * `computeTier` only yields "Human-Written" or "Human-Directed" from behavioral
 * signals — it knows nothing about the disclosure. This folds the disclosure in:
 * a passing behavioral result is upgraded to an AI-assisted tier when the author
 * discloses research/editing, and disclosed drafting forces the lowest tier
 * regardless of behavior.
 *
 * This is the single source of truth for tier resolution. It is used both
 * server-side when persisting AND signing a proof, and client-side for the
 * dialog preview, so the displayed, signed, and stored tier can never diverge.
 *
 * Precedence (mirrors the original client display logic):
 *   1. drafting disclosed     → human_directed  (AI contributed prose)
 *   2. behavioral gate failed → human_directed  (a failure can't be upgraded)
 *   3. editing disclosed      → ai_editing      (editing outranks research)
 *   4. research/factcheck     → ai_research
 *   5. otherwise              → written_by_hand
 */
export function resolveTier(behavioral: BehavioralTier, disclosure: AiDisclosureFlags): DbTier {
  if (disclosure.drafting) return "human_directed";
  if (behavioral === "Human-Directed") return "human_directed";
  if (disclosure.editing) return "ai_editing";
  if (disclosure.research || disclosure.factcheck) return "ai_research";
  return "written_by_hand";
}

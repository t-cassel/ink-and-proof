// Translate a Google Docs revision changelog (an ordered list of timestamped
// insert/delete mutations) into the same `sessions` + `paste_events` shape the
// live editor produces, so an imported draft can be proofed identically to a
// natively written one.
//
// Thresholds were calibrated against real imported changelog data:
//
//  - SESSION_IDLE_GAP_MS (5 min): genuinely typed docs show sub-second
//    inter-edit gaps during active writing; real breaks are minutes long. A
//    5-minute gap cleanly separates "stepped away" from "thinking pause".
//    Counting short pauses as active writing slightly inflates duration, which
//    protects honest writers from the proof duration gate — a deliberate bias
//    against false positives. It does not let paste-and-done docs fake duration,
//    since those have almost no edits to span.
//
//  - PASTE_MIN_CHARS (350): in genuinely typed documents the largest single
//    insert observed was ~62 chars (Google records near-keystroke granularity).
//    350 is ~5.6x that, so normal typing can never be mistaken for a paste,
//    while a real bulk paste (typically 500+ chars in one op) is still caught.
//    This favors false negatives over false positives in AI detection by design.
//
// `edits_added`/`edits_removed` are CHARACTER counts, matching the live editor's
// semantics (verified against native sessions), so `computeTier`'s edit-density
// signal behaves identically on imported and natively written drafts.

export interface ImportMutation {
  type: "insert" | "delete";
  index?: number;
  text?: string;
  length?: number;
  ts?: number; // epoch milliseconds
  sessionId?: string | null;
}

export interface SynthesizedSession {
  started_at: string; // ISO 8601
  ended_at: string; // ISO 8601
  duration_seconds: number;
  word_count_start: number;
  word_count_end: number;
  edits_added: number; // characters inserted
  edits_removed: number; // characters deleted
}

export interface SynthesizedPaste {
  pasted_length: number;
  created_at: string; // ISO 8601
  session_index: number; // index into the returned `sessions` array
}

export interface SynthesisResult {
  sessions: SynthesizedSession[];
  pastes: SynthesizedPaste[];
}

export const SESSION_IDLE_GAP_MS = 5 * 60 * 1000;
export const PASTE_MIN_CHARS = 350;
const CHARS_PER_WORD = 5;

export function synthesizeSessions(
  mutations: ImportMutation[],
  opts: { idleGapMs?: number; pasteMinChars?: number } = {}
): SynthesisResult {
  const idleGapMs = opts.idleGapMs ?? SESSION_IDLE_GAP_MS;
  const pasteMinChars = opts.pasteMinChars ?? PASTE_MIN_CHARS;

  // Keep only timestamped edits, in chronological order.
  const muts = (Array.isArray(mutations) ? mutations : [])
    .filter((m) => m && typeof m.ts === "number" && (m.ts as number) > 0)
    .sort((a, b) => (a.ts as number) - (b.ts as number));

  const sessions: SynthesizedSession[] = [];
  const pastes: SynthesizedPaste[] = [];
  if (muts.length === 0) return { sessions, pastes };

  let charsBefore = 0; // running net characters before the current session
  let cur: { start: number; end: number; added: number; removed: number } | null = null;
  let prevTs: number | null = null;

  const finalize = () => {
    if (!cur) return;
    const endChars = charsBefore + cur.added - cur.removed;
    sessions.push({
      started_at: new Date(cur.start).toISOString(),
      ended_at: new Date(cur.end).toISOString(),
      duration_seconds: Math.max(0, Math.round((cur.end - cur.start) / 1000)),
      word_count_start: Math.max(0, Math.round(charsBefore / CHARS_PER_WORD)),
      word_count_end: Math.max(0, Math.round(endChars / CHARS_PER_WORD)),
      edits_added: cur.added,
      edits_removed: cur.removed,
    });
    charsBefore = endChars;
    cur = null;
  };

  for (const m of muts) {
    const ts = m.ts as number;

    // Start a new session on the first edit, or after an idle gap.
    if (cur === null || (prevTs !== null && ts - prevTs > idleGapMs)) {
      finalize();
      cur = { start: ts, end: ts, added: 0, removed: 0 };
    }
    cur.end = ts;

    if (m.type === "insert") {
      const len = m.text?.length ?? 0;
      cur.added += len;
      if (len >= pasteMinChars) {
        pastes.push({
          pasted_length: len,
          created_at: new Date(ts).toISOString(),
          // The current session is pushed when it finalizes; at that moment it
          // will occupy exactly the current `sessions.length` index.
          session_index: sessions.length,
        });
      }
    } else if (m.type === "delete") {
      cur.removed += m.length ?? 0;
    }

    prevTs = ts;
  }
  finalize();

  return { sessions, pastes };
}

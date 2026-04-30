import { createAdminClient } from "@/lib/supabase/admin";
import type { JSONContent } from "@tiptap/react";

interface SavePayload {
  draftId: string;
  content: JSONContent;
  // Optional session-close stats — written when the beacon also closes a session.
  sessionId?: string | null;
  endedAt?: string;
  durationSeconds?: number;
  wordCountEnd?: number;
  editsAdded?: number;
  editsRemoved?: number;
}

// No auth check — this route is called via sendBeacon on page unload, where
// auth cookies are not reliably present. The service-role client bypasses RLS
// so the write completes regardless of auth state.
//
// Security hardening (e.g. tying draftId to a verified user) should be added
// before this route is exposed beyond its intended sendBeacon use.
export async function POST(req: Request) {
  let body: SavePayload;
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false }, { status: 400 });
  }

  const {
    draftId,
    content,
    sessionId,
    endedAt,
    durationSeconds,
    wordCountEnd,
    editsAdded,
    editsRemoved,
  } = body;
  if (!draftId || !content) return Response.json({ ok: false }, { status: 400 });

  const supabase = createAdminClient();

  const [draftResult, sessionResult] = await Promise.all([
    supabase
      .from("drafts")
      .update({ content, updated_at: endedAt ?? new Date().toISOString() })
      .eq("id", draftId),
    sessionId && endedAt !== undefined && durationSeconds !== undefined
      ? supabase
          .from("sessions")
          .update({
            ended_at: endedAt,
            duration_seconds: durationSeconds,
            word_count_end: wordCountEnd ?? 0,
            edits_added: editsAdded ?? 0,
            edits_removed: editsRemoved ?? 0,
          })
          .eq("id", sessionId)
      : Promise.resolve(null),
  ]);

  const errors = [draftResult?.error, sessionResult?.error].filter(Boolean);
  if (errors.length) {
    console.error("[save-draft]", errors);
    return Response.json({ ok: false }, { status: 500 });
  }

  return Response.json({ ok: true });
}

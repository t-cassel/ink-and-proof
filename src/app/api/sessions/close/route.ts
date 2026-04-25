import { createClient } from "@/lib/supabase/server";
import type { JSONContent } from "@tiptap/react";

interface ClosePayload {
  sessionId: string | null;
  draftId: string;
  endedAt: string;
  durationSeconds: number;
  wordCountEnd: number;
  editsAdded: number;
  editsRemoved: number;
  content: JSONContent | null;
}

export async function POST(req: Request) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  let body: ClosePayload;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const {
    sessionId,
    draftId,
    endedAt,
    durationSeconds,
    wordCountEnd,
    editsAdded,
    editsRemoved,
    content,
  } = body;

  // Run both writes concurrently; RLS ensures the user owns these rows
  await Promise.all([
    // Flush the last unsaved editor content
    content && draftId
      ? supabase
          .from("drafts")
          .update({ content, updated_at: endedAt })
          .eq("id", draftId)
          .eq("user_id", user.id)
      : Promise.resolve(),

    // Close the session
    sessionId
      ? supabase
          .from("sessions")
          .update({
            ended_at: endedAt,
            duration_seconds: durationSeconds,
            word_count_end: wordCountEnd,
            edits_added: editsAdded,
            edits_removed: editsRemoved,
          })
          .eq("id", sessionId)
          .eq("user_id", user.id)
      : Promise.resolve(),
  ]);

  return Response.json({ ok: true });
}

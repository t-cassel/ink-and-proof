import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DraftEditor } from "./DraftEditor";
import { countWords, isValidTiptapDoc } from "@/lib/content-utils";
import type { JSONContent } from "@tiptap/react";

interface Props {
  params: { id: string };
}

export default async function DraftPage({ params }: Props) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: draft } = await supabase
    .from("drafts")
    .select("id, title, content, status")
    .eq("id", params.id)
    .eq("user_id", user.id)
    .single();

  if (!draft) notFound();

  const initialContent: JSONContent | null = isValidTiptapDoc(draft.content)
    ? (draft.content as JSONContent)
    : null;

  const wordCountStart = countWords(initialContent);

  // Reuse an open session if one exists (e.g. after F5 refresh — the beforeunload
  // beacon only saves content, it does not close the session).
  const { data: existingSession } = await supabase
    .from("sessions")
    .select("id, started_at")
    .eq("draft_id", draft.id)
    .eq("user_id", user.id)
    .is("ended_at", null)
    .order("started_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const session = existingSession ?? (
    await supabase
      .from("sessions")
      .insert({
        draft_id: draft.id,
        user_id: user.id,
        started_at: new Date().toISOString(),
        word_count_start: wordCountStart,
      })
      .select("id, started_at")
      .single()
  ).data;

  return (
    <DraftEditor
      draftId={draft.id}
      draftTitle={draft.title ?? "Untitled"}
      initialContent={initialContent}
      sessionId={session?.id ?? null}
      sessionStartedAt={session?.started_at ?? new Date().toISOString()}
    />
  );
}

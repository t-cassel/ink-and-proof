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
    .select("id, title, content, status, updated_at")
    .eq("id", params.id)
    .eq("user_id", user.id)
    .single();

  if (!draft) notFound();

  const initialContent: JSONContent | null = isValidTiptapDoc(draft.content)
    ? (draft.content as JSONContent)
    : null;

  const wordCountStart = countWords(initialContent);

  // Always create a fresh session on every page load. Sessions are closed on
  // exit via the beforeunload beacon or the unmount cleanup, so there should
  // never be an unclosed orphan in normal usage.
  const { data: session } = await supabase
    .from("sessions")
    .insert({
      draft_id: draft.id,
      user_id: user.id,
      started_at: new Date().toISOString(),
      word_count_start: wordCountStart,
    })
    .select("id, started_at")
    .single();

  return (
    <DraftEditor
      draftId={draft.id}
      draftTitle={draft.title ?? "Untitled"}
      initialContent={initialContent}
      sessionId={session?.id ?? null}
      sessionStartedAt={session?.started_at ?? new Date().toISOString()}
      draftUpdatedAt={draft.updated_at ?? new Date().toISOString()}
    />
  );
}

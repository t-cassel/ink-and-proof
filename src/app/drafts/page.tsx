// Always render fresh — never serve from router or full-route cache.
export const dynamic = "force-dynamic";

import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { countWords, isValidTiptapDoc } from "@/lib/content-utils";
import { DraftList } from "./DraftList";

interface DraftRow {
  id: string;
  title: string | null;
  content: unknown;
  status: string;
  updated_at: string;
}

export default async function DraftsPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Fetch non-deleted drafts.
  const { data: draftsData } = await supabase
    .from("drafts")
    .select("id, title, content, status, updated_at")
    .eq("user_id", user.id)
    .is("deleted_at", null)
    .order("updated_at", { ascending: false });

  const drafts: DraftRow[] = (draftsData as DraftRow[] | null) ?? [];

  const draftIds = drafts.map((d) => d.id);

  // Fetch cumulative session time and paste stats per draft in parallel.
  const [{ data: sessionRows }, { data: pasteRows }] = await Promise.all([
    draftIds.length
      ? supabase
          .from("sessions")
          .select("draft_id, duration_seconds")
          .in("draft_id", draftIds)
          .not("ended_at", "is", null)
      : Promise.resolve({ data: [] }),
    draftIds.length
      ? supabase
          .from("paste_events")
          .select("draft_id, pasted_length")
          .in("draft_id", draftIds)
      : Promise.resolve({ data: [] }),
  ]);

  // Sum duration_seconds grouped by draft_id.
  const totalSecondsByDraftId: Record<string, number> = {};
  for (const row of sessionRows ?? []) {
    const id = (row as { draft_id: string; duration_seconds: number | null }).draft_id;
    const secs = (row as { draft_id: string; duration_seconds: number | null }).duration_seconds ?? 0;
    totalSecondsByDraftId[id] = (totalSecondsByDraftId[id] ?? 0) + secs;
  }

  // Aggregate paste stats grouped by draft_id.
  const pasteStatsByDraftId: Record<string, { count: number; maxLength: number }> = {};
  for (const row of pasteRows ?? []) {
    const id = (row as { draft_id: string; pasted_length: number }).draft_id;
    const len = (row as { draft_id: string; pasted_length: number }).pasted_length;
    const existing = pasteStatsByDraftId[id] ?? { count: 0, maxLength: 0 };
    pasteStatsByDraftId[id] = {
      count: existing.count + 1,
      maxLength: Math.max(existing.maxLength, len),
    };
  }

  const enriched = drafts.map((draft) => ({
    id: draft.id,
    title: draft.title || "Untitled",
    updatedAt: draft.updated_at,
    totalSeconds: totalSecondsByDraftId[draft.id] ?? 0,
    wordCount: isValidTiptapDoc(draft.content) ? countWords(draft.content) : 0,
    pasteCount: pasteStatsByDraftId[draft.id]?.count ?? 0,
    maxPasteLength: pasteStatsByDraftId[draft.id]?.maxLength ?? 0,
    status: draft.status,
  }));

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-border px-8 py-5 flex items-center justify-between">
        <h1
          className="text-xl font-semibold tracking-tight"
          style={{ fontFamily: "var(--font-lora), Georgia, serif" }}
        >
          Drafts
        </h1>
        <Link
          href="/drafts/new"
          className="inline-flex items-center rounded-md bg-foreground text-background px-4 py-2 text-sm font-medium hover:opacity-90 transition-opacity"
        >
          New Draft
        </Link>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-8 py-8">
        <DraftList drafts={enriched} />
      </main>
    </div>
  );
}

"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function deleteDraft(draftId: string): Promise<{ error?: string }> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  // Refuse to delete finalized drafts — they have an associated proof.
  const { data: target } = await supabase
    .from("drafts")
    .select("status")
    .eq("id", draftId)
    .eq("user_id", user.id)
    .single();

  if (!target) return { error: "Draft not found" };
  if (target.status === "finalized") return { error: "Finalized drafts cannot be deleted" };

  // Close any open sessions so they aren't left without an end time.
  const { data: openSessions } = await supabase
    .from("sessions")
    .select("id, started_at")
    .eq("draft_id", draftId)
    .eq("user_id", user.id)
    .is("ended_at", null);

  if (openSessions && openSessions.length > 0) {
    const now = new Date();
    for (const session of openSessions as { id: string; started_at: string }[]) {
      const durationSeconds = Math.round(
        (now.getTime() - new Date(session.started_at).getTime()) / 1000
      );
      await supabase
        .from("sessions")
        .update({ ended_at: now.toISOString(), duration_seconds: durationSeconds })
        .eq("id", session.id)
        .eq("user_id", user.id);
    }
  }

  const { error } = await supabase
    .from("drafts")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", draftId)
    .eq("user_id", user.id)
    .is("deleted_at", null);

  if (error) return { error: error.message };

  revalidatePath("/drafts");
  return {};
}

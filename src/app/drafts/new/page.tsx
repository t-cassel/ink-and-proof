import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export default async function NewDraftPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Ensure a profiles row exists — guards against accounts created before
  // the profiles table existed (the on_auth_user_created trigger won't have
  // fired for them, which breaks the drafts FK constraint).
  const { error: profileError } = await supabase.from("profiles").upsert(
    {
      id: user.id,
      display_name:
        user.user_metadata?.display_name ??
        user.email?.split("@")[0] ??
        "Anonymous",
    },
    { onConflict: "id", ignoreDuplicates: true }
  );

  if (profileError) {
    console.error("[/drafts/new] profile upsert failed:", profileError);
    throw new Error(`Could not initialize your profile: ${profileError.message}`);
  }

  const { data: draft, error: draftError } = await supabase
    .from("drafts")
    .insert({ user_id: user.id, title: "Untitled" })
    .select("id")
    .single();

  if (draftError || !draft) {
    console.error("[/drafts/new] draft insert failed:", draftError);
    throw new Error(`Could not create draft: ${draftError?.message ?? "unknown error"}`);
  }

  console.log("[/drafts/new] draft created:", draft.id);

  // Bust the router cache so /drafts shows the new draft immediately.
  revalidatePath("/drafts");
  redirect(`/drafts/${draft.id}`);
}

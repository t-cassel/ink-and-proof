import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// Server component — creates a draft row immediately then hands off to /drafts/[id]
export default async function NewDraftPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: draft, error } = await supabase
    .from("drafts")
    .insert({ user_id: user.id, title: "Untitled" })
    .select("id")
    .single();

  if (error || !draft) redirect("/drafts");

  redirect(`/drafts/${draft.id}`);
}

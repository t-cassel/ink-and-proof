import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { UserMenu } from "./UserMenu";

export async function AppHeader() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("username, display_name")
    .eq("id", user.id)
    .single();

  return (
    <header className="border-b border-stone-200 bg-background">
      <div className="max-w-screen-lg mx-auto px-5 py-5 flex items-center justify-between">
        <Link
          href="/drafts"
          className="text-lg font-medium text-stone-900 hover:text-stone-600 transition-colors"
          style={{ fontFamily: "var(--font-lora), Georgia, serif" }}
        >
          Ink &amp; Proof
        </Link>
        <UserMenu
          username={profile?.username ?? null}
          displayName={profile?.display_name ?? null}
          email={user.email ?? ""}
        />
      </div>
    </header>
  );
}

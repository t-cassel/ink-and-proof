import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { UserMenu } from "./UserMenu";
import { Wordmark } from "./Wordmark";

export async function AppHeader() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("username, display_name, organization_id")
    .eq("id", user.id)
    .single();

  // Surface the org dashboard link only for owners/admins of an organization.
  let orgSlug: string | null = null;
  if (profile?.organization_id) {
    const { data: isAdmin } = await supabase.rpc("is_org_admin", {
      p_org_id: profile.organization_id,
      p_uid: user.id,
    });
    if (isAdmin) {
      const { data: org } = await supabase
        .from("organizations")
        .select("slug")
        .eq("id", profile.organization_id)
        .single();
      orgSlug = org?.slug ?? null;
    }
  }

  return (
    <header className="border-b border-stone-200 bg-background">
      <div className="max-w-screen-lg mx-auto px-5 py-5 flex items-center justify-between">
        <Link
          href="/drafts"
          className="text-stone-900 hover:text-stone-600 transition-colors"
        >
          <Wordmark fontSize={18} />
        </Link>
        <UserMenu
          username={profile?.username ?? null}
          displayName={profile?.display_name ?? null}
          email={user.email ?? ""}
          orgSlug={orgSlug}
        />
      </div>
    </header>
  );
}

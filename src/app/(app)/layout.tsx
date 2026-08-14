import { AppHeader } from "@/components/AppHeader";
import { Footer } from "@/components/Footer";
import { createClient } from "@/lib/supabase/server";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // Retroactively claim an org seat for any signed-in user whose profile has no
  // organization_id yet — covers users who signed up before their org was verified.
  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("organization_id")
      .eq("id", user.id)
      .single();
    if (!(profile as { organization_id: string | null } | null)?.organization_id) {
      // Await so the claim reliably completes before the serverless function is torn down.
      try {
        await supabase.rpc("ensure_org_membership");
      } catch (err) {
        console.error("[app/layout] ensure_org_membership failed:", err);
      }
    }
  }

  return (
    <>
      <AppHeader />
      {children}
      <Footer />
    </>
  );
}

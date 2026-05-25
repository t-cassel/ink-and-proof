export const dynamic = "force-dynamic";

import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ManageButton } from "./ManageButton";
import { ProfileForm } from "./ProfileForm";

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth/sign-in");

  const { data: profile } = await supabase
    .from("profiles")
    .select("plan, stripe_customer_id, display_name, username, bio, substack_url, proofs_total")
    .eq("id", user.id)
    .single();

  type ProfileRow = {
    plan: string;
    stripe_customer_id: string | null;
    display_name: string | null;
    username: string | null;
    bio: string | null;
    substack_url: string | null;
    proofs_total: number | null;
  } | null;

  const p = profile as ProfileRow;
  const plan = p?.plan ?? "free";
  const justUpgraded = typeof searchParams.session_id === "string";

  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://inkandproof.com";

  async function signOut() {
    "use server";
    const supabase = createClient();
    await supabase.auth.signOut();
    redirect("/auth/sign-in");
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-border px-8 py-5 flex items-center justify-between">
        <Link
          href="/drafts"
          className="text-xl font-semibold tracking-tight"
          style={{ fontFamily: "var(--font-lora), Georgia, serif" }}
        >
          Ink &amp; Proof
        </Link>
        <form action={signOut}>
          <button
            type="submit"
            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            Sign out
          </button>
        </form>
      </header>

      <main className="flex-1 max-w-lg w-full mx-auto px-8 py-12">
        {justUpgraded && (
          <div className="mb-8 rounded-md border border-border bg-muted px-4 py-3 text-sm">
            You&apos;re now on Pro. Thanks for subscribing.
          </div>
        )}

        <h1
          className="text-2xl font-semibold tracking-tight mb-8"
          style={{ fontFamily: "var(--font-lora), Georgia, serif" }}
        >
          Account
        </h1>

        <div className="space-y-6">
          {/* Email */}
          <div className="border-b border-border pb-6">
            <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">
              Email
            </p>
            <p className="text-sm">{user.email}</p>
          </div>

          {/* Plan */}
          <div className={`border-b border-border pb-6`}>
            <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">
              Plan
            </p>
            <div className="flex items-center gap-3">
              <span className="text-sm font-medium">
                {plan === "paid" ? "Pro" : "Free"}
              </span>
              {plan === "free" && (
                <Link
                  href="/pricing"
                  className="text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground transition-colors"
                >
                  Upgrade
                </Link>
              )}
            </div>
          </div>

          {/* Free proofs used — free plan only */}
          {plan === "free" && (
            <div className="border-b border-border pb-6">
              <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">
                Free proofs used
              </p>
              <p className="text-sm">
                {p?.proofs_total ?? 0} / 3
              </p>
            </div>
          )}

          {/* Billing — paid only */}
          {plan === "paid" && (
            <div className="border-b border-border pb-6">
              <p className="text-xs text-muted-foreground uppercase tracking-wide mb-3">
                Billing
              </p>
              <ManageButton />
            </div>
          )}

          {/* Profile */}
          <div>
            <div className="flex items-baseline justify-between mb-4">
              <p className="text-xs text-muted-foreground uppercase tracking-wide">
                Profile
              </p>
              {p?.username && (
                <a
                  href={`/@${p.username}`}
                  className="text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground transition-colors"
                >
                  View archive →
                </a>
              )}
            </div>

            {plan === "free" && (
              <p className="text-xs text-muted-foreground mb-4">
                Set a username now. Your public archive page unlocks on{" "}
                <Link
                  href="/pricing"
                  className="underline underline-offset-2 hover:text-foreground transition-colors"
                >
                  Pro
                </Link>
                .
              </p>
            )}

            <ProfileForm
              displayName={p?.display_name ?? ""}
              username={p?.username ?? ""}
              bio={p?.bio ?? ""}
              substackUrl={p?.substack_url ?? ""}
              siteUrl={siteUrl}
            />
          </div>
        </div>
      </main>
    </div>
  );
}

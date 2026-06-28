import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { sendEmail } from "@/lib/email/resend";
import WelcomeEmail from "@/lib/email/templates/WelcomeEmail";
import { render } from "@react-email/render";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://inkandproof.com";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");

  if (code) {
    const supabase = createClient();
    const { data: { session }, error: sessionError } = await supabase.auth.exchangeCodeForSession(code);

    if (sessionError) {
      console.error("[auth/callback] exchangeCodeForSession error:", sessionError);
    }

    // Idempotent seat claim — runs after every confirmation. Awaited so it completes
    // before the redirect/teardown; errors are swallowed so they never block the redirect.
    if (session?.user) {
      try {
        await supabase.rpc("ensure_org_membership");
      } catch (err) {
        console.error("[auth/callback] ensure_org_membership failed:", err);
      }
    }

    const confirmedAt = session?.user?.email_confirmed_at;
    if (
      session?.user?.email &&
      confirmedAt &&
      Date.now() - new Date(confirmedAt).getTime() < 300_000
    ) {
      const displayName =
        (session.user.user_metadata?.full_name as string | undefined) ||
        (session.user.user_metadata?.name as string | undefined) ||
        undefined;

      try {
        const html = await render(
          <WelcomeEmail name={displayName} siteUrl={SITE_URL} />
        );
        await sendEmail({
          to: session.user.email,
          subject: "Welcome to Ink & Proof",
          html,
        });
      } catch (err) {
        console.error("[auth/callback] Failed to send welcome email:", err);
      }
    } else if (session?.user?.email) {
      console.log(
        "[auth/callback] Skipped welcome email — confirmedAt:",
        confirmedAt,
        "age ms:",
        confirmedAt ? Date.now() - new Date(confirmedAt).getTime() : "n/a"
      );
    }
  }

  return NextResponse.redirect(new URL('/drafts', url.origin));
}
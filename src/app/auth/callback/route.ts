import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { sendEmail } from "@/lib/email/resend";
import WelcomeEmail from "@/lib/email/templates/WelcomeEmail";
import React from "react";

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

    // Send welcome email only on fresh email confirmation (within 5 min of confirmed_at).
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

      sendEmail({
        to: session.user.email,
        subject: "Welcome to Ink & Proof",
        react: React.createElement(WelcomeEmail, { name: displayName, siteUrl: SITE_URL }),
      }).catch((err) => {
        console.error("[auth/callback] Failed to send welcome email:", err);
      });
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
import { createAdminClient } from "@/lib/supabase/admin";
import { sendEmail } from "@/lib/email/resend";
import PasswordResetEmail from "@/lib/email/templates/PasswordResetEmail";
import { render } from "@react-email/render";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://inkandproof.com";

export async function POST(req: Request) {
  let email: string;
  try {
    ({ email } = await req.json());
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  if (!email || typeof email !== "string") {
    return Response.json({ error: "Email required" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.generateLink({
    type: "recovery",
    email,
    options: {
      redirectTo: `${SITE_URL}/auth/reset-password`,
    },
  });

  if (error || !data?.properties?.hashed_token) {
    if (error) console.warn("[forgot-password] generateLink:", error.message);
    return Response.json({ ok: true });
  }

  const resetUrl = `${SITE_URL}/auth/reset-password?token_hash=${data.properties.hashed_token}&type=recovery`;

  const html = await render(
    <PasswordResetEmail resetUrl={resetUrl} />
  );

  await sendEmail({
    to: email,
    subject: "Reset your Ink & Proof password",
    html,
  });

  return Response.json({ ok: true });
}
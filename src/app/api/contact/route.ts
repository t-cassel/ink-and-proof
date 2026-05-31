import { resend } from "@/lib/email/resend";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: Request) {
  let email: string, subject: string, message: string;
  try {
    ({ email, subject, message } = await req.json());
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  if (!email || !subject || !message) {
    return Response.json({ error: "All fields are required" }, { status: 400 });
  }

  if (!EMAIL_RE.test(email)) {
    return Response.json({ error: "Invalid email address" }, { status: 400 });
  }

  if (!resend) {
    console.warn("[contact] RESEND_API_KEY not set — skipping");
    return Response.json({ ok: true });
  }

  const { error } = await resend.emails.send({
    from: "Ink & Proof Contact <hello@inkandproof.com>",
    to: "hello@inkandproof.com",
    replyTo: email,
    subject: `[Contact] ${subject}`,
    text: `From: ${email}\nSubject: ${subject}\n\n${message}`,
  });

  if (error) {
    console.error("[contact] Send error:", error);
    return Response.json({ error: "Failed to send message" }, { status: 500 });
  }

  return Response.json({ ok: true });
}

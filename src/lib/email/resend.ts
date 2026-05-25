import { Resend } from "resend";
import type { ReactElement } from "react";

const apiKey = process.env.RESEND_API_KEY;

export const resend = apiKey ? new Resend(apiKey) : null;

export const FROM =
  process.env.RESEND_FROM ?? "Tristan at Ink & Proof <tristan@inkandproof.com>";

export async function sendEmail({
  to,
  subject,
  react,
}: {
  to: string;
  subject: string;
  react: ReactElement;
}) {
  if (!resend) {
    console.warn("[email] RESEND_API_KEY not set — skipping");
    return;
  }
  try {
    const { error } = await resend.emails.send({ from: FROM, to, subject, react });
    if (error) console.error("[email] Send error:", error);
  } catch (err) {
    console.error("[email] Send threw:", err);
  }
}

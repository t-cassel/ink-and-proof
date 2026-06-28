import { sendEmail } from "@/lib/email/resend";
import { isPublicEmailProvider } from "@/lib/org/blocklist";

export async function POST(req: Request) {
  try {
    const body = await req.json() as {
      name?: unknown;
      orgType?: unknown;
      primaryDomain?: unknown;
      seats?: unknown;
      contactEmail?: unknown;
      message?: unknown;
    };

    const { name, orgType, primaryDomain, seats, contactEmail, message } = body;

    if (typeof name !== "string" || !name.trim()) {
      return Response.json({ error: "Organization name is required." }, { status: 400 });
    }
    if (typeof contactEmail !== "string" || !contactEmail.includes("@")) {
      return Response.json({ error: "A contact email is required." }, { status: 400 });
    }
    if (typeof primaryDomain === "string" && isPublicEmailProvider(primaryDomain.toLowerCase().trim())) {
      return Response.json({ error: "That looks like a personal email provider." }, { status: 400 });
    }

    const html = `
      <p><strong>New organization invoicing request</strong></p>
      <ul>
        <li><strong>Name:</strong> ${name}</li>
        <li><strong>Type:</strong> ${orgType ?? "—"}</li>
        <li><strong>Domain:</strong> ${primaryDomain ?? "—"}</li>
        <li><strong>Seats requested:</strong> ${seats ?? "—"}</li>
        <li><strong>Contact email:</strong> ${contactEmail}</li>
      </ul>
      ${message ? `<p><strong>Message:</strong> ${String(message).replace(/</g, "&lt;")}</p>` : ""}
    `;

    await sendEmail({
      to: "hello@inkandproof.com",
      subject: `Org invoicing request: ${name}`,
      html,
    });

    return Response.json({ success: true });
  } catch (err) {
    console.error("[org/contact] error:", err);
    return Response.json({ error: "Failed to submit request." }, { status: 500 });
  }
}

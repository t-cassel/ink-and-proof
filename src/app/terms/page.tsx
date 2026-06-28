import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms of Use — Ink & Proof",
  description: "Ink & Proof Terms of Use for individual users.",
};

const SERIF = `var(--font-lora), 'Charter', Georgia, serif`;
const SANS = `system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;

const tk = {
  bg: "#FAF8F3",
  ink: "#1A1A1A",
  muted: "#4A453C",
  dim: "#6B6358",
  hairline: "#DDD6C5",
};

export default function TermsPage() {
  return (
    <div style={{ backgroundColor: tk.bg, minHeight: "100vh" }}>
      <header style={{ borderBottom: `0.5px solid ${tk.hairline}`, padding: "0 32px", height: 56, display: "flex", alignItems: "center" }}>
        <Link href="/" style={{ fontFamily: SERIF, fontSize: 16, fontWeight: 500, color: tk.ink, textDecoration: "none" }}>
          Ink &amp; Proof
        </Link>
      </header>

      <main style={{ maxWidth: 720, margin: "0 auto", padding: "56px 32px 80px", fontFamily: SANS, color: tk.ink, lineHeight: 1.8, fontSize: 15 }}>
        <h1 style={{ fontFamily: SERIF, fontSize: 28, fontWeight: 500, margin: "0 0 8px" }}>Terms of Use</h1>
        <p style={{ fontSize: 13, color: tk.dim, margin: "0 0 48px" }}>Effective date: to be set upon final review. Placeholder for legal copy.</p>

        <Section title="Acceptance">
          <p>By creating an account or using Ink & Proof, you agree to these Terms. If you do not agree, do not use the service.</p>
        </Section>

        <Section title="The service">
          <p>Ink & Proof is a writing tool that records behavioral signals and cryptographically signs a Proof attesting to how a piece of writing was made. A Proof is self-disclosure plus behavioral signal plus a cryptographic record — it is not an AI-detection system and it does not make the work tamper-proof.</p>
        </Section>

        <Section title="Your writing">
          <p>You own your writing. We do not claim any rights to it, do not train models on it, and do not share it with third parties. Submitted Proofs are published publicly at your direction.</p>
        </Section>

        <Section title="Accounts">
          <p>You are responsible for maintaining the security of your account. You must be at least 18 years old or have the consent of a parent or guardian. You may not create accounts for others without authorization.</p>
        </Section>

        <Section title="Acceptable use">
          <p>You may not use Ink & Proof to submit false disclosures or to misrepresent authorship. Deliberate misuse undermines the integrity of the system for all users.</p>
        </Section>

        <Section title="Termination">
          <p>We may suspend or terminate accounts that violate these Terms or that are inactive for an extended period, with or without notice.</p>
        </Section>

        <Section title="Limitation of liability">
          <p>Ink & Proof is provided as-is. To the maximum extent permitted by law, we disclaim all warranties and are not liable for any indirect, incidental, or consequential damages.</p>
        </Section>

        <Section title="Changes">
          <p>We may update these Terms. We will notify you of material changes. Continued use after notice constitutes acceptance.</p>
        </Section>

        <Section title="Contact">
          <p>Questions? Write to <a href="mailto:hello@inkandproof.com" style={{ color: tk.ink }}>hello@inkandproof.com</a>.</p>
        </Section>

        <p style={{ marginTop: 48, fontSize: 13, color: tk.dim }}>
          For institutional accounts, see the{" "}
          <Link href="/terms/organizations" style={{ color: tk.ink, textDecoration: "underline" }}>Enterprise Terms of Use</Link>.
        </p>
      </main>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section style={{ borderTop: `0.5px solid ${tk.hairline}`, paddingTop: 28, marginBottom: 32 }}>
      <h2 style={{ fontFamily: SERIF, fontSize: 18, fontWeight: 500, margin: "0 0 14px" }}>{title}</h2>
      {children}
    </section>
  );
}

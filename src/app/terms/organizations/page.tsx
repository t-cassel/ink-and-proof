import type { Metadata } from "next";
import Link from "next/link";
import { TOU_VERSION } from "@/lib/org/tou";

export const metadata: Metadata = {
  title: "Enterprise Terms of Use — Ink & Proof",
  description: "Ink & Proof Enterprise Terms of Use for institutional organization accounts.",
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

export default function EnterpriseTermsPage() {
  return (
    <div style={{ backgroundColor: tk.bg, minHeight: "100vh" }}>
      <header style={{ borderBottom: `0.5px solid ${tk.hairline}`, padding: "0 32px", height: 56, display: "flex", alignItems: "center" }}>
        <Link href="/" style={{ fontFamily: SERIF, fontSize: 16, fontWeight: 500, color: tk.ink, textDecoration: "none" }}>
          Ink &amp; Proof
        </Link>
      </header>

      <main style={{ maxWidth: 720, margin: "0 auto", padding: "56px 32px 80px", fontFamily: SANS, color: tk.ink, lineHeight: 1.8, fontSize: 15 }}>
        <h1 style={{ fontFamily: SERIF, fontSize: 28, fontWeight: 500, margin: "0 0 8px" }}>
          Enterprise Terms of Use
        </h1>
        <p style={{ fontSize: 13, color: tk.dim, margin: "0 0 48px" }}>
          Version {TOU_VERSION} — Effective date: pending final legal review. Placeholder for approved copy.
        </p>

        <Section title="Parties and scope">
          <p>These Enterprise Terms of Use (&ldquo;Enterprise Terms&rdquo;) govern access to Ink &amp; Proof by institutional organizations (&ldquo;Organization&rdquo;) and their authorized end users (&ldquo;Members&rdquo;). By registering an organization account and accepting these Terms, the registering administrator (&ldquo;Administrator&rdquo;) represents that they have authority to bind the Organization.</p>
          <p>These Enterprise Terms supplement the general <Link href="/terms" style={{ color: tk.ink, textDecoration: "underline" }}>Terms of Use</Link>. In the event of conflict, these Enterprise Terms control.</p>
        </Section>

        <Section title="Organization accounts and seats">
          <p>An Organization purchases a number of seats. Each seat entitles one Member to unlimited proof creation while the Organization&apos;s subscription is active. Seats are non-transferable between Organizations. The number of active Members may not exceed the purchased seat count at any time; the service enforces this automatically.</p>
          <p>Owners do not consume a seat. The Administrator is solely responsible for ensuring the Organization complies with these Terms.</p>
        </Section>

        <Section title="Domain verification and automatic enrollment">
          <p>After registering, the Organization must verify ownership of its domain via a DNS TXT record. Once verified, individuals who create an Ink & Proof account using an email address at the verified domain will be automatically enrolled as Members and covered by the Organization&apos;s plan, subject to seat availability and join-mode settings.</p>
          <p>The Organization is responsible for ensuring that only authorized individuals use the verified domain for sign-up. If the Organization believes its domain has been misused, it must notify Ink & Proof immediately.</p>
        </Section>

        <Section title="Minors and consent">
          <p>Self-serve organization accounts are intended for higher-education and adult (18+) users. Organizations that use Ink & Proof with minor students are solely responsible for:</p>
          <ul style={{ paddingLeft: 20, margin: "12px 0" }}>
            <li>Obtaining all parental or guardian consents required under applicable law, including but not limited to FERPA, COPPA, and applicable state student-privacy statutes.</li>
            <li>Complying with all applicable laws governing the collection and processing of personal data from minors.</li>
            <li>Ensuring that minor users have received age-appropriate notices regarding data collection and use.</li>
          </ul>
          <p>By registering an organization account, the Administrator represents that the Organization has complied or will comply with these requirements before granting access to any minor users.</p>
        </Section>

        <Section title="Data and privacy">
          <p>Ink & Proof collects and processes session metadata (writing duration, edit events, paste events) and proof records for Members under the Organization&apos;s account. This data is used solely to generate and verify Proofs. We do not sell this data, share it with the Organization&apos;s administrators, or use it to train AI models.</p>
          <p>Public Proofs are published at the Member&apos;s direction. Draft content and session details are not accessible to Organization administrators.</p>
        </Section>

        <Section title="Billing and cancellation">
          <p>The Organization is billed annually in advance per seat via Stripe. Seat counts may be adjusted through the Stripe Billing Portal. Downgrading below the current active-member count does not remove members; it prevents new members from joining until seats are added or members are removed.</p>
          <p>If the subscription is canceled or lapses, Members&apos; plans revert to the free tier. Their drafts, proofs, and data are retained.</p>
        </Section>

        <Section title="Administrator responsibilities">
          <p>The Administrator is responsible for managing Member access, including adding and removing Members, configuring join mode, and ensuring the Organization&apos;s use of the service complies with applicable law and institutional policy.</p>
        </Section>

        <Section title="Limitation of liability">
          <p>To the maximum extent permitted by law, Ink & Proof&apos;s liability to the Organization is limited to the amounts paid in the twelve months preceding the claim. We are not liable for indirect, incidental, or consequential damages.</p>
        </Section>

        <Section title="Changes to these terms">
          <p>We may update these Enterprise Terms. We will provide notice to the billing email on record. Continued use of the organization account after the effective date of an updated version constitutes acceptance.</p>
        </Section>

        <Section title="Contact">
          <p>
            Questions or requests regarding enterprise accounts:{" "}
            <a href="mailto:hello@inkandproof.com" style={{ color: tk.ink }}>hello@inkandproof.com</a>
          </p>
        </Section>

        <p style={{ marginTop: 48, fontSize: 13, color: tk.dim, borderTop: `0.5px solid ${tk.hairline}`, paddingTop: 20 }}>
          Version {TOU_VERSION}. This document will be updated with final approved legal language before the organization plan launches publicly.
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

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
          Version {TOU_VERSION} — last updated June 30, 2026.
        </p>

        <Section title="Parties and scope">
          <p>
            These Enterprise Terms of Use (&ldquo;Enterprise Terms&rdquo;) govern access to Ink &amp; Proof by institutional organizations (&ldquo;Organization&rdquo;) and their authorized end users (&ldquo;Members&rdquo;). By registering an organization account and accepting these Terms, the registering administrator (&ldquo;Administrator&rdquo;) represents that they have authority to bind the Organization.
          </p>
          <p style={{ marginBottom: 0 }}>
            These Enterprise Terms supplement the general{" "}
            <Link href="/terms" style={{ color: tk.ink, textDecoration: "underline" }}>Terms of Use</Link>, which continue to apply in full to Organizational accounts &mdash; including the Terms&rsquo; disclaimer of warranties, limitation of liability, indemnification, and governing-law and arbitration provisions. In the event of a conflict between the two as applied to an Organizational account, these Enterprise Terms control.
          </p>
        </Section>

        <Section title="Organization accounts and seats">
          <p>An Organization purchases a number of seats. Each seat entitles one Member to unlimited proof creation while the Organization&rsquo;s subscription is active. Seats are non-transferable between Organizations. The number of active Members may not exceed the purchased seat count at any time; the service enforces this automatically.</p>
          <p style={{ marginBottom: 0 }}>Owners do not consume a seat. The Administrator is solely responsible for ensuring the Organization complies with these Terms.</p>
        </Section>

        <Section title="Domain verification and automatic enrollment">
          <p>After registering, the Organization must verify ownership of its domain via a DNS TXT record. Once verified, individuals who create an Ink &amp; Proof account using an email address at the verified domain will be automatically enrolled as Members and covered by the Organization&rsquo;s plan, subject to seat availability and join-mode settings.</p>
          <p style={{ marginBottom: 0 }}>The Organization is responsible for ensuring that only authorized individuals use the verified domain for sign-up. If the Organization believes its domain has been misused, it must notify Ink &amp; Proof immediately.</p>
        </Section>

        <Section title="Minors and consent">
          <p>Self-serve organization accounts are intended for higher-education and adult (18+) users. If an Organization&rsquo;s Members include individuals under the age of 18, the Organization is solely responsible for:</p>
          <ul style={{ paddingLeft: 20, margin: "12px 0" }}>
            <li>Determining whether such use is appropriate, and obtaining and maintaining any legally required parental or guardian consent;</li>
            <li>Compliance with the Family Educational Rights and Privacy Act (&ldquo;FERPA&rdquo;), the Children&rsquo;s Online Privacy Protection Act (&ldquo;COPPA&rdquo;), and any analogous state or international student-data-privacy law; and</li>
            <li>Ensuring that minor users have received age-appropriate notices regarding data collection and use.</li>
          </ul>
          <p style={{ marginBottom: 0 }}>
            By registering an organization account, the Administrator represents that the Organization has complied or will comply with these requirements before granting access to any minor users. Ink &amp; Proof does not act as a &ldquo;school official&rdquo; for purposes of FERPA and makes no representation that the Service satisfies any particular institution&rsquo;s regulatory obligations. Institutions with K&ndash;12 or minor populations should contact us before deployment to discuss whether a separate data processing agreement is appropriate.
          </p>
        </Section>

        <Section title="Data and privacy">
          <p>Ink &amp; Proof collects and processes session metadata (writing duration, edit events, paste events) and proof records for Members under the Organization&rsquo;s account. This data is used solely to generate and verify Proofs. We do not sell this data, share it with the Organization&rsquo;s administrators, or use it to train AI models.</p>
          <p style={{ marginBottom: 0 }}>Public Proofs are published at the Member&rsquo;s direction. Draft content and session details are not accessible to Organization administrators; administrative access is limited to subscription, seat, and billing management.</p>
        </Section>

        <Section title="Billing and cancellation">
          <p>The Organization is billed annually in advance per seat via Stripe. Seat counts may be adjusted through the Stripe Billing Portal. Downgrading below the current active-member count does not remove members; it prevents new members from joining until seats are added or members are removed.</p>
          <p style={{ marginBottom: 0 }}>If the subscription is canceled or lapses, Members&rsquo; plans revert to the free tier. Their drafts, proofs, and data are retained.</p>
        </Section>

        <Section title="Administrator responsibilities">
          <p style={{ marginBottom: 0 }}>The Administrator is responsible for managing Member access, including adding and removing Members, configuring join mode, and ensuring the Organization&rsquo;s use of the Service complies with applicable law and institutional policy. The Organization is responsible for all activity occurring under its seats, including activity by its Members, and for ensuring its Members are made aware of, and agree to, the general Terms of Use and these Enterprise Terms before using the Service.</p>
        </Section>

        <Section title="Indemnification by the Organization">
          <p style={{ marginBottom: 0 }}>
            In addition to the indemnification obligations in the general Terms of Use, the Organization agrees to defend, indemnify, and hold harmless Ink &amp; Proof and its officers, directors, employees, founders, contractors, and agents from and against any claims, damages, losses, liabilities, costs, and expenses (including reasonable attorneys&rsquo; fees) arising from the acts or omissions of its Administrators or Members in connection with the Service, including any failure described under &ldquo;Minors and consent&rdquo; above. This indemnification runs from the Organization to Ink &amp; Proof only; Ink &amp; Proof does not indemnify the Organization or its Members except as expressly stated in a separately executed written agreement.
          </p>
        </Section>

        <Section title="Liability, governing law, and disputes">
          <p style={{ marginBottom: 0 }}>
            The disclaimer of warranties, limitation of liability (including the liability cap), governing law, and arbitration and class-action-waiver provisions of the general{" "}
            <Link href="/terms" style={{ color: tk.ink, textDecoration: "underline" }}>Terms of Use</Link>{" "}
            apply in full to the Organization and govern any dispute relating to an Organizational account, in addition to the indemnification obligation above.
          </p>
        </Section>

        <Section title="Changes to these terms">
          <p style={{ marginBottom: 0 }}>We may update these Enterprise Terms. We will provide notice to the billing email on record and update the version number above. Continued use of the organization account after the effective date of an updated version constitutes acceptance.</p>
        </Section>

        <Section title="Contact">
          <p style={{ marginBottom: 0 }}>
            Questions or requests regarding enterprise accounts:{" "}
            <a href="mailto:hello@inkandproof.com" style={{ color: tk.ink }}>hello@inkandproof.com</a>
          </p>
        </Section>

        <p style={{ marginTop: 48, fontSize: 13, color: tk.dim, borderTop: `0.5px solid ${tk.hairline}`, paddingTop: 20 }}>
          Version {TOU_VERSION}.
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

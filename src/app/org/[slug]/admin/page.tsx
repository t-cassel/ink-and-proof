export const dynamic = "force-dynamic";

import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { MembersTable } from "./MembersTable";
import { DomainRow } from "./DomainRow";
import { JoinModeToggle, AddDomainForm, ChangeSeatsButton, CopyButton } from "./AdminControls";

const SERIF = `var(--font-lora), 'Charter', Georgia, serif`;
const SANS = `system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;

const tk = {
  bg: "#FAF8F3",
  ink: "#1A1A1A",
  muted: "#4A453C",
  muted2: "#6B6358",
  hairline: "#DDD6C5",
};

export default async function OrgAdminPage({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/auth/sign-in?return=/org/${params.slug}/admin`);

  const admin = createAdminClient();

  const { data: orgRaw } = await admin
    .from("organizations")
    .select("*")
    .eq("slug", params.slug)
    .single();

  if (!orgRaw) notFound();

  const org = orgRaw as {
    id: string;
    name: string;
    slug: string;
    org_type: string;
    seat_limit: number;
    seats_used: number;
    join_mode: "auto" | "approve";
    billing_email: string | null;
    stripe_customer_id: string | null;
    plan_status: string;
    tou_version: string | null;
    tou_accepted_at: string | null;
    created_at: string;
  };

  // Confirm the caller is an admin/owner
  const { data: isAdmin } = await supabase.rpc("is_org_admin", { p_org_id: org.id, p_uid: user.id });
  if (!isAdmin) redirect("/");

  // Load members via security-definer RPC (caller's JWT checked inside)
  const { data: membersRaw } = await supabase.rpc("get_org_members", { p_org_id: org.id });
  const members = (membersRaw ?? []) as {
    user_id: string;
    email: string;
    display_name: string | null;
    role: string;
    status: string;
    joined_at: string | null;
  }[];

  // Load domains via admin client
  const { data: domainsRaw } = await admin
    .from("organization_domains")
    .select("id, domain, verified, verification_token")
    .eq("organization_id", org.id)
    .order("created_at");
  const domains = (domainsRaw ?? []) as {
    id: string;
    domain: string;
    verified: boolean;
    verification_token: string | null;
  }[];

  const justWelcome = searchParams.welcome === "1";
  const isOverCapacity = org.seats_used > org.seat_limit && org.seat_limit > 0;

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://inkandproof.com").replace(/\/+$/, "");
  const signUpUrl = `${siteUrl}/auth/sign-up`;
  const primaryDomain = domains[0]?.domain ?? "(your domain)";
  const shareText = `Sign up at ${signUpUrl} using your @${primaryDomain} email address. You will be covered automatically — no payment required.`;

  return (
    <div style={{ backgroundColor: tk.bg, minHeight: "100vh", fontFamily: SERIF, color: tk.ink }}>
      {/* Header */}
      <header style={{ borderBottom: `0.5px solid ${tk.hairline}`, padding: "0 32px", height: 56, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <Link href="/drafts" style={{ fontFamily: SERIF, fontSize: 17, fontWeight: 500, color: tk.ink, textDecoration: "none" }}>
          Ink &amp; Proof
        </Link>
        <Link href="/account" style={{ fontFamily: SANS, fontSize: 13, color: tk.muted2, textDecoration: "none" }}>
          Account
        </Link>
      </header>

      <main style={{ maxWidth: 720, margin: "0 auto", padding: "48px 32px 80px" }}>

        {/* Welcome banner */}
        {justWelcome && (
          <div style={{ fontFamily: SANS, fontSize: 14, color: "#166534", background: "#F0FDF4", border: "0.5px solid #BBF7D0", borderRadius: 6, padding: "12px 16px", marginBottom: 36 }}>
            Your organization is active. Verify your domain to let members join automatically.
          </div>
        )}

        <h1 style={{ fontFamily: SERIF, fontSize: 28, fontWeight: 500, margin: "0 0 4px" }}>{org.name}</h1>
        <p style={{ fontFamily: SANS, fontSize: 13, color: tk.muted2, margin: "0 0 48px" }}>
          Organization dashboard — {org.org_type}
        </p>

        {/* ── Seats ── */}
        <Section title="Seats">
          <p style={{ fontFamily: SANS, fontSize: 14, color: tk.muted, marginBottom: 12 }}>
            {org.seats_used} of {org.seat_limit} seats in use
          </p>
          {org.seat_limit > 0 && (
            <div style={{ height: 6, background: tk.hairline, borderRadius: 3, maxWidth: 320 }}>
              <div style={{
                height: "100%",
                borderRadius: 3,
                width: `${Math.min((org.seats_used / org.seat_limit) * 100, 100)}%`,
                background: isOverCapacity ? "#D97706" : tk.ink,
              }} />
            </div>
          )}
          {isOverCapacity && (
            <p style={{ fontFamily: SANS, fontSize: 13, color: "#92400E", marginTop: 10 }}>
              Your organization is over its seat limit. New members cannot join until additional seats are purchased.
            </p>
          )}
          <ChangeSeatsButton organizationId={org.id} />
        </Section>

        {/* ── Domains ── */}
        <Section title="Domains">
          <p style={{ fontFamily: SANS, fontSize: 13, color: tk.muted2, marginBottom: 16 }}>
            Members who sign up with a verified domain email are covered automatically.
          </p>
          {domains.map((d) => (
            <DomainRow
              key={d.id}
              domain={d.domain}
              verified={d.verified}
              token={d.verification_token}
              organizationId={org.id}
            />
          ))}
          <div style={{ marginTop: 16 }}>
            <p style={{ fontFamily: SANS, fontSize: 12, color: tk.muted2, marginBottom: 8 }}>Add another domain</p>
            <AddDomainForm organizationId={org.id} />
          </div>
        </Section>

        {/* ── Members ── */}
        <Section title={`Members (${members.length})`}>
          <MembersTable members={members} organizationId={org.id} />
        </Section>

        {/* ── Join mode ── */}
        <Section title="Join mode">
          <JoinModeToggle organizationId={org.id} currentMode={org.join_mode} />
        </Section>

        {/* ── Share instructions ── */}
        <Section title="Onboarding members">
          <p style={{ fontFamily: SANS, fontSize: 13, color: tk.muted2, marginBottom: 12 }}>
            Send this to your members. They sign up with their institutional email — no payment, no extra steps.
          </p>
          <div style={{ background: "#F0EDE6", borderRadius: 6, padding: "14px 16px", fontFamily: SANS, fontSize: 13, color: tk.ink, lineHeight: 1.7 }}>
            {shareText}
          </div>
          <CopyButton text={shareText} />
        </Section>

        {/* ── Billing ── */}
        <Section title="Billing">
          <dl style={{ fontFamily: SANS, fontSize: 13, color: tk.muted }}>
            <Row label="Billing email" value={org.billing_email ?? "—"} />
            <Row label="Plan status" value={org.plan_status} />
          </dl>
        </Section>

        {/* ── Terms ── */}
        {org.tou_version && (
          <Section title="Terms of Use">
            <p style={{ fontFamily: SANS, fontSize: 13, color: tk.muted2 }}>
              Enterprise Terms {org.tou_version} accepted on{" "}
              {org.tou_accepted_at
                ? new Date(org.tou_accepted_at).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })
                : "—"}.{" "}
              <Link href="/terms/organizations" style={{ color: tk.muted2, textDecoration: "underline" }}>
                View terms
              </Link>
            </p>
          </Section>
        )}

      </main>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section style={{ borderTop: `0.5px solid ${tk.hairline}`, paddingTop: 32, marginBottom: 40 }}>
      <h2 style={{ fontFamily: SERIF, fontSize: 18, fontWeight: 500, margin: "0 0 20px", color: tk.ink }}>{title}</h2>
      {children}
    </section>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: "flex", gap: 16, marginBottom: 8 }}>
      <dt style={{ minWidth: 120, color: "#6B6358" }}>{label}</dt>
      <dd style={{ margin: 0, color: tk.ink }}>{value}</dd>
    </div>
  );
}

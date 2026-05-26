import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@supabase/supabase-js";
import { formatDate, TIER_LABELS } from "@/lib/proof/format";
import { AppHeader } from "@/components/AppHeader";

export const revalidate = 60;
export async function generateStaticParams() {
  return [];
}

interface Props {
  params: { username: string };
}

const TIER_LABELS_SHORT: Record<string, string> = {
  written_by_hand: "Written by Hand",
  ai_research: "AI Research",
  ai_editing: "AI Editing",
  human_directed: "Human-Directed",
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const adminSupabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
  const { data: profile } = await adminSupabase
    .from("profiles")
    .select("display_name, bio")
    .eq("username", params.username)
    .single();

  if (!profile) return { title: "Author Not Found — Ink & Proof" };

  return {
    title: `${profile.display_name || params.username} — Ink & Proof`,
    description:
      profile.bio ||
      `Verified writing archive for ${profile.display_name || params.username} on Ink & Proof.`,
  };
}

interface ProofRow {
  id: string;
  public_id: string;
  title: string;
  tier: string;
  created_at: string;
}

const font = `'Lora', 'Charter', 'Iowan Old Style', Palatino, Georgia, serif`;
const token = {
  bg: "#FAF8F3",
  primary: "#1A1A1A",
  muted: "#4A453C",
  muted2: "#6B6358",
  hairline: "#DDD6C5",
  accent: "#B4AC9A",
};

export default async function AuthorArchivePage({ params }: Props) {
  const adminSupabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  const { data: profile } = await adminSupabase
    .from("profiles")
    .select("id, display_name, bio, substack_url, plan")
    .eq("username", params.username)
    .single();

  if (!profile) notFound();

  const displayName = profile.display_name || params.username;
  const isPaid = profile.plan === "paid";

  let proofs: ProofRow[] = [];
  if (isPaid) {
    const { data } = await adminSupabase
      .from("proofs")
      .select("id, public_id, title, tier, created_at")
      .eq("user_id", profile.id)
      .order("created_at", { ascending: false });
    proofs = (data ?? []) as ProofRow[];
  }

  let substackHostname: string | null = null;
  if (profile.substack_url) {
    try {
      substackHostname = new URL(profile.substack_url).hostname;
    } catch {
      substackHostname = profile.substack_url;
    }
  }

  return (
    <>
      <AppHeader />
      <div
        style={{
          minHeight: "100vh",
          backgroundColor: token.bg,
          fontFamily: font,
          color: token.primary,
          padding: "48px 16px 80px",
        }}
      >
      <div style={{ maxWidth: 640, margin: "0 auto" }}>
        {/* Site nav */}
        <div
          style={{
            marginBottom: 56,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Link
            href="/"
            style={{
              fontSize: 11,
              fontWeight: 500,
              letterSpacing: "0.22em",
              textTransform: "uppercase",
              color: token.primary,
              textDecoration: "none",
            }}
          >
            Ink &amp; Proof
          </Link>
        </div>

        {/* Author header */}
        <div style={{ marginBottom: isPaid ? 48 : 40 }}>
          <h1
            style={{
              fontSize: 30,
              fontWeight: 500,
              letterSpacing: "-0.01em",
              margin: "0 0 12px",
              lineHeight: 1.2,
            }}
          >
            {displayName}
          </h1>

          {profile.bio && (
            <p
              style={{
                fontStyle: "italic",
                fontSize: 16,
                lineHeight: 1.65,
                color: token.muted,
                margin: "0 0 12px",
                maxWidth: 520,
              }}
            >
              {profile.bio}
            </p>
          )}

          {substackHostname && profile.substack_url && (
            <a
              href={profile.substack_url}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                fontSize: 13,
                color: token.muted2,
                textDecoration: "none",
                borderBottom: `0.5px solid ${token.accent}`,
              }}
            >
              {substackHostname} →
            </a>
          )}
        </div>

        {/* Divider */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            marginBottom: 40,
          }}
        >
          <div style={{ flex: 1, height: "0.5px", backgroundColor: token.hairline }} />
          <span style={{ fontSize: 11, color: token.accent }}>◇</span>
          <div style={{ flex: 1, height: "0.5px", backgroundColor: token.hairline }} />
        </div>

        {/* Free-user placeholder */}
        {!isPaid && (
          <div style={{ textAlign: "center", padding: "32px 0" }}>
            <p
              style={{
                fontSize: 16,
                fontStyle: "italic",
                color: token.muted,
                lineHeight: 1.6,
                marginBottom: 8,
              }}
            >
              This author&apos;s writing archive is not yet public.
            </p>
            <p style={{ fontSize: 13, color: token.muted2 }}>
              Public archives are available on{" "}
              <a
                href="/pricing"
                style={{
                  color: token.primary,
                  textDecoration: "none",
                  borderBottom: `0.5px solid ${token.accent}`,
                }}
              >
                Ink &amp; Proof Pro
              </a>
              .
            </p>
          </div>
        )}

        {/* Proof index */}
        {isPaid && proofs.length === 0 && (
          <div style={{ textAlign: "center", padding: "48px 0" }}>
            <p
              style={{
                fontSize: 20,
                fontWeight: 500,
                letterSpacing: "-0.01em",
                color: token.primary,
                margin: "0 0 10px",
              }}
            >
              Nothing here yet
            </p>
            <p
              style={{
                fontStyle: "italic",
                fontSize: 15,
                color: token.muted2,
                lineHeight: 1.65,
                margin: 0,
              }}
            >
              Verified writing will appear in this archive once published.
            </p>
          </div>
        )}

        {isPaid && proofs.length > 0 && (
          <div>
            {/* Column headers */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr auto auto",
                gap: "0 24px",
                paddingBottom: 8,
                borderBottom: `0.5px solid ${token.hairline}`,
                marginBottom: 4,
              }}
            >
              {["Title", "Tier", "Date"].map((h) => (
                <span
                  key={h}
                  style={{
                    fontSize: 10,
                    letterSpacing: "0.18em",
                    textTransform: "uppercase",
                    color: token.muted2,
                    fontVariant: "small-caps",
                  }}
                >
                  {h}
                </span>
              ))}
            </div>

            {proofs.map((proof, i) => {
              const tierShort =
                TIER_LABELS_SHORT[proof.tier] ?? TIER_LABELS[proof.tier] ?? proof.tier;
              const date = formatDate(proof.created_at);
              const isLast = i === proofs.length - 1;

              return (
                <Link
                  key={proof.id}
                  href={`/p/${proof.public_id}`}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr auto auto",
                    gap: "0 24px",
                    alignItems: "baseline",
                    padding: "12px 0",
                    borderBottom: isLast ? "none" : `0.5px solid ${token.hairline}`,
                    textDecoration: "none",
                    color: "inherit",
                    transition: "opacity 0.15s",
                  }}
                  className="archive-row"
                >
                  <span
                    style={{
                      fontSize: 15,
                      color: token.primary,
                      lineHeight: 1.4,
                    }}
                  >
                    {proof.title}
                  </span>
                  <span
                    style={{
                      fontSize: 12,
                      color: token.muted2,
                      whiteSpace: "nowrap",
                      letterSpacing: "0.01em",
                    }}
                  >
                    {tierShort}
                  </span>
                  <span
                    style={{
                      fontSize: 12,
                      color: token.muted2,
                      whiteSpace: "nowrap",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {date}
                  </span>
                </Link>
              );
            })}
          </div>
        )}

        {/* Footer */}
        <div
          style={{
            marginTop: 64,
            paddingTop: 20,
            borderTop: `0.5px solid ${token.hairline}`,
            textAlign: "center",
          }}
        >
          <a
            href="/"
            style={{
              fontSize: 11,
              fontVariant: "small-caps",
              letterSpacing: "0.16em",
              color: token.muted2,
              textDecoration: "none",
            }}
          >
            What is Ink &amp; Proof?
          </a>
        </div>
      </div>

      <style>{`
        .archive-row:hover span:first-child {
          text-decoration: underline;
          text-underline-offset: 3px;
        }
      `}</style>
    </div>
    </>
  );
}

import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { createClient } from "@supabase/supabase-js";
import {
  formatDisclosure,
  formatDuration,
  formatDate,
  formatDateTime,
  TIER_LABELS,
  TIER_DEFINITIONS,
} from "@/lib/proof/format";
import styles from './receipt.module.css';
import { AuthorEmbedPanel } from './AuthorEmbedPanel';

export const revalidate = 60;
export async function generateStaticParams() {
  return [];
}

interface Props {
  params: { public_id: string };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
  const { data: proof } = await supabase
    .from("proofs")
    .select("title, tier, created_at")
    .eq("public_id", params.public_id)
    .single();

  if (!proof) return { title: "Proof Not Found — Ink & Proof" };

  const tierLabel = TIER_LABELS[proof.tier] ?? proof.tier;
  const date = formatDate(proof.created_at);
  return {
    title: `${proof.title} — Ink & Proof`,
    description: `A ${tierLabel} proof, certified ${date}.`,
    openGraph: {
      images: [`/api/og/receipt?id=${params.public_id}`],
    },
    twitter: {
      card: "summary_large_image",
      images: [`/api/og/receipt?id=${params.public_id}`],
    },
  };
}

interface SessionRow {
  id: string;
  started_at: string;
  ended_at: string | null;
  duration_seconds: number;
  word_count_start: number;
  word_count_end: number;
  edits_added: number;
  edits_removed: number;
}

interface PasteRow {
  session_id: string | null;
  pasted_length: number;
}

function SparklineSVG({ sessions }: { sessions: SessionRow[] }) {
  if (sessions.length === 0) return null;

  const N = sessions.length;
  const gapWidth = 4;
  const totalGaps = (N - 1) * gapWidth;
  const totalBarSpace = 224 - totalGaps;
  const totalDuration = sessions.reduce((s, r) => s + r.duration_seconds, 0);

  const wordsAdded = sessions.map((s) => Math.max(0, s.word_count_end - s.word_count_start));
  const maxWords = Math.max(...wordsAdded, 1);
  const baselineY = 51.25;
  const maxBarH = 50;

  let xCursor = 8;
  const bars: { x: number; w: number; h: number; y: number }[] = sessions.map((s, i) => {
    const w =
      N === 1
        ? totalBarSpace
        : totalDuration > 0
        ? Math.max(2, (s.duration_seconds / totalDuration) * totalBarSpace)
        : totalBarSpace / N;
    const h = (wordsAdded[i] / maxWords) * maxBarH;
    const x = xCursor;
    xCursor += w + (i < N - 1 ? gapWidth : 0);
    return { x, w, h, y: baselineY - h };
  });

  const earliest = sessions[0]?.started_at;
  const latestEnded = sessions.findLast((s) => s.ended_at)?.ended_at ?? sessions[sessions.length - 1].started_at;
  const spanDays = Math.max(
    1,
    Math.round(
      (new Date(latestEnded).getTime() - new Date(earliest).getTime()) / 86400000
    )
  );

  return (
    <div style={{ textAlign: "center", marginBottom: 52 }}>
      <svg
        viewBox="0 0 240 52"
        width={240}
        height={52}
        style={{ display: "block", margin: "0 auto", overflow: "visible" }}
        className={styles.sparkline}
      >
        <line x1={0} y1={51.25} x2={240} y2={51.25} stroke="#B4AC9A" strokeWidth={0.5} />
        {bars.map((bar, i) => (
          <rect
            key={i}
            x={bar.x}
            y={bar.y}
            width={bar.w}
            height={bar.h}
            fill="#1A1A1A"
          />
        ))}
      </svg>
      <p
        style={{
          marginTop: 10,
          fontStyle: "italic",
          fontSize: 12,
          color: "#6B6358",
          lineHeight: 1.5,
        }}
      >
        {N} writing {N === 1 ? "session" : "sessions"} over {spanDays}{" "}
        {spanDays === 1 ? "day" : "days"}. Bar width is duration; height is words added.
      </p>
    </div>
  );
}

function formatSecondsShort(s: number): string {
  const h = Math.floor(s / 3600);
  const m = Math.round((s % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

function ProvenanceTable({
  sessions,
  pastesBySession,
}: {
  sessions: SessionRow[];
  pastesBySession: Map<string, PasteRow[]>;
}) {
  return (
    <div style={{ overflowX: "auto" }}>
      <table
        style={{
          width: "100%",
          borderCollapse: "collapse",
          fontSize: 13,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        <thead>
          <tr style={{ borderBottom: "0.5px solid #EDE7D8" }}>
            {["Session", "Duration", "Words added", "Words removed", "Pastes"].map((h) => (
              <th
                key={h}
                style={{
                  padding: "6px 8px",
                  textAlign: h === "Session" ? "left" : "right",
                  fontWeight: 400,
                  fontSize: 11,
                  letterSpacing: "0.14em",
                  textTransform: "uppercase",
                  color: "#6B6358",
                }}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sessions.length === 0 && (
            <tr>
              <td
                colSpan={5}
                style={{
                  padding: "24px 8px",
                  textAlign: "center",
                  fontStyle: "italic",
                  color: "#6B6358",
                  fontSize: 13,
                }}
              >
                No session data recorded.
              </td>
            </tr>
          )}
          {sessions.map((s, i) => {
            const wordsAdded = Math.max(0, s.word_count_end - s.word_count_start);
            const wordsRemoved = s.edits_removed;
            const pastes = pastesBySession.get(s.id) ?? [];
            const pasteCount = pastes.length;
            const largestPaste = pasteCount > 0 ? Math.max(...pastes.map((p) => p.pasted_length)) : 0;
            const pasteCell =
              pasteCount === 0
                ? "—"
                : largestPaste > 0
                ? `${pasteCount} (${largestPaste} ch.)`
                : `${pasteCount}`;

            return (
              <tr
                key={s.id}
                style={{
                  borderBottom: i < sessions.length - 1 ? "0.5px solid #EDE7D8" : "none",
                }}
              >
                <td style={{ padding: "7px 8px", color: "#1A1A1A" }}>
                  {formatDateTime(s.started_at)}
                </td>
                <td style={{ padding: "7px 8px", textAlign: "right", color: "#1A1A1A" }}>
                  {formatSecondsShort(s.duration_seconds)}
                </td>
                <td style={{ padding: "7px 8px", textAlign: "right", color: "#1A1A1A" }}>
                  +{wordsAdded}
                </td>
                <td style={{ padding: "7px 8px", textAlign: "right", color: "#1A1A1A" }}>
                  {wordsRemoved > 0 ? `−${wordsRemoved}` : "—"}
                </td>
                <td style={{ padding: "7px 8px", textAlign: "right", color: "#1A1A1A" }}>
                  {pasteCell}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default async function ProofReceiptPage({ params }: Props) {
  const adminSupabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  const [
    { data: proof, error: proofError },
  ] = await Promise.all([
    adminSupabase
      .from("proofs")
      .select(
        "id, public_id, draft_id, user_id, title, tier, session_count, total_duration_seconds, edit_density, methodology_version, ai_disclosure, created_at, signature"
      )
      .eq("public_id", params.public_id)
      .single(),
  ]);

  if (!proof) {
    console.error("[ProofReceiptPage] proof not found:", params.public_id, "full error:", JSON.stringify(proofError));
    notFound();
  }

  const [{ data: profile }, { data: sessionRows }, { data: pasteRows }] = await Promise.all([
    adminSupabase
      .from("profiles")
      .select("display_name, substack_url")
      .eq("id", proof.user_id)
      .single(),
    adminSupabase
      .from("sessions")
      .select("id, started_at, ended_at, duration_seconds, word_count_start, word_count_end, edits_added, edits_removed")
      .eq("draft_id", proof.draft_id)
      .not("ended_at", "is", null)
      .order("started_at", { ascending: true }),
    adminSupabase
      .from("paste_events")
      .select("session_id, pasted_length")
      .eq("draft_id", proof.draft_id),
  ]);

  const sessions = (sessionRows ?? []) as SessionRow[];
  const pastes = (pasteRows ?? []) as PasteRow[];
  const displayName = profile?.display_name ?? "Anonymous";
  const substackUrl = profile?.substack_url ?? null;

  const pastesBySession = new Map<string, PasteRow[]>();
  for (const p of pastes) {
    if (!p.session_id) continue;
    if (!pastesBySession.has(p.session_id)) pastesBySession.set(p.session_id, []);
    pastesBySession.get(p.session_id)!.push(p);
  }

  const tierLabel = TIER_LABELS[proof.tier] ?? proof.tier;
  const tierDef = TIER_DEFINITIONS[proof.tier] ?? "";
  const disclosureText = formatDisclosure(
    proof.ai_disclosure as Record<string, unknown> | null
  );
  const durationFormatted = formatDuration(proof.total_duration_seconds ?? 0);
  const editDensityPct =
    proof.edit_density != null ? Math.round(Number(proof.edit_density) * 100) : null;
  const verifiedDate = formatDate(proof.created_at);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://inkandproof.com";

  let substackHostname: string | null = null;
  if (substackUrl) {
    try {
      substackHostname = new URL(substackUrl).hostname;
    } catch {
      substackHostname = substackUrl;
    }
  }

  const fontStack = `'Lora', 'Charter', 'Iowan Old Style', Palatino, Georgia, serif`;

  const token = {
    bg: "#FAF8F3",
    primary: "#1A1A1A",
    muted: "#4A453C",
    muted2: "#6B6358",
    hairline: "#DDD6C5",
    accent: "#B4AC9A",
    rowLine: "#EDE7D8",
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        backgroundColor: token.bg,
        fontFamily: fontStack,
        color: token.primary,
        padding: "48px 16px 64px",
      }}
    >
      {/* Outer container */}
      <div
        className={styles.outer}
        style={{
          maxWidth: 720,
          margin: "0 auto",
          border: `0.5px solid ${token.hairline}`,
        }}
      >
        {/* Header strip */}
        <div
          style={{
            padding: "14px 28px",
            borderBottom: `0.5px solid ${token.hairline}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <span
            style={{
              fontSize: 11,
              fontWeight: 500,
              letterSpacing: "0.22em",
              textTransform: "uppercase",
              color: token.primary,
            }}
          >
            Ink &amp; Proof
          </span>
          <span
            style={{
              fontSize: 11,
              letterSpacing: "0.18em",
              textTransform: "uppercase",
              color: token.muted2,
            }}
          >
            Verified Provenance
          </span>
        </div>

        {/* Content area */}
        <div style={{ maxWidth: 560, margin: "0 auto", padding: "0 28px" }}>
          {/* Ornamental divider */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 10,
              marginTop: 36,
              marginBottom: 28,
            }}
          >
            <div style={{ width: 64, height: 0.5, backgroundColor: token.accent }} />
            <span style={{ fontSize: 11, color: "#8E867A" }}>◇</span>
            <div style={{ width: 64, height: 0.5, backgroundColor: token.accent }} />
          </div>

          {/* Tier hero */}
          <div style={{ textAlign: "center", marginBottom: 56 }}>
            <h1
              style={{
                fontSize: 34,
                fontWeight: 500,
                lineHeight: 1.18,
                letterSpacing: "-0.01em",
                margin: 0,
                color: token.primary,
              }}
            >
              {tierLabel}
            </h1>
            {tierDef && (
              <p
                style={{
                  marginTop: 16,
                  fontStyle: "italic",
                  fontSize: 16,
                  color: token.muted,
                  maxWidth: 460,
                  margin: "16px auto 0",
                  lineHeight: 1.6,
                }}
              >
                {tierDef}
              </p>
            )}
          </div>

          {/* Title block */}
          <div style={{ textAlign: "center", marginBottom: 48 }}>
            <h2
              style={{
                fontSize: 22,
                fontWeight: 500,
                margin: 0,
                color: token.primary,
              }}
            >
              {proof.title}
            </h2>
            <p
              style={{
                marginTop: 8,
                fontStyle: "italic",
                fontSize: 15,
                color: token.muted,
              }}
            >
              by {displayName}
            </p>
            {substackHostname && substackUrl && (
              <a
                href={substackUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: "inline-block",
                  marginTop: 8,
                  fontSize: 13,
                  color: token.muted,
                  textDecoration: "none",
                  borderBottom: `0.5px solid ${token.accent}`,
                }}
              >
                Read on {substackHostname} →
              </a>
            )}
          </div>

          {/* Disclosure prose */}
          <div style={{ textAlign: "center", marginBottom: 52 }}>
            <p
              style={{
                fontStyle: "italic",
                fontSize: 17,
                lineHeight: 1.65,
                maxWidth: 480,
                margin: "0 auto",
                color: token.muted,
              }}
            >
              {disclosureText}
            </p>
          </div>

          {/* Session sparkline */}
          <SparklineSVG sessions={sessions} />

          {/* Metadata strip */}
          <div
            style={{
              borderTop: `0.5px solid ${token.hairline}`,
              borderBottom: `0.5px solid ${token.hairline}`,
              padding: "18px 0",
              marginBottom: 32,
            }}
          >
            <div
              className={styles.metaGrid}
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr 1fr 1fr",
              }}
            >
              {[
                { label: "Composition", value: durationFormatted },
                { label: "Sessions", value: String(proof.session_count ?? sessions.length) },
                {
                  label: "Edit density",
                  value: editDensityPct != null ? `${editDensityPct}%` : "—",
                },
                { label: "Verified", value: verifiedDate },
              ].map((cell, i) => (
                <div
                  key={cell.label}
                  className={styles.metaCell}
                  style={{
                    textAlign: "center",
                    padding: "0 12px",
                    borderRight:
                      i < 3 ? `0.5px solid ${token.hairline}` : "none",
                  }}
                >
                  <div
                    style={{
                      fontSize: 11,
                      fontVariant: "small-caps",
                      letterSpacing: "0.16em",
                      color: token.muted2,
                      marginBottom: 6,
                    }}
                  >
                    {cell.label}
                  </div>
                  <div
                    style={{
                      fontSize: 16,
                      color: token.primary,
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {cell.value}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Provenance detail */}
          <details style={{ borderBottom: `0.5px solid ${token.hairline}`, marginBottom: 0 }}>
            <summary
              style={{
                listStyle: "none",
                cursor: "pointer",
                padding: "14px 0",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <span
                style={{
                  fontSize: 11,
                  letterSpacing: "0.16em",
                  textTransform: "uppercase",
                  color: token.muted2,
                }}
              >
                Provenance Detail
              </span>
              <span
                className={styles.toggleGlyph}
                style={{ fontSize: 16, color: token.muted2 }}
              />
            </summary>
            <div className={styles.provenanceScroll} style={{ paddingBottom: 20 }}>
              <ProvenanceTable sessions={sessions} pastesBySession={pastesBySession} />
            </div>
          </details>
        </div>

        <AuthorEmbedPanel
          proofUserId={proof.user_id}
          publicId={proof.public_id}
          siteUrl={siteUrl}
          tierLabel={tierLabel}
          verifiedDate={verifiedDate}
        />

        {/* Footer */}
        <div
          style={{
            padding: "28px 28px",
            textAlign: "center",
          }}
        >
          <div style={{ display: "flex", justifyContent: "center", gap: 28, marginBottom: 18 }}>
            <a href="/how-it-works" className={styles.footerLink}>
              How it works
            </a>
            <a href={`/verify/${proof.public_id}`} className={styles.footerLink}>
              Verify signature
            </a>
            <a href="/contact" className={styles.footerLink}>
              Contact
            </a>
          </div>
          <div
            style={{
              fontSize: 11,
              letterSpacing: "0.14em",
              color: token.muted2,
              fontVariantNumeric: "tabular-nums",
              marginBottom: 22,
            }}
          >
            Proof #{proof.public_id} · Methodology v{proof.methodology_version}
          </div>
          <div>
            <a
              href="/"
              style={{
                fontSize: 11,
                fontVariant: "small-caps",
                letterSpacing: "0.18em",
                color: token.primary,
                textDecoration: "underline",
              }}
            >
              What is Ink &amp; Proof?
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
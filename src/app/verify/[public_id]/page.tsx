import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { canonicalize, type CanonicalProof } from "@/lib/proof/sign";
import { TIER_LABELS } from "@/lib/proof/format";

export const revalidate = 60;
export async function generateStaticParams() {
  return [];
}

interface Props {
  params: { public_id: string };
}

export default async function VerifyPage({ params }: Props) {
  const supabase = createAdminClient();

  const { data: proof } = await supabase
    .from("proofs")
    .select(
      "id, public_id, draft_id, user_id, title, tier, session_count, total_duration_seconds, edit_density, methodology_version, ai_disclosure, created_at, signature"
    )
    .eq("public_id", params.public_id)
    .single();

  if (!proof) notFound();

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", proof.user_id)
    .single();

  const displayName = profile?.display_name ?? "";

  const disclosure = proof.ai_disclosure as Record<string, unknown> | null;
  const largePasteContext =
    typeof disclosure?.large_paste_context === "string"
      ? disclosure.large_paste_context
      : null;

  const canonical: CanonicalProof = {
    ai_disclosure: proof.ai_disclosure,
    created_at: proof.created_at,
    edit_density: proof.edit_density != null ? Number(proof.edit_density) : null,
    id: proof.id,
    large_paste_context: largePasteContext,
    methodology_version: proof.methodology_version,
    public_id: proof.public_id,
    session_count: proof.session_count,
    tier: proof.tier,
    title: proof.title,
    total_duration_seconds: proof.total_duration_seconds,
    user_display_name: displayName,
  };

  const canonicalJson = canonicalize(canonical);
  const tierLabel = TIER_LABELS[proof.tier] ?? proof.tier;

  const fontStack = `'Lora', 'Charter', 'Iowan Old Style', Palatino, Georgia, serif`;
  const mono = `ui-monospace, 'Fira Code', 'Cascadia Code', monospace`;

  const token = {
    bg: "#FAF8F3",
    primary: "#1A1A1A",
    muted: "#4A453C",
    muted2: "#6B6358",
    hairline: "#DDD6C5",
    accent: "#B4AC9A",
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
      <div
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
            Signature Verification
          </span>
        </div>

        <div style={{ padding: "40px 40px 28px" }}>
          <h1
            style={{
              fontSize: 22,
              fontWeight: 500,
              marginBottom: 6,
              color: token.primary,
            }}
          >
            {proof.title}
          </h1>
          <p style={{ fontSize: 14, color: token.muted, marginBottom: 36 }}>
            {tierLabel} · {displayName}
          </p>

          {/* Canonical JSON */}
          <section style={{ marginBottom: 32 }}>
            <div
              style={{
                fontSize: 11,
                letterSpacing: "0.16em",
                textTransform: "uppercase",
                color: token.muted2,
                marginBottom: 10,
              }}
            >
              Canonical Proof Object
            </div>
            <pre
              style={{
                fontFamily: mono,
                fontSize: 12,
                lineHeight: 1.6,
                backgroundColor: "#F0EDE5",
                border: `0.5px solid ${token.hairline}`,
                padding: "16px 18px",
                overflowX: "auto",
                margin: 0,
                color: token.primary,
                whiteSpace: "pre-wrap",
                wordBreak: "break-all",
              }}
            >
              {JSON.stringify(JSON.parse(canonicalJson), null, 2)}
            </pre>
          </section>

          {/* Signature */}
          <section style={{ marginBottom: 32 }}>
            <div
              style={{
                fontSize: 11,
                letterSpacing: "0.16em",
                textTransform: "uppercase",
                color: token.muted2,
                marginBottom: 10,
              }}
            >
              Ed25519 Signature (base64)
            </div>
            <pre
              style={{
                fontFamily: mono,
                fontSize: 12,
                lineHeight: 1.6,
                backgroundColor: "#F0EDE5",
                border: `0.5px solid ${token.hairline}`,
                padding: "16px 18px",
                overflowX: "auto",
                margin: 0,
                color: token.primary,
                whiteSpace: "pre-wrap",
                wordBreak: "break-all",
              }}
            >
              {proof.signature}
            </pre>
          </section>

          {/* Public key link */}
          <section style={{ marginBottom: 32 }}>
            <div
              style={{
                fontSize: 11,
                letterSpacing: "0.16em",
                textTransform: "uppercase",
                color: token.muted2,
                marginBottom: 10,
              }}
            >
              Public Key
            </div>
            <a
              href="/.well-known/ink-and-proof-public-key.json"
              style={{
                fontSize: 13,
                color: token.muted,
                borderBottom: `0.5px solid ${token.accent}`,
                textDecoration: "none",
                fontFamily: mono,
              }}
            >
              /.well-known/ink-and-proof-public-key.json
            </a>
          </section>

          {/* Verification command */}
          <section style={{ marginBottom: 0 }}>
            <div
              style={{
                fontSize: 11,
                letterSpacing: "0.16em",
                textTransform: "uppercase",
                color: token.muted2,
                marginBottom: 10,
              }}
            >
              Verify Offline
            </div>
            <p
              style={{
                fontSize: 13,
                color: token.muted,
                marginBottom: 12,
                lineHeight: 1.6,
              }}
            >
              Copy the canonical JSON above into a file named <code style={{ fontFamily: mono }}>proof.json</code>, then
              fetch the public key and run:
            </p>
            <pre
              style={{
                fontFamily: mono,
                fontSize: 12,
                lineHeight: 1.7,
                backgroundColor: "#F0EDE5",
                border: `0.5px solid ${token.hairline}`,
                padding: "16px 18px",
                overflowX: "auto",
                margin: 0,
                color: token.primary,
                whiteSpace: "pre",
              }}
            >
{`# 1. Fetch the public key (SPKI DER, base64-encoded)
curl -s https://inkandproof.com/.well-known/ink-and-proof-public-key.json \\
  | node -e "const d=JSON.parse(require('fs').readFileSync('/dev/stdin','utf8')); \\
             require('fs').writeFileSync('pubkey.der', Buffer.from(d.key,'base64'));"

# 2. Decode the signature
node -e "require('fs').writeFileSync('sig.bin', Buffer.from('${proof.signature?.slice(0, 40)}…', 'base64'));"
# (paste the full base64 signature above)

# 3. Verify with Node.js
node -e "
const {createPublicKey,verify}=require('crypto');
const key=createPublicKey({key:require('fs').readFileSync('pubkey.der'),format:'der',type:'spki'});
const sig=Buffer.from(require('fs').readFileSync('sig.bin'));
const payload=Buffer.from(require('fs').readFileSync('proof.json','utf8'));
console.log(verify(null,payload,key,sig)?'✓ Signature valid':'✗ Signature invalid');
"`}
            </pre>
          </section>
        </div>

        {/* Footer */}
        <div
          style={{
            padding: "28px 40px",
            borderTop: `0.5px solid ${token.hairline}`,
            textAlign: "center",
          }}
        >
          <div style={{ marginBottom: 16 }}>
            <a
              href={`/p/${proof.public_id}`}
              style={{
                fontSize: 13,
                color: token.muted,
                textDecoration: "none",
                borderBottom: `0.5px solid ${token.accent}`,
              }}
            >
              ← Back to proof receipt
            </a>
          </div>
          <div
            style={{
              fontSize: 11,
              letterSpacing: "0.14em",
              color: token.muted2,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            Proof #{proof.public_id} · Methodology v{proof.methodology_version}
          </div>
        </div>
      </div>
    </div>
  );
}

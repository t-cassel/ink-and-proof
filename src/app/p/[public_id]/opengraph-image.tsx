import { ImageResponse } from "next/og";
import { createAdminClient } from "@/lib/supabase/admin";
import { TIER_LABELS, formatDate } from "@/lib/proof/format";
import fs from "fs";
import path from "path";

export const runtime = "nodejs";
export const contentType = "image/png";
export const size = { width: 1200, height: 630 };

interface Props {
  params: { public_id: string };
}

export default async function OgImage({ params }: Props) {
  const supabase = createAdminClient();

  const { data: proof } = await supabase
    .from("proofs")
    .select("public_id, title, tier, created_at, user_id")
    .eq("public_id", params.public_id)
    .single();

  const { data: profile } = proof
    ? await supabase
        .from("profiles")
        .select("display_name")
        .eq("id", proof.user_id)
        .single()
    : { data: null };

  const tierLabel = proof ? (TIER_LABELS[proof.tier] ?? proof.tier) : "Ink & Proof";
  const title = proof?.title ?? "Proof";
  const displayName = profile?.display_name ?? "";
  const date = proof ? formatDate(proof.created_at) : "";
  const publicId = params.public_id;

  const loraFont = fs.readFileSync(path.join(process.cwd(), "public/fonts/lora.ttf"));

  return new ImageResponse(
    (
      <div
        style={{
          width: 1200,
          height: 630,
          backgroundColor: "#FAF8F3",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "60px 80px",
          fontFamily: "Lora, Georgia, serif",
          color: "#1A1A1A",
          border: "0.5px solid #DDD6C5",
        }}
      >
        <div
          style={{
            fontSize: 14,
            fontWeight: 500,
            letterSpacing: "0.22em",
            textTransform: "uppercase",
            color: "#6B6358",
            display: "flex",
          }}
        >
          INK &amp; PROOF
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            textAlign: "center",
            gap: 20,
          }}
        >
          <div
            style={{
              fontSize: 52,
              fontWeight: 500,
              lineHeight: 1.15,
              letterSpacing: "-0.01em",
              color: "#1A1A1A",
              maxWidth: 900,
              display: "flex",
            }}
          >
            {tierLabel}
          </div>
          <div
            style={{
              fontSize: 28,
              color: "#4A453C",
              maxWidth: 800,
              display: "flex",
            }}
          >
            {title}
          </div>
          {displayName && (
            <div
              style={{
                fontSize: 20,
                fontStyle: "italic",
                color: "#6B6358",
                display: "flex",
              }}
            >
              by {displayName}
            </div>
          )}
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            fontSize: 13,
            color: "#6B6358",
            letterSpacing: "0.14em",
          }}
        >
          Proof #{publicId}{date ? ` · ${date}` : ""}
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [{ name: "Lora", data: loraFont, weight: 400, style: "normal" as const }],
    }
  );
}
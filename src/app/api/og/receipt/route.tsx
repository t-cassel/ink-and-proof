import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { TIER_LABELS, formatDate } from "@/lib/proof/format";
import fs from "fs";
import path from "path";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("id");
  if (!id) {
    return new Response("Missing id", { status: 400 });
  }

  const supabase = createAdminClient();

  const { data: proof } = await supabase
    .from("proofs")
    .select("public_id, title, tier, created_at, user_id")
    .eq("public_id", id)
    .single();

  const { data: profile } = proof
    ? await supabase
        .from("profiles")
        .select("display_name")
        .eq("id", proof.user_id)
        .single()
    : { data: null };

  const tierLabel = proof ? (TIER_LABELS[proof.tier] ?? proof.tier) : "";
  const title = proof?.title ?? "Proof Not Found";
  const displayName = profile?.display_name ?? null;
  const date = proof ? formatDate(proof.created_at) : "";

  const font = fs.readFileSync(path.join(process.cwd(), "public/fonts/lora.ttf"));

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
        }}
      >
        {/* Header */}
        <div
          style={{
            fontSize: 13,
            fontWeight: 500,
            letterSpacing: "0.22em",
            textTransform: "uppercase",
            color: "#6B6358",
            display: "flex",
          }}
        >
          INK & PROOF — VERIFIED PROVENANCE
        </div>

        {/* Center content */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            textAlign: "center",
            gap: 18,
          }}
        >
          {tierLabel ? (
            <div
              style={{
                fontSize: 48,
                fontWeight: 500,
                lineHeight: 1.15,
                letterSpacing: "-0.01em",
                color: "#1A1A1A",
                display: "flex",
              }}
            >
              {tierLabel}
            </div>
          ) : null}

          <div
            style={{
              fontSize: 30,
              color: "#4A453C",
              maxWidth: 860,
              lineHeight: 1.35,
              display: "flex",
            }}
          >
            {title}
          </div>

          {displayName ? (
            <div
              style={{
                fontSize: 22,
                fontStyle: "italic",
                color: "#6B6358",
                display: "flex",
              }}
            >
              by {displayName}
            </div>
          ) : null}

          {date ? (
            <div
              style={{
                fontSize: 14,
                letterSpacing: "0.18em",
                textTransform: "uppercase",
                color: "#8E867A",
                marginTop: 4,
                display: "flex",
              }}
            >
              {date}
            </div>
          ) : null}
        </div>

        {/* Footer */}
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            fontSize: 13,
            color: "#6B6358",
            letterSpacing: "0.14em",
          }}
        >
          inkandproof.com
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: [{ name: "Lora", data: font, weight: 400, style: "normal" as const }],
    }
  );
}

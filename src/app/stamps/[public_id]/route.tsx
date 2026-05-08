import { ImageResponse } from "next/og";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatDate } from "@/lib/proof/format";
import fs from "fs";
import path from "path";

export const runtime = "nodejs";

const STAMP_TIER_LABELS: Record<string, string> = {
  written_by_hand: "Written by Hand",
  ai_research: "AI-Assisted Research",
  ai_editing: "AI-Assisted Editing",
  human_directed: "Human-Directed",
};

interface Ctx {
  params: { public_id: string };
}

export async function GET(_req: Request, { params }: Ctx) {
  const publicId = params.public_id.replace(/\.png$/, "");

  const supabase = createAdminClient();
  const { data: proof, error } = await supabase
    .from("proofs")
    .select("tier, created_at")
    .eq("public_id", publicId)
    .single();

  if (!proof) return new Response("Not found", { status: 404 });

  const tierLabel = STAMP_TIER_LABELS[proof.tier] ?? proof.tier;
  const date = formatDate(proof.created_at);

  const loraFont = fs.readFileSync(
    path.join(process.cwd(), "public/fonts/lora.ttf")
  );

  return new ImageResponse(
    (
      <div
        style={{
          width: 480,
          height: 160,
          backgroundColor: "#FAF8F3",
          border: "1px solid #DDD6C5",
          display: "flex",
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 36px",
          fontFamily: "Lora, Georgia, serif",
          color: "#1A1A1A",
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: 11,
            letterSpacing: "0.26em",
            textTransform: "uppercase",
            color: "#8E867A",
            fontWeight: 400,
          }}
        >
          Ink & Proof
        </div>

        <div
          style={{
            display: "flex",
            width: 1,
            height: 56,
            backgroundColor: "#DDD6C5",
            flexShrink: 0,
          }}
        />

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-end",
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: 16,
              fontWeight: 400,
              color: "#1A1A1A",
            }}
          >
            {tierLabel}
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 8,
              fontSize: 11,
              color: "#6B6358",
              letterSpacing: "0.14em",
            }}
          >
            {date}
          </div>
        </div>
      </div>
    ),
    {
      width: 480,
      height: 160,
      fonts: [
        {
          name: "Lora",
          data: loraFont,
          weight: 400,
          style: "normal" as const,
        },
      ],
      headers: {
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    }
  );
}
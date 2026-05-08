import { ImageResponse } from "next/og";
import fs from "fs";
import path from "path";

export const runtime = "nodejs";

const TIERS = [
  "Written by Hand",
  "AI-Assisted Research",
  "AI-Assisted Editing",
  "Human-Directed",
];

export async function GET() {
  const loraFont = fs.readFileSync(
    path.join(process.cwd(), "public/fonts/lora.ttf")
  );

  const W = 900;
  const H = 600;

  return new ImageResponse(
    (
      <div
        style={{
          width: W,
          height: H,
          backgroundColor: "#FAF8F3",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "Lora, Georgia, serif",
          color: "#1A1A1A",
          position: "relative",
        }}
      >
        {/* Hairline outer border */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            border: "1px solid #DDD6C5",
            display: "flex",
          }}
        />

        {/* Inner inset border */}
        <div
          style={{
            position: "absolute",
            inset: 12,
            border: "1px solid #E8E3D8",
            display: "flex",
          }}
        />

        {/* Content */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 0,
          }}
        >
          {/* Eyebrow label */}
          <div
            style={{
              fontSize: 11,
              fontWeight: 400,
              letterSpacing: "0.28em",
              textTransform: "uppercase",
              color: "#9C9385",
              marginBottom: 20,
              display: "flex",
            }}
          >
            Certified Authorship
          </div>

          {/* Wordmark */}
          <div
            style={{
              fontSize: 88,
              fontWeight: 400,
              letterSpacing: "-0.015em",
              lineHeight: 1,
              color: "#1A1A1A",
              display: "flex",
            }}
          >
            Ink &amp; Proof
          </div>

          {/* Hairline rule */}
          <div
            style={{
              width: 320,
              height: 1,
              backgroundColor: "#DDD6C5",
              marginTop: 28,
              marginBottom: 28,
              display: "flex",
            }}
          />

          {/* Tagline */}
          <div
            style={{
              fontSize: 17,
              fontStyle: "italic",
              color: "#6B6358",
              letterSpacing: "0.01em",
              marginBottom: 44,
              display: "flex",
            }}
          >
            Verified provenance for the written word
          </div>

          {/* Tier badges */}
          <div
            style={{
              display: "flex",
              gap: 10,
            }}
          >
            {TIERS.map((label) => (
              <div
                key={label}
                style={{
                  border: "1px solid #C8C0B0",
                  backgroundColor: "#F0EDE4",
                  paddingTop: 7,
                  paddingBottom: 7,
                  paddingLeft: 14,
                  paddingRight: 14,
                  fontSize: 11,
                  letterSpacing: "0.14em",
                  textTransform: "uppercase",
                  color: "#4A453C",
                  display: "flex",
                  whiteSpace: "nowrap",
                }}
              >
                {label}
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
    {
      width: W,
      height: H,
      fonts: [
        {
          name: "Lora",
          data: loraFont,
          weight: 400,
          style: "normal" as const,
        },
      ],
    }
  );
}

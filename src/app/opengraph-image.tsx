import { ImageResponse } from "next/og";
import fs from "fs";
import path from "path";

export const runtime = "nodejs";
export const contentType = "image/png";
export const size = { width: 1200, height: 630 };

export default async function OGImage() {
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
        {/* Wordmark */}
        <div
          style={{
            fontSize: 13,
            fontWeight: 500,
            letterSpacing: "0.24em",
            textTransform: "uppercase",
            color: "#6B6358",
            display: "flex",
          }}
        >
          INK & PROOF
        </div>

        {/* Center content */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            textAlign: "center",
            gap: 24,
          }}
        >
          {/* Ornament */}
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ width: 72, height: 1, backgroundColor: "#B4AC9A" }} />
            <div style={{ fontSize: 14, color: "#8E867A", display: "flex" }}>◇</div>
            <div style={{ width: 72, height: 1, backgroundColor: "#B4AC9A" }} />
          </div>

          <div
            style={{
              fontSize: 72,
              fontWeight: 500,
              letterSpacing: "-0.01em",
              color: "#1A1A1A",
              lineHeight: 1.1,
              display: "flex",
            }}
          >
            Ink & Proof
          </div>

          <div
            style={{
              fontSize: 28,
              fontStyle: "italic",
              color: "#4A453C",
              maxWidth: 680,
              lineHeight: 1.55,
              display: "flex",
              textAlign: "center",
            }}
          >
            A verified human-writing record for serious writers.
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            fontSize: 14,
            color: "#6B6358",
            letterSpacing: "0.1em",
          }}
        >
          inkandproof.com
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [{ name: "Lora", data: font, weight: 500, style: "normal" as const }],
    }
  );
}

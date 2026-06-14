import { ImageResponse } from "next/og";
import fs from "fs";
import path from "path";

export const runtime = "nodejs";
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default async function AppleIcon() {
  const font = fs.readFileSync(path.join(process.cwd(), "public/fonts/lora.ttf"));

  return new ImageResponse(
    (
      <div
        style={{
          width: 180,
          height: 180,
          backgroundColor: "#FAF8F3",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 14,
          fontFamily: "Lora, Georgia, serif",
        }}
      >
        <svg width={74} height={82} viewBox="14 14 36 40">
          <path
            d="M18 18 L46 18 C46 30 40 44 32 52 C24 44 18 30 18 18 Z"
            fill="#1A1A1A"
          />
          <line
            x1="32"
            y1="51"
            x2="32"
            y2="30"
            stroke="#FAF8F3"
            strokeWidth={2.6}
            strokeLinecap="round"
          />
          <circle cx="32" cy="28" r="3.4" fill="#FAF8F3" />
        </svg>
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
          INK & PROOF
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [{ name: "Lora", data: font, weight: 500, style: "normal" as const }],
    }
  );
}

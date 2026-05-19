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
          fontFamily: "Lora, Georgia, serif",
          gap: 10,
        }}
      >
        <div
          style={{
            fontSize: 72,
            fontWeight: 500,
            color: "#1A1A1A",
            letterSpacing: "0.04em",
            lineHeight: 1,
            display: "flex",
          }}
        >
          IP
        </div>
        <div
          style={{
            fontSize: 11,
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

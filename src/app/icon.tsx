import { ImageResponse } from "next/og";
import fs from "fs";
import path from "path";

export const runtime = "nodejs";
export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default async function Icon() {
  const font = fs.readFileSync(path.join(process.cwd(), "public/fonts/lora.ttf"));

  return new ImageResponse(
    (
      <div
        style={{
          width: 32,
          height: 32,
          backgroundColor: "#FAF8F3",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "Lora, Georgia, serif",
          fontSize: 14,
          fontWeight: 500,
          color: "#1A1A1A",
          letterSpacing: "0.05em",
        }}
      >
        IP
      </div>
    ),
    {
      ...size,
      fonts: [{ name: "Lora", data: font, weight: 500, style: "normal" as const }],
    }
  );
}

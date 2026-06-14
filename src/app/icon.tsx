import { ImageResponse } from "next/og";

export const runtime = "nodejs";
export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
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
        }}
      >
        <svg width={23} height={26} viewBox="14 14 36 40">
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
      </div>
    ),
    { ...size }
  );
}

import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ink & Proof",
  description: "A verified human-writing stamp for Substack writers",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
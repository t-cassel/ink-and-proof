import type { Metadata } from "next";
import { Lora } from "next/font/google";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Footer } from "@/components/Footer";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const lora = Lora({
  subsets: ["latin"],
  variable: "--font-lora",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://inkandproof.com";

export const metadata: Metadata = {
  title: "Ink & Proof",
  description: "A verified human-writing record for serious writers.",
  metadataBase: new URL(siteUrl),
  openGraph: {
    siteName: "Ink & Proof",
    title: "Ink & Proof",
    description: "A verified human-writing record for serious writers.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Ink & Proof",
    description: "A verified human-writing record for serious writers.",
  },
  icons: {
    icon: { url: "/favicon.svg", type: "image/svg+xml" },
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={lora.variable}>
      <body>
        <TooltipProvider>{children}</TooltipProvider>
        <Footer />
        <Analytics />
      </body>
    </html>
  );
}
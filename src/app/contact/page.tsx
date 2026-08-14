import type { Metadata } from "next";
import { ContactForm } from "@/components/ContactForm";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SERIF, tk } from "@/components/site/tokens";

export const metadata: Metadata = {
  title: "Contact — Ink & Proof",
  description: "Get in touch with the Ink & Proof team.",
};

export default function ContactPage() {
  return (
    <div
      style={{
        backgroundColor: tk.bg,
        fontFamily: SERIF,
        color: tk.ink,
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <SiteHeader />

      <main style={{ flex: 1, maxWidth: 680, width: "100%", margin: "0 auto", padding: "72px 32px 104px" }}>
        <h1
          style={{
            fontFamily: SERIF,
            fontSize: 32,
            fontWeight: 500,
            letterSpacing: "-0.01em",
            color: tk.ink,
            marginTop: 0,
            marginBottom: 16,
            lineHeight: 1.25,
          }}
        >
          Contact
        </h1>

        <p
          style={{
            fontFamily: SERIF,
            fontSize: 17,
            lineHeight: 1.7,
            color: tk.muted,
            marginTop: 0,
            marginBottom: 48,
            borderBottom: `0.5px solid ${tk.hairline}`,
            paddingBottom: 40,
          }}
        >
          Questions, feedback, or something else &mdash; we read everything.
        </p>

        <ContactForm />
      </main>

      <SiteFooter />
    </div>
  );
}

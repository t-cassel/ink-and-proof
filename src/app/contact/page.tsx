import type { Metadata } from "next";
import { ContactForm } from "@/components/ContactForm";

export const metadata: Metadata = {
  title: "Contact — Ink & Proof",
  description: "Get in touch with the Ink & Proof team.",
};

const SERIF = `var(--font-lora), 'Charter', 'Iowan Old Style', Palatino, Georgia, serif`;

const tk = {
  bg: "#FAF8F3",
  ink: "#1A1A1A",
  muted: "#4A453C",
  dim: "#6B6358",
  hairline: "#DDD6C5",
};

export default function ContactPage() {
  return (
    <div
      style={{
        backgroundColor: tk.bg,
        fontFamily: SERIF,
        color: tk.ink,
        minHeight: "100vh",
        padding: "80px 32px 120px",
      }}
    >
      <div style={{ maxWidth: 680, margin: "0 auto" }}>
        <h1
          style={{
            fontFamily: SERIF,
            fontSize: 32,
            fontWeight: 400,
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
      </div>
    </div>
  );
}

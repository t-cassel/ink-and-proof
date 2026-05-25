import { Body, Container, Head, Hr, Html, Link, Preview, Text } from "@react-email/components";

interface Props {
  resetUrl: string;
}

const font = "Georgia, 'Times New Roman', serif";

const s = {
  body: { backgroundColor: "#FAF8F3", fontFamily: font, margin: 0, padding: 0 },
  wrap: { maxWidth: 560, margin: "0 auto", padding: "48px 24px 64px" },
  wordmark: { fontSize: 11, letterSpacing: "0.22em", textTransform: "uppercase" as const, color: "#6B6358", margin: "0 0 36px 0" },
  rule: { borderColor: "#DDD6C5", margin: "0 0 36px 0" },
  heading: { fontSize: 22, fontWeight: "normal" as const, lineHeight: "1.35", color: "#1A1A1A", margin: "0 0 24px 0" },
  p: { fontSize: 16, lineHeight: "1.75", color: "#1A1A1A", margin: "0 0 32px 0" },
  cta: { fontSize: 16, lineHeight: "1.75", margin: "0 0 24px 0" },
  fallbackLabel: { fontSize: 12, color: "#6B6358", margin: "0 0 4px 0" },
  fallbackUrl: { fontSize: 12, color: "#6B6358", wordBreak: "break-all" as const, margin: "0 0 32px 0" },
  disclaimer: { fontSize: 14, lineHeight: "1.65", color: "#6B6358", margin: "0 0 36px 0" },
  signoff: { fontSize: 15, lineHeight: "1.7", color: "#6B6358", margin: 0 },
};

export default function PasswordResetEmail({ resetUrl }: Props) {
  return (
    <Html lang="en">
      <Head />
      <Preview>Reset your Ink & Proof password.</Preview>
      <Body style={s.body}>
        <Container style={s.wrap}>
          <Text style={s.wordmark}>Ink &amp; Proof</Text>
          <Hr style={s.rule} />

          <Text style={s.heading}>Reset your password.</Text>
          <Text style={s.p}>
            Click the link below to choose a new password for your Ink &amp;
            Proof account. The link expires in 24 hours and can only be used
            once.
          </Text>

          <Text style={s.cta}>
            <Link href={resetUrl} style={{ color: "#1A1A1A", fontWeight: "bold" }}>
              Reset my password →
            </Link>
          </Text>

          <Text style={s.fallbackLabel}>Or copy this link:</Text>
          <Text style={s.fallbackUrl}>{resetUrl}</Text>

          <Hr style={s.rule} />

          <Text style={s.disclaimer}>
            If you didn&apos;t request a password reset, you can safely ignore
            this email. Your account is unchanged.
          </Text>

          <Text style={s.signoff}>— Ink &amp; Proof</Text>
        </Container>
      </Body>
    </Html>
  );
}

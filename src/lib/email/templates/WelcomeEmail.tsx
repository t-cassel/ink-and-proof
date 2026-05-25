import { Body, Container, Head, Hr, Html, Link, Preview, Text } from "@react-email/components";

interface Props {
  name?: string;
  siteUrl?: string;
}

const font = "Georgia, 'Times New Roman', serif";

const s = {
  body: { backgroundColor: "#FAF8F3", fontFamily: font, margin: 0, padding: 0 },
  wrap: { maxWidth: 560, margin: "0 auto", padding: "48px 24px 64px" },
  wordmark: { fontSize: 11, letterSpacing: "0.22em", textTransform: "uppercase" as const, color: "#6B6358", margin: "0 0 36px 0" },
  rule: { borderColor: "#DDD6C5", margin: "0 0 36px 0" },
  p: { fontSize: 16, lineHeight: "1.75", color: "#1A1A1A", margin: "0 0 22px 0" },
  tier: { fontSize: 15, lineHeight: "1.7", color: "#4A453C", margin: "0 0 12px 0" },
  link: { color: "#1A1A1A" },
  signoff: { fontSize: 15, lineHeight: "1.7", color: "#6B6358", margin: 0 },
};

export default function WelcomeEmail({
  name = "there",
  siteUrl = "https://inkandproof.com",
}: Props) {
  return (
    <Html lang="en">
      <Head />
      <Preview>Welcome to Ink & Proof — your account is confirmed.</Preview>
      <Body style={s.body}>
        <Container style={s.wrap}>
          <Text style={s.wordmark}>Ink &amp; Proof</Text>
          <Hr style={s.rule} />

          <Text style={s.p}>Hi {name},</Text>
          <Text style={s.p}>
            Welcome — your account is confirmed and you&apos;re ready to start
            writing.
          </Text>
          <Text style={s.p}>
            Ink &amp; Proof tracks your writing sessions and issues a
            cryptographically signed certificate when you publish. Every proof
            is publicly verifiable.
          </Text>
          <Text style={{ ...s.p, marginBottom: 14 }}>
            Two outcomes are possible when you seal a proof:
          </Text>
          <Text style={s.tier}>
            — <strong>Written by Hand.</strong> Every word typed directly in
            the editor, across one or more sessions, with natural revision
            patterns.
          </Text>
          <Text style={{ ...s.tier, marginBottom: 28 }}>
            — <strong>Human-Directed.</strong> You directed the overall piece,
            with AI contributing substantively to the writing, editing, or
            research.
          </Text>
          <Text style={s.p}>
            Once a proof exists, share the public link or embed a stamp on
            your Substack or blog.
          </Text>

          <Hr style={s.rule} />

          <Text style={{ ...s.p, marginBottom: 36 }}>
            <Link href={`${siteUrl}/how-it-works`} style={s.link}>
              Read how it works →
            </Link>
            <br />
            <Link href={`${siteUrl}/drafts`} style={s.link}>
              Start writing →
            </Link>
          </Text>

          <Hr style={s.rule} />
          <Text style={s.signoff}>— The Ink &amp; Proof Team</Text>
        </Container>
      </Body>
    </Html>
  );
}

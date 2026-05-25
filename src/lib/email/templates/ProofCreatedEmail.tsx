import { Body, Container, Head, Hr, Html, Link, Preview, Text } from "@react-email/components";

interface Props {
  title: string;
  tierLabel: string;
  tierDefinition: string;
  proofUrl: string;
}

const font = "Georgia, 'Times New Roman', serif";

const s = {
  body: { backgroundColor: "#FAF8F3", fontFamily: font, margin: 0, padding: 0 },
  wrap: { maxWidth: 560, margin: "0 auto", padding: "48px 24px 64px" },
  wordmark: { fontSize: 11, letterSpacing: "0.22em", textTransform: "uppercase" as const, color: "#6B6358", margin: "0 0 36px 0" },
  rule: { borderColor: "#DDD6C5", margin: "0 0 36px 0" },
  intro: { fontSize: 16, lineHeight: "1.75", color: "#1A1A1A", margin: "0 0 28px 0" },
  label: { fontSize: 11, letterSpacing: "0.16em", textTransform: "uppercase" as const, color: "#6B6358", margin: "0 0 6px 0" },
  title: { fontSize: 22, fontWeight: "normal" as const, lineHeight: "1.35", color: "#1A1A1A", margin: "0 0 6px 0" },
  tier: { fontSize: 17, fontStyle: "italic" as const, color: "#4A453C", margin: "0 0 28px 0" },
  definition: { fontSize: 15, lineHeight: "1.7", color: "#4A453C", fontStyle: "italic" as const, margin: "0 0 32px 0" },
  cta: { fontSize: 16, lineHeight: "1.7", color: "#1A1A1A", margin: "0 0 8px 0" },
  proofUrl: { fontSize: 13, color: "#6B6358", wordBreak: "break-all" as const, margin: "0 0 32px 0" },
  note: { fontSize: 14, lineHeight: "1.7", color: "#6B6358", margin: "0 0 36px 0" },
  signoff: { fontSize: 15, lineHeight: "1.7", color: "#6B6358", margin: 0 },
};

export default function ProofCreatedEmail({ title, tierLabel, tierDefinition, proofUrl }: Props) {
  return (
    <Html lang="en">
      <Head />
      <Preview>Your proof is ready — {title}</Preview>
      <Body style={s.body}>
        <Container style={s.wrap}>
          <Text style={s.wordmark}>Ink &amp; Proof</Text>
          <Hr style={s.rule} />

          <Text style={s.intro}>Your proof is ready.</Text>

          <Text style={s.label}>Title</Text>
          <Text style={s.title}>&ldquo;{title}&rdquo;</Text>
          <Text style={s.tier}>{tierLabel}</Text>
          <Text style={s.definition}>{tierDefinition}</Text>

          <Hr style={s.rule} />

          <Text style={s.cta}>
            <Link href={proofUrl} style={{ color: "#1A1A1A" }}>
              View your proof certificate →
            </Link>
          </Text>
          <Text style={s.proofUrl}>{proofUrl}</Text>

          <Text style={s.note}>
            Your proof page includes a stamp you can embed on Substack or any
            site that supports images or HTML.
          </Text>

          <Hr style={s.rule} />
          <Text style={s.signoff}>— Ink &amp; Proof</Text>
        </Container>
      </Body>
    </Html>
  );
}

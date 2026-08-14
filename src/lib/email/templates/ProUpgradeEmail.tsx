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
  item: { fontSize: 15, lineHeight: "1.7", color: "#4A453C", margin: "0 0 10px 0" },
  link: { color: "#1A1A1A" },
  note: { fontSize: 14, lineHeight: "1.7", color: "#6B6358", margin: "0 0 36px 0" },
  signoff: { fontSize: 15, lineHeight: "1.7", color: "#6B6358", margin: 0 },
};

export default function ProUpgradeEmail({
  name = "there",
  siteUrl = "https://inkandproof.com",
}: Props) {
  return (
    <Html lang="en">
      <Head />
      <Preview>You&apos;re on Ink &amp; Proof Pro — here&apos;s what changed.</Preview>
      <Body style={s.body}>
        <Container style={s.wrap}>
          <Text style={s.wordmark}>Ink &amp; Proof</Text>
          <Hr style={s.rule} />

          <Text style={s.p}>Hi {name},</Text>
          <Text style={s.p}>
            Thanks for subscribing — you&apos;re now on Ink &amp; Proof Pro.
          </Text>

          <Text style={{ ...s.p, marginBottom: 14 }}>What&apos;s different:</Text>
          <Text style={s.item}>— Unlimited proofs, no monthly cap.</Text>
          <Text style={s.item}>— A public author archive page at your own username.</Text>
          <Text style={{ ...s.item, marginBottom: 28 }}>
            — Priority support, if you ever need it.
          </Text>

          <Text style={s.p}>
            Manage your subscription any time from your account page.
          </Text>

          <Hr style={s.rule} />

          <Text style={{ ...s.p, marginBottom: 36 }}>
            <Link href={`${siteUrl}/account`} style={s.link}>
              Manage your subscription →
            </Link>
            <br />
            <Link href={`${siteUrl}/drafts`} style={s.link}>
              Start writing →
            </Link>
          </Text>

          <Text style={s.note}>
            Billing questions or anything else — just reply to this email.
          </Text>

          <Hr style={s.rule} />
          <Text style={s.signoff}>— The Ink &amp; Proof Team</Text>
        </Container>
      </Body>
    </Html>
  );
}

export default function ProofNotFound() {
  const fontStack = `'Lora', 'Charter', 'Iowan Old Style', Palatino, Georgia, serif`;

  return (
    <div
      style={{
        minHeight: "100vh",
        backgroundColor: "#FAF8F3",
        fontFamily: fontStack,
        color: "#1A1A1A",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "48px 24px",
      }}
    >
      <div
        style={{
          maxWidth: 560,
          width: "100%",
          border: "0.5px solid #DDD6C5",
          padding: "48px 40px",
          textAlign: "center",
        }}
      >
        <div
          style={{
            fontSize: 11,
            fontWeight: 500,
            letterSpacing: "0.22em",
            textTransform: "uppercase",
            marginBottom: 36,
            color: "#6B6358",
          }}
        >
          Ink &amp; Proof
        </div>
        <p style={{ fontSize: 17, color: "#4A453C", lineHeight: 1.65, margin: 0 }}>
          This proof could not be found.
        </p>
      </div>
    </div>
  );
}

type WordmarkProps = {
  /** Font size of the "Ink & Proof" text in px. The nib scales with it. */
  fontSize?: number;
  className?: string;
  style?: React.CSSProperties;
};

/**
 * Horizontal lockup: the nib mark + "Ink & Proof" in Lora.
 * The nib inherits the surrounding text color via `currentColor`, so it works
 * on any background and follows hover/link color transitions. The slit and
 * breather hole are real cut-outs (fill-rule evenodd), not background-colored.
 */
export function Wordmark({ fontSize = 18, className, style }: WordmarkProps) {
  const nibH = fontSize * 1.18;
  const nibW = nibH * (36 / 40);
  const gap = fontSize * 0.5;

  return (
    <span
      className={className}
      style={{ display: "inline-flex", alignItems: "center", gap, lineHeight: 1, ...style }}
    >
      <svg
        width={nibW}
        height={nibH}
        viewBox="14 14 36 40"
        aria-hidden="true"
        style={{ display: "block", flexShrink: 0 }}
      >
        <path
          fill="currentColor"
          fillRule="evenodd"
          d="M18 18 L46 18 C46 30 40 44 32 52 C24 44 18 30 18 18 Z M28.6 28 A3.4 3.4 0 1 1 35.4 28 A3.4 3.4 0 1 1 28.6 28 Z M31 31 L33 31 L33 50 L31 50 Z"
        />
      </svg>
      <span
        style={{
          fontFamily: "var(--font-lora), Georgia, serif",
          fontWeight: 500,
          fontSize,
          letterSpacing: "-0.01em",
        }}
      >
        Ink &amp; Proof
      </span>
    </span>
  );
}

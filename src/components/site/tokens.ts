/**
 * Shared design tokens for the public (marketing) pages.
 * One source of truth — pages should import from here rather than
 * redeclaring their own palettes.
 */

export const SERIF = `var(--font-lora), 'Charter', 'Iowan Old Style', Palatino, Georgia, serif`;

export const tk = {
  bg: "#FAF8F3",
  paper: "#FCFBF7",
  ink: "#1A1A1A",
  muted: "#4A453C",
  dim: "#6B6358",
  ghost: "#8E867A",
  hairline: "#DDD6C5",
  rule: "#B4AC9A",
} as const;

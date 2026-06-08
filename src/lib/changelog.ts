/**
 * CHANGELOG — single source of truth for all product updates.
 *
 * To add a new release:
 *   1. Prepend a new ChangelogEntry object to the CHANGELOG array (newest first).
 *   2. Increment the version: major for methodology change, minor for new feature, patch for fix.
 *   3. Set the date to today's ISO date (YYYY-MM-DD).
 *
 * The /changelog page reads directly from this array — no other files need to be touched.
 */

export type ChangeType = "feature" | "improvement" | "fix" | "methodology";

export interface ChangelogEntry {
  version: string;
  date: string;
  title: string;
  summary?: string;
  changes: {
    type: ChangeType;
    description: string;
  }[];
}

export const CHANGELOG: ChangelogEntry[] = [
  {
    version: "1.2.0",
    date: "2026-06-08",
    title: "Image Support & Rich Text Editing",
    summary:
      "Writers can now embed images directly in their drafts and use a highlight-and-click toolbar instead of relying on markdown shortcuts alone.",
    changes: [
      {
        type: "feature",
        description:
          "Image support: embed images directly into proofs via the editor. Images are stored in Supabase Storage and resolved at render time; paste-event tracking is bypassed so image insertions don't trigger false AI-assist flags.",
      },
      {
        type: "feature",
        description:
          "Inline formatting toolbar: highlight any text selection and a contextual toolbar appears with bold, italic, and other formatting options.",
      },
      {
        type: "improvement",
        description:
          "Tooltip added to the image insertion button explaining that images can also be dragged and dropped directly into the editor.",
      },
    ],
  },
  {
    version: "1.0.0",
    date: "2026-05-16",
    title: "Initial Launch",
    summary:
      "Ink & Proof launches with four verification tiers, cryptographically signed Proofs, and a distraction-free writing editor.",
    changes: [
      {
        type: "feature",
        description:
          "Four-tier verification system: Written by Hand, Written by Hand with AI-Assisted Research, Written by Hand with AI-Assisted Editing, and Human-Directed.",
      },
      {
        type: "feature",
        description:
          "Ed25519 cryptographic signing for every Proof, with public key published at /.well-known/ink-and-proof-public-key.json.",
      },
      {
        type: "feature",
        description:
          "Distraction-free TipTap editor with session tracking, edit density measurement, paste event recording, and autosave.",
      },
      {
        type: "feature",
        description:
          "Public receipt pages at /p/[public_id] with session sparkline, AI disclosure prose, and provenance detail.",
      },
      {
        type: "feature",
        description:
          "Embeddable stamp image at /stamps/[public_id].png for use in Substack posts.",
      },
      {
        type: "feature",
        description:
          "Stripe billing with free tier (3 lifetime proofs) and Pro plan for unlimited proofs and author archive.",
      },
    ],
  },
];

import type { JSONContent } from "@tiptap/react";

// An imported document is sent from the Chrome extension as an ordered list of
// "blocks" parsed from the Google Docs HTML export. This keeps a real DOM (the
// content script) responsible for parsing the export markup, and leaves the
// server only the job of mapping a small, explicit block vocabulary into TipTap
// JSON. Images arrive separately as bytes and are uploaded to `draft-images`;
// the route resolves each block's `imageRef` to a stored path and passes the
// map in here so image blocks become `figure` nodes.
//
// Marks (bold/italic) are intentionally NOT carried for v1: Google's HTML export
// expresses them via generated CSS classes (.c2{font-weight:700}) rather than
// <b>/<i> tags, which is brittle to resolve. Block structure + images is the
// fidelity that matters for an imported draft; the native editor never carried
// marks on imports either, so this is strictly an improvement, not a regression.

export type ImportBlockKind =
  | "paragraph"
  | "heading"
  | "blockquote"
  | "listItem"
  | "image";

export interface ImportBlock {
  kind: ImportBlockKind;
  /** paragraph | heading | blockquote | listItem */
  text?: string;
  /** heading only: 2 or 3 (editor allows H2/H3) */
  level?: number;
  /** listItem only */
  listType?: "bullet" | "ordered";
  /** image only: index into the payload's images[] array */
  imageRef?: number;
  /** image only */
  alt?: string;
}

function paragraph(text: string): JSONContent {
  return text.length > 0
    ? { type: "paragraph", content: [{ type: "text", text }] }
    : { type: "paragraph" };
}

/**
 * Map an ordered block list into a valid TipTap document. `refToPath` resolves
 * an image block's `imageRef` to its uploaded storage path; an image whose ref
 * has no path (upload failed or was skipped) is dropped rather than rendered as
 * a broken figure.
 */
export function blocksToTiptapDoc(
  blocks: ImportBlock[],
  refToPath: Map<number, string>
): JSONContent {
  const content: JSONContent[] = [];
  let i = 0;

  while (i < blocks.length) {
    const b = blocks[i];

    // Group consecutive list items of the same type into one list node.
    if (b.kind === "listItem") {
      const listType = b.listType === "ordered" ? "orderedList" : "bulletList";
      const items: JSONContent[] = [];
      while (
        i < blocks.length &&
        blocks[i].kind === "listItem" &&
        (blocks[i].listType === "ordered" ? "orderedList" : "bulletList") === listType
      ) {
        items.push({ type: "listItem", content: [paragraph(blocks[i].text ?? "")] });
        i++;
      }
      content.push({ type: listType, content: items });
      continue;
    }

    if (b.kind === "heading") {
      const level = b.level === 3 ? 3 : 2;
      const t = b.text ?? "";
      content.push(
        t.length > 0
          ? { type: "heading", attrs: { level }, content: [{ type: "text", text: t }] }
          : { type: "heading", attrs: { level } }
      );
    } else if (b.kind === "blockquote") {
      content.push({ type: "blockquote", content: [paragraph(b.text ?? "")] });
    } else if (b.kind === "image") {
      const path = b.imageRef != null ? refToPath.get(b.imageRef) : undefined;
      if (path) {
        // figure content is `inline*` (the optional caption); omit it for imports.
        content.push({ type: "figure", attrs: { path, alt: b.alt ?? "" } });
      }
      // No resolved path -> silently drop; the surrounding text is preserved.
    } else {
      content.push(paragraph(b.text ?? ""));
    }
    i++;
  }

  if (content.length === 0) content.push({ type: "paragraph" });
  return { type: "doc", content };
}

const MIME_EXT: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

/** Storage extension for a MIME type, defaulting to png for anything unknown. */
export function extForMime(mime: string): string {
  return MIME_EXT[mime?.toLowerCase()] ?? "png";
}

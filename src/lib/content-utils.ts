import type { JSONContent } from "@tiptap/react";

// Block-level node types that should contribute whitespace when joined
const BLOCK_TYPES = new Set([
  "paragraph",
  "heading",
  "blockquote",
  "listItem",
  "bulletList",
  "orderedList",
  "codeBlock",
]);

function extractTextFromNode(node: JSONContent): string {
  if (node.type === "text") return node.text ?? "";
  if (!node.content) return "";
  const sep = BLOCK_TYPES.has(node.type ?? "") ? " " : "";
  return node.content.map(extractTextFromNode).join(sep);
}

export function extractText(content: JSONContent | null | undefined): string {
  if (!content) return "";
  return extractTextFromNode(content);
}

export function countWords(content: JSONContent | null | undefined): number {
  return countWordsFromText(extractText(content));
}

export function countWordsFromText(text: string): number {
  const t = text.trim();
  return t ? t.split(/\s+/).filter(Boolean).length : 0;
}

export function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  const h = Math.floor(m / 60);
  return h === 0 ? `${m}m` : `${h}h ${m % 60}m`;
}

export function isValidTiptapDoc(value: unknown): value is JSONContent {
  return (
    typeof value === "object" &&
    value !== null &&
    (value as JSONContent).type === "doc"
  );
}

// Convert plain text (e.g. a document scraped/reconstructed from a Google Docs
// import) into a minimal valid TipTap document. Each line becomes a paragraph;
// blank lines become empty paragraphs so the original spacing is preserved.
export function textToTiptapDoc(text: string | null | undefined): JSONContent {
  const normalized = (text ?? "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const lines = normalized.split("\n");
  const content: JSONContent[] = lines.map((line) =>
    line.length > 0
      ? { type: "paragraph", content: [{ type: "text", text: line }] }
      : { type: "paragraph" }
  );
  if (content.length === 0) content.push({ type: "paragraph" });
  return { type: "doc", content };
}

"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import type { JSONContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Typography from "@tiptap/extension-typography";
import Placeholder from "@tiptap/extension-placeholder";
import CharacterCount from "@tiptap/extension-character-count";
import { useEffect, useMemo, useRef, useState } from "react";

interface EditorProps {
  initialContent?: JSONContent | null;
  /** Called when content should be persisted. Return false to signal failure (so the next tick retries). */
  onSave?: (content: JSONContent, text: string) => Promise<boolean | void>;
  /** Called on every keystroke — lets the parent keep a live content ref. */
  onContentChange?: (content: JSONContent, text: string) => void;
  /** Called on paste with the plain-text character count of the pasted content. */
  onPaste?: (pastedLength: number) => void;
  /** Paste stats for this session — rendered in the footer. */
  pasteCount?: number;
  maxPasteLength?: number;
  /** Save-status label rendered in the footer (e.g. "Saved 2:34 PM"). */
  saveLabel?: string;
  placeholder?: string;
  /** ISO timestamp of when the current session started. The displayed timer
   *  computes (Date.now() - sessionStartedAt) on every tick so it always
   *  reflects true elapsed time rather than incrementing from zero. */
  sessionStartedAt?: string;
}

export function Editor({
  initialContent,
  onSave,
  onContentChange,
  onPaste,
  pasteCount = 0,
  maxPasteLength = 0,
  saveLabel,
  placeholder = "Begin writing…",
  sessionStartedAt,
}: EditorProps) {
  // Timer: recomputed from sessionStartedAt on every tick — not a counter.
  const [sessionSeconds, setSessionSeconds] = useState(0);
  useEffect(() => {
    if (!sessionStartedAt) return;
    const startMs = new Date(sessionStartedAt).getTime();
    // Set immediately so there's no 1-second blank before the first tick.
    setSessionSeconds(Math.floor((Date.now() - startMs) / 1000));
    const id = setInterval(() => {
      setSessionSeconds(Math.floor((Date.now() - startMs) / 1000));
    }, 1000);
    return () => clearInterval(id);
  }, [sessionStartedAt]);

  const onSaveRef = useRef(onSave);
  const onContentChangeRef = useRef(onContentChange);
  const onPasteRef = useRef(onPaste);
  onSaveRef.current = onSave;
  onContentChangeRef.current = onContentChange;
  onPasteRef.current = onPaste;

  // Tracks the last JSON we autosaved so the 10-second fallback only fires on real changes.
  const lastSavedSerializedRef = useRef(
    initialContent ? JSON.stringify(initialContent) : ""
  );

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const editorRef = useRef<any>(null);

  // Always holds the latest content and text — updated on every keystroke.
  // Read by the debounce callback and the cleanup exit-save, avoiding stale closures.
  const latestContentRef = useRef<JSONContent | null>(initialContent ?? null);
  const latestTextRef = useRef<string>("");

  // Debounce handle for keystroke-triggered saves.
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const extensions = useMemo(
    () => [
      StarterKit.configure({ heading: { levels: [2, 3] } }),
      Typography,
      Placeholder.configure({ placeholder }),
      CharacterCount,
    ],
    [placeholder]
  );
  const editorPropsConfig = useMemo(
    () => ({
      attributes: { class: "outline-none min-h-[60vh]" },
      handlePaste(_view: unknown, event: Event) {
        const text = (event as ClipboardEvent).clipboardData?.getData("text/plain") ?? "";
        console.log("[Editor] paste fired, text/plain length:", text.length, "raw text:", text.slice(0, 100));
        if (text.length > 0) onPasteRef.current?.(text.length);
        return false; // let TipTap process the paste normally
      },
    }),
    // onPasteRef is a stable ref object — not a dep
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const editor = useEditor({
    extensions,
    content: initialContent ?? null,
    editorProps: editorPropsConfig,
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    onUpdate({ editor: e }) {
      const content = e.getJSON();
      const text = e.getText();

      // Keep refs current so the exit-save paths always have the latest content.
      latestContentRef.current = content;
      latestTextRef.current = text;

      onContentChangeRef.current?.(content, text);

      // Debounced save: fires 1 s after the user pauses typing.
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = setTimeout(() => {
        onSaveRef.current?.(content, text);
      }, 1_000);
    },
  });

  editorRef.current = editor;

  // 10-second fallback interval — catches cases where the debounce was
  // interrupted (e.g. focus loss) or content changed without triggering onUpdate.
  useEffect(() => {
    const id = setInterval(async () => {
      const e = editorRef.current;
      if (!e) return;
      const content = e.getJSON();
      const serialized = JSON.stringify(content);
      if (serialized === lastSavedSerializedRef.current) return;
      const ok = await onSaveRef.current?.(content, e.getText());
      if (ok !== false) lastSavedSerializedRef.current = serialized;
    }, 10_000);

    return () => {
      clearInterval(id);

      // Cancel any pending debounce so it doesn't fire after unmount.
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);

      // Exit-save for in-app navigation (component unmount). The browser
      // context is still live here, so the auth-cookie-dependent client in
      // onSave works reliably. Fire-and-forget — do not await.
      const content = latestContentRef.current;
      if (content) {
        void onSaveRef.current?.(content, latestTextRef.current);
      }
    };
  }, []);

  const wordCount = editor?.storage.characterCount.words() ?? 0;
  const formatTime = (s: number) =>
    `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <div
        className="flex-1 overflow-y-auto px-6 py-12 cursor-text"
        onClick={() => editor?.commands.focus()}
      >
        <div className="mx-auto w-full" style={{ maxWidth: 680 }}>
          <EditorContent editor={editor} className="min-h-[60vh]" />
        </div>
      </div>

      <div
        className="shrink-0 border-t border-border px-6 py-2 flex items-center justify-between"
        style={{
          fontSize: "0.75rem",
          color: "var(--muted-foreground)",
          fontFamily: "ui-monospace, monospace",
          letterSpacing: "0.02em",
        }}
      >
        <span className="flex items-center gap-2">
          <span>{wordCount} {wordCount === 1 ? "word" : "words"}</span>
          {pasteCount > 0 && (
            <span style={{ opacity: 0.5 }}>
              · {pasteCount}× paste{pasteCount !== 1 ? "s" : ""}{maxPasteLength >= 100 ? ` (${maxPasteLength} ch max)` : ""}
            </span>
          )}
        </span>
        <span className="hidden sm:inline">{saveLabel ?? "—"}</span>
        <span>{formatTime(sessionSeconds)}</span>
      </div>
    </div>
  );
}

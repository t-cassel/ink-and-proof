"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import type { JSONContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Typography from "@tiptap/extension-typography";
import Placeholder from "@tiptap/extension-placeholder";
import CharacterCount from "@tiptap/extension-character-count";
import Underline from "@tiptap/extension-underline";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { EditorContextMenu } from "./EditorContextMenu";

interface EditorProps {
  initialContent?: JSONContent | null;
  /** Called on every keystroke — lets the parent keep a live content ref and drive saves. */
  onContentChange?: (content: JSONContent, text: string) => void;
  /** Called when flushSave is invoked — parent owns the actual persistence logic. */
  onSave?: (content: JSONContent) => Promise<boolean | void>;
  /** Populated with the flushSave function so the parent can trigger an immediate save. */
  flushSaveRef?: { current: (() => Promise<void>) | null };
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
  onContentChange,
  onSave,
  flushSaveRef,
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
    setSessionSeconds(Math.floor((Date.now() - startMs) / 1000));
    const id = setInterval(() => {
      setSessionSeconds(Math.floor((Date.now() - startMs) / 1000));
    }, 1000);
    return () => clearInterval(id);
  }, [sessionStartedAt]);

  const onContentChangeRef = useRef(onContentChange);
  const onSaveRef = useRef(onSave);
  const onPasteRef = useRef(onPaste);
  onContentChangeRef.current = onContentChange;
  onSaveRef.current = onSave;
  onPasteRef.current = onPaste;

  // Always holds the latest content from onUpdate — updated synchronously,
  // no debounce. flushSave reads this so it never needs to ask TipTap for
  // the current document at save time.
  const pendingContent = useRef<JSONContent | null>(initialContent ?? null);

  const extensions = useMemo(
    () => [
      StarterKit.configure({ heading: { levels: [2, 3] } }),
      Typography,
      Placeholder.configure({ placeholder }),
      CharacterCount,
      Underline,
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
        return false;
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
      pendingContent.current = content;
      onContentChangeRef.current?.(content, e.getText());
    },
  });

  // Reads pendingContent and immediately persists — no dirty check, no debounce.
  // Used by the parent to block navigation until the write completes.
  const flushSave = useCallback(async () => {
    const content = editor?.getJSON() ?? pendingContent.current;
    if (!content) return;
    await onSaveRef.current?.(content);
  }, [editor]); // stable: reads only stable refs

  if (flushSaveRef) flushSaveRef.current = flushSave;

  const [menu, setMenu] = useState<{ open: boolean; x: number; y: number }>({
    open: false,
    x: 0,
    y: 0,
  });

  const handleContextMenu = useCallback(
    (e: React.MouseEvent) => {
      if (!editor) return;
      if (editor.state.selection.empty) return;
      e.preventDefault();
      setMenu({ open: true, x: e.clientX, y: e.clientY });
    },
    [editor]
  );

  const wordCount = editor?.storage.characterCount.words() ?? 0;
  const formatTime = (s: number) =>
    `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <div
        className="flex-1 overflow-y-auto px-6 py-12 cursor-text"
        onClick={() => editor?.commands.focus()}
        onContextMenu={handleContextMenu}
      >
        <div className="mx-auto w-full" style={{ maxWidth: 680 }}>
          <EditorContent editor={editor} className="min-h-[60vh]" />
        </div>
      </div>
      {editor && (
        <EditorContextMenu
          editor={editor}
          open={menu.open}
          x={menu.x}
          y={menu.y}
          onClose={() => setMenu((m) => ({ ...m, open: false }))}
        />
      )}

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

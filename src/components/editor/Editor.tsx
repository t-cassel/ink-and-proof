"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import type { JSONContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Typography from "@tiptap/extension-typography";
import Placeholder from "@tiptap/extension-placeholder";
import CharacterCount from "@tiptap/extension-character-count";
import { useEffect, useRef, useState } from "react";

interface EditorProps {
  initialContent?: JSONContent | null;
  /** Called every 10 s when content has changed since last save. */
  onSave?: (content: JSONContent, text: string) => void;
  /** Called on every keystroke — lets the parent keep a live content ref. */
  onContentChange?: (content: JSONContent, text: string) => void;
  /** Save-status label rendered in the footer (e.g. "Saved 2:34 PM"). */
  saveLabel?: string;
  placeholder?: string;
}

export function Editor({
  initialContent,
  onSave,
  onContentChange,
  saveLabel,
  placeholder = "Begin writing…",
}: EditorProps) {
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const onSaveRef = useRef(onSave);
  const onContentChangeRef = useRef(onContentChange);
  onSaveRef.current = onSave;
  onContentChangeRef.current = onContentChange;

  // Tracks the last JSON we autosaved so we only fire onSave on real changes
  const lastSavedSerializedRef = useRef(
    initialContent ? JSON.stringify(initialContent) : ""
  );

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] } }),
      Typography,
      Placeholder.configure({ placeholder }),
      CharacterCount,
      // UndoRedo (History) is already included in StarterKit v3 via the
      // `undoRedo` option — adding @tiptap/extension-history here would
      // register the same "undoRedo" plugin twice and throw at runtime.
    ],
    content: initialContent ?? null,
    editorProps: { attributes: { class: "outline-none" } },
    immediatelyRender: false,
    onUpdate({ editor: e }) {
      // Keep parent's live content ref fresh on every keystroke
      onContentChangeRef.current?.(e.getJSON(), e.getText());
    },
  });

  // Session timer
  useEffect(() => {
    const id = setInterval(() => setSessionSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, []);

  // Autosave every 10 s — only when content has actually changed
  useEffect(() => {
    if (!editor) return;
    const id = setInterval(() => {
      const content = editor.getJSON();
      const serialized = JSON.stringify(content);
      if (serialized === lastSavedSerializedRef.current) return;
      lastSavedSerializedRef.current = serialized;
      onSaveRef.current?.(content, editor.getText());
    }, 10_000);
    return () => clearInterval(id);
  }, [editor]);

  const wordCount = editor?.storage.characterCount.words() ?? 0;
  const formatTime = (s: number) =>
    `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <div className="flex-1 overflow-y-auto px-6 py-12">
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
        <span>
          {wordCount} {wordCount === 1 ? "word" : "words"}
        </span>
        <span className="hidden sm:inline">{saveLabel ?? "—"}</span>
        <span>{formatTime(sessionSeconds)}</span>
      </div>
    </div>
  );
}

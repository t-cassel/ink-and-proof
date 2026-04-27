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
  /** Called every 10 s when content has changed since last save. Return false to indicate failure (so the next tick retries). */
  onSave?: (content: JSONContent, text: string) => Promise<boolean | void>;
  /** Called on every keystroke — lets the parent keep a live content ref. */
  onContentChange?: (content: JSONContent, text: string) => void;
  /** Save-status label rendered in the footer (e.g. "Saved 2:34 PM"). */
  saveLabel?: string;
  placeholder?: string;
  /** ISO timestamp of when the current session started. Used to initialise the
   *  session timer so it survives page refreshes (timer resumes from the stored
   *  started_at rather than resetting to zero on every mount). */
  sessionStartedAt?: string;
}

export function Editor({
  initialContent,
  onSave,
  onContentChange,
  saveLabel,
  placeholder = "Begin writing…",
  sessionStartedAt,
}: EditorProps) {
  const [sessionSeconds, setSessionSeconds] = useState(() => {
    if (!sessionStartedAt) return 0;
    return Math.max(
      0,
      Math.floor((Date.now() - new Date(sessionStartedAt).getTime()) / 1000)
    );
  });
  const onSaveRef = useRef(onSave);
  const onContentChangeRef = useRef(onContentChange);
  onSaveRef.current = onSave;
  onContentChangeRef.current = onContentChange;

  // Tracks the last JSON we autosaved so we only fire onSave on real changes
  const lastSavedSerializedRef = useRef(
    initialContent ? JSON.stringify(initialContent) : ""
  );

  // Holds the live editor instance so the autosave interval can read it without
  // depending on the editor variable in its closure (which would cause the
  // interval to reset on every re-render from shouldRerenderOnTransaction).
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const editorRef = useRef<any>(null);

  // Stable references so TipTap's compareOptions returns true on re-renders
  // caused by the session timer. Without this, every 1-second tick calls
  // view.setProps() which interrupts ProseMirror's input processing.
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
    () => ({ attributes: { class: "outline-none min-h-[60vh]" } }),
    []
  );

  const editor = useEditor({
    extensions,
    content: initialContent ?? null,
    editorProps: editorPropsConfig,
    immediatelyRender: false,
    // Re-render on every transaction so word count stays current.
    shouldRerenderOnTransaction: true,
    onUpdate({ editor: e }) {
      // Keep parent's live content ref fresh on every keystroke
      onContentChangeRef.current?.(e.getJSON(), e.getText());
    },
  });

  // Keep editorRef current on every render so the autosave interval always
  // reads from the live instance regardless of re-renders.
  editorRef.current = editor;

  // Session timer
  useEffect(() => {
    const id = setInterval(() => setSessionSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, []);

  // Autosave every 10 s — only when content has actually changed.
  // The ref is updated AFTER a successful save so that a failed save is
  // retried on the next tick (not silently dropped).
  // Empty dep array: the interval is created once at mount and reads from
  // editorRef so it is never reset by re-renders (shouldRerenderOnTransaction
  // fires on every keystroke and would otherwise reset the countdown).
  useEffect(() => {
    const id = setInterval(async () => {
      const e = editorRef.current;
      if (!e) return;
      const content = e.getJSON();
      const serialized = JSON.stringify(content);
      console.log("[Editor autosave tick] changed:", serialized !== lastSavedSerializedRef.current, "| content:", content);
      if (serialized === lastSavedSerializedRef.current) return;
      const ok = await onSaveRef.current?.(content, e.getText());
      console.log("[Editor autosave] onSave returned:", ok);
      if (ok !== false) lastSavedSerializedRef.current = serialized;
    }, 10_000);
    return () => clearInterval(id);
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
        <span>
          {wordCount} {wordCount === 1 ? "word" : "words"}
        </span>
        <span className="hidden sm:inline">{saveLabel ?? "—"}</span>
        <span>{formatTime(sessionSeconds)}</span>
      </div>
    </div>
  );
}

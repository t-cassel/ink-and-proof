"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import type { JSONContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Typography from "@tiptap/extension-typography";
import Placeholder from "@tiptap/extension-placeholder";
import CharacterCount from "@tiptap/extension-character-count";
import Underline from "@tiptap/extension-underline";
import Link from "@tiptap/extension-link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { EditorContextMenu } from "./EditorContextMenu";
import { Figure } from "./FigureExtension";
import { LinkPopover } from "./LinkPopover";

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
  /**
   * Validates, uploads a file to storage, and returns { path } or { error }.
   * MUST NOT call onPaste — image uploads are not paste events and
   * must never increment the paste counter or write paste_events rows.
   */
  onImageUpload?: (file: File) => Promise<{ path: string } | { error: string }>;
  /** Resolves a stored path to a signed URL for display. */
  onResolveImageSrc?: (path: string) => Promise<string | null>;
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
  onImageUpload,
  onResolveImageSrc,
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
  const onImageUploadRef = useRef(onImageUpload);
  const onResolveImageSrcRef = useRef(onResolveImageSrc);
  onContentChangeRef.current = onContentChange;
  onSaveRef.current = onSave;
  onPasteRef.current = onPaste;
  onImageUploadRef.current = onImageUpload;
  onResolveImageSrcRef.current = onResolveImageSrc;

  // Always holds the latest content from onUpdate — updated synchronously,
  // no debounce. flushSave reads this so it never needs to ask TipTap for
  // the current document at save time.
  const pendingContent = useRef<JSONContent | null>(initialContent ?? null);

  // Stable ref to the current editor instance — lets handleImageInsert (defined
  // after useEditor) be called from the memoized editorPropsConfig without
  // adding editor to its deps and re-instantiating on every render.
  const handleImageInsertRef = useRef<((file: File) => Promise<void>) | null>(null);
  // Stable ref to the openLinkPopover function — lets handleKeyDown in the
  // memoized editorPropsConfig call the latest version without re-creating props.
  const openLinkPopoverRef = useRef<(() => void) | null>(null);

  // ── Voice-to-text / dictation detection ───────────────────────────────
  //
  // A real keyboard paste (Cmd+V on Mac, Ctrl+V on Win/Linux) always arrives
  // with metaKey or ctrlKey set to true on the underlying event.
  //
  // macOS Dictation, iOS/Android voice input, and Windows Speech Recognition
  // all inject text through the paste pathway but as synthetic events with NO
  // keyboard modifier — metaKey and ctrlKey are both false.
  //
  // Right-click > Paste (context menu) also arrives without modifiers, so we
  // track a short window after contextmenu fires to allow those through too.
  //
  // Note: TypeScript's DOM ClipboardEvent type omits metaKey/ctrlKey even
  // though they exist at runtime (inherited from UIEvent). We read them via
  // a cast to the broader UIEvent interface which does include them.
  const lastContextMenuTimeRef = useRef<number>(0);
  const CONTEXT_MENU_PASTE_WINDOW_MS = 3000; // generous: 3 s to right-click then select Paste
  const lastHandledPasteTimestamp = useRef<number>(0);

  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [linkPopover, setLinkPopover] = useState<{
    open: boolean;
    initialUrl: string;
    anchorRect: DOMRect | null;
  } | null>(null);

  const extensions = useMemo(
    () => [
      StarterKit.configure({ heading: { levels: [2, 3] } }),
      Typography,
      Placeholder.configure({ placeholder }),
      CharacterCount,
      Underline,
      Link.configure({
        openOnClick: false,
        autolink: true,
        linkOnPaste: false,
        HTMLAttributes: { target: '_blank', rel: 'noopener noreferrer' },
      }),
      Figure,
    ],
    [placeholder]
  );

  const editorPropsConfig = useMemo(
    () => ({
      attributes: { class: "outline-none min-h-[60vh]" },
      handleDOMEvents: {
        // Record when the context menu was opened so that a subsequent
        // right-click > Paste can be recognised as a deliberate user action.
        // Parameters intentionally omitted — handler only needs the side-effect.
        contextmenu: () => {
          lastContextMenuTimeRef.current = Date.now();
          return false; // do not prevent default
        },
      },
      handlePaste(_view: unknown, event: Event) {
        const clipEvent = event as ClipboardEvent;

        // If the clipboard contains image files, intercept them entirely.
        // DO NOT call onPaste — image insertions are not paste events and
        // must never increment the paste counter or write paste_events rows.
        const items = clipEvent.clipboardData?.items;
        if (items) {
          const imageFiles = Array.from(items)
            .filter((item) => item.kind === "file" && item.type.startsWith("image/"))
            .map((item) => item.getAsFile())
            .filter((f): f is File => f !== null);
          if (imageFiles.length > 0) {
            event.preventDefault();
            for (const file of imageFiles) {
              void handleImageInsertRef.current?.(file);
            }
            return true;
          }
        }

        // Classify paste source:
        //
        // Keyboard paste (Cmd+V / Ctrl+V): metaKey or ctrlKey is true → count it.
        // Right-click > Paste: no modifiers, but contextmenu fired recently → count it.
        // Dictation / voice-to-text / OS assistive paste: no modifiers, no recent
        //   contextmenu → skip counting. Let TipTap handle the insertion normally.
        //
        // TypeScript's ClipboardEvent type omits metaKey/ctrlKey; cast through
        // KeyboardEvent (which shares the same modifier properties at runtime).
        const e = event as unknown as KeyboardEvent;
        const hasKeyboardModifier = e.metaKey || e.ctrlKey;
        const isRecentContextMenuPaste =
          Date.now() - lastContextMenuTimeRef.current < CONTEXT_MENU_PASTE_WINDOW_MS;

        const isDeliberatePaste = hasKeyboardModifier || isRecentContextMenuPaste;

        if (!isDeliberatePaste) return false; // speech/dictation — insert but don't count

        const text = clipEvent.clipboardData?.getData("text/plain") ?? "";
        // Floor: pastes under 20 chars (≈3–4 words) can't meaningfully affect
        // behavioral tier thresholds and are likely accidental or trivial.
        if (text.length < 20) return false;

        lastHandledPasteTimestamp.current = Date.now();
        onPasteRef.current?.(text.length);
        return false;
      },
      handleDrop(_view: unknown, event: Event) {
        const dragEvent = event as DragEvent;
        const files = dragEvent.dataTransfer?.files;
        if (!files || files.length === 0) return false;
        const imageFiles = Array.from(files).filter((f) =>
          f.type.startsWith("image/")
        );
        if (imageFiles.length === 0) return false;
        event.preventDefault();
        for (const file of imageFiles) {
          void handleImageInsertRef.current?.(file);
        }
        return true;
      },
      handleKeyDown(_view: unknown, event: Event) {
        const e = event as KeyboardEvent;
        if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key === 'k') {
          e.preventDefault();
          openLinkPopoverRef.current?.();
          return true;
        }
        return false;
      },
    }),
    // lastContextMenuTimeRef and openLinkPopoverRef are stable refs — not deps.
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

  // Wire the image resolver into figure.storage so NodeViews can call it.
  // Runs once when editor is created. onResolveImageSrcRef is always current
  // so this effect does NOT need to re-run when the prop changes — keeping
  // it out of the extensions useMemo deps is what prevents cursor-jump
  // re-instantiation on every render.
  useEffect(() => {
    if (!editor || !editor.storage.figure) return;
    editor.storage.figure.resolveSrc = (path: string) =>
      onResolveImageSrcRef.current?.(path) ?? Promise.resolve(null);
  }, [editor]);

  // Native DOM paste listener — catches context-menu pastes (right-click → Paste)
  // that bypass TipTap's handlePaste. Deduplicates against handlePaste via a
  // 50ms timestamp window so a single paste is never counted twice.
  useEffect(() => {
    if (!editor) return;
    const dom = editor.view.dom;
    const onNativePaste = (event: Event) => {
      const clipEvent = event as ClipboardEvent;
      const items = clipEvent.clipboardData?.items;
      if (items) {
        const hasImage = Array.from(items).some(
          (item) => item.kind === 'file' && item.type.startsWith('image/')
        );
        if (hasImage) return;
      }
      const text = clipEvent.clipboardData?.getData('text/plain') ?? '';
      if (text.length < 20) return;
      if (Date.now() - lastHandledPasteTimestamp.current <= 50) return;
      onPasteRef.current?.(text.length);
    };
    dom.addEventListener('paste', onNativePaste);
    return () => dom.removeEventListener('paste', onNativePaste);
  }, [editor]);

  // Validate → upload → insert figure. Uses onImageUploadRef and the current
  // editor so it never captures stale closures.
  const handleImageInsert = useCallback(
    async (file: File) => {
      setUploadStatus("Uploading image…");
      const result = await onImageUploadRef.current?.(file);
      if (!result) {
        setUploadStatus(null);
        return;
      }
      if ("error" in result) {
        setUploadStatus(result.error);
        setTimeout(() => setUploadStatus(null), 4000);
        return;
      }
      editor?.commands.setFigure({ path: result.path });
      setUploadStatus(null);
    },
    [editor]
  );
  // Keep the ref current so the memoized editorPropsConfig always calls the
  // latest version (which holds the current editor instance).
  handleImageInsertRef.current = handleImageInsert;

  const openLinkPopover = useCallback(() => {
    if (!editor) return;
    const initialUrl = editor.getAttributes('link').href ?? '';
    const range = window.getSelection()?.rangeCount ? window.getSelection()!.getRangeAt(0) : null;
    const anchorRect = range ? range.getBoundingClientRect() : null;
    setLinkPopover({ open: true, initialUrl, anchorRect });
  }, [editor]);
  openLinkPopoverRef.current = openLinkPopover;

  const handleLinkConfirm = useCallback((url: string) => {
    if (!editor) return;
    editor.chain().focus().setLink({ href: url }).run();
    setLinkPopover(null);
  }, [editor]);

  const handleLinkCancel = useCallback(() => {
    editor?.commands.focus();
    setLinkPopover(null);
  }, [editor]);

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
          {wordCount === 0 && (
            <div
              className="pointer-events-none select-none text-center"
              style={{
                marginTop: "1rem",
                fontFamily: "var(--font-lora), Georgia, serif",
                fontSize: "0.875rem",
                fontStyle: "italic",
                color: "var(--muted-foreground)",
                opacity: 0.4,
              }}
            >
              Drag in an image, or paste one. A caption can go just beneath it.
            </div>
          )}
        </div>
      </div>
      {editor && (
        <EditorContextMenu
          editor={editor}
          open={menu.open}
          x={menu.x}
          y={menu.y}
          onClose={() => setMenu((m) => ({ ...m, open: false }))}
          onLinkEdit={openLinkPopover}
        />
      )}
      <LinkPopover
        open={linkPopover?.open ?? false}
        initialUrl={linkPopover?.initialUrl ?? ''}
        anchorRect={linkPopover?.anchorRect ?? null}
        onConfirm={handleLinkConfirm}
        onCancel={handleLinkCancel}
      />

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
          {uploadStatus ? (
            <span style={{ opacity: 0.5 }}>· {uploadStatus}</span>
          ) : onImageUpload ? (
            <>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                style={{
                  opacity: 0.35,
                  cursor: "pointer",
                  background: "none",
                  border: "none",
                  padding: 0,
                  fontFamily: "inherit",
                  fontSize: "inherit",
                  letterSpacing: "inherit",
                  color: "inherit",
                }}
                className="hover:opacity-60 transition-opacity"
                aria-label="Insert image"
                title="Click to insert an image, or drag and drop one anywhere in the editor"
              >
                ＋ image
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleImageInsert(file);
                  e.target.value = "";
                }}
              />
            </>
          ) : null}
        </span>
        <span className="hidden sm:inline">{saveLabel ?? "—"}</span>
        <span>{formatTime(sessionSeconds)}</span>
      </div>
    </div>
  );
}

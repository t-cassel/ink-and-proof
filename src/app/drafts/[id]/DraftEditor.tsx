"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { diffChars } from "diff";
import type { JSONContent } from "@tiptap/react";
import { Editor } from "@/components/editor/Editor";
import { EditorErrorBoundary } from "@/components/editor/EditorErrorBoundary";
import { countWordsFromText } from "@/lib/content-utils";
import { createClient } from "@/lib/supabase/client";

interface DraftEditorProps {
  draftId: string;
  draftTitle: string;
  initialContent: JSONContent | null;
  sessionId: string | null;
  sessionStartedAt: string;
}

export function DraftEditor({
  draftId,
  draftTitle,
  initialContent,
  sessionId,
  sessionStartedAt,
}: DraftEditorProps) {
  const supabase = createClient();
  const [saveLabel, setSaveLabel] = useState<string>("—");

  // ── Live state kept in refs so event handlers never go stale ──────────
  const sessionIdRef = useRef(sessionId);
  const sessionStartMs = useRef(new Date(sessionStartedAt).getTime());
  const sessionClosedRef = useRef(false);

  // Content tracking — updated by onContentChange (every keystroke)
  const currentContentRef = useRef<JSONContent | null>(initialContent);
  const currentTextRef = useRef<string>("");

  // Diff / session stats
  const prevTextRef = useRef<string>(""); // last text we ran diffChars against
  const editsAddedRef = useRef(0);
  const editsRemovedRef = useRef(0);
  const wordCountRef = useRef(0);

  // Snapshot timing
  const lastSnapshotAtRef = useRef(Date.now());

  // ── Supabase helpers ───────────────────────────────────────────────────

  const saveDraftContent = useCallback(
    async (content: JSONContent) => {
      const { error } = await supabase
        .from("drafts")
        .update({ content, updated_at: new Date().toISOString() })
        .eq("id", draftId);
      return !error;
    },
    [supabase, draftId]
  );

  const appendSnapshot = useCallback(
    async (content: JSONContent) => {
      if (!sessionIdRef.current) return;
      const { data: row } = await supabase
        .from("sessions")
        .select("snapshots")
        .eq("id", sessionIdRef.current)
        .single();
      const existing: unknown[] = Array.isArray(row?.snapshots) ? row.snapshots : [];
      await supabase
        .from("sessions")
        .update({
          snapshots: [...existing, { ts: new Date().toISOString(), content }],
        })
        .eq("id", sessionIdRef.current);
    },
    [supabase]
  );

  // ── Close-session helpers ──────────────────────────────────────────────

  const buildClosePayload = useCallback(
    (content: JSONContent | null) => {
      const now = Date.now();
      return {
        sessionId: sessionIdRef.current,
        draftId,
        endedAt: new Date(now).toISOString(),
        durationSeconds: Math.max(
          0,
          Math.round((now - sessionStartMs.current) / 1000)
        ),
        wordCountEnd: wordCountRef.current,
        editsAdded: editsAddedRef.current,
        editsRemoved: editsRemovedRef.current,
        content, // included so the API can flush the last unsaved edit
      };
    },
    [draftId]
  );

  /** For client-side navigation: React's unmount still has a live browser context. */
  const closeSessionAsync = useCallback(async () => {
    if (!sessionIdRef.current || sessionClosedRef.current) return;
    sessionClosedRef.current = true;

    const content = currentContentRef.current;

    await Promise.all([
      // Flush any content not yet autosaved
      content ? saveDraftContent(content) : Promise.resolve(),
      supabase
        .from("sessions")
        .update({
          ended_at: new Date().toISOString(),
          duration_seconds: Math.max(
            0,
            Math.round((Date.now() - sessionStartMs.current) / 1000)
          ),
          word_count_end: wordCountRef.current,
          edits_added: editsAddedRef.current,
          edits_removed: editsRemovedRef.current,
        })
        .eq("id", sessionIdRef.current),
    ]);
  }, [supabase, saveDraftContent]);

  /**
   * For hard unload (tab close, F5, external navigate): fetch with keepalive so
   * the browser keeps the request alive after the page is gone.
   * The API route handles both draft content flush and session close atomically.
   */
  const closeSessionBeacon = useCallback(() => {
    if (!sessionIdRef.current || sessionClosedRef.current) return;
    sessionClosedRef.current = true;

    fetch("/api/sessions/close", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildClosePayload(currentContentRef.current)),
      keepalive: true,
    }).catch(() => {});
  }, [buildClosePayload]);

  // Close on client-side navigation (component unmount)
  useEffect(() => {
    return () => {
      closeSessionAsync();
    };
  }, [closeSessionAsync]);

  // Close on actual page unload (tab close, F5, browser close)
  useEffect(() => {
    window.addEventListener("beforeunload", closeSessionBeacon);
    return () => window.removeEventListener("beforeunload", closeSessionBeacon);
  }, [closeSessionBeacon]);

  // ── Editor callbacks ───────────────────────────────────────────────────

  /** Fired on every keystroke — just updates refs, no heavy work. */
  const handleContentChange = useCallback(
    (content: JSONContent, text: string) => {
      currentContentRef.current = content;
      currentTextRef.current = text;
      wordCountRef.current = countWordsFromText(text);
    },
    []
  );

  /** Fired every 10 s when the editor detects a change. */
  const handleSave = useCallback(
    async (content: JSONContent, text: string) => {
      // Accumulate character-level diffs since the last autosave
      const changes = diffChars(prevTextRef.current, text);
      let added = 0,
        removed = 0;
      for (const c of changes) {
        if (c.added && c.count) added += c.count;
        if (c.removed && c.count) removed += c.count;
      }
      editsAddedRef.current += added;
      editsRemovedRef.current += removed;
      prevTextRef.current = text;

      // Persist draft content
      const ok = await saveDraftContent(content);
      setSaveLabel(
        ok
          ? `Saved ${new Date().toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}`
          : "Save failed"
      );

      // Snapshot every 5 min
      const now = Date.now();
      if (now - lastSnapshotAtRef.current >= 5 * 60 * 1000) {
        lastSnapshotAtRef.current = now;
        appendSnapshot(content);
      }
    },
    [saveDraftContent, appendSnapshot]
  );

  return (
    <div className="h-screen flex flex-col bg-background">
      <header className="shrink-0 flex items-center justify-between px-6 py-3 border-b border-border">
        <Link
          href="/drafts"
          className="text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          ← Drafts
        </Link>
        <span
          className="text-sm text-muted-foreground"
          style={{ fontFamily: "var(--font-lora), Georgia, serif" }}
        >
          {draftTitle}
        </span>
        {/* Spacer to keep title centered */}
        <div className="w-16" />
      </header>

      <EditorErrorBoundary>
        <Editor
          initialContent={initialContent}
          onSave={handleSave}
          onContentChange={handleContentChange}
          saveLabel={saveLabel}
        />
      </EditorErrorBoundary>
    </div>
  );
}

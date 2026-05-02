"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { diffChars } from "diff";
import type { JSONContent } from "@tiptap/react";
import { Editor } from "@/components/editor/Editor";
import { EditorErrorBoundary } from "@/components/editor/EditorErrorBoundary";
import { countWordsFromText } from "@/lib/content-utils";
import { createClient } from "@/lib/supabase/client";
import { PublishDialog } from "@/components/editor/PublishDialog";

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
  const supabase = useMemo(() => createClient(), []);
  const [saveLabel, setSaveLabel] = useState<string>("—");
  const [title, setTitle] = useState(draftTitle);
  const [pasteCount, setPasteCount] = useState(0);
  const [maxPasteLength, setMaxPasteLength] = useState(0);
  // Tracks the live session start time so the Editor timer resets after resumeSession.
  const [currentSessionStartedAt, setCurrentSessionStartedAt] = useState(sessionStartedAt);

  // ── Refs — all mutable state that exit handlers need to read ──────────
  const titleSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // These never change after mount; stored as refs so they're always
  // accessible inside beforeunload and useEffect cleanups without stale closures.
  const draftIdRef = useRef(draftId);
  const sessionIdRef = useRef(sessionId);
  const sessionStartedAtRef = useRef(sessionStartedAt);
  const userIdRef = useRef<string | null>(null);

  // Latest editor content and text — updated on every keystroke.
  const currentContentRef = useRef<JSONContent | null>(initialContent);
  const currentTextRef = useRef<string>("");

  // isDirty: true whenever content has changed since the last successful save.
  // Reset after each autosave tick or exit-save.
  const isDirtyRef = useRef(false);

  // Character-level diff stats accumulated between autosave ticks.
  const prevTextRef = useRef<string>("");
  const editsAddedRef = useRef(0);
  const editsRemovedRef = useRef(0);
  const wordCountRef = useRef(0);

  // Snapshot timing.
  const lastSnapshotAtRef = useRef(Date.now());

  // ── Auth sanity-check ─────────────────────────────────────────────────
  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user }, error }) => {
      if (error || !user) {
        console.error("[DraftEditor] not authenticated:", error);
      } else {
        userIdRef.current = user.id;
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Load historical paste stats on mount ──────────────────────────────
  useEffect(() => {
    supabase
      .from("paste_events")
      .select("pasted_length")
      .eq("draft_id", draftId)
      .then(({ data }) => {
        if (!data || data.length === 0) return;
        setPasteCount(data.length);
        setMaxPasteLength(Math.max(...data.map((r) => r.pasted_length)));
      });
    // draftId and supabase are both stable after mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Content helpers ────────────────────────────────────────────────────

  const saveDraftContent = useCallback(
    async (content: JSONContent): Promise<boolean> => {
      const { error } = await supabase
        .from("drafts")
        .update({ content, updated_at: new Date().toISOString() })
        .eq("id", draftId);
      if (error) console.error("[saveDraftContent]", error);
      return !error;
    },
    [supabase, draftId]
  );

  const appendSnapshot = useCallback(
    async (content: JSONContent) => {
      const sId = sessionIdRef.current;
      if (!sId) return;
      const { data: row } = await supabase
        .from("sessions")
        .select("snapshots")
        .eq("id", sId)
        .single();
      const existing: unknown[] = Array.isArray(row?.snapshots) ? row.snapshots : [];
      await supabase
        .from("sessions")
        .update({ snapshots: [...existing, { ts: new Date().toISOString(), content }] })
        .eq("id", sId);
    },
    [supabase]
  );

  // ── Layer 2 — visibilitychange (tab close, cmd+W, tab switch, browser minimize) ──
  //
  // visibilitychange fires when the document becomes hidden, which covers tab
  // close, window close, and switching away — earlier and more reliably than
  // beforeunload in modern browsers. sendBeacon queues the request so it
  // survives page unload. fetch() would be cancelled.
  //
  // Route: /api/save-draft uses the service-role Supabase client so the write
  // succeeds regardless of auth-cookie state at unload time. Session stats are
  // bundled into the same beacon so they're written even on hard browser close.
  //
  // Blob with explicit Content-Type is required — a plain string omits the
  // header and the route cannot parse the body.
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState !== "hidden") return;
      const content = currentContentRef.current;
      if (!content) return;
      const sId = sessionIdRef.current;
      const startedAt = sessionStartedAtRef.current;
      const now = new Date().toISOString();
      const durationSeconds = Math.max(
        0,
        Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000)
      );
      const wordCountEnd = wordCountRef.current;
      const editsAdded = editsAddedRef.current;
      const editsRemoved = editsRemovedRef.current;
      console.log(
        "[session close – beacon] sessionId:", sId,
        "wordCountEnd:", wordCountEnd,
        "editsAdded:", editsAdded,
        "editsRemoved:", editsRemoved,
        "duration:", durationSeconds
      );
      navigator.sendBeacon(
        "/api/save-draft",
        new Blob(
          [JSON.stringify({
            draftId: draftIdRef.current,
            content,
            sessionId: sId,
            endedAt: now,
            durationSeconds,
            wordCountEnd,
            editsAdded,
            editsRemoved,
          })],
          { type: "application/json" }
        )
      );
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, []); // no deps — reads from refs which are always current

  // ── Layer 3 — in-app navigation (component unmount) ───────────────────
  //
  // Direct Supabase calls work here because the browser context is still live
  // (cookies valid for same-origin). All values are read from refs so there
  // are no stale-closure bugs. .then(() => {}) makes the thenables fire as
  // promises that outlive the component without needing to await them.
  useEffect(() => {
    return () => {
      const content = currentContentRef.current;
      const sId = sessionIdRef.current;
      const startedAt = sessionStartedAtRef.current;
      const dirty = isDirtyRef.current;
      const now = new Date().toISOString();

      if (dirty && content) {
        supabase
          .from("drafts")
          .update({ content, updated_at: now })
          .eq("id", draftIdRef.current)
          .then(() => {});
      }

      if (sId) {
        const durationSeconds = Math.max(
          0,
          Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000)
        );
        const wordCountEnd = wordCountRef.current;
        const editsAdded = editsAddedRef.current;
        const editsRemoved = editsRemovedRef.current;
        console.log(
          "[session close – unmount] sessionId:", sId,
          "wordCountEnd:", wordCountEnd,
          "editsAdded:", editsAdded,
          "editsRemoved:", editsRemoved,
          "duration:", durationSeconds
        );
        supabase
          .from("sessions")
          .update({
            ended_at: now,
            duration_seconds: durationSeconds,
            word_count_end: wordCountEnd,
            edits_added: editsAdded,
            edits_removed: editsRemoved,
          })
          .eq("id", sId)
          .then(() => {});
      }
    };
    // supabase is stable (memoised once). Everything else is read from refs.
  }, [supabase]);

  // ── Session flush / resume (used by PublishDialog) ────────────────────

  // Closes the current open session so its stats are visible to tier computation.
  // Called inline when the user opens the finalize dialog.
  const flushSession = useCallback(async (): Promise<void> => {
    const sId = sessionIdRef.current;
    if (!sId) return;
    const now = new Date().toISOString();
    const durationSeconds = Math.max(
      0,
      Math.floor((Date.now() - new Date(sessionStartedAtRef.current).getTime()) / 1000)
    );
    const { error } = await supabase
      .from("sessions")
      .update({
        ended_at: now,
        duration_seconds: durationSeconds,
        word_count_end: wordCountRef.current,
        edits_added: editsAddedRef.current,
        edits_removed: editsRemovedRef.current,
      })
      .eq("id", sId);
    if (error) {
      console.error("[flushSession]", error);
    } else {
      // Null out ref so exit handlers don't double-close.
      sessionIdRef.current = null;
    }
  }, [supabase]);

  // Opens a fresh session row after the user cancels out of the finalize dialog.
  const resumeSession = useCallback(async (): Promise<void> => {
    const uid = userIdRef.current;
    if (!uid) return;
    const now = new Date().toISOString();
    const { data, error } = await supabase
      .from("sessions")
      .insert({
        draft_id: draftId,
        user_id: uid,
        started_at: now,
        word_count_start: wordCountRef.current,
      })
      .select("id")
      .single();
    if (error) {
      console.error("[resumeSession]", error);
      return;
    }
    sessionIdRef.current = data?.id ?? null;
    sessionStartedAtRef.current = now;
    // Reset per-session counters for the new session.
    editsAddedRef.current = 0;
    editsRemovedRef.current = 0;
    prevTextRef.current = currentTextRef.current;
    setCurrentSessionStartedAt(now);
  }, [supabase, draftId]);

  // ── Editor callbacks ───────────────────────────────────────────────────

  const handleContentChange = useCallback(
    (content: JSONContent, text: string) => {
      currentContentRef.current = content;
      currentTextRef.current = text;
      wordCountRef.current = countWordsFromText(text);
      isDirtyRef.current = true;
    },
    []
  );

  const saveTitle = useCallback(
    async (newTitle: string) => {
      const trimmed = newTitle.trim() || "Untitled";
      if (trimmed !== newTitle) setTitle(trimmed);
      const { error } = await supabase
        .from("drafts")
        .update({ title: trimmed })
        .eq("id", draftId);
      if (error) console.error("[saveTitle]", error);
    },
    [supabase, draftId]
  );

  const handlePaste = useCallback(
    (pastedLength: number) => {
      const uid = userIdRef.current;
      const sId = sessionIdRef.current;
      console.log("[DraftEditor] handlePaste called — draftId:", draftIdRef.current, "sessionId:", sId, "userId:", uid, "pastedLength:", pastedLength);
      if (!uid || pastedLength === 0) {
        console.log("[DraftEditor] paste skipped — uid:", uid, "pastedLength:", pastedLength);
        return;
      }
      setPasteCount((n) => n + 1);
      setMaxPasteLength((prev) => Math.max(prev, pastedLength));
      // Fire-and-forget — a dropped paste event is not worth blocking the editor.
      void supabase.from("paste_events").insert({
        draft_id: draftIdRef.current,
        session_id: sId ?? null,
        user_id: uid,
        pasted_length: pastedLength,
      }).then(({ error }) => {
        if (error) console.error("[DraftEditor] paste_events insert error:", error);
        else console.log("[DraftEditor] paste_events insert OK");
      });
    },
    [supabase]
  );

  /** Called by the 10-second autosave interval in Editor. */
  const handleSave = useCallback(
    async (content: JSONContent, text: string): Promise<boolean> => {
      const changes = diffChars(prevTextRef.current, text);
      let added = 0, removed = 0;
      for (const c of changes) {
        if (c.added && c.count) added += c.count;
        if (c.removed && c.count) removed += c.count;
      }
      editsAddedRef.current += added;
      editsRemovedRef.current += removed;
      prevTextRef.current = text;

      const ok = await saveDraftContent(content);
      if (ok) isDirtyRef.current = false;

      setSaveLabel(
        ok
          ? `Saved ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
          : "Save failed"
      );

      const now = Date.now();
      if (now - lastSnapshotAtRef.current >= 5 * 60 * 1000) {
        lastSnapshotAtRef.current = now;
        appendSnapshot(content);
      }

      return ok;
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
        <input
          type="text"
          value={title}
          onChange={(e) => {
            const val = e.target.value;
            setTitle(val);
            if (titleSaveTimerRef.current) clearTimeout(titleSaveTimerRef.current);
            titleSaveTimerRef.current = setTimeout(() => saveTitle(val), 800);
          }}
          onBlur={(e) => {
            if (titleSaveTimerRef.current) clearTimeout(titleSaveTimerRef.current);
            saveTitle(e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
          className="text-sm text-muted-foreground bg-transparent border-none outline-none text-center w-48 hover:text-foreground focus:text-foreground transition-colors truncate"
          style={{ fontFamily: "var(--font-lora), Georgia, serif" }}
        />
        <div className="flex items-center justify-end w-auto">
          <PublishDialog
            draftId={draftId}
            onFlushSession={flushSession}
            onResumeSession={resumeSession}
          />
        </div>
      </header>

      <EditorErrorBoundary>
        <Editor
          initialContent={initialContent}
          onSave={handleSave}
          onContentChange={handleContentChange}
          onPaste={handlePaste}
          saveLabel={saveLabel}
          sessionStartedAt={currentSessionStartedAt}
          pasteCount={pasteCount}
          maxPasteLength={maxPasteLength}
        />
      </EditorErrorBoundary>
    </div>
  );
}

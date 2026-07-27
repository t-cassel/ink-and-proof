"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { Button } from "@/components/ui/button";
import { computeTier, type TierResult, type FailReason } from "@/lib/proof/computeTier";
import { resolveTier } from "@/lib/proof/resolveTier";
import { TIER_LABELS } from "@/lib/proof/format";
import { createClient } from "@/lib/supabase/client";
import { countWords, isValidTiptapDoc } from "@/lib/content-utils";
import type { JSONContent } from "@tiptap/react";

interface AiDisclosure {
  research: boolean;
  factcheck: boolean;
  editing: boolean;
  drafting: boolean;
}

interface PublishDialogProps {
  draftId: string;
  onFlushSession?: () => Promise<void>;
  onResumeSession?: () => Promise<void>;
  userPlan: string;
  proofsTotal: number;
}

function renderFailReason(reason: FailReason, result: TierResult): string {
  const { signals, pasteFlag } = result;
  switch (reason) {
    case "too_few_sessions":
      return `Sessions: ${signals.sessionCount} (minimum ${signals.minSessionsRequired} for this draft length)`;
    case "insufficient_duration":
      return `Writing time: ${Math.round(signals.totalDurationSeconds / 60)} min (minimum ${Math.round(signals.minDurationSeconds / 60)} min for this draft length)`;
    case "low_edit_density":
      return `Edit density: ${signals.editDensity !== null ? `${Math.round(signals.editDensity * 100)}%` : "0%"} (minimum 5%)`;
    case "paste_threshold":
      return `Large paste detected: ${pasteFlag.percentage}% of draft (maximum 20%)`;
  }
}

export function PublishDialog({ draftId, onFlushSession, onResumeSession, userPlan, proofsTotal }: PublishDialogProps) {
  const quotaExceeded = userPlan === "free" && proofsTotal >= 3;
  const [open, setOpen] = useState(false);
  // Tracks whether a proof was successfully generated so we know not to resume
  // the session when the dialog closes (the draft is finalized, not just paused).
  const proofGeneratedRef = useRef(false);
  const [loading, setLoading] = useState(false);
  const [tierResult, setTierResult] = useState<TierResult | null>(null);
  const [aiDisclosure, setAiDisclosure] = useState<AiDisclosure>({
    research: false,
    factcheck: false,
    editing: false,
    drafting: false,
  });
  const [pasteContext, setPasteContext] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [publicId, setPublicId] = useState<string | null>(null);

  const supabase = useMemo(() => createClient(), []);

  // Derived tier label — recomputed on every checkbox toggle against the cached
  // behavioral result so the display updates immediately without a useEffect.
  const displayTier = useMemo(() => {
    if (!tierResult) return null;
    // Resolve the final tier the same way the server will, so the preview label
    // always matches the tier that ends up persisted and signed.
    const resolved = resolveTier(tierResult.tier, aiDisclosure);
    const label = TIER_LABELS[resolved] ?? resolved;

    // Disclosed drafting forces human_directed by disclosure, not behavior — show
    // the explanatory note rather than (possibly absent) behavioral fail reasons.
    if (aiDisclosure.drafting) {
      return { label, failReasons: null, explanation: "AI was used for writing or drafting." };
    }
    // When the result lands on human_directed because the behavioral gate failed,
    // surface those reasons so the writer understands the downgrade.
    const failReasons = resolved === "human_directed" ? tierResult.failReasons ?? null : null;
    return { label, failReasons, explanation: null };
  }, [tierResult, aiDisclosure]);

  useEffect(() => {
    if (!open || quotaExceeded) return;
    setLoading(true);
    setTierResult(null);
    setSubmitError(null);
    setPublicId(null);
    proofGeneratedRef.current = false;

    void (async () => {
      // Close the active session so its duration/edits are persisted before
      // we read session data for tier computation.
      await onFlushSession?.();

      const [sessions, pastes, draft] = await Promise.all([
        supabase
          .from("sessions")
          .select("duration_seconds, word_count_end, edits_removed")
          .eq("draft_id", draftId)
          .not("ended_at", "is", null),
        supabase
          .from("paste_events")
          .select("pasted_length")
          .eq("draft_id", draftId),
        supabase
          .from("drafts")
          .select("content")
          .eq("id", draftId)
          .single(),
      ]);

      if (sessions.error) console.error("[PublishDialog] sessions query error:", sessions.error);
      if (pastes.error) console.error("[PublishDialog] paste_events query error:", pastes.error);
      if (draft.error) console.error("[PublishDialog] drafts query error:", draft.error);

      console.log("[PublishDialog] raw paste rows:", pastes.data);

      type SessionRow = { duration_seconds: number | null; word_count_end: number | null; edits_removed: number | null };
      const sessionRows = (sessions.data ?? []) as SessionRow[];

      const sessionCount = sessionRows.length;
      const totalDurationSeconds = sessionRows.reduce(
        (sum, s) => sum + (s.duration_seconds ?? 0),
        0
      );
      const totalEditsRemoved = sessionRows.reduce(
        (sum, s) => sum + (s.edits_removed ?? 0),
        0
      );
      const maxPastedLength = (pastes.data ?? []).reduce(
        (max, p) => Math.max(max, (p as { pasted_length: number }).pasted_length),
        0
      );

      // Word count: prefer the highest word_count_end across closed sessions,
      // fall back to counting the TipTap content directly.
      const wordCountFromSessions = sessionRows.reduce(
        (max, s) => Math.max(max, s.word_count_end ?? 0),
        0
      );
      const wordCount =
        wordCountFromSessions > 0
          ? wordCountFromSessions
          : isValidTiptapDoc(draft.data?.content)
          ? countWords(draft.data?.content as JSONContent)
          : 0;

      console.log("[PublishDialog] maxPastedLength:", maxPastedLength, "wordCount:", wordCount, "totalEditsRemoved:", totalEditsRemoved);

      setTierResult(
        computeTier({
          sessionCount,
          totalDurationSeconds,
          totalEditsRemoved,
          maxPastedLength,
          wordCount,
        })
      );
      setLoading(false);
    })();
  }, [open, quotaExceeded, draftId, supabase, onFlushSession]);

  const handleSubmit = async () => {
    if (!tierResult) return;
    setSubmitting(true);
    setSubmitError(null);

    const resolvedPasteContext = tierResult.pasteFlag.triggered
      ? pasteContext.trim() || "no_explanation_provided"
      : null;

    try {
      const res = await fetch("/api/proofs/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          draftId,
          aiDisclosure,
          largePasteContext: resolvedPasteContext,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        console.error("[PublishDialog] proof create failed — status:", res.status, "body:", data);
        setSubmitError(data.error ?? "Failed to generate proof.");
        return;
      }
      setPublicId(data.publicId);
      proofGeneratedRef.current = true;
    } catch (err) {
      console.error("[PublishDialog] network/parse error:", err);
      setSubmitError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const toggleDisclosure = (key: keyof AiDisclosure) => {
    setAiDisclosure((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && !proofGeneratedRef.current && !quotaExceeded) {
      // User canceled — reopen a session so timing continues if they keep writing.
      void onResumeSession?.();
    }
    setOpen(nextOpen);
  };

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <Dialog.Trigger
        render={
          <Button
            variant="outline"
            size="sm"
            className="text-xs whitespace-nowrap"
          >
            Finalize & Generate Proof
          </Button>
        }
      />
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-black/50" />
        <Dialog.Popup className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="rounded-xl w-full max-w-lg max-h-[85vh] flex flex-col"
            style={{
              backgroundColor: "#FAF8F3",
              border: "1px solid #DDD8CE",
              boxShadow: "0 4px 24px 0 rgba(0,0,0,0.10), 0 1px 4px 0 rgba(0,0,0,0.06)",
              fontFamily: "inherit",
            }}
          >
            {/* Header */}
            <div
              className="px-6 pt-6 pb-4 shrink-0"
              style={{ borderBottom: "1px solid #DDD8CE" }}
            >
              <Dialog.Title className="text-base font-semibold tracking-tight">
                Finalize Your Proof
              </Dialog.Title>
              <Dialog.Description className="mt-1 text-sm text-muted-foreground">
                This generates a signed, timestamped record of how this draft was written.
              </Dialog.Description>
            </div>

            {/* Scrollable body */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
              {quotaExceeded && (
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    You&rsquo;ve used your 3 free proofs. Upgrade to Pro for unlimited proofs.
                  </p>
                  <a
                    href="/pricing"
                    className="inline-flex items-center justify-center rounded-md text-sm font-medium px-4 py-2 transition-colors"
                    style={{ backgroundColor: "#1a1a1a", color: "#fff" }}
                  >
                    Upgrade
                  </a>
                </div>
              )}

              {!quotaExceeded && loading && (
                <p className="text-sm text-muted-foreground">Reviewing your draft history…</p>
              )}

              {!quotaExceeded && !loading && tierResult && !publicId && (
                <>
                  {/* AI Disclosure */}
                  <section>
                    <p className="text-sm font-medium mb-3">
                      Did you use AI assistance for any of the following?
                    </p>
                    <div className="space-y-2.5">
                      {(
                        [
                          { key: "research", label: "Research" },
                          { key: "factcheck", label: "Fact-checking" },
                          { key: "editing", label: "Editing or proofreading" },
                          { key: "drafting", label: "Writing or drafting" },
                        ] as { key: keyof AiDisclosure; label: string }[]
                      ).map(({ key, label }) => (
                        <label
                          key={key}
                          className="flex items-center gap-2.5 cursor-pointer select-none"
                        >
                          <input
                            type="checkbox"
                            checked={aiDisclosure[key]}
                            onChange={() => toggleDisclosure(key)}
                            className="w-4 h-4 rounded border-border accent-foreground cursor-pointer"
                          />
                          <span className="text-sm">{label}</span>
                        </label>
                      ))}
                    </div>
                  </section>

                  {/* Paste flag notice */}
                  {tierResult.pasteFlag.triggered && (
                    <section>
                      <p className="text-sm text-muted-foreground leading-relaxed mb-3">
                        We detected a paste of approximately{" "}
                        <span className="text-foreground font-medium">
                          {tierResult.pasteFlag.pasteWordCount} words
                        </span>{" "}
                        (
                        {tierResult.pasteFlag.percentage}% of your draft). If this was dictation,
                        notes from your own research, or copied from your own prior writing, you
                        can note that here. You may also leave this blank.
                      </p>
                      <textarea
                        value={pasteContext}
                        onChange={(e) => setPasteContext(e.target.value)}
                        placeholder="e.g. Dictated via voice-to-text, pasted from my research notes, etc."
                        rows={3}
                        className="w-full rounded-lg px-3 py-2 text-sm focus:outline-none resize-none"
                        style={{
                          backgroundColor: "#ffffff",
                          border: "1px solid #DDD8CE",
                          color: "inherit",
                        }}
                      />
                    </section>
                  )}

                  {/* Tier result */}
                  <section>
                    <p className="text-sm font-medium mb-1.5">Your proof tier</p>
                    <div className="rounded-lg px-4 py-3" style={{ border: "1px solid #DDD8CE" }}>
                      <p className="text-sm font-semibold">{displayTier!.label}</p>
                      {displayTier!.explanation ? (
                        <p className="text-xs text-muted-foreground mt-1">{displayTier!.explanation}</p>
                      ) : displayTier!.failReasons && displayTier!.failReasons.length > 0 ? (
                        <ul className="mt-1 space-y-0.5">
                          {displayTier!.failReasons.map((reason) => (
                            <li key={reason} className="text-xs text-muted-foreground">
                              {renderFailReason(reason, tierResult)}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-xs text-muted-foreground mt-1">
                          {tierResult.signals.sessionCount} session{tierResult.signals.sessionCount !== 1 ? "s" : ""}{" "}
                          &middot; {Math.round(tierResult.signals.totalDurationSeconds / 60)} min{" "}
                          {tierResult.signals.editDensity !== null
                            ? `· edit density ${Math.round(tierResult.signals.editDensity * 100)}%`
                            : ""}
                        </p>
                      )}
                    </div>
                  </section>
                </>
              )}

              {/* Success state */}
              {!quotaExceeded && publicId && (
                <div className="space-y-3">
                  <p className="text-sm font-medium">Proof generated.</p>
                  <p className="text-sm text-muted-foreground">
                    Your proof is now publicly accessible at:
                  </p>
                  <a
                    href={`/p/${publicId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block text-sm underline underline-offset-2 text-foreground hover:opacity-70 transition-opacity break-all"
                  >
                    {typeof window !== "undefined" ? window.location.origin : ""}/p/{publicId}
                  </a>
                </div>
              )}

              {!quotaExceeded && submitError && (
                <p className="text-sm text-destructive">{submitError}</p>
              )}
            </div>

            {/* Footer */}
            <div
              className="px-6 py-4 shrink-0 flex items-center justify-end gap-3"
              style={{ borderTop: "1px solid #DDD8CE" }}
            >
              {quotaExceeded || publicId ? (
                <Dialog.Close render={<Button variant="outline" size="sm">Close</Button>} />
              ) : (
                <>
                  <Dialog.Close render={<Button variant="outline" size="sm">Cancel</Button>} />
                  <Button
                    size="sm"
                    onClick={handleSubmit}
                    disabled={loading || submitting}
                  >
                    {submitting ? "Generating…" : "Generate Proof"}
                  </Button>
                </>
              )}
            </div>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

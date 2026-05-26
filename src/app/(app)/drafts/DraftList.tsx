"use client";

import { useState } from "react";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { Dialog } from "@base-ui/react/dialog";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { deleteDraft } from "./actions";
import { formatDuration } from "@/lib/content-utils";

export interface DraftListItem {
  id: string;
  title: string;
  updatedAt: string;
  totalSeconds: number;
  wordCount: number;
  pasteCount: number;
  maxPasteLength: number;
  status: string;
}

interface Props {
  drafts: DraftListItem[];
}

export function DraftList({ drafts: initialDrafts }: Props) {
  const [pendingDeleteIds, setPendingDeleteIds] = useState<Set<string>>(new Set());
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const visibleDrafts = initialDrafts.filter((d) => !pendingDeleteIds.has(d.id));

  const handleDelete = async (draftId: string) => {
    setDeleteError(null);
    setPendingDeleteIds((prev) => {
      const next = new Set(prev);
      next.add(draftId);
      return next;
    });
    setConfirmId(null);
    const result = await deleteDraft(draftId);
    if (result.error) {
      setPendingDeleteIds((prev) => {
        const next = new Set(prev);
        next.delete(draftId);
        return next;
      });
      setDeleteError("Couldn't delete the draft. Please try again.");
    }
  };

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString([], {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

  if (visibleDrafts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-5 text-center">
        <div className="flex flex-col gap-2">
          <p
            className="text-base font-medium"
            style={{ fontFamily: "var(--font-lora), Georgia, serif" }}
          >
            No drafts yet
          </p>
          <p className="text-sm text-muted-foreground max-w-xs">
            Your writing lives here. Start one and Ink &amp; Proof tracks every session automatically.
          </p>
        </div>
        <Link
          href="/drafts/new"
          className="inline-flex items-center rounded-md bg-foreground text-background px-4 py-2 text-sm font-medium hover:opacity-90 transition-opacity"
        >
          Start your first Draft
        </Link>
      </div>
    );
  }

  return (
    <>
      {deleteError && (
        <p className="mb-4 text-sm text-destructive">{deleteError}</p>
      )}
      <ul className="divide-y divide-border">
        {visibleDrafts.map((draft) => {
          const isFinalized = draft.status === "finalized";
          return (
            <li key={draft.id} className="flex items-center gap-2 group">
              <Link
                href={`/drafts/${draft.id}`}
                className="flex flex-1 items-center justify-between py-4 gap-6 hover:opacity-70 transition-opacity min-w-0"
              >
                <div className="flex-1 min-w-0">
                  <p
                    className="text-base font-medium truncate"
                    style={{ fontFamily: "var(--font-lora), Georgia, serif" }}
                  >
                    {draft.title}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {formatDate(draft.updatedAt)}
                  </p>
                </div>
                <div className="flex items-center gap-5 text-xs text-muted-foreground shrink-0 tabular-nums">
                  <span>{draft.wordCount.toLocaleString()} words</span>
                  <span className="w-10 text-right">
                    {draft.totalSeconds > 0 ? formatDuration(draft.totalSeconds) : "—"}
                  </span>
                  {draft.pasteCount > 0 && (
                    <span
                      className="hidden md:inline"
                      title={`${draft.pasteCount} paste${draft.pasteCount === 1 ? "" : "s"}, largest ${draft.maxPasteLength} chars`}
                    >
                      {draft.pasteCount}× paste
                      {draft.maxPasteLength >= 100 && (
                        <span className="ml-1 opacity-60">
                          ({draft.maxPasteLength} ch max)
                        </span>
                      )}
                    </span>
                  )}
                </div>
              </Link>
              {isFinalized ? (
                <Tooltip>
                  <TooltipTrigger
                    render={<span className="shrink-0 inline-flex items-center" />}
                  >
                    <button
                      disabled
                      aria-label="Delete draft"
                      className="p-1.5 text-muted-foreground/20 pointer-events-none cursor-not-allowed"
                    >
                      <Trash2 size={14} />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>
                    This draft has a proof and can&apos;t be deleted
                  </TooltipContent>
                </Tooltip>
              ) : (
                <button
                  onClick={() => setConfirmId(draft.id)}
                  aria-label="Delete draft"
                  className="shrink-0 p-1.5 text-muted-foreground/40 hover:text-muted-foreground transition-colors"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </li>
          );
        })}
      </ul>

      <Dialog.Root
        open={confirmId !== null}
        onOpenChange={(open: boolean) => {
          if (!open) setConfirmId(null);
        }}
      >
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-40 bg-black/50" />
          <Dialog.Popup className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div
              className="rounded-xl w-full max-w-sm p-6 flex flex-col gap-4"
              style={{
                backgroundColor: "#FAF8F3",
                border: "1px solid #DDD8CE",
                boxShadow:
                  "0 4px 24px 0 rgba(0,0,0,0.10), 0 1px 4px 0 rgba(0,0,0,0.06)",
              }}
            >
              <Dialog.Title className="text-base font-semibold">
                Delete this draft?
              </Dialog.Title>
              <Dialog.Description className="text-sm text-muted-foreground">
                This can&apos;t be undone.
              </Dialog.Description>
              <div className="flex justify-end gap-3 pt-2">
                <Dialog.Close
                  render={
                    <button className="px-4 py-2 text-sm rounded-md border border-border hover:bg-muted transition-colors">
                      Cancel
                    </button>
                  }
                />
                <button
                  onClick={() => confirmId && void handleDelete(confirmId)}
                  className="px-4 py-2 text-sm rounded-md bg-foreground text-background hover:opacity-90 transition-opacity"
                >
                  Delete
                </button>
              </div>
            </div>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}

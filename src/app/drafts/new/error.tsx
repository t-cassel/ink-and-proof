"use client";

import Link from "next/link";

interface Props {
  error: Error & { digest?: string };
}

export default function NewDraftError({ error: _error }: Props) {
  return (
    <div className="h-screen flex flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-sm font-medium text-destructive">
        Couldn&apos;t create draft
      </p>
      <p className="text-xs text-muted-foreground max-w-sm">
        Something went wrong while creating your draft. Please try again.
      </p>
      <Link
        href="/drafts"
        className="text-xs underline underline-offset-2 text-muted-foreground hover:text-foreground transition-colors"
      >
        ← Back to drafts
      </Link>
    </div>
  );
}

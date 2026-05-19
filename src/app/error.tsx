"use client";

import Link from "next/link";
import { useEffect } from "react";

interface Props {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: Props) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="h-screen flex flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-sm font-medium text-destructive">Something went wrong</p>
      <p className="text-xs text-muted-foreground max-w-sm">
        An unexpected error occurred. You can try again, or head back to your
        drafts.
      </p>
      <div className="flex gap-6">
        <button
          onClick={reset}
          className="text-xs underline underline-offset-2 text-muted-foreground hover:text-foreground transition-colors"
        >
          Try again
        </button>
        <Link
          href="/drafts"
          className="text-xs underline underline-offset-2 text-muted-foreground hover:text-foreground transition-colors"
        >
          ← Back to drafts
        </Link>
      </div>
    </div>
  );
}

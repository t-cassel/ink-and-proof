"use client";

import { Component, type ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

/**
 * Catches render-phase errors from child components. TipTap also throws
 * inside useEffect (plugin conflicts, missing deps), which error boundaries
 * cannot catch — but having this in place surfaces any render-phase issues
 * as a readable UI instead of a silent Next.js full reload.
 */
export class EditorErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex flex-col flex-1 items-center justify-center gap-3 text-sm text-muted-foreground p-8">
          <p className="font-medium text-destructive">The editor couldn&apos;t load</p>
          <p className="text-xs max-w-sm text-center">
            Something went wrong while starting the editor. Your draft is safe — try reloading.
          </p>
          <button
            onClick={() => this.setState({ error: null })}
            className="text-xs underline underline-offset-2 hover:text-foreground transition-colors"
          >
            Try again
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

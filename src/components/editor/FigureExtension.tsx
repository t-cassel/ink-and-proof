"use client";

import { Node } from "@tiptap/core";
import {
  ReactNodeViewRenderer,
  NodeViewWrapper,
  NodeViewContent,
} from "@tiptap/react";
import type { NodeViewProps } from "@tiptap/core";
import { TextSelection } from "@tiptap/pm/state";
import React, { useEffect, useState } from "react";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    figure: {
      setFigure: (attrs: { path: string; alt?: string }) => ReturnType;
    };
  }
  interface Storage {
    figure?: {
      resolveSrc?: ((path: string) => Promise<string | null>) | null;
    };
  }
}

// NodeViewContent uses NoInfer<T> on the `as` prop which prevents inference
// from 'div' default when passing as="figcaption". Cast to a simpler type.
const FigureCaption = NodeViewContent as React.FC<
  React.HTMLAttributes<HTMLElement> & { as?: React.ElementType }
>;

function FigureNodeView({ node, editor }: NodeViewProps) {
  const { path, alt } = node.attrs as { path: string | null; alt: string };
  const captionIsEmpty = node.textContent === "";
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!path) {
      setFailed(true);
      return;
    }
    const storage = editor.storage as {
      figure?: { resolveSrc?: (p: string) => Promise<string | null> };
    };
    const resolveSrc = storage.figure?.resolveSrc;
    if (!resolveSrc) {
      setFailed(true);
      return;
    }
    let cancelled = false;
    void resolveSrc(path).then((s) => {
      if (cancelled) return;
      if (s) setSrc(s);
      else setFailed(true);
    });
    return () => {
      cancelled = true;
    };
    // editor.storage is stable; path is the only meaningful dep
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path]);

  // next/image can't be used here — src is a dynamic signed URL resolved at
  // runtime inside a TipTap NodeView; static dimensions are unavailable.
  // eslint-disable-next-line @next/next/no-img-element
  const imgEl = src ? <img src={src} alt={alt || ""} className="figure-img" /> : null;

  return (
    <NodeViewWrapper as="figure" data-drag-handle className="figure-node">
      <div contentEditable={false} suppressContentEditableWarning>
        {failed ? (
          <div className="figure-unavailable">Image unavailable</div>
        ) : !src ? (
          <div className="figure-placeholder" />
        ) : (
          imgEl
        )}
      </div>
      <FigureCaption
        as="figcaption"
        data-placeholder="Add a caption or attribution (optional)"
        className={`figure-caption${captionIsEmpty ? " figure-caption-empty" : ""}`}
      />
    </NodeViewWrapper>
  );
}

export const Figure = Node.create({
  name: "figure",
  group: "block",
  draggable: true,
  isolating: true,
  content: "inline*",

  addAttributes() {
    return {
      path: { default: null },
      alt: { default: "" },
    };
  },

  parseHTML() {
    return [
      {
        tag: "figure[data-path]",
        getAttrs: (el) => ({
          path: (el as HTMLElement).getAttribute("data-path"),
          alt: (el as HTMLElement).querySelector("img")?.getAttribute("alt") ?? "",
        }),
        contentElement: "figcaption",
      },
    ];
  },

  renderHTML({ node }) {
    const { path, alt } = node.attrs as { path: string | null; alt: string };
    return [
      "figure",
      { "data-path": path ?? "" },
      ["img", { alt: alt || "" }],
      ["figcaption", 0],
    ];
  },

  addStorage() {
    return {
      resolveSrc: null as ((path: string) => Promise<string | null>) | null,
    };
  },

  addCommands() {
    return {
      setFigure:
        (attrs: { path: string; alt?: string }) =>
        ({ state, dispatch }) => {
          const { tr, schema, selection } = state;
          const { $from } = selection;
          const figNode = schema.nodes.figure.create({
            path: attrs.path,
            alt: attrs.alt ?? "",
          });

          // Insert after the current top-level block (depth-1 ancestor).
          const insertPos = $from.depth >= 1 ? $from.after(1) : state.doc.content.size;
          tr.insert(insertPos, figNode);

          // Place cursor inside the caption (one token past the figure's opening).
          try {
            const $captionPos = tr.doc.resolve(insertPos + 1);
            tr.setSelection(TextSelection.near($captionPos));
          } catch {
            // Cursor stays after the figure on rare position errors.
          }

          dispatch?.(tr);
          return true;
        },
    };
  },

  addNodeView() {
    return ReactNodeViewRenderer(FigureNodeView);
  },
});

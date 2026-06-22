'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Editor } from '@tiptap/react';

interface Props {
  editor: Editor;
  open: boolean;
  x: number;
  y: number;
  onClose: () => void;
  onLinkEdit?: () => void;
}

type MenuEntry =
  | { type: 'divider' }
  | { type: 'item'; label: string; active: boolean; cmd: () => unknown };

export function EditorContextMenu({ editor, open, x, y, onClose, onLinkEdit }: Props) {
  const [mounted, setMounted] = useState(false);
  const [pos, setPos] = useState({ x, y });
  const [visible, setVisible] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    setMounted(true);
  }, []);

  // Render menu hidden first, then measure and clamp to viewport before paint.
  useLayoutEffect(() => {
    if (!open || !menuRef.current) {
      setVisible(false);
      return;
    }
    const el = menuRef.current;
    const { width, height } = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let nx = x + 2;
    let ny = y + 2;
    if (nx + width > vw) nx = Math.max(2, x - width - 2);
    if (ny + height > vh) ny = Math.max(2, y - height - 2);
    setPos({ x: nx, y: ny });
    setVisible(true);
  }, [open, x, y]);

  // Focus first item once visible.
  useEffect(() => {
    if (!open || !visible) return;
    const items = menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]');
    items?.[0]?.focus();
  }, [open, visible]);

  // Close on outside click, Escape, scroll, resize.
  useEffect(() => {
    if (!open) return;
    const onMouseDown = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) onCloseRef.current();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCloseRef.current();
      }
    };
    const onScrollOrResize = () => onCloseRef.current();
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScrollOrResize, true);
    window.addEventListener('resize', onScrollOrResize);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScrollOrResize, true);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [open]);

  if (!mounted || !open) return null;

  const isLink = editor.isActive('link');

  const entries: MenuEntry[] = [
    { type: 'item', label: 'Bold', active: editor.isActive('bold'), cmd: () => editor.chain().focus().toggleBold().run() },
    { type: 'item', label: 'Italic', active: editor.isActive('italic'), cmd: () => editor.chain().focus().toggleItalic().run() },
    { type: 'item', label: 'Underline', active: editor.isActive('underline'), cmd: () => editor.chain().focus().toggleUnderline().run() },
    { type: 'item', label: 'Strikethrough', active: editor.isActive('strike'), cmd: () => editor.chain().focus().toggleStrike().run() },
    { type: 'item', label: 'Code', active: editor.isActive('code'), cmd: () => editor.chain().focus().toggleCode().run() },
    { type: 'item', label: isLink ? 'Edit Link' : 'Add Link', active: isLink, cmd: () => onLinkEdit?.() },
    ...(isLink ? [{ type: 'item' as const, label: 'Remove Link', active: false, cmd: () => editor.chain().focus().unsetLink().run() }] : []),
    { type: 'divider' },
    { type: 'item', label: 'Heading 2', active: editor.isActive('heading', { level: 2 }), cmd: () => editor.chain().focus().toggleHeading({ level: 2 }).run() },
    { type: 'item', label: 'Heading 3', active: editor.isActive('heading', { level: 3 }), cmd: () => editor.chain().focus().toggleHeading({ level: 3 }).run() },
    { type: 'item', label: 'Blockquote', active: editor.isActive('blockquote'), cmd: () => editor.chain().focus().toggleBlockquote().run() },
    { type: 'item', label: 'Bullet list', active: editor.isActive('bulletList'), cmd: () => editor.chain().focus().toggleBulletList().run() },
    { type: 'item', label: 'Numbered list', active: editor.isActive('orderedList'), cmd: () => editor.chain().focus().toggleOrderedList().run() },
    { type: 'divider' },
    { type: 'item', label: 'Clear formatting', active: false, cmd: () => editor.chain().focus().unsetAllMarks().run() },
    {
      type: 'item',
      label: 'Copy',
      active: false,
      cmd: async () => {
        const text = window.getSelection()?.toString() ?? '';
        try {
          await navigator.clipboard.writeText(text);
        } catch {
          document.execCommand('copy');
        }
      },
    },
    {
      type: 'item',
      label: 'Cut',
      active: false,
      cmd: async () => {
        const text = window.getSelection()?.toString() ?? '';
        try {
          await navigator.clipboard.writeText(text);
        } catch {
          document.execCommand('copy');
        }
        editor.chain().focus().deleteSelection().run();
      },
    },
  ];

  const handleKeyDown = (e: React.KeyboardEvent) => {
    const allItems = Array.from(
      menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []
    );
    const curr = allItems.findIndex(el => el === document.activeElement);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = curr < 0 ? 0 : (curr + 1) % allItems.length;
      allItems[next]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = curr < 0 ? allItems.length - 1 : (curr - 1 + allItems.length) % allItems.length;
      allItems[prev]?.focus();
    }
  };

  const run = (cmd: () => unknown) => {
    void cmd();
    onCloseRef.current();
  };

  return createPortal(
    <div
      ref={menuRef}
      role="menu"
      aria-label="Text formatting"
      onKeyDown={handleKeyDown}
      style={{
        position: 'fixed',
        top: pos.y,
        left: pos.x,
        visibility: visible ? 'visible' : 'hidden',
        background: '#FAF8F3',
        border: '1px solid rgba(26,26,26,0.15)',
        borderRadius: 6,
        boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
        zIndex: 9999,
        padding: '4px 0',
        minWidth: 160,
        fontFamily: 'ui-sans-serif, system-ui, -apple-system, sans-serif',
        fontSize: 13,
        color: '#1A1A1A',
        outline: 'none',
      }}
    >
      {entries.map((entry, i) => {
        if (entry.type === 'divider') {
          return (
            <div
              key={`div-${i}`}
              aria-hidden="true"
              style={{ height: 1, background: 'rgba(26,26,26,0.12)', margin: '4px 0' }}
            />
          );
        }
        return (
          <button
            key={entry.label}
            role="menuitem"
            aria-label={entry.label}
            tabIndex={-1}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => run(entry.cmd)}
            style={{
              display: 'block',
              width: '100%',
              textAlign: 'left',
              padding: '6px 12px',
              background: entry.active ? 'rgba(26,26,26,0.10)' : 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: '#1A1A1A',
              fontFamily: 'inherit',
              fontSize: 'inherit',
              outline: 'none',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(26,26,26,0.06)';
            }}
            onMouseLeave={(e) => {
              if (document.activeElement !== e.currentTarget) {
                e.currentTarget.style.background = entry.active
                  ? 'rgba(26,26,26,0.10)'
                  : 'transparent';
              }
            }}
            onFocus={(e) => {
              e.currentTarget.style.background = 'rgba(26,26,26,0.06)';
            }}
            onBlur={(e) => {
              e.currentTarget.style.background = entry.active
                ? 'rgba(26,26,26,0.10)'
                : 'transparent';
            }}
          >
            {entry.label}
          </button>
        );
      })}
    </div>,
    document.body
  );
}

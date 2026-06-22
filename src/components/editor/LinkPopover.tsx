'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

interface Props {
  open: boolean;
  initialUrl: string;
  anchorRect: DOMRect | null;
  onConfirm: (url: string) => void;
  onCancel: () => void;
}

function isValidUrl(raw: string): boolean {
  const t = raw.trim();
  return (
    t.startsWith('http://') ||
    t.startsWith('https://') ||
    t.startsWith('mailto:') ||
    t.startsWith('/')
  );
}

export function LinkPopover({ open, initialUrl, anchorRect, onConfirm, onCancel }: Props) {
  const [mounted, setMounted] = useState(false);
  const [url, setUrl] = useState(initialUrl);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const popoverRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const onCancelRef = useRef(onCancel);
  onCancelRef.current = onCancel;

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    if (open) setUrl(initialUrl);
  }, [open, initialUrl]);

  useEffect(() => {
    if (!open) return;
    const popoverWidth = 320;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (anchorRect && anchorRect.width > 0) {
      const spaceBelow = vh - anchorRect.bottom;
      const useBelow = spaceBelow >= 64 || anchorRect.top < 64;
      const top = useBelow ? anchorRect.bottom + 8 : anchorRect.top - 64;
      const idealLeft = anchorRect.left + anchorRect.width / 2 - popoverWidth / 2;
      const left = Math.max(8, Math.min(idealLeft, vw - popoverWidth - 8));
      setPos({ top, left });
    } else {
      setPos({
        top: Math.max(8, vh / 2 - 32),
        left: Math.max(8, vw / 2 - popoverWidth / 2),
      });
    }
  }, [open, anchorRect]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onMouseDown = (e: MouseEvent) => {
      if (e.button !== 0) return; // ignore right-clicks — user may be accessing context menu to paste
      if (!popoverRef.current?.contains(e.target as Node)) onCancelRef.current();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); onCancelRef.current(); }
    };
    const onScrollOrResize = () => onCancelRef.current();
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('scroll', onScrollOrResize, true);
    window.addEventListener('resize', onScrollOrResize);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKey, true);
      window.removeEventListener('scroll', onScrollOrResize, true);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [open]);

  if (!mounted || !open) return null;

  const trimmed = url.trim();
  const valid = isValidUrl(trimmed);
  const showError = trimmed.length > 0 && !valid;

  const handleConfirm = () => {
    if (!valid) return;
    onConfirm(trimmed);
  };

  return createPortal(
    <div
      ref={popoverRef}
      role="dialog"
      aria-label="Add link"
      style={{
        position: 'fixed',
        top: pos.top,
        left: pos.left,
        width: 320,
        background: '#FAF8F3',
        border: '1px solid rgba(26,26,26,0.15)',
        borderRadius: 6,
        boxShadow: '0 4px 16px rgba(0,0,0,0.1)',
        zIndex: 9998,
        padding: '10px 10px',
        display: 'flex',
        gap: 6,
        alignItems: 'center',
        fontFamily: 'ui-sans-serif, system-ui, -apple-system, sans-serif',
        fontSize: 13,
      }}
    >
      <input
        ref={inputRef}
        type="text"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') { e.preventDefault(); handleConfirm(); }
        }}
        placeholder="https://"
        style={{
          flex: 1,
          border: `1px solid ${showError ? 'rgba(180,60,60,0.5)' : 'rgba(26,26,26,0.2)'}`,
          borderRadius: 4,
          padding: '5px 8px',
          fontSize: 13,
          fontFamily: 'ui-monospace, monospace',
          background: '#fff',
          color: '#1A1A1A',
          outline: 'none',
          minWidth: 0,
        }}
        aria-label="URL"
      />
      <button
        type="button"
        disabled={!valid}
        onMouseDown={(e) => e.preventDefault()}
        onClick={handleConfirm}
        style={{
          padding: '5px 10px',
          borderRadius: 4,
          border: '1px solid rgba(26,26,26,0.2)',
          background: valid ? '#1A1A1A' : 'rgba(26,26,26,0.08)',
          color: valid ? '#FAF8F3' : 'rgba(26,26,26,0.3)',
          fontSize: 12,
          cursor: valid ? 'pointer' : 'default',
          fontFamily: 'inherit',
          whiteSpace: 'nowrap',
          flexShrink: 0,
        }}
      >
        Apply
      </button>
    </div>,
    document.body
  );
}

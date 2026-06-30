"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { signOut } from "@/app/(app)/actions";

interface Props {
  username: string | null;
  displayName: string | null;
  email: string;
  orgSlug?: string | null;
}

export function UserMenu({ username, displayName, email, orgSlug }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const initial = (displayName?.[0] ?? email[0] ?? "?").toUpperCase();

  useEffect(() => {
    if (!open) return;
    function handlePointerDown(e: PointerEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="w-8 h-8 rounded-full bg-stone-100 text-stone-600 flex items-center justify-center text-sm hover:bg-stone-200 transition-colors select-none"
        style={{ fontFamily: "var(--font-lora), Georgia, serif" }}
      >
        {initial}
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full mt-2 w-44 rounded-md border border-stone-200 bg-white py-1 z-50"
          style={{ fontFamily: "var(--font-lora), Georgia, serif" }}
        >
          <div className="px-4 py-3">
            {displayName && (
              <p className="text-sm font-medium text-stone-800 truncate">{displayName}</p>
            )}
            <p className="text-xs text-stone-400 truncate">{email}</p>
          </div>
          <div role="separator" className="my-1 border-t border-stone-200" />
          {username ? (
            <Link
              href={`/@${username}`}
              role="menuitem"
              onClick={() => setOpen(false)}
              className="block px-4 py-2 text-sm text-stone-800 hover:bg-stone-50 transition-colors"
            >
              My archive
            </Link>
          ) : (
            <Link
              href="/account"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="block px-4 py-2 text-sm text-stone-800 hover:bg-stone-50 transition-colors"
            >
              My archive
              <span className="block text-xs text-stone-400 mt-0.5">
                Set a username in Account to enable
              </span>
            </Link>
          )}
          <Link
            href="/account"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="block px-4 py-2 text-sm text-stone-800 hover:bg-stone-50 transition-colors"
          >
            Account
          </Link>
          {orgSlug ? (
            <Link
              href={`/org/${orgSlug}/admin`}
              role="menuitem"
              onClick={() => setOpen(false)}
              className="block px-4 py-2 text-sm text-stone-800 hover:bg-stone-50 transition-colors"
            >
              Organization
            </Link>
          ) : (
            <Link
              href="/organizations"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="block px-4 py-2 text-sm text-stone-800 hover:bg-stone-50 transition-colors"
            >
              Organizations
            </Link>
          )}
          <Link
            href="/how-it-works"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="block px-4 py-2 text-sm text-stone-800 hover:bg-stone-50 transition-colors"
          >
            How it works
          </Link>
          <div role="separator" className="my-1 border-t border-stone-200" />
          <form action={signOut}>
            <button
              type="submit"
              role="menuitem"
              className="w-full text-left px-4 py-2 text-sm text-stone-800 hover:bg-stone-50 transition-colors"
            >
              Sign out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

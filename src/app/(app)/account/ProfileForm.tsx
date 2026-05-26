"use client";

import { useState, useTransition } from "react";
import { updateProfile, type ProfileState } from "./actions";

interface Props {
  displayName: string;
  username: string;
  bio: string;
  substackUrl: string;
  siteUrl: string;
}

export function ProfileForm({
  displayName,
  username,
  bio,
  substackUrl,
  siteUrl,
}: Props) {
  const [state, setState] = useState<ProfileState | null>(null);
  const [isPending, startTransition] = useTransition();

  const archivePrefix = `${siteUrl}/@`;

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    setState(null);
    startTransition(async () => {
      const result = await updateProfile(null, formData);
      setState(result);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label
          htmlFor="display_name"
          className="block text-xs text-muted-foreground uppercase tracking-wide mb-1"
        >
          Display name
        </label>
        <input
          id="display_name"
          name="display_name"
          type="text"
          defaultValue={displayName}
          maxLength={80}
          placeholder="Your name"
          className="w-full text-sm border border-border rounded-md px-3 py-2 bg-background focus:outline-none focus:ring-1 focus:ring-ring"
        />
      </div>

      <div>
        <label
          htmlFor="username"
          className="block text-xs text-muted-foreground uppercase tracking-wide mb-1"
        >
          Username
        </label>
        <div className="flex items-center border border-border rounded-md overflow-hidden focus-within:ring-1 focus-within:ring-ring">
          <span className="text-sm text-muted-foreground bg-muted px-3 py-2 border-r border-border select-none whitespace-nowrap">
            {archivePrefix}
          </span>
          <input
            id="username"
            name="username"
            type="text"
            defaultValue={username}
            maxLength={30}
            placeholder="yourname"
            className="flex-1 min-w-0 text-sm px-3 py-2 bg-background focus:outline-none"
          />
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          3–30 characters, lowercase letters and numbers only.
        </p>
      </div>

      <div>
        <label
          htmlFor="bio"
          className="block text-xs text-muted-foreground uppercase tracking-wide mb-1"
        >
          Bio
        </label>
        <textarea
          id="bio"
          name="bio"
          defaultValue={bio}
          maxLength={500}
          rows={3}
          placeholder="A short description shown on your public archive."
          className="w-full text-sm border border-border rounded-md px-3 py-2 bg-background focus:outline-none focus:ring-1 focus:ring-ring resize-none"
        />
      </div>

      <div>
        <label
          htmlFor="substack_url"
          className="block text-xs text-muted-foreground uppercase tracking-wide mb-1"
        >
          Substack URL
        </label>
        <input
          id="substack_url"
          name="substack_url"
          type="url"
          defaultValue={substackUrl}
          placeholder="https://yourname.substack.com"
          className="w-full text-sm border border-border rounded-md px-3 py-2 bg-background focus:outline-none focus:ring-1 focus:ring-ring"
        />
      </div>

      {state?.error && (
        <p className="text-sm text-destructive">{state.error}</p>
      )}
      {state?.success && (
        <p className="text-sm text-muted-foreground">Profile saved.</p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="text-sm px-4 py-2 border border-border rounded-md hover:bg-muted transition-colors disabled:opacity-50"
      >
        {isPending ? "Saving…" : "Save changes"}
      </button>
    </form>
  );
}

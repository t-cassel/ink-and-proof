"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { signInWithEmail } from "./actions";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const result = await signInWithEmail(email);
    if (result?.error) {
      setError(result.error);
    } else {
      setSent(true);
    }
    setLoading(false);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-stone-50">
      <div className="w-full max-w-sm px-6">
        <div className="mb-8 text-center">
          <h1
            className="text-3xl tracking-tight text-stone-800"
            style={{ fontFamily: "var(--font-lora), Georgia, serif" }}
          >
            Ink &amp; Proof
          </h1>
          <p className="mt-2 text-sm text-stone-500">
            Sign in to your account
          </p>
        </div>

        {sent ? (
          <div className="rounded-xl border border-stone-200 bg-white p-6 text-center shadow-sm">
            <p className="text-sm text-stone-600">
              Check your email &mdash; we sent a magic link to{" "}
              <strong className="text-stone-800">{email}</strong>.
            </p>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm"
          >
            <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-stone-500">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-800 outline-none transition-colors placeholder:text-stone-400 focus:border-stone-400 focus:bg-white"
            />
            {error && <p className="mt-2 text-xs text-red-500">{error}</p>}
            <Button
              type="submit"
              disabled={loading}
              className="mt-4 w-full bg-stone-800 text-white hover:bg-stone-700"
            >
              {loading ? "Sending…" : "Send magic link"}
            </Button>
          </form>
        )}
      </div>
    </main>
  );
}

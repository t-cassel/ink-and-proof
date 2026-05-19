"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signIn } from "./actions";
import { FormError } from "@/components/ui/form-error";

export default function SignInPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const email = (form.elements.namedItem("email") as HTMLInputElement).value;
    const password = (form.elements.namedItem("password") as HTMLInputElement)
      .value;

    setLoading(true);
    setError("");
    const result = await signIn(email, password);
    // If signIn succeeds it redirects; only reaches here on error
    if (result?.error) setError(result.error);
    setLoading(false);
  }

  return (
    <div className="py-16">
      <div className="text-center">
        <h1
          className="text-3xl tracking-tight text-stone-800"
          style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
        >
          Ink &amp; Proof
        </h1>
        <p className="mt-2 text-sm text-stone-500">Sign in to your account</p>
      </div>

      <form onSubmit={handleSubmit} className="mt-10 space-y-5">
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="you@example.com"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            placeholder="Your password"
          />
          <div className="text-right">
            <Link
              href="/auth/forgot-password"
              className="text-xs text-stone-400 hover:text-stone-600"
            >
              Forgot password?
            </Link>
          </div>
        </div>

        <FormError message={error} />

        <Button type="submit" disabled={loading} className="mt-2 w-full">
          {loading ? "Signing in…" : "Sign in"}
        </Button>
      </form>

      <p className="mt-8 text-center text-sm text-stone-500">
        Don&apos;t have an account?{" "}
        <Link
          href="/auth/sign-up"
          className="text-stone-800 underline underline-offset-4 hover:text-stone-600"
        >
          Create one
        </Link>
      </p>
    </div>
  );
}

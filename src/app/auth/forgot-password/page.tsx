"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import { FormError } from "@/components/ui/form-error";

export default function ForgotPasswordPage() {
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = (
      e.currentTarget.elements.namedItem("email") as HTMLInputElement
    ).value;
    const supabase = createClient();

    setLoading(true);
    setError("");
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: "https://inkandproof.com/auth/reset-password",
    });
    if (error) {
      const lower = error.message.toLowerCase();
      setError(
        lower.includes("rate limit") || lower.includes("too many")
          ? "Too many requests. Please wait a few minutes and try again."
          : "Couldn't send the reset link. Please try again."
      );
    } else {
      setSubmitted(true);
    }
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
        <p className="mt-2 text-sm text-stone-500">Reset your password</p>
      </div>

      {submitted ? (
        <p className="mt-10 text-center text-sm text-stone-600">
          Check your email for a reset link.
        </p>
      ) : (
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

          <FormError message={error} />

          <Button type="submit" disabled={loading} className="mt-2 w-full">
            {loading ? "Sending…" : "Send reset link"}
          </Button>
        </form>
      )}
    </div>
  );
}

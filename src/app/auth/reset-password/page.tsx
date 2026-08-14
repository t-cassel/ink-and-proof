"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import { FormError } from "@/components/ui/form-error";

function ResetPasswordForm() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const tokenHash = searchParams.get("token_hash");
    const type = searchParams.get("type");

    if (tokenHash && type === "recovery") {
      const supabase = createClient();
      supabase.auth
        .verifyOtp({ token_hash: tokenHash, type: "recovery" })
        .then(({ error }) => {
          if (error) {
            const lower = error.message.toLowerCase();
            setError(
              lower.includes("expired") || lower.includes("invalid")
                ? "This reset link has expired. Please request a new one."
                : "Invalid reset link. Please request a new one."
            );
          } else {
            setReady(true);
          }
        });
    } else {
      setError("Invalid or missing reset link. Please request a new one.");
    }
  }, [searchParams]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    const supabase = createClient();
    setLoading(true);
    setError("");
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      const lower = error.message.toLowerCase();
      if (lower.includes("same") || lower.includes("different")) {
        setError("Your new password must be different from your current one.");
      } else if (lower.includes("password")) {
        setError(error.message);
      } else {
        setError("Couldn't update your password. Please try again.");
      }
    } else {
      router.push("/drafts");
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
        <p className="mt-2 text-sm text-stone-500">Set a new password</p>
      </div>

      <FormError message={error} className="mt-10 text-center" />

      {ready && !error && (
        <form onSubmit={handleSubmit} className="mt-10 space-y-5">
          <div className="space-y-1.5">
            <Label htmlFor="password">New password</Label>
            <Input
              id="password"
              type="password"
              required
              minLength={10}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <p className="text-xs text-stone-500">At least 10 characters.</p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="confirm">Confirm password</Label>
            <Input
              id="confirm"
              type="password"
              required
              minLength={10}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </div>
          <Button type="submit" disabled={loading} className="mt-2 w-full">
            {loading ? "Updating…" : "Set new password"}
          </Button>
        </form>
      )}
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="py-16 text-center text-sm text-stone-500">Loading…</div>}>
      <ResetPasswordForm />
    </Suspense>
  );
}
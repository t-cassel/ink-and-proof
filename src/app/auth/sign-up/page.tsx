"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signUp } from "./actions";
import { FormError } from "@/components/ui/form-error";

const REQUIREMENTS = [
  { key: "length", label: "At least 8 characters", test: (p: string) => p.length >= 8 },
  { key: "upper", label: "One uppercase letter", test: (p: string) => /[A-Z]/.test(p) },
  { key: "lower", label: "One lowercase letter", test: (p: string) => /[a-z]/.test(p) },
  { key: "number", label: "One number", test: (p: string) => /[0-9]/.test(p) },
  { key: "special", label: "One special character (!@#$%^&*…)", test: (p: string) => /[^A-Za-z0-9]/.test(p) },
];

export default function SignUpPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [sentEmail, setSentEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");

  const checks = REQUIREMENTS.map((r) => ({ ...r, met: r.test(password) }));
  const allMet = checks.every((c) => c.met);
  const passwordsMatch = password.length > 0 && password === confirm;
  const canSubmit = allMet && passwordsMatch && !loading;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const email = (form.elements.namedItem("email") as HTMLInputElement).value;

    if (!allMet) return;
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    setError("");
    const result = await signUp(email, password);
    if (result.error) {
      setError(result.error);
    } else {
      setSentEmail(email);
      setSent(true);
    }
    setLoading(false);
  }

  if (sent) {
    return (
      <div className="py-16 text-center">
        <WordmarkHeading />
        <p className="mt-10 text-sm leading-relaxed text-stone-600">
          We sent a confirmation link to{" "}
          <span className="font-medium text-stone-800">{sentEmail}</span>.
          <br />
          Click it to activate your account.
        </p>
      </div>
    );
  }

  return (
    <div className="py-16">
      <WordmarkHeading subtitle="Create an account" />

      <form onSubmit={handleSubmit} className="mt-10 space-y-5">
        <Field label="Email" htmlFor="email">
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="you@example.com"
          />
        </Field>

        <div className="space-y-1.5">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="8+ characters"
          />
          {password.length > 0 && (
            <ul className="mt-2 space-y-1">
              {checks.map((c) => (
                <li key={c.key} className="flex items-center gap-2 text-xs">
                  <span
                    className={
                      c.met ? "text-emerald-600" : "text-stone-400"
                    }
                  >
                    {c.met ? "✓" : "○"}
                  </span>
                  <span className={c.met ? "text-stone-700" : "text-stone-400"}>
                    {c.label}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="confirm">Confirm password</Label>
          <Input
            id="confirm"
            name="confirm"
            type="password"
            autoComplete="new-password"
            required
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="Repeat your password"
          />
          {confirm.length > 0 && !passwordsMatch && (
            <p className="text-xs text-destructive">Passwords do not match.</p>
          )}
        </div>

        <FormError message={error} />

        <Button type="submit" disabled={!canSubmit} className="mt-2 w-full">
          {loading ? "Creating account…" : "Create account"}
        </Button>
      </form>

      <p className="mt-8 text-center text-sm text-stone-500">
        Already have an account?{" "}
        <Link
          href="/auth/sign-in"
          className="text-stone-800 underline underline-offset-4 hover:text-stone-600"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}

function WordmarkHeading({ subtitle }: { subtitle?: string }) {
  return (
    <div className="text-center">
      <h1
        className="text-3xl tracking-tight text-stone-800"
        style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
      >
        Ink &amp; Proof
      </h1>
      {subtitle && (
        <p className="mt-2 text-sm text-stone-500">{subtitle}</p>
      )}
    </div>
  );
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
    </div>
  );
}

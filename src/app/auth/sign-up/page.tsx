"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signUp } from "./actions";

export default function SignUpPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [sentEmail, setSentEmail] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const email = (form.elements.namedItem("email") as HTMLInputElement).value;
    const password = (form.elements.namedItem("password") as HTMLInputElement)
      .value;
    const confirm = (form.elements.namedItem("confirm") as HTMLInputElement)
      .value;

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

        <Field label="Password" htmlFor="password">
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            placeholder="8 characters minimum"
          />
        </Field>

        <Field label="Confirm password" htmlFor="confirm">
          <Input
            id="confirm"
            name="confirm"
            type="password"
            autoComplete="new-password"
            required
            placeholder="Repeat your password"
          />
        </Field>

        {error && <p className="text-sm text-destructive">{error}</p>}

        <Button type="submit" disabled={loading} className="mt-2 w-full">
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

"use server";

import { createClient } from "@/lib/supabase/server";

function friendlySignUpError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("user already registered") || lower.includes("already been registered")) {
    return "An account with this email already exists. Try signing in.";
  }
  if (lower.includes("unable to validate email") || lower.includes("invalid format")) {
    return "Please enter a valid email address.";
  }
  if (lower.includes("too many requests") || lower.includes("rate limit")) {
    return "Too many attempts. Please wait a few minutes and try again.";
  }
  if (lower.includes("password")) {
    return message;
  }
  return "Couldn't create your account. Please try again.";
}

export async function signUp(
  email: string,
  password: string
): Promise<{ error?: string; emailSent?: true }> {
  const supabase = createClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/auth/callback`,
    },
  });
  if (error) return { error: friendlySignUpError(error.message) };
  return { emailSent: true };
}
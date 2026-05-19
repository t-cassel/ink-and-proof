"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

function friendlySignInError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("invalid login credentials") || lower.includes("invalid credentials")) {
    return "Incorrect email or password.";
  }
  if (lower.includes("email not confirmed")) {
    return "Please confirm your email address before signing in.";
  }
  if (lower.includes("too many requests") || lower.includes("rate limit")) {
    return "Too many sign-in attempts. Please wait a few minutes and try again.";
  }
  return "Sign-in failed. Please try again.";
}

export async function signIn(
  email: string,
  password: string
): Promise<{ error: string }> {
  const supabase = createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: friendlySignInError(error.message) };
  redirect("/dashboard");
}

"use server";

import { createClient } from "@/lib/supabase/server";

export async function signUp(
  email: string,
  password: string
): Promise<{ error?: string; emailSent?: true }> {
  const supabase = createClient();
  const { error, data } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/auth/callback`,
    },
  });
  console.log("signUp result:", JSON.stringify({ error, data }));
  if (error) return { error: error.message };
  return { emailSent: true };
}
"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export interface ProfileState {
  error?: string;
  success?: boolean;
}

export async function updateProfile(
  _prev: ProfileState | null,
  formData: FormData
): Promise<ProfileState> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth/sign-in");

  const displayName = (formData.get("display_name") as string | null)?.trim() ?? "";
  const rawUsername = (formData.get("username") as string | null)?.trim().toLowerCase() ?? "";
  const bio = (formData.get("bio") as string | null)?.trim() ?? "";
  const substackUrl = (formData.get("substack_url") as string | null)?.trim() ?? "";

  // Username validation
  if (rawUsername && !/^[a-z0-9]{3,30}$/.test(rawUsername)) {
    return {
      error: "Username must be 3–30 characters, lowercase letters and numbers only.",
    };
  }

  // Basic URL validation for Substack
  if (substackUrl && !/^https?:\/\/.+/.test(substackUrl)) {
    return { error: "Substack URL must start with https://" };
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      display_name: displayName || null,
      username: rawUsername || null,
      bio: bio || null,
      substack_url: substackUrl || null,
    })
    .eq("id", user.id);

  if (error) {
    if (error.code === "23505") {
      return { error: "That username is already taken." };
    }
    return { error: "Failed to save. Please try again." };
  }

  return { success: true };
}

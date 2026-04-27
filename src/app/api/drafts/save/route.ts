import { createClient } from "@/lib/supabase/server";
import type { JSONContent } from "@tiptap/react";

interface SavePayload {
  draftId: string;
  content: JSONContent | null;
}

export async function POST(req: Request) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  let body: SavePayload;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { draftId, content } = body;
  if (!draftId || !content) return Response.json({ ok: true });

  await supabase
    .from("drafts")
    .update({ content, updated_at: new Date().toISOString() })
    .eq("id", draftId)
    .eq("user_id", user.id);

  return Response.json({ ok: true });
}

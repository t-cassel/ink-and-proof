import { createAdminClient } from "@/lib/supabase/admin";
import type { JSONContent } from "@tiptap/react";

interface SavePayload {
  draftId: string;
  content: JSONContent;
}

// No auth check — this route is called via sendBeacon on page unload, where
// auth cookies are not reliably present. The service-role client bypasses RLS
// so the write completes regardless of auth state.
//
// Security hardening (e.g. tying draftId to a verified user) should be added
// before this route is exposed beyond its intended sendBeacon use.
export async function POST(req: Request) {
  let body: SavePayload;
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false }, { status: 400 });
  }

  const { draftId, content } = body;
  if (!draftId || !content) return Response.json({ ok: false }, { status: 400 });

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("drafts")
    .update({ content, updated_at: new Date().toISOString() })
    .eq("id", draftId);

  if (error) {
    console.error("[save-draft]", error);
    return Response.json({ ok: false }, { status: 500 });
  }

  return Response.json({ ok: true });
}

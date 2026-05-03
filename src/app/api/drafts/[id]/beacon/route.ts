import { createAdminClient } from "@/lib/supabase/admin";
import type { JSONContent } from "@tiptap/react";

interface BeaconPayload {
  content: JSONContent;
  wordCount?: number;
  sessionEndData?: Record<string, unknown>;
}

export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  const text = await req.text().catch(() => null);
  if (text === null) return new Response(null, { status: 400 });
  if (text.length > 64_000) return new Response(null, { status: 413 });

  let body: BeaconPayload;
  try {
    body = JSON.parse(text);
  } catch {
    return new Response(null, { status: 400 });
  }

  const { content } = body;
  const { id } = params;
  if (!id || !content) return new Response(null, { status: 400 });

  const supabase = createAdminClient();
  await supabase
    .from("drafts")
    .update({ content, updated_at: new Date().toISOString() })
    .eq("id", id);

  return new Response(null, { status: 200 });
}

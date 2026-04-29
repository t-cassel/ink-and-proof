import { createAdminClient } from "@/lib/supabase/admin";
import type { JSONContent } from "@tiptap/react";

interface BeaconPayload {
  draftId: string;
  content: JSONContent | null;
  sessionId: string | null;
  sessionStartedAt: string | null;
}

// Single beacon endpoint for tab-close / page-unload events.
// Handles both the content flush and the session close in one request so
// there is no partial-write race between two separate beacons.
//
// Uses the service-role client because sendBeacon fires after the page starts
// to unload and auth cookies are not reliably present at that point.
export async function POST(req: Request) {
  let body: BeaconPayload;
  try {
    body = await req.json();
  } catch {
    return new Response(null, { status: 400 });
  }

  const { draftId, content, sessionId, sessionStartedAt } = body;
  if (!draftId) return new Response(null, { status: 400 });

  const supabase = createAdminClient();
  const now = new Date().toISOString();

  // Run both writes concurrently. Using Promise.all over explicit awaits since
  // the Supabase client returns thenables that resolve when awaited.
  await Promise.all([
    content
      ? supabase
          .from("drafts")
          .update({ content, updated_at: now })
          .eq("id", draftId)
      : Promise.resolve(),

    sessionId && sessionStartedAt
      ? supabase
          .from("sessions")
          .update({
            ended_at: now,
            duration_seconds: Math.max(
              0,
              Math.floor(
                (new Date(now).getTime() - new Date(sessionStartedAt).getTime()) / 1000
              )
            ),
          })
          .eq("id", sessionId)
      : Promise.resolve(),
  ]);

  return new Response(null, { status: 200 });
}

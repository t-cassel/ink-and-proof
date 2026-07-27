import { createClient } from "@/lib/supabase/server";
import { computeTier } from "@/lib/proof/computeTier";
import { resolveTier } from "@/lib/proof/resolveTier";
import { signProof, type CanonicalProof } from "@/lib/proof/sign";
import { countWords, isValidTiptapDoc } from "@/lib/content-utils";
import { TIER_LABELS, TIER_DEFINITIONS } from "@/lib/proof/format";
import { sendEmail } from "@/lib/email/resend";
import ProofCreatedEmail from "@/lib/email/templates/ProofCreatedEmail";
import { render } from "@react-email/render";
import type { JSONContent } from "@tiptap/react";
import { getEntitlement } from "@/lib/entitlement";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://inkandproof.com";

interface CreateProofPayload {
  draftId: string;
  aiDisclosure: {
    research: boolean;
    factcheck: boolean;
    editing: boolean;
    drafting: boolean;
  };
  largePasteContext: string | null;
}

export async function POST(req: Request) {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const entitlement = await getEntitlement(supabase, user.id);
    if (!entitlement.unlimited && entitlement.freeProofsRemaining <= 0) {
      return Response.json(
        { error: "You've used your 3 free proofs. Upgrade to Pro, or join your institution's plan, for unlimited proofs." },
        { status: 403 }
      );
    }

    let body: CreateProofPayload;
    try {
      body = await req.json();
    } catch {
      return Response.json({ error: "Invalid JSON" }, { status: 400 });
    }

    const { draftId, aiDisclosure, largePasteContext } = body;
    if (!draftId) return Response.json({ error: "draftId required" }, { status: 400 });

    const [
      { data: draft },
      { data: sessionRows },
      { data: pasteRows },
    ] = await Promise.all([
      supabase
        .from("drafts")
        .select("title, content")
        .eq("id", draftId)
        .eq("user_id", user.id)
        .single(),
      supabase
        .from("sessions")
        .select("duration_seconds, word_count_end, edits_removed")
        .eq("draft_id", draftId)
        .not("ended_at", "is", null),
      supabase
        .from("paste_events")
        .select("pasted_length")
        .eq("draft_id", draftId),
    ]);

    if (!draft) return Response.json({ error: "Draft not found" }, { status: 404 });

    type SessionRow = { duration_seconds: number | null; word_count_end: number | null; edits_removed: number | null };
    const sessions = (sessionRows ?? []) as SessionRow[];

    const sessionCount = sessions.length;
    const totalDurationSeconds = sessions.reduce((sum, s) => sum + (s.duration_seconds ?? 0), 0);
    const totalEditsRemoved = sessions.reduce((sum, s) => sum + (s.edits_removed ?? 0), 0);
    const maxPastedLength = (pasteRows ?? []).reduce(
      (max, p) => Math.max(max, (p as { pasted_length: number }).pasted_length),
      0
    );

    const wordCountFromSessions = sessions.reduce((max, s) => Math.max(max, s.word_count_end ?? 0), 0);
    const wordCount =
      wordCountFromSessions > 0
        ? wordCountFromSessions
        : isValidTiptapDoc(draft.content)
        ? countWords(draft.content as JSONContent)
        : 0;

    const { tier, editDensity, pasteFlag } = computeTier({
      sessionCount,
      totalDurationSeconds,
      totalEditsRemoved,
      maxPastedLength,
      wordCount,
    });

    const resolvedPasteContext = pasteFlag.triggered ? largePasteContext : null;

    // Reconcile the behavioral tier with the author's AI disclosure. computeTier
    // only yields "Human-Written"/"Human-Directed"; resolveTier folds in the
    // disclosure (research/editing → ai_* tiers, drafting → human_directed) to
    // produce the single tier value we both sign and store, so the persisted
    // tier can never contradict the disclosed AI use.
    const dbTier = resolveTier(tier, aiDisclosure);

    const now = new Date().toISOString();
    const id = crypto.randomUUID();
    const publicId = crypto.randomUUID();

    const displayName =
      (user.user_metadata?.full_name as string | undefined) ||
      (user.user_metadata?.name as string | undefined) ||
      user.email ||
      "Anonymous";

    const aiDisclosureWithPaste = {
      ...aiDisclosure,
      large_paste_context: resolvedPasteContext,
    };

    const canonicalProof: CanonicalProof = {
      ai_disclosure: aiDisclosureWithPaste,
      created_at: now,
      edit_density: editDensity,
      id,
      large_paste_context: resolvedPasteContext,
      methodology_version: "1.1",
      public_id: publicId,
      session_count: sessionCount,
      tier: dbTier,
      title: draft.title ?? "Untitled",
      total_duration_seconds: totalDurationSeconds,
      user_display_name: displayName,
    };

    let signature: string;
    try {
      signature = signProof(canonicalProof);
    } catch (err) {
      console.error("[proofs/create] signing failed:", err);
      return Response.json({ error: "Couldn't generate your proof. Please try again." }, { status: 500 });
    }

    const proofInsertPayload = {
      id,
      public_id: publicId,
      draft_id: draftId,
      user_id: user.id,
      created_at: now,
      title: draft.title ?? "Untitled",
      tier: dbTier,
      session_count: sessionCount,
      total_duration_seconds: totalDurationSeconds,
      edit_density: editDensity,
      methodology_version: "1.1",
      ai_disclosure: aiDisclosureWithPaste,
      signature,
    };
    console.log("[proofs/create] inserting proof payload:", JSON.stringify(proofInsertPayload, null, 2));

    const { error: insertError } = await supabase.from("proofs").insert(proofInsertPayload);

    if (insertError) {
      console.error("[proofs/create] insert error (full):", JSON.stringify(insertError, null, 2));
      return Response.json({ error: "Failed to save proof" }, { status: 500 });
    }

    await Promise.all([
      supabase.rpc("increment_proofs_total", { p_user_id: user.id }),
      supabase
        .from("drafts")
        .update({ status: "finalized" })
        .eq("id", draftId)
        .eq("user_id", user.id),
    ]);

    // Send proof created email (non-blocking).
    if (user.email) {
      const tierLabel = TIER_LABELS[dbTier] ?? tier;
      const tierDefinition = TIER_DEFINITIONS[dbTier] ?? "";
      render(
        <ProofCreatedEmail
          title={draft.title ?? "Untitled"}
          tierLabel={tierLabel}
          tierDefinition={tierDefinition}
          proofUrl={`${SITE_URL}/p/${publicId}`}
        />
      )
        .then((html) =>
          sendEmail({
            to: user.email!,
            subject: `Your proof is ready — ${draft.title ?? "Untitled"}`,
            html,
          })
        )
        .catch((err) => console.error("[proofs/create] Failed to send proof email:", err));
    }

    return Response.json({ publicId });
  } catch (error) {
    console.error("Proof create error:", error);
    return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
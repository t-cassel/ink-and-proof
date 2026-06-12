import { randomUUID } from "crypto";
import { createClient } from "@/lib/supabase/server";
import { textToTiptapDoc } from "@/lib/content-utils";
import { synthesizeSessions } from "@/lib/import/synthesizeSessions";
import {
  blocksToTiptapDoc,
  extForMime,
  type ImportBlock,
} from "@/lib/import/htmlDocToTiptap";

export const maxDuration = 60;

interface MutationEvent {
  type: "insert" | "delete";
  index: number;
  text?: string;
  length?: number;
  ts: number;
  sessionId?: string | null;
}

interface ImportBody {
  googleDocId: string;
  googleDocUrl: string;
  googleAccountEmail?: string | null;
  documentTitle: string;
  mutations: MutationEvent[];
  scrapedTextHash: string;
  reconstructedTextHash: string;
  scrapedText?: string;
  reconstructedText?: string;
  provenance?: string;
  hasGranularHistory?: boolean;
  truncated?: boolean;
  originalMutationCount?: number;
  // Structured body parsed from the Google Docs HTML export (carries images +
  // headings/lists). Optional — absent for legacy/fallback text-only imports.
  blocks?: ImportBlock[];
  images?: { ref: number; mime: string; dataB64: string }[];
}

export async function POST(req: Request) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  let body: ImportBody;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const {
    googleDocId,
    googleDocUrl,
    documentTitle,
    mutations,
    scrapedTextHash,
    reconstructedTextHash,
  } = body;

  if (!googleDocId || !googleDocUrl || !documentTitle) {
    return Response.json({ error: "Missing required fields: googleDocId, googleDocUrl, documentTitle" }, { status: 400 });
  }
  if (!Array.isArray(mutations)) {
    return Response.json({ error: "mutations must be an array" }, { status: 400 });
  }
  if (!scrapedTextHash || !reconstructedTextHash) {
    return Response.json({ error: "Missing required fields: scrapedTextHash, reconstructedTextHash" }, { status: 400 });
  }

  // Build the draft body from the imported document text. Prefer the scraped
  // (rendered) text, which is the most faithful to what the author saw; fall
  // back to the text reconstructed from the changelog.
  const documentText =
    typeof body.scrapedText === "string" && body.scrapedText.trim().length > 0
      ? body.scrapedText
      : body.reconstructedText ?? "";
  const content = textToTiptapDoc(documentText);

  // Create the draft record
  const { data: draft, error: draftErr } = await supabase
    .from("drafts")
    .insert({
      user_id: user.id,
      title: documentTitle,
      content,
      status: "imported",
    })
    .select("id")
    .single();

  if (draftErr || !draft) {
    console.error("[import/google-docs] Draft insert error:", draftErr);
    return Response.json({ error: "Failed to create draft" }, { status: 500 });
  }

  // If the extension parsed the Google Docs HTML export into structured blocks,
  // rebuild the draft body from them — this is what carries images (and real
  // headings/lists) rather than the flat text fallback used above. Images are
  // uploaded to the same private `draft-images` bucket the live editor uses,
  // under {user_id}/{draft_id}/..., so RLS and signed-URL resolution work
  // identically. Best-effort: any failure leaves the text draft intact.
  if (Array.isArray(body.blocks) && body.blocks.length > 0) {
    try {
      const refToPath = new Map<number, string>();
      const images = Array.isArray(body.images) ? body.images : [];

      for (const img of images) {
        if (!img || typeof img.dataB64 !== "string" || typeof img.ref !== "number") continue;
        const mime = typeof img.mime === "string" ? img.mime : "image/png";
        if (!mime.startsWith("image/")) continue;

        const bytes = Buffer.from(img.dataB64, "base64");
        if (bytes.length === 0 || bytes.length > 10 * 1024 * 1024) continue;

        const storagePath = `${user.id}/${draft.id}/${randomUUID()}.${extForMime(mime)}`;
        const { error: upErr } = await supabase.storage
          .from("draft-images")
          .upload(storagePath, bytes, { contentType: mime, upsert: false });
        if (upErr) {
          console.error("[import/google-docs] Image upload error:", upErr.message);
          continue;
        }
        refToPath.set(img.ref, storagePath);
      }

      const richContent = blocksToTiptapDoc(body.blocks, refToPath);
      const { error: updErr } = await supabase
        .from("drafts")
        .update({ content: richContent })
        .eq("id", draft.id)
        .eq("user_id", user.id);
      if (updErr) {
        console.error("[import/google-docs] Rich content update error:", updErr.message);
      }
    } catch (e) {
      console.error("[import/google-docs] Block import failed:", e);
    }
  }

  // Record import provenance
  const { data: provenance, error: provErr } = await supabase
    .from("import_provenance")
    .insert({
      draft_id: draft.id,
      user_id: user.id,
      source: "google_docs",
      google_doc_id: googleDocId,
      google_doc_url: googleDocUrl,
      google_account_email: body.googleAccountEmail ?? null,
      raw_changelog: mutations,
      reconstructed_text_hash: reconstructedTextHash,
      scraped_text_hash: scrapedTextHash,
      reconciled: scrapedTextHash === reconstructedTextHash,
      typing_features: {
        provenance: body.provenance ?? "granular",
        has_granular_history: body.hasGranularHistory ?? true,
        mutation_count: mutations.length,
        ...(body.truncated
          ? {
              truncated: true,
              original_mutation_count: body.originalMutationCount ?? mutations.length,
              stored_mutation_count: mutations.length,
            }
          : {}),
      },
    })
    .select("id")
    .single();

  if (provErr || !provenance) {
    console.error("[import/google-docs] Provenance insert error:", provErr);
    // Best-effort cleanup — don't leave an orphaned draft
    await supabase.from("drafts").delete().eq("id", draft.id).eq("user_id", user.id);
    return Response.json({ error: "Failed to record import provenance" }, { status: 500 });
  }

  // Translate the changelog into sessions + paste_events so the imported draft
  // can be proofed exactly like a natively written one. Best-effort: a failure
  // here must not fail the import (the draft + provenance already succeeded).
  try {
    const { sessions: synthSessions, pastes: synthPastes } = synthesizeSessions(mutations);

    if (synthSessions.length > 0) {
      const { data: sessionRows, error: sessErr } = await supabase
        .from("sessions")
        .insert(
          synthSessions.map((s) => ({ ...s, draft_id: draft.id, user_id: user.id }))
        )
        .select("id");

      if (sessErr) {
        console.error("[import/google-docs] Session synthesis insert error:", sessErr);
      } else if (sessionRows && synthPastes.length > 0) {
        // PostgREST returns inserted rows in input order, so session_index lines
        // up with sessionRows.
        const pasteRows = synthPastes.map((p) => ({
          draft_id: draft.id,
          user_id: user.id,
          session_id: sessionRows[p.session_index]?.id ?? null,
          pasted_length: p.pasted_length,
          created_at: p.created_at,
        }));
        const { error: pasteErr } = await supabase.from("paste_events").insert(pasteRows);
        if (pasteErr) {
          console.error("[import/google-docs] Paste events insert error:", pasteErr);
        }
      }
    }
  } catch (e) {
    console.error("[import/google-docs] Session synthesis failed:", e);
  }

  return Response.json({
    ok: true,
    draftId: draft.id,
    importProvenanceId: provenance.id,
  });
}

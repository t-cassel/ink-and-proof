import { createClient } from "@/lib/supabase/server";
import { textToTiptapDoc } from "@/lib/content-utils";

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

  return Response.json({
    ok: true,
    draftId: draft.id,
    importProvenanceId: provenance.id,
  });
}

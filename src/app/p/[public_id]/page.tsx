import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyProof } from "@/lib/proof/verify";
import type { CanonicalProof } from "@/lib/proof/sign";

interface Props {
  params: { public_id: string };
}

interface AiDisclosure {
  research: boolean;
  factcheck: boolean;
  editing: boolean;
  drafting: boolean;
  large_paste_context?: string | null;
}

export default async function ProofReceiptPage({ params }: Props) {
  const supabase = createClient();

  const { data: proof } = await supabase
    .from("proofs")
    .select(
      "id, public_id, title, tier, session_count, total_duration_seconds, edit_density, methodology_version, ai_disclosure, created_at, signature"
    )
    .eq("public_id", params.public_id)
    .single();

  if (!proof) notFound();

  const disclosure = proof.ai_disclosure as AiDisclosure | null;
  const largePasteContext = disclosure?.large_paste_context ?? null;

  const canonicalProof: CanonicalProof = {
    ai_disclosure: proof.ai_disclosure,
    created_at: proof.created_at,
    edit_density: proof.edit_density as number | null,
    id: proof.id,
    large_paste_context: largePasteContext,
    methodology_version: proof.methodology_version,
    public_id: proof.public_id,
    session_count: proof.session_count,
    tier: proof.tier,
    title: proof.title,
    total_duration_seconds: proof.total_duration_seconds,
    user_display_name: "",
  };

  let signatureValid = false;
  try {
    signatureValid = verifyProof(canonicalProof, proof.signature);
  } catch {
    // Verification fails gracefully if key env var is missing in some environments.
  }

  const createdAt = new Date(proof.created_at).toLocaleDateString([], {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const aiItems = [
    disclosure?.research && "research",
    disclosure?.factcheck && "fact-checking",
    disclosure?.editing && "editing",
    disclosure?.drafting && "drafting",
  ].filter(Boolean) as string[];

  const totalMinutes = Math.round((proof.total_duration_seconds ?? 0) / 60);

  return (
    <main className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto px-6 py-16">
        {/* Title */}
        <h1
          className="text-2xl font-semibold tracking-tight mb-1"
          style={{ fontFamily: "var(--font-lora), Georgia, serif" }}
        >
          {proof.title}
        </h1>
        <p className="text-sm text-muted-foreground mb-10">{createdAt}</p>

        {/* Tier badge */}
        <div className="mb-8">
          <span className="inline-block rounded-md border border-border px-3 py-1 text-xs font-medium tracking-wide uppercase">
            {proof.tier}
          </span>
        </div>

        {/* Provenance section */}
        <section className="space-y-4 text-sm text-muted-foreground leading-relaxed">
          <p>Finalized on {createdAt}.</p>

          <p>
            Written across{" "}
            <span className="text-foreground">{proof.session_count}</span>{" "}
            {proof.session_count === 1 ? "session" : "sessions"} totaling{" "}
            <span className="text-foreground">{totalMinutes}</span> minutes.
            {proof.edit_density !== null && (
              <>
                {" "}
                Edit density:{" "}
                <span className="text-foreground">
                  {Math.round((proof.edit_density as number) * 100)}%
                </span>
                .
              </>
            )}
          </p>

          {aiItems.length > 0 ? (
            <p>
              The author disclosed AI assistance for:{" "}
              <span className="text-foreground">{aiItems.join(", ")}</span>.
            </p>
          ) : (
            <p>No AI assistance was disclosed by the author.</p>
          )}

          {largePasteContext === null ? null : largePasteContext === "no_explanation_provided" ? (
            <p>
              A paste event exceeding 20% of the draft word count was detected. No explanation was
              provided by the author.
            </p>
          ) : (
            <p>The author noted a large paste event: {largePasteContext}</p>
          )}

          <p className="text-xs mt-6 pt-4 border-t border-border">
            Methodology version {proof.methodology_version} ·{" "}
            {signatureValid ? (
              <span className="text-foreground">Signature verified</span>
            ) : (
              <span>Signature not verified</span>
            )}{" "}
            · Proof ID {proof.id}
          </p>
        </section>
      </div>
    </main>
  );
}

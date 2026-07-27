// One-off remediation for proofs whose `tier` was persisted purely from
// behavioral signals, ignoring the author's AI disclosure (fixed going forward
// in src/app/api/proofs/create/route.tsx via resolveTier).
//
// Only `written_by_hand` rows can be wrong: under the old code, "Human-Written"
// always mapped to written_by_hand regardless of disclosure, and "Human-Directed"
// always mapped to human_directed. So every affected row had behavioral tier
// "Human-Written"; we re-resolve it against its disclosure, then re-sign so the
// /verify page's offline check still passes for the corrected canonical object.
//
// The canonical object is reconstructed EXACTLY as src/app/verify/[public_id]/page.tsx
// builds it (that is the documented verifier), so the regenerated signature
// validates against the published public key.
//
// Usage (dry run — prints changes, writes nothing):
//   node --env-file=.env.local scripts/backfill-tier-from-disclosure.mjs
// Apply for real:
//   APPLY=1 node --env-file=.env.local scripts/backfill-tier-from-disclosure.mjs
//
// Requires: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, PROOF_SIGNING_PRIVATE_KEY

import { createClient } from "@supabase/supabase-js";
import { createPrivateKey, sign } from "node:crypto";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const PRIVATE_KEY_B64 = process.env.PROOF_SIGNING_PRIVATE_KEY;
const APPLY = process.env.APPLY === "1";

for (const [name, val] of Object.entries({
  NEXT_PUBLIC_SUPABASE_URL: SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY: SERVICE_ROLE_KEY,
  PROOF_SIGNING_PRIVATE_KEY: PRIVATE_KEY_B64,
})) {
  if (!val) {
    console.error(`Missing required env var: ${name}`);
    process.exit(1);
  }
}

// --- mirrors src/lib/proof/resolveTier.ts (behavioral is always "Human-Written" here) ---
function resolveTier(behavioral, d) {
  if (d.drafting) return "human_directed";
  if (behavioral === "Human-Directed") return "human_directed";
  if (d.editing) return "ai_editing";
  if (d.research || d.factcheck) return "ai_research";
  return "written_by_hand";
}

// --- mirrors src/lib/proof/sign.ts ---
const CANONICAL_KEYS = [
  "ai_disclosure",
  "created_at",
  "edit_density",
  "id",
  "large_paste_context",
  "methodology_version",
  "public_id",
  "session_count",
  "tier",
  "title",
  "total_duration_seconds",
  "user_display_name",
];

function canonicalize(proof) {
  const ordered = {};
  for (const key of CANONICAL_KEYS) ordered[key] = proof[key];
  return JSON.stringify(ordered);
}

function signProof(proof) {
  const privateKey = createPrivateKey({
    key: Buffer.from(PRIVATE_KEY_B64, "base64"),
    format: "der",
    type: "pkcs8",
  });
  return sign(null, Buffer.from(canonicalize(proof), "utf8"), privateKey).toString("base64");
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});

async function main() {
  console.log(APPLY ? "APPLY mode — writing changes.\n" : "DRY RUN — no writes. Set APPLY=1 to apply.\n");

  // Pull all written_by_hand proofs (the only tier the bug could have mislabeled).
  const proofs = [];
  const pageSize = 1000;
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase
      .from("proofs")
      .select(
        "id, public_id, user_id, title, tier, session_count, total_duration_seconds, edit_density, methodology_version, ai_disclosure, created_at, signature"
      )
      .eq("tier", "written_by_hand")
      .range(from, from + pageSize - 1);
    if (error) throw error;
    proofs.push(...data);
    if (data.length < pageSize) break;
  }

  // Resolve display names the same way /verify does (profiles.display_name ?? "").
  const userIds = [...new Set(proofs.map((p) => p.user_id))];
  const displayNames = new Map();
  for (let i = 0; i < userIds.length; i += 1000) {
    const chunk = userIds.slice(i, i + 1000);
    const { data, error } = await supabase
      .from("profiles")
      .select("id, display_name")
      .in("id", chunk);
    if (error) throw error;
    for (const row of data) displayNames.set(row.id, row.display_name ?? "");
  }

  let changed = 0;
  for (const proof of proofs) {
    const disclosure = proof.ai_disclosure ?? {};
    const newTier = resolveTier("Human-Written", disclosure);
    if (newTier === "written_by_hand") continue; // no AI disclosed → already correct

    const largePasteContext =
      typeof disclosure.large_paste_context === "string" ? disclosure.large_paste_context : null;

    const canonical = {
      ai_disclosure: proof.ai_disclosure,
      created_at: proof.created_at,
      edit_density: proof.edit_density != null ? Number(proof.edit_density) : null,
      id: proof.id,
      large_paste_context: largePasteContext,
      methodology_version: proof.methodology_version,
      public_id: proof.public_id,
      session_count: proof.session_count,
      tier: newTier,
      title: proof.title,
      total_duration_seconds: proof.total_duration_seconds,
      user_display_name: displayNames.get(proof.user_id) ?? "",
    };
    const newSignature = signProof(canonical);

    changed++;
    console.log(`${proof.public_id}: written_by_hand → ${newTier}`);

    if (APPLY) {
      const { error } = await supabase
        .from("proofs")
        .update({ tier: newTier, signature: newSignature })
        .eq("id", proof.id);
      if (error) {
        console.error(`  ✗ update failed for ${proof.public_id}:`, error.message);
        process.exitCode = 1;
      }
    }
  }

  console.log(
    `\nScanned ${proofs.length} written_by_hand proofs; ${changed} ${APPLY ? "updated" : "would change"}.`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

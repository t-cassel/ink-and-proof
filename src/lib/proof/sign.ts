import { createPrivateKey, sign } from "crypto";

export interface CanonicalProof {
  ai_disclosure: unknown;
  created_at: string;
  edit_density: number | null;
  id: string;
  large_paste_context: string | null;
  methodology_version: string;
  public_id: string;
  session_count: number;
  tier: string;
  title: string;
  total_duration_seconds: number;
  user_display_name: string;
}

const CANONICAL_KEYS: (keyof CanonicalProof)[] = [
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

export function canonicalize(proof: CanonicalProof): string {
  const ordered: Record<string, unknown> = {};
  for (const key of CANONICAL_KEYS) {
    ordered[key] = proof[key];
  }
  return JSON.stringify(ordered);
}

export function signProof(proof: CanonicalProof): string {
  const privateKeyB64 = process.env.PROOF_SIGNING_PRIVATE_KEY;
  if (!privateKeyB64) throw new Error("PROOF_SIGNING_PRIVATE_KEY is not set");

  const keyDer = Buffer.from(privateKeyB64, "base64");
  const privateKey = createPrivateKey({ key: keyDer, format: "der", type: "pkcs8" });

  const payload = Buffer.from(canonicalize(proof), "utf8");
  const signature = sign(null, payload, privateKey);
  return signature.toString("base64");
}

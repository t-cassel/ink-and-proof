import { createPublicKey, verify } from "crypto";
import { canonicalize, type CanonicalProof } from "./sign";

export function verifyProof(proof: CanonicalProof, signatureB64: string): boolean {
  const publicKeyB64 = process.env.PROOF_SIGNING_PUBLIC_KEY;
  if (!publicKeyB64) throw new Error("PROOF_SIGNING_PUBLIC_KEY is not set");

  const keyDer = Buffer.from(publicKeyB64, "base64");
  const publicKey = createPublicKey({ key: keyDer, format: "der", type: "spki" });

  const payload = Buffer.from(canonicalize(proof), "utf8");
  const signature = Buffer.from(signatureB64, "base64");
  return verify(null, payload, publicKey, signature);
}

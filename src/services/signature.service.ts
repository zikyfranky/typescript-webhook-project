import { createHash } from "node:crypto";

/** Hash the provider signature so the raw credential is never used as a database key. */
export function hashSignature(signature: string): string {
  return createHash("sha256").update(signature, "utf8").digest("hex");
}

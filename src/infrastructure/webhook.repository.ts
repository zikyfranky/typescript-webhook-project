import { HandleResult, ProviderEvent, Store } from "../domain/webhook.js";
import { hashSignature } from "../services/signature.service.js";

/**
 * Assumes the HTTP adapter has already verified the provider's HMAC signature.
 * In production, persist the idempotency insert and payment transition atomically.
 */
export function handleWebhook(
  event: ProviderEvent,
  verifiedSignature: string,
  store: Store,
): HandleResult {
  const signatureHash = hashSignature(verifiedSignature);

  // Idempotency answers: "Have I processed this exact signed delivery?"
  if (store.hasProcessed(signatureHash)) {
    return { outcome: "duplicate", signatureHash };
  }

  return {
    outcome: "updated",
    payment: {
      id: "",
      merchantReference: "string",
      amountMinor: 0,
      currency: "NGN",
      state: "succeeded",
    },
    signatureHash: "",
  };
}

import { Anomaly } from "../domain/anomaly.js";
import { Payment } from "../domain/payment.js";
import {
  HandleResult,
  PaymentState,
  ProviderEvent,
  Store,
} from "../domain/webhook.js";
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

  // Check for matching payments and update their state. In production, this should be done in a transaction.
  const matches = store.findPayments({
    merchantReference: event.data.merchantReference,
    amountMinor: event.data.amountMinor,
    currency: event.data.currency,
  });

  if (matches.length !== 1) {
    const anomaly: Anomaly =
      matches.length === 0
        ? {
            kind: "no_matching_payment",
            eventId: event.eventId,
            message: "No payment matches reference, amount, and currency.",
          }
        : {
            kind: "ambiguous_payment",
            eventId: event.eventId,
            message: `Expected one payment; found ${matches.length}.`,
          };
    store.recordAnomaly(anomaly);
    store.markProcessed(signatureHash);
    return { outcome: "anomaly", anomaly, signatureHash };
  }

  const payment = matches[0]!;
  const incomingState: Exclude<PaymentState, "pending"> =
    event.type === "payment.succeeded" ? "succeeded" : "failed";

  // State correctness is separate from delivery idempotency. A fresh signature
  // can still describe an impossible transition; make that visible, don't swallow it.
  if (payment.state !== "pending") {
    const anomaly: Anomaly = {
      kind: "invalid_state_transition",
      eventId: event.eventId,
      paymentId: payment.id,
      currentState: payment.state,
      incomingState,
      message: `Refusing transition from ${payment.state} to ${incomingState}.`,
    };
    store.recordAnomaly(anomaly);
    store.markProcessed(signatureHash);
    return { outcome: "anomaly", anomaly, signatureHash };
  }

  const updated: Payment = { ...payment, state: incomingState };
  store.savePayment(updated);
  store.markProcessed(signatureHash);
  return { outcome: "updated", payment: updated, signatureHash };
}

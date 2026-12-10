import test from "node:test";
import assert from "node:assert/strict";
import { Payment } from "../src/domain/payment.js";
import { ProviderEvent } from "../src/domain/webhook.js";
import { handleWebhook } from "../src/infrastructure/webhook.repository.js";
import { MemoryStore } from "../src/infrastructure/webhook-memory.repository.js";
import { hashSignature } from "../src/services/signature.service.js";

const test_payment: Payment = {
  id: "pay_123",
  merchantReference: "order_456",
  amountMinor: 125000,
  currency: "NGN",
  state: "pending",
};
const test_event: ProviderEvent = {
  eventId: "evt_1",
  type: "payment.succeeded",
  data: {
    merchantReference: "order_456",
    amountMinor: 125000,
    currency: "NGN",
  },
};

test("deduplicates an exact signed delivery", () => {
  const store = new MemoryStore([test_payment]);
  const first = handleWebhook(test_event, "signature-A", store);
  const replay = handleWebhook(test_event, "signature-A", store);
  assert.equal(first.outcome, "updated");
  assert.equal(replay.outcome, "duplicate");
  assert.equal(store.payments[0]?.state, "succeeded");
  assert.equal(hashSignature("signature-A").length, 64);
});

test("correlates using reference, amount, and currency together", () => {
  const store = new MemoryStore([test_payment]);
  const wrongAmount: ProviderEvent = {
    ...test_event,
    data: { ...test_event.data, amountMinor: 1 },
  };
  const result = handleWebhook(wrongAmount, "signature-B", store);
  assert.equal(result.outcome, "anomaly");
  if (result.outcome === "anomaly")
    assert.equal(result.anomaly.kind, "no_matching_payment");
  assert.equal(store.payments[0]?.state, "pending");
});

test("flags a conflicting fresh event instead of swallowing it", () => {
  const alreadyPaid = { ...test_payment, state: "succeeded" as const };
  const conflicting: ProviderEvent = {
    ...test_event,
    eventId: "evt_2",
    type: "payment.failed",
  };
  const store = new MemoryStore([alreadyPaid]);
  const result = handleWebhook(conflicting, "different-signature", store);
  assert.equal(result.outcome, "anomaly");
  assert.equal(store.anomalies[0]?.kind, "invalid_state_transition");
  assert.equal(store.payments[0]?.state, "succeeded");
});

test("flags ambiguous correlation", () => {
  const store = new MemoryStore([
    test_payment,
    { ...test_payment, id: "pay_456" },
  ]);
  const result = handleWebhook(test_event, "signature-C", store);
  assert.equal(result.outcome, "anomaly");
  assert.equal(store.anomalies[0]?.kind, "ambiguous_payment");
});

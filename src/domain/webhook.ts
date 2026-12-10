import { createHash } from "node:crypto";
import type { Payment } from "./payment.ts";
import type { Anomaly } from "./anomaly.ts";

export type Currency = "NGN" | "USD";
export type ProviderStatus = "payment.succeeded" | "payment.failed";
export type PaymentState = "pending" | "succeeded" | "failed";

export interface ProviderEvent {
  eventId: string;
  type: ProviderStatus;
  data: {
    merchantReference: string;
    amountMinor: number;
    currency: Currency;
  };
}

export interface Store {
  hasProcessed(signatureHash: string): boolean;
  markProcessed(signatureHash: string): void;
  findPayments(
    criteria: Pick<Payment, "merchantReference" | "amountMinor" | "currency">,
  ): Payment[];
  savePayment(payment: Payment): void;
  recordAnomaly(anomaly: Anomaly): void;
}

export type HandleResult =
  | { outcome: "duplicate"; signatureHash: string }
  | { outcome: "updated"; payment: Payment; signatureHash: string }
  | { outcome: "anomaly"; anomaly: Anomaly; signatureHash: string };

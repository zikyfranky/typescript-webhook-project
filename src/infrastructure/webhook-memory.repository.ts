import type { Store } from "../domain/webhook.js";
import type { Anomaly } from "../domain/anomaly.js";
import type { Payment } from "../domain/payment.js";

/** Test/demo adapter only. Replace with a transactional database implementation. */
export class MemoryStore implements Store {
  readonly processed = new Set<string>();
  readonly payments: Payment[];
  readonly anomalies: Anomaly[] = [];

  constructor(payments: Payment[] = []) {
    this.payments = payments.map((payment) => ({ ...payment }));
  }

  hasProcessed(signatureHash: string): boolean {
    return this.processed.has(signatureHash);
  }
  markProcessed(signatureHash: string): void {
    this.processed.add(signatureHash);
  }

  findPayments(
    criteria: Pick<Payment, "merchantReference" | "amountMinor" | "currency">,
  ): Payment[] {
    return this.payments.filter(
      (payment) =>
        payment.merchantReference === criteria.merchantReference &&
        payment.amountMinor === criteria.amountMinor &&
        payment.currency === criteria.currency,
    );
  }

  savePayment(updated: Payment): void {
    const index = this.payments.findIndex(
      (payment) => payment.id === updated.id,
    );
    if (index < 0)
      throw new Error(`Payment ${updated.id} disappeared during update.`);
    this.payments[index] = { ...updated };
  }

  recordAnomaly(anomaly: Anomaly): void {
    this.anomalies.push(anomaly);
  }
}

import type { PaymentState } from "./webhook.ts";

export interface Anomaly {
  kind:
    | "no_matching_payment"
    | "ambiguous_payment"
    | "invalid_state_transition";
  eventId: string;
  message: string;
  paymentId?: string;
  currentState?: PaymentState;
  incomingState?: Exclude<PaymentState, "pending">;
}

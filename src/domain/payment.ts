import type { Currency, PaymentState } from "./webhook.ts";

export interface Payment {
  id: string;
  merchantReference: string;
  amountMinor: number;
  currency: Currency;
  state: PaymentState;
}

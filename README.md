# Typed Webhook Idempotency

A deliberately small TypeScript example of three separate concerns in payment webhooks:

1. **Delivery idempotency:** hash the verified provider signature with SHA-256 and deduplicate on that hash.
2. **Business correlation:** find exactly one payment using *merchant reference + amount + currency*, not a single convenient field.
3. **State validity:** only allow `pending -> succeeded|failed`. A fresh delivery that conflicts with a terminal state creates an explicit anomaly; it is not silently ignored.

## Run

Requires Node.js 20+.

```bash
npm install
npm test
```

## The key distinction

Idempotency asks: **Have I processed this exact delivery?**

State validation asks: **Does this new event make sense given the payment's current state?**

They solve different problems. A duplicate can be safely acknowledged; a new but contradictory event should be recorded and surfaced for investigation.

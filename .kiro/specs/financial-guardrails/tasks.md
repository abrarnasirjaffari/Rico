# Implementation Plan: Rico Financial Guardrails & FinOps Engine

- [x] 1. Implement deterministic budget ceiling and >20% anomaly checks (`src/lib/safety/guardrails.ts`)
- [x] 2. Implement UTC billing-period idempotency keys (`src/lib/safety/billing-period.ts`)
- [x] 3. Implement PostgreSQL `SELECT ... FOR UPDATE` reservation & `NEEDS_RECONCILIATION` fail-closed state (`src/lib/safety/payment-reservation.pg.ts`, `drizzle/pg/0001_payment_reservation_indexes.sql`)
- [x] 4. Enforce two-step `/api/payments/quote` and `/api/payments/execute` HMAC `confirmToken` flow
- [x] 5. Implement Playwright headless Chromium DOM price verification and 30FPS CDP screencast (`src/lib/browser/`, `src/components/RICO-Browser/`)
- [x] 6. Implement 24/7 Price Sentinel (`pg_advisory_xact_lock`) & Telegram/WhatsApp/Slack interactive callbacks (`src/lib/sentinel/`)
- [x] 7. Build Universal MCP Hub (`src/lib/mcp/`) for PayPal, GitHub, Slack, Notion, and Stripe
- [x] 8. Wire static CI guardrails & 6-gate verification (`scripts/ci-guardrails.mjs`, `.github/workflows/ci.yml`)

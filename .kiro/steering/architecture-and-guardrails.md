---
inclusion: always
---

# Rico Architecture & Financial Safety Steering

When generating or modifying code in the Rico monorepo (`src/` and `website/`), enforce these non-negotiable invariants:

1. **Dual Database Parity (SQLite + PostgreSQL):**
   - Never use synchronous SQLite-only Drizzle methods (`.run()`, `.get()`, `.all()`) in production files under `src/`. Always `await` Drizzle queries so PostgreSQL mode (`src/db/postgres.ts`) works identically.
   - Do not commit mutations to `sqlite.db`. Use `npm run test:ci:sqlite` for ephemeral SQLite testing.

2. **Two-Step Guarded Payment Execution:**
   - AI chat tools and UI triggers must never capture funds directly or write raw rows to `/api/transactions`.
   - All user-initiated mandate executions must flow through `/api/payments/quote` (issuing a short-lived HMAC `confirmToken`) and `/api/payments/execute`, backed by `executeAtomicPaymentTransaction` (`src/lib/safety/atomic-transaction.ts`) and `executeReservedPayment` (`src/lib/safety/payment-reservation.pg.ts`).

3. **Zero Type-Safety Suppressions in Critical Paths:**
   - Never use `@ts-ignore`, `@ts-nocheck`, or `@ts-expect-error` inside `src/lib/safety/`, `src/lib/payments/`, `src/lib/paypal/`, `src/lib/auth/`, `src/app/api/payments/`, `src/app/api/paypal/`, or `src/app/api/cron/`.

4. **Price Sentinel & Zero-Knowledge Security:**
   - Background audits (`src/lib/sentinel/price-sentinel.ts`, `src/app/api/cron/sentinel/route.ts`) must never import or invoke payment execution functions.
   - Strictly distinguish `live_browser` Playwright DOM prices from `cache_fallback` baselines.
   - Never expose raw PANs, CVVs, or Supabase session tokens in LLM prompts, logs, or JSON payloads.

5. **Pre-Flight Verification:**
   - Validate edits with `npm run check:guardrails`, `npm run typecheck`, `npm run lint:all`, and `npm run test:ci:sqlite`.

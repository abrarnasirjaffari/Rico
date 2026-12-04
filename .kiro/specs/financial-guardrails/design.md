# Design: Rico Multi-Tier Financial Guardrails

## Architecture
Rico separates probabilistic AI reasoning (`src/lib/gemini/`, `src/lib/deepseek/`) from deterministic payment execution (`src/lib/safety/`, `src/lib/payments/`, `src/lib/paypal/`).

### Guardrail Pipeline
1. **Live DOM Verification (`src/lib/browser/`):** Playwright Chromium extracts checkout pricing tagged with provenance (`live_browser` vs `cache_fallback`).
2. **Tier 1 & Tier 2 Evaluation (`src/lib/safety/guardrails.ts`):**
   - `checkBudgetCeiling(scrapedPrice, budgetCeiling)` enforces `diff <= 0`.
   - `checkPriceAnomaly(scrapedPrice, baselinePrice, 20)` detects jumps `>= 20%`.
3. **Tier 3 Quote Token (`src/app/api/payments/quote/route.ts`, `execute/route.ts`):**
   - Server issues HMAC-SHA256 `confirmToken` signed with `AUTH_SECRET` bound to `ownerId`, `mandateId`, and verified price.
4. **Tier 4 Atomic Reservation (`src/lib/safety/atomic-transaction.ts`, `payment-reservation.pg.ts`, `billing-period.ts`):**
   - Derives `mandatePeriodKey` (`YYYY-MM`, `YYYY-Www`, `YYYY-Qn`, `YYYY`, or `once`).
   - Reserves `PENDING` row inside PostgreSQL transaction with `FOR UPDATE` row lock before calling PayPal Orders v2 (`PayPal-Request-Id`) or Vault v3 backup card rail.
   - On ambiguous 5xx or timeout, marks `NEEDS_RECONCILIATION` and blocks retries.

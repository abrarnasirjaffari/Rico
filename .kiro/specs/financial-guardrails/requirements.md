# Requirements: Rico Multi-Tier Financial Guardrails

## Overview
Rico enables users to delegate recurring SaaS, cloud, and commerce payments to an autonomous agent while mathematically preventing overspending, price-spike surprises, and duplicate charges.

## Requirements

### Requirement 1: Hard Budget Ceiling Enforcement
- **User Story:** As a mandate owner, I want Rico to reject any merchant charge exceeding my authorized `budgetCeiling`, so an AI tool or vendor hike can never overspend my cap.
- **Acceptance Criteria:**
  1. When `scrapedPrice > budgetCeiling` (rounded to 2 decimal places), `evaluateFinancialGuardrails` SHALL return `status: "BLOCKED"` before invoking any payment rail.
  2. Blocked attempts SHALL be recorded in `auditLogs` (`GUARDRAIL_BLOCKED`) and telemetry.

### Requirement 2: Price Spike Anomaly Hold
- **User Story:** As a user, I want Rico to pause recurring charges when a live merchant price jumps by 20% or more over baseline, so I can approve or cancel via web, Telegram, WhatsApp, or Slack.
- **Acceptance Criteria:**
  1. When `live_browser` price exceeds `expectedPrice` by `>= 20%`, Rico SHALL place the mandate in `ANOMALY_HOLD` and require explicit confirmation.
  2. `cache_fallback` baselines SHALL never trigger false anomaly holds during scheduled audits.

### Requirement 3: Two-Step Quote & Confirm Handshake
- **User Story:** As a security-conscious user, I want AI chat tools to generate quotes rather than directly capturing funds.
- **Acceptance Criteria:**
  1. `/api/payments/quote` SHALL verify ownership and guardrails and issue a short-lived HMAC-SHA256 signed `confirmToken`.
  2. `/api/payments/execute` SHALL reject missing, expired, or tampered `confirmToken` payloads.

### Requirement 4: Billing-Period Idempotency & Fail-Closed Reconciliation
- **User Story:** As a finance team, I want concurrent requests or gateway timeouts to never double-charge a mandate within the same billing period.
- **Acceptance Criteria:**
  1. Every mandate charge SHALL compute a deterministic UTC `mandatePeriodKey` (`period:<mandateId>:<label>`).
  2. In PostgreSQL mode, `executeReservedPayment` SHALL acquire `SELECT ... FOR UPDATE`, reserve a `PENDING` row protected by `transactions_mandate_pending_uq`, call PayPal outside the DB lock, and leave ambiguous failures in `NEEDS_RECONCILIATION`.

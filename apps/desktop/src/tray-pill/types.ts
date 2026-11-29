/**
 * Tray Pill & System-Tray Burn Tooltip Types
 * Scoped strictly to apps/desktop/src/tray-pill/
 */

export type SpendStatusState = 'calm' | 'near_limit' | 'hold_required';

export type DisplayMode = 'full' | 'compact' | 'privacy';

export interface SpendMetrics {
  currentBurn: number;
  budgetCeiling: number;
  currency?: string;
  activeMandatesCount: number;
  anomalyHoldsCount: number;
  pendingTransactionsCount?: number;
}

export interface TrayPillOptions {
  mode?: DisplayMode;
  thresholdPercent?: number;
  showStatusEmoji?: boolean;
}

export interface TrayStatusResult {
  title: string;
  tooltip: string;
  status: SpendStatusState;
  burnFormatted: string;
  ceilingFormatted: string;
  burnPercentage: number;
  hasHolds: boolean;
  hasNearLimit: boolean;
}

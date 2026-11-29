import { SpendMetrics, TrayPillOptions, TrayStatusResult, SpendStatusState } from './types';

/**
 * Formats a monetary number with appropriate currency symbol and decimals.
 */
export function formatCurrency(amount: number, currency: string = '$'): string {
  const safeAmount = Number.isFinite(amount) ? Math.max(0, amount) : 0;
  // If whole dollar, format as $142, else with 2 decimals e.g. $142.50
  const isWhole = Math.round(safeAmount) === safeAmount;
  const numStr = isWhole ? safeAmount.toFixed(0) : safeAmount.toFixed(2);
  return `${currency}${numStr}`;
}

/**
 * Calculates current spend threshold state.
 * - 'hold_required': when anomalyHoldsCount > 0
 * - 'near_limit': when currentBurn >= thresholdPercent (default 80%) of budgetCeiling
 * - 'calm': otherwise
 */
export function calculateStatusState(
  metrics: SpendMetrics,
  thresholdPercent: number = 80
): SpendStatusState {
  if (metrics.anomalyHoldsCount > 0) {
    return 'hold_required';
  }

  if (metrics.budgetCeiling > 0) {
    const ratio = (metrics.currentBurn / metrics.budgetCeiling) * 100;
    if (ratio >= thresholdPercent) {
      return 'near_limit';
    }
  }

  return 'calm';
}

/**
 * Formats macOS menu-bar title or compact display pill.
 */
export function formatTrayTitle(
  metrics: SpendMetrics,
  options: TrayPillOptions = {}
): string {
  const { mode = 'full', thresholdPercent = 80, showStatusEmoji = true } = options;
  const status = calculateStatusState(metrics, thresholdPercent);
  const currency = metrics.currency || '$';

  let text = '';

  switch (mode) {
    case 'privacy':
      text = '••••';
      break;
    case 'compact':
      text = formatCurrency(metrics.currentBurn, currency);
      break;
    case 'full':
    default:
      text = `${formatCurrency(metrics.currentBurn, currency)} / ${formatCurrency(metrics.budgetCeiling, currency)}`;
      break;
  }

  if (showStatusEmoji) {
    if (status === 'hold_required') {
      return `⚠️ ${text}`;
    }
    if (status === 'near_limit') {
      return `⚡ ${text}`;
    }
  }

  return text;
}

/**
 * Formats multi-line hover tooltip for Windows, Linux, and macOS system trays.
 */
export function formatTrayTooltip(
  metrics: SpendMetrics,
  options: TrayPillOptions = {}
): string {
  const { thresholdPercent = 80 } = options;
  const status = calculateStatusState(metrics, thresholdPercent);
  const currency = metrics.currency || '$';

  const burn = formatCurrency(metrics.currentBurn, currency);
  const ceiling = formatCurrency(metrics.budgetCeiling, currency);
  const percentage = metrics.budgetCeiling > 0
    ? Math.min(999, Math.round((metrics.currentBurn / metrics.budgetCeiling) * 100))
    : 0;

  const header = status === 'hold_required'
    ? '⚠️ Rico Spend Monitor — Action Required'
    : status === 'near_limit'
      ? '⚡ Rico Spend Monitor — Near Limit'
      : 'Rico Spend Monitor — Calm';

  const burnLine = `Monthly Burn: ${burn} / ${ceiling} (${percentage}%)`;
  const mandatesLine = `Active Mandates: ${metrics.activeMandatesCount} tracked`;

  const holdsLine = metrics.anomalyHoldsCount > 0
    ? `⚠️ Held Payments: ${metrics.anomalyHoldsCount} pending review`
    : 'Held Payments: None (all safe)';

  return `${header}\n${burnLine}\n${mandatesLine}\n${holdsLine}`;
}

/**
 * Unified entry point to compute all status & formatted strings.
 */
export function formatTrayStatus(
  metrics: SpendMetrics,
  options: TrayPillOptions = {}
): TrayStatusResult {
  const { thresholdPercent = 80 } = options;
  const status = calculateStatusState(metrics, thresholdPercent);
  const currency = metrics.currency || '$';
  const burnPercentage = metrics.budgetCeiling > 0
    ? Math.round((metrics.currentBurn / metrics.budgetCeiling) * 100)
    : 0;

  return {
    title: formatTrayTitle(metrics, options),
    tooltip: formatTrayTooltip(metrics, options),
    status,
    burnFormatted: formatCurrency(metrics.currentBurn, currency),
    ceilingFormatted: formatCurrency(metrics.budgetCeiling, currency),
    burnPercentage,
    hasHolds: metrics.anomalyHoldsCount > 0,
    hasNearLimit: status === 'near_limit'
  };
}

/**
 * Monthly Accountant Export Types
 * Scoped strictly to apps/desktop/src/exports/
 */

export interface ExportTransaction {
  id: string;
  date: string; // YYYY-MM-DD
  vendor: string;
  category: string;
  amount: number;
  currency: string;
  isTaxDeductible: boolean;
  status: 'SETTLED' | 'BLOCKED_ANOMALY' | 'REFUNDED';
  receiptUrl?: string;
  notes?: string;
}

export interface MonthlyExportSummary {
  month: string; // YYYY-MM
  totalSpend: number;
  taxDeductibleTotal: number;
  savingsReclaimed: number;
  blockedChargesCount: number;
  currency: string;
  organizationName?: string;
  generatedAt?: string;
}

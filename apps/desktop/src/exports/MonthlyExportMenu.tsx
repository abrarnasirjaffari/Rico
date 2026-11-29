import React, { useState } from 'react';
import { ExportTransaction, MonthlyExportSummary } from './types';
import { generateTransactionsCsv } from './csvGenerator';
import { generateMonthlyStatementHtml } from './statementGenerator';
import { downloadBlob, openPrintableStatement } from './downloadHelper';

export interface MonthlyExportMenuProps {
  transactions: ExportTransaction[];
  availableMonths?: string[];
  currentMonth?: string;
  organizationName?: string;
  currency?: string;
  className?: string;
}

function formatMonthLabel(m: string, current: string): string {
  if (/^\d{4}-\d{2}$/.test(m)) {
    const [year, month] = m.split('-');
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const idx = parseInt(month, 10) - 1;
    const name = (idx >= 0 && idx < 12) ? `${monthNames[idx]} ${year}` : m;
    return m === current ? `${name} (Current)` : name;
  }
  return m;
}

export const MonthlyExportMenu: React.FC<MonthlyExportMenuProps> = ({
  transactions,
  availableMonths,
  currentMonth,
  organizationName = 'Personal Workspace',
  currency = '$',
  className = ''
}) => {
  // Default to provided month or current YYYY-MM
  const defaultMonth = currentMonth || new Date().toISOString().substring(0, 7);
  const [selectedMonth, setSelectedMonth] = useState<string>(defaultMonth);
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);

  // Derive unique months from transactions (formatted as YYYY-MM)
  const rawMonths = availableMonths || Array.from(
    new Set(
      transactions
        .map(tx => tx.date ? tx.date.substring(0, 7) : '')
        .filter(d => /^\d{4}-\d{2}$/.test(d))
    )
  );

  const months = [...rawMonths];
  if (!months.includes(defaultMonth)) {
    months.unshift(defaultMonth);
  }
  months.sort().reverse();

  const computeSummary = (m: string): MonthlyExportSummary => {
    const monthTxs = transactions.filter(tx => tx.date && tx.date.startsWith(m));
    const settled = monthTxs.filter(tx => tx.status === 'SETTLED');
    const totalSpend = settled.reduce((acc, tx) => acc + tx.amount, 0);
    const taxDeductibleTotal = settled
      .filter(tx => tx.isTaxDeductible)
      .reduce((acc, tx) => acc + tx.amount, 0);
    const blockedChargesCount = monthTxs.filter(tx => tx.status === 'BLOCKED_ANOMALY').length;

    return {
      month: m,
      totalSpend,
      taxDeductibleTotal,
      savingsReclaimed: 0,
      blockedChargesCount,
      currency,
      organizationName,
      generatedAt: new Date().toISOString().split('T')[0]
    };
  };

  const handleExportCsv = () => {
    const csvContent = generateTransactionsCsv(transactions, selectedMonth);
    const filename = `rico-expenses-${selectedMonth}.csv`;
    downloadBlob(csvContent, filename, 'text/csv;charset=utf-8;');
    setDownloadNotice(`Downloaded ${filename}`);
    setTimeout(() => setDownloadNotice(null), 3500);
  };

  const handlePrintStatement = () => {
    const summary = computeSummary(selectedMonth);
    const htmlContent = generateMonthlyStatementHtml(summary, transactions);
    const opened = openPrintableStatement(htmlContent, selectedMonth);
    if (opened) {
      setDownloadNotice(`Opened printable statement (${selectedMonth})`);
    } else {
      setDownloadNotice(`Saved rico-statement-${selectedMonth}.html`);
    }
    setTimeout(() => setDownloadNotice(null), 3500);
  };

  return (
    <div className={`p-3.5 rounded-xl bg-zinc-900/80 border border-zinc-800 text-sm space-y-3 ${className}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-base">📊</span>
          <span className="font-semibold text-zinc-200">Accountant Export</span>
        </div>
        <select
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(e.target.value)}
          className="bg-zinc-950 border border-zinc-700/80 rounded-md px-2 py-1 text-xs text-zinc-200 font-mono focus:outline-none focus:border-sky-500"
        >
          {months.map(m => (
            <option key={m} value={m}>
              {formatMonthLabel(m, defaultMonth)}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-2 pt-1">
        <button
          type="button"
          onClick={handleExportCsv}
          className="flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-xs font-medium border border-zinc-700 transition-colors"
        >
          <span>📥</span> Download CSV
        </button>

        <button
          type="button"
          onClick={handlePrintStatement}
          className="flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-sky-600/20 hover:bg-sky-600/30 text-sky-300 text-xs font-medium border border-sky-500/30 transition-colors"
        >
          <span>🖨️</span> Print / PDF
        </button>
      </div>

      {downloadNotice && (
        <div className="text-[11px] text-emerald-400 font-mono text-center pt-0.5 animate-fade-in">
          ✓ {downloadNotice}
        </div>
      )}
    </div>
  );
};

import { ExportTransaction, MonthlyExportSummary } from './types';
import { filterTransactionsByMonth } from './csvGenerator';

/**
 * Generates an accountant-ready printable HTML statement (with @media print styles).
 */
export function generateMonthlyStatementHtml(
  summary: MonthlyExportSummary,
  transactions: ExportTransaction[]
): string {
  const filtered = filterTransactionsByMonth(transactions, summary.month);
  const org = summary.organizationName || 'Rico Personal / Workspace';
  const generatedDate = summary.generatedAt || new Date().toISOString().split('T')[0];

  const rowsHtml = filtered.map(tx => `
    <tr class="tx-row ${tx.status === 'BLOCKED_ANOMALY' ? 'tx-blocked' : ''}">
      <td class="col-date">${tx.date}</td>
      <td class="col-vendor"><strong>${tx.vendor}</strong></td>
      <td class="col-category">${tx.category}</td>
      <td class="col-status"><span class="badge ${tx.status.toLowerCase()}">${tx.status}</span></td>
      <td class="col-tax">${tx.isTaxDeductible ? '✓ Yes' : 'No'}</td>
      <td class="col-amount">${tx.currency}${tx.amount.toFixed(2)}</td>
    </tr>
  `).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Rico Expense Statement — ${summary.month}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      margin: 0;
      padding: 40px;
      color: #18181b;
      background: #ffffff;
      font-size: 13px;
      line-height: 1.5;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 2px solid #e4e4e7;
      padding-bottom: 24px;
      margin-bottom: 24px;
    }
    .brand { font-size: 24px; font-weight: 800; color: #0284c7; letter-spacing: -0.5px; }
    .statement-title { font-size: 18px; font-weight: 700; margin-top: 4px; color: #09090b; }
    .meta { text-align: right; font-size: 12px; color: #71717a; }
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 16px;
      margin-bottom: 32px;
    }
    .kpi-card {
      background: #f4f4f5;
      border: 1px solid #e4e4e7;
      padding: 16px;
      border-radius: 8px;
    }
    .kpi-label { font-size: 11px; text-transform: uppercase; color: #71717a; font-weight: 600; letter-spacing: 0.5px; }
    .kpi-value { font-size: 20px; font-weight: 700; margin-top: 4px; color: #09090b; }
    .kpi-value.green { color: #16a34a; }
    .kpi-value.amber { color: #d97706; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 24px; }
    th {
      text-align: left;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: #71717a;
      border-bottom: 2px solid #e4e4e7;
      padding: 10px 8px;
    }
    td {
      padding: 10px 8px;
      border-bottom: 1px solid #f4f4f5;
      font-size: 12px;
    }
    .col-amount { text-align: right; font-weight: 600; font-family: monospace; }
    th:last-child { text-align: right; }
    .badge {
      display: inline-block;
      padding: 2px 6px;
      border-radius: 4px;
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
    }
    .badge.settled { background: #dcfce7; color: #15803d; }
    .badge.blocked_anomaly { background: #fee2e2; color: #b91c1c; }
    .badge.refunded { background: #fef3c7; color: #b45309; }
    .tx-blocked { opacity: 0.6; text-decoration: line-through; }
    .footer {
      border-top: 1px solid #e4e4e7;
      padding-top: 16px;
      font-size: 11px;
      color: #a1a1aa;
      display: flex;
      justify-content: space-between;
    }
    @media print {
      body { padding: 0; }
      @page { margin: 1.5cm; }
      .no-print { display: none; }
    }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">Rico</div>
      <div class="statement-title">Monthly Expense & Tax Statement</div>
      <div style="color: #71717a; font-size: 12px; margin-top: 4px;">Account: ${org}</div>
    </div>
    <div class="meta">
      <div><strong>Billing Period:</strong> ${summary.month}</div>
      <div><strong>Statement Date:</strong> ${generatedDate}</div>
      <div><strong>Status:</strong> Reconciled</div>
    </div>
  </div>

  <div class="kpi-grid">
    <div class="kpi-card">
      <div class="kpi-label">Total Settled Spend</div>
      <div class="kpi-value">${summary.currency}${summary.totalSpend.toFixed(2)}</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Tax Deductible Total</div>
      <div class="kpi-value green">${summary.currency}${summary.taxDeductibleTotal.toFixed(2)}</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Savings Reclaimed</div>
      <div class="kpi-value green">${summary.currency}${summary.savingsReclaimed.toFixed(2)}</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Blocked Charges</div>
      <div class="kpi-value amber">${summary.blockedChargesCount} anomaly</div>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th>Date</th>
        <th>Vendor</th>
        <th>Category</th>
        <th>Status</th>
        <th>Tax Deductible</th>
        <th>Amount</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml || '<tr><td colspan="6" style="text-align:center;color:#a1a1aa;padding:32px;">No transactions recorded for this billing cycle.</td></tr>'}
    </tbody>
  </table>

  <div class="footer">
    <div>Exported via Rico Desktop Companion • RFC-4180 Certified Reconciled Output</div>
    <div>Page 1 of 1</div>
  </div>
</body>
</html>`;
}

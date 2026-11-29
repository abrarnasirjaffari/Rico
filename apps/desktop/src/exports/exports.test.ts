import assert from 'node:assert';
import {
  escapeCsvCell,
  filterTransactionsByMonth,
  generateTransactionsCsv
} from './csvGenerator';
import { generateMonthlyStatementHtml } from './statementGenerator';
import { ExportTransaction, MonthlyExportSummary } from './types';

console.log('🧪 Running [Desktop] Monthly Accountant Export Unit Tests...\n');

// 1. CSV Cell Escaping & Security Formula Injection Protection
{
  // Basic value
  assert.strictEqual(escapeCsvCell('Vercel Inc.'), 'Vercel Inc.');
  assert.strictEqual(escapeCsvCell(142.5), '142.5');
  assert.strictEqual(escapeCsvCell(null), '');
  assert.strictEqual(escapeCsvCell(undefined), '');

  // RFC-4180 comma, quote, and newline wrapping
  assert.strictEqual(escapeCsvCell('Software, Tools & Subscriptions'), '"Software, Tools & Subscriptions"');
  assert.strictEqual(escapeCsvCell('He said "Hello"'), '"He said ""Hello"""');
  assert.strictEqual(escapeCsvCell('Line1\nLine2'), '"Line1\nLine2"');

  // Security: Formula Injection Mitigation (CWE-1236)
  assert.strictEqual(escapeCsvCell('=SUM(A1:A10)'), "'=SUM(A1:A10)");
  assert.strictEqual(escapeCsvCell('+cmd|/C calc'), "'+cmd|/C calc");
  assert.strictEqual(escapeCsvCell('-2+5'), "'-2+5");
  assert.strictEqual(escapeCsvCell('@SUM'), "'@SUM");
  console.log('  ✓ escapeCsvCell properly handles RFC-4180 escaping and mitigates formula injection');
}

// 2. Monthly Filtering
{
  const txs: ExportTransaction[] = [
    { id: '1', date: '2026-11-01', vendor: 'GitHub', category: 'Dev', amount: 20, currency: '$', isTaxDeductible: true, status: 'SETTLED' },
    { id: '2', date: '2026-11-15', vendor: 'Cursor', category: 'Dev', amount: 20, currency: '$', isTaxDeductible: true, status: 'SETTLED' },
    { id: '3', date: '2026-10-28', vendor: 'AWS', category: 'Hosting', amount: 100, currency: '$', isTaxDeductible: true, status: 'SETTLED' }
  ];

  const nov = filterTransactionsByMonth(txs, '2026-11');
  assert.strictEqual(nov.length, 2);
  assert.strictEqual(nov[0].vendor, 'GitHub');
  assert.strictEqual(nov[1].vendor, 'Cursor');

  const oct = filterTransactionsByMonth(txs, '2026-10');
  assert.strictEqual(oct.length, 1);
  assert.strictEqual(oct[0].vendor, 'AWS');

  const empty = filterTransactionsByMonth(txs, '2026-09');
  assert.strictEqual(empty.length, 0);
  console.log('  ✓ filterTransactionsByMonth isolates matching billing cycles cleanly');
}

// 3. CSV Report Generation & Totals
{
  const txs: ExportTransaction[] = [
    { id: '1', date: '2026-11-02', vendor: 'OpenAI API', category: 'AI', amount: 50, currency: '$', isTaxDeductible: true, status: 'SETTLED', notes: 'API tokens' },
    { id: '2', date: '2026-11-10', vendor: 'Spotify', category: 'Entertainment', amount: 12, currency: '$', isTaxDeductible: false, status: 'SETTLED' },
    { id: '3', date: '2026-11-18', vendor: 'Suspicious Cloud', category: 'Unknown', amount: 199, currency: '$', isTaxDeductible: false, status: 'BLOCKED_ANOMALY', notes: 'Blocked by sentinel' }
  ];

  const csv = generateTransactionsCsv(txs, '2026-11');
  assert.ok(csv.includes('Date,Vendor,Category,Amount,Currency,Tax Deductible,Status,Notes'));
  assert.ok(csv.includes('2026-11-02,OpenAI API,AI,50.00,$,Yes,SETTLED,API tokens'));
  assert.ok(csv.includes('2026-11-10,Spotify,Entertainment,12.00,$,No,SETTLED,'));
  assert.ok(csv.includes('2026-11-18,Suspicious Cloud,Unknown,199.00,$,No,BLOCKED_ANOMALY,Blocked by sentinel'));

  // Totals verification: Settled spend = 50 + 12 = 62.00 (blocked 199 excluded)
  assert.ok(csv.includes('Total Settled Spend,,,62.00,$'));
  // Tax deductible subtotal = 50.00
  assert.ok(csv.includes('Tax Deductible Subtotal,,,50.00,$'));
  console.log('  ✓ generateTransactionsCsv computes settled totals and tax subtotals correctly');
}

// 4. Empty Month Handling
{
  const csv = generateTransactionsCsv([], '2026-12');
  assert.ok(csv.includes('Date,Vendor,Category,Amount,Currency,Tax Deductible,Status,Notes'));
  assert.ok(csv.includes('Total Settled Spend,,,0.00,$'));
  assert.ok(csv.includes('Tax Deductible Subtotal,,,0.00,$'));
  console.log('  ✓ generateTransactionsCsv handles empty months gracefully without errors');
}

// 5. Printable HTML Statement Generation
{
  const summary: MonthlyExportSummary = {
    month: '2026-11',
    totalSpend: 142,
    taxDeductibleTotal: 110,
    savingsReclaimed: 45,
    blockedChargesCount: 1,
    currency: '$',
    organizationName: 'Acme AI Studio'
  };

  const txs: ExportTransaction[] = [
    { id: '1', date: '2026-11-05', vendor: 'Anthropic Claude', category: 'AI Tools', amount: 110, currency: '$', isTaxDeductible: true, status: 'SETTLED' },
    { id: '2', date: '2026-11-12', vendor: 'Shady Billing', category: 'Scam', amount: 300, currency: '$', isTaxDeductible: false, status: 'BLOCKED_ANOMALY' }
  ];

  const html = generateMonthlyStatementHtml(summary, txs);
  assert.ok(html.includes('Rico Expense Statement — 2026-11'));
  assert.ok(html.includes('Acme AI Studio'));
  assert.ok(html.includes('$142.00'));
  assert.ok(html.includes('$110.00'));
  assert.ok(html.includes('$45.00'));
  assert.ok(html.includes('1 anomaly'));
  assert.ok(html.includes('Anthropic Claude'));
  assert.ok(html.includes('@media print'));
  console.log('  ✓ generateMonthlyStatementHtml produces print-ready HTML with KPIs and itemized rows');
  console.log('\n🎉 All [Desktop] Monthly Accountant Export tests passed successfully!');
}

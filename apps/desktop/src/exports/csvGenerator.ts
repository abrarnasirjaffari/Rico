import { ExportTransaction } from './types';

/**
 * Escapes a single CSV cell according to RFC-4180 rules, with security
 * protection against CSV formula injection (DDE attacks).
 */
export function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) {
    return '';
  }

  let str = String(value);

  // Security: Mitigate CSV / Spreadsheet Formula Injection (CWE-1236)
  // If cell begins with formula triggers '=', '+', '-', '@', '\t', '\r', prefix with single quote
  const formulaTriggers = ['=', '+', '-', '@', '\t', '\r'];
  if (formulaTriggers.some(trigger => str.startsWith(trigger))) {
    str = `'${str}`;
  } 

  // RFC-4180 escaping: wrap in quotes if contains comma, quote, or newline
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }

  return str;
}

/**
 * Filters transaction list by target month ('YYYY-MM').
 */
export function filterTransactionsByMonth(
  transactions: ExportTransaction[],
  month: string
): ExportTransaction[] {
  if (!month) return transactions;
  return transactions.filter(tx => tx.date && tx.date.startsWith(month));
}

/**
 * Generates an accountant-ready RFC-4180 compliant CSV string for a given month.
 */
export function generateTransactionsCsv(
  transactions: ExportTransaction[],
  month: string
): string {
  const filtered = filterTransactionsByMonth(transactions, month);

  const headers = [
    'Date',
    'Vendor',
    'Category',
    'Amount',
    'Currency',
    'Tax Deductible',
    'Status',
    'Notes'
  ];

  const lines: string[] = [
    headers.map(escapeCsvCell).join(',')
  ];

  let totalSpend = 0;
  let taxDeductibleSubtotal = 0;
  const currency = filtered[0]?.currency || '$';

  for (const tx of filtered) {
    if (tx.status === 'SETTLED') {
      totalSpend += tx.amount;
      if (tx.isTaxDeductible) {
        taxDeductibleSubtotal += tx.amount;
      }
    }

    const row = [
      tx.date,
      tx.vendor,
      tx.category,
      tx.amount.toFixed(2),
      tx.currency,
      tx.isTaxDeductible ? 'Yes' : 'No',
      tx.status,
      tx.notes || ''
    ];

    lines.push(row.map(escapeCsvCell).join(','));
  }

  // Summary footer rows
  lines.push(''); // Empty line before summary
  lines.push(['Total Settled Spend', '', '', totalSpend.toFixed(2), currency, '', '', ''].map(escapeCsvCell).join(','));
  lines.push(['Tax Deductible Subtotal', '', '', taxDeductibleSubtotal.toFixed(2), currency, '', '', ''].map(escapeCsvCell).join(','));

  return lines.join('\r\n');
}

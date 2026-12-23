// 借单 CSV 导出：UTF-8 BOM + CRLF，Excel 可直接打开；口径与看板共用 rules.js。
import { AS_OF, LOAN_STATE_LABELS, findItem, loanFees, loanState } from "./rules.js";

export const CSV_BOM = "\uFEFF";
export const CSV_EOL = "\r\n";
export const CSV_COLUMNS = ["借单号", "借用人", "剧目用途", "借出日期", "到期日", "借单状态", "在借件数", "借出总件数", "押金合计", "截至统计日应收逾期费", "明细"];

export function csvFilename(asOf = AS_OF) {
  return "clawhunt-8224-loans-" + asOf + ".csv";
}

/** 仅含逗号、双引号、回车或换行的字段需要加引号，内部双引号翻倍。 */
export function csvCell(value) {
  const text = String(value ?? "");
  return /[",\r\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
}

export function csvRows(items, loans, asOf = AS_OF) {
  const rows = [CSV_COLUMNS.slice()];
  const sorted = [...loans].sort((a, b) => a.id.localeCompare(b.id));
  for (const loan of sorted) {
    const fees = loanFees(loan, items, asOf);
    const detail = loan.lines.map((ln) => {
      const item = findItem(items, ln.itemId);
      const qty = ln.qty ?? 1;
      const state = ln.returnedAt ? ln.returnedAt + " 已还" : "未还";
      return ln.itemId + " " + item.name + "×" + qty + "（" + state + "）";
    }).join("；");
    rows.push([
      loan.id, loan.borrower, loan.production, loan.borrowedAt, loan.dueAt,
      LOAN_STATE_LABELS[loanState(loan, asOf)], fees.outstandingCount, fees.totalCount,
      fees.depositTotal, fees.accruedFee, detail
    ]);
  }
  return rows;
}

export function buildCsv(items, loans, asOf = AS_OF) {
  const body = csvRows(items, loans, asOf).map((row) => row.map(csvCell).join(",")).join(CSV_EOL);
  return CSV_BOM + body + CSV_EOL;
}

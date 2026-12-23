// 幕间 · 借还规则（浏览器与 Node 测试共用同一模块）
// 规则版本：v3。统计日固定为 2026-03-16（周一），逾期与看板均相对该日计算。

export const AS_OF = "2026-03-16";
export const DEPOSIT_PERCENT = 30;
export const OVERDUE_PER_DAY = 5;
export const WEEK_WINDOW_DAYS = 7;
export const ITEM_STATUS_LABELS = { available: "可用", onloan: "在借", repair: "维修" };
export const LOAN_STATE_LABELS = { active: "在借", overdue: "逾期", returned: "已归还" };
export const CONDITION_LABELS = { good: "成色良好", fair: "轻微使用痕迹", aged: "明显旧化" };

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86400000;

/** 把 YYYY-MM-DD 解析为 UTC 零点的毫秒数；非法日期或 2026-02-30 这类不存在的日期返回 null。 */
export function parseIsoDate(value) {
  if (typeof value !== "string" || !ISO_DATE.test(value)) return null;
  const [y, m, d] = value.split("-").map(Number);
  const ms = Date.UTC(y, m - 1, d);
  const dt = new Date(ms);
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  return ms;
}

export function isValidDate(value) {
  return parseIsoDate(value) !== null;
}

/** 在给定日期上加若干自然日，返回 YYYY-MM-DD。 */
export function addDays(iso, days) {
  const ms = parseIsoDate(iso);
  if (ms === null) throw new RangeError("日期格式应为 YYYY-MM-DD");
  return new Date(ms + days * DAY_MS).toISOString().slice(0, 10);
}

/** 两个日期相差的自然日数（to − from）；用于逾期天数与账龄。 */
export function diffDays(from, to) {
  const a = parseIsoDate(from);
  const b = parseIsoDate(to);
  if (a === null || b === null) throw new RangeError("日期格式应为 YYYY-MM-DD");
  return Math.round((b - a) / DAY_MS);
}

/** 押金 = 标价 × 30%，向上取整到整元；用整数运算避免浮点误差。 */
export function depositFor(price) {
  if (typeof price !== "number" || !Number.isFinite(price) || price < 0) throw new RangeError("标价必须为非负数值");
  return Math.ceil(price * DEPOSIT_PERCENT / 100);
}

/** 逾期天数：归还日 − 到期日，负数与 0 一律记 0 天（到期日当天归还计 0 天）。 */
export function overdueDays(dueAt, returnedAt) {
  return Math.max(0, diffDays(dueAt, returnedAt));
}

/** 单件逾期费 = ¥5/天 × 逾期天数，封顶为该件押金。 */
export function overdueFee(dueAt, returnedAt, deposit) {
  if (typeof deposit !== "number" || !Number.isFinite(deposit) || deposit < 0) throw new RangeError("押金必须为非负数值");
  return Math.min(deposit, overdueDays(dueAt, returnedAt) * OVERDUE_PER_DAY);
}

export function findItem(items, itemId) {
  const item = items.find((it) => it.id === itemId);
  if (!item) throw new Error("未找到物品：" + itemId);
  return item;
}

export function itemStatus(item, loans) {
  if (item.repair) return "repair";
  const busy = loans.some((loan) => loan.lines.some((ln) => ln.itemId === item.id && ln.returnedAt === null));
  return busy ? "onloan" : "available";
}

export function unreturnedLines(loan) {
  return loan.lines.filter((ln) => ln.returnedAt === null);
}

export function isClosed(loan) {
  return loan.lines.length > 0 && loan.lines.every((ln) => ln.returnedAt !== null);
}

/** 借单尚有未还件时，按统计日计算的逾期天数；已结清记 0。 */
export function loanOverdueDays(loan, asOf = AS_OF) {
  if (isClosed(loan)) return 0;
  return overdueDays(loan.dueAt, asOf);
}

/** 借单展示状态：已归还 / 逾期 / 在借（部分归还但仍未逾期的单仍记在借）。 */
export function loanState(loan, asOf = AS_OF) {
  if (isClosed(loan)) return "returned";
  return loanOverdueDays(loan, asOf) > 0 ? "overdue" : "active";
}

/** 借单费用明细：已还件按实际归还日，未还件按统计日试算；截至统计日应收 = 两者之和。 */
export function loanFees(loan, items, asOf = AS_OF) {
  const rows = loan.lines.map((line) => {
    const item = findItem(items, line.itemId);
    const qty = line.qty ?? 1;
    const deposit = depositFor(item.price) * qty;
    const returned = line.returnedAt !== null;
    const basisDate = returned ? line.returnedAt : asOf;
    const days = overdueDays(loan.dueAt, basisDate);
    const fee = overdueFee(loan.dueAt, basisDate, deposit);
    return { itemId: line.itemId, name: item.name, qty, deposit, returned, returnedAt: line.returnedAt, basisDate, overdueDays: days, fee, capped: days * OVERDUE_PER_DAY > deposit };
  });
  const sum = (pick) => rows.reduce((acc, row) => acc + pick(row), 0);
  return {
    rows,
    totalCount: sum((r) => r.qty),
    returnedCount: sum((r) => (r.returned ? r.qty : 0)),
    outstandingCount: sum((r) => (r.returned ? 0 : r.qty)),
    depositTotal: sum((r) => r.deposit),
    accruedFee: sum((r) => r.fee),
    outstandingFee: sum((r) => (r.returned ? 0 : r.fee))
  };
}

/** 新建借单校验：返回逐字段错误；items 键汇总物品相关错误。 */
export function validateNewLoan(input, items, loans, asOf = AS_OF) {
  const errors = {};
  const borrower = String(input?.borrower ?? "").trim();
  const production = String(input?.production ?? "").trim();
  if (!borrower) errors.borrower = "请填写借用人";
  else if (borrower.length > 20) errors.borrower = "借用人最多 20 字";
  if (!production) errors.production = "请填写剧目或用途";
  else if (production.length > 30) errors.production = "剧目或用途最多 30 字";
  const borrowedAt = input?.borrowedAt;
  const dueAt = input?.dueAt;
  const borrowedOk = isValidDate(borrowedAt);
  const dueOk = isValidDate(dueAt);
  if (!borrowedOk) errors.borrowedAt = "借出日期格式无效";
  else if (diffDays(borrowedAt, asOf) < 0) errors.borrowedAt = "借出日期不得晚于统计日 " + asOf;
  if (!dueOk) errors.dueAt = "到期日格式无效";
  else if (borrowedOk && diffDays(borrowedAt, dueAt) <= 0) errors.dueAt = "到期日必须晚于借出日期";
  const itemIds = Array.isArray(input?.itemIds) ? input.itemIds.map(String) : [];
  if (itemIds.length === 0) {
    errors.items = "请至少选择一件物品";
  } else if (new Set(itemIds).size !== itemIds.length) {
    errors.items = "同一件物品不能重复借出";
  } else {
    for (const id of itemIds) {
      const item = items.find((it) => it.id === id);
      if (!item) { errors.items = "物品不存在：" + id; break; }
      const status = itemStatus(item, loans);
      if (status === "repair") { errors.items = item.name + " 维修中，不可借出"; break; }
      if (status === "onloan") { errors.items = item.name + " 已在借，不可重复借出"; break; }
    }
  }
  const ok = Object.keys(errors).length === 0;
  return { ok, errors, value: { borrower, production, borrowedAt, dueAt, itemIds } };
}

export function newLoanId(loans, asOf = AS_OF) {
  let max = 0;
  for (const loan of loans) {
    const m = /^L-(\d{4})-(\d{3})$/.exec(loan.id);
    if (m) max = Math.max(max, Number(m[2]));
  }
  return "L-" + asOf.slice(0, 4) + "-" + String(max + 1).padStart(3, "0");
}

export function overdueLoans(loans, asOf = AS_OF) {
  return loans
    .filter((loan) => !isClosed(loan) && diffDays(loan.dueAt, asOf) > 0)
    .sort((a, b) => overdueDays(b.dueAt, asOf) - overdueDays(a.dueAt, asOf) || a.id.localeCompare(b.id));
}

/** 本周到期：统计日起 7 个自然日（含首尾）内到期、且尚有未还件的借单。 */
export function dueThisWeekLoans(loans, asOf = AS_OF) {
  const end = addDays(asOf, WEEK_WINDOW_DAYS - 1);
  return loans
    .filter((loan) => !isClosed(loan) && loan.dueAt >= asOf && loan.dueAt <= end)
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt) || a.id.localeCompare(b.id));
}

export function onTimeClosedLoans(loans) {
  return loans.filter((loan) => isClosed(loan) && loan.lines.every((ln) => diffDays(loan.dueAt, ln.returnedAt) <= 0));
}

/** 看板/总览共用汇总口径。 */
export function dashboardStats(items, loans, asOf = AS_OF) {
  const counts = { available: 0, onloan: 0, repair: 0 };
  for (const item of items) counts[itemStatus(item, loans)] += 1;
  const active = loans.filter((loan) => !isClosed(loan));
  const closed = loans.filter((loan) => isClosed(loan));
  const onTime = onTimeClosedLoans(loans);
  const overdue = overdueLoans(loans, asOf);
  const week = dueThisWeekLoans(loans, asOf);
  const fees = loans.map((loan) => loanFees(loan, items, asOf));
  return {
    asOf,
    totalItems: items.length,
    counts,
    availableRate: items.length ? counts.available / items.length * 100 : 0,
    activeLoans: active.length,
    activeItems: active.reduce((acc, loan) => acc + unreturnedLines(loan).reduce((n, ln) => n + (ln.qty ?? 1), 0), 0),
    overdueLoans: overdue.length,
    dueThisWeekLoans: week.length,
    closedLoans: closed.length,
    onTimeClosed: onTime.length,
    onTimeRate: closed.length ? onTime.length / closed.length * 100 : null,
    accruedFeeTotal: fees.reduce((acc, f) => acc + f.accruedFee, 0)
  };
}

/** 按类别拆分的库存构成，供看板堆叠条与目录计数共用。 */
export function categoryStats(items, loans) {
  const order = [];
  const map = new Map();
  for (const item of items) {
    if (!map.has(item.category)) {
      map.set(item.category, { category: item.category, typeLabel: item.typeLabel, total: 0, available: 0, onloan: 0, repair: 0 });
      order.push(item.category);
    }
    const row = map.get(item.category);
    row.total += 1;
    row[itemStatus(item, loans)] += 1;
  }
  return order.map((name) => map.get(name));
}

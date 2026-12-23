import test from "node:test";
import assert from "node:assert/strict";
import { readSeed } from "./helpers.mjs";
import { EXPECTED } from "./expected.mjs";
import {
  AS_OF, addDays, categoryStats, dashboardStats, depositFor, diffDays, dueThisWeekLoans, findItem,
  isClosed, isValidDate, itemStatus, loanFees, loanOverdueDays, loanState, newLoanId, onTimeClosedLoans,
  overdueDays, overdueFee, overdueLoans, parseIsoDate, unreturnedLines, validateNewLoan
} from "../site/assets/js/rules.js";

const { items, loans } = readSeed();
const byId = (id) => findItem(items, id);

test("日期解析：合法与非法日期", () => {
  assert.equal(isValidDate("2026-03-16"), true);
  assert.equal(isValidDate("2024-02-29"), true);
  assert.equal(isValidDate("2026-02-29"), false);
  assert.equal(isValidDate("2026-02-30"), false);
  assert.equal(isValidDate("2026-13-01"), false);
  assert.equal(isValidDate("2026/03/16"), false);
  assert.equal(isValidDate(""), false);
  assert.equal(parseIsoDate("2026-03-16"), Date.UTC(2026, 2, 16));
  assert.equal(addDays("2026-03-16", 6), "2026-03-22");
  assert.equal(addDays("2026-02-28", 1), "2026-03-01");
  assert.equal(diffDays("2026-02-28", "2026-03-02"), 2);
  assert.throws(() => diffDays("2026-02-30", "2026-03-01"), RangeError);
});

test("押金：标价 × 30%，向上取整到整元", () => {
  const cases = [[0, 0], [1, 1], [10, 3], [68, 21], [100, 30], [101, 31], [180, 54], [560, 168], [900, 270], [1000, 300]];
  for (const [price, deposit] of cases) assert.equal(depositFor(price), deposit, "price=" + price);
  assert.equal(depositFor(70), 21); // 70×30 = 2100 分，避免 70×0.3 的浮点误差
  assert.throws(() => depositFor(-1), RangeError);
  assert.throws(() => depositFor(Number.NaN), RangeError);
});

test("逾期天数：到期日当天归还计 0 天，跨月按自然日", () => {
  assert.equal(overdueDays("2026-03-10", "2026-03-10"), 0);
  assert.equal(overdueDays("2026-03-10", "2026-03-09"), 0);
  assert.equal(overdueDays("2026-03-10", "2026-03-11"), 1);
  assert.equal(overdueDays("2026-03-10", "2026-03-13"), 3);
  assert.equal(overdueDays("2026-02-28", "2026-03-02"), 2);
  assert.equal(overdueDays("2026-03-31", "2026-04-02"), 2);
});

test("逾期费：¥5/件/天，封顶为该件押金", () => {
  assert.equal(overdueFee("2026-03-10", "2026-03-10", 30), 0);
  assert.equal(overdueFee("2026-03-10", "2026-03-11", 30), 5);
  assert.equal(overdueFee("2026-03-10", "2026-03-13", 30), 15);
  assert.equal(overdueFee("2026-03-10", "2026-03-13", 15), 15);
  assert.equal(overdueFee("2026-03-10", "2026-03-13", 10), 10);
  assert.equal(overdueFee("2026-03-10", "2026-03-25", 18), 18);
  assert.equal(overdueFee("2026-03-10", "2026-03-25", 0), 0);
  assert.throws(() => overdueFee("2026-03-10", "2026-03-13", -1), RangeError);
});

test("目录三态：可用 30 / 在借 26 / 维修 4", () => {
  const counts = { available: 0, onloan: 0, repair: 0 };
  for (const item of items) counts[itemStatus(item, loans)] += 1;
  assert.deepEqual(counts, EXPECTED.counts);
  assert.equal(items.length, 60);
  assert.equal(items.filter((it) => it.type === "prop").length, 36);
  assert.equal(items.filter((it) => it.type === "costume").length, 24);
  assert.equal(itemStatus(byId("P-001"), loans), "onloan");
  assert.equal(itemStatus(byId("P-009"), loans), "available");
  assert.equal(itemStatus(byId("P-003"), loans), "repair");
  assert.equal(itemStatus(byId("C-003"), loans), "repair");
});

test("种子 30 张借单：在借 18 / 已结清 12 / 按时 9", () => {
  assert.equal(loans.length, 30);
  assert.equal(loans.filter((l) => !isClosed(l)).length, 18);
  assert.equal(loans.filter((l) => isClosed(l)).length, 12);
  assert.equal(onTimeClosedLoans(loans).length, 9);
  assert.deepEqual(onTimeClosedLoans(loans).map((l) => l.id).sort(), ["L-2026-001", "L-2026-002", "L-2026-003", "L-2026-005", "L-2026-006", "L-2026-007", "L-2026-009", "L-2026-010", "L-2026-012"]);
  assert.equal(isClosed(loans.find((l) => l.id === "L-2026-004")), true);
  assert.equal(loanState(loans.find((l) => l.id === "L-2026-004")), "returned");
});

test("看板汇总与期望一致", () => {
  const stats = dashboardStats(items, loans);
  for (const key of ["totalItems", "activeLoans", "activeItems", "overdueLoans", "dueThisWeekLoans", "closedLoans", "onTimeClosed", "onTimeRate", "availableRate", "accruedFeeTotal"]) {
    assert.equal(stats[key], EXPECTED[key], key);
  }
  assert.deepEqual(stats.counts, EXPECTED.counts);
  assert.equal(stats.availableRate.toFixed(1), "50.0");
  assert.equal(stats.onTimeRate.toFixed(1), "75.0");
});

test("总览清单：逾期 5 单与本周到期 8 单的顺序和成员", () => {
  const overdue = overdueLoans(loans);
  assert.deepEqual(overdue.map((l) => l.id), EXPECTED.overdueIds);
  assert.deepEqual(overdue.map((l) => loanOverdueDays(l)), [6, 4, 3, 2, 1]);
  const week = dueThisWeekLoans(loans);
  assert.deepEqual(week.map((l) => l.id), EXPECTED.dueThisWeekIds);
  assert.deepEqual(week.map((l) => l.dueAt), ["2026-03-16", "2026-03-17", "2026-03-18", "2026-03-19", "2026-03-20", "2026-03-21", "2026-03-22", "2026-03-22"]);
  assert.equal(overdue.some((l) => isClosed(l)), false);
  assert.equal(week.some((l) => isClosed(l)), false);
});

test("借单费用：已还件按归还日、未还件按统计日", () => {
  const l13 = loans.find((l) => l.id === "L-2026-013");
  const f13 = loanFees(l13, items);
  assert.equal(f13.outstandingCount, 2);
  assert.equal(f13.depositTotal, 258);
  assert.equal(f13.accruedFee, 60);
  assert.deepEqual(f13.rows.map((r) => [r.itemId, r.overdueDays, r.fee, r.returned]), [["P-001", 6, 30, false], ["C-009", 0, 0, true], ["C-021", 6, 30, false]]);
  const l15 = loans.find((l) => l.id === "L-2026-015");
  const f15 = loanFees(l15, items);
  assert.equal(f15.depositTotal, 83);
  assert.equal(f15.accruedFee, 25);
  assert.equal(f15.rows.find((r) => r.itemId === "P-033").fee, 10);
  assert.equal(f15.rows.find((r) => r.itemId === "P-015").fee, 15);
  assert.equal(f15.outstandingCount, 1);
  assert.equal(f15.outstandingFee, 15);
  const total = loans.reduce((acc, l) => acc + loanFees(l, items).accruedFee, 0);
  assert.equal(total, 190);
  assert.equal(unreturnedLines(l13).length, 2);
  assert.equal(loanState(l13), "overdue");
  assert.equal(loanState(loans.find((l) => l.id === "L-2026-018")), "active");
});

test("类别构成与小计", () => {
  assert.deepEqual(categoryStats(items, loans), EXPECTED.categories);
  assert.equal(categoryStats(items, loans).reduce((acc, row) => acc + row.total, 0), 60);
  assert.equal(categoryStats(items, loans).reduce((acc, row) => acc + row.available + row.onloan + row.repair, 0), 60);
});

test("新建借单校验：必填、日期、物品状态与去重", () => {
  const base = { borrower: "测试员", production: "《试音》", borrowedAt: AS_OF, dueAt: "2026-03-20", itemIds: ["P-009", "C-013"] };
  assert.equal(validateNewLoan(base, items, loans).ok, true);
  assert.equal(validateNewLoan(base, items, loans).value.borrower, "测试员");
  assert.equal(validateNewLoan({ ...base, borrower: "   " }, items, loans).errors.borrower, "请填写借用人");
  assert.equal(validateNewLoan({ ...base, production: "" }, items, loans).errors.production, "请填写剧目或用途");
  assert.equal(validateNewLoan({ ...base, borrower: "甲".repeat(20), production: "乙".repeat(30) }, items, loans).ok, true);
  assert.equal(validateNewLoan({ ...base, borrower: "甲".repeat(21) }, items, loans).errors.borrower, "借用人最多 20 字");
  assert.equal(validateNewLoan({ ...base, production: "乙".repeat(31) }, items, loans).errors.production, "剧目或用途最多 30 字");
  assert.match(validateNewLoan({ ...base, borrowedAt: "2026-03-17" }, items, loans).errors.borrowedAt, /不得晚于统计日/);
  assert.match(validateNewLoan({ ...base, dueAt: "2026-03-16" }, items, loans).errors.dueAt, /必须晚于借出日期/);
  assert.match(validateNewLoan({ ...base, dueAt: "2026-03-15" }, items, loans).errors.dueAt, /必须晚于借出日期/);
  assert.match(validateNewLoan({ ...base, dueAt: "2026-02-31" }, items, loans).errors.dueAt, /格式无效/);
  assert.match(validateNewLoan({ ...base, itemIds: [] }, items, loans).errors.items, /至少选择一件/);
  assert.match(validateNewLoan({ ...base, itemIds: ["P-009", "P-009"] }, items, loans).errors.items, /不能重复/);
  assert.match(validateNewLoan({ ...base, itemIds: ["P-001"] }, items, loans).errors.items, /已在借/);
  assert.match(validateNewLoan({ ...base, itemIds: ["P-003"] }, items, loans).errors.items, /维修中/);
  assert.match(validateNewLoan({ ...base, itemIds: ["NOPE"] }, items, loans).errors.items, /不存在/);
  assert.equal(newLoanId(loans), "L-2026-031");
});

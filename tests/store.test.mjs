import test from "node:test";
import assert from "node:assert/strict";
import { memoryStorage, readSeed } from "./helpers.mjs";
import { createStore, STORAGE_KEY } from "../site/assets/js/store.js";
import { itemStatus } from "../site/assets/js/rules.js";

const { items, loans: seedLoans } = readSeed();
function fresh() {
  const storage = memoryStorage();
  const store = createStore({ items, seedLoans, storage });
  return { storage, store };
}
const newInput = () => ({ borrower: "  见习生  ", production: "  《试音》  ", borrowedAt: "2026-03-16", dueAt: "2026-03-20", itemIds: ["P-009", "C-013"] });

test("初始化：种子借单 30 张并写入存储", () => {
  const { storage, store } = fresh();
  assert.equal(store.getLoans().length, 30);
  assert.ok(storage.dump()[STORAGE_KEY]);
  assert.equal(JSON.parse(storage.dump()[STORAGE_KEY]).loans.length, 30);
});

test("新建借单：编号顺延、借用人去空白、押金合计正确、物品变在借", () => {
  const { store } = fresh();
  const res = store.createLoan(newInput(), "req-a");
  assert.equal(res.ok, true);
  assert.equal(res.created, true);
  assert.equal(res.loan.id, "L-2026-031");
  assert.equal(res.loan.borrower, "见习生");
  assert.equal(res.loan.production, "《试音》");
  assert.equal(res.loan.lines.length, 2);
  assert.deepEqual(res.loan.lines.map((l) => [l.itemId, l.qty, l.returnedAt]), [["P-009", 1, null], ["C-013", 1, null]]);
  assert.equal(res.depositTotal, 96 + 270);
  const current = store.getLoans();
  assert.equal(current.length, 31);
  assert.equal(itemStatus(items.find((it) => it.id === "P-009"), current), "onloan");
  assert.equal(itemStatus(items.find((it) => it.id === "C-013"), current), "onloan");
});

test("幂等：同一请求标识重复提交两次只建一张借单", () => {
  const { store } = fresh();
  const first = store.createLoan(newInput(), "req-double");
  const second = store.createLoan(newInput(), "req-double");
  assert.equal(first.created, true);
  assert.equal(second.ok, true);
  assert.equal(second.created, false);
  assert.equal(second.duplicate, true);
  assert.equal(second.loan.id, first.loan.id);
  assert.equal(store.getLoans().length, 31);
  assert.equal(store.getLoans().filter((l) => l.id === "L-2026-031").length, 1);
});

test("不同请求标识再次借同一物品：被在借校验拒绝，不新增借单", () => {
  const { store } = fresh();
  assert.equal(store.createLoan(newInput(), "req-1").ok, true);
  const again = store.createLoan(newInput(), "req-2");
  assert.equal(again.ok, false);
  assert.match(again.errors.items, /已在借/);
  assert.equal(store.getLoans().length, 31);
});

test("刷新不丢：同一存储重建 store 后仍可见新借单，跨页状态一致", () => {
  const { storage, store } = fresh();
  const created = store.createLoan(newInput(), "req-persist");
  const reloaded = createStore({ items, seedLoans, storage });
  const found = reloaded.getLoans().find((l) => l.id === "L-2026-031");
  assert.equal(found.borrower, "见习生");
  assert.equal(found.dueAt, "2026-03-20");
  assert.equal(found.lines.length, 2);
  assert.equal(itemStatus(items.find((it) => it.id === "P-009"), reloaded.getLoans()), "onloan");
  assert.equal(created.loan.id, found.id);
});

test("重置：恢复为 30 张种子借单并清空请求标识", () => {
  const { storage, store } = fresh();
  store.createLoan(newInput(), "req-reset");
  const restored = store.reset();
  assert.equal(restored.length, 30);
  assert.equal(restored.some((l) => l.id === "L-2026-031"), false);
  assert.equal(JSON.parse(storage.dump()[STORAGE_KEY]).loans.length, 30);
  assert.deepEqual(JSON.parse(storage.dump()[STORAGE_KEY]).requests, {});
  assert.equal(itemStatus(items.find((it) => it.id === "P-009"), restored), "available");
});

test("损坏的存储内容回退为种子数据", () => {
  const storage = memoryStorage({ [STORAGE_KEY]: "{broken" });
  const store = createStore({ items, seedLoans, storage });
  assert.equal(store.getLoans().length, 30);
});

test("部分归还：归还 1 件，剩余件仍在借且可继续归还", () => {
  const { store } = fresh();
  const r = store.returnLines("L-2026-018", ["P-006"], "2026-03-16");
  assert.equal(r.ok, true);
  assert.equal(r.closed, false);
  assert.equal(r.feeForReturned, 0);
  assert.equal(r.after.outstandingCount, 1);
  assert.equal(r.after.returnedCount, 1);
  assert.equal(r.after.accruedFee, 0);
  const cur = store.getLoans();
  const loan = cur.find((l) => l.id === "L-2026-018");
  assert.deepEqual(loan.lines.map((l) => [l.itemId, l.returnedAt]), [["P-006", "2026-03-16"], ["C-018", null]]);
  assert.equal(itemStatus(items.find((it) => it.id === "P-006"), cur), "available");
  assert.equal(itemStatus(items.find((it) => it.id === "C-018"), cur), "onloan");
  const again = store.returnLines("L-2026-018", ["P-006"], "2026-03-16");
  assert.equal(again.ok, false);
  assert.match(again.errors.items, /不在该借单的未还清单/);
});

test("部分归还逾期件：按件计费、封顶生效，剩余件继续逾期", () => {
  const { store } = fresh();
  const r = store.returnLines("L-2026-013", ["C-021"], "2026-03-20");
  assert.equal(r.ok, false); // 晚于统计日的归还日被拒绝
  assert.match(r.errors.returnDate, /不得晚于统计日/);
  const s = store.returnLines("L-2026-013", ["P-001"], "2026-03-16");
  assert.equal(s.ok, true);
  assert.equal(s.closed, false);
  assert.equal(s.feeForReturned, 30); // 6 天 × ¥5 = ¥30，未触达押金 ¥54
  assert.equal(s.after.outstandingCount, 1);
  assert.equal(s.after.outstandingFee, 30); // C-021 仍在借，6 天 × ¥5 = ¥30，恰好封顶 ¥36 之下
  assert.equal(s.after.accruedFee, 60);
  const t = store.returnLines("L-2026-013", ["C-021"], "2026-03-16");
  assert.equal(t.ok, true);
  assert.equal(t.closed, true);
  assert.equal(t.feeForReturned, 30); // 统计日归还：6 天 × ¥5 = ¥30
  assert.equal(t.after.outstandingCount, 0);
  const cur = store.getLoans();
  assert.equal(itemStatus(items.find((it) => it.id === "C-021"), cur), "available");
});

test("全部归还后自动结清并保留在历史中，物品可再次借出", () => {
  const { store } = fresh();
  const a = store.returnLines("L-2026-018", ["P-006", "C-018"], "2026-03-16");
  assert.equal(a.ok, true);
  assert.equal(a.closed, true);
  const all = store.getLoans();
  assert.equal(all.length, 30);
  assert.equal(all.find((l) => l.id === "L-2026-018").lines.every((l) => l.returnedAt === "2026-03-16"), true);
  assert.equal(itemStatus(items.find((it) => it.id === "P-006"), all), "available");
  const closedAgain = store.returnLines("L-2026-018", ["P-006"], "2026-03-16");
  assert.equal(closedAgain.ok, false);
  assert.match(closedAgain.errors.form, /已全部归还/);
  const reBorrow = store.createLoan({ borrower: "复借人", production: "《复排》", borrowedAt: "2026-03-16", dueAt: "2026-03-20", itemIds: ["P-006"] }, "req-reborrow");
  assert.equal(reBorrow.ok, true);
  assert.equal(reBorrow.loan.id, "L-2026-031");
});

test("归还日期与入参校验边界", () => {
  const { store } = fresh();
  assert.match(store.returnLines("L-2026-018", [], "2026-03-16").errors.items, /请选择/);
  assert.match(store.returnLines("L-2026-018", ["C-018"], "2026-03-05").errors.returnDate, /不得早于借出日期/);
  assert.match(store.returnLines("L-2026-018", ["C-018"], "2026-03-17").errors.returnDate, /不得晚于统计日/);
  assert.match(store.returnLines("L-2026-018", ["C-018"], "2026-02-30").errors.returnDate, /格式无效/);
  assert.match(store.returnLines("L-2026-018", ["P-001"], "2026-03-16").errors.items, /不在该借单的未还清单/);
  assert.match(store.returnLines("L-2026-999", ["P-006"], "2026-03-16").errors.form, /借单不存在/);
  assert.match(store.createLoan(newInput(), "").errors.form, /缺少请求标识/);
  assert.equal(store.getLoans().length, 30);
});

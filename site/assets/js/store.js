// 借还台账存储层：localStorage 持久化、跨页一致；以请求标识保证重复点击只建一单。
import { AS_OF, diffDays, isClosed, isValidDate, loanFees, newLoanId, validateNewLoan } from "./rules.js";

export const STORAGE_KEY = "mujian-backstage-v1";

function clone(value) { return JSON.parse(JSON.stringify(value)); }
function defaultStorage() { try { return globalThis.localStorage ?? null; } catch { return null; } }

export function createRequestId() {
  if (globalThis.crypto && typeof globalThis.crypto.randomUUID === "function") return globalThis.crypto.randomUUID();
  return "req-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
}

export function createStore(options) {
  const { items, seedLoans, storage = defaultStorage(), key = STORAGE_KEY, asOf = AS_OF } = options ?? {};
  if (!Array.isArray(items) || !Array.isArray(seedLoans)) throw new TypeError("createStore 需要 items 与 seedLoans");
  const fresh = () => ({ schema: 1, loans: clone(seedLoans), requests: {} });
  let state = fresh();

  function readInitial() {
    if (!storage) return fresh();
    try {
      const raw = storage.getItem(key);
      if (!raw) return fresh();
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.loans)) return fresh();
      return { schema: 1, loans: parsed.loans, requests: parsed.requests && typeof parsed.requests === "object" ? parsed.requests : {} };
    } catch {
      return fresh();
    }
  }

  function persist() {
    if (!storage) return;
    try { storage.setItem(key, JSON.stringify(state)); } catch { /* 存储满或被禁用时保留当前页内存状态 */ }
  }

  state = readInitial();
  persist();

  const api = {
    getItems() { return items; },
    getLoans() { return clone(state.loans); },
    getRaw() { return clone(state); },
    reset() { state = fresh(); persist(); return api.getLoans(); },
    /** 新建借单：同一 requestId 重复调用返回同一张借单（created=false），不会再建第二张。 */
    createLoan(input, requestId) {
      if (typeof requestId !== "string" || requestId.trim() === "") {
        return { ok: false, created: false, duplicate: false, errors: { form: "缺少请求标识，请重新提交" } };
      }
      const rid = requestId.trim();
      if (Object.prototype.hasOwnProperty.call(state.requests, rid)) {
        const existing = state.loans.find((loan) => loan.id === state.requests[rid]);
        if (existing) return { ok: true, created: false, duplicate: true, loan: clone(existing), errors: {} };
      }
      const check = validateNewLoan(input, items, state.loans, asOf);
      if (!check.ok) return { ok: false, created: false, duplicate: false, errors: check.errors };
      const v = check.value;
      const loan = {
        id: newLoanId(state.loans, asOf), borrower: v.borrower, production: v.production,
        borrowedAt: v.borrowedAt, dueAt: v.dueAt,
        lines: v.itemIds.map((itemId) => ({ itemId, qty: 1, returnedAt: null }))
      };
      state.loans.push(loan);
      state.requests[rid] = loan.id;
      persist();
      const fees = loanFees(loan, items, asOf);
      return { ok: true, created: true, duplicate: false, loan: clone(loan), depositTotal: fees.depositTotal, errors: {} };
    },
    /** 逐件归还：一次可归还若干未还件；全部归还后借单自动结清为已归还，剩余件保持在借。 */
    returnLines(loanId, itemIds, returnDate) {
      const loan = state.loans.find((entry) => entry.id === loanId);
      if (!loan) return { ok: false, errors: { form: "借单不存在：" + loanId } };
      if (isClosed(loan)) return { ok: false, errors: { form: "该借单已全部归还" } };
      const ids = Array.isArray(itemIds) ? itemIds.map(String) : [];
      if (ids.length === 0) return { ok: false, errors: { items: "请选择要归还的物品" } };
      if (new Set(ids).size !== ids.length) return { ok: false, errors: { items: "同一件物品不能重复归还" } };
      if (!isValidDate(returnDate)) return { ok: false, errors: { returnDate: "归还日期格式无效" } };
      if (diffDays(loan.borrowedAt, returnDate) < 0) return { ok: false, errors: { returnDate: "归还日期不得早于借出日期 " + loan.borrowedAt } };
      if (diffDays(asOf, returnDate) > 0) return { ok: false, errors: { returnDate: "归还日期不得晚于统计日 " + asOf } };
      const pending = loan.lines.filter((ln) => ln.returnedAt === null);
      for (const id of ids) {
        if (!pending.some((ln) => ln.itemId === id)) return { ok: false, errors: { items: "所选物品不在该借单的未还清单中：" + id } };
      }
      const before = loanFees(loan, items, asOf);
      for (const ln of loan.lines) {
        if (ln.returnedAt === null && ids.includes(ln.itemId)) ln.returnedAt = returnDate;
      }
      persist();
      const after = loanFees(loan, items, asOf);
      const feeForReturned = after.rows.filter((row) => ids.includes(row.itemId)).reduce((acc, row) => acc + row.fee, 0);
      return { ok: true, errors: {}, loan: clone(loan), closed: isClosed(loan), feeForReturned, before, after };
    }
  };
  return api;
}

// 借还台：新建借单、逐件归还、归还费试算和借单台账；所有状态持久化到 localStorage。
import { AS_OF, WEEK_WINDOW_DAYS, ITEM_STATUS_LABELS, addDays, depositFor, diffDays, findItem, isValidDate, isClosed, itemStatus, loanFees, loanState, loanOverdueDays, overdueDays, overdueFee } from "./rules.js";
import { createStore, createRequestId } from "./store.js";
import { $, loadData, esc, yuan, shortDate, toast, showFatal } from "./ui.js";

let store = null;
let items = [];
let tab = "active";
let selected = new Set();
let pickerQuery = "";
let pendingRequestId = "";
const drafts = new Map();

const ERROR_IDS = {
  borrower: ["borrower-error", "borrower"],
  production: ["production-error", "production"],
  borrowedAt: ["borrowed-at-error", "borrowed-at"],
  dueAt: ["due-at-error", "due-at"],
  items: ["items-error", "picker-search"]
};
const FORM_ERROR_KEYS = ["borrower", "production", "borrowedAt", "dueAt", "items"];

function lastReturnDate(loan) {
  return loan.lines.reduce((max, line) => line.returnedAt && line.returnedAt > max ? line.returnedAt : max, "");
}

function getDraft(loanId) {
  if (!drafts.has(loanId)) drafts.set(loanId, { date: AS_OF, ids: new Set() });
  return drafts.get(loanId);
}

function clearErrors() {
  for (const key of FORM_ERROR_KEYS) {
    const err = $(ERROR_IDS[key][0]);
    const field = $(ERROR_IDS[key][1]);
    if (err) err.textContent = "";
    if (field) field.removeAttribute("aria-invalid");
  }
}

function showErrors(errors) {
  clearErrors();
  let firstField = null;
  for (const key of FORM_ERROR_KEYS) {
    if (!errors[key]) continue;
    const [errId, fieldId] = ERROR_IDS[key];
    const err = $(errId);
    const field = $(fieldId);
    if (err) err.textContent = errors[key];
    if (field) {
      field.setAttribute("aria-invalid", "true");
      if (!firstField) firstField = field;
    }
  }
  if (errors.form) toast(errors.form, "is-error");
  if (firstField) firstField.focus();
}

function updatePickerCount() {
  const deposit = [...selected].reduce((sum, id) => {
    const item = items.find((it) => it.id === id);
    return sum + (item ? depositFor(item.price) : 0);
  }, 0);
  const node = $("picker-count");
  if (node) node.textContent = "已选 " + selected.size + " 件 · 押金 " + yuan(deposit);
}

function renderPicker() {
  const loans = store.getLoans();
  const needle = pickerQuery.trim().toLowerCase();
  const order = { available: 0, onloan: 1, repair: 2 };
  const rows = items
    .map((item) => ({ item, status: itemStatus(item, loans) }))
    .filter(({ item }) => !needle || [item.id, item.name, item.category, item.typeLabel, item.location].join(" ").toLowerCase().includes(needle))
    .sort((a, b) => order[a.status] - order[b.status] || a.item.id.localeCompare(b.item.id));
  const html = rows.length
    ? rows.map(({ item, status }) => {
        const available = status === "available";
        const isPicked = available && selected.has(item.id);
        const classes = "picker-row" + (available ? "" : " is-disabled") + (isPicked ? " is-selected" : "");
        const note = available ? "" : ' title="' + (status === "repair" ? "维修中，暂不可借" : "在借中，归还后可借") + '"';
        return '<label class="' + classes + '"' + note + '>' +
          '<input type="checkbox" data-pick="' + esc(item.id) + '" value="' + esc(item.id) + '"' + (isPicked ? " checked" : "") + (available ? "" : " disabled") + '>' +
          '<span class="pick-main"><span class="pick-name"><span class="pick-id">' + esc(item.id) + '</span>' + esc(item.name) + '</span>' +
          '<span class="pick-meta">' + esc(item.category) + ' · ' + esc(item.location) + ' · 标价 ' + yuan(item.price) + '</span></span>' +
          '<span class="chip chip-' + status + ' pick-status">' + ITEM_STATUS_LABELS[status] + '</span>' +
          '<span class="pick-dep">' + yuan(depositFor(item.price)) + '<small>押金</small></span>' +
        '</label>';
      }).join("")
    : '<p class="picker-empty">没有匹配“' + esc(pickerQuery.trim()) + '”的可查物品。试试编号、名称或类别。</p>';
  $("picker-list").innerHTML = html;
  updatePickerCount();
}

function returnPreview(loan, draft) {
  const fees = loanFees(loan, items, AS_OF);
  const picked = fees.rows.filter((row) => !row.returned && draft.ids.has(row.itemId));
  const validDate = isValidDate(draft.date) && diffDays(loan.borrowedAt, draft.date) >= 0 && diffDays(AS_OF, draft.date) <= 0;
  let fee = 0;
  if (validDate && picked.length) {
    fee = picked.reduce((sum, row) => sum + overdueFee(loan.dueAt, draft.date, row.deposit), 0);
  }
  const hasFee = validDate && picked.length > 0;
  const html = '<strong' + (hasFee && fee > 0 ? ' class="is-charged"' : '') + '>' + (hasFee ? yuan(fee) : "—") + '</strong>';
  return { pickedCount: picked.length, html };
}

function loanCardHtml(loan) {
  const fees = loanFees(loan, items, AS_OF);
  const state = loanState(loan, AS_OF);
  const closed = isClosed(loan);
  const days = loanOverdueDays(loan, AS_OF);
  const outstanding = fees.outstandingCount > 0;
  const draft = outstanding ? getDraft(loan.id) : null;
  const stateBadge = closed
    ? '<span class="chip chip-available">已归还</span>'
    : days > 0
      ? '<span class="chip chip-danger">逾期 ' + days + ' 天</span>'
      : '<span class="chip chip-neutral">在借中</span>';
  const partial = !closed && fees.returnedCount > 0 ? ' <span class="chip chip-neutral">部分归还</span>' : '';
  const dates = '<div class="loan-dates">' +
    '<span>借出 <b>' + loan.borrowedAt + '</b></span>' +
    '<span>到期 <b>' + loan.dueAt + '</b></span>' +
    '<span>' + (closed ? '结清 <b>' + lastReturnDate(loan) + '</b>' : '未还 <b>' + fees.outstandingCount + ' / ' + fees.totalCount + ' 件</b>') + '</span>' +
  '</div>';
  const lines = fees.rows.map((row) => {
    const item = findItem(items, row.itemId);
    const checked = draft ? draft.ids.has(row.itemId) : false;
    let first;
    if (row.returned) {
      first = '<span class="line-check-wrap"><span class="line-check-tick" aria-hidden="true">✓</span></span>';
    } else if (closed) {
      first = '<span class="line-check-wrap"></span>';
    } else {
      first = '<input type="checkbox" data-return-pick="' + loan.id + '" value="' + esc(row.itemId) + '"' + (checked ? " checked" : "") + ' aria-label="选择归还 ' + esc(item.name) + '">';
    }
    let side;
    if (row.returned) {
      side = '<span class="line-state is-returned">已还 ' + shortDate(row.returnedAt) + '</span>' +
        '<span class="line-fee ' + (row.fee > 0 ? "is-charged" : "is-zero") + '">逾期费 ' + yuan(row.fee) + (row.capped ? " · 已封顶" : "") + '</span>';
    } else if (row.overdueDays > 0) {
      side = '<span class="line-state">未还</span><span class="line-fee is-charged">' + row.overdueDays + ' 天 × ¥5 = ' + yuan(row.fee) + (row.capped ? " · 已封顶" : "") + '</span>';
    } else {
      side = '<span class="line-state">未还</span><span class="line-fee is-zero">未逾期 · 逾期费 ¥0</span>';
    }
    return '<div class="loan-line' + (row.returned ? " is-returned" : "") + '">' + first +
      '<div class="line-main"><span class="line-name">' + esc(item.name) + '</span><span class="line-meta">' + esc(row.itemId) + ' · ' + esc(item.category) + ' · 押金 ' + yuan(row.deposit) + '</span></div>' +
      '<div class="line-side">' + side + '</div></div>';
  }).join("");
  let returnBar = "";
  if (!closed && outstanding) {
    const preview = returnPreview(loan, draft);
    const pickedLabel = preview.pickedCount ? "（" + preview.pickedCount + " 件）" : "";
    returnBar = '<div class="return-bar">' +
      '<label class="return-date-wrap">归还日期<input class="input return-date" type="date" data-return-date="' + loan.id + '" value="' + draft.date + '" min="' + loan.borrowedAt + '" max="' + AS_OF + '"></label>' +
      '<button type="button" class="btn btn-primary btn-small return-btn" data-return-submit="' + loan.id + '">归还所选' + pickedLabel + '</button>' +
      '<span class="loan-preview-total" data-return-preview="' + loan.id + '">本次应收 ' + preview.html + '</span>' +
    '</div>';
  }
  return '<article class="card loan-card' + (state === "overdue" ? " is-overdue" : "") + '" id="' + loan.id + '" data-loan-id="' + loan.id + '">' +
    '<div class="loan-top"><div>' +
      '<div class="loan-id-row"><span class="loan-id">' + loan.id + '</span>' + stateBadge + partial + '</div>' +
      '<h3>' + esc(loan.borrower) + ' <span>' + esc(loan.production) + '</span></h3>' + dates +
    '</div>' +
    '<div class="loan-deposit"><span>押金合计</span><strong>' + yuan(fees.depositTotal) + '</strong></div></div>' +
    '<div class="loan-lines">' + lines + '</div>' + returnBar +
    '<p class="field-error loan-error" data-loan-error="' + loan.id + '" role="alert"></p>' +
  '</article>';
}

function renderHistory(closed) {
  const sorted = [...closed].sort((a, b) => lastReturnDate(b).localeCompare(lastReturnDate(a)) || a.id.localeCompare(b.id));
  const body = $("history-list");
  body.innerHTML = sorted.map((loan) => {
    const fees = loanFees(loan, items, AS_OF);
    const late = fees.accruedFee > 0;
    return '<tr><td><span class="loan-id">' + loan.id + '</span>' + (late ? ' <span class="chip chip-danger chip-plain">逾期</span>' : "") + '</td>' +
      '<td>' + esc(loan.borrower) + '<span class="production"> ' + esc(loan.production) + '</span></td>' +
      '<td class="num-cell">' + shortDate(loan.dueAt) + '</td>' +
      '<td class="num-cell">' + shortDate(lastReturnDate(loan)) + '</td>' +
      '<td class="num-cell">' + (late ? '<strong>' + yuan(fees.accruedFee) + '</strong>' : yuan(0)) + '</td></tr>';
  }).join("");
  $("history-wrap").hidden = sorted.length === 0;
  $("history-empty").hidden = sorted.length > 0;
  $("history-hint").textContent = sorted.length + " 张 · 逾期费与结算日明细";
}

function renderLoans() {
  const loans = store.getLoans();
  const active = loans.filter((loan) => !isClosed(loan));
  const closed = loans.filter((loan) => isClosed(loan));
  $("loan-summary").textContent = "共 " + loans.length + " 张 · 在借 " + active.length + " 张 · 已归还 " + closed.length + " 张";
  document.querySelectorAll(".loan-tabs button").forEach((button) => {
    const key = button.getAttribute("data-tab");
    button.setAttribute("aria-pressed", String(key === tab));
    button.querySelector("b").textContent = String(key === "active" ? active.length : closed.length);
  });
  const list = $("loan-list");
  const empty = $("loan-empty");
  if (tab === "active") {
    const sorted = [...active].sort((a, b) => loanOverdueDays(b, AS_OF) - loanOverdueDays(a, AS_OF) || a.dueAt.localeCompare(b.dueAt) || a.id.localeCompare(b.id));
    list.innerHTML = sorted.map(loanCardHtml).join("");
    list.hidden = sorted.length === 0;
    empty.hidden = sorted.length > 0;
  } else {
    const sorted = [...closed].sort((a, b) => lastReturnDate(b).localeCompare(lastReturnDate(a)) || a.id.localeCompare(b.id));
    list.innerHTML = sorted.map(loanCardHtml).join("");
    list.hidden = sorted.length === 0;
    empty.hidden = sorted.length > 0;
  }
  renderHistory(closed);
}

function updateReturnPreview(loanId) {
  const draft = drafts.get(loanId);
  const loan = store.getLoans().find((entry) => entry.id === loanId);
  if (!draft || !loan) return;
  const card = document.querySelector('[data-loan-id="' + loanId + '"]');
  if (!card) return;
  const preview = returnPreview(loan, draft);
  const total = card.querySelector("[data-return-preview]");
  if (total) total.innerHTML = "本次应收 " + preview.html;
  const button = card.querySelector("[data-return-submit]");
  if (button) button.textContent = "归还所选" + (preview.pickedCount ? "（" + preview.pickedCount + " 件）" : "");
}

function focusLoan(loanId, scroll) {
  const card = document.getElementById(loanId);
  if (!card) return;
  document.querySelectorAll(".loan-card.is-focus").forEach((node) => node.classList.remove("is-focus"));
  card.classList.add("is-focus");
  if (scroll) card.scrollIntoView({ block: "center", behavior: "smooth" });
}

function firstError(errors) {
  return Object.values(errors || {})[0] || "请检查输入";
}

function bindForm() {
  const form = $("loan-form");
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!pendingRequestId) pendingRequestId = createRequestId();
    const input = {
      borrower: $("borrower").value,
      production: $("production").value,
      borrowedAt: $("borrowed-at").value,
      dueAt: $("due-at").value,
      itemIds: [...selected]
    };
    const result = store.createLoan(input, pendingRequestId);
    if (!result.ok) {
      showErrors(result.errors);
      toast("借单未登记：" + firstError(result.errors), "is-error");
      return;
    }
    const loan = result.loan;
    const fees = loanFees(loan, items, AS_OF);
    clearErrors();
    $("borrower").value = "";
    $("production").value = "";
    $("borrowed-at").value = AS_OF;
    $("due-at").value = addDays(AS_OF, WEEK_WINDOW_DAYS);
    selected.clear();
    pickerQuery = "";
    $("picker-search").value = "";
    pendingRequestId = createRequestId();
    tab = "active";
    renderPicker();
    renderLoans();
    toast((result.duplicate ? "这张借单此前已登记：" : "已登记 ") + loan.id + " · " + loan.borrower + " · " + loan.lines.length + " 件 · 押金 " + yuan(fees.depositTotal), "is-success");
    const button = $("submit-loan");
    button.disabled = true;
    setTimeout(() => { button.disabled = false; }, 350);
    focusLoan(loan.id, true);
  });
}

function updateCalc() {
  const due = $("calc-due").value;
  const returnDate = $("calc-return").value;
  const depositRaw = $("calc-deposit").value.trim();
  const deposit = depositRaw === "" ? NaN : Number(depositRaw);
  const metric = $("calc-fee-metric");
  const note = $("calc-note");
  if (!isValidDate(due) || !isValidDate(returnDate)) {
    $("calc-days").textContent = "—";
    $("calc-fee").textContent = "—";
    metric.classList.remove("is-capped");
    note.textContent = "请输入有效的到期日与归还日，日期格式为 YYYY-MM-DD。";
    return;
  }
  const days = overdueDays(due, returnDate);
  $("calc-days").textContent = String(days);
  if (depositRaw === "" || !Number.isFinite(deposit) || deposit < 0 || !Number.isInteger(deposit)) {
    $("calc-fee").textContent = "—";
    metric.classList.remove("is-capped");
    note.textContent = "押金请输入非负整数（元），例如 45；再为你计算封顶后的费用。";
    return;
  }
  const raw = days * 5;
  const fee = overdueFee(due, returnDate, deposit);
  $("calc-fee").textContent = String(fee);
  metric.classList.toggle("is-capped", raw > deposit);
  if (days === 0) {
    note.textContent = "归还日不晚于到期日，不逾期，逾期费 " + yuan(0) + "。";
  } else if (raw > deposit) {
    note.textContent = days + " 天 × ¥5 = " + yuan(raw) + "；超过该件押金 " + yuan(deposit) + "，按押金封顶收取 " + yuan(fee) + "。";
  } else {
    note.textContent = days + " 天 × ¥5 = " + yuan(raw) + "；未超过该件押金 " + yuan(deposit) + "，按 " + yuan(fee) + " 收取。";
  }
}

function bindCalc() {
  for (const id of ["calc-due", "calc-return", "calc-deposit"]) {
    $(id).addEventListener("input", updateCalc);
  }
  updateCalc();
}

function bindList() {
  $("loan-list").addEventListener("change", (event) => {
    const target = event.target;
    if (target.matches("[data-return-pick]")) {
      const loanId = target.getAttribute("data-return-pick");
      const draft = getDraft(loanId);
      if (target.checked) draft.ids.add(target.value);
      else draft.ids.delete(target.value);
      const err = document.querySelector('[data-loan-error="' + loanId + '"]');
      if (err) err.textContent = "";
      updateReturnPreview(loanId);
    } else if (target.matches("[data-return-date]")) {
      const loanId = target.getAttribute("data-return-date");
      const draft = getDraft(loanId);
      draft.date = target.value;
      const err = document.querySelector('[data-loan-error="' + loanId + '"]');
      if (err) err.textContent = "";
      updateReturnPreview(loanId);
    }
  });
  $("loan-list").addEventListener("click", (event) => {
    const button = event.target.closest("[data-return-submit]");
    if (!button) return;
    const loanId = button.getAttribute("data-return-submit");
    const draft = getDraft(loanId);
    const result = store.returnLines(loanId, [...draft.ids], draft.date);
    if (!result.ok) {
      const err = document.querySelector('[data-loan-error="' + loanId + '"]');
      if (err) err.textContent = Object.values(result.errors).join("；");
      toast("归还未登记：" + firstError(result.errors), "is-error");
      return;
    }
    const returnedNow = result.after.returnedCount - result.before.returnedCount;
    const message = loanId + " 已归还 " + returnedNow + " 件，本次逾期费 " + yuan(result.feeForReturned) +
      (result.closed ? "，借单已结清" : "；借单仍有 " + result.after.outstandingCount + " 件在借");
    drafts.delete(loanId);
    // 归还后立即可再借：同步刷新可选物品清单，并丢弃已不可用的暂存勾选。
    const loansAfter = store.getLoans();
    for (const id of [...selected]) {
      const item = findItem(items, id);
      if (!item || itemStatus(item, loansAfter) !== "available") selected.delete(id);
    }
    renderPicker();
    renderLoans();
    toast(message, "is-success");
  });
  document.querySelectorAll(".loan-tabs button").forEach((button) => {
    button.addEventListener("click", () => {
      tab = button.getAttribute("data-tab");
      renderLoans();
    });
  });
  $("picker-search").addEventListener("input", (event) => {
    pickerQuery = event.target.value;
    renderPicker();
  });
  $("picker-list").addEventListener("change", (event) => {
    const target = event.target;
    if (!target.matches("[data-pick]")) return;
    const id = target.value;
    if (target.checked) selected.add(id);
    else selected.delete(id);
    const row = target.closest(".picker-row");
    if (row) row.classList.toggle("is-selected", target.checked);
    updatePickerCount();
    const err = $("items-error");
    if (err && selected.size > 0) err.textContent = "";
  });
}

async function init() {
  const data = await loadData();
  items = data.items;
  store = createStore({ items, seedLoans: data.seedLoans });
  pendingRequestId = createRequestId();
  bindForm();
  bindCalc();
  bindList();
  // 另一标签页新建或归还借单后，本页重新建 store，目录与台账使用同一份持久化状态。
  window.addEventListener("storage", () => location.reload());
  const params = new URLSearchParams(location.search);
  const pick = params.get("pick");
  if (pick) {
    const item = items.find((it) => it.id === pick);
    history.replaceState(null, "", location.pathname + location.hash);
    if (item && itemStatus(item, store.getLoans()) === "available") {
      selected.add(item.id);
      renderPicker();
      toast("已把 " + item.name + " 加入借出清单", "is-success");
      const card = document.querySelector(".loan-form-card");
      if (card) card.scrollIntoView({ block: "start" });
    } else if (item) {
      renderPicker();
      toast(item.name + " 当前不可借（" + ITEM_STATUS_LABELS[itemStatus(item, store.getLoans())] + "）", "");
    }
  } else {
    renderPicker();
  }
  const hashId = decodeURIComponent(location.hash.slice(1));
  if (/^L-\d{4}-\d{3}$/.test(hashId)) {
    const targetLoan = store.getLoans().find((loan) => loan.id === hashId);
    if (targetLoan && isClosed(targetLoan)) tab = "closed";
  }
  renderLoans();
  if (/^L-\d{4}-\d{3}$/.test(hashId)) {
    requestAnimationFrame(() => focusLoan(hashId, true));
  }
}

init().catch(showFatal);

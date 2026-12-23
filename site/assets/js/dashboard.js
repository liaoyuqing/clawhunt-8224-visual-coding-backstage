// 看板页：KPI、分类库存、逾期账龄、最近归还与 CSV 导出；随借还操作即时重算。
import { AS_OF, categoryStats, dashboardStats, isClosed, loanFees, loanOverdueDays, overdueLoans } from "./rules.js";
import { buildCsv, csvFilename } from "./csv.js";
import { createStore } from "./store.js";
import { $, loadData, esc, yuan, percent, shortDate, toast, showFatal } from "./ui.js";

let store = null;
let items = [];

function lastReturnDate(loan) {
  return loan.lines.reduce((max, line) => line.returnedAt && line.returnedAt > max ? line.returnedAt : max, "");
}

function renderStock(loans) {
  const rows = categoryStats(items, loans);
  $("stock-list").innerHTML = rows.map((row) => {
    const pct = (count) => row.total ? (count / row.total * 100) + "%" : "0%";
    return '<div class="stock-row">' +
      '<div class="stock-label"><strong>' + esc(row.category) + '</strong><span>' + esc(row.typeLabel) + ' · ' + row.total + '</span></div>' +
      '<div class="stock-track" role="img" aria-label="' + esc(row.category) + '：可用 ' + row.available + '，在借 ' + row.onloan + '，维修 ' + row.repair + '">' +
        '<span class="seg seg-available" style="width: ' + pct(row.available) + '"></span>' +
        '<span class="seg seg-onloan" style="width: ' + pct(row.onloan) + '"></span>' +
        '<span class="seg seg-repair" style="width: ' + pct(row.repair) + '"></span>' +
      '</div>' +
      '<div class="stock-numbers"><span>可用<b>' + row.available + '</b></span><span>在借<b>' + row.onloan + '</b></span><span>维修<b>' + row.repair + '</b></span></div>' +
    '</div>';
  }).join("");
  const sums = rows.reduce((acc, row) => ({ available: acc.available + row.available, onloan: acc.onloan + row.onloan, repair: acc.repair + row.repair }), { available: 0, onloan: 0, repair: 0 });
  $("stock-total-available").textContent = String(sums.available);
  $("stock-total-onloan").textContent = String(sums.onloan);
  $("stock-total-repair").textContent = String(sums.repair);
}

function renderAging(loans) {
  const overdue = overdueLoans(loans, AS_OF);
  $("aging-list").innerHTML = overdue.map((loan) => {
    const fees = loanFees(loan, items, AS_OF);
    return '<div class="aging-item">' +
      '<div class="aging-main"><strong>' + esc(loan.borrower) + ' · ' + loan.id + '</strong>' +
      '<span>' + esc(loan.production) + ' · 到期 ' + shortDate(loan.dueAt) + ' · 未还 ' + fees.outstandingCount + ' 件</span></div>' +
      '<div class="aging-side"><span class="days">逾期 ' + loanOverdueDays(loan, AS_OF) + ' 天</span><span class="fee">' + yuan(fees.accruedFee) + '</span></div>' +
    '</div>';
  }).join("");
  const total = overdue.reduce((sum, loan) => sum + loanFees(loan, items, AS_OF).accruedFee, 0);
  $("aging-list").hidden = overdue.length === 0;
  $("aging-empty").hidden = overdue.length > 0;
  $("aging-count").textContent = overdue.length + " 张";
  $("aging-total").textContent = yuan(total);
}

function renderRecent(loans) {
  const recent = loans.filter((loan) => isClosed(loan))
    .sort((a, b) => lastReturnDate(b).localeCompare(lastReturnDate(a)) || a.id.localeCompare(b.id))
    .slice(0, 6);
  $("recent-list").innerHTML = recent.map((loan) => {
    const fees = loanFees(loan, items, AS_OF);
    const late = fees.accruedFee > 0;
    return '<tr><td><span class="loan-id">' + loan.id + '</span>' + (late ? ' <span class="chip chip-danger chip-plain">逾期</span>' : "") + '</td>' +
      '<td>' + esc(loan.borrower) + '<span class="production"> ' + esc(loan.production) + '</span></td>' +
      '<td class="num-cell">' + shortDate(loan.dueAt) + '</td>' +
      '<td class="num-cell">' + shortDate(lastReturnDate(loan)) + '</td>' +
      '<td class="num-cell">' + (late ? '<strong>' + yuan(fees.accruedFee) + '</strong>' : yuan(0)) + '</td></tr>';
  }).join("");
  document.querySelector(".recent-table").hidden = recent.length === 0;
  $("recent-empty").hidden = recent.length > 0;
}

function render() {
  const loans = store.getLoans();
  const stats = dashboardStats(items, loans, AS_OF);
  const overdueAccrued = overdueLoans(loans, AS_OF).reduce((sum, loan) => sum + loanFees(loan, items, AS_OF).accruedFee, 0);
  const outstandingDeposit = loans.filter((loan) => !isClosed(loan))
    .map((loan) => loanFees(loan, items, AS_OF))
    .reduce((sum, fees) => sum + fees.rows.filter((row) => !row.returned).reduce((acc, row) => acc + row.deposit, 0), 0);

  $("kpi-active").textContent = String(stats.activeLoans);
  $("kpi-active-sub").textContent = stats.activeItems + " 件在外 · 本周到期 " + stats.dueThisWeekLoans + " 张";
  $("kpi-overdue").textContent = String(stats.overdueLoans);
  $("kpi-overdue-sub").textContent = "截至统计日应收 " + yuan(overdueAccrued);
  $("kpi-ontime").textContent = percent(stats.onTimeRate);
  $("kpi-ontime-sub").textContent = "已归还 " + stats.closedLoans + " 张 · 按时 " + stats.onTimeClosed + " 张";
  $("kpi-deposit").textContent = String(outstandingDeposit);
  $("kpi-deposit-sub").textContent = "未还 " + stats.activeItems + " 件对应押金合计";
  $("kpi-available").textContent = String(stats.counts.available);
  $("kpi-available-sub").textContent = "可用率 " + percent(stats.availableRate) + " · 在借 " + stats.counts.onloan + " · 维修 " + stats.counts.repair;

  renderStock(loans);
  renderAging(loans);
  renderRecent(loans);
}

function bind() {
  $("export-csv").addEventListener("click", () => {
    const csv = buildCsv(items, store.getLoans(), AS_OF);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = csvFilename(AS_OF);
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1200);
    toast("已生成借单 CSV：" + csvFilename(AS_OF), "is-success");
  });
  $("reset-demo").addEventListener("click", () => {
    store.reset();
    render();
    toast("已重置为 2026-03-16 的初始演示数据", "is-success");
  });
  // 其他标签页或往返缓存可能带来新的 localStorage：重新载入，让 store 从持久层重新取数。
  window.addEventListener("storage", () => location.reload());
  window.addEventListener("pageshow", (event) => { if (event.persisted) location.reload(); else render(); });
}

async function init() {
  const data = await loadData();
  items = data.items;
  store = createStore({ items, seedLoans: data.seedLoans });
  bind();
  render();
}

init().catch(showFatal);

// 总览页：从 localStorage 台账即时计算逾期、本周到期与库存速览。
import { AS_OF, WEEK_WINDOW_DAYS, addDays, dashboardStats, dueThisWeekLoans, diffDays, loanFees, loanOverdueDays, overdueLoans, unreturnedLines } from "./rules.js";
import { createStore } from "./store.js";
import { $, loadData, setText, yuan, percent, shortDate, weekday, showFatal } from "./ui.js";

function countLine(loan) {
  const pending = unreturnedLines(loan).length;
  return "未还 " + pending + " / " + loan.lines.length + " 件";
}

function renderOverdue(loans, items) {
  const overdue = overdueLoans(loans, AS_OF);
  const body = $("overdue-list");
  body.replaceChildren();
  $("overdue-empty").hidden = overdue.length > 0;
  document.querySelector(".overdue-table").hidden = overdue.length === 0;
  setText("overdue-count", overdue.length + " 张");
  for (const loan of overdue) {
    const days = loanOverdueDays(loan, AS_OF);
    const fees = loanFees(loan, items, AS_OF);
    const tr = document.createElement("tr");
    tr.innerHTML =
      '<td><a class="loan-link" href="loan.html#' + encodeURIComponent(loan.id) + '">' +
        '<span class="loan-id">' + loan.id + '</span><strong>' + escapeHtml(loan.borrower) + '</strong>' +
        '<span class="production">' + escapeHtml(loan.production) + ' · ' + countLine(loan) + '</span>' +
      '</a></td>' +
      '<td class="num-cell due-date">' + shortDate(loan.dueAt) + '</td>' +
      '<td><span class="chip chip-danger">逾期 ' + days + ' 天</span></td>' +
      '<td class="num-cell">' + yuan(fees.accruedFee) + ' <small class="production">/ 押金 ' + yuan(fees.depositTotal) + '</small></td>';
    body.appendChild(tr);
  }
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
}

function renderWeek(loans, items) {
  const week = dueThisWeekLoans(loans, AS_OF);
  const list = $("week-list");
  list.replaceChildren();
  $("week-empty").hidden = week.length > 0;
  setText("week-count", week.length + " 张");
  for (const loan of week) {
    const fees = loanFees(loan, items, AS_OF);
    const daysLeft = diffDays(AS_OF, loan.dueAt);
    const when = daysLeft === 0 ? "今天到期" : daysLeft === 1 ? "明天到期" : daysLeft + " 天后到期";
    const a = document.createElement("a");
    a.className = "week-item";
    a.href = "loan.html#" + encodeURIComponent(loan.id);
    a.innerHTML =
      '<div class="week-main">' +
        '<div class="week-title"><strong>' + escapeHtml(loan.borrower) + '</strong><span>' + escapeHtml(loan.production) + '</span><span class="loan-id">' + loan.id + '</span></div>' +
        '<div class="week-sub"><span>未还 ' + fees.outstandingCount + ' 件</span><span class="dot">·</span><span>' + when + '</span></div>' +
      '</div>' +
      '<div class="week-side"><span class="chip ' + (daysLeft <= 1 ? "chip-danger" : "chip-neutral") + '">' + shortDate(loan.dueAt) + ' ' + weekday(loan.dueAt) + '</span><small>押金 ' + yuan(fees.depositTotal) + '</small></div>';
    list.appendChild(a);
  }
}

async function init() {
  const { items, seedLoans } = await loadData();
  const store = createStore({ items, seedLoans });
  const loans = store.getLoans();
  const stats = dashboardStats(items, loans, AS_OF);
  const overdue = overdueLoans(loans, AS_OF);
  const maxDays = overdue.reduce((max, loan) => Math.max(max, loanOverdueDays(loan, AS_OF)), 0);

  setText("ticket-active", stats.activeLoans);
  setText("ticket-overdue", stats.overdueLoans);
  setText("ov-active", stats.activeLoans);
  setText("ov-active-items", stats.activeItems);
  setText("ov-overdue", stats.overdueLoans);
  setText("ov-overdue-max", maxDays);
  setText("ov-week", stats.dueThisWeekLoans);
  setText("ov-available", stats.counts.available);
  setText("ov-rate", percent(stats.availableRate));

  renderOverdue(loans, items);
  renderWeek(loans, items);

  // 其他标签页完成借还后，本页自动刷新数字。
  window.addEventListener("storage", () => location.reload());
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && store.getRaw().loans.length !== loans.length) location.reload();
  });
}

init().catch(showFatal);

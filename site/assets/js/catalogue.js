// 目录页：关键词 × 类别 × 三态状态筛选；全部计算都来自共享规则模块。
import { ITEM_STATUS_LABELS, CONDITION_LABELS, depositFor, itemStatus } from "./rules.js";
import { createStore } from "./store.js";
import { $, loadData, esc, yuan, showFatal } from "./ui.js";

const state = { q: "", category: "all", status: "all" };
const STATUS_KEYS = ["all", "available", "onloan", "repair"];
let items = [];
let store = null;

function readUrl() {
  const params = new URLSearchParams(location.search);
  const q = (params.get("q") ?? "").trim();
  const category = params.get("category") ?? "all";
  const status = params.get("status") ?? "all";
  state.q = q;
  state.category = items.some((it) => it.category === category) ? category : "all";
  state.status = STATUS_KEYS.includes(status) ? status : "all";
}

function writeUrl() {
  const params = new URLSearchParams();
  if (state.q) params.set("q", state.q);
  if (state.category !== "all") params.set("category", state.category);
  if (state.status !== "all") params.set("status", state.status);
  const query = params.toString();
  history.replaceState(null, "", location.pathname + (query ? "?" + query : ""));
}

function matchesQuery(item, q) {
  if (!q) return true;
  const needle = q.toLowerCase();
  return [item.id, item.name, item.category, item.typeLabel, item.location, ...(item.tags ?? [])]
    .join(" ").toLowerCase().includes(needle);
}

function reasonFor(item, status) {
  if (status === "repair") return "维修中：" + (item.repairNote || "暂不可借");
  if (status === "onloan") return "出借中 · 归还后可借";
  return "在库可借 · 押金 " + yuan(depositFor(item.price));
}

function cardHtml(item, status) {
  const deposit = depositFor(item.price);
  const tags = (item.tags ?? []).map((tag) => '<span class="chip chip-neutral chip-plain">' + esc(tag) + '</span>').join("");
  const top = '<div class="item-top">' +
    '<div class="item-top-left"><span class="item-type">' + esc(item.typeLabel) + '</span><span class="item-id">' + esc(item.id) + '</span></div>' +
    '<span class="chip chip-' + status + '">' + ITEM_STATUS_LABELS[status] + '</span></div>';
  const name = '<h3 class="item-name">' + esc(item.name) + '</h3>';
  const meta = '<div class="item-meta"><span>' + esc(item.category) + '</span><span class="sep">·</span><span>标价 ' + yuan(item.price) + '</span><span class="sep">·</span><span>押金 ' + yuan(deposit) + '</span></div>';
  const where = '<div class="item-meta"><span>' + esc(item.location) + '</span><span class="sep">·</span><span>' + esc(CONDITION_LABELS[item.condition] ?? item.condition) + '</span></div>';
  const tagsHtml = '<div class="item-tags">' + tags + '</div>';
  const bottom = status === "available"
    ? '<div class="item-bottom"><span class="production">押金 ' + yuan(deposit) + ' · 当日可借</span><a class="item-action" href="loan.html?pick=' + encodeURIComponent(item.id) + '#loan-form">去借出 →</a></div>'
    : '<div class="item-bottom"><span class="production">' + esc(reasonFor(item, status)) + '</span><span class="item-action is-muted">暂不可借</span></div>';
  return '<article class="item-card" data-status="' + status + '" data-item-id="' + esc(item.id) + '">' + top + name + meta + where + tagsHtml + bottom + '</article>';
}

function render() {
  const loans = store.getLoans();
  const statusMap = new Map(items.map((it) => [it.id, itemStatus(it, loans)]));
  const counts = { all: items.length, available: 0, onloan: 0, repair: 0 };
  for (const status of statusMap.values()) counts[status] += 1;
  for (const key of STATUS_KEYS) {
    const badge = document.querySelector('[data-count="' + key + '"]');
    if (badge) badge.textContent = counts[key];
    const tab = document.querySelector('.status-tab[data-status="' + key + '"]');
    if (tab) tab.setAttribute("aria-pressed", String(key === state.status));
  }
  $("search-input").value = state.q;
  $("category-select").value = state.category;

  const visible = items.filter((item) => {
    if (state.category !== "all" && item.category !== state.category) return false;
    if (state.status !== "all" && statusMap.get(item.id) !== state.status) return false;
    return matchesQuery(item, state.q);
  });

  $("item-grid").innerHTML = visible.map((item) => cardHtml(item, statusMap.get(item.id))).join("");
  $("item-grid").hidden = visible.length === 0;
  $("catalogue-empty").hidden = visible.length !== 0;
  $("result-count").textContent = String(visible.length);
  $("result-deposit").textContent = yuan(visible.reduce((sum, item) => sum + depositFor(item.price), 0));
  const filtered = state.q !== "" || state.category !== "all" || state.status !== "all";
  $("clear-filters").hidden = !filtered;
  $("results-summary").setAttribute("data-total", String(visible.length));
}

function clearAll() {
  state.q = "";
  state.category = "all";
  state.status = "all";
  writeUrl();
  render();
}

function bind() {
  $("search-input").addEventListener("input", (event) => {
    state.q = event.target.value.trim();
    writeUrl();
    render();
  });
  $("category-select").addEventListener("change", (event) => {
    state.category = event.target.value;
    writeUrl();
    render();
  });
  document.querySelectorAll(".status-tab").forEach((button) => {
    button.addEventListener("click", () => {
      state.status = button.getAttribute("data-status");
      writeUrl();
      render();
    });
  });
  $("clear-filters").addEventListener("click", clearAll);
  $("empty-clear").addEventListener("click", clearAll);
  window.addEventListener("storage", () => location.reload());
}

async function init() {
  const data = await loadData();
  items = data.items;
  store = createStore({ items, seedLoans: data.seedLoans });
  readUrl();
  bind();
  render();
}

init().catch(showFatal);

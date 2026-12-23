// 幕间 · 浏览器端公共小工具：读种子、DOM 取值、轻提示。
import { esc, yuan, percent, shortDate, weekday } from "./format.js";

export { esc, yuan, percent, shortDate, weekday };

export function $(id) {
  return document.getElementById(id);
}

/** 种子数据位于仓库 data/，由 tools/serve.mjs 映射到同源 /data/ 路径。 */
export async function loadData() {
  const [itemsRes, loansRes] = await Promise.all([
    fetch(new URL("../../data/items.json", import.meta.url)),
    fetch(new URL("../../data/loans.json", import.meta.url))
  ]);
  if (!itemsRes.ok || !loansRes.ok) throw new Error("种子数据读取失败（HTTP " + [itemsRes.status, loansRes.status].join(" / ") + "）");
  const items = await itemsRes.json();
  const seedLoans = await loansRes.json();
  if (!Array.isArray(items) || !Array.isArray(seedLoans)) throw new Error("种子数据格式不正确");
  return { items, seedLoans };
}

export function setText(id, value) {
  const node = $(id);
  if (node) node.textContent = String(value);
}

export function toast(message, kind = "") {
  const region = $("toast-region");
  if (!region) return;
  const node = document.createElement("div");
  node.className = "toast" + (kind ? " " + kind : "");
  node.setAttribute("role", kind === "is-error" ? "alert" : "status");
  node.textContent = message;
  region.appendChild(node);
  setTimeout(() => node.remove(), 3600);
}

export function showFatal(error) {
  console.error(error);
  toast("页面暂时无法读取数据：" + (error && error.message ? error.message : String(error)), "is-error");
}

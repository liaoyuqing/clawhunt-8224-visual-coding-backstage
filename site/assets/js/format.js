// 文本与金额格式化（浏览器与 Node 共用）
export function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
}

export function yuan(amount) {
  return "¥" + String(amount);
}

export function percent(rate) {
  return rate === null || rate === undefined ? "—" : rate.toFixed(1) + "%";
}

export function shortDate(iso) {
  return typeof iso === "string" && iso.length === 10 ? iso.slice(5).replace("-", "/") : String(iso ?? "");
}

export function dateCn(iso) {
  return typeof iso === "string" && iso.length === 10 ? iso.slice(0, 4) + " 年 " + Number(iso.slice(5, 7)) + " 月 " + Number(iso.slice(8, 10)) + " 日" : String(iso ?? "");
}

export const WEEKDAYS = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
export function weekday(iso) {
  const [y, m, d] = String(iso).split("-").map(Number);
  return WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
}

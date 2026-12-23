// 测试辅助：读取种子数据与构造内存存储。
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(here, "..");
export function readSeed() {
  return {
    items: JSON.parse(fs.readFileSync(path.join(ROOT, "data", "items.json"), "utf8")),
    loans: JSON.parse(fs.readFileSync(path.join(ROOT, "data", "loans.json"), "utf8"))
  };
}
export function memoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem(key) { return map.has(key) ? map.get(key) : null; },
    setItem(key, value) { map.set(key, String(value)); },
    removeItem(key) { map.delete(key); },
    dump() { return Object.fromEntries(map); }
  };
}

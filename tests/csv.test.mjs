import test from "node:test";
import assert from "node:assert/strict";
import { readSeed } from "./helpers.mjs";
import { EXPECTED } from "./expected.mjs";
import { CSV_BOM, CSV_EOL, buildCsv, csvCell, csvFilename, csvRows } from "../site/assets/js/csv.js";

const { items, loans } = readSeed();
const csv = buildCsv(items, loans);
const lines = csv.slice(1).split(CSV_EOL);

function parseLine(line) {
  const out = []; let cur = ""; let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i += 1; }
      else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") { out.push(cur); cur = ""; }
    else cur += ch;
  }
  out.push(cur);
  return out;
}

test("CSV：UTF-8 BOM、CRLF、11 列、30 数据行", () => {
  assert.equal(csv.charCodeAt(0), 0xfeff);
  assert.equal(csv.startsWith(CSV_BOM), true);
  assert.equal(csv.endsWith(CSV_EOL), true);
  const table = lines.filter((line) => line.length > 0).map(parseLine);
  assert.equal(table.length, 31);
  assert.deepEqual(table[0], EXPECTED.csvColumns);
  assert.equal(table[0].length, 11);
  for (const row of table) assert.equal(row.length, 11);
  assert.equal(new Set(table.slice(1).map((r) => r[0])).size, 30);
  assert.deepEqual(table.slice(1).map((r) => r[0]), [...table.slice(1).map((r) => r[0])].sort());
});

test("CSV：种子行数值与规则口径一致", () => {
  const table = lines.filter((line) => line.length > 0).map(parseLine);
  const row = (id) => table.find((r) => r[0] === id);
  const l13 = row("L-2026-013");
  assert.deepEqual(l13.slice(0, 10), ["L-2026-013", "林青禾", "《雾港来信》", "2026-02-28", "2026-03-10", "逾期", "2", "3", "258", "60"]);
  assert.match(l13[10], /^P-001 黄铜台灯「萤火」×1（未还）；C-009 酒红丝绒长裙×1（2026-03-09 已还）；C-021 黑色宽檐礼帽×1（未还）$/);
  const l15 = row("L-2026-015");
  assert.deepEqual(l15.slice(5, 10), ["逾期", "1", "2", "83", "25"]);
  const l18 = row("L-2026-018");
  assert.deepEqual(l18.slice(5, 10), ["在借", "2", "2", "65", "0"]);
  const l01 = row("L-2026-001");
  assert.deepEqual(l01.slice(5, 10), ["已归还", "0", "2", "129", "0"]);
  const late = row("L-2026-004");
  assert.deepEqual(late.slice(5, 10), ["已归还", "0", "1", "63", "10"]); // 逾期 2 天 ¥10，已还件按实际归还日计
  const total = table.slice(1).reduce((acc, r) => acc + Number(r[9]), 0);
  assert.equal(total, 190);
  const activeRows = table.slice(1).filter((r) => r[5] !== "已归还");
  assert.equal(activeRows.length, 18);
});

test("CSV：转义逗号、引号与换行，文件名固定", () => {
  assert.equal(csvCell("普通"), "普通");
  assert.equal(csvCell("甲,乙"), '"甲,乙"');
  assert.equal(csvCell('他说"好"'), '"他说""好"""');
  assert.equal(csvCell("甲\n乙"), '"甲\n乙"');
  assert.equal(csvFilename(), EXPECTED.csvFilename);
  assert.equal(csvFilename(), "clawhunt-8224-loans-2026-03-16.csv");
  const odd = [{ id: "L-2026-999", borrower: '甲,"乙"', production: "《丙》", borrowedAt: "2026-03-16", dueAt: "2026-03-17", lines: [{ itemId: "P-009", qty: 1, returnedAt: null }] }];
  const text = buildCsv(items, odd);
  const parsed = parseLine(text.slice(1).split(CSV_EOL)[1]);
  assert.equal(parsed[1], '甲,"乙"');
  assert.equal(parsed.length, 11);
});

test("CSV 行数据：动态归还后费用与状态更新", () => {
  const copy = JSON.parse(JSON.stringify(loans));
  const l18 = copy.find((l) => l.id === "L-2026-018");
  l18.lines[0].returnedAt = "2026-03-16";
  const rows = csvRows(items, copy).filter((r) => r[0] === "L-2026-018");
  assert.equal(rows.length, 1);
  assert.equal(rows[0][5], "在借"); // 仍有一件未还
  assert.equal(rows[0][6], 1);
  assert.equal(rows[0][9], 0);
  const l13 = copy.find((l) => l.id === "L-2026-013");
  l13.lines[1].returnedAt = "2026-03-16"; // 原为 03-09 按时归还，改为逾期 6 天
  const r13 = csvRows(items, copy).find((r) => r[0] === "L-2026-013");
  assert.equal(r13[9], 90); // 三件各有 6 天逾期费 ¥30
});

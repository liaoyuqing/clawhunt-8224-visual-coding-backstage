// 仓库自检：四部分完整性、数据、rubric、PNG 尺寸、卫生红线、逐文件 SHA-256。
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const problems = [];
const requireFile = (rel) => { if (!fs.existsSync(path.join(root, rel))) problems.push('missing file: ' + rel); };
const requireDir = (rel) => { if (!fs.existsSync(path.join(root, rel)) || !fs.statSync(path.join(root, rel)).isDirectory()) problems.push('missing directory: ' + rel); };
const check = (ok, message) => { if (!ok) problems.push(message); };
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

// 1. AC1 四部分：原始需求、输入素材、可运行参考成品、rubric。
for (const rel of ['brief/v1.md','brief/v2.md','brief/v3.md','rubric.md']) requireFile(rel);
for (const rel of ['design','data','site','tools','tests','screenshots','evidence']) requireDir(rel);
for (const rel of ['site/index.html','site/catalogue.html','site/loan.html','site/dashboard.html','site/assets/css/app.css','design/tokens.md','data/items.json','data/loans.json','data/dictionary.md','tools/serve.mjs','design/01-overview.svg','design/02-catalogue.svg','design/03-loan.svg','design/04-dashboard.svg']) requireFile(rel);
const fourParts = problems.filter((p) => p.startsWith('missing ')).length === 0;
if (fourParts) console.log('AC1 four-parts OK');

// 2. Rubric：V 8 + F 10 + Q 6 = 24，每条一行且只判是/否。
const rubric = read('rubric.md');
const ids = [...rubric.matchAll(/^\|\s*((?:V|F|Q)\d+)\s*\|/gm)].map((m) => m[1]);
const expectedIds = [...Array.from({length:8},(_,i)=>'V'+(i+1)), ...Array.from({length:10},(_,i)=>'F'+(i+1)), ...Array.from({length:6},(_,i)=>'Q'+(i+1))];
const rubricRows = rubric.split('\n').filter((l) => /^\|\s*(?:V|F|Q)\d+\s*\|/.test(l));
const rubricOk = expectedIds.every((id) => ids.filter((x) => x === id).length === 1) && ids.length === 24 && rubricRows.every((l) => l.includes('是 / 否'));
check(rubricOk, 'rubric must have exactly V1-V8,F1-F10,Q1-Q6 once each with yes/no criteria');
console.log('rubric V8/F10/Q6 = ' + ids.length + (rubricOk ? ' OK' : ' FAIL'));

// 3. 数据种子与基础规则量。
let items = [], loans = [];
try { items = JSON.parse(read('data/items.json')); loans = JSON.parse(read('data/loans.json')); } catch (e) { problems.push('invalid JSON: ' + e.message); }
const types = items.reduce((a, it) => { a[it.type] = (a[it.type] || 0) + 1; return a; }, {});
const cats = new Set(items.map((it) => it.category));
const idsUnique = new Set(items.map((it) => it.id)).size === items.length && new Set(loans.map((l) => l.id)).size === loans.length;
const idsExist = loans.every((l) => l.lines.every((ln) => items.some((it) => it.id === ln.itemId)));
const dataOk = items.length === 60 && loans.length === 30 && types.prop === 36 && types.costume === 24 && cats.size === 9 && idsUnique && idsExist;
check(dataOk, 'seed data shape/count failed');
console.log('dataset items=' + items.length + ' loans=' + loans.length + ' types=' + JSON.stringify(types) + ' categories=' + cats.size + (dataOk ? ' OK' : ' FAIL'));

// 4. PNG 实读 IHDR 宽高；SVG 读 viewBox。
const pngSize = (rel) => { const b = fs.readFileSync(path.join(root, rel)); const sig = [137,80,78,71,13,10,26,10]; if (!sig.every((v, i) => b[i] === v)) throw new Error('bad PNG signature ' + rel); return { width: b.readUInt32BE(16), height: b.readUInt32BE(20), bytes: b.length }; };
let imagesOk = true;
for (const n of ['01-overview','02-catalogue','03-loan','04-dashboard']) {
  requireFile('design/' + n + '.png'); requireFile('design/' + n + '.svg');
  try {
    const s = pngSize('design/' + n + '.png'); if (s.width !== 1440 || s.height !== 900 || s.bytes < 10000) imagesOk = false;
    const svg = read('design/' + n + '.svg'); if (!svg.includes('viewBox="0 0 1440 900"')) imagesOk = false;
  } catch (e) { problems.push(e.message); imagesOk = false; }
}
for (const page of ['index','catalogue','loan','dashboard']) for (const [mode, w, h] of [['desktop',1440,900],['mobile',375,812]]) {
  const rel = 'screenshots/' + page + '-' + mode + '.png'; requireFile(rel);
  try { const s = pngSize(rel); if (s.width !== w || s.height !== h || s.bytes < 10000) imagesOk = false; } catch (e) { problems.push(e.message); imagesOk = false; }
}
check(imagesOk, 'design/screenshot image dimensions or SVG viewBox failed');
console.log('images design=4 screenshots=8 ' + (imagesOk ? 'OK' : 'FAIL'));

// 5. 卫生红线：密钥前缀、认证头、本机网络字面量、空壳词、本机盘符路径、裸 IP、40 位提交摘要、raw 域名。
const banned = [
  ['key-prefix', 'cp' + 'h_'],
  ['auth-header', 'Authorization' + ': Bearer'],
  ['loopback-name', 'local' + 'host'],
  ['empty-word-en', 'place' + 'holder'],
  ['empty-word-zh', String.fromCharCode(0x5360, 0x4f4d)],
  ['x-word', 'x' + 'xx'],
  ['unfinished-marker', 'TO' + 'DO'],
  ['raw-domain', 'raw.' + 'githubusercontent.com']
];
const regexes = [
  ['ipv4', new RegExp('\\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b')],
  ['commit-like-hex', /\b[0-9a-f]{40}\b/i],
  ['drive-path', /(?:^|[\s"'(])(?:[A-Za-z]):[\\/]/]
];
const binExt = new Set(['.png','.jpg','.jpeg','.gif','.webp','.ico']);
function walk(dir) { const out = []; for (const entry of fs.readdirSync(dir, { withFileTypes: true })) { if (entry.name === '.git') continue; const full = path.join(dir, entry.name); if (entry.isDirectory()) out.push(...walk(full)); else out.push(path.relative(root, full).split(path.sep).join('/')); } return out; }
const allFiles = walk(root).sort();
let hygieneOk = true;
for (const rel of allFiles) {
  if (binExt.has(path.extname(rel).toLowerCase())) continue;
  const text = read(rel);
  for (const [name, needle] of banned) { if (text.toLowerCase().includes(needle.toLowerCase())) { problems.push('hygiene ' + name + ': ' + rel); hygieneOk = false; } }
  for (const [name, re] of regexes) { if (re.test(text)) { problems.push('hygiene ' + name + ': ' + rel); hygieneOk = false; } }
}
check(hygieneOk, 'hygiene scan failed');
console.log('hygiene scan ' + (hygieneOk ? 'OK' : 'FAIL'));

// 6. PROVENANCE：逐文件路径、字节、SHA-256，覆盖除清单自身外的全部跟踪材料。
let provenanceOk = false;
if (!fs.existsSync(path.join(root, 'PROVENANCE.md'))) { problems.push('missing PROVENANCE.md'); }
else {
  const text = read('PROVENANCE.md');
  const entries = new Map();
  for (const line of text.split('\n')) { const m = line.match(/^\|\s*`([^`]+)`\s*\|\s*(\d+)\s*\|\s*`?([a-f0-9]{64})`?\s*\|/); if (m) entries.set(m[1], { bytes: Number(m[2]), sha: m[3] }); }
  const expected = allFiles.filter((rel) => rel !== 'PROVENANCE.md');
  provenanceOk = expected.length > 0 && expected.length === entries.size;
  for (const rel of expected) {
    const e = entries.get(rel); if (!e) { provenanceOk = false; problems.push('provenance missing entry: ' + rel); continue; }
    const b = fs.readFileSync(path.join(root, rel)); const sha = crypto.createHash('sha256').update(b).digest('hex');
    if (b.length !== e.bytes || sha !== e.sha) { provenanceOk = false; problems.push('provenance mismatch: ' + rel); }
  }
  for (const rel of entries.keys()) if (!expected.includes(rel)) { provenanceOk = false; problems.push('provenance extra entry: ' + rel); }
  check(provenanceOk, 'provenance coverage or digest failed');
  if (provenanceOk) console.log('provenance OK');
}

if (problems.length) { for (const p of problems) console.error('CHECK FAILED: ' + p); process.exit(1); }
console.log('ALL CHECKS PASSED EXIT=0');
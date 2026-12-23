#!/usr/bin/env node
// 幕间 · 零依赖静态服务器：只读托管 site/ 页面与 data/ 种子数据，Node 18+ 内置模块实现。
import http from "node:http";
import { createReadStream, promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SITE = path.join(ROOT, "site");
const DATA = path.join(ROOT, "data");
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".md": "text/markdown; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".csv": "text/csv; charset=utf-8",
  ".ico": "image/x-icon"
};
const PAGES = new Set(["/", "/index.html", "/catalogue.html", "/loan.html", "/dashboard.html"]);

function parseArgs(argv) {
  let port = Number(process.env.PORT ?? 8224);
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--port" || argv[i] === "-p") port = Number(argv[i + 1]);
    if (argv[i] === "--help" || argv[i] === "-h") {
      process.stdout.write("用法：node tools/serve.mjs [--port 8224]\n环境变量 PORT 可指定端口；--port 0 由系统分配端口。\n");
      process.exit(0);
    }
  }
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    process.stderr.write("端口无效：需要 0 到 65535 的整数\n");
    process.exit(2);
  }
  return { port };
}

function send(res, status, body, headers = {}) {
  res.writeHead(status, { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", ...headers });
  res.end(body);
}

function resolveRequestPath(pathname) {
  let decoded;
  try { decoded = decodeURIComponent(pathname); } catch { return null; }
  if (decoded.includes("\0") || decoded.includes("\\")) return null;
  if (decoded === "/favicon.ico") return { empty: true };
  if (PAGES.has(decoded)) return { file: path.join(SITE, decoded === "/" ? "index.html" : decoded.slice(1)) };
  if (decoded.startsWith("/assets/")) {
    const file = path.resolve(SITE, decoded.slice(1));
    if (!file.startsWith(SITE + path.sep)) return null;
    return { file };
  }
  if (decoded.startsWith("/data/")) {
    const file = path.resolve(DATA, decoded.slice("/data/".length));
    if (!file.startsWith(DATA + path.sep)) return null;
    return { file };
  }
  return null;
}

async function handle(req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    return send(res, 405, "仅支持 GET 与 HEAD\n", { Allow: "GET, HEAD" });
  }
  const url = new URL(req.url ?? "/", "http://request.invalid");
  const target = resolveRequestPath(url.pathname);
  if (!target) return send(res, 404, "未找到该页面或资源\n");
  if (target.empty) { res.writeHead(204); return res.end(); }
  let stat;
  try {
    stat = await fs.stat(target.file);
    if (!stat.isFile()) return send(res, 404, "未找到该页面或资源\n");
  } catch {
    return send(res, 404, "未找到该页面或资源\n");
  }
  const ext = path.extname(target.file).toLowerCase();
  const isStaticAsset = ext !== ".html" && ext !== ".json";
  res.writeHead(200, {
    "Content-Type": MIME[ext] ?? "application/octet-stream",
    "Content-Length": stat.size,
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff"
  });
  if (req.method === "HEAD") return res.end();
  const stream = createReadStream(target.file);
  stream.on("error", () => res.destroy());
  stream.pipe(res);
}

export function createStaticServer() {
  return http.createServer((req, res) => {
    handle(req, res).catch((error) => {
      if (!res.headersSent) send(res, 500, "服务器内部错误\n");
      else res.destroy();
      console.error(error);
    });
  });
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const { port } = parseArgs(process.argv.slice(2));
  const server = createStaticServer();
  server.on("error", (error) => {
    if (error.code === "EADDRINUSE") process.stderr.write("端口 " + port + " 已被占用，可用 --port 指定其他端口。\n");
    else process.stderr.write("服务启动失败：" + error.message + "\n");
    process.exit(1);
  });
  server.listen(port, () => {
    const actual = server.address().port;
    process.stdout.write("幕间借还台已启动 · 端口 " + actual + " · 打开根路径 / 即可进入总览\n");
  });
  const shutdown = () => server.close(() => process.exit(0));
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

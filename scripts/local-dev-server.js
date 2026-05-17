/**
 * 로컬 개발 서버: index.html 정적 제공 + /api/* 서버리스 핸들러
 * 실행: npm run dev  →  http://localhost:3000
 */
require("./load-env");

const http = require("http");
const fs = require("fs");
const path = require("path");
const { URL } = require("url");

const { root } = require("./load-env");
const PORT = Number(process.env.PORT) || 3000;

/** @type {Record<string, (req: import('http').IncomingMessage, res: import('http').ServerResponse) => Promise<void>>} */
const API_ROUTES = {
  "/api/analyze-company": require(path.join(root, "api", "analyze-company.js")),
  "/api/comtrade": require(path.join(root, "api", "comtrade.js")),
  "/api/match-programs": require(path.join(root, "api", "match-programs.js")),
};

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

/**
 * Vercel 핸들러용 res 래퍼
 * @param {import('http').ServerResponse} serverRes
 */
function createHandlerRes(serverRes) {
  let statusCode = 200;
  /** @type {Record<string, string | number>} */
  const headers = {};
  return {
    setHeader(/** @type {string} */ k, /** @type {string} */ v) {
      headers[k] = v;
    },
    status(/** @type {number} */ c) {
      statusCode = c;
      return this;
    },
    json(/** @type {Record<string, unknown>} */ o) {
      if (!headers["Content-Type"]) {
        headers["Content-Type"] = "application/json; charset=utf-8";
      }
      serverRes.writeHead(statusCode, headers);
      serverRes.end(JSON.stringify(o));
    },
    end() {
      serverRes.writeHead(statusCode, headers);
      serverRes.end();
    },
  };
}

/**
 * @param {import('http').IncomingMessage} req
 * @param {import('http').ServerResponse} res
 * @param {string} pathname
 */
async function handleApi(req, res, pathname) {
  // 개발 중 api/*.js 수정 시 require 캐시 없이 최신 코드 로드
  const apiFile = path.join(root, "api", pathname.replace("/api/", "") + ".js");
  if (fs.existsSync(apiFile)) {
    const resolved = require.resolve(apiFile);
    if (require.cache[resolved]) delete require.cache[resolved];
  }
  const handler = fs.existsSync(apiFile) ? require(apiFile) : API_ROUTES[pathname];
  if (!handler) {
    res.writeHead(404, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ error: "API Not Found" }));
    return;
  }

  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks);
  if (raw.length) {
    try {
      req.body = JSON.parse(raw.toString("utf8"));
    } catch {
      res.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ error: "JSON 파싱 실패" }));
      return;
    }
  } else {
    req.body = {};
  }

  const mockRes = createHandlerRes(res);
  try {
    await handler(req, mockRes);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (!res.headersSent) {
      res.writeHead(500, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ error: "서버 오류", detail: msg }));
    }
  }
}

/**
 * @param {import('http').IncomingMessage} req
 * @param {import('http').ServerResponse} res
 * @param {string} urlPath
 */
function serveStatic(req, res, urlPath) {
  let rel = urlPath === "/" ? "/index.html" : urlPath;
  const safe = path.normalize(rel).replace(/^(\.\.[/\\])+/, "");
  const filePath = path.join(root, safe);
  if (!filePath.startsWith(root)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404);
    res.end("Not Found");
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  const type = MIME[ext] || "application/octet-stream";
  res.writeHead(200, { "Content-Type": type });
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer((req, res) => {
  const parsed = new URL(req.url || "/", `http://localhost:${PORT}`);
  const pathname = parsed.pathname;

  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  if (pathname.startsWith("/api/")) {
    void handleApi(req, res, pathname);
    return;
  }

  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405);
    res.end("Method Not Allowed");
    return;
  }

  serveStatic(req, res, pathname);
});

server.listen(PORT, () => {
  const openai = process.env.OPENAI_API_KEY ? "설정됨" : "미설정";
  const comtrade = process.env.UN_COMTRADE_API_KEY ? "설정됨" : "미설정";
  console.log(`\n코리요 수출준비 진단소 — 로컬 서버`);
  console.log(`  URL: http://localhost:${PORT}`);
  console.log(`  OPENAI_API_KEY: ${openai}`);
  console.log(`  UN_COMTRADE_API_KEY: ${comtrade}`);
  console.log(`\n동작 확인: npm run verify\n`);
});

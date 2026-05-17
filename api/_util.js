/**
 * API 키는 프로젝트 .env(OPENAI_API_KEY, UN_COMTRADE_API_KEY)만 사용.
 * 로컬 개발·서버리스 공통: 핸들러 로드 시 .env → process.env
 */
const path = require("path");
require(path.join(__dirname, "..", "scripts", "load-env.js"));

/** @type {ReadonlySet<string>} */
const API_KEY_ENV_NAMES = new Set(["OPENAI_API_KEY", "UN_COMTRADE_API_KEY"]);

/**
 * Vercel Serverless에서 POST JSON 본문 읽기 (런타임에 따라 req.body가 이미 파싱된 경우도 처리)
 * @param {import('http').IncomingMessage} req
 * @returns {Promise<Record<string, unknown>>}
 */
async function readJsonBody(req) {
  if (req.body && typeof req.body === "object" && !Buffer.isBuffer(req.body)) {
    return /** @type {Record<string, unknown>} */ (req.body);
  }
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString("utf8");
  if (!raw.trim()) return {};
  return JSON.parse(raw);
}

/**
 * @param {unknown} v
 * @returns {string}
 */
function safeString(v) {
  if (v === null || v === undefined) return "";
  return String(v).trim();
}

/**
 * @param {unknown} v
 * @returns {string[]}
 */
function safeStringArray(v) {
  if (!Array.isArray(v)) return [];
  return v.map((x) => safeString(x)).filter(Boolean);
}

/**
 * .env → process.env 값 (앞뒤 공백 제거)
 * @param {string} name
 * @returns {string}
 */
function getEnv(name) {
  const v = process.env[name];
  if (v === undefined || v === null) return "";
  return String(v).trim();
}

/**
 * 외부 API 호출용 키 — .env에 정의된 이름만 허용 (요청 body·쿼리에서 키 받지 않음)
 * @param {"OPENAI_API_KEY"|"UN_COMTRADE_API_KEY"} name
 * @returns {string}
 */
function getApiKey(name) {
  if (!API_KEY_ENV_NAMES.has(name)) return "";
  return getEnv(name);
}

module.exports = { readJsonBody, safeString, safeStringArray, getEnv, getApiKey };

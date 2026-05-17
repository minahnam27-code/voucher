/**
 * 로컬 스크립트·개발 서버용 .env 로드 (값 trim)
 */
const fs = require("fs");
const path = require("path");
const dotenv = require("dotenv");

const root = path.join(__dirname, "..");
const envPath = path.join(root, ".env");

if (fs.existsSync(envPath)) {
  dotenv.config({ path: envPath });
}

const TRIM_KEYS = ["OPENAI_API_KEY", "UN_COMTRADE_API_KEY"];
for (const k of TRIM_KEYS) {
  if (process.env[k]) {
    process.env[k] = String(process.env[k]).trim();
  }
}

/** 예전 이름 → UN_COMTRADE_API_KEY 로 통일 */
if (!process.env.UN_COMTRADE_API_KEY) {
  for (const alias of [
    "UN_COMTRADE_SUBSCRIPTION_KEY",
    "COMTRADE_API_KEY",
    "UN_COMTRADE_KEY",
  ]) {
    const v = process.env[alias];
    if (v && String(v).trim()) {
      process.env.UN_COMTRADE_API_KEY = String(v).trim();
      break;
    }
  }
}

module.exports = { root, envPath };

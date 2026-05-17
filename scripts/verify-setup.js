/**
 * .env API 키 및 /api 핸들러 동작 검증
 * 실행: npm run verify
 */
require("./load-env");

const path = require("path");
const { root } = require("./load-env");

const BASE = process.env.VERIFY_BASE_URL || `http://localhost:${process.env.PORT || 3000}`;

/** @type {{ name: string; ok: boolean; detail: string }[]} */
const results = [];

/**
 * @param {string} name
 * @param {boolean} ok
 * @param {string} detail
 */
function record(name, ok, detail) {
  results.push({ name, ok, detail });
  const mark = ok ? "OK " : "FAIL";
  console.log(`${mark}  ${name}`);
  if (detail) console.log(`      ${detail}`);
}

/**
 * @param {string} key
 */
function maskKey(key) {
  const t = String(key).trim();
  if (t.length <= 8) return "(너무 짧음)";
  return `${t.slice(0, 4)}…${t.slice(-4)} (${t.length}자)`;
}

function checkEnvVars() {
  const openai = String(process.env.OPENAI_API_KEY || "").trim();
  const comtrade = String(process.env.UN_COMTRADE_API_KEY || "").trim();
  const hasLeadingSpace =
    (process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY !== openai) ||
    (process.env.UN_COMTRADE_API_KEY && process.env.UN_COMTRADE_API_KEY !== comtrade);

  record(
    "환경변수 OPENAI_API_KEY",
    openai.length > 10,
    openai ? maskKey(openai) : ".env 에 OPENAI_API_KEY 가 없습니다."
  );
  record(
    "환경변수 UN_COMTRADE_API_KEY",
    comtrade.length > 8,
    comtrade ? maskKey(comtrade) : ".env 에 UN_COMTRADE_API_KEY 가 없습니다."
  );
  if (hasLeadingSpace) {
    record(
      ".env 형식(공백)",
      false,
      "= 뒤에 공백이 있으면 키가 깨질 수 있습니다. OPENAI_API_KEY=값 형태로 수정하세요."
    );
  }
}

async function testOpenAiDirect() {
  const key = String(process.env.OPENAI_API_KEY || "").trim();
  if (!key) {
    record("OpenAI API 직접 호출", false, "키 없음 — 건너뜀");
    return;
  }
  try {
    const res = await fetch("https://api.openai.com/v1/models", {
      headers: { Authorization: `Bearer ${key}` },
    });
    const ok = res.ok;
    const text = ok ? "" : (await res.text()).slice(0, 200);
    record(
      "OpenAI API 직접 호출",
      ok,
      ok ? `HTTP ${res.status} — 키 유효` : `HTTP ${res.status}: ${text}`
    );
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    record("OpenAI API 직접 호출", false, msg);
  }
}

async function testComtradeDirect() {
  const key = String(process.env.UN_COMTRADE_API_KEY || "").trim();
  if (!key) {
    record("UN Comtrade API 직접 호출", false, "키 없음 — 건너뜀");
    return;
  }
  const year = new Date().getFullYear() - 1;
  const qs = new URLSearchParams({
    cmdCode: "850440",
    period: String(year),
    reporterCode: "842",
    partnerCode: "0",
    flowCode: "M",
    maxrecords: "5",
    "subscription-key": key,
  });
  try {
    const res = await fetch(`https://comtradeapi.un.org/data/v1/get/C/A/HS?${qs.toString()}`);
    const ok = res.ok;
    let detail = `HTTP ${res.status}`;
    if (!ok) {
      detail += ` — ${(await res.text()).slice(0, 180)}`;
    } else {
      /** @type {{ data?: unknown[] }} */
      const j = await res.json();
      const n = Array.isArray(j.data) ? j.data.length : 0;
      detail += ` — data ${n}건 (HS 850440, 미국, ${year})`;
    }
    record("UN Comtrade API 직접 호출", ok, detail);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    record("UN Comtrade API 직접 호출", false, msg);
  }
}

/**
 * @param {string} routePath
 * @param {Record<string, unknown>} body
 */
async function invokeHandlerDirect(routePath, body) {
  const file = routePath.replace("/api/", "");
  const handler = require(path.join(root, "api", `${file}.js`));
  const req = { method: "POST", body };
  let statusCode = 200;
  /** @type {Record<string, unknown> | null} */
  let payload = null;
  const res = {
    setHeader() {},
    status(/** @type {number} */ c) {
      statusCode = c;
      return this;
    },
    json(/** @type {Record<string, unknown>} */ o) {
      payload = o;
    },
  };
  await handler(req, res);
  return { statusCode, payload };
}

async function testHandlersDirect() {
  try {
    const company = await invokeHandlerDirect("/api/analyze-company", {
      companyName: "검증테스트",
      mainProduct: "전력변환장치",
      productDescription: "테스트용 최소 입력",
    });
    const okCompany =
      company.statusCode === 200 &&
      company.payload !== null &&
      typeof company.payload.industry === "string";
    record(
      "핸들러 /api/analyze-company",
      okCompany,
      okCompany
        ? `HTTP ${company.statusCode}, industry 필드 수신`
        : `HTTP ${company.statusCode} — ${JSON.stringify(company.payload).slice(0, 120)}`
    );
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    record("핸들러 /api/analyze-company", false, msg);
  }

  try {
    const trade = await invokeHandlerDirect("/api/comtrade", {
      hscode: "850440",
      targetCountry: "베트남",
    });
    const okTrade =
      trade.statusCode === 200 &&
      trade.payload !== null &&
      typeof trade.payload.hscode === "string";
    record(
      "핸들러 /api/comtrade",
      okTrade,
      okTrade
        ? `HTTP ${trade.statusCode}, hscode=${trade.payload.hscode}`
        : `HTTP ${trade.statusCode} — ${JSON.stringify(trade.payload).slice(0, 120)}`
    );
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    record("핸들러 /api/comtrade", false, msg);
  }

  try {
    const fixture = require(path.join(root, "test", "fixtures", "match-programs", "sample-legacy.json"));
    const match = await invokeHandlerDirect("/api/match-programs", fixture);
    const recs = match.payload && Array.isArray(match.payload.recommendations) ? match.payload.recommendations : [];
    const okMatch = match.statusCode === 200 && recs.length > 0;
    record(
      "핸들러 /api/match-programs",
      okMatch,
      okMatch ? `HTTP ${match.statusCode}, 추천 ${recs.length}건` : `HTTP ${match.statusCode}`
    );
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    record("핸들러 /api/match-programs", false, msg);
  }
}

/**
 * dev 서버가 떠 있을 때 HTTP로 재검증 (선택)
 */
async function testHttpIfServerUp() {
  try {
    const res = await fetch(`${BASE}/api/analyze-company`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        companyName: "HTTP검증",
        mainProduct: "테스트",
        productDescription: "로컬 서버 경유",
      }),
      signal: AbortSignal.timeout(60000),
    });
    const data = await res.json();
    const ok = res.ok && typeof data.industry === "string";
    record(
      `HTTP ${BASE}/api/analyze-company`,
      ok,
      ok ? `HTTP ${res.status}` : `HTTP ${res.status} — ${JSON.stringify(data).slice(0, 100)}`
    );
  } catch {
    record(
      `HTTP ${BASE}/api/analyze-company`,
      true,
      "로컬 서버 미실행 — npm run dev 후 다시 verify 하면 HTTP 검증도 됩니다. (선택)"
    );
  }
}

async function main() {
  console.log("=== 코리요 진단소 환경·API 검증 ===\n");
  checkEnvVars();
  console.log("");
  await testOpenAiDirect();
  await testComtradeDirect();
  console.log("");
  await testHandlersDirect();
  console.log("");
  await testHttpIfServerUp();

  const failed = results.filter((r) => !r.ok);
  console.log("\n--- 요약 ---");
  console.log(`통과: ${results.length - failed.length} / ${results.length}`);
  if (failed.length) {
    console.log("\n실패 항목:");
    for (const f of failed) {
      console.log(`  - ${f.name}: ${f.detail}`);
    }
    process.exit(1);
  }
  console.log("\n모든 필수 검증 통과. 브라우저에서 npm run dev → http://localhost:3000 으로 UI를 확인하세요.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

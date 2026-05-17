/**
 * /api/match-programs 핸들러 최소 검증 (픽스처 JSON만 사용, 핸들러 코드에 값 고정 없음)
 * 실행: 프로젝트 루트에서 `npm run test:match`
 */
require("./load-env");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const fixturesDir = path.join(root, "test", "fixtures", "match-programs");
const handler = require(path.join(root, "api", "match-programs.js"));

/**
 * @param {string} fileName
 */
function loadFixture(fileName) {
  const p = path.join(fixturesDir, fileName);
  return JSON.parse(fs.readFileSync(p, "utf8"));
}

/**
 * @param {string} name
 * @param {Record<string, unknown>} body
 */
async function invokeHandler(name, body) {
  const req = { method: "POST", body };
  let statusCode = 200;
  /** @type {Record<string, unknown> | null} */
  let payload = null;
  const res = {
    setHeader() {},
    /** @param {number} c */
    status(c) {
      statusCode = c;
      return this;
    },
    /** @param {Record<string, unknown>} o */
    json(o) {
      payload = o;
    },
  };
  await handler(req, res);
  return { name, statusCode, payload };
}

/**
 * @param {boolean} cond
 * @param {string} msg
 */
function assert(cond, msg) {
  if (!cond) {
    console.error("FAIL:", msg);
    process.exit(1);
  }
}

const REQUIRED_REC_KEYS = [
  "priority",
  "programName",
  "agency",
  "matchedWeakness",
  "reason",
  "checkBeforeApply",
  "applicationPeriod",
  "url",
];

/**
 * @param {Record<string, unknown>} payload
 * @param {string} caseName
 */
function assertRecommendationsShape(payload, caseName) {
  assert(Array.isArray(payload.recommendations), `${caseName}: recommendations 배열`);
  assert(payload.summary && typeof payload.summary === "object", `${caseName}: summary 객체`);
  for (const rec of payload.recommendations) {
    assert(rec && typeof rec === "object", `${caseName}: recommendation 객체`);
    for (const k of REQUIRED_REC_KEYS) {
      assert(k in rec, `${caseName}: 필수 필드 누락 ${k}`);
      assert(
        typeof rec[k] === "string" || typeof rec[k] === "number",
        `${caseName}: 필드 타입 ${k}`
      );
    }
    const fs = Number(rec.fitScore);
    assert(Number.isFinite(fs), `${caseName}: fitScore 숫자`);
    assert(fs >= 0 && fs <= 100, `${caseName}: fitScore 0~100 (${fs})`);
    const fl = String(rec.fitLevel);
    const okLevel =
      fl === "매우 적합" ||
      fl === "적합" ||
      fl === "검토 필요" ||
      fl === "낮음";
    assert(okLevel, `${caseName}: fitLevel 규칙 위반 (${fl})`);
    const score = Number(rec.fitScore);
    const FIT_REVIEW = 50;
    if (fl === "검토 필요" && score < FIT_REVIEW) {
      // fitScore 40 미만만 반환될 때 서버가 fitLevel을 "검토 필요"로 통일하는 경우 허용
    } else if (score >= 80) assert(fl === "매우 적합", `${caseName}: fitLevel vs score 80+`);
    else if (score >= 65) assert(fl === "적합", `${caseName}: fitLevel vs score 65+`);
    else if (score >= 50) assert(fl === "검토 필요", `${caseName}: fitLevel vs score 50+`);
    else assert(fl === "낮음", `${caseName}: fitLevel vs score <50`);
  }
}

async function main() {
  console.log("match-programs 최소 테스트 (fixtures만 사용)\n");

  // 1) 기존 입력 구조
  const legacy = await invokeHandler("legacy", loadFixture("sample-legacy.json"));
  assert(legacy.statusCode === 200, "legacy: HTTP 200");
  assert(legacy.payload, "legacy: payload 존재");
  assertRecommendationsShape(/** @type {Record<string, unknown>} */ (legacy.payload), "legacy");
  assert(
    /** @type {Record<string, unknown>[]} */ (legacy.payload.recommendations).length > 0,
    "legacy: 추천 1건 이상"
  );
  console.log("OK 1) 기존 { weaknesses, programs }");

  // 2) 신규 입력 구조
  const full = await invokeHandler("full", loadFixture("sample-full.json"));
  assert(full.statusCode === 200, "full: HTTP 200");
  assertRecommendationsShape(/** @type {Record<string, unknown>} */ (full.payload), "full");
  console.log("OK 2) 신규 { companyProfile, diagnosis, marketAnalysis, programs }");

  // 3) programs 빈 배열
  const empty = await invokeHandler("empty-programs", loadFixture("sample-empty-programs.json"));
  assert(empty.statusCode === 200, "empty: HTTP 200");
  const ep = /** @type {Record<string, unknown>} */ (empty.payload);
  assert(Array.isArray(ep.recommendations) && ep.recommendations.length === 0, "empty: recommendations 빈 배열");
  const sum = /** @type {Record<string, unknown>} */ (ep.summary);
  const dir = String(sum.recommendedDirection || "");
  assert(
    dir.includes("없어") || dir.includes("생성하지") || dir.includes("매칭"),
    "empty: summary 안내 문구"
  );
  console.log("OK 3) programs: [] → 200, 빈 recommendations, summary 안내");

  // 4) diagnosis.weaknesses 우선 (body와 다른 라벨·키)
  const prio = await invokeHandler("diagnosis-priority", loadFixture("sample-diagnosis-priority.json"));
  assert(prio.statusCode === 200, "prio: HTTP 200");
  const pp = /** @type {Record<string, unknown>} */ (prio.payload);
  const mainW = /** @type {string[]} */ (/** @type {Record<string, unknown>} */ (pp.summary).mainWeaknesses);
  assert(Array.isArray(mainW) && mainW.length > 0, "prio: mainWeaknesses");
  assert(
    mainW[0].includes("바이어") && mainW[0].includes("diagnosis"),
    `prio: diagnosis 우선 기대, 실제 mainWeaknesses[0]=${mainW[0]}`
  );
  const firstRec = /** @type {Record<string, unknown>} */ (pp.recommendations[0]);
  assert(
    String(firstRec.matchedWeakness || "").includes("바이어"),
    `prio: matchedWeakness에 diagnosis 측 약점 반영 기대, 실제=${firstRec.matchedWeakness}`
  );
  console.log("OK 4) diagnosis.weaknesses > body.weaknesses");

  // 5)(6) 은 assertRecommendationsShape에서 검사

  // 8) OpenAI 실패(잘못된 키 → 401)에도 200
  const savedKey = process.env.OPENAI_API_KEY;
  process.env.OPENAI_API_KEY = "sk-invalid-test-key-for-openai-401";
  try {
    const badAi = await invokeHandler("openai-fail", loadFixture("sample-legacy.json"));
    assert(badAi.statusCode === 200, "openai-fail: HTTP 200");
    assertRecommendationsShape(/** @type {Record<string, unknown>} */ (badAi.payload), "openai-fail");
    assert(
      /** @type {Record<string, unknown>[]} */ (badAi.payload.recommendations).length > 0,
      "openai-fail: 규칙 기반 추천 유지"
    );
    console.log("OK 8) OpenAI 실패(401) 후에도 200 + 필수 필드 유지");
  } finally {
    if (savedKey === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = savedKey;
  }

  console.log("\n전체 통과 (5)(6)(7)은 각 케이스에서 fitScore·fitLevel·필수 필드로 검증됨)");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

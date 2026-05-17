/**
 * UN Comtrade API — 수출국 대한민국(410) 고정, 희망 진출국 partner, HS 6→4→2자리 순 시도
 * 실패 시 HTTP 200 + comtradeLive:false fallback (서비스 전체 중단 없음)
 */
const { readJsonBody, safeString, getApiKey } = require("./_util.js");

const COMTRADE_DISCLAIMER =
  "본 분석은 UN Comtrade의 HS Code 기준으로, 수출국 대한민국→희망 진출국의 연간 수출(X) 통계만을 사용합니다. 실제 시장성·수요·경쟁·규제·유통 구조와 다를 수 있으므로 현지 조사와 함께 해석하세요.";

const KOREA_REPORTER = { code: "410", label: "대한민국" };

/** @typedef {{ code: string, label: string }} ReporterMeta */
/** @typedef {{ year: string, value: number }} ImportSeriesPoint */

const IMPORT_YEAR_COUNT = 5;
const COMTRADE_SCHEMA_VERSION = 2;

const FALLBACK_USER_MESSAGE =
  "실데이터를 불러오지 못해 예시 분석으로 표시합니다.";
const FALLBACK_SOURCE = "fallback";

/**
 * @param {string} raw
 */
function extractHsDigits(raw) {
  return String(raw || "").replace(/\D/g, "");
}

/**
 * HS 6 → 4 → 2자리 후보 (중복 제거)
 * @param {string} digits
 * @returns {string[]}
 */
function buildHsCandidates(digits) {
  const d = extractHsDigits(digits);
  /** @type {string[]} */
  const out = [];
  const push = (/** @type {number} */ len) => {
    if (d.length >= len) {
      const code = d.slice(0, len);
      if (!out.includes(code)) out.push(code);
    }
  };
  push(6);
  push(4);
  push(2);
  return out;
}

/**
 * @param {string} raw
 */
function displayHsCode(raw) {
  const d = extractHsDigits(raw);
  if (d.length >= 6) return d.slice(0, 6);
  return d;
}

/**
 * @type {{ id: string, label: string, aliases: string[], reporters: ReporterMeta[], note: string }[]}
 */
const REGION_REGISTRY = [
  {
    id: "cis",
    label: "CIS",
    aliases: [
      "cis",
      "c i s",
      "c.i.s",
      "독립국가연합",
      "독립 국가 연합",
      "commonwealth of independent states",
      "cis 국가",
      "cis권",
      "cis 지역",
    ],
    reporters: [
      { code: "643", label: "러시아" },
      { code: "398", label: "카자흐스탄" },
      { code: "860", label: "우즈베키스탄" },
      { code: "031", label: "아제르바이잔" },
      { code: "051", label: "아르메니아" },
      { code: "112", label: "벨라루스" },
      { code: "417", label: "키르기스스탄" },
      { code: "762", label: "타지키스탄" },
      { code: "498", label: "몰도바" },
    ],
    note: "CIS는 단일 국가가 아니라 권역이므로 주요 CIS 국가를 개별 reporterCode로 조회해 합산·비교합니다.",
  },
];

/**
 * @type {{ code: string, label: string, aliases: string[] }[]}
 */
const COUNTRY_REGISTRY = [
  { code: "704", label: "베트남", aliases: ["베트남", "vietnam", "viet nam", "비엣남"] },
  { code: "764", label: "태국", aliases: ["태국", "thailand", "타이"] },
  { code: "356", label: "인도", aliases: ["인도", "india", "인디아"] },
  { code: "036", label: "호주", aliases: ["호주", "australia", "오스트레일리아"] },
  { code: "784", label: "아랍에미리트", aliases: ["uae", "아랍에미리트", "united arab emirates", "emirates", "아랍에미리트연합"] },
  { code: "076", label: "브라질", aliases: ["브라질", "brazil", "브라질연방"] },
  { code: "842", label: "미국", aliases: ["미국", "usa", "united states", "america", "united states of america", "u s a", "미합중국"] },
  { code: "156", label: "중국", aliases: ["중국", "china", "중화인민공화국", "prc", "peoples republic of china"] },
  { code: "392", label: "일본", aliases: ["일본", "japan", "にほん"] },
  { code: "276", label: "독일", aliases: ["독일", "germany", "deutschland"] },
  { code: "250", label: "프랑스", aliases: ["프랑스", "france"] },
  { code: "826", label: "영국", aliases: ["영국", "uk", "united kingdom", "britain", "great britain", "잉글랜드"] },
  { code: "124", label: "캐나다", aliases: ["캐나다", "canada"] },
  { code: "484", label: "멕시코", aliases: ["멕시코", "mexico"] },
  { code: "360", label: "인도네시아", aliases: ["인도네시아", "indonesia"] },
  { code: "702", label: "싱가포르", aliases: ["싱가포르", "singapore", "싱가폴"] },
  { code: "458", label: "말레이시아", aliases: ["말레이시아", "malaysia"] },
  { code: "608", label: "필리핀", aliases: ["필리핀", "philippines"] },
  { code: "158", label: "대만", aliases: ["대만", "taiwan", "타이완"] },
  { code: "344", label: "홍콩", aliases: ["홍콩", "hong kong", "hongkong"] },
  { code: "381", label: "이탈리아", aliases: ["이탈리아", "italy", "이태리"] },
  { code: "528", label: "네덜란드", aliases: ["네덜란드", "netherlands", "holland", "홀란드"] },
  { code: "724", label: "스페인", aliases: ["스페인", "spain"] },
  { code: "682", label: "사우디아라비아", aliases: ["사우디아라비아", "saudi arabia", "사우디"] },
  { code: "792", label: "튀르키예", aliases: ["튀르키예", "turkey", "turkiye", "터키", "튀르키예공화국"] },
  { code: "410", label: "한국", aliases: ["한국", "korea", "south korea", "대한민국", "rok", "republic of korea"] },
];

/**
 * @param {string} raw
 */
function normalizeCountryInput(raw) {
  let s = String(raw || "")
    .trim()
    .normalize("NFKC");
  s = s.replace(/[()[\]]/g, " ");
  s = s.replace(/[,،、]/g, " ");
  s = s.replace(/[.\-_/]+/g, " ");
  s = s.replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
  return s;
}

/** @type {Map<string, { code: string, label: string }>} */
function buildCountryLookup() {
  const map = new Map();
  for (const row of COUNTRY_REGISTRY) {
    const { code, label, aliases } = row;
    const register = (/** @type {string} */ key) => {
      const k = normalizeCountryInput(key);
      if (k) map.set(k, { code, label });
    };
    register(label);
    for (const a of aliases) register(a);
    register(code);
    const unpadded = code.replace(/^0+/, "") || "0";
    register(unpadded);
  }
  return map;
}

const COUNTRY_LOOKUP = buildCountryLookup();

/** @type {Map<string, (typeof REGION_REGISTRY)[0]>} */
function buildRegionLookup() {
  const map = new Map();
  for (const reg of REGION_REGISTRY) {
    for (const a of reg.aliases) {
      const k = normalizeCountryInput(a);
      if (k) map.set(k, reg);
      const c = k.replace(/\s+/g, "");
      if (c) map.set(c, reg);
    }
  }
  return map;
}

const REGION_LOOKUP = buildRegionLookup();

/**
 * @param {string} targetCountry
 * @returns {{ code: string, label: string } | null}
 */
function resolveTargetReporterCountryOnly(targetCountry) {
  const inputRaw = String(targetCountry || "").trim();
  if (!inputRaw) return null;

  const n = normalizeCountryInput(inputRaw);
  if (REGION_LOOKUP.has(n) || REGION_LOOKUP.has(n.replace(/\s+/g, ""))) {
    return null;
  }

  if (COUNTRY_LOOKUP.has(n)) return COUNTRY_LOOKUP.get(n) || null;

  const compact = n.replace(/\s+/g, "");
  if (compact && COUNTRY_LOOKUP.has(compact)) return COUNTRY_LOOKUP.get(compact) || null;

  const digitsOnly = inputRaw.replace(/\D/g, "");
  if (digitsOnly.length >= 1 && digitsOnly.length <= 3) {
    const padded = digitsOnly.padStart(3, "0");
    if (COUNTRY_LOOKUP.has(padded)) return COUNTRY_LOOKUP.get(padded) || null;
    const hit = COUNTRY_REGISTRY.find((r) => r.code === padded);
    if (hit) return { code: hit.code, label: hit.label };
  }

  return null;
}

/**
 * @param {string} raw
 */
function findCountryOrRegion(raw) {
  const inputRaw = String(raw || "").trim();
  if (!inputRaw) {
    return { type: "unknown", matched: false, label: "", reporters: [] };
  }

  const n = normalizeCountryInput(inputRaw);
  const compact = n.replace(/\s+/g, "");

  const regHit = REGION_LOOKUP.get(n) || REGION_LOOKUP.get(compact);
  if (regHit) {
    return {
      type: "region",
      matched: true,
      label: regHit.label,
      reporters: regHit.reporters.map((r) => ({ code: String(r.code), label: r.label })),
      note: regHit.note,
    };
  }

  const country = resolveTargetReporterCountryOnly(inputRaw);
  if (country) {
    return {
      type: "country",
      matched: true,
      label: country.label,
      reporters: [{ code: String(country.code), label: country.label }],
    };
  }

  return { type: "unknown", matched: false, label: "", reporters: [] };
}

/**
 * @param {number} n
 */
function formatUsdShort(n) {
  if (!Number.isFinite(n) || n <= 0) return "0";
  if (n >= 1e9) return `${(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)}K`;
  return String(Math.round(n));
}

/**
 * @param {Record<string, number>} byPeriod
 * @returns {ImportSeriesPoint[]}
 */
function byPeriodToSeries(byPeriod) {
  return Object.keys(byPeriod)
    .filter((y) => /^\d{4}$/.test(y))
    .sort((a, b) => Number(a) - Number(b))
    .map((year) => ({ year, value: byPeriod[year] || 0 }));
}

/**
 * @param {ImportSeriesPoint[]} series
 * @param {number} growthPct
 */
function evaluateMarketFit(series, growthPct) {
  const values = series.map((p) => p.value).filter((v) => v > 0);
  const total = values.reduce((a, b) => a + b, 0);
  const recent2 = values.slice(-2).reduce((a, b) => a + b, 0);
  const mean = values.length ? total / values.length : 0;
  let variance = 0;
  if (values.length > 1 && mean > 0) {
    variance =
      values.reduce((acc, v) => acc + (v - mean) ** 2, 0) / values.length;
  }
  const cv = mean > 0 ? Math.sqrt(variance) / mean : 0;

  /** @type {"suitable"|"moderate"|"caution"|"unknown"} */
  let verdict = "unknown";
  let label = "판단 불가";
  const reasons = [];

  if (values.length < 2 || total <= 0) {
    return {
      verdict,
      label,
      reasons: ["연도별 수출 데이터가 부족합니다."],
      volatilityPct: cv > 0 ? Number((cv * 100).toFixed(1)) : 0,
      recent2YearTotal: recent2,
    };
  }

  if (recent2 >= 1e6 && growthPct >= 5 && cv < 0.85) {
    verdict = "suitable";
    label = "적합";
    reasons.push("최근 수출 규모가 있고 성장 추세가 양호합니다.");
  } else if (recent2 >= 1e5 && growthPct >= -15 && cv < 1.2) {
    verdict = "moderate";
    label = "보통";
    reasons.push("시장 잠재력은 있으나 성장·변동성을 추가 검토하세요.");
  } else {
    verdict = "caution";
    label = "주의";
    reasons.push("수출 규모 부족, 성장 둔화 또는 변동성이 큽니다.");
  }
  if (cv >= 0.85) reasons.push(`연도별 변동성(CV) 약 ${(cv * 100).toFixed(0)}%`);
  if (growthPct < -15) reasons.push(`최근 2년 대비 성장률 ${growthPct}%`);

  return {
    verdict,
    label,
    reasons,
    volatilityPct: Number((cv * 100).toFixed(1)),
    recent2YearTotal: recent2,
  };
}

/**
 * @param {number} status
 */
function isAuthOrQuotaStatus(status) {
  return status === 401 || status === 403 || status === 429;
}

/**
 * @param {unknown} body
 * @param {string} text
 * @param {number} status
 */
function extractComtradeErrorMessage(body, text, status) {
  if (body && typeof body === "object") {
    const o = /** @type {Record<string, unknown>} */ (body);
    const parts = [o.message, o.error, o.title, o.detail]
      .filter((x) => typeof x === "string" && x.trim())
      .map((x) => String(x).trim());
    if (parts.length) return parts.join(" — ");
  }
  const t = String(text || "").trim();
  if (t.length > 0 && t.length < 400) return t;
  return `HTTP ${status}`;
}

/**
 * @param {string} hsCode
 * @param {string} periodStr
 * @param {string} reporterCode
 * @param {string} partnerCode
 * @param {"M"|"X"} flowCode
 * @param {string} subscriptionKey
 */
function sleepMs(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * @param {string} url
 */
async function fetchComtradeUrl(url) {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const r = await fetch(url);
    const text = await r.text();
    if (r.status === 429 && attempt === 0) {
      await sleepMs(1500);
      continue;
    }
    return { r, text };
  }
  const r = await fetch(url);
  const text = await r.text();
  return { r, text };
}

async function fetchTradeByPeriod(hsCode, periodStr, reporterCode, partnerCode, flowCode, subscriptionKey) {
  const qs = new URLSearchParams({
    cmdCode: hsCode,
    period: periodStr,
    reporterCode,
    partnerCode,
    flowCode,
    maxrecords: "2500",
    "subscription-key": subscriptionKey,
  });
  const url = `https://comtradeapi.un.org/data/v1/get/C/A/HS?${qs.toString()}`;
  try {
    const { r, text } = await fetchComtradeUrl(url);
    /** @type {Record<string, unknown>} */
    let j = {};
    try {
      j = text ? JSON.parse(text) : {};
    } catch {
      j = {};
    }
    if (!r.ok) {
      const errMsg = extractComtradeErrorMessage(j, text, r.status);
      return {
        total: 0,
        byPeriod: {},
        apiError: errMsg,
        httpStatus: r.status,
        authOrQuota: isAuthOrQuotaStatus(r.status),
      };
    }
    const rows = Array.isArray(j.data) ? j.data : [];
    /** @type {Record<string, number>} */
    const byPeriod = {};
    let total = 0;
    for (const row of rows) {
      const rec = /** @type {Record<string, unknown>} */ (row);
      const p = String(rec.period ?? rec.refYear ?? rec.refPeriodId ?? "").trim();
      const v = rec.primaryValue ?? rec.cifvalue ?? rec.fobvalue ?? rec.primary_value;
      const num = Number(v);
      if (!Number.isFinite(num)) continue;
      total += num;
      if (p) byPeriod[p] = (byPeriod[p] || 0) + num;
    }
    return { total, byPeriod, apiError: "", httpStatus: r.status, authOrQuota: false };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return { total: 0, byPeriod: {}, apiError: msg, httpStatus: 0, authOrQuota: false };
  }
}

/**
 * @param {string} hsCode
 * @param {string} periodStr
 * @param {string} partnerCode
 * @param {string} subscriptionKey
 */
async function fetchKoreaToTargetTrade(hsCode, periodStr, partnerCode, subscriptionKey) {
  const primary = await fetchTradeByPeriod(
    hsCode,
    periodStr,
    KOREA_REPORTER.code,
    partnerCode,
    "X",
    subscriptionKey
  );
  if (primary.authOrQuota) {
    return { ...primary, queryMode: "export", reporterCode: KOREA_REPORTER.code, partnerCode };
  }
  if (primary.total > 0) {
    return { ...primary, queryMode: "export", reporterCode: KOREA_REPORTER.code, partnerCode };
  }
  const mirror = await fetchTradeByPeriod(
    hsCode,
    periodStr,
    partnerCode,
    KOREA_REPORTER.code,
    "M",
    subscriptionKey
  );
  if (mirror.authOrQuota) {
    return { ...mirror, queryMode: "import_mirror", reporterCode: partnerCode, partnerCode: KOREA_REPORTER.code };
  }
  if (mirror.total > 0) {
    return {
      ...mirror,
      queryMode: "import_mirror",
      reporterCode: partnerCode,
      partnerCode: KOREA_REPORTER.code,
    };
  }
  return {
    ...primary,
    queryMode: "export",
    reporterCode: KOREA_REPORTER.code,
    partnerCode,
    apiError: primary.apiError || mirror.apiError,
    authOrQuota: primary.authOrQuota || mirror.authOrQuota,
  };
}

/**
 * HS 6→4→2 순으로 Comtrade 조회
 * @param {string} digits
 * @param {string} periodStr
 * @param {string} partnerCode
 * @param {string} subscriptionKey
 */
async function fetchKoreaToTargetWithHsFallback(digits, periodStr, partnerCode, subscriptionKey) {
  const candidates = buildHsCandidates(digits);
  /** @type {string[]} */
  const tried = [];
  let lastError = "";
  let lastAuth = false;

  /** @type {Awaited<ReturnType<typeof fetchKoreaToTargetTrade>> | null} */
  let lastTrade = null;

  for (const hs of candidates) {
    tried.push(hs);
    const trade = await fetchKoreaToTargetTrade(hs, periodStr, partnerCode, subscriptionKey);
    lastTrade = trade;
    if (trade.authOrQuota) {
      return {
        ok: false,
        hsUsed: hs,
        tried,
        trade,
        fatal: true,
        reason: "auth_or_quota",
      };
    }
    if (trade.apiError) lastError = trade.apiError;
    if (trade.total > 0) {
      return { ok: true, hsUsed: hs, tried, trade, fatal: false, reason: "" };
    }
  }

  const lastHs = candidates[candidates.length - 1] || displayHsCode(digits);
  const trade = lastTrade || {
    total: 0,
    byPeriod: {},
    apiError: lastError,
    authOrQuota: lastAuth,
    queryMode: "export",
    reporterCode: KOREA_REPORTER.code,
    partnerCode,
  };
  return {
    ok: false,
    hsUsed: lastHs,
    tried,
    trade,
    fatal: Boolean(trade.authOrQuota),
    reason: lastError ? "api_error" : "no_data",
    lastError,
    lastAuth,
  };
}

/**
 * @param {number} currentYear
 * @returns {number[]}
 */
function buildImportYears(currentYear) {
  /** @type {number[]} */
  const years = [];
  for (let y = currentYear - 2; y >= 2000 && years.length < IMPORT_YEAR_COUNT; y -= 1) {
    years.push(y);
  }
  return years;
}

/**
 * @param {string} hsCode
 * @param {string} periodStr
 * @param {string} key
 * @param {number[]} years
 * @param {ReporterMeta} partner
 */
async function buildPartnerTradeRow(hsCode, periodStr, key, years, partner) {
  const digits = extractHsDigits(hsCode);
  const fetched = await fetchKoreaToTargetWithHsFallback(digits, periodStr, String(partner.code), key);
  const trade = fetched.trade;
  const byPeriod = trade.byPeriod || {};
  const y1 = String(years[0] ?? "");
  const y2 = String(years[1] ?? "");
  const y3 = String(years[2] ?? "");
  const y4 = String(years[3] ?? "");
  const recent = (byPeriod[y1] || 0) + (byPeriod[y2] || 0);
  const older = (byPeriod[y3] || 0) + (byPeriod[y4] || 0);
  const rate = older > 0 ? (recent - older) / older : recent > 0 ? 1 : 0;
  const growthPct = Number.isFinite(rate) ? Number((rate * 100).toFixed(2)) : 0;
  return {
    ...partner,
    hsUsed: fetched.hsUsed,
    hsTried: fetched.tried,
    value: trade.total,
    recent,
    older,
    rate,
    growthPct,
    byPeriod,
    queryMode: trade.queryMode,
    apiError: trade.apiError,
    authOrQuota: fetched.fatal,
  };
}

/**
 * @param {string} input
 */
function buildEmptyInputTargetAnalysis(input) {
  return {
    input,
    matched: false,
    matchType: "unknown",
    label: "",
    reporterCode: "",
    reporterCodes: [],
    countries: [],
    totalImportValue: 0,
    recentImportValue: 0,
    growthRate: 0,
    summary: "희망 진출국이 입력되지 않았습니다.",
    importSeries: [],
    marketVerdict: "unknown",
    marketVerdictLabel: "예시 분석",
    marketFitReasons: [FALLBACK_USER_MESSAGE],
  };
}

/**
 * @param {string} input
 */
function buildUnmatchedTargetAnalysis(input) {
  return {
    input,
    matched: false,
    matchType: "unknown",
    label: "",
    reporterCode: "",
    reporterCodes: [],
    countries: [],
    totalImportValue: 0,
    recentImportValue: 0,
    growthRate: 0,
    summary: "입력한 국가명을 UN Comtrade reporterCode와 매칭하지 못했습니다.",
    importSeries: [],
    marketVerdict: "unknown",
    marketVerdictLabel: "예시 분석",
    marketFitReasons: [FALLBACK_USER_MESSAGE],
  };
}

/**
 * @param {string} input
 * @param {{ code: string, label: string }} meta
 * @param {{ value: number, recent: number, rate: number, growthPct: number, byPeriod?: Record<string, number>, hsUsed?: string }} row
 */
function buildMatchedCountryTargetAnalysis(input, meta, row) {
  const growthPct = row.growthPct ?? (Number.isFinite(row.rate) ? Number((row.rate * 100).toFixed(2)) : 0);
  const importSeries = byPeriodToSeries(row.byPeriod || {});
  const marketFit = evaluateMarketFit(importSeries, growthPct);
  const hsNote = row.hsUsed ? `HS ${row.hsUsed}` : "HS";
  const summary = `대한민국→${meta.label} ${hsNote} 수출(연간) 최근 5년 합산 USD 약 ${formatUsdShort(row.value)}, 최근 2년 합계 USD 약 ${formatUsdShort(
    row.recent
  )}, 직전 2년 대비 성장률 ${growthPct}%. 시장성 판정: ${marketFit.label}.`;
  return {
    input,
    matched: true,
    matchType: "country",
    label: meta.label,
    exportCountry: KOREA_REPORTER.label,
    exportCountryCode: KOREA_REPORTER.code,
    reporterCode: KOREA_REPORTER.code,
    partnerCode: String(meta.code),
    reporterCodes: [String(meta.code)],
    countries: [],
    totalImportValue: row.value,
    recentImportValue: row.recent,
    growthRate: growthPct,
    summary,
    importSeries,
    marketVerdict: marketFit.verdict,
    marketVerdictLabel: marketFit.label,
    marketFitReasons: marketFit.reasons,
    volatilityPct: marketFit.volatilityPct,
  };
}

/**
 * @param {string} input
 * @param {ReturnType<typeof findCountryOrRegion> & { type: "region" }} resolution
 * @param {Record<string, { value: number; recent: number; older: number; growthPct: number; label: string; byPeriod?: Record<string, number> }>} byCode
 */
function buildRegionTargetAnalysis(input, resolution, byCode) {
  const codes = resolution.reporters.map((r) => String(r.code));
  /** @type {{ code: string; label: string; totalImportValue: number; recentImportValue: number; growthRate: number }[]} */
  const countries = [];
  let totalImportValue = 0;
  let totalRecent = 0;
  let totalOlder = 0;

  for (const rep of resolution.reporters) {
    const code = String(rep.code);
    const row = byCode[code];
    const value = row?.value ?? 0;
    const recent = row?.recent ?? 0;
    const older = row?.older ?? 0;
    const gr = row?.growthPct ?? 0;
    totalImportValue += value;
    totalRecent += recent;
    totalOlder += older;
    countries.push({
      code,
      label: rep.label,
      totalImportValue: value,
      recentImportValue: recent,
      growthRate: gr,
    });
  }

  const regionRate = totalOlder > 0 ? (totalRecent - totalOlder) / totalOlder : totalRecent > 0 ? 1 : 0;
  const growthRate = Number.isFinite(regionRate) ? Number((regionRate * 100).toFixed(2)) : 0;

  /** @type {Record<string, number>} */
  const combinedByPeriod = {};
  for (const rep of resolution.reporters) {
    const row = byCode[String(rep.code)];
    if (!row || !row.byPeriod) continue;
    for (const y of Object.keys(row.byPeriod)) {
      combinedByPeriod[y] = (combinedByPeriod[y] || 0) + (row.byPeriod[y] || 0);
    }
  }
  const importSeries = byPeriodToSeries(combinedByPeriod);
  const marketFit = evaluateMarketFit(importSeries, growthRate);

  const summary = `대한민국→${resolution.label} 권역(주요국 합산) HS 수출 최근 5년 합산 USD 약 ${formatUsdShort(
    totalImportValue
  )}, 최근 2년 합계 USD 약 ${formatUsdShort(totalRecent)}, 직전 2년 대비 성장률 ${growthRate}%. 시장성 판정: ${marketFit.label}.`;

  return {
    input,
    matched: true,
    matchType: "region",
    label: resolution.label,
    exportCountry: KOREA_REPORTER.label,
    exportCountryCode: KOREA_REPORTER.code,
    reporterCode: KOREA_REPORTER.code,
    partnerCode: "",
    reporterCodes: codes,
    countries,
    totalImportValue,
    recentImportValue: totalRecent,
    growthRate,
    summary,
    note: resolution.note,
    importSeries,
    marketVerdict: marketFit.verdict,
    marketVerdictLabel: marketFit.label,
    marketFitReasons: marketFit.reasons,
    volatilityPct: marketFit.volatilityPct,
  };
}

/**
 * @param {string} hsCode
 * @param {number[]} years
 * @param {ReturnType<typeof buildMatchedCountryTargetAnalysis> | ReturnType<typeof buildRegionTargetAnalysis>} tca
 */
function buildTargetImportSummary(hsCode, years, tca) {
  const span =
    years.length >= 2 ? `${years[years.length - 1]}~${years[0]}` : years[0] ? String(years[0]) : "최근";
  const label = tca.label || tca.input || "희망 진출국";
  if (!tca.matched) {
    return tca.summary;
  }
  const series = Array.isArray(tca.importSeries) ? tca.importSeries : [];
  const hasValues = series.some((p) => Number(p.value) > 0);
  if (!tca.totalImportValue && !hasValues) {
    return `대한민국→${label} HS ${hsCode} 수출 통계를 UN Comtrade에서 조회했으나 해당 기간·품목에 공개 데이터가 없습니다.`;
  }
  return `UN Comtrade(HS ${hsCode}, 연간, 대한민국 수출 X → ${label}) ${span}년 구간 집계. ${tca.summary}`;
}

/**
 * @param {{
 *   reason: string;
 *   detail?: string;
 *   hscodeInput?: string;
 *   targetCountry?: string;
 *   targetCountryAnalysis?: Record<string, unknown>;
 * }} opts
 */
function buildFallbackPayload(opts) {
  const hs = displayHsCode(opts.hscodeInput || "");
  const country = String(opts.targetCountry || "").trim();
  const tca =
    opts.targetCountryAnalysis ||
    (country
      ? buildUnmatchedTargetAnalysis(country)
      : buildEmptyInputTargetAnalysis(country));

  const summary = FALLBACK_USER_MESSAGE;
  const opportunities = [
    FALLBACK_USER_MESSAGE,
    "아래 수치·차트는 UN Comtrade 실데이터가 아닌 예시 안내입니다. HS Code·희망 진출국을 확인한 뒤 다시 조회해 주세요.",
  ];

  return {
    schemaVersion: COMTRADE_SCHEMA_VERSION,
    comtradeLive: false,
    comtradeError: FALLBACK_USER_MESSAGE,
    comtradeErrorDetail: opts.detail || opts.reason,
    fallbackReason: opts.reason,
    hscode: hs || "미입력",
    period: "",
    source: FALLBACK_SOURCE,
    exportCountry: KOREA_REPORTER.label,
    exportCountryCode: KOREA_REPORTER.code,
    disclaimer: COMTRADE_DISCLAIMER,
    targetImportSummary: summary,
    globalImportTrend: summary,
    chartLabel: country && hs ? `대한민국→${tca.label || country} · HS ${hs} (예시)` : "",
    targetImportSeries: [],
    globalImportSeries: [],
    globalSeriesLabel: "",
    topImportCountries: [],
    potentialMarkets: [],
    opportunities,
    risks: [
      "Comtrade 조회 실패 시 수치·차트를 표시하지 않습니다. 근거는 UN Comtrade API 성공 응답만 사용합니다.",
    ],
    targetCountryAnalysis: tca,
  };
}

/**
 * @param {import('http').ServerResponse} res
 * @param {Record<string, unknown>} payload
 */
function respondJson(res, payload) {
  res.status(200).json(payload);
}

/**
 * @param {string} reason
 * @param {string} detail
 * @param {string} hscodeInput
 * @param {string} targetCountry
 * @param {Record<string, unknown>} [targetCountryAnalysis]
 */
function logAndFallback(res, reason, detail, hscodeInput, targetCountry, targetCountryAnalysis) {
  console.error("[comtrade fallback]", reason, detail);
  respondJson(
    res,
    buildFallbackPayload({
      reason,
      detail,
      hscodeInput,
      targetCountry,
      targetCountryAnalysis,
    })
  );
}

/**
 * @param {Record<string, unknown>} row
 */
function rowHasFatalApiError(row) {
  return Boolean(row.authOrQuota);
}

module.exports = async (req, res) => {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  if (req.method === "OPTIONS") {
    res.status(204).end();
    return;
  }
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method Not Allowed" });
    return;
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    logAndFallback(res, "json_parse", msg, "", "", buildEmptyInputTargetAnalysis(""));
    return;
  }

  const hscodeInput = safeString(body.hscode);
  const targetCountry = safeString(body.targetCountry);
  const digits = extractHsDigits(hscodeInput);

  if (digits.length < 2) {
    logAndFallback(res, "invalid_hs", "HS 숫자 2자리 미만", hscodeInput, targetCountry);
    return;
  }

  if (!targetCountry.trim()) {
    logAndFallback(
      res,
      "no_target_country",
      "희망 진출국 미입력",
      hscodeInput,
      targetCountry,
      buildEmptyInputTargetAnalysis(targetCountry)
    );
    return;
  }

  const resolution = findCountryOrRegion(targetCountry);
  if (!resolution.matched) {
    logAndFallback(
      res,
      "country_unmatched",
      `매칭 실패: ${targetCountry}`,
      hscodeInput,
      targetCountry,
      buildUnmatchedTargetAnalysis(targetCountry)
    );
    return;
  }

  const key = getApiKey("UN_COMTRADE_API_KEY");
  if (!key) {
    logAndFallback(res, "no_api_key", "UN_COMTRADE_API_KEY 미설정", hscodeInput, targetCountry);
    return;
  }

  const currentYear = new Date().getFullYear();
  const years = buildImportYears(currentYear);
  const periodStr = years.join(",");
  const partners = resolution.reporters.map((r) => ({
    code: String(r.code),
    label: r.label,
  }));

  try {
    const enriched = await Promise.all(
      partners.map((p) => buildPartnerTradeRow(displayHsCode(digits), periodStr, key, years, p))
    );

    const fatalRow = enriched.find((row) => rowHasFatalApiError(row));
    if (fatalRow) {
      logAndFallback(
        res,
        "auth_or_quota",
        fatalRow.apiError || "인증·할당량 오류",
        hscodeInput,
        targetCountry
      );
      return;
    }

    const apiErrors = enriched.map((r) => r.apiError).filter(Boolean);
    const allEmpty = enriched.every((r) => r.value <= 0 && r.recent <= 0);
    if (allEmpty && apiErrors.length > 0) {
      logAndFallback(
        res,
        "api_error",
        apiErrors.join(" | "),
        hscodeInput,
        targetCountry
      );
      return;
    }

    /** @type {Record<string, (typeof enriched)[0]>} */
    const byCode = {};
    for (const row of enriched) {
      byCode[String(row.code)] = row;
    }

    const hsUsed =
      enriched.find((r) => r.hsUsed)?.hsUsed || displayHsCode(digits);

    /** @type {ReturnType<typeof buildMatchedCountryTargetAnalysis>} */
    let targetCountryAnalysis;
    if (resolution.type === "country") {
      const meta = resolution.reporters[0];
      const row = byCode[String(meta.code)];
      if (!row) {
        targetCountryAnalysis = {
          input: targetCountry,
          matched: true,
          matchType: "country",
          label: meta.label,
          exportCountry: KOREA_REPORTER.label,
          exportCountryCode: KOREA_REPORTER.code,
          reporterCode: KOREA_REPORTER.code,
          partnerCode: String(meta.code),
          reporterCodes: [String(meta.code)],
          countries: [],
          totalImportValue: 0,
          recentImportValue: 0,
          growthRate: 0,
          summary: `대한민국→${meta.label} UN Comtrade 응답이 없습니다.`,
          importSeries: [],
          marketVerdict: "unknown",
          marketVerdictLabel: "판단 불가",
          marketFitReasons: ["UN Comtrade에서 연도별 수출 데이터를 가져오지 못했습니다."],
        };
      } else if (row.value <= 0 && row.recent <= 0) {
        const series = byPeriodToSeries(row.byPeriod || {});
        targetCountryAnalysis = {
          input: targetCountry,
          matched: true,
          matchType: "country",
          label: meta.label,
          exportCountry: KOREA_REPORTER.label,
          exportCountryCode: KOREA_REPORTER.code,
          reporterCode: KOREA_REPORTER.code,
          partnerCode: String(meta.code),
          reporterCodes: [String(meta.code)],
          countries: [],
          totalImportValue: 0,
          recentImportValue: 0,
          growthRate: row.growthPct ?? 0,
          summary: `대한민국→${meta.label} HS ${hsUsed} 수출 데이터가 공표되지 않았거나 조회 기간에 값이 없습니다.`,
          importSeries: series,
          marketVerdict: "unknown",
          marketVerdictLabel: "판단 불가",
          marketFitReasons: ["해당 국가·품목 조합의 대한민국 수출 실적이 Comtrade에 없습니다."],
        };
      } else {
        targetCountryAnalysis = buildMatchedCountryTargetAnalysis(targetCountry, meta, row);
      }
    } else {
      targetCountryAnalysis = buildRegionTargetAnalysis(
        targetCountry,
        /** @type {typeof resolution & { type: "region" }} */ (resolution),
        byCode
      );
    }

    const targetSeries = Array.isArray(targetCountryAnalysis.importSeries)
      ? targetCountryAnalysis.importSeries
      : [];
    const chartLabel =
      targetCountryAnalysis.label && targetSeries.length
        ? `대한민국→${targetCountryAnalysis.label} · HS ${hsUsed} 연도별 수출액 (USD)`
        : targetCountryAnalysis.label
          ? `대한민국→${targetCountryAnalysis.label} · HS ${hsUsed} (UN Comtrade)`
          : `HS ${hsUsed} (UN Comtrade)`;

    const targetImportSummary = buildTargetImportSummary(hsUsed, years, targetCountryAnalysis);
    const growthPct = Number(targetCountryAnalysis.growthRate) || 0;
    const recentUsd = formatUsdShort(Number(targetCountryAnalysis.recentImportValue) || 0);
    const totalUsd = formatUsdShort(Number(targetCountryAnalysis.totalImportValue) || 0);

    const opportunities = [];
    if (targetCountryAnalysis.matched && targetSeries.length) {
      opportunities.push(
        `대한민국→${targetCountryAnalysis.label} HS ${hsUsed} 수출: 최근 5년 합계 약 USD ${totalUsd}, 최근 2년 약 USD ${recentUsd}.`
      );
      if (growthPct > 5) {
        opportunities.push(`최근 2년 대비 직전 2년 수출 성장률 ${growthPct}% — 수출 확대 추세입니다.`);
      } else if (growthPct < -10) {
        opportunities.push(`수출 성장률 ${growthPct}% — 현지 수요·경쟁 구조를 추가 검증하세요.`);
      }
      opportunities.push("유통·인증·라벨 규정은 Comtrade 범위 밖이므로 별도 조사가 필요합니다.");
    } else {
      opportunities.push(targetCountryAnalysis.summary);
    }

    respondJson(res, {
      schemaVersion: COMTRADE_SCHEMA_VERSION,
      comtradeLive: true,
      comtradeError: "",
      hscode: hsUsed,
      hsDigits: digits,
      hsTried: buildHsCandidates(digits),
      period: periodStr,
      source: "UN Comtrade",
      exportCountry: KOREA_REPORTER.label,
      exportCountryCode: KOREA_REPORTER.code,
      disclaimer: COMTRADE_DISCLAIMER,
      targetImportSummary,
      globalImportTrend: targetImportSummary,
      chartLabel,
      targetImportSeries: targetSeries,
      globalImportSeries: [],
      globalSeriesLabel: "",
      topImportCountries: [],
      potentialMarkets: [],
      opportunities,
      risks: [
        "본 섹션 수치·추이는 UN Comtrade HS·대한민국 수출(X) 통계만을 근거로 합니다.",
        "Comtrade는 신고국 기준이며, 통관 실적·실제 단가·HS 버전(2017/2022 등) 차이가 있을 수 있습니다.",
      ],
      targetCountryAnalysis,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    logAndFallback(res, "exception", msg, hscodeInput, targetCountry);
  }
};

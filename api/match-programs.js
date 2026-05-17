/**
 * 부족역량·기업프로필·진단점수·시장분석을 반영한 지원사업 매칭 API
 * OpenAI는 reason·expectedEffect·consultingUse·summary.recommendedDirection 문장만 선택적으로 다듬음(순위·fitScore 불변)
 */
const { readJsonBody, safeString, safeStringArray, getApiKey } = require("./_util.js");
const { normalizeProgramRow, programSearchHaystack } = require("./lib/government-program.js");
const { enrichProgramOnline } = require("./lib/program-online-enrich.js");

const OPENAI_URL = "https://api.openai.com/v1/chat/completions";

/** 하위 점수 0~100 가중합 → 최종 fitScore(0~100). 값은 구조 유지용이며 실제 점수는 입력 기반 산출 */
const WEIGHTS = {
  weaknessFit: 0.3,
  companyFit: 0.15,
  exportStageFit: 0.15,
  industryFit: 0.1,
  countryFit: 0.1,
  eligibilityFit: 0.1,
  urgency: 0.05,
  dataQuality: 0.05,
};

const FIT_THRESHOLD = 40;
const FIT_LEVEL_VERY = 80;
const FIT_LEVEL_OK = 65;
const FIT_LEVEL_REVIEW = 50;

/** @param {unknown} v */
function safeBool(v) {
  return v === true || v === "true" || v === 1 || v === "1";
}

/** @param {unknown} raw */
function normCompanyProfile(raw) {
  if (!raw || typeof raw !== "object") {
    return {
      companyName: "",
      industry: "",
      mainProduct: "",
      productDescription: "",
      employeeCount: "",
      annualRevenue: "",
      exportExperience: "",
      currentExportCountries: [],
      targetCountry: "",
      targetRegion: "",
      hscode: "",
      certifications: [],
      hasEnglishCatalog: false,
      hasBuyerNetwork: false,
      hasExportDedicatedStaff: false,
      hasOverseasCertification: false,
      hasEsgResponse: false,
    };
  }
  const o = /** @type {Record<string, unknown>} */ (raw);
  return {
    companyName: safeString(o.companyName),
    industry: safeString(o.industry),
    mainProduct: safeString(o.mainProduct),
    productDescription: safeString(o.productDescription),
    employeeCount: safeString(o.employeeCount),
    annualRevenue: safeString(o.annualRevenue),
    exportExperience: safeString(o.exportExperience),
    currentExportCountries: safeStringArray(o.currentExportCountries),
    targetCountry: safeString(o.targetCountry),
    targetRegion: safeString(o.targetRegion),
    hscode: safeString(o.hscode),
    certifications: safeStringArray(o.certifications),
    hasEnglishCatalog: safeBool(o.hasEnglishCatalog),
    hasBuyerNetwork: safeBool(o.hasBuyerNetwork),
    hasExportDedicatedStaff: safeBool(o.hasExportDedicatedStaff),
    hasOverseasCertification: safeBool(o.hasOverseasCertification),
    hasEsgResponse: safeBool(o.hasEsgResponse),
  };
}

/** @param {unknown} raw */
function normMarketAnalysis(raw) {
  if (!raw || typeof raw !== "object") {
    return {
      targetCountryAnalysis: null,
      topImportCountries: [],
      potentialMarkets: [],
    };
  }
  const o = /** @type {Record<string, unknown>} */ (raw);
  const tca = o.targetCountryAnalysis && typeof o.targetCountryAnalysis === "object"
    ? /** @type {Record<string, unknown>} */ (o.targetCountryAnalysis)
    : null;
  return {
    targetCountryAnalysis: tca
      ? {
          matched: safeBool(tca.matched),
          label: safeString(tca.label),
          reporterCode: safeString(tca.reporterCode),
          totalImportValue: Number(tca.totalImportValue) || 0,
          recentImportValue: Number(tca.recentImportValue) || 0,
          growthRate: Number(tca.growthRate) || 0,
          summary: safeString(tca.summary),
        }
      : null,
    topImportCountries: safeStringArray(o.topImportCountries),
    potentialMarkets: safeStringArray(o.potentialMarkets),
  };
}

/**
 * @param {unknown} raw
 * @param {unknown[]} fallbackWeaknesses
 */
function normDiagnosis(raw, fallbackWeaknesses) {
  const scoresRaw =
    raw && typeof raw === "object" && "scores" in /** @type {Record<string, unknown>} */ (raw)
      ? /** @type {Record<string, unknown>} */ (/** @type {Record<string, unknown>} */ (raw).scores)
      : null;
  const pick = (/** @type {Record<string, unknown>} */ s, a, b) => {
    const x = Number(s[a]);
    if (Number.isFinite(x) && x > 0) return x;
    const y = Number(s[b]);
    if (Number.isFinite(y) && y > 0) return y;
    return NaN;
  };
  /** @type {Record<string, number>} */
  const scores = {};
  const sr = scoresRaw && typeof scoresRaw === "object" ? /** @type {Record<string, unknown>} */ (scoresRaw) : {};
  scores.strategyLeadership = pick(sr, "strategyLeadership", "strategyLeadership");
  scores.technology = pick(sr, "technology", "technology");
  scores.productCompetitiveness = pick(sr, "productCompetitiveness", "productDifferentiation");
  scores.marketing = pick(sr, "marketing", "globalMarketingAssets");
  scores.globalNetwork = pick(sr, "globalNetwork", "buyerDiscovery");
  scores.certificationTrust = pick(sr, "certificationTrust", "certificationTrust");
  scores.exportOperations = pick(sr, "exportOperations", "exportOperations");
  scores.regulationEsg = pick(sr, "regulationEsg", "regulationEsg");
  Object.keys(scores).forEach((k) => {
    if (!Number.isFinite(scores[k]) || scores[k] <= 0) scores[k] = 3;
    scores[k] = Math.max(1, Math.min(5, scores[k]));
  });

  let wlist = [];
  if (raw && typeof raw === "object" && Array.isArray(/** @type {Record<string, unknown>} */ (raw).weaknesses)) {
    wlist = /** @type {unknown[]} */ (/** @type {Record<string, unknown>} */ (raw).weaknesses);
  } else if (Array.isArray(fallbackWeaknesses)) {
    wlist = fallbackWeaknesses;
  }

  return {
    scores,
    weaknesses: wlist.map((x) => normWeakness(/** @type {Record<string, unknown>} */ (x))),
  };
}

/**
 * @param {Record<string, unknown>} w
 */
function normWeakness(w) {
  return {
    key: safeString(w.key),
    label: safeString(w.label),
    score: Number(w.score) || 0,
    reason: safeString(w.reason),
  };
}

/**
 * @param {Record<string, unknown>} p
 */
function normProgram(p) {
  return normalizeProgramRow(/** @type {Record<string, unknown>} */ (p));
}

/**
 * @param {ReturnType<typeof normProgram>} prog
 */
function programHaystack(prog) {
  return programSearchHaystack(prog);
}

/**
 * @param {number} s
 */
function fitLevelFromScore(s) {
  if (s >= FIT_LEVEL_VERY) return "매우 적합";
  if (s >= FIT_LEVEL_OK) return "적합";
  if (s >= FIT_LEVEL_REVIEW) return "검토 필요";
  return "낮음";
}

/** 부족역량 key ↔ 프로그램 텍스트 토큰(소문자) */
const WEAKNESS_RULES = [
  {
    keys: ["buyerDiscovery", "globalNetwork"],
    tokens: ["바이어", "전시회", "상담회", "무역사절단", "해외영업", "매칭", "유통망", "파트너", "해외판로"],
  },
  {
    keys: ["globalMarketingAssets", "marketing"],
    tokens: ["카탈로그", "홍보", "디자인", "영상", "콘텐츠", "마케팅", "온라인", "광고", "랜딩", "플랫폼", "sns", "디지털"],
  },
  {
    keys: ["certificationTrust"],
    tokens: ["인증", "시험", "규격", "ce", "fda", "iso", "gmp", "품질", "지재권", "특허", "성적서"],
  },
  {
    keys: ["exportOperations"],
    tokens: ["통번역", "계약", "통관", "물류", "교육", "컨설팅", "무역실무", "관세", "대금"],
  },
  {
    keys: ["regulationEsg"],
    tokens: ["esg", "탄소", "환경규제", "공급망", "규제대응", "cbam", "실사", "온실가스"],
  },
  {
    keys: ["productDifferentiation", "productCompetitiveness"],
    tokens: ["시장조사", "해외시장", "타깃국가", "진출전략", "경쟁력", "현지화", "브랜드", "로드맵"],
  },
  {
    keys: ["strategyLeadership"],
    tokens: ["전략", "경영", "진단", "로드맵", "사업화", "컨설팅", "마스터플랜"],
  },
  {
    keys: ["technology"],
    tokens: ["기술", "r&d", "연구", "개발", "특허", "기술이전", "시제품"],
  },
];

/** 수출단계별 가산 토큰(소문자) */
const STAGE_TOKEN_GROUPS = {
  수출준비: ["시장조사", "교육", "컨설팅", "카탈로그", "인증", "준비", "사업화", "예비"],
  수출초기: ["바이어", "전시회", "통번역", "계약", "통관", "물류", "1:1", "상담회"],
  수출확대: ["유통", "온라인", "마케팅", "법인", "물류", "파트너", "채널", "플랫폼"],
  수출고도화: ["esg", "공급망", "현지화", "브랜딩", "지재권", "고도화", "글로벌", "인증"],
};

/** 업종·제품 텍스트에서 산출한 가산 토큰 */
function industryDerivedTokens(profile) {
  const blob = `${profile.industry} ${profile.mainProduct} ${profile.productDescription}`.toLowerCase();
  /** @type {string[]} */
  const add = [];
  const pushTok = (cond, /** @type {string[]} */ arr) => {
    if (cond) add.push(...arr);
  };
  pushTok(/화장품|식품|의료|건강기능|전자|전기|기계|화학/.test(blob), ["인증", "규격", "시험", "gmp", "품질", "규제"]);
  pushTok(/소비재|b2c|리딩|브랜드|쇼핑|소매/.test(blob), ["온라인", "마케팅", "브랜딩", "콘텐츠", "플랫폼"]);
  pushTok(/b2b|산업|부품|소재|장비|플랜트/.test(blob), ["전시회", "바이어", "기술", "인증", "파트너"]);
  pushTok(/친환경|재활용|탄소|esg|탄소중립/.test(blob), ["esg", "탄소", "환경", "공급망", "실사"]);
  return Array.from(new Set(add));
}

/**
 * @param {ReturnType<typeof normCompanyProfile>} profile
 */
function normalizeLocationBlob(profile, market) {
  const parts = [
    profile.targetCountry,
    profile.targetRegion,
    market.targetCountryAnalysis?.label || "",
    ...(market.topImportCountries || []),
    ...(market.potentialMarkets || []),
  ];
  return parts.join(" ").toLowerCase();
}

/**
 * @param {string} blob
 */
function isSouthEastAsiaish(blob) {
  const keys = [
    "베트남",
    "vietnam",
    "태국",
    "thailand",
    "인도네시아",
    "indonesia",
    "말레이시아",
    "malaysia",
    "필리핀",
    "philippines",
    "싱가포르",
    "singapore",
    "미얀마",
    "myanmar",
    "캄보디아",
    "cambodia",
    "라오스",
    "laos",
    "동남아",
    "asean",
    "아세안",
  ];
  return keys.some((k) => blob.includes(k));
}

/**
 * @param {string} blob
 */
function isHighRegulationMarket(blob) {
  const keys = [
    "미국",
    "united states",
    "usa",
    "유럽",
    "europe",
    "eu",
    "독일",
    "germany",
    "프랑스",
    "france",
    "영국",
    "united kingdom",
    "uk",
    "일본",
    "japan",
    "캐나다",
    "canada",
    "호주",
    "australia",
  ];
  return keys.some((k) => blob.includes(k));
}

/**
 * @param {ReturnType<typeof normCompanyProfile>} profile
 */
function estimateSmeFriendly(profile) {
  const ec = profile.employeeCount.toLowerCase();
  const ar = profile.annualRevenue.toLowerCase();
  const n = parseInt(ec.replace(/\D/g, ""), 10);
  if (Number.isFinite(n) && n > 0 && n < 300) return true;
  if (/중소|소기업|중기|벤처|스타트업|상공회/.test(ec + ar)) return true;
  if (!ec && !ar) return true;
  return false;
}

/**
 * @param {ReturnType<typeof normCompanyProfile>} profile
 */
function stageNormalized(profile) {
  const s = profile.exportExperience.replace(/\s+/g, "").toLowerCase();
  if (/준비|예비|도전/.test(s)) return "수출준비";
  if (/초기|시작|첫|도입/.test(s)) return "수출초기";
  if (/확대|성장|증가/.test(s)) return "수출확대";
  if (/고도|선진|글로벌/.test(s)) return "수출고도화";
  return profile.exportExperience ? "기타" : "";
}

/**
 * @param {ReturnType<typeof normWeakness>[]} weaknesses
 * @param {Record<string, number>} scores
 */
function activeWeaknessKeys(weaknesses, scores) {
  const keys = new Set(weaknesses.map((w) => w.key).filter(Boolean));
  const th = 3;
  if (scores.marketing <= th) keys.add("globalMarketingAssets");
  if (scores.globalNetwork <= th) keys.add("buyerDiscovery");
  if (scores.productCompetitiveness <= th) keys.add("productDifferentiation");
  if (scores.certificationTrust <= th) keys.add("certificationTrust");
  if (scores.exportOperations <= th) keys.add("exportOperations");
  if (scores.regulationEsg <= th) keys.add("regulationEsg");
  if (scores.strategyLeadership <= th) keys.add("strategyLeadership");
  if (scores.technology <= th) keys.add("technology");
  return keys;
}

/**
 * @param {Set<string>} activeKeys
 * @param {string} hay
 * @param {number} tokenHitScore
 */
function weaknessFitFromKeys(activeKeys, hay, tokenHitScore) {
  /** @type {string[]} */
  const factors = [];
  let sum = 0;
  let count = 0;
  for (const rule of WEAKNESS_RULES) {
    const relevant = rule.keys.some((k) => activeKeys.has(k));
    if (!relevant) continue;
    count += 1;
    let hits = 0;
    for (const tok of rule.tokens) {
      if (hay.includes(tok)) hits += 1;
    }
    const part = Math.min(100, hits * tokenHitScore);
    sum += part;
    if (hits > 0) {
      factors.push(`부족역량·진단 관점(${rule.keys.join("/")})과 프로그램 키워드가 ${hits}건 이상 연계됨`);
    }
  }
  const score = count > 0 ? Math.round(sum / count) : 18;
  return { score: Math.max(0, Math.min(100, score)), factors };
}

/**
 * @param {ReturnType<typeof normCompanyProfile>} profile
 * @param {string} hay
 */
function scoreCompanyFit(profile, hay) {
  let s = 35;
  /** @type {string[]} */
  const factors = [];
  /** @type {string[]} */
  const risks = [];
  const bump = (cond, val, msg) => {
    if (cond) {
      s += val;
      factors.push(msg);
    }
  };
  bump(!profile.hasEnglishCatalog && hay.match(/카탈로그|콘텐츠|마케팅|홍보|온라인|영상/), 18, "영문 카탈로그 미보유 → 홍보·콘텐츠·온라인 사업과 연계");
  bump(!profile.hasBuyerNetwork && hay.match(/바이어|전시|상담|매칭|유통|파트너/), 18, "바이어 네트워크 미흡 → 발굴·전시·매칭 사업과 연계");
  bump(!profile.hasExportDedicatedStaff && hay.match(/통번역|계약|통관|물류|교육|컨설팅|실무/), 16, "수출 전담 미흡 → 실무·교육·컨설팅 사업과 연계");
  bump(!profile.hasOverseasCertification && hay.match(/인증|시험|규격|ce|fda|iso|gmp/), 16, "해외 인증 미흡 → 인증·시험 사업과 연계");
  bump(!profile.hasEsgResponse && hay.match(/esg|탄소|환경|공급망|실사/), 14, "ESG 대응 미흡 → 규제·공급망 대응 사업과 연계");
  if (profile.certifications.length) {
    s += 4;
    factors.push("보유 인증 정보가 있어 품질·규격 관련 사업과 교차 검토 가능");
  }
  return { score: Math.max(0, Math.min(100, Math.round(s))), factors, risks };
}

/**
 * @param {ReturnType<typeof normCompanyProfile>} profile
 * @param {string} hay
 */
function scoreExportStageFit(profile, hay) {
  const st = stageNormalized(profile);
  const tokens = STAGE_TOKEN_GROUPS[/** @type {keyof typeof STAGE_TOKEN_GROUPS} */ (st)] || [];
  if (!st || st === "기타") return { score: 45, factors: ["수출단계 정보가 불명확해 단계별 키워드 매칭을 보수적으로 반영함"], risks: [] };
  let hits = 0;
  for (const t of tokens) {
    if (hay.includes(t)) hits += 1;
  }
  const base = 30 + Math.min(70, hits * 12);
  return {
    score: Math.round(Math.min(100, base)),
    factors: [`수출단계('${profile.exportExperience || st}')와 사업 내용 키워드 연계도 반영`],
    risks: [],
  };
}

/**
 * @param {ReturnType<typeof normCompanyProfile>} profile
 * @param {string} hay
 */
function scoreIndustryFit(profile, hay) {
  const extra = industryDerivedTokens(profile);
  let hits = 0;
  for (const t of extra) {
    if (hay.includes(t)) hits += 1;
  }
  const score = Math.min(100, 25 + hits * 14);
  /** @type {string[]} */
  const factors = [];
  if (extra.length) factors.push(`업종·제품 텍스트에서 도출한 키워드 ${extra.length}개와 프로그램 텍스트 교차`);
  if (hits) factors.push(`업종·제품 연계 토큰 ${hits}건이 프로그램 설명에서 확인됨`);
  return { score: Math.round(score), factors, risks: [] };
}

/**
 * @param {ReturnType<typeof normCompanyProfile>} profile
 * @param {ReturnType<typeof normMarketAnalysis>} market
 * @param {string} hay
 */
function scoreCountryFit(profile, market, hay) {
  const blob = normalizeLocationBlob(profile, market);
  let s = 40;
  /** @type {string[]} */
  const factors = [];
  /** @type {string[]} */
  const risks = [];
  if (profile.targetCountry || profile.targetRegion) {
    s += 8;
    factors.push("희망 진출국·권역 정보가 입력되어 시장 관련 키워드 매칭에 반영됨");
  }
  if (market.targetCountryAnalysis?.matched) {
    s += 10;
    factors.push("시장분석(targetCountryAnalysis) 매칭 결과가 있어 진출국 근거가 확보됨");
    const gr = market.targetCountryAnalysis.growthRate;
    if (Number.isFinite(gr) && gr > 0) {
      s += 12;
      factors.push("희망국 수입 성장률이 양(+)의 값으로 보고되어 성장 관점 가중");
    }
  }
  if (isSouthEastAsiaish(blob)) {
    s += 10;
    if (hay.match(/유통|바이어|인증|플랫폼|전시|매칭/)) {
      s += 8;
      factors.push("동남아권 진출 시 유통·바이어·인증·플랫폼 관련 사업과의 연계 가능성 반영");
    }
  }
  if (isHighRegulationMarket(blob)) {
    s += 8;
    if (hay.match(/인증|규격|esg|품질|지재권|시험/)) {
      s += 10;
      factors.push("규제 수준이 높은 시장으로 추정되어 인증·규격·ESG·품질 사업 가중");
    }
  }
  return { score: Math.min(100, Math.round(s)), factors, risks };
}

/**
 * @param {ReturnType<typeof normCompanyProfile>} profile
 * @param {ReturnType<typeof normProgram>} prog
 */
function scoreEligibilityFit(profile, prog) {
  const hay = `${prog.target} ${prog.eligibility}`.toLowerCase();
  let s = 50;
  /** @type {string[]} */
  const factors = [];
  /** @type {string[]} */
  const risks = [];
  const smeOk = estimateSmeFriendly(profile);
  if (smeOk && hay.includes("중소")) {
    s += 18;
    factors.push("기업 규모 추정과 프로그램 대상(중소기업 등) 문구가 정합");
  }
  const stage = profile.exportExperience;
  if (stage && /초보|첫수출|예비|내수|도전|준비/.test(hay) && /준비|초기|예비/.test(stage)) {
    s += 12;
    factors.push("수출 단계 표기와 자격요건(초보·예비 등) 문구가 유사");
  }
  if (!prog.eligibility.trim() && !prog.target.trim()) {
    risks.push("지원대상 세부요건 확인 필요");
  }
  return { score: Math.min(100, Math.round(s)), factors, risks };
}

/**
 * @param {ReturnType<typeof normWeakness>[]} weaknesses
 * @param {Record<string, number>} scores
 */
function scoreUrgency(weaknesses, scores) {
  const ws = weaknesses.map((w) => w.score).filter((n) => n > 0);
  const minW = ws.length ? Math.min(...ws) : 5;
  const diagVals = Object.values(scores);
  const minD = diagVals.length ? Math.min(...diagVals) : 5;
  const m = Math.min(minW || 5, minD);
  let s = 40;
  if (m <= 2) s = 92;
  else if (m <= 3) s = 72;
  else s = 48;
  /** @type {string[]} */
  const factors = [];
  if (m <= 2) factors.push("진단·부족역량 점수가 낮아 보완 긴급도를 높게 반영");
  else if (m <= 3) factors.push("일부 역량 점수가 보완 구간에 있어 우선 검토 가중");
  else factors.push("전반적 점수가 양호한 편으로 긴급도는 상대적으로 낮게 반영");
  return { score: s, factors, risks: [] };
}

/**
 * @param {ReturnType<typeof normProgram>} prog
 */
function scoreDataQuality(prog) {
  const fields = [
    prog.programName,
    prog.agency,
    prog.supportArea,
    prog.description,
    prog.eligibility,
    prog.applicationPeriod,
    prog.url,
    prog.keywords,
  ];
  const filled = fields.filter((x) => String(x).trim().length > 0).length;
  const score = Math.round((filled / fields.length) * 100);
  /** @type {string[]} */
  const factors = [`공고 필드 충실도 ${filled}/${fields.length} 반영`];
  /** @type {string[]} */
  const risks = [];
  if (!prog.url.trim()) risks.push("공고 URL 미기입: 원문 링크 확인 필요");
  if (!prog.applicationPeriod.trim()) risks.push("신청기간 미기입: 공고문에서 일정 확인 필요");
  return { score, factors, risks };
}

/**
 * @param {ReturnType<typeof normWeakness>[]} weaknesses
 * @param {Set<string>} activeKeys
 * @param {ReturnType<typeof normProgram>} prog
 */
function pickMatchedWeaknessLabel(weaknesses, activeKeys, prog) {
  const hay = programHaystack(prog);
  const weakLabelByKey = Object.fromEntries(weaknesses.map((w) => [w.key, w.label]));
  let bestLabel = "";
  let best = -1;
  for (const rule of WEAKNESS_RULES) {
    for (const k of rule.keys) {
      if (!activeKeys.has(k)) continue;
      let hits = 0;
      for (const tok of rule.tokens) {
        if (hay.includes(tok)) hits += 1;
      }
      if (hits > best) {
        best = hits;
        const fromW = weakLabelByKey[k] || weaknesses.find((w) => w.key === k)?.label;
        bestLabel = fromW || k;
      }
    }
  }
  if (best > 0 && bestLabel) return bestLabel;
  const first = weaknesses[0];
  return first?.label || first?.key || "부족역량";
}

/**
 * @param {ReturnType<typeof normProgram>} prog
 * @param {string} weaknessLabel
 * @param {ReturnType<typeof normCompanyProfile>} profile
 */
function buildRuleNarratives(prog, weaknessLabel, profile) {
  const pn = prog.programName || "해당 지원사업";
  return {
    reason: `${profile.companyName ? `'${profile.companyName}' ` : ""}기업의 ${weaknessLabel} 보완 필요성과, ${pn}의 지원분야·설명 키워드가 유의미하게 연결됩니다. 실제 신청 가능 여부·중복수혜 제한은 반드시 공고문으로 확인해야 합니다.`,
    expectedEffect: `${weaknessLabel} 관련 실행과제를 점검·보완하는 과정에서, ${pn}이(가) 제시하는 지원내용(교육·비용·컨설팅 등)을 활용하면 단기적으로 실행 리스크를 낮출 수 있습니다. 성과는 기업 준비도·시장여건에 따라 달라집니다.`,
    consultingUse: `컨설팅 보고서 실행과제: "${pn}"을(를) 후보군에 포함하고, ${weaknessLabel} 개선 목표와의 정합성·신청자격·제출서류를 공고 기준으로 검증한다.`,
  };
}

/**
 * @param {ReturnType<typeof normWeakness>[]} weaknesses
 * @param {Record<string, number>} scores
 * @param {ReturnType<typeof normCompanyProfile>} profile
 * @param {ReturnType<typeof normMarketAnalysis>} market
 */
function buildResponseSummary(weaknesses, scores, profile, market) {
  const sorted = [...weaknesses].sort((a, b) => (a.score || 99) - (b.score || 99));
  const mainWeaknesses = sorted.slice(0, 5).map((w) => w.label || w.key).filter(Boolean);
  const lowDims = Object.entries(scores)
    .filter(([, v]) => v <= 3)
    .map(([k]) => k);
  let recommendedDirection = "";
  if (profile.companyName) {
    recommendedDirection = `${profile.companyName}의 수출단계·역량진단·시장정보를 종합하면, `;
  } else {
    recommendedDirection = "입력된 기업정보·역량진단·시장정보를 종합하면, ";
  }
  if (mainWeaknesses.length) {
    recommendedDirection += `우선 ${mainWeaknesses.slice(0, 3).join(", ")} 영역의 실행계획을 정리하는 것이 합리적입니다. `;
  } else {
    recommendedDirection += "부족역량이 명확히 식별되지 않아, 공고 기반의 세부 적합도 검토를 병행하는 것이 좋습니다. ";
  }
  if (lowDims.length) {
    recommendedDirection += `진단 점수상 ${lowDims.slice(0, 4).join(", ")} 항목이 상대적으로 낮게 나타났습니다. `;
  }
  if (market.targetCountryAnalysis?.matched && market.targetCountryAnalysis.summary) {
    recommendedDirection += `희망 진출국 시장요약을 실행과제(시장검증·규제·유통) 설계에 반영하세요.`;
  } else {
    recommendedDirection += `희망 진출국·시장데이터가 있으면 실행과제(시장검증·규제·유통) 설계에 반영하세요.`;
  }
  /** @type {string[]} */
  const consultingPriorities = [];
  sorted.slice(0, 3).forEach((w, i) => {
    consultingPriorities.push(`${i + 1}순위: ${w.label || w.key} — 관련 공고·지원사업 후보를 좁히고 증빙·일정·중복수혜를 점검한다.`);
  });
  if (!consultingPriorities.length) {
    consultingPriorities.push("1순위: 공고문 기준 지원대상·자격요건·신청기간을 확정한다.");
    consultingPriorities.push("2순위: 사업별 필수 증빙(재무·수출·인증) 준비도를 점검한다.");
    consultingPriorities.push("3순위: 실행 로드맵(단기·중기)과 KPI를 정의한다.");
  }
  return { mainWeaknesses, recommendedDirection, consultingPriorities };
}

/**
 * @param {string} openaiKey
 * @param {unknown} ctx
 */
async function polishNarrativesWithOpenAi(openaiKey, ctx) {
  const system =
    "너는 중소기업 수출 컨설팅 보고서를 작성하는 전문가다. 입력된 기업정보, 수출역량 진단 결과, 시장분석, 지원사업 후보를 바탕으로 지원사업 추천 사유를 작성한다. " +
    "과장된 표현은 피하고, 반드시 입력 데이터에 근거한 내용만 작성한다. 지원사업 선정 또는 성과를 보장하지 말고, 공고문 확인이 필요하다는 문구를 포함한다. " +
    "추천 순위(priority)와 fitScore, fitLevel, matchedFactors, riskFactors, programName, agency, matchedWeakness, applicationPeriod, url은 변경하지 않는다. " +
    "각 recommendations 항목에서 reason, expectedEffect, consultingUse만 개선하고, summary.recommendedDirection만 개선한다. " +
    "반드시 순수 JSON만 출력한다.";

  const res = await fetch(OPENAI_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${openaiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      temperature: 0.25,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: system },
        { role: "user", content: JSON.stringify(ctx) },
      ],
    }),
    signal: typeof AbortSignal !== "undefined" && AbortSignal.timeout ? AbortSignal.timeout(14000) : undefined,
  });
  if (!res.ok) return null;
  /** @type {{ choices?: { message?: { content?: string } }[] }} */
  const j = await res.json();
  const content = j.choices?.[0]?.message?.content;
  if (!content) return null;
  const inner = content.trim().replace(/^```(?:json)?\s*|\s*```$/gi, "");
  return JSON.parse(inner);
}

function readOpenAiKey() {
  return getApiKey("OPENAI_API_KEY");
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
  } catch {
    res.status(400).json({ error: "JSON 파싱 실패" });
    return;
  }

  const wTop = body.weaknesses;
  const diagRaw = body.diagnosis;
  const wDiag =
    diagRaw && typeof diagRaw === "object" ? /** @type {Record<string, unknown>} */ (diagRaw).weaknesses : undefined;

  const hasWeakArray = Array.isArray(wTop) || Array.isArray(wDiag);
  if (!hasWeakArray) {
    res.status(400).json({ error: "weaknesses 또는 diagnosis.weaknesses 배열이 필요합니다." });
    return;
  }
  if (!Array.isArray(body.programs)) {
    res.status(400).json({ error: "programs 배열이 필요합니다." });
    return;
  }

  const programs = body.programs.map((x) => normProgram(/** @type {Record<string, unknown>} */ (x)));
  const profile = normCompanyProfile(body.companyProfile);
  const market = normMarketAnalysis(body.marketAnalysis);
  const weaknessSource = Array.isArray(wDiag) ? wDiag : Array.isArray(wTop) ? wTop : [];
  const { scores, weaknesses } = normDiagnosis(diagRaw, weaknessSource);

  if (programs.length === 0) {
    const summaryEmpty = buildResponseSummary(weaknesses, scores, profile, market);
    summaryEmpty.recommendedDirection = "추천 가능한 지원사업 데이터가 없어 매칭 결과를 생성하지 못했습니다. 프로그램 목록(CSV)을 확인한 뒤 다시 요청해 주세요.";
    res.status(200).json({ recommendations: [], summary: summaryEmpty });
    return;
  }

  const activeKeys = activeWeaknessKeys(weaknesses, scores);

  /** @type {Array<Record<string, unknown>>} */
  const scoredRows = [];

  for (let index = 0; index < programs.length; index += 1) {
    const prog = programs[index];
    const hay = programHaystack(prog);

    const wf = weaknessFitFromKeys(activeKeys, hay, 22);
    const cf = scoreCompanyFit(profile, hay);
    const ef = scoreExportStageFit(profile, hay);
    const ind = scoreIndustryFit(profile, hay);
    const ctry = scoreCountryFit(profile, market, hay);
    const elig = scoreEligibilityFit(profile, prog);
    const urg = scoreUrgency(weaknesses, scores);
    const dq = scoreDataQuality(prog);

    const fitScore = Math.round(
      wf.score * WEIGHTS.weaknessFit +
        cf.score * WEIGHTS.companyFit +
        ef.score * WEIGHTS.exportStageFit +
        ind.score * WEIGHTS.industryFit +
        ctry.score * WEIGHTS.countryFit +
        elig.score * WEIGHTS.eligibilityFit +
        urg.score * WEIGHTS.urgency +
        dq.score * WEIGHTS.dataQuality
    );

    const matchedFactors = Array.from(
      new Set([...wf.factors, ...cf.factors, ...ef.factors, ...ind.factors, ...ctry.factors, ...elig.factors, ...urg.factors, ...dq.factors])
    ).slice(0, 12);

    const riskFactors = Array.from(new Set([...cf.risks, ...ctry.risks, ...elig.risks, ...dq.risks])).slice(0, 8);

    const weaknessLabel = pickMatchedWeaknessLabel(weaknesses, activeKeys, prog);
    const nar = buildRuleNarratives(prog, weaknessLabel, profile);

    scoredRows.push({
      _index: index,
      program: prog,
      fitScore,
      fitLevel: fitLevelFromScore(fitScore),
      matchedFactors,
      riskFactors,
      matchedWeakness: weaknessLabel,
      reason: nar.reason,
      expectedEffect: nar.expectedEffect,
      consultingUse: nar.consultingUse,
      checkBeforeApply:
        "지원자격, 신청기간, 필수 증빙서류, 중복수혜 제한 여부를 공고문에서 확인해야 합니다. 본 결과는 참고용이며 선정을 보장하지 않습니다.",
      applicationPeriod: prog.applicationPeriod || "공고문 확인",
      url: prog.url || "",
    });
  }

  scoredRows.sort((a, b) => Number(b.fitScore) - Number(a.fitScore) || Number(a._index) - Number(b._index));

  const above = scoredRows.filter((r) => Number(r.fitScore) >= FIT_THRESHOLD);
  let picked = above.slice(0, 5);
  let lowBandFallback = false;
  if (!picked.length) {
    lowBandFallback = true;
    picked = scoredRows.slice(0, 3);
  }

  /** @type {Record<string, unknown>[]} */
  let recommendations = picked.map((row, i) => {
    const prog = row.program;
    let fitLevel = String(row.fitLevel);
    if (lowBandFallback) fitLevel = "검토 필요";
    return {
      priority: i + 1,
      programName: prog.programName || "(이름 미상)",
      agency: prog.agency || "-",
      matchedWeakness: row.matchedWeakness,
      fitScore: row.fitScore,
      fitLevel,
      matchedFactors: row.matchedFactors,
      riskFactors: row.riskFactors,
      reason: row.reason,
      expectedEffect: row.expectedEffect,
      consultingUse: row.consultingUse,
      checkBeforeApply: row.checkBeforeApply,
      applicationPeriod: row.applicationPeriod,
      url: row.url,
    };
  });

  const summary = buildResponseSummary(weaknesses, scores, profile, market);

  const openaiKey = readOpenAiKey();
  if (openaiKey && recommendations.length) {
    try {
      const ctx = {
        companyProfile: profile,
        diagnosis: { scores, weaknesses },
        marketAnalysis: market,
        recommendations: recommendations.map((r) => ({
          priority: r.priority,
          fitScore: r.fitScore,
          fitLevel: r.fitLevel,
          matchedFactors: r.matchedFactors,
          riskFactors: r.riskFactors,
          programName: r.programName,
          agency: r.agency,
          matchedWeakness: r.matchedWeakness,
          reason: r.reason,
          expectedEffect: r.expectedEffect,
          consultingUse: r.consultingUse,
          applicationPeriod: r.applicationPeriod,
          url: r.url,
        })),
        summary,
      };
      const polished = await polishNarrativesWithOpenAi(openaiKey, ctx);
      if (polished && Array.isArray(polished.recommendations)) {
        const byPri = new Map(polished.recommendations.map((x) => [Number(/** @type {{ priority?: number }} */ (x).priority), x]));
        recommendations = recommendations.map((base) => {
          const p = byPri.get(Number(base.priority));
          if (!p || typeof p !== "object") return base;
          const po = /** @type {Record<string, unknown>} */ (p);
          return {
            ...base,
            reason: safeString(po.reason) || base.reason,
            expectedEffect: safeString(po.expectedEffect) || base.expectedEffect,
            consultingUse: safeString(po.consultingUse) || base.consultingUse,
          };
        });
      }
      if (polished && polished.summary && typeof polished.summary === "object") {
        const ps = /** @type {Record<string, unknown>} */ (polished.summary);
        const rd = safeString(ps.recommendedDirection);
        if (rd) summary.recommendedDirection = rd;
      }
    } catch {
      /* 규칙 기반 문구 유지 */
    }
  }

  const enrichOnline = body.enrichOnline !== false;
  /** @type {Awaited<ReturnType<typeof enrichProgramOnline>>[]} */
  let matchedPrograms = [];
  if (enrichOnline && recommendations.length) {
    const enrichTasks = recommendations.map((rec, i) => {
      const srcRow = picked[i];
      const prog = srcRow ? srcRow.program : normProgram({});
      return enrichProgramOnline(prog, {
        reason: String(rec.reason),
        fitScore: Number(rec.fitScore) || 0,
        fitLevel: String(rec.fitLevel),
        riskFactors: Array.isArray(rec.riskFactors) ? rec.riskFactors : [],
        checkBeforeApply: String(rec.checkBeforeApply),
      });
    });
    matchedPrograms = await Promise.all(enrichTasks);
  }

  res.status(200).json({ recommendations, summary, matchedPrograms });
};

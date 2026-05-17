/**
 * CSV 기반 지원사업 + 공식 URL 수집본 → OpenAI 구조화 (온라인 최신 정보 보강)
 */
const { safeString, getApiKey } = require("../_util.js");
const { buildOfficialSearchQuery, normalizeUrl } = require("./government-program.js");

const OPENAI_URL = "https://api.openai.com/v1/chat/completions";
const FETCH_TIMEOUT_MS = 8000;
const MAX_PAGE_CHARS = 10000;

/** @type {{ pattern: RegExp, tier: number, reject?: boolean }[]} */
const SOURCE_RULES = [
  { pattern: /blog\.|tistory\.|brunch\.|medium\.com/i, reject: true },
  { pattern: /cafe\.naver|dcinside|clien\.|ppomppu|fmkorea/i, reject: true },
  { pattern: /facebook\.com|instagram\.com|youtube\.com/i, reject: true },
  { pattern: /\.go\.kr$/i, tier: 1 },
  { pattern: /kosmes\.or\.kr|sbiz\.or\.kr|k-startup\.go\.kr|winwinnuri\.or\.kr|exportvoucher\.com|gobizkorea\.kr|smes\.go\.kr/i, tier: 2 },
  { pattern: /bizinfo\.go\.kr|korea\.kr|nipa\.kr|kotra\.or\.kr/i, tier: 3 },
];

/**
 * @param {string} url
 */
function classifySourceUrl(url) {
  try {
    const host = new URL(url).hostname.toLowerCase();
    const full = url.toLowerCase();
    for (const rule of SOURCE_RULES) {
      if (rule.pattern.test(host) || rule.pattern.test(full)) {
        if (rule.reject) return { tier: 0, label: "reject" };
        return { tier: rule.tier || 4, label: `tier${rule.tier || 4}` };
      }
    }
    return { tier: 4, label: "tier4" };
  } catch {
    return { tier: 0, label: "invalid" };
  }
}

/**
 * @param {string} html
 */
function htmlToPlainText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_PAGE_CHARS);
}

/**
 * @param {string} url
 */
async function fetchPageText(url) {
  const normalized = normalizeUrl(url);
  if (!normalized || !/^https:\/\//i.test(normalized)) return null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(normalized, {
      signal: ctrl.signal,
      headers: {
        "User-Agent": "KoriyoExportDiagnosis/1.0 (official-program-info-check)",
        Accept: "text/html,application/xhtml+xml",
      },
      redirect: "follow",
    });
    if (!res.ok) return null;
    const ct = res.headers.get("content-type") || "";
    if (!/text\/html|application\/xhtml/i.test(ct) && !ct.includes("text/plain")) {
      return null;
    }
    const html = await res.text();
    const text = htmlToPlainText(html);
    if (text.length < 80) return null;
    return { url: normalized, text, tier: classifySourceUrl(normalized) };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * @param {ReturnType<typeof import("./government-program.js").normalizeProgramRow>} prog
 */
async function collectOfficialSources(prog) {
  /** @type {{ url: string, text: string, tier: number }[]} */
  const sources = [];
  const candidates = [prog.officialUrl, prog.url].filter((u, i, arr) => u && arr.indexOf(u) === i);
  for (const url of candidates) {
    const cls = classifySourceUrl(url);
    if (cls.tier === 0) continue;
    const page = await fetchPageText(url);
    if (page && page.tier.tier > 0) {
      sources.push({ url: page.url, text: page.text, tier: page.tier.tier });
    }
  }
  sources.sort((a, b) => a.tier - b.tier);
  return sources.slice(0, 3);
}

/**
 * @param {string} openaiKey
 * @param {ReturnType<typeof import("./government-program.js").normalizeProgramRow>} prog
 * @param {{ url: string, text: string, tier: number }[]} sources
 * @param {{ reasonFromDiagnosis?: string, fitScore?: number, fitLevel?: string }} ctx
 */
async function extractOnlineInfoWithOpenAi(openaiKey, prog, sources, ctx) {
  const searchQuery = buildOfficialSearchQuery(prog);
  const sourceBlock =
    sources.length === 0
      ? "수집된 공식 웹페이지 본문 없음. CSV만 참고하고 불확실 항목은 반드시 '확인 필요'로 표시."
      : sources
          .map(
            (s, i) =>
              `[출처${i + 1} tier${s.tier}] ${s.url}\n${s.text.slice(0, 6000)}`
          )
          .join("\n\n---\n\n");

  const csvBlock = JSON.stringify(
    {
      programName: prog.programName,
      operatingAgency: prog.agency,
      eligibleTarget: prog.target,
      mainSupport: prog.mainSupport,
      applicationPeriod: prog.applicationPeriod,
      applicationSite: prog.url,
      contact: prog.contact,
      financialSupport: prog.financialSupport,
      subsidyRate: prog.subsidyRate,
    },
    null,
    0
  );

  const system = `당신은 한국 정부·공공 지원사업 공고를 정리하는 전문가입니다.
규칙:
- 제공된 CSV와 공식 웹페이지 본문만 사용. 추측 금지.
- 날짜·금액·비율은 원문에 있을 때만 기재. 없으면 빈 문자열 또는 "확인 필요".
- CSV와 웹이 다르면 onlineLatestInfo에 반영하고 differsFromCsv: true.
- 블로그·카페·광고성 출처는 무시.
- JSON만 출력.`;

  const user = `검색 쿼리(참고): ${searchQuery}

기업 진단 연계: ${safeString(ctx.reasonFromDiagnosis)}
적합도: ${safeString(ctx.fitLevel)} (${ctx.fitScore ?? 0}점)

[CSV 기본정보]
${csvBlock}

[공식·기관 웹 수집본]
${sourceBlock}

다음 JSON 스키마로만 응답:
{
  "hasLatestNotice": true|false|"확인 필요",
  "applicationPeriod": "",
  "applicationUrl": "",
  "eligibleTarget": "",
  "supportDetails": "",
  "financialSupport": "",
  "requiredDocuments": [],
  "contact": "",
  "sourceUrls": [],
  "uncertainItems": [],
  "differsFromCsv": false,
  "csvDiffNotes": [],
  "summary": ""
}`;

  const res = await fetch(OPENAI_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${openaiKey}`,
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
  });

  if (!res.ok) return null;
  /** @type {{ choices?: { message?: { content?: string } }[] }} */
  const j = await res.json();
  const content = j.choices?.[0]?.message?.content;
  if (!content) return null;
  return JSON.parse(content.trim());
}

/**
 * @param {unknown} v
 * @returns {string}
 */
function strOrCheck(v) {
  const s = safeString(v);
  return s || "확인 필요";
}

/**
 * @param {unknown} v
 * @returns {string[]}
 */
function arrOrEmpty(v) {
  if (!Array.isArray(v)) return [];
  return v.map((x) => safeString(x)).filter(Boolean);
}

/**
 * @param {ReturnType<typeof import("./government-program.js").normalizeProgramRow>} prog
 * @param {Record<string, unknown> | null} extracted
 * @param {{ url: string }[]} sources
 */
function buildOnlineLatestInfo(prog, extracted, sources) {
  const now = new Date().toISOString();
  if (!extracted) {
    return {
      summary: prog.latestInfoSummary || "공식 사이트 본문을 자동 수집하지 못했습니다. CSV 기본정보와 공식 신청 사이트를 직접 확인해 주세요.",
      applicationPeriod: strOrCheck(prog.applicationPeriod),
      applicationUrl: prog.url || prog.officialUrl || "확인 필요",
      supportDetails: strOrCheck(prog.mainSupport),
      financialSupport: strOrCheck(prog.financialSupport),
      requiredDocuments: [],
      contact: strOrCheck(prog.contact),
      sourceUrls: sources.map((s) => s.url),
      uncertainItems: ["온라인 최신 공고 본문 미확인"],
      differsFromCsv: false,
      csvDiffNotes: [],
      lastCheckedAt: now,
    };
  }

  return {
    summary: strOrCheck(extracted.summary) === "확인 필요" ? (prog.latestInfoSummary || "확인 필요") : strOrCheck(extracted.summary),
    applicationPeriod: strOrCheck(extracted.applicationPeriod),
    applicationUrl: strOrCheck(extracted.applicationUrl) === "확인 필요" ? (prog.url || "확인 필요") : strOrCheck(extracted.applicationUrl),
    supportDetails: strOrCheck(extracted.supportDetails),
    financialSupport: strOrCheck(extracted.financialSupport),
    requiredDocuments: arrOrEmpty(extracted.requiredDocuments),
    contact: strOrCheck(extracted.contact) === "확인 필요" ? strOrCheck(prog.contact) : strOrCheck(extracted.contact),
    sourceUrls: arrOrEmpty(extracted.sourceUrls).length
      ? arrOrEmpty(extracted.sourceUrls)
      : sources.map((s) => s.url),
    uncertainItems: arrOrEmpty(extracted.uncertainItems),
    differsFromCsv: Boolean(extracted.differsFromCsv),
    csvDiffNotes: arrOrEmpty(extracted.csvDiffNotes),
    lastCheckedAt: now,
  };
}

/**
 * @param {ReturnType<typeof import("./government-program.js").normalizeProgramRow>} prog
 * @param {{ summary: string, applicationPeriod: string, applicationUrl: string, supportDetails: string, differsFromCsv?: boolean, csvDiffNotes?: string[], uncertainItems?: string[] }} online
 * @param {{ reasonFromDiagnosis: string, fitLevel: string, fitScore: number }} match
 */
function buildReportText(prog, online, match) {
  const diffNote =
    online.differsFromCsv && online.csvDiffNotes && online.csvDiffNotes.length
      ? ` CSV 등록 정보와 최신 공고 내용이 일부 다릅니다(${online.csvDiffNotes.join("; ")}).`
      : online.differsFromCsv
        ? " CSV 등록 정보와 최신 공고 내용이 일부 다를 수 있어 공식 사이트 확인이 필요합니다."
        : "";

  return [
    `「${prog.programName}」은(는) ${match.reasonFromDiagnosis} 관점에서 ${match.fitLevel}(적합도 ${match.fitScore}점)으로 검토할 수 있습니다.`,
    `${prog.agency ? `${prog.agency}에서 운영하는 사업으로, ` : ""}${online.supportDetails !== "확인 필요" ? `주요 지원 내용은 ${online.supportDetails}입니다. ` : ""}`,
    `신청 기간은 ${online.applicationPeriod}이며, 신청·상세 안내는 ${online.applicationUrl}에서 확인할 수 있습니다.`,
    diffNote,
    online.uncertainItems && online.uncertainItems.length
      ? ` 다음 항목은 자동 확인이 어려워 공고문에서 재확인이 필요합니다: ${online.uncertainItems.join(", ")}.`
      : " 지원자격·중복수혜·필수서류는 반드시 최신 공고문으로 최종 확인하시기 바랍니다.",
  ].join("");
}

/**
 * @param {ReturnType<typeof import("./government-program.js").normalizeProgramRow>} prog
 * @param {{ reason: string, fitScore: number, fitLevel: string, riskFactors?: string[], checkBeforeApply?: string }} row
 */
async function enrichProgramOnline(prog, row) {
  const openaiKey = getApiKey("OPENAI_API_KEY");
  const sources = prog.onlineUpdateRequired ? await collectOfficialSources(prog) : [];

  let extracted = null;
  if (openaiKey && prog.onlineUpdateRequired) {
    try {
      extracted = await extractOnlineInfoWithOpenAi(openaiKey, prog, sources, {
        reasonFromDiagnosis: row.reason,
        fitScore: row.fitScore,
        fitLevel: row.fitLevel,
      });
    } catch {
      extracted = null;
    }
  }

  const onlineLatestInfo = buildOnlineLatestInfo(prog, extracted, sources);
  const risks = Array.isArray(row.riskFactors) ? row.riskFactors.slice() : [];
  if (onlineLatestInfo.differsFromCsv) {
    risks.push("CSV 기본정보와 온라인 공고 내용 상이 — 공식 공고 우선 확인");
  }
  if (onlineLatestInfo.uncertainItems.length) {
    risks.push(...onlineLatestInfo.uncertainItems.map((u) => `확인 필요: ${u}`));
  }

  const whatCompanyShouldPrepare = [];
  if (row.checkBeforeApply) whatCompanyShouldPrepare.push(row.checkBeforeApply);
  whatCompanyShouldPrepare.push("최신 공고문 PDF·지원자격·중복수혜 규정 확인");

  return {
    programId: prog.programId,
    programName: prog.programName,
    fitScore: row.fitScore,
    fitLevel: row.fitLevel,
    reasonFromCompanyDiagnosis: row.reason,
    csvBaseInfo: {
      mainSupport: prog.mainSupport || prog.supportArea || "확인 필요",
      eligibleTarget: prog.target || "확인 필요",
      applicationPeriod: prog.applicationPeriod || "확인 필요",
      applicationSite: prog.url || "확인 필요",
      operatingAgency: prog.agency || "확인 필요",
      contact: prog.contact || "확인 필요",
    },
    onlineLatestInfo,
    whatCompanyShouldPrepare,
    risksOrCheckpoints: Array.from(new Set(risks)).slice(0, 8),
    reportText: buildReportText(prog, onlineLatestInfo, {
      reasonFromDiagnosis: row.reason,
      fitLevel: row.fitLevel,
      fitScore: row.fitScore,
    }),
  };
}

module.exports = {
  enrichProgramOnline,
  collectOfficialSources,
  buildOfficialSearchQuery,
  classifySourceUrl,
};

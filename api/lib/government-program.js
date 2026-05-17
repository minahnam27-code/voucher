/**
 * 정부지원사업 CSV 필드 정규화·검색 haystack
 */
const { safeString } = require("../_util.js");

/** @type {Record<string, string[]>} */
const FIELD_ALIASES = {
  programId: ["program_id", "programid", "id"],
  programName: ["program_name", "programname", "name", "title", "프로그램명", "사업명"],
  programGroup: ["program_group", "programgroup", "group", "사업그룹"],
  agency: ["operating_agency", "operatingagency", "agency", "org", "수행기관", "주관기관", "운영기관"],
  target: ["eligible_target", "eligibletarget", "target", "대상", "지원대상"],
  supportArea: ["main_support", "mainsupport", "supportarea", "support_area", "area", "지원분야"],
  description: ["description", "desc", "notes", "내용", "사업개요", "비고"],
  eligibility: ["eligibility", "eligible", "export_stage_criteria", "exportstagecriteria", "자격"],
  applicationPeriod: ["application_period", "applicationperiod", "period", "신청기간", "모집기간"],
  url: ["application_site", "applicationsite", "url", "link", "신청사이트", "신청링크"],
  keywords: ["matching_keywords", "matchingkeywords", "keywords", "keyword", "tags", "키워드"],
  suitableCompanyProfile: ["suitable_company_profile", "suitablecompanyprofile", "적합기업"],
  mainSupport: ["main_support", "mainsupport"],
  financialSupport: ["financial_support", "financialsupport"],
  subsidyRate: ["subsidy_rate", "subsidyrate"],
  contact: ["contact", "문의", "연락처"],
  officialSearchQuery: ["official_search_query", "officialsearchquery"],
  officialUrl: ["official_url", "officialurl"],
  onlineUpdateRequired: ["online_update_required", "onlineupdaterequired"],
  latestInfoSummary: ["latest_info_summary", "latestinfosummary"],
  lastCheckedAt: ["last_checked_at", "lastcheckedat"],
};

/**
 * @param {string} raw
 */
function normalizeUrl(raw) {
  const s = safeString(raw);
  if (!s) return "";
  if (/^https?:\/\//i.test(s)) return s;
  if (/^www\./i.test(s)) return `https://${s}`;
  if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(s)) return `https://${s}`;
  return s;
}

/**
 * @param {Record<string, unknown>} p
 */
function normalizeProgramRow(p) {
  const programName = safeString(p.programName);
  const agency = safeString(p.agency);
  const applicationPeriod = safeString(p.applicationPeriod);
  const url = normalizeUrl(safeString(p.url));
  let officialUrl = normalizeUrl(safeString(p.officialUrl));
  if (!officialUrl && url) officialUrl = url;

  let officialSearchQuery = safeString(p.officialSearchQuery);
  if (!officialSearchQuery && programName) {
    officialSearchQuery = [programName, agency, applicationPeriod, "2026 공고 신청기간 지원대상"]
      .filter(Boolean)
      .join(" ");
  }

  const onlineRaw = safeString(p.onlineUpdateRequired).toLowerCase();
  const onlineUpdateRequired = !(onlineRaw === "n" || onlineRaw === "no" || onlineRaw === "false" || onlineRaw === "0");

  return {
    programId: safeString(p.programId),
    programName,
    programGroup: safeString(p.programGroup),
    agency,
    target: safeString(p.target),
    supportArea: safeString(p.supportArea) || safeString(p.mainSupport),
    mainSupport: safeString(p.mainSupport) || safeString(p.supportArea),
    description: safeString(p.description),
    eligibility: safeString(p.eligibility),
    applicationPeriod,
    url,
    keywords: safeString(p.keywords),
    suitableCompanyProfile: safeString(p.suitableCompanyProfile),
    financialSupport: safeString(p.financialSupport),
    subsidyRate: safeString(p.subsidyRate),
    contact: safeString(p.contact),
    officialSearchQuery,
    officialUrl,
    onlineUpdateRequired,
    latestInfoSummary: safeString(p.latestInfoSummary),
    lastCheckedAt: safeString(p.lastCheckedAt),
  };
}

/**
 * @param {ReturnType<typeof normalizeProgramRow>} prog
 */
function programSearchHaystack(prog) {
  return [
    prog.programName,
    prog.keywords,
    prog.suitableCompanyProfile,
    prog.mainSupport,
    prog.supportArea,
    prog.target,
    prog.eligibility,
    prog.description,
    prog.programGroup,
    prog.agency,
  ]
    .join(" ")
    .toLowerCase();
}

/**
 * @param {ReturnType<typeof normalizeProgramRow>} prog
 */
function buildOfficialSearchQuery(prog) {
  if (prog.officialSearchQuery) return prog.officialSearchQuery;
  return [prog.programName, prog.agency, prog.applicationPeriod, "2026 공고 신청기간 지원대상"]
    .filter(Boolean)
    .join(" ");
}

module.exports = {
  FIELD_ALIASES,
  normalizeProgramRow,
  programSearchHaystack,
  buildOfficialSearchQuery,
  normalizeUrl,
};

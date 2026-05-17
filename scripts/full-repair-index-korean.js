/**
 * index.html 한글·문법 전면 복구 (UTF-8)
 */
const fs = require("fs");
const path = require("path");

const indexPath = path.join(__dirname, "..", "index.html");
let s = fs.readFileSync(indexPath, "utf8");

const replaceBlock = (start, end, content) => {
  const i = s.indexOf(start);
  const j = s.indexOf(end, i);
  if (i < 0 || j < 0) {
    console.warn("block not found:", start.slice(0, 40));
    return false;
  }
  s = s.slice(0, i) + content + s.slice(j);
  return true;
};

// --- HTML head / body ---
s = s.replace(
  /<title id="docTitle">[^<]*<\/title>/,
  '<title id="docTitle">화성상공회의소 사전 기업 분석</title>'
);
s = s.replace(
  /<!--[\s\S]*?\[?름 변\? script/,
  `<!--
    [이미지] characters/koriyo.png · assets/logos/cci-logo.png
    [정부 CSV] data/government-programs.sample.csv 참고 · 서버에서 로드
    [이름 변경] script 내 APP_BRAND.siteTitle / siteBadge
  -->`
);
s = s.replace(/\/\* \?딩 \?어\? \*\//, "/* 랜딩 히어로 */");
s = s.replace(
  /\/\* \?\? \?외\?장 \?정 \(\?문 진행\) \*\//,
  "/* 픽셀 해외시장 여정 (설문 진행) */"
);
s = s.replace(
  'alt="?성?공?의?? />',
  'alt="화성상공회의소" />'
);
s = s.replace(
  /<span class="brand-badge" id="brandBadge">[^<]*<\/span>/,
  '<span class="brand-badge" id="brandBadge">🦖 코리요와 함께하는 수출 준비 여정</span>'
);
s = s.replace(
  /<h1 id="brandTitle">[^<]*<\/h1>/,
  "<h1 id=\"brandTitle\">화성상공회의소 사전 기업 분석</h1>"
);
s = s.replace('aria-label="진행 ?계"', 'aria-label="진행 단계"');
s = s.replace('aria-label="코리???내"', 'aria-label="코리요 안내"');
s = s.replace(
  'id="koriyoEmoji" aria-hidden="true">?</span>',
  'id="koriyoEmoji" aria-hidden="true">🦖</span>'
);
s = s.replace(
  /<motion.div class="speech-bubble" id="koriyoSpeech">[^<]*<\/div>/,
  '<motion.div class="speech-bubble" id="koriyoSpeech">안녕하세요! 저는 코리요예요.</motion.div>'
);
s = s.replace(/<\/?motion\.div>/gi, (m) => (m.startsWith("</") ? "</motion.div>" : "<div>"));
s = s.replace(
  /<footer class="app-foot">[\s\S]*?<\/footer>/,
  `    <footer class="app-foot">
      Vercel 배포 시 /api 서버리스 분석 · UN Comtrade 연동 · 오류 시 mock 폴백.
    </footer>`
);

const mockGovernmentPrograms = `    const mockGovernmentPrograms = [
      {
        programName: "해외 디지털 마케팅 지원",
        agency: "OO진흥원",
        target: "중소기업",
        supportArea: "온라인 마케팅, 홍보·콘텐츠 제작",
        description: "글로벌 플랫폼 광고 및 랜딩페이지 구축 컨설팅을 지원합니다.",
        eligibility: "수출 실적 또는 수출 준비 중인 기업",
        applicationPeriod: "연중 수시",
        url: "https://example.com/program-a",
        keywords: "마케팅, 홍보, 디자인, 영상, 콘텐츠",
      },
      {
        programName: "해외 인증·규격 취득 지원",
        agency: "OO공단",
        target: "제조 중소기업",
        supportArea: "CE, FDA, ISO 등 인증·시험 비용",
        description: "목표국 규격에 맞는 시험·인증 비용을 일부 지원합니다.",
        eligibility: "해외 인증 취득 계획이 있는 기업",
        applicationPeriod: "분기별 공고",
        url: "https://example.com/program-b",
        keywords: "인증, 시험, 규격, CE, FDA, ISO, 특허, 지식재산",
      },
      {
        programName: "글로벌 바이어 매칭·전시 지원",
        agency: "OO센터",
        target: "수출기업",
        supportArea: "전시회, 상담회, 무역상담회, 해외영업",
        description: "해외 전시회 참가 및 바이어 1:1 상담 기회를 제공합니다.",
        eligibility: "수출 의지가 있는 기업",
        applicationPeriod: "행사별 상이",
        url: "https://example.com/program-c",
        keywords: "바이어, 전시회, 상담회, 무역상담회, 해외영업",
      },
      {
        programName: "수출 실무 역량 강화 교육",
        agency: "OO협회",
        target: "신규·초보 수출기업",
        supportArea: "통번역, 계약, 물류, 교육, 컨설팅",
        description: "수출 계약·물류 실무 교육과 1:1 컨설팅을 제공합니다.",
        eligibility: "수출 담당자가 없는 기업 우선",
        applicationPeriod: "월별 모집",
        url: "https://example.com/program-d",
        keywords: "통번역, 계약, 물류, 교육, 컨설팅",
      },
      {
        programName: "ESG·탄소 규제 대응 컨설팅",
        agency: "OO재단",
        target: "공급망 ESG 요구 대응 기업",
        supportArea: "ESG, 탄소, 환경규제, 공급망, 규제대응",
        description: "주요 수입국 환경·공급망 규제 대응 로드맵을 수립합니다.",
        eligibility: "해외 바이어 ESG 자료 요청 경험 기업",
        applicationPeriod: "상반기·하반기",
        url: "https://example.com/program-e",
        keywords: "ESG, 탄소, 환경규제, 공급망, 규제대응",
      },
      {
        programName: "해외 시장조사·진출전략 지원",
        agency: "OO원",
        target: "신규 진출 기업",
        supportArea: "시장조사, 해외시장, 타깃국가, 진출전략",
        description: "목표국 시장규모·경쟁사 조사 및 진출 전략 보고서를 지원합니다.",
        eligibility: "목표국 미정 또는 정보 부족 기업",
        applicationPeriod: "연 2회 공고",
        url: "https://example.com/program-f",
        keywords: "시장조사, 해외시장, 타깃국가, 진출전략",
      },
    ];`;

replaceBlock("    const mockGovernmentPrograms = [", "    const QUESTIONS = [", mockGovernmentPrograms + "\n\n");

const QUESTIONS = `    const QUESTIONS = [
      {
        id: "q1",
        section: "수출 실적·경험",
        text: "작년도 수출액 구간은 어떻게 되나요?",
        type: "single",
        options: ["수출 없음", "1천 달러 미만", "1만~10만 달러", "10만~100만 달러", "100만 달러 이상"],
      },
      {
        id: "q2",
        section: "수출 실적·경험",
        text: "현재 수출 경험은 어느 정도인가요?",
        type: "single",
        options: ["없음", "준비 중", "간접수출 경험", "직접수출 경험", "지속 수출 중"],
      },
      {
        id: "q3",
        section: "마케팅·인증 자료",
        text: "해외 바이어에게 제공할 영문 또는 현지어 카탈로그가 있나요?",
        type: "single",
        options: ["없음", "일부 있음", "충분함", "잘 모르겠음"],
      },
      {
        id: "q4",
        section: "마케팅·인증 자료",
        text: "해외 인증, 시험성적서, 특허 등 신뢰자료를 보유하고 있나요?",
        type: "single",
        options: ["없음", "준비 중", "일부 보유", "충분히 보유"],
      },
      {
        id: "q5",
        section: "바이어·인력",
        text: "해외 바이어 발굴 채널이 있나요?",
        type: "single",
        options: ["없음", "전시회 경험만 있음", "B2B 플랫폼 사용", "지속 거래처 있음"],
      },
      {
        id: "q6",
        section: "바이어·인력",
        text: "수출 담당 인력이나 현지화 대응 역량이 있나요?",
        type: "single",
        options: ["없음", "내부 가능", "담당자 있음", "담당팀 있음"],
      },
      {
        id: "q7",
        section: "규제·시장 정보",
        text: "목표국 관련 인증, 규제 정보를 확인한 적이 있나요?",
        type: "single",
        options: ["없음", "일부 확인", "전문가 검토 완료", "잘 모르겠음"],
      },
      {
        id: "q8",
        section: "규제·시장 정보",
        text: "해외 온라인 마케팅이나 글로벌 플랫폼을 이용하고 있나요?",
        type: "single",
        options: ["없음", "준비 중", "일부 이용", "적극 이용"],
      },
      {
        id: "q9",
        section: "역량·지원 희망",
        text: "수출 과정에서 가장 어려운 부분은 무엇인가요? (복수 선택 가능)",
        type: "multi",
        options: [
          "해외시장 정보",
          "바이어 발굴",
          "인증·규제",
          "현지화 자료",
          "온라인 마케팅",
          "계약·물류",
          "물류비",
          "결제",
          "ESG 대응",
        ],
      },
      {
        id: "q10",
        section: "역량·지원 희망",
        text: "정부지원 프로그램으로 가장 보완하고 싶은 영역은 무엇인가요? (복수 선택 가능)",
        type: "multi",
        options: [
          "시장조사",
          "인증취득",
          "홍보자료 제작",
          "바이어 매칭",
          "전시회 참가",
          "온라인 수출",
          "수출컨설팅",
          "지식재산",
          "물류·통관",
          "ESG",
        ],
      },
    ];`;

replaceBlock("    const QUESTIONS = [", "    /** CSV 컬럼 별칭", QUESTIONS + "\n\n    ");

const CSV_COLUMN_ALIASES = `    const CSV_COLUMN_ALIASES = {
      programId: ["program_id", "programid", "id"],
      programName: ["programname", "program_name", "name", "title", "프로그램명", "사업명"],
      programGroup: ["program_group", "programgroup", "group"],
      agency: ["operating_agency", "operatingagency", "agency", "org", "organization", "시행기관", "주관기관", "운영기관"],
      target: ["eligible_target", "eligibletarget", "target", "대상", "지원대상"],
      supportArea: ["main_support", "mainsupport", "supportarea", "support_area", "area", "지원분야", "분야"],
      mainSupport: ["main_support", "mainsupport"],
      description: ["description", "desc", "notes", "내용", "사업개요", "비고"],
      eligibility: ["eligibility", "eligible", "export_stage_criteria", "자격", "지원자격"],
      applicationPeriod: ["applicationperiod", "application_period", "period", "신청기간", "모집기간"],
      url: ["application_site", "applicationsite", "url", "link", "신청사이트", "신청링크"],
      keywords: ["matching_keywords", "matchingkeywords", "keywords", "keyword", "tags", "키워드"],
      suitableCompanyProfile: ["suitable_company_profile", "suitablecompanyprofile"],
      financialSupport: ["financial_support", "financialsupport"],
      subsidyRate: ["subsidy_rate", "subsidyrate"],
      contact: ["contact", "문의", "연락처"],
      officialSearchQuery: ["official_search_query", "officialsearchquery"],
      officialUrl: ["official_url", "officialurl"],
      onlineUpdateRequired: ["online_update_required", "onlineupdaterequired"],
      latestInfoSummary: ["latest_info_summary", "latestinfosummary"],
      lastCheckedAt: ["last_checked_at", "lastcheckedat"],
    };`;

replaceBlock("    const CSV_COLUMN_ALIASES = {", "    /** @type {AppState} */", CSV_COLUMN_ALIASES + "\n\n");

const calculateDiagnosis = `    function calculateDiagnosis(answers, companyAnalysis) {
      const score = (v, max) => Math.max(1, Math.min(5, Math.round((v / max) * 5)));

      const q1 = answers.q1;
      const q2 = answers.q2;
      const q3 = answers.q3;
      const q4 = answers.q4;
      const q5 = answers.q5;
      const q6 = answers.q6;
      const q7 = answers.q7;
      const q8 = answers.q8;
      const q9 = Array.isArray(answers.q9) ? answers.q9 : [];
      const q10 = Array.isArray(answers.q10) ? answers.q10 : [];

      let productDiff = 3;
      if (q2 === "지속 수출 중" || q2 === "직접수출 경험") productDiff += 1;
      if (q1 === "100만 달러 이상" || q1 === "10만~100만 달러") productDiff += 1;
      if (q1 === "수출 없음") productDiff -= 1;
      productDiff = score(productDiff + (companyAnalysis.productDescriptionRich ? 1 : 0), 5);

      let marketing = 3;
      const mMap = { 없음: 1, "일부 있음": 3, 충분함: 5, "잘 모르겠음": 2 };
      marketing = mMap[q3] || marketing;
      const oMap = { 없음: 1, "준비 중": 2, "일부 이용": 3, "적극 이용": 5 };
      marketing = score((marketing + (oMap[q8] || 3)) / 2, 5);

      let cert = 3;
      const cMap = { 없음: 1, "준비 중": 2, "일부 보유": 4, "충분히 보유": 5 };
      cert = cMap[q4] || cert;

      let buyer = 3;
      const bMap = { 없음: 1, "전시회 경험만 있음": 2, "B2B 플랫폼 사용": 4, "지속 거래처 있음": 5 };
      buyer = bMap[q5] || buyer;

      let ops = 3;
      const opsMap = { 없음: 1, "내부 가능": 3, "담당자 있음": 4, "담당팀 있음": 5 };
      ops = opsMap[q6] || ops;
      if (q2 === "없음") ops -= 1;

      let regEsg = 3;
      const rMap = { 없음: 1, "일부 확인": 3, "전문가 검토 완료": 5, "잘 모르겠음": 2 };
      regEsg = rMap[q7] || regEsg;
      if (q9.includes("ESG 대응")) regEsg -= 1;

      const dims = {
        productDifferentiation: Math.max(1, Math.min(5, productDiff)),
        globalMarketingAssets: Math.max(1, Math.min(5, marketing)),
        certificationTrust: Math.max(1, Math.min(5, cert)),
        buyerDiscovery: Math.max(1, Math.min(5, buyer)),
        exportOperations: Math.max(1, Math.min(5, ops)),
        regulationEsg: Math.max(1, Math.min(5, regEsg)),
      };

      if (q9.includes("해외시장 정보")) dims.productDifferentiation = Math.max(1, dims.productDifferentiation - 1);
      if (q9.includes("현지화 자료")) dims.globalMarketingAssets = Math.max(1, dims.globalMarketingAssets - 1);
      if (q9.includes("인증·규제")) dims.certificationTrust = Math.max(1, dims.certificationTrust - 1);
      if (q9.includes("바이어 발굴")) dims.buyerDiscovery = Math.max(1, dims.buyerDiscovery - 1);
      if (q9.includes("계약·물류") || q9.includes("물류비")) dims.exportOperations = Math.max(1, dims.exportOperations - 1);
      if (q9.includes("온라인 마케팅")) dims.globalMarketingAssets = Math.max(1, dims.globalMarketingAssets - 1);

      const labelKey = {
        productDifferentiation: "제품·차별화 역량",
        globalMarketingAssets: "해외마케팅 자료 역량",
        certificationTrust: "인증·신뢰자료 역량",
        buyerDiscovery: "바이어 발굴 역량",
        exportOperations: "수출실무 대응력",
        regulationEsg: "규제·ESG 대응력",
      };

      const reasons = {
        productDifferentiation: "수출 실적·경험 답변과 제품 설명 충실도를 종합했습니다.",
        globalMarketingAssets: "영문·현지어 카탈로그 보유와 온라인 마케팅 이용 답변을 반영했습니다.",
        certificationTrust: "해외 인증·시험·특허 등 신뢰자료 보유 답변을 반영했습니다.",
        buyerDiscovery: "바이어 발굴 채널 답변과 수출 어려움(바이어 선택 여부)을 반영했습니다.",
        exportOperations: "수출 담당·현지화 역량과 계약·물류 관련 어려움 답변을 반영했습니다.",
        regulationEsg: "목표국 규제 확인 여부와 ESG 관련 어려움 답변을 반영했습니다.",
      };

      /** @type {WeaknessItem[]} */
      const list = Object.keys(dims).map((k) => ({
        key: k,
        label: labelKey[k],
        score: dims[k],
        reason: reasons[k],
      }));

      list.sort((a, b) => a.score - b.score);
      const topWeak = list.slice(0, 3);

      return {
        scores: dims,
        scoreLabels: labelKey,
        topWeaknesses: topWeak,
        wishAreas: q10,
      };
    }`;

replaceBlock("    function calculateDiagnosis(answers, companyAnalysis) {", "    /** mockAnalyzeCompany 보조", calculateDiagnosis + "\n\n    ");

const matchGovernmentPrograms = `    function matchGovernmentPrograms(weaknesses, programDatabase) {
      const db = programDatabase.length ? programDatabase : mockGovernmentPrograms;
      const rules = [
        {
          keys: ["globalMarketingAssets"],
          tokens: ["카탈로그", "홍보", "디자인", "영상", "콘텐츠", "마케팅", "온라인", "광고", "랜딩"],
        },
        {
          keys: ["certificationTrust"],
          tokens: ["인증", "시험", "규격", "ce", "fda", "iso", "특허", "지식재산"],
        },
        {
          keys: ["buyerDiscovery"],
          tokens: ["바이어", "전시회", "상담회", "무역상담회", "해외영업", "매칭"],
        },
        {
          keys: ["exportOperations"],
          tokens: ["통번역", "계약", "물류", "교육", "컨설팅", "실무"],
        },
        {
          keys: ["regulationEsg"],
          tokens: ["esg", "탄소", "환경규제", "공급망", "규제대응"],
        },
        {
          keys: ["productDifferentiation"],
          tokens: ["시장조사", "해외시장", "타깃국가", "진출전략", "경쟁사"],
        },
      ];

      const weakKeys = new Set(weaknesses.map((w) => w.key));
      const scored = db.map((prog, index) => {
        const hay = [prog.supportArea, prog.description, prog.keywords]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        let points = 0;
        /** @type {string[]} */
        const matchedWeak = [];
        rules.forEach((rule) => {
          const hitWeak = rule.keys.some((k) => weakKeys.has(k));
          if (!hitWeak) return;
          const hitTok = rule.tokens.some((t) => hay.includes(t));
          if (hitTok) {
            points += 4;
            matchedWeak.push(rule.keys.find((k) => weakKeys.has(k)) || rule.keys[0]);
          }
        });
        if (prog.target) points += 0.5;
        return { prog, points, matchedWeak: Array.from(new Set(matchedWeak)), index };
      });

      scored.sort((a, b) => b.points - a.points || a.index - b.index);
      const top = scored.slice(0, 5);

      return top.map((item, rank) => {
        const prog = item.prog;
        const weakLabels = item.matchedWeak.map((k) => {
          const found = weaknesses.find((w) => w.key === k);
          return found ? found.label : k;
        });
        const primaryWeak = weakLabels[0] || weaknesses[0]?.label || "부족역량";
        return {
          priority: rank + 1,
          programName: prog.programName || "(이름 미상 프로그램)",
          agency: prog.agency || "-",
          matchedWeaknesses: weakLabels.length ? weakLabels : weaknesses.map((w) => w.label),
          reason: \`\${primaryWeak} 보완에 도움이 될 만한 키워드가 프로그램 설명·분야·키워드와 맞닿아 있습니다.\`,
          checklist: "지원자격·중복수혜·필수증빙(사업계획서, 수출실적) 등은 공고문에서 확인하세요.",
          applicationPeriod: prog.applicationPeriod || "공고별 확인",
          url: prog.url || "#",
          program: prog,
        };
      });
    }`;

replaceBlock("    function matchGovernmentPrograms(weaknesses, programDatabase) {", "    /**\n     * API matchedPrograms", matchGovernmentPrograms + "\n\n    /**\n     * API matchedPrograms");

// mockAnalyzeCompany
replaceBlock("    function mockAnalyzeCompany(companyData) {", "    /**\n     * MVP??무역", `    function mockAnalyzeCompany(companyData) {
      const industryGuess =
        companyData.mainProduct.length > 0
          ? \`\${companyData.mainProduct} 관련 제조·유통 복합(추정)\`
          : "제조·기술서비스 복합(추정)";
      return {
        companyName: companyData.name || "미입력 기업",
        mainProduct: companyData.mainProduct || "미입력 제품",
        estimatedIndustry: industryGuess,
        homepageFindings: companyData.homepageUrl
          ? \`홈페이지 URL(\${companyData.homepageUrl}) 기준으로 이후 서버에서 메타·메뉴·연락처·수출 페이지 존재 여부를 자동 요약할 예정입니다.\`
          : "홈페이지 URL이 없어 자동 분석 범위가 제한됩니다.",
        differentiationSummary: companyData.productDescription
          ? \`제품 설명 키워드를 바탕으로 차별 포인트를 요약할 예정입니다. (입력 요약 길이: \${companyData.productDescription.length}자)\`
          : "제품 설명이 짧아 차별점 요약 신뢰도가 낮을 수 있습니다.",
        materialLevel: companyData.brochureUrl ? "중간 (브로셔·자료 링크 존재)" : "낮음 (자료 링크 미제공)",
        globalMarketingAssetLevel: companyData.brochureUrl ? "중간 추정" : "낮음 추정",
      };
    }

    /**
     * MVP용 무역`);

// mockTradeAnalysis
replaceBlock("    function mockTradeAnalysis(hscode, targetCountry, errorMessage) {", "    /**\n     * OpenAI 분석", `    function mockTradeAnalysis(hscode, targetCountry, errorMessage) {
      const code = hscode || "미입력";
      const country = targetCountry || "글로벌";
      const errNote = errorMessage
        ? \` (\${errorMessage})\`
        : "";
      return {
        hsCode: code,
        comtradeLive: false,
        comtradeError: errorMessage || "UN Comtrade API를 사용하지 못했습니다.",
        globalImportTrend: \`서버 연결 또는 HS Code 확인이 필요합니다\${errNote}. npm run dev 로 로컬 서버를 실행하고 .env에 UN_COMTRADE_API_KEY를 설정한 뒤 다시 시도해 주세요.\`,
        topImporters: ["—"],
        growthMarkets: ["—"],
        opportunitiesForKoreanFirms: "실제 데이터 연동 후 기회 요인을 표시합니다.",
        regulatoryNotes: "목표국의 인증·라벨링 규정은 공식 규정을 확인하세요.",
        dataDisclaimer: "현재 예시(mock) 데이터입니다. UN Comtrade 업데이터가 아닙니다.",
        importSeries: [],
        globalImportSeries: [],
        globalSeriesLabel: "",
        targetCountryAnalysis: {
          input: targetCountry,
          matched: false,
          matchType: "unknown",
          label: "",
          reporterCode: "",
          reporterCodes: [],
          countries: [],
          totalImportValue: 0,
          recentImportValue: 0,
          growthRate: 0,
          summary: errorMessage
            ? \`분석 실패: \${errorMessage}\`
            : "로컬 서버 미실행 또는 API 오류로 UN Comtrade 집계를 불러오지 못했습니다.",
          importSeries: [],
          marketVerdict: "unknown",
          marketVerdictLabel: "분석 불가",
          marketFitReasons: ["HS Code·희망 진출국을 확인하고 서버를 다시 실행해 주세요."],
        },
      };
    }

    /**
     * OpenAI 분석`);

// mapOpenAiResponseToCompanyAnalysis partial fixes
s = s.replace(/const labels = \["", "매우 부\?, "부\?, "보통", "\?호", "충분"\];/, 'const labels = ["", "매우 부족", "부족", "보통", "양호", "충분"];');
s = s.replace('companyName: companyData.name || "미입??기업"', 'companyName: companyData.name || "미입력 기업"');
s = s.replace('mainProduct: companyData.mainProduct || "미입???품"', 'mainProduct: companyData.mainProduct || "미입력 제품"');
s = s.replace('estimatedIndustry: industry || "미분?,', 'estimatedIndustry: industry || "미분류",');
s = s.replace(
  /homepageFindings:\s*\n\s*\[productSummary, ready, notes\]\.filter\(Boolean\)\.join\(" "\) \|\| "[^"]*",/,
  'homepageFindings:\n          [productSummary, ready, notes].filter(Boolean).join(" ") || "입력 정보가 부족합니다.",'
);
s = s.replace(
  /materialLevel: miss \? `보완 권고 \?료: \$\{miss\}` : cert \? `[^`]+` : "[^"]*"/,
  'materialLevel: miss ? `보완 권고 자료: ${miss}` : cert ? `신뢰·인증 신호: ${cert}` : "자료 수준 검토 필요"'
);
s = s.replace(
  /globalMarketingAssetLevel: `[^`]+`/,
  'globalMarketingAssetLevel: `해외 마케팅 자료 수준: ${level}/5 (${labels[level] || "보통"})`'
);

s = s.replace('hscode || "미입??', 'hscode || "미입력"');
s = s.replace('marketVerdictLabel: String(tca.marketVerdictLabel ?? "?단 불?")', 'marketVerdictLabel: String(tca.marketVerdictLabel ?? "판단 불가")');
s = s.replace(
  /topImporters: top\.length \? top : \[`\$\{targetCountry \|\| "글로벌"\} 기\? \?세 조회 \?요`\]/,
  'topImporters: top.length ? top : [`${targetCountry || "글로벌"} 기준 상세 조회 필요`]'
);
s = s.replace(
  /growthMarkets: pot\.length \? pot : \["\?장조사\?\?보\? \?정\?세\?\?"\]/,
  'growthMarkets: pot.length ? pot : ["시장조사로 후보국을 선정하세요."]'
);
s = s.replace(
  /opportunitiesForKoreanFirms: opp \|\| "[^"]*"/,
  'opportunitiesForKoreanFirms: opp || "기회 요인은 목표국 규제·유통 구조와 함께 검증이 필요합니다."'
);
s = s.replace(
  /regulatoryNotes: risks \|\| "[^"]*"/,
  'regulatoryNotes: risks || "규제·인증 이슈는 공식 규정과 대사관 자료를 병행 확인하세요."'
);

s = s.replace('throw new Error("?recommendations")', 'throw new Error("빈 recommendations")');
s = s.replace('console.warn("[analyze-company mock ?백]", e)', 'console.warn("[analyze-company mock 폴백]", e)');
s = s.replace('console.warn("[comtrade mock ?백]", msg)', 'console.warn("[comtrade mock 폴백]", msg)');
s = s.replace('console.warn("[match-programs mock ?백]", e)', 'console.warn("[match-programs mock 폴백]", e)');
s = s.replace(
  'return mockTradeAnalysis(hscode, targetCountry, "HS Code???자 4?리 ?상???요?니??")',
  'return mockTradeAnalysis(hscode, targetCountry, "HS Code는 숫자 4자리 이상이 필요합니다.")'
);
s = s.replace(
  /materialNote \? `\[\\?로\?\?\?료 \?약\]\\n\$\{materialNote\}` : ""/,
  'materialNote ? `[업로드 자료 요약]\\n${materialNote}` : ""'
);

// renderMatchedProgramsDetailHtml
replaceBlock("    function renderMatchedProgramsDetailHtml(matched) {", "    /**\n     * 보고??문단", `    function renderMatchedProgramsDetailHtml(matched) {
      if (!Array.isArray(matched) || !matched.length) return "";
      const cards = matched
        .map((mp) => {
          const name = escapeHtml(String(mp.programName || "(이름 미상)"));
          const fit = escapeHtml(String(mp.fitLevel || ""));
          const score = Number(mp.fitScore) || 0;
          const report = escapeHtml(String(mp.reportText || ""));
          const online =
            mp.onlineLatestInfo && typeof mp.onlineLatestInfo === "object"
              ? /** @type {Record<string, unknown>} */ (mp.onlineLatestInfo)
              : {};
          const summary = escapeHtml(String(online.summary || "확인 필요"));
          const period = escapeHtml(String(online.applicationPeriod || "확인 필요"));
          const applyUrl = escapeAttr(String(online.applicationUrl || ""));
          const support = escapeHtml(String(online.supportDetails || "확인 필요"));
          const checked = escapeHtml(String(online.lastCheckedAt || ""));
          const risks = Array.isArray(mp.risksOrCheckpoints)
            ? mp.risksOrCheckpoints.map((r) => escapeHtml(String(r))).join("; ")
            : "";
          return \`
            <article class="program-card program-card-enriched">
              <motion.div class="prio">\${fit} · 적합도 \${score}</div>
              <strong>\${name}</strong>
              <p style="margin:0.5rem 0 0;font-size:0.9rem;">\${report}</p>
              <div class="muted" style="margin-top:0.45rem;">
                <div><strong>온라인 요약</strong> \${summary}</div>
                <div style="margin-top:0.25rem;"><strong>신청기간</strong> \${period}</div>
                <div style="margin-top:0.25rem;"><strong>지원내용</strong> \${support}</div>
                \${
                  applyUrl && applyUrl !== "확인 필요"
                    ? \`<div style="margin-top:0.25rem;"><a href="\${applyUrl}" target="_blank" rel="noopener noreferrer">공식 신청·안내 링크</a></div>\`
                    : ""
                }
                \${checked ? \`<div style="margin-top:0.25rem;"><strong>최종 확인</strong> \${checked}</motion.div>\` : ""}
                \${risks ? \`<div style="margin-top:0.25rem;"><strong>확인·리스크</strong> \${risks}</div>\` : ""}
              </div>
            </article>
          \`;
        })
        .join("");
      return \`
        <div class="results-section" style="margin-top:1rem;">
          <h4 style="margin:0 0 0.5rem;font-size:1rem;">🔎 공식 데이터 기반 최신 정보 (상위 추천)</h4>
          <p class="muted" style="margin:0 0 0.75rem;font-size:0.85rem;">CSV 기본 DB와 공식 URL·OpenAI 구조화를 통한 참고입니다. 최종은 반드시 공고문으로 확인하세요.</p>
          \${cards}
        </div>
      \`;
    }

    /**
     * 보고서 문단`);

s = s.replace(/<motion\.motion.div class="prio">/g, '<div class="prio">');
s = s.replace(/\$\{checked\}<\/motion\.motion.div>/g, "${checked}</motion.div>");
s = s.replace(/<\/motion\.motion.div>/g, "</motion.div>");

// generateReportDraft
replaceBlock("    function generateReportDraft(companyData, companyAnalysis, tradeAnalysis, diagnosis, recommendations) {", "    function applyBrand() {", `    function generateReportDraft(companyData, companyAnalysis, tradeAnalysis, diagnosis, recommendations) {
      const weakText = diagnosis.topWeaknesses.map((w) => \`\${w.label}(\${w.score}/5)\`).join(", ");
      const progNames = recommendations.map((r) => r.programName).join(", ");
      const matched = appState.matchedPrograms;
      const enrichedParagraph =
        Array.isArray(matched) && matched.length
          ? " " +
            matched
              .map((mp) => String(mp.reportText || "").trim())
              .filter(Boolean)
              .join(" ")
          : "";
      return (
        \`본 기업(\${companyAnalysis.companyName})은 주력 제품(\${companyAnalysis.mainProduct})을 중심으로 수출 준비도를 진단한 결과, \` +
        \`우선 보완이 필요한 영역으로 \${weakText}이(가) 도출되었습니다. \` +
        \`홈페이지·제품 자료 기반 자동 분석 관점에서는 \${companyAnalysis.homepageFindings} \` +
        \`HS Code(\${tradeAnalysis.hsCode}) 기준 글로벌 수입시장 분석(예시)에 따르면 \${tradeAnalysis.globalImportTrend} \` +
        \`단기적으로는 해외 바이어 대응 자료·인증·규제 대응 중심으로 실행계획을 세우고, \` +
        \`중장기적으로는 바이어 발굴 채널 다변화 및 수출 규제 모니터링 체계를 갖추는 것이 바람직합니다. \` +
        \`이를 뒷받침하기 위해 정부지원 프로그램 측면에서는 \${progNames || "관련 공고"} 등을 우선 검토하는 것이 적절합니다.\` +
        enrichedParagraph +
        \` (본 문단은 MVP 자동 생성 초안이며, 실제 컨설팅 시 검증·수정이 필요합니다.)\`
      );
    }

    function applyBrand() {`);

// renderPixelJourney
replaceBlock('    function renderPixelJourney(percent) {', '    function setKoriyoMessage(stepKey) {', `    function renderPixelJourney(percent) {
      const pct = Math.min(100, Math.max(0, Number(percent) || 0));
      const travelerLeft = 8 + (pct / 100) * 62;
      return \`
        <div class="pixel-journey" aria-label="해외시장까지 \${Math.round(pct)}% 진행">
          <div class="pixel-journey-sky">
            <span class="pixel-cloud c1"></span>
            <span class="pixel-cloud c2"></span>
            <span class="pixel-cloud c3"></span>
          </div>
          <div class="pixel-ground">
            <motion.div class="pixel-path"></div>
            <div class="pixel-goal" aria-hidden="true">
              <div class="pixel-goal-flag"></div>
              <div class="pixel-goal-globe"></div>
              <div class="pixel-goal-label">해외시장<br />GOAL</div>
            </div>
            <div class="pixel-traveler" id="pixelTraveler" style="left:\${travelerLeft}%">
              <img src="\${APP_BRAND.koriyoImage}" alt="" width="32" height="32" onerror="this.parentElement.classList.add('is-fallback')" />
              <span class="pixel-traveler-sprite" aria-hidden="true">🦖</span>
            </div>
          </div>
          <div class="pixel-journey-caption">
            <span>출발: 국내 준비</span>
            <strong>\${Math.round(pct)}% · 해외시장까지</strong>
          </div>
        </div>
      \`;
    }

    function setKoriyoMessage(stepKey) {`);

s = s.replace(/<motion\.div class="pixel-path"><\/div>/g, '<div class="pixel-path"></div>');

// progress arrow
s = s.replace('`<span class="progress-arrow">??/span>`', '`<span class="progress-arrow">→</span>`');

// renderMaterialsStep
replaceBlock("    function renderMaterialsStep() {", "    function renderQuestionStep() {", `    function renderMaterialsStep() {
      const progCount = appState.programDatabase.length || mockGovernmentPrograms.length;
      const csvLabel =
        appState.programsCsvSource === "mock"
          ? \`내장 예시 \${progCount}건\`
          : \`고정 CSV \${progCount}건\`;
      const mat = appState.materials.files || [];
      const matLabel = mat.length ? mat.map((f) => f.name).join(", ") : "선택된 파일 없음 (선택 사항)";
      return \`
        <section class="step active card">
          <h2>브로셔 · 회사 자료 업로드</h2>
          <p class="lead">
            PDF·이미지·PPT·TXT 등 <strong>회사 소개·제품 브로셔</strong>를 올려주세요.
            정부지원사업 목록은 <code>data/government-programs.csv</code> 에서 자동 로드됩니다 (\${escapeHtml(csvLabel)}).
          </p>
                    <div class="upload-zone">
            <div><strong>브로셔 / 회사 자료 (복수 선택 가능)</strong></div>
            <input type="file" multiple accept="\${MATERIAL_ACCEPT}" data-action="materials-file" />
            <div class="pill-info" id="materialsStatusPill">📎 \${escapeHtml(matLabel)}</div>
          </div>
          <p class="muted" style="margin-top:0.75rem;">
            TXT는 본문을 분석에 반영합니다. PDF·이미지는 파일명만 저장되며 URL·제품 설명과 함께 활용됩니다.
          </p>
          <div class="btn-row">
            <button type="button" class="btn btn-ghost" data-action="back-company">이전</button>
            <button type="button" class="btn btn-primary" data-action="next-questions">다음</button>
          </div>
        </section>
      \`;
    }

    function renderQuestionStep() {`);

// renderLoading
replaceBlock("    function renderLoading() {", "    /** 결과 ?면", `    function renderLoading() {
      return \`
        <section class="step active card">
          <h2>코리요가 분석 중이에요…</h2>
          <p class="lead">Vercel에서는 서버 API로 분석하고, 실패 시 자동으로 예시(mock) 데이터로 이어져요.</p>
          <ul class="loading-list" id="loadingList">
            <li data-load="0" class="active">기업 홈페이지와 제품 정보를 살펴보고 있어요</li>
            <li data-load="1">HS Code 기반 수출입 동향을 확인하고 있어요</li>
            <li data-load="2">수출 준비 과정에서 부족한 부분을 찾고 있어요</li>
            <li data-load="3">등록된 정부지원사업과 보완 필요영역을 매칭하고 있어요</li>
            <li data-load="4">컨설팅 보고서 초안을 정리하고 있어요</li>
          </ul>
        </section>
      \`;
    }

    /** 결과 화면`);

// buildResultsHtml key fixes via targeted replace
const buildFixes = [
  ["결과 ?이?? ?습?다", "결과 데이터가 없습니다"],
  ["처음부???시 진행?주?요", "처음부터 다시 진행해 주세요"],
  ["처음?로", "처음으로"],
  ["?선?위", "우선순위"],
  ["?행/주?기?", "시행/주관기관"],
  ["보완 가??부족역??/span>", "보완 가능 부족역량</span>"],
  ["?청 ???인?항:", "신청 전 확인사항:"],
  ["?청기간:", "신청기간:"],
  ["?로그램 링크 ?기", "프로그램 링크 열기"],
  ["보고??초안", "보고서 초안"],
  ["?출바우??비??추천???니??", "수출바우처 추천이 아닙니다."],
  ["<strong>부족역??/strong>", "<strong>부족역량</strong>"],
  ["? A. 기업 ?동분석 ?약", "📋 A. 기업 자동분석 요약"],
  ["<strong>기업?/strong>", "<strong>기업명</strong>"],
  ["<strong>주력 ?품</strong>", "<strong>주력 제품</strong>"],
  ["<strong>추정 ?업?/strong>", "<strong>추정 업종</strong>"],
  ["<strong>?페?? 기반 ?인?항</strong>", "<strong>홈페이지 기반 확인사항</strong>"],
  ["<strong>?품 차별???약</strong>", "<strong>제품 차별점 요약</strong>"],
  ["<strong>보유?료 ??</strong>", "<strong>보유자료 수준</strong>"],
  ["<strong>?외마????료 ??</strong>", "<strong>해외마케팅 자료 수준</strong>"],
  ["?장 가?성???? ?재?장 TOP 3", "성장 가능성이 높은 잠재시장 TOP 3"],
  ["?력:", "입력:"],
  ["?공", "성공"],
  ["?패", "실패"],
  ["?형:", "유형:"],
  ["권역·?국 개별", "권역·다국 개별"],
  ["?장?", "성장률"],
  ["? C. 부족역??진단", "📊 C. 부족역량 진단"],
  ["부족역??TOP 3", "부족역량 TOP 3"],
  ["??D. 부족역??보완???해 검?할 ??지???로그램", "🏛️ D. 부족역량 보완을 위해 검토할 정부지원 프로그램"],
  ["??E. ?행 로드?/h3>", "🗺️ E. 실행 로드맵</h3>"],
  ["???료 보완 (카탈로그·?증 로드맵·회???개 ?문 ?리)", "→ 자료 보완 (카탈로그·인증 로드맵·회사소개 영문 정리)"],
  ["???장조사??증 검??(목표?규제·경쟁???캔)", "→ 시장조사 및 인증 검토 (목표국 규제·경쟁사 스캔)"],
  ["??바이??발굴??시?·상?회 참여 ?나리오 ?행", "→ 바이어 발굴 및 전시회·상담회 참여 시나리오 실행"],
  ["??목표?? 진출 ?행 (?일???주·?? ?트??계약)", "→ 목표국 진출 실행 (파일럿 수주·소량 테스트 계약)"],
  ["? F. 보고??문장 초안", "📄 F. 보고서 문장 초안"],
  ["<strong>보안·?동 주의</strong>", "<strong>보안·운영 주의</strong>"],
  ["OpenAI API Key? UN Comtrade API Key???? ?론?엔?에 직접 ?? 마세??", "OpenAI API Key와 UN Comtrade API Key는 절대 프론트엔드에 직접 넣지 마세요."],
  ["?제 배포 ??Vercel Serverless Function ?는 별도 백엔??API?서 ?출?고, ?는 ?버 ?경변?로?관리하?요.", "실제 배포 시 Vercel Serverless Function 또는 별도 백엔드 API에서 호출하고, 키는 서버 환경변수로만 관리하세요."],
  ["?로 진단?기", "새로 진단하기"],
  ["?택지?골라주세??", "선택지를 골라주세요."],
  ["??가지 ?상 ?택?주?요.", "한 가지 이상 선택해 주세요."],
  ["?문 UI 모듈??불러?? 못했?니?? ?이지??로고침??주세??", "설문 UI 모듈을 불러오지 못했습니다. 페이지를 새로고침해 주세요."],
  ["console.warn(\"localStorage ????패\"", 'console.warn("localStorage 저장 실패"'],
  ["console.warn(\"localStorage 불러?기 ?패\"", 'console.warn("localStorage 불러오기 실패"'],
  ["console.warn(\"[??지??CSV 고정 로드 ?패, mock ?용]\"", 'console.warn("[정부지원 CSV 고정 로드 실패, mock 사용]"'],
  ["? ${files.length}??료", "📎 ${files.length}개 자료"],
  ["?택???일 ?음", "선택된 파일 없음"],
  ['siteTitle: "?성?공?의???전 기업 분석"', 'siteTitle: "화성상공회의소 사전 기업 분석"'],
  ['siteBadge: "? 코리?? ?께?는 ?출 준??정"', 'siteBadge: "🦖 코리요와 함께하는 수출 준비 여정"'],
];

for (const [from, to] of buildFixes) {
  s = s.split(from).join(to);
}

// JSDoc comments cleanup
s = s.replace(/\*\* \?\?\?태/g, "/** 앱 상태");
s = s.replace(/직렬\?용 \?순/g, "직렬화용 단순");
s = s.replace(/\?비\?\?\?름·로고/g, "서비스 이름·로고");
s = s.replace(/\?기\?\?정\?면 \?면 \?체\?\?반영\?니\?\?/g, "여기서 설정하면 화면 전체에 반영됩니다.");
s = s.replace(/\?단 진행\?\?\?릭 \?\?\?동/g, "상단 진행바 클릭 시 이동");
s = s.replace(/\?\?지\?\?\?로그램 CSV가 \?을 \?\?\?용\?는 \?시 DB/g, "이미지·프로그램 CSV가 없을 때 사용하는 예시 DB");
s = s.replace(/CSV 컬럼 별칭 \?\?\?\?\? \?\?\?\(government-programs\.csv\)/g, "CSV 컬럼 별칭 — 헤더 매핑 (government-programs.csv)");
s = s.replace(/\?문 \?\?\?\? \(CompletionCard/g, "설문 응답 수 (CompletionCard");
s = s.replace(/\?더 \?을 \?\?\? \?에 매핑/g, "헤더 행을 키에 매핑");
s = s.replace(/2차원 배열\?\?GovernmentProgram/g, "2차원 배열→GovernmentProgram");
s = s.replace(/MVP\?\?기업 분석 mock/g, "MVP용 기업 분석 mock");
s = s.replace(/mockAnalyzeCompany 보조: \?명 길이 \?래\?\?\(calculateDiagnosis\?\?서 \?용\)/g, "mockAnalyzeCompany 보조: 설명 길이 플래그(calculateDiagnosis에서 사용)");
s = s.replace(/부족역\?과 \?로그램 \?스\?\?매칭 \?수\?\?/g, "부족역량과 프로그램 텍스트 매칭 함수");
s = s.replace(/\?문 \?\?\? \+ 기업 분석 기반 6\?\?\?역 \?수/g, "설문 응답 + 기업 분석 기반 6개 영역 점수");

// chart block if missing
const chartBlock = `<p class="chart-label" id="comtradeChartLabel"></p>
              <div class="chart-wrap"><canvas id="comtradeTrendChart"></canvas></div>
              <motion.div id="comtradeChartEmpty" class="chart-empty" hidden>연도별 수입 데이터가 없습니다. HS Code(6자리)와 희망 진출국을 확인하고 npm run dev로 서버를 실행해 주세요.</div>`;
if (!s.includes("comtradeChartLabel")) {
  s = s.replace(
    '<motion.div class="chart-wrap"><canvas id="comtradeTrendChart"></canvas></div>',
    chartBlock
  );
}
s = s.replace(/<motion\.div id="comtradeChartEmpty"/g, '<div id="comtradeChartEmpty"');
s = s.replace(/<\/motion\.motion.div>/g, "</div>");

fs.writeFileSync(indexPath, s, "utf8");

// syntax check
const { execSync } = require("child_process");
try {
  const script = s.match(/<script>[\s\S]*<\/script>/);
  if (script) {
    const js = script[0].replace(/^<script>\s*/, "").replace(/\s*<\/script>$/, "");
    fs.writeFileSync(path.join(__dirname, "..", ".tmp-index-script.js"), js, "utf8");
    execSync("node --check .tmp-index-script.js", { cwd: path.join(__dirname, ".."), stdio: "pipe" });
    fs.unlinkSync(path.join(__dirname, "..", ".tmp-index-script.js"));
    console.log("syntax OK");
  }
} catch (e) {
  console.error("syntax FAIL:", e.stderr?.toString() || e.message);
  process.exit(1);
}

const bad = (s.match(/\?/g) || []).length;
console.log("repair done, remaining ?:", bad, "has 화성:", s.includes("화성상공회의소"));

const fs = require("fs");
const path = require("path");
const p = path.join(__dirname, "..", "index.html");
let s = fs.readFileSync(p, "utf8");

const commentFixes = [
  [/\/\*\* \?[^\n]+\*\//g, ""],
  ["     * ???태 (localStorage 직렬?용 ?순 객체)", "     * 앱 상태 (localStorage 직렬화용 단순 객체)"],
  ["/** ?비???름·로고 경로 ???기??정?면 ?면 ?체??반영?니??*/", "/** 서비스 이름·로고 경로 — 여기서 설정하면 화면 전체에 반영됩니다. */"],
  ["/** ?단 진행??릭 ???동 (index: PROGRESS_META ?서) */", "/** 상단 진행바 클릭 시 이동 (index: PROGRESS_META 순서) */"],
  ["/** ??지???로그램 CSV가 ?을 ???용?는 ?시 DB */", "/** 이미지·프로그램 CSV가 없을 때 사용하는 예시 DB */"],
  ["/** CSV 컬럼 별칭 ??? ? ??(government-programs.csv) */", "/** CSV 컬럼 별칭 — 헤더 매핑 (government-programs.csv) */"],
  ["/** ?문 ?? ??(CompletionCard ?약?? */", "/** 설문 응답 수 (CompletionCard 요약용) */"],
  ['console.warn("localStorage ????패"', 'console.warn("localStorage 저장 실패"'],
  ["     * RFC-style 간이 CSV ?서 (?옴???드·?표 ?함 ?처리)", "     * RFC-style 간이 CSV 파서 (쉼표·필드·따옴표 포함 셀 처리)"],
  ["     * ?더 ?을 ?? ?에 매핑", "     * 헤더 행을 키에 매핑"],
  ["     * 2차원 배열→GovernmentProgram 객체 배열?변??", "     * 2차원 배열→GovernmentProgram 객체 배열로 변환"],
  ["     * MVP??무역 ?향 mock", "     * MVP용 무역 동향 mock"],
  ["     * OpenAI 분석 API(JSON) ???면??CompanyAnalysis ?태?변??", "     * OpenAI 분석 API(JSON) → 화면용 CompanyAnalysis 형태로 변환"],
  ["     * UN Comtrade API ?답 ??기존 TradeAnalysis ?드??맞춤", "     * UN Comtrade API 응답 → 기존 TradeAnalysis 필드에 맞춤"],
  ["     * ?버 /api/match-programs ?출, ?패 ???라?언??규칙 매칭", "     * Vercel /api/match-programs 호출, 실패 시 클라이언트 규칙 매칭"],
  ["     * ?문 ?? + 기업 분석 기반 6??역 ?수", "     * 설문 응답 + 기업 분석 기반 6개 영역 점수"],
  ["    /* ?딩 ?어? */", "    /* 랜딩 히어로 */"],
  ["    /* ?? ?외?장 ?정 (?문 진행) */", "    /* 픽셀 해외시장 여정 (설문 진행) */"],
  ["     * ?문 진행?0~100)???라 코리?? ?외?장 GOAL??가까워지??? ?정 UI", "     * 설문 진행률(0~100)에 따라 코리요·해외시장 GOAL에 가까워지는 픽셀 여정 UI"],
  ["     * ?단 진행 ?계 UI", "     * 상단 진행 단계 UI"],
  ["     * 메인 ?텝 ?더??우??", "     * 메인 스텝 렌더·라우팅"],
  ["     * 결과 ?면 HTML ?성 (renderResults?서???사?? */", "     * 결과 화면 HTML 생성 (renderResults에서도 재사용) */"],
  ["     * 결과 ?면 마크?을 반환?거?? ?요 ??DOM???시 그릴 ???출", "     * 결과 화면 마크업을 반환하거나, 필요 시 DOM에 다시 그릴 때 호출"],
  ["     * 고정 경로 ??지?사??CSV 로드 (?? API·검???음)", "     * 고정 경로 정부지원사업 CSV 로드 (별도 API·검증 없음)"],
  ['console.warn("[??지??CSV 고정 로드 ?패, mock ?용]"', 'console.warn("[정부지원 CSV 고정 로드 실패, mock 사용]"'],
];

for (const [a, b] of commentFixes) {
  if (a instanceof RegExp) s = s.replace(a, b);
  else s = s.split(a).join(b);
}

// strip lines that are only broken comment remnants
s = s.replace(/^\s*\/\*\* \?[^*]*\*\/\s*$/gm, "");

fs.writeFileSync(p, s, "utf8");
console.log("comments fixed");

/**
 * index.html UTF-8 복구 시도 + 필수 한글 상수 패치
 */
const fs = require("fs");
const path = require("path");

const indexPath = path.join(__dirname, "..", "index.html");
let s = fs.readFileSync(indexPath, "utf8");

// CP949/UTF-8 이중 깨짐 복구 시도
const attempt = Buffer.from(s, "latin1").toString("utf8");
if (attempt.includes("화성상공회의소")) {
  s = attempt;
  console.log("latin1 복구 성공");
} else {
  console.log("latin1 복구 실패 — 상수만 패치합니다");
}

const patches = [
  ['<title id="docTitle">?성?공?의???전 기업 분석</title>', '<title id="docTitle">화성상공회의소 사전 기업 분석</title>'],
  ['siteTitle: "?성?공?의???전 기업 분석"', 'siteTitle: "화성상공회의소 사전 기업 분석"'],
  ['siteBadge: "? 코리?? ?께?는 ?출 준??정"', 'siteBadge: "🦖 코리요와 함께하는 수출 준비 여정"'],
  ['alt="?성?공?의?? />', 'alt="화성상공회의소" />'],
  ['alt="코리?? />', 'alt="코리요" />'],
  ['alt="코리?? width="88"', 'alt="코리요" width="88"'],
  ['id="koriyoEmoji" aria-hidden="true">?</span>', 'id="koriyoEmoji" aria-hidden="true">🦖</span>'],
  ['</motion.div>', '</motion.div>'],
];

// motion.div 잔여 제거
s = s.replace(/<\/?motion\.motion.div>/g, (m) => (m.startsWith("</") ? "</div>" : "<div"));

const replacements = {
  'siteTitle: "?성?공?의???전 기업 분석"': 'siteTitle: "화성상공회의소 사전 기업 분석"',
  'siteBadge: "? 코리?? ?께?는 ?출 준??정"': 'siteBadge: "🦖 코리요와 함께하는 수출 준비 여정"',
};

for (const [from, to] of Object.entries(replacements)) {
  if (s.includes(from)) s = s.split(from).join(to);
}

// 핵심 블록 전체 교체
const brandBlock = `    const APP_BRAND = {
      siteTitle: "화성상공회의소 사전 기업 분석",
      siteBadge: "🦖 코리요와 함께하는 수출 준비 여정",
      koriyoImage: "/characters/koriyo.png",
      cciLogo: "/assets/hscci.png",
      programsCsvPath: "/data/government-programs.csv",
    };`;

s = s.replace(/const APP_BRAND = \{[\s\S]*?programsCsvPath:[^}]+\};/, brandBlock);

const comtradeDisclaimer =
  'const COMTRADE_UI_DISCLAIMER =\n      "본 분석은 UN Comtrade의 HS Code 기준 수입 통계만을 사용합니다. 실제 시장성·수요·경쟁·규제·유통과 다를 수 있으므로 현지 조사와 함께 해석하세요.";';
s = s.replace(/const COMTRADE_UI_DISCLAIMER =[\s\S]*?;/, comtradeDisclaimer);

const progressMeta = `const PROGRESS_META = [
      { id: "info", emoji: "🏠", label: "기업정보" },
      { id: "product", emoji: "📦", label: "제품자료" },
      { id: "trade", emoji: "🌏", label: "무역동향" },
      { id: "gap", emoji: "🧭", label: "부족역량" },
      { id: "gov", emoji: "🏛️", label: "정부지원" },
      { id: "report", emoji: "📄", label: "보고서" },
    ];`;
s = s.replace(/const PROGRESS_META = \[[\s\S]*?\];/, progressMeta);

const koriyoMsg = `const KORIYO_MESSAGES = {
      landing: "안녕하세요! 저는 코리요예요. 우리 회사의 수출 준비 여정을 같이 점검해볼게요.",
      company: "입력하신 내용은 서버의 OpenAI 연동(/api/analyze-company)으로 요약돼요. 실패하면 예시 분석으로 보여드려요.",
      materials: "브로셔·회사 소개 자료를 올려주세요. 정부지원사업 목록은 서버에 등록된 CSV를 자동으로 사용해요.",
      questions: "딱딱한 설문이 아니라, 수출 준비 지도를 그리는 느낌으로 천천히 답해주세요.",
      loading: "잠깐만요… 데이터를 모아서 진단 카드를 만들고 있어요!",
      results: "진단 결과가 나왔어요. 보완이 필요한 영역부터 차근차근 살펴볼까요?",
    };`;
s = s.replace(/const KORIYO_MESSAGES = \{[\s\S]*?\};/, koriyoMsg);

fs.writeFileSync(indexPath, s, "utf8");
console.log("repair done, has 화성:", s.includes("화성상공회의소"));

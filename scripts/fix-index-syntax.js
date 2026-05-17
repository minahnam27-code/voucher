/**
 * index.html 잔여 문법·한글 수정
 */
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const p = path.join(__dirname, "..", "index.html");
let s = fs.readFileSync(p, "utf8");

s = s.replace(/const labels = \["",[^\n]+\n/, 'const labels = ["", "매우 부족", "부족", "보통", "양호", "충분"];\n');
s = s.replace(/estimatedIndustry: industry \|\| "[\s\S]*?",/, 'estimatedIndustry: industry || "미분류",');
s = s.replace(/mainProduct: companyData\.mainProduct \|\| "[\s\S]*?",/, 'mainProduct: companyData.mainProduct || "미입력 제품",');
s = s.replace(
  /topImporters: top\.length \? top : \[[^\]]+\]/,
  'topImporters: top.length ? top : [`${targetCountry || "글로벌"} 기준 상세 조회 필요`]'
);
s = s.replace(
  /growthMarkets: pot\.length \? pot : \[[^\]]+\]/,
  'growthMarkets: pot.length ? pot : ["시장조사로 후보국을 선정하세요."]'
);
s = s.replace(
  /marketVerdictLabel: String\(tca\.marketVerdictLabel \?\? "[^"]*"\)/,
  'marketVerdictLabel: String(tca.marketVerdictLabel ?? "판단 불가")'
);
s = s.replace(/function applyBrand\(\) \{\s*function applyBrand\(\) \{/, "function applyBrand() {");
s = s.replace(
  /<img class="logo-cci" id="cciLogo"[^>]+>/,
  '<img class="logo-cci" id="cciLogo" src="/assets/hscci.png" alt="화성상공회의소" />'
);
s = s.replace(/aria-label="진행[^"]*"/, 'aria-label="진행 단계"');
s = s.replace(/aria-label="코리[^"]*"/, 'aria-label="코리요 안내"');
s = s.replace(/id="koriyoEmoji"[^>]+>[^<]+<\/span>/, 'id="koriyoEmoji" aria-hidden="true">🦖</span>');
s = s.replace(
  /<div class="speech-bubble" id="koriyoSpeech">[^<]*<\/div>/,
  '<motion.div class="speech-bubble" id="koriyoSpeech">안녕하세요! 저는 코리요예요.</div>'
);
s = s.replace(/<div class="speech-bubble" id="koriyoSpeech">안녕하세요! 저는 코리요예요\.<\/div>/, '<div class="speech-bubble" id="koriyoSpeech">안녕하세요! 저는 코리요예요.</div>');
s = s.replace(/<motion\.div class="prio">/g, '<div class="prio">');
s = s.replace(/\$\{checked\}<\/motion\.motion.div>/g, "${checked}</div>");
s = s.replace(/\$\{checked\}<\/motion\.motion.div>/g, "${checked}</div>");
s = s.replace(/\$\{checked\}<\/motion\.div>/g, "${checked}</motion.div>");
s = s.replace(/\$\{checked\}<\/div>/g, "${checked}</div>");

s = s.replace(
  /\* OpenAI 분석    \/\*\n     \* OpenAI 분석 API\(JSON\)[\s\S]*?\* @returns \{CompanyAnalysis\}\n     \*\//,
  " * OpenAI 분석 API(JSON) → 화면용 CompanyAnalysis 형태로 변환\n     * @param {CompanyForm} companyData\n     * @param {Record<string, unknown>} j\n     * @returns {CompanyAnalysis}"
);
s = s.replace(/\* API matchedPrograms    \/\*\n     \* API matchedPrograms/, " * API matchedPrograms");
s = s.replace(/\* 보고서 문단    \/\*\n     \* 보고/, " * 보고");

s = s.replace(
  /function renderLoading\(\) \{[\s\S]*?\n    \}\n\n    \/\*\* 결과/,
  `function renderLoading() {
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

    /** 결과`
);

s = s.replace(
  /<p class="muted">[^<]*<\/p><\/section>`;\n    \}\n\n    function renderLoading/,
  '<p class="muted">설문 UI 모듈을 불러오지 못했습니다. 페이지를 새로고침해 주세요.</p></section>`;\n    }\n\n    function renderLoading'
);

s = s.replace(/<title id="docTitle">[^<]*<\/title>/, '<title id="docTitle">화성상공회의소 사전 기업 분석</title>');
s = s.replace(
  /const arrow = idx < PROGRESS_META\.length - 1 \? `<span class="progress-arrow">[^<]*<\/span>` : "";/,
  'const arrow = idx < PROGRESS_META.length - 1 ? `<span class="progress-arrow">→</span>` : "";'
);

const buildReplacements = [
  ["결과 ?이?? ?습?다", "결과 데이터가 없습니다"],
  ["처음부???시 진행?주?요", "처음부터 다시 진행해 주세요"],
  ["?선?위", "우선순위"],
  ["?행/주?기?", "시행/주관기관"],
  ["보완 가??부족역??/span>", "보완 가능 부족역량</span>"],
  ["?청 ???인?항:", "신청 전 확인사항:"],
  ["?로그램 링크 ?기", "프로그램 링크 열기"],
  ["<strong>부족역??/strong>", "<strong>부족역량</strong>"],
  ["? A. 기업 ?동분석 ?약", "📋 A. 기업 자동분석 요약"],
  ["<strong>기업?/strong>", "<strong>기업명</strong>"],
  ["<strong>주력 ?품</strong>", "<strong>주력 제품</strong>"],
  ["<strong>추정 ?업?/strong>", "<strong>추정 업종</strong>"],
  ["? C. 부족역??진단", "📊 C. 부족역량 진단"],
  ["부족역??TOP 3", "부족역량 TOP 3"],
  ["??D.", "🏛️ D."],
  ["??E.", "🗺️ E."],
  ["? F.", "📄 F."],
  ["?로 진단?기", "새로 진단하기"],
  ['console.warn("localStorage ????패"', 'console.warn("localStorage 저장 실패"'],
  ['console.warn("localStorage 불러?기 ?패"', 'console.warn("localStorage 불러오기 실패"'],
];
for (const [a, b] of buildReplacements) s = s.split(a).join(b);

fs.writeFileSync(p, s, "utf8");

const m = s.match(/<script>[\s\S]*<\/script>/);
const js = m[0].replace(/^<script>\s*/, "").replace(/\s*<\/script>$/, "");
const tmp = path.join(__dirname, "..", ".tmp-index-script.js");
fs.writeFileSync(tmp, js, "utf8");
try {
  execSync(`node --check "${tmp}"`, { stdio: "pipe" });
  fs.unlinkSync(tmp);
  console.log("syntax OK");
} catch (e) {
  console.error(e.stderr?.toString() || e.message);
  const err = e.stderr?.toString() || "";
  const lineMatch = err.match(/\.tmp-index-script\.js:(\d+)/);
  if (lineMatch) {
    const ln = Number(lineMatch[1]);
    const lines = js.split("\n");
    console.log("context:", lines.slice(ln - 3, ln + 2).join("\n"));
  }
  process.exit(1);
}

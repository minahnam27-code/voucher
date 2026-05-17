const fs = require("fs");
const path = require("path");
const p = path.join(__dirname, "..", "index.html");
let s = fs.readFileSync(p, "utf8");

const landingStart = s.indexOf('          <div class="landing-speech-wrap">');
const landingEnd = s.indexOf(
  '          </motion.div>\n        </section>\n      `;\n    }\n\n    function renderCompanyForm()',
  landingStart
);
const landingEnd2 = s.indexOf(
  "          </div>\n        </section>\n      `;\n    }\n\n    function renderCompanyForm()",
  landingStart
);

const endIdx = landingEnd2 > landingStart ? landingEnd2 : landingEnd;

if (landingStart >= 0 && endIdx > landingStart) {
  const insert = `          <div class="adventure-start-hero">
            <span class="adventure-level-badge">STAGE 1 · 출발지</span>
            <h2 class="hero-title">코리요와 함께하는 수출 준비 모험</h2>
            <p class="hero-sub">기업 정보 → 설문 → 분석 → <strong>GOAL</strong>까지, 게임형 설문으로 수출 준비도를 확인합니다.</p>
            \${renderKoriyoGuide(escapeHtml(KORIYO_MESSAGES.landing), { size: "sm" })}
          </div>
          <div class="adventure-map-preview" aria-label="여정 미리보기">
            <div class="adventure-map-preview-head">
              <span>START</span>
              <span class="adventure-map-preview-koriyo" aria-hidden="true">🦖</span>
              <span>GOAL · 해외시장</span>
            </div>
            <div class="adventure-map-preview-track">\${mapNodes}</div>
          </div>
          <div class="landing-pill-row">
            <span class="landing-pill">기업 분석</span>
            <span class="landing-pill">HS Code · Comtrade</span>
            <span class="landing-pill">정부지원 매칭</span>
          </div>
          <div class="btn-row adventure-start-cta">
            <button type="button" class="btn btn-primary" data-action="start">모험 시작하기 →</button>
          </div>
          <div class="landing-features">
            <div class="mini-card"><strong>① 기업정보</strong>홈페이지·제품 설명 기반 기업 개요</div>
            <div class="mini-card"><strong>② 무역동향</strong>UN Comtrade HS Code 수입 통계</div>
            <div class="mini-card"><strong>③ 지원 매칭</strong>부족역량 연계 정부지원 추천</div>
          </div>
`;
  s = s.slice(0, landingStart) + insert + s.slice(endIdx);
  console.log("landing patched");
} else {
  console.log("landing skip", landingStart, endIdx);
}

const pairs = [
  [
    `          <div class="pixel-loading-hero" data-asset-fallback aria-hidden="true">
            <img class="pixel-loading-koriyo-img koriyo-mascot" src="\${APP_BRAND.koriyoImage}" alt="코리요" width="96" height="96" onerror="this.parentElement.classList.add('is-fallback')" />
            <span class="asset-fallback pixel-loading-koriyo-fallback" aria-hidden="true">🦖</span>
          </div>`,
    `          <div class="pixel-loading-scene">
            \${renderKoriyoGuide("지금 기업·무역·지원사업 데이터를 분석하고 있어요!", { size: "sm" })}
            <div class="pixel-loading-scan" aria-hidden="true"><span></span><span></span><span></span></div>
          </div>`,
  ],
  [
    `          \${renderResultsBrandBar()}
          <h2>모험 결과 <span class="tag">수출 준비 스탯</span></h2>
          <p class="lead">수출바우처 추천이 아닙니다. <strong>부족역량</strong>을 먼저 짚고 <strong>보완·지원 퀘스트</strong>를 제안해요.</p>`,
    `          \${renderResultsBrandBar()}
          \${renderMissionClearScene()}
          <p class="lead results-intro">수출바우처 추천이 아닙니다. <strong>최종 스탯</strong>과 <strong>보완·지원 퀘스트</strong>를 확인하세요.</p>`,
  ],
];

for (const [a, b] of pairs) {
  if (s.includes(a)) {
    s = s.replace(a, b);
    console.log("replaced block");
  }
}

if (!s.includes("pixel-progress-goal-pin")) {
  const pr =
    `          <div class="pixel-progress-rail" aria-hidden="true">
            <div class="pixel-progress-fill" style="width:\${travelerPct}%"></div>
            <div class="pixel-progress-traveler" style="left:\${travelerPct}%" data-asset-fallback title="코리요">`;
  const prNew = `          <div class="pixel-progress-scene" aria-hidden="true"><div class="pixel-progress-skyline"></div></div>
          <div class="pixel-progress-rail" aria-hidden="true">
            <span class="pixel-progress-start">START</span>
            <div class="pixel-progress-fill" style="width:\${travelerPct}%"></div>
            <span class="pixel-progress-goal-pin" aria-hidden="true">🚩 GOAL</span>
            <motion.div class="pixel-progress-traveler" style="left:\${travelerPct}%" data-asset-fallback title="코리요">`;
  if (s.includes(pr)) {
    s = s.replace(pr, prNew.replace("<motion.div", "<div"));
    console.log("progress patched");
  }
}

if (!s.includes("koriyo-guide-panel")) {
  s = s.replace('class="card koriyo-figure"', 'class="card koriyo-figure koriyo-guide-panel"');
}

fs.writeFileSync(p, s);

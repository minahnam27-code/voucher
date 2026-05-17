    function renderLanding() {
      return `
        <section class="step active landing-card">
          <div class="landing-hero-grid">
            <div class="landing-mascot-wrap">
              <img class="koriyo-mascot" src="${APP_BRAND.koriyoImage}" alt="코리요" width="200" height="230" />
              <span class="landing-mascot-caption">수출 준비 가이드 코리요</span>
            </div>
            <div class="landing-body">
              <h2 class="hero-title">우리 회사, 글로벌 출항 준비됐을까요?</h2>
              <p class="hero-sub">홈페이지 · HS Code · UN Comtrade 무역 통계 · 간단한 질문으로 수출 준비도를 진단합니다.</p>
              <div class="landing-pill-row">
                <span class="landing-pill">기업 분석</span>
                <span class="landing-pill">HS Code · Comtrade</span>
                <span class="landing-pill">정부지원 매칭</span>
              </div>
              <div class="btn-row" style="margin-top:1.25rem;">
                <button type="button" class="btn btn-primary" data-action="start">진단 시작하기 →</button>
              </div>
            </div>
          </div>
          <div class="landing-features">
            <div class="mini-card"><strong>① 기업정보 분석</strong>홈페이지·제품 설명을 바탕으로 기업 개요를 정리합니다.</div>
            <div class="mini-card"><strong>② HS Code 수입 동향</strong>UN Comtrade 실데이터로 연도별 수입 추이·시장 적합도를 봅니다.</div>
            <div class="mini-card"><strong>③ 정부지원 매칭</strong>부족역량과 연계해 검토할 지원사업을 추천합니다.</div>
          </div>
        </section>
      `;
    }

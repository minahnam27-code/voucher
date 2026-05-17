    function renderCompanyForm() {
      const c = appState.company;
      return `
        <section class="step active card">
          <h2>기업 기본정보</h2>
          <p class="lead">
            홈페이지·제품 설명을 서버 OpenAI(<code>/api/analyze-company</code>)로 요약하고,
            <strong>HS Code</strong>는 UN Comtrade(<code>/api/comtrade</code>)로 수입 동향·시장 적합도를 분석합니다.
          </p>
          <div class="form-grid">
            <label class="field">기업명<input type="text" data-field="name" value="${escapeAttr(c.name)}" autocomplete="organization" /></label>
            <label class="field">홈페이지 URL<input type="url" data-field="homepageUrl" value="${escapeAttr(c.homepageUrl)}" placeholder="https://" /></label>
            <label class="field">주력 제품명<input type="text" data-field="mainProduct" value="${escapeAttr(c.mainProduct)}" /></label>
            <label class="field">HS Code (6자리)<span class="hint">예: 850440 · 수입 통계 조회용</span><input type="text" data-field="hsCode" value="${escapeAttr(c.hsCode)}" placeholder="850440" inputmode="numeric" /></label>
            <label class="field">희망 진출국<span class="hint">한글·영문 국가명 (예: 미국, Vietnam)</span><input type="text" data-field="targetCountry" value="${escapeAttr(c.targetCountry)}" /></label>
            <label class="field">제품자료/브로셔 링크<input type="url" data-field="brochureUrl" value="${escapeAttr(c.brochureUrl)}" placeholder="PDF·소개 페이지 URL" /></label>
            <label class="field">간단한 제품 설명<span class="hint">차별점·규격·사용처를 짧게 적어주세요.</span><textarea data-field="productDescription">${escapeHtml(c.productDescription)}</textarea></label>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-ghost" data-action="back-landing">이전</button>
            <button type="button" class="btn btn-primary" data-action="next-materials">다음</button>
          </div>
        </section>
      `;
    }

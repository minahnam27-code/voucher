    function buildResultsHtml() {
      const ca = appState.companyAnalysis;
      const tr = appState.tradeAnalysis;
      const dg = appState.diagnosis;
      const recs = appState.recommendations;
      if (!ca || !tr || !dg) {
        return `<section class="step active card"><p>결과 데이터가 없습니다. 처음부터 다시 진행해 주세요.</p>
          <button type="button" class="btn btn-primary" data-action="reset">처음으로</button></section>`;
      }
      const scoresHtml = Object.keys(dg.scores)
        .map((k) => {
          return `<div class="score-item"><strong>${dg.scoreLabels[k]}</strong><span>${dg.scores[k]} / 5</span></div>`;
        })
        .join("");
      const weakHtml = dg.topWeaknesses
        .map(
          (w) =>
            `<li><strong>${escapeHtml(w.label)} · ${w.score}/5</strong><br /><span class="muted">${escapeHtml(
              w.reason
            )}</span></li>`
        )
        .join("");
      const recHtml = recs
        .map((r) => {
          return `
            <div class="program-card">
              <div class="prio">우선순위 ${r.priority}</div>
              <strong>${escapeHtml(r.programName)}</strong>
              <div class="muted">시행/주관기관: ${escapeHtml(r.agency)}</div>
              <div style="margin-top:0.45rem;"><span class="tag">보완 가능 부족역량</span> ${escapeHtml(
                r.matchedWeaknesses.join(", ")
              )}</div>
              <p style="margin:0.5rem 0 0;font-size:0.9rem;">${escapeHtml(r.reason)}</p>
              <p class="muted" style="margin:0.35rem 0 0;"><strong>신청 전 확인사항:</strong> ${escapeHtml(
                r.checklist
              )}</p>
              <p class="muted" style="margin:0.2rem 0 0;"><strong>신청기간:</strong> ${escapeHtml(
                r.applicationPeriod
              )}</p>
              <p style="margin:0.45rem 0 0;"><a href="${escapeAttr(r.url)}" target="_blank" rel="noopener noreferrer">프로그램 링크 열기</a></p>
            </div>
          `;
        })
        .join("");
      return `
        <section class="step active card results-wrap">
          <h2>진단 결과 <span class="tag">보고서 초안</span></h2>
          <p class="lead">수출바우처 추천이 아닙니다. <strong>부족역량</strong>을 먼저 짚고 <strong>보완을 위해 검토할 정부지원 프로그램</strong>을 제안해요.</p>

          <div class="results-section">
            <h3>📋 A. 기업 자동분석 요약</h3>
            <div class="mini-card" style="background:#fff;">
              <div><strong>기업명</strong> ${escapeHtml(ca.companyName)}</div>
              <div style="margin-top:0.35rem;"><strong>주력 제품</strong> ${escapeHtml(ca.mainProduct)}</div>
              <div style="margin-top:0.35rem;"><strong>추정 업종</strong> ${escapeHtml(ca.estimatedIndustry)}</div>
              <div style="margin-top:0.35rem;"><strong>홈페이지 기반 확인사항</strong><br /><span class="muted">${escapeHtml(
                ca.homepageFindings
              )}</span></div>
              <div style="margin-top:0.35rem;"><strong>제품 차별점 요약</strong><br /><span class="muted">${escapeHtml(
                ca.differentiationSummary
              )}</span></div>
              <div style="margin-top:0.35rem;"><strong>보유자료 수준</strong> ${escapeHtml(ca.materialLevel)}</div>
              <div style="margin-top:0.35rem;"><strong>해외마케팅 자료 수준</strong> ${escapeHtml(ca.globalMarketingAssetLevel)}</div>
            </div>
          </div>

          <div class="results-section">
            <h3>🌏 B. HS Code 기반 수출입 동향 분석</h3>
            <div class="mini-card" style="background:#fff;">
              ${tr.comtradeLive
                ? '<span class="comtrade-status live">● UN Comtrade 실시간 데이터</span>'
                : '<span class="comtrade-status mock">○ ' + escapeHtml(tr.comtradeError || "예시 데이터") + '</span>'}
              <div><strong>HS Code</strong> ${escapeHtml(tr.hsCode)}${
                tr.targetCountryAnalysis && tr.targetCountryAnalysis.marketVerdictLabel
                  ? ` <span class="verdict-badge ${escapeHtml(tr.targetCountryAnalysis.marketVerdict || "unknown")}">${escapeHtml(tr.targetCountryAnalysis.marketVerdictLabel)}</span>`
                  : ""
              }</div>
              <p class="chart-label" id="comtradeChartLabel"></p>
              <div class="chart-wrap"><canvas id="comtradeTrendChart"></canvas></div>
              <div id="comtradeChartEmpty" class="chart-empty" hidden>연도별 수입 데이터가 없습니다. HS Code(6자리)와 희망 진출국을 확인하고 npm run dev로 서버를 실행해 주세요.</div>
              <p class="muted" style="margin:0.45rem 0;">${escapeHtml(tr.globalImportTrend)}</p>
              ${tr.targetCountryAnalysis && tr.targetCountryAnalysis.marketFitReasons && tr.targetCountryAnalysis.marketFitReasons.length
                ? `<div class="market-fit-box"><strong>시장 적합도 분석</strong><ul>${tr.targetCountryAnalysis.marketFitReasons.map((r) => "<li>" + escapeHtml(r) + "</li>").join("")}</ul></div>`
                : ""}
              <div><strong>주요 수입국 TOP 5</strong><br />${tr.topImporters.map((x) => escapeHtml(x)).join(", ")}</div>
              <div style="margin-top:0.45rem;"><strong>성장 가능성이 높은 잠재시장 TOP 3</strong><br />${tr.growthMarkets
                .map((x) => escapeHtml(x))
                .join(", ")}</div>
              <div style="margin-top:0.45rem;"><strong>한국 기업 관점의 기회요인</strong><br /><span class="muted">${escapeHtml(
                tr.opportunitiesForKoreanFirms
              )}</span></div>
              <div style="margin-top:0.45rem;"><strong>주의해야 할 규제·인증 이슈</strong><br /><span class="muted">${escapeHtml(
                tr.regulatoryNotes
              )}</span></div>
              ${
                tr.targetCountryAnalysis
                  ? `<div style="margin-top:0.75rem;padding-top:0.65rem;border-top:1px dashed #dbe7f5;">
                <strong>희망 진출국(targetCountry) 분석</strong>
                <p class="muted" style="margin:0.35rem 0 0;font-size:0.88rem;">
                  입력: ${escapeHtml(tr.targetCountryAnalysis.input)} · 매칭: ${
                    tr.targetCountryAnalysis.matched ? "성공" : "실패"
                  } · 유형: ${escapeHtml(String(tr.targetCountryAnalysis.matchType || "unknown"))}${
                    tr.targetCountryAnalysis.reporterCode
                      ? ` · reporter ${escapeHtml(tr.targetCountryAnalysis.reporterCode)} (${escapeHtml(
                          tr.targetCountryAnalysis.label
                        )})`
                      : tr.targetCountryAnalysis.reporterCodes &&
                          tr.targetCountryAnalysis.reporterCodes.length
                        ? ` · reporters ${escapeHtml(tr.targetCountryAnalysis.reporterCodes.join(", "))} (${escapeHtml(
                            tr.targetCountryAnalysis.label
                          )})`
                        : ""
                  }
                </p>
                ${
                  Array.isArray(tr.targetCountryAnalysis.countries) && tr.targetCountryAnalysis.countries.length
                    ? `<div class="muted" style="margin:0.35rem 0 0;font-size:0.82rem;"><strong>권역·다국 개별</strong><br />${tr.targetCountryAnalysis.countries
                        .map((/** @type {Record<string, unknown>} */ c) => {
                          const code = escapeHtml(String(c.code ?? ""));
                          const lab = escapeHtml(String(c.label ?? ""));
                          const gr = Number(c.growthRate) || 0;
                          return `${lab} (${code}) · 성장률 ${gr}%`;
                        })
                        .join("<br />")}</div>`
                    : ""
                }
                <p style="margin:0.4rem 0 0;font-size:0.9rem;">${escapeHtml(tr.targetCountryAnalysis.summary)}</p>
              </div>`
                  : ""
              }
              <p class="security-note" style="margin-top:0.65rem;">${escapeHtml(tr.dataDisclaimer)}</p>
            </div>
          </div>

          <div class="results-section">
            <h3>📊 C. 부족역량 진단</h3>
            <div class="score-grid">${scoresHtml}</div>
            <p style="margin:0.75rem 0 0.35rem;font-weight:700;">부족역량 TOP 3</p>
            <ul class="weak-list">${weakHtml}</ul>
          </div>

          <div class="results-section">
            <h3 id="section-gov">🏛️ D. 부족역량 보완을 위해 검토할 정부지원 프로그램</h3>
            ${recHtml}
            ${renderMatchedProgramsDetailHtml(appState.matchedPrograms)}
          </div>

          <div class="results-section">
            <h3>🗺️ E. 실행 로드맵</h3>
            <ul class="weak-list" style="border:none;background:transparent;padding-left:0;">
              <li><strong>1개월 이내</strong> → 자료 보완 (카탈로그·인증 로드맵·회사소개 영문 정리)</li>
              <li><strong>3개월 이내</strong> → 시장조사 및 인증 검토 (목표국 규제·경쟁사 스캔)</li>
              <li><strong>6개월 이내</strong> → 바이어 발굴 및 전시회·상담회 참여 시나리오 실행</li>
              <li><strong>12개월 이내</strong> → 목표국 진출 실행 (파일럿 수주·소량 테스트 계약)</li>
            </ul>
          </div>

          <div class="results-section">
            <h3 id="section-report">📄 F. 보고서 문장 초안</h3>
            <div class="report-box">${escapeHtml(appState.reportDraft)}</div>
          </div>

          <div class="security-note">
            <strong>보안·운영 주의</strong><br />
            OpenAI API Key와 UN Comtrade API Key는 절대 프론트엔드에 직접 넣지 마세요.<br />
            실제 배포 시 Vercel Serverless Function 또는 별도 백엔드 API에서 호출하고, 키는 서버 환경변수로만 관리하세요.
          </div>

          <div class="btn-row">
            <button type="button" class="btn btn-primary" data-action="reset">새로 진단하기</button>
          </div>
        </section>
      `;
    }

/**
 * 게임형 설문 UI — 고급 픽셀 수출 여정(코리요 양복) + 설문 카드
 */
(function (global) {
  function getProgressPercent(currentIndex, total, surveyComplete) {
    if (surveyComplete) return 100;
    if (!total) return 0;
    return Math.round(((currentIndex + 1) / total) * 100);
  }

  function getTravelerLeftPct(progressPercent) {
    const pct = Math.min(100, Math.max(0, progressPercent));
    return 10 + (pct / 100) * 58;
  }

  function renderPixelExportScene(ctx) {
    const pct = Math.min(100, Math.max(0, ctx.progressPercent));
    const left = getTravelerLeftPct(pct);
    const arrowW = Math.round(12 + (pct / 100) * 88);
    const stageLabel = ctx.escapeHtml(ctx.stage.label);
    const stageDesc = ctx.escapeHtml(ctx.stage.description);
    const bubbleMain = ctx.surveyComplete ? "100%" : `${pct}%`;
    const bubbleSub = ctx.surveyComplete ? "설문 완료!" : "완료";

    return `
      <div
        class="pixel-export-scene"
        style="--traveler-left:${left}%;--arrow-width:${arrowW}%"
        role="img"
        aria-label="수출 목적지까지 ${pct}% 진행, ${stageLabel}"
      >
        <div class="pixel-export-sky">
          <span class="pixel-sun" aria-hidden="true"></span>
          <span class="pixel-cloud px-c1"></span>
          <span class="pixel-cloud px-c2"></span>
          <span class="pixel-cloud px-c3"></span>
        </div>
        <div class="pixel-export-street">
          <div class="pixel-bld pixel-bld--office" aria-hidden="true">
            <div class="pixel-bld-roof"></div>
            <div class="pixel-bld-wall">
              <span></span><span></span><span></span><span></span>
              <span></span><span></span><span></span><span></span>
            </div>
            <div class="pixel-bld-door"></div>
          </div>
          <div class="pixel-street-lamp" aria-hidden="true"></div>
          <div class="pixel-export-path"></div>
          <div class="pixel-export-arrow" aria-hidden="true">
            <span class="pixel-arrow-shaft"></span>
            <span class="pixel-arrow-head"></span>
          </div>
          <div class="pixel-destination" aria-label="수출 목적지">
            <div class="pixel-shop-awning"></div>
            <div class="pixel-shop-front">
              <div class="pixel-shop-window"></div>
              <div class="pixel-shop-door"></div>
            </div>
            <div class="pixel-shop-sign">GLOBAL<br />EXPORT</div>
          </div>
          <div class="pixel-koriyo-traveler">
            <div class="pixel-speech-bubble">
              <span class="pixel-speech-pct">${bubbleMain}</span>
              <span class="pixel-speech-sub">${bubbleSub}</span>
            </div>
            <div class="pixel-koriyo-suit">
              <img
                class="pixel-koriyo-img"
                src="${ctx.escapeAttr(ctx.koriyoImage)}"
                alt="양복 입은 코리요"
                width="56"
                height="56"
                onerror="this.closest('.pixel-koriyo-suit').classList.add('is-fallback')"
              />
              <span class="pixel-suit-jacket" aria-hidden="true"></span>
              <span class="pixel-suit-tie" aria-hidden="true"></span>
              <span class="pixel-suit-shoes" aria-hidden="true"></span>
              <span class="pixel-koriyo-fallback" aria-hidden="true"></span>
            </div>
          </div>
        </div>
        <div class="pixel-export-hud">
          <span class="pixel-hud-left">${ctx.stage.icon} ${stageLabel}</span>
          <strong class="pixel-hud-pct">${bubbleMain} · ${stageDesc}</strong>
        </div>
      </div>
    `;
  }

  function renderProgressHeader(ctx) {
    const qNum = ctx.surveyComplete ? ctx.total : ctx.currentIndex + 1;
    return `
      <header class="survey-progress-header">
        <div class="survey-progress-top">
          <p class="survey-progress-title">
            질문 <strong>${qNum}</strong> / ${ctx.total}
            <span class="survey-stage-badge">${ctx.stage.icon} ${ctx.escapeHtml(ctx.stage.label)}</span>
          </p>
          <span class="survey-stage-badge survey-pct-badge" aria-label="진행률">${ctx.progressPercent}%</span>
        </div>
        ${ctx.section ? `<span class="survey-section-tag">${ctx.escapeHtml(ctx.section)}</span>` : ""}
        <div class="survey-progress-bar-wrap" role="progressbar" aria-valuenow="${ctx.progressPercent}" aria-valuemin="0" aria-valuemax="100">
          <div class="survey-progress-bar-fill" style="width:${ctx.progressPercent}%"></div>
        </div>
      </header>
    `;
  }

  function renderCharacterTrack(ctx) {
    const milestones = ctx.stages
      .filter((s) => s.max <= 100)
      .map((s) => {
        let cls = "pixel-milestone";
        if (ctx.progressPercent >= s.max) cls += " is-done";
        else if (ctx.progressPercent >= s.min && ctx.progressPercent < s.max) cls += " is-current";
        return `<li class="${cls}" title="${ctx.escapeAttr(s.label)}"><span>${ctx.escapeHtml(s.label)}</span></li>`;
      })
      .join("");

    return `
      <aside class="character-track-panel" aria-label="코리요 수출 여정">
        <div class="character-track-scene">
          ${renderPixelExportScene({
            progressPercent: ctx.progressPercent,
            stage: ctx.stage,
            koriyoImage: ctx.koriyoImage,
            escapeHtml: ctx.escapeHtml,
            escapeAttr: ctx.escapeAttr,
            surveyComplete: ctx.surveyComplete,
          })}
        </div>
        <div class="character-track-meta">
          <p class="character-track-stage-label">
            <span class="character-track-stage-icon">${ctx.stage.icon}</span>
            ${ctx.escapeHtml(ctx.stage.label)}
          </p>
          <p class="character-track-desc">${ctx.escapeHtml(ctx.stage.description)}</p>
          <ul class="pixel-milestone-list" aria-label="여정 단계">${milestones}</ul>
        </div>
      </aside>
    `;
  }

  function renderQuestionCard(ctx) {
    const q = ctx.question;
    const ans = ctx.answers[q.id];
    const selectedSet = new Set(q.type === "multi" && Array.isArray(ans) ? ans : []);
    const selectedSingle = q.type === "single" ? ans : null;
    const optionsHtml = q.options
      .map((opt) => {
        const isSel = q.type === "multi" ? selectedSet.has(opt) : selectedSingle === opt;
        return `<button type="button" class="survey-option-btn${isSel ? " selected" : ""}" data-qid="${ctx.escapeAttr(q.id)}" data-opt="${ctx.escapeAttr(opt)}">${ctx.escapeHtml(opt)}</button>`;
      })
      .join("");

    return `
      <article class="survey-question-card survey-quest-card survey-inner-card">
        <p class="survey-quest-label">퀘스트</p>
        <h2 class="survey-question-text">${ctx.escapeHtml(q.text)}</h2>
        <div class="survey-options" id="surveyQuestionOptions">${optionsHtml}</div>
        <div class="survey-nav-row">
          <button type="button" class="btn btn-ghost" data-action="q-prev" ${ctx.currentIndex === 0 ? "disabled" : ""}>이전</button>
          <button type="button" class="btn btn-primary" data-action="q-next">${ctx.currentIndex >= ctx.total - 1 ? "설문 완료" : "다음"}</button>
        </div>
        <p class="quest-key-hint muted">Enter 키로 다음 · 상단 단계 버튼을 누르면 지난 단계를 수정할 수 있어요</p>
      </article>
    `;
  }

  function renderCompletionCard(ctx) {
    return `
      <article class="survey-completion-card survey-inner-card">
        <div class="survey-confetti" aria-hidden="true">
          <span></span><span></span><span></span><span></span>
        </div>
        <div class="survey-completion-banner">🎉</div>
        <h2>수출 준비 설문이 완료됐어요!</h2>
        <p class="survey-completion-summary">
          총 ${ctx.total}문항 중 <strong>${ctx.answerCount}개</strong>에 답했어요.<br />
          코리요가 해외시장 목적지에 도착했어요. 이제 맞춤 진단 보고서를 만들게요.
        </p>
        <div class="survey-nav-row survey-nav-row--center">
          <button type="button" class="btn btn-ghost" data-action="survey-edit-last">마지막 질문 수정</button>
          <button type="button" class="btn btn-primary" data-action="start-analysis">결과 분석하기</button>
        </div>
        <p class="quest-key-hint muted">Enter 키로 결과 분석 시작 · 상단 지도를 누르면 지난 단계를 수정할 수 있어요</p>
      </article>
    `;
  }

  function renderSurveyGame(ctx) {
    const total = ctx.questions.length;
    const progressPercent = getProgressPercent(ctx.currentIndex, total, ctx.surveyComplete);
    const stage = ctx.getCurrentStage(progressPercent);
    const section = ctx.surveyComplete
      ? "설문 완료"
      : (ctx.questions[ctx.currentIndex] && ctx.questions[ctx.currentIndex].section) || "";
    const answerCount =
      typeof ctx.countAnswered === "function"
        ? ctx.countAnswered(ctx.answers, ctx.questions)
        : total;

    const headerCtx = {
      currentIndex: ctx.currentIndex,
      total,
      progressPercent,
      stage,
      section,
      surveyComplete: ctx.surveyComplete,
      escapeHtml: ctx.escapeHtml,
    };

    const trackCtx = {
      progressPercent,
      stage,
      stages: ctx.stages,
      koriyoImage: ctx.koriyoImage,
      escapeHtml: ctx.escapeHtml,
      escapeAttr: ctx.escapeAttr,
      surveyComplete: ctx.surveyComplete,
    };

    const mainContent = ctx.surveyComplete
      ? renderCompletionCard({ total, answerCount, escapeHtml: ctx.escapeHtml })
      : renderQuestionCard({
          question: ctx.questions[ctx.currentIndex],
          answers: ctx.answers,
          currentIndex: ctx.currentIndex,
          total,
          escapeHtml: ctx.escapeHtml,
          escapeAttr: ctx.escapeAttr,
          koriyoImage: ctx.koriyoImage,
          stageHint: stage.description,
        });

    return `
      <section class="step active survey-game-shell game-stage-content" id="surveyGameRoot">
        <div class="survey-game-body survey-game-body--stage-only">
          <div class="survey-game-main">
            ${renderProgressHeader(headerCtx)}
            <div class="survey-main-scroll">
              <div class="survey-main-card">${mainContent}</div>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  global.SurveyGameUI = {
    getProgressPercent,
    getTravelerLeftPct,
    renderPixelExportScene,
    renderSurveyGame,
    renderProgressHeader,
    renderCharacterTrack,
    renderQuestionCard,
    renderCompletionCard,
  };
})(typeof window !== "undefined" ? window : global);

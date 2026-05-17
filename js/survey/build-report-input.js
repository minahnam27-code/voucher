/**
 * 설문·기업 입력 → reportInput JSON (OpenAI·PDF 후속 연동용)
 */
(function (global) {
  /**
   * @param {unknown} raw
   * @param {"single"|"multi"} type
   * @returns {string|null|string[]}
   */
  function normalizeAnswer(raw, type) {
    if (type === "multi") {
      if (!Array.isArray(raw)) return [];
      return raw.map((x) => String(x).trim()).filter(Boolean);
    }
    if (raw === null || raw === undefined) return null;
    const s = String(raw).trim();
    return s === "" ? null : s;
  }

  /**
   * @param {{ id: string, section?: string, text: string, type: string }[]} questions
   * @param {Record<string, unknown>} answers
   */
  function buildSurveyAnswers(questions, answers) {
    return questions.map((q) => ({
      id: q.id,
      section: q.section || "",
      question: q.text,
      answer: normalizeAnswer(answers[q.id], q.type),
    }));
  }

  /**
   * @param {Record<string, string>} company
   * @param {{ extractedText?: string } | undefined} materials
   */
  function mapCompanyInput(company, materials) {
    const targetRaw = company.targetCountry || "";
    const targetCountries = targetRaw
      ? targetRaw.split(/[,，、]/).map((s) => s.trim()).filter(Boolean)
      : [];
    const materialNote = materials && materials.extractedText ? String(materials.extractedText).trim() : "";
    const notes = [company.additionalNotes, materialNote].filter(Boolean).join("\n\n");

    return {
      companyName: company.name || "",
      industry: company.industry || "",
      mainProductName: company.mainProduct || "",
      productDescription: company.productDescription || "",
      productMaterialOrIngredients: company.productMaterialOrIngredients || "",
      productUseCase: company.productUseCase || "",
      targetCountries,
      websiteUrl: company.homepageUrl || "",
      currentSalesChannel: company.currentSalesChannel || "",
      productionCapacity: company.productionCapacity || "",
      additionalNotes: notes,
      hscode: company.hsCode || "",
      brochureUrl: company.brochureUrl || "",
    };
  }

  /**
   * calculateDiagnosis 호환용
   * @param {{ id: string, answer: string|null|string[] }[]} surveyAnswers
   */
  function legacyAnswersFromSurvey(surveyAnswers) {
    /** @type {Record<string, string|string[]>} */
    const out = {};
    for (const row of surveyAnswers) {
      if (row.answer === null) continue;
      if (Array.isArray(row.answer)) {
        if (row.answer.length) out[row.id] = row.answer;
      } else {
        out[row.id] = row.answer;
      }
    }
    return out;
  }

  /**
   * @param {{ answer: string|null|string[] }[]} surveyAnswers
   */
  function countAnswered(surveyAnswers) {
    return surveyAnswers.filter((row) => {
      if (Array.isArray(row.answer)) return row.answer.length > 0;
      return row.answer !== null && row.answer !== "";
    }).length;
  }

  /**
   * @param {{ id: string, section?: string, text: string, type: string }[]} questions
   * @param {{ company: Record<string, string>, answers: Record<string, unknown>, materials?: { extractedText?: string } }} appState
   */
  function buildReportInput(questions, appState) {
    const surveyAnswers = buildSurveyAnswers(questions, appState.answers);
    const total = questions.length;
    const answerCount = countAnswered(surveyAnswers);
    const progressPercent = total ? Math.round((answerCount / total) * 100) : 0;

    return {
      companyInput: mapCompanyInput(appState.company, appState.materials),
      surveyAnswers,
      meta: {
        completedAt: new Date().toISOString(),
        totalQuestions: total,
        answerCount,
        progressPercent: progressPercent >= 100 ? 100 : progressPercent,
      },
    };
  }

  global.ReportInputBuilder = {
    normalizeAnswer,
    buildSurveyAnswers,
    mapCompanyInput,
    legacyAnswersFromSurvey,
    countAnswered,
    buildReportInput,
  };
})(typeof window !== "undefined" ? window : global);

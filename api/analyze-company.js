/**
 * OpenAI로 기업·제품 분석 JSON 생성 (키는 서버 환경변수 OPENAI_API_KEY만 사용)
 */
const { readJsonBody, safeString, safeStringArray, getApiKey } = require("./_util.js");

const OPENAI_URL = "https://api.openai.com/v1/chat/completions";

/**
 * @param {Record<string, unknown>} raw
 */
function normalizeOpenAiPayload(raw) {
  const marketingMaterialLevel = Math.min(
    5,
    Math.max(1, Math.round(Number(raw.marketingMaterialLevel) || 3))
  );
  return {
    industry: safeString(raw.industry),
    productSummary: safeString(raw.productSummary),
    differentiation: safeString(raw.differentiation),
    marketingMaterialLevel,
    certificationSignals: safeStringArray(raw.certificationSignals),
    exportReadinessSignals: safeStringArray(raw.exportReadinessSignals),
    missingMaterials: safeStringArray(raw.missingMaterials),
    consultingNotes: safeStringArray(raw.consultingNotes),
  };
}

/**
 * @param {string} content
 */
function extractJsonFromContent(content) {
  const trimmed = content.trim();
  const fence = trimmed.match(/^```(?:json)?\s*([\s\S]*?)```$/im);
  const inner = fence ? fence[1].trim() : trimmed;
  return JSON.parse(inner);
}

module.exports = async (req, res) => {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  if (req.method === "OPTIONS") {
    res.status(204).end();
    return;
  }
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method Not Allowed" });
    return;
  }

  const key = getApiKey("OPENAI_API_KEY");
  if (!key) {
    res.status(503).json({ error: "OPENAI_API_KEY 미설정" });
    return;
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch {
    res.status(400).json({ error: "JSON 파싱 실패" });
    return;
  }

  const companyName = safeString(body.companyName);
  const homepageUrl = safeString(body.homepageUrl);
  const mainProduct = safeString(body.mainProduct);
  const productDescription = safeString(body.productDescription);
  const brochureUrl = safeString(body.brochureUrl);

  const systemPrompt =
    "너는 수출 컨설턴트다. 입력된 기업 정보를 바탕으로 수출 준비 관점에서 분석하라. " +
    "반드시 아래 키만 가진 JSON 객체만 출력하고 다른 텍스트는 넣지 마라.\n" +
    "{\n" +
    '  "industry": "",\n' +
    '  "productSummary": "",\n' +
    '  "differentiation": "",\n' +
    "  \"marketingMaterialLevel\": 1,\n" +
    '  "certificationSignals": [],\n' +
    '  "exportReadinessSignals": [],\n' +
    '  "missingMaterials": [],\n' +
    '  "consultingNotes": []\n' +
    "}\n" +
    "marketingMaterialLevel은 1~5 정수. certificationSignals, exportReadinessSignals, missingMaterials, consultingNotes는 한국어 문자열 배열.";

  const userPrompt = [
    `기업명: ${companyName || "(미입력)"}`,
    `홈페이지 URL: ${homepageUrl || "(없음)"}`,
    `주력 제품명: ${mainProduct || "(미입력)"}`,
    `제품 설명: ${productDescription || "(없음)"}`,
    `브로셔/자료 링크: ${brochureUrl || "(없음)"}`,
  ].join("\n");

  try {
    const ores = await fetch(OPENAI_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0.3,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
    });

    if (!ores.ok) {
      const errText = await ores.text();
      res.status(502).json({ error: "OpenAI 호출 실패", detail: errText.slice(0, 500) });
      return;
    }

    /** @type {{ choices?: { message?: { content?: string } }[] }} */
    const ojson = await ores.json();
    const content = ojson.choices?.[0]?.message?.content;
    if (!content) {
      res.status(502).json({ error: "OpenAI 응답 형식 오류" });
      return;
    }

    const parsed = extractJsonFromContent(content);
    const out = normalizeOpenAiPayload(parsed);
    res.status(200).json(out);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    res.status(500).json({ error: "서버 분석 오류", detail: msg });
  }
};

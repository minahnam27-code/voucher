const fs = require("fs");
const path = require("path");
const p = path.join(__dirname, "..", "index.html");
let s = fs.readFileSync(p, "utf8");

const chartBlock = `<p class="chart-label" id="comtradeChartLabel"></p>
              <div class="chart-wrap"><canvas id="comtradeTrendChart"></canvas></div>
              <motion.div id="comtradeChartEmpty" class="chart-empty" hidden>연도별 수입 데이터가 없습니다. HS Code(6자리)와 희망 진출국을 확인하고 npm run dev로 서버를 실행해 주세요.</div>`.replace(
  "<motion.div",
  "<div"
);

if (!s.includes("comtradeChartLabel")) {
  s = s.replace(
    '<div class="chart-wrap"><canvas id="comtradeTrendChart"></canvas></motion.div>',
    chartBlock
  );
  s = s.replace('<div class="chart-wrap"><canvas id="comtradeTrendChart"></canvas></div>', chartBlock);
}

const pairs = [
  [/\<h3\>[^<]*B\. HS Code[^<]*\<\/h3\>/, "<h3>🌏 B. HS Code 기반 수출입 동향 분석</h3>"],
  [/\<strong\>주요[^<]*TOP 5\<\/strong\>/, "<strong>주요 수입국 TOP 5</strong>"],
  [/\<strong\>[^<]*잠재[^<]*TOP 3\<\/strong\>/, "<strong>성장 가능성이 높은 잠재시장 TOP 3</strong>"],
  [/\<strong\>[^<]*기업[^<]*기회[^<]*\<\/strong\>/, "<strong>한국 기업 관점의 기회요인</strong>"],
  [/\<strong\>주의[^<]*규제[^<]*\<\/strong\>/, "<strong>주의해야 할 규제·인증 이슈</strong>"],
  [/\<strong\>[^<]*targetCountry[^<]*분석\<\/strong\>/, "<strong>희망 진출국(targetCountry) 분석</strong>"],
  [/\?력:/g, "입력:"],
  [/\?공/g, "성공"],
  [/\?패/g, "실패"],
  [/\?형:/g, "유형:"],
];

for (const [re, rep] of pairs) {
  s = s.replace(re, rep);
}

if (!s.includes("market-fit-box")) {
  s = s.replace(
    '<p class="muted" style="margin:0.45rem 0;">${escapeHtml(tr.globalImportTrend)}</p>',
    `<p class="muted" style="margin:0.45rem 0;">\${escapeHtml(tr.globalImportTrend)}</p>
              \${tr.targetCountryAnalysis && tr.targetCountryAnalysis.marketFitReasons && tr.targetCountryAnalysis.marketFitReasons.length
                ? \`<div class="market-fit-box"><strong>시장 적합도 분석</strong><ul>\${tr.targetCountryAnalysis.marketFitReasons.map((r) => "<li>" + escapeHtml(r) + "</li>").join("")}</ul></div>\`
                : ""}`
  );
}

fs.writeFileSync(p, s, "utf8");
console.log("fixed", s.includes("수출입 동향"), s.includes("comtradeChartLabel"));

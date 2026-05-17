const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const indexPath = path.join(root, "index.html");
let s = fs.readFileSync(indexPath, "utf8");

s = s.replace(/<\/?motion\.motion.div>/gi, (m) => (m.startsWith("</") ? "</div>" : "<div>"));
s = s.replace(/<\/?motion\.div>/gi, (m) => (m.startsWith("</") ? "</div>" : "<div>"));

s = s.replace('alt="코리?? width="88"', 'alt="코리요" width="88"');
s = s.replace('alt="코리?? width="200"', 'alt="코리요" width="200"');
s = s.replace('alt="코리?? />', 'alt="코리요" />');

const landing = fs.readFileSync(path.join(__dirname, "patches", "renderLanding.fn.js"), "utf8");
const charts = fs.readFileSync(path.join(__dirname, "patches", "renderComtradeCharts.fn.js"), "utf8");
const companyForm = fs.readFileSync(path.join(__dirname, "patches", "renderCompanyForm.fn.js"), "utf8");

s = s.replace(/function renderLanding\(\) \{[\s\S]*?\n    \}/, landing.trim());
s = s.replace(/function renderCompanyForm\(\) \{[\s\S]*?\n    \}/, companyForm.trim());
s = s.replace(/function renderComtradeCharts\(\) \{[\s\S]*?\n    \}/, charts.trim());

const chartBlock = `<p class="chart-label" id="comtradeChartLabel"></p>
              <div class="chart-wrap"><canvas id="comtradeTrendChart"></canvas></div>
              <div id="comtradeChartEmpty" class="chart-empty" hidden>연도별 수입 데이터가 없습니다. HS Code(6자리)와 희망 진출국을 확인하고 npm run dev로 서버를 실행해 주세요.</div>`;

if (!s.includes("comtradeChartLabel")) {
  s = s.replace(
    /<div class="chart-wrap"><canvas id="comtradeTrendChart"><\/canvas><\/div>/,
    chartBlock
  );
}

if (!s.includes("comtrade-status live")) {
  s = s.replace(
    "              <div><strong>HS Code</strong> ${escapeHtml(tr.hsCode)}${",
    `              \${tr.comtradeLive
                ? '<span class="comtrade-status live">● UN Comtrade 실시간 데이터</span>'
                : '<span class="comtrade-status mock">○ ' + "' + escapeHtml(tr.comtradeError || '예시 데이터') + '" + '</span>'}
              <motion.div><strong>HS Code</strong> \${escapeHtml(tr.hsCode)}\${`.replace(
      "<motion.div>",
      "<div>"
    )
  );
  s = s.replace(
    "              <div><strong>HS Code</strong> ${escapeHtml(tr.hsCode)}${",
    `              \${tr.comtradeLive
                ? '<span class="comtrade-status live">● UN Comtrade 실시간 데이터</span>'
                : '<span class="comtrade-status mock">○ ' + "' + escapeHtml(tr.comtradeError || '예시 데이터') + '" + '</span>'}
              <div><strong>HS Code</strong> \${escapeHtml(tr.hsCode)}\${`
  );
}

s = s.replace(/<\/?motion\.motion.div>/gi, (m) => (m.startsWith("</") ? "</div>" : "<div>"));
s = s.replace(/<\/?motion\.div>/gi, (m) => (m.startsWith("</") ? "</div>" : "<motion.div>"));
s = s.replace(/<\/?motion\.div>/gi, (m) => (m.startsWith("</") ? "</div>" : "<div>"));

fs.writeFileSync(indexPath, s, "utf8");
console.log("patches applied", s.includes("우리 회사"), s.includes('type: "line"'));

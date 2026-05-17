const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const htmlPath = path.join(__dirname, "..", "index.html");
const html = fs.readFileSync(htmlPath, "utf8");
const js = html.match(/<script>[\s\S]*<\/script>/)[0].replace(/^<script>\s*/, "").replace(/\s*<\/script>$/, "");

const tmp = path.join(__dirname, "..", ".tmp-index-script.js");
fs.writeFileSync(tmp, js, "utf8");
execSync(`node --check "${tmp}"`, { stdio: "inherit" });

// 브라우저와 동일하게 스크립트 본문 파싱
new Function(js);

// 핵심 상수 존재 확인
for (const name of ["mockGovernmentPrograms", "QUESTIONS", "CSV_COLUMN_ALIASES", "calculateDiagnosis", "matchGovernmentPrograms"]) {
  if (!js.includes(name)) throw new Error(`missing ${name}`);
}

fs.unlinkSync(tmp);
console.log("verify-index-syntax: OK (no SyntaxError)");

const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");
const p = path.join(__dirname, "..", "index.html");
let s = fs.readFileSync(p, "utf8");

const start = s.indexOf("    function buildResultsHtml() {");
const end = s.indexOf("    /**\n     * 결과", start);
if (start < 0 || end < 0) {
  console.error("block not found");
  process.exit(1);
}

const buildResults = fs.readFileSync(path.join(__dirname, "patches", "buildResultsHtml.fn.js"), "utf8");
s = s.slice(0, start) + buildResults.trim() + "\n\n    " + s.slice(end);
fs.writeFileSync(p, s, "utf8");

const js = s.match(/<script>[\s\S]*<\/script>/)[0].replace(/^<script>\s*/, "").replace(/\s*<\/script>$/, "");
const tmp = path.join(__dirname, "..", ".tmp-index-script.js");
fs.writeFileSync(tmp, js, "utf8");
execSync(`node --check "${tmp}"`, { stdio: "inherit" });
fs.unlinkSync(tmp);
console.log("OK");

const fs = require("fs");
const s = fs.readFileSync(require("path").join(__dirname, "..", "index.html"), "utf8");
const js = s.match(/<script>[\s\S]*<\/script>/)[0].replace(/^<script>\s*/, "").replace(/\s*<\/script>$/, "");
let depth = 0;
let inStr = null;
let esc = false;
for (let i = 0; i < js.length; i++) {
  const ch = js[i];
  if (inStr) {
    if (esc) esc = false;
    else if (ch === "\\") esc = true;
    else if (ch === inStr) inStr = null;
    continue;
  }
  if (ch === '"' || ch === "'" || ch === "`") {
    inStr = ch;
    continue;
  }
  if (ch === "{") depth++;
  if (ch === "}") depth--;
  if (depth < 0) {
    console.log("extra } at", i);
    break;
  }
}
console.log("final depth", depth, "inStr", inStr);
if (inStr) {
  const idx = js.lastIndexOf(inStr);
  console.log("unclosed string near:", js.slice(Math.max(0, idx - 80), idx + 80));
}

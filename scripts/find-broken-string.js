const fs = require("fs");
const js = fs
  .readFileSync(require("path").join(__dirname, "..", "index.html"), "utf8")
  .match(/<script>[\s\S]*<\/script>/)[0]
  .replace(/^<script>\s*/, "")
  .replace(/\s*<\/script>$/, "");

const lines = js.split("\n");
let inStr = null;
let esc = false;
let openLine = 0;
for (let li = 0; li < lines.length; li++) {
  const line = lines[li];
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inStr === "`") {
      if (esc) esc = false;
      else if (ch === "\\") esc = true;
      else if (ch === "`") inStr = null;
      else if (ch === "$" && line[i + 1] === "{") {
        // skip template expression - simplified: not tracking nested
      }
      continue;
    }
    if (inStr === '"' || inStr === "'") {
      if (esc) esc = false;
      else if (ch === "\\") esc = true;
      else if (ch === inStr) inStr = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") {
      inStr = ch;
      openLine = li + 1;
    }
  }
  if (inStr === "`") {
    // log each line still in template
  }
}
if (inStr) {
  console.log("unclosed", inStr, "opened line", openLine);
  const start = Math.max(0, openLine - 3);
  console.log(lines.slice(start, start + 15).join("\n"));
}

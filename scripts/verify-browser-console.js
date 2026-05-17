/**
 * Playwright로 index.html 로드 후 콘솔 SyntaxError 확인
 */
const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (err) => errors.push(String(err)));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  await page.goto("http://localhost:3000/", { waitUntil: "networkidle", timeout: 15000 });
  await page.waitForTimeout(1500);
  await browser.close();
  const syntax = errors.filter((e) => /SyntaxError|Unexpected token/i.test(e));
  if (syntax.length) {
    console.error("Browser console errors:", syntax);
    process.exit(1);
  }
  console.log("Browser console: no SyntaxError");
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});

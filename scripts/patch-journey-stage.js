const fs = require("fs");
const path = require("path");
const p = path.join(__dirname, "..", "index.html");
let s = fs.readFileSync(p, "utf8");

const start = s.indexOf("    function renderProgress(step) {");
const end = s.indexOf("    /**\n     * 메인", start);
if (start < 0 || end < 0) {
  console.error("renderProgress block not found", start, end);
  process.exit(1);
}

const fn = `    function renderProgress(step) {
      const host = document.getElementById("progressSteps");
      const track = document.querySelector(".progress-track");
      if (!host) return;
      if (step === "landing") {
        host.innerHTML = "";
        track?.classList.remove("is-journey-stage");
        return;
      }
      track?.classList.add("is-journey-stage");
      const activeIndex = getActiveProgressIndex(step);
      const furthest = appState.furthestProgressIndex ?? -1;
      const msgKey = step === "materials" || step === "csv" ? "materials" : step;
      const hintText = escapeHtml(KORIYO_MESSAGES[msgKey] || KORIYO_MESSAGES.landing);
      const playerHtml = renderJourneyPlayerHtml();
      const nodes = PROGRESS_META.map((meta, idx) => {
        const classes = ["journey-node"];
        const isActive = idx === activeIndex;
        const isDone = idx < activeIndex;
        if (isActive) classes.push("is-active");
        if (isDone) classes.push("is-done");
        if (idx > activeIndex) classes.push("is-future");
        if (idx <= furthest && step !== "landing") classes.push("clickable");
        let markerInner = "";
        if (isActive) markerInner = playerHtml;
        else if (isDone) markerInner = '<span class="journey-node-check" aria-hidden="true">✓</span>';
        else markerInner = '<span class="journey-node-emoji" aria-hidden="true">' + meta.emoji + "</span>";
        const label = escapeHtml(meta.label);
        const inner =
          '<span class="journey-node-marker">' + markerInner + '</span><span class="journey-node-label">' + label + "</span>";
        if (idx <= furthest) {
          return (
            '<button type="button" class="' +
            classes.join(" ") +
            '" data-progress-index="' +
            idx +
            '" aria-label="' +
            escapeAttr(meta.label) +
            '" aria-current="' +
            (isActive ? "step" : "false") +
            '">' +
            inner +
            "</button>"
          );
        }
        return '<div class="' + classes.join(" ") + '" aria-label="' + escapeAttr(meta.label) + '">' + inner + "</div>";
      }).join("");
      host.innerHTML =
        '<motion.div class="pixel-journey-stage" role="navigation" aria-label="수출 준비 여정 스테이지">' +
        '<div class="pixel-journey-stage-sky" aria-hidden="true"><span class="journey-cloud c1"></span><span class="journey-cloud c2"></span></div>' +
        '<div class="pixel-journey-stage-ground">' +
        '<span class="journey-start-label">START</span>' +
        '<div class="journey-path">' +
        nodes +
        "</div>" +
        '<div class="journey-goal" aria-hidden="true"><span class="journey-goal-flag"></span><span class="journey-goal-text">GOAL</span></div>' +
        "</div>" +
        '<p class="journey-stage-hint" id="stageHint">' +
        hintText +
        "</p></motion.div>";
      bindProgressNavClicks();
    }

`;

const fnOk = fn.replace(/<\/?motion\.div>/g, (m) => (m.startsWith("</") ? "</div>" : "<div>"));

s = s.slice(0, start) + fnOk + s.slice(end);
fs.writeFileSync(p, s);
console.log("patched renderProgress");

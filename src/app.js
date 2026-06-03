import {
  analyzeNotebookNotes,
  buildFixPlan,
  buildMarkdownReport,
  downloadFilename,
  sampleNotes
} from "./reproNotebook.js";

const storageKey = "repro-notebook-card:draft:v1";

const elements = {
  input: document.querySelector("#notes-input"),
  form: document.querySelector("#review-form"),
  modeInputs: [...document.querySelectorAll("input[name='mode']")],
  sampleButton: document.querySelector("#load-sample"),
  fixPlanButton: document.querySelector("#copy-fix-plan"),
  clearButton: document.querySelector("#clear-notes"),
  copyButton: document.querySelector("#copy-card"),
  downloadButton: document.querySelector("#download-card"),
  score: document.querySelector("#score-value"),
  scoreRing: document.querySelector("#score-ring"),
  status: document.querySelector("#status-label"),
  summary: document.querySelector("#summary"),
  checklist: document.querySelector("#checklist"),
  risks: document.querySelector("#risk-list"),
  cells: document.querySelector("#cell-map"),
  markdown: document.querySelector("#markdown-output"),
  fixPlan: document.querySelector("#fix-plan-output"),
  toast: document.querySelector("#toast")
};

let latestAnalysis = null;
let latestMarkdown = "";
let latestFixPlan = "";

function currentMode() {
  return elements.modeInputs.find((input) => input.checked)?.value || "lab";
}

function saveDraft() {
  localStorage.setItem(
    storageKey,
    JSON.stringify({
      notes: elements.input.value,
      mode: currentMode()
    })
  );
}

function restoreDraft() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
    if (saved?.notes) {
      elements.input.value = saved.notes;
      const mode = elements.modeInputs.find((input) => input.value === saved.mode);
      if (mode) mode.checked = true;
      return;
    }
  } catch {
    localStorage.removeItem(storageKey);
  }
  elements.input.value = sampleNotes;
}

function classForStatus(status) {
  return {
    ready: "is-ready",
    missing: "is-missing"
  }[status] || "";
}

function renderChecklist(checklist) {
  elements.checklist.replaceChildren(
    ...checklist.map((item) => {
      const row = document.createElement("li");
      row.className = `check-row ${classForStatus(item.status)}`;

      const mark = document.createElement("span");
      mark.className = "check-mark";
      mark.textContent = item.status === "ready" ? "OK" : "Fix";

      const content = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent = item.label;
      const note = document.createElement("p");
      note.textContent = item.status === "ready" ? item.evidence : item.fix;
      content.append(title, note);

      row.append(mark, content);
      return row;
    })
  );
}

function renderRisks(risks) {
  if (risks.length === 0) {
    const empty = document.createElement("li");
    empty.className = "risk-empty";
    empty.textContent = "No major reproducibility risks detected in the current notes.";
    elements.risks.replaceChildren(empty);
    return;
  }

  elements.risks.replaceChildren(
    ...risks.map((risk) => {
      const row = document.createElement("li");
      row.className = `risk-row severity-${risk.severity}`;
      const title = document.createElement("strong");
      title.textContent = `${risk.label} (${risk.severity})`;
      const evidence = document.createElement("p");
      evidence.textContent = risk.evidence;
      const advice = document.createElement("p");
      advice.textContent = risk.advice;
      row.append(title, evidence, advice);
      return row;
    })
  );
}

function renderCells(cells) {
  elements.cells.replaceChildren(
    ...cells.map((cell) => {
      const row = document.createElement("li");
      row.className = "cell-row";
      const top = document.createElement("div");
      top.className = "cell-top";
      const title = document.createElement("strong");
      title.textContent = `${cell.id}: ${cell.title}`;
      const tags = document.createElement("span");
      tags.textContent = cell.tags.length ? cell.tags.join(" / ") : "untagged";
      top.append(title, tags);
      const body = document.createElement("p");
      body.textContent = cell.body || "No body text detected.";
      row.append(top, body);
      return row;
    })
  );
}

function statusText(status) {
  return {
    "share-ready": "Share-ready draft",
    "needs-notes": "Needs notes",
    "rebuild-needed": "Rebuild before sharing"
  }[status] || status;
}

function render() {
  latestAnalysis = analyzeNotebookNotes(elements.input.value, { mode: currentMode() });
  latestMarkdown = buildMarkdownReport(latestAnalysis);
  latestFixPlan = buildFixPlan(latestAnalysis);

  elements.score.textContent = `${latestAnalysis.score}`;
  elements.scoreRing.style.setProperty("--score", `${latestAnalysis.score * 3.6}deg`);
  elements.scoreRing.dataset.status = latestAnalysis.status;
  elements.status.textContent = statusText(latestAnalysis.status);
  elements.summary.textContent = latestAnalysis.summary;
  elements.markdown.value = latestMarkdown;
  elements.fixPlan.value = latestFixPlan;

  renderChecklist(latestAnalysis.checklist);
  renderRisks(latestAnalysis.risks);
  renderCells(latestAnalysis.cells);
  saveDraft();
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.hidden = false;
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => {
    elements.toast.hidden = true;
  }, 2200);
}

async function copyReport() {
  if (!latestMarkdown) render();
  try {
    await navigator.clipboard.writeText(latestMarkdown);
    showToast("Markdown card copied.");
  } catch {
    elements.markdown.focus();
    elements.markdown.select();
    showToast("Clipboard blocked. Markdown selected for manual copy.");
  }
}

async function copyFixPlan() {
  if (!latestFixPlan) render();
  try {
    await navigator.clipboard.writeText(latestFixPlan);
    showToast("Fix plan copied.");
  } catch {
    elements.fixPlan.focus();
    elements.fixPlan.select();
    showToast("Clipboard blocked. Fix plan selected for manual copy.");
  }
}

function downloadReport() {
  if (!latestMarkdown) render();
  const blob = new Blob([latestMarkdown], { type: "text/markdown;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = downloadFilename();
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  showToast("Markdown card downloaded.");
}

elements.form.addEventListener("submit", (event) => {
  event.preventDefault();
  render();
  showToast("Notebook notes reviewed.");
});

elements.input.addEventListener("input", render);
elements.modeInputs.forEach((input) => input.addEventListener("change", render));
elements.sampleButton.addEventListener("click", () => {
  elements.input.value = sampleNotes;
  render();
  showToast("Sample notes loaded.");
});
elements.clearButton.addEventListener("click", () => {
  elements.input.value = "";
  render();
  elements.input.focus();
  showToast("Draft cleared.");
});
elements.copyButton.addEventListener("click", copyReport);
elements.fixPlanButton.addEventListener("click", copyFixPlan);
elements.downloadButton.addEventListener("click", downloadReport);

restoreDraft();
render();

window.__REPRO_NOTEBOOK_DEBUG__ = {
  analyzeNotebookNotes,
  get latestAnalysis() {
    return latestAnalysis;
  },
  get latestFixPlan() {
    return latestFixPlan;
  },
  loadSample() {
    elements.input.value = sampleNotes;
    render();
    return latestAnalysis;
  }
};

import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import {
  analyzeNotebookNotes,
  buildFixPlan,
  buildMarkdownReport,
  sampleNotes,
  segmentCells
} from "../src/reproNotebook.js";

const requiredFiles = ["index.html", "styles.css", "src/app.js", "src/reproNotebook.js", "README.md"];

for (const file of requiredFiles) {
  const contents = await readFile(new URL(`../${file}`, import.meta.url), "utf8");
  assert.ok(contents.length > 100, `${file} should not be empty`);
}

const sampleAnalysis = analyzeNotebookNotes(sampleNotes, { mode: "lab" });
assert.equal(sampleAnalysis.status, "share-ready");
assert.ok(sampleAnalysis.score >= 80, "sample should be strong enough to demonstrate the workflow");
assert.ok(sampleAnalysis.cells.length >= 4, "sample should produce a cell map");
assert.equal(sampleAnalysis.missing.length, 0, "sample should satisfy all checklist items");

const riskyDraft = `Cell 2: Fit model
Data: /Users/me/private/raw.csv
Random train test split, bootstrap confidence interval
Output: figure.png
Conclusion: this proves the model is best.`;
const riskyAnalysis = analyzeNotebookNotes(riskyDraft, { mode: "paper" });
assert.ok(riskyAnalysis.score < sampleAnalysis.score, "risky draft should score lower than the sample");
assert.ok(riskyAnalysis.risks.some((risk) => risk.key === "local-path"), "local paths should be flagged");
assert.ok(riskyAnalysis.risks.some((risk) => risk.key === "missing-seed"), "randomness without seed should be flagged");

const emptyAnalysis = analyzeNotebookNotes("", { mode: "lab" });
assert.equal(emptyAnalysis.status, "rebuild-needed", "empty notes should not reuse the sample score");
assert.equal(emptyAnalysis.cells[0].tags.length, 0, "empty notes should still have a renderable cell map");
assert.ok(buildMarkdownReport(emptyAnalysis).includes("Empty draft"), "empty notes should export safely");

const cells = segmentCells("Cell 3: output\nSaved table\nCell 1: setup\nSeed: 7");
assert.equal(cells.length, 2, "explicit cell headings should split notes");
assert.ok(
  analyzeNotebookNotes("Cell 3: output\nSaved table\nCell 1: setup\nSeed: 7").risks.some(
    (risk) => risk.key === "cell-order"
  ),
  "out-of-order cells should be flagged"
);

const markdown = buildMarkdownReport(sampleAnalysis);
assert.ok(markdown.includes("# Repro Notebook Card"), "markdown title should be present");
assert.ok(markdown.includes("## Cell map"), "markdown should include the cell map");
assert.ok(markdown.includes("does not verify code execution"), "markdown should include the caution note");

const fixPlan = buildFixPlan(riskyAnalysis);
assert.ok(fixPlan.includes("# Notebook Rerun Fix Plan"), "fix plan title should be present");
assert.ok(fixPlan.includes("## Priority gaps"), "fix plan should include missing checklist work");
assert.ok(fixPlan.includes("## Risk checks"), "fix plan should include risk remediation");
assert.ok(fixPlan.includes("Random step without a visible seed"), "fix plan should carry risk labels");
assert.ok(fixPlan.includes("Cell 2"), "fix plan should include rerun order");

const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
assert.ok(html.includes('id="notes-input"'), "page should expose the main notes input");
assert.ok(html.includes('id="copy-fix-plan"'), "page should expose the fix plan copy action");
assert.ok(html.includes('type="module"'), "page should load as an ES module app");

console.log("Smoke test passed: parser, risks, markdown export, and static files are present.");

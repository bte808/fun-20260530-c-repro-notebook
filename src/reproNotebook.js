export const sampleNotes = `Notebook: enzyme-rate mini lab
Goal: compare linear and log fits for synthetic enzyme-rate measurements.
Data: demo/enzyme_rates_synthetic.csv, generated example data, n=42, columns temp_c, ph, rate.
Environment: Python 3.12; pandas==2.2.3; numpy==2.2.6; scipy==1.15.3; matplotlib==3.10.1.

Cell 1 - Load and inspect
- Read demo/enzyme_rates_synthetic.csv
- Check missing values and units; no rows excluded.

Cell 2 - Configure analysis
- Parameters: alpha=0.05; train split=0.8; model candidates=linear, log-linear.
- Random seed: 20260530 for the split and bootstrap.

Cell 3 - Fit and compare
- Fit both models and compute residual RMSE.
- Output: figures/residuals_demo.png and tables/model_summary_demo.csv.

Cell 4 - Interpretation notes
- Assumption: demo rates are independent measurements.
- Limitation: synthetic data only; do not cite as a real biological result.
- Result to verify: log-linear fit has lower RMSE in the demo sample.`;

const CHECK_DEFINITIONS = [
  {
    key: "goal",
    label: "Research question or goal is explicit",
    category: "Scope",
    detect: /(^|\b)(goal|question|hypothesis|aim|objective|compare|estimate|measure)\b/i,
    fix: "Add one line that states what the notebook is trying to answer."
  },
  {
    key: "data",
    label: "Data source and sample shape are named",
    category: "Evidence",
    detect: /(^|\b)(data|dataset|source|csv|tsv|xlsx|json|parquet|n\s*=|rows|columns)\b/i,
    fix: "Name the dataset, whether it is real or synthetic, and the row or column shape."
  },
  {
    key: "environment",
    label: "Runtime and package versions are captured",
    category: "Environment",
    detect: /(python|r version|node|julia|package|packages|requirements|environment|conda|pip|sessioninfo|==\d|\b\d+\.\d+\.\d+)/i,
    fix: "Record the runtime and key package versions before sharing results."
  },
  {
    key: "seed",
    label: "Randomness is controlled when needed",
    category: "Execution",
    detect: /(random seed|seed\s*[:=]|random_state|rng|np\.random|set\.seed|bootstrap seed)/i,
    fix: "Add a seed for splits, sampling, bootstrap, simulation, or other random steps."
  },
  {
    key: "parameters",
    label: "Important parameters are visible",
    category: "Execution",
    detect: /(parameter|params|threshold|alpha|beta|cutoff|split|k\s*=|n\s*=|window|model candidates|config)/i,
    fix: "Collect key thresholds, model choices, and sample sizes in a short parameter block."
  },
  {
    key: "outputs",
    label: "Outputs and artifacts are saved or named",
    category: "Output",
    detect: /(output|artifact|figure|plot|table|saved|export|\.png|\.svg|\.pdf|\.csv|\.md|result)/i,
    fix: "Name the figure, table, report, or result file that proves the run completed."
  },
  {
    key: "assumptions",
    label: "Assumptions or limitations are written down",
    category: "Interpretation",
    detect: /(assumption|limitation|caveat|threat|bias|exclude|excluded|missing|known issue|todo|synthetic|not cite)/i,
    fix: "Write the main assumption or caveat so readers do not over-trust the result."
  }
];

const RISK_RULES = [
  {
    key: "local-path",
    label: "Hard-coded local path",
    severity: "high",
    detect: /(\/Users\/|\/home\/|\/Volumes\/|C:\\\\|~\/|file:\/\/)/i,
    advice: "Replace machine-specific paths with project-relative paths or a data directory note."
  },
  {
    key: "manual-step",
    label: "Manual or hidden state step",
    severity: "medium",
    detect: /(manual|by hand|interactive|clicked|changed outside|copied from screen|hidden state|cached|rerun)/i,
    advice: "Turn manual state into a named input, parameter, or explicit verification note."
  },
  {
    key: "private-data",
    label: "Possible private or unshareable data",
    severity: "high",
    detect: /(private|confidential|personal|student id|patient|token|secret|api key|password)/i,
    advice: "Do not publish private data; replace it with a synthetic or authorized sample."
  },
  {
    key: "unsupported-claim",
    label: "Result claim may need evidence",
    severity: "medium",
    detect: /(proves|significant|best|causes|therefore|conclude|conclusion|result to verify)/i,
    advice: "Attach the exact table, statistic, or figure that supports the claim."
  }
];

const RANDOMNESS_RE = /(random|shuffle|sample|bootstrap|simulation|simulate|train|test split|cross.?validation|monte carlo)/i;
const CELL_MARKER_RE = /^(?:#{1,6}\s*)?(?:cell|step|section|in\s*\[?(\d+)\]?|code\s*cell)\s*(\d+)?\s*[:.)-]?\s*(.*)$/i;

function splitLines(text) {
  return String(text || "")
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

function getCellMarker(line) {
  const match = line.match(CELL_MARKER_RE);
  if (!match) return null;
  const number = Number(match[1] || match[2] || NaN);
  const title = (match[3] || line).replace(/^[-:.)\s]+/, "").trim();
  return {
    number: Number.isFinite(number) ? number : null,
    title: title || line
  };
}

export function segmentCells(text) {
  const lines = splitLines(text);
  const cells = [];
  let current = null;

  for (const line of lines) {
    const marker = getCellMarker(line);
    if (marker) {
      current = {
        id: marker.number ? `Cell ${marker.number}` : `Cell ${cells.length + 1}`,
        number: marker.number,
        title: marker.title,
        lines: []
      };
      cells.push(current);
      continue;
    }
    if (!current) {
      current = {
        id: "Notebook notes",
        number: null,
        title: "Overview",
        lines: []
      };
      cells.push(current);
    }
    current.lines.push(line.replace(/^[-*]\s*/, ""));
  }

  if (cells.length === 0) {
    return [
      {
        id: "Notebook notes",
        number: null,
        title: "Empty draft",
        lines: [],
        body: "",
        tags: []
      }
    ];
  }

  return cells.map((cell) => {
    const body = cell.lines.join("\n");
    return {
      ...cell,
      body,
      tags: detectCellTags(body)
    };
  });
}

function detectCellTags(body) {
  const tags = [];
  const patterns = [
    ["data", /data|dataset|csv|xlsx|json|parquet|load|read/i],
    ["setup", /environment|package|import|seed|parameter|config|alpha|threshold/i],
    ["analysis", /fit|model|compute|test|regression|compare|estimate|normalize|filter/i],
    ["output", /output|figure|plot|table|save|export|result|\.png|\.csv|\.pdf/i],
    ["interpretation", /assumption|limitation|conclusion|interpret|caveat|verify/i]
  ];
  for (const [tag, pattern] of patterns) {
    if (pattern.test(body)) tags.push(tag);
  }
  return tags;
}

function detectExecutionOrderRisk(cells) {
  const numbered = cells.map((cell) => cell.number).filter((number) => Number.isFinite(number));
  if (numbered.length < 2) return null;
  for (let index = 1; index < numbered.length; index += 1) {
    if (numbered[index] < numbered[index - 1]) {
      return {
        key: "cell-order",
        label: "Cell numbers appear out of order",
        severity: "medium",
        evidence: `Saw cell ${numbered[index - 1]} before cell ${numbered[index]}.`,
        advice: "Run notebooks top to bottom before using their results."
      };
    }
  }
  return null;
}

function uniqueByKey(items) {
  const seen = new Set();
  return items.filter((item) => {
    const key = `${item.key}:${item.evidence || ""}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function makeEvidence(text, pattern) {
  const line = splitLines(text).find((candidate) => pattern.test(candidate));
  if (!line) return "";
  return line.length > 140 ? `${line.slice(0, 137)}...` : line;
}

export function analyzeNotebookNotes(text, options = {}) {
  const mode = options.mode || "lab";
  const sourceText = String(text || "").trim();
  const cells = segmentCells(sourceText);
  const checklist = CHECK_DEFINITIONS.map((definition) => {
    const passed = definition.detect.test(sourceText);
    return {
      key: definition.key,
      label: definition.label,
      category: definition.category,
      status: passed ? "ready" : "missing",
      evidence: passed ? makeEvidence(sourceText, definition.detect) : "",
      fix: definition.fix
    };
  });

  const risks = [];
  for (const rule of RISK_RULES) {
    for (const line of splitLines(sourceText)) {
      if (rule.detect.test(line)) {
        risks.push({
          key: rule.key,
          label: rule.label,
          severity: rule.severity,
          evidence: line.length > 140 ? `${line.slice(0, 137)}...` : line,
          advice: rule.advice
        });
      }
    }
  }

  const hasRandomness = RANDOMNESS_RE.test(sourceText);
  const hasSeed = checklist.find((item) => item.key === "seed")?.status === "ready";
  if (hasRandomness && !hasSeed) {
    risks.push({
      key: "missing-seed",
      label: "Random step without a visible seed",
      severity: "high",
      evidence: makeEvidence(sourceText, RANDOMNESS_RE),
      advice: "Add a fixed seed or state why randomness does not affect the result."
    });
  }

  if (sourceText.length > 0 && cells.length < 2) {
    risks.push({
      key: "no-cell-map",
      label: "Notebook steps are not separated",
      severity: "low",
      evidence: "Only one note block was detected.",
      advice: "Add Cell or Step headings so a reader can rerun the workflow in order."
    });
  }

  const orderRisk = detectExecutionOrderRisk(cells);
  if (orderRisk) risks.push(orderRisk);

  const missing = checklist.filter((item) => item.status === "missing");
  const ready = checklist.filter((item) => item.status === "ready");
  const uniqueRisks = uniqueByKey(risks);
  const modeAdjustment = mode === "quick" ? 6 : mode === "paper" ? -4 : 0;
  const baseScore = Math.round((ready.length / checklist.length) * 100);
  const riskPenalty = uniqueRisks.reduce((total, risk) => {
    if (risk.severity === "high") return total + 12;
    if (risk.severity === "medium") return total + 7;
    return total + 3;
  }, 0);
  const score = Math.max(0, Math.min(100, baseScore - riskPenalty + modeAdjustment));
  const status =
    score >= 82 && uniqueRisks.filter((risk) => risk.severity === "high").length === 0
      ? "share-ready"
      : score >= 58
        ? "needs-notes"
        : "rebuild-needed";

  return {
    mode,
    score,
    status,
    summary: summarize(status, missing.length, uniqueRisks.length),
    cells,
    checklist,
    risks: uniqueRisks,
    missing,
    ready
  };
}

function summarize(status, missingCount, riskCount) {
  if (status === "share-ready") {
    return "The run notes contain enough context for a careful first rerun.";
  }
  if (status === "needs-notes") {
    return `${missingCount} checklist item(s) and ${riskCount} risk note(s) need attention before sharing.`;
  }
  return "The notebook needs more provenance, setup, or output evidence before readers can trust a rerun.";
}

function statusLabel(status) {
  return {
    "share-ready": "Share-ready draft",
    "needs-notes": "Needs notes",
    "rebuild-needed": "Rebuild before sharing"
  }[status] || status;
}

export function buildMarkdownReport(analysis) {
  const lines = [
    "# Repro Notebook Card",
    "",
    `Status: ${statusLabel(analysis.status)}`,
    `Score: ${analysis.score}/100`,
    `Review mode: ${analysis.mode}`,
    "",
    "## What looks ready",
    ...(analysis.ready.length
      ? analysis.ready.map((item) => `- ${item.label}${item.evidence ? `: ${item.evidence}` : ""}`)
      : ["- Nothing is ready yet."]),
    "",
    "## Gaps to fix",
    ...(analysis.missing.length
      ? analysis.missing.map((item) => `- ${item.label}: ${item.fix}`)
      : ["- No missing checklist items detected."]),
    "",
    "## Risk notes",
    ...(analysis.risks.length
      ? analysis.risks.map((risk) => `- [${risk.severity}] ${risk.label}: ${risk.advice}`)
      : ["- No reproducibility risks detected by this helper."]),
    "",
    "## Cell map",
    ...analysis.cells.map((cell) => {
      const tags = cell.tags.length ? cell.tags.join(", ") : "untagged";
      const detail = cell.body ? cell.body.replace(/\n/g, " / ").slice(0, 180) : "No body text.";
      return `- ${cell.id} - ${cell.title} (${tags}): ${detail}`;
    }),
    "",
    "Note: This is a study and research workflow aid. It does not verify code execution, data rights, or scientific conclusions."
  ];
  return lines.join("\n");
}

function rerunLines(analysis) {
  return analysis.cells.map((cell) => {
    const tags = cell.tags.length ? cell.tags.join(", ") : "untagged";
    return `- ${cell.id}: ${cell.title} (${tags})`;
  });
}

export function buildFixPlan(analysis) {
  const lines = [
    "# Notebook Rerun Fix Plan",
    "",
    `Status: ${statusLabel(analysis.status)}`,
    `Score: ${analysis.score}/100`,
    `Review mode: ${analysis.mode}`,
    "",
    "## Priority gaps",
    ...(analysis.missing.length
      ? analysis.missing.map((item) => `- ${item.label}: ${item.fix}`)
      : ["- No missing checklist items detected. Keep the current provenance notes visible."]),
    "",
    "## Risk checks",
    ...(analysis.risks.length
      ? analysis.risks.map(
          (risk) => `- [${risk.severity}] ${risk.label}: ${risk.advice} Evidence: ${risk.evidence}`
        )
      : ["- No reproducibility risks detected by this helper."]),
    "",
    "## Rerun order",
    ...rerunLines(analysis),
    "",
    "Use this plan before sharing the notebook card or asking someone else to rerun the work."
  ];
  return lines.join("\n");
}

export function downloadFilename(prefix = "repro-notebook-card") {
  const date = new Date().toISOString().slice(0, 10);
  return `${prefix}-${date}.md`;
}

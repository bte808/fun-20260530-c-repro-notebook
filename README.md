# Repro Notebook Card

Repro Notebook Card is a local-first academic helper for turning rough notebook or analysis-run notes into a reproducibility card. Paste notes from a Jupyter, R, Julia, or class lab notebook; the app scores the notes, flags risky gaps, builds a cell map, and exports a Markdown checklist.

It is useful for students, teaching assistants, lab groups, and paper-reading groups that want to make a notebook easier to rerun before sharing it. It is not a code runner and it does not verify scientific conclusions, citations, data rights, or package behavior.

## Live demo

Try it in the browser: <https://bte808.github.io/fun-20260530-c-repro-notebook/>

## Why this exists

Notebook workflows are easy to understand while you are working, but hard to rerun later when the data source, package versions, random seed, or output files are only implicit. This tool gives the notebook a small "handoff card" so another reader can see what is ready and what needs evidence.

The 2026-05-30 C-track idea was inspired by recent public discussion around reproducible computational notebooks and research software hygiene, including:

- [`ReproduceMeGit: Assessing the reproducibility of Jupyter notebooks in GitHub repositories`](https://arxiv.org/abs/2603.22726) on arXiv.
- Public Jupyter/reproducible-research guidance and notebook quality discussions, used only as workflow context.

Only the workflow idea was borrowed. The code, design, sample text, and copy in this repository are original.

## What it can do

- Parse pasted notebook/run notes into an ordered cell map.
- Check for a clear goal, data source, environment, random seed, parameters, outputs, and assumptions.
- Flag common reproducibility risks such as hard-coded local paths, private data hints, manual hidden state, unsupported claims, missing seeds, and out-of-order cell numbers.
- Generate a Markdown "Repro Notebook Card" for copying or downloading.
- Generate a shorter "Notebook Rerun Fix Plan" for handing specific cleanup work to a teammate.
- Save the draft locally in the browser so a refresh does not lose work.

## Learning and research scenarios

- Before submitting a course lab notebook.
- Before sending a notebook to a teammate.
- While reading a paper's companion notebook and writing a rerun plan.
- During a thesis or seminar project when results need a simple provenance checklist.

## Why it is effective

The app does not try to be authoritative. It makes hidden assumptions visible, keeps the checklist short, and produces a portable Markdown card that can sit beside a notebook, README, or lab record. The default sample is synthetic and labeled as such.

## Run locally

```bash
python3 -m http.server 5197 --bind localhost
```

Then open:

```text
http://localhost:5197/index.html
```

No install, account, key, server API, or external data is required.

## Validate

```bash
npm test
npm run check
```

`npm run check` runs the parser smoke test and `git diff --check`.

## Core use

1. Paste notebook or run notes.
2. Choose `Quick`, `Lab`, or `Paper` review mode.
3. Read the score, checklist, risks, and cell map.
4. Copy the fix plan when the notebook needs focused cleanup.
5. Copy or download the Markdown card.
6. Fix the notebook notes and review again.

## Limits

- The analysis is heuristic and only reads the pasted text.
- It cannot execute notebook cells or verify data files.
- It must not be used to invent citations, fabricate data provenance, or claim a result is valid.
- Example notes and example data names are synthetic.

## Possible extensions

- Import `.ipynb` JSON directly in the browser.
- Add a rubric editor for course-specific lab requirements.
- Export a GitHub issue template for reproducibility fixes.
- Add a small table view for multiple notebooks in one project.

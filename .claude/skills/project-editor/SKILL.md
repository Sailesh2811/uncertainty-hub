---
name: project-editor
description: Fix or improve one Quantum Codebook project at /projects/:slug. Part A covers the 23 guided projects - the lab (components/projects/*Lab.jsx), the brief and code track (backend/content/projects/<slug>.json, with its checks in lib/projectWorkspaces/<slug>.js), layout and navigation, a content rewrite in the lesson voice, and for intermediate and above a level-up (deeper maths, harder code track, richer lab, hardware realism). Part B covers the six research studios (cards 24 to 29 - components/research/*, lib/research/*, lib/researchWorkspaces.js), which stay open-ended exploration with no code track or grading, and are judged on reproducing the cited paper, honest models, verified citations and statistics. Use when the user says "fix project N", "work on the <name> project/studio", or asks to improve a project's or studio's lab, padding, navigation or content.
---

# Quantum Codebook Project Editor

You are fixing one guided project so it teaches clearly, stays technically
correct, and its lab feels like operating a real instrument. Seven projects
have been done this way. Use them as references:

- **Beginner layout and voice:** QRNG (`QRNGLab.jsx`) and Bell / CHSH
  (`BellLab.jsx`, `lib/quantum/bell.js`). Read these before any project.
- **A lab that runs the protocol instead of asserting it:** Teleportation
  (`TeleportLab.jsx`, `lib/quantum/teleportation.js`) and BB84
  (`BB84Lab.jsx`, `lib/quantum/bb84.js`).
- **The intermediate standard:** QAOA Max-Cut (`QAOALab.jsx`,
  `lib/quantum/qaoa.js`, and its brief). Read it before any project from 7 on.

The path-scoped rule `.claude/rules/project-workspaces.md` holds the facts
(file layout, shared page, class names, text traps). This skill is the method.

**Two parts.** Projects 1 to 23 are guided projects: Part A (sections 0 to 9).
Cards 24 to 29 are research studios: Part B (sections 10 to 18). Part B reuses
Part A's habits (read first, audit, numerics first, run the numbers, tokens,
screenshots, report) and says where it differs. Read Part A once even when the
job is a studio.

---

# Part A: guided projects (1 to 23)

## 0. Which project is "project N"

The user numbers projects in the order of `pages/Projects.jsx`:

| # | slug | lab | level | status |
|---|------|-----|-------|--------|
| 1 | quantum-random-number-generator | QRNGLab | beginner | done |
| 2 | bell-state-entanglement-chsh | BellLab | beginner | done |
| 3 | grovers-search-unstructured-database | GroverLab | beginner | done |
| 4 | deutsch-jozsa-bernstein-vazirani | OracleLab | beginner | done |
| 5 | quantum-teleportation-protocol | TeleportLab | beginner | done |
| 6 | bb84-quantum-key-distribution | BB84Lab | beginner | done |
| 7 | statevector-simulator-from-scratch | SimulatorBuildLab | beginner | done |
| 8 | qaoa-maxcut-network-partitioning | QAOALab | intermediate | done (levelled up) |
| 9 | vqe-ground-state-chemistry | VQELab | intermediate | done (levelled up) |
| 10 | quantum-kernel-svm | QKernelLab | intermediate | done (levelled up) |
| 11 | shor-factoring-rsa | ShorLab | intermediate | done (levelled up) |
| 12 | quantum-phase-estimation-chemistry | QPELab | intermediate | done (levelled up) |
| 13 | portfolio-optimization-quantum-finance | QPFinanceLab | intermediate | done (levelled up) |
| 14 | quantum-state-tomography | TomographyLab | intermediate | done (levelled up) |
| 15 | ramsey-magnetometer | MagnetometerLab | intermediate | done (levelled up) |
| 16 | surface-code-logical-qubit | SurfaceCodeLab | advanced | done (levelled up) |
| 17 | error-mitigation-zne-pec | ErrorMitigationLab | advanced | done (levelled up) |
| 18 | quantum-gan-financial-distributions | QGANLab | advanced | done (levelled up) |
| 19 | hhl-linear-systems | HHLLab | advanced | done (levelled up) |
| 20 | barren-plateaus-trainability | BarrenPlateauLab | research | done (levelled up) |
| 21 | qaoa-logistics-scheduling | QAOALogisticsLab | advanced | done (levelled up) |
| 22 | transpile-and-run-on-ibm | TranspileRunLab | advanced | done (levelled up) |
| 23 | cluster-state-mbqc | MbqcLab | advanced | done (levelled up) |

Cards 24 to 29 are research studios, a different format: see Part B and its
own status table in section 10.

**When you finish a project, mark it done in this table.** Also verify the
order against `Projects.jsx` if the user's number does not match a title.

The user works one project at a time: finish it fully (tests, Python runs,
screenshots), report, and wait for "go" before the next.

---

## 1. Read before you change anything

Read all of these in full. You cannot judge a lab against a brief you have not
read, or check a formula against code you skimmed.

1. The brief: `backend/content/projects/<slug>.json`, including every
   code-track `code` and `solution`, and its checks,
   `frontend/src/lib/projectWorkspaces/<slug>.js` (one `validate` per code
   step, in order).
2. The lab: `frontend/src/components/projects/<Name>Lab.jsx`, and any
   `lib/quantum/*` module it imports, and its test if one exists. If a module
   already exists for the topic (as `teleportation.js` did), check who else
   imports it: extend it, never change what its other users rely on.
3. The reference labs listed at the top, if you have not read them this session.
4. The lesson voice: the "Lesson Writing Standard" in the root `CLAUDE.md`
   and in `.claude/rules/lesson-content.md`. It applies to project text too.

Then look at the page before and after (section 7). Screenshot it first; the
user's complaints ("padding", "navigation") are easiest to confirm by eye.

---

## 2. Audit: write down what is wrong before fixing it

Check each of these and keep a list. It becomes your report.

- **Does the lab do what the project promises?** Compare the title, the
  steps and the code track with what the lab can actually do. This is the
  most important finding a project can have, so look for it first. Past
  findings: Bell had no CHSH game; the teleport lab drew random bits and
  copied Alice's probabilities onto Bob's side, so nothing was teleported;
  BB84 showed one number with no bases or sifting, and "kept" as secret the
  very bits it had compared in public.
- **Run the numbers; do not trust them.** Execute the brief's own code with
  the backend venv (section 5) before believing any number in it. QAOA's
  "good angles" gave an expected cut of 2.52 where random guessing gives 2.5,
  so its final histogram was noise while the text said the best cut
  dominated. Expected outputs have been wrong in both directions (QAOA said
  "3.0 to 3.5" for a value that is exactly 3.75).
- **Do the lab and the code share one convention?** Same angle meaning, same
  qubit order, same sign. A value found in one must give the same result in
  the other. Check it by computing the same quantity both ways, not by
  reading: QAOA's lab used e^{-iγC} while the code used rzz(2γ), which differ
  by a sign and a factor of 2. Write the convention in a comment at the top
  of the numerics module and the brief.
- **Is every claim true?** Check each formula, number and probability by hand,
  and each claim about what the lab shows against its code. Past findings:
  "puts a qubit halfway between 0 and 1"; "the detector is biased" over code
  that simulates a miscalibrated gate; S "drops back toward 2" when it falls
  toward 0; "the bits are random, which is why no-cloning holds" (the
  original being destroyed is why); a display of probabilities that cannot
  show the Z correction it claims to demonstrate.
- **Do the validators match the goals?** A goal asking for a function the code
  never defines; a success message saying "project done" before the last
  step; a regex that matches the starter's own commented-out hint line, so
  the check passes before the student writes anything (use `live()`,
  section 5).
- **Missing misconceptions.** If the topic has a famous wrong idea, the brief
  or lab must address it plainly: entanglement sends signals; QKD prevents
  eavesdropping (it detects it, and needs an authenticated classical
  channel); a small QAOA demo shows quantum advantage (random guessing and
  Goemans–Williamson are the honest baselines).
- **Layout.** Clipped elements, controls far from the chart they change, a
  long scroll with no way to tell where you are, anything overflowing on a
  390px phone.
- **Tokens.** Raw hex fallbacks such as `var(--danger, #CE8C79)`, and hue used
  for category (danger red for "group B").

---

## 3. Rebuild the lab as an instrument

Use the QRNG/Bell pattern. The shared classes are listed in the rule file.

1. **Numerics first, in `lib/quantum/<topic>.js`**, with a test that pins the
   physics against hand-computed values and against numbers Qiskit printed
   for the same circuit. Accept an `rng` parameter so tests can pass a seeded
   generator (`bell.test.js` has a tiny `mulberry32`). Compute results from
   the physics (amplitudes, the simulator), never from a table of the answer.
   Get this green before writing any UI.
2. **The console** sits at the top: name and status lamps, a one-sentence goal,
   the display (a big readout on the left, the main chart on the right) and
   the transport (the slider and the run buttons). If the lab has two modes,
   the display and transport follow the open module (Bell does this).
3. **Modules** hold the settings, one mounted at a time, behind `role="tab"`
   buttons that tick off as `.is-done`, with Back/Next in the footer. Keep
   module count honest: two or three good modules beat six thin ones.
4. **A coach line** names the single next action, computed from the current
   state, not from a script, so it stays right when the student goes out of
   order. Give it at most one action button plus at most one "Open <module>"
   button. The action must do exactly what its label says **in every state
   that shows it**: BB84's "Check 25% of the key" did nothing when the sample
   was already 25%, so that state needs a different action. Every text branch
   must be true for every state that reaches it: "switching off X breaks the
   runs where m1 = 1" is false on |+⟩, so compute which outcomes fail.
5. **Throw stale results away.** Any change to the device clears the data it
   produced. Analysis settings (a sample fraction) need not.
6. **Draw circuits as circuits.** Wires, gates as boxes, controls as dots
   joined to their targets, measurement boxes, classical bits as double
   lines. Switched-off gates are dashed, not hidden. SVG with a fixed viewBox,
   a `min-width` and horizontal scroll on phones, never shrunk below legible.
7. **Tokens only.** No raw hex. Check a token exists before using it
   (`grep -c "^\s*--name:" index.css`). Hue carries meaning: success for
   "passed/ok", danger for failure or negative values, warning for "busy" or
   an active threat, the level colour for data. Two categories (two groups
   of nodes) differ by shape or fill, not by hue. A box whose claim is true
   either way (the teleport no-signalling note) stays neutral.
8. Add the lab's own CSS as one commented block in
   `components/projects/labs.css` (route-scoped; `index.css` is the global
   layer only, see CLAUDE.md), inserted just above the
   `Research workspace (ResearchWorkspace.jsx + components/research/*)`
   banner. Give it its own prefix (`tele-`, `bb84-`, `mc-`, `jss-`). Reuse `.qrng-*`, `.bell-*`, `.oracle-*`
   classes rather than copying them. Before changing an existing class,
   grep the other labs: `qaoa-*` is shared with the logistics lab.

---

## 4. Intermediate and above: raise the level

The user asked for projects 7 to 12 (and later ones) to be a real step up
from the beginner track, in all four of these ways. QAOA is the worked
example of each.

- **Deeper maths.** Steps carry derivations, not just descriptions: the
  Hamiltonian and how it relates to the quantity asked for; a closed-form
  result where one exists (QAOA's p = 1 formula), checked by hand with the
  real numbers and pinned in a test against the simulator on several inputs;
  symmetries and periods of the landscape; error scaling (σ/√shots); what a
  noise model predicts, and why it is only a model.
- **Harder code track.** The student writes whole functions with docstrings
  and signatures given, not one-line TODOs: brute force plus a baseline, their
  own simulator checked against Qiskit, an optimiser loop, a statistical
  summary, a hardware run. The starter's functions return placeholder values
  (`return 0.0`) so the script still runs and the check can name what is
  missing. Checks compare **numbers with tolerances**, and recognise the
  classic wrong answer (QAOA's check spots the opposite phase sign by its
  value, 2.433651). Each step prints the lines its check parses.
- **Richer lab.** Expose real trade-offs the student can explore: a landscape
  to click, depth against quality, shots against error bars, device
  connectivity and error rates, a sweep that finds the best setting for that
  device. Let the student build their own input (a graph, a state).
- **Hardware realism.** Count what the circuit costs (two-qubit gates after
  routing, SWAPs) and cross-check the count against Qiskit's `transpile` for
  one case. Add noise (gate and readout error) and state the model plainly.
  Compare the model with an Aer noise-model run in the code track, and say
  which way the model errs. Always show the random-guessing or classical
  baseline next to the quantum number, and say honestly whether any
  advantage is known.

Raise `estimate` to match (QAOA went from 40 to 55 minutes to 60 to 80).

---

## 5. Rewrite the brief, and run it

Edit `backend/content/projects/<slug>.json` in place, and the checks in
`lib/projectWorkspaces/<slug>.js` to match any code step you change. Do not
change the slug or the object's shape, and keep prose out of the checks
module: the brief is served only to accounts that have the project.

- **Summary:** what the student builds, the exact idea, and why it matters,
  in short sentences. No hype.
- **Objectives:** 5 to 7 things the student can do by the end, each concrete
  and checkable.
- **Steps:** about 7 (8 is fine at intermediate). Each gives the exact idea
  first, defines every term where it first matters, and ends with what to do
  and what to look for. Add `workbench: 'lab'` or `'code'` to every step that
  is done in a panel. Give a computation a worked example with the real
  numbers.
- **Stable labels.** If the lab calls an angle `a′` and the code calls it `ap`,
  say both once, then keep to one. Do not let two things share a letter
  (Bell's answers are `A`, `B` because `a`, `b` are the settings).
- **Code track:** fix goals, hints and messages; keep `code`/`solution`
  behaviour unless it is wrong. A success message says "Project done" only on
  the last step.
- **Challenges** must be correct and doable; give the number to expect where
  there is one, and check it.
- **Expected output** says exactly what each code step prints, **with numbers
  copied from a real run**, never estimated.
- No em dash anywhere a reader sees, including lab strings and data blurbs in
  `lib/quantum/*`. Check with `grep -c "—"` on the brief and read the lab's
  hits one by one (comments may keep them).
- Mind the maths parser: no `SNAKE_CASE` identifiers in `summary`,
  `objectives`, `steps[].body`, `goal`, `challenges` or `expectedOutput`.
  Put identifiers in `hint` and messages, which are plain text.

**Validators read only live lines.** Starters carry the missing lines as
comments, and a regex over the raw code matches them. Put this at the top of
the brief and use it in every validator that inspects code:

```js
const live = (code) => code.split('\n').filter((line) => !line.trim().startsWith('#')).join('\n')
// validate: ({ code: source, stdout, stderr }) => { ... const code = live(source) ... }
```

**A program that only prints the expected lines must fail.** The validators
receive the code, not just stdout, so every step must also require, in the
live code, each function it asks the student to write, with a body that is
not the starter's placeholder. All five capstones built in 2026-10 shipped
without this, and a `print()` of the expected output passed every step. Test
it: run a print-only copy of each solution's output through every validator.

For long shared code (a graph, a header reused by later steps), build the
Python strings from JS constants in the brief so the steps cannot drift apart.

**Run every starter and every solution** with the backend's Python (it has
Qiskit, Aer, SciPy and matplotlib; a bare `python` does not):

1. In the scratchpad, copy the brief to `brief.mjs` and dump the track:
   `node -e "import('./brief.mjs').then(({default:b})=>{const fs=require('fs');b.codeTrack.forEach((s,i)=>{fs.writeFileSync('code'+i+'.py',s.code);fs.writeFileSync('sol'+i+'.py',s.solution)})})"`
2. Run each with `"/c/Users/janak/quantum codebook/backend/venv/Scripts/python.exe"`
   and `MPLBACKEND=Agg`, saving stdout to `<name>.out`.
3. Feed each output back to its validator in Node (`imageCount: 1` for
   solutions that plot). Every solution must pass; every starter must fail
   with the message that names what is actually missing.
4. Time the solutions. The runner kills code after **30 s**
   (`TIMEOUT_SECONDS` in `backend/app/routes/execute.py`); keep each under
   about 8 s locally. Building a Qiskit circuit per optimiser evaluation is
   slow (15 s for QAOA); a NumPy simulator the student writes is fast and
   better teaching. Git Bash has no `time` or `bc`; time with a Python
   `subprocess` loop.

Seed everything (`default_rng(seed)`, `seed_simulator`, `seed_transpiler`) so
the expected output is reproducible.

A Bash heredoc whose body has an apostrophe inside a quoted string (for
example `Google's` in JS) can fail to parse in this harness. Write such
content with the Write tool and apply it with a short Python script.

**Editing traps.** Write longer edits with the Write/Edit tools or a Python
script file in the scratchpad. In a Python heredoc, `'\\n'` becomes a real
newline in the output file and `\\'` becomes `'`: for JS strings that contain
`\n` or `\'`, use the Edit tool. Inline `python -c` and bash `${var/…}`
substitution mangle quotes. Never bulk-edit with PowerShell
`Get-Content`/`Set-Content` (it corrupts UTF-8). Write CSS with
`newline=''` so `index.css` keeps its LF endings.

---

## 6. Tests

- **Numerics:** `lib/quantum/<topic>.test.js`, pure logic, seeded RNG. Pin
  hand values, Qiskit values, formula against simulator, symmetries, and
  anything a routing or noise model claims (for example, 19 CNOTs for the
  5-ring on a line, whatever order the edges are listed in).
- **Lab:** `components/projects/<Name>Lab.test.jsx` with the
  `@vitest-environment jsdom` docblock. Cover: it renders; the key result;
  stale data is cleared on change; each coach button does what it says; each
  module opens from its tab. Helpers that have worked:

  ```js
  const openModule = (name) => click(screen.getByRole('tab', { name: new RegExp(name) }))
  const coachButton = (name) => within(document.querySelector('.qrng-coach'))
    .getByRole('button', { name: new RegExp(`^${name}`) })
  ```

  Scope coach queries with `within`: a coach button often has the same label
  as a transport button. Text that appears in both the coach and a chart hint
  needs a container query, not `getByText`. If the lab animates with
  `requestAnimationFrame`, drive it by hand as `QRNGLab.test.jsx` does.
- If you restructure a lab that already has tests, update them to the new
  navigation. Keep every behaviour they checked.

From `frontend/`:

```
npx vitest run src/lib/quantum/<topic>.test.js src/components/projects/<Name>Lab.test.jsx
npx eslint <every file you touched>
npx vitest run            # full suite, with the dev server stopped
```

Lint traps: a plain function whose name starts with `use` is treated as a
hook (`rules-of-hooks`), so call helpers `applyX`, not `useX`. The React
Compiler rule fails a `useMemo` whose dependency list misses a value it
reads; add it.

Known noise: the chapter tests that mount every page (`*Chapter.test.jsx`,
"renders every page without an em dash") sit near the 5 s timeout and time
out when the machine is busy, a different set each run. If they fail, rerun
them alone before calling it a regression, and say so in the report.

---

## 7. Look at it

The Chrome extension is often not connected. Use headless Chrome through
Playwright instead:

1. Start the dev server in the background from `frontend/`:
   `npx vite --port 5199 --strictPort`. If the port is taken, an earlier
   server is still running and serving the same code; use it. The first
   screenshot after a cold start can time out; retake it.
2. Once per session, in the scratchpad: `npm init -y && npm i playwright-core`,
   then copy `scripts/shot-signed-in.mjs` from this skill folder there.
   Every route but the landing page is behind `RequireAuth` (the paywall), so
   the old `scripts/shot.mjs` now only reaches a sign-in redirect.
   `shot-signed-in.mjs` seeds a fake, unexpired Supabase session into
   localStorage, aborts every request to `*.supabase.co`, and answers `/api/**`
   from the local content files (lessons with answers stripped, project
   briefs, full entitlements). Nothing reaches the live project or the API.
3. `PAGE=projects/<slug> WAIT=.pw-title node shot-signed-in.mjs <name> <width> <height> <light|dark> "$(cat <name>.js)"`
   writes `<name>.png` and prints `OVERFLOW [scrollWidth, innerWidth]`. Write
   `PAGE` with no leading slash: Git Bash turns `/projects/...` into a Windows
   path. Lessons work too (`PAGE=lesson/<id>/practice`). Write the page script
   to a file with the Write tool rather than inline: bash mangles quotes and
   halves backslashes in heredocs. Set `CLIP='{"x":..,"y":..,"width":..,"height":..}'`
   for a close-up. Read the PNG to look at it.

Check at 1440×1000 and 390×844 (on a phone, click `.pw-pane-btn` index 1 to
show the workbench), in light and in dark: the app has had a dark theme since
2026-10 (PR #58), and track colours there are deliberately grey. Also look for
Greek letters in uppercased labels (`section-eyebrow`, `qrng-screen-label`):
CSS capitalises them, so ρ prints as Ρ (read as P), µ as M and τ as T. Wrap
the letter in `<span style={{ textTransform: 'none' }}>` or reword. On desktop
the lab scrolls inside `.qrng-lab` (`scrollTop`); on a phone the page
scrolls, so use `element.scrollIntoView()`. Look for clipped or wrapping
labels, labels running off the edge, stretched figures, overflow, maths
rendering, and copy that contradicts the picture ("brighter is better" on a
heatmap that is darker where it is better).

Do not use `chrome --headless --screenshot` at phone width: Chrome's minimum
window width makes a 390px page look overflowing when it is not.

When done, stop the server (`netstat -ano | grep ":5199 " | grep LISTENING`
then `taskkill //PID <pid> //F`). `TaskStop` on the shell does not kill Vite,
and the background task then reports "failed", which is expected.

---

## 8. Things you must not change without asking

- The slug, the brief's object shape, the title, or the lab's registry key.
- `pages/ProjectWorkspace.jsx`, unless the change is meant for all 23
  projects. If it is, say so in the report.
- Shared lesson styles (`chapters.css`), other projects' labs, and CSS
  classes another lab uses.
- What an existing `lib/quantum` module's other importers rely on.
- Files you did not create that show up as modified in `git status`. Someone
  else may be working on them. Mention them; leave them alone.
- Do not commit unless the user asks.

---

## 9. Report back

Keep it short, in this order:

1. **The biggest finding**, in one sentence (e.g. the lab did not implement
   the thing the project is named after; the "good" angles scored the same
   as random guessing).
2. **Lab:** what it is now and how a student moves through it.
3. **Content:** what was wrong or misleading, and what it says now. For an
   intermediate project, one line per level-up dimension.
4. **Things to know:** anything shared that changed for other projects, open
   concerns, test noise, other people's uncommitted files.
5. **Checks:** which tests and lint ran and their results; the Python runs
   (every solution passes, every starter fails, timings); screenshots
   described (not claimed) only if you actually took them.

Then update the status table in section 0.

---

# Part B: research studios (24 to 29)

A research studio is not a project with the steps taken out. A guided project
teaches the student to build a known thing and checks that they did. A studio
hands them a real research question and an instrument good enough to probe it,
and **never grades them**. There is no code track, no validator, no step to
tick, and that stays so: the user decided studios are open-ended exploration.
What replaces grading is honesty. Every number the studio shows must come from
the physics, carry its uncertainty, and say which model produced it, so that
what the researcher concludes in their notebook is actually true.

**Reference studio: 19, fault tolerance** (`SurfaceCodeStudio.jsx`,
`LatticeSurgeryPanel.jsx`, `lib/research/surfaceCode.js`,
`thresholdBench.js`, `latticeSurgery.js`, and their tests). Read it before
any other studio. It shows: Reproduce and Explore on one console; a sweep
runner in the lib (`createSweep`/`stepSweep`, per-point seeded streams keyed
by seed, d and p, so chunking never changes a result and every decoder sees
the same errors); stop rules by failure count or shot cap; Wilson bars and
hollow rule-of-three upper limits on a log axis; a crossing estimate with an
error; a quantity shown only once it has enough counts (Λ needs 10 failures
a side); a run log with Restore; CSV/JSON export and Copy for notebook; a
coach that reads the log; and a heuristic cost model with every assumption
printed beside it.

## 10. Which studio is "project N"

Same numbering as Part A (order of `pages/Projects.jsx`, the `researcher` group):

| # | slug | tools (workbench tabs) | numerics | status |
|---|------|------------------------|----------|--------|
| 24 | fault-tolerant-surface-code-lattice-surgery | SurfaceCodeStudio, LatticeSurgeryPanel | surfaceCode.js, blossom.js, latticeSurgery.js, thresholdBench.js | done (studio standard) |
| 25 | random-circuit-sampling-xeb | RCSXEBStudio, PorterThomasLab | rcsXeb.js, xebBench.js | done (studio standard) |
| 26 | qldpc-low-overhead-decoding | QLDPCStudio, OverheadLab | qldpc.js, qldpcBench.js | done (studio standard) |
| 27 | utility-scale-trotter-pec | TrotterIsingLab, ErrorMitigationStudio | errorMitigation.js, mitigationBench.js | done (studio standard) |
| 28 | provable-quantum-kernel-speedup | ProvableKernelStudio, GeneralizationLab | provableQML.js, qmlBench.js | done (studio standard) |
| 29 | pulse-level-drag-control | PulseStudio, LeakageBenchmarkLab | pulseControl.js, pulseBench.js | done (studio standard) |

Mark a row "done (studio standard)" when finished. The first one finished
becomes the reference studio: name it at the top of Part B so the next one
is built against it. Same rhythm as Part A: one studio at a time, finish it
fully, report, wait for "go".

## 11. How a studio is put together

- **Content:** one entry in `frontend/src/lib/researchWorkspaces.js`, keyed by
  slug. Fields: `slug, level, levelLabel, tag, title, estimate, tools,
  overview, researchQuestion, background[{title, body}], keyConcepts[],
  literature[{title, authors, year, arxiv, contribution, why}],
  experimentControls[{name, options, effect}], analysisNotes,
  publishedComparison{rows[{metric, sim, published}], discussion},
  openProblems[], references[{cite, arxiv}]`. Do not change the shape.
- **Page:** `pages/ResearchWorkspace.jsx`, **shared by all six studios**. Left:
  the brief, one section per field, behind tabs (Overview, Question,
  Background, Controls, Analysis, Comparison, Literature, Open problems,
  References). Right: the workbench, one tab per id in `tools` (mapped in
  `TOOL_COMPONENTS`, lazily imported) plus a Notebook tab.
  `ProjectWorkspace.jsx` hands a slug to it when `getResearchWorkspace(slug)`
  finds an entry.
- **Instruments:** `components/research/<Name>Studio.jsx` (or `<Name>Lab.jsx`
  for the second tool). Numerics in `lib/research/<topic>.js`, the only home
  for a studio's maths (CLAUDE.md, folder conventions). Several modules are
  imported by both tools of a studio: grep the importers before changing an
  export.
- **Notebook:** `components/research/ResearchNotebook.jsx`, six free-text
  fields saved to `localStorage` under `research-notebook:<slug>`. Shared by
  all six studios.
- **CSS:** the `rw-*` family lives in `components/projects/labs.css` under the
  `Research workspace` banner. A studio's own block gets its own prefix and
  goes at the end of that section. `.pw-*` classes are shared with all 23
  projects.
- **Search copy:** each slug has an entry in `lib/seo.js`; if the title or the
  claim changes, update it (check `git status` first, another session may be
  editing it).
- **Text rendering:** `overview`, `background[].body`, `analysisNotes` and
  `publishedComparison.discussion` go through `RichMathText`; `openProblems`
  through `MathContent`. Those accept inline LaTeX and have the `SNAKE_CASE`
  trap from section 5. `researchQuestion`, `experimentControls`, `literature`,
  `references` and the comparison table cells are plain text: no LaTeX there.
  Write the words ("the logical error rate") where raw notation reads badly.

## 12. Read before you change anything

1. The studio's entry in `researchWorkspaces.js`, every field.
2. Both tool components and every `lib/research` module they import, in full.
3. `ResearchWorkspace.jsx` and `ResearchNotebook.jsx`, once per session.
4. The **papers** in `literature`: at least the abstract and the figure the
   studio claims to reproduce. Fetch `https://arxiv.org/abs/<id>` with
   WebFetch. You cannot audit a "published" column without the publication.
5. The memory file for the studio, if there is one (`MEMORY.md` lists them).
   It records how the studio was built; verify it against the code.

Screenshot the studio before touching it (section 17).

## 13. Audit: the research checklist

Keep a list; it becomes the report. Look for the first item first.

- **Does the instrument answer the research question?** Read
  `researchQuestion`, then ask whether a researcher using only the two tools
  could reach an answer, with numbers. If the question asks "where is the
  threshold" and no tool can sweep physical error rate across several
  distances, that is the headline finding.
- **Reproduce the headline result.** Every row of `publishedComparison` has a
  "This studio" value. Set the studio to the stated settings and get that
  number yourself, from the module, in Node (section 15). A value that the
  studio cannot produce, or produces only with unstated settings, is wrong.
  The "Published" value must match the paper, with the figure or table named.
- **Name the model, and compare like with like.** Every simulated rate comes
  from a model: code capacity, phenomenological or circuit-level noise;
  depolarising or biased; ideal or noisy readout; which decoder. Say which in
  the UI next to the number and in `analysisNotes`. A code-capacity threshold
  (about 10%) set beside a circuit-level one (about 1%) without saying so is
  a false comparison even though both numbers are right.
- **Statistics.** Every estimated probability shows its uncertainty: binomial
  standard error or a Wilson interval, the number of trials, the seed. A fit
  (threshold crossing, decay rate, XEB fidelity per layer) states the fit,
  the points it used and its own error. A rate of 0 from 200 trials is "below
  about 1.5%" (rule of three), not zero. Flag any trend claimed from points
  whose error bars overlap.
- **Citations are real.** For every `literature` and `references` entry: the
  arXiv id resolves; title, authors and year match; the `contribution`
  sentence says what the paper did, not more. Wrong ids and merged author
  lists are common in generated text. Fix or remove; never leave one
  unverified.
- **Open problems are still open.** Today's date is in the session context.
  Search (WebSearch) for each problem; if it has been solved or substantially
  advanced, say so with the citation, or replace it. Date the list
  ("as of 2026").
- **The honest counterpoint.** Each topic has a classical answer to its
  quantum claim, and the studio must show or state it: tensor-network and
  noisy-circuit spoofing of XEB; classical kernels and dequantisation for
  quantum kernels; MWPM and union-find against BP+OSD; classical simulation
  of the Trotter circuit at the sizes the studio runs (it is small, so it is
  classically easy, and that must be said); leakage-aware decoding against
  pulse shaping. No "quantum advantage" claim without the regime in which it
  is believed to hold.
- **Controls table matches the instrument.** `experimentControls` names,
  options and ranges must be the controls the tools actually have.
- **Performance.** Studios compute in the browser. A sweep that blocks the
  main thread for more than about 100 ms freezes the page. Long runs need
  chunking (`setTimeout` batches or a worker), a progress readout and a Stop
  button.
- Then the Part A items: claims true, one convention shared by the two tools,
  layout at 390px, tokens, no em dashes, misconceptions addressed.

## 14. Rebuild the instrument for exploration

Part A section 3 still applies (numerics first, console, modules, coach,
stale results cleared, circuits drawn as circuits, tokens only). On top of it:

1. **Two modes: Reproduce and Explore.** Reproduce is one button that sets
   every control to the paper's setup and runs it, then shows the studio's
   value beside the published one, with error bars and the model named.
   Explore is everything else, unrestricted. Reproduce is the anchor that
   makes exploration trustworthy: if the instrument matches the paper there,
   its other answers mean something.
2. **Experiments are sweeps.** Let the researcher pick what goes on the x
   axis, what makes the series (distance, depth, decoder, noise model), the
   trials per point and the seed. Plot every point with its error bar, and
   show the same points as a table under the chart.
3. **A run log.** Every completed run is kept in a list with its full
   settings, its result and a timestamp, so two runs can be compared side by
   side and an old one restored with one click. Changing a device setting
   clears the current result (stale data rule) but not the log.
4. **Export.** CSV and JSON of the current sweep and the run log, including
   settings, seed and model, so a result can leave the browser and be checked
   elsewhere. A "Copy for notebook" button that puts a one-paragraph
   setup-and-result summary on the clipboard is the way into the notebook;
   wiring a studio straight into `ResearchNotebook.jsx` is a change to all
   six studios (section 18).
5. **Predict before you run (optional, never scored).** Like the guided
   experiments in lessons: before a sweep, the researcher may commit to a
   prediction (which curve wins, where the crossing falls); after the run the
   studio shows it next to the result. Nothing is recorded or graded.
6. **The coach suggests a question, not a task.** It is computed from the
   state, like Part A's coach, but it names the next thing worth finding out:
   "The curves for d = 3 and d = 5 have not crossed yet: extend p above
   0.09." "Your error bars overlap at every point: raise trials to 2000."
   Each branch must be true for every state that reaches it, and the button,
   if any, must do exactly what it says.
7. **Show the model on the instrument.** A small fixed line under each chart:
   noise model, decoder, trials, seed. Someone reading a screenshot must be
   able to tell what produced it.
8. **Long runs:** progress, Stop, and a result that stays consistent if
   stopped (show the points finished so far, marked partial).

## 15. Numerics and tests

- `lib/research/<topic>.test.js`, pure logic, seeded RNG. **No `lib/research`
  module has a test today**, so the first job on any studio is to pin its
  module before touching the UI: hand-checkable small cases (a distance-3
  lattice, a 2-qubit circuit, one decoding done by hand), symmetries, and
  limits (p = 0 gives no logical errors; very high p gives about 50%).
- **Pin against an independent reference.** The backend venv
  (`backend/venv/Scripts/python.exe`) has qiskit, qiskit-aer, numpy, scipy,
  networkx and **stim**. It does not have pymatching, ldpc, qutip or
  scikit-learn. If a reference needs one, create a scratch venv in the
  scratchpad and install it there; never add it to
  `backend/requirements.txt`. Record the reference's printed values in a test
  comment with the script that produced them, as in Part A.
- **Statistical tests** use a fixed seed and a tolerance of a few standard
  errors, computed from the trial count, not guessed. Test the estimator too
  (a Wilson interval against a hand value).
- **The reproduction is a test.** For every `publishedComparison` row, a test
  runs the module at the stated settings and asserts the "This studio" value
  within its error. If the entry's number changes, the test is what proves
  the new one.
- **Keep pure helpers out of the component file.** Exporting functions from a
  `.jsx` breaks Fast Refresh and fails lint; put analysis and export helpers
  in `lib/research/<topic>Bench.js` (19 has `thresholdBench.js`).
- **A paper with no arXiv id cannot be a literature entry.** The shared page
  links every `literature` and `references` item to arxiv.org. Kim et al.
  2023 (IBM utility), Chow et al. 2010 and Khaneja et al. 2005 (GRAPE) have
  no preprint, so studios 22 and 24 cite them in the text. Three ids in
  studios 22 and 24 pointed at unrelated papers; fetch every one.
- **Test the claim, not the model.** If a studio says "X tracks Y", simulate
  something where X and Y can disagree. Studio 20's sampler was built so XEB
  equalled the fidelity by construction; real Pauli errors inside the circuit
  showed XEB overestimating fidelity as n grows. Check a noisy simulation
  against an exact one (Aer `density_matrix`) once.
- **Make long runs testable.** Give the instrument props that shrink the work
  (19 has `shotScale` and `budgetMs`). In jsdom a run driven by `setTimeout`
  inside `act()` can run to completion before the next assertion, so start a
  run you mean to Stop with a plain `fireEvent.click` and a precision too
  large to finish.
- **Instrument tests** (`components/research/<Name>.test.jsx`, jsdom): renders;
  Reproduce sets the paper's controls and shows the paper's value; a device
  change clears the result but keeps the log; export contains the settings
  and seed; Stop leaves a partial result marked as such; coach buttons do
  what they say. Section 6's helpers and lint traps apply.

## 16. Rewrite the studio entry

Edit the entry in `researchWorkspaces.js` in place. Shape and slug fixed.

- **overview:** what the question is, why it matters, what the studio lets
  you do, in short sentences. No hype; a "first demonstration" claim cites
  the paper.
- **researchQuestion:** one question, answerable with the instrument.
- **background:** 4 to 6 cards, each one idea defined literally first, with
  the formula where there is one.
- **experimentControls:** exactly the controls the tools have, with ranges.
- **analysisNotes:** how to read each chart, which estimator and error bar,
  how the fit works, and what the model leaves out.
- **publishedComparison:** rows of studio value (with settings) against the
  paper (with figure or table). The `discussion` says where they agree, where
  they cannot (a different model), and why.
- **literature / references:** verified (section 13). `why` says what this
  studio uses from the paper.
- **openProblems:** current, dated, each phrased so a reader could start on it.
- Voice and dash rules from Part A section 5. `estimate` stays "Open-ended".

## 17. Look at it

Section 7's Playwright script works unchanged (`SLUG=<studio slug>`; studios
are served under `/projects/<slug>`). Switch workbench tools with the
`.pw-tab` buttons and brief sections with `.pw-brief-tab`. The research page
has **no** `.pw-pane-btn` switch: on a phone the brief and the workbench
stack, so scroll with `element.scrollIntoView()` and do not click a pane
button. To wait for a sweep in a page script, poll the `role="status"` lamp. Check both tools
and the notebook at 1440×1000 and 390×844, a long sweep's progress state, and
the Reproduce result.

## 18. Things you must not change without asking (studios)

Everything in section 8, plus:

- `ResearchWorkspace.jsx`, `ResearchNotebook.jsx`, the `TOOL_COMPONENTS` keys
  and each entry's `tools` ids: shared by all six studios. If a change is
  meant for all six (a run log in the notebook, a new brief section), propose
  it in the report and wait.
- The `rw-*` and `pw-*` classes.
- A `lib/research` export the other tool of the same studio relies on.
- Adding a code track or any grading. Studios are exploration by decision.

## 19. Report back (studios)

Keep it short, in this order:

1. **The biggest finding**, one sentence (the instrument could not answer its
   own question; the studio column was not reproducible; a citation was
   wrong).
2. **Instrument:** what it is now, Reproduce and Explore, how a researcher
   moves through it.
3. **Reproduction:** each comparison row, studio value with error against the
   published value, and whether the models match.
4. **Content:** citations checked (how many fixed), open problems updated,
   model statements added, the classical counterpoint.
5. **Things to know:** shared files touched or proposed, performance limits,
   other people's uncommitted files.
6. **Checks:** tests and lint run with results; reference scripts run and the
   values pinned; screenshots described only if taken.

Then update the table in section 10.

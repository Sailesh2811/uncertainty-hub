---
name: project-editor
description: Fix or improve one Quantum Codebook guided project at /projects/:slug. Covers its lab (components/projects/*Lab.jsx), its brief and code track (lib/projectWorkspaces/<slug>.js), layout and navigation, and a content rewrite in the lesson voice. For intermediate and advanced projects it also raises the level (deeper maths, harder code track, richer lab, hardware realism). Use when the user says "fix project N", "work on the <name> project", or asks to improve a project's lab, padding, navigation or content.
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

---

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
| 7 | qaoa-maxcut-network-partitioning | QAOALab | intermediate | done (levelled up) |
| 8 | vqe-ground-state-chemistry | VQELab | intermediate | done (levelled up) |
| 9 | quantum-kernel-svm | QKernelLab | intermediate | done (levelled up) |
| 10 | shor-factoring-rsa | ShorLab | intermediate | done (levelled up) |
| 11 | quantum-phase-estimation-chemistry | QPELab | intermediate | done (levelled up) |
| 12 | portfolio-optimization-quantum-finance | QPFinanceLab | intermediate | done (levelled up) |
| 13 | surface-code-logical-qubit | SurfaceCodeLab | advanced | done (levelled up) |
| 14 | error-mitigation-zne-pec | ErrorMitigationLab | advanced | done (levelled up) |
| 15 | quantum-gan-financial-distributions | QGANLab | advanced | done (levelled up) |
| 16 | hhl-linear-systems | HHLLab | advanced | |
| 17 | barren-plateaus-trainability | BarrenPlateauLab | research | |
| 18 | qaoa-logistics-scheduling | QAOALogisticsLab | advanced | |

Cards 19 to 24 are research studios (`components/research/`, `lib/researchWorkspaces.js`).
They are a different format; this skill does not cover them.

**When you finish a project, mark it done in this table.** Also verify the
order against `Projects.jsx` if the user's number does not match a title.

The user works one project at a time: finish it fully (tests, Python runs,
screenshots), report, and wait for "go" before the next.

---

## 1. Read before you change anything

Read all of these in full. You cannot judge a lab against a brief you have not
read, or check a formula against code you skimmed.

1. The brief: `frontend/src/lib/projectWorkspaces/<slug>.js`, including every
   code-track `code`, `solution` and `validate`.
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
8. Add the lab's own CSS as one commented block in `index.css`, inserted just
   above the `/* Per-level accent for the workspace` comment. Give it its own
   prefix (`tele-`, `bb84-`, `mc-`). Reuse `.qrng-*`, `.bell-*`, `.oracle-*`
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

Edit `lib/projectWorkspaces/<slug>.js` in place. Do not change the slug or the
object's shape.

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
   then copy `scripts/shot.mjs` from this skill folder there.
3. `SLUG=<slug> node shot.mjs <name> <width> <height> "$(cat <name>.js)"`
   writes `<name>.png`. Write the page script to a file with a small Python
   generator rather than inline: bash mangles the quotes. Have it return
   `[document.documentElement.scrollWidth, innerWidth]` so overflow shows up
   as a number. Set `CLIP='{"x":..,"y":..,"width":..,"height":..}'` for a
   close-up. Read the PNG to look at it.

Check at 1440×1000 and 390×844 (on a phone, click `.pw-pane-btn` index 1 to
show the workbench), and once in dark mode
(`document.documentElement.setAttribute('data-theme','dark')`). On desktop
the lab scrolls inside `.qrng-lab` (`scrollTop`); on a phone the page
scrolls, so use `element.scrollIntoView()`. Look for clipped or wrapping
labels, labels running off the edge, stretched figures, overflow, maths
rendering, and copy that is wrong for the theme ("brighter is better" on a
heatmap that is darker where it is better in light mode).

Do not use `chrome --headless --screenshot` at phone width: Chrome's minimum
window width makes a 390px page look overflowing when it is not.

When done, stop the server (`netstat -ano | grep ":5199 " | grep LISTENING`
then `taskkill //PID <pid> //F`). `TaskStop` on the shell does not kill Vite,
and the background task then reports "failed", which is expected.

---

## 8. Things you must not change without asking

- The slug, the brief's object shape, the title, or the lab's registry key.
- `pages/ProjectWorkspace.jsx`, unless the change is meant for all 18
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

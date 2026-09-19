---
name: project-editor
description: Fix or improve one Quantum Codebook guided project at /projects/:slug. Covers its lab (components/projects/*Lab.jsx), its brief and code track (lib/projectWorkspaces/<slug>.js), layout and navigation, and a content rewrite in the lesson voice. Use when the user says "fix project N", "work on the <name> project", or asks to improve a project's lab, padding, navigation or content.
---

# Quantum Codebook Project Editor

You are fixing one guided project so it teaches clearly, stays technically
correct, and its lab feels like operating a real instrument. Two projects have
already been done this way: **QRNG** and **Bell / CHSH**. They are the reference
for everything below. Read them before starting.

The path-scoped rule `.claude/rules/project-workspaces.md` holds the facts
(file layout, shared page, class names, text traps). This skill is the method.

---

## 0. Which project is "project N"

The user numbers projects in the order of `pages/Projects.jsx`:

| # | slug | lab | status |
|---|------|-----|--------|
| 1 | quantum-random-number-generator | QRNGLab | done |
| 2 | bell-state-entanglement-chsh | BellLab | done |
| 3 | grovers-search-unstructured-database | GroverLab | done |
| 4 | deutsch-jozsa-bernstein-vazirani | OracleLab | done |
| 5 | quantum-teleportation-protocol | TeleportLab | done |
| 6 | bb84-quantum-key-distribution | BB84Lab | done |
| 7 | qaoa-maxcut-network-partitioning | QAOALab | |
| 8 | vqe-ground-state-chemistry | VQELab | |
| 9 | quantum-kernel-svm | QKernelLab | |
| 10 | shor-factoring-rsa | ShorLab | |
| 11 | quantum-phase-estimation-chemistry | QPELab | |
| 12 | portfolio-optimization-quantum-finance | QPFinanceLab | |
| 13 | surface-code-logical-qubit | SurfaceCodeLab | |
| 14 | error-mitigation-zne-pec | ErrorMitigationLab | |
| 15 | quantum-gan-financial-distributions | QGANLab | |
| 16 | hhl-linear-systems | HHLLab | |
| 17 | barren-plateaus-trainability | BarrenPlateauLab | |
| 18 | qaoa-logistics-scheduling | QAOALogisticsLab | |

Cards 19 to 24 are research studios (`components/research/`, `lib/researchWorkspaces.js`).
They are a different format; this skill does not cover them.

**When you finish a project, mark it done in this table.** Also verify the
order against `Projects.jsx` if the user's number does not match a title.

---

## 1. Read before you change anything

Read all of these in full. You cannot judge a lab against a brief you have not
read, or check a formula against code you skimmed.

1. The brief: `frontend/src/lib/projectWorkspaces/<slug>.js`, including every
   code-track `code`, `solution` and `validate`.
2. The lab: `frontend/src/components/projects/<Name>Lab.jsx`, and any
   `lib/quantum/*` module it imports, and its test if one exists.
3. The reference labs, if you have not read them this session:
   `QRNGLab.jsx` and `BellLab.jsx`, plus `lib/quantum/bell.js`.
4. The lesson voice: the "Lesson Writing Standard" in the root `CLAUDE.md`
   and in `.claude/rules/lesson-content.md`. It applies to project text too.

Then look at the page before and after (section 6). Screenshot it first; the
user's complaints ("padding", "navigation") are easiest to confirm by eye.

---

## 2. Audit: write down what is wrong before fixing it

Check each of these and keep a list. It becomes your report.

- **Does the lab do what the project promises?** Compare the title, the
  steps and the code track with what the lab can actually do. Bell was named
  after the CHSH game and its lab had no CHSH game at all. That is the most
  important finding a project can have, so look for it first.
- **Do the lab and the code share one convention?** Same angle meaning, same
  qubit order, same sign. A value found in one must give the same result in
  the other. Write the convention in a comment at the top of the numerics
  module.
- **Is every claim true?** Check each formula, number and probability by hand,
  and each claim about what the lab shows against its code. Past findings:
  "puts a qubit halfway between 0 and 1" (wrong picture of superposition);
  "the detector is biased" over code that simulates a miscalibrated gate; a
  noise challenge claiming S "drops back toward 2" when it falls toward 0;
  "the experiment that shows entanglement is real" (overclaim; say what a
  score above 2 rules out).
- **Do the validators match the goals?** A goal asking for a function the code
  never defines, or a success message saying "project done" at step 4 of 6.
- **Missing misconceptions.** If the topic has a famous wrong idea (e.g.
  entanglement sends signals), the brief or lab must address it plainly.
- **Layout.** Clipped elements, controls far from the chart they change, a
  long scroll with no way to tell where you are, anything overflowing on a
  390px phone.

---

## 3. Rebuild the lab as an instrument

Use the QRNG/Bell pattern. The shared classes are listed in the rule file.

1. **Numerics first, in `lib/quantum/<topic>.js`**, with a test that pins the
   physics against hand-computed values. Accept an `rng` parameter so tests
   can pass a seeded generator (`bell.test.js` has a tiny `mulberry32`).
   Get this green before writing any UI.
2. **The console** sits at the top: name and status lamps, a one-sentence goal,
   the display (a big readout on the left, the main chart on the right) and
   the transport (the slider and the run buttons). If the lab has two modes,
   the display and transport follow the open module (Bell does this).
3. **Modules** hold the settings, one mounted at a time, behind `role="tab"`
   buttons that tick off as `.is-done`, with Back/Next in the footer. Keep
   module count honest: two good modules beat six thin ones.
4. **A coach line** names the single next action, computed from the current
   state, not from a script, so it stays right when the student goes out of
   order. Give it at most one action button, and make that button do exactly
   what its label says. Every branch must be reachable and true for the state
   that produces it.
5. **Throw stale results away.** Any change to the device clears the data it
   produced. A chart next to settings that no longer made it teaches the wrong
   thing.
6. **Draw circuits as circuits.** Wires, gates as boxes, controls as dots
   joined to their targets, measurement boxes. Switched-off gates are dashed,
   not hidden, so the student sees what they can add.
7. **Tokens only.** No raw hex. Check a token exists before using it. Hue
   carries meaning: success for "passed/ok", danger for failure or negative
   values, warning for "busy", the level colour for data.
8. Add the lab's own CSS as one commented block in `index.css`, next to the
   QRNG/Bell blocks. Reuse `.qrng-*` classes rather than copying them.

---

## 4. Rewrite the brief

Edit `lib/projectWorkspaces/<slug>.js` in place. Do not change the slug or the
object's shape.

- **Summary:** what the student builds, the exact idea, and why it matters,
  in short sentences. No hype.
- **Objectives:** 5 to 7 things the student can do by the end, each concrete
  and checkable.
- **Steps:** about 7. Each gives the exact idea first, defines every term where
  it first matters, and ends with what to do and what to look for. Add
  `workbench: 'lab'` or `'code'` to every step that is done in a panel. Give a
  computation a worked example with the real numbers.
- **Stable labels.** If the lab calls an angle `a′` and the code calls it `ap`,
  say both once, then keep to one. Do not let two things share a letter
  (Bell's answers are `A`, `B` because `a`, `b` are the settings).
- **Code track:** fix goals, hints and messages; keep `code`/`solution`
  behaviour unless it is wrong. Check each validator against its solution's
  real output.
- **Challenges** must be correct and doable. **Expected output** says exactly
  what each code step should print.
- No em dash anywhere a reader sees, including lab strings and data blurbs in
  `lib/quantum/*`. Check with `grep -c "—"` on the brief and read the lab's
  hits one by one (comments may keep them).
- Mind the maths parser: no `SNAKE_CASE` identifiers in parsed fields.

Write longer edits through a Python script file in the scratchpad or with the
Edit tool. Inline `python -c` and heredocs in Git Bash break on quotes and
backslashes; that has cost several retries. Never bulk-edit with PowerShell
`Get-Content`/`Set-Content` (it corrupts UTF-8).

---

## 5. Tests

- **Numerics:** `lib/quantum/<topic>.test.js`, pure logic, seeded RNG.
- **Lab:** `components/projects/<Name>Lab.test.jsx` with the
  `@vitest-environment jsdom` docblock. Cover: it renders; the key result
  (e.g. only 00/11 on Φ+, S > 2 at the best angles); stale data is cleared on
  change; each coach button does what it says; each module opens from its
  tab. Use an `openModule(name)` helper that clicks `getByRole('tab', …)`.
  If the lab animates with `requestAnimationFrame`, drive it by hand as
  `QRNGLab.test.jsx` does.
- If you restructure a lab that already has tests, update them to the new
  navigation. Keep every behaviour they checked.

From `frontend/`:

```
npx vitest run src/lib/quantum/<topic>.test.js src/components/projects/<Name>Lab.test.jsx
npx eslint <every file you touched>
npx vitest run            # full suite, with the dev server stopped
```

Known noise: the chapter tests that mount every page (`*Chapter.test.jsx`,
"renders every page without an em dash") sit near the 5 s timeout and can
time out when the machine is busy, a different set each run. If they fail,
rerun them alone before calling it a regression. The React Compiler lint rule
fails a `useMemo` whose dependency list misses a value it reads; add it.

---

## 6. Look at it

The Chrome extension is often not connected. Use headless Chrome through
Playwright instead:

1. Start the dev server in the background from `frontend/`:
   `npx vite --port 5199 --strictPort`. If the port is taken, an earlier
   server is still running and serving the same code; use it.
2. Once per session, in the scratchpad: `npm init -y && npm i playwright-core`,
   then copy `scripts/shot.mjs` from this skill folder there.
3. `SLUG=<slug> node shot.mjs <name> <width> <height> "<js to run first>"`
   writes `<name>.png`. Set `CLIP='{"x":..,"y":..,"width":..,"height":..}'`
   for a close-up. Read the PNG to look at it.

Check at 1440×1000 and 390×844 (on a phone, click `.pw-pane-btn` index 1 to
show the workbench), and once in dark mode
(`document.documentElement.setAttribute('data-theme','dark')`). Look for
clipped or wrapping labels, stretched figures, overflow, and maths rendering.

Do not use `chrome --headless --screenshot` at phone width: Chrome's minimum
window width makes a 390px page look overflowing when it is not.

When done, stop the server (`netstat -ano | grep ":5199 "` then
`taskkill //PID <pid> //F`). `TaskStop` on the shell does not kill Vite.

---

## 7. Things you must not change without asking

- The slug, the brief's object shape, or the lab's registry key.
- `pages/ProjectWorkspace.jsx`, unless the change is meant for all 18
  projects. If it is, say so in the report.
- Shared lesson styles (`chapters.css`) or other projects' labs.
- Files you did not create that show up as modified in `git status`. Someone
  else may be working on them. Mention them; leave them alone.
- Do not commit unless the user asks.

---

## 8. Report back

Keep it short, in this order:

1. **The biggest finding**, in one sentence (e.g. the lab did not implement
   the thing the project is named after).
2. **Lab:** what it is now and how a student moves through it.
3. **Content:** what was wrong or misleading, and what it says now.
4. **Things to know:** anything shared that changed for other projects, open
   concerns, test noise, other people's uncommitted files.
5. **Checks:** which tests and lint ran, and the results, with screenshots
   described (not claimed) only if you actually took them.

Then update the status table in section 0.

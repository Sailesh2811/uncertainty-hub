---
paths:
  - "frontend/src/lib/projectWorkspaces/**"
  - "frontend/src/lib/projectWorkspaces.js"
  - "frontend/src/components/projects/**"
  - "frontend/src/pages/ProjectWorkspace.jsx"
  - "frontend/src/pages/Projects.jsx"
---

# Project workspaces (`/projects/:slug`)

Loaded when working on a guided project. For the step-by-step method of fixing one, use the `project-editor` skill.

## How one project is put together

- **Four files make a project.** The brief is `backend/content/projects/<slug>.json` (summary, objectives, steps, code track without its checks, challenges, expected result, paper), served by `GET /api/projects/<slug>/brief` only to an account that has the project (402 `{code: 'locked'}` otherwise). Its checks are `lib/projectWorkspaces/<slug>.js`, a default-exported array with one `validate` function per code step in order and no prose; `lib/projectWorkspaces.js` fetches the brief, imports the checks and merges them by index. Prose in the bundle is what the split exists to prevent, and `projectWorkspaces.test.js` fails on it. The lab is `components/projects/<Name>Lab.jsx`, registered in `components/projects/labRegistry.js`. Its numerics, if it has any, belong in `lib/quantum/<topic>.js` with their own test (see `qrng.js`, `bell.js`), never inline in the component.
- **`pages/ProjectWorkspace.jsx` is shared by all 18 project pages.** A change there changes every project. Research studios (the six "Researcher" cards) go through `ResearchWorkspace.jsx` instead but reuse the `.pw-*` classes, so a `.pw-*` CSS change reaches them too.
- **The brief pane has three tabs: Guide, Go further, Notes.** Guide holds the summary, a "By the end you can" list (from `objectives`), the steps and the expected result. Progress counts `steps` the reader marks done, not objectives. It was six tabs, and several held one paragraph each; do not split it back up.
- **Guide steps tick themselves off; there is no "Mark done" (2026-12-05).** `lib/projectProgress.js::autoDoneSteps` spreads the code track evenly over the guide's code steps and the lab's stage rail over its lab steps, and closes a reading step once the next hands-on step is done. The lab side is read off the DOM by `workspaceState.js::useRailProgress` (`.qrng-rail-step` / `.is-done`, stages done at mount are the baseline), so **every bench must keep drawing the shared rail** (`labRailClasses.test.js`). Marks only rise and are stored as `guide-<i>` ids as before. The first unfinished step is `is-current` and carries the filled button. In the code track, two failed checks in a row offer the hint in the verdict and four offer the solution.
- **A gone-through project names what finishes each step.** `steps[i].done` is `"code:<k>"` (the k-th code check, from 1) or `"lab:<milestone>"`, and wins over the even spread. A bench reports milestones with `useLabTasks({ key: condition })` (`components/projects/labTasks.js`), derived from its state like the coach line. `labTasks.test.js` holds every `done` to a real code step or a key the bench reports. Done so far: QRNG, Bell, Grover, Deutsch-Jozsa / Bernstein-Vazirani, Teleportation, BB84, the statevector simulator (all seven beginner projects), QAOA Max-Cut, VQE, the quantum kernel SVM, Shor, phase estimation, portfolio optimisation, tomography, the Ramsey magnetometer (all eight intermediate projects), the surface code, error mitigation, the quantum GAN, HHL, barren plateaus, QAOA scheduling, transpile and run, cluster-state MBQC (all 23 guided projects). The even spread is too generous on a two-stage rail (one Teleport run ticked all three lab steps), so add `done` when working on a project.
- **A step can open the workbench.** `steps[i].workbench: 'lab' | 'code'` shows a "Try it in the Lab" / "Build it in Code" button on that step. Omit it for reading-only steps. On phones it also switches the Guide/Workbench pane.
- **Below 900px only one pane shows,** behind the sticky `.pw-pane-switch`. The resize presets are hidden there.

## The code track

- `codeTrack[i]` is `{ title, goal, hint, code, solution }` in the JSON, plus `validate` from the checks module once merged. `validate({ code, stdout, stderr, imageCount })` returns `{ pass, message }`. Adding, removing or reordering a code step means changing both files. Each step must pass before the next unlocks.
- **The code track is three bands (2026-12-04): steps and task, editor, one bottom panel with Output, Hint and Solution tabs.** The hint and solution used to open above the editor and squeezed the output to nothing on a laptop; keep them in the panel. A bar between editor and panel is dragged or moved with the arrow keys (`qcb-code-split` in localStorage, editor share of the height), and a Larger/Smaller button gives the output most of the room. A run always switches to Output, and a failed run shows its error above the partial output. Monaco fills `.gct-editor` absolutely, because in normal flow it held the pane at its last pixel height and never shrank. There is no footer nav: the step pills and the "Next step" button in the verdict are the navigation.
- **Keep the lab and the code in one convention.** If the code measures "at angle θ" as `RY(-2θ)`, the lab's sliders must mean the same, so a value a student finds in one gives the same result in the other.
- A success message must not say "project done" unless it is the last step.

## Text rendering traps

- **`summary`, `objectives`, `steps[].body`, `codeTrack[].goal`, `challenges` and `expectedOutput` go through the inline-maths parser** (`RichMathText` / `MathContent`). Inline LaTeX works (`\\sqrt{2}`, `|0\\rangle`, `\\Phi^{+}`). A code identifier with an underscore, like `NUM_QUBITS`, gets parsed as maths and renders as italic with a subscript. Reword around it ("the qubit count near the top of the program").
- `hint` and validator `message` strings are plain text, so identifiers are safe there.
- Reader-facing strings follow the plain-voice rule: no em dash, short sentences, terms defined where they first matter. Code comments may keep em dashes.

## The instrument layout for labs

QRNG (`QRNGLab.jsx`) and Bell (`BellLab.jsx`) are the reference labs. A reworked lab uses the same shared classes, all defined in `components/projects/labs.css` next to the QRNG styles:

- `.qrng-console`: the device. It holds `.qrng-console-head` (name plus `.qrng-lamp.is-ok|is-busy|is-warn|is-idle` status lamps), `.qrng-mission` (the goal, one sentence), `.qrng-screen` (a recessed display: `.qrng-readout` on the left, a chart on the right) and `.qrng-transport` (the slider and the run buttons).
- `.qrng-coach`: one "Next step" sentence derived from the current state, with at most one action button and one "Open <module>" button.
- `.qrng-modules`: `.qrng-rail` tabs (`role="tab"`, `.is-done`, `.is-active`), one `.qrng-module` panel mounted at a time, and `.qrng-module-nav` Back/Next.
- **Bench sliders are drawn once, for every bench (2026-12-05).** `.qrng-lab input[type="range"]` in `labs.css` draws the track and a round knob by hand; a `box-shadow` on a native thumb was a square halo behind a round knob. The filled part of the track is `--_f` (0 to 1), written on each input by `workspaceState.js::useRangeFill`, which `ProjectWorkspace` attaches to the lab panel. Do not add `accent-color` or a thumb shadow per bench.
- **The QRNG chart is the reference bar chart**: separate bars on one baseline, counts on top when there are 8 bars or fewer, bars scaled to 1.2 times the tallest so a count fits, and the dashed even-split line named in the chart's heading.
- `.qrng-lab` is a size container. Narrow-width rules use `@container (max-width: 560px)`, not a viewport media query, because the lab's width depends on the split.

The full-screen `paper-grain` overlay draws faint fibre lines over everything, including chart bars. It is a deliberate global texture, not a lab bug.

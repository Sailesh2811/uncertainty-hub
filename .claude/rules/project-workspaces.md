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
- **A step can open the workbench.** `steps[i].workbench: 'lab' | 'code'` shows a "Try it in the Lab" / "Build it in Code" button on that step. Omit it for reading-only steps. On phones it also switches the Guide/Workbench pane.
- **Below 900px only one pane shows,** behind the sticky `.pw-pane-switch`. The resize presets are hidden there.

## The code track

- `codeTrack[i]` is `{ title, goal, hint, code, solution }` in the JSON, plus `validate` from the checks module once merged. `validate({ code, stdout, stderr, imageCount })` returns `{ pass, message }`. Adding, removing or reordering a code step means changing both files. Each step must pass before the next unlocks.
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
- `.qrng-lab` is a size container. Narrow-width rules use `@container (max-width: 560px)`, not a viewport media query, because the lab's width depends on the split.

The full-screen `paper-grain` overlay draws faint fibre lines over everything, including chart bars. It is a deliberate global texture, not a lab bug.

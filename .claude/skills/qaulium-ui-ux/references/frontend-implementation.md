# Frontend implementation

Respect the stack that exists. Do not replace working infrastructure to match
a preference. CLAUDE.md is authoritative; this file is the UI-relevant part.

## Contents

1. Stack
2. Where code goes
3. Styling rules
4. Components and state
5. Data, errors and access
6. Performance
7. Content rules enforced by tests
8. Verification

---

## 1. Stack

- React 19, Vite, React Router 7 (`frontend/`).
- Styling: plain CSS with custom-property tokens in `index.css`; Tailwind v4
  is installed but the codebase is written in CSS classes. Match the file
  you are in.
- Motion: framer-motion, imported as `Motion` (the lint rule only tracks
  capitalised JSX identifiers).
- Maths: KaTeX via `MathText` / `RichMathText`.
- Editor: Monaco via `@monaco-editor/react` (loaded from jsdelivr; CSP allows it).
- 3D: Three.js / react-three-fiber behind lazy routes; hardware labs are
  separate Vite entries under `/labs/<key>/`.
- Icons: lucide-react.
- Auth and data: Supabase (client built lazily via `getSupabase()`) and the
  FastAPI backend through `lib/` helpers.

## 2. Where code goes

| Thing | Home |
|---|---|
| Shared UI primitive | `components/ui/` (export from `index.js`) |
| Chapter layout primitive | `components/chapters/Chapter.jsx` |
| Chapter figure | `components/chapters/figures/` (one per figure) |
| Lesson simulator | `components/simulators/`, registered in `SimulationSection.jsx` |
| Project lab | `components/projects/*Lab.jsx`, registered in `labRegistry.js` |
| Research studio | `components/research/*Studio.jsx`, numerics in `lib/research/` |
| Circuit layout logic | `lib/quantum/circuitModel.js` only |
| Route-scoped CSS | the route's own stylesheet, imported by each route that uses it |
| Search metadata for a route | `lib/seo.js` |

Separate presentation (components), application state (hooks, `lib/*`
helpers) and domain logic (`lib/quantum`, `lib/research`, physics modules
with pinned worked examples). A component does not compute physics inline.

## 3. Styling rules

- Use tokens: `var(--space-md)`, `var(--text-read)`, `var(--accent)`.
  A raw hex, px value off the scale, or new font below `:root` is a bug.
- `index.css` holds only the token layer, resets, app shell, keyframes and
  styles for eagerly imported modules. Everything else goes in the surface's
  own stylesheet. Budget: 30 kB gzipped eager CSS.
- Keep a `@media` override in the same file as the base rule.
- Every figure SVG has a `max-width` in `chapters.css` and is centred;
  `.chapter-figure svg { width: 100% }` otherwise blows it up.
- Draw progress lines with `transform: scaleX()`, not `width`.
- App stylesheets in a lab must be imported after `LabMasthead`.

## 4. Components and state

- Reuse `components/ui` before writing a new primitive. If you write one,
  it must be used in at least two places or it belongs inline.
- Controlled inputs; derive, do not duplicate, state. One source per fact.
- Every async view handles loading, error, empty and success explicitly.
- Persist in-progress work (editor buffer, circuit, answers) so navigation
  and reload do not lose it.
- Keyboard handlers on the element that has focus; never on `window` for
  a widget-level action unless it is a documented global shortcut.
- Do not put a hook or physics calculation in render that mutates.

## 5. Data, errors and access

- Never take a user id from the client; helpers in `lib/progress.js`,
  `lib/savedCode.js` take no user argument.
- Two error policies, do not unify: `lib/progress.js` falls back to
  localStorage and warns; `lib/savedCode.js` rejects with the API's message.
  An empty panel must not pass for "nothing here" when the request failed.
- Gates: `lib/entitlements.js` decides what opens; `lib/tools.js`
  `requiresAuth` decides only the chrome. A 402 `{code: 'locked'}` renders
  `Paywall`.
- No secrets, service-role keys or API keys in frontend code.
- If a design needs data or an endpoint that does not exist, stop and name
  the missing dependency. Do not ship placeholder interactions.

## 6. Performance

- Eager budget: 160 kB JS / 30 kB CSS gzipped (`npm run check:bundle`).
  Heavy dependencies (Three.js, Monaco, chapters, studios) stay lazy.
- Do not import `supabase-js` at module scope; await `getSupabase()`.
- Simulations: compute off the render path (memoise, web worker for large
  statevectors), throttle slider-driven recompute to animation frames.
- Images: SVG for diagrams; sized raster with `width`/`height` attributes;
  lazy-load below the fold.
- Fonts: only the subsets needed; do not add weights casually.
- Avoid layout shift: reserve space for async content (skeletons sized like
  the result).

## 7. Content rules enforced by tests

- No `—` or `–` in any reader-facing string (`lib/noDashes.test.js`). Use
  `·` for an empty value cell.
- New lesson, project or route: add its search copy to `lib/seo.js`
  (`seo.test.js`).
- New guided experiment: write its `predict` block
  (`guidedExperiments.test.js`).
- Inline script in `index.html` needs a CSP hash (`securityHeaders.test.js`).
- Chapter changes: the chapter's own test mounts every page.

## 8. Verification

From `frontend/`:

```
npm test
npm run lint
npm run check:roster
npm run build        # includes check:bundle
```

Then look at it: use the `run` skill or headless Chrome to screenshot the
changed route at 390px and 1440px, and with reduced motion for labs.
Report what you verified and what you could not.

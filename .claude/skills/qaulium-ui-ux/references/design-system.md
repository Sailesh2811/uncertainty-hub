# Design system: "the Lineup"

The source of truth is the `:root` block at the top of
`frontend/src/index.css`, and its header comment explains every choice.
This file summarises it for decisions. **If the two disagree, the CSS wins;
fix this file.** Never add a colour, font, radius or shadow anywhere else.

## Contents

1. World rules
2. Typography
3. Colour
4. Spacing, layout, radii, shadows
5. Components
6. Motion
7. Proposing a change

---

## 1. World rules

- **Two themes from one set of token names, two colours.** Champagne peach
  #FDE0B4 and pure black #000000 (2026-10-31). Night (default,
  `:root[data-theme="dark"]`): pure black floor, warm near-black cards
  (#141210), warm ivory prose (#EDE3D4), peach accent and bill band. Day
  (`:root`): champagne paper (#F8EEDF floor, #FFFBF5 sheet), pure black ink,
  the accent is the ink and peach is its tint. The mode is set on `<html>`
  by the bootstrap in `index.html` and the header toggle
  (`lib/themeMode.js`); unset means night.
  Component rules reference tokens and never test the mode; a per-file
  `[data-theme="dark"]` override is a last resort and carries a comment
  saying why the token could not do it.
- **Two grounds, one pair of colours.** *Billing* surfaces ("what next"
  bands) are the inverse of the sheet: black with peach ink by day, peach
  with black ink by night (`--bill-ground`, `--bill-ink`). *Reading*
  surfaces: the sheet, its ink, and the accent for headings, links and the
  active state.
- **Hierarchy is size.** Groups are separated by rules (`--rule`,
  `--sheet-rule`) and size steps, not by cards, shadows, icon tiles or
  eyebrow labels.
- **Active is inverted** (ground on ink). **Done is struck** (a line through
  it, plus an sr-only "(complete)").
- **Level is a word** ("LEVEL 2"), not a hue.
- **Every number is tabular** (`font-variant-numeric: tabular-nums`).
- **Nothing sits behind text.** No ambient doodles or dot grid on reading
  pages.

Colour budget by area: 75 to 85% ground, 10 to 15% ink, 5 to 8% accent
(black by day, peach by night), under 2% cyan.

## 2. Typography

| Role | Face | Token |
|---|---|---|
| Prose, UI text | Sofia Sans 400/600/700 | `--font-sans` |
| Billed text: headings, nav, lesson names, numbers | Sofia Sans Extra Condensed 600/700/800 | `--font-bill` |
| Code, measured values, data | JetBrains Mono 400/500 | `--font-mono` |

Fonts load per subset (latin, latin-ext, greek). Greek is required: θ, φ, ψ
are the subject. Add a subset only when a glyph needs it.

**Selection criteria for any future face:** Greek coverage, tabular figures,
legibility at 15px, a condensed width for billing, and a self-hosted
`@fontsource` package. Mono must have Greek (this is why it is not Plex Mono).

**Scales.**

- Billing (headings): `--bill-1` (hero, fluid 48 to 96px) through `--bill-8`
  (13px). Leading `--bill-leading` 0.92. Use mixed case in chapter headings:
  uppercasing notation changes its meaning.
- Text: `--text-2xs` 11px, `--text-xs` 12px, `--text-sm` 15px, `--text-base`
  16px UI, `--text-read` 18px lesson prose, `--text-lg` 20px, `--text-xl`
  25px, `--text-2xl` 31px, `--text-3xl` 39px, `--text-4xl` 49px.
- Leading: `--leading-tight` 1.2, `--leading-snug` 1.35, `--leading-body`
  1.7 (UI), `--leading-read` 1.75 (prose).
- Measure: `--measure` 68ch. Every prose block is capped to it.

**Maths.** KaTeX (`MathText`, `RichMathText`). Display equations centred
and horizontally scrollable on narrow screens, never scaled down. Inline
maths uses the same symbols as the prose and the figure labels. In string
props and JSON, write subscripted names as plain text (`EJ`, `EC`):
`RichMathText` turns `E_J/E_C` into a fraction. Kets are written `|0⟩`.

**Code.** `--surface-code`, `--surface-code-text`, syntax tokens `--syn-*`.
Mono is for code and measured values only, never as a costume for
"technical".

## 3. Colour

| Job | Tokens |
|---|---|
| Floor, sheet, insets | `--bg-primary` #F8EEDF / #000000, `--bg-card` #FFFBF5 / #141210, `--surface-soft`, `--surface-muted`, `--bg-secondary` |
| Ink | `--text-primary` #000000 / #EDE3D4, `--text-secondary`, `--text-muted` (AA on every surface), `--text-inverse` |
| Lines | `--border`, `--border-strong`, `--border-hover`, `--rule` |
| Interactive, primary action | `--accent` #000000 / #FDE0B4, `--accent-strong` (hover), `--accent-dim` (a peach wash in both), `--on-accent` (peach / black) |
| Focus ring, glow only | `--accent-electric` toasted peach #C97B2E / #FFC98A (never text); `--accent-rgb` is the toasted peach by day so tints read warm |
| Billing band | `--bill-ground`, `--bill-ground-deep`, `--bill-ink`, `--bill-ink-2` |
| Correct / success | `--success` green #196B43 / #7CCB94, `-soft`, `-border` |
| Warning | `--warning` burnt orange #A64B00 / #F7975A (never amber: that is the accent's tint), `-soft`, `-border` |
| Error | `--danger` #B3261E / #F0727A, `-soft`, `-border` |
| Measured or collapsed state | `--signal` cyan #0C6B85 / #3BC5E0, `-soft`, `-border` |
| Difficulty level | `--track-beginner` to `--track-research` (one warm hue, five luminances) |
| Charts, up to six series | `--viz-1` to `--viz-6` |
| Gates | `--gate-{h,x,y,z,cnot,measure}-*` (hue encodes operation kind) |
| Bloch sphere | `--bloch-*` (Z axis is cyan: it is the measurement axis) |

**Dark mode.** Every token above has a dark value in the
`:root[data-theme="dark"]` block. Anything that bypasses tokens breaks in
dark: `#fff`, `white`, `rgba(255,255,255,..)` or a light hex in a rule, an
SVG `fill`/`stroke` literal, a chart drawn on a white plate, a shadow tinted
for paper. Use `currentColor` and token-driven `fill: var(--...)` in figures.
Check contrast in both themes.

**Rules.** Semantic colours are the quietest version that clears 4.5:1 on a
card. Do not pair colour alone with meaning: add a word, icon or pattern.
Courses do not get colours; colour carries difficulty only. Raw hex below the
token layer is a bug, including fallbacks like `var(--danger, #d93025)`.
Exceptions are surfaces that leave the app on paper (certificate sheet,
notebook print, white plot plates). Check that a token exists before using
it (`--text-tertiary` does not exist; use `--text-muted`).

## 4. Spacing, layout, radii, shadows

- Spacing scale: `--space-xs` 4, `-sm` 8, `-md` 16, `-lg` 24, `-xl` 32,
  `-2xl` 48, `-3xl` 64. Use the scale; a one-off 13px gap is a bug.
- Page: `--page-padding-x` clamp(24px, 4vw, 48px), `--page-padding-y` 40px,
  `--page-max-width` 1680px, `--sidebar-width` 280px.
- Reading column: 68ch. Labs and workspaces may use the full width.
- Radii (softened 2026-10-31 at the owner's request): `--card-radius` 16px
  for cards, panels and dialogs; page surfaces carry their own token at
  14px (`--ln-radius`, `--pr-radius`, `--bn-radius`, `--am-radius`,
  `--lab-radius`), chapter callouts `--ch-radius` 10px, circuit UI
  `--cs-radius` 8px; buttons, inputs and tabs 8 to 12px; chips and tags 8px.
  Hairlines (1 to 3px), circles (50%) and pills (999px) stay as they are.
  Still do not round everything: a ruled list or table keeps square
  structure.
- Shadows (`--shadow-sm/md/lg`) are navy-tinted, never black, and only for
  things that float (menus, dialogs, popovers). Never as structure.
- Scrim behind modals: `--scrim`.

**Density.** Reading surfaces: one column, generous leading, at most one
interactive element in view at a time. Labs and workspaces: dense, aligned,
with controls grouped beside the view they change and every number visible.

## 5. Components

Reuse before writing. `components/ui/` has `Button`, `IconButton`, `Badge`,
`Panel`, `Segmented`, `Select`, `Stepper`, `Tabs`, `StatCard`. Chapters have
`Part`, `Prose`, `Split`, `Row`, `Figure`, `Trap`, `Worked`, `SelfCheck`,
`Takeaway`, `ChapterExit`, `ScrollStage` in `components/chapters/Chapter.jsx`.

| Component | Rules |
|---|---|
| Button | One primary (filled with the accent: black by day, peach by night) per view. Secondary is outlined; tertiary is a text link. Verb labels ("Run circuit", not "Submit"). Disabled buttons say why nearby. |
| Link | The accent, underlined in prose. A link that leaves the SPA (labs) is a plain `<a href>` with a trailing slash. |
| Nav | Five tabs (`lib/nav.js`). Active tab inverted. No more than five top-level items. |
| Sidebar / rail | Lists with no order between items (tools) or a section rail for a chapter. Collapses below 900px. |
| Course / path entries | A list with level words and struck completed lessons, not a card grid. The next lesson is billed largest. |
| Progress | Text plus a line ("Lesson 3 of 8"), drawn with `transform`, never `width`. No percentage rings for things that are not percentages. |
| Tabs | Only for parallel views of the same object (code, output, circuit). Never to hide sequential steps. |
| Accordion | Optional depth (derivations, hints). Never for content needed to proceed. |
| Forms | Label above input, help text below, error below that in `--danger` with the fix. Validate on blur, not per keystroke. |
| Tooltip | Supplementary only; content must also be reachable without hover. |
| Dialog | For a decision or a focused task (Daily Five, note limit). Focus is trapped and returned. Escape closes. |
| Command / search | Keyboard first, results update as you type, Enter acts on the first. |
| Editor + output | Editor, Run, output and errors in one view. Errors show line and the message from the executor, not a generic sentence. |
| Visualisation | Bound to state. Axis labels and units. Values in mono. A text summary for screen readers. |
| Feedback | Says correct or not, then why, then what to try. Never "Wrong" or "Great job" alone. |
| Loading | Skeleton in the final layout's shape for page loads; inline spinner plus a verb for actions ("Running on ibm_brisbane"). |
| Empty | Says what goes here and the one action that fills it. |
| Error | Plain sentence, what happened, what to do. Never a stack trace or a schema name. |
| Offline | Say it, keep local work, retry when back. |
| Locked (paywall) | `Paywall.jsx`: what it is, what unlocks it, the price. Never a padlock on something already open. |

Avoid: nested cards, card grids as a default layout, decorative gradients
(`--hero-gradient` is for one hero at most), oversized headings that push the
task below the fold, stat tiles without an action.

## 6. Motion

- Easing: `--ease-out-expo` for entrances and moves.
- Durations: 120 to 200ms for state changes (hover, toggle, selection),
  200 to 350ms for a panel or dialog, up to 600ms only for a scientific
  transition the learner must follow (a state vector rotating). Nothing
  loops on a reading surface.
- Animate `transform` and `opacity` only.
- Every animation answers: what changed, where to look, or what the system
  is doing. Otherwise remove it.
- `prefers-reduced-motion: reduce` turns moves into cuts and stops loops.
  Scientific animations become stepped states with a visible "next" control.
- Reading surfaces are static: no fade-in on scroll.

## 7. Proposing a change

The palette and type are decided and documented. To change them:

1. Write the reason as a comment in the `:root` block, beside the token, and
   give it a value in the dark block in the same change.
2. Check contrast on every surface in the ladder (card, soft, muted), in
   both themes.
3. Search for every rule using the old value; update the tokens, not the rules.
4. Update this file and CLAUDE.md "Design Philosophy" in the same change.

A new product under the Qaulium name starts from these tokens. If it needs a
different palette, label the new one a proposal until the owner signs off.

# Accessibility and responsive standards

Target: **WCAG 2.2 AA** on every route. A primary task that cannot be done by
keyboard or screen reader is a critical failure, not a polish item.

## Contents

1. Breakpoints and layout changes
2. Touch and pointer
3. Contrast and colour
4. Keyboard and focus
5. Semantics and screen readers
6. Simulations and visualisations
7. Mathematics
8. Motion
9. Test procedure

---

## 1. Breakpoints and layout changes

Breakpoints follow layout needs, not devices. The codebase already uses
these; reuse them rather than adding new values.

| Width | Change |
|---|---|
| ≤ 560 to 640px | Phone: single column, full-width primary buttons, nav collapses, tables scroll horizontally inside their own container |
| ≤ 760 to 767px | Split figures stack; side panels become sheets |
| ≤ 900px | Sidebars and rails collapse; lab controls move below the view |
| ≥ 1024px | Editor and output side by side; workspace multi-panel |
| ≥ 1440px | Wider gutters only; reading column stays at 68ch |

- No horizontal page scroll at 320px. Only code, tables, equations and
  canvases may scroll inside their own box.
- Keep a media query in the same stylesheet as the rule it overrides
  (load order between lazy CSS files decides otherwise).
- Text must reflow at 400% zoom without loss (WCAG 1.4.10).

## 2. Touch and pointer

- Targets at least 24 by 24 CSS px (WCAG 2.5.8), 44 by 44 for primary
  controls on touch.
- Every drag has a single-pointer alternative (WCAG 2.5.7): tap to select,
  tap to place; steppers beside sliders.
- No hover-only content. No gestures without a button equivalent.

## 3. Contrast and colour

- Text 4.5:1, large text (24px, or 19px bold) 3:1, UI boundaries and
  graphical objects 3:1, in both themes. The `--text-*` tokens are tuned to
  clear AA on every surface of their theme; `--track-beginner` is for
  borders and icons, not small text. Re-check any pairing you introduce
  under `[data-theme="dark"]` too.
- Never colour alone: correct gets a word or a check icon; a measured gate
  gets the M glyph; chart series get labels or markers.

## 4. Keyboard and focus

- Every interactive element is reachable in DOM order and visibly focused
  (`:focus-visible`, 2px `--accent`, 2px offset).
- Focus is not obscured by sticky bars (WCAG 2.4.11): add
  `scroll-margin-top` equal to the sticky header.
- Dialogs trap focus, close on Escape and return focus to the trigger.
- Skip link to main content on every page with the app shell.
- Custom widgets follow ARIA Authoring Practices: tabs use arrows,
  sliders use arrows plus Page Up/Down and Home/End, menus use arrows and
  Escape.

## 5. Semantics and screen readers

- One `h1` per page; heading levels do not skip.
- Landmarks: `header`, `nav`, `main`, `aside`, `footer`.
- Buttons are `<button>`, links are `<a>`. A clickable `div` is a bug.
- Every control has an accessible name that matches its visible label
  (WCAG 2.5.3).
- Status changes (run finished, answer checked, saved, error) are announced
  with a polite live region; errors that block with `role="alert"`.
- Struck "done" items carry sr-only "(complete)".
- Form errors are linked with `aria-describedby` and named in text.

## 6. Simulations and visualisations

- Every control is a real form control or follows the ARIA slider/
  spinbutton pattern with `aria-valuetext` in words and units
  ("theta 90 degrees").
- Each visual has a text equivalent that updates with state: the current
  state vector or probabilities as a short sentence or a table, reachable by
  screen reader and visible on demand.
- 3D labs: named views and part search are the keyboard path; the canvas
  is not the only way to select a part.
- Charts: title, axis labels with units, data available as a table.
- Images that carry meaning have alt text that states the conclusion, not
  the appearance.

## 7. Mathematics

- KaTeX renders MathML alongside HTML; keep it (do not strip
  `.katex-mathml`).
- Display equations scroll horizontally on narrow screens instead of
  shrinking below readable size.
- Prose names a symbol the first time ("theta, the polar angle") so the
  spoken form makes sense.
- Do not put essential maths only inside an image or SVG without a text
  equivalent.

## 8. Motion

- Respect `prefers-reduced-motion: reduce`: moves become cuts, loops stop,
  autoplay pauses; scientific animations become steps with a Next control.
- Nothing flashes more than three times a second.
- Autoplaying sequences (lab tours) have pause and are paused on any
  pointer interaction.

## 9. Test procedure

Run before calling UI work done:

1. Keyboard only: complete the primary task without a mouse.
2. Screen reader spot check (NVDA on Windows): headings list, landmarks,
   the main control's name and value, the result announcement.
3. Widths 320, 390, 768, 1024, 1440 with no horizontal page scroll.
4. Zoom 200% and 400%.
5. Reduced motion emulated.
6. Contrast of any new colour pairing.

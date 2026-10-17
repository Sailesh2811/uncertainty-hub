# Design review checklist and rubric

Use for every significant design or implementation, and for audits. Polish
does not pass a design that fails a gate.

## Contents

1. Gates (any failure blocks)
2. Weighted rubric
3. Checklist by dimension
4. Severity and report format

---

## 1. Gates

A single "yes" here is a **critical** finding and the work is not done.

- [ ] The primary task is broken, or a control does nothing.
- [ ] A claim, number, figure or simulation is scientifically or
      mathematically wrong.
- [ ] The primary task cannot be completed by keyboard, or its result is not
      perceivable by a screen reader.
- [ ] Text contrast below 4.5:1 (3:1 large) on a primary surface.
- [ ] User work can be lost (buffer, answer, circuit, note) on navigation,
      reload or error.
- [ ] A failure looks like success (silent save failure, empty panel on error).
- [ ] Completion or mastery is granted without evidence.
- [ ] A secret or privileged key reaches the browser.
- [ ] Horizontal page scroll at 320px on a learning page.
- [ ] Text, controls or figures unreadable in either theme (light or dark).
- [ ] Tests or `check:bundle` fail.

## 2. Weighted rubric

Score each dimension 0 to 4, multiply by weight. Maximum 400.

| # | Dimension | Weight | 4 means |
|---|---|---|---|
| 1 | Learning effectiveness | 15 | The screen changes what the learner can do; stage of the progression is clear |
| 2 | Clarity of primary task | 12 | Obvious in 3 seconds; one primary action |
| 3 | Visual hierarchy | 10 | Size and rules carry hierarchy; nothing competes with the task |
| 4 | Interaction discoverability | 10 | Every control's effect is visible; no hidden essential actions |
| 5 | Scientific correctness | 15 | Every claim and view matches the maths and the code; analogies labelled |
| 6 | Accessibility | 12 | Keyboard, screen reader, contrast, motion all pass |
| 7 | Responsive behaviour | 8 | Works at 320 to 1680px with deliberate layout changes |
| 8 | Error handling and recovery | 8 | All states designed; errors say what to do; nothing lost |
| 9 | Performance | 5 | Within budget; no jank on interaction; lazy heavy views |
| 10 | System consistency | 5 | Tokens, components, voice, no dashes |

Score anchors: 0 absent or broken, 1 poor, 2 acceptable with clear gaps,
3 good with minor issues, 4 exemplary.

**Verdict:** any gate fails → **Blocked**. Otherwise ≥ 320 **Ship**,
260 to 319 **Ship after majors fixed**, below 260 **Rework**.

## 3. Checklist by dimension

**Learning effectiveness**
- [ ] Learning outcome stated in one sentence.
- [ ] Only the stages this content needs.
- [ ] Prediction before exploration where a lab exists.
- [ ] Feedback explains why and names the misconception.
- [ ] "Completed" and "Mastered" used correctly.

**Clarity and hierarchy**
- [ ] One `h1`, one primary button.
- [ ] Next action billed largest on dashboards and exits.
- [ ] No nested cards, stat tiles without actions, decorative gradients,
      eyebrow labels for decoration.
- [ ] Prose capped at 68ch.

**Discoverability**
- [ ] Controls are adjacent to the view they change.
- [ ] Every shortcut has a visible equivalent.
- [ ] Disabled states explain themselves.

**Correctness**
- [ ] Symbols identical in prose, figure, controls and formula.
- [ ] Numbers come from the physics modules or data, not typed in markup.
- [ ] Units and provenance (snapshot vs live) shown.
- [ ] Views of one state update together.

**Accessibility** (see accessibility-and-responsive.md)
- [ ] Focus visible and not obscured.
- [ ] Names, roles, values on custom controls.
- [ ] Live region for results.
- [ ] Reduced motion honoured.

**Responsive**
- [ ] 320, 390, 768, 1024, 1440 checked.
- [ ] Media queries live with their base rules.
- [ ] Figures keep their drawn size.

**States**
- [ ] Loading, empty, error, offline, success, disabled, locked, signed out.
- [ ] Real copy for each, in the plain voice, no dashes.

**Performance**
- [ ] No new eager dependency; `check:bundle` passes.
- [ ] Slider-driven work throttled; heavy compute off the render path.

**Consistency**
- [ ] Tokens only; no raw hex below `:root` except paper surfaces.
- [ ] Checked in dark mode: no white plates, literal SVG colours or
      paper-tinted shadows; every new token has a dark value.
- [ ] Existing components reused.
- [ ] Cyan only for measured state; danger only for errors.

## 4. Severity and report format

- **Critical:** a gate failure. Fix before anything else.
- **Major:** costs learning or task success for many users (unclear primary
  action, misleading feedback, broken mobile layout of a secondary flow).
- **Minor:** inconsistency or polish (off-scale spacing, wrong token,
  slightly heavy heading).

Report each finding as:

```
[Severity] file:line  What is wrong. Who it hurts and how. The fix.
```

End with the rubric table, the verdict, what was verified (and how), and
what was not verified.

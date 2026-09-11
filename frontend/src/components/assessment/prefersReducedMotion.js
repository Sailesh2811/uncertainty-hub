// Shared between LiveVizPanel and CodeTracePanel — same check
// lesson_heroes' animejs components already make individually; pulled out
// here once it has two call sites instead of copied a third time.
export const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

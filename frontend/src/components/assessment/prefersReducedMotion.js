// Shared by the assessment panels and plots that animate with animejs, so
// the reduced-motion check is written once.
export const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

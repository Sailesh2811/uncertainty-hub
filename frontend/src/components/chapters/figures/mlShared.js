/**
 * Shared helpers for the Statistical Learning figures (Ml...) and the
 * learning basics lab. The scatter plot itself is MlScatter.jsx.
 */

/** A plot box of `size` units square, with `pad` units for tick labels. */
export function plotScales(bounds, size = 220, pad = 18) {
  const [x0, x1, y0, y1] = bounds
  const span = size - pad - 6
  const sx = (x) => pad + (span * (x - x0)) / (x1 - x0)
  const sy = (y) => 6 + (span * (y1 - y)) / (y1 - y0)
  return { sx, sy, left: pad, right: pad + span, top: 6, bottom: 6 + span, span, size }
}

/** Class colours: class 1 in the chapter accent (the site accent outside a chapter, as in the lab), class 0 in grey. Not an error colour: a class is a result. */
export const CLASS_FILL = ['var(--text-secondary)', 'var(--ch-accent, var(--accent))']

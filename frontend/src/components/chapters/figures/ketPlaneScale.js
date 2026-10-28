/**
 * A square SVG plane for the Vectors and Kets figures: `size` units across,
 * origin at the centre, `unit` SVG units per vector unit, y pointing up.
 */
export function plane(size, unit) {
  const c = size / 2
  return {
    size,
    unit,
    x: (v) => c + v * unit,
    y: (v) => c - v * unit,
  }
}

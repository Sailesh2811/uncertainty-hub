// Layout helpers for MbqcGraphDiagram, kept apart so that file exports only a
// component.

/** The key of an undirected edge, smaller vertex first. */
export const edgeKey = (u, v) => (u < v ? `${u}-${v}` : `${v}-${u}`)

/** Grid positions for a rows × cols grid numbered row by row. */
export const gridPos = (rows, cols) => Array.from({ length: rows * cols }, (_, v) => [v % cols, Math.floor(v / cols)])

/** A line laid out left to right. */
export const linePos = (n) => Array.from({ length: n }, (_, v) => [v, 0])

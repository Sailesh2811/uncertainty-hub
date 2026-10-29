/**
 * Shared pieces for the Experiments That Show Quantum Nature figures (Ex...)
 * and QuantumExperimentsLab: linear scales and a path from samples. The
 * plot itself is ExPlot.jsx.
 */
export { svgStyle, scales, path } from './deShared.js'

/** n evenly spaced ticks from a to b. */
export const ticks = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n)

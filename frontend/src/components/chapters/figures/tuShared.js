/**
 * Formatting shared by the Turing Machines figures (Tu...) and
 * TuringMachineLab. Plain JS, no JSX.
 */

import { sci } from './nlShared.js'

/** A duration in seconds as the most readable unit. */
export function duration(s) {
  const YEAR = 365.25 * 24 * 3600
  if (s < 1e-6) return `${sci(s * 1e9, 2)} ns`
  if (s < 1e-3) return `${sci(s * 1e6, 2)} µs`
  if (s < 1) return `${sci(s * 1e3, 2)} ms`
  if (s < 60) return `${sci(s, 2)} s`
  if (s < 3600) return `${sci(s / 60, 2)} min`
  if (s < 86400) return `${sci(s / 3600, 2)} h`
  if (s < YEAR) return `${sci(s / 86400, 2)} days`
  return `${sci(s / YEAR, 2)} years`
}

/** The input/example each lab and figure machine starts from. */
export const MACHINE_INPUTS = {
  increment: '1011',
  palindrome: '0110',
  unary: '111+11',
  runaway: '1',
}

/** Bits as a string, "1, 1, 0". */
export const bitList = (bits) => bits.join(', ')

/** The colour names used for 3-colouring, in colour index order. */
export const COLOUR_NAMES = ['red', 'green', 'blue']

/**
 * Formatting shared by the RF, IQ and Noise figures (Rf...) and RfBenchLab.
 * Plain JS, no JSX.
 */

import { num, sci } from './nlShared.js'

export { num, sci }

/** A ratio in dB to one decimal; "no image" when the image is exactly zero. */
export const db = (v, d = 1) => (Number.isFinite(v) ? `${num(v, d)} dB` : 'no image')

/** A percentage to the given decimals. */
export const pct = (v, d = 2) => `${num(v * 100, d)}%`

/** A point in the IQ plane as (I, Q). */
export const iq = (p, d = 3) => `(${num(p[0], d)}, ${num(p[1], d)})`

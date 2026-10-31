/**
 * Formatting shared by the Quantum Links figures (Ql...) and QuantumLinkLab.
 * Plain JS, no JSX.
 */

import { num, sci } from './nlShared.js'

export { num, sci }

/** A loss in dB to one decimal. */
export const db = (v) => `${num(v, 1)} dB`

/** A percentage to the given decimals. */
export const pct = (v, d = 2) => `${num(v * 100, d)}%`

/** A key rate per pulse; "none" when no key survives. */
export const rateText = (r) => (r > 0 ? sci(r, 2) : 'none')

/** A length in metres or centimetres. */
export const metres = (m) => (m < 1 ? `${num(m * 100, 1)} cm` : `${num(m, 2)} m`)

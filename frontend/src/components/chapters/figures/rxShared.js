/**
 * Formatting shared by the Receivers and Noise figures (Rx...) and the
 * ReceiverLab. Plain JS, no JSX.
 */
import { num, sci } from './nlShared.js'

export { num, sci }

/** A power in dBm with two decimals and a real minus sign. */
export const dbm = (v) => `${num(v, 2)} dBm`

/** A current in microamperes. */
export const ua = (a, d = 3) => num(a * 1e6, d)

/** A current in nanoamperes. */
export const na = (a, d = 2) => num(a * 1e9, d)

/** A bit error rate, as "2.48 × 10⁻⁸"; anything below 10⁻³⁰⁰ prints as "below 10⁻³⁰⁰". */
export const berText = (b) => (b < 1e-300 ? 'below 10⁻³⁰⁰' : sci(b, 2))

/** The receiver's three noise terms, named as the chapter names them. */
export const NOISE_NAMES = { thermal: 'thermal', shot: 'signal shot', dark: 'dark current' }

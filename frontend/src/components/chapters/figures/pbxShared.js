/**
 * Formatting and bench settings shared by the Photon Experiments figures
 * (Pbx...) and PhotonBenchLab. Plain JS, no JSX.
 */

import { num, sci, whole } from './nlShared.js'

export { num, sci, whole }

/** A percentage to the given decimals. */
export const pct = (v, d = 2) => `${num(v * 100, d)}%`

/** A value with its error, both to d decimals: "2.672 ± 0.010". */
export const pm = (v, s, d = 3) => `${num(v, d)} ± ${num(s, d)}`

/** The pump powers on the source bench, in mW. */
export const PUMPS = [1, 10, 30, 100]

/** Interference filters on the HOM bench, FWHM in nm. */
export const FILTERS_NM = [1, 3, 10]

/** Polarisation mismatch between the two photons on the HOM bench, degrees. */
export const MISMATCH = [0, 20, 45, 90]

/** Source visibilities on the Bell bench. */
export const VISIBILITIES = [1, 0.95, 0.75, 0.7]

/** Accidental coincidences per second per setting on the Bell bench. */
export const ACCIDENTALS = [0, 100, 300]

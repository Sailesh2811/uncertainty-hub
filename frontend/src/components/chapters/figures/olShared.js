/**
 * Formatting shared by the Optical Links figures (Ol...) and LinkBudgetLab.
 * Plain JS, no JSX. Numbers use a real minus sign.
 */
import { num, sci } from './phShared.js'

export { num, sci }

/** A power in dBm, e.g. "−18.5 dBm". */
export const dbm = (v, d = 1) => `${num(v, d)} dBm`

/** A loss or margin in dB, e.g. "5.5 dB". */
export const db = (v, d = 1) => `${num(v, d)} dB`

/** A length in metres or centimetres, whichever reads better. */
export function metres(m) {
  if (m < 1) return `${num(m * 100, 1)} cm`
  return `${num(m, 2)} m`
}

/** An angle in microradians. */
export const microrad = (rad, d = 2) => `${num(rad * 1e6, d)} µrad`

/** Thousands with a comma, for counts. */
export const count = (n) => Math.round(n).toLocaleString('en-US')

/** A frequency in MHz, GHz or THz. */
export function readableHz(hz) {
  if (hz >= 1e12) return `${num(hz / 1e12, 2)} THz`
  if (hz >= 1e9) return `${num(hz / 1e9, 1)} GHz`
  return `${num(hz / 1e6, 0)} MHz`
}

/** The three carriers Fig. 1 compares. */
export const CARRIERS = {
  wifi: { label: 'Wi-Fi, 2.4 GHz', short: 'Wi-Fi', hz: 2.4e9 },
  micro: { label: 'Microwave link, 80 GHz', short: 'Microwave', hz: 80e9 },
  light: { label: 'Light, 1550 nm', short: 'Light', hz: 193.414e12 },
}

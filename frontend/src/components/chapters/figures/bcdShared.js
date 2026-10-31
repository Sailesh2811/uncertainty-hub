/**
 * Formatting and the shared lab settings of the B92, COW and DPS figures
 * (Bcd...) and QkdProtocolsLab. Plain JS, no JSX.
 */
import { formatSci } from '../../../lib/quantum/qkdPipeline.js'

/** A percentage with fixed digits. */
export const pct = (v, d = 1) => `${(100 * v).toFixed(d)}%`

/** A whole number with thousands separators. */
export const whole = (v) => Math.round(v).toLocaleString('en-US')

/** A rate per time slot, or "no key". */
export const rateText = (r) => (r > 0 ? formatSci(r) : 'no key')

/** The settings each lab bench and the chapter quote. */
export const LAB = {
  b92: { n: 10000, ed: 0.033, seed: 11 },
  cow: { n: 300000, mu: 0.5, eta: 0.2, ed: 0.01, seed: 5 },
  dps: { n: 200000, mu: 0.2, eta: 0.1, ed: 0.01, seed: 9 },
}

/** The angles, distances and attack fractions the chips offer. */
export const ANGLES = [22.5, 45, 60]
export const B92_DISTANCES = [10, 20, 30, 40, 60]
export const ATTACKS = [0, 0.25, 0.5, 1]
export const RATE_DISTANCES = [0, 25, 50, 100, 150]

/** A train of DPS phases the figure starts from (0 or π). */
export const DPS_TRAIN = [0, 1, 1, 0, 0, 1, 0, 0]

/** The six COW slots the figure draws: 0, 1, 0, a decoy, 1, 0. */
export const COW_SLOTS = [0, 1, 0, 'decoy', 1, 0]

/**
 * The bins of the figure's train, the monitored pairs (index of the later
 * bin of each pair of neighbouring non-empty pulses), how many cross a bit
 * boundary, and how many Eve breaks by reading slot `eve` (−1 for none).
 */
export function cowFigure(eve = -1) {
  const bins = COW_SLOTS.flatMap((k) => (k === 'decoy' ? [1, 1] : k === 0 ? [1, 0] : [0, 1]))
  const pairs = bins.map((_, i) => i).filter((i) => i > 0 && bins[i] && bins[i - 1])
  const touched = (i) => Math.floor(i / 2) === eve
  return {
    bins,
    pairs,
    boundary: pairs.filter((i) => i % 2 === 0).length,
    broken: pairs.filter((i) => touched(i) || touched(i - 1)).length,
  }
}

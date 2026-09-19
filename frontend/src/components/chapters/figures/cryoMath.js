/**
 * The room around a superconducting qubit: thermal photons, the dilution
 * refrigerator's stages and their heat budget, a pulse as a rotation, and the
 * readout chain's noise. Chapter 5's figures and lab read from here.
 *
 * Sources: Bose-Einstein occupation for the thermal photons; Krinner et al.
 * (2019) for per-line heat loads and stage cooling powers; Motzoi et al.
 * (2009) for the leakage picture; standard dispersive readout SNR scaling.
 */
const H_OVER_K = 4.799e-11 // K per Hz

/** Mean thermal photon number at frequency f (GHz) and temperature T (K). */
export function nbar(fGHz, tK) {
  if (tK <= 0) return 0
  const x = (H_OVER_K * fGHz * 1e9) / tK
  return x > 50 ? 0 : 1 / (Math.exp(x) - 1)
}

/** Residual excited state population of a two level system: n/(1+2n) → n for small n. */
export const excitedPopulation = (fGHz, tK) => { const n = nbar(fGHz, tK); return n / (1 + 2 * n) }

/** The stages of a typical dilution refrigerator, with cooling power in watts. */
export const STAGES = [
  { key: '50K', label: '50 K plate', tK: 50, power: 30 },
  { key: '4K', label: '4 K plate', tK: 4, power: 1.5 },
  { key: 'still', label: 'Still, ~1 K', tK: 0.9, power: 20e-3 },
  { key: 'cp', label: 'Cold plate, ~100 mK', tK: 0.1, power: 400e-6 },
  { key: 'mxc', label: 'Mixing chamber, ~15 mK', tK: 0.015, power: 20e-6 },
]

/** Heat one attenuated drive coax line dumps on each stage, watts (order of magnitude, Krinner 2019). */
export const LINE_LOAD = { '50K': 30e-3, '4K': 1e-3, still: 10e-6, cp: 0.5e-6, mxc: 15e-9 }
/** A cryogenic HEMT amplifier on a readout output line, at 4 K. */
export const HEMT_LOAD_4K = 10e-3

/** Total heat per stage for a machine of `qubits` qubits. */
export function heatBudget(qubits, linesPerQubit, qubitsPerReadoutLine = 8) {
  const drive = qubits * linesPerQubit
  const readout = Math.ceil(qubits / Math.max(qubitsPerReadoutLine, 1))
  const lines = drive + readout * 2 // each readout has an input and an output line
  const load = {}
  for (const s of STAGES) load[s.key] = lines * LINE_LOAD[s.key] + (s.key === '4K' ? readout * HEMT_LOAD_4K : 0)
  return { lines, readout, load }
}

/**
 * Thermal photons reaching the qubit down an attenuated line: each stage's
 * blackbody contribution divided by the attenuation below it.
 * `attenDb` is the attenuation installed at each stage, in dB.
 */
export function photonsAtQubit(fGHz, attenDb = { '4K': 20, still: 0, cp: 20, mxc: 20 }) {
  const chain = [{ tK: 300, key: 'room' }, ...STAGES]
  let total = 0
  for (let i = 0; i < chain.length; i += 1) {
    let below = 0
    for (let j = i + 1; j < chain.length; j += 1) below += attenDb[chain[j].key] || 0
    total += nbar(fGHz, chain[i].tK) / 10 ** (below / 10)
  }
  return total
}

/** Effective temperature that would give n thermal photons at f. */
export const temperatureFromPhotons = (fGHz, n) => (n <= 0 ? 0 : (H_OVER_K * fGHz * 1e9) / Math.log(1 + 1 / n))

/** Rotation angle in degrees from a Rabi frequency (MHz) and duration (ns): θ = 2π Ω t. */
export const rabiAngleDeg = (rabiMHz, tNs) => (360 * rabiMHz * tNs) / 1000

/** π pulse duration in ns for a given Rabi frequency. */
export const piPulseNs = (rabiMHz) => 500 / rabiMHz

/**
 * Leakage to |2⟩ from a pulse that is too fast for the anharmonicity, in
 * schematic form: a square pulse spreads as (Ω/α)²; a DRAG-shaped pulse
 * cancels most of it. Order of magnitude, not a fit.
 */
export const leakage = (rabiMHz, alphaMHz, drag = false) => Math.min(1, (rabiMHz / Math.abs(alphaMHz)) ** 2 * (drag ? 0.01 : 1))

/** Photons a stage's noise temperature adds to a signal at f: kT/hf. */
export const addedNoisePhotons = (tNoiseK, fGHz) => tNoiseK / (H_OVER_K * fGHz * 1e9)

/**
 * Dispersive readout signal to noise in an integration time τ (µs) with n̄
 * probe photons, resonator linewidth κ (MHz), collection efficiency η, and
 * n_add noise photons from the first amplifier: SNR = √(2 n̄ κ τ η / (1 + n_add)).
 */
export const readoutSnr = (nProbe, kappaMHz, tauUs, eta, nAdd) =>
  Math.sqrt((2 * nProbe * 2 * Math.PI * kappaMHz * tauUs * eta) / (1 + nAdd))

/** Complementary error function, Abramowitz and Stegun 7.1.26, |ε| < 1.5e-7. */
export function erfc(x) {
  const z = Math.abs(x), t = 1 / (1 + 0.3275911 * z)
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-z * z)
  return x >= 0 ? 1 - y : 1 + y
}

/** Readout error for two Gaussian blobs separated by SNR: ½ erfc(SNR / 2). */
export const readoutError = (snr) => 0.5 * erfc(snr / 2)

export const fmtW = (w) => (w >= 1 ? `${w.toFixed(1)} W` : w >= 1e-3 ? `${(w * 1e3).toFixed(1)} mW` : w >= 1e-6 ? `${(w * 1e6).toFixed(1)} µW` : `${(w * 1e9).toFixed(0)} nW`)

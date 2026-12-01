// The physics of the Q-Path sensing track, in the reader's units: a field
// in microtesla, a wait in microseconds, an angle in degrees. A qubit on
// the equator of the globe is a clock: a magnetic field turns its hidden
// dial at a steady rate, DEG_PER_UT_US degrees for every microtesla held
// for every microsecond (the NV centre's rate, 28.02 MHz per millitesla),
// and the front-or-back question reads the angle off as a chance. Every
// number here comes from the course's own modules: lib/quantum/magnetometer
// (the rate, the phase, the contrast left after dephasing, the error bar),
// lib/quantum/ramsey (the field error of N shots), lib/quantum/metrology
// (the front chance of a phase) and lib/quantum/entangledProbes (the GHZ
// fringe and the two decay models). Points are Bloch vectors from
// lib/qpathBloch, so the Globe draws them and Counts measures them.

import { FRONT, applyGateB, runProgramB, sampleAlong } from './qpathBloch'
import {
  GAMMA_MHZ_PER_UT,
  dephasedContrast,
  errorBar,
  fieldPeriod,
  ramseyPhase,
} from './quantum/magnetometer'
import { fieldError } from './quantum/ramsey'
import { pPlus } from './quantum/metrology'
import {
  crossoverTime,
  decodeProbability,
  ghzDeltaPhi,
  ghzVisibility,
  productDeltaPhi,
  qubitCoherence,
} from './quantum/entangledProbes'

export { errorBar, crossoverTime }

const DEG = 180 / Math.PI

/** Degrees the dial turns per microtesla per microsecond: 360 times the NV rate, about 10. */
export const DEG_PER_UT_US = 360 * GAMMA_MHZ_PER_UT

/** The product of field and wait (µT·µs) that makes a quarter turn, and a full one. */
export const QUARTER_TURN_UT_US = 90 / DEG_PER_UT_US
export const FULL_TURN_UT_US = fieldPeriod(1)

/** The angle the dial has turned after a field of `B` µT held for `tau` µs, degrees. */
export function turnDegrees(B, tau) {
  return DEG_PER_UT_US * B * tau
}

/** The point on the globe after the wait: the front point, dial turned by the angle. */
export function afterWait(B, tau) {
  return applyGateB(FRONT, { kind: 'RZ', theta: turnDegrees(B, tau) })
}

/** The whole sequence as a program from the north pole: H, the wait as a dial turn, H. */
export function ramseyProgram(B, tau) {
  return [{ kind: 'H' }, { kind: 'RZ', theta: turnDegrees(B, tau) }, { kind: 'H' }]
}

/** Every point the sequence visits, north pole first. */
export function ramseyPath(B, tau) {
  return runProgramB([0, 0, 1], ramseyProgram(B, tau))
}

/** The chance the front-or-back question answers front: (1 + cos angle) / 2. */
export function frontChance(B, tau, contrast = 1) {
  return pPlus(ramseyPhase(B, tau), contrast)
}

/** Fields that give the same chance at wait `tau`, for one qubit or N linked: the fringe's period in µT. */
export function periodUT(tau, N = 1) {
  return fieldPeriod(tau) / N
}

/**
 * The smallest field that gives a front fraction `frac` at wait `tau`, µT:
 * the inverse of frontChance on the first slope. A fraction outside what
 * the contrast allows is clipped to the nearest end.
 */
export function fieldFromFraction(frac, tau, contrast = 1) {
  const c = Math.max(-1, Math.min(1, (2 * frac - 1) / contrast))
  return (Math.acos(c) * DEG) / (DEG_PER_UT_US * tau)
}

/** Ask the front-or-back question of `shots` fresh copies after the wait. */
export function sampleFront(B, tau, shots, random = Math.random) {
  return sampleAlong(afterWait(B, tau), FRONT, shots, random)
}

/** The field error of `shots` shots at wait `tau` on the steepest slope, µT. */
export function fieldErrorUT(shots, tau, contrast = 1) {
  return fieldError(contrast, shots, tau * 1e-6) * 1e6
}

/** How tall the fringe still is after a wait, with a memory time `t2Star`: exp(−(τ/T2*)²). */
export function waveHeight(tau, t2Star = 2) {
  return dephasedContrast(tau, t2Star)
}

/** The point after the wait, shrunk towards the centre by what the qubit has forgotten. */
export function shrunkPoint(B, tau, t2Star = 2) {
  const c = waveHeight(tau, t2Star)
  return afterWait(B, tau).map((x) => x * c)
}

/** The waits a figure scans, 0.1 to `max` µs on a grid of `step`. */
export function waitGrid(step = 0.1, max = 4) {
  const n = Math.round(max / step)
  return Array.from({ length: n }, (_, i) => Math.round((i + 1) * step * 1000) / 1000)
}

/** The field error at each wait of the grid for a fixed number of shots, with the fringe fading. */
export function errorAgainstWait(shots, t2Star = 2, taus = waitGrid()) {
  return taus.map((tau) => fieldErrorUT(shots, tau, waveHeight(tau, t2Star)))
}

/** The wait on the grid with the smallest field error at fixed shots (T2* over root two). */
export function bestWait(shots, t2Star = 2, taus = waitGrid()) {
  const errors = errorAgainstWait(shots, t2Star, taus)
  let k = 0
  for (let i = 1; i < errors.length; i++) if (errors[i] < errors[k]) k = i
  return { tau: taus[k], error: errors[k] }
}

/** The spread of a list of numbers: the sample standard deviation. */
export function spreadOf(values) {
  const n = values.length
  if (n < 2) return 0
  const mean = values.reduce((s, v) => s + v, 0) / n
  return Math.sqrt(values.reduce((s, v) => s + (v - mean) ** 2, 0) / (n - 1))
}

/* ── Linked sensors ──────────────────────────────────────── */

/** The chance N linked qubits (H, CNOT fan-out, the wait on each, undone) read 0: (1 + cos N·angle) / 2. */
export function linkedChance(N, B, tau) {
  return decodeProbability(N, ramseyPhase(B, tau))
}

/** The angle error of one shot from N separate qubits after a wait, with each forgetting at rate `gamma`. */
export function separateError(N, tau, gamma = 0.5) {
  return productDeltaPhi(N, qubitCoherence(gamma, tau))
}

/** The angle error of one shot from N linked qubits after the same wait: the forgetting multiplies. */
export function linkedError(N, tau, gamma = 0.5) {
  return ghzDeltaPhi(N, ghzVisibility(N, gamma, tau))
}

/* ── Signals in the wild ─────────────────────────────────── */

/**
 * Three fields a sensor might be asked to see, in tesla, as orders of
 * magnitude: the Earth's field at the surface (25 to 65 µT), the heart's
 * field just outside the chest (tens of picotesla, magnetocardiography) and
 * the brain's just outside the scalp (about a hundred femtotesla,
 * magnetoencephalography).
 */
export const SIGNALS = Object.freeze([
  { id: 'earth', label: "The Earth's field", tesla: 5e-5, said: 'about 50 microtesla' },
  { id: 'heart', label: 'A heartbeat', tesla: 5e-11, said: 'about 50 picotesla' },
  { id: 'brain', label: 'A thought in the brain', tesla: 1e-13, said: 'about 100 femtotesla' },
])

/** Whether a sensor's best sensitivity (its `lo`, T/√Hz) reaches a signal in one second of averaging. */
export function reaches(sensor, signal) {
  return sensor.lo <= signal.tesla
}

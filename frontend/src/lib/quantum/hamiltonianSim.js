/**
 * The one-qubit Hamiltonian both the lesson lab and the chapter figures share:
 * H = X + Z. It is the smallest Hamiltonian whose two terms do not commute,
 * which is the entire reason Trotterization exists, and its exact evolution
 * has a closed form, which is what lets every figure check itself against the
 * truth instead of against another approximation.
 *
 * H = X + Z has eigenvalues +/- omega with omega = sqrt(2), because
 * H^2 = X^2 + XZ + ZX + Z^2 = I + I = 2I (the cross terms cancel, since
 * XZ = -ZX). A Hermitian operator whose square is a multiple of the identity
 * evolves the way a spin does: e^{-iHt} = cos(omega t) I - i sin(omega t) H/omega.
 * Applied to |0>, H|0> = X|0> + Z|0> = |1> + |0>, so the closed form below
 * follows directly.
 *
 * This module is the canonical source. HamiltonianLab.jsx (the lesson's guided
 * lab) and figures/hamiltonianSim.js (the chapter's figures) both import from
 * here, so a reader who compares the lab to a figure is comparing the same
 * arithmetic run twice, never two implementations that could quietly drift
 * apart.
 */

const cx = (re, im = 0) => ({ re, im })
const cadd = (a, b) => cx(a.re + b.re, a.im + b.im)
const cmul = (a, b) => cx(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re)
const cabs2 = (a) => a.re * a.re + a.im * a.im
const cconj = (a) => cx(a.re, -a.im)

export { cx, cadd, cmul, cabs2, cconj }

/** omega for H = X + Z, the rate every oscillation in this module runs at. */
export const OMEGA = Math.SQRT2

/** e^{-i theta X} applied to a state [c0, c1]. Exact, no approximation. */
export function expX(state, theta) {
  const c = Math.cos(theta)
  const m = cx(0, -Math.sin(theta))
  return [
    cadd(cmul(cx(c), state[0]), cmul(m, state[1])),
    cadd(cmul(m, state[0]), cmul(cx(c), state[1])),
  ]
}

/** e^{-i theta Z} applied to a state [c0, c1]. Exact, no approximation. */
export function expZ(state, theta) {
  const eMinus = cx(Math.cos(theta), -Math.sin(theta))
  const ePlus = cx(Math.cos(theta), Math.sin(theta))
  return [cmul(eMinus, state[0]), cmul(ePlus, state[1])]
}

/** The starting state, |0>. */
export const ZERO = [cx(1), cx(0)]

/**
 * The exact state at time t under H = X + Z, starting from |0>.
 *
 * Closed form: e^{-iHt}|0> = cos(omega t)|0> - i sin(omega t) (X+Z)|0> / omega,
 * and (X+Z)|0> = |1> + |0>, so both amplitudes carry the same sine term.
 */
export function exactState(t) {
  const c = Math.cos(OMEGA * t)
  const s = Math.sin(OMEGA * t) / OMEGA
  return [cx(c, -s), cx(0, -s)]
}

/**
 * The first-order Trotter approximation with m steps:
 * (e^{-iXt/m} e^{-iZt/m})^m.
 *
 * m = 1 is the naive product e^{-iXt} e^{-iZt} with no splitting at all, which
 * is exactly the comparison the "why non-commuting terms are not free" part of
 * the chapter needs: it is this function at its worst setting.
 */
export function trotter1State(t, m) {
  let state = ZERO
  const step = t / m
  for (let i = 0; i < m; i += 1) {
    state = expX(state, step)
    state = expZ(state, step)
  }
  return state
}

/**
 * The second-order (symmetric) Trotter approximation with m steps:
 * (e^{-iXt/2m} e^{-iZt/m} e^{-iXt/2m})^m.
 *
 * Splitting the first term across the front and back of every repeated step
 * cancels the leading error term of the first-order formula, which is why its
 * error falls faster with the step count at the cost of one extra gate per
 * step.
 */
export function trotter2State(t, m) {
  let state = ZERO
  const half = t / (2 * m)
  const full = t / m
  for (let i = 0; i < m; i += 1) {
    state = expX(state, half)
    state = expZ(state, full)
    state = expX(state, half)
  }
  return state
}

/**
 * Infidelity between two one-qubit states: 1 - |<a|b>|^2.
 *
 * This is the honest error measure (it is 0 exactly when the two states agree
 * up to a global phase, and 1 when they are orthogonal), used in place of a
 * probability difference because two states can share P(1) while disagreeing
 * on phase.
 */
export function infidelity(a, b) {
  const overlap = cadd(cmul(cconj(a[0]), b[0]), cmul(cconj(a[1]), b[1]))
  return Math.max(0, 1 - cabs2(overlap))
}

/** P(1) for a one-qubit state. */
export const pOne = (state) => cabs2(state[1])

/** Gate count for an m-step run: 2 exponentials per step (first order). */
export const gateCount1 = (m) => 2 * m

/** Gate count for an m-step run: 3 exponentials per step (second order). */
export const gateCount2 = (m) => 3 * m

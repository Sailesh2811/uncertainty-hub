// Bell inequality numerics for the bell_inequalities chapter, its figures and
// its lab, on top of lib/quantum/densityMatrix.js (same conventions: A is the
// left tensor factor, matrices are rows of [re, im]).
//
// Not to be confused with lib/quantum/bell.js, the four-amplitude statevector
// module of the Bell State / CHSH project lab, which measures "at angle θ" in
// the Qiskit sense (RY(−2θ), so E = cos 2(θa − θb)). This module uses Bloch
// angles, as the lessons do, so E = cos(a − b).
//
// Measurement settings are Bloch angles in the x-z plane, in degrees: angle a
// is the observable cos a · Z + sin a · X, with outcomes ±1. For Φ+ the
// correlator is E(a, b) = cos(a − b), and the CHSH angles 0°, 90° for Alice
// and 45°, −45° for Bob give S = 2√2. These are the same axes the CHSH game
// in components/simulators/chshGame.js measures along (CHSH_ALICE, CHSH_BOB).

import {
  PAULI, PAIRS, KETS, kron, densityOf, matAdd, matScale, identity, traceProduct, ketKron,
} from './densityMatrix.js'

const DEG = Math.PI / 180

/** cos a · Z + sin a · X for a Bloch angle a in degrees. */
export function observable(a) {
  return matAdd(matScale(PAULI.Z, Math.cos(a * DEG)), matScale(PAULI.X, Math.sin(a * DEG)))
}

/** E(a, b) = Tr ρ (A_a ⊗ B_b): P(same) − P(different). */
export function correlator(rho, a, b) {
  return traceProduct(rho, kron(observable(a), observable(b)))
}

/** S = E(a0, b0) + E(a0, b1) + E(a1, b0) − E(a1, b1). */
export function chsh(rho, { a0, a1, b0, b1 }) {
  return correlator(rho, a0, b0) + correlator(rho, a0, b1) + correlator(rho, a1, b0) - correlator(rho, a1, b1)
}

export const CHSH_ANGLES = { a0: 0, a1: 90, b0: 45, b1: -45 }
export const TSIRELSON = 2 * Math.SQRT2

/** The CHSH game win rate for a CHSH value S: ½ + S/8. */
export const winRate = (S) => 0.5 + S / 8

/** v·Φ+ + (1 − v)·I/4: Φ+ seen with visibility v. */
export function noisyBell(v) {
  return matAdd(matScale(densityOf(PAIRS['Φ+']), v), matScale(identity(4), (1 - v) / 4))
}

/**
 * The sixteen deterministic local strategies: each party answers ±1 as a fixed
 * function of its own setting. Returns each with its CHSH value, which is
 * always +2 or −2, because A0(B0 + B1) + A1(B0 − B1) has one bracket 0 and the
 * other ±2.
 */
export function deterministicStrategies() {
  const out = []
  for (const A0 of [1, -1]) for (const A1 of [1, -1]) for (const B0 of [1, -1]) for (const B1 of [1, -1]) {
    out.push({ A0, A1, B0, B1, S: A0 * B0 + A0 * B1 + A1 * B0 - A1 * B1 })
  }
  return out
}

/**
 * The detection loophole. Each detector clicks with probability η; on a
 * missed click the party answers +1. With a maximally entangled pair (no
 * bias in either party's own outcomes) the CHSH value seen is
 * η² S + 2(1 − η)². It beats 2 only for η above 2/(1 + √2) ≈ 0.828.
 */
export const detectedChsh = (eta, S = TSIRELSON) => eta * eta * S + 2 * (1 - eta) ** 2
export const DETECTION_THRESHOLD = 2 / (1 + Math.SQRT2)

/** ⟨A_a ⊗ I⟩ and ⟨I ⊗ B_b⟩: each side's own average outcome. */
export const marginalA = (rho, a) => traceProduct(rho, kron(observable(a), identity(2)))
export const marginalB = (rho, b) => traceProduct(rho, kron(identity(2), observable(b)))

/**
 * The correlator seen when each detector clicks with probability η and a
 * silent detector answers +1: η²E + η(1 − η)(⟨A⟩ + ⟨B⟩) + (1 − η)².
 */
export function lossyCorrelator(rho, a, b, eta) {
  return eta * eta * correlator(rho, a, b)
    + eta * (1 - eta) * (marginalA(rho, a) + marginalB(rho, b))
    + (1 - eta) ** 2
}

/** S with detector efficiency η on both sides; detectedChsh is its Φ+ case. */
export function lossyChsh(rho, { a0, a1, b0, b1 }, eta = 1) {
  return lossyCorrelator(rho, a0, b0, eta) + lossyCorrelator(rho, a0, b1, eta)
    + lossyCorrelator(rho, a1, b0, eta) - lossyCorrelator(rho, a1, b1, eta)
}

/**
 * Play the CHSH game for `rounds` rounds: random questions, outcomes drawn
 * from P(a, b) = (1 + a⟨A⟩ + b⟨B⟩ + ab E)/4, then each side's outcome is
 * replaced by +1 when its detector misses. Returns the number of wins.
 */
export function playLossyChsh(rho, angles, { eta = 1, rounds = 1000, rng = Math.random } = {}) {
  const axes = [[angles.a0, angles.a1], [angles.b0, angles.b1]]
  let wins = 0
  for (let i = 0; i < rounds; i += 1) {
    const x = rng() < 0.5 ? 0 : 1
    const y = rng() < 0.5 ? 0 : 1
    const a = axes[0][x]
    const b = axes[1][y]
    const mA = marginalA(rho, a)
    const mB = marginalB(rho, b)
    const E = correlator(rho, a, b)
    const r = rng()
    let acc = 0
    let outA = 1
    let outB = 1
    for (const [oa, ob] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      acc += (1 + oa * mA + ob * mB + oa * ob * E) / 4
      if (r < acc) { outA = oa; outB = ob; break }
    }
    if (rng() >= eta) outA = 1
    if (rng() >= eta) outB = 1
    const agree = outA === outB
    if (agree === !(x === 1 && y === 1)) wins += 1
  }
  return wins
}

// ── GHZ ─────────────────────────────────────────────────────────────────────

const S2 = Math.SQRT1_2
/** (|000⟩ + |111⟩)/√2, index 4a + 2b + c with the first qubit the high bit. */
export const GHZ = Array.from({ length: 8 }, (_, i) => (i === 0 || i === 7 ? [S2, 0] : [0, 0]))

/** ⟨GHZ| P₁ ⊗ P₂ ⊗ P₃ |GHZ⟩ for a string such as 'XYY'. */
export function ghzExpectation(settings, psi = GHZ) {
  const op = kron(kron(PAULI[settings[0]], PAULI[settings[1]]), PAULI[settings[2]])
  return traceProduct(densityOf(psi), op)
}

/** The four GHZ checks and what quantum mechanics says each product is. */
export const GHZ_CHECKS = [
  { settings: 'XXX', product: 1 },
  { settings: 'XYY', product: -1 },
  { settings: 'YXY', product: -1 },
  { settings: 'YYX', product: -1 },
]

/**
 * How many of the four checks a list of pre-agreed answers passes. `values`
 * is [{ X, Y }, { X, Y }, { X, Y }], each ±1. The product of the last three
 * checks is X₁X₂X₃(Y₁Y₂Y₃)², so it always equals the first check's value
 * and at most three of the four can pass.
 */
export function ghzScore(values) {
  return GHZ_CHECKS.filter(({ settings, product }) => (
    values.reduce((p, v, q) => p * v[settings[q]], 1) === product
  )).length
}

/** A product state, for contrast: |0⟩|+⟩ gives no violation at any angles. */
export const PRODUCT_ZERO_PLUS = densityOf(ketKron(KETS['|0>'], KETS['|+>']))

/**
 * The two qubit arithmetic chapter 5's figures share.
 *
 * Chapters 2 and 4 each put their algebra in one module for the same reason,
 * and here the argument is strongest of all: chapter 5's entire subject is a
 * property of a four amplitude state (whether it factors), and ten figures
 * each deciding for themselves what "factors" means would be ten different
 * lessons.
 *
 * Ordering convention, fixed once and used everywhere below: the state is
 *
 *     alpha |00> + beta |01> + gamma |10> + delta |11>
 *
 * and the LEFT digit is qubit A, the right is qubit B. That matches how the
 * chapter reads the kets out loud and how the circuit figures draw the wires,
 * with A on top. It does not match Qiskit's little endian convention, which is
 * a real difference a reader will meet the moment they leave this course, so
 * the chapter says so rather than letting them discover it in a bug report.
 *
 * Complex numbers are gateMath's plain {re, im} objects throughout.
 */

import { c, cmul, cadd, abs2, cabs } from './gateMath.js'

const R2 = Math.SQRT1_2

const conj = (z) => ({ re: z.re, im: -z.im })
const csub = (a, b) => ({ re: a.re - b.re, im: a.im - b.im })

/** The four basis labels, in the order every amplitude array uses. */
export const KETS = Object.freeze(['|00⟩', '|01⟩', '|10⟩', '|11⟩'])

/** One single qubit state tensored with another: A first, B second. */
export function tensor(a, b) {
  return [
    cmul(a[0], b[0]),
    cmul(a[0], b[1]),
    cmul(a[1], b[0]),
    cmul(a[1], b[1]),
  ]
}

/** The four probabilities, in KETS order. */
export const probs4 = (psi) => psi.map(abs2)

/**
 * How entangled a pure two qubit state is, from 0 to 1.
 *
 * This is the concurrence, and for two qubits it is exactly twice the size of
 * the quantity that has to vanish for the state to factor. That is not a
 * coincidence and it is the reason part 02 can hand the reader a test they can
 * apply by hand: work out alpha*delta - beta*gamma, and if it is zero the two
 * qubits are genuinely two qubits.
 */
export function concurrence(psi) {
  return 2 * cabs(csub(cmul(psi[0], psi[3]), cmul(psi[1], psi[2])))
}

/** The number the product test asks about: alpha*delta - beta*gamma. */
export const crossTerm = (psi) => csub(cmul(psi[0], psi[3]), cmul(psi[1], psi[2]))

export const isEntangled = (psi, tol = 1e-9) => concurrence(psi) > tol

/**
 * The Bloch vector of one qubit on its own.
 *
 * Tracing the partner out is what "on its own" means, and the result is the
 * only honest picture of half of an entangled pair: for a Bell state it comes
 * back as (0, 0, 0), the centre of the sphere, which is not a state on the
 * surface and cannot be drawn as an arrow. Part 05 is built on that.
 */
export function reducedBloch(psi, which) {
  const [a, b, g, d] = psi
  // rho01 for A pairs the A=0 branch with the A=1 branch; for B it pairs the
  // B=0 branch with the B=1 branch. Everything else follows from rho = (I + r.sigma)/2.
  const r01 = which === 'A'
    ? cadd(cmul(a, conj(g)), cmul(b, conj(d)))
    : cadd(cmul(a, conj(b)), cmul(g, conj(d)))
  const p0 = which === 'A'
    ? abs2(a) + abs2(b)
    : abs2(a) + abs2(g)
  return { x: 2 * r01.re, y: -2 * r01.im, z: 2 * p0 - 1 }
}

/** The length of that vector: 1 for a qubit with a state of its own, 0 for half a Bell pair. */
export function blochLength(psi, which) {
  const r = reducedBloch(psi, which)
  return Math.hypot(r.x, r.y, r.z)
}

/* ── Gates ───────────────────────────────────────────────── */

/** A one qubit gate applied to A or B, leaving the other alone. */
export function applyOn(U, which, psi) {
  const out = [c(0), c(0), c(0), c(0)]
  for (let i = 0; i < 4; i += 1) {
    // The bit this gate acts on, and the index of the partner state that
    // shares every other bit with i.
    const bit = which === 'A' ? (i >> 1) & 1 : i & 1
    const other = which === 'A' ? i ^ 0b10 : i ^ 0b01
    const from0 = bit === 0 ? i : other
    const from1 = bit === 0 ? other : i
    out[i] = cadd(cmul(U[bit][0], psi[from0]), cmul(U[bit][1], psi[from1]))
  }
  return out
}

/** CNOT with A as the control: |10> and |11> swap. */
export const cnotAB = (psi) => [psi[0], psi[1], psi[3], psi[2]]

/** CNOT with B as the control: |01> and |11> swap. */
export const cnotBA = (psi) => [psi[0], psi[3], psi[2], psi[1]]

/* ── Named states ────────────────────────────────────────── */

export const KET00 = [c(1), c(0), c(0), c(0)]

export const BELL = {
  'Φ+': [c(R2), c(0), c(0), c(R2)],
  'Φ−': [c(R2), c(0), c(0), c(-R2)],
  'Ψ+': [c(0), c(R2), c(R2), c(0)],
  'Ψ−': [c(0), c(R2), c(-R2), c(0)],
}

/* ── Measurement ─────────────────────────────────────────── */

/**
 * A measurement axis for one qubit, as its two answers.
 *
 * Same convention as chapter 4's measureMath: theta is measured from the z
 * axis, so 0 is the 0-or-1 question and 90 degrees is the +-or-- question.
 */
export function axis(theta) {
  const co = Math.cos(theta / 2)
  const si = Math.sin(theta / 2)
  return [[c(co), c(si)], [c(si), c(-co)]]
}

/** The four joint probabilities for measuring A along one axis and B along another. */
export function jointProbs(psi, basisA, basisB) {
  const out = []
  for (let i = 0; i < 2; i += 1) {
    for (let j = 0; j < 2; j += 1) {
      const bra = tensor(basisA[i], basisB[j])
      let amp = c(0)
      for (let k = 0; k < 4; k += 1) amp = cadd(amp, cmul(conj(bra[k]), psi[k]))
      out.push(abs2(amp))
    }
  }
  return out
}

/**
 * The correlation between the two answers: +1 if they always agree, −1 if they
 * always disagree, 0 if knowing one tells you nothing about the other.
 *
 * This is the quantity the Bell test is about, and it is worth noting that it
 * is a property of the pair of questions rather than of either qubit.
 */
export function correlation(psi, basisA, basisB) {
  const [pAA, pAB, pBA, pBB] = jointProbs(psi, basisA, basisB)
  return pAA - pAB - pBA + pBB
}

/** What one qubit alone reports, ignoring the partner entirely. */
export function marginal(psi, which, basis) {
  const other = axis(0)
  const p = which === 'A' ? jointProbs(psi, basis, other) : jointProbs(psi, other, basis)
  return which === 'A' ? [p[0] + p[1], p[2] + p[3]] : [p[0] + p[2], p[1] + p[3]]
}

/**
 * Measuring one qubit and leaving the other alive.
 *
 * Returns the outcome's probability and the state the pair is left in. The
 * partner is not measured and does not collapse on its own: what collapses is
 * the joint state, which is the distinction part 06 exists to make.
 */
export function measureOne(psi, which, basis, outcomeIndex) {
  const answer = basis[outcomeIndex]
  const out = [c(0), c(0), c(0), c(0)]
  let norm = 0
  // Project onto `answer` for the measured qubit, keeping the partner's
  // amplitudes untouched, then renormalise.
  for (let partner = 0; partner < 2; partner += 1) {
    let amp = c(0)
    for (let k = 0; k < 2; k += 1) {
      const idx = which === 'A' ? (k << 1) | partner : (partner << 1) | k
      amp = cadd(amp, cmul(conj(answer[k]), psi[idx]))
    }
    for (let k = 0; k < 2; k += 1) {
      const idx = which === 'A' ? (k << 1) | partner : (partner << 1) | k
      out[idx] = cadd(out[idx], cmul(answer[k], amp))
    }
    norm += abs2(amp)
  }
  if (norm < 1e-12) return { p: 0, psi }
  const s = 1 / Math.sqrt(norm)
  return { p: norm, psi: out.map((z) => ({ re: z.re * s, im: z.im * s })) }
}

/** A seeded generator, as in chapter 4: a figure must not re-roll on re-render. */
export function rng(seed) {
  let x = (seed | 0) || 1
  return () => {
    x = (x * 1664525 + 1013904223) % 4294967296
    return x / 4294967296
  }
}

/** One index drawn according to `probs`. */
export function draw(probs, next) {
  let r = next()
  for (let i = 0; i < probs.length; i += 1) {
    r -= probs[i]
    if (r <= 0) return i
  }
  return probs.length - 1
}

/** An amplitude written the way the chapter writes one. */
export function fmt4(z, places = 2) {
  const r = (v) => {
    const s = v.toFixed(places)
    return s === `-${(0).toFixed(places)}` ? (0).toFixed(places) : s
  }
  if (Math.abs(z.im) < 0.005) return r(z.re)
  if (Math.abs(z.re) < 0.005) return `${r(z.im)}i`
  return `${r(z.re)} ${z.im < 0 ? '−' : '+'} ${r(Math.abs(z.im))}i`
}

/** The name of a state, when it happens to be one the chapter has named. */
export function name4(psi, tol = 0.01) {
  const candidates = [
    ...Object.entries(BELL),
    ['|00⟩', KET00],
    ['|01⟩', [c(0), c(1), c(0), c(0)]],
    ['|10⟩', [c(0), c(0), c(1), c(0)]],
    ['|11⟩', [c(0), c(0), c(0), c(1)]],
  ]
  for (const [label, v] of candidates) {
    let ip = c(0)
    for (let k = 0; k < 4; k += 1) ip = cadd(ip, cmul(conj(v[k]), psi[k]))
    if (Math.abs(cabs(ip) - 1) < tol) return label
  }
  return null
}

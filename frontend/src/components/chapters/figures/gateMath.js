/**
 * The 2x2 complex arithmetic the gate figures share.
 *
 * Chapter 1's figures each carried their own trigonometry, which was right:
 * they were each drawing a different thing and shared nothing but a slider.
 * Chapter 2 is different. Nine of its ten figures apply a gate to a state and
 * read the answer back, so they either share one multiplication or they
 * disagree with each other about what H|1> is, and a chapter whose figures
 * quietly disagree is worse than one with no figures at all.
 *
 * Complex numbers are plain `{re, im}` objects rather than a class. They are
 * created a few thousand times a second while a slider is dragged, they are
 * never mutated, and a class here would buy nothing but a prototype lookup.
 */

export const c = (re = 0, im = 0) => ({ re, im })

export const cadd = (a, b) => ({ re: a.re + b.re, im: a.im + b.im })

export const cmul = (a, b) => ({
  re: a.re * b.re - a.im * b.im,
  im: a.re * b.im + a.im * b.re,
})

export const cscale = (a, k) => ({ re: a.re * k, im: a.im * k })

/** |z|², which is the probability. Never |z|, because the Born rule squares. */
export const abs2 = (z) => z.re * z.re + z.im * z.im

export const cabs = (z) => Math.sqrt(abs2(z))

/** The phase angle in radians, in (-pi, pi]. */
export const carg = (z) => Math.atan2(z.im, z.re)

const R2 = 1 / Math.SQRT2

/**
 * The named gates, each as [[a, b], [c, d]] of complex entries.
 *
 * Written out in full rather than built from a rotation formula. The reader
 * meets these as four literal grids of numbers long before they meet
 * R_n(theta), and a figure that derived H from a half-angle would be showing
 * them a matrix they cannot yet check by hand.
 */
export const GATES = {
  I: [[c(1), c(0)], [c(0), c(1)]],
  X: [[c(0), c(1)], [c(1), c(0)]],
  Y: [[c(0), c(0, -1)], [c(0, 1), c(0)]],
  Z: [[c(1), c(0)], [c(0), c(-1)]],
  H: [[c(R2), c(R2)], [c(R2), c(-R2)]],
  S: [[c(1), c(0)], [c(0), c(0, 1)]],
  T: [[c(1), c(0)], [c(0), c(R2, R2)]],
}

/**
 * The general phase gate P(phi), which chapter 3 needs and chapter 2 did not.
 *
 * S and T are the cases phi = pi/2 and pi/4, and Z is phi = pi. Chapter 3 turns
 * the phase into a slider, so it needs the family rather than the three named
 * members of it. Note this is not the same matrix as rz(phi): they differ by a
 * global phase, which no measurement can see, so either would draw the same
 * figure. P is used because it is the one written on a circuit diagram.
 */
export const pgate = (phi) => [
  [c(1), c(0)],
  [c(0), c(Math.cos(phi), Math.sin(phi))],
]

/** A rotation of the Bloch sphere by `theta` radians about the z axis. */
export const rz = (theta) => [
  [c(Math.cos(-theta / 2), Math.sin(-theta / 2)), c(0)],
  [c(0), c(Math.cos(theta / 2), Math.sin(theta / 2))],
]

/** About the x axis. */
export const rx = (theta) => {
  const co = Math.cos(theta / 2)
  const si = Math.sin(theta / 2)
  return [[c(co), c(0, -si)], [c(0, -si), c(co)]]
}

/** About the y axis. */
export const ry = (theta) => {
  const co = Math.cos(theta / 2)
  const si = Math.sin(theta / 2)
  return [[c(co), c(-si)], [c(si), c(co)]]
}

/** U|psi>, the whole of what applying a gate means. */
export const apply = (U, psi) => [
  cadd(cmul(U[0][0], psi[0]), cmul(U[0][1], psi[1])),
  cadd(cmul(U[1][0], psi[0]), cmul(U[1][1], psi[1])),
]

/** Gates left to right in reading order: applyAll([H, X], psi) is X(H psi). */
export const applyAll = (list, psi) => list.reduce((s, U) => apply(U, s), psi)

export const KET0 = [c(1), c(0)]
export const KET1 = [c(0), c(1)]
export const KETP = [c(R2), c(R2)]
export const KETM = [c(R2), c(-R2)]

/**
 * The Bloch coordinates of a state, which is what every gate figure needs to
 * draw an arrow. Global phase drops out here by construction, which is the
 * honest reason the sphere is only three numbers wide.
 */
export function bloch([a, b]) {
  const conj = { re: a.re, im: -a.im }
  const ab = cmul(conj, b)
  return { x: 2 * ab.re, y: 2 * ab.im, z: abs2(a) - abs2(b) }
}

/**
 * A short name for a state when it happens to be one the reader knows.
 *
 * Compared up to global phase, because that is the equivalence the chapter
 * spends a part arguing for: after S S Z the |1> amplitude comes back as -1
 * rather than 1, and a readout that called that "not |1>" would be teaching
 * the opposite of the text beside it.
 */
const NAMED = [
  { ket: '|0⟩', v: KET0 },
  { ket: '|1⟩', v: KET1 },
  { ket: '|+⟩', v: KETP },
  { ket: '|−⟩', v: KETM },
  { ket: '|+i⟩', v: [c(R2), c(0, R2)] },
  { ket: '|−i⟩', v: [c(R2), c(0, -R2)] },
]

export function name(psi, tol = 0.01) {
  for (const cand of NAMED) {
    // <cand|psi> has magnitude 1 exactly when the two agree up to a phase.
    const ip = cadd(
      cmul({ re: cand.v[0].re, im: -cand.v[0].im }, psi[0]),
      cmul({ re: cand.v[1].re, im: -cand.v[1].im }, psi[1]),
    )
    if (Math.abs(cabs(ip) - 1) < tol) return cand.ket
  }
  return null
}

/** A complex amplitude written the way the chapter writes one. */
export function fmt(z, places = 2) {
  const re = z.re
  const im = z.im
  const r = (v) => {
    const s = v.toFixed(places)
    return s === `-${(0).toFixed(places)}` ? (0).toFixed(places) : s
  }
  // toFixed emits an ASCII hyphen. The prose beside every figure writes a
  // real minus sign, and the two must not appear in the same sentence.
  const minus = (s) => s.replace('-', '−')
  if (Math.abs(im) < 0.005) return minus(r(re))
  if (Math.abs(re) < 0.005) return `${minus(r(im))}i`
  return `${minus(r(re))} ${im < 0 ? '−' : '+'} ${r(Math.abs(im))}i`
}

/**
 * |psi> = a|0> + b|1>, as one string.
 *
 * A real negative beta is written as a subtraction rather than as a plus in
 * front of a minus. Chapter 2 part 04 is entirely about that one sign, so the
 * readout has to spell it the way the prose beside it does: |-> is
 * 0.71 |0> - 0.71 |1>, never 0.71 |0> + -0.71 |1>.
 */
export function ket(psi, places = 2) {
  const b = psi[1]
  if (Math.abs(b.im) < 0.005 && b.re < -0.005) {
    return `${fmt(psi[0], places)} |0⟩ − ${fmt(c(-b.re), places)} |1⟩`
  }
  // A beta with both parts printed reads as three terms without brackets:
  // 0.71 |0> + 0.50 + 0.50i |1>. Bracket it so the ket stays two terms.
  const bs = fmt(b, places)
  const both = Math.abs(b.re) >= 0.005 && Math.abs(b.im) >= 0.005
  return `${fmt(psi[0], places)} |0⟩ + ${both ? `(${bs})` : bs} |1⟩`
}

export const probs = (psi) => [abs2(psi[0]), abs2(psi[1])]

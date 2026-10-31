/**
 * Complex numbers for the Complex Numbers lesson (QTM 01, Mathematical
 * Methods for Quantum Technologies).
 *
 * Small and self-contained on purpose: a complex number is a plain object
 * { re, im }, every operation is written out the way the chapter teaches it,
 * and angles in the public helpers are in degrees, because that is what the
 * figures, the lab and the quiz show. The chapter test pins every worked
 * example against these functions, and the lab test pins every number the
 * guided experiments quote.
 */

export const cx = (re = 0, im = 0) => ({ re, im })
export const I = cx(0, 1)
export const ONE = cx(1, 0)

export const deg = (rad) => (rad * 180) / Math.PI
export const rad = (d) => (d * Math.PI) / 180

/** (a + bi) + (c + di) = (a + c) + (b + d)i: arrows placed tip to tail. */
export const add = (z, w) => cx(z.re + w.re, z.im + w.im)
export const sub = (z, w) => cx(z.re - w.re, z.im - w.im)
export const scale = (z, k) => cx(z.re * k, z.im * k)

/** FOIL with i² = −1: (a + bi)(c + di) = (ac − bd) + (ad + bc)i. */
export const mul = (z, w) => cx(z.re * w.re - z.im * w.im, z.re * w.im + z.im * w.re)

/** The conjugate a − bi: the reflection in the real axis. */
export const conj = (z) => cx(z.re, -z.im)

/** |z|² = a² + b² = z z̄. */
export const abs2 = (z) => z.re * z.re + z.im * z.im
/** |z| = √(a² + b²), the length of the arrow. */
export const abs = (z) => Math.hypot(z.re, z.im)

/** The angle (argument) in degrees, in (−180°, 180°], from atan2 so the quadrant is right. */
export const argDeg = (z) => deg(Math.atan2(z.im, z.re))

/** The naive angle atan(b/a), which is wrong whenever a < 0. Kept for the trap figure. */
export const naiveArgDeg = (z) => (z.re === 0 ? (z.im >= 0 ? 90 : -90) : deg(Math.atan(z.im / z.re)))

/** Which quadrant a point lies in: 1 to 4, or 0 on an axis. */
export function quadrant(z, eps = 1e-12) {
  if (Math.abs(z.re) < eps || Math.abs(z.im) < eps) return 0
  if (z.re > 0) return z.im > 0 ? 1 : 4
  return z.im > 0 ? 2 : 3
}

/** e^{iθ} = cos θ + i sin θ, θ in degrees. */
export const expi = (thetaDeg) => cx(Math.cos(rad(thetaDeg)), Math.sin(rad(thetaDeg)))

/** r e^{iθ} = r cos θ + i r sin θ, θ in degrees. */
export const fromPolar = (r, thetaDeg) => scale(expi(thetaDeg), r)

/** z / w = z w̄ / |w|². */
export function div(z, w) {
  const d = abs2(w)
  if (d === 0) throw new RangeError('Division by zero')
  return scale(mul(z, conj(w)), 1 / d)
}

/** z, z·w, z·w², … : n repeated multiplications by w, n + 1 points. */
export function powersOf(z, w, n) {
  const out = [z]
  for (let k = 0; k < n; k += 1) out.push(mul(out[out.length - 1], w))
  return out
}

/** z, iz, i²z, i³z: the four quarter turns. */
export const quarterTurns = (z) => powersOf(z, I, 3)

/**
 * |z1 + z2|² = |z1|² + |z2|² + 2 Re(z1 z̄2). For two arrows of the same
 * length r at angle Δ apart this is 2r²(1 + cos Δ): 4r² when they point the
 * same way, 0 when they point opposite ways.
 */
export const interference = (z1, z2) => abs2(add(z1, z2))
export const crossTerm = (z1, z2) => 2 * mul(z1, conj(z2)).re
export const equalInterference = (r, deltaDeg) => 2 * r * r * (1 + Math.cos(rad(deltaDeg)))

/* ── Phase on a two-amplitude state ───────────────────────────────────── */

/** The state (1/√2)(1, e^{iφ}), φ in degrees. */
export const relativePhaseState = (phiDeg) => [cx(Math.SQRT1_2, 0), scale(expi(phiDeg), Math.SQRT1_2)]

/** Multiply every amplitude by the same e^{iθ}: a global phase. */
export const withGlobalPhase = (amps, thetaDeg) => amps.map((a) => mul(a, expi(thetaDeg)))

/** The probabilities of the two outcomes, |α|² and |β|². */
export const outcomeProbs = ([alpha, beta]) => [abs2(alpha), abs2(beta)]

/**
 * The probability |α + β|²/2: what a measurement after a Hadamard gate reads
 * as its first outcome (the single gates and superposition lessons). It is
 * the one number here that sees the relative phase: (1 + cos φ)/2 for
 * (1/√2)(1, e^{iφ}).
 */
export const plusProb = ([alpha, beta]) => abs2(add(alpha, beta)) / 2

/* ── Display ──────────────────────────────────────────────────────────── */

const MINUS = '−'

/** A real number to `d` places with a true minus sign and no "−0". */
export function fmt(x, d = 3) {
  const s = Math.abs(x).toFixed(d)
  const zero = Number(s) === 0
  return `${x < 0 && !zero ? MINUS : ''}${s}`
}

/** "3.000 + 4.000i", "−1.000 − 2.000i". */
export function fmtC(z, d = 3) {
  const imNeg = z.im < 0 && Number(Math.abs(z.im).toFixed(d)) !== 0
  return `${fmt(z.re, d)} ${imNeg ? MINUS : '+'} ${Math.abs(z.im).toFixed(d)}i`
}

/** An angle in degrees to `d` places; −180° shows as 180°. */
export function fmtDeg(a, d = 1) {
  const v = Number(a.toFixed(d)) === -180 ? 180 : a
  return `${fmt(v, d)}°`
}

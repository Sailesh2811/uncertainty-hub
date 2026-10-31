/**
 * Vectors and kets: the maths of the second lesson of QTM 01, Mathematical
 * Methods for Quantum Technologies.
 *
 * Small and self-contained on purpose. A complex number is { re, im }, a ket
 * is an array of complex numbers (one entry per basis state), and a real
 * arrow in the plane is an array of plain numbers. Every number the chapter,
 * its figures and KetLab quote comes from here, and the chapter test pins
 * them.
 */

// ── complex numbers ─────────────────────────────────────────────────────

export const C = (re, im = 0) => ({ re, im })
export const toC = (z) => (typeof z === 'number' ? C(z, 0) : z)
export const cadd = (a, b) => C(a.re + b.re, a.im + b.im)
export const cmul = (a, b) => C(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re)
export const conj = (z) => C(z.re, -z.im)
export const cscale = (z, s) => C(z.re * s, z.im * s)
export const cabs2 = (z) => z.re * z.re + z.im * z.im
export const cabs = (z) => Math.sqrt(cabs2(z))

// ── real arrows in the plane ────────────────────────────────────────────

export const addVec = (u, v) => u.map((x, i) => x + v[i])
export const scaleVec = (c, u) => u.map((x) => c * x)
export const vecLength = (u) => Math.sqrt(u.reduce((s, x) => s + x * x, 0))

// ── kets ────────────────────────────────────────────────────────────────

/** α|0⟩ + β|1⟩ as a column (α, β). Numbers or complex numbers. */
export const ket = (alpha, beta) => [toC(alpha), toC(beta)]

const R = Math.SQRT1_2
export const KET0 = ket(1, 0)
export const KET1 = ket(0, 1)
export const PLUS = ket(R, R)
export const MINUS = ket(R, -R)
export const PLUS_I = ket(R, C(0, R))
export const MINUS_I = ket(R, C(0, -R))

/** c·|ψ⟩ for a real or complex c. */
export const scaleKet = (c, psi) => psi.map((z) => cmul(toC(c), z))
export const addKet = (a, b) => a.map((z, i) => cadd(z, b[i]))

/** ⟨φ|ψ⟩ = Σ conj(φ_i) ψ_i. The bra is the conjugated row of φ. */
export function inner(phi, psi) {
  return phi.reduce((s, p, i) => cadd(s, cmul(conj(p), psi[i])), C(0))
}

/** The same sum with the conjugate left out: the mistake the chapter warns about. */
export function innerNoConj(phi, psi) {
  return phi.reduce((s, p, i) => cadd(s, cmul(p, psi[i])), C(0))
}

/** The terms of ⟨φ|ψ⟩, one per entry, for the figure that shows them. */
export function innerTerms(phi, psi, { conjugate = true } = {}) {
  return phi.map((p, i) => {
    const bra = conjugate ? conj(p) : p
    return { phi: p, bra, psi: psi[i], term: cmul(bra, psi[i]) }
  })
}

/** ‖ψ‖ = √⟨ψ|ψ⟩. */
export const norm = (psi) => Math.sqrt(inner(psi, psi).re)

/** ψ / ‖ψ‖. The zero vector has no direction, so it is returned unchanged. */
export function normalise(psi) {
  const n = norm(psi)
  return n < 1e-12 ? psi : scaleKet(1 / n, psi)
}

/** cos(θ/2)|0⟩ + e^{iφ} sin(θ/2)|1⟩, angles in degrees. */
export function fromAngles(thetaDeg, phiDeg = 0) {
  const t = (thetaDeg * Math.PI) / 360
  const p = (phiDeg * Math.PI) / 180
  return [C(Math.cos(t)), C(Math.cos(p) * Math.sin(t), Math.sin(p) * Math.sin(t))]
}

// ── bases ───────────────────────────────────────────────────────────────

export const BASES = {
  Z: { labels: ['|0⟩', '|1⟩'], vectors: [KET0, KET1] },
  X: { labels: ['|+⟩', '|−⟩'], vectors: [PLUS, MINUS] },
}

/**
 * The plane's axes turned by t degrees: b0 = (cos t, sin t),
 * b1 = (−sin t, cos t). t = 0 is the Z basis. t = 45° gives b0 = |+⟩ and
 * b1 = −|−⟩, the X basis up to a sign that changes no probability.
 */
export function angleBasis(tDeg) {
  const t = (tDeg * Math.PI) / 180
  return {
    labels: ['|b0⟩', '|b1⟩'],
    vectors: [ket(Math.cos(t), Math.sin(t)), ket(-Math.sin(t), Math.cos(t))],
  }
}

/** The coordinates of ψ in an orthonormal basis: ⟨b_k|ψ⟩ for each k. */
export const coordinates = (psi, vectors) => vectors.map((b) => inner(b, psi))

/** |⟨b_k|ψ⟩|² for each k. For a normalised ψ these are the outcome probabilities. */
export const squaredOverlaps = (psi, vectors) => coordinates(psi, vectors).map(cabs2)

/** The projection of ψ onto the unit vector b: ⟨b|ψ⟩ |b⟩. */
export const project = (psi, b) => scaleKet(inner(b, psi), b)

/** Inner products of a two-vector basis: each with itself, and the pair. */
export function gram(vectors) {
  const [a, b] = vectors
  return { aa: inner(a, a), bb: inner(b, b), ab: inner(a, b) }
}

/**
 * One Gram-Schmidt step: the part of v orthogonal to the unit vector b0,
 * normalised. Null when v lies along b0, so nothing is left.
 */
export function gramSchmidtStep(b0, v, tol = 1e-12) {
  const rest = addKet(v, scaleKet(cscale(inner(b0, v), -1), b0))
  if (norm(rest) < tol) return null
  return normalise(rest)
}

export function isOrthonormal(vectors, tol = 1e-9) {
  const g = gram(vectors)
  return Math.abs(g.aa.re - 1) < tol && Math.abs(g.bb.re - 1) < tol && cabs(g.ab) < tol
}

// ── formatting ──────────────────────────────────────────────────────────

const MINUS_SIGN = '−'
export function fmt(x, d = 3) {
  const s = Math.abs(x).toFixed(d)
  return x < 0 && Number(s) !== 0 ? `${MINUS_SIGN}${s}` : s
}

/** "0.600", "0.800i", "3.000 − 1.000i": a complex number for a readout. */
export function fmtC(z, d = 3) {
  const eps = 0.5 * 10 ** -d
  const reZero = Math.abs(z.re) < eps
  const imZero = Math.abs(z.im) < eps
  if (imZero) return fmt(z.re, d)
  if (reZero) return `${fmt(z.im, d)}i`
  return `${fmt(z.re, d)} ${z.im < 0 ? MINUS_SIGN : '+'} ${Math.abs(z.im).toFixed(d)}i`
}

/** Whole-number complex values as written by hand: "i", "−i", "1 + i", "3 − 2i". */
export function fmtWhole(z) {
  const re = Math.round(z.re)
  const im = Math.round(z.im)
  const n = (x) => (x < 0 ? `${MINUS_SIGN}${-x}` : `${x}`)
  const imPart = (x) => (Math.abs(x) === 1 ? 'i' : `${Math.abs(x)}i`)
  if (im === 0) return n(re)
  if (re === 0) return `${im < 0 ? MINUS_SIGN : ''}${imPart(im)}`
  return `${n(re)} ${im < 0 ? MINUS_SIGN : '+'} ${imPart(im)}`
}

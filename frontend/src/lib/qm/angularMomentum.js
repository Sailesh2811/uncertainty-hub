/**
 * Angular Momentum and Spin: the teaching module behind the QTM 02 lesson
 * (AICTE syllabus line: "Angular momentum algebra"; spin one half).
 *
 * Units: ħ = 1 throughout, so an angular momentum of 1 here is one ħ, and the
 * chapter writes the ħ back in. Matrices are plain arrays of rows of real
 * numbers. Jy is the one component with imaginary entries, so it is carried
 * as its real factor: Jy = −i · jyReal(j). Every product the lesson needs
 * (the commutators, J², two-spin S²) stays real that way.
 *
 * Follows Griffiths, Introduction to Quantum Mechanics, 3rd ed., Sections
 * 4.3 (angular momentum) and 4.4 (spin), and Shankar, Principles of Quantum
 * Mechanics, 2nd ed., Chapters 12, 14 and 15 (rotations, spin, addition).
 *
 * Every number the chapter, its figures, the lab and the quiz quote comes
 * from here; AngularMomentumChapter.test.jsx and SpinLab.test.jsx pin them.
 */

// ── small linear algebra on real matrices ───────────────────────────────────

export const zeros = (n) => Array.from({ length: n }, () => Array(n).fill(0))
export const identity = (n) => zeros(n).map((r, i) => r.map((_, k) => (i === k ? 1 : 0)))

export function matMul(a, b) {
  const n = a.length
  const m = b[0].length
  const out = Array.from({ length: n }, () => Array(m).fill(0))
  for (let i = 0; i < n; i += 1) {
    for (let k = 0; k < b.length; k += 1) {
      if (a[i][k] === 0) continue
      for (let j = 0; j < m; j += 1) out[i][j] += a[i][k] * b[k][j]
    }
  }
  return out
}

export const matAdd = (a, b, s = 1) => a.map((r, i) => r.map((x, j) => x + s * b[i][j]))
export const matScale = (a, s) => a.map((r) => r.map((x) => x * s))
export const commutator = (a, b) => matAdd(matMul(a, b), matMul(b, a), -1)

/** Largest absolute entry of a − b. */
export const maxDiff = (a, b) => Math.max(...a.flatMap((r, i) => r.map((x, j) => Math.abs(x - b[i][j]))))

/** Kronecker product of two real matrices. */
export function kron(a, b) {
  const out = []
  for (const ra of a) {
    for (const rb of b) out.push(ra.flatMap((x) => rb.map((y) => x * y)))
  }
  return out
}

// ── the allowed values ──────────────────────────────────────────────────────

/** The allowed j: 0, ½, 1, 3/2, ... */
export const isAllowedJ = (j) => j >= 0 && Math.abs(2 * j - Math.round(2 * j)) < 1e-12

/** m = j, j − 1, ..., −j: 2j + 1 values, largest first. */
export function mValues(j) {
  const n = Math.round(2 * j) + 1
  return Array.from({ length: n }, (_, i) => j - i)
}

export const multiplicity = (j) => Math.round(2 * j) + 1

/** The length of the angular momentum vector, √(j(j + 1)), in units of ħ. */
export const jLength = (j) => Math.sqrt(j * (j + 1))

/** The eigenvalue of J², j(j + 1), in units of ħ². */
export const jSquared = (j) => j * (j + 1)

/** J+|j m⟩ = √(j(j + 1) − m(m + 1)) |j m + 1⟩. Zero at the top rung. */
export const raiseCoefficient = (j, m) => Math.sqrt(Math.max(0, j * (j + 1) - m * (m + 1)))

/** J−|j m⟩ = √(j(j + 1) − m(m − 1)) |j m − 1⟩. Zero at the bottom rung. */
export const lowerCoefficient = (j, m) => Math.sqrt(Math.max(0, j * (j + 1) - m * (m - 1)))

/** The smallest angle the vector can make with the z axis: cos θ = j/√(j(j + 1)). */
export const coneAngleDeg = (j, m = j) => (Math.acos(m / jLength(j)) * 180) / Math.PI

/** ⟨Jx²⟩ + ⟨Jy²⟩ in |j m⟩: j(j + 1) − m². Never zero for j > 0. */
export const transverseSpread = (j, m) => j * (j + 1) - m * m

// ── the matrices, in the basis m = j, j − 1, ..., −j ────────────────────────

export function jz(j) {
  const ms = mValues(j)
  return ms.map((m, i) => ms.map((_, k) => (i === k ? m : 0)))
}

/** J+: the entry in row (m + 1), column m. */
export function jPlus(j) {
  const ms = mValues(j)
  const out = zeros(ms.length)
  for (let k = 1; k < ms.length; k += 1) out[k - 1][k] = raiseCoefficient(j, ms[k])
  return out
}

export const jMinus = (j) => {
  const p = jPlus(j)
  return p.map((r, i) => r.map((_, k) => p[k][i]))
}

/** Jx = (J+ + J−)/2, real. */
export const jx = (j) => matScale(matAdd(jPlus(j), jMinus(j)), 0.5)

/** Jy = (J+ − J−)/(2i) = −i (J+ − J−)/2. This returns the real factor (J+ − J−)/2. */
export const jyReal = (j) => matScale(matAdd(jPlus(j), jMinus(j), -1), 0.5)

/** J² = Jx² + Jy² + Jz², with Jy² = −jyReal². */
export function jSquaredMatrix(j) {
  const x = jx(j)
  const y = jyReal(j)
  const z = jz(j)
  return matAdd(matAdd(matMul(x, x), matMul(y, y), -1), matMul(z, z))
}

/**
 * How far [Jx, Jy] is from iJz. With Jy = −iY, [Jx, Jy] = −i[Jx, Y], so the
 * algebra holds when [Jx, Y] = −Jz. Returns the largest entry of the miss.
 */
export const commutatorResidual = (j) => maxDiff(commutator(jx(j), jyReal(j)), matScale(jz(j), -1))

// ── spin one half ───────────────────────────────────────────────────────────

/** The Pauli matrices, as printed. σy is carried by its real factor too. */
export const PAULI = {
  x: [[0, 1], [1, 0]],
  yReal: [[0, 1], [-1, 0]], // σy = −i · yReal = [[0, −i], [i, 0]]
  z: [[1, 0], [0, -1]],
}

export const deg = (d) => (d * Math.PI) / 180

/** The spin direction (θ, φ) as a unit vector, the Bloch vector. */
export const direction = (theta, phi = 0) => [Math.sin(theta) * Math.cos(phi), Math.sin(theta) * Math.sin(phi), Math.cos(theta)]

/** Spin up along (θ, φ): amplitudes (cos θ/2, e^{iφ} sin θ/2), returned as sizes and the phase. */
export function spinorAlong(theta, phi = 0) {
  return { up: Math.cos(theta / 2), down: Math.sin(theta / 2), phase: phi }
}

/** ⟨S⟩ for a spin pointing along (θ, φ): (ħ/2) times the Bloch vector. */
export const expectationS = (theta, phi = 0) => direction(theta, phi).map((x) => x / 2)

/**
 * The chance a spin prepared along a reads +ħ/2 along b, where a and b are
 * unit vectors: (1 + a · b)/2, which is cos²(α/2) for the angle α between them.
 */
export function probUpAlong(a, b) {
  const dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  return (1 + dot) / 2
}

/** The same with one angle α between preparation and analyser. */
export const probUpAtAngle = (alpha) => Math.cos(alpha / 2) ** 2

/**
 * Stern-Gerlach in series, all axes in the x-z plane at angles from z:
 * the fraction of the first beam leaving the last analyser on its + exit,
 * each analyser keeping only its + beam. A spin enters along `prep`.
 */
export function sternGerlachChain(prep, analysers) {
  let frac = 1
  let along = prep
  for (const a of analysers) {
    frac *= probUpAtAngle(a - along)
    along = a
  }
  return frac
}

// ── precession in a magnetic field ──────────────────────────────────────────

/** Gyromagnetic ratios over 2π, in hertz per tesla (CODATA 2018 magnitudes). */
export const GAMMA_OVER_2PI = {
  electron: 28.02495112e9,
  proton: 42.577478518e6,
}

/** The Larmor frequency f = (γ/2π) B, in hertz. */
export const larmorFrequency = (particle, B) => GAMMA_OVER_2PI[particle] * B

/**
 * The spin direction after time t under H = ω Sz (ħ = 1): the polar angle
 * stays, the azimuth turns by ωt. Returns (θ, φ(t)).
 */
export function precess(theta, phi0, omega, t) {
  return { theta, phi: phi0 + omega * t }
}

/** ⟨Sx⟩(t) for a spin that starts along x and precesses at ω: ½ cos ωt. */
export const sxOfTime = (omega, t, theta = Math.PI / 2) => 0.5 * Math.sin(theta) * Math.cos(omega * t)

// ── two spin halves ─────────────────────────────────────────────────────────

/** The product basis order: ↑↑, ↑↓, ↓↑, ↓↓. */
export const PAIR_LABELS = ['↑↑', '↑↓', '↓↑', '↓↓']

const half = (m) => matScale(m, 0.5)

/** S² of two spin halves as a 4 × 4 real matrix, ħ = 1. */
export function pairSSquared() {
  const I = identity(2)
  const sx = kron(half(PAULI.x), I)
  const sy = kron(half(PAULI.yReal), I) // real factor of S1y
  const sz = kron(half(PAULI.z), I)
  const tx = kron(I, half(PAULI.x))
  const ty = kron(I, half(PAULI.yReal))
  const tz = kron(I, half(PAULI.z))
  const X = matAdd(sx, tx)
  const Y = matAdd(sy, ty)
  const Z = matAdd(sz, tz)
  // (−iY)² = −Y².
  return matAdd(matAdd(matMul(X, X), matMul(Y, Y), -1), matMul(Z, Z))
}

/** Total Sz of two spin halves, diagonal. */
export const pairSz = () => [[1, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, -1]]

const R = Math.SQRT1_2

/** The coupled states, as real amplitudes over ↑↑, ↑↓, ↓↑, ↓↓ (the Clebsch-Gordan table). */
export const COUPLED = {
  t1: { label: '|1, 1⟩', s: 1, m: 1, amps: [1, 0, 0, 0] },
  t0: { label: '|1, 0⟩', s: 1, m: 0, amps: [0, R, R, 0] },
  tm: { label: '|1, −1⟩', s: 1, m: -1, amps: [0, 0, 0, 1] },
  singlet: { label: '|0, 0⟩', s: 0, m: 0, amps: [0, R, -R, 0] },
}

/** The states the figure and the lab offer. */
export const PAIR_STATES = {
  upup: { label: '↑↑', amps: [1, 0, 0, 0] },
  updown: { label: '↑↓', amps: [0, 1, 0, 0] },
  downup: { label: '↓↑', amps: [0, 0, 1, 0] },
  triplet0: { label: 'Triplet |1, 0⟩', amps: COUPLED.t0.amps },
  singlet: { label: 'Singlet |0, 0⟩', amps: COUPLED.singlet.amps },
}

const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0)
const apply = (m, v) => m.map((r) => dot(r, v))

/** ⟨ψ|M|ψ⟩ for real amplitudes. */
export const expect2 = (m, amps) => dot(amps, apply(m, amps))

/** For a two-spin state: the chance of total spin 1 (triplet) and 0 (singlet), and ⟨S²⟩. */
export function pairAnalysis(amps) {
  const pSinglet = dot(amps, COUPLED.singlet.amps) ** 2
  const pTriplet = ['t1', 't0', 'tm'].reduce((s, k) => s + dot(amps, COUPLED[k].amps) ** 2, 0)
  return { pTriplet, pSinglet, s2: expect2(pairSSquared(), amps), sz: expect2(pairSz(), amps) }
}

/**
 * Both spins measured along the same axis, at angle β from z in the x-z
 * plane: the correlation E = ⟨σβ ⊗ σβ⟩ and the chance the two read opposite,
 * (1 − E)/2. The singlet gives E = −1 at every β; ↑↓ gives −cos²β.
 */
export function sameAxis(amps, beta) {
  const sb = matAdd(matScale(PAULI.z, Math.cos(beta)), matScale(PAULI.x, Math.sin(beta)))
  const E = expect2(kron(sb, sb), amps)
  return { E, opposite: (1 - E) / 2 }
}

/** The singlet's correlation for analysers at angle α apart: ⟨σa σb⟩ = −cos α. */
export const singletCorrelation = (alpha) => -Math.cos(alpha)

/** The chance two analysers at angle α apart read opposite results on a singlet: cos²(α/2). */
export const singletOpposite = (alpha) => Math.cos(alpha / 2) ** 2

// ── spin one, the next case ─────────────────────────────────────────────────

export const SPIN_ONE_SX = jx(1)

// ── orbital angular momentum: |Y_l^m(θ)|², real and φ independent ──────────

const FOUR_PI = 4 * Math.PI

/** |Y_l^m(θ)|² for l ≤ 2. */
export function ylmSquared(l, m, theta) {
  const c = Math.cos(theta)
  const s = Math.sin(theta)
  const am = Math.abs(m)
  if (l === 0) return 1 / FOUR_PI
  if (l === 1 && am === 0) return (3 / FOUR_PI) * c * c
  if (l === 1 && am === 1) return (3 / (8 * Math.PI)) * s * s
  if (l === 2 && am === 0) return (5 / (16 * Math.PI)) * (3 * c * c - 1) ** 2
  if (l === 2 && am === 1) return (15 / (8 * Math.PI)) * s * s * c * c
  if (l === 2 && am === 2) return (15 / (32 * Math.PI)) * s ** 4
  return 0
}

/** ∫|Y|² dΩ by the midpoint rule in θ (the φ integral is 2π). Should be 1. */
export function ylmNorm(l, m, n = 2000) {
  let acc = 0
  for (let i = 0; i < n; i += 1) {
    const t = ((i + 0.5) * Math.PI) / n
    acc += ylmSquared(l, m, t) * Math.sin(t)
  }
  return acc * (Math.PI / n) * 2 * Math.PI
}

// ── why the components do not commute: two rotations of a vector ───────────

export function rotX(v, a) {
  const [x, y, z] = v
  return [x, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)]
}

export function rotY(v, a) {
  const [x, y, z] = v
  return [x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)]
}

/** Rotate z-hat about x then y, and about y then x, by the same angle. */
export function twoOrders(a) {
  const z = [0, 0, 1]
  const xThenY = rotY(rotX(z, a), a)
  const yThenX = rotX(rotY(z, a), a)
  const gap = Math.hypot(xThenY[0] - yThenX[0], xThenY[1] - yThenX[1], xThenY[2] - yThenX[2])
  return { xThenY, yThenX, gap }
}

// ── labels ──────────────────────────────────────────────────────────────────

/** ½, −½, 3/2, 1, 0, ... with a real minus sign. */
export function fracLabel(x) {
  const sign = x < -1e-12 ? '−' : ''
  const a = Math.abs(x)
  if (Math.abs(a - Math.round(a)) < 1e-12) return `${sign}${Math.round(a)}`
  const twice = Math.round(2 * a)
  return twice === 1 ? `${sign}½` : `${sign}${twice}/2`
}

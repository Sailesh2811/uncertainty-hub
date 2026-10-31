/**
 * The Optical Bench: the teaching module behind QTM 06 lesson 3.
 *
 * Jones calculus for polarisers and wave plates, beam splitters, Gaussian beam
 * optics for alignment, the grating equation, and the Michelson and
 * Mach-Zehnder interferometers, plus the seeded detector readings and the
 * linear least-squares fits the lab uses. Follows Saleh and Teich,
 * Fundamentals of Photonics (polarisation, beam optics, interference) and
 * Hecht, Optics.
 *
 * Conventions.
 *  - A Jones vector is [Ex, Ey] with complex entries [re, im]; x is
 *    horizontal (H), y vertical (V). Angles are measured from H.
 *  - A wave plate with retardance δ and fast axis at θ is
 *    R(−θ) diag(1, e^{iδ}) R(θ), with R(θ) the rotation of coordinates; a half
 *    wave plate has δ = π, a quarter wave plate δ = π/2. Global phases are
 *    dropped: only intensities and polarisation shapes are reported.
 *  - Unpolarised light is the equal incoherent mixture of H and V.
 *  - Coherence: a source with linewidth Δλ has coherence length
 *    Lc = λ²/Δλ, and fringe visibility falls as V = exp(−|Δ|/Lc) with the
 *    path difference Δ (the exponential model of a Lorentzian line).
 *  - In the Mach-Zehnder, φ is the fine phase between the arms (a piezo on
 *    one mirror); the coarse imbalance ΔL enters only through the visibility.
 *
 * Every number the chapter, the lab and the quiz quote comes from here, and
 * OpticalBenchChapter.test.jsx / OpticalBenchLab.test.jsx pin them.
 */
import { seededRng } from '../quantum/densityMatrix.js'
import { gaussian } from '../toolkit/statisticsNoise.js'
import { malus } from '../toolkit/waveEquation.js'

export { seededRng, malus }

export const deg = (d) => (d * Math.PI) / 180
export const toDeg = (r) => (r * 180) / Math.PI

// ── complex helpers ─────────────────────────────────────────────────────────

const c = (re, im = 0) => [re, im]
const cadd = (a, b) => [a[0] + b[0], a[1] + b[1]]
const cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]
const cabs2 = (a) => a[0] * a[0] + a[1] * a[1]
const cexp = (phi) => [Math.cos(phi), Math.sin(phi)]

// ── Jones vectors and matrices ──────────────────────────────────────────────

export const H = [c(1), c(0)]
export const V = [c(0), c(1)]

/** Linear polarisation at angle θ (radians) from horizontal. */
export const linear = (theta) => [c(Math.cos(theta)), c(Math.sin(theta))]

/** 2×2 complex matrix times a Jones vector. */
export function apply(M, v) {
  return [cadd(cmul(M[0][0], v[0]), cmul(M[0][1], v[1])), cadd(cmul(M[1][0], v[0]), cmul(M[1][1], v[1]))]
}

/** 2×2 complex matrix product. */
export function matmul(A, B) {
  const out = [[c(0), c(0)], [c(0), c(0)]]
  for (let i = 0; i < 2; i += 1) {
    for (let j = 0; j < 2; j += 1) out[i][j] = cadd(cmul(A[i][0], B[0][j]), cmul(A[i][1], B[1][j]))
  }
  return out
}

/** Intensity of a Jones vector, |Ex|² + |Ey|². */
export const intensity = (v) => cabs2(v[0]) + cabs2(v[1])

/** An ideal linear polariser with its transmission axis at θ. */
export function polariser(theta) {
  const co = Math.cos(theta)
  const si = Math.sin(theta)
  return [[c(co * co), c(co * si)], [c(co * si), c(si * si)]]
}

/** A wave plate of retardance δ with its fast axis at θ. */
export function waveplate(delta, theta) {
  const co = Math.cos(theta)
  const si = Math.sin(theta)
  const e = cexp(delta)
  // R(−θ) diag(1, e^{iδ}) R(θ), with R(θ) = [[cos, sin], [−sin, cos]].
  return [
    [cadd(c(co * co), cmul(e, c(si * si))), cadd(c(co * si), cmul(e, c(-co * si)))],
    [cadd(c(co * si), cmul(e, c(-co * si))), cadd(c(si * si), cmul(e, c(co * co)))],
  ]
}

export const halfWave = (theta) => waveplate(Math.PI, theta)
export const quarterWave = (theta) => waveplate(Math.PI / 2, theta)

/** The Jones matrix of one element on the rail: {type, angle} with angle in degrees. */
export function elementMatrix(el) {
  const t = deg(el.angle || 0)
  if (el.type === 'polariser') return polariser(t)
  if (el.type === 'hwp') return halfWave(t)
  if (el.type === 'qwp') return quarterWave(t)
  return [[c(1), c(0)], [c(0), c(1)]]
}

/** Send a Jones vector through a list of elements, first to last. */
export function through(v, elements) {
  return elements.reduce((acc, el) => apply(elementMatrix(el), acc), v)
}

/**
 * Power after a rail of elements, as a fraction of the source power.
 * `source` is 'H', 'V', 'unpolarised', or an angle in degrees for linear light.
 */
export function transmitted(source, elements) {
  if (source === 'unpolarised') {
    return 0.5 * intensity(through(H, elements)) + 0.5 * intensity(through(V, elements))
  }
  const v = source === 'H' ? H : source === 'V' ? V : linear(deg(source))
  return intensity(through(v, elements))
}

/**
 * Stokes parameters of a Jones vector, normalised by S0: s1 (H minus V), s2
 * (+45 minus −45) and s3 (right minus left circular, with the convention
 * that a quarter wave plate at +45° turns H into s3 = +1).
 */
export function stokes(v) {
  const [ex, ey] = v
  const s0 = cabs2(ex) + cabs2(ey)
  if (s0 < 1e-15) return { s0: 0, s1: 0, s2: 0, s3: 0 }
  const re = ex[0] * ey[0] + ex[1] * ey[1] // Re(Ex* Ey)
  const im = ex[0] * ey[1] - ex[1] * ey[0] // Im(Ex* Ey); s3 takes the opposite sign, so a QWP at +45° on H gives +1
  return { s0, s1: (cabs2(ex) - cabs2(ey)) / s0, s2: (2 * re) / s0, s3: (-2 * im) / s0 }
}

/** A plain description of a polarisation: linear at an angle, circular, or elliptical. */
export function describePolarisation(v) {
  const s = stokes(v)
  if (s.s0 === 0) return { kind: 'none', angle: null, s3: 0 }
  const angle = ((toDeg(Math.atan2(s.s2, s.s1) / 2) % 180) + 180) % 180
  if (Math.abs(s.s3) < 1e-6) return { kind: 'linear', angle, s3: 0 }
  if (Math.abs(Math.abs(s.s3) - 1) < 1e-6) return { kind: 'circular', angle: null, s3: s.s3 }
  return { kind: 'elliptical', angle, s3: s.s3 }
}

// ── beam splitters ──────────────────────────────────────────────────────────

/**
 * A lossless beam splitter with power reflectivity R: two inputs to two
 * outputs, t = √(1 − R), r = i√R. Returns the output field amplitudes.
 */
export function beamSplitter(a, b, R = 0.5) {
  const t = Math.sqrt(1 - R)
  const r = c(0, Math.sqrt(R))
  return [cadd(cmul(c(t), a), cmul(r, b)), cadd(cmul(r, a), cmul(c(t), b))]
}

/**
 * A half wave plate at θ in front of a polarising beam splitter (which
 * transmits H and reflects V), lit with H: the transmitted fraction is
 * cos² 2θ. This is the variable splitter used on every optical table.
 */
export const variableSplit = (thetaDeg) => Math.cos(2 * deg(thetaDeg)) ** 2

// ── Gaussian beams ──────────────────────────────────────────────────────────

/** Rayleigh range z_R = π w0² / λ, in metres. */
export const rayleighRange = (w0, lambda) => (Math.PI * w0 * w0) / lambda

/** Beam radius w(z) = w0 √(1 + (z/zR)²). */
export const beamRadius = (z, w0, lambda) => w0 * Math.sqrt(1 + (z / rayleighRange(w0, lambda)) ** 2)

/** Far-field half-angle divergence θ = λ / (π w0), in radians. */
export const divergence = (w0, lambda) => lambda / (Math.PI * w0)

// ── gratings ────────────────────────────────────────────────────────────────

/** Groove spacing d in metres from lines per millimetre. */
export const spacing = (linesPerMm) => 1e-3 / linesPerMm

/** Diffraction angle of order m from d sin θ = m λ, in degrees; null if the order does not exist. */
export function gratingAngle(m, lambda, d) {
  const s = (m * lambda) / d
  return Math.abs(s) > 1 ? null : toDeg(Math.asin(s))
}

/** The highest order that leaves the grating. */
export const maxOrder = (lambda, d) => Math.floor(d / lambda + 1e-12)

/** Wavelength from a measured first-or-higher order angle. */
export const wavelengthFromAngle = (thetaDeg, m, d) => (d * Math.sin(deg(thetaDeg))) / m

/** Resolving power R = λ/Δλ = m N. */
export const resolvingPower = (m, N) => m * N

/** The fewest illuminated lines that resolve Δλ at λ in order m. */
export const linesToResolve = (lambda, dLambda, m = 1) => Math.ceil(lambda / (m * dLambda) - 1e-9)

// ── sources and coherence ───────────────────────────────────────────────────

/** Coherence length Lc = λ² / Δλ. */
export const coherenceLength = (lambda, dLambda) => (lambda * lambda) / dLambda

/** Fringe visibility at path difference Δ for coherence length Lc. */
export const visibilityAt = (delta, Lc) => Math.exp(-Math.abs(delta) / Lc)

/** The bench's light sources, with typical linewidths (labelled typical in the UI). */
export const SOURCES = {
  hene: { label: 'HeNe laser', lambda: 632.8e-9, dLambda: 0.002e-9 },
  diode: { label: 'Laser diode', lambda: 780e-9, dLambda: 0.6e-9 },
  led: { label: 'Red LED', lambda: 630e-9, dLambda: 20e-9 },
}

export const sourceLc = (key) => coherenceLength(SOURCES[key].lambda, SOURCES[key].dLambda)

// ── Michelson ───────────────────────────────────────────────────────────────

/**
 * Detector intensity of a Michelson, as a fraction of the input power, for
 * path difference Δ (twice the arm-length difference): ½ (1 + V cos(2πΔ/λ)).
 * The other half returns towards the laser.
 */
export function michelson(delta, lambda, Lc = Infinity) {
  const V = Number.isFinite(Lc) ? visibilityAt(delta, Lc) : 1
  return 0.5 * (1 + V * Math.cos((2 * Math.PI * delta) / lambda))
}

/** Moving one mirror by d changes the path difference by 2d, so N = 2d/λ fringes pass. */
export const fringesFor = (d, lambda) => Math.floor((2 * d) / lambda + 1e-9)

/** Wavelength from N fringes counted over a mirror travel d: λ = 2d/N. */
export const wavelengthFromFringes = (d, N) => (2 * d) / N

/** Mirror travel from N fringes of a known wavelength. */
export const travelFromFringes = (N, lambda) => (N * lambda) / 2

// ── Mach-Zehnder ────────────────────────────────────────────────────────────

/**
 * Visibility of a balanced Mach-Zehnder: the coherence factor of the arm
 * imbalance times |cos β| for linear polarisations β apart in the two arms.
 */
export const mzVisibility = (imbalance, Lc, betaDeg = 0) => visibilityAt(imbalance, Lc) * Math.abs(Math.cos(deg(betaDeg)))

/** The two output ports, as fractions of the input: (1 ± V cos φ)/2. They always add to 1. */
export function machZehnder(phiDeg, V = 1) {
  const k = V * Math.cos(deg(phiDeg))
  return { a: (1 + k) / 2, b: (1 - k) / 2 }
}

/** Visibility from the largest and smallest readings, (max − min)/(max + min). */
export const visibilityOf = (max, min) => (max - min) / (max + min)

/** Visibility of two beams with unequal powers, 2√(I1 I2)/(I1 + I2). */
export const balanceVisibility = (i1, i2) => (2 * Math.sqrt(i1 * i2)) / (i1 + i2)

/** Single photons through the Mach-Zehnder: seeded counts at the two ports. */
export function photonCounts(n, phiDeg, V, seed) {
  const pA = machZehnder(phiDeg, V).a
  const rng = seededRng(seed)
  let a = 0
  for (let i = 0; i < n; i += 1) if (rng() < pA) a += 1
  return { a, b: n - a, pA }
}

// ── detector readings ───────────────────────────────────────────────────────

/** The bench detector: 1% relative noise plus a 2 µW floor, in mW. */
export const NOISE = { rel: 0.01, floor: 0.002 }

/** One noisy reading of a true power (mW) from the generator. */
export function reading(trueMw, rng, noise = NOISE) {
  const r = trueMw * (1 + noise.rel * gaussian(rng)) + noise.floor * gaussian(rng)
  return Math.max(0, r)
}

/** A sweep: readings of f(x) at each x, from one seeded generator. */
export function sweep(xs, f, seed, noise = NOISE) {
  const rng = seededRng(seed)
  return xs.map((x) => {
    const truth = f(x)
    return { x, truth, reading: reading(truth, rng, noise) }
  })
}

export const range = (start, stop, step) => {
  const out = []
  for (let x = start; x <= stop + 1e-9; x += step) out.push(Math.round(x * 1e6) / 1e6)
  return out
}

// ── fits ────────────────────────────────────────────────────────────────────

function solve3(A, b) {
  // Gaussian elimination on a 3×3 system.
  const m = A.map((row, i) => [...row, b[i]])
  for (let i = 0; i < 3; i += 1) {
    let p = i
    for (let r = i + 1; r < 3; r += 1) if (Math.abs(m[r][i]) > Math.abs(m[p][i])) p = r
    const tmp = m[i]
    m[i] = m[p]
    m[p] = tmp
    for (let r = i + 1; r < 3; r += 1) {
      const f = m[r][i] / m[i][i]
      for (let k = i; k < 4; k += 1) m[r][k] -= f * m[i][k]
    }
  }
  const x = [0, 0, 0]
  for (let i = 2; i >= 0; i -= 1) {
    let s = m[i][3]
    for (let k = i + 1; k < 3; k += 1) s -= m[i][k] * x[k]
    x[i] = s / m[i][i]
  }
  return x
}

/**
 * Least-squares fit of y = a + b cos(kx) + c sin(kx), with x in degrees.
 * k = 2 fits Malus's law, k = 1 a fringe. Returns the offset, the amplitude
 * √(b² + c²), the angle of the maximum in degrees, and the visibility.
 */
export function fitCosine(xsDeg, ys, k = 1) {
  const rows = xsDeg.map((x) => [1, Math.cos(k * deg(x)), Math.sin(k * deg(x))])
  const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]
  const v = [0, 0, 0]
  rows.forEach((r, n) => {
    for (let i = 0; i < 3; i += 1) {
      v[i] += r[i] * ys[n]
      for (let j = 0; j < 3; j += 1) A[i][j] += r[i] * r[j]
    }
  })
  const [a, b, cc] = solve3(A, v)
  const amp = Math.hypot(b, cc)
  // The angle of the maximum, in (−180/k, 180/k].
  let peak = toDeg(Math.atan2(cc, b)) / k
  if (peak <= -180 / k) peak += 360 / k
  return { offset: a, amplitude: amp, peak, visibility: amp / a, max: a + amp, min: a - amp }
}

/** Fit V = exp(−Δ/Lc) through the origin in ln V: Lc = −Σ Δ² / Σ Δ ln V. */
export function fitCoherence(deltas, visibilities) {
  let num = 0
  let den = 0
  deltas.forEach((d, i) => {
    if (visibilities[i] <= 0) return
    num += d * d
    den += d * Math.log(visibilities[i])
  })
  return den < 0 ? -num / den : null
}

// ── the readings table ──────────────────────────────────────────────────────

/** Rows of numbers as CSV text with a header line. */
export function toCsv(headers, rows) {
  return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
}

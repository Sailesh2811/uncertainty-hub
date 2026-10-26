// Pulse-level control for the lesson "Pulses and DRAG" (pulse_level_control):
// its chapter figures and its lab, PulseLab.jsx.
//
// Built on two modules that already teach parts of this, so the three cannot
// disagree:
//   * lib/research/pulseControl.js (studio 24): the transmon as a qutrit, the
//     lifted Gaussian envelope (sigma = t_g / 4, area set by the target
//     angle), DRAG as Q(t) = beta I'(t) / alpha, the frame-optimised gate
//     fidelity and the leakage. This module adds a qubit detuning and a
//     square envelope to the same propagator, and the test holds the two
//     propagators equal where both apply.
//   * components/chapters/figures/cryoMath.js (the cryogenics chapter): the
//     Rabi angle theta = 2 pi f t and the pi pulse 500 / f ns, re-exported.
//
// Units at the boundary: time in ns, frequencies in MHz as ordinary
// frequencies (f = Omega / 2 pi). Internally rad/ns.
//
// Rotating frame at the drive frequency, rotating-wave approximation:
//   H = Delta |1><1| + (2 Delta + alpha) |2><2|
//       + (I/2)(a + a^dag) + (Q/2) i (a^dag - a)
// on {|0>, |1>, |2>}, with Delta = omega_q - omega_d the qubit detuning and
// alpha the anharmonicity (negative for a transmon). On the qubit block this
// is -Delta Z / 2 + (I/2) X + (Q/2) Y up to a global phase, so a drive
// Omega cos(omega_d t - phi) gives I = Omega cos phi, Q = Omega sin phi.

import {
  makeDrive, simulateGate, frameFidelity, leakageOf, TARGETS, FIRST_ORDER_BETA, betaSweep,
  optimizeBeta, mulberry32, mixSeed, anharmRad,
} from '../research/pulseControl.js'
import { piPulseNs, rabiAngleDeg, leakage as cryoLeakage } from '../../components/chapters/figures/cryoMath.js'

export { FIRST_ORDER_BETA, piPulseNs, rabiAngleDeg, cryoLeakage, anharmRad }

/** MHz (ordinary frequency) to rad/ns. */
export const toRad = (mhz) => (2 * Math.PI * mhz) / 1000

// --- the two-level drive ------------------------------------------------------------------------

/** Generalised Rabi frequency sqrt(Omega^2 + Delta^2), in MHz. */
export const generalizedRabiMHz = (rabiMHz, detMHz) => Math.hypot(rabiMHz, detMHz)

/** Largest excited population a detuned square drive reaches: Omega^2 / (Omega^2 + Delta^2). */
export const maxP1 = (rabiMHz, detMHz) => (rabiMHz ** 2) / (rabiMHz ** 2 + detMHz ** 2)

/** Rabi formula for a constant drive from |0>: P1(t) = Omega^2/W^2 sin^2(W t / 2). */
export function rabiP1(rabiMHz, detMHz, tNs) {
  const w = toRad(generalizedRabiMHz(rabiMHz, detMHz))
  if (w === 0) return 0
  return maxP1(rabiMHz, detMHz) * Math.sin((w * tNs) / 2) ** 2
}

/** Ramsey: two ideal pi/2 pulses separated by tau. P1 = (1 + e^{-tau/T2} cos(2 pi f tau)) / 2. */
export const ramseyP1 = (detMHz, tauNs, t2Ns = Infinity) =>
  0.5 * (1 + Math.exp(-tauNs / t2Ns) * Math.cos(toRad(detMHz) * tauNs))

/** Ramsey fringe period in ns for a detuning in MHz. */
export const ramseyPeriodNs = (detMHz) => 1000 / Math.abs(detMHz)

// --- envelopes ----------------------------------------------------------------------------------
// Each has peak 1, so the drive is Omega_peak * shape(t); area is in ns.

export function squareEnvelope(tg) {
  return { kind: 'square', tg, shape: (t) => (t >= 0 && t <= tg ? 1 : 0), dshape: () => 0, area: tg }
}

/** The module's lifted Gaussian, sigma = tg / 4, read off makeDrive so the two are one shape. */
export function gaussianEnvelope(tg) {
  const d = makeDrive({ tg, delta: 1, beta: 1, theta: 1 })
  return {
    kind: 'gaussian',
    tg,
    shape: (t) => (t < 0 || t > tg ? 0 : d.I(t) / d.amp),
    dshape: (t) => (t < 0 || t > tg ? 0 : d.Q(t) / d.amp),
    area: 1 / d.amp,
  }
}

export const envelopeOf = (kind, tg) => (kind === 'square' ? squareEnvelope(tg) : gaussianEnvelope(tg))

/** Peak Rabi frequency (MHz) whose area makes a rotation theta. Square: 500/tg for pi. */
export const amplitudeForAngleMHz = (kind, tg, theta = Math.PI) =>
  ((theta / envelopeOf(kind, tg).area) * 1000) / (2 * Math.PI)

/** Rotation angle (rad) of a pulse with peak Rabi frequency rabiMHz: theta = integral of Omega(t) dt. */
export const pulseAngle = (kind, tg, rabiMHz) => toRad(rabiMHz) * envelopeOf(kind, tg).area

/**
 * Relative spectral amplitude of an envelope at offset f (MHz) from the
 * carrier: |integral shape(t) e^{-i 2 pi f t} dt| / area. 1 at f = 0.
 */
export function spectrumAt(env, fMHz, n = 800) {
  const w = toRad(fMHz)
  const dt = env.tg / n
  let re = 0, im = 0
  for (let k = 0; k <= n; k++) {
    const t = k * dt
    const wt = k === 0 || k === n ? 0.5 : 1
    const s = env.shape(t) * wt
    re += s * Math.cos(w * t)
    im -= s * Math.sin(w * t)
  }
  return (Math.hypot(re, im) * dt) / env.area
}

/**
 * What the 1 -> 2 transition sees of a Gaussian DRAG pulse: the coupling
 * there is (sqrt 2 / 2)(I + iQ), so to first order the leaked amplitude is
 * proportional to |integral (I + iQ) e^{i 2 pi f t} dt| at f = alpha. With
 * Q = beta I' / alpha, integrating by parts gives (1 + beta) times the plain
 * Gaussian's value at f = alpha: beta = -1 puts a zero on the transition.
 * Normalised by the envelope area.
 */
export function dragSpectrumAt({ tg, alphaMHz, beta, fMHz, n = 800 }) {
  const env = gaussianEnvelope(tg)
  const w = toRad(fMHz)
  const a = toRad(alphaMHz)
  const dt = tg / n
  let re = 0, im = 0
  for (let k = 0; k <= n; k++) {
    const t = k * dt
    const wt = k === 0 || k === n ? 0.5 : 1
    const I = env.shape(t), Q = (beta * env.dshape(t)) / a
    const c = Math.cos(w * t), s = Math.sin(w * t)
    re += wt * (I * c - Q * s)
    im += wt * (I * s + Q * c)
  }
  return (Math.hypot(re, im) * dt) / env.area
}

// --- three-level propagation with detuning ------------------------------------------------------

function deriv(p, I, Q, e1, e2, out) {
  const hx = I / 2, hy = Q / 2
  const R2 = Math.SQRT2
  const h0r = hx * p[2] + hy * p[3], h0i = hx * p[3] - hy * p[2]
  const h1r = hx * p[0] - hy * p[1] + R2 * (hx * p[4] + hy * p[5]) + e1 * p[2]
  const h1i = hx * p[1] + hy * p[0] + R2 * (hx * p[5] - hy * p[4]) + e1 * p[3]
  const h2r = R2 * (hx * p[2] - hy * p[3]) + e2 * p[4]
  const h2i = R2 * (hx * p[3] + hy * p[2]) + e2 * p[5]
  out[0] = h0i; out[1] = -h0r
  out[2] = h1i; out[3] = -h1r
  out[4] = h2i; out[5] = -h2r
}

/**
 * The drive of one pulse in rad/ns. DRAG adds Q(t) = beta I'(t) / alpha,
 * the convention of pulseControl.js, so beta = -1/2 is first-order DRAG.
 * A square envelope has no derivative inside the pulse, so beta does nothing.
 */
export function driveOf({ envelope = 'gaussian', tg, rabiMHz, beta = 0, alphaMHz = -250, phase = 0 }) {
  const env = envelopeOf(envelope, tg)
  const A = toRad(rabiMHz)
  const alpha = toRad(alphaMHz)
  const c = Math.cos(phase), s = Math.sin(phase)
  const i0 = (t) => A * env.shape(t)
  const q0 = (t) => (beta * A * env.dshape(t)) / alpha
  return { env, I: (t) => c * i0(t) - s * q0(t), Q: (t) => s * i0(t) + c * q0(t) }
}

/**
 * Full 3 x 3 propagator (Float64Array(18), row-major [re, im] pairs, the
 * layout of pulseControl.js) and, if asked, the populations from |0> over
 * time.
 */
export function evolve({ envelope = 'gaussian', tg, rabiMHz, detMHz = 0, alphaMHz = -250, beta = 0, phase = 0, sample = 0, steps }) {
  const drive = driveOf({ envelope, tg, rabiMHz, beta, alphaMHz, phase })
  const e1 = toRad(detMHz)
  const e2 = 2 * e1 + toRad(alphaMHz)
  const scale = Math.max(Math.abs(e2), Math.abs(e1), 2 * toRad(Math.abs(rabiMHz)) * (1 + Math.abs(beta)), 0.5)
  const n = steps ?? Math.max(200, Math.ceil((tg * scale) / 0.04))
  const dt = tg / n
  const U = new Float64Array(18)
  const traj = sample ? [] : null
  const every = sample ? Math.max(1, Math.floor(n / sample)) : 0
  const k1 = new Float64Array(6), k2 = new Float64Array(6), k3 = new Float64Array(6), k4 = new Float64Array(6), tmp = new Float64Array(6)
  const pops = (p, t) => ({ t, p0: p[0] ** 2 + p[1] ** 2, p1: p[2] ** 2 + p[3] ** 2, p2: p[4] ** 2 + p[5] ** 2 })
  for (let col = 0; col < 3; col++) {
    const p = new Float64Array(6)
    p[2 * col] = 1
    for (let s = 0; s < n; s++) {
      const t = s * dt
      if (traj && col === 0 && s % every === 0) traj.push(pops(p, t))
      const Ia = drive.I(t), Qa = drive.Q(t), Ib = drive.I(t + dt / 2), Qb = drive.Q(t + dt / 2), Ic = drive.I(t + dt), Qc = drive.Q(t + dt)
      deriv(p, Ia, Qa, e1, e2, k1)
      for (let i = 0; i < 6; i++) tmp[i] = p[i] + (dt / 2) * k1[i]
      deriv(tmp, Ib, Qb, e1, e2, k2)
      for (let i = 0; i < 6; i++) tmp[i] = p[i] + (dt / 2) * k2[i]
      deriv(tmp, Ib, Qb, e1, e2, k3)
      for (let i = 0; i < 6; i++) tmp[i] = p[i] + dt * k3[i]
      deriv(tmp, Ic, Qc, e1, e2, k4)
      for (let i = 0; i < 6; i++) p[i] += (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i])
    }
    if (traj && col === 0) traj.push(pops(p, tg))
    for (let r = 0; r < 3; r++) { U[(r * 3 + col) * 2] = p[2 * r]; U[(r * 3 + col) * 2 + 1] = p[2 * r + 1] }
  }
  return { U, traj, steps: n }
}

/** Populations of |0>, |1>, |2> after the pulse, starting in |0>. */
export function finalPopulations(U) {
  const p = (r) => U[(r * 3) * 2] ** 2 + U[(r * 3) * 2 + 1] ** 2
  return { p0: p(0), p1: p(1), p2: p(2) }
}

/**
 * Everything the lab reads for one pulse: final populations from |0>, the
 * frame-optimised average gate fidelity to the target (X180 or X90), and the
 * leakage averaged over |0> and |1>.
 */
export function pulseReport(params, target = 'x180') {
  const { U, traj } = evolve(params)
  const fid = frameFidelity(U, TARGETS[target])
  return { ...finalPopulations(U), fidelity: fid.fidelity, error: fid.error, leakage: leakageOf(U), traj, U }
}

function golden(f, lo, hi, iters = 40) {
  for (let it = 0; it < iters; it++) {
    const m1 = lo + (hi - lo) * 0.382, m2 = lo + (hi - lo) * 0.618
    if (f(m1) < f(m2)) hi = m2; else lo = m1
  }
  return (lo + hi) / 2
}

/** Rabi amplitude calibration: the peak Rabi frequency (MHz) that maximises P1 from |0>. */
export function findPiAmplitude(params) {
  const guess = amplitudeForAngleMHz(params.envelope ?? 'gaussian', params.tg)
  const p1 = (a) => -finalPopulations(evolve({ ...params, rabiMHz: a }).U).p1
  return golden(p1, guess * 0.7, guess * 1.3, 30)
}

/** The beta (in the -1/2 convention) that minimises the gate error at the current settings. */
export function findBeta(params, target = 'x180') {
  const err = (b) => pulseReport({ ...params, beta: b }, target).error
  let best = 0, bestE = Infinity
  for (let b = -1.5; b <= 1.0001; b += 0.25) { const e = err(b); if (e < bestE) { bestE = e; best = b } }
  return golden(err, best - 0.25, best + 0.25, 24)
}

// --- the transmon's third level -----------------------------------------------------------------

/** Leakage and error of a pi pulse (Gaussian, area pi) against gate time, from pulseControl. */
export function gaussianAtTime({ alphaMHz, tg, beta = 0 }) {
  const r = simulateGate({ delta: anharmRad(alphaMHz), tg, beta })
  return { tg, leakage: r.leakage, error: r.error, peakMHz: r.peakRabiMHz }
}

/** Leakage of a square pi pulse of length tg (peak 500/tg MHz), three-level, no detuning. */
export function squareAtTime({ alphaMHz, tg }) {
  const r = pulseReport({ envelope: 'square', tg, rabiMHz: amplitudeForAngleMHz('square', tg), alphaMHz })
  return { tg, leakage: r.leakage, error: r.error, peakMHz: amplitudeForAngleMHz('square', tg) }
}

export const LADDER_TIMES = [6, 8, 10, 12, 15, 20, 25, 30, 40]

// --- DRAG ---------------------------------------------------------------------------------------

/** Error and leakage against beta at one gate time (pulseControl's betaSweep). */
export const dragSweep = ({ alphaMHz, tg, betas }) => betaSweep({ delta: anharmRad(alphaMHz), tg, betas })

/** The beta of least leakage, by golden search on [-2, 1]. */
export function leakageMinBeta({ alphaMHz, tg }) {
  const leak = (b) => simulateGate({ delta: anharmRad(alphaMHz), tg, beta: b }).leakage
  let best = 0, bestL = Infinity
  for (let b = -2; b <= 1.0001; b += 0.25) { const l = leak(b); if (l < bestL) { bestL = l; best = b } }
  const beta = golden(leak, best - 0.25, best + 0.25, 30)
  return { beta, leakage: leak(beta) }
}

/** The four pulses the DRAG part compares at one gate time. */
export function dragReport({ alphaMHz, tg }) {
  const delta = anharmRad(alphaMHz)
  const plain = simulateGate({ delta, tg, beta: 0 })
  const first = simulateGate({ delta, tg, beta: FIRST_ORDER_BETA })
  const opt = optimizeBeta({ delta, tg })
  const minLeak = leakageMinBeta({ alphaMHz, tg })
  return {
    gaussian: { error: plain.error, leakage: plain.leakage },
    firstOrder: { beta: FIRST_ORDER_BETA, error: first.error, leakage: first.leakage },
    optimal: { beta: opt.beta, error: opt.error, leakage: opt.leakage },
    minLeak,
  }
}

// --- calibration data -----------------------------------------------------------------------------

function binomial(rng, n, p) {
  let k = 0
  for (let i = 0; i < n; i++) if (rng() < p) k++
  return k
}

/** Rabi amplitude sweep of a Gaussian pulse, three-level, with shot noise. */
export function rabiSweep({ tg = 20, alphaMHz = -250, maxMHz = 60, points = 25, shots = 400, seed = 1 }) {
  const rng = mulberry32(mixSeed(seed, 7001))
  const out = []
  for (let i = 0; i < points; i++) {
    const a = (maxMHz * i) / (points - 1)
    const p = finalPopulations(evolve({ envelope: 'gaussian', tg, rabiMHz: a, alphaMHz, steps: 400 }).U).p1
    out.push({ a, p, measured: binomial(rng, shots, p) / shots })
  }
  return out
}

/** Fit P1 = sin^2(pi a / (2 a_pi)) to sweep data by least squares: returns a_pi in MHz. */
export function fitRabi(data, lo = 10, hi = 60) {
  const cost = (api) => data.reduce((s, d) => s + (d.measured - Math.sin((Math.PI * d.a) / (2 * api)) ** 2) ** 2, 0)
  let best = lo, bestC = Infinity
  for (let x = lo; x <= hi; x += 0.25) { const c = cost(x); if (c < bestC) { bestC = c; best = x } }
  return golden(cost, best - 0.25, best + 0.25, 30)
}

/** Ramsey fringes with shot noise: taus in ns. */
export function ramseyData({ detMHz = 0.5, maxNs = 4000, points = 41, shots = 400, t2Ns = 20000, seed = 1 }) {
  const rng = mulberry32(mixSeed(seed, 7002))
  const out = []
  for (let i = 0; i < points; i++) {
    const tau = (maxNs * i) / (points - 1)
    const p = ramseyP1(detMHz, tau, t2Ns)
    out.push({ tau, p, measured: binomial(rng, shots, p) / shots })
  }
  return out
}

/** Fit the fringe frequency (MHz) of Ramsey data: least squares over f, with free decay amplitude. */
export function fitRamsey(data, lo = 0.05, hi = 3) {
  const cost = (f) => {
    // best amplitude c for P = (1 + c cos(2 pi f tau)) / 2, closed form
    let num = 0, den = 0
    for (const d of data) { const k = Math.cos(toRad(f) * d.tau); num += (2 * d.measured - 1) * k; den += k * k }
    const c = den ? num / den : 0
    return data.reduce((s, d) => s + (d.measured - 0.5 * (1 + c * Math.cos(toRad(f) * d.tau))) ** 2, 0)
  }
  let best = lo, bestC = Infinity
  for (let f = lo; f <= hi; f += 0.005) { const c = cost(f); if (c < bestC) { bestC = c; best = f } }
  return golden(cost, best - 0.005, best + 0.005, 30)
}

// --- two qubits: cross-resonance, echo, virtual Z -----------------------------------------------------
// 2 x 2 and 4 x 4 complex matrices as arrays of rows of [re, im].

const C = (re, im = 0) => [re, im]
const cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]
const cadd = (a, b) => [a[0] + b[0], a[1] + b[1]]
const mat = (rows) => rows.map((r) => r.map((v) => (Array.isArray(v) ? v : C(v))))
export function matMul(A, B) {
  return A.map((row, i) => B[0].map((_, j) => row.reduce((s, _a, k) => cadd(s, cmul(A[i][k], B[k][j])), C(0))))
}
const scale = (A, s) => A.map((r) => r.map((v) => cmul(v, s)))
const add = (A, B) => A.map((r, i) => r.map((v, j) => cadd(v, B[i][j])))
const eye = (n) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => C(i === j ? 1 : 0)))
const kron = (A, B) => A.flatMap((ra) => B.map((rb) => ra.flatMap((a) => rb.map((b) => cmul(a, b)))))

export const PAULI = {
  I: mat([[1, 0], [0, 1]]),
  X: mat([[0, 1], [1, 0]]),
  Y: [[C(0), C(0, -1)], [C(0, 1), C(0)]],
  Z: mat([[1, 0], [0, -1]]),
}
/** Two-qubit Pauli: the left letter acts on the control (high bit). */
export const pauli2 = (label) => kron(PAULI[label[0]], PAULI[label[1]])

/** exp(-i H t) for a Hermitian H, by scaling and squaring a Taylor series. */
export function expmiH(H, t) {
  const n = H.length
  const norm = Math.max(...H.map((r) => r.reduce((s, v) => s + Math.hypot(...v), 0))) * Math.abs(t)
  const sq = Math.max(0, Math.ceil(Math.log2(norm + 1)) + 4)
  const A = scale(H, C(0, -t / 2 ** sq))
  let term = eye(n), sum = eye(n)
  for (let k = 1; k <= 18; k++) { term = scale(matMul(term, A), C(1 / k)); sum = add(sum, term) }
  for (let i = 0; i < sq; i++) sum = matMul(sum, sum)
  return sum
}

/** Average gate fidelity of U to V on d dimensions: (|Tr V^dag U|^2 + d) / (d (d + 1)). */
export function gateFidelity(U, V) {
  const d = U.length
  let re = 0, im = 0
  for (let i = 0; i < d; i++) for (let j = 0; j < d; j++) {
    const v = V[i][j], u = U[i][j]
    re += v[0] * u[0] + v[1] * u[1]
    im += v[0] * u[1] - v[1] * u[0]
  }
  return (re * re + im * im + d) / (d * (d + 1))
}

/**
 * The cross-resonance Hamiltonian, rates in MHz as coefficients of Pauli/2:
 * H = 2 pi (zx ZX + ix IX + zi ZI + zz ZZ) / 2. The drive-linear terms (ZX,
 * IX) flip sign with the drive; ZI (a Stark shift, quadratic in the drive)
 * and ZZ (static) do not.
 */
export function crHamiltonian({ zx, ix = 0, zi = 0, zz = 0, sign = 1 }) {
  const w = (mhz) => C(toRad(mhz) / 2)
  return [
    scale(pauli2('ZX'), w(sign * zx)), scale(pauli2('IX'), w(sign * ix)),
    scale(pauli2('ZI'), w(zi)), scale(pauli2('ZZ'), w(zz)),
  ].reduce(add)
}

/** The target: a ZX rotation by pi/2, exp(-i (pi/4) ZX), equivalent to CNOT up to single-qubit gates. */
export const ZX90 = expmiH(pauli2('ZX'), Math.PI / 4)

/** Total drive time (ns) for a ZX rate in MHz to reach the ZX90 angle. */
export const crTimeNs = (zx) => 250 / zx

/**
 * One cross-resonance gate, plain or echoed. Plain: drive for crTimeNs.
 * Echoed: half the time at +drive, X on the control, half at -drive, X on
 * the control. Returns the unitary and its fidelity to ZX90.
 */
export function crGate({ zx, ix = 0, zi = 0, zz = 0, echo = false }) {
  const T = crTimeNs(zx)
  let U
  if (!echo) U = expmiH(crHamiltonian({ zx, ix, zi, zz }), T)
  else {
    const XC = pauli2('XI')
    const plus = expmiH(crHamiltonian({ zx, ix, zi, zz, sign: 1 }), T / 2)
    const minus = expmiH(crHamiltonian({ zx, ix, zi, zz, sign: -1 }), T / 2)
    U = matMul(XC, matMul(minus, matMul(XC, plus)))
  }
  return { U, fidelity: gateFidelity(U, ZX90), timeNs: T }
}

/** Single-qubit rotation by angle about the axis at phase phi in the x-y plane: exp(-i angle (cos phi X + sin phi Y) / 2). */
export const axisRotation = (phi, angle) => expmiH(add(scale(PAULI.X, C(Math.cos(phi))), scale(PAULI.Y, C(Math.sin(phi)))), angle / 2)

/** Z rotation exp(-i theta Z / 2). */
export const rz = (theta) => expmiH(PAULI.Z, theta / 2)

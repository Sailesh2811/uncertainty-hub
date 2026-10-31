/**
 * Differential Equations: the teaching module behind the QTM 01 lesson on
 * ODEs, initial value problems and the free, damped and driven oscillator.
 *
 * One convention throughout, per unit mass (Kreyszig writes m y'' + c y' +
 * k y = F cos ωt; divide by m):
 *
 *     x'' + γ x' + ω0² x = f cos(ω t)
 *
 * γ is the damping rate (energy decays as e^(−γt), amplitude as e^(−γt/2)),
 * ω0 the natural angular frequency, f the drive strength per unit mass and
 * ω the drive frequency. Q = ω0 / γ.
 *
 * Every number the chapter, its figures, the lab and the quiz quote comes
 * from here, and DifferentialEquationsChapter.test.jsx pins them.
 */

const EPS = 1e-12

// ── first order: exponential decay ──────────────────────────────────────────

/** Solution of dx/dt = −x/τ with x(0) = x0. */
export const decay = (x0, tau, t) => x0 * Math.exp(-t / tau)

/** Time for dx/dt = −x/τ to fall to half: τ ln 2. */
export const halfTime = (tau) => tau * Math.LN2

// ── numerical steppers for a system y' = F(t, y) ────────────────────────────

const add = (a, b, s = 1) => a.map((x, i) => x + s * b[i])

/** One Euler step: y + h F(t, y). */
export function eulerStep(F, t, y, h) {
  return add(y, F(t, y), h)
}

/** One classical fourth-order Runge-Kutta step. */
export function rk4Step(F, t, y, h) {
  const k1 = F(t, y)
  const k2 = F(t + h / 2, add(y, k1, h / 2))
  const k3 = F(t + h / 2, add(y, k2, h / 2))
  const k4 = F(t + h, add(y, k3, h))
  return y.map((x, i) => x + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]))
}

/**
 * March y' = F(t, y) from t = 0 to tEnd in steps of h. Returns
 * [{ t, y }, ...] including the start. tEnd is reached exactly when it is a
 * whole number of steps; the step count is rounded.
 */
export function integrate(F, y0, h, tEnd, method = 'euler') {
  const step = method === 'rk4' ? rk4Step : eulerStep
  const n = Math.round(tEnd / h)
  const out = [{ t: 0, y: y0.slice() }]
  let y = y0.slice()
  for (let i = 0; i < n; i += 1) {
    y = step(F, i * h, y, h)
    out.push({ t: (i + 1) * h, y })
  }
  return out
}

/** dx/dt = −x, the test problem of the stepping part. */
export const decayRhs = (_t, y) => [-y[0]]

/** x(tEnd) for dx/dt = −x, x(0) = 1, by the chosen method. */
export function stepDecay(h, tEnd = 1, method = 'euler') {
  const run = integrate(decayRhs, [1], h, tEnd, method)
  return run[run.length - 1].y[0]
}

/** |numerical − exact| at tEnd for dx/dt = −x, x(0) = 1. */
export const decayError = (h, tEnd = 1, method = 'euler') => Math.abs(stepDecay(h, tEnd, method) - Math.exp(-tEnd))

/** The oscillator as a first-order system in (x, v). */
export function oscillatorRhs({ w0, gamma = 0, f = 0, w = 0 }) {
  return (t, [x, v]) => [v, -gamma * v - w0 * w0 * x + f * Math.cos(w * t)]
}

// ── the free and damped oscillator ──────────────────────────────────────────

/** Natural angular frequency of an LC circuit: 1/√(LC). */
export const lcOmega = (L, C) => 1 / Math.sqrt(L * C)

export const period = (w0) => (2 * Math.PI) / w0

/**
 * x0 cos ω0t + (v0/ω0) sin ω0t written as C cos(ω0 t − φ).
 * Returns { A, B, C, phi } with φ in radians.
 */
export function freeAmplitude(x0, v0, w0) {
  const A = x0
  const B = v0 / w0
  return { A, B, C: Math.hypot(A, B), phi: Math.atan2(B, A) }
}

/** Energy per unit mass: ½v² + ½ω0²x². */
export const energy = (x, v, w0) => 0.5 * v * v + 0.5 * w0 * w0 * x * x

/** 'under', 'critical' or 'over'. */
export function regime(w0, gamma, tol = 1e-9) {
  const d = gamma - 2 * w0
  if (Math.abs(d) <= tol) return 'critical'
  return d < 0 ? 'under' : 'over'
}

export const REGIME_NAMES = { under: 'Underdamped', critical: 'Critically damped', over: 'Overdamped' }

/** γ at which damping is critical: 2ω0. */
export const criticalGamma = (w0) => 2 * w0

/** Roots of r² + γr + ω0² = 0 as [{ re, im }, { re, im }]. */
export function characteristicRoots(w0, gamma) {
  const a = gamma / 2
  const disc = a * a - w0 * w0
  if (disc < 0) {
    const s = Math.sqrt(-disc)
    return [{ re: -a, im: s }, { re: -a, im: -s }]
  }
  const s = Math.sqrt(disc)
  return [{ re: -a + s, im: 0 }, { re: -a - s, im: 0 }]
}

/** Damped angular frequency √(ω0² − γ²/4), or 0 when not underdamped. */
export const dampedOmega = (w0, gamma) => Math.sqrt(Math.max(0, w0 * w0 - (gamma * gamma) / 4))

/** Quality factor ω0 / γ. */
export const qFactor = (w0, gamma) => w0 / gamma

/** Solution of x'' + γx' + ω0²x = 0 with x(0) = x0, x'(0) = v0. */
export function homogeneous(t, x0, v0, w0, gamma) {
  const a = gamma / 2
  const disc = a * a - w0 * w0
  const scale = Math.max(1, w0 * w0)
  if (disc < -EPS * scale) {
    const wd = Math.sqrt(-disc)
    return Math.exp(-a * t) * (x0 * Math.cos(wd * t) + ((v0 + a * x0) / wd) * Math.sin(wd * t))
  }
  if (Math.abs(disc) <= EPS * scale) return Math.exp(-a * t) * (x0 + (v0 + a * x0) * t)
  const s = Math.sqrt(disc)
  const r1 = -a + s
  const r2 = -a - s
  const c1 = (v0 - r2 * x0) / (r1 - r2)
  return c1 * Math.exp(r1 * t) + (x0 - c1) * Math.exp(r2 * t)
}

// ── the driven oscillator ───────────────────────────────────────────────────

/** Steady-state amplitude f / √((ω0² − ω²)² + γ²ω²). */
export function steadyAmplitude(w0, gamma, f, w) {
  return f / Math.sqrt((w0 * w0 - w * w) ** 2 + gamma * gamma * w * w)
}

/** Phase lag δ of the response behind the drive, in radians, 0 to π. */
export const phaseLag = (w0, gamma, w) => Math.atan2(gamma * w, w0 * w0 - w * w)

/**
 * Mean power the drive feeds in (per unit mass), which is the power the
 * damping removes in the steady state: γ⟨v²⟩ = ½γω²A². It peaks at exactly
 * ω = ω0, at f²/(2γ).
 */
export const absorbedPower = (w0, gamma, f, w) => 0.5 * gamma * w * w * steadyAmplitude(w0, gamma, f, w) ** 2

/**
 * The two drive frequencies where the absorbed power is half its peak:
 * ω = ±γ/2 + √(γ²/4 + ω0²). Their gap is exactly γ. The amplitude squared
 * has nearly the same width when Q is large.
 */
export function halfPowerPoints(w0, gamma) {
  const r = Math.sqrt((gamma * gamma) / 4 + w0 * w0)
  return [r - gamma / 2, r + gamma / 2]
}

/** True when the closed form has no finite steady state (γ = 0, ω = ω0). */
const isSecular = (w0, gamma, f, w) => gamma === 0 && f !== 0 && Math.abs(w - w0) < 1e-9

/**
 * The exact solution of x'' + γx' + ω0²x = f cos ωt with x(0) = x0,
 * x'(0) = v0: the steady state plus the homogeneous solution that fixes the
 * initial conditions. Undamped exact resonance grows as f t sin(ω0 t)/(2ω0).
 */
export function drivenExact(t, { x0 = 0, v0 = 0, w0, gamma = 0, f = 0, w = 0 }) {
  if (f === 0) return homogeneous(t, x0, v0, w0, gamma)
  if (isSecular(w0, gamma, f, w)) {
    return homogeneous(t, x0, v0, w0, gamma) + (f * t * Math.sin(w0 * t)) / (2 * w0)
  }
  const A = steadyAmplitude(w0, gamma, f, w)
  const d = phaseLag(w0, gamma, w)
  const xp = (s) => A * Math.cos(w * s - d)
  const xp0 = A * Math.cos(d)
  const vp0 = A * w * Math.sin(d)
  return xp(t) + homogeneous(t, x0 - xp0, v0 - vp0, w0, gamma)
}

// ── a driven two-level system ───────────────────────────────────────────────

/**
 * Rabi's formula: a qubit starting in |0⟩, driven with Rabi frequency Ω at
 * detuning Δ (both angular), is in |1⟩ at time t with probability
 * (Ω²/(Ω² + Δ²)) sin²(√(Ω² + Δ²) t / 2).
 */
export function rabiP1(t, Omega, Delta = 0) {
  const W = Math.hypot(Omega, Delta)
  return ((Omega * Omega) / (W * W)) * Math.sin((W * t) / 2) ** 2
}

/** The largest |1⟩ probability at detuning Δ: Ω²/(Ω² + Δ²). */
export const rabiMax = (Omega, Delta) => (Omega * Omega) / (Omega * Omega + Delta * Delta)

/** The π pulse time on resonance: π/Ω. With Ω = 2π × fR, that is 1/(2 fR). */
export const piPulseTime = (Omega) => Math.PI / Omega

export const deg = (rad) => (rad * 180) / Math.PI

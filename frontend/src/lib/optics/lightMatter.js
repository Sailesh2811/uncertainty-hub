/**
 * Light and Matter: the teaching module behind the light_matter_interaction
 * lesson of the Quantum Optics elective.
 *
 * Three models of one atom in one light field:
 *
 *  - classical: the Lorentz atom, an electron on a spring driven by E(t).
 *    Its susceptibility gives an absorption and a dispersion lineshape.
 *  - semiclassical: a two-level atom in a classical field. The dipole
 *    coupling, the rotating wave approximation (RWA), Rabi's formula, the
 *    exact lab-frame evolution that keeps the counter-rotating term, and the
 *    Bloch-Siegert shift Ω²/(4ω0). Then the optical Bloch equations with
 *    radiative damping: saturation and power broadening.
 *  - quantum: the Jaynes-Cummings model. Dressed-state energies, vacuum Rabi
 *    oscillation, and collapse and revival for a coherent field.
 *
 * Notation (shared with the other optics lessons): ħ = 1 in dimensionless
 * work; Ω the Rabi frequency, Δ = ω − ω0 the detuning, Ω' = √(Ω² + Δ²); in
 * the lab frame H = (ω0/2)σz + Ω cos(ωt) σx, whose co-rotating half drives at
 * Rabi frequency Ω; Jaynes-Cummings H = ωc a†a + (ω0/2)σz + g(aσ+ + a†σ−),
 * so the n-photon block oscillates at 2g√(n + 1).
 *
 * Every number the chapter, the lab and the quiz quote comes from here, and
 * LightMatterChapter.test.jsx / LightMatterLab.test.jsx pin them.
 */
import { rabiP1, rabiMax } from '../toolkit/differentialEquations.js'
import { qubitModel, steadyState, steadyExcited, evolve } from '../qm/openSystems.js'

export { rabiP1, rabiMax }

export const TAU = 2 * Math.PI
export const HBAR = 1.054571817e-34
export const EPS0 = 8.8541878128e-12
export const C_LIGHT = 299792458

/** Rounded to `d` places, with −0 printed as 0 and a real minus sign. */
export function fmt(v, d = 3) {
  if (!Number.isFinite(v)) return '·'
  const r = Number(v.toFixed(d))
  const s = Math.abs(r).toFixed(d)
  return r < 0 && Number(s) !== 0 ? `−${s}` : s
}

// ── 01 the Lorentz atom ─────────────────────────────────────────────────────

/**
 * The Lorentz atom's response near resonance, normalised to a peak of 1.
 * With detuning Δ = ω − ω0 and damping rate γ (the full width at half
 * maximum of the absorption):
 *   absorption A(Δ) = (γ/2)² / (Δ² + (γ/2)²)
 *   dispersion D(Δ) = −Δ(γ/2) / (Δ² + (γ/2)²)
 * A is the imaginary part of the susceptibility, D the real part, both in
 * units of the peak absorption. D peaks at ±½ at Δ = ∓γ/2.
 */
export function lorentz(delta, gamma) {
  const h = gamma / 2
  const den = delta * delta + h * h
  return { absorption: (h * h) / den, dispersion: (-delta * h) / den }
}

/**
 * The full Lorentz response x0/(eE0/m) = 1/(ω0² − ω² − iγω), as a complex
 * number [re, im]. Near resonance it reduces to `lorentz`, up to the factor
 * 1/(ω0γ) and the sign convention for D.
 */
export function lorentzFull(w, w0, gamma) {
  const a = w0 * w0 - w * w
  const b = gamma * w
  const den = a * a + b * b
  return [a / den, b / den]
}

// ── 02 the dipole coupling ──────────────────────────────────────────────────

/** Rabi frequency Ω = d E0 / ħ in rad/s, for a dipole d (C m) and field E0 (V/m). */
export const rabiFromField = (d, E0) => (d * E0) / HBAR

/** Intensity of a plane wave of amplitude E0: I = c ε0 E0² / 2 (W/m²). */
export const intensityOfField = (E0) => 0.5 * C_LIGHT * EPS0 * E0 * E0

/** The field amplitude of a plane wave of intensity I. */
export const fieldOfIntensity = (I) => Math.sqrt((2 * I) / (C_LIGHT * EPS0))

/**
 * The rubidium-87 D2 cycling transition, the worked example of part 02:
 * dipole matrix element 3.584 × 10⁻²⁹ C m, natural linewidth
 * Γ = 2π × 6.065 MHz, wavelength 780.24 nm (D. A. Steck, Rubidium 87 D Line
 * Data). Γ and d are the tabulated values; the chapter rounds them.
 */
export const RB87_D2 = { d: 3.584e-29, gamma: TAU * 6.065e6, lambda: 780.241e-9 }

// ── 03 and 04 Rabi, the RWA, and the exact evolution ───────────────────────

/** Ω' = √(Ω² + Δ²). */
export const generalisedRabi = (Omega, Delta) => Math.hypot(Omega, Delta)

/**
 * The exact lab-frame evolution of a two-level atom starting in |g⟩, with
 * H(t) = (ω0/2)σz + Ω cos(ωt) σx, by RK4 on the Schrödinger equation.
 * Basis [g, e]; |e⟩ has energy +ω0/2. Returns samples { t, pe }.
 * `steps` is the number of RK4 steps per drive period 2π/ω.
 */
export function exactTwoLevel({ w0, w, Omega, tEnd, steps = 200, every = 1 }) {
  const h = (TAU / w) / steps
  const n = Math.ceil(tEnd / h)
  // ψ = [gRe, gIm, eRe, eIm]; dψ/dt = −i H ψ.
  const rhs = (t, s) => {
    const c = Omega * Math.cos(w * t)
    const hg = [-w0 / 2 * s[0] + c * s[2], -w0 / 2 * s[1] + c * s[3]]
    const he = [c * s[0] + w0 / 2 * s[2], c * s[1] + w0 / 2 * s[3]]
    // −i (a + ib) = b − ia
    return [hg[1], -hg[0], he[1], -he[0]]
  }
  let s = [1, 0, 0, 0]
  const out = [{ t: 0, pe: 0 }]
  for (let i = 0; i < n; i += 1) {
    const t = i * h
    const k1 = rhs(t, s)
    const k2 = rhs(t + h / 2, s.map((v, j) => v + (h / 2) * k1[j]))
    const k3 = rhs(t + h / 2, s.map((v, j) => v + (h / 2) * k2[j]))
    const k4 = rhs(t + h, s.map((v, j) => v + h * k3[j]))
    s = s.map((v, j) => v + (h / 6) * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]))
    if ((i + 1) % every === 0 || i === n - 1) out.push({ t: (i + 1) * h, pe: s[2] * s[2] + s[3] * s[3] })
  }
  return out
}

/** The Bloch-Siegert shift of the resonance: Ω²/(4ω0), upwards. */
export const blochSiegert = (Omega, w0) => (Omega * Omega) / (4 * w0)

/**
 * The exact effective Rabi frequency at drive frequency ω, from Floquet
 * theory. Propagate one drive period T = 2π/ω exactly; H is traceless, so
 * the one-period propagator U(T) has eigenvalues e^(±iθ) with
 * θ = π − Ω'T/2 (the factor e^(−iωTσz/2) = −1 of the rotating frame
 * accounts for the π). So Ω' = 2(π − θ)/T, the gap between the two
 * quasi-energies. In the RWA it is √(Ω² + (ω − ω0)²).
 *
 * The resonance is where Ω' is smallest. That criterion does not depend on
 * when the drive is switched on. "The largest transfer from |g⟩" does: the
 * counter-rotating term adds a fast wobble of size about Ω/(4ω0) to the
 * state, which moves that criterion by as much as the shift itself.
 */
export function floquetRabi({ w0, w, Omega, steps = 2000 }) {
  const T = TAU / w
  const h = T / steps
  const rhs = (t, s) => {
    const c = Omega * Math.cos(w * t)
    const hg = [-w0 / 2 * s[0] + c * s[2], -w0 / 2 * s[1] + c * s[3]]
    const he = [c * s[0] + w0 / 2 * s[2], c * s[1] + w0 / 2 * s[3]]
    return [hg[1], -hg[0], he[1], -he[0]]
  }
  const run = (s0) => {
    let s = s0
    for (let i = 0; i < steps; i += 1) {
      const t = i * h
      const k1 = rhs(t, s)
      const k2 = rhs(t + h / 2, s.map((v, j) => v + (h / 2) * k1[j]))
      const k3 = rhs(t + h / 2, s.map((v, j) => v + (h / 2) * k2[j]))
      const k4 = rhs(t + h, s.map((v, j) => v + h * k3[j]))
      s = s.map((v, j) => v + (h / 6) * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]))
    }
    return s
  }
  const g = run([1, 0, 0, 0])
  const e = run([0, 0, 1, 0])
  // Trace of U(T): U_gg + U_ee, real for a traceless H.
  const tr = g[0] + e[2]
  const theta = Math.acos(Math.max(-1, Math.min(1, tr / 2)))
  return (2 * (Math.PI - theta)) / T
}

/**
 * Scan the drive frequency across ω0 ± span and return the exact resonance
 * (smallest Ω'), refined by a parabola through the best three points, and
 * the scan itself as { w, exact, rwa }.
 */
export function exactResonance({ w0, Omega, span, points = 21, steps = 2000 }) {
  const ws = Array.from({ length: points }, (_, i) => w0 - span + (2 * span * i) / (points - 1))
  const ys = ws.map((w) => floquetRabi({ w0, w, Omega, steps }))
  let k = ys.indexOf(Math.min(...ys))
  k = Math.min(points - 2, Math.max(1, k))
  const [a, b, c] = [ys[k - 1], ys[k], ys[k + 1]]
  const dw = ws[1] - ws[0]
  const off = (a - c) / (2 * (a - 2 * b + c))
  return {
    w: ws[k] + off * dw,
    scan: ws.map((w, i) => ({ w, exact: ys[i], rwa: generalisedRabi(Omega, w - w0) })),
  }
}

// ── 05 and 06 the optical Bloch equations with radiative damping ───────────

/** Saturation parameter on resonance: s = 2Ω²/Γ² = I/I_sat. */
export const saturation = (Omega, Gamma) => (2 * Omega * Omega) / (Gamma * Gamma)

/** The drive that gives saturation parameter s: Ω = Γ √(s/2). */
export const omegaForS = (s, Gamma) => Gamma * Math.sqrt(s / 2)

/**
 * Steady excited population with radiative damping only (T2 = 2T1, Γ = 1/T1):
 *   ρee = (s/2) / (1 + s + (2Δ/Γ)²).
 * It approaches ½ for a strong drive and never passes it.
 */
export const steadyPop = (s, Delta, Gamma) => (s / 2) / (1 + s + (2 * Delta / Gamma) ** 2)

/** Photon scattering rate R = Γ ρee. */
export const scatterRate = (s, Delta, Gamma) => Gamma * steadyPop(s, Delta, Gamma)

/** Full width at half maximum of the power-broadened line: Γ√(1 + s). */
export const powerWidth = (s, Gamma) => Gamma * Math.sqrt(1 + s)

/** Saturation intensity I_sat = π h c Γ / (3 λ³) for a cycling transition. */
export const satIntensity = (Gamma, lambda) => (Math.PI * TAU * HBAR * C_LIGHT * Gamma) / (3 * lambda ** 3)

/**
 * The same steady state from the qubit master equation of
 * open_quantum_systems, in units Γ = 1: T1 = 1, no pure dephasing. Used by
 * the test to hold this lesson to that one.
 */
export function steadyFromMasterEquation(s, Delta) {
  const omega = omegaForS(s, 1)
  const r = steadyState(qubitModel({ T1: 1, omega, delta: Delta }))
  return { excited: (1 - r.z) / 2, formula: steadyExcited({ T1: 1, omega, delta: Delta }) }
}

/**
 * The excited population over time from |g⟩ under the optical Bloch
 * equations (radiative damping, Γ = 1), by the RK4 master-equation
 * integrator of open_quantum_systems. Returns [{ t, pe }].
 */
export function blochEvolution({ s, Delta = 0, tEnd = 10, h = 0.01, every = 5 }) {
  const model = qubitModel({ T1: 1, omega: omegaForS(s, 1), delta: Delta })
  // openSystems uses z = +1 for the ground state |0⟩.
  return evolve({ x: 0, y: 0, z: 1 }, model, tEnd, h, every).map(({ t, r }) => ({ t, pe: (1 - r.z) / 2 }))
}

// ── 07 the Jaynes-Cummings model ────────────────────────────────────────────

/**
 * The two dressed energies of the block {|e, n⟩, |g, n + 1⟩}, relative to
 * ωc(n + ½), for atom-cavity detuning δ = ω0 − ωc:
 *   E± = ±½ √(δ² + 4g²(n + 1)).
 * On resonance the splitting is 2g√(n + 1); for n = 0 it is the vacuum Rabi
 * splitting 2g.
 */
export function dressedEnergies(n, g, detuning = 0) {
  const half = 0.5 * Math.sqrt(detuning * detuning + 4 * g * g * (n + 1))
  return { plus: half, minus: -half, splitting: 2 * half }
}

/**
 * The dressed states as mixtures of |e, n⟩ and |g, n + 1⟩:
 *   |+⟩ = cos θ |e, n⟩ + sin θ |g, n + 1⟩, tan 2θ = 2g√(n + 1)/δ.
 * Returns the weight of |e, n⟩ in |+⟩: cos²θ. It is ½ on resonance.
 */
export function dressedWeight(n, g, detuning = 0) {
  const theta = 0.5 * Math.atan2(2 * g * Math.sqrt(n + 1), detuning)
  return Math.cos(theta) ** 2
}

/** Excited probability from |e, n⟩ on resonance: cos²(g√(n + 1) t). */
export const fockExcited = (t, g, n = 0) => Math.cos(g * Math.sqrt(n + 1) * t) ** 2

/** Poisson weights of a coherent state with mean n̄, to the given cut. */
export function poisson(nbar, cut = Math.ceil(nbar + 12 * Math.sqrt(nbar + 1) + 20)) {
  const out = []
  let p = Math.exp(-nbar)
  for (let n = 0; n <= cut; n += 1) {
    out.push(p)
    p *= nbar / (n + 1)
  }
  return out
}

/**
 * Atomic inversion W(t) = P(e) − P(g) for an atom that starts excited in a
 * field with photon-number weights p_n, on resonance:
 *   W(t) = Σ p_n cos(2g√(n + 1) t).
 */
export function inversion(t, g, weights) {
  let w = 0
  for (let n = 0; n < weights.length; n += 1) w += weights[n] * Math.cos(2 * g * Math.sqrt(n + 1) * t)
  return w
}

/** The weights for a Fock state |n⟩ or a coherent state with mean n̄. */
export function fieldWeights(kind, value) {
  if (kind === 'fock') {
    const out = new Array(value + 1).fill(0)
    out[value] = 1
    return out
  }
  return poisson(value)
}

/**
 * The Gaussian envelope of the collapse: exp(−g²t² n̄/(2(n̄ + 1))), which is
 * close to exp(−g²t²/2) for n̄ ≫ 1. It falls to 1/e at
 * t = √(2(n̄ + 1)/n̄)/g, of order 1/g whatever n̄ is.
 */
export const collapseEnvelope = (t, g, nbar) => Math.exp((-g * g * t * t * nbar) / (2 * (nbar + 1)))
export const collapseTime = (g, nbar) => Math.sqrt((2 * (nbar + 1)) / nbar) / g

/** The revival time t_r = 2π√n̄/g. */
export const revivalTime = (g, nbar) => (TAU * Math.sqrt(nbar)) / g

/**
 * Where the revival actually peaks: the largest |W| in a window around
 * 2π√n̄/g, sampled at `dt`. Returns { t, w }.
 */
export function revivalPeak(g, nbar, { from = 0.6, to = 1.4, dt = 0.01 } = {}) {
  const weights = poisson(nbar)
  const tr = revivalTime(g, nbar)
  let best = { t: 0, w: 0 }
  for (let t = from * tr; t <= to * tr; t += dt) {
    const w = inversion(t, g, weights)
    if (Math.abs(w) > Math.abs(best.w)) best = { t, w }
  }
  return best
}

/** The largest |W| over [a, b], sampled at dt: how far the collapse went. */
export function maxAbsInversion(g, weights, a, b, dt = 0.01) {
  let m = 0
  for (let t = a; t <= b; t += dt) m = Math.max(m, Math.abs(inversion(t, g, weights)))
  return m
}

/** Sample W(t) on [0, tEnd]. */
export function inversionCurve(g, weights, tEnd, n = 600) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = (tEnd * i) / n
    return { t, w: inversion(t, g, weights) }
  })
}

/**
 * Superconductivity in numbers: the module behind the Superconductivity
 * lesson of QTM 09 (Introduction to Quantum Materials), its figures and
 * JosephsonLab.
 *
 * Follows Tinkham, Introduction to Superconductivity (London theory, BCS,
 * Ginzburg-Landau, the Josephson effect and the RCSJ model), Annett,
 * Superconductivity, Superfluids and Condensates, and Marder, Condensed
 * Matter Physics 2e. Material constants are textbook values for clean bulk
 * metals (Kittel, Tinkham tables) and typical film values for NbTiN; the
 * lesson says which is which.
 *
 * Units are SI unless a name says otherwise (Ev, Uev, Ghz, Nm, Mv).
 */
import { icFromRn } from '../../components/chapters/figures/scMath.js'
import { f01 } from '../../components/chapters/figures/transmonMath.js'

export const H = 6.62607015e-34
export const E = 1.602176634e-19
export const HBAR = H / (2 * Math.PI)
export const KB = 1.380649e-23
export const KB_EV = KB / E
export const MU0 = 1.25663706212e-6
export const ME = 9.1093837015e-31

/** The flux quantum h/2e, in webers. */
export const PHI0 = H / (2 * E)

/** The Josephson constant 2e/h, in GHz per mV. */
export const KJ_GHZ_PER_MV = ((2 * E) / H) * 1e-3 * 1e-9

/** The weak-coupling BCS ratio Δ(0)/kTc = π e^(−γ). */
export const BCS_RATIO = Math.PI * Math.exp(-0.5772156649015329)

/**
 * Materials. Tc in K; λ (London penetration depth) and ξ (coherence length)
 * in nm. Al, Pb and Nb are clean bulk values; NbTiN is a typical thin film
 * and varies with growth.
 */
export const MATERIALS = {
  Al: { name: 'Aluminium', Tc: 1.18, lambda: 16, xi: 1600 },
  Pb: { name: 'Lead', Tc: 7.19, lambda: 37, xi: 83 },
  Nb: { name: 'Niobium', Tc: 9.25, lambda: 39, xi: 38 },
  NbTiN: { name: 'NbTiN film', Tc: 14, lambda: 250, xi: 4, film: true },
}

/* ── BCS ─────────────────────────────────────────────────────────────── */

// The gap equation 1/λ = ∫0^ωD dξ tanh(E/2kT)/E with E = √(ξ² + Δ²), in
// units of kTc. ωD = 200 kTc is deep in weak coupling, where Δ(T)/Δ(0)
// against T/Tc is the same for every BCS superconductor.
const WD = 200

function simpson(f, a, b, n) {
  const h = (b - a) / n
  let s = f(a) + f(b)
  for (let i = 1; i < n; i += 1) s += f(a + i * h) * (i % 2 ? 4 : 2)
  return (s * h) / 3
}

/** The gap integral K(Δ, t), Δ and t = T/Tc both in units of kTc. */
export function gapIntegral(delta, t) {
  const g = (x) => {
    const En = Math.sqrt(x * x + delta * delta)
    if (En === 0) return 1 / (2 * t)
    return (t > 0 ? Math.tanh(En / (2 * t)) : 1) / En
  }
  return simpson(g, 0, 20, 4000) + simpson(g, 20, WD, 800)
}

const COUPLING = gapIntegral(0, 1)

/** Δ(T) in units of kTc, from the gap equation by bisection; 0 at and above Tc. */
export function gapKTc(t) {
  if (t >= 1) return 0
  let lo = 0
  let hi = 3
  for (let i = 0; i < 60; i += 1) {
    const mid = (lo + hi) / 2
    // K falls as Δ grows: too large a K means Δ must grow.
    if (gapIntegral(mid, t) > COUPLING) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}

const GAP_CACHE = new Map()

/** Δ(T)/Δ(0) at t = T/Tc. */
export function gapRatio(t) {
  const key = Math.round(t * 1e4)
  if (!GAP_CACHE.has(key)) GAP_CACHE.set(key, gapKTc(t) / gapKTc(0))
  return GAP_CACHE.get(key)
}

/** Δ(0)/kTc from the solver, which should be BCS_RATIO. */
export const solvedRatio = () => gapKTc(0)

/** The zero temperature gap in eV for a critical temperature Tc. */
export const gap0Ev = (Tc) => BCS_RATIO * KB_EV * Tc

/** The gap in eV at temperature T. */
export const gapEv = (Tc, T) => gap0Ev(Tc) * gapRatio(T / Tc)

/** Frequency 2Δ/h in GHz: photons above it break Cooper pairs. */
export const pairBreakingGhz = (deltaEv) => (2 * deltaEv * E) / H / 1e9

/** The Boltzmann factor exp(−Δ/kT) for one quasiparticle. */
export const qpFactor = (deltaEv, T) => Math.exp(-deltaEv / (KB_EV * T))

/** Superconducting density of states over the normal one, at energy x = E/Δ. */
export const dosRatio = (x) => (Math.abs(x) > 1 ? Math.abs(x) / Math.sqrt(x * x - 1) : 0)

/**
 * Normalised NIS tunnel current at T = 0, I Rn e/Δ, at bias v = eV/Δ:
 * the integral of the density of states from Δ to eV, which is √(v² − 1).
 */
export const nisCurrent = (v) => (Math.abs(v) > 1 ? Math.sign(v) * Math.sqrt(v * v - 1) : 0)

/** The SIS current onset 2Δ/e in mV. */
export const sisOnsetMv = (deltaEv) => 2 * deltaEv * 1e3

/* ── London ──────────────────────────────────────────────────────────── */

/** London penetration depth in metres for a superfluid density ns per m³. */
export const londonDepth = (ns) => Math.sqrt(ME / (MU0 * ns * E * E))

/** Two-fluid temperature dependence λ(T) = λ(0)/√(1 − t⁴). */
export const lambdaAt = (lambda0, t) => lambda0 / Math.sqrt(1 - t ** 4)

/** The field inside, B(x)/B0 = exp(−x/λ). */
export const fieldInside = (x, lambda) => Math.exp(-x / lambda)

/* ── Ginzburg-Landau ─────────────────────────────────────────────────── */

export const KAPPA_SPLIT = 1 / Math.SQRT2

/** κ = λ/ξ from the table. */
export const kappa = (m) => m.lambda / m.xi

export const glType = (k) => (k > KAPPA_SPLIT ? 'Type II' : 'Type I')

/** The order parameter at a boundary with the normal state, |ψ|/ψ∞ = tanh(x/√2 ξ). */
export const orderParameter = (x, xi) => Math.tanh(x / (Math.SQRT2 * xi))

/** Upper critical field Φ0/(2π ξ²) in tesla, ξ in metres. */
export const hc2 = (xi) => PHI0 / (2 * Math.PI * xi * xi)

/* ── Flux and vortices ───────────────────────────────────────────────── */

/** Vortices per square metre in a field B (tesla). */
export const vortexDensity = (B) => B / PHI0

/** Spacing of a triangular vortex lattice, metres. */
export const vortexSpacing = (B) => Math.sqrt((2 * PHI0) / (Math.sqrt(3) * B))

/** The field that puts one flux quantum through an area (m²). */
export const fieldPerQuantum = (area) => PHI0 / area

/**
 * Triangular lattice sites inside a square of side L (metres) for field B,
 * in units of L (0 to 1).
 */
export function vortexLattice(B, L) {
  const a = vortexSpacing(B) / L
  const pts = []
  const rowH = (a * Math.sqrt(3)) / 2
  for (let r = 0; r * rowH < 1; r += 1) {
    const y = rowH * (r + 0.5)
    if (y > 1) break
    for (let x = (r % 2 ? a : a / 2); x < 1; x += a) pts.push([x, y])
  }
  return pts
}

/* ── Josephson ───────────────────────────────────────────────────────── */

/** AC Josephson frequency in GHz for a voltage in µV. */
export const josephsonGhz = (uV) => uV * 1e-3 * KJ_GHZ_PER_MV

/** Shapiro step spacing hf/2e in µV for a drive at f GHz. */
export const shapiroSpacingUv = (fGhz) => (fGhz / KJ_GHZ_PER_MV) * 1e3

/** Josephson inductance Φ0/(2π Ic) in henries, Ic in amperes. */
export const josephsonInductance = (Ic) => PHI0 / (2 * Math.PI * Ic)

/** Josephson energy Φ0 Ic/2π over h, in GHz, Ic in amperes. */
export const ejGhz = (Ic) => (PHI0 * Ic) / (2 * Math.PI) / H / 1e9

/** Ambegaokar-Baratoff, read from scMath so the two lessons agree: Ic in nA. */
export const icAmbegaokar = (rnKOhm) => icFromRn(rnKOhm)

/** Ic Rn in mV for a gap in eV: πΔ/2e. */
export const icRnMv = (deltaEv) => ((Math.PI * deltaEv) / 2) * 1e3

/**
 * The RCSJ junction in units of Ic and ωc = 2e Ic Rn/ħ:
 *   βc φ'' + φ' + sin φ = i + iac sin(Ω τ).
 * Returns the mean voltage v = ⟨φ'⟩ in units of Ic Rn. `state` carries
 * [φ, φ'] between bias points so a sweep can show hysteresis.
 */
export function rcsjVoltage({ i, beta = 0, iac = 0, omega = 1, state = null, settle = 40, average = 60 }) {
  const period = (2 * Math.PI) / omega
  const steps = 96
  const dt = period / steps
  let phi = state ? state[0] : 0
  let vel = state ? state[1] : 0
  const drive = (t) => i + iac * Math.sin(omega * t)
  let t = 0
  const over = (p, tt) => drive(tt) - Math.sin(p)
  const run = (periods) => {
    for (let n = 0; n < periods * steps; n += 1) {
      if (beta === 0) {
        const k1 = over(phi, t)
        const k2 = over(phi + 0.5 * dt * k1, t + 0.5 * dt)
        const k3 = over(phi + 0.5 * dt * k2, t + 0.5 * dt)
        const k4 = over(phi + dt * k3, t + dt)
        phi += (dt / 6) * (k1 + 2 * k2 + 2 * k3 + k4)
        vel = k4
      } else {
        const acc = (p, v, tt) => (drive(tt) - v - Math.sin(p)) / beta
        const a1 = acc(phi, vel, t)
        const p2 = phi + 0.5 * dt * vel
        const v2 = vel + 0.5 * dt * a1
        const a2 = acc(p2, v2, t + 0.5 * dt)
        const p3 = phi + 0.5 * dt * v2
        const v3 = vel + 0.5 * dt * a2
        const a3 = acc(p3, v3, t + 0.5 * dt)
        const p4 = phi + dt * v3
        const v4 = vel + dt * a3
        const a4 = acc(p4, v4, t + dt)
        phi += (dt / 6) * (vel + 2 * v2 + 2 * v3 + v4)
        vel += (dt / 6) * (a1 + 2 * a2 + 2 * a3 + a4)
      }
      t += dt
    }
  }
  run(settle)
  const start = phi
  const t0 = t
  run(average)
  return { v: (phi - start) / (t - t0), state: [phi, vel] }
}

/** The overdamped junction's DC curve in closed form: v = √(i² − 1) above Ic. */
export const overdampedV = (i) => (Math.abs(i) > 1 ? Math.sign(i) * Math.sqrt(i * i - 1) : 0)

const CURVES = new Map()

/**
 * A DC sweep. Overdamped curves are single valued; an underdamped one is
 * swept up and then down, carrying the state, so it returns both branches.
 */
export function ivCurve({ beta = 0, iac = 0, omega = 1, iMax = 3, step = 0.05 }) {
  const key = [beta, iac, omega, iMax, step].join('|')
  if (CURVES.has(key)) return CURVES.get(key)
  const grid = []
  for (let k = 0; k * step <= iMax + 1e-9; k += 1) grid.push(Number((k * step).toFixed(6)))
  let state = null
  // With no drive and no capacitance the curve has a closed form; use it, so
  // the curve and the formula in the lesson agree to every digit.
  if (beta === 0 && iac === 0) {
    const out = { up: grid.map((i) => [i, overdampedV(i)]), down: null }
    CURVES.set(key, out)
    return out
  }
  const up = grid.map((i) => {
    const r = rcsjVoltage({ i, beta, iac, omega, state })
    state = r.state
    return [i, r.v]
  })
  let down = null
  if (beta > 0) {
    down = [...grid].reverse().map((i) => {
      const r = rcsjVoltage({ i, beta, iac, omega, state })
      state = r.state
      return [i, r.v]
    }).reverse()
  }
  const out = { up, down }
  CURVES.set(key, out)
  return out
}

/** The bias at which the voltage first leaves zero on a curve's branch. */
export function switchCurrent(branch, tol = 0.02) {
  const p = branch.find(([, v]) => v > tol)
  return p ? p[0] : null
}

/** On the falling branch: the lowest bias that still carries a voltage. */
export function retrapCurrent(branch, tol = 0.02) {
  const running = branch.filter(([, v]) => v > tol)
  return running.length ? running[0][0] : null
}

/** Bias range [first, last] where v sits within tol of step n·Ω. */
export function stepRange(branch, n, omega = 1, tol = 0.005) {
  const on = branch.filter(([, v]) => Math.abs(v - n * omega) < tol)
  return on.length ? [on[0][0], on[on.length - 1][0]] : null
}

/* ── Devices ─────────────────────────────────────────────────────────── */

/**
 * DC SQUID critical current over 2Ic0, small loop inductance, flux φ in
 * units of Φ0, asymmetry d = (I1 − I2)/(I1 + I2).
 */
export const squidIc = (phi, d = 0) => {
  const c = Math.cos(Math.PI * phi)
  const s = Math.sin(Math.PI * phi)
  return Math.sqrt(c * c + d * d * s * s)
}

/** The summed EJ of a SQUID-split junction at flux φ (units of Φ0), GHz. */
export const tunableEj = (ejSum, phi, d = 0) => ejSum * squidIc(phi, d)

/**
 * A flux-tunable transmon: f01 in GHz from the summed EJ, EC (GHz), flux and
 * asymmetry. Null below EJ/EC = 10, where transmonMath's closed form no
 * longer holds (the Cooper pair box regime).
 */
export function tunableF01(ejSum, ec, phi, d = 0) {
  const ej = tunableEj(ejSum, phi, d)
  return ej / ec < 10 ? null : f01(ej, ec)
}

/** Kinetic inductance per square at low temperature, ħ Rn/(π Δ), in henries. */
export const kineticInductance = (rSquare, deltaEv) => (HBAR * rSquare) / (Math.PI * deltaEv * E)

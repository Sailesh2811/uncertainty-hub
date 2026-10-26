/**
 * Quantum sensors in the field: NV magnetometers run with Ramsey and echo,
 * atomic clocks and their Allan deviation, and light-pulse atom gravimeters.
 *
 * The chapter "Sensors in the Field" and its lab FieldSensorLab read every
 * number from here. Units are SI unless a name says otherwise (Us = µs).
 *
 * Models and sources:
 *  - Pulsed NV sensitivity in the photon-shot-noise form of Taylor et al.,
 *    Nature Physics 4, 810 (2008) and Degen, Reinhard and Cappellaro, Rev.
 *    Mod. Phys. 89, 035002 (2017): η = e^{τ/T} / (γ C √τ), with an AC
 *    penalty of π/2 for a sine field under an echo. Decay is taken as a
 *    simple exponential e^{−τ/T}, which puts the best wait at τ = T/2. Time
 *    spent initialising and reading is left out (the best case).
 *  - NV constants and the coherence models come from the diamond chapter's
 *    nvMath.js, so the two chapters cannot disagree.
 *  - Clock stability: the projection-noise limit of a Ramsey clock, derived
 *    below and of the form given by Ludlow, Boyd, Ye, Peik and Schmidt, Rev.
 *    Mod. Phys. 87, 637 (2015).
 *  - Atom interferometer phase φ = k_eff g T²: Kasevich and Chu, PRL 67,
 *    181 (1991).
 */
import {
  GAMMA_MHZ_PER_MT, sensitivityTesla, t2StarUs, t2DecoupledUs, t1Us,
} from '../../components/chapters/figures/nvMath.js'
import { seededRng } from './densityMatrix.js'

// ── NV magnetometry ─────────────────────────────────────────────────────────

/** Electron gyromagnetic ratio in rad s⁻¹ T⁻¹: 2π × 28.02 GHz/T. */
export const GAMMA_RAD = 2 * Math.PI * GAMMA_MHZ_PER_MT * 1e9

/** A typical effective readout contrast for one NV read by photon counting. */
export const NV_SINGLE_CONTRAST = 0.03

/** The CW ODMR example of the diamond chapter: 1 MHz, 30 %, 10⁵ photons/s. */
export const CW_EXAMPLE = { linewidthMHz: 1, contrast: 0.3, photonRate: 1e5 }
export const cwSensitivity = (o = CW_EXAMPLE) => sensitivityTesla(o.linewidthMHz, o.contrast, o.photonRate)

/** T2* from the ¹³C fraction (percent), from nvMath. */
export const t2StarS = (c13Percent) => t2StarUs(c13Percent) * 1e-6

/** Hahn echo T2 at room temperature, from nvMath (one refocusing pulse). */
export const t2EchoS = (t2StarSeconds) => t2DecoupledUs(t2StarSeconds * 1e6, 1, t1Us(300)) * 1e-6

/**
 * Ramsey (DC) sensitivity, T/√Hz, for one sensor:
 *   η = e^{τ/T2*} / (γ C √τ)
 * One shot of length τ gathers phase γBτ; readout with effective contrast C
 * resolves a phase of 1/C; there are 1/τ shots per second; the signal decays
 * as e^{−τ/T2*}.
 */
export const ramseySensitivity = (C, tau, t2s) => Math.exp(tau / t2s) / (GAMMA_RAD * C * Math.sqrt(tau))

/**
 * Echo (AC) sensitivity, T/√Hz, for a sine field of period τ: an echo turns
 * the sine into a phase 2γBτ/π, a factor π/2 below a DC field of the same
 * size, but the decay is now e^{−τ/T2}.
 */
export const echoSensitivity = (C, tau, t2) => (Math.PI / 2) * Math.exp(tau / t2) / (GAMMA_RAD * C * Math.sqrt(tau))

/** The best wait time under exponential decay: d/dτ (τ/T − ½ ln τ) = 0. */
export const bestTau = (T) => T / 2

/** An ensemble of n independent sensors averages n readings at once: η/√n. */
export const ensembleSensitivity = (eta1, n) => eta1 / Math.sqrt(n)

/** Total NV sensitivity for the lab. sequence: 'ramsey' | 'echo'. */
export function nvSensitivity({ sequence = 'ramsey', C = NV_SINGLE_CONTRAST, tau, c13 = 1.1, n = 1 }) {
  const t2s = t2StarS(c13)
  const T = sequence === 'echo' ? t2EchoS(t2s) : t2s
  const eta1 = sequence === 'echo' ? echoSensitivity(C, tau, T) : ramseySensitivity(C, tau, T)
  return { eta: ensembleSensitivity(eta1, n), eta1, T }
}

/**
 * Typical sensitivity ranges, T/√Hz. Orders of magnitude only, not records.
 * SERF: Kominis, Kornack, Allred and Romalis, Nature 422, 596 (2003).
 */
export const SENSOR_RANGES = [
  { id: 'nv1', label: 'Single NV', lo: 1e-8, hi: 1e-6, temp: 'room temperature', resolution: 'nanometres' },
  { id: 'nvn', label: 'NV ensemble', lo: 1e-12, hi: 1e-9, temp: 'room temperature', resolution: 'micrometres to millimetres' },
  { id: 'squid', label: 'SQUID', lo: 1e-15, hi: 1e-14, temp: 'cryogenic, about 4 K', resolution: 'micrometres to millimetres' },
  { id: 'serf', label: 'SERF atomic vapour', lo: 1e-16, hi: 1e-15, temp: 'heated vapour cell, near zero field', resolution: 'millimetres to centimetres' },
]

// ── atomic clocks ───────────────────────────────────────────────────────────

/** The caesium 133 hyperfine frequency, which defines the SI second (exact). */
export const CS_HZ = 9192631770
/** The strontium 87 optical clock transition, about 429 THz (698 nm). */
export const SR_HZ = 429228004229873

/** Fractional frequency error of an offset, Δν / ν. */
export const fractional = (offsetHz, nu = CS_HZ) => offsetHz / nu

/** Time gained or lost per day by a clock with fractional offset y, seconds. */
export const driftPerDay = (y) => y * 86400

/** Ramsey fringe: P = ½(1 + C cos 2πδT) for detuning δ (Hz) and free time T. */
export const ramseyFringe = (delta, T, C = 1) => 0.5 * (1 + C * Math.cos(2 * Math.PI * delta * T))

/** Half width of the central Ramsey fringe, Hz: Δν = 1/(2T). */
export const fringeWidth = (T) => 1 / (2 * T)

/**
 * The detuning a clock reports after one cycle when the fringe is read at its
 * half point: the steepest slope, dP/dδ = πCT, turns a probability error
 * into a frequency error. The lock steers the oscillator by the negative.
 */
export const errorSignal = (delta, T, C = 1) => ramseyFringe(delta + 1 / (4 * T), T, C) - ramseyFringe(-delta + 1 / (4 * T), T, C)

/**
 * Projection-noise-limited fractional stability of a Ramsey clock:
 *   σ_y(τ) = 1 / (2π ν C T_R √N) · √(T_c / τ)
 * Derivation: at the half fringe the slope is πCT_R per hertz and the
 * projection noise of N atoms at P = ½ is 1/(2√N), so one cycle measures
 * frequency to 1/(2πCT_R√N); τ/T_c cycles average that down. This is the
 * (Δν/ν)/(C√(Nτ/T_c)) form of Ludlow et al. (2015), with Δν = 1/(2πT_R) for
 * this lineshape.
 */
export const clockStability = ({ nu, N, TR, Tc, C = 1, tau = 1 }) =>
  1 / (2 * Math.PI * nu * C * TR * Math.sqrt(N)) * Math.sqrt(Tc / tau)

/** The two reference clocks of the chapter, at the projection-noise limit. */
export const CS_FOUNTAIN = { nu: CS_HZ, N: 1e6, TR: 0.5, Tc: 1.5, C: 1 }
export const SR_LATTICE = { nu: SR_HZ, N: 1000, TR: 0.5, Tc: 1, C: 1 }

// ── Allan deviation ─────────────────────────────────────────────────────────

/** A standard normal deviate (Box-Muller) from a uniform rng. */
export function gauss(rng) {
  let u = 0
  while (u === 0) u = rng()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng())
}

/**
 * Allan deviation of a fractional-frequency record y (one value per τ0) at
 * τ = m τ0: σ_y²(τ) = ½ ⟨(ȳ_{k+1} − ȳ_k)²⟩, the mean squared difference of
 * adjacent averages of m samples. Every overlapping pair is used, which is
 * the same estimator with better statistics.
 */
export function allanDeviation(y, m) {
  const N = y.length
  if (2 * m > N) return NaN
  const c = new Float64Array(N + 1)
  for (let i = 0; i < N; i += 1) c[i + 1] = c[i] + y[i]
  let s = 0
  let n = 0
  for (let k = 0; k + 2 * m <= N; k += 1) {
    const a = (c[k + m] - c[k]) / m
    const b = (c[k + 2 * m] - c[k + m]) / m
    s += (b - a) ** 2
    n += 1
  }
  return Math.sqrt(s / (2 * n))
}

/** The Allan curve at m = 1, 2, 4, … up to a quarter of the record. */
export function allanCurve(y, tau0 = 1) {
  const out = []
  for (let m = 1; m * 4 <= y.length; m *= 2) out.push({ tau: m * tau0, sigma: allanDeviation(y, m) })
  return out
}

/** Least-squares slope of log σ against log τ over the points given. */
export function logSlope(points) {
  const xs = points.map((p) => Math.log10(p.tau))
  const ys = points.map((p) => Math.log10(p.sigma))
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length
  const my = ys.reduce((a, b) => a + b, 0) / ys.length
  let num = 0
  let den = 0
  for (let i = 0; i < xs.length; i += 1) {
    num += (xs[i] - mx) * (ys[i] - my)
    den += (xs[i] - mx) ** 2
  }
  return num / den
}

/**
 * A simulated fractional-frequency record, one value per cycle:
 *  - white: independent values of size `white` (σ_y(τ0) = white, slope −½);
 *  - flicker: a sum of eight slow random processes with time constants 1, 4,
 *    16, … cycles, which keeps σ_y close to `flicker` across that span (flat);
 *  - walk: a random walk whose step is `walk` per cycle (slope +½).
 */
export function frequencyRecord({ length = 4096, white = 0, flicker = 0, walk = 0, seed = 1 }) {
  const rng = seededRng(seed)
  const J = 8
  const state = new Float64Array(J)
  const decay = Array.from({ length: J }, (_, j) => Math.exp(-1 / 4 ** j))
  const y = new Float64Array(length)
  let w = 0
  for (let i = 0; i < length; i += 1) {
    let f = 0
    for (let j = 0; j < J; j += 1) {
      state[j] = decay[j] * state[j] + Math.sqrt(1 - decay[j] ** 2) * gauss(rng)
      f += state[j]
    }
    w += walk * gauss(rng)
    y[i] = white * gauss(rng) + flicker * f + w
  }
  return y
}

/** The record a clock produces: projection noise each cycle plus an LO floor. */
export function clockRecord({ nu, N, TR, Tc, C = 1, floor = 0, length = 4096, seed = 1 }) {
  const white = clockStability({ nu, N, TR, Tc, C, tau: Tc })
  return { y: frequencyRecord({ length, white, flicker: floor, seed }), white, tau0: Tc }
}

// ── atom interferometry ─────────────────────────────────────────────────────

/** Rubidium D2 wavelength, m. */
export const RB_LAMBDA = 780e-9
/** Two-photon effective wavevector for counter-propagating beams: 2 × 2π/λ = 4π/λ. */
export const kEff = (lambda = RB_LAMBDA) => (4 * Math.PI) / lambda
/** Standard gravity, m/s². */
export const G0 = 9.80665
/** Free-air gradient: g falls by about 3.086 × 10⁻⁶ s⁻² per metre of height. */
export const FREE_AIR_GRADIENT = 3.086e-6
/** 1 µGal = 10⁻⁸ m/s². */
export const MICROGAL = 1e-8

/** Interferometer phase φ = k_eff g T², rad. */
export const interferometerPhase = (g, T, k = kEff()) => k * g * T * T

/** Phase per unit acceleration, rad per m/s²: k_eff T². */
export const phasePerAccel = (T, k = kEff()) => k * T * T

/** Shot-noise-limited acceleration resolution per shot, m/s²: 1/(C √N k_eff T²). */
export const deltaGPerShot = ({ C, N, T, k = kEff() }) => 1 / (C * Math.sqrt(N) * k * T * T)

/** After averaging for `seconds` at one shot per `cycle` seconds. */
export const deltaGAfter = ({ C, N, T, cycle, seconds, k = kEff() }) =>
  deltaGPerShot({ C, N, T, k }) / Math.sqrt(Math.max(1, Math.floor(seconds / cycle)))

/** Height change that shifts g by dg, m. */
export const heightForDeltaG = (dg) => dg / FREE_AIR_GRADIENT

/** The chapter's reference gravimeter. */
export const GRAVIMETER = { C: 0.5, N: 1e6, T: 0.1, cycle: 1 }

// ── formatting ──────────────────────────────────────────────────────────────

/** Scientific notation with a real minus and superscript exponent. */
export function sci(x, digits = 2) {
  if (!Number.isFinite(x)) return '·'
  if (x === 0) return '0'
  let e = Math.floor(Math.log10(Math.abs(x)))
  let m = x / 10 ** e
  if (Math.abs(Number(m.toFixed(digits))) >= 10) {
    e += 1
    m /= 10
  }
  const sup = String(e).replace('-', '−').split('').map((ch) => ({ '−': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' }[ch])).join('')
  return `${m.toFixed(digits)} × 10${sup}`
}

/** Field sensitivity in the unit that reads best. */
export function fmtSens(t) {
  const a = Math.abs(t)
  if (a >= 1e-6) return `${(t * 1e6).toPrecision(3)} µT/√Hz`
  if (a >= 1e-9) return `${(t * 1e9).toPrecision(3)} nT/√Hz`
  if (a >= 1e-12) return `${(t * 1e12).toPrecision(3)} pT/√Hz`
  return `${(t * 1e15).toPrecision(3)} fT/√Hz`
}

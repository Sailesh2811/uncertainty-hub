/**
 * Classical Sensing and Noise: the teaching module behind the first lesson of
 * QTM 08, Introduction to Quantum Sensing.
 *
 * A photodiode turns optical power into current, and four kinds of noise
 * limit what that current can tell you: shot noise from the arrival of
 * discrete photons, Johnson noise from the load resistor, random telegraph
 * noise from a single two-state defect, and 1/f noise from many of them.
 * The module also holds the noise equivalent power and the lock-in
 * arithmetic for beating 1/f by modulation.
 *
 * Johnson noise, the Boltzmann and Planck constants and number formatting
 * come from lib/toolkit/statisticsNoise.js (the Statistics and Noise lesson
 * of QTM 01), so the two lessons cannot disagree. Every number the chapter,
 * the lab and the quiz quote comes from here, and
 * ClassicalSensingChapter.test.jsx / PhotodetectorNoiseLab.test.jsx pin them.
 *
 * Units: SI throughout (W, A, Ω, K, Hz, s) unless a name says otherwise.
 */
import { seededRng } from '../quantum/densityMatrix.js'
import { H, KB, fmt, johnsonPsd } from '../toolkit/statisticsNoise.js'

export { seededRng, H, KB, fmt }

// ── constants (exact in the SI since 2019) ──────────────────────────────────

/** Elementary charge, C. */
export const E = 1.602176634e-19
/** Speed of light, m/s. */
export const C = 299792458

// ── sensors and bandwidth ───────────────────────────────────────────────────

/**
 * The noise bandwidth of a measurement that averages for a time τ (a
 * boxcar average): Δf = 1/(2τ).
 */
export const bandwidthOf = (tauS) => 1 / (2 * tauS)

/** Signal to noise ratio as a power ratio, from two rms amplitudes. */
export const snrPower = (signal, noise) => (signal / noise) ** 2

/** A power ratio in decibels. */
export const dB = (powerRatio) => 10 * Math.log10(powerRatio)

// ── photodetection ──────────────────────────────────────────────────────────

/** Photon energy hν = hc/λ, in joules, for a wavelength in nanometres. */
export const photonEnergy = (lambdaNm) => (H * C) / (lambdaNm * 1e-9)

/** Photon energy in electronvolts. */
export const photonEnergyEv = (lambdaNm) => photonEnergy(lambdaNm) / E

/** Photons per second in a beam of power P watts. */
export const photonRate = (powerW, lambdaNm) => powerW / photonEnergy(lambdaNm)

/**
 * Responsivity R = ηe/hν in A/W: the current per watt of light, for a
 * quantum efficiency η (the fraction of photons that free an electron that
 * reaches the circuit).
 */
export const responsivity = (eta, lambdaNm) => (eta * E) / photonEnergy(lambdaNm)

/** Photocurrent I = RP, in amperes. */
export const photocurrent = (powerW, eta, lambdaNm) => responsivity(eta, lambdaNm) * powerW

// ── the noise currents ──────────────────────────────────────────────────────

/** Shot noise of a current I in a bandwidth Δf: √(2eIΔf), rms amperes. */
export const shotNoise = (currentA, bandwidthHz) => Math.sqrt(2 * E * currentA * bandwidthHz)

/**
 * Johnson noise of a load R at temperature T, as a current into the load:
 * √(4kTΔf/R). The voltage form √(4kTRΔf) is the Statistics and Noise
 * lesson's; dividing by R gives this one.
 */
export const johnsonCurrent = (tK, ohms, bandwidthHz) => Math.sqrt((johnsonPsd(tK, ohms) * bandwidthHz) / (ohms * ohms))

/** Independent noises add in quadrature. */
export const quadrature = (...xs) => Math.sqrt(xs.reduce((s, x) => s + x * x, 0))

/**
 * The photocurrent at which shot noise equals Johnson noise:
 * 2eI = 4kT/R, so I = 2kT/(eR).
 */
export const crossoverCurrent = (tK, ohms) => (2 * KB * tK) / (E * ohms)

/**
 * The full noise budget of a photodiode on a load resistor. Dark current
 * adds its own shot noise. Returns each term and the total, in rms amperes,
 * the power SNR, and which term is largest.
 */
export function noiseBudget({ powerW, eta, lambdaNm, ohms, tK, bandwidthHz, darkA = 0 }) {
  const signal = photocurrent(powerW, eta, lambdaNm)
  const shot = shotNoise(signal + darkA, bandwidthHz)
  const johnson = johnsonCurrent(tK, ohms, bandwidthHz)
  const total = quadrature(shot, johnson)
  const snr = signal > 0 ? snrPower(signal, total) : 0
  return {
    signal,
    shot,
    johnson,
    total,
    snr,
    snrDb: snr > 0 ? dB(snr) : -Infinity,
    dominant: shot >= johnson ? 'shot' : 'johnson',
    crossover: crossoverCurrent(tK, ohms),
  }
}

/**
 * The shot-noise-limited SNR: I²/(2eIΔf) = I/(2eΔf), which equals ηṄ/(2Δf),
 * the number of photoelectrons collected in a time 1/(2Δf).
 */
export const shotLimitedSnr = (currentA, bandwidthHz) => currentA / (2 * E * bandwidthHz)

/**
 * Seeded photon counts: `windows` counting windows, each a Poisson draw of
 * mean `mean`, by Knuth's product method for small means and a rounded
 * normal approximation above 500.
 */
export function photonCounts(mean, windows, seed) {
  const rng = seededRng(seed)
  const out = new Array(windows)
  for (let w = 0; w < windows; w += 1) {
    if (mean > 500) {
      const u1 = Math.max(rng(), 1e-12)
      const u2 = rng()
      const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2)
      out[w] = Math.max(0, Math.round(mean + Math.sqrt(mean) * z))
    } else {
      const lim = Math.exp(-mean)
      let k = 0
      let p = rng()
      while (p > lim) {
        k += 1
        p *= rng()
      }
      out[w] = k
    }
  }
  return out
}

/** Mean and standard deviation of a list. */
export function meanSd(xs) {
  const m = xs.reduce((s, x) => s + x, 0) / xs.length
  const v = xs.reduce((s, x) => s + (x - m) ** 2, 0) / xs.length
  return { mean: m, sd: Math.sqrt(v) }
}

// ── noise equivalent power ──────────────────────────────────────────────────

/**
 * Noise equivalent power: the optical power whose photocurrent equals the
 * noise current in a 1 Hz bandwidth, i_n/√Δf divided by R, in W/√Hz.
 */
export const nep = (noiseDensityAPerRootHz, respAPerW) => noiseDensityAPerRootHz / respAPerW

/** Specific detectivity D* = √A / NEP, in cm √Hz / W (Jones), area in cm². */
export const detectivity = (areaCm2, nepWPerRootHz) => Math.sqrt(areaCm2) / nepWPerRootHz

/** Johnson-limited NEP of a detector on a load R: √(4kT/R) / R. */
export const johnsonNep = (tK, ohms, respAPerW) => nep(johnsonCurrent(tK, ohms, 1), respAPerW)

// ── random telegraph noise ──────────────────────────────────────────────────

/**
 * One-sided spectrum of a telegraph signal that switches between 0 and Δ,
 * up at rate γu and down at rate γd. With γ = γu + γd and p = γu/γ the
 * fraction of time spent up, S(f) = 4Δ² p(1 − p) γ / (γ² + (2πf)²): a
 * Lorentzian, flat below fc = γ/2π and falling as 1/f² above it.
 */
export function telegraphPsd(f, { up, down, delta = 1 }) {
  const g = up + down
  const p = up / g
  return (4 * delta * delta * p * (1 - p) * g) / (g * g + (2 * Math.PI * f) ** 2)
}

/** The corner frequency γ/2π of a telegraph spectrum, in Hz. */
export const telegraphCorner = ({ up, down }) => (up + down) / (2 * Math.PI)

/** Fraction of time a telegraph signal spends in its upper state, γu/(γu + γd). */
export const fractionUp = ({ up, down }) => up / (up + down)

/** Mean time spent in each state: 1/γd up, 1/γu down. */
export const dwellTimes = ({ up, down }) => ({ up: 1 / down, down: 1 / up })

/**
 * A seeded telegraph trace of n samples dt apart, starting down. In each
 * step the state flips with probability rate × dt, which is accurate while
 * rate × dt is small.
 */
export function telegraphTrace({ up, down, delta = 1 }, n, dt, seed) {
  const rng = seededRng(seed)
  const out = new Array(n)
  let s = 0
  for (let i = 0; i < n; i += 1) {
    const rate = s ? down : up
    if (rng() < rate * dt) s = 1 - s
    out[i] = s * delta
  }
  return out
}

/** Number of switches in a trace. */
export const switchesIn = (trace) => trace.reduce((k, x, i) => (i && x !== trace[i - 1] ? k + 1 : k), 0)

// ── 1/f noise from many traps (McWhorter) ───────────────────────────────────

/**
 * N symmetric traps (γu = γd = γ/2) with rates spaced evenly in log γ from
 * gLo to gHi, all of the same amplitude.
 */
export function trapRates(n, gLo, gHi) {
  if (n === 1) return [Math.sqrt(gLo * gHi)]
  const a = Math.log10(gLo)
  const b = Math.log10(gHi)
  return Array.from({ length: n }, (_, i) => 10 ** (a + ((b - a) * i) / (n - 1)))
}

/** The summed spectrum of those traps at frequency f. */
export const trapSumPsd = (f, rates, delta = 1) =>
  rates.reduce((s, g) => s + telegraphPsd(f, { up: g / 2, down: g / 2, delta }), 0)

/** Least-squares slope of log y against log x. */
export function logSlope(xs, ys) {
  const lx = xs.map(Math.log10)
  const ly = ys.map(Math.log10)
  const mx = lx.reduce((s, x) => s + x, 0) / lx.length
  const my = ly.reduce((s, x) => s + x, 0) / ly.length
  let num = 0
  let den = 0
  for (let i = 0; i < lx.length; i += 1) {
    num += (lx[i] - mx) * (ly[i] - my)
    den += (lx[i] - mx) ** 2
  }
  return num / den
}

/** Frequencies spaced evenly in log f, n points from fLo to fHi. */
export const logGrid = (fLo, fHi, n) =>
  Array.from({ length: n }, (_, i) => 10 ** (Math.log10(fLo) + ((Math.log10(fHi) - Math.log10(fLo)) * i) / (n - 1)))

/** The fitting band for a set of traps: ten times gLo/2π up to a tenth of gHi/2π. */
export const trapBand = (gLo, gHi) => [(gLo / (2 * Math.PI)) * 10, gHi / (2 * Math.PI) / 10]

/**
 * How far the summed trap spectrum is from a pure 1/f line across the band:
 * the largest value of f·S(f) divided by the smallest. A pure 1/f spectrum
 * has f·S constant, so 1. A single trap's Lorentzian gives a large ratio
 * even though a straight line through it can have slope −1, because the
 * curve bends from flat to 1/f². More traps spread in log rate bring the
 * ratio down towards 1.
 */
export function trapRipple(rates, gLo, gHi) {
  const [fLo, fHi] = trapBand(gLo, gHi)
  const fs = logGrid(fLo, fHi, 81).map((f) => f * trapSumPsd(f, rates))
  return Math.max(...fs) / Math.min(...fs)
}

/** The least-squares slope of the summed spectrum over the same band. */
export function trapSumSlope(rates, gLo, gHi) {
  const [fLo, fHi] = trapBand(gLo, gHi)
  const f = logGrid(fLo, fHi, 41)
  return logSlope(f, f.map((x) => trapSumPsd(x, rates)))
}

// ── 1/f plus white, and the lock-in ─────────────────────────────────────────

/**
 * A noise floor that is white at density Sw with a 1/f part that equals it at
 * the corner fc: S(f) = Sw (1 + fc/f).
 */
export const flickerPlusWhite = (f, sw, fc) => sw * (1 + fc / f)

/**
 * How much smaller the rms noise is when the signal is moved from frequency
 * f1 to f2 by modulation, measured in the same bandwidth:
 * √(S(f1)/S(f2)).
 */
export const lockinGain = (f1, f2, fc) => Math.sqrt(flickerPlusWhite(f1, 1, fc) / flickerPlusWhite(f2, 1, fc))

/**
 * A lock-in's equivalent noise bandwidth for a single-pole (6 dB per
 * octave) output filter of time constant τ: 1/(4τ).
 */
export const lockinBandwidth = (tauS) => 1 / (4 * tauS)

// ── formatting ──────────────────────────────────────────────────────────────

const PREFIX = [
  [1e-15, 'f'], [1e-12, 'p'], [1e-9, 'n'], [1e-6, 'µ'], [1e-3, 'm'], [1, ''], [1e3, 'k'], [1e6, 'M'], [1e9, 'G'],
]

/** A value with an SI prefix and unit, to `digits` significant figures: "51.7 µA". */
export function si(v, unit, digits = 3) {
  if (v === 0) return `0 ${unit}`
  const a = Math.abs(v)
  let pick = PREFIX[0]
  for (const p of PREFIX) if (a >= p[0] * 0.9995) pick = p
  const m = Number((v / pick[0]).toPrecision(digits))
  return `${m.toLocaleString('en-US', { maximumFractionDigits: 6 })} ${pick[1]}${unit}`
}

/**
 * Transmitters and Modulation: the teaching module behind lesson 2 of the
 * Optical Communication elective.
 *
 * Every number the chapter, its figures, the lab and the quiz quote comes from
 * here, and TransmittersChapter.test.jsx / TransmitterLab.test.jsx pin them.
 *
 * Contents:
 *  - LEDs: output power against current, spectral width, modulation bandwidth.
 *  - The semiconductor laser: rate equations for the carrier density N and
 *    photon density S, stepped with RK4; threshold, the LI curve, turn-on
 *    delay and relaxation oscillations against the small-signal formulas.
 *  - Linewidth from the modified Schawlow-Townes form with the Henry factor,
 *    and the coherence length.
 *  - Direct modulation and its transient chirp; the Mach-Zehnder modulator.
 *  - Constellations (OOK, BPSK, QPSK, 16-QAM, 64-QAM), Gray labels, seeded
 *    AWGN symbol error rates against the closed forms, and the Shannon limit.
 *
 * SI units throughout unless a name says otherwise (mA, mW, ns, GHz, dB).
 * The laser parameters are a typical textbook set, not one device.
 */
import { seededRng } from '../quantum/densityMatrix.js'

// ── constants ──────────────────────────────────────────────────────────────

export const Q_E = 1.602176634e-19
export const H = 6.62607015e-34
export const C = 299792458
export const KB = 1.380649e-23

/** Photon energy in joules at wavelength λ (m). */
export const photonEnergy = (lambda) => (H * C) / lambda

/** hν/q in volts: the energy of one photon in electronvolts. */
export const photonEV = (lambda) => photonEnergy(lambda) / Q_E

/** Power in dBm from milliwatts, and back. */
export const dBm = (mW) => 10 * Math.log10(mW)
export const mWfromDBm = (d) => 10 ** (d / 10)

/** A power ratio in dB. */
export const dB = (ratio) => 10 * Math.log10(ratio)

// ── LEDs ───────────────────────────────────────────────────────────────────

export const LED_DEFAULT = { lambda: 850e-9, etaExt: 0.02, tau: 2e-9 }

/** LED optical power (W) for a drive current (A): η_ext (hν/q) I. */
export const ledPower = (I, led = LED_DEFAULT) => led.etaExt * photonEV(led.lambda) * I

/** The LED's spectral width, FWHM in metres: about 1.8 kT in energy, λ²ΔE/(hc). */
export function ledWidth(T = 300, lambda = LED_DEFAULT.lambda) {
  const dE = 1.8 * KB * T
  return (lambda * lambda * dE) / (H * C)
}

/** The LED's 3 dB modulation bandwidth: √3/(2πτ) for the optical power. */
export const ledBandwidth = (tau = LED_DEFAULT.tau) => Math.sqrt(3) / (2 * Math.PI * tau)

// ── the laser: parameters and steady state ─────────────────────────────────

/**
 * A typical edge-emitting laser near 1550 nm. G(N) = A (N − N0) is the
 * stimulated rate per photon density; Γ is the confinement factor; η0 the
 * fraction of cavity loss that leaves through the output facet.
 */
export const LASER = {
  lambda: 1550e-9,
  V: 1e-16, // active volume, m³ (250 µm × 2 µm × 0.2 µm)
  tauN: 2e-9, // carrier lifetime
  tauP: 2e-12, // photon lifetime
  gamma: 0.3, // confinement factor Γ
  A: 2.125e-12, // differential gain vg·a, m³/s
  N0: 1e24, // transparency density, m⁻³
  beta: 1e-4, // spontaneous coupling into the lasing mode
  eta0: 0.3, // output-coupling fraction
  alphaH: 5, // Henry linewidth enhancement factor
  nsp: 2, // population inversion factor
}

/** Threshold carrier density: Γ A (Nth − N0) τp = 1. */
export const thresholdDensity = (L = LASER) => L.N0 + 1 / (L.gamma * L.A * L.tauP)

/** Threshold current: q V Nth / τn. */
export const thresholdCurrent = (L = LASER) => (Q_E * L.V * thresholdDensity(L)) / L.tauN

/** Slope efficiency in W/A: η0 hν/q. */
export const slopeEfficiency = (L = LASER) => L.eta0 * photonEV(L.lambda)

/** Steady-state photon density above threshold (spontaneous emission neglected). */
export function steadyPhotons(I, L = LASER) {
  const Ith = thresholdCurrent(L)
  return I <= Ith ? 0 : (L.gamma * L.tauP * (I - Ith)) / (Q_E * L.V)
}

/** Output power (W) from a photon density: η0 hν (S V/Γ)/τp. */
export const powerFromPhotons = (S, L = LASER) => (L.eta0 * photonEnergy(L.lambda) * S * L.V) / (L.gamma * L.tauP)

/** The ideal LI curve: η0 (hν/q)(I − Ith) above threshold, zero below. */
export function liPower(I, L = LASER) {
  const Ith = thresholdCurrent(L)
  return I <= Ith ? 0 : slopeEfficiency(L) * (I - Ith)
}

// ── the laser: rate equations ──────────────────────────────────────────────

/** dN/dt and dS/dt for drive current I. */
export function rates(N, S, I, L = LASER) {
  const G = L.A * (N - L.N0)
  const dN = I / (Q_E * L.V) - N / L.tauN - G * S
  const dS = L.gamma * G * S - S / L.tauP + (L.gamma * L.beta * N) / L.tauN
  return [dN, dS]
}

/**
 * RK4 integration of the rate equations from (N, S) under a drive current
 * that may change in time: `current(t)` in amperes. Returns samples every
 * `every` steps as { t, N, S, P }.
 */
export function simulate({ current, N = 0, S = 0, tEnd = 3e-9, dt = 0.1e-12, every = 20, L = LASER }) {
  const out = [{ t: 0, N, S, P: powerFromPhotons(S, L) }]
  const steps = Math.round(tEnd / dt)
  let n = N
  let s = S
  for (let i = 0; i < steps; i += 1) {
    const t = i * dt
    const I1 = current(t)
    const I2 = current(t + dt / 2)
    const I4 = current(t + dt)
    const [a1, b1] = rates(n, s, I1, L)
    const [a2, b2] = rates(n + (dt / 2) * a1, s + (dt / 2) * b1, I2, L)
    const [a3, b3] = rates(n + (dt / 2) * a2, s + (dt / 2) * b2, I2, L)
    const [a4, b4] = rates(n + dt * a3, s + dt * b3, I4, L)
    n += (dt / 6) * (a1 + 2 * a2 + 2 * a3 + a4)
    s += (dt / 6) * (b1 + 2 * b2 + 2 * b3 + b4)
    if (s < 0) s = 0
    if ((i + 1) % every === 0 || i === steps - 1) out.push({ t: (i + 1) * dt, N: n, S: s, P: powerFromPhotons(s, L) })
  }
  return out
}

/** Steady state below threshold, with S from spontaneous emission only: N = I τn/(qV). */
export const belowThresholdDensity = (I, L = LASER) => (I * L.tauN) / (Q_E * L.V)

const stepCache = new Map()

/**
 * A current step from a bias Ib (A) to I (A) at t = 0, starting from the
 * steady state at Ib. Cached, because the lab and the figures ask often.
 */
export function stepResponse(Ib, I, L = LASER, tEnd = 3e-9) {
  const key = `${Ib}|${I}|${tEnd}|${L === LASER ? 'd' : JSON.stringify(L)}`
  if (stepCache.has(key)) return stepCache.get(key)
  // Start from the bias steady state: the analytic one, then settled by the
  // equations themselves so spontaneous emission is included.
  const above = Ib > thresholdCurrent(L)
  const Nb = above ? thresholdDensity(L) : belowThresholdDensity(Ib, L)
  const Sb = above ? steadyPhotons(Ib, L) : 0
  const settle = simulate({ current: () => Ib, N: Nb, S: Sb, tEnd: 20e-9, dt: 0.2e-12, every: 1e9, L })
  const last = settle[settle.length - 1]
  const run = simulate({ current: () => I, N: last.N, S: last.S, tEnd, L })
  stepCache.set(key, run)
  return run
}

/** Turn-on delay from the rate-equation estimate: τn ln((I − Ib)/(I − Ith)). */
export function turnOnDelay(Ib, I, L = LASER) {
  const Ith = thresholdCurrent(L)
  if (Ib >= Ith) return 0
  return L.tauN * Math.log((I - Ib) / (I - Ith))
}

/** The time the simulated output first reaches half its final steady power. */
export function measuredDelay(run, I, L = LASER) {
  const target = 0.5 * liPower(I, L)
  for (const p of run) if (p.P >= target) return p.t
  return null
}

/** Small-signal relaxation oscillation: ωR² = A S0/τp; damping rate γ = 1/τn + A S0. */
export function relaxation(I, L = LASER) {
  const S0 = steadyPhotons(I, L)
  const w2 = (L.A * S0) / L.tauP
  const gamma = 1 / L.tauN + L.A * S0
  const wd = Math.sqrt(Math.max(0, w2 - (gamma / 2) ** 2))
  return { fR: Math.sqrt(w2) / (2 * Math.PI), fDamped: wd / (2 * Math.PI), gamma, decay: gamma / 2 }
}

/** Ringing frequency from the simulated output: the mean spacing of its first maxima. */
export function measuredRinging(run, count = 3) {
  const peaks = []
  for (let i = 1; i < run.length - 1 && peaks.length < count + 1; i += 1) {
    if (run[i].P > run[i - 1].P && run[i].P >= run[i + 1].P) peaks.push(run[i].t)
  }
  if (peaks.length < 2) return null
  const spacing = (peaks[peaks.length - 1] - peaks[0]) / (peaks.length - 1)
  return { peaks, f: 1 / spacing }
}

// ── linewidth and coherence ────────────────────────────────────────────────

/**
 * The modified Schawlow-Townes linewidth (Hz) at output power P (W):
 * Δν = nsp (1 + α²) / (4π τp Nph), with Nph = P τp / (η0 hν) photons in the
 * cavity. So Δν falls as 1/P, and the Henry factor α multiplies it by 1 + α².
 */
export function linewidth(P, L = LASER) {
  const Nph = (P * L.tauP) / (L.eta0 * photonEnergy(L.lambda))
  return (L.nsp * (1 + L.alphaH ** 2)) / (4 * Math.PI * L.tauP * Nph)
}

/** Coherence time of a Lorentzian line, 1/(πΔν), and coherence length c τc. */
export const coherenceTime = (dnu) => 1 / (Math.PI * dnu)
export const coherenceLength = (dnu) => C * coherenceTime(dnu)

// ── direct modulation and chirp ────────────────────────────────────────────

/** Transient chirp (Hz) of a directly modulated laser: (α/4π) (1/P) dP/dt. */
export const transientChirp = (P, dPdt, alpha = LASER.alphaH) => (alpha / (4 * Math.PI)) * (dPdt / P)

// ── the Mach-Zehnder modulator ─────────────────────────────────────────────

/**
 * Power transfer of a Mach-Zehnder modulator at drive voltage V:
 * ½ (1 + v cos(πV/Vπ)). With visibility v = 1 this is cos²(πV/(2Vπ)).
 */
export const mzmTransfer = (V, Vpi = 4, v = 1) => 0.5 * (1 + v * Math.cos((Math.PI * V) / Vpi))

/** The optical field transfer for v = 1: cos(πV/(2Vπ)), negative past Vπ. */
export const mzmField = (V, Vpi = 4) => Math.cos((Math.PI * V) / (2 * Vpi))

/** On-off modulation around a bias: the two levels and the extinction ratio. */
export function mzmLevels(bias, swing, Vpi = 4, v = 1) {
  const one = mzmTransfer(bias - swing / 2, Vpi, v)
  const zero = mzmTransfer(bias + swing / 2, Vpi, v)
  const hi = Math.max(one, zero)
  const lo = Math.min(one, zero)
  return { hi, lo, er: lo > 0 ? hi / lo : Infinity, erDb: lo > 0 ? dB(hi / lo) : Infinity }
}

/** The best extinction ratio a modulator of visibility v can reach: (1 + v)/(1 − v). */
export const maxExtinction = (v) => (v >= 1 ? Infinity : (1 + v) / (1 - v))

/** Visibility from the power split between the arms (as in an interferometer). */
export const visibilityFromSplit = (fraction) => 2 * Math.sqrt(fraction * (1 - fraction))

// ── constellations ─────────────────────────────────────────────────────────

const gray = (n) => n ^ (n >> 1)
const bitsOf = (n, k) => n.toString(2).padStart(k, '0')

/** A square M-QAM grid of levels ±1, ±3, ... with Gray labels on each axis. */
function squareQam(M) {
  const side = Math.round(Math.sqrt(M))
  const k = Math.log2(side)
  const pts = []
  for (let i = 0; i < side; i += 1) {
    for (let q = 0; q < side; q += 1) {
      pts.push({ I: 2 * i - (side - 1), Q: 2 * q - (side - 1), bits: bitsOf(gray(i), k) + bitsOf(gray(q), k) })
    }
  }
  return pts
}

function normalise(pts) {
  const Es = pts.reduce((s, p) => s + p.I * p.I + p.Q * p.Q, 0) / pts.length
  const f = 1 / Math.sqrt(Es)
  return { Es, points: pts.map((p) => ({ ...p, I: p.I * f, Q: p.Q * f })) }
}

/** The formats, each with its raw points and average energy before normalising. */
export const FORMATS = {
  ook: { name: 'OOK', M: 2, raw: [{ I: 0, Q: 0, bits: '0' }, { I: 1, Q: 0, bits: '1' }] },
  bpsk: { name: 'BPSK', M: 2, raw: [{ I: -1, Q: 0, bits: '0' }, { I: 1, Q: 0, bits: '1' }] },
  qpsk: { name: 'QPSK', M: 4, raw: squareQam(4) },
  qam16: { name: '16-QAM', M: 16, raw: squareQam(16) },
  qam64: { name: '64-QAM', M: 64, raw: squareQam(64) },
}

/** A format normalised to average symbol energy 1, with its bits per symbol and minimum distance. */
export function constellation(key) {
  const f = FORMATS[key]
  const { Es, points } = normalise(f.raw)
  let dmin = Infinity
  for (let i = 0; i < points.length; i += 1) {
    for (let j = i + 1; j < points.length; j += 1) {
      dmin = Math.min(dmin, Math.hypot(points[i].I - points[j].I, points[i].Q - points[j].Q))
    }
  }
  return { key, name: f.name, M: f.M, bits: Math.log2(f.M), rawEs: Es, points, dmin }
}

/** True when every pair of nearest neighbours differs in exactly one bit. */
export function isGray(key) {
  const c = constellation(key)
  const eps = 1e-9
  for (let i = 0; i < c.points.length; i += 1) {
    for (let j = i + 1; j < c.points.length; j += 1) {
      const d = Math.hypot(c.points[i].I - c.points[j].I, c.points[i].Q - c.points[j].Q)
      if (Math.abs(d - c.dmin) < eps) {
        let diff = 0
        for (let b = 0; b < c.points[i].bits.length; b += 1) if (c.points[i].bits[b] !== c.points[j].bits[b]) diff += 1
        if (diff !== 1) return false
      }
    }
  }
  return true
}

// ── symbol errors ──────────────────────────────────────────────────────────

/** erfc with a relative error below 1.2 × 10⁻⁷ (Numerical Recipes' erfcc). */
export function erfc(x) {
  const z = Math.abs(x)
  const t = 1 / (1 + 0.5 * z)
  const r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418
    + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587
    + t * (-0.82215223 + t * 0.17087277)))))))))
  return x >= 0 ? r : 2 - r
}

/** The Gaussian tail Q(x) = ½ erfc(x/√2). */
export const Qf = (x) => 0.5 * erfc(x / Math.SQRT2)

/** dB to a linear ratio. */
export const fromDb = (d) => 10 ** (d / 10)

/**
 * Symbol error probability on an additive white Gaussian noise channel at
 * SNR = Es/N0 (linear), for symbols at average energy 1 and complex noise of
 * variance N0/2 per axis.
 */
export function serTheory(key, snr) {
  if (key === 'bpsk') return Qf(Math.sqrt(2 * snr))
  if (key === 'ook') return Qf(Math.sqrt(snr))
  const M = FORMATS[key].M
  const p = 2 * (1 - 1 / Math.sqrt(M)) * Qf(Math.sqrt((3 * snr) / (M - 1)))
  return 1 - (1 - p) ** 2
}

/** The SNR in dB at which a format's symbol error rate falls to a target, by bisection. */
export function snrForSer(key, target = 1e-3) {
  let lo = -10
  let hi = 50
  for (let i = 0; i < 100; i += 1) {
    const mid = (lo + hi) / 2
    if (serTheory(key, fromDb(mid)) > target) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}

function gaussianFrom(rng) {
  let u = 0
  while (u === 0) u = rng()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng())
}

const serCache = new Map()

/**
 * Send n seeded random symbols of a format through AWGN at an SNR in dB,
 * decide each by the nearest point, and count errors. Returns the received
 * points (the first `keep`), the error count and the measured rate.
 */
export function simulateSer(key, snrDb, n = 4000, seed = 1, keep = 400) {
  const cacheKey = `${key}|${snrDb}|${n}|${seed}|${keep}`
  if (serCache.has(cacheKey)) return serCache.get(cacheKey)
  const c = constellation(key)
  const sigma = Math.sqrt(1 / (2 * fromDb(snrDb)))
  const rng = seededRng(seed)
  const received = []
  let errors = 0
  for (let i = 0; i < n; i += 1) {
    const sent = Math.floor(rng() * c.points.length)
    const p = c.points[sent]
    const rI = p.I + sigma * gaussianFrom(rng)
    const rQ = p.Q + sigma * gaussianFrom(rng)
    let best = 0
    let bestD = Infinity
    for (let j = 0; j < c.points.length; j += 1) {
      const d = (c.points[j].I - rI) ** 2 + (c.points[j].Q - rQ) ** 2
      if (d < bestD) { bestD = d; best = j }
    }
    const wrong = best !== sent
    if (wrong) errors += 1
    if (received.length < keep) received.push({ I: rI, Q: rQ, sent, wrong })
  }
  const result = { received, errors, n, ser: errors / n }
  serCache.set(cacheKey, result)
  return result
}

// ── rates and the Shannon limit ────────────────────────────────────────────

/** Bit rate (b/s) from a symbol rate (Bd), bits per symbol and polarisations. */
export const bitRate = (baud, bits, pols = 1) => baud * bits * pols

/** Shannon capacity per hertz: log₂(1 + SNR). */
export const shannon = (snr) => Math.log2(1 + snr)

/** The SNR (linear) Shannon needs for a given spectral efficiency: 2^k − 1. */
export const shannonSnr = (k) => 2 ** k - 1

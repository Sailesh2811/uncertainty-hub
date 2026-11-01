/**
 * RF, IQ and Noise Measurements: the teaching module behind the fifth lesson
 * of QTM 12 Quantum Technology Lab 2 (AICTE: "RF electronics: IQ modulation
 * and demodulation; Noise spectral measurements; correlation and coherence
 * with FPGA electronics").
 *
 * Four virtual benches, each small and seeded so the guided steps can quote
 * its readings:
 *
 *  - the IQ mixer: a baseband pair (I, Q) on a local oscillator (LO), the
 *    single sideband it makes, the image an imbalanced mixer leaks, and the
 *    digital pre-distortion that cancels it;
 *  - digital demodulation and dispersive readout: a sampled record multiplied
 *    by e^(−iωt) and averaged, the two points a resonator gives for qubit
 *    states 0 and 1, the shot-to-shot blobs around them, and the assignment
 *    fidelity against integration time with T1 decay during the readout;
 *  - noise spectra: Johnson noise of a 50 Ω load, white against 1/f, Welch
 *    averaging and the Allan deviation;
 *  - correlation: two channels that share a signal and not their noise, and
 *    first-order coherence g1(τ) of a noisy oscillator by digital correlation.
 *
 * Reused, not redefined: Johnson noise, Gaussian numbers, the Welch PSD and
 * the Allan deviation come from lib/toolkit/statisticsNoise.js (Statistics
 * and Noise, QTM 01, which Classical Sensing and Noise also builds on); the
 * dispersive shift from components/chapters/figures/scMath.js and erfc from
 * cryoMath.js (the hardware lessons), so the numbers agree with those
 * lessons.
 *
 * Conventions.
 *  - A baseband complex amplitude is z = I + iQ = A e^(iφ). The mixer sends
 *    out Re[z e^(iωLO t)] = I cos ωLO t − Q sin ωLO t.
 *  - Mixer imbalance: the Q path has gain g relative to I and an extra phase
 *    δ, so I = cos θ, Q = g sin(θ + δ) for a tone θ = ωIF t.
 *  - Resonator: transmission S = 1/(1 + i x) with x = 2Δ/κ, Δ the detuning of
 *    the probe from the resonator, κ its linewidth (FWHM). With qubit state 0
 *    or 1 the resonator sits at fr ∓ χ and the probe at fr, so Δ = ±χ.
 *  - Noise per quadrature after integrating a time τ: σ(τ) = σ1/√(τ/1 µs).
 *  - Spectra are one sided. dBm/Hz is 10 log10 of the density in mW/Hz.
 *
 * Every number the chapter, the figures, the lab and the quiz quote comes
 * from here, and RfNoiseLabChapter.test.jsx / RfBenchLab.test.jsx pin them.
 */
import {
  seededRng, gaussian, KB, johnsonPsd, johnsonVrms, psd, allanDeviation, allanCurve, allanSlope, psdSlope,
  whiteNoise, flickerNoise, randomWalk,
} from '../toolkit/statisticsNoise.js'
import { dispersiveShift } from '../../components/chapters/figures/scMath.js'
import { erfc } from '../../components/chapters/figures/cryoMath.js'

export { KB, johnsonPsd, johnsonVrms, dispersiveShift, erfc, allanDeviation, allanCurve, allanSlope }

const TAU = 2 * Math.PI
const db10 = (r) => 10 * Math.log10(r)

// ── IQ modulation and the image ─────────────────────────────────────────────

/** The bench's frequency plan: LO and intermediate frequency (IF), GHz. */
export const PLAN = { loGHz: 5.9, ifGHz: 0.1 }

/**
 * The two output tones of an IQ mixer driven with I = cos θ, Q = s·sin θ
 * (s = +1 or −1 picks the sideband), in GHz: the wanted one at LO + s·IF and
 * the image at LO − s·IF.
 */
export function sidebands({ loGHz, ifGHz } = PLAN, s = 1) {
  return { wanted: loGHz + s * ifGHz, image: loGHz - s * ifGHz }
}

/**
 * Relative powers of the wanted sideband and the image for a mixer whose Q
 * path has gain ratio g and phase error δ (degrees). From
 * cos θ + i g sin(θ + δ) = e^(iθ)(1 + g e^(iδ))/2 + e^(−iθ)(1 − g e^(−iδ))/2:
 * wanted ∝ 1 + 2g cos δ + g², image ∝ 1 − 2g cos δ + g². Normalised so a
 * perfect mixer (g = 1, δ = 0) gives wanted = 1, image = 0.
 */
export function sidebandPowers(g, deltaDeg) {
  const c = Math.cos((deltaDeg * Math.PI) / 180)
  const wanted = (1 + 2 * g * c + g * g) / 4
  const image = Math.max(0, (1 - 2 * g * c + g * g) / 4)
  return { wanted, image, irrDb: image > 0 ? db10(wanted / image) : Infinity }
}

/** Image rejection ratio in dB for gain ratio g and phase error δ (degrees). */
export const imageRejectionDb = (g, deltaDeg) => sidebandPowers(g, deltaDeg).irrDb

/** A gain ratio from its value in dB (amplitude: 20 log10). */
export const gainFromDb = (dB) => 10 ** (dB / 20)

/**
 * Small-error approximation of the image rejection: IRR ≈ 4/(ε² + δ²) with ε
 * = g − 1 and δ in radians, which is why a 1% gain error and a 0.6° phase
 * error each cost about the same.
 */
export const irrSmallDb = (g, deltaDeg) => db10(4 / ((g - 1) ** 2 + ((deltaDeg * Math.PI) / 180) ** 2))

/**
 * Digital pre-distortion. The AWG multiplies its Q samples by cg and shifts
 * them by cPhi degrees before the mixer, so the mixer sees an effective gain
 * g·cg and phase δ + cPhi. Perfect when cg = 1/g and cPhi = −δ.
 */
export const corrected = (g, deltaDeg, cg, cPhiDeg) => sidebandPowers(g * cg, deltaDeg + cPhiDeg)

/** The bench's mixer: 0.5 dB of gain imbalance and 4° of phase skew. */
export const BENCH_MIXER = { gDb: 0.5, deltaDeg: 4 }

/**
 * Calibrate the correction by a coarse grid search, as an engineer would
 * with a spectrum analyser on the image: cg in steps of `gStep`, cPhi in
 * steps of `phiStep` degrees. Returns the best grid point and its IRR.
 */
export function calibrate(g, deltaDeg, { gStep = 0.01, phiStep = 0.5 } = {}) {
  let best = null
  for (let cg = 0.8; cg <= 1.2 + 1e-9; cg += gStep) {
    for (let cp = -10; cp <= 10 + 1e-9; cp += phiStep) {
      const r = corrected(g, deltaDeg, cg, cp)
      if (!best || r.image < best.image) best = { cg: Math.round(cg / gStep) * gStep, cPhi: Math.round(cp / phiStep) * phiStep, ...r }
    }
  }
  return best
}

// ── digital demodulation ────────────────────────────────────────────────────

/** The digitiser: 1 GS/s, so a 1 µs record is 1000 samples. */
export const ADC = { gsps: 1 }

/**
 * A seeded digitiser record of a tone A cos(2π fIF t + φ) plus white noise of
 * standard deviation sigma per sample. fIF in MHz, fs in GS/s.
 */
export function adcRecord({ amp = 1, phiDeg = 30, fIfMHz = 50, n = 1000, sigma = 1, seed = 1, gsps = ADC.gsps }) {
  const rng = seededRng(seed)
  const phi = (phiDeg * Math.PI) / 180
  const w = (TAU * fIfMHz * 1e-3) / gsps
  return Array.from({ length: n }, (_, k) => amp * Math.cos(w * k + phi) + sigma * gaussian(rng))
}

/**
 * Digital demodulation of a record at fIF: Z = (2/n) Σ x_k e^(−iωk), the
 * complex amplitude I + iQ. Returns I, Q, amplitude and phase in degrees.
 */
export function demodulate(xs, fIfMHz = 50, gsps = ADC.gsps) {
  const w = (TAU * fIfMHz * 1e-3) / gsps
  let I = 0
  let Q = 0
  for (let k = 0; k < xs.length; k += 1) {
    I += xs[k] * Math.cos(w * k)
    Q -= xs[k] * Math.sin(w * k)
  }
  I *= 2 / xs.length
  Q *= 2 / xs.length
  return { I, Q, amp: Math.hypot(I, Q), phiDeg: (Math.atan2(Q, I) * 180) / Math.PI }
}

/** Standard deviation of I (or Q) after demodulating n samples of noise σ: σ√(2/n). */
export const demodNoise = (sigma, n) => sigma * Math.sqrt(2 / n)

// ── dispersive readout in the IQ plane ──────────────────────────────────────

/**
 * The readout example, in MHz: coupling g, qubit-resonator detuning Δ,
 * anharmonicity α and resonator linewidth κ, the same transmon numbers as
 * the Superconducting Chip lesson's coupling figure. T1 in µs; σ1 the noise
 * per quadrature after 1 µs, in units of the transmitted amplitude.
 */
export const READOUT = { gMHz: 70, deltaMHz: 1500, alphaMHz: -250, kappaMHz: 1, t1Us: 50, sigma1: 0.25 }

/** Complex transmission 1/(1 + i x), x = 2Δ/κ, as [re, im]. */
export function transmission(detMHz, kappaMHz) {
  const x = (2 * detMHz) / kappaMHz
  const d = 1 + x * x
  return [1 / d, -x / d]
}

/**
 * The two IQ points for qubit states 0 and 1 when the probe sits at the bare
 * resonator frequency: the resonator is at fr − χ for one state and fr + χ
 * for the other, so the probe is detuned by +χ and −χ. χ from scMath.
 */
export function iqPoints({ gMHz, deltaMHz, alphaMHz, kappaMHz } = READOUT) {
  const chi = Math.abs(dispersiveShift(gMHz, deltaMHz, alphaMHz))
  const p0 = transmission(chi, kappaMHz)
  const p1 = transmission(-chi, kappaMHz)
  return { chi, p0, p1, separation: Math.hypot(p0[0] - p1[0], p0[1] - p1[1]) }
}

/** Separation of the two points as a function of x = 2χ/κ: 2x/(1 + x²), largest (1) at 2χ = κ. */
export const separationOf = (twoChiOverKappa) => (2 * twoChiOverKappa) / (1 + twoChiOverKappa ** 2)

/** Noise per quadrature after integrating τ µs. */
export const sigmaAt = (tauUs, sigma1 = READOUT.sigma1) => sigma1 / Math.sqrt(tauUs)

/** Misassignment of one Gaussian blob with a threshold half way: ½ erfc(D/(2√2 σ)). */
export const overlapError = (D, sigma) => 0.5 * erfc(D / (2 * Math.SQRT2 * sigma))

/**
 * Assignment fidelity F = 1 − [P(1|0) + P(0|1)]/2 after integrating τ µs.
 * State 0 errs only through overlap. State 1 errs through overlap, and also
 * through decay during the readout: a shot that decays partway lands between
 * the blobs, and in this simple model is assigned wrongly half the time.
 */
export function assignment(tauUs, { separation, sigma1 = READOUT.sigma1, t1Us = READOUT.t1Us } = {}) {
  const D = separation ?? iqPoints().separation
  const e = overlapError(D, sigmaAt(tauUs, sigma1))
  const decayed = 1 - Math.exp(-tauUs / t1Us)
  const p10 = e
  const p01 = e * (1 - decayed) + 0.5 * decayed
  return { p10, p01, fidelity: 1 - (p10 + p01) / 2 }
}

/** The integration time that maximises F, by a 0.01 µs scan from 0.05 to 10 µs. */
export function bestIntegration(opts = {}) {
  let best = { tauUs: 0, fidelity: 0 }
  for (let i = 5; i <= 1000; i += 1) {
    const tau = i / 100
    const f = assignment(tau, opts).fidelity
    if (f > best.fidelity) best = { tauUs: tau, fidelity: f }
  }
  return best
}

/**
 * Seeded single shots: `n` shots prepared in each state, integrated for τ.
 * A state-1 shot decays at a random time t (exponential with mean T1); if
 * t < τ its point is the time-weighted mix of the two blob centres. Returns
 * the points, the threshold (perpendicular bisector) assignment and counts.
 */
export function shots(tauUs, { n = 1000, seed = 7, sigma1 = READOUT.sigma1, t1Us = READOUT.t1Us } = {}) {
  const { p0, p1 } = iqPoints()
  const rng = seededRng(seed)
  const s = sigmaAt(tauUs, sigma1)
  const mid = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2]
  const axis = [p1[0] - p0[0], p1[1] - p0[1]]
  const callOne = (pt) => (pt[0] - mid[0]) * axis[0] + (pt[1] - mid[1]) * axis[1] > 0
  const out = { zero: [], one: [], wrong0: 0, wrong1: 0 }
  for (let k = 0; k < n; k += 1) {
    const pt = [p0[0] + s * gaussian(rng), p0[1] + s * gaussian(rng)]
    out.zero.push(pt)
    if (callOne(pt)) out.wrong0 += 1
  }
  for (let k = 0; k < n; k += 1) {
    let u = 0
    while (u === 0) u = rng()
    const t = -t1Us * Math.log(u)
    const f = Math.min(1, t / tauUs)
    const c = [f * p1[0] + (1 - f) * p0[0], f * p1[1] + (1 - f) * p0[1]]
    const pt = [c[0] + s * gaussian(rng), c[1] + s * gaussian(rng)]
    out.one.push(pt)
    if (!callOne(pt)) out.wrong1 += 1
  }
  out.fidelity = 1 - (out.wrong0 + out.wrong1) / (2 * n)
  return out
}

// ── noise spectra ───────────────────────────────────────────────────────────

/** Thermal noise power into a matched load, kT per hertz, in dBm/Hz. */
export const thermalDbmPerHz = (tK) => db10((KB * tK) / 1e-3)

/** A voltage density √(4kTR) in nV/√Hz. */
export const johnsonDensityNv = (tK, ohms = 50) => Math.sqrt(johnsonPsd(tK, ohms)) * 1e9

/** A noise temperature added by an amplifier, in dB of noise figure: 10 log10(1 + T/290). */
export const noiseFigureDb = (tNoiseK) => db10(1 + tNoiseK / 290)

/**
 * The bench's noise source, one sample per microsecond: white noise of
 * standard deviation `white` plus 1/f noise of standard deviation `flicker`
 * (Voss and McCartney, from the toolkit), seeded.
 */
export function benchTrace({ n = 16384, white = 1, flicker = 0, seed = 3 } = {}) {
  const rng = seededRng(seed)
  const w = whiteNoise(n, white, rng)
  if (!flicker) return w
  const f = flickerNoise(n, flicker, rng)
  return w.map((x, i) => x + f[i])
}

/**
 * Welch PSD of a trace cut into `segments` equal segments (a power of two in
 * length). Also reports the scatter of the white floor: the standard
 * deviation of the PSD bins above `fLo` over their mean, which falls as
 * 1/√segments because each bin is an average of that many periodograms.
 */
export function welch(xs, segments, { dt = 1, fLo = 0.25 } = {}) {
  const seg = Math.floor(xs.length / segments)
  const { f, p } = psd(xs, seg, dt)
  const floor = p.filter((_, i) => f[i] >= fLo)
  const mean = floor.reduce((s, v) => s + v, 0) / floor.length
  const sd = Math.sqrt(floor.reduce((s, v) => s + (v - mean) ** 2, 0) / (floor.length - 1))
  return { f, p, mean, scatter: sd / mean }
}

/**
 * How far 1/f noise lifts the low end of a measured spectrum: the mean
 * density in the bins below fHi over the white floor of `welch`.
 */
export function lowBandExcess(w, fHi = 0.01) {
  const lo = w.p.filter((_, i) => w.f[i] < fHi)
  return lo.reduce((a, b) => a + b, 0) / lo.length / w.mean
}

/**
 * Slope of the spectrum on log axes between two frequencies (the toolkit's
 * fit): 0 for white noise, about −1 for 1/f.
 */
export const spectrumSlope = (w, fLo, fHi) => psdSlope(w, fLo, fHi)

/** The model spectrum S(f) = Sw (1 + fc/f) over its white floor, for a corner fc. */
export const cornerExcess = (fHz, fcHz) => 1 + fcHz / fHz

/** A seeded random-walk drift (an LO or qubit frequency) on white measurement noise. */
export function driftTrace({ n = 4096, white = 1, walk = 0.02, seed = 11 } = {}) {
  const rng = seededRng(seed)
  const w = whiteNoise(n, white, rng)
  const r = randomWalk(n, walk, rng)
  return w.map((x, i) => x + r[i])
}

// ── correlation ─────────────────────────────────────────────────────────────

/**
 * Two channels see the same signal s (variance S) through independent noise
 * of variance N each. The auto-correlation ⟨x1²⟩ estimates S + N; the cross
 * correlation ⟨x1 x2⟩ estimates S alone, with a standard error about
 * √((S + N)²/n) ≈ N/√n when the noise dominates. Seeded.
 */
export function crossCorrelate({ n, S = 0.01, N = 1, seed = 5 }) {
  const rng = seededRng(seed)
  const a = Math.sqrt(S)
  const b = Math.sqrt(N)
  let auto = 0
  let cross = 0
  for (let k = 0; k < n; k += 1) {
    const s = a * gaussian(rng)
    const x1 = s + b * gaussian(rng)
    const x2 = s + b * gaussian(rng)
    auto += x1 * x1
    cross += x1 * x2
  }
  return { auto: auto / n, cross: cross / n, stderr: crossStderr(n, S, N) }
}

/** Standard error of the cross-correlation estimate: √((S + N)² + S²)/√n. */
export const crossStderr = (n, S = 0.01, N = 1) => Math.sqrt((S + N) ** 2 + S * S) / Math.sqrt(n)

/** Samples needed for the cross-correlation to show S at k standard errors. */
export const samplesFor = (k, S = 0.01, N = 1) => Math.ceil((k * k * ((S + N) ** 2 + S * S)) / (S * S))

/**
 * First-order coherence by digital correlation. An oscillator with a
 * Lorentzian linewidth Δν (MHz) has a phase that random walks: each sample
 * step dt (ns) adds a Gaussian phase of variance 2π Δν dt. The correlator
 * averages E*(t) E(t + τ) over the record. Seeded. Returns |g1| at each lag
 * (in samples) and the analytic e^(−π Δν τ).
 */
export function coherence({ linewidthMHz = 1, dtNs = 10, n = 200000, lags = [0, 10, 32, 64], seed = 1 } = {}) {
  const rng = seededRng(seed)
  const sd = Math.sqrt(TAU * linewidthMHz * 1e-3 * dtNs)
  const re = new Array(n)
  const im = new Array(n)
  let phi = 0
  for (let k = 0; k < n; k += 1) {
    re[k] = Math.cos(phi)
    im[k] = Math.sin(phi)
    phi += sd * gaussian(rng)
  }
  return lags.map((lag) => {
    let sr = 0
    let si = 0
    const m = n - lag
    for (let k = 0; k < m; k += 1) {
      sr += re[k] * re[k + lag] + im[k] * im[k + lag]
      si += re[k] * im[k + lag] - im[k] * re[k + lag]
    }
    const tauNs = lag * dtNs
    return { tauNs, measured: Math.hypot(sr, si) / m, theory: Math.exp(-Math.PI * linewidthMHz * 1e-3 * tauNs) }
  })
}

/** Coherence time 1/(π Δν), in ns for Δν in MHz. */
export const coherenceTimeNs = (linewidthMHz) => 1e3 / (Math.PI * linewidthMHz)

// ── FPGA context ────────────────────────────────────────────────────────────

/**
 * Words per second an FPGA must process to demodulate `channels` digitiser
 * channels at `gsps` GS/s in real time, and the record a 1 µs readout makes.
 */
export const fpgaLoad = (channels, gsps = ADC.gsps) => ({ samplesPerSecond: channels * gsps * 1e9, samplesPerMicrosecond: gsps * 1e3 })

/** Quantisation noise of an ideal b-bit converter over full scale ±1: LSB/√12, and its SNR for a full-scale sine, 6.02b + 1.76 dB. */
export const quantisation = (bits) => ({ lsb: 2 / 2 ** bits, rms: 2 / 2 ** bits / Math.sqrt(12), sineSnrDb: 6.02 * bits + 1.76 })

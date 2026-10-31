/**
 * Experiments That Show Quantum Nature: the physics behind the second lesson
 * of QTM 06 Quantum Technology Lab 1 (AICTE syllabus line: "Experiments that
 * show quantum nature: Franck-Hertz, photoelectric effect, Balmer lines,
 * Compton scattering, band gap").
 *
 * Five virtual benches. Each one has an ideal model, a seeded set of noisy
 * readings at the resolution a real bench records, and a straight-line fit
 * that extracts the constant the experiment is famous for:
 *
 *  - photoelectric: stopping voltage against light frequency, slope h/e.
 *  - Franck-Hertz: collector current against accelerating voltage in mercury
 *    vapour; peak positions against peak number, slope the first excitation
 *    energy. The curve is phenomenological (a rising envelope times a
 *    periodic dip), not a transport calculation, and says so.
 *  - Balmer: grating angles of the hydrogen lines, then 1/λ against
 *    (1/4 − 1/n²), slope the Rydberg constant for hydrogen.
 *  - Compton: scattered X-ray wavelength against angle, shift against
 *    (1 − cos θ), slope the Compton wavelength h/(mₑc).
 *  - band gap: the absorption edge of a direct-gap semiconductor as a Tauc
 *    plot, (αE)² against E, whose intercept with the axis is the gap.
 *
 * Constants are the exact SI values (2019) and CODATA 2018. Every number the
 * chapter, the figures, the lab and the quiz quote comes from here, and
 * QuantumExperimentsChapter.test.jsx / QuantumExperimentsLab.test.jsx pin
 * them.
 */
import { seededRng } from '../toolkit/probability.js'
import { gaussian, fmt } from '../toolkit/statisticsNoise.js'

export { fmt }

// ── constants ───────────────────────────────────────────────────────────────

/** Planck constant, J s (exact). */
export const H = 6.62607015e-34
/** Elementary charge, C (exact). */
export const E = 1.602176634e-19
/** Speed of light, m/s (exact). */
export const C = 299792458
/** Electron mass, kg (CODATA 2018). */
export const ME = 9.1093837015e-31
/** Proton mass, kg (CODATA 2018). */
export const MP = 1.67262192369e-27
/** Rydberg constant for an infinitely heavy nucleus, 1/m (CODATA 2018). */
export const RINF = 10973731.56816
/** h/e, V s: the slope of the photoelectric line. */
export const H_OVER_E = H / E
/** hc in eV nm, for photon energies. */
export const HC_EV_NM = (H * C) / E * 1e9
/** The Rydberg constant for hydrogen, corrected for the proton's finite mass. */
export const RH = RINF / (1 + ME / MP)
/** The Compton wavelength of the electron, h/(mₑc), in pm. */
export const LAMBDA_C_PM = (H / (ME * C)) * 1e12

// ── units ───────────────────────────────────────────────────────────────────

/** Photon energy in eV for a wavelength in nm. */
export const photonEv = (lambdaNm) => HC_EV_NM / lambdaNm
/** Frequency in Hz for a wavelength in nm. */
export const freqHz = (lambdaNm) => C / (lambdaNm * 1e-9)
/** Wavelength in nm for a photon energy in eV. */
export const lambdaOfEv = (ev) => HC_EV_NM / ev

const round = (v, step) => Math.round(v / step) * step

// ── a straight-line fit ─────────────────────────────────────────────────────

/**
 * Ordinary least squares for y = slope x + intercept, with the standard
 * errors of both from the scatter of the points about the line
 * (s² = Σ residual² / (n − 2)) and their covariance. Needs n ≥ 3 for errors.
 */
export function lineFit(xs, ys) {
  const n = xs.length
  const mx = xs.reduce((s, x) => s + x, 0) / n
  const my = ys.reduce((s, y) => s + y, 0) / n
  let sxx = 0
  let sxy = 0
  for (let i = 0; i < n; i += 1) {
    sxx += (xs[i] - mx) ** 2
    sxy += (xs[i] - mx) * (ys[i] - my)
  }
  const slope = sxy / sxx
  const intercept = my - slope * mx
  let ssr = 0
  let sst = 0
  for (let i = 0; i < n; i += 1) {
    ssr += (ys[i] - (slope * xs[i] + intercept)) ** 2
    sst += (ys[i] - my) ** 2
  }
  const s2 = n > 2 ? ssr / (n - 2) : 0
  return {
    n,
    slope,
    intercept,
    slopeSe: Math.sqrt(s2 / sxx),
    interceptSe: Math.sqrt(s2 * (1 / n + (mx * mx) / sxx)),
    cov: (-mx * s2) / sxx,
    r2: sst > 0 ? 1 - ssr / sst : 1,
  }
}

/**
 * The fitting demonstration of the chapter's first figure: the line
 * y = 2x + 1 read at n evenly spaced x from 0 to 10, each reading with
 * Gaussian noise σ, then fitted.
 */
export function fitDemo(sigma, n, seed = 1) {
  const rng = seededRng(seed)
  const xs = Array.from({ length: n }, (_, i) => (10 * i) / (n - 1))
  const ys = xs.map((x) => 2 * x + 1 + sigma * gaussian(rng))
  return { xs, ys, fit: lineFit(xs, ys) }
}

/** Where the fitted line crosses y = 0, x₀ = −b/m, with its standard error. */
export function xIntercept(fit) {
  const { slope: m, intercept: b, slopeSe, interceptSe, cov } = fit
  const x0 = -b / m
  // ∂x₀/∂b = −1/m, ∂x₀/∂m = b/m².
  const db = -1 / m
  const dm = b / (m * m)
  const v = db * db * interceptSe ** 2 + dm * dm * slopeSe ** 2 + 2 * db * dm * cov
  return { x0, se: Math.sqrt(Math.max(0, v)) }
}

/** How many standard errors a result lies from the accepted value. */
export const zScore = (measured, se, accepted) => (measured - accepted) / se

/** Readings as CSV text: a header row, then one row per reading. */
export function toCsv(headers, rows) {
  return [headers.join(','), ...rows.map((r) => r.map((v) => (v == null ? '' : String(v))).join(','))].join('\n')
}

// ── 1. the photoelectric effect ─────────────────────────────────────────────

/** The mercury lamp's lines a photoelectric bench filters out, nm (in air). */
export const HG_LINES = [365.015, 404.656, 435.833, 546.074, 576.96]

/**
 * Cathode materials and their work functions, eV. Typical clean-surface
 * values; a real cathode differs by a few tenths of an eV, which is why the
 * bench fits the work function rather than assuming it.
 */
export const METALS = {
  cs: { label: 'Caesium', phi: 2.14 },
  k: { label: 'Potassium', phi: 2.29 },
  na: { label: 'Sodium', phi: 2.36 },
  zn: { label: 'Zinc', phi: 4.33 },
}

/** Threshold frequency φ/h, Hz, and wavelength hc/φ, nm. */
export const thresholdHz = (phiEv) => (phiEv * E) / H
export const thresholdNm = (phiEv) => HC_EV_NM / phiEv

/** Ideal stopping voltage, V: hf/e − φ, or null when no electron escapes. */
export function stoppingVoltage(lambdaNm, phiEv) {
  const v = photonEv(lambdaNm) - phiEv
  return v > 0 ? v : null
}

/** Reading noise of the stopping voltage, V (σ). */
export const PHOTO_SIGMA_V = 0.02

/**
 * One run of the bench: for each lamp line, its frequency and the stopping
 * voltage read to 1 mV with Gaussian noise of PHOTO_SIGMA_V (a reading never
 * goes below 0 V). Lines below threshold give no photocurrent, so their
 * reading is null.
 */
export function photoReadings({ metal = 'cs', seed = 1, sigma = PHOTO_SIGMA_V } = {}) {
  const rng = seededRng(seed)
  return HG_LINES.map((lambdaNm) => {
    const ideal = stoppingVoltage(lambdaNm, METALS[metal].phi)
    const noise = gaussian(rng)
    return {
      lambdaNm,
      fHz: freqHz(lambdaNm),
      vs: ideal == null ? null : Number(Math.max(0, round(ideal + sigma * noise, 0.001)).toFixed(3)),
    }
  })
}

/** Fit stopping voltage against frequency: h = e × slope, φ = −intercept (eV). */
export function fitPlanck(readings) {
  const pts = readings.filter((r) => r.vs != null)
  if (pts.length < 3) return null
  const fit = lineFit(pts.map((r) => r.fHz), pts.map((r) => r.vs))
  return {
    fit,
    h: fit.slope * E,
    hSe: fit.slopeSe * E,
    phi: -fit.intercept,
    phiSe: fit.interceptSe,
    points: pts.length,
  }
}

// ── 2. Franck-Hertz ─────────────────────────────────────────────────────────

/** Mercury's first excitation energy, eV (6¹S₀ to 6³P₁, the 253.7 nm line). */
export const HG_EXCITATION_EV = 4.886
/** The voltage offset before the first electrons arrive (contact potential plus retarding voltage), V. */
export const FH_OFFSET_V = 2.0
/** Width of each current maximum in units of the spacing (phenomenological). */
export const FH_WIDTH = 0.1
/** Largest accelerating voltage on the bench, V. */
export const FH_UMAX = 30

/**
 * Collector current in nA at accelerating voltage U. Phenomenological, not a
 * transport calculation: a factor q that is largest when an electron has just
 * enough energy for n inelastic collisions and drops where it loses energy to
 * one more, times a rising envelope (U − U₀)^1.5. The envelope is held at its
 * value at the nearest maximum across each peak and blended only near the
 * minima, so the maxima sit exactly at U₀ + n E₁ and a fit of their positions
 * has no built-in bias.
 */
export function fhCurrent(U, { e1 = HG_EXCITATION_EV, offset = FH_OFFSET_V, width = FH_WIDTH } = {}) {
  if (U <= offset) return 0
  const env = (u) => (u <= offset ? 0 : 100 * ((u - offset) / (FH_UMAX - offset)) ** 1.5)
  const x = (U - offset) / e1
  const n = Math.round(x)
  const d = x - n
  const here = env(offset + n * e1)
  const there = env(offset + (d > 0 ? n + 1 : n - 1) * e1)
  const t = Math.min(1, Math.max(0, (Math.abs(d) - 0.3) / 0.2))
  const w = t * t * (3 - 2 * t)
  const a = (1 - w) * here + w * (here + there) / 2
  const q = 0.3 + 0.7 * Math.exp(-(d * d) / (2 * width * width))
  return a * q
}

/** One sweep: U from 0 to FH_UMAX in `step` volts, current read to 0.01 nA with 3% + 0.5 nA noise. */
export function fhReadings({ seed = 1, step = 0.2 } = {}) {
  const rng = seededRng(seed)
  const out = []
  const n = Math.round(FH_UMAX / step)
  for (let i = 0; i <= n; i += 1) {
    const U = Number((i * step).toFixed(2))
    const ideal = fhCurrent(U)
    const noisy = ideal * (1 + 0.03 * gaussian(rng)) + 0.5 * gaussian(rng)
    out.push({ U, I: Number(Math.max(0, round(noisy, 0.01)).toFixed(2)) })
  }
  return out
}

/**
 * The maxima of a sweep, found as a person would read them off the table:
 * smooth with a five-point running mean, keep each point that is the largest
 * within ±1.4 V and above a twentieth of the largest current, then refine it with
 * a parabola through it and its two neighbours.
 */
export function fhPeaks(readings) {
  const I = readings.map((r) => r.I)
  const U = readings.map((r) => r.U)
  const sm = I.map((_, i) => {
    let s = 0
    let k = 0
    for (let j = i - 2; j <= i + 2; j += 1) if (j >= 0 && j < I.length) { s += I[j]; k += 1 }
    return s / k
  })
  const step = U[1] - U[0]
  const half = Math.round(1.4 / step)
  const top = Math.max(...sm)
  const peaks = []
  // Points within the window of either end are not judged: a rising edge is not a peak.
  for (let i = half; i < sm.length - half; i += 1) {
    if (sm[i] < 0.05 * top) continue
    let best = true
    for (let j = Math.max(0, i - half); j <= Math.min(sm.length - 1, i + half); j += 1) {
      if (sm[j] > sm[i] || (sm[j] === sm[i] && j < i)) { best = false; break }
    }
    if (!best) continue
    const a = sm[i - 1]
    const b = sm[i]
    const c = sm[i + 1]
    const den = a - 2 * b + c
    const shift = den !== 0 ? (0.5 * (a - c)) / den : 0
    peaks.push(U[i] + shift * step)
  }
  return peaks
}

/** Fit peak voltage against peak number: the slope is the excitation energy in eV. */
export function fitFranckHertz(peaks) {
  if (peaks.length < 3) return null
  const ns = peaks.map((_, i) => i + 1)
  const fit = lineFit(ns, peaks)
  return { fit, e1: fit.slope, e1Se: fit.slopeSe, lineNm: lambdaOfEv(fit.slope) }
}

// ── 3. the Balmer lines ─────────────────────────────────────────────────────

/** A Balmer wavelength in nm (in vacuum), for the upper level n. */
export const balmerNm = (n) => 1e9 / (RH * (0.25 - 1 / (n * n)))
/** The Balmer series limit, nm. */
export const balmerLimitNm = () => 1e9 / (RH * 0.25)
/** Energy of hydrogen level n, eV (with the reduced-mass Rydberg energy). */
export const hydrogenLevelEv = (n) => -(H * C * RH) / E / (n * n)

/** First-order diffraction angle, degrees, for a grating of `linesPerMm`. */
export function gratingAngleDeg(lambdaNm, linesPerMm, order = 1) {
  const dNm = 1e6 / linesPerMm
  const s = (order * lambdaNm) / dNm
  return s > 1 ? null : (Math.asin(s) * 180) / Math.PI
}

/** The wavelength a grating angle implies, nm. */
export const lambdaFromAngle = (deg, linesPerMm, order = 1) => ((1e6 / linesPerMm) * Math.sin((deg * Math.PI) / 180)) / order

/** Angle reading noise, degrees (σ): one arcminute and a bit. */
export const BALMER_SIGMA_DEG = 0.02
export const BALMER_LEVELS = [3, 4, 5, 6]

/**
 * One run of the spectrometer: for n = 3 to 6, the first-order angle read to
 * 0.01° with noise BALMER_SIGMA_DEG, and the wavelength it implies.
 */
export function balmerReadings({ linesPerMm = 600, seed = 1, sigma = BALMER_SIGMA_DEG } = {}) {
  const rng = seededRng(seed)
  return BALMER_LEVELS.map((n) => {
    const ideal = gratingAngleDeg(balmerNm(n), linesPerMm)
    const theta = Number(round(ideal + sigma * gaussian(rng), 0.01).toFixed(2))
    return { n, theta, lambdaNm: lambdaFromAngle(theta, linesPerMm) }
  })
}

/** Fit 1/λ (1/m) against (1/4 − 1/n²): the slope is the Rydberg constant for hydrogen. */
export function fitRydberg(readings) {
  const xs = readings.map((r) => 0.25 - 1 / (r.n * r.n))
  const ys = readings.map((r) => 1e9 / r.lambdaNm)
  const fit = lineFit(xs, ys)
  return { fit, r: fit.slope, rSe: fit.slopeSe }
}

// ── 4. Compton scattering ───────────────────────────────────────────────────

/** Molybdenum Kα X-rays, the source Compton used, pm. */
export const MO_KALPHA_PM = 71.07
/** The Compton shift λ' − λ in pm at scattering angle θ (degrees). */
export const comptonShiftPm = (deg) => LAMBDA_C_PM * (1 - Math.cos((deg * Math.PI) / 180))
/** Wavelength reading noise of the crystal spectrometer, pm (σ). */
export const COMPTON_SIGMA_PM = 0.05
export const COMPTON_ANGLES = [30, 45, 60, 90, 120, 135, 150]

/** Photon energy in keV for a wavelength in pm. */
export const photonKev = (lambdaPm) => HC_EV_NM / (lambdaPm / 1000) / 1000

/** One run: the scattered wavelength at each angle, read to 0.01 pm. */
export function comptonReadings({ seed = 1, sigma = COMPTON_SIGMA_PM, source = MO_KALPHA_PM } = {}) {
  const rng = seededRng(seed)
  return COMPTON_ANGLES.map((deg) => {
    const ideal = source + comptonShiftPm(deg)
    return { deg, lambdaPm: Number(round(ideal + sigma * gaussian(rng), 0.01).toFixed(2)) }
  })
}

/** Fit the shift against (1 − cos θ): the slope is h/(mₑc), and h follows. */
export function fitCompton(readings, source = MO_KALPHA_PM) {
  const xs = readings.map((r) => 1 - Math.cos((r.deg * Math.PI) / 180))
  const ys = readings.map((r) => r.lambdaPm - source)
  const fit = lineFit(xs, ys)
  return {
    fit,
    lambdaC: fit.slope,
    lambdaCSe: fit.slopeSe,
    h: fit.slope * 1e-12 * ME * C,
    hSe: fit.slopeSe * 1e-12 * ME * C,
  }
}

// ── 5. the band gap ─────────────────────────────────────────────────────────

/** Direct-gap semiconductors at 300 K, gap in eV. */
export const SEMICONDUCTORS = {
  gaas: { label: 'GaAs', eg: 1.424 },
  inp: { label: 'InP', eg: 1.344 },
  cdte: { label: 'CdTe', eg: 1.5 },
}

/**
 * Tauc's constant for a direct allowed gap: (αE)² = B (E − Eg), with α in
 * units of 10⁴ per cm and E in eV. B = 22.5 puts α near 10⁴ per cm a tenth of
 * an eV above the gap, the size measured in GaAs.
 */
export const TAUC_B = 22.5

/** Absorption coefficient, 10⁴ per cm, at photon energy E (eV). */
export const absorption = (ev, eg) => (ev > eg ? Math.sqrt(TAUC_B * (ev - eg)) / ev : 0)

/** The bench sweeps photon energy from 1.20 to 1.80 eV in 0.02 eV steps. */
export const TAUC_ENERGIES = Array.from({ length: 31 }, (_, i) => Number((1.2 + 0.02 * i).toFixed(2)))

/** One run: α read to 0.001 (10⁴ per cm) with 3% + 0.01 noise, never below 0. */
export function taucReadings({ material = 'gaas', seed = 1 } = {}) {
  const rng = seededRng(seed)
  const eg = SEMICONDUCTORS[material].eg
  return TAUC_ENERGIES.map((ev) => {
    const ideal = absorption(ev, eg)
    const noisy = ideal * (1 + 0.03 * gaussian(rng)) + 0.01 * gaussian(rng)
    const alpha = Number(Math.max(0, round(noisy, 0.001)).toFixed(3))
    return { ev, alpha, y: (alpha * ev) ** 2 }
  })
}

/**
 * The Tauc fit: a line through the points of (αE)² at or above a tenth of
 * the largest, the straight part above the edge; the gap is where it meets
 * the energy axis.
 */
export function fitTauc(readings) {
  const top = Math.max(...readings.map((r) => r.y))
  const pts = readings.filter((r) => r.y >= 0.1 * top)
  const fit = lineFit(pts.map((r) => r.ev), pts.map((r) => r.y))
  const { x0, se } = xIntercept(fit)
  return { fit, eg: x0, egSe: se, points: pts.length, edgeNm: lambdaOfEv(x0) }
}

// ── the five benches in one table, for the chapter and the lab ──────────────

/** Accepted values each bench is compared with. */
export const ACCEPTED = {
  h: H,
  hgExcitation: HG_EXCITATION_EV,
  rydbergH: RH,
  lambdaC: LAMBDA_C_PM,
  gaas: SEMICONDUCTORS.gaas.eg,
}

// ── how results are written for the reader ──────────────────────────────────

const SUPS = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' }
const sup = (n) => String(n).split('').map((c) => SUPS[c]).join('')

/** A result with its standard error: "2.14 ± 0.04 eV" or "(6.66 ± 0.10) × 10⁻³⁴ J s". */
export function withError(v, se, { exp = 0, digits = 2, unit = '' } = {}) {
  const k = 10 ** exp
  const core = `${(v / k).toFixed(digits)} ± ${(se / k).toFixed(digits)}`
  const body = exp ? `(${core}) × 10${sup(exp)}` : core
  return unit ? `${body} ${unit}` : body
}

/** A z score to one decimal with a real minus sign. */
export const zText = (z) => `${z < -0.05 ? '−' : ''}${Math.abs(z).toFixed(1)}`

/**
 * The five benches, one default run each (seed 1; caesium, the 600 lines per
 * mm grating, GaAs), as a table: what was measured, its standard error, the
 * accepted value, and how many standard errors apart they are.
 */
export function benchSummary(seed = 1) {
  const p = fitPlanck(photoReadings({ metal: 'cs', seed }))
  const f = fitFranckHertz(fhPeaks(fhReadings({ seed })))
  const b = fitRydberg(balmerReadings({ linesPerMm: 600, seed }))
  const c = fitCompton(comptonReadings({ seed }))
  const t = fitTauc(taucReadings({ material: 'gaas', seed }))
  const row = (key, name, value, se, accepted, text) => ({ key, name, value, se, accepted, z: zScore(value, se, accepted), text })
  return [
    row('photo', 'Planck constant, photoelectric', p.h, p.hSe, H, withError(p.h, p.hSe, { exp: -34, unit: 'J s' })),
    row('fh', 'Mercury excitation, Franck-Hertz', f.e1, f.e1Se, HG_EXCITATION_EV, withError(f.e1, f.e1Se, { digits: 3, unit: 'eV' })),
    row('balmer', 'Rydberg constant, Balmer lines', b.r, b.rSe, RH, withError(b.r, b.rSe, { exp: 7, digits: 4, unit: 'per m' })),
    row('compton', 'Compton wavelength', c.lambdaC, c.lambdaCSe, LAMBDA_C_PM, withError(c.lambdaC, c.lambdaCSe, { digits: 3, unit: 'pm' })),
    row('gap', 'GaAs band gap, Tauc plot', t.eg, t.egSe, SEMICONDUCTORS.gaas.eg, withError(t.eg, t.egSe, { digits: 3, unit: 'eV' })),
  ]
}

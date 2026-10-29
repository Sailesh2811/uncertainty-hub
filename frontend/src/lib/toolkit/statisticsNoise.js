/**
 * Statistics and Noise: the teaching module behind the last lesson of
 * QTM 01, Mathematical Methods for Quantum Technologies.
 *
 * Continuous random variables and the Gaussian, sums of independent
 * variables and the central limit theorem, the Boltzmann distribution and
 * Gibbs averages, thermal populations of qubits and resonators, Johnson
 * noise, and the two tools used to characterise noise: the power spectral
 * density and the Allan deviation.
 *
 * Every random draw comes from seededRng (lib/quantum/densityMatrix.js), so
 * a chapter figure, the lab and the tests see the same numbers from the same
 * seed. Every number the chapter, the lab and the quiz quote comes from
 * here, and StatisticsNoiseChapter.test.jsx / NoiseLab.test.jsx pin them.
 */
import { seededRng } from '../quantum/densityMatrix.js'
import { sum } from './probability.js'

export { seededRng }

// ── constants (CODATA 2018, exact in the SI since 2019) ─────────────────────

/** Planck constant, J s. */
export const H = 6.62607015e-34
/** Boltzmann constant, J/K. */
export const KB = 1.380649e-23

// ── formatting ──────────────────────────────────────────────────────────────

const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' }

/**
 * A number for the reader: plain with `digits` significant figures between
 * 0.001 and 100,000, else "6.1 × 10⁻⁶". Unicode superscripts, because JSX
 * text is not typeset.
 */
export function fmt(v, digits = 3) {
  if (v === 0) return '0'
  const a = Math.abs(v)
  if (a >= 1e-3 && a < 1e5) {
    const s = Number(v.toPrecision(digits))
    return s.toLocaleString('en-US', { maximumFractionDigits: 12 })
  }
  const e = Math.floor(Math.log10(a))
  let m = Number((v / 10 ** e).toPrecision(digits))
  let exp = e
  if (Math.abs(m) >= 10) { m /= 10; exp += 1 }
  const sup = String(exp).split('').map((c) => SUP[c]).join('')
  return `${m} × 10${sup}`
}

// ── the Gaussian ────────────────────────────────────────────────────────────

/**
 * The error function, by the Abramowitz and Stegun 7.1.26 rational
 * approximation (absolute error below 1.5 × 10⁻⁷).
 */
export function erf(x) {
  const s = x < 0 ? -1 : 1
  const z = Math.abs(x)
  const t = 1 / (1 + 0.3275911 * z)
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-z * z)
  return s * y
}

/** Gaussian density with mean mu and standard deviation sigma. */
export const normalPdf = (x, mu = 0, sigma = 1) =>
  Math.exp(-((x - mu) ** 2) / (2 * sigma * sigma)) / (sigma * Math.sqrt(2 * Math.PI))

/** P(X ≤ x) for a Gaussian. */
export const normalCdf = (x, mu = 0, sigma = 1) => 0.5 * (1 + erf((x - mu) / (sigma * Math.SQRT2)))

/** P(mu − kσ < X < mu + kσ): 0.683, 0.954, 0.997 for k = 1, 2, 3. */
export const within = (k) => erf(k / Math.SQRT2)

/** P(a < X < b) for a Gaussian. */
export const probBetween = (a, b, mu = 0, sigma = 1) => normalCdf(b, mu, sigma) - normalCdf(a, mu, sigma)

// ── densities used as examples ──────────────────────────────────────────────

/**
 * The base distributions the figures and the lab use, each with its density,
 * mean, variance and a sampler from one uniform number u in [0, 1).
 *  - uniform on [0, 1]: mean ½, variance 1/12.
 *  - coin: 0 or 1 with probability ½ each: mean ½, variance ¼.
 *  - exponential with mean 1: density e^(−x), variance 1, skewness 2. The
 *    time to a decay, and the most lopsided of the three.
 */
export const BASES = {
  uniform: {
    label: 'Uniform',
    mean: 0.5,
    variance: 1 / 12,
    skew: 0,
    pdf: (x) => (x >= 0 && x <= 1 ? 1 : 0),
    draw: (u) => u,
  },
  coin: {
    label: 'Coin',
    mean: 0.5,
    variance: 0.25,
    skew: 0,
    pdf: null,
    draw: (u) => (u < 0.5 ? 0 : 1),
  },
  exponential: {
    label: 'Exponential',
    mean: 1,
    variance: 1,
    skew: 2,
    pdf: (x) => (x >= 0 ? Math.exp(-x) : 0),
    draw: (u) => -Math.log(1 - u),
  },
}

/** P(a < X < b) for the exponential with mean 1. */
export const expBetween = (a, b) => Math.exp(-Math.max(0, a)) - Math.exp(-Math.max(0, b))

// ── sums of independent variables ───────────────────────────────────────────

/** Mean and standard deviation of a sum of n independent copies. */
export const sumOf = (n, mean, variance) => ({ mean: n * mean, sd: Math.sqrt(n * variance) })

/** Standard deviation of the mean of n independent copies: σ/√n. */
export const sdOfMean = (sigma, n) => sigma / Math.sqrt(n)

/** Standard deviation of a sum of independent terms with these sds. */
export const addInQuadrature = (...sds) => Math.sqrt(sum(sds.map((s) => s * s)))

/** The 95% confidence interval for a mean: x̄ ± 1.96 σ/√n. */
export function interval95(xbar, sigma, n) {
  const e = 1.96 * sigma / Math.sqrt(n)
  return [xbar - e, xbar + e]
}

/** A standard Gaussian number from the generator, by Box and Muller. */
export function gaussian(rng) {
  let u = 0
  while (u === 0) u = rng()
  const v = rng()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

/**
 * `runs` repeated experiments, each the mean of n Gaussian readings with mean
 * mu and standard deviation sigma, and its 95% interval. Returns each run's
 * mean, interval and whether the interval covers mu.
 */
export function intervalRuns({ mu, sigma, n, runs, seed }) {
  const rng = seededRng(seed)
  const out = []
  for (let r = 0; r < runs; r += 1) {
    let s = 0
    for (let i = 0; i < n; i += 1) s += mu + sigma * gaussian(rng)
    const xbar = s / n
    const [lo, hi] = interval95(xbar, sigma, n)
    out.push({ xbar, lo, hi, covers: lo <= mu && mu <= hi })
  }
  return out
}

/** `trials` sums of n draws from a base distribution, from one seed. */
export function cltSums(baseKey, n, trials, seed) {
  const base = BASES[baseKey]
  const rng = seededRng(seed)
  const out = new Array(trials)
  for (let t = 0; t < trials; t += 1) {
    let s = 0
    for (let i = 0; i < n; i += 1) s += base.draw(rng())
    out[t] = s
  }
  return out
}

/** The sums shifted and scaled by the exact mean nμ and sd σ√n. */
export function standardise(sums, baseKey, n) {
  const b = BASES[baseKey]
  const { mean, sd } = sumOf(n, b.mean, b.variance)
  return sums.map((s) => (s - mean) / sd)
}

/** Sample mean, standard deviation and skewness of a list. */
export function describe(xs) {
  const n = xs.length
  const m = sum(xs) / n
  const v = sum(xs.map((x) => (x - m) ** 2)) / n
  const sd = Math.sqrt(v)
  const skew = sd > 0 ? sum(xs.map((x) => ((x - m) / sd) ** 3)) / n : 0
  return { mean: m, sd, skew }
}

/** Fraction of a list inside [lo, hi]. */
export const fractionIn = (xs, lo, hi) => xs.filter((x) => x >= lo && x <= hi).length / xs.length

/** Counts in equal bins over [lo, hi); values outside are dropped. */
export function histogram(xs, lo, hi, bins) {
  const w = (hi - lo) / bins
  const counts = new Array(bins).fill(0)
  for (const x of xs) {
    const k = Math.floor((x - lo) / w)
    if (k >= 0 && k < bins) counts[k] += 1
  }
  return counts
}

// ── Boltzmann and Gibbs ─────────────────────────────────────────────────────

/** Boltzmann factors e^(−E/kT) for energies given in units of kT. */
export const boltzmannFactors = (energiesOverKT) => energiesOverKT.map((e) => Math.exp(-e))

/** The partition function Z = Σ e^(−E/kT). */
export const partition = (energiesOverKT) => sum(boltzmannFactors(energiesOverKT))

/** Thermal probabilities e^(−E/kT)/Z. */
export function boltzmann(energiesOverKT) {
  const w = boltzmannFactors(energiesOverKT)
  const z = sum(w)
  return w.map((x) => x / z)
}

/** The Gibbs average ⟨A⟩ = Σ A e^(−E/kT)/Z. */
export function gibbsAverage(values, energiesOverKT) {
  const p = boltzmann(energiesOverKT)
  return sum(values.map((a, i) => a * p[i]))
}

/** hf/kT for a frequency in hertz and a temperature in kelvin. */
export const ratio = (fHz, tK) => (H * fHz) / (KB * tK)

/** hf/k in kelvin: the temperature that matches a frequency. */
export const tempOf = (fHz) => (H * fHz) / KB

/** Thermal probability of a qubit's upper level: 1/(1 + e^(hf/kT)). */
export const excitedPopulation = (fHz, tK) => 1 / (1 + Math.exp(ratio(fHz, tK)))

/** Mean photon number of a resonator (Bose and Einstein): 1/(e^(hf/kT) − 1). */
export const meanPhotons = (fHz, tK) => 1 / Math.expm1(ratio(fHz, tK))

/** Probability that a resonator holds no photons: 1 − e^(−hf/kT). */
export const vacuumProbability = (fHz, tK) => -Math.expm1(-ratio(fHz, tK))

/**
 * The mean photon number as a Gibbs average over the first `levels` rungs of
 * the oscillator ladder, E_n = n hf. Converges to meanPhotons.
 */
export function ladderAverage(x, levels = 400) {
  const ns = Array.from({ length: levels }, (_, n) => n)
  return gibbsAverage(ns, ns.map((n) => n * x))
}

/** Quantum oscillator mean energy over kT: x (n̄ + ½), with x = hf/kT. */
export const oscillatorEnergyOverKT = (x) => x * (1 / Math.expm1(x) + 0.5)

// ── thermal noise ───────────────────────────────────────────────────────────

/** Johnson and Nyquist: rms noise voltage √(4 k T R Δf), in volts. */
export const johnsonVrms = (tK, ohms, bandwidthHz) => Math.sqrt(4 * KB * tK * ohms * bandwidthHz)

/** Its one-sided voltage spectral density 4kTR, in V²/Hz. */
export const johnsonPsd = (tK, ohms) => 4 * KB * tK * ohms

// ── noise traces ────────────────────────────────────────────────────────────

/** The three noise kinds of part 07, and the qubit drift that mixes two. */
export const NOISE_KINDS = {
  white: { label: 'White', psdSlope: 0, adevSlope: -0.5 },
  flicker: { label: 'Flicker (1/f)', psdSlope: -1, adevSlope: 0 },
  walk: { label: 'Random walk', psdSlope: -2, adevSlope: 0.5 },
  drift: { label: 'Qubit drift', psdSlope: null, adevSlope: null },
}

/** White noise: independent Gaussian samples of standard deviation sigma. */
export function whiteNoise(n, sigma, rng) {
  return Array.from({ length: n }, () => sigma * gaussian(rng))
}

/** A random walk: the running sum of white steps of size sigma. */
export function randomWalk(n, sigma, rng) {
  const out = new Array(n)
  let x = 0
  for (let i = 0; i < n; i += 1) {
    x += sigma * gaussian(rng)
    out[i] = x
  }
  return out
}

/**
 * Flicker (1/f) noise by the Voss and McCartney method: the sum of `rows`
 * Gaussian sources, source k redrawn every 2^k samples, scaled so a single
 * sample has standard deviation about sigma.
 */
export function flickerNoise(n, sigma, rng, rows = 16) {
  const src = Array.from({ length: rows }, () => gaussian(rng))
  const out = new Array(n)
  const scale = sigma / Math.sqrt(rows)
  for (let i = 0; i < n; i += 1) {
    for (let k = 0; k < rows; k += 1) if (i % (1 << k) === 0) src[k] = gaussian(rng)
    out[i] = scale * sum(src)
  }
  return out
}

/**
 * The qubit drift example: one frequency reading a second, each with white
 * measurement noise of `white` kHz, on top of a slow random walk with steps
 * of `walk` kHz a second. Offsets from the nominal frequency, in kHz.
 */
export const DRIFT = { white: 2, walk: 0.02 }

/** A seeded trace of one kind, n samples, one per second. */
export function noiseTrace(kind, n, seed, sigma = 1) {
  const rng = seededRng(seed)
  if (kind === 'white') return whiteNoise(n, sigma, rng)
  if (kind === 'flicker') return flickerNoise(n, sigma, rng)
  if (kind === 'walk') return randomWalk(n, sigma, rng)
  // drift: white measurement noise plus a random walk, in kHz.
  const w = whiteNoise(n, DRIFT.white, rng)
  const r = randomWalk(n, DRIFT.walk, rng)
  return w.map((x, i) => x + r[i])
}

// ── the power spectral density ──────────────────────────────────────────────

/** In-place radix-2 FFT of re, im (length a power of two). */
function fft(re, im) {
  const n = re.length
  for (let i = 1, j = 0; i < n; i += 1) {
    let bit = n >> 1
    for (; j & bit; bit >>= 1) j ^= bit
    j ^= bit
    if (i < j) {
      ;[re[i], re[j]] = [re[j], re[i]]
      ;[im[i], im[j]] = [im[j], im[i]]
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len
    for (let i = 0; i < n; i += len) {
      for (let k = 0; k < len / 2; k += 1) {
        const c = Math.cos(ang * k)
        const s = Math.sin(ang * k)
        const a = i + k
        const b = a + len / 2
        const tr = re[b] * c - im[b] * s
        const ti = re[b] * s + im[b] * c
        re[b] = re[a] - tr
        im[b] = im[a] - ti
        re[a] += tr
        im[a] += ti
      }
    }
  }
}

/**
 * One-sided power spectral density by Welch's method: the trace is cut into
 * segments of `seg` samples (a power of two), each has its mean removed and a
 * Hann window applied, and the periodograms are averaged. Samples are `dt`
 * seconds apart. Returns frequencies (Hz, from 1/(seg dt) up to Nyquist) and
 * the density in units² per Hz.
 */
export function psd(xs, seg = 256, dt = 1) {
  const segs = Math.floor(xs.length / seg)
  const w = Array.from({ length: seg }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / seg))
  const w2 = sum(w.map((x) => x * x))
  const half = seg / 2
  const acc = new Array(half + 1).fill(0)
  for (let s = 0; s < segs; s += 1) {
    const part = xs.slice(s * seg, (s + 1) * seg)
    const m = sum(part) / seg
    const re = part.map((x, i) => (x - m) * w[i])
    const im = new Array(seg).fill(0)
    fft(re, im)
    for (let k = 0; k <= half; k += 1) acc[k] += re[k] * re[k] + im[k] * im[k]
  }
  const f = []
  const p = []
  for (let k = 1; k <= half; k += 1) {
    f.push(k / (seg * dt))
    const one = k === half ? 1 : 2
    p.push((one * acc[k] * dt) / (w2 * segs))
  }
  return { f, p }
}

/** Least-squares slope of log y against log x. */
export function logSlope(xs, ys) {
  const lx = xs.map(Math.log10)
  const ly = ys.map(Math.log10)
  const mx = sum(lx) / lx.length
  const my = sum(ly) / ly.length
  let num = 0
  let den = 0
  for (let i = 0; i < lx.length; i += 1) {
    num += (lx[i] - mx) * (ly[i] - my)
    den += (lx[i] - mx) ** 2
  }
  return num / den
}

/** Slope of the spectrum on log axes, fitted from fLo to fHi. */
export function psdSlope({ f, p }, fLo = 0.01, fHi = 0.25) {
  const keep = f.map((x, i) => [x, p[i]]).filter(([x]) => x >= fLo && x <= fHi)
  return logSlope(keep.map((k) => k[0]), keep.map((k) => k[1]))
}

// ── the Allan deviation ─────────────────────────────────────────────────────

/**
 * Overlapping Allan deviation of readings y taken every tau0 seconds, at an
 * averaging time of m readings: half the mean squared difference between
 * neighbouring m-averages, square-rooted. Computed from the running sum x,
 * σ²(τ) = Σ (x[i+2m] − 2x[i+m] + x[i])² / (2 m² (N − 2m + 1)).
 */
export function allanDeviation(y, m) {
  const n = y.length
  const x = new Array(n + 1)
  x[0] = 0
  for (let i = 0; i < n; i += 1) x[i + 1] = x[i] + y[i]
  const terms = n - 2 * m + 1
  if (terms < 1) return null
  let s = 0
  for (let i = 0; i < terms; i += 1) {
    const d = x[i + 2 * m] - 2 * x[i + m] + x[i]
    s += d * d
  }
  return Math.sqrt(s / (2 * m * m * terms))
}

/**
 * Averaging times 1, 2, 4, ... up to n/8, and the deviation at each. Longer
 * times leave too few independent differences for a steady estimate.
 */
export function allanCurve(y, tau0 = 1) {
  const out = []
  for (let m = 1; m <= y.length / 8; m *= 2) out.push({ tau: m * tau0, adev: allanDeviation(y, m) })
  return out
}

/** Slope of the Allan deviation on log axes, between two averaging times. */
export function allanSlope(curve, tLo = 1, tHi = Infinity) {
  const keep = curve.filter((c) => c.tau >= tLo && c.tau <= tHi)
  return logSlope(keep.map((c) => c.tau), keep.map((c) => c.adev))
}

/** Allan deviation of white noise of sd sigma: σ/√m. */
export const adevWhite = (sigma, m) => sigma / Math.sqrt(m)

/** Of a random walk with step sigma: σ √((2m² + 1)/(6m)), about σ √(m/3). */
export const adevWalk = (sigma, m) => sigma * Math.sqrt((2 * m * m + 1) / (6 * m))

/**
 * The averaging time where white noise of w and a random walk of step r
 * give the same Allan deviation, from w/√τ = r √(τ/3): τ = √3 w/r.
 */
export const bestAveraging = (w, r) => (Math.sqrt(3) * w) / r

/** A voltage for the reader in µV or nV, to two significant figures. */
export function volts(v) {
  if (v >= 1e-7) return `${Number((v * 1e6).toPrecision(2))} µV`
  return `${Number((v * 1e9).toPrecision(2))} nV`
}

import type { Rng } from "./rng";

/**
 * State-dependent fluorescence detection.
 *
 * The bright state scatters the cycling transition and the dark state does
 * not, so one detection window yields a photon count drawn from a Poisson
 * distribution with a high mean (bright) or a background-only mean (dark).
 * Errors come from the overlap of the two distributions and from the ion
 * changing state during the window: off-resonant excitation pumps the dark
 * state into the bright manifold, and the bright state can leak to dark.
 *
 * Counts per detector:
 *  - PMT or SPAD: Poisson, counts are photons.
 *  - EMCCD: electron multiplication adds an excess noise factor F^2 = 2 on
 *    the shot noise and the camera adds read noise, modelled as a Gaussian
 *    with variance F^2 mean + readNoise^2 (SIMPLIFIED: Gaussian
 *    approximation, binned to integers; Robbins and Hadwen 2003).
 *  - sCMOS: no multiplication, so the shot noise keeps F^2 = 1 and the read
 *    noise of about one to two electrons adds in quadrature.
 */

export type DetectorKind = "pmt" | "emccd" | "scmos";

export type DetectionConfig = {
  detector: DetectorKind;
  /** Photons per second detected from a bright ion. */
  brightRate: number;
  /** Background counts per second (scatter, dark counts). */
  darkRate: number;
  /** Detection window, s. */
  time: number;
  /** Rate at which a dark ion is pumped into the bright state, 1/s. */
  darkToBright: number;
  /** Rate at which a bright ion falls into the dark state, 1/s. */
  brightToDark: number;
  /** EMCCD read noise in photoelectron-equivalent counts, rms. */
  readNoise?: number;
};

const logFact: number[] = [0];
function logFactorial(k: number): number {
  for (let i = logFact.length; i <= k; i += 1) logFact[i] = logFact[i - 1]! + Math.log(i);
  return logFact[k]!;
}

export function poissonPmf(k: number, mean: number): number {
  if (mean <= 0) return k === 0 ? 1 : 0;
  return Math.exp(k * Math.log(mean) - mean - logFactorial(k));
}

const erf = (x: number): number => {
  // Abramowitz and Stegun 7.1.26, max error 1.5e-7; good enough for binning.
  const s = Math.sign(x);
  const a = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * a);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a);
  return s * y;
};
const normalCdf = (z: number) => 0.5 * (1 + erf(z / Math.SQRT2));

function component(cfg: DetectionConfig, mean: number, nmax: number): Float64Array {
  const out = new Float64Array(nmax + 1);
  if (cfg.detector === "pmt") {
    for (let n = 0; n <= nmax; n += 1) out[n] = poissonPmf(n, mean);
    return out;
  }
  const read = cfg.readNoise ?? (cfg.detector === "scmos" ? 1.5 : 0.2);
  const excess = cfg.detector === "emccd" ? 2 : 1;
  const sigma = Math.sqrt(excess * mean + read * read);
  for (let n = 0; n <= nmax; n += 1) {
    const lo = n === 0 ? -Infinity : (n - 0.5 - mean) / sigma;
    out[n] = normalCdf((n + 0.5 - mean) / sigma) - (lo === -Infinity ? 0 : normalCdf(lo));
  }
  return out;
}

const SLICES = 48;

/**
 * Count distributions for an ion that starts dark or bright, including the
 * chance that it changes state at a random time during the window.
 */
export function countDistributions(cfg: DetectionConfig, nmax: number): { dark: Float64Array; bright: Float64Array } {
  const mu = { b: cfg.brightRate * cfg.time, d: cfg.darkRate * cfg.time };
  const build = (startMean: number, endMean: number, rate: number) => {
    const out = new Float64Array(nmax + 1);
    const stay = Math.exp(-rate * cfg.time);
    const base = component(cfg, startMean, nmax);
    for (let n = 0; n <= nmax; n += 1) out[n] = stay * base[n]!;
    if (rate > 0) {
      const du = cfg.time / SLICES;
      const weights: number[] = [];
      let total = 0;
      for (let j = 0; j < SLICES; j += 1) {
        const u = (j + 0.5) * du;
        const w = rate * Math.exp(-rate * u) * du;
        weights.push(w);
        total += w;
      }
      const target = 1 - stay;
      for (let j = 0; j < SLICES; j += 1) {
        const u = (j + 0.5) * du;
        const frac = u / cfg.time;
        const mean = startMean * frac + endMean * (1 - frac);
        const comp = component(cfg, mean, nmax);
        const w = (weights[j]! / total) * target;
        for (let n = 0; n <= nmax; n += 1) out[n] = out[n]! + w * comp[n]!;
      }
    }
    // Absorb truncation so the distribution sums to one.
    let sum = 0;
    for (let n = 0; n <= nmax; n += 1) sum += out[n]!;
    if (sum > 0) for (let n = 0; n <= nmax; n += 1) out[n] = out[n]! / sum;
    return out;
  };
  return {
    dark: build(mu.d, mu.b, cfg.darkToBright),
    bright: build(mu.b, mu.d, cfg.brightToDark),
  };
}

const cutoff = (cfg: DetectionConfig) =>
  Math.min(1500, Math.max(60, Math.ceil(cfg.brightRate * cfg.time + 10 * Math.sqrt(2 * cfg.brightRate * cfg.time + 1) + 20)));

/** A shot is called bright when the count exceeds `threshold`. */
export function detectionError(cfg: DetectionConfig, threshold: number) {
  const nmax = cutoff(cfg);
  const d = countDistributions(cfg, nmax);
  let darkMisread = 0;
  let brightMisread = 0;
  for (let n = 0; n <= nmax; n += 1) {
    if (n > threshold) darkMisread += d.dark[n]!;
    else brightMisread += d.bright[n]!;
  }
  return { darkMisread, brightMisread, average: (darkMisread + brightMisread) / 2 };
}

/** The threshold that minimises the average misread probability. */
export function optimalThreshold(cfg: DetectionConfig): number {
  const nmax = cutoff(cfg);
  const d = countDistributions(cfg, nmax);
  // Misread(thr) = sum_{n>thr} dark + sum_{n<=thr} bright, computed incrementally.
  let darkTail = 1;
  let brightHead = 0;
  let best = 0;
  let bestErr = Infinity;
  for (let thr = 0; thr <= nmax; thr += 1) {
    darkTail -= d.dark[thr]!;
    brightHead += d.bright[thr]!;
    const err = (Math.max(darkTail, 0) + brightHead) / 2;
    if (err < bestErr - 1e-18) {
      bestErr = err;
      best = thr;
    }
  }
  return best;
}

/** Readout noise as flip probabilities plus a way to draw a measured bit. */
export function makeReadout(cfg: DetectionConfig) {
  const threshold = optimalThreshold(cfg);
  const err = detectionError(cfg, threshold);
  return {
    threshold,
    ...err,
    /** `bright` is the true state. Returns the measured bit (true = bright). */
    measure(bright: boolean, rng: Rng): boolean {
      return rng.next() < (bright ? 1 - err.brightMisread : err.darkMisread);
    },
  };
}

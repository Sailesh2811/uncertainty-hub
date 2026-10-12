/**
 * Stochastic loading of optical tweezers.
 *
 * Each tweezer captures a Poisson-distributed number of atoms from the cold
 * cloud. With red-detuned light the first atom still sits in the cooling
 * light while a second one arrives, and the pair undergoes light-assisted
 * collisions that eject both. Atoms leave in pairs, so the site ends with
 * one atom if the initial number was odd and none if it was even (Schlosser
 * et al., Nature 411, 1024 (2001)). With Poisson mean mu the probability of
 * one atom is (1 - exp(-2 mu)) / 2, which approaches one half from below.
 * Experiments see 50 to 60 percent. Enhanced loading with blue-detuned light
 * (Brown et al. 2019; Jenkins et al. 2022) reaches 80 to 90 percent, modelled
 * here as a saturating probability.
 */
import type { Rng } from "./rng";
import { LOADING } from "../config/defaults";

export type LoadingMode = "collisional" | "enhanced";

/** Probability that a site ends up with one atom. */
export function fillProbability(meanAtoms: number, mode: LoadingMode = "collisional"): number {
  if (mode === "collisional") return (1 - Math.exp(-2 * meanAtoms)) / 2;
  return LOADING.enhancedFill * (1 - Math.exp(-meanAtoms));
}

/** Loads n sites. Returns 1 for an atom, 0 for empty. */
export function loadSites(n: number, meanAtoms: number, mode: LoadingMode, rng: Rng): Uint8Array {
  const out = new Uint8Array(n);
  if (mode === "collisional") {
    for (let i = 0; i < n; i += 1) out[i] = rng.poisson(meanAtoms) % 2;
  } else {
    const p = fillProbability(meanAtoms, "enhanced");
    for (let i = 0; i < n; i += 1) out[i] = rng.next() < p ? 1 : 0;
  }
  return out;
}

export type LoadingStats = {
  /** Mean fraction of sites filled. */
  fill: number;
  /** Standard deviation of the fill fraction across trials. */
  fillStd: number;
  /** Binomial prediction of that standard deviation, sqrt(p (1 - p) / n). */
  fillStdExpected: number;
  /** Histogram of the number of loaded atoms, index = count. */
  histogram: Float64Array;
  /** Probability that at least `target` atoms are loaded. */
  probEnough: number;
};

/** Monte Carlo statistics of loading an n-site array. */
export function loadingStatistics(args: { sites: number; meanAtoms: number; mode: LoadingMode; trials: number; target: number; rng: Rng }): LoadingStats {
  const { sites, meanAtoms, mode, trials, target, rng } = args;
  const histogram = new Float64Array(sites + 1);
  let sum = 0;
  let sum2 = 0;
  let enough = 0;
  for (let t = 0; t < trials; t += 1) {
    const occ = loadSites(sites, meanAtoms, mode, rng);
    let c = 0;
    for (let i = 0; i < sites; i += 1) c += occ[i]!;
    histogram[c] = histogram[c]! + 1 / trials;
    const f = c / sites;
    sum += f;
    sum2 += f * f;
    if (c >= target) enough += 1;
  }
  const mean = sum / trials;
  const p = fillProbability(meanAtoms, mode);
  return {
    fill: mean,
    fillStd: Math.sqrt(Math.max(0, sum2 / trials - mean * mean)),
    fillStdExpected: Math.sqrt((p * (1 - p)) / sites),
    histogram,
    probEnough: enough / trials,
  };
}

/** P(X >= k) for X ~ Binomial(n, p), exact by summing the pmf in log space. */
export function binomialTail(n: number, p: number, k: number): number {
  if (k <= 0) return 1;
  if (k > n) return 0;
  if (p <= 0) return 0;
  if (p >= 1) return 1;
  let logC = 0;
  // log of C(n, 0) = 0; build up the pmf iteratively.
  const lp = Math.log(p);
  const lq = Math.log(1 - p);
  let total = 0;
  for (let i = 0; i <= n; i += 1) {
    if (i > 0) logC += Math.log((n - i + 1) / i);
    if (i >= k) total += Math.exp(logC + i * lp + (n - i) * lq);
  }
  return Math.min(1, total);
}

/** Smallest array that holds at least `target` atoms with the given confidence at fill probability p. */
export function sitesNeeded(target: number, p: number, confidence: number): number {
  let n = target;
  while (n < 100 * target + 1000 && binomialTail(n, p, target) < confidence) n += 1;
  return n;
}

/**
 * Fluorescence imaging of single atoms in tweezers.
 *
 * Neutral atom readout is naturally a presence or absence measurement: an
 * atom in the site scatters light and the camera counts photons, an empty
 * site gives only background. The counts follow the Poisson model of
 * `detection.ts` (extended with sCMOS), with "bright" meaning an atom is
 * present and "dark" meaning the site is empty. The atom can be lost during
 * the exposure, which looks like a transition from bright to dark.
 *
 * To read a qubit state, one hyperfine state is first pushed out of the trap
 * with light resonant on the cycling transition, so an atom is found only if
 * it was in the other state. The loss of an atom looks the same as the pushed
 * state, which is why survival imaging and erasure checks matter.
 */
import { countDistributions, detectionError, optimalThreshold, type DetectionConfig, type DetectorKind } from "./detection";
import type { Rng } from "./rng";

export type ImagingInput = {
  detector: DetectorKind;
  /** Scattered photons per second per atom. */
  scatterRate: number;
  /** Overall detection efficiency (solid angle, optics, quantum efficiency). */
  efficiency: number;
  exposureS: number;
  /** Mean background counts per site over the whole exposure. */
  background: number;
  readNoise: number;
  /** Probability to lose the atom per second of imaging. */
  lossPerSecond: number;
};

export function imagingConfig(i: ImagingInput): DetectionConfig {
  const lossRate = i.lossPerSecond >= 1 ? 1e6 : -Math.log(1 - i.lossPerSecond);
  return {
    detector: i.detector,
    brightRate: i.scatterRate * i.efficiency,
    darkRate: i.background / i.exposureS,
    time: i.exposureS,
    darkToBright: 0,
    brightToDark: lossRate,
    readNoise: i.readNoise,
  };
}

/** Mean detected photons from an atom over the exposure. */
export function photonBudget(i: ImagingInput): number {
  return i.scatterRate * i.efficiency * i.exposureS;
}

export type ImagingPerformance = {
  /** Mean detected photons from an atom, and the background mean. */
  signal: number;
  background: number;
  threshold: number;
  /** Probability an atom is called absent (loss during the exposure or a low count). */
  falseNegative: number;
  /** Probability an empty site is called occupied. */
  falsePositive: number;
  /** One minus the mean misread probability. */
  fidelity: number;
  /** Probability the atom is still in the trap after the exposure. */
  survival: number;
  /** Signal over the noise of the difference at the bright mean. */
  snr: number;
};

export function imagingPerformance(i: ImagingInput): ImagingPerformance {
  const cfg = imagingConfig(i);
  const threshold = optimalThreshold(cfg);
  const err = detectionError(cfg, threshold);
  const signal = photonBudget(i);
  const noise = Math.sqrt(signal + i.background + i.readNoise * i.readNoise + 1e-12);
  return {
    signal,
    background: i.background,
    threshold,
    falseNegative: err.brightMisread,
    falsePositive: err.darkMisread,
    fidelity: 1 - err.average,
    survival: 1 - i.lossPerSecond >= 1 ? 1 : Math.pow(1 - i.lossPerSecond, i.exposureS),
    snr: signal / noise,
  };
}

/** Fidelity and survival against exposure time, for the trade-off plot. */
export function exposureSweep(base: ImagingInput, exposures: number[]): { exposure: number[]; fidelity: number[]; survival: number[]; falseNegative: number[] } {
  const fidelity: number[] = [];
  const survival: number[] = [];
  const falseNegative: number[] = [];
  for (const e of exposures) {
    const p = imagingPerformance({ ...base, exposureS: e, background: (base.background / base.exposureS) * e });
    fidelity.push(p.fidelity);
    survival.push(p.survival);
    falseNegative.push(p.falseNegative);
  }
  return { exposure: exposures, fidelity, survival, falseNegative };
}

/** Photon count histograms for the plot: present and absent. */
export function imagingHistograms(i: ImagingInput, nmax?: number): { counts: number[]; present: Float64Array; absent: Float64Array; threshold: number } {
  const cfg = imagingConfig(i);
  const top = nmax ?? Math.min(1500, Math.ceil(photonBudget(i) * 1.8 + 40));
  const d = countDistributions(cfg, top);
  return { counts: Array.from({ length: top + 1 }, (_, n) => n), present: d.bright, absent: d.dark, threshold: optimalThreshold(cfg) };
}

/** Simulates imaging an array: returns the detected occupancy and how many atoms were lost in the exposure. */
export function simulateImage(occupancy: Uint8Array, i: ImagingInput, rng: Rng): { detected: Uint8Array; survivors: Uint8Array; lost: number; misreads: number } {
  const perf = imagingPerformance(i);
  const detected = new Uint8Array(occupancy.length);
  const survivors = new Uint8Array(occupancy.length);
  let lost = 0;
  let misreads = 0;
  for (let k = 0; k < occupancy.length; k += 1) {
    if (occupancy[k]) {
      if (rng.next() < 1 - perf.survival) {
        lost += 1;
      } else survivors[k] = 1;
      // Atoms lost during the exposure can still be seen if lost late; the false negative rate counts both.
      detected[k] = rng.next() < perf.falseNegative ? 0 : 1;
    } else detected[k] = rng.next() < perf.falsePositive ? 1 : 0;
    if (detected[k] !== occupancy[k]) misreads += 1;
  }
  return { detected, survivors, lost, misreads };
}

export type StateReadout = {
  /** P(read "F=2" | true F=2), P(read "F=2" | true F=1) and the matching rows for the other states. */
  p2given2: number;
  p2given1: number;
  /** Probability that a lost atom is misread as F=2. */
  lossAsTwo: number;
  fidelity: number;
};

/**
 * State-selective readout by push-out: remove F=2 atoms, then image. An atom
 * found present is read as F=1, one that is absent as F=2. Imperfect push-out
 * leaves some F=2 atoms behind (read as F=1), and any atom lost before or
 * during imaging looks like F=2.
 */
export function stateSelectiveReadout(args: { imaging: ImagingPerformance; pushOutFidelity: number; priorLoss: number }): StateReadout {
  const { imaging, pushOutFidelity, priorLoss } = args;
  // True F=2: pushed out with probability pushOutFidelity, then read absent; a surviving F=2 atom is read as F=1.
  const p2given2 = pushOutFidelity * (1 - imaging.falsePositive) + (1 - pushOutFidelity) * imaging.falseNegative;
  // True F=1: read as F=2 when lost or missed.
  const present = (1 - priorLoss) * (1 - imaging.falseNegative);
  const p2given1 = 1 - present;
  return { p2given2, p2given1, lossAsTwo: 1, fidelity: 1 - (1 - p2given2 + p2given1) / 2 };
}

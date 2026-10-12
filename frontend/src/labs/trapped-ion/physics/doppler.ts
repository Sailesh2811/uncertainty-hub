import { HBAR, KB, TWO_PI } from "./constants";
import { createRng } from "./rng";

/**
 * Doppler cooling of a single trapped ion.
 *
 * SIMPLIFIED MODEL, and the panel says so. The ion is a three-level system
 * (S ground, P excited, D metastable) with the hyperfine structure collapsed:
 * the sidebands that keep the 171Yb+ F=0 level coupled are assumed present.
 * Cooling is the standard one-dimensional two-beam model (Wineland and Itano,
 * Phys. Rev. A 20, 1521 (1979); Leibfried et al., RMP 75, 281 (2003)) with the
 * fluorescence emitted along the beam axis, which reproduces the textbook
 * limit T_D = hbar Gamma / 2 kB at the optimum detuning.
 */

export type ScatterInput = {
  /** Natural linewidth of the S-P transition, rad/s. */
  gamma: number;
  /** Laser detuning from resonance, rad/s (negative is red). */
  delta: number;
  /** Total saturation parameter I / I_sat summed over beams. */
  sTotal: number;
  /** Probability that a P decay goes to D instead of S (0.005 for 171Yb+, Olmschenk 2007). */
  branchingToD: number;
  /** Effective D to S return rate set by the repump laser, 1/s. */
  repumpRate: number;
};

export type ScatterResult = {
  rho: { S: number; P: number; D: number };
  /** Photons scattered on the S-P line per second. */
  rate: number;
};

/**
 * Steady-state populations from rate equations. The S-P pair is the usual
 * saturated two-level system, rho_PP = (s/2) / (1 + s + (2 delta / Gamma)^2);
 * population leaking to D at rate Gamma * b * rho_P returns at the repump
 * rate. A weak repump parks the ion in D and the fluorescence disappears.
 */
export function scatteringRates(p: ScatterInput): ScatterResult {
  const x = (2 * p.delta) / p.gamma;
  const e = p.sTotal / 2 / (1 + p.sTotal + x * x);
  const leak = (e * p.gamma * p.branchingToD) / Math.max(p.repumpRate, 1e-30);
  const D = leak / (1 + leak);
  const P = e / (1 + leak);
  return { rho: { S: 1 - P - D, P, D }, rate: p.gamma * (1 - p.branchingToD) * P };
}

export type CoolingInput = { gamma: number; delta: number; sTotal: number };

/** Doppler limit in kelvin, or Infinity when the detuning does not cool. */
export function dopplerLimitK(p: CoolingInput): number {
  const x = (2 * p.delta) / p.gamma;
  if (x >= 0) return Number.POSITIVE_INFINITY;
  return (HBAR * p.gamma * (1 + p.sTotal + x * x)) / (-4 * x) / KB;
}

/**
 * Friction coefficient beta (force = -beta v) and momentum diffusion D_p for
 * two counter-propagating beams, valid for velocities well inside the
 * capture range. Heating from absorption and from emission each contribute
 * hbar^2 k^2 R to the second moment of momentum.
 */
export function frictionAndDiffusion(p: CoolingInput & { k: number }): {
  beta: number;
  momentumDiffusion: number;
  scatterTotal: number;
} {
  const x = (2 * p.delta) / p.gamma;
  const denom = 1 + p.sTotal + x * x;
  const beta = (-2 * HBAR * p.k * p.k * p.sTotal * x) / (denom * denom);
  const scatterTotal = ((p.gamma / 2) * p.sTotal) / denom;
  const momentumDiffusion = HBAR * HBAR * p.k * p.k * scatterTotal;
  return { beta, momentumDiffusion, scatterTotal };
}

export type CoolingRunInput = CoolingInput & {
  mass: number;
  /** Trap angular frequency along the cooled axis, rad/s. */
  omega: number;
  wavelength: number;
  startTemperatureK: number;
  duration: number;
  samples: number;
  seed?: number;
  /** Independent trajectories averaged together. */
  ensemble?: number;
};

export type CoolingRun = {
  t: Float64Array;
  /** Mean energy per mode in kelvin (E / kB). */
  energyK: Float64Array;
  /** Mean phonon number, E / (hbar omega) - 1/2. */
  nbar: Float64Array;
  limitK: number;
  /** Friction rate beta / m, 1/s. Energy relaxes at this rate. */
  relaxationRate: number;
};

/**
 * Langevin integration of the ion in the harmonic well with the friction and
 * diffusion above (BAOAB splitting, exact Ornstein-Uhlenbeck step). The
 * stationary state has <E> = kB T_D for a one-dimensional oscillator.
 */
export function dopplerCoolingTrajectory(p: CoolingRunInput): CoolingRun {
  const k = TWO_PI / p.wavelength;
  const { beta, momentumDiffusion } = frictionAndDiffusion({ ...p, k });
  const limitK = dopplerLimitK(p);
  const gammaF = beta / p.mass;
  const rng = createRng(p.seed ?? 1);
  const ensemble = Math.max(1, p.ensemble ?? 1);

  const period = TWO_PI / p.omega;
  const steps = Math.min(Math.ceil((p.duration / period) * 32), 60000);
  const dt = p.duration / steps;
  const every = Math.max(1, Math.floor(steps / p.samples));
  const count = Math.floor(steps / every) + 1;

  const t = new Float64Array(count);
  const energyK = new Float64Array(count);
  const nbar = new Float64Array(count);

  const w2 = p.omega * p.omega;
  const decay = Math.exp(-gammaF * dt);
  // Equilibrium velocity variance D_p / (m beta) when cooling; when the
  // friction is negative the same expression is unphysical, so the heating is
  // integrated as unbounded diffusion instead.
  const heating = gammaF <= 0;
  const noiseVar = heating
    ? (2 * momentumDiffusion * dt) / (p.mass * p.mass)
    : (momentumDiffusion / (p.mass * beta)) * (1 - decay * decay);
  const noiseSd = Math.sqrt(Math.max(noiseVar, 0));
  const heatDecay = heating ? 1 - gammaF * dt : decay;

  for (let run = 0; run < ensemble; run += 1) {
    const kT0 = KB * p.startTemperatureK;
    let x = Math.sqrt(kT0 / (p.mass * w2)) * rng.normal();
    let v = Math.sqrt(kT0 / p.mass) * rng.normal();
    let idx = 0;
    for (let i = 0; i <= steps; i += 1) {
      if (i % every === 0 && idx < count) {
        const e = 0.5 * p.mass * v * v + 0.5 * p.mass * w2 * x * x;
        t[idx] = i * dt;
        energyK[idx] = energyK[idx]! + e / KB / ensemble;
        idx += 1;
      }
      v -= (w2 * x * dt) / 2;
      x += (v * dt) / 2;
      v = v * heatDecay + noiseSd * rng.normal();
      x += (v * dt) / 2;
      v -= (w2 * x * dt) / 2;
    }
  }
  for (let i = 0; i < count; i += 1) nbar[i] = (energyK[i]! * KB) / (HBAR * p.omega) - 0.5;
  return { t, energyK, nbar, limitK, relaxationRate: gammaF };
}

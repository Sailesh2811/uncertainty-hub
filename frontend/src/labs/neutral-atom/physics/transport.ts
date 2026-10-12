/**
 * Moving a tweezer: minimum-jerk trajectories and the atom's response.
 *
 * An AOD sweeps the focus of a tweezer across the array. The atom follows as
 * long as the trap can supply the acceleration; the largest restoring force
 * of a Gaussian well is 2 U0 exp(-1/2) / w at a displacement w/2 from the
 * centre. A smooth (minimum-jerk) sweep keeps the peak acceleration low.
 */
import { AMU, KB } from "./constants";
import type { Rng } from "./rng";

/** Minimum jerk position profile, tau in [0, 1]: 10 tau^3 - 15 tau^4 + 6 tau^5. */
export function minimumJerk(tau: number): number {
  const t = Math.min(1, Math.max(0, tau));
  return t * t * t * (10 - 15 * t + 6 * t * t);
}

/** Peak acceleration of a minimum jerk move of distance d in time T, m/s^2 (5.77 d / T^2). */
export function peakAcceleration(distance: number, duration: number): number {
  return (10 / Math.sqrt(3)) * distance / (duration * duration);
}

/** Largest acceleration the Gaussian trap can hold against, m/s^2. */
export function maxHoldAcceleration(depthJ: number, waist: number, massAmu: number): number {
  return (2 * depthJ * Math.exp(-0.5)) / (waist * massAmu * AMU);
}

/** Shortest move time that keeps the peak acceleration at `fraction` of the trap limit. */
export function minimumMoveTime(distance: number, depthJ: number, waist: number, massAmu: number, fraction = 0.1): number {
  const a = fraction * maxHoldAcceleration(depthJ, waist, massAmu);
  return Math.sqrt(((10 / Math.sqrt(3)) * distance) / a);
}

export type MoveResult = {
  /** Fraction of the thermal ensemble still bound at the end. */
  survival: number;
  /** Mean energy gain of the survivors, as K (E / kB). */
  heatingK: number;
  /** Trajectory of one sample atom relative to the trap centre, for plotting. */
  sample: { t: Float64Array; offset: Float64Array };
};

/**
 * Moves a tweezer by `distance` in `duration` and follows a thermal ensemble
 * of atoms with RK4 in the 1D Gaussian well along the move. An atom is lost
 * if it ends more than two waists from the trap centre.
 */
export function simulateMove(args: {
  distance: number;
  duration: number;
  depthJ: number;
  waist: number;
  massAmu: number;
  temperatureK: number;
  atoms: number;
  steps: number;
  rng: Rng;
}): MoveResult {
  const { distance, duration, depthJ, waist, massAmu, temperatureK, atoms, steps, rng } = args;
  const m = massAmu * AMU;
  const omega = Math.sqrt((4 * depthJ) / (m * waist * waist));
  const sigV = Math.sqrt((KB * temperatureK) / m);
  const sigX = sigV / omega;
  const dt = duration / steps;
  let survivors = 0;
  let heat = 0;
  const sampleT = new Float64Array(steps + 1);
  const sampleOff = new Float64Array(steps + 1);

  const force = (x: number, xc: number) => {
    const d = x - xc;
    return (-4 * depthJ * d * Math.exp((-2 * d * d) / (waist * waist))) / (waist * waist);
  };

  for (let a = 0; a < atoms; a += 1) {
    let x = rng.normal() * sigX;
    let v = rng.normal() * sigV;
    const record = a === 0;
    const track = (i: number, xc: number) => {
      sampleT[i] = i * dt;
      sampleOff[i] = x - xc;
    };
    if (record) track(0, 0);
    for (let i = 0; i < steps; i += 1) {
      const t = i * dt;
      const c0 = distance * minimumJerk(t / duration);
      const ch = distance * minimumJerk((t + dt / 2) / duration);
      const c1 = distance * minimumJerk((t + dt) / duration);
      const k1x = v;
      const k1v = force(x, c0) / m;
      const k2x = v + 0.5 * dt * k1v;
      const k2v = force(x + 0.5 * dt * k1x, ch) / m;
      const k3x = v + 0.5 * dt * k2v;
      const k3v = force(x + 0.5 * dt * k2x, ch) / m;
      const k4x = v + dt * k3v;
      const k4v = force(x + dt * k3x, c1) / m;
      x += (dt / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
      v += (dt / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
      if (record) track(i + 1, c1);
    }
    const off = x - distance;
    if (Math.abs(off) < 2 * waist) {
      survivors += 1;
      const e = 0.5 * m * v * v + depthJ * (1 - Math.exp((-2 * off * off) / (waist * waist)));
      heat += e / KB;
    }
  }
  return { survival: survivors / atoms, heatingK: survivors > 0 ? heat / survivors : 0, sample: { t: sampleT, offset: sampleOff } };
}

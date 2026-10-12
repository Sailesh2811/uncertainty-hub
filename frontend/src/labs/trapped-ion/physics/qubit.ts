import { TWO_PI } from "./constants";

/**
 * A two-level qubit under resonant or detuned driving.
 *
 * H = (delta / 2) sigma_z + (omega / 2)(cos(phase) sigma_x + sin(phase) sigma_y)
 * so the Bloch vector rotates about (omega cos(phase), omega sin(phase), delta)
 * at the generalised Rabi frequency W = sqrt(omega^2 + delta^2). The Bloch
 * vector convention here has the down state at z = -1 (the ground state, and
 * the dark state in detection) and the up state at z = +1.
 */

export type Vec3 = [number, number, number];
export type Pulse = { omega: number; delta: number; phase: number };

/** Exact rotation of a Bloch vector by a pulse of duration t (Rodrigues). */
export function blochRotate(v: Vec3, pulse: Pulse, t: number): Vec3 {
  const W = Math.hypot(pulse.omega, pulse.delta);
  if (W === 0) return [...v];
  const nx = (pulse.omega * Math.cos(pulse.phase)) / W;
  const ny = (pulse.omega * Math.sin(pulse.phase)) / W;
  const nz = pulse.delta / W;
  const th = W * t;
  const c = Math.cos(th);
  const s = Math.sin(th);
  const dot = nx * v[0] + ny * v[1] + nz * v[2];
  const cx = ny * v[2] - nz * v[1];
  const cy = nz * v[0] - nx * v[2];
  const cz = nx * v[1] - ny * v[0];
  return [
    v[0] * c + cx * s + nx * dot * (1 - c),
    v[1] * c + cy * s + ny * dot * (1 - c),
    v[2] * c + cz * s + nz * dot * (1 - c),
  ];
}

/** Probability of finding the up state. */
export const upProbability = (v: Vec3) => (1 + v[2]) / 2;

/**
 * Integrates the Bloch equation dr/dt = Omega x r with RK4. This is the
 * numerical Schrodinger solution used to cross-check the closed form and to
 * handle pulses whose parameters change in time (see `integrateShaped`).
 */
export function integratePulse(v0: Vec3, pulse: Pulse, t: number, steps: number): Vec3 {
  const ox = pulse.omega * Math.cos(pulse.phase);
  const oy = pulse.omega * Math.sin(pulse.phase);
  const oz = pulse.delta;
  const f = (r: Vec3): Vec3 => [oy * r[2] - oz * r[1], oz * r[0] - ox * r[2], ox * r[1] - oy * r[0]];
  const h = t / steps;
  let r: Vec3 = [...v0];
  for (let i = 0; i < steps; i += 1) {
    const k1 = f(r);
    const k2 = f([r[0] + (h / 2) * k1[0], r[1] + (h / 2) * k1[1], r[2] + (h / 2) * k1[2]]);
    const k3 = f([r[0] + (h / 2) * k2[0], r[1] + (h / 2) * k2[1], r[2] + (h / 2) * k2[2]]);
    const k4 = f([r[0] + h * k3[0], r[1] + h * k3[1], r[2] + h * k3[2]]);
    r = [
      r[0] + (h / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]),
      r[1] + (h / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]),
      r[2] + (h / 6) * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]),
    ];
  }
  return r;
}

/**
 * A Rabi trace: Bloch vector and up-probability sampled over a pulse. Uses the
 * closed form, so it is exact at any length.
 */
export function rabiTrace(pulse: Pulse, duration: number, samples: number) {
  const t = new Float64Array(samples + 1);
  const up = new Float64Array(samples + 1);
  const bloch = new Float64Array((samples + 1) * 3);
  for (let i = 0; i <= samples; i += 1) {
    const time = (i / samples) * duration;
    const v = blochRotate([0, 0, -1], pulse, time);
    t[i] = time;
    up[i] = upProbability(v);
    bloch.set(v, i * 3);
  }
  return { t, up, bloch };
}

export type Dephasing = {
  /** Std of a quasi-static detuning that is constant within one shot, rad/s. */
  sigma: number;
  /** Markovian dephasing rate from noise that changes within a shot, 1/s. */
  gammaPhi: number;
};

/**
 * Ramsey coherence. Quasi-static Gaussian detuning noise averages to
 * exp(-sigma^2 tau^2 / 2); fast noise adds exp(-gammaPhi tau). Together
 * T2* = sqrt(2) / sigma in the quasi-static limit.
 */
export function ramseyContrast(p: Dephasing & { tau: number }): number {
  return Math.exp(-(p.sigma * p.sigma * p.tau * p.tau) / 2 - p.gammaPhi * p.tau);
}

/** Spin echo refocuses the quasi-static part and keeps the fast part. */
export function echoContrast(p: Dephasing & { tau: number }): number {
  return Math.exp(-p.gammaPhi * p.tau);
}

/** Ramsey fringe: P(up) after two pi/2 pulses with free evolution tau at detuning delta. */
export function ramseyFringe(p: Dephasing & { tau: number; delta: number }): number {
  return 0.5 * (1 + ramseyContrast(p) * Math.cos(p.delta * p.tau));
}

export type Transition = "clock" | "zeeman";

/**
 * Magnetic field sensitivity of 171Yb+ qubit transitions.
 * Clock (F=0,mF=0 to F=1,mF=0): second order, 310.8 Hz/G^2 (Olmschenk et al.,
 * PRA 76, 052314 (2007)). Zeeman (F=0 to F=1,mF=+-1): first order, 1.4 MHz/G.
 * Dephasing from field noise sigma_B at bias B0: clock 2 * 310.8 * B0 * sigma_B
 * Hz (the derivative of the quadratic shift), Zeeman 1.4 MHz/G * sigma_B.
 */
export function clockSensitivity(p: {
  fieldGauss: number;
  sigmaFieldGauss: number;
  transition: Transition;
}): { shiftHz: number; sigmaRadPerS: number; t2StarSeconds: number } {
  const K2 = 310.8; // Hz / G^2
  const K1 = 1.4e6; // Hz / G
  if (p.transition === "clock") {
    const sigmaHz = 2 * K2 * p.fieldGauss * p.sigmaFieldGauss;
    const sigma = TWO_PI * sigmaHz;
    return { shiftHz: K2 * p.fieldGauss ** 2, sigmaRadPerS: sigma, t2StarSeconds: sigma > 0 ? Math.SQRT2 / sigma : Infinity };
  }
  const sigma = TWO_PI * K1 * p.sigmaFieldGauss;
  return { shiftHz: K1 * p.fieldGauss, sigmaRadPerS: sigma, t2StarSeconds: sigma > 0 ? Math.SQRT2 / sigma : Infinity };
}

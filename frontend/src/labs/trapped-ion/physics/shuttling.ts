import { E_CHARGE, HBAR, K_COULOMB } from "./constants";
import { axialModes, equilibrium1D, lengthScale } from "./ionChain";
import { rectPotential, type SurfaceGeometry } from "./potentials";

/**
 * Ion transport in a segmented surface trap.
 *
 * DC waveforms: for each instant a minimum-norm set of segment voltages is
 * solved so the axial potential at the ion height has a stationary point at
 * the commanded position with the commanded curvature (two linear
 * constraints on the voltages; the segment potentials are the analytic
 * rectangle potentials of `potentials.ts`). The well position follows a
 * minimum-jerk profile. SIMPLIFIED: real waveforms also hold radial
 * frequencies, tilt angles and the RF null, and are optimised over many more
 * constraints (Blakestad et al., PRA 84, 032314 (2011)).
 *
 * Excitation: the ion is integrated classically with RK4 in the full
 * time-dependent axial potential; the energy left in the well afterwards,
 * divided by hbar omega, is the excess phonon number. A classical estimate
 * of the added energy, which is the right scale for hot transport and a lower
 * bound for a ground-state ion's added quanta.
 */

export const minimumJerk = (s: number) => {
  const u = Math.min(Math.max(s, 0), 1);
  return u * u * u * (10 - 15 * u + 6 * u * u);
};

const FD = 2e-6;

/** Derivatives of the axial potential of each segment at x, 4th-order stencils. */
function basisDerivatives(geo: SurfaceGeometry, x: number) {
  const K = geo.dc.length;
  const d1 = new Float64Array(K);
  const d2 = new Float64Array(K);
  for (let k = 0; k < K; k += 1) {
    const f = (dx: number) => rectPotential(geo.dc[k]!, x + dx, 0, geo.height);
    const fm2 = f(-2 * FD);
    const fm1 = f(-FD);
    const f0 = f(0);
    const fp1 = f(FD);
    const fp2 = f(2 * FD);
    d1[k] = (fm2 - 8 * fm1 + 8 * fp1 - fp2) / (12 * FD);
    d2[k] = (-fm2 + 16 * fm1 - 30 * f0 + 16 * fp1 - fp2) / (12 * FD * FD);
  }
  return { d1, d2 };
}

export type WellSolution = { volts: Float64Array; saturated: boolean };

/**
 * Voltages with phi'(x) = 0 and phi''(x) = curvature (V/m^2), minimum
 * Euclidean norm, clamped to +-limit. `saturated` is true if the clamp bit.
 */
export function wellVoltages(args: {
  geometry: SurfaceGeometry;
  x: number;
  curvature: number;
  limit: number;
}): WellSolution {
  const { d1, d2 } = basisDerivatives(args.geometry, args.x);
  const K = d1.length;
  let a = 0;
  let b = 0;
  let c = 0;
  for (let k = 0; k < K; k += 1) {
    a += d1[k]! * d1[k]!;
    b += d1[k]! * d2[k]!;
    c += d2[k]! * d2[k]!;
  }
  // (F F^T) lambda = [0, curvature], F^T lambda = volts.
  const det = a * c - b * b;
  const l1 = (-b * args.curvature) / det;
  const l2 = (a * args.curvature) / det;
  const volts = new Float64Array(K);
  let saturated = false;
  for (let k = 0; k < K; k += 1) {
    let v = l1 * d1[k]! + l2 * d2[k]!;
    if (Math.abs(v) > args.limit) {
      v = Math.sign(v) * args.limit;
      saturated = true;
    }
    volts[k] = v;
  }
  return { volts, saturated };
}

export type TransportResult = {
  t: Float64Array;
  /** Commanded well position at each waveform sample. */
  wellX: Float64Array;
  /** Segment voltages, row-major (steps + 1) by segments. */
  volts: Float64Array;
  segments: number;
  excessQuanta: number;
  saturated: boolean;
  maxVoltage: number;
  /** Ion position at each waveform sample. */
  ionX: Float64Array;
};

export function transport(args: {
  geometry: SurfaceGeometry;
  mass: number;
  from: number;
  to: number;
  /** Axial angular frequency held during transport, rad/s. */
  omega: number;
  limit: number;
  steps: number;
  duration: number;
}): TransportResult {
  const geo = args.geometry;
  const K = geo.dc.length;
  const kappa = (args.mass * args.omega * args.omega) / E_CHARGE;
  const n = args.steps;
  const t = new Float64Array(n + 1);
  const wellX = new Float64Array(n + 1);
  const volts = new Float64Array((n + 1) * K);
  let saturated = false;
  let maxV = 0;
  for (let j = 0; j <= n; j += 1) {
    const s = j / n;
    t[j] = s * args.duration;
    wellX[j] = args.from + (args.to - args.from) * minimumJerk(s);
    const sol = wellVoltages({ geometry: geo, x: wellX[j]!, curvature: kappa, limit: args.limit });
    saturated = saturated || sol.saturated;
    for (let k = 0; k < K; k += 1) {
      volts[j * K + k] = sol.volts[k]!;
      maxV = Math.max(maxV, Math.abs(sol.volts[k]!));
    }
  }

  // Table of segment-potential gradients on a 1 micrometre grid.
  const margin = 400e-6;
  const x0 = Math.min(args.from, args.to) - margin;
  const x1 = Math.max(args.from, args.to) + margin;
  const dx = 1e-6;
  const cells = Math.ceil((x1 - x0) / dx);
  const table = new Float64Array((cells + 1) * K);
  for (let i = 0; i <= cells; i += 1) {
    const x = x0 + i * dx;
    for (let k = 0; k < K; k += 1) {
      const f = (d: number) => rectPotential(geo.dc[k]!, x + d, 0, geo.height);
      table[i * K + k] = (f(-2 * FD) - 8 * f(-FD) + 8 * f(FD) - f(2 * FD)) / (12 * FD);
    }
  }
  const force = (x: number, time: number) => {
    const u = Math.min(Math.max((x - x0) / dx, 0), cells - 1e-9);
    const i = Math.floor(u);
    const fr = u - i;
    const p = Math.min(Math.max((time / args.duration) * n, 0), n - 1e-9);
    const j = Math.floor(p);
    const w = p - j;
    let sum = 0;
    for (let k = 0; k < K; k += 1) {
      const g = table[i * K + k]! * (1 - fr) + table[(i + 1) * K + k]! * fr;
      const v = volts[j * K + k]! * (1 - w) + volts[(j + 1) * K + k]! * w;
      sum += v * g;
    }
    return -E_CHARGE * sum;
  };

  // Start at rest in the actual minimum near the commanded start.
  const settle = (x: number, row: number) => {
    let pos = x;
    for (let it = 0; it < 30; it += 1) {
      const { d1, d2 } = basisDerivatives(geo, pos);
      let g1 = 0;
      let g2 = 0;
      for (let k = 0; k < K; k += 1) {
        g1 += volts[row * K + k]! * d1[k]!;
        g2 += volts[row * K + k]! * d2[k]!;
      }
      if (g2 <= 0) break;
      const step = g1 / g2;
      pos -= step;
      if (Math.abs(step) < 1e-12) break;
    }
    return pos;
  };
  const period = (2 * Math.PI) / args.omega;
  const dt = Math.min(args.duration / (n * 4), period / 40);
  const total = Math.ceil(args.duration / dt);
  const h = args.duration / total;
  let x = settle(args.from, 0);
  let v = 0;
  const ionX = new Float64Array(n + 1);
  ionX[0] = x;
  let nextSample = 1;
  const acc = (xx: number, tt: number) => force(xx, tt) / args.mass;
  for (let i = 0; i < total; i += 1) {
    const tt = i * h;
    const k1x = v;
    const k1v = acc(x, tt);
    const k2x = v + (h / 2) * k1v;
    const k2v = acc(x + (h / 2) * k1x, tt + h / 2);
    const k3x = v + (h / 2) * k2v;
    const k3v = acc(x + (h / 2) * k2x, tt + h / 2);
    const k4x = v + h * k3v;
    const k4v = acc(x + h * k3x, tt + h);
    x += (h / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
    v += (h / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
    while (nextSample <= n && (i + 1) * h >= (nextSample / n) * args.duration - 1e-18) {
      ionX[nextSample] = x;
      nextSample += 1;
    }
  }

  // Energy above the final well bottom.
  const xEnd = settle(args.to, n);
  const phiEnd = (pos: number) => {
    let s = 0;
    for (let k = 0; k < K; k += 1) s += volts[n * K + k]! * rectPotential(geo.dc[k]!, pos, 0, geo.height);
    return s;
  };
  const energy = 0.5 * args.mass * v * v + E_CHARGE * (phiEnd(x) - phiEnd(xEnd));
  return {
    t,
    wellX,
    volts,
    segments: K,
    excessQuanta: Math.max(0, energy) / (HBAR * args.omega),
    saturated,
    maxVoltage: maxV,
    ionX,
  };
}

/**
 * Separation of a two-ion crystal by splitting one well into two.
 * U(x, s) = m w^2 [ (1 - s) x^2 / 2 + s (x^2 - D^2)^2 / (8 D^2) ], s going
 * 0 to 1 with a minimum-jerk profile. The curvature at the centre passes
 * through zero at s = 2/3, which is where the heating comes from. The ions
 * interact by the Coulomb force. SIMPLIFIED: a one-dimensional model
 * potential, not a computed electrode waveform.
 */
export function separate(args: { mass: number; omega: number; duration: number; steps: number; halfSeparation?: number }) {
  const w2 = args.omega * args.omega;
  const D = args.halfSeparation ?? 100e-6;
  const ell = lengthScale(args.mass, args.omega);
  let x1 = -(0.5 ** (2 / 3)) * ell;
  let x2 = -x1;
  let v1 = 0;
  let v2 = 0;
  const kc = K_COULOMB * E_CHARGE * E_CHARGE;
  const force = (x: number, other: number, s: number) => {
    // -dU/dx for the model potential, plus the Coulomb repulsion from the other ion.
    const dU = args.mass * w2 * ((1 - s) * x + (s * x * (x * x - D * D)) / (2 * D * D));
    const d = x - other;
    return -dU + (kc * Math.sign(d)) / (d * d);
  };
  const period = (2 * Math.PI) / args.omega;
  const dt = Math.min(args.duration / Math.max(args.steps, 1), period / 40);
  const total = Math.ceil(args.duration / dt);
  const h = args.duration / total;
  const m = args.mass;
  for (let i = 0; i < total; i += 1) {
    const t = i * h;
    const sAt = (tt: number) => minimumJerk(tt / args.duration);
    const f = (a: number, b: number, c: number, d: number, tt: number) => {
      const s = sAt(tt);
      return [c, d, force(a, b, s) / m, force(b, a, s) / m] as const;
    };
    const k1 = f(x1, x2, v1, v2, t);
    const k2 = f(x1 + (h / 2) * k1[0], x2 + (h / 2) * k1[1], v1 + (h / 2) * k1[2], v2 + (h / 2) * k1[3], t + h / 2);
    const k3 = f(x1 + (h / 2) * k2[0], x2 + (h / 2) * k2[1], v1 + (h / 2) * k2[2], v2 + (h / 2) * k2[3], t + h / 2);
    const k4 = f(x1 + h * k3[0], x2 + h * k3[1], v1 + h * k3[2], v2 + h * k3[3], t + h);
    x1 += (h / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]);
    x2 += (h / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
    v1 += (h / 6) * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]);
    v2 += (h / 6) * (k1[3] + 2 * k2[3] + 2 * k3[3] + k4[3]);
  }
  // Energy of each ion above its own well bottom at s = 1 (wells at -D and +D; the small Coulomb shift of the minima is ignored).
  const U = (x: number) => (m * w2 * (x * x - D * D) ** 2) / (8 * D * D);
  const e1 = 0.5 * m * v1 * v1 + U(x1);
  const e2 = 0.5 * m * v2 * v2 + U(x2);
  return { excessQuanta: Math.max(0, (e1 + e2) / 2) / (HBAR * args.omega), finalSeparation: x2 - x1 };
}

/**
 * Sympathetic cooling: a coolant ion is laser cooled at rate `coolantRate`
 * and the Coulomb coupling carries away the energy of every mode in
 * proportion to the mode's kinetic energy that sits on the coolant ion,
 * e_{c,m}^2 for the mass-weighted eigenvector. The rates therefore sum to
 * the coolant rate.
 */
export function sympatheticRates(args: { masses: number[]; coolantIndex: number; coolantRate: number }) {
  const n = args.masses.length;
  const modes = axialModes(equilibrium1D(n), args.masses);
  const rates = new Float64Array(n);
  for (let m = 0; m < n; m += 1) {
    const e = modes.vectors[args.coolantIndex * n + m]!;
    rates[m] = args.coolantRate * e * e;
  }
  return { rates, freqs: modes.freqs };
}

/** Mean phonon number of each mode over time under sympathetic cooling. */
export function sympatheticRun(args: {
  masses: number[];
  coolantIndex: number;
  coolantRate: number;
  startNbar: number;
  floorNbar: number;
  duration: number;
  samples: number;
}) {
  const { rates, freqs } = sympatheticRates(args);
  const n = rates.length;
  const t = new Float64Array(args.samples + 1);
  const nbar = new Float64Array((args.samples + 1) * n);
  for (let i = 0; i <= args.samples; i += 1) {
    const time = (i / args.samples) * args.duration;
    t[i] = time;
    for (let m = 0; m < n; m += 1) {
      nbar[i * n + m] = args.floorNbar + (args.startNbar - args.floorNbar) * Math.exp(-rates[m]! * time);
    }
  }
  return { t, nbar, rates, freqs, modes: n };
}

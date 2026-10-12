import { jacobiEigen } from "./linalg";
import { E_CHARGE, TWO_PI } from "./constants";

/**
 * Paul trap dynamics: the Mathieu equation
 *   u'' + (a - 2 q cos 2 xi) u = 0,  xi = Omega t / 2.
 *
 * Linear Paul trap potential used throughout (x, y radial, z axial):
 *   Phi = (U + V cos Omega t)(x^2 - y^2) / (2 r0^2)
 *         + (m w_z^2 / 2Q)(z^2 - (x^2 + y^2) / 2)
 * The second term is the static endcap (or DC segment) well; its radial part
 * is anti-trapping and enters a as -2 w_z^2 / Omega^2.
 * Parameters: q = 2QV / (m r0^2 Omega^2), a_x = 4QU / (m r0^2 Omega^2) - 2 w_z^2 / Omega^2,
 * a_y = -4QU / (m r0^2 Omega^2) - 2 w_z^2 / Omega^2. Secular frequency in the
 * lowest-order approximation: w = (Omega / 2) sqrt(a + q^2 / 2).
 * (Leibfried et al., Rev. Mod. Phys. 75, 281 (2003); Ghosh, Ion Traps, 1995.)
 */

export type MathieuKind = "a0" | "a1" | "b1" | "b2";

const SIZE = 14;

/**
 * Characteristic values of the Mathieu equation from the eigenvalues of the
 * truncated Fourier-coefficient matrices (Abramowitz and Stegun 20.2).
 *   a0: pi-periodic even,  a1: 2pi-periodic even,
 *   b1: 2pi-periodic odd,  b2: pi-periodic odd.
 * Truncation at 14 harmonics is converged to better than 1e-10 for |q| <= 2.
 */
export function mathieuCharacteristic(kind: MathieuKind, q: number): number {
  const n = SIZE;
  const m = new Float64Array(n * n);
  for (let r = 0; r < n; r += 1) {
    let diag: number;
    switch (kind) {
      case "a0":
        diag = 4 * r * r;
        break;
      case "a1":
        diag = (2 * r + 1) ** 2 + (r === 0 ? q : 0);
        break;
      case "b1":
        diag = (2 * r + 1) ** 2 + (r === 0 ? -q : 0);
        break;
      case "b2":
        diag = (2 * r + 2) ** 2;
        break;
    }
    m[r * n + r] = diag;
    if (r + 1 < n) {
      const off = kind === "a0" && r === 0 ? -q * Math.SQRT2 : -q;
      m[r * n + r + 1] = off;
      m[(r + 1) * n + r] = off;
    }
  }
  return jacobiEigen(m, n).values[0]!;
}

/** Edges of the first stability band at a given q. */
export function stabilityBoundary(q: number): { lower: number; upper: number } {
  const aq = Math.abs(q);
  return { lower: mathieuCharacteristic("a0", aq), upper: mathieuCharacteristic("b1", aq) };
}

/** True inside the first (lowest) stability band, the one every ion trap uses. */
export function isStable(a: number, q: number): boolean {
  const { lower, upper } = stabilityBoundary(q);
  return a > lower && a < upper;
}

/**
 * Floquet exponent beta (0 to 1) of the first band, from the monodromy matrix
 * of one period integrated with RK4. cos(pi beta) = trace / 2. NaN when
 * unstable. The secular frequency is exactly beta Omega / 2 in this picture.
 */
export function floquetBeta(a: number, q: number, steps = 1600): number {
  const h = Math.PI / steps;
  const f = (xi: number, y: number, v: number): [number, number] => [v, -(a - 2 * q * Math.cos(2 * xi)) * y];
  const run = (y0: number, v0: number): [number, number] => {
    let y = y0;
    let v = v0;
    for (let i = 0; i < steps; i += 1) {
      const xi = i * h;
      const [k1y, k1v] = f(xi, y, v);
      const [k2y, k2v] = f(xi + h / 2, y + (h / 2) * k1y, v + (h / 2) * k1v);
      const [k3y, k3v] = f(xi + h / 2, y + (h / 2) * k2y, v + (h / 2) * k2v);
      const [k4y, k4v] = f(xi + h, y + h * k3y, v + h * k3v);
      y += (h / 6) * (k1y + 2 * k2y + 2 * k3y + k4y);
      v += (h / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
    }
    return [y, v];
  };
  const [m11] = run(1, 0);
  const [, m22] = run(0, 1);
  const half = (m11 + m22) / 2;
  if (Math.abs(half) >= 1) return Number.NaN;
  return Math.acos(half) / Math.PI;
}

export type PaulTrapInput = {
  /** Ion mass, kg. */
  mass: number;
  /** Charge in units of e. */
  charge: number;
  /** Characteristic electrode distance, m. */
  r0: number;
  /** RF drive, rad/s. */
  omegaRf: number;
  /** RF amplitude at the electrodes, V. */
  Vrf: number;
  /** Radial DC quadrupole bias, V. */
  Udc: number;
  /** Axial angular frequency set by the endcap or DC well, rad/s. */
  omegaAxial: number;
};

export type PaulTrap = {
  q: number;
  ax: number;
  ay: number;
  omegaRadialX: number;
  omegaRadialY: number;
  stable: boolean;
};

export function paulTrap(p: PaulTrapInput): PaulTrap {
  const Q = p.charge * E_CHARGE;
  const k = (Q) / (p.mass * p.r0 * p.r0 * p.omegaRf * p.omegaRf);
  const q = 2 * k * p.Vrf;
  const aDc = 4 * k * p.Udc;
  const anti = (-2 * p.omegaAxial * p.omegaAxial) / (p.omegaRf * p.omegaRf);
  const ax = aDc + anti;
  const ay = -aDc + anti;
  const secular = (a: number) => {
    const arg = a + (q * q) / 2;
    return arg > 0 ? (p.omegaRf / 2) * Math.sqrt(arg) : 0;
  };
  const omegaRadialX = secular(ax);
  const omegaRadialY = secular(ay);
  const stable = isStable(ax, q) && isStable(ay, q) && omegaRadialX > 0 && omegaRadialY > 0;
  return { q, ax, ay, omegaRadialX, omegaRadialY, stable };
}

export type IonTrajectoryInput = PaulTrapInput & {
  /** Stray static field, V/m. */
  stray: [number, number, number];
  x0: [number, number, number];
  v0: [number, number, number];
  dt: number;
  steps: number;
  /** Store every stride-th sample. */
  stride?: number;
  /** Velocity damping rate, 1/s (a stand-in for laser cooling). */
  dampingRate?: number;
  /** RF phase at t = 0, rad. */
  phase0?: number;
};

export type IonTrajectory = {
  t: Float64Array;
  x: Float64Array;
  y: Float64Array;
  z: Float64Array;
};

/**
 * Integrates one ion in the full time-dependent trap field with RK4, with no
 * secular approximation, so micromotion at the drive frequency and the
 * excess micromotion caused by a stray field are both present.
 */
export function integrateIon(input: IonTrajectoryInput): IonTrajectory {
  const { mass: m, r0, omegaRf: W, Vrf: V, Udc: U, omegaAxial: wz } = input;
  const Q = input.charge * E_CHARGE;
  const [ex, ey, ez] = input.stray;
  const gamma = input.dampingRate ?? 0;
  const stride = Math.max(1, input.stride ?? 1);
  const count = Math.floor(input.steps / stride) + 1;
  const out: IonTrajectory = {
    t: new Float64Array(count),
    x: new Float64Array(count),
    y: new Float64Array(count),
    z: new Float64Array(count),
  };

  const s = new Float64Array([...input.x0, ...input.v0]);
  const k1 = new Float64Array(6);
  const k2 = new Float64Array(6);
  const k3 = new Float64Array(6);
  const k4 = new Float64Array(6);
  const tmp = new Float64Array(6);
  const qm = Q / m;
  const phase0 = input.phase0 ?? 0;

  const deriv = (t: number, st: Float64Array, d: Float64Array) => {
    const drive = (U + V * Math.cos(W * t + phase0)) / (r0 * r0);
    d[0] = st[3]!;
    d[1] = st[4]!;
    d[2] = st[5]!;
    d[3] = -qm * drive * st[0]! + (wz * wz * st[0]!) / 2 + qm * ex - gamma * st[3]!;
    d[4] = qm * drive * st[1]! + (wz * wz * st[1]!) / 2 + qm * ey - gamma * st[4]!;
    d[5] = -wz * wz * st[2]! + qm * ez - gamma * st[5]!;
  };

  let t = 0;
  let idx = 0;
  const record = () => {
    out.t[idx] = t;
    out.x[idx] = s[0]!;
    out.y[idx] = s[1]!;
    out.z[idx] = s[2]!;
    idx += 1;
  };
  record();
  const h = input.dt;
  for (let i = 1; i <= input.steps; i += 1) {
    deriv(t, s, k1);
    for (let j = 0; j < 6; j += 1) tmp[j] = s[j]! + (h / 2) * k1[j]!;
    deriv(t + h / 2, tmp, k2);
    for (let j = 0; j < 6; j += 1) tmp[j] = s[j]! + (h / 2) * k2[j]!;
    deriv(t + h / 2, tmp, k3);
    for (let j = 0; j < 6; j += 1) tmp[j] = s[j]! + h * k3[j]!;
    deriv(t + h, tmp, k4);
    for (let j = 0; j < 6; j += 1) s[j] = s[j]! + (h / 6) * (k1[j]! + 2 * k2[j]! + 2 * k3[j]! + k4[j]!);
    t += h;
    if (i % stride === 0 && idx < count) record();
  }
  return out;
}

/** Convenience used by charts: RF period in seconds. */
export const rfPeriod = (omegaRf: number) => TWO_PI / omegaRf;

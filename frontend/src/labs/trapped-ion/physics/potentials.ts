import { E_CHARGE } from "./constants";

/**
 * Electrostatics of a surface-electrode trap.
 *
 * Model: the gapless-plane approximation. Electrodes are rectangles in the
 * plane z = 0 with no gaps between them, and the half-space above is empty.
 * The potential of one rectangle held at 1 V is then exact in closed form
 * (Wesenberg, Phys. Rev. A 78, 062304 (2008)):
 *   phi(x, y, z) = (1 / 2 pi) sum_{i,j} (-1)^{i+j} atan( X_i Y_j / (z sqrt(X_i^2 + Y_j^2 + z^2)) ),
 * with X_i = x_i - x and Y_j = y_j - y the signed distances to the edges.
 * Real traps have gaps of a few micrometres and finite electrode extents, so
 * absolute numbers differ by tens of percent; the geometry dependence is
 * correct. The panel states that this is a simplified model.
 *
 * Linear in voltage, so DC segments superpose. The RF pseudopotential is
 *   Psi = Q^2 |grad phi_rf|^2 V_rf^2 / (4 m Omega^2),
 * the time average of the ion's kinetic energy in the oscillating field
 * (Dehmelt 1967), with phi_rf the potential of all RF electrodes at 1 V.
 */

export type Rect = { x1: number; x2: number; y1: number; y2: number };

export type SurfaceGeometry = {
  /** DC segments, in the order of their voltages. */
  dc: Rect[];
  /** RF electrodes, all driven in phase. */
  rf: Rect[];
  /** Ion height above the chip plane, m. */
  height: number;
};

const g = (X: number, Y: number, z: number) => Math.atan((X * Y) / (z * Math.sqrt(X * X + Y * Y + z * z)));

/** Potential in volts at (x, y, z) for the rectangle at 1 V. */
export function rectPotential(r: Rect, x: number, y: number, z: number): number {
  const X1 = r.x1 - x;
  const X2 = r.x2 - x;
  const Y1 = r.y1 - y;
  const Y2 = r.y2 - y;
  return (g(X2, Y2, z) - g(X2, Y1, z) - g(X1, Y2, z) + g(X1, Y1, z)) / (2 * Math.PI);
}

export function dcPotentialAt(geo: SurfaceGeometry, volts: ArrayLike<number>, x: number, y: number, z: number): number {
  let sum = 0;
  for (let k = 0; k < geo.dc.length; k += 1) {
    const v = volts[k] ?? 0;
    if (v !== 0) sum += v * rectPotential(geo.dc[k]!, x, y, z);
  }
  return sum;
}

export function rfPotentialAt(geo: SurfaceGeometry, x: number, y: number, z: number): number {
  let sum = 0;
  for (const r of geo.rf) sum += rectPotential(r, x, y, z);
  return sum;
}

/** DC potential in volts along the trap axis at the ion height. */
export function axialWell(geo: SurfaceGeometry, volts: ArrayLike<number>, xs: ArrayLike<number>): Float64Array {
  const out = new Float64Array(xs.length);
  for (let i = 0; i < xs.length; i += 1) out[i] = dcPotentialAt(geo, volts, xs[i]!, 0, geo.height);
  return out;
}

/**
 * Axial angular frequency of a singly charged ion at x0, from the curvature
 * of the DC potential: w^2 = Q phi'' / m. Zero if the point is anti-trapping.
 */
export function axialFrequency(
  geo: SurfaceGeometry,
  volts: ArrayLike<number>,
  mass: number,
  x0: number,
  charge = 1,
): number {
  const h = 2e-6;
  const phi = (x: number) => dcPotentialAt(geo, volts, x, 0, geo.height);
  const curvature = (phi(x0 + h) - 2 * phi(x0) + phi(x0 - h)) / (h * h);
  return curvature > 0 ? Math.sqrt((charge * E_CHARGE * curvature) / mass) : 0;
}

/**
 * Height of the RF null above the symmetry axis: where the RF potential
 * along z is stationary. The ion sits here, which is why the chip's electrode
 * widths set the ion height.
 */
export function findRfNull(geo: SurfaceGeometry): { x: number; y: number; z: number } {
  const f = (z: number) => rfPotentialAt(geo, 0, 0, z);
  let lo = 10e-6;
  let hi = 1.5e-3;
  const phi = (Math.sqrt(5) - 1) / 2;
  let a = hi - phi * (hi - lo);
  let b = lo + phi * (hi - lo);
  for (let i = 0; i < 80; i += 1) {
    if (f(a) > f(b)) {
      hi = b;
      b = a;
      a = hi - phi * (hi - lo);
    } else {
      lo = a;
      a = b;
      b = lo + phi * (hi - lo);
    }
  }
  return { x: 0, y: 0, z: (lo + hi) / 2 };
}

/** RF pseudopotential energy in joules at a point. */
export function pseudopotential(
  geo: SurfaceGeometry,
  vrf: number,
  omegaRf: number,
  mass: number,
  x: number,
  y: number,
  z: number,
  charge = 1,
): number {
  const h = 0.5e-6;
  const ex = (rfPotentialAt(geo, x + h, y, z) - rfPotentialAt(geo, x - h, y, z)) / (2 * h);
  const ey = (rfPotentialAt(geo, x, y + h, z) - rfPotentialAt(geo, x, y - h, z)) / (2 * h);
  const ez = (rfPotentialAt(geo, x, y, z + h) - rfPotentialAt(geo, x, y, z - h)) / (2 * h);
  const Q = charge * E_CHARGE;
  return (Q * Q * vrf * vrf * (ex * ex + ey * ey + ez * ez)) / (4 * mass * omegaRf * omegaRf);
}

/** Radial secular frequencies at the null from the curvature of the pseudopotential. */
export function radialSecular(
  geo: SurfaceGeometry,
  vrf: number,
  omegaRf: number,
  mass: number,
): { omegaY: number; omegaZ: number; nullHeight: number } {
  const z0 = findRfNull(geo).z;
  const h = 2e-6;
  const psi = (y: number, z: number) => pseudopotential(geo, vrf, omegaRf, mass, 0, y, z);
  const base = psi(0, z0);
  const cy = (psi(h, z0) - 2 * base + psi(-h, z0)) / (h * h);
  const cz = (psi(0, z0 + h) - 2 * base + psi(0, z0 - h)) / (h * h);
  return {
    omegaY: cy > 0 ? Math.sqrt(cy / mass) : 0,
    omegaZ: cz > 0 ? Math.sqrt(cz / mass) : 0,
    nullHeight: z0,
  };
}

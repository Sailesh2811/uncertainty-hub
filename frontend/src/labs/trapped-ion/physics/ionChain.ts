import { jacobiEigen, solveLinear } from "./linalg";
import { AMU, E_CHARGE, HBAR, K_COULOMB } from "./constants";

/**
 * Coulomb crystals in a linear Paul trap.
 *
 * Units. Lengths are in the characteristic scale
 *   l = (e^2 / (4 pi eps0 m w_z^2))^(1/3)
 * and frequencies in w_z, the axial frequency of a single reference ion
 * (James, Appl. Phys. B 66, 181 (1998)). Everything below is dimensionless
 * until `lengthScale` and `lambDicke` bring SI back in.
 *
 * Model: ions are point charges, the axial trap is harmonic, the radial trap
 * is the harmonic pseudopotential. Micromotion is not modelled here (see
 * `mathieu.ts`). Mixed-species chains carry a mass ratio per ion; the axial
 * stiffness is identical for every ion (same charge) while the radial
 * pseudopotential stiffness scales as 1/m.
 */

export function lengthScale(mass: number, omegaZ: number): number {
  return Math.cbrt((K_COULOMB * E_CHARGE * E_CHARGE) / (mass * omegaZ * omegaZ));
}

/** Axial force-constant matrix K (units of m w_z^2). Row-major n by n. */
export function axialHessian(u: ArrayLike<number>): Float64Array {
  const n = u.length;
  const k = new Float64Array(n * n);
  for (let i = 0; i < n; i += 1) {
    k[i * n + i] = 1;
    for (let j = 0; j < n; j += 1) {
      if (i === j) continue;
      const d = Math.abs(u[i]! - u[j]!);
      const c = 2 / (d * d * d);
      k[i * n + i] = k[i * n + i]! + c;
      k[i * n + j] = -c;
    }
  }
  return k;
}

/**
 * Equilibrium positions of N identical ions on the trap axis, found by Newton
 * iteration on the force balance
 *   u_i - sum_{j<i} 1/(u_i-u_j)^2 + sum_{j>i} 1/(u_j-u_i)^2 = 0.
 * The Jacobian is the axial Hessian, so the same routine that finds the
 * equilibrium also provides the stiffness matrix for the modes.
 */
export function equilibrium1D(n: number): Float64Array {
  const u = new Float64Array(n);
  if (n === 1) return u;
  // Start from the empirical spacing 2.018 N^-0.559 (Steane 1997).
  const spacing = 2.018 * n ** -0.559;
  for (let i = 0; i < n; i += 1) u[i] = spacing * (i - (n - 1) / 2);

  for (let iter = 0; iter < 80; iter += 1) {
    const f = new Float64Array(n);
    for (let i = 0; i < n; i += 1) {
      let s = u[i]!;
      for (let j = 0; j < n; j += 1) {
        if (j === i) continue;
        const d = u[i]! - u[j]!;
        s -= Math.sign(d) / (d * d);
      }
      f[i] = s;
    }
    const step = solveLinear(axialHessian(u), f, n);
    let max = 0;
    for (let i = 0; i < n; i += 1) {
      u[i] = u[i]! - step[i]!;
      max = Math.max(max, Math.abs(step[i]!));
    }
    if (max < 1e-13) break;
  }
  return u;
}

export type ChainModes = {
  n: number;
  /** Mode frequencies in units of w_z, ascending. Negative marks an unstable mode. */
  freqs: Float64Array;
  /** Mass-weighted orthonormal eigenvectors. vectors[i * n + m] is ion i in mode m. */
  vectors: Float64Array;
  stable: boolean;
};

function modesFromStiffness(k: Float64Array, masses: ArrayLike<number>): ChainModes {
  const n = masses.length;
  const d = new Float64Array(n * n);
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < n; j += 1) d[i * n + j] = k[i * n + j]! / Math.sqrt(masses[i]! * masses[j]!);
  }
  const { values, vectors } = jacobiEigen(d, n);
  const freqs = new Float64Array(n);
  let stable = true;
  for (let m = 0; m < n; m += 1) {
    const v = values[m]!;
    freqs[m] = v >= 0 ? Math.sqrt(v) : -Math.sqrt(-v);
    if (v < 0) stable = false;
  }
  return { n, freqs, vectors, stable };
}

/**
 * Axial normal modes. `masses` are relative to the reference ion that defines
 * w_z. For a single species they are all 1 and the lowest mode is the
 * centre-of-mass mode at exactly w_z.
 */
export function axialModes(u: ArrayLike<number>, masses: ArrayLike<number>): ChainModes {
  return modesFromStiffness(axialHessian(u), masses);
}

/**
 * Radial normal modes in one transverse direction, for the linear equilibrium.
 * `ratio` is w_r / w_z for the reference ion. The Coulomb coupling is minus
 * half of the axial one, which is why a soft radial trap makes the top axial
 * mode drive the lowest radial mode unstable (the zigzag transition).
 */
export function radialModes(u: ArrayLike<number>, masses: ArrayLike<number>, ratio: number): ChainModes {
  const n = u.length;
  const ax = axialHessian(u);
  const k = new Float64Array(n * n);
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < n; j += 1) {
      const coulomb = i === j ? ax[i * n + j]! - 1 : ax[i * n + j]!;
      k[i * n + j] = -0.5 * coulomb;
    }
    k[i * n + i] = k[i * n + i]! + (ratio * ratio) / masses[i]!;
  }
  return modesFromStiffness(k, masses);
}

/**
 * The radial-to-axial frequency ratio below which a chain of N identical ions
 * leaves the line. Exact for the harmonic model: the lowest radial mode
 * softens to zero when ratio^2 = (mu_max - 1) / 2, with mu_max the largest
 * axial eigenvalue. Compare the fit 0.73 N^0.86 (Enzer et al., PRL 85, 2466).
 */
export function criticalRadialRatio(n: number): number {
  if (n < 2) return 0;
  const m = axialModes(equilibrium1D(n), new Float64Array(n).fill(1));
  const top = m.freqs[n - 1]!;
  return Math.sqrt((top * top - 1) / 2);
}

export type Crystal2D = { x: Float64Array; z: Float64Array };

/**
 * Equilibrium of N ions in the plane of the weaker radial direction (x) and
 * the axis (z). Damped Newton on the energy
 *   V = sum_i (ratio^2 x_i^2 + z_i^2) / 2 + sum_{i<j} 1 / |r_i - r_j|
 * with negative Hessian eigenvalues reflected, which turns a saddle (the
 * unstable straight chain) into a descent direction towards the zigzag.
 */
export function equilibrium2D(n: number, ratio: number): Crystal2D {
  const line = equilibrium1D(n);
  const x = new Float64Array(n);
  const z = Float64Array.from(line);
  for (let i = 0; i < n; i += 1) x[i] = (i % 2 === 0 ? 1 : -1) * 1e-2;
  const dim = 2 * n;

  for (let iter = 0; iter < 400; iter += 1) {
    const g = new Float64Array(dim);
    const h = new Float64Array(dim * dim);
    for (let i = 0; i < n; i += 1) {
      g[2 * i] = ratio * ratio * x[i]!;
      g[2 * i + 1] = z[i]!;
      h[2 * i * dim + 2 * i] = ratio * ratio;
      h[(2 * i + 1) * dim + 2 * i + 1] = 1;
    }
    for (let i = 0; i < n; i += 1) {
      for (let j = i + 1; j < n; j += 1) {
        const dx = x[i]! - x[j]!;
        const dz = z[i]! - z[j]!;
        const r2 = dx * dx + dz * dz;
        const r = Math.sqrt(r2);
        const r3 = r2 * r;
        const r5 = r3 * r2;
        g[2 * i] = g[2 * i]! - dx / r3;
        g[2 * j] = g[2 * j]! + dx / r3;
        g[2 * i + 1] = g[2 * i + 1]! - dz / r3;
        g[2 * j + 1] = g[2 * j + 1]! + dz / r3;
        const hxx = (3 * dx * dx - r2) / r5;
        const hzz = (3 * dz * dz - r2) / r5;
        const hxz = (3 * dx * dz) / r5;
        const blocks: [number, number, number][] = [
          [2 * i, 2 * i, 1],
          [2 * j, 2 * j, 1],
          [2 * i, 2 * j, -1],
          [2 * j, 2 * i, -1],
        ];
        for (const [a, b, s] of blocks) {
          h[a * dim + b] = h[a * dim + b]! + s * hxx;
          h[(a + 1) * dim + b + 1] = h[(a + 1) * dim + b + 1]! + s * hzz;
          h[a * dim + b + 1] = h[a * dim + b + 1]! + s * hxz;
          h[(a + 1) * dim + b] = h[(a + 1) * dim + b]! + s * hxz;
        }
      }
    }
    let gnorm = 0;
    for (let k = 0; k < dim; k += 1) gnorm = Math.max(gnorm, Math.abs(g[k]!));
    if (gnorm < 1e-11) break;

    const { values, vectors } = jacobiEigen(h, dim);
    // Newton step in the eigenbasis with |lambda| (floored) as the curvature.
    const step = new Float64Array(dim);
    for (let m = 0; m < dim; m += 1) {
      let proj = 0;
      for (let k = 0; k < dim; k += 1) proj += vectors[k * dim + m]! * g[k]!;
      const lam = Math.max(Math.abs(values[m]!), 1e-3);
      for (let k = 0; k < dim; k += 1) step[k] = step[k]! + (proj / lam) * vectors[k * dim + m]!;
    }
    let smax = 0;
    for (let k = 0; k < dim; k += 1) smax = Math.max(smax, Math.abs(step[k]!));
    const scale = smax > 0.3 ? 0.3 / smax : 1;
    for (let i = 0; i < n; i += 1) {
      x[i] = x[i]! - scale * step[2 * i]!;
      z[i] = z[i]! - scale * step[2 * i + 1]!;
    }
  }

  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => z[a]! - z[b]!);
  return { x: Float64Array.from(order, (i) => x[i]!), z: Float64Array.from(order, (i) => z[i]!) };
}

/**
 * Lamb-Dicke parameter of ion `ion` in mode `mode`:
 *   eta = dk * |e_im| * sqrt(hbar / (2 m_i w_m))
 * where `dk` is the projection of the effective wavevector (single beam, or
 * the difference of the two Raman beams) on the mode direction and e is the
 * mass-weighted eigenvector.
 */
export function lambDicke(args: {
  vector: Float64Array;
  n: number;
  ion: number;
  mode: number;
  /** Mass of the ion in kg. */
  mass: number;
  /** Mode angular frequency, rad/s. */
  omega: number;
  /** Effective wavevector projected on the mode, 1/m. */
  deltaK: number;
}): number {
  const e = args.vector[args.ion * args.n + args.mode]!;
  return args.deltaK * Math.abs(e) * Math.sqrt(HBAR / (2 * args.mass * args.omega));
}

/** Convenience: mass in amu to kg. */
export const amuToKg = (amu: number) => amu * AMU;

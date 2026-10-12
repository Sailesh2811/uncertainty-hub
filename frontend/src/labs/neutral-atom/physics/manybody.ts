/**
 * Many-body Rydberg dynamics: the Schrodinger equation for
 *
 *   H = sum_i (Omega_i / 2) (e^{i phi} |r><g|_i + h.c.) - sum_i Delta_i n_i + sum_{i<j} V_ij n_i n_j
 *
 * on a state vector held as split real and imaginary Float64Arrays. Each
 * atom is a two-level system g, r (bit i of the state index is 1 when atom i
 * is in r), with hbar = 1 and all rates in rad/s.
 *
 * Two bases:
 *  - `full`: all 2^N states, exact, practical up to about 14 atoms;
 *  - `blockade`: only states with no two Rydberg excitations closer than the
 *    blockade radius (perfect blockade; the coupling out of the subspace is
 *    dropped, which is the limit V -> infinity inside R_b). The dimension
 *    grows like a Fibonacci number for a chain, so 20 to 24 atoms are
 *    reachable.
 *
 * Integration uses a Chebyshev expansion of exp(-i H dt) over steps short
 * enough that the drive is smooth (second-order Magnus, drive taken at the
 * midpoint). It is unitary to rounding error, so the norm stays at one, and
 * the cost per step is a handful of sparse matrix-vector products. The
 * couplings are stored as a compressed sparse row table built once.
 */
import { jacobiEigen } from "./linalg";
import { TWO_PI } from "./constants";
import type { Lattice } from "./lattice";
import type { Rng } from "./rng";

export type Mode = "full" | "blockade";

export const MAX_FULL_ATOMS = 14;
export const MAX_STATES = 400_000;

export type System = {
  n: number;
  dim: number;
  mode: Mode;
  /** Bitmask of the Rydberg atoms for each basis state, ascending. */
  basis: Uint32Array;
  /**
   * Compressed sparse rows of the drive coupling: for state s the allowed
   * single flips are entries rowStart[s] to rowStart[s + 1] - 1, with the
   * index of the target state, whether atom i is excited in s (`up`) and the
   * atom's Rabi scale.
   */
  rowStart: Int32Array;
  nbr: Int32Array;
  up: Uint8Array;
  scale: Float64Array;
  /** Largest sum of Rabi scales over the flips out of any one state. */
  maxRowScale: number;
  /** Number of Rydberg atoms in each basis state. */
  count: Float64Array;
  /** Static energy of each basis state: interactions plus local detunings, rad/s. */
  diag: Float64Array;
  /** Pair interaction V_ij, rad/s, row major n by n. */
  v: Float64Array;
  /** Per-atom Rabi scale (1 = full global drive, 0 = atom not driven). */
  rabiScale: Float64Array;
};

export type SystemSpec = {
  lattice: Lattice;
  /** |C6| / hbar, rad/s m^6. Zero switches the interaction off. */
  c6: number;
  mode: Mode;
  /** Pairs closer than this are forbidden in `blockade` mode, m. */
  blockadeRadius?: number;
  /** Additional local detuning per atom (rad/s): H gets -localDetuning_i n_i. */
  localDetuning?: Float64Array;
  rabiScale?: Float64Array;
  /** Atoms to keep from the lattice, indices; default all. */
  atoms?: number[];
};

/** Interaction matrix of the chosen atoms, rad/s. */
export function interactionMatrix(lattice: Lattice, c6: number, atoms: number[]): Float64Array {
  const n = atoms.length;
  const v = new Float64Array(n * n);
  for (let a = 0; a < n; a += 1) {
    for (let b = a + 1; b < n; b += 1) {
      const i = atoms[a]!;
      const j = atoms[b]!;
      const r = Math.hypot(lattice.x[i]! - lattice.x[j]!, lattice.y[i]! - lattice.y[j]!, lattice.z[i]! - lattice.z[j]!);
      const value = c6 === 0 ? 0 : c6 / Math.pow(r, 6);
      v[a * n + b] = value;
      v[b * n + a] = value;
    }
  }
  return v;
}

/** Bitmasks with no two set bits joined by an edge, ascending. Throws if more than `limit` states. */
export function enumerateBlockadeBasis(n: number, edges: [number, number][], limit = MAX_STATES): Uint32Array {
  if (n > 31) throw new Error("blockade basis supports at most 31 atoms");
  const lower = new Uint32Array(n);
  for (const [a, b] of edges) {
    const hi = Math.max(a, b);
    const lo = Math.min(a, b);
    lower[hi] = (lower[hi]! | (1 << lo)) >>> 0;
  }
  const out: number[] = [];
  const walk = (i: number, mask: number) => {
    if (out.length > limit) return;
    if (i === n) {
      out.push(mask >>> 0);
      return;
    }
    walk(i + 1, mask);
    if ((lower[i]! & mask) === 0) walk(i + 1, (mask | (1 << i)) >>> 0);
  };
  walk(0, 0);
  if (out.length > limit) throw new Error(`blockade basis larger than ${limit} states`);
  return Uint32Array.from(out).sort();
}

function bitCount(x: number): number {
  let v = x >>> 0;
  v -= (v >>> 1) & 0x55555555;
  v = (v & 0x33333333) + ((v >>> 2) & 0x33333333);
  return (((v + (v >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24;
}

function lowerBound(arr: Uint32Array, key: number): number {
  let lo = 0;
  let hi = arr.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >>> 1;
    const val = arr[mid]!;
    if (val === key) return mid;
    if (val < key) lo = mid + 1;
    else hi = mid - 1;
  }
  return -1;
}

/** Builds the basis, the flip table and the diagonal of H for the chosen atoms. */
export function buildSystem(spec: SystemSpec): System {
  const atoms = spec.atoms ?? Array.from({ length: spec.lattice.n }, (_, i) => i);
  const n = atoms.length;
  if (spec.mode === "full" && n > MAX_FULL_ATOMS) throw new Error(`the full basis is limited to ${MAX_FULL_ATOMS} atoms`);
  const v = interactionMatrix(spec.lattice, spec.c6, atoms);
  let basis: Uint32Array;
  if (spec.mode === "full") {
    basis = new Uint32Array(1 << n);
    for (let s = 0; s < basis.length; s += 1) basis[s] = s;
  } else {
    const radius = spec.blockadeRadius ?? 0;
    const edges: [number, number][] = [];
    for (let a = 0; a < n; a += 1) {
      for (let b = a + 1; b < n; b += 1) {
        const i = atoms[a]!;
        const j = atoms[b]!;
        const r = Math.hypot(spec.lattice.x[i]! - spec.lattice.x[j]!, spec.lattice.y[i]! - spec.lattice.y[j]!, spec.lattice.z[i]! - spec.lattice.z[j]!);
        if (r < radius) edges.push([a, b]);
      }
    }
    basis = enumerateBlockadeBasis(n, edges);
  }
  const dim = basis.length;
  const rabiScale = new Float64Array(n).fill(1);
  if (spec.rabiScale) for (let i = 0; i < n; i += 1) rabiScale[i] = spec.rabiScale[i] ?? 1;
  const rowStart = new Int32Array(dim + 1);
  const nbrList: number[] = [];
  const upList: number[] = [];
  const scaleList: number[] = [];
  let maxRowScale = 0;
  for (let s = 0; s < dim; s += 1) {
    const mask = basis[s]!;
    let rowScale = 0;
    for (let i = 0; i < n; i += 1) {
      if (rabiScale[i] === 0) continue;
      const target = (mask ^ (1 << i)) >>> 0;
      const f = spec.mode === "full" ? target : lowerBound(basis, target);
      if (f < 0) continue;
      nbrList.push(f);
      upList.push(mask & (1 << i) ? 1 : 0);
      scaleList.push(rabiScale[i]!);
      rowScale += rabiScale[i]!;
    }
    rowStart[s + 1] = nbrList.length;
    maxRowScale = Math.max(maxRowScale, rowScale);
  }
  const nbr = Int32Array.from(nbrList);
  const up = Uint8Array.from(upList);
  const scale = Float64Array.from(scaleList);
  const count = new Float64Array(dim);
  const diag = new Float64Array(dim);
  const local = spec.localDetuning;
  for (let s = 0; s < dim; s += 1) {
    const mask = basis[s]!;
    count[s] = bitCount(mask);
    let e = 0;
    for (let a = 0; a < n; a += 1) {
      if (!(mask & (1 << a))) continue;
      if (local) e -= local[a] ?? 0;
      for (let b = a + 1; b < n; b += 1) if (mask & (1 << b)) e += v[a * n + b]!;
    }
    diag[s] = e;
  }
  return { n, dim, mode: spec.mode, basis, rowStart, nbr, up, scale, maxRowScale, count, diag, v, rabiScale };
}

export type State = { re: Float64Array; im: Float64Array };
export type Drive = { omega: number; delta: number; phase: number };

/** All atoms in g. */
export function groundState(sys: System): State {
  const re = new Float64Array(sys.dim);
  re[0] = 1;
  return { re, im: new Float64Array(sys.dim) };
}

export function copyState(s: State): State {
  return { re: Float64Array.from(s.re), im: Float64Array.from(s.im) };
}

/** A basis state given by its Rydberg bitmask, if it is in the basis. */
export function basisState(sys: System, mask: number): State {
  const idx = lowerBound(sys.basis, mask >>> 0);
  if (idx < 0) throw new Error("state outside the basis");
  const re = new Float64Array(sys.dim);
  re[idx] = 1;
  return { re, im: new Float64Array(sys.dim) };
}

/** out = H psi for the given drive. */
export function applyH(sys: System, drive: Drive, psi: State, out: State): void {
  const { dim, rowStart, nbr, up, scale, diag, count } = sys;
  const cos = (drive.omega / 2) * Math.cos(drive.phase);
  const sin = (drive.omega / 2) * Math.sin(drive.phase);
  const pr = psi.re;
  const pi = psi.im;
  const or = out.re;
  const oi = out.im;
  for (let s = 0; s < dim; s += 1) {
    const d = diag[s]! - drive.delta * count[s]!;
    let r = d * pr[s]!;
    let im = d * pi[s]!;
    for (let k = rowStart[s]!; k < rowStart[s + 1]!; k += 1) {
      const f = nbr[k]!;
      const w = scale[k]!;
      const cr = w * cos;
      const ci = up[k] ? w * sin : -w * sin;
      const qr = pr[f]!;
      const qi = pi[f]!;
      r += cr * qr - ci * qi;
      im += cr * qi + ci * qr;
    }
    or[s] = r;
    oi[s] = im;
  }
}

/** Upper bound on the spectral radius of H for drive amplitude up to omegaMax and detuning up to deltaMax, rad/s. */
export function normBound(sys: System, omegaMax: number, deltaMax: number): number {
  let diagMax = 0;
  for (let s = 0; s < sys.dim; s += 1) {
    diagMax = Math.max(diagMax, Math.abs(sys.diag[s]! - deltaMax * sys.count[s]!), Math.abs(sys.diag[s]! + deltaMax * sys.count[s]!));
  }
  return diagMax + (omegaMax / 2) * sys.maxRowScale;
}

export type Workspace = { phi0: State; phi1: State; phi2: State; acc: State; h: State };

export function makeWorkspace(dim: number): Workspace {
  const mk = (): State => ({ re: new Float64Array(dim), im: new Float64Array(dim) });
  return { phi0: mk(), phi1: mk(), phi2: mk(), acc: mk(), h: mk() };
}

/** Bessel functions J_0(x) .. J_K(x) by Miller's downward recurrence. */
export function besselSeries(x: number, K: number): Float64Array {
  const out = new Float64Array(K + 1);
  if (x === 0) {
    out[0] = 1;
    return out;
  }
  const start = Math.max(K, Math.ceil(x)) + 30 + Math.ceil(Math.sqrt(40 * Math.max(K, x)));
  const tmp = new Float64Array(start + 2);
  tmp[start + 1] = 0;
  tmp[start] = 1e-300;
  for (let k = start; k >= 1; k -= 1) {
    tmp[k - 1] = ((2 * k) / x) * tmp[k]! - tmp[k + 1]!;
    if (Math.abs(tmp[k - 1]!) > 1e250) {
      for (let j = k - 1; j <= start + 1; j += 1) tmp[j] = tmp[j]! * 1e-250;
    }
  }
  // J_0 + 2 sum J_{2k} = 1
  let norm = tmp[0]!;
  for (let k = 2; k <= start; k += 2) norm += 2 * tmp[k]!;
  for (let k = 0; k <= K; k += 1) out[k] = tmp[k]! / norm;
  return out;
}

/**
 * exp(-i H dt) psi by Chebyshev expansion, in place. `radius` bounds the
 * spectral radius of H, so the scaled operator H / radius has its spectrum in
 * [-1, 1]: exp(-i R dt Hs) = sum_k (2 - delta_k0) (-i)^k J_k(R dt) T_k(Hs).
 */
export function chebyshevStep(sys: System, psi: State, drive: Drive, dt: number, radius: number, ws: Workspace): void {
  const x = radius * dt;
  const K = Math.ceil(x) + 14;
  const J = besselSeries(x, K);
  const dim = sys.dim;
  const inv = 1 / radius;
  const { phi0, phi1, phi2, acc, h } = ws;
  // phi0 = psi
  phi0.re.set(psi.re);
  phi0.im.set(psi.im);
  // phi1 = Hs psi
  applyH(sys, drive, phi0, h);
  for (let s = 0; s < dim; s += 1) {
    phi1.re[s] = h.re[s]! * inv;
    phi1.im[s] = h.im[s]! * inv;
  }
  // acc = J0 phi0 + 2 (-i) J1 phi1; (-i)(a + ib) = b - ia
  const j0 = J[0]!;
  const j1 = 2 * J[1]!;
  for (let s = 0; s < dim; s += 1) {
    acc.re[s] = j0 * phi0.re[s]! + j1 * phi1.im[s]!;
    acc.im[s] = j0 * phi0.im[s]! - j1 * phi1.re[s]!;
  }
  let a = phi0;
  let b = phi1;
  let c = phi2;
  for (let k = 2; k <= K; k += 1) {
    applyH(sys, drive, b, h);
    for (let s = 0; s < dim; s += 1) {
      c.re[s] = 2 * inv * h.re[s]! - a.re[s]!;
      c.im[s] = 2 * inv * h.im[s]! - a.im[s]!;
    }
    // coefficient 2 (-i)^k J_k: k mod 4 = 0: +, 1: -i, 2: -, 3: +i
    const jk = 2 * J[k]!;
    const m = k & 3;
    for (let s = 0; s < dim; s += 1) {
      const cr = c.re[s]!;
      const ci = c.im[s]!;
      if (m === 0) {
        acc.re[s] = acc.re[s]! + jk * cr;
        acc.im[s] = acc.im[s]! + jk * ci;
      } else if (m === 1) {
        acc.re[s] = acc.re[s]! + jk * ci;
        acc.im[s] = acc.im[s]! - jk * cr;
      } else if (m === 2) {
        acc.re[s] = acc.re[s]! - jk * cr;
        acc.im[s] = acc.im[s]! - jk * ci;
      } else {
        acc.re[s] = acc.re[s]! - jk * ci;
        acc.im[s] = acc.im[s]! + jk * cr;
      }
    }
    const t = a;
    a = b;
    b = c;
    c = t;
  }
  psi.re.set(acc.re);
  psi.im.set(acc.im);
}

export function norm2(psi: State): number {
  let s = 0;
  for (let i = 0; i < psi.re.length; i += 1) s += psi.re[i]! * psi.re[i]! + psi.im[i]! * psi.im[i]!;
  return s;
}

/** Probability of each basis state. */
export function probabilities(psi: State): Float64Array {
  const p = new Float64Array(psi.re.length);
  for (let i = 0; i < p.length; i += 1) p[i] = psi.re[i]! * psi.re[i]! + psi.im[i]! * psi.im[i]!;
  return p;
}

/** Rydberg density <n_i> of each atom. */
export function rydbergDensity(sys: System, psi: State): Float64Array {
  const out = new Float64Array(sys.n);
  for (let s = 0; s < sys.dim; s += 1) {
    const p = psi.re[s]! * psi.re[s]! + psi.im[s]! * psi.im[s]!;
    const mask = sys.basis[s]!;
    for (let i = 0; i < sys.n; i += 1) if (mask & (1 << i)) out[i] = out[i]! + p;
  }
  return out;
}

/** Mean number of Rydberg excitations. */
export function meanExcitations(sys: System, psi: State): number {
  let m = 0;
  for (let s = 0; s < sys.dim; s += 1) m += sys.count[s]! * (psi.re[s]! * psi.re[s]! + psi.im[s]! * psi.im[s]!);
  return m;
}

/** <psi| H |psi> for the drive. */
export function energy(sys: System, drive: Drive, psi: State, ws: Workspace): number {
  applyH(sys, drive, psi, ws.h);
  let e = 0;
  for (let s = 0; s < sys.dim; s += 1) e += psi.re[s]! * ws.h.re[s]! + psi.im[s]! * ws.h.im[s]!;
  return e;
}

export type Snapshot = { t: number; psi: State; norm: number };

export type EvolveOptions = {
  /** Total evolution time, s. */
  duration: number;
  /** Largest Rabi frequency and detuning magnitude in the schedule, for the spectral bound. */
  omegaMax: number;
  deltaMax: number;
  /** Step length in units of 1 / (spectral radius); smooth drives are accurate to second order at the default 1.5. */
  stepFactor?: number;
  /** Hard cap on the number of steps. */
  maxSteps?: number;
  /** Number of snapshots to record, spread evenly (including t = 0 and t = duration). */
  samples: number;
  onSample: (snap: Snapshot) => void;
  onProgress?: (fraction: number) => void;
  /** Return true to stop early. */
  cancelled?: () => boolean;
};

/**
 * Evolves psi in place under the time-dependent drive. Returns the step count
 * and whether the cap truncated accuracy.
 */
export function evolve(sys: System, psi: State, drive: (t: number) => Drive, opt: EvolveOptions): { steps: number; capped: boolean } {
  const radius = Math.max(normBound(sys, opt.omegaMax, opt.deltaMax), 1e-9);
  const wanted = Math.ceil((opt.duration * radius) / (opt.stepFactor ?? 1.5));
  const cap = opt.maxSteps ?? 200_000;
  // At least four steps between snapshots so the midpoint rule sees the drive change.
  const steps = Math.max(opt.samples * 4, Math.min(wanted, cap));
  const dt = opt.duration / steps;
  const ws = makeWorkspace(sys.dim);
  const every = steps / opt.samples;
  let emitted = 0;
  const emit = (t: number) => {
    opt.onSample({ t, psi, norm: norm2(psi) });
    emitted += 1;
  };
  emit(0);
  for (let i = 0; i < steps; i += 1) {
    chebyshevStep(sys, psi, drive((i + 0.5) * dt), dt, radius, ws);
    if (i + 1 >= (emitted) * every - 1e-9 && emitted <= opt.samples) emit((i + 1) * dt);
    if (opt.onProgress && i % 16 === 0) opt.onProgress(i / steps);
    if (opt.cancelled && i % 16 === 0 && opt.cancelled()) break;
  }
  return { steps, capped: wanted > cap };
}

/** Samples measurement outcomes (bitmasks of Rydberg atoms) from |psi|^2. */
export function sampleOutcomes(sys: System, psi: State, shots: number, rng: Rng): Map<number, number> {
  const cdf = new Float64Array(sys.dim);
  let acc = 0;
  for (let s = 0; s < sys.dim; s += 1) {
    acc += psi.re[s]! * psi.re[s]! + psi.im[s]! * psi.im[s]!;
    cdf[s] = acc;
  }
  const counts = new Map<number, number>();
  for (let k = 0; k < shots; k += 1) {
    const u = rng.next() * acc;
    let lo = 0;
    let hi = sys.dim - 1;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (cdf[mid]! < u) lo = mid + 1;
      else hi = mid;
    }
    const mask = sys.basis[lo]!;
    counts.set(mask, (counts.get(mask) ?? 0) + 1);
  }
  return counts;
}

/** Collective Rabi frequency of N atoms sharing one excitation inside a blockade volume, sqrt(N) Omega. */
export function collectiveRabi(atoms: number, omega: number): number {
  return Math.sqrt(atoms) * omega;
}

/** Dense real Hamiltonian (zero drive phase) in the basis, row major, rad/s. Only for small dimension. */
export function denseHamiltonian(sys: System, omega: number, delta: number): Float64Array {
  const d = sys.dim;
  const h = new Float64Array(d * d);
  for (let s = 0; s < d; s += 1) {
    h[s * d + s] = sys.diag[s]! - delta * sys.count[s]!;
    for (let k = sys.rowStart[s]!; k < sys.rowStart[s + 1]!; k += 1) {
      const f = sys.nbr[k]!;
      h[s * d + f] = h[s * d + f]! + (omega / 2) * sys.scale[k]!;
    }
  }
  return h;
}

/** Largest dimension for dense diagonalization. */
export const MAX_DENSE = 300;

/** Eigenvalues (ascending, rad/s) of the Hamiltonian, through the Jacobi solver. */
export function spectrum(sys: System, omega: number, delta: number): { values: Float64Array; vectors: Float64Array } {
  if (sys.dim > MAX_DENSE) throw new Error(`dense spectrum limited to ${MAX_DENSE} states`);
  // Work in units of omega so the matrix entries are order one.
  const scale = omega === 0 ? 1 : omega;
  const h = denseHamiltonian(sys, omega, delta);
  for (let i = 0; i < h.length; i += 1) h[i] = h[i]! / scale;
  const e = jacobiEigen(h, sys.dim);
  const values = new Float64Array(e.values.length);
  for (let i = 0; i < values.length; i += 1) values[i] = e.values[i]! * scale;
  return { values, vectors: e.vectors };
}

/** Spectrum along a detuning sweep: rows are detuning points, columns the lowest `levels` eigenvalues in units of omega. */
export function spectrumSweep(sys: System, omega: number, deltaOverOmega: number[], levels: number): { delta: number[]; energies: Float64Array[]; gap: Float64Array } {
  const energies: Float64Array[] = [];
  const gap = new Float64Array(deltaOverOmega.length);
  deltaOverOmega.forEach((x, k) => {
    const { values } = spectrum(sys, omega, x * omega);
    const row = new Float64Array(Math.min(levels, values.length));
    for (let i = 0; i < row.length; i += 1) row[i] = values[i]! / omega;
    energies.push(row);
    gap[k] = row.length > 1 ? row[1]! - row[0]! : 0;
  });
  return { delta: deltaOverOmega, energies, gap };
}

/** Rabi frequency in rad/s for a frequency in MHz, a small helper for panels and tests. */
export const rabiFromMhz = (mhz: number) => TWO_PI * mhz * 1e6;

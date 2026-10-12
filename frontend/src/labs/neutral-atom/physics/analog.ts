/**
 * Analog mode: the Rydberg Hamiltonian driven by a programmable schedule
 * Omega(t), Delta(t), used to prepare ordered phases and to attack maximum
 * independent set problems on unit-disk graphs (Bernien et al., Nature 551,
 * 579 (2017); Ebadi et al., Science 376, 1209 (2022); Pichler et al.,
 * arXiv:1808.10816).
 *
 * A schedule is a list of control points joined by straight lines, which is
 * what an AWG-driven laser can do and what the editor lets the user draw.
 * The state evolves from all atoms in g under the many-body solver.
 */
import { enumerateBlockadeBasis, evolve, groundState, type Drive, type System, type State, rydbergDensity, meanExcitations, sampleOutcomes } from "./manybody";
import type { Lattice } from "./lattice";
import type { Rng } from "./rng";

export type Schedule = {
  /** Control point times, s, ascending from 0. */
  t: number[];
  /** Rabi frequency at each point, rad/s. */
  omega: number[];
  /** Detuning at each point, rad/s. */
  delta: number[];
};

export function scheduleDuration(s: Schedule): number {
  return s.t[s.t.length - 1] ?? 0;
}

/** Drive at time t by linear interpolation (clamped at the ends). */
export function driveAt(s: Schedule, t: number): Drive {
  const n = s.t.length;
  if (n === 0) return { omega: 0, delta: 0, phase: 0 };
  if (t <= s.t[0]!) return { omega: s.omega[0]!, delta: s.delta[0]!, phase: 0 };
  if (t >= s.t[n - 1]!) return { omega: s.omega[n - 1]!, delta: s.delta[n - 1]!, phase: 0 };
  let lo = 0;
  let hi = n - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (s.t[mid]! <= t) lo = mid;
    else hi = mid;
  }
  const f = (t - s.t[lo]!) / (s.t[hi]! - s.t[lo]!);
  return { omega: s.omega[lo]! + f * (s.omega[hi]! - s.omega[lo]!), delta: s.delta[lo]! + f * (s.delta[hi]! - s.delta[lo]!), phase: 0 };
}

export type PresetId = "z2" | "adiabatic-mis" | "quench" | "rabi";

/**
 * Standard sweeps. `z2` and `adiabatic-mis` ramp Omega up at negative
 * detuning, sweep Delta through the transition and ramp Omega down at
 * positive detuning; `quench` jumps to resonance and lets the state evolve
 * freely (the PXP revival experiment); `rabi` is a constant drive.
 */
export function preset(id: PresetId, omegaMax: number, deltaMax: number, duration: number): Schedule {
  const T = duration;
  switch (id) {
    case "z2":
    case "adiabatic-mis":
      return { t: [0, 0.1 * T, 0.8 * T, T], omega: [0, omegaMax, omegaMax, 0], delta: [-deltaMax, -deltaMax, deltaMax, deltaMax] };
    case "quench":
      return { t: [0, T], omega: [omegaMax, omegaMax], delta: [0, 0] };
    case "rabi":
      return { t: [0, T], omega: [omegaMax, omegaMax], delta: [0, 0] };
  }
}

/** Sublattice sign (+1 / -1) of each site by breadth-first colouring of the neighbour graph at distance `radius`; falls back to index parity. */
export function sublattice(lattice: Lattice, radius: number): Int8Array {
  const n = lattice.n;
  const color = new Int8Array(n);
  const adj: number[][] = Array.from({ length: n }, () => []);
  for (let i = 0; i < n; i += 1) {
    for (let j = i + 1; j < n; j += 1) {
      if (Math.hypot(lattice.x[i]! - lattice.x[j]!, lattice.y[i]! - lattice.y[j]!, lattice.z[i]! - lattice.z[j]!) < radius) {
        adj[i]!.push(j);
        adj[j]!.push(i);
      }
    }
  }
  let ok = true;
  for (let s = 0; s < n; s += 1) {
    if (color[s]) continue;
    color[s] = 1;
    const queue = [s];
    while (queue.length) {
      const u = queue.shift()!;
      for (const v of adj[u]!) {
        if (!color[v]) {
          color[v] = (-color[u]!) as 1 | -1;
          queue.push(v);
        } else if (color[v] === color[u]) ok = false;
      }
    }
  }
  if (!ok) for (let i = 0; i < n; i += 1) color[i] = i % 2 === 0 ? 1 : -1;
  return color;
}

/**
 * Z2 order parameter: <(sum_i s_i n_i)^2> / N_max^2 with s_i = +-1 the
 * sublattice sign and N_max the size of the larger sublattice. It is 1 for a
 * perfect checkerboard filling the larger sublattice (and for its mirror when
 * the sublattices are equal) and near 0 for a disordered state.
 */
export function z2Order(sys: System, psi: State, sign: Int8Array): number {
  let acc = 0;
  for (let s = 0; s < sys.dim; s += 1) {
    const p = psi.re[s]! * psi.re[s]! + psi.im[s]! * psi.im[s]!;
    const mask = sys.basis[s]!;
    let stag = 0;
    for (let i = 0; i < sys.n; i += 1) if (mask & (1 << i)) stag += sign[i]!;
    acc += p * stag * stag;
  }
  let plus = 0;
  let minus = 0;
  for (let i = 0; i < sys.n; i += 1) {
    if (sign[i]! > 0) plus += 1;
    else minus += 1;
  }
  const peak = Math.max(plus, minus);
  return acc / (peak * peak);
}

/** Pairs closer than `radius`. */
export function unitDiskEdges(lattice: Lattice, radius: number, atoms?: number[]): [number, number][] {
  const sel = atoms ?? Array.from({ length: lattice.n }, (_, i) => i);
  const edges: [number, number][] = [];
  for (let a = 0; a < sel.length; a += 1) {
    for (let b = a + 1; b < sel.length; b += 1) {
      const i = sel[a]!;
      const j = sel[b]!;
      if (Math.hypot(lattice.x[i]! - lattice.x[j]!, lattice.y[i]! - lattice.y[j]!, lattice.z[i]! - lattice.z[j]!) < radius) edges.push([a, b]);
    }
  }
  return edges;
}

export type MisInfo = {
  /** Size of the largest independent set. */
  size: number;
  /** Number of independent sets of that size. */
  count: number;
  /** Number of independent sets in total (the blockade subspace dimension). */
  independentSets: number;
};

/** Exact maximum independent set of a graph on n <= 24 vertices by enumerating independent sets. */
export function maxIndependentSet(n: number, edges: [number, number][]): MisInfo {
  const basis = enumerateBlockadeBasis(n, edges, 2_000_000);
  const pop = (x: number) => {
    let v = x >>> 0;
    let c = 0;
    while (v) {
      v &= v - 1;
      c += 1;
    }
    return c;
  };
  let best = 0;
  let count = 0;
  for (let i = 0; i < basis.length; i += 1) {
    const c = pop(basis[i]!);
    if (c > best) {
      best = c;
      count = 1;
    } else if (c === best) count += 1;
  }
  return { size: best, count, independentSets: basis.length };
}

export type Outcome = { mask: number; bits: string; count: number; probability: number; size: number; independent: boolean };

export type AnalogResult = {
  t: Float64Array;
  /** Mean number of Rydberg excitations at each sample. */
  meanExcitations: Float64Array;
  z2: Float64Array;
  /** Rydberg density per atom, one row of n values per sample, row major. */
  density: Float64Array;
  samples: number;
  atoms: number;
  /** Norm of the state at each sample (should be 1). */
  norm: Float64Array;
  /** Measured bitstrings from the final state, most frequent first. */
  outcomes: Outcome[];
  mis: MisInfo | null;
  /** Probability of finding a maximum independent set. */
  misProbability: number;
  /** Mean size of measured sets over the maximum size. */
  approximationRatio: number;
  capped: boolean;
};

export function maskToString(mask: number, n: number): string {
  let s = "";
  for (let i = 0; i < n; i += 1) s += mask & (1 << i) ? "1" : "0";
  return s;
}

/** Evolves the ground state under the schedule and measures. */
export function runAnalog(args: {
  sys: System;
  schedule: Schedule;
  samples: number;
  shots: number;
  rng: Rng;
  /** Edges of the graph for the independent set analysis (omit to skip). */
  edges?: [number, number][];
  sign?: Int8Array;
  onProgress?: (f: number) => void;
  cancelled?: () => boolean;
}): AnalogResult {
  const { sys, schedule, samples } = args;
  const T = scheduleDuration(schedule);
  const sign = args.sign ?? Int8Array.from({ length: sys.n }, (_, i) => (i % 2 === 0 ? 1 : -1));
  const t = new Float64Array(samples + 1);
  const mean = new Float64Array(samples + 1);
  const z2 = new Float64Array(samples + 1);
  const norm = new Float64Array(samples + 1);
  const density = new Float64Array((samples + 1) * sys.n);
  let idx = 0;
  const psi = groundState(sys);
  const omegaMax = Math.max(...schedule.omega.map(Math.abs));
  const deltaMax = Math.max(...schedule.delta.map(Math.abs));
  const { capped } = evolve(sys, psi, (time) => driveAt(schedule, time), {
    duration: T,
    omegaMax,
    deltaMax,
    samples,
    onSample: (snap) => {
      if (idx > samples) return;
      t[idx] = snap.t;
      mean[idx] = meanExcitations(sys, snap.psi);
      z2[idx] = z2Order(sys, snap.psi, sign);
      norm[idx] = snap.norm;
      density.set(rydbergDensity(sys, snap.psi), idx * sys.n);
      idx += 1;
    },
    ...(args.onProgress ? { onProgress: args.onProgress } : {}),
    ...(args.cancelled ? { cancelled: args.cancelled } : {}),
  });
  const counts = sampleOutcomes(sys, psi, args.shots, args.rng);
  const edgeSet = new Set((args.edges ?? []).map(([a, b]) => `${Math.min(a, b)},${Math.max(a, b)}`));
  const isIndependent = (mask: number) => {
    for (const key of edgeSet) {
      const [a, b] = key.split(",").map(Number) as [number, number];
      if (mask & (1 << a) && mask & (1 << b)) return false;
    }
    return true;
  };
  const pop = (x: number) => {
    let v = x >>> 0;
    let c = 0;
    while (v) {
      v &= v - 1;
      c += 1;
    }
    return c;
  };
  const outcomes: Outcome[] = [...counts.entries()]
    .map(([mask, count]) => ({ mask, bits: maskToString(mask, sys.n), count, probability: count / args.shots, size: pop(mask), independent: args.edges ? isIndependent(mask) : true }))
    .sort((a, b) => b.count - a.count || a.mask - b.mask);
  const mis = args.edges && sys.n <= 24 ? maxIndependentSet(sys.n, args.edges) : null;
  let misProb = 0;
  let meanSize = 0;
  for (const o of outcomes) {
    meanSize += o.size * o.probability;
    if (mis && o.independent && o.size === mis.size) misProb += o.probability;
  }
  return {
    t,
    meanExcitations: mean,
    z2,
    density,
    samples: samples + 1,
    atoms: sys.n,
    norm,
    outcomes,
    mis,
    misProbability: misProb,
    approximationRatio: mis && mis.size > 0 ? meanSize / mis.size : 0,
    capped,
  };
}

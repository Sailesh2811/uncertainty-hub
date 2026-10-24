import { countCollisions, heavyHex, squareLattice } from "@site/components/chapters/figures/scMath.js";

/**
 * Frequency allocation for fixed-frequency transmons, with fabrication spread.
 *
 * The collision rule is the chapter's (`scMath.countCollisions`: two coupled
 * qubits collide if their detuning is within a band of 0 or of the
 * anharmonicity). What this adds is the planning and the spread: neighbours
 * are given different target frequencies by a greedy colouring, each qubit
 * then lands off target by a Gaussian of width sigma, as junction resistance
 * varies across a wafer, and the fraction of chips with no collision at all is
 * the yield. Deterministic: the same seed gives the same chips.
 */
export type Lattice = { nodes: { x: number; y: number }[]; edges: [number, number][] };

export const ALPHA_GHZ = 0.33;
export const BAND_GHZ = 0.017;
export const BASE_GHZ = 5.0;

/** A heavy-hex patch and a square lattice with the same number of qubits. */
export function lattices(rows = 2, cols = 3): { heavyHex: Lattice; square: Lattice } {
  const hh = heavyHex(rows, cols) as Lattice;
  return { heavyHex: hh, square: squareLattice(hh.nodes.length) as Lattice };
}

/** Greedy colouring in index order: each qubit takes the lowest colour no planned neighbour has. */
export function colour(lattice: Lattice): number[] {
  const n = lattice.nodes.length;
  const near: number[][] = Array.from({ length: n }, () => []);
  for (const [a, b] of lattice.edges) {
    near[a]!.push(b);
    near[b]!.push(a);
  }
  const out = new Array<number>(n).fill(-1);
  for (let i = 0; i < n; i += 1) {
    const used = new Set(near[i]!.map((j) => out[j]).filter((c) => c! >= 0));
    let c = 0;
    while (used.has(c)) c += 1;
    out[i] = c;
  }
  return out;
}

/** Target frequencies, GHz: one step apart per colour. */
export const planned = (colours: number[], stepGHz: number) => colours.map((c) => BASE_GHZ + c * stepGHz);

/** Seeded uniform in [0, 1) (mulberry32). */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussian(next: () => number) {
  const u = Math.max(next(), 1e-12);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * next());
}

/** One fabricated chip: every qubit off target by N(0, sigma). */
export function fabricate(targets: number[], sigmaGHz: number, next: () => number) {
  return targets.map((f) => f + sigmaGHz * gaussian(next));
}

/** The edges of one chip that collide, by the chapter's rule. */
export function collidingEdges(freqs: number[], edges: [number, number][], alpha = ALPHA_GHZ, band = BAND_GHZ) {
  return edges.filter((e) => countCollisions(freqs, [e], alpha, band) > 0);
}

export type YieldResult = { meanCollisions: number; yield: number };

/** Mean collisions per chip and the fraction of chips with none, over `trials` chips. */
export function collisionYield(lattice: Lattice, stepGHz: number, sigmaGHz: number, trials = 300, seed = 7): YieldResult {
  const targets = planned(colour(lattice), stepGHz);
  const next = rng(seed);
  let total = 0;
  let clean = 0;
  for (let t = 0; t < trials; t += 1) {
    const n = countCollisions(fabricate(targets, sigmaGHz, next), lattice.edges, ALPHA_GHZ, BAND_GHZ);
    total += n;
    if (n === 0) clean += 1;
  }
  return { meanCollisions: total / trials, yield: clean / trials };
}

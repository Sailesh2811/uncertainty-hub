/**
 * Circuit simulation on a state vector of up to 12 qubits.
 *
 * Qubit q is bit q of the basis index, |0> is the lower hyperfine state and
 * |1> the upper one, and bitstrings are written with qubit 0 first. This is
 * the ideal, noise-free reference that the zoned compiler (`schedule.ts`)
 * lowers to the native gates of a neutral atom machine (single-qubit
 * rotations, CZ and CCZ) and that `runZoned` samples with errors.
 */

export type Gate =
  | { kind: "rx" | "ry" | "rz"; q: [number]; theta: number }
  | { kind: "h" | "x" | "y" | "z"; q: [number] }
  | { kind: "cnot"; q: [number, number] }
  | { kind: "cz"; q: [number, number] }
  | { kind: "ccz"; q: [number, number, number] }
  | { kind: "measure"; q: [number] };

export type Circuit = { qubits: number; gates: Gate[] };

export type State = { n: number; re: Float64Array; im: Float64Array };

export const MAX_QUBITS = 12;

export function zeroState(n: number): State {
  const re = new Float64Array(1 << n);
  re[0] = 1;
  return { n, re, im: new Float64Array(1 << n) };
}

/** Applies a 2x2 complex matrix [[a, b], [c, d]] given as 8 numbers to qubit q. */
function apply1(s: State, q: number, m: readonly number[]) {
  const [ar, ai, br, bi, cr, ci, dr, di] = m as [number, number, number, number, number, number, number, number];
  const bit = 1 << q;
  for (let i = 0; i < s.re.length; i += 1) {
    if (i & bit) continue;
    const j = i | bit;
    const xr = s.re[i]!;
    const xi = s.im[i]!;
    const yr = s.re[j]!;
    const yi = s.im[j]!;
    s.re[i] = ar * xr - ai * xi + br * yr - bi * yi;
    s.im[i] = ar * xi + ai * xr + br * yi + bi * yr;
    s.re[j] = cr * xr - ci * xi + dr * yr - di * yi;
    s.im[j] = cr * xi + ci * xr + dr * yi + di * yr;
  }
}

const R = Math.SQRT1_2;
const MATS = {
  h: [R, 0, R, 0, R, 0, -R, 0],
  x: [0, 0, 1, 0, 1, 0, 0, 0],
  y: [0, 0, 0, -1, 0, 1, 0, 0],
  z: [1, 0, 0, 0, 0, 0, -1, 0],
} as const;

const rx = (t: number) => [Math.cos(t / 2), 0, 0, -Math.sin(t / 2), 0, -Math.sin(t / 2), Math.cos(t / 2), 0];
const ry = (t: number) => [Math.cos(t / 2), 0, -Math.sin(t / 2), 0, Math.sin(t / 2), 0, Math.cos(t / 2), 0];
const rz = (t: number) => [Math.cos(t / 2), -Math.sin(t / 2), 0, 0, 0, 0, Math.cos(t / 2), Math.sin(t / 2)];

function applyCnot(s: State, control: number, target: number) {
  const cb = 1 << control;
  const tb = 1 << target;
  for (let i = 0; i < s.re.length; i += 1) {
    if (!(i & cb) || i & tb) continue;
    const j = i | tb;
    const r = s.re[i]!;
    const im = s.im[i]!;
    s.re[i] = s.re[j]!;
    s.im[i] = s.im[j]!;
    s.re[j] = r;
    s.im[j] = im;
  }
}

/** Phase of -1 on the basis states where every listed qubit is 1. */
function applyPhaseFlip(s: State, qubits: readonly number[]) {
  let mask = 0;
  for (const q of qubits) mask |= 1 << q;
  for (let i = 0; i < s.re.length; i += 1) {
    if ((i & mask) === mask) {
      s.re[i] = -s.re[i]!;
      s.im[i] = -s.im[i]!;
    }
  }
}

export function applyGate(s: State, g: Gate) {
  switch (g.kind) {
    case "rx":
      return apply1(s, g.q[0], rx(g.theta));
    case "ry":
      return apply1(s, g.q[0], ry(g.theta));
    case "rz":
      return apply1(s, g.q[0], rz(g.theta));
    case "h":
    case "x":
    case "y":
    case "z":
      return apply1(s, g.q[0], MATS[g.kind]);
    case "cnot":
      return applyCnot(s, g.q[0], g.q[1]);
    case "cz":
    case "ccz":
      return applyPhaseFlip(s, g.q);
    case "measure":
      return;
  }
}

export function simulate(circuit: Circuit, from?: State): State {
  if (circuit.qubits > MAX_QUBITS) throw new Error(`at most ${MAX_QUBITS} qubits`);
  const s = from ?? zeroState(circuit.qubits);
  for (const g of circuit.gates) applyGate(s, g);
  return s;
}

export function probabilities(s: State): Float64Array {
  const p = new Float64Array(s.re.length);
  for (let i = 0; i < p.length; i += 1) p[i] = s.re[i]! ** 2 + s.im[i]! ** 2;
  return p;
}

// ---------------------------------------------------------------- routing

/**
 * What the same circuit costs on a nearest-neighbour line of qubits, as on
 * most fixed-coupler chips: a greedy router that swaps the partner next to
 * the other qubit. Each SWAP is three two-qubit gates.
 */
export function lineRoutingOverhead(circuit: Circuit): { allToAll: number; swaps: number; line: number } {
  const layout = Array.from({ length: circuit.qubits }, (_, i) => i);
  const pos = (q: number) => layout.indexOf(q);
  let two = 0;
  let swaps = 0;
  for (const g of circuit.gates) {
    if (g.kind !== "cnot" && g.kind !== "cz") continue;
    two += 1;
    const [a, b] = g.q;
    const pa = pos(a);
    let pb = pos(b);
    while (Math.abs(pa - pb) > 1) {
      const step = pb > pa ? -1 : 1;
      const next = pb + step;
      [layout[pb], layout[next]] = [layout[next]!, layout[pb]!];
      pb = next;
      swaps += 1;
    }
  }
  return { allToAll: two, swaps, line: two + 3 * swaps };
}

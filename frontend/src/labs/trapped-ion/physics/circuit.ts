import { createRng, type Rng } from "./rng";

/**
 * Circuit simulation, compilation to the native gate set and a pulse
 * schedule, and sampling with errors.
 *
 * State vector over up to 12 qubits. Qubit q is bit q of the basis index.
 * |0> is the dark state (F=0 in 171Yb+), |1> the bright one. Bitstrings are
 * written with qubit 0 first.
 *
 * Native gates of a trapped-ion machine: single-qubit rotations about an
 * axis in the xy plane (Rx, Ry, driven pulses), z rotations that are free
 * (a change of the reference phase of later pulses, "virtual Z"), and the
 * entangling XX gate exp(-i theta X_a X_b) on ANY pair in the chain, so there
 * is no routing. Everything else is compiled to those.
 *
 * Errors in `runCircuit` are applied as stochastic Pauli faults after native
 * gates with the given probabilities, and as flips at readout. SIMPLIFIED:
 * a depolarising-type model with one number per gate class, which the error
 * budget panel fills in from `budget.ts`.
 */

export type Gate =
  | { kind: "rx" | "ry" | "rz"; q: [number]; theta: number }
  | { kind: "h" | "x" | "y" | "z"; q: [number] }
  | { kind: "cnot"; q: [number, number] }
  | { kind: "ms"; q: [number, number]; theta: number }
  | { kind: "measure"; q: [number] };

export type Circuit = { qubits: number; gates: Gate[] };

export type State = { n: number; re: Float64Array; im: Float64Array };

export const MAX_QUBITS = 12;

function zeroState(n: number): State {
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

/** exp(-i theta X_a X_b). */
function applyXX(s: State, a: number, b: number, theta: number) {
  const c = Math.cos(theta);
  const sn = Math.sin(theta);
  const mask = (1 << a) | (1 << b);
  for (let i = 0; i < s.re.length; i += 1) {
    const j = i ^ mask;
    if (j < i) continue;
    const xr = s.re[i]!;
    const xi = s.im[i]!;
    const yr = s.re[j]!;
    const yi = s.im[j]!;
    // new_i = c x - i s y ; new_j = c y - i s x
    s.re[i] = c * xr + sn * yi;
    s.im[i] = c * xi - sn * yr;
    s.re[j] = c * yr + sn * xi;
    s.im[j] = c * yi - sn * xr;
  }
}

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

function applyGate(s: State, g: Gate) {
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
    case "ms":
      return applyXX(s, g.q[0], g.q[1], g.theta);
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

// ------------------------------------------------------------- compilation

export type NativeGate = Extract<Gate, { kind: "rx" | "ry" | "rz" | "ms" }>;

/**
 * Decompositions into the native set, in time order.
 *  H    = Ry(pi/2) Rz(pi) up to phase: Rz first, then Ry.
 *  CNOT = Ry_c(pi/2), XX(-pi/4), Ry_c(-pi/2), Rx_t(pi/2), Rz_c(pi/2) up to phase.
 *         From CNOT = exp(i pi/4 (1 - Z_c)(1 - X_t)); the Z_c X_t term is an XX
 *         gate conjugated by a y rotation (Maslov, New J. Phys. 19, 023035 (2017)).
 */
function lower(g: Gate): NativeGate[] {
  switch (g.kind) {
    case "rx":
    case "ry":
    case "rz":
    case "ms":
      return [g];
    case "h":
      return [
        { kind: "rz", q: g.q, theta: Math.PI },
        { kind: "ry", q: g.q, theta: Math.PI / 2 },
      ];
    case "x":
      return [{ kind: "rx", q: g.q, theta: Math.PI }];
    case "y":
      return [{ kind: "ry", q: g.q, theta: Math.PI }];
    case "z":
      return [{ kind: "rz", q: g.q, theta: Math.PI }];
    case "cnot": {
      const [c, t] = g.q;
      return [
        { kind: "ry", q: [c], theta: Math.PI / 2 },
        { kind: "ms", q: [c, t], theta: -Math.PI / 4 },
        { kind: "ry", q: [c], theta: -Math.PI / 2 },
        { kind: "rx", q: [t], theta: Math.PI / 2 },
        { kind: "rz", q: [c], theta: Math.PI / 2 },
      ];
    }
    case "measure":
      return [];
  }
}

export type BeamTag = "raman-355" | "cool-369" | "pump-369" | "repump-935" | "microwave" | "none";

export type ScheduleEvent = {
  kind: "init" | "pulse" | "virtual-z" | "ms" | "shuttle" | "detect";
  /** Ion indices involved. */
  qubits: number[];
  start: number;
  duration: number;
  beams: BeamTag[];
  theta?: number;
  /** The native gate this event performs, for events that change the state. */
  native?: NativeGate;
  /** For shuttles: zone moved from and to. */
  zones?: [number, number];
};

export type CompileOptions = {
  layout?: "chain" | "qccd";
  zoneSize?: number;
  /** Duration of a pi rotation, s. */
  piTime?: number;
  msTime?: number;
  detectTime?: number;
  initTime?: number;
  /** One zone-to-zone hop, s. */
  shuttleTime?: number;
};

export function compile(circuit: Circuit, options: CompileOptions = {}): { native: NativeGate[]; schedule: ScheduleEvent[] } {
  const opt = {
    layout: options.layout ?? "chain",
    zoneSize: options.zoneSize ?? 2,
    piTime: options.piTime ?? 2e-6,
    msTime: options.msTime ?? 30e-6,
    detectTime: options.detectTime ?? 300e-6,
    initTime: options.initTime ?? 250e-6,
    shuttleTime: options.shuttleTime ?? 100e-6,
  };
  const native: NativeGate[] = [];
  const events: ScheduleEvent[] = [];
  const free = new Float64Array(circuit.qubits);
  let msFree = opt.initTime;
  for (let q = 0; q < circuit.qubits; q += 1) free[q] = opt.initTime;
  events.push({
    kind: "init",
    qubits: Array.from({ length: circuit.qubits }, (_, i) => i),
    start: 0,
    duration: opt.initTime,
    beams: ["cool-369", "pump-369", "repump-935"],
  });

  const zone = Array.from({ length: circuit.qubits }, (_, q) => Math.floor(q / opt.zoneSize));

  for (const g of circuit.gates) {
    if (g.kind === "measure") continue;
    // Shuttle partners together on a QCCD chip before a two-qubit gate.
    if (opt.layout === "qccd" && (g.kind === "cnot" || g.kind === "ms")) {
      const [a, b] = g.q;
      if (zone[a]! !== zone[b]!) {
        const hops = Math.abs(zone[a]! - zone[b]!);
        const start = Math.max(free[a]!, free[b]!);
        const dur = hops * opt.shuttleTime;
        events.push({ kind: "shuttle", qubits: [b], start, duration: dur, beams: ["cool-369"], zones: [zone[b]!, zone[a]!] });
        zone[b] = zone[a]!;
        free[a] = free[b] = start + dur;
        msFree = Math.max(msFree, start + dur);
      }
    }
    for (const n of lower(g)) {
      native.push(n);
      if (n.kind === "rz") {
        const q = n.q[0];
        events.push({ kind: "virtual-z", qubits: [q], start: free[q]!, duration: 0, beams: ["none"], theta: n.theta, native: n });
      } else if (n.kind === "ms") {
        const [a, b] = n.q;
        const start = Math.max(free[a]!, free[b]!, msFree);
        events.push({ kind: "ms", qubits: [a, b], start, duration: opt.msTime, beams: ["raman-355"], theta: n.theta, native: n });
        free[a] = free[b] = msFree = start + opt.msTime;
      } else {
        const q = n.q[0];
        const dur = (Math.abs(n.theta) / Math.PI) * opt.piTime;
        events.push({ kind: "pulse", qubits: [q], start: free[q]!, duration: dur, beams: ["raman-355"], theta: n.theta, native: n });
        free[q] = free[q]! + dur;
      }
    }
  }
  let end = 0;
  for (const e of events) end = Math.max(end, e.start + e.duration);
  events.push({
    kind: "detect",
    qubits: Array.from({ length: circuit.qubits }, (_, i) => i),
    start: end,
    duration: opt.detectTime,
    beams: ["cool-369"],
  });
  events.sort((a, b) => a.start - b.start);
  return { native, schedule: events };
}

// --------------------------------------------------------------- sampling

export type ErrorModel = {
  twoQubitError: number;
  oneQubitError: number;
  /** Probability that a measured bit is flipped. */
  readoutFlip: number;
  /** Optional separate flip probabilities by true state. */
  readoutDarkFlip?: number;
  readoutBrightFlip?: number;
};

export type RunResult = {
  counts: Record<string, number>;
  ideal: Float64Array;
  shots: number;
  /** Fraction of shots in which at least one gate fault occurred. */
  faultyShots: number;
};

function sampleIndex(p: Float64Array, rng: Rng): number {
  let u = rng.next();
  for (let i = 0; i < p.length; i += 1) {
    u -= p[i]!;
    if (u < 0) return i;
  }
  return p.length - 1;
}

const PAULI: Gate["kind"][] = ["x", "y", "z"];

export function runCircuit(
  circuit: Circuit,
  options: { shots: number; seed?: number; errors: ErrorModel; compileOptions?: CompileOptions },
): RunResult {
  const rng = createRng(options.seed ?? 1);
  const { native } = compile(circuit, options.compileOptions);
  const ideal = probabilities(simulate({ qubits: circuit.qubits, gates: native }));
  const err = options.errors;
  const rates = native.map((g) => (g.kind === "ms" ? err.twoQubitError : g.kind === "rz" ? 0 : err.oneQubitError));
  let pClean = 1;
  for (const r of rates) pClean *= 1 - r;

  const counts: Record<string, number> = {};
  let faulty = 0;
  const n = circuit.qubits;
  for (let shot = 0; shot < options.shots; shot += 1) {
    let index: number;
    if (rng.next() < pClean) {
      index = sampleIndex(ideal, rng);
    } else {
      faulty += 1;
      // Faults conditioned on at least one occurring: draw until one does.
      let hit: boolean[];
      do {
        hit = rates.map((r) => rng.next() < r);
      } while (!hit.some(Boolean));
      const s = zeroState(n);
      native.forEach((g, i) => {
        applyGate(s, g);
        if (hit[i]) {
          const q = g.q[Math.floor(rng.next() * g.q.length)]!;
          applyGate(s, { kind: PAULI[Math.floor(rng.next() * 3)] as "x", q: [q] });
        }
      });
      index = sampleIndex(probabilities(s), rng);
    }
    let bits = "";
    for (let q = 0; q < n; q += 1) {
      let bit = (index >> q) & 1;
      const flip = bit === 1 ? (err.readoutBrightFlip ?? err.readoutFlip) : (err.readoutDarkFlip ?? err.readoutFlip);
      if (rng.next() < flip) bit ^= 1;
      bits += bit;
    }
    counts[bits] = (counts[bits] ?? 0) + 1;
  }
  return { counts, ideal, shots: options.shots, faultyShots: faulty / options.shots };
}

// ---------------------------------------------------------------- routing

/**
 * What the same circuit costs on a nearest-neighbour line of qubits, as on
 * most fixed-coupler chips: a greedy router that swaps the partner next to
 * the other qubit. Each SWAP is three two-qubit gates. On an ion chain every
 * pair is directly coupled, so the count is just the number of gates.
 */
export function lineRoutingOverhead(circuit: Circuit): { allToAll: number; swaps: number; line: number } {
  const layout = Array.from({ length: circuit.qubits }, (_, i) => i);
  const pos = (q: number) => layout.indexOf(q);
  let two = 0;
  let swaps = 0;
  for (const g of circuit.gates) {
    if (g.kind !== "cnot" && g.kind !== "ms") continue;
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

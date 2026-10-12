/**
 * Zone-aware compilation of a circuit for a neutral atom machine, and its
 * execution statistics.
 *
 * The machine has three regions: a storage zone where atoms sit far apart and
 * are protected from the Rydberg light, an entangling zone where a global
 * Rydberg pulse acts on atoms that have been moved into blockade range in
 * pairs (or triples), and a readout zone for mid-circuit measurement. Atoms
 * travel between zones on AOD tweezers.
 *
 * Rules the compiler follows:
 *  - gates are layered by dependency (a gate runs one layer after the last
 *    gate on any of its qubits);
 *  - in a layer, single-qubit rotations come first: if every qubit gets the
 *    same rotation it is one global pulse, otherwise locally addressed pulses,
 *    one per distinct rotation; z rotations are free (virtual);
 *  - CZ and CCZ gates of a layer run in rounds of at most `slots` clusters,
 *    because clusters in parallel must be separated by more than the
 *    blockade radius so that atoms of different pairs do not blockade each
 *    other; each round is move in, one global Rydberg pulse, move out;
 *  - measurement of a qubit moves it to the readout zone; the final readout
 *    images the remaining atoms in place.
 *
 * SIMPLIFIED MODEL, and the panel says so: layers do not overlap in time,
 * atoms always return to storage after a round, and the move time is set by
 * how many AOD batches are needed.
 */
import { createRng, type Rng } from "./rng";
import { applyGate, probabilities, simulate, zeroState, lineRoutingOverhead, type Circuit, type Gate } from "./circuit";
import { CIRCUIT, REARRANGE, VACUUM } from "../config/defaults";
import { vacuumLifetime } from "./vacuum";

export type BeamRole = "none" | "microwave" | "raman" | "ryd-lower" | "ryd-upper" | "tweezer" | "aod" | "imaging" | "pushout" | "pump";
export type Zone = "storage" | "entangling" | "readout";

export type NeutralOp =
  | { kind: "rx" | "ry" | "rz"; q: [number]; theta: number }
  | { kind: "cz"; q: [number, number] }
  | { kind: "ccz"; q: [number, number, number] }
  | { kind: "measure"; q: [number] };

/** Decomposition into the neutral atom native set: single-qubit rotations, CZ, CCZ and measurement. */
export function lowerNeutral(g: Gate): NeutralOp[] {
  switch (g.kind) {
    case "rx":
    case "ry":
    case "rz":
      return [{ kind: g.kind, q: g.q, theta: g.theta }];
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
        { kind: "rz", q: [t], theta: Math.PI },
        { kind: "ry", q: [t], theta: Math.PI / 2 },
        { kind: "cz", q: [c, t] },
        { kind: "rz", q: [t], theta: Math.PI },
        { kind: "ry", q: [t], theta: Math.PI / 2 },
      ];
    }
    case "cz":
      return [{ kind: "cz", q: g.q }];
    case "ccz":
      return [{ kind: "ccz", q: g.q }];
    case "measure":
      return [{ kind: "measure", q: g.q }];
  }
}

export type ZonedEvent = {
  kind: "init" | "global" | "local" | "virtual-z" | "move-in" | "cz" | "ccz" | "move-out" | "measure";
  qubits: number[];
  /** Clusters acting in parallel (entangling events). */
  groups?: number[][];
  start: number;
  duration: number;
  beams: BeamRole[];
  zone: Zone;
  theta?: number;
  note: string;
};

export type ZoneParams = {
  globalPiS: number;
  localPiS: number;
  czS: number;
  cczS: number;
  zoneMoveS: number;
  moveBatch: number;
  measureS: number;
  initS: number;
  /** Probability to lose an atom per move, per imaging. */
  moveLoss: number;
  imagingLoss: number;
  /** Atom lifetime in the trap, s. */
  lifetimeS: number;
  /** Number of clusters that fit in the entangling zone at once. */
  slots: number;
};

export type EntanglingZone = {
  slotPitch: number;
  slots: number;
  /** V / Omega at the pair spacing. */
  blockadeRatio: number;
  /** Atoms of different pairs are farther apart than R_b. */
  separated: boolean;
};

/**
 * Entangling zone geometry. Atoms of a pair sit `pairSpacing` apart; the pitch
 * between pair centres is chosen so the nearest atoms of neighbouring pairs
 * are 1.1 R_b apart. The number of slots is the zone width over that pitch.
 */
export function entanglingZone(args: { blockadeRadius: number; pairSpacing: number; zoneWidth?: number; margin?: number }): EntanglingZone {
  const margin = args.margin ?? CIRCUIT.pitchMargin;
  const pitch = margin * args.blockadeRadius + args.pairSpacing;
  const slots = Math.max(1, Math.floor((args.zoneWidth ?? CIRCUIT.zoneWidthM) / pitch));
  return {
    slotPitch: pitch,
    slots,
    blockadeRatio: Math.pow(args.blockadeRadius / args.pairSpacing, 6),
    separated: pitch - args.pairSpacing > args.blockadeRadius,
  };
}

export const defaultZoneParams = (lifetimeS: number = vacuumLifetime(VACUUM.pressureMbar, 1e-3), slots = 30): ZoneParams => ({
  globalPiS: CIRCUIT.globalPulseS,
  localPiS: CIRCUIT.localPulseS,
  czS: CIRCUIT.czS,
  cczS: CIRCUIT.cczS,
  zoneMoveS: CIRCUIT.zoneMoveS,
  moveBatch: CIRCUIT.moveBatch,
  measureS: CIRCUIT.measureS,
  initS: CIRCUIT.initS,
  moveLoss: REARRANGE.moveLoss,
  imagingLoss: REARRANGE.imagingLoss,
  lifetimeS,
  slots,
});

export type ZonedSchedule = {
  events: ZonedEvent[];
  native: NeutralOp[];
  totalTimeS: number;
  gatingTimeS: number;
  movingTimeS: number;
  measuringTimeS: number;
  initTimeS: number;
  layers: number;
  /** Clusters per entangling round, in order. */
  parallelism: number[];
  moves: number;
  midCircuitMeasurements: number;
  /** Probability each atom survives the whole circuit. */
  survivalPerAtom: Float64Array;
  survival: number;
  twoQubitGates: number;
  threeQubitGates: number;
  singleQubitPulses: number;
  globalPulses: number;
  localPulses: number;
};

const wrapAngle = (t: number) => {
  const a = Math.abs(t) % (2 * Math.PI);
  return Math.min(a, 2 * Math.PI - a);
};

/** Compiles a circuit into zone-aware events with timing and loss. */
export function compileZoned(circuit: Circuit, params: ZoneParams): ZonedSchedule {
  const n = circuit.qubits;
  const native: NeutralOp[] = [];
  for (const g of circuit.gates) native.push(...lowerNeutral(g));

  // Dependency levels.
  const ready = new Int32Array(n);
  const level: number[] = native.map((op) => {
    const lv = Math.max(...op.q.map((q) => ready[q]!));
    for (const q of op.q) ready[q] = lv + 1;
    return lv;
  });
  const last = new Int32Array(n).fill(-1);
  native.forEach((op, i) => {
    for (const q of op.q) last[q] = i;
  });

  const events: ZonedEvent[] = [];
  let clock = 0;
  const push = (e: Omit<ZonedEvent, "start">) => {
    events.push({ ...e, start: clock });
    clock += e.duration;
  };
  const moveCount = new Int32Array(n);
  const imageCount = new Int32Array(n);
  const parallelism: number[] = [];
  let midCircuit = 0;
  let globalPulses = 0;
  let localPulses = 0;

  push({ kind: "init", qubits: Array.from({ length: n }, (_, i) => i), duration: params.initS, beams: ["pump", "microwave"], zone: "storage", note: "Optical pumping into the starting state" });

  const maxLevel = level.length ? Math.max(...level) : -1;
  const measured = new Set<number>();
  for (let L = 0; L <= maxLevel; L += 1) {
    const ops = native.map((op, i) => ({ op, i })).filter((x) => level[x.i] === L);
    // Single-qubit layer.
    const rots = ops.filter((x) => x.op.kind === "rx" || x.op.kind === "ry" || x.op.kind === "rz").map((x) => x.op as Extract<NeutralOp, { theta: number }>);
    const virtual = rots.filter((r) => r.kind === "rz");
    if (virtual.length) {
      push({ kind: "virtual-z", qubits: virtual.map((r) => r.q[0]), duration: 0, beams: ["none"], zone: "storage", theta: virtual[0]!.theta, note: "Phase of later pulses advanced in software" });
    }
    const physical = rots.filter((r) => r.kind !== "rz");
    const groups = new Map<string, { kind: string; theta: number; qubits: number[] }>();
    for (const r of physical) {
      const key = `${r.kind}:${r.theta.toFixed(9)}`;
      const g = groups.get(key) ?? { kind: r.kind, theta: r.theta, qubits: [] };
      g.qubits.push(r.q[0]);
      groups.set(key, g);
    }
    for (const g of groups.values()) {
      const duration = (wrapAngle(g.theta) / Math.PI) * (g.qubits.length === n ? params.globalPiS : params.localPiS);
      if (g.qubits.length === n) {
        globalPulses += 1;
        push({ kind: "global", qubits: g.qubits, duration, beams: ["microwave"], zone: "storage", theta: g.theta, note: `Global ${g.kind} rotation on every atom` });
      } else {
        localPulses += 1;
        push({ kind: "local", qubits: g.qubits, duration, beams: ["raman", "aod"], zone: "storage", theta: g.theta, note: `Locally addressed ${g.kind} rotation` });
      }
    }
    // Entangling rounds.
    const gates = ops.filter((x) => x.op.kind === "cz" || x.op.kind === "ccz").map((x) => x.op.q as number[]);
    let round: number[][] = [];
    let used = 0;
    const flush = () => {
      if (!round.length) return;
      const atoms = round.flat();
      const batches = Math.ceil(atoms.length / params.moveBatch);
      for (const q of atoms) moveCount[q] = moveCount[q]! + 2;
      parallelism.push(round.length);
      const hasCcz = round.some((c) => c.length === 3);
      push({ kind: "move-in", qubits: atoms, groups: round, duration: batches * params.zoneMoveS, beams: ["aod", "tweezer"], zone: "entangling", note: `Move ${atoms.length} atoms into ${round.length} blockade cluster${round.length > 1 ? "s" : ""}` });
      push({ kind: hasCcz ? "ccz" : "cz", qubits: atoms, groups: round, duration: hasCcz ? params.cczS : params.czS, beams: ["ryd-lower", "ryd-upper"], zone: "entangling", note: `One global Rydberg pulse entangles ${round.length} cluster${round.length > 1 ? "s" : ""} in parallel` });
      push({ kind: "move-out", qubits: atoms, groups: round, duration: batches * params.zoneMoveS, beams: ["aod", "tweezer"], zone: "storage", note: "Return the atoms to storage" });
      round = [];
      used = 0;
    };
    for (const gq of gates) {
      const need = gq.length === 3 ? 2 : 1;
      if (used + need > params.slots) flush();
      round.push(gq);
      used += need;
    }
    flush();
    // Measurements.
    const meas = ops.filter((x) => x.op.kind === "measure").map((x) => ({ q: x.op.q[0] as number, i: x.i }));
    if (meas.length) {
      const qs = meas.map((m) => m.q);
      const batches = Math.ceil(qs.length / params.moveBatch);
      for (const m of meas) {
        moveCount[m.q] = moveCount[m.q]! + 1;
        imageCount[m.q] = imageCount[m.q]! + 1;
        measured.add(m.q);
        if (last[m.q]! > m.i) midCircuit += 1;
      }
      push({ kind: "measure", qubits: qs, duration: batches * params.zoneMoveS + params.measureS, beams: ["aod", "imaging"], zone: "readout", note: "Move to the readout zone and image" });
    }
  }
  const rest = Array.from({ length: n }, (_, i) => i).filter((q) => !measured.has(q));
  if (rest.length) {
    for (const q of rest) imageCount[q] = imageCount[q]! + 1;
    push({ kind: "measure", qubits: rest, duration: params.measureS, beams: ["imaging"], zone: "readout", note: "Final fluorescence image of the remaining atoms" });
  }

  const total = clock;
  const sum = (kinds: ZonedEvent["kind"][]) => events.filter((e) => kinds.includes(e.kind)).reduce((s, e) => s + e.duration, 0);
  const survivalPerAtom = new Float64Array(n);
  let survival = 1;
  for (let q = 0; q < n; q += 1) {
    const s = Math.pow(1 - params.moveLoss, moveCount[q]!) * Math.pow(1 - params.imagingLoss, imageCount[q]!) * Math.exp(-total / params.lifetimeS);
    survivalPerAtom[q] = s;
    survival *= s;
  }
  return {
    events,
    native,
    totalTimeS: total,
    gatingTimeS: sum(["global", "local", "cz", "ccz"]),
    movingTimeS: sum(["move-in", "move-out"]),
    measuringTimeS: sum(["measure"]),
    initTimeS: sum(["init"]),
    layers: maxLevel + 1,
    parallelism,
    moves: moveCount.reduce((s, v) => s + v, 0),
    midCircuitMeasurements: midCircuit,
    survivalPerAtom,
    survival,
    twoQubitGates: native.filter((o) => o.kind === "cz").length,
    threeQubitGates: native.filter((o) => o.kind === "ccz").length,
    singleQubitPulses: globalPulses + localPulses,
    globalPulses,
    localPulses,
  };
}

export type ZonedErrors = {
  oneQubit: number;
  cz: number;
  ccz: number;
  /** Probability an atom present is read as absent, and an empty site read as present. */
  falseNegative: number;
  falsePositive: number;
};

export type ZonedRun = {
  /** Outcome strings with qubit 0 first. A lost atom reads as 1 (the pushed-out state). */
  counts: Record<string, number>;
  /** Only shots in which no atom was lost (survival imaging heralds the rest). */
  heralded: Record<string, number>;
  ideal: Float64Array;
  shots: number;
  lostShots: number;
  faultyShots: number;
};

const PAULI: ("x" | "y" | "z")[] = ["x", "y", "z"];

function sampleIndex(p: Float64Array, rng: Rng): number {
  let u = rng.next();
  for (let i = 0; i < p.length; i += 1) {
    u -= p[i]!;
    if (u < 0) return i;
  }
  return p.length - 1;
}

/** Samples the circuit with gate faults, atom loss and readout errors. */
export function runZoned(args: { circuit: Circuit; schedule: ZonedSchedule; shots: number; seed?: number; errors: ZonedErrors }): ZonedRun {
  const rng = createRng(args.seed ?? CIRCUIT.seed);
  const n = args.circuit.qubits;
  const ops = args.schedule.native.filter((o) => o.kind !== "measure");
  const gates: Gate[] = ops.map((o) => (o.kind === "cz" ? { kind: "cz", q: o.q } : o.kind === "ccz" ? { kind: "ccz", q: o.q } : { kind: o.kind, q: o.q, theta: o.theta }));
  const ideal = probabilities(simulate({ qubits: n, gates }));
  const rate = (o: NeutralOp) => (o.kind === "cz" ? args.errors.cz : o.kind === "ccz" ? args.errors.ccz : o.kind === "rz" ? 0 : args.errors.oneQubit);
  const rates = ops.map(rate);
  const pClean = rates.reduce((p, r) => p * (1 - r), 1);
  const counts: Record<string, number> = {};
  const heralded: Record<string, number> = {};
  let faulty = 0;
  let lostShots = 0;
  for (let shot = 0; shot < args.shots; shot += 1) {
    let index: number;
    if (rng.next() < pClean) index = sampleIndex(ideal, rng);
    else {
      faulty += 1;
      let hit: boolean[];
      do hit = rates.map((r) => rng.next() < r);
      while (!hit.some(Boolean));
      const s = zeroState(n);
      gates.forEach((g, i) => {
        applyGate(s, g);
        if (hit[i]) applyGate(s, { kind: PAULI[Math.floor(rng.next() * 3)]!, q: [g.q[Math.floor(rng.next() * g.q.length)]!] });
      });
      index = sampleIndex(probabilities(s), rng);
    }
    let bits = "";
    let lost = false;
    for (let q = 0; q < n; q += 1) {
      let bit = (index >> q) & 1;
      if (rng.next() > args.schedule.survivalPerAtom[q]!) {
        lost = true;
        bit = 1;
      } else if (bit === 1 ? rng.next() < args.errors.falsePositive : rng.next() < args.errors.falseNegative) bit ^= 1;
      bits += bit;
    }
    counts[bits] = (counts[bits] ?? 0) + 1;
    if (lost) lostShots += 1;
    else heralded[bits] = (heralded[bits] ?? 0) + 1;
  }
  return { counts, heralded, ideal, shots: args.shots, lostShots: lostShots / args.shots, faultyShots: faulty / args.shots };
}

export type ConnectivityRow = {
  platform: "neutral atom" | "trapped ion" | "superconducting";
  twoQubitGates: number;
  extraSwaps: number;
  totalTwoQubitGates: number;
  timeS: number;
  note: string;
};

/**
 * What the same circuit costs on each platform. Neutral atoms reconfigure the
 * array, so a gate between any two atoms costs a move, not a swap. A trapped
 * ion chain couples every pair directly (all to all), but the gates are
 * slower and run one at a time on a given pair. A fixed superconducting line
 * of nearest-neighbour couplers needs swaps for distant pairs. Typical gate
 * times: ion MS gate 100 microseconds (30 to 200), superconducting CZ 40
 * nanoseconds (20 to 100).
 */
export function connectivityComparison(circuit: Circuit, neutralTimeS: number, ionGateS = 100e-6, scGateS = 40e-9): ConnectivityRow[] {
  const route = lineRoutingOverhead(circuit);
  const two = Math.max(
    route.allToAll,
    circuit.gates.filter((g) => g.kind === "cz" || g.kind === "cnot").length,
  );
  return [
    { platform: "neutral atom", twoQubitGates: two, extraSwaps: 0, totalTwoQubitGates: two, timeS: neutralTimeS, note: "Atoms are moved next to each other. The cost is move time, not extra gates." },
    { platform: "trapped ion", twoQubitGates: two, extraSwaps: 0, totalTwoQubitGates: two, timeS: two * ionGateS, note: "Every pair in the chain is directly coupled. Gates are slower and run in sequence." },
    { platform: "superconducting", twoQubitGates: two, extraSwaps: route.swaps, totalTwoQubitGates: route.line, timeS: route.line * scGateS, note: "Fixed nearest-neighbour couplers. Distant pairs need SWAPs, three gates each." },
  ];
}

import { useSyncExternalStore } from "react";
import { ANALOG, ARRAY, ATOMS, CIRCUIT, COOLING_STAGES, DEFAULT_ATOM, IMAGING, LOADING, MOT, NOISE, QUBIT, REARRANGE, RYDBERG, TWEEZER, VACUUM, type AtomId } from "@lab-na/config/defaults";
import { KB, TWO_PI } from "@lab-na/physics/constants";
import { makeLattice, type Lattice, type LatticeKind } from "@lab-na/physics/lattice";
import { tweezerSummary, type TweezerSummary } from "@lab-na/physics/tweezer";
import { motState, coolingTimeline, type MotParams, type MotState } from "@lab-na/physics/mot";
import { loadSites, type LoadingMode } from "@lab-na/physics/loading";
import { createRng } from "@lab-na/physics/rng";
import { c6OverHbar, blockadeRadius, rydbergLifetime, twoPhoton, legsForEffectiveRabi, dopplerSigma, vanDerWaals, type Lifetime, type TwoPhoton } from "@lab-na/physics/rydberg";
import type { Algorithm, CostKind } from "@lab-na/physics/rearrange";
import type { Circuit } from "@lab-na/physics/circuit";
import type { DetectorKind } from "@lab-na/physics/detection";
import type { Schedule, PresetId } from "@lab-na/physics/analog";

/**
 * Every tunable of the simulations, in one external store.
 *
 * The panels write here, the physics reads here, and the 3D layer subscribes
 * to the derived part, so a slider in a panel visibly changes the scene. The
 * cheap derived quantities (tweezer depth and frequencies, the lattice, the
 * loaded occupancy, the blockade radius) are recomputed on every change, and
 * the MOT state is memoized on its own inputs. Heavier computations (the
 * many-body solver, rearrangement statistics, gate error budgets) are
 * requested by the panels through the physics worker.
 *
 * Defaults come from `config/defaults.ts`. This file embeds no numbers of its
 * own beyond the initial circuit.
 */

export type LoadPath = "dispenser" | "2dmot" | "zeeman";

export type SimState = {
  atom: AtomId;
  tweezer: { wavelengthNm: number; waistM: number; depthK: number; temperatureK: number; na: number };
  mot: { detuningOverGamma: number; saturationPerBeam: number; gradientGaussPerCm: number; beamRadiusM: number; vaporPressureMbar: number; backgroundMbar: number };
  cooling: {
    cmotDetuning: number;
    cmotSaturation: number;
    cmotGradient: number;
    cmotMs: number;
    pgcDetuning: number;
    pgcSaturation: number;
    pgcMs: number;
    grayDetuning: number;
    graySaturation: number;
    grayMs: number;
    /** Which stage of the cooling sequence the 3D cloud shows. */
    shown: "mot" | "cmot" | "pgc" | "gray";
  };
  loadPath: LoadPath;
  /** The 4 K cell variant: pressure, Rydberg lifetime and the drawn shield. */
  cryo: boolean;
  pressureMbar: number;
  array: { kind: LatticeKind; rows: number; cols: number; layers: number; spacingM: number; targetRows: number; targetCols: number };
  loading: { mode: LoadingMode; meanAtoms: number; seed: number };
  rearrange: { algorithm: Algorithm; cost: CostKind; maxCycles: number; trials: number };
  rydberg: { n: number; omegaHz: number; intermediateDetuningHz: number; lowerOverUpper: number; protocol: "optimal" | "jaksch"; pairSpacingM: number; deltaOverOmega: number };
  noise: { intensity: number; laserHz: number; timing: number; erasureFraction: number };
  qubit: { drive: "microwave" | "raman"; rabiHz: number; detuningHz: number; pulseUs: number; phase: number; fieldGauss: number; fieldNoiseGauss: number; states: "clock" | "stretched"; heatingKPerS: number };
  imaging: { detector: DetectorKind; exposureMs: number; efficiency: number; scatterRate: number; background: number; readNoise: number; lossPerSecond: number; pushOutFidelity: number };
  analog: { preset: PresetId | "custom"; omegaHz: number; deltaOverOmega: number; durationUs: number; atoms: number; shots: number; custom: Schedule | null };
  /** Atoms picked for the many-body view, by site index. Empty means the first few sites. */
  selection: number[];
  selectedAtom: number | null;
  /** Occupancy shown in the array, by site. Null means the loaded occupancy. */
  occupancy: number[] | null;
  /** Target sites of the last rearrangement plan, by site index. Null means a central block. */
  target: number[] | null;
  /** Rydberg probability of each site, for the heat map and the shells. Null hides them. */
  density: number[] | null;
  /** SLM phase hologram of the current array, row major size by size. */
  hologram: { size: number; phase: number[] } | null;
  /** Probability that each atom is present or bright. Missing entries mean 1. */
  atomP: number[];
  /** The schedule event currently being shown on the machine, if any. */
  active: { kind: string; qubits: number[]; groups?: number[][] } | null;
  circuit: Circuit;
  /** Bumped by "run" so panels can recompute on demand. */
  runToken: number;
};

export type Derived = {
  tweezer: TweezerSummary;
  lattice: Lattice;
  /** Loaded occupancy, or the occupancy the user set. */
  occupancy: Uint8Array;
  rydberg: {
    c6: number;
    omega: number;
    blockadeRadiusM: number;
    lifetime: Lifetime;
    twoPhoton: TwoPhoton;
    legsHz: { lower: number; upper: number };
    pairInteraction: number;
    blockadeRatio: number;
    sigmaDoppler: number;
  };
  mot: MotState;
  /** Temperature after each cooling stage, K. */
  stageTemperatures: Record<"mot" | "cmot" | "pgc" | "gray", number>;
  /** Effective rate of capture relative to a dispenser alone, for the 2D MOT and slower variants. */
  loadingBoost: number;
};

const initialCircuit: Circuit = {
  qubits: 3,
  gates: [
    { kind: "h", q: [0] },
    { kind: "cnot", q: [0, 1] },
    { kind: "cnot", q: [1, 2] },
    { kind: "measure", q: [0] },
    { kind: "measure", q: [1] },
    { kind: "measure", q: [2] },
  ],
};

export const SIM_DEFAULTS: SimState = {
  atom: DEFAULT_ATOM,
  tweezer: { wavelengthNm: TWEEZER.wavelengthNm, waistM: TWEEZER.waistM, depthK: TWEEZER.depthK, temperatureK: TWEEZER.temperatureK, na: TWEEZER.na },
  mot: {
    detuningOverGamma: MOT.detuningOverGamma,
    saturationPerBeam: MOT.saturationPerBeam,
    gradientGaussPerCm: MOT.gradientGaussPerCm,
    beamRadiusM: MOT.beamRadiusM,
    vaporPressureMbar: MOT.vaporPressureMbar,
    backgroundMbar: MOT.backgroundMbar,
  },
  cooling: {
    cmotDetuning: COOLING_STAGES.cmot.detuningOverGamma,
    cmotSaturation: COOLING_STAGES.cmot.saturationPerBeam,
    cmotGradient: COOLING_STAGES.cmot.gradientGaussPerCm,
    cmotMs: COOLING_STAGES.cmot.durationMs,
    pgcDetuning: COOLING_STAGES.pgc.detuningOverGamma,
    pgcSaturation: COOLING_STAGES.pgc.saturationPerBeam,
    pgcMs: COOLING_STAGES.pgc.durationMs,
    grayDetuning: COOLING_STAGES.gray.detuningOverGamma,
    graySaturation: COOLING_STAGES.gray.saturationPerBeam,
    grayMs: COOLING_STAGES.gray.durationMs,
    shown: "mot",
  },
  loadPath: "dispenser",
  cryo: false,
  pressureMbar: VACUUM.pressureMbar,
  array: { kind: ARRAY.geometry, rows: ARRAY.rows, cols: ARRAY.cols, layers: 1, spacingM: ARRAY.spacingM, targetRows: 3, targetCols: 3 },
  loading: { mode: "collisional", meanAtoms: LOADING.meanAtoms, seed: 7 },
  rearrange: { algorithm: "hungarian", cost: "euclid", maxCycles: REARRANGE.maxCycles, trials: 200 },
  rydberg: { n: RYDBERG.n, omegaHz: RYDBERG.rabiHz, intermediateDetuningHz: RYDBERG.intermediateDetuningHz, lowerOverUpper: RYDBERG.lowerRabiHz / RYDBERG.upperRabiHz, protocol: "optimal", pairSpacingM: RYDBERG.gatePairSpacingM, deltaOverOmega: 0 },
  noise: { intensity: NOISE.intensity, laserHz: 2e3, timing: NOISE.timing, erasureFraction: 0.5 },
  qubit: { drive: "microwave", rabiHz: QUBIT.microwaveRabiHz, detuningHz: 0, pulseUs: 25, phase: 0, fieldGauss: QUBIT.fieldGauss, fieldNoiseGauss: QUBIT.fieldNoiseGauss, states: "clock", heatingKPerS: 0.5e-6 },
  imaging: {
    detector: IMAGING.detector,
    exposureMs: IMAGING.exposureS * 1e3,
    efficiency: IMAGING.efficiency,
    scatterRate: IMAGING.scatterRate,
    background: IMAGING.background,
    readNoise: IMAGING.readNoiseElectrons,
    lossPerSecond: IMAGING.lossPerSecond,
    pushOutFidelity: IMAGING.pushOutFidelity,
  },
  analog: { preset: "z2", omegaHz: ANALOG.omegaHz, deltaOverOmega: ANALOG.deltaOverOmega, durationUs: ANALOG.durationUs, atoms: ANALOG.atoms, shots: ANALOG.shots, custom: null },
  selection: [],
  selectedAtom: null,
  occupancy: null,
  target: null,
  density: null,
  hologram: null,
  atomP: [],
  active: null,
  circuit: initialCircuit,
  runToken: 0,
};

// ---------------------------------------------------------------- derivation

const motCache = new Map<string, MotState>();

function motParams(s: SimState): MotParams {
  return { atom: s.atom, ...s.mot, temperatureK: MOT.temperatureK };
}

function deriveMot(s: SimState): MotState {
  const key = JSON.stringify([s.atom, s.mot]);
  let hit = motCache.get(key);
  if (!hit) {
    hit = motState(motParams(s));
    if (motCache.size > 40) motCache.clear();
    motCache.set(key, hit);
  }
  return hit;
}

const stageCache = new Map<string, Derived["stageTemperatures"]>();

function deriveStages(s: SimState): Derived["stageTemperatures"] {
  const key = JSON.stringify([s.atom, s.mot, s.cooling]);
  let hit = stageCache.get(key);
  if (!hit) {
    const tl = coolingTimeline({
      mot: motParams(s),
      cmot: { detuningOverGamma: s.cooling.cmotDetuning, saturationPerBeam: s.cooling.cmotSaturation, gradientGaussPerCm: s.cooling.cmotGradient, durationS: s.cooling.cmotMs * 1e-3 },
      pgc: { detuningOverGamma: s.cooling.pgcDetuning, saturationPerBeam: s.cooling.pgcSaturation, durationS: s.cooling.pgcMs * 1e-3 },
      gray: { detuningOverGamma: s.cooling.grayDetuning, saturationPerBeam: s.cooling.graySaturation, durationS: s.cooling.grayMs * 1e-3 },
      startTemperatureK: COOLING_STAGES.startTemperatureK,
      samplesPerStage: 4,
    });
    const by = Object.fromEntries(tl.stages.map((st) => [st.id, st.temperatureK])) as Derived["stageTemperatures"];
    // After a stage ends, the temperature is the stage's equilibrium reached over its duration.
    const at = (i: number) => tl.temperatureK[(i + 1) * 4]!;
    hit = { mot: at(0), cmot: at(1), pgc: at(2), gray: tl.stages.length > 3 ? at(3) : by.pgc };
    if (stageCache.size > 40) stageCache.clear();
    stageCache.set(key, hit);
  }
  return hit;
}

const latticeCache = new Map<string, Lattice>();

function deriveLattice(s: SimState): Lattice {
  const a = s.array;
  const key = `${a.kind}|${a.rows}|${a.cols}|${a.layers}|${a.spacingM}`;
  let hit = latticeCache.get(key);
  if (!hit) {
    hit = makeLattice({ kind: a.kind, rows: a.rows, cols: a.cols, spacing: a.spacingM, layers: a.layers });
    if (latticeCache.size > 20) latticeCache.clear();
    latticeCache.set(key, hit);
  }
  return hit;
}

const occCache = new Map<string, Uint8Array>();

function deriveOccupancy(s: SimState, lattice: Lattice): Uint8Array {
  if (s.occupancy && s.occupancy.length === lattice.n) return Uint8Array.from(s.occupancy);
  const key = `${lattice.n}|${s.loading.mode}|${s.loading.meanAtoms}|${s.loading.seed}`;
  let hit = occCache.get(key);
  if (!hit) {
    hit = loadSites(lattice.n, s.loading.meanAtoms, s.loading.mode, createRng(s.loading.seed));
    if (occCache.size > 20) occCache.clear();
    occCache.set(key, hit);
  }
  return hit;
}

function deriveRydberg(s: SimState): Derived["rydberg"] {
  const atom = ATOMS[s.atom];
  const omega = TWO_PI * s.rydberg.omegaHz;
  const c6 = c6OverHbar(atom, s.rydberg.n);
  const delta = TWO_PI * s.rydberg.intermediateDetuningHz;
  const legs = legsForEffectiveRabi(omega, delta, s.rydberg.lowerOverUpper);
  const tp = twoPhoton({ omega1: legs.omega1, omega2: legs.omega2, delta, gammaIntermediate: TWO_PI * atom.lines[atom.coolingLine]!.gammaMhz * 1e6 });
  const interaction = vanDerWaals(c6, s.rydberg.pairSpacingM);
  return {
    c6,
    omega,
    blockadeRadiusM: blockadeRadius(c6, omega),
    lifetime: rydbergLifetime(atom, s.rydberg.n, s.cryo ? RYDBERG.cryoTemperatureK : RYDBERG.temperatureK),
    twoPhoton: tp,
    legsHz: { lower: legs.omega1 / TWO_PI, upper: legs.omega2 / TWO_PI },
    pairInteraction: interaction,
    blockadeRatio: interaction / omega,
    sigmaDoppler: dopplerSigma(RYDBERG.keffPerM, s.tweezer.temperatureK, atom.massAmu),
  };
}

function compute(s: SimState): Derived {
  const lattice = deriveLattice(s);
  const tweezer = tweezerSummary({
    atom: s.atom,
    wavelength: s.tweezer.wavelengthNm * 1e-9,
    waist: s.tweezer.waistM,
    depthJ: s.tweezer.depthK * KB,
    temperature: s.tweezer.temperatureK,
  });
  return {
    tweezer,
    lattice,
    occupancy: deriveOccupancy(s, lattice),
    rydberg: deriveRydberg(s),
    mot: deriveMot(s),
    stageTemperatures: deriveStages(s),
    loadingBoost: s.loadPath === "dispenser" ? 1 : s.loadPath === "2dmot" ? 30 : 12,
  };
}

// -------------------------------------------------------------------- store

type Listener = () => void;

let state: SimState = SIM_DEFAULTS;
let derived: Derived = compute(state);
const listeners = new Set<Listener>();

function emit() {
  for (const l of listeners) l();
}

type Nested = "tweezer" | "mot" | "cooling" | "array" | "loading" | "rearrange" | "rydberg" | "noise" | "qubit" | "imaging" | "analog";

type Patch = Partial<Omit<SimState, Nested>> & { [K in Nested]?: Partial<SimState[K]> };

export const sim = {
  get: () => state,
  derived: () => derived,
  set(patch: Patch) {
    const next = {
      ...state,
      ...patch,
      tweezer: { ...state.tweezer, ...patch.tweezer },
      mot: { ...state.mot, ...patch.mot },
      cooling: { ...state.cooling, ...patch.cooling },
      array: { ...state.array, ...patch.array },
      loading: { ...state.loading, ...patch.loading },
      rearrange: { ...state.rearrange, ...patch.rearrange },
      rydberg: { ...state.rydberg, ...patch.rydberg },
      noise: { ...state.noise, ...patch.noise },
      qubit: { ...state.qubit, ...patch.qubit },
      imaging: { ...state.imaging, ...patch.imaging },
      analog: { ...state.analog, ...patch.analog },
    } as SimState;
    // A new array invalidates anything indexed by site.
    const arrayChanged = patch.array !== undefined;
    if (arrayChanged) {
      next.occupancy = patch.occupancy ?? null;
      next.target = patch.target ?? null;
      next.density = patch.density ?? null;
      next.hologram = patch.hologram ?? null;
      next.selectedAtom = patch.selectedAtom ?? null;
      next.selection = patch.selection ?? [];
      const n = deriveLattice(next).n;
      next.array = { ...next.array, targetRows: Math.min(next.array.targetRows, next.array.rows), targetCols: Math.min(next.array.targetCols, next.array.cols) };
      if (n > ARRAY.maxSites) next.array = { ...next.array, rows: Math.floor(Math.sqrt(ARRAY.maxSites)), cols: Math.floor(Math.sqrt(ARRAY.maxSites)) };
    }
    if (next.selectedAtom !== null && next.selectedAtom >= deriveLattice(next).n) next.selectedAtom = null;
    next.circuit = { ...next.circuit, qubits: Math.min(next.circuit.qubits, CIRCUIT.maxQubits) };
    state = next;
    derived = compute(state);
    emit();
  },
  /** Reloads the array with a fresh random draw. */
  reload() {
    sim.set({ loading: { seed: (state.loading.seed * 1664525 + 1013904223) >>> 0 }, occupancy: null, density: null });
  },
  subscribe(listener: Listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  reset() {
    state = SIM_DEFAULTS;
    derived = compute(state);
    emit();
  },
};

/** Subscribes to a slice of the settings. The selector must return a stable value. */
export function useSim<T>(select: (s: SimState) => T): T {
  return useSyncExternalStore(sim.subscribe, () => select(state), () => select(SIM_DEFAULTS));
}

/** Subscribes to the derived numbers. Re-renders only when settings change. */
export function useDerived(): Derived {
  return useSyncExternalStore(sim.subscribe, () => derived, () => derived);
}

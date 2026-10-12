import { useSyncExternalStore } from "react";
import { CHAIN, COOLING, DETECTION, GATE, NOISE, QUBIT, ROD_TRAP, SHUTTLING, SURFACE_TRAP, TRAP, VACUUM, surfaceGeometry } from "@lab-ti/config/defaults";
import { SPECIES, COOLANT_FOR, gateWavevector, type SpeciesId } from "@lab-ti/data/species";
import { paulTrap } from "@lab-ti/physics/mathieu";
import { radialSecular } from "@lab-ti/physics/potentials";
import { wellVoltages } from "@lab-ti/physics/shuttling";
import { axialModes, radialModes, equilibrium1D, equilibrium2D, criticalRadialRatio, lengthScale, lambDicke, type ChainModes } from "@lab-ti/physics/ionChain";
import { AMU, TWO_PI } from "@lab-ti/physics/constants";
import type { Circuit } from "@lab-ti/physics/circuit";
import type { DetectorKind } from "@lab-ti/physics/detection";

/**
 * Every tunable of the simulations, in one external store.
 *
 * The panels write here, the physics reads here, and the 3D layer subscribes
 * to the derived part, so a slider in a panel visibly changes the scene. The
 * cheap derived quantities (trap frequencies, chain positions and modes) are
 * recomputed on every change; heavier computations (gate sweeps, shot
 * sampling, transport) are requested by the panels through the physics worker.
 *
 * Defaults come from `config/defaults.ts`. This file embeds no numbers of its
 * own.
 */

export type SimState = {
  species: SpeciesId;
  chainSize: number;
  /** Add one ion of the coolant species at the end of the chain. */
  coolantIon: boolean;
  axialHz: number;

  rodRfHz: number;
  rodRfVolts: number;
  rodDcBias: number;
  stray: [number, number, number];
  surfaceRfVolts: number;

  cooling: { saturation: number; detuningOverGamma: number; repumpRate: number; sidebandRabiHz: number; eitDetuningHz: number };

  qubit: { rabiHz: number; detuningHz: number; pulseUs: number; phase: number; drive: "microwave" | "raman"; fieldGauss: number; sigmaFieldGauss: number };

  gate: {
    pair: [number, number];
    modeIndex: number;
    timeS: number;
    detuningError: number;
    nbar: number;
    heatingRate: number;
  };

  detection: { detector: DetectorKind; timeS: number; brightRate: number; darkRate: number; darkToBright: number; brightToDark: number };

  noise: { intensity: number; phase: number; fieldGauss: number; beamWaist: number };

  pressureMbar: number;
  transportS: number;
  /** Mode shown animating on the chain, and its direction. */
  mode: { index: number; direction: "axial" | "radial" };
  selectedIon: number | null;
  /** Probability that each ion is in the bright state. Missing entries mean 1. */
  ionP: number[];
  /** The schedule event currently being shown on the machine, if any. */
  active: { kind: string; qubits: number[] } | null;
  circuit: Circuit;
  /** Bumped by "run" so panels can recompute on demand. */
  runToken: number;
};

export type ChainDerived = {
  n: number;
  speciesPerIon: SpeciesId[];
  massesRel: Float64Array;
  massKg: Float64Array;
  /** Reference axial angular frequency, rad/s. */
  omegaZ: number;
  omegaR: number;
  lengthScaleM: number;
  /** Axial positions along the trap axis, m. */
  zM: Float64Array;
  /** Transverse offsets, m: zero for a line, non-zero for a zigzag. */
  xM: Float64Array;
  regime: "linear" | "zigzag";
  criticalRatio: number;
  ratio: number;
  axial: ChainModes;
  radial: ChainModes;
  /** Lamb-Dicke parameter of ion i in axial mode m, for the species' gate wavevector. */
  etaAxial: Float64Array;
  minSpacingM: number;
};

export type TrapDerived = {
  form: "rod" | "surface";
  stable: boolean;
  q: number;
  a: number;
  radialHz: number;
  axialHz: number;
  /** Ion height above the chip for the surface form, m. */
  heightM: number | null;
  /** DC segment voltages (surface form), V. */
  dcVolts: Float64Array | null;
  dcSaturated: boolean;
};

export type Derived = { trap: TrapDerived; chain: ChainDerived };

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
  species: CHAIN.species,
  chainSize: CHAIN.count,
  coolantIon: false,
  axialHz: TRAP.axialHz,
  rodRfHz: ROD_TRAP.rfHz,
  rodRfVolts: ROD_TRAP.rfVolts,
  rodDcBias: ROD_TRAP.dcBiasVolts,
  stray: [0, 0, 0],
  surfaceRfVolts: SURFACE_TRAP.rfVolts,
  cooling: {
    saturation: COOLING.saturation,
    detuningOverGamma: COOLING.detuningOverGamma,
    repumpRate: COOLING.repumpRate,
    sidebandRabiHz: COOLING.sideband.rabiHz,
    eitDetuningHz: COOLING.eit.detuningHz,
  },
  qubit: {
    rabiHz: QUBIT.microwaveRabiHz,
    detuningHz: 0,
    pulseUs: 10,
    phase: 0,
    drive: "microwave",
    fieldGauss: QUBIT.fieldGauss,
    sigmaFieldGauss: NOISE.fieldGauss,
  },
  gate: {
    pair: [CHAIN.gatePair[0], CHAIN.gatePair[1]],
    modeIndex: 0,
    timeS: GATE.timeS,
    detuningError: 0,
    nbar: GATE.nbar,
    heatingRate: GATE.heatingRate,
  },
  detection: {
    detector: DETECTION.detector,
    timeS: DETECTION.timeS,
    brightRate: DETECTION.brightRate,
    darkRate: DETECTION.darkRate,
    darkToBright: DETECTION.darkToBright,
    brightToDark: DETECTION.brightToDark,
  },
  noise: { intensity: NOISE.intensity, phase: NOISE.phase, fieldGauss: NOISE.fieldGauss, beamWaist: NOISE.beamWaist },
  pressureMbar: VACUUM.pressureMbar,
  transportS: SHUTTLING.durationS,
  mode: { index: 0, direction: "axial" },
  selectedIon: null,
  ionP: [],
  active: null,
  circuit: initialCircuit,
  runToken: 0,
};

const geometry = surfaceGeometry();

// ---------------------------------------------------------------- derivation

function deriveTrap(s: SimState, form: "rod" | "surface"): TrapDerived {
  const sp = SPECIES[s.species];
  const mass = sp.massAmu * AMU;
  const omegaAxial = TWO_PI * s.axialHz;
  if (form === "rod") {
    const t = paulTrap({
      mass,
      charge: 1,
      r0: ROD_TRAP.r0,
      omegaRf: TWO_PI * s.rodRfHz,
      Vrf: s.rodRfVolts,
      Udc: s.rodDcBias,
      omegaAxial,
    });
    return {
      form,
      stable: t.stable,
      q: t.q,
      a: t.ax,
      radialHz: Math.min(t.omegaRadialX, t.omegaRadialY) / TWO_PI,
      axialHz: s.axialHz,
      heightM: null,
      dcVolts: null,
      dcSaturated: false,
    };
  }
  const omegaRf = TWO_PI * SURFACE_TRAP.rfHz;
  const r = radialSecular(geometry, s.surfaceRfVolts, omegaRf, mass);
  const kappa = (mass * omegaAxial * omegaAxial) / 1.602176634e-19;
  const well = wellVoltages({ geometry, x: 0, curvature: kappa, limit: SURFACE_TRAP.dacLimitVolts });
  // An effective Mathieu q from the secular approximation omega = Omega q / (2 sqrt 2),
  // so the same stability threshold applies to both trap forms.
  const radial = Math.min(r.omegaY, r.omegaZ);
  const q = (2 * Math.SQRT2 * radial) / omegaRf;
  return {
    form,
    stable: q < 0.908 && radial > 0,
    q,
    a: 0,
    radialHz: Math.min(r.omegaY, r.omegaZ) / TWO_PI,
    axialHz: s.axialHz,
    heightM: r.nullHeight,
    dcVolts: well.volts,
    dcSaturated: well.saturated,
  };
}

const cache2D = new Map<string, { x: Float64Array; z: Float64Array }>();

function deriveChain(s: SimState, trap: TrapDerived): ChainDerived {
  const main = SPECIES[s.species];
  const coolant = s.coolantIon ? (COOLANT_FOR[s.species] ?? "ba138") : null;
  const speciesPerIon: SpeciesId[] = Array.from({ length: s.chainSize }, () => s.species);
  if (coolant) speciesPerIon.push(coolant);
  const n = speciesPerIon.length;
  const refMass = main.massAmu * AMU;
  const massKg = Float64Array.from(speciesPerIon, (id) => SPECIES[id].massAmu * AMU);
  const massesRel = Float64Array.from(massKg, (m) => m / refMass);
  const omegaZ = TWO_PI * s.axialHz;
  const omegaR = TWO_PI * trap.radialHz;
  const ell = lengthScale(refMass, omegaZ);
  const u = equilibrium1D(n);
  const ratio = trap.radialHz / s.axialHz;
  const crit = criticalRadialRatio(n);
  const regime: "linear" | "zigzag" = n >= 2 && ratio < crit ? "zigzag" : "linear";
  const zM = Float64Array.from(u, (v) => v * ell);
  let xM = new Float64Array(n);
  if (regime === "zigzag") {
    const key = `${n}:${ratio.toFixed(3)}`;
    let relaxed = cache2D.get(key);
    if (!relaxed) {
      relaxed = equilibrium2D(n, ratio);
      if (cache2D.size > 60) cache2D.clear();
      cache2D.set(key, relaxed);
    }
    xM = Float64Array.from(relaxed.x, (v) => v * ell);
    for (let i = 0; i < n; i += 1) zM[i] = relaxed.z[i]! * ell;
  }
  const axial = axialModes(u, massesRel);
  const radial = radialModes(u, massesRel, ratio);
  const dk = gateWavevector(main);
  const etaAxial = new Float64Array(n * n);
  for (let i = 0; i < n; i += 1) {
    for (let m = 0; m < n; m += 1) {
      etaAxial[i * n + m] = lambDicke({
        vector: axial.vectors,
        n,
        ion: i,
        mode: m,
        mass: massKg[i]!,
        omega: Math.max(axial.freqs[m]!, 1e-6) * omegaZ,
        deltaK: dk,
      });
    }
  }
  let minSpacing = Infinity;
  for (let i = 1; i < n; i += 1) minSpacing = Math.min(minSpacing, Math.hypot(zM[i]! - zM[i - 1]!, xM[i]! - xM[i - 1]!));
  return {
    n,
    speciesPerIon,
    massesRel,
    massKg,
    omegaZ,
    omegaR,
    lengthScaleM: ell,
    zM,
    xM,
    regime,
    criticalRatio: crit,
    ratio,
    axial,
    radial,
    etaAxial,
    minSpacingM: Number.isFinite(minSpacing) ? minSpacing : 0,
  };
}

// -------------------------------------------------------------------- store

type Listener = () => void;

let state: SimState = SIM_DEFAULTS;
let form: "rod" | "surface" = "surface";
let derived: Derived = compute(state, form);
const listeners = new Set<Listener>();

function compute(s: SimState, f: "rod" | "surface"): Derived {
  const trap = deriveTrap(s, f);
  return { trap, chain: deriveChain(s, trap) };
}

function emit() {
  for (const l of listeners) l();
}

type Patch = Partial<Omit<SimState, "cooling" | "qubit" | "gate" | "detection" | "noise" | "mode">> & {
  cooling?: Partial<SimState["cooling"]>;
  qubit?: Partial<SimState["qubit"]>;
  gate?: Partial<SimState["gate"]>;
  detection?: Partial<SimState["detection"]>;
  noise?: Partial<SimState["noise"]>;
  mode?: Partial<SimState["mode"]>;
};

export const sim = {
  get: () => state,
  derived: () => derived,
  form: () => form,
  set(patch: Patch) {
    const next: SimState = {
      ...state,
      ...patch,
      cooling: { ...state.cooling, ...patch.cooling },
      qubit: { ...state.qubit, ...patch.qubit },
      gate: { ...state.gate, ...patch.gate },
      detection: { ...state.detection, ...patch.detection },
      noise: { ...state.noise, ...patch.noise },
      mode: { ...state.mode, ...patch.mode },
    } as SimState;
    // Keep indices valid when the chain shrinks.
    const n = next.chainSize + (next.coolantIon ? 1 : 0);
    next.gate = { ...next.gate, pair: [Math.min(next.gate.pair[0], n - 1), Math.min(next.gate.pair[1], n - 1)] };
    if (next.gate.pair[0] === next.gate.pair[1] && n > 1) next.gate = { ...next.gate, pair: [0, 1] };
    next.mode = { ...next.mode, index: Math.min(next.mode.index, n - 1) };
    if (next.chainSize + (next.coolantIon ? 1 : 0) > CHAIN.maxCount) next.chainSize = CHAIN.maxCount - (next.coolantIon ? 1 : 0);
    next.gate = { ...next.gate, modeIndex: Math.min(next.gate.modeIndex, n - 1) };
    if (next.selectedIon !== null && next.selectedIon >= n) next.selectedIon = null;
    state = next;
    derived = compute(state, form);
    emit();
  },
  setForm(f: "rod" | "surface") {
    if (f === form) return;
    form = f;
    derived = compute(state, form);
    emit();
  },
  /** Sets the radial frequency by adjusting the RF amplitude of the active trap. */
  setRadialHz(target: number) {
    const current = derived.trap.radialHz;
    if (!(current > 0)) return;
    if (form === "surface") {
      sim.set({ surfaceRfVolts: Math.min(SURFACE_TRAP.rfVoltsRange[1], state.surfaceRfVolts * (target / current)) });
      return;
    }
    // Rod trap: omega ~ (Omega/2) sqrt(a + q^2/2). Solve for q, then V.
    const omegaRf = TWO_PI * state.rodRfHz;
    const t = derived.trap;
    const arg = (2 * TWO_PI * target) / omegaRf;
    const q2 = 2 * (arg * arg - t.a);
    if (q2 <= 0) return;
    const q = Math.sqrt(q2);
    sim.set({ rodRfVolts: Math.min(ROD_TRAP.rfVoltsRange[1], state.rodRfVolts * (q / Math.max(t.q, 1e-9))) });
  },
  subscribe(listener: Listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  reset() {
    state = SIM_DEFAULTS;
    derived = compute(state, form);
    emit();
  },
};

/** Subscribes to a slice of the settings. The selector must return a stable value. */
export function useSim<T>(select: (s: SimState) => T): T {
  return useSyncExternalStore(sim.subscribe, () => select(state), () => select(SIM_DEFAULTS));
}

/** Subscribes to the derived trap and chain. Re-renders only when settings change. */
export function useDerived(): Derived {
  return useSyncExternalStore(sim.subscribe, () => derived, () => derived);
}

import { stabilityBoundary, integrateIon, type IonTrajectoryInput } from "./mathieu";
import { dopplerCoolingTrajectory, type CoolingRunInput } from "./doppler";
import { sidebandCooling, eitCooling, type SidebandInput, type EitInput } from "./cooling";
import { msFidelity, msEvolve, tuneGateTime, type MsMode, type GateModeInput } from "./msGate";
import { runCircuit, compile, type Circuit, type ErrorModel, type CompileOptions } from "./circuit";
import { gateBudget, type BudgetInput } from "./budget";
import { transport, separate } from "./shuttling";
import type { SurfaceGeometry } from "./potentials";

/**
 * The calls the app makes to the physics layer, by name. The worker and the
 * main-thread fallback both dispatch through this table, so there is one
 * definition of what can be asked of the physics and the arguments are
 * structured-cloneable plain data.
 */
export const OPS = {
  stabilityDiagram(args: { qMax: number; points: number }) {
    const q = new Float64Array(args.points + 1);
    const lower = new Float64Array(args.points + 1);
    const upper = new Float64Array(args.points + 1);
    for (let i = 0; i <= args.points; i += 1) {
      q[i] = (i / args.points) * args.qMax;
      const e = stabilityBoundary(q[i]!);
      lower[i] = e.lower;
      upper[i] = e.upper;
    }
    return { q, lower, upper };
  },

  ionTrajectory(args: IonTrajectoryInput) {
    return integrateIon(args);
  },

  dopplerRun(args: CoolingRunInput) {
    return dopplerCoolingTrajectory(args);
  },

  sidebandRun(args: SidebandInput) {
    return sidebandCooling(args);
  },

  eitRun(args: EitInput) {
    return eitCooling(args);
  },

  /**
   * Gate fidelity along one swept parameter. Each point rebuilds the mode
   * list from `base` with the swept value substituted.
   */
  msSweep(args: {
    base: { modes: MsMode[]; tau: number };
    sweep: "detuningError" | "nbar" | "heatingRate" | "coupling";
    values: number[];
    trials?: number;
  }) {
    const out = new Float64Array(args.values.length);
    args.values.forEach((v, i) => {
      const modes = args.base.modes.map((m, k) => {
        if (k !== 0) return m;
        switch (args.sweep) {
          case "detuningError":
            return { ...m, detuning: m.detuning + v };
          case "nbar":
            return { ...m, nbar: v };
          case "heatingRate":
            return { ...m, heatingRate: v };
          case "coupling":
            return { ...m, g1: m.g1 * v, g2: m.g2 * v };
        }
      });
      out[i] = msFidelity({ modes, tau: args.base.tau, trials: args.trials ?? 120, seed: 11 }).fidelity;
    });
    return out;
  },

  /** Best gate time within a span of the nominal one. */
  tuneGate(args: GateModeInput & { span: number; points: number }) {
    return tuneGateTime(args);
  },

  msTimeline(args: { modes: MsMode[]; tau: number; samples: number }) {
    const t = new Float64Array(args.samples + 1);
    const dd = new Float64Array(args.samples + 1);
    const uu = new Float64Array(args.samples + 1);
    const mixed = new Float64Array(args.samples + 1);
    const phase = new Float64Array(args.samples + 1);
    const fidelity = new Float64Array(args.samples + 1);
    for (let i = 0; i <= args.samples; i += 1) {
      const time = (i / args.samples) * args.tau;
      const e = msEvolve({ modes: args.modes, tau: args.tau, t: time });
      t[i] = time;
      dd[i] = e.populations.dd;
      uu[i] = e.populations.uu;
      mixed[i] = e.populations.mixed;
      phase[i] = e.entanglingPhase;
      fidelity[i] = e.fidelity;
    }
    return { t, dd, uu, mixed, phase, fidelity };
  },

  circuit(args: { circuit: Circuit; shots: number; seed: number; errors: ErrorModel; compileOptions?: CompileOptions }) {
    const run = runCircuit(args.circuit, args);
    return { ...run, compiled: compile(args.circuit, args.compileOptions) };
  },

  budget(args: BudgetInput) {
    return gateBudget(args);
  },

  transport(args: {
    geometry: SurfaceGeometry;
    mass: number;
    from: number;
    to: number;
    omega: number;
    limit: number;
    steps: number;
    duration: number;
  }) {
    return transport(args);
  },

  /** Excitation versus transport time, for the chart. */
  transportSweep(args: {
    geometry: SurfaceGeometry;
    mass: number;
    from: number;
    to: number;
    omega: number;
    limit: number;
    durations: number[];
  }) {
    const quanta = new Float64Array(args.durations.length);
    args.durations.forEach((duration, i) => {
      quanta[i] = transport({ ...args, steps: 60, duration }).excessQuanta;
    });
    return quanta;
  },

  separate(args: { mass: number; omega: number; duration: number; steps: number }) {
    return separate(args);
  },
};

export type Ops = typeof OPS;
export type OpName = keyof Ops;

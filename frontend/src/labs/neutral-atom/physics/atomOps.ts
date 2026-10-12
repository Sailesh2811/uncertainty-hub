/**
 * The neutral atom calls the app makes to the physics layer, by name. The
 * worker and the main-thread fallback both dispatch through this table, so
 * there is one definition of what can be asked of the physics. Arguments and
 * results are structured-cloneable plain data (typed arrays, no functions, no
 * Maps).
 */
import { ATOMS, type AtomId, MOT, SUBDOPPLER } from "../config/defaults";
import { KB, TWO_PI } from "./constants";
import { createRng } from "./rng";
import { makeLattice, type LatticeSpec } from "./lattice";
import { potentialAt, tweezerSummary, integrateAtom, trapFrequencies, powerForDepth, scatteringRate, differentialEta, dephasingT2Star } from "./tweezer";
import { motState, coolingTimeline, motForce, coolingLine, zeemanPerMetre, loadingCurve, subDopplerTemperature, dopplerTemperature, type MotParams } from "./mot";
import { loadingStatistics, type LoadingMode } from "./loading";
import {
  rearrange,
  rearrangementStatistics,
  benchmarkAlgorithms,
  planRearrangement,
  bestRectangleTarget,
  centralTarget,
  type Algorithm,
  type CostKind,
} from "./rearrange";
import { rydbergLifetime, c6OverHbar, blockadeRadius, orbitRadius, groundOrbitRadius, upperLegWavelengthNm, twoPhoton, legsForEffectiveRabi, alternativeLadderNm } from "./rydberg";
import { buildSystem, evolve, groundState, rydbergDensity, meanExcitations, probabilities, spectrumSweep, MAX_DENSE, type Mode } from "./manybody";
import { runAnalog, unitDiskEdges, sublattice, type Schedule } from "./analog";
import { gateTrajectory, makePulse, fidelityVsBlockade, IDEAL_ENV, blockadeStarGate, optimalPulseParams, erasureConversion } from "./cz";
import { errorBudget, type BudgetInput } from "./errorBudget";
import { coherence, type QubitStates } from "./coherence";
import { imagingPerformance, imagingHistograms, exposureSweep, stateSelectiveReadout, type ImagingInput } from "./imaging";
import { compileZoned, runZoned, defaultZoneParams, connectivityComparison, entanglingZone, type ZoneParams, type ZonedErrors } from "./schedule";
import type { Circuit } from "./circuit";
import { arrayLimits, rearrangementScaling, totalPower } from "./scaling";
import { gerchbergSaxton, rectangularSpots, type Spot } from "./gs";
import { vacuumLifetime } from "./vacuum";
import { rabiTrace, ramseyContrast, echoContrast } from "./qubit";

export type OpContext = { progress: (fraction: number) => void };
const NOOP: OpContext = { progress: () => undefined };

/** Evenly spaced values from a to b inclusive. */
const linspace = (a: number, b: number, n: number) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));
const logspace = (a: number, b: number, n: number) => Array.from({ length: n }, (_, i) => a * Math.pow(b / a, i / (n - 1)));

export const ATOM_OPS = {
  /** All the numbers of the tweezer panel for one set of parameters. */
  tweezerSummary(args: { atom: AtomId; wavelengthNm: number; waistM: number; depthK: number; temperatureK: number }) {
    return tweezerSummary({ atom: args.atom, wavelength: args.wavelengthNm * 1e-9, waist: args.waistM, depthJ: args.depthK * KB, temperature: args.temperatureK });
  },

  /** Potential U / kB (K) on an (r, z) grid and the two axis cuts with their harmonic approximations. */
  tweezerPotential(args: { atom: AtomId; wavelengthNm: number; waistM: number; depthK: number; rMax: number; zMax: number; nr: number; nz: number }) {
    const lam = args.wavelengthNm * 1e-9;
    const depth = args.depthK * KB;
    const grid = new Float64Array(args.nr * args.nz);
    for (let j = 0; j < args.nz; j += 1) {
      const z = ((j / (args.nz - 1)) * 2 - 1) * args.zMax;
      for (let i = 0; i < args.nr; i += 1) {
        const r = (i / (args.nr - 1)) * args.rMax;
        grid[j * args.nr + i] = potentialAt(depth, args.waistM, lam, r, z) / KB;
      }
    }
    const f = trapFrequencies(depth, args.waistM, lam, ATOMS[args.atom].massAmu);
    const m = ATOMS[args.atom].massAmu * 1.66053906660e-27;
    const radius = linspace(-args.rMax, args.rMax, 161);
    const axis = linspace(-args.zMax, args.zMax, 161);
    return {
      grid,
      nr: args.nr,
      nz: args.nz,
      radius: Float64Array.from(radius),
      radial: Float64Array.from(radius, (r) => potentialAt(depth, args.waistM, lam, Math.abs(r), 0) / KB),
      radialHarmonic: Float64Array.from(radius, (r) => (-depth + 0.5 * m * f.omegaR * f.omegaR * r * r) / KB),
      axis: Float64Array.from(axis),
      axial: Float64Array.from(axis, (z) => potentialAt(depth, args.waistM, lam, 0, z) / KB),
      axialHarmonic: Float64Array.from(axis, (z) => (-depth + 0.5 * m * f.omegaZ * f.omegaZ * z * z) / KB),
    };
  },

  /** One thermal atom in the full Gaussian potential. Samples are thinned to at most 800 points. */
  tweezerMotion(args: { atom: AtomId; wavelengthNm: number; waistM: number; depthK: number; temperatureK: number; periods: number; seed: number }) {
    const lam = args.wavelengthNm * 1e-9;
    const depth = args.depthK * KB;
    const f = trapFrequencies(depth, args.waistM, lam, ATOMS[args.atom].massAmu);
    const duration = (args.periods * TWO_PI) / f.omegaR;
    const steps = Math.min(40000, Math.max(2000, args.periods * 200));
    const traj = integrateAtom({ depth, waist: args.waistM, wavelength: lam, massAmu: ATOMS[args.atom].massAmu, temperature: args.temperatureK, duration, steps, rng: createRng(args.seed) });
    const stride = Math.max(1, Math.floor(steps / 800));
    const pick = (a: Float64Array) => Float64Array.from({ length: Math.floor(a.length / stride) }, (_, i) => a[i * stride]!);
    const energy = pick(traj.energy);
    let drift = 0;
    for (const e of traj.energy) drift = Math.max(drift, Math.abs(e - traj.energy[0]!));
    return { t: pick(traj.t), x: pick(traj.x), y: pick(traj.y), z: pick(traj.z), energyK: Float64Array.from(energy, (e) => e / KB), energyDrift: drift / Math.max(traj.energy[0]!, 1e-40), omegaR: f.omegaR, omegaZ: f.omegaZ };
  },

  /** Trap depth, power, scattering and dephasing across tweezer wavelengths at fixed depth. */
  tweezerScan(args: { atom: AtomId; waistM: number; depthK: number; temperatureK: number; wavelengthsNm: number[] }) {
    const depth = args.depthK * KB;
    const power: number[] = [];
    const scatter: number[] = [];
    const t2: number[] = [];
    const eta: number[] = [];
    for (const nm of args.wavelengthsNm) {
      const lam = nm * 1e-9;
      const p = powerForDepth(args.atom, lam, args.waistM, depth);
      power.push(Number.isFinite(p) ? p * 1e3 : NaN);
      scatter.push(Number.isFinite(p) ? scatteringRate(args.atom, lam, args.waistM, p) : NaN);
      t2.push(dephasingT2Star(args.atom, lam, args.temperatureK));
      eta.push(differentialEta(args.atom, lam));
    }
    return { wavelengthsNm: args.wavelengthsNm, powerMw: power, scatter, t2Star: t2, eta };
  },

  /** MOT state, force curve against velocity, and the loading curve. */
  mot(args: { atom: AtomId; detuningOverGamma: number; saturationPerBeam: number; gradientGaussPerCm: number; beamRadiusM: number; vaporPressureMbar: number; backgroundMbar: number; temperatureK: number }) {
    const p: MotParams = { ...args };
    const state = motState(p);
    const line = coolingLine(args.atom);
    const fp = {
      gamma: line.gamma,
      delta: args.detuningOverGamma * line.gamma,
      k: line.k,
      s: args.saturationPerBeam,
      sTotal: 6 * args.saturationPerBeam,
      zeemanPerM: zeemanPerMetre(args.gradientGaussPerCm),
    };
    const v = linspace(-30, 30, 241);
    const forceV = Float64Array.from(v, (vv) => motForce(fp, 0, vv) / line.mass);
    const x = linspace(-args.beamRadiusM, args.beamRadiusM, 241);
    const forceX = Float64Array.from(x, (xx) => motForce(fp, xx, 0) / line.mass);
    const tauMax = Math.max(5 * state.lifetime, 1);
    const t = linspace(0, tauMax, 120);
    const n = Float64Array.from(t, (tt) => loadingCurve(state.loadingRate, state.lifetime, tt));
    return { state, velocity: Float64Array.from(v), forceVelocity: forceV, position: Float64Array.from(x), forcePosition: forceX, t: Float64Array.from(t), atoms: n, dopplerLimitK: dopplerTemperature(args.atom) };
  },

  /** Temperature against time through MOT, compressed MOT and sub-Doppler cooling. */
  coolingTimeline(args: {
    mot: MotParams;
    cmot: { detuningOverGamma: number; saturationPerBeam: number; gradientGaussPerCm: number; durationS: number };
    pgc: { detuningOverGamma: number; saturationPerBeam: number; durationS: number };
    gray?: { detuningOverGamma: number; saturationPerBeam: number; durationS: number };
    startTemperatureK: number;
  }) {
    const tl = coolingTimeline({ ...args, samplesPerStage: 40 });
    return { t: tl.t, temperatureK: tl.temperatureK, boundaries: tl.boundaries, stages: tl.stages };
  },

  /** Sub-Doppler temperature maps (detuning by intensity). */
  subDopplerMap(args: { atom: AtomId; stage: "pgc" | "gray"; detunings: number[]; saturations: number[] }) {
    const out = new Float64Array(args.detunings.length * args.saturations.length);
    args.saturations.forEach((s, j) => args.detunings.forEach((d, i) => (out[j * args.detunings.length + i] = subDopplerTemperature({ atom: args.atom, stage: args.stage, detuningOverGamma: d, saturationPerBeam: s }))));
    return { values: out, nx: args.detunings.length, ny: args.saturations.length };
  },

  loadingStats(args: { sites: number; meanAtoms: number; mode: LoadingMode; trials: number; target: number; seed: number }) {
    return loadingStatistics({ ...args, rng: createRng(args.seed) });
  },

  /** One run of loading plus rearrangement with the data the 3D scene animates. */
  rearrangeRun(args: { lattice: LatticeSpec; targetRows: number; targetCols: number; algorithm: Algorithm; cost: CostKind; meanAtoms: number; mode: LoadingMode; seed: number; maxCycles: number }) {
    const lattice = makeLattice(args.lattice);
    const rng = createRng(args.seed);
    const occ = new Uint8Array(lattice.n);
    // load first so the planner sees the real atoms
    const loaded = rearrangementOccupancy(lattice.n, args.meanAtoms, args.mode, rng);
    occ.set(loaded);
    const target = args.lattice.kind === "square" ? bestRectangleTarget(args.lattice.rows, args.lattice.cols, args.targetRows, args.targetCols, occ) : centralTarget(lattice, args.targetRows * args.targetCols);
    const plan = planRearrangement({ lattice, occupancy: occ, target, algorithm: args.algorithm, cost: args.cost });
    const result = rearrange({ lattice, occupancy: occ, target, algorithm: args.algorithm, cost: args.cost, maxCycles: args.maxCycles, rng });
    return {
      occupancy: occ,
      final: result.occupancy,
      target: Int32Array.from(target),
      moves: plan.moves.map((m) => [m.from, m.to] as [number, number]),
      batches: plan.batches,
      planTimeS: plan.timeS,
      feasible: plan.feasible,
      defectFree: result.defectFree,
      fillTarget: result.fillTarget,
      cycles: result.cycles,
      timeS: result.timeS,
      lost: result.lost,
      atoms: loaded.reduce((s, v) => s + v, 0),
      x: lattice.x,
      y: lattice.y,
      z: lattice.z,
    };
  },

  rearrangeStats(args: { lattice: LatticeSpec; targetRows: number; targetCols: number; algorithm: Algorithm; cost: CostKind; meanAtoms: number; mode: LoadingMode; trials: number; seed: number; maxCycles: number }, ctx: OpContext = NOOP) {
    const lattice = makeLattice(args.lattice);
    const target = args.lattice.kind === "square" ? bestRectangleTarget(args.lattice.rows, args.lattice.cols, args.targetRows, args.targetCols, new Uint8Array(lattice.n)) : centralTarget(lattice, args.targetRows * args.targetCols);
    return rearrangementStatistics({ lattice, target, algorithm: args.algorithm, meanAtoms: args.meanAtoms, mode: args.mode, trials: args.trials, maxCycles: args.maxCycles, cost: args.cost, rng: createRng(args.seed), progress: ctx.progress });
  },

  rearrangeBenchmark(args: { lattice: LatticeSpec; targetRows: number; targetCols: number; cost: CostKind; meanAtoms: number; mode: LoadingMode; trials: number; seed: number }) {
    const lattice = makeLattice(args.lattice);
    const target = args.lattice.kind === "square" ? bestRectangleTarget(args.lattice.rows, args.lattice.cols, args.targetRows, args.targetCols, new Uint8Array(lattice.n)) : centralTarget(lattice, args.targetRows * args.targetCols);
    return benchmarkAlgorithms({ lattice, target, meanAtoms: args.meanAtoms, mode: args.mode, trials: args.trials, seed: args.seed, createRng, cost: args.cost });
  },

  rearrangeScaling(args: { sides: number[]; algorithm: Algorithm; meanAtoms: number; mode: LoadingMode; trials: number; seed: number; spacing: number }) {
    return rearrangementScaling(args);
  },

  /** C6, blockade radius and lifetime against n, plus the two-photon drive. */
  rydberg(args: { atom: AtomId; n: number; omegaHz: number; intermediateDetuningHz: number; lowerOverUpper: number; cryo: boolean }) {
    const omega = TWO_PI * args.omegaHz;
    const ns = linspace(Math.max(20, args.n - 40), args.n + 40, 81).map(Math.round);
    const uniqueN = [...new Set(ns)];
    const c6 = uniqueN.map((n) => c6OverHbar(args.atom, n));
    const rb = c6.map((c) => blockadeRadius(c, omega));
    const warm = uniqueN.map((n) => rydbergLifetime(args.atom, n, 300).total);
    const cold = uniqueN.map((n) => rydbergLifetime(args.atom, n, 4).total);
    const legs = legsForEffectiveRabi(omega, TWO_PI * args.intermediateDetuningHz, args.lowerOverUpper);
    const tp = twoPhoton({ omega1: legs.omega1, omega2: legs.omega2, delta: TWO_PI * args.intermediateDetuningHz, gammaIntermediate: TWO_PI * ATOMS[args.atom].lines[0]!.gammaMhz * 1e6 });
    const here = c6OverHbar(args.atom, args.n);
    const life = rydbergLifetime(args.atom, args.n, args.cryo ? 4 : 300);
    return {
      n: Float64Array.from(uniqueN),
      c6: Float64Array.from(c6),
      blockadeRadius: Float64Array.from(rb),
      lifetimeWarm: Float64Array.from(warm),
      lifetimeCold: Float64Array.from(cold),
      c6Here: here,
      blockadeRadiusHere: blockadeRadius(here, omega),
      lifetime: life,
      orbitRadius: orbitRadius(args.atom, args.n),
      groundRadius: groundOrbitRadius(args.atom),
      upperLegNm: upperLegWavelengthNm(args.atom, args.n),
      alternative: args.atom === "rb87" ? alternativeLadderNm(args.n) : null,
      legs: { lowerHz: legs.omega1 / TWO_PI, upperHz: legs.omega2 / TWO_PI },
      twoPhoton: tp,
    };
  },

  /** Rydberg density, ground population and excitation number under a constant drive. */
  manyBodyRun(args: { lattice: LatticeSpec; atoms?: number[]; c6: number; mode: Mode; blockadeRadius: number; omega: number; delta: number; duration: number; samples: number }, ctx: OpContext = NOOP) {
    const lattice = makeLattice(args.lattice);
    const sys = buildSystem({ lattice, c6: args.c6, mode: args.mode, blockadeRadius: args.blockadeRadius, ...(args.atoms ? { atoms: args.atoms } : {}) });
    const psi = groundState(sys);
    const t = new Float64Array(args.samples + 1);
    const ground = new Float64Array(args.samples + 1);
    const mean = new Float64Array(args.samples + 1);
    const density = new Float64Array((args.samples + 1) * sys.n);
    let k = 0;
    const { steps, capped } = evolve(sys, psi, () => ({ omega: args.omega, delta: args.delta, phase: 0 }), {
      duration: args.duration,
      omegaMax: args.omega,
      deltaMax: Math.abs(args.delta),
      samples: args.samples,
      onProgress: ctx.progress,
      onSample: (s) => {
        if (k > args.samples) return;
        t[k] = s.t;
        ground[k] = probabilities(s.psi)[0]!;
        mean[k] = meanExcitations(sys, s.psi);
        density.set(rydbergDensity(sys, s.psi), k * sys.n);
        k += 1;
      },
    });
    return { t, ground, meanExcitations: mean, density, atoms: sys.n, dim: sys.dim, steps, capped };
  },

  /** Analog sweep: evolution, order parameter, measured bitstrings and independent set analysis. */
  analog(args: { lattice: LatticeSpec; atoms?: number[]; c6: number; mode: Mode; blockadeRadius: number; schedule: Schedule; samples: number; shots: number; seed: number; localDetuning?: number[] }, ctx: OpContext = NOOP) {
    const lattice = makeLattice(args.lattice);
    const sys = buildSystem({
      lattice,
      c6: args.c6,
      mode: args.mode,
      blockadeRadius: args.blockadeRadius,
      ...(args.atoms ? { atoms: args.atoms } : {}),
      ...(args.localDetuning ? { localDetuning: Float64Array.from(args.localDetuning) } : {}),
    });
    const atoms = args.atoms ?? Array.from({ length: lattice.n }, (_, i) => i);
    const edges = unitDiskEdges(lattice, args.blockadeRadius, atoms);
    const sub = atoms.length === lattice.n ? sublattice(lattice, args.lattice.spacing * 1.2) : Int8Array.from(atoms, (_, i) => (i % 2 === 0 ? 1 : -1));
    const res = runAnalog({ sys, schedule: args.schedule, samples: args.samples, shots: args.shots, rng: createRng(args.seed), edges, sign: sub, onProgress: ctx.progress });
    return { ...res, outcomes: res.outcomes.slice(0, 40), dim: sys.dim };
  },

  /** Lowest levels and gap against detuning for a small system. */
  spectrum(args: { lattice: LatticeSpec; atoms?: number[]; c6: number; mode: Mode; blockadeRadius: number; omega: number; detuningOverOmega: number[]; levels: number }) {
    const lattice = makeLattice(args.lattice);
    const sys = buildSystem({ lattice, c6: args.c6, mode: args.mode, blockadeRadius: args.blockadeRadius, ...(args.atoms ? { atoms: args.atoms } : {}) });
    if (sys.dim > MAX_DENSE) throw new Error(`spectrum needs at most ${MAX_DENSE} states, this system has ${sys.dim}`);
    const s = spectrumSweep(sys, args.omega, args.detuningOverOmega, args.levels);
    return { delta: Float64Array.from(s.delta), energies: s.energies, gap: s.gap, dim: sys.dim };
  },

  /** Populations, Bloch vector and conditional phase for a CZ pulse. */
  gateTrajectory(args: { protocol: "jaksch" | "optimal"; omegaHz: number; blockadeRatio: number; gammaPerS: number }) {
    const omega = TWO_PI * args.omegaHz;
    const pulse = makePulse(args.protocol, omega);
    const tr = gateTrajectory(pulse, { ...IDEAL_ENV, V: Number.isFinite(args.blockadeRatio) ? args.blockadeRatio * omega : Infinity, gamma: args.gammaPerS });
    const phase = pulse.at;
    const phases = Float64Array.from(tr.t, (tt) => phase(tt).phaseA);
    const omegaA = Float64Array.from(tr.t, (tt) => phase(tt).omegaA);
    const omegaB = Float64Array.from(tr.t, (tt) => phase(tt).omegaB);
    return { ...tr, duration: pulse.duration, laserPhase: phases, omegaA, omegaB };
  },

  /** Fidelity of both protocols against V / Omega. */
  gateScan(args: { omegaHz: number; ratios: number[]; gammaPerS: number }) {
    const omega = TWO_PI * args.omegaHz;
    return {
      ratios: args.ratios,
      optimal: fidelityVsBlockade("optimal", omega, args.ratios, args.gammaPerS),
      jaksch: fidelityVsBlockade("jaksch", omega, args.ratios, args.gammaPerS),
      optimalParams: optimalPulseParams(),
    };
  },

  /** Phase imprinted by the star-geometry multi-qubit gate. */
  starGate(args: { controls: number; omegaHz: number; blockadeRadiusM: number; finite: boolean; c6?: number }) {
    return blockadeStarGate({ controls: args.controls, omega: TWO_PI * args.omegaHz, blockadeRadius: args.blockadeRadiusM, finiteBlockade: args.finite, ...(args.c6 !== undefined ? { c6: args.c6 } : {}) });
  },

  /** The full budget: per-gate terms, circuit terms, fidelity and times. */
  gateBudget(args: BudgetInput & { erasureFraction?: number }) {
    const b = errorBudget(args);
    const er = args.erasureFraction !== undefined ? erasureConversion(1 - b.czFidelity, args.erasureFraction) : null;
    return { ...b, erasure: er };
  },

  /** Rabi, Ramsey and echo curves and the characteristic times. */
  qubitCoherence(args: { atom: AtomId; wavelengthNm: number; depthK: number; temperatureK: number; fieldGauss: number; fieldNoiseGauss: number; states: QubitStates; heatingKPerS: number; lifetimeS: number; points: number }) {
    const c = coherence({ atom: args.atom, wavelength: args.wavelengthNm * 1e-9, depthJ: args.depthK * KB, temperature: args.temperatureK, fieldGauss: args.fieldGauss, fieldNoiseGauss: args.fieldNoiseGauss, states: args.states, heatingKPerS: args.heatingKPerS, lifetimeS: args.lifetimeS });
    const top = Math.min(10 * Math.max(c.t2Star, 1e-4), Number.isFinite(c.t2Echo) ? 3 * c.t2Echo : 10 * c.t2Star);
    const tr = logspace(1e-5, Math.max(top, 1e-3), args.points);
    const te = logspace(1e-4, Math.max(Number.isFinite(c.t2Echo) ? 3 * c.t2Echo : 1, 1e-2), args.points);
    return {
      t: Float64Array.from(tr),
      ramsey: Float64Array.from(tr, c.ramsey),
      tEcho: Float64Array.from(te),
      echo: Float64Array.from(te, c.echo),
      eta: c.eta,
      t2LightShift: c.t2LightShift,
      t2Magnetic: c.t2Magnetic,
      t2Star: c.t2Star,
      t2Echo: c.t2Echo,
      sigmaMagnetic: c.sigmaMagnetic,
    };
  },

  /** Rabi oscillation, Ramsey fringe and echo of a driven qubit with quasi-static detuning noise. */
  qubitDrive(args: { omegaHz: number; deltaHz: number; durationS: number; points: number; sigmaHz: number }) {
    const omega = TWO_PI * args.omegaHz;
    const delta = TWO_PI * args.deltaHz;
    const trace = rabiTrace({ omega, delta, phase: 0 }, args.durationS, args.points);
    const tau = linspace(0, args.durationS, args.points + 1);
    const sigma = TWO_PI * args.sigmaHz;
    return {
      rabi: trace,
      tau: Float64Array.from(tau),
      ramsey: Float64Array.from(tau, (tt) => ramseyContrast({ tau: tt, sigma, gammaPhi: 0 })),
      echo: Float64Array.from(tau, (tt) => echoContrast({ tau: tt, sigma, gammaPhi: 0 })),
    };
  },

  /** Photon count histograms, performance and the exposure trade-off. */
  imaging(args: ImagingInput & { pushOutFidelity: number; priorLoss: number; exposures: number[] }) {
    const perf = imagingPerformance(args);
    const hist = imagingHistograms(args);
    const sweep = exposureSweep(args, args.exposures);
    const state = stateSelectiveReadout({ imaging: perf, pushOutFidelity: args.pushOutFidelity, priorLoss: args.priorLoss });
    return { perf, counts: Int32Array.from(hist.counts), present: hist.present, absent: hist.absent, threshold: hist.threshold, sweep, state };
  },

  /** Compile a circuit for the zoned machine, sample it, and budget it. */
  circuitRun(args: { circuit: Circuit; zone?: Partial<ZoneParams>; errors: ZonedErrors; shots: number; seed: number; blockadeRadiusM: number; pairSpacingM: number; lifetimeS: number }) {
    const ez = entanglingZone({ blockadeRadius: args.blockadeRadiusM, pairSpacing: args.pairSpacingM });
    const params = { ...defaultZoneParams(args.lifetimeS, ez.slots), ...args.zone };
    const schedule = compileZoned(args.circuit, params);
    const run = runZoned({ circuit: args.circuit, schedule, shots: args.shots, seed: args.seed, errors: args.errors });
    const connectivity = connectivityComparison(args.circuit, schedule.totalTimeS);
    return { schedule: { ...schedule, survivalPerAtom: schedule.survivalPerAtom }, run, connectivity, zone: ez, params };
  },

  /** Array limits from laser power, field of view and the SLM or AOD. */
  scalingLimits(args: { atom: AtomId; wavelengthNm: number; waistM: number; depthK: number; laserPower: number; efficiency: number; fieldDiameter: number; spacing: number; slmPixels: number; aodSpotsPerAxis: number; mode: "slm" | "aod"; sites: number[] }) {
    const lim = arrayLimits({ atom: args.atom, wavelength: args.wavelengthNm * 1e-9, waist: args.waistM, depthK: args.depthK, laserPower: args.laserPower, efficiency: args.efficiency, fieldDiameter: args.fieldDiameter, spacing: args.spacing, slmPixels: args.slmPixels, aodSpotsPerAxis: args.aodSpotsPerAxis, mode: args.mode });
    const power = args.sites.map((n) => totalPower({ atom: args.atom, wavelength: args.wavelengthNm * 1e-9, waist: args.waistM, depthK: args.depthK, sites: n, efficiency: args.efficiency }));
    return { ...lim, sites: args.sites, power: Float64Array.from(power) };
  },

  /** Gerchberg-Saxton hologram for a rectangular array of spots. */
  hologram(args: { size: number; rows: number; cols: number; pitch: number; iterations: number; weighted: boolean; seed: number }) {
    const spots: Spot[] = rectangularSpots(args.rows, args.cols, args.pitch);
    return gerchbergSaxton({ size: args.size, spots, iterations: args.iterations, weighted: args.weighted, rng: createRng(args.seed) });
  },

  /** Atom lifetime against pressure for chosen trap depths. */
  vacuumSweep(args: { pressuresMbar: number[]; depthsK: number[]; gasTemperatureK: number }) {
    return {
      pressures: args.pressuresMbar,
      lifetimes: args.depthsK.map((d) => Float64Array.from(args.pressuresMbar, (p) => vacuumLifetime(p, d, args.gasTemperatureK))),
    };
  },

  /** Defaults for the MOT panel, so the UI can read them without importing config. */
  atomInfo(args: { atom: AtomId }) {
    const a = ATOMS[args.atom];
    return { ...a, dopplerTemperatureK: dopplerTemperature(args.atom), defaultMot: MOT, defaultSub: SUBDOPPLER };
  },
};

function rearrangementOccupancy(n: number, meanAtoms: number, mode: LoadingMode, rng: ReturnType<typeof createRng>): Uint8Array {
  const out = new Uint8Array(n);
  for (let i = 0; i < n; i += 1) out[i] = mode === "collisional" ? rng.poisson(meanAtoms) % 2 : rng.next() < 0.85 * (1 - Math.exp(-meanAtoms)) ? 1 : 0;
  return out;
}

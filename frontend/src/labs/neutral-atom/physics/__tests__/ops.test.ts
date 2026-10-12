import { test } from "vitest";
import assert from "node:assert/strict";
import { ATOM_OPS } from "../atomOps";
import { physics, physicsJob, Superseded } from "../client";
import { defaultBudgetInput } from "../errorBudget";
import { preset } from "../analog";
import { TWO_PI } from "../constants";
import { IMAGING, MOT, REARRANGE, RYDBERG, SUBDOPPLER, TWEEZER } from "../../config/defaults";

const square = { kind: "square" as const, rows: 6, cols: 6, spacing: 5e-6 };

/** Every result must survive structured cloning, which is what the worker does. */
const clones = <T>(v: T): T => structuredClone(v);

test("tweezer ops return clonable, self-consistent data", () => {
  const args = { atom: "rb87" as const, wavelengthNm: 850, waistM: 0.9e-6, depthK: 1e-3, temperatureK: 10e-6 };
  const s = clones(ATOM_OPS.tweezerSummary(args));
  assert.ok(Math.abs(s.depthK - 1e-3) < 1e-12);
  const p = clones(ATOM_OPS.tweezerPotential({ ...args, rMax: 2e-6, zMax: 8e-6, nr: 20, nz: 31 }));
  assert.equal(p.grid.length, 620);
  assert.ok(Math.abs(Math.min(...p.grid) + 1e-3) < 1e-9);
  const m = clones(ATOM_OPS.tweezerMotion({ ...args, periods: 20, seed: 1 }));
  assert.ok(m.energyDrift < 1e-3);
  assert.ok(m.t.length <= 801);
  const scan = clones(ATOM_OPS.tweezerScan({ ...args, wavelengthsNm: [800, 850, 1064] }));
  assert.ok(scan.powerMw[2]! > scan.powerMw[0]!);
});

test("MOT and cooling ops", () => {
  const motArgs = { atom: "rb87" as const, detuningOverGamma: MOT.detuningOverGamma, saturationPerBeam: MOT.saturationPerBeam, gradientGaussPerCm: MOT.gradientGaussPerCm, beamRadiusM: MOT.beamRadiusM, vaporPressureMbar: MOT.vaporPressureMbar, backgroundMbar: MOT.backgroundMbar, temperatureK: MOT.temperatureK };
  const m = clones(ATOM_OPS.mot(motArgs));
  assert.ok(m.state.atoms > 1e6);
  assert.ok(Math.abs(m.atoms[m.atoms.length - 1]! / m.state.atoms - 1) < 0.02);
  const tl = clones(
    ATOM_OPS.coolingTimeline({
      mot: motArgs,
      cmot: { ...MOT.compressed, saturationPerBeam: 0.5 },
      pgc: { detuningOverGamma: SUBDOPPLER.pgc.detuningOverGamma, saturationPerBeam: SUBDOPPLER.pgc.saturationPerBeam, durationS: 5e-3 },
      startTemperatureK: 300,
    }),
  );
  assert.ok(tl.temperatureK[tl.temperatureK.length - 1]! < 50e-6);
  const map = clones(ATOM_OPS.subDopplerMap({ atom: "rb87", stage: "pgc", detunings: [-4, -8, -12], saturations: [0.5, 1, 2] }));
  assert.equal(map.values.length, 9);
});

test("loading and rearrangement ops", () => {
  const stats = clones(ATOM_OPS.loadingStats({ sites: 100, meanAtoms: 1.5, mode: "collisional", trials: 50, target: 30, seed: 1 }));
  assert.ok(stats.fill > 0.4 && stats.fill < 0.5);
  const run = clones(ATOM_OPS.rearrangeRun({ lattice: square, targetRows: 4, targetCols: 4, algorithm: "hungarian", cost: "euclid", meanAtoms: 3, mode: "enhanced", seed: 2, maxCycles: 3 }));
  assert.equal(run.occupancy.length, 36);
  assert.ok(run.moves.length >= 0);
  const st = clones(ATOM_OPS.rearrangeStats({ lattice: square, targetRows: 4, targetCols: 4, algorithm: "greedy", cost: "euclid", meanAtoms: 3, mode: "enhanced", trials: 20, seed: 3, maxCycles: 3 }));
  assert.ok(st.pDefectFree > 0.3);
  const bench = clones(ATOM_OPS.rearrangeBenchmark({ lattice: square, targetRows: 4, targetCols: 4, cost: "euclid", meanAtoms: 3, mode: "enhanced", trials: 10, seed: 3 }));
  assert.equal(bench.length, 3);
  const scale = clones(ATOM_OPS.rearrangeScaling({ sides: [3, 5], algorithm: "greedy", meanAtoms: 3, mode: "enhanced", trials: 4, seed: 1, spacing: 5e-6 }));
  assert.equal(scale.length, 2);
});

test("Rydberg ops", () => {
  const r = clones(ATOM_OPS.rydberg({ atom: "rb87", n: 70, omegaHz: RYDBERG.rabiHz, intermediateDetuningHz: RYDBERG.intermediateDetuningHz, lowerOverUpper: 2, cryo: false }));
  assert.ok(r.blockadeRadiusHere > 7e-6 && r.blockadeRadiusHere < 9e-6);
  assert.ok(r.upperLegNm > 478 && r.upperLegNm < 482);
  assert.ok(r.alternative !== null);
  assert.ok(Math.abs(r.twoPhoton.omegaEff / TWO_PI / RYDBERG.rabiHz - 1) < 1e-9);
});

test("many-body ops: constant drive and analog sweep", () => {
  const omega = TWO_PI * 2e6;
  const run = clones(ATOM_OPS.manyBodyRun({ lattice: { kind: "line", rows: 1, cols: 6, spacing: 3e-6 }, c6: 0, mode: "blockade", blockadeRadius: 20e-6, omega, delta: 0, duration: Math.PI / (omega * Math.sqrt(6)), samples: 10 }));
  assert.ok(run.ground[run.ground.length - 1]! < 1e-5);
  assert.equal(run.density.length, 11 * 6);
  const analog = clones(
    ATOM_OPS.analog({ lattice: { kind: "line", rows: 1, cols: 9, spacing: 5e-6 }, c6: 0, mode: "blockade", blockadeRadius: 6e-6, schedule: preset("z2", omega, 2 * omega, 4e-6), samples: 20, shots: 300, seed: 1 }),
  );
  assert.ok(analog.z2[analog.z2.length - 1]! > 0.7);
  assert.equal(analog.mis?.size, 5);
  const spec = clones(ATOM_OPS.spectrum({ lattice: { kind: "line", rows: 1, cols: 5, spacing: 5e-6 }, c6: 0, mode: "blockade", blockadeRadius: 6e-6, omega, detuningOverOmega: [-2, 0, 2], levels: 3 }));
  assert.equal(spec.energies.length, 3);
  assert.throws(() => ATOM_OPS.spectrum({ lattice: { kind: "line", rows: 1, cols: 16, spacing: 5e-6 }, c6: 0, mode: "blockade", blockadeRadius: 6e-6, omega, detuningOverOmega: [0], levels: 3 }));
});

test("gate ops", () => {
  const tr = clones(ATOM_OPS.gateTrajectory({ protocol: "optimal", omegaHz: 4e6, blockadeRatio: Infinity, gammaPerS: 0 }));
  assert.ok(tr.fidelity > 0.9999);
  assert.equal(tr.laserPhase.length, tr.t.length);
  const scan = clones(ATOM_OPS.gateScan({ omegaHz: 4e6, ratios: [5, 20, 100], gammaPerS: 0 }));
  assert.ok(scan.optimal[2]! > scan.optimal[0]!);
  const star = clones(ATOM_OPS.starGate({ controls: 2, omegaHz: 4e6, blockadeRadiusM: 8e-6, finite: false }));
  assert.ok(Math.abs(Math.abs(star.multiBodyPhase) - Math.PI) < 1e-3);
  const budget = clones(ATOM_OPS.gateBudget({ ...defaultBudgetInput(), erasureFraction: 0.98 }));
  assert.ok(budget.erasure && budget.erasure.residual < budget.erasure.error);
});

test("qubit, imaging and circuit ops", () => {
  const c = clones(ATOM_OPS.qubitCoherence({ atom: "rb87", wavelengthNm: 850, depthK: 1e-3, temperatureK: 10e-6, fieldGauss: 3, fieldNoiseGauss: 1e-3, states: "clock", heatingKPerS: 0.5e-6, lifetimeS: 50, points: 40 }));
  assert.equal(c.ramsey.length, 40);
  assert.ok(c.ramsey[0]! > 0.99);
  const q = clones(ATOM_OPS.qubitDrive({ omegaHz: 50e3, deltaHz: 0, durationS: 40e-6, points: 50, sigmaHz: 100 }));
  assert.equal(q.rabi.up.length, 51);
  const img = clones(
    ATOM_OPS.imaging({ detector: IMAGING.detector, scatterRate: IMAGING.scatterRate, efficiency: IMAGING.efficiency, exposureS: IMAGING.exposureS, background: IMAGING.background, readNoise: IMAGING.readNoiseElectrons, lossPerSecond: IMAGING.lossPerSecond, pushOutFidelity: IMAGING.pushOutFidelity, priorLoss: 0.01, exposures: [5e-3, 20e-3] }),
  );
  assert.ok(img.perf.fidelity > 0.99);
  const run = clones(
    ATOM_OPS.circuitRun({
      circuit: { qubits: 3, gates: [{ kind: "h", q: [0] }, { kind: "cnot", q: [0, 1] }, { kind: "cnot", q: [1, 2] }] },
      errors: { oneQubit: 0.001, cz: 0.02, ccz: 0.04, falseNegative: 0.001, falsePositive: 0.001 },
      shots: 400,
      seed: 1,
      blockadeRadiusM: 7.7e-6,
      pairSpacingM: 3e-6,
      lifetimeS: 50,
    }),
  );
  assert.equal(run.schedule.twoQubitGates, 2);
  const ghz = Object.keys(run.run.counts);
  assert.ok(ghz.includes("000") && ghz.includes("111"));
});

test("scaling, hologram and vacuum ops", () => {
  const lim = clones(ATOM_OPS.scalingLimits({ atom: "rb87", wavelengthNm: 850, waistM: 0.9e-6, depthK: 1e-3, laserPower: 20, efficiency: 0.3, fieldDiameter: 0.5e-3, spacing: 5e-6, slmPixels: 1024, aodSpotsPerAxis: 64, mode: "aod", sites: [100, 1000] }));
  assert.ok(lim.power[1]! > lim.power[0]!);
  const h = clones(ATOM_OPS.hologram({ size: 64, rows: 3, cols: 3, pitch: 8, iterations: 20, weighted: true, seed: 1 }));
  assert.ok(h.uniformity > 0.8);
  const v = clones(ATOM_OPS.vacuumSweep({ pressuresMbar: [1e-12, 1e-11, 1e-10], depthsK: [1e-3, 5e-4], gasTemperatureK: 300 }));
  assert.ok(v.lifetimes[0]![0]! > v.lifetimes[0]![2]!);
  const info = clones(ATOM_OPS.atomInfo({ atom: "rb87" }));
  assert.ok(Math.abs(info.dopplerTemperatureK - 145.6e-6) < 1e-6);
  void REARRANGE;
  void TWEEZER;
});

test("the client falls back to the main thread in Node, supports progress, and supersedes queued duplicates", async () => {
  const r = await physics("tweezerSummary", { atom: "rb87", wavelengthNm: 850, waistM: 0.9e-6, depthK: 1e-3, temperatureK: 10e-6 });
  assert.ok(r.frequencyRHz > 90e3);
  const seen: number[] = [];
  const omega = TWO_PI * 2e6;
  const res = await physics(
    "manyBodyRun",
    { lattice: { kind: "line", rows: 1, cols: 8, spacing: 5e-6 }, c6: 0, mode: "blockade", blockadeRadius: 6e-6, omega, delta: omega, duration: 3e-6, samples: 5 },
    { onProgress: (f) => seen.push(f) },
  );
  assert.ok(res.density.length === 6 * 8);
  assert.ok(seen.length > 0 && seen.every((f) => f >= 0 && f <= 1));
  // Two queued requests for the same op: the first is superseded while the blocker runs.
  const blocker = physicsJob("rearrangeScaling", { sides: [6, 8], algorithm: "greedy", meanAtoms: 3, mode: "enhanced", trials: 8, seed: 1, spacing: 5e-6 });
  const a = physicsJob("tweezerSummary", { atom: "rb87", wavelengthNm: 850, waistM: 0.9e-6, depthK: 1e-3, temperatureK: 10e-6 });
  const b = physicsJob("tweezerSummary", { atom: "rb87", wavelengthNm: 850, waistM: 0.9e-6, depthK: 2e-3, temperatureK: 10e-6 });
  await assert.rejects(a.promise, Superseded);
  const rb = await b.promise;
  assert.ok(Math.abs(rb.depthK - 2e-3) < 1e-12);
  await blocker.promise;
});

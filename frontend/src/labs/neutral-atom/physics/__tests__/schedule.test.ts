import { test } from "vitest";
import assert from "node:assert/strict";
import type { Circuit } from "../circuit";
import { simulate, probabilities } from "../circuit";
import { compileZoned, lowerNeutral, defaultZoneParams, entanglingZone, runZoned, connectivityComparison } from "../schedule";
import { errorBudget, defaultBudgetInput, crosstalkIntensity, circuitSizes } from "../errorBudget";
import { totalPower, sitesForPower, sitesInField, arrayLimits, slmMaxSpots, aodMaxSpots, rearrangementScaling, powerPerTweezer } from "../scaling";
import { blockadeRadius, c6OverHbar } from "../rydberg";
import { TWO_PI, KB } from "../constants";
import { SCALING, TWEEZER } from "../../config/defaults";

const near = (a: number, b: number, tol: number) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b} (tol ${tol})`);
const params = defaultZoneParams(50, 30);

const bell: Circuit = { qubits: 2, gates: [{ kind: "h", q: [0] }, { kind: "cnot", q: [0, 1] }, { kind: "measure", q: [0] }, { kind: "measure", q: [1] }] };

test("simulator: CZ and CCZ flip the sign of the all-ones amplitudes only", () => {
  const prep: Circuit = { qubits: 3, gates: [{ kind: "h", q: [0] }, { kind: "h", q: [1] }, { kind: "h", q: [2] }, { kind: "ccz", q: [0, 1, 2] }] };
  const s = simulate(prep);
  near(s.re[7]!, -1 / Math.sqrt(8), 1e-12);
  near(s.re[3]!, 1 / Math.sqrt(8), 1e-12);
  const cz = simulate({ qubits: 2, gates: [{ kind: "h", q: [0] }, { kind: "h", q: [1] }, { kind: "cz", q: [0, 1] }] });
  near(cz.re[3]!, -0.5, 1e-12);
});

test("CNOT lowered to H CZ H gives the Bell state", () => {
  const native = bell.gates.flatMap(lowerNeutral).filter((o) => o.kind !== "measure");
  const gates = native.map((o) => (o.kind === "cz" ? { kind: "cz" as const, q: o.q } : o.kind === "ccz" ? { kind: "ccz" as const, q: o.q } : { kind: o.kind, q: o.q, theta: o.theta }));
  const p = probabilities(simulate({ qubits: 2, gates }));
  near(p[0]!, 0.5, 1e-9);
  near(p[3]!, 0.5, 1e-9);
  near(p[1]! + p[2]!, 0, 1e-9);
});

test("a Bell circuit compiles to init, local rotations, one CZ round with moves, and readout", () => {
  const s = compileZoned(bell, params);
  const kinds = s.events.map((e) => e.kind);
  assert.equal(kinds[0], "init");
  assert.ok(kinds.includes("move-in") && kinds.includes("cz") && kinds.includes("move-out"));
  assert.equal(s.twoQubitGates, 1);
  assert.equal(s.parallelism.length, 1);
  assert.ok(s.midCircuitMeasurements === 0);
  const mi = kinds.indexOf("move-in");
  const cz = kinds.indexOf("cz");
  assert.ok(mi < cz && cz < kinds.indexOf("move-out"));
  // event times are contiguous and total adds up
  let t = 0;
  for (const e of s.events) {
    near(e.start, t, 1e-12);
    t += e.duration;
  }
  near(s.totalTimeS, t, 1e-12);
  near(s.totalTimeS, s.gatingTimeS + s.movingTimeS + s.measuringTimeS + s.initTimeS, 1e-12);
  assert.ok(s.movingTimeS > s.gatingTimeS, "moving dominates the Bell circuit");
  assert.ok(s.survival > 0.95 && s.survival < 1);
});

test("a rotation on every qubit is one global pulse; on a subset it is local", () => {
  const all: Circuit = { qubits: 3, gates: [0, 1, 2].map((q) => ({ kind: "rx" as const, q: [q] as [number], theta: Math.PI / 2 })) };
  const g = compileZoned(all, params);
  assert.equal(g.globalPulses, 1);
  assert.equal(g.localPulses, 0);
  const some: Circuit = { qubits: 3, gates: [{ kind: "rx", q: [0], theta: Math.PI / 2 }, { kind: "rx", q: [1], theta: Math.PI / 2 }] };
  const l = compileZoned(some, params);
  assert.equal(l.globalPulses, 0);
  assert.equal(l.localPulses, 1);
  // virtual Z costs nothing
  const z = compileZoned({ qubits: 1, gates: [{ kind: "rz", q: [0], theta: 1 }] }, params);
  assert.equal(z.singleQubitPulses, 0);
});

test("independent CZ gates run in parallel in one round; more clusters than slots need extra rounds", () => {
  const pairs: Circuit = { qubits: 8, gates: [{ kind: "cz", q: [0, 1] }, { kind: "cz", q: [2, 3] }, { kind: "cz", q: [4, 5] }, { kind: "cz", q: [6, 7] }] };
  const wide = compileZoned(pairs, defaultZoneParams(50, 30));
  assert.deepEqual(wide.parallelism, [4]);
  const narrow = compileZoned(pairs, defaultZoneParams(50, 2));
  assert.deepEqual(narrow.parallelism, [2, 2]);
  assert.ok(narrow.totalTimeS > wide.totalTimeS);
  // dependent gates need separate layers
  const chain: Circuit = { qubits: 3, gates: [{ kind: "cz", q: [0, 1] }, { kind: "cz", q: [1, 2] }] };
  assert.deepEqual(compileZoned(chain, params).parallelism, [1, 1]);
});

test("a CCZ cluster takes two slots and a longer pulse", () => {
  const c: Circuit = { qubits: 3, gates: [{ kind: "ccz", q: [0, 1, 2] }] };
  const s = compileZoned(c, params);
  assert.equal(s.threeQubitGates, 1);
  const ev = s.events.find((e) => e.kind === "ccz")!;
  near(ev.duration, params.cczS, 1e-15);
  assert.ok(params.cczS > params.czS);
});

test("mid-circuit measurement is counted when the qubit is used again", () => {
  const c: Circuit = { qubits: 2, gates: [{ kind: "h", q: [0] }, { kind: "measure", q: [0] }, { kind: "x", q: [0] }, { kind: "cz", q: [0, 1] }] };
  assert.equal(compileZoned(c, params).midCircuitMeasurements, 1);
});

test("entangling zone: the pair pitch keeps neighbouring pairs outside the blockade radius", () => {
  const rb = blockadeRadius(c6OverHbar("rb87", 70), TWO_PI * 4e6);
  const z = entanglingZone({ blockadeRadius: rb, pairSpacing: 3e-6 });
  assert.ok(z.separated);
  assert.ok(z.slotPitch - 3e-6 > rb);
  assert.ok(z.slots > 10 && z.slots < 100, `${z.slots}`);
  assert.ok(z.blockadeRatio > 100);
});

test("sampling: ideal Bell outcomes with no errors, loss shows up, readout flips are applied", () => {
  const s = compileZoned(bell, params);
  const clean = runZoned({ circuit: bell, schedule: { ...s, survivalPerAtom: Float64Array.from([1, 1]) }, shots: 2000, errors: { oneQubit: 0, cz: 0, ccz: 0, falseNegative: 0, falsePositive: 0 } });
  for (const k of Object.keys(clean.counts)) assert.ok(k === "00" || k === "11", k);
  near(clean.lostShots, 0, 0);
  const lossy = runZoned({ circuit: bell, schedule: { ...s, survivalPerAtom: Float64Array.from([0.9, 0.9]) }, shots: 4000, seed: 3, errors: { oneQubit: 0, cz: 0, ccz: 0, falseNegative: 0, falsePositive: 0 } });
  near(lossy.lostShots, 1 - 0.81, 0.03);
  const h = Object.values(lossy.heralded).reduce((a, b) => a + b, 0);
  near(h / 4000, 0.81, 0.03);
  const faulty = runZoned({ circuit: bell, schedule: { ...s, survivalPerAtom: Float64Array.from([1, 1]) }, shots: 4000, seed: 5, errors: { oneQubit: 0, cz: 0.3, ccz: 0, falseNegative: 0, falsePositive: 0 } });
  assert.ok(faulty.faultyShots > 0.2);
  assert.ok((faulty.counts["01"] ?? 0) + (faulty.counts["10"] ?? 0) > 0);
});

test("connectivity: neutral atoms and ions pay no routing, a fixed line pays swaps", () => {
  const far: Circuit = { qubits: 6, gates: [{ kind: "cnot", q: [0, 5] }, { kind: "cnot", q: [1, 4] }] };
  const rows = connectivityComparison(far, 1e-3);
  assert.equal(rows[0]!.extraSwaps, 0);
  assert.equal(rows[1]!.extraSwaps, 0);
  assert.ok(rows[2]!.extraSwaps > 3);
  assert.ok(rows[2]!.totalTwoQubitGates > rows[2]!.twoQubitGates);
  // typical times: superconducting is fastest per gate, ions slowest
  assert.ok(rows[2]!.timeS < rows[1]!.timeS);
});

test("error budget: finite, ordered sensibly, and the circuit fidelity is below the gate fidelity to the n-th power", () => {
  const input = defaultBudgetInput();
  const b = errorBudget(input);
  assert.equal(b.gateTerms.length, 7);
  for (const t of [...b.gateTerms, ...b.circuitTerms]) assert.ok(Number.isFinite(t.infidelity) && t.infidelity >= 0, t.id);
  assert.ok(b.czFidelity > 0.9 && b.czFidelity < 1);
  assert.ok(b.circuitFidelity > 0.7 && b.circuitFidelity < b.czFidelity);
  assert.ok(b.blockadeRatio > 100);
  assert.ok(b.gateTimeS > 0.2e-6 && b.gateTimeS < 0.6e-6);
  assert.ok(b.rydbergLifetimeS > 80e-6 && b.rydbergLifetimeS < 200e-6);
  // intermediate scattering dominates at 1 GHz detuning
  const top = [...b.gateTerms].sort((a, c) => c.infidelity - a.infidelity)[0]!;
  assert.equal(top.id, "scattering");
});

test("raising the intermediate detuning cuts scattering, and the 4 K cell lengthens the Rydberg lifetime", () => {
  const base = defaultBudgetInput();
  const far = errorBudget({ ...base, intermediateDetuning: base.intermediateDetuning * 8 });
  const nearB = errorBudget(base);
  const sc = (b: typeof far) => b.gateTerms.find((t) => t.id === "scattering")!.infidelity;
  near(sc(nearB) / sc(far), 8, 0.01);
  const cold = errorBudget({ ...base, cryo: true });
  assert.ok(cold.rydbergLifetimeS > 1.8 * nearB.rydbergLifetimeS);
  assert.ok(cold.gateTerms.find((t) => t.id === "decay")!.infidelity < nearB.gateTerms.find((t) => t.id === "decay")!.infidelity);
});

test("crosstalk falls off as a Gaussian in distance", () => {
  near(crosstalkIntensity(1.2e-6, 0), 1, 1e-15);
  assert.ok(crosstalkIntensity(1.2e-6, 5e-6) < 1e-6);
  assert.ok(crosstalkIntensity(1.2e-6, 2e-6) > 0.001);
});

test("circuit sizes feed the budget", () => {
  const s = compileZoned(bell, params);
  const sz = circuitSizes(s, 2, 2);
  assert.equal(sz.twoQubit, 1);
  assert.equal(sz.moves, s.moves);
});

test("scaling: power per tweezer for 1 mK at 850 nm is a few milliwatts and grows linearly with sites", () => {
  const p = powerPerTweezer("rb87", 850e-9, TWEEZER.waistM, 1e-3);
  assert.ok(p > 1e-3 && p < 20e-3, `${p}`);
  const P = totalPower({ atom: "rb87", wavelength: 850e-9, waist: TWEEZER.waistM, depthK: 1e-3, sites: 1000, efficiency: 0.3 });
  near(P / (1000 * p), 1 / 0.3, 1e-9);
  assert.equal(sitesForPower({ atom: "rb87", wavelength: 850e-9, waist: TWEEZER.waistM, depthK: 1e-3, power: P, efficiency: 0.3 }), 1000);
});

test("array limits: field of view, SLM and AOD counts and the limiting factor", () => {
  assert.equal(slmMaxSpots(1024), 16384);
  assert.equal(aodMaxSpots(64), 4096);
  assert.ok(sitesInField(SCALING.fieldOfViewM, 5e-6) > 5000);
  const lim = arrayLimits({
    atom: "rb87",
    wavelength: 850e-9,
    waist: TWEEZER.waistM,
    depthK: 1e-3,
    laserPower: 20,
    efficiency: 0.3,
    fieldDiameter: SCALING.fieldOfViewM,
    spacing: 5e-6,
    slmPixels: SCALING.slmPixels,
    aodSpotsPerAxis: SCALING.aodSpotsPerAxis,
    mode: "aod",
  });
  assert.equal(lim.aod, Math.min(lim.byPower, lim.byField, lim.byAod));
  assert.ok(["power", "aod", "field"].includes(lim.limiting));
  const tight = arrayLimits({ atom: "rb87", wavelength: 850e-9, waist: TWEEZER.waistM, depthK: 1e-3, laserPower: 0.5, efficiency: 0.3, fieldDiameter: SCALING.fieldOfViewM, spacing: 5e-6, slmPixels: 1024, aodSpotsPerAxis: 64, mode: "slm" });
  assert.equal(tight.limiting, "power");
});

test("rearrangement scaling: time and moves grow with size, success probability falls", () => {
  const pts = rearrangementScaling({ sides: [4, 8, 14], algorithm: "greedy", meanAtoms: 3, mode: "enhanced", trials: 8, seed: 1, spacing: 5e-6 });
  assert.ok(pts[2]!.timeS > pts[0]!.timeS);
  assert.ok(pts[2]!.moves > pts[0]!.moves);
  assert.ok(pts[2]!.pDefectFree <= pts[0]!.pDefectFree + 1e-9);
  assert.equal(pts[1]!.targetSites, 64);
  void KB;
});

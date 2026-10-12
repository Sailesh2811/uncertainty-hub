import { test } from "vitest";
import assert from "node:assert/strict";
import {
  jaksch,
  gateAmplitudes,
  gateFidelity,
  conditionalPhase,
  IDEAL_ENV,
  optimalPulse,
  optimalPulseParams,
  gateTime,
  normalQuadrature,
  averagedFidelity,
  errorBreakdown,
  fidelityVsBlockade,
  gateTrajectory,
  erasureConversion,
  blockadeStarGate,
  makePulse,
} from "../cz";
import { TWO_PI } from "../constants";

const OMEGA = TWO_PI * 4e6;
const near = (a: number, b: number, tol: number) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b} (tol ${tol})`);
const wrapPi = (x: number) => {
  let w = ((x % TWO_PI) + TWO_PI) % TWO_PI;
  if (w > Math.PI) w -= TWO_PI;
  return w;
};

test("Jaksch pi - 2pi - pi in perfect blockade gives a conditional phase of pi and unit fidelity", () => {
  const a = gateAmplitudes(jaksch(OMEGA), IDEAL_ENV);
  near(conditionalPhase(a), Math.PI, 1e-6);
  near(gateFidelity(a), 1, 1e-8);
  near(a.a01[0], -1, 1e-6);
  near(a.a11[0], -1, 1e-6);
});

test("Jaksch gate time is 4 pi / Omega", () => {
  near(gateTime("jaksch", OMEGA), (4 * Math.PI) / OMEGA, 1e-15);
});

test("the single-pulse time-optimal gate reaches a conditional phase of pi and fidelity above 0.9999 in the ideal limit", () => {
  const opt = optimalPulseParams();
  assert.ok(opt.fidelity > 0.9999, `${opt.fidelity}`);
  const a = gateAmplitudes(optimalPulse(OMEGA), IDEAL_ENV);
  near(Math.abs(wrapPi(conditionalPhase(a) - Math.PI)), 0, 2e-3);
  assert.ok(gateFidelity(a) > 0.9999, `${gateFidelity(a)}`);
  // time-optimal means shorter than the three-pulse sequence: 7.6 / Omega versus 4 pi / Omega = 12.6 / Omega
  assert.ok(gateTime("optimal", OMEGA) < 0.65 * gateTime("jaksch", OMEGA));
  near(opt.params.omegaT, 7.6, 0.3);
});

test("the pulse scales with Omega: the same dimensionless pulse works at another Rabi frequency", () => {
  const a = gateAmplitudes(optimalPulse(TWO_PI * 1.5e6), IDEAL_ENV);
  assert.ok(gateFidelity(a) > 0.9999);
});

test("fidelity improves monotonically with V / Omega and the error scales as (Omega / V)^2", () => {
  const ratios = [2, 5, 10, 20, 50, 100];
  const f = fidelityVsBlockade("optimal", OMEGA, ratios);
  for (let i = 1; i < f.length; i += 1) assert.ok(f[i]! >= f[i - 1]! - 1e-9);
  const e20 = 1 - f[3]!;
  const e100 = 1 - f[5]!;
  assert.ok(e20 / e100 > 10 && e20 / e100 < 40, `${e20 / e100}`);
  const fj = fidelityVsBlockade("jaksch", OMEGA, [10, 100]);
  assert.ok(fj[1]! > fj[0]!);
});

test("Rydberg decay lowers the fidelity by about T / (2 tau) and stays small for tens of microsecond lifetimes", () => {
  const pulse = makePulse("optimal", OMEGA);
  const f = gateFidelity(gateAmplitudes(pulse, { ...IDEAL_ENV, gamma: 1 / 100e-6 }));
  const loss = 1 - f;
  assert.ok(loss > 0.0005 && loss < 0.01, `${loss}`);
  assert.ok(1 - gateFidelity(gateAmplitudes(pulse, { ...IDEAL_ENV, gamma: 1 / 10e-6 })) > 5 * loss);
});

test("Doppler dephasing lowers the fidelity roughly quadratically in sigma", () => {
  const pulse = makePulse("optimal", OMEGA);
  const noise = (s: number) => ({ sigmaDoppler: s, sigmaLaser: 0, sigmaAmp: 0, timing: 0 });
  const e1 = 1 - averagedFidelity(pulse, IDEAL_ENV, noise(TWO_PI * 25e3));
  const e2 = 1 - averagedFidelity(pulse, IDEAL_ENV, noise(TWO_PI * 50e3));
  assert.ok(e1 > 1e-5 && e1 < 0.02, `${e1}`);
  assert.ok(e2 / e1 > 3 && e2 / e1 < 5, `${e2 / e1}`);
});

test("intensity and timing errors cost fidelity and zero noise returns the ideal value", () => {
  const pulse = makePulse("optimal", OMEGA);
  const ideal = averagedFidelity(pulse, IDEAL_ENV, { sigmaDoppler: 0, sigmaLaser: 0, sigmaAmp: 0, timing: 0 });
  near(ideal, gateFidelity(gateAmplitudes(pulse, IDEAL_ENV)), 1e-12);
  const amp = averagedFidelity(pulse, IDEAL_ENV, { sigmaDoppler: 0, sigmaLaser: 0, sigmaAmp: 0.02, timing: 0 });
  assert.ok(amp < ideal && 1 - amp < 0.05);
  const timing = averagedFidelity(pulse, IDEAL_ENV, { sigmaDoppler: 0, sigmaLaser: 0, sigmaAmp: 0, timing: 0.02 });
  assert.ok(timing < ideal);
});

test("normal quadrature integrates moments of a standard normal exactly", () => {
  const { z, w } = normalQuadrature(5);
  near(w.reduce((s, v) => s + v, 0), 1, 1e-12);
  near(w.reduce((s, v, i) => s + v * z[i]!, 0), 0, 1e-12);
  near(w.reduce((s, v, i) => s + v * z[i]! ** 2, 0), 1, 1e-12);
  near(w.reduce((s, v, i) => s + v * z[i]! ** 4, 0), 3, 1e-10);
});

test("error breakdown lists every mechanism, is non-negative, and the total is below the ideal fidelity", () => {
  const b = errorBreakdown({
    protocol: "optimal",
    omega: OMEGA,
    V: TWO_PI * 100e6,
    gamma: 1 / 130e-6,
    noise: { sigmaDoppler: TWO_PI * 25e3, sigmaLaser: TWO_PI * 10e3, sigmaAmp: 0.005, timing: 0.002 },
    scatterRate: 5e4,
  });
  assert.equal(b.terms.length, 7);
  for (const t of b.terms) assert.ok(t.infidelity >= 0, t.id);
  assert.ok(b.totalFidelity < b.idealFidelity);
  assert.ok(b.totalFidelity > 0.8);
  assert.ok(b.gateTimeS > 0.2e-6 && b.gateTimeS < 0.5e-6, `${b.gateTimeS}`);
});

test("trajectory: the conditional phase builds up to pi over the optimal pulse and populations are normalised", () => {
  const traj = gateTrajectory(makePulse("optimal", OMEGA), IDEAL_ENV);
  const n = traj.t.length - 1;
  near(Math.abs(wrapPi(traj.conditionalPhase[n]! - Math.PI)), 0, 2e-3);
  near(traj.single.p1[n]! + traj.single.pr[n]!, 1, 1e-6);
  near(traj.pair.p11[n]! + traj.pair.pW[n]! + traj.pair.prr[n]!, 1, 1e-6);
  const maxPW = Math.max(...traj.pair.pW);
  assert.ok(maxPW > 0.5);
  assert.equal(Math.max(...traj.pair.prr), 0);
  assert.ok(traj.single.bloch.length === traj.t.length);
  for (const v of traj.single.bloch) near(Math.hypot(v[0], v[1], v[2]), 1, 1e-6);
});

test("with finite blockade |rr> gets populated at a small level", () => {
  const traj = gateTrajectory(makePulse("optimal", OMEGA), { ...IDEAL_ENV, V: 5 * OMEGA });
  assert.ok(Math.max(...traj.pair.prr) > 1e-3);
});

test("erasure conversion splits the error", () => {
  const e = erasureConversion(0.005, 0.98);
  near(e.erasure + e.residual, 0.005, 1e-15);
  near(e.residual, 0.0001, 1e-12);
});

test("C2Z star gate: perfect blockade imprints a pi three-body phase and plus pair phases between target and controls", () => {
  const g = blockadeStarGate({ controls: 2, omega: OMEGA, blockadeRadius: 8e-6, finiteBlockade: false });
  assert.equal(g.atoms, 3);
  near(g.returnProbability, 1, 1e-6);
  near(Math.abs(g.multiBodyPhase), Math.PI, 1e-4);
  // controls do not blockade each other, so their pair phase vanishes; target-control pair phases are pi
  near(Math.abs(g.cluster[0b011]!) % TWO_PI, 0, 1e-4);
  near(Math.abs(wrapPi(g.cluster[0b101]!)), Math.PI, 1e-4);
});

test("C3Z star gate also gives a pi multi-body phase", () => {
  const g = blockadeStarGate({ controls: 3, omega: OMEGA, blockadeRadius: 8e-6, finiteBlockade: false });
  assert.equal(g.atoms, 4);
  near(Math.abs(g.multiBodyPhase), Math.PI, 1e-4);
  near(g.returnProbability, 1, 1e-6);
});

test("finite blockade lets some amplitude leak out of the computational space", () => {
  const g = blockadeStarGate({ controls: 2, omega: OMEGA, blockadeRadius: 8e-6, finiteBlockade: true, c6: OMEGA * Math.pow(8e-6, 6) * 0.05 });
  assert.ok(g.returnProbability < 0.999);
});

test("adiabatic elimination of |rr> above V = 30 Omega agrees with the full four-level integration", () => {
  const pulse = makePulse("optimal", OMEGA);
  const full = gateFidelity(gateAmplitudes(pulse, { ...IDEAL_ENV, V: 29.9 * OMEGA }));
  const reduced = gateFidelity(gateAmplitudes(pulse, { ...IDEAL_ENV, V: 30.1 * OMEGA }));
  near(full, reduced, 5e-4);
  const j = makePulse("jaksch", OMEGA);
  near(gateFidelity(gateAmplitudes(j, { ...IDEAL_ENV, V: 29.9 * OMEGA })), gateFidelity(gateAmplitudes(j, { ...IDEAL_ENV, V: 30.1 * OMEGA })), 5e-4);
});

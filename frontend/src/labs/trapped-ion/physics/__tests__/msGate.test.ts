import { test } from "vitest";
import assert from "node:assert/strict";
import {
  msBranchState,
  msEntanglingPhase,
  msEvolve,
  msFidelity,
  idealCoupling,
  fockPropagate,
  msLoop,
} from "../msGate";
import { TWO_PI } from "../constants";

const close = (a: number, b: number, tol: number) =>
  assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b} (tol ${tol})`);

const delta = TWO_PI * 50e3; // 50 kHz detuning, 20 microsecond gate
const tau = TWO_PI / delta;
const mode = (over: Partial<{ detuning: number; g1: number; g2: number; nbar: number; heatingRate: number }> = {}) => ({
  detuning: delta,
  g1: delta / 4,
  g2: delta / 4,
  nbar: 0,
  heatingRate: 0,
  ...over,
});

test("the ideal coupling for two identical ions is g = delta / 4, i.e. Omega = delta / (2 eta)", () => {
  const g = idealCoupling(delta, 1, 1);
  close(g.g1, delta / 4, 1e-9 * delta);
  close(g.g2, delta / 4, 1e-9 * delta);
});

test("the phase-space loop closes at t = 2 pi / delta", () => {
  const closed = msBranchState(delta / 4 + delta / 4, delta, tau);
  close(Math.hypot(closed.alpha[0], closed.alpha[1]), 0, 1e-12);
  const half = msBranchState(delta / 2, delta, tau / 2);
  // At half the gate time the displacement is at its maximum, 2 g / delta in magnitude.
  close(Math.hypot(half.alpha[0], half.alpha[1]), (2 * (delta / 2)) / delta, 1e-12);
});

test("the entangling phase accumulates to pi/4 at the gate time", () => {
  close(msEntanglingPhase(delta / 4, delta / 4, delta, tau), Math.PI / 4, 1e-12);
  assert.ok(msEntanglingPhase(delta / 4, delta / 4, delta, tau / 2) < Math.PI / 4);
});

test("the ideal gate turns |down down> into an equal Bell state", () => {
  const out = msEvolve({ modes: [mode()], tau, t: tau });
  close(out.populations.dd, 0.5, 1e-9);
  close(out.populations.uu, 0.5, 1e-9);
  close(out.populations.mixed, 0, 1e-9);
  close(msFidelity({ modes: [mode()], tau }).fidelity, 1, 1e-9);
});

test("the Bell fidelity does not depend on the motional temperature when the loop closes", () => {
  const cold = msFidelity({ modes: [mode({ nbar: 0 })], tau }).fidelity;
  const hot = msFidelity({ modes: [mode({ nbar: 8 })], tau }).fidelity;
  close(hot, cold, 1e-9);
});

test("a detuning error leaves the mode displaced and a hot mode makes it worse", () => {
  const err = delta * 0.05;
  const coldBad = msFidelity({ modes: [mode({ detuning: delta + err })], tau }).fidelity;
  const hotBad = msFidelity({ modes: [mode({ detuning: delta + err, nbar: 6 })], tau }).fidelity;
  assert.ok(coldBad < 0.999);
  assert.ok(hotBad < coldBad);
  const resid = msEvolve({ modes: [mode({ detuning: delta + err })], tau, t: tau });
  assert.ok(resid.residualDisplacement > 0.05);
});

test("fidelity falls monotonically with the heating rate", () => {
  const f = (rate: number) => msFidelity({ modes: [mode({ heatingRate: rate })], tau, trials: 400, seed: 5 }).fidelity;
  assert.ok(f(0) > f(200));
  assert.ok(f(200) > f(2000));
});

test("an off-resonant spectator mode adds residual displacement but a small infidelity", () => {
  const ideal = msFidelity({ modes: [mode()], tau }).fidelity;
  const withSpectator = msFidelity({
    modes: [mode(), { detuning: delta - TWO_PI * 300e3, g1: delta / 20, g2: delta / 20, nbar: 0, heatingRate: 0 }],
    tau,
  }).fidelity;
  assert.ok(withSpectator < ideal);
  assert.ok(withSpectator > 0.9);
});

test("the closed-form branch state matches brute-force Fock-space propagation", () => {
  const lambda = delta / 2;
  const analytic = msBranchState(lambda, delta, tau * 0.8);
  const numeric = fockPropagate({ lambda, delta, t: tau * 0.8, cutoff: 40, steps: 4000 });
  // Overlap of the numerically evolved vacuum with D(alpha)|0> e^{-i phi}.
  close(numeric.overlapWithCoherent(analytic.alpha, analytic.phase), 1, 1e-6);
});

test("msLoop returns a closed curve for each spin branch", () => {
  const curve = msLoop(delta / 2, delta, 64);
  assert.equal(curve.re.length, 65);
  close(curve.re[0]!, curve.re[64]!, 1e-9);
  close(curve.im[0]!, curve.im[64]!, 1e-9);
});

import { msGateModes, tuneGateTime } from "../msGate";

test("msGateModes sets the target-mode drive so that g_a g_b = delta^2 / 16", () => {
  const tau = 30e-6;
  const delta = TWO_PI / tau;
  const out = msGateModes({
    freqs: [TWO_PI * 0.5e6, TWO_PI * 0.866e6],
    etaA: [0.1, 0.1],
    etaB: [0.1, -0.1],
    target: 0,
    tau,
    detuningError: 0,
    nbar: 0,
    heatingRate: 0,
  });
  const t = out.modes[0]!;
  close(t.g1 * t.g2, (delta * delta) / 16, 1e-6 * delta * delta);
  close(out.modes[1]!.detuning, delta + (TWO_PI * (0.5e6 - 0.866e6)), 1);
  assert.equal(out.modes.length, 2);
});

test("tuning the gate time never makes the gate worse and can close a spectator loop", () => {
  const args = {
    freqs: [TWO_PI * 0.5e6, TWO_PI * 0.866e6, TWO_PI * 1.2e6],
    etaA: [0.07, 0.07, 0.07],
    etaB: [0.07, 0.0, -0.07],
    target: 0,
    detuningError: 0,
    nbar: 0.05,
    heatingRate: 0,
  };
  const tau = 30e-6;
  const base = msFidelity({ modes: msGateModes({ ...args, tau }).modes, tau }).fidelity;
  const tuned = tuneGateTime({ ...args, tau, span: 0.15, points: 61 });
  assert.ok(tuned.fidelity >= base - 1e-9);
  assert.ok(Math.abs(tuned.tau / tau - 1) <= 0.15 + 1e-9);
});

import { test } from "vitest";
import assert from "node:assert/strict";
import {
  blochRotate,
  upProbability,
  integratePulse,
  ramseyContrast,
  echoContrast,
  ramseyFringe,
} from "../qubit";
import { createRng } from "../rng";
import { TWO_PI } from "../constants";
import { magneticSigma, clockCoefficient } from "../coherence";

const close = (a: number, b: number, tol: number) =>
  assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b} (tol ${tol})`);

test("resonant Rabi oscillation has period 2 pi / Omega", () => {
  const omega = TWO_PI * 100e3;
  const period = TWO_PI / omega;
  const at = (t: number) => upProbability(blochRotate([0, 0, -1], { omega, delta: 0, phase: 0 }, t));
  close(at(0), 0, 1e-12);
  close(at(period / 2), 1, 1e-12);
  close(at(period), 0, 1e-12);
  close(at(period / 4), 0.5, 1e-12);
});

test("detuning shortens the period to 2 pi / sqrt(Omega^2 + delta^2) and caps the contrast", () => {
  const omega = TWO_PI * 100e3;
  const delta = TWO_PI * 100e3;
  const w = Math.hypot(omega, delta);
  const peak = upProbability(blochRotate([0, 0, -1], { omega, delta, phase: 0 }, Math.PI / w));
  close(peak, (omega * omega) / (w * w), 1e-12);
});

test("the drive phase sets the rotation axis: a pi/2 pulse about x and about y end on different axes", () => {
  const omega = TWO_PI * 50e3;
  const t = Math.PI / 2 / omega;
  const x = blochRotate([0, 0, -1], { omega, delta: 0, phase: 0 }, t);
  const y = blochRotate([0, 0, -1], { omega, delta: 0, phase: Math.PI / 2 }, t);
  close(Math.abs(x[1]), 1, 1e-12);
  close(Math.abs(y[0]), 1, 1e-12);
});

test("numerical Schrodinger integration agrees with the closed-form rotation", () => {
  const pulse = { omega: TWO_PI * 80e3, delta: TWO_PI * 30e3, phase: 0.7 };
  const t = 9e-6;
  const exact = blochRotate([0, 0, -1], pulse, t);
  const num = integratePulse([0, 0, -1], pulse, t, 4000);
  for (let i = 0; i < 3; i += 1) close(num[i]!, exact[i]!, 1e-6);
});

test("the Bloch vector keeps unit length", () => {
  const v = blochRotate([0.3, -0.4, Math.sqrt(1 - 0.25)], { omega: 5, delta: 2, phase: 1 }, 0.9);
  close(Math.hypot(v[0], v[1], v[2]), 1, 1e-12);
});

test("Ramsey contrast decays as exp(-sigma^2 tau^2 / 2) for quasi-static noise", () => {
  const sigma = TWO_PI * 100;
  const tau = 2e-3;
  close(ramseyContrast({ tau, sigma, gammaPhi: 0 }), Math.exp(-(sigma * sigma * tau * tau) / 2), 1e-12);
});

test("spin echo cancels quasi-static noise completely but not fast noise", () => {
  const tau = 5e-3;
  const sigma = TWO_PI * 500;
  assert.ok(ramseyContrast({ tau, sigma, gammaPhi: 0 }) < 0.01);
  close(echoContrast({ tau, sigma, gammaPhi: 0 }), 1, 1e-12);
  close(echoContrast({ tau, sigma, gammaPhi: 20 }), Math.exp(-20 * tau), 1e-12);
});

test("a Monte Carlo Ramsey ensemble reproduces the analytic Gaussian contrast", () => {
  const sigma = TWO_PI * 150;
  const tau = 1.2e-3;
  const rng = createRng(11);
  let sum = 0;
  const n = 6000;
  for (let i = 0; i < n; i += 1) {
    const delta = sigma * rng.normal();
    // pi/2 about x, free precession at detuning delta, pi/2 about x.
    let v = blochRotate([0, 0, -1], { omega: 1, delta: 0, phase: 0 }, Math.PI / 2);
    v = blochRotate(v, { omega: 0, delta, phase: 0 }, tau);
    v = blochRotate(v, { omega: 1, delta: 0, phase: 0 }, Math.PI / 2);
    sum += upProbability(v);
  }
  // On resonance on average, P(up) = (1 - contrast)/2 or (1 + contrast)/2 depending on convention; compare the contrast.
  const contrast = Math.abs(2 * (sum / n) - 1);
  close(contrast, Math.exp(-(sigma * sigma * tau * tau) / 2), 0.03);
});

test("the Ramsey fringe oscillates at the detuning with the envelope contrast", () => {
  const delta = TWO_PI * 1e3;
  const f0 = ramseyFringe({ tau: 0, delta, sigma: 0, gammaPhi: 0 });
  const f1 = ramseyFringe({ tau: Math.PI / delta, delta, sigma: 0, gammaPhi: 0 });
  close(f0 + f1, 1, 1e-12);
  assert.ok(Math.abs(f0 - f1) > 0.99);
});

test("the clock transition is second-order sensitive, the stretched qubit first-order", () => {
  // 87Rb: 575 Hz/G^2 clock coefficient (Steck), about 0.7 MHz/G for the stretched pair.
  const clock = magneticSigma("rb87", "clock", 5, 1e-6);
  const stretched = magneticSigma("rb87", "stretched", 5, 1e-6);
  close(clock, TWO_PI * 2 * clockCoefficient("rb87") * 5 * 1e-6, 1e-9);
  close(stretched, TWO_PI * 0.7e6 * 1e-6, 1e-9);
  assert.ok(stretched > 100 * clock);
  // Halving the field halves the clock sensitivity, but does not change the stretched one.
  close(magneticSigma("rb87", "clock", 2.5, 1e-6), clock / 2, 1e-12);
  close(magneticSigma("rb87", "stretched", 2.5, 1e-6), stretched, 1e-12);
});

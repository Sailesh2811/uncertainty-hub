import { test } from "vitest";
import assert from "node:assert/strict";
import {
  dopplerLimitK,
  scatteringRates,
  frictionAndDiffusion,
  dopplerCoolingTrajectory,
} from "../doppler";
import { AMU, TWO_PI, HBAR, KB } from "../constants";

const gamma = TWO_PI * 19.6e6; // 171Yb+ 2P1/2 natural linewidth, Olmschenk 2007
const close = (a: number, b: number, rel: number) =>
  assert.ok(Math.abs(a - b) <= rel * Math.abs(b), `${a} vs ${b} (rel ${rel})`);

test("Doppler limit at the optimum detuning is hbar Gamma / 2 kB, about 470 microkelvin for Yb+", () => {
  const T = dopplerLimitK({ gamma, delta: -gamma / 2, sTotal: 1e-6 });
  close(T, (HBAR * gamma) / (2 * KB), 1e-4);
  assert.ok(T > 4.6e-4 && T < 4.8e-4, `${T}`);
});

test("the Doppler limit is minimised at delta = -Gamma sqrt(1+s) / 2", () => {
  const s = 1;
  const best = -(gamma / 2) * Math.sqrt(1 + s);
  const at = (d: number) => dopplerLimitK({ gamma, delta: d, sTotal: s });
  assert.ok(at(best) < at(best * 0.8));
  assert.ok(at(best) < at(best * 1.2));
  close(at(best), ((HBAR * gamma) / (2 * KB)) * Math.sqrt(1 + s), 1e-9);
});

test("blue detuning heats: no finite limit above resonance", () => {
  assert.ok(!Number.isFinite(dopplerLimitK({ gamma, delta: gamma / 2, sTotal: 0.5 })));
});

test("two-level scattering is half the natural linewidth at infinite saturation", () => {
  const r = scatteringRates({ gamma, delta: 0, sTotal: 1e6, branchingToD: 0, repumpRate: 1e12 });
  close(r.rho.P, 0.5, 1e-4);
  close(r.rate, gamma / 2, 1e-4);
});

test("scattering falls to half at detuning Gamma/2 for weak drive", () => {
  const peak = scatteringRates({ gamma, delta: 0, sTotal: 0.01, branchingToD: 0, repumpRate: 1e12 }).rate;
  const half = scatteringRates({ gamma, delta: -gamma / 2, sTotal: 0.01, branchingToD: 0, repumpRate: 1e12 }).rate;
  close(half / peak, 0.5, 0.02);
});

test("a weak repump leaves the ion shelved in D; a strong one does not", () => {
  const base = { gamma, delta: -gamma / 2, sTotal: 1, branchingToD: 0.005 };
  const weak = scatteringRates({ ...base, repumpRate: 1e4 });
  const strong = scatteringRates({ ...base, repumpRate: 1e8 });
  assert.ok(weak.rho.D > 0.3, `${weak.rho.D}`);
  assert.ok(strong.rho.D < 0.01, `${strong.rho.D}`);
  assert.ok(strong.rate > weak.rate);
  close(weak.rho.S + weak.rho.P + weak.rho.D, 1, 1e-9);
});

test("friction is positive for red detuning and negative for blue", () => {
  const k = TWO_PI / 369.5e-9;
  assert.ok(frictionAndDiffusion({ gamma, delta: -gamma / 2, sTotal: 0.5, k }).beta > 0);
  assert.ok(frictionAndDiffusion({ gamma, delta: gamma / 2, sTotal: 0.5, k }).beta < 0);
});

test("the Langevin cooling run relaxes a hot ion to the Doppler limit", () => {
  const mass = 170.936 * AMU;
  const s = 0.5;
  const delta = -(gamma / 2) * Math.sqrt(1 + s);
  const limit = dopplerLimitK({ gamma, delta, sTotal: s });
  const energies: number[] = [];
  const starts: number[] = [];
  for (let seed = 1; seed <= 6; seed += 1) {
    const run = dopplerCoolingTrajectory({
      mass,
      omega: TWO_PI * 1e6,
      gamma,
      delta,
      sTotal: s,
      wavelength: 369.5e-9,
      startTemperatureK: 0.05,
      duration: 1.5e-3,
      samples: 150,
      seed,
    });
    // The last third of the run is stationary.
    let sum = 0;
    let count = 0;
    for (let i = 100; i < run.energyK.length; i += 1) {
      sum += run.energyK[i]!;
      count += 1;
    }
    energies.push(sum / count);
    starts.push(run.energyK[0]!);
  }
  const start = starts.reduce((a, b) => a + b, 0) / starts.length;
  assert.ok(start > 10 * limit, "starts hot");
  const mean = energies.reduce((a, b) => a + b, 0) / energies.length;
  // For a 1D oscillator, <E> = kB T.
  assert.ok(Math.abs(mean / limit - 1) < 0.25, `mean ${mean} vs limit ${limit}`);
});

test("the trajectory reports phonon number consistent with energy", () => {
  const omega = TWO_PI * 1e6;
  const run = dopplerCoolingTrajectory({
    mass: 170.936 * AMU,
    omega,
    gamma,
    delta: -gamma / 2,
    sTotal: 0.5,
    wavelength: 369.5e-9,
    startTemperatureK: 0.01,
    duration: 1e-4,
    samples: 20,
    seed: 3,
  });
  const i = 5;
  close(run.nbar[i]! + 0.5, (run.energyK[i]! * KB) / (HBAR * omega), 1e-9);
});

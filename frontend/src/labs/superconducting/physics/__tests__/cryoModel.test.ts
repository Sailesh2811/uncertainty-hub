import { test } from "vitest";
import assert from "node:assert/strict";
import {
  DILUTE_LIMIT,
  IDEAL_COEFFICIENT,
  NOMINAL,
  REFERENCE_K,
  TRICRITICAL,
  circulationRate,
  concentratedBranch,
  coolingPowerW,
  diluteBranch,
  solve,
} from "../cryoModel";

const close = (a: number, b: number, tol: number, what: string) =>
  assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} is not within ${tol} of ${b}`);

test("the coexistence curve meets the measured anchors", () => {
  // 6.6 % of 3He survives in 4He at absolute zero, and both branches close
  // at the tricritical point (867 mK, 66.9 % 3He).
  close(diluteBranch(0), DILUTE_LIMIT, 1e-12, "dilute branch at T = 0");
  close(concentratedBranch(0), 1, 1e-12, "concentrated branch at T = 0");
  close(diluteBranch(TRICRITICAL.temperatureK), TRICRITICAL.he3Fraction, 1e-9, "dilute branch at the tricritical point");
  close(concentratedBranch(TRICRITICAL.temperatureK), TRICRITICAL.he3Fraction, 1e-9, "concentrated branch at the tricritical point");
});

test("the dilute branch is flat near zero and rises monotonically", () => {
  // Near T = 0 the solubility barely moves, which is why a fridge holds base.
  assert.ok(diluteBranch(0.02) - DILUTE_LIMIT < 5e-4); // under 0.05 points at 20 mK
  let last = -1;
  for (let t = 0; t <= TRICRITICAL.temperatureK; t += 0.01) {
    const x = diluteBranch(t);
    assert.ok(x >= last, `dilute branch fell at ${t} K`);
    last = x;
  }
});

test("cooling power goes as T squared, 84 n T^2 in the ideal limit", () => {
  const n = 1e-4;
  close(coolingPowerW(n, REFERENCE_K, REFERENCE_K), IDEAL_COEFFICIENT * n * 0.01, 1e-15, "ideal limit at 100 mK");
  // Halving the temperature quarters the power.
  close(coolingPowerW(n, 0.05, 0.05) / coolingPowerW(n, 0.1, 0.1), 0.25, 1e-12, "ratio at half the temperature");
});

test("the nominal machine sits near 10 mK with a few hundred µW at 100 mK", () => {
  const s = solve(NOMINAL);
  assert.ok(s.separated);
  assert.ok(s.mixingChamberK > 0.005 && s.mixingChamberK < 0.03, `base ${s.mixingChamberK} K`);
  close(s.circulationMolPerS, circulationRate(NOMINAL.stillHeaterW), 1e-15, "circulation");
  assert.ok(s.coolingPowerAt100mKW > 50e-6 && s.coolingPowerAt100mKW < 2e-3, `cooling power ${s.coolingPowerAt100mKW} W`);
});

test("more load means a warmer mixing chamber, and enough load merges the phases", () => {
  let last = 0;
  for (const load of [1e-8, 1e-7, 1e-6, 1e-5, 1e-4, 1e-3]) {
    const t = solve({ stillHeaterW: NOMINAL.stillHeaterW, heatLoadW: load }).mixingChamberK;
    assert.ok(t > last, `base temperature did not rise at ${load} W`);
    last = t;
  }
  const hot = solve({ stillHeaterW: NOMINAL.stillHeaterW, heatLoadW: 0.02 });
  assert.equal(hot.separated, false);
  assert.equal(hot.boundaryFraction, 0);
});

test("the still heater has an optimum: too much flow warms the machine again", () => {
  const temps = [0.0002, 0.001, 0.0025, 0.006, 0.02].map((w) => solve({ stillHeaterW: w, heatLoadW: NOMINAL.heatLoadW }).mixingChamberK);
  const best = temps.indexOf(Math.min(...temps));
  assert.ok(best > 0 && best < temps.length - 1, `no interior optimum: ${temps.join(", ")}`);
});

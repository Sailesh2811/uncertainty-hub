import { test } from "vitest";
import assert from "node:assert/strict";
import { sidebandCooling, eitCooling, thermalDistribution, coolingProgression } from "../cooling";
import { TWO_PI } from "../constants";

test("thermal distribution is normalised with the requested mean", () => {
  const p = thermalDistribution(4, 200);
  let sum = 0;
  let mean = 0;
  p.forEach((v, n) => {
    sum += v;
    mean += n * v;
  });
  assert.ok(Math.abs(sum - 1) < 1e-9);
  assert.ok(Math.abs(mean - 4) < 1e-3);
});

test("a ground-state ion has all its weight in n = 0", () => {
  assert.equal(thermalDistribution(0, 10)[0], 1);
});

const side = { omega: TWO_PI * 1e6, gamma: TWO_PI * 1e5, eta: 0.1, rabi: TWO_PI * 2e5, heatingRate: 10, startNbar: 20 };

test("sideband cooling decays monotonically towards the resolved-sideband floor", () => {
  const r = sidebandCooling({ ...side, duration: 5e-3, samples: 100 });
  for (let i = 1; i < r.nbar.length; i += 1) assert.ok(r.nbar[i]! <= r.nbar[i - 1]! + 1e-12);
  assert.ok(r.floor < 0.05, `floor ${r.floor}`);
  assert.ok(r.nbar[r.nbar.length - 1]! < 1);
});

test("the sideband floor is (Gamma / 2 omega)^2 plus the heating term", () => {
  const r = sidebandCooling({ ...side, heatingRate: 0, duration: 1e-3, samples: 10 });
  assert.ok(Math.abs(r.floor - (side.gamma / (2 * side.omega)) ** 2) < 1e-12);
});

test("more heating raises the floor", () => {
  const lo = sidebandCooling({ ...side, heatingRate: 1, duration: 1e-3, samples: 10 });
  const hi = sidebandCooling({ ...side, heatingRate: 1000, duration: 1e-3, samples: 10 });
  assert.ok(hi.floor > lo.floor);
});

test("EIT cooling floor falls with larger detuning of the control field", () => {
  const base = { gamma: TWO_PI * 2e7, omega: TWO_PI * 1e6, eta: 0.1, heatingRate: 10, startNbar: 15, duration: 2e-3, samples: 50 };
  const near = eitCooling({ ...base, delta: TWO_PI * 4e7 });
  const far = eitCooling({ ...base, delta: TWO_PI * 1.6e8 });
  assert.ok(far.floor < near.floor);
});

test("the progression goes thermal, Doppler, then sideband and ends near the ground state", () => {
  const stages = coolingProgression({
    omega: TWO_PI * 1e6,
    dopplerTemperatureK: 4.7e-4,
    sideband: { ...side, startNbar: 0 },
    sidebandDuration: 5e-3,
  });
  assert.deepEqual(stages.map((s) => s.id), ["thermal", "doppler", "sideband"]);
  assert.ok(stages[0]!.nbar > stages[1]!.nbar);
  assert.ok(stages[1]!.nbar > 5 * stages[2]!.nbar);
  assert.ok(stages[2]!.nbar < 0.5);
});

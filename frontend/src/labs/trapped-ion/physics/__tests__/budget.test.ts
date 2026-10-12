import { test } from "vitest";
import assert from "node:assert/strict";
import { gateBudget, langevinCollisionRate, defaultBudgetInput } from "../budget";

test("Langevin collision rate for H2 at 1e-11 mbar and 300 K is about 3.6e-4 per second", () => {
  const r = langevinCollisionRate(1e-11, 300);
  assert.ok(r > 3e-4 && r < 4.2e-4, `${r}`);
});

test("the collision rate is proportional to pressure", () => {
  const a = langevinCollisionRate(1e-11, 300);
  const b = langevinCollisionRate(1e-10, 300);
  assert.ok(Math.abs(b / a - 10) < 1e-9);
});

test("the budget terms sum to the total and the fidelity is one minus it", () => {
  const b = gateBudget(defaultBudgetInput());
  const sum = b.terms.reduce((s, t) => s + t.infidelity, 0);
  assert.ok(Math.abs(sum - b.total) < 1e-12);
  assert.ok(Math.abs(b.fidelity - (1 - b.total)) < 1e-12);
  assert.ok(b.fidelity > 0.99 && b.fidelity < 1);
});

const term = (input = defaultBudgetInput(), id: string) => gateBudget(input).terms.find((t) => t.id === id)!.infidelity;

test("every term is non-negative", () => {
  for (const t of gateBudget(defaultBudgetInput()).terms) assert.ok(t.infidelity >= 0, t.id);
});

test("each noise source raises its own term when increased", () => {
  const d = defaultBudgetInput();
  assert.ok(term({ ...d, heatingRate: d.heatingRate * 20 }, "heating") > term(d, "heating"));
  assert.ok(term({ ...d, intensityNoise: d.intensityNoise * 4 }, "intensity") > term(d, "intensity"));
  assert.ok(term({ ...d, phaseNoise: d.phaseNoise * 4 }, "phase") > term(d, "phase"));
  assert.ok(term({ ...d, fieldNoiseGauss: d.fieldNoiseGauss * 10 }, "field") > term(d, "field"));
  assert.ok(term({ ...d, beamWaist: d.beamWaist * 2 }, "crosstalk") > term(d, "crosstalk"));
  assert.ok(term({ ...d, pressureMbar: d.pressureMbar * 1e4 }, "collisions") > term(d, "collisions"));
  assert.ok(term({ ...d, detuningError: d.detuningError * 4 + 1 }, "motional") > term(d, "motional"));
});

test("a clock qubit is far less sensitive to field noise than a Zeeman qubit", () => {
  const d = defaultBudgetInput();
  assert.ok(term({ ...d, transition: "zeeman" }, "field") > 100 * term({ ...d, transition: "clock" }, "field"));
});

test("Raman scattering error is positive and grows with the scattering rate it accumulates", () => {
  const d = defaultBudgetInput();
  assert.ok(term(d, "scattering") > 0);
  assert.ok(term({ ...d, ramanDetuningHz: d.ramanDetuningHz / 4 }, "scattering") > term(d, "scattering"));
});

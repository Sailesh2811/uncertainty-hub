import { test } from "vitest";
import assert from "node:assert/strict";
import { wellVoltages, transport, separate, sympatheticRates, minimumJerk } from "../shuttling";
import { dcPotentialAt, type SurfaceGeometry } from "../potentials";
import { AMU, TWO_PI, E_CHARGE } from "../constants";

const close = (a: number, b: number, tol: number) =>
  assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b} (tol ${tol})`);

const dc = Array.from({ length: 12 }, (_, i) => ({
  x1: (i - 6) * 220e-6,
  x2: (i - 6) * 220e-6 + 200e-6,
  y1: -150e-6,
  y2: 150e-6,
}));
const geometry: SurfaceGeometry = { dc, rf: [], height: 80e-6 };
const yb = 170.936 * AMU;
const omegaZ = TWO_PI * 1e6;
const kappa = (yb * omegaZ * omegaZ) / E_CHARGE;

test("wellVoltages puts a stationary point with the requested curvature at x_c", () => {
  const xc = 130e-6;
  const sol = wellVoltages({ geometry, x: xc, curvature: kappa, limit: 50 });
  const h = 1e-6;
  const phi = (x: number) => dcPotentialAt(geometry, sol.volts, x, 0, geometry.height);
  const grad = (phi(xc + h) - phi(xc - h)) / (2 * h);
  const curv = (phi(xc + h) - 2 * phi(xc) + phi(xc - h)) / (h * h);
  assert.ok(Math.abs(grad) < 1e-2 * kappa * 2e-6, `grad ${grad}`);
  close(curv, kappa, kappa * 5e-3);
  assert.ok(!sol.saturated);
});

test("voltages never exceed the limit and saturation is reported", () => {
  const sol = wellVoltages({ geometry, x: 0, curvature: kappa * 100, limit: 3 });
  for (const v of sol.volts) assert.ok(Math.abs(v) <= 3 + 1e-12);
  assert.ok(sol.saturated);
});

test("minimumJerk goes 0 to 1 with zero end velocity", () => {
  close(minimumJerk(0), 0, 1e-15);
  close(minimumJerk(1), 1, 1e-15);
  close(minimumJerk(0.5), 0.5, 1e-15);
});

test("slow transport leaves far less motional excitation than fast transport", () => {
  const base = { geometry, mass: yb, from: 0, to: 440e-6, omega: omegaZ, limit: 50, steps: 120 };
  const fast = transport({ ...base, duration: 2e-6 });
  const slow = transport({ ...base, duration: 60e-6 });
  assert.ok(fast.excessQuanta > 5 * slow.excessQuanta, `fast ${fast.excessQuanta} slow ${slow.excessQuanta}`);
  assert.ok(slow.excessQuanta < 10);
});

test("the transport waveform carries the well to the target", () => {
  const r = transport({ geometry, mass: yb, from: 0, to: 440e-6, omega: omegaZ, limit: 50, steps: 40, duration: 40e-6 });
  close(r.wellX[0]!, 0, 1e-12);
  close(r.wellX[r.wellX.length - 1]!, 440e-6, 1e-9);
  assert.equal(r.volts.length, 41 * dc.length);
});

test("separation heats less when it is slower", () => {
  const base = { mass: yb, omega: omegaZ, steps: 4000 };
  const fast = separate({ ...base, duration: 20e-6 });
  const slow = separate({ ...base, duration: 400e-6 });
  assert.ok(fast.excessQuanta >= 0 && slow.excessQuanta >= 0);
  assert.ok(slow.excessQuanta < fast.excessQuanta);
});

test("sympathetic cooling rates sum to the coolant rate", () => {
  const r = sympatheticRates({ masses: [1, 1, 138 / 171, 1], coolantIndex: 2, coolantRate: 5e4 });
  let sum = 0;
  for (const g of r.rates) sum += g;
  close(sum, 5e4, 5e4 * 1e-9);
});

test("for two equal ions the centre-of-mass mode is cooled at half the coolant rate", () => {
  const r = sympatheticRates({ masses: [1, 1], coolantIndex: 1, coolantRate: 1e4 });
  close(r.rates[0]!, 5e3, 1e-6);
  close(r.rates[1]!, 5e3, 1e-6);
});

test("unequal masses share the coolant rate unequally between modes", () => {
  const r = sympatheticRates({ masses: [1, 0.5], coolantIndex: 1, coolantRate: 1e4 });
  assert.ok(Math.abs(r.rates[0]! - r.rates[1]!) > 100);
});

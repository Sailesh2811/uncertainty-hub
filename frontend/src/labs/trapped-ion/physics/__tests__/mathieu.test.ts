import { test } from "vitest";
import assert from "node:assert/strict";
import {
  mathieuCharacteristic,
  isStable,
  floquetBeta,
  paulTrap,
  integrateIon,
  stabilityBoundary,
} from "../mathieu";
import { AMU, TWO_PI } from "../constants";

const close = (a: number, b: number, tol: number) =>
  assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b} (tol ${tol})`);

test("characteristic values at q=1 match Abramowitz and Stegun", () => {
  close(mathieuCharacteristic("a0", 1), -0.4551386, 1e-6);
  close(mathieuCharacteristic("b1", 1), -0.1102488, 1e-6);
  close(mathieuCharacteristic("a1", 1), 1.8591081, 1e-6);
  close(mathieuCharacteristic("b2", 1), 3.9170248, 1e-6);
});

test("characteristic values reduce to the free limits at q=0", () => {
  close(mathieuCharacteristic("a0", 0), 0, 1e-12);
  close(mathieuCharacteristic("b1", 0), 1, 1e-12);
  close(mathieuCharacteristic("a1", 0), 1, 1e-12);
});

test("the a=0 stability limit is q = 0.908", () => {
  // b1(q) crosses zero at q = 0.9080.
  close(mathieuCharacteristic("b1", 0.908), 0, 2e-3);
  assert.ok(isStable(0, 0.9));
  assert.ok(!isStable(0, 0.92));
});

test("low-q boundary a = -q^2/2 and the upper edge 1 - q", () => {
  close(mathieuCharacteristic("a0", 0.2), -0.02, 2e-4);
  close(mathieuCharacteristic("b1", 0.2), 1 - 0.2 - 0.04 / 8, 5e-3);
});

test("stabilityBoundary returns the lower and upper edges", () => {
  const edge = stabilityBoundary(0.4);
  assert.ok(edge.lower < 0 && edge.upper > 0 && edge.upper > edge.lower);
});

test("points outside the first region are unstable", () => {
  assert.ok(!isStable(0.5, 0.5));
  assert.ok(!isStable(-0.5, 0.2));
  assert.ok(isStable(0.05, 0.3));
});

test("Floquet exponent matches the secular approximation at small q", () => {
  const beta = floquetBeta(0, 0.1);
  close(beta, Math.sqrt(0.01 / 2), 5e-4);
});

test("Floquet exponent is NaN outside the stable region", () => {
  assert.ok(Number.isNaN(floquetBeta(0, 1.2)));
});

const yb = 170.936 * AMU;
const baseTrap = { mass: yb, charge: 1, r0: 0.5e-3, omegaRf: TWO_PI * 20e6, Vrf: 250, Udc: 0, omegaAxial: TWO_PI * 0.5e6 };

test("paulTrap q and a follow the Mathieu parameter definitions", () => {
  const t = paulTrap(baseTrap);
  const q = (2 * 1.602176634e-19 * 250) / (yb * (0.5e-3) ** 2 * (TWO_PI * 20e6) ** 2);
  close(t.q, q, q * 1e-9);
  // Endcap anti-trapping: a_x = -2 omega_z^2 / Omega^2.
  close(t.ax, (-2 * (TWO_PI * 0.5e6) ** 2) / (TWO_PI * 20e6) ** 2, 1e-12);
  assert.ok(t.stable);
  // Secular frequency near (Omega/2) sqrt(a + q^2/2).
  const expected = (TWO_PI * 20e6 / 2) * Math.sqrt(t.ax + t.q ** 2 / 2);
  close(t.omegaRadialX, expected, expected * 1e-9);
});

test("raising the RF amplitude raises the radial secular frequency while stable", () => {
  const lo = paulTrap({ ...baseTrap, Vrf: 150 });
  const hi = paulTrap({ ...baseTrap, Vrf: 300 });
  assert.ok(hi.omegaRadialX > lo.omegaRadialX);
});

test("a stray DC field displaces the ion by qE/(m w^2) and adds micromotion of about (q/2) times that", () => {
  const t = paulTrap(baseTrap);
  const E = 200; // V/m along x
  const period = 1 / 20e6;
  const stepsPerPeriod = 64;
  const periods = 3000;
  const traj = integrateIon({
    ...baseTrap,
    stray: [E, 0, 0],
    x0: [0, 0, 0],
    v0: [0, 0, 0],
    dt: period / stepsPerPeriod,
    steps: stepsPerPeriod * periods,
    stride: 1,
    dampingRate: 2e5, // laser-cooling-like friction so the secular motion settles
  });
  const n = traj.x.length;
  // Analyse the last 100 RF periods.
  const win = stepsPerPeriod * 100;
  let mean = 0;
  for (let i = n - win; i < n; i += 1) mean += traj.x[i]!;
  mean /= win;
  const expected = (1.602176634e-19 * E) / (yb * t.omegaRadialX ** 2);
  close(mean, expected, expected * 0.04);
  // Micromotion amplitude: per-RF-period peak to peak / 2, averaged.
  let amp = 0;
  for (let p = 0; p < 100; p += 1) {
    let lo = Infinity;
    let hi = -Infinity;
    for (let k = 0; k < stepsPerPeriod; k += 1) {
      const v = traj.x[n - win + p * stepsPerPeriod + k]!;
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
    }
    amp += (hi - lo) / 2;
  }
  amp /= 100;
  const expectedMicro = (t.q / 2) * expected;
  close(amp, expectedMicro, expectedMicro * 0.15);
});

test("with no stray field a cooled ion sits on the axis with negligible micromotion", () => {
  const traj = integrateIon({
    ...baseTrap,
    stray: [0, 0, 0],
    x0: [1e-6, 0, 0],
    v0: [0, 0, 0],
    dt: 1 / 20e6 / 64,
    steps: 64 * 3000,
    stride: 1,
    dampingRate: 5e5,
  });
  const n = traj.x.length;
  let max = 0;
  for (let i = n - 640; i < n; i += 1) max = Math.max(max, Math.abs(traj.x[i]!));
  assert.ok(max < 1e-7, `${max}`);
});

import { test } from "vitest";
import assert from "node:assert/strict";
import { makeLattice } from "../lattice";
import { buildSystem } from "../manybody";
import { preset, driveAt, runAnalog, sublattice, z2Order, maxIndependentSet, unitDiskEdges, scheduleDuration } from "../analog";
import { fft, fft2, gerchbergSaxton, rectangularSpots, aodEfficiency, aodSpots, focalPixel } from "../gs";
import { groundState, basisState } from "../manybody";
import { createRng } from "../rng";
import { TWO_PI } from "../constants";

const OMEGA = TWO_PI * 2e6;
const near = (a: number, b: number, tol: number) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b} (tol ${tol})`);

test("schedule interpolation is linear between control points and clamped at the ends", () => {
  const s = { t: [0, 1, 3], omega: [0, 2, 2], delta: [-1, -1, 3] };
  near(driveAt(s, 0.5).omega, 1, 1e-12);
  near(driveAt(s, 2).delta, 1, 1e-12);
  near(driveAt(s, 10).delta, 3, 1e-12);
  near(driveAt(s, -1).delta, -1, 1e-12);
  assert.equal(scheduleDuration(s), 3);
});

test("the Z2 preset ramps Omega up and down and sweeps Delta from negative to positive", () => {
  const p = preset("z2", OMEGA, 2 * OMEGA, 3e-6);
  assert.equal(p.omega[0], 0);
  assert.equal(p.omega[p.omega.length - 1], 0);
  assert.ok(p.delta[0]! < 0 && p.delta[p.delta.length - 1]! > 0);
});

test("Z2 order parameter: 1 for a checkerboard state, 0 for the empty state", () => {
  const l = makeLattice({ kind: "line", rows: 1, cols: 6, spacing: 5e-6 });
  const sys = buildSystem({ lattice: l, c6: 0, mode: "blockade", blockadeRadius: 6e-6 });
  const sign = sublattice(l, 6e-6);
  near(z2Order(sys, groundState(sys), sign), 0, 1e-12);
  near(z2Order(sys, basisState(sys, 0b010101), sign), 1, 1e-12);
  near(z2Order(sys, basisState(sys, 0b101010), sign), 1, 1e-12);
  near(z2Order(sys, basisState(sys, 0b001001), sign), 0, 1e-12);
});

test("sublattice colouring of a square lattice is a checkerboard", () => {
  const l = makeLattice({ kind: "square", rows: 3, cols: 3, spacing: 5e-6 });
  const s = sublattice(l, 5.5e-6);
  for (let i = 0; i < 9; i += 1) for (let j = 0; j < 9; j += 1) {
    const adjacent = Math.hypot(l.x[i]! - l.x[j]!, l.y[i]! - l.y[j]!) < 5.5e-6 && i !== j;
    if (adjacent) assert.notEqual(s[i], s[j]);
  }
});

test("a detuning sweep on a 9 atom chain prepares the Z2 order and finds the unique maximum independent set", () => {
  const l = makeLattice({ kind: "line", rows: 1, cols: 9, spacing: 5e-6 });
  const sys = buildSystem({ lattice: l, c6: 0, mode: "blockade", blockadeRadius: 6e-6 });
  const edges = unitDiskEdges(l, 6e-6);
  const result = runAnalog({
    sys,
    schedule: preset("z2", OMEGA, 2 * OMEGA, 4e-6),
    samples: 30,
    shots: 600,
    rng: createRng(3),
    edges,
    sign: sublattice(l, 6e-6),
  });
  const last = result.z2[result.z2.length - 1]!;
  assert.ok(last > 0.8, `Z2 order ${last}`);
  assert.equal(result.mis?.size, 5);
  assert.equal(result.mis?.count, 1);
  assert.ok(result.misProbability > 0.6, `${result.misProbability}`);
  assert.ok(result.approximationRatio > 0.9);
  for (const n of result.norm) near(n, 1, 1e-9);
  assert.ok(result.outcomes[0]!.probability >= result.outcomes[result.outcomes.length - 1]!.probability);
  assert.equal(result.density.length, 31 * 9);
});

test("a quench from the vacuum under resonant drive creates excitations that stay blockaded", () => {
  const l = makeLattice({ kind: "line", rows: 1, cols: 10, spacing: 5e-6 });
  const sys = buildSystem({ lattice: l, c6: 0, mode: "blockade", blockadeRadius: 6e-6 });
  const r = runAnalog({ sys, schedule: preset("quench", OMEGA, 0, 2e-6), samples: 20, shots: 10, rng: createRng(1) });
  assert.ok(r.meanExcitations[r.meanExcitations.length - 1]! > 0.5);
  for (const o of r.outcomes) assert.ok(!/11/.test(o.bits), o.bits);
});

test("maximum independent set: path of 5 has size 3 and a unique maximum; a triangle has size 1 and three", () => {
  assert.deepEqual(maxIndependentSet(5, [[0, 1], [1, 2], [2, 3], [3, 4]]), { size: 3, count: 1, independentSets: 13 });
  const t = maxIndependentSet(3, [[0, 1], [1, 2], [0, 2]]);
  assert.equal(t.size, 1);
  assert.equal(t.count, 3);
});

test("FFT: impulse gives a flat spectrum, inverse recovers the signal, Parseval holds", () => {
  const n = 16;
  const re = new Float64Array(n);
  const im = new Float64Array(n);
  re[0] = 1;
  fft(re, im);
  for (let i = 0; i < n; i += 1) {
    near(re[i]!, 1, 1e-12);
    near(im[i]!, 0, 1e-12);
  }
  const sig = Float64Array.from({ length: n }, (_, i) => Math.sin(i) + 0.3 * i);
  const r = Float64Array.from(sig);
  const m = new Float64Array(n);
  fft(r, m);
  const e1 = sig.reduce((s, v) => s + v * v, 0);
  const e2 = r.reduce((s, v, i) => s + v * v + m[i]! * m[i]!, 0) / n;
  near(e1, e2, 1e-9);
  fft(r, m, true);
  for (let i = 0; i < n; i += 1) near(r[i]!, sig[i]!, 1e-12);
  const a = Float64Array.from({ length: 64 }, (_, i) => i % 5);
  const b = new Float64Array(64);
  fft2(a, b, 8);
  fft2(a, b, 8, true);
  near(a[7]!, 2, 1e-12);
});

test("Gerchberg-Saxton: a 3 x 3 array reaches high uniformity and efficiency, and weighting beats the plain algorithm", () => {
  const spots = rectangularSpots(3, 3, 8);
  const weighted = gerchbergSaxton({ size: 64, spots, iterations: 40, weighted: true, rng: createRng(5) });
  const plain = gerchbergSaxton({ size: 64, spots, iterations: 40, weighted: false, rng: createRng(5) });
  assert.ok(weighted.uniformity > 0.9, `${weighted.uniformity}`);
  assert.ok(weighted.efficiency > 0.6, `${weighted.efficiency}`);
  assert.ok(weighted.uniformity >= plain.uniformity - 1e-9);
  assert.equal(weighted.phase.length, 64 * 64);
  assert.equal(weighted.spotIntensity.length, 9);
  near(weighted.spotIntensity.reduce((s, v) => s + v, 0) / 9, 1, 1e-9);
  for (const p of weighted.phase) assert.ok(Math.abs(p) <= Math.PI + 1e-12);
  // uniformity history improves overall
  assert.ok(weighted.uniformityHistory[39]! > weighted.uniformityHistory[0]!);
});

test("AOD helpers: sinc^2 roll-off across the band and product intensity of crossed tones", () => {
  near(aodEfficiency(80e6, 80e6, 40e6), 1, 1e-12);
  assert.ok(aodEfficiency(95e6, 80e6, 40e6) < 1);
  const spots = aodSpots([{ position: 0, power: 1 }, { position: 1, power: 0.5 }], [{ position: 0, power: 1 }, { position: 1, power: 0.25 }]);
  assert.equal(spots.length, 4);
  near(spots[3]!.intensity, 0.125, 1e-12);
  near(focalPixel(850e-9, 0.1, 512, 12.5e-6), (850e-9 * 0.1) / (512 * 12.5e-6), 1e-18);
});

import { test } from "vitest";
import assert from "node:assert/strict";
import {
  rectPotential,
  dcPotentialAt,
  axialWell,
  axialFrequency,
  findRfNull,
  pseudopotential,
  type SurfaceGeometry,
} from "../potentials";
import { AMU, E_CHARGE, TWO_PI } from "../constants";

const close = (a: number, b: number, tol: number) =>
  assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b} (tol ${tol})`);

test("an electrode covering the whole plane gives the electrode voltage", () => {
  const r = { x1: -1, x2: 1, y1: -1, y2: 1 };
  close(rectPotential(r, 0, 0, 1e-4), 1, 1e-3);
});

test("above a large electrode the potential falls off with height and is bounded by 1", () => {
  const r = { x1: -1e-3, x2: 1e-3, y1: -1e-3, y2: 1e-3 };
  const low = rectPotential(r, 0, 0, 50e-6);
  const high = rectPotential(r, 0, 0, 500e-6);
  assert.ok(high < low && low <= 1 && high > 0);
});

test("far outside the electrode the potential tends to zero", () => {
  const r = { x1: -50e-6, x2: 50e-6, y1: -50e-6, y2: 50e-6 };
  assert.ok(rectPotential(r, 5e-3, 0, 50e-6) < 1e-4);
});

const dcRects = Array.from({ length: 7 }, (_, i) => ({
  x1: (i - 3) * 250e-6 - 100e-6,
  x2: (i - 3) * 250e-6 + 100e-6,
  y1: -150e-6,
  y2: 150e-6,
}));
const geometry: SurfaceGeometry = {
  dc: dcRects,
  rf: [
    { x1: -1.5e-3, x2: 1.5e-3, y1: -400e-6, y2: -200e-6 },
    { x1: -1.5e-3, x2: 1.5e-3, y1: 200e-6, y2: 400e-6 },
  ],
  height: 80e-6,
};

test("a DC well: the centre segment at -V with the rest grounded confines a positive ion axially", () => {
  const volts = [0, 0, 0, -5, 0, 0, 0];
  const xs = Float64Array.from({ length: 41 }, (_, i) => (i - 20) * 25e-6);
  const w = axialWell(geometry, volts, xs);
  let min = 0;
  for (let i = 1; i < w.length; i += 1) if (w[i]! < w[min]!) min = i;
  close(xs[min]!, 0, 25e-6);
  assert.ok(w[0]! > w[min]!);
});

const yb = 170.936 * AMU;

test("the axial frequency agrees with a direct finite difference of the potential", () => {
  const volts = [0, 0, 0, -5, 0, 0, 0];
  const h = 2e-6;
  const phi = (x: number) => dcPotentialAt(geometry, volts, x, 0, geometry.height);
  const curvature = (phi(h) - 2 * phi(0) + phi(-h)) / (h * h);
  const expected = Math.sqrt((E_CHARGE * curvature) / yb);
  close(axialFrequency(geometry, volts, yb, 0), expected, expected * 1e-3);
});

test("axial frequency scales as the square root of the well depth", () => {
  const a = axialFrequency(geometry, [0, 0, 0, -2, 0, 0, 0], yb, 0);
  const b = axialFrequency(geometry, [0, 0, 0, -8, 0, 0, 0], yb, 0);
  close(b / a, 2, 1e-3);
});

test("the potential is linear in the applied voltages", () => {
  const v1 = [1, 0, 0, -3, 0, 2, 0];
  const v2 = [0, 1, 0, 1, -2, 0, 0.5];
  const sum = v1.map((v, i) => v + v2[i]!);
  const x = 40e-6;
  close(
    dcPotentialAt(geometry, sum, x, 0, geometry.height),
    dcPotentialAt(geometry, v1, x, 0, geometry.height) + dcPotentialAt(geometry, v2, x, 0, geometry.height),
    1e-12,
  );
});

test("the RF null lies above the chip on the symmetry axis and the pseudopotential rises away from it", () => {
  const null_ = findRfNull(geometry);
  assert.ok(null_.z > 20e-6 && null_.z < 400e-6, `${null_.z}`);
  const Vrf = 100;
  const omega = TWO_PI * 30e6;
  const at = (y: number, z: number) => pseudopotential(geometry, Vrf, omega, yb, 0, y, z);
  const base = at(0, null_.z);
  assert.ok(at(15e-6, null_.z) > base);
  assert.ok(at(-15e-6, null_.z) > base);
  assert.ok(at(0, null_.z + 15e-6) > base);
  assert.ok(at(0, null_.z - 15e-6) > base);
});

test("the pseudopotential scales as V^2 / (m Omega^2)", () => {
  const z = findRfNull(geometry).z;
  const base = pseudopotential(geometry, 100, TWO_PI * 30e6, yb, 0, 20e-6, z);
  close(pseudopotential(geometry, 200, TWO_PI * 30e6, yb, 0, 20e-6, z) / base, 4, 1e-9);
  close(pseudopotential(geometry, 100, TWO_PI * 60e6, yb, 0, 20e-6, z) / base, 0.25, 1e-9);
});

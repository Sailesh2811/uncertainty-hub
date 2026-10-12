import { test } from "vitest";
import assert from "node:assert/strict";
import {
  equilibrium1D,
  axialModes,
  radialModes,
  criticalRadialRatio,
  equilibrium2D,
  lengthScale,
  lambDicke,
} from "../ionChain";
import { AMU } from "../constants";

const close = (a: number, b: number, tol = 1e-9) =>
  assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b} (tol ${tol})`);
const ones = (n: number) => new Float64Array(n).fill(1);

test("N=1 sits at the origin", () => {
  close(equilibrium1D(1)[0]!, 0);
});

test("N=2 equilibrium is +/- 0.5^(2/3) length units", () => {
  const u = equilibrium1D(2);
  close(u[0]!, -(0.5 ** (2 / 3)), 1e-10);
  close(u[1]!, 0.5 ** (2 / 3), 1e-10);
});

test("N=3 equilibrium is 0 and +/- (5/4)^(1/3)", () => {
  const u = equilibrium1D(3);
  close(u[0]!, -((5 / 4) ** (1 / 3)), 1e-10);
  close(u[1]!, 0, 1e-10);
  close(u[2]!, (5 / 4) ** (1 / 3), 1e-10);
});

test("equilibrium positions are sorted and symmetric for N=11", () => {
  const u = equilibrium1D(11);
  for (let i = 1; i < 11; i += 1) assert.ok(u[i]! > u[i - 1]!);
  for (let i = 0; i < 11; i += 1) close(u[i]!, -u[10 - i]!, 1e-9);
});

test("axial modes N=2: centre of mass at 1, breathing at sqrt(3)", () => {
  const m = axialModes(equilibrium1D(2), ones(2));
  close(m.freqs[0]!, 1, 1e-9);
  close(m.freqs[1]!, Math.sqrt(3), 1e-9);
});

test("axial modes N=3: 1, sqrt(3), sqrt(29/5)", () => {
  const m = axialModes(equilibrium1D(3), ones(3));
  close(m.freqs[0]!, 1, 1e-9);
  close(m.freqs[1]!, Math.sqrt(3), 1e-9);
  close(m.freqs[2]!, Math.sqrt(29 / 5), 1e-9);
});

test("centre-of-mass mode vector is uniform", () => {
  const m = axialModes(equilibrium1D(5), ones(5));
  const first = Math.abs(m.vectors[0]!);
  for (let i = 1; i < 5; i += 1) close(Math.abs(m.vectors[i * 5]!), first, 1e-8);
});

test("radial modes: COM at the radial frequency, zigzag lowest at the top", () => {
  const ratio = 5;
  const m = radialModes(equilibrium1D(3), ones(3), ratio);
  close(m.freqs[m.freqs.length - 1]!, ratio, 1e-9);
  assert.ok(m.freqs[0]! < ratio);
});

test("critical radial ratio for two ions is 1", () => {
  close(criticalRadialRatio(2), 1, 1e-9);
});

test("critical ratio tracks the 0.73 N^0.86 literature fit within 15 percent", () => {
  for (const n of [5, 10, 20]) {
    const fit = 0.73 * n ** 0.86;
    assert.ok(Math.abs(criticalRadialRatio(n) / fit - 1) < 0.15, `N=${n}`);
  }
});

test("a chain stays linear above the critical ratio and zigzags below it", () => {
  const n = 6;
  const crit = criticalRadialRatio(n);
  const linear = equilibrium2D(n, crit * 1.4);
  const zig = equilibrium2D(n, crit * 0.7);
  const spread = (p: { x: Float64Array }) => Math.max(...p.x) - Math.min(...p.x);
  assert.ok(spread(linear) < 1e-6);
  assert.ok(spread(zig) > 0.05);
});

test("length scale for 171Yb+ at 1 MHz axial is 2.74 micrometres", () => {
  const l = lengthScale(170.936 * AMU, 2 * Math.PI * 1e6);
  close(l, 2.74e-6, 2e-8);
});

test("Lamb-Dicke parameter for one 171Yb+ ion, 355 nm Raman at 90 degrees, 1 MHz, is about 0.14", () => {
  const modes = axialModes(equilibrium1D(1), ones(1));
  const eta = lambDicke({
    vector: modes.vectors,
    n: 1,
    ion: 0,
    mode: 0,
    mass: 170.936 * AMU,
    omega: 2 * Math.PI * 1e6,
    deltaK: Math.SQRT2 * ((2 * Math.PI) / 355e-9),
  });
  assert.ok(eta > 0.12 && eta < 0.16, `${eta}`);
});

test("Lamb-Dicke parameter falls as 1/sqrt(frequency)", () => {
  const modes = axialModes(equilibrium1D(1), ones(1));
  const base = { vector: modes.vectors, n: 1, ion: 0, mode: 0, mass: 170.936 * AMU, deltaK: 1.77e7 };
  const a = lambDicke({ ...base, omega: 2 * Math.PI * 1e6 });
  const b = lambDicke({ ...base, omega: 2 * Math.PI * 4e6 });
  close(a / b, 2, 1e-9);
});

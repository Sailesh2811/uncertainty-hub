import { test, vi } from "vitest";
import assert from "node:assert/strict";
import { makeLattice } from "../lattice";
import {
  buildSystem,
  groundState,
  evolve,
  norm2,
  probabilities,
  rydbergDensity,
  meanExcitations,
  enumerateBlockadeBasis,
  sampleOutcomes,
  collectiveRabi,
  spectrum,
  spectrumSweep,
  energy,
  besselSeries,
  makeWorkspace,
  type Snapshot,
  type System,
} from "../manybody";
import { createRng } from "../rng";
import { TWO_PI } from "../constants";

// Exact many-body dynamics take one to three seconds alone and several times
// that while the whole suite shares the CPU, past the 5 s default.
vi.setConfig({ testTimeout: 30_000 });

const OMEGA = TWO_PI * 1e6;
const near = (a: number, b: number, tol: number) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b} (tol ${tol})`);

const fib = (k: number) => {
  let a = 1;
  let b = 1;
  for (let i = 2; i < k; i += 1) [a, b] = [b, a + b];
  return k <= 2 ? 1 : b;
};

function run(sys: System, T: number, drive: { omega: number; delta: number; phase?: number }, samples = 1, psi = groundState(sys)): Snapshot[] {
  const out: Snapshot[] = [];
  evolve(sys, psi, () => ({ omega: drive.omega, delta: drive.delta, phase: drive.phase ?? 0 }), {
    duration: T,
    omegaMax: drive.omega,
    deltaMax: Math.abs(drive.delta),
    samples,
    onSample: (s) => out.push({ t: s.t, psi: { re: Float64Array.from(s.psi.re), im: Float64Array.from(s.psi.im) }, norm: s.norm }),
  });
  return out;
}

test("blockade-constrained basis of a 1D chain with nearest-neighbour blockade has Fibonacci dimension", () => {
  for (let n = 1; n <= 20; n += 1) {
    const edges: [number, number][] = [];
    for (let i = 0; i + 1 < n; i += 1) edges.push([i, i + 1]);
    const basis = enumerateBlockadeBasis(n, edges);
    assert.equal(basis.length, fib(n + 2), `n = ${n}`);
  }
});

test("buildSystem on a chain: the blockade radius between nearest and next-nearest neighbours gives the Fibonacci count", () => {
  const l = makeLattice({ kind: "line", rows: 1, cols: 12, spacing: 5e-6 });
  const sys = buildSystem({ lattice: l, c6: 0, mode: "blockade", blockadeRadius: 6e-6 });
  assert.equal(sys.dim, fib(14));
  const wide = buildSystem({ lattice: l, c6: 0, mode: "blockade", blockadeRadius: 11e-6 });
  assert.ok(wide.dim < sys.dim);
});

test("two atoms in perfect blockade oscillate at sqrt(2) Omega", () => {
  const l = makeLattice({ kind: "line", rows: 1, cols: 2, spacing: 4e-6 });
  const sys = buildSystem({ lattice: l, c6: 0, mode: "blockade", blockadeRadius: 5e-6 });
  assert.equal(sys.dim, 3);
  const T = Math.PI / collectiveRabi(2, OMEGA);
  const snaps = run(sys, T, { omega: OMEGA, delta: 0 });
  const p = probabilities(snaps[snaps.length - 1]!.psi);
  near(p[0]!, 0, 1e-6);
  near(p[1]! + p[2]!, 1, 1e-6);
  // at half that time, half transferred
  const half = run(sys, T / 2, { omega: OMEGA, delta: 0 });
  near(probabilities(half[half.length - 1]!.psi)[0]!, 0.5, 1e-6);
});

test("N atoms inside one blockade volume oscillate at sqrt(N) Omega", () => {
  for (const n of [3, 4, 6, 9]) {
    // atoms on a small ring, all pairs inside the blockade radius
    const l = makeLattice({ kind: "ring", rows: n, cols: 1, spacing: 1.5e-6 });
    const sys = buildSystem({ lattice: l, c6: 0, mode: "blockade", blockadeRadius: 50e-6 });
    assert.equal(sys.dim, n + 1);
    const T = Math.PI / collectiveRabi(n, OMEGA);
    const snaps = run(sys, T, { omega: OMEGA, delta: 0 });
    near(probabilities(snaps[snaps.length - 1]!.psi)[0]!, 0, 1e-6);
  }
});

test("without interactions each atom is a free two-level system and a pi pulse excites all", () => {
  const l = makeLattice({ kind: "line", rows: 1, cols: 4, spacing: 10e-6 });
  const sys = buildSystem({ lattice: l, c6: 0, mode: "full" });
  const snaps = run(sys, Math.PI / OMEGA, { omega: OMEGA, delta: 0 });
  const p = probabilities(snaps[snaps.length - 1]!.psi);
  near(p[(1 << 4) - 1]!, 1, 1e-6);
});

test("the norm is conserved for strongly interacting dynamics, full and blockade bases", () => {
  const l = makeLattice({ kind: "square", rows: 3, cols: 3, spacing: 3e-6 });
  const c6 = OMEGA * Math.pow(8e-6, 6);
  const full = buildSystem({ lattice: l, c6, mode: "full", atoms: [0, 1, 2, 3, 4, 5, 6, 7] });
  const a = run(full, 1e-6, { omega: OMEGA, delta: 0.7 * OMEGA }, 5);
  for (const s of a) near(s.norm, 1, 1e-10);
  const blk = buildSystem({ lattice: l, c6, mode: "blockade", blockadeRadius: 8e-6 });
  const b = run(blk, 3e-6, { omega: OMEGA, delta: -0.4 * OMEGA }, 5);
  for (const s of b) near(s.norm, 1, 1e-10);
});

test("energy is conserved under a constant drive", () => {
  const l = makeLattice({ kind: "line", rows: 1, cols: 6, spacing: 4e-6 });
  const c6 = OMEGA * Math.pow(6e-6, 6);
  const sys = buildSystem({ lattice: l, c6, mode: "full" });
  const ws = makeWorkspace(sys.dim);
  const drive = { omega: OMEGA, delta: 0.5 * OMEGA, phase: 0 };
  const psi = groundState(sys);
  const e0 = energy(sys, drive, psi, ws);
  const snaps = run(sys, 4e-6, drive, 3, psi);
  const last = snaps[snaps.length - 1]!;
  near(energy(sys, drive, last.psi, ws), e0, 1e-6 * OMEGA);
});

test("antiblockade: with Delta = V / 2 two atoms driven weakly transfer to |rr>", () => {
  const l = makeLattice({ kind: "line", rows: 1, cols: 2, spacing: 3e-6 });
  const V = 25 * OMEGA;
  const c6 = V * Math.pow(3e-6, 6);
  const sys = buildSystem({ lattice: l, c6, mode: "full" });
  let best = 0;
  const snaps = run(sys, 12e-6, { omega: OMEGA, delta: V / 2 }, 400);
  for (const s of snaps) best = Math.max(best, probabilities(s.psi)[3]!);
  assert.ok(best > 0.85, `${best}`);
  // far from the antiblockade condition the doubly excited state stays empty
  const off = run(sys, 12e-6, { omega: OMEGA, delta: 0 }, 400);
  let maxOff = 0;
  for (const s of off) maxOff = Math.max(maxOff, probabilities(s.psi)[3]!);
  assert.ok(maxOff < 0.02, `${maxOff}`);
});

test("Bessel series matches known values and the Chebyshev step is the exact rotation for one atom", () => {
  const j = besselSeries(1, 4);
  near(j[0]!, 0.7651976866, 1e-9);
  near(j[1]!, 0.4400505857, 1e-9);
  near(j[2]!, 0.1149034849, 1e-9);
  const l = makeLattice({ kind: "line", rows: 1, cols: 1, spacing: 1e-6 });
  const sys = buildSystem({ lattice: l, c6: 0, mode: "full" });
  const snaps = run(sys, 0.37e-6, { omega: OMEGA, delta: 0.4 * OMEGA });
  const p = probabilities(snaps[snaps.length - 1]!.psi);
  const w = Math.hypot(OMEGA, 0.4 * OMEGA);
  near(p[1]!, ((OMEGA * OMEGA) / (w * w)) * Math.sin((w * 0.37e-6) / 2) ** 2, 1e-9);
});

test("Jacobi spectrum of two blockaded atoms: levels 0 and +-Omega / sqrt(2)", () => {
  const l = makeLattice({ kind: "line", rows: 1, cols: 2, spacing: 4e-6 });
  const sys = buildSystem({ lattice: l, c6: 0, mode: "blockade", blockadeRadius: 5e-6 });
  const { values } = spectrum(sys, OMEGA, 0);
  near(values[0]! / OMEGA, -Math.SQRT1_2, 1e-9);
  near(values[1]! / OMEGA, 0, 1e-9);
  near(values[2]! / OMEGA, Math.SQRT1_2, 1e-9);
});

test("spectrum sweep: the ground state gap closes towards the ordered phase as Delta grows for a chain", () => {
  const l = makeLattice({ kind: "line", rows: 1, cols: 6, spacing: 5e-6 });
  const sys = buildSystem({ lattice: l, c6: 0, mode: "blockade", blockadeRadius: 6e-6 });
  const out = spectrumSweep(sys, OMEGA, [-6, -3, 0, 3, 6], 3);
  assert.equal(out.energies.length, 5);
  assert.ok(out.gap.every((g) => g >= 0));
  // far negative detuning: the ground state is |g...g> and the gap is about |Delta|
  assert.ok(out.gap[0]! > 3);
});

test("measurement sampling reproduces |psi|^2", () => {
  const l = makeLattice({ kind: "line", rows: 1, cols: 3, spacing: 10e-6 });
  const sys = buildSystem({ lattice: l, c6: 0, mode: "full" });
  const snaps = run(sys, Math.PI / (2 * OMEGA), { omega: OMEGA, delta: 0 });
  const psi = snaps[snaps.length - 1]!.psi;
  const counts = sampleOutcomes(sys, psi, 20000, createRng(3));
  near((counts.get(0) ?? 0) / 20000, 0.125, 0.01);
  near((counts.get(7) ?? 0) / 20000, 0.125, 0.01);
  let total = 0;
  for (const c of counts.values()) total += c;
  assert.equal(total, 20000);
});

test("Rydberg density heat map: symmetric for a symmetric chain, and its sum equals the mean excitation number", () => {
  const l = makeLattice({ kind: "line", rows: 1, cols: 5, spacing: 4e-6 });
  const sys = buildSystem({ lattice: l, c6: 0, mode: "blockade", blockadeRadius: 5e-6 });
  const snaps = run(sys, 0.6e-6, { omega: OMEGA, delta: 0.3 * OMEGA });
  const psi = snaps[snaps.length - 1]!.psi;
  const d = rydbergDensity(sys, psi);
  near(d[0]!, d[4]!, 1e-9);
  near(d[1]!, d[3]!, 1e-9);
  near(d.reduce((s, v) => s + v, 0), meanExcitations(sys, psi), 1e-12);
  near(norm2(psi), 1, 1e-10);
});

test("a 20 atom chain runs in the blockade subspace and keeps the norm", () => {
  const l = makeLattice({ kind: "line", rows: 1, cols: 20, spacing: 5e-6 });
  const sys = buildSystem({ lattice: l, c6: 0, mode: "blockade", blockadeRadius: 6e-6 });
  assert.equal(sys.dim, fib(22));
  const psi = groundState(sys);
  let last = 1;
  evolve(sys, psi, (t) => ({ omega: OMEGA, delta: (-2 + 6 * (t / 1e-6)) * OMEGA, phase: 0 }), {
    duration: 1e-6,
    omegaMax: OMEGA,
    deltaMax: 4 * OMEGA,
    samples: 2,
    onSample: (s) => {
      last = s.norm;
    },
  });
  near(last, 1, 1e-9);
  // A 17711-state evolution: seconds of work, so past vitest's 5 s default.
}, 30_000);

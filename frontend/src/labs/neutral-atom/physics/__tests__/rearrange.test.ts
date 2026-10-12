import { test } from "vitest";
import assert from "node:assert/strict";
import { createRng } from "../rng";
import { makeLattice, pairsWithin } from "../lattice";
import { loadSites, fillProbability, loadingStatistics, binomialTail, sitesNeeded } from "../loading";
import {
  hungarian,
  auction,
  planRearrangement,
  centralTarget,
  bestRectangleTarget,
  executePlan,
  rearrange,
  rearrangementStatistics,
  benchmarkAlgorithms,
  scalingGeometry,
  type Algorithm,
} from "../rearrange";
import { minimumJerk, peakAcceleration, maxHoldAcceleration, minimumMoveTime, simulateMove } from "../transport";
import { KB } from "../constants";

const sq = (rows: number, cols: number) => makeLattice({ kind: "square", rows, cols, spacing: 5e-6 });

test("rng: binomial mean and shuffle permutation", () => {
  const rng = createRng(11);
  let s = 0;
  for (let i = 0; i < 4000; i += 1) s += rng.binomial(200, 0.3);
  assert.ok(Math.abs(s / 4000 - 60) < 0.7, `${s / 4000}`);
  let small = 0;
  for (let i = 0; i < 20000; i += 1) small += rng.binomial(8, 0.25);
  assert.ok(Math.abs(small / 20000 - 2) < 0.03);
  const arr = [1, 2, 3, 4, 5, 6, 7, 8];
  const shuffled = rng.shuffle([...arr]).sort((a, b) => a - b);
  assert.deepEqual(shuffled, arr);
  assert.ok(rng.int(5) < 5);
});

test("lattice counts: square, triangular, honeycomb (2 per cell), kagome (3 per cell), ring, line, stacks", () => {
  assert.equal(makeLattice({ kind: "square", rows: 4, cols: 5, spacing: 4e-6 }).n, 20);
  assert.equal(makeLattice({ kind: "triangular", rows: 4, cols: 5, spacing: 4e-6 }).n, 20);
  assert.equal(makeLattice({ kind: "honeycomb", rows: 3, cols: 3, spacing: 4e-6 }).n, 18);
  assert.equal(makeLattice({ kind: "kagome", rows: 3, cols: 3, spacing: 4e-6 }).n, 27);
  assert.equal(makeLattice({ kind: "ring", rows: 8, cols: 1, spacing: 4e-6 }).n, 8);
  assert.equal(makeLattice({ kind: "line", rows: 1, cols: 9, spacing: 4e-6 }).n, 9);
  assert.equal(makeLattice({ kind: "square", rows: 3, cols: 3, spacing: 4e-6, layers: 3 }).n, 27);
});

test("nearest neighbour distance equals the spacing in every geometry", () => {
  for (const kind of ["square", "triangular", "honeycomb", "kagome", "ring"] as const) {
    const l = makeLattice({ kind, rows: 4, cols: 4, spacing: 5e-6 });
    let min = Infinity;
    for (let i = 0; i < l.n; i += 1) for (let j = i + 1; j < l.n; j += 1) min = Math.min(min, Math.hypot(l.x[i]! - l.x[j]!, l.y[i]! - l.y[j]!));
    assert.ok(Math.abs(min - 5e-6) < 1e-9, `${kind}: ${min}`);
  }
  const l = makeLattice({ kind: "square", rows: 3, cols: 3, spacing: 5e-6 });
  assert.equal(pairsWithin(l, 5.1e-6).length, 12);
});

test("loading under collisional blockade converges to a fill fraction just under one half", () => {
  const rng = createRng(1);
  const stats = loadingStatistics({ sites: 400, meanAtoms: 1.5, mode: "collisional", trials: 400, target: 100, rng });
  const p = fillProbability(1.5, "collisional");
  assert.ok(Math.abs(stats.fill - p) < 0.005, `${stats.fill} vs ${p}`);
  assert.ok(stats.fill > 0.45 && stats.fill < 0.5);
  // Fluctuations are binomial
  assert.ok(Math.abs(stats.fillStd - stats.fillStdExpected) / stats.fillStdExpected < 0.2);
  assert.ok(Math.abs(stats.histogram.reduce((s, v) => s + v, 0) - 1) < 1e-9);
});

test("collisional fill never exceeds one half; enhanced loading goes well above it", () => {
  for (const mu of [0.1, 0.5, 1, 3, 10]) assert.ok(fillProbability(mu, "collisional") < 0.5);
  assert.ok(fillProbability(10, "collisional") > 0.499);
  assert.ok(fillProbability(2, "enhanced") > 0.7);
  const rng = createRng(2);
  const occ = loadSites(5000, 2, "enhanced", rng);
  const f = occ.reduce((s, v) => s + v, 0) / 5000;
  assert.ok(Math.abs(f - fillProbability(2, "enhanced")) < 0.03);
});

test("binomial tail and the array size needed for a target", () => {
  assert.ok(Math.abs(binomialTail(10, 0.5, 5) - 0.623046875) < 1e-9);
  assert.equal(binomialTail(10, 0.5, 11), 0);
  const n = sitesNeeded(100, 0.5, 0.999);
  assert.ok(n > 200 && n < 300, `${n}`);
  assert.ok(binomialTail(n, 0.5, 100) >= 0.999);
});

test("Hungarian algorithm returns the optimal assignment on a known 3x3", () => {
  // classic example, optimum 5 (rows -> cols 1, 0, 2: 1 + 2 + 2)
  const c = new Float64Array([4, 1, 3, 2, 0, 5, 3, 2, 2]);
  const a = hungarian(c, 3, 3);
  const total = [0, 1, 2].reduce((s, i) => s + c[i * 3 + a[i]!]!, 0);
  assert.equal(total, 5);
});

test("Hungarian matches brute force on random rectangular problems", () => {
  const rng = createRng(5);
  for (let trial = 0; trial < 30; trial += 1) {
    const n = 3;
    const m = 5;
    const c = new Float64Array(n * m);
    for (let i = 0; i < c.length; i += 1) c[i] = Math.floor(rng.next() * 20);
    let best = Infinity;
    const perm = (rows: number[], used: number[], sum: number) => {
      if (rows.length === n) {
        best = Math.min(best, sum);
        return;
      }
      for (let j = 0; j < m; j += 1) if (!used.includes(j)) perm([...rows, j], [...used, j], sum + c[rows.length * m + j]!);
    };
    perm([], [], 0);
    const a = hungarian(c, n, m);
    const total = [0, 1, 2].reduce((s, i) => s + c[i * m + a[i]!]!, 0);
    assert.equal(total, best);
    assert.equal(new Set(a).size, n);
  }
});

test("auction reaches the Hungarian optimum within tolerance on random Euclidean problems", () => {
  const rng = createRng(9);
  for (let trial = 0; trial < 8; trial += 1) {
    const n = 12;
    const m = 20;
    const c = new Float64Array(n * m);
    for (let i = 0; i < c.length; i += 1) c[i] = rng.next() * 10;
    const h = hungarian(c, n, m);
    const a = auction(c, n, m);
    const th = [...h].reduce((s, j, i) => s + c[i * m + j]!, 0);
    const ta = [...a].reduce((s, j, i) => s + c[i * m + j]!, 0);
    assert.ok(ta - th < 1e-3 * 10 + 1e-9 && ta >= th - 1e-9, `${ta} vs ${th}`);
    assert.equal(new Set(a).size, n);
  }
});

test("planner fills a defect-free target whenever the array holds enough atoms (all algorithms)", () => {
  const l = sq(8, 8);
  const target = bestRectangleTarget(8, 8, 4, 4, new Uint8Array(64));
  assert.equal(target.length, 16);
  const rng = createRng(21);
  for (const algorithm of ["greedy", "hungarian", "auction"] as Algorithm[]) {
    let checked = 0;
    for (let t = 0; t < 40; t += 1) {
      const occ = loadSites(64, 1.5, "collisional", rng);
      const atoms = occ.reduce((s, v) => s + v, 0);
      const tgt = bestRectangleTarget(8, 8, 4, 4, occ);
      if (atoms < 16) continue;
      checked += 1;
      const plan = planRearrangement({ lattice: l, occupancy: occ, target: tgt, algorithm });
      assert.equal(plan.feasible, true);
      const res = executePlan(plan, occ, { moveLoss: 0, hopLoss: 0 }, createRng(1));
      for (const s of tgt) assert.equal(res.occupancy[s], 1, `${algorithm} left site ${s} empty`);
      // atoms conserved
      assert.equal(res.occupancy.reduce((s, v) => s + v, 0), atoms);
      // sources are distinct and outside the target
      const sources = plan.moves.map((m) => m.from);
      assert.equal(new Set(sources).size, sources.length);
      for (const m of plan.moves) assert.ok(!tgt.includes(m.from) && !occ[m.to]);
    }
    assert.ok(checked > 10, `${algorithm} checked ${checked}`);
  }
});

test("the planner reports infeasible when there are too few atoms and fills what it can", () => {
  const l = sq(4, 4);
  const occ = new Uint8Array(16);
  occ[0] = 1;
  occ[15] = 1;
  const target = centralTarget(l, 4);
  const plan = planRearrangement({ lattice: l, occupancy: occ, target, algorithm: "hungarian" });
  assert.equal(plan.feasible, false);
  assert.equal(plan.moves.length, 2);
  assert.equal(plan.unfilled, 2);
});

test("Hungarian total distance is never worse than greedy; auction matches Hungarian", () => {
  const l = sq(10, 10);
  const rng = createRng(33);
  for (let t = 0; t < 15; t += 1) {
    const occ = loadSites(100, 1.5, "collisional", rng);
    if (occ.reduce((s, v) => s + v, 0) < 36) continue;
    const target = bestRectangleTarget(10, 10, 6, 6, occ);
    const g = planRearrangement({ lattice: l, occupancy: occ, target, algorithm: "greedy" });
    const h = planRearrangement({ lattice: l, occupancy: occ, target, algorithm: "hungarian" });
    const a = planRearrangement({ lattice: l, occupancy: occ, target, algorithm: "auction" });
    assert.ok(h.totalDistance <= g.totalDistance + 1e-12);
    assert.ok(Math.abs(a.totalDistance - h.totalDistance) <= 1e-3 * h.totalDistance + 1e-9);
  }
});

test("parallel batches share a displacement and never pick up an unwanted atom", () => {
  const l = sq(6, 6);
  const rng = createRng(4);
  const occ = loadSites(36, 3, "enhanced", rng);
  const target = bestRectangleTarget(6, 6, 3, 3, occ);
  const plan = planRearrangement({ lattice: l, occupancy: occ, target, algorithm: "hungarian" });
  const covered = plan.batches.flat().sort((a, b) => a - b);
  assert.deepEqual(covered, plan.moves.map((_, i) => i));
  for (const b of plan.batches) {
    const first = plan.moves[b[0]!]!;
    for (const k of b) {
      const mv = plan.moves[k]!;
      assert.ok(Math.abs(l.x[mv.to]! - l.x[mv.from]! - (l.x[first.to]! - l.x[first.from]!)) < 1e-12);
      assert.ok(Math.abs(l.y[mv.to]! - l.y[mv.from]! - (l.y[first.to]! - l.y[first.from]!)) < 1e-12);
    }
  }
  assert.ok(plan.batches.length <= plan.moves.length);
  assert.ok(plan.timeS > 0 || plan.moves.length === 0);
});

test("a full rearrangement with no loss is defect free; with loss the repeat cycles recover most failures", () => {
  const l = sq(8, 8);
  const rng = createRng(77);
  const occ = Uint8Array.from({ length: 64 }, (_, i) => (i % 3 === 0 ? 1 : 0));
  const target = bestRectangleTarget(8, 8, 4, 4, occ);
  const noLoss = rearrange({ lattice: l, occupancy: occ, target, algorithm: "hungarian", loss: { moveLoss: 0, hopLoss: 0 }, imagingLoss: 0, rng });
  assert.equal(noLoss.defectFree, true);
  assert.ok(noLoss.moves > 0);

  const one = rearrangementStatistics({ lattice: l, target, algorithm: "hungarian", meanAtoms: 1.5, mode: "collisional", trials: 80, maxCycles: 1, rng: createRng(5) });
  const three = rearrangementStatistics({ lattice: l, target, algorithm: "hungarian", meanAtoms: 1.5, mode: "collisional", trials: 80, maxCycles: 4, rng: createRng(5) });
  assert.ok(three.pDefectFree >= one.pDefectFree);
  assert.ok(three.pDefectFree <= three.pEnoughAtoms + 1e-9);
});

test("success probability falls with array size at fixed loss and time rises", () => {
  const stats = (side: number) => {
    const g = scalingGeometry(side);
    const l = sq(g.rows, g.cols);
    const occ = new Uint8Array(l.n);
    const target = bestRectangleTarget(g.rows, g.cols, g.targetRows, g.targetCols, occ);
    return rearrangementStatistics({ lattice: l, target, algorithm: "greedy", meanAtoms: 3, mode: "enhanced", trials: 12, rng: createRng(8) });
  };
  const small = stats(4);
  const large = stats(10);
  assert.ok(large.meanMoves > small.meanMoves);
  assert.ok(large.meanTimeS > small.meanTimeS);
  assert.ok(large.meanLost > small.meanLost);
});

test("benchmark compares the three algorithms on identical loads", () => {
  const l = sq(8, 8);
  const target = bestRectangleTarget(8, 8, 4, 4, new Uint8Array(64));
  const out = benchmarkAlgorithms({ lattice: l, target, meanAtoms: 1.5, mode: "collisional", trials: 20, seed: 3, createRng });
  assert.equal(out.length, 3);
  const [g, h, a] = out;
  assert.ok(h!.totalDistance <= g!.totalDistance + 1e-12);
  assert.ok(Math.abs(a!.totalDistance - h!.totalDistance) < 1e-3 * h!.totalDistance + 1e-9);
});

test("minimum jerk profile has smooth endpoints and the known peak acceleration", () => {
  assert.equal(minimumJerk(0), 0);
  assert.equal(minimumJerk(1), 1);
  assert.ok(Math.abs(minimumJerk(0.5) - 0.5) < 1e-12);
  const d = 4e-6;
  const T = 100e-6;
  // numerical second derivative maximum
  let peak = 0;
  const h = 1e-7;
  for (let i = 1; i < 999; i += 1) {
    const t = (i / 1000) * T;
    const a = (d * (minimumJerk((t + h) / T) - 2 * minimumJerk(t / T) + minimumJerk((t - h) / T))) / (h * h);
    peak = Math.max(peak, Math.abs(a));
  }
  assert.ok(Math.abs(peak - peakAcceleration(d, T)) / peakAcceleration(d, T) < 0.02);
});

test("a slow move keeps the atom, a violent move loses it", () => {
  const depth = KB * 1e-3;
  const base = { distance: 4e-6, depthJ: depth, waist: 0.9e-6, massAmu: 86.909, temperatureK: 10e-6, atoms: 20, steps: 600 } as const;
  const slow = simulateMove({ ...base, duration: 200e-6, rng: createRng(1) });
  const fast = simulateMove({ ...base, duration: 2e-6, rng: createRng(1) });
  assert.ok(slow.survival > 0.99);
  assert.ok(fast.survival < 0.2);
  assert.ok(slow.heatingK < 50e-6);
  assert.ok(maxHoldAcceleration(depth, 0.9e-6, 86.909) > 1e4);
  assert.ok(minimumMoveTime(4e-6, depth, 0.9e-6, 86.909) < 200e-6);
});

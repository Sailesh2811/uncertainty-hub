/**
 * Rearrangement of a stochastically loaded array into a defect-free target.
 *
 * After loading, an image tells which sites hold an atom. A planner assigns
 * each empty target site a source atom from the reservoir (the occupied sites
 * outside the target). Atoms already inside the target stay put. The moves
 * are carried out by AOD tweezers: one row tone and one column tone select
 * the atoms at their intersections, so a batch of moves with the same
 * displacement can run in parallel as long as the selected row and column
 * set does not pick up an unwanted atom.
 *
 * SIMPLIFIED MODEL, and the panel says so: moves are straight lines in the
 * plane of the array (the AOD pair moves both axes at once, so the time of a
 * move is set by the larger of the two displacements); an atom that is in the
 * way of a path is assumed to be passed through a lane between sites, which
 * costs no extra time; loss per move is a constant plus a term per spacing
 * travelled. References: Endres et al., Science 354, 1024 (2016); Barredo et
 * al., Science 354, 1021 (2016); Kim et al., Nat. Commun. 10, 1 (2019); Tian
 * et al., Phys. Rev. Applied 19, 034048 (2023) for GPU-scale planners.
 */
import type { Lattice } from "./lattice";
import type { Rng } from "./rng";
import { loadSites, type LoadingMode } from "./loading";
import { REARRANGE } from "../config/defaults";

export type Algorithm = "greedy" | "hungarian" | "auction";
export type CostKind = "euclid" | "squared" | "chebyshev";

export type Move = {
  from: number;
  to: number;
  /** Straight-line length, m. */
  distance: number;
  /** Number of lattice spacings travelled, by the larger axis displacement, rounded up. */
  hops: number;
};

export type Plan = {
  algorithm: Algorithm;
  moves: Move[];
  /** Groups of indices into `moves` that run in parallel. */
  batches: number[][];
  totalDistance: number;
  totalHops: number;
  /** Time of the whole plan, s. */
  timeS: number;
  /** Whether every empty target site gets a source. */
  feasible: boolean;
  /** Empty target sites that could not be assigned. */
  unfilled: number;
};

export type PlanParams = {
  hopTimeS: number;
  pickDropS: number;
};

export const DEFAULT_PLAN_PARAMS: PlanParams = { hopTimeS: REARRANGE.hopTimeS, pickDropS: REARRANGE.pickDropS };

/** The `count` sites nearest the centre of the array, as a compact target region. */
export function centralTarget(lattice: Lattice, count: number): number[] {
  const order = Array.from({ length: lattice.n }, (_, i) => i).sort(
    (a, b) =>
      lattice.x[a]! ** 2 + lattice.y[a]! ** 2 + lattice.z[a]! ** 2 - (lattice.x[b]! ** 2 + lattice.y[b]! ** 2 + lattice.z[b]! ** 2) || a - b,
  );
  return order.slice(0, count).sort((a, b) => a - b);
}

/**
 * For a square array stored row by row, the rectangle of targetRows x
 * targetCols with the most atoms already inside it (fewest moves needed).
 */
export function bestRectangleTarget(rows: number, cols: number, targetRows: number, targetCols: number, occupancy: Uint8Array): number[] {
  let best = -1;
  let bestR = 0;
  let bestC = 0;
  for (let r0 = 0; r0 + targetRows <= rows; r0 += 1) {
    for (let c0 = 0; c0 + targetCols <= cols; c0 += 1) {
      let filled = 0;
      for (let r = 0; r < targetRows; r += 1) for (let c = 0; c < targetCols; c += 1) filled += occupancy[(r0 + r) * cols + c0 + c]!;
      // Prefer central rectangles on ties so the reservoir surrounds the target.
      const tie = -Math.abs(r0 - (rows - targetRows) / 2) - Math.abs(c0 - (cols - targetCols) / 2);
      const score = filled * 1000 + tie;
      if (score > best) {
        best = score;
        bestR = r0;
        bestC = c0;
      }
    }
  }
  const out: number[] = [];
  for (let r = 0; r < targetRows; r += 1) for (let c = 0; c < targetCols; c += 1) out.push((bestR + r) * cols + bestC + c);
  return out;
}

function pairCost(l: Lattice, a: number, b: number, kind: CostKind): number {
  if (l.z[a] !== l.z[b]) return 1e18;
  const dx = Math.abs(l.x[a]! - l.x[b]!);
  const dy = Math.abs(l.y[a]! - l.y[b]!);
  if (kind === "chebyshev") return Math.max(dx, dy);
  const d = Math.hypot(dx, dy);
  return kind === "squared" ? d * d : d;
}

/**
 * Hungarian algorithm (Kuhn-Munkres, shortest augmenting paths with
 * potentials) for an n by m cost matrix with n <= m, minimising total cost.
 * Returns, for each row, the assigned column. O(n^2 m).
 */
export function hungarian(cost: Float64Array, n: number, m: number): Int32Array {
  const INF = 1e300;
  const u = new Float64Array(n + 1);
  const v = new Float64Array(m + 1);
  const p = new Int32Array(m + 1);
  const way = new Int32Array(m + 1);
  for (let i = 1; i <= n; i += 1) {
    p[0] = i;
    let j0 = 0;
    const minv = new Float64Array(m + 1).fill(INF);
    const used = new Uint8Array(m + 1);
    do {
      used[j0] = 1;
      const i0 = p[j0]!;
      let delta = INF;
      let j1 = 0;
      for (let j = 1; j <= m; j += 1) {
        if (used[j]) continue;
        const cur = cost[(i0 - 1) * m + (j - 1)]! - u[i0]! - v[j]!;
        if (cur < minv[j]!) {
          minv[j] = cur;
          way[j] = j0;
        }
        if (minv[j]! < delta) {
          delta = minv[j]!;
          j1 = j;
        }
      }
      for (let j = 0; j <= m; j += 1) {
        if (used[j]) {
          u[p[j]!] = u[p[j]!]! + delta;
          v[j] = v[j]! - delta;
        } else minv[j] = minv[j]! - delta;
      }
      j0 = j1;
    } while (p[j0] !== 0);
    do {
      const j1 = way[j0]!;
      p[j0] = p[j1]!;
      j0 = j1;
    } while (j0 !== 0);
  }
  const rowToCol = new Int32Array(n).fill(-1);
  for (let j = 1; j <= m; j += 1) if (p[j]! > 0) rowToCol[p[j]! - 1] = j - 1;
  return rowToCol;
}

/**
 * Auction algorithm (Bertsekas) with epsilon scaling. Persons are the rows
 * and bid for columns; an asymmetric n by m problem is made square by adding
 * m - n dummy persons with zero cost, so the usual optimality guarantee
 * holds: the result is within n * epsilonFinal of the optimum.
 */
export function auction(cost: Float64Array, n: number, m: number, relativeTolerance = 1e-6): Int32Array {
  let cmax = 0;
  for (let i = 0; i < n * m; i += 1) if (cost[i]! < 1e17 && cost[i]! > cmax) cmax = cost[i]!;
  if (cmax === 0) cmax = 1;
  const benefit = (i: number, j: number) => (i < n ? -cost[i * m + j]! / cmax : 0);
  const prices = new Float64Array(m);
  const owner = new Int32Array(m).fill(-1);
  const assigned = new Int32Array(m).fill(-1);
  const epsFinal = relativeTolerance / m;
  let eps = 1;
  for (;;) {
    owner.fill(-1);
    assigned.fill(-1);
    const queue: number[] = [];
    for (let i = m - 1; i >= 0; i -= 1) queue.push(i);
    while (queue.length > 0) {
      const i = queue.pop()!;
      let best = -Infinity;
      let second = -Infinity;
      let bestJ = -1;
      for (let j = 0; j < m; j += 1) {
        const value = benefit(i, j) - prices[j]!;
        if (value > best) {
          second = best;
          best = value;
          bestJ = j;
        } else if (value > second) second = value;
      }
      if (second === -Infinity) second = best;
      prices[bestJ] = prices[bestJ]! + (best - second) + eps;
      const prev = owner[bestJ]!;
      owner[bestJ] = i;
      assigned[i] = bestJ;
      if (prev >= 0) {
        assigned[prev] = -1;
        queue.push(prev);
      }
    }
    if (eps <= epsFinal) break;
    eps = Math.max(epsFinal, eps / 5);
  }
  const out = new Int32Array(n);
  for (let i = 0; i < n; i += 1) out[i] = assigned[i]!;
  return out;
}

function greedyAssign(cost: Float64Array, n: number, m: number): Int32Array {
  const pairs = new Uint32Array(n * m);
  for (let k = 0; k < n * m; k += 1) pairs[k] = k;
  const sorted = Array.from(pairs).sort((a, b) => cost[a]! - cost[b]! || a - b);
  const rowToCol = new Int32Array(n).fill(-1);
  const colUsed = new Uint8Array(m);
  let left = n;
  for (const k of sorted) {
    const i = Math.floor(k / m);
    const j = k % m;
    if (rowToCol[i]! >= 0 || colUsed[j]) continue;
    rowToCol[i] = j;
    colUsed[j] = 1;
    left -= 1;
    if (left === 0) break;
  }
  return rowToCol;
}

function sameDisplacement(l: Lattice, a: Move, b: Move): boolean {
  const tol = l.spacing * 1e-6;
  return (
    Math.abs(l.x[a.to]! - l.x[a.from]! - (l.x[b.to]! - l.x[b.from]!)) < tol &&
    Math.abs(l.y[a.to]! - l.y[a.from]! - (l.y[b.to]! - l.y[b.from]!)) < tol
  );
}

/**
 * Groups moves into parallel AOD batches: same displacement, and the rows
 * and columns used must not select any occupied site that is not itself a
 * source in the batch.
 */
export function batchMoves(l: Lattice, moves: Move[], occupancy: Uint8Array): number[][] {
  const quant = l.spacing / 8;
  const keyX = (i: number) => Math.round(l.x[i]! / quant);
  const keyY = (i: number) => Math.round(l.y[i]! / quant);
  const byKey = new Map<string, number>();
  for (let i = 0; i < l.n; i += 1) byKey.set(`${keyX(i)},${keyY(i)},${l.z[i]}`, i);
  const batches: { members: number[]; rows: Set<number>; cols: Set<number>; z: number }[] = [];
  const order = moves.map((_, i) => i);
  for (const idx of order) {
    const mv = moves[idx]!;
    let placed = false;
    for (const b of batches) {
      if (l.z[mv.from] !== b.z) continue;
      if (!sameDisplacement(l, moves[b.members[0]!]!, mv)) continue;
      const rows = new Set(b.rows).add(keyY(mv.from));
      const cols = new Set(b.cols).add(keyX(mv.from));
      const sources = new Set(b.members.map((k) => moves[k]!.from));
      sources.add(mv.from);
      let clash = false;
      for (const r of rows) {
        for (const c of cols) {
          const site = byKey.get(`${c},${r},${b.z}`);
          if (site !== undefined && occupancy[site] && !sources.has(site)) {
            clash = true;
            break;
          }
        }
        if (clash) break;
      }
      if (!clash) {
        b.members.push(idx);
        b.rows = rows;
        b.cols = cols;
        placed = true;
        break;
      }
    }
    if (!placed) batches.push({ members: [idx], rows: new Set([keyY(mv.from)]), cols: new Set([keyX(mv.from)]), z: l.z[mv.from]! });
  }
  return batches.map((b) => b.members);
}

/** Plans the moves that fill the target from the reservoir. */
export function planRearrangement(args: {
  lattice: Lattice;
  occupancy: Uint8Array;
  target: number[];
  algorithm: Algorithm;
  cost?: CostKind;
  params?: PlanParams;
}): Plan {
  const { lattice: l, occupancy, target, algorithm } = args;
  const kind = args.cost ?? "euclid";
  const params = args.params ?? DEFAULT_PLAN_PARAMS;
  const inTarget = new Uint8Array(l.n);
  for (const t of target) inTarget[t] = 1;
  const empty = target.filter((t) => !occupancy[t]);
  const reservoir: number[] = [];
  for (let i = 0; i < l.n; i += 1) if (occupancy[i] && !inTarget[i]) reservoir.push(i);

  const need = empty.length;
  const usable = Math.min(need, reservoir.length);
  const moves: Move[] = [];
  let unfilled = need;
  if (need > 0 && reservoir.length > 0) {
    // When there are too few atoms, fill the targets nearest the reservoir first.
    let rows = empty;
    if (reservoir.length < need) {
      const nearest = (t: number) => Math.min(...reservoir.map((s) => pairCost(l, s, t, "euclid")));
      rows = [...empty].sort((a, b) => nearest(a) - nearest(b)).slice(0, usable);
    }
    const n = rows.length;
    const m = reservoir.length;
    const cost = new Float64Array(n * m);
    for (let i = 0; i < n; i += 1) for (let j = 0; j < m; j += 1) cost[i * m + j] = pairCost(l, reservoir[j]!, rows[i]!, kind);
    const assignment = algorithm === "greedy" ? greedyAssign(cost, n, m) : algorithm === "hungarian" ? hungarian(cost, n, m) : auction(cost, n, m);
    for (let i = 0; i < n; i += 1) {
      const j = assignment[i]!;
      if (j < 0) continue;
      const from = reservoir[j]!;
      const to = rows[i]!;
      const dx = Math.abs(l.x[from]! - l.x[to]!);
      const dy = Math.abs(l.y[from]! - l.y[to]!);
      moves.push({ from, to, distance: Math.hypot(dx, dy), hops: Math.max(1, Math.ceil(Math.max(dx, dy) / l.spacing - 1e-9)) });
    }
    unfilled = need - moves.length;
  }
  const batches = batchMoves(l, moves, occupancy);
  let timeS = 0;
  for (const b of batches) {
    let longest = 0;
    for (const k of b) longest = Math.max(longest, moves[k]!.hops);
    timeS += params.pickDropS + longest * params.hopTimeS;
  }
  return {
    algorithm,
    moves,
    batches,
    totalDistance: moves.reduce((s, mv) => s + mv.distance, 0),
    totalHops: moves.reduce((s, mv) => s + mv.hops, 0),
    timeS,
    feasible: unfilled === 0,
    unfilled,
  };
}

export type LossParams = { moveLoss: number; hopLoss: number };
export const DEFAULT_LOSS: LossParams = { moveLoss: REARRANGE.moveLoss, hopLoss: REARRANGE.hopLoss };

/** Carries out a plan with per-move loss. Returns the new occupancy and how many atoms were lost. */
export function executePlan(plan: Plan, occupancy: Uint8Array, loss: LossParams, rng: Rng): { occupancy: Uint8Array; lost: number } {
  const out = Uint8Array.from(occupancy);
  let lost = 0;
  for (const mv of plan.moves) {
    out[mv.from] = 0;
    const p = loss.moveLoss + loss.hopLoss * mv.hops;
    if (rng.next() < p) lost += 1;
    else out[mv.to] = 1;
  }
  return { occupancy: out, lost };
}

export type RunResult = {
  /** Final occupancy. */
  occupancy: Uint8Array;
  defectFree: boolean;
  fillTarget: number;
  cycles: number;
  moves: number;
  batches: number;
  hops: number;
  timeS: number;
  lost: number;
};

/**
 * Image, plan and move, repeating until the target is full or the move rounds
 * run out. Every round starts with an image, and the last image is also the
 * check that the array is defect-free, so it costs its imaging loss like the
 * others: a large target is unlikely to survive an image without losing an
 * atom.
 */
export function rearrange(args: {
  lattice: Lattice;
  occupancy: Uint8Array;
  target: number[];
  algorithm: Algorithm;
  cost?: CostKind;
  loss?: LossParams;
  imagingLoss?: number;
  imageTimeS?: number;
  /** Rounds of planning and moving allowed after the first image. */
  maxCycles?: number;
  params?: PlanParams;
  rng: Rng;
}): RunResult {
  const loss = args.loss ?? DEFAULT_LOSS;
  const imagingLoss = args.imagingLoss ?? REARRANGE.imagingLoss;
  const imageTime = args.imageTimeS ?? REARRANGE.imageTimeS;
  const maxCycles = args.maxCycles ?? REARRANGE.maxCycles;
  let occ: Uint8Array = Uint8Array.from(args.occupancy);
  let moves = 0;
  let batches = 0;
  let hops = 0;
  let time = 0;
  let lost = 0;
  let cycles = 0;
  const filled = () => args.target.reduce((s, t) => s + occ[t]!, 0);
  for (;;) {
    // Image the array.
    time += imageTime;
    for (let i = 0; i < occ.length; i += 1) {
      if (occ[i] && args.rng.next() < imagingLoss) {
        occ[i] = 0;
        lost += 1;
      }
    }
    if (filled() === args.target.length || cycles >= maxCycles) break;
    const plan = planRearrangement({
      lattice: args.lattice,
      occupancy: occ,
      target: args.target,
      algorithm: args.algorithm,
      ...(args.cost ? { cost: args.cost } : {}),
      ...(args.params ? { params: args.params } : {}),
    });
    if (plan.moves.length === 0) break;
    const res = executePlan(plan, occ, loss, args.rng);
    occ = res.occupancy;
    lost += res.lost;
    moves += plan.moves.length;
    batches += plan.batches.length;
    hops += plan.totalHops;
    time += plan.timeS;
    cycles += 1;
  }
  const fill = filled();
  return { occupancy: occ, defectFree: fill === args.target.length, fillTarget: fill / Math.max(1, args.target.length), cycles, moves, batches, hops, timeS: time, lost };
}

export type RearrangeStats = {
  algorithm: Algorithm;
  trials: number;
  /** Fraction of trials with a fully filled target. */
  pDefectFree: number;
  /** Probability that loading provided enough atoms at all. */
  pEnoughAtoms: number;
  meanFillTarget: number;
  meanMoves: number;
  meanBatches: number;
  meanTimeS: number;
  meanLost: number;
};

/** Monte Carlo of loading plus rearrangement on one array and target. */
export function rearrangementStatistics(args: {
  lattice: Lattice;
  target: number[];
  algorithm: Algorithm;
  meanAtoms: number;
  mode: LoadingMode;
  trials: number;
  cost?: CostKind;
  loss?: LossParams;
  imagingLoss?: number;
  maxCycles?: number;
  rng: Rng;
  /** Called with the fraction complete, for progress bars. */
  progress?: (fraction: number) => void;
}): RearrangeStats {
  let ok = 0;
  let enough = 0;
  let fill = 0;
  let moves = 0;
  let batches = 0;
  let time = 0;
  let lost = 0;
  for (let t = 0; t < args.trials; t += 1) {
    const occ = loadSites(args.lattice.n, args.meanAtoms, args.mode, args.rng);
    let atoms = 0;
    for (let i = 0; i < occ.length; i += 1) atoms += occ[i]!;
    if (atoms >= args.target.length) enough += 1;
    const r = rearrange({
      lattice: args.lattice,
      occupancy: occ,
      target: args.target,
      algorithm: args.algorithm,
      ...(args.cost ? { cost: args.cost } : {}),
      ...(args.loss ? { loss: args.loss } : {}),
      ...(args.imagingLoss !== undefined ? { imagingLoss: args.imagingLoss } : {}),
      ...(args.maxCycles !== undefined ? { maxCycles: args.maxCycles } : {}),
      rng: args.rng,
    });
    if (r.defectFree) ok += 1;
    fill += r.fillTarget;
    moves += r.moves;
    batches += r.batches;
    time += r.timeS;
    lost += r.lost;
    if (args.progress && t % 4 === 0) args.progress(t / args.trials);
  }
  const n = args.trials;
  return {
    algorithm: args.algorithm,
    trials: n,
    pDefectFree: ok / n,
    pEnoughAtoms: enough / n,
    meanFillTarget: fill / n,
    meanMoves: moves / n,
    meanBatches: batches / n,
    meanTimeS: time / n,
    meanLost: lost / n,
  };
}

/** Same random loads, every algorithm: moves, batches, time and success side by side. */
export function benchmarkAlgorithms(args: {
  lattice: Lattice;
  target: number[];
  meanAtoms: number;
  mode: LoadingMode;
  trials: number;
  seed: number;
  createRng: (seed: number) => Rng;
  cost?: CostKind;
}): (RearrangeStats & { totalDistance: number })[] {
  const algos: Algorithm[] = ["greedy", "hungarian", "auction"];
  return algos.map((algorithm) => {
    const stats = rearrangementStatistics({
      lattice: args.lattice,
      target: args.target,
      algorithm,
      meanAtoms: args.meanAtoms,
      mode: args.mode,
      trials: args.trials,
      ...(args.cost ? { cost: args.cost } : {}),
      rng: args.createRng(args.seed),
    });
    // Total distance of the first-pass plan over the same loads.
    const rng = args.createRng(args.seed);
    let dist = 0;
    for (let t = 0; t < args.trials; t += 1) {
      const occ = loadSites(args.lattice.n, args.meanAtoms, args.mode, rng);
      dist += planRearrangement({ lattice: args.lattice, occupancy: occ, target: args.target, algorithm, ...(args.cost ? { cost: args.cost } : {}) }).totalDistance;
    }
    return { ...stats, totalDistance: dist / args.trials };
  });
}

/** Array and target sizes for a scaling sweep: an n by n target in a roughly 2.4x larger array. */
export function scalingGeometry(targetSide: number): { rows: number; cols: number; targetRows: number; targetCols: number } {
  const side = Math.ceil(targetSide * Math.sqrt(2.4));
  return { rows: side, cols: side, targetRows: targetSide, targetCols: targetSide };
}

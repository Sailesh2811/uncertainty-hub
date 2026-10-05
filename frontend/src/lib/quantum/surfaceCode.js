// Rotated surface code, an exact minimum-weight matching decoder, and the
// code-capacity threshold. Shared by components/projects/SurfaceCodeLab.jsx
// and the project brief, and pinned by surfaceCode.test.js.
//
// CONVENTION — the lab, the tests and the Python in the brief all use it:
//
//   * Data qubit q sits at row r = floor(q / d), column c = q % d.
//   * We track X errors only, so the Z-type stabilizers are the ones that
//     fire. The X-type stabilizers are built too, because they are what makes
//     the logical-failure test meaningful (see below) and because the qubit
//     count needs them. Z errors are the mirror image of everything here.
//   * Z-stabilizers: interior weight-4 faces centred at (r + 0.5, c + 0.5)
//     for every 0 <= r, c <= d-2 with r + c even, plus weight-2 faces along
//     the top edge (c odd) and the bottom edge (c even).
//   * Consequence, and the reason the picture works: every qubit in column 0
//     or column d-1 has exactly one Z owner, and every other qubit has two.
//     Those two columns are where an X chain can stop without lighting
//     anything, so they are the two Z boundaries, and a logical X error is a
//     chain that runs left to right.
//   * X_L is row 0 (weight d). Z_L is column 0. A residual X operator has
//     zero syndrome, so it is a product of X-stabilizers, possibly times X_L;
//     Z_L has even overlap with every X-stabilizer and odd overlap with X_L,
//     so the parity of |residual ∩ Z_L| is exactly "did the logical qubit
//     flip". That invariant is checked in the test rather than asserted here.

export const DISTANCES = [3, 5, 7]

// Above this many lit stabilizers the exact subset DP would take longer than
// a frame, so the sweep falls back to greedy matching. In practice this never
// fires below p = 0.15: the test measures how often it does.
export const MAX_EXACT_DEFECTS = 14

export function buildSurfaceCode(d) {
  const dq = (r, c) => r * d + c
  const nData = d * d

  const stabs = [] // Z-type: { qubits, pos: [y, x], weight, kind }
  for (let r = 0; r < d - 1; r++) {
    for (let c = 0; c < d - 1; c++) {
      if ((r + c) % 2 === 0) {
        stabs.push({
          qubits: [dq(r, c), dq(r, c + 1), dq(r + 1, c), dq(r + 1, c + 1)],
          pos: [r + 0.5, c + 0.5],
          weight: 4,
        })
      }
    }
  }
  for (let c = 1; c < d - 1; c += 2) {
    stabs.push({ qubits: [dq(0, c), dq(0, c + 1)], pos: [-0.5, c + 0.5], weight: 2 })
  }
  for (let c = 0; c < d - 1; c += 2) {
    stabs.push({ qubits: [dq(d - 1, c), dq(d - 1, c + 1)], pos: [d - 0.5, c + 0.5], weight: 2 })
  }

  // X-type faces: the complementary colouring, with weight-2 caps on the left
  // and right edges instead of the top and bottom.
  const xStabs = []
  for (let r = 0; r < d - 1; r++) {
    for (let c = 0; c < d - 1; c++) {
      if ((r + c) % 2 === 1) {
        xStabs.push({
          qubits: [dq(r, c), dq(r, c + 1), dq(r + 1, c), dq(r + 1, c + 1)],
          pos: [r + 0.5, c + 0.5],
          weight: 4,
        })
      }
    }
  }
  for (let r = 0; r < d - 1; r += 2) {
    xStabs.push({ qubits: [dq(r, 0), dq(r + 1, 0)], pos: [r + 0.5, -0.5], weight: 2 })
  }
  for (let r = 1; r < d - 1; r += 2) {
    xStabs.push({ qubits: [dq(r, d - 1), dq(r + 1, d - 1)], pos: [r + 0.5, d - 0.5], weight: 2 })
  }

  const X_L = []
  for (let c = 0; c < d; c++) X_L.push(dq(0, c))
  const Z_L = []
  for (let r = 0; r < d; r++) Z_L.push(dq(r, 0))

  const dataPos = []
  for (let r = 0; r < d; r++) for (let c = 0; c < d; c++) dataPos.push([r, c])

  return {
    d,
    nData,
    nAncilla: stabs.length + xStabs.length,
    stabs,
    xStabs,
    X_L,
    Z_L,
    dataPos,
    dq,
    // 'L' or 'R' for the two Z boundaries; null for a qubit with two owners.
    sideOf: (q) => (q % d === 0 ? 'L' : q % d === d - 1 ? 'R' : null),
  }
}

// Syndrome: 1 for each Z-stabilizer with an odd number of X errors on it.
export function syndromeOf(code, errorSet) {
  return code.stabs.map((s) => s.qubits.reduce((a, q) => a ^ (errorSet.has(q) ? 1 : 0), 0))
}

// Matching graph. A qubit with two Z owners is an edge between them; a qubit
// with one owner is an edge from that stabilizer to the boundary on its side.
export function buildGraph(code) {
  const { stabs, nData } = code
  const stabOf = Array.from({ length: nData }, () => [])
  stabs.forEach((s, i) => s.qubits.forEach((q) => stabOf[q].push(i)))

  const adj = stabs.map(() => [])
  const boundaryEdges = stabs.map(() => []) // { qubit, side }
  for (let q = 0; q < nData; q++) {
    const owners = stabOf[q]
    if (owners.length === 2) {
      adj[owners[0]].push({ to: owners[1], qubit: q })
      adj[owners[1]].push({ to: owners[0], qubit: q })
    } else if (owners.length === 1) {
      boundaryEdges[owners[0]].push({ qubit: q, side: code.sideOf(q) })
    }
  }
  return { stabOf, adj, boundaryEdges }
}

function bfsFrom(graph, n, src) {
  const dist = new Array(n).fill(Infinity)
  const prev = new Array(n).fill(-1)
  const prevQ = new Array(n).fill(-1)
  dist[src] = 0
  const queue = [src]
  let head = 0
  while (head < queue.length) {
    const u = queue[head++]
    for (const { to, qubit } of graph.adj[u]) {
      if (dist[to] === Infinity) {
        dist[to] = dist[u] + 1
        prev[to] = u
        prevQ[to] = qubit
        queue.push(to)
      }
    }
  }
  return { dist, prev, prevQ }
}

function pathQubits(prev, prevQ, src, dst) {
  const qs = []
  let cur = dst
  while (cur !== src && cur !== -1) { qs.push(prevQ[cur]); cur = prev[cur] }
  return qs
}

// Multi-source BFS: each stabilizer's shortest route to whichever boundary is
// nearer, and which boundary that is. Matching a defect to its nearest
// boundary independently is the usual way to handle the two open sides, and
// it is exactly what the subset DP below optimises over.
function boundaryDistances(code, graph) {
  const n = code.stabs.length
  const dist = new Array(n).fill(Infinity)
  const prev = new Array(n).fill(-1)
  const prevQ = new Array(n).fill(-1)
  const termQ = new Array(n).fill(-1)
  const side = new Array(n).fill(null)
  const queue = []
  for (let i = 0; i < n; i++) {
    if (graph.boundaryEdges[i].length > 0) {
      dist[i] = 1
      termQ[i] = graph.boundaryEdges[i][0].qubit
      side[i] = graph.boundaryEdges[i][0].side
      queue.push(i)
    }
  }
  let head = 0
  while (head < queue.length) {
    const u = queue[head++]
    for (const { to, qubit } of graph.adj[u]) {
      if (dist[to] > dist[u] + 1) {
        dist[to] = dist[u] + 1
        prev[to] = u
        prevQ[to] = qubit
        side[to] = side[u]
        queue.push(to)
      }
    }
  }
  return { dist, prev, prevQ, termQ, side }
}

function boundaryPathQubits(bd, stab) {
  const qs = []
  let cur = stab
  while (cur !== -1 && bd.prev[cur] !== -1) { qs.push(bd.prevQ[cur]); cur = bd.prev[cur] }
  if (cur !== -1) qs.push(bd.termQ[cur])
  return qs
}

function toggle(set, q) { if (set.has(q)) set.delete(q); else set.add(q) }

/**
 * Minimum-weight matching of the lit stabilizers, where each defect may pair
 * with another defect or run off to its nearest boundary. Exact by subset DP
 * while the defect count is small; greedy above MAX_EXACT_DEFECTS, which the
 * result flags so nothing quietly claims to be optimal when it is not.
 *
 * Returns the correction qubit set, the matched pairs with the chain each one
 * corrects (for drawing), the total weight, and `exact`.
 */
export function decode(code, graph, syndrome, { maxExact = MAX_EXACT_DEFECTS } = {}) {
  const defects = []
  syndrome.forEach((v, i) => { if (v) defects.push(i) })
  const m = defects.length
  if (m === 0) return { correction: new Set(), matches: [], weight: 0, defects, exact: true }

  const n = code.stabs.length
  const bfs = defects.map((idx) => bfsFrom(graph, n, idx))
  const bd = boundaryDistances(code, graph)
  const pairDist = (a, b) => bfs[a].dist[defects[b]]
  const bDist = (a) => bd.dist[defects[a]]

  const correction = new Set()
  const matches = []
  const addPair = (i, j) => {
    const qs = pathQubits(bfs[i].prev, bfs[i].prevQ, defects[i], defects[j])
    qs.forEach((q) => toggle(correction, q))
    matches.push({ a: defects[i], b: defects[j], qubits: qs, side: null })
  }
  const addBoundary = (i) => {
    const qs = boundaryPathQubits(bd, defects[i])
    qs.forEach((q) => toggle(correction, q))
    matches.push({ a: defects[i], b: null, qubits: qs, side: bd.side[defects[i]] })
  }

  if (m > maxExact) {
    // Greedy: repeatedly take the cheapest available link, boundary included.
    const open = new Set(defects.map((_, i) => i))
    while (open.size) {
      let best = null
      for (const i of open) {
        if (best === null || bDist(i) < best.cost) best = { cost: bDist(i), i, j: null }
        for (const j of open) {
          if (j <= i) continue
          if (pairDist(i, j) < best.cost) best = { cost: pairDist(i, j), i, j }
        }
      }
      if (best.j === null) { addBoundary(best.i); open.delete(best.i) } else { addPair(best.i, best.j); open.delete(best.i); open.delete(best.j) }
    }
    let weight = 0
    matches.forEach((mt) => { weight += mt.qubits.length })
    return { correction, matches, weight, defects, exact: false }
  }

  const FULL = (1 << m) - 1
  const dp = new Array(1 << m).fill(Infinity)
  const choice = new Array(1 << m).fill(null)
  dp[0] = 0
  for (let S = 1; S <= FULL; S++) {
    let i = 0
    while (!((S >> i) & 1)) i++
    const withoutI = S & ~(1 << i)
    if (dp[withoutI] + bDist(i) < dp[S]) { dp[S] = dp[withoutI] + bDist(i); choice[S] = { type: 'b', i } }
    for (let j = i + 1; j < m; j++) {
      if ((S >> j) & 1) {
        const rest = withoutI & ~(1 << j)
        const cost = dp[rest] + pairDist(i, j)
        if (cost < dp[S]) { dp[S] = cost; choice[S] = { type: 'p', i, j } }
      }
    }
  }

  let S = FULL
  while (S) {
    const ch = choice[S]
    if (ch.type === 'b') { addBoundary(ch.i); S &= ~(1 << ch.i) } else { addPair(ch.i, ch.j); S = S & ~(1 << ch.i) & ~(1 << ch.j) }
  }
  return { correction, matches, weight: dp[FULL], defects, exact: true }
}

// The residual (error XOR correction) always has zero syndrome. It flipped the
// logical qubit exactly when it overlaps Z_L an odd number of times.
export function isLogicalFailure(code, errorSet, correction) {
  const zl = new Set(code.Z_L)
  let parity = 0
  errorSet.forEach((q) => { if (zl.has(q)) parity ^= 1 })
  correction.forEach((q) => { if (zl.has(q)) parity ^= 1 })
  return parity === 1
}

export function residualOf(errorSet, correction) {
  const out = new Set(errorSet)
  correction.forEach((q) => { if (out.has(q)) out.delete(q); else out.add(q) })
  return out
}

/**
 * The code distance, found rather than assumed: the lightest X chain with no
 * syndrome that still flips the logical qubit is a shortest route from the
 * left boundary to the right boundary through the matching graph, and its
 * length is the number of qubits it flips. Returns { distance, qubits }.
 */
export function minimalLogical(code, graph) {
  const n = code.stabs.length
  const START = -1
  const dist = new Array(n).fill(Infinity)
  const prev = new Array(n).fill(START)
  const prevQ = new Array(n).fill(-1)
  const queue = []
  for (let i = 0; i < n; i++) {
    for (const e of graph.boundaryEdges[i]) {
      if (e.side === 'L' && dist[i] > 1) { dist[i] = 1; prevQ[i] = e.qubit; queue.push(i) }
    }
  }
  let head = 0
  while (head < queue.length) {
    const u = queue[head++]
    for (const { to, qubit } of graph.adj[u]) {
      if (dist[to] > dist[u] + 1) {
        dist[to] = dist[u] + 1
        prev[to] = u
        prevQ[to] = qubit
        queue.push(to)
      }
    }
  }
  let best = null
  for (let i = 0; i < n; i++) {
    for (const e of graph.boundaryEdges[i]) {
      if (e.side === 'R' && dist[i] < Infinity && (best === null || dist[i] + 1 < best.len)) {
        best = { len: dist[i] + 1, stab: i, exit: e.qubit }
      }
    }
  }
  if (!best) return { distance: Infinity, qubits: [] }
  const qubits = [best.exit]
  let cur = best.stab
  while (cur !== START) { qubits.push(prevQ[cur]); cur = prev[cur] }
  return { distance: qubits.length, qubits }
}

export function codeDistance(d) {
  const code = buildSurfaceCode(d)
  return minimalLogical(code, buildGraph(code)).distance
}

/**
 * Monte-Carlo logical error rate under code-capacity noise: each data qubit
 * takes an independent X error with probability p, the syndrome is read once
 * and perfectly, and the matching decoder gets one shot at it.
 * `rng` returns a float in [0, 1); pass a seeded one to make a run repeatable.
 */
export function logicalErrorRate(d, p, trials, rng = Math.random) {
  const code = buildSurfaceCode(d)
  const graph = buildGraph(code)
  let fails = 0
  let approx = 0
  for (let t = 0; t < trials; t++) {
    const err = new Set()
    for (let q = 0; q < code.nData; q++) if (rng() < p) err.add(q)
    const res = decode(code, graph, syndromeOf(code, err))
    if (!res.exact) approx++
    if (isLogicalFailure(code, err, res.correction)) fails++
  }
  return { rate: fails / trials, trials, approx, stderr: Math.sqrt(Math.max(fails, 1) / trials) / Math.sqrt(trials) }
}

// A low physical rate means very few failures, so a flat trial count leaves
// the interesting end of the curve made of two or three events. Trials are
// bought where they are needed; a trial at p = 1% is also much cheaper,
// because the decoder has almost nothing to match.
export function trialsFor(p, base = 3000) {
  if (p <= 0.02) return base * 10
  if (p <= 0.04) return base * 5
  if (p <= 0.06) return base * 3
  return base
}

/** One sweep: every distance in `ds` at every rate in `ps`. */
export function thresholdSweep(ds, ps, trials = trialsFor, rng = Math.random) {
  const count = typeof trials === 'function' ? trials : () => trials
  const rows = ds.map((d) => ({
    d,
    points: ps.map((p) => ({ p, ...logicalErrorRate(d, p, count(p), rng) })),
  }))
  return { ds, ps, rows, crossing: crossingOf(rows, ps) }
}

/** Λ between consecutive distances at one physical rate, with the point. */
export function lambdaAt(sweep, p) {
  const at = (row) => row.points.find((pt) => Math.abs(pt.p - p) < 1e-9)
  const pts = sweep.rows.map(at)
  if (pts.some((pt) => !pt)) return null
  return {
    p,
    steps: pts.slice(0, -1).map((pt, i) => ({
      from: sweep.rows[i].d,
      to: sweep.rows[i + 1].d,
      lambda: lambdaOf(pt.rate, pts[i + 1].rate),
      failures: Math.round(pts[i + 1].rate * pts[i + 1].trials),
    })),
  }
}

// Where the d = 3 and the largest-distance curve swap places: below it the
// bigger code wins, above it the extra qubits are a liability.
function crossingOf(rows, ps) {
  if (rows.length < 2) return null
  const small = rows[0].points
  const big = rows[rows.length - 1].points
  for (let i = 1; i < ps.length; i++) {
    const a = small[i - 1].rate - big[i - 1].rate
    const b = small[i].rate - big[i].rate
    if (a > 0 && b <= 0) {
      // linear interpolation on the gap
      const t = a / (a - b)
      return ps[i - 1] + t * (ps[i] - ps[i - 1])
    }
  }
  return null
}

/**
 * Lambda: how much one step of distance buys. Google report this number for
 * their hardware, so it is the one figure a reader can compare directly.
 * Lambda = p_L(d) / p_L(d + 2); above 1 the code is below threshold.
 */
export function lambdaOf(rateSmall, rateBig) {
  if (!(rateBig > 0) || !(rateSmall > 0)) return null
  return rateSmall / rateBig
}

// ── Devices ───────────────────────────────────────────────────────────────
// A real round of syndrome extraction is four two-qubit gates on each data
// qubit plus a reset and a measurement on each ancilla, so the error rate the
// decoder sees is several times the gate error. We fold that into one number
// and say so: p_eff = 1 - (1 - 2/3 * eps2)^4, the chance that at least one of
// the four gates leaves an X component on this data qubit, plus the readout
// error on the ancilla. It is a rough map from a device to the single knob
// this lab sweeps, not a circuit-level simulation, and it is why the real
// circuit-level threshold near 1% is far below the 10% measured here.

export const DEVICES = [
  { id: 'ideal', label: 'Research chip', blurb: '0.1% two-qubit error, a target rather than a product', eps2: 0.001, readout: 0.002, roundNs: 1000 },
  { id: 'willow', label: '2024-class', blurb: '0.3% two-qubit error, the generation that first beat threshold', eps2: 0.003, readout: 0.008, roundNs: 1100 },
  { id: 'sycamore', label: '2022-class', blurb: '0.6% two-qubit error, near the break-even point', eps2: 0.006, readout: 0.02, roundNs: 1000 },
  { id: 'noisy', label: 'Noisy chip', blurb: '3% two-qubit error, well above any known threshold', eps2: 0.03, readout: 0.05, roundNs: 1000 },
]

export function effectiveRate({ eps2, readout }) {
  const fromGates = 1 - (1 - (2 / 3) * eps2) ** 4
  return fromGates + readout * (1 - fromGates)
}

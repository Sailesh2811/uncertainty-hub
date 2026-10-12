// Toric-code (Kitaev surface code on a torus) error-correction engine, pure JS.
//
// Model: CODE CAPACITY. Errors land on data qubits once; the syndrome is read
// perfectly. That is the idealised model whose MWPM threshold is 10.3% (Wang,
// Harrington, Preskill 2003, quant-ph/0207088). Real devices also suffer
// faulty measurements and gate errors (circuit-level noise), which lowers the
// threshold to about 1%; nothing here models that, and the studio says so.
//
// Geometry. Qubits live on the edges of an L x L torus, L = code distance d,
// so there are 2 L^2 data qubits: horizontal edges eH[r][c] (the top edge of
// face (r, c)) and vertical edges eV[r][c] (the left edge of face (r, c)).
// Face (r, c) is bounded by eH[r][c], eH[r+1][c], eV[r][c], eV[r][c+1]. A
// Z-type plaquette on each face detects X errors: it fires ("defect") when an
// odd number of its edges carry an X. Z errors are detected by the X-type
// vertex stars; by the self-duality of the toric code they are decoded the same
// way after the relabelling in toDual(). Edge eH[r][c] joins faces (r-1, c) and
// (r, c); edge eV[r][c] joins faces (r, c-1) and (r, c).
//
// Logical failure: the residual (error XOR correction) is a closed chain on the
// dual lattice; it is a logical operator exactly when it winds the torus, which
// is the parity of its overlap with a full row of horizontal edges (winding
// one way) and a full column of vertical edges (winding the other).
//
// Everything that draws random numbers takes an `rng` (default Math.random) so
// tests and the studio's seed make runs reproducible.

import { maxWeightMatching } from './blossom.js'

export const DISTANCES = [3, 5, 7, 9]

export const NOISE_MODELS = {
  bitflip: {
    label: 'Bit flip',
    blurb: 'Each qubit suffers X with probability p. One sector to decode.',
  },
  independent: {
    label: 'Independent X and Z',
    blurb: 'X with probability p and, separately, Z with probability p. Two sectors, each decoded on its own.',
  },
  depolarizing: {
    label: 'Depolarizing',
    blurb: 'With probability p one of X, Y, Z (p/3 each). Each sector sees an error with probability 2p/3.',
  },
}

export const DECODERS = {
  mwpm: { label: 'MWPM', blurb: 'Minimum-weight perfect matching, exact (blossom). Cubic in the number of defects.' },
  uf: { label: 'Union-find', blurb: 'Grow clusters until each holds an even number of defects, then peel. Almost linear time.' },
  greedy: { label: 'Greedy', blurb: 'Pair the two closest defects, repeat. Fast and naive.' },
}

// Small seeded generator (mulberry32). Same as the one in the lab tests.
export function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6D2B79F5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Mix several integers into one seed, so each sweep point has its own stream
// and a result does not depend on the order or chunking of the run.
export function mixSeed(...xs) {
  let h = 2166136261 >>> 0
  for (const x of xs) {
    h ^= x >>> 0
    h = Math.imul(h, 16777619) >>> 0
    h ^= h >>> 13
  }
  return h >>> 0
}

export function torDist(a, b, L) {
  let dr = Math.abs(a[0] - b[0]); dr = Math.min(dr, L - dr)
  let dc = Math.abs(a[1] - b[1]); dc = Math.min(dc, L - dc)
  return dr + dc
}

const grid = (L) => Array.from({ length: L }, () => new Uint8Array(L))

export function emptyErrors(L) {
  return { eH: grid(L), eV: grid(L) }
}

// X errors with probability p on every edge (one sector).
export function sampleErrors(L, p, rng = Math.random) {
  const eH = grid(L)
  const eV = grid(L)
  for (let r = 0; r < L; r++) {
    for (let c = 0; c < L; c++) {
      if (rng() < p) eH[r][c] = 1
      if (rng() < p) eV[r][c] = 1
    }
  }
  return { eH, eV }
}

// Relabel Z errors so the vertex-star syndrome becomes a face syndrome:
// star (r, c) maps to face (r-1, c-1). Checked in the test against a direct
// star count.
export function toDual(z, L) {
  const eH = grid(L)
  const eV = grid(L)
  for (let i = 0; i < L; i++) {
    for (let j = 0; j < L; j++) {
      eH[i][j] = z.eV[i][(j + 1) % L]
      eV[i][j] = z.eH[(i + 1) % L][j]
    }
  }
  return { eH, eV }
}

// One draw of the noise model: { x, z } error patterns, z null for bit flip.
// For depolarizing, a Y puts an X and a Z on the same qubit.
export function sampleNoise(L, p, model, rng = Math.random) {
  if (model === 'bitflip') return { x: sampleErrors(L, p, rng), z: null }
  if (model === 'independent') return { x: sampleErrors(L, p, rng), z: sampleErrors(L, p, rng) }
  const x = emptyErrors(L)
  const z = emptyErrors(L)
  for (const k of ['eH', 'eV']) {
    for (let r = 0; r < L; r++) {
      for (let c = 0; c < L; c++) {
        if (rng() < p) {
          const which = Math.floor(rng() * 3) // 0 X, 1 Y, 2 Z
          if (which !== 2) x[k][r][c] = 1
          if (which !== 0) z[k][r][c] = 1
        }
      }
    }
  }
  return { x, z }
}

// Faces [r, c] with an odd syndrome.
export function syndrome(eH, eV, L) {
  const defects = []
  for (let r = 0; r < L; r++) {
    for (let c = 0; c < L; c++) {
      const s = eH[r][c] ^ eH[(r + 1) % L][c] ^ eV[r][c] ^ eV[r][(c + 1) % L]
      if (s) defects.push([r, c])
    }
  }
  return defects
}

// --- matching decoders --------------------------------------------------------

// Exact minimum-weight perfect matching (blossom on negated distances; on a
// complete graph with an even vertex count the maximum-cardinality matching is
// perfect).
function mwpmPairs(pts, L) {
  const n = pts.length
  const edges = []
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) edges.push([i, j, -torDist(pts[i], pts[j], L)])
  }
  const mate = maxWeightMatching(edges, true)
  const pairs = []
  for (let v = 0; v < n; v++) if (mate[v] > v) pairs.push([v, mate[v]])
  return pairs
}

// Greedy: sort every pair by distance and take the shortest pair whose two
// defects are both still free. Ties break by index, so it is deterministic.
function greedyPairs(pts, L) {
  const n = pts.length
  const cand = []
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) cand.push([torDist(pts[i], pts[j], L), i, j])
  }
  cand.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2])
  const used = new Uint8Array(n)
  const pairs = []
  for (const [, i, j] of cand) {
    if (used[i] || used[j]) continue
    used[i] = used[j] = 1
    pairs.push([i, j])
  }
  return pairs
}

export function pairWeight(defects, pairs, L) {
  let w = 0
  for (const [i, j] of pairs) w += torDist(defects[i], defects[j], L)
  return w
}

// Lay a shortest path between each pair of defect faces.
export function correctionFromPairs(defects, pairs, L) {
  const cH = grid(L)
  const cV = grid(L)
  for (const [i, j] of pairs) {
    let [r, c] = defects[i]
    const [r2, c2] = defects[j]
    while (c !== c2) {
      if ((c2 - c + L) % L <= (c - c2 + L) % L) { cV[r][(c + 1) % L] ^= 1; c = (c + 1) % L }
      else { cV[r][c] ^= 1; c = (c - 1 + L) % L }
    }
    while (r !== r2) {
      if ((r2 - r + L) % L <= (r - r2 + L) % L) { cH[(r + 1) % L][c] ^= 1; r = (r + 1) % L }
      else { cH[r][c] ^= 1; r = (r - 1 + L) % L }
    }
  }
  return { cH, cV }
}

// --- union-find decoder (Delfosse and Nickerson, arXiv 1709.06218) -------------
//
// Nodes are the L^2 faces; edge id e < L^2 is eH[r][c] with r = e / L, and
// e >= L^2 is eV. Each odd cluster grows by half an edge on its boundary;
// the smallest odd clusters grow first ("weighted growth"). A fully grown
// edge fuses its two clusters. When no odd cluster is left, the fully grown
// edges form an erasure, and the peeling decoder finds a correction inside it.

function edgeEnds(e, L) {
  const L2 = L * L
  if (e < L2) {
    const r = Math.floor(e / L), c = e % L
    return [((r - 1 + L) % L) * L + c, r * L + c]
  }
  const k = e - L2
  const r = Math.floor(k / L), c = k % L
  return [r * L + ((c - 1 + L) % L), r * L + c]
}

function nodeEdges(v, L) {
  const L2 = L * L
  const r = Math.floor(v / L), c = v % L
  return [
    r * L + c, // eH[r][c], to the face above
    ((r + 1) % L) * L + c, // eH[r+1][c], to the face below
    L2 + r * L + c, // eV[r][c], to the left
    L2 + r * L + ((c + 1) % L), // eV[r][c+1], to the right
  ]
}

export function unionFindCorrection(defects, L) {
  const N = L * L
  const E = 2 * N
  const ends = Array.from({ length: E }, (_, e) => edgeEnds(e, L))
  const parent = Int32Array.from({ length: N }, (_, i) => i)
  const members = Array.from({ length: N }, (_, i) => [i])
  const parity = new Uint8Array(N)
  const isDefect = new Uint8Array(N)
  for (const [r, c] of defects) { isDefect[r * L + c] = 1; parity[r * L + c] = 1 }
  const support = new Uint8Array(E)

  const find = (v) => {
    while (parent[v] !== v) { parent[v] = parent[parent[v]]; v = parent[v] }
    return v
  }
  const union = (a, b) => {
    let ra = find(a), rb = find(b)
    if (ra === rb) return
    if (members[ra].length < members[rb].length) [ra, rb] = [rb, ra]
    parent[rb] = ra
    for (const v of members[rb]) members[ra].push(v)
    members[rb] = []
    parity[ra] ^= parity[rb]
  }

  for (let guard = 0; guard < 4 * N; guard++) {
    const odd = []
    for (let v = 0; v < N; v++) if (find(v) === v && parity[v]) odd.push(v)
    if (odd.length === 0) break
    let smallest = Infinity
    for (const root of odd) smallest = Math.min(smallest, members[root].length)
    const fused = []
    for (const root of odd) {
      if (members[root].length !== smallest) continue
      for (const v of members[root]) {
        for (const e of nodeEdges(v, L)) {
          if (support[e] < 2) {
            support[e]++
            if (support[e] === 2) fused.push(e)
          }
        }
      }
    }
    for (const e of fused) union(ends[e][0], ends[e][1])
  }

  // Peeling: a spanning forest of the erasure, leaves first.
  const adj = Array.from({ length: N }, () => [])
  for (let e = 0; e < E; e++) {
    if (support[e] === 2) {
      const [a, b] = ends[e]
      if (a !== b) { adj[a].push([b, e]); adj[b].push([a, e]) }
    }
  }
  const seen = new Uint8Array(N)
  const order = []
  const parentEdge = new Int32Array(N).fill(-1)
  const parentNode = new Int32Array(N).fill(-1)
  for (let s = 0; s < N; s++) {
    if (seen[s] || adj[s].length === 0) continue
    seen[s] = 1
    const queue = [s]
    for (let qi = 0; qi < queue.length; qi++) {
      const v = queue[qi]
      order.push(v)
      for (const [w, e] of adj[v]) {
        if (!seen[w]) { seen[w] = 1; parentEdge[w] = e; parentNode[w] = v; queue.push(w) }
      }
    }
  }
  const flag = Uint8Array.from(isDefect)
  const cH = grid(L)
  const cV = grid(L)
  for (let k = order.length - 1; k >= 0; k--) {
    const v = order[k]
    if (parentEdge[v] < 0 || !flag[v]) continue
    const e = parentEdge[v]
    if (e < N) cH[Math.floor(e / L)][e % L] ^= 1
    else cV[Math.floor((e - N) / L)][(e - N) % L] ^= 1
    flag[v] = 0
    flag[parentNode[v]] ^= 1
  }
  return { cH, cV, grown: support }
}

// Decode one sector: returns the correction and, for the matching decoders,
// the pairs (for drawing).
export function decode(defects, L, decoder) {
  if (defects.length === 0) return { cH: grid(L), cV: grid(L), pairs: [] }
  if (decoder === 'uf') return { ...unionFindCorrection(defects, L), pairs: [] }
  const pairs = decoder === 'greedy' ? greedyPairs(defects, L) : mwpmPairs(defects, L)
  return { ...correctionFromPairs(defects, pairs, L), pairs }
}

export function matchDefects(defects, L, decoder) {
  if (defects.length === 0) return []
  return decoder === 'greedy' ? greedyPairs(defects, L) : mwpmPairs(defects, L)
}

// Residual = error XOR correction; a logical error iff it winds the torus.
export function logicalOutcome(eH, eV, cH, cV, L) {
  const rH = grid(L)
  const rV = grid(L)
  for (let r = 0; r < L; r++) {
    for (let c = 0; c < L; c++) {
      rH[r][c] = eH[r][c] ^ cH[r][c]
      rV[r][c] = eV[r][c] ^ cV[r][c]
    }
  }
  let a = 0, b = 0
  for (let c = 0; c < L; c++) a ^= rH[0][c]
  for (let r = 0; r < L; r++) b ^= rV[r][0]
  return { rH, rV, a, b, fail: (a | b) === 1 }
}

// Everything the lattice view draws, for one X-sector error pattern.
export function singleShot(L, errors, decoder) {
  const { eH, eV } = errors
  const defects = syndrome(eH, eV, L)
  const dec = decode(defects, L, decoder)
  const out = logicalOutcome(eH, eV, dec.cH, dec.cV, L)
  return { eH, eV, defects, pairs: dec.pairs, cH: dec.cH, cV: dec.cV, grown: dec.grown || null, ...out }
}

function sectorFails(err, L, decoder) {
  const defects = syndrome(err.eH, err.eV, L)
  if (defects.length === 0) return logicalOutcome(err.eH, err.eV, grid(L), grid(L), L).fail
  const { cH, cV } = decode(defects, L, decoder)
  return logicalOutcome(err.eH, err.eV, cH, cV, L).fail
}

// One full shot of the noise model: true if the logical qubit is lost in
// either sector.
export function shotFails(L, p, model, decoder, rng = Math.random) {
  const { x, z } = sampleNoise(L, p, model, rng)
  if (sectorFails(x, L, decoder)) return true
  return z ? sectorFails(toDual(z, L), L, decoder) : false
}

export function monteCarloBatch(L, p, decoder, shots, model = 'bitflip', rng = Math.random) {
  let fails = 0
  for (let s = 0; s < shots; s++) if (shotFails(L, p, model, decoder, rng)) fails++
  return fails
}

// --- statistics ---------------------------------------------------------------

// Wilson score interval for k successes in n trials, z standard deviations.
export function wilson(k, n, z = 1) {
  if (n === 0) return { rate: 0, lo: 0, hi: 1 }
  const ph = k / n
  const z2 = z * z
  const den = 1 + z2 / n
  const mid = (ph + z2 / (2 * n)) / den
  const half = (z * Math.sqrt((ph * (1 - ph)) / n + z2 / (4 * n * n))) / den
  return { rate: ph, lo: Math.max(0, mid - half), hi: Math.min(1, mid + half) }
}

export const stderr = (k, n) => (n ? Math.sqrt(Math.max(k, 0.5) * Math.max(n - k, 0.5) / n) / n : 0)

// Where does the larger code start losing to the smaller one? `small` and
// `big` are [{ p, fails, shots }] on the same grid of p, ascending. Finds the
// first sign change of (rate_big - rate_small) from negative to positive and
// interpolates linearly. The error comes from the standard error of that
// difference divided by its slope there. Returns null when there is no
// crossing in range, with `side` saying which way it missed.
export function estimateCrossing(small, big) {
  const rows = []
  for (const s of small) {
    const b = big.find((x) => Math.abs(x.p - s.p) < 1e-12)
    if (!b || !s.shots || !b.shots) continue
    const diff = b.fails / b.shots - s.fails / s.shots
    const se = Math.hypot(stderr(b.fails, b.shots), stderr(s.fails, s.shots))
    rows.push({ p: s.p, diff, se })
  }
  rows.sort((a, b) => a.p - b.p)
  if (rows.length < 2) return null
  for (let i = 0; i + 1 < rows.length; i++) {
    const a = rows[i], b = rows[i + 1]
    if (a.diff < 0 && b.diff >= 0) {
      const slope = (b.diff - a.diff) / (b.p - a.p)
      const t = -a.diff / (b.diff - a.diff)
      const p = a.p + t * (b.p - a.p)
      const se = a.se + t * (b.se - a.se)
      return { p, err: se / slope, bracket: [a.p, b.p] }
    }
  }
  const side = rows.every((r) => r.diff < 0) ? 'above' : rows.every((r) => r.diff >= 0) ? 'below' : 'unclear'
  return { p: null, side, range: [rows[0].p, rows[rows.length - 1].p] }
}

// Suppression factor between distance d and d + 2 at one p:
// Lambda = p_L(d) / p_L(d + 2), with a Poisson-style relative error.
export function suppression(small, big) {
  if (!small || !big || small.fails < 1 || big.fails < 1) return null
  const r1 = small.fails / small.shots
  const r2 = big.fails / big.shots
  const value = r1 / r2
  return { value, err: value * Math.sqrt(1 / small.fails + 1 / big.fails) }
}

// --- sweep runner ---------------------------------------------------------------
//
// A sweep is a list of jobs (d, p). Each job runs in fixed batches until it
// has `targetFails` failures or `maxShots` shots, so points far below
// threshold get more shots. Each job draws from its own seeded stream, keyed
// by (seed, d, p) only: the result does not depend on how the run was
// chunked, and two decoders run with one seed see the same error patterns,
// so their difference is not sampling noise.

export const BATCH = 50

export function createSweep(config) {
  const jobs = []
  for (const d of config.distances) {
    for (let i = 0; i < config.ps.length; i++) {
      jobs.push({
        d,
        p: config.ps[i],
        fails: 0,
        shots: 0,
        ms: 0,
        rng: mulberry32(mixSeed(config.seed, d, Math.round(config.ps[i] * 1e6))),
      })
    }
  }
  return { config, jobs, cursor: 0, done: jobs.length === 0 }
}

const jobDone = (job, cfg) => job.fails >= cfg.targetFails || job.shots >= cfg.maxShots

// Run batches until `budgetMs` has passed (or the sweep ends). Mutates and
// returns the sweep. `now` is injectable for tests.
export function stepSweep(sweep, budgetMs = 30, now = () => performance.now()) {
  const cfg = sweep.config
  const t0 = now()
  while (!sweep.done) {
    const job = sweep.jobs[sweep.cursor]
    if (jobDone(job, cfg)) {
      sweep.cursor++
      if (sweep.cursor >= sweep.jobs.length) sweep.done = true
      continue
    }
    const n = Math.min(BATCH, cfg.maxShots - job.shots)
    const s = now()
    job.fails += monteCarloBatch(job.d, job.p, cfg.decoder, n, cfg.model, job.rng)
    job.ms += now() - s
    job.shots += n
    if (now() - t0 >= budgetMs) break
  }
  return sweep
}

export function sweepProgress(sweep) {
  if (sweep.done) return 1
  const cfg = sweep.config
  const job = sweep.jobs[sweep.cursor]
  const part = job ? Math.max(job.fails / cfg.targetFails, job.shots / cfg.maxShots) : 0
  return Math.min(1, (sweep.cursor + Math.min(1, part)) / sweep.jobs.length)
}

// Plain points (no rng) for display, export and the run log.
export function sweepPoints(sweep) {
  return sweep.jobs.filter((j) => j.shots > 0).map(({ d, p, fails, shots, ms }) => ({ d, p, fails, shots, ms }))
}

export const seriesOf = (points, d) => points.filter((x) => x.d === d).sort((a, b) => a.p - b.p)

// --- lattice surgery cost (heuristic, stated in the UI) ---------------------------
//
// Logical error per round at distance d from a measured suppression factor:
// eps_d = eps_3 / Lambda^((d - 3) / 2). A lattice-surgery CNOT is two merges
// of d rounds each, during which three patches (control, ancilla, target) are
// all exposed, so it costs 3 x 2d patch-rounds. Each patch-round fails
// independently with eps_d. This ignores the merged strip, the routing space,
// decoding delays and correlated error bursts, so it is optimistic.

export const WILLOW = { eps7: 0.00143, lambda: 2.14, cycleUs: 1.1 } // arXiv 2408.13687
export const WILLOW_EPS3 = WILLOW.eps7 * WILLOW.lambda * WILLOW.lambda

export const epsAt = (d, eps3, lambda) => eps3 / lambda ** ((d - 3) / 2)
export const patchQubits = (d) => 2 * d * d - 1 // rotated surface code: d^2 data + d^2 - 1 measure

export function surgeryCost({ d, eps3, lambda, cnots, cycleUs = WILLOW.cycleUs }) {
  const eps = Math.min(1, epsAt(d, eps3, lambda))
  const patchRounds = 6 * d
  // log of surviving one patch-round; expm1/log1p keep tiny rates exact
  const logKeep = eps >= 1 ? -Infinity : Math.log1p(-eps)
  const perCnot = -Math.expm1(patchRounds * logKeep)
  const total = -Math.expm1(cnots * patchRounds * logKeep)
  return {
    eps,
    patchRounds,
    perCnot,
    total,
    qubits: 3 * patchQubits(d),
    rounds: 2 * d * cnots,
    seconds: (2 * d * cnots * cycleUs) / 1e6,
  }
}

// Smallest odd distance (up to dMax) whose total failure is at most `target`.
export function distanceFor({ eps3, lambda, cnots, target = 0.01, dMax = 99 }) {
  for (let d = 3; d <= dMax; d += 2) {
    const c = surgeryCost({ d, eps3, lambda, cnots })
    if (c.total <= target) return { d, ...c }
  }
  return null
}

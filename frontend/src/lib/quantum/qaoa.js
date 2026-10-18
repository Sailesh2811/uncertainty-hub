// QAOA for Max-Cut: exact simulation, the p = 1 formula, an optimiser, and a
// small hardware model (routing cost, noise, sampling).
//
// Conventions, shared with the project's code track
// (backend/content/projects/qaoa-maxcut-network-partitioning.json):
//   - bit k of a basis index is node k's group (Qiskit's little-endian order);
//   - the cut C(x) counts edges whose ends differ; the Ising cost is
//     H_C = sum over edges of Z_i Z_j, and C = (|E| - H_C) / 2;
//   - the cost layer is U_C(γ) = exp(-iγ H_C) = product of rzz(2γ) over the
//     edges; up to a global phase it multiplies |x> by exp(+2iγ C(x));
//   - the mixer is U_B(β) = exp(-iβ ΣX) = rx(2β) on every qubit;
//   - the start is |+>^n and the state is U_B(β_p) U_C(γ_p) ... U_B(β_1) U_C(γ_1) |+>^n.
// The previous lab used exp(-iγC) while the code used rzz(2γ), so an angle
// found in one did not work in the other. This module is the one convention.

/** Cut value of every basis state. */
export function cutTable(n, edges) {
  const dim = 1 << n
  const cuts = new Int32Array(dim)
  for (let x = 0; x < dim; x++) {
    let c = 0
    for (const [i, j] of edges) if (((x >> i) & 1) !== ((x >> j) & 1)) c++
    cuts[x] = c
  }
  return cuts
}

/** Brute-force Max-Cut: the best value and how many assignments reach it. */
export function maxCut(n, edges) {
  const cuts = cutTable(n, edges)
  let best = 0
  let count = 0
  for (let x = 0; x < cuts.length; x++) {
    if (cuts[x] > best) { best = cuts[x]; count = 1 } else if (cuts[x] === best) count++
  }
  return { best, count, cuts }
}

/** The QAOA state for the given angles, as separate real and imaginary arrays. */
export function qaoaState(n, edges, gammas, betas, cuts = cutTable(n, edges)) {
  const dim = 1 << n
  const re = new Float64Array(dim).fill(1 / Math.sqrt(dim))
  const im = new Float64Array(dim)
  for (let layer = 0; layer < gammas.length; layer++) {
    const g2 = 2 * gammas[layer]
    for (let x = 0; x < dim; x++) {
      const ph = g2 * cuts[x]
      const c = Math.cos(ph)
      const s = Math.sin(ph)
      const r = re[x]
      re[x] = r * c - im[x] * s
      im[x] = r * s + im[x] * c
    }
    // rx(2β) = cos β I - i sin β X, applied qubit by qubit.
    const cb = Math.cos(betas[layer])
    const sb = Math.sin(betas[layer])
    for (let q = 0; q < n; q++) {
      const mask = 1 << q
      for (let x = 0; x < dim; x++) {
        if (x & mask) continue
        const y = x | mask
        const r0 = re[x]; const i0 = im[x]; const r1 = re[y]; const i1 = im[y]
        re[x] = cb * r0 + sb * i1
        im[x] = cb * i0 - sb * r1
        re[y] = cb * r1 + sb * i0
        im[y] = cb * i1 - sb * r0
      }
    }
  }
  return { re, im }
}

export function qaoaProbs(n, edges, gammas, betas, cuts = cutTable(n, edges)) {
  const { re, im } = qaoaState(n, edges, gammas, betas, cuts)
  const probs = new Float64Array(re.length)
  for (let x = 0; x < re.length; x++) probs[x] = re[x] * re[x] + im[x] * im[x]
  return probs
}

export function expectedCut(n, edges, gammas, betas, cuts = cutTable(n, edges)) {
  const probs = qaoaProbs(n, edges, gammas, betas, cuts)
  let s = 0
  for (let x = 0; x < probs.length; x++) s += probs[x] * cuts[x]
  return s
}

/**
 * Exact p = 1 value of one edge's cut term, in this module's convention.
 * For an edge (u, v) with degrees d_u, d_v and λ common neighbours (triangles
 * through the edge):
 *   <c_uv> = 1/2 - 1/4 sin4β sin2γ (cos^(d_u-1) 2γ + cos^(d_v-1) 2γ)
 *                - 1/4 sin²2β cos^(d_u+d_v-2-2λ) 2γ (1 - cos^λ 4γ)
 * This is the formula of Wang, Hadfield, Jiang and Rieffel (2018), written
 * for rzz(2γ) instead of exp(-iγC). On a ring it is 1/2 - 1/4 sin4β sin4γ.
 */
export function p1EdgeFormula(du, dv, lambda, gamma, beta) {
  const c2 = Math.cos(2 * gamma)
  const first = 0.25 * Math.sin(4 * beta) * Math.sin(2 * gamma) * (c2 ** (du - 1) + c2 ** (dv - 1))
  const second = 0.25 * Math.sin(2 * beta) ** 2 * c2 ** (du + dv - 2 - 2 * lambda) * (1 - Math.cos(4 * gamma) ** lambda)
  return 0.5 - first - second
}

/** Degrees and common neighbours for every edge. */
export function edgeStructure(n, edges) {
  const adj = Array.from({ length: n }, () => new Set())
  for (const [i, j] of edges) { adj[i].add(j); adj[j].add(i) }
  return edges.map(([i, j]) => {
    let lambda = 0
    for (const k of adj[i]) if (adj[j].has(k)) lambda++
    return { du: adj[i].size, dv: adj[j].size, lambda }
  })
}

/** Exact p = 1 expected cut from the formula, no state vector at all. */
export function p1Formula(n, edges, gamma, beta) {
  return edgeStructure(n, edges).reduce((s, e) => s + p1EdgeFormula(e.du, e.dv, e.lambda, gamma, beta), 0)
}

/**
 * The p = 1 landscape on γ in [0, π) and β in [0, π/2). Those ranges cover
 * everything: cut values are integers, so γ -> γ + π changes nothing, and
 * β -> β + π/2 applies X to every qubit, which leaves every cut unchanged.
 */
export const GAMMA_RANGE = Math.PI
export const BETA_RANGE = Math.PI / 2

export function landscape(n, edges, cols = 36, rows = 24) {
  const struct = edgeStructure(n, edges)
  const grid = []
  let best = { value: -Infinity, gamma: 0, beta: 0 }
  let min = Infinity
  for (let r = 0; r < rows; r++) {
    const beta = ((r + 0.5) / rows) * BETA_RANGE
    const row = []
    for (let c = 0; c < cols; c++) {
      const gamma = ((c + 0.5) / cols) * GAMMA_RANGE
      const v = struct.reduce((s, e) => s + p1EdgeFormula(e.du, e.dv, e.lambda, gamma, beta), 0)
      row.push(v)
      if (v > best.value) best = { value: v, gamma, beta }
      if (v < min) min = v
    }
    grid.push(row)
  }
  // The grid only finds the peak to within a cell; finish on the formula.
  const f = ([g, b]) => struct.reduce((s, e) => s + p1EdgeFormula(e.du, e.dv, e.lambda, g, b), 0)
  const polished = nelderMead(f, [best.gamma, best.beta], { step: GAMMA_RANGE / cols, maxEvals: 200 })
  if (polished.value > best.value) {
    const wrap = (v, range) => ((v % range) + range) % range
    best = { value: polished.value, gamma: wrap(polished.x[0], GAMMA_RANGE), beta: wrap(polished.x[1], BETA_RANGE) }
  }
  return { grid, cols, rows, best, min }
}

// ── Optimiser ────────────────────────────────────────────────────────────────

/** Nelder–Mead maximisation. Returns the best point, its value and the count of evaluations. */
export function nelderMead(f, x0, { step = 0.3, maxEvals = 600, tol = 1e-9 } = {}) {
  const d = x0.length
  let evals = 0
  const F = (x) => { evals++; return -f(x) }
  let simplex = [x0.slice()]
  for (let i = 0; i < d; i++) { const x = x0.slice(); x[i] += step; simplex.push(x) }
  let vals = simplex.map(F)
  while (evals < maxEvals) {
    const order = vals.map((v, i) => i).sort((a, b) => vals[a] - vals[b])
    simplex = order.map((i) => simplex[i]); vals = order.map((i) => vals[i])
    if (Math.abs(vals[d] - vals[0]) < tol) break
    const centroid = new Array(d).fill(0)
    for (let i = 0; i < d; i++) for (let k = 0; k < d; k++) centroid[k] += simplex[i][k] / d
    const along = (t) => centroid.map((c, k) => c + t * (simplex[d][k] - c))
    const xr = along(-1); const fr = F(xr)
    if (fr < vals[0]) {
      const xe = along(-2); const fe = F(xe)
      if (fe < fr) { simplex[d] = xe; vals[d] = fe } else { simplex[d] = xr; vals[d] = fr }
    } else if (fr < vals[d - 1]) {
      simplex[d] = xr; vals[d] = fr
    } else {
      const xc = along(fr < vals[d] ? -0.5 : 0.5); const fc = F(xc)
      if (fc < Math.min(fr, vals[d])) { simplex[d] = xc; vals[d] = fc } else {
        for (let i = 1; i <= d; i++) {
          simplex[i] = simplex[i].map((v, k) => simplex[0][k] + 0.5 * (v - simplex[0][k]))
          vals[i] = F(simplex[i])
        }
      }
    }
  }
  let bi = 0
  for (let i = 1; i < vals.length; i++) if (vals[i] < vals[bi]) bi = i
  return { x: simplex[bi], value: -vals[bi], evals }
}

/**
 * Stretch the angles of depth p to depth p + 1 by linear interpolation
 * (the INTERP start of Zhou et al., 2020). Good depth-p angles look like a
 * smooth schedule, so this starts depth p + 1 near a good answer.
 */
export function interpolateAngles(a) {
  const p = a.length
  const out = []
  for (let i = 0; i <= p; i++) {
    const left = i > 0 ? a[i - 1] : 0
    const right = i < p ? a[i] : 0
    out.push((i / p) * left + ((p - i) / p) * right)
  }
  return out
}

/**
 * Optimise depths 1 to pMax in turn. Depth 1 starts from the best point of
 * the p = 1 landscape; each deeper circuit starts from the interpolated
 * angles of the one before, plus `restarts` random starts.
 */
export function optimiseDepths(n, edges, pMax, { restarts = 2, rng = Math.random } = {}) {
  const cuts = cutTable(n, edges)
  const results = []
  let prev = null
  for (let p = 1; p <= pMax; p++) {
    const f = (x) => expectedCut(n, edges, x.slice(0, p), x.slice(p), cuts)
    const starts = []
    if (p === 1) {
      const { best } = landscape(n, edges, 24, 16)
      starts.push([best.gamma, best.beta])
    } else {
      starts.push([...interpolateAngles(prev.gammas), ...interpolateAngles(prev.betas)])
    }
    for (let k = 0; k < restarts; k++) {
      starts.push([
        ...Array.from({ length: p }, () => rng() * GAMMA_RANGE / 2),
        ...Array.from({ length: p }, () => rng() * BETA_RANGE),
      ])
    }
    let best = null
    let evals = 0
    for (const s of starts) {
      const r = nelderMead(f, s, { maxEvals: 300 * p })
      evals += r.evals
      if (!best || r.value > best.value) best = r
    }
    prev = { gammas: best.x.slice(0, p), betas: best.x.slice(p) }
    results.push({ p, ...prev, value: best.value, evals })
  }
  return results
}

// ── Hardware ─────────────────────────────────────────────────────────────────

export const TOPOLOGIES = [
  { id: 'all', label: 'All-to-all', blurb: 'Every pair of qubits can interact, as in trapped ions.' },
  { id: 'ring', label: 'Ring', blurb: 'Each qubit talks to two neighbours in a closed loop.' },
  { id: 'line', label: 'Line', blurb: 'Qubits in a row, the sparsest layout. Far pairs need SWAPs.' },
]

function couplingDistance(topology, n) {
  const adj = Array.from({ length: n }, () => [])
  for (let q = 0; q < n; q++) {
    for (let r = q + 1; r < n; r++) {
      const near = topology === 'all' || r === q + 1 || (topology === 'ring' && q === 0 && r === n - 1)
      if (near) { adj[q].push(r); adj[r].push(q) }
    }
  }
  return adj
}

function shortestPath(adj, a, b) {
  const prev = new Array(adj.length).fill(-1)
  const seen = new Array(adj.length).fill(false)
  const queue = [a]
  seen[a] = true
  while (queue.length) {
    const u = queue.shift()
    if (u === b) break
    for (const v of adj[u]) if (!seen[v]) { seen[v] = true; prev[v] = u; queue.push(v) }
  }
  const path = [b]
  while (path[0] !== a) path.unshift(prev[path[0]])
  return path
}

/**
 * Count the two-qubit gates a depth-p circuit needs on a device. Each rzz is
 * two CNOTs; a pair that is not adjacent is brought together with SWAPs
 * (three CNOTs each) along a shortest path, and the layout is kept, not
 * restored, as a router would. Greedy and simple, so a real transpiler can do
 * somewhat better, but it shows the cost that connectivity adds.
 *
 * `mixerPairs` (optional, used by the scheduling lab) are two-qubit mixer
 * gates of two CNOTs each, routed after each layer's ZZ gates. They do not
 * commute with the ZZ set, so they go after it, never mixed in. With the
 * default empty list the count is exactly the Max-Cut one.
 */
export function routingCost(n, edges, p, topology, mixerPairs = []) {
  const adj = couplingDistance(topology, n)
  const where = Array.from({ length: n }, (_, k) => k) // logical -> physical
  const who = where.slice() // physical -> logical
  let swaps = 0
  let rzz = 0
  let mixer = 0
  const layerTime = new Array(n).fill(0)
  const touch = (a, b, cost) => {
    const t = Math.max(layerTime[a], layerTime[b]) + cost
    layerTime[a] = t; layerTime[b] = t
  }
  // The gates of one set commute, so a router may take them in any order:
  // first every pair that is already adjacent, then the nearest remaining
  // pair. That makes the count independent of how the edges happen to be
  // listed.
  const routeSet = (set, onGate) => {
    const todo = set.slice()
    while (todo.length) {
      let pick = 0
      let pickLen = Infinity
      for (let k = 0; k < todo.length; k++) {
        const len = shortestPath(adj, where[todo[k][0]], where[todo[k][1]]).length
        if (len < pickLen) { pick = k; pickLen = len }
        if (len === 2) break
      }
      const [i, j] = todo.splice(pick, 1)[0]
      let path = shortestPath(adj, where[i], where[j])
      while (path.length > 2) {
        const a = path[0]; const b = path[1]
        const la = who[a]; const lb = who[b]
        who[a] = lb; who[b] = la; where[la] = b; where[lb] = a
        swaps++
        touch(a, b, 3)
        path = path.slice(1)
      }
      onGate()
      touch(where[i], where[j], 2)
    }
  }
  for (let layer = 0; layer < p; layer++) {
    routeSet(edges, () => { rzz++ })
    if (mixerPairs.length) routeSet(mixerPairs, () => { mixer++ })
  }
  const out = { rzz, swaps, cx: 2 * rzz + 2 * mixer + 3 * swaps, cxDepth: Math.max(0, ...layerTime) }
  if (mixerPairs.length) out.mixer = mixer
  return out
}

/** Single-qubit gate count: n Hadamards, one rz per rzz, n rx per layer. */
export function singleQubitCount(n, edges, p) {
  return n + p * (edges.length + n)
}

/**
 * The fraction of runs in which no gate fails, if each CNOT fails with
 * probability eps2 and each single-qubit gate with eps1.
 */
export function circuitFidelity(cx, oneQ, eps2, eps1 = 0) {
  return (1 - eps2) ** cx * (1 - eps1) ** oneQ
}

/**
 * Expected cut under a simple noise model: with probability F the circuit
 * runs cleanly, otherwise the register comes out uniformly random, and then
 * each bit is misread with probability r. Every <Z_i Z_j> shrinks by
 * F (1 - 2r)^2, so
 *   <C>_noisy = |E|/2 + F (1 - 2r)^2 (<C> - |E|/2).
 * Noise pulls the answer toward random guessing, and a deeper circuit has
 * more CNOTs, so a smaller F.
 */
export function noisyExpectedCut(ideal, nEdges, fidelity, readout = 0) {
  return nEdges / 2 + fidelity * (1 - 2 * readout) ** 2 * (ideal - nEdges / 2)
}

/**
 * Sample shots from the same model. Returns counts per cut value, the mean
 * and its standard error, the best cut seen and the fraction of shots that
 * hit a maximum cut.
 */
export function sampleShots({ n, probs, cuts, fidelity = 1, readout = 0, shots, maxCutValue, nEdges }, rng = Math.random) {
  const dim = probs.length
  const cdf = new Float64Array(dim)
  let acc = 0
  for (let x = 0; x < dim; x++) { acc += probs[x]; cdf[x] = acc }
  const byCut = new Array(nEdges + 1).fill(0)
  let sum = 0
  let sumSq = 0
  let best = 0
  let bestX = 0
  let hits = 0
  for (let s = 0; s < shots; s++) {
    let x
    if (rng() < fidelity) {
      const u = rng() * acc
      let lo = 0; let hi = dim - 1
      while (lo < hi) { const mid = (lo + hi) >> 1; if (cdf[mid] < u) lo = mid + 1; else hi = mid }
      x = lo
    } else {
      x = Math.floor(rng() * dim)
    }
    if (readout > 0) for (let q = 0; q < n; q++) if (rng() < readout) x ^= 1 << q
    const c = cuts[x]
    byCut[c]++
    sum += c; sumSq += c * c
    if (c > best) { best = c; bestX = x }
    if (c === maxCutValue) hits++
  }
  const mean = sum / shots
  const variance = Math.max(0, sumSq / shots - mean * mean)
  return { byCut, mean, stderr: Math.sqrt(variance / shots), best, bestX, hitRate: hits / shots, shots }
}

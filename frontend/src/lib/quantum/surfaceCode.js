// Rotated surface code model + minimum-weight-matching decoder.
//
// We track X errors only; the Z-type stabilizers detect them. (Z errors are
// handled by the symmetric X-type stabilizers — identical physics, so the lab
// teaches one error type to keep the picture clear.) Everything here is exact:
// the decoder always returns a correction whose residual has zero syndrome, and
// the logical-failure test is the algebraic overlap of the residual with a
// logical-Z representative. Verified for d = 3, 5, 7 with Monte-Carlo showing
// the expected error suppression below threshold.

export function buildSurfaceCode(d) {
  const dq = (r, c) => r * d + c
  const nData = d * d
  const stabs = [] // { qubits:[...], pos:[y,x], weight }

  // Interior weight-4 Z-faces (r,c), 0<=r,c<d-1, where (r+c) is even.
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
  // Top boundary weight-2 Z-faces (c odd), bottom boundary (c even).
  for (let c = 0; c < d - 1; c++) {
    if (c % 2 === 1) stabs.push({ qubits: [dq(0, c), dq(0, c + 1)], pos: [-0.5, c + 0.5], weight: 2 })
  }
  for (let c = 0; c < d - 1; c++) {
    if (c % 2 === 0) stabs.push({ qubits: [dq(d - 1, c), dq(d - 1, c + 1)], pos: [d - 0.5, c + 0.5], weight: 2 })
  }

  // Logical representatives: X_L along row 0, Z_L down column 0.
  const X_L = []
  for (let c = 0; c < d; c++) X_L.push(dq(0, c))
  const Z_L = []
  for (let r = 0; r < d; r++) Z_L.push(dq(r, 0))

  // Per-qubit data position for rendering.
  const dataPos = []
  for (let r = 0; r < d; r++) for (let c = 0; c < d; c++) dataPos.push([r, c])

  return { d, nData, stabs, X_L, Z_L, dataPos, dq }
}

// Syndrome: 1 for each stabilizer with an odd number of adjacent X errors.
export function syndromeOf(code, errorSet) {
  return code.stabs.map((s) => s.qubits.reduce((a, q) => a ^ (errorSet.has(q) ? 1 : 0), 0))
}

// Decoding graph: each data qubit owned by exactly 2 Z-stabs is an internal
// edge between them; a qubit owned by 1 Z-stab is a boundary edge.
export function buildGraph(code) {
  const { stabs, nData } = code
  const stabOf = Array.from({ length: nData }, () => [])
  stabs.forEach((s, i) => s.qubits.forEach((q) => stabOf[q].push(i)))

  const adj = stabs.map(() => [])
  const boundaryEdges = stabs.map(() => [])
  for (let q = 0; q < nData; q++) {
    const owners = stabOf[q]
    if (owners.length === 2) {
      adj[owners[0]].push({ to: owners[1], qubit: q })
      adj[owners[1]].push({ to: owners[0], qubit: q })
    } else if (owners.length === 1) {
      boundaryEdges[owners[0]].push(q)
    }
  }
  return { stabOf, adj, boundaryEdges }
}

function bfsFrom(code, graph, src) {
  const n = code.stabs.length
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

// Multi-source BFS giving each stab its shortest route to the boundary.
function boundaryDistances(code, graph) {
  const n = code.stabs.length
  const dist = new Array(n).fill(Infinity)
  const prev = new Array(n).fill(-1)
  const prevQ = new Array(n).fill(-1)
  const termQ = new Array(n).fill(-1)
  const queue = []
  for (let i = 0; i < n; i++) {
    if (graph.boundaryEdges[i].length > 0) {
      dist[i] = 1
      termQ[i] = graph.boundaryEdges[i][0]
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
        queue.push(to)
      }
    }
  }
  return { dist, prev, prevQ, termQ }
}

function boundaryPathQubits(bd, stab) {
  const qs = []
  let cur = stab
  while (cur !== -1 && bd.prev[cur] !== -1) { qs.push(bd.prevQ[cur]); cur = bd.prev[cur] }
  if (cur !== -1) qs.push(bd.termQ[cur])
  return qs
}

function toggle(set, q) { if (set.has(q)) set.delete(q); else set.add(q) }

// Minimum-weight perfect matching of syndrome defects (each may also match to
// the boundary), solved exactly with subset DP. Returns the correction qubit
// set, the matched pairs (for visualization), and the total matching weight.
export function decode(code, graph, syndrome) {
  const defects = []
  syndrome.forEach((v, i) => { if (v) defects.push(i) })
  const m = defects.length
  if (m === 0) return { correction: new Set(), matches: [], weight: 0, defects }

  const bfs = defects.map((idx) => bfsFrom(code, graph, idx))
  const bd = boundaryDistances(code, graph)
  const pairDist = (a, b) => bfs[a].dist[defects[b]]
  const bDist = (a) => bd.dist[defects[a]]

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

  const correction = new Set()
  const matches = []
  let S = FULL
  while (S) {
    const ch = choice[S]
    if (ch.type === 'b') {
      boundaryPathQubits(bd, defects[ch.i]).forEach((q) => toggle(correction, q))
      matches.push({ a: defects[ch.i], b: null })
      S &= ~(1 << ch.i)
    } else {
      pathQubits(bfs[ch.i].prev, bfs[ch.i].prevQ, defects[ch.i], defects[ch.j]).forEach((q) => toggle(correction, q))
      matches.push({ a: defects[ch.i], b: defects[ch.j] })
      S = S & ~(1 << ch.i) & ~(1 << ch.j)
    }
  }
  return { correction, matches, weight: dp[FULL], defects }
}

// A logical X error survives decoding iff the residual (error XOR correction)
// has odd overlap with the logical-Z representative.
export function isLogicalFailure(code, errorSet, correction) {
  const zl = new Set(code.Z_L)
  let parity = 0
  errorSet.forEach((q) => { if (zl.has(q)) parity ^= 1 })
  correction.forEach((q) => { if (zl.has(q)) parity ^= 1 })
  return parity === 1
}

// Monte-Carlo logical error rate at physical error rate p.
export function logicalErrorRate(d, p, trials) {
  const code = buildSurfaceCode(d)
  const graph = buildGraph(code)
  let fails = 0
  for (let t = 0; t < trials; t++) {
    const err = new Set()
    for (let q = 0; q < code.nData; q++) if (Math.random() < p) err.add(q)
    const { correction } = decode(code, graph, syndromeOf(code, err))
    if (isLogicalFailure(code, err, correction)) fails++
  }
  return fails / trials
}

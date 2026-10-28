/**
 * Coupling maps, layout, routing and a small transpiler.
 *
 * The maths behind the lesson "Coupling Maps, SWAPs and Heavy Hex" and its
 * RoutingLab. Everything here is plain data and pure functions so the chapter
 * test and the lab test can pin the numbers the prose quotes.
 *
 *  - Coupling maps are graphs { name, n, edges, coords }: a line, a ring, a
 *    near-square grid, IBM's 27-qubit Falcon heavy hex map, all-to-all, or any
 *    edge list (the saved device snapshot's couplers, say).
 *  - Circuits are { n, gates: [{ name, qubits, theta? }] } on logical qubits.
 *  - unroll() rewrites to the basis {rz, sx, x, cx}, up to a global phase.
 *  - routeGreedy() moves the first qubit of each blocked gate along a shortest
 *    path, which costs exactly d − 1 SWAPs for a pair d apart.
 *  - routeSabre() is the SWAP-based heuristic search of Li, Ding and Xie
 *    (ASPLOS 2019): a front layer, a cost that is the mean distance of the
 *    front gates plus a weighted mean over a lookahead set, a decay factor
 *    that spreads SWAPs across qubits, and a release valve that routes one
 *    gate greedily if the search stalls. sabreLayout() is their reverse-pass
 *    trick: route forward, route the reversed circuit from where that ended,
 *    and start the real run from where the reverse pass ended.
 *  - cancelInverses(), mergeRotations() and resynthesize() are peephole
 *    passes; transpile() runs the whole pipeline and records each stage.
 *  - simulate() is a small state-vector check, used by the tests to prove a
 *    routed circuit does what the original did.
 *
 * Randomness is seeded (mulberry32), so every count is reproducible.
 */

const TAU = 2 * Math.PI

// ── seeded randomness ───────────────────────────────────────────────────────

export function rngFrom(seed = 1) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// ── coupling maps ───────────────────────────────────────────────────────────

const norm = (edges) => {
  const seen = new Set()
  const out = []
  for (const [a, b] of edges) {
    if (a === b) continue
    const k = a < b ? `${a}-${b}` : `${b}-${a}`
    if (seen.has(k)) continue
    seen.add(k)
    out.push(a < b ? [a, b] : [b, a])
  }
  return out
}

export function lineMap(n) {
  return {
    name: `Line of ${n}`,
    kind: 'line',
    n,
    edges: Array.from({ length: n - 1 }, (_, i) => [i, i + 1]),
    coords: Array.from({ length: n }, (_, i) => [i, 0]),
  }
}

export function ringMap(n) {
  return {
    name: `Ring of ${n}`,
    kind: 'ring',
    n,
    edges: norm([...Array.from({ length: n - 1 }, (_, i) => [i, i + 1]), [n - 1, 0]]),
    coords: Array.from({ length: n }, (_, i) => {
      const a = (TAU * i) / n - Math.PI / 2
      return [Math.cos(a) * n / TAU, Math.sin(a) * n / TAU]
    }),
  }
}

/** A grid filled row by row with exactly n qubits, rows of `cols` (default the
 *  smallest side that fits), each joined to its right and lower neighbour. */
export function gridMap(n, cols = Math.ceil(Math.sqrt(n))) {
  const edges = []
  for (let i = 0; i < n; i += 1) {
    if ((i + 1) % cols !== 0 && i + 1 < n) edges.push([i, i + 1])
    if (i + cols < n) edges.push([i, i + cols])
  }
  return {
    name: `Square grid of ${n}`,
    kind: 'grid',
    n,
    edges,
    coords: Array.from({ length: n }, (_, i) => [i % cols, Math.floor(i / cols)]),
  }
}

/* IBM's 27-qubit Falcon processors (ibmq_montreal, ibm_kolkata and their
   siblings) share this published coupling map. Coordinates are [column, row]
   as Qiskit draws the chip. */
const FALCON_EDGES = [
  [0, 1], [1, 2], [1, 4], [2, 3], [3, 5], [4, 7], [5, 8], [6, 7], [7, 10],
  [8, 9], [8, 11], [10, 12], [11, 14], [12, 13], [12, 15], [13, 14], [14, 16],
  [15, 18], [16, 19], [17, 18], [18, 21], [19, 20], [19, 22], [21, 23],
  [22, 25], [23, 24], [24, 25], [25, 26],
]
const FALCON_RC = [
  [1, 0], [1, 1], [2, 1], [3, 1], [1, 2], [3, 2], [0, 3], [1, 3], [3, 3], [4, 3],
  [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [1, 6], [3, 6], [0, 7], [1, 7], [3, 7],
  [4, 7], [1, 8], [3, 8], [1, 9], [2, 9], [3, 9], [3, 10],
]

export function heavyHexMap() {
  return {
    name: 'Heavy hex (27-qubit Falcon)',
    kind: 'heavyhex',
    n: 27,
    edges: FALCON_EDGES.map((e) => [...e]),
    coords: FALCON_RC.map(([r, c]) => [c, r]),
  }
}

export function allToAllMap(n) {
  const edges = []
  for (let a = 0; a < n; a += 1) for (let b = a + 1; b < n; b += 1) edges.push([a, b])
  return { ...ringMap(n), name: `All to all, ${n}`, kind: 'all', edges }
}

/** A map from a device's coupler list ({ pair: [a, b] } or [a, b]). */
export function fromCouplers(n, couplers, name = 'Device') {
  const edges = norm(couplers.map((c) => (Array.isArray(c) ? c : c.pair)))
  return { name, kind: 'device', n, edges, coords: null }
}

export function adjacency(map) {
  const adj = Array.from({ length: map.n }, () => [])
  for (const [a, b] of map.edges) { adj[a].push(b); adj[b].push(a) }
  for (const list of adj) list.sort((x, y) => x - y)
  return adj
}

/** All-pairs hop distances by breadth-first search (Infinity if unreachable). */
export function distances(map) {
  const adj = adjacency(map)
  return Array.from({ length: map.n }, (_, s) => {
    const d = Array(map.n).fill(Infinity)
    d[s] = 0
    const queue = [s]
    for (let k = 0; k < queue.length; k += 1) {
      const u = queue[k]
      for (const v of adj[u]) if (d[v] === Infinity) { d[v] = d[u] + 1; queue.push(v) }
    }
    return d
  })
}

/** A shortest path from a to b, preferring lower-numbered neighbours. */
export function shortestPath(map, a, b, adj = adjacency(map)) {
  const prev = Array(map.n).fill(-1)
  const seen = Array(map.n).fill(false)
  seen[a] = true
  const queue = [a]
  for (let k = 0; k < queue.length; k += 1) {
    const u = queue[k]
    if (u === b) break
    for (const v of adj[u]) if (!seen[v]) { seen[v] = true; prev[v] = u; queue.push(v) }
  }
  if (!seen[b]) return null
  const path = [b]
  while (path[0] !== a) path.unshift(prev[path[0]])
  return path
}

export function graphStats(map) {
  const adj = adjacency(map)
  const deg = adj.map((l) => l.length)
  const D = distances(map)
  let diameter = 0
  let total = 0
  for (let a = 0; a < map.n; a += 1) {
    for (let b = a + 1; b < map.n; b += 1) {
      diameter = Math.max(diameter, D[a][b])
      total += D[a][b]
    }
  }
  const counts = {}
  for (const d of deg) counts[d] = (counts[d] || 0) + 1
  return {
    n: map.n,
    edges: map.edges.length,
    maxDegree: Math.max(...deg),
    minDegree: Math.min(...deg),
    meanDegree: (2 * map.edges.length) / map.n,
    degreeCounts: counts,
    diameter,
    meanDistance: total / ((map.n * (map.n - 1)) / 2),
  }
}

// ── SWAP cost on its own ────────────────────────────────────────────────────

/** A CNOT between qubits d hops apart: d − 1 SWAPs, three CNOTs each, plus
 *  the CNOT itself. */
export function swapCost(d) {
  const swaps = Math.max(0, d - 1)
  return { swaps, cnots: 3 * swaps + 1 }
}

// ── circuits ────────────────────────────────────────────────────────────────

const g1 = (name, q, theta) => (theta === undefined ? { name, qubits: [q] } : { name, qubits: [q], theta })
const g2 = (name, a, b, theta) => (theta === undefined ? { name, qubits: [a, b] } : { name, qubits: [a, b], theta })

/** GHZ on n qubits: H on qubit 0, then a chain of CNOTs 0→1→2…. */
export function ghzCircuit(n) {
  const gates = [g1('h', 0)]
  for (let i = 0; i + 1 < n; i += 1) gates.push(g2('cx', i, i + 1))
  return { name: `GHZ ${n}`, n, gates }
}

/** The QFT on n qubits as H and controlled phases, without the final
 *  reversal SWAPs (a relabelling of the outputs absorbs them). */
export function qftCircuit(n) {
  const gates = []
  for (let i = 0; i < n; i += 1) {
    gates.push(g1('h', i))
    for (let j = i + 1; j < n; j += 1) gates.push(g2('cp', j, i, Math.PI / 2 ** (j - i)))
  }
  return { name: `QFT ${n}`, n, gates }
}

/** `layers` layers, each a random rotation and √X on every qubit, then CNOTs on
 *  a random pairing of the qubits. Seeded. */
export function randomCircuit(n, layers, seed = 1) {
  const r = rngFrom(seed)
  const gates = []
  for (let l = 0; l < layers; l += 1) {
    for (let q = 0; q < n; q += 1) {
      gates.push(g1('rz', q, Math.round(r() * 8) * (Math.PI / 4)))
      gates.push(g1('sx', q))
    }
    const order = Array.from({ length: n }, (_, i) => i)
    for (let i = n - 1; i > 0; i -= 1) {
      const j = Math.floor(r() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]]
    }
    for (let i = 0; i + 1 < n; i += 2) gates.push(g2('cx', order[i], order[i + 1]))
  }
  return { name: `Random ${n}×${layers}`, n, gates }
}

export const isTwoQubit = (g) => g.qubits.length === 2

// ── unrolling to the basis {rz, sx, x, cx} ──────────────────────────────────

const H_SEQ = (q) => [g1('rz', q, Math.PI / 2), g1('sx', q), g1('rz', q, Math.PI / 2)]

export function unrollGate(g) {
  const [a, b] = g.qubits
  switch (g.name) {
    case 'rz': case 'sx': case 'x': case 'cx': return [g]
    case 'h': return H_SEQ(a)
    case 'z': return [g1('rz', a, Math.PI)]
    case 's': return [g1('rz', a, Math.PI / 2)]
    case 'sdg': return [g1('rz', a, -Math.PI / 2)]
    case 't': return [g1('rz', a, Math.PI / 4)]
    case 'tdg': return [g1('rz', a, -Math.PI / 4)]
    case 'p': return [g1('rz', a, g.theta)]
    case 'rx': return [...H_SEQ(a), g1('rz', a, g.theta), ...H_SEQ(a)]
    case 'rzz': return [g2('cx', a, b), g1('rz', b, g.theta), g2('cx', a, b)]
    case 'cz': return [...H_SEQ(b), g2('cx', a, b), ...H_SEQ(b)]
    case 'cp': return [
      g1('rz', a, g.theta / 2), g2('cx', a, b), g1('rz', b, -g.theta / 2), g2('cx', a, b), g1('rz', b, g.theta / 2),
    ]
    case 'swap': return [g2('cx', a, b), g2('cx', b, a), g2('cx', a, b)]
    default: throw new Error(`No rule to unroll ${g.name}.`)
  }
}

export function unroll(gates) {
  return gates.flatMap(unrollGate)
}

// ── counting ────────────────────────────────────────────────────────────────

/** ASAP layers: each gate goes one layer after the latest gate on its qubits. */
export function schedule(gates) {
  const level = new Map()
  const layerOf = gates.map((g) => {
    const t = Math.max(0, ...g.qubits.map((q) => level.get(q) || 0)) + 1
    for (const q of g.qubits) level.set(q, t)
    return t
  })
  return { layerOf, depth: Math.max(0, ...layerOf) }
}

export function depth(gates) {
  return schedule(gates).depth
}

/** Counts for a gate list, with every SWAP counted as its three CNOTs. */
export function countGates(gates) {
  const flat = gates.flatMap((g) => (g.name === 'swap' ? unrollGate(g) : [g]))
  const twoQ = flat.filter(isTwoQubit).length
  return {
    swaps: gates.filter((g) => g.name === 'swap').length,
    twoQ,
    oneQ: flat.length - twoQ,
    total: flat.length,
    depth: depth(flat),
    qubits: new Set(flat.flatMap((g) => g.qubits)).size,
  }
}

// ── layouts ─────────────────────────────────────────────────────────────────

/** Extend a layout (logical → physical for the first k logical qubits) to a
 *  full permutation, giving the spare physical qubits to placeholder logical
 *  qubits in increasing order. */
function fullLayout(layout, nPhys) {
  const used = new Set(layout)
  const out = layout.slice()
  for (let p = 0; p < nPhys; p += 1) if (!used.has(p)) out.push(p)
  return out
}

export function trivialLayout(nLogical) {
  return Array.from({ length: nLogical }, (_, i) => i)
}

// ── routers ─────────────────────────────────────────────────────────────────

function makeState(map, layout) {
  const l2p = fullLayout(layout, map.n)
  const p2l = Array(map.n)
  l2p.forEach((p, l) => { p2l[p] = l })
  return {
    l2p,
    p2l,
    swap(p, q) {
      const a = p2l[p]
      const b = p2l[q]
      p2l[p] = b
      p2l[q] = a
      l2p[a] = q
      l2p[b] = p
    },
  }
}

const onPhys = (g, l2p) => ({ ...g, qubits: g.qubits.map((q) => l2p[q]) })

function finish(circuit, out, state, layout, steps) {
  return {
    gates: out,
    initialLayout: layout.slice(0, circuit.n),
    finalLayout: state.l2p.slice(0, circuit.n),
    steps,
    ...countGates(out),
  }
}

/**
 * The greedy router: take the gates in order; when a two-qubit gate's qubits
 * are d > 1 apart, SWAP its first qubit along a shortest path until they are
 * neighbours. That costs exactly d − 1 SWAPs for that gate, and ignores every
 * later gate.
 */
export function routeGreedy(circuit, map, layout = trivialLayout(circuit.n)) {
  const adj = adjacency(map)
  const D = distances(map)
  const st = makeState(map, layout)
  const out = []
  const steps = []
  circuit.gates.forEach((g, i) => {
    if (isTwoQubit(g)) {
      const [a, b] = g.qubits
      while (D[st.l2p[a]][st.l2p[b]] > 1) {
        const path = shortestPath(map, st.l2p[a], st.l2p[b], adj)
        const sw = [path[0], path[1]]
        st.swap(sw[0], sw[1])
        out.push({ name: 'swap', qubits: sw, routing: true })
        steps.push({ swap: sw, forGate: i })
      }
    }
    out.push(onPhys(g, st.l2p))
  })
  return finish(circuit, out, st, layout, steps)
}

/**
 * SABRE (Li, Ding and Xie 2019).
 *
 * Options: lookahead (size of the extended set, 20 in the paper), weight W of
 * the extended set (0.5), decay δ (0.001, reset every 5 SWAPs or when a gate
 * runs), seed for tie-breaks.
 */
export function routeSabre(circuit, map, layout = trivialLayout(circuit.n), opts = {}) {
  const { lookahead = 20, weight = 0.5, decayStep = 0.001, seed = 1 } = opts
  const rand = rngFrom(seed)
  const adj = adjacency(map)
  const D = distances(map)
  const st = makeState(map, layout)
  const gates = circuit.gates
  const n = gates.length

  // Dependency DAG: each gate waits for the previous gate on each of its qubits.
  const succ = Array.from({ length: n }, () => [])
  const indeg = Array(n).fill(0)
  const last = new Map()
  gates.forEach((g, i) => {
    const preds = new Set()
    for (const q of g.qubits) if (last.has(q)) preds.add(last.get(q))
    for (const p of preds) { succ[p].push(i); indeg[i] += 1 }
    for (const q of g.qubits) last.set(q, i)
  })

  let front = []
  for (let i = 0; i < n; i += 1) if (indeg[i] === 0) front.push(i)
  const decay = Array(map.n).fill(1)
  const out = []
  const steps = []
  let sinceRun = 0
  let sinceReset = 0
  const diameter = graphStats(map).diameter
  const valve = 10 * Math.max(1, diameter)

  const dist = (g, l2p) => D[l2p[g.qubits[0]]][l2p[g.qubits[1]]]
  const release = (i) => {
    for (const s of succ[i]) { indeg[s] -= 1; if (indeg[s] === 0) front.push(s) }
  }

  while (front.length) {
    front.sort((x, y) => x - y)
    const ready = front.filter((i) => !isTwoQubit(gates[i]) || dist(gates[i], st.l2p) === 1)
    if (ready.length) {
      front = front.filter((i) => !ready.includes(i))
      for (const i of ready) { out.push(onPhys(gates[i], st.l2p)); release(i) }
      decay.fill(1)
      sinceRun = 0
      sinceReset = 0
      continue
    }

    if (sinceRun >= valve) {
      // Release valve: route the oldest front gate along a shortest path.
      const g = gates[front[0]]
      const [a, b] = g.qubits
      while (D[st.l2p[a]][st.l2p[b]] > 1) {
        const path = shortestPath(map, st.l2p[a], st.l2p[b], adj)
        st.swap(path[0], path[1])
        out.push({ name: 'swap', qubits: [path[0], path[1]], routing: true })
        steps.push({ swap: [path[0], path[1]], forGate: front[0] })
      }
      sinceRun = 0
      continue
    }

    // Extended set: the next two-qubit gates after the front layer, breadth first.
    const ext = []
    const seen = new Set(front)
    const queue = [...front]
    for (let k = 0; k < queue.length && ext.length < lookahead; k += 1) {
      for (const s of succ[queue[k]]) {
        if (seen.has(s)) continue
        seen.add(s)
        queue.push(s)
        if (isTwoQubit(gates[s])) { ext.push(s); if (ext.length >= lookahead) break }
      }
    }

    const cands = new Map()
    for (const i of front) {
      for (const l of gates[i].qubits) {
        const p = st.l2p[l]
        for (const q of adj[p]) cands.set(p < q ? `${p}-${q}` : `${q}-${p}`, p < q ? [p, q] : [q, p])
      }
    }

    let best = Infinity
    let ties = []
    for (const [p, q] of cands.values()) {
      const l2p = st.l2p.slice()
      const a = st.p2l[p]
      const b = st.p2l[q]
      l2p[a] = q
      l2p[b] = p
      let h = front.reduce((s, i) => s + dist(gates[i], l2p), 0) / front.length
      if (ext.length) h += (weight * ext.reduce((s, i) => s + dist(gates[i], l2p), 0)) / ext.length
      h *= Math.max(decay[p], decay[q])
      if (h < best - 1e-12) { best = h; ties = [[p, q]] } else if (Math.abs(h - best) <= 1e-12) ties.push([p, q])
    }
    const pick = ties[Math.floor(rand() * ties.length)]
    st.swap(pick[0], pick[1])
    out.push({ name: 'swap', qubits: pick, routing: true })
    steps.push({ swap: pick, forGate: front[0] })
    decay[pick[0]] += decayStep
    decay[pick[1]] += decayStep
    sinceRun += 1
    sinceReset += 1
    if (sinceReset >= 5) { decay.fill(1); sinceReset = 0 }
  }
  return finish(circuit, out, st, layout, steps)
}

export function route(circuit, map, layout, router = 'sabre', opts = {}) {
  return router === 'greedy' ? routeGreedy(circuit, map, layout) : routeSabre(circuit, map, layout, opts)
}

const reversed = (c) => ({ ...c, gates: c.gates.slice().reverse() })

/**
 * SABRE's layout search: from a starting layout, route forward, then route
 * the reversed circuit starting where the forward pass ended; where the
 * reverse pass ends is a layout that suits the start of the circuit. Several
 * starts (the trivial layout and seeded random ones) are tried, each with
 * `rounds` forward and backward passes, and the layout whose forward routing
 * needs the fewest SWAPs wins.
 */
export function sabreLayout(circuit, map, opts = {}) {
  const { trials = 8, rounds = 2, seed = 1 } = opts
  const rand = rngFrom(seed * 7919 + 1)
  const starts = [trivialLayout(circuit.n)]
  for (let t = 1; t < trials; t += 1) {
    const perm = Array.from({ length: map.n }, (_, i) => i)
    for (let i = map.n - 1; i > 0; i -= 1) {
      const j = Math.floor(rand() * (i + 1));
      [perm[i], perm[j]] = [perm[j], perm[i]]
    }
    starts.push(perm.slice(0, circuit.n))
  }
  const rev = reversed(circuit)
  let best = null
  starts.forEach((start, t) => {
    let layout = start
    for (let r = 0; r < rounds; r += 1) {
      const fwd = routeSabre(circuit, map, layout, { seed: seed + t })
      const back = routeSabre(rev, map, fwd.finalLayout, { seed: seed + t })
      layout = back.finalLayout
    }
    const score = routeSabre(circuit, map, layout, { seed }).swaps
    if (!best || score < best.score) best = { layout, score }
  })
  return best.layout
}

// ── success estimate ────────────────────────────────────────────────────────

/**
 * The chance a run has no error, in the simplest model: every one-qubit gate
 * succeeds with 1 − e1, every two-qubit gate with 1 − e2, independently, and
 * each active qubit decoheres as exp(−t / T) over the run time
 * t = depth × layer time.
 */
export function successEstimate(counts, { e1 = 0, e2 = 0, layerUs = 0, coherenceUs = Infinity } = {}) {
  const gate = (1 - e1) ** counts.oneQ * (1 - e2) ** counts.twoQ
  const idle = Number.isFinite(coherenceUs) && layerUs > 0
    ? Math.exp(-(counts.qubits * counts.depth * layerUs) / coherenceUs)
    : 1
  return { gate, idle, total: gate * idle }
}

// ── optimisation passes ─────────────────────────────────────────────────────

const INVERSE = { h: 'h', x: 'x', cx: 'cx', cz: 'cz', swap: 'swap', s: 'sdg', sdg: 's', t: 'tdg', tdg: 't', z: 'z' }
const SYMMETRIC = new Set(['cz', 'swap'])

const sameQubits = (a, b) => {
  if (a.qubits.length !== b.qubits.length) return false
  if (SYMMETRIC.has(a.name)) return [...a.qubits].sort().join() === [...b.qubits].sort().join()
  return a.qubits.every((q, i) => q === b.qubits[i])
}

/** The index of the next gate after i on each of gate i's qubits (−1 if none). */
function nextOn(gates, i) {
  return gates[i].qubits.map((q) => {
    for (let j = i + 1; j < gates.length; j += 1) if (gates[j].qubits.includes(q)) return j
    return -1
  })
}

/** Remove pairs of mutually inverse gates with nothing between them on their
 *  qubits (H H, X X, CX CX on the same control and target, S S†, ...). */
export function cancelInverses(gates) {
  let cur = gates.slice()
  let changed = true
  while (changed) {
    changed = false
    for (let i = 0; i < cur.length; i += 1) {
      const inv = INVERSE[cur[i].name]
      if (!inv) continue
      const nx = nextOn(cur, i)
      const j = nx[0]
      if (j < 0 || nx.some((k) => k !== j)) continue
      if (cur[j].name === inv && sameQubits(cur[i], cur[j])) {
        cur = cur.filter((_, k) => k !== i && k !== j)
        changed = true
        break
      }
    }
  }
  return cur
}

const wrap = (a) => {
  let t = a % (2 * TAU)
  if (t > TAU) t -= 2 * TAU
  if (t <= -TAU) t += 2 * TAU
  return t
}
const isZeroAngle = (a) => Math.abs(((a % TAU) + TAU) % TAU) < 1e-9 || Math.abs((((a % TAU) + TAU) % TAU) - TAU) < 1e-9

/** Merge neighbouring RZ rotations on one qubit and drop any that come to a
 *  multiple of 2π (a global phase). */
export function mergeRotations(gates) {
  let cur = gates.slice()
  let changed = true
  while (changed) {
    changed = false
    for (let i = 0; i < cur.length; i += 1) {
      if (cur[i].name !== 'rz') continue
      if (isZeroAngle(cur[i].theta)) { cur = cur.filter((_, k) => k !== i); changed = true; break }
      const [j] = nextOn(cur, i)
      if (j >= 0 && cur[j].name === 'rz') {
        const merged = g1('rz', cur[i].qubits[0], wrap(cur[i].theta + cur[j].theta))
        cur = cur.flatMap((g, k) => (k === i ? [merged] : k === j ? [] : [g]))
        changed = true
        break
      }
    }
  }
  return cur
}

// 2 × 2 complex matrices as [[re, im], [re, im]; [re, im], [re, im]] flattened.
const C = (re, im = 0) => [re, im]
const cm = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]
const ca = (a, b) => [a[0] + b[0], a[1] + b[1]]
const mm = (A, B) => [
  ca(cm(A[0], B[0]), cm(A[1], B[2])), ca(cm(A[0], B[1]), cm(A[1], B[3])),
  ca(cm(A[2], B[0]), cm(A[3], B[2])), ca(cm(A[2], B[1]), cm(A[3], B[3])),
]
const ei = (t) => C(Math.cos(t), Math.sin(t))

export function oneQubitMatrix(g) {
  const h = Math.SQRT1_2
  switch (g.name) {
    case 'rz': return [ei(-g.theta / 2), C(0), C(0), ei(g.theta / 2)]
    case 'sx': return [C(0.5, 0.5), C(0.5, -0.5), C(0.5, -0.5), C(0.5, 0.5)]
    case 'x': return [C(0), C(1), C(1), C(0)]
    case 'h': return [C(h), C(h), C(h), C(-h)]
    case 'z': return [C(1), C(0), C(0), C(-1)]
    case 's': return [C(1), C(0), C(0), C(0, 1)]
    case 'sdg': return [C(1), C(0), C(0), C(0, -1)]
    case 't': return [C(1), C(0), C(0), ei(Math.PI / 4)]
    case 'tdg': return [C(1), C(0), C(0), ei(-Math.PI / 4)]
    case 'p': return [C(1), C(0), C(0), ei(g.theta)]
    default: throw new Error(`No matrix for ${g.name}.`)
  }
}

/** The product of a run of one-qubit gates, in circuit order. */
export function runMatrix(run) {
  return run.reduce((U, g) => mm(oneQubitMatrix(g), U), [C(1), C(0), C(0), C(1)])
}

const arg = (z) => Math.atan2(z[1], z[0])
const mag = (z) => Math.hypot(z[0], z[1])

/** Rewrite a one-qubit unitary as rz(λ) · sx · rz(θ + π) · sx · rz(φ + π), in
 *  circuit order, dropping rotations that vanish; a diagonal unitary becomes a
 *  single rz. Correct up to a global phase. */
export function zsx(U, q) {
  const theta = 2 * Math.atan2(mag(U[2]), mag(U[0]))
  let phi
  let lam
  if (mag(U[2]) < 1e-9) {
    phi = arg(U[3]) - arg(U[0])
    lam = 0
    return isZeroAngle(phi) ? [] : [g1('rz', q, wrap(phi))]
  }
  if (mag(U[0]) < 1e-9) {
    phi = arg(U[2]) - arg(C(-U[1][0], -U[1][1]))
    lam = 0
  } else {
    phi = arg(U[2]) - arg(U[0])
    lam = arg(C(-U[1][0], -U[1][1])) - arg(U[0])
  }
  return [
    g1('rz', q, wrap(lam)), g1('sx', q), g1('rz', q, wrap(theta + Math.PI)), g1('sx', q), g1('rz', q, wrap(phi + Math.PI)),
  ].filter((g) => g.name !== 'rz' || !isZeroAngle(g.theta))
}

/** One-qubit resynthesis: every maximal run of one-qubit gates on a qubit is
 *  replaced by its ZSX form when that is shorter. */
export function resynthesize(gates) {
  const out = []
  const pending = new Map() // qubit → run of one-qubit gates
  const flush = (q) => {
    const run = pending.get(q)
    if (!run || !run.length) return
    pending.delete(q)
    const syn = zsx(runMatrix(run), q)
    out.push(...(syn.length < run.length ? syn : run))
  }
  for (const g of gates) {
    if (g.qubits.length === 1) {
      const q = g.qubits[0]
      if (!pending.has(q)) pending.set(q, [])
      pending.get(q).push(g)
    } else {
      for (const q of g.qubits) flush(q)
      out.push(g)
    }
  }
  for (const q of [...pending.keys()]) flush(q)
  return out
}

export function optimize(gates) {
  let cur = gates
  for (;;) {
    const next = resynthesize(mergeRotations(cancelInverses(cur)))
    if (next.length === cur.length) return next
    cur = next
  }
}

// ── the pipeline ────────────────────────────────────────────────────────────

/**
 * Unroll, choose a layout, route, expand SWAPs into CNOTs, optimise and
 * schedule, recording the gate counts after each stage.
 */
export function transpile(circuit, map, { layout = 'sabre', router = 'sabre', seed = 1, optimise = true } = {}) {
  const stages = []
  const record = (stage, gates) => stages.push({ stage, gates, ...countGates(gates) })
  record('Input', circuit.gates)
  const flat = { ...circuit, gates: unroll(circuit.gates) }
  record('Unroll to basis', flat.gates)
  const start = layout === 'sabre' ? sabreLayout(flat, map, { seed }) : trivialLayout(circuit.n)
  const routed = route(flat, map, start, router, { seed })
  record('Layout and routing', routed.gates)
  let final = unroll(routed.gates)
  if (optimise) {
    final = cancelInverses(final)
    record('Cancel inverse pairs', final)
    final = mergeRotations(final)
    record('Merge rotations', final)
    final = resynthesize(final)
    record('Resynthesize one-qubit runs', final)
    const settled = optimize(final)
    if (settled.length !== final.length) { final = settled; record('Repeat to a fixed point', final) }
  }
  return { stages, routed, layout: start, finalLayout: routed.finalLayout, gates: final, ...countGates(final) }
}

// ── a state-vector check ────────────────────────────────────────────────────

/** Apply a gate list to |0…0⟩ on n qubits (qubit q is bit q of the index).
 *  Returns the amplitudes as [re, im] pairs. For tests and small n only. */
export function simulate(gates, n) {
  const dim = 2 ** n
  let s = Array.from({ length: dim }, (_, i) => (i === 0 ? [1, 0] : [0, 0]))
  for (const g of gates) {
    if (g.qubits.length === 1) {
      const U = oneQubitMatrix(g)
      const bit = 1 << g.qubits[0]
      const t = s.map((x) => x.slice())
      for (let i = 0; i < dim; i += 1) {
        if (i & bit) continue
        const a = s[i]
        const b = s[i | bit]
        t[i] = ca(cm(U[0], a), cm(U[1], b))
        t[i | bit] = ca(cm(U[2], a), cm(U[3], b))
      }
      s = t
    } else {
      const [a, b] = g.qubits
      const ba = 1 << a
      const bb = 1 << b
      if (g.name === 'cx') {
        const t = s.map((x) => x.slice())
        for (let i = 0; i < dim; i += 1) if (i & ba) t[i] = s[i ^ bb]
        s = t
      } else if (g.name === 'swap') {
        const t = s.map((x) => x.slice())
        for (let i = 0; i < dim; i += 1) {
          const j = ((i & ba) ? bb : 0) | ((i & bb) ? ba : 0) | (i & ~(ba | bb))
          t[j] = s[i]
        }
        s = t
      } else if (g.name === 'cz' || g.name === 'cp') {
        const ph = g.name === 'cz' ? Math.PI : g.theta
        s = s.map((x, i) => ((i & ba) && (i & bb) ? cm(x, ei(ph)) : x))
      } else {
        throw new Error(`No simulation for ${g.name}.`)
      }
    }
  }
  return s
}

/** |⟨a|b⟩|, which is 1 when two states agree up to a global phase. */
export function overlap(a, b) {
  let re = 0
  let im = 0
  for (let i = 0; i < a.length; i += 1) {
    re += a[i][0] * b[i][0] + a[i][1] * b[i][1]
    im += a[i][0] * b[i][1] - a[i][1] * b[i][0]
  }
  return Math.hypot(re, im)
}

/** Read a physical state back into logical order using a final layout. */
export function toLogical(physState, finalLayout, nLogical) {
  const out = Array.from({ length: 2 ** nLogical }, () => [0, 0])
  physState.forEach((amp, idx) => {
    if (amp[0] === 0 && amp[1] === 0) return
    let l = 0
    for (let q = 0; q < nLogical; q += 1) if (idx & (1 << finalLayout[q])) l |= 1 << q
    out[l] = ca(out[l], amp)
  })
  return out
}

/** One QAOA layer for MaxCut on a triangle: H on every qubit, a ZZ rotation
 *  on each edge (1-2, then 0-1, then 0-2) and an X rotation on every qubit. All
 *  three pairs interact, so a line of three cannot run it without a SWAP. */
export function qaoaTriangle(gamma = Math.PI / 4, beta = Math.PI / 4) {
  return {
    name: 'QAOA on a triangle',
    n: 3,
    gates: [
      g1('h', 0), g1('h', 1), g1('h', 2),
      g2('rzz', 1, 2, gamma), g2('rzz', 0, 1, gamma), g2('rzz', 0, 2, gamma),
      g1('rx', 0, beta), g1('rx', 1, beta), g1('rx', 2, beta),
    ],
  }
}

/** Replay a routing's SWAPs from its initial layout and return the layout
 *  (logical → physical) after the first k of them. */
export function layoutAfter(routed, k) {
  const l2p = routed.initialLayout.slice()
  for (const { swap } of routed.steps.slice(0, k)) {
    const [p, q] = swap
    for (let l = 0; l < l2p.length; l += 1) {
      if (l2p[l] === p) l2p[l] = q
      else if (l2p[l] === q) l2p[l] = p
    }
  }
  return l2p
}

// ── the maps the lesson uses ────────────────────────────────────────────────

export const LESSON_MAPS = {
  line: () => lineMap(27),
  ring: () => ringMap(27),
  grid: () => gridMap(27),
  heavyhex: () => heavyHexMap(),
  all: () => allToAllMap(27),
}

export const CIRCUITS = {
  ghz: (n) => ghzCircuit(n),
  qft: (n) => qftCircuit(n),
  random: (n, seed = 1) => randomCircuit(n, n, seed),
}

/** The error rates the lesson quotes. Illustrative round numbers in the range
 *  of 2023 to 2026 superconducting devices, not one machine's calibration. */
export const ILLUSTRATIVE = { e1: 0.0003, e2: 0.005, layerUs: 0.1, coherenceUs: 200 }

/** Route a lesson circuit end to end the way the lab does: unroll, choose the
 *  layout, route. */
export function routeLesson(circuit, map, { layout = 'sabre', router = 'sabre', seed = 1 } = {}) {
  const flat = { ...circuit, gates: unroll(circuit.gates) }
  const start = layout === 'sabre' ? sabreLayout(flat, map, { seed }) : trivialLayout(circuit.n)
  return route(flat, map, start, router, { seed })
}

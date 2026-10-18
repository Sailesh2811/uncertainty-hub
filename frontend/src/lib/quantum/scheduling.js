// Jobs on two machines as a constrained QAOA problem: the encoding, the
// penalty and the critical penalty weight, two mixers, an optimiser, and a
// small hardware model (routing cost, noise, shots).
//
// Conventions, shared with the project's code track
// (backend/content/projects/qaoa-logistics-scheduling.json):
//   - two machines, A = 0 and B = 1. Variable v = 2j + m means "job j runs on
//     machine m", and it is bit v of a basis index (Qiskit's little-endian
//     order). Job j's two bits are 2j (A) and 2j + 1 (B).
//   - loads L_m = Σ_j p_j x_{j,m}; penalty P(x) = Σ_j (x_{j,A} + x_{j,B} - 1)²,
//     zero exactly when every job is on one machine (a legal schedule).
//   - two objectives that agree on every legal schedule:
//       'imbalance'  (L_A - L_B)²
//       'squares'    L_A² + L_B²
//     On a legal schedule L_A + L_B = W (the total work), so
//     L_A² + L_B² = (W² + (L_A - L_B)²) / 2 and the makespan is
//     (W + |L_A - L_B|) / 2: both rank legal schedules by makespan.
//   - cost f(x) = objective(x) + λ P(x).
//   - cost layer U_C(γ) = exp(-iγ f): multiplies |x> by exp(-iγ f(x)). In a
//     circuit, with f = offset + Σ h_v Z_v + Σ J_uv Z_u Z_v, it is rz(2γ h_v)
//     and rzz(2γ J_uv); the offset is a global phase.
//   - X mixer: rx(2β) on every qubit, starting from |+>^n.
//   - XY mixer: per job, exp(-iβ (XX + YY)/2) on its two qubits, which is
//     Qiskit's XXPlusYYGate(2β). It starts from (|01> + |10>)/√2 per job, so
//     every job is on exactly one machine and stays there.

import { nelderMead, interpolateAngles, routingCost } from './qaoa.js'

export const MACHINES = ['A', 'B']

export const OBJECTIVES = [
  { id: 'imbalance', label: 'Imbalance' },
  { id: 'squares', label: 'Sum of squares' },
]

export const MIXERS = [
  { id: 'x', label: 'X mixer + penalty', blurb: 'rx on every qubit. Any bitstring can appear, so the penalty λ has to push illegal ones away.' },
  { id: 'xy', label: 'XY mixer', blurb: 'Swaps a job between its two machines. Starts legal and stays legal, so λ is not needed.' },
]

/** Loads, penalty and legality of basis state x. */
export function analyse(jobs, x) {
  let a = 0
  let b = 0
  let penalty = 0
  for (let j = 0; j < jobs.length; j++) {
    const onA = (x >> (2 * j)) & 1
    const onB = (x >> (2 * j + 1)) & 1
    a += jobs[j] * onA
    b += jobs[j] * onB
    penalty += (onA + onB - 1) ** 2
  }
  return { loads: [a, b], penalty, feasible: penalty === 0, makespan: Math.max(a, b) }
}

export function objectiveValue(objective, [a, b]) {
  return objective === 'squares' ? a * a + b * b : (a - b) * (a - b)
}

/** Machine label per job for state x: 'A', 'B', '×' (both) or '·' (neither). */
export function scheduleLabel(jobs, x) {
  return jobs.map((_, j) => {
    const onA = (x >> (2 * j)) & 1
    const onB = (x >> (2 * j + 1)) & 1
    if (onA && onB) return '×'
    if (onA) return 'A'
    if (onB) return 'B'
    return '·'
  })
}

/**
 * The smallest penalty weight that makes every illegal state cost more than
 * the best legal one:  λ* = max over illegal x with obj(x) < OPT of
 * (OPT - obj(x)) / P(x). For λ > λ* the minimum of f is legal; at or below
 * it, some illegal schedule costs as little or less, and a perfect optimiser
 * may return it. `witness` is the illegal state that sets λ*.
 */
export function criticalLambda(jobs, objective) {
  const n = 2 * jobs.length
  const dim = 1 << n
  let opt = Infinity
  for (let x = 0; x < dim; x++) {
    const s = analyse(jobs, x)
    if (s.feasible) opt = Math.min(opt, objectiveValue(objective, s.loads))
  }
  let lambda = 0
  let witness = -1
  for (let x = 0; x < dim; x++) {
    const s = analyse(jobs, x)
    if (s.feasible) continue
    const gap = (opt - objectiveValue(objective, s.loads)) / s.penalty
    if (gap > lambda) { lambda = gap; witness = x }
  }
  return { lambda, witness, opt }
}

/** Every number the lab needs about one instance, for every basis state. */
export function buildTable(jobs, objective, lambda) {
  const J = jobs.length
  const n = 2 * J
  const dim = 1 << n
  const cost = new Float64Array(dim)
  const obj = new Float64Array(dim)
  const feasible = new Uint8Array(dim)
  const makespan = new Int32Array(dim)
  let optMakespan = Infinity
  let ground = 0
  for (let x = 0; x < dim; x++) {
    const s = analyse(jobs, x)
    obj[x] = objectiveValue(objective, s.loads)
    cost[x] = obj[x] + lambda * s.penalty
    feasible[x] = s.feasible ? 1 : 0
    makespan[x] = s.makespan
    if (s.feasible) optMakespan = Math.min(optMakespan, s.makespan)
    if (cost[x] < cost[ground]) ground = x
  }
  const isOpt = new Uint8Array(dim)
  let optCount = 0
  for (let x = 0; x < dim; x++) if (feasible[x] && makespan[x] === optMakespan) { isOpt[x] = 1; optCount++ }
  const makespans = [...new Set([...makespan].filter((_, x) => feasible[x]))].sort((a, b) => a - b)
  let mean = 0
  let sq = 0
  for (let x = 0; x < dim; x++) { mean += cost[x]; sq += cost[x] * cost[x] }
  mean /= dim
  const spread = Math.sqrt(Math.max(1e-12, sq / dim - mean * mean))
  return {
    jobs, objective, lambda, J, n, dim, cost, obj, feasible, makespan, isOpt,
    optMakespan, optCount, makespans, ground, groundLegal: !!feasible[ground],
    totalWork: jobs.reduce((s, p) => s + p, 0),
    uniformCost: mean,
    spread,
    legalPeriod: legalPeriod(obj, feasible),
  }
}

const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a))

/**
 * The XY mixer only ever sees legal schedules, whose costs are whole numbers.
 * If they differ by multiples of g, then γ -> γ + 2π/g changes every phase by
 * the same amount, so the landscape repeats with period 2π/g. For jobs
 * [3, 2, 4] the legal costs are Δ² with Δ odd, all 1 mod 8: period π/4.
 */
function legalPeriod(obj, feasible) {
  let first = null
  let g = 0
  for (let x = 0; x < obj.length; x++) {
    if (!feasible[x]) continue
    if (first === null) first = obj[x]
    else g = gcd(g, Math.round(obj[x] - first))
  }
  return g ? (2 * Math.PI) / g : 2 * Math.PI
}

/**
 * The p = 1 search window for γ. XY mixer: exactly one period. X mixer: the
 * costs of illegal states spread widely, and useful γ sits near 1/spread;
 * a larger γ wraps the expensive phases round many times. (A scan over all
 * of [0, 2π) at λ = 1 and 30 finds nothing better, only the mirror point
 * (2π - γ, π - β), which has the same value.)
 */
export function gammaWindow(table, mixer) {
  return mixer === 'xy' ? table.legalPeriod : 4 / table.spread
}

/**
 * The cost as a QUBO, f = constant + Σ a_v x_v + Σ_{u<v} b_uv x_u x_v,
 * built term by term the way the code track does: each objective is a sum of
 * squares of linear forms, (Σ c_v x_v)² = Σ c_v² x_v + 2 Σ_{u<v} c_u c_v x_u x_v
 * (since x² = x), and the penalty per job is
 * λ (x_A + x_B - 1)² = λ (1 - x_A - x_B + 2 x_A x_B).
 */
export function buildQubo(jobs, objective, lambda) {
  const n = 2 * jobs.length
  const linear = new Float64Array(n)
  const quad = new Map() // 'u-v' with u < v
  let constant = 0
  const addQuad = (u, v, w) => {
    const key = u < v ? `${u}-${v}` : `${v}-${u}`
    quad.set(key, (quad.get(key) || 0) + w)
  }
  const addSquare = (coef) => {
    for (let u = 0; u < n; u++) {
      if (!coef[u]) continue
      linear[u] += coef[u] * coef[u]
      for (let v = u + 1; v < n; v++) if (coef[v]) addQuad(u, v, 2 * coef[u] * coef[v])
    }
  }
  if (objective === 'squares') {
    for (let m = 0; m < 2; m++) addSquare(Array.from({ length: n }, (_, v) => (v % 2 === m ? jobs[v >> 1] : 0)))
  } else {
    addSquare(Array.from({ length: n }, (_, v) => (v % 2 === 0 ? 1 : -1) * jobs[v >> 1]))
  }
  for (let j = 0; j < jobs.length; j++) {
    constant += lambda
    linear[2 * j] -= lambda
    linear[2 * j + 1] -= lambda
    addQuad(2 * j, 2 * j + 1, 2 * lambda)
  }
  return { n, constant, linear, quad }
}

/**
 * QUBO to Ising with x_v = (1 - Z_v)/2:
 *   a x_v       = a/2 - (a/2) Z_v
 *   b x_u x_v   = b/4 (1 - Z_u - Z_v + Z_u Z_v)
 * so offset = c + Σ a/2 + Σ b/4, h_v = -a_v/2 - Σ_u b_uv/4, J_uv = b_uv/4.
 * The quadratic terms feed the single-Z fields too; leaving that out is the
 * classic mistake (the previous code track made it).
 */
export function quboToIsing({ n, constant, linear, quad }) {
  let offset = constant
  const h = new Float64Array(n)
  const couplings = []
  for (let v = 0; v < n; v++) { offset += linear[v] / 2; h[v] -= linear[v] / 2 }
  for (const [key, b] of quad) {
    const [u, v] = key.split('-').map(Number)
    offset += b / 4
    h[u] -= b / 4
    h[v] -= b / 4
    if (Math.abs(b) > 1e-12) couplings.push({ u, v, J: b / 4 })
  }
  return { offset, h, couplings }
}

/** Ising energy of basis state x, with z_v = +1 for bit 0 and -1 for bit 1. */
export function isingEnergy({ offset, h, couplings }, x) {
  const z = (v) => 1 - 2 * ((x >> v) & 1)
  let e = offset
  for (let v = 0; v < h.length; v++) e += h[v] * z(v)
  for (const { u, v, J } of couplings) e += J * z(u) * z(v)
  return e
}

// ── Simulation ──────────────────────────────────────────────────────────────

/** The QAOA state after p layers, as separate real and imaginary arrays. */
export function qaoaState(table, gammas, betas, mixer = 'x') {
  const { dim, n, cost, feasible, J } = table
  const re = new Float64Array(dim)
  const im = new Float64Array(dim)
  if (mixer === 'xy') {
    const amp = 1 / Math.sqrt(2 ** J)
    for (let x = 0; x < dim; x++) if (feasible[x]) re[x] = amp
  } else {
    re.fill(1 / Math.sqrt(dim))
  }
  for (let layer = 0; layer < gammas.length; layer++) {
    const g = gammas[layer]
    for (let x = 0; x < dim; x++) {
      const ph = -g * cost[x]
      const c = Math.cos(ph)
      const s = Math.sin(ph)
      const r = re[x]
      re[x] = r * c - im[x] * s
      im[x] = r * s + im[x] * c
    }
    const cb = Math.cos(betas[layer])
    const sb = Math.sin(betas[layer])
    // Both mixers act on a pair of amplitudes (x, y) as cos β I - i sin β σx.
    // X mixer: y = x with qubit q set. XY mixer: x has job j on A, y on B.
    const mix = (x, y) => {
      const r0 = re[x]; const i0 = im[x]; const r1 = re[y]; const i1 = im[y]
      re[x] = cb * r0 + sb * i1
      im[x] = cb * i0 - sb * r1
      re[y] = cb * r1 + sb * i0
      im[y] = cb * i1 - sb * r0
    }
    if (mixer === 'xy') {
      for (let j = 0; j < J; j++) {
        const a = 1 << (2 * j)
        const b = 1 << (2 * j + 1)
        for (let x = 0; x < dim; x++) if ((x & a) && !(x & b)) mix(x, x ^ a ^ b)
      }
    } else {
      for (let q = 0; q < n; q++) {
        const mask = 1 << q
        for (let x = 0; x < dim; x++) if (!(x & mask)) mix(x, x | mask)
      }
    }
  }
  return { re, im }
}

export function qaoaProbs(table, gammas, betas, mixer = 'x') {
  const { re, im } = qaoaState(table, gammas, betas, mixer)
  const probs = new Float64Array(re.length)
  for (let x = 0; x < re.length; x++) probs[x] = re[x] * re[x] + im[x] * im[x]
  return probs
}

/** ⟨f⟩, the chance of a legal schedule, and the chance of an optimal one. */
export function summarise(table, probs) {
  let cost = 0
  let legal = 0
  let opt = 0
  const byMakespan = new Map(table.makespans.map((m) => [m, 0]))
  for (let x = 0; x < probs.length; x++) {
    cost += probs[x] * table.cost[x]
    if (table.feasible[x]) {
      legal += probs[x]
      byMakespan.set(table.makespan[x], byMakespan.get(table.makespan[x]) + probs[x])
      if (table.isOpt[x]) opt += probs[x]
    }
  }
  return { cost, legal, opt, illegal: 1 - legal, byMakespan, optGivenLegal: legal > 1e-12 ? opt / legal : 0 }
}

/** What guessing gets: random bits, and a random legal schedule. */
export function baselines(table) {
  return {
    randomBitsLegal: 2 ** -table.J,
    randomBitsOpt: table.optCount / table.dim,
    randomLegalOpt: table.optCount / 2 ** table.J,
  }
}

/**
 * Longest processing time first (Graham, 1969): sort the jobs longest first
 * and give each to the machine that is less loaded. It is within a factor
 * 4/3 - 1/(3m) of the best makespan on m machines, 7/6 for two.
 */
export function lptSchedule(jobs) {
  const loads = [0, 0]
  const machine = new Array(jobs.length)
  const order = jobs.map((p, j) => j).sort((a, b) => jobs[b] - jobs[a] || a - b)
  for (const j of order) {
    const m = loads[0] <= loads[1] ? 0 : 1
    machine[j] = m
    loads[m] += jobs[j]
  }
  let x = 0
  machine.forEach((m, j) => { x |= 1 << (2 * j + m) })
  return { x, loads, makespan: Math.max(...loads) }
}

// ── Optimiser ───────────────────────────────────────────────────────────────

/**
 * Minimise ⟨f⟩ at depth p. Depth 1 starts from the best point of a grid over
 * γ in [0, gammaWindow) and β in [0, π) (both mixers repeat with period π in
 * β); each deeper circuit starts from the interpolated angles of the one
 * before, plus `restarts` random starts.
 */
export function optimise(table, pMax, mixer = 'x', { restarts = 2, rng = Math.random, grid = [40, 28] } = {}) {
  const results = []
  let prev = null
  const G = gammaWindow(table, mixer)
  for (let p = 1; p <= pMax; p++) {
    const f = (x) => -summarise(table, qaoaProbs(table, x.slice(0, p), x.slice(p), mixer)).cost
    const starts = []
    if (p === 1) {
      const [cols, rows] = grid
      let best = { v: -Infinity, x: [0, 0] }
      for (let c = 0; c < cols; c++) {
        for (let r = 0; r < rows; r++) {
          const x = [((c + 0.5) / cols) * G, ((r + 0.5) / rows) * Math.PI]
          const v = f(x)
          if (v > best.v) best = { v, x }
        }
      }
      starts.push(best.x)
    } else {
      starts.push([...interpolateAngles(prev.gammas), ...interpolateAngles(prev.betas)])
    }
    for (let k = 0; k < (p === 1 ? 0 : restarts); k++) {
      starts.push([
        ...Array.from({ length: p }, () => rng() * G),
        ...Array.from({ length: p }, () => rng() * Math.PI),
      ])
    }
    let best = null
    for (const s of starts) {
      const r = nelderMead(f, s, { step: G / 20, maxEvals: 250 * p })
      if (!best || r.value > best.value) best = r
    }
    // A deeper circuit can always copy a shallower one (extra layers at zero),
    // so never report a worse value than the depth before.
    let gammas = best.x.slice(0, p)
    let betas = best.x.slice(p)
    if (prev && -best.value > prev.cost + 1e-9) { gammas = [...prev.gammas, 0]; betas = [...prev.betas, 0] }
    const s = summarise(table, qaoaProbs(table, gammas, betas, mixer))
    prev = { gammas, betas, cost: s.cost }
    results.push({ p, gammas, betas, ...s })
  }
  return results
}

/** Optimise p = 1 at each λ and report legality and success. X mixer only. */
export function lambdaSweep(jobs, objective, lambdas, opts = {}) {
  return lambdas.map((lambda) => {
    const table = buildTable(jobs, objective, lambda)
    const [r] = optimise(table, 1, 'x', opts)
    return { lambda, legal: r.legal, opt: r.opt, cost: r.cost, groundLegal: table.groundLegal, gammas: r.gammas, betas: r.betas }
  })
}

// ── Hardware ────────────────────────────────────────────────────────────────

const layoutCache = new Map()
function layouts(n, count = 60) {
  if (layoutCache.has(n)) return layoutCache.get(n)
  let a = 0x2545f491
  const rand = () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const out = []
  // Machine A's qubits in a row, then machine B's in reverse, so each
  // machine's couplings sit together.
  const evens = Array.from({ length: n / 2 }, (_, j) => 2 * j)
  const grouped = [...evens, ...evens.map((v) => v + 1).reverse()]
  const inverse = new Array(n)
  grouped.forEach((v, site) => { inverse[v] = site })
  out.push(inverse)
  for (let k = 0; k < count; k++) {
    const perm = Array.from({ length: n }, (_, i) => i)
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]] }
    out.push(perm)
  }
  layoutCache.set(n, out)
  return out
}

/**
 * Two-qubit gate cost of a depth-p circuit on a device. The ZZ pairs are the
 * Ising couplings; with the XY mixer every layer also has one XX + YY gate
 * per job (two CNOTs), and preparing (|01> + |10>)/√2 per job takes one more
 * CNOT each.
 *
 * On a line or ring two routes are priced and the cheaper one kept. The
 * greedy router of qaoa.js moves qubits pair by pair. The swap network
 * (Kivlichan et al., 2018) runs n(n - 1)/2 neighbour blocks that bring every
 * pair of qubits together exactly once; a block is ZZ then SWAP, which
 * compiles to 3 CNOTs whether or not that pair has a ZZ term. So it costs
 * 3 n(n - 1)/2 per layer however dense the couplings are, and wins when most
 * pairs interact, as they do here. It reverses the qubit order, which keeps
 * each job's two qubits adjacent for the XY mixer; the next layer runs it
 * back.
 */
export function circuitCost(jobs, objective, lambda, mixer, p, topology) {
  const ising = quboToIsing(buildQubo(jobs, objective, mixer === 'xy' ? 0 : lambda))
  const pairs = ising.couplings.map(({ u, v }) => [u, v])
  const n = 2 * jobs.length
  const mixerPairs = mixer === 'xy' ? jobs.map((_, j) => [2 * j, 2 * j + 1]) : []
  // The router keeps qubit k at site k, so try several starting layouts (a
  // fixed, seeded set, so the count is reproducible) and keep the cheapest,
  // as Qiskit's layout pass does.
  let route = routingCost(n, pairs, p, topology, mixerPairs)
  if (topology !== 'all') {
    for (const perm of layouts(n)) {
      const map = ([u, v]) => [perm[u], perm[v]]
      const r = routingCost(n, pairs.map(map), p, topology, mixerPairs.map(map))
      if (r.cx < route.cx) route = r
    }
  }
  const prep = mixer === 'xy' ? jobs.length : 0
  const oneQ = n + p * (n + (mixer === 'xy' ? 0 : n)) // prep or H, rz fields, rx mixer
  const greedy = route.cx + prep
  const network = 3 * ((n * (n - 1)) / 2) * p + 2 * mixerPairs.length * p + prep
  const useNetwork = topology !== 'all' && network < greedy
  return {
    zz: pairs.length,
    swaps: useNetwork ? 0 : route.swaps,
    prep,
    cx: useNetwork ? network : greedy,
    greedy,
    network,
    method: topology === 'all' ? 'direct' : useNetwork ? 'swap network' : 'router',
    oneQ,
  }
}

/**
 * The register after noise, exactly, under a simple model: with probability
 * F the circuit runs cleanly, otherwise the register comes out uniformly
 * random; then each bit is misread with probability r.
 */
export function noisyProbs(probs, fidelity, readout = 0) {
  const dim = probs.length
  const out = new Float64Array(dim)
  const uni = (1 - fidelity) / dim
  for (let x = 0; x < dim; x++) out[x] = fidelity * probs[x] + uni
  if (readout > 0) {
    const n = Math.round(Math.log2(dim))
    for (let q = 0; q < n; q++) {
      const mask = 1 << q
      for (let x = 0; x < dim; x++) {
        if (x & mask) continue
        const a = out[x]; const b = out[x | mask]
        out[x] = (1 - readout) * a + readout * b
        out[x | mask] = (1 - readout) * b + readout * a
      }
    }
  }
  return out
}

/**
 * Draw shots. Returns shots per outcome class (illegal, then each legal
 * makespan), the share that is optimal with its standard error, the share
 * that is legal, and the best legal schedule seen (shortest makespan, then
 * most often seen).
 */
export function sampleShots(table, probs, shots, rng = Math.random) {
  const dim = probs.length
  const cdf = new Float64Array(dim)
  let acc = 0
  for (let x = 0; x < dim; x++) { acc += probs[x]; cdf[x] = acc }
  const counts = new Uint32Array(dim)
  for (let s = 0; s < shots; s++) {
    const u = rng() * acc
    let lo = 0; let hi = dim - 1
    while (lo < hi) { const mid = (lo + hi) >> 1; if (cdf[mid] < u) lo = mid + 1; else hi = mid }
    counts[lo]++
  }
  let illegal = 0
  let opt = 0
  const byMakespan = new Map(table.makespans.map((m) => [m, 0]))
  let bestX = -1
  for (let x = 0; x < dim; x++) {
    if (!counts[x]) continue
    if (!table.feasible[x]) { illegal += counts[x]; continue }
    byMakespan.set(table.makespan[x], byMakespan.get(table.makespan[x]) + counts[x])
    if (table.isOpt[x]) opt += counts[x]
    if (bestX < 0 || table.makespan[x] < table.makespan[bestX] || (table.makespan[x] === table.makespan[bestX] && counts[x] > counts[bestX])) bestX = x
  }
  const pOpt = opt / shots
  const legal = shots - illegal
  return {
    shots, illegal, legal, byMakespan, bestX, opt,
    optRate: pOpt,
    optStderr: Math.sqrt(pOpt * (1 - pOpt) / shots),
    legalRate: legal / shots,
    optGivenLegal: legal ? opt / legal : 0,
  }
}

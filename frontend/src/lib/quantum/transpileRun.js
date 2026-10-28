// The maths behind the "Transpile a Circuit and Run It on IBM Quantum
// Hardware" project lab (TranspileRunLab.jsx), kept out of the component so it
// can be tested without a DOM (see transpileRun.test.js).
//
// It is a line-for-line transcription of the project's Python code track, so a
// number the lab shows is the number the code prints:
//
//   1. decompose  : any one-qubit unitary as rz · sx · rz · sx · rz.
//   2. basis      : the circuit (H, three CNOTs, a controlled phase) rewritten
//                   into rz, sx and cx.
//   3. route      : a greedy router on a 16-qubit heavy hex patch. For each
//                   CNOT whose qubits are not neighbours, it swaps the control
//                   one step along a shortest path until they are.
//   4. predict    : a density matrix over the four logical qubits, with a
//                   uniform two-qubit Pauli channel after each CNOT (strength =
//                   that edge's error) and after each SWAP (three CNOTs' worth),
//                   then a per-qubit readout confusion matrix.
//   5. mitigate   : the inverse of the tensored confusion matrix, clipped to a
//                   probability vector.
//   6. judge      : measured frequencies against the prediction, with shot
//                   noise bands.
//
// Conventions follow Qiskit: qubit k is bit k of an index, and a label is
// written with q3 on the left. One-qubit gates are treated as perfect (their
// errors are ten times smaller than a CNOT's) and idle decoherence is left out;
// the lab and the brief both say so.

// ── Small complex helpers ────────────────────────────────────────────────────

const cx = (re, im = 0) => ({ re, im })
const cmul = (a, b) => cx(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re)
const cadd = (a, b) => cx(a.re + b.re, a.im + b.im)
const cconj = (a) => cx(a.re, -a.im)
const cabs = (a) => Math.hypot(a.re, a.im)
const carg = (a) => Math.atan2(a.im, a.re)
const cexp = (t) => cx(Math.cos(t), Math.sin(t))

/** 2 × 2 complex matrix product. */
export function mul2(A, B) {
  return [
    [cadd(cmul(A[0][0], B[0][0]), cmul(A[0][1], B[1][0])), cadd(cmul(A[0][0], B[0][1]), cmul(A[0][1], B[1][1]))],
    [cadd(cmul(A[1][0], B[0][0]), cmul(A[1][1], B[1][0])), cadd(cmul(A[1][0], B[0][1]), cmul(A[1][1], B[1][1]))],
  ]
}

export const RZ = (t) => [[cexp(-t / 2), cx(0)], [cx(0), cexp(t / 2)]]
export const SX = [[cx(0.5, 0.5), cx(0.5, -0.5)], [cx(0.5, -0.5), cx(0.5, 0.5)]]
export const H = [[cx(Math.SQRT1_2), cx(Math.SQRT1_2)], [cx(Math.SQRT1_2), cx(-Math.SQRT1_2)]]

const wrap = (t) => {
  const w = ((t + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI
  return Math.abs(w + Math.PI) < 1e-12 ? -Math.PI : w
}

// ── 1. Decompose ─────────────────────────────────────────────────────────────

/** Euler angles with U = e^{iγ} RZ(φ) RY(θ) RZ(λ). */
export function zyz(U) {
  const det = cadd(cmul(U[0][0], U[1][1]), cmul(cx(-1), cmul(U[0][1], U[1][0])))
  // sqrt(det): half the angle, root of the modulus.
  const s = cmul(cx(Math.sqrt(cabs(det))), cexp(carg(det) / 2))
  const inv = cx(s.re / (s.re ** 2 + s.im ** 2), -s.im / (s.re ** 2 + s.im ** 2))
  const a = cmul(U[0][0], inv)
  const b = cmul(U[1][0], inv)
  const theta = 2 * Math.atan2(cabs(b), cabs(a))
  const argA = cabs(a) < 1e-15 ? 0 : carg(a)
  const argB = cabs(b) < 1e-15 ? 0 : carg(b)
  return { theta, phi: argB - argA, lam: -argA - argB }
}

/**
 * The three rz angles, in circuit order, of U = rz(c) · sx · rz(b) · sx · rz(a)
 * up to a global phase: a = λ, b = θ + π, c = φ + π, each wrapped to [−π, π).
 */
export function rzSxAngles(U) {
  const { theta, phi, lam } = zyz(U)
  return [wrap(lam), wrap(theta + Math.PI), wrap(phi + Math.PI)]
}

export function rebuild([a, b, c]) {
  return mul2(RZ(c), mul2(SX, mul2(RZ(b), mul2(SX, RZ(a)))))
}

/** 1 − |Tr(U†V)|/2: zero exactly when U and V differ by a global phase. */
export function phaseDistance(U, V) {
  let t = cx(0)
  for (let i = 0; i < 2; i++) for (let k = 0; k < 2; k++) t = cadd(t, cmul(cconj(U[k][i]), V[k][i]))
  return 1 - cabs(t) / 2
}

// ── 2. The circuit and its basis ─────────────────────────────────────────────

export const N_LOGICAL = 4
/** A four-qubit GHZ state by fan-out from q0, then a controlled phase between q1 and q3. */
export const CIRCUIT = [['h', 0], ['cx', 0, 1], ['cx', 0, 2], ['cx', 0, 3], ['cp', Math.PI / 2, 1, 3]]

/** H → rz(π/2) sx rz(π/2); cp(θ) → rz(θ/2) on a, cx, rz(−θ/2) on b, cx, rz(θ/2) on b. */
export function toBasis(circuit = CIRCUIT) {
  const out = []
  for (const g of circuit) {
    if (g[0] === 'h') out.push(['rz', Math.PI / 2, g[1]], ['sx', g[1]], ['rz', Math.PI / 2, g[1]])
    else if (g[0] === 'cp') {
      const [, t, a, b] = g
      out.push(['rz', t / 2, a], ['cx', a, b], ['rz', -t / 2, b], ['cx', a, b], ['rz', t / 2, b])
    } else out.push(g)
  }
  return out
}

export function gateCounts(gates) {
  const c = { rz: 0, sx: 0, cx: 0, swap: 0 }
  for (const g of gates) c[g[0]] = (c[g[0]] || 0) + 1
  return c
}

// ── 3. The chip and the router ───────────────────────────────────────────────

/** A 16-qubit heavy hex patch: one twelve-qubit cell (1-2-3-5-8-11-14-13-12-10-7-4) and four tails. */
export const COUPLING = [[0, 1], [1, 2], [1, 4], [2, 3], [3, 5], [4, 7], [5, 8], [6, 7], [7, 10],
  [8, 9], [8, 11], [10, 12], [11, 14], [12, 13], [12, 15], [13, 14]]
export const N_PHYSICAL = 16

/** Drawing positions on a 5 × 5 grid (column, row). */
export const POSITIONS = [[0, 0], [1, 0], [2, 0], [3, 0], [1, 1], [3, 1], [0, 2], [1, 2], [3, 2], [4, 2],
  [1, 3], [3, 3], [1, 4], [2, 4], [3, 4], [0, 4]]

/** CNOT error per edge and readout errors P(1|0), P(0|1) per qubit, in the ranges of the app's calibration snapshot. */
export const CX_ERROR = {
  '0-1': 0.0077, '1-2': 0.0068, '1-4': 0.0091, '2-3': 0.0070, '3-5': 0.0128, '4-7': 0.0062,
  '5-8': 0.0106, '6-7': 0.0046, '7-10': 0.0083, '8-9': 0.0056, '8-11': 0.0050, '10-12': 0.0074,
  '11-14': 0.0212, '12-13': 0.0101, '12-15': 0.0045, '13-14': 0.0069,
}
export const READOUT = [[0.008, 0.014], [0.006, 0.012], [0.012, 0.024], [0.014, 0.025], [0.016, 0.031],
  [0.010, 0.019], [0.018, 0.032], [0.007, 0.013], [0.009, 0.016], [0.020, 0.034], [0.008, 0.012],
  [0.011, 0.021], [0.005, 0.009], [0.009, 0.018], [0.017, 0.030], [0.012, 0.022]]

export const edgeError = (a, b) => CX_ERROR[`${Math.min(a, b)}-${Math.max(a, b)}`]

const NEIGHBOURS = Array.from({ length: N_PHYSICAL }, () => [])
for (const [a, b] of COUPLING) { NEIGHBOURS[a].push(b); NEIGHBOURS[b].push(a) }
for (const n of NEIGHBOURS) n.sort((x, y) => x - y)
export const neighbours = (q) => NEIGHBOURS[q]

const PATHS = new Map()

/**
 * Breadth-first shortest path, neighbours tried in increasing order (as the
 * Python does). Paths are cached: the chip never changes, and the layout
 * search below routes tens of thousands of placements.
 */
export function shortestPath(a, b) {
  const key = a * N_PHYSICAL + b
  if (!PATHS.has(key)) PATHS.set(key, bfsPath(a, b))
  return [...PATHS.get(key)]
}

function bfsPath(a, b) {
  const prev = new Map([[a, null]])
  const queue = [a]
  while (queue.length) {
    const q = queue.shift()
    if (q === b) break
    for (const n of NEIGHBOURS[q]) if (!prev.has(n)) { prev.set(n, q); queue.push(n) }
  }
  const path = [b]
  while (path.at(-1) !== a) path.push(prev.get(path.at(-1)))
  return path.reverse()
}

/** Layouts: logical qubit k sits on physical qubit layout[k]. */
export const LAYOUTS = [
  { id: 'line', name: 'In a line', layout: [0, 1, 2, 3], blurb: 'q0 to q3 on physical 0 to 3, the order you wrote them.' },
  { id: 'hub1', name: 'Hub at 1', layout: [1, 0, 2, 4], blurb: 'q0 on a three-neighbour qubit, the others around it.' },
  { id: 'hub7', name: 'Hub at 7', layout: [7, 6, 4, 10], blurb: 'The same shape on quieter edges.' },
]

/**
 * Greedy routing. Returns the physical gate list, the final layout, and a trace
 * of the layout after each routed gate (for the lab's step-through).
 */
export function route(gates, layout) {
  const where = [...layout]
  const out = []
  const trace = []
  const push = (g) => { out.push(g); trace.push({ gate: g, where: [...where] }) }
  for (const g of gates) {
    if (g[0] !== 'cx') { push([...g.slice(0, -1), where[g.at(-1)]]); continue }
    const [, a, b] = g
    for (;;) {
      const path = shortestPath(where[a], where[b])
      if (path.length <= 2) break
      const [p, next] = path
      const other = where.indexOf(next)
      if (other >= 0) where[other] = p
      where[a] = next
      push(['swap', p, next])
    }
    push(['cx', where[a], where[b]])
  }
  return { gates: out, final: where, trace }
}

/**
 * Every placement with q0 on physical qubit `q0` (the lab searches one q0 per
 * tick so the page stays responsive), scored by ESP. Returns
 * [{ layout, esp, swaps, cnots }], unsorted.
 */
export function scoreLayoutsFrom(q0) {
  const basis = toBasis()
  const out = []
  for (let a = 0; a < N_PHYSICAL; a++) {
    if (a === q0) continue
    for (let b = 0; b < N_PHYSICAL; b++) {
      if (b === q0 || b === a) continue
      for (let c = 0; c < N_PHYSICAL; c++) {
        if (c === q0 || c === a || c === b) continue
        const layout = [q0, a, b, c]
        const r = route(basis, layout)
        const counts = gateCounts(r.gates)
        out.push({ layout, esp: esp(r.gates, r.final), swaps: counts.swap, cnots: cnotTotal(r.gates) })
      }
    }
  }
  return out
}

/** The best `k` placements by ESP over all 43,680, best first. */
export function bestLayouts(k = 5) {
  const all = []
  for (let q0 = 0; q0 < N_PHYSICAL; q0++) all.push(...scoreLayoutsFrom(q0))
  return all.sort((x, y) => y.esp - x.esp).slice(0, k)
}

/** CNOTs the chip runs: each SWAP is three. */
export const cnotTotal = (routed) => routed.reduce((n, g) => n + (g[0] === 'cx' ? 1 : g[0] === 'swap' ? 3 : 0), 0)

/** Estimated success probability: every two-qubit gate and every readout has to go right. */
export function esp(routed, final) {
  let p = 1
  for (const g of routed) {
    if (g[0] === 'cx') p *= 1 - edgeError(g[1], g[2])
    if (g[0] === 'swap') p *= (1 - edgeError(g[1], g[2])) ** 3
  }
  for (const q of final) p *= 1 - (READOUT[q][0] + READOUT[q][1]) / 2
  return p
}

// ── 4. Density matrix simulation over the logical qubits ────────────────────

const DIM = 2 ** N_LOGICAL

function zeroRho() {
  return { re: new Float64Array(DIM * DIM), im: new Float64Array(DIM * DIM) }
}
function copyRho(r) { return { re: Float64Array.from(r.re), im: Float64Array.from(r.im) } }
function axpy(out, a, x) { for (let i = 0; i < out.re.length; i++) { out.re[i] += a * x.re[i]; out.im[i] += a * x.im[i] } }
function scale(r, a) { for (let i = 0; i < r.re.length; i++) { r.re[i] *= a; r.im[i] *= a } }

/** ρ → UρU† for a one-qubit U on qubit q. */
function applyOne(r, U, q) {
  const bit = 1 << q
  const out = copyRho(r)
  const tmp = copyRho(r)
  // Rows: tmp = U ρ
  for (let i = 0; i < DIM; i++) {
    if (i & bit) continue
    const j = i | bit
    for (let c = 0; c < DIM; c++) {
      const x0 = cx(r.re[i * DIM + c], r.im[i * DIM + c])
      const x1 = cx(r.re[j * DIM + c], r.im[j * DIM + c])
      const y0 = cadd(cmul(U[0][0], x0), cmul(U[0][1], x1))
      const y1 = cadd(cmul(U[1][0], x0), cmul(U[1][1], x1))
      tmp.re[i * DIM + c] = y0.re; tmp.im[i * DIM + c] = y0.im
      tmp.re[j * DIM + c] = y1.re; tmp.im[j * DIM + c] = y1.im
    }
  }
  // Columns: out = tmp U†
  for (let c = 0; c < DIM; c++) {
    if (c & bit) continue
    const d = c | bit
    for (let i = 0; i < DIM; i++) {
      const x0 = cx(tmp.re[i * DIM + c], tmp.im[i * DIM + c])
      const x1 = cx(tmp.re[i * DIM + d], tmp.im[i * DIM + d])
      const y0 = cadd(cmul(x0, cconj(U[0][0])), cmul(x1, cconj(U[0][1])))
      const y1 = cadd(cmul(x0, cconj(U[1][0])), cmul(x1, cconj(U[1][1])))
      out.re[i * DIM + c] = y0.re; out.im[i * DIM + c] = y0.im
      out.re[i * DIM + d] = y1.re; out.im[i * DIM + d] = y1.im
    }
  }
  return out
}

function applyCx(r, c, t) {
  const perm = (i) => ((i >> c) & 1 ? i ^ (1 << t) : i)
  const out = zeroRho()
  for (let i = 0; i < DIM; i++) for (let j = 0; j < DIM; j++) {
    out.re[perm(i) * DIM + perm(j)] = r.re[i * DIM + j]
    out.im[perm(i) * DIM + perm(j)] = r.im[i * DIM + j]
  }
  return out
}

const PAULI = [
  [[cx(1), cx(0)], [cx(0), cx(1)]],
  [[cx(0), cx(1)], [cx(1), cx(0)]],
  [[cx(0), cx(0, -1)], [cx(0, 1), cx(0)]],
  [[cx(1), cx(0)], [cx(0), cx(-1)]],
]

/** ρ → (1 − p)ρ + (p/15) Σ PρP over the fifteen non-identity Paulis on qubits a and b. */
export function depolarizePair(r, a, b, p) {
  const out = copyRho(r)
  scale(out, 1 - p)
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    if (!i && !j) continue
    let t = r
    if (i) t = applyOne(t, PAULI[i], a)
    if (j) t = applyOne(t, PAULI[j], b)
    axpy(out, p / 15, t)
  }
  return out
}

/** The same channel seen from one qubit when its partner is empty: I with 1 − 4p/5, X, Y, Z with 4p/15 each. */
export function depolarizeOne(r, a, p) {
  const out = copyRho(r)
  scale(out, 1 - (4 * p) / 5)
  for (let i = 1; i < 4; i++) axpy(out, (4 * p) / 15, applyOne(r, PAULI[i], a))
  return out
}

/**
 * Probabilities over the logical labels before readout. `gateScale` multiplies
 * every edge error (the lab's example device uses 1.5).
 */
export function simulate(routed, layout, { gateScale = 1 } = {}) {
  const at = new Map(layout.map((p, q) => [p, q]))
  let r = zeroRho()
  r.re[0] = 1
  for (const g of routed) {
    if (g[0] === 'rz') r = applyOne(r, RZ(g[1]), at.get(g[2]))
    else if (g[0] === 'sx') r = applyOne(r, SX, at.get(g[1]))
    else if (g[0] === 'cx') {
      const a = at.get(g[1]); const b = at.get(g[2])
      r = depolarizePair(applyCx(r, a, b), a, b, gateScale * edgeError(g[1], g[2]))
    } else if (g[0] === 'swap') {
      const [, pa, pb] = g
      const p = 1 - (1 - gateScale * edgeError(pa, pb)) ** 3
      const qa = at.get(pa); const qb = at.get(pb)
      at.delete(pa); at.delete(pb)
      if (qa !== undefined) at.set(pb, qa)
      if (qb !== undefined) at.set(pa, qb)
      if (qa !== undefined && qb !== undefined) r = depolarizePair(r, qa, qb, p)
      else r = depolarizeOne(r, qa !== undefined ? qa : qb, p)
    }
  }
  return Array.from({ length: DIM }, (_, i) => Math.max(0, r.re[i * DIM + i]))
}

export const labelOf = (i, n = N_LOGICAL) => i.toString(2).padStart(n, '0')
export const LABELS = Array.from({ length: DIM }, (_, i) => labelOf(i))

/** Ideal outcome distribution of the circuit: half 0000, half 1111. */
export function idealProbs() {
  const p = new Array(DIM).fill(0)
  p[0] = 0.5
  p[DIM - 1] = 0.5
  return p
}

/** Per-qubit 2 × 2 confusion matrices for logical qubits 0..3, read on their final physical qubits. Column = prepared bit, row = read bit. */
export function confusionFactors(final, readoutScale = 1) {
  return final.map((q) => {
    const p10 = readoutScale * READOUT[q][0]
    const p01 = readoutScale * READOUT[q][1]
    return [[1 - p10, p01], [p10, 1 - p01]]
  })
}

/** Apply a tensor product of 2 × 2 matrices (one per logical qubit) to a vector over labels. */
export function applyTensored(factors, v) {
  let out = [...v]
  factors.forEach((M, q) => {
    const bit = 1 << q
    const next = [...out]
    for (let i = 0; i < out.length; i++) {
      if (i & bit) continue
      const j = i | bit
      next[i] = M[0][0] * out[i] + M[0][1] * out[j]
      next[j] = M[1][0] * out[i] + M[1][1] * out[j]
    }
    out = next
  })
  return out
}

const inv2 = ([[a, b], [c, d]]) => {
  const det = a * d - b * c
  return [[d / det, -b / det], [-c / det, a / det]]
}

/** Readout mitigation: the inverse confusion matrix, then clip negatives and renormalise. */
export function mitigate(freqs, final, readoutScale = 1) {
  const raw = applyTensored(confusionFactors(final, readoutScale).map(inv2), freqs)
  const clipped = raw.map((x) => Math.max(0, x))
  const s = clipped.reduce((a, x) => a + x, 0)
  return { raw, probs: clipped.map((x) => x / s) }
}

export const tvd = (p, q) => 0.5 * p.reduce((s, x, i) => s + Math.abs(x - q[i]), 0)
export const successOf = (p) => p[0] + p[DIM - 1]

/** Prediction for a layout: routing, gate counts, ESP and the readout-included histogram. */
export function predict(layout, { gateScale = 1, readoutScale = 1 } = {}) {
  const basis = toBasis()
  const routed = route(basis, layout)
  const beforeReadout = simulate(routed.gates, layout, { gateScale })
  const probs = applyTensored(confusionFactors(routed.final, readoutScale), beforeReadout)
  const counts = gateCounts(routed.gates)
  return {
    routed,
    swaps: counts.swap,
    cnots: cnotTotal(routed.gates),
    esp: esp(routed.gates, routed.final),
    beforeReadout,
    probs,
    success: successOf(probs),
  }
}

// ── The example device and shot sampling ────────────────────────────────────

/** The lab's example device: every gate error 1.5 times its calibration and every readout error 1.25 times. */
export const EXAMPLE_DEVICE = { gateScale: 1.5, readoutScale: 1.25 }
export const EXAMPLE_SHOTS = 4000
export const EXAMPLE_SEED = 2026

export function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function sampleCounts(probs, shots, seed) {
  const rand = mulberry32(seed)
  const cum = []
  let s = 0
  for (const p of probs) { s += p; cum.push(s) }
  const counts = new Array(probs.length).fill(0)
  for (let k = 0; k < shots; k++) {
    const u = rand() * s
    let i = 0
    while (i < cum.length - 1 && u >= cum[i]) i++
    counts[i]++
  }
  return counts
}

/** One run of the example device on a layout. */
export function exampleRun(layout, { shots = EXAMPLE_SHOTS, seed = EXAMPLE_SEED } = {}) {
  const device = predict(layout, EXAMPLE_DEVICE)
  return sampleCounts(device.probs, shots, seed)
}

// ── 6. Judge a run against the prediction ───────────────────────────────────

/**
 * For each label: predicted p, measured frequency f, σ = √(p(1 − p)/N) and
 * z = (f − p)/σ. Outside means |z| > 3. Also the same for the success
 * probability P(0000) + P(1111).
 */
export function judge(counts, predicted) {
  const shots = counts.reduce((a, c) => a + c, 0)
  const rows = predicted.map((p, i) => {
    const f = counts[i] / shots
    const sigma = Math.sqrt((p * (1 - p)) / shots)
    const z = sigma > 0 ? (f - p) / sigma : 0
    return { label: LABELS[i], p, f, sigma, z, outside: Math.abs(z) > 3 }
  })
  const pS = successOf(predicted)
  const fS = (counts[0] + counts[DIM - 1]) / shots
  const sS = Math.sqrt((pS * (1 - pS)) / shots)
  return { shots, rows, outside: rows.filter((r) => r.outside).length, success: { p: pS, f: fS, sigma: sS, z: (fS - pS) / sS } }
}

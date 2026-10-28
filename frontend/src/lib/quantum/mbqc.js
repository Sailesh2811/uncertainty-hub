// Measurement-based quantum computing on small graph states.
//
// One implementation for the chapter "Cluster States and MBQC", its figures
// and its lab (ClusterStateLab). A plain statevector simulator, fine up to
// about 12 qubits (4,096 amplitudes), with:
//
//   * graph states |G⟩ = Π_{edges} CZ |+⟩^n, with chosen input states on
//     some vertices in place of |+⟩;
//   * measurement of one qubit in the equatorial basis
//         |m_θ⟩ = (|0⟩ + (−1)^m e^{−iθ}|1⟩)/√2,   m ∈ {0, 1},
//     or in the Z basis, with the outcome forced or drawn from a seeded rng;
//     a measured qubit is removed from the state;
//   * byproduct tracking for a linear wire, with or without adaptation.
//
// Conventions (pinned in mbqc.test.js):
//   * complex numbers are [re, im] pairs; a state is { qubits, amp } where
//     qubits lists vertex labels and the vertex at position k of that list is
//     bit k of the amplitude index (little-endian). Only this file sees the
//     index order.
//   * Rz(θ) = diag(1, e^{iθ}). It differs from the symmetric
//     diag(e^{−iθ/2}, e^{iθ/2}) by a global phase only.
//   * one-bit teleportation: qubit 1 holds |ψ⟩, qubit 2 holds |+⟩, CZ, then
//     measuring qubit 1 in the basis above with outcome m leaves qubit 2 in
//         X^m H Rz(θ) |ψ⟩.
//     Each outcome has probability exactly ½, whatever |ψ⟩ and θ.
//   * a byproduct X^x Z^z sits on the logical qubit. Measuring the next
//     qubit at (−1)^x θ applies H Rz(θ) as intended and updates the
//     byproduct to x' = m ⊕ z, z' = x.
//   * fidelity is squared, F = |⟨a|b⟩|², insensitive to global phase.
//   * angles are in radians here; the UI speaks degrees.

const cx = (re, im = 0) => [re, im]
const cadd = (a, b) => [a[0] + b[0], a[1] + b[1]]
const cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]
const cconj = (a) => [a[0], -a[1]]
const cscale = (a, s) => [a[0] * s, a[1] * s]
const expi = (t) => [Math.cos(t), Math.sin(t)]
const S2 = Math.SQRT1_2

export const deg = (d) => (d * Math.PI) / 180

// ── one-qubit gates (2×2, rows of complex) ──────────────────────────────────

export const GATES = {
  I: [[cx(1), cx(0)], [cx(0), cx(1)]],
  H: [[cx(S2), cx(S2)], [cx(S2), cx(-S2)]],
  X: [[cx(0), cx(1)], [cx(1), cx(0)]],
  Z: [[cx(1), cx(0)], [cx(0), cx(-1)]],
}

export const rz = (t) => [[cx(1), cx(0)], [cx(0), expi(t)]]

export function mul2(A, B) {
  return [0, 1].map((i) => [0, 1].map((j) => cadd(cmul(A[i][0], B[0][j]), cmul(A[i][1], B[1][j]))))
}

export function apply2(U, v) {
  return [cadd(cmul(U[0][0], v[0]), cmul(U[0][1], v[1])), cadd(cmul(U[1][0], v[0]), cmul(U[1][1], v[1]))]
}

/** Product of 2×2 matrices written left to right as in the formula. */
export const product = (...Ms) => Ms.reduce((A, B) => mul2(A, B))

// ── one-qubit states ────────────────────────────────────────────────────────

/** cos(θ/2)|0⟩ + e^{iφ} sin(θ/2)|1⟩, angles in radians. */
export const ketFromBloch = (theta, phi = 0) => [cx(Math.cos(theta / 2)), cscale(expi(phi), Math.sin(theta / 2))]

export const KET = {
  zero: [cx(1), cx(0)],
  one: [cx(0), cx(1)],
  plus: [cx(S2), cx(S2)],
  minus: [cx(S2), cx(-S2)],
  plusI: [cx(S2), cx(0, S2)],
}

export function blochOfKet(v) {
  const [a, b] = v
  const n = a[0] ** 2 + a[1] ** 2 + b[0] ** 2 + b[1] ** 2
  const ab = cmul(cconj(a), b)
  return {
    x: (2 * ab[0]) / n,
    y: (2 * ab[1]) / n,
    z: (a[0] ** 2 + a[1] ** 2 - b[0] ** 2 - b[1] ** 2) / n,
  }
}

/** |⟨a|b⟩|² for normalised vectors of any length. */
export function fidelity(a, b) {
  let s = cx(0)
  for (let i = 0; i < a.length; i += 1) s = cadd(s, cmul(cconj(a[i]), b[i]))
  return s[0] ** 2 + s[1] ** 2
}

export function normalise(v) {
  const n = Math.sqrt(v.reduce((t, c) => t + c[0] ** 2 + c[1] ** 2, 0))
  return v.map((c) => cscale(c, 1 / n))
}

// ── graphs ──────────────────────────────────────────────────────────────────

/** A path 0 - 1 - ... - (n − 1). */
export const linearEdges = (n) => Array.from({ length: n - 1 }, (_, i) => [i, i + 1])

/** A rows × cols grid, vertex r·cols + c, joined to its right and lower neighbours. */
export function gridEdges(rows, cols) {
  const edges = []
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const v = r * cols + c
      if (c + 1 < cols) edges.push([v, v + 1])
      if (r + 1 < rows) edges.push([v, v + cols])
    }
  }
  return edges
}

export const ringEdges = (n) => [...linearEdges(n), [n - 1, 0]]
export const starEdges = (n) => Array.from({ length: n - 1 }, (_, i) => [0, i + 1])

export function neighbours(edges, a) {
  return edges.filter(([u, v]) => u === a || v === a).map(([u, v]) => (u === a ? v : u)).sort((p, q) => p - q)
}

// ── states on many qubits ───────────────────────────────────────────────────

const posOf = (state, q) => {
  const k = state.qubits.indexOf(q)
  if (k < 0) throw new Error(`qubit ${q} is not in the state`)
  return k
}

/** Product state: each vertex in |+⟩ unless `inputs[v]` gives its ket. */
export function productState(qubits, inputs = {}) {
  const n = qubits.length
  const amp = Array.from({ length: 2 ** n }, (_, idx) => {
    let c = cx(1)
    for (let k = 0; k < n; k += 1) {
      const ket = inputs[qubits[k]] ?? KET.plus
      c = cmul(c, ket[(idx >> k) & 1])
    }
    return c
  })
  return { qubits: [...qubits], amp }
}

export function applyCZ(state, a, b) {
  const ka = posOf(state, a)
  const kb = posOf(state, b)
  const amp = state.amp.map((c, idx) => (((idx >> ka) & 1) && ((idx >> kb) & 1) ? cscale(c, -1) : c))
  return { qubits: state.qubits, amp }
}

export function applyOne(state, q, U) {
  const k = posOf(state, q)
  const bit = 1 << k
  const amp = state.amp.slice()
  for (let idx = 0; idx < amp.length; idx += 1) {
    if (idx & bit) continue
    const [a, b] = apply2(U, [state.amp[idx], state.amp[idx | bit]])
    amp[idx] = a
    amp[idx | bit] = b
  }
  return { qubits: state.qubits, amp }
}

/**
 * |G⟩ = Π CZ_{uv} |+⟩^n over `edges`, vertices 0..n−1, with `inputs[v]` in
 * place of |+⟩ where given. `order` permutes the edges; CZs commute, so the
 * result does not depend on it.
 */
export function graphState(n, edges, inputs = {}, order = null) {
  let s = productState(Array.from({ length: n }, (_, i) => i), inputs)
  const seq = order ? order.map((i) => edges[i]) : edges
  for (const [u, v] of seq) s = applyCZ(s, u, v)
  return s
}

/** ⟨s| P |s⟩ for a Pauli string given as { vertex: 'X' | 'Y' | 'Z' }. */
export function expectPauli(state, paulis) {
  let t = state
  for (const [q, p] of Object.entries(paulis)) {
    const U = p === 'Y' ? [[cx(0), cx(0, -1)], [cx(0, 1), cx(0)]] : GATES[p]
    t = applyOne(t, Number(q), U)
  }
  let s = cx(0)
  for (let i = 0; i < state.amp.length; i += 1) s = cadd(s, cmul(cconj(state.amp[i]), t.amp[i]))
  return s[0]
}

/** K_a = X_a Π_{b ∈ N(a)} Z_b as a Pauli string. */
export function stabilizerOf(edges, a) {
  const out = { [a]: 'X' }
  for (const b of neighbours(edges, a)) out[b] = 'Z'
  return out
}

export const stabilizerLabel = (edges, a) =>
  [`X${a + 1}`, ...neighbours(edges, a).map((b) => `Z${b + 1}`)].join(' ')

/** The ket ⟨m_θ| projects onto: (|0⟩ + (−1)^m e^{−iθ}|1⟩)/√2. */
export const basisKet = (theta, m) => [cx(S2), cscale(expi(-theta), m ? -S2 : S2)]

/**
 * Contract qubit q with ⟨k| for a one-qubit ket k. Returns the unnormalised
 * state of the rest and its squared norm, which is the outcome probability.
 */
function contract(state, q, ket) {
  const k = posOf(state, q)
  const bra = [cconj(ket[0]), cconj(ket[1])]
  const qubits = state.qubits.filter((x) => x !== q)
  const low = (1 << k) - 1
  const amp = Array.from({ length: state.amp.length / 2 }, (_, j) => {
    const i0 = (j & low) | ((j & ~low) << 1)
    return cadd(cmul(bra[0], state.amp[i0]), cmul(bra[1], state.amp[i0 | (1 << k)]))
  })
  const prob = amp.reduce((t, c) => t + c[0] ** 2 + c[1] ** 2, 0)
  return { qubits, amp, prob }
}

export function outcomeProbability(state, q, theta, m) {
  return contract(state, q, basisKet(theta, m)).prob
}

/**
 * Measure qubit q in the basis |m_θ⟩. `pick` is either an outcome (0 or 1)
 * or an rng (a function returning [0, 1)). Returns the outcome, its
 * probability and the normalised state of the remaining qubits.
 */
export function measureAngle(state, q, theta, pick) {
  const p0 = outcomeProbability(state, q, theta, 0)
  const m = typeof pick === 'function' ? (pick() < p0 ? 0 : 1) : pick
  const r = contract(state, q, basisKet(theta, m))
  return { outcome: m, prob: r.prob, state: { qubits: r.qubits, amp: normalise(r.amp) } }
}

/** Measure qubit q in the Z basis, outcome forced or drawn. */
export function measureZ(state, q, pick) {
  const p0 = contract(state, q, KET.zero).prob
  const m = typeof pick === 'function' ? (pick() < p0 ? 0 : 1) : pick
  const r = contract(state, q, m ? KET.one : KET.zero)
  return { outcome: m, prob: r.prob, state: { qubits: r.qubits, amp: normalise(r.amp) } }
}

/** The amplitudes of the remaining qubits in the order `order` (default as stored). */
export function amplitudesIn(state, order = state.qubits) {
  const pos = order.map((q) => posOf(state, q))
  return Array.from({ length: state.amp.length }, (_, j) => {
    let idx = 0
    pos.forEach((k, i) => { if ((j >> i) & 1) idx |= 1 << k })
    return state.amp[idx]
  })
}

/** Amplitudes of a state reduced to one qubit. */
export function singleKet(state) {
  if (state.qubits.length !== 1) throw new Error('more than one qubit left')
  return state.amp
}

// ── one-bit teleportation ───────────────────────────────────────────────────

/** X^m H Rz(θ): the gate one measurement applies. */
export const stepGate = (theta, m) => product(m ? GATES.X : GATES.I, GATES.H, rz(theta))

/** Run the two-qubit step; returns the measured probability and qubit 2's ket. */
export function oneBit(psi, theta, m) {
  const g = graphState(2, [[0, 1]], { 0: psi })
  const r = measureAngle(g, 0, theta, m)
  return { prob: r.prob, out: singleKet(r.state), predicted: apply2(stepGate(theta, m), psi) }
}

// ── a linear wire ───────────────────────────────────────────────────────────

/** The gate a wire applies with these intended angles: H Rz(θk) ... H Rz(θ1). */
export function wireUnitary(angles) {
  return angles.reduce((U, t) => product(GATES.H, rz(t), U), GATES.I)
}

/** Byproduct X^x Z^z as a matrix. */
export const byproductMatrix = ({ x, z }) => product(x ? GATES.X : GATES.I, z ? GATES.Z : GATES.I)

/** The correction undoes X^x Z^z: apply Z^z X^x. */
export const correctionMatrix = ({ x, z }) => product(z ? GATES.Z : GATES.I, x ? GATES.X : GATES.I)

export const byproductLabel = ({ x, z }) => (x && z ? 'X Z' : x ? 'X' : z ? 'Z' : 'none')

/**
 * Teleport `input` along a linear cluster of n = angles.length + 1 qubits,
 * measuring qubits 0..n−2 in order. `pick` is an array of outcomes or an rng.
 * With `adapt` the angle actually used is (−1)^x θ; without it, θ as written.
 *
 * Returns every step, the raw output on the last qubit, the corrected
 * output, the target wireUnitary(angles)|input⟩ and both fidelities.
 */
export function runWire({ input, angles, pick, adapt = true }) {
  const n = angles.length + 1
  let state = graphState(n, linearEdges(n), { 0: input })
  let frame = { x: 0, z: 0 }
  const steps = []
  angles.forEach((theta, i) => {
    const used = adapt && frame.x ? -theta : theta
    const choose = Array.isArray(pick) ? pick[i] : pick
    const r = measureAngle(state, i, used, choose)
    const before = frame
    frame = { x: r.outcome ^ frame.z, z: frame.x }
    steps.push({ qubit: i, intended: theta, used, flipped: used !== theta, outcome: r.outcome, prob: r.prob, before, after: frame })
    state = r.state
  })
  const raw = singleKet(state)
  const corrected = apply2(correctionMatrix(frame), raw)
  const target = apply2(wireUnitary(angles), input)
  return {
    steps,
    byproduct: frame,
    raw,
    corrected,
    target,
    fidelity: fidelity(corrected, target),
    rawFidelity: fidelity(raw, target),
  }
}

/** Every outcome pattern of k measurements, in binary order. */
export const allPatterns = (k) =>
  Array.from({ length: 2 ** k }, (_, i) => Array.from({ length: k }, (_, j) => (i >> (k - 1 - j)) & 1))

/** The worst corrected fidelity of a wire over every outcome pattern. */
export function worstFidelity({ input, angles, adapt = true }) {
  return Math.min(...allPatterns(angles.length).map((pick) => runWire({ input, angles, pick, adapt }).fidelity))
}

/** The average corrected fidelity over every outcome pattern (each is equally likely). */
export function meanFidelity({ input, angles, adapt = true }) {
  const all = allPatterns(angles.length).map((pick) => runWire({ input, angles, pick, adapt }).fidelity)
  return all.reduce((a, b) => a + b, 0) / all.length
}

// ── two wires joined by one CZ bond ─────────────────────────────────────────

/*
 * Four qubits: inputs on 0 and 2, outputs on 1 and 3, edges 0-1, 2-3 and the
 * bond 1-3. Measuring 0 at θ and 2 at φ leaves on (1, 3)
 *     CZ · (X^{m0} H Rz(θ) ⊗ X^{m2} H Rz(φ)) |ψ1⟩|ψ2⟩
 *   = (X^{m0} Z^{m2} ⊗ Z^{m0} X^{m2}) · CZ · (H Rz(θ) ⊗ H Rz(φ)) |ψ1⟩|ψ2⟩,
 * because CZ (X ⊗ I) = (X ⊗ Z) CZ.
 */
export const BOND_EDGES = [[0, 1], [2, 3], [1, 3]]

const kron2 = (a, b) => [cmul(a[0], b[0]), cmul(a[1], b[0]), cmul(a[0], b[1]), cmul(a[1], b[1])]
// kron2(a, b): index = bitA + 2·bitB, matching amplitudesIn(state, [A, B]).

export function runBond({ inputs, angles, pick }) {
  let state = graphState(4, BOND_EDGES, { 0: inputs[0], 2: inputs[1] })
  const r0 = measureAngle(state, 0, angles[0], Array.isArray(pick) ? pick[0] : pick)
  state = r0.state
  const r2 = measureAngle(state, 2, angles[1], Array.isArray(pick) ? pick[1] : pick)
  state = r2.state
  const m0 = r0.outcome
  const m2 = r2.outcome
  const raw = amplitudesIn(state, [1, 3])
  // Undo (X^{m0} Z^{m2}) on qubit 1 and (Z^{m0} X^{m2}) on qubit 3.
  const fix1 = correctionMatrix({ x: m0, z: m2 })
  const fix3 = correctionMatrix({ x: m2, z: m0 })
  let fixed = { qubits: [1, 3], amp: raw }
  fixed = applyOne(applyOne(fixed, 1, fix1), 3, fix3)
  const a = apply2(product(GATES.H, rz(angles[0])), inputs[0])
  const b = apply2(product(GATES.H, rz(angles[1])), inputs[1])
  const target = kron2(a, b).map((c, i) => (i === 3 ? cscale(c, -1) : c))
  return {
    outcomes: [m0, m2],
    probs: [r0.prob, r2.prob],
    byproducts: [{ x: m0, z: m2 }, { x: m2, z: m0 }],
    raw,
    corrected: fixed.amp,
    target,
    fidelity: fidelity(fixed.amp, target),
    concurrence: concurrence(fixed.amp),
  }
}

/** Concurrence of a pure two-qubit state, 2|a00 a11 − a01 a10|. 0 for product, 1 for a Bell state. */
export function concurrence(amp) {
  const d = cadd(cmul(amp[0], amp[3]), cscale(cmul(amp[1], amp[2]), -1))
  return 2 * Math.hypot(d[0], d[1])
}

// ── carving: a Z measurement deletes a vertex ───────────────────────────────

/**
 * Measure vertex a of |G⟩ in Z with outcome m. The rest is left in
 * Π_{b ∈ N(a)} Z_b^m |G − a⟩. Returns the fidelity of the measured state,
 * after undoing those Z's, with the graph state of G with a removed.
 */
export function carve(n, edges, a, m) {
  const g = graphState(n, edges)
  const r = measureZ(g, a, m)
  let s = r.state
  if (m) for (const b of neighbours(edges, a)) s = applyOne(s, b, GATES.Z)
  const rest = edges.filter(([u, v]) => u !== a && v !== a)
  let want = productState(s.qubits)
  for (const [u, v] of rest) want = applyCZ(want, u, v)
  return { prob: r.prob, fidelity: fidelity(s.amp, want.amp), edgesLeft: rest.length }
}

/**
 * Measure several vertices in Z, outcomes from `pick` (array by vertex, or an
 * rng), undo the Z byproducts on their neighbours, and compare with the graph
 * state of what is left. Returns the outcomes, the remaining vertices and
 * bonds, and that fidelity (1 when the rule holds).
 */
export function carveMany(n, edges, removed, pick = 0) {
  let s = graphState(n, edges)
  const outcomes = {}
  for (const a of removed) {
    const choose = typeof pick === 'function' ? pick : Array.isArray(pick) ? pick[a] ?? 0 : pick
    const r = measureZ(s, a, choose)
    outcomes[a] = r.outcome
    s = r.state
    if (r.outcome) for (const b of neighbours(edges, a)) if (!removed.includes(b)) s = applyOne(s, b, GATES.Z)
  }
  const rest = edges.filter(([u, v]) => !removed.includes(u) && !removed.includes(v))
  let want = productState(s.qubits)
  for (const [u, v] of rest) want = applyCZ(want, u, v)
  return { outcomes, qubits: s.qubits, edges: rest, fidelity: fidelity(s.amp, want.amp) }
}

// ── formatting ──────────────────────────────────────────────────────────────

export const fmt = (v, d = 3) => `${v < -0.5 * 10 ** -d ? '−' : ''}${Math.abs(v).toFixed(d)}`
export const fmtDeg = (rad) => {
  const d = Math.round((rad * 180) / Math.PI)
  return `${d < 0 ? '−' : ''}${Math.abs(d)}°`
}

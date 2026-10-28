// Gate decomposition numerics for the gate_decomposition chapter, its figures
// and DecompositionLab.
//
// One module, so a number the chapter quotes, a figure draws and the lab
// prints all come from the same code.
//
// Conventions (the same as densityMatrix.js, whose matrix core this reuses):
//   * complex numbers are [re, im] pairs and matrices are arrays of rows;
//   * Rz(θ) = diag(e^{−iθ/2}, e^{iθ/2}), Ry(θ) = [[cos θ/2, −sin θ/2],
//     [sin θ/2, cos θ/2]], so a rotation by θ turns the Bloch vector by θ;
//   * several qubits: qubit 0 is the LEFT tensor factor, the high bit of the
//     index, so CNOT(0, 1) is |0⟩⟨0| ⊗ I + |1⟩⟨1| ⊗ X with qubit 0 the control;
//   * a circuit is a list of gates in the order they are applied; its matrix
//     is the product with the first gate on the right;
//   * "equal up to phase" means U = e^{iφ} V for one real φ. The distance used
//     for approximations is the phase-free operator-norm distance
//     min_φ ‖U − e^{iφ} V‖, which for 2×2 unitaries has the closed form
//     √(2 − |Tr U†V|).

import { matMul, dagger, kron, PAULI, identity, maxDiff, matScale } from './densityMatrix.js'

export { matMul, dagger, kron, identity, maxDiff }

// ── complex numbers ─────────────────────────────────────────────────────────

const cx = (re, im = 0) => [re, im]
const cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]
const cdiv = (a, b) => {
  const d = b[0] * b[0] + b[1] * b[1]
  return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]
}
const cabs = (a) => Math.hypot(a[0], a[1])
const carg = (a) => Math.atan2(a[1], a[0])
/** e^{iθ} */
export const cis = (t) => [Math.cos(t), Math.sin(t)]

/** Multiply every entry of a matrix by a complex number. */
export const cscaleMat = (A, z) => A.map((row) => row.map((v) => cmul(v, z)))

/** Wrap an angle into (−π, π]. */
export function wrap(t) {
  let a = t % (2 * Math.PI)
  if (a <= -Math.PI) a += 2 * Math.PI
  if (a > Math.PI) a -= 2 * Math.PI
  if (Math.abs(a + Math.PI) < 1e-12) a = Math.PI
  return a
}

export const deg = (t) => (t * 180) / Math.PI
export const rad = (d) => (d * Math.PI) / 180

// ── one-qubit gates ─────────────────────────────────────────────────────────

const S2 = Math.SQRT1_2

export const rz = (t) => [[cis(-t / 2), cx(0)], [cx(0), cis(t / 2)]]
export const ry = (t) => [[cx(Math.cos(t / 2)), cx(-Math.sin(t / 2))], [cx(Math.sin(t / 2)), cx(Math.cos(t / 2))]]
export const rx = (t) => [[cx(Math.cos(t / 2)), cx(0, -Math.sin(t / 2))], [cx(0, -Math.sin(t / 2)), cx(Math.cos(t / 2))]]
/** diag(1, e^{iθ}) */
export const phase = (t) => [[cx(1), cx(0)], [cx(0), cis(t)]]

/** A rotation by angle θ about the unit axis n = (nx, ny, nz): exp(−iθ n·σ/2). */
export function rotation(theta, [nx, ny, nz]) {
  const c = Math.cos(theta / 2)
  const s = Math.sin(theta / 2)
  return [
    [cx(c, -s * nz), cx(-s * ny, -s * nx)],
    [cx(s * ny, -s * nx), cx(c, s * nz)],
  ]
}

/** The axis at polar angle ϑ from z and azimuth φ from x. */
export const axisOf = (polar, azimuth) => [
  Math.sin(polar) * Math.cos(azimuth), Math.sin(polar) * Math.sin(azimuth), Math.cos(polar),
]

/** The trapped-ion rotation R(θ, φ) = exp(−iθ/2 (cos φ X + sin φ Y)). */
export const ionR = (theta, phi) => rotation(theta, [Math.cos(phi), Math.sin(phi), 0])

export const GATES = {
  I: identity(2),
  H: [[cx(S2), cx(S2)], [cx(S2), cx(-S2)]],
  X: PAULI.X,
  Y: PAULI.Y,
  Z: PAULI.Z,
  S: phase(Math.PI / 2),
  Sdg: phase(-Math.PI / 2),
  T: phase(Math.PI / 4),
  Tdg: phase(-Math.PI / 4),
  /** IBM's sx, the square root of X: [[1 + i, 1 − i], [1 − i, 1 + i]]/2. */
  SX: [[cx(0.5, 0.5), cx(0.5, -0.5)], [cx(0.5, -0.5), cx(0.5, 0.5)]],
}

/** A one-qubit gate that is not symmetric: (1/5)[[3, −4], [4i, 3i]]. */
export const GATE_345 = [[cx(0.6), cx(-0.8)], [cx(0, 0.8), cx(0, 0.6)]]

export const ONE_QUBIT_PRESETS = [
  { id: 'H', label: 'H', U: GATES.H },
  { id: 'X', label: 'X', U: GATES.X },
  { id: 'S', label: 'S', U: GATES.S },
  { id: 'T', label: 'T', U: GATES.T },
  { id: 'SX', label: 'sx', U: GATES.SX },
  { id: 'TH', label: 'T·H', U: matMul(GATES.T, GATES.H) },
  { id: '345', label: '(3, 4, 5) gate', U: GATE_345 },
]

// ── equality up to a global phase ───────────────────────────────────────────

/**
 * The global phase φ with U ≈ e^{iφ} V, read off the largest entry of V,
 * and how far U is from e^{iφ} V entry by entry.
 */
export function globalPhase(U, V) {
  let bi = 0
  let bj = 0
  let best = -1
  V.forEach((row, i) => row.forEach((v, j) => {
    const m = cabs(v)
    if (m > best + 1e-12) { best = m; bi = i; bj = j }
  }))
  const r = cdiv(U[bi][bj], V[bi][bj])
  const phi = carg(r)
  return { phi, diff: maxDiff(U, cscaleMat(V, cis(phi))) }
}

export function equalUpToPhase(U, V, tol = 1e-9) {
  return globalPhase(U, V).diff < tol
}

/** min over φ of the operator norm of U − e^{iφ} V, for 2×2 unitaries. */
export function phaseDistance(U, V) {
  const W = matMul(dagger(U), V)
  const tr = cabs([W[0][0][0] + W[1][1][0], W[0][0][1] + W[1][1][1]])
  return Math.sqrt(Math.max(0, 2 - tr))
}

const det2 = (U) => {
  const a = cmul(U[0][0], U[1][1])
  const b = cmul(U[0][1], U[1][0])
  return [a[0] - b[0], a[1] - b[1]]
}

// ── Euler angles: U = e^{iα} Rz(β) Ry(γ) Rz(δ) ──────────────────────────────

/**
 * The ZYZ Euler angles of a 2×2 unitary.
 *
 *   γ = 2 atan2(|U10|, |U00|)
 *   with V = e^{−iα} U of determinant 1:  β + δ = 2 arg V11,  β − δ = 2 arg V10
 *
 * When one of cos(γ/2), sin(γ/2) is zero only β + δ or β − δ is defined, and
 * δ is set to 0. β and δ are wrapped into (−π, π] and α is then read off the
 * rebuilt product, so the four always rebuild U exactly.
 */
export function zyz(U) {
  const tiny = 1e-9
  const gamma = 2 * Math.atan2(cabs(U[1][0]), cabs(U[0][0]))
  const a0 = carg(det2(U)) / 2
  const V = cscaleMat(U, cis(-a0))
  let beta
  let delta
  if (cabs(U[1][0]) < tiny) {
    beta = 2 * carg(V[1][1])
    delta = 0
  } else if (cabs(U[0][0]) < tiny) {
    beta = 2 * carg(V[1][0])
    delta = 0
  } else {
    const sum = 2 * carg(V[1][1])
    const diff = 2 * carg(V[1][0])
    beta = (sum + diff) / 2
    delta = (sum - diff) / 2
  }
  beta = wrap(beta)
  delta = wrap(delta)
  const M = euler(beta, gamma, delta)
  const { phi } = globalPhase(U, M)
  return { alpha: wrap(phi), beta, gamma, delta }
}

/** Rz(β) Ry(γ) Rz(δ), the matrix of the three rotations. */
export const euler = (beta, gamma, delta) => matMul(rz(beta), matMul(ry(gamma), rz(delta)))

/** e^{iα} Rz(β) Ry(γ) Rz(δ). */
export const fromZyz = ({ alpha, beta, gamma, delta }) => cscaleMat(euler(beta, gamma, delta), cis(alpha))

// ── native one-qubit sequences ──────────────────────────────────────────────

/** The matrix of a one-qubit sequence, in the order applied: [{ g, t }]. */
export function sequenceMatrix(seq) {
  let M = identity(2)
  for (const { g, t } of seq) {
    let G
    if (g === 'rz') G = rz(t)
    else if (g === 'sx') G = GATES.SX
    else if (g === 'x') G = GATES.X
    else G = GATES[g]
    M = matMul(G, M)
  }
  return M
}

/**
 * Any one-qubit gate as rz sx rz sx rz, the form IBM's compiler uses:
 * U ∝ Rz(β + π) · sx · Rz(γ + π) · sx · Rz(δ). Returned in the order applied.
 */
export function rzSxForm(U) {
  const { beta, gamma, delta } = zyz(U)
  return [
    { g: 'rz', t: wrap(delta) },
    { g: 'sx' },
    { g: 'rz', t: wrap(gamma + Math.PI) },
    { g: 'sx' },
    { g: 'rz', t: wrap(beta + Math.PI) },
  ]
}

const near = (a, b) => Math.abs(wrap(a - b)) < 1e-7

/**
 * The shortest IBM sequence for a one-qubit gate:
 *   γ = 0:   one rz (no pulse at all);
 *   γ = π/2: rz sx rz, since sx ∝ Rz(−π/2) Ry(π/2) Rz(π/2);
 *   γ = π:   rz x rz, by the same identity for x;
 *   else:    rz sx rz sx rz.
 */
export function nativeSequence(U) {
  const { beta, gamma, delta } = zyz(U)
  if (Math.abs(gamma) < 1e-7) return [{ g: 'rz', t: wrap(beta + delta) }]
  const outer = [{ g: 'rz', t: wrap(delta - Math.PI / 2) }, null, { g: 'rz', t: wrap(beta + Math.PI / 2) }]
  if (near(gamma, Math.PI / 2)) return [outer[0], { g: 'sx' }, outer[2]]
  if (near(gamma, Math.PI)) return [outer[0], { g: 'x' }, outer[2]]
  return rzSxForm(U)
}

/** Pulses in a native sequence: sx and x are pulses, rz is a frame change. */
export const pulseCount = (seq) => seq.filter((s) => s.g !== 'rz').length

/**
 * The trapped-ion form: one physical pulse R(γ, π/2 − δ), then a virtual
 * Rz(β + δ). U ∝ Rz(β + δ) R(γ, π/2 − δ).
 */
export function ionForm(U) {
  const { beta, gamma, delta } = zyz(U)
  return { theta: gamma, phi: wrap(Math.PI / 2 - delta), z: wrap(beta + delta) }
}

export const ionFormMatrix = ({ theta, phi, z }) => matMul(rz(z), ionR(theta, phi))

// ── Bloch sphere ────────────────────────────────────────────────────────────

/** Turn a Bloch vector about z by θ. */
export const turnZ = ([x, y, z], t) => [x * Math.cos(t) - y * Math.sin(t), x * Math.sin(t) + y * Math.cos(t), z]
/** Turn a Bloch vector about y by θ. */
export const turnY = ([x, y, z], t) => [x * Math.cos(t) + z * Math.sin(t), y, -x * Math.sin(t) + z * Math.cos(t)]

/**
 * The path of a Bloch vector through Rz(δ), then Ry(γ), then Rz(β): an array
 * of three arcs, each a list of points.
 */
export function eulerPath(start, { beta, gamma, delta }, samples = 24) {
  const arcs = []
  let p = start
  for (const [turn, t] of [[turnZ, delta], [turnY, gamma], [turnZ, beta]]) {
    const pts = []
    for (let k = 0; k <= samples; k++) pts.push(turn(p, (t * k) / samples))
    arcs.push(pts)
    p = pts[pts.length - 1]
  }
  return arcs
}

// ── several qubits ──────────────────────────────────────────────────────────

const dimOf = (n) => 1 << n
const bit = (i, q, n) => (i >> (n - 1 - q)) & 1

/** A one-qubit gate G on qubit q of n, as a 2^n matrix. */
export function onQubit(G, q, n) {
  let M = [[cx(1)]]
  for (let k = 0; k < n; k++) M = kron(M, k === q ? G : identity(2))
  return M
}

/** CNOT with control c and target t, on n qubits. */
export function cnotOn(c, t, n) {
  const d = dimOf(n)
  const M = Array.from({ length: d }, () => Array.from({ length: d }, () => cx(0)))
  for (let i = 0; i < d; i++) {
    const j = bit(i, c, n) ? i ^ (1 << (n - 1 - t)) : i
    M[j][i] = cx(1)
  }
  return M
}

/** |0⟩⟨0| ⊗ I + |1⟩⟨1| ⊗ U on two qubits, control first. */
export function controlled(U) {
  const M = identity(4)
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) M[2 + i][2 + j] = U[i][j]
  return M
}

const realMat = (rows) => rows.map((r) => r.map((v) => (Array.isArray(v) ? v : cx(v))))

export const CNOT = cnotOn(0, 1, 2)
export const CZ = realMat([[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, -1]])
export const SWAP = realMat([[1, 0, 0, 0], [0, 0, 1, 0], [0, 1, 0, 0], [0, 0, 0, 1]])
export const ISWAP = realMat([[1, 0, 0, 0], [0, 0, cx(0, 1), 0], [0, cx(0, 1), 0, 0], [0, 0, 0, 1]])
export const SQRT_SWAP = realMat([
  [1, 0, 0, 0],
  [0, cx(0.5, 0.5), cx(0.5, -0.5), 0],
  [0, cx(0.5, -0.5), cx(0.5, 0.5), 0],
  [0, 0, 0, 1],
])
/** IBM's echoed cross resonance gate, as Qiskit defines it. */
export const ECR = matScale(realMat([
  [0, 1, 0, cx(0, 1)],
  [1, 0, cx(0, -1), 0],
  [0, cx(0, 1), 0, 1],
  [cx(0, -1), 0, 1, 0],
]), S2)
/** The Mølmer-Sørensen gate at full strength: exp(−i π/4 X⊗X). */
export const MS = (() => {
  const XX = kron(PAULI.X, PAULI.X)
  const c = Math.cos(Math.PI / 4)
  const s = Math.sin(Math.PI / 4)
  return identity(4).map((row, i) => row.map((v, j) => [c * v[0], -s * XX[i][j][0]]))
})()
export const CH = controlled(GATES.H)

/** The Toffoli: flips qubit 2 when qubits 0 and 1 are both 1. */
export const TOFFOLI = (() => {
  const M = identity(8)
  M[6] = [0, 0, 0, 0, 0, 0, 0, 1].map((v) => cx(v))
  M[7] = [0, 0, 0, 0, 0, 0, 1, 0].map((v) => cx(v))
  return M
})()

/**
 * The matrix of a circuit on n qubits. Gates in the order applied:
 *   { g: 'cx', c, t } for CNOT, { g: 'H' | 'T' | ..., q } from GATES,
 *   { g: 'rz' | 'ry' | 'p', q, t } for rotations and phase gates,
 *   { g: 'u', q, U } for any 2×2 matrix.
 */
export function circuitMatrix(n, gates) {
  let M = identity(dimOf(n))
  for (const gate of gates) {
    let G
    if (gate.g === 'cx') G = cnotOn(gate.c, gate.t, n)
    else if (gate.g === 'rz') G = onQubit(rz(gate.t), gate.q, n)
    else if (gate.g === 'ry') G = onQubit(ry(gate.t), gate.q, n)
    else if (gate.g === 'p') G = onQubit(phase(gate.t), gate.q, n)
    else if (gate.g === 'u') G = onQubit(gate.U, gate.q, n)
    else G = onQubit(GATES[gate.g], gate.q, n)
    M = matMul(G, M)
  }
  return M
}

/** CNOTs, T-type gates (T and T†) and other one-qubit gates in a circuit. */
export function gateCounts(gates) {
  const cnot = gates.filter((g) => g.g === 'cx').length
  const t = gates.filter((g) => g.g === 'T' || g.g === 'Tdg').length
  return { cnot, t, oneQubit: gates.length - cnot, total: gates.length }
}

// ── the standard constructions ──────────────────────────────────────────────

/** CZ = (I ⊗ H) CNOT (I ⊗ H). */
export const CZ_CIRCUIT = [{ g: 'H', q: 1 }, { g: 'cx', c: 0, t: 1 }, { g: 'H', q: 1 }]

/** SWAP = three CNOTs, the middle one reversed. */
export const SWAP_CIRCUIT = [{ g: 'cx', c: 0, t: 1 }, { g: 'cx', c: 1, t: 0 }, { g: 'cx', c: 0, t: 1 }]

/**
 * Controlled-U from two CNOTs (Nielsen and Chuang, Corollary 4.2 and
 * Fig. 4.6). With U = e^{iα} Rz(β) Ry(γ) Rz(δ):
 *   A = Rz(β) Ry(γ/2),  B = Ry(−γ/2) Rz(−(δ + β)/2),  C = Rz((δ − β)/2),
 * so ABC = I and A X B X C = e^{−iα} U. The circuit is C on the target, CNOT,
 * B, CNOT, A, and the phase gate P(α) on the control.
 */
export function controlledCircuit(U) {
  const { alpha, beta, gamma, delta } = zyz(U)
  const A = matMul(rz(beta), ry(gamma / 2))
  const B = matMul(ry(-gamma / 2), rz(-(delta + beta) / 2))
  const C = rz((delta - beta) / 2)
  return {
    parts: { A, B, C, alpha },
    gates: [
      { g: 'u', q: 1, U: C, label: 'C' },
      { g: 'cx', c: 0, t: 1 },
      { g: 'u', q: 1, U: B, label: 'B' },
      { g: 'cx', c: 0, t: 1 },
      { g: 'u', q: 1, U: A, label: 'A' },
      { g: 'p', q: 0, t: alpha, label: 'P(α)' },
    ],
  }
}

/** Toffoli from six CNOTs and seven T or T† gates (Nielsen and Chuang Fig. 4.9). */
export const TOFFOLI_CIRCUIT = [
  { g: 'H', q: 2 },
  { g: 'cx', c: 1, t: 2 },
  { g: 'Tdg', q: 2 },
  { g: 'cx', c: 0, t: 2 },
  { g: 'T', q: 2 },
  { g: 'cx', c: 1, t: 2 },
  { g: 'Tdg', q: 2 },
  { g: 'cx', c: 0, t: 2 },
  { g: 'T', q: 1 },
  { g: 'T', q: 2 },
  { g: 'H', q: 2 },
  { g: 'cx', c: 0, t: 1 },
  { g: 'T', q: 0 },
  { g: 'Tdg', q: 1 },
  { g: 'cx', c: 0, t: 1 },
]

/**
 * Controlled-H from ONE CNOT. With A = Ry(π/4) H, A X A† = H, so
 * controlled-H = (I ⊗ A) CNOT (I ⊗ A†). The ABC construction above uses two
 * CNOTs because it works for every U; this U is special.
 */
export const CH_ONE_CNOT = (() => {
  const A = matMul(ry(Math.PI / 4), GATES.H)
  return [
    { g: 'u', q: 1, U: dagger(A), label: 'A†' },
    { g: 'cx', c: 0, t: 1 },
    { g: 'u', q: 1, U: A, label: 'A' },
  ]
})()

/** The constructions the chapter and the lab verify, each with its target. */
export const CONSTRUCTIONS = [
  { id: 'cz', label: 'CZ', n: 2, target: CZ, gates: CZ_CIRCUIT },
  { id: 'swap', label: 'SWAP', n: 2, target: SWAP, gates: SWAP_CIRCUIT },
  { id: 'cs', label: 'Controlled-S (ABC)', n: 2, target: controlled(GATES.S), gates: controlledCircuit(GATES.S).gates },
  { id: 'ch', label: 'Controlled-H', n: 2, target: controlled(GATES.H), gates: CH_ONE_CNOT },
  { id: 'toffoli', label: 'Toffoli', n: 3, target: TOFFOLI, gates: TOFFOLI_CIRCUIT },
]

/** Build a construction and compare it with its target, up to a global phase. */
export function verifyConstruction(c) {
  const M = circuitMatrix(c.n, c.gates)
  const { phi, diff } = globalPhase(M, c.target)
  return { ...gateCounts(c.gates), phase: phi, diff, ok: diff < 1e-9 }
}

// ── how many CNOTs a two-qubit gate needs ───────────────────────────────────

const YY = kron(PAULI.Y, PAULI.Y)
const transpose = (A) => A.map((row, i) => row.map((_, j) => A[j][i]))

function det4(M) {
  // Gaussian elimination with complex pivots.
  const A = M.map((r) => r.map((v) => [v[0], v[1]]))
  let d = cx(1)
  for (let k = 0; k < 4; k++) {
    let p = k
    for (let i = k + 1; i < 4; i++) if (cabs(A[i][k]) > cabs(A[p][k])) p = i
    if (cabs(A[p][k]) < 1e-14) return cx(0)
    if (p !== k) { [A[p], A[k]] = [A[k], A[p]]; d = [-d[0], -d[1]] }
    d = cmul(d, A[k][k])
    for (let i = k + 1; i < 4; i++) {
      const f = cdiv(A[i][k], A[k][k])
      for (let j = k; j < 4; j++) {
        const m = cmul(f, A[k][j])
        A[i][j] = [A[i][j][0] - m[0], A[i][j][1] - m[1]]
      }
    }
  }
  return d
}

/**
 * γ(U) = U (Y⊗Y) Uᵀ (Y⊗Y) for U scaled to determinant 1, and its trace.
 * Conjugating by Y⊗Y is the transpose in the magic basis, so γ(U) does not
 * change when one-qubit gates act after U, and its eigenvalues are what is
 * left of U once the one-qubit gates on either side are stripped away.
 */
export function gammaInvariant(U) {
  const scale = cis(-carg(det4(U)) / 4)
  const V = cscaleMat(U, scale)
  const G = matMul(matMul(V, YY), matMul(transpose(V), YY))
  const tr = G.reduce((acc, row, i) => [acc[0] + row[i][0], acc[1] + row[i][1]], cx(0))
  return { G, trace: tr }
}

/**
 * The fewest CNOTs (with any one-qubit gates around them) that make a
 * two-qubit unitary, by the test of Shende, Bullock and Markov (2004):
 *   0 if γ(U) = ±I;  1 if Tr γ(U) = 0 and γ(U)² = −I;
 *   2 if Tr γ(U) is real;  otherwise 3.
 * The determinant scaling is fixed only up to a power of i, which multiplies
 * γ(U) by ±1, so each condition is unchanged by it.
 */
export function cnotCount(U, tol = 1e-7) {
  const { G, trace } = gammaInvariant(U)
  const I4 = identity(4)
  if (maxDiff(G, I4) < tol || maxDiff(G, matScale(I4, -1)) < tol) return 0
  if (cabs(trace) < tol && maxDiff(matMul(G, G), matScale(I4, -1)) < tol) return 1
  if (Math.abs(trace[1]) < tol) return 2
  return 3
}

export const TWO_QUBIT_PRESETS = [
  { id: 'local', label: 'H ⊗ T', U: kron(GATES.H, GATES.T) },
  { id: 'cnot', label: 'CNOT', U: CNOT },
  { id: 'cz', label: 'CZ', U: CZ },
  { id: 'ecr', label: 'ECR', U: ECR },
  { id: 'ms', label: 'MS', U: MS },
  { id: 'ch', label: 'Controlled-H', U: CH },
  { id: 'iswap', label: 'iSWAP', U: ISWAP },
  { id: 'sqrtswap', label: '√SWAP', U: SQRT_SWAP },
  { id: 'swap', label: 'SWAP', U: SWAP },
]

// ── counting parameters ─────────────────────────────────────────────────────

/** Real parameters of an n-qubit unitary up to global phase: 4^n − 1. */
export const unitaryParameters = (n) => 4 ** n - 1

/** At least this many arbitrary two-qubit gates, each fixing at most 15. */
export const twoQubitGateLowerBound = (n) => Math.ceil(unitaryParameters(n) / 15)

/** At least this many CNOTs (Shende, Markov and Bullock 2004). */
export const cnotLowerBound = (n) => Math.ceil((4 ** n - 3 * n - 1) / 4)

/** Two-qubit gates in the textbook QFT on n qubits (controlled phases). */
export const qftTwoQubitGates = (n) => (n * (n - 1)) / 2

// ── finite gate sets: approximating Rz(θ) from H and T ──────────────────────

/** The Solovay-Kitaev exponent of the standard proof, log 5 / log(3/2). */
export const SK_EXPONENT = Math.log(5) / Math.log(1.5)

/** About 3 log2(1/ε) T gates for an Rz to accuracy ε (Ross and Selinger 2016). */
export const rossSelingerT = (eps) => 3 * Math.log2(1 / eps)

/**
 * The best H/T word of each length up to maxLen for the target, by brute
 * force. Words with HH (which is the identity) or eight T in a row (also the
 * identity) are skipped, since they never beat a shorter word. Returns, for
 * each length L, the best error over all words of length at most L, the word
 * that reaches it, its T count, and how many words were tried.
 * A word is written in the order applied, left to right.
 */
//
// The words and their matrices do not depend on the target, so they are
// enumerated once (depth first, in the order the search always visited them)
// and kept; a search then only measures distances. The order matters: among
// words of one length with the same error the first one visited wins, and a
// depth-first visit restricted to lengths ≤ L is the same visit at any cap.
let wordCache = { maxLen: -1, words: [] }

/**
 * matMul for 2×2, with the same products, sums, order and zero skipping, so
 * every entry is the same double matMul would give.
 */
function mul2(A, B) {
  const out = [[[0, 0], [0, 0]], [[0, 0], [0, 0]]]
  for (let i = 0; i < 2; i++) {
    for (let k = 0; k < 2; k++) {
      const a = A[i][k]
      if (a[0] === 0 && a[1] === 0) continue
      for (let j = 0; j < 2; j++) {
        const b = B[k][j]
        const o = out[i][j]
        out[i][j] = [o[0] + (a[0] * b[0] - a[1] * b[1]), o[1] + (a[0] * b[1] + a[1] * b[0])]
      }
    }
  }
  return out
}

function htWords(maxLen) {
  if (wordCache.maxLen >= maxLen) return wordCache.words
  const H = GATES.H
  const T = GATES.T
  const words = []
  const stack = [{ M: identity(2), word: '', tRun: 0 }]
  while (stack.length) {
    const { M, word, tRun } = stack.pop()
    const L = word.length
    if (L === maxLen) continue
    const last = word[L - 1]
    if (last !== 'H') {
      const node = { M: mul2(H, M), word: `${word}H`, tRun: 0 }
      words.push(node)
      stack.push(node)
    }
    if (tRun < 7) {
      const node = { M: mul2(T, M), word: `${word}T`, tRun: tRun + 1 }
      words.push(node)
      stack.push(node)
    }
  }
  wordCache = { maxLen, words }
  return words
}

/**
 * phaseDistance(target, ·) with U† taken once: the same products and sums in
 * the same order as matMul(dagger(U), V), so the result is the same double,
 * without allocating two matrices per word.
 */
function distanceTo(target) {
  const D = dagger(target)
  const diag = (i, V) => {
    let re = 0
    let im = 0
    for (let k = 0; k < 2; k++) {
      const a = D[i][k]
      if (a[0] === 0 && a[1] === 0) continue
      const b = V[k][i]
      re += a[0] * b[0] - a[1] * b[1]
      im += a[0] * b[1] + a[1] * b[0]
    }
    return [re, im]
  }
  return (V) => {
    const w0 = diag(0, V)
    const w1 = diag(1, V)
    return Math.sqrt(Math.max(0, 2 - Math.hypot(w0[0] + w1[0], w0[1] + w1[1])))
  }
}

export function searchHT(target, maxLen) {
  const best = Array.from({ length: maxLen + 1 }, () => ({ err: Infinity, word: '', tried: 0 }))
  const id0 = phaseDistance(target, identity(2))
  best[0] = { err: id0, word: '', tried: 1 }
  const dist = distanceTo(target)
  for (const { M, word } of htWords(maxLen)) {
    const L = word.length
    if (L > maxLen) continue
    const e = dist(M)
    best[L].tried += 1
    if (e < best[L].err - 1e-12) best[L] = { ...best[L], err: e, word }
  }
  // Best over all words of length at most L.
  const out = []
  let run = { err: Infinity, word: '' }
  for (let L = 0; L <= maxLen; L++) {
    if (best[L].err < run.err - 1e-12) run = { err: best[L].err, word: best[L].word }
    out.push({ length: L, err: run.err, word: run.word, tCount: [...run.word].filter((ch) => ch === 'T').length, tried: best[L].tried })
  }
  return out
}

/** The matrix of an H/T word, applied left to right. */
export function wordMatrix(word) {
  let M = identity(2)
  for (const ch of word) M = matMul(ch === 'H' ? GATES.H : GATES.T, M)
  return M
}

// ── formatting ──────────────────────────────────────────────────────────────

/** An angle in degrees with one decimal and the minus sign U+2212. */
export function fmtDeg(t, digits = 1) {
  let d = deg(t)
  if (Math.abs(d) < 0.5 * 10 ** -digits) d = 0
  return `${d < 0 ? '−' : ''}${Math.abs(d).toFixed(digits)}°`
}

/** A native sequence as text: "rz(90.0°) sx rz(90.0°)". */
export function fmtSequence(seq) {
  return seq.map((s) => (s.g === 'rz' ? `rz(${fmtDeg(s.t)})` : s.g)).join(' ')
}

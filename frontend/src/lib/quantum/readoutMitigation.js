// Shots, error bars, readout errors and their correction: the numerics of the
// running_on_hardware chapter, its figures and RealRunLab.
//
// Conventions match the simulator and Qiskit. A bitstring label is
// little-endian: qubit 0 is the rightmost character, so qubit q is bit q of the
// integer the label spells. A probability vector of n qubits is indexed by that
// integer (index 1 = label "01" for two qubits = qubit 0 read as 1).
//
// A confusion matrix M is column stochastic: M[measured][true]. The measured
// distribution is p_measured = M p_true. For one qubit
//
//     M = [[1 − P(1|0), P(0|1)],
//          [P(1|0),     1 − P(0|1)]]
//
// where P(1|0) is the chance of reading 1 after preparing |0⟩.
//
// The prediction of a run is exact rather than sampled: predictDistribution
// enumerates every Pauli error the simulator's depolarizing model can insert
// after each gate, weights each branch by its probability, and then applies the
// readout confusion matrix. It is the distribution sampleShots' trajectory
// mode converges to (the test checks that), so a figure can quote it to three
// places without sampling noise.

import { simulate, sampleShots } from './simulator.js'
import { bestChain, noiseFromDevice } from './calibration.js'

// ── shots and binomial error ───────────────────────────────────────────────

/** Standard error of an estimated probability p from N shots: √(p(1 − p)/N). */
export const standardError = (p, N) => Math.sqrt((p * (1 - p)) / N)

/** Shots needed for a standard error no larger than `target` at probability p. */
export const shotsForError = (p, target) => Math.ceil((p * (1 - p)) / (target * target) - 1e-9)

/** Standard error of an expectation value E of a ±1 observable: √((1 − E²)/N). */
export const expectationError = (E, N) => Math.sqrt(Math.max(0, 1 - E * E) / N)

/** Total shots in a counts map. */
export const totalShots = (counts) => Object.values(counts).reduce((s, n) => s + n, 0)

/** The bit of qubit q in a little-endian label. */
export const bitOf = (label, q) => Number(label[label.length - 1 - q])

/** The label of integer i on n qubits, little-endian (qubit 0 rightmost). */
export function labelOf(i, n) {
  let s = ''
  for (let q = n - 1; q >= 0; q -= 1) s += (i >> q) & 1
  return s
}

/** Every label of n qubits in index order. */
export const labels = (n) => Array.from({ length: 1 << n }, (_, i) => labelOf(i, n))

/**
 * ⟨Z⊗…⊗Z⟩ on `qubits` from counts: each shot counts +1 when the parity of
 * those bits is even, −1 when odd. With one qubit this is (N0 − N1)/N.
 */
export function parityExpectation(counts, qubits = [0]) {
  const N = totalShots(counts)
  let s = 0
  for (const [label, n] of Object.entries(counts)) {
    const parity = qubits.reduce((x, q) => x ^ bitOf(label, q), 0)
    s += parity ? -n : n
  }
  return N ? s / N : 0
}

/** ⟨Z⟩ with its standard error, from counts. */
export function expectationWithError(counts, qubits = [0]) {
  const N = totalShots(counts)
  const value = parityExpectation(counts, qubits)
  return { value, error: expectationError(value, N), shots: N }
}

// ── vectors and matrices ───────────────────────────────────────────────────

/** Counts to a probability vector over n qubits. */
export function countsToVector(counts, n) {
  const N = totalShots(counts)
  return labels(n).map((l) => (N ? (counts[l] || 0) / N : 0))
}

/** A { label: probability } map to a vector over n qubits. */
export const distToVector = (dist, n) => labels(n).map((l) => dist[l] || 0)

/** A vector back to a { label: probability } map. */
export function vectorToDist(v) {
  const n = Math.round(Math.log2(v.length))
  return Object.fromEntries(v.map((p, i) => [labelOf(i, n), p]))
}

export const matVec = (M, v) => M.map((row) => row.reduce((s, x, j) => s + x * v[j], 0))

/** Kronecker product A ⊗ B of real matrices. */
export function kron(A, B) {
  const out = []
  for (let i = 0; i < A.length; i += 1) {
    for (let k = 0; k < B.length; k += 1) {
      const row = []
      for (let j = 0; j < A[0].length; j += 1) {
        for (let l = 0; l < B[0].length; l += 1) row.push(A[i][j] * B[k][l])
      }
      out.push(row)
    }
  }
  return out
}

/** Inverse of a square real matrix by Gauss-Jordan elimination with pivoting. */
export function invert(M) {
  const n = M.length
  const a = M.map((row, i) => [...row, ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))])
  for (let c = 0; c < n; c += 1) {
    let p = c
    for (let r = c + 1; r < n; r += 1) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r
    if (Math.abs(a[p][c]) < 1e-14) throw new Error('The confusion matrix is singular.')
    ;[a[c], a[p]] = [a[p], a[c]]
    const d = a[c][c]
    for (let j = 0; j < 2 * n; j += 1) a[c][j] /= d
    for (let r = 0; r < n; r += 1) {
      if (r === c) continue
      const f = a[r][c]
      if (f) for (let j = 0; j < 2 * n; j += 1) a[r][j] -= f * a[c][j]
    }
  }
  return a.map((row) => row.slice(n))
}

// ── confusion matrices ─────────────────────────────────────────────────────

/** One qubit's confusion matrix from P(1|0) and P(0|1). */
export const confusion = (p10, p01 = p10) => [
  [1 - p10, p01],
  [p10, 1 - p01],
]

/**
 * The n-qubit confusion matrix of independent readouts, perQubit[q] =
 * { p10, p01 } for qubit q. Qubit 0 is the least significant index, so the
 * product is M(n−1) ⊗ … ⊗ M(0).
 */
export function tensorConfusion(perQubit) {
  return perQubit.reduce((acc, q) => kron(confusion(q.p10, q.p01), acc), [[1]])
}

/** Closed-form inverse of a 2×2 confusion matrix; its determinant is 1 − P(1|0) − P(0|1). */
export function invert2(p10, p01 = p10) {
  const det = 1 - p10 - p01
  return [
    [(1 - p01) / det, -p01 / det],
    [-p10 / det, (1 - p10) / det],
  ]
}

/** One-qubit mitigated P(0): (P_meas(0) − P(0|1)) / (1 − P(1|0) − P(0|1)). */
export const mitigateP0 = (pMeas0, p10, p01 = p10) => (pMeas0 - p01) / (1 - p10 - p01)

/** p_true = M⁻¹ p_measured. May have negative entries. */
export const mitigate = (pMeasured, M) => matVec(invert(M), pMeasured)

/**
 * The probability vector nearest to v in Euclidean distance: the least
 * squares fit onto the simplex (sort, find the threshold, clip). This is the
 * fix Smolin, Gambetta and Smith (2012) use for a state with negative
 * eigenvalues, applied here to a vector.
 */
export function projectToSimplex(v) {
  const u = [...v].sort((a, b) => b - a)
  let cum = 0
  let theta = 0
  for (let i = 0; i < u.length; i += 1) {
    cum += u[i]
    const t = (cum - 1) / (i + 1)
    if (u[i] - t > 0) theta = t
  }
  return v.map((x) => Math.max(0, x - theta))
}

/**
 * Standard errors of each entry of the estimate A p̂ when p̂ comes from N
 * multinomial shots: the covariance (diag p − p pᵀ)/N carried through A.
 * With A = I these are the raw binomial errors; with A = M⁻¹ the mitigated
 * ones, which are larger.
 */
export function propagatedErrors(p, N, A = null) {
  const d = p.length
  const cov = p.map((pi, i) => p.map((pj, j) => ((i === j ? pi : 0) - pi * pj) / N))
  if (!A) return cov.map((row, i) => Math.sqrt(Math.max(0, row[i])))
  return A.map((ai) => {
    let s = 0
    for (let j = 0; j < d; j += 1) for (let k = 0; k < d; k += 1) s += ai[j] * cov[j][k] * ai[k]
    return Math.sqrt(Math.max(0, s))
  })
}

/** Readout mitigation of counts: raw and mitigated vectors with error bars, and the clipped fix. */
export function mitigateCounts(counts, M) {
  const n = Math.round(Math.log2(M.length))
  const N = totalShots(counts)
  const raw = countsToVector(counts, n)
  const Minv = invert(M)
  const mitigated = matVec(Minv, raw)
  return {
    shots: N,
    raw,
    rawError: propagatedErrors(raw, N),
    mitigated,
    mitigatedError: propagatedErrors(raw, N, Minv),
    clipped: projectToSimplex(mitigated),
  }
}

// ── comparing distributions ────────────────────────────────────────────────

/** Total variation distance ½ Σ |p − q| between two vectors or two label maps. */
export function tvd(p, q) {
  if (Array.isArray(p)) return 0.5 * p.reduce((s, x, i) => s + Math.abs(x - q[i]), 0)
  const keys = new Set([...Object.keys(p), ...Object.keys(q)])
  let s = 0
  for (const k of keys) s += Math.abs((p[k] || 0) - (q[k] || 0))
  return s / 2
}

/**
 * The total variation distance a perfect run is expected to show from shot
 * noise alone, in the normal approximation: E|p̂ − p| = √(2p(1 − p)/(πN)) per
 * outcome, halved and summed.
 */
export const expectedShotTvd = (p, N) => 0.5 * p.reduce((s, x) => s + Math.sqrt((2 * x * (1 - x)) / (Math.PI * N)), 0)

/** The two-sigma shot-noise band for an outcome predicted at p over N shots, in counts. */
export function countBand(p, N) {
  const sd = Math.sqrt(N * p * (1 - p))
  return { mean: N * p, low: N * p - 2 * sd, high: N * p + 2 * sd, sd }
}

// ── circuits ───────────────────────────────────────────────────────────────

const g = (id, type, targets, controls = [], column = 0, params) => ({
  id, type, targets, controls, column, ...(params ? { params } : {}),
})

const measureAll = (n, column) => Array.from({ length: n }, (_, q) => g(`m${q}`, 'MEASURE', [q], [], column))

/** The three circuits of the lab. Every wire is measured at the end, which is what puts readout error in. */
export const CIRCUITS = {
  bell: {
    id: 'bell', label: 'Bell pair', numQubits: 2,
    gates: [g('h', 'H', [0]), g('cx', 'CX', [1], [0], 1), ...measureAll(2, 2)],
  },
  ghz3: {
    id: 'ghz3', label: 'GHZ, 3 qubits', numQubits: 3,
    gates: [g('h', 'H', [0]), g('cx1', 'CX', [1], [0], 1), g('cx2', 'CX', [2], [1], 2), ...measureAll(3, 3)],
  },
  ry: {
    id: 'ry', label: 'RY(π/3) on one qubit', numQubits: 1,
    gates: [g('ry', 'RY', [0], [], 0, [Math.PI / 3]), ...measureAll(1, 1)],
  },
}

/** The noiseless distribution of a circuit, as a vector. */
export function idealVector(circuit) {
  const { probs } = simulate(circuit, { ignoreMeasurement: true, lean: true })
  return distToVector(probs, circuit.numQubits)
}

const PAULIS = ['I', 'X', 'Y', 'Z']
const pairKey = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`)

/**
 * The exact distribution of `circuit` under a simulator noise object (the
 * depolarizing channel per gate, then readout), as a vector. Readout error
 * is the noise object's per-qubit rate, symmetric, as the simulator treats it.
 * `readout: false` stops before readout: the state the chip held.
 */
export function predictDistribution(circuit, noise, { readout = true } = {}) {
  const n = circuit.numQubits
  const ops = [...circuit.gates]
    .filter((x) => x.type !== 'MEASURE' && x.type !== 'BARRIER' && x.type !== 'I')
    .sort((a, b) => a.column - b.column || Math.min(...a.targets, ...(a.controls || [])) - Math.min(...b.targets, ...(b.controls || [])))

  const rate = (gate) => {
    const wires = [...gate.targets, ...(gate.controls || [])]
    if (!noise) return 0
    return wires.length > 1
      ? (noise.perPair?.[pairKey(wires[0], wires[1])] ?? noise.p2 ?? 0)
      : (noise.perQubit?.[wires[0]]?.p1 ?? noise.p1 ?? 0)
  }

  const out = new Array(1 << n).fill(0)
  // Walk the tree of error insertions: after gate k, either nothing (1 − p)
  // or one of the 4^w − 1 non-identity Paulis on its wires (p each, shared).
  const walk = (k, gates, weight) => {
    if (weight < 1e-14) return
    if (k === ops.length) {
      const { probs } = simulate({ numQubits: n, gates }, { ignoreMeasurement: true, lean: true })
      for (const [l, p] of Object.entries(probs)) out[parseInt(l, 2)] += weight * p
      return
    }
    const gate = { ...ops[k], column: gates.length }
    const next = [...gates, gate]
    const p = rate(ops[k])
    walk(k + 1, next, weight * (1 - p))
    if (!(p > 0)) return
    const wires = [...ops[k].targets, ...(ops[k].controls || [])]
    const m = 4 ** wires.length
    for (let pick = 1; pick < m; pick += 1) {
      const kicks = []
      let x = pick
      wires.forEach((w) => {
        const which = x % 4
        x = Math.floor(x / 4)
        if (which) kicks.push(g(`e${k}-${w}`, PAULIS[which], [w], [], next.length + kicks.length))
      })
      walk(k + 1, [...next, ...kicks], (weight * p) / (m - 1))
    }
  }
  walk(0, [], 1)

  if (!readout || !noise) return out
  return matVec(tensorConfusion(readoutRates(noise, n)), out)
}

/** Per-qubit readout rates from a simulator noise object, symmetric. */
export function readoutRates(noise, n) {
  return Array.from({ length: n }, (_, q) => {
    const r = noise?.perQubit?.[q]?.readout ?? noise?.readout ?? 0
    return { p10: r, p01: r }
  })
}

/** The n-qubit confusion matrix a noise object implies. */
export const confusionOf = (noise, n) => tensorConfusion(readoutRates(noise, n))

// ── a device ───────────────────────────────────────────────────────────────

/** The calibration date of a device, as YYYY-MM-DD. */
export const calibrationDate = (device) => device.calibration_at.slice(0, 10)

/**
 * Device-wide medians, which is how a calibration is usually summarised.
 * Takes a device in the /api/devices shape (every qubit and coupler).
 */
export function deviceSummary(device) {
  const med = (xs) => {
    const s = xs.filter((x) => x != null).sort((a, b) => a - b)
    const m = s.length >> 1
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
  }
  const qs = device.qubit_props
  return {
    t1: med(qs.map((q) => q.t1_us)),
    t2: med(qs.map((q) => q.t2_us)),
    sx: med(qs.map((q) => q.sx_error)),
    readout: med(qs.map((q) => q.readout_error)),
    twoQubit: med(device.couplers.map((c) => c.error)),
    worstReadout: Math.max(...qs.map((q) => q.readout_error ?? 0)),
  }
}

/** Everything a run on `device` needs: the chosen chain, the noise, the confusion matrix. */
export function deviceSetup(device, n, layout = device.chains?.[n] ?? bestChain(device, n)) {
  const noise = noiseFromDevice(device, n, layout)
  return { layout, noise, M: confusionOf(noise, n) }
}

/** Ideal, predicted (gate and readout noise) and the prediction with readout mitigated. */
export function predictRun(circuit, device) {
  const n = circuit.numQubits
  const { layout, noise, M } = deviceSetup(device, n)
  const ideal = idealVector(circuit)
  const predicted = predictDistribution(circuit, noise)
  const beforeReadout = predictDistribution(circuit, noise, { readout: false })
  const mitigated = mitigate(predicted, M)
  return { layout, noise, M, ideal, predicted, beforeReadout, mitigated }
}

/**
 * A seeded run on the simulator with the device's noise (the app's own
 * sampleShots, the path HardwareRun predicts with), mitigated.
 */
export function simulateRun(circuit, device, shots, rng) {
  const n = circuit.numQubits
  const { layout, noise, M } = deviceSetup(device, n)
  const { counts, shots: ran } = sampleShots(circuit, shots, { rng, noise })
  const ideal = idealVector(circuit)
  const m = mitigateCounts(counts, M)
  return {
    layout, noise, M, counts, shots: ran, ideal, ...m,
    tvdRaw: tvd(m.raw, ideal),
    tvdMitigated: tvd(m.clipped, ideal),
  }
}

// Numerics for the Quantum State Tomography project lab
// (components/projects/TomographyLab.jsx), the capstone of the Quantum
// Information Theory course.
//
// Tomography rebuilds a density matrix from measurement counts. One qubit
// needs three measurement settings (X, Y, Z); two qubits need nine (every pair
// of those). From the counts come Pauli expectation values, and the density
// matrix is their sum, ρ = (1/d) Σ_P ⟨P⟩ P (linear inversion). With finitely
// many shots that sum can have a negative eigenvalue, which no real state has,
// so `makePhysical` moves it to the closest physical state by the method of
// Smolin, Gambetta and Smith (PRL 108, 070502, 2012).
//
// Conventions, chosen to match the project's Qiskit code track exactly:
//   * labels are in Qiskit order: in "XZ" the left letter acts on q1 and the
//     right letter on q0, and in an outcome "10" the left bit is q1. So a label
//     and an outcome line up character by character;
//   * the Pauli string "AB" is the matrix kron(σ_A, σ_B), so the left factor
//     is the high bit of the index, again as in Qiskit;
//   * measuring X means H then measure; measuring Y means S† then H then
//     measure (Qiskit's sdg, h);
//   * the device is modelled as depolarizing noise of strength λ on the
//     prepared state, ρ → (1 − λ)ρ + λ I/d (Qiskit's depolarizing_error), then
//     a symmetric readout error r on every measured bit.
//
// Complex numbers are [re, im] pairs and matrices are arrays of rows.

// ── complex arithmetic ──────────────────────────────────────────────────────

const c = (re, im = 0) => [re, im]
const cadd = (a, b) => [a[0] + b[0], a[1] + b[1]]
const csub = (a, b) => [a[0] - b[0], a[1] - b[1]]
const cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]
const cconj = (a) => [a[0], -a[1]]
const cscale = (a, s) => [a[0] * s, a[1] * s]
const cabs = (a) => Math.hypot(a[0], a[1])

const zeros = (n) => Array.from({ length: n }, () => Array.from({ length: n }, () => c(0)))
const identity = (n) => zeros(n).map((row, i) => row.map((v, j) => (i === j ? c(1) : v)))

export function matMul(A, B) {
  const n = A.length
  const out = zeros(n)
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < n; k++) {
      const a = A[i][k]
      if (a[0] === 0 && a[1] === 0) continue
      for (let j = 0; j < n; j++) out[i][j] = cadd(out[i][j], cmul(a, B[k][j]))
    }
  }
  return out
}

export const dagger = (A) => A.map((row, i) => row.map((_, j) => cconj(A[j][i])))
const matAdd = (A, B) => A.map((row, i) => row.map((v, j) => cadd(v, B[i][j])))
const matSub = (A, B) => A.map((row, i) => row.map((v, j) => csub(v, B[i][j])))
const matScale = (A, s) => A.map((row) => row.map((v) => cscale(v, s)))

export function kron(A, B) {
  const n = A.length
  const m = B.length
  const out = zeros(n * m)
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      for (let k = 0; k < m; k++) {
        for (let l = 0; l < m; l++) out[i * m + k][j * m + l] = cmul(A[i][j], B[k][l])
      }
    }
  }
  return out
}

/** Real part of the trace of A·B, which is ⟨B⟩ when A is a density matrix. */
export function traceProduct(A, B) {
  let t = 0
  for (let i = 0; i < A.length; i++) {
    for (let k = 0; k < A.length; k++) t += cmul(A[i][k], B[k][i])[0]
  }
  return t
}

// ── Paulis ──────────────────────────────────────────────────────────────────

const S2 = Math.SQRT1_2
export const PAULI = {
  I: [[c(1), c(0)], [c(0), c(1)]],
  X: [[c(0), c(1)], [c(1), c(0)]],
  Y: [[c(0), c(0, -1)], [c(0, 1), c(0)]],
  Z: [[c(1), c(0)], [c(0), c(-1)]],
}

/** The matrix of a Pauli string in Qiskit order ("XZ" = kron(X, Z)). */
export function pauliMatrix(label) {
  return [...label].map((ch) => PAULI[ch]).reduce((acc, m) => kron(acc, m))
}

/** Every Pauli string on n qubits, identity first: 4 for n = 1, 16 for n = 2. */
export function pauliLabels(n) {
  let labels = ['']
  for (let q = 0; q < n; q++) labels = labels.flatMap((l) => ['I', 'X', 'Y', 'Z'].map((p) => l + p))
  return labels
}

/** The measurement settings: every string of X, Y, Z (3 for one qubit, 9 for two). */
export function settingLabels(n) {
  return pauliLabels(n).filter((l) => !l.includes('I'))
}

// The rotation applied before a Z measurement: H for X, H·S† for Y.
const H = [[c(S2), c(S2)], [c(S2), c(-S2)]]
const SDG = [[c(1), c(0)], [c(0), c(0, -1)]]
const BASIS_CHANGE = { X: H, Y: matMul(H, SDG), Z: PAULI.I }

// ── states ──────────────────────────────────────────────────────────────────

/** |ψ⟩⟨ψ| for a state vector of complex amplitudes. */
export function densityOf(psi) {
  return psi.map((a) => psi.map((b) => cmul(a, cconj(b))))
}

const ket1 = (theta, phi) => [c(Math.cos(theta / 2)), cscale(c(Math.cos(phi), Math.sin(phi)), Math.sin(theta / 2))]
const ket2 = (amps) => amps.map(([re, im]) => c(re, im))

/** The states the lab can prepare. Every target is pure, so fidelity is ⟨ψ|ρ|ψ⟩. */
export const TARGETS = [
  { id: 'zero', n: 1, name: '|0⟩', blurb: 'The ground state. Only ⟨Z⟩ is nonzero.', psi: ket1(0, 0) },
  { id: 'plus', n: 1, name: '|+⟩', blurb: 'An equal superposition with phase 0. Only ⟨X⟩ is nonzero.', psi: ket1(Math.PI / 2, 0) },
  { id: 'plusi', n: 1, name: '|+i⟩', blurb: 'Same probabilities in Z as |+⟩, a different phase. Only ⟨Y⟩ shows it.', psi: ket1(Math.PI / 2, Math.PI / 2) },
  { id: 'tilted', n: 1, name: 'Tilted', blurb: 'θ = π/3, φ = π/4, the state of code steps 1 and 2.', psi: ket1(Math.PI / 3, Math.PI / 4) },
  { id: 'phiplus', n: 2, name: 'Φ+', blurb: '(|00⟩ + |11⟩)/√2, the state of code step 3.', psi: ket2([[S2, 0], [0, 0], [0, 0], [S2, 0]]) },
  { id: 'psiminus', n: 2, name: 'Ψ−', blurb: '(|01⟩ − |10⟩)/√2. Every correlation is −1.', psi: ket2([[0, 0], [S2, 0], [-S2, 0], [0, 0]]) },
  { id: 'product', n: 2, name: '|1⟩|+⟩', blurb: 'q1 in |1⟩, q0 in |+⟩: two separate qubits, no correlation beyond the product.', psi: ket2([[0, 0], [0, 0], [S2, 0], [S2, 0]]) },
]

export const targetById = (id) => TARGETS.find((t) => t.id === id)

/** ρ → (1 − λ)ρ + λ I/d. */
export function depolarize(rho, lambda) {
  const d = rho.length
  return matAdd(matScale(rho, 1 - lambda), matScale(identity(d), lambda / d))
}

// ── measurement ─────────────────────────────────────────────────────────────

/**
 * Outcome probabilities for one setting, in outcome order 0…2^n − 1 (label
 * "10" is index 2), including the readout error r on every bit.
 */
export function settingProbabilities(rho, setting, readout = 0) {
  const U = [...setting].map((ch) => BASIS_CHANGE[ch]).reduce((acc, m) => kron(acc, m))
  const rotated = matMul(matMul(U, rho), dagger(U))
  const d = rho.length
  const n = setting.length
  let p = rotated.map((row, i) => Math.max(0, row[i][0]))
  if (readout > 0) {
    // Flip each bit independently with probability r.
    for (let bit = 0; bit < n; bit++) {
      const mask = 1 << bit
      const q = p.slice()
      for (let i = 0; i < d; i++) q[i] = (1 - readout) * p[i] + readout * p[i ^ mask]
      p = q
    }
  }
  const total = p.reduce((a, b) => a + b, 0)
  return p.map((v) => v / total)
}

/** `shots` outcomes drawn from `probs`, returned as counts per outcome. */
export function sampleCounts(probs, shots, rng = Math.random) {
  const counts = probs.map(() => 0)
  const cdf = []
  probs.reduce((acc, v, i) => (cdf[i] = acc + v), 0)
  for (let s = 0; s < shots; s++) {
    const u = rng()
    let i = 0
    while (i < cdf.length - 1 && u >= cdf[i]) i++
    counts[i]++
  }
  return counts
}

/** Counts for every setting of an n-qubit state: { XZ: [c00, c01, c10, c11], … }. */
export function measureAll(rho, { shots, readout = 0, rng = Math.random }) {
  const n = Math.log2(rho.length)
  const out = {}
  for (const s of settingLabels(n)) out[s] = sampleCounts(settingProbabilities(rho, s, readout), shots, rng)
  return out
}

export const outcomeLabel = (i, n) => i.toString(2).padStart(n, '0')

/**
 * ⟨P⟩ from the counts, averaged over every setting that measures it. A Pauli
 * with an I in some place is measured by all three settings there, so ⟨XI⟩
 * comes from XX, XY and XZ together. With `mitigateReadout`, each value is
 * divided by (1 − 2r)^w, the factor a symmetric readout error r shrinks a
 * weight-w Pauli by.
 */
export function pauliExpectations(counts, n, { mitigateReadout = 0 } = {}) {
  const E = { [ 'I'.repeat(n) ]: 1 }
  for (const label of pauliLabels(n)) {
    if (!label.includes('X') && !label.includes('Y') && !label.includes('Z')) continue
    let sum = 0
    let used = 0
    for (const [setting, cs] of Object.entries(counts)) {
      if (![...label].every((ch, i) => ch === 'I' || ch === setting[i])) continue
      const total = cs.reduce((a, b) => a + b, 0)
      let e = 0
      cs.forEach((k, idx) => {
        const bits = outcomeLabel(idx, n)
        const parity = [...label].reduce((acc, ch, i) => acc ^ (ch === 'I' ? 0 : Number(bits[i])), 0)
        e += parity ? -k : k
      })
      sum += e / total
      used++
    }
    let value = used ? sum / used : 0
    if (mitigateReadout > 0) {
      const w = [...label].filter((ch) => ch !== 'I').length
      value /= (1 - 2 * mitigateReadout) ** w
    }
    E[label] = value
  }
  return E
}

/** The exact ⟨P⟩ of a density matrix, for every Pauli string. */
export function exactExpectations(rho) {
  const n = Math.log2(rho.length)
  return Object.fromEntries(pauliLabels(n).map((l) => [l, traceProduct(rho, pauliMatrix(l))]))
}

/** Linear inversion: ρ = (1/d) Σ_P ⟨P⟩ P. Trace 1 and Hermitian, not always positive. */
export function linearInversion(E, n) {
  const d = 2 ** n
  let rho = zeros(d)
  for (const label of pauliLabels(n)) rho = matAdd(rho, matScale(pauliMatrix(label), (E[label] ?? 0) / d))
  return rho
}

// ── Hermitian eigen-decomposition ───────────────────────────────────────────

/**
 * Eigenvalues (descending) and eigenvectors (columns of `vectors`) of a
 * Hermitian matrix, by complex Jacobi rotations. Each rotation first turns
 * the off-diagonal entry real with a phase, then zeroes it with a real
 * rotation, exactly as the real symmetric case in eigen.js.
 */
export function hermitianEigen(input, sweeps = 60) {
  const n = input.length
  let A = input.map((row) => row.map((v) => [v[0], v[1]]))
  let V = identity(n)
  for (let s = 0; s < sweeps; s++) {
    let off = 0
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += cabs(A[p][q]) ** 2
    if (off < 1e-26) break
    for (let p = 0; p < n; p++) {
      for (let q = p + 1; q < n; q++) {
        const y = cabs(A[p][q])
        if (y < 1e-15) continue
        const ph = cscale(A[p][q], 1 / y) // e^{iφ}
        const theta = 0.5 * Math.atan2(2 * y, A[q][q][0] - A[p][p][0])
        const co = Math.cos(theta)
        const si = Math.sin(theta)
        // J = diag(1, e^{-iφ}) · [[c, s], [−s, c]] on the (p, q) plane.
        const jpp = c(co)
        const jpq = c(si)
        const jqp = cmul(cconj(ph), c(-si))
        const jqq = cmul(cconj(ph), c(co))
        const B = A.map((row) => row.slice())
        for (let k = 0; k < n; k++) {
          B[k][p] = cadd(cmul(A[k][p], jpp), cmul(A[k][q], jqp))
          B[k][q] = cadd(cmul(A[k][p], jpq), cmul(A[k][q], jqq))
        }
        const C = B.map((row) => row.slice())
        for (let k = 0; k < n; k++) {
          C[p][k] = cadd(cmul(cconj(jpp), B[p][k]), cmul(cconj(jqp), B[q][k]))
          C[q][k] = cadd(cmul(cconj(jpq), B[p][k]), cmul(cconj(jqq), B[q][k]))
        }
        A = C
        const W = V.map((row) => row.slice())
        for (let k = 0; k < n; k++) {
          W[k][p] = cadd(cmul(V[k][p], jpp), cmul(V[k][q], jqp))
          W[k][q] = cadd(cmul(V[k][p], jpq), cmul(V[k][q], jqq))
        }
        V = W
      }
    }
  }
  const order = A.map((row, i) => i).sort((i, j) => A[j][j][0] - A[i][i][0])
  return {
    values: order.map((i) => A[i][i][0]),
    vectors: V.map((row) => order.map((i) => row[i])),
  }
}

export const eigenvalues = (rho) => hermitianEigen(rho).values

/**
 * The closest physical density matrix to a trace-1 Hermitian estimate
 * (Smolin, Gambetta and Smith 2012): keep the eigenvectors, and zero the
 * negative eigenvalues while spreading their weight evenly over the rest so
 * the trace stays 1. This is the maximum-likelihood state under Gaussian
 * noise on the expectations, and it costs one eigen-decomposition.
 */
export function makePhysical(rho) {
  const { values, vectors } = hermitianEigen(rho)
  const d = values.length
  const lam = values.slice()
  let i = d - 1
  let a = 0
  while (i >= 0 && lam[i] + a / (i + 1) < 0) {
    a += lam[i]
    lam[i] = 0
    i--
  }
  for (let j = 0; j <= i; j++) lam[j] += a / (i + 1)
  let out = zeros(d)
  for (let k = 0; k < d; k++) {
    if (lam[k] === 0) continue
    const v = vectors.map((row) => row[k])
    out = matAdd(out, matScale(densityOf(v), lam[k]))
  }
  return out
}

/**
 * The maximum-likelihood state for the counts themselves (Hradil 1997): the
 * ρ that makes the observed counts most probable. Start from I/d and repeat
 * ρ → RρR / Tr(RρR) with R = Σ_k (n_k / p_k) E_k, where E_k is the
 * measurement operator of outcome k of a setting and p_k = Tr(ρ E_k). With a
 * readout error r the E_k are the noisy ones, so the readout is undone inside
 * the fit instead of by dividing expectations. The result is always a state.
 *
 * Unlike `makePhysical`, which assumes every ⟨P⟩ has the same Gaussian
 * spread, this knows that an outcome seen with frequency 0 or 1 has almost no
 * spread, which is why it gets much closer to a pure target.
 */
export function maximumLikelihood(counts, n, { readout = 0, iterations = 300, tol = 1e-11 } = {}) {
  const d = 2 ** n
  const D2 = d * d
  // Flat complex matrices: re[i*d + j], im[i*d + j].
  const ops = []
  for (const [setting, cs] of Object.entries(counts)) {
    const U = [...setting].map((ch) => BASIS_CHANGE[ch]).reduce((acc, m) => kron(acc, m))
    // Outcome b before readout is the projector onto U†|b⟩, whose entries
    // are (U†)_ib = conj(U_bi): row b of U, conjugated.
    const proj = Array.from({ length: d }, (_, b) => U[b].map(cconj))
    for (let k = 0; k < d; k++) {
      if (!cs[k]) continue
      const re = new Float64Array(D2)
      const im = new Float64Array(D2)
      for (let b = 0; b < d; b++) {
        // P(read k | true b) for independent bit flips of probability r.
        let w = 1
        for (let bit = 0; bit < n; bit++) w *= ((k ^ b) >> bit) & 1 ? readout : 1 - readout
        if (w === 0) continue
        const v = proj[b]
        for (let i = 0; i < d; i++) {
          for (let j = 0; j < d; j++) {
            const z = cmul(v[i], cconj(v[j]))
            re[i * d + j] += w * z[0]
            im[i * d + j] += w * z[1]
          }
        }
      }
      ops.push({ count: cs[k], re, im })
    }
  }
  let rRe = new Float64Array(D2)
  let rIm = new Float64Array(D2)
  for (let i = 0; i < d; i++) rRe[i * d + i] = 1 / d
  const mul = (aR, aI, bR, bI) => {
    const oR = new Float64Array(D2)
    const oI = new Float64Array(D2)
    for (let i = 0; i < d; i++) {
      for (let k = 0; k < d; k++) {
        const xr = aR[i * d + k]
        const xi = aI[i * d + k]
        for (let j = 0; j < d; j++) {
          oR[i * d + j] += xr * bR[k * d + j] - xi * bI[k * d + j]
          oI[i * d + j] += xr * bI[k * d + j] + xi * bR[k * d + j]
        }
      }
    }
    return [oR, oI]
  }
  for (let it = 0; it < iterations; it++) {
    const RR = new Float64Array(D2)
    const RI = new Float64Array(D2)
    for (const op of ops) {
      // p = Tr(ρE) = Σ_ij ρ_ij E_ji, real for Hermitian ρ and E.
      let p = 0
      for (let i = 0; i < d; i++) for (let j = 0; j < d; j++) p += rRe[i * d + j] * op.re[j * d + i] - rIm[i * d + j] * op.im[j * d + i]
      const f = op.count / Math.max(p, 1e-15)
      for (let x = 0; x < D2; x++) { RR[x] += f * op.re[x]; RI[x] += f * op.im[x] }
    }
    const [tR, tI] = mul(RR, RI, rRe, rIm)
    let [nR, nI] = mul(tR, tI, RR, RI)
    let tr = 0
    for (let i = 0; i < d; i++) tr += nR[i * d + i]
    let change = 0
    for (let x = 0; x < D2; x++) {
      nR[x] /= tr
      nI[x] /= tr
      change = Math.max(change, Math.abs(nR[x] - rRe[x]), Math.abs(nI[x] - rIm[x]))
    }
    rRe = nR
    rIm = nI
    if (change < tol) break
  }
  return Array.from({ length: d }, (_, i) => Array.from({ length: d }, (_, j) => c(rRe[i * d + j], rIm[i * d + j])))
}

/**
 * One standard error on each ⟨P⟩. A shot is ±1, so a setting with mean e over
 * N shots gives variance (1 − e²)/N; a Pauli averaged over k settings has
 * standard error √(Σ var)/k. Readout mitigation divides it by (1 − 2r)^w too,
 * which is the price of mitigation: a larger error bar.
 */
export function pauliStandardErrors(counts, n, { mitigateReadout = 0 } = {}) {
  const out = {}
  for (const label of pauliLabels(n)) {
    if (!/[XYZ]/.test(label)) { out[label] = 0; continue }
    let varSum = 0
    let used = 0
    for (const [setting, cs] of Object.entries(counts)) {
      if (![...label].every((ch, i) => ch === 'I' || ch === setting[i])) continue
      const total = cs.reduce((a, b) => a + b, 0)
      let e = 0
      cs.forEach((k, idx) => {
        const bits = outcomeLabel(idx, n)
        const parity = [...label].reduce((acc, ch, i) => acc ^ (ch === 'I' ? 0 : Number(bits[i])), 0)
        e += parity ? -k : k
      })
      e /= total
      varSum += (1 - e * e) / total
      used++
    }
    let s = used ? Math.sqrt(varSum) / used : 0
    if (mitigateReadout > 0) s /= (1 - 2 * mitigateReadout) ** [...label].filter((ch) => ch !== 'I').length
    out[label] = s
  }
  return out
}

/** A one-qubit target the reader builds: cos(θ/2)|0⟩ + e^{iφ} sin(θ/2)|1⟩. */
export function customTarget(theta, phi) {
  return {
    id: 'custom',
    n: 1,
    name: 'Custom',
    blurb: 'Your own qubit: set θ and φ below.',
    psi: ket1(theta, phi),
  }
}

// ── scores ──────────────────────────────────────────────────────────────────

/** ⟨ψ|ρ|ψ⟩. For an unphysical ρ this can exceed 1, which is a warning, not a result. */
export function fidelityToPure(rho, psi) {
  let f = 0
  for (let i = 0; i < psi.length; i++) {
    for (let j = 0; j < psi.length; j++) f += cmul(cmul(cconj(psi[i]), rho[i][j]), psi[j])[0]
  }
  return f
}

/** Tr ρ², 1 for a pure state and 1/d at the centre. */
export const purity = (rho) => traceProduct(rho, rho)

/** ½ Σ |eigenvalues of ρ − σ|. */
export function traceDistance(rho, sigma) {
  return 0.5 * eigenvalues(matSub(rho, sigma)).reduce((a, v) => a + Math.abs(v), 0)
}

/**
 * The fidelity the device model predicts, from the target's own Paulis:
 * F = (1/d)[1 + (1 − λ) Σ_{P≠I} (1 − 2r)^{w(P)} ⟨P⟩_ψ²], with the readout
 * factor removed when the readout is mitigated. This ignores shot noise,
 * which only adds a spread around it.
 */
export function predictedFidelity(psi, { lambda = 0, readout = 0, mitigate = false } = {}) {
  const n = Math.log2(psi.length)
  const d = psi.length
  const E = exactExpectations(densityOf(psi))
  let sum = 1
  for (const label of pauliLabels(n)) {
    if (!/[XYZ]/.test(label)) continue
    const w = [...label].filter((ch) => ch !== 'I').length
    const shrink = mitigate ? 1 : (1 - 2 * readout) ** w
    sum += (1 - lambda) * shrink * E[label] ** 2
  }
  return sum / d
}

/**
 * One full tomography run: measure, estimate, invert, and optionally fix.
 * `estimator` is 'closest' (linear inversion then the closest physical state)
 * or 'ml' (maximum likelihood on the counts); `physical: false` keeps the raw
 * linear inversion.
 */
export function reconstruct(target, { shots, lambda = 0, readout = 0, mitigate = false, physical = true, estimator = 'closest', rng = Math.random }) {
  const rhoTrue = depolarize(densityOf(target.psi), lambda)
  const counts = measureAll(rhoTrue, { shots, readout, rng })
  const E = pauliExpectations(counts, target.n, { mitigateReadout: mitigate ? readout : 0 })
  const raw = linearInversion(E, target.n)
  let rho = raw
  if (estimator === 'ml') rho = maximumLikelihood(counts, target.n, { readout: mitigate ? readout : 0 })
  else if (physical) rho = makePhysical(raw)
  return { rhoTrue, counts, E, raw, rho }
}

/** A small seeded generator (mulberry32), so a sweep draws the same chart each time. */
export function seededRng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const SWEEP_SHOTS = [16, 32, 64, 128, 256, 512, 1024, 2048, 4096]

/**
 * Mean error against shots per setting, over `repeats` runs each, on the
 * noiseless device: the infidelity 1 − F to the target, and the trace
 * distance to it. Shot noise on each ⟨P⟩ falls as 1/√N, and so does the trace
 * distance. The infidelity of a pure target can fall faster, as 1/N, but
 * whether it does depends on the estimator and the state: on Φ+ the closest
 * state stays near 1/√N and maximum likelihood reaches 1/N; on Tilted, whose
 * Bloch vector lies between the measurement axes, both stay near 1/√N.
 */
export function shotSweep(target, { repeats = 24, seed = 7, physical = true, estimator = 'closest', lambda = 0 } = {}) {
  const rng = seededRng(seed)
  return SWEEP_SHOTS.map((shots) => {
    let infidelity = 0
    let distance = 0
    for (let r = 0; r < repeats; r++) {
      const { rho, rhoTrue } = reconstruct(target, { shots, physical, estimator, lambda, rng })
      infidelity += 1 - fidelityToPure(rho, target.psi)
      distance += traceDistance(rho, rhoTrue)
    }
    return { shots, infidelity: infidelity / repeats, distance: distance / repeats }
  })
}

/**
 * The slope of log(error) against log(shots), by least squares over the
 * sweep's points: about −1/2 for shot-noise scaling, about −1 for 1/N.
 */
export function logSlope(points, key) {
  const xs = points.map((p) => Math.log(p.shots))
  const ys = points.map((p) => Math.log(Math.max(p[key], 1e-12)))
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length
  const my = ys.reduce((a, b) => a + b, 0) / ys.length
  let num = 0
  let den = 0
  xs.forEach((x, i) => { num += (x - mx) * (ys[i] - my); den += (x - mx) ** 2 })
  return num / den
}

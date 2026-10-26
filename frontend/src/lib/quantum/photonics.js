/**
 * Linear optics for the photonic computing chapter and its lab.
 *
 * Conventions, used everywhere in the chapter:
 *  - A complex number is a pair [re, im]. A matrix is an array of rows.
 *  - U is an m by m mode unitary. A photon entering input mode k leaves in
 *    output mode j with amplitude U[j][k] (column = input, row = output).
 *  - The beam splitter of angle θ is B(θ) = [[cos θ, −sin θ], [sin θ, cos θ]],
 *    so its reflectivity is R = sin²θ and its transmissivity T = cos²θ.
 *    On a dual-rail qubit (photon in mode 0 is |0⟩, in mode 1 is |1⟩) this is
 *    exactly R_y(2θ). The phase shifter P(φ) = diag(1, e^{iφ}) is R_z(φ) up
 *    to a global phase.
 *  - An occupation pattern lists the photon number in each mode, e.g. [1, 1, 0].
 *    The transition amplitude from pattern s to pattern t is
 *    Perm(U_{T,S}) / √(Π s_i! Π t_j!), where U_{T,S} repeats output row j
 *    t_j times and input column i s_i times.
 *
 * Every number the chapter quotes is computed here and pinned in
 * photonics.test.js or the chapter test.
 */

// ── complex arithmetic ──────────────────────────────────────────────────────

export const cx = (re, im = 0) => [re, im]
export const cadd = (a, b) => [a[0] + b[0], a[1] + b[1]]
export const csub = (a, b) => [a[0] - b[0], a[1] - b[1]]
export const cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]
export const cconj = (a) => [a[0], -a[1]]
export const cscale = (a, s) => [a[0] * s, a[1] * s]
export const abs2 = (a) => a[0] * a[0] + a[1] * a[1]
export const cexp = (phi) => [Math.cos(phi), Math.sin(phi)]
const cdiv = (a, b) => {
  const d = abs2(b)
  return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]
}

/** Lift a real matrix to complex pairs. */
export const complexify = (A) => A.map((row) => row.map((v) => (Array.isArray(v) ? v : [v, 0])))

export function identity(m) {
  return Array.from({ length: m }, (_, i) => Array.from({ length: m }, (_, j) => (i === j ? [1, 0] : [0, 0])))
}

export function matMul(A, B) {
  const n = A.length
  const k = B.length
  const m = B[0].length
  const out = Array.from({ length: n }, () => Array.from({ length: m }, () => [0, 0]))
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < m; j += 1) {
      let s = [0, 0]
      for (let l = 0; l < k; l += 1) s = cadd(s, cmul(A[i][l], B[l][j]))
      out[i][j] = s
    }
  }
  return out
}

export const dagger = (A) => A[0].map((_, j) => A.map((row) => cconj(row[j])))

/** Largest entry of |U†U − I|: zero for a unitary. */
export function unitarityError(U) {
  const P = matMul(dagger(U), U)
  let worst = 0
  for (let i = 0; i < P.length; i += 1) {
    for (let j = 0; j < P.length; j += 1) {
      const d = csub(P[i][j], i === j ? [1, 0] : [0, 0])
      worst = Math.max(worst, Math.sqrt(abs2(d)))
    }
  }
  return worst
}

/** Largest entry of |A − B|. */
export function maxDiff(A, B) {
  let worst = 0
  for (let i = 0; i < A.length; i += 1) {
    for (let j = 0; j < A[0].length; j += 1) worst = Math.max(worst, Math.sqrt(abs2(csub(A[i][j], B[i][j]))))
  }
  return worst
}

// ── optical elements ────────────────────────────────────────────────────────

/** B(θ) = [[cos θ, −sin θ], [sin θ, cos θ]]. */
export const beamSplitter = (theta) => complexify([
  [Math.cos(theta), -Math.sin(theta)],
  [Math.sin(theta), Math.cos(theta)],
])

/** P(φ) = diag(1, e^{iφ}): a phase φ on the second mode. */
export const phaseShifter = (phi) => [[[1, 0], [0, 0]], [[0, 0], cexp(phi)]]

/** Reflectivity R = sin²θ and the angle that gives a reflectivity R. */
export const reflectivity = (theta) => Math.sin(theta) ** 2
export const angleFor = (R) => Math.asin(Math.sqrt(Math.min(1, Math.max(0, R))))

/** A 2 by 2 block acting on modes i and j of an m-mode identity. */
export function embed(m, u2, i, j) {
  const U = identity(m)
  U[i][i] = u2[0][0]
  U[i][j] = u2[0][1]
  U[j][i] = u2[1][0]
  U[j][j] = u2[1][1]
  return U
}

/** Product of elements applied in order (first element acts first). */
export const chain = (...elements) => elements.reduce((acc, el) => matMul(el, acc))

// ── permanents and determinants ─────────────────────────────────────────────

/**
 * The permanent by Ryser's formula (1963):
 * Perm(A) = (−1)^n Σ_{S ⊆ columns} (−1)^{|S|} Π_i Σ_{j ∈ S} a_ij.
 * About n 2ⁿ operations with Gray code ordering; this plain loop is n² 2ⁿ,
 * which is fine for n ≤ 8.
 */
export function permanent(A) {
  const n = A.length
  if (n === 0) return [1, 0]
  const M = complexify(A)
  let total = [0, 0]
  for (let mask = 1; mask < 1 << n; mask += 1) {
    let prod = [1, 0]
    let bits = 0
    for (let j = 0; j < n; j += 1) if (mask & (1 << j)) bits += 1
    for (let i = 0; i < n; i += 1) {
      let s = [0, 0]
      for (let j = 0; j < n; j += 1) if (mask & (1 << j)) s = cadd(s, M[i][j])
      prod = cmul(prod, s)
    }
    total = (n - bits) % 2 === 0 ? cadd(total, prod) : csub(total, prod)
  }
  return total
}

/** The permanent from its definition, a sum over all n! permutations (for checking). */
export function permanentBySum(A) {
  const M = complexify(A)
  const n = M.length
  let total = [0, 0]
  const used = new Array(n).fill(false)
  const go = (row, prod) => {
    if (row === n) { total = cadd(total, prod); return }
    for (let j = 0; j < n; j += 1) {
      if (used[j]) continue
      used[j] = true
      go(row + 1, cmul(prod, M[row][j]))
      used[j] = false
    }
  }
  go(0, [1, 0])
  return total
}

/** The determinant by Gaussian elimination with partial pivoting. */
export function determinant(A) {
  const M = complexify(A).map((r) => r.map((v) => [...v]))
  const n = M.length
  let det = [1, 0]
  for (let c = 0; c < n; c += 1) {
    let p = c
    for (let r = c + 1; r < n; r += 1) if (abs2(M[r][c]) > abs2(M[p][c])) p = r
    if (abs2(M[p][c]) < 1e-300) return [0, 0]
    if (p !== c) { [M[p], M[c]] = [M[c], M[p]]; det = cscale(det, -1) }
    det = cmul(det, M[c][c])
    for (let r = c + 1; r < n; r += 1) {
      const f = cdiv(M[r][c], M[c][c])
      for (let k = c; k < n; k += 1) M[r][k] = csub(M[r][k], cmul(f, M[c][k]))
    }
  }
  return det
}

/** Operation counts quoted in the chapter: Ryser about n 2ⁿ, elimination about n³. */
export const ryserCost = (n) => n * 2 ** n
export const determinantCost = (n) => n ** 3

// ── Fock-state transitions ──────────────────────────────────────────────────

const factorial = (k) => { let f = 1; for (let i = 2; i <= k; i += 1) f *= i; return f }
export const binomial = (a, b) => {
  if (b < 0 || b > a) return 0
  let r = 1
  for (let i = 1; i <= b; i += 1) r = (r * (a - b + i)) / i
  return Math.round(r)
}

/** [1, 0, 2] → [0, 2, 2]: the mode of each photon, with repeats. */
export const modesOf = (occ) => occ.flatMap((k, i) => Array(k).fill(i))
export const photons = (occ) => occ.reduce((a, b) => a + b, 0)
const occFactorials = (occ) => occ.reduce((a, k) => a * factorial(k), 1)

/** U_{T,S}: rows are output modes repeated t_j times, columns input modes repeated s_i times. */
export function submatrix(U, inOcc, outOcc) {
  const cols = modesOf(inOcc)
  const rows = modesOf(outOcc)
  return rows.map((r) => cols.map((c) => U[r][c]))
}

/** ⟨t| U |s⟩ = Perm(U_{T,S}) / √(Π s_i! Π t_j!). */
export function transitionAmplitude(U, inOcc, outOcc) {
  if (photons(inOcc) !== photons(outOcc)) return [0, 0]
  const p = permanent(submatrix(U, inOcc, outOcc))
  return cscale(p, 1 / Math.sqrt(occFactorials(inOcc) * occFactorials(outOcc)))
}

/** |Perm(U_{T,S})|² / (Π s_i! Π t_j!) for identical photons. */
export const transitionProbability = (U, inOcc, outOcc) => abs2(transitionAmplitude(U, inOcc, outOcc))

/**
 * The same transition for distinguishable photons: each one routes on its
 * own, so the probability is Perm(|U_{T,S}|²) / Π t_j!.
 */
export function distinguishableProbability(U, inOcc, outOcc) {
  if (photons(inOcc) !== photons(outOcc)) return 0
  const M = submatrix(U, inOcc, outOcc).map((r) => r.map((v) => abs2(v)))
  return permanent(M)[0] / occFactorials(outOcc)
}

/** Identical fermions: |det(U_{T,S})|², zero unless every mode holds at most one. */
export function fermionProbability(U, inOcc, outOcc) {
  if (inOcc.some((k) => k > 1) || outOcc.some((k) => k > 1)) return 0
  if (photons(inOcc) !== photons(outOcc)) return 0
  return abs2(determinant(submatrix(U, inOcc, outOcc)))
}

/** Every occupation pattern of n photons in m modes, in lexicographic order (most in mode 0 first). */
export function outputPatterns(n, m) {
  const out = []
  const go = (mode, left, acc) => {
    if (mode === m - 1) { out.push([...acc, left]); return }
    for (let k = left; k >= 0; k -= 1) go(mode + 1, left - k, [...acc, k])
  }
  if (m === 1) return [[n]]
  go(0, n, [])
  return out
}

/** The number of patterns, C(m + n − 1, n), and the collision-free ones, C(m, n). */
export const patternCount = (n, m) => binomial(m + n - 1, n)
export const collisionFreeCount = (n, m) => binomial(m, n)

/** One photon in each of the first n of m modes. */
export const standardInput = (n, m) => Array.from({ length: m }, (_, i) => (i < n ? 1 : 0))

// ── Hong-Ou-Mandel ──────────────────────────────────────────────────────────

/**
 * Two photons, one in each input of a splitter with reflectivity R, whose
 * internal states overlap with x = |⟨ψ1|ψ2⟩|² (1 identical, 0 fully
 * distinguishable). The probability of each output pattern is the mixture
 * x P_identical + (1 − x) P_distinguishable.
 */
export function hom(R, x) {
  const U = beamSplitter(angleFor(R))
  const input = [1, 1]
  const mix = (t) => x * transitionProbability(U, input, t) + (1 - x) * distinguishableProbability(U, input, t)
  return {
    perm: permanent(submatrix(U, input, [1, 1]))[0],
    coincidence: mix([1, 1]),
    bothTop: mix([2, 0]),
    bothBottom: mix([0, 2]),
    distinguishable: distinguishableProbability(U, input, [1, 1]),
    fermions: fermionProbability(U, input, [1, 1]),
  }
}

/** Closed form of the coincidence probability: T² + R² − 2TRx. */
export const homCoincidence = (R, x) => (1 - R) ** 2 + R ** 2 - 2 * (1 - R) * R * x

/** Overlap of two Gaussian wavepackets offset by a delay δ, with τc defined so x = e^{−(δ/τc)²}. */
export const overlapForDelay = (delay, tauC = 1) => Math.exp(-((delay / tauC) ** 2))

/** Dip visibility (P_far − P_min) / P_far = 2TRx / (T² + R²). */
export const homVisibility = (R, x = 1) => (2 * (1 - R) * R * x) / ((1 - R) ** 2 + R ** 2)

// ── random interferometers ──────────────────────────────────────────────────

/** Mulberry32: the same seeded generator the other labs use. */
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

/**
 * A Haar-random m by m unitary: a matrix of independent complex Gaussians,
 * orthonormalised column by column (Gram-Schmidt). Gram-Schmidt leaves R with
 * a positive real diagonal, which is the phase fix that makes the result
 * Haar distributed (Mezzadri 2007).
 */
export function haarUnitary(m, seed = 1) {
  const rng = seededRng(seed)
  const gauss = () => {
    const u = Math.max(rng(), 1e-12)
    const v = rng()
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
  }
  const cols = Array.from({ length: m }, () => Array.from({ length: m }, () => [gauss(), gauss()]))
  const q = []
  for (const col of cols) {
    let v = col.map((z) => [...z])
    for (const e of q) {
      let dot = [0, 0]
      for (let i = 0; i < m; i += 1) dot = cadd(dot, cmul(cconj(e[i]), v[i]))
      v = v.map((z, i) => csub(z, cmul(dot, e[i])))
    }
    const norm = Math.sqrt(v.reduce((s, z) => s + abs2(z), 0))
    q.push(v.map((z) => cscale(z, 1 / norm)))
  }
  return Array.from({ length: m }, (_, i) => Array.from({ length: m }, (_, j) => q[j][i]))
}

/** The m-mode discrete Fourier interferometer, F[j][k] = ω^{jk}/√m. */
export function fourierUnitary(m) {
  return Array.from({ length: m }, (_, j) => Array.from({ length: m }, (_, k) => cscale(cexp((2 * Math.PI * j * k) / m), 1 / Math.sqrt(m))))
}

// ── decomposition into beam splitters (Reck et al. 1994) ────────────────────

/**
 * Null the entries below the diagonal of U one at a time, each with a 2 by 2
 * unitary on two neighbouring modes. m(m − 1)/2 such cells leave a diagonal
 * of phases D, and U = G₁† G₂† … G_k† D. Each cell is one beam splitter with
 * phase shifters, which is the Reck, Zeilinger, Bernstein and Bertani result.
 * Returns the cells (with the modes and the splitter's reflectivity) and the
 * reconstruction error.
 */
export function decompose(U) {
  const m = U.length
  let W = U.map((r) => r.map((z) => [...z]))
  const cells = []
  for (let j = 0; j < m - 1; j += 1) {
    for (let i = m - 1; i > j; i -= 1) {
      const a = W[i - 1][j]
      const b = W[i][j]
      const r = Math.sqrt(abs2(a) + abs2(b))
      if (r < 1e-300) continue
      const G2 = [
        [cscale(cconj(a), 1 / r), cscale(cconj(b), 1 / r)],
        [cscale(b, -1 / r), cscale(a, 1 / r)],
      ]
      W = matMul(embed(m, G2, i - 1, i), W)
      cells.push({ modes: [i - 1, i], G2, reflectivity: abs2(b) / (r * r) })
    }
  }
  const D = W
  let rebuilt = D
  for (let k = cells.length - 1; k >= 0; k -= 1) {
    const { modes, G2 } = cells[k]
    rebuilt = matMul(embed(m, dagger(G2), modes[0], modes[1]), rebuilt)
  }
  let offDiagonal = 0
  for (let i = 0; i < m; i += 1) for (let j = 0; j < m; j += 1) if (i !== j) offDiagonal = Math.max(offDiagonal, Math.sqrt(abs2(D[i][j])))
  return { cells, D, error: maxDiff(rebuilt, U), offDiagonal }
}

/** Splitter counts and depths of the two standard meshes. */
export const meshSplitters = (m) => (m * (m - 1)) / 2
export const reckDepth = (m) => 2 * m - 3
export const clementsDepth = (m) => m

// ── boson sampling ──────────────────────────────────────────────────────────

/**
 * Every output pattern for n photons in the first n inputs of U, with the
 * probability for identical photons (p) and distinguishable ones (pDist).
 */
export function bosonDistribution(U, n) {
  const m = U.length
  const input = standardInput(n, m)
  return outputPatterns(n, m).map((pattern) => ({
    pattern,
    p: transitionProbability(U, input, pattern),
    pDist: distinguishableProbability(U, input, pattern),
    collisionFree: pattern.every((k) => k <= 1),
  }))
}

/** Seeded samples from a distribution: counts per pattern, in the same order. */
export function samplePatterns(dist, shots, seed = 1, key = 'p') {
  const rng = seededRng(seed)
  const cdf = []
  let acc = 0
  for (const d of dist) { acc += d[key]; cdf.push(acc) }
  const counts = new Array(dist.length).fill(0)
  for (let s = 0; s < shots; s += 1) {
    const u = rng() * acc
    let k = cdf.findIndex((c) => u < c)
    if (k < 0) k = dist.length - 1
    counts[k] += 1
  }
  return counts
}

/** Total variation distance ½ Σ |p − q|. */
export const totalVariation = (p, q) => 0.5 * p.reduce((s, v, i) => s + Math.abs(v - q[i]), 0)

/** Probability that no two photons share an output mode. */
export const collisionFreeProbability = (dist, key = 'p') => dist.filter((d) => d.collisionFree).reduce((s, d) => s + d[key], 0)

// ── dual-rail qubits ────────────────────────────────────────────────────────

/** Apply a 2 by 2 mode unitary to a dual-rail qubit [α, β]: one photon, so it acts directly. */
export const applyGate = (U2, psi) => [
  cadd(cmul(U2[0][0], psi[0]), cmul(U2[0][1], psi[1])),
  cadd(cmul(U2[1][0], psi[0]), cmul(U2[1][1], psi[1])),
]

/** Bloch vector (x, y, z) of a qubit α|0⟩ + β|1⟩. */
export function blochVector(psi) {
  const [a, b] = psi
  const ab = cmul(cconj(a), b)
  return { x: 2 * ab[0], y: 2 * ab[1], z: abs2(a) - abs2(b) }
}

/** Splitter θ1, then phase φ on mode 1, then splitter θ2. With θ1 = θ2 = π/4 this is a Mach-Zehnder. */
export const dualRailGate = (theta1, phi, theta2) => chain(beamSplitter(theta1), phaseShifter(phi), beamSplitter(theta2))
export const machZehnder = (phi) => dualRailGate(Math.PI / 4, phi, Math.PI / 4)

/** Standard rotations, for comparing the optical gates with qubit gates. */
export const ry = (a) => complexify([[Math.cos(a / 2), -Math.sin(a / 2)], [Math.sin(a / 2), Math.cos(a / 2)]])
export const rz = (a) => [[cexp(-a / 2), [0, 0]], [[0, 0], cexp(a / 2)]]
export const rx = (a) => [[[Math.cos(a / 2), 0], [0, -Math.sin(a / 2)]], [[0, -Math.sin(a / 2)], [Math.cos(a / 2), 0]]]

/** Largest entry of |A − e^{iγ}B| for the best global phase γ: zero when equal up to phase. */
export function diffUpToPhase(A, B) {
  let best = [0, 0]
  for (let i = 0; i < A.length; i += 1) for (let j = 0; j < A.length; j += 1) best = cadd(best, cmul(cconj(B[i][j]), A[i][j]))
  const n = Math.sqrt(abs2(best)) || 1
  const ph = cscale(best, 1 / n)
  return maxDiff(A, B.map((r) => r.map((z) => cmul(ph, z))))
}

// ── two-qubit gates by measurement ──────────────────────────────────────────

/** KLM (2001): the nonlinear sign gate succeeds with probability 1/4, so a CZ from two of them with 1/16. */
export const KLM_NS_SUCCESS = 1 / 4
export const KLM_CZ_SUCCESS = KLM_NS_SUCCESS ** 2
/** Teleportation with n ancilla stages succeeds with n/(n + 1); a CZ needs two. */
export const teleportSuccess = (n) => n / (n + 1)
export const boostedCzSuccess = (n) => teleportSuccess(n) ** 2

/**
 * The post-selected CZ of Ralph, Langford, Bell, White and Pryde (2002) and
 * Hofmann and Takeuchi (2002). Modes: 0 = c0, 1 = c1, 2 = t0, 3 = t1 (the
 * dual rails of control and target) and 4, 5 two vacuum modes. c1 and t1
 * meet on a splitter that keeps each photon in its own rail with amplitude
 * 1/√3; c0 and t0 each meet a vacuum mode on the same kind of splitter, so
 * each passes with amplitude 1/√3 too.
 * Keeping only the runs with one photon in the control rails and one in the
 * target rails gives (1/3) CZ for every input. The papers call the central
 * splitter's reflectivity 1/3 because there the reflected port is the one
 * that stays in the qubit's rail; here B(θ) keeps a photon in its own mode
 * with amplitude cos θ = 1/√3, which is the same device labelled the other way.
 */
export function postselectedCz() {
  const third = 1 / 3
  const centre = beamSplitter(angleFor(1 - third)) // cos θ = 1/√3 transmitted straight on
  const atten = beamSplitter(angleFor(1 - third))
  const U = chain(embed(6, centre, 1, 3), embed(6, atten, 0, 4), embed(6, atten, 2, 5))
  const basis = [[0, 0], [0, 1], [1, 0], [1, 1]]
  const occ = ([c, t]) => {
    const o = [0, 0, 0, 0, 0, 0]
    o[c] += 1
    o[2 + t] += 1
    return o
  }
  const matrix = basis.map((out) => basis.map((inp) => transitionAmplitude(U, occ(inp), occ(out))))
  const success = basis.map((inp) => basis.reduce((s, out) => s + transitionProbability(U, occ(inp), occ(out)), 0))
  return { U, matrix, success, labels: ['|00⟩', '|01⟩', '|10⟩', '|11⟩'] }
}

/**
 * Bell measurement on two dual-rail qubits with linear optics: modes
 * a0, a1, b0, b1; a 50:50 splitter mixes a0 with b0 and another a1 with b1,
 * then four photon counters. For each Bell state the function lists the
 * detection patterns; a pattern identifies the state when no other Bell
 * state can produce it. The success probability for a random Bell state is
 * the average probability of an identifying pattern: 1/2.
 */
export function bellMeasurement() {
  const bs = beamSplitter(Math.PI / 4)
  const U = matMul(embed(4, bs, 1, 3), embed(4, bs, 0, 2))
  const s = 1 / Math.sqrt(2)
  // Two-qubit basis states as occupations over (a0, a1, b0, b1).
  const ket = { '00': [1, 0, 1, 0], '01': [1, 0, 0, 1], '10': [0, 1, 1, 0], '11': [0, 1, 0, 1] }
  const states = {
    'Φ+': [['00', s], ['11', s]],
    'Φ−': [['00', s], ['11', -s]],
    'Ψ+': [['01', s], ['10', s]],
    'Ψ−': [['01', s], ['10', -s]],
  }
  const patterns = outputPatterns(2, 4)
  const table = Object.fromEntries(Object.entries(states).map(([name, terms]) => [name, patterns.map((t) => {
    let amp = [0, 0]
    for (const [k, c] of terms) amp = cadd(amp, cscale(transitionAmplitude(U, ket[k], t), c))
    return abs2(amp)
  })]))
  const names = Object.keys(states)
  const identifies = patterns.map((_, j) => {
    const owners = names.filter((n) => table[n][j] > 1e-12)
    return owners.length === 1 ? owners[0] : null
  })
  const perState = Object.fromEntries(names.map((n) => [n, table[n].reduce((acc, p, j) => acc + (identifies[j] === n ? p : 0), 0)]))
  const success = names.reduce((a, n) => a + perState[n], 0) / names.length
  return { patterns, table, identifies, perState, success }
}

/** Fusion: 1/2 unboosted (Browne and Rudolph 2005); 3/4 with an ancilla Bell pair (Grice 2011). */
export const FUSION_SUCCESS = 1 / 2
export const FUSION_BOOSTED = 3 / 4

/**
 * A fusion needs both of its photons to arrive. With per-photon transmission
 * η, a fusion is attempted with probability η², and it succeeds with
 * η² p_fusion. A failure caused by loss is heralded: no click where one was due.
 */
export const fusionWithLoss = (eta, p = FUSION_SUCCESS) => ({
  bothArrive: eta * eta,
  success: eta * eta * p,
  lossHeralded: 1 - eta * eta,
})

/** Probability that k fusions in a row all succeed. */
export const chainSuccess = (k, eta, p = FUSION_SUCCESS) => (eta * eta * p) ** k

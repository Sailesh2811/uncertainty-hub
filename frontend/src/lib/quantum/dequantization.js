/**
 * Dequantization: the arithmetic behind the lesson, its figures and its lab.
 *
 *  - Length-squared sampling: pick row i with probability ‖A_i‖² / ‖A‖_F²,
 *    then an entry j of that row with probability A_ij² / ‖A_i‖². This is the
 *    classical counterpart of the state-preparation data structure that the
 *    quantum recommendation algorithm (Kerenidis and Prakash 2017) assumes.
 *  - Row-space approximation: project every row of A onto the span of k
 *    sampled rows and measure the share of ‖A‖_F² left over. For a matrix
 *    close to rank r this falls fast once the sampled rows cover the r
 *    directions (Frieze, Kannan and Vempala 2004); for a full-rank matrix it
 *    falls only like 1 − k/n.
 *  - A toy recommendation in the style of Tang (2019): subsample a low-rank
 *    preference matrix, length-squared sample k rows, take the top r right
 *    singular vectors of the rescaled sample, and project a user's row onto
 *    them.
 *  - Cost formulas, as log10 of operation counts with constants dropped. The
 *    exponents are the published ones: Tang 2019 (Section 1.3) for the
 *    classical recommendation algorithm, Bakshi and Tang (2024) for the
 *    classical singular value transformation and its quantum counterpart. The
 *    quantum recommendation bound is stated only as poly(k) polylog(mn), so
 *    its curve is a labelled stand-in, k · log2(mn)².
 *
 * Everything random takes a seed, so a setting gives the same number on every
 * machine and the chapter and lab tests can pin it.
 */

// ── randomness ─────────────────────────────────────────────────────────────

/** Mulberry32: a small seeded generator returning floats in [0, 1). */
export function mulberry32(seed) {
  let a = (seed >>> 0) || 1
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** One standard normal draw by Box-Muller. */
export function gaussian(rng) {
  let u = 0
  while (u === 0) u = rng()
  const v = rng()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

/** Draw one index from weights w (non-negative, not all zero). */
export function drawIndex(weights, rng) {
  let total = 0
  for (const w of weights) total += w
  let r = rng() * total
  for (let i = 0; i < weights.length; i += 1) {
    r -= weights[i]
    if (r < 0) return i
  }
  return weights.length - 1
}

// ── vectors and norms ──────────────────────────────────────────────────────

export const dot = (a, b) => {
  let s = 0
  for (let i = 0; i < a.length; i += 1) s += a[i] * b[i]
  return s
}

export const norm2 = (v) => dot(v, v)

/** ‖A_i‖² for every row. */
export const rowNorms2 = (A) => A.map(norm2)

/** ‖A‖_F², the sum of squares of every entry. */
export const frobenius2 = (A) => rowNorms2(A).reduce((s, x) => s + x, 0)

// ── length-squared sampling ────────────────────────────────────────────────

/** The row distribution: p_i = ‖A_i‖² / ‖A‖_F². */
export function rowProbabilities(A) {
  const r = rowNorms2(A)
  const f = r.reduce((s, x) => s + x, 0)
  return r.map((x) => x / f)
}

/** The entry distribution inside row i: A_ij² / ‖A_i‖². */
export function entryProbabilities(row) {
  const f = norm2(row)
  return row.map((x) => (x * x) / f)
}

/** k row indices drawn with replacement by length-squared sampling. */
export function lengthSquaredRows(A, k, rng) {
  const w = rowNorms2(A)
  return Array.from({ length: k }, () => drawIndex(w, rng))
}

/** k row indices drawn uniformly with replacement: the baseline. */
export function uniformRows(m, k, rng) {
  return Array.from({ length: k }, () => Math.floor(rng() * m))
}

/** One length-squared entry sample: a row by its norm, then an entry in it. */
export function sampleEntry(A, rng) {
  const i = drawIndex(rowNorms2(A), rng)
  const j = drawIndex(A[i].map((x) => x * x), rng)
  return { i, j }
}

/** Tally of `draws` two-step samples, as counts[i][j]. */
export function tallyEntries(A, draws, seed) {
  const rng = mulberry32(seed)
  const counts = A.map((row) => row.map(() => 0))
  for (let t = 0; t < draws; t += 1) {
    const { i, j } = sampleEntry(A, rng)
    counts[i][j] += 1
  }
  return counts
}

/** The small integer matrix used by hand in part 03 and drawn in Fig. 3. */
export const SMALL_MATRIX = [
  [3, 4, 0, 0],
  [1, 0, 0, 0],
  [0, 2, 1, 2],
  [2, 2, 1, 0],
  [0, 0, 4, 2],
]

// ── preference matrices ────────────────────────────────────────────────────

/**
 * How many users hold each of r tastes: popularity halves from one taste to
 * the next, every taste has at least one user, and the counts sum to `users`.
 */
export function tasteCounts(users, rank) {
  const raw = Array.from({ length: rank }, (_, t) => 2 ** -t)
  const total = raw.reduce((s, x) => s + x, 0)
  const counts = raw.map((x) => Math.max(1, Math.floor((users * x) / total)))
  let spare = users - counts.reduce((s, x) => s + x, 0)
  let t = 0
  while (spare > 0) { counts[t % rank] += 1; spare -= 1; t += 1 }
  while (spare < 0) { if (counts[0] > 1) counts[0] -= 1; spare += 1 }
  return counts
}

export const LIKED_PER_TASTE = 5

/**
 * A preference matrix with `rank` tastes. Taste t likes items
 * 5t .. 5t + 4 (value 1 + 0.5|g|) and gives every other item 0.1|g|.
 * A user of taste t has row w_t (V_t + noise · g), where w_t = √(users / (r ·
 * count_t)): rare tastes are heavy users, so each taste carries about the same
 * share of ‖A‖_F² while the user counts differ by powers of two. With
 * `fullRank`, rows are instead w_t · g, plain Gaussian rows with the same
 * weights, whose rank is min(users, items).
 */
export function preferenceMatrix({ users = 200, items = 60, rank = 5, noise = 0.1, seed = 7, fullRank = false } = {}) {
  const rng = mulberry32(seed)
  const V = Array.from({ length: rank }, (_, t) => Array.from({ length: items }, (_, j) => {
    const liked = j >= LIKED_PER_TASTE * t && j < LIKED_PER_TASTE * (t + 1)
    return liked ? 1 + 0.5 * Math.abs(gaussian(rng)) : 0.1 * Math.abs(gaussian(rng))
  }))
  const counts = tasteCounts(users, rank)
  const weights = counts.map((c) => Math.sqrt(users / (rank * c)))
  const taste = []
  counts.forEach((c, t) => { for (let i = 0; i < c; i += 1) taste.push(t) })
  const T = taste.map((t) => V[t].map((x) => weights[t] * x))
  const A = taste.map((t, i) => (fullRank
    ? Array.from({ length: items }, () => weights[t] * gaussian(rng))
    : T[i].map((x) => x + weights[t] * noise * gaussian(rng))))
  return { A, T, V, taste, counts, weights }
}

// ── projection onto sampled rows ───────────────────────────────────────────

/**
 * Relative error ‖A − A P‖_F² / ‖A‖_F² after projecting every row onto the
 * span of the first k sampled rows, for k = 1 .. rows.length. The basis grows
 * by Gram-Schmidt (two passes), so each new row costs one pass over A.
 */
export function projectionErrors(A, rows) {
  const total = frobenius2(A)
  const basis = []
  let captured = 0
  const out = []
  for (const i of rows) {
    let r = A[i].slice()
    for (let pass = 0; pass < 2; pass += 1) {
      for (const q of basis) {
        const c = dot(r, q)
        for (let j = 0; j < r.length; j += 1) r[j] -= c * q[j]
      }
    }
    const len = Math.sqrt(norm2(r))
    if (len > 1e-9 * Math.sqrt(norm2(A[i])) && basis.length < A[0].length) {
      r = r.map((x) => x / len)
      basis.push(r)
      for (const a of A) { const c = dot(a, r); captured += c * c }
    }
    out.push(Math.max(0, 1 - captured / total))
  }
  return out
}

/**
 * Mean relative error against k = 1 .. K over `trials` seeded runs, for
 * length-squared ('ls') or uniform ('uniform') row sampling.
 */
export function meanErrorCurve(A, { scheme = 'ls', K = 30, trials = 40, seed = 1 } = {}) {
  const rng = mulberry32(seed)
  const sum = new Array(K).fill(0)
  for (let t = 0; t < trials; t += 1) {
    const rows = scheme === 'ls' ? lengthSquaredRows(A, K, rng) : uniformRows(A.length, K, rng)
    projectionErrors(A, rows).forEach((e, k) => { sum[k] += e })
  }
  return sum.map((s) => s / trials)
}

// ── symmetric eigenvalues (cyclic Jacobi) ──────────────────────────────────

/** Eigenvalues (descending) and eigenvectors (columns of `vectors`, as rows here) of a symmetric matrix. */
export function symmetricEigen(M, { sweeps = 50, tol = 1e-12 } = {}) {
  const n = M.length
  const a = M.map((r) => r.slice())
  const v = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)))
  for (let s = 0; s < sweeps; s += 1) {
    let off = 0
    for (let p = 0; p < n; p += 1) for (let q = p + 1; q < n; q += 1) off += a[p][q] * a[p][q]
    if (off < tol) break
    for (let p = 0; p < n; p += 1) {
      for (let q = p + 1; q < n; q += 1) {
        if (Math.abs(a[p][q]) < 1e-300) continue
        const theta = (a[q][q] - a[p][p]) / (2 * a[p][q])
        const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1))
        const c = 1 / Math.sqrt(t * t + 1)
        const sn = t * c
        for (let k = 0; k < n; k += 1) {
          const akp = a[k][p]; const akq = a[k][q]
          a[k][p] = c * akp - sn * akq
          a[k][q] = sn * akp + c * akq
        }
        for (let k = 0; k < n; k += 1) {
          const apk = a[p][k]; const aqk = a[q][k]
          a[p][k] = c * apk - sn * aqk
          a[q][k] = sn * apk + c * aqk
        }
        for (let k = 0; k < n; k += 1) {
          const vkp = v[k][p]; const vkq = v[k][q]
          v[k][p] = c * vkp - sn * vkq
          v[k][q] = sn * vkp + c * vkq
        }
      }
    }
  }
  const order = Array.from({ length: n }, (_, i) => i).sort((x, y) => a[y][y] - a[x][x])
  return {
    values: order.map((i) => a[i][i]),
    vectors: order.map((i) => v.map((row) => row[i])),
  }
}

/** AᵀA for an m × n matrix. */
export function gram(A) {
  const n = A[0].length
  const G = Array.from({ length: n }, () => new Array(n).fill(0))
  for (const a of A) for (let i = 0; i < n; i += 1) for (let j = i; j < n; j += 1) G[i][j] += a[i] * a[j]
  for (let i = 0; i < n; i += 1) for (let j = 0; j < i; j += 1) G[i][j] = G[j][i]
  return G
}

/** ‖A − A_r‖_F² / ‖A‖_F²: the share no rank-r matrix can capture. */
export function bestRankTail(A, r) {
  const { values } = symmetricEigen(gram(A))
  const total = values.reduce((s, x) => s + Math.max(0, x), 0)
  const head = values.slice(0, r).reduce((s, x) => s + Math.max(0, x), 0)
  return Math.max(0, 1 - head / total)
}

/**
 * The Frieze-Kannan-Vempala bound, relative to ‖A‖_F²: with k length-squared
 * rows, the expected error of the best rank-r matrix in their span is at most
 * the best rank-r error plus r/k. The span projection can only do better.
 */
export const fkvBound = (tail, r, k) => tail + r / k

// ── a toy recommendation ───────────────────────────────────────────────────

/** Keep each entry with probability p and rescale it by 1/p (the subsample model). */
export function subsample(T, p, seed) {
  const rng = mulberry32(seed)
  return T.map((row) => row.map((x) => (rng() < p ? x / p : 0)))
}

/** Indices of the `count` largest entries, ties broken by index. */
export function topItems(row, count = LIKED_PER_TASTE) {
  return row.map((x, j) => [x, j]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, count).map((e) => e[1])
}

export const overlap = (a, b) => a.filter((x) => b.includes(x)).length

/**
 * Tang-style reconstruction: sample k rows of the observed matrix (by length
 * squared or uniformly), rescale each by 1/√(k p_i) so SᵀS estimates ÂᵀÂ,
 * take the top r right singular vectors of S, and project every observed row
 * onto them. Returns the reconstructed rows and the rows sampled.
 */
export function sampledReconstruction(Ahat, { k = 20, r = 5, scheme = 'ls', seed = 3 } = {}) {
  const rng = mulberry32(seed)
  const m = Ahat.length
  const probs = scheme === 'ls' ? rowProbabilities(Ahat) : new Array(m).fill(1 / m)
  const rows = scheme === 'ls' ? lengthSquaredRows(Ahat, k, rng) : uniformRows(m, k, rng)
  const S = rows.map((i) => Ahat[i].map((x) => x / Math.sqrt(k * probs[i])))
  // SᵀS is items × items whatever k is, and its eigenvectors are the right
  // singular vectors of S directly.
  const { values, vectors } = symmetricEigen(gram(S))
  const V = []
  for (let j = 0; j < Math.min(r, values.length); j += 1) {
    if (values[j] <= 1e-9 * values[0]) break
    V.push(vectors[j])
  }
  const recon = Ahat.map((a) => {
    const out = new Array(a.length).fill(0)
    for (const v of V) { const c = dot(a, v); for (let j = 0; j < a.length; j += 1) out[j] += c * v[j] }
    return out
  })
  return { recon, rows }
}

/**
 * The whole toy: build the matrix, subsample with probability p, reconstruct
 * from k sampled rows, and score each user by how many of the five items
 * their taste likes appear in the top five recommended. `naive` ranks the
 * user's own observed row instead.
 */
export function recommendationRun({ users = 200, items = 60, rank = 5, p = 0.3, k = 20, scheme = 'ls', seed = 11 } = {}) {
  const { T, taste, counts } = preferenceMatrix({ users, items, rank, noise: 0, seed })
  const Ahat = subsample(T, p, seed + 1)
  const { recon, rows } = sampledReconstruction(Ahat, { k, r: rank, scheme, seed: seed + 2 })
  const exact = T.map((row) => topItems(row))
  const hits = recon.map((row, i) => overlap(topItems(row), exact[i]))
  const naive = Ahat.map((row, i) => overlap(topItems(row), exact[i]))
  const mean = (xs) => xs.reduce((s, x) => s + x, 0) / xs.length
  const rarest = taste.map((t, i) => (t === rank - 1 ? i : -1)).filter((i) => i >= 0)
  return {
    T, Ahat, recon, rows, taste, counts, exact, hits, naive,
    meanHits: mean(hits),
    meanNaive: mean(naive),
    rarestHits: mean(rarest.map((i) => hits[i])),
    tastesSampled: new Set(rows.map((i) => taste[i])).size,
  }
}

// ── cost formulas (log10 of operation counts, constants dropped) ───────────

const log10 = Math.log10
const log2 = Math.log2

/** Reading every entry of an m × n matrix once: mn. */
export const costReadAll = ({ m, n }) => log10(m) + log10(n)

/** Stand-in for Kerenidis and Prakash (2017), stated as poly(k) polylog(mn): k · log2(mn)². */
export const costQuantumRec = ({ m, n, k }) => log10(k) + 2 * log10(log2(m) + log2(n))

/**
 * Tang (2019), Section 1.3: Õ(‖A‖_F²⁴ / (σ²⁴ ε¹² η⁶) · log(mn)) with
 * σ ≈ ‖A‖_F / √k, so k¹² ε⁻¹² η⁻⁶ log2(mn). η, a gap parameter, is held at 1.
 */
export const costTang = ({ m, n, k, eps }) => 12 * log10(k) - 12 * log10(eps) + log10(log2(m) + log2(n))

/** Quantum singular value transformation of degree d (as quoted by Bakshi and Tang 2024): d √k / ε, after loading. */
export const costQsvt = ({ d, k, eps }) => log10(d) + 0.5 * log10(k) - log10(eps)

/** Bakshi and Tang (2024) classical: d¹¹ ‖A‖_F⁴ / (ε² ‖A‖⁴) with ‖A‖_F / ‖A‖ = √k: d¹¹ k² / ε². */
export const costBakshiTang = ({ d, k, eps }) => 11 * log10(d) + 2 * log10(k) - 2 * log10(eps)

/** The previous best classical bound quoted by Bakshi and Tang: d²² k³ / ε⁶. */
export const costPreviousClassical = ({ d, k, eps }) => 22 * log10(d) + 3 * log10(k) - 6 * log10(eps)

/**
 * The matrix size, as log10(mn), above which Tang's cost drops below reading
 * the whole matrix: the fixed point of x = 12 log10 k − 12 log10 ε + log10(x log2 10).
 */
export function tangCrossover(k, eps) {
  let x = 12
  for (let i = 0; i < 100; i += 1) x = 12 * log10(k) - 12 * log10(eps) + log10(x * log2(10))
  return x
}

// ── an end-to-end cost model for a sparse linear system ────────────────────

/**
 * Operations to solve an N × N system with s nonzeros per row, condition
 * number κ and precision ε, constants dropped. A model for comparison, not a
 * published bound:
 *  - classical conjugate gradient: N s √κ log2(1/ε);
 *  - one quantum solve (a Childs-Kothari-Somma style solver): s κ log2(N) log2(1/ε);
 *  - loading b into a state-preparation structure: N;
 *  - readout: one expectation value by amplitude estimation, 1/ε repetitions;
 *    every entry of the solution, N/ε² repetitions.
 */
export function endToEnd({ N, s, kappa, eps, readout = 'one' }) {
  const classical = N * s * Math.sqrt(kappa) * log2(1 / eps)
  const run = s * kappa * log2(N) * log2(1 / eps)
  const reps = readout === 'one' ? 1 / eps : N / (eps * eps)
  const load = N
  return { classical, run, reps, load, quantum: load + run * reps }
}

// ── the open field ─────────────────────────────────────────────────────────

/** Fig. 5 and the lab's landscape: what dequantization reaches, stated as the literature does. */
export const LANDSCAPE = [
  { id: 'rec', label: 'Recommendation systems', input: 'Low rank, classical data', status: 'dequantized', note: 'Tang (2019): polylogarithmic in size given length-squared sample and query access, polynomially slower in rank and precision.' },
  { id: 'pca', label: 'Principal components, low-rank regression', input: 'Low rank, classical data', status: 'dequantized', note: 'Gilyén, Lloyd and Tang (2018) for low-rank regression; Chia, Gilyén, Li, Lin, Tang and Wang (2020) give a framework that covers many such algorithms.' },
  { id: 'qsvt', label: 'Singular value transformation on low-rank data', input: 'Low rank, classical data', status: 'dequantized', note: 'Classical within a polynomial factor (Bakshi and Tang 2024), but the factor can be large: degree d against d to the eleventh.' },
  { id: 'hhl', label: 'Sparse, well-conditioned linear systems', input: 'Sparse, high rank', status: 'not', note: 'The sampling argument needs low rank. For sparse matrices of high rank no dequantization is known, and the problem is BQP-complete in a suitable form (Harrow, Hassidim and Lloyd 2009).' },
  { id: 'ham', label: 'Hamiltonian simulation', input: 'Sparse or local, high rank', status: 'not', note: 'Simulating the dynamics of local quantum systems is BQP-complete; no classical sampling trick is known to reach it.' },
  { id: 'qdata', label: 'Learning from quantum data', input: 'Quantum states as input', status: 'not', note: 'With quantum states as the data, exponential separations in the number of experiments are proved (for example Huang, Kueng and Preskill 2021). Classical sampling access does not exist for such data.' },
]

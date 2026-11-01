/**
 * Lattice-Based Cryptography: the arithmetic behind the chapter and its lab.
 *
 * A toy on purpose. Every dimension and modulus is small enough to print, so
 * nothing here is secure, and the UI says so. The pieces:
 *
 *  - 2D lattices: points from a basis, the area of a cell (the determinant),
 *    how square a basis is, Lagrange-Gauss reduction, the shortest vector by
 *    enumeration, and Babai rounding toward a target with a good and a bad
 *    basis;
 *  - LLL in small dimension, with the standard worst-case guarantee and the
 *    empirical root Hermite factor quoted for large dimension;
 *  - centred binomial noise, the noise ML-KEM samples;
 *  - the ring Z_q[x]/(xⁿ + 1): negacyclic multiplication, and the n × n
 *    matrix one ring element stands for;
 *  - a toy module-LWE encryption shaped like ML-KEM (no compression, no
 *    Fujisaki-Okamoto transform), its noise budget and decryption failures;
 *  - a toy Fiat-Shamir with aborts signature shaped like ML-DSA (no rounding,
 *    no hints, t = A s with no error), and why rejection sampling is needed;
 *  - ML-KEM and ML-DSA sizes, computed from the encoding rules of FIPS 203
 *    and FIPS 204 so the table and the formula cannot disagree.
 *
 * Modular helpers and the seeded generator come from lib/crypto/lwe.js, the
 * Post-Quantum Cryptography overview's module, so both lessons share them.
 */
import { mod, centred, seededRng, randInt } from '../crypto/lwe.js'

export { mod, centred, seededRng, randInt }

// ── 2D lattices ────────────────────────────────────────────────────────────

/** The worked lattice: a good basis and the same lattice behind a bad one. */
export const GOOD_BASIS = [[6, 1], [1, 5]]
/** U = [[3, 2], [4, 3]] has determinant 1, so U · GOOD is the same lattice. */
export const UNIMODULAR = [[3, 2], [4, 3]]
export const BAD_BASIS = mulBasis(UNIMODULAR, GOOD_BASIS)

/** Rows of U times the basis rows: each new vector is an integer combination. */
export function mulBasis(U, B) {
  return U.map((u) => [u[0] * B[0][0] + u[1] * B[1][0], u[0] * B[0][1] + u[1] * B[1][1]])
}

export const norm = (v) => Math.hypot(...v)
export const dotR = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0)

/** Signed area of the cell the two basis vectors span: the determinant. */
export const det2 = (B) => B[0][0] * B[1][1] - B[0][1] * B[1][0]

/**
 * How square a basis is: |det| / (|b1| |b2|), the sine of the angle between
 * the vectors. 1 is perfectly orthogonal; near 0 the vectors almost line up.
 */
export const orthogonality = (B) => Math.abs(det2(B)) / (norm(B[0]) * norm(B[1]))

/** Lattice points c1 b1 + c2 b2 for |c| ≤ R, with their coefficients. */
export function latticePoints(B, R = 12) {
  const out = []
  for (let c1 = -R; c1 <= R; c1 += 1) {
    for (let c2 = -R; c2 <= R; c2 += 1) {
      out.push({ c: [c1, c2], p: [c1 * B[0][0] + c2 * B[1][0], c1 * B[0][1] + c2 * B[1][1]] })
    }
  }
  return out
}

/** Gram-Schmidt in any dimension: the orthogonal parts b*ᵢ and the μᵢⱼ. */
export function gramSchmidt(B) {
  const star = []
  const mu = B.map(() => B.map(() => 0))
  B.forEach((b, i) => {
    let v = [...b]
    for (let j = 0; j < i; j += 1) {
      mu[i][j] = dotR(b, star[j]) / dotR(star[j], star[j])
      v = v.map((x, k) => x - mu[i][j] * star[j][k])
    }
    star.push(v)
  })
  return { star, mu }
}

/**
 * Lagrange-Gauss reduction of a 2D basis: keep the shorter vector first and
 * subtract the nearest integer multiple of it from the other, until no
 * subtraction makes it shorter. The result's first vector is a shortest
 * nonzero vector of the lattice. Returns the reduced basis and the steps.
 */
export function gaussReduce(B) {
  let [u, v] = norm(B[0]) <= norm(B[1]) ? [B[0], B[1]] : [B[1], B[0]]
  const steps = []
  for (let guard = 0; guard < 100; guard += 1) {
    const m = Math.round(dotR(u, v) / dotR(u, u))
    const w = [v[0] - m * u[0], v[1] - m * u[1]]
    steps.push({ m, before: v, after: w })
    if (norm(w) >= norm(u)) return { basis: [u, w], steps }
    v = u
    u = w
  }
  throw new Error('Gauss reduction did not finish')
}

/** The shortest nonzero vector by trying every coefficient pair up to R. */
export function shortestByEnum(B, R = 20) {
  let best = null
  for (const { c, p } of latticePoints(B, R)) {
    if (c[0] === 0 && c[1] === 0) continue
    const L = norm(p)
    if (!best || L < best.length - 1e-12) best = { c, p, length: L }
  }
  return best
}

/** Coefficients x with x1 b1 + x2 b2 = t, by Cramer's rule. */
export function coordinates(B, t) {
  const d = det2(B)
  return [(t[0] * B[1][1] - t[1] * B[1][0]) / d, (B[0][0] * t[1] - B[0][1] * t[0]) / d]
}

/**
 * Babai rounding: write the target in the basis, round each coefficient to
 * the nearest integer, and return that lattice point. With a nearly
 * orthogonal basis it lands on (or next to) the closest point; with a bad
 * basis the rounding errors are stretched along long, skewed vectors.
 */
export function babai(B, t) {
  const x = coordinates(B, t)
  const c = x.map(Math.round)
  const p = [c[0] * B[0][0] + c[1] * B[1][0], c[0] * B[0][1] + c[1] * B[1][1]]
  return { x, c, p, distance: norm([p[0] - t[0], p[1] - t[1]]) }
}

/** The closest lattice point to t by search: the answer Babai is judged against. */
export function closestByEnum(B, t, R = 20) {
  let best = null
  for (const { c, p } of latticePoints(B, R)) {
    const d = norm([p[0] - t[0], p[1] - t[1]])
    if (!best || d < best.distance - 1e-12) best = { c, p, distance: d }
  }
  return best
}

/** The target the chapter and the lab use: Babai with the good basis finds (8, 11), the bad one (15, 17). */
export const TARGET = [7.6, 11.5]
/** A target where even the good basis rounds to a point that is not the closest. */
export const TARGET_MISS = [15.2, 9.6]

/** λ1, the length of a shortest nonzero vector, of the worked lattice. */
export const lambda1 = (B) => shortestByEnum(B).length

/**
 * LWE in miniature: a lattice point P plus an error of length r in each of
 * `angles` directions. Decode by the closest point, by Babai with the basis
 * given, and count how often each returns P. Below λ1/2 the closest point is
 * always P; a bad basis fails long before that.
 */
export function decodeSweep(B, P, r, angles = 36) {
  let closest = 0
  let rounding = 0
  for (let i = 0; i < angles; i += 1) {
    const th = (2 * Math.PI * (i + 0.5)) / angles
    const t = [P[0] + r * Math.cos(th), P[1] + r * Math.sin(th)]
    const c = closestByEnum(B, t)
    const b = babai(B, t)
    if (Math.abs(c.p[0] - P[0]) < 1e-9 && Math.abs(c.p[1] - P[1]) < 1e-9) closest += 1
    if (Math.abs(b.p[0] - P[0]) < 1e-9 && Math.abs(b.p[1] - P[1]) < 1e-9) rounding += 1
  }
  return { angles, closest, rounding }
}

/** The lattice point the decoding figure perturbs. */
export const DECODE_POINT = [8, 11]

// ── LLL ────────────────────────────────────────────────────────────────────

/**
 * LLL with δ = 3/4 on the rows of B (integers, small dimension). Size-reduce
 * each vector against the earlier ones, and swap neighbours when the Lovász
 * condition fails. Returns the reduced basis, the number of swaps, and the
 * first vector's length.
 */
export function lll(B, delta = 0.75) {
  const b = B.map((r) => [...r])
  const n = b.length
  let swaps = 0
  let k = 1
  for (let guard = 0; k < n && guard < 100000; guard += 1) {
    for (let j = k - 1; j >= 0; j -= 1) {
      const { mu } = gramSchmidt(b)
      const m = Math.round(mu[k][j])
      if (m !== 0) b[k] = b[k].map((x, i) => x - m * b[j][i])
    }
    const { star, mu } = gramSchmidt(b)
    const lhs = dotR(star[k], star[k])
    const rhs = (delta - mu[k][k - 1] ** 2) * dotR(star[k - 1], star[k - 1])
    if (lhs >= rhs) {
      k += 1
    } else {
      ;[b[k], b[k - 1]] = [b[k - 1], b[k]]
      swaps += 1
      k = Math.max(k - 1, 1)
    }
  }
  return { basis: b, swaps, first: norm(b[0]) }
}

/** LLL's worst-case promise at δ = 3/4: |b1| ≤ 2^((d − 1)/2) λ1. */
export const lllGuarantee = (d) => 2 ** ((d - 1) / 2)

/**
 * What LLL achieves on average in practice: a root Hermite factor near 1.0219,
 * so |b1| ≈ 1.0219^d det^(1/d). Gama and Nguyen (2008), quoted, not computed.
 */
export const LLL_ROOT_HERMITE = 1.0219
export const lllTypical = (d) => LLL_ROOT_HERMITE ** d

/** The 3D worked example for LLL: a skewed basis of a lattice. */
export const LLL_EXAMPLE = [[1, 1, 1], [-1, 0, 2], [3, 5, 6]]

/**
 * Sieving cost exponents, quoted: the best classical sieve runs in about
 * 2^(0.292 d) and the best known quantum sieve in about 2^(0.265 d)
 * (Becker, Ducas, Gama and Laarhoven 2016; Laarhoven 2015). Quoted, flagged.
 */
export const SIEVE_CLASSICAL = 0.292
export const SIEVE_QUANTUM = 0.265
export const sieveLog2 = (d, quantum = false) => (quantum ? SIEVE_QUANTUM : SIEVE_CLASSICAL) * d

// ── centred binomial noise ─────────────────────────────────────────────────

/**
 * Centred binomial with parameter η: the sum of η coin flips minus the sum of
 * η more. Values lie in −η..η, mean 0, variance η/2. ML-KEM samples its
 * secrets and errors this way.
 */
export function cbd(eta, rng) {
  let a = 0
  let b = 0
  for (let i = 0; i < eta; i += 1) {
    a += rng() < 0.5 ? 1 : 0
    b += rng() < 0.5 ? 1 : 0
  }
  return a - b
}

/** Exact probabilities of the centred binomial: P(k) = C(2η, η + k) / 4^η. */
export function cbdPmf(eta) {
  const choose = (n, k) => {
    let r = 1
    for (let i = 1; i <= k; i += 1) r = (r * (n - k + i)) / i
    return r
  }
  const out = {}
  for (let k = -eta; k <= eta; k += 1) out[k] = choose(2 * eta, eta + k) / 4 ** eta
  return out
}

export const cbdVariance = (eta) => eta / 2

// ── the ring Z_q[x]/(xⁿ + 1) ──────────────────────────────────────────────

/**
 * Multiply two polynomials of n coefficients modulo xⁿ + 1 (and mod q when q
 * is given). Since xⁿ = −1, a term that passes xⁿ⁻¹ wraps around with its
 * sign flipped: the multiplication is negacyclic.
 */
export function polyMul(a, b, q = null) {
  const n = a.length
  const out = Array(n).fill(0)
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < n; j += 1) {
      const k = i + j
      if (k < n) out[k] += a[i] * b[j]
      else out[k - n] -= a[i] * b[j]
    }
  }
  return q == null ? out : out.map((x) => mod(x, q))
}

export const polyAdd = (a, b, q = null) => a.map((x, i) => (q == null ? x + b[i] : mod(x + b[i], q)))
export const polySub = (a, b, q = null) => a.map((x, i) => (q == null ? x - b[i] : mod(x - b[i], q)))

/**
 * The n × n matrix of multiplication by a: column j is a times xʲ. One ring
 * element stores n numbers and stands for n² entries of an ordinary LWE
 * matrix, which is where the saving in key size comes from.
 */
export function ringMatrix(a) {
  const n = a.length
  const M = Array.from({ length: n }, () => Array(n).fill(0))
  for (let j = 0; j < n; j += 1) {
    const xj = Array(n).fill(0)
    xj[j] = 1
    const col = polyMul(a, xj)
    for (let i = 0; i < n; i += 1) M[i][j] = col[i]
  }
  return M
}

export const matVec = (M, v) => M.map((row) => dotR(row, v))

/** The worked ring product of the chapter: n = 4, a = 1 + 2x + 3x³, s = 2 − x + x². */
export const RING_WORKED = { a: [1, 2, 0, 3], s: [2, -1, 1, 0] }

// ── toy module LWE encryption, shaped like ML-KEM ─────────────────────────

/** The toy settings the chapter and the lab use: n coefficients, k × k ring elements. */
export const KEM_TOY = { n: 8, k: 2, q: 3329, eta: 2 }

const uniformPoly = (n, q, rng) => Array.from({ length: n }, () => randInt(rng, 0, q - 1))
const noisePoly = (n, eta, rng) => Array.from({ length: n }, () => cbd(eta, rng))

/** Σᵢ a[i] b[i] for vectors of ring elements. */
function polyDot(a, b, q) {
  let acc = Array(a[0].length).fill(0)
  for (let i = 0; i < a.length; i += 1) acc = polyAdd(acc, polyMul(a[i], b[i], q), q)
  return acc
}

/** Aᵀ r for a k × k matrix of ring elements. */
function polyMatTVec(A, r, q) {
  return A.map((_, j) => polyDot(A.map((row) => row[j]), r, q))
}

/** A s for a k × k matrix of ring elements. */
function polyMatVec(A, s, q) {
  return A.map((row) => polyDot(row, s, q))
}

/**
 * Key generation: A is k × k uniform ring elements (the real scheme expands it
 * from a 32-byte seed), s and e have centred binomial coefficients, and the
 * public key is t = A s + e.
 */
export function kemKeygen({ n, k, q, eta }, rng) {
  const A = Array.from({ length: k }, () => Array.from({ length: k }, () => uniformPoly(n, q, rng)))
  const s = Array.from({ length: k }, () => noisePoly(n, eta, rng))
  const e = Array.from({ length: k }, () => noisePoly(n, eta, rng))
  const t = polyMatVec(A, s, q).map((p, i) => polyAdd(p, e[i], q))
  return { A, s, e, t }
}

/**
 * Encrypt an n-bit message m: fresh small r, e1, e2; u = Aᵀ r + e1 and
 * v = tᵀ r + e2 + ⌈q/2⌋ m. (ML-KEM also compresses u and v; this toy does not.)
 */
export function kemEncrypt({ A, t }, m, { n, k, q, eta }, rng) {
  const r = Array.from({ length: k }, () => noisePoly(n, eta, rng))
  const e1 = Array.from({ length: k }, () => noisePoly(n, eta, rng))
  const e2 = noisePoly(n, eta, rng)
  const half = Math.round(q / 2)
  const u = polyMatTVec(A, r, q).map((p, i) => polyAdd(p, e1[i], q))
  const v = polyAdd(polyAdd(polyDot(t, r, q), e2, q), m.map((bit) => bit * half), q)
  return { u, v, r, e1, e2 }
}

/**
 * Decrypt: w = v − sᵀ u = ⌈q/2⌋ m + (eᵀ r − sᵀ e1 + e2). Each coefficient is
 * read as 1 when its centred value is nearer ±q/2 than 0. Also returns the
 * noise coefficients, so a figure can draw the budget.
 */
export function kemDecrypt(s, { u, v }, q) {
  const w = polySub(v, polyDot(s, u, q), q)
  const c = w.map((x) => centred(x, q))
  return { w, c, m: c.map((x) => (Math.abs(x) > q / 4 ? 1 : 0)) }
}

/** The decryption noise eᵀ r − sᵀ e1 + e2, coefficient by coefficient (centred). */
export function kemNoise({ e, s }, { r, e1, e2 }, q) {
  return polyAdd(polySub(polyDot(e, r, q), polyDot(s, e1, q), q), e2, q).map((x) => centred(x, q))
}

/**
 * The variance of one noise coefficient: eᵀr and sᵀe1 each sum k·n products
 * of two independent centred binomials (variance η²/4 each), and e2 adds η/2.
 */
export const kemNoiseVariance = ({ n, k, eta }) => (k * n * eta * eta) / 2 + eta / 2

/** The normal tail 2 Q(z), by the complementary error function. */
export function twoSidedTail(z) {
  // Abramowitz and Stegun 7.1.26, absolute error below 1.5e-7.
  const x = z / Math.SQRT2
  const t = 1 / (1 + 0.3275911 * x)
  const erfc = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429)))) * Math.exp(-x * x)
  return erfc
}

/** Per-coefficient failure estimate: P(|noise| > q/4) for a normal noise. */
export const kemFailureEstimate = (p) => twoSidedTail((p.q / 4) / Math.sqrt(kemNoiseVariance(p)))

/** A tiny non-cryptographic hash (FNV-1a), to turn a message into a toy shared key. */
export function toyHash(text) {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h.toString(16).padStart(8, '0')
}

/**
 * The KEM flow, start to end, for one seed: keygen, a random message, its
 * encryption, decryption, and the shared key both sides derive by hashing
 * the message. Returns every intermediate for the lab to show.
 */
export function kemFlow(params, seed = 1) {
  const rng = seededRng(seed)
  const key = kemKeygen(params, rng)
  const m = Array.from({ length: params.n }, () => (rng() < 0.5 ? 0 : 1))
  const ct = kemEncrypt(key, m, params, rng)
  const dec = kemDecrypt(key.s, ct, params.q)
  const noise = kemNoise(key, ct, params.q)
  return {
    key, m, ct, dec, noise,
    keyAlice: toyHash(m.join('')),
    keyBob: toyHash(dec.m.join('')),
    agree: dec.m.every((b, i) => b === m[i]),
  }
}

/**
 * Many seeded encryptions: count wrong message bits and record the noise of
 * every coefficient. One key per trial, as in kemFlow.
 */
export function kemTrials(params, trials = 200, seed = 7) {
  const rng = seededRng(seed)
  let bitErrors = 0
  let msgErrors = 0
  let maxNoise = 0
  const noises = []
  for (let t = 0; t < trials; t += 1) {
    const key = kemKeygen(params, rng)
    const m = Array.from({ length: params.n }, () => (rng() < 0.5 ? 0 : 1))
    const ct = kemEncrypt(key, m, params, rng)
    const dec = kemDecrypt(key.s, ct, params.q)
    const nz = kemNoise(key, ct, params.q)
    let wrong = 0
    dec.m.forEach((b, i) => { if (b !== m[i]) wrong += 1 })
    bitErrors += wrong
    if (wrong) msgErrors += 1
    for (const x of nz) {
      noises.push(x)
      maxNoise = Math.max(maxNoise, Math.abs(x))
    }
  }
  const bits = trials * params.n
  const sd = Math.sqrt(noises.reduce((s, x) => s + x * x, 0) / noises.length)
  return { trials, bits, bitErrors, bitRate: bitErrors / bits, msgErrors, maxNoise, sd, noises }
}

/** Bytes of the toy's public key and ciphertext, at 12 bits per coefficient, no compression. */
export function toySizes({ n, k }) {
  const poly = (12 * n) / 8
  return { publicKey: k * poly + 32, ciphertext: (k + 1) * poly }
}

// ── toy Fiat-Shamir with aborts ────────────────────────────────────────────

/** The secret the leak demonstration uses. */
export const LEAK_SECRET = [1, -1, 0, 1]

/** The toy signature: n secret coefficients in −1..1, y uniform in −γ..γ, c = ±1. */
export const SIG_TOY = { n: 4, gamma: 20, beta: 1, q: 97, m: 3 }

/**
 * One signing attempt on coordinates alone (the leak demonstration): z = y + c s.
 * With rejection, an attempt is thrown away if any |zᵢ| > γ − β, which leaves
 * z uniform on −(γ − β)..(γ − β) whatever s is.
 */
export function signAttempt(s, c, { gamma, beta }, rng, reject = true) {
  const y = s.map(() => randInt(rng, -gamma, gamma))
  const z = y.map((yi, i) => yi + c * s[i])
  const ok = !reject || z.every((zi) => Math.abs(zi) <= gamma - beta)
  return { y, z, ok }
}

/**
 * Collect `count` published signatures and estimate s by averaging c·zᵢ. With
 * no rejection, E[c zᵢ] = sᵢ, so the average walks to the secret. With
 * rejection, z carries no information about s and the average stays near 0.
 */
export function leakExperiment(s, { count = 20000, reject = true, seed = 1, ...p } = {}) {
  const params = { ...SIG_TOY, ...p }
  const rng = seededRng(seed)
  const sums = s.map(() => 0)
  let published = 0
  let attempts = 0
  while (published < count) {
    const c = rng() < 0.5 ? -1 : 1
    const a = signAttempt(s, c, params, rng, reject)
    attempts += 1
    if (!a.ok) continue
    a.z.forEach((zi, i) => { sums[i] += c * zi })
    published += 1
  }
  const estimate = sums.map((x) => x / count)
  return { estimate, guess: estimate.map((x) => Math.round(x) + 0), attempts, published }
}

/** The chance one attempt survives rejection: ((2(γ − β) + 1)/(2γ + 1))ⁿ. */
export const acceptance = ({ n, gamma, beta }) => ((2 * (gamma - beta) + 1) / (2 * gamma + 1)) ** n

/**
 * A full toy signature over Z_q: public A (m × n) and t = A s (the real scheme
 * adds an error and rounds t). Sign: draw y, w = A y, c = ±1 from a toy hash
 * of (w, message), z = y + c s, reject if any |zᵢ| > γ − β. Verify: recompute
 * w' = A z − c t and check the hash gives the same c.
 */
export function toySigKeygen(seed = 3, p = SIG_TOY) {
  const rng = seededRng(seed)
  const A = Array.from({ length: p.m }, () => Array.from({ length: p.n }, () => randInt(rng, 0, p.q - 1)))
  const s = Array.from({ length: p.n }, () => randInt(rng, -1, 1))
  const t = A.map((row) => mod(dotR(row, s), p.q))
  return { A, s, t }
}

const challengeOf = (w, msg) => (parseInt(toyHash(`${w.join(',')}|${msg}`), 16) % 2 === 0 ? 1 : -1)

export function toySign({ A, s }, msg, seed = 11, p = SIG_TOY) {
  const rng = seededRng(seed)
  for (let attempt = 1; attempt <= 1000; attempt += 1) {
    const y = s.map(() => randInt(rng, -p.gamma, p.gamma))
    const w = A.map((row) => mod(dotR(row, y), p.q))
    const c = challengeOf(w, msg)
    const z = y.map((yi, i) => yi + c * s[i])
    if (z.every((zi) => Math.abs(zi) <= p.gamma - p.beta)) return { z, c, attempts: attempt }
  }
  throw new Error('no signature in 1000 attempts')
}

export function toyVerify({ A, t }, msg, { z, c }, p = SIG_TOY) {
  if (!z.every((zi) => Math.abs(zi) <= p.gamma - p.beta)) return false
  const w = A.map((row, i) => mod(dotR(row, z) - c * t[i], p.q))
  return challengeOf(w, msg) === c
}

// ── sizes from the standards ───────────────────────────────────────────────

/**
 * ML-KEM parameter sets (FIPS 203): n = 256, q = 3329, k = 2, 3, 4, with the
 * compression widths du, dv. Sizes follow the encoding rules: an
 * encapsulation key is k polynomials at 12 bits plus a 32-byte seed; a
 * ciphertext is k polynomials at du bits plus one at dv; a decapsulation key
 * is 768k + 96 bytes. The failure probabilities are the standard's, quoted.
 */
export const MLKEM = [
  { name: 'ML-KEM-512', k: 2, eta1: 3, du: 10, dv: 4, level: 1, failureLog2: -139 },
  { name: 'ML-KEM-768', k: 3, eta1: 2, du: 10, dv: 4, level: 3, failureLog2: -164 },
  { name: 'ML-KEM-1024', k: 4, eta1: 2, du: 11, dv: 5, level: 5, failureLog2: -174 },
].map((p) => ({
  ...p,
  n: 256,
  q: 3329,
  ek: 384 * p.k + 32,
  dk: 768 * p.k + 96,
  ct: 32 * (p.du * p.k + p.dv),
}))

/**
 * ML-DSA parameter sets (FIPS 204): q = 8380417, n = 256, matrix k × l.
 * Public key 32 + 320k bytes. A signature is a challenge hash of λ/4 bytes,
 * l polynomials of z at (1 + log2 γ1) bits each, and a hint of ω + k bytes.
 */
export const MLDSA = [
  { name: 'ML-DSA-44', k: 4, l: 4, gamma1Log2: 17, omega: 80, lambda: 128, level: 2 },
  { name: 'ML-DSA-65', k: 6, l: 5, gamma1Log2: 19, omega: 55, lambda: 192, level: 3 },
  { name: 'ML-DSA-87', k: 8, l: 7, gamma1Log2: 19, omega: 75, lambda: 256, level: 5 },
].map((p) => ({
  ...p,
  pk: 32 + 320 * p.k,
  sig: p.lambda / 4 + p.l * 32 * (1 + p.gamma1Log2) + p.omega + p.k,
}))

/**
 * RSA and the Quantum Threat: the arithmetic behind the first lesson of the
 * Post-Quantum Cryptography elective.
 *
 * Toy sizes on purpose. Every key here is small enough to factor by hand,
 * and the chapter and the lab say so. Textbook RSA (no padding) is shown
 * because it is what the algebra is; its flaws are part of the lesson.
 *
 * The arithmetic on keys runs in BigInt, so a product of two values below N
 * never loses precision even when N is a few digits longer than the examples.
 * The classical half of Shor's algorithm (gcd, order, the reduction from
 * factoring to order finding) is imported from lib/quantum/shor.js, the
 * module the Shor's Algorithm lesson runs on, so the two lessons cannot
 * disagree about when the reduction fails.
 *
 * Every number the chapter, the figures, the lab and the quiz quote comes
 * from here, and rsa.test.js / RsaThreatChapter.test.jsx pin them.
 */
import { gcd, modpow, multiplicativeOrder, orbit, coprimes, factorsFromOrder } from '../quantum/shor.js'
import { sieveOperations, shorCost } from '../../components/chapters/figures/shor.js'

export { gcd, modpow, multiplicativeOrder, orbit, coprimes, factorsFromOrder }

const big = (x) => (typeof x === 'bigint' ? x : BigInt(x))
const mod = (a, m) => ((a % m) + m) % m

// ── modular arithmetic ─────────────────────────────────────────────────────

/** Extended Euclid: g = gcd(a, b) and x, y with a·x + b·y = g. All BigInt. */
export function egcd(a, b) {
  let [r0, r1] = [big(a), big(b)]
  let [s0, s1] = [1n, 0n]
  let [t0, t1] = [0n, 1n]
  while (r1 !== 0n) {
    const q = r0 / r1
    ;[r0, r1] = [r1, r0 - q * r1]
    ;[s0, s1] = [s1, s0 - q * s1]
    ;[t0, t1] = [t1, t0 - q * t1]
  }
  return { g: r0, x: s0, y: t0 }
}

/** The steps of Euclid's algorithm on (a, b), as rows {a, b, q, r}. */
export function euclidSteps(a, b) {
  const rows = []
  let x = Number(a)
  let y = Number(b)
  while (y !== 0) {
    rows.push({ a: x, b: y, q: Math.floor(x / y), r: x % y })
    ;[x, y] = [y, x % y]
  }
  return rows
}

/** a⁻¹ mod m, or null when gcd(a, m) ≠ 1. BigInt. */
export function modInverse(a, m) {
  const M = big(m)
  const { g, x } = egcd(mod(big(a), M), M)
  return g === 1n ? mod(x, M) : null
}

/** b^e mod m by repeated squaring, in BigInt. */
export function modPow(b, e, m) {
  const M = big(m)
  let base = mod(big(b), M)
  let exp = big(e)
  let out = 1n % M
  while (exp > 0n) {
    if (exp & 1n) out = (out * base) % M
    base = (base * base) % M
    exp >>= 1n
  }
  return out
}

/** How many squarings and multiplications repeated squaring does for e. */
export function squareMultiplyCount(e) {
  const bits = big(e).toString(2)
  const squarings = bits.length - 1
  const multiplies = [...bits].filter((c) => c === '1').length - 1
  return { squarings, multiplies, total: squarings + multiplies }
}

/** Euler's totient φ(n), by trial factoring. Fine for the toy n here. */
export function totient(n) {
  let m = Number(n)
  let out = m
  for (let p = 2; p * p <= m; p += 1) {
    if (m % p === 0) {
      while (m % p === 0) m /= p
      out -= out / p
    }
  }
  if (m > 1) out -= out / m
  return out
}

/** The witnesses Miller-Rabin uses here; enough to be exact below 3.3 × 10²⁴. */
export const WITNESSES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41]

/**
 * Miller-Rabin with fixed witnesses. Returns { prime, witness } where
 * `witness` is the base that proved n composite (null when n passes).
 */
export function millerRabin(n, witnesses = WITNESSES) {
  const N = big(n)
  if (N < 2n) return { prime: false, witness: null }
  for (const p of [2n, 3n, 5n, 7n]) {
    if (N === p) return { prime: true, witness: null }
    if (N % p === 0n) return { prime: false, witness: Number(p) }
  }
  let d = N - 1n
  let s = 0
  while ((d & 1n) === 0n) { d >>= 1n; s += 1 }
  for (const w of witnesses) {
    const a = big(w)
    if (a % N === 0n) continue
    let x = modPow(a, d, N)
    if (x === 1n || x === N - 1n) continue
    let composite = true
    for (let i = 1; i < s; i += 1) {
      x = (x * x) % N
      if (x === N - 1n) { composite = false; break }
    }
    if (composite) return { prime: false, witness: w }
  }
  return { prime: true, witness: null }
}

export const isPrime = (n) => millerRabin(n).prime

/** Fermat's test for one base: a^(n−1) mod n = 1 for every prime n. */
export const fermatPasses = (n, a) => modPow(a, big(n) - 1n, n) === 1n

/**
 * Miller-Rabin for one base, with no trial division first, so a figure can
 * show the base doing the work. True means n passed (probably prime).
 */
export function millerRabinPasses(n, a) {
  const N = big(n)
  let d = N - 1n
  let s = 0
  while ((d & 1n) === 0n) { d >>= 1n; s += 1 }
  let x = modPow(a, d, N)
  if (x === 1n || x === N - 1n) return true
  for (let i = 1; i < s; i += 1) {
    x = (x * x) % N
    if (x === N - 1n) return true
  }
  return false
}

// ── RSA ────────────────────────────────────────────────────────────────────

/** The textbook example every RSA course uses. */
export const TEXTBOOK = { p: 61, q: 53, e: 17, m: 65 }

/**
 * Key generation from two given primes and a public exponent.
 * Returns the key, or { ok: false, reason } with a sentence-ready reason.
 */
export function keygen(p, q, e) {
  if (!isPrime(p) || !isPrime(q)) return { ok: false, reason: 'p and q must both be prime.' }
  if (Number(p) === Number(q)) return { ok: false, reason: 'p and q must be different primes.' }
  const N = big(p) * big(q)
  const phi = (big(p) - 1n) * (big(q) - 1n)
  const E = big(e)
  if (E <= 1n || E >= phi) return { ok: false, reason: 'e must lie between 1 and φ(N).' }
  const d = modInverse(E, phi)
  if (d === null) return { ok: false, reason: 'e shares a factor with φ(N), so it has no inverse.' }
  return { ok: true, p: big(p), q: big(q), N, phi, e: E, d }
}

export const encrypt = (m, { N, e }) => modPow(m, e, N)
export const decrypt = (c, { N, d }) => modPow(c, d, N)
export const sign = (m, { N, d }) => modPow(m, d, N)
export const verify = (s, m, { N, e }) => modPow(s, e, N) === mod(big(m), big(N))

/**
 * Textbook RSA is malleable: multiply a ciphertext by k^e and it decrypts to
 * k times the message, without anyone knowing the message.
 */
export function malleate(c, k, { N, e }) {
  return (big(c) * modPow(k, e, N)) % big(N)
}

/**
 * Textbook RSA is deterministic: the same message always gives the same
 * ciphertext, so an eavesdropper who can guess the possible messages simply
 * encrypts each guess and compares. Returns the guess that matches, if any.
 */
export function guessAttack(c, guesses, pub) {
  for (const g of guesses) if (encrypt(g, pub) === big(c)) return g
  return null
}

// ── breaking it classically ────────────────────────────────────────────────

/**
 * Trial division, counting the divisions: 2, then 3, 5, 7, ... up to √N.
 * Returns the smallest factor and how many divisions found it.
 */
export function trialDivision(n) {
  const N = Number(n)
  let divisions = 1
  if (N % 2 === 0) return { factor: 2, divisions }
  for (let k = 3; k * k <= N; k += 2) {
    divisions += 1
    if (N % k === 0) return { factor: k, divisions }
  }
  return { factor: null, divisions }
}

/**
 * Pollard's rho with f(x) = x² + c and Floyd's cycle finding. Counts the
 * steps (each step moves the tortoise once and the hare twice).
 */
export function pollardRho(n, { x0 = 2, c = 1 } = {}) {
  const N = big(n)
  const f = (x) => (x * x + big(c)) % N
  let x = big(x0)
  let y = big(x0)
  let steps = 0
  for (;;) {
    x = f(x)
    y = f(f(y))
    steps += 1
    const d = egcd(x > y ? x - y : y - x, N).g
    if (d === N) return { factor: null, steps }
    if (d > 1n) return { factor: Number(d), steps }
    if (steps > 1e6) return { factor: null, steps }
  }
}

/**
 * Work to factor a b-bit modulus, as log2 of the operation count: trial
 * division about 2^(b/2), Pollard rho about 2^(b/4), the general number field
 * sieve heuristic, and Shor's Toffoli count (Gidney and Ekerå). The last two
 * are the Shor's Algorithm lesson's own cost model (figures/shor.js), so the
 * two lessons quote the same numbers. Constants are ignored for the first two;
 * the shapes are the point.
 */
export function log2Work(bits) {
  return {
    trial: bits / 2,
    rho: bits / 4,
    gnfs: Math.log2(sieveOperations(bits)),
    shor: Math.log2(shorCost(bits).toffoli),
  }
}

/** Years to do 2^log2ops operations at `rate` operations a second. */
export function yearsFor(log2ops, rate = 1e12) {
  return 2 ** log2ops / rate / (365.25 * 24 * 3600)
}

// ── Shor: factoring from a period ──────────────────────────────────────────

/**
 * The whole classical side of Shor's algorithm for one base a.
 * When gcd(a, N) > 1 the base itself shares a factor (a lucky guess, and no
 * quantum computer needed). Otherwise the quantum computer's job is the order
 * r, and factorsFromOrder turns it into factors or names why it cannot.
 */
export function shorClassical(N, a) {
  const g = gcd(a, N)
  if (g > 1) return { lucky: true, factors: [g, N / g].sort((x, y) => x - y), r: null, half: null, reason: 'lucky' }
  const r = multiplicativeOrder(a, N)
  const out = factorsFromOrder(N, a, r)
  return { lucky: false, r, half: out.half, factors: out.factors, reason: out.reason }
}

/** Over every coprime base, how often the order gives the factors. */
export function successFraction(N) {
  const bases = coprimes(N)
  const good = bases.filter((a) => shorClassical(N, a).reason === 'ok')
  return { good: good.length, total: bases.length, fraction: good.length / bases.length }
}

// ── the threat in time ─────────────────────────────────────────────────────

/**
 * Published estimates for breaking RSA-2048 on a fault-tolerant machine with
 * physical error rates near 10⁻³. Cited, not computed.
 */
export const ESTIMATES = [
  { source: 'Gidney and Ekerå (2019)', qubits: 20e6, time: 'about 8 hours', hours: 8 },
  { source: 'Gidney (2025)', qubits: 1e6, time: 'under a week', hours: 7 * 24, upperBound: true },
]

/**
 * Mosca's inequality: data that must stay secret for x years, a migration
 * that takes y years, and a machine z years away. If x + y > z, data
 * encrypted today will be read while it still matters.
 */
export function mosca(x, y, z) {
  const margin = z - (x + y)
  return { late: margin < 0, margin }
}

/** Grover turns a k-bit key search into about 2^(k/2) steps. */
export const groverBits = (k) => k / 2

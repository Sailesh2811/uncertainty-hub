/**
 * The arithmetic behind the Post-Quantum Cryptography chapter and its lab.
 *
 * Everything here is classical integer arithmetic on small numbers, so every
 * figure, worked example and lab readout can be recomputed by hand and is
 * pinned in lwe.test.js. Nothing here is secure: the parameters are chosen so
 * a reader can see every vector, which is exactly what makes them breakable.
 *
 * Sections:
 *  - modular arithmetic and a toy Diffie-Hellman over p = 23;
 *  - Mosca's inequality, x + y against z;
 *  - Grover key search cost, with the √M parallel penalty;
 *  - a Regev-style learning with errors (LWE) encryption of one bit, its
 *    decryption failures, and Gaussian elimination recovering s when there is
 *    no noise;
 *  - the published key and signature sizes the size chart draws.
 *
 * Randomness is seededRng from lib/quantum, so a seed gives the same key, the
 * same ciphertext and the same failure count on every machine.
 */
import { seededRng } from '../quantum/densityMatrix.js'

export { seededRng }

// ── modular arithmetic ─────────────────────────────────────────────────────

/** a mod q, always in 0..q−1 (JavaScript's % keeps the sign of a). */
export const mod = (a, q) => ((a % q) + q) % q

/** base^exp mod m by square and multiply. Safe while m² < 2^53. */
export function modPow(base, exp, m) {
  let result = 1
  let b = mod(base, m)
  let e = exp
  while (e > 0) {
    if (e & 1) result = (result * b) % m
    b = (b * b) % m
    e >>= 1
  }
  return result
}

/** The inverse of a mod a prime q, by Fermat: a^(q−2). */
export function modInverse(a, q) {
  if (mod(a, q) === 0) throw new Error('zero has no inverse')
  return modPow(a, q - 2, q)
}

/** The representative of x mod q nearest 0, in (−q/2, q/2]. */
export function centred(x, q) {
  const r = mod(x, q)
  return r > q / 2 ? r - q : r
}

// ── Diffie-Hellman ─────────────────────────────────────────────────────────

/** The worked example of part 01: p = 23, g = 5. */
export const DH_TOY = { p: 23, g: 5, a: 6, b: 15 }

/**
 * Alice publishes A = g^a, Bob publishes B = g^b, and each raises the other's
 * public number to their own secret. Both land on g^(ab).
 */
export function diffieHellman({ p, g, a, b }) {
  const A = modPow(g, a, p)
  const B = modPow(g, b, p)
  return { A, B, sharedAlice: modPow(B, a, p), sharedBob: modPow(A, b, p) }
}

/** The smallest k ≥ 1 with g^k = 1 mod p: the period Shor's algorithm finds. */
export function multiplicativeOrder(g, p) {
  let x = mod(g, p)
  for (let k = 1; k < p; k += 1) {
    if (x === 1) return k
    x = (x * g) % p
  }
  return null
}

/** Try g^1, g^2, ... until it equals h. Fine for p = 23, hopeless for 2048 bits. */
export function discreteLogBrute(g, h, p) {
  let x = 1
  for (let k = 0; k < p; k += 1) {
    if (x === mod(h, p)) return { x: k, steps: k + 1 }
    x = (x * g) % p
  }
  return null
}

// ── Mosca's inequality ─────────────────────────────────────────────────────

/**
 * x: years the data must stay secret. y: years to migrate. z: years until a
 * cryptographically relevant quantum computer. If x + y > z, data encrypted
 * today can be read while it still matters, and the migration is already late.
 */
export function mosca({ x, y, z }) {
  const total = x + y
  return { total, margin: z - total, late: total > z }
}

// ── Grover key search ──────────────────────────────────────────────────────

/**
 * log2 of the Grover iterations needed to search 2^k keys on each of M
 * machines working in parallel: (π/4) √(2^k / M). Splitting the key space M
 * ways shortens each machine's run by √M only, not by M.
 */
export function groverLog2(k, machines = 1) {
  return Math.log2(Math.PI / 4) + (k - Math.log2(machines)) / 2
}

/** Classical exhaustive search, on average half the key space: log2 = k − 1. */
export const classicalLog2 = (k) => k - 1

/** Years one machine needs for its serial share, at a given time per iteration. */
export function groverYears(k, machines, secondsPerIteration) {
  const seconds = 2 ** groverLog2(k, machines) * secondsPerIteration
  return seconds / (365.25 * 24 * 3600)
}

// ── learning with errors ───────────────────────────────────────────────────

/** The toy parameters of part 05 and the lab: insecure on purpose. */
export const LWE_TOY = { n: 4, m: 8, q: 97, w: 2 }

/** A uniform integer in lo..hi inclusive. */
export const randInt = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1))

/** ⟨x, y⟩ mod q. */
export const dot = (x, y, q) => mod(x.reduce((acc, xi, i) => acc + xi * y[i], 0), q)

/**
 * Key generation. A is m × n uniform mod q, s is n uniform entries, and each
 * error e_i is a uniform integer in −w..w (the noise width). The public key is
 * (A, b) with b = A s + e mod q; the secret is s.
 */
export function keygen({ n, m, q, w }, rng) {
  const A = Array.from({ length: m }, () => Array.from({ length: n }, () => randInt(rng, 0, q - 1)))
  const s = Array.from({ length: n }, () => randInt(rng, 0, q - 1))
  const e = Array.from({ length: m }, () => randInt(rng, -w, w))
  const b = A.map((row, i) => mod(dot(row, s, q) + e[i], q))
  return { A, s, e, b, q }
}

/** b from a chosen A, s and e, for the worked examples. */
export function publicB(A, s, e, q) {
  return A.map((row, i) => mod(dot(row, s, q) + (e ? e[i] : 0), q))
}

/** The ciphertext for a chosen subset of rows (indices into A). */
export function encryptWith({ A, b, q }, bit, rows) {
  const n = A[0].length
  const u = Array.from({ length: n }, (_, j) => mod(rows.reduce((acc, i) => acc + A[i][j], 0), q))
  const v = mod(rows.reduce((acc, i) => acc + b[i], 0) + bit * Math.floor(q / 2), q)
  return { rows, u, v }
}

/**
 * Encrypt one bit: pick a random non-empty subset of the rows, sum them to u,
 * and add their b entries plus bit × ⌊q/2⌋ to v. (An empty subset would leave
 * v = bit × ⌊q/2⌋ in the clear, so it is redrawn.)
 */
export function encrypt(pk, bit, rng) {
  let rows = []
  while (rows.length === 0) rows = pk.A.map((_, i) => i).filter(() => rng() < 0.5)
  return encryptWith(pk, bit, rows)
}

/**
 * Decrypt with s: d = v − ⟨u, s⟩ mod q equals bit × ⌊q/2⌋ plus the summed
 * errors. Read it as 1 if its centred value is nearer ±q/2 than 0, that is if
 * |d| > q/4.
 */
export function decrypt(s, { u, v }, q) {
  const d = mod(v - dot(u, s, q), q)
  const c = centred(d, q)
  return { d, c, bit: Math.abs(c) > q / 4 ? 1 : 0 }
}

/** The noise a ciphertext carries: the sum of the errors of its rows. */
export const accumulatedNoise = (e, rows) => rows.reduce((acc, i) => acc + e[i], 0)

/** The largest noise any ciphertext can carry: every row, every error at w. */
export const worstCaseNoise = (m, w) => m * w

/**
 * Decryption failures over many independent trials: a fresh key, a random bit
 * and a fresh encryption each time, all from one seed.
 */
export function failureRate({ n, m, q, w, trials = 1000, seed = 2024 }) {
  const rng = seededRng(seed)
  let failures = 0
  for (let t = 0; t < trials; t += 1) {
    const key = keygen({ n, m, q, w }, rng)
    const bit = rng() < 0.5 ? 0 : 1
    const ct = encrypt(key, bit, rng)
    if (decrypt(key.s, ct, q).bit !== bit) failures += 1
  }
  return { failures, trials, rate: failures / trials }
}

/**
 * Solve A s = b mod a prime q for a square A by Gaussian elimination. With no
 * noise this recovers the secret from n rows of the public key; with noise it
 * returns a vector that has nothing to do with s. Null if A is singular mod q.
 */
export function solveMod(A, b, q) {
  const n = A.length
  const M = A.map((row, i) => [...row.map((x) => mod(x, q)), mod(b[i], q)])
  for (let col = 0; col < n; col += 1) {
    const pivot = M.findIndex((row, r) => r >= col && row[col] !== 0)
    if (pivot < 0) return null
    ;[M[col], M[pivot]] = [M[pivot], M[col]]
    const inv = modInverse(M[col][col], q)
    M[col] = M[col].map((x) => mod(x * inv, q))
    for (let r = 0; r < n; r += 1) {
      if (r === col || M[r][col] === 0) continue
      const f = M[r][col]
      M[r] = M[r].map((x, j) => mod(x - f * M[col][j], q))
    }
  }
  return M.map((row) => row[n])
}

/**
 * The worked examples of part 05, all on n = 2, q = 97, s = (4, 9). The third
 * and fourth rows are used by the encryption example.
 */
export const LWE_WORKED = {
  q: 97,
  s: [4, 9],
  A: [[1, 2], [3, 5], [10, 20], [7, 1]],
  e: [1, -1, 2, 0],
  rows: [0, 2],
  bit: 1,
}

// ── sizes ──────────────────────────────────────────────────────────────────

/**
 * Bytes on the wire, from the standards: RFC 7748 (X25519), RFC 8032
 * (Ed25519), FIPS 203 (ML-KEM-768), FIPS 204 (ML-DSA-65), FIPS 205
 * (SLH-DSA-SHA2-128s). RSA-2048 values are the modulus length.
 */
export const SIZES = {
  kem: [
    { id: 'x25519', label: 'X25519', what: 'public key', bytes: 32, pq: false },
    { id: 'mlkem768-ek', label: 'ML-KEM-768', what: 'encapsulation key', bytes: 1184, pq: true },
    { id: 'mlkem768-ct', label: 'ML-KEM-768', what: 'ciphertext', bytes: 1088, pq: true },
  ],
  sig: [
    { id: 'ed25519', label: 'Ed25519', what: 'signature', bytes: 64, pq: false },
    { id: 'rsa2048', label: 'RSA-2048', what: 'signature', bytes: 256, pq: false },
    { id: 'mldsa65-pk', label: 'ML-DSA-65', what: 'public key', bytes: 1952, pq: true },
    { id: 'mldsa65-sig', label: 'ML-DSA-65', what: 'signature', bytes: 3309, pq: true },
    { id: 'slhdsa-sig', label: 'SLH-DSA-SHA2-128s', what: 'signature', bytes: 7856, pq: true },
  ],
}

/**
 * Bytes one key exchange puts on the wire, both directions: the client's
 * share and the server's reply. X25519 sends a public key each way; ML-KEM
 * sends an encapsulation key one way and a ciphertext back; a hybrid sends both.
 */
export function handshakeBytes(kind) {
  if (kind === 'x25519') return 32 + 32
  if (kind === 'mlkem768') return 1184 + 1088
  if (kind === 'hybrid') return 32 + 1184 + 32 + 1088
  throw new Error(`unknown key exchange ${kind}`)
}

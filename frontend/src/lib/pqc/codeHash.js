/**
 * Code-Based and Hash-Based Cryptography: the teaching module behind the
 * Post-Quantum Cryptography elective's fourth lesson.
 *
 * Everything here is a TOY. The McEliece keys use a Hamming code, which
 * corrects one error and is broken by trying every error position; the
 * Lamport and Merkle demos sign an 8-bit slice of a hash. Nothing in this
 * file is secure, and the lesson says so wherever it is used.
 *
 * Two parts:
 *  - Codes over GF(2): matrices of 0/1, the Hamming family of length
 *    2^r − 1 (the r = 3 case is the Channel Coding lesson's [7,4] code,
 *    imported from lib/info/coding.js and checked against), toy McEliece
 *    keys G' = S·G·P, encryption with one error, decryption with the
 *    secret, the brute-force attack that needs no secret, Niederreiter's
 *    syndrome form, the Classic McEliece key sizes, and Prange's cost.
 *  - Hashes: a synchronous pure-JS SHA-256 (checked against Node's in the
 *    test), Lamport one-time signatures and the forgery that follows from
 *    signing twice, the Winternitz (WOTS+) chain count, and a Merkle tree
 *    with its authentication path.
 *
 * Every number the chapter, the lab and the quiz quote comes from here and
 * is pinned in CodeHashCryptoChapter.test.jsx and CodeHashLab.test.jsx.
 */
import { seededRng, lnChoose, hammingEncode, hammingDecode } from '../info/coding.js'
import { SIZES } from '../crypto/lwe.js'

export { seededRng }

// ── GF(2) linear algebra ────────────────────────────────────────────────────

/** v·M over GF(2): v has M.length entries, the result M[0].length. */
export function vecMat(v, M) {
  const out = new Array(M[0].length).fill(0)
  for (let i = 0; i < v.length; i += 1) {
    if (!v[i]) continue
    for (let j = 0; j < out.length; j += 1) out[j] ^= M[i][j]
  }
  return out
}

/** A·B over GF(2). */
export const matMul = (A, B) => A.map((row) => vecMat(row, B))

export const identity = (k) => Array.from({ length: k }, (_, i) => Array.from({ length: k }, (_, j) => (i === j ? 1 : 0)))

/** Inverse over GF(2), or null when the matrix is singular. */
export function invert(M) {
  const k = M.length
  const A = M.map((row, i) => [...row, ...identity(k)[i]])
  for (let c = 0; c < k; c += 1) {
    let p = c
    while (p < k && !A[p][c]) p += 1
    if (p === k) return null
    ;[A[c], A[p]] = [A[p], A[c]]
    for (let r = 0; r < k; r += 1) {
      if (r !== c && A[r][c]) A[r] = A[r].map((x, j) => x ^ A[c][j])
    }
  }
  return A.map((row) => row.slice(k))
}

/** Rank over GF(2). */
export function rank(M) {
  const A = M.map((r) => [...r])
  let rk = 0
  for (let c = 0; c < (A[0]?.length ?? 0) && rk < A.length; c += 1) {
    let p = rk
    while (p < A.length && !A[p][c]) p += 1
    if (p === A.length) continue
    ;[A[rk], A[p]] = [A[p], A[rk]]
    for (let r = 0; r < A.length; r += 1) if (r !== rk && A[r][c]) A[r] = A[r].map((x, j) => x ^ A[rk][j])
    rk += 1
  }
  return rk
}

/**
 * Solve x·A = b over GF(2) for x, where A is k × n. Returns x, or null when
 * b is not in the row space of A.
 */
export function solveRowSpace(A, b) {
  const k = A.length
  const n = A[0].length
  // Columns of A are the equations: Σ_i x_i A[i][j] = b[j].
  const rows = Array.from({ length: n }, (_, j) => [...A.map((r) => r[j]), b[j]])
  let rk = 0
  const pivots = []
  for (let c = 0; c < k && rk < n; c += 1) {
    let p = rk
    while (p < n && !rows[p][c]) p += 1
    if (p === n) continue
    ;[rows[rk], rows[p]] = [rows[p], rows[rk]]
    for (let r = 0; r < n; r += 1) if (r !== rk && rows[r][c]) rows[r] = rows[r].map((x, j) => x ^ rows[rk][j])
    pivots.push(c)
    rk += 1
  }
  for (let r = rk; r < n; r += 1) if (rows[r][k]) return null
  const x = new Array(k).fill(0)
  pivots.forEach((c, r) => { x[c] = rows[r][k] })
  return x
}

export const weight = (v) => v.reduce((s, x) => s + x, 0)
export const bits = (str) => [...str].map(Number)
export const str = (v) => v.join('')

// ── the Hamming family ──────────────────────────────────────────────────────

/** Length n = 2^r − 1, dimension k = n − r, one error corrected. */
export const hammingParams = (r) => ({ r, n: 2 ** r - 1, k: 2 ** r - 1 - r })

const isPow2 = (i) => (i & (i - 1)) === 0

/** Data positions 1..n that are not powers of two. */
export const dataPositions = (r) => Array.from({ length: 2 ** r - 1 }, (_, i) => i + 1).filter((i) => !isPow2(i))

/**
 * Encode k data bits into n = 2^r − 1 bits: data at the non-power-of-two
 * positions, parity bit p (a power of two) the XOR of every position with
 * that bit set. For r = 3 this is exactly coding.js hammingEncode.
 */
export function hamEncode(r, data) {
  const { n } = hammingParams(r)
  const w = new Array(n).fill(0)
  dataPositions(r).forEach((pos, i) => { w[pos - 1] = data[i] })
  for (let p = 1; p <= n; p *= 2) {
    let x = 0
    for (let i = 1; i <= n; i += 1) if (i !== p && i & p) x ^= w[i - 1]
    w[p - 1] = x
  }
  return w
}

/** The syndrome as a number: the position of a single flip, or 0. */
export function hamSyndrome(r, word) {
  const { n } = hammingParams(r)
  let s = 0
  for (let p = 1; p <= n; p *= 2) {
    let x = 0
    for (let i = 1; i <= n; i += 1) if (i & p) x ^= word[i - 1]
    if (x) s += p
  }
  return s
}

/** Correct one flip and read the data bits back. */
export function hamDecode(r, word) {
  const s = hamSyndrome(r, word)
  const w = [...word]
  if (s) w[s - 1] ^= 1
  return { syndrome: s, data: dataPositions(r).map((pos) => w[pos - 1]) }
}

/** Generator matrix: row i is the encoding of the i-th unit vector. */
export function hamGenerator(r) {
  const { k } = hammingParams(r)
  return Array.from({ length: k }, (_, i) => hamEncode(r, Array.from({ length: k }, (_, j) => (i === j ? 1 : 0))))
}

/** Parity-check matrix: column i (1-based) is i written in r bits, so H·eᵢ = i. */
export function hamParityCheck(r) {
  const { n } = hammingParams(r)
  return Array.from({ length: r }, (_, b) => Array.from({ length: n }, (_, i) => ((i + 1) >> b) & 1))
}

export { hammingEncode, hammingDecode }

// ── toy McEliece ────────────────────────────────────────────────────────────

/** A random invertible k × k matrix and its inverse, from a seeded generator. */
export function randomInvertible(k, rng) {
  for (;;) {
    const S = Array.from({ length: k }, () => Array.from({ length: k }, () => (rng() < 0.5 ? 1 : 0)))
    const Sinv = invert(S)
    if (Sinv) return { S, Sinv }
  }
}

/** A permutation of 0..n−1 by Fisher-Yates. perm[i] is where bit i goes. */
export function randomPermutation(n, rng) {
  const p = Array.from({ length: n }, (_, i) => i)
  for (let i = n - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1))
    ;[p[i], p[j]] = [p[j], p[i]]
  }
  return p
}

/** v·P: bit i of v moves to position perm[i]. */
export const permute = (v, perm) => { const o = new Array(v.length); v.forEach((x, i) => { o[perm[i]] = x }); return o }
/** v·P⁻¹: undo permute. */
export const unpermute = (v, perm) => perm.map((to) => v[to])

/**
 * Key generation. Private: the Hamming code (r), the scramble S and the
 * permutation P. Public: G' = S·G·P, which looks like a random generator
 * matrix, and t = 1.
 */
export function mcelieceKeygen(r = 3, seed = 1) {
  const rng = seededRng(seed)
  const { n, k } = hammingParams(r)
  const G = hamGenerator(r)
  const { S, Sinv } = randomInvertible(k, rng)
  const perm = randomPermutation(n, rng)
  const SG = matMul(S, G)
  const Gpub = SG.map((row) => permute(row, perm))
  return { r, n, k, t: 1, G, S, Sinv, perm, Gpub }
}

/** c = m·G' + e, with e a single flip at errPos (0-based). */
export function mcelieceEncrypt(Gpub, m, errPos) {
  const c = vecMat(m, Gpub)
  if (errPos != null) c[errPos] ^= 1
  return c
}

/** With the secret: undo P, correct the flip with the Hamming code, undo S. */
export function mcelieceDecrypt(key, c) {
  const cp = unpermute(c, key.perm)
  const { data, syndrome } = hamDecode(key.r, cp)
  return { m: vecMat(data, key.Sinv), mS: data, syndrome, unpermuted: cp }
}

/**
 * Without the secret, for t = 1: try no error, then each of the n
 * positions, and keep the flip that puts the word in the row space of G'.
 * This is why the toy is not secure: n tries break it. Returns the message
 * and how many candidate words were tested.
 */
export function bruteForceAttack(Gpub, c) {
  const tries = [null, ...c.map((_, i) => i)]
  let count = 0
  for (const pos of tries) {
    count += 1
    const w = [...c]
    if (pos != null) w[pos] ^= 1
    const m = solveRowSpace(Gpub, w)
    if (m) return { m, errPos: pos, tries: count }
  }
  return { m: null, errPos: null, tries: count }
}

/** Public key size of the toy as a full k × n matrix, and in systematic form. */
export const toyKeyBits = (r) => { const { n, k } = hammingParams(r); return { full: k * n, systematic: k * (n - k) } }

/**
 * Niederreiter: the ciphertext is the syndrome of the error itself, s = H'·e,
 * and the message is the error pattern. For the toy with t = 1, s is the
 * position of the one flip under the secret code, so it is r bits.
 */
export const niederreiterBits = (r) => r

// ── Classic McEliece ────────────────────────────────────────────────────────

/**
 * The four Classic McEliece parameter sets quoted in the chapter (from the
 * submission's round 4 specification, from memory: check). A binary Goppa
 * code of length n over GF(2^m) corrects t errors and has dimension
 * k = n − m·t. The public key is the k × (n − k) non-identity part of a
 * systematic generator; the ciphertext is an (n − k)-bit syndrome.
 */
export const CLASSIC_MCELIECE = [
  { name: 'mceliece348864', level: 1, n: 3488, m: 12, t: 64 },
  { name: 'mceliece460896', level: 3, n: 4608, m: 13, t: 96 },
  { name: 'mceliece6688128', level: 5, n: 6688, m: 13, t: 128 },
  { name: 'mceliece8192128', level: 5, n: 8192, m: 13, t: 128 },
]

export function mcelieceSizes({ n, m, t }) {
  const k = n - m * t
  return { k, pkBytes: (k * (n - k)) / 8, ctBytes: (n - k) / 8 }
}

/**
 * Prange's information-set decoding: guess k positions free of errors; the
 * chance a guess works is C(n − k, t)/C(n, t), so the expected number of
 * guesses is C(n, t)/C(n − k, t). Returned as log₂. Later algorithms (Stern,
 * BJMM) lower this; Grover roughly halves the exponent.
 */
export const prangeLog2 = (n, k, t) => (lnChoose(n, t) - lnChoose(n - k, t)) / Math.LN2

/** log₂ of the number of weight-t error patterns: the naive search. */
export const patternsLog2 = (n, t) => lnChoose(n, t) / Math.LN2

// ── SHA-256 ─────────────────────────────────────────────────────────────────

const K256 = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]

const rotr = (x, n) => (x >>> n) | (x << (32 - n))

/** SHA-256 of a UTF-8 string, as 64 hex characters. Synchronous, so tests stay simple. */
export function sha256Hex(text) {
  const bytes = [...new TextEncoder().encode(String(text))]
  const bitLen = bytes.length * 8
  bytes.push(0x80)
  while (bytes.length % 64 !== 56) bytes.push(0)
  for (let i = 7; i >= 0; i -= 1) bytes.push(i >= 4 ? 0 : (bitLen >>> (8 * i)) & 0xff)
  const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]
  const w = new Array(64)
  for (let off = 0; off < bytes.length; off += 64) {
    for (let i = 0; i < 16; i += 1) {
      w[i] = (bytes[off + 4 * i] << 24) | (bytes[off + 4 * i + 1] << 16) | (bytes[off + 4 * i + 2] << 8) | bytes[off + 4 * i + 3]
    }
    for (let i = 16; i < 64; i += 1) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3)
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10)
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0
    }
    let [a, b, c, d, e, f, g, h] = H
    for (let i = 0; i < 64; i += 1) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)
      const ch = (e & f) ^ (~e & g)
      const t1 = (h + S1 + ch + K256[i] + w[i]) | 0
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)
      const maj = (a & b) ^ (a & c) ^ (b & c)
      const t2 = (S0 + maj) | 0
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0
    }
    H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0
    H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0
  }
  return H.map((x) => (x >>> 0).toString(16).padStart(8, '0')).join('')
}

/** The first `b` bits of SHA-256(text), as 0/1. The toy signs these. */
export function digestBits(text, b = 8) {
  const hex = sha256Hex(text)
  const out = []
  for (let i = 0; out.length < b; i += 1) {
    const nib = parseInt(hex[i], 16)
    for (let j = 3; j >= 0 && out.length < b; j -= 1) out.push((nib >> j) & 1)
  }
  return out
}

/** Short display form of a hash: the first 8 hex characters. */
export const short = (hex) => hex.slice(0, 8)

// ── Lamport one-time signatures ─────────────────────────────────────────────

export const TOY_BITS = 8

/**
 * Two secrets per signed bit, sk[i][0] and sk[i][1], each 16 random hex
 * characters from a seeded generator; the public key is their hashes.
 */
export function lamportKeygen(seed = 1, b = TOY_BITS) {
  const rng = seededRng(seed)
  const secret = () => Array.from({ length: 16 }, () => Math.floor(rng() * 16).toString(16)).join('')
  const sk = Array.from({ length: b }, () => [secret(), secret()])
  const pk = sk.map(([s0, s1]) => [sha256Hex(s0), sha256Hex(s1)])
  return { b, sk, pk }
}

/** Reveal, for each digest bit, the secret matching it. */
export function lamportSign(key, msg) {
  const d = digestBits(msg, key.b)
  return { digest: d, sig: d.map((bit, i) => key.sk[i][bit]) }
}

/** Hash each revealed secret and compare with the public half it names. */
export function lamportVerify(pk, msg, sig) {
  const d = digestBits(msg, pk.length)
  return sig.length === pk.length && d.every((bit, i) => sha256Hex(sig[i]) === pk[i][bit])
}

/** What signing these messages has revealed: known[i][bit] is the secret or null. */
export function revealed(key, msgs) {
  const known = Array.from({ length: key.b }, () => [null, null])
  for (const m of msgs) {
    lamportSign(key, m).digest.forEach((bit, i) => { known[i][bit] = key.sk[i][bit] })
  }
  return known
}

/** Fraction of all digests an attacker can now sign: 2^(both − b). */
export function forgeableFraction(known) {
  const both = known.filter(([a, b]) => a && b).length
  return 2 ** (both - known.length)
}

/**
 * Forge: walk candidate messages `${prefix}${i}` and sign the first whose
 * every digest bit has a known secret, using only what was revealed.
 */
export function forge(known, prefix = 'Pay Mallory ', skip = [], limit = 10000) {
  for (let i = 1; i <= limit; i += 1) {
    const msg = `${prefix}${i}`
    if (skip.includes(msg)) continue
    const d = digestBits(msg, known.length)
    if (d.every((bit, j) => known[j][bit])) return { msg, tries: i, sig: d.map((bit, j) => known[j][bit]) }
  }
  return null
}

/**
 * After s signatures with the same key, a digest position stays constrained
 * (only one of its two secrets known) with probability 2^(1 − s), so the
 * expected number of constrained positions is b · 2^(1 − s). A forger must
 * match those bits: about 2^(b · 2^(1 − s)) tries. With b = 256: 128 after
 * two signatures, 32 after four, 8 after six.
 */
export const constrainedAfter = (b, s) => (s <= 0 ? b : b * 2 ** (1 - s))

/** A real Lamport signature over a 256-bit hash with 32-byte secrets. */
export const lamportSizes = (digestBitsN = 256, nBytes = 32) => ({ sigBytes: digestBitsN * nBytes, pkBytes: 2 * digestBitsN * nBytes })

// ── Winternitz chains (WOTS+) ───────────────────────────────────────────────

/**
 * WOTS+ with n-byte hashes and Winternitz parameter w (RFC 8391, FIPS 205):
 * the message is cut into len1 digits of log₂ w bits, a checksum adds len2
 * digits, and each digit sets how far along a hash chain of length w − 1
 * the signature reveals. Signature: len × n bytes.
 */
export function wotsParams(w, nBytes = 32) {
  const lg = Math.log2(w)
  const len1 = Math.ceil((8 * nBytes) / lg)
  const len2 = Math.floor(Math.log2(len1 * (w - 1)) / lg) + 1
  const len = len1 + len2
  return { w, len1, len2, len, sigBytes: len * nBytes, keygenHashes: len * (w - 1), signHashesAvg: (len * (w - 1)) / 2 }
}

/** Apply the hash `steps` times. */
export function chain(x, steps) {
  let v = x
  for (let i = 0; i < steps; i += 1) v = sha256Hex(v)
  return v
}

// ── Merkle trees ────────────────────────────────────────────────────────────

/** The toy leaves: hashes of 2^h one-time public keys. */
export const toyLeaves = (h) => Array.from({ length: 2 ** h }, (_, i) => sha256Hex(`one-time public key ${i}`))

/** Every level of the tree, leaves first; each parent hashes its two children. */
export function merkleLevels(leaves) {
  const levels = [leaves]
  while (levels[levels.length - 1].length > 1) {
    const prev = levels[levels.length - 1]
    const next = []
    for (let i = 0; i < prev.length; i += 2) next.push(sha256Hex(prev[i] + prev[i + 1]))
    levels.push(next)
  }
  return levels
}

export const merkleRoot = (leaves) => merkleLevels(leaves).at(-1)[0]

/** The h siblings needed to climb from leaf i to the root. */
export function authPath(leaves, i) {
  const levels = merkleLevels(leaves)
  const path = []
  let idx = i
  for (let l = 0; l < levels.length - 1; l += 1) {
    path.push(levels[l][idx ^ 1])
    idx >>= 1
  }
  return path
}

/** Climb with the path and compare with the root. */
export function verifyPath(leaf, i, path, root) {
  let v = leaf
  let idx = i
  for (const sib of path) {
    v = idx & 1 ? sha256Hex(sib + v) : sha256Hex(v + sib)
    idx >>= 1
  }
  return v === root
}

/**
 * A simple stateful scheme: WOTS+ under a Merkle tree of height h. The
 * signature is one WOTS+ signature, h path hashes and a 4-byte leaf index.
 * This is our own count for the chapter, close in shape to XMSS and LMS but
 * not either standard's exact encoding.
 */
export function merkleSchemeSizes(h, w = 16, nBytes = 32) {
  const ots = wotsParams(w, nBytes).sigBytes
  return { signatures: 2 ** h, pathBytes: h * nBytes, sigBytes: ots + h * nBytes + 4, pkBytes: nBytes }
}

/** The SLH-DSA-SHA2-128s signature size the Post-Quantum Cryptography lesson quotes. */
export const SLH_128S_SIG = SIZES.sig.find((x) => x.id === 'slhdsa-sig').bytes

/**
 * SLH-DSA (FIPS 205, August 2024) parameter sets: public key and signature
 * bytes. The 128s signature is read from lib/crypto/lwe.js so the two
 * lessons cannot disagree; the rest are from memory: check against FIPS 205.
 */
export const SLH_DSA = [
  { name: 'SLH-DSA-SHA2-128s', pkBytes: 32, sigBytes: SLH_128S_SIG },
  { name: 'SLH-DSA-SHA2-128f', pkBytes: 32, sigBytes: 17088 },
  { name: 'SLH-DSA-SHA2-192s', pkBytes: 48, sigBytes: 16224 },
  { name: 'SLH-DSA-SHA2-192f', pkBytes: 48, sigBytes: 35664 },
  { name: 'SLH-DSA-SHA2-256s', pkBytes: 64, sigBytes: 29792 },
  { name: 'SLH-DSA-SHA2-256f', pkBytes: 64, sigBytes: 49856 },
]

/** Format a byte count the way the chapter prints it. */
export const fmtBytes = (b) => `${Math.round(b).toLocaleString('en-US')} bytes`

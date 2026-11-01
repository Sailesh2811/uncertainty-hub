/**
 * Channel Coding: the teaching module behind the QTM 04 lesson on Shannon's
 * two coding theorems (AICTE syllabus line: "Noiseless channel encoding;
 * noisy channel encoding").
 *
 * Source side: entropy in bits, the Kraft sum of a set of codeword lengths,
 * Huffman codes with a fixed tie rule, and the typical set of n biased coin
 * flips counted exactly with binomial coefficients. Channel side: the binary
 * symmetric channel (BSC, each bit flipped with probability p) and the
 * binary erasure channel (BEC, each bit lost with probability ε), the mutual
 * information of a BSC for any input bias, the two capacities, the
 * repetition code with majority vote, and the Hamming [7,4] code with the
 * parity bits at positions 1, 2 and 4, so a syndrome reads as the position of
 * the flipped bit in binary.
 *
 * Every number the chapter, its figures, the lab and the quiz quote comes
 * from here, and ChannelCodingChapter.test.jsx / ChannelCodingLab.test.jsx
 * pin them. Shots use seededRng, so the same seed gives the same run.
 */
import { seededRng } from '../quantum/densityMatrix.js'

export { seededRng }

// ── entropy ─────────────────────────────────────────────────────────────────

export const log2 = (x) => Math.log(x) / Math.LN2

/** H(X) = −Σ p log2 p in bits; terms with p = 0 add nothing. */
export function entropy(probs) {
  return probs.reduce((s, p) => (p > 0 ? s - p * log2(p) : s), 0)
}

/** The binary entropy h(p) = −p log2 p − (1 − p) log2 (1 − p). */
export const h2 = (p) => entropy([p, 1 - p])

// ── source codes ────────────────────────────────────────────────────────────

/** Σ 2^(−l) over the codeword lengths. A prefix code exists iff this is ≤ 1. */
export const kraftSum = (lengths) => lengths.reduce((s, l) => s + 2 ** -l, 0)

/** Average codeword length Σ p l. */
export const averageLength = (probs, lengths) => probs.reduce((s, p, i) => s + p * lengths[i], 0)

/** True when no codeword is the start of another. */
export function isPrefixFree(words) {
  for (let i = 0; i < words.length; i += 1) {
    for (let j = 0; j < words.length; j += 1) {
      if (i !== j && words[j].startsWith(words[i])) return false
    }
  }
  return true
}

/**
 * Huffman's code. Repeatedly merge the two least likely nodes; the merged
 * node gets a 0 on the more likely branch and a 1 on the other. Ties are
 * broken by creation order, older first, so the result is the same on every
 * run. Returns the codewords in input order, their lengths, and the merges
 * in order (for the tree figure).
 */
export function huffman(probs) {
  if (probs.length === 1) return { words: ['0'], lengths: [1], merges: [] }
  let nodes = probs.map((p, i) => ({ p, leaves: [i], id: i }))
  const words = probs.map(() => '')
  const merges = []
  let next = probs.length
  while (nodes.length > 1) {
    nodes = [...nodes].sort((a, b) => a.p - b.p || a.id - b.id)
    const [lo, hi] = nodes
    // The more likely of the two takes 0.
    const [zero, one] = hi.p > lo.p ? [hi, lo] : [lo, hi]
    for (const i of zero.leaves) words[i] = `0${words[i]}`
    for (const i of one.leaves) words[i] = `1${words[i]}`
    const merged = { p: lo.p + hi.p, leaves: [...zero.leaves, ...one.leaves], id: next }
    merges.push({ a: zero.p, b: one.p, p: merged.p })
    next += 1
    nodes = [merged, ...nodes.slice(2)]
  }
  return { words, lengths: words.map((w) => w.length), merges }
}

/** The distributions the figures and the lab share. */
export const SOURCES = {
  dyadic: { label: 'Dyadic', symbols: ['A', 'B', 'C', 'D'], p: [0.5, 0.25, 0.125, 0.125] },
  skewed: { label: 'Skewed', symbols: ['A', 'B', 'C', 'D'], p: [0.4, 0.3, 0.2, 0.1] },
  uniform: { label: 'Uniform', symbols: ['A', 'B', 'C', 'D'], p: [0.25, 0.25, 0.25, 0.25] },
  peaked: { label: 'Peaked', symbols: ['A', 'B', 'C', 'D'], p: [0.85, 0.05, 0.05, 0.05] },
}

// ── typical sequences ───────────────────────────────────────────────────────

/** ln C(n, k) via ln Γ sums, exact enough for n up to a few thousand. */
export function lnChoose(n, k) {
  if (k < 0 || k > n) return -Infinity
  let s = 0
  const m = Math.min(k, n - k)
  for (let i = 1; i <= m; i += 1) s += Math.log(n - m + i) - Math.log(i)
  return s
}

export const choose = (n, k) => Math.round(Math.exp(lnChoose(n, k)))

/**
 * The typical set of n flips of a coin with P(1) = p: strings whose
 * −(1/n) log2 P(string) is within ε of h(p). Strings with the same number of
 * ones k have the same probability, so the set is a union of whole k-shells.
 * Returns the k range, log2 of the number of typical strings, their total
 * probability, and n h(p) for comparison.
 */
export function typicalSet(n, p, eps) {
  const H = h2(p)
  let lnCount = -Infinity
  let prob = 0
  let kMin = null
  let kMax = null
  for (let k = 0; k <= n; k += 1) {
    const log2P = k * log2(p) + (n - k) * log2(1 - p)
    if (Math.abs(-log2P / n - H) <= eps + 1e-12) {
      const lc = lnChoose(n, k)
      lnCount = lnCount === -Infinity ? lc : Math.max(lnCount, lc) + Math.log1p(Math.exp(-Math.abs(lnCount - lc)))
      prob += Math.exp(lc + log2P * Math.LN2)
      if (kMin === null) kMin = k
      kMax = k
    }
  }
  return { kMin, kMax, log2Count: lnCount / Math.LN2, prob, nH: n * H }
}

/** The probability that n flips land with k ones: C(n, k) p^k (1 − p)^(n − k). */
export const binomial = (n, k, p) => Math.exp(lnChoose(n, k) + k * Math.log(p) + (n - k) * Math.log(1 - p))

// ── channels ────────────────────────────────────────────────────────────────

/** Capacity of the binary symmetric channel, in bits per use. */
export const bscCapacity = (p) => 1 - h2(p)

/** Capacity of the binary erasure channel, in bits per use. */
export const becCapacity = (eps) => 1 - eps

/**
 * I(X;Y) for a BSC with flip probability p when the input is 1 with
 * probability q. Y is 1 with probability q(1 − p) + (1 − q)p, and
 * I = H(Y) − H(Y|X) = h(P(Y = 1)) − h(p).
 */
export function bscMutualInfo(q, p) {
  const y1 = q * (1 - p) + (1 - q) * p
  return { y1, HY: h2(y1), HYgX: h2(p), I: h2(y1) - h2(p) }
}

/** I(X;Y) for a BEC with erasure probability ε and input bias q: (1 − ε) h(q). */
export const becMutualInfo = (q, eps) => (1 - eps) * h2(q)

/** The smallest flip probability on (0, ½] at which a rate R equals the BSC capacity. */
export function pForCapacity(R) {
  let lo = 0
  let hi = 0.5
  for (let i = 0; i < 80; i += 1) {
    const mid = (lo + hi) / 2
    if (bscCapacity(mid) > R) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}

// ── repetition codes ────────────────────────────────────────────────────────

/**
 * Probability that majority vote decodes a repetition code of odd length n
 * wrongly on a BSC: more than half of the n copies flipped.
 */
export function repetitionError(n, p) {
  let s = 0
  for (let k = (n + 1) / 2; k <= n; k += 1) s += binomial(n, k, p)
  return s
}

// ── the Hamming [7,4] code ──────────────────────────────────────────────────

/**
 * Positions 1 to 7. Parity bits sit at 1, 2 and 4, data bits d1..d4 at
 * 3, 5, 6 and 7. Parity bit 2^j checks every position whose binary form has
 * bit j set, so the three checks of a word with one flip spell its position.
 */
export const DATA_POS = [3, 5, 6, 7]
export const PARITY_POS = [1, 2, 4]

/** The positions parity bit `pb` (1, 2 or 4) checks. */
export const checkedBy = (pb) => [1, 2, 3, 4, 5, 6, 7].filter((i) => i & pb)

/** Encode four data bits (array of 0/1) into a 7-bit word, positions 1 to 7. */
export function hammingEncode(data) {
  const w = [0, 0, 0, 0, 0, 0, 0]
  DATA_POS.forEach((pos, i) => { w[pos - 1] = data[i] })
  for (const pb of PARITY_POS) {
    w[pb - 1] = checkedBy(pb).filter((i) => i !== pb).reduce((s, i) => s ^ w[i - 1], 0)
  }
  return w
}

/** The three parity checks, as the number s4 s2 s1 in binary (0 means no error seen). */
export function hammingSyndrome(word) {
  return PARITY_POS.reduce((s, pb) => s + pb * checkedBy(pb).reduce((x, i) => x ^ word[i - 1], 0), 0)
}

/** Flip the bit the syndrome names, then read off the data bits. */
export function hammingDecode(word) {
  const s = hammingSyndrome(word)
  const w = [...word]
  if (s) w[s - 1] ^= 1
  return { syndrome: s, corrected: w, data: DATA_POS.map((pos) => w[pos - 1]) }
}

export const bitsOf = (str) => [...str].map(Number)
export const strOf = (bits) => bits.join('')

/** Probability a Hamming block is decoded wrongly: two or more of its seven bits flipped. */
export const hammingBlockError = (p) => 1 - (1 - p) ** 7 - 7 * p * (1 - p) ** 6

/**
 * The exact data-bit error rate after Hamming decoding on a BSC, from all
 * 128 error patterns (the code is linear, so the all-zero word stands for
 * every word).
 */
export function hammingBitError(p) {
  let s = 0
  for (let e = 0; e < 128; e += 1) {
    const err = [0, 1, 2, 3, 4, 5, 6].map((i) => (e >> i) & 1)
    const k = err.reduce((a, b) => a + b, 0)
    const wrong = hammingDecode(err).data.reduce((a, b) => a + b, 0)
    s += (p ** k) * ((1 - p) ** (7 - k)) * wrong / 4
  }
  return s
}

// ── simulation ──────────────────────────────────────────────────────────────

/** The codes the lab compares: rate and the exact decoded bit error rate. */
export const CODES = {
  raw: { label: 'No code', rate: 1, ber: (p) => p },
  rep3: { label: 'Repetition 3', rate: 1 / 3, ber: (p) => repetitionError(3, p) },
  hamming: { label: 'Hamming [7,4]', rate: 4 / 7, ber: hammingBitError },
}

/**
 * Send `nBits` random data bits through a BSC with flip probability p,
 * encoded with each code, and count the data bits that come out wrong.
 * One generator per code, seeded from `seed`, so a code's count does not
 * change when another code is added.
 */
export function simulateCodes(p, nBits, seed) {
  const out = {}
  const run = (key, offset, send) => {
    const rng = seededRng(seed * 7919 + offset)
    const flip = (b) => (rng() < p ? b ^ 1 : b)
    let errors = 0
    let uses = 0
    let i = 0
    while (i < nBits) {
      const r = send(rng, flip)
      errors += r.errors
      uses += r.uses
      i += r.bits
    }
    out[key] = { errors, bits: i, uses, ber: errors / i }
  }
  run('raw', 1, (rng, flip) => {
    const b = rng() < 0.5 ? 1 : 0
    return { errors: flip(b) !== b ? 1 : 0, uses: 1, bits: 1 }
  })
  run('rep3', 2, (rng, flip) => {
    const b = rng() < 0.5 ? 1 : 0
    const got = flip(b) + flip(b) + flip(b)
    return { errors: (got >= 2 ? 1 : 0) !== b ? 1 : 0, uses: 3, bits: 1 }
  })
  run('hamming', 3, (rng, flip) => {
    const d = [0, 1, 2, 3].map(() => (rng() < 0.5 ? 1 : 0))
    const recv = hammingEncode(d).map(flip)
    const back = hammingDecode(recv).data
    return { errors: back.reduce((s, b, i) => s + (b !== d[i] ? 1 : 0), 0), uses: 7, bits: 4 }
  })
  return out
}

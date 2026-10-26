/**
 * QKD in practice: the classical half of a key exchange, and the photons.
 *
 * Everything the "From Raw Bits to a Secret Key" chapter and the key pipeline
 * lab quote comes from here:
 *
 *  - Cascade (Brassard and Salvail 1993), run for real on small seeded keys:
 *    block parities, BINARY, shuffled later passes with doubled blocks, and
 *    the cascade back into earlier passes. Every parity Alice announces is
 *    counted, because each one is a bit Eve reads.
 *  - Privacy amplification with a random Toeplitz matrix over GF(2), and the
 *    leftover hash lemma's length rule.
 *  - Secret fractions: asymptotic 1 − h(Q) − f h(Q), and a simplified finite
 *    key bound with a Hoeffding term on the sampled phase error (the tight
 *    treatment is Tomamichel, Lim, Gisin and Renner 2012).
 *  - Weak laser pulses: Poisson photon numbers; the GLLP rate without decoys
 *    and the asymptotic decoy rate of Lo, Ma and Chen 2005, with the GYS
 *    experiment's parameters, optimised over the mean photon number μ.
 */
import { binaryEntropy } from './bb84.js'
import { seededRng } from './densityMatrix.js'

export const h = binaryEntropy

// ── keys with a known error pattern ────────────────────────────────────────

/** A random permutation of 0..n−1 (Fisher-Yates). */
export function shuffled(n, rng) {
  const a = Array.from({ length: n }, (_, i) => i)
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    const t = a[i]
    a[i] = a[j]
    a[j] = t
  }
  return a
}

/**
 * Alice's n random bits and Bob's copy with exactly round(Q n) of them
 * flipped, at seeded random positions, so the error rate is exactly Q.
 */
export function noisyPair(n, q, seed = 1) {
  const rng = seededRng(seed)
  const alice = Array.from({ length: n }, () => (rng() < 0.5 ? 1 : 0))
  const bob = alice.slice()
  const errors = Math.round(q * n)
  const order = shuffled(n, rng)
  for (let i = 0; i < errors; i++) bob[order[i]] ^= 1
  return { alice, bob, errors }
}

export const countErrors = (a, b) => a.reduce((s, x, i) => s + (x !== b[i] ? 1 : 0), 0)

// ── Cascade ────────────────────────────────────────────────────────────────

/** First-pass block size: about 0.73/Q, so a block holds about 0.73 errors. */
export function cascadeBlockSize(q) {
  return Math.max(2, Math.round(0.73 / Math.max(q, 1e-6)))
}

/** Parities BINARY reveals in a block of k bits: ⌈log2 k⌉. */
export const binaryCost = (k) => Math.ceil(Math.log2(Math.max(k, 1)))

/**
 * Run Cascade on Bob's key against Alice's.
 *
 * Pass p uses blocks of k1·2^p bits, over the identity order in pass 1 and a
 * fresh seeded shuffle after that. In each pass Alice announces the parity
 * of every block (one leaked bit each). Every block whose parity disagrees
 * holds an odd number of errors, and BINARY halves it, one announced parity
 * per halving, until one wrong bit is left, which Bob flips. Flipping a bit
 * changes the parity of the block holding it in every earlier pass, which
 * was even, so those blocks are now odd and BINARY runs on them too: the
 * cascade. Their block parities were already announced, so reopening one
 * costs only its BINARY parities.
 *
 * `trace: true` records each step for the figure.
 */
export function runCascade(alice, bob, q, { passes = 4, seed = 7, trace = false } = {}) {
  const n = alice.length
  const b = bob.slice()
  const rng = seededRng(seed)
  const k1 = cascadeBlockSize(q)
  const perms = []
  const where = [] // where[p][index] = position of that bit in pass p's order
  const sizes = []
  const log = []
  const events = []
  let leaked = 0

  const blockOf = (p, index) => Math.floor(where[p][index] / sizes[p])
  const span = (p, blk) => [blk * sizes[p], Math.min(n, (blk + 1) * sizes[p])]
  const parity = (key, p, lo, hi) => {
    let s = 0
    for (let i = lo; i < hi; i++) s ^= key[perms[p][i]]
    return s
  }
  const odd = (p, blk) => {
    const [lo, hi] = span(p, blk)
    return parity(alice, p, lo, hi) !== parity(b, p, lo, hi)
  }

  // BINARY on block blk of pass p: returns the index of one wrong bit.
  const binary = (p, blk, stat) => {
    let [lo, hi] = span(p, blk)
    while (hi - lo > 1) {
      const mid = lo + Math.ceil((hi - lo) / 2)
      leaked += 1
      stat.binaryParities += 1
      if (trace) events.push({ kind: 'half', pass: p, positions: perms[p].slice(lo, mid) })
      if (parity(alice, p, lo, mid) !== parity(b, p, lo, mid)) hi = mid
      else lo = mid
    }
    return perms[p][lo]
  }

  for (let p = 0; p < passes; p++) {
    const k = Math.min(n, k1 * 2 ** p)
    sizes.push(k)
    const perm = p === 0 ? Array.from({ length: n }, (_, i) => i) : shuffled(n, rng)
    perms.push(perm)
    const inv = new Array(n)
    perm.forEach((idx, pos) => { inv[idx] = pos })
    where.push(inv)

    const blocks = Math.ceil(n / k)
    const stat = { pass: p + 1, blockSize: k, blocks, blockParities: blocks, binaryParities: 0, fixed: 0, reopened: 0 }
    leaked += blocks
    const queue = []
    for (let blk = 0; blk < blocks; blk++) {
      const isOdd = odd(p, blk)
      if (trace) events.push({ kind: 'block', pass: p, block: blk, positions: perm.slice(...span(p, blk)), odd: isOdd })
      if (isOdd) queue.push([p, blk])
    }
    while (queue.length) {
      // Smallest blocks first: earlier passes have the smaller blocks.
      queue.sort((x, y) => x[0] - y[0])
      const [pp, blk] = queue.shift()
      if (!odd(pp, blk)) continue
      if (pp !== p) stat.reopened += 1
      const j = binary(pp, blk, stat)
      b[j] ^= 1
      stat.fixed += 1
      if (trace) events.push({ kind: 'fix', pass: pp, index: j, cascade: pp !== p })
      for (let r = 0; r <= p; r++) {
        if (r === pp) continue
        queue.push([r, blockOf(r, j)])
      }
    }
    stat.errorsLeft = countErrors(alice, b)
    log.push(stat)
  }

  return { corrected: b, leaked, passes: log, errorsLeft: countErrors(alice, b), k1, events }
}

/** Cascade's efficiency on one run: leaked / (n h(Q)). 1 is the Shannon limit. */
export function cascadeEfficiency(n, q, { seed = 1, passes = 4 } = {}) {
  const { alice, bob } = noisyPair(n, q, seed)
  const run = runCascade(alice, bob, q, { passes, seed: seed + 1000 })
  return { ...run, n, f: run.leaked / (n * h(q)) }
}

/** Cascade's measured efficiency at Q = 3%, n = 10,000, five seeds (pinned in the test). */
export const F_CASCADE = 1.16

/** Mean efficiency over several seeds. */
export function meanEfficiency(n, q, seeds = [1, 2, 3, 4, 5]) {
  const runs = seeds.map((s) => cascadeEfficiency(n, q, { seed: s }))
  return {
    f: runs.reduce((t, r) => t + r.f, 0) / runs.length,
    leaked: runs.reduce((t, r) => t + r.leaked, 0) / runs.length,
    errorsLeft: runs.reduce((t, r) => t + r.errorsLeft, 0),
  }
}

// ── privacy amplification ──────────────────────────────────────────────────

/** n + m − 1 seeded random bits: the first column and row of a Toeplitz matrix. */
export function toeplitzSeed(n, m, seed = 1) {
  const rng = seededRng(seed)
  return Array.from({ length: n + m - 1 }, () => (rng() < 0.5 ? 1 : 0))
}

/** Entry (i, j) of the m × n Toeplitz matrix: constant along each diagonal. */
export const toeplitzEntry = (s, n, i, j) => s[i - j + n - 1]

/**
 * y = T x over GF(2), with T the m × n Toeplitz matrix of seed s. `rows`
 * computes only the first few output bits, for display.
 */
export function toeplitzHash(x, m, s, rows = m) {
  const n = x.length
  const out = []
  for (let i = 0; i < Math.min(m, rows); i++) {
    let bit = 0
    for (let j = 0; j < n; j++) if (x[j]) bit ^= s[i - j + n - 1]
    out.push(bit)
  }
  return out
}

/** Leftover hash lemma: bits extractable from H_min bits of min-entropy. */
export const extractableBits = (hmin, eps) => Math.max(0, Math.floor(hmin - 2 * Math.log2(1 / eps)))

/** Asymptotic secret fraction with reconciliation efficiency f. */
export const secretFractionF = (q, f = 1) => 1 - h(q) - f * h(q)

/** Hoeffding margin on an error rate estimated from k sampled bits. */
export const hoeffdingDelta = (k, eps) => Math.sqrt(Math.log(1 / eps) / (2 * k))

/**
 * Final key length of one block, every subtraction listed (a simplified
 * bound; see Tomamichel, Lim, Gisin and Renner 2012 for the tight one).
 *
 *   ℓ = n − n h(Q + δ) − leakEC − log2(1/ε) − 2 log2(1/ε)
 *
 * n h(Q + δ) is Eve's information from the phase errors, bounded above using
 * k sampled bits; leakEC is what reconciliation announced; log2(1/ε) pays for
 * the hash that checks the two keys now agree; 2 log2(1/ε) is the leftover
 * hash lemma's price for being ε close to uniform.
 */
export function finiteKeyLength({ n, q, leak, k = n, eps = 1e-10 }) {
  const delta = hoeffdingDelta(k, eps)
  const qPhase = Math.min(0.5, q + delta)
  const phase = n * h(qPhase)
  const verify = Math.log2(1 / eps)
  const pa = 2 * Math.log2(1 / eps)
  const raw = n - phase - leak - verify - pa
  return { n, delta, qPhase, phase, leak, verify, pa, raw, length: Math.max(0, Math.floor(raw)) }
}

/** Secret fraction ℓ/n at block size n, with leak f n h(Q) and k = n test bits. */
export function finiteFraction(n, q, { f = F_CASCADE, eps = 1e-10 } = {}) {
  const { raw } = finiteKeyLength({ n, q, leak: f * n * h(q), k: n, eps })
  return Math.max(0, raw / n)
}

/** Smallest block size that yields any key, by bisection on log n. */
export function minimumBlock(q, opts = {}) {
  let lo = 10
  let hi = 1e12
  if (finiteFraction(hi, q, opts) <= 0) return Infinity
  for (let i = 0; i < 200; i++) {
    const mid = Math.sqrt(lo * hi)
    if (finiteFraction(mid, q, opts) > 0) hi = mid
    else lo = mid
  }
  return Math.ceil(hi)
}

// ── weak laser pulses ──────────────────────────────────────────────────────

function factorial(n) {
  let f = 1
  for (let i = 2; i <= n; i++) f *= i
  return f
}

/** Poisson P(n) = e^−μ μ^n / n!. */
export const poisson = (mu, n) => Math.exp(-mu) * mu ** n / factorial(n)
export const multiPhoton = (mu) => 1 - Math.exp(-mu) * (1 + mu)

/** Parameters of the GYS experiment (Gobby, Yuan and Shields 2004) as used by Lo, Ma and Chen 2005. */
export const GYS = { alpha: 0.21, etaBob: 0.045, y0: 1.7e-6, ed: 0.033, f: 1.22, q: 0.5, e0: 0.5 }

/** Overall transmittance: fibre loss 10^(−αL/10) times Bob's detection efficiency. */
export const transmittance = (L, p = GYS) => 10 ** (-p.alpha * L / 10) * p.etaBob

/** What Alice and Bob measure for signal intensity μ: gain Q_μ and error rate E_μ. */
export function linkObservables(L, mu, p = GYS) {
  const eta = transmittance(L, p)
  const click = 1 - Math.exp(-eta * mu)
  const Q = p.y0 + click
  const E = (p.e0 * p.y0 + p.ed * click) / Q
  return { eta, Q, E }
}

/** Single-photon yield, error and gain of the decoy method (infinitely many decoys). */
export function singlePhoton(L, mu, p = GYS) {
  const eta = transmittance(L, p)
  const Y1 = p.y0 + eta
  const e1 = (p.e0 * p.y0 + p.ed * eta) / Y1
  return { Y1, e1, Q1: Y1 * mu * Math.exp(-mu) }
}

/** Decoy-state key rate per pulse: R = q{−Q_μ f h(E_μ) + Q1[1 − h(e1)]}. */
export function decoyRate(L, mu, p = GYS) {
  const { Q, E } = linkObservables(L, mu, p)
  const { Q1, e1 } = singlePhoton(L, mu, p)
  return p.q * (-Q * p.f * h(E) + Q1 * (1 - h(e1)))
}

/** GLLP without decoys: assume every multi-photon pulse was detected and is known to Eve. */
export function gllpRate(L, mu, p = GYS) {
  const { Q, E } = linkObservables(L, mu, p)
  const delta = multiPhoton(mu) / Q
  // Δ ≥ 1: multi-photon pulses alone could account for every click, so no
  // detection is safe; Δ near 1 can push the corrected error past ½.
  if (delta >= 1) return p.q * (-Q * p.f * h(E))
  const eTilde = E / (1 - delta)
  if (eTilde >= 0.5) return p.q * (-Q * p.f * h(E))
  return p.q * (-Q * p.f * h(E) + Q * (1 - delta) * (1 - h(eTilde)))
}

export const rateOf = (decoy) => (decoy ? decoyRate : gllpRate)

/** The μ that maximises the rate at distance L: log grid, then golden section. */
export function optimalMu(L, decoy, p = GYS) {
  const R = rateOf(decoy)
  const lo = Math.log(1e-6)
  const hi = Math.log(1.5)
  let best = lo
  let bestR = -Infinity
  const N = 300
  for (let i = 0; i <= N; i++) {
    const x = lo + ((hi - lo) * i) / N
    const r = R(L, Math.exp(x), p)
    if (r > bestR) { bestR = r; best = x }
  }
  let a = Math.max(lo, best - (hi - lo) / N)
  let b = Math.min(hi, best + (hi - lo) / N)
  const g = (Math.sqrt(5) - 1) / 2
  for (let i = 0; i < 80; i++) {
    const c = b - g * (b - a)
    const d = a + g * (b - a)
    if (R(L, Math.exp(c), p) > R(L, Math.exp(d), p)) b = d
    else a = c
  }
  const mu = Math.exp((a + b) / 2)
  return { mu, rate: R(L, mu, p) }
}

/** The longest distance with a positive rate at the optimal μ, by bisection. */
export function maxDistance(decoy, p = GYS) {
  let lo = 0
  let hi = 400
  if (optimalMu(lo, decoy, p).rate <= 0) return 0
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2
    if (optimalMu(mid, decoy, p).rate > 0) lo = mid
    else hi = mid
  }
  return lo
}

const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' }

/** 2.23 × 10⁻⁴, for rates that span orders of magnitude. */
export function formatSci(x, digits = 2) {
  if (!Number.isFinite(x) || x === 0) return '0'
  let e = Math.floor(Math.log10(Math.abs(x)))
  let m = Number((Math.abs(x) / 10 ** e).toFixed(digits))
  if (m >= 10) { m /= 10; e += 1 }
  const exp = String(e).split('').map((c) => SUP[c]).join('')
  return `${x < 0 ? '−' : ''}${m.toFixed(digits)} × 10${exp}`
}

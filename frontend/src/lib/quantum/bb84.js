// BB84 key distribution, one qubit at a time.
//
// Conventions, shared with the project's code track
// (backend/content/projects/bb84-quantum-key-distribution.json):
//   - two bases: 'Z' (written +, states |0> and |1>) and 'X' (written ×,
//     states |+> and |->);
//   - Alice prepares bit b in basis B as X^b, then H if B = 'X';
//   - a measurement in basis 'X' is H then a standard measurement;
//   - Eve (intercept-resend) measures in her own random basis and re-sends
//     the state her result names, in her basis;
//   - channel noise flips Bob's recorded bit with probability `noise`.
//
// The qubit is carried as two real amplitudes. Only Z, X and H act on it, so
// real numbers are enough, and a measurement is the Born rule on those
// amplitudes rather than a table of "match gives the bit, mismatch is random".

export const BASES = ['Z', 'X']
const S = Math.SQRT1_2

/** H on a real single-qubit state. */
const hadamard = ([a, b]) => [S * (a + b), S * (a - b)]

/** The state Alice (or Eve, re-sending) puts on the channel. */
export function prepare(bit, basis) {
  const s = bit ? [0, 1] : [1, 0]
  return basis === 'X' ? hadamard(s) : s
}

/** Measure in a basis: P(0) is the squared amplitude after the basis change. */
export function measure(state, basis, rng = Math.random) {
  const s = basis === 'X' ? hadamard(state) : state
  return rng() < s[0] * s[0] ? 0 : 1
}

/** Probability that measuring `state` in `basis` gives 0. */
export function probZero(state, basis) {
  const s = basis === 'X' ? hadamard(state) : state
  return s[0] * s[0]
}

/** The ket a bit and basis name, for display. */
export function ketOf(bit, basis) {
  if (basis === 'Z') return bit ? '|1⟩' : '|0⟩'
  return bit ? '|−⟩' : '|+⟩'
}

const coin = (rng) => (rng() < 0.5 ? 0 : 1)

/**
 * One qubit through the link. `ticket` is a uniform number fixed at send
 * time; the check samples a sifted bit when ticket < the sample fraction, so
 * moving that slider re-selects smoothly without re-running anything.
 */
export function sendQubit({ intercept = 0, noise = 0 } = {}, rng = Math.random) {
  const aBit = coin(rng)
  const aBasis = BASES[coin(rng)]
  const bBasis = BASES[coin(rng)]
  let state = prepare(aBit, aBasis)

  let eve = null
  if (rng() < intercept) {
    const basis = BASES[coin(rng)]
    const bit = measure(state, basis, rng)
    state = prepare(bit, basis)
    eve = { basis, bit }
  }

  let bBit = measure(state, bBasis, rng)
  const flipped = rng() < noise
  if (flipped) bBit ^= 1

  const kept = aBasis === bBasis
  return {
    aBit, aBasis, eve, bBasis, bBit, flipped,
    kept,
    error: kept && aBit !== bBit,
    ticket: rng(),
  }
}

export function runBB84(n, opts = {}, rng = Math.random) {
  const out = new Array(n)
  for (let i = 0; i < n; i++) out[i] = sendQubit(opts, rng)
  return out
}

/**
 * Sift, sacrifice a sample, decide.
 *
 * Alice and Bob announce bases and keep the matching positions. They then
 * reveal the bits at a random sample of those positions: the sample's error
 * rate estimates the QBER, and the revealed bits are thrown away. The rest is
 * kept if the estimate is below the abort threshold.
 */
export function checkKey(records, sampleFraction) {
  let sifted = 0
  let sampled = 0
  let sampleErrors = 0
  let kept = 0
  let keptErrors = 0
  let eveKnows = 0
  let allErrors = 0
  const keyA = []
  for (const r of records) {
    if (!r.kept) continue
    sifted++
    if (r.error) allErrors++
    if (r.ticket < sampleFraction) {
      sampled++
      if (r.error) sampleErrors++
    } else {
      kept++
      if (r.error) keptErrors++
      if (r.eve && r.eve.basis === r.aBasis) eveKnows++
      keyA.push(r.aBit)
    }
  }
  const qber = sampled ? sampleErrors / sampled : null
  return {
    sent: records.length,
    sifted,
    sampled,
    sampleErrors,
    qber,
    trueQber: sifted ? allErrors / sifted : null,
    kept,
    keptErrors,
    eveKnows,
    abort: qber !== null && qber > ABORT_QBER,
    keyA,
  }
}

/** QBER expected on the sifted key: Eve adds 1/4 on the qubits she touches. */
export function predictedQber(intercept, noise) {
  const e = intercept / 4
  return e + noise - 2 * e * noise
}

/** Binary entropy in bits. */
export function binaryEntropy(p) {
  if (p <= 0 || p >= 1) return 0
  return -p * Math.log2(p) - (1 - p) * Math.log2(1 - p)
}

/**
 * Fraction of the kept key that is still secret after error correction and
 * privacy amplification (Shor and Preskill, 2000): 1 - 2 h(Q). Error
 * correction costs h(Q) bits per bit, and shortening the key to wipe out what
 * Eve could know costs another h(Q).
 */
export function secretFraction(q) {
  return Math.max(0, 1 - 2 * binaryEntropy(q))
}

/** Where 1 - 2 h(Q) reaches 0: about 11.0%. Found by bisection, not typed in. */
export const ABORT_QBER = (() => {
  let lo = 0.01
  let hi = 0.5
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2
    if (1 - 2 * binaryEntropy(mid) > 0) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
})()

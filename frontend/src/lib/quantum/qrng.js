// Quantum random number generation: sources, randomness extractors and the
// statistical battery a real QRNG has to pass.
//
// This is the maths behind the QRNG project lab, kept out of the component so
// it can be tested without a DOM (see qrng.test.js).
//
// Three ideas drive the whole module, and they are the ones the lab is trying
// to teach:
//
//  1. The *source* is real. A quantum shot here runs through the same
//     statevector engine as every other lab (`simulate`), not Math.random —
//     which would be an embarrassing way to power a lab whose entire thesis is
//     "this is real randomness, not the kind a computer fakes".
//  2. A raw source is always imperfect, and you do not fix that by wishing the
//     hardware were better — you *extract*. Von Neumann, parity folding and
//     Toeplitz hashing all turn a biased stream into a shorter unbiased one,
//     which is what every deployed QRNG actually ships.
//  3. No statistical test can certify randomness. A seeded PRNG and a
//     pre-recorded tape pass every test in this file with full marks, which is
//     why device-independent certification (a Bell violation) exists at all.

import { simulate } from './simulator.js'

export const MIN_QUBITS = 1
export const MAX_QUBITS = 5

// A fair Hadamard is RY(π/2). The calibration slider walks θ away from it.
export const FAIR_THETA = Math.PI / 2

// ── Deterministic PRNG ───────────────────────────────────────────────────────
//
// A 32-bit xorshift. Used for two very different jobs: seeding the Toeplitz
// matrix (where reproducibility is a feature) and impersonating a "quantum"
// source in the attack demo (where reproducibility is the whole point).

export function makeLcg(seed) {
  let s = (seed >>> 0) || 0x9e3779b9
  return () => {
    s ^= s << 13; s >>>= 0
    s ^= s >>> 17
    s ^= s << 5; s >>>= 0
    return s / 0x100000000
  }
}

// ── The source circuit ───────────────────────────────────────────────────────

/**
 * The circuit a QRNG actually runs: one rotation per active wire, then read
 * everything.
 *
 * A perfectly calibrated device uses H. A miscalibrated one is doing RY(θ) for
 * some θ ≠ π/2 and does not know it — which is the dominant systematic error in
 * real photonic and superconducting QRNGs, and the one the lab lets you dial.
 * Emitting a literal H at θ = π/2 keeps the drawn circuit honest rather than
 * showing RY(1.5708) for a device that is behaving perfectly.
 */
export function makeQrngCircuit(hadamards, theta = FAIR_THETA) {
  const numQubits = hadamards.length
  const fair = Math.abs(theta - FAIR_THETA) < 1e-9
  const gates = []
  let seq = 0

  hadamards.forEach((on, q) => {
    if (!on) return
    gates.push(fair
      ? { id: `g${seq++}`, type: 'H', targets: [q], controls: [], column: 0 }
      : { id: `g${seq++}`, type: 'RY', targets: [q], controls: [], column: 0, params: [theta] })
  })
  for (let q = 0; q < numQubits; q++) {
    gates.push({ id: `m${seq++}`, type: 'MEASURE', targets: [q], controls: [], column: 1 })
  }
  return { numQubits, gates }
}

// P(read 1) for one active wire at calibration θ, before the detector sees it.
export function idealP1(theta) {
  const s = Math.sin(theta / 2)
  return s * s
}

// simulate() labels a basis state with the highest-index qubit first, so wire q
// is at position numQubits-1-q. Every other function in this module works in
// wire order, so the conversion happens exactly here.
function labelToBits(label, numQubits) {
  const bits = new Array(numQubits)
  for (let q = 0; q < numQubits; q++) bits[q] = label.charCodeAt(numQubits - 1 - q) - 48
  return bits
}

// Inverse-CDF sampler over a { label: probability } map: build the cumulative
// table once, then every draw is a binary search.
function makeSampler(probs) {
  const labels = Object.keys(probs)
  if (!labels.length) return null
  const cum = new Float64Array(labels.length)
  let acc = 0
  for (let i = 0; i < labels.length; i++) { acc += probs[labels[i]]; cum[i] = acc }
  if (acc <= 0) return null
  return u => {
    const x = u * acc
    let lo = 0
    let hi = labels.length - 1
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (cum[mid] < x) lo = mid + 1
      else hi = mid
    }
    return labels[lo]
  }
}

// ── Sources ──────────────────────────────────────────────────────────────────

export const SOURCES = [
  {
    id: 'quantum',
    label: 'Quantum',
    blurb: 'Simulated qubits. Each one goes through a gate and is then measured.',
    honest: true,
  },
  {
    id: 'prng',
    label: 'Seeded PRNG',
    blurb: 'Ordinary software randomness, worked out from a starting number called a seed. It looks perfect, but anyone with the seed can replay it.',
    honest: false,
  },
  {
    id: 'vendor',
    label: 'Vendor tape',
    blurb: 'A box that plays back bits recorded in advance, sold as quantum.',
    honest: false,
  },
]

/**
 * The detector, modelled separately from the circuit on purpose.
 *
 * Symmetric readout error cannot bias a fair coin — flipping either way with
 * the same probability leaves P(1) at exactly 0.5 — so the engine's symmetric
 * `noise.readout` is the wrong knob for this lab. Real detectors are
 * *asymmetric*: a photon that arrives can fail to register, but one that never
 * arrived rarely invents itself, and a qubit relaxing toward |0⟩ during readout
 * does the same thing. So a true 1 reads as 0 with probability `relax`, and 0
 * stays 0.
 *
 * That asymmetry is what makes the extractor stage necessary rather than
 * decorative: recalibrating θ cannot undo it, because it happens after the
 * quantum state is gone.
 */
function applyDetector(bits, relax, rng) {
  if (relax <= 0) return bits
  for (let i = 0; i < bits.length; i++) {
    if (bits[i] === 1 && rng() < relax) bits[i] = 0
  }
  return bits
}

/**
 * Draw `shots` register readings, **in order**.
 *
 * Order matters here in a way it does not for a histogram: von Neumann
 * debiasing and the runs/correlation tests all read the sequence, not the
 * tally, so this deliberately does not use `sampleShots` (which returns counts
 * and throws the sequence away).
 *
 * The quantum path simulates the unitary once and samples its exact
 * distribution `shots` times — legitimate because every Measure sits at the end
 * of its wire, so the shot distribution *is* |amplitude|². The dishonest paths
 * reset to their seed on every call, which is exactly the property the attack
 * panel exploits.
 *
 * `skip` advances a dishonest source's tape without emitting, which is what
 * lets the lab draw one shot at a time from it. Without that, every single-shot
 * draw restarts at the seed and hands back the same number forever — true to
 * the physics of a replayed tape, but on screen it reads as a dead button
 * rather than as a lesson. The tape stays deterministic, so a prediction made
 * from offset 0 still matches a full run exactly.
 *
 * Returns an array of bit arrays indexed by wire.
 */
export function harvest({ source = 'quantum', hadamards, theta = FAIR_THETA, relax = 0, shots, skip = 0, seed = 0x5eed, rng = Math.random }) {
  const n = hadamards.length
  const out = []

  if (source === 'quantum') {
    const circuit = makeQrngCircuit(hadamards, theta)
    const sim = simulate(circuit, { ignoreMeasurement: true, lean: true })
    const draw = makeSampler(sim.probs)
    for (let s = 0; s < shots; s++) {
      const bits = draw ? labelToBits(draw(rng()), n) : new Array(n).fill(0)
      out.push(applyDetector(bits, relax, rng))
    }
    return out
  }

  // Both dishonest sources are the same trick with different marketing: a
  // deterministic stream restarted from a fixed seed every run. The PRNG is
  // honest about being software; the vendor tape claims to be the quantum box
  // above. Neither is affected by θ or the detector — there is no physics in
  // them to degrade, which is itself a tell if you think to look for it.
  const fake = makeLcg(source === 'vendor' ? seed ^ 0x1234abcd : seed)
  for (let s = 0; s < skip; s++) {
    for (let q = 0; q < n; q++) if (hadamards[q]) fake()
  }
  for (let s = 0; s < shots; s++) {
    const bits = new Array(n)
    for (let q = 0; q < n; q++) bits[q] = hadamards[q] ? (fake() < 0.5 ? 0 : 1) : 0
    out.push(bits)
  }
  return out
}

/** What an attacker who knows the seed says the next `count` values will be. */
export function predict({ source, hadamards, count, seed = 0x5eed }) {
  if (source === 'quantum') return null
  const shots = harvest({ source, hadamards, shots: count, seed })
  return shots.map(bitsToValue)
}

// ── Bit plumbing ─────────────────────────────────────────────────────────────

// Wire 0 is the most significant bit, matching how the register reads top-down.
export function bitsToValue(bits) {
  return bits.reduce((acc, bit) => acc * 2 + bit, 0)
}

/** Flatten shot readings into one bit stream, skipping wires that are pinned. */
export function flatten(shots, hadamards) {
  const stream = []
  for (const bits of shots) {
    for (let q = 0; q < bits.length; q++) {
      if (hadamards[q]) stream.push(bits[q])
    }
  }
  return stream
}

export function bitsToHex(bits) {
  let hex = ''
  for (let i = 0; i + 4 <= bits.length; i += 4) {
    hex += ((bits[i] << 3) | (bits[i + 1] << 2) | (bits[i + 2] << 1) | bits[i + 3]).toString(16)
  }
  return hex
}

/** Regroup a bit stream into `width`-bit values, dropping any short tail. */
export function chunk(bits, width) {
  const values = []
  for (let i = 0; i + width <= bits.length; i += width) {
    let v = 0
    for (let j = 0; j < width; j++) v = v * 2 + bits[i + j]
    values.push(v)
  }
  return values
}

// ── Randomness extractors ────────────────────────────────────────────────────

export const EXTRACTORS = [
  {
    id: 'none',
    label: 'Raw',
    blurb: 'Use the bits as they are. Any bias in them stays.',
  },
  {
    id: 'vonneumann',
    label: 'Von Neumann',
    blurb: 'Read bits in pairs: 01 gives 0, 10 gives 1, 00 and 11 are dropped. Fair for any steady bias. Keeps at most a quarter of the bits.',
  },
  {
    id: 'xor',
    label: 'Parity fold',
    blurb: 'XOR the bits in pairs. Halves the output and shrinks the bias, but only if no bit depends on another.',
  },
  {
    id: 'toeplitz',
    label: 'Toeplitz hash',
    blurb: 'What real devices use. It mixes the bits down to as many as their measured randomness can support.',
  },
]

/**
 * Von Neumann's 1951 trick, and still the cleanest idea in the field: for a
 * source with a fixed unknown bias, 01 and 10 are *equally* likely, so emitting
 * one bit per unequal pair is provably unbiased no matter how bad the source is.
 *
 * The price is throughput — yield is 2p(1-p) per input pair, so 25% at best and
 * far less as the bias grows. That trade is the lesson.
 */
function vonNeumann(bits) {
  const out = []
  for (let i = 0; i + 1 < bits.length; i += 2) {
    if (bits[i] === bits[i + 1]) continue
    out.push(bits[i] === 0 ? 0 : 1)
  }
  return out
}

/**
 * Parity folding. With bias ε on each of two *independent* bits, the XOR has
 * bias 2ε², so it collapses fast — which is why it is tempting. It is also why
 * it is dangerous: the independence assumption is doing all the work, and a
 * source with memory can survive parity folding untouched.
 */
function xorFold(bits) {
  const out = []
  for (let i = 0; i + 1 < bits.length; i += 2) out.push(bits[i] ^ bits[i + 1])
  return out
}

// Leftover hash lemma: a Toeplitz hash of a source with k bits of min-entropy
// may emit k - 2·log₂(1/ε) bits that are ε-close to uniform. At ε = 2⁻³², that
// is a flat 64-bit security haircut — the reason a real QRNG's certified output
// rate is always quoted below its raw sample rate.
const SECURITY_BITS = 64

function toeplitz(bits, entropyPerBit, seed) {
  const n = bits.length
  const available = Math.floor(entropyPerBit * n) - SECURITY_BITS
  const m = Math.max(0, Math.min(n, available))
  if (m === 0) return []

  // A Toeplitz matrix is constant along its diagonals, so it takes n+m-1 random
  // bits rather than n·m — cheap enough to draw fresh, and the reason this
  // family is what hardware actually implements.
  const len = n + m - 1
  const rand = makeLcg(seed)
  const diag = new Uint8Array(len)
  for (let i = 0; i < len; i++) diag[i] = rand() < 0.5 ? 0 : 1

  // Row i is parity(diag[i+n-1-j] & bits[j] summed over j), which is a
  // correlation: reverse the diagonal once and every row becomes a windowed dot
  // product at bit offset m-1-i. Packed into 32-bit words that is one word op
  // per 32 input bits instead of one op per bit.
  //
  // This is not a micro-optimisation. The naive loop is O(n·m), which at the
  // lab's maximum build (5 qubits × 4096 shots) is ~4·10⁸ iterations and half a
  // second of frozen main thread inside a render — paid again on every extractor
  // click. The packed form is bit-identical and ~10× faster.
  const words = (n + 31) >>> 5
  const input = new Uint32Array(words)
  for (let j = 0; j < n; j++) if (bits[j]) input[j >>> 5] |= 1 << (j & 31)

  // Padded by two words so the shifted read at the last offset never runs off
  // the end; the padding is zero, which contributes nothing to a parity.
  const rev = new Uint32Array((len + 95) >>> 5)
  for (let k = 0; k < len; k++) if (diag[len - 1 - k]) rev[k >>> 5] |= 1 << (k & 31)

  const out = new Array(m)
  for (let i = 0; i < m; i++) {
    const offset = m - 1 - i
    let acc = 0
    for (let w = 0; w < words; w++) {
      const bit = offset + (w << 5)
      const q = bit >>> 5
      const r = bit & 31
      // x << 32 is x << 0 in JS, so the aligned case has to be spelled out.
      const window_ = r ? (rev[q] >>> r) | (rev[q + 1] << (32 - r)) : rev[q]
      acc ^= window_ & input[w]
    }
    // parity(a ^ b) === parity(a) ^ parity(b), so folding at the end is exact.
    acc ^= acc >>> 16
    acc ^= acc >>> 8
    acc ^= acc >>> 4
    acc ^= acc >>> 2
    acc ^= acc >>> 1
    out[i] = acc & 1
  }
  return out
}

/**
 * Run one extractor. Returns the output bits plus the throughput cost, because
 * the cost is the point: there is no extractor that gives you uniform bits for
 * free, and a student who only sees the entropy go up has learned half of it.
 */
export function extract(bits, id, { entropyPerBit = 1, seed = 0xc0ffee } = {}) {
  let out
  if (id === 'vonneumann') out = vonNeumann(bits)
  else if (id === 'xor') out = xorFold(bits)
  else if (id === 'toeplitz') out = toeplitz(bits, entropyPerBit, seed)
  else out = bits.slice()
  return { bits: out, yield: bits.length ? out.length / bits.length : 0 }
}

// ── Statistics ───────────────────────────────────────────────────────────────
//
// Real p-values, not hand-picked thresholds. A reduced χ² of 1.6 means nothing
// on its own; "this distribution would look at least this lumpy 3% of the time
// by pure chance" is a sentence a student can act on.

// Chebyshev approximation to erfc, |error| < 1.2e-7 (Numerical Recipes).
export function erfc(x) {
  const z = Math.abs(x)
  const t = 2 / (2 + z)
  const ty = 4 * t - 2
  const cof = [
    -1.3026537197817094, 6.419697923564902e-1, 1.9476473204185836e-2,
    -9.561514786808631e-3, -9.46595344482036e-4, 3.66839497852761e-4,
    4.2523324806907e-5, -2.0278578112534e-5, -1.624290004647e-6,
    1.303655835580e-6, 1.5626441722e-8, -8.5238095915e-8,
    6.529054439e-9, 5.059343495e-9, -9.91364156e-10,
    -2.27365122e-10, 9.6467911e-11, 2.394038e-12,
    -6.886027e-12, 8.94487e-13, 3.13092e-13,
    -1.12708e-13, 3.81e-16, 7.106e-15,
  ]
  let d = 0
  let dd = 0
  for (let j = cof.length - 1; j > 0; j--) {
    const tmp = d
    d = ty * d - dd + cof[j]
    dd = tmp
  }
  const ans = t * Math.exp(-z * z + 0.5 * (cof[0] + ty * d) - dd)
  return x >= 0 ? ans : 2 - ans
}

function gammaln(x) {
  const cof = [
    76.18009172947146, -86.50532032941678, 24.01409824083091,
    -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5,
  ]
  let y = x
  const tmp = x + 5.5 - (x + 0.5) * Math.log(x + 5.5)
  let ser = 1.000000000190015
  for (let j = 0; j < 6; j++) ser += cof[j] / ++y
  return -tmp + Math.log(2.5066282746310007 * ser / x)
}

// Regularized upper incomplete gamma Q(a, x), by series below the crossover and
// continued fraction above it.
function gammaQ(a, x) {
  if (x <= 0) return 1
  if (x < a + 1) {
    let ap = a
    let sum = 1 / a
    let del = sum
    for (let i = 0; i < 200; i++) {
      ap++
      del *= x / ap
      sum += del
      if (Math.abs(del) < Math.abs(sum) * 1e-12) break
    }
    return 1 - sum * Math.exp(-x + a * Math.log(x) - gammaln(a))
  }
  const tiny = 1e-300
  let b = x + 1 - a
  let c = 1 / tiny
  let d = 1 / b
  let h = d
  for (let i = 1; i <= 200; i++) {
    const an = -i * (i - a)
    b += 2
    d = an * d + b
    if (Math.abs(d) < tiny) d = tiny
    c = b + an / c
    if (Math.abs(c) < tiny) c = tiny
    d = 1 / d
    const del = d * c
    h *= del
    if (Math.abs(del - 1) < 1e-12) break
  }
  return Math.exp(-x + a * Math.log(x) - gammaln(a)) * h
}

/** P(χ² ≥ x) for `df` degrees of freedom. */
export function chi2SF(x, df) {
  if (df <= 0) return 1
  return gammaQ(df / 2, x / 2)
}

/**
 * Min-entropy by NIST SP 800-90B's most-common-value estimator.
 *
 * The naive −log₂(p̂) reads a lucky short run as a perfect source. 90B instead
 * takes the *upper 99% confidence bound* on the most common value, so a small
 * sample honestly reports low entropy — a QRNG certified on 40 bits should not
 * be able to claim 1.000 bits/bit, and under the naive estimator it routinely
 * did.
 */
export function minEntropyMCV(bits) {
  const n = bits.length
  if (n < 2) return 0
  let ones = 0
  for (let i = 0; i < n; i++) ones += bits[i]
  const pHat = Math.max(ones, n - ones) / n
  const pUpper = Math.min(1, pHat + 2.576 * Math.sqrt((pHat * (1 - pHat)) / (n - 1)))
  return -Math.log2(Math.max(pUpper, 1e-12))
}

/**
 * The best min-entropy a *perfect* source can claim from `n` bits.
 *
 * This exists because the 90B bound is conservative by design: at 4096 bits
 * even a flawless coin can only claim ≈0.94 bits/bit, because 4096 samples are
 * not enough evidence to rule out a small bias. Grading against a flat 0.97
 * would therefore fail every source at every sample size a browser can afford —
 * the threshold has to move with the sample, exactly as the p-value tests do.
 *
 * The slack below it is what separates "indistinguishable from ideal" from
 * "measurably worse": at 4096 bits it starts failing around a 2% bias, which is
 * where monobit starts failing too.
 */
export const ENTROPY_SLACK = 0.05

export function entropyFloor(n) {
  if (n < 2) return 0
  const best = Math.min(1, 0.5 + 2.576 * Math.sqrt(0.25 / (n - 1)))
  return Math.max(0, -Math.log2(best) - ENTROPY_SLACK)
}

/** NIST frequency (monobit) test — are there as many ones as zeros? */
export function monobit(bits) {
  const n = bits.length
  if (!n) return { p: 0, ones: 0, fraction: 0 }
  let ones = 0
  for (let i = 0; i < n; i++) ones += bits[i]
  const s = Math.abs(2 * ones - n) / Math.sqrt(n)
  return { p: erfc(s / Math.SQRT2), ones, fraction: ones / n }
}

/**
 * NIST runs test — do the ones and zeros *alternate* at the right rate?
 *
 * This is the test that catches a source with memory, which the monobit test
 * and the histogram cannot: 0101010101… is perfectly balanced and perfectly
 * predictable.
 */
export function runsTest(bits) {
  const n = bits.length
  if (n < 100) return { p: null, runs: 0, note: 'needs ≥ 100 bits' }
  let ones = 0
  for (let i = 0; i < n; i++) ones += bits[i]
  const pi = ones / n
  // The test is only defined for a stream that already passed monobit; a source
  // stuck at one value has no meaningful run structure to measure.
  if (Math.abs(pi - 0.5) >= 2 / Math.sqrt(n)) {
    return { p: 0, runs: 0, note: 'too unbalanced for the runs test to apply' }
  }
  let runs = 1
  for (let i = 1; i < n; i++) if (bits[i] !== bits[i - 1]) runs++
  const num = Math.abs(runs - 2 * n * pi * (1 - pi))
  const den = 2 * Math.sqrt(2 * n) * pi * (1 - pi)
  return { p: erfc(num / den), runs, note: null }
}

/** Lag-1 autocorrelation: does knowing one bit help you guess the next? */
export function serialCorrelation(bits) {
  const n = bits.length
  if (n < 32) return { r: 0, p: null }
  let mean = 0
  for (let i = 0; i < n; i++) mean += bits[i]
  mean /= n
  let num = 0
  let den = 0
  for (let i = 0; i < n - 1; i++) num += (bits[i] - mean) * (bits[i + 1] - mean)
  for (let i = 0; i < n; i++) den += (bits[i] - mean) ** 2
  if (den === 0) return { r: 1, p: 0 }
  const r = num / den
  return { r, p: erfc(Math.abs(r * Math.sqrt(n)) / Math.SQRT2) }
}

/** χ² uniformity over `outcomes` equally likely values. */
export function chiSquareUniform(values, outcomes) {
  const n = values.length
  if (!n || outcomes < 2) return { chi: 0, df: 0, reduced: 0, p: 1, counts: {} }
  const counts = {}
  for (const v of values) counts[v] = (counts[v] || 0) + 1
  const expected = n / outcomes
  let chi = 0
  for (let v = 0; v < outcomes; v++) chi += ((counts[v] || 0) - expected) ** 2 / expected
  const df = outcomes - 1
  return { chi, df, reduced: chi / df, p: chi2SF(chi, df), counts }
}

// ── Dice: the modulo-bias trap ───────────────────────────────────────────────

export const DICE_MODES = [
  { id: 'modulo', label: 'value % sides', blurb: 'The obvious method. It is biased.' },
  { id: 'rejection', label: 'rejection sampling', blurb: 'Throw away the leftover range. Fair, and costs a few rolls.' },
]

/**
 * Turn a bit stream into die rolls, the wrong way and the right way.
 *
 * 3 bits give 0..7. Taking that mod 6 makes faces 1 and 2 arrive 2/8 of the
 * time and the rest 1/8 — perfect quantum bits, ruined by four characters of
 * arithmetic. Rejection sampling discards the values above the last whole
 * multiple of `sides`, which is unbiased and is why every real
 * random-in-a-range routine has a retry loop in it.
 */
export function rollDice(bits, sides = 6, mode = 'rejection') {
  const width = Math.max(1, Math.ceil(Math.log2(sides)))
  const raw = chunk(bits, width)
  const limit = Math.floor((1 << width) / sides) * sides
  const rolls = []
  let discarded = 0
  for (const v of raw) {
    if (mode === 'rejection' && v >= limit) { discarded++; continue }
    rolls.push((v % sides) + 1)
  }
  return { rolls, discarded, width, consumed: raw.length }
}

// ── Certification ────────────────────────────────────────────────────────────

export const GRADES = {
  gold: { label: 'GOLD', tone: 'gold', blurb: 'Every test passes, on enough bits to trust the result.' },
  silver: { label: 'SILVER', tone: 'silver', blurb: 'Every test passes, but on too few bits to be sure.' },
  bronze: { label: 'BRONZE', tone: 'bronze', blurb: 'Usable bits, but the randomness or the balance falls short.' },
  fail: { label: 'NOT CERTIFIED', tone: 'fail', blurb: 'A real device with these results would be rejected.' },
}

// A p-value below this is a failed test. 0.01 is the NIST SP 800-22 default:
// one honest generator in a hundred fails a given test by luck, which is why a
// real suite runs many tests and looks at the *pattern* of failures.
export const ALPHA = 0.01

// Certification sample sizes. The old lab could award GOLD off 40 bits, which a
// fair coin clears about four times in five by luck — the sample size *is* the
// test, so it is graded rather than assumed. Real 90B validation wants ~10⁶
// bits; 4096 is the honest scaled-down floor for a browser lab.
export const GOLD_BITS = 4096
export const SILVER_BITS = 512

/**
 * Grade a finished stream.
 *
 * Everything here is computed from the *extracted* bits — the ones the device
 * would actually ship — so an extractor that rescues a bad source shows up as a
 * better grade, and one that costs more throughput than it buys shows up as a
 * smaller sample.
 */
export function certify({ bits, values, outcomes, coverage }) {
  const n = bits.length
  const mono = monobit(bits)
  const runs = runsTest(bits)
  const serial = serialCorrelation(bits)
  const chi = chiSquareUniform(values, outcomes)
  const hMin = minEntropyMCV(bits)
  const floor = entropyFloor(n)

  const tests = [
    {
      id: 'entropy',
      label: 'Randomness per bit (min-entropy)',
      ok: hMin >= floor,
      detail: `${hMin.toFixed(4)} out of 1`,
      want: `≥ ${floor.toFixed(4)} at ${n} bits`,
    },
    {
      id: 'monobit',
      label: 'Balance (as many 1s as 0s?)',
      ok: mono.p >= ALPHA,
      detail: `${(mono.fraction * 100).toFixed(2)}% ones · p = ${fmtP(mono.p)}`,
      want: `p ≥ ${ALPHA}`,
    },
    {
      id: 'runs',
      label: 'Runs (do the bits flip as often as a coin?)',
      ok: runs.p !== null && runs.p >= ALPHA,
      detail: runs.note ? runs.note : `${runs.runs} runs · p = ${fmtP(runs.p)}`,
      want: `p ≥ ${ALPHA}`,
      skipped: runs.p === null,
    },
    {
      id: 'serial',
      label: 'Neighbours (does a bit follow the one before it?)',
      ok: serial.p === null || serial.p >= ALPHA,
      detail: serial.p === null ? 'needs ≥ 32 bits' : `r = ${serial.r >= 0 ? '+' : ''}${serial.r.toFixed(4)} · p = ${fmtP(serial.p)}`,
      want: `p ≥ ${ALPHA}`,
      skipped: serial.p === null,
    },
    {
      id: 'uniform',
      label: `Even spread across ${outcomes} numbers`,
      ok: chi.df === 0 || chi.p >= ALPHA,
      detail: chi.df === 0 ? 'only one possible value, so nothing to test' : `reduced χ² = ${chi.reduced.toFixed(3)} · p = ${fmtP(chi.p)}`,
      want: `p ≥ ${ALPHA}`,
      skipped: chi.df === 0,
    },
  ]

  const graded = tests.filter(t => !t.skipped)
  const failures = graded.filter(t => !t.ok)
  const allPass = failures.length === 0

  let tier
  if (n < 32 || coverage === 0) tier = 'fail'
  else if (allPass && coverage === 1 && n >= GOLD_BITS) tier = 'gold'
  else if (allPass && coverage === 1 && n >= SILVER_BITS) tier = 'silver'
  else if (allPass || (failures.length === 1 && hMin >= 0.75 * floor)) tier = 'bronze'
  else tier = 'fail'

  return { n, hMin, mono, runs, serial, chi, tests, failures, tier, grade: GRADES[tier] }
}

// ── Guidance ─────────────────────────────────────────────────────────

/**
 * Roughly how many output bits an extractor returns per input bit.
 *
 * This is a forecast, not a measurement: it exists so the lab can tell a
 * student how many shots they need *before* they spend a run finding out. The
 * real yield comes back from `extract` and always wins on screen.
 */
export function estimateYield(id, { p1 = 0.5, rawBits = 0 } = {}) {
  if (id === 'vonneumann') return p1 * (1 - p1)          // 2p(1-p) per pair, one pair per two bits
  if (id === 'xor') return 0.5
  if (id === 'toeplitz') {
    if (rawBits <= 0) return 0
    const h = rawBits > 1 ? -Math.log2(Math.max(p1, 1 - p1)) : 0
    return Math.max(0, Math.min(1, h - SECURITY_BITS / rawBits))
  }
  return 1
}

/**
 * The shot count that would put `target` certified bits on the table.
 *
 * The mission is stated in certified bits, but the only control that produces
 * them is a shot slider, and the conversion runs through the register width and
 * the extractor's yield. Making the student rediscover that arithmetic by
 * running out of bits four times is not the lesson the lab is teaching.
 */
export function shotsForBits(target, activeCount, extractorId, { p1 = 0.5, rawBits = 0 } = {}) {
  const y = estimateYield(extractorId, { p1, rawBits })
  if (!activeCount || y <= 0) return null
  return Math.ceil(target / (activeCount * y))
}

// ── Device presets ────────────────────────────────────────────────────

/**
 * Four devices worth commissioning, each of which teaches one thing.
 *
 * Every setting here is reachable by hand, and that is the point: a preset is a
 * shortcut to an interesting starting position, never a control of its own. A
 * student who lands on this lab cold has six panels of knobs and no reason to
 * prefer any setting, so the first thing the lab has to do is hand them a
 * device that already says something.
 */
export const DEVICE_PRESETS = [
  {
    id: 'perfect',
    label: 'Textbook device',
    blurb: 'Perfect gate, perfect detector, enough shots for GOLD. Start here.',
    source: 'quantum', qubits: 3, theta: FAIR_THETA, relax: 0, extractor: 'none', shots: 1408,
  },
  {
    id: 'drifted',
    label: 'Gate off target',
    blurb: 'The gate turns 70° instead of 90°. You can fix this by setting the angle back.',
    source: 'quantum', qubits: 3, theta: (70 * Math.PI) / 180, relax: 0, extractor: 'none', shots: 1408,
  },
  {
    id: 'lossy',
    label: 'Faulty detector',
    blurb: 'The gate is perfect, but the bits still lean toward 0. Only an extractor fixes this.',
    source: 'quantum', qubits: 3, theta: FAIR_THETA, relax: 0.18, extractor: 'none', shots: 2560,
  },
  {
    id: 'fake',
    label: "The vendor's box",
    blurb: 'Passes every test. Then ask the attacker to predict it.',
    source: 'vendor', qubits: 3, theta: FAIR_THETA, relax: 0, extractor: 'none', shots: 1408,
  },
]

export function fmtP(p) {
  if (p === null || p === undefined) return 'n/a'
  if (p < 1e-4) return '< 0.0001'
  return p.toFixed(4)
}

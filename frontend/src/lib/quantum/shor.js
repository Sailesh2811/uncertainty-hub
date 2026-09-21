// Shor's algorithm, run rather than described.
//
// The lesson used to ship a "Shor lab" that contained no quantum mechanics at
// all: it computed a^x mod N in a loop, read the period straight off the
// sequence, and printed the factors. That is a demonstration of classical
// number theory with the interesting half removed, and a reader who used it
// came away with no idea what the quantum computer is for.
//
// So this module is in two halves, and the split is the lesson:
//
//   - The classical half is genuinely classical. gcd, modular exponentiation,
//     the reduction from factoring to order finding, and the continued
//     fraction step that turns a measurement into a period. None of it needs a
//     quantum computer and all of it is cheap.
//   - The quantum half is a real statevector. Two registers, a superposition
//     over every exponent, a ladder of controlled modular multiplications, and
//     an inverse quantum Fourier transform. The distribution the chapter and
//     the lab draw is the marginal of that state, so a figure cannot claim a
//     peak the simulation did not produce.
//
// The one place this departs from a gate-level circuit is the modular
// multiplication itself. Multiplication by a modulo N is a permutation of the
// basis states of the work register, and it is applied here as that
// permutation. Decomposing it into Toffolis would be the same unitary, several
// hundred times slower, and would teach nothing the permutation does not: the
// cost of that decomposition is the subject of part 09, where it is counted
// rather than simulated.
//
// Register layout: a basis state is indexed x * 2^m + y, where x is the
// counting register read as an ordinary binary integer and y is the work
// register. n counting qubits, m work qubits, m = ceil(log2 N).

/* ── The classical half ─────────────────────────────────── */

/** Greatest common divisor, by Euclid. The whole classical cost of Shor. */
export function gcd(a, b) {
  let x = Math.abs(a)
  let y = Math.abs(b)
  while (y) {
    const t = x % y
    x = y
    y = t
  }
  return x
}

/** base^exp mod m, by repeated squaring, so a large exponent stays cheap. */
export function modpow(base, exp, m) {
  let result = 1
  let b = base % m
  let e = exp
  while (e > 0) {
    if (e % 2 === 1) result = (result * b) % m
    b = (b * b) % m
    e = Math.floor(e / 2)
  }
  return result
}

/**
 * The order of a modulo N: the smallest r > 0 with a^r = 1.
 *
 * Computed here by walking the sequence, which is fine for the two digit
 * numbers this lesson factors and hopeless for the numbers RSA uses. That gap
 * is the entire point of the algorithm, so the honest brute force is left in
 * place rather than replaced by something cleverer.
 */
export function multiplicativeOrder(a, N) {
  if (gcd(a, N) !== 1) return null
  let value = a % N
  for (let r = 1; r <= N; r += 1) {
    if (value === 1) return r
    value = (value * a) % N
  }
  return null
}

/** Every base worth trying: 1 < a < N with gcd(a, N) = 1. */
export function coprimes(N) {
  const out = []
  for (let a = 2; a < N; a += 1) if (gcd(a, N) === 1) out.push(a)
  return out
}

/** The first `length` values of a^x mod N, starting at x = 0. */
export function orbit(a, N, length) {
  const out = []
  let value = 1
  for (let x = 0; x < length; x += 1) {
    out.push(value)
    value = (value * a) % N
  }
  return out
}

/**
 * The classical reduction, with its failure modes kept visible.
 *
 * Given the order r, factoring succeeds only when r is even and a^(r/2) is not
 * congruent to -1. Both failures are real and both are common, which is why
 * the algorithm is a loop over random a rather than a single pass. A figure
 * that only ever showed the successful case would be teaching the wrong shape.
 */
export function factorsFromOrder(N, a, r) {
  if (!r) return { factors: null, reason: 'no-order', half: null }
  if (r % 2 !== 0) return { factors: null, reason: 'odd-order', half: null }
  const half = modpow(a, r / 2, N)
  if (half === N - 1) return { factors: null, reason: 'minus-one', half }
  const lo = gcd(half - 1, N)
  const hi = gcd(half + 1, N)
  const factors = [lo, hi].filter((f) => f > 1 && f < N).sort((p, q) => p - q)
  if (factors.length === 0) return { factors: null, reason: 'trivial', half }
  return { factors, reason: 'ok', half }
}

/**
 * The convergents of num/den, as continued fractions.
 *
 * This is the step that turns a measured integer into a period. The register
 * reports some k, the quantity that matters is k/2^n, and that number is close
 * to s/r for some s. Continued fractions are the standard way to find the
 * fraction with the smallest denominator near a given real number, and that
 * denominator is r.
 */
export function convergents(num, den) {
  const out = []
  let p0 = 0
  let p1 = 1
  let q0 = 1
  let q1 = 0
  let x = num
  let y = den
  while (y !== 0) {
    const term = Math.floor(x / y)
    const p = term * p1 + p0
    const q = term * q1 + q0
    out.push({ term, p, q })
    p0 = p1
    p1 = p
    q0 = q1
    q1 = q
    const rest = x - term * y
    x = y
    y = rest
  }
  return out
}

/**
 * Read a period out of one measurement outcome k.
 *
 * Every convergent denominator below N is a candidate. The check is cheap and
 * decisive: a^q mod N is 1 or it is not.
 *
 * Deliberately no cleverness beyond that. The obvious improvement is to try
 * small multiples of each denominator, because the expansion returns r divided
 * by a common factor whenever the numerator s shares one with r. Adding it
 * would raise the success rate and hide the shape of the algorithm, since a
 * loop over multiples up to N is really just a search for the order. The
 * failures it would paper over are the subject of part 08.
 */
export function periodFromOutcome(k, n, a, N) {
  const rows = convergents(k, 2 ** n)
  for (const row of rows) {
    if (row.q < 1 || row.q >= N) continue
    if (modpow(a, row.q, N) === 1) {
      return { r: row.q, convergents: rows, from: row }
    }
  }
  return { r: null, convergents: rows, from: null }
}

/* ── The quantum half ───────────────────────────────────── */

/** Work qubits needed to hold a residue mod N. */
export function workBits(N) {
  return Math.max(1, Math.ceil(Math.log2(N)))
}

/**
 * Counting qubits the textbook asks for: enough that 2^n is at least N^2.
 *
 * The reason is the continued fraction step and not the height of the peaks.
 * Two different denominators below N cannot both sit within 1/(2 * 2^n) of the
 * measured value once 2^n exceeds N^2, so the fraction the expansion returns
 * is the only one it could have returned.
 */
export function textbookCounting(N) {
  return Math.ceil(2 * Math.log2(N))
}

/**
 * An in place fast Fourier transform along the counting index.
 *
 * `sign` is -1 for the inverse quantum Fourier transform, which is the one the
 * algorithm uses. Doing it as an FFT rather than as a matrix keeps a figure
 * that redraws on every slider drag inside a frame budget.
 */
function transformCounting(re, im, n, m, sign) {
  const size = 2 ** n
  const stride = 2 ** m
  const norm = 1 / Math.sqrt(size)

  for (let y = 0; y < stride; y += 1) {
    // Bit reversal permutation, done on the x index only.
    for (let i = 1, j = 0; i < size; i += 1) {
      let bit = size >> 1
      for (; j & bit; bit >>= 1) j ^= bit
      j ^= bit
      if (i < j) {
        const ii = i * stride + y
        const jj = j * stride + y
        const tr = re[ii]; re[ii] = re[jj]; re[jj] = tr
        const ti = im[ii]; im[ii] = im[jj]; im[jj] = ti
      }
    }

    for (let len = 2; len <= size; len <<= 1) {
      const angle = (sign * 2 * Math.PI) / len
      const wr = Math.cos(angle)
      const wi = Math.sin(angle)
      for (let i = 0; i < size; i += len) {
        let cr = 1
        let ci = 0
        for (let j = 0; j < len / 2; j += 1) {
          const u = (i + j) * stride + y
          const v = (i + j + len / 2) * stride + y
          const xr = re[v] * cr - im[v] * ci
          const xi = re[v] * ci + im[v] * cr
          re[v] = re[u] - xr
          im[v] = im[u] - xi
          re[u] += xr
          im[u] += xi
          const nr = cr * wr - ci * wi
          ci = cr * wi + ci * wr
          cr = nr
        }
      }
    }

    for (let x = 0; x < size; x += 1) {
      const idx = x * stride + y
      re[idx] *= norm
      im[idx] *= norm
    }
  }
}

/**
 * The period finding register, built the way the circuit builds it.
 *
 * Step 1 is a Hadamard on every counting qubit, which is the even
 * superposition over all 2^n exponents with the work register holding 1.
 * Step 2 is the ladder: counting qubit j controls multiplication by a^(2^j).
 * Running the ladder leaves the work register holding a^x mod N on the branch
 * where the counting register holds x, and it costs n multiplications rather
 * than 2^n.
 * Step 3 is the inverse quantum Fourier transform on the counting register.
 *
 * Nothing is measured here. The state is returned so the figures can look at
 * it between the steps.
 */
export function periodFindingState(N, a, n, { throughQft = true } = {}) {
  const m = workBits(N)
  const stride = 2 ** m
  const size = 2 ** n
  const re = new Float64Array(size * stride)
  const im = new Float64Array(size * stride)

  const amp = 1 / Math.sqrt(size)
  for (let x = 0; x < size; x += 1) re[x * stride + 1] = amp

  // The controlled multiplication ladder. Each step is a permutation of the
  // work register on exactly the branches whose counting bit is set, so it
  // moves amplitude around without creating or destroying any.
  const scratchRe = new Float64Array(stride)
  const scratchIm = new Float64Array(stride)
  for (let j = 0; j < n; j += 1) {
    const factor = modpow(a, 2 ** j, N)
    if (factor === 1) continue
    const bit = 1 << j
    for (let x = 0; x < size; x += 1) {
      if (!(x & bit)) continue
      const base = x * stride
      scratchRe.fill(0)
      scratchIm.fill(0)
      for (let y = 0; y < stride; y += 1) {
        const target = y < N ? (y * factor) % N : y
        scratchRe[target] += re[base + y]
        scratchIm[target] += im[base + y]
      }
      re.set(scratchRe, base)
      im.set(scratchIm, base)
    }
  }

  if (throughQft) transformCounting(re, im, n, m, -1)

  return { re, im, n, m, N, a }
}

/** Probability of each counting register outcome, tracing out the work register. */
export function countingProbabilities(state) {
  const stride = 2 ** state.m
  const size = 2 ** state.n
  const probs = new Float64Array(size)
  for (let x = 0; x < size; x += 1) {
    let p = 0
    for (let y = 0; y < stride; y += 1) {
      const idx = x * stride + y
      p += state.re[idx] ** 2 + state.im[idx] ** 2
    }
    probs[x] = p
  }
  return probs
}

/** Probability of each work register value, tracing out the counting register. */
export function workProbabilities(state) {
  const stride = 2 ** state.m
  const size = 2 ** state.n
  const probs = new Float64Array(stride)
  for (let y = 0; y < stride; y += 1) {
    let p = 0
    for (let x = 0; x < size; x += 1) {
      const idx = x * stride + y
      p += state.re[idx] ** 2 + state.im[idx] ** 2
    }
    probs[y] = p
  }
  return probs
}

/**
 * The counting register after the work register has been measured and found
 * to hold y, before the transform.
 *
 * This is the state the chapter calls a comb. It is flat on every exponent x
 * with a^x = y and zero everywhere else, and where the first tooth sits
 * depends on which y came back, which is random. Part 05 is about why that
 * offset does not matter.
 */
export function combAfterWorkMeasurement(N, a, n, y) {
  const size = 2 ** n
  const teeth = []
  for (let x = 0; x < size; x += 1) if (modpow(a, x, N) === y) teeth.push(x)
  const amp = teeth.length ? 1 / Math.sqrt(teeth.length) : 0
  return { teeth, amp, offset: teeth.length ? teeth[0] : null }
}

/** Where the peaks belong: the multiples of 2^n / r, rounded to an integer. */
export function expectedPeaks(n, r) {
  const size = 2 ** n
  const out = []
  for (let s = 0; s < r; s += 1) out.push(Math.round((s * size) / r) % size)
  return [...new Set(out)].sort((p, q) => p - q)
}

/**
 * One shot: draw an outcome from the distribution.
 *
 * `rng` is injected so a test can pin the outcome and a figure can reroll
 * without the two disagreeing about what a trial means.
 */
export function sampleOutcome(probs, rng = Math.random) {
  const roll = rng()
  let acc = 0
  for (let k = 0; k < probs.length; k += 1) {
    acc += probs[k]
    if (roll <= acc) return k
  }
  return probs.length - 1
}

/**
 * The whole algorithm for one choice of a, from the quantum measurement to the
 * factors or to the reason there are none.
 *
 * The gcd shortcut is checked first because it has to be: if a shares a factor
 * with N then the answer is already there and no quantum computer is needed.
 * It almost never fires for the numbers RSA uses, which is why the rest of the
 * algorithm exists.
 */
export function runTrial(N, a, n, rng = Math.random) {
  const common = gcd(a, N)
  if (common !== 1) {
    return {
      N, a, n, lucky: true, k: null, r: null,
      factors: [common, N / common].sort((p, q) => p - q),
      reason: 'lucky-gcd', half: null, convergents: [], from: null,
      probs: null, trueOrder: null,
    }
  }
  const state = periodFindingState(N, a, n)
  const probs = countingProbabilities(state)
  const k = sampleOutcome(probs, rng)
  const { r, convergents: rows, from } = periodFromOutcome(k, n, a, N)
  const { factors, reason, half } = factorsFromOrder(N, a, r)
  return {
    N, a, n, lucky: false, k, r, factors, reason, half,
    convergents: rows, from, probs,
    trueOrder: multiplicativeOrder(a, N),
  }
}

/**
 * How often one shot actually works, summed exactly rather than sampled.
 *
 * Every outcome k is weighted by its probability and counted as a success only
 * if the continued fraction step returns the true order. This is the number
 * part 08 is built on, and it is well under one for every base, which is what
 * makes the algorithm a repeat until success loop.
 */
export function successProbability(N, a, n) {
  const order = multiplicativeOrder(a, N)
  if (!order) return { period: 0, factor: 0, order: null, usable: false }
  const usable = factorsFromOrder(N, a, order).factors !== null
  const probs = countingProbabilities(periodFindingState(N, a, n))
  let period = 0
  for (let k = 0; k < probs.length; k += 1) {
    if (probs[k] < 1e-12) continue
    if (periodFromOutcome(k, n, a, N).r === order) period += probs[k]
  }
  return { period, factor: usable ? period : 0, order, usable }
}

/** The numbers this lesson factors, small enough to simulate honestly. */
export const TARGETS = [15, 21, 33, 35]

/* ── What the circuit costs, and what noise does to it ───── */
//
// Added for the guided project, which asks a question the lesson does not:
// what it would take to run this. Everything below is a model, every model is
// checked against Qiskit in shor.test.js, and where a model errs the comment
// says which way.

/**
 * The controlled multiplication ladder, multiplier by multiplier.
 *
 * Counting qubit j controls multiplication by a^(2^j) mod N. That number is
 * computed first and applied once, rather than applying a of them 2^j times,
 * which is the difference between a circuit and a joke: the naive reading of
 * the ladder costs 2^n multiplications, which is the very cost the algorithm
 * exists to avoid.
 *
 * Some multipliers come out as 1. The gate is then the identity and can be
 * deleted, which is a real saving and a dishonest one: a^(2^j) = 1 exactly
 * when the order divides 2^j, so knowing which gates to delete means already
 * knowing the order. Every compiled demonstration of factoring 15 takes that
 * saving anyway. The lab counts both ways and says which is which.
 */
export function ladder(N, a, n) {
  const rows = []
  for (let j = 0; j < n; j += 1) {
    const multiplier = modpow(a, 2 ** j, N)
    rows.push({ q: j, multiplier, trivial: multiplier === 1 })
  }
  return rows
}

/**
 * Two-qubit gates needed to synthesise an arbitrary q-qubit unitary.
 *
 * (4^q - 3q - 1) / 4, the Shende, Bullock and Markov 2004 lower bound. Qiskit's
 * transpiler lands within about 7% of it for the registers this project uses,
 * which is what shor.test.js pins.
 *
 * This is the cost of handing a compiler a permutation matrix and asking it to
 * find a circuit. It is exponential in the register width because a general
 * unitary is, and modular multiplication is not a general unitary: an
 * arithmetic construction out of adders (Beauregard 2003) costs a number of
 * gates cubic in the number of bits. The project measures the first and quotes
 * the second, because the first is what you get if you do the obvious thing.
 */
export function synthesisCX(q) {
  return Math.ceil((4 ** q - 3 * q - 1) / 4)
}

/** Two-qubit gates in the inverse QFT: a pair per controlled phase, three per swap. */
export function qftCX(n) {
  return n * (n - 1) + 3 * Math.floor(n / 2)
}

/**
 * The whole circuit's two-qubit gate count, split by which half it sits in.
 *
 * The split is not bookkeeping. The two halves fail differently under noise,
 * and `noisyProbabilities` treats them separately for that reason.
 */
export function circuitCost(N, a, n, { skipTrivial = true } = {}) {
  const m = workBits(N)
  const rows = ladder(N, a, n)
  const used = skipTrivial ? rows.filter((row) => !row.trivial) : rows
  const perMultiplier = synthesisCX(m + 1)
  const ladderCx = used.length * perMultiplier
  const qft = qftCX(n)
  return {
    m,
    multipliers: used.length,
    trivial: rows.length - used.length,
    perMultiplier,
    ladderCx,
    qftCx: qft,
    cx: ladderCx + qft,
    qubits: n + m,
  }
}

/**
 * How the work register's values fall into orbits under multiplication by a.
 *
 * Returned as a weight per orbit length: the share of the 2^m values the work
 * register can hold whose orbit closes after that many steps. It is the table
 * the noise model needs, because an error in the ladder does not destroy the
 * period, it moves the register into a different orbit, and what matters then
 * is only how long that orbit is.
 */
export function orbitSizes(N, a) {
  const stride = 2 ** workBits(N)
  const weights = new Map()
  for (let y = 0; y < stride; y += 1) {
    let cur = y < N ? (y * a) % N : y
    let len = 1
    while (cur !== y && len <= stride) {
      cur = cur < N ? (cur * a) % N : cur
      len += 1
    }
    weights.set(len, (weights.get(len) || 0) + 1 / stride)
  }
  return weights
}

/**
 * The counting register distribution for a comb of period r, in closed form.
 *
 * Equal to the marginal of the real statevector, and shor.test.js checks it
 * against `periodFindingState` rather than taking it on trust. Summing the
 * geometric series in each residue class gives
 *   P(k) = (1 / 4^n) sum_c (sin(L_c theta / 2) / sin(theta / 2))^2,
 * with theta = 2 pi r k / 2^n and L_c the number of exponents below 2^n that
 * are congruent to c. The closed form is here because the noise model averages
 * over several orbit lengths, and building a statevector for each of them
 * would cost a second on every slider drag.
 */
export function combDistribution(r, n) {
  const size = 2 ** n
  const probs = new Float64Array(size)
  const lengths = []
  for (let c = 0; c < r; c += 1) lengths.push(Math.floor((size - 1 - c) / r) + 1)
  for (let k = 0; k < size; k += 1) {
    const theta = (2 * Math.PI * r * k) / size
    const half = Math.sin(theta / 2)
    let total = 0
    for (const L of lengths) {
      if (Math.abs(half) < 1e-12) total += L * L
      else {
        const ratio = Math.sin((L * theta) / 2) / half
        total += ratio * ratio
      }
    }
    probs[k] = total / (size * size)
  }
  return probs
}

/**
 * The outcome distribution on a device whose two-qubit gates are imperfect.
 *
 * The two halves of the circuit fail in different ways, and an Aer run shows
 * the difference plainly:
 *
 *  - An error inside the **ladder** scrambles the work register, which moves it
 *    into some other orbit. The peaks do not move, because the transform of a
 *    comb depends on the spacing of its teeth and not on where the first tooth
 *    sits. What changes is the spacing, and only when the new orbit is shorter.
 *    For 15 with a = 7 three quarters of the residues still have an orbit of
 *    length 4, which is why this kind of error is survivable long past the
 *    point where a gate count says the circuit is dead.
 *  - An error in the **inverse QFT** acts on the counting register itself, and
 *    that is what blurs the peaks.
 *
 * `p2` is the depolarising error per two-qubit gate in Qiskit's convention,
 * where the channel leaves a two-qubit state alone 1 - 15p/16 of the time.
 *
 * Which way it errs: pessimistically, and on the QFT half. A Pauli error on a
 * high counting qubit often lands the outcome on a different peak rather than
 * nowhere, and this model counts every error as a total loss. Against Aer at
 * 1% per gate it puts 71% of the mass on the peaks where the measurement says
 * 80% at six counting qubits, and 53% against 66% at eight. On the ladder half
 * it agrees to better than a percent at both.
 */
export function noisyProbabilities(N, a, n, { p2 = 0, cost = null } = {}) {
  const size = 2 ** n
  const clean = countingProbabilities(periodFindingState(N, a, n))
  if (!p2) return clean

  const spec = cost || circuitCost(N, a, n)
  const survive = (gates) => (1 - (p2 * 15) / 16) ** gates
  const sLadder = survive(spec.ladderCx)
  const sQft = survive(spec.qftCx)

  // Where the register lands once the ladder has been disturbed.
  const scrambled = new Float64Array(size)
  for (const [len, weight] of orbitSizes(N, a)) {
    const comb = combDistribution(len, n)
    for (let k = 0; k < size; k += 1) scrambled[k] += weight * comb[k]
  }

  const out = new Float64Array(size)
  const flat = 1 / size
  for (let k = 0; k < size; k += 1) {
    const kept = sLadder * clean[k] + (1 - sLadder) * scrambled[k]
    out[k] = sQft * kept + (1 - sQft) * flat
  }
  return out
}

/**
 * The chance one shot ends in the true order, for any distribution.
 *
 * Split out from `successProbability` so the same rule can score a noisy run.
 * The period has to come back right, and no credit is given for an outcome
 * that reaches a factor by some other route: a search over multiples of the
 * convergent denominator would raise every number here to 100%, because such a
 * search is a classical hunt for the order and needs no measurement at all.
 */
export function successFrom(probs, N, a, n) {
  const order = multiplicativeOrder(a, N)
  if (!order) return { period: 0, factor: 0, order: null, usable: false }
  const usable = factorsFromOrder(N, a, order).factors !== null
  let period = 0
  for (let k = 0; k < probs.length; k += 1) {
    if (probs[k] < 1e-12) continue
    if (periodFromOutcome(k, n, a, N).r === order) period += probs[k]
  }
  return { period, factor: usable ? period : 0, order, usable }
}

/**
 * The outer loop: pick a base at random, run order finding once, repeat.
 *
 * Averaged over every base worth trying, including the ones that cannot work
 * at all because their order is odd. `attempts` is one over the mean success
 * rate, so it is the expected number of shots to the first pair of factors and
 * not a worst case.
 */
export function expectedAttempts(N, n) {
  const bases = coprimes(N)
  let total = 0
  let usable = 0
  for (const a of bases) {
    const rate = successFrom(countingProbabilities(periodFindingState(N, a, n)), N, a, n).factor
    total += rate
    if (rate > 0) usable += 1
  }
  const mean = bases.length ? total / bases.length : 0
  return { bases: bases.length, usable, mean, attempts: mean > 0 ? 1 / mean : Infinity }
}

/**
 * Chapter 16's arithmetic: Shor's algorithm.
 *
 * Shor's is the algorithm most often taught as a story. The story is that a
 * quantum computer factors numbers, and it is wrong in a way that survives
 * every retelling: a quantum computer does not factor anything. It finds the
 * period of one function. Everything else in the algorithm, including the
 * factoring, is arithmetic anyone can do by hand.
 *
 * So this module keeps the two halves apart and makes each of them checkable.
 *
 *  - The classical half comes straight out of lib/quantum/shor.js and is
 *    re-exported rather than reimplemented, so the lab and the chapter cannot
 *    disagree about what the reduction does or when it fails.
 *  - The quantum half is a statevector, cached per (N, a, n) because a figure
 *    that redraws on a slider drag would otherwise rebuild a 16384 amplitude
 *    register on every frame.
 *
 * The costs at the end are the one place the chapter quotes rather than
 * computes, and the sources are named where they are used: the classical cost
 * is the general number field sieve heuristic, and the quantum cost is the
 * Gidney and Ekera 2019 construction. Both are formulas rather than
 * measurements, and the chapter says so.
 */

import {
  TARGETS,
  combAfterWorkMeasurement,
  convergents,
  coprimes,
  countingProbabilities,
  expectedPeaks,
  factorsFromOrder,
  gcd,
  modpow,
  multiplicativeOrder,
  orbit,
  periodFindingState,
  periodFromOutcome,
  sampleOutcome,
  successProbability,
  textbookCounting,
  workBits,
} from '../../../lib/quantum/shor.js'

export {
  TARGETS,
  combAfterWorkMeasurement,
  convergents,
  coprimes,
  countingProbabilities,
  expectedPeaks,
  factorsFromOrder,
  gcd,
  modpow,
  multiplicativeOrder,
  orbit,
  periodFindingState,
  periodFromOutcome,
  sampleOutcome,
  successProbability,
  textbookCounting,
  workBits,
}

/* -- The simulation, cached ------------------------------- */

const cache = new Map()

/**
 * The counting register distribution for one choice of N, a and n.
 *
 * Cached on the three of them together. The register for N = 35 with nine
 * counting qubits is 32768 complex amplitudes, which is nothing to build once
 * and too much to build sixty times a second while a slider moves.
 */
export function distribution(N, a, n) {
  const key = `${N}:${a}:${n}`
  const hit = cache.get(key)
  if (hit) return hit
  const probs = Array.from(countingProbabilities(periodFindingState(N, a, n)))
  cache.set(key, probs)
  return probs
}

/** The same register with the transform left off, which is the flat comb. */
export function preTransform(N, a, n) {
  const key = `pre:${N}:${a}:${n}`
  const hit = cache.get(key)
  if (hit) return hit
  const probs = Array.from(
    countingProbabilities(periodFindingState(N, a, n, { throughQft: false })),
  )
  cache.set(key, probs)
  return probs
}

/* -- Part 02. The reduction ------------------------------- */

/**
 * The classical chain from a guess to a factor, step by step, including the
 * step where it gives up.
 *
 * Every row carries whether it held, because the failures are half the lesson.
 * Two of the three ways this chain ends are failures, and a reader who only
 * ever sees the successful path will not understand why the algorithm is
 * written as a loop.
 */
export function reductionChain(N, a) {
  const rows = []
  const common = gcd(a, N)
  rows.push({
    id: 'coprime',
    label: 'gcd(a, N)',
    value: String(common),
    holds: common === 1,
    note: common === 1
      ? 'a shares no factor with N, so the shortcut is closed and the period is needed.'
      : `a shares the factor ${common} with N. That is already an answer, and it is why this check comes first.`,
  })
  if (common !== 1) {
    return { rows, factors: [common, N / common].sort((p, q) => p - q), reason: 'lucky-gcd' }
  }

  const r = multiplicativeOrder(a, N)
  rows.push({
    id: 'order',
    label: 'order r of a mod N',
    value: String(r),
    holds: true,
    note: `r is the smallest exponent with a^r = 1 mod ${N}. This is the only line a quantum computer is needed for.`,
  })

  rows.push({
    id: 'even',
    label: 'is r even',
    value: r % 2 === 0 ? 'yes' : 'no',
    holds: r % 2 === 0,
    note: r % 2 === 0
      ? 'r is even, so a^(r/2) is a whole number that can be squared back to 1.'
      : 'r is odd, so there is no a^(r/2) to work with. Pick another a and start again.',
  })

  const outcome = factorsFromOrder(N, a, r)
  if (r % 2 !== 0) return { rows, factors: null, reason: outcome.reason, r }

  rows.push({
    id: 'half',
    label: 'a^(r/2) mod N',
    value: String(outcome.half),
    holds: outcome.half !== N - 1,
    note: outcome.half === N - 1
      ? `a^(r/2) is ${N - 1}, which is -1 mod ${N}. Then a^(r/2) + 1 is a multiple of N and both gcds are trivial. Pick another a.`
      : `Squaring this gives 1, so N divides (a^(r/2) - 1)(a^(r/2) + 1) while dividing neither factor on its own.`,
  })
  if (outcome.half === N - 1) return { rows, factors: null, reason: outcome.reason, r }

  rows.push({
    id: 'gcds',
    label: `gcd(${outcome.half} -/+ 1, ${N})`,
    value: outcome.factors ? outcome.factors.join(' and ') : 'trivial',
    holds: Boolean(outcome.factors),
    note: outcome.factors
      ? `Each gcd picks up one of the two ways N was split, so ${N} = ${outcome.factors[0]} times ${outcome.factors[1]}.`
      : 'Both gcds came back as 1 or as N, so this a says nothing. Pick another.',
  })

  return { rows, factors: outcome.factors, reason: outcome.reason, r }
}

/** How the bases for one N divide up between working and not working. */
export function baseCensus(N) {
  const bases = coprimes(N)
  const rows = bases.map((a) => {
    const r = multiplicativeOrder(a, N)
    const outcome = factorsFromOrder(N, a, r)
    return { a, r, factors: outcome.factors, reason: outcome.reason }
  })
  const good = rows.filter((row) => row.factors).length
  return { rows, good, total: rows.length, share: rows.length ? good / rows.length : 0 }
}

/* -- Part 08. How often one run works --------------------- */

/**
 * A batch of shots, tallied by what happened rather than by whether it worked.
 *
 * The four outcomes are different failures and a reader needs to tell them
 * apart: the register can land on an outcome that carries no period, the
 * period can come back odd, a^(r/2) can be -1, or the run can succeed. Only
 * the first of those is the quantum computer's fault.
 */
export function trialTally(N, a, n, shots, rng = Math.random) {
  const probs = distribution(N, a, n)
  const order = multiplicativeOrder(a, N)
  const tally = { ok: 0, noPeriod: 0, oddOrder: 0, minusOne: 0, trivial: 0 }
  const draws = []
  for (let i = 0; i < shots; i += 1) {
    const k = sampleOutcome(probs, rng)
    const { r } = periodFromOutcome(k, n, a, N)
    if (!r) {
      tally.noPeriod += 1
      draws.push({ k, r: null, reason: 'no-period' })
      continue
    }
    const outcome = factorsFromOrder(N, a, r)
    if (outcome.factors) tally.ok += 1
    else if (outcome.reason === 'odd-order') tally.oddOrder += 1
    else if (outcome.reason === 'minus-one') tally.minusOne += 1
    else tally.trivial += 1
    draws.push({ k, r, reason: outcome.reason, factors: outcome.factors })
  }
  return { tally, draws, shots, order }
}

/** Chance that at least one of `runs` shots works, from the exact per shot rate. */
export function atLeastOnce(rate, runs) {
  return 1 - (1 - rate) ** runs
}

/* -- Part 09. What it costs ------------------------------- */

export const KEY_SIZES = [15, 128, 512, 1024, 2048, 4096]

/**
 * Classical cost, from the general number field sieve heuristic:
 *   L = exp(1.923 * (ln N)^(1/3) * (ln ln N)^(2/3))
 *
 * A heuristic, not a theorem, and the constant is the one usually quoted. It
 * is the reason RSA key sizes are what they are: every doubling of the key
 * length multiplies this by far more than two.
 */
export function sieveOperations(bits) {
  const lnN = bits * Math.LN2
  const lnlnN = Math.log(lnN)
  return Math.exp(1.923 * Math.cbrt(lnN) * (lnlnN ** (2 / 3)))
}

/**
 * Quantum cost, from Gidney and Ekera 2019:
 *   logical qubits  = 3n + 0.002 n lg n
 *   Toffoli gates   = 0.3 n^3 + 0.0005 n^3 lg n
 *
 * The cube is the thing to notice. Doubling the key size multiplies the work
 * by about eight, where it multiplies the sieve by a factor that keeps
 * growing. That gap is the whole claim, and it is a claim about scaling rather
 * than about any machine that exists.
 */
export function shorCost(bits) {
  const lg = Math.log2(bits)
  const logicalQubits = 3 * bits + 0.002 * bits * lg
  const toffoli = 0.3 * bits ** 3 + 0.0005 * bits ** 3 * lg
  return { logicalQubits, toffoli }
}

/**
 * One row of the cost table, with both sides put in units a reader can hold.
 *
 * The two conversion rates are the ones that turn a logical count into a
 * machine, and both are estimates. Three thousand physical qubits per logical
 * qubit is a surface code patch at a realistic error rate plus its share of
 * the magic state factories, which is where most of the hardware goes. A
 * hundred thousand Toffoli gates a second is a surface code cycle time of
 * about a microsecond with the distillation pipelined behind it. Together they
 * put 2048 bit RSA at roughly twenty million physical qubits for about eight
 * hours, which is the figure Gidney and Ekera report.
 */
export function costRow(bits, { physicalPerLogical = 3000, toffoliPerSecond = 1e5 } = {}) {
  const classical = sieveOperations(bits)
  const { logicalQubits, toffoli } = shorCost(bits)
  return {
    bits,
    classicalOps: classical,
    // A very generous classical machine: a million million operations a
    // second, run flat out.
    classicalYears: classical / 1e12 / (3600 * 24 * 365),
    logicalQubits,
    toffoli,
    physicalQubits: logicalQubits * physicalPerLogical,
    hours: toffoli / toffoliPerSecond / 3600,
  }
}

/* -- Part 10. The claims table ---------------------------- */

export const CLAIMS = [
  {
    id: 'factors',
    text: 'A quantum computer factors the number.',
    holds: false,
    why: 'It finds the period of a^x mod N and nothing else. The reduction from factoring to period finding, and the gcd that turns the period into factors, are classical arithmetic that predates quantum computing by centuries. A run that finds the period on a quantum computer still does its factoring on a laptop.',
  },
  {
    id: 'parallel',
    text: 'It works by trying every exponent at once.',
    holds: false,
    why: 'The register does hold every exponent, and measuring it would return exactly one of them chosen at random, which is worth nothing. The speedup comes from the transform, which arranges for the wrong answers to cancel and the answer to pile up. Superposition without interference is just an expensive coin.',
  },
  {
    id: 'periodhard',
    text: 'Finding the period is hard classically because computing a^x mod N is hard.',
    holds: false,
    why: 'a^x mod N is cheap for any single x, by repeated squaring. What is hard is that r can be as large as N, so a classical search walks through exponentially many values in the size of N. The quantum computer never walks the sequence. It measures a property of the whole of it at once.',
  },
  {
    id: 'once',
    text: 'One run of the circuit gives the answer.',
    holds: false,
    why: 'A run gives one integer near a multiple of 2^n over r, and there is a real chance it carries no usable period at all. Even a perfect run can land on a base whose order is odd, which factors nothing. The algorithm is a repeat until success loop, and each attempt is cheap enough that this does not matter.',
  },
  {
    id: 'exponential',
    text: 'Shor is exponentially faster than any classical method.',
    holds: false,
    why: 'It is exponentially faster than the best known classical method. Nobody has proved that factoring is hard for classical computers, so the separation is a statement about what is known rather than about what is possible. That distinction is why the claim is usually written as superpolynomial speedup over the number field sieve.',
  },
  {
    id: 'today',
    text: 'Current quantum computers can run it on real keys.',
    holds: false,
    why: 'The published demonstrations factor 15, 21 and a handful of other numbers, and several of them quietly use the answer to simplify the circuit. A 2048 bit key needs a few thousand logical qubits held stable through billions of Toffoli gates, which is roughly twenty million physical qubits running for hours. No device is within several orders of magnitude of that.',
  },
  {
    id: 'rsa',
    text: 'The threat to RSA is a reason to act now.',
    holds: true,
    why: 'Encrypted traffic can be recorded today and decrypted whenever a machine exists, so anything that must stay secret for twenty years is already exposed. That is why standards bodies picked post-quantum replacements before any machine could run this algorithm at scale.',
  },
]

export function claimById(id) {
  return CLAIMS.find((claim) => claim.id === id) ?? null
}

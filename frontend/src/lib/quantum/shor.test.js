import { describe, expect, it } from 'vitest'
import {
  gcd, modpow, multiplicativeOrder, coprimes, factorsFromOrder, convergents,
  periodFromOutcome, workBits, textbookCounting, periodFindingState,
  countingProbabilities, workProbabilities, combAfterWorkMeasurement,
  expectedPeaks, runTrial, successProbability,
  ladder, synthesisCX, qftCX, circuitCost, orbitSizes, combDistribution,
  noisyProbabilities, successFrom, expectedAttempts,
} from './shor.js'

// A tiny seeded generator, so a trial that draws an outcome is reproducible.
function mulberry32(seed) {
  let t = seed >>> 0
  return () => {
    t += 0x6d2b79f5
    let x = t
    x = Math.imul(x ^ (x >>> 15), x | 1)
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61)
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296
  }
}

const sum = (probs) => probs.reduce((s, v) => s + v, 0)

describe('the classical half', () => {
  it('reduces factoring to the order, and fails the two ways it is supposed to', () => {
    expect(multiplicativeOrder(7, 15)).toBe(4)
    expect(factorsFromOrder(15, 7, 4)).toMatchObject({ factors: [3, 5], half: 4, reason: 'ok' })
    // An odd order carries no square root of 1, so there is nothing to split.
    expect(multiplicativeOrder(4, 15)).toBe(2)
    expect(multiplicativeOrder(2, 7)).toBe(3)
    expect(factorsFromOrder(7, 2, 3).reason).toBe('odd-order')
    // a^(r/2) = -1 is the other failure: both gcds come back trivial.
    expect(modpow(14, 1, 15)).toBe(14)
    expect(factorsFromOrder(15, 14, 2)).toMatchObject({ reason: 'minus-one', half: 14 })
    expect(gcd(6, 15)).toBe(3)
  })

  it('reads a period out of a measurement by continued fractions', () => {
    // 192 / 256 = 3/4, and the expansion returns the 4.
    expect(periodFromOutcome(192, 8, 7, 15).r).toBe(4)
    expect(convergents(192, 256).map((c) => c.q)).toEqual([1, 1, 4])
    // 128 / 256 = 1/2 gives 2, and 7^2 = 4 is not 1, so the shot carries nothing.
    expect(periodFromOutcome(128, 8, 7, 15).r).toBeNull()
    // Nor does the outcome 0, which is the one every run produces.
    expect(periodFromOutcome(0, 8, 7, 15).r).toBeNull()
  })

  it('sizes the registers the way the textbook argument does', () => {
    expect(workBits(15)).toBe(4)
    expect(workBits(21)).toBe(5)
    expect(workBits(35)).toBe(6)
    expect(textbookCounting(15)).toBe(8)
    expect(coprimes(15)).toEqual([2, 4, 7, 8, 11, 13, 14])
  })
})

describe('the quantum half', () => {
  it('builds a normalised state whose work register holds the orbit of 1', () => {
    const state = periodFindingState(15, 7, 6)
    expect(sum(countingProbabilities(state))).toBeCloseTo(1, 12)
    const work = workProbabilities(state)
    // Only 1, 7, 4 and 13 are ever reached, each a quarter of the time.
    for (const y of [1, 7, 4, 13]) expect(work[y]).toBeCloseTo(0.25, 12)
    expect(work[0] + work[2] + work[3] + work[5]).toBeCloseTo(0, 12)
    expect(combAfterWorkMeasurement(15, 7, 6, 7).teeth.slice(0, 3)).toEqual([1, 5, 9])
  })

  it('puts the peaks exactly on the multiples of 2^n / r when r divides 2^n', () => {
    const probs = countingProbabilities(periodFindingState(15, 7, 8))
    expect(expectedPeaks(8, 4)).toEqual([0, 64, 128, 192])
    for (const k of [0, 64, 128, 192]) expect(probs[k]).toBeCloseTo(0.25, 10)
    expect(probs[65]).toBeLessThan(1e-9)
  })

  it('matches the closed-form comb distribution, including when r does not divide 2^n', () => {
    for (const [N, a, n] of [[15, 7, 8], [21, 2, 8], [35, 3, 7], [33, 5, 7]]) {
      const r = multiplicativeOrder(a, N)
      const exact = countingProbabilities(periodFindingState(N, a, n))
      const closed = combDistribution(r, n)
      let worst = 0
      for (let k = 0; k < exact.length; k += 1) worst = Math.max(worst, Math.abs(exact[k] - closed[k]))
      expect(worst).toBeLessThan(1e-12)
    }
    // 6 does not divide 256, so a peak that would sit at 42.67 is spread over
    // its two neighbours instead of standing on one integer.
    const spread = combDistribution(6, 8)
    expect(spread[0]).toBeCloseTo(1 / 6, 3)
    expect(spread[43]).toBeCloseTo(0.114, 3)
    expect(spread[42]).toBeCloseTo(0.0285, 4)
    expect(spread[42] + spread[43]).toBeLessThan(spread[0])
  })

  it('succeeds well under half the time, which is why the algorithm is a loop', () => {
    // Four peaks, and only two of them carry a denominator that checks out.
    expect(successProbability(15, 7, 8).period).toBeCloseTo(0.5, 9)
    expect(successProbability(21, 2, 8).factor).toBeCloseTo(0.3229131857, 9)
    expect(successProbability(35, 3, 9).factor).toBeCloseTo(0.3125672744, 9)
    // An odd order is unusable however sharp the peaks are.
    expect(successProbability(7, 2, 8)).toMatchObject({ usable: false, factor: 0 })
    expect(expectedAttempts(15, 8).attempts).toBeCloseTo(2.3333, 3)
    expect(expectedAttempts(21, 8).attempts).toBeCloseTo(4.8000, 3)
  })

  it('takes the gcd shortcut when the base is not coprime, without a circuit', () => {
    const trial = runTrial(15, 6, 8, mulberry32(3))
    expect(trial).toMatchObject({ lucky: true, reason: 'lucky-gcd', factors: [3, 5], k: null })
  })

  it('draws outcomes from that distribution and recovers the order from them', () => {
    const rng = mulberry32(11)
    let won = 0
    for (let i = 0; i < 400; i += 1) if (runTrial(15, 7, 8, rng).factors) won += 1
    expect(won / 400).toBeGreaterThan(0.4)
    expect(won / 400).toBeLessThan(0.6)
  })
})

describe('what the circuit costs', () => {
  // Reference counts printed by Qiskit 2.4: the same circuit transpiled to
  // basis_gates=["cx","rz","sx","x"] at optimisation level 1, with each
  // controlled multiplier handed to the transpiler as a permutation matrix.
  //   N = 15, a = 7, n = 8:   540 cx   (2 non-identity multipliers)
  //   N = 21, a = 2, n = 8:  8100 cx   (8 non-identity multipliers)
  //   N = 35, a = 3, n = 8: 33188 cx   (8 non-identity multipliers)
  //   the inverse QFT alone: 39 cx at n = 6, 68 cx at n = 8
  it('counts the inverse QFT exactly', () => {
    expect(qftCX(6)).toBe(39)
    expect(qftCX(8)).toBe(68)
  })

  it('predicts the transpiled two-qubit count to within 7%', () => {
    const measured = { 15: 540, 21: 8100, 35: 33188 }
    for (const [N, a] of [[15, 7], [21, 2], [35, 3]]) {
      const model = circuitCost(N, a, 8).cx
      expect(Math.abs(model - measured[N]) / measured[N]).toBeLessThan(0.07)
    }
    expect(synthesisCX(5)).toBe(252)
    expect(synthesisCX(6)).toBe(1020)
  })

  it('shows that most of the ladder for 15 is the identity, and only because r is known', () => {
    const rows = ladder(15, 7, 8)
    expect(rows.map((row) => row.multiplier)).toEqual([7, 4, 1, 1, 1, 1, 1, 1])
    // a^(2^j) = 1 as soon as 4 divides 2^j, which is the order itself.
    expect(circuitCost(15, 7, 8)).toMatchObject({ multipliers: 2, trivial: 6 })
    expect(circuitCost(15, 7, 8, { skipTrivial: false }).multipliers).toBe(8)
    // 21 gives that saving away: 2 has order 6, which no power of two divides.
    expect(circuitCost(21, 2, 8).trivial).toBe(0)
    expect(circuitCost(21, 2, 8).cx).toBeGreaterThan(circuitCost(15, 7, 8).cx * 10)
  })
})

describe('what noise does to it', () => {
  it('leaves the peaks in place when only the ladder is disturbed', () => {
    // Aer, depolarizing_error(0.01, 2) on the ladder's gates only: all of the
    // mass stays on the four peaks, and the order still comes back 38% of the
    // time against 50% on a perfect device.
    const cost = { ...circuitCost(15, 7, 6), qftCx: 0 }
    const probs = noisyProbabilities(15, 7, 6, { p2: 0.01, cost })
    const onPeak = [0, 16, 32, 48].reduce((s, k) => s + probs[k], 0)
    expect(onPeak).toBeCloseTo(1, 6)
    expect(successFrom(probs, 15, 7, 6).factor).toBeCloseTo(0.376, 3)
  })

  it('blurs them when the inverse QFT is disturbed, and errs pessimistically', () => {
    // Aer measures 80% of the mass on the peaks at 1% per two-qubit gate and a
    // 33% recovery rate. The model says 71% and 32%: it counts every error as a
    // total loss, where a Pauli on a high counting qubit often lands the
    // outcome on a different peak.
    const probs = noisyProbabilities(15, 7, 6, { p2: 0.01 })
    const onPeak = [0, 16, 32, 48].reduce((s, k) => s + probs[k], 0)
    expect(onPeak).toBeCloseTo(0.712, 3)
    expect(onPeak).toBeLessThan(0.8031)
    expect(successFrom(probs, 15, 7, 6).factor).toBeCloseTo(0.318, 3)
    expect(sum(probs)).toBeCloseTo(1, 10)
    // Eight counting qubits is what the lab and the code track both use: Aer
    // measures 66% on the peaks and a 35% recovery rate there, against 53%
    // and 28% here. Pessimistic in the same direction and by a similar margin.
    const wide = noisyProbabilities(15, 7, 8, { p2: 0.01 })
    expect([0, 64, 128, 192].reduce((s, k) => s + wide[k], 0)).toBeCloseTo(0.534, 3)
    expect(successFrom(wide, 15, 7, 8).factor).toBeCloseTo(0.2795, 4)
  })

  it('is exactly the clean distribution when the device is perfect', () => {
    const clean = countingProbabilities(periodFindingState(15, 7, 6))
    const probs = noisyProbabilities(15, 7, 6, { p2: 0 })
    expect([...probs]).toEqual([...clean])
  })

  it('knows which orbits the work register can fall into', () => {
    // 0, 5, 10 and 15 are fixed by multiplication by 7, so a quarter of the
    // register's values carry no period at all. The rest keep an orbit of 4,
    // which is why a scrambled ladder is not a dead run.
    expect([...orbitSizes(15, 7)].sort()).toEqual([[1, 0.25], [4, 0.75]])
    const sizes = [...orbitSizes(21, 2)]
    expect(sizes.reduce((s, [, w]) => s + w, 0)).toBeCloseTo(1, 12)
    expect(sizes.some(([len]) => len === 6)).toBe(true)
  })
})

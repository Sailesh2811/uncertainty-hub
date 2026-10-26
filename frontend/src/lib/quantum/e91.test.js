import { describe, it, expect } from 'vitest'
import {
  bobConditional, bb84Ket, siftedError, wernerQber, CLASSICAL_SOURCE, monogamyBound, eveBound, diRate, diRateRaw,
  bb84Rate, wernerPoint, DI_WERNER_V, DI_WERNER_Q, BB84_THRESHOLD_Q, lossyPoint, DI_ETA_THRESHOLD, playE91,
  expectedE91, CHSH_ANGLES, TSIRELSON, noisyBell, chsh,
} from './e91.js'
import { densityOf, PAIRS, blochOf, maxDiff, seededRng, binaryEntropy } from './densityMatrix.js'

const bell = densityOf(PAIRS['Φ+'])
const close = (a, b, tol = 1e-9) => expect(Math.abs(a - b)).toBeLessThan(tol)

describe('BBM92', () => {
  it('Alice measuring Φ+ leaves Bob in exactly the BB84 state she would have sent', () => {
    for (const [basis, angle] of [['Z', 0], ['X', 90]]) {
      for (const x of [0, 1]) {
        const { p, rho } = bobConditional(bell, angle, x)
        close(p, 0.5)
        expect(maxDiff(rho, densityOf(bb84Ket(x, basis)))).toBeLessThan(1e-12)
      }
    }
  })

  it('a Werner pair leaves Bob a Bloch vector of length v, so Q = (1 − v)/2', () => {
    const { rho } = bobConditional(noisyBell(0.9), 90, 0)
    close(blochOf(rho).x, 0.9)
    for (const v of [1, 0.9, 0.7]) {
      close(siftedError(noisyBell(v), 0), wernerQber(v))
      close(siftedError(noisyBell(v), 90), wernerQber(v))
    }
    close(wernerQber(0.9), 0.05)
  })
})

describe('the untrusted source and monogamy', () => {
  it('|00⟩ or |11⟩ at random: no Z error, 50% X error, S = √2', () => {
    close(siftedError(CLASSICAL_SOURCE, 0), 0)
    close(siftedError(CLASSICAL_SOURCE, 90), 0.5)
    close(chsh(CLASSICAL_SOURCE, CHSH_ANGLES), Math.SQRT2)
  })

  it('S_AB² + S_AC² ≤ 8: 2√2 leaves 0, 2.5 leaves 1.32, 2 leaves 2', () => {
    close(monogamyBound(TSIRELSON), 0, 1e-6)
    expect(monogamyBound(2.5)).toBeCloseTo(1.323, 3)
    close(monogamyBound(2), 2)
  })
})

describe('the device-independent rate', () => {
  it('a perfect pair gives one bit; S = 2 leaves Eve everything', () => {
    close(diRate(TSIRELSON, 0), 1)
    close(eveBound(2), 1)
    expect(diRate(2, 0)).toBe(0)
  })

  it('Werner v = 0.9: S = 2.546, Q = 0.05, r = 0.225 against BB84 0.427', () => {
    const { S, Q } = wernerPoint(0.9)
    expect(S).toBeCloseTo(2.546, 3)
    expect(binaryEntropy(Q)).toBeCloseTo(0.286, 3)
    expect(eveBound(S)).toBeCloseTo(0.489, 3)
    expect(diRate(S, Q)).toBeCloseTo(0.225, 3)
    expect(bb84Rate(Q)).toBeCloseTo(0.427, 3)
  })

  it('the Werner threshold: v = 0.857, Q = 7.1%, S = 2.424; BB84 reaches 11.0%', () => {
    expect(DI_WERNER_V).toBeCloseTo(0.857, 3)
    expect(DI_WERNER_Q).toBeCloseTo(0.0715, 4)
    expect(TSIRELSON * DI_WERNER_V).toBeCloseTo(2.424, 3)
    expect(BB84_THRESHOLD_Q).toBeCloseTo(0.110, 3)
    close(diRateRaw(TSIRELSON * DI_WERNER_V, DI_WERNER_Q), 0, 1e-9)
  })

  it('lossy detectors: Q = η(1 − η); η = 0.95 gives r = 0.251; η = 0.90 violates but gives no key; threshold 0.923', () => {
    const p95 = lossyPoint(1, 0.95)
    expect(p95.S).toBeCloseTo(2.558, 3)
    close(p95.Q, 0.95 * 0.05)
    expect(p95.rate).toBeCloseTo(0.251, 3)
    const p90 = lossyPoint(1, 0.9)
    expect(p90.S).toBeCloseTo(2.311, 3)
    close(p90.Q, 0.09)
    expect(p90.rate).toBe(0)
    expect(DI_ETA_THRESHOLD).toBeCloseTo(0.923, 3)
    expect(lossyPoint(1, DI_ETA_THRESHOLD).S).toBeCloseTo(2.422, 3)
  })
})

describe('a batch of E91 rounds', () => {
  it('splits key, test and discarded rounds and estimates S and Q near the exact values', () => {
    const r = playE91(noisyBell(0.9), { rounds: 20000, rng: seededRng(3) })
    expect(r.key + r.testCount + r.discarded).toBe(20000)
    const want = expectedE91(noisyBell(0.9))
    expect(Math.abs(r.S - want.S)).toBeLessThan(0.1)
    expect(Math.abs(r.Q - want.Q)).toBeLessThan(0.02)
  })

  it('is reproducible from its seed', () => {
    const a = playE91(bell, { rounds: 500, rng: seededRng(7) })
    const b = playE91(bell, { rounds: 500, rng: seededRng(7) })
    expect(a).toEqual(b)
    expect(a.Q).toBe(0)
  })
})

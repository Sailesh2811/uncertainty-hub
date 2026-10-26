import { describe, it, expect } from 'vitest'
import {
  h, noisyPair, countErrors, cascadeBlockSize, binaryCost, runCascade, cascadeEfficiency, meanEfficiency, F_CASCADE,
  toeplitzSeed, toeplitzEntry, toeplitzHash, extractableBits, secretFractionF, hoeffdingDelta, finiteKeyLength,
  finiteFraction, minimumBlock, poisson, multiPhoton, GYS, transmittance, linkObservables, singlePhoton,
  decoyRate, gllpRate, optimalMu, maxDistance, formatSci,
} from './qkdPipeline.js'
import { ABORT_QBER } from './bb84.js'

describe('error patterns', () => {
  it('flips exactly round(Q n) bits, the same ones for the same seed', () => {
    const a = noisyPair(1000, 0.03, 5)
    expect(countErrors(a.alice, a.bob)).toBe(30)
    expect(noisyPair(1000, 0.03, 5).bob).toEqual(a.bob)
    expect(noisyPair(1000, 0.03, 6).bob).not.toEqual(a.bob)
  })
})

describe('Cascade', () => {
  it('sizes the first block at about 0.73/Q and BINARY at ⌈log2 k⌉', () => {
    expect(cascadeBlockSize(0.03)).toBe(24)
    expect(cascadeBlockSize(0.08)).toBe(9)
    expect(binaryCost(24)).toBe(5)
    expect(binaryCost(8)).toBe(3)
  })

  it('finds a single error in one block with log2 k parities', () => {
    const alice = Array(16).fill(0)
    const bob = alice.slice()
    bob[11] = 1
    const run = runCascade(alice, bob, 0.73 / 16, { passes: 1 })
    expect(run.k1).toBe(16)
    expect(run.errorsLeft).toBe(0)
    expect(run.leaked).toBe(1 + 4)
  })

  it('cannot see two errors in one block on its own', () => {
    const alice = Array(16).fill(0)
    const bob = alice.slice()
    bob[2] = 1
    bob[9] = 1
    const run = runCascade(alice, bob, 0.73 / 16, { passes: 1 })
    expect(run.errorsLeft).toBe(2)
    expect(run.leaked).toBe(1)
  })

  it('reconciles a 10,000-bit key at Q = 3%: 2,239 parities, f = 1.152, nothing left', () => {
    const r = cascadeEfficiency(10000, 0.03, { seed: 1 })
    expect(r.errorsLeft).toBe(0)
    expect(r.leaked).toBe(2239)
    expect(r.f).toBeCloseTo(1.152, 3)
    expect(r.passes.map((p) => p.blockSize)).toEqual([24, 48, 96, 192])
    expect(r.passes[0].errorsLeft).toBe(136)
    expect(r.passes[1].reopened).toBe(67)
    expect(r.passes[1].errorsLeft).toBe(2)
    expect(r.passes.reduce((t, p) => t + p.blockParities + p.binaryParities, 0)).toBe(r.leaked)
    expect(countErrors(noisyPair(10000, 0.03, 1).alice, r.corrected)).toBe(0)
  })

  it('averages f ≈ 1.16 over five seeds, the F_CASCADE the chapter uses', () => {
    const m = meanEfficiency(10000, 0.03)
    expect(m.f).toBeCloseTo(1.158, 3)
    expect(Number(m.f.toFixed(2))).toBe(F_CASCADE)
    expect(m.errorsLeft).toBe(0)
  })

  it('formats rates as 2.23 × 10⁻⁴', () => {
    expect(formatSci(2.2259e-4)).toBe('2.23 × 10⁻⁴')
    expect(formatSci(9.999e-5)).toBe('1.00 × 10⁻⁴')
    expect(formatSci(-1e-6)).toBe('−1.00 × 10⁻⁶')
  })
})

describe('leakage', () => {
  it('h(0.03) = 0.194, so the Shannon limit for 10,000 bits is 1,944', () => {
    expect(h(0.03)).toBeCloseTo(0.1944, 4)
    expect(Math.round(10000 * h(0.03))).toBe(1944)
    expect(Math.round(1.16 * 10000 * h(0.03))).toBe(2255)
  })
})

describe('Toeplitz hashing', () => {
  it('is constant along diagonals', () => {
    const s = toeplitzSeed(8, 4, 3)
    for (let i = 1; i < 4; i++) for (let j = 1; j < 8; j++) {
      expect(toeplitzEntry(s, 8, i, j)).toBe(toeplitzEntry(s, 8, i - 1, j - 1))
    }
  })

  it('is universal: two different inputs collide for exactly 1/2^m of the seeds', () => {
    const n = 5
    const m = 2
    const x = [1, 0, 1, 1, 0]
    const y = [0, 0, 1, 0, 1]
    let collide = 0
    const total = 2 ** (n + m - 1)
    for (let v = 0; v < total; v++) {
      const s = Array.from({ length: n + m - 1 }, (_, i) => (v >> i) & 1)
      if (toeplitzHash(x, m, s).join('') === toeplitzHash(y, m, s).join('')) collide += 1
    }
    expect(collide / total).toBe(1 / 2 ** m)
  })

  it('extracts H_min − 2 log2(1/ε) bits', () => {
    expect(extractableBits(1000, 1e-10)).toBe(933)
    expect(2 * Math.log2(1e10)).toBeCloseTo(66.4, 1)
  })

  it('asymptotic fraction 1 − h − f h: 0.611 at f = 1, 0.580 at f = 1.16; zero near 11% at f = 1', () => {
    expect(secretFractionF(0.03, 1)).toBeCloseTo(0.611, 3)
    expect(secretFractionF(0.03, 1.16)).toBeCloseTo(0.580, 3)
    expect(secretFractionF(ABORT_QBER, 1)).toBeCloseTo(0, 9)
  })
})

describe('finite keys', () => {
  it('lists every subtraction for the 10,000-bit block at Q = 3%', () => {
    const L = finiteKeyLength({ n: 10000, q: 0.03, leak: 2239 })
    expect(L.delta).toBeCloseTo(0.0339, 4)
    expect(L.qPhase).toBeCloseTo(0.0639, 4)
    expect(Math.round(L.phase)).toBe(3429)
    expect(L.verify).toBeCloseTo(33.2, 1)
    expect(L.pa).toBeCloseTo(66.4, 1)
    expect(L.length).toBe(4232)
    expect(hoeffdingDelta(10000, 1e-10)).toBeCloseTo(L.delta, 12)
  })

  it('small blocks give no key: none below 696 bits at Q = 3%', () => {
    expect(minimumBlock(0.03)).toBe(696)
    expect(finiteFraction(500, 0.03)).toBe(0)
    expect(finiteFraction(1000, 0.03)).toBeCloseTo(0.098, 3)
    expect(finiteFraction(1e4, 0.03)).toBeCloseTo(0.422, 3)
    expect(finiteFraction(1e6, 0.03)).toBeCloseTo(0.563, 3)
    expect(finiteFraction(1e12, 0.03)).toBeLessThan(secretFractionF(0.03, F_CASCADE))
  })
})

describe('weak pulses', () => {
  it('at μ = 0.1: P(0) = 0.905, P(1) = 0.0905, P(n ≥ 2) = 0.00468', () => {
    expect(poisson(0.1, 0)).toBeCloseTo(0.9048, 4)
    expect(poisson(0.1, 1)).toBeCloseTo(0.0905, 4)
    expect(multiPhoton(0.1)).toBeCloseTo(0.00468, 5)
    expect(multiPhoton(0.1) / (1 - poisson(0.1, 0))).toBeCloseTo(0.0492, 4)
    let total = 0
    for (let n = 0; n < 20; n++) total += poisson(0.7, n)
    expect(total).toBeCloseTo(1, 12)
  })

  it('at 25 km and μ = 0.1 the multi-photon pulses outnumber the clicks', () => {
    const { Q } = linkObservables(25, 0.1)
    expect(Q).toBeCloseTo(1.344e-3, 6)
    expect(multiPhoton(0.1) / Q).toBeCloseTo(3.48, 2)
    expect(linkObservables(0, 0.1).Q).toBeLessThan(multiPhoton(0.1))
  })
})

describe('decoy states (Lo, Ma and Chen 2005, GYS parameters)', () => {
  it('reduces to the right limits', () => {
    expect(transmittance(0)).toBe(GYS.etaBob)
    expect(transmittance(100)).toBeCloseTo(GYS.etaBob * 10 ** -2.1, 12)
    const dark = linkObservables(1000, 0.5)
    expect(dark.E).toBeCloseTo(0.5, 3)
    const clear = linkObservables(0, 0.5, { ...GYS, y0: 0 })
    expect(clear.E).toBeCloseTo(GYS.ed, 12)
  })

  it('the 50 km worked example', () => {
    const mu = 0.479
    const { eta, Q, E } = linkObservables(50, mu)
    expect(eta).toBeCloseTo(4.011e-3, 6)
    expect(Q).toBeCloseTo(1.921e-3, 6)
    expect(E).toBeCloseTo(0.0334, 4)
    const { Y1, e1, Q1 } = singlePhoton(50, mu)
    expect(Y1).toBeCloseTo(4.012e-3, 6)
    expect(e1).toBeCloseTo(0.0332, 4)
    expect(Q1).toBeCloseTo(1.190e-3, 6)
    expect(decoyRate(50, mu)).toBeCloseTo(2.226e-4, 7)
  })

  it('optimal μ is about 0.49 at 0 km with decoys, and tiny without', () => {
    const d0 = optimalMu(0, true)
    expect(d0.mu).toBeCloseTo(0.486, 3)
    expect(d0.rate).toBeCloseTo(2.555e-3, 6)
    const g0 = optimalMu(0, false)
    expect(g0.mu).toBeCloseTo(0.0264, 4)
    expect(g0.rate).toBeCloseTo(1.529e-4, 7)
    expect(optimalMu(50, true).mu).toBeCloseTo(0.479, 3)
    expect(optimalMu(50, true).rate).toBeCloseTo(2.226e-4, 7)
    expect(optimalMu(50, false).rate).toBeLessThanOrEqual(0)
    expect(gllpRate(0, 0.1)).toBeLessThan(0)
  })

  it('reaches 142 km with decoys and 40 km without', () => {
    expect(maxDistance(true)).toBeCloseTo(142.2, 1)
    expect(maxDistance(false)).toBeCloseTo(40.2, 1)
  })
})

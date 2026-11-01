import { describe, it, expect } from 'vitest'
import {
  GOOD_BASIS, BAD_BASIS, UNIMODULAR, mulBasis, det2, norm, orthogonality, gramSchmidt, gaussReduce,
  shortestByEnum, coordinates, babai, closestByEnum, TARGET, TARGET_MISS, lambda1, decodeSweep, DECODE_POINT,
  lll, LLL_EXAMPLE, lllGuarantee, lllTypical, sieveLog2,
  cbd, cbdPmf, cbdVariance, polyMul, ringMatrix, matVec, RING_WORKED, seededRng,
  KEM_TOY, kemFlow, kemTrials, kemNoiseVariance, kemFailureEstimate, kemKeygen, kemEncrypt, kemDecrypt, kemNoise,
  toySizes, toyHash, LEAK_SECRET, SIG_TOY, leakExperiment, acceptance, toySigKeygen, toySign, toyVerify,
  MLKEM, MLDSA,
} from './lattice.js'

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)
const same = (p, q) => p[0] === q[0] && p[1] === q[1]

describe('2D lattices', () => {
  it('the bad basis is the good one times a unimodular matrix, so it spans the same lattice', () => {
    expect(BAD_BASIS).toEqual([[20, 13], [27, 19]])
    expect(det2(UNIMODULAR)).toBe(1)
    expect(det2(GOOD_BASIS)).toBe(29)
    expect(det2(BAD_BASIS)).toBe(29)
    // The inverse of U is an integer matrix, so the good basis comes back.
    expect(mulBasis([[3, -2], [-4, 3]], BAD_BASIS)).toEqual(GOOD_BASIS)
  })

  it('measures how square each basis is', () => {
    close(orthogonality(GOOD_BASIS), 0.93499753, 6)
    close(orthogonality(BAD_BASIS), 0.0368238, 6)
    expect(norm(GOOD_BASIS[0])).toBeCloseTo(6.083, 3)
    expect(norm(GOOD_BASIS[1])).toBeCloseTo(5.099, 3)
    expect(norm(BAD_BASIS[0])).toBeCloseTo(23.854, 3)
    expect(norm(BAD_BASIS[1])).toBeCloseTo(33.015, 3)
    expect((Math.asin(orthogonality(BAD_BASIS)) * 180) / Math.PI).toBeCloseTo(2.11, 2)
  })

  it('Gauss reduction turns the bad basis into a shortest-first good one in three steps', () => {
    const g = gaussReduce(BAD_BASIS)
    expect(g.basis).toEqual([[-1, -5], [6, 1]])
    expect(g.steps.map((s) => s.m)).toEqual([1, 3, -1])
    expect(g.steps.map((s) => s.after)).toEqual([[7, 6], [-1, -5], [6, 1]])
    close(norm(g.basis[0]), shortestByEnum(GOOD_BASIS).length)
  })

  it('the shortest vector has length √26', () => {
    close(shortestByEnum(GOOD_BASIS).length, Math.sqrt(26))
    close(lambda1(BAD_BASIS), Math.sqrt(26))
  })

  it('Babai with the good basis finds the closest point; with the bad basis it lands far away', () => {
    const g = babai(GOOD_BASIS, TARGET)
    expect(g.x[0]).toBeCloseTo(26.5 / 29, 9)
    expect(g.x[1]).toBeCloseTo(61.4 / 29, 9)
    expect(g.c).toEqual([1, 2])
    expect(g.p).toEqual([8, 11])
    close(g.distance, Math.sqrt(0.41))
    const b = babai(BAD_BASIS, TARGET)
    expect(b.c).toEqual([-6, 5])
    expect(b.p).toEqual([15, 17])
    expect(b.distance).toBeCloseTo(9.220, 3)
    expect(closestByEnum(GOOD_BASIS, TARGET).p).toEqual([8, 11])
  })

  it('even a good basis can round to a point that is not the closest', () => {
    expect(babai(GOOD_BASIS, TARGET_MISS).p).toEqual([13, 7])
    expect(babai(GOOD_BASIS, TARGET_MISS).distance).toBeCloseTo(3.406, 3)
    expect(closestByEnum(GOOD_BASIS, TARGET_MISS).p).toEqual([14, 12])
    expect(closestByEnum(GOOD_BASIS, TARGET_MISS).distance).toBeCloseTo(2.683, 3)
  })

  it('coordinates invert the basis', () => {
    const x = coordinates(BAD_BASIS, [15, 17])
    close(x[0], -6)
    close(x[1], 5)
  })

  it('decodes a noisy point: always below λ1/2, and a bad basis fails long before', () => {
    expect(lambda1(GOOD_BASIS) / 2).toBeCloseTo(2.55, 2)
    expect(decodeSweep(GOOD_BASIS, DECODE_POINT, 2)).toEqual({ angles: 36, closest: 36, rounding: 36 })
    expect(decodeSweep(BAD_BASIS, DECODE_POINT, 2).rounding).toBe(6)
    expect(decodeSweep(BAD_BASIS, DECODE_POINT, 1).rounding).toBe(10)
    expect(decodeSweep(GOOD_BASIS, DECODE_POINT, 3).closest).toBe(24)
    expect(decodeSweep(GOOD_BASIS, DECODE_POINT, 3.5).closest).toBe(0)
  })
})

describe('LLL', () => {
  it('agrees with Gauss in 2D and reduces the 3D example to short vectors', () => {
    expect(lll(BAD_BASIS).basis).toEqual([[-1, -5], [6, 1]])
    const r = lll(LLL_EXAMPLE)
    expect(r.basis).toEqual([[0, 1, 0], [1, 0, 1], [-2, 0, 1]])
    expect(r.swaps).toBe(2)
    expect(LLL_EXAMPLE.map(norm).map((x) => +x.toFixed(3))).toEqual([1.732, 2.236, 8.367])
    expect(r.basis.map(norm).map((x) => +x.toFixed(3))).toEqual([1, 1.414, 2.236])
  })

  it('size-reduces: every |μ| at most one half', () => {
    const { mu } = gramSchmidt(lll(LLL_EXAMPLE).basis)
    for (let i = 0; i < 3; i += 1) for (let j = 0; j < i; j += 1) expect(Math.abs(mu[i][j])).toBeLessThanOrEqual(0.5 + 1e-9)
  })

  it('quotes the guarantee, the practice and the sieve exponents', () => {
    close(lllGuarantee(2), Math.SQRT2)
    expect(lllGuarantee(500)).toBeCloseTo(1.2793e75, -71)
    expect(Math.round(lllTypical(500) / 100) * 100).toBe(50600)
    expect(sieveLog2(500)).toBe(146)
    expect(sieveLog2(500, true)).toBe(132.5)
  })
})

describe('centred binomial noise', () => {
  it('has the binomial probabilities and variance η/2', () => {
    expect(cbdPmf(2)).toEqual({ '-2': 0.0625, '-1': 0.25, 0: 0.375, 1: 0.25, 2: 0.0625 })
    close(Object.values(cbdPmf(3)).reduce((a, b) => a + b, 0), 1)
    close(Object.entries(cbdPmf(3)).reduce((a, [k, p]) => a + k * k * p, 0), cbdVariance(3))
    const rng = seededRng(4)
    let s2 = 0
    for (let i = 0; i < 20000; i += 1) s2 += cbd(2, rng) ** 2
    expect(s2 / 20000).toBeCloseTo(1, 1)
  })
})

describe('the ring Z[x]/(x⁴ + 1)', () => {
  it('multiplies negacyclically, and the ring matrix gives the same product', () => {
    expect(polyMul(RING_WORKED.a, RING_WORKED.s)).toEqual([5, 0, -1, 8])
    expect(ringMatrix(RING_WORKED.a)).toEqual([[1, -3, 0, -2], [2, 1, -3, 0], [0, 2, 1, -3], [3, 0, 2, 1]])
    expect(matVec(ringMatrix(RING_WORKED.a), RING_WORKED.s)).toEqual([5, 0, -1, 8])
    // x³ · x = x⁴ = −1.
    expect(polyMul([0, 0, 0, 1], [0, 1, 0, 0])).toEqual([-1, 0, 0, 0])
  })
})

describe('toy module LWE encryption', () => {
  it('decrypts to the message plus exactly the predicted noise', () => {
    const rng = seededRng(9)
    const p = KEM_TOY
    const key = kemKeygen(p, rng)
    const m = [1, 0, 1, 1, 0, 0, 1, 0]
    const ct = kemEncrypt(key, m, p, rng)
    const dec = kemDecrypt(key.s, ct, p.q)
    const noise = kemNoise(key, ct, p.q)
    dec.c.forEach((c, i) => expect(((c - noise[i] - m[i] * 1665) % p.q + p.q) % p.q).toBe(0))
    expect(dec.m).toEqual(m)
  })

  it('the worked exchange at seed 1', () => {
    const f = kemFlow(KEM_TOY, 1)
    expect(f.m).toEqual([0, 0, 1, 1, 0, 0, 0, 1])
    expect(f.dec.c).toEqual([15, -2, -1664, -1656, 0, -4, -6, -1647])
    expect(f.noise).toEqual([15, -2, 0, 8, 0, -4, -6, 17])
    expect(f.agree).toBe(true)
    expect(f.keyAlice).toBe('79eb7b1c')
    expect(f.keyBob).toBe(f.keyAlice)
  })

  it('the noise budget: variance kn η²/2 + η/2, and failures where it predicts', () => {
    expect(kemNoiseVariance({ n: 8, k: 2, eta: 2 })).toBe(33)
    expect(kemNoiseVariance({ n: 8, k: 2, eta: 3 })).toBe(73.5)
    expect(kemNoiseVariance({ n: 8, k: 3, eta: 3 })).toBe(109.5)
    expect(kemNoiseVariance({ n: 256, k: 3, eta: 2 })).toBe(1537)

    const big = kemTrials({ n: 8, k: 2, q: 3329, eta: 2 })
    expect(big.bitErrors).toBe(0)
    expect(big.maxNoise).toBe(24)
    expect(big.sd).toBeCloseTo(5.82, 2)
    expect(kemTrials({ n: 8, k: 2, q: 97, eta: 2 }).bitErrors).toBe(0)
    const e3 = kemTrials({ n: 8, k: 2, q: 97, eta: 3 })
    expect(e3.bitErrors).toBe(6)
    expect(e3.bits).toBe(1600)
    expect(kemFailureEstimate({ n: 8, k: 2, q: 97, eta: 3 })).toBeCloseTo(0.0047, 4)
    const k3 = kemTrials({ n: 8, k: 3, q: 97, eta: 3 })
    expect(k3.bitErrors).toBe(30)
    expect(k3.msgErrors).toBe(28)
    expect(kemFailureEstimate({ n: 8, k: 3, q: 97, eta: 3 })).toBeCloseTo(0.0205, 4)
    expect(kemTrials({ n: 8, k: 3, q: 257, eta: 3 }).bitErrors).toBe(0)
  })

  it('reports the toy sizes and a stable toy hash', () => {
    expect(toySizes(KEM_TOY)).toEqual({ publicKey: 56, ciphertext: 36 })
    expect(toyHash('00110001')).toBe('79eb7b1c')
  })
})

describe('Fiat-Shamir with aborts', () => {
  it('without rejection the published z reveal s; with it they reveal nothing', () => {
    const open = leakExperiment(LEAK_SECRET, { reject: false })
    expect(open.estimate.map((x) => +x.toFixed(3))).toEqual([0.976, -0.888, 0.013, 1.015])
    expect(open.guess).toEqual(LEAK_SECRET)
    const safe = leakExperiment(LEAK_SECRET, { reject: true })
    expect(safe.estimate.map((x) => +x.toFixed(3))).toEqual([0.011, 0.133, -0.079, -0.008])
    expect(safe.guess).toEqual([0, 0, 0, 0])
    expect(safe.attempts).toBe(24347)
    expect(20000 / safe.attempts).toBeCloseTo(0.821, 3)
    close(acceptance(SIG_TOY), (39 / 41) ** 4)
    expect(acceptance(SIG_TOY)).toBeCloseTo(0.819, 3)
  })

  it('shorter runs already leak', () => {
    expect(leakExperiment(LEAK_SECRET, { reject: false, count: 1000 }).guess).toEqual(LEAK_SECRET)
    expect(leakExperiment(LEAK_SECRET, { reject: false, count: 5000 }).guess).toEqual(LEAK_SECRET)
  })

  it('a toy signature verifies, and fails on another message', () => {
    const key = toySigKeygen()
    expect(key.s).toEqual([1, 0, 1, 1])
    expect(key.t).toEqual([23, 39, 51])
    const sig = toySign(key, 'hello')
    expect(sig).toEqual({ z: [1, 1, 5, 5], c: 1, attempts: 1 })
    expect(toyVerify(key, 'hello', sig)).toBe(true)
    expect(toyVerify(key, 'hellp', sig)).toBe(false)
  })
})

describe('sizes from the encoding rules', () => {
  it('ML-KEM', () => {
    expect(MLKEM.map((p) => [p.ek, p.dk, p.ct])).toEqual([[800, 1632, 768], [1184, 2400, 1088], [1568, 3168, 1568]])
  })
  it('ML-DSA', () => {
    expect(MLDSA.map((p) => [p.pk, p.sig])).toEqual([[1312, 2420], [1952, 3309], [2592, 4627]])
  })
  it('the decapsulation key of ML-KEM-768 equals its parts: s, ek, a hash and a 32-byte z', () => {
    const p = MLKEM[1]
    expect(p.dk).toBe(384 * p.k + p.ek + 32 + 32)
  })
  it('the overview lesson quotes the same ML-KEM-768 and ML-DSA-65 sizes', () => {
    expect(same([MLKEM[1].ek, MLKEM[1].ct], [1184, 1088])).toBe(true)
    expect(same([MLDSA[1].pk, MLDSA[1].sig], [1952, 3309])).toBe(true)
  })
})

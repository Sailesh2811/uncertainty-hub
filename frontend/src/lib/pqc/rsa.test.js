import { describe, it, expect } from 'vitest'
import {
  egcd, euclidSteps, modInverse, modPow, squareMultiplyCount, totient, millerRabin, isPrime, fermatPasses,
  millerRabinPasses, keygen, encrypt, decrypt, sign, verify, malleate, guessAttack, trialDivision, pollardRho,
  log2Work, yearsFor, shorClassical, successFraction, multiplicativeOrder, orbit, mosca, groverBits, TEXTBOOK, ESTIMATES,
} from './rsa.js'

const KEY = keygen(TEXTBOOK.p, TEXTBOOK.q, TEXTBOOK.e)

describe('modular arithmetic', () => {
  it('extended Euclid writes the gcd as a combination, and gives inverses', () => {
    for (const [a, b] of [[3120, 17], [240, 46], [99, 78], [1e9 + 7, 12345]]) {
      const { g, x, y } = egcd(a, b)
      expect(BigInt(a) * x + BigInt(b) * y).toBe(g)
    }
    expect(egcd(3120, 17)).toEqual({ g: 1n, x: 2n, y: -367n })
    expect(euclidSteps(3120, 17).map((r) => [r.q, r.r])).toEqual([[183, 9], [1, 8], [1, 1], [8, 0]])
    expect(modInverse(17, 3120)).toBe(2753n)
    expect(modInverse(5, 15)).toBeNull()
    for (let a = 1; a < 50; a += 1) {
      const inv = modInverse(a, 97)
      expect((BigInt(a) * inv) % 97n).toBe(1n)
    }
  })

  it('modPow agrees with BigInt exponentiation, including past 2^53', () => {
    for (const [b, e, m] of [[65, 17, 3233], [2790, 2753, 3233], [123456789, 65537, 1000036000099]]) {
      expect(modPow(b, e, m)).toBe(BigInt(b) ** BigInt(e) % BigInt(m))
    }
    expect(squareMultiplyCount(17)).toEqual({ squarings: 4, multiplies: 1, total: 5 })
    expect(squareMultiplyCount(2753)).toEqual({ squarings: 11, multiplies: 4, total: 15 })
    expect(squareMultiplyCount(65537)).toEqual({ squarings: 16, multiplies: 1, total: 17 })
  })

  it('Euler: φ(N) is a multiple of every order, and a to the φ(N) is 1', () => {
    expect([totient(3233), totient(15), totient(21), totient(35)]).toEqual([3120, 8, 12, 24])
    for (const N of [15, 21, 35, 3233]) {
      for (let a = 2; a < Math.min(N, 60); a += 1) {
        if (egcd(a, N).g !== 1n) continue
        expect(totient(N) % multiplicativeOrder(a, N)).toBe(0)
        expect(modPow(a, totient(N), N)).toBe(1n)
      }
    }
    expect(orbit(7, 15, 6)).toEqual([1, 7, 4, 13, 1, 7])
  })
})

describe('primality', () => {
  it('Miller-Rabin is exact on every number below 5000', () => {
    for (let n = 2; n < 5000; n += 1) {
      let prime = n >= 2
      for (let d = 2; d * d <= n; d += 1) if (n % d === 0) { prime = false; break }
      expect(isPrime(n)).toBe(prime)
    }
    expect(millerRabin(2147483647).prime).toBe(true)
  })

  it('341 and 561 fool Fermat with base 2 and not Miller-Rabin', () => {
    expect([fermatPasses(341, 2), millerRabinPasses(341, 2)]).toEqual([true, false])
    expect([fermatPasses(561, 2), millerRabinPasses(561, 2)]).toEqual([true, false])
    expect([fermatPasses(61, 2), millerRabinPasses(61, 2)]).toEqual([true, true])
    expect([fermatPasses(7919, 2), millerRabinPasses(7919, 2)]).toEqual([true, true])
    expect([fermatPasses(3233, 2), millerRabinPasses(3233, 2)]).toEqual([false, false])
    expect(modPow(2, 85, 341)).toBe(32n)
    expect(modPow(32, 2, 341)).toBe(1n)
    // 561 shares a factor with 3, so Fermat with base 3 does catch it; every base coprime to 561 passes.
    for (let a = 2; a < 561; a += 1) if (egcd(a, 561).g === 1n) expect(fermatPasses(561, a)).toBe(true)
  })
})

describe('RSA', () => {
  it('builds the textbook key and round-trips every message', () => {
    expect(KEY.ok).toBe(true)
    expect([KEY.N, KEY.phi, KEY.d]).toEqual([3233n, 3120n, 2753n])
    expect(encrypt(65, KEY)).toBe(2790n)
    expect(decrypt(2790, KEY)).toBe(65n)
    for (let m = 0; m < 3233; m += 37) expect(decrypt(encrypt(m, KEY), KEY)).toBe(BigInt(m))
    expect(sign(65, KEY)).toBe(588n)
    expect(verify(588, 65, KEY)).toBe(true)
    expect(verify(589, 65, KEY)).toBe(false)
  })

  it('refuses keys that cannot work', () => {
    expect(keygen(61, 53, 3)).toMatchObject({ ok: false })
    expect(keygen(61, 53, 3).reason).toMatch(/shares a factor/)
    expect(keygen(61, 51, 17).reason).toMatch(/prime/)
    expect(keygen(61, 61, 17).reason).toMatch(/different/)
    expect(keygen(61, 53, 7).d).toBe(1783n)
  })

  it('textbook RSA is malleable and deterministic', () => {
    const c = encrypt(65, KEY)
    expect([1, 2, 3, 10].map((k) => [malleate(c, k, KEY), decrypt(malleate(c, k, KEY), KEY)])).toEqual([
      [2790n, 65n], [3017n, 130n], [205n, 195n], [2655n, 650n],
    ])
    expect(encrypt(0, KEY)).toBe(0n)
    expect(encrypt(1, KEY)).toBe(1n)
    expect(encrypt(42, KEY)).toBe(2557n)
    expect(guessAttack(2557, Array.from({ length: 101 }, (_, i) => i), KEY)).toBe(42)
  })
})

describe('factoring', () => {
  it('trial division and Pollard rho, counted', () => {
    expect(trialDivision(3233)).toEqual({ factor: 53, divisions: 27 })
    expect(trialDivision(10403)).toEqual({ factor: 101, divisions: 51 })
    expect(trialDivision(1000036000099)).toEqual({ factor: 1000003, divisions: 500002 })
    expect(pollardRho(3233)).toEqual({ factor: 53, steps: 6 })
    expect(pollardRho(10403)).toEqual({ factor: 101, steps: 9 })
    expect(pollardRho(1000036000099)).toEqual({ factor: 1000033, steps: 478 })
  })

  it('the work model: sieve sub-exponential, Shor cubic', () => {
    const at = (b) => log2Work(b)
    expect(at(2048).gnfs.toFixed(1)).toBe('116.9')
    expect(at(1024).gnfs.toFixed(1)).toBe('86.8')
    expect(at(512).gnfs.toFixed(1)).toBe('63.9')
    expect(at(2048).shor.toFixed(1)).toBe('31.3')
    expect(at(1024).shor.toFixed(1)).toBe('28.3')
    expect(at(512).shor.toFixed(1)).toBe('25.3')
    expect((at(1024).gnfs - at(512).gnfs).toFixed(1)).toBe('22.8')
    expect((2 ** (at(1024).gnfs - at(512).gnfs) / 1e6).toFixed(1)).toBe('7.5')
    expect(2 ** (at(2048).gnfs - at(1024).gnfs) / 1e9).toBeCloseTo(1.17, 2)
    expect(Math.round(2 ** (at(1024).shor - at(512).shor))).toBe(8)
    expect((at(2048).gnfs - at(1024).gnfs).toFixed(1)).toBe('30.1')
    expect(yearsFor(at(2048).gnfs).toExponential(1)).toBe('4.9e+15')
    expect(at(2048).trial).toBe(1024)
    expect(at(2048).rho).toBe(512)
  })
})

describe('Shor\'s reduction', () => {
  it('turns an order into factors, and names both failures', () => {
    expect(shorClassical(21, 2)).toMatchObject({ r: 6, half: 8, factors: [3, 7], reason: 'ok' })
    expect(shorClassical(21, 4)).toMatchObject({ r: 3, reason: 'odd-order' })
    expect(shorClassical(21, 5)).toMatchObject({ r: 6, half: 20, reason: 'minus-one' })
    expect(shorClassical(21, 8)).toMatchObject({ r: 2, half: 8, factors: [3, 7] })
    expect(shorClassical(15, 7)).toMatchObject({ r: 4, half: 4, factors: [3, 5] })
    expect(shorClassical(3233, 2)).toMatchObject({ r: 780, half: 3232, reason: 'minus-one' })
    expect(shorClassical(3233, 3)).toMatchObject({ r: 260, half: 794, factors: [53, 61] })
    expect(shorClassical(15, 6)).toMatchObject({ lucky: true, factors: [3, 5] })
    expect(successFraction(21)).toMatchObject({ good: 6, total: 11 })
    expect(successFraction(3233)).toMatchObject({ good: 1950, total: 3119 })
    expect(successFraction(10403)).toMatchObject({ good: 7650, total: 10199 })
    expect(shorClassical(10403, 6)).toMatchObject({ r: 510, half: 10402, reason: 'minus-one' })
  })
})

describe('the threat in time', () => {
  it('quotes the two cited estimates, and the Mosca and Grover arithmetic', () => {
    expect(ESTIMATES.map((e) => [e.qubits, e.time])).toEqual([[20e6, 'about 8 hours'], [1e6, 'under a week']])
    expect(mosca(10, 5, 12)).toEqual({ late: true, margin: -3 })
    expect(mosca(5, 5, 15).late).toBe(false)
    expect(groverBits(128)).toBe(64)
    expect(groverBits(256)).toBe(128)
    // Prime density near 2^1024: one in ln x, one odd number in about 355.
    expect(Math.round(1024 * Math.LN2)).toBe(710)
    expect(Math.round(1024 * Math.LN2 / 2)).toBe(355)
  })
})

import { describe, it, expect } from 'vitest'
import {
  mod, modPow, modInverse, centred, DH_TOY, diffieHellman, multiplicativeOrder, discreteLogBrute,
  mosca, groverLog2, classicalLog2, groverYears,
  LWE_TOY, LWE_WORKED, keygen, publicB, encrypt, encryptWith, decrypt, accumulatedNoise,
  worstCaseNoise, failureRate, solveMod, dot, seededRng, SIZES, handshakeBytes,
} from './lwe.js'

/*
 * Every number the Post-Quantum Cryptography chapter and PqcLab quote is
 * pinned here. The chapter test and the lab test read these same functions,
 * so a change in the arithmetic fails in one place with a name.
 */

describe('modular arithmetic', () => {
  it('keeps residues non-negative and centres them', () => {
    expect(mod(-1, 97)).toBe(96)
    expect(centred(51, 97)).toBe(-46)
    expect(centred(48, 97)).toBe(48)
    expect(centred(49, 97)).toBe(-48)
    expect((modInverse(3, 97) * 3) % 97).toBe(1)
    expect(modPow(5, 22, 23)).toBe(1)
  })
})

describe('the Diffie-Hellman worked example (part 01)', () => {
  it('p = 23, g = 5, a = 6, b = 15 gives A = 8, B = 19 and a shared 2', () => {
    expect(diffieHellman(DH_TOY)).toEqual({ A: 8, B: 19, sharedAlice: 2, sharedBob: 2 })
  })

  it('5 has period 22 mod 23, and brute force finds a = 6 from A = 8 in 7 tries', () => {
    expect(multiplicativeOrder(5, 23)).toBe(22)
    expect(discreteLogBrute(5, 8, 23)).toEqual({ x: 6, steps: 7 })
  })
})

describe("Mosca's inequality (part 03)", () => {
  it('x = 10, y = 5, z = 12 is three years late', () => {
    expect(mosca({ x: 10, y: 5, z: 12 })).toEqual({ total: 15, margin: -3, late: true })
    expect(mosca({ x: 2, y: 3, z: 12 }).late).toBe(false)
    // Equality is not late: the data expires as the machine arrives.
    expect(mosca({ x: 7, y: 5, z: 12 }).late).toBe(false)
  })
})

describe('Grover key search (part 04)', () => {
  it('AES-128 costs about 2^64 iterations, AES-256 about 2^128', () => {
    expect(groverLog2(128)).toBeCloseTo(63.65, 2)
    expect(groverLog2(256)).toBeCloseTo(127.65, 2)
    expect(classicalLog2(128)).toBe(127)
  })

  it('a million machines (2^20) shorten each run by 2^10, not 2^20', () => {
    expect(groverLog2(128) - groverLog2(128, 2 ** 20)).toBeCloseTo(10, 9)
    expect(groverLog2(128, 2 ** 20)).toBeCloseTo(53.65, 2)
  })

  it('at a microsecond an iteration, each of the million runs 448 years; one machine alone 459,098', () => {
    expect(Math.round(groverYears(128, 2 ** 20, 1e-6))).toBe(448)
    expect(Math.round(groverYears(128, 1, 1e-6))).toBe(459098)
  })
})

describe('learning with errors (part 05)', () => {
  const { q, s, A, e, rows, bit } = LWE_WORKED

  it('without noise, b = (22, 57, 26, 37) and two rows give back s = (4, 9)', () => {
    const b0 = publicB(A, s, null, q)
    expect(b0).toEqual([22, 57, 26, 37])
    expect(solveMod(A.slice(0, 2), b0.slice(0, 2), q)).toEqual([4, 9])
  })

  it('with e = (1, −1, 2, 0), the same elimination returns (94, 13), which the other rows reject', () => {
    const b = publicB(A, s, e, q)
    expect(b).toEqual([23, 56, 28, 37])
    const wrong = solveMod(A.slice(0, 2), b.slice(0, 2), q)
    expect(wrong).toEqual([94, 13])
    expect(dot(A[2], wrong, q)).toBe(36)
    expect(dot(A[3], wrong, q)).toBe(89)
  })

  it('encrypting 1 with rows 1 and 3 gives u = (11, 22), v = 2, d = 51, read as 1', () => {
    const b = publicB(A, s, e, q)
    const ct = encryptWith({ A, b, q }, bit, rows)
    expect(ct.u).toEqual([11, 22])
    expect(ct.v).toBe(2)
    expect(dot(ct.u, s, q)).toBe(48)
    expect(decrypt(s, ct, q)).toEqual({ d: 51, c: -46, bit: 1 })
    expect(accumulatedNoise(e, rows)).toBe(3)
  })

  it('at q = 97, |N| ≤ 23 always decrypts, |N| ≥ 25 always fails, and −24 fails for a 1', () => {
    const fails = (N, b) => decrypt([0], { u: [0], v: mod(b * 48 + N, 97) }, 97).bit !== b
    for (let N = -23; N <= 23; N += 1) for (const b of [0, 1]) expect(fails(N, b)).toBe(false)
    for (const N of [25, 26, -25, -26]) for (const b of [0, 1]) expect(fails(N, b)).toBe(true)
    expect(fails(-24, 1)).toBe(true)
    expect(fails(-24, 0)).toBe(false)
    expect(fails(24, 0)).toBe(false)
    expect(fails(24, 1)).toBe(false)
  })

  it('a seeded key satisfies b = A s + e, and every encryption with small noise decrypts', () => {
    const rng = seededRng(7)
    const key = keygen(LWE_TOY, rng)
    expect(key.b).toEqual(publicB(key.A, key.s, key.e, key.q))
    for (let t = 0; t < 50; t += 1) {
      const b = t % 2
      expect(decrypt(key.s, encrypt(key, b, rng), key.q).bit).toBe(b)
    }
    expect(worstCaseNoise(8, 2)).toBe(16)
  })

  it('failure counts in 1,000 seeded trials at n = 4, m = 8', () => {
    const at = (w, extra = {}) => failureRate({ n: 4, m: 8, q: 97, w, ...extra }).failures
    expect(at(2)).toBe(0)
    expect(at(3)).toBe(0)
    expect(at(6)).toBe(0)
    expect(at(8)).toBe(13)
    expect(at(12)).toBe(102)
    expect(at(16)).toBe(197)
    expect(at(24)).toBe(388)
    // Doubling q at the same noise: back to zero at w = 12.
    expect(at(12, { q: 193 })).toBe(0)
    expect(at(24, { q: 193 })).toBe(92)
  })
})

describe('sizes (part 06)', () => {
  it('match the standards', () => {
    const all = Object.fromEntries([...SIZES.kem, ...SIZES.sig].map((r) => [r.id, r.bytes]))
    expect(all).toEqual({
      x25519: 32, 'mlkem768-ek': 1184, 'mlkem768-ct': 1088,
      ed25519: 64, rsa2048: 256, 'mldsa65-pk': 1952, 'mldsa65-sig': 3309, 'slhdsa-sig': 7856,
    })
  })

  it('a key exchange grows from 64 bytes to 2,272, 35.5 times; a hybrid sends 2,336', () => {
    expect(handshakeBytes('x25519')).toBe(64)
    expect(handshakeBytes('mlkem768')).toBe(2272)
    expect(handshakeBytes('mlkem768') / handshakeBytes('x25519')).toBe(35.5)
    expect(handshakeBytes('hybrid')).toBe(2336)
    // ML-DSA-65 signature against Ed25519: 51.7 times.
    expect(3309 / 64).toBeCloseTo(51.7, 1)
    expect(7856 / 64).toBeCloseTo(122.75, 2)
  })
})

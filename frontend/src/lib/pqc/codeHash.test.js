import { describe, it, expect } from 'vitest'
import { createHash } from 'node:crypto'
import {
  vecMat, matMul, identity, invert, rank, solveRowSpace, weight, str, hammingParams, hamEncode, hamDecode, hamSyndrome,
  hamGenerator, hamParityCheck, hammingEncode, hammingDecode, mcelieceKeygen, mcelieceEncrypt, mcelieceDecrypt,
  bruteForceAttack, permute, unpermute, toyKeyBits, CLASSIC_MCELIECE, mcelieceSizes, prangeLog2, patternsLog2,
  sha256Hex, digestBits, lamportKeygen, lamportSign, lamportVerify, revealed, forgeableFraction, forge,
  constrainedAfter, lamportSizes, wotsParams, chain, toyLeaves, merkleLevels, merkleRoot, authPath, verifyPath,
  merkleSchemeSizes, seededRng, SLH_DSA, SLH_128S_SIG,
} from './codeHash.js'
import { SIZES } from '../crypto/lwe.js'

const all4 = () => Array.from({ length: 16 }, (_, x) => [x >> 3 & 1, x >> 2 & 1, x >> 1 & 1, x & 1])

describe('GF(2) algebra', () => {
  it('inverts, ranks and solves', () => {
    const rng = seededRng(7)
    for (let trial = 0; trial < 20; trial += 1) {
      const M = Array.from({ length: 5 }, () => Array.from({ length: 5 }, () => (rng() < 0.5 ? 1 : 0)))
      const inv = invert(M)
      if (inv) {
        expect(matMul(M, inv)).toEqual(identity(5))
        expect(rank(M)).toBe(5)
      } else {
        expect(rank(M)).toBeLessThan(5)
      }
    }
    const G = hamGenerator(3)
    for (const m of all4()) expect(solveRowSpace(G, vecMat(m, G))).toEqual(m)
    const w = vecMat([1, 0, 1, 1], G)
    w[0] ^= 1
    expect(solveRowSpace(G, w)).toBeNull()
  })
})

describe('the Hamming family', () => {
  it('r = 3 is the Channel Coding lesson\'s [7,4] code, bit for bit', () => {
    for (const d of all4()) {
      expect(hamEncode(3, d)).toEqual(hammingEncode(d))
      const w = hamEncode(3, d)
      for (let i = 0; i < 7; i += 1) {
        const bad = [...w]
        bad[i] ^= 1
        expect(hamDecode(3, bad).data).toEqual(hammingDecode(bad).data)
      }
    }
  })

  it('corrects every single flip for r = 3 to 6, and H names the flip', () => {
    for (const r of [3, 4, 5, 6]) {
      const { n, k } = hammingParams(r)
      expect(rank(hamGenerator(r))).toBe(k)
      const H = hamParityCheck(r)
      const rng = seededRng(r)
      const d = Array.from({ length: k }, () => (rng() < 0.5 ? 1 : 0))
      const w = hamEncode(r, d)
      expect(hamSyndrome(r, w)).toBe(0)
      for (let i = 0; i < n; i += 1) {
        const bad = [...w]
        bad[i] ^= 1
        expect(hamDecode(r, bad).data).toEqual(d)
        // H·e for a single flip at position i + 1 is that position in binary.
        const s = H.reduce((acc, row, b) => acc + (row[i] << b), 0)
        expect(s).toBe(i + 1)
      }
    }
  })
})

describe('toy McEliece', () => {
  it('the chapter\'s key: seed 1, m = 1011, a flip at position 5', () => {
    const key = mcelieceKeygen(3, 1)
    expect(key.Gpub.map(str)).toEqual(['0101001', '1010110', '0110010', '0101110'])
    expect(key.perm.map((p) => p + 1)).toEqual([7, 1, 3, 4, 2, 6, 5])
    expect(str(mcelieceEncrypt(key.Gpub, [1, 0, 1, 1], null))).toBe('0110101')
    const c = mcelieceEncrypt(key.Gpub, [1, 0, 1, 1], 4)
    expect(str(c)).toBe('0110001')
    const d = mcelieceDecrypt(key, c)
    expect(str(d.unpermuted)).toBe('1010100')
    expect(d.syndrome).toBe(7)
    expect(str(d.mS)).toBe('1101')
    expect(str(d.m)).toBe('1011')
    expect(bruteForceAttack(key.Gpub, c)).toEqual({ m: [1, 0, 1, 1], errPos: 4, tries: 6 })
  })

  it('decrypts every message and every error position, for several keys and sizes', () => {
    for (const r of [3, 4]) {
      for (const seed of [1, 2, 3]) {
        const key = mcelieceKeygen(r, seed)
        expect(rank(key.Gpub)).toBe(key.k)
        const rng = seededRng(seed + 10)
        for (let trial = 0; trial < 6; trial += 1) {
          const m = Array.from({ length: key.k }, () => (rng() < 0.5 ? 1 : 0))
          for (let e = 0; e < key.n; e += 1) {
            const c = mcelieceEncrypt(key.Gpub, m, e)
            expect(mcelieceDecrypt(key, c).m).toEqual(m)
            expect(bruteForceAttack(key.Gpub, c).m).toEqual(m)
          }
        }
      }
    }
  })

  it('permute and unpermute are inverse', () => {
    const p = [6, 0, 2, 3, 1, 5, 4]
    const v = [1, 0, 0, 1, 1, 0, 1]
    expect(unpermute(permute(v, p), p)).toEqual(v)
    expect(weight(permute(v, p))).toBe(weight(v))
  })

  it('key sizes: 28, 165, 806, 3,591 bits in full for r = 3 to 6', () => {
    expect([3, 4, 5, 6].map((r) => toyKeyBits(r).full)).toEqual([28, 165, 806, 3591])
  })
})

describe('Classic McEliece', () => {
  it('k = n − mt, public key k(n − k)/8 bytes, ciphertext (n − k)/8', () => {
    const z = CLASSIC_MCELIECE.map(mcelieceSizes)
    expect(z.map((x) => x.k)).toEqual([2720, 3360, 5024, 6528])
    expect(z.map((x) => x.pkBytes)).toEqual([261120, 524160, 1044992, 1357824])
    expect(z.map((x) => x.ctBytes)).toEqual([96, 156, 208, 208])
  })

  it('Prange: about 2^142.8 guesses for mceliece348864, against 2^456 error patterns; 7/3 for the toy', () => {
    expect(prangeLog2(3488, 2720, 64)).toBeCloseTo(142.8, 1)
    expect(patternsLog2(3488, 64)).toBeCloseTo(456.3, 1)
    expect(2 ** prangeLog2(7, 4, 1)).toBeCloseTo(7 / 3, 9)
  })
})

describe('hashes', () => {
  it('sha256Hex is SHA-256', () => {
    for (const t of ['', 'abc', 'Pay Bob 10', 'é and ü', 'x'.repeat(200)]) {
      expect(sha256Hex(t)).toBe(createHash('sha256').update(t, 'utf8').digest('hex'))
    }
  })

  it('digest bits are the leading bits of the hash', () => {
    expect(str(digestBits('Pay Bob 10'))).toBe('01011111')
    expect(str(digestBits('Pay Bob 20'))).toBe('11011000')
    expect(sha256Hex('Pay Bob 10').slice(0, 2)).toBe('5f')
  })

  it('a chain of hashes is repeated hashing', () => {
    expect(chain('x', 0)).toBe('x')
    expect(chain('x', 2)).toBe(sha256Hex(sha256Hex('x')))
  })
})

describe('Lamport', () => {
  it('signs, verifies, and rejects another message', () => {
    const key = lamportKeygen(1)
    const { sig } = lamportSign(key, 'Pay Bob 10')
    expect(lamportVerify(key.pk, 'Pay Bob 10', sig)).toBe(true)
    expect(lamportVerify(key.pk, 'Pay Bob 20', sig)).toBe(false)
  })

  it('one signature leaves 1/256 forgeable, two leave 1/16, and Pay Mallory 41 is forged', () => {
    const key = lamportKeygen(1)
    expect(forgeableFraction(revealed(key, ['Pay Bob 10']))).toBe(1 / 256)
    const known = revealed(key, ['Pay Bob 10', 'Pay Bob 20'])
    expect(forgeableFraction(known)).toBe(1 / 16)
    const f = forge(known)
    expect(f.msg).toBe('Pay Mallory 41')
    expect(f.tries).toBe(41)
    expect(lamportVerify(key.pk, f.msg, f.sig)).toBe(true)
    expect(forge(revealed(key, ['Pay Bob 10'])).msg).toBe('Pay Mallory 276')
  })

  it('the expected constraint halves with each signature: 256, 128, 64, 32, 8', () => {
    expect([1, 2, 3, 4, 6].map((s) => constrainedAfter(256, s))).toEqual([256, 128, 64, 32, 8])
    // Monte Carlo: random digests agree with the formula.
    const rng = seededRng(3)
    let sum = 0
    for (let t = 0; t < 400; t += 1) {
      const seen = Array.from({ length: 256 }, () => [false, false])
      for (let s = 0; s < 4; s += 1) for (let i = 0; i < 256; i += 1) seen[i][rng() < 0.5 ? 0 : 1] = true
      sum += seen.filter(([a, b]) => !(a && b)).length
    }
    expect(sum / 400).toBeCloseTo(32, 0)
  })

  it('real sizes: 8,192-byte signature, 16,384-byte public key', () => {
    expect(lamportSizes()).toEqual({ sigBytes: 8192, pkBytes: 16384 })
  })
})

describe('Winternitz and Merkle', () => {
  it('WOTS+ chains: 265, 133, 67, 34 for w = 2, 4, 16, 256', () => {
    expect([2, 4, 16, 256].map((w) => wotsParams(w).len)).toEqual([265, 133, 67, 34])
    expect([2, 4, 16, 256].map((w) => wotsParams(w).sigBytes)).toEqual([8480, 4256, 2144, 1088])
    expect(wotsParams(16).len2).toBe(3)
    expect(wotsParams(16).keygenHashes).toBe(1005)
    expect(wotsParams(256).keygenHashes).toBe(8670)
  })

  it('a tree of 8 leaves: root 72305523, leaf 5 climbs with 3 hashes', () => {
    const lv = toyLeaves(3)
    expect(merkleLevels(lv).map((l) => l.length)).toEqual([8, 4, 2, 1])
    const root = merkleRoot(lv)
    expect(root.slice(0, 8)).toBe('72305523')
    const path = authPath(lv, 5)
    expect(path.map((p) => p.slice(0, 8))).toEqual(['984a2755', '14ad473a', '25976b81'])
    expect(verifyPath(lv[5], 5, path, root)).toBe(true)
    expect(verifyPath(lv[4], 5, path, root)).toBe(false)
    for (let i = 0; i < 8; i += 1) expect(verifyPath(lv[i], i, authPath(lv, i), root)).toBe(true)
  })

  it('WOTS+ under a tree: 2,468 bytes for 1,024 signatures, 2,788 for 1,048,576', () => {
    expect(merkleSchemeSizes(10)).toEqual({ signatures: 1024, pathBytes: 320, sigBytes: 2468, pkBytes: 32 })
    expect(merkleSchemeSizes(20).sigBytes).toBe(2788)
    expect(merkleSchemeSizes(20).signatures).toBe(1048576)
  })

  it('SLH-DSA-128s takes its size from the Post-Quantum Cryptography table: 7,856 bytes', () => {
    expect(SLH_128S_SIG).toBe(SIZES.sig.find((x) => x.id === 'slhdsa-sig').bytes)
    expect(SLH_DSA[0].sigBytes).toBe(7856)
    expect(SLH_DSA[0].sigBytes / merkleSchemeSizes(10).sigBytes).toBeCloseTo(3.18, 2)
  })
})

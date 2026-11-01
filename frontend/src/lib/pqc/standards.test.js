import { describe, it, expect } from 'vitest'
import {
  SCHEMES, schemeById, CATEGORIES, kemExchangeBytes, TIMELINE, sieveLog2, betaFor, quantumOf, AES_GATES_LOG2,
  FAILURE_LOG2, KEX, SIGNERS, chainCounts, authBytes, INITIAL_WINDOW, handshake, compareTime, SECRET, ALPHABET,
  timingAttack, successRate, attackQueries, bruteForce, signalAt, INVENTORY, migrationPlan, lateAt, mosca, handshakeBytes,
} from './standards.js'

describe('the scheme table', () => {
  it('has the FIPS 203, 204 and 205 sizes and a source and date on every row', () => {
    expect(schemeById('mlkem768')).toMatchObject({ pk: 1184, sk: 2400, ct: 1088, category: 3 })
    expect(schemeById('mlkem512')).toMatchObject({ pk: 800, ct: 768, category: 1 })
    expect(schemeById('mlkem1024')).toMatchObject({ pk: 1568, ct: 1568, category: 5 })
    expect(schemeById('mldsa44')).toMatchObject({ pk: 1312, sig: 2420, category: 2 })
    expect(schemeById('mldsa65')).toMatchObject({ pk: 1952, sig: 3309, category: 3 })
    expect(schemeById('mldsa87')).toMatchObject({ pk: 2592, sig: 4627, category: 5 })
    expect(schemeById('slh128s')).toMatchObject({ pk: 32, sig: 7856, category: 1 })
    expect(schemeById('slh128f').sig).toBe(17088)
    for (const s of SCHEMES) {
      expect(s.source).toMatch(/\d{4}|draft|specification/i)
      expect(['kem', 'sig']).toContain(s.kind)
      expect(s.kind === 'kem' ? s.ct : s.sig).toBeGreaterThan(0)
    }
    expect(new Set(SCHEMES.map((s) => s.id)).size).toBe(SCHEMES.length)
  })

  it('counts a KEM exchange both ways', () => {
    expect(kemExchangeBytes(schemeById('x25519'))).toBe(64)
    expect(kemExchangeBytes(schemeById('mlkem512'))).toBe(1568)
    expect(kemExchangeBytes(schemeById('mlkem768'))).toBe(2272)
    expect(kemExchangeBytes(schemeById('mlkem1024'))).toBe(3136)
  })

  it('names five categories against AES and SHA', () => {
    expect(CATEGORIES.map((c) => c.level)).toEqual([1, 2, 3, 4, 5])
    expect(CATEGORIES[2].like).toBe('AES-192 key search')
  })

  it('keeps the timeline in order, with two breaks', () => {
    const years = TIMELINE.map((t) => t.year)
    expect(years).toEqual([...years].sort((a, b) => a - b))
    expect(TIMELINE.filter((t) => t.broken).map((t) => t.broken)).toEqual(['Rainbow', 'SIKE'])
    expect(TIMELINE.filter((t) => t.count).map((t) => t.count)).toEqual([69, 26, 15, 4, 3])
  })
})

describe('security analysis', () => {
  it('turns sieving exponents into block sizes and quantum costs', () => {
    expect(sieveLog2(500)).toBeCloseTo(146, 9)
    expect(sieveLog2(500, 'quantum')).toBeCloseTo(132.5, 9)
    expect(betaFor(AES_GATES_LOG2[1])).toBeCloseTo(489.7, 1)
    expect(betaFor(AES_GATES_LOG2[1], 'quantum')).toBeCloseTo(539.6, 1)
    expect(quantumOf(150)).toBeCloseTo(136.1, 1)
  })

  it('keeps ML-KEM failures far below any attack budget', () => {
    expect(FAILURE_LOG2.mlkem768).toBeLessThan(-128)
    expect(FAILURE_LOG2.mlkem512).toBeGreaterThan(FAILURE_LOG2.mlkem1024)
  })
})

describe('the handshake', () => {
  it('counts two public keys and five signatures, or three without timestamps', () => {
    expect(chainCounts()).toEqual({ publicKeys: 2, signatures: 5 })
    expect(chainCounts({ scts: false })).toEqual({ publicKeys: 2, signatures: 3 })
    expect(authBytes('ecdsa-p256')).toBe(448)
    expect(authBytes('mldsa44')).toBe(14724)
    expect(authBytes('mldsa65')).toBe(20449)
    expect(authBytes('fndsa512')).toBe(5124)
    expect(authBytes('slh128s')).toBe(39344)
    expect(authBytes('mldsa44', { scts: false })).toBe(9884)
  })

  it('agrees with the Post-Quantum Cryptography lesson on every size it shares', () => {
    for (const kind of ['x25519', 'mlkem768', 'hybrid']) {
      const id = { x25519: 'x25519', mlkem768: 'mlkem768', hybrid: 'hybrid768' }[kind]
      const k = KEX.find((x) => x.id === id)
      expect(k.client + k.server).toBe(handshakeBytes(kind))
    }
    expect(schemeById('ed25519').sig).toBe(64)
    expect(schemeById('rsa2048').sig).toBe(256)
  })

  it('puts the hybrid key share at 1,216 out and 1,120 back', () => {
    const k = KEX.find((x) => x.id === 'hybrid768')
    expect(k.client).toBe(1216)
    expect(k.server).toBe(1120)
    expect(k.client + k.server).toBe(2336)
    expect(SIGNERS.every((id) => schemeById(id).kind === 'sig')).toBe(true)
  })

  it('flags a server flight over ten segments', () => {
    expect(INITIAL_WINDOW).toBe(14600)
    expect(handshake({ kex: 'x25519', sig: 'ecdsa-p256' })).toMatchObject({ client: 32, server: 480, extraRoundTrip: false })
    expect(handshake({ kex: 'hybrid768', sig: 'ecdsa-p256' }).server).toBe(1568)
    expect(handshake({ kex: 'hybrid768', sig: 'mldsa44' })).toMatchObject({ server: 15844, extraRoundTrip: true })
    expect(handshake({ kex: 'hybrid768', sig: 'mldsa44', scts: false })).toMatchObject({ server: 11004, extraRoundTrip: false })
    expect(handshake({ kex: 'hybrid768', sig: 'fndsa512' })).toMatchObject({ server: 6244, extraRoundTrip: false })
    expect(handshake({ kex: 'hybrid768', sig: 'mldsa65', scts: false }).extraRoundTrip).toBe(true)
  })
})

describe('the timing side channel', () => {
  it('leaks the matching prefix only when the comparison stops early', () => {
    expect(compareTime('000000', SECRET, 'leaky')).toBe(21)
    expect(compareTime('3f0000', SECRET, 'leaky')).toBe(23)
    expect(compareTime(SECRET, SECRET, 'leaky')).toBe(26)
    expect(compareTime('3f9a10', SECRET, 'leaky')).toBe(26)
    expect(compareTime('000000', SECRET, 'constant')).toBe(26)
    expect(compareTime(SECRET, SECRET, 'constant')).toBe(26)
    expect(signalAt(0)).toEqual([...ALPHABET].map((c) => (c === '3' ? 22 : 21)))
    expect(new Set(signalAt(0, { mode: 'constant' })).size).toBe(1)
  })

  it('recovers the secret at 100 samples a guess, and not with a constant-time comparison', () => {
    const a = timingAttack({ samples: 100, seed: 1 })
    expect(a.recovered).toBe(SECRET)
    expect(a.success).toBe(true)
    expect(a.queries).toBe(8013)
    expect(attackQueries(100)).toBe(8016)
    const c = timingAttack({ mode: 'constant', samples: 100, seed: 1 })
    expect(c.success).toBe(false)
    expect(c.right).toBe(0)
  })

  it('succeeds more often with more samples, and never in constant time', () => {
    expect(successRate({ samples: 10 })).toBe(0)
    expect(successRate({ samples: 30 })).toBeCloseTo(0.02, 9)
    expect(successRate({ samples: 100 })).toBeCloseTo(0.7, 9)
    expect(successRate({ samples: 300 })).toBe(1)
    expect(successRate({ samples: 300, mode: 'constant' })).toBe(0)
  })

  it('beats brute force by three orders of magnitude', () => {
    expect(bruteForce()).toEqual({ all: 16777216, expected: 8388608 })
    expect(bruteForce().expected / attackQueries(100)).toBeGreaterThan(1000)
  })
})

describe('the migration planner', () => {
  it('applies Mosca to every system, most urgent first', () => {
    expect(mosca({ x: 10, y: 4, z: 12 })).toEqual({ total: 14, margin: -2, late: true })
    const plan = migrationPlan(15)
    expect(plan.map((s) => s.id)).toEqual(['records', 'rootca', 'meters', 'vpn', 'terminals', 'chat', 'shop'])
    expect(plan[0].margin).toBe(-15)
    expect(lateAt(15).map((s) => s.id)).toEqual(['records', 'rootca', 'meters'])
    expect(lateAt(10).map((s) => s.id)).toEqual(['records', 'rootca', 'meters', 'vpn', 'terminals'])
    expect(lateAt(20).map((s) => s.id)).toEqual(['records', 'rootca'])
    expect(lateAt(30)).toEqual([])
    expect(INVENTORY).toHaveLength(7)
  })
})

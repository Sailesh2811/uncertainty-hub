import { describe, expect, it } from 'vitest'
import { BITS, beforeMeasure, branchFor, fixFor, makePair, startState, teleportOnce } from './qpathTeleport'
import { sameArrow } from './qpathQubit'
import { arrowOf, probsByPattern } from './qpathMany'

describe('Q-Path teleportation', () => {
  it('makes the pair between qubits 1 and 2 and leaves the arrow alone', () => {
    const s = makePair(startState(30))
    const p = probsByPattern(s)
    expect(p['000'] + p['011']).toBeCloseTo(Math.cos((30 * Math.PI) / 180) ** 2)
    expect(p['100'] + p['111']).toBeCloseTo(Math.sin((30 * Math.PI) / 180) ** 2)
    expect(p['001'] + p['010'] + p['101'] + p['110']).toBeCloseTo(0)
    expect(arrowOf(s, 0)).toBeCloseTo(30)
  })

  it('lands the arrow on Bob after the fix, for every angle and every pair of bits', () => {
    for (let phi = -80; phi <= 90; phi += 10) {
      for (const bits of BITS) {
        const { bobFixed, bobRaw } = branchFor(phi, bits)
        expect(bobFixed).not.toBeNull()
        expect(sameArrow(bobFixed, phi)).toBe(true)
        // Without the fix only the 00 branch is right (for an arrow that is not a fixed point of the fix).
        if (phi === 30 && (bits[0] || bits[1])) expect(sameArrow(bobRaw, 30)).toBe(false)
      }
    }
    expect(fixFor([0, 0])).toEqual([])
    expect(fixFor([0, 1])).toEqual([{ kind: 'X', on: 2 }])
    expect(fixFor([1, 0])).toEqual([{ kind: 'Z', on: 2 }])
    expect(fixFor([1, 1]).map((g) => g.kind)).toEqual(['X', 'Z'])
  })

  it('gives each pair of bits a quarter of the time and always matches once fixed', () => {
    const pre = beforeMeasure(30)
    const p = probsByPattern(pre)
    for (const bits of BITS) {
      const key = `${bits[0]}${bits[1]}`
      expect(p[`${key}0`] + p[`${key}1`]).toBeCloseTo(0.25)
    }
    const seen = new Set()
    for (let i = 0; i < 40; i++) {
      const r = teleportOnce(30)
      expect(r.matches).toBe(true)
      seen.add(r.bits.join(''))
    }
    expect(seen.size).toBeGreaterThan(1)
  })
})

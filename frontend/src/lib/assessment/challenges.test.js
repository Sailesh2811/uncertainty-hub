import { describe, expect, it } from 'vitest'
import { CHALLENGE_KINDS, CODE_CHALLENGES, findChallenge } from './challenges.js'

// The Challenge grid is meant to stay curated, not creep back up unnoticed —
// see the roster-bloat note in the plan the original trim came from. Circuit
// and code stay at exactly one; hardware got a second, deliberately (a
// system-level stack design and a chip-level transmon design are different
// enough to both earn a place).
describe('challenge roster', () => {
  it('keeps circuit and code to exactly one each, hardware to exactly two', () => {
    expect(CHALLENGE_KINDS.circuit).toHaveLength(1)
    expect(CHALLENGE_KINDS.code).toHaveLength(1)
    expect(CHALLENGE_KINDS.hardware).toHaveLength(2)
  })

  it('tags every entry with its own kind', () => {
    for (const kind of ['circuit', 'code', 'hardware']) {
      for (const challenge of CHALLENGE_KINDS[kind]) {
        expect(challenge.kind).toBe(kind)
      }
    }
  })

  it('keeps the Bell pair as the circuit challenge', () => {
    expect(CHALLENGE_KINDS.circuit[0].id).toBe('bell')
  })

  it('hardware has one stack-layout and one transmon-layout challenge', () => {
    const layouts = CHALLENGE_KINDS.hardware.map(c => c.layout).sort()
    expect(layouts).toEqual(['stack', 'transmon'])
  })

  it('code challenge content is self-consistent', () => {
    expect(CODE_CHALLENGES).toHaveLength(1)
    const [only] = CODE_CHALLENGES
    expect(only.starterCode.length).toBeGreaterThan(0)
    expect(only.expectedOutput.length).toBeGreaterThan(0)
  })

  it('findChallenge resolves every entry of every kind by id and rejects unknowns', () => {
    for (const kind of ['circuit', 'code', 'hardware']) {
      for (const challenge of CHALLENGE_KINDS[kind]) {
        expect(findChallenge(kind, challenge.id)).toBe(challenge)
      }
    }
    expect(findChallenge('circuit', 'not-a-real-id')).toBeNull()
    expect(findChallenge('not-a-real-kind', 'bell')).toBeNull()
  })
})

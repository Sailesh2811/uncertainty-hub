import { describe, expect, it } from 'vitest'
import {
  HARDWARE_CHALLENGES, HARDWARE_COMPONENTS, componentById, scoreHardwareStack,
} from './hardwareChallenges.js'

describe('hardware component pool', () => {
  it('has unique component ids', () => {
    const ids = HARDWARE_COMPONENTS.map(c => c.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it.each(HARDWARE_CHALLENGES.map(c => [c.id, c]))('%s pool contains every correct component', (_id, challenge) => {
    for (const slot of challenge.slots) {
      expect(challenge.componentPool).toContain(slot.correctComponent)
      expect(componentById(slot.correctComponent)).not.toBeNull()
    }
  })
})

describe.each(HARDWARE_CHALLENGES.map(c => [c.id, c]))('scoreHardwareStack — %s', (_id, challenge) => {
  it('scores an empty stack at zero', () => {
    const result = scoreHardwareStack({}, challenge)
    expect(result.score).toBe(0)
    expect(result.passed).toBe(false)
  })

  it('scores every slot filled correctly as a pass', () => {
    const placements = Object.fromEntries(
      challenge.slots.map(slot => [slot.id, slot.correctComponent]),
    )
    const result = scoreHardwareStack(placements, challenge)
    expect(result.score).toBe(1)
    expect(result.passed).toBe(true)
  })

  it('gives partial credit for a partially correct stack, but does not pass', () => {
    const [first] = challenge.slots
    const result = scoreHardwareStack({ [first.id]: first.correctComponent }, challenge)
    expect(result.score).toBeCloseTo(1 / challenge.slots.length, 12)
    expect(result.passed).toBe(false)
  })

  it('does not credit a distractor placed in a slot', () => {
    const [first] = challenge.slots
    const distractor = HARDWARE_COMPONENTS.find(c => c.category === null)
    const result = scoreHardwareStack({ [first.id]: distractor.id }, challenge)
    expect(result.score).toBe(0)
  })
})

describe('challenge layout field', () => {
  it('every hardware challenge declares a known layout', () => {
    for (const challenge of HARDWARE_CHALLENGES) {
      expect(['stack', 'transmon']).toContain(challenge.layout)
    }
  })

  it('every component category (when set) matches some slot id across the challenges', () => {
    const slotIds = new Set(HARDWARE_CHALLENGES.flatMap(c => c.slots.map(s => s.id)))
    for (const component of HARDWARE_COMPONENTS) {
      if (component.category !== null) expect(slotIds.has(component.category)).toBe(true)
    }
  })
})

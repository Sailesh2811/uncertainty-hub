import { describe, expect, it } from 'vitest'
import { drillReady, initialAnswer, isDrill } from './review.js'

const circuit = { kind: 'circuit', numQubits: 2, gates: ['H', 'CX'] }
const numeric = { kind: 'numeric' }
const order = { kind: 'order', steps: [{ id: 'b' }, { id: 'a' }] }

describe('review drills', () => {
  it('treats a queue item with no kind as multiple choice', () => {
    expect(isDrill({ question: 'q', options: [] })).toBe(false)
    expect(isDrill({ kind: 'mcq' })).toBe(false)
    expect(isDrill(circuit)).toBe(true)
  })

  it('starts each drill from what the reader sees, with every wire in |0>', () => {
    const c = initialAnswer(circuit)
    expect(c.numQubits).toBe(2)
    expect(c.gates).toEqual([])
    expect(c.inits).toEqual(['|0>', '|0>'])
    expect(initialAnswer(order)).toEqual(['b', 'a'])
    expect(initialAnswer(numeric)).toBe('')
  })

  it('only sends an answer worth grading', () => {
    // An empty circuit is not an attempt; the server would mark it wrong.
    expect(drillReady(circuit, initialAnswer(circuit))).toBe(false)
    expect(drillReady(circuit, { ...initialAnswer(circuit), gates: [{ type: 'H' }] })).toBe(true)
    expect(drillReady(numeric, '')).toBe(false)
    expect(drillReady(numeric, '  ')).toBe(false)
    expect(drillReady(numeric, 'abc')).toBe(false)
    expect(drillReady(numeric, '0.64')).toBe(true)
    expect(drillReady(numeric, '0')).toBe(true)
    // Any full arrangement is an answer, including the shuffled one.
    expect(drillReady(order, ['b', 'a'])).toBe(true)
    expect(drillReady(order, ['a'])).toBe(false)
  })
})

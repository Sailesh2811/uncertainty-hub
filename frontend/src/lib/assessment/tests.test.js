/**
 * Assessment test content invariants — the same checks
 * lib/quantum/challenges.test.js runs over the sandbox's own challenge set,
 * applied here to the curated tests. A circuit question's target must be a
 * normalised, correctly-keyed state, and the solution named in its
 * explanation must actually reach it, or the question is unwinnable.
 */

import { describe, expect, it } from 'vitest'
import { TESTS, findTest } from './tests.js'
import { scoreChallenge, PASS_FIDELITY } from '../quantum/challenges.js'
import { emptyCircuit, placeNewGate, updateGate } from '../quantum/circuitModel.js'

/** Build a circuit from a compact op list, each op on its own column. */
function build(numQubits, ops) {
  let circuit = emptyCircuit(numQubits)
  ops.forEach((op, i) => {
    circuit = placeNewGate(circuit, op.type, op.row, i)
    const gate = circuit.gates[circuit.gates.length - 1]
    const patch = {}
    if (op.targets) patch.targets = op.targets
    if (op.controls) patch.controls = op.controls
    if (Object.keys(patch).length) circuit = updateGate(circuit, gate.id, patch)
  })
  return circuit
}

const allQuestions = TESTS.flatMap(t => t.questions)

describe('test roster', () => {
  it('has unique test ids', () => {
    expect(new Set(TESTS.map(t => t.id)).size).toBe(TESTS.length)
  })

  it('has unique question ids across every test', () => {
    const ids = allQuestions.map(q => q.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('findTest resolves a known id and rejects an unknown one', () => {
    expect(findTest(TESTS[0].id)).toBe(TESTS[0])
    expect(findTest('not-a-real-test')).toBeNull()
  })
})

describe('mcq questions', () => {
  const mcqs = allQuestions.filter(q => q.type === 'mcq')

  it.each(mcqs.map(q => [q.id, q]))('%s has a correctOptionId among its options', (_id, q) => {
    expect(q.options.some(o => o.id === q.correctOptionId)).toBe(true)
  })

  it.each(mcqs.map(q => [q.id, q]))('%s option states, where present, are normalised', (_id, q) => {
    for (const option of q.options) {
      if (!option.state) continue
      const norm = Object.values(option.state.target)
        .reduce((sum, [re, im]) => sum + re * re + im * im, 0)
      expect(norm).toBeCloseTo(1, 12)
    }
  })
})

describe('circuit questions', () => {
  const circuits = allQuestions.filter(q => q.type === 'circuit')

  it.each(circuits.map(q => [q.id, q]))('%s target is normalised and keyed to its width', (_id, q) => {
    const norm = Object.values(q.target).reduce((sum, [re, im]) => sum + re * re + im * im, 0)
    expect(norm).toBeCloseTo(1, 12)
    for (const label of Object.keys(q.target)) expect(label).toHaveLength(q.numQubits)
  })

  it('sb-q5: H on q0 reaches the equal-superposition target', () => {
    const q = circuits.find(c => c.id === 'sb-q5')
    const score = scoreChallenge(build(1, [{ type: 'H', row: 0 }]), q)
    expect(score.fidelity).toBeGreaterThanOrEqual(PASS_FIDELITY)
  })

  it('eb-q2: H then CX(0,1) reaches the Bell pair', () => {
    const q = circuits.find(c => c.id === 'eb-q2')
    const circuit = build(2, [
      { type: 'H', row: 0 },
      { type: 'CX', row: 1, controls: [0], targets: [1] },
    ])
    const score = scoreChallenge(circuit, q)
    expect(score.fidelity).toBeGreaterThanOrEqual(PASS_FIDELITY)
  })

  it('eb-q3: Bell pair then X on q1 reaches the anti-correlated pair', () => {
    const q = circuits.find(c => c.id === 'eb-q3')
    const circuit = build(2, [
      { type: 'H', row: 0 },
      { type: 'CX', row: 1, controls: [0], targets: [1] },
      { type: 'X', row: 1 },
    ])
    const score = scoreChallenge(circuit, q)
    expect(score.fidelity).toBeGreaterThanOrEqual(PASS_FIDELITY)
  })

  it('gc-q9: H then Z, or X then H, reaches |−⟩; H alone does not', () => {
    const q = circuits.find(c => c.id === 'gc-q9')
    const hz = scoreChallenge(build(1, [{ type: 'H', row: 0 }, { type: 'Z', row: 0 }]), q)
    const xh = scoreChallenge(build(1, [{ type: 'X', row: 0 }, { type: 'H', row: 0 }]), q)
    const h = scoreChallenge(build(1, [{ type: 'H', row: 0 }]), q)
    expect(hz.fidelity).toBeGreaterThanOrEqual(PASS_FIDELITY)
    expect(xh.fidelity).toBeGreaterThanOrEqual(PASS_FIDELITY)
    expect(h.passed).toBe(false)
  })

  it('gc-q2: H then two CXs from q0 reaches the GHZ state', () => {
    const q = circuits.find(c => c.id === 'gc-q2')
    const circuit = build(3, [
      { type: 'H', row: 0 },
      { type: 'CX', row: 1, controls: [0], targets: [1] },
      { type: 'CX', row: 2, controls: [0], targets: [2] },
    ])
    const score = scoreChallenge(circuit, q)
    expect(score.fidelity).toBeGreaterThanOrEqual(PASS_FIDELITY)
  })

  it('os-q6: H on both then CZ marks |11⟩; H on both alone does not', () => {
    const q = circuits.find(c => c.id === 'os-q6')
    const hh = [{ type: 'H', row: 0 }, { type: 'H', row: 1 }]
    const marked = scoreChallenge(build(2, [...hh, { type: 'CZ', row: 1, controls: [0], targets: [1] }]), q)
    expect(marked.fidelity).toBeGreaterThanOrEqual(PASS_FIDELITY)
    expect(scoreChallenge(build(2, hh), q).passed).toBe(false)
  })

  it('fp-q6: X on q1, H on q0, CZ kicks the phase back onto q0', () => {
    const q = circuits.find(c => c.id === 'fp-q6')
    const prep = [{ type: 'X', row: 1 }, { type: 'H', row: 0 }]
    const kicked = scoreChallenge(build(2, [...prep, { type: 'CZ', row: 1, controls: [0], targets: [1] }]), q)
    expect(kicked.fidelity).toBeGreaterThanOrEqual(PASS_FIDELITY)
    expect(scoreChallenge(build(2, prep), q).passed).toBe(false)
  })

  it('pr-q6: H and Z on q0, X on q1, CX(0,1) reaches the singlet; without Z it does not', () => {
    const q = circuits.find(c => c.id === 'pr-q6')
    const cx = { type: 'CX', row: 1, controls: [0], targets: [1] }
    const singlet = build(2, [{ type: 'H', row: 0 }, { type: 'Z', row: 0 }, { type: 'X', row: 1 }, cx])
    expect(scoreChallenge(singlet, q).fidelity).toBeGreaterThanOrEqual(PASS_FIDELITY)
    const triplet = build(2, [{ type: 'H', row: 0 }, { type: 'X', row: 1 }, cx])
    expect(scoreChallenge(triplet, q).passed).toBe(false)
  })

  it('ec-q6: |−⟩ on q0 then two CXs encodes it; GHZ with a plus sign does not pass', () => {
    const q = circuits.find(c => c.id === 'ec-q6')
    const spread = [
      { type: 'CX', row: 1, controls: [0], targets: [1] },
      { type: 'CX', row: 2, controls: [0], targets: [2] },
    ]
    const encoded = build(3, [{ type: 'H', row: 0 }, { type: 'Z', row: 0 }, ...spread])
    expect(scoreChallenge(encoded, q).fidelity).toBeGreaterThanOrEqual(PASS_FIDELITY)
    expect(scoreChallenge(build(3, [{ type: 'H', row: 0 }, ...spread]), q).passed).toBe(false)
  })

  it('va-q6: H on every qubit reaches the uniform superposition', () => {
    const q = circuits.find(c => c.id === 'va-q6')
    const circuit = build(3, [{ type: 'H', row: 0 }, { type: 'H', row: 1 }, { type: 'H', row: 2 }])
    expect(scoreChallenge(circuit, q).fidelity).toBeGreaterThanOrEqual(PASS_FIDELITY)
  })
})

describe('order questions', () => {
  const orderQs = allQuestions.filter(q => q.type === 'order')

  it.each(orderQs.map(q => [q.id, q]))('%s correctOrder is a permutation of its step ids', (_id, q) => {
    const stepIds = q.steps.map(s => s.id).sort()
    expect([...q.correctOrder].sort()).toEqual(stepIds)
  })

  it.each(orderQs.map(q => [q.id, q]))('%s starts shuffled, not already in the correct order', (_id, q) => {
    const displayOrder = q.steps.map(s => s.id)
    expect(displayOrder).not.toEqual(q.correctOrder)
  })
})

describe('match questions', () => {
  const matchQs = allQuestions.filter(q => q.type === 'match')

  it.each(matchQs.map(q => [q.id, q]))('%s correctMap covers every left item with a valid right id', (_id, q) => {
    const rightIds = new Set(q.right.map(r => r.id))
    for (const l of q.left) {
      expect(q.correctMap[l.id]).toBeDefined()
      expect(rightIds.has(q.correctMap[l.id])).toBe(true)
    }
  })
})

describe('numeric questions', () => {
  const numericQs = allQuestions.filter(q => q.type === 'numeric')

  it.each(numericQs.map(q => [q.id, q]))('%s has a finite expectedAnswer', (_id, q) => {
    expect(Number.isFinite(q.expectedAnswer)).toBe(true)
  })
})

describe('explain questions', () => {
  const explainQs = allQuestions.filter(q => q.type === 'explain')

  it.each(explainQs.map(q => [q.id, q]))('%s has at least one concept with a valid pattern', (_id, q) => {
    expect(q.concepts.length).toBeGreaterThan(0)
    for (const concept of q.concepts) {
      expect(concept.patterns.length).toBeGreaterThan(0)
      for (const pattern of concept.patterns) expect(() => new RegExp(pattern, 'i')).not.toThrow()
    }
  })

  it.each(explainQs.map(q => [q.id, q]))('%s model answer actually satisfies its own concept check', (_id, q) => {
    const normalized = q.modelAnswer.toLowerCase()
    const matched = q.concepts.filter(c => c.patterns.some(p => new RegExp(p, 'i').test(normalized)))
    expect(matched.length).toBeGreaterThanOrEqual(q.minConcepts ?? Math.ceil(q.concepts.length * 0.6))
  })
})

describe('code questions', () => {
  const codeQs = allQuestions.filter(q => q.type === 'code')

  it.each(codeQs.map(q => [q.id, q]))('%s has starter code and a non-empty expected output', (_id, q) => {
    expect(q.starterCode.length).toBeGreaterThan(0)
    expect(q.expectedOutput.length).toBeGreaterThan(0)
  })
})

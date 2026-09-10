import { describe, expect, it } from 'vitest'
import { gradeItem, gradeTest, gradeChallenge } from './grading.js'
import { emptyCircuit, placeNewGate, updateGate } from '../../lib/quantum/circuitModel.js'

const mcqItem = {
  type: 'mcq', id: 'm1', correctOptionId: 'b',
  options: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }],
}

function bellCircuit() {
  let c = emptyCircuit(2)
  c = placeNewGate(c, 'H', 0, 0)
  c = placeNewGate(c, 'CX', 1, 1)
  const cx = c.gates[c.gates.length - 1]
  c = updateGate(c, cx.id, { controls: [0], targets: [1] })
  return c
}

const R2 = Math.SQRT1_2
const circuitItem = { type: 'circuit', id: 'c1', numQubits: 2, target: { '00': [R2, 0], 11: [R2, 0] }, par: 2 }

const codeItem = { type: 'code', id: 'k1', expectedOutput: '0.5' }

const hardwareItem = {
  type: 'hardware',
  id: 'h1',
  slots: [
    { id: 's1', label: 'A', correctComponent: 'x' },
    { id: 's2', label: 'B', correctComponent: 'y' },
  ],
}

describe('gradeItem', () => {
  it('mcq: unanswered is neither answered nor correct', () => {
    expect(gradeItem(mcqItem, undefined)).toEqual({ answered: false, correct: false, detail: null })
  })

  it('mcq: the correct option grades correct', () => {
    const g = gradeItem(mcqItem, 'b')
    expect(g.answered).toBe(true)
    expect(g.correct).toBe(true)
  })

  it('mcq: a wrong option is answered but not correct', () => {
    const g = gradeItem(mcqItem, 'a')
    expect(g.answered).toBe(true)
    expect(g.correct).toBe(false)
  })

  it('circuit: an empty canvas is not answered', () => {
    expect(gradeItem(circuitItem, undefined).answered).toBe(false)
  })

  it('circuit: a Bell-pair circuit reaches the Bell target', () => {
    const g = gradeItem(circuitItem, bellCircuit())
    expect(g.answered).toBe(true)
    expect(g.correct).toBe(true)
  })

  it('code: has not run is not answered', () => {
    expect(gradeItem(codeItem, { code: 'x', hasRun: false }).answered).toBe(false)
  })

  it('code: a run marked correct grades correct', () => {
    const g = gradeItem(codeItem, { code: 'x', hasRun: true, correct: true })
    expect(g.answered).toBe(true)
    expect(g.correct).toBe(true)
  })

  it('hardware: an empty placement map is not answered', () => {
    expect(gradeItem(hardwareItem, {}).answered).toBe(false)
  })

  it('hardware: every slot correct grades correct', () => {
    const g = gradeItem(hardwareItem, { s1: 'x', s2: 'y' })
    expect(g.answered).toBe(true)
    expect(g.correct).toBe(true)
  })

  it('hardware: a partial placement is answered but not correct', () => {
    const g = gradeItem(hardwareItem, { s1: 'x' })
    expect(g.answered).toBe(true)
    expect(g.correct).toBe(false)
  })
})

describe('gradeTest', () => {
  it('rolls up per-item grades into a score/total/passed', () => {
    const items = [mcqItem, circuitItem]
    const answers = { m1: 'b', c1: bellCircuit() }
    const result = gradeTest(items, answers)
    expect(result.score).toBe(2)
    expect(result.total).toBe(2)
    expect(result.passed).toBe(true)
  })

  it('fails a test below the 0.70 mark', () => {
    const items = [mcqItem, circuitItem]
    const answers = { m1: 'a' } // wrong mcq, circuit unanswered
    const result = gradeTest(items, answers)
    expect(result.score).toBe(0)
    expect(result.passed).toBe(false)
  })
})

describe('gradeChallenge', () => {
  it('circuit: reports fidelity as the 0..1 score', () => {
    const result = gradeChallenge(circuitItem, bellCircuit())
    expect(result.score).toBeCloseTo(1, 6)
    expect(result.passed).toBe(true)
  })

  it('hardware: reports the fraction of correct slots as the score', () => {
    const result = gradeChallenge(hardwareItem, { s1: 'x' })
    expect(result.score).toBeCloseTo(0.5, 12)
    expect(result.passed).toBe(false)
  })

  it('code: pass/fail only, 1 or 0', () => {
    expect(gradeChallenge(codeItem, { hasRun: true, correct: true }).score).toBe(1)
    expect(gradeChallenge(codeItem, { hasRun: true, correct: false }).score).toBe(0)
  })
})

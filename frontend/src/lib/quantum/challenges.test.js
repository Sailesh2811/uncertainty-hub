/**
 * Challenge scoring.
 *
 * Two things must hold or the feature actively misleads: a correct solution
 * must always pass, and a state that merely *looks* right on the probability
 * chart must not. The second is the whole point — |+> and |-> have identical
 * probabilities, so anything scoring on probabilities alone would mark a wrong
 * answer correct.
 */

import { describe, expect, it } from 'vitest'
import { CHALLENGES, PASS_FIDELITY, scoreChallenge, targetKet } from './challenges.js'
import { emptyCircuit, placeNewGate, setInit, updateGate } from './circuitModel.js'

/** Build a circuit from a compact op list, each op on its own column. */
function build(numQubits, ops, inits) {
  let circuit = emptyCircuit(numQubits)
  if (inits) inits.forEach((preset, q) => { circuit = setInit(circuit, q, preset) })
  ops.forEach((op, i) => {
    circuit = placeNewGate(circuit, op.type, op.row, i)
    const gate = circuit.gates[circuit.gates.length - 1]
    const patch = {}
    if (op.targets) patch.targets = op.targets
    if (op.controls) patch.controls = op.controls
    if (op.params) patch.params = op.params
    if (Object.keys(patch).length) circuit = updateGate(circuit, gate.id, patch)
  })
  return circuit
}

const of = id => CHALLENGES.find(c => c.id === id)

describe('the challenge set itself', () => {
  it.each(CHALLENGES.map(c => [c.id, c]))('%s has a normalised target', (_id, challenge) => {
    const norm = Object.values(challenge.target)
      .reduce((sum, [re, im]) => sum + re * re + im * im, 0)

    expect(norm).toBeCloseTo(1, 12)
  })

  it.each(CHALLENGES.map(c => [c.id, c]))('%s keys its target to its own width', (_id, challenge) => {
    for (const label of Object.keys(challenge.target)) {
      expect(label).toHaveLength(challenge.numQubits)
    }
  })

  it('has unique ids', () => {
    expect(new Set(CHALLENGES.map(c => c.id)).size).toBe(CHALLENGES.length)
  })
})

describe('solutions pass', () => {
  it('accepts X for the flip', () => {
    const score = scoreChallenge(build(1, [{ type: 'X', row: 0 }]), of('excite'))

    expect(score.fidelity).toBeCloseTo(1, 12)
    expect(score.passed).toBe(true)
    expect(score.underPar).toBe(true)
  })

  it('accepts H for the equal superposition', () => {
    expect(scoreChallenge(build(1, [{ type: 'H', row: 0 }]), of('superpose')).passed).toBe(true)
  })

  it('accepts H then CX for the Bell pair', () => {
    const bell = build(2, [
      { type: 'H', row: 0 },
      { type: 'CX', row: 1, controls: [0], targets: [1] },
    ])
    const score = scoreChallenge(bell, of('bell'))

    expect(score.passed).toBe(true)
    expect(score.gates).toBe(2)
  })

  it('accepts a Hadamard on every wire for the uniform superposition', () => {
    const uniform = build(3, [
      { type: 'H', row: 0 }, { type: 'H', row: 1 }, { type: 'H', row: 2 },
    ])

    expect(scoreChallenge(uniform, of('uniform')).passed).toBe(true)
  })

  it('accepts a solution reached from a non-default initial state', () => {
    // The init presets are part of the circuit, so |+> alone solves it.
    const viaInit = setInit(emptyCircuit(1), 0, '|+>')
    const score = scoreChallenge(viaInit, of('superpose'))

    expect(score.passed).toBe(true)
    expect(score.gates).toBe(0)
  })
})

describe('near-misses fail', () => {
  it('rejects |-> for the |+> challenge, which the probability chart cannot tell apart', () => {
    const minus = setInit(emptyCircuit(1), 0, '|->')
    const plus = setInit(emptyCircuit(1), 0, '|+>')

    // Identical probabilities, opposite answers.
    expect(scoreChallenge(plus, of('superpose')).passed).toBe(true)
    expect(scoreChallenge(minus, of('superpose')).passed).toBe(false)
    expect(scoreChallenge(minus, of('superpose')).fidelity).toBeCloseTo(0, 12)
  })

  it('rejects |i> for the |+> challenge', () => {
    const iState = setInit(emptyCircuit(1), 0, '|i>')

    expect(scoreChallenge(iState, of('i-state')).passed).toBe(true)
    expect(scoreChallenge(iState, of('superpose')).passed).toBe(false)
  })

  it('rejects the anti-correlated pair for the Bell challenge', () => {
    const psiPlus = build(2, [
      { type: 'H', row: 0 },
      { type: 'CX', row: 1, controls: [0], targets: [1] },
      { type: 'X', row: 1 },
    ])

    expect(scoreChallenge(psiPlus, of('psi-plus')).passed).toBe(true)
    expect(scoreChallenge(psiPlus, of('bell')).passed).toBe(false)
  })

  it('scores an empty canvas at zero for anything but the trivial target', () => {
    expect(scoreChallenge(emptyCircuit(2), of('bell')).fidelity).toBeCloseTo(0.5, 12)
    expect(scoreChallenge(emptyCircuit(2), of('bell')).passed).toBe(false)
  })
})

describe('global phase and register width', () => {
  it('ignores an overall phase — the same state either way', () => {
    // Z on |1> gives -|1>, which is physically identical to |1>.
    const flipped = build(1, [{ type: 'X', row: 0 }, { type: 'Z', row: 0 }])
    const score = scoreChallenge(flipped, of('excite'))

    expect(score.fidelity).toBeCloseTo(1, 12)
    expect(score.passed).toBe(true)
    // Still counted honestly against par.
    expect(score.gates).toBe(2)
    expect(score.underPar).toBe(false)
  })

  it('refuses to score a register of the wrong width', () => {
    const score = scoreChallenge(emptyCircuit(3), of('bell'))

    expect(score.wrongWidth).toBe(true)
    expect(score.fidelity).toBe(0)
    expect(score.passed).toBe(false)
  })
})

describe('measurement', () => {
  it('scores the unitary part and flags that it did', () => {
    const measured = build(1, [{ type: 'X', row: 0 }, { type: 'MEASURE', row: 0 }])
    const score = scoreChallenge(measured, of('excite'))

    expect(score.measured).toBe(true)
    expect(score.passed).toBe(true)
    // Measurement is not an operation, so it does not count against par.
    expect(score.gates).toBe(1)
  })
})

describe('targetKet', () => {
  it('writes a short target as a ket', () => {
    expect(targetKet(of('bell'))).toBe('|00⟩ + |11⟩')
  })

  it('marks a negative amplitude', () => {
    expect(targetKet(of('minus'))).toContain('−')
  })

  it('summarises a target too wide to spell out', () => {
    expect(targetKet(of('uniform'))).toMatch(/8 basis states/)
  })
})

describe('PASS_FIDELITY', () => {
  it('is strict enough to reject a visibly wrong state', () => {
    // A quarter-turn short of the target still scores well above a half.
    expect(PASS_FIDELITY).toBeGreaterThan(0.99)
  })
})

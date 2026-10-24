import { describe, it, expect } from 'vitest'
import { emptyCircuit, placeNewGate, setInit } from './circuitModel.js'
import { circuitUnitary, unitaryUnavailable, basisLabel } from './unitary.js'

const close = (z, re, im = 0) => {
  expect(z.re).toBeCloseTo(re, 9)
  expect(z.im).toBeCloseTo(im, 9)
}

describe('circuitUnitary', () => {
  it('gives the Hadamard matrix for one H', () => {
    const U = circuitUnitary(placeNewGate(emptyCircuit(1), 'H', 0, 0))
    const h = Math.SQRT1_2
    close(U[0][0], h); close(U[0][1], h)
    close(U[1][0], h); close(U[1][1], -h)
  })

  it('gives a permutation for CX, in the simulator\'s bit order', () => {
    // CX with control q0, target q1. Index bit q is qubit q, so input index 1
    // (q0 = 1) maps to index 3 (q0 = 1, q1 = 1), and 3 back to 1.
    let c = emptyCircuit(2)
    c = placeNewGate(c, 'CX', 1, 0)
    const g = c.gates[0]
    expect(g.controls).toEqual([0])
    const U = circuitUnitary(c)
    const at = (row, col) => U[row][col].re
    expect([at(0, 0), at(3, 1), at(2, 2), at(1, 3)]).toEqual([1, 1, 1, 1])
    expect(at(1, 1)).toBe(0)
  })

  it('ignores the canvas starting states, which are inputs, not gates', () => {
    let c = placeNewGate(emptyCircuit(1), 'X', 0, 0)
    c = setInit(c, 0, '|+>')
    const U = circuitUnitary(c)
    close(U[0][1], 1); close(U[1][0], 1); close(U[0][0], 0)
  })

  it('is unavailable for a measurement, a condition or a wide register', () => {
    expect(unitaryUnavailable(placeNewGate(emptyCircuit(1), 'MEASURE', 0, 0))).toMatch(/measurement/)
    expect(unitaryUnavailable(emptyCircuit(5))).toMatch(/up to 4 qubits/)
    expect(circuitUnitary(emptyCircuit(5))).toBeNull()
  })
})

describe('basisLabel', () => {
  it('matches the labels the other panels use', () => {
    expect(basisLabel(1, 2)).toBe('01')
    expect(basisLabel(2, 3)).toBe('010')
  })
})

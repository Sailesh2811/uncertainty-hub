// The matrix a circuit applies, for the sandbox's Matrix tab.
//
// No second engine: column k of U is the state the circuit produces from the
// basis state |k>, and the simulator already starts each wire in |0> or |1>
// on request (an init preset). So U is 2^n runs of the statevector engine the
// rest of the sandbox uses, which keeps the matrix and every other panel
// telling one story. The starting states shown on the canvas are not part of
// U: the matrix is what the gates do to any input.
//
// Defined only where a circuit is one unitary. A Measure collapses, and a
// conditional gate depends on a result, so neither has a matrix; the caller
// hides the tab. Past MAX_UNITARY_QUBITS the table (4^n cells) stops being
// something a reader can scan.

import { simulate } from './simulator.js'
import { conditionClauses } from './circuitModel.js'

export const MAX_UNITARY_QUBITS = 4

/** Why a circuit has no matrix to show, or null when it has one. */
export function unitaryUnavailable(circuit) {
  if (circuit.numQubits > MAX_UNITARY_QUBITS) {
    return `The matrix is shown for up to ${MAX_UNITARY_QUBITS} qubits; this circuit has ${circuit.numQubits}.`
  }
  if (circuit.gates.some(g => g.type === 'MEASURE')) {
    return 'A measurement collapses the state, so a circuit with one is not a single matrix. Remove the Measure gates to see the matrix of the rest.'
  }
  if (circuit.gates.some(g => conditionClauses(g).length)) {
    return 'A conditional gate depends on a measured bit, so this circuit is not a single matrix.'
  }
  return null
}

/**
 * U as rows of { re, im }: U[row][col] is the amplitude of output |row> for
 * input |col>, indices in the simulator's own (little-endian) order, so row
 * and column labels read like every other panel.
 */
export function circuitUnitary(circuit) {
  if (unitaryUnavailable(circuit)) return null
  const n = circuit.numQubits
  const dim = 1 << n
  const U = Array.from({ length: dim }, () => new Array(dim))
  for (let col = 0; col < dim; col++) {
    const inits = Array.from({ length: n }, (_, q) => (((col >> q) & 1) ? '|1>' : '|0>'))
    const { statevector } = simulate({ ...circuit, inits })
    for (let row = 0; row < dim; row++) U[row][col] = statevector[row]
  }
  return U
}

/** The basis label of index i, matching the simulator's labelOf. */
export function basisLabel(i, numQubits) {
  let s = ''
  for (let q = numQubits - 1; q >= 0; q--) s += (i >> q) & 1
  return s
}

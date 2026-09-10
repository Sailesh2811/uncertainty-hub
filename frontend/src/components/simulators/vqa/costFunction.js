import { simulate } from '../../../lib/quantum/simulator'
import { generateAnsatz } from './ansatzGenerator'

// Runs the ansatz on this project's own client-side statevector engine
// (lib/quantum/simulator.js), the same engine every other lesson lab uses.
// A gradient step needs one evaluation per parameter, so a network round
// trip per evaluation was the wrong shape here: for a 4-qubit, depth-5
// ansatz a single optimizer step meant 25 HTTP calls, and a 100-iteration
// run meant thousands. Running locally makes the whole loop near-instant
// and removes a failure mode where a dropped request silently reported
// cost 0 and the optimizer kept "improving" against a wrong number.

function circuitGatesFor(operations) {
  return operations.map((op, index) => (
    op.gate === 'RY'
      ? { id: `g${index}`, type: 'RY', targets: [op.target], params: [op.angle], column: index }
      : { id: `g${index}`, type: 'CX', targets: [op.target], controls: [op.control], column: index }
  ))
}

// <Z_i Z_j>, read off the diagonal of the probability distribution: Z⊗Z is
// diagonal in the computational basis, so no amplitude phase ever enters.
function expectationZZ(probs, i, j) {
  let value = 0
  for (const [bitstring, p] of Object.entries(probs)) {
    const bi = bitstring[bitstring.length - 1 - i] === '1' ? -1 : 1
    const bj = bitstring[bitstring.length - 1 - j] === '1' ? -1 : 1
    value += p * bi * bj
  }
  return value
}

export function computeCost(params, numQubits, depth, hamiltonianType) {
  const { operations } = generateAnsatz(numQubits, depth, params)
  const circuit = { numQubits, gates: circuitGatesFor(operations) }
  const { reducedStates, probs } = simulate(circuit, { lean: true })

  switch (hamiltonianType) {
    case 'Z0':
      return reducedStates[0].z

    case 'Z0+Z1':
      if (numQubits < 2) throw new Error('The Z0 + Z1 observable needs at least 2 qubits.')
      return reducedStates[0].z + reducedStates[1].z

    case 'Ising': {
      if (numQubits < 2) throw new Error('The Ising chain needs at least 2 qubits.')
      let cost = 0
      for (let i = 0; i < numQubits - 1; i += 1) cost += expectationZZ(probs, i, i + 1)
      return cost
    }

    default:
      return reducedStates[0].z
  }
}

// The exact ground-state energy for each observable above. Every term is a
// Z or a Z⊗Z, so the full Hamiltonian is diagonal in the computational
// basis: its minimum eigenvalue is just the best assignment of +-1 to each
// qubit, always reachable by *some* computational basis state, whether or
// not this ansatz can reach it. Z0 + Z1 bottoms out at -2 (both qubits at
// |1>). The Ising chain bottoms out at -(numQubits - 1), one alternating
// |0101...> assignment putting every bond in its lower ZZ state.
export function theoreticalMinimum(hamiltonianType, numQubits) {
  switch (hamiltonianType) {
    case 'Z0':
      return -1
    case 'Z0+Z1':
      return -2
    case 'Ising':
      return -(numQubits - 1)
    default:
      return -1
  }
}

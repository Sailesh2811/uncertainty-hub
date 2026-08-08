// Predefined example circuits. Each builder returns a canonical Circuit that
// the sandbox can load directly. Gates are added in order, then auto-arranged
// into minimal columns (physics preserved).

import { emptyCircuit, newId, autoArrange } from './circuitModel.js'

// ops: [{ type, targets:[], controls?:[], params?:[] }] applied left-to-right.
function build(numQubits, ops, inits) {
  let circuit = emptyCircuit(numQubits)
  if (inits) circuit = { ...circuit, inits }
  const gates = ops.map((op, i) => ({
    id: newId(),
    type: op.type,
    targets: op.targets,
    controls: op.controls || [],
    ...(op.params ? { params: op.params } : {}),
    column: i, // pre-order; autoArrange compacts while keeping order
  }))
  return autoArrange({ ...circuit, gates })
}

export const TEMPLATES = [
  {
    id: 'superposition',
    label: 'Superposition',
    level: 'Beginner',
    blurb: 'A single Hadamard puts one qubit into an equal |0⟩/|1⟩ superposition.',
    make: () => build(1, [{ type: 'H', targets: [0] }]),
  },
  {
    id: 'bell',
    label: 'Bell State',
    level: 'Beginner',
    blurb: 'H + CNOT creates the maximally entangled pair (|00⟩ + |11⟩)/√2.',
    make: () => build(2, [
      { type: 'H', targets: [0] },
      { type: 'CX', targets: [1], controls: [0] },
    ]),
  },
  {
    id: 'ghz',
    label: 'GHZ State',
    level: 'Intermediate',
    blurb: 'Three-qubit entanglement: (|000⟩ + |111⟩)/√2.',
    make: () => build(3, [
      { type: 'H', targets: [0] },
      { type: 'CX', targets: [1], controls: [0] },
      { type: 'CX', targets: [2], controls: [1] },
    ]),
  },
  {
    id: 'teleportation',
    label: 'Quantum Teleportation',
    level: 'Intermediate',
    blurb: 'Prepares a Bell pair on q1/q2, entangles the message qubit q0, then measures both. ' +
      'The sandbox samples real outcomes but has no classical-control step, so it shows the entangling + measurement half of the protocol, not the corrective X/Z on q2.',
    make: () => build(3, [
      { type: 'H', targets: [1] },
      { type: 'CX', targets: [2], controls: [1] },
      { type: 'CX', targets: [1], controls: [0] },
      { type: 'H', targets: [0] },
      { type: 'MEASURE', targets: [0] },
      { type: 'MEASURE', targets: [1] },
    ]),
  },
  {
    id: 'deutsch-jozsa',
    label: 'Deutsch–Jozsa',
    level: 'Advanced',
    blurb: 'Two-qubit DJ with a balanced oracle (CNOT); a single query reveals the function type.',
    make: () => build(2, [
      { type: 'X', targets: [1] },
      { type: 'H', targets: [0] },
      { type: 'H', targets: [1] },
      { type: 'CX', targets: [1], controls: [0] }, // balanced oracle
      { type: 'H', targets: [0] },
      { type: 'MEASURE', targets: [0] },
    ]),
  },
  {
    id: 'qft3',
    label: 'Quantum Fourier Transform',
    level: 'Advanced',
    blurb: '3-qubit QFT: Hadamards interleaved with controlled phase rotations (π/2, π/4), then a swap.',
    make: () => build(3, [
      { type: 'H', targets: [0] },
      { type: 'CP', targets: [1], controls: [0], params: [Math.PI / 2] },
      { type: 'H', targets: [1] },
      { type: 'CP', targets: [2], controls: [0], params: [Math.PI / 4] },
      { type: 'CP', targets: [2], controls: [1], params: [Math.PI / 2] },
      { type: 'H', targets: [2] },
      { type: 'SWAP', targets: [0, 2] },
    ]),
  },
]

export const TEMPLATE_LEVELS = ['Beginner', 'Intermediate', 'Advanced']

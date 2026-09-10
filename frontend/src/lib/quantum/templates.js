// Predefined example circuits. Each builder returns a canonical Circuit that
// the sandbox can load directly. Gates are added in order, then auto-arranged
// into minimal columns (physics preserved).

import { emptyCircuit, newId, autoArrange } from './circuitModel.js'

// ops: [{ type, targets:[], controls?:[], params?:[], condition?:{bit,value} }]
// applied left-to-right.
function build(numQubits, ops, inits) {
  let circuit = emptyCircuit(numQubits)
  if (inits) circuit = { ...circuit, inits }
  const gates = ops.map((op, i) => ({
    id: newId(),
    type: op.type,
    targets: op.targets,
    controls: op.controls || [],
    ...(op.params ? { params: op.params } : {}),
    ...(op.condition ? { condition: op.condition } : {}),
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
    blurb: 'The full protocol. q0 starts in |i⟩; a Bell pair on q1/q2 carries it across, ' +
      'both are measured, and the corrections on q2 are conditioned on those two classical bits. ' +
      'Check the Bloch tab — q2 ends up in |i⟩ whichever outcome the measurements happen to give.',
    make: () => build(3, [
      { type: 'H', targets: [1] },
      { type: 'CX', targets: [2], controls: [1] },
      { type: 'CX', targets: [1], controls: [0] },
      { type: 'H', targets: [0] },
      { type: 'MEASURE', targets: [0] },
      { type: 'MEASURE', targets: [1] },
      // The corrections that make it teleportation rather than half a protocol.
      { type: 'X', targets: [2], condition: { bits: [{ bit: 1, value: 1 }] } },
      { type: 'Z', targets: [2], condition: { bits: [{ bit: 0, value: 1 }] } },
    ], ['|i>', '|0>', '|0>']),
  },
  {
    id: 'bit-flip-code',
    label: 'Bit-Flip Correction',
    level: 'Intermediate',
    blurb: 'One logical qubit spread over q0-q2, with an X error injected on q0. ' +
      'The ancillas measure the parity of neighbouring pairs, and the three conditional X ' +
      'gates read that two-bit syndrome to repair whichever qubit flipped — never by ' +
      'looking at the data qubits. Move the error to q1 or q2 and the right correction fires.',
    make: () => build(5, [
      // Encode |+> across three data qubits.
      { type: 'CX', targets: [1], controls: [0] },
      { type: 'CX', targets: [2], controls: [0] },
      { type: 'BARRIER', targets: [0, 1, 2, 3, 4] },
      // The error we are going to detect.
      { type: 'X', targets: [0] },
      { type: 'BARRIER', targets: [0, 1, 2, 3, 4] },
      // Syndrome extraction onto the ancillas q3, q4.
      { type: 'CX', targets: [3], controls: [0] },
      { type: 'CX', targets: [3], controls: [1] },
      { type: 'CX', targets: [4], controls: [1] },
      { type: 'CX', targets: [4], controls: [2] },
      { type: 'MEASURE', targets: [3] },
      { type: 'MEASURE', targets: [4] },
      // The syndrome names the qubit: only one of these three can match.
      //   c3 c4 = 1 0 → q0 flipped   1 1 → q1 flipped   0 1 → q2 flipped
      { type: 'X', targets: [0], condition: { bits: [{ bit: 3, value: 1 }, { bit: 4, value: 0 }] } },
      { type: 'X', targets: [1], condition: { bits: [{ bit: 3, value: 1 }, { bit: 4, value: 1 }] } },
      { type: 'X', targets: [2], condition: { bits: [{ bit: 3, value: 0 }, { bit: 4, value: 1 }] } },
    ], ['|+>', '|0>', '|0>', '|0>', '|0>']),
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

import { emptyCircuit, newId } from '../../lib/quantum/circuitModel.js'

// Three ready-made registers the chapter compares. The W state needs amplitudes
// of 1/√3, which no Clifford gate reaches, so it is built from RY rotations:
// RY(2 arccos(1/√3)) splits q0 one third to two thirds, a controlled Hadamard
// (RY(π/4), CX, RY(-π/4) on q1) halves the |1⟩ branch, and two CNOTs and an X
// put the single 1 on each wire in turn. multiQubitPresets.test.js checks it.
const g = (type, targets, controls = [], params) => ({ type, targets, controls, ...(params ? { params } : {}) })
export const PRESETS = [
  { key: 'bell', label: 'Bell pair', numQubits: 2, gates: [g('H', [0]), g('CX', [1], [0])] },
  { key: 'ghz', label: 'GHZ', numQubits: 3, gates: [g('H', [0]), g('CX', [1], [0]), g('CX', [2], [1])] },
  {
    key: 'w',
    label: 'W',
    numQubits: 3,
    gates: [
      g('RY', [0], [], [2 * Math.acos(1 / Math.sqrt(3))]),
      g('RY', [1], [], [Math.PI / 4]),
      g('CX', [1], [0]),
      g('RY', [1], [], [-Math.PI / 4]),
      g('CX', [2], [1]),
      g('CX', [1], [0]),
      g('X', [0]),
    ],
  },
]

export function presetCircuit(key) {
  const preset = PRESETS.find(p => p.key === key)
  const circuit = emptyCircuit(preset.numQubits)
  circuit.gates = preset.gates.map((gate, column) => ({ ...gate, id: newId(), column }))
  return circuit
}


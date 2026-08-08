// Generate Qiskit / Cirq / PennyLane code from the canonical circuit.
// Gates are emitted in (column, then min-row) order.

import { gateWires } from './circuitModel.js'

function orderedGates(circuit) {
  return [...circuit.gates].sort((a, b) => {
    if (a.column !== b.column) return a.column - b.column
    return Math.min(...gateWires(a)) - Math.min(...gateWires(b))
  })
}

const fmtAngle = (v) => {
  const r = v / Math.PI
  const rounded = Math.round(r * 100) / 100
  if (Math.abs(rounded) < 1e-9) return '0'
  if (Math.abs(rounded - 1) < 1e-9) return 'pi'
  if (Math.abs(rounded + 1) < 1e-9) return '-pi'
  return `${rounded} * pi`
}

// A bare fraction of pi (for APIs that take "turns" rather than radians, e.g.
// cirq's *PowGate `exponent`).
const fmtTurns = (v) => Math.round((v / Math.PI) * 1000) / 1000

// Init-state prep lines (only for non-|0> qubits) so exported code matches viz.
function initPrep(circuit, emit) {
  const lines = []
  circuit.inits.forEach((preset, q) => {
    if (!preset || preset === '|0>') return
    const seq = {
      '|1>': ['X'],
      '|+>': ['H'],
      '|->': ['X', 'H'],
      '|i>': ['H', 'S'],
      '|-i>': ['H', 'Sdg'],
    }[preset] || []
    seq.forEach(g => lines.push(emit(g, q)))
  })
  return lines
}

export function generateQiskit(circuit) {
  const n = circuit.numQubits
  const emit = (g, q) => {
    const map = { X: `qc.x(${q})`, H: `qc.h(${q})`, S: `qc.s(${q})`, Sdg: `qc.sdg(${q})` }
    return map[g]
  }
  const prep = initPrep(circuit, emit)

  const lines = []
  for (const g of orderedGates(circuit)) {
    const t = g.targets
    const cs = g.controls || []
    const a = g.params?.[0] ?? 0
    switch (g.type) {
      case 'H': lines.push(`qc.h(${t[0]})`); break
      case 'X': lines.push(`qc.x(${t[0]})`); break
      case 'Y': lines.push(`qc.y(${t[0]})`); break
      case 'Z': lines.push(`qc.z(${t[0]})`); break
      case 'S': lines.push(`qc.s(${t[0]})`); break
      case 'T': lines.push(`qc.t(${t[0]})`); break
      case 'RX': lines.push(`qc.rx(${fmtAngle(a)}, ${t[0]})`); break
      case 'RY': lines.push(`qc.ry(${fmtAngle(a)}, ${t[0]})`); break
      case 'RZ': lines.push(`qc.rz(${fmtAngle(a)}, ${t[0]})`); break
      case 'CX': lines.push(`qc.cx(${cs[0]}, ${t[0]})`); break
      case 'CY': lines.push(`qc.cy(${cs[0]}, ${t[0]})`); break
      case 'CZ': lines.push(`qc.cz(${cs[0]}, ${t[0]})`); break
      case 'CP': lines.push(`qc.cp(${fmtAngle(a)}, ${cs[0]}, ${t[0]})`); break
      case 'CCX': lines.push(`qc.ccx(${cs[0]}, ${cs[1]}, ${t[0]})`); break
      case 'SWAP': lines.push(`qc.swap(${t[0]}, ${t[1]})`); break
      case 'MEASURE': lines.push(`qc.measure(${t[0]}, ${t[0]})`); break
      case 'BARRIER': lines.push(`qc.barrier(${t[0]})`); break
      default: break
    }
  }

  const body = [...prep, ...lines]
  return `from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

qc = QuantumCircuit(${n}, ${n})
${body.length ? '# --- gates in time order ---\n' + body.join('\n') : '# (empty circuit)'}

# Inspect the statevector / probabilities
state = Statevector.from_instruction(qc)
print(state.probabilities_dict())`
}

export function generateCirq(circuit) {
  const n = circuit.numQubits
  const emit = (g, q) => {
    const map = { X: `cirq.X(q[${q}])`, H: `cirq.H(q[${q}])`, S: `cirq.S(q[${q}])`, Sdg: `cirq.S(q[${q}]) ** -1` }
    return map[g]
  }
  const prep = initPrep(circuit, emit)

  const lines = []
  for (const g of orderedGates(circuit)) {
    const t = g.targets
    const cs = g.controls || []
    const a = g.params?.[0] ?? 0
    switch (g.type) {
      case 'H': lines.push(`cirq.H(q[${t[0]}])`); break
      case 'X': lines.push(`cirq.X(q[${t[0]}])`); break
      case 'Y': lines.push(`cirq.Y(q[${t[0]}])`); break
      case 'Z': lines.push(`cirq.Z(q[${t[0]}])`); break
      case 'S': lines.push(`cirq.S(q[${t[0]}])`); break
      case 'T': lines.push(`cirq.T(q[${t[0]}])`); break
      case 'RX': lines.push(`cirq.rx(${fmtAngle(a)})(q[${t[0]}])`); break
      case 'RY': lines.push(`cirq.ry(${fmtAngle(a)})(q[${t[0]}])`); break
      case 'RZ': lines.push(`cirq.rz(${fmtAngle(a)})(q[${t[0]}])`); break
      case 'CX': lines.push(`cirq.CNOT(q[${cs[0]}], q[${t[0]}])`); break
      case 'CY': lines.push(`cirq.Y(q[${t[0]}]).controlled_by(q[${cs[0]}])`); break
      case 'CZ': lines.push(`cirq.CZ(q[${cs[0]}], q[${t[0]}])`); break
      case 'CP': lines.push(`cirq.CZPowGate(exponent=${fmtTurns(a)})(q[${cs[0]}], q[${t[0]}])`); break
      case 'CCX': lines.push(`cirq.CCNOT(q[${cs[0]}], q[${cs[1]}], q[${t[0]}])`); break
      case 'SWAP': lines.push(`cirq.SWAP(q[${t[0]}], q[${t[1]}])`); break
      case 'MEASURE': lines.push(`cirq.measure(q[${t[0]}], key='m${t[0]}')`); break
      default: break
    }
  }

  const body = [...prep, ...lines]
  const indented = body.length ? body.map(l => '    ' + l).join(',\n') : '    # (empty circuit)'
  return `import cirq

q = cirq.LineQubit.range(${n})
circuit = cirq.Circuit([
${indented}
])
print(circuit)

state = cirq.Simulator().simulate(circuit)
print(state.dirac_notation())`
}

export function generatePennyLane(circuit) {
  const n = circuit.numQubits
  const emit = (g, q) => {
    const map = { X: `qml.PauliX(wires=${q})`, H: `qml.Hadamard(wires=${q})`, S: `qml.S(wires=${q})`, Sdg: `qml.adjoint(qml.S)(wires=${q})` }
    return map[g]
  }
  const prep = initPrep(circuit, emit)

  const lines = []
  for (const g of orderedGates(circuit)) {
    const t = g.targets
    const cs = g.controls || []
    const a = g.params?.[0] ?? 0
    switch (g.type) {
      case 'H': lines.push(`qml.Hadamard(wires=${t[0]})`); break
      case 'X': lines.push(`qml.PauliX(wires=${t[0]})`); break
      case 'Y': lines.push(`qml.PauliY(wires=${t[0]})`); break
      case 'Z': lines.push(`qml.PauliZ(wires=${t[0]})`); break
      case 'S': lines.push(`qml.S(wires=${t[0]})`); break
      case 'T': lines.push(`qml.T(wires=${t[0]})`); break
      case 'RX': lines.push(`qml.RX(${fmtAngle(a)}, wires=${t[0]})`); break
      case 'RY': lines.push(`qml.RY(${fmtAngle(a)}, wires=${t[0]})`); break
      case 'RZ': lines.push(`qml.RZ(${fmtAngle(a)}, wires=${t[0]})`); break
      case 'CX': lines.push(`qml.CNOT(wires=[${cs[0]}, ${t[0]}])`); break
      case 'CY': lines.push(`qml.CY(wires=[${cs[0]}, ${t[0]}])`); break
      case 'CZ': lines.push(`qml.CZ(wires=[${cs[0]}, ${t[0]}])`); break
      case 'CP': lines.push(`qml.ControlledPhaseShift(${fmtAngle(a)}, wires=[${cs[0]}, ${t[0]}])`); break
      case 'CCX': lines.push(`qml.Toffoli(wires=[${cs[0]}, ${cs[1]}, ${t[0]}])`); break
      case 'SWAP': lines.push(`qml.SWAP(wires=[${t[0]}, ${t[1]}])`); break
      case 'MEASURE': lines.push(`# measurement on wire ${t[0]}`); break
      default: break
    }
  }

  const body = [...prep, ...lines]
  const indented = body.length ? body.map(l => '    ' + l).join('\n') : '    pass  # (empty circuit)'
  return `import pennylane as qml

dev = qml.device("default.qubit", wires=${n})

@qml.qnode(dev)
def circuit():
${indented}
    return qml.probs(wires=range(${n}))

print(circuit())`
}

export function generateQASM(circuit) {
  const n = circuit.numQubits
  const emit = (g, q) => ({ X: `x q[${q}];`, H: `h q[${q}];`, S: `s q[${q}];`, Sdg: `sdg q[${q}];` }[g])
  const prep = initPrep(circuit, emit)

  const lines = []
  for (const g of orderedGates(circuit)) {
    const t = g.targets
    const cs = g.controls || []
    const a = g.params?.[0] ?? 0
    switch (g.type) {
      case 'H': lines.push(`h q[${t[0]}];`); break
      case 'X': lines.push(`x q[${t[0]}];`); break
      case 'Y': lines.push(`y q[${t[0]}];`); break
      case 'Z': lines.push(`z q[${t[0]}];`); break
      case 'S': lines.push(`s q[${t[0]}];`); break
      case 'T': lines.push(`t q[${t[0]}];`); break
      case 'RX': lines.push(`rx(${fmtAngle(a)}) q[${t[0]}];`); break
      case 'RY': lines.push(`ry(${fmtAngle(a)}) q[${t[0]}];`); break
      case 'RZ': lines.push(`rz(${fmtAngle(a)}) q[${t[0]}];`); break
      case 'CX': lines.push(`cx q[${cs[0]}],q[${t[0]}];`); break
      case 'CY': lines.push(`cy q[${cs[0]}],q[${t[0]}];`); break
      case 'CZ': lines.push(`cz q[${cs[0]}],q[${t[0]}];`); break
      case 'CP': lines.push(`cu1(${fmtAngle(a)}) q[${cs[0]}],q[${t[0]}];`); break
      case 'CCX': lines.push(`ccx q[${cs[0]}],q[${cs[1]}],q[${t[0]}];`); break
      case 'SWAP': lines.push(`swap q[${t[0]}],q[${t[1]}];`); break
      case 'MEASURE': lines.push(`measure q[${t[0]}] -> c[${t[0]}];`); break
      case 'BARRIER': lines.push(`barrier q[${t[0]}];`); break
      default: break
    }
  }

  const body = [...prep, ...lines]
  return `OPENQASM 2.0;
include "qelib1.inc";

qreg q[${n}];
creg c[${n}];
${body.length ? body.join('\n') : '// (empty circuit)'}`
}

export const CODEGEN = {
  qiskit: generateQiskit,
  cirq: generateCirq,
  pennylane: generatePennyLane,
  qasm: generateQASM,
}

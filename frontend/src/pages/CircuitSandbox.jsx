import { useState, useEffect, useRef } from 'react'
import axios from 'axios'
import { useNavigate } from 'react-router-dom'
import {
  Play,
  RotateCcw,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Copy,
  Check,
  Send,
  Loader2,
  Sparkles,
  Info,
  Sliders,
  Move
} from 'lucide-react'
import BlochSphere from '../components/BlochSphere'
import ProbabilityChart from '../components/ProbabilityChart'

// Single-qubit Bloch vector calculation using partial trace
function getSingleQubitBlochVector(amplitudes, numQubits, qubitIdx) {
  if (!amplitudes) return null
  const charIdx = numQubits - 1 - qubitIdx

  let rho00 = 0
  let rho11 = 0
  let rho01_real = 0
  let rho01_imag = 0

  const numStates = 1 << numQubits
  for (let i = 0; i < numStates; i++) {
    const bitstring = i.toString(2).padStart(numQubits, '0')
    const c_i = amplitudes[bitstring] || { real: 0, imag: 0 }

    if (bitstring[charIdx] === '0') {
      const matchedBitstring =
        bitstring.substring(0, charIdx) + '1' + bitstring.substring(charIdx + 1)
      const c_j = amplitudes[matchedBitstring] || { real: 0, imag: 0 }

      rho00 += c_i.real * c_i.real + c_i.imag * c_i.imag

      // rho01 = c_i * conj(c_j)
      // (a + ib)(c - id) = (ac + bd) + i(bc - ad)
      rho01_real += c_i.real * c_j.real + c_i.imag * c_j.imag
      rho01_imag += c_i.imag * c_j.real - c_i.real * c_j.imag
    } else {
      rho11 += c_i.real * c_i.real + c_i.imag * c_i.imag
    }
  }

  const x = 2 * rho01_real
  const y = -2 * rho01_imag
  const z = rho00 - rho11

  return { x, y, z }
}

function generateQiskit(operations, numQubits) {
  let gates = ''
  operations.forEach((op) => {
    if (!op) return
    if (op.gate === 'H') {
      gates += `qc.h(${op.target})\n`
    } else if (op.gate === 'X') {
      gates += `qc.x(${op.target})\n`
    } else if (op.gate === 'Y') {
      gates += `qc.y(${op.target})\n`
    } else if (op.gate === 'Z') {
      gates += `qc.z(${op.target})\n`
    } else if (op.gate === 'S') {
      gates += `qc.s(${op.target})\n`
    } else if (op.gate === 'T') {
      gates += `qc.t(${op.target})\n`
    } else if (op.gate === 'CNOT') {
      gates += `qc.cx(${op.control}, ${op.target})\n`
    } else if (op.gate === 'CZ') {
      gates += `qc.cz(${op.control}, ${op.target})\n`
    } else if (op.gate === 'CCX') {
      gates += `qc.ccx(${op.control1}, ${op.control2}, ${op.target})\n`
    } else if (op.gate === 'SWAP') {
      gates += `qc.swap(${op.target1}, ${op.target2})\n`
    } else if (op.gate === 'MEASURE') {
      gates += `qc.measure(${op.target}, ${op.target})\n`
    }
  })

  return `from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator
from qiskit.visualization import plot_histogram
import matplotlib.pyplot as plt

# Create a Quantum Circuit with ${numQubits} qubits
qc = QuantumCircuit(${numQubits}, ${numQubits})

# Apply gates
${gates.split('\n').map((line) => (line ? '  ' + line : '')).join('\n')}
# Run simulation
simulator = AerSimulator()
result = simulator.run(qc, shots=1024).result()
counts = result.get_counts()

print("Simulation Results:")
for state, count in sorted(counts.items()):
    print(f"  |{state}> : {count} shots ({count/10.24:.1f}%)")
`
}

function generateCirq(operations, numQubits) {
  let gates = ''
  operations.forEach((op) => {
    if (!op) return
    if (op.gate === 'H') {
      gates += `circuit.append(cirq.H(qubits[${op.target}]))\n`
    } else if (op.gate === 'X') {
      gates += `circuit.append(cirq.X(qubits[${op.target}]))\n`
    } else if (op.gate === 'Y') {
      gates += `circuit.append(cirq.Y(qubits[${op.target}]))\n`
    } else if (op.gate === 'Z') {
      gates += `circuit.append(cirq.Z(qubits[${op.target}]))\n`
    } else if (op.gate === 'S') {
      gates += `circuit.append(cirq.S(qubits[${op.target}]))\n`
    } else if (op.gate === 'T') {
      gates += `circuit.append(cirq.T(qubits[${op.target}]))\n`
    } else if (op.gate === 'CNOT') {
      gates += `circuit.append(cirq.CNOT(qubits[${op.control}], qubits[${op.target}]))\n`
    } else if (op.gate === 'CZ') {
      gates += `circuit.append(cirq.CZ(qubits[${op.control}], qubits[${op.target}]))\n`
    } else if (op.gate === 'CCX') {
      gates += `circuit.append(cirq.TOFFOLI(qubits[${op.control1}], qubits[${op.control2}], qubits[${op.target}]))\n`
    } else if (op.gate === 'SWAP') {
      gates += `circuit.append(cirq.SWAP(qubits[${op.target1}], qubits[${op.target2}]))\n`
    } else if (op.gate === 'MEASURE') {
      gates += `circuit.append(cirq.measure(qubits[${op.target}], key='m${op.target}'))\n`
    }
  })

  return `import cirq

# Create qubits and circuit
qubits = cirq.LineQubit.range(${numQubits})
circuit = cirq.Circuit()

# Apply gates
${gates.split('\n').map((line) => (line ? '  ' + line : '')).join('\n')}
# Run simulation
simulator = cirq.Simulator()
result = simulator.run(circuit, repetitions=1024)

print("Circuit layout:")
print(circuit)
print("\\nSimulation outcomes:")
print(result)
`
}

function generatePennyLane(operations, numQubits) {
  let gates = ''
  operations.forEach((op) => {
    if (!op) return
    if (op.gate === 'H') {
      gates += `qml.Hadamard(wires=${op.target})\n`
    } else if (op.gate === 'X') {
      gates += `qml.PauliX(wires=${op.target})\n`
    } else if (op.gate === 'Y') {
      gates += `qml.PauliY(wires=${op.target})\n`
    } else if (op.gate === 'Z') {
      gates += `qml.PauliZ(wires=${op.target})\n`
    } else if (op.gate === 'S') {
      gates += `qml.S(wires=${op.target})\n`
    } else if (op.gate === 'T') {
      gates += `qml.T(wires=${op.target})\n`
    } else if (op.gate === 'CNOT') {
      gates += `qml.CNOT(wires=[${op.control}, ${op.target}])\n`
    } else if (op.gate === 'CZ') {
      gates += `qml.CZ(wires=[${op.control}, ${op.target}])\n`
    } else if (op.gate === 'CCX') {
      gates += `qml.Toffoli(wires=[${op.control1}, ${op.control2}, ${op.target}])\n`
    } else if (op.gate === 'SWAP') {
      gates += `qml.SWAP(wires=[${op.target1}, ${op.target2}])\n`
    } else if (op.gate === 'MEASURE') {
      gates += `# Measurement on wire ${op.target}\n`
    }
  })

  return `import pennylane as qml

# Create PennyLane device
dev = qml.device("default.qubit", wires=${numQubits})

@qml.qnode(dev)
def quantum_circuit():
  # Apply gates
${gates.split('\n').map((line) => (line ? '    ' + line : '')).join('\n')}
  return qml.probs(wires=range(${numQubits}))

probs = quantum_circuit()
states = [format(i, '0${numQubits}b') for i in range(${1 << numQubits})]

print("Simulation Probabilities:")
for state, prob in zip(states, probs):
    if prob > 1e-4:
        print(f"  |{state}> : {prob*100:.1f}%")
`
}

function highlightPython(code) {
  if (!code) return ''

  let escaped = code
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')

  const tokens = []
  
  function addToken(content, color, isBold = false, isItalic = false) {
    const id = `__PY_TOKEN_${tokens.length}__`
    let style = `color: ${color};`
    if (isBold) style += ' font-weight: bold;'
    if (isItalic) style += ' font-style: italic;'
    tokens.push(`<span style="${style}">${content}</span>`)
    return id
  }

  // 1. Comments
  escaped = escaped.replace(/(#[^\n]*)/g, (match) => {
    return addToken(match, '#78716C', false, true)
  })

  // 2. Double-quoted strings
  escaped = escaped.replace(/("[^"\\]*(?:\\.[^"\\]*)*")/g, (match) => {
    return addToken(match, '#FDBA74')
  })

  // 3. Single-quoted strings
  escaped = escaped.replace(/('[^'\\]*(?:\\.[^'\\]*)*')/g, (match) => {
    return addToken(match, '#FDBA74')
  })

  // 4. Keywords
  const keywords = ['from', 'import', 'print', 'for', 'in', 'sorted', 'items', 'range', 'if', 'def', 'return', 'as']
  keywords.forEach(kw => {
    const regex = new RegExp(`\\b${kw}\\b`, 'g')
    escaped = escaped.replace(regex, () => addToken(kw, '#F43F5E', true))
  })

  // 5. Classes and Libraries
  const classes = ['QuantumCircuit', 'AerSimulator', 'cirq', 'LineQubit', 'Circuit', 'Simulator', 'pennylane', 'qml', 'device', 'qnode', 'probs', 'matplotlib', 'plt']
  classes.forEach(cls => {
    const regex = new RegExp(`\\b${cls}\\b`, 'g')
    escaped = escaped.replace(regex, () => addToken(cls, '#38BDF8', true))
  })

  // 6. Methods and functions
  const methods = ['run', 'result', 'get_counts', 'append', 'measure', 'Toffoli', 'CNOT', 'CZ', 'Hadamard', 'PauliX', 'PauliY', 'PauliZ', 'S', 'T', 'SWAP']
  methods.forEach(m => {
    const regex = new RegExp(`\\b${m}\\b`, 'g')
    escaped = escaped.replace(regex, () => addToken(m, '#2DD4BF'))
  })

  // 7. Numbers
  escaped = escaped.replace(/\b(\d+(?:\.\d+)?)\b/g, (match) => {
    return addToken(match, '#34D399')
  })

  // Restore all tokens
  for (let i = tokens.length - 1; i >= 0; i--) {
    escaped = escaped.replace(`__PY_TOKEN_${i}__`, tokens[i])
  }

  return escaped
}

const GATE_PALETTE = [
  { gate: 'H', label: 'Hadamard', color: 'border-purple-500/50 bg-purple-500/10 text-purple-400' },
  { gate: 'X', label: 'Pauli-X', color: 'border-red-500/50 bg-red-500/10 text-red-400' },
  { gate: 'Y', label: 'Pauli-Y', color: 'border-green-500/50 bg-green-500/10 text-green-400' },
  { gate: 'Z', label: 'Pauli-Z', color: 'border-blue-500/50 bg-blue-500/10 text-blue-400' },
  { gate: 'S', label: 'Phase (S)', color: 'border-cyan-500/50 bg-cyan-500/10 text-cyan-400' },
  { gate: 'T', label: 'Phase (T)', color: 'border-amber-500/50 bg-amber-500/10 text-amber-400' },
  { gate: 'CNOT', label: 'CNOT', color: 'border-teal-500/50 bg-teal-500/10 text-teal-400' },
  { gate: 'CZ', label: 'CZ', color: 'border-emerald-500/50 bg-emerald-500/10 text-emerald-400' },
  { gate: 'CCX', label: 'Toffoli', color: 'border-indigo-500/50 bg-indigo-500/10 text-indigo-400' },
  { gate: 'SWAP', label: 'SWAP', color: 'border-pink-500/50 bg-pink-500/10 text-pink-400' },
  { gate: 'MEASURE', label: 'Measure', color: 'border-slate-500/50 bg-slate-500/10 text-slate-400' }
]

export default function CircuitSandbox() {
  const navigate = useNavigate()

  // Sandbox State
  const [numQubits, setNumQubits] = useState(3)
  const [operations, setOperations] = useState([
    { gate: 'H', target: 0 },
    { gate: 'CNOT', control: 0, target: 1 },
    { gate: 'CNOT', control: 1, target: 2 },
    null,
    null,
    null
  ])

  // Active configuration operation index
  const [configOpIdx, setConfigOpIdx] = useState(null)

  // Drag over step highlighting
  const [dragOverStep, setDragOverStep] = useState(null)

  // Code Generation Tabs
  const [activeSdk, setActiveSdk] = useState('qiskit')
  const [copied, setCopied] = useState(false)

  // Simulation Results
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  // Clean up out of bounds operations on qubit count change
  useEffect(() => {
    const maxIdx = numQubits - 1
    setOperations(prev =>
      prev.map(op => {
        if (!op) return null
        if (op.target !== undefined && op.target > maxIdx) return null
        if (op.control !== undefined && op.control > maxIdx) return null
        if (op.control1 !== undefined && op.control1 > maxIdx) return null
        if (op.control2 !== undefined && op.control2 > maxIdx) return null
        if (op.target1 !== undefined && op.target1 > maxIdx) return null
        if (op.target2 !== undefined && op.target2 > maxIdx) return null
        return op
      })
    )
  }, [numQubits])

  // Run simulation whenever operations change
  useEffect(() => {
    let active = true

    async function runSim() {
      const activeOps = operations.filter(Boolean)
      if (activeOps.length === 0) {
        setResult(null)
        setError(null)
        return
      }

      setLoading(true)
      setError(null)

      try {
        const response = await axios.post('/api/simulate/custom', {
          operations: activeOps,
          shots: 1000
        })

        if (!active) return
        setResult(response.data)
      } catch (err) {
        if (!active) return
        setError(
          err.response?.data?.detail ||
            'Simulation failed. Make sure the backend is active.'
        )
      } finally {
        if (active) setLoading(false)
      }
    }

    runSim()

    return () => {
      active = false
    }
  }, [operations])

  // Drag-and-Drop Handlers
  const handleDragStart = (e, stepIdx) => {
    e.dataTransfer.setData('moveStepIdx', String(stepIdx))
  }

  const handleDrop = (e, targetQubit, destStepIdx) => {
    e.preventDefault()
    setDragOverStep(null)
    const gateType = e.dataTransfer.getData('gateType')
    const moveStepIdxStr = e.dataTransfer.getData('moveStepIdx')

    if (moveStepIdxStr) {
      // Moving an existing gate to a new step/qubit
      const sourceStepIdx = Number(moveStepIdxStr)
      const gateOp = operations[sourceStepIdx]
      if (!gateOp) return

      const updatedOp = { ...gateOp }

      // Shift target/control to new qubit target
      if (['H', 'X', 'Y', 'Z', 'S', 'T', 'MEASURE'].includes(gateOp.gate)) {
        updatedOp.target = targetQubit
      } else if (['CNOT', 'CZ'].includes(gateOp.gate)) {
        const diff = targetQubit - gateOp.target
        updatedOp.target = targetQubit
        updatedOp.control = Math.max(0, Math.min(numQubits - 1, gateOp.control + diff))
        if (updatedOp.control === updatedOp.target) {
          updatedOp.control = targetQubit === 0 ? 1 : 0
        }
      } else if (gateOp.gate === 'CCX') {
        updatedOp.target = targetQubit
        if (numQubits === 3) {
          const others = [0, 1, 2].filter(q => q !== targetQubit)
          updatedOp.control1 = others[0]
          updatedOp.control2 = others[1]
        }
      } else if (gateOp.gate === 'SWAP') {
        const diff = targetQubit - gateOp.target1
        updatedOp.target1 = targetQubit
        updatedOp.target2 = Math.max(0, Math.min(numQubits - 1, gateOp.target2 + diff))
        if (updatedOp.target1 === updatedOp.target2) {
          updatedOp.target2 = targetQubit === 0 ? 1 : 0
        }
      }

      setOperations(prev => {
        const next = [...prev]
        const temp = next[destStepIdx]
        next[destStepIdx] = updatedOp
        next[sourceStepIdx] = temp
        return next
      })
    } else if (gateType) {
      // Placing a new gate from palette
      const newOp = { gate: gateType }
      if (['H', 'X', 'Y', 'Z', 'S', 'T', 'MEASURE'].includes(gateType)) {
        newOp.target = targetQubit
      } else if (['CNOT', 'CZ'].includes(gateType)) {
        newOp.target = targetQubit
        newOp.control = targetQubit === 0 ? 1 : targetQubit - 1
      } else if (gateType === 'CCX') {
        newOp.target = targetQubit
        if (numQubits === 3) {
          const others = [0, 1, 2].filter(q => q !== targetQubit)
          newOp.control1 = others[0]
          newOp.control2 = others[1]
        }
      } else if (gateType === 'SWAP') {
        newOp.target1 = targetQubit
        newOp.target2 = targetQubit === 0 ? 1 : targetQubit - 1
      }

      setOperations(prev => {
        const next = [...prev]
        next[destStepIdx] = newOp
        return next
      })
      setConfigOpIdx(destStepIdx)
    }
  }

  // Appends gate to the first empty column
  const handlePaletteClick = (gateType) => {
    if (gateType === 'CCX' && numQubits < 3) return

    const firstEmptyIdx = operations.findIndex(op => !op)
    if (firstEmptyIdx === -1) {
      setError('Composer is full. Drag/remove gates or clear the circuit.')
      return
    }

    const newOp = { gate: gateType }
    if (['H', 'X', 'Y', 'Z', 'S', 'T', 'MEASURE'].includes(gateType)) {
      newOp.target = 0
    } else if (['CNOT', 'CZ'].includes(gateType)) {
      newOp.target = 1
      newOp.control = 0
    } else if (gateType === 'CCX') {
      newOp.target = 2
      newOp.control1 = 0
      newOp.control2 = 1
    } else if (gateType === 'SWAP') {
      newOp.target1 = 0
      newOp.target2 = 1
    }

    setOperations(prev => {
      const next = [...prev]
      next[firstEmptyIdx] = newOp
      return next
    })
    setConfigOpIdx(firstEmptyIdx)
    setError(null)
  }

  const handleDeleteGate = (idx) => {
    setOperations(prev => {
      const next = [...prev]
      next[idx] = null
      return next
    })
    if (configOpIdx === idx) setConfigOpIdx(null)
  }

  const handleClearCircuit = () => {
    setOperations([null, null, null, null, null, null])
    setConfigOpIdx(null)
    setResult(null)
    setError(null)
  }

  const handleCopyCode = () => {
    navigator.clipboard.writeText(generatedCode)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleExportToCompiler = () => {
    navigate('/compiler', { state: { code: generatedCode, sdk: activeSdk } })
  }

  // Code Gen Helpers
  const activeOps = operations.filter(Boolean)
  const generatedCode =
    activeSdk === 'qiskit'
      ? generateQiskit(activeOps, numQubits)
      : activeSdk === 'cirq'
        ? generateCirq(activeOps, numQubits)
        : generatePennyLane(activeOps, numQubits)

  // Result parsing
  const simulatorResult = result?.result
  const counts = simulatorResult?.counts || {}
  const amplitudes = simulatorResult?.amplitudes || {}
  const preMeasurementAmplitudes =
    simulatorResult?.pre_measurement_state?.amplitudes || {}

  const hasMeasurementData = Object.keys(counts).length > 0
  const hasAmplitudeData = Object.keys(amplitudes).length > 0
  const hasPreMeasurementState = Object.keys(preMeasurementAmplitudes).length > 0

  const activeAmplitudes = hasPreMeasurementState
    ? preMeasurementAmplitudes
    : hasAmplitudeData
      ? amplitudes
      : null

  const probabilities = hasMeasurementData
    ? Object.fromEntries(
        Object.entries(simulatorResult?.probabilities || {}).map(
          ([state, prob]) => [state, prob]
        )
      )
    : Object.fromEntries(
        Object.entries(activeAmplitudes || {}).map(([state, amp]) => {
          const r = amp.real || 0
          const i = amp.imag || 0
          return [state, r * r + i * i]
        })
      )

  return (
    <div className="space-y-10 max-w-[1400px] mx-auto pb-16 px-4">
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-6 border-b border-border pb-8 mt-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-accent flex items-center gap-1.5 mb-2">
            <Sparkles size={13} className="text-accent" /> Developer Playground
          </span>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-text-primary">
            Quantum Circuit Sandbox
          </h1>
          <p className="text-text-secondary mt-1.5 max-w-2xl text-[15px] leading-relaxed">
            Drag and drop quantum logic gates onto the circuit timeline to design up to 3-qubit algorithms. Inspect real-time 3D Bloch sphere projections, state vector matrices, and generate production-ready code.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleClearCircuit}
            className="flex items-center gap-2 text-sm font-semibold px-4.5 py-2.5 rounded-xl border border-border bg-surface-soft text-text-secondary hover:bg-surface-muted transition-all"
          >
            <RotateCcw size={14} /> Clear Circuit
          </button>
          <button
            onClick={handleExportToCompiler}
            className="flex items-center gap-2 text-sm font-semibold px-4.5 py-2.5 rounded-xl bg-accent text-text-inverse hover:brightness-105 transition-all shadow-sm shadow-accent/20"
          >
            <Send size={14} /> Open in IDE Compiler
          </button>
        </div>
      </div>

      {/* Main Grid: Composer & Palette */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        
        {/* Left Side: Gate Palette */}
        <div className="lg:col-span-1 soft-panel p-6 flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-text-primary text-base mb-1">
              Gate Palette
            </h3>
            <p className="text-xs text-text-muted mb-6">
              Drag a gate to a circuit wire slot, or click a badge to append it automatically.
            </p>

            <div className="grid grid-cols-2 gap-3">
              {GATE_PALETTE.map(({ gate, label, color }) => {
                const disabled = gate === 'CCX' && numQubits < 3
                return (
                  <div
                    key={gate}
                    draggable={!disabled}
                    onDragStart={(e) => {
                      e.dataTransfer.setData('gateType', gate)
                    }}
                    onClick={() => handlePaletteClick(gate)}
                    className={`border rounded-xl p-3 flex flex-col items-center justify-center text-center cursor-grab transition-all select-none hover:brightness-110 active:scale-95 ${color} ${
                      disabled ? 'opacity-30 cursor-not-allowed pointer-events-none grayscale' : 'border border-border/80'
                    }`}
                    title={disabled ? 'CCX requires 3 qubits' : `Drag or click to place ${label}`}
                  >
                    <span className="font-mono font-black text-lg">{gate === 'MEASURE' ? 'M' : gate}</span>
                    <span className="text-[9px] font-medium tracking-wide mt-1 opacity-80">{label}</span>
                  </div>
                )
              })}
            </div>
          </div>

          {error && (
            <div className="mt-6 text-xs font-semibold bg-danger-soft border border-danger-border text-danger p-3 rounded-xl flex items-center gap-1.5">
              <Info size={13} className="shrink-0" /> {error}
            </div>
          )}
        </div>

        {/* Right Side: Visual Timeline & Editor */}
        <div className="lg:col-span-3 space-y-6">
          <div className="soft-panel p-6 md:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="font-bold text-text-primary text-base">
                  Interactive Composer Wires
                </h3>
                <p className="text-xs text-text-muted mt-0.5">
                  Design timeline (left-to-right). Drag gates to swap steps, hover to delete, or click to edit controls.
                </p>
              </div>

              <div className="flex items-center gap-2 bg-surface-soft p-1 rounded-xl border border-border">
                {[1, 2, 3].map((num) => (
                  <button
                    key={num}
                    onClick={() => setNumQubits(num)}
                    className={`text-xs font-bold px-3 py-1.5 rounded-lg transition-all ${
                      numQubits === num
                        ? 'bg-accent text-text-inverse shadow-sm'
                        : 'text-text-secondary hover:bg-surface-muted'
                    }`}
                  >
                    {num} Qubit{num > 1 ? 's' : ''}
                  </button>
                ))}
              </div>
            </div>

            {/* Visual Grid Composer */}
            <div className="flex gap-4 bg-[#141210] p-6 md:p-8 rounded-2xl border border-border overflow-x-auto min-h-[300px]">
              {/* Qubit Labels Left Column */}
              <div className="flex flex-col justify-around pr-5 border-r border-border/30 w-20 select-none">
                {Array.from({ length: numQubits }).map((_, qIdx) => (
                  <div key={qIdx} className="h-16 flex flex-col justify-center">
                    <span className="font-mono font-bold text-base text-text-primary">|0⟩</span>
                    <span className="text-[10px] text-text-muted font-bold uppercase tracking-wider">q{qIdx}</span>
                  </div>
                ))}
              </div>

              {/* Step Columns Area */}
              <div className="flex-1 flex justify-between gap-6 relative">
                {/* Horizontal grid lines running through steps */}
                {Array.from({ length: numQubits }).map((_, qIdx) => (
                  <div
                    key={qIdx}
                    className="absolute left-0 right-0 h-0.5 bg-border/20 pointer-events-none"
                    style={{
                      top: `${qIdx * 80 + 32}px`
                    }}
                  />
                ))}

                {/* Steps columns mapper */}
                {Array.from({ length: 6 }).map((_, stepIdx) => {
                  const op = operations[stepIdx]

                  // Multi-qubit connection calculator
                  let minQ = numQubits
                  let maxQ = -1
                  const coveredQubits = []

                  if (op) {
                    if (op.target !== undefined) coveredQubits.push(op.target)
                    if (op.control !== undefined) coveredQubits.push(op.control)
                    if (op.control1 !== undefined) coveredQubits.push(op.control1)
                    if (op.control2 !== undefined) coveredQubits.push(op.control2)
                    if (op.target1 !== undefined) coveredQubits.push(op.target1)
                    if (op.target2 !== undefined) coveredQubits.push(op.target2)

                    if (coveredQubits.length > 1) {
                      minQ = Math.min(...coveredQubits)
                      maxQ = Math.max(...coveredQubits)
                    }
                  }

                  return (
                    <div
                      key={stepIdx}
                      className="flex-1 flex flex-col justify-around items-center relative h-full min-w-[72px] group"
                    >
                      {/* Step index label */}
                      <span className="absolute -top-6 text-[10px] font-bold text-text-muted select-none opacity-50 group-hover:opacity-100 transition-opacity">
                        Step {stepIdx + 1}
                      </span>

                      {/* Vertical line connecting controls and targets */}
                      {maxQ !== -1 && (
                        <div
                          className="absolute w-0.5 bg-accent pointer-events-none"
                          style={{
                            top: `${minQ * 80 + 32}px`,
                            height: `${(maxQ - minQ) * 80}px`,
                            zIndex: 1
                          }}
                        />
                      )}

                      {/* Render Qubit cell row-by-row inside this step column */}
                      {Array.from({ length: numQubits }).map((_, qIdx) => {
                        let isGateNode = false
                        let content = null
                        let isDraggable = false
                        let gateColorClass = 'border-border/60 bg-bg-card'

                        if (op) {
                          if (op.gate === 'CNOT') {
                            if (op.target === qIdx) {
                              isGateNode = true
                              isDraggable = true
                              content = (
                                <div className="w-8 h-8 rounded-full border-2 border-teal-500 bg-bg-card flex items-center justify-center text-teal-400 font-bold z-10">
                                  +
                                </div>
                              )
                            } else if (op.control === qIdx) {
                              isGateNode = true
                              content = (
                                <div className="w-3.5 h-3.5 rounded-full bg-teal-500 z-10" />
                              )
                            }
                          } else if (op.gate === 'CZ') {
                            if (op.target === qIdx || op.control === qIdx) {
                              isGateNode = true
                              isDraggable = op.target === qIdx
                              content = (
                                <div className="w-3.5 h-3.5 rounded-full bg-emerald-500 z-10" />
                              )
                            }
                          } else if (op.gate === 'CCX') {
                            if (op.target === qIdx) {
                              isGateNode = true
                              isDraggable = true
                              content = (
                                <div className="w-8 h-8 rounded-full border-2 border-indigo-500 bg-bg-card flex items-center justify-center text-indigo-400 font-bold z-10">
                                  +
                                </div>
                              )
                            } else if (op.control1 === qIdx || op.control2 === qIdx) {
                              isGateNode = true
                              content = (
                                <div className="w-3.5 h-3.5 rounded-full bg-indigo-500 z-10" />
                              )
                            }
                          } else if (op.gate === 'SWAP') {
                            if (op.target1 === qIdx || op.target2 === qIdx) {
                              isGateNode = true
                              isDraggable = op.target1 === qIdx
                              content = (
                                <span className="text-pink-400 font-bold text-xl select-none z-10">×</span>
                              )
                            }
                          } else if (op.target === qIdx) {
                            // Single qubit gate (H, X, Y, Z, S, T, MEASURE)
                            isGateNode = true
                            isDraggable = true

                            // Find colors matching the gate type
                            const paletteMeta = GATE_PALETTE.find(g => g.gate === op.gate)
                            if (paletteMeta) {
                              gateColorClass = paletteMeta.color
                            }

                            content = (
                              <div
                                className={`w-12 h-12 rounded-xl border flex items-center justify-center text-center font-mono font-bold text-sm shadow-md transition-transform relative z-10 ${gateColorClass}`}
                              >
                                {op.gate === 'MEASURE' ? 'M' : op.gate}
                              </div>
                            )
                          }
                        }

                        return (
                          <div
                            key={qIdx}
                            onDragOver={(e) => {
                              e.preventDefault()
                              setDragOverStep(stepIdx)
                            }}
                            onDragLeave={() => setDragOverStep(null)}
                            onDrop={(e) => handleDrop(e, qIdx, stepIdx)}
                            onClick={() => {
                              if (op) setConfigOpIdx(stepIdx)
                            }}
                            className={`w-16 h-16 rounded-xl flex items-center justify-center relative transition-all ${
                              dragOverStep === stepIdx ? 'bg-accent/5 border border-dashed border-accent/30' : ''
                            } ${isDraggable ? 'cursor-grab active:cursor-grabbing' : ''}`}
                            draggable={isDraggable}
                            onDragStart={(e) => {
                              if (isDraggable) handleDragStart(e, stepIdx)
                            }}
                          >
                            {/* Gate display */}
                            {content}

                            {/* Quick Delete Hover Overlay */}
                            {isDraggable && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleDeleteGate(stepIdx)
                                }}
                                className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-danger text-text-inverse flex items-center justify-center text-[10px] font-bold opacity-0 hover:scale-110 group-hover:opacity-100 transition-opacity shadow-sm z-20"
                                title="Remove Gate"
                              >
                                ×
                              </button>
                            )}

                            {/* Dotted empty slot placeholder indicator on wire */}
                            {!isGateNode && (
                              <div className="w-8 h-8 rounded-full border border-dashed border-border/20 hover:border-accent/40 bg-transparent flex items-center justify-center text-text-muted hover:text-accent font-bold opacity-0 hover:opacity-100 transition-all z-10 select-none">
                                +
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Inline Gate Configurator Card */}
            {configOpIdx !== null && operations[configOpIdx] && (
              <div className="p-5 border border-accent/20 bg-accent/5 rounded-2xl flex flex-wrap items-center justify-between gap-6 transition-all">
                <div className="flex items-center gap-3">
                  <span className="text-[10px] font-bold px-2 py-1 rounded-md bg-accent/15 text-accent uppercase tracking-wider">
                    Step {configOpIdx + 1}
                  </span>
                  <div>
                    <h4 className="font-bold text-text-primary text-sm">
                      Modify {operations[configOpIdx].gate} Gate parameters
                    </h4>
                    <p className="text-[11px] text-text-muted">
                      Set target, control lines or delete this gate step.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4.5">
                  {/* CNOT / CZ */}
                  {['CNOT', 'CZ'].includes(operations[configOpIdx].gate) && (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-text-secondary font-semibold">Control Qubit:</span>
                      <select
                        value={operations[configOpIdx].control}
                        onChange={(e) => {
                          const val = Number(e.target.value)
                          setOperations(prev =>
                            prev.map((o, idx) => idx === configOpIdx ? { ...o, control: val } : o)
                          )
                        }}
                        className="text-xs rounded-lg border border-border bg-bg-card text-text-primary p-2 focus:border-accent outline-none"
                      >
                        {Array.from({ length: numQubits }).map((_, idx) => (
                          <option key={idx} value={idx} disabled={idx === operations[configOpIdx].target}>
                            Qubit {idx}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Toffoli CCX */}
                  {operations[configOpIdx].gate === 'CCX' && (
                    <div className="flex items-center gap-3.5">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-text-secondary font-semibold">Control 1:</span>
                        <select
                          value={operations[configOpIdx].control1}
                          onChange={(e) => {
                            const val = Number(e.target.value)
                            setOperations(prev =>
                              prev.map((o, idx) => idx === configOpIdx ? { ...o, control1: val } : o)
                            )
                          }}
                          className="text-xs rounded-lg border border-border bg-bg-card text-text-primary p-2 focus:border-accent outline-none"
                        >
                          {Array.from({ length: numQubits }).map((_, idx) => (
                            <option key={idx} value={idx} disabled={idx === operations[configOpIdx].target || idx === operations[configOpIdx].control2}>
                              Qubit {idx}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-xs text-text-secondary font-semibold">Control 2:</span>
                        <select
                          value={operations[configOpIdx].control2}
                          onChange={(e) => {
                            const val = Number(e.target.value)
                            setOperations(prev =>
                              prev.map((o, idx) => idx === configOpIdx ? { ...o, control2: val } : o)
                            )
                          }}
                          className="text-xs rounded-lg border border-border bg-bg-card text-text-primary p-2 focus:border-accent outline-none"
                        >
                          {Array.from({ length: numQubits }).map((_, idx) => (
                            <option key={idx} value={idx} disabled={idx === operations[configOpIdx].target || idx === operations[configOpIdx].control1}>
                              Qubit {idx}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}

                  {/* SWAP */}
                  {operations[configOpIdx].gate === 'SWAP' && (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-text-secondary font-semibold">Swap Qubit 2:</span>
                      <select
                        value={operations[configOpIdx].target2}
                        onChange={(e) => {
                          const val = Number(e.target.value)
                          setOperations(prev =>
                            prev.map((o, idx) => idx === configOpIdx ? { ...o, target2: val } : o)
                          )
                        }}
                        className="text-xs rounded-lg border border-border bg-bg-card text-text-primary p-2 focus:border-accent outline-none"
                      >
                        {Array.from({ length: numQubits }).map((_, idx) => (
                          <option key={idx} value={idx} disabled={idx === operations[configOpIdx].target1}>
                            Qubit {idx}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleDeleteGate(configOpIdx)}
                      className="flex items-center gap-1 text-xs font-semibold px-3 py-2 rounded-lg bg-danger/10 text-danger hover:bg-danger/20 transition-all"
                    >
                      <Trash2 size={12} /> Remove
                    </button>
                    <button
                      onClick={() => setConfigOpIdx(null)}
                      className="text-xs font-semibold px-3 py-2 rounded-lg border border-border bg-surface-soft text-text-secondary hover:bg-surface-muted transition-all"
                    >
                      Done
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Simulator Outputs */}
      <div className="space-y-8 mt-12">
        {/* Partial Trace Bloch Spheres */}
        <div className="soft-panel p-6 md:p-8">
          <div className="mb-6">
            <h3 className="font-bold text-text-primary text-base">
              Partial Trace Bloch Spheres
            </h3>
            <p className="text-xs text-text-muted mt-0.5">
              Visualizes the individual state vector projections of each qubit. Entangled qubits collapse towards mixed states inside the sphere.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {Array.from({ length: numQubits }).map((_, qubitIdx) => {
              const targetAmps = hasPreMeasurementState
                ? preMeasurementAmplitudes
                : amplitudes
              const blochVector = getSingleQubitBlochVector(
                targetAmps,
                numQubits,
                qubitIdx
              )

              return (
                <div
                  key={qubitIdx}
                  className="p-6 border border-border/70 rounded-2xl bg-[#141210] flex flex-col items-center shadow-lg"
                >
                  <span className="text-xs font-bold text-text-secondary mb-3 block uppercase tracking-wider">
                    Qubit {qubitIdx}
                  </span>
                  {blochVector ? (
                    <BlochSphere
                      state={{ vector: blochVector }}
                      sourceLabel={`Qubit ${qubitIdx}`}
                      showDetails={false}
                    />
                  ) : (
                    <div className="h-[200px] flex items-center justify-center text-xs text-text-muted">
                      No simulation data
                    </div>
                  )}
                  {blochVector && (
                    <div className="mt-5 text-[11px] font-mono text-text-muted grid grid-cols-3 gap-3 w-full text-center">
                      <span>x: {blochVector.x.toFixed(3)}</span>
                      <span>y: {blochVector.y.toFixed(3)}</span>
                      <span>z: {blochVector.z.toFixed(3)}</span>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        {/* Statevector Amplitudes and Measurement Chart */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Amplitudes list */}
          <div className="soft-panel p-6 md:p-8 flex flex-col justify-between">
            <div>
              <h3 className="font-bold text-text-primary text-base mb-1">
                Full Statevector Amplitudes
              </h3>
              <p className="text-xs text-text-muted mb-6">
                The basis state vector amplitudes (real and imaginary components) of the composite system.
              </p>

              {loading && (
                <div className="flex items-center gap-2 text-sm text-text-muted py-8 justify-center">
                  <Loader2 size={16} className="animate-spin text-accent" /> Simulating...
                </div>
              )}

              {!loading && !activeAmplitudes && (
                <div className="text-sm text-text-muted py-8 text-center border border-dashed border-border rounded-xl">
                  No active amplitudes. Add gates to run the simulation.
                </div>
              )}

              {!loading && activeAmplitudes && (
                <div className="grid grid-cols-2 gap-3 max-h-[220px] overflow-y-auto pr-1">
                  {Object.entries(activeAmplitudes)
                    .sort(([a], [b]) => a.localeCompare(b))
                    .map(([state, amp]) => {
                      const prob = (amp.real * amp.real + amp.imag * amp.imag) * 100
                      return (
                        <div
                          key={state}
                          className="p-3 border border-border rounded-xl bg-bg-card flex flex-col justify-between"
                        >
                          <span className="text-[11px] font-mono text-text-muted">
                            |{state}⟩ amplitude
                          </span>
                          <span className="text-sm font-semibold text-text-primary font-mono mt-1">
                            {amp.real.toFixed(4)} {amp.imag >= 0 ? '+' : '-'}{' '}
                            {Math.abs(amp.imag).toFixed(4)}i
                          </span>
                          <span className="text-[10px] text-accent font-bold mt-2">
                            Prob: {prob.toFixed(1)}%
                          </span>
                        </div>
                      )
                    })}
                </div>
              )}
            </div>

            {error && (
              <div className="mt-4 text-xs font-semibold bg-danger-soft border border-danger-border text-danger p-2.5 rounded-xl">
                {error}
              </div>
            )}
          </div>

          {/* Probability Chart */}
          <div className="soft-panel p-6 md:p-8">
            <h3 className="font-bold text-text-primary text-base mb-1">
              Readout Probabilities
            </h3>
            <p className="text-xs text-text-muted mb-6">
              Theoretical state probabilities (or observed counts if MEASURE gates are applied).
            </p>

            {loading ? (
              <div className="flex items-center gap-2 text-sm text-text-muted py-8 justify-center">
                <Loader2 size={16} className="animate-spin text-accent" /> Calculating...
              </div>
            ) : Object.keys(probabilities).length > 0 ? (
              <ProbabilityChart
                probabilities={probabilities}
                counts={counts}
                shots={1000}
              />
            ) : (
              <div className="text-sm text-text-muted py-8 text-center border border-dashed border-border rounded-xl">
                No probability data. Add gates to simulate.
              </div>
            )}
          </div>
        </div>

        {/* Code Generator Output */}
        <div className="soft-panel p-6 md:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <div>
              <h3 className="font-bold text-text-primary text-base">
                SDK Code Generator
              </h3>
              <p className="text-xs text-text-muted mt-0.5">
                Copy and run this exact circuit locally or in the Qualium AI IDE Compiler.
              </p>
            </div>

            <div className="flex items-center gap-2 bg-surface-soft p-1 rounded-xl border border-border">
              {['qiskit', 'cirq', 'pennylane'].map((sdk) => (
                <button
                  key={sdk}
                  onClick={() => setActiveSdk(sdk)}
                  className={`text-xs font-bold px-3 py-1.5 rounded-lg transition-all ${
                    activeSdk === sdk
                      ? 'bg-accent text-text-inverse shadow-sm'
                      : 'text-text-secondary hover:bg-surface-muted'
                  }`}
                >
                  {sdk === 'qiskit'
                    ? 'Qiskit'
                    : sdk === 'cirq'
                      ? 'Cirq'
                      : 'PennyLane'}
                </button>
              ))}
            </div>
          </div>

          <div className="relative">
            <pre
              className="font-mono text-xs p-5 rounded-2xl border border-border bg-[#0C0A09] text-[#FFF8E7] overflow-x-auto whitespace-pre leading-relaxed select-text max-h-[350px] shadow-inner"
              dangerouslySetInnerHTML={{ __html: highlightPython(generatedCode) }}
            />

            <div className="absolute top-4 right-4 flex items-center gap-2">
              <button
                onClick={handleCopyCode}
                className="flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-xl bg-surface-muted text-text-primary border border-border hover:bg-surface-soft transition-all shadow-sm"
                title="Copy to clipboard"
              >
                {copied ? (
                  <>
                    <Check size={12} className="text-success" /> Copied!
                  </>
                ) : (
                  <>
                    <Copy size={12} /> Copy
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

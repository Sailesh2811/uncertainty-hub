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
  Info
} from 'lucide-react'
import CircuitRenderer from '../components/CircuitRenderer'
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

export default function CircuitSandbox() {
  const navigate = useNavigate()

  // Sandbox State
  const [numQubits, setNumQubits] = useState(3)
  const [operations, setOperations] = useState([
    { gate: 'H', target: 0 },
    { gate: 'CNOT', control: 0, target: 1 },
    { gate: 'CNOT', control: 1, target: 2 }
  ])

  // Gate Form Inputs
  const [selectedGate, setSelectedGate] = useState('H')
  const [target, setTarget] = useState(0)
  const [control, setControl] = useState(0)
  const [control1, setControl1] = useState(0)
  const [control2, setControl2] = useState(1)
  const [target1, setTarget1] = useState(0)
  const [target2, setTarget2] = useState(1)

  // Code Generation Tabs
  const [activeSdk, setActiveSdk] = useState('qiskit')
  const [copied, setCopied] = useState(false)

  // Simulation Results
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  // Recalculate default form values on qubit count change
  useEffect(() => {
    // Keep values in bounds
    const maxIdx = numQubits - 1
    if (target > maxIdx) setTarget(0)
    if (control > maxIdx) setControl(0)
    if (control1 > maxIdx) setControl1(0)
    if (control2 > maxIdx) setControl2(0)
    if (target1 > maxIdx) setTarget1(0)
    if (target2 > maxIdx) setTarget2(0)

    // Filter out operations referencing non-existent qubits
    setOperations((prev) =>
      prev.filter((op) => {
        if (op.target !== undefined && op.target > maxIdx) return false
        if (op.control !== undefined && op.control > maxIdx) return false
        if (op.control1 !== undefined && op.control1 > maxIdx) return false
        if (op.control2 !== undefined && op.control2 > maxIdx) return false
        if (op.target1 !== undefined && op.target1 > maxIdx) return false
        if (op.target2 !== undefined && op.target2 > maxIdx) return false
        return true
      })
    )
  }, [numQubits])

  // Run simulation whenever operations change
  useEffect(() => {
    let active = true

    async function runSim() {
      if (operations.length === 0) {
        setResult(null)
        setError(null)
        return
      }

      setLoading(true)
      setError(null)

      try {
        const response = await axios.post('/api/simulate/custom', {
          operations,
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

  // Form submit handler
  function handleAddGate(e) {
    e.preventDefault()

    const newOp = { gate: selectedGate }

    if (['H', 'X', 'Y', 'Z', 'S', 'T', 'MEASURE'].includes(selectedGate)) {
      newOp.target = Number(target)
    } else if (['CNOT', 'CZ'].includes(selectedGate)) {
      if (Number(control) === Number(target)) {
        setError('Control and Target qubits must be different.')
        return
      }
      newOp.control = Number(control)
      newOp.target = Number(target)
    } else if (selectedGate === 'CCX') {
      if (
        Number(control1) === Number(control2) ||
        Number(control1) === Number(target) ||
        Number(control2) === Number(target)
      ) {
        setError('Controls and Target qubits must all be unique.')
        return
      }
      newOp.control1 = Number(control1)
      newOp.control2 = Number(control2)
      newOp.target = Number(target)
    } else if (selectedGate === 'SWAP') {
      if (Number(target1) === Number(target2)) {
        setError('The two target qubits for SWAP must be different.')
        return
      }
      newOp.target1 = Number(target1)
      newOp.target2 = Number(target2)
    }

    setOperations([...operations, newOp])
    setError(null)
  }

  // Operation list actions
  function handleRemoveGate(index) {
    setOperations(operations.filter((_, idx) => idx !== index))
  }

  function handleMoveUp(index) {
    if (index === 0) return
    const next = [...operations]
    const temp = next[index]
    next[index] = next[index - 1]
    next[index - 1] = temp
    setOperations(next)
  }

  function handleMoveDown(index) {
    if (index === operations.length - 1) return
    const next = [...operations]
    const temp = next[index]
    next[index] = next[index + 1]
    next[index + 1] = temp
    setOperations(next)
  }

  function handleClearCircuit() {
    setOperations([])
    setResult(null)
  }

  // Code Gen Helpers
  const generatedCode =
    activeSdk === 'qiskit'
      ? generateQiskit(operations, numQubits)
      : activeSdk === 'cirq'
        ? generateCirq(operations, numQubits)
        : generatePennyLane(operations, numQubits)

  function handleCopyCode() {
    navigator.clipboard.writeText(generatedCode)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  function handleExportToCompiler() {
    // Navigate with state containing the generated code
    navigate('/compiler', { state: { code: generatedCode, sdk: activeSdk } })
  }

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

  // Construct labels for each qubit's starting state
  const initialLabels = Array.from({ length: numQubits })
    .map(() => '|0>')
    .join(', ')

  return (
    <div className="space-y-8 max-w-[1400px] mx-auto pb-12">
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-accent flex items-center gap-1.5 mb-2">
            <Sparkles size={13} className="text-accent" /> Developer Playground
          </span>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-text-primary">
            Quantum Circuit Sandbox
          </h1>
          <p className="text-text-secondary mt-1 max-w-2xl text-[15px] leading-relaxed">
            Visually design quantum circuits up to 3 qubits. Inspect real-time 3D Bloch sphere projections (via partial trace), statevector amplitudes, and generate production-ready code.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleClearCircuit}
            className="flex items-center gap-2 text-sm font-semibold px-4 py-2.5 rounded-xl border border-border bg-surface-soft text-text-secondary hover:bg-surface-muted transition-all"
          >
            <RotateCcw size={14} /> Clear Circuit
          </button>
          <button
            onClick={handleExportToCompiler}
            className="flex items-center gap-2 text-sm font-semibold px-4 py-2.5 rounded-xl bg-accent text-text-inverse hover:brightness-105 transition-all shadow-sm shadow-accent/20"
          >
            <Send size={14} /> Open in IDE Compiler
          </button>
        </div>
      </div>

      {/* Main Grid: Builder & Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left pane: Circuit timeline & controls */}
        <div className="lg:col-span-2 space-y-6">
          {/* Qubit Selector & Info */}
          <div className="soft-panel p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-text-primary text-base">
                  Qubit Grid Config
                </h3>
                <p className="text-xs text-text-muted mt-0.5">
                  Select the number of qubits for this sandbox instance.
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

            {/* Render Timeline View */}
            <div className="border border-border rounded-xl p-3 bg-diagram-canvas-bg overflow-visible">
              <CircuitRenderer
                operations={operations}
                initialState={initialLabels}
                fitToWidth={false}
              />
            </div>
          </div>

          {/* Add Gates form */}
          <div className="soft-panel p-5">
            <h3 className="font-bold text-text-primary text-base mb-4 flex items-center gap-2">
              <Plus size={16} className="text-accent" /> Place New Gate
            </h3>

            <form onSubmit={handleAddGate} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                {/* Gate selector */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-text-secondary">
                    Gate Type
                  </label>
                  <select
                    value={selectedGate}
                    onChange={(e) => setSelectedGate(e.target.value)}
                    className="w-full text-sm rounded-xl border border-border bg-bg-card text-text-primary p-2.5 focus:border-accent focus:ring-1 focus:ring-accent outline-none"
                  >
                    <option value="H">Hadamard (H)</option>
                    <option value="X">Pauli-X (NOT)</option>
                    <option value="Y">Pauli-Y</option>
                    <option value="Z">Pauli-Z</option>
                    <option value="S">Phase (S)</option>
                    <option value="T">π/8 Gate (T)</option>
                    <option value="CNOT">Controlled-NOT</option>
                    <option value="CZ">Controlled-Z</option>
                    <option value="CCX">Toffoli (CCX)</option>
                    <option value="SWAP">SWAP</option>
                    <option value="MEASURE">Measure (M)</option>
                  </select>
                </div>

                {/* Conditional Form Inputs */}
                {['H', 'X', 'Y', 'Z', 'S', 'T', 'MEASURE'].includes(
                  selectedGate
                ) && (
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-text-secondary">
                      Target Qubit
                    </label>
                    <select
                      value={target}
                      onChange={(e) => setTarget(Number(e.target.value))}
                      className="w-full text-sm rounded-xl border border-border bg-bg-card text-text-primary p-2.5 focus:border-accent outline-none"
                    >
                      {Array.from({ length: numQubits }).map((_, idx) => (
                        <option key={idx} value={idx}>
                          Qubit {idx}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {['CNOT', 'CZ'].includes(selectedGate) && (
                  <>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-text-secondary">
                        Control Qubit
                      </label>
                      <select
                        value={control}
                        onChange={(e) => setControl(Number(e.target.value))}
                        className="w-full text-sm rounded-xl border border-border bg-bg-card text-text-primary p-2.5 focus:border-accent outline-none"
                      >
                        {Array.from({ length: numQubits }).map((_, idx) => (
                          <option key={idx} value={idx}>
                            Qubit {idx}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-text-secondary">
                        Target Qubit
                      </label>
                      <select
                        value={target}
                        onChange={(e) => setTarget(Number(e.target.value))}
                        className="w-full text-sm rounded-xl border border-border bg-bg-card text-text-primary p-2.5 focus:border-accent outline-none"
                      >
                        {Array.from({ length: numQubits }).map((_, idx) => (
                          <option key={idx} value={idx}>
                            Qubit {idx}
                          </option>
                        ))}
                      </select>
                    </div>
                  </>
                )}

                {selectedGate === 'CCX' && (
                  <>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-text-secondary">
                        Control Qubit 1
                      </label>
                      <select
                        value={control1}
                        onChange={(e) => setControl1(Number(e.target.value))}
                        className="w-full text-sm rounded-xl border border-border bg-bg-card text-text-primary p-2.5 focus:border-accent outline-none"
                      >
                        {Array.from({ length: numQubits }).map((_, idx) => (
                          <option key={idx} value={idx}>
                            Qubit {idx}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-text-secondary">
                        Control Qubit 2
                      </label>
                      <select
                        value={control2}
                        onChange={(e) => setControl2(Number(e.target.value))}
                        className="w-full text-sm rounded-xl border border-border bg-bg-card text-text-primary p-2.5 focus:border-accent outline-none"
                      >
                        {Array.from({ length: numQubits }).map((_, idx) => (
                          <option key={idx} value={idx}>
                            Qubit {idx}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-text-secondary">
                        Target Qubit
                      </label>
                      <select
                        value={target}
                        onChange={(e) => setTarget(Number(e.target.value))}
                        className="w-full text-sm rounded-xl border border-border bg-bg-card text-text-primary p-2.5 focus:border-accent outline-none"
                      >
                        {Array.from({ length: numQubits }).map((_, idx) => (
                          <option key={idx} value={idx}>
                            Qubit {idx}
                          </option>
                        ))}
                      </select>
                    </div>
                  </>
                )}

                {selectedGate === 'SWAP' && (
                  <>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-text-secondary">
                        Qubit 1
                      </label>
                      <select
                        value={target1}
                        onChange={(e) => setTarget1(Number(e.target.value))}
                        className="w-full text-sm rounded-xl border border-border bg-bg-card text-text-primary p-2.5 focus:border-accent outline-none"
                      >
                        {Array.from({ length: numQubits }).map((_, idx) => (
                          <option key={idx} value={idx}>
                            Qubit {idx}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-text-secondary">
                        Qubit 2
                      </label>
                      <select
                        value={target2}
                        onChange={(e) => setTarget2(Number(e.target.value))}
                        className="w-full text-sm rounded-xl border border-border bg-bg-card text-text-primary p-2.5 focus:border-accent outline-none"
                      >
                        {Array.from({ length: numQubits }).map((_, idx) => (
                          <option key={idx} value={idx}>
                            Qubit {idx}
                          </option>
                        ))}
                      </select>
                    </div>
                  </>
                )}

                {/* Submit button */}
                <div className="flex items-end sm:col-span-1">
                  <button
                    type="submit"
                    className="w-full flex items-center justify-center gap-1.5 text-sm font-semibold py-2.5 rounded-xl bg-accent text-text-inverse hover:brightness-105 transition-all shadow-sm"
                  >
                    <Plus size={14} /> Add Gate
                  </button>
                </div>
              </div>

              {error && (
                <div className="text-xs font-semibold bg-danger-soft border border-danger-border text-danger p-2.5 rounded-xl flex items-center gap-1.5">
                  <Info size={13} /> {error}
                </div>
              )}
            </form>
          </div>
        </div>

        {/* Right pane: Operation list editor */}
        <div className="soft-panel p-5 flex flex-col h-[400px] lg:h-auto overflow-hidden">
          <h3 className="font-bold text-text-primary text-base mb-3">
            Gate Sequence Timeline
          </h3>
          <p className="text-xs text-text-muted mb-4">
            Reorder or remove gates dynamically. The simulation updates immediately.
          </p>

          <div className="flex-1 overflow-y-auto space-y-2 pr-1 scrollbar-thin">
            {operations.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center p-6 border border-dashed border-border rounded-xl">
                <p className="text-sm text-text-muted">No gates applied yet.</p>
                <p className="text-xs text-text-muted mt-1">
                  Add a gate above to get started.
                </p>
              </div>
            ) : (
              operations.map((op, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-3 rounded-xl border border-border bg-bg-card hover:bg-surface-soft transition-all"
                >
                  <div>
                    <span className="text-[11px] font-bold text-accent uppercase tracking-wider block">
                      Step {idx + 1}
                    </span>
                    <span className="text-sm font-semibold text-text-primary">
                      {op.gate === 'CNOT'
                        ? `CNOT (c:${op.control} → t:${op.target})`
                        : op.gate === 'CZ'
                          ? `CZ (c:${op.control} ↔ t:${op.target})`
                          : op.gate === 'CCX'
                            ? `Toffoli (c1:${op.control1}, c2:${op.control2} → t:${op.target})`
                            : op.gate === 'SWAP'
                              ? `SWAP (q${op.target1} ↔ q${op.target2})`
                              : `${op.gate} Gate on Qubit ${op.target}`}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleMoveUp(idx)}
                      disabled={idx === 0}
                      className="p-1.5 text-text-secondary hover:text-accent disabled:opacity-30 disabled:hover:text-text-secondary"
                      title="Move up"
                    >
                      <ArrowUp size={14} />
                    </button>
                    <button
                      onClick={() => handleMoveDown(idx)}
                      disabled={idx === operations.length - 1}
                      className="p-1.5 text-text-secondary hover:text-accent disabled:opacity-30 disabled:hover:text-text-secondary"
                      title="Move down"
                    >
                      <ArrowDown size={14} />
                    </button>
                    <button
                      onClick={() => handleRemoveGate(idx)}
                      className="p-1.5 text-text-secondary hover:text-danger ml-1"
                      title="Remove gate"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Simulator Outputs */}
      <div className="space-y-6">
        {/* Partial Trace Bloch Spheres */}
        <div className="soft-panel p-5">
          <div className="mb-4">
            <h3 className="font-bold text-text-primary text-base">
              Partial Trace Bloch Spheres
            </h3>
            <p className="text-xs text-text-muted mt-0.5">
              Visualizes the individual state vector of each qubit. In entangled systems, the Bloch vector will lie inside the sphere (mixed state).
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {Array.from({ length: numQubits }).map((_, qubitIdx) => {
              // Calculate single qubit bloch state via partial trace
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
                  className="p-4 border border-border rounded-2xl bg-bg-card flex flex-col items-center"
                >
                  <span className="text-xs font-bold text-text-secondary mb-2 block uppercase tracking-wider">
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
                    <div className="mt-4 text-[11px] font-mono text-text-muted grid grid-cols-3 gap-2 w-full text-center">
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
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Amplitudes list */}
          <div className="soft-panel p-5 flex flex-col justify-between">
            <div>
              <h3 className="font-bold text-text-primary text-base mb-3">
                Full Statevector Amplitudes
              </h3>
              <p className="text-xs text-text-muted mb-4">
                The basis state vector amplitudes (representing real and imaginary components) of the composite quantum system.
              </p>

              {loading && (
                <div className="flex items-center gap-2 text-sm text-text-muted py-6 justify-center">
                  <Loader2 size={16} className="animate-spin" /> Simulating...
                </div>
              )}

              {!loading && !activeAmplitudes && (
                <div className="text-sm text-text-muted py-6 text-center">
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
          <div className="soft-panel p-5">
            <h3 className="font-bold text-text-primary text-base mb-3">
              Readout Probabilities
            </h3>
            <p className="text-xs text-text-muted mb-4">
              Theoretical state probabilities (or observed counts if MEASURE gates are applied).
            </p>

            {loading ? (
              <div className="flex items-center gap-2 text-sm text-text-muted py-6 justify-center">
                <Loader2 size={16} className="animate-spin" /> Calculating...
              </div>
            ) : Object.keys(probabilities).length > 0 ? (
              <ProbabilityChart
                probabilities={probabilities}
                counts={counts}
                shots={1000}
              />
            ) : (
              <div className="text-sm text-text-muted py-6 text-center">
                No probability data. Add gates to simulate.
              </div>
            )}
          </div>
        </div>

        {/* Code Generator Output */}
        <div className="soft-panel p-5">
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
            <pre className="font-mono text-xs p-4 rounded-xl border border-border bg-[#1C1917] text-[#FFF8E7] overflow-x-auto whitespace-pre leading-relaxed select-text max-h-[300px]">
              {generatedCode}
            </pre>

            <div className="absolute top-3 right-3 flex items-center gap-2">
              <button
                onClick={handleCopyCode}
                className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-surface-muted text-text-primary border border-border hover:bg-surface-soft transition-all"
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

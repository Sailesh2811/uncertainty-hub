import { useState, useRef, useEffect, useCallback } from 'react'
import Editor from '@monaco-editor/react'
import { Play, RotateCcw, ChevronDown, Loader2, Copy, Check, Lock } from 'lucide-react'
import axios from 'axios'
import { getUser, signIn } from '../lib/auth.js'
import { canAccessCompiler } from '../lib/access.js'
import AuthModal from '../components/AuthModal'

const TEMPLATES = [
  {
    label: 'Hello Quantum World',
    code: `from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator
from qiskit.visualization import plot_histogram
import matplotlib.pyplot as plt

# Create a Bell state circuit
qc = QuantumCircuit(2, 2)
qc.h(0)          # Hadamard on qubit 0
qc.cx(0, 1)      # CNOT: entangle qubits
qc.measure([0, 1], [0, 1])

# Draw the circuit
qc.draw(output='mpl')
plt.title("Bell State Circuit")

# Simulate
simulator = AerSimulator()
result = simulator.run(qc, shots=1024).result()
counts = result.get_counts()

print("Bell State Results:")
for state, count in sorted(counts.items()):
    print(f"  |{state}> : {count} shots ({count/1024*100:.1f}%)")

# Plot measurement histogram
plot_histogram(counts, title="Bell State Measurements")
`,
  },
  {
    label: 'Superposition',
    code: `from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator
from qiskit.visualization import plot_histogram
import matplotlib.pyplot as plt

# Put a single qubit in superposition
qc = QuantumCircuit(1, 1)
qc.h(0)           # Hadamard gate
qc.measure(0, 0)

# Draw circuit
qc.draw(output='mpl')
plt.title("Superposition Circuit")

# Run 1000 shots
sim = AerSimulator()
result = sim.run(qc, shots=1000).result()
counts = result.get_counts()

print("Superposition measurement:")
for state, count in sorted(counts.items()):
    print(f"  |{state}> : {count} shots")
print("\\nExpected: roughly 50/50 split between |0> and |1>")

# Plot results
plot_histogram(counts, title="Superposition Measurement")
`,
  },
  {
    label: 'GHZ State (3 qubits)',
    code: `from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator
from qiskit.visualization import plot_histogram
import matplotlib.pyplot as plt

# GHZ state: maximally entangled 3-qubit state
qc = QuantumCircuit(3, 3)
qc.h(0)
qc.cx(0, 1)
qc.cx(1, 2)
qc.measure([0, 1, 2], [0, 1, 2])

# Draw circuit
qc.draw(output='mpl')
plt.title("GHZ State Circuit")

# Simulate
sim = AerSimulator()
result = sim.run(qc, shots=1024).result()
counts = result.get_counts()

print("GHZ State Results:")
print("Expected: only |000> and |111>\\n")
for state, count in sorted(counts.items()):
    bar = "#" * int(count / 1024 * 40)
    print(f"  |{state}> : {count:4d}  {bar}")

# Plot histogram
plot_histogram(counts, title="GHZ State Measurements")
`,
  },
  {
    label: "Grover's Search (2 qubits)",
    code: `from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator
from qiskit.visualization import plot_histogram
import matplotlib.pyplot as plt

# Grover's algorithm to find |11>
qc = QuantumCircuit(2, 2)

# Initialize superposition
qc.h([0, 1])

# Oracle: mark |11>
qc.cz(0, 1)

# Diffusion operator
qc.h([0, 1])
qc.z([0, 1])
qc.cz(0, 1)
qc.h([0, 1])

qc.measure([0, 1], [0, 1])

# Draw circuit
qc.draw(output='mpl')
plt.title("Grover's Search Circuit")

# Simulate
sim = AerSimulator()
result = sim.run(qc, shots=1024).result()
counts = result.get_counts()

print("Grover's Search Results:")
print("Target state: |11>\\n")
for state, count in sorted(counts.items()):
    bar = "#" * int(count / 1024 * 40)
    print(f"  |{state}> : {count:4d}  {bar}")

# Plot results
plot_histogram(counts, title="Grover's Search - |11> Amplified")
`,
  },
  {
    label: 'Quantum Teleportation',
    code: `from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator
from qiskit.visualization import plot_histogram
import matplotlib.pyplot as plt

# Quantum teleportation protocol
qc = QuantumCircuit(3, 3)

# Prepare state to teleport (|1> on qubit 0)
qc.x(0)

# Create Bell pair between qubit 1 and 2
qc.h(1)
qc.cx(1, 2)

# Bell measurement on qubits 0 and 1
qc.cx(0, 1)
qc.h(0)
qc.barrier()
qc.measure([0, 1], [0, 1])

# Conditional corrections on qubit 2
qc.cx(1, 2)
qc.cz(0, 2)
qc.measure(2, 2)

# Draw circuit
qc.draw(output='mpl')
plt.title("Quantum Teleportation Protocol")

# Simulate
sim = AerSimulator()
result = sim.run(qc, shots=1024).result()
counts = result.get_counts()

print("Quantum Teleportation Results:")
print("Teleported state: |1>\\n")
for state, count in sorted(counts.items()):
    print(f"  |{state}> : {count} shots")
print("\\nQubit 2 (rightmost bit) should always be 1")

# Plot results
plot_histogram(counts, title="Teleportation Results")
`,
  },
  {
    label: 'Bloch Sphere Visualization',
    code: `from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector
from qiskit.visualization import plot_bloch_multivector
import matplotlib.pyplot as plt

# Create different quantum states and visualize on Bloch sphere
qc = QuantumCircuit(2)
qc.h(0)            # |+> on qubit 0
qc.rx(1.2, 1)      # Rotated state on qubit 1

# Get statevector
state = Statevector.from_instruction(qc)
print("Statevector:", state)

# Plot Bloch spheres for both qubits
plot_bloch_multivector(state, title="Qubit States on Bloch Sphere")
`,
  },
  {
    label: 'Gate Comparison',
    code: `from qiskit import QuantumCircuit
import matplotlib.pyplot as plt

# Show different quantum gates side by side
fig, axes = plt.subplots(2, 3, figsize=(14, 8))

gates = [
    ("Hadamard (H)", lambda qc: qc.h(0)),
    ("Pauli-X (NOT)", lambda qc: qc.x(0)),
    ("Pauli-Z", lambda qc: qc.z(0)),
    ("CNOT", lambda qc: [qc.h(0), qc.cx(0, 1)]),
    ("Toffoli (CCX)", lambda qc: [qc.h(0), qc.h(1), qc.ccx(0, 1, 2)]),
    ("SWAP", lambda qc: [qc.x(0), qc.swap(0, 1)]),
]

for ax, (name, apply_gate) in zip(axes.flat, gates):
    n = 3 if "Toffoli" in name else 2 if name in ["CNOT", "SWAP"] else 1
    qc = QuantumCircuit(n)
    apply_gate(qc)
    qc.draw(output='mpl', ax=ax)
    ax.set_title(name, fontsize=12, fontweight='bold')

plt.suptitle("Common Quantum Gates", fontsize=16, fontweight='bold')
plt.tight_layout()
`,
  },
  {
    label: 'Noise Simulation',
    code: `from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator
from qiskit_aer.noise import NoiseModel, depolarizing_error
from qiskit.visualization import plot_histogram
import matplotlib.pyplot as plt

# Build a Bell state circuit
qc = QuantumCircuit(2, 2)
qc.h(0)
qc.cx(0, 1)
qc.measure([0, 1], [0, 1])

# Ideal simulation
ideal_sim = AerSimulator()
ideal_result = ideal_sim.run(qc, shots=2048).result()
ideal_counts = ideal_result.get_counts()

# Noisy simulation (5% depolarizing error on all gates)
noise_model = NoiseModel()
error = depolarizing_error(0.05, 1)
error_2q = depolarizing_error(0.05, 2)
noise_model.add_all_qubit_quantum_error(error, ['h', 'x', 'z'])
noise_model.add_all_qubit_quantum_error(error_2q, ['cx'])

noisy_sim = AerSimulator(noise_model=noise_model)
noisy_result = noisy_sim.run(qc, shots=2048).result()
noisy_counts = noisy_result.get_counts()

print("Ideal:", ideal_counts)
print("Noisy:", noisy_counts)

# Compare side by side
fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(12, 5))
plot_histogram(ideal_counts, ax=ax1, title="Ideal Bell State")
plot_histogram(noisy_counts, ax=ax2, title="With 5% Depolarizing Noise")
plt.tight_layout()
`,
  },
  {
    label: 'Plain Python + NumPy',
    code: `import numpy as np
import matplotlib.pyplot as plt

# Manually simulate quantum gates using linear algebra
psi = np.array([1, 0], dtype=complex)  # |0>

# Define gates
H = np.array([[1, 1], [1, -1]]) / np.sqrt(2)
X = np.array([[0, 1], [1, 0]])
Z = np.array([[1, 0], [0, -1]])

# Apply gates and track probabilities
states = {"Initial |0>": psi.copy()}
psi = H @ psi
states["After H"] = psi.copy()
psi = X @ psi
states["After H+X"] = psi.copy()
psi = Z @ psi
states["After H+X+Z"] = psi.copy()

# Print states
for name, s in states.items():
    p0, p1 = abs(s[0])**2, abs(s[1])**2
    print(f"{name}: |0>={p0:.3f}, |1>={p1:.3f}")

# Plot probability evolution
fig, ax = plt.subplots(figsize=(10, 5))
labels = list(states.keys())
p0_vals = [abs(s[0])**2 for s in states.values()]
p1_vals = [abs(s[1])**2 for s in states.values()]

x = range(len(labels))
ax.bar([i - 0.15 for i in x], p0_vals, 0.3, label='P(|0>)', color='#14B8A6')
ax.bar([i + 0.15 for i in x], p1_vals, 0.3, label='P(|1>)', color='#FB923C')
ax.set_xticks(x)
ax.set_xticklabels(labels, rotation=15, ha='right')
ax.set_ylabel('Probability')
ax.set_title('Qubit State Evolution Through Gates')
ax.legend()
ax.set_ylim(0, 1.1)
plt.tight_layout()
`,
  },
]

function CompilerGate() {
  const [showAuth, setShowAuth] = useState(false)

  return (
    <div className="lesson-locked-gate">
      <div className="lesson-locked-card">
        <div className="lesson-locked-icon">
          <Lock size={32} />
        </div>
        <h2 className="lesson-locked-title">Sign in to use the Compiler</h2>
        <p className="lesson-locked-description">
          The quantum code compiler requires a free account. Sign in to write and run Qiskit code.
        </p>
        <button className="btn-cta" onClick={() => setShowAuth(true)}>
          Sign in to continue
        </button>
      </div>

      {showAuth && (
        <AuthModal
          onClose={() => setShowAuth(false)}
          onSignIn={(creds) => {
            signIn(creds)
            setShowAuth(false)
            window.location.reload()
          }}
        />
      )}
    </div>
  )
}

export default function Compiler() {
  const user = getUser()
  if (!canAccessCompiler(user)) return <CompilerGate />

  const [code, setCode] = useState(TEMPLATES[0].code)
  const [output, setOutput] = useState('')
  const [error, setError] = useState('')
  const [images, setImages] = useState([])
  const [running, setRunning] = useState(false)
  const [copied, setCopied] = useState(false)
  const [templateOpen, setTemplateOpen] = useState(false)
  const editorRef = useRef(null)
  const templateRef = useRef(null)
  const runIdRef = useRef(0)

  // Close dropdown on click-outside
  useEffect(() => {
    if (!templateOpen) return
    function handleClick(e) {
      if (templateRef.current && !templateRef.current.contains(e.target)) {
        setTemplateOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [templateOpen])

  // Close dropdown on Escape
  useEffect(() => {
    if (!templateOpen) return
    function handleKey(e) {
      if (e.key === 'Escape') setTemplateOpen(false)
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [templateOpen])

  const runCode = useCallback(async () => {
    if (running) return
    const thisRunId = ++runIdRef.current
    setRunning(true)
    setOutput('')
    setError('')
    setImages([])

    try {
      const res = await axios.post('/api/execute', { code })
      // Only update state if this is still the latest run
      if (runIdRef.current !== thisRunId) return
      if (res.data.success) {
        setOutput(res.data.stdout || '(no output)')
        setError(res.data.stderr || '')
      } else {
        setOutput(res.data.stdout || '')
        setError(res.data.stderr || 'Execution failed')
      }
      setImages(res.data.images || [])
    } catch (err) {
      if (runIdRef.current !== thisRunId) return
      if (err.code === 'ERR_NETWORK') {
        setError('Cannot connect to the server. Is the backend running?')
      } else if (err.response?.status === 400) {
        setError(err.response.data.detail)
      } else {
        setError(err.response?.data?.detail || `Server error (${err.response?.status || 'unknown'})`)
      }
    } finally {
      if (runIdRef.current === thisRunId) setRunning(false)
    }
  }, [code, running])

  function resetCode() {
    setCode(TEMPLATES[0].code)
    setOutput('')
    setError('')
    setImages([])
  }

  function loadTemplate(template) {
    setCode(template.code)
    setOutput('')
    setError('')
    setImages([])
    setTemplateOpen(false)
  }

  function copyOutput() {
    navigator.clipboard.writeText(output + error)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  function handleEditorMount(editor, monaco) {
    editorRef.current = editor
    editor.addCommand(
      monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter,
      () => runCode()
    )
  }

  return (
    <div className="compiler-page">
      {/* Toolbar */}
      <div className="compiler-toolbar">
        <div className="compiler-toolbar-left">
          <button
            className="compiler-run-btn"
            onClick={runCode}
            disabled={running}
            aria-busy={running}
            aria-label={running ? 'Code is running' : 'Run code'}
          >
            {running
              ? <><Loader2 size={16} className="animate-spin" /> Running...</>
              : <><Play size={16} /> Run</>
            }
          </button>

          <button className="compiler-reset-btn" onClick={resetCode} aria-label="Reset to default code">
            <RotateCcw size={14} /> <span className="compiler-btn-text">Reset</span>
          </button>

          {/* Template dropdown */}
          <div className="compiler-template-wrap" ref={templateRef}>
            <button
              className="compiler-template-btn"
              onClick={() => setTemplateOpen(!templateOpen)}
              aria-haspopup="menu"
              aria-expanded={templateOpen}
              aria-label="Code templates"
            >
              <span className="compiler-btn-text">Templates</span> <ChevronDown size={14} />
            </button>
            {templateOpen && (
              <div className="compiler-template-dropdown" role="menu">
                {TEMPLATES.map((t, i) => (
                  <button key={i} className="compiler-template-item" role="menuitem" onClick={() => loadTemplate(t)}>
                    {t.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="compiler-toolbar-right">
          <span className="compiler-hint">Ctrl + Enter to run</span>
        </div>
      </div>

      {/* Split view */}
      <div className="compiler-split">
        {/* Editor (left) */}
        <div className="compiler-editor-pane">
          <div className="compiler-pane-header">
            <span className="compiler-pane-label">Python / Qiskit</span>
          </div>
          <Editor
            height="100%"
            defaultLanguage="python"
            value={code}
            onChange={(val) => setCode(val || '')}
            onMount={handleEditorMount}
            theme="vs-dark"
            options={{
              fontSize: 14,
              fontFamily: "'JetBrains Mono', Consolas, monospace",
              minimap: { enabled: false },
              scrollBeyondLastLine: false,
              padding: { top: 16, bottom: 16 },
              lineNumbersMinChars: 3,
              renderLineHighlight: 'line',
              tabSize: 4,
              wordWrap: 'on',
              automaticLayout: true,
            }}
          />
        </div>

        {/* Output (right) */}
        <div className="compiler-output-pane">
          <div className="compiler-pane-header">
            <span className="compiler-pane-label">Output</span>
            {(output || error || images.length > 0) && (
              <button className="compiler-copy-btn" onClick={copyOutput} aria-label="Copy output to clipboard">
                {copied ? <><Check size={12} /> Copied</> : <><Copy size={12} /> Copy</>}
              </button>
            )}
          </div>
          <div className="compiler-output-body">
            {!output && !error && !running && images.length === 0 && (
              <p className="compiler-placeholder">Click "Run" to execute your code and see the output here.</p>
            )}
            {running && (
              <div className="compiler-running">
                <Loader2 size={18} className="animate-spin" />
                <span>Executing...</span>
              </div>
            )}
            {output && <pre className="compiler-stdout">{output}</pre>}
            {images.length > 0 && (
              <div className="compiler-images">
                {images.map((b64, i) => (
                  <img key={i} src={`data:image/png;base64,${b64}`} alt={`Plot ${i + 1}`} className="compiler-plot" />
                ))}
              </div>
            )}
            {error && <pre className="compiler-stderr">{error}</pre>}
          </div>
        </div>
      </div>
    </div>
  )
}

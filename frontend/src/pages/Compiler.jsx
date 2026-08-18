import { useState, useRef, useEffect, useCallback } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import Editor from '@monaco-editor/react'
import { Play, RotateCcw, ChevronDown, Loader2, Copy, Check, Lock, Save, Trash2 } from 'lucide-react'
import axios from 'axios'
import { authHeaders } from '../lib/auth.js'
import { useSessionUser } from '../lib/useSessionUser.js'
import { canAccessCompiler } from '../lib/access.js'
import { writeCompilerDraft } from '../lib/notebook/notebookStore.js'
import { useMonacoTheme } from '../lib/editorTheme.js'
import { deleteSnippet, listSnippets, saveSnippet } from '../lib/savedCode.js'

const TEMPLATES = [
  {
    sdk: 'qiskit',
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
    sdk: 'cirq',
    label: 'Bell State',
    code: `import cirq

# Create a Bell state circuit in Cirq
q0, q1 = cirq.LineQubit.range(2)
circuit = cirq.Circuit(
    cirq.H(q0),
    cirq.CNOT(q0, q1),
    cirq.measure(q0, q1, key='m'),
)

print("Cirq Bell State Circuit:")
print(circuit)

# Simulate measurements
simulator = cirq.Simulator()
result = simulator.run(circuit, repetitions=1024)
histogram = result.histogram(key='m')

states = ["00", "01", "10", "11"]
counts = {state: histogram.get(int(state, 2), 0) for state in states}

print("\\nBell State Results:")
for state, count in counts.items():
    bar = "#" * int(count / 1024 * 36)
    print(f"  |{state}> : {count:4d} shots  {bar}")
`,
  },
  {
    sdk: 'cirq',
    label: 'Superposition',
    code: `import cirq

# Put a single qubit into superposition in Cirq
q = cirq.LineQubit(0)
circuit = cirq.Circuit(
    cirq.H(q),
    cirq.measure(q, key='m'),
)

print("Cirq Superposition Circuit:")
print(circuit)

simulator = cirq.Simulator()
result = simulator.run(circuit, repetitions=1000)
histogram = result.histogram(key='m')

print("\\nSuperposition measurement:")
for state in [0, 1]:
    count = histogram.get(state, 0)
    bar = "#" * int(count / 1000 * 36)
    print(f"  |{state}> : {count:4d} shots  {bar}")
print("\\nExpected: roughly 50/50 split between |0> and |1>")
`,
  },
  {
    sdk: 'cirq',
    label: 'GHZ State (3 qubits)',
    code: `import cirq

# GHZ state: maximally entangled 3-qubit state in Cirq
q0, q1, q2 = cirq.LineQubit.range(3)
circuit = cirq.Circuit(
    cirq.H(q0),
    cirq.CNOT(q0, q1),
    cirq.CNOT(q1, q2),
    cirq.measure(q0, q1, q2, key='m'),
)

print("Cirq GHZ Circuit:")
print(circuit)

simulator = cirq.Simulator()
result = simulator.run(circuit, repetitions=1024)
histogram = result.histogram(key='m')

states = ["000", "001", "010", "011", "100", "101", "110", "111"]
counts = {state: histogram.get(int(state, 2), 0) for state in states}

print("\\nGHZ State Results:")
print("Expected: mostly |000> and |111>\\n")
for state, count in counts.items():
    if count:
        bar = "#" * int(count / 1024 * 36)
        print(f"  |{state}> : {count:4d} shots  {bar}")
`,
  },
  {
    sdk: 'pennylane',
    label: 'Bell State',
    code: `import pennylane as qml

# Create a Bell state QNode in PennyLane
dev = qml.device("default.qubit", wires=2)

@qml.qnode(dev)
def bell_state():
    qml.Hadamard(wires=0)
    qml.CNOT(wires=[0, 1])
    return qml.probs(wires=[0, 1])

probs = bell_state()
states = ["00", "01", "10", "11"]
counts = {state: int(round(prob * 1024)) for state, prob in zip(states, probs)}

print("PennyLane Bell State Circuit:")
print(qml.draw(bell_state)())

print("\\nBell State Results:")
for state, count in counts.items():
    bar = "#" * int(count / 1024 * 36)
    print(f"  |{state}> : {count:4d} shots  {bar}")
`,
  },
  {
    sdk: 'pennylane',
    label: 'Superposition',
    code: `import pennylane as qml

# Put a single qubit into superposition in PennyLane
dev = qml.device("default.qubit", wires=1)

@qml.qnode(dev)
def superposition():
    qml.Hadamard(wires=0)
    return qml.probs(wires=0)

probs = superposition()
counts = [int(round(prob * 1000)) for prob in probs]

print("PennyLane Superposition Circuit:")
print(qml.draw(superposition)())

print("\\nSuperposition measurement:")
for state, count in enumerate(counts):
    bar = "#" * int(count / 1000 * 36)
    print(f"  |{state}> : {count:4d} shots  {bar}")
print("\\nExpected: roughly 50/50 split between |0> and |1>")
`,
  },
  {
    sdk: 'pennylane',
    label: 'GHZ State (3 qubits)',
    code: `import pennylane as qml

# GHZ state: maximally entangled 3-qubit state in PennyLane
dev = qml.device("default.qubit", wires=3)

@qml.qnode(dev)
def ghz_state():
    qml.Hadamard(wires=0)
    qml.CNOT(wires=[0, 1])
    qml.CNOT(wires=[1, 2])
    return qml.probs(wires=[0, 1, 2])

probs = ghz_state()
states = ["000", "001", "010", "011", "100", "101", "110", "111"]
counts = {state: int(round(prob * 1024)) for state, prob in zip(states, probs)}

print("PennyLane GHZ Circuit:")
print(qml.draw(ghz_state)())

print("\\nGHZ State Results:")
print("Expected: mostly |000> and |111>\\n")
for state, count in counts.items():
    if count:
        bar = "#" * int(count / 1024 * 36)
        print(f"  |{state}> : {count:4d} shots  {bar}")
`,
  },
  {
    sdk: 'qiskit',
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
    sdk: 'qiskit',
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
    sdk: 'qiskit',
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
    sdk: 'qiskit',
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
    sdk: 'qiskit',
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
    sdk: 'qiskit',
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
    sdk: 'qiskit',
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
]

const SDK_OPTIONS = [
  { id: 'qiskit', label: 'Qiskit' },
  { id: 'cirq', label: 'Cirq' },
  { id: 'pennylane', label: 'PennyLane' },
]

function getTemplatesForSdk(sdk) {
  return TEMPLATES.filter((template) => template.sdk === sdk)
}

function getDefaultTemplate(sdk) {
  return getTemplatesForSdk(sdk)[0] || TEMPLATES[0]
}

// Pull the final "ErrorType: message" line out of a Python traceback so it can
// be surfaced as a banner above the raw trace.
function summarizeError(stderr) {
  if (!stderr) return null
  const lines = stderr.trimEnd().split('\n')
  for (let i = lines.length - 1; i >= 0; i--) {
    const line = lines[i].trim()
    if (line && /^[A-Za-z_][\w.]*(Error|Exception|Warning|Interrupt|Exit)\b/.test(line)) {
      return line
    }
  }
  return null
}

function CompilerGate() {
  const navigate = useNavigate()

  return (
    <div className="lesson-locked-gate">
      <div className="lesson-locked-card">
        <div className="lesson-locked-icon">
          <Lock size={32} />
        </div>
        <h2 className="lesson-locked-title">Sign in to use the Compiler</h2>
        <p className="lesson-locked-description">
          The quantum code compiler requires a free account. Sign in to write and run Qiskit, Cirq, and PennyLane code.
        </p>
        <button className="btn-cta" onClick={() => navigate(`/login?next=${encodeURIComponent('/compiler')}`)}>
          Sign in to continue
        </button>
      </div>
    </div>
  )
}

/**
 * Close a dropdown on click-outside or Escape.
 *
 * `setOpen` rather than a close callback on purpose: a state setter has a
 * stable identity, so the effect subscribes once instead of tearing down and
 * re-attaching both listeners on every render.
 */
function useDismiss(open, ref, setOpen) {
  useEffect(() => {
    if (!open) return
    function handleClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    function handleKey(e) {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleClick)
      document.removeEventListener('keydown', handleKey)
    }
  }, [open, ref, setOpen])
}

export default function Compiler() {
  const location = useLocation()
  // Verified against Supabase rather than read straight from the localStorage
  // mirror, so a dead session shows the sign-in gate instead of an editor
  // whose every run 401s.
  const user = useSessionUser()
  const hasCompilerAccess = canAccessCompiler(user)

  const [selectedSdk, setSelectedSdk] = useState(() => location.state?.sdk || 'qiskit')
  const [code, setCode] = useState(() => location.state?.code || TEMPLATES[0].code)

  useEffect(() => {
    if (location.state?.code) {
      setCode(location.state.code)
    }
    if (location.state?.sdk) {
      setSelectedSdk(location.state.sdk)
    }
  }, [location.state])

  // Mirror the current editor state to localStorage so the Research Notebook's
  // code blocks can "Import from Compiler" without a backend round-trip.
  useEffect(() => {
    const t = setTimeout(() => writeCompilerDraft({ code, sdk: selectedSdk }), 400)
    return () => clearTimeout(t)
  }, [code, selectedSdk])

  const [output, setOutput] = useState('')
  const [error, setError] = useState('')
  const [images, setImages] = useState([])
  const [running, setRunning] = useState(false)
  const [copied, setCopied] = useState(false)
  const [templateOpen, setTemplateOpen] = useState(false)
  const [snippetsOpen, setSnippetsOpen] = useState(false)
  const [snippets, setSnippets] = useState([])
  const [snippetsBusy, setSnippetsBusy] = useState(false)
  const [snippetError, setSnippetError] = useState('')
  const [snippetTitle, setSnippetTitle] = useState('')
  // Id awaiting a second click before it is actually deleted. An inline
  // two-step beats confirm(): a native modal blocks the whole page and looks
  // nothing like the rest of the app.
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [durationMs, setDurationMs] = useState(null)
  const [zoomedImage, setZoomedImage] = useState(null)
  const editorRef = useRef(null)
  // Registers the palette-derived editor theme and re-registers it on switch.
  const { beforeMount: monacoBeforeMount, theme: monacoTheme } = useMonacoTheme()
  const templateRef = useRef(null)
  const snippetsRef = useRef(null)
  const runIdRef = useRef(0)
  // Monaco's addCommand captures its callback once at mount, so it would freeze
  // onto the initial `runCode` closure (stale `code`). Route the keybinding
  // through a ref that always points at the latest runCode instead.
  const runCodeRef = useRef(null)
  const sdkTemplates = getTemplatesForSdk(selectedSdk)
  const selectedSdkLabel = SDK_OPTIONS.find((sdk) => sdk.id === selectedSdk)?.label || 'Qiskit'

  useDismiss(templateOpen, templateRef, setTemplateOpen)
  useDismiss(snippetsOpen, snippetsRef, setSnippetsOpen)

  // Snippets are fetched when the menu opens rather than on mount: most visits
  // never open it, and the list is stale the moment another tab saves anything.
  useEffect(() => {
    if (!snippetsOpen) return
    let cancelled = false
    setSnippetsBusy(true)
    setSnippetError('')
    listSnippets()
      .then((rows) => { if (!cancelled) setSnippets(rows) })
      .catch((err) => { if (!cancelled) setSnippetError(err.message) })
      .finally(() => { if (!cancelled) setSnippetsBusy(false) })
    return () => { cancelled = true }
  }, [snippetsOpen])

  // Close the plot lightbox on Escape
  useEffect(() => {
    if (!zoomedImage) return
    function handleKey(e) {
      if (e.key === 'Escape') setZoomedImage(null)
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [zoomedImage])

  const runCode = useCallback(async () => {
    if (running) return
    const thisRunId = ++runIdRef.current
    setRunning(true)
    setOutput('')
    setError('')
    setImages([])
    setDurationMs(null)

    try {
      // /api/execute is authenticated server-side; authHeaders() refreshes an
      // expired access token before the request rather than after a 401.
      const res = await axios.post('/api/execute', { code }, { headers: await authHeaders() })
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
      setDurationMs(typeof res.data.duration_ms === 'number' ? res.data.duration_ms : null)
    } catch (err) {
      if (runIdRef.current !== thisRunId) return
      if (err.code === 'ERR_NETWORK') {
        setError('Cannot connect to the server. Is the backend running?')
      } else if (err.response?.status === 401) {
        setError('Your session has expired. Sign in again to run code.')
      } else if (err.response?.status === 429) {
        setError(err.response.data?.detail || 'Rate limit reached. Wait a moment and try again.')
      } else if (err.response?.status === 400) {
        setError(err.response.data.detail)
      } else {
        setError(err.response?.data?.detail || `Server error (${err.response?.status || 'unknown'})`)
      }
      setDurationMs(null)
    } finally {
      if (runIdRef.current === thisRunId) setRunning(false)
    }
  }, [code, running])

  // Keep the ref pointed at the freshest runCode so the Ctrl+Enter keybinding
  // always runs the current editor contents, not the code captured at mount.
  useEffect(() => { runCodeRef.current = runCode }, [runCode])

  function resetCode() {
    setCode(getDefaultTemplate(selectedSdk).code)
    setOutput('')
    setError('')
    setImages([])
    setDurationMs(null)
  }

  function clearRunState() {
    setOutput('')
    setError('')
    setImages([])
    setDurationMs(null)
    setZoomedImage(null)
  }

  function selectSdk(sdk) {
    if (sdk === selectedSdk) return
    setSelectedSdk(sdk)
    setCode(getDefaultTemplate(sdk).code)
    setTemplateOpen(false)
    clearRunState()
  }

  function loadTemplate(template) {
    setCode(template.code)
    clearRunState()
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
      () => runCodeRef.current?.()
    )
  }

  if (!hasCompilerAccess) return <CompilerGate />

  // Return-channel job status: makes the write → dispatch → return loop visible.
  const jobStatus = running ? 'executing' : error ? 'error' : (output || images.length > 0) ? 'returned' : 'ready'
  const statusMeta = {
    ready: { label: 'Ready', glyph: '●' },
    executing: { label: 'Executing', glyph: '◐' },
    returned: { label: 'Returned', glyph: '●' },
    error: { label: 'Halted', glyph: '▲' },
  }[jobStatus]

  async function handleSaveSnippet(e) {
    e.preventDefault()
    const title = snippetTitle.trim()
    if (!title || snippetsBusy) return
    setSnippetsBusy(true)
    setSnippetError('')
    try {
      const id = await saveSnippet(title, code)
      // Prepended rather than refetched: the list is ordered by updated_at
      // descending, so a new snippet belongs at the top either way.
      setSnippets((prev) => [{ id, title, code }, ...prev])
      setSnippetTitle('')
    } catch (err) {
      setSnippetError(err.message)
    } finally {
      setSnippetsBusy(false)
    }
  }

  async function handleDeleteSnippet(id) {
    setSnippetsBusy(true)
    setSnippetError('')
    try {
      await deleteSnippet(id)
      setSnippets((prev) => prev.filter((s) => s.id !== id))
    } catch (err) {
      setSnippetError(err.message)
    } finally {
      setConfirmDelete(null)
      setSnippetsBusy(false)
    }
  }

  function loadSnippet(snippet) {
    setCode(snippet.code)
    setSnippetsOpen(false)
  }

  function toggleSnippets() {
    // Drop a half-armed delete when the menu closes, so reopening it later
    // does not leave a row one stray click from disappearing.
    setConfirmDelete(null)
    setSnippetsOpen((open) => !open)
  }

  return (
    <div className="compiler-page">
      {/* Toolbar */}
      <div className="compiler-toolbar">
        <div className="compiler-toolbar-left">
          <div className="compiler-sdk-tabs" aria-label="Choose quantum SDK">
            {SDK_OPTIONS.map((sdk) => (
              <button
                key={sdk.id}
                className={`compiler-sdk-tab${selectedSdk === sdk.id ? ' is-active' : ''}`}
                type="button"
                onClick={() => selectSdk(sdk.id)}
                aria-pressed={selectedSdk === sdk.id}
              >
                {sdk.label}
              </button>
            ))}
          </div>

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
                {sdkTemplates.map((t) => (
                  <button key={`${t.sdk}-${t.label}`} className="compiler-template-item" role="menuitem" onClick={() => loadTemplate(t)}>
                    {t.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Saved snippets */}
          <div className="compiler-template-wrap" ref={snippetsRef}>
            <button
              className="compiler-template-btn"
              onClick={toggleSnippets}
              aria-haspopup="menu"
              aria-expanded={snippetsOpen}
              aria-label="Saved snippets"
            >
              <Save size={14} /> <span className="compiler-btn-text">Snippets</span> <ChevronDown size={14} />
            </button>
            {snippetsOpen && (
              <div className="compiler-template-dropdown compiler-snippet-dropdown" role="menu">
                <form className="compiler-snippet-save" onSubmit={handleSaveSnippet}>
                  <input
                    className="compiler-snippet-input"
                    value={snippetTitle}
                    onChange={(e) => setSnippetTitle(e.target.value)}
                    placeholder="Save current code as..."
                    aria-label="Snippet title"
                    maxLength={120}
                  />
                  <button
                    type="submit"
                    className="compiler-snippet-save-btn"
                    disabled={!snippetTitle.trim() || snippetsBusy}
                  >
                    Save
                  </button>
                </form>

                {snippetError && (
                  <p className="compiler-snippet-error" role="alert">{snippetError}</p>
                )}

                {snippetsBusy && snippets.length === 0 && (
                  <p className="compiler-snippet-empty">Loading...</p>
                )}

                {!snippetsBusy && snippets.length === 0 && !snippetError && (
                  <p className="compiler-snippet-empty">No saved snippets yet.</p>
                )}

                {snippets.map((snippet) => (
                  <div key={snippet.id} className="compiler-snippet-row">
                    <button
                      className="compiler-template-item compiler-snippet-load"
                      role="menuitem"
                      onClick={() => loadSnippet(snippet)}
                      title={snippet.title}
                    >
                      {snippet.title}
                    </button>
                    <button
                      className={`compiler-snippet-delete${confirmDelete === snippet.id ? ' is-confirming' : ''}`}
                      onClick={() => (
                        confirmDelete === snippet.id
                          ? handleDeleteSnippet(snippet.id)
                          : setConfirmDelete(snippet.id)
                      )}
                      disabled={snippetsBusy}
                      aria-label={confirmDelete === snippet.id
                        ? `Confirm deleting ${snippet.title}`
                        : `Delete ${snippet.title}`}
                    >
                      {confirmDelete === snippet.id ? <Check size={14} /> : <Trash2 size={14} />}
                    </button>
                  </div>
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
            <span className="compiler-pane-label">Source</span>
            <span className="compiler-backend-chip"><span className="compiler-backend-dot" /> {selectedSdkLabel}</span>
          </div>
          <Editor
            height="100%"
            defaultLanguage="python"
            value={code}
            onChange={(val) => setCode(val || '')}
            onMount={handleEditorMount}
            beforeMount={monacoBeforeMount}
            theme={monacoTheme}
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

        {/* Output (right) — the return channel */}
        <div className="compiler-output-pane">
          <div className={`compiler-pane-header compiler-return-header is-${jobStatus}`}>
            <span className="compiler-status" aria-live="polite">
              <span className="compiler-status-led" aria-hidden="true">{statusMeta.glyph}</span>
              <span className="compiler-status-label">{statusMeta.label}</span>
              <span className="compiler-status-sep">·</span>
              <span className="compiler-status-backend">
                {jobStatus === 'executing' ? `${selectedSdkLabel}…`
                  : jobStatus === 'returned' ? `exit 0 · ${(durationMs / 1000).toFixed(2)}s`
                  : jobStatus === 'error' ? 'exit 1' : selectedSdkLabel}
              </span>
            </span>
            <div className="compiler-output-actions">
              {(output || error || images.length > 0) && (
                <button className="compiler-copy-btn" onClick={copyOutput} aria-label="Copy output to clipboard">
                  {copied ? <><Check size={12} /> Copied</> : <><Copy size={12} /> Copy</>}
                </button>
              )}
            </div>
            {running && <span className="compiler-scanline" aria-hidden="true" />}
          </div>
          <div className="compiler-output-body">
            {!output && !error && !running && images.length === 0 && (
              <div className="compiler-placeholder">
                <span className="compiler-placeholder-prompt">$</span>
                <p>No output yet. Run your program to send it to the {selectedSdkLabel} runtime — printed results, measurement counts, and plots return here.</p>
              </div>
            )}
            {running && (
              <div className="compiler-running">
                <Loader2 size={18} className="animate-spin" />
                <span>Executing on {selectedSdkLabel}…</span>
              </div>
            )}

            {output && (
              <section className="compiler-result-block">
                <span className="compiler-result-label">Output</span>
                <pre className="compiler-stdout">{output}</pre>
              </section>
            )}

            {images.length > 0 && (
              <section className="compiler-result-block">
                <span className="compiler-result-label">
                  {images.length === 1 ? 'Plot' : `Plots (${images.length})`}
                </span>
                <div className="compiler-images">
                  {images.map((b64, i) => (
                    <button
                      key={i}
                      type="button"
                      className="compiler-plot-btn"
                      onClick={() => setZoomedImage(b64)}
                      aria-label={`Expand plot ${i + 1}`}
                    >
                      <img src={`data:image/png;base64,${b64}`} alt={`Plot ${i + 1}`} className="compiler-plot" />
                    </button>
                  ))}
                </div>
              </section>
            )}

            {error && (
              <section className="compiler-result-block">
                <span className="compiler-result-label compiler-result-label-error">Errors</span>
                {summarizeError(error) && (
                  <div className="compiler-error-banner">{summarizeError(error)}</div>
                )}
                <pre className="compiler-stderr">{error}</pre>
              </section>
            )}
          </div>
        </div>
      </div>

      {zoomedImage && (
        <div
          className="compiler-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="Expanded plot"
          onClick={() => setZoomedImage(null)}
        >
          <img
            src={`data:image/png;base64,${zoomedImage}`}
            alt="Expanded plot"
            className="compiler-lightbox-img"
            onClick={(e) => e.stopPropagation()}
          />
          <button
            className="compiler-lightbox-close"
            onClick={() => setZoomedImage(null)}
            aria-label="Close expanded plot"
          >
            ×
          </button>
        </div>
      )}
    </div>
  )
}

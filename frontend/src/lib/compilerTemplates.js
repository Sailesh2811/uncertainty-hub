// Compiler starter programs, kept out of the page so the file is a plain data
// module a gallery can render and a test can walk. Each entry has an SDK, a
// short description written to the same content-voice rule as lesson prose
// (no em dash, no en dash), and the exact code the editor will load.
//
// A description says what the program does in one line, so the reader picks
// by intent rather than by title. It is the one place in the compiler where
// prose lives; keep it under 120 characters.

const T = (sdk, label, description, code, tag = 'basics') => ({
  sdk,
  label,
  description,
  code,
  tag,
})

export const TEMPLATE_TAGS = [
  { id: 'basics', label: 'Basics' },
  { id: 'entanglement', label: 'Entanglement' },
  { id: 'algorithm', label: 'Algorithms' },
  { id: 'noise', label: 'Noise' },
  { id: 'viz', label: 'Visualization' },
]

export const TEMPLATES = [
  T(
    'qiskit',
    'Hello Quantum World',
    'A Bell pair, the simplest way two qubits become one thing. Measures 50/50 between 00 and 11, never 01 or 10.',
    `from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator
from qiskit.visualization import plot_histogram
import matplotlib.pyplot as plt

qc = QuantumCircuit(2, 2)
qc.h(0)
qc.cx(0, 1)
qc.measure([0, 1], [0, 1])

qc.draw(output='mpl')
plt.title("Bell State Circuit")

simulator = AerSimulator()
result = simulator.run(qc, shots=1024).result()
counts = result.get_counts()

print("Bell State Results:")
for state, count in sorted(counts.items()):
    print(f"  |{state}> : {count} shots ({count/1024*100:.1f}%)")

plot_histogram(counts, title="Bell State Measurements")
`,
    'entanglement',
  ),

  T(
    'qiskit',
    'Superposition',
    'A single Hadamard on one qubit. 1000 shots read out roughly 50% |0> and 50% |1>.',
    `from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator
from qiskit.visualization import plot_histogram
import matplotlib.pyplot as plt

qc = QuantumCircuit(1, 1)
qc.h(0)
qc.measure(0, 0)

qc.draw(output='mpl')
plt.title("Superposition Circuit")

sim = AerSimulator()
result = sim.run(qc, shots=1000).result()
counts = result.get_counts()

print("Superposition measurement:")
for state, count in sorted(counts.items()):
    print(f"  |{state}> : {count} shots")
print("\\nExpected: roughly 50/50 split between |0> and |1>")

plot_histogram(counts, title="Superposition Measurement")
`,
    'basics',
  ),

  T(
    'qiskit',
    'GHZ State (3 qubits)',
    'Three-qubit entanglement: all three flip together. Measures only |000> and |111>, never a mix.',
    `from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator
from qiskit.visualization import plot_histogram
import matplotlib.pyplot as plt

qc = QuantumCircuit(3, 3)
qc.h(0)
qc.cx(0, 1)
qc.cx(1, 2)
qc.measure([0, 1, 2], [0, 1, 2])

qc.draw(output='mpl')
plt.title("GHZ State Circuit")

sim = AerSimulator()
result = sim.run(qc, shots=1024).result()
counts = result.get_counts()

print("GHZ State Results:")
print("Expected: only |000> and |111>\\n")
for state, count in sorted(counts.items()):
    bar = "#" * int(count / 1024 * 40)
    print(f"  |{state}> : {count:4d}  {bar}")

plot_histogram(counts, title="GHZ State Measurements")
`,
    'entanglement',
  ),

  T(
    'qiskit',
    "Grover's Search (2 qubits)",
    'One iteration of Grover on two qubits. Amplifies the marked state |11> from 25% to 100%.',
    `from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator
from qiskit.visualization import plot_histogram
import matplotlib.pyplot as plt

qc = QuantumCircuit(2, 2)
qc.h([0, 1])
qc.cz(0, 1)
qc.h([0, 1])
qc.z([0, 1])
qc.cz(0, 1)
qc.h([0, 1])
qc.measure([0, 1], [0, 1])

qc.draw(output='mpl')
plt.title("Grover's Search Circuit")

sim = AerSimulator()
result = sim.run(qc, shots=1024).result()
counts = result.get_counts()

print("Grover's Search Results:")
print("Target state: |11>\\n")
for state, count in sorted(counts.items()):
    bar = "#" * int(count / 1024 * 40)
    print(f"  |{state}> : {count:4d}  {bar}")

plot_histogram(counts, title="Grover's Search: |11> Amplified")
`,
    'algorithm',
  ),

  T(
    'qiskit',
    'Quantum Teleportation',
    'Move a qubit state from qubit 0 to qubit 2 through a Bell pair and two classical bits.',
    `from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator
from qiskit.visualization import plot_histogram
import matplotlib.pyplot as plt

qc = QuantumCircuit(3, 3)
qc.x(0)
qc.h(1)
qc.cx(1, 2)
qc.cx(0, 1)
qc.h(0)
qc.barrier()
qc.measure([0, 1], [0, 1])
qc.cx(1, 2)
qc.cz(0, 2)
qc.measure(2, 2)

qc.draw(output='mpl')
plt.title("Quantum Teleportation Protocol")

sim = AerSimulator()
result = sim.run(qc, shots=1024).result()
counts = result.get_counts()

print("Quantum Teleportation Results:")
print("Teleported state: |1>\\n")
for state, count in sorted(counts.items()):
    print(f"  |{state}> : {count} shots")
print("\\nQubit 2 (rightmost bit) should always be 1")

plot_histogram(counts, title="Teleportation Results")
`,
    'algorithm',
  ),

  T(
    'qiskit',
    'Bloch Sphere Visualization',
    'Draw two qubit states on the Bloch sphere: a Hadamard on one, a rotation on the other.',
    `from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector
from qiskit.visualization import plot_bloch_multivector
import matplotlib.pyplot as plt

qc = QuantumCircuit(2)
qc.h(0)
qc.rx(1.2, 1)

state = Statevector.from_instruction(qc)
print("Statevector:", state)

plot_bloch_multivector(state, title="Qubit States on Bloch Sphere")
`,
    'viz',
  ),

  T(
    'qiskit',
    'Gate Comparison',
    'Six gates rendered side by side: H, X, Z, CNOT, Toffoli, SWAP.',
    `from qiskit import QuantumCircuit
import matplotlib.pyplot as plt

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
    'viz',
  ),

  T(
    'qiskit',
    'Noise Simulation',
    'A Bell state under 5% depolarizing error, compared with the ideal run.',
    `from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator
from qiskit_aer.noise import NoiseModel, depolarizing_error
from qiskit.visualization import plot_histogram
import matplotlib.pyplot as plt

qc = QuantumCircuit(2, 2)
qc.h(0)
qc.cx(0, 1)
qc.measure([0, 1], [0, 1])

ideal_sim = AerSimulator()
ideal_counts = ideal_sim.run(qc, shots=2048).result().get_counts()

noise_model = NoiseModel()
error = depolarizing_error(0.05, 1)
error_2q = depolarizing_error(0.05, 2)
noise_model.add_all_qubit_quantum_error(error, ['h', 'x', 'z'])
noise_model.add_all_qubit_quantum_error(error_2q, ['cx'])

noisy_sim = AerSimulator(noise_model=noise_model)
noisy_counts = noisy_sim.run(qc, shots=2048).result().get_counts()

print("Ideal:", ideal_counts)
print("Noisy:", noisy_counts)

fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(12, 5))
plot_histogram(ideal_counts, ax=ax1, title="Ideal Bell State")
plot_histogram(noisy_counts, ax=ax2, title="With 5% Depolarizing Noise")
plt.tight_layout()
`,
    'noise',
  ),

  T(
    'cirq',
    'Bell State',
    'Bell state in Cirq: identical measurements from an entangled pair.',
    `import cirq

q0, q1 = cirq.LineQubit.range(2)
circuit = cirq.Circuit(
    cirq.H(q0),
    cirq.CNOT(q0, q1),
    cirq.measure(q0, q1, key='m'),
)

print("Cirq Bell State Circuit:")
print(circuit)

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
    'entanglement',
  ),

  T(
    'cirq',
    'Superposition',
    'Single Hadamard, 1000 shots, Cirq default simulator.',
    `import cirq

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
    'basics',
  ),

  T(
    'cirq',
    'GHZ State (3 qubits)',
    'Three-qubit GHZ in Cirq using two CNOTs.',
    `import cirq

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
    'entanglement',
  ),

  T(
    'pennylane',
    'Bell State',
    'Bell state in PennyLane through a QNode returning probabilities.',
    `import pennylane as qml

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
    'entanglement',
  ),

  T(
    'pennylane',
    'Superposition',
    'Single-qubit superposition in PennyLane.',
    `import pennylane as qml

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
    'basics',
  ),

  T(
    'pennylane',
    'GHZ State (3 qubits)',
    'Three-qubit GHZ chain in PennyLane.',
    `import pennylane as qml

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
    'entanglement',
  ),
]

export const SDK_OPTIONS = [
  { id: 'qiskit', label: 'Qiskit' },
  { id: 'cirq', label: 'Cirq' },
  { id: 'pennylane', label: 'PennyLane' },
]

export function templatesForSdk(sdk) {
  return TEMPLATES.filter((t) => t.sdk === sdk)
}

export function defaultTemplate(sdk) {
  return templatesForSdk(sdk)[0] || TEMPLATES[0]
}

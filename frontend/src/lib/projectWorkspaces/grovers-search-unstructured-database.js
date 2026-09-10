// Brief, guided code track and lab wiring for one project workspace.
// One module per project so /projects/:slug downloads only its own brief —
// see ../projectWorkspaces.js for the loader that maps slugs to these files.

export default {
    slug: 'grovers-search-unstructured-database',
    level: 'beginner',
    levelLabel: 'Beginner',
    tag: 'Search',
    title: "Grover's Search on a Tiny Unstructured Database",
    estimate: '30 to 40 min',
    summary:
      'Find one item hidden in an unsorted list faster than any normal computer can. We use a tiny 8-item "database" and search for one target with no clues about where it is. A classical computer has to check items one by one. Grover\'s algorithm instead puts all 8 indices into superposition, marks the target with an oracle, and then amplifies it so it almost always shows up when measured. With 8 items the answer pops out in about 2 steps instead of up to 8 checks. This square-root speedup is one of the most famous results in quantum computing.',
    concepts: ['Quantum oracle', 'Amplitude amplification', 'Diffusion operator', 'Quadratic speedup'],
    objectives: [
      'Load all 8 database indices into an equal superposition with Hadamard gates.',
      'Build an oracle that flips the phase of just the target item and leaves the rest alone.',
      'Apply the diffusion operator so the marked item grows and the others shrink.',
      'Run the optimal \\lfloor\\tfrac{\\pi}{4}\\sqrt{N}\\rfloor iterations and watch the target dominate the histogram.',
    ],
    steps: [
      {
        title: 'Spread across the whole database',
        body:
          'We index 8 items with 3 qubits, since 2^{3}=8. A Hadamard on every qubit makes the equal superposition where all 8 indices are equally likely (about 12.5% each). At this point the quantum computer is "looking at" every item at once.',
      },
      {
        title: 'Mark the target with an oracle',
        body:
          'The oracle is a black box that knows the answer when it sees it. It flips the sign (phase) of just the target index and leaves the other seven unchanged. This phase is invisible to a direct measurement, so on its own it changes nothing you can see, but it sets up the next step.',
      },
      {
        title: 'Amplify with the diffusion operator',
        body:
          'The diffusion operator reflects every amplitude about their average. Because the target is the only negative one, this reflection grows it and shrinks the rest. One oracle plus one diffuser is a single Grover iteration, and the target probability jumps from 12.5% to about 78%.',
      },
      {
        title: 'Repeat the optimal number of times',
        body:
          'Each iteration rotates the state a little closer to the target. The sweet spot is about \\tfrac{\\pi}{4}\\sqrt{N} iterations, which is 2 for 8 items. Stop there: doing too many actually rotates past the target and the probability falls again. Plot the result and the target towers over everything else.',
      },
    ],
    codeTrack: [
      {
        title: 'Load the database into superposition',
        goal: 'Put all 3 qubits into an equal superposition so every one of the 8 database indices is equally likely.',
        hint: 'qc.h(range(N_QUBITS)) applies a Hadamard to every qubit at once.',
        code: `# Step 1: the database and an even superposition
# We search a tiny 8-item "database". Grover starts by putting every
# index 0..7 into an equal superposition, so each item is equally likely.
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

DATABASE = ["apple", "banana", "cherry", "date",
            "elderberry", "fig", "grape", "honeydew"]
N_QUBITS = 3   # 3 qubits index 8 items (2**3 = 8)

qc = QuantumCircuit(N_QUBITS, N_QUBITS)

# TODO: put every qubit into an equal superposition
# qc.h(range(N_QUBITS))

qc.measure(range(N_QUBITS), range(N_QUBITS))
counts = AerSimulator().run(qc, shots=2048).result().get_counts()
print("Distinct items seen:", len(counts), "of", len(DATABASE))
for bits, n in sorted(counts.items()):
    print(f"  {bits} -> {DATABASE[int(bits, 2)]:<10} {n/2048*100:4.1f}%")
`,
        solution: `# Step 1: the database and an even superposition
# We search a tiny 8-item "database". Grover starts by putting every
# index 0..7 into an equal superposition, so each item is equally likely.
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

DATABASE = ["apple", "banana", "cherry", "date",
            "elderberry", "fig", "grape", "honeydew"]
N_QUBITS = 3   # 3 qubits index 8 items (2**3 = 8)

qc = QuantumCircuit(N_QUBITS, N_QUBITS)

qc.h(range(N_QUBITS))   # every index 0..7 now equally likely

qc.measure(range(N_QUBITS), range(N_QUBITS))
counts = AerSimulator().run(qc, shots=2048).result().get_counts()
print("Distinct items seen:", len(counts), "of", len(DATABASE))
for bits, n in sorted(counts.items()):
    print(f"  {bits} -> {DATABASE[int(bits, 2)]:<10} {n/2048*100:4.1f}%")
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/\.h\s*\(/.test(code)) return { pass: false, message: 'Add Hadamards to every qubit: qc.h(range(N_QUBITS)).' }
          const m = stdout.match(/Distinct items seen:\s*(\d+)/)
          if (!m || Number(m[1]) < 6) return { pass: false, message: 'You should see close to all 8 items. Make sure every qubit gets a Hadamard.' }
          return { pass: true, message: 'The whole database is in superposition. Now mark the target.' }
        },
      },
      {
        title: 'Build the oracle that marks the target',
        goal: 'Call the oracle so it flips the phase of just the target index (5, "fig"). The target amplitude should turn negative.',
        hint: 'The oracle is already written. Just call oracle(qc) where the TODO is.',
        code: `# Step 2: mark the item we are looking for
# The oracle flips the SIGN (phase) of only the target index and leaves the
# other seven alone. We search for index 5 ("fig" -> binary 101). To mark
# |101>, we X the qubits that should be 0, do a multi-controlled-Z, then undo.
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

N_QUBITS = 3
TARGET = 5   # "fig"

def oracle(qc):
    bits = format(TARGET, f"0{N_QUBITS}b")        # "101"
    for i, b in enumerate(reversed(bits)):
        if b == "0":
            qc.x(i)
    qc.h(N_QUBITS - 1)                            # multi-controlled Z
    qc.mcx(list(range(N_QUBITS - 1)), N_QUBITS - 1)
    qc.h(N_QUBITS - 1)
    for i, b in enumerate(reversed(bits)):
        if b == "0":
            qc.x(i)

qc = QuantumCircuit(N_QUBITS)
qc.h(range(N_QUBITS))

# TODO: call the oracle to mark the target
# oracle(qc)

amps = Statevector(qc).data.real
for i, a in enumerate(amps):
    flag = "  <-- marked" if a < -1e-6 else ""
    print(f"  |{i:03b}> ({i}) amplitude {a:+.3f}{flag}")
`,
        solution: `# Step 2: mark the item we are looking for
# The oracle flips the SIGN (phase) of only the target index and leaves the
# other seven alone. We search for index 5 ("fig" -> binary 101). To mark
# |101>, we X the qubits that should be 0, do a multi-controlled-Z, then undo.
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

N_QUBITS = 3
TARGET = 5   # "fig"

def oracle(qc):
    bits = format(TARGET, f"0{N_QUBITS}b")        # "101"
    for i, b in enumerate(reversed(bits)):
        if b == "0":
            qc.x(i)
    qc.h(N_QUBITS - 1)                            # multi-controlled Z
    qc.mcx(list(range(N_QUBITS - 1)), N_QUBITS - 1)
    qc.h(N_QUBITS - 1)
    for i, b in enumerate(reversed(bits)):
        if b == "0":
            qc.x(i)

qc = QuantumCircuit(N_QUBITS)
qc.h(range(N_QUBITS))

oracle(qc)   # flip the phase of the target index

amps = Statevector(qc).data.real
for i, a in enumerate(amps):
    flag = "  <-- marked" if a < -1e-6 else ""
    print(f"  |{i:03b}> ({i}) amplitude {a:+.3f}{flag}")
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/oracle\s*\(\s*qc\s*\)/.test(code)) return { pass: false, message: 'Call oracle(qc) where the TODO is.' }
          if (!/marked/.test(stdout)) return { pass: false, message: 'No marked item. The target amplitude should be negative.' }
          return { pass: true, message: 'Target marked with a negative phase. Now amplify it.' }
        },
      },
      {
        title: 'Amplify the target (one Grover iteration)',
        goal: 'Run one full Grover iteration: oracle then diffuser. The target probability should jump well above 12.5%.',
        hint: 'Call oracle(qc) then diffuser(qc) inside the TODO.',
        code: `# Step 3: amplify the marked item with the diffusion operator
# Marking alone does not change what you measure (the sign is hidden). The
# diffuser reflects every amplitude about their average, which grows the
# marked item and shrinks the rest. oracle + diffuser = one Grover iteration.
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

N_QUBITS = 3
TARGET = 5

def oracle(qc):
    bits = format(TARGET, f"0{N_QUBITS}b")
    for i, b in enumerate(reversed(bits)):
        if b == "0":
            qc.x(i)
    qc.h(N_QUBITS - 1)
    qc.mcx(list(range(N_QUBITS - 1)), N_QUBITS - 1)
    qc.h(N_QUBITS - 1)
    for i, b in enumerate(reversed(bits)):
        if b == "0":
            qc.x(i)

def diffuser(qc):
    qc.h(range(N_QUBITS))
    qc.x(range(N_QUBITS))
    qc.h(N_QUBITS - 1)
    qc.mcx(list(range(N_QUBITS - 1)), N_QUBITS - 1)
    qc.h(N_QUBITS - 1)
    qc.x(range(N_QUBITS))
    qc.h(range(N_QUBITS))

qc = QuantumCircuit(N_QUBITS, N_QUBITS)
qc.h(range(N_QUBITS))

# TODO: run ONE Grover iteration (oracle, then diffuser)
# oracle(qc)
# diffuser(qc)

qc.measure(range(N_QUBITS), range(N_QUBITS))
counts = AerSimulator().run(qc, shots=2048).result().get_counts()
target_bits = format(TARGET, f"0{N_QUBITS}b")
hit = counts.get(target_bits, 0) / 2048 * 100
print(f"Target |{target_bits}> probability: {hit:.1f}%  (started at 12.5%)")
`,
        solution: `# Step 3: amplify the marked item with the diffusion operator
# Marking alone does not change what you measure (the sign is hidden). The
# diffuser reflects every amplitude about their average, which grows the
# marked item and shrinks the rest. oracle + diffuser = one Grover iteration.
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

N_QUBITS = 3
TARGET = 5

def oracle(qc):
    bits = format(TARGET, f"0{N_QUBITS}b")
    for i, b in enumerate(reversed(bits)):
        if b == "0":
            qc.x(i)
    qc.h(N_QUBITS - 1)
    qc.mcx(list(range(N_QUBITS - 1)), N_QUBITS - 1)
    qc.h(N_QUBITS - 1)
    for i, b in enumerate(reversed(bits)):
        if b == "0":
            qc.x(i)

def diffuser(qc):
    qc.h(range(N_QUBITS))
    qc.x(range(N_QUBITS))
    qc.h(N_QUBITS - 1)
    qc.mcx(list(range(N_QUBITS - 1)), N_QUBITS - 1)
    qc.h(N_QUBITS - 1)
    qc.x(range(N_QUBITS))
    qc.h(range(N_QUBITS))

qc = QuantumCircuit(N_QUBITS, N_QUBITS)
qc.h(range(N_QUBITS))

oracle(qc)     # mark the target
diffuser(qc)   # amplify it

qc.measure(range(N_QUBITS), range(N_QUBITS))
counts = AerSimulator().run(qc, shots=2048).result().get_counts()
target_bits = format(TARGET, f"0{N_QUBITS}b")
hit = counts.get(target_bits, 0) / 2048 * 100
print(f"Target |{target_bits}> probability: {hit:.1f}%  (started at 12.5%)")
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/oracle\s*\(\s*qc\s*\)/.test(code) || !/diffuser\s*\(\s*qc\s*\)/.test(code)) {
            return { pass: false, message: 'Run both oracle(qc) and diffuser(qc).' }
          }
          const m = stdout.match(/probability:\s*([\d.]+)%/)
          if (!m || parseFloat(m[1]) < 40) return { pass: false, message: 'Target probability should rise well above 12.5%. Check the order: oracle then diffuser.' }
          return { pass: true, message: `Target is up to ${m[1]}% after one iteration. Now find the best number of iterations.` }
        },
      },
      {
        title: 'Run the full search and chart it',
        goal: 'Use the optimal number of iterations and plot the histogram. The target should dominate the chart.',
        hint: 'Call plot_histogram(counts) from qiskit.visualization with matplotlib.',
        code: `# Step 4: the full search with a chart
# For N items the best number of iterations is about (pi/4)*sqrt(N). For 8
# items that is 2. Run the full circuit, then plot it: the target wins big.
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator
from qiskit.visualization import plot_histogram
import matplotlib.pyplot as plt
import math

N_QUBITS = 3
TARGET = 5
N_ITEMS = 2 ** N_QUBITS

def oracle(qc):
    bits = format(TARGET, f"0{N_QUBITS}b")
    for i, b in enumerate(reversed(bits)):
        if b == "0":
            qc.x(i)
    qc.h(N_QUBITS - 1)
    qc.mcx(list(range(N_QUBITS - 1)), N_QUBITS - 1)
    qc.h(N_QUBITS - 1)
    for i, b in enumerate(reversed(bits)):
        if b == "0":
            qc.x(i)

def diffuser(qc):
    qc.h(range(N_QUBITS))
    qc.x(range(N_QUBITS))
    qc.h(N_QUBITS - 1)
    qc.mcx(list(range(N_QUBITS - 1)), N_QUBITS - 1)
    qc.h(N_QUBITS - 1)
    qc.x(range(N_QUBITS))
    qc.h(range(N_QUBITS))

iterations = round((math.pi / 4) * math.sqrt(N_ITEMS))
print("Optimal iterations:", iterations)

qc = QuantumCircuit(N_QUBITS, N_QUBITS)
qc.h(range(N_QUBITS))
for _ in range(iterations):
    oracle(qc)
    diffuser(qc)
qc.measure(range(N_QUBITS), range(N_QUBITS))

counts = AerSimulator().run(qc, shots=2048).result().get_counts()

# TODO: draw the result
# plot_histogram(counts, title="Grover search: the marked item wins")
`,
        solution: `# Step 4: the full search with a chart
# For N items the best number of iterations is about (pi/4)*sqrt(N). For 8
# items that is 2. Run the full circuit, then plot it: the target wins big.
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator
from qiskit.visualization import plot_histogram
import matplotlib.pyplot as plt
import math

N_QUBITS = 3
TARGET = 5
N_ITEMS = 2 ** N_QUBITS

def oracle(qc):
    bits = format(TARGET, f"0{N_QUBITS}b")
    for i, b in enumerate(reversed(bits)):
        if b == "0":
            qc.x(i)
    qc.h(N_QUBITS - 1)
    qc.mcx(list(range(N_QUBITS - 1)), N_QUBITS - 1)
    qc.h(N_QUBITS - 1)
    for i, b in enumerate(reversed(bits)):
        if b == "0":
            qc.x(i)

def diffuser(qc):
    qc.h(range(N_QUBITS))
    qc.x(range(N_QUBITS))
    qc.h(N_QUBITS - 1)
    qc.mcx(list(range(N_QUBITS - 1)), N_QUBITS - 1)
    qc.h(N_QUBITS - 1)
    qc.x(range(N_QUBITS))
    qc.h(range(N_QUBITS))

iterations = round((math.pi / 4) * math.sqrt(N_ITEMS))
print("Optimal iterations:", iterations)

qc = QuantumCircuit(N_QUBITS, N_QUBITS)
qc.h(range(N_QUBITS))
for _ in range(iterations):
    oracle(qc)
    diffuser(qc)
qc.measure(range(N_QUBITS), range(N_QUBITS))

counts = AerSimulator().run(qc, shots=2048).result().get_counts()

plot_histogram(counts, title="Grover search: the marked item wins")
`,
        validate: ({ code, stderr, imageCount }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/plot_histogram/.test(code)) return { pass: false, message: 'Call plot_histogram(counts) to draw the result.' }
          if (!imageCount) return { pass: false, message: 'No chart was made. Make sure plot_histogram runs.' }
          return { pass: true, message: 'Project done. You searched an unstructured database with Grover’s algorithm.' }
        },
      },
    ],
    challenges: [
      'Change TARGET to a different index and confirm Grover still finds it in 2 iterations.',
      'Run 3 or 4 iterations and watch the target probability fall back down (over-rotation).',
      'Scale up to 4 qubits (16 items) and check the optimal iteration count becomes 3.',
    ],
    expectedOutput:
      'Step 1 shows all 8 items near 12.5%. Step 2 shows the target with a negative amplitude. Step 3 lifts the target to about 78%. Step 4 uses 2 iterations and the target |101\\rangle dominates the histogram at well over 90%.',
    paper: {
      cite: 'A fast quantum mechanical algorithm for database search by Grover (1996)',
      arxiv: 'quant-ph/9605043',
    },
}

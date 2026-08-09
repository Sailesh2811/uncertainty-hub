// Brief, guided code track and lab wiring for one project workspace.
// One module per project so /projects/:slug downloads only its own brief —
// see ../projectWorkspaces.js for the loader that maps slugs to these files.

export default {
    slug: 'quantum-random-number-generator',
    level: 'beginner',
    levelLabel: 'Beginner',
    tag: 'Randomness',
    title: 'Quantum Random Number Generator',
    estimate: '20 to 30 min',
    summary:
      'Make real random numbers with a qubit. A Hadamard gate puts a qubit halfway between 0 and 1, so |0\\rangle becomes (|0\\rangle + |1\\rangle)/\\sqrt{2}. When you measure it you get a true 50/50 coin flip. You will turn those random bits into random numbers and check that they come out evenly spread. This is real randomness, not the fake kind a normal computer makes.',
    concepts: ['Superposition', 'Hadamard gate', 'Measurement collapse', 'Born rule'],
    objectives: [
      'Put a qubit into the equal superposition (|0\\rangle + |1\\rangle)/\\sqrt{2} with a Hadamard gate.',
      'Measure it many times and check the results are about 50/50. That gives one fair random bit each shot.',
      'Use n qubits to make a random whole number from 0 to 2^{n}-1.',
      'Check the randomness: the counts should be roughly even across all 2^{n} results.',
    ],
    steps: [
      {
        title: 'One qubit, one fair coin',
        body:
          'A qubit that starts in |0\\rangle and gets a Hadamard becomes (|0\\rangle + |1\\rangle)/\\sqrt{2}, an even mix of 0 and 1. Measuring it gives 0 or 1 with the same chance (the Born rule gives \\tfrac{1}{2} for each). That one measured bit is your basic unit of quantum randomness. Run the code and look at the counts: each should sit near 50%.',
      },
      {
        title: 'Stack qubits into a number',
        body:
          'n random bits give you a random n-bit number from 0 to 2^{n}-1. Put n qubits in superposition, measure them all, and read the bits as a binary number. Set NUM_QUBITS to 4 and watch the range grow to 0 to 15.',
      },
      {
        title: 'Check that it is even',
        body:
          'Real randomness means every result is equally likely over many shots. Plot the results. With enough shots, every value should land near \\text{shots}/2^{n}. Big gaps or spikes would mean the generator is biased. Here it stays flat because the simulator is perfect.',
      },
      {
        title: 'Make it your own',
        body:
          'Turn it into a quantum_randint(low, high) helper, or build a random hex string for a key. The reference paper (Herrero-Collantes and Garcia-Escartin, arXiv:1604.03304) shows how real hardware does the same thing.',
      },
    ],
    // Guided code track: each checkpoint must pass before the next unlocks.
    // validate receives { code, stdout, stderr, imageCount } and returns
    // { pass, message }.
    codeTrack: [
      {
        title: 'Put one qubit in superposition',
        goal: 'Add a Hadamard gate to qubit 0 so it becomes a 50/50 superposition. Fill in the TODO, then check.',
        hint: 'The Hadamard method is qc.h(0).',
        code: `# Step 1: superposition
# A Hadamard turns |0> into an even (50/50) mix of 0 and 1.
from qiskit import QuantumCircuit

qc = QuantumCircuit(1, 1)

# TODO: apply a Hadamard gate to qubit 0
# qc.???(0)

print(qc.draw())
print("Gates used:", [instr.operation.name for instr in qc.data])
`,
        solution: `# Step 1: superposition
# A Hadamard turns |0> into an even (50/50) mix of 0 and 1.
from qiskit import QuantumCircuit

qc = QuantumCircuit(1, 1)

qc.h(0)   # Hadamard puts qubit 0 into (|0> + |1>)/sqrt(2)

print(qc.draw())
print("Gates used:", [instr.operation.name for instr in qc.data])
`,
        validate: ({ code, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/\.h\s*\(\s*0/.test(code)) {
            return { pass: false, message: 'No Hadamard on qubit 0 yet. Add qc.h(0).' }
          }
          return { pass: true, message: 'Qubit 0 is in superposition. Now on to measurement.' }
        },
      },
      {
        title: 'Measure it for one fair bit',
        goal: 'Measure the qubit over many shots and check the results are about 50% for 0 and 50% for 1.',
        hint: 'Add qc.measure(0, 0), then run with AerSimulator().run(qc, shots=1024).',
        code: `# Step 2: measure the random bit
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

qc = QuantumCircuit(1, 1)
qc.h(0)

# TODO: measure qubit 0 into classical bit 0
# qc.measure(?, ?)

counts = AerSimulator().run(qc, shots=1024).result().get_counts()
print("Counts:", counts)
for bit in ("0", "1"):
    n = counts.get(bit, 0)
    print(f"  {bit}: {n} shots ({n/1024*100:.1f}%)")
`,
        solution: `# Step 2: measure the random bit
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

qc = QuantumCircuit(1, 1)
qc.h(0)

qc.measure(0, 0)   # read qubit 0 into classical bit 0

counts = AerSimulator().run(qc, shots=1024).result().get_counts()
print("Counts:", counts)
for bit in ("0", "1"):
    n = counts.get(bit, 0)
    print(f"  {bit}: {n} shots ({n/1024*100:.1f}%)")
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/\.measure\s*\(/.test(code)) return { pass: false, message: 'Add a measurement: qc.measure(0, 0).' }
          const pcts = [...stdout.matchAll(/([\d.]+)%/g)].map((m) => parseFloat(m[1]))
          const balanced = pcts.length >= 2 && pcts.every((p) => p > 35 && p < 65)
          if (!balanced) return { pass: false, message: 'Not about 50/50 yet. Make sure both 0 and 1 show up.' }
          return { pass: true, message: 'A fair quantum coin. Each shot is one true random bit.' }
        },
      },
      {
        title: 'Stack qubits into a random number',
        goal: 'Use several qubits to make a random whole number from 0 to 2^{n}-1. Set NUM_QUBITS, then apply H and measure to all of them.',
        hint: 'qc.h(range(NUM_QUBITS)) and qc.measure(range(NUM_QUBITS), range(NUM_QUBITS)). Read each bitstring with int(bits, 2).',
        code: `# Step 3: a random number from n bits
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

NUM_QUBITS = 3   # n bits gives numbers from 0 to 2**n - 1

qc = QuantumCircuit(NUM_QUBITS, NUM_QUBITS)

# TODO: put every qubit in superposition, then measure them all
# qc.h(range(NUM_QUBITS))
# qc.measure(range(NUM_QUBITS), range(NUM_QUBITS))

counts = AerSimulator().run(qc, shots=1024).result().get_counts()
numbers = sorted(int(bits, 2) for bits in counts)
print(f"Range produced: {min(numbers)} to {max(numbers)} (max possible {2**NUM_QUBITS - 1})")
print("Distinct values seen:", len(numbers))
`,
        solution: `# Step 3: a random number from n bits
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

NUM_QUBITS = 3   # n bits gives numbers from 0 to 2**n - 1

qc = QuantumCircuit(NUM_QUBITS, NUM_QUBITS)

qc.h(range(NUM_QUBITS))                              # all qubits into superposition
qc.measure(range(NUM_QUBITS), range(NUM_QUBITS))     # measure every qubit

counts = AerSimulator().run(qc, shots=1024).result().get_counts()
numbers = sorted(int(bits, 2) for bits in counts)
print(f"Range produced: {min(numbers)} to {max(numbers)} (max possible {2**NUM_QUBITS - 1})")
print("Distinct values seen:", len(numbers))
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/\.h\s*\(/.test(code) || !/\.measure\s*\(/.test(code)) {
            return { pass: false, message: 'Apply H and measure to all qubits.' }
          }
          const m = stdout.match(/to\s+(\d+)\s*\(max possible/)
          if (!m || Number(m[1]) < 2) return { pass: false, message: 'Use 2 or more qubits so you get numbers bigger than 1.' }
          return { pass: true, message: `Making numbers up to ${m[1]}. Now check the spread.` }
        },
      },
      {
        title: 'Check the spread is even',
        goal: 'Plot the results. With enough shots, every value should land near \\text{shots}/2^{n}, so the chart looks flat.',
        hint: 'Use plot_histogram(counts) from qiskit.visualization with matplotlib.',
        code: `# Step 4: check the spread with a chart
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator
from qiskit.visualization import plot_histogram
import matplotlib.pyplot as plt

NUM_QUBITS = 3
SHOTS = 2048

qc = QuantumCircuit(NUM_QUBITS, NUM_QUBITS)
qc.h(range(NUM_QUBITS))
qc.measure(range(NUM_QUBITS), range(NUM_QUBITS))

counts = AerSimulator().run(qc, shots=SHOTS).result().get_counts()
expected = SHOTS / (2 ** NUM_QUBITS)
print(f"Expected count per result if even: {expected:.0f}")

# TODO: draw the spread
# plot_histogram(counts, title="Quantum Random Number Distribution")
`,
        solution: `# Step 4: check the spread with a chart
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator
from qiskit.visualization import plot_histogram
import matplotlib.pyplot as plt

NUM_QUBITS = 3
SHOTS = 2048

qc = QuantumCircuit(NUM_QUBITS, NUM_QUBITS)
qc.h(range(NUM_QUBITS))
qc.measure(range(NUM_QUBITS), range(NUM_QUBITS))

counts = AerSimulator().run(qc, shots=SHOTS).result().get_counts()
expected = SHOTS / (2 ** NUM_QUBITS)
print(f"Expected count per result if even: {expected:.0f}")

plot_histogram(counts, title="Quantum Random Number Distribution")
`,
        validate: ({ code, stderr, imageCount }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/plot_histogram/.test(code)) return { pass: false, message: 'Call plot_histogram(counts) to draw the spread.' }
          if (!imageCount) return { pass: false, message: 'No chart was made. Make sure plot_histogram runs.' }
          return { pass: true, message: 'Project done. You built a working quantum random number generator.' }
        },
      },
    ],
    challenges: [
      'Write quantum_randint(low, high) that returns one random whole number from low to high.',
      'Make a random 128-bit key and print it as a hex string.',
      'Raise SHOTS and see how much more even the counts get.',
    ],
    expectedOutput:
      'An almost even spread across all 2^{n} results and a flat chart. With NUM_QUBITS set to 1 you should see about 50% for |0\\rangle and 50% for |1\\rangle.',
    paper: {
      cite: 'Quantum Random Number Generators by Herrero-Collantes and Garcia-Escartin (2017)',
      arxiv: '1604.03304',
    },
}

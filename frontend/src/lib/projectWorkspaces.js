// Interactive project environments.
//
// Each entry powers a dedicated, hands-on workspace at /projects/:slug: a
// guided brief on the left and a live Qiskit code editor (run server-side via
// /api/execute, the same engine behind the Compiler) on the right.
//
// To make a project on the Projects roadmap launchable, give its card a `slug`
// that matches a key here. Projects without a workspace entry stay as
// read-only roadmap cards.

export const PROJECT_WORKSPACES = {
  'quantum-random-number-generator': {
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
  },

  'bell-state-entanglement-chsh': {
    slug: 'bell-state-entanglement-chsh',
    level: 'beginner',
    levelLabel: 'Beginner',
    tag: 'Entanglement',
    title: 'Bell State, Entanglement and the CHSH Game',
    estimate: '25 to 35 min',
    summary:
      'Link two qubits so tightly that measuring one instantly tells you the other. A Hadamard plus a CNOT turns |00\\rangle into the Bell state (|00\\rangle + |11\\rangle)/\\sqrt{2}, where the qubits always agree. Then you will play the CHSH game and use these links to beat a score that no normal (classical) strategy can reach. This is the experiment that shows entanglement is real.',
    concepts: ['Entanglement', 'Bell states', 'Correlation', 'CHSH inequality'],
    objectives: [
      'Make the Bell state (|00\\rangle + |11\\rangle)/\\sqrt{2} with a Hadamard and a CNOT.',
      'Measure many times and see only 00 and 11, so the two qubits always agree.',
      'Make the other Bell states and see correlated and anti-correlated links.',
      'Run the CHSH test and get a score above the classical limit of 2.',
    ],
    steps: [
      {
        title: 'Link the two qubits',
        body:
          'Put q0 in superposition with a Hadamard, then use a CNOT with q0 as control and q1 as target. This makes (|00\\rangle + |11\\rangle)/\\sqrt{2}. The qubits are now entangled: neither has a value of its own, but they are locked together.',
      },
      {
        title: 'See the correlation',
        body:
          'Measure both qubits many times. You only ever get 00 or 11, each about half the time. You never see 01 or 10. Measuring one qubit tells you the other right away, even though each single result is random.',
      },
      {
        title: 'Try the whole Bell family',
        body:
          'Add an X or a Z gate to make the other three Bell states. Some are correlated (00 and 11) and some are anti-correlated (01 and 10). All four are fully entangled.',
      },
      {
        title: 'Beat the classical limit',
        body:
          'In the CHSH game, two players measure their shared qubits along angles they pick. Any classical plan scores at most 2. With entanglement you can reach about 2.83 (the Tsirelson bound). Going past 2 proves the link is truly quantum.',
      },
    ],
    codeTrack: [
      {
        title: 'Build the Bell pair',
        goal: 'Entangle two qubits: Hadamard on q0, then a CNOT from q0 to q1. Measure and you should see only 00 and 11.',
        hint: 'qc.h(0) then qc.cx(0, 1), then qc.measure([0, 1], [0, 1]).',
        code: `# Step 1: make a Bell pair
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

qc = QuantumCircuit(2, 2)
qc.h(0)

# TODO: add a CNOT with q0 as control and q1 as target
# qc.cx(?, ?)

qc.measure([0, 1], [0, 1])

counts = AerSimulator().run(qc, shots=1024).result().get_counts()
print("Counts:", counts)
`,
        solution: `# Step 1: make a Bell pair
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

qc = QuantumCircuit(2, 2)
qc.h(0)

qc.cx(0, 1)   # CNOT links q1 to q0, creating entanglement

qc.measure([0, 1], [0, 1])

counts = AerSimulator().run(qc, shots=1024).result().get_counts()
print("Counts:", counts)
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/\.cx\s*\(/.test(code)) return { pass: false, message: 'Add the CNOT: qc.cx(0, 1).' }
          const has00 = /['"]00['"]/.test(stdout)
          const has11 = /['"]11['"]/.test(stdout)
          const hasSplit = /['"]01['"]/.test(stdout) || /['"]10['"]/.test(stdout)
          if (!has00 || !has11 || hasSplit) {
            return { pass: false, message: 'You should see only 00 and 11. Check the H and CNOT.' }
          }
          return { pass: true, message: 'Entangled. The two qubits always agree.' }
        },
      },
      {
        title: 'Flip to an anti-correlated state',
        goal: 'Add an X gate on q1 after the CNOT to make the state where the qubits always disagree. You should now see only 01 and 10.',
        hint: 'Put qc.x(1) right after qc.cx(0, 1).',
        code: `# Step 2: an anti-correlated Bell state
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

qc = QuantumCircuit(2, 2)
qc.h(0)
qc.cx(0, 1)

# TODO: flip q1 so the qubits disagree instead of agree
# qc.x(1)

qc.measure([0, 1], [0, 1])

counts = AerSimulator().run(qc, shots=1024).result().get_counts()
print("Counts:", counts)
`,
        solution: `# Step 2: an anti-correlated Bell state
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

qc = QuantumCircuit(2, 2)
qc.h(0)
qc.cx(0, 1)

qc.x(1)   # now the qubits always disagree (Psi+ state)

qc.measure([0, 1], [0, 1])

counts = AerSimulator().run(qc, shots=1024).result().get_counts()
print("Counts:", counts)
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/\.x\s*\(\s*1/.test(code)) return { pass: false, message: 'Add qc.x(1) after the CNOT.' }
          const has01 = /['"]01['"]/.test(stdout)
          const has10 = /['"]10['"]/.test(stdout)
          const hasSame = /['"]00['"]/.test(stdout) || /['"]11['"]/.test(stdout)
          if (!has01 || !has10 || hasSame) {
            return { pass: false, message: 'You should see only 01 and 10 now. Check the X gate.' }
          }
          return { pass: true, message: 'Anti-correlated. The qubits always disagree now.' }
        },
      },
      {
        title: 'Beat the classical limit (CHSH)',
        goal: 'Pick four measurement angles that push the CHSH score above 2. A classical strategy can never beat 2.',
        hint: 'Try a = 0, ap = pi/4, b = pi/8, bp = -pi/8. These are the angles that reach the quantum maximum.',
        code: `# Step 3: the CHSH game
import numpy as np
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

sim = AerSimulator()

def correlate(theta_a, theta_b, shots=4096):
    qc = QuantumCircuit(2, 2)
    qc.h(0)
    qc.cx(0, 1)                 # shared Bell pair
    qc.ry(-2 * theta_a, 0)      # Alice measures along her angle
    qc.ry(-2 * theta_b, 1)      # Bob measures along his angle
    qc.measure([0, 1], [0, 1])
    counts = sim.run(qc, shots=shots).result().get_counts()
    E = 0
    for outcome, n in counts.items():
        a = int(outcome[-1])
        b = int(outcome[-2])
        E += (1 if a == b else -1) * n
    return E / shots

# TODO: choose four angles (in radians) that beat the classical limit of 2
a  = 0
ap = 0
b  = 0
bp = 0

S = correlate(a, b) + correlate(a, bp) + correlate(ap, b) - correlate(ap, bp)
print("CHSH score S =", round(S, 3))
print("Classical limit is 2.0. Quantum can reach about 2.83.")
`,
        solution: `# Step 3: the CHSH game
import numpy as np
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

sim = AerSimulator()

def correlate(theta_a, theta_b, shots=4096):
    qc = QuantumCircuit(2, 2)
    qc.h(0)
    qc.cx(0, 1)                 # shared Bell pair
    qc.ry(-2 * theta_a, 0)      # Alice measures along her angle
    qc.ry(-2 * theta_b, 1)      # Bob measures along his angle
    qc.measure([0, 1], [0, 1])
    counts = sim.run(qc, shots=shots).result().get_counts()
    E = 0
    for outcome, n in counts.items():
        a = int(outcome[-1])
        b = int(outcome[-2])
        E += (1 if a == b else -1) * n
    return E / shots

# The angles that reach the quantum maximum (Tsirelson bound)
a  = 0
ap = np.pi / 4
b  = np.pi / 8
bp = -np.pi / 8

S = correlate(a, b) + correlate(a, bp) + correlate(ap, b) - correlate(ap, bp)
print("CHSH score S =", round(S, 3))
print("Classical limit is 2.0. Quantum can reach about 2.83.")
`,
        validate: ({ stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          const m = stdout.match(/S\s*=\s*(-?[\d.]+)/)
          if (!m) return { pass: false, message: 'Print the CHSH score so it can be checked.' }
          const s = Math.abs(parseFloat(m[1]))
          if (s <= 2.1) return { pass: false, message: `Score is ${m[1]}. Still at or below 2. Change the angles to beat the classical limit.` }
          return { pass: true, message: `Score ${m[1]}. You beat the classical limit. Entanglement is real.` }
        },
      },
    ],
    challenges: [
      'Make all four Bell states and print which outcomes each one gives.',
      'Sweep one CHSH angle and plot the score to find where it peaks.',
      'Add a little noise to the circuit and watch the CHSH score drop back toward 2.',
    ],
    expectedOutput:
      'Step 1 gives only 00 and 11. Step 2 gives only 01 and 10. Step 3 reaches a CHSH score near 2.83, well above the classical limit of 2.',
    paper: {
      cite: 'Bell nonlocality by Brunner, Cavalcanti, Pironio, Scarani and Wehner (2014)',
      arxiv: '1303.2849',
    },
  },

  'grovers-search-unstructured-database': {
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
  },

  'deutsch-jozsa-bernstein-vazirani': {
    slug: 'deutsch-jozsa-bernstein-vazirani',
    level: 'beginner',
    levelLabel: 'Beginner',
    tag: 'Oracles',
    title: 'Deutsch–Jozsa and Bernstein–Vazirani Oracle Algorithms',
    estimate: '30 to 40 min',
    summary:
      'Answer a question about a hidden function in a single query that would take a classical computer many tries. A function is given as a black box (an "oracle"). In Deutsch–Jozsa you decide whether it is constant (same output for every input) or balanced (0 for half the inputs, 1 for the other half) with one quantum query instead of up to 2^{n-1}+1 classical ones. In Bernstein–Vazirani you recover a hidden bit-string s in one query instead of n. The trick behind both is phase kickback: the oracle writes its answer into the phase of a superposition, and a layer of Hadamards turns that phase into an answer you can read.',
    concepts: ['Quantum oracle', 'Phase kickback', 'Quantum parallelism', 'Interference'],
    objectives: [
      'Build the shared setup: inputs in superposition and an output qubit in the |-\\rangle state.',
      'Tell a constant function from a balanced one with a single Deutsch–Jozsa query.',
      'Recover a hidden bit-string s with a single Bernstein–Vazirani query.',
      'Compare the one quantum query against the many queries a classical algorithm needs.',
    ],
    steps: [
      {
        title: 'Set up the oracle workspace',
        body:
          'Use n input qubits plus one output qubit. Put the output qubit into |-\\rangle = (|0\\rangle - |1\\rangle)/\\sqrt{2} with an X then an H, and put the inputs into superposition with Hadamards. Now when the oracle flips the output for some inputs, that flip shows up as a phase on those input states. This is phase kickback.',
      },
      {
        title: 'Deutsch–Jozsa: constant or balanced',
        body:
          'After the oracle, apply Hadamards to the inputs again and measure them. The interference makes the answer crisp: you read all zeros if and only if the function is constant. Any other result means it is balanced. One query settles it, where a classical algorithm might need to check more than half of all 2^{n} inputs.',
      },
      {
        title: 'Bernstein–Vazirani: steal the secret string',
        body:
          'Now the oracle hides a secret string s and computes s·x (the bit-dot-product). The same circuit, measure the inputs after the final Hadamards, hands you s directly in the measurement outcome. One query reveals all n bits at once, instead of the n separate queries a classical attacker would need.',
      },
      {
        title: 'Count the speedup',
        body:
          'Change the secret or the function type and confirm the quantum circuit still answers in exactly one query. Then write down how many queries the classical approach would need (n for Bernstein–Vazirani, up to 2^{n-1}+1 for Deutsch–Jozsa). This is the conceptual blueprint behind the bigger oracle speedups in Grover and Shor.',
      },
    ],
    codeTrack: [
      {
        title: 'Deutsch–Jozsa: test a constant function',
        goal: 'Complete the Deutsch–Jozsa circuit for a constant oracle. A constant function must give the all-zeros outcome.',
        hint: 'After the oracle, apply Hadamards to the input qubits again: qc.h(range(N)).',
        code: `# Step 1: Deutsch-Jozsa with a CONSTANT oracle
# A constant function returns the same value for every input. The DJ circuit
# should then measure all zeros. We build the shared setup and an oracle.
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

N = 3   # number of input qubits

def constant_oracle(qc):
    pass   # f(x) = 0 for every x -> the oracle does nothing

qc = QuantumCircuit(N + 1, N)
qc.x(N)                 # output qubit -> |1>
qc.h(range(N + 1))      # output -> |->, inputs -> superposition
constant_oracle(qc)

# TODO: apply Hadamards to the INPUT qubits again, then measure them
# qc.h(range(N))

qc.measure(range(N), range(N))
counts = AerSimulator().run(qc, shots=1024).result().get_counts()
print("Counts:", counts)
verdict = "constant" if set(counts) == {"0" * N} else "balanced"
print("Verdict:", verdict)
`,
        solution: `# Step 1: Deutsch-Jozsa with a CONSTANT oracle
# A constant function returns the same value for every input. The DJ circuit
# should then measure all zeros. We build the shared setup and an oracle.
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

N = 3   # number of input qubits

def constant_oracle(qc):
    pass   # f(x) = 0 for every x -> the oracle does nothing

qc = QuantumCircuit(N + 1, N)
qc.x(N)                 # output qubit -> |1>
qc.h(range(N + 1))      # output -> |->, inputs -> superposition
constant_oracle(qc)

qc.h(range(N))          # interference step turns phases into an answer

qc.measure(range(N), range(N))
counts = AerSimulator().run(qc, shots=1024).result().get_counts()
print("Counts:", counts)
verdict = "constant" if set(counts) == {"0" * N} else "balanced"
print("Verdict:", verdict)
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/\.h\s*\(\s*range\s*\(\s*N\s*\)/.test(code)) return { pass: false, message: 'Add the interference step: qc.h(range(N)) before measuring.' }
          if (!/Verdict:\s*constant/.test(stdout)) return { pass: false, message: 'A constant oracle should measure all zeros. Check the final Hadamards.' }
          return { pass: true, message: 'All zeros means constant, decided in one query. Now try a balanced function.' }
        },
      },
      {
        title: 'Deutsch–Jozsa: test a balanced function',
        goal: 'Fill in a balanced oracle so the circuit reports "balanced". A CNOT from each input to the output makes the parity function, which is balanced.',
        hint: 'In balanced_oracle, loop over the inputs: for i in range(N): qc.cx(i, N).',
        code: `# Step 2: Deutsch-Jozsa with a BALANCED oracle
# A balanced function returns 0 for half the inputs and 1 for the other half.
# The DJ circuit should then measure something other than all zeros.
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

N = 3

def balanced_oracle(qc):
    # TODO: CNOT from every input qubit onto the output qubit (qubit N).
    # This computes the parity of the inputs, which is a balanced function.
    pass

qc = QuantumCircuit(N + 1, N)
qc.x(N)
qc.h(range(N + 1))
balanced_oracle(qc)
qc.h(range(N))
qc.measure(range(N), range(N))
counts = AerSimulator().run(qc, shots=1024).result().get_counts()
print("Counts:", counts)
verdict = "constant" if set(counts) == {"0" * N} else "balanced"
print("Verdict:", verdict)
`,
        solution: `# Step 2: Deutsch-Jozsa with a BALANCED oracle
# A balanced function returns 0 for half the inputs and 1 for the other half.
# The DJ circuit should then measure something other than all zeros.
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

N = 3

def balanced_oracle(qc):
    for i in range(N):
        qc.cx(i, N)   # parity of the inputs -> a balanced function

qc = QuantumCircuit(N + 1, N)
qc.x(N)
qc.h(range(N + 1))
balanced_oracle(qc)
qc.h(range(N))
qc.measure(range(N), range(N))
counts = AerSimulator().run(qc, shots=1024).result().get_counts()
print("Counts:", counts)
verdict = "constant" if set(counts) == {"0" * N} else "balanced"
print("Verdict:", verdict)
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/\.cx\s*\(/.test(code)) return { pass: false, message: 'Add CNOTs in balanced_oracle: qc.cx(i, N).' }
          if (!/Verdict:\s*balanced/.test(stdout)) return { pass: false, message: 'A balanced oracle should NOT measure all zeros. Check the CNOTs.' }
          return { pass: true, message: 'A non-zero outcome means balanced. Same one query, opposite answer.' }
        },
      },
      {
        title: 'Bernstein–Vazirani: recover the secret',
        goal: 'Build the BV oracle for the hidden string so the measurement returns SECRET in a single query.',
        hint: 'For each bit set to "1" in the secret, add a CNOT: qc.cx(i, N). Iterate over reversed(SECRET) so bit i lines up with qubit i.',
        code: `# Step 3: Bernstein-Vazirani recovers a hidden bit-string
# The oracle hides a secret string and computes secret . x. The same DJ-style
# circuit hands you the whole secret in ONE measurement.
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

SECRET = "1011"
N = len(SECRET)

def bv_oracle(qc):
    # TODO: for each '1' bit in SECRET, CNOT that input onto the output (qubit N)
    # for i, b in enumerate(reversed(SECRET)):
    #     if b == "1":
    #         qc.cx(i, N)
    pass

qc = QuantumCircuit(N + 1, N)
qc.x(N)
qc.h(range(N + 1))
bv_oracle(qc)
qc.h(range(N))
qc.measure(range(N), range(N))
counts = AerSimulator().run(qc, shots=1024).result().get_counts()
recovered = max(counts, key=counts.get)
print("Secret was:", SECRET)
print("Recovered: ", recovered)
print("Match:", recovered == SECRET)
`,
        solution: `# Step 3: Bernstein-Vazirani recovers a hidden bit-string
# The oracle hides a secret string and computes secret . x. The same DJ-style
# circuit hands you the whole secret in ONE measurement.
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

SECRET = "1011"
N = len(SECRET)

def bv_oracle(qc):
    for i, b in enumerate(reversed(SECRET)):
        if b == "1":
            qc.cx(i, N)

qc = QuantumCircuit(N + 1, N)
qc.x(N)
qc.h(range(N + 1))
bv_oracle(qc)
qc.h(range(N))
qc.measure(range(N), range(N))
counts = AerSimulator().run(qc, shots=1024).result().get_counts()
recovered = max(counts, key=counts.get)
print("Secret was:", SECRET)
print("Recovered: ", recovered)
print("Match:", recovered == SECRET)
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/\.cx\s*\(/.test(code)) return { pass: false, message: 'Add CNOTs in bv_oracle for the "1" bits of the secret.' }
          if (!/Match:\s*True/.test(stdout)) return { pass: false, message: 'The recovered string does not match the secret yet. Check the bit/qubit ordering.' }
          return { pass: true, message: 'Secret recovered in a single query. Classically this needs one query per bit.' }
        },
      },
      {
        title: 'Count the speedup',
        goal: 'Recover several different secrets and confirm each takes exactly one quantum query versus n classical queries.',
        hint: 'Wrap the BV circuit in a function and loop over a list of secrets, counting one quantum query each.',
        code: `# Step 4: one query, every time
# Confirm the speedup: each secret is recovered in exactly ONE quantum query,
# while a classical attacker needs one query per bit.
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

def recover(secret):
    n = len(secret)
    qc = QuantumCircuit(n + 1, n)
    qc.x(n)
    qc.h(range(n + 1))
    for i, b in enumerate(reversed(secret)):
        if b == "1":
            qc.cx(i, n)
    qc.h(range(n))
    qc.measure(range(n), range(n))
    counts = AerSimulator().run(qc, shots=512).result().get_counts()
    return max(counts, key=counts.get)

secrets = ["101", "1111", "100110", "0001"]

# TODO: recover each secret and print quantum vs classical query counts
# for s in secrets:
#     got = recover(s)
#     print(f"secret {s}: recovered {got}  ok={got == s}  quantum_queries=1  classical_queries={len(s)}")
`,
        solution: `# Step 4: one query, every time
# Confirm the speedup: each secret is recovered in exactly ONE quantum query,
# while a classical attacker needs one query per bit.
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

def recover(secret):
    n = len(secret)
    qc = QuantumCircuit(n + 1, n)
    qc.x(n)
    qc.h(range(n + 1))
    for i, b in enumerate(reversed(secret)):
        if b == "1":
            qc.cx(i, n)
    qc.h(range(n))
    qc.measure(range(n), range(n))
    counts = AerSimulator().run(qc, shots=512).result().get_counts()
    return max(counts, key=counts.get)

secrets = ["101", "1111", "100110", "0001"]

for s in secrets:
    got = recover(s)
    print(f"secret {s}: recovered {got}  ok={got == s}  quantum_queries=1  classical_queries={len(s)}")
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          const oks = [...stdout.matchAll(/ok=(True|False)/g)].map((m) => m[1])
          if (oks.length < 2) return { pass: false, message: 'Loop over the secrets and print the result for each.' }
          if (oks.some((v) => v !== 'True')) return { pass: false, message: 'At least one secret was not recovered. Check the oracle.' }
          return { pass: true, message: 'Project done. Every secret recovered in one query, no matter how long it is.' }
        },
      },
    ],
    challenges: [
      'Make a balanced oracle that is NOT the parity function and confirm Deutsch–Jozsa still says "balanced".',
      'Grow the Bernstein–Vazirani secret to 8 bits and confirm it is still one query.',
      'Add a constant_oracle that returns 1 for every input (flip the output qubit) and check the verdict is still "constant".',
    ],
    expectedOutput:
      'The constant oracle measures the all-zeros string ("constant"); the balanced oracle measures a non-zero string ("balanced"). Bernstein–Vazirani returns exactly the hidden secret, and every secret is recovered in a single quantum query.',
    paper: {
      cite: 'Quantum Algorithms Revisited by Cleve, Ekert, Macchiavello and Mosca (1998)',
      arxiv: 'quant-ph/9708016',
    },
  },

  'quantum-teleportation-protocol': {
    slug: 'quantum-teleportation-protocol',
    level: 'beginner',
    levelLabel: 'Beginner',
    tag: 'Teleportation',
    title: 'Quantum Teleportation Protocol',
    estimate: '30 to 40 min',
    summary:
      'Move an unknown quantum state from one qubit to another without ever moving the qubit itself, and without copying it. Alice has a mystery state on q0. She shares a Bell pair with Bob (q1 and q2). She does a joint measurement on her two qubits, gets two classical bits, and sends them to Bob over an ordinary channel. Bob applies a correction picked by those two bits and his qubit q2 becomes the exact state Alice started with. The original is destroyed in the process, which is the no-cloning theorem in action. This is the backbone of quantum networks and repeaters.',
    concepts: ['Entanglement as a resource', 'Bell measurement', 'Classical communication', 'No-cloning theorem'],
    objectives: [
      'Prepare an unknown state on q0 and share a Bell pair across q1 and q2.',
      'Perform the Bell-basis measurement on Alice’s two qubits to get two classical bits.',
      'Apply the X / Z corrections on Bob’s qubit conditioned on those two bits.',
      'Verify Bob’s qubit holds the original state, while Alice’s qubits no longer do.',
    ],
    steps: [
      {
        title: 'Set up the players',
        body:
          'Put the state to teleport on q0 (here a rotation \\text{RY}(\\theta) so it is a genuine superposition). Then build the Bell pair on q1 and q2 with a Hadamard on q1 and a CNOT from q1 to q2. q1 stays with Alice, q2 goes to Bob. The entangled pair is the resource that makes teleportation possible.',
      },
      {
        title: 'Alice measures in the Bell basis',
        body:
          'Alice entangles her mystery qubit q0 with her half of the pair using a CNOT from q0 to q1, then a Hadamard on q0. Measuring q0 and q1 now gives her two classical bits. These bits look completely random and reveal nothing about the state, which is why teleportation does not violate no-cloning.',
      },
      {
        title: 'Bob applies the correction',
        body:
          'Alice sends her two bits to Bob. Depending on them, Bob applies an X (if the q1 bit is 1) and/or a Z (if the q0 bit is 1) to q2. After the correction, q2 is exactly the state Alice started with. Without the classical bits Bob cannot finish, so nothing travels faster than light.',
      },
      {
        title: 'Check it worked',
        body:
          'To prove q2 really holds the original state, undo the preparation on q2 (apply \\text{RY}(-\\theta)) and measure it. If teleportation succeeded, q2 always reads 0. Meanwhile q0 has collapsed and no longer carries the state, the original was destroyed, exactly as the no-cloning theorem demands.',
      },
    ],
    codeTrack: [
      {
        title: 'Prepare the state and the Bell pair',
        goal: 'Put the unknown state on q0, then build the Bell pair on q1 and q2 with a Hadamard and a CNOT.',
        hint: 'Bell pair: qc.h(1) then qc.cx(1, 2).',
        code: `# Step 1: the unknown state and the shared Bell pair
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

THETA = 1.0   # the "unknown" state is RY(THETA)|0>

qc = QuantumCircuit(3, 3)
qc.ry(THETA, 0)        # mystery state lives on q0

# TODO: make a Bell pair on q1 and q2 (Hadamard on q1, then CNOT q1->q2)
# qc.h(1)
# qc.cx(1, 2)

probs = Statevector(qc).probabilities([2])
print(f"q2 before teleport: P(0)={probs[0]:.3f}, P(1)={probs[1]:.3f}")
print("(q2 is still half of a plain Bell pair, not the mystery state yet)")
`,
        solution: `# Step 1: the unknown state and the shared Bell pair
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

THETA = 1.0   # the "unknown" state is RY(THETA)|0>

qc = QuantumCircuit(3, 3)
qc.ry(THETA, 0)        # mystery state lives on q0

qc.h(1)                # Bell pair: superpose q1...
qc.cx(1, 2)            # ...and entangle it with q2

probs = Statevector(qc).probabilities([2])
print(f"q2 before teleport: P(0)={probs[0]:.3f}, P(1)={probs[1]:.3f}")
print("(q2 is still half of a plain Bell pair, not the mystery state yet)")
`,
        validate: ({ code, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/\.h\s*\(\s*1/.test(code) || !/\.cx\s*\(\s*1\s*,\s*2/.test(code)) {
            return { pass: false, message: 'Build the Bell pair: qc.h(1) then qc.cx(1, 2).' }
          }
          return { pass: true, message: 'State prepared and Bell pair shared. Now Alice measures.' }
        },
      },
      {
        title: "Alice's Bell measurement",
        goal: 'Entangle q0 with q1 (CNOT q0→q1, then Hadamard on q0) and measure both into two classical bits.',
        hint: 'qc.cx(0, 1), qc.h(0), then qc.measure(0, 0) and qc.measure(1, 1).',
        code: `# Step 2: Alice's Bell-basis measurement
from qiskit import QuantumCircuit

THETA = 1.0

qc = QuantumCircuit(3, 3)
qc.ry(THETA, 0)
qc.h(1)
qc.cx(1, 2)

# TODO: rotate q0,q1 into the Bell basis, then measure them
# qc.cx(0, 1)
# qc.h(0)
# qc.measure(0, 0)
# qc.measure(1, 1)

sent = sum(1 for instr in qc.data if instr.operation.name == "measure")
print("Classical bits Alice will send to Bob:", sent)
print("Gates:", [instr.operation.name for instr in qc.data])
`,
        solution: `# Step 2: Alice's Bell-basis measurement
from qiskit import QuantumCircuit

THETA = 1.0

qc = QuantumCircuit(3, 3)
qc.ry(THETA, 0)
qc.h(1)
qc.cx(1, 2)

qc.cx(0, 1)            # entangle the mystery qubit with Alice's half
qc.h(0)
qc.measure(0, 0)       # two classical bits to send to Bob
qc.measure(1, 1)

sent = sum(1 for instr in qc.data if instr.operation.name == "measure")
print("Classical bits Alice will send to Bob:", sent)
print("Gates:", [instr.operation.name for instr in qc.data])
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/\.cx\s*\(\s*0\s*,\s*1/.test(code) || !/\.h\s*\(\s*0/.test(code)) {
            return { pass: false, message: 'Rotate into the Bell basis: qc.cx(0, 1) then qc.h(0).' }
          }
          if (!/measure/.test(code)) return { pass: false, message: 'Measure q0 and q1 into the two classical bits.' }
          return { pass: true, message: 'Two classical bits are ready. Send them to Bob for the correction.' }
        },
      },
      {
        title: "Bob's conditional correction",
        goal: "Apply Bob's corrections: an X on q2 if classical bit 1 is set, and a Z on q2 if classical bit 0 is set.",
        hint: 'Use dynamic control: with qc.if_test((1, 1)): qc.x(2) and with qc.if_test((0, 1)): qc.z(2).',
        code: `# Step 3: Bob's correction, conditioned on Alice's two bits
from qiskit import QuantumCircuit

THETA = 1.0

qc = QuantumCircuit(3, 3)
qc.ry(THETA, 0)
qc.h(1)
qc.cx(1, 2)
qc.cx(0, 1)
qc.h(0)
qc.measure(0, 0)
qc.measure(1, 1)

# TODO: Bob fixes q2 using the two received bits
# with qc.if_test((1, 1)):   # bit from q1 -> apply X
#     qc.x(2)
# with qc.if_test((0, 1)):   # bit from q0 -> apply Z
#     qc.z(2)

print("Has conditional ops:", any(getattr(instr.operation, "condition", None) or instr.operation.name == "if_else" for instr in qc.data))
print("Gates:", [instr.operation.name for instr in qc.data])
`,
        solution: `# Step 3: Bob's correction, conditioned on Alice's two bits
from qiskit import QuantumCircuit

THETA = 1.0

qc = QuantumCircuit(3, 3)
qc.ry(THETA, 0)
qc.h(1)
qc.cx(1, 2)
qc.cx(0, 1)
qc.h(0)
qc.measure(0, 0)
qc.measure(1, 1)

with qc.if_test((1, 1)):   # bit from q1 -> apply X
    qc.x(2)
with qc.if_test((0, 1)):   # bit from q0 -> apply Z
    qc.z(2)

print("Has conditional ops:", any(getattr(instr.operation, "condition", None) or instr.operation.name == "if_else" for instr in qc.data))
print("Gates:", [instr.operation.name for instr in qc.data])
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/if_test/.test(code)) return { pass: false, message: 'Add the conditional corrections with qc.if_test(...).' }
          if (!/\.x\s*\(\s*2/.test(code) || !/\.z\s*\(\s*2/.test(code)) {
            return { pass: false, message: 'Bob needs both an X and a Z correction on q2.' }
          }
          if (!/Has conditional ops:\s*True/.test(stdout)) return { pass: false, message: 'The corrections are not conditioned on the bits yet.' }
          return { pass: true, message: 'Bob can now reconstruct the state. One step left: prove it.' }
        },
      },
      {
        title: 'Verify the teleportation',
        goal: "Undo the preparation on q2 (RY(-THETA)) and measure it. If teleportation worked, q2 always reads 0.",
        hint: 'Add qc.ry(-THETA, 2) then qc.measure(2, 2). Check that the leftmost result bit is always 0.',
        code: `# Step 4: prove q2 holds the original state
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

THETA = 1.0

qc = QuantumCircuit(3, 3)
qc.ry(THETA, 0)
qc.h(1)
qc.cx(1, 2)
qc.cx(0, 1)
qc.h(0)
qc.measure(0, 0)
qc.measure(1, 1)
with qc.if_test((1, 1)):
    qc.x(2)
with qc.if_test((0, 1)):
    qc.z(2)

# TODO: un-prepare q2 and measure it; a perfect teleport always gives 0
# qc.ry(-THETA, 2)
# qc.measure(2, 2)

counts = AerSimulator().run(qc, shots=2048).result().get_counts()
# the result string is c2 c1 c0; c2 (leftmost) is Bob's qubit
q2_zero = sum(n for s, n in counts.items() if s[0] == "0")
print(f"q2 reads 0 in {q2_zero}/2048 shots ({q2_zero/2048*100:.1f}%)")
`,
        solution: `# Step 4: prove q2 holds the original state
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

THETA = 1.0

qc = QuantumCircuit(3, 3)
qc.ry(THETA, 0)
qc.h(1)
qc.cx(1, 2)
qc.cx(0, 1)
qc.h(0)
qc.measure(0, 0)
qc.measure(1, 1)
with qc.if_test((1, 1)):
    qc.x(2)
with qc.if_test((0, 1)):
    qc.z(2)

qc.ry(-THETA, 2)       # undo the original preparation on Bob's qubit
qc.measure(2, 2)

counts = AerSimulator().run(qc, shots=2048).result().get_counts()
# the result string is c2 c1 c0; c2 (leftmost) is Bob's qubit
q2_zero = sum(n for s, n in counts.items() if s[0] == "0")
print(f"q2 reads 0 in {q2_zero}/2048 shots ({q2_zero/2048*100:.1f}%)")
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/ry\s*\(\s*-\s*THETA\s*,\s*2/.test(code)) return { pass: false, message: 'Un-prepare q2 with qc.ry(-THETA, 2) before measuring it.' }
          const m = stdout.match(/\(([\d.]+)%\)/)
          if (!m || parseFloat(m[1]) < 99) return { pass: false, message: 'q2 should read 0 essentially 100% of the time. Check the corrections.' }
          return { pass: true, message: 'Project done. The state was teleported perfectly, and the original was destroyed.' }
        },
      },
    ],
    challenges: [
      'Change THETA and confirm q2 still reads 0 every time after un-preparing it.',
      'Teleport a state made with both RY and RZ (a complex amplitude) and verify it the same way.',
      'Remove one of the two corrections and watch the verification probability drop, that bit really mattered.',
    ],
    expectedOutput:
      'After the corrections and un-preparing q2, Bob’s qubit reads 0 in essentially 100% of shots, proving the unknown state arrived intact. Alice’s two measured bits are random and carry no information about the state on their own.',
    paper: {
      cite: 'Advances in Quantum Teleportation by Pirandola, Eisert, Weedbrook, Furusawa and Braunstein (2015)',
      arxiv: '1505.07831',
    },
  },

  'bb84-quantum-key-distribution': {
    slug: 'bb84-quantum-key-distribution',
    level: 'beginner',
    levelLabel: 'Beginner',
    tag: 'Cryptography',
    title: 'BB84 Quantum Key Distribution Simulation',
    estimate: '35 to 45 min',
    summary:
      'Share a secret key over an open channel and detect any eavesdropper trying to listen. In BB84, Alice sends qubits encoded in random bases (rectilinear or diagonal). Bob measures each in a random basis. Afterwards they publicly compare which bases they used and keep only the bits where the bases matched, that shared list is the key. The magic is security: because measuring a qubit in the wrong basis disturbs it (no-cloning), an eavesdropper who intercepts and re-sends inevitably introduces errors. Alice and Bob spot those errors and know they are being watched.',
    concepts: ['No-cloning theorem', 'Conjugate bases', 'Basis sifting', 'Eavesdropper detection'],
    objectives: [
      'Encode a bit in a chosen basis and measure it, seeing matching bases agree and mismatched bases go random.',
      'Run full BB84 with no eavesdropper and sift a shared key with a near-zero error rate.',
      'Add an intercept-resend eavesdropper and watch the error rate (QBER) jump toward 25%.',
      'Use the measured QBER to decide whether the channel is safe or compromised.',
    ],
    steps: [
      {
        title: 'One qubit, two bases',
        body:
          'A bit can be sent in the rectilinear basis (|0\\rangle, |1\\rangle) or the diagonal basis (|+\\rangle, |-\\rangle), chosen by whether you apply a Hadamard. If Bob measures in the same basis Alice used, he gets her bit for sure. If he picks the wrong basis, his result is a 50/50 coin flip and tells him nothing reliable.',
      },
      {
        title: 'Send many, then sift',
        body:
          'Alice sends a long stream of random bits in random bases; Bob measures each in his own random basis. They then announce their bases (not the bits) and keep only the positions where the bases matched, about half. Those kept bits form the raw key, and with no eavesdropper they agree almost perfectly.',
      },
      {
        title: 'Let Eve listen',
        body:
          'An eavesdropper, Eve, intercepts each qubit, measures it in a random basis, and re-sends what she got. Whenever she guesses the basis wrong (half the time) she disturbs the qubit. On the sifted key this shows up as errors in about 25% of the bits, the unavoidable price of measuring an unknown quantum state.',
      },
      {
        title: 'Detect the spy',
        body:
          'Alice and Bob sacrifice a random sample of their sifted key and compare it openly. A near-zero error rate means the channel is clean and they keep the rest as a secret key. An error rate near 25% means someone is listening, so they throw the key away. Security comes from physics, not from assuming the attacker is weak.',
      },
    ],
    codeTrack: [
      {
        title: 'Encode and measure one bit',
        goal: 'Send a bit in a basis and measure it. With matching bases Bob recovers the bit exactly.',
        hint: 'Diagonal basis = apply a Hadamard. To prep: X if bit==1, then H if basis is diagonal. To measure: H first if measuring in the diagonal basis.',
        code: `# Step 1: prepare and measure a single qubit in a chosen basis
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

sim = AerSimulator()

def send_and_measure(bit, alice_basis, bob_basis):
    qc = QuantumCircuit(1, 1)
    if bit == 1:
        qc.x(0)
    if alice_basis == "X":      # diagonal basis -> Hadamard
        qc.h(0)
    # TODO: Bob measures in his basis. If bob_basis == "X", apply H before measuring.
    # if bob_basis == "X":
    #     qc.h(0)
    qc.measure(0, 0)
    counts = sim.run(qc, shots=1).result().get_counts()
    return int(max(counts, key=counts.get))

# matching bases: Bob always recovers the bit
print("match  (bit 1, X/X):", send_and_measure(1, "X", "X"))
print("match  (bit 0, Z/Z):", send_and_measure(0, "Z", "Z"))
`,
        solution: `# Step 1: prepare and measure a single qubit in a chosen basis
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

sim = AerSimulator()

def send_and_measure(bit, alice_basis, bob_basis):
    qc = QuantumCircuit(1, 1)
    if bit == 1:
        qc.x(0)
    if alice_basis == "X":      # diagonal basis -> Hadamard
        qc.h(0)
    if bob_basis == "X":        # measure in the diagonal basis
        qc.h(0)
    qc.measure(0, 0)
    counts = sim.run(qc, shots=1).result().get_counts()
    return int(max(counts, key=counts.get))

# matching bases: Bob always recovers the bit
print("match  (bit 1, X/X):", send_and_measure(1, "X", "X"))
print("match  (bit 0, Z/Z):", send_and_measure(0, "Z", "Z"))
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/if\s+bob_basis\s*==\s*["']X["']/.test(code)) return { pass: false, message: 'Let Bob measure in his basis: apply H when bob_basis == "X".' }
          if (!/match\s+\(bit 1, X\/X\):\s*1/.test(stdout) || !/match\s+\(bit 0, Z\/Z\):\s*0/.test(stdout)) {
            return { pass: false, message: 'With matching bases Bob should recover the exact bit (1 then 0).' }
          }
          return { pass: true, message: 'Matching bases agree perfectly. Now run the full protocol.' }
        },
      },
      {
        title: 'Run BB84 and sift the key',
        goal: 'Send many bits in random bases, keep only positions where the bases matched, and confirm the error rate is essentially zero.',
        hint: 'Build the sifted key by keeping indices where alice_bases[i] == bob_bases[i], then compare Alice’s and Bob’s sifted bits.',
        code: `# Step 2: full BB84 with no eavesdropper
import numpy as np
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

rng = np.random.default_rng(0)
sim = AerSimulator()
N = 200
bases = ["Z", "X"]

a_bits  = rng.integers(0, 2, N)
a_bases = rng.choice(bases, N)
b_bases = rng.choice(bases, N)

def transmit(bit, ab, bb):
    qc = QuantumCircuit(1, 1)
    if bit == 1: qc.x(0)
    if ab == "X": qc.h(0)
    if bb == "X": qc.h(0)
    qc.measure(0, 0)
    return int(max(sim.run(qc, shots=1).result().get_counts()))

b_results = [transmit(a_bits[i], a_bases[i], b_bases[i]) for i in range(N)]

# TODO: sift -> keep positions where the bases match, then count errors
# key_a = [a_bits[i]   for i in range(N) if a_bases[i] == b_bases[i]]
# key_b = [b_results[i] for i in range(N) if a_bases[i] == b_bases[i]]
# errors = sum(x != y for x, y in zip(key_a, key_b))
# print(f"sifted {len(key_a)} bits, QBER = {errors/len(key_a)*100:.1f}%")
`,
        solution: `# Step 2: full BB84 with no eavesdropper
import numpy as np
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

rng = np.random.default_rng(0)
sim = AerSimulator()
N = 200
bases = ["Z", "X"]

a_bits  = rng.integers(0, 2, N)
a_bases = rng.choice(bases, N)
b_bases = rng.choice(bases, N)

def transmit(bit, ab, bb):
    qc = QuantumCircuit(1, 1)
    if bit == 1: qc.x(0)
    if ab == "X": qc.h(0)
    if bb == "X": qc.h(0)
    qc.measure(0, 0)
    return int(max(sim.run(qc, shots=1).result().get_counts()))

b_results = [transmit(a_bits[i], a_bases[i], b_bases[i]) for i in range(N)]

key_a = [a_bits[i]    for i in range(N) if a_bases[i] == b_bases[i]]
key_b = [b_results[i] for i in range(N) if a_bases[i] == b_bases[i]]
errors = sum(x != y for x, y in zip(key_a, key_b))
print(f"sifted {len(key_a)} bits, QBER = {errors/len(key_a)*100:.1f}%")
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/a_bases\s*\[\s*i\s*\]\s*==\s*b_bases\s*\[\s*i\s*\]/.test(code)) {
            return { pass: false, message: 'Sift by keeping only positions where the bases match.' }
          }
          const m = stdout.match(/QBER\s*=\s*([\d.]+)%/)
          if (!m) return { pass: false, message: 'Print the sifted key length and QBER.' }
          if (parseFloat(m[1]) > 2) return { pass: false, message: `QBER is ${m[1]}%, too high for a clean channel. Check the sifting.` }
          return { pass: true, message: `Clean channel: QBER ${m[1]}%. Now introduce an eavesdropper.` }
        },
      },
      {
        title: 'Add an eavesdropper',
        goal: 'Insert Eve, who intercepts, measures in a random basis, and re-sends. The QBER on the sifted key should jump toward 25%.',
        hint: 'Eve measures the qubit mid-flight (in e_bases[i]) and re-prepares it in that same basis before Bob measures. Use a mid-circuit measure plus if_test to re-prepare.',
        code: `# Step 3: BB84 WITH an intercept-resend eavesdropper
import numpy as np
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

rng = np.random.default_rng(1)
sim = AerSimulator()
N = 300
bases = ["Z", "X"]

a_bits  = rng.integers(0, 2, N)
a_bases = rng.choice(bases, N)
b_bases = rng.choice(bases, N)
e_bases = rng.choice(bases, N)

def transmit(bit, ab, bb, eb, eve):
    qc = QuantumCircuit(1, 2)
    if bit == 1: qc.x(0)
    if ab == "X": qc.h(0)
    if eve:
        if eb == "X": qc.h(0)
        qc.measure(0, 1)            # Eve reads the qubit
        if eb == "X": qc.h(0)       # and re-sends it in her basis
    if bb == "X": qc.h(0)
    qc.measure(0, 0)
    res = max(sim.run(qc, shots=1).result().get_counts())
    return int(res[-1])             # Bob's bit is the last clbit

EVE = True
b_results = [transmit(a_bits[i], a_bases[i], b_bases[i], e_bases[i], EVE) for i in range(N)]

# TODO: sift and compute the QBER, same as before
# key_a = [a_bits[i]    for i in range(N) if a_bases[i] == b_bases[i]]
# key_b = [b_results[i] for i in range(N) if a_bases[i] == b_bases[i]]
# errors = sum(x != y for x, y in zip(key_a, key_b))
# print(f"sifted {len(key_a)} bits, QBER = {errors/len(key_a)*100:.1f}%")
`,
        solution: `# Step 3: BB84 WITH an intercept-resend eavesdropper
import numpy as np
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

rng = np.random.default_rng(1)
sim = AerSimulator()
N = 300
bases = ["Z", "X"]

a_bits  = rng.integers(0, 2, N)
a_bases = rng.choice(bases, N)
b_bases = rng.choice(bases, N)
e_bases = rng.choice(bases, N)

def transmit(bit, ab, bb, eb, eve):
    qc = QuantumCircuit(1, 2)
    if bit == 1: qc.x(0)
    if ab == "X": qc.h(0)
    if eve:
        if eb == "X": qc.h(0)
        qc.measure(0, 1)            # Eve reads the qubit
        if eb == "X": qc.h(0)       # and re-sends it in her basis
    if bb == "X": qc.h(0)
    qc.measure(0, 0)
    res = max(sim.run(qc, shots=1).result().get_counts())
    return int(res[-1])             # Bob's bit is the last clbit

EVE = True
b_results = [transmit(a_bits[i], a_bases[i], b_bases[i], e_bases[i], EVE) for i in range(N)]

key_a = [a_bits[i]    for i in range(N) if a_bases[i] == b_bases[i]]
key_b = [b_results[i] for i in range(N) if a_bases[i] == b_bases[i]]
errors = sum(x != y for x, y in zip(key_a, key_b))
print(f"sifted {len(key_a)} bits, QBER = {errors/len(key_a)*100:.1f}%")
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          const m = stdout.match(/QBER\s*=\s*([\d.]+)%/)
          if (!m) return { pass: false, message: 'Print the QBER after sifting.' }
          if (parseFloat(m[1]) < 12) return { pass: false, message: `QBER is only ${m[1]}%. With Eve intercepting it should climb toward 25%. Make sure EVE is on and re-sending.` }
          return { pass: true, message: `QBER jumped to ${m[1]}%. Eve's measurements disturbed the qubits. One step left.` }
        },
      },
      {
        title: 'Detect the spy with a chart',
        goal: 'Run BB84 both with and without Eve and plot the two QBERs side by side. The threshold around 11% tells you when to abort.',
        hint: 'Wrap the run in a function returning the QBER, call it for eve=False and eve=True, and bar-chart the two values with matplotlib.',
        code: `# Step 4: compare clean vs eavesdropped, and decide
import numpy as np
import matplotlib.pyplot as plt
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

sim = AerSimulator()
bases = ["Z", "X"]

def run_bb84(eve, N=300, seed=2):
    rng = np.random.default_rng(seed)
    a_bits = rng.integers(0, 2, N)
    a_bases = rng.choice(bases, N); b_bases = rng.choice(bases, N); e_bases = rng.choice(bases, N)
    key_a, key_b = [], []
    for i in range(N):
        qc = QuantumCircuit(1, 2)
        if a_bits[i] == 1: qc.x(0)
        if a_bases[i] == "X": qc.h(0)
        if eve:
            if e_bases[i] == "X": qc.h(0)
            qc.measure(0, 1)
            if e_bases[i] == "X": qc.h(0)
        if b_bases[i] == "X": qc.h(0)
        qc.measure(0, 0)
        bob = int(max(sim.run(qc, shots=1).result().get_counts())[-1])
        if a_bases[i] == b_bases[i]:
            key_a.append(int(a_bits[i])); key_b.append(bob)
    errors = sum(x != y for x, y in zip(key_a, key_b))
    return errors / len(key_a) * 100

clean = run_bb84(eve=False)
spied = run_bb84(eve=True)
print(f"QBER clean: {clean:.1f}%   QBER with Eve: {spied:.1f}%")

# TODO: bar-chart the two QBERs and draw the ~11% security threshold
# plt.bar(["No Eve", "With Eve"], [clean, spied], color=["#2dd4bf", "#f87171"])
# plt.axhline(11, ls="--", color="gray", label="abort threshold ~11%")
# plt.ylabel("QBER (%)"); plt.legend(); plt.title("BB84 eavesdropper detection")
`,
        solution: `# Step 4: compare clean vs eavesdropped, and decide
import numpy as np
import matplotlib.pyplot as plt
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

sim = AerSimulator()
bases = ["Z", "X"]

def run_bb84(eve, N=300, seed=2):
    rng = np.random.default_rng(seed)
    a_bits = rng.integers(0, 2, N)
    a_bases = rng.choice(bases, N); b_bases = rng.choice(bases, N); e_bases = rng.choice(bases, N)
    key_a, key_b = [], []
    for i in range(N):
        qc = QuantumCircuit(1, 2)
        if a_bits[i] == 1: qc.x(0)
        if a_bases[i] == "X": qc.h(0)
        if eve:
            if e_bases[i] == "X": qc.h(0)
            qc.measure(0, 1)
            if e_bases[i] == "X": qc.h(0)
        if b_bases[i] == "X": qc.h(0)
        qc.measure(0, 0)
        bob = int(max(sim.run(qc, shots=1).result().get_counts())[-1])
        if a_bases[i] == b_bases[i]:
            key_a.append(int(a_bits[i])); key_b.append(bob)
    errors = sum(x != y for x, y in zip(key_a, key_b))
    return errors / len(key_a) * 100

clean = run_bb84(eve=False)
spied = run_bb84(eve=True)
print(f"QBER clean: {clean:.1f}%   QBER with Eve: {spied:.1f}%")

plt.bar(["No Eve", "With Eve"], [clean, spied], color=["#2dd4bf", "#f87171"])
plt.axhline(11, ls="--", color="gray", label="abort threshold ~11%")
plt.ylabel("QBER (%)"); plt.legend(); plt.title("BB84 eavesdropper detection")
`,
        validate: ({ code, stdout, stderr, imageCount }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/plt\.(bar|axhline)/.test(code)) return { pass: false, message: 'Bar-chart the two QBER values with matplotlib.' }
          if (!imageCount) return { pass: false, message: 'No chart was made. Make sure the plot runs.' }
          return { pass: true, message: 'Project done. You ran BB84 and caught the eavesdropper by the spike in errors.' }
        },
      },
    ],
    challenges: [
      'Sweep the fraction of qubits Eve intercepts from 0 to 100% and plot how the QBER rises.',
      'Add a small amount of channel noise and see how it raises the baseline QBER even without Eve.',
      'After sifting, run a simple parity-check error estimate on a sacrificed sample to decide keep-or-abort automatically.',
    ],
    expectedOutput:
      'With no eavesdropper the sifted-key QBER sits near 0%. With the intercept-resend eavesdropper it climbs to roughly 25%, far above the ~11% security threshold, so Alice and Bob know to discard the key.',
    paper: {
      cite: 'Quantum cryptography: Public key distribution and coin tossing by Bennett and Brassard (1984)',
      arxiv: '2003.06557',
    },
  },

  'qaoa-maxcut-network-partitioning': {
    slug: 'qaoa-maxcut-network-partitioning',
    level: 'intermediate',
    levelLabel: 'Intermediate',
    tag: 'Optimization',
    title: 'QAOA for Max-Cut: Network Partitioning and Logistics',
    summary:
      'Split a network into two groups so that you cut as many connections as possible. This is the Max-Cut problem, and it shows up everywhere: clustering, VLSI layout, and spreading workloads across servers. You will build the Quantum Approximate Optimization Algorithm (QAOA) from scratch: turn the graph into a cost Hamiltonian, alternate a cost layer U_C(\\gamma) with a mixer layer U_B(\\beta), and tune the angles with a classical optimizer until the quantum state concentrates on the best cut. Everything depends on the graph you choose, so the Lab lets you draw your own network and watch the answer change.',
    estimate: '40 to 55 min',
    concepts: ['Cost Hamiltonian', 'Mixer Hamiltonian', 'Hybrid optimization', 'p-layer depth trade-off'],
    objectives: [
      'Encode a graph as a cost Hamiltonian C = \\sum_{(i,j)\\in E} \\tfrac{1}{2}(1 - Z_i Z_j) that counts cut edges.',
      'Build one QAOA layer: a cost unitary U_C(\\gamma) of ZZ rotations followed by a mixer U_B(\\beta) of RX rotations.',
      'Run the hybrid loop: a classical optimizer tunes \\gamma and \\beta to maximize the expected cut.',
      'Add more layers (depth p) and measure how the approximation ratio improves.',
    ],
    steps: [
      {
        title: 'Turn the graph into a cost',
        body:
          'A cut assigns every node to group 0 or group 1. An edge is "cut" when its two nodes land in different groups. For edge (i,j) the term \\tfrac{1}{2}(1 - Z_i Z_j) equals 1 when the nodes differ and 0 when they match, so summing over all edges gives the number of cut edges. Maximizing this cost is Max-Cut.',
      },
      {
        title: 'Build one QAOA layer',
        body:
          'Start in the equal superposition of every possible cut (a Hadamard on each qubit). The cost layer U_C(\\gamma) = e^{-i\\gamma C} applies a ZZ rotation on each edge, stamping a phase on good cuts. The mixer U_B(\\beta) = e^{-i\\beta \\sum_k X_k} applies an RX to every qubit and lets those phases turn into amplitude. One cost layer plus one mixer is a single QAOA layer (p = 1).',
      },
      {
        title: 'Tune the angles (the hybrid loop)',
        body:
          'The angles \\gamma and \\beta decide how good the result is. A classical optimizer evaluates the expected cut \\langle C\\rangle for some angles on the quantum computer, then nudges the angles uphill and repeats. This back-and-forth between a classical optimizer and a quantum circuit is what makes QAOA a hybrid algorithm.',
      },
      {
        title: 'Go deeper and sample the answer',
        body:
          'Stacking p layers, each with its own \\gamma_k and \\beta_k, gives the circuit more freedom and pushes the approximation ratio \\langle C\\rangle / C_{\\max} toward 1. Once the angles are tuned, measure many times: the most frequent bitstring is your proposed partition. Plot the histogram and the best cut should dominate.',
      },
    ],
    codeTrack: [
      {
        title: 'Define the graph and its Max-Cut',
        goal: 'Build the graph, write the cut-counting cost, and brute-force the true Max-Cut so you have something to compare QAOA against.',
        hint: 'For a bitstring assignment, an edge (i, j) is cut when assignment[i] != assignment[j].',
        code: `# Step 1: the graph and a brute-force Max-Cut
# Each node goes to group 0 or 1. An edge is "cut" when its two endpoints
# land in different groups. Max-Cut wants the assignment that cuts the most.
from itertools import product

N = 5
EDGES = [(0, 1), (1, 2), (2, 3), (3, 4), (0, 4)]   # a 5-node ring

def cut_value(bits):
    # bits[k] is the group (0 or 1) of node k
    return sum(1 for i, j in EDGES if bits[i] != bits[j])

# TODO: brute-force the best cut over all 2**N assignments
# best = max(cut_value(b) for b in product([0, 1], repeat=N))
best = 0

print("Edges:", len(EDGES))
print("Best possible cut (brute force):", best)
`,
        solution: `# Step 1: the graph and a brute-force Max-Cut
# Each node goes to group 0 or 1. An edge is "cut" when its two endpoints
# land in different groups. Max-Cut wants the assignment that cuts the most.
from itertools import product

N = 5
EDGES = [(0, 1), (1, 2), (2, 3), (3, 4), (0, 4)]   # a 5-node ring

def cut_value(bits):
    return sum(1 for i, j in EDGES if bits[i] != bits[j])

best = max(cut_value(b) for b in product([0, 1], repeat=N))

print("Edges:", len(EDGES))
print("Best possible cut (brute force):", best)
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/product\s*\(/.test(code)) return { pass: false, message: 'Brute-force the best cut over all assignments with product([0, 1], repeat=N).' }
          const m = stdout.match(/brute force\):\s*(\d+)/)
          if (!m || Number(m[1]) < 1) return { pass: false, message: 'Best cut should be a positive number. Check cut_value.' }
          return { pass: true, message: `True Max-Cut is ${m[1]}. Now build the QAOA circuit to find it.` }
        },
      },
      {
        title: 'Build one QAOA layer',
        goal: 'Construct a p = 1 QAOA circuit: Hadamards, a cost layer of ZZ rotations on every edge, then a mixer of RX rotations. Print the expected cut.',
        hint: 'Cost: for i, j in EDGES: qc.rzz(2*gamma, i, j). Mixer: qc.rx(2*beta, q) for every qubit.',
        code: `# Step 2: one QAOA layer (cost + mixer)
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

N = 5
EDGES = [(0, 1), (1, 2), (2, 3), (3, 4), (0, 4)]

def cut_value(bitstring):
    bits = [int(c) for c in bitstring[::-1]]   # Qiskit is little-endian
    return sum(1 for i, j in EDGES if bits[i] != bits[j])

def qaoa_circuit(gamma, beta):
    qc = QuantumCircuit(N)
    qc.h(range(N))                       # equal superposition of all cuts
    # TODO: cost layer -> a ZZ rotation on every edge
    # for i, j in EDGES:
    #     qc.rzz(2 * gamma, i, j)
    # TODO: mixer layer -> an RX on every qubit
    # for q in range(N):
    #     qc.rx(2 * beta, q)
    return qc

def expected_cut(gamma, beta):
    probs = Statevector(qaoa_circuit(gamma, beta)).probabilities_dict()
    return sum(p * cut_value(b) for b, p in probs.items())

print("Expected cut at (gamma=0.8, beta=0.5):", round(expected_cut(0.8, 0.5), 3))
`,
        solution: `# Step 2: one QAOA layer (cost + mixer)
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

N = 5
EDGES = [(0, 1), (1, 2), (2, 3), (3, 4), (0, 4)]

def cut_value(bitstring):
    bits = [int(c) for c in bitstring[::-1]]
    return sum(1 for i, j in EDGES if bits[i] != bits[j])

def qaoa_circuit(gamma, beta):
    qc = QuantumCircuit(N)
    qc.h(range(N))
    for i, j in EDGES:
        qc.rzz(2 * gamma, i, j)          # cost: phase on cut edges
    for q in range(N):
        qc.rx(2 * beta, q)               # mixer: spread amplitude
    return qc

def expected_cut(gamma, beta):
    probs = Statevector(qaoa_circuit(gamma, beta)).probabilities_dict()
    return sum(p * cut_value(b) for b, p in probs.items())

print("Expected cut at (gamma=0.8, beta=0.5):", round(expected_cut(0.8, 0.5), 3))
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/\.rzz\s*\(/.test(code)) return { pass: false, message: 'Add the cost layer: qc.rzz(2*gamma, i, j) for every edge.' }
          if (!/\.rx\s*\(/.test(code)) return { pass: false, message: 'Add the mixer layer: qc.rx(2*beta, q) for every qubit.' }
          const m = stdout.match(/Expected cut.*:\s*([\d.]+)/)
          if (!m || parseFloat(m[1]) <= 0) return { pass: false, message: 'Expected cut should be positive. Check the cost and mixer layers.' }
          return { pass: true, message: `One layer gives an expected cut of ${m[1]}. Now tune the angles to push it up.` }
        },
      },
      {
        title: 'Tune the angles to maximize the cut',
        goal: 'Search over gamma and beta to find the angles that give the largest expected cut. Print the best expected cut you reach.',
        hint: 'A grid search works: loop gamma over np.linspace(0, 2*pi, 30) and beta over np.linspace(0, pi, 30), keep the best.',
        code: `# Step 3: the hybrid loop -- tune gamma and beta
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

N = 5
EDGES = [(0, 1), (1, 2), (2, 3), (3, 4), (0, 4)]

def cut_value(bitstring):
    bits = [int(c) for c in bitstring[::-1]]
    return sum(1 for i, j in EDGES if bits[i] != bits[j])

def qaoa_circuit(gamma, beta):
    qc = QuantumCircuit(N)
    qc.h(range(N))
    for i, j in EDGES:
        qc.rzz(2 * gamma, i, j)
    for q in range(N):
        qc.rx(2 * beta, q)
    return qc

def expected_cut(gamma, beta):
    probs = Statevector(qaoa_circuit(gamma, beta)).probabilities_dict()
    return sum(p * cut_value(b) for b, p in probs.items())

best_cut, best_angles = 0.0, (0.0, 0.0)
# TODO: grid-search gamma in [0, 2pi] and beta in [0, pi], keep the best
# for gamma in np.linspace(0, 2*np.pi, 30):
#     for beta in np.linspace(0, np.pi, 30):
#         val = expected_cut(gamma, beta)
#         if val > best_cut:
#             best_cut, best_angles = val, (gamma, beta)

print("Best expected cut:", round(best_cut, 3))
print("Best angles (gamma, beta):", tuple(round(a, 3) for a in best_angles))
`,
        solution: `# Step 3: the hybrid loop -- tune gamma and beta
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

N = 5
EDGES = [(0, 1), (1, 2), (2, 3), (3, 4), (0, 4)]

def cut_value(bitstring):
    bits = [int(c) for c in bitstring[::-1]]
    return sum(1 for i, j in EDGES if bits[i] != bits[j])

def qaoa_circuit(gamma, beta):
    qc = QuantumCircuit(N)
    qc.h(range(N))
    for i, j in EDGES:
        qc.rzz(2 * gamma, i, j)
    for q in range(N):
        qc.rx(2 * beta, q)
    return qc

def expected_cut(gamma, beta):
    probs = Statevector(qaoa_circuit(gamma, beta)).probabilities_dict()
    return sum(p * cut_value(b) for b, p in probs.items())

best_cut, best_angles = 0.0, (0.0, 0.0)
for gamma in np.linspace(0, 2 * np.pi, 30):
    for beta in np.linspace(0, np.pi, 30):
        val = expected_cut(gamma, beta)
        if val > best_cut:
            best_cut, best_angles = val, (gamma, beta)

print("Best expected cut:", round(best_cut, 3))
print("Best angles (gamma, beta):", tuple(round(a, 3) for a in best_angles))
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/linspace/.test(code)) return { pass: false, message: 'Grid-search the angles with np.linspace over gamma and beta.' }
          const m = stdout.match(/Best expected cut:\s*([\d.]+)/)
          if (!m || parseFloat(m[1]) < 3) return { pass: false, message: 'The tuned cut should beat 3 for this 5-ring. Widen the search range.' }
          return { pass: true, message: `Tuned to an expected cut of ${m[1]}. Now sample the partition and chart it.` }
        },
      },
      {
        title: 'Sample the partition and chart it',
        goal: 'Run the tuned circuit with measurements, find the most common bitstring (the proposed partition), and plot the histogram.',
        hint: 'Add qc.measure_all(), run on AerSimulator with shots, then plot_histogram(counts).',
        code: `# Step 4: measure the answer and chart it
import numpy as np
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator
from qiskit.visualization import plot_histogram
import matplotlib.pyplot as plt

N = 5
EDGES = [(0, 1), (1, 2), (2, 3), (3, 4), (0, 4)]
GAMMA, BETA = 0.79, 0.39   # good angles from the tuning step

def cut_value(bitstring):
    bits = [int(c) for c in bitstring[::-1]]
    return sum(1 for i, j in EDGES if bits[i] != bits[j])

qc = QuantumCircuit(N)
qc.h(range(N))
for i, j in EDGES:
    qc.rzz(2 * GAMMA, i, j)
for q in range(N):
    qc.rx(2 * BETA, q)
qc.measure_all()

counts = AerSimulator().run(qc, shots=2048).result().get_counts()
best_bits = max(counts, key=counts.get)
print("Most common partition:", best_bits, "-> cuts", cut_value(best_bits), "edges")

# TODO: chart the result
# plot_histogram(counts, title="QAOA Max-Cut outcomes")
`,
        solution: `# Step 4: measure the answer and chart it
import numpy as np
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator
from qiskit.visualization import plot_histogram
import matplotlib.pyplot as plt

N = 5
EDGES = [(0, 1), (1, 2), (2, 3), (3, 4), (0, 4)]
GAMMA, BETA = 0.79, 0.39

def cut_value(bitstring):
    bits = [int(c) for c in bitstring[::-1]]
    return sum(1 for i, j in EDGES if bits[i] != bits[j])

qc = QuantumCircuit(N)
qc.h(range(N))
for i, j in EDGES:
    qc.rzz(2 * GAMMA, i, j)
for q in range(N):
    qc.rx(2 * BETA, q)
qc.measure_all()

counts = AerSimulator().run(qc, shots=2048).result().get_counts()
best_bits = max(counts, key=counts.get)
print("Most common partition:", best_bits, "-> cuts", cut_value(best_bits), "edges")

plot_histogram(counts, title="QAOA Max-Cut outcomes")
`,
        validate: ({ code, stderr, imageCount }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/plot_histogram/.test(code)) return { pass: false, message: 'Call plot_histogram(counts) to draw the outcomes.' }
          if (!imageCount) return { pass: false, message: 'No chart was made. Make sure plot_histogram runs.' }
          return { pass: true, message: 'Project done. You built QAOA from scratch and solved Max-Cut on your graph.' }
        },
      },
    ],
    challenges: [
      'Swap in your own graph (try a 6-node graph with a few extra edges) and confirm the tuned cut still tracks the brute-force Max-Cut.',
      'Add a second layer (p = 2) with its own gamma_2 and beta_2 and check the approximation ratio improves.',
      'Replace the grid search with scipy.optimize.minimize (COBYLA) and compare how many evaluations it needs.',
      'Map a real partitioning problem (split 6 servers to minimize cross-talk) onto a graph and solve it.',
    ],
    expectedOutput:
      'For the 5-node ring the true Max-Cut is 4. A tuned p = 1 circuit reaches an expected cut around 3.0 to 3.5, and the measurement histogram is dominated by bitstrings that cut 4 edges (alternating 0/1 around the ring). Adding layers pushes the approximation ratio closer to 1.',
    paper: {
      cite: 'A Quantum Approximate Optimization Algorithm by Farhi, Goldstone and Gutmann (2014)',
      arxiv: '1411.4028',
    },
  },

  'qaoa-logistics-scheduling': {
    slug: 'qaoa-logistics-scheduling',
    level: 'advanced',
    levelLabel: 'Advanced',
    tag: 'Optimization',
    title: 'QAOA for a Real Logistics Problem (Job-Shop Scheduling)',
    estimate: '55 to 75 min',
    summary:
      'Max-Cut is a toy because every bitstring is a valid answer. Real logistics is not: a schedule that runs one job on two machines, or a route that visits a city twice, is simply illegal. Encoding those hard constraints is the entire craft of applied QAOA. You will take a job-shop / load-balancing problem — assign jobs with processing times p_j to machines to minimise the makespan — and turn it into a constrained QUBO. Feasibility comes from a one-hot rule (each job on exactly one machine), and you enforce it not with special gates but with a penalty term \\lambda\\sum_j(\\sum_m x_{j,m}-1)^2 folded straight into the cost. You will reduce the QUBO to an Ising cost Hamiltonian, build the phase-separation and mixer layers, run the hybrid loop, and study the two dials that decide success: circuit depth p and the penalty weight \\lambda. Get \\lambda wrong and QAOA confidently returns garbage; get it right and it concentrates on the optimal schedule.',
    concepts: ['Constrained QUBO / Ising', 'Penalty terms & feasibility', 'QUBO-to-Ising reduction', 'Hybrid outer loop', 'Depth vs quality trade-off'],
    objectives: [
      'Encode job-shop scheduling as a QUBO: a load-balance objective \\sum_m(\\sum_j p_j x_{j,m})^2 plus a one-hot penalty \\lambda\\sum_j(\\sum_m x_{j,m}-1)^2.',
      'Reduce the QUBO to an Ising cost Hamiltonian and realise e^{-i\\gamma C} with RZ and RZZ rotations.',
      'Run multi-layer QAOA with a classical optimizer over \\{\\gamma_k,\\beta_k\\} to minimise the expected cost.',
      'Study feasibility vs the penalty weight \\lambda and solution quality vs the depth p.',
    ],
    steps: [
      {
        title: 'Encode the schedule as a constrained QUBO',
        body:
          'Give each (job, machine) pair a binary variable x_{j,m}: 1 if job j runs on machine m. The load on machine m is L_m=\\sum_j p_j x_{j,m}, and balancing the machines means minimising \\sum_m L_m^2, which is smallest when the work splits evenly. But nothing so far forbids assigning a job to both machines or neither. The fix is a penalty: \\lambda\\sum_j(\\sum_m x_{j,m}-1)^2 is zero exactly when every job is on one machine, and positive otherwise. The total cost f(x)=\\sum_m L_m^2+\\lambda\\sum_j(\\sum_m x_{j,m}-1)^2 is your QUBO — a pure quadratic function of bits.',
      },
      {
        title: 'Reduce QUBO to an Ising cost Hamiltonian',
        body:
          'QAOA phases states by e^{-i\\gamma C}, and C must be a sum of Pauli-Z terms. Substituting x_i=(1-Z_i)/2 turns every linear term a_i x_i and quadratic term b_{ij}x_i x_j into a constant plus single-Z terms (\\propto Z_i) and two-Z terms (\\propto Z_iZ_j). A single-Z coefficient becomes an RZ rotation and a Z_iZ_j coefficient becomes an RZZ rotation, so the whole cost layer is just a set of RZ and RZZ gates with angles proportional to \\gamma.',
      },
      {
        title: 'Run the hybrid loop',
        body:
          'Start in the equal superposition, then alternate the cost layer U_C(\\gamma)=e^{-i\\gamma C} with the mixer U_B(\\beta)=e^{-i\\beta\\sum_k X_k}. A classical optimizer evaluates the expected cost \\langle C\\rangle for the current angles and searches for the angles that minimise it. Because the penalty is baked into C, the optimizer is simultaneously pushing toward feasibility and toward a balanced schedule.',
      },
      {
        title: 'Tune the two dials: depth p and penalty \\lambda',
        body:
          'Two knobs govern the result. Depth p (the number of layers) buys expressivity: more layers can reach a higher-quality, more concentrated solution, at the cost of more parameters and a harder optimization. The penalty weight \\lambda governs feasibility: too small and the lowest-cost states are illegal schedules, too large and the feasible states all look alike so the balance objective is drowned out. The sweet spot is \\lambda just above the largest objective gain any single constraint violation could buy.',
      },
    ],
    codeTrack: [
      {
        title: 'Build the QUBO and brute-force the optimum',
        goal: 'Define a job-shop instance, write the cost f(x) = load-balance objective + one-hot penalty, and brute-force the best feasible makespan so you have a target.',
        hint: 'A variable index is v = 2*j + m for M = 2 machines. A schedule is feasible when every job has exactly one machine bit set.',
        code: `# Step 1: the constrained QUBO for job-shop scheduling
from itertools import product

JOBS = [3, 2, 4]     # processing times p_j
M = 2                # machines (A, B)
LAM = 6.0            # penalty weight lambda
N = len(JOBS) * M    # one binary var x_{j,m} per (job, machine)

def unpack(bits):
    # bits[2*j + m] == 1  <=>  job j runs on machine m
    loads = [0, 0]
    penalty = 0
    for j, p in enumerate(JOBS):
        chosen = bits[2 * j] + bits[2 * j + 1]
        penalty += (chosen - 1) ** 2          # one-hot: 0 iff exactly one machine
        loads[0] += p * bits[2 * j]
        loads[1] += p * bits[2 * j + 1]
    return loads, penalty

def cost(bits):
    loads, penalty = unpack(bits)
    objective = loads[0] ** 2 + loads[1] ** 2  # balance -> minimise
    return objective + LAM * penalty

# TODO: brute-force the best FEASIBLE makespan over all 2**N schedules
# best = min(max(unpack(b)[0]) for b in product([0,1], repeat=N) if unpack(b)[1] == 0)
best = 0

print("qubits:", N, " total work:", sum(JOBS))
print("best feasible makespan (brute force):", best)
`,
        solution: `# Step 1: the constrained QUBO for job-shop scheduling
from itertools import product

JOBS = [3, 2, 4]
M = 2
LAM = 6.0
N = len(JOBS) * M

def unpack(bits):
    loads = [0, 0]
    penalty = 0
    for j, p in enumerate(JOBS):
        chosen = bits[2 * j] + bits[2 * j + 1]
        penalty += (chosen - 1) ** 2
        loads[0] += p * bits[2 * j]
        loads[1] += p * bits[2 * j + 1]
    return loads, penalty

def cost(bits):
    loads, penalty = unpack(bits)
    objective = loads[0] ** 2 + loads[1] ** 2
    return objective + LAM * penalty

best = min(max(unpack(b)[0]) for b in product([0, 1], repeat=N) if unpack(b)[1] == 0)

print("qubits:", N, " total work:", sum(JOBS))
print("best feasible makespan (brute force):", best)
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/product\s*\(/.test(code) || !/penalty/.test(code)) return { pass: false, message: 'Brute-force the best FEASIBLE schedule (penalty == 0) over all assignments.' }
          const m = stdout.match(/makespan[^:]*:\s*(\d+)/)
          if (!m) return { pass: false, message: 'Print the best feasible makespan.' }
          if (Number(m[1]) !== 5) return { pass: false, message: 'For jobs [3,2,4] the balanced optimum is a makespan of 5 (loads 5 and 4). Check unpack/cost.' }
          return { pass: true, message: 'Optimal makespan is 5. Now turn this QUBO into an Ising cost layer.' }
        },
      },
      {
        title: 'Reduce the QUBO to Ising and build one QAOA layer',
        goal: 'Convert f(x) to Ising Z-coefficients, realise the cost layer with RZ/RZZ, add the RX mixer, and evaluate the expected cost of one layer.',
        hint: 'With x_i=(1-Z_i)/2, a linear a_i gives RZ angle 2*gamma*(-a_i/2) and a quadratic b_ij gives RZZ angle 2*gamma*(b_ij/4). Evaluate <C> by summing cost(bits)*prob over the statevector.',
        code: `# Step 2: QUBO -> Ising, then one QAOA layer
import numpy as np
from itertools import product
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

JOBS = [3, 2, 4]; M = 2; LAM = 6.0; N = len(JOBS) * M

def unpack(bits):
    loads = [0, 0]; penalty = 0
    for j, p in enumerate(JOBS):
        penalty += (bits[2*j] + bits[2*j+1] - 1) ** 2
        loads[0] += p * bits[2*j]; loads[1] += p * bits[2*j+1]
    return loads, penalty

def cost(bits):
    loads, penalty = unpack(bits)
    return loads[0]**2 + loads[1]**2 + LAM * penalty

# Build QUBO coefficients: linear[v] and quad[(u,v)] with f = sum linear x + sum quad x x + const
linear = {v: 0.0 for v in range(N)}
quad = {}
def add_quad(u, v, w):
    if u == v: linear[u] += w
    else: quad[(min(u,v), max(u,v))] = quad.get((min(u,v), max(u,v)), 0.0) + w

for m in range(M):                     # objective  (sum_j p_j x_{j,m})^2
    idx = [2*j + m for j in range(len(JOBS))]
    for a in range(len(idx)):
        for b in range(len(idx)):
            add_quad(idx[a], idx[b], JOBS[a] * JOBS[b])
for j in range(len(JOBS)):             # penalty  LAM*(x_{j,0}+x_{j,1}-1)^2
    add_quad(2*j, 2*j, -LAM); add_quad(2*j+1, 2*j+1, -LAM)
    add_quad(2*j, 2*j+1, 2*LAM)

def cost_layer(qc, gamma):
    for v, a in linear.items():
        qc.rz(2 * gamma * (-a / 2), v)              # x=(1-Z)/2  ->  RZ term
    for (u, v), b in quad.items():
        qc.rzz(2 * gamma * (b / 4), u, v)           # x x -> ZZ term

def qaoa(gamma, beta):
    qc = QuantumCircuit(N)
    qc.h(range(N))
    cost_layer(qc, gamma)
    for q in range(N):
        qc.rx(2 * beta, q)                          # mixer
    return qc

def expected_cost(gamma, beta):
    probs = Statevector(qaoa(gamma, beta)).probabilities_dict()
    return sum(p * cost([int(c) for c in b[::-1]]) for b, p in probs.items())

# TODO: print the expected cost of one layer at (gamma=0.03, beta=0.5)
val = 0.0

print("expected cost (p=1):", round(val, 3))
`,
        solution: `# Step 2: QUBO -> Ising, then one QAOA layer
import numpy as np
from itertools import product
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

JOBS = [3, 2, 4]; M = 2; LAM = 6.0; N = len(JOBS) * M

def unpack(bits):
    loads = [0, 0]; penalty = 0
    for j, p in enumerate(JOBS):
        penalty += (bits[2*j] + bits[2*j+1] - 1) ** 2
        loads[0] += p * bits[2*j]; loads[1] += p * bits[2*j+1]
    return loads, penalty

def cost(bits):
    loads, penalty = unpack(bits)
    return loads[0]**2 + loads[1]**2 + LAM * penalty

linear = {v: 0.0 for v in range(N)}
quad = {}
def add_quad(u, v, w):
    if u == v: linear[u] += w
    else: quad[(min(u,v), max(u,v))] = quad.get((min(u,v), max(u,v)), 0.0) + w

for m in range(M):
    idx = [2*j + m for j in range(len(JOBS))]
    for a in range(len(idx)):
        for b in range(len(idx)):
            add_quad(idx[a], idx[b], JOBS[a] * JOBS[b])
for j in range(len(JOBS)):
    add_quad(2*j, 2*j, -LAM); add_quad(2*j+1, 2*j+1, -LAM)
    add_quad(2*j, 2*j+1, 2*LAM)

def cost_layer(qc, gamma):
    for v, a in linear.items():
        qc.rz(2 * gamma * (-a / 2), v)
    for (u, v), b in quad.items():
        qc.rzz(2 * gamma * (b / 4), u, v)

def qaoa(gamma, beta):
    qc = QuantumCircuit(N)
    qc.h(range(N))
    cost_layer(qc, gamma)
    for q in range(N):
        qc.rx(2 * beta, q)
    return qc

def expected_cost(gamma, beta):
    probs = Statevector(qaoa(gamma, beta)).probabilities_dict()
    return sum(p * cost([int(c) for c in b[::-1]]) for b, p in probs.items())

val = expected_cost(0.03, 0.5)

print("expected cost (p=1):", round(val, 3))
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/\.rzz\s*\(/.test(code) || !/\.rz\s*\(/.test(code)) return { pass: false, message: 'Build the cost layer from RZ (linear) and RZZ (quadratic) Ising terms.' }
          if (!/\.rx\s*\(/.test(code)) return { pass: false, message: 'Add the RX mixer on every qubit.' }
          const m = stdout.match(/expected cost[^:]*:\s*([\d.]+)/)
          if (!m || parseFloat(m[1]) <= 0) return { pass: false, message: 'Expected cost should be a positive number. Check expected_cost.' }
          return { pass: true, message: `One layer gives <C> = ${m[1]}. Now let the optimizer minimise it.` }
        },
      },
      {
        title: 'Run the hybrid optimizer',
        goal: 'Search gamma and beta to MINIMISE the expected cost, then report the tuned cost and the probability the schedule is feasible.',
        hint: 'A grid search over gamma in np.linspace(0, 0.3, 30) and beta in np.linspace(0, pi, 30) works. Feasible probability = sum of probs where unpack(bits)[1] == 0.',
        code: `# Step 3: minimise <C> and measure feasibility
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

JOBS = [3, 2, 4]; M = 2; LAM = 6.0; N = len(JOBS) * M

def unpack(bits):
    loads = [0, 0]; penalty = 0
    for j, p in enumerate(JOBS):
        penalty += (bits[2*j] + bits[2*j+1] - 1) ** 2
        loads[0] += p * bits[2*j]; loads[1] += p * bits[2*j+1]
    return loads, penalty

def cost(bits):
    loads, penalty = unpack(bits)
    return loads[0]**2 + loads[1]**2 + LAM * penalty

linear = {v: 0.0 for v in range(N)}; quad = {}
def add_quad(u, v, w):
    if u == v: linear[u] += w
    else: quad[(min(u,v), max(u,v))] = quad.get((min(u,v), max(u,v)), 0.0) + w
for m in range(M):
    idx = [2*j + m for j in range(len(JOBS))]
    for a in range(len(idx)):
        for b in range(len(idx)):
            add_quad(idx[a], idx[b], JOBS[a] * JOBS[b])
for j in range(len(JOBS)):
    add_quad(2*j, 2*j, -LAM); add_quad(2*j+1, 2*j+1, -LAM); add_quad(2*j, 2*j+1, 2*LAM)

def state(gamma, beta):
    qc = QuantumCircuit(N); qc.h(range(N))
    for v, a in linear.items(): qc.rz(2 * gamma * (-a / 2), v)
    for (u, v), b in quad.items(): qc.rzz(2 * gamma * (b / 4), u, v)
    for q in range(N): qc.rx(2 * beta, q)
    return Statevector(qc).probabilities_dict()

def metrics(gamma, beta):
    probs = state(gamma, beta)
    exp_c, feas = 0.0, 0.0
    for b, p in probs.items():
        bits = [int(c) for c in b[::-1]]
        exp_c += p * cost(bits)
        if unpack(bits)[1] == 0: feas += p
    return exp_c, feas

best = (1e9, 0.0, 0.0)
# TODO: grid-search gamma in [0,0.3] and beta in [0,pi]; keep the min expected cost
# for g in np.linspace(0, 0.3, 30):
#     for bt in np.linspace(0, np.pi, 30):
#         c, _ = metrics(g, bt)
#         if c < best[0]: best = (c, g, bt)

c, feas = metrics(best[1], best[2])
print("tuned expected cost:", round(best[0], 3))
print("feasible probability:", round(feas, 3))
`,
        solution: `# Step 3: minimise <C> and measure feasibility
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

JOBS = [3, 2, 4]; M = 2; LAM = 6.0; N = len(JOBS) * M

def unpack(bits):
    loads = [0, 0]; penalty = 0
    for j, p in enumerate(JOBS):
        penalty += (bits[2*j] + bits[2*j+1] - 1) ** 2
        loads[0] += p * bits[2*j]; loads[1] += p * bits[2*j+1]
    return loads, penalty

def cost(bits):
    loads, penalty = unpack(bits)
    return loads[0]**2 + loads[1]**2 + LAM * penalty

linear = {v: 0.0 for v in range(N)}; quad = {}
def add_quad(u, v, w):
    if u == v: linear[u] += w
    else: quad[(min(u,v), max(u,v))] = quad.get((min(u,v), max(u,v)), 0.0) + w
for m in range(M):
    idx = [2*j + m for j in range(len(JOBS))]
    for a in range(len(idx)):
        for b in range(len(idx)):
            add_quad(idx[a], idx[b], JOBS[a] * JOBS[b])
for j in range(len(JOBS)):
    add_quad(2*j, 2*j, -LAM); add_quad(2*j+1, 2*j+1, -LAM); add_quad(2*j, 2*j+1, 2*LAM)

def state(gamma, beta):
    qc = QuantumCircuit(N); qc.h(range(N))
    for v, a in linear.items(): qc.rz(2 * gamma * (-a / 2), v)
    for (u, v), b in quad.items(): qc.rzz(2 * gamma * (b / 4), u, v)
    for q in range(N): qc.rx(2 * beta, q)
    return Statevector(qc).probabilities_dict()

def metrics(gamma, beta):
    probs = state(gamma, beta)
    exp_c, feas = 0.0, 0.0
    for b, p in probs.items():
        bits = [int(c) for c in b[::-1]]
        exp_c += p * cost(bits)
        if unpack(bits)[1] == 0: feas += p
    return exp_c, feas

best = (1e9, 0.0, 0.0)
for g in np.linspace(0, 0.3, 30):
    for bt in np.linspace(0, np.pi, 30):
        c, _ = metrics(g, bt)
        if c < best[0]: best = (c, g, bt)

c, feas = metrics(best[1], best[2])
print("tuned expected cost:", round(best[0], 3))
print("feasible probability:", round(feas, 3))
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/linspace/.test(code)) return { pass: false, message: 'Grid-search the angles with np.linspace over gamma and beta.' }
          const fm = stdout.match(/feasible probability:\s*([\d.]+)/)
          const cm = stdout.match(/tuned expected cost:\s*([\d.]+)/)
          if (!fm || !cm) return { pass: false, message: 'Print both the tuned expected cost and the feasible probability.' }
          if (parseFloat(fm[1]) < 0.4) return { pass: false, message: 'Feasible probability is low — the penalty is not dominating. Confirm LAM is folded into the cost layer.' }
          return { pass: true, message: `Tuned: feasible ${(parseFloat(fm[1]) * 100).toFixed(0)}% of the time. Now sample the schedule and study the dials.` }
        },
      },
      {
        title: 'Sample the schedule and sweep the penalty weight',
        goal: 'Read out the most-likely feasible schedule, then sweep lambda and plot how the feasible probability responds — the core lesson of constrained QAOA.',
        hint: 'Rebuild the cost layer inside a function of LAM, compute feasible probability for a range of lambdas, and plt.plot(lams, feas).',
        code: `# Step 4: read the schedule + sweep the penalty weight
import numpy as np
import matplotlib.pyplot as plt
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

JOBS = [3, 2, 4]; M = 2; N = len(JOBS) * M
GAMMA, BETA = 0.06, 0.79   # good angles from the tuning step

def unpack(bits):
    loads = [0, 0]; penalty = 0
    for j, p in enumerate(JOBS):
        penalty += (bits[2*j] + bits[2*j+1] - 1) ** 2
        loads[0] += p * bits[2*j]; loads[1] += p * bits[2*j+1]
    return loads, penalty

def qubo(LAM):
    linear = {v: 0.0 for v in range(N)}; quad = {}
    def aq(u, v, w):
        if u == v: linear[u] += w
        else: quad[(min(u,v), max(u,v))] = quad.get((min(u,v), max(u,v)), 0.0) + w
    for m in range(M):
        idx = [2*j + m for j in range(len(JOBS))]
        for a in range(len(idx)):
            for b in range(len(idx)):
                aq(idx[a], idx[b], JOBS[a] * JOBS[b])
    for j in range(len(JOBS)):
        aq(2*j, 2*j, -LAM); aq(2*j+1, 2*j+1, -LAM); aq(2*j, 2*j+1, 2*LAM)
    return linear, quad

def probs_for(LAM):
    linear, quad = qubo(LAM)
    qc = QuantumCircuit(N); qc.h(range(N))
    for v, a in linear.items(): qc.rz(2 * GAMMA * (-a / 2), v)
    for (u, v), b in quad.items(): qc.rzz(2 * GAMMA * (b / 4), u, v)
    for q in range(N): qc.rx(2 * BETA, q)
    return Statevector(qc).probabilities_dict()

def feasible_prob(LAM):
    return sum(p for b, p in probs_for(LAM).items()
               if unpack([int(c) for c in b[::-1]])[1] == 0)

# most-likely feasible schedule at a healthy lambda
best_b = max((b for b in probs_for(8.0)), key=lambda b: probs_for(8.0)[b])
loads, _ = unpack([int(c) for c in best_b[::-1]])
print("top schedule loads: A =", loads[0], "h, B =", loads[1], "h -> makespan", max(loads))

# TODO: sweep lambda and plot the feasible probability
# lams = np.linspace(0, 20, 15)
# feas = [feasible_prob(L) for L in lams]
# plt.plot(lams, feas, "o-"); plt.xlabel("penalty weight lambda"); plt.ylabel("feasible probability")
# plt.title("Feasibility vs penalty weight")
`,
        solution: `# Step 4: read the schedule + sweep the penalty weight
import numpy as np
import matplotlib.pyplot as plt
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

JOBS = [3, 2, 4]; M = 2; N = len(JOBS) * M
GAMMA, BETA = 0.06, 0.79

def unpack(bits):
    loads = [0, 0]; penalty = 0
    for j, p in enumerate(JOBS):
        penalty += (bits[2*j] + bits[2*j+1] - 1) ** 2
        loads[0] += p * bits[2*j]; loads[1] += p * bits[2*j+1]
    return loads, penalty

def qubo(LAM):
    linear = {v: 0.0 for v in range(N)}; quad = {}
    def aq(u, v, w):
        if u == v: linear[u] += w
        else: quad[(min(u,v), max(u,v))] = quad.get((min(u,v), max(u,v)), 0.0) + w
    for m in range(M):
        idx = [2*j + m for j in range(len(JOBS))]
        for a in range(len(idx)):
            for b in range(len(idx)):
                aq(idx[a], idx[b], JOBS[a] * JOBS[b])
    for j in range(len(JOBS)):
        aq(2*j, 2*j, -LAM); aq(2*j+1, 2*j+1, -LAM); aq(2*j, 2*j+1, 2*LAM)
    return linear, quad

def probs_for(LAM):
    linear, quad = qubo(LAM)
    qc = QuantumCircuit(N); qc.h(range(N))
    for v, a in linear.items(): qc.rz(2 * GAMMA * (-a / 2), v)
    for (u, v), b in quad.items(): qc.rzz(2 * GAMMA * (b / 4), u, v)
    for q in range(N): qc.rx(2 * BETA, q)
    return Statevector(qc).probabilities_dict()

def feasible_prob(LAM):
    return sum(p for b, p in probs_for(LAM).items()
               if unpack([int(c) for c in b[::-1]])[1] == 0)

pr = probs_for(8.0)
best_b = max(pr, key=pr.get)
loads, _ = unpack([int(c) for c in best_b[::-1]])
print("top schedule loads: A =", loads[0], "h, B =", loads[1], "h -> makespan", max(loads))

lams = np.linspace(0, 20, 15)
feas = [feasible_prob(L) for L in lams]
plt.plot(lams, feas, "o-")
plt.xlabel("penalty weight lambda"); plt.ylabel("feasible probability")
plt.title("Feasibility vs penalty weight")
`,
        validate: ({ code, stdout, stderr, imageCount }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/plt\.plot/.test(code)) return { pass: false, message: 'Plot the feasible probability vs lambda with plt.plot.' }
          if (!imageCount) return { pass: false, message: 'No chart was produced. Make sure the plot renders.' }
          if (!/top schedule loads/.test(stdout)) return { pass: false, message: 'Print the loads of the most-likely feasible schedule.' }
          return { pass: true, message: 'Project complete: you encoded a constrained schedule, solved it with QAOA, and saw feasibility rise with the penalty weight.' }
        },
      },
    ],
    challenges: [
      'Raise the number of machines to M = 3 (three bits per job, index v = 3*j + m) and confirm the one-hot penalty still forces exactly-one-machine schedules.',
      'Replace the grid search with scipy.optimize.minimize (COBYLA) over all 2p angles and compare how depth p = 1, 2, 3 changes the tuned expected cost.',
      'Find the smallest lambda for which the optimal feasible schedule is the global minimum of f(x): it should sit just above the largest objective gain a single constraint violation can buy.',
      'Swap the objective to true makespan minimisation by adding an inequality (slack-variable) constraint L_m <= T and minimising T, and note how many extra qubits the slack bits cost.',
    ],
    expectedOutput:
      'Step 1 reports 6 qubits and a brute-force optimal makespan of 5 (loads 5 and 4) for jobs [3, 2, 4]. Step 2 builds the cost layer from RZ and RZZ gates and prints a positive expected cost. Step 3 tunes the angles to a low expected cost with a feasible probability comfortably above ~0.5. Step 4 prints a top schedule whose loads are 5 and 4 (makespan 5) and produces a chart where the feasible probability starts low at lambda = 0, then rises and saturates as the penalty grows — the depth/penalty trade-off made visible. In the Lab, a too-small lambda leaves most amplitude on infeasible schedules; raising it and re-tuning drives the feasible probability up and lands the top schedule on the optimal makespan.',
    paper: {
      cite: 'A Quantum Approximate Optimization Algorithm by Farhi, Goldstone and Gutmann (2014); constrained encodings follow Lucas, Ising formulations of many NP problems (2014)',
      arxiv: '1411.4028',
    },
  },

  'vqe-ground-state-chemistry': {
    slug: 'vqe-ground-state-chemistry',
    level: 'intermediate',
    levelLabel: 'Intermediate',
    tag: 'Chemistry',
    title: 'VQE for the Ground State of H₂ (Quantum Chemistry)',
    summary:
      'Find the lowest energy of a molecule the way near-term quantum hardware does. In a minimal basis the hydrogen molecule H_2 reduces to a single effective qubit with Hamiltonian H = g_I I + g_Z Z + g_X X, where the X term is the electron correlation. You prepare a tunable ansatz |\\psi(\\theta)\\rangle = R_y(\\theta)|0\\rangle, measure its energy \\langle H\\rangle, and let a classical optimizer push \\theta until the energy bottoms out at the true ground state. The variational principle guarantees your energy can never fall below the real answer, so minimizing it walks you straight to the ground state. The Lab lets you stretch the bond and watch the dissociation curve respond.',
    estimate: '35 to 50 min',
    concepts: ['Variational principle', 'Ansatz (UCC)', 'Pauli Hamiltonian', 'Hybrid optimization', 'Electron correlation'],
    objectives: [
      'Map H_2 to a qubit Hamiltonian H = g_I I + g_Z Z + g_X X and get its exact ground energy by diagonalization.',
      'Prepare a one-parameter ansatz |\\psi(\\theta)\\rangle = R_y(\\theta)|0\\rangle mixing the Hartree-Fock state with its excitation.',
      'Evaluate \\langle\\psi(\\theta)|H|\\psi(\\theta)\\rangle and run a classical optimizer (COBYLA) to minimize it.',
      'Reach chemical accuracy (within 1.6 mHa of exact) and see the correlation energy Hartree-Fock misses.',
    ],
    steps: [
      {
        title: 'From molecule to qubits',
        body:
          'A molecular Hamiltonian, written in a basis of orbitals and mapped to qubits (Jordan-Wigner or Bravyi-Kitaev), becomes a sum of Pauli strings. For minimal-basis H_2 the symmetry reduction collapses it to one qubit: H = g_I I + g_Z Z + g_X X. The ground-state energy is the smallest eigenvalue of this operator — that exact value is the target your VQE must reach.',
      },
      {
        title: 'Build the ansatz',
        body:
          'VQE prepares a parameterized trial state. Here |0\\rangle is the Hartree-Fock state (electrons in the lowest orbital) and |1\\rangle is the double excitation. A single rotation R_y(\\theta) makes |\\psi(\\theta)\\rangle = \\cos(\\theta/2)|0\\rangle + \\sin(\\theta/2)|1\\rangle, letting the optimizer dial in exactly how much excitation to mix in.',
      },
      {
        title: 'The hybrid loop',
        body:
          'A quantum computer evaluates \\langle H\\rangle for the current \\theta; a classical optimizer (COBYLA) reads that energy and proposes a better \\theta. Repeating this loop drives the energy downhill. The variational principle says \\langle H\\rangle \\ge E_0 always, so the minimum you find is an upper bound that closes onto the true ground state.',
      },
      {
        title: 'Read the landscape',
        body:
          'Plot E(\\theta) over a full turn: it is a smooth curve with one minimum. Hartree-Fock sits at \\theta = 0; the VQE minimum sits lower by the correlation energy. The deeper the gap, the more entanglement the ansatz had to add — and at stretched bond lengths that gap grows, which is exactly where Hartree-Fock breaks and VQE keeps working.',
      },
    ],
    codeTrack: [
      {
        title: 'The molecule as a qubit Hamiltonian',
        goal: 'Build the one-qubit H_2 Hamiltonian as a SparsePauliOp and find its exact ground-state energy (the target VQE must reach).',
        hint: 'The exact ground energy is the smallest eigenvalue: np.linalg.eigvalsh(H.to_matrix()).min().',
        code: `# Step 1: the molecule as a qubit Hamiltonian
# Minimal-basis H2 at bond length 0.74 A reduces to ONE effective qubit:
#   H = gI*I + gZ*Z + gX*X
# |0> is the Hartree-Fock state, |1> the double excitation; the X term is the
# electron correlation that couples them. (Coefficients in Hartree.)
import numpy as np
from qiskit.quantum_info import SparsePauliOp

gI, gZ, gX = -0.328717, -0.787967, 0.181289
H = SparsePauliOp.from_list([("I", gI), ("Z", gZ), ("X", gX)])

# TODO: the exact ground energy is the smallest eigenvalue of H's matrix.
# exact = np.linalg.eigvalsh(H.to_matrix()).min()
exact = 0.0

print("Hamiltonian terms:", H.paulis.to_labels())
print("Exact ground-state energy:", round(float(exact), 5), "Ha")
`,
        solution: `# Step 1: the molecule as a qubit Hamiltonian
import numpy as np
from qiskit.quantum_info import SparsePauliOp

gI, gZ, gX = -0.328717, -0.787967, 0.181289
H = SparsePauliOp.from_list([("I", gI), ("Z", gZ), ("X", gX)])

exact = np.linalg.eigvalsh(H.to_matrix()).min()

print("Hamiltonian terms:", H.paulis.to_labels())
print("Exact ground-state energy:", round(float(exact), 5), "Ha")
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/eigvalsh/.test(code)) return { pass: false, message: 'Diagonalize with np.linalg.eigvalsh(H.to_matrix()) and take .min().' }
          const m = stdout.match(/Exact ground-state energy:\s*(-?[\d.]+)/)
          if (!m || Math.abs(parseFloat(m[1]) + 1.13727) > 0.01) {
            return { pass: false, message: 'Exact energy should be about -1.137 Ha. Take the smallest eigenvalue.' }
          }
          return { pass: true, message: `Exact ground state is ${m[1]} Ha. Now build an ansatz to reach it.` }
        },
      },
      {
        title: 'Build the ansatz and measure its energy',
        goal: 'Prepare |psi(theta)> = Ry(theta)|0> and compute its energy <H>. Print the Hartree-Fock energy at theta = 0.',
        hint: 'qc.ry(theta, 0) makes the trial state; Statevector(qc).expectation_value(H).real is its energy.',
        code: `# Step 2: the ansatz and the energy function
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import SparsePauliOp, Statevector

gI, gZ, gX = -0.328717, -0.787967, 0.181289
H = SparsePauliOp.from_list([("I", gI), ("Z", gZ), ("X", gX)])

def ansatz(theta):
    qc = QuantumCircuit(1)
    # TODO: rotate |0> by theta about Y -> cos(theta/2)|0> + sin(theta/2)|1>
    # qc.ry(theta, 0)
    return qc

def energy(theta):
    return float(Statevector(ansatz(theta)).expectation_value(H).real)

print("Energy at theta=0 (Hartree-Fock):", round(energy(0.0), 5))
print("Energy at theta=0.5:", round(energy(0.5), 5))
`,
        solution: `# Step 2: the ansatz and the energy function
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import SparsePauliOp, Statevector

gI, gZ, gX = -0.328717, -0.787967, 0.181289
H = SparsePauliOp.from_list([("I", gI), ("Z", gZ), ("X", gX)])

def ansatz(theta):
    qc = QuantumCircuit(1)
    qc.ry(theta, 0)
    return qc

def energy(theta):
    return float(Statevector(ansatz(theta)).expectation_value(H).real)

print("Energy at theta=0 (Hartree-Fock):", round(energy(0.0), 5))
print("Energy at theta=0.5:", round(energy(0.5), 5))
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/\.ry\s*\(/.test(code)) return { pass: false, message: 'Add the rotation: qc.ry(theta, 0) inside the ansatz.' }
          const m = stdout.match(/Hartree-Fock\):\s*(-?[\d.]+)/)
          if (!m || Math.abs(parseFloat(m[1]) + 1.11668) > 0.01) {
            return { pass: false, message: 'Hartree-Fock energy (theta=0) should be about -1.117 Ha.' }
          }
          return { pass: true, message: `Hartree-Fock energy is ${m[1]} Ha — above the exact ground state. Now optimize theta.` }
        },
      },
      {
        title: 'Run the hybrid optimization loop',
        goal: 'Minimize the energy over theta with a classical optimizer (COBYLA) and print the VQE ground-state energy.',
        hint: 'from scipy.optimize import minimize; minimize(energy, x0=[0.0], method="COBYLA"). The result is in result.fun.',
        code: `# Step 3: the hybrid loop -- a classical optimizer tunes theta
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import SparsePauliOp, Statevector
from scipy.optimize import minimize

gI, gZ, gX = -0.328717, -0.787967, 0.181289
H = SparsePauliOp.from_list([("I", gI), ("Z", gZ), ("X", gX)])

def energy(params):
    qc = QuantumCircuit(1)
    qc.ry(params[0], 0)
    return float(Statevector(qc).expectation_value(H).real)

result = None
# TODO: minimize energy starting from theta=0 with COBYLA
# result = minimize(energy, x0=[0.0], method="COBYLA")

vqe_energy = result.fun if result else energy([0.0])
opt_theta = round(float(result.x[0]), 4) if result else None
print("VQE ground-state energy:", round(float(vqe_energy), 5), "Ha")
print("Optimal theta:", opt_theta)
`,
        solution: `# Step 3: the hybrid loop -- a classical optimizer tunes theta
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import SparsePauliOp, Statevector
from scipy.optimize import minimize

gI, gZ, gX = -0.328717, -0.787967, 0.181289
H = SparsePauliOp.from_list([("I", gI), ("Z", gZ), ("X", gX)])

def energy(params):
    qc = QuantumCircuit(1)
    qc.ry(params[0], 0)
    return float(Statevector(qc).expectation_value(H).real)

result = minimize(energy, x0=[0.0], method="COBYLA")

vqe_energy = result.fun
opt_theta = round(float(result.x[0]), 4)
print("VQE ground-state energy:", round(float(vqe_energy), 5), "Ha")
print("Optimal theta:", opt_theta)
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/minimize/.test(code)) return { pass: false, message: 'Call scipy.optimize.minimize(energy, x0=[0.0], method="COBYLA").' }
          const m = stdout.match(/VQE ground-state energy:\s*(-?[\d.]+)/)
          if (!m || Math.abs(parseFloat(m[1]) + 1.13727) > 0.005) {
            return { pass: false, message: 'VQE should reach about -1.137 Ha. Make sure the optimizer actually runs and you print result.fun.' }
          }
          return { pass: true, message: `VQE converged to ${m[1]} Ha — chemical accuracy. Now chart the landscape.` }
        },
      },
      {
        title: 'Chart the energy landscape',
        goal: 'Plot E(theta) over a full turn and mark the minimum so you can see the variational well.',
        hint: 'Sweep thetas = np.linspace(-np.pi, np.pi, 200), compute energies, then plt.plot(thetas, energies) and scatter the minimum.',
        code: `# Step 4: chart the energy landscape
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import SparsePauliOp, Statevector
import matplotlib.pyplot as plt

gI, gZ, gX = -0.328717, -0.787967, 0.181289
H = SparsePauliOp.from_list([("I", gI), ("Z", gZ), ("X", gX)])

def energy(theta):
    qc = QuantumCircuit(1)
    qc.ry(theta, 0)
    return float(Statevector(qc).expectation_value(H).real)

thetas = np.linspace(-np.pi, np.pi, 200)
energies = [energy(t) for t in thetas]
best = min(range(len(thetas)), key=lambda i: energies[i])

# TODO: plot energies vs thetas, draw the ground-state line, mark the minimum
# plt.figure(figsize=(7, 4))
# plt.plot(thetas, energies, lw=2, label="E(theta)")
# plt.scatter([thetas[best]], [energies[best]], color="red", zorder=5)
# plt.xlabel("theta"); plt.ylabel("energy (Ha)"); plt.legend()

print("Minimum energy on the grid:", round(energies[best], 5), "Ha")
`,
        solution: `# Step 4: chart the energy landscape
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import SparsePauliOp, Statevector
import matplotlib.pyplot as plt

gI, gZ, gX = -0.328717, -0.787967, 0.181289
H = SparsePauliOp.from_list([("I", gI), ("Z", gZ), ("X", gX)])

def energy(theta):
    qc = QuantumCircuit(1)
    qc.ry(theta, 0)
    return float(Statevector(qc).expectation_value(H).real)

thetas = np.linspace(-np.pi, np.pi, 200)
energies = [energy(t) for t in thetas]
best = min(range(len(thetas)), key=lambda i: energies[i])

plt.figure(figsize=(7, 4))
plt.plot(thetas, energies, lw=2, label="E(theta)")
plt.axhline(min(energies), ls="--", color="green", label="ground state")
plt.scatter([thetas[best]], [energies[best]], color="red", zorder=5, label="VQE minimum")
plt.xlabel("ansatz angle theta"); plt.ylabel("energy (Ha)")
plt.title("VQE energy landscape for H2"); plt.legend()

print("Minimum energy on the grid:", round(energies[best], 5), "Ha")
`,
        validate: ({ code, stderr, imageCount }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/plt\./.test(code)) return { pass: false, message: 'Use matplotlib (plt.plot) to draw the landscape.' }
          if (!imageCount) return { pass: false, message: 'No chart was produced. Make sure your plot code runs.' }
          return { pass: true, message: 'Project done. You built a working VQE and found the H2 ground state from scratch.' }
        },
      },
    ],
    challenges: [
      'Sweep the bond length: rebuild H at several R values (use the curve in the Lab as a guide) and plot the VQE energy versus R to trace the dissociation curve.',
      'Swap COBYLA for SPSA or gradient descent and compare how many energy evaluations each optimizer needs.',
      'Add shot noise: estimate <H> by sampling instead of exact statevector, and watch how the minimum gets noisier.',
      'Scale up to the real 2-qubit H2 Hamiltonian (II, IZ, ZI, ZZ, XX terms) with a two-parameter ansatz.',
    ],
    expectedOutput:
      'At the equilibrium bond length 0.74 Å the exact ground energy is -1.1373 Ha and Hartree-Fock gives -1.1167 Ha. The optimizer drives E(\\theta) down to -1.1373 Ha (optimal \\theta \\approx -0.226), recovering the ~21 mHa of correlation energy and reaching chemical accuracy. Stretch the bond and the Hartree-Fock-to-exact gap widens — that growing gap is the correlation only the entangled ansatz captures.',
    paper: {
      cite: 'A variational eigenvalue solver on a photonic quantum processor by Peruzzo et al. (2014)',
      arxiv: '1304.3061',
    },
  },

  'quantum-kernel-svm': {
    slug: 'quantum-kernel-svm',
    level: 'intermediate',
    levelLabel: 'Intermediate',
    tag: 'Machine Learning',
    title: 'Quantum Kernel Methods and the Quantum Support Vector Machine',
    summary:
      'Classify data that no straight line can split, using a quantum computer to measure similarity. A feature map loads each classical point x into a quantum state |\\phi(x)\\rangle, and the quantum kernel k(x, y) = |\\langle\\phi(x)|\\phi(y)\\rangle|^2 measures how much two of those states overlap. Feed that kernel matrix to a support vector machine and it can draw curved decision boundaries a classical linear model cannot. You will build the ZZ feature map by hand, engineer the Havlíček "ad hoc" dataset (whose labels come from a parity measurement on the feature state, so the quantum kernel can separate it by construction while a straight line cannot), estimate the kernel from state overlaps, and train an SVM that reaches near-perfect accuracy where the linear baseline is stuck at a coin flip. The Lab lets you flip between a classical and a quantum kernel and watch the decision regions reshape.',
    estimate: '40 to 55 min',
    concepts: ['Feature map', 'Quantum kernel', 'State overlap (fidelity)', 'Support vector machine', 'Kernel trick'],
    objectives: [
      'Encode a point x into a quantum state with the ZZ feature map (Hadamards, single-qubit and entangling Z-rotations), repeated for depth.',
      'Engineer the Havlíček "ad hoc" dataset whose labels come from a parity measurement on the feature state — separable by the quantum kernel but not by a straight line.',
      'Estimate the quantum kernel k(x, y) = |\\langle\\phi(x)|\\phi(y)\\rangle|^2 from the overlap of two feature states.',
      'Fill the kernel matrix, train a least-squares SVM, and beat the linear baseline (near 100% versus a coin flip).',
    ],
    steps: [
      {
        title: 'Load the point into a quantum state',
        body:
          'A feature map sends a classical point to a quantum state |\\phi(x)\\rangle. The ZZ feature map puts every qubit in superposition with a Hadamard, encodes each coordinate with a single-qubit rotation R_Z(2x_i), then entangles the qubits to encode the cross term (\\pi - x_0)(\\pi - x_1). That cross term is the nonlinear ingredient. Repeating the block a few times (here twice) deepens the map so the resulting kernel is expressive enough to be useful.',
      },
      {
        title: 'Engineer a dataset that needs a quantum kernel',
        body:
          'Not every dataset benefits from a quantum kernel. We build one that does: label each point by a parity measurement on its own feature state, v(x) = \\langle\\phi(x)| Z\\!\\otimes\\!Z |\\phi(x)\\rangle, calling it +1 when v is clearly positive and -1 when clearly negative. This is the Havlíček "ad hoc" construction — separable by the quantum kernel by design, yet an ordinary straight-line classifier stays stuck near 50%.',
      },
      {
        title: 'Measure similarity as a state overlap',
        body:
          'The kernel is just how much two feature states overlap: k(x, y) = |\\langle\\phi(x)|\\phi(y)\\rangle|^2. Identical points map to identical states, so k(x, x) = 1. Points that the feature map pushes apart overlap little, so their kernel is small. On real hardware you estimate this overlap by running one circuit and counting how often it returns to |0\\dots 0\\rangle; here we read it straight from the statevector.',
      },
      {
        title: 'Train the SVM on the kernel matrix',
        body:
          'A support vector machine only ever needs the kernel between points, never the raw coordinates — that is the kernel trick. Fill the train-train kernel matrix K, solve for the model in closed form ((K + \\lambda I)\\,\\alpha = y, a least-squares SVM), and classify a new point by the sign of \\sum_i \\alpha_i\\, k(x, x_i). With the quantum kernel the ad hoc data becomes separable and test accuracy jumps from coin-flip to near perfect.',
      },
    ],
    codeTrack: [
      {
        title: 'Build the quantum feature map',
        goal: 'Complete the ZZ feature map: inside the repeated block, after the single-qubit rotations, entangle the qubits and encode the cross term (pi - x0)(pi - x1).',
        hint: 'The entangling block is qc.cx(0, 1); qc.rz(2 * (np.pi - x[0]) * (np.pi - x[1]), 1); qc.cx(0, 1).',
        code: `# Step 1: the quantum feature map
# A feature map loads a classical point x into a quantum state |phi(x)>. The ZZ
# feature map (repeated REPS times): Hadamards make superposition, R_Z(2*x_i)
# encodes each coordinate, and a CX-RZ-CX block encodes the cross term
# (pi - x0)(pi - x1) -- the entangling, nonlinear ingredient a line cannot see.
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

REPS = 2   # repeating the block deepens the map and enriches the kernel

def feature_map(x):
    qc = QuantumCircuit(2)
    for _ in range(REPS):
        qc.h([0, 1])
        qc.rz(2 * x[0], 0)
        qc.rz(2 * x[1], 1)
        # TODO: entangle and encode the cross term (pi - x0)(pi - x1)
        # qc.cx(0, 1)
        # qc.rz(2 * (np.pi - x[0]) * (np.pi - x[1]), 1)
        # qc.cx(0, 1)
    return qc

x = np.array([0.7, 2.1])
qc = feature_map(x)
print(qc.draw())
print("Circuit depth:", qc.depth())
`,
        solution: `# Step 1: the quantum feature map
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

REPS = 2   # repeating the block deepens the map and enriches the kernel

def feature_map(x):
    qc = QuantumCircuit(2)
    for _ in range(REPS):
        qc.h([0, 1])
        qc.rz(2 * x[0], 0)
        qc.rz(2 * x[1], 1)
        qc.cx(0, 1)
        qc.rz(2 * (np.pi - x[0]) * (np.pi - x[1]), 1)
        qc.cx(0, 1)
    return qc

x = np.array([0.7, 2.1])
qc = feature_map(x)
print(qc.draw())
print("Circuit depth:", qc.depth())
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/\.cx\s*\(/.test(code)) return { pass: false, message: 'Add the entangling block: qc.cx(0, 1) before and after the cross-term rotation.' }
          if (!/np\.pi\s*-\s*x/.test(code)) return { pass: false, message: 'Encode the cross term with qc.rz(2 * (np.pi - x[0]) * (np.pi - x[1]), 1).' }
          const m = stdout.match(/Circuit depth:\s*(\d+)/)
          if (!m || Number(m[1]) < 4) return { pass: false, message: 'The feature map should have several layers. Check the entangling block.' }
          return { pass: true, message: 'Feature map built. Every point now becomes an entangled quantum state.' }
        },
      },
      {
        title: 'Engineer a dataset that needs a quantum kernel',
        goal: 'Label points by a parity measurement on their feature state, then confirm a linear least-squares classifier is stuck near 50% on the result.',
        hint: 'Build A = [x0, x1, 1], solve A w = y with np.linalg.lstsq, then accuracy = mean(sign(A_test @ w) == y_test).',
        code: `# Step 2: engineer a dataset that needs a quantum kernel
# We label each point by a PARITY measurement on its feature state:
#   v(x) = <phi(x)| Z(x)Z |phi(x)>      (the ZZ expectation)
# Points with v > +gap are class +1, v < -gap are class -1. This is the Havlicek
# "ad hoc" dataset: separable by the quantum kernel by construction, but a plain
# straight line still cannot do better than a coin flip.
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector, SparsePauliOp

REPS = 2

def feature_map(x):
    qc = QuantumCircuit(2)
    for _ in range(REPS):
        qc.h([0, 1])
        qc.rz(2 * x[0], 0); qc.rz(2 * x[1], 1)
        qc.cx(0, 1); qc.rz(2 * (np.pi - x[0]) * (np.pi - x[1]), 1); qc.cx(0, 1)
    return qc

PARITY = SparsePauliOp.from_list([("ZZ", 1.0)])   # the Z⊗Z observable

def build_dataset():
    rng = np.random.default_rng(123)
    pos, neg = [], []
    while len(pos) < 20 or len(neg) < 20:
        x = rng.uniform(0, 2 * np.pi, size=2)
        v = Statevector(feature_map(x)).expectation_value(PARITY).real
        if v > 0.3 and len(pos) < 20:
            pos.append(x)
        elif v < -0.3 and len(neg) < 20:
            neg.append(x)
    X = np.array(pos + neg); y = np.array([1] * 20 + [-1] * 20)
    p = rng.permutation(len(X))
    return X[p], y[p]

X, y = build_dataset()
Xtr, ytr, Xte, yte = X[:28], y[:28], X[28:], y[28:]

# TODO: fit a LINEAR least-squares classifier and measure its test accuracy.
# A = np.c_[Xtr, np.ones(len(Xtr))]
# w, *_ = np.linalg.lstsq(A, ytr, rcond=None)
# pred = np.sign(np.c_[Xte, np.ones(len(Xte))] @ w)
# acc = np.mean(pred == yte)
acc = 0.0

print("Dataset:", len(Xtr), "train,", len(Xte), "test")
print(f"Linear classifier test accuracy: {acc*100:.0f}%")
`,
        solution: `# Step 2: engineer a dataset that needs a quantum kernel
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector, SparsePauliOp

REPS = 2

def feature_map(x):
    qc = QuantumCircuit(2)
    for _ in range(REPS):
        qc.h([0, 1])
        qc.rz(2 * x[0], 0); qc.rz(2 * x[1], 1)
        qc.cx(0, 1); qc.rz(2 * (np.pi - x[0]) * (np.pi - x[1]), 1); qc.cx(0, 1)
    return qc

PARITY = SparsePauliOp.from_list([("ZZ", 1.0)])

def build_dataset():
    rng = np.random.default_rng(123)
    pos, neg = [], []
    while len(pos) < 20 or len(neg) < 20:
        x = rng.uniform(0, 2 * np.pi, size=2)
        v = Statevector(feature_map(x)).expectation_value(PARITY).real
        if v > 0.3 and len(pos) < 20:
            pos.append(x)
        elif v < -0.3 and len(neg) < 20:
            neg.append(x)
    X = np.array(pos + neg); y = np.array([1] * 20 + [-1] * 20)
    p = rng.permutation(len(X))
    return X[p], y[p]

X, y = build_dataset()
Xtr, ytr, Xte, yte = X[:28], y[:28], X[28:], y[28:]

A = np.c_[Xtr, np.ones(len(Xtr))]
w, *_ = np.linalg.lstsq(A, ytr, rcond=None)
pred = np.sign(np.c_[Xte, np.ones(len(Xte))] @ w)
acc = np.mean(pred == yte)

print("Dataset:", len(Xtr), "train,", len(Xte), "test")
print(f"Linear classifier test accuracy: {acc*100:.0f}%")
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/lstsq/.test(code)) return { pass: false, message: 'Fit the linear model with np.linalg.lstsq and predict with sign(A_test @ w).' }
          const m = stdout.match(/Linear classifier test accuracy:\s*(\d+)%/)
          if (!m) return { pass: false, message: 'Print the linear classifier accuracy so it can be checked.' }
          if (Number(m[1]) > 80) return { pass: false, message: `Accuracy is ${m[1]}% — a straight line should NOT do this well on the ad hoc data. Check the build_dataset labels.` }
          return { pass: true, message: `Linear model is stuck at ${m[1]}%, near a coin flip. A quantum kernel will close that gap.` }
        },
      },
      {
        title: 'The quantum kernel = state overlap',
        goal: 'Return the squared overlap k(x, y) = |<phi(x)|phi(y)>|^2. Identical points should give k = 1.',
        hint: 'Statevector has an .inner method: float(np.abs(sx.inner(sy)) ** 2).',
        code: `# Step 3: the quantum kernel is a state overlap
# The kernel measures how similar two points are AFTER the feature map:
#   k(x, y) = |<phi(x)|phi(y)>|^2
# Identical points map to identical states (k = 1); points the map pushes apart
# overlap little. This one number is all the SVM needs.
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

REPS = 2

def feature_map(x):
    qc = QuantumCircuit(2)
    for _ in range(REPS):
        qc.h([0, 1])
        qc.rz(2 * x[0], 0); qc.rz(2 * x[1], 1)
        qc.cx(0, 1); qc.rz(2 * (np.pi - x[0]) * (np.pi - x[1]), 1); qc.cx(0, 1)
    return qc

def kernel(x, y):
    sx = Statevector(feature_map(x))
    sy = Statevector(feature_map(y))
    # TODO: return the squared overlap |<phi(x)|phi(y)>|^2
    # return float(np.abs(sx.inner(sy)) ** 2)
    return 0.0

a = np.array([0.7, 2.1])
b = np.array([2.5, 1.0])
print("k(a, a) =", round(kernel(a, a), 4), "(identical -> should be 1.0)")
print("k(a, b) =", round(kernel(a, b), 4), "(different -> less than 1)")
`,
        solution: `# Step 3: the quantum kernel is a state overlap
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

REPS = 2

def feature_map(x):
    qc = QuantumCircuit(2)
    for _ in range(REPS):
        qc.h([0, 1])
        qc.rz(2 * x[0], 0); qc.rz(2 * x[1], 1)
        qc.cx(0, 1); qc.rz(2 * (np.pi - x[0]) * (np.pi - x[1]), 1); qc.cx(0, 1)
    return qc

def kernel(x, y):
    sx = Statevector(feature_map(x))
    sy = Statevector(feature_map(y))
    return float(np.abs(sx.inner(sy)) ** 2)

a = np.array([0.7, 2.1])
b = np.array([2.5, 1.0])
print("k(a, a) =", round(kernel(a, a), 4), "(identical -> should be 1.0)")
print("k(a, b) =", round(kernel(a, b), 4), "(different -> less than 1)")
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/inner/.test(code)) return { pass: false, message: 'Use sx.inner(sy) to get the overlap, then square its absolute value.' }
          const m = stdout.match(/k\(a, a\)\s*=\s*([\d.]+)/)
          if (!m || Math.abs(parseFloat(m[1]) - 1) > 0.01) return { pass: false, message: 'k(a, a) should be 1.0. Return |<phi(x)|phi(y)>|^2.' }
          return { pass: true, message: 'A working quantum kernel: identical points overlap perfectly. Now build the full matrix.' }
        },
      },
      {
        title: 'Build the kernel matrix, train, and classify',
        goal: 'Fill the kernel matrices, solve the least-squares SVM, and plot the train kernel matrix. Test accuracy should jump well above the linear baseline.',
        hint: 'Solve (Ktr + 1e-3*I) alpha = ytr with np.linalg.solve, predict sign(Kte @ alpha), then plt.imshow(Ktr).',
        code: `# Step 4: build the kernel matrix, train, and classify
# An SVM only needs the kernel between points, never the raw coordinates -- the
# kernel trick. We fill the train-train matrix K, solve a least-squares SVM in
# closed form ((K + lambda I) alpha = y), classify the test points by the sign
# of sum_i alpha_i k(x_test, x_i), and plot the kernel matrix as a heatmap.
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector, SparsePauliOp
import matplotlib.pyplot as plt

REPS = 2

def feature_map(x):
    qc = QuantumCircuit(2)
    for _ in range(REPS):
        qc.h([0, 1])
        qc.rz(2 * x[0], 0); qc.rz(2 * x[1], 1)
        qc.cx(0, 1); qc.rz(2 * (np.pi - x[0]) * (np.pi - x[1]), 1); qc.cx(0, 1)
    return qc

PARITY = SparsePauliOp.from_list([("ZZ", 1.0)])

def build_dataset():
    rng = np.random.default_rng(123)
    pos, neg = [], []
    while len(pos) < 20 or len(neg) < 20:
        x = rng.uniform(0, 2 * np.pi, size=2)
        v = Statevector(feature_map(x)).expectation_value(PARITY).real
        if v > 0.3 and len(pos) < 20: pos.append(x)
        elif v < -0.3 and len(neg) < 20: neg.append(x)
    X = np.array(pos + neg); y = np.array([1] * 20 + [-1] * 20)
    p = rng.permutation(len(X)); return X[p], y[p]

X, y = build_dataset()
Xtr, ytr, Xte, yte = X[:28], y[:28], X[28:], y[28:]

states_tr = [Statevector(feature_map(x)) for x in Xtr]
states_te = [Statevector(feature_map(x)) for x in Xte]

def kmat(A, B):
    return np.array([[abs(a.inner(b)) ** 2 for b in B] for a in A])

Ktr = kmat(states_tr, states_tr)
Kte = kmat(states_te, states_tr)

# TODO: solve the least-squares SVM and classify the test points
# alpha = np.linalg.solve(Ktr + 1e-3 * np.eye(len(Xtr)), ytr)
# pred = np.sign(Kte @ alpha)
# acc = np.mean(pred == yte)
acc = 0.0
print(f"Quantum-kernel SVM test accuracy: {acc*100:.0f}%")

# TODO: plot the train kernel matrix as a heatmap
# plt.imshow(Ktr, cmap="viridis"); plt.colorbar()
# plt.title("Quantum kernel matrix")
`,
        solution: `# Step 4: build the kernel matrix, train, and classify
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector, SparsePauliOp
import matplotlib.pyplot as plt

REPS = 2

def feature_map(x):
    qc = QuantumCircuit(2)
    for _ in range(REPS):
        qc.h([0, 1])
        qc.rz(2 * x[0], 0); qc.rz(2 * x[1], 1)
        qc.cx(0, 1); qc.rz(2 * (np.pi - x[0]) * (np.pi - x[1]), 1); qc.cx(0, 1)
    return qc

PARITY = SparsePauliOp.from_list([("ZZ", 1.0)])

def build_dataset():
    rng = np.random.default_rng(123)
    pos, neg = [], []
    while len(pos) < 20 or len(neg) < 20:
        x = rng.uniform(0, 2 * np.pi, size=2)
        v = Statevector(feature_map(x)).expectation_value(PARITY).real
        if v > 0.3 and len(pos) < 20: pos.append(x)
        elif v < -0.3 and len(neg) < 20: neg.append(x)
    X = np.array(pos + neg); y = np.array([1] * 20 + [-1] * 20)
    p = rng.permutation(len(X)); return X[p], y[p]

X, y = build_dataset()
Xtr, ytr, Xte, yte = X[:28], y[:28], X[28:], y[28:]

states_tr = [Statevector(feature_map(x)) for x in Xtr]
states_te = [Statevector(feature_map(x)) for x in Xte]

def kmat(A, B):
    return np.array([[abs(a.inner(b)) ** 2 for b in B] for a in A])

Ktr = kmat(states_tr, states_tr)
Kte = kmat(states_te, states_tr)

alpha = np.linalg.solve(Ktr + 1e-3 * np.eye(len(Xtr)), ytr)
pred = np.sign(Kte @ alpha)
acc = np.mean(pred == yte)
print(f"Quantum-kernel SVM test accuracy: {acc*100:.0f}%")

plt.imshow(Ktr, cmap="viridis")
plt.colorbar()
plt.title("Quantum kernel matrix")
`,
        validate: ({ code, stdout, stderr, imageCount }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/np\.linalg\.solve/.test(code)) return { pass: false, message: 'Solve the SVM: np.linalg.solve(Ktr + 1e-3*np.eye(len(Xtr)), ytr).' }
          if (!/imshow/.test(code)) return { pass: false, message: 'Plot the kernel matrix with plt.imshow(Ktr).' }
          if (!imageCount) return { pass: false, message: 'No chart was made. Make sure plt.imshow runs.' }
          const m = stdout.match(/Quantum-kernel SVM test accuracy:\s*(\d+)%/)
          if (!m || Number(m[1]) < 80) return { pass: false, message: `Accuracy is ${m ? m[1] + '%' : 'missing'} — the quantum kernel should reach 90%+ on this data. Check the matrices.` }
          return { pass: true, message: `Project done. The quantum kernel hit ${m[1]}% where the straight line could not.` }
        },
      },
    ],
    challenges: [
      'Estimate the kernel the hardware way: run the overlap circuit (feature_map(x) followed by the inverse of feature_map(y)) with shots and read k from the fraction of all-zeros outcomes. Compare to the exact statevector value.',
      'Change REPS to 1 and watch the advantage vanish — with one layer the ZZ parity is flat, so the engineered labels disappear and accuracy collapses.',
      'Swap the quantum kernel for a classical RBF kernel and compare accuracy and the kernel-matrix structure.',
      'Lower the gap (0.3) when building the dataset so the classes sit closer together, and find where the quantum kernel starts to struggle.',
    ],
    expectedOutput:
      'The linear classifier sits near 50 to 60% on the ad hoc data. The quantum-kernel SVM reaches roughly 90 to 100% on the held-out test set, and the kernel matrix heatmap shows a clear block structure: high overlap (bright) within a class and low overlap (dark) between classes.',
    paper: {
      cite: 'Supervised learning with quantum-enhanced feature spaces by Havlíček et al. (2019)',
      arxiv: '1804.11326',
    },
  },

  'shor-factoring-rsa': {
    slug: 'shor-factoring-rsa',
    level: 'intermediate',
    levelLabel: 'Intermediate',
    tag: 'Factoring',
    title: "Shor's Algorithm: Factoring 15 and 21, and the Threat to RSA",
    summary:
      'Break a number into its prime factors the way a quantum computer threatens to break RSA encryption. The secret is a detour: factoring N reduces to finding the period r of the function f(x) = a^x \\bmod N for a random base a. Once you know r, simple classical arithmetic (a greatest-common-divisor) hands you the factors. Finding that period is exponentially slow classically but fast on a quantum computer, which loads every x at once and uses the quantum Fourier transform to read the period out of the interference pattern. You will run the full pipeline on N = 15 and N = 21, recover the period with quantum phase estimation, and pull out the factors — the exact attack that makes large-scale quantum computers a threat to RSA.',
    estimate: '45 to 60 min',
    concepts: ['Period (order) finding', 'Modular exponentiation', 'Quantum Fourier transform', 'Continued fractions', 'RSA / public-key cryptography'],
    objectives: [
      'See why factoring N reduces to finding the period r of f(x) = a^x \\bmod N for a random base a.',
      'Recover the factors classically from the period using \\gcd(a^{r/2} \\pm 1,\\ N).',
      'Build the quantum order-finding circuit: a counting register, controlled modular exponentiation, and an inverse QFT.',
      'Measure the phase, turn it into the period with continued fractions, and factor N = 15 end-to-end.',
    ],
    steps: [
      {
        title: 'Turn factoring into period-finding',
        body:
          'Pick a random base a with no common factor with N. The function f(x) = a^x \\bmod N repeats with some period r (its "order"): a^{x+r} \\equiv a^x. If r is even and a^{r/2} \\not\\equiv -1 \\bmod N, then a^{r/2} - 1 and a^{r/2} + 1 share real factors with N. So \\gcd(a^{r/2} - 1, N) and \\gcd(a^{r/2} + 1, N) give you the prime factors. The whole problem now is: find r. That single step is the bottleneck a quantum computer demolishes.',
      },
      {
        title: 'Find the period the quantum way',
        body:
          'Put a counting register of t qubits into a uniform superposition over all x, and compute a^x \\bmod N into a work register. The work register now holds every power at once, and the counting register is entangled with it so that it only contains x-values spaced exactly r apart. An inverse quantum Fourier transform turns that hidden spacing into sharp peaks: measuring the counting register returns a value y close to a multiple of 2^t / r.',
      },
      {
        title: 'Read the period from the phase',
        body:
          'The measurement gives a fraction y / 2^t that is close to j / r for some integer j. Continued fractions find the best small-denominator fraction near y / 2^t, and that denominator is your candidate period r. You verify it (does a^r \\equiv 1?) and, if it is even and useful, feed it into the gcd step. A few shots are usually enough because the peaks are tall.',
      },
      {
        title: 'Factor — and see the RSA threat',
        body:
          'For N = 15 with a = 7 the period is r = 4, so a^{r/2} = 7^2 = 49 \\equiv 4 \\bmod 15, and \\gcd(3, 15) = 3, \\gcd(5, 15) = 5 — the factors. RSA public keys are exactly products of two large primes; the security rests on factoring being infeasible. Shor turns that infeasible step into a polynomial-time quantum computation, which is why a large fault-tolerant quantum computer would break RSA and why the world is moving to post-quantum cryptography.',
      },
    ],
    codeTrack: [
      {
        title: 'Factoring is period-finding (the classical core)',
        goal: 'Find the period r of a^x mod N classically, then recover the factors with gcd. This is the whole algorithm except the slow step.',
        hint: 'r is the smallest r >= 1 with pow(a, r, N) == 1. Then x = pow(a, r//2, N) and the factors are gcd(x-1, N) and gcd(x+1, N).',
        code: `# Step 1: factoring reduces to period-finding
# To factor N, pick a base a coprime to N and find the PERIOD r of
# f(x) = a^x mod N  (the smallest r with a^r = 1 mod N). If r is even and
# a^(r/2) != -1 mod N, then gcd(a^(r/2) +/- 1, N) are real factors of N.
# Finding r is the ONLY hard part -- everything else is fast arithmetic.
from math import gcd

N = 15
a = 7

# TODO: find the period r (smallest r >= 1 with pow(a, r, N) == 1)
# r = 1
# while pow(a, r, N) != 1:
#     r += 1
r = None

if r:
    x = pow(a, r // 2, N)
    f1, f2 = gcd(x - 1, N), gcd(x + 1, N)
    print(f"base a = {a}, period r = {r}")
    print(f"a^(r/2) mod N = {x}")
    print(f"factors of {N}: {f1} and {f2}")
else:
    print("period not found yet -- fill in the TODO")
`,
        solution: `# Step 1: factoring reduces to period-finding
from math import gcd

N = 15
a = 7

r = 1
while pow(a, r, N) != 1:
    r += 1

x = pow(a, r // 2, N)
f1, f2 = gcd(x - 1, N), gcd(x + 1, N)
print(f"base a = {a}, period r = {r}")
print(f"a^(r/2) mod N = {x}")
print(f"factors of {N}: {f1} and {f2}")
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/pow\s*\(\s*a\s*,\s*r/.test(code)) return { pass: false, message: 'Find the period with a loop on pow(a, r, N) == 1.' }
          const m = stdout.match(/factors of \d+:\s*(\d+)\s*and\s*(\d+)/)
          if (!m) return { pass: false, message: 'Print the two factors so they can be checked.' }
          const f1 = Number(m[1]), f2 = Number(m[2])
          if (f1 * f2 !== 15 || f1 === 1 || f2 === 1) return { pass: false, message: 'The factors should multiply to 15 (and not be 1). Check the gcd step.' }
          return { pass: true, message: `Period r = 4 gives 15 = ${f1} × ${f2}. Now do the period-finding the quantum way.` }
        },
      },
      {
        title: 'Build the quantum order-finding circuit',
        goal: 'Assemble the quantum phase-estimation circuit for N = 15, a = 7: Hadamards on the counting register, controlled a^(2^q) mod 15, then an inverse QFT.',
        hint: 'Apply the inverse QFT to the counting register with qc.append(qft_dagger(N_COUNT), range(N_COUNT)) before measuring.',
        code: `# Step 2: the quantum order-finding circuit (QPE)
# A counting register in superposition computes a^x mod 15 into a work register;
# the inverse QFT turns the hidden period into a measurable phase. The controlled
# modular multiplications for N = 15 are standard permutations of 4 work qubits.
import numpy as np
from qiskit import QuantumCircuit

def c_amod15(a, power):
    U = QuantumCircuit(4)
    for _ in range(power):
        if a in (2, 13):
            U.swap(2, 3); U.swap(1, 2); U.swap(0, 1)
        if a in (7, 8):
            U.swap(0, 1); U.swap(1, 2); U.swap(2, 3)
        if a in (4, 11):
            U.swap(1, 3); U.swap(0, 2)
        if a in (7, 11, 13):
            for q in range(4):
                U.x(q)
    gate = U.to_gate()
    gate.name = f"{a}^{power} mod 15"
    return gate.control()

def qft_dagger(n):
    qc = QuantumCircuit(n)
    for q in range(n // 2):
        qc.swap(q, n - q - 1)
    for j in range(n):
        for m in range(j):
            qc.cp(-np.pi / float(2 ** (j - m)), m, j)
        qc.h(j)
    gate = qc.to_gate()
    gate.name = "QFT_dg"
    return gate

N_COUNT = 8
a = 7
qc = QuantumCircuit(N_COUNT + 4, N_COUNT)
qc.h(range(N_COUNT))            # counting register -> superposition of all x
qc.x(N_COUNT)                   # work register -> |1>
for q in range(N_COUNT):
    qc.append(c_amod15(a, 2 ** q), [q] + [i + N_COUNT for i in range(4)])

# TODO: apply the inverse QFT to the counting register, then measure it
# qc.append(qft_dagger(N_COUNT), range(N_COUNT))

qc.measure(range(N_COUNT), range(N_COUNT))
print("Qubits:", qc.num_qubits, " Counting qubits:", N_COUNT)
print("Circuit depth:", qc.depth())
`,
        solution: `# Step 2: the quantum order-finding circuit (QPE)
import numpy as np
from qiskit import QuantumCircuit

def c_amod15(a, power):
    U = QuantumCircuit(4)
    for _ in range(power):
        if a in (2, 13):
            U.swap(2, 3); U.swap(1, 2); U.swap(0, 1)
        if a in (7, 8):
            U.swap(0, 1); U.swap(1, 2); U.swap(2, 3)
        if a in (4, 11):
            U.swap(1, 3); U.swap(0, 2)
        if a in (7, 11, 13):
            for q in range(4):
                U.x(q)
    gate = U.to_gate()
    gate.name = f"{a}^{power} mod 15"
    return gate.control()

def qft_dagger(n):
    qc = QuantumCircuit(n)
    for q in range(n // 2):
        qc.swap(q, n - q - 1)
    for j in range(n):
        for m in range(j):
            qc.cp(-np.pi / float(2 ** (j - m)), m, j)
        qc.h(j)
    gate = qc.to_gate()
    gate.name = "QFT_dg"
    return gate

N_COUNT = 8
a = 7
qc = QuantumCircuit(N_COUNT + 4, N_COUNT)
qc.h(range(N_COUNT))
qc.x(N_COUNT)
for q in range(N_COUNT):
    qc.append(c_amod15(a, 2 ** q), [q] + [i + N_COUNT for i in range(4)])

qc.append(qft_dagger(N_COUNT), range(N_COUNT))

qc.measure(range(N_COUNT), range(N_COUNT))
print("Qubits:", qc.num_qubits, " Counting qubits:", N_COUNT)
print("Circuit depth:", qc.depth())
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/qft_dagger/.test(code) || !/append\s*\(\s*qft_dagger/.test(code)) {
            return { pass: false, message: 'Apply the inverse QFT: qc.append(qft_dagger(N_COUNT), range(N_COUNT)).' }
          }
          const m = stdout.match(/Counting qubits:\s*(\d+)/)
          if (!m || Number(m[1]) < 4) return { pass: false, message: 'Use a counting register of several qubits (8 is standard).' }
          return { pass: true, message: 'Order-finding circuit assembled. Now run it and read off the period.' }
        },
      },
      {
        title: 'Run it and recover the period',
        goal: 'Run the circuit, convert each measured phase y/2^t into a fraction with continued fractions, and recover the period r = 4.',
        hint: 'For a measured integer y, the phase is y / 2**N_COUNT; Fraction(phase).limit_denominator(N).denominator is the candidate period.',
        code: `# Step 3: run order-finding and recover the period
# Each measurement gives y; the phase y/2^t is close to j/r. Continued fractions
# (Fraction.limit_denominator) find the small-denominator fraction near it, and
# that denominator is the period r.
import numpy as np
from fractions import Fraction
from qiskit import QuantumCircuit, transpile
from qiskit_aer import AerSimulator

def c_amod15(a, power):
    U = QuantumCircuit(4)
    for _ in range(power):
        if a in (7, 8):
            U.swap(0, 1); U.swap(1, 2); U.swap(2, 3)
        if a in (7, 11, 13):
            for q in range(4):
                U.x(q)
    gate = U.to_gate(); gate.name = "amod15"
    return gate.control()

def qft_dagger(n):
    qc = QuantumCircuit(n)
    for q in range(n // 2):
        qc.swap(q, n - q - 1)
    for j in range(n):
        for m in range(j):
            qc.cp(-np.pi / float(2 ** (j - m)), m, j)
        qc.h(j)
    gate = qc.to_gate(); gate.name = "QFT_dg"
    return gate

N_COUNT, N, a = 8, 15, 7
qc = QuantumCircuit(N_COUNT + 4, N_COUNT)
qc.h(range(N_COUNT)); qc.x(N_COUNT)
for q in range(N_COUNT):
    qc.append(c_amod15(a, 2 ** q), [q] + [i + N_COUNT for i in range(4)])
qc.append(qft_dagger(N_COUNT), range(N_COUNT))
qc.measure(range(N_COUNT), range(N_COUNT))

sim = AerSimulator()
counts = sim.run(transpile(qc, sim), shots=1024).result().get_counts()

periods = set()
for output in counts:
    y = int(output, 2)
    phase = y / (2 ** N_COUNT)
    # TODO: use continued fractions to turn the phase into a candidate period
    # r = Fraction(phase).limit_denominator(N).denominator
    # if r > 0 and pow(a, r, N) == 1:
    #     periods.add(r)

print("Candidate periods found:", sorted(periods))
print("True period r =", min(periods) if periods else None)
`,
        solution: `# Step 3: run order-finding and recover the period
import numpy as np
from fractions import Fraction
from qiskit import QuantumCircuit, transpile
from qiskit_aer import AerSimulator

def c_amod15(a, power):
    U = QuantumCircuit(4)
    for _ in range(power):
        if a in (7, 8):
            U.swap(0, 1); U.swap(1, 2); U.swap(2, 3)
        if a in (7, 11, 13):
            for q in range(4):
                U.x(q)
    gate = U.to_gate(); gate.name = "amod15"
    return gate.control()

def qft_dagger(n):
    qc = QuantumCircuit(n)
    for q in range(n // 2):
        qc.swap(q, n - q - 1)
    for j in range(n):
        for m in range(j):
            qc.cp(-np.pi / float(2 ** (j - m)), m, j)
        qc.h(j)
    gate = qc.to_gate(); gate.name = "QFT_dg"
    return gate

N_COUNT, N, a = 8, 15, 7
qc = QuantumCircuit(N_COUNT + 4, N_COUNT)
qc.h(range(N_COUNT)); qc.x(N_COUNT)
for q in range(N_COUNT):
    qc.append(c_amod15(a, 2 ** q), [q] + [i + N_COUNT for i in range(4)])
qc.append(qft_dagger(N_COUNT), range(N_COUNT))
qc.measure(range(N_COUNT), range(N_COUNT))

sim = AerSimulator()
counts = sim.run(transpile(qc, sim), shots=1024).result().get_counts()

periods = set()
for output in counts:
    y = int(output, 2)
    phase = y / (2 ** N_COUNT)
    r = Fraction(phase).limit_denominator(N).denominator
    if r > 0 and pow(a, r, N) == 1:
        periods.add(r)

print("Candidate periods found:", sorted(periods))
print("True period r =", min(periods) if periods else None)
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/limit_denominator/.test(code)) return { pass: false, message: 'Use Fraction(phase).limit_denominator(N) to recover the period.' }
          const m = stdout.match(/True period r\s*=\s*(\d+)/)
          if (!m || Number(m[1]) !== 4) return { pass: false, message: 'The period of 7 mod 15 should come out as 4. Keep only r with pow(a, r, N) == 1.' }
          return { pass: true, message: 'Recovered period r = 4 from the quantum measurement. Now factor and chart it.' }
        },
      },
      {
        title: 'Factor N = 15 and chart the phases',
        goal: 'Use the recovered period to factor 15 with gcd, and plot the histogram of measured phases (sharp peaks at multiples of 2^t / r).',
        hint: 'x = pow(a, r//2, N); factors are gcd(x-1, N) and gcd(x+1, N). Plot with plot_histogram(counts).',
        code: `# Step 4: factor N = 15 and chart the phase peaks
from math import gcd
import numpy as np
from fractions import Fraction
from qiskit import QuantumCircuit, transpile
from qiskit_aer import AerSimulator
from qiskit.visualization import plot_histogram
import matplotlib.pyplot as plt

def c_amod15(a, power):
    U = QuantumCircuit(4)
    for _ in range(power):
        if a in (7, 8):
            U.swap(0, 1); U.swap(1, 2); U.swap(2, 3)
        if a in (7, 11, 13):
            for q in range(4):
                U.x(q)
    gate = U.to_gate(); gate.name = "amod15"
    return gate.control()

def qft_dagger(n):
    qc = QuantumCircuit(n)
    for q in range(n // 2):
        qc.swap(q, n - q - 1)
    for j in range(n):
        for m in range(j):
            qc.cp(-np.pi / float(2 ** (j - m)), m, j)
        qc.h(j)
    gate = qc.to_gate(); gate.name = "QFT_dg"
    return gate

N_COUNT, N, a = 8, 15, 7
qc = QuantumCircuit(N_COUNT + 4, N_COUNT)
qc.h(range(N_COUNT)); qc.x(N_COUNT)
for q in range(N_COUNT):
    qc.append(c_amod15(a, 2 ** q), [q] + [i + N_COUNT for i in range(4)])
qc.append(qft_dagger(N_COUNT), range(N_COUNT))
qc.measure(range(N_COUNT), range(N_COUNT))

sim = AerSimulator()
counts = sim.run(transpile(qc, sim), shots=1024).result().get_counts()
r = min((Fraction(int(o, 2) / 2 ** N_COUNT).limit_denominator(N).denominator
         for o in counts if pow(a, Fraction(int(o, 2) / 2 ** N_COUNT).limit_denominator(N).denominator, N) == 1),
        default=0)

x = pow(a, r // 2, N)
f1, f2 = gcd(x - 1, N), gcd(x + 1, N)
print(f"period r = {r}  ->  {N} = {f1} x {f2}")

# TODO: chart the measured phases
# plot_histogram(counts, title="Shor order-finding: measured phases")
`,
        solution: `# Step 4: factor N = 15 and chart the phase peaks
from math import gcd
import numpy as np
from fractions import Fraction
from qiskit import QuantumCircuit, transpile
from qiskit_aer import AerSimulator
from qiskit.visualization import plot_histogram
import matplotlib.pyplot as plt

def c_amod15(a, power):
    U = QuantumCircuit(4)
    for _ in range(power):
        if a in (7, 8):
            U.swap(0, 1); U.swap(1, 2); U.swap(2, 3)
        if a in (7, 11, 13):
            for q in range(4):
                U.x(q)
    gate = U.to_gate(); gate.name = "amod15"
    return gate.control()

def qft_dagger(n):
    qc = QuantumCircuit(n)
    for q in range(n // 2):
        qc.swap(q, n - q - 1)
    for j in range(n):
        for m in range(j):
            qc.cp(-np.pi / float(2 ** (j - m)), m, j)
        qc.h(j)
    gate = qc.to_gate(); gate.name = "QFT_dg"
    return gate

N_COUNT, N, a = 8, 15, 7
qc = QuantumCircuit(N_COUNT + 4, N_COUNT)
qc.h(range(N_COUNT)); qc.x(N_COUNT)
for q in range(N_COUNT):
    qc.append(c_amod15(a, 2 ** q), [q] + [i + N_COUNT for i in range(4)])
qc.append(qft_dagger(N_COUNT), range(N_COUNT))
qc.measure(range(N_COUNT), range(N_COUNT))

sim = AerSimulator()
counts = sim.run(transpile(qc, sim), shots=1024).result().get_counts()
r = min((Fraction(int(o, 2) / 2 ** N_COUNT).limit_denominator(N).denominator
         for o in counts if pow(a, Fraction(int(o, 2) / 2 ** N_COUNT).limit_denominator(N).denominator, N) == 1),
        default=0)

x = pow(a, r // 2, N)
f1, f2 = gcd(x - 1, N), gcd(x + 1, N)
print(f"period r = {r}  ->  {N} = {f1} x {f2}")

plot_histogram(counts, title="Shor order-finding: measured phases")
`,
        validate: ({ code, stdout, stderr, imageCount }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/gcd/.test(code)) return { pass: false, message: 'Recover the factors with gcd(x-1, N) and gcd(x+1, N).' }
          if (!/plot_histogram/.test(code)) return { pass: false, message: 'Plot the measured phases with plot_histogram(counts).' }
          if (!imageCount) return { pass: false, message: 'No chart was made. Make sure plot_histogram runs.' }
          const m = stdout.match(/(\d+)\s*=\s*(\d+)\s*x\s*(\d+)/)
          if (!m || Number(m[2]) * Number(m[3]) !== 15) return { pass: false, message: 'The factors should multiply back to 15.' }
          return { pass: true, message: `Project done. Shor factored 15 = ${m[2]} × ${m[3]} from a quantum phase. This is the RSA threat in miniature.` }
        },
      },
    ],
    challenges: [
      'Factor N = 21: implement controlled a^(2^q) mod 21 (5 work qubits) for a base such as a = 2, and recover its period.',
      'Try several bases a for N = 15 and note which ones fail (odd period, or a^(r/2) = -1 mod N) and which succeed.',
      'Vary the number of counting qubits t and watch the phase peaks get sharper and the period estimate more reliable.',
      'Wrap the whole thing in the classical retry loop: pick random a, run order-finding, and repeat until you get real factors.',
    ],
    expectedOutput:
      'For N = 15 with a = 7 the period is r = 4. The phase histogram shows four sharp peaks at y = 0, 64, 128, 192 (multiples of 2^8 / 4). Continued fractions turn those into r = 4, and gcd(7^2 ∓ 1, 15) gives 15 = 3 × 5. The Lab lets you change N, the base a, and the counting qubits, then run many shots to see the success rate.',
    paper: {
      cite: 'Polynomial-Time Algorithms for Prime Factorization and Discrete Logarithms on a Quantum Computer by Shor (1997)',
      arxiv: 'quant-ph/9508027',
    },
  },

  'quantum-phase-estimation-chemistry': {
    slug: 'quantum-phase-estimation-chemistry',
    level: 'intermediate',
    levelLabel: 'Intermediate',
    tag: 'Phase Estimation',
    title: 'Quantum Phase Estimation as a Building Block for Chemistry Energies',
    summary:
      'Read a number hidden inside a quantum rotation. Every unitary U has eigenvalues of the form e^{2\\pi i\\varphi}, and Quantum Phase Estimation (QPE) writes that phase \\varphi into a register of counting qubits you can simply measure. You put t counting qubits in superposition, let controlled powers of U kick the phase back onto them, run an inverse QFT to turn that phase into a binary number, and measure. With t counting qubits you read \\varphi to t bits of precision. The punchline for chemistry: if U = e^{-iHt_0} then its eigenphase IS the energy, so QPE is the high-accuracy, fault-tolerant way to compute a molecule\’s ground-state energy \— the engine inside HHL and quantum-chemistry pipelines.',
    estimate: '40 to 55 min',
    concepts: ['Eigenphase', 'Phase kickback', 'Controlled-U powers', 'Inverse QFT', 'Precision vs ancillas'],
    objectives: [
      'Set up t counting qubits in superposition and a target qubit holding an eigenstate of U.',
      'Apply controlled-U^{2^{j}} so the eigenphase \\varphi is kicked back onto the counting register.',
      'Run the inverse QFT and measure to read \\varphi as a t-bit binary fraction y/2^{t}.',
      'Trade counting qubits for precision, then map the measured phase to a molecular energy E = -2\\pi\\varphi/t_0.',
    ],
    steps: [
      {
        title: 'Phases hide in eigenvalues',
        body:
          'A unitary U acting on its eigenstate |u\\rangle gives U|u\\rangle = e^{2\\pi i\\varphi}|u\\rangle. The phase \\varphi \\in [0,1) carries the information we want, but a global phase is invisible to a direct measurement. QPE\’s whole job is to move that hidden phase into a register you CAN measure.',
      },
      {
        title: 'Kick the phase back',
        body:
          'Put t counting qubits into superposition with Hadamards and prepare the target in |u\\rangle. A controlled-U applied with counting qubit j as control multiplies that branch by e^{2\\pi i\\varphi}. Using controlled-U^{2^{j}} on qubit j writes the phase 2^{j}\\varphi onto qubit j \— exactly the binary weights of \\varphi. This is phase kickback doing the heavy lifting.',
      },
      {
        title: 'Inverse QFT decodes it',
        body:
          'After kickback the counting register holds \\varphi encoded in the relative phases of a Fourier state. The inverse Quantum Fourier Transform turns those phases into an ordinary binary number. Measure the t qubits and you read an integer y, with \\varphi \\approx y/2^{t}. If \\varphi is exactly a t-bit fraction, one outcome appears with certainty.',
      },
      {
        title: 'Precision, ancillas and energies',
        body:
          'Each extra counting qubit halves the resolution 1/2^{t} and sharpens the peak. To get \\varphi to n bits with success probability 1-\\epsilon you need t = n + \\lceil\\log_2(2 + 1/2\\epsilon)\\rceil qubits. In chemistry we pick U = e^{-iHt_0}, so the eigenphase becomes the energy: E = -2\\pi\\varphi/t_0. More counting qubits means more digits of the molecular energy \— the fault-tolerant alternative to VQE.',
      },
    ],
    codeTrack: [
      {
        title: 'Set up the registers',
        goal: 'Put the counting register in superposition and prepare the target in the eigenstate |1\\rangle of the phase gate P(2\\pi\\varphi). The eigenphase we will estimate is \\varphi = 1/8.',
        hint: 'qc.h(range(T)) on the counting qubits, and qc.x(T) prepares |1> on the target (the last qubit).',
        code: `# Step 1: registers for QPE
# We estimate the phase of U = P(theta), the single-qubit phase gate. Its
# eigenstate is |1> with eigenvalue e^{i*theta} = e^{2*pi*i*phi}, so phi = theta/2pi.
import numpy as np
from qiskit import QuantumCircuit

T = 4                 # counting qubits -> phi to T bits of precision
phi = 1/8             # the true phase we are trying to read out
theta = 2 * np.pi * phi

qc = QuantumCircuit(T + 1, T)   # T counting qubits + 1 target

# TODO: put the counting register in superposition and prepare the eigenstate |1>
# qc.h(range(T))
# qc.x(T)

print(qc.draw())
print("Counting qubits:", T, " target eigenstate: |1>")
`,
        solution: `# Step 1: registers for QPE
import numpy as np
from qiskit import QuantumCircuit

T = 4
phi = 1/8
theta = 2 * np.pi * phi

qc = QuantumCircuit(T + 1, T)

qc.h(range(T))   # counting register into uniform superposition
qc.x(T)          # target into |1>, the eigenstate of P(theta)

print(qc.draw())
print("Counting qubits:", T, " target eigenstate: |1>")
`,
        validate: ({ code, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/\.h\s*\(\s*range\s*\(\s*T\s*\)/.test(code)) return { pass: false, message: 'Put the counting register in superposition: qc.h(range(T)).' }
          if (!/\.x\s*\(\s*T\s*\)/.test(code)) return { pass: false, message: 'Prepare the eigenstate: qc.x(T).' }
          return { pass: true, message: 'Registers ready. Now kick the phase onto the counting qubits.' }
        },
      },
      {
        title: 'Kick the phase back with controlled-U powers',
        goal: 'Apply controlled-U^{2^{j}} from each counting qubit j onto the target. For P(theta) that is a controlled-phase repeated 2^{j} times.',
        hint: 'Loop j in range(T); apply qc.cp(theta, j, T) a total of 2**j times (or qc.cp(theta * 2**j, j, T)).',
        code: `# Step 2: controlled-U^(2^j) phase kickback
import numpy as np
from qiskit import QuantumCircuit

T = 4
phi = 1/8
theta = 2 * np.pi * phi

qc = QuantumCircuit(T + 1, T)
qc.h(range(T))
qc.x(T)

# TODO: write 2^j * phi onto counting qubit j with controlled phase rotations
# for j in range(T):
#     qc.cp(theta * (2 ** j), j, T)

print(qc.draw())
ctrl_phase_gates = [instr.operation.name for instr in qc.data].count("cp")
print("Controlled-phase gates:", ctrl_phase_gates)
`,
        solution: `# Step 2: controlled-U^(2^j) phase kickback
import numpy as np
from qiskit import QuantumCircuit

T = 4
phi = 1/8
theta = 2 * np.pi * phi

qc = QuantumCircuit(T + 1, T)
qc.h(range(T))
qc.x(T)

for j in range(T):
    qc.cp(theta * (2 ** j), j, T)   # phase 2^j * phi onto qubit j

print(qc.draw())
ctrl_phase_gates = [instr.operation.name for instr in qc.data].count("cp")
print("Controlled-phase gates:", ctrl_phase_gates)
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/\.cp\s*\(/.test(code)) return { pass: false, message: 'Add controlled-phase kickback: qc.cp(theta * 2**j, j, T).' }
          const m = stdout.match(/Controlled-phase gates:\s*(\d+)/)
          if (!m || Number(m[1]) < 4) return { pass: false, message: 'You should have one controlled phase per counting qubit (4 for T = 4).' }
          return { pass: true, message: 'Phase kicked back. Now decode it with the inverse QFT.' }
        },
      },
      {
        title: 'Inverse QFT and read the phase',
        goal: 'Apply the inverse QFT to the counting register, measure, and recover \\varphi = 1/8. The most likely outcome should be 0010 = 2, i.e. 2/16 = 1/8.',
        hint: 'The inverse QFT helper is provided. Call iqft(qc, T), then qc.measure(range(T), range(T)).',
        code: `# Step 3: inverse QFT decodes the phase
import numpy as np
from qiskit import QuantumCircuit, transpile
from qiskit_aer import AerSimulator

T = 4
phi = 1/8
theta = 2 * np.pi * phi

def iqft(qc, n):
    for q in range(n // 2):
        qc.swap(q, n - q - 1)
    for j in range(n):
        for m in range(j):
            qc.cp(-np.pi / 2 ** (j - m), m, j)
        qc.h(j)

qc = QuantumCircuit(T + 1, T)
qc.h(range(T))
qc.x(T)
for j in range(T):
    qc.cp(theta * (2 ** j), j, T)

# TODO: run the inverse QFT on the counting register, then measure it
# iqft(qc, T)
# qc.measure(range(T), range(T))

sim = AerSimulator()
counts = sim.run(transpile(qc, sim), shots=2048).result().get_counts()
best = max(counts, key=counts.get)
est = int(best, 2) / 2 ** T
print("Most likely outcome:", best, "->", int(best, 2))
print(f"Estimated phase: {est}   true phase: {phi}")
`,
        solution: `# Step 3: inverse QFT decodes the phase
import numpy as np
from qiskit import QuantumCircuit, transpile
from qiskit_aer import AerSimulator

T = 4
phi = 1/8
theta = 2 * np.pi * phi

def iqft(qc, n):
    for q in range(n // 2):
        qc.swap(q, n - q - 1)
    for j in range(n):
        for m in range(j):
            qc.cp(-np.pi / 2 ** (j - m), m, j)
        qc.h(j)

qc = QuantumCircuit(T + 1, T)
qc.h(range(T))
qc.x(T)
for j in range(T):
    qc.cp(theta * (2 ** j), j, T)

iqft(qc, T)
qc.measure(range(T), range(T))

sim = AerSimulator()
counts = sim.run(transpile(qc, sim), shots=2048).result().get_counts()
best = max(counts, key=counts.get)
est = int(best, 2) / 2 ** T
print("Most likely outcome:", best, "->", int(best, 2))
print(f"Estimated phase: {est}   true phase: {phi}")
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/iqft\s*\(\s*qc\s*,\s*T\s*\)/.test(code)) return { pass: false, message: 'Call iqft(qc, T) to decode the phase.' }
          if (!/\.measure\s*\(/.test(code)) return { pass: false, message: 'Measure the counting register: qc.measure(range(T), range(T)).' }
          const m = stdout.match(/Estimated phase:\s*([\d.]+)/)
          if (!m || Math.abs(parseFloat(m[1]) - 0.125) > 1e-6) return { pass: false, message: 'Phase should come out to 0.125 (= 1/8). Check the kickback and inverse QFT.' }
          return { pass: true, message: 'Read phi = 1/8 exactly. Now turn a phase into a molecular energy.' }
        },
      },
      {
        title: 'From phase to a molecular energy',
        goal: 'Use QPE on U = e^{-iHt_0} to estimate a ground-state energy, then plot the phase histogram. Recover E within a few mHa of the exact value.',
        hint: 'energy_from_phase maps the measured outcome back to E = -2*pi*phi/t0 (picking the branch nearest E_exact). Just call plot_histogram(counts).',
        code: `# Step 4: QPE for a ground-state energy
# For chemistry we use U = exp(-i H t0). Its eigenphase encodes the energy:
#   e^{2*pi*i*phi} = e^{-i E t0}   ->   E = -2*pi*phi / t0   (mod 2pi/t0)
# We model a single eigenvalue E_exact and read it back to T bits.
import numpy as np
from qiskit import QuantumCircuit, transpile
from qiskit_aer import AerSimulator
from qiskit.visualization import plot_histogram
import matplotlib.pyplot as plt

T = 6
E_exact = -1.137        # H2 ground-state energy (Hartree)
t0 = 4.0                # evolution time; sets the phase scale
phi = (-E_exact * t0 / (2 * np.pi)) % 1.0
theta = 2 * np.pi * phi

def iqft(qc, n):
    for q in range(n // 2):
        qc.swap(q, n - q - 1)
    for j in range(n):
        for m in range(j):
            qc.cp(-np.pi / 2 ** (j - m), m, j)
        qc.h(j)

qc = QuantumCircuit(T + 1, T)
qc.h(range(T))
qc.x(T)
for j in range(T):
    qc.cp(theta * (2 ** j), j, T)
iqft(qc, T)
qc.measure(range(T), range(T))

sim = AerSimulator()
counts = sim.run(transpile(qc, sim), shots=4096).result().get_counts()

def energy_from_phase(est):
    base = -2 * np.pi * est / t0
    step = 2 * np.pi / t0
    n = round((base - E_exact) / step)
    return base - step * n

best = max(counts, key=counts.get)
est = int(best, 2) / 2 ** T
E = energy_from_phase(est)
print(f"Estimated phase: {est:.5f}   ->   E = {E:.4f} Ha")
print(f"Exact energy:    {E_exact:.4f} Ha   error = {abs(E - E_exact)*1000:.1f} mHa")

# TODO: visualize the measured phase distribution
# plot_histogram(counts, title="QPE: measured eigenphase")
`,
        solution: `# Step 4: QPE for a ground-state energy
import numpy as np
from qiskit import QuantumCircuit, transpile
from qiskit_aer import AerSimulator
from qiskit.visualization import plot_histogram
import matplotlib.pyplot as plt

T = 6
E_exact = -1.137
t0 = 4.0
phi = (-E_exact * t0 / (2 * np.pi)) % 1.0
theta = 2 * np.pi * phi

def iqft(qc, n):
    for q in range(n // 2):
        qc.swap(q, n - q - 1)
    for j in range(n):
        for m in range(j):
            qc.cp(-np.pi / 2 ** (j - m), m, j)
        qc.h(j)

qc = QuantumCircuit(T + 1, T)
qc.h(range(T))
qc.x(T)
for j in range(T):
    qc.cp(theta * (2 ** j), j, T)
iqft(qc, T)
qc.measure(range(T), range(T))

sim = AerSimulator()
counts = sim.run(transpile(qc, sim), shots=4096).result().get_counts()

def energy_from_phase(est):
    base = -2 * np.pi * est / t0
    step = 2 * np.pi / t0
    n = round((base - E_exact) / step)
    return base - step * n

best = max(counts, key=counts.get)
est = int(best, 2) / 2 ** T
E = energy_from_phase(est)
print(f"Estimated phase: {est:.5f}   ->   E = {E:.4f} Ha")
print(f"Exact energy:    {E_exact:.4f} Ha   error = {abs(E - E_exact)*1000:.1f} mHa")

plot_histogram(counts, title="QPE: measured eigenphase")
`,
        validate: ({ code, stdout, stderr, imageCount }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/plot_histogram/.test(code)) return { pass: false, message: 'Plot the phase distribution with plot_histogram(counts).' }
          if (!imageCount) return { pass: false, message: 'No chart was made. Make sure plot_histogram runs.' }
          const m = stdout.match(/error\s*=\s*([\d.]+)\s*mHa/)
          if (!m || parseFloat(m[1]) > 30) return { pass: false, message: 'Energy error should be small (try more counting qubits T if needed).' }
          return { pass: true, message: 'Project done. You read a molecular energy out of a quantum phase with QPE.' }
        },
      },
    ],
    challenges: [
      'Sweep T from 3 to 8 and watch the histogram peak sharpen and the energy error shrink by about half per extra qubit.',
      'Set phi to a value that is NOT a t-bit fraction (say 0.31) and see the peak spread over neighbouring outcomes — that is QPE leakage.',
      'Change t0 and confirm the recovered energy stays the same: the phase rescales but E = -2*pi*phi/t0 is invariant.',
      'Prepare the target in a superposition of two eigenstates and watch QPE return TWO peaks, one per eigenphase.',
    ],
    expectedOutput:
      'For phi = 1/8 with T = 4 the outcome 0010 (= 2, so 2/16 = 1/8) dominates with near-certainty. In the chemistry step, T = 6 counting qubits recover E ≈ -1.137 Ha for H₂ within a few mHa, and the histogram shows a single sharp eigenphase peak. The Lab lets you drag the true phase, add counting qubits, and run the estimation to watch the peak narrow.',
    paper: {
      cite: 'Quantum algorithm providing exponential speed increase for finding eigenvalues and eigenvectors by Abrams & Lloyd (1999)',
      arxiv: 'quant-ph/9807070',
    },
  },

  'portfolio-optimization-quantum-finance': {
    slug: 'portfolio-optimization-quantum-finance',
    level: 'intermediate',
    levelLabel: 'Intermediate',
    tag: 'Finance',
    title: 'Portfolio Optimization with QAOA / VQE (Quantum Finance)',
    summary:
      'Choose the basket of assets that earns the most return for the least risk — the classic mean-variance problem at the heart of finance. You encode "asset i is in or out" as a binary variable x_i \\in \\{0,1\\} and minimize the QUBO energy E(x) = q\\,x^{T}\\Sigma x - \\mu^{T}x + \\lambda(\\sum_i x_i - B)^2, where \\mu are expected returns, \\Sigma is the covariance, q is your risk aversion, B is the budget (how many to hold) and \\lambda enforces it. That QUBO maps straight onto an Ising Hamiltonian you can solve with QAOA or VQE, then benchmark against the exact classical eigensolver. The Lab lets you build your own market, set the trade-offs, and watch both quantum solvers hunt for the optimal portfolio.',
    estimate: '45 to 60 min',
    concepts: ['QUBO / Ising encoding', 'Mean-variance optimization', 'Penalty constraints', 'QAOA vs VQE', 'Risk-return trade-off'],
    objectives: [
      'Encode portfolio selection as a QUBO E(x) = q\\,x^{T}\\Sigma x - \\mu^{T}x + \\lambda(\\sum_i x_i - B)^2 and brute-force the exact optimum.',
      'Map the QUBO to an Ising Hamiltonian (x_i = (1 - Z_i)/2) of Z and ZZ terms.',
      'Solve it with QAOA: alternate the cost and mixer layers and tune the angles to minimize the energy.',
      'Solve the same Hamiltonian with a VQE hardware-efficient ansatz, and compare both against the classical answer.',
    ],
    steps: [
      {
        title: 'Write risk and return as a QUBO',
        body:
          'Each asset gets a bit: x_i = 1 if you hold it, 0 if not. The expected return of a basket is \\mu^{T}x and its risk is the variance x^{T}\\Sigma x, where \\Sigma is the covariance matrix (how the assets move together). Mean-variance optimization trades them off: minimize q\\,x^{T}\\Sigma x - \\mu^{T}x. The risk-aversion knob q says how much you fear volatility versus chasing return.',
      },
      {
        title: 'Add the budget as a penalty',
        body:
          'A real portfolio has a budget — say "hold exactly B assets". You cannot write that constraint directly into a QUBO, so you add a penalty \\lambda(\\sum_i x_i - B)^2 that is zero when the budget is met and grows fast otherwise. Make \\lambda large enough and every low-energy solution automatically respects the budget. This penalty trick is how constrained optimization becomes an unconstrained QUBO.',
      },
      {
        title: 'Turn the QUBO into an Ising Hamiltonian',
        body:
          'Substituting x_i = (1 - Z_i)/2 turns the QUBO into an Ising Hamiltonian H = \\sum_i h_i Z_i + \\sum_{i<j} J_{ij} Z_i Z_j + \\text{const}. The single-Z terms come from returns and the diagonal/penalty pieces; the ZZ couplings come from the covariance and the penalty cross-terms. The ground state of H is the optimal portfolio — exactly the object QAOA and VQE are built to find.',
      },
      {
        title: 'Solve it two ways and benchmark',
        body:
          'QAOA alternates a cost layer e^{-i\\gamma H} with a mixer e^{-i\\beta \\sum X} and tunes \\gamma,\\beta to push the state onto the ground state. VQE instead trains a flexible hardware-efficient ansatz to minimize \\langle H\\rangle. Both are hybrid quantum-classical loops. Because the problem is small you can also diagonalize H exactly — the classical eigensolver — and see how close each quantum method gets.',
      },
    ],
    codeTrack: [
      {
        title: 'Build the market and the exact optimum',
        goal: 'Define returns and a covariance, write the QUBO energy E(x), and brute-force the best portfolio (the exact classical answer QAOA/VQE must match).',
        hint: 'Loop over all 2**N baskets with itertools.product([0,1], repeat=N) and keep the lowest energy.',
        code: `# Step 1: the market and a brute-force optimum
# Binary selection x_i in {0,1}. We MINIMIZE
#   E(x) = q * x^T Sigma x  -  mu . x  +  lam * (sum(x) - B)^2
import numpy as np
from itertools import product

mu = np.array([0.12, 0.09, 0.10, 0.05])          # expected returns
sigma = np.array([0.20, 0.15, 0.25, 0.12])        # volatilities
corr = np.array([[1.0, 0.5, 0.4, -0.2],
                 [0.5, 1.0, 0.4, -0.1],
                 [0.4, 0.4, 1.0,  0.0],
                 [-0.2, -0.1, 0.0, 1.0]])
Sigma = corr * np.outer(sigma, sigma)             # covariance matrix
N, q, lam, B = 4, 2.5, 1.0, 2

def energy(x):
    x = np.array(x)
    return q * x @ Sigma @ x - mu @ x + lam * (x.sum() - B) ** 2

# TODO: brute-force the minimum-energy portfolio over all 2**N baskets
# best = min(product([0, 1], repeat=N), key=energy)
best = (0,) * N

print("Optimal basket:", best, " energy:", round(energy(best), 4))
print("Return:", round(float(mu @ np.array(best)), 4),
      " risk:", round(float(np.sqrt(np.array(best) @ Sigma @ np.array(best))), 4))
`,
        solution: `# Step 1: the market and a brute-force optimum
import numpy as np
from itertools import product

mu = np.array([0.12, 0.09, 0.10, 0.05])
sigma = np.array([0.20, 0.15, 0.25, 0.12])
corr = np.array([[1.0, 0.5, 0.4, -0.2],
                 [0.5, 1.0, 0.4, -0.1],
                 [0.4, 0.4, 1.0,  0.0],
                 [-0.2, -0.1, 0.0, 1.0]])
Sigma = corr * np.outer(sigma, sigma)
N, q, lam, B = 4, 2.5, 1.0, 2

def energy(x):
    x = np.array(x)
    return q * x @ Sigma @ x - mu @ x + lam * (x.sum() - B) ** 2

best = min(product([0, 1], repeat=N), key=energy)

print("Optimal basket:", best, " energy:", round(energy(best), 4))
print("Return:", round(float(mu @ np.array(best)), 4),
      " risk:", round(float(np.sqrt(np.array(best) @ Sigma @ np.array(best))), 4))
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/product\s*\(/.test(code)) return { pass: false, message: 'Brute-force over all baskets with product([0, 1], repeat=N).' }
          const m = stdout.match(/Optimal basket:\s*\(([^)]*)\)/)
          if (!m) return { pass: false, message: 'Print the optimal basket so it can be checked.' }
          const held = m[1].split(',').filter((s) => s.trim() === '1').length
          if (held !== 2) return { pass: false, message: 'With B = 2 the optimum should hold exactly 2 assets. Check the penalty term.' }
          return { pass: true, message: 'You have the exact optimum. Now encode it as an Ising Hamiltonian.' }
        },
      },
      {
        title: 'Map the QUBO to an Ising Hamiltonian',
        goal: 'Substitute x_i = (1 - Z_i)/2 and build H as a SparsePauliOp. Confirm its smallest eigenvalue matches the brute-force optimum.',
        hint: 'Build H numerically by evaluating energy(x) on every basis state and reading off the diagonal — its argmin is the ground state.',
        code: `# Step 2: QUBO -> Ising Hamiltonian
# With x_i = (1 - Z_i)/2, the QUBO becomes H = sum_i h_i Z_i + sum_{i<j} J_ij Z_i Z_j + const.
# Here we build H as a diagonal operator and check its ground state.
import numpy as np
from itertools import product
from qiskit.quantum_info import SparsePauliOp

mu = np.array([0.12, 0.09, 0.10, 0.05])
sigma = np.array([0.20, 0.15, 0.25, 0.12])
corr = np.array([[1.0, 0.5, 0.4, -0.2],
                 [0.5, 1.0, 0.4, -0.1],
                 [0.4, 0.4, 1.0,  0.0],
                 [-0.2, -0.1, 0.0, 1.0]])
Sigma = corr * np.outer(sigma, sigma)
N, q, lam, B = 4, 2.5, 1.0, 2

def energy(x):
    x = np.array(x)
    return q * x @ Sigma @ x - mu @ x + lam * (x.sum() - B) ** 2

# diagonal Hamiltonian: H[k,k] = energy(bits of k)
diag = np.array([energy([(k >> i) & 1 for i in range(N)]) for k in range(2 ** N)])

# TODO: the ground-state energy is the smallest diagonal entry
# ground = diag.min()
ground = 0.0

gs_index = int(np.argmin(diag))
gs_bits = tuple((gs_index >> i) & 1 for i in range(N))
print("Ground-state energy:", round(float(ground), 4))
print("Ground-state basket:", gs_bits)
`,
        solution: `# Step 2: QUBO -> Ising Hamiltonian
import numpy as np
from itertools import product
from qiskit.quantum_info import SparsePauliOp

mu = np.array([0.12, 0.09, 0.10, 0.05])
sigma = np.array([0.20, 0.15, 0.25, 0.12])
corr = np.array([[1.0, 0.5, 0.4, -0.2],
                 [0.5, 1.0, 0.4, -0.1],
                 [0.4, 0.4, 1.0,  0.0],
                 [-0.2, -0.1, 0.0, 1.0]])
Sigma = corr * np.outer(sigma, sigma)
N, q, lam, B = 4, 2.5, 1.0, 2

def energy(x):
    x = np.array(x)
    return q * x @ Sigma @ x - mu @ x + lam * (x.sum() - B) ** 2

diag = np.array([energy([(k >> i) & 1 for i in range(N)]) for k in range(2 ** N)])

ground = diag.min()

gs_index = int(np.argmin(diag))
gs_bits = tuple((gs_index >> i) & 1 for i in range(N))
print("Ground-state energy:", round(float(ground), 4))
print("Ground-state basket:", gs_bits)
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/\.min\s*\(\s*\)/.test(code)) return { pass: false, message: 'Take the smallest diagonal entry: diag.min().' }
          const m = stdout.match(/Ground-state energy:\s*(-?[\d.]+)/)
          if (!m || parseFloat(m[1]) > 0) return { pass: false, message: 'The ground-state energy should be negative (returns beat risk). Check the diagonal.' }
          return { pass: true, message: 'The Ising ground state is the optimal portfolio. Now reach it with QAOA.' }
        },
      },
      {
        title: 'Solve it with QAOA',
        goal: 'Build a one-layer QAOA whose cost phases each basket by its energy, tune (gamma, beta), and recover the optimal basket as the most likely measurement.',
        hint: 'Apply a diagonal cost e^{-i*gamma*energy(x)} (via a UnitaryGate or by phasing the statevector), then an RX(2*beta) mixer on every qubit.',
        code: `# Step 3: QAOA for the portfolio
# The cost layer phases each basis state by its QUBO energy; the mixer spreads
# amplitude. We optimize (gamma, beta) to concentrate on the ground state.
import numpy as np
from qiskit import QuantumCircuit
from qiskit.circuit.library import UnitaryGate
from qiskit.quantum_info import Statevector

mu = np.array([0.12, 0.09, 0.10, 0.05])
sigma = np.array([0.20, 0.15, 0.25, 0.12])
corr = np.array([[1.0, 0.5, 0.4, -0.2],
                 [0.5, 1.0, 0.4, -0.1],
                 [0.4, 0.4, 1.0,  0.0],
                 [-0.2, -0.1, 0.0, 1.0]])
Sigma = corr * np.outer(sigma, sigma)
N, q, lam, B = 4, 2.5, 1.0, 2

diag = np.array([
    q * np.array([(k >> i) & 1 for i in range(N)]) @ Sigma @ np.array([(k >> i) & 1 for i in range(N)])
    - mu @ np.array([(k >> i) & 1 for i in range(N)])
    + lam * (sum((k >> i) & 1 for i in range(N)) - B) ** 2
    for k in range(2 ** N)
])

def qaoa_probs(gamma, beta):
    qc = QuantumCircuit(N)
    qc.h(range(N))
    cost = UnitaryGate(np.diag(np.exp(-1j * gamma * diag)), label="cost")
    qc.append(cost, range(N))
    for k in range(N):
        qc.rx(2 * beta, k)
    return Statevector(qc).probabilities()

def expected_energy(params):
    return float(qaoa_probs(*params) @ diag)

# TODO: grid-search (gamma, beta) to MINIMIZE the expected energy
# grid = np.linspace(0, np.pi, 25)
# best = min(((g, b) for g in np.linspace(0, 2*np.pi, 40) for b in grid), key=expected_energy)
best = (0.0, 0.0)

probs = qaoa_probs(*best)
top = int(np.argmax(probs))
basket = tuple((top >> i) & 1 for i in range(N))
print("Best (gamma, beta):", tuple(round(v, 3) for v in best))
print("Most likely basket:", basket, " prob:", round(float(probs[top]), 3))
`,
        solution: `# Step 3: QAOA for the portfolio
import numpy as np
from qiskit import QuantumCircuit
from qiskit.circuit.library import UnitaryGate
from qiskit.quantum_info import Statevector

mu = np.array([0.12, 0.09, 0.10, 0.05])
sigma = np.array([0.20, 0.15, 0.25, 0.12])
corr = np.array([[1.0, 0.5, 0.4, -0.2],
                 [0.5, 1.0, 0.4, -0.1],
                 [0.4, 0.4, 1.0,  0.0],
                 [-0.2, -0.1, 0.0, 1.0]])
Sigma = corr * np.outer(sigma, sigma)
N, q, lam, B = 4, 2.5, 1.0, 2

diag = np.array([
    q * np.array([(k >> i) & 1 for i in range(N)]) @ Sigma @ np.array([(k >> i) & 1 for i in range(N)])
    - mu @ np.array([(k >> i) & 1 for i in range(N)])
    + lam * (sum((k >> i) & 1 for i in range(N)) - B) ** 2
    for k in range(2 ** N)
])

def qaoa_probs(gamma, beta):
    qc = QuantumCircuit(N)
    qc.h(range(N))
    cost = UnitaryGate(np.diag(np.exp(-1j * gamma * diag)), label="cost")
    qc.append(cost, range(N))
    for k in range(N):
        qc.rx(2 * beta, k)
    return Statevector(qc).probabilities()

def expected_energy(params):
    return float(qaoa_probs(*params) @ diag)

best = min(((g, b) for g in np.linspace(0, 2 * np.pi, 40) for b in np.linspace(0, np.pi, 25)),
           key=expected_energy)

probs = qaoa_probs(*best)
top = int(np.argmax(probs))
basket = tuple((top >> i) & 1 for i in range(N))
print("Best (gamma, beta):", tuple(round(v, 3) for v in best))
print("Most likely basket:", basket, " prob:", round(float(probs[top]), 3))
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/expected_energy/.test(code) || !/min\s*\(/.test(code)) return { pass: false, message: 'Search (gamma, beta) to minimize expected_energy.' }
          const m = stdout.match(/Most likely basket:\s*\(([^)]*)\)/)
          if (!m) return { pass: false, message: 'Print the most likely basket.' }
          const held = m[1].split(',').filter((s) => s.trim() === '1').length
          if (held !== 2) return { pass: false, message: 'QAOA should land on a 2-asset basket. Tune the angles more finely.' }
          return { pass: true, message: 'QAOA found the budgeted optimum. Now benchmark VQE against it.' }
        },
      },
      {
        title: 'Benchmark VQE and chart the result',
        goal: 'Solve the same Hamiltonian with a VQE hardware-efficient ansatz, compare QAOA / VQE / exact, and plot the portfolio probabilities.',
        hint: 'Use a TwoLocal(RY, CZ) ansatz; minimize <H> = probs . diag over its parameters, then plot the final distribution with plt.bar.',
        code: `# Step 4: VQE benchmark + chart
import numpy as np
from qiskit import QuantumCircuit
from qiskit.circuit.library import TwoLocal
from qiskit.quantum_info import Statevector
from scipy.optimize import minimize
import matplotlib.pyplot as plt

mu = np.array([0.12, 0.09, 0.10, 0.05])
sigma = np.array([0.20, 0.15, 0.25, 0.12])
corr = np.array([[1.0, 0.5, 0.4, -0.2],
                 [0.5, 1.0, 0.4, -0.1],
                 [0.4, 0.4, 1.0,  0.0],
                 [-0.2, -0.1, 0.0, 1.0]])
Sigma = corr * np.outer(sigma, sigma)
N, q, lam, B = 4, 2.5, 1.0, 2

diag = np.array([
    q * np.array([(k >> i) & 1 for i in range(N)]) @ Sigma @ np.array([(k >> i) & 1 for i in range(N)])
    - mu @ np.array([(k >> i) & 1 for i in range(N)])
    + lam * (sum((k >> i) & 1 for i in range(N)) - B) ** 2
    for k in range(2 ** N)
])
exact = float(diag.min())

ansatz = TwoLocal(N, "ry", "cz", reps=2, entanglement="linear")

def vqe_energy(params):
    qc = ansatz.assign_parameters(params)
    return float(Statevector(qc).probabilities() @ diag)

x0 = np.random.RandomState(0).uniform(0, np.pi, ansatz.num_parameters)
res = minimize(vqe_energy, x0, method="COBYLA", options={"maxiter": 400})
probs = Statevector(ansatz.assign_parameters(res.x)).probabilities()
top = int(np.argmax(probs))
basket = tuple((top >> i) & 1 for i in range(N))

print(f"Exact ground energy: {exact:.4f}")
print(f"VQE energy:          {res.fun:.4f}   basket {basket}")
print(f"Gap to exact:        {abs(res.fun - exact):.4f}")

# TODO: bar-chart the portfolio probabilities
# labels = ["".join(str((k >> i) & 1) for i in range(N)) for k in range(2 ** N)]
# plt.bar(labels, probs); plt.xticks(rotation=90); plt.title("VQE portfolio distribution")
`,
        solution: `# Step 4: VQE benchmark + chart
import numpy as np
from qiskit import QuantumCircuit
from qiskit.circuit.library import TwoLocal
from qiskit.quantum_info import Statevector
from scipy.optimize import minimize
import matplotlib.pyplot as plt

mu = np.array([0.12, 0.09, 0.10, 0.05])
sigma = np.array([0.20, 0.15, 0.25, 0.12])
corr = np.array([[1.0, 0.5, 0.4, -0.2],
                 [0.5, 1.0, 0.4, -0.1],
                 [0.4, 0.4, 1.0,  0.0],
                 [-0.2, -0.1, 0.0, 1.0]])
Sigma = corr * np.outer(sigma, sigma)
N, q, lam, B = 4, 2.5, 1.0, 2

diag = np.array([
    q * np.array([(k >> i) & 1 for i in range(N)]) @ Sigma @ np.array([(k >> i) & 1 for i in range(N)])
    - mu @ np.array([(k >> i) & 1 for i in range(N)])
    + lam * (sum((k >> i) & 1 for i in range(N)) - B) ** 2
    for k in range(2 ** N)
])
exact = float(diag.min())

ansatz = TwoLocal(N, "ry", "cz", reps=2, entanglement="linear")

def vqe_energy(params):
    qc = ansatz.assign_parameters(params)
    return float(Statevector(qc).probabilities() @ diag)

x0 = np.random.RandomState(0).uniform(0, np.pi, ansatz.num_parameters)
res = minimize(vqe_energy, x0, method="COBYLA", options={"maxiter": 400})
probs = Statevector(ansatz.assign_parameters(res.x)).probabilities()
top = int(np.argmax(probs))
basket = tuple((top >> i) & 1 for i in range(N))

print(f"Exact ground energy: {exact:.4f}")
print(f"VQE energy:          {res.fun:.4f}   basket {basket}")
print(f"Gap to exact:        {abs(res.fun - exact):.4f}")

labels = ["".join(str((k >> i) & 1) for i in range(N)) for k in range(2 ** N)]
plt.bar(labels, probs)
plt.xticks(rotation=90)
plt.title("VQE portfolio distribution")
`,
        validate: ({ code, stdout, stderr, imageCount }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/minimize\s*\(/.test(code)) return { pass: false, message: 'Optimize the ansatz with minimize(vqe_energy, ...).' }
          if (!/plt\.bar|plot_histogram/.test(code)) return { pass: false, message: 'Chart the portfolio probabilities with plt.bar(labels, probs).' }
          if (!imageCount) return { pass: false, message: 'No chart was made. Make sure the bar chart renders.' }
          const m = stdout.match(/Gap to exact:\s*([\d.]+)/)
          if (!m || parseFloat(m[1]) > 0.05) return { pass: false, message: 'VQE should land within ~0.05 of the exact energy. Try more iterations or another seed.' }
          return { pass: true, message: 'Project done. You solved a portfolio problem with QAOA and VQE and matched the exact optimum.' }
        },
      },
    ],
    challenges: [
      'Sweep the risk aversion q from 0 to 6 and watch the optimal basket shift from high-return tech toward low-risk bonds and gold.',
      'Change the budget B and confirm the penalty λ keeps every low-energy solution at exactly B holdings — then lower λ and watch the constraint break.',
      'Add two more assets (N = 6) and compare how QAOA depth p and VQE ansatz reps affect the gap to the exact optimum.',
      'Replace equal weights with continuous weights via a few qubits per asset (a fixed-point encoding) and re-derive the QUBO.',
    ],
    expectedOutput:
      'For the 4-asset market with q = 2.5, B = 2, λ = 1 the exact optimum holds 2 assets with a negative energy (return beating penalized risk). A well-tuned p = 1 QAOA and a 2-rep VQE both concentrate probability on that same basket, within a few percent of the exact ground energy. The Lab lets you rebuild the market, slide q / B / λ, switch between QAOA and VQE, and watch the chosen portfolio track the efficient frontier.',
    paper: {
      cite: 'Quantum Computing for Finance: State-of-the-Art and Future Prospects by Egger et al. (2020)',
      arxiv: '2006.14510',
    },
  },

  'surface-code-logical-qubit': {
    slug: 'surface-code-logical-qubit',
    level: 'advanced',
    levelLabel: 'Advanced',
    tag: 'Error Correction',
    title: 'Build a Logical Qubit with a Surface Code',
    estimate: '60 to 90 min',
    summary:
      'Real qubits are noisy, so we hide one perfect "logical" qubit inside many imperfect physical ones. The surface code lays qubits on a grid and constantly measures parity checks (stabilizers) that fire whenever an error chain ends nearby, without ever measuring the data itself. A decoder reads those syndromes and works out what to fix. In the Lab you will paint errors onto the grid by hand, watch the stabilizers light up, and run a real minimum-weight matching decoder to see whether the logical qubit survives. Then you will measure the punchline of the whole field: below a threshold error rate, a bigger code is a better code, and above it, more qubits only make things worse.',
    concepts: ['Stabilizer formalism', 'Syndrome extraction', 'Minimum-weight matching', 'Code distance', 'Threshold theorem'],
    objectives: [
      'Encode a logical qubit in the 3-qubit code and read its stabilizers Z_0Z_1 and Z_1Z_2 without disturbing the data.',
      'Decode: turn a measured syndrome into the most likely error and confirm every single-qubit error is uniquely identified.',
      'Inject errors on the 2D surface-code grid by hand and watch syndromes light up at the ends of each error chain.',
      'Run a minimum-weight matching decoder and tell a successful correction from a logical error that crossed the lattice.',
      'Measure the logical error rate vs the physical error rate and see distance-5 beat distance-3 only below threshold.',
    ],
    steps: [
      {
        title: 'Stabilizers: catch an error without looking at the qubit',
        body:
          'The trick of error correction is to measure parity, not values. The 3-qubit code stores logical |1\\rangle as |111\\rangle. Two stabilizers, Z_0Z_1 and Z_1Z_2, each report whether their pair agrees. They reveal nothing about whether the state is |000\\rangle or |111\\rangle, so the logical information is untouched, but a single bit-flip breaks the parity and lights a unique syndrome that points right at the culprit.',
      },
      {
        title: 'Decode: from syndrome to fix',
        body:
          'Each single-qubit error produces a different syndrome, so a tiny lookup table maps "what the checks said" to "which qubit to flip back". This is decoding in miniature. A distance-d code corrects up to \\lfloor (d-1)/2 \\rfloor errors; beyond that the most likely guess is wrong and you get a logical error. Hold that idea: it scales straight up to the surface code.',
      },
      {
        title: 'Paint errors on the surface code (Lab)',
        body:
          'Open the Lab and click data qubits to inject X errors on the 2D grid. The diamond stabilizers light up only where an error chain ends, so an isolated error lights two checks and a chain that reaches a boundary lights one. Nothing about the logical state leaks out, exactly as in the 3-qubit case, just spread across a grid that can tolerate many more errors.',
      },
      {
        title: 'Decode the grid and survive (Lab)',
        body:
          'Press Decode. A minimum-weight matching decoder pairs up the lit syndromes along the shortest error chains and proposes a correction (the rings). If error + correction forms a loop, you are back to a clean state. If it forms a chain that crosses the lattice, the logical qubit has silently flipped, a logical error. Try to break it: how many errors can d = 3 survive versus d = 5?',
      },
      {
        title: 'Find the threshold',
        body:
          'Run thousands of random trials at each physical error rate and plot the logical error rate for d = 3 and d = 5. Below a critical rate (the threshold) the bigger code wins and the curves diverge downward; above it they cross and more qubits hurt. This crossing is the whole reason fault tolerance is possible, and why every hardware roadmap chases physical error rates below threshold.',
      },
    ],
    codeTrack: [
      {
        title: 'Measure the stabilizers',
        goal: 'Add the two parity checks Z_0Z_1 and Z_1Z_2 to the 3-qubit code so each single bit-flip produces a distinct, non-zero syndrome.',
        hint: 'A ZZ parity onto an ancilla is two CNOTs into it: qc.cx(0, 3); qc.cx(1, 3) for Z_0Z_1, and qc.cx(1, 4); qc.cx(2, 4) for Z_1Z_2.',
        code: `# Step 1: stabilizers of the 3-qubit bit-flip code
# Logical |1> = |111>. Two stabilizers Z0 Z1 and Z1 Z2 measure parity into two
# ancilla qubits. They never reveal the data, only whether neighbours agree.
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

def syndrome_for(error_qubit):
    qc = QuantumCircuit(5, 2)            # 3 data qubits (0,1,2) + 2 ancillas (3,4)
    qc.x(0); qc.cx(0, 1); qc.cx(0, 2)   # encode logical |1> = |111>
    if error_qubit is not None:
        qc.x(error_qubit)               # inject a single bit-flip

    # TODO: measure the two stabilizers into the ancillas
    #   Z0 Z1 parity -> ancilla 3
    #   Z1 Z2 parity -> ancilla 4
    # qc.cx(0, 3); qc.cx(1, 3)
    # qc.cx(1, 4); qc.cx(2, 4)

    qc.measure(3, 0); qc.measure(4, 1)
    counts = AerSimulator().run(qc, shots=200).result().get_counts()
    return max(counts, key=counts.get)

for e in [None, 0, 1, 2]:
    print(f"error on {str(e):>4} -> syndrome {syndrome_for(e)}")
`,
        solution: `# Step 1: stabilizers of the 3-qubit bit-flip code
# Logical |1> = |111>. Two stabilizers Z0 Z1 and Z1 Z2 measure parity into two
# ancilla qubits. They never reveal the data, only whether neighbours agree.
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

def syndrome_for(error_qubit):
    qc = QuantumCircuit(5, 2)            # 3 data qubits (0,1,2) + 2 ancillas (3,4)
    qc.x(0); qc.cx(0, 1); qc.cx(0, 2)   # encode logical |1> = |111>
    if error_qubit is not None:
        qc.x(error_qubit)               # inject a single bit-flip

    qc.cx(0, 3); qc.cx(1, 3)            # Z0 Z1 parity -> ancilla 3
    qc.cx(1, 4); qc.cx(2, 4)            # Z1 Z2 parity -> ancilla 4

    qc.measure(3, 0); qc.measure(4, 1)
    counts = AerSimulator().run(qc, shots=200).result().get_counts()
    return max(counts, key=counts.get)

for e in [None, 0, 1, 2]:
    print(f"error on {str(e):>4} -> syndrome {syndrome_for(e)}")
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/\.cx\s*\(/.test(code)) return { pass: false, message: 'Add the stabilizer CNOTs into the ancillas.' }
          const syns = [...stdout.matchAll(/syndrome\s+(\d{2})/g)].map((m) => m[1])
          if (syns.length < 4) return { pass: false, message: 'Print a syndrome for the no-error case and each of the three qubits.' }
          const none = syns[0]
          const errs = syns.slice(1)
          if (none !== '00') return { pass: false, message: 'With no error the syndrome should be 00. Check the encode step.' }
          if (new Set(errs).size !== 3 || errs.includes('00')) {
            return { pass: false, message: 'Each single error should give a different non-zero syndrome. Check both stabilizers.' }
          }
          return { pass: true, message: 'Three distinct syndromes — each error points to itself. Now decode them.' }
        },
      },
      {
        title: 'Decode the syndrome',
        goal: 'Build the lookup table from syndrome to error location, then confirm all three single-qubit errors are correctly identified.',
        hint: 'Build the table by measuring the syndrome of each known error: table = { syndrome_for(e): e for e in [None, 0, 1, 2] }. Then predicted = table.get(s).',
        code: `# Step 2: decoding = syndrome -> most likely error
# Every single-qubit error gives a unique syndrome, so a small lookup table
# turns "what the checks said" into "which qubit to flip back".
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

def syndrome_for(error_qubit):
    qc = QuantumCircuit(5, 2)
    qc.x(0); qc.cx(0, 1); qc.cx(0, 2)
    if error_qubit is not None:
        qc.x(error_qubit)
    qc.cx(0, 3); qc.cx(1, 3)
    qc.cx(1, 4); qc.cx(2, 4)
    qc.measure(3, 0); qc.measure(4, 1)
    counts = AerSimulator().run(qc, shots=200).result().get_counts()
    return max(counts, key=counts.get)

# TODO: build the decoder lookup table {syndrome: error_qubit}
# table = { syndrome_for(e): e for e in [None, 0, 1, 2] }
table = {}

identified = 0
for true_error in [0, 1, 2]:
    s = syndrome_for(true_error)
    predicted = table.get(s)            # decode the measured syndrome
    ok = predicted == true_error
    identified += ok
    print(f"error {true_error}: syndrome {s} -> decoded as {predicted}  {'OK' if ok else 'WRONG'}")

print(f"identified {identified} / 3 single-qubit errors")
`,
        solution: `# Step 2: decoding = syndrome -> most likely error
# Every single-qubit error gives a unique syndrome, so a small lookup table
# turns "what the checks said" into "which qubit to flip back".
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

def syndrome_for(error_qubit):
    qc = QuantumCircuit(5, 2)
    qc.x(0); qc.cx(0, 1); qc.cx(0, 2)
    if error_qubit is not None:
        qc.x(error_qubit)
    qc.cx(0, 3); qc.cx(1, 3)
    qc.cx(1, 4); qc.cx(2, 4)
    qc.measure(3, 0); qc.measure(4, 1)
    counts = AerSimulator().run(qc, shots=200).result().get_counts()
    return max(counts, key=counts.get)

table = { syndrome_for(e): e for e in [None, 0, 1, 2] }   # decoder lookup

identified = 0
for true_error in [0, 1, 2]:
    s = syndrome_for(true_error)
    predicted = table.get(s)            # decode the measured syndrome
    ok = predicted == true_error
    identified += ok
    print(f"error {true_error}: syndrome {s} -> decoded as {predicted}  {'OK' if ok else 'WRONG'}")

print(f"identified {identified} / 3 single-qubit errors")
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/table\s*\[|table\.get|table\s*=\s*\{[^}]*syndrome_for/.test(code)) {
            return { pass: false, message: 'Build and use the decoder table mapping syndrome -> error.' }
          }
          const m = stdout.match(/identified\s+(\d)\s*\/\s*3/)
          if (!m || Number(m[1]) !== 3) return { pass: false, message: 'All 3 single-qubit errors should be identified. Check the lookup table.' }
          return { pass: true, message: 'Perfect decoding. Now scale the idea to the 2D grid in the Lab, and measure the threshold below.' }
        },
      },
      {
        title: 'Measure the threshold',
        goal: 'Monte-Carlo the logical error rate for distance 1, 3 and 5, then plot it against the physical error rate. Below threshold, the bigger code wins.',
        hint: 'A repetition-code decoder is a majority vote: a logical error happens when more than half the qubits flip, i.e. flips > d/2.',
        code: `# Step 3: logical error rate vs physical error rate (the threshold)
# We sample random bit-flips on a distance-d repetition code and decode by
# majority vote. Below the threshold, raising d crushes the logical error rate.
import numpy as np
import matplotlib.pyplot as plt

rng = np.random.default_rng(0)

def logical_error_rate(d, p, trials=20000):
    errors = rng.random((trials, d)) < p     # each of d qubits flips with prob p
    flips = errors.sum(axis=1)
    # TODO: a logical error occurs when the MAJORITY of the d qubits flipped
    # return float((flips > d / 2).mean())
    return 0.0

ps = np.linspace(0.02, 0.5, 13)
plt.figure()
for d in (1, 3, 5):
    rates = [logical_error_rate(d, p) for p in ps]
    plt.plot(ps, rates, marker="o", label=f"d = {d}")
    print(f"d={d}: rate at p=0.1 is {logical_error_rate(d, 0.1):.4f}")

plt.plot(ps, ps, "k--", alpha=0.4, label="break-even")
plt.xlabel("physical error rate p"); plt.ylabel("logical error rate")
plt.title("Repetition-code threshold"); plt.legend()
`,
        solution: `# Step 3: logical error rate vs physical error rate (the threshold)
# We sample random bit-flips on a distance-d repetition code and decode by
# majority vote. Below the threshold, raising d crushes the logical error rate.
import numpy as np
import matplotlib.pyplot as plt

rng = np.random.default_rng(0)

def logical_error_rate(d, p, trials=20000):
    errors = rng.random((trials, d)) < p     # each of d qubits flips with prob p
    flips = errors.sum(axis=1)
    return float((flips > d / 2).mean())      # majority-vote decoder fails

ps = np.linspace(0.02, 0.5, 13)
plt.figure()
for d in (1, 3, 5):
    rates = [logical_error_rate(d, p) for p in ps]
    plt.plot(ps, rates, marker="o", label=f"d = {d}")
    print(f"d={d}: rate at p=0.1 is {logical_error_rate(d, 0.1):.4f}")

plt.plot(ps, ps, "k--", alpha=0.4, label="break-even")
plt.xlabel("physical error rate p"); plt.ylabel("logical error rate")
plt.title("Repetition-code threshold"); plt.legend()
`,
        validate: ({ stdout, stderr, imageCount }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!imageCount) return { pass: false, message: 'No plot was made. Make sure the threshold chart renders.' }
          const rates = {}
          for (const m of stdout.matchAll(/d=(\d):\s*rate at p=0\.1 is\s*([\d.]+)/g)) rates[m[1]] = parseFloat(m[2])
          if (!(rates['3'] >= 0) || !(rates['5'] >= 0)) return { pass: false, message: 'Print the logical error rate for each distance.' }
          if (!(rates['5'] < rates['3'])) return { pass: false, message: 'At p = 0.1 the d=5 rate should be below d=3. Use the majority-vote decoder.' }
          return { pass: true, message: 'Below threshold, distance-5 beats distance-3 — fault tolerance in one chart.' }
        },
      },
      {
        title: 'The real surface code with Stim',
        goal: 'Generate the actual rotated surface-code memory circuit with Stim for distance 3 and 5, and sample its detection events — the real object your Lab decodes.',
        hint: 'Use stim.Circuit.generated("surface_code:rotated_memory_z", distance=d, rounds=d, after_clifford_depolarization=p), then circuit.compile_detector_sampler().sample(shots).',
        code: `# Step 4: the real rotated surface code (Stim)
# This is the same code you painted errors on in the Lab. Stim builds the full
# stabilizer-measurement circuit; we sample its detection events (syndromes).
import stim

P = 0.05  # physical depolarizing error rate per gate

for d in (3, 5):
    # TODO: generate the rotated surface-code memory experiment for distance d
    # circuit = stim.Circuit.generated(
    #     "surface_code:rotated_memory_z",
    #     distance=d, rounds=d, after_clifford_depolarization=P,
    # )
    circuit = None

    detections = circuit.compile_detector_sampler().sample(2000)
    print(f"d={d}: {circuit.num_qubits} qubits, "
          f"{circuit.num_detectors} detectors, "
          f"detection fraction {detections.mean():.3f}")
`,
        solution: `# Step 4: the real rotated surface code (Stim)
# This is the same code you painted errors on in the Lab. Stim builds the full
# stabilizer-measurement circuit; we sample its detection events (syndromes).
import stim

P = 0.05  # physical depolarizing error rate per gate

for d in (3, 5):
    circuit = stim.Circuit.generated(
        "surface_code:rotated_memory_z",
        distance=d, rounds=d, after_clifford_depolarization=P,
    )

    detections = circuit.compile_detector_sampler().sample(2000)
    print(f"d={d}: {circuit.num_qubits} qubits, "
          f"{circuit.num_detectors} detectors, "
          f"detection fraction {detections.mean():.3f}")
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/stim\.Circuit\.generated/.test(code)) return { pass: false, message: 'Generate the circuit with stim.Circuit.generated(...).' }
          const rows = [...stdout.matchAll(/d=(\d):\s*(\d+)\s*qubits/g)].map((m) => [Number(m[1]), Number(m[2])])
          const d3 = rows.find((r) => r[0] === 3)
          const d5 = rows.find((r) => r[0] === 5)
          if (!d3 || !d5) return { pass: false, message: 'Print the qubit count for both d=3 and d=5.' }
          if (!(d5[1] > d3[1])) return { pass: false, message: 'Distance 5 should use more physical qubits than distance 3.' }
          return { pass: true, message: 'Project done. You built logical qubits from the 3-qubit code up to the real surface code, decoded them, and measured the threshold.' }
        },
      },
    ],
    challenges: [
      'In the Lab, find the shortest error chain that causes a logical error at d = 3, then confirm d = 5 survives that same chain.',
      'Push the threshold sweep to higher p and read off where the d=3 and d=5 curves cross — that crossing is the code threshold.',
      'Extend the 3-qubit decoder to the 5-qubit repetition code and verify it corrects any two bit-flips.',
      'In Stim, sweep the depolarizing rate P and watch the detection fraction climb — more physical noise means more syndromes for the decoder to match.',
      'Read the Google d=3 vs d=5 result (arXiv:2207.06431): their logical error rate dropped with distance, the first below-threshold demonstration on hardware.',
    ],
    expectedOutput:
      'Step 1 gives 00 for no error and three different non-zero syndromes for the three qubits. Step 2 identifies all 3/3 single-qubit errors. Step 3 plots logical error rate vs physical rate with d=5 well below d=3 below threshold (and crossing near p=0.5). Step 4 builds the real rotated surface code: 17 data + ancilla qubits at d=3 growing to far more at d=5. In the Lab, sparse errors are always corrected, dense errors trigger logical failures, and the threshold sweep shows distance-5 overtaking distance-3 only below ~10%.',
    paper: {
      cite: 'Suppressing quantum errors by scaling a surface code logical qubit by Google Quantum AI / Acharya et al. (2022)',
      arxiv: '2207.06431',
    },
  },

  'hhl-linear-systems': {
    slug: 'hhl-linear-systems',
    level: 'advanced',
    levelLabel: 'Advanced',
    tag: 'Linear Systems',
    title: 'HHL Algorithm for Solving Small Linear Systems',
    estimate: '55 to 70 min',
    summary:
      'Solve a linear system A x = b on a quantum computer — without ever writing down x. The Harrow–Hassidim–Lloyd (HHL) algorithm prepares the right-hand side as a quantum state |b\\rangle, uses quantum phase estimation to expose the eigenvalues \\lambda_j of A, then rotates an ancilla qubit by an angle whose sine is C/\\lambda_j so each eigencomponent is multiplied by 1/\\lambda_j. Uncomputing the phase estimation and post-selecting the ancilla in |1\\rangle leaves a state proportional to A^{-1}b = x. The headline is an exponential speedup, but the fine print is the real lesson: it needs efficient state preparation, a well-conditioned matrix (small \\kappa), sparsity, and you only ever read out an expectation value \\langle x|M|x\\rangle, never the full vector. You will build it end-to-end for a 2×2 system and measure exactly where the speedup lives and where it leaks away.',
    concepts: ['Quantum phase estimation', 'Eigenvalue inversion', 'Ancilla rotation', 'Condition number', 'Post-selection & readout'],
    objectives: [
      'Prepare |b\\rangle and solve A x = b classically for reference, noting the condition number \\kappa = \\lambda_{max}/\\lambda_{min}.',
      'Use QPE with controlled-e^{iAt} to write the eigenvalues of A into a clock register.',
      'Rotate an ancilla by \\theta = 2\\arcsin(C/\\lambda) so each eigencomponent is scaled by 1/\\lambda, then uncompute the clock.',
      'Post-select the ancilla in |1\\rangle and confirm the recovered state matches A^{-1}b, then study how \\kappa and clock qubits control success and fidelity.',
    ],
    steps: [
      {
        title: 'Encode the problem as quantum states',
        body:
          'A x = b becomes a quantum problem the moment you write the right-hand side as a normalised state |b\\rangle = \\sum_j b_j |u_j\\rangle in the eigenbasis of the Hermitian matrix A, where A|u_j\\rangle = \\lambda_j |u_j\\rangle. The exact solution is x = A^{-1}b = \\sum_j (b_j/\\lambda_j)|u_j\\rangle — every eigencomponent divided by its eigenvalue. HHL\\u2019s whole job is to apply that 1/\\lambda factor with quantum gates.',
      },
      {
        title: 'Expose the eigenvalues with phase estimation',
        body:
          'You cannot divide by an eigenvalue you cannot see. Simulating U = e^{iAt} makes A\\u2019s eigenvalues into phases: U|u_j\\rangle = e^{i\\lambda_j t}|u_j\\rangle. Quantum phase estimation on U, controlled by a clock register, writes an estimate \\hat\\lambda_j of each eigenvalue into that register — entangled with the matching |u_j\\rangle. Pick t so the eigenvalues land cleanly on the clock grid.',
      },
      {
        title: 'Invert the eigenvalues on an ancilla',
        body:
          'Add one ancilla qubit and apply a rotation controlled by the clock value: RY with angle \\theta = 2\\arcsin(C/\\hat\\lambda). That puts amplitude C/\\hat\\lambda on the ancilla being |1\\rangle for each eigencomponent — exactly the 1/\\lambda weighting the solution needs (C is a constant chosen \\le \\lambda_{min} so the sine is valid). Then run phase estimation in reverse to disentangle and reset the clock.',
      },
      {
        title: 'Read out — and respect the fine print',
        body:
          'Measure the ancilla. When it reads |1\\rangle (probability \\propto \\sum_j |b_j|^2 (C/\\lambda_j)^2), the system register holds |x\\rangle \\propto A^{-1}b. That success probability shrinks like 1/\\kappa^2, so ill-conditioned matrices make post-selection rare; too few clock qubits blur \\hat\\lambda and cost fidelity; and you only ever extract \\langle x|M|x\\rangle, not all of x. Those four caveats — state prep, condition number, sparsity, readout — are why HHL\\u2019s exponential speedup is real but narrow.',
      },
    ],
    codeTrack: [
      {
        title: 'Set up the system and solve it classically',
        goal: 'Define A and b, prepare the normalised state |b\\rangle, and solve A x = b classically for the reference answer and the condition number \\kappa.',
        hint: 'Use np.linalg.solve(A, b) for x and np.linalg.eigvalsh(A) for the eigenvalues; kappa = lambda_max / lambda_min.',
        code: `# Step 1: the linear system, classically
# HHL solves A x = b. We use the well-conditioned textbook matrix whose
# eigenvalues are exactly 2/3 and 4/3, so phase estimation will be exact.
import numpy as np

A = np.array([[1.0, -1/3],
              [-1/3, 1.0]])
b = np.array([1.0, 0.0])
b_state = b / np.linalg.norm(b)      # |b> must be a unit vector

# TODO: solve the system and read off the eigenvalues / condition number
# x = np.linalg.solve(A, b)
# evals = np.linalg.eigvalsh(A)
# kappa = evals.max() / evals.min()
x = np.zeros(2)
evals = np.zeros(2)
kappa = 0.0

print("Prepared |b> =", np.round(b_state, 3))
print("Classical x  =", np.round(x, 4))
print("Eigenvalues  =", np.round(evals, 4), " condition number kappa =", round(float(kappa), 3))
`,
        solution: `# Step 1: the linear system, classically
import numpy as np

A = np.array([[1.0, -1/3],
              [-1/3, 1.0]])
b = np.array([1.0, 0.0])
b_state = b / np.linalg.norm(b)

x = np.linalg.solve(A, b)
evals = np.linalg.eigvalsh(A)
kappa = evals.max() / evals.min()

print("Prepared |b> =", np.round(b_state, 3))
print("Classical x  =", np.round(x, 4))
print("Eigenvalues  =", np.round(evals, 4), " condition number kappa =", round(float(kappa), 3))
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/np\.linalg\.solve/.test(code)) return { pass: false, message: 'Solve the system with np.linalg.solve(A, b).' }
          const m = stdout.match(/kappa\s*=\s*([\d.]+)/)
          if (!m || Math.abs(parseFloat(m[1]) - 2) > 0.05) return { pass: false, message: 'The condition number should be 2 (eigenvalues 2/3 and 4/3). Check the eigenvalue calc.' }
          return { pass: true, message: 'System solved classically. Now expose those eigenvalues with QPE.' }
        },
      },
      {
        title: 'Read the eigenvalues with phase estimation',
        goal: 'Simulate U = e^{iAt} and run QPE on |b\\rangle so the clock register peaks at the two eigenvalues. Map each clock value y back to \\lambda = 2\\pi(y/2^{n})/t.',
        hint: 'Add controlled powers: for j in range(nl): qc.append(UnitaryGate(matrix_power(U, 2**j)).control(1), [clock[j], 0]).',
        code: `# Step 2: QPE turns eigenvalues into measurable clock values
# U = e^{iAt} has eigenvalues e^{i*lambda*t}. With t = 3*pi/4 the eigenvalues
# 2/3 and 4/3 map onto clock values y = 1 and y = 2 exactly.
import numpy as np
from scipy.linalg import expm
from qiskit import QuantumCircuit, transpile
from qiskit.circuit.library import UnitaryGate
from qiskit_aer import AerSimulator

A = np.array([[1.0, -1/3], [-1/3, 1.0]])
b = np.array([1.0, 0.0])
nl = 2                       # clock qubits
t = 3 * np.pi / 4
U = expm(1j * A * t)
clock = [1, 2]

def iqft(qc, qubits):
    n = len(qubits)
    for i in range(n // 2):
        qc.swap(qubits[i], qubits[n - 1 - i])
    for j in range(n):
        for m in range(j):
            qc.cp(-np.pi / 2 ** (j - m), qubits[m], qubits[j])
        qc.h(qubits[j])

qc = QuantumCircuit(1 + nl, nl)
qc.initialize(b / np.linalg.norm(b), 0)   # |b> on the system qubit
for q in clock:
    qc.h(q)

# TODO: controlled-U^(2^j) from clock qubit j onto the system qubit (qubit 0)
# for j in range(nl):
#     Uj = UnitaryGate(np.linalg.matrix_power(U, 2 ** j)).control(1)
#     qc.append(Uj, [clock[j], 0])

iqft(qc, clock)
qc.measure(clock, range(nl))
counts = AerSimulator().run(transpile(qc, AerSimulator()), shots=4096).result().get_counts()

for bits, n in sorted(counts.items()):
    y = int(bits, 2)
    lam = 2 * np.pi * (y / 2 ** nl) / t if y else 0.0
    print(f"  clock {bits} (y={y}) -> lambda = {lam:.3f}   {n/4096*100:4.1f}%")
print("true eigenvalues:", np.round(np.linalg.eigvalsh(A), 3))
`,
        solution: `# Step 2: QPE turns eigenvalues into measurable clock values
import numpy as np
from scipy.linalg import expm
from qiskit import QuantumCircuit, transpile
from qiskit.circuit.library import UnitaryGate
from qiskit_aer import AerSimulator

A = np.array([[1.0, -1/3], [-1/3, 1.0]])
b = np.array([1.0, 0.0])
nl = 2
t = 3 * np.pi / 4
U = expm(1j * A * t)
clock = [1, 2]

def iqft(qc, qubits):
    n = len(qubits)
    for i in range(n // 2):
        qc.swap(qubits[i], qubits[n - 1 - i])
    for j in range(n):
        for m in range(j):
            qc.cp(-np.pi / 2 ** (j - m), qubits[m], qubits[j])
        qc.h(qubits[j])

qc = QuantumCircuit(1 + nl, nl)
qc.initialize(b / np.linalg.norm(b), 0)
for q in clock:
    qc.h(q)

for j in range(nl):
    Uj = UnitaryGate(np.linalg.matrix_power(U, 2 ** j)).control(1)
    qc.append(Uj, [clock[j], 0])

iqft(qc, clock)
qc.measure(clock, range(nl))
counts = AerSimulator().run(transpile(qc, AerSimulator()), shots=4096).result().get_counts()

for bits, n in sorted(counts.items()):
    y = int(bits, 2)
    lam = 2 * np.pi * (y / 2 ** nl) / t if y else 0.0
    print(f"  clock {bits} (y={y}) -> lambda = {lam:.3f}   {n/4096*100:4.1f}%")
print("true eigenvalues:", np.round(np.linalg.eigvalsh(A), 3))
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/\.control\s*\(\s*1\s*\)/.test(code) || !/\.append\s*\(/.test(code)) {
            return { pass: false, message: 'Add the controlled-U^(2^j) powers with UnitaryGate(...).control(1).' }
          }
          const gotLo = /lambda\s*=\s*0\.6[0-9]/.test(stdout)
          const gotHi = /lambda\s*=\s*1\.3[0-9]/.test(stdout)
          if (!gotLo || !gotHi) return { pass: false, message: 'The clock should peak at lambda ≈ 0.67 and 1.33. Check the controlled powers.' }
          return { pass: true, message: 'QPE read both eigenvalues. Now invert them on an ancilla.' }
        },
      },
      {
        title: 'Invert the eigenvalues and post-select',
        goal: 'Build the full HHL circuit: QPE, an ancilla rotation \\theta = 2\\arcsin(1/y) for each clock value y, then inverse QPE. Post-select the ancilla in |1\\rangle and match the solution direction to A^{-1}b.',
        hint: 'For each y in 1..2^{nl}-1: X-mask the clock qubits that should be 0, qc.mcry(2*arcsin(1/y), clock, anc), then undo the X-mask.',
        code: `# Step 3: eigenvalue inversion + uncompute + post-selection
# The ancilla rotation puts amplitude C/lambda on |1>. Because lambda_hat = (2y/3)
# is proportional to the clock value y (with C = lambda_min), the angle is simply
# 2*arcsin(1/y). Inverse QPE disentangles the clock; post-select ancilla = 1.
import numpy as np
from scipy.linalg import expm
from qiskit import QuantumCircuit
from qiskit.circuit.library import UnitaryGate
from qiskit.quantum_info import Statevector

A = np.array([[1.0, -1/3], [-1/3, 1.0]])
b = np.array([1.0, 0.0])
nl = 2
t = 3 * np.pi / 4
U = expm(1j * A * t)
sys, clock, anc = 0, [1, 2], 3

def iqft(qc, qubits):
    n = len(qubits)
    for i in range(n // 2):
        qc.swap(qubits[i], qubits[n - 1 - i])
    for j in range(n):
        for m in range(j):
            qc.cp(-np.pi / 2 ** (j - m), qubits[m], qubits[j])
        qc.h(qubits[j])

def qpe_gate():
    qc = QuantumCircuit(1 + nl, name="QPE")
    c = list(range(1, 1 + nl))
    for q in c:
        qc.h(q)
    for j in range(nl):
        qc.append(UnitaryGate(np.linalg.matrix_power(U, 2 ** j)).control(1), [c[j], 0])
    iqft(qc, c)
    return qc.to_gate()

qc = QuantumCircuit(1 + nl + 1)
qc.initialize(b / np.linalg.norm(b), sys)
qpe = qpe_gate()
qc.append(qpe, [sys] + clock)

# TODO: ancilla rotation RY(2*arcsin(1/y)) controlled on each clock value y
# for y in range(1, 2 ** nl):
#     angle = 2 * np.arcsin(1.0 / y)
#     bits = [(y >> k) & 1 for k in range(nl)]
#     for k in range(nl):
#         if bits[k] == 0: qc.x(clock[k])
#     qc.mcry(angle, clock, anc)
#     for k in range(nl):
#         if bits[k] == 0: qc.x(clock[k])

qc.append(qpe.inverse(), [sys] + clock)

sv = Statevector(qc).data
amp0 = sv[(1 << anc)]                 # ancilla=1, clock=0, sys=0
amp1 = sv[(1 << anc) | (1 << sys)]    # ancilla=1, clock=0, sys=1
x_hhl = np.real(np.array([amp0, amp1]))
x_hhl = x_hhl / (np.linalg.norm(x_hhl) or 1)

x_true = np.linalg.solve(A, b)
x_true = x_true / np.linalg.norm(x_true)
overlap = abs(float(x_hhl @ x_true))
print("HHL solution direction :", np.round(x_hhl, 4))
print("True solution direction:", np.round(x_true, 4))
print("Direction overlap      :", round(overlap, 4))
`,
        solution: `# Step 3: eigenvalue inversion + uncompute + post-selection
import numpy as np
from scipy.linalg import expm
from qiskit import QuantumCircuit
from qiskit.circuit.library import UnitaryGate
from qiskit.quantum_info import Statevector

A = np.array([[1.0, -1/3], [-1/3, 1.0]])
b = np.array([1.0, 0.0])
nl = 2
t = 3 * np.pi / 4
U = expm(1j * A * t)
sys, clock, anc = 0, [1, 2], 3

def iqft(qc, qubits):
    n = len(qubits)
    for i in range(n // 2):
        qc.swap(qubits[i], qubits[n - 1 - i])
    for j in range(n):
        for m in range(j):
            qc.cp(-np.pi / 2 ** (j - m), qubits[m], qubits[j])
        qc.h(qubits[j])

def qpe_gate():
    qc = QuantumCircuit(1 + nl, name="QPE")
    c = list(range(1, 1 + nl))
    for q in c:
        qc.h(q)
    for j in range(nl):
        qc.append(UnitaryGate(np.linalg.matrix_power(U, 2 ** j)).control(1), [c[j], 0])
    iqft(qc, c)
    return qc.to_gate()

qc = QuantumCircuit(1 + nl + 1)
qc.initialize(b / np.linalg.norm(b), sys)
qpe = qpe_gate()
qc.append(qpe, [sys] + clock)

for y in range(1, 2 ** nl):
    angle = 2 * np.arcsin(1.0 / y)
    bits = [(y >> k) & 1 for k in range(nl)]
    for k in range(nl):
        if bits[k] == 0:
            qc.x(clock[k])
    qc.mcry(angle, clock, anc)
    for k in range(nl):
        if bits[k] == 0:
            qc.x(clock[k])

qc.append(qpe.inverse(), [sys] + clock)

sv = Statevector(qc).data
amp0 = sv[(1 << anc)]
amp1 = sv[(1 << anc) | (1 << sys)]
x_hhl = np.real(np.array([amp0, amp1]))
x_hhl = x_hhl / (np.linalg.norm(x_hhl) or 1)

x_true = np.linalg.solve(A, b)
x_true = x_true / np.linalg.norm(x_true)
overlap = abs(float(x_hhl @ x_true))
print("HHL solution direction :", np.round(x_hhl, 4))
print("True solution direction:", np.round(x_true, 4))
print("Direction overlap      :", round(overlap, 4))
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/mcry\s*\(/.test(code)) return { pass: false, message: 'Add the ancilla rotation with qc.mcry(2*arcsin(1/y), clock, anc).' }
          const m = stdout.match(/overlap\s*:\s*([\d.]+)/)
          if (!m || parseFloat(m[1]) < 0.99) return { pass: false, message: 'The HHL direction should match A⁻¹b (overlap ≈ 1). Check the rotation angles and the X-masks.' }
          return { pass: true, message: 'Post-selection recovered A⁻¹b. Now measure the solution and chart it.' }
        },
      },
      {
        title: 'Measure the solution and chart the fidelity',
        goal: 'Compute the solution fidelity |\\langle x_{HHL}|x\\rangle|^2 and plot the HHL output probabilities against the true solution.',
        hint: 'Fidelity is overlap**2. Bar-chart |x_HHL|^2 next to |x_true|^2 with plt.bar.',
        code: `# Step 4: fidelity + a picture of the recovered solution
import numpy as np
from scipy.linalg import expm
from qiskit import QuantumCircuit
from qiskit.circuit.library import UnitaryGate
from qiskit.quantum_info import Statevector
import matplotlib.pyplot as plt

A = np.array([[1.0, -1/3], [-1/3, 1.0]])
b = np.array([1.0, 0.0])
nl = 2
t = 3 * np.pi / 4
U = expm(1j * A * t)
sys, clock, anc = 0, [1, 2], 3

def iqft(qc, qubits):
    n = len(qubits)
    for i in range(n // 2):
        qc.swap(qubits[i], qubits[n - 1 - i])
    for j in range(n):
        for m in range(j):
            qc.cp(-np.pi / 2 ** (j - m), qubits[m], qubits[j])
        qc.h(qubits[j])

def qpe_gate():
    qc = QuantumCircuit(1 + nl, name="QPE")
    c = list(range(1, 1 + nl))
    for q in c:
        qc.h(q)
    for j in range(nl):
        qc.append(UnitaryGate(np.linalg.matrix_power(U, 2 ** j)).control(1), [c[j], 0])
    iqft(qc, c)
    return qc.to_gate()

qc = QuantumCircuit(1 + nl + 1)
qc.initialize(b / np.linalg.norm(b), sys)
qpe = qpe_gate()
qc.append(qpe, [sys] + clock)
for y in range(1, 2 ** nl):
    angle = 2 * np.arcsin(1.0 / y)
    bits = [(y >> k) & 1 for k in range(nl)]
    for k in range(nl):
        if bits[k] == 0:
            qc.x(clock[k])
    qc.mcry(angle, clock, anc)
    for k in range(nl):
        if bits[k] == 0:
            qc.x(clock[k])
qc.append(qpe.inverse(), [sys] + clock)

sv = Statevector(qc).data
x_hhl = np.real(np.array([sv[(1 << anc)], sv[(1 << anc) | (1 << sys)]]))
x_hhl = x_hhl / (np.linalg.norm(x_hhl) or 1)
x_true = np.linalg.solve(A, b)
x_true = x_true / np.linalg.norm(x_true)

fidelity = float(x_hhl @ x_true) ** 2
print(f"Solution fidelity |<x_HHL|x>|^2 = {fidelity:.4f}")

# TODO: bar-chart the HHL vs true solution probabilities
# idx = np.arange(2)
# plt.bar(idx - 0.18, x_true ** 2, width=0.36, label="true A^-1 b")
# plt.bar(idx + 0.18, x_hhl ** 2, width=0.36, label="HHL")
# plt.xticks(idx, ["|0>", "|1>"]); plt.ylabel("probability"); plt.legend()
# plt.title("HHL solution vs classical")
`,
        solution: `# Step 4: fidelity + a picture of the recovered solution
import numpy as np
from scipy.linalg import expm
from qiskit import QuantumCircuit
from qiskit.circuit.library import UnitaryGate
from qiskit.quantum_info import Statevector
import matplotlib.pyplot as plt

A = np.array([[1.0, -1/3], [-1/3, 1.0]])
b = np.array([1.0, 0.0])
nl = 2
t = 3 * np.pi / 4
U = expm(1j * A * t)
sys, clock, anc = 0, [1, 2], 3

def iqft(qc, qubits):
    n = len(qubits)
    for i in range(n // 2):
        qc.swap(qubits[i], qubits[n - 1 - i])
    for j in range(n):
        for m in range(j):
            qc.cp(-np.pi / 2 ** (j - m), qubits[m], qubits[j])
        qc.h(qubits[j])

def qpe_gate():
    qc = QuantumCircuit(1 + nl, name="QPE")
    c = list(range(1, 1 + nl))
    for q in c:
        qc.h(q)
    for j in range(nl):
        qc.append(UnitaryGate(np.linalg.matrix_power(U, 2 ** j)).control(1), [c[j], 0])
    iqft(qc, c)
    return qc.to_gate()

qc = QuantumCircuit(1 + nl + 1)
qc.initialize(b / np.linalg.norm(b), sys)
qpe = qpe_gate()
qc.append(qpe, [sys] + clock)
for y in range(1, 2 ** nl):
    angle = 2 * np.arcsin(1.0 / y)
    bits = [(y >> k) & 1 for k in range(nl)]
    for k in range(nl):
        if bits[k] == 0:
            qc.x(clock[k])
    qc.mcry(angle, clock, anc)
    for k in range(nl):
        if bits[k] == 0:
            qc.x(clock[k])
qc.append(qpe.inverse(), [sys] + clock)

sv = Statevector(qc).data
x_hhl = np.real(np.array([sv[(1 << anc)], sv[(1 << anc) | (1 << sys)]]))
x_hhl = x_hhl / (np.linalg.norm(x_hhl) or 1)
x_true = np.linalg.solve(A, b)
x_true = x_true / np.linalg.norm(x_true)

fidelity = float(x_hhl @ x_true) ** 2
print(f"Solution fidelity |<x_HHL|x>|^2 = {fidelity:.4f}")

idx = np.arange(2)
plt.bar(idx - 0.18, x_true ** 2, width=0.36, label="true A^-1 b")
plt.bar(idx + 0.18, x_hhl ** 2, width=0.36, label="HHL")
plt.xticks(idx, ["|0>", "|1>"])
plt.ylabel("probability")
plt.legend()
plt.title("HHL solution vs classical")
`,
        validate: ({ code, stdout, stderr, imageCount }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/plt\.bar/.test(code)) return { pass: false, message: 'Chart the solution with plt.bar.' }
          if (!imageCount) return { pass: false, message: 'No chart was made. Make sure the bar chart renders.' }
          const m = stdout.match(/fidelity[^=]*=\s*([\d.]+)/)
          if (!m || parseFloat(m[1]) < 0.99) return { pass: false, message: 'Fidelity should be ≈ 1 for this exact 2-qubit-clock case.' }
          return { pass: true, message: 'Project done. You solved A x = b end-to-end with the HHL algorithm.' }
        },
      },
    ],
    challenges: [
      'Change b (say [1, 1] or [0, 1]) and confirm HHL still returns the direction of A⁻¹b.',
      'Swap in an ill-conditioned matrix like [[1, 0.9], [0.9, 1]] and watch the ancilla success probability collapse — that is the 1/κ² cost.',
      'Raise the clock qubits to nl = 3 or 4 for a matrix whose eigenvalues are NOT exact grid points and watch the fidelity climb.',
      'Instead of reading the whole vector, estimate a single expectation value ⟨x|M|x⟩ (e.g. M = Z) — the only thing HHL actually gives you cheaply.',
    ],
    expectedOutput:
      'Step 1 reports the classical x with κ = 2. Step 2 shows the clock peaking at λ ≈ 0.67 and 1.33 (the true eigenvalues 2/3 and 4/3). Step 3 recovers a solution direction matching A⁻¹b with overlap ≈ 1.0, and Step 4 confirms fidelity ≈ 1.00 with a bar chart where the HHL and classical bars line up. In the Lab, dragging the matrix toward ±1 off-diagonal raises κ and drops the ancilla success rate, while adding clock qubits sharpens the eigenvalue snapping and lifts fidelity.',
    paper: {
      cite: 'Quantum algorithm for solving linear systems of equations by Harrow, Hassidim & Lloyd (2009)',
      arxiv: '0811.3171',
    },
  },

  'barren-plateaus-trainability': {
    slug: 'barren-plateaus-trainability',
    level: 'research',
    levelLabel: 'Research',
    tag: 'Trainability',
    title: 'Investigating Barren Plateaus in Variational Circuit Training',
    estimate: '55 to 75 min',
    summary:
      'Variational quantum algorithms only work if their cost landscape has a slope to descend. Barren plateaus are the opposite: for random, deep, hardware-efficient ansätze the cost concentrates so tightly around its mean that the gradient \\partial_\\theta C is exponentially small almost everywhere. McClean et al. proved that for a global observable the variance \\mathrm{Var}[\\partial_\\theta C] decays like 2^{-n} in the number of qubits n, so an optimizer sees a flat, featureless surface and cannot train. You will reproduce this numerically — sampling gradients of random circuits with the exact parameter-shift rule and watching the variance collapse as you grow n — then test the two headline mitigations: switching to a local cost function and using identity-block (small-angle) initialisation. This single phenomenon caps the scalability of nearly every variational QML and optimization model, so understanding exactly when it strikes is essential.',
    concepts: ['Cost-landscape concentration', 'Parameter-shift gradients', 'Gradient variance & 2-designs', 'Global vs local cost functions', 'Identity-block initialisation'],
    objectives: [
      'Build a random hardware-efficient ansatz and compute its cost \\langle\\psi(\\theta)|H|\\psi(\\theta)\\rangle exactly.',
      'Compute a single gradient component \\partial_\\theta C with the parameter-shift rule.',
      'Estimate \\mathrm{Var}[\\partial_\\theta C] over many random circuits and confirm it shrinks with qubit count.',
      'Show the global cost decays like 2^{-n} while a local cost stays trainable, and explain identity-block init as a mitigation.',
    ],
    steps: [
      {
        title: 'Build a random variational circuit',
        body:
          'A hardware-efficient ansatz alternates a layer of single-qubit rotations (each a random Pauli axis with a trainable angle) with a ladder of entangling gates. As the depth grows, a random choice of angles makes the circuit behave like a random unitary — an approximate 2-design. That randomness is exactly what flattens the landscape, so start by building one such circuit and measuring its cost \\langle\\psi(\\theta)|H|\\psi(\\theta)\\rangle for an observable H.',
      },
      {
        title: 'Take a gradient with the parameter-shift rule',
        body:
          'For a gate e^{-i\\theta P/2} the derivative of the cost is exact: \\partial_\\theta C = \\tfrac12[C(\\theta+\\tfrac\\pi2) - C(\\theta-\\tfrac\\pi2)]. No finite differences, no noise from a step size. Pick one parameter, evaluate the cost at the two shifted points, and you have the true gradient component — the quantity whose statistics decide trainability.',
      },
      {
        title: 'Measure the gradient variance',
        body:
          'A single gradient tells you nothing; its distribution does. Sample many random circuits at fixed n, compute the same gradient component in each, and take the variance. On a barren plateau the mean is ~0 and the variance is tiny — the gradients cluster around zero, so a shot-based estimate of the slope is drowned in sampling noise.',
      },
      {
        title: 'Watch it vanish — and mitigate it',
        body:
          'Repeat the variance measurement for a range of qubit counts. With a global observable the variance falls geometrically, ~2^{-n} on a log axis — the barren plateau. Then change one thing at a time: a local observable (acting on a few qubits, with a shallow circuit) keeps the variance polynomially large, and small-angle "identity-block" initialisation starts the circuit near the identity so gradients are non-vanishing. Those are the levers that make variational algorithms scalable.',
      },
    ],
    codeTrack: [
      {
        title: 'Build the ansatz and compute its cost',
        goal: 'Assemble a random hardware-efficient ansatz on n qubits and evaluate the global cost C = \\langle Z^{\\otimes n}\\rangle exactly with a statevector.',
        hint: 'Use random Pauli-rotation gates (rx/ry/rz) per qubit per layer, a CZ ladder between layers, and qiskit.quantum_info.Statevector(qc).expectation_value(Pauli("Z"*n)).',
        code: `# Step 1: a random hardware-efficient ansatz and its cost
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector, Pauli

rng = np.random.default_rng(0)

def ansatz(n, depth, angles, axes):
    qc = QuantumCircuit(n)
    for q in range(n):
        qc.ry(np.pi / 4, q)          # initial spread
    for l in range(depth):
        for q in range(n):
            g = [qc.rx, qc.ry, qc.rz][axes[l][q]]
            g(angles[l][q], q)
        for q in range(n - 1):
            qc.cz(q, q + 1)          # entangling ladder
    return qc

n, depth = 4, 12
axes = rng.integers(0, 3, size=(depth, n))
angles = rng.uniform(0, 2 * np.pi, size=(depth, n))

qc = ansatz(n, depth, angles, axes)

# TODO: global cost = expectation of Z on every qubit
# H = Pauli("Z" * n)
# cost = Statevector(qc).expectation_value(H).real
cost = 0.0

print("qubits:", n, " depth:", depth)
print("global cost <Z^n> =", round(float(cost), 5))
`,
        solution: `# Step 1: a random hardware-efficient ansatz and its cost
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector, Pauli

rng = np.random.default_rng(0)

def ansatz(n, depth, angles, axes):
    qc = QuantumCircuit(n)
    for q in range(n):
        qc.ry(np.pi / 4, q)
    for l in range(depth):
        for q in range(n):
            g = [qc.rx, qc.ry, qc.rz][axes[l][q]]
            g(angles[l][q], q)
        for q in range(n - 1):
            qc.cz(q, q + 1)
    return qc

n, depth = 4, 12
axes = rng.integers(0, 3, size=(depth, n))
angles = rng.uniform(0, 2 * np.pi, size=(depth, n))

qc = ansatz(n, depth, angles, axes)

H = Pauli("Z" * n)
cost = Statevector(qc).expectation_value(H).real

print("qubits:", n, " depth:", depth)
print("global cost <Z^n> =", round(float(cost), 5))
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/expectation_value/.test(code)) return { pass: false, message: 'Compute the cost with Statevector(qc).expectation_value(...).' }
          const m = stdout.match(/global cost[^=]*=\s*(-?[\d.]+)/)
          if (!m) return { pass: false, message: 'Print the global cost <Z^n>.' }
          if (Math.abs(parseFloat(m[1])) > 0.9) return { pass: false, message: 'A random deep circuit should give a small cost near 0, not near ±1. Check the ansatz.' }
          return { pass: true, message: 'Ansatz built and cost measured. Now take its gradient.' }
        },
      },
      {
        title: 'Gradient with the parameter-shift rule',
        goal: 'Compute \\partial C/\\partial\\theta for the first parameter using the exact shift rule dC/d\\theta = \\tfrac12[C(\\theta+\\tfrac\\pi2)-C(\\theta-\\tfrac\\pi2)].',
        hint: 'Copy the angles, add +pi/2 and -pi/2 to angles[0][0], rebuild the circuit each time, and subtract the two costs over 2.',
        code: `# Step 2: exact gradient of one parameter via parameter-shift
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector, Pauli

rng = np.random.default_rng(0)

def ansatz(n, depth, angles, axes):
    qc = QuantumCircuit(n)
    for q in range(n):
        qc.ry(np.pi / 4, q)
    for l in range(depth):
        for q in range(n):
            [qc.rx, qc.ry, qc.rz][axes[l][q]](angles[l][q], q)
        for q in range(n - 1):
            qc.cz(q, q + 1)
    return qc

def cost(n, depth, angles, axes):
    H = Pauli("Z" * n)
    return Statevector(ansatz(n, depth, angles, axes)).expectation_value(H).real

n, depth = 4, 12
axes = rng.integers(0, 3, size=(depth, n))
angles = rng.uniform(0, 2 * np.pi, size=(depth, n))

# TODO: shift the first parameter by +-pi/2 and apply the rule
# plus = angles.copy();  plus[0][0]  += np.pi / 2
# minus = angles.copy(); minus[0][0] -= np.pi / 2
# grad = 0.5 * (cost(n, depth, plus, axes) - cost(n, depth, minus, axes))
grad = 0.0

print("dC/dtheta (first parameter) =", round(float(grad), 6))
`,
        solution: `# Step 2: exact gradient of one parameter via parameter-shift
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector, Pauli

rng = np.random.default_rng(0)

def ansatz(n, depth, angles, axes):
    qc = QuantumCircuit(n)
    for q in range(n):
        qc.ry(np.pi / 4, q)
    for l in range(depth):
        for q in range(n):
            [qc.rx, qc.ry, qc.rz][axes[l][q]](angles[l][q], q)
        for q in range(n - 1):
            qc.cz(q, q + 1)
    return qc

def cost(n, depth, angles, axes):
    H = Pauli("Z" * n)
    return Statevector(ansatz(n, depth, angles, axes)).expectation_value(H).real

n, depth = 4, 12
axes = rng.integers(0, 3, size=(depth, n))
angles = rng.uniform(0, 2 * np.pi, size=(depth, n))

plus = angles.copy();  plus[0][0]  += np.pi / 2
minus = angles.copy(); minus[0][0] -= np.pi / 2
grad = 0.5 * (cost(n, depth, plus, axes) - cost(n, depth, minus, axes))

print("dC/dtheta (first parameter) =", round(float(grad), 6))
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/np\.pi\s*\/\s*2/.test(code) || !/0\.5/.test(code)) return { pass: false, message: 'Use the ±π/2 shifts and the ½ prefactor of the parameter-shift rule.' }
          const m = stdout.match(/dC\/dtheta[^=]*=\s*(-?[\d.eE+-]+)/)
          if (!m) return { pass: false, message: 'Print the gradient dC/dtheta.' }
          return { pass: true, message: 'You have an exact gradient. Now sample its variance.' }
        },
      },
      {
        title: 'Estimate the gradient variance',
        goal: 'Sample the same gradient component over many random circuits at fixed n and report the mean (≈0) and the variance.',
        hint: 'Loop ~150 times: draw fresh axes/angles, compute the shift-rule gradient, collect them, then np.mean and np.var.',
        code: `# Step 3: the statistics of the gradient
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector, Pauli

def ansatz(n, depth, angles, axes):
    qc = QuantumCircuit(n)
    for q in range(n):
        qc.ry(np.pi / 4, q)
    for l in range(depth):
        for q in range(n):
            [qc.rx, qc.ry, qc.rz][axes[l][q]](angles[l][q], q)
        for q in range(n - 1):
            qc.cz(q, q + 1)
    return qc

def cost(n, depth, angles, axes):
    return Statevector(ansatz(n, depth, angles, axes)).expectation_value(Pauli("Z" * n)).real

def grad0(n, depth, rng):
    axes = rng.integers(0, 3, size=(depth, n))
    angles = rng.uniform(0, 2 * np.pi, size=(depth, n))
    plus = angles.copy();  plus[0][0]  += np.pi / 2
    minus = angles.copy(); minus[0][0] -= np.pi / 2
    return 0.5 * (cost(n, depth, plus, axes) - cost(n, depth, minus, axes))

rng = np.random.default_rng(1)
n, depth, samples = 4, 12, 150

# TODO: collect 'samples' gradients and take their variance
# grads = [grad0(n, depth, rng) for _ in range(samples)]
grads = [0.0]

print(f"n={n}  samples={samples}")
print("mean gradient =", round(float(np.mean(grads)), 5))
print("Var[dC/dtheta] =", float(np.var(grads)))
`,
        solution: `# Step 3: the statistics of the gradient
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector, Pauli

def ansatz(n, depth, angles, axes):
    qc = QuantumCircuit(n)
    for q in range(n):
        qc.ry(np.pi / 4, q)
    for l in range(depth):
        for q in range(n):
            [qc.rx, qc.ry, qc.rz][axes[l][q]](angles[l][q], q)
        for q in range(n - 1):
            qc.cz(q, q + 1)
    return qc

def cost(n, depth, angles, axes):
    return Statevector(ansatz(n, depth, angles, axes)).expectation_value(Pauli("Z" * n)).real

def grad0(n, depth, rng):
    axes = rng.integers(0, 3, size=(depth, n))
    angles = rng.uniform(0, 2 * np.pi, size=(depth, n))
    plus = angles.copy();  plus[0][0]  += np.pi / 2
    minus = angles.copy(); minus[0][0] -= np.pi / 2
    return 0.5 * (cost(n, depth, plus, axes) - cost(n, depth, minus, axes))

rng = np.random.default_rng(1)
n, depth, samples = 4, 12, 150

grads = [grad0(n, depth, rng) for _ in range(samples)]

print(f"n={n}  samples={samples}")
print("mean gradient =", round(float(np.mean(grads)), 5))
print("Var[dC/dtheta] =", float(np.var(grads)))
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/np\.var/.test(code)) return { pass: false, message: 'Report the variance with np.var(grads).' }
          const mean = stdout.match(/mean gradient\s*=\s*(-?[\d.eE+-]+)/)
          const varm = stdout.match(/Var\[dC\/dtheta\]\s*=\s*(-?[\d.eE+-]+)/)
          if (!mean || !varm) return { pass: false, message: 'Print both the mean gradient and the variance.' }
          if (Math.abs(parseFloat(mean[1])) > 0.05) return { pass: false, message: 'The mean gradient should be ≈ 0. Increase the sample count if it is noisy.' }
          if (parseFloat(varm[1]) > 0.2) return { pass: false, message: 'The variance should already be small (< 0.2) at n=4. Check the global cost.' }
          return { pass: true, message: 'Variance measured. Now sweep the qubit count to expose the plateau.' }
        },
      },
      {
        title: 'Expose the plateau and compare a local cost',
        goal: 'Sweep n = 2..6 for both a global (Z^n) and a local (Z on qubit 0) cost, then plot log Var[∂C] vs n — the global curve should fall like 2^{-n}.',
        hint: 'Parametrise the observable by cost type, loop n, collect variances, and plt.plot(ns, np.log10(var)) for each cost.',
        code: `# Step 4: variance vs qubits — the barren plateau appears
import numpy as np
import matplotlib.pyplot as plt
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector, Pauli

def ansatz(n, depth, angles, axes):
    qc = QuantumCircuit(n)
    for q in range(n):
        qc.ry(np.pi / 4, q)
    for l in range(depth):
        for q in range(n):
            [qc.rx, qc.ry, qc.rz][axes[l][q]](angles[l][q], q)
        for q in range(n - 1):
            qc.cz(q, q + 1)
    return qc

def observable(n, kind):
    return Pauli("Z" * n) if kind == "global" else Pauli("Z" + "I" * (n - 1))

def grad_var(n, depth, kind, rng, samples=120):
    H = observable(n, kind)
    def cost(a):
        return Statevector(ansatz(n, depth, a, axes)).expectation_value(H).real
    out = []
    for _ in range(samples):
        axes = rng.integers(0, 3, size=(depth, n))
        angles = rng.uniform(0, 2 * np.pi, size=(depth, n))
        p = angles.copy();  p[0][0]  += np.pi / 2
        m = angles.copy();  m[0][0]  -= np.pi / 2
        out.append(0.5 * (cost(p) - cost(m)))
    return np.var(out)

rng = np.random.default_rng(2)
ns, depth = range(2, 7), 12

# TODO: collect variances for both cost types and plot log10(var) vs n
# vg = [grad_var(n, depth, "global", rng) for n in ns]
# vl = [grad_var(n, depth, "local",  rng) for n in ns]
vg, vl = [], []

for n, g in zip(ns, vg):
    print(f"n={n}  global Var={g:.2e}")

# plt.plot(list(ns), np.log10(vg), "o-", label="global cost")
# plt.plot(list(ns), np.log10(vl), "s-", label="local cost")
# plt.xlabel("qubits n"); plt.ylabel("log10 Var[dC/dtheta]")
# plt.legend(); plt.title("Barren plateau: variance vs qubit count")
`,
        solution: `# Step 4: variance vs qubits — the barren plateau appears
import numpy as np
import matplotlib.pyplot as plt
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector, Pauli

def ansatz(n, depth, angles, axes):
    qc = QuantumCircuit(n)
    for q in range(n):
        qc.ry(np.pi / 4, q)
    for l in range(depth):
        for q in range(n):
            [qc.rx, qc.ry, qc.rz][axes[l][q]](angles[l][q], q)
        for q in range(n - 1):
            qc.cz(q, q + 1)
    return qc

def observable(n, kind):
    return Pauli("Z" * n) if kind == "global" else Pauli("Z" + "I" * (n - 1))

def grad_var(n, depth, kind, rng, samples=120):
    H = observable(n, kind)
    def cost(a):
        return Statevector(ansatz(n, depth, a, axes)).expectation_value(H).real
    out = []
    for _ in range(samples):
        axes = rng.integers(0, 3, size=(depth, n))
        angles = rng.uniform(0, 2 * np.pi, size=(depth, n))
        p = angles.copy();  p[0][0]  += np.pi / 2
        m = angles.copy();  m[0][0]  -= np.pi / 2
        out.append(0.5 * (cost(p) - cost(m)))
    return np.var(out)

rng = np.random.default_rng(2)
ns, depth = range(2, 7), 12

vg = [grad_var(n, depth, "global", rng) for n in ns]
vl = [grad_var(n, depth, "local",  rng) for n in ns]

for n, g in zip(ns, vg):
    print(f"n={n}  global Var={g:.2e}")

plt.plot(list(ns), np.log10(vg), "o-", label="global cost")
plt.plot(list(ns), np.log10(vl), "s-", label="local cost")
plt.xlabel("qubits n"); plt.ylabel("log10 Var[dC/dtheta]")
plt.legend(); plt.title("Barren plateau: variance vs qubit count")
`,
        validate: ({ code, stdout, stderr, imageCount }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/plt\.plot/.test(code)) return { pass: false, message: 'Plot log10(variance) vs n with plt.plot.' }
          if (!imageCount) return { pass: false, message: 'No chart was produced. Make sure the plot renders.' }
          const rows = [...stdout.matchAll(/n=(\d)\s+global Var=([\d.eE+-]+)/g)]
          if (rows.length < 3) return { pass: false, message: 'Print the global variance for each n in the sweep.' }
          const first = parseFloat(rows[0][2])
          const last = parseFloat(rows[rows.length - 1][2])
          if (!(last < first * 0.5)) return { pass: false, message: 'The global-cost variance should drop sharply as n grows — that is the barren plateau. Check the observable.' }
          return { pass: true, message: 'Plateau reproduced: global variance decays ~2^-n while the local cost stays flat. Project complete.' }
        },
      },
    ],
    challenges: [
      'Sweep the depth at fixed n: a global cost is barren at almost any depth, but a local cost only becomes barren once the circuit is deep — find the crossover.',
      'Add small-angle "identity-block" initialisation (angles ~ N(0, 0.1)) and show the gradient variance no longer collapses with n.',
      'Replace the CZ ladder with an all-to-all entangler and check whether the plateau appears at shallower depth (faster approach to a 2-design).',
      'Estimate how many measurement shots you would need to resolve the gradient sign at n = 8 for the global cost — this is why plateaus are fatal in practice.',
    ],
    expectedOutput:
      'Step 1 gives a small global cost near 0 for a random deep circuit. Step 2 returns an exact parameter-shift gradient. Step 3 reports a mean gradient ≈ 0 with a small variance at n = 4. Step 4 prints a global-cost variance that falls sharply with n and a chart where the global curve drops roughly linearly on a log axis (≈ 2^{-n}) while the local-cost curve stays nearly flat. In the Lab, choosing the global cost with random init traces the dashed 2^{-n} reference almost exactly, and switching to a local cost or identity-block init lifts the curve back into the trainable region.',
    paper: {
      cite: 'Barren plateaus in quantum neural network training landscapes by McClean, Boixo, Smelyanskiy, Babbush & Neven (2018)',
      arxiv: '1803.11173',
    },
  },

  'error-mitigation-zne-pec': {
    slug: 'error-mitigation-zne-pec',
    level: 'advanced',
    levelLabel: 'Advanced',
    tag: 'Error Mitigation',
    title: 'Zero-Noise Extrapolation and Probabilistic Error Cancellation on NISQ Hardware',
    estimate: '45 to 60 min',
    summary:
      "Today's quantum chips are too noisy to trust a raw answer, but too small for full error correction. Error mitigation bridges that gap: instead of fixing the qubits, it uses clever post-processing to estimate what a clean device would have measured. You will build the two workhorse methods. Zero-Noise Extrapolation (ZNE) deliberately makes the noise worse at known scale factors, then extrapolates the results back to the zero-noise axis. Probabilistic Error Cancellation (PEC) inverts the noise channel mathematically using a quasi-probability decomposition with negative weights, and samples it with a signed estimator. Both recover the true expectation value \\langle Z\\rangle, at the cost of extra shots.",
    concepts: ['Noise channels', 'Gate folding', 'Richardson extrapolation', 'Quasi-probability', 'Sampling overhead'],
    objectives: [
      'Measure an observable on a simulated noisy device and see how far the noise pulls it from the true value.',
      'Amplify the noise with gate folding to known scale factors \\lambda = 1, 3, 5 without changing the ideal answer.',
      'Fit and extrapolate the noisy points back to \\lambda \\to 0 to recover a mitigated estimate (ZNE).',
      'Invert the depolarizing channel with a quasi-probability decomposition and recover the ideal value with a signed Monte-Carlo estimator (PEC).',
      'Read off the sampling overhead \\gamma and understand why mitigation only stretches, never replaces, fault tolerance.',
    ],
    steps: [
      {
        title: 'See the damage the noise does',
        body:
          'Build a small circuit whose ideal observable you know exactly (here four tiny rotations give \\langle Z\\rangle = \\cos(\\pi/3) = 0.5). Run it once with no noise and once through a depolarizing noise model. The noisy value is pulled toward zero: that gap is the error mitigation has to remove.',
      },
      {
        title: 'Amplify the noise on purpose (gate folding)',
        body:
          'You cannot make hardware quieter on demand, but you can make it noisier in a controlled way. Global folding replaces the circuit U with U(U^{\\dagger}U)^{n}, which is mathematically the same operation but runs 3, 5, 7... times as many gates. The ideal result is unchanged while the noise scales up by \\lambda, giving you several points along the noise axis.',
      },
      {
        title: 'Extrapolate back to zero noise (ZNE)',
        body:
          'With measured values at \\lambda = 1, 3, 5 you can fit a curve and evaluate it at \\lambda = 0, where the noise would vanish. A straight-line (Richardson) fit is the simplest; an exponential fit matches the real decay better. The extrapolated intercept is your mitigated estimate, much closer to the true 0.5 than the raw noisy number.',
      },
      {
        title: 'Invert the noise directly (PEC)',
        body:
          'PEC takes a different route: it writes the inverse of the depolarizing channel as a weighted sum of Pauli operations \\{I, X, Y, Z\\}. Two of the weights come out negative, so the inverse is not a physical channel, but you can still sample it. Apply each Pauli with probability |q|/\\gamma, keep its sign in the average, and the signed mean is an unbiased estimate of the ideal value. The overhead \\gamma = \\sum|q| tells you how many extra shots that costs.',
      },
    ],
    codeTrack: [
      {
        title: 'Measure a noisy observable',
        goal: 'Run the same circuit ideally and through a depolarizing noise model, and print the gap. The noisy \\langle Z\\rangle should sit clearly below the ideal 0.5.',
        hint: 'Build the noise model with NoiseModel() and add_all_qubit_quantum_error(depolarizing_error(0.04, 1), [...]). Pass it as AerSimulator(noise_model=noise).',
        code: `# Step 1: how badly does noise bias a measurement?
# Our circuit has a known ideal answer: <Z> = cos(pi/3) = 0.5.
import numpy as np
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator
from qiskit_aer.noise import NoiseModel, depolarizing_error

def build_circuit():
    qc = QuantumCircuit(1, 1)
    for _ in range(4):
        qc.ry(np.pi / 12, 0)   # four small rotations sum to pi/3
    return qc

def expectation_z(qc, noise_model=None, shots=16384):
    circ = qc.copy()
    circ.measure(0, 0)
    sim = AerSimulator(noise_model=noise_model)
    counts = sim.run(circ, shots=shots).result().get_counts()
    p0 = counts.get('0', 0) / shots
    p1 = counts.get('1', 0) / shots
    return p0 - p1

# TODO: build a depolarizing noise model (p = 0.04 on every 1-qubit gate)
# noise = NoiseModel()
# noise.add_all_qubit_quantum_error(depolarizing_error(0.04, 1), ['ry', 'id'])
noise = None

ideal = expectation_z(build_circuit())
noisy = expectation_z(build_circuit(), noise)
print(f"Ideal  <Z> = {ideal:+.3f}")
print(f"Noisy  <Z> = {noisy:+.3f}")
print(f"Error      = {abs(noisy - ideal):.3f}")
`,
        solution: `# Step 1: how badly does noise bias a measurement?
# Our circuit has a known ideal answer: <Z> = cos(pi/3) = 0.5.
import numpy as np
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator
from qiskit_aer.noise import NoiseModel, depolarizing_error

def build_circuit():
    qc = QuantumCircuit(1, 1)
    for _ in range(4):
        qc.ry(np.pi / 12, 0)   # four small rotations sum to pi/3
    return qc

def expectation_z(qc, noise_model=None, shots=16384):
    circ = qc.copy()
    circ.measure(0, 0)
    sim = AerSimulator(noise_model=noise_model)
    counts = sim.run(circ, shots=shots).result().get_counts()
    p0 = counts.get('0', 0) / shots
    p1 = counts.get('1', 0) / shots
    return p0 - p1

noise = NoiseModel()
noise.add_all_qubit_quantum_error(depolarizing_error(0.04, 1), ['ry', 'id'])

ideal = expectation_z(build_circuit())
noisy = expectation_z(build_circuit(), noise)
print(f"Ideal  <Z> = {ideal:+.3f}")
print(f"Noisy  <Z> = {noisy:+.3f}")
print(f"Error      = {abs(noisy - ideal):.3f}")
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/depolarizing_error/.test(code) || !/add_all_qubit_quantum_error/.test(code)) {
            return { pass: false, message: 'Build the noise model with depolarizing_error and add_all_qubit_quantum_error.' }
          }
          const m = stdout.match(/Error\s*=\s*([\d.]+)/)
          if (!m || parseFloat(m[1]) < 0.02) return { pass: false, message: 'The noisy value should sit clearly below the ideal 0.5. Make sure the noise model is passed in.' }
          return { pass: true, message: `Noise pulled <Z> off by ${m[1]}. Now amplify that noise on purpose.` }
        },
      },
      {
        title: 'Amplify the noise with gate folding',
        goal: 'Implement global folding U -> U(U† U)^n and measure at scale factors 1, 3, 5. The values should decay as the noise grows.',
        hint: 'For scale = 2n+1, compose the circuit with its inverse then itself, n times: folded = folded.compose(inv).compose(qc).',
        code: `# Step 2: gate folding amplifies noise WITHOUT changing the ideal answer
# Global folding maps U -> U (U^dag U)^n. That is the identity mathematically,
# so the ideal <Z> is unchanged, but it runs (2n+1)x as many noisy gates.
import numpy as np
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator
from qiskit_aer.noise import NoiseModel, depolarizing_error

def build_circuit():
    qc = QuantumCircuit(1)
    for _ in range(4):
        qc.ry(np.pi / 12, 0)
    return qc

def expectation_z(qc, noise_model, shots=16384):
    circ = qc.copy()
    circ.measure_all()
    counts = AerSimulator(noise_model=noise_model).run(circ, shots=shots).result().get_counts()
    p0 = sum(n for b, n in counts.items() if b[-1] == '0') / shots
    return 2 * p0 - 1

def fold_global(qc, scale):
    n = (scale - 1) // 2
    folded = qc.copy()
    inv = qc.inverse()
    # TODO: append (inv then qc) n times to amplify the noise
    # for _ in range(n):
    #     folded = folded.compose(inv).compose(qc)
    return folded

noise = NoiseModel()
noise.add_all_qubit_quantum_error(depolarizing_error(0.04, 1), ['ry', 'id'])

for scale in (1, 3, 5):
    val = expectation_z(fold_global(build_circuit(), scale), noise)
    print(f"lambda = {scale}:  <Z> = {val:+.3f}")
`,
        solution: `# Step 2: gate folding amplifies noise WITHOUT changing the ideal answer
# Global folding maps U -> U (U^dag U)^n. That is the identity mathematically,
# so the ideal <Z> is unchanged, but it runs (2n+1)x as many noisy gates.
import numpy as np
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator
from qiskit_aer.noise import NoiseModel, depolarizing_error

def build_circuit():
    qc = QuantumCircuit(1)
    for _ in range(4):
        qc.ry(np.pi / 12, 0)
    return qc

def expectation_z(qc, noise_model, shots=16384):
    circ = qc.copy()
    circ.measure_all()
    counts = AerSimulator(noise_model=noise_model).run(circ, shots=shots).result().get_counts()
    p0 = sum(n for b, n in counts.items() if b[-1] == '0') / shots
    return 2 * p0 - 1

def fold_global(qc, scale):
    n = (scale - 1) // 2
    folded = qc.copy()
    inv = qc.inverse()
    for _ in range(n):
        folded = folded.compose(inv).compose(qc)
    return folded

noise = NoiseModel()
noise.add_all_qubit_quantum_error(depolarizing_error(0.04, 1), ['ry', 'id'])

for scale in (1, 3, 5):
    val = expectation_z(fold_global(build_circuit(), scale), noise)
    print(f"lambda = {scale}:  <Z> = {val:+.3f}")
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/compose\s*\(/.test(code)) return { pass: false, message: 'Fold the circuit with folded.compose(inv).compose(qc) inside the loop.' }
          const vals = [...stdout.matchAll(/lambda\s*=\s*\d+:\s*<Z>\s*=\s*([+-][\d.]+)/g)].map((m) => parseFloat(m[1]))
          if (vals.length < 3) return { pass: false, message: 'Print <Z> at lambda = 1, 3 and 5.' }
          if (!(vals[0] > vals[1] && vals[1] > vals[2])) {
            return { pass: false, message: 'The value should decay as lambda grows. Check that folding actually appends gates.' }
          }
          return { pass: true, message: 'Noise amplified: the observable decays along the noise axis. Now extrapolate back.' }
        },
      },
      {
        title: 'Extrapolate to zero noise (ZNE)',
        goal: 'Fit the folded points and evaluate the fit at \\lambda = 0. The mitigated estimate should land close to the true 0.5, beating the raw noisy value.',
        hint: 'np.polyfit(scales, values, 1) gives [slope, intercept]; the intercept is the value at lambda = 0. Or fit ln(values) for an exponential model.',
        code: `# Step 3: extrapolate the noisy points back to zero noise
import numpy as np
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator
from qiskit_aer.noise import NoiseModel, depolarizing_error

def build_circuit():
    qc = QuantumCircuit(1)
    for _ in range(4):
        qc.ry(np.pi / 12, 0)
    return qc

def expectation_z(qc, noise_model, shots=16384):
    circ = qc.copy()
    circ.measure_all()
    counts = AerSimulator(noise_model=noise_model).run(circ, shots=shots).result().get_counts()
    p0 = sum(n for b, n in counts.items() if b[-1] == '0') / shots
    return 2 * p0 - 1

def fold_global(qc, scale):
    n = (scale - 1) // 2
    folded, inv = qc.copy(), qc.inverse()
    for _ in range(n):
        folded = folded.compose(inv).compose(qc)
    return folded

noise = NoiseModel()
noise.add_all_qubit_quantum_error(depolarizing_error(0.04, 1), ['ry', 'id'])

IDEAL = 0.5
scales = np.array([1, 3, 5])
values = np.array([expectation_z(fold_global(build_circuit(), s), noise) for s in scales])
noisy = values[0]

# TODO: fit a line to (scales, values) and read off the value at lambda = 0
# slope, intercept = np.polyfit(scales, values, 1)
# mitigated = intercept
mitigated = noisy   # placeholder

print(f"Noisy      <Z> = {noisy:+.3f}   (error {abs(noisy - IDEAL):.3f})")
print(f"Mitigated  <Z> = {mitigated:+.3f}   (error {abs(mitigated - IDEAL):.3f})")
print(f"Ideal      <Z> = {IDEAL:+.3f}")
`,
        solution: `# Step 3: extrapolate the noisy points back to zero noise
import numpy as np
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator
from qiskit_aer.noise import NoiseModel, depolarizing_error

def build_circuit():
    qc = QuantumCircuit(1)
    for _ in range(4):
        qc.ry(np.pi / 12, 0)
    return qc

def expectation_z(qc, noise_model, shots=16384):
    circ = qc.copy()
    circ.measure_all()
    counts = AerSimulator(noise_model=noise_model).run(circ, shots=shots).result().get_counts()
    p0 = sum(n for b, n in counts.items() if b[-1] == '0') / shots
    return 2 * p0 - 1

def fold_global(qc, scale):
    n = (scale - 1) // 2
    folded, inv = qc.copy(), qc.inverse()
    for _ in range(n):
        folded = folded.compose(inv).compose(qc)
    return folded

noise = NoiseModel()
noise.add_all_qubit_quantum_error(depolarizing_error(0.04, 1), ['ry', 'id'])

IDEAL = 0.5
scales = np.array([1, 3, 5])
values = np.array([expectation_z(fold_global(build_circuit(), s), noise) for s in scales])
noisy = values[0]

slope, intercept = np.polyfit(scales, values, 1)
mitigated = intercept   # the fit evaluated at lambda = 0

print(f"Noisy      <Z> = {noisy:+.3f}   (error {abs(noisy - IDEAL):.3f})")
print(f"Mitigated  <Z> = {mitigated:+.3f}   (error {abs(mitigated - IDEAL):.3f})")
print(f"Ideal      <Z> = {IDEAL:+.3f}")
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/polyfit|np\.exp|curve_fit/.test(code)) return { pass: false, message: 'Use np.polyfit (or an exponential fit) to extrapolate to lambda = 0.' }
          const m = stdout.match(/Mitigated\s*<Z>\s*=\s*([+-][\d.]+)/)
          if (!m) return { pass: false, message: 'Print the mitigated <Z>.' }
          const err = Math.abs(parseFloat(m[1]) - 0.5)
          if (err > 0.12) return { pass: false, message: `Mitigated value is still ${err.toFixed(2)} off the ideal 0.5. Check the extrapolation.` }
          return { pass: true, message: `ZNE recovered <Z> within ${err.toFixed(3)} of the ideal. Now try inverting the noise directly.` }
        },
      },
      {
        title: 'Cancel the noise by sampling (PEC)',
        goal: 'Build the quasi-probability inverse of the depolarizing channel and run the signed estimator. The PEC value should converge to the ideal 0.5.',
        hint: 'Accumulate gamma * sign(q_j) * z each shot, where z is the noisy Z outcome flipped for X and Y. The average is unbiased.',
        code: `# Step 4: Probabilistic Error Cancellation inverts the noise channel
# The inverse of the depolarizing channel is a quasi-probability sum over the
# Pauli ops {I, X, Y, Z} -- with NEGATIVE weights on X, Y, Z. We can't apply a
# negative-probability op, but we can sample it and keep the sign.
import numpy as np

p = 0.10          # depolarizing error probability
E0 = 0.5          # ideal <Z>
noisy = (1 - p) * E0   # depolarizing shrinks <Z> by (1-p)

inv = 1 / (1 - p)
weights = {'I': (1 + 3*inv) / 4, 'X': (1 - inv) / 4, 'Y': (1 - inv) / 4, 'Z': (1 - inv) / 4}
gamma = sum(abs(q) for q in weights.values())   # sampling overhead
print("Quasi-probabilities:", {k: round(v, 3) for k, v in weights.items()})
print(f"Overhead gamma = {gamma:.3f},  shot cost gamma^2 = {gamma**2:.2f}x")

rng = np.random.default_rng(0)
paulis = list(weights)
probs = np.array([abs(weights[k]) for k in paulis]) / gamma
signs = {k: (1 if weights[k] >= 0 else -1) for k in paulis}
flips = {'I': 1, 'Z': 1, 'X': -1, 'Y': -1}   # X, Y anticommute with Z

shots = 60000
acc = 0.0
for _ in range(shots):
    j = paulis[rng.choice(len(paulis), p=probs)]
    z = 1 if rng.random() < (1 + noisy) / 2 else -1
    z *= flips[j]
    # TODO: add this shot's signed, overhead-scaled contribution to acc
    # acc += gamma * signs[j] * z
est = acc / shots

print(f"Noisy   <Z> = {noisy:+.3f}")
print(f"PEC     <Z> = {est:+.3f}")
print(f"Ideal   <Z> = {E0:+.3f}")
`,
        solution: `# Step 4: Probabilistic Error Cancellation inverts the noise channel
# The inverse of the depolarizing channel is a quasi-probability sum over the
# Pauli ops {I, X, Y, Z} -- with NEGATIVE weights on X, Y, Z. We can't apply a
# negative-probability op, but we can sample it and keep the sign.
import numpy as np

p = 0.10          # depolarizing error probability
E0 = 0.5          # ideal <Z>
noisy = (1 - p) * E0   # depolarizing shrinks <Z> by (1-p)

inv = 1 / (1 - p)
weights = {'I': (1 + 3*inv) / 4, 'X': (1 - inv) / 4, 'Y': (1 - inv) / 4, 'Z': (1 - inv) / 4}
gamma = sum(abs(q) for q in weights.values())   # sampling overhead
print("Quasi-probabilities:", {k: round(v, 3) for k, v in weights.items()})
print(f"Overhead gamma = {gamma:.3f},  shot cost gamma^2 = {gamma**2:.2f}x")

rng = np.random.default_rng(0)
paulis = list(weights)
probs = np.array([abs(weights[k]) for k in paulis]) / gamma
signs = {k: (1 if weights[k] >= 0 else -1) for k in paulis}
flips = {'I': 1, 'Z': 1, 'X': -1, 'Y': -1}   # X, Y anticommute with Z

shots = 60000
acc = 0.0
for _ in range(shots):
    j = paulis[rng.choice(len(paulis), p=probs)]
    z = 1 if rng.random() < (1 + noisy) / 2 else -1
    z *= flips[j]
    acc += gamma * signs[j] * z
est = acc / shots

print(f"Noisy   <Z> = {noisy:+.3f}")
print(f"PEC     <Z> = {est:+.3f}")
print(f"Ideal   <Z> = {E0:+.3f}")
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/acc\s*\+=\s*gamma\s*\*\s*signs/.test(code)) {
            return { pass: false, message: 'Accumulate acc += gamma * signs[j] * z for each shot.' }
          }
          const m = stdout.match(/PEC\s*<Z>\s*=\s*([+-][\d.]+)/)
          if (!m) return { pass: false, message: 'Print the PEC <Z> estimate.' }
          const err = Math.abs(parseFloat(m[1]) - 0.5)
          if (err > 0.06) return { pass: false, message: `PEC estimate is ${err.toFixed(3)} off the ideal. Check the signed estimator.` }
          return { pass: true, message: 'Project done. The signed estimator cancelled the noise and recovered the true value.' }
        },
      },
    ],
    challenges: [
      'Add a lambda = 7 fold point and compare a linear fit against an exponential fit — which extrapolation is more accurate?',
      'Sweep the noise probability p and plot the PEC overhead gamma; confirm the shot cost grows like gamma squared.',
      'Replace the single-qubit circuit with a 2-qubit Bell circuit and mitigate the ZZ correlator instead of <Z>.',
      'Read Temme, Bravyi and Gambetta (arXiv:1612.02058) and match their quasi-probability overhead formula to what you measured.',
    ],
    expectedOutput:
      'Step 1: the noisy <Z> sits well below the ideal 0.5. Step 2: the value decays monotonically at lambda = 1, 3, 5. Step 3: the extrapolated (mitigated) value lands within ~0.05 of 0.5, far better than the raw noisy number. Step 4: the quasi-probabilities show negative X/Y/Z weights, the overhead gamma exceeds 1, and the signed PEC estimate converges to the ideal 0.5. In the Lab, the ZNE chart shows the fit crossing the true line at lambda = 0, and the PEC sampler crawls from the noisy value up to the ideal as shots grow.',
    paper: {
      cite: 'Error mitigation for short-depth quantum circuits by Temme, Bravyi & Gambetta (2017)',
      arxiv: '1612.02058',
    },
  },

  'quantum-gan-financial-distributions': {
    slug: 'quantum-gan-financial-distributions',
    level: 'advanced',
    levelLabel: 'Advanced',
    tag: 'Generative QML',
    title: 'Quantum GAN for Loading and Generating Financial Distributions',
    estimate: '50 to 70 min',
    summary:
      'Quantum Monte-Carlo pricing has a hidden bottleneck: before you can compute anything, you must load a probability distribution into a quantum state, and doing that with rotations costs as many gates as there are outcomes. A quantum GAN (qGAN) learns that state instead. A parameterized generator circuit proposes a distribution over price bins; a classical discriminator tries to tell the real distribution from the generated one; and training them adversarially drives the generator to reproduce the target with a shallow, trainable circuit. You will build the generator, the discriminator, the min-max training loop, and then use the trained circuit to price a simple option, the exact place a qGAN plugs into quantum finance.',
    concepts: ['Parameterized ansatz', 'Amplitude/probability encoding', 'Adversarial training', 'Generator vs discriminator', 'State preparation'],
    objectives: [
      'Build a parameterized generator circuit (RY layers + entangling CZ gates) and read out the distribution it produces.',
      'Build a discriminator that scores each bin and show it can initially tell the real distribution from the generated one.',
      'Run the adversarial min-max loop and watch the total-variation distance between generator and target collapse.',
      'Use the trained generator as a state-preparation circuit to estimate an expected value / option payoff.',
    ],
    steps: [
      {
        title: 'Propose a distribution with a quantum generator',
        body:
          'Encode 8 price bins in 3 qubits. The generator is a shallow ansatz: a layer of RY rotations (one tunable angle per qubit) followed by a ring of CZ entanglers, repeated a few times. Whatever angles it holds, the squared amplitudes |\\langle x|G(\\theta)|0\\rangle|^{2} are a normalized probability distribution. Untrained, it looks nothing like the target log-normal, that gap is what training closes.',
      },
      {
        title: 'Judge it with a discriminator',
        body:
          'The discriminator assigns each bin a score D(x) = \\sigma(w_x) in (0, 1): its guess that a sample from that bin is real. Nudging the weights up where the real distribution has more mass and down where the generator does makes D(real) rise and D(generated) fall, so it learns to separate the two. That separation is the training signal the generator will try to erase.',
      },
      {
        title: 'Train them against each other',
        body:
          'Now alternate. The discriminator sharpens its verdict; then the generator shifts its angles to put probability where D is high (where the target has more mass than the generator does). Round after round the generated bars slide toward the target and the total-variation distance falls toward zero. When the discriminator can no longer beat a coin flip, the generator has learned the distribution.',
      },
      {
        title: 'Price with the loaded distribution',
        body:
          'The trained generator is a compact circuit that prepares the target distribution on demand, the state-preparation step quantum Monte-Carlo needs. Map each bin to a price, and the expectation \\sum_x p(x)\\,\\text{payoff}(x) estimated from the generator matches the true value. That is a European option priced from a quantum-loaded distribution.',
      },
    ],
    codeTrack: [
      {
        title: 'Build the quantum generator',
        goal: 'Fill in the generator ansatz (RY rotations + ring of CZ gates) and print how far its untrained output sits from the target. The initial distance should be large.',
        hint: 'In each layer, loop qc.ry(params[p], q) over the qubits; between layers add qc.cz(q, (q+1) % N) to entangle them.',
        code: `# Step 1: a parameterized generator proposes a distribution over 8 price bins
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

N = 3                 # qubits -> 2**3 = 8 bins
DIM = 2 ** N

def target_distribution():
    x = np.arange(DIM)   # discretized log-normal: right-skewed, like asset prices
    v = np.exp(-((np.log(x + 1) - 1.0) ** 2) / (2 * 0.5 ** 2)) / (x + 1)
    return v / v.sum()

def generator_probs(params, layers):
    qc = QuantumCircuit(N)
    p = 0
    for l in range(layers + 1):
        # TODO: apply an RY rotation params[p] to every qubit (increment p each time)
        # for q in range(N):
        #     qc.ry(params[p], q); p += 1
        if l < layers:
            pass
            # TODO: entangle with a ring of CZ gates
            # for q in range(N):
            #     qc.cz(q, (q + 1) % N)
    return np.abs(Statevector(qc).data) ** 2

layers = 2
rng = np.random.default_rng(0)
theta = rng.normal(0, 0.3, N * (layers + 1))

pr = target_distribution()
pg = generator_probs(theta, layers)
tv = 0.5 * np.abs(pr - pg).sum()
print("Target   :", np.round(pr, 3))
print("Generator:", np.round(pg, 3))
print(f"Generator sums to {pg.sum():.3f}")
print(f"Initial TV distance = {tv:.3f}")
`,
        solution: `# Step 1: a parameterized generator proposes a distribution over 8 price bins
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

N = 3                 # qubits -> 2**3 = 8 bins
DIM = 2 ** N

def target_distribution():
    x = np.arange(DIM)   # discretized log-normal: right-skewed, like asset prices
    v = np.exp(-((np.log(x + 1) - 1.0) ** 2) / (2 * 0.5 ** 2)) / (x + 1)
    return v / v.sum()

def generator_probs(params, layers):
    qc = QuantumCircuit(N)
    p = 0
    for l in range(layers + 1):
        for q in range(N):
            qc.ry(params[p], q); p += 1
        if l < layers:
            for q in range(N):
                qc.cz(q, (q + 1) % N)
    return np.abs(Statevector(qc).data) ** 2

layers = 2
rng = np.random.default_rng(0)
theta = rng.normal(0, 0.3, N * (layers + 1))

pr = target_distribution()
pg = generator_probs(theta, layers)
tv = 0.5 * np.abs(pr - pg).sum()
print("Target   :", np.round(pr, 3))
print("Generator:", np.round(pg, 3))
print(f"Generator sums to {pg.sum():.3f}")
print(f"Initial TV distance = {tv:.3f}")
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/\.ry\s*\(/.test(code) || !/\.cz\s*\(/.test(code)) {
            return { pass: false, message: 'Add the RY rotations and the ring of CZ gates to the ansatz.' }
          }
          const sum = stdout.match(/sums to\s*([\d.]+)/)
          if (!sum || Math.abs(parseFloat(sum[1]) - 1) > 0.02) return { pass: false, message: 'The generator output must be a probability distribution (sum to 1).' }
          const m = stdout.match(/Initial TV distance\s*=\s*([\d.]+)/)
          if (!m || parseFloat(m[1]) < 0.1) return { pass: false, message: 'The untrained generator should be far from the target (TV > 0.1).' }
          return { pass: true, message: `Generator built. It starts ${m[1]} away from the target — now train it down.` }
        },
      },
      {
        title: 'Train the discriminator to spot fakes',
        goal: 'Update the discriminator weights so D scores the real distribution higher than the generated one. Print both averages — D(real) should clearly exceed D(gen).',
        hint: 'Gradient ascent: w[x] += lr * (pr[x]*(1 - D[x]) - pg[x]*D[x]) for each bin, with D = sigmoid(w).',
        code: `# Step 2: a discriminator learns to tell real bins from generated ones
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

N = 3; DIM = 2 ** N
def target_distribution():
    x = np.arange(DIM)
    v = np.exp(-((np.log(x + 1) - 1.0) ** 2) / (2 * 0.5 ** 2)) / (x + 1)
    return v / v.sum()
def generator_probs(params, layers):
    qc = QuantumCircuit(N); p = 0
    for l in range(layers + 1):
        for q in range(N): qc.ry(params[p], q); p += 1
        if l < layers:
            for q in range(N): qc.cz(q, (q + 1) % N)
    return np.abs(Statevector(qc).data) ** 2
def sigmoid(z): return 1 / (1 + np.exp(-z))

layers = 2
theta = np.random.default_rng(0).normal(0, 0.3, N * (layers + 1))
pr = target_distribution()
pg = generator_probs(theta, layers)

w = np.zeros(DIM)          # discriminator log-odds per bin, D(x) = sigmoid(w[x])
for _ in range(40):
    D = sigmoid(w)
    # TODO: push D up where the target has mass, down where the generator has mass
    # w += 0.5 * (pr * (1 - D) - pg * D)

D = sigmoid(w)
d_real = (pr * D).sum()    # average score the discriminator gives real samples
d_gen = (pg * D).sum()     # ... and generated samples
print(f"mean D(real) = {d_real:.3f}")
print(f"mean D(gen)  = {d_gen:.3f}")
print("Discriminator separates real from fake" if d_real > d_gen + 0.1 else "Not separating yet")
`,
        solution: `# Step 2: a discriminator learns to tell real bins from generated ones
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

N = 3; DIM = 2 ** N
def target_distribution():
    x = np.arange(DIM)
    v = np.exp(-((np.log(x + 1) - 1.0) ** 2) / (2 * 0.5 ** 2)) / (x + 1)
    return v / v.sum()
def generator_probs(params, layers):
    qc = QuantumCircuit(N); p = 0
    for l in range(layers + 1):
        for q in range(N): qc.ry(params[p], q); p += 1
        if l < layers:
            for q in range(N): qc.cz(q, (q + 1) % N)
    return np.abs(Statevector(qc).data) ** 2
def sigmoid(z): return 1 / (1 + np.exp(-z))

layers = 2
theta = np.random.default_rng(0).normal(0, 0.3, N * (layers + 1))
pr = target_distribution()
pg = generator_probs(theta, layers)

w = np.zeros(DIM)          # discriminator log-odds per bin, D(x) = sigmoid(w[x])
for _ in range(40):
    D = sigmoid(w)
    w += 0.5 * (pr * (1 - D) - pg * D)

D = sigmoid(w)
d_real = (pr * D).sum()    # average score the discriminator gives real samples
d_gen = (pg * D).sum()     # ... and generated samples
print(f"mean D(real) = {d_real:.3f}")
print(f"mean D(gen)  = {d_gen:.3f}")
print("Discriminator separates real from fake" if d_real > d_gen + 0.1 else "Not separating yet")
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/w\s*\+=/.test(code)) return { pass: false, message: 'Add the discriminator weight update inside the loop.' }
          const r = stdout.match(/mean D\(real\)\s*=\s*([\d.]+)/)
          const g = stdout.match(/mean D\(gen\)\s*=\s*([\d.]+)/)
          if (!r || !g) return { pass: false, message: 'Print mean D(real) and mean D(gen).' }
          if (parseFloat(r[1]) <= parseFloat(g[1]) + 0.1) return { pass: false, message: 'D(real) should clearly exceed D(gen). Check the update sign.' }
          return { pass: true, message: `The discriminator tells them apart (${r[1]} vs ${g[1]}). Now make the generator fight back.` }
        },
      },
      {
        title: 'Run the adversarial game',
        goal: 'Complete the min-max loop: discriminator step, then a generator gradient step. Train until the total-variation distance drops below 0.08, and plot the result.',
        hint: 'Estimate dL_G/dtheta by finite differences (perturb each angle by eps, recompute -sum(pg*log D)), then theta -= lr * grad.',
        code: `# Step 3: adversarial training drives the generator onto the target
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector
import matplotlib.pyplot as plt

N = 3; DIM = 2 ** N
def target_distribution():
    x = np.arange(DIM)
    v = np.exp(-((np.log(x + 1) - 1.0) ** 2) / (2 * 0.5 ** 2)) / (x + 1)
    return v / v.sum()
def generator_probs(params, layers):
    qc = QuantumCircuit(N); p = 0
    for l in range(layers + 1):
        for q in range(N): qc.ry(params[p], q); p += 1
        if l < layers:
            for q in range(N): qc.cz(q, (q + 1) % N)
    return np.abs(Statevector(qc).data) ** 2
def sigmoid(z): return 1 / (1 + np.exp(-z))

layers = 2
npar = N * (layers + 1)
theta = np.random.default_rng(0).normal(0, 0.3, npar)
w = np.zeros(DIM)
pr = target_distribution()
tv = lambda pg: 0.5 * np.abs(pr - pg).sum()

for epoch in range(300):
    pg = generator_probs(theta, layers)
    # discriminator step
    for _ in range(2):
        D = sigmoid(w); w += 0.5 * (pr * (1 - D) - pg * D)
    D = sigmoid(w); logD = np.log(D + 1e-9)
    base = -(pg * logD).sum()
    grad = np.zeros(npar); eps = 1e-3
    # TODO: finite-difference gradient of the generator loss, then descend
    # for i in range(npar):
    #     t2 = theta.copy(); t2[i] += eps
    #     grad[i] = (-(generator_probs(t2, layers) * logD).sum() - base) / eps
    # theta -= 0.5 * grad

pg = generator_probs(theta, layers)
print(f"Final TV distance = {tv(pg):.4f}")

x = np.arange(DIM)
plt.bar(x - 0.2, pr, width=0.4, label="target", color="#94a3b8")
plt.bar(x + 0.2, pg, width=0.4, label="generator", color="#34d399")
plt.legend(); plt.title("qGAN: generated vs target distribution")
`,
        solution: `# Step 3: adversarial training drives the generator onto the target
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector
import matplotlib.pyplot as plt

N = 3; DIM = 2 ** N
def target_distribution():
    x = np.arange(DIM)
    v = np.exp(-((np.log(x + 1) - 1.0) ** 2) / (2 * 0.5 ** 2)) / (x + 1)
    return v / v.sum()
def generator_probs(params, layers):
    qc = QuantumCircuit(N); p = 0
    for l in range(layers + 1):
        for q in range(N): qc.ry(params[p], q); p += 1
        if l < layers:
            for q in range(N): qc.cz(q, (q + 1) % N)
    return np.abs(Statevector(qc).data) ** 2
def sigmoid(z): return 1 / (1 + np.exp(-z))

layers = 2
npar = N * (layers + 1)
theta = np.random.default_rng(0).normal(0, 0.3, npar)
w = np.zeros(DIM)
pr = target_distribution()
tv = lambda pg: 0.5 * np.abs(pr - pg).sum()

for epoch in range(300):
    pg = generator_probs(theta, layers)
    # discriminator step
    for _ in range(2):
        D = sigmoid(w); w += 0.5 * (pr * (1 - D) - pg * D)
    D = sigmoid(w); logD = np.log(D + 1e-9)
    base = -(pg * logD).sum()
    grad = np.zeros(npar); eps = 1e-3
    for i in range(npar):
        t2 = theta.copy(); t2[i] += eps
        grad[i] = (-(generator_probs(t2, layers) * logD).sum() - base) / eps
    theta -= 0.5 * grad

pg = generator_probs(theta, layers)
print(f"Final TV distance = {tv(pg):.4f}")

x = np.arange(DIM)
plt.bar(x - 0.2, pr, width=0.4, label="target", color="#94a3b8")
plt.bar(x + 0.2, pg, width=0.4, label="generator", color="#34d399")
plt.legend(); plt.title("qGAN: generated vs target distribution")
`,
        validate: ({ code, stdout, stderr, imageCount }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/theta\s*-=/.test(code)) return { pass: false, message: 'Add the generator gradient descent step: theta -= 0.5 * grad.' }
          const m = stdout.match(/Final TV distance\s*=\s*([\d.]+)/)
          if (!m) return { pass: false, message: 'Print the final TV distance.' }
          if (parseFloat(m[1]) > 0.08) return { pass: false, message: `TV is still ${m[1]}. Let it train — the generator update must run every epoch.` }
          if (!imageCount) return { pass: false, message: 'Plot the generated vs target distribution.' }
          return { pass: true, message: `Converged to TV = ${m[1]}. The generator learned the distribution — now put it to work.` }
        },
      },
      {
        title: 'Price an option with the loaded distribution',
        goal: 'Map each bin to a price and estimate an expected value / option payoff from the trained generator. It should match the target within a cent or two, and plot it.',
        hint: 'prices = 100 + 20*arange(DIM); expected value = sum(p * prices); call payoff = maximum(prices - K, 0).',
        code: `# Step 4: use the trained generator as a state-preparation circuit for pricing
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector
import matplotlib.pyplot as plt

N = 3; DIM = 2 ** N
def target_distribution():
    x = np.arange(DIM)
    v = np.exp(-((np.log(x + 1) - 1.0) ** 2) / (2 * 0.5 ** 2)) / (x + 1)
    return v / v.sum()
def generator_probs(params, layers):
    qc = QuantumCircuit(N); p = 0
    for l in range(layers + 1):
        for q in range(N): qc.ry(params[p], q); p += 1
        if l < layers:
            for q in range(N): qc.cz(q, (q + 1) % N)
    return np.abs(Statevector(qc).data) ** 2
def sigmoid(z): return 1 / (1 + np.exp(-z))

# --- quickly retrain the generator (same loop as step 3) ---
layers = 2; npar = N * (layers + 1)
theta = np.random.default_rng(0).normal(0, 0.3, npar); w = np.zeros(DIM)
pr = target_distribution()
for _ in range(300):
    pg = generator_probs(theta, layers)
    for _ in range(2):
        D = sigmoid(w); w += 0.5 * (pr * (1 - D) - pg * D)
    D = sigmoid(w); logD = np.log(D + 1e-9); base = -(pg * logD).sum()
    grad = np.zeros(npar)
    for i in range(npar):
        t2 = theta.copy(); t2[i] += 1e-3
        grad[i] = (-(generator_probs(t2, layers) * logD).sum() - base) / 1e-3
    theta -= 0.5 * grad
pg = generator_probs(theta, layers)

prices = 100 + 20 * np.arange(DIM)   # each bin -> an asset price
STRIKE = 150

# TODO: expected price and expected call payoff under the GENERATED distribution
# e_price = (pg * prices).sum()
# payoff = np.maximum(prices - STRIKE, 0)
# e_option = (pg * payoff).sum()
e_price = 0.0
e_option = 0.0

print(f"Expected price  target={(pr*prices).sum():.2f}  generated={e_price:.2f}")
print(f"Call payoff (K={STRIKE})  target={(pr*np.maximum(prices-STRIKE,0)).sum():.2f}  generated={e_option:.2f}")

plt.bar(prices, pg, width=14, color="#34d399")
plt.axvline(STRIKE, color="#f87171", linestyle="--", label=f"strike {STRIKE}")
plt.legend(); plt.title("Quantum-loaded price distribution")
`,
        solution: `# Step 4: use the trained generator as a state-preparation circuit for pricing
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector
import matplotlib.pyplot as plt

N = 3; DIM = 2 ** N
def target_distribution():
    x = np.arange(DIM)
    v = np.exp(-((np.log(x + 1) - 1.0) ** 2) / (2 * 0.5 ** 2)) / (x + 1)
    return v / v.sum()
def generator_probs(params, layers):
    qc = QuantumCircuit(N); p = 0
    for l in range(layers + 1):
        for q in range(N): qc.ry(params[p], q); p += 1
        if l < layers:
            for q in range(N): qc.cz(q, (q + 1) % N)
    return np.abs(Statevector(qc).data) ** 2
def sigmoid(z): return 1 / (1 + np.exp(-z))

# --- quickly retrain the generator (same loop as step 3) ---
layers = 2; npar = N * (layers + 1)
theta = np.random.default_rng(0).normal(0, 0.3, npar); w = np.zeros(DIM)
pr = target_distribution()
for _ in range(300):
    pg = generator_probs(theta, layers)
    for _ in range(2):
        D = sigmoid(w); w += 0.5 * (pr * (1 - D) - pg * D)
    D = sigmoid(w); logD = np.log(D + 1e-9); base = -(pg * logD).sum()
    grad = np.zeros(npar)
    for i in range(npar):
        t2 = theta.copy(); t2[i] += 1e-3
        grad[i] = (-(generator_probs(t2, layers) * logD).sum() - base) / 1e-3
    theta -= 0.5 * grad
pg = generator_probs(theta, layers)

prices = 100 + 20 * np.arange(DIM)   # each bin -> an asset price
STRIKE = 150

e_price = (pg * prices).sum()
payoff = np.maximum(prices - STRIKE, 0)
e_option = (pg * payoff).sum()

print(f"Expected price  target={(pr*prices).sum():.2f}  generated={e_price:.2f}")
print(f"Call payoff (K={STRIKE})  target={(pr*np.maximum(prices-STRIKE,0)).sum():.2f}  generated={e_option:.2f}")

plt.bar(prices, pg, width=14, color="#34d399")
plt.axvline(STRIKE, color="#f87171", linestyle="--", label=f"strike {STRIKE}")
plt.legend(); plt.title("Quantum-loaded price distribution")
`,
        validate: ({ code, stdout, stderr, imageCount }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/np\.maximum/.test(code)) return { pass: false, message: 'Compute the call payoff with np.maximum(prices - STRIKE, 0).' }
          const m = stdout.match(/Expected price\s*target=([\d.]+)\s*generated=([\d.]+)/)
          if (!m) return { pass: false, message: 'Print the expected price for target and generated.' }
          if (Math.abs(parseFloat(m[1]) - parseFloat(m[2])) > 3) return { pass: false, message: 'The generated expected price should match the target. Make sure e_price uses pg and prices.' }
          if (!imageCount) return { pass: false, message: 'Plot the quantum-loaded price distribution.' }
          return { pass: true, message: 'Project done. You loaded a financial distribution with a trained quantum circuit and priced an option from it.' }
        },
      },
    ],
    challenges: [
      'Switch the target to a bimodal (two-regime) distribution and see whether 1 ansatz layer can fit it, or whether you need more depth.',
      'Track the discriminator and generator losses separately and plot them — can you spot the adversarial back-and-forth?',
      'Scale to 4 qubits (16 bins) and measure how the parameter count and training time grow.',
      'Replace the finite-difference gradient with the parameter-shift rule and confirm you get the same result with exact gradients.',
    ],
    expectedOutput:
      'Step 1: the untrained generator is far from the target (TV well above 0.1). Step 2: the discriminator scores the real distribution clearly higher than the generated one. Step 3: adversarial training drives the TV distance below 0.01 and the two bar charts overlap. Step 4: the expected price and option payoff from the generated distribution match the target to within a cent. In the Lab, pressing Train animates the generator bars sliding onto the target while the discriminator curve flattens toward 0.5.',
    paper: {
      cite: 'Quantum Generative Adversarial Networks for Learning and Loading Random Distributions by Zoufal, Lucchi & Woerner (2019)',
      arxiv: '1904.00043',
    },
  },
}

export function getProjectWorkspace(slug) {
  return PROJECT_WORKSPACES[slug] || null
}

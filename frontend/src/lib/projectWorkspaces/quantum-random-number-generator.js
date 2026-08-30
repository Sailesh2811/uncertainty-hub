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
      'Fix a biased device with a randomness extractor instead of pretending the hardware is perfect.',
      'Turn certified bits into a number in a range without reintroducing bias.',
      'Understand why passing every statistical test still does not prove a generator is random.',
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
        title: 'No real device is this clean',
        body:
          'A real QRNG is never a perfect coin. Two faults dominate. The rotation may be miscalibrated, so the gate is really RY(\\theta) for some \\theta \\neq \\pi/2 and P(1) = \\sin^{2}(\\theta/2) instead of \\tfrac{1}{2} — that one you fix by recalibrating. The detector may also be asymmetric: a true 1 sometimes reads as 0, because the photon was missed or the qubit relaxed during readout. That one happens after the quantum state is gone, so no amount of recalibration touches it. Dial both in the lab and watch the certification fail.',
      },
      {
        title: 'Extract, do not wish',
        body:
          'Because you cannot fix the detector, you post-process. Von Neumann\'s trick is the cleanest idea in the field: read the raw bits in pairs, emit 0 for 01 and 1 for 10, and throw away 00 and 11. For a source with any fixed bias p, the pairs 01 and 10 are equally likely, so the output is provably unbiased no matter how bad p is. You pay for it in throughput — at most 25% of the input survives, and far less as the bias grows. Toeplitz hashing is what real hardware ships: it emits only as many bits as the measured min-entropy can justify, minus a security margin. Every deployed QRNG has a stage like this.',
      },
      {
        title: 'Why tests cannot certify randomness',
        body:
          'Run the lab with the source set to Seeded PRNG or Vendor tape. Both earn GOLD: perfectly balanced, flat histogram, every p-value clean. Then reveal the attacker\'s prediction and watch it match all eight numbers before you press run. This is the fact that motivates the whole field — a statistical test measures what a stream looks like, never whether somebody else already has a copy. The only way out is device-independent certification, where a Bell inequality violation guarantees the numbers cannot have been written down in advance. That is the Bell / CHSH project.',
      },
      {
        title: 'Make it your own',
        body:
          'Turn it into a quantum_randint(low, high) helper — carefully, because \\text{value} \\bmod 6 on three bits is biased and rejection sampling is not — or build a random hex string for a key. The reference paper (Herrero-Collantes and Garcia-Escartin, arXiv:1604.03304) shows how real hardware does all of this.',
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
      {
        title: 'Debias a broken device',
        goal: 'The detector is biased and you cannot fix it. Implement Von Neumann debiasing so the output is fair anyway.',
        hint: 'Walk the raw bits two at a time. Skip a pair when both bits match; otherwise append the first bit of the pair.',
        code: `# Step 5: rescue a biased source with an extractor
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator
import math

# A miscalibrated device: RY(theta) instead of a perfect H, so P(1) = 0.35.
THETA = 2 * math.asin(math.sqrt(0.35))
SHOTS = 20000

qc = QuantumCircuit(1, 1)
qc.ry(THETA, 0)
qc.measure(0, 0)

memory = AerSimulator().run(qc, shots=SHOTS, memory=True).result().get_memory()
raw = [int(b) for b in memory]
print(f"Raw      P(1) = {sum(raw)/len(raw):.4f}  <- biased")

def von_neumann(bits):
    """01 -> 0, 10 -> 1; discard 00 and 11."""
    out = []
    for i in range(0, len(bits) - 1, 2):
        pass  # TODO: keep this pair only if the two bits differ, and emit the first one
    return out

clean = von_neumann(raw)
if clean:
    print(f"Extracted P(1) = {sum(clean)/len(clean):.4f}  <- fair")
    print(f"Throughput: {len(clean)}/{len(raw)} = {len(clean)/len(raw)*100:.1f}%")
else:
    print("Extractor returned nothing yet.")
`,
        solution: `# Step 5: rescue a biased source with an extractor
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator
import math

# A miscalibrated device: RY(theta) instead of a perfect H, so P(1) = 0.35.
THETA = 2 * math.asin(math.sqrt(0.35))
SHOTS = 20000

qc = QuantumCircuit(1, 1)
qc.ry(THETA, 0)
qc.measure(0, 0)

memory = AerSimulator().run(qc, shots=SHOTS, memory=True).result().get_memory()
raw = [int(b) for b in memory]
print(f"Raw      P(1) = {sum(raw)/len(raw):.4f}  <- biased")

def von_neumann(bits):
    """01 -> 0, 10 -> 1; discard 00 and 11."""
    out = []
    for i in range(0, len(bits) - 1, 2):
        if bits[i] != bits[i + 1]:
            out.append(bits[i])
    return out

clean = von_neumann(raw)
if clean:
    print(f"Extracted P(1) = {sum(clean)/len(clean):.4f}  <- fair")
    print(f"Throughput: {len(clean)}/{len(raw)} = {len(clean)/len(raw)*100:.1f}%")
else:
    print("Extractor returned nothing yet.")
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (/pass\s*#\s*TODO/.test(code)) return { pass: false, message: 'The extractor is still a stub — fill in the loop body.' }
          const m = stdout.match(/Extracted\s+P\(1\)\s*=\s*([\d.]+)/)
          if (!m) return { pass: false, message: 'No extracted bits yet. Make von_neumann return the kept bits.' }
          const p1 = parseFloat(m[1])
          if (p1 < 0.47 || p1 > 0.53) {
            return { pass: false, message: `Extracted P(1) = ${p1.toFixed(3)}, still not fair. Emit one bit per *unequal* pair only.` }
          }
          const t = stdout.match(/Throughput:.*?=\s*([\d.]+)%/)
          if (t && parseFloat(t[1]) > 30) {
            return { pass: false, message: 'Throughput above 30% means you kept pairs you should have discarded.' }
          }
          return { pass: true, message: `A 35/65 device now emits perfectly fair bits — at ${t ? t[1] : '~23'}% of the rate. That trade is what every real QRNG makes.` }
        },
      },
      {
        title: 'A fair number in a range',
        goal: 'Write quantum_randint(1, 6). The obvious modulo version is biased — use rejection sampling so it is not.',
        hint: 'Three bits give 0..7. Discard any draw of 6 or 7 and take another, then add 1.',
        code: `# Step 6: a fair die from quantum bits
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator
from collections import Counter

SIDES = 6
WIDTH = 3            # 3 bits cover 0..7
ROLLS = 12000

qc = QuantumCircuit(WIDTH, WIDTH)
qc.h(range(WIDTH))
qc.measure(range(WIDTH), range(WIDTH))

memory = AerSimulator().run(qc, shots=ROLLS, memory=True).result().get_memory()
draws = [int(b, 2) for b in memory]

naive = [(v % SIDES) + 1 for v in draws]
print("Naive  v % 6:", dict(sorted(Counter(naive).items())))

# TODO: build 'fair' by discarding any draw that is 6 or 7, then (v % SIDES) + 1
fair = []

if fair:
    counts = Counter(fair)
    print("Fair rejection:", dict(sorted(counts.items())))
    spread = max(counts.values()) / min(counts.values())
    print(f"Worst face ratio: {spread:.3f}  (1.000 is perfect)")
    print(f"Discarded {len(draws) - len(fair)} of {len(draws)} draws")
`,
        solution: `# Step 6: a fair die from quantum bits
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator
from collections import Counter

SIDES = 6
WIDTH = 3            # 3 bits cover 0..7
ROLLS = 12000

qc = QuantumCircuit(WIDTH, WIDTH)
qc.h(range(WIDTH))
qc.measure(range(WIDTH), range(WIDTH))

memory = AerSimulator().run(qc, shots=ROLLS, memory=True).result().get_memory()
draws = [int(b, 2) for b in memory]

naive = [(v % SIDES) + 1 for v in draws]
print("Naive  v % 6:", dict(sorted(Counter(naive).items())))

# Anything at or above the last whole multiple of SIDES is thrown away.
limit = (2 ** WIDTH) // SIDES * SIDES     # = 6
fair = [(v % SIDES) + 1 for v in draws if v < limit]

if fair:
    counts = Counter(fair)
    print("Fair rejection:", dict(sorted(counts.items())))
    spread = max(counts.values()) / min(counts.values())
    print(f"Worst face ratio: {spread:.3f}  (1.000 is perfect)")
    print(f"Discarded {len(draws) - len(fair)} of {len(draws)} draws")
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/Fair rejection/.test(stdout)) return { pass: false, message: 'fair is still empty — build it by rejecting the out-of-range draws.' }
          if (!/<\s*limit|<\s*6|!=\s*6|not in \(6, 7\)/.test(code)) {
            return { pass: false, message: 'No rejection step yet. Skip the draws that land on 6 or 7 instead of folding them back with %.' }
          }
          const m = stdout.match(/Worst face ratio:\s*([\d.]+)/)
          if (!m) return { pass: false, message: 'Print the worst face ratio so the fairness can be checked.' }
          const ratio = parseFloat(m[1])
          if (ratio > 1.12) {
            return { pass: false, message: `Worst face ratio ${ratio.toFixed(3)} — still lumpy. Make sure 6 and 7 are discarded, not remapped.` }
          }
          return { pass: true, message: 'Fair in a range, and you can see the naive version was not. Project complete — you built, broke, debiased and certified a QRNG.' }
        },
      },
    ],
    challenges: [
      'Make a random 128-bit key and print it as a hex string.',
      'Raise SHOTS and see how much more even the counts get — and how much of that evenness was only ever sample size.',
      'Implement the parity extractor (XOR the bits in pairs) and find a source it fails on. Hint: it assumes the bits are independent.',
      'Estimate min-entropy the way NIST SP 800-90B does — the upper confidence bound on the most common value — and see why a 40-bit sample can never claim 1.000 bits per bit.',
      'Seed a Python PRNG, run the full test battery on it, and confirm it passes everything. Then print the seed.',
    ],
    expectedOutput:
      'An almost even spread across all 2^{n} results and a flat chart. With NUM_QUBITS set to 1 you should see about 50% for |0\\rangle and 50% for |1\\rangle.',
    paper: {
      cite: 'Quantum Random Number Generators by Herrero-Collantes and Garcia-Escartin (2017)',
      arxiv: '1604.03304',
    },
}

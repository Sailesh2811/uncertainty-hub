// Brief, guided code track and lab wiring for one project workspace.
// One module per project so /projects/:slug downloads only its own brief;
// see ../projectWorkspaces.js for the loader that maps slugs to these files.

export default {
    slug: 'quantum-random-number-generator',
    level: 'beginner',
    levelLabel: 'Beginner',
    tag: 'Randomness',
    title: 'Quantum Random Number Generator',
    estimate: '20 to 30 min',
    summary:
      'Build a random number generator from qubit measurements. A Hadamard gate puts a qubit into an equal superposition: |0\\rangle becomes (|0\\rangle + |1\\rangle)/\\sqrt{2}. Measuring that state gives 0 or 1, each with probability \\tfrac{1}{2}. The result is not decided before the measurement, so nobody can know it in advance. An ordinary computer cannot do this: its random numbers are pseudorandom, which means they are calculated from a starting value called a seed. You will turn qubit bits into numbers, check that they are evenly spread, repair a faulty device, and find out why passing statistical tests does not prove randomness.',
    concepts: ['Superposition', 'Hadamard gate', 'Measurement', 'Born rule', 'Randomness extraction'],
    objectives: [
      'Put a qubit into the equal superposition (|0\\rangle + |1\\rangle)/\\sqrt{2} with a Hadamard gate.',
      'Measure it many times and confirm that 0 and 1 each appear about half the time.',
      'Combine n qubits into a random whole number from 0 to 2^{n}-1.',
      'Check that all 2^{n} values appear about equally often.',
      'Remove the bias of a faulty device with a randomness extractor.',
      'Turn random bits into a fair number in a range, such as a die roll.',
      'Explain why passing every statistical test does not prove a generator is random.',
    ],
    // `workbench` names the panel where the step is done, and the Guide shows a
    // button that opens it. Omit it for a step that is reading only.
    steps: [
      {
        title: 'One qubit, one fair coin',
        workbench: 'code',
        body:
          'Start with a qubit in |0\\rangle and apply a Hadamard gate, H. The state becomes (|0\\rangle + |1\\rangle)/\\sqrt{2}. The Born rule says the probability of a result is the squared size of its amplitude, and here that is (1/\\sqrt{2})^{2} = \\tfrac{1}{2} for each. So a measurement gives 0 or 1 with equal chance. One measured qubit is one random bit. Do code steps 1 and 2, and check that each result is near 50%.',
      },
      {
        title: 'Stack qubits into a number',
        workbench: 'code',
        body:
          'One qubit gives one bit. n qubits, each with its own H and its own measurement, give n independent bits. Read those bits as a binary number and you get a value from 0 to 2^{n}-1. For example, 3 qubits give a value from 0 to 7. In code step 3, change the qubit count near the top of the program and watch the range change.',
      },
      {
        title: 'Check that the spread is even',
        workbench: 'lab',
        body:
          'A fair generator makes every value equally likely. After many shots, each value should appear about \\text{shots}/2^{n} times. The counts never match that exactly. Small differences are sampling noise, and they shrink compared with the total as you take more shots. A value that stays far too high or too low over many runs means the generator is biased. In the Lab, press Run and watch the bars settle toward the dashed line.',
      },
      {
        title: 'Real devices have faults',
        workbench: 'lab',
        body:
          'A real device is never a perfect coin. Two faults are common. First, the rotation can be miscalibrated. The gate is then RY(\\theta) with \\theta \\neq \\pi/2, so P(1) = \\sin^{2}(\\theta/2) instead of \\tfrac{1}{2}. Recalibrating the gate fixes this. Second, the detector can be asymmetric: a true 1 is sometimes read as 0. This happens after the measurement, so recalibrating the gate cannot fix it. In the Lab, open Hardware, set each fault, press Run, and watch the certification fail.',
      },
      {
        title: 'Remove bias with an extractor',
        workbench: 'code',
        body:
          'An extractor turns biased bits into fair bits by throwing some of them away. Von Neumann\'s method reads the bits in pairs. It outputs 0 for the pair 01, outputs 1 for the pair 10, and discards 00 and 11. Suppose each bit is 1 with probability p and the bits are independent. Then 01 and 10 each have probability p(1-p), so the output is fair for any p. The cost is output rate: at most 1 input bit in 4 survives, and fewer when p is far from \\tfrac{1}{2}. Real devices usually use Toeplitz hashing instead. It keeps only as many bits as the measured min-entropy supports. Min-entropy is the worst-case amount of randomness in each bit. Code step 5 has you write Von Neumann\'s method, and the Lab\'s Extractor module lets you compare all three.',
      },
      {
        title: 'A fair number in a range',
        workbench: 'code',
        body:
          'A six-sided die needs a value from 1 to 6. Three bits give a value from 0 to 7. The obvious method is (\\text{value} \\bmod 6) + 1. It sends 6 and 7 to faces 1 and 2, so those two faces come up twice as often as the others. Rejection sampling fixes this: discard 6 and 7 and draw again. Every value that remains is equally likely. Code step 6 has you compare both methods.',
      },
      {
        title: 'Why tests cannot prove randomness',
        workbench: 'lab',
        body:
          'In the Lab, open Source and choose Seeded PRNG or Vendor tape. Both pass every test, and with enough shots both reach GOLD. Now open Attacker and reveal the prediction before you press Run. It lists the next eight outputs. After the run, all eight match. A statistical test checks what a stream of bits looks like. It cannot check whether someone else already knows the stream. Device-independent certification closes this gap: a violated Bell inequality shows that the outputs could not have been fixed in advance. The Bell / CHSH project covers it.',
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
          return { pass: true, message: 'A fair quantum coin. Each shot gives one random bit.' }
        },
      },
      {
        title: 'Stack qubits into a random number',
        goal: 'Use several qubits to make a random whole number from 0 to 2^{n}-1. Set the number of qubits, then apply H to every qubit and measure them all.',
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
        goal: 'Plot the results. With enough shots, every value should land near \\text{shots}/2^{n}, so the chart looks almost flat.',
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
          return { pass: true, message: 'The spread is even. Two steps left: repair a biased device, then make a fair die roll.' }
        },
      },
      {
        title: 'Debias a broken device',
        goal: 'This device reads 1 only 35% of the time. Suppose you cannot fix the hardware. Write Von Neumann\'s extractor so the output is fair anyway.',
        hint: 'Read the raw bits two at a time. Skip a pair when both bits match. Otherwise, append the first bit of the pair.',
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
          if (/pass\s*#\s*TODO/.test(code)) return { pass: false, message: 'The extractor is still empty. Fill in the loop body.' }
          const m = stdout.match(/Extracted\s+P\(1\)\s*=\s*([\d.]+)/)
          if (!m) return { pass: false, message: 'No extracted bits yet. Make von_neumann return the kept bits.' }
          const p1 = parseFloat(m[1])
          if (p1 < 0.47 || p1 > 0.53) {
            return { pass: false, message: `Extracted P(1) = ${p1.toFixed(3)}, still not fair. Output one bit only for pairs whose two bits differ.` }
          }
          const t = stdout.match(/Throughput:.*?=\s*([\d.]+)%/)
          if (t && parseFloat(t[1]) > 30) {
            return { pass: false, message: 'More than 30% of the bits survived, so some matching pairs were kept. Discard 00 and 11.' }
          }
          return { pass: true, message: `A 35/65 device now gives fair bits, at ${t ? t[1] : 'about 23'}% of the raw rate. Every real QRNG makes this trade.` }
        },
      },
      {
        title: 'A fair number in a range',
        goal: 'Make fair die rolls from 1 to 6. The obvious modulo method is biased. Use rejection sampling instead.',
        hint: 'Three bits give 0 to 7. Keep only the draws below 6, then add 1.',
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
          if (!/Fair rejection/.test(stdout)) return { pass: false, message: 'fair is still empty. Build it from the draws below 6.' }
          if (!/<\s*limit|<\s*6|!=\s*6|not in \(6, 7\)/.test(code)) {
            return { pass: false, message: 'No rejection step yet. Skip the draws that land on 6 or 7 instead of folding them back with %.' }
          }
          const m = stdout.match(/Worst face ratio:\s*([\d.]+)/)
          if (!m) return { pass: false, message: 'Print the worst face ratio so the fairness can be checked.' }
          const ratio = parseFloat(m[1])
          if (ratio > 1.12) {
            return { pass: false, message: `Worst face ratio ${ratio.toFixed(3)}, still uneven. Make sure 6 and 7 are discarded, not remapped.` }
          }
          return { pass: true, message: 'Fair die rolls, and the output shows the modulo version was not fair. Project complete: you built a QRNG, repaired a biased one and used its bits correctly.' }
        },
      },
    ],
    challenges: [
      'Make a random 128-bit key from quantum bits and print it as a hex string.',
      'Increase SHOTS and watch the counts even out. Work out how much of the unevenness was only sampling noise.',
      'Write the parity extractor (XOR the bits in pairs). Then find a source it fails on. Hint: it assumes the bits are independent.',
      'Estimate min-entropy the way NIST SP 800-90B does, from an upper confidence bound on the probability of the most common value. Explain why a 40-bit sample can never claim a full 1.000 bits of randomness per bit.',
      'Seed a Python PRNG, run the full test battery on it and confirm it passes. Then print the seed, and check that anyone who has it can repeat every output.',
    ],
    expectedOutput:
      'In code step 4 the histogram is almost flat: each of the 2^{n} values appears close to \\text{shots}/2^{n} times. With 1 qubit you see about 50% 0 and 50% 1. In code step 5, P(1) after Von Neumann extraction is close to 0.5, although the raw bits give about 0.35. In code step 6, the rejection-sampled die has a worst face ratio close to 1.000.',
    paper: {
      cite: 'Quantum Random Number Generators by Herrero-Collantes and Garcia-Escartin (2017)',
      arxiv: '1604.03304',
    },
}

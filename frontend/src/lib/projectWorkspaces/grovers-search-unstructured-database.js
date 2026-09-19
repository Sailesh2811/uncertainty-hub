// Brief, guided code track and lab wiring for one project workspace.
// One module per project so /projects/:slug downloads only its own brief —
// see ../projectWorkspaces.js for the loader that maps slugs to these files.

export default {
    slug: 'grovers-search-unstructured-database',
    level: 'beginner',
    levelLabel: 'Beginner',
    tag: 'Search',
    title: "Grover's Search on a Tiny Unstructured Database",
    estimate: '40 to 50 min',
    summary:
      'You will search a list of 8 items for one marked item, using Grover\'s algorithm on 3 qubits. The list has no order and gives no clues, so a classical search must check items one at a time, and on average it checks about half of them. Grover\'s algorithm finds the item with about \\tfrac{\\pi}{4}\\sqrt{N} calls to a checking circuit called the oracle, instead of about N/2 checks. For 8 items that is 2 calls against about 4, a small gain. For a million items it is about 785 calls against about 500,000. This is called a quadratic speedup: the cost goes from N to about \\sqrt{N}. It is a large saving, but it is not exponential.',
    concepts: ['Quantum oracle', 'Amplitude amplification', 'Diffusion operator', 'Quadratic speedup'],
    objectives: [
      'Put 3 qubits into an equal superposition of all 8 indices, and say why each index has amplitude \\tfrac{1}{\\sqrt{8}} \\approx 0.354.',
      'Build an oracle that flips the sign of one index, and explain why that alone changes no measurement result.',
      'Apply the diffuser and predict the new amplitudes from the mean.',
      'Choose the number of iterations with \\lfloor\\tfrac{\\pi}{4}\\sqrt{N}\\rfloor and show that more iterations make the result worse.',
      'Count oracle queries for Grover and for a one-by-one search, and explain why the speedup is quadratic and not exponential.',
      'Say plainly what Grover\'s algorithm does not do: it does not check every item at once.',
    ],
    steps: [
      {
        title: 'The search problem, and how we count cost',
        body:
          'We have N = 8 items, numbered 0 to 7. One of them is marked. The only way to learn anything is to ask a checker called the oracle about an item. It answers yes for the marked item and no for every other one. Each question is one query, and cost is counted in queries. A classical search asks about one item per query. The list has no order to exploit, so it goes through items one at a time and needs about half of them on average. If the first 7 all say no, the 8th must be the answer, so it never needs more than 7.',
      },
      {
        title: 'Spread the amplitude evenly',
        workbench: 'code',
        body:
          'Three qubits have 2^{3} = 8 basis states, |000\\rangle to |111\\rangle, one for each item. An amplitude is a number attached to each possible result, and its square is the probability of that result. A Hadamard on every qubit gives all 8 states the same amplitude, \\tfrac{1}{\\sqrt{8}} \\approx 0.354, so each has a chance of 0.354^{2} = 0.125, or 12.5%. This is not the computer looking at all 8 items. It is a state that, if you measured it now, would give a random item. Run code step 1 and check that all 8 results come up about equally often.',
      },
      {
        title: 'Mark the item with the oracle',
        workbench: 'lab',
        body:
          'The quantum oracle is the checker built as a circuit. It flips the sign of the marked item\'s amplitude and leaves the other seven alone. For fig, index 5 or |101\\rangle, the amplitude goes from +0.354 to −0.354. The probability is the square, and (−0.354)² is still 0.125, so measuring now would tell you nothing. The sign is information you cannot see directly. The next step turns it into something you can see. In the lab, pick an item and press Apply the oracle. In code step 2, check that one amplitude is negative while every probability stays at 0.125.',
      },
      {
        title: 'Reflect about the mean with the diffuser',
        workbench: 'lab',
        body:
          'The diffuser replaces every amplitude a with 2m − a, where m is the mean (the average) of all 8 amplitudes. This is a reflection about the mean: a value below the mean ends up the same distance above it. Worked example: after the oracle, seven amplitudes are 0.354 and one is −0.354. Add the eight amplitudes and divide by 8: the mean is about 0.265. Each unmarked amplitude becomes twice the mean minus 0.354, about 0.177. The marked one becomes twice the mean plus 0.354, about 0.884, and 0.884² is about 0.78. One oracle plus one diffuser is one Grover iteration, and it lifts the marked item from 12.5% to 78%. Press Apply the diffuser and watch the bars jump across the dashed mean line.',
      },
      {
        title: 'Stop at the right number of iterations',
        workbench: 'lab',
        body:
          'Each iteration turns the state by the same angle toward the marked item. That angle is 2\\theta, where \\sin\\theta = \\tfrac{1}{\\sqrt{N}}. After k iterations the chance of finding the item is \\sin^{2}((2k+1)\\theta). For N = 8, \\theta \\approx 20.7^{\\circ}, so the chance is 12.5% at k = 0, 78.1% at k = 1, 94.5% at k = 2 and 33.0% at k = 3. The best whole number is \\lfloor\\tfrac{\\pi}{4}\\sqrt{N}\\rfloor, which is 2 here. Past it the state turns beyond the target and the chance falls. Measure at 2 iterations: the item comes up about 945 times in 1,000, not every time. Grover\'s algorithm can miss, and then you run it again. Then apply one more iteration and watch the chance drop.',
      },
      {
        title: 'Race a one-by-one search',
        workbench: 'lab',
        body:
          'Now the item is hidden in a random place for each search, and both sides pay one query per oracle call. Grover\'s algorithm pays \\lfloor\\tfrac{\\pi}{4}\\sqrt{N}\\rfloor queries for its iterations, then one more to check the item it measured, and starts again if the check says no. At N = 8 it averages about 3.2 queries and the one-by-one search about 4.4, a small gain. At N = 1024 (10 qubits) it is about 26 against about 512. Open the Race module, race at three or more sizes, and check that the measured dots sit on the two expected lines.',
      },
      {
        title: 'Run the whole search in code',
        workbench: 'code',
        body:
          'Code steps 3 and 4 put it together: Hadamards, then oracle and diffuser repeated, then a measurement on 2,048 shots. After one iteration the target |101\\rangle should come up about 78% of the time, and after two about 94.5%, towering over the other seven in the histogram. Then change the target number and run it again. The same circuit finds any item, because only the oracle knows which one is marked.',
      },
      {
        title: 'What Grover\'s algorithm does not do',
        body:
          'Three wrong ideas are common. First, it does not check all items at once. If it did, one query would be enough. It needs about \\sqrt{N} queries, and each one moves a little amplitude toward the answer. Second, the speedup is quadratic, not exponential: for a million items it cuts about 500,000 checks to about 785 queries. Third, it is not a fast way to look things up in a stored table. Loading N records into a circuit already costs about N steps. It pays off when the oracle is a test you can compute, such as whether a candidate satisfies every rule of a puzzle, and there is no better method than trying candidates. It is also the best possible: no quantum algorithm can search an unstructured list with fewer than about \\sqrt{N} queries.',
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
        goal: 'Call the oracle so it flips the sign of the target index, 5 (fig, written |101\\rangle). Its amplitude should turn negative while every probability stays at 0.125.',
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
    print(f"  |{i:03b}> ({i}) amplitude {a:+.3f}  probability {a*a:.3f}{flag}")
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
    print(f"  |{i:03b}> ({i}) amplitude {a:+.3f}  probability {a*a:.3f}{flag}")
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/oracle\s*\(\s*qc\s*\)/.test(code)) return { pass: false, message: 'Call oracle(qc) where the TODO is.' }
          if (!/marked/.test(stdout)) return { pass: false, message: 'No marked item. The target amplitude should be negative.' }
          return { pass: true, message: 'The target amplitude is negative and every probability is still 0.125. Measuring now would find nothing. Next, amplify it.' }
        },
      },
      {
        title: 'Amplify the target (one Grover iteration)',
        goal: 'Run one full Grover iteration: the oracle, then the diffuser. The target probability should jump from 12.5% to about 78%.',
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
        goal: 'Use the best number of iterations, 2 for 8 items, and plot the histogram. The target should come up in about 94.5% of shots.',
        hint: 'Call plot_histogram(counts) from qiskit.visualization with matplotlib.',
        code: `# Step 4: the full search with a chart
# For N items the best number of iterations is floor((pi/4)*sqrt(N)). For 8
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

iterations = math.floor((math.pi / 4) * math.sqrt(N_ITEMS))
print("Optimal iterations:", iterations)

qc = QuantumCircuit(N_QUBITS, N_QUBITS)
qc.h(range(N_QUBITS))
for _ in range(iterations):
    oracle(qc)
    diffuser(qc)
qc.measure(range(N_QUBITS), range(N_QUBITS))

counts = AerSimulator().run(qc, shots=2048).result().get_counts()
target_bits = format(TARGET, f"0{N_QUBITS}b")
print(f"Target |{target_bits}> found in {counts.get(target_bits, 0) / 2048 * 100:.1f}% of shots")

# TODO: draw the result
# plot_histogram(counts, title="Grover search: the marked item wins")
`,
        solution: `# Step 4: the full search with a chart
# For N items the best number of iterations is floor((pi/4)*sqrt(N)). For 8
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

iterations = math.floor((math.pi / 4) * math.sqrt(N_ITEMS))
print("Optimal iterations:", iterations)

qc = QuantumCircuit(N_QUBITS, N_QUBITS)
qc.h(range(N_QUBITS))
for _ in range(iterations):
    oracle(qc)
    diffuser(qc)
qc.measure(range(N_QUBITS), range(N_QUBITS))

counts = AerSimulator().run(qc, shots=2048).result().get_counts()
target_bits = format(TARGET, f"0{N_QUBITS}b")
print(f"Target |{target_bits}> found in {counts.get(target_bits, 0) / 2048 * 100:.1f}% of shots")

plot_histogram(counts, title="Grover search: the marked item wins")
`,
        validate: ({ code, stdout, stderr, imageCount }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/plot_histogram/.test(code)) return { pass: false, message: 'Call plot_histogram(counts) to draw the result.' }
          if (!imageCount) return { pass: false, message: 'No chart was made. Make sure plot_histogram runs.' }
          const m = stdout.match(/found in\s*([\d.]+)%/)
          if (!m || parseFloat(m[1]) < 85) return { pass: false, message: 'The target should come up in about 94.5% of shots. Check that the loop runs oracle then diffuser the printed number of times.' }
          return { pass: true, message: `Search complete: the target came up in ${m[1]}% of shots after 2 iterations. Try the challenges in Go further.` }
        },
      },
    ],
    challenges: [
      'Change TARGET to another index, for example 6 (grape, |110\\rangle), and check that 2 iterations still find it about 94.5% of the time.',
      'Run 3 and then 4 iterations. The target should fall to about 33% and then about 1%, because the state keeps turning past it.',
      'Scale up to 4 qubits (16 items) by changing the qubit count near the top of the program. The best number is now \\lfloor\\tfrac{\\pi}{4}\\sqrt{16}\\rfloor = 3, and the target should reach about 96%.',
      'Mark two items: call the oracle for two different targets in each iteration. With M marked items \\sin\\theta = \\sqrt{M/N}, so with 2 of 8 marked a single iteration finds one of them every time.',
    ],
    expectedOutput:
      'Step 1 shows all 8 items near 12.5%. Step 2 shows index 5, |101\\rangle, with amplitude −0.354 and every probability still 0.125. Step 3 lifts the target to about 78%. Step 4 prints 2 iterations and the target at about 94.5%, and the histogram shows |101\\rangle towering over the other seven.',
    paper: {
      cite: 'A fast quantum mechanical algorithm for database search by Grover (1996)',
      arxiv: 'quant-ph/9605043',
    },
}

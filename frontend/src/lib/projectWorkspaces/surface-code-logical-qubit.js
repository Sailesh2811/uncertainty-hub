// Brief, guided code track and lab wiring for one project workspace.
// One module per project so /projects/:slug downloads only its own brief —
// see ../projectWorkspaces.js for the loader that maps slugs to these files.

export default {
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
}

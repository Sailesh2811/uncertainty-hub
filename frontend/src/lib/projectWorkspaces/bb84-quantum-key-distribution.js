// Brief, guided code track and lab wiring for one project workspace.
// One module per project so /projects/:slug downloads only its own brief —
// see ../projectWorkspaces.js for the loader that maps slugs to these files.

export default {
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
        validate: ({ stdout, stderr }) => {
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
# plt.bar(["No Eve", "With Eve"], [clean, spied], color=["#2dd4bf", "#EC4899"])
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

plt.bar(["No Eve", "With Eve"], [clean, spied], color=["#2dd4bf", "#EC4899"])
plt.axhline(11, ls="--", color="gray", label="abort threshold ~11%")
plt.ylabel("QBER (%)"); plt.legend(); plt.title("BB84 eavesdropper detection")
`,
        validate: ({ code, _stdout, stderr, imageCount }) => {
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
}

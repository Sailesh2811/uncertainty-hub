// Brief, guided code track and lab wiring for one project workspace.
// One module per project so /projects/:slug downloads only its own brief;
// see ../projectWorkspaces.js for the loader that maps slugs to these files.
//
// Convention shared with the Lab (components/projects/BB84Lab.jsx) and
// lib/quantum/bb84.js: basis "Z" is written +, basis "X" is written ×; a bit b
// is sent as X^b, then H if the basis is "X"; measuring in "X" is H then a
// standard measurement.

// The starter code carries each missing line as a comment, so the checks read
// only the lines that will run.
const live = (code) => code.split('\n').filter((line) => !line.trim().startsWith('#')).join('\n')

export default {
    slug: 'bb84-quantum-key-distribution',
    level: 'beginner',
    levelLabel: 'Beginner',
    tag: 'Cryptography',
    title: 'BB84 Quantum Key Distribution Simulation',
    estimate: '35 to 45 min',
    summary:
      'Build a shared secret key out of single qubits, and use the error rate to tell whether anyone was listening. In BB84, Alice sends each bit on a qubit in one of two bases, chosen at random. Bob measures each qubit in his own random basis. Afterwards they say in public which bases they used, never the bits, and keep only the positions where the bases matched. An eavesdropper cannot copy a qubit, so to learn a bit she has to measure it, and measuring in the wrong basis disturbs it. Alice and Bob compare a sample of their key, and too many errors tell them to throw it away. BB84 does not stop anyone listening. It tells Alice and Bob whether the key is safe to use.',
    concepts: ['No-cloning theorem', 'Conjugate bases', 'Basis sifting', 'Eavesdropper detection', 'Privacy amplification'],
    objectives: [
      'Send a bit in the + or × basis, and show that the matching basis reads it for sure while the other basis gives a coin toss.',
      'Run BB84 on a clean channel and sift a shared key with no errors.',
      'Explain why an eavesdropper who intercepts every qubit causes errors on \\tfrac{1}{4} of the sifted key.',
      'Estimate the error rate (QBER) from a sample of the key that is then thrown away.',
      'Decide to keep or abort with the 11% line, and explain where that number comes from.',
      'Explain why Alice and Bob must treat channel noise as if Eve caused it.',
    ],
    // `workbench` names the panel where the step is done, and the Guide shows a
    // button that opens it. Omit it for a step that is reading only.
    steps: [
      {
        title: 'What BB84 is for',
        body:
          'A one-time pad is unbreakable: add a random key to the message, bit by bit, and use each key bit once. The hard part is giving the other person the key without anyone else seeing it. BB84 builds such a key over an open channel. Alice and Bob need two channels: a quantum one that carries single qubits, and an ordinary public one for messages anyone can read. The public channel must be authenticated, meaning each side can check that the messages really come from the other. Without that, Eve could pretend to be Bob to Alice and Alice to Bob, and no physics would catch her. BB84 does not stop Eve listening. It tells Alice and Bob whether she did.',
      },
      {
        title: 'Two bases',
        workbench: 'code',
        body:
          'The + basis (the Z basis) uses the states |0\\rangle and |1\\rangle. The × basis (the X basis) uses |+\\rangle = (|0\\rangle + |1\\rangle)/\\sqrt{2} and |-\\rangle = (|0\\rangle - |1\\rangle)/\\sqrt{2}, which a Hadamard makes from |0\\rangle and |1\\rangle. To send bit 1 in ×, Alice applies X and then H, giving |-\\rangle. To measure in ×, Bob applies H and then reads 0 or 1. If Bob uses Alice\'s basis, he reads her bit for sure. If not, he gets each result with probability |\\langle 0|+\\rangle|^2 = \\tfrac{1}{2}, a coin toss. Code step 1 shows both.',
      },
      {
        title: 'Send, then sift',
        workbench: 'lab',
        body:
          'Alice picks a random bit and a random basis for each qubit. Bob picks a random basis for each and measures. Then they announce their bases in public and keep only the positions where the bases matched. This is called sifting. For example, with Alice\'s bits 1 0 1 1 0 0 1 0 sent in + × × + + × + ×, and Bob measuring in + + × × + × × ×, the bases match at positions 1, 3, 5, 6 and 8, so the sifted key is 1 1 0 0 0. On average half the positions survive. In the Lab, press Send one qubit a few times and watch which rows are kept, then send 1,024.',
      },
      {
        title: 'Eve intercepts',
        workbench: 'lab',
        body:
          'Eve cannot copy a qubit and measure the copy after the bases are announced: the no-cloning theorem says no device can copy an unknown quantum state. So she must measure now and guess the basis, then send Bob a new qubit matching what she read. Take a position that survives sifting. Half the time Eve guessed the same basis as Alice and Bob, and she leaves no trace. The other half she used the wrong basis, so the qubit Bob gets is in the wrong basis and he reads the wrong bit half the time. That makes an error on \\tfrac{1}{2} \\times \\tfrac{1}{2} = \\tfrac{1}{4} of the sifted key. In the Lab, open Eve and noise, set Eve to 100%, and send again.',
      },
      {
        title: 'Check a sample',
        workbench: 'lab',
        body:
          'Alice and Bob pick a random part of the sifted key, read those bits out in public, and count how many differ. The fraction that differ estimates the quantum bit error rate, or QBER. Every bit read out in public is thrown away, since Eve heard it too. For example, 1,024 qubits leave about 512 sifted bits. Checking 25% of them uses about 128 bits. With Eve on every qubit, about 32 of those 128 differ, a QBER near 25%. With too few checked bits the estimate is unreliable: with 10 checked bits one error moves it by 10%. In the Lab, open Check the key and move the sample slider.',
      },
      {
        title: 'The 11% line',
        workbench: 'lab',
        body:
          'Alice and Bob cannot tell errors caused by noise from errors caused by Eve, so they must assume Eve caused them all. Two steps then turn the kept bits into a secret key. Error correction fixes the wrong bits, and privacy amplification shortens the key until Eve\'s partial knowledge of it is gone. Each costs about h(Q) of every bit, where Q is the QBER and h(Q) = -Q\\log_2 Q - (1-Q)\\log_2(1-Q) is the binary entropy. What remains is 1 - 2h(Q) of the key. At Q = 5\\%, h = 0.286, so 43% of the key stays secret. At Q \\approx 11\\% nothing does, and Alice and Bob abort. An Eve who intercepts only 30% of qubits causes about 7.5% errors, below the line. Alice and Bob keep a key, and privacy amplification removes what Eve learned. In the Lab, try it with the coach.',
      },
      {
        title: 'Code the whole protocol',
        workbench: 'code',
        body:
          'Code steps 2 to 4 run the same protocol with Qiskit. Step 2 sends 200 qubits and sifts them with no Eve: the QBER is 0%. Step 3 adds an intercept-resend Eve and the QBER rises to about 25%. Step 4 runs both, prints keep or abort for each against the 11% line, and draws them as a bar chart.',
      },
    ],
    codeTrack: [
      {
        title: 'Encode and measure one bit',
        goal: 'Send a bit in a basis and measure it in a basis. With matching bases Bob reads the bit exactly. With different bases he gets a coin toss.',
        hint: 'Measuring in the X basis means applying H before the measurement: if bob_basis == "X": qc.h(0).',
        code: `# Step 1: prepare and measure a single qubit in a chosen basis
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

sim = AerSimulator()

def send_and_measure(bit, alice_basis, bob_basis):
    qc = QuantumCircuit(1, 1)
    if bit == 1:
        qc.x(0)
    if alice_basis == "X":      # the x basis: Hadamard after the bit
        qc.h(0)
    # TODO: Bob measures in his basis. If bob_basis == "X", apply H before measuring.
    # if bob_basis == "X":
    #     qc.h(0)
    qc.measure(0, 0)
    counts = sim.run(qc, shots=1).result().get_counts()
    return int(max(counts, key=counts.get))

# matching bases: Bob always reads the bit
print("match  (bit 1, X/X):", send_and_measure(1, "X", "X"))
print("match  (bit 0, Z/Z):", send_and_measure(0, "Z", "Z"))

# different bases: Bob's result is a coin toss
ones = sum(send_and_measure(0, "Z", "X") for _ in range(100))
print(f"mismatch (bit 0, Z/X): Bob read 1 in {ones}/100")
`,
        solution: `# Step 1: prepare and measure a single qubit in a chosen basis
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

sim = AerSimulator()

def send_and_measure(bit, alice_basis, bob_basis):
    qc = QuantumCircuit(1, 1)
    if bit == 1:
        qc.x(0)
    if alice_basis == "X":      # the x basis: Hadamard after the bit
        qc.h(0)
    if bob_basis == "X":        # measure in the x basis: Hadamard first
        qc.h(0)
    qc.measure(0, 0)
    counts = sim.run(qc, shots=1).result().get_counts()
    return int(max(counts, key=counts.get))

# matching bases: Bob always reads the bit
print("match  (bit 1, X/X):", send_and_measure(1, "X", "X"))
print("match  (bit 0, Z/Z):", send_and_measure(0, "Z", "Z"))

# different bases: Bob's result is a coin toss
ones = sum(send_and_measure(0, "Z", "X") for _ in range(100))
print(f"mismatch (bit 0, Z/X): Bob read 1 in {ones}/100")
`,
        validate: ({ code: source, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          const code = live(source)
          if (!/if\s+bob_basis\s*==\s*["']X["']/.test(code)) return { pass: false, message: 'Let Bob measure in his basis: apply H when bob_basis == "X".' }
          if (!/match\s+\(bit 1, X\/X\):\s*1/.test(stdout) || !/match\s+\(bit 0, Z\/Z\):\s*0/.test(stdout)) {
            return { pass: false, message: 'With matching bases Bob should read the exact bit (1 then 0).' }
          }
          const m = stdout.match(/Bob read 1 in (\d+)\/100/)
          if (!m || +m[1] < 25 || +m[1] > 75) return { pass: false, message: 'With different bases Bob should read 1 about half the time.' }
          return { pass: true, message: `Matching bases agree every time, and different bases gave 1 in ${m[1]} of 100. Now run the full protocol.` }
        },
      },
      {
        title: 'Run BB84 and sift the key',
        goal: 'Send 200 bits in random bases, keep only the positions where the bases matched, and check that the error rate is zero.',
        hint: 'Keep index i when a_bases[i] == b_bases[i], for both Alice\u2019s bits and Bob\u2019s results, then count the positions where the two kept lists differ.',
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

# TODO: sift (keep positions where the bases match), then count errors
# key_a = [a_bits[i]    for i in range(N) if a_bases[i] == b_bases[i]]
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
        validate: ({ code: source, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          const code = live(source)
          if (!/a_bases\s*\[\s*i\s*\]\s*==\s*b_bases\s*\[\s*i\s*\]/.test(code)) {
            return { pass: false, message: 'Sift by keeping only positions where the bases match.' }
          }
          const m = stdout.match(/QBER\s*=\s*([\d.]+)%/)
          if (!m) return { pass: false, message: 'Print the sifted key length and QBER.' }
          if (parseFloat(m[1]) > 2) return { pass: false, message: `QBER is ${m[1]}%, too high for a clean channel. Check the sifting.` }
          return { pass: true, message: `Clean channel: QBER ${m[1]}%. Now add an eavesdropper.` }
        },
      },
      {
        title: 'Add an eavesdropper',
        goal: 'Run the same protocol with Eve, who measures each qubit in a random basis and re-sends what she read. The QBER of the sifted key should rise to about 25%.',
        hint: 'The transmit function already contains Eve. Sift and count errors exactly as in step 2.',
        code: `# Step 3: BB84 with an intercept-resend eavesdropper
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
    return int(res[-1])             # Bob's bit is clbit 0, the last character

EVE = True
b_results = [transmit(a_bits[i], a_bases[i], b_bases[i], e_bases[i], EVE) for i in range(N)]

# TODO: sift and compute the QBER, same as before
# key_a = [a_bits[i]    for i in range(N) if a_bases[i] == b_bases[i]]
# key_b = [b_results[i] for i in range(N) if a_bases[i] == b_bases[i]]
# errors = sum(x != y for x, y in zip(key_a, key_b))
# print(f"sifted {len(key_a)} bits, QBER = {errors/len(key_a)*100:.1f}%")
`,
        solution: `# Step 3: BB84 with an intercept-resend eavesdropper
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
    return int(res[-1])             # Bob's bit is clbit 0, the last character

EVE = True
b_results = [transmit(a_bits[i], a_bases[i], b_bases[i], e_bases[i], EVE) for i in range(N)]

key_a = [a_bits[i]    for i in range(N) if a_bases[i] == b_bases[i]]
key_b = [b_results[i] for i in range(N) if a_bases[i] == b_bases[i]]
errors = sum(x != y for x, y in zip(key_a, key_b))
print(f"sifted {len(key_a)} bits, QBER = {errors/len(key_a)*100:.1f}%")
`,
        validate: ({ code: source, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          const code = live(source)
          if (!/EVE\s*=\s*True/.test(code)) return { pass: false, message: 'Keep EVE = True for this step.' }
          const m = stdout.match(/QBER\s*=\s*([\d.]+)%/)
          if (!m) return { pass: false, message: 'Print the QBER after sifting.' }
          if (parseFloat(m[1]) < 12) return { pass: false, message: `QBER is only ${m[1]}%. With Eve on every qubit it should be near 25%. Check that Eve re-sends in her basis.` }
          return { pass: true, message: `QBER rose to ${m[1]}%: Eve's wrong-basis guesses disturbed the qubits. One step left.` }
        },
      },
      {
        title: 'Decide, and chart it',
        goal: 'Run BB84 with and without Eve, print keep or abort for each against the 11% line, and draw the two error rates as a bar chart.',
        hint: 'plt.bar(["No Eve", "With Eve"], [clean, spied]) draws the bars, and plt.axhline(11, ls="--") draws the abort line.',
        code: `# Step 4: compare a clean channel with an eavesdropped one, and decide
import numpy as np
import matplotlib.pyplot as plt
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

sim = AerSimulator()
bases = ["Z", "X"]
ABORT = 11.0   # percent: above this, no secret key can be distilled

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
for name, q in [("No Eve", clean), ("With Eve", spied)]:
    print(f"{name}: {'abort' if q > ABORT else 'keep'}")

# TODO: bar-chart the two QBERs and draw the 11% abort line
# plt.bar(["No Eve", "With Eve"], [clean, spied], color=["#9CB57F", "#CE8C79"])
# plt.axhline(ABORT, ls="--", color="gray", label="abort line, 11%")
# plt.ylabel("QBER (%)"); plt.legend(); plt.title("BB84 eavesdropper detection")
`,
        solution: `# Step 4: compare a clean channel with an eavesdropped one, and decide
import numpy as np
import matplotlib.pyplot as plt
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

sim = AerSimulator()
bases = ["Z", "X"]
ABORT = 11.0   # percent: above this, no secret key can be distilled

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
for name, q in [("No Eve", clean), ("With Eve", spied)]:
    print(f"{name}: {'abort' if q > ABORT else 'keep'}")

plt.bar(["No Eve", "With Eve"], [clean, spied], color=["#9CB57F", "#CE8C79"])
plt.axhline(ABORT, ls="--", color="gray", label="abort line, 11%")
plt.ylabel("QBER (%)"); plt.legend(); plt.title("BB84 eavesdropper detection")
`,
        validate: ({ code: source, stdout, stderr, imageCount }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          const code = live(source)
          if (!/plt\.bar\s*\(/.test(code)) return { pass: false, message: 'Bar-chart the two QBER values with plt.bar(...).' }
          if (!/plt\.axhline\s*\(/.test(code)) return { pass: false, message: 'Draw the 11% abort line with plt.axhline(...).' }
          if (!imageCount) return { pass: false, message: 'No chart was made. Make sure the plot runs.' }
          if (!/No Eve: keep/.test(stdout) || !/With Eve: abort/.test(stdout)) return { pass: false, message: 'The clean run should say keep and the eavesdropped run abort. Check the two runs.' }
          return { pass: true, message: 'Project done. The clean channel gives a key, and Eve is caught by the errors she leaves.' }
        },
      },
    ],
    challenges: [
      'Give Eve a fraction f of the qubits to intercept, from 0 to 1, and plot the QBER against f. It should follow f/4. At what f does it cross the 11% line? (About 0.44.)',
      'Add channel noise: flip Bob\'s result with probability p before sifting, with Eve off. The QBER is then about p. At what p does a channel nobody is listening on have to be abandoned?',
      'Before deciding, check only a random 25% of the sifted key and throw those bits away. Repeat with 10 checked bits and watch the estimate jump around: its typical error is \\sqrt{Q(1-Q)/m} for m checked bits.',
      'For each run that says keep, work out how many bits stay secret: the kept length times 1 - 2h(Q), with h the binary entropy.',
    ],
    expectedOutput:
      'Code step 1 prints 1 and 0 for the two matching cases, then a count near 50 out of 100 for the mismatched case. Step 2 prints sifted 109 bits, QBER = 0.0%. Step 3 prints sifted 148 bits and a QBER near 25%. Step 4 prints a QBER of 0.0% without Eve and near 25% with her, then No Eve: keep and With Eve: abort, and draws the bar chart with the 11% line. In the Lab, a clean channel shows 0.0% and keeps a key, and Eve on every qubit pushes the error rate to about 25%, well past the abort line.',
    paper: {
      cite: 'Quantum cryptography: Public key distribution and coin tossing by Bennett and Brassard (1984)',
      arxiv: '2003.06557',
    },
}

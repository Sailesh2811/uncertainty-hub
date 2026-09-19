// Brief, guided code track and lab wiring for one project workspace.
// One module per project so /projects/:slug downloads only its own brief;
// see ../projectWorkspaces.js for the loader that maps slugs to these files.
//
// Convention shared with the Lab (components/projects/TeleportLab.jsx) and
// lib/quantum/teleportation.js: the state is RY(θ) then RZ(φ) on q0, Alice's
// bits are m0 (from q0) and m1 (from q1), and Bob applies X if m1 = 1, then Z
// if m0 = 1.

// The starter code carries each missing line as a comment, so the checks read
// only the lines that will run.
const live = (code) => code.split('\n').filter((line) => !line.trim().startsWith('#')).join('\n')

export default {
    slug: 'quantum-teleportation-protocol',
    level: 'beginner',
    levelLabel: 'Beginner',
    tag: 'Teleportation',
    title: 'Quantum Teleportation Protocol',
    estimate: '30 to 40 min',
    summary:
      'Move an unknown qubit state from Alice to Bob without sending the qubit. Alice and Bob share an entangled pair of qubits in advance. Alice makes a joint measurement on the unknown qubit and her half of the pair, which gives her two ordinary bits. She sends those bits to Bob, and he uses them to choose one of four corrections. His qubit then holds the exact state Alice started with, and hers holds only the two bits. Teleportation moves a state, not matter, and it cannot beat light: Bob has nothing useful until the bits arrive. Quantum networks plan to use it to move qubits between distant machines.',
    concepts: ['Entanglement as a resource', 'Bell measurement', 'Classical communication', 'No-cloning theorem'],
    objectives: [
      'Explain why Alice cannot simply measure her qubit, or copy it, and send the result.',
      'Build a Bell pair and give one half to Bob.',
      'Carry out Alice\'s Bell measurement, and explain why each of her four results has probability \\tfrac{1}{4} for every state.',
      'Choose Bob\'s correction from Alice\'s two bits and apply it.',
      'Check that Bob\'s qubit holds the original state by undoing the preparation, and explain why comparing probabilities is not enough.',
      'Show that before the bits arrive, Bob\'s qubit is a fair coin, so no message travels faster than light.',
    ],
    // `workbench` names the panel where the step is done, and the Guide shows a
    // button that opens it. Omit it for a step that is reading only.
    steps: [
      {
        title: 'The problem',
        body:
          'Alice holds a qubit in a state |\\psi\\rangle = \\alpha|0\\rangle + \\beta|1\\rangle. She does not know \\alpha and \\beta, and she wants Bob to end up with a qubit in the same state. She cannot measure it and send the numbers: one measurement gives one bit, 0 or 1, and destroys the rest. She cannot make copies to measure either. The no-cloning theorem says no device can copy an unknown quantum state. What she can use is an entangled pair shared with Bob in advance, plus an ordinary channel for bits, such as a phone line.',
      },
      {
        title: 'Prepare the state to send',
        workbench: 'lab',
        body:
          'In this project the state on q0 is made by two rotations: RY(\\theta) and then RZ(\\phi). That gives |\\psi\\rangle = \\cos(\\theta/2)|0\\rangle + e^{i\\phi}\\sin(\\theta/2)|1\\rangle, and these two angles reach every single-qubit state. The code uses \\theta = 1.0 and \\phi = 0, so |\\psi\\rangle = 0.878|0\\rangle + 0.479|1\\rangle. The angle \\phi is a phase: it changes no probability, so measuring 0 or 1 cannot see it. The Lab shows each state as three Bloch coordinates x, y and z. Each is the average result, +1 or -1, of measuring along one axis, and \\phi shows up in x and y. In the Lab, open Pick the state and try the presets.',
      },
      {
        title: 'Share the Bell pair',
        workbench: 'code',
        body:
          'A Hadamard on q1 and then a CNOT from q1 to q2 make the Bell state \\Phi^{+} = (|00\\rangle + |11\\rangle)/\\sqrt{2} on those two qubits. q1 stays with Alice and q2 goes to Bob, and this can happen long before |\\psi\\rangle exists. On its own, Bob\'s q2 now reads 0 or 1 with probability \\tfrac{1}{2} each. Code step 1 builds the pair and prints that.',
      },
      {
        title: 'Alice\'s Bell measurement',
        workbench: 'code',
        body:
          'The four Bell states are \\Phi^{\\pm} = (|00\\rangle \\pm |11\\rangle)/\\sqrt{2} and \\Psi^{\\pm} = (|01\\rangle \\pm |10\\rangle)/\\sqrt{2}. A Bell measurement asks which of the four a pair of qubits is in. A CNOT from q0 to q1 and then a Hadamard on q0 turn the four Bell states into 00, 01, 10 and 11, so measuring q0 and q1 after those gates is a Bell measurement. Call the results m0 (from q0) and m1 (from q1). Just before Alice measures, the three qubits are in \\tfrac{1}{2}\\sum_{m_0, m_1} |m_0 m_1\\rangle \\otimes X^{m_1} Z^{m_0} |\\psi\\rangle. So each of the four results has probability \\tfrac{1}{4} whatever |\\psi\\rangle is, and the bits say nothing about the state. Code step 2 adds these gates and the two measurements.',
      },
      {
        title: 'Bob\'s correction',
        workbench: 'lab',
        body:
          'After Alice measures, Bob\'s qubit is |\\psi\\rangle with an X flip if m1 = 1 and a Z flip if m0 = 1. With the code\'s state, the four cases are: 00 gives 0.878|0\\rangle + 0.479|1\\rangle, already right. 01 gives 0.479|0\\rangle + 0.878|1\\rangle, fixed by X. 10 gives 0.878|0\\rangle - 0.479|1\\rangle, fixed by Z. 11 gives -0.479|0\\rangle + 0.878|1\\rangle, fixed by X then Z. So Bob applies X if m1 = 1, then Z if m0 = 1. X and Z each undo themselves, which is why the same gates that did the damage repair it. In the Lab, open Teleport and press Teleport once: the card shows Bob\'s qubit before and after his correction next to Alice\'s original.',
      },
      {
        title: 'No signal, no copy',
        workbench: 'lab',
        body:
          'Before the bits arrive, Bob does not know which of the four flips his qubit carries. Averaged over the four equally likely cases, the flips cancel, and his qubit reads 0 or 1 at random along every axis whatever |\\psi\\rangle is. He learns nothing until the bits come, and bits travel no faster than light. Meanwhile Alice\'s q0 and q1 are left in the plain states |m_0\\rangle and |m_1\\rangle. The state exists only on Bob\'s side, so there was never a copy and the no-cloning theorem holds. No matter moved either: q2 was with Bob all along. In the Lab, run many teleports and read the box that says what Bob would have seen without the bits.',
      },
      {
        title: 'Check that it arrived',
        workbench: 'code',
        body:
          'Comparing probabilities is not enough: 0.878|0\\rangle - 0.479|1\\rangle has the same probabilities as |\\psi\\rangle, so a missing Z would go unnoticed. Instead, undo the preparation on q2 (RZ(-\\phi), then RY(-\\theta)) and measure. If q2 holds exactly |\\psi\\rangle, this returns it to |0\\rangle and it reads 0 every time. In general it reads 0 with probability |\\langle\\psi|\\psi_{Bob}\\rangle|^2, called the fidelity, which is 1 for identical states. Code step 4 does this check. In the Lab, switch off the Z correction and teleport many times: the runs where m0 = 1 now pass only \\cos^2(1.0) \\approx 29% of the time, so the pass rate drops to about 65%.',
      },
    ],
    codeTrack: [
      {
        title: 'Prepare the state and the Bell pair',
        goal: 'Put the state to send on q0, then build the Bell pair on q1 and q2 with a Hadamard and a CNOT. Bob\'s q2 should read 0 and 1 half the time each.',
        hint: 'Bell pair: qc.h(1) then qc.cx(1, 2).',
        code: `# Step 1: the state to send and the shared Bell pair
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

THETA = 1.0   # the state to send is RY(THETA)|0>

qc = QuantumCircuit(3, 3)
qc.ry(THETA, 0)        # Alice's state lives on q0

# TODO: make a Bell pair on q1 and q2 (Hadamard on q1, then CNOT q1->q2)
# qc.h(1)
# qc.cx(1, 2)

probs = Statevector(qc).probabilities([2])
print(f"q2 before teleport: P(0)={probs[0]:.3f}, P(1)={probs[1]:.3f}")
print("(q2 is half of a Bell pair, not Alice's state yet)")
`,
        solution: `# Step 1: the state to send and the shared Bell pair
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

THETA = 1.0   # the state to send is RY(THETA)|0>

qc = QuantumCircuit(3, 3)
qc.ry(THETA, 0)        # Alice's state lives on q0

qc.h(1)                # Bell pair: superpose q1...
qc.cx(1, 2)            # ...and entangle it with q2

probs = Statevector(qc).probabilities([2])
print(f"q2 before teleport: P(0)={probs[0]:.3f}, P(1)={probs[1]:.3f}")
print("(q2 is half of a Bell pair, not Alice's state yet)")
`,
        validate: ({ code: source, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          const code = live(source)
          if (!/\.h\s*\(\s*1/.test(code) || !/\.cx\s*\(\s*1\s*,\s*2/.test(code)) {
            return { pass: false, message: 'Build the Bell pair: qc.h(1) then qc.cx(1, 2).' }
          }
          if (!/P\(0\)=0\.500/.test(stdout)) return { pass: false, message: 'q2 should read 0 half the time once it is half of a Bell pair. Check the two gates.' }
          return { pass: true, message: 'The Bell pair is shared: q2 alone is a fair coin. Next, Alice measures.' }
        },
      },
      {
        title: "Alice's Bell measurement",
        goal: 'Do the Bell measurement on q0 and q1: a CNOT from q0 to q1, a Hadamard on q0, then measure both into two classical bits.',
        hint: 'qc.cx(0, 1), qc.h(0), then qc.measure(0, 0) and qc.measure(1, 1).',
        code: `# Step 2: Alice's Bell measurement
from qiskit import QuantumCircuit

THETA = 1.0

qc = QuantumCircuit(3, 3)
qc.ry(THETA, 0)
qc.h(1)
qc.cx(1, 2)

# TODO: turn the Bell basis into 00/01/10/11, then measure q0 and q1
# qc.cx(0, 1)
# qc.h(0)
# qc.measure(0, 0)
# qc.measure(1, 1)

sent = sum(1 for instr in qc.data if instr.operation.name == "measure")
print("Classical bits Alice will send to Bob:", sent)
print("Gates:", [instr.operation.name for instr in qc.data])
`,
        solution: `# Step 2: Alice's Bell measurement
from qiskit import QuantumCircuit

THETA = 1.0

qc = QuantumCircuit(3, 3)
qc.ry(THETA, 0)
qc.h(1)
qc.cx(1, 2)

qc.cx(0, 1)            # these two gates turn the four Bell states
qc.h(0)                # into 00, 01, 10 and 11
qc.measure(0, 0)       # m0
qc.measure(1, 1)       # m1

sent = sum(1 for instr in qc.data if instr.operation.name == "measure")
print("Classical bits Alice will send to Bob:", sent)
print("Gates:", [instr.operation.name for instr in qc.data])
`,
        validate: ({ code: source, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          const code = live(source)
          if (!/\.cx\s*\(\s*0\s*,\s*1/.test(code) || !/\.h\s*\(\s*0/.test(code)) {
            return { pass: false, message: 'Rotate into the Bell basis: qc.cx(0, 1) then qc.h(0).' }
          }
          if (!/bits Alice will send to Bob:\s*2/.test(stdout)) return { pass: false, message: 'Measure q0 into bit 0 and q1 into bit 1: two classical bits.' }
          return { pass: true, message: 'Alice has her two bits, m0 and m1. Next, Bob uses them.' }
        },
      },
      {
        title: "Bob's correction",
        goal: 'Apply Bob\'s corrections on q2: an X when classical bit 1 (m1) is 1, then a Z when classical bit 0 (m0) is 1.',
        hint: 'Use a condition on a classical bit: with qc.if_test((1, 1)): qc.x(2), then with qc.if_test((0, 1)): qc.z(2). The X comes first.',
        code: `# Step 3: Bob's correction, chosen by Alice's two bits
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

# TODO: Bob fixes q2 using the two bits
# with qc.if_test((1, 1)):   # m1 = 1 -> apply X
#     qc.x(2)
# with qc.if_test((0, 1)):   # m0 = 1 -> apply Z
#     qc.z(2)

print("Has conditional ops:", any(instr.operation.name == "if_else" for instr in qc.data))
print("Gates:", [instr.operation.name for instr in qc.data])
`,
        solution: `# Step 3: Bob's correction, chosen by Alice's two bits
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

with qc.if_test((1, 1)):   # m1 = 1 -> apply X
    qc.x(2)
with qc.if_test((0, 1)):   # m0 = 1 -> apply Z
    qc.z(2)

print("Has conditional ops:", any(instr.operation.name == "if_else" for instr in qc.data))
print("Gates:", [instr.operation.name for instr in qc.data])
`,
        validate: ({ code: source, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          const code = live(source)
          if (!/if_test/.test(code)) return { pass: false, message: 'Add the conditional corrections with qc.if_test(...).' }
          if (!/\.x\s*\(\s*2/.test(code) || !/\.z\s*\(\s*2/.test(code)) {
            return { pass: false, message: 'Bob needs both an X and a Z correction on q2.' }
          }
          if (!/Has conditional ops:\s*True/.test(stdout)) return { pass: false, message: 'The corrections are not conditioned on the bits yet.' }
          return { pass: true, message: 'Bob\'s corrections are in. One step left: check that the state arrived.' }
        },
      },
      {
        title: 'Check that it arrived',
        goal: 'Undo the preparation on q2 with RY(-THETA) and measure it into bit 2. If Bob holds the exact state, q2 reads 0 every time.',
        hint: 'Add qc.ry(-THETA, 2) then qc.measure(2, 2). The leftmost character of each result string is bit 2.',
        code: `# Step 4: check that q2 holds the state Alice started with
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

# TODO: undo the preparation on q2 and measure it; a perfect teleport gives 0
# qc.ry(-THETA, 2)
# qc.measure(2, 2)

q2_measured = any(
    instr.operation.name == "measure" and qc.find_bit(instr.qubits[0]).index == 2
    for instr in qc.data
)
if not q2_measured:
    print("q2 is not measured yet, so there is nothing to check.")
else:
    counts = AerSimulator().run(qc, shots=2048).result().get_counts()
    # each result string is c2 c1 c0; c2 (leftmost) is Bob's qubit
    q2_zero = sum(n for s, n in counts.items() if s[0] == "0")
    print(f"q2 reads 0 in {q2_zero}/2048 shots ({q2_zero/2048*100:.1f}%)")
`,
        solution: `# Step 4: check that q2 holds the state Alice started with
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

qc.ry(-THETA, 2)       # undo the preparation on Bob's qubit
qc.measure(2, 2)

q2_measured = any(
    instr.operation.name == "measure" and qc.find_bit(instr.qubits[0]).index == 2
    for instr in qc.data
)
if not q2_measured:
    print("q2 is not measured yet, so there is nothing to check.")
else:
    counts = AerSimulator().run(qc, shots=2048).result().get_counts()
    # each result string is c2 c1 c0; c2 (leftmost) is Bob's qubit
    q2_zero = sum(n for s, n in counts.items() if s[0] == "0")
    print(f"q2 reads 0 in {q2_zero}/2048 shots ({q2_zero/2048*100:.1f}%)")
`,
        validate: ({ code: source, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          const code = live(source)
          if (!/ry\s*\(\s*-\s*THETA\s*,\s*2/.test(code)) return { pass: false, message: 'Undo the preparation on q2 with qc.ry(-THETA, 2) before measuring it.' }
          const m = stdout.match(/\(([\d.]+)%\)/)
          if (!m) return { pass: false, message: 'Measure q2 into bit 2 with qc.measure(2, 2).' }
          if (parseFloat(m[1]) < 99) return { pass: false, message: 'q2 should read 0 in every shot. Check the corrections: X for bit 1, then Z for bit 0.' }
          return { pass: true, message: 'Project done. q2 reads 0 every time, so Bob holds the exact state, and Alice is left with only two bits.' }
        },
      },
    ],
    challenges: [
      'Change THETA in code step 4 to a few values and confirm q2 still reads 0 every time. Then try 0 and \\pi. Why do those two test nothing that one ordinary bit could not?',
      'Add a phase: after qc.ry(THETA, 0) add qc.rz(PHI, 0). To check, undo in reverse order: qc.rz(-PHI, 2) and then qc.ry(-THETA, 2). With \\theta = 1.0 and \\phi = \\pi/2, compare with the Lab at \\theta = 57^\\circ and \\phi = 90^\\circ.',
      'Delete the Z correction and predict the pass rate before you run it: the runs with m0 = 1 pass with probability \\cos^2\\theta, so for \\theta = 1.0 expect about 65%. Then put Z back and delete only X. With \\phi = 0 the runs with m1 = 1 pass with probability \\sin^2\\theta, so expect about 85%.',
      'Count Alice\'s two bits over many shots for several values of THETA. Each of the four pairs should take about 25% every time. That is why someone who intercepts the bits learns nothing about the state.',
    ],
    expectedOutput:
      'Code step 1 prints P(0)=0.500 and P(1)=0.500 for q2. Step 2 prints that Alice will send 2 classical bits, and the gate list ry, h, cx, cx, h, measure, measure. Step 3 prints Has conditional ops: True. Step 4 prints q2 reads 0 in 2048/2048 shots (100.0%). In the Lab, Bob passes the check in 100% of runs with both corrections on, each of Alice\'s four results takes about a quarter of the runs, and switching off Z drops the pass rate to about 65% for the starting state.',
    paper: {
      cite: 'Advances in Quantum Teleportation by Pirandola, Eisert, Weedbrook, Furusawa and Braunstein (2015)',
      arxiv: '1505.07831',
    },
}

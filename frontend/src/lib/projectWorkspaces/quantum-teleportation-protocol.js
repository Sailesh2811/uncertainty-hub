// Brief, guided code track and lab wiring for one project workspace.
// One module per project so /projects/:slug downloads only its own brief —
// see ../projectWorkspaces.js for the loader that maps slugs to these files.

export default {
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
        validate: ({ code, _stdout, stderr }) => {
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
}

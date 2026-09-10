// Brief, guided code track and lab wiring for one project workspace.
// One module per project so /projects/:slug downloads only its own brief —
// see ../projectWorkspaces.js for the loader that maps slugs to these files.

export default {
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
}

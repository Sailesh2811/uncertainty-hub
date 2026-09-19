// Brief, guided code track and lab wiring for one project workspace.
// One module per project so /projects/:slug downloads only its own brief;
// see ../projectWorkspaces.js for the loader that maps slugs to these files.

export default {
    slug: 'bell-state-entanglement-chsh',
    level: 'beginner',
    levelLabel: 'Beginner',
    tag: 'Entanglement',
    title: 'Bell State, Entanglement and the CHSH Game',
    estimate: '25 to 35 min',
    summary:
      'Entangle two qubits, then test whether their link could have been planned in advance. A Hadamard followed by a CNOT turns |00\\rangle into the Bell state (|00\\rangle + |11\\rangle)/\\sqrt{2}. When you measure it, each qubit gives 0 or 1 at random, yet the two results always agree. Could the qubits simply have carried matching answers from the start? The CHSH game answers that question. Any plan agreed in advance scores at most S = 2. Entangled qubits reach about 2.83.',
    concepts: ['Entanglement', 'Bell states', 'Correlation', 'CHSH inequality', 'Local hidden variables'],
    objectives: [
      'Make the Bell state (|00\\rangle + |11\\rangle)/\\sqrt{2} with a Hadamard and a CNOT.',
      'Measure it many times and see only 00 and 11: results that are random but always agree.',
      'Make the other three Bell states and tell correlated from anti-correlated ones.',
      'Explain the CHSH game and why a plan agreed in advance scores at most S = 2.',
      'Choose measurement angles that reach S \\approx 2.83 and win about 85% of rounds.',
      'Explain why entanglement still cannot be used to send a message.',
    ],
    // `workbench` names the panel where the step is done, and the Guide shows a
    // button that opens it. Omit it for a step that is reading only.
    steps: [
      {
        title: 'Make the Bell pair',
        workbench: 'lab',
        body:
          'Start with both qubits in |0\\rangle. A Hadamard on q0 puts that qubit in (|0\\rangle + |1\\rangle)/\\sqrt{2}. A CNOT then flips q1 only when q0 is 1. The result is (|00\\rangle + |11\\rangle)/\\sqrt{2}, called \\Phi^{+}. This state is entangled. That means it cannot be written as a state of q0 alone times a state of q1 alone: only the pair has a state. In the Lab, switch the CNOT off and on and watch the label change between Separable and \\Phi^{+}.',
      },
      {
        title: 'See the correlation',
        workbench: 'lab',
        body:
          'Measure both qubits many times. Each qubit on its own gives 0 or 1 with probability \\tfrac{1}{2}. Together, only 00 and 11 appear, each about half the time. The results are random, but they always agree, so Alice\'s result tells you Bob\'s. This cannot be used to send a message. Bob\'s results on their own are a fair coin whatever Alice does. The link only shows up when the two lists of results are compared.',
      },
      {
        title: 'The four Bell states',
        workbench: 'code',
        body:
          'Two more gates reach the other three Bell states. A Z on q0 before the CNOT gives \\Phi^{-} = (|00\\rangle - |11\\rangle)/\\sqrt{2}. It still gives only 00 and 11: the minus sign is a phase, and a standard measurement cannot see a phase. An X on q1 after the CNOT gives \\Psi^{+} = (|01\\rangle + |10\\rangle)/\\sqrt{2}. It gives only 01 and 10, so the two results always disagree. Both gates together give \\Psi^{-} = (|01\\rangle - |10\\rangle)/\\sqrt{2}. Code steps 1 and 2 build \\Phi^{+} and \\Psi^{+}.',
      },
      {
        title: 'Could it be planned in advance?',
        body:
          'Agreement alone proves nothing. Two coins made to always land the same way also always agree. A local hidden variable model says exactly this about the qubits: each one carries a fixed answer from the start, and measuring one has no effect on the other. To test that idea, Alice and Bob must sometimes measure in different ways. The CHSH game is built to do this.',
      },
      {
        title: 'The CHSH game',
        workbench: 'lab',
        body:
          'A referee sends Alice a random bit x and Bob a random bit y. They cannot talk. Alice answers a bit A and Bob answers a bit B. They win when A \\oplus B = x \\wedge y, which means their answers differ only when x = y = 1. Alice measures with setting a when x = 0 and setting a\' when x = 1. Bob uses b or b\' in the same way. For each pair of settings, the correlation E = P(\\text{same}) - P(\\text{different}) runs from -1 to +1. The four correlations combine into one score, S = E(a, b) + E(a, b\') + E(a\', b) - E(a\', b\'). A plan agreed in advance fixes all four answers, and no fixed answers can meet all four win conditions at once. At most three can be met, so a plan wins at most 75% of rounds, which is the same as S \\le 2. In the Lab, open CHSH game, choose Pre-agreed answers and press Play.',
      },
      {
        title: 'Beat the classical limit',
        workbench: 'code',
        body:
          'With the entangled pair, each player rotates their qubit by an angle that depends on the question, then measures. For \\Phi^{+} in this project\'s convention, E = \\cos 2(\\theta_A - \\theta_B), where \\theta_A and \\theta_B are the two players\' angles. The angles a = 0^\\circ, a\' = 45^\\circ, b = 22.5^\\circ and b\' = -22.5^\\circ give three correlations of +0.707 and one of -0.707. That makes S = 4 \\times 0.707 = 2\\sqrt{2} \\approx 2.83, which wins \\cos^{2}(22.5^\\circ) \\approx 85% of rounds. 2\\sqrt{2} is Tsirelson\'s bound: no quantum strategy can score higher. Code step 3 asks for these angles in radians: 0, \\pi/4, \\pi/8 and -\\pi/8.',
      },
      {
        title: 'What a score above 2 means',
        workbench: 'lab',
        body:
          'A score clearly above 2, by more than its sampling error, rules out every local hidden variable model. It does not mean a signal travelled between the qubits. Bob\'s own results stay 50/50 whatever angle Alice uses, and the Lab shows this after each game. The same test makes device-independent randomness possible: if S > 2, the outputs cannot have been written down in advance. That is the gap the Quantum Random Number Generator project left open.',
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
        goal: 'Choose four measurement angles, in radians, that push the CHSH score S above 2. No plan agreed in advance can score above 2.',
        hint: 'Alice uses a = 0 and ap = np.pi / 4. Bob uses b = np.pi / 8 and bp = -np.pi / 8. These reach the quantum maximum.',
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
          if (s <= 2.1) return { pass: false, message: `Score is ${m[1]}, not clearly above 2. Change the angles to beat the classical limit.` }
          return { pass: true, message: `Score ${m[1]}. No plan agreed in advance can score above 2, so these correlations need entanglement.` }
        },
      },
    ],
    challenges: [
      'Make all four Bell states and print the outcomes each one gives. Which pairs of Bell states can a standard measurement not tell apart?',
      'Sweep Bob\'s angle b from -90° to 90° with the other angles fixed, and plot S. Find where it peaks.',
      'Add depolarizing noise to the circuit and find the noise level at which S falls to 2.',
      'Run the CHSH circuit on \\Phi^{-} with the standard angles and explain why S is near 0. Then change Bob\'s angles to fix it.',
    ],
    expectedOutput:
      'Code step 1 gives only 00 and 11. Code step 2 gives only 01 and 10. Code step 3 gives S close to 2.83, with small differences from sampling. The check passes any score above 2.1.',
    paper: {
      cite: 'Bell nonlocality by Brunner, Cavalcanti, Pironio, Scarani and Wehner (2014)',
      arxiv: '1303.2849',
    },
}

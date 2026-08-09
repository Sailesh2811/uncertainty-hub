// Brief, guided code track and lab wiring for one project workspace.
// One module per project so /projects/:slug downloads only its own brief —
// see ../projectWorkspaces.js for the loader that maps slugs to these files.

export default {
    slug: 'quantum-phase-estimation-chemistry',
    level: 'intermediate',
    levelLabel: 'Intermediate',
    tag: 'Phase Estimation',
    title: 'Quantum Phase Estimation as a Building Block for Chemistry Energies',
    summary:
      'Read a number hidden inside a quantum rotation. Every unitary U has eigenvalues of the form e^{2\\pi i\\varphi}, and Quantum Phase Estimation (QPE) writes that phase \\varphi into a register of counting qubits you can simply measure. You put t counting qubits in superposition, let controlled powers of U kick the phase back onto them, run an inverse QFT to turn that phase into a binary number, and measure. With t counting qubits you read \\varphi to t bits of precision. The punchline for chemistry: if U = e^{-iHt_0} then its eigenphase IS the energy, so QPE is the high-accuracy, fault-tolerant way to compute a molecule’s ground-state energy — the engine inside HHL and quantum-chemistry pipelines.',
    estimate: '40 to 55 min',
    concepts: ['Eigenphase', 'Phase kickback', 'Controlled-U powers', 'Inverse QFT', 'Precision vs ancillas'],
    objectives: [
      'Set up t counting qubits in superposition and a target qubit holding an eigenstate of U.',
      'Apply controlled-U^{2^{j}} so the eigenphase \\varphi is kicked back onto the counting register.',
      'Run the inverse QFT and measure to read \\varphi as a t-bit binary fraction y/2^{t}.',
      'Trade counting qubits for precision, then map the measured phase to a molecular energy E = -2\\pi\\varphi/t_0.',
    ],
    steps: [
      {
        title: 'Phases hide in eigenvalues',
        body:
          'A unitary U acting on its eigenstate |u\\rangle gives U|u\\rangle = e^{2\\pi i\\varphi}|u\\rangle. The phase \\varphi \\in [0,1) carries the information we want, but a global phase is invisible to a direct measurement. QPE’s whole job is to move that hidden phase into a register you CAN measure.',
      },
      {
        title: 'Kick the phase back',
        body:
          'Put t counting qubits into superposition with Hadamards and prepare the target in |u\\rangle. A controlled-U applied with counting qubit j as control multiplies that branch by e^{2\\pi i\\varphi}. Using controlled-U^{2^{j}} on qubit j writes the phase 2^{j}\\varphi onto qubit j — exactly the binary weights of \\varphi. This is phase kickback doing the heavy lifting.',
      },
      {
        title: 'Inverse QFT decodes it',
        body:
          'After kickback the counting register holds \\varphi encoded in the relative phases of a Fourier state. The inverse Quantum Fourier Transform turns those phases into an ordinary binary number. Measure the t qubits and you read an integer y, with \\varphi \\approx y/2^{t}. If \\varphi is exactly a t-bit fraction, one outcome appears with certainty.',
      },
      {
        title: 'Precision, ancillas and energies',
        body:
          'Each extra counting qubit halves the resolution 1/2^{t} and sharpens the peak. To get \\varphi to n bits with success probability 1-\\epsilon you need t = n + \\lceil\\log_2(2 + 1/2\\epsilon)\\rceil qubits. In chemistry we pick U = e^{-iHt_0}, so the eigenphase becomes the energy: E = -2\\pi\\varphi/t_0. More counting qubits means more digits of the molecular energy — the fault-tolerant alternative to VQE.',
      },
    ],
    codeTrack: [
      {
        title: 'Set up the registers',
        goal: 'Put the counting register in superposition and prepare the target in the eigenstate |1\\rangle of the phase gate P(2\\pi\\varphi). The eigenphase we will estimate is \\varphi = 1/8.',
        hint: 'qc.h(range(T)) on the counting qubits, and qc.x(T) prepares |1> on the target (the last qubit).',
        code: `# Step 1: registers for QPE
# We estimate the phase of U = P(theta), the single-qubit phase gate. Its
# eigenstate is |1> with eigenvalue e^{i*theta} = e^{2*pi*i*phi}, so phi = theta/2pi.
import numpy as np
from qiskit import QuantumCircuit

T = 4                 # counting qubits -> phi to T bits of precision
phi = 1/8             # the true phase we are trying to read out
theta = 2 * np.pi * phi

qc = QuantumCircuit(T + 1, T)   # T counting qubits + 1 target

# TODO: put the counting register in superposition and prepare the eigenstate |1>
# qc.h(range(T))
# qc.x(T)

print(qc.draw())
print("Counting qubits:", T, " target eigenstate: |1>")
`,
        solution: `# Step 1: registers for QPE
import numpy as np
from qiskit import QuantumCircuit

T = 4
phi = 1/8
theta = 2 * np.pi * phi

qc = QuantumCircuit(T + 1, T)

qc.h(range(T))   # counting register into uniform superposition
qc.x(T)          # target into |1>, the eigenstate of P(theta)

print(qc.draw())
print("Counting qubits:", T, " target eigenstate: |1>")
`,
        validate: ({ code, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/\.h\s*\(\s*range\s*\(\s*T\s*\)/.test(code)) return { pass: false, message: 'Put the counting register in superposition: qc.h(range(T)).' }
          if (!/\.x\s*\(\s*T\s*\)/.test(code)) return { pass: false, message: 'Prepare the eigenstate: qc.x(T).' }
          return { pass: true, message: 'Registers ready. Now kick the phase onto the counting qubits.' }
        },
      },
      {
        title: 'Kick the phase back with controlled-U powers',
        goal: 'Apply controlled-U^{2^{j}} from each counting qubit j onto the target. For P(theta) that is a controlled-phase repeated 2^{j} times.',
        hint: 'Loop j in range(T); apply qc.cp(theta, j, T) a total of 2**j times (or qc.cp(theta * 2**j, j, T)).',
        code: `# Step 2: controlled-U^(2^j) phase kickback
import numpy as np
from qiskit import QuantumCircuit

T = 4
phi = 1/8
theta = 2 * np.pi * phi

qc = QuantumCircuit(T + 1, T)
qc.h(range(T))
qc.x(T)

# TODO: write 2^j * phi onto counting qubit j with controlled phase rotations
# for j in range(T):
#     qc.cp(theta * (2 ** j), j, T)

print(qc.draw())
ctrl_phase_gates = [instr.operation.name for instr in qc.data].count("cp")
print("Controlled-phase gates:", ctrl_phase_gates)
`,
        solution: `# Step 2: controlled-U^(2^j) phase kickback
import numpy as np
from qiskit import QuantumCircuit

T = 4
phi = 1/8
theta = 2 * np.pi * phi

qc = QuantumCircuit(T + 1, T)
qc.h(range(T))
qc.x(T)

for j in range(T):
    qc.cp(theta * (2 ** j), j, T)   # phase 2^j * phi onto qubit j

print(qc.draw())
ctrl_phase_gates = [instr.operation.name for instr in qc.data].count("cp")
print("Controlled-phase gates:", ctrl_phase_gates)
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/\.cp\s*\(/.test(code)) return { pass: false, message: 'Add controlled-phase kickback: qc.cp(theta * 2**j, j, T).' }
          const m = stdout.match(/Controlled-phase gates:\s*(\d+)/)
          if (!m || Number(m[1]) < 4) return { pass: false, message: 'You should have one controlled phase per counting qubit (4 for T = 4).' }
          return { pass: true, message: 'Phase kicked back. Now decode it with the inverse QFT.' }
        },
      },
      {
        title: 'Inverse QFT and read the phase',
        goal: 'Apply the inverse QFT to the counting register, measure, and recover \\varphi = 1/8. The most likely outcome should be 0010 = 2, i.e. 2/16 = 1/8.',
        hint: 'The inverse QFT helper is provided. Call iqft(qc, T), then qc.measure(range(T), range(T)).',
        code: `# Step 3: inverse QFT decodes the phase
import numpy as np
from qiskit import QuantumCircuit, transpile
from qiskit_aer import AerSimulator

T = 4
phi = 1/8
theta = 2 * np.pi * phi

def iqft(qc, n):
    for q in range(n // 2):
        qc.swap(q, n - q - 1)
    for j in range(n):
        for m in range(j):
            qc.cp(-np.pi / 2 ** (j - m), m, j)
        qc.h(j)

qc = QuantumCircuit(T + 1, T)
qc.h(range(T))
qc.x(T)
for j in range(T):
    qc.cp(theta * (2 ** j), j, T)

# TODO: run the inverse QFT on the counting register, then measure it
# iqft(qc, T)
# qc.measure(range(T), range(T))

sim = AerSimulator()
counts = sim.run(transpile(qc, sim), shots=2048).result().get_counts()
best = max(counts, key=counts.get)
est = int(best, 2) / 2 ** T
print("Most likely outcome:", best, "->", int(best, 2))
print(f"Estimated phase: {est}   true phase: {phi}")
`,
        solution: `# Step 3: inverse QFT decodes the phase
import numpy as np
from qiskit import QuantumCircuit, transpile
from qiskit_aer import AerSimulator

T = 4
phi = 1/8
theta = 2 * np.pi * phi

def iqft(qc, n):
    for q in range(n // 2):
        qc.swap(q, n - q - 1)
    for j in range(n):
        for m in range(j):
            qc.cp(-np.pi / 2 ** (j - m), m, j)
        qc.h(j)

qc = QuantumCircuit(T + 1, T)
qc.h(range(T))
qc.x(T)
for j in range(T):
    qc.cp(theta * (2 ** j), j, T)

iqft(qc, T)
qc.measure(range(T), range(T))

sim = AerSimulator()
counts = sim.run(transpile(qc, sim), shots=2048).result().get_counts()
best = max(counts, key=counts.get)
est = int(best, 2) / 2 ** T
print("Most likely outcome:", best, "->", int(best, 2))
print(f"Estimated phase: {est}   true phase: {phi}")
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/iqft\s*\(\s*qc\s*,\s*T\s*\)/.test(code)) return { pass: false, message: 'Call iqft(qc, T) to decode the phase.' }
          if (!/\.measure\s*\(/.test(code)) return { pass: false, message: 'Measure the counting register: qc.measure(range(T), range(T)).' }
          const m = stdout.match(/Estimated phase:\s*([\d.]+)/)
          if (!m || Math.abs(parseFloat(m[1]) - 0.125) > 1e-6) return { pass: false, message: 'Phase should come out to 0.125 (= 1/8). Check the kickback and inverse QFT.' }
          return { pass: true, message: 'Read phi = 1/8 exactly. Now turn a phase into a molecular energy.' }
        },
      },
      {
        title: 'From phase to a molecular energy',
        goal: 'Use QPE on U = e^{-iHt_0} to estimate a ground-state energy, then plot the phase histogram. Recover E within a few mHa of the exact value.',
        hint: 'energy_from_phase maps the measured outcome back to E = -2*pi*phi/t0 (picking the branch nearest E_exact). Just call plot_histogram(counts).',
        code: `# Step 4: QPE for a ground-state energy
# For chemistry we use U = exp(-i H t0). Its eigenphase encodes the energy:
#   e^{2*pi*i*phi} = e^{-i E t0}   ->   E = -2*pi*phi / t0   (mod 2pi/t0)
# We model a single eigenvalue E_exact and read it back to T bits.
import numpy as np
from qiskit import QuantumCircuit, transpile
from qiskit_aer import AerSimulator
from qiskit.visualization import plot_histogram
import matplotlib.pyplot as plt

T = 6
E_exact = -1.137        # H2 ground-state energy (Hartree)
t0 = 4.0                # evolution time; sets the phase scale
phi = (-E_exact * t0 / (2 * np.pi)) % 1.0
theta = 2 * np.pi * phi

def iqft(qc, n):
    for q in range(n // 2):
        qc.swap(q, n - q - 1)
    for j in range(n):
        for m in range(j):
            qc.cp(-np.pi / 2 ** (j - m), m, j)
        qc.h(j)

qc = QuantumCircuit(T + 1, T)
qc.h(range(T))
qc.x(T)
for j in range(T):
    qc.cp(theta * (2 ** j), j, T)
iqft(qc, T)
qc.measure(range(T), range(T))

sim = AerSimulator()
counts = sim.run(transpile(qc, sim), shots=4096).result().get_counts()

def energy_from_phase(est):
    base = -2 * np.pi * est / t0
    step = 2 * np.pi / t0
    n = round((base - E_exact) / step)
    return base - step * n

best = max(counts, key=counts.get)
est = int(best, 2) / 2 ** T
E = energy_from_phase(est)
print(f"Estimated phase: {est:.5f}   ->   E = {E:.4f} Ha")
print(f"Exact energy:    {E_exact:.4f} Ha   error = {abs(E - E_exact)*1000:.1f} mHa")

# TODO: visualize the measured phase distribution
# plot_histogram(counts, title="QPE: measured eigenphase")
`,
        solution: `# Step 4: QPE for a ground-state energy
import numpy as np
from qiskit import QuantumCircuit, transpile
from qiskit_aer import AerSimulator
from qiskit.visualization import plot_histogram
import matplotlib.pyplot as plt

T = 6
E_exact = -1.137
t0 = 4.0
phi = (-E_exact * t0 / (2 * np.pi)) % 1.0
theta = 2 * np.pi * phi

def iqft(qc, n):
    for q in range(n // 2):
        qc.swap(q, n - q - 1)
    for j in range(n):
        for m in range(j):
            qc.cp(-np.pi / 2 ** (j - m), m, j)
        qc.h(j)

qc = QuantumCircuit(T + 1, T)
qc.h(range(T))
qc.x(T)
for j in range(T):
    qc.cp(theta * (2 ** j), j, T)
iqft(qc, T)
qc.measure(range(T), range(T))

sim = AerSimulator()
counts = sim.run(transpile(qc, sim), shots=4096).result().get_counts()

def energy_from_phase(est):
    base = -2 * np.pi * est / t0
    step = 2 * np.pi / t0
    n = round((base - E_exact) / step)
    return base - step * n

best = max(counts, key=counts.get)
est = int(best, 2) / 2 ** T
E = energy_from_phase(est)
print(f"Estimated phase: {est:.5f}   ->   E = {E:.4f} Ha")
print(f"Exact energy:    {E_exact:.4f} Ha   error = {abs(E - E_exact)*1000:.1f} mHa")

plot_histogram(counts, title="QPE: measured eigenphase")
`,
        validate: ({ code, stdout, stderr, imageCount }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/plot_histogram/.test(code)) return { pass: false, message: 'Plot the phase distribution with plot_histogram(counts).' }
          if (!imageCount) return { pass: false, message: 'No chart was made. Make sure plot_histogram runs.' }
          const m = stdout.match(/error\s*=\s*([\d.]+)\s*mHa/)
          if (!m || parseFloat(m[1]) > 30) return { pass: false, message: 'Energy error should be small (try more counting qubits T if needed).' }
          return { pass: true, message: 'Project done. You read a molecular energy out of a quantum phase with QPE.' }
        },
      },
    ],
    challenges: [
      'Sweep T from 3 to 8 and watch the histogram peak sharpen and the energy error shrink by about half per extra qubit.',
      'Set phi to a value that is NOT a t-bit fraction (say 0.31) and see the peak spread over neighbouring outcomes — that is QPE leakage.',
      'Change t0 and confirm the recovered energy stays the same: the phase rescales but E = -2*pi*phi/t0 is invariant.',
      'Prepare the target in a superposition of two eigenstates and watch QPE return TWO peaks, one per eigenphase.',
    ],
    expectedOutput:
      'For phi = 1/8 with T = 4 the outcome 0010 (= 2, so 2/16 = 1/8) dominates with near-certainty. In the chemistry step, T = 6 counting qubits recover E ≈ -1.137 Ha for H₂ within a few mHa, and the histogram shows a single sharp eigenphase peak. The Lab lets you drag the true phase, add counting qubits, and run the estimation to watch the peak narrow.',
    paper: {
      cite: 'Quantum algorithm providing exponential speed increase for finding eigenvalues and eigenvectors by Abrams & Lloyd (1999)',
      arxiv: 'quant-ph/9807070',
    },
}

// Brief, guided code track and lab wiring for one project workspace.
// One module per project so /projects/:slug downloads only its own brief —
// see ../projectWorkspaces.js for the loader that maps slugs to these files.

export default {
    slug: 'hhl-linear-systems',
    level: 'advanced',
    levelLabel: 'Advanced',
    tag: 'Linear Systems',
    title: 'HHL Algorithm for Solving Small Linear Systems',
    estimate: '55 to 70 min',
    summary:
      'Solve a linear system A x = b on a quantum computer — without ever writing down x. The Harrow–Hassidim–Lloyd (HHL) algorithm prepares the right-hand side as a quantum state |b\\rangle, uses quantum phase estimation to expose the eigenvalues \\lambda_j of A, then rotates an ancilla qubit by an angle whose sine is C/\\lambda_j so each eigencomponent is multiplied by 1/\\lambda_j. Uncomputing the phase estimation and post-selecting the ancilla in |1\\rangle leaves a state proportional to A^{-1}b = x. The headline is an exponential speedup, but the fine print is the real lesson: it needs efficient state preparation, a well-conditioned matrix (small \\kappa), sparsity, and you only ever read out an expectation value \\langle x|M|x\\rangle, never the full vector. You will build it end-to-end for a 2×2 system and measure exactly where the speedup lives and where it leaks away.',
    concepts: ['Quantum phase estimation', 'Eigenvalue inversion', 'Ancilla rotation', 'Condition number', 'Post-selection & readout'],
    objectives: [
      'Prepare |b\\rangle and solve A x = b classically for reference, noting the condition number \\kappa = \\lambda_{max}/\\lambda_{min}.',
      'Use QPE with controlled-e^{iAt} to write the eigenvalues of A into a clock register.',
      'Rotate an ancilla by \\theta = 2\\arcsin(C/\\lambda) so each eigencomponent is scaled by 1/\\lambda, then uncompute the clock.',
      'Post-select the ancilla in |1\\rangle and confirm the recovered state matches A^{-1}b, then study how \\kappa and clock qubits control success and fidelity.',
    ],
    steps: [
      {
        title: 'Encode the problem as quantum states',
        body:
          'A x = b becomes a quantum problem the moment you write the right-hand side as a normalised state |b\\rangle = \\sum_j b_j |u_j\\rangle in the eigenbasis of the Hermitian matrix A, where A|u_j\\rangle = \\lambda_j |u_j\\rangle. The exact solution is x = A^{-1}b = \\sum_j (b_j/\\lambda_j)|u_j\\rangle — every eigencomponent divided by its eigenvalue. HHL\\u2019s whole job is to apply that 1/\\lambda factor with quantum gates.',
      },
      {
        title: 'Expose the eigenvalues with phase estimation',
        body:
          'You cannot divide by an eigenvalue you cannot see. Simulating U = e^{iAt} makes A\\u2019s eigenvalues into phases: U|u_j\\rangle = e^{i\\lambda_j t}|u_j\\rangle. Quantum phase estimation on U, controlled by a clock register, writes an estimate \\hat\\lambda_j of each eigenvalue into that register — entangled with the matching |u_j\\rangle. Pick t so the eigenvalues land cleanly on the clock grid.',
      },
      {
        title: 'Invert the eigenvalues on an ancilla',
        body:
          'Add one ancilla qubit and apply a rotation controlled by the clock value: RY with angle \\theta = 2\\arcsin(C/\\hat\\lambda). That puts amplitude C/\\hat\\lambda on the ancilla being |1\\rangle for each eigencomponent — exactly the 1/\\lambda weighting the solution needs (C is a constant chosen \\le \\lambda_{min} so the sine is valid). Then run phase estimation in reverse to disentangle and reset the clock.',
      },
      {
        title: 'Read out — and respect the fine print',
        body:
          'Measure the ancilla. When it reads |1\\rangle (probability \\propto \\sum_j |b_j|^2 (C/\\lambda_j)^2), the system register holds |x\\rangle \\propto A^{-1}b. That success probability shrinks like 1/\\kappa^2, so ill-conditioned matrices make post-selection rare; too few clock qubits blur \\hat\\lambda and cost fidelity; and you only ever extract \\langle x|M|x\\rangle, not all of x. Those four caveats — state prep, condition number, sparsity, readout — are why HHL\\u2019s exponential speedup is real but narrow.',
      },
    ],
    codeTrack: [
      {
        title: 'Set up the system and solve it classically',
        goal: 'Define A and b, prepare the normalised state |b\\rangle, and solve A x = b classically for the reference answer and the condition number \\kappa.',
        hint: 'Use np.linalg.solve(A, b) for x and np.linalg.eigvalsh(A) for the eigenvalues; kappa = lambda_max / lambda_min.',
        code: `# Step 1: the linear system, classically
# HHL solves A x = b. We use the well-conditioned textbook matrix whose
# eigenvalues are exactly 2/3 and 4/3, so phase estimation will be exact.
import numpy as np

A = np.array([[1.0, -1/3],
              [-1/3, 1.0]])
b = np.array([1.0, 0.0])
b_state = b / np.linalg.norm(b)      # |b> must be a unit vector

# TODO: solve the system and read off the eigenvalues / condition number
# x = np.linalg.solve(A, b)
# evals = np.linalg.eigvalsh(A)
# kappa = evals.max() / evals.min()
x = np.zeros(2)
evals = np.zeros(2)
kappa = 0.0

print("Prepared |b> =", np.round(b_state, 3))
print("Classical x  =", np.round(x, 4))
print("Eigenvalues  =", np.round(evals, 4), " condition number kappa =", round(float(kappa), 3))
`,
        solution: `# Step 1: the linear system, classically
import numpy as np

A = np.array([[1.0, -1/3],
              [-1/3, 1.0]])
b = np.array([1.0, 0.0])
b_state = b / np.linalg.norm(b)

x = np.linalg.solve(A, b)
evals = np.linalg.eigvalsh(A)
kappa = evals.max() / evals.min()

print("Prepared |b> =", np.round(b_state, 3))
print("Classical x  =", np.round(x, 4))
print("Eigenvalues  =", np.round(evals, 4), " condition number kappa =", round(float(kappa), 3))
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/np\.linalg\.solve/.test(code)) return { pass: false, message: 'Solve the system with np.linalg.solve(A, b).' }
          const m = stdout.match(/kappa\s*=\s*([\d.]+)/)
          if (!m || Math.abs(parseFloat(m[1]) - 2) > 0.05) return { pass: false, message: 'The condition number should be 2 (eigenvalues 2/3 and 4/3). Check the eigenvalue calc.' }
          return { pass: true, message: 'System solved classically. Now expose those eigenvalues with QPE.' }
        },
      },
      {
        title: 'Read the eigenvalues with phase estimation',
        goal: 'Simulate U = e^{iAt} and run QPE on |b\\rangle so the clock register peaks at the two eigenvalues. Map each clock value y back to \\lambda = 2\\pi(y/2^{n})/t.',
        hint: 'Add controlled powers: for j in range(nl): qc.append(UnitaryGate(matrix_power(U, 2**j)).control(1), [clock[j], 0]).',
        code: `# Step 2: QPE turns eigenvalues into measurable clock values
# U = e^{iAt} has eigenvalues e^{i*lambda*t}. With t = 3*pi/4 the eigenvalues
# 2/3 and 4/3 map onto clock values y = 1 and y = 2 exactly.
import numpy as np
from scipy.linalg import expm
from qiskit import QuantumCircuit, transpile
from qiskit.circuit.library import UnitaryGate
from qiskit_aer import AerSimulator

A = np.array([[1.0, -1/3], [-1/3, 1.0]])
b = np.array([1.0, 0.0])
nl = 2                       # clock qubits
t = 3 * np.pi / 4
U = expm(1j * A * t)
clock = [1, 2]

def iqft(qc, qubits):
    n = len(qubits)
    for i in range(n // 2):
        qc.swap(qubits[i], qubits[n - 1 - i])
    for j in range(n):
        for m in range(j):
            qc.cp(-np.pi / 2 ** (j - m), qubits[m], qubits[j])
        qc.h(qubits[j])

qc = QuantumCircuit(1 + nl, nl)
qc.initialize(b / np.linalg.norm(b), 0)   # |b> on the system qubit
for q in clock:
    qc.h(q)

# TODO: controlled-U^(2^j) from clock qubit j onto the system qubit (qubit 0)
# for j in range(nl):
#     Uj = UnitaryGate(np.linalg.matrix_power(U, 2 ** j)).control(1)
#     qc.append(Uj, [clock[j], 0])

iqft(qc, clock)
qc.measure(clock, range(nl))
counts = AerSimulator().run(transpile(qc, AerSimulator()), shots=4096).result().get_counts()

for bits, n in sorted(counts.items()):
    y = int(bits, 2)
    lam = 2 * np.pi * (y / 2 ** nl) / t if y else 0.0
    print(f"  clock {bits} (y={y}) -> lambda = {lam:.3f}   {n/4096*100:4.1f}%")
print("true eigenvalues:", np.round(np.linalg.eigvalsh(A), 3))
`,
        solution: `# Step 2: QPE turns eigenvalues into measurable clock values
import numpy as np
from scipy.linalg import expm
from qiskit import QuantumCircuit, transpile
from qiskit.circuit.library import UnitaryGate
from qiskit_aer import AerSimulator

A = np.array([[1.0, -1/3], [-1/3, 1.0]])
b = np.array([1.0, 0.0])
nl = 2
t = 3 * np.pi / 4
U = expm(1j * A * t)
clock = [1, 2]

def iqft(qc, qubits):
    n = len(qubits)
    for i in range(n // 2):
        qc.swap(qubits[i], qubits[n - 1 - i])
    for j in range(n):
        for m in range(j):
            qc.cp(-np.pi / 2 ** (j - m), qubits[m], qubits[j])
        qc.h(qubits[j])

qc = QuantumCircuit(1 + nl, nl)
qc.initialize(b / np.linalg.norm(b), 0)
for q in clock:
    qc.h(q)

for j in range(nl):
    Uj = UnitaryGate(np.linalg.matrix_power(U, 2 ** j)).control(1)
    qc.append(Uj, [clock[j], 0])

iqft(qc, clock)
qc.measure(clock, range(nl))
counts = AerSimulator().run(transpile(qc, AerSimulator()), shots=4096).result().get_counts()

for bits, n in sorted(counts.items()):
    y = int(bits, 2)
    lam = 2 * np.pi * (y / 2 ** nl) / t if y else 0.0
    print(f"  clock {bits} (y={y}) -> lambda = {lam:.3f}   {n/4096*100:4.1f}%")
print("true eigenvalues:", np.round(np.linalg.eigvalsh(A), 3))
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/\.control\s*\(\s*1\s*\)/.test(code) || !/\.append\s*\(/.test(code)) {
            return { pass: false, message: 'Add the controlled-U^(2^j) powers with UnitaryGate(...).control(1).' }
          }
          const gotLo = /lambda\s*=\s*0\.6[0-9]/.test(stdout)
          const gotHi = /lambda\s*=\s*1\.3[0-9]/.test(stdout)
          if (!gotLo || !gotHi) return { pass: false, message: 'The clock should peak at lambda ≈ 0.67 and 1.33. Check the controlled powers.' }
          return { pass: true, message: 'QPE read both eigenvalues. Now invert them on an ancilla.' }
        },
      },
      {
        title: 'Invert the eigenvalues and post-select',
        goal: 'Build the full HHL circuit: QPE, an ancilla rotation \\theta = 2\\arcsin(1/y) for each clock value y, then inverse QPE. Post-select the ancilla in |1\\rangle and match the solution direction to A^{-1}b.',
        hint: 'For each y in 1..2^{nl}-1: X-mask the clock qubits that should be 0, qc.mcry(2*arcsin(1/y), clock, anc), then undo the X-mask.',
        code: `# Step 3: eigenvalue inversion + uncompute + post-selection
# The ancilla rotation puts amplitude C/lambda on |1>. Because lambda_hat = (2y/3)
# is proportional to the clock value y (with C = lambda_min), the angle is simply
# 2*arcsin(1/y). Inverse QPE disentangles the clock; post-select ancilla = 1.
import numpy as np
from scipy.linalg import expm
from qiskit import QuantumCircuit
from qiskit.circuit.library import UnitaryGate
from qiskit.quantum_info import Statevector

A = np.array([[1.0, -1/3], [-1/3, 1.0]])
b = np.array([1.0, 0.0])
nl = 2
t = 3 * np.pi / 4
U = expm(1j * A * t)
sys, clock, anc = 0, [1, 2], 3

def iqft(qc, qubits):
    n = len(qubits)
    for i in range(n // 2):
        qc.swap(qubits[i], qubits[n - 1 - i])
    for j in range(n):
        for m in range(j):
            qc.cp(-np.pi / 2 ** (j - m), qubits[m], qubits[j])
        qc.h(qubits[j])

def qpe_gate():
    qc = QuantumCircuit(1 + nl, name="QPE")
    c = list(range(1, 1 + nl))
    for q in c:
        qc.h(q)
    for j in range(nl):
        qc.append(UnitaryGate(np.linalg.matrix_power(U, 2 ** j)).control(1), [c[j], 0])
    iqft(qc, c)
    return qc.to_gate()

qc = QuantumCircuit(1 + nl + 1)
qc.initialize(b / np.linalg.norm(b), sys)
qpe = qpe_gate()
qc.append(qpe, [sys] + clock)

# TODO: ancilla rotation RY(2*arcsin(1/y)) controlled on each clock value y
# for y in range(1, 2 ** nl):
#     angle = 2 * np.arcsin(1.0 / y)
#     bits = [(y >> k) & 1 for k in range(nl)]
#     for k in range(nl):
#         if bits[k] == 0: qc.x(clock[k])
#     qc.mcry(angle, clock, anc)
#     for k in range(nl):
#         if bits[k] == 0: qc.x(clock[k])

qc.append(qpe.inverse(), [sys] + clock)

sv = Statevector(qc).data
amp0 = sv[(1 << anc)]                 # ancilla=1, clock=0, sys=0
amp1 = sv[(1 << anc) | (1 << sys)]    # ancilla=1, clock=0, sys=1
x_hhl = np.real(np.array([amp0, amp1]))
x_hhl = x_hhl / (np.linalg.norm(x_hhl) or 1)

x_true = np.linalg.solve(A, b)
x_true = x_true / np.linalg.norm(x_true)
overlap = abs(float(x_hhl @ x_true))
print("HHL solution direction :", np.round(x_hhl, 4))
print("True solution direction:", np.round(x_true, 4))
print("Direction overlap      :", round(overlap, 4))
`,
        solution: `# Step 3: eigenvalue inversion + uncompute + post-selection
import numpy as np
from scipy.linalg import expm
from qiskit import QuantumCircuit
from qiskit.circuit.library import UnitaryGate
from qiskit.quantum_info import Statevector

A = np.array([[1.0, -1/3], [-1/3, 1.0]])
b = np.array([1.0, 0.0])
nl = 2
t = 3 * np.pi / 4
U = expm(1j * A * t)
sys, clock, anc = 0, [1, 2], 3

def iqft(qc, qubits):
    n = len(qubits)
    for i in range(n // 2):
        qc.swap(qubits[i], qubits[n - 1 - i])
    for j in range(n):
        for m in range(j):
            qc.cp(-np.pi / 2 ** (j - m), qubits[m], qubits[j])
        qc.h(qubits[j])

def qpe_gate():
    qc = QuantumCircuit(1 + nl, name="QPE")
    c = list(range(1, 1 + nl))
    for q in c:
        qc.h(q)
    for j in range(nl):
        qc.append(UnitaryGate(np.linalg.matrix_power(U, 2 ** j)).control(1), [c[j], 0])
    iqft(qc, c)
    return qc.to_gate()

qc = QuantumCircuit(1 + nl + 1)
qc.initialize(b / np.linalg.norm(b), sys)
qpe = qpe_gate()
qc.append(qpe, [sys] + clock)

for y in range(1, 2 ** nl):
    angle = 2 * np.arcsin(1.0 / y)
    bits = [(y >> k) & 1 for k in range(nl)]
    for k in range(nl):
        if bits[k] == 0:
            qc.x(clock[k])
    qc.mcry(angle, clock, anc)
    for k in range(nl):
        if bits[k] == 0:
            qc.x(clock[k])

qc.append(qpe.inverse(), [sys] + clock)

sv = Statevector(qc).data
amp0 = sv[(1 << anc)]
amp1 = sv[(1 << anc) | (1 << sys)]
x_hhl = np.real(np.array([amp0, amp1]))
x_hhl = x_hhl / (np.linalg.norm(x_hhl) or 1)

x_true = np.linalg.solve(A, b)
x_true = x_true / np.linalg.norm(x_true)
overlap = abs(float(x_hhl @ x_true))
print("HHL solution direction :", np.round(x_hhl, 4))
print("True solution direction:", np.round(x_true, 4))
print("Direction overlap      :", round(overlap, 4))
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/mcry\s*\(/.test(code)) return { pass: false, message: 'Add the ancilla rotation with qc.mcry(2*arcsin(1/y), clock, anc).' }
          const m = stdout.match(/overlap\s*:\s*([\d.]+)/)
          if (!m || parseFloat(m[1]) < 0.99) return { pass: false, message: 'The HHL direction should match A⁻¹b (overlap ≈ 1). Check the rotation angles and the X-masks.' }
          return { pass: true, message: 'Post-selection recovered A⁻¹b. Now measure the solution and chart it.' }
        },
      },
      {
        title: 'Measure the solution and chart the fidelity',
        goal: 'Compute the solution fidelity |\\langle x_{HHL}|x\\rangle|^2 and plot the HHL output probabilities against the true solution.',
        hint: 'Fidelity is overlap**2. Bar-chart |x_HHL|^2 next to |x_true|^2 with plt.bar.',
        code: `# Step 4: fidelity + a picture of the recovered solution
import numpy as np
from scipy.linalg import expm
from qiskit import QuantumCircuit
from qiskit.circuit.library import UnitaryGate
from qiskit.quantum_info import Statevector
import matplotlib.pyplot as plt

A = np.array([[1.0, -1/3], [-1/3, 1.0]])
b = np.array([1.0, 0.0])
nl = 2
t = 3 * np.pi / 4
U = expm(1j * A * t)
sys, clock, anc = 0, [1, 2], 3

def iqft(qc, qubits):
    n = len(qubits)
    for i in range(n // 2):
        qc.swap(qubits[i], qubits[n - 1 - i])
    for j in range(n):
        for m in range(j):
            qc.cp(-np.pi / 2 ** (j - m), qubits[m], qubits[j])
        qc.h(qubits[j])

def qpe_gate():
    qc = QuantumCircuit(1 + nl, name="QPE")
    c = list(range(1, 1 + nl))
    for q in c:
        qc.h(q)
    for j in range(nl):
        qc.append(UnitaryGate(np.linalg.matrix_power(U, 2 ** j)).control(1), [c[j], 0])
    iqft(qc, c)
    return qc.to_gate()

qc = QuantumCircuit(1 + nl + 1)
qc.initialize(b / np.linalg.norm(b), sys)
qpe = qpe_gate()
qc.append(qpe, [sys] + clock)
for y in range(1, 2 ** nl):
    angle = 2 * np.arcsin(1.0 / y)
    bits = [(y >> k) & 1 for k in range(nl)]
    for k in range(nl):
        if bits[k] == 0:
            qc.x(clock[k])
    qc.mcry(angle, clock, anc)
    for k in range(nl):
        if bits[k] == 0:
            qc.x(clock[k])
qc.append(qpe.inverse(), [sys] + clock)

sv = Statevector(qc).data
x_hhl = np.real(np.array([sv[(1 << anc)], sv[(1 << anc) | (1 << sys)]]))
x_hhl = x_hhl / (np.linalg.norm(x_hhl) or 1)
x_true = np.linalg.solve(A, b)
x_true = x_true / np.linalg.norm(x_true)

fidelity = float(x_hhl @ x_true) ** 2
print(f"Solution fidelity |<x_HHL|x>|^2 = {fidelity:.4f}")

# TODO: bar-chart the HHL vs true solution probabilities
# idx = np.arange(2)
# plt.bar(idx - 0.18, x_true ** 2, width=0.36, label="true A^-1 b")
# plt.bar(idx + 0.18, x_hhl ** 2, width=0.36, label="HHL")
# plt.xticks(idx, ["|0>", "|1>"]); plt.ylabel("probability"); plt.legend()
# plt.title("HHL solution vs classical")
`,
        solution: `# Step 4: fidelity + a picture of the recovered solution
import numpy as np
from scipy.linalg import expm
from qiskit import QuantumCircuit
from qiskit.circuit.library import UnitaryGate
from qiskit.quantum_info import Statevector
import matplotlib.pyplot as plt

A = np.array([[1.0, -1/3], [-1/3, 1.0]])
b = np.array([1.0, 0.0])
nl = 2
t = 3 * np.pi / 4
U = expm(1j * A * t)
sys, clock, anc = 0, [1, 2], 3

def iqft(qc, qubits):
    n = len(qubits)
    for i in range(n // 2):
        qc.swap(qubits[i], qubits[n - 1 - i])
    for j in range(n):
        for m in range(j):
            qc.cp(-np.pi / 2 ** (j - m), qubits[m], qubits[j])
        qc.h(qubits[j])

def qpe_gate():
    qc = QuantumCircuit(1 + nl, name="QPE")
    c = list(range(1, 1 + nl))
    for q in c:
        qc.h(q)
    for j in range(nl):
        qc.append(UnitaryGate(np.linalg.matrix_power(U, 2 ** j)).control(1), [c[j], 0])
    iqft(qc, c)
    return qc.to_gate()

qc = QuantumCircuit(1 + nl + 1)
qc.initialize(b / np.linalg.norm(b), sys)
qpe = qpe_gate()
qc.append(qpe, [sys] + clock)
for y in range(1, 2 ** nl):
    angle = 2 * np.arcsin(1.0 / y)
    bits = [(y >> k) & 1 for k in range(nl)]
    for k in range(nl):
        if bits[k] == 0:
            qc.x(clock[k])
    qc.mcry(angle, clock, anc)
    for k in range(nl):
        if bits[k] == 0:
            qc.x(clock[k])
qc.append(qpe.inverse(), [sys] + clock)

sv = Statevector(qc).data
x_hhl = np.real(np.array([sv[(1 << anc)], sv[(1 << anc) | (1 << sys)]]))
x_hhl = x_hhl / (np.linalg.norm(x_hhl) or 1)
x_true = np.linalg.solve(A, b)
x_true = x_true / np.linalg.norm(x_true)

fidelity = float(x_hhl @ x_true) ** 2
print(f"Solution fidelity |<x_HHL|x>|^2 = {fidelity:.4f}")

idx = np.arange(2)
plt.bar(idx - 0.18, x_true ** 2, width=0.36, label="true A^-1 b")
plt.bar(idx + 0.18, x_hhl ** 2, width=0.36, label="HHL")
plt.xticks(idx, ["|0>", "|1>"])
plt.ylabel("probability")
plt.legend()
plt.title("HHL solution vs classical")
`,
        validate: ({ code, stdout, stderr, imageCount }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/plt\.bar/.test(code)) return { pass: false, message: 'Chart the solution with plt.bar.' }
          if (!imageCount) return { pass: false, message: 'No chart was made. Make sure the bar chart renders.' }
          const m = stdout.match(/fidelity[^=]*=\s*([\d.]+)/)
          if (!m || parseFloat(m[1]) < 0.99) return { pass: false, message: 'Fidelity should be ≈ 1 for this exact 2-qubit-clock case.' }
          return { pass: true, message: 'Project done. You solved A x = b end-to-end with the HHL algorithm.' }
        },
      },
    ],
    challenges: [
      'Change b (say [1, 1] or [0, 1]) and confirm HHL still returns the direction of A⁻¹b.',
      'Swap in an ill-conditioned matrix like [[1, 0.9], [0.9, 1]] and watch the ancilla success probability collapse — that is the 1/κ² cost.',
      'Raise the clock qubits to nl = 3 or 4 for a matrix whose eigenvalues are NOT exact grid points and watch the fidelity climb.',
      'Instead of reading the whole vector, estimate a single expectation value ⟨x|M|x⟩ (e.g. M = Z) — the only thing HHL actually gives you cheaply.',
    ],
    expectedOutput:
      'Step 1 reports the classical x with κ = 2. Step 2 shows the clock peaking at λ ≈ 0.67 and 1.33 (the true eigenvalues 2/3 and 4/3). Step 3 recovers a solution direction matching A⁻¹b with overlap ≈ 1.0, and Step 4 confirms fidelity ≈ 1.00 with a bar chart where the HHL and classical bars line up. In the Lab, dragging the matrix toward ±1 off-diagonal raises κ and drops the ancilla success rate, while adding clock qubits sharpens the eigenvalue snapping and lifts fidelity.',
    paper: {
      cite: 'Quantum algorithm for solving linear systems of equations by Harrow, Hassidim & Lloyd (2009)',
      arxiv: '0811.3171',
    },
}

// Brief, guided code track and lab wiring for one project workspace.
// One module per project so /projects/:slug downloads only its own brief —
// see ../projectWorkspaces.js for the loader that maps slugs to these files.

export default {
    slug: 'vqe-ground-state-chemistry',
    level: 'intermediate',
    levelLabel: 'Intermediate',
    tag: 'Chemistry',
    title: 'VQE for the Ground State of H₂ (Quantum Chemistry)',
    summary:
      'Find the lowest energy of a molecule the way near-term quantum hardware does. In a minimal basis the hydrogen molecule H_2 reduces to a single effective qubit with Hamiltonian H = g_I I + g_Z Z + g_X X, where the X term is the electron correlation. You prepare a tunable ansatz |\\psi(\\theta)\\rangle = R_y(\\theta)|0\\rangle, measure its energy \\langle H\\rangle, and let a classical optimizer push \\theta until the energy bottoms out at the true ground state. The variational principle guarantees your energy can never fall below the real answer, so minimizing it walks you straight to the ground state. The Lab lets you stretch the bond and watch the dissociation curve respond.',
    estimate: '35 to 50 min',
    concepts: ['Variational principle', 'Ansatz (UCC)', 'Pauli Hamiltonian', 'Hybrid optimization', 'Electron correlation'],
    objectives: [
      'Map H_2 to a qubit Hamiltonian H = g_I I + g_Z Z + g_X X and get its exact ground energy by diagonalization.',
      'Prepare a one-parameter ansatz |\\psi(\\theta)\\rangle = R_y(\\theta)|0\\rangle mixing the Hartree-Fock state with its excitation.',
      'Evaluate \\langle\\psi(\\theta)|H|\\psi(\\theta)\\rangle and run a classical optimizer (COBYLA) to minimize it.',
      'Reach chemical accuracy (within 1.6 mHa of exact) and see the correlation energy Hartree-Fock misses.',
    ],
    steps: [
      {
        title: 'From molecule to qubits',
        body:
          'A molecular Hamiltonian, written in a basis of orbitals and mapped to qubits (Jordan-Wigner or Bravyi-Kitaev), becomes a sum of Pauli strings. For minimal-basis H_2 the symmetry reduction collapses it to one qubit: H = g_I I + g_Z Z + g_X X. The ground-state energy is the smallest eigenvalue of this operator — that exact value is the target your VQE must reach.',
      },
      {
        title: 'Build the ansatz',
        body:
          'VQE prepares a parameterized trial state. Here |0\\rangle is the Hartree-Fock state (electrons in the lowest orbital) and |1\\rangle is the double excitation. A single rotation R_y(\\theta) makes |\\psi(\\theta)\\rangle = \\cos(\\theta/2)|0\\rangle + \\sin(\\theta/2)|1\\rangle, letting the optimizer dial in exactly how much excitation to mix in.',
      },
      {
        title: 'The hybrid loop',
        body:
          'A quantum computer evaluates \\langle H\\rangle for the current \\theta; a classical optimizer (COBYLA) reads that energy and proposes a better \\theta. Repeating this loop drives the energy downhill. The variational principle says \\langle H\\rangle \\ge E_0 always, so the minimum you find is an upper bound that closes onto the true ground state.',
      },
      {
        title: 'Read the landscape',
        body:
          'Plot E(\\theta) over a full turn: it is a smooth curve with one minimum. Hartree-Fock sits at \\theta = 0; the VQE minimum sits lower by the correlation energy. The deeper the gap, the more entanglement the ansatz had to add — and at stretched bond lengths that gap grows, which is exactly where Hartree-Fock breaks and VQE keeps working.',
      },
    ],
    codeTrack: [
      {
        title: 'The molecule as a qubit Hamiltonian',
        goal: 'Build the one-qubit H_2 Hamiltonian as a SparsePauliOp and find its exact ground-state energy (the target VQE must reach).',
        hint: 'The exact ground energy is the smallest eigenvalue: np.linalg.eigvalsh(H.to_matrix()).min().',
        code: `# Step 1: the molecule as a qubit Hamiltonian
# Minimal-basis H2 at bond length 0.74 A reduces to ONE effective qubit:
#   H = gI*I + gZ*Z + gX*X
# |0> is the Hartree-Fock state, |1> the double excitation; the X term is the
# electron correlation that couples them. (Coefficients in Hartree.)
import numpy as np
from qiskit.quantum_info import SparsePauliOp

gI, gZ, gX = -0.328717, -0.787967, 0.181289
H = SparsePauliOp.from_list([("I", gI), ("Z", gZ), ("X", gX)])

# TODO: the exact ground energy is the smallest eigenvalue of H's matrix.
# exact = np.linalg.eigvalsh(H.to_matrix()).min()
exact = 0.0

print("Hamiltonian terms:", H.paulis.to_labels())
print("Exact ground-state energy:", round(float(exact), 5), "Ha")
`,
        solution: `# Step 1: the molecule as a qubit Hamiltonian
import numpy as np
from qiskit.quantum_info import SparsePauliOp

gI, gZ, gX = -0.328717, -0.787967, 0.181289
H = SparsePauliOp.from_list([("I", gI), ("Z", gZ), ("X", gX)])

exact = np.linalg.eigvalsh(H.to_matrix()).min()

print("Hamiltonian terms:", H.paulis.to_labels())
print("Exact ground-state energy:", round(float(exact), 5), "Ha")
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/eigvalsh/.test(code)) return { pass: false, message: 'Diagonalize with np.linalg.eigvalsh(H.to_matrix()) and take .min().' }
          const m = stdout.match(/Exact ground-state energy:\s*(-?[\d.]+)/)
          if (!m || Math.abs(parseFloat(m[1]) + 1.13727) > 0.01) {
            return { pass: false, message: 'Exact energy should be about -1.137 Ha. Take the smallest eigenvalue.' }
          }
          return { pass: true, message: `Exact ground state is ${m[1]} Ha. Now build an ansatz to reach it.` }
        },
      },
      {
        title: 'Build the ansatz and measure its energy',
        goal: 'Prepare |psi(theta)> = Ry(theta)|0> and compute its energy <H>. Print the Hartree-Fock energy at theta = 0.',
        hint: 'qc.ry(theta, 0) makes the trial state; Statevector(qc).expectation_value(H).real is its energy.',
        code: `# Step 2: the ansatz and the energy function
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import SparsePauliOp, Statevector

gI, gZ, gX = -0.328717, -0.787967, 0.181289
H = SparsePauliOp.from_list([("I", gI), ("Z", gZ), ("X", gX)])

def ansatz(theta):
    qc = QuantumCircuit(1)
    # TODO: rotate |0> by theta about Y -> cos(theta/2)|0> + sin(theta/2)|1>
    # qc.ry(theta, 0)
    return qc

def energy(theta):
    return float(Statevector(ansatz(theta)).expectation_value(H).real)

print("Energy at theta=0 (Hartree-Fock):", round(energy(0.0), 5))
print("Energy at theta=0.5:", round(energy(0.5), 5))
`,
        solution: `# Step 2: the ansatz and the energy function
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import SparsePauliOp, Statevector

gI, gZ, gX = -0.328717, -0.787967, 0.181289
H = SparsePauliOp.from_list([("I", gI), ("Z", gZ), ("X", gX)])

def ansatz(theta):
    qc = QuantumCircuit(1)
    qc.ry(theta, 0)
    return qc

def energy(theta):
    return float(Statevector(ansatz(theta)).expectation_value(H).real)

print("Energy at theta=0 (Hartree-Fock):", round(energy(0.0), 5))
print("Energy at theta=0.5:", round(energy(0.5), 5))
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/\.ry\s*\(/.test(code)) return { pass: false, message: 'Add the rotation: qc.ry(theta, 0) inside the ansatz.' }
          const m = stdout.match(/Hartree-Fock\):\s*(-?[\d.]+)/)
          if (!m || Math.abs(parseFloat(m[1]) + 1.11668) > 0.01) {
            return { pass: false, message: 'Hartree-Fock energy (theta=0) should be about -1.117 Ha.' }
          }
          return { pass: true, message: `Hartree-Fock energy is ${m[1]} Ha — above the exact ground state. Now optimize theta.` }
        },
      },
      {
        title: 'Run the hybrid optimization loop',
        goal: 'Minimize the energy over theta with a classical optimizer (COBYLA) and print the VQE ground-state energy.',
        hint: 'from scipy.optimize import minimize; minimize(energy, x0=[0.0], method="COBYLA"). The result is in result.fun.',
        code: `# Step 3: the hybrid loop -- a classical optimizer tunes theta
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import SparsePauliOp, Statevector
from scipy.optimize import minimize

gI, gZ, gX = -0.328717, -0.787967, 0.181289
H = SparsePauliOp.from_list([("I", gI), ("Z", gZ), ("X", gX)])

def energy(params):
    qc = QuantumCircuit(1)
    qc.ry(params[0], 0)
    return float(Statevector(qc).expectation_value(H).real)

result = None
# TODO: minimize energy starting from theta=0 with COBYLA
# result = minimize(energy, x0=[0.0], method="COBYLA")

vqe_energy = result.fun if result else energy([0.0])
opt_theta = round(float(result.x[0]), 4) if result else None
print("VQE ground-state energy:", round(float(vqe_energy), 5), "Ha")
print("Optimal theta:", opt_theta)
`,
        solution: `# Step 3: the hybrid loop -- a classical optimizer tunes theta
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import SparsePauliOp, Statevector
from scipy.optimize import minimize

gI, gZ, gX = -0.328717, -0.787967, 0.181289
H = SparsePauliOp.from_list([("I", gI), ("Z", gZ), ("X", gX)])

def energy(params):
    qc = QuantumCircuit(1)
    qc.ry(params[0], 0)
    return float(Statevector(qc).expectation_value(H).real)

result = minimize(energy, x0=[0.0], method="COBYLA")

vqe_energy = result.fun
opt_theta = round(float(result.x[0]), 4)
print("VQE ground-state energy:", round(float(vqe_energy), 5), "Ha")
print("Optimal theta:", opt_theta)
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/minimize/.test(code)) return { pass: false, message: 'Call scipy.optimize.minimize(energy, x0=[0.0], method="COBYLA").' }
          const m = stdout.match(/VQE ground-state energy:\s*(-?[\d.]+)/)
          if (!m || Math.abs(parseFloat(m[1]) + 1.13727) > 0.005) {
            return { pass: false, message: 'VQE should reach about -1.137 Ha. Make sure the optimizer actually runs and you print result.fun.' }
          }
          return { pass: true, message: `VQE converged to ${m[1]} Ha — chemical accuracy. Now chart the landscape.` }
        },
      },
      {
        title: 'Chart the energy landscape',
        goal: 'Plot E(theta) over a full turn and mark the minimum so you can see the variational well.',
        hint: 'Sweep thetas = np.linspace(-np.pi, np.pi, 200), compute energies, then plt.plot(thetas, energies) and scatter the minimum.',
        code: `# Step 4: chart the energy landscape
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import SparsePauliOp, Statevector
import matplotlib.pyplot as plt

gI, gZ, gX = -0.328717, -0.787967, 0.181289
H = SparsePauliOp.from_list([("I", gI), ("Z", gZ), ("X", gX)])

def energy(theta):
    qc = QuantumCircuit(1)
    qc.ry(theta, 0)
    return float(Statevector(qc).expectation_value(H).real)

thetas = np.linspace(-np.pi, np.pi, 200)
energies = [energy(t) for t in thetas]
best = min(range(len(thetas)), key=lambda i: energies[i])

# TODO: plot energies vs thetas, draw the ground-state line, mark the minimum
# plt.figure(figsize=(7, 4))
# plt.plot(thetas, energies, lw=2, label="E(theta)")
# plt.scatter([thetas[best]], [energies[best]], color="red", zorder=5)
# plt.xlabel("theta"); plt.ylabel("energy (Ha)"); plt.legend()

print("Minimum energy on the grid:", round(energies[best], 5), "Ha")
`,
        solution: `# Step 4: chart the energy landscape
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import SparsePauliOp, Statevector
import matplotlib.pyplot as plt

gI, gZ, gX = -0.328717, -0.787967, 0.181289
H = SparsePauliOp.from_list([("I", gI), ("Z", gZ), ("X", gX)])

def energy(theta):
    qc = QuantumCircuit(1)
    qc.ry(theta, 0)
    return float(Statevector(qc).expectation_value(H).real)

thetas = np.linspace(-np.pi, np.pi, 200)
energies = [energy(t) for t in thetas]
best = min(range(len(thetas)), key=lambda i: energies[i])

plt.figure(figsize=(7, 4))
plt.plot(thetas, energies, lw=2, label="E(theta)")
plt.axhline(min(energies), ls="--", color="green", label="ground state")
plt.scatter([thetas[best]], [energies[best]], color="red", zorder=5, label="VQE minimum")
plt.xlabel("ansatz angle theta"); plt.ylabel("energy (Ha)")
plt.title("VQE energy landscape for H2"); plt.legend()

print("Minimum energy on the grid:", round(energies[best], 5), "Ha")
`,
        validate: ({ code, stderr, imageCount }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/plt\./.test(code)) return { pass: false, message: 'Use matplotlib (plt.plot) to draw the landscape.' }
          if (!imageCount) return { pass: false, message: 'No chart was produced. Make sure your plot code runs.' }
          return { pass: true, message: 'Project done. You built a working VQE and found the H2 ground state from scratch.' }
        },
      },
    ],
    challenges: [
      'Sweep the bond length: rebuild H at several R values (use the curve in the Lab as a guide) and plot the VQE energy versus R to trace the dissociation curve.',
      'Swap COBYLA for SPSA or gradient descent and compare how many energy evaluations each optimizer needs.',
      'Add shot noise: estimate <H> by sampling instead of exact statevector, and watch how the minimum gets noisier.',
      'Scale up to the real 2-qubit H2 Hamiltonian (II, IZ, ZI, ZZ, XX terms) with a two-parameter ansatz.',
    ],
    expectedOutput:
      'At the equilibrium bond length 0.74 Å the exact ground energy is -1.1373 Ha and Hartree-Fock gives -1.1167 Ha. The optimizer drives E(\\theta) down to -1.1373 Ha (optimal \\theta \\approx -0.226), recovering the ~21 mHa of correlation energy and reaching chemical accuracy. Stretch the bond and the Hartree-Fock-to-exact gap widens — that growing gap is the correlation only the entangled ansatz captures.',
    paper: {
      cite: 'A variational eigenvalue solver on a photonic quantum processor by Peruzzo et al. (2014)',
      arxiv: '1304.3061',
    },
}

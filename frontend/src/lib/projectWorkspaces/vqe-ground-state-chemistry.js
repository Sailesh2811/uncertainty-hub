// Brief, guided code track and lab wiring for one project workspace.
// One module per project so /projects/:slug downloads only its own brief;
// see ../projectWorkspaces.js for the loader that maps slugs to these files.
//
// Convention shared with the Lab (components/projects/VQELab.jsx) and
// lib/quantum/h2Vqe.js: after the symmetry reduction the problem is one qubit,
// |0> is the Hartree-Fock determinant and |1> the double excitation;
// H = gI I + gZ Z + gX X with gI = (a + b)/2, gZ = (a - b)/2, gX = K; and the
// ansatz is RY(theta)|0>, so E(theta) = gI + gZ cos(theta) + gX sin(theta).

// The starter code carries each missing line as a comment, so the checks read
// only the lines that will run.
const live = (code) => code.split('\n').filter((line) => !line.trim().startsWith('#')).join('\n')
const num = (stdout, re) => { const m = stdout.match(re); return m ? parseFloat(m[1]) : null }

// The STO-3G integrals, given to the student: writing Gaussian integral code is
// a different lesson. Everything built on top of them is theirs.
const INTEGRALS = `import numpy as np
from math import erf, exp, pi, sqrt

BOHR = 1.8897261254578281
ALPHA = np.array([3.425250914, 0.6239137298, 0.1688554040])   # STO-3G hydrogen 1s
COEF = np.array([0.1543289673, 0.5353281423, 0.4446345422])
D = COEF * (2 * ALPHA / pi) ** 0.75                            # normalised primitives

def boys0(t):
    """F0(t), the one special function every Gaussian integral needs."""
    return 1.0 if t < 1e-12 else 0.5 * sqrt(pi / t) * erf(sqrt(t))

def sto3g_integrals(R):
    """Overlap, kinetic, nuclear-attraction and two-electron integrals (bohr)."""
    pos = [0.0, R]
    S = np.zeros((2, 2)); T = np.zeros((2, 2)); V = np.zeros((2, 2))
    for i in range(2):
        for j in range(2):
            rab2 = (pos[i] - pos[j]) ** 2
            for p in range(3):
                for q in range(3):
                    a, b = ALPHA[p], ALPHA[q]
                    g = a + b
                    pre = D[p] * D[q]
                    k = exp(-a * b / g * rab2)
                    s = (pi / g) ** 1.5 * k
                    S[i, j] += pre * s
                    T[i, j] += pre * (a * b / g * (3 - 2 * a * b / g * rab2)) * s
                    P = (a * pos[i] + b * pos[j]) / g
                    for C in pos:
                        V[i, j] += pre * (-2 * pi / g * k * boys0(g * (P - C) ** 2))
    ERI = np.zeros((2, 2, 2, 2))
    for i in range(2):
        for j in range(2):
            for k_ in range(2):
                for l in range(2):
                    tot = 0.0
                    for p in range(3):
                        for q in range(3):
                            for r in range(3):
                                for s_ in range(3):
                                    a, b, c, d = ALPHA[p], ALPHA[q], ALPHA[r], ALPHA[s_]
                                    g1, g2 = a + b, c + d
                                    P = (a * pos[i] + b * pos[j]) / g1
                                    Q = (c * pos[k_] + d * pos[l]) / g2
                                    k1 = exp(-a * b / g1 * (pos[i] - pos[j]) ** 2)
                                    k2 = exp(-c * d / g2 * (pos[k_] - pos[l]) ** 2)
                                    t = g1 * g2 / (g1 + g2) * (P - Q) ** 2
                                    tot += (D[p] * D[q] * D[r] * D[s_] * 2 * pi ** 2.5
                                            / (g1 * g2 * sqrt(g1 + g2)) * k1 * k2 * boys0(t))
                    ERI[i, j, k_, l] = tot
    return S, T, V, ERI`

const TERMS_SOLUTION = `def h2_terms(angstrom):
    """The one-qubit Hamiltonian of H2 at this bond length."""
    R = angstrom * BOHR
    S, T, V, ERI = sto3g_integrals(R)
    s = S[0, 1]
    g = np.array([1, 1]) / sqrt(2 * (1 + s))      # bonding orbital
    u = np.array([1, -1]) / sqrt(2 * (1 - s))     # antibonding orbital
    h = T + V
    mo2 = lambda w, x, y, z: np.einsum("i,j,k,l,ijkl->", w, x, y, z, ERI)
    nuclear = 1.0 / R
    a = 2 * (g @ h @ g) + mo2(g, g, g, g) + nuclear    # both electrons bonding
    b = 2 * (u @ h @ u) + mo2(u, u, u, u) + nuclear    # both antibonding
    K = mo2(g, u, g, u)                                # the coupling
    return (a + b) / 2, (a - b) / 2, K                 # gI, gZ, gX`

const TERMS_GIVEN = `${INTEGRALS}

${TERMS_SOLUTION}

R_EQ = 0.7414                      # the measured bond length of H2, in angstrom
gI, gZ, gX = h2_terms(R_EQ)
EXACT = gI - np.hypot(gZ, gX)
HF = gI + gZ`

const ANSATZ_SOLUTION = `def ansatz(theta):
    """|psi(theta)> = RY(theta)|0> = cos(theta/2)|0> + sin(theta/2)|1>."""
    qc = QuantumCircuit(1)
    qc.ry(theta, 0)
    return qc

def pauli_expectation(theta, basis):
    """<Z> or <X>, each from its own circuit: X needs a Hadamard first."""
    qc = ansatz(theta)
    if basis == "X":
        qc.h(0)
    probs = Statevector(qc).probabilities()
    return float(probs[0] - probs[1])

def energy(theta):
    return gI + gZ * pauli_expectation(theta, "Z") + gX * pauli_expectation(theta, "X")

def parameter_shift(theta):
    """Exact for a single RY: the two shifted energies give the derivative."""
    return (energy(theta + pi / 2) - energy(theta - pi / 2)) / 2`

export default {
    slug: 'vqe-ground-state-chemistry',
    level: 'intermediate',
    levelLabel: 'Intermediate',
    tag: 'Chemistry',
    title: 'VQE for the Ground State of H₂ (Quantum Chemistry)',
    summary:
      'Compute the energy of a hydrogen molecule from its Gaussian integrals, turn it into a qubit Hamiltonian, and find its ground state the way a quantum computer has to: by preparing a trial state, measuring its energy, and letting a classical optimiser tune it. In a minimal basis H_2 reduces to one qubit with H = g_I I + g_Z Z + g_X X, and the variational principle guarantees that no trial state can score below the true ground energy. You will reach chemical accuracy with exact arithmetic, then do it again the way hardware must: two circuits per energy, a shot budget with an error bar, and a noisy device whose bias no number of shots removes.',
    estimate: '60 to 80 min',
    concepts: ['Molecular integrals', 'Qubit Hamiltonian', 'Variational principle', 'Parameter-shift gradients', 'Shot noise', 'Noise bias'],
    objectives: [
      'Build the one-qubit H_2 Hamiltonian from the STO-3G integrals, and say what g_I, g_Z and g_X mean.',
      'Explain why the exact ground energy is g_I - \\sqrt{g_Z^2 + g_X^2}, and why Hartree-Fock misses it by the correlation energy.',
      'Evaluate \\langle H\\rangle with the two circuits it takes, since Z and X cannot be measured together.',
      'Use the parameter-shift rule, which is exact for one \\text{RY}, and reach the ground state by gradient descent.',
      'Predict the standard error of an energy from the shot budget, and the shots needed for chemical accuracy.',
      'Show that depolarising and readout noise bias the energy up toward g_I, and that the best angle does not move.',
      'Trace the dissociation curve and explain why correlation grows as the bond stretches.',
    ],
    // `workbench` names the panel where the step is done, and the Guide shows a
    // button that opens it. Omit it for a step that is reading only.
    steps: [
      {
        title: 'From a molecule to a 2 by 2 matrix',
        workbench: 'lab',
        body:
          'Give each hydrogen atom one 1s function, approximated by three Gaussians (the STO-3G basis). The two molecular orbitals are their symmetric and antisymmetric combinations: the bonding orbital \\sigma_g \\propto (\\chi_A + \\chi_B) and the antibonding \\sigma_u \\propto (\\chi_A - \\chi_B). With two electrons and two orbitals there are only two closed-shell arrangements: both in \\sigma_g, which is the Hartree-Fock state, or both in \\sigma_u. Call their energies a and b, and call the matrix element that couples them K. In that basis the Hamiltonian is the 2 by 2 matrix [[a, K], [K, b]]. Everything in this project follows from those three numbers, and the Lab computes them from the integrals at whatever bond length you choose. At the measured bond length of H_2, 0.7414 Å, they give a = -1.116684, b = 0.462619 and K = 0.181289 Hartree.',
      },
      {
        title: 'The same matrix as a qubit Hamiltonian',
        workbench: 'lab',
        body:
          'Call the Hartree-Fock arrangement |0\\rangle and the double excitation |1\\rangle: one qubit, because there are only two states. Any 2 by 2 Hermitian matrix is a combination of the identity and the three Paulis, and this one has no imaginary part, so H = g_I I + g_Z Z + g_X X with g_I = (a + b)/2, g_Z = (a - b)/2 and g_X = K. At 0.7414 Å that is g_I = -0.328717, g_Z = -0.787967 and g_X = 0.181289. The eigenvalues of g_Z Z + g_X X are \\pm\\sqrt{g_Z^2 + g_X^2}, so the exact ground energy is E_0 = g_I - \\sqrt{g_Z^2 + g_X^2} = -1.137270 Ha. Hartree-Fock is the |0\\rangle state, worth g_I + g_Z = -1.116684 Ha. The difference, 20.6 mHa, is the correlation energy: the part of the answer that needs the two arrangements mixed. Chemical accuracy, the error a prediction must beat to be useful, is 1.6 mHa, so correlation is thirteen times too big to ignore.',
      },
      {
        title: 'The trial state and the variational principle',
        workbench: 'code',
        body:
          'VQE never diagonalises anything. It prepares a trial state, measures its energy, and trusts one fact: for any state, \\langle\\psi|H|\\psi\\rangle \\ge E_0, with equality only for the ground state. So driving the measured energy down can never overshoot. Here one rotation is enough: |\\psi(\\theta)\\rangle = \\text{RY}(\\theta)|0\\rangle = \\cos(\\theta/2)|0\\rangle + \\sin(\\theta/2)|1\\rangle. Since \\langle Z\\rangle = \\cos\\theta and \\langle X\\rangle = \\sin\\theta for that state, the energy is E(\\theta) = g_I + g_Z\\cos\\theta + g_X\\sin\\theta. That is a single sine wave in disguise: its lowest value is g_I - \\sqrt{g_Z^2 + g_X^2}, exactly E_0, reached at \\theta^* = \\arctan(g_X / g_Z) - \\pi = -0.2261. One angle is enough here because two determinants span the whole problem. A bigger molecule needs an ansatz that cannot reach every state, and then VQE stops at the best the ansatz can do.',
      },
      {
        title: 'One energy, two circuits',
        workbench: 'code',
        body:
          'A quantum computer cannot measure H directly. It measures qubits in the computational basis, so each Pauli term needs its own circuit: \\langle Z\\rangle by measuring the ansatz, and \\langle X\\rangle by applying a Hadamard first, which turns an X measurement into a Z measurement. The identity term is a constant and costs nothing. So one energy is two circuits, and a molecule with hundreds of Pauli terms needs hundreds of circuits per energy, grouped where terms commute. This is the cost that decides whether a VQE experiment is possible. Code step 2 builds both circuits and checks them against the closed form.',
      },
      {
        title: 'Gradients that are exact',
        workbench: 'lab',
        body:
          'Optimisers do better with a gradient, and here you can have one without any finite difference. The parameter-shift rule says that for a gate generated by a Pauli, \\partial_\\theta\\langle H\\rangle = [E(\\theta + \\pi/2) - E(\\theta - \\pi/2)]/2. For this ansatz that is not an approximation, it is an identity: substituting E(\\theta) = g_I + g_Z\\cos\\theta + g_X\\sin\\theta gives -g_Z\\sin\\theta + g_X\\cos\\theta, which is the derivative. Two extra energies, so four circuits, buy an exact slope. In the Lab, open Ansatz and read the parameter-shift value as you drag \\theta, then run the descent and watch it stop where the gradient is zero.',
      },
      {
        title: 'What a shot budget buys',
        workbench: 'lab',
        body:
          'A device does not return \\langle Z\\rangle, it returns +1 or -1 on each shot. With S shots split between the two bases, each Pauli average has variance (1 - \\langle P\\rangle^2)/(S/2), and the two add in quadrature weighted by their coefficients: \\sigma_E = \\sqrt{g_Z^2\\,\\text{var}\\langle Z\\rangle + g_X^2\\,\\text{var}\\langle X\\rangle}. At the optimum with 1,000 shots that is about 12 mHa, far above chemical accuracy. Getting to 1.6 mHa needs roughly sixty times as many shots, because the error falls only as one over the square root of the shots. This is why real VQE runs are measured in hours of device time, and why optimisers such as SPSA, which need only two energies per step whatever the number of parameters, are the usual choice. In the Lab, open Shots and noise and move the budget.',
      },
      {
        title: 'What noise does, and what it does not',
        workbench: 'lab',
        body:
          'Depolarising noise mixes the state with the maximally mixed one, which shrinks every Pauli expectation by the same factor. A readout error r flips each recorded bit, shrinking it by another (1 - 2r). Neither touches the identity term, so the measured energy is g_I + F(g_Z\\cos\\theta + g_X\\sin\\theta) with F the combined factor: it is pulled toward g_I, which lies above the ground state. With 5% depolarising and 2% readout, F = 0.95 	imes 0.96 = 0.912, and the best reachable energy is g_I + F(E_0 - g_I) = -1.0661 Ha, 71 mHa above exact. That is a bias, not noise: more shots shrink the error bar around the wrong number. What noise does not do here is move the best angle, because scaling both terms by the same factor cannot change where their sum is smallest. That is why error mitigation, which corrects the value, matters more than more shots.',
      },
      {
        title: 'Stretch the bond',
        workbench: 'lab',
        body:
          'Sweep the bond length and two curves appear: Hartree-Fock, which puts both electrons in the bonding orbital whatever the distance, and the exact energy. Near equilibrium they differ by 20.6 mHa. At 2.5 Å they differ by 233 mHa, because two far-apart hydrogen atoms should each keep one electron, and the single Hartree-Fock arrangement cannot describe that while the mixture can. This is where correlation stops being a correction and becomes the answer, and it is the regime quantum chemistry cares about. In this tiny basis the one-angle ansatz is exact everywhere, so VQE tracks the exact curve; that is a property of H_2 in a minimal basis, not a promise for larger molecules.',
      },
    ],
    codeTrack: [
      {
        title: 'From integrals to a qubit Hamiltonian',
        goal: 'Given the STO-3G integrals, build the two molecular orbitals, get the energies a and b and the coupling K, and turn them into the qubit Hamiltonian. Then read off the exact ground energy and the correlation energy.',
        hint: 'The bonding orbital is [1, 1] / sqrt(2*(1+S)) and the antibonding is [1, -1] / sqrt(2*(1-S)). The two-electron term of a closed shell is the Coulomb integral of that orbital with itself, and the coupling is mo2(g, u, g, u). Add 1/R for the nuclear repulsion.',
        code: `# Step 1: the molecule, from Gaussian integrals to one qubit
${INTEGRALS}

def h2_terms(angstrom):
    """Return (gI, gZ, gX) for H2 at this bond length."""
    R = angstrom * BOHR
    S, T, V, ERI = sto3g_integrals(R)
    s = S[0, 1]
    h = T + V
    mo2 = lambda w, x, y, z: np.einsum("i,j,k,l,ijkl->", w, x, y, z, ERI)
    # TODO: build the bonding orbital g and the antibonding orbital u,
    #       then a = 2*(g @ h @ g) + mo2(g,g,g,g) + 1/R, the same for b with u,
    #       and K = mo2(g, u, g, u). Return (a+b)/2, (a-b)/2, K.
    return 0.0, 0.0, 0.0

R_EQ = 0.7414
gI, gZ, gX = h2_terms(R_EQ)
exact = gI - np.hypot(gZ, gX)
hf = gI + gZ
print(f"gI = {gI:.6f}, gZ = {gZ:.6f}, gX = {gX:.6f}")
print(f"Hartree-Fock = {hf:.6f} Ha")
print(f"exact ground = {exact:.6f} Ha")
print(f"correlation = {(hf - exact) * 1000:.3f} mHa")
`,
        solution: `# Step 1: the molecule, from Gaussian integrals to one qubit
${INTEGRALS}

${TERMS_SOLUTION}

R_EQ = 0.7414
gI, gZ, gX = h2_terms(R_EQ)
exact = gI - np.hypot(gZ, gX)
hf = gI + gZ
print(f"gI = {gI:.6f}, gZ = {gZ:.6f}, gX = {gX:.6f}")
print(f"Hartree-Fock = {hf:.6f} Ha")
print(f"exact ground = {exact:.6f} Ha")
print(f"correlation = {(hf - exact) * 1000:.3f} mHa")
`,
        validate: ({ stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          const gI = num(stdout, /gI = (-?[\d.]+)/)
          const gZ = num(stdout, /gZ = (-?[\d.]+)/)
          const gX = num(stdout, /gX = (-?[\d.]+)/)
          if (gI === null || Math.abs(gI + 0.328717) > 2e-4) return { pass: false, message: `gI is ${gI}; it should be -0.328717. Remember the nuclear repulsion 1/R in both a and b.` }
          if (gZ === null || Math.abs(gZ + 0.787967) > 2e-4) return { pass: false, message: `gZ is ${gZ}; it should be -0.787967, which is (a - b)/2.` }
          if (gX === null || Math.abs(gX - 0.181289) > 2e-4) {
            const hint = gX !== null && Math.abs(gX - 0.663471) < 0.05 ? ' That looks like mo2(g, g, u, u); the coupling is mo2(g, u, g, u).' : ''
            return { pass: false, message: `gX is ${gX}; it should be 0.181289.${hint}` }
          }
          const corr = num(stdout, /correlation = ([\d.]+) mHa/)
          if (corr === null || Math.abs(corr - 20.586) > 0.05) return { pass: false, message: 'The correlation energy should be 20.586 mHa: Hartree-Fock minus the exact ground energy.' }
          return { pass: true, message: 'The molecule is one qubit now: exact ground -1.137270 Ha, and 20.586 mHa of correlation for VQE to recover. Next, measure it.' }
        },
      },
      {
        title: 'One energy, two circuits',
        goal: 'Write the ansatz, measure each Pauli term in its own circuit, and assemble the energy. Check it against the closed form, and check that the parameter-shift gradient matches the derivative.',
        hint: 'Measuring X means applying H before the measurement. With Statevector, the expectation is probs[0] - probs[1]. The closed form is gI + gZ*cos(theta) + gX*sin(theta), and the derivative is -gZ*sin(theta) + gX*cos(theta).',
        code: `# Step 2: the ansatz, the two measurement circuits, and an exact gradient
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector
${TERMS_GIVEN}

def ansatz(theta):
    """|psi(theta)> = RY(theta)|0>."""
    qc = QuantumCircuit(1)
    # TODO: one RY rotation
    return qc

def pauli_expectation(theta, basis):
    """<Z> or <X> of the ansatz, each from its own circuit."""
    qc = ansatz(theta)
    # TODO: for the X term, rotate with a Hadamard before measuring
    probs = Statevector(qc).probabilities()
    return float(probs[0] - probs[1])

def energy(theta):
    # TODO: gI + gZ<Z> + gX<X>
    return 0.0

def parameter_shift(theta):
    # TODO: [E(theta + pi/2) - E(theta - pi/2)] / 2
    return 0.0

closed = lambda t: gI + gZ * np.cos(t) + gX * np.sin(t)
derivative = lambda t: -gZ * np.sin(t) + gX * np.cos(t)
print(f"E(0) = {energy(0.0):.6f} Ha, Hartree-Fock = {HF:.6f} Ha")
for t in (-0.6, 0.0, 0.4):
    print(f"theta={t:+.2f}: circuits {energy(t):.6f}, closed form {closed(t):.6f}, "
          f"shift {parameter_shift(t):+.6f}, derivative {derivative(t):+.6f}")
print(f"E at the exact minimum = {energy(-0.226089):.6f} Ha (exact {EXACT:.6f})")
`,
        solution: `# Step 2: the ansatz, the two measurement circuits, and an exact gradient
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector
${TERMS_GIVEN}

${ANSATZ_SOLUTION}

closed = lambda t: gI + gZ * np.cos(t) + gX * np.sin(t)
derivative = lambda t: -gZ * np.sin(t) + gX * np.cos(t)
print(f"E(0) = {energy(0.0):.6f} Ha, Hartree-Fock = {HF:.6f} Ha")
for t in (-0.6, 0.0, 0.4):
    print(f"theta={t:+.2f}: circuits {energy(t):.6f}, closed form {closed(t):.6f}, "
          f"shift {parameter_shift(t):+.6f}, derivative {derivative(t):+.6f}")
print(f"E at the exact minimum = {energy(-0.226089):.6f} Ha (exact {EXACT:.6f})")
`,
        validate: ({ code: source, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          const code = live(source)
          if (!/\.ry\s*\(/.test(code)) return { pass: false, message: 'The ansatz needs the rotation: qc.ry(theta, 0).' }
          if (!/\.h\s*\(/.test(code)) return { pass: false, message: 'The X term needs a Hadamard before the measurement.' }
          const e0 = num(stdout, /E\(0\) = (-?[\d.]+)/)
          if (e0 === null || Math.abs(e0 + 1.116684) > 1e-4) return { pass: false, message: `E(0) is ${e0}; at theta = 0 the state is |0>, so the energy should be the Hartree-Fock value -1.116684.` }
          const rows = [...stdout.matchAll(/theta=([-+][\d.]+): circuits (-?[\d.]+), closed form (-?[\d.]+), shift ([-+][\d.]+), derivative ([-+][\d.]+)/g)]
          if (rows.length < 3) return { pass: false, message: 'Print the three comparison rows.' }
          for (const r of rows) {
            if (Math.abs(parseFloat(r[2]) - parseFloat(r[3])) > 1e-6) return { pass: false, message: `At theta = ${r[1]} the circuits give ${r[2]} but the closed form gives ${r[3]}. Check the basis change for X.` }
            if (Math.abs(parseFloat(r[4]) - parseFloat(r[5])) > 1e-6) return { pass: false, message: `At theta = ${r[1]} the parameter shift gives ${r[4]} but the derivative is ${r[5]}. The shift is plus and minus pi/2, divided by 2.` }
          }
          const emin = num(stdout, /E at the exact minimum = (-?[\d.]+)/)
          if (emin === null || Math.abs(emin + 1.137270) > 1e-5) return { pass: false, message: 'At the optimal angle the energy should be the exact ground state, -1.137270 Ha.' }
          return { pass: true, message: 'Two circuits give the same energy as the closed form, and the parameter shift is exact to the last digit. Now optimise.' }
        },
      },
      {
        title: 'Two optimisers, and what they cost',
        goal: 'Reach the ground state twice: once with gradient descent using parameter-shift gradients, once with COBYLA, which uses no gradient. Report the energy, the angle and how many circuits each needed.',
        hint: 'One energy is 2 circuits and one parameter-shift gradient is 4. Count evaluations as you go, or read res.nfev from COBYLA. Start both at theta = 0.',
        code: `# Step 3: the hybrid loop, with and without gradients
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector
from scipy.optimize import minimize
${TERMS_GIVEN}

${ANSATZ_SOLUTION}

def descend(theta0, rate=0.4, steps=80, tol=1e-9):
    """Gradient descent on parameter-shift gradients. Return (theta, energies, circuits)."""
    # TODO: step theta against the gradient, keep the energy each step, and
    #       count circuits: 2 per energy, 4 per gradient
    return theta0, [energy(theta0)], 0

theta_gd, trace, circuits_gd = descend(0.0)
res = minimize(lambda x: energy(x[0]), x0=[0.0], method="COBYLA", options={"maxiter": 200})
print(f"descent: E = {energy(theta_gd):.6f} Ha, theta = {theta_gd:+.4f}, "
      f"{len(trace) - 1} steps, {circuits_gd} circuits")
print(f"COBYLA:  E = {res.fun:.6f} Ha, theta = {res.x[0]:+.4f}, "
      f"{res.nfev} energies, {2 * res.nfev} circuits")
print(f"exact:   E = {EXACT:.6f} Ha, error {abs(energy(theta_gd) - EXACT) * 1000:.4f} mHa")
`,
        solution: `# Step 3: the hybrid loop, with and without gradients
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector
from scipy.optimize import minimize
${TERMS_GIVEN}

${ANSATZ_SOLUTION}

def descend(theta0, rate=0.4, steps=80, tol=1e-9):
    """Gradient descent on parameter-shift gradients. Return (theta, energies, circuits)."""
    theta = theta0
    trace = [energy(theta)]
    circuits = 2
    for _ in range(steps):
        grad = parameter_shift(theta)
        circuits += 4
        if abs(grad) < tol:
            break
        theta -= rate * grad
        trace.append(energy(theta))
        circuits += 2
    return theta, trace, circuits

theta_gd, trace, circuits_gd = descend(0.0)
res = minimize(lambda x: energy(x[0]), x0=[0.0], method="COBYLA", options={"maxiter": 200})
print(f"descent: E = {energy(theta_gd):.6f} Ha, theta = {theta_gd:+.4f}, "
      f"{len(trace) - 1} steps, {circuits_gd} circuits")
print(f"COBYLA:  E = {res.fun:.6f} Ha, theta = {res.x[0]:+.4f}, "
      f"{res.nfev} energies, {2 * res.nfev} circuits")
print(f"exact:   E = {EXACT:.6f} Ha, error {abs(energy(theta_gd) - EXACT) * 1000:.4f} mHa")
`,
        validate: ({ stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          const gd = stdout.match(/descent: E = (-?[\d.]+) Ha, theta = ([-+][\d.]+), (\d+) steps, (\d+) circuits/)
          if (!gd) return { pass: false, message: 'Print the descent line: energy, angle, steps and circuits.' }
          if (Math.abs(parseFloat(gd[1]) + 1.137270) > 1e-5) return { pass: false, message: `Descent reached ${gd[1]} Ha, not -1.137270. Step against the gradient: theta -= rate * grad.` }
          if (Math.abs(parseFloat(gd[2]) + 0.2261) > 2e-3) return { pass: false, message: `Descent ended at theta = ${gd[2]}; the minimum is at -0.2261.` }
          if (Number(gd[3]) < 2) return { pass: false, message: 'Descent should take several steps from theta = 0.' }
          if (Number(gd[4]) < 6 * Number(gd[3])) return { pass: false, message: 'Count the circuits: 2 per energy and 4 per parameter-shift gradient.' }
          const cob = stdout.match(/COBYLA: {2}E = (-?[\d.]+) Ha, theta = ([-+][\d.]+), (\d+) energies/)
          if (!cob || Math.abs(parseFloat(cob[1]) + 1.137270) > 1e-4) return { pass: false, message: 'COBYLA should also reach -1.137270 Ha.' }
          const err = num(stdout, /error ([\d.]+) mHa/)
          if (err === null || err > 1.6) return { pass: false, message: 'The descent should finish inside chemical accuracy, 1.6 mHa.' }
          return { pass: true, message: `Both reach the ground state: descent in ${gd[3]} steps and ${gd[4]} circuits, COBYLA in ${cob[3]} energies. Next, pay for those energies in shots.` }
        },
      },
      {
        title: 'Pay for the energy in shots',
        goal: 'Estimate the energy from sampled measurements on Aer, splitting the shots between the two bases. Compare the spread over repeats with the predicted standard error, and chart how the error falls with the budget.',
        hint: 'Add a measurement, run with shots, and turn counts into an expectation: (counts["0"] - counts["1"]) / shots. The prediction is sqrt(gZ**2 * (1 - z**2) / half + gX**2 * (1 - x**2) / half) with half = shots // 2.',
        code: `# Step 4: shot noise
import itertools
import matplotlib.pyplot as plt
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector
from qiskit_aer import AerSimulator
${TERMS_GIVEN}

THETA = -0.226089          # the optimum from step 3
SIM = AerSimulator()
SEEDS = itertools.count(1)   # a fresh seed per run: repeatable, but not identical

def sampled_pauli(theta, basis, shots):
    """<P> from real counts: +1 for outcome 0, -1 for outcome 1."""
    qc = QuantumCircuit(1, 1)
    qc.ry(theta, 0)
    if basis == "X":
        qc.h(0)
    qc.measure(0, 0)
    counts = SIM.run(qc, shots=shots, seed_simulator=next(SEEDS)).result().get_counts()
    return (counts.get("0", 0) - counts.get("1", 0)) / shots

def sampled_energy(theta, shots):
    """One energy estimate, with the shots split between the two bases."""
    # TODO: half the shots each for Z and X, then gI + gZ<Z> + gX<X>
    return 0.0

def predicted_stderr(theta, shots):
    """The standard error the shot budget implies."""
    # TODO: z = cos(theta), x = sin(theta); each variance is (1 - <P>^2) / (shots // 2)
    return 0.0

print(f"exact energy at this angle: {EXACT:.6f} Ha")
budgets, spreads, predictions = [], [], []
for shots in (200, 2000, 20000):
    draws = np.array([sampled_energy(THETA, shots) for _ in range(40)])
    budgets.append(shots); spreads.append(draws.std()); predictions.append(predicted_stderr(THETA, shots))
    print(f"{shots:6d} shots: mean {draws.mean():+.5f} Ha, spread {draws.std() * 1000:6.2f} mHa, "
          f"predicted {predicted_stderr(THETA, shots) * 1000:6.2f} mHa")

# TODO: plot the measured spread and the prediction against the shot budget
# plt.loglog(budgets, np.array(spreads) * 1000, "o-", label="measured spread")
# plt.loglog(budgets, np.array(predictions) * 1000, "s--", label="predicted")
# plt.axhline(1.6, color="gray", ls=":", label="chemical accuracy")
# plt.xlabel("shots per energy"); plt.ylabel("error (mHa)"); plt.legend()
`,
        solution: `# Step 4: shot noise
import itertools
import matplotlib.pyplot as plt
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector
from qiskit_aer import AerSimulator
${TERMS_GIVEN}

THETA = -0.226089          # the optimum from step 3
SIM = AerSimulator()
SEEDS = itertools.count(1)   # a fresh seed per run: repeatable, but not identical

def sampled_pauli(theta, basis, shots):
    """<P> from real counts: +1 for outcome 0, -1 for outcome 1."""
    qc = QuantumCircuit(1, 1)
    qc.ry(theta, 0)
    if basis == "X":
        qc.h(0)
    qc.measure(0, 0)
    counts = SIM.run(qc, shots=shots, seed_simulator=next(SEEDS)).result().get_counts()
    return (counts.get("0", 0) - counts.get("1", 0)) / shots

def sampled_energy(theta, shots):
    """One energy estimate, with the shots split between the two bases."""
    half = shots // 2
    return gI + gZ * sampled_pauli(theta, "Z", half) + gX * sampled_pauli(theta, "X", half)

def predicted_stderr(theta, shots):
    """The standard error the shot budget implies."""
    half = shots // 2
    z, x = np.cos(theta), np.sin(theta)
    return float(np.sqrt(gZ ** 2 * (1 - z ** 2) / half + gX ** 2 * (1 - x ** 2) / half))

print(f"exact energy at this angle: {EXACT:.6f} Ha")
budgets, spreads, predictions = [], [], []
for shots in (200, 2000, 20000):
    draws = np.array([sampled_energy(THETA, shots) for _ in range(40)])
    budgets.append(shots); spreads.append(draws.std()); predictions.append(predicted_stderr(THETA, shots))
    print(f"{shots:6d} shots: mean {draws.mean():+.5f} Ha, spread {draws.std() * 1000:6.2f} mHa, "
          f"predicted {predicted_stderr(THETA, shots) * 1000:6.2f} mHa")

plt.loglog(budgets, np.array(spreads) * 1000, "o-", label="measured spread")
plt.loglog(budgets, np.array(predictions) * 1000, "s--", label="predicted")
plt.axhline(1.6, color="gray", ls=":", label="chemical accuracy")
plt.xlabel("shots per energy"); plt.ylabel("error (mHa)"); plt.legend()
plt.title("VQE energy error against shot budget")
`,
        validate: ({ code: source, stdout, stderr, imageCount }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          const code = live(source)
          const rows = [...stdout.matchAll(/(\d+) shots: mean ([-+][\d.]+) Ha, spread\s+([\d.]+) mHa, predicted\s+([\d.]+) mHa/g)]
          if (rows.length < 3) return { pass: false, message: 'Print one line per shot budget: mean, measured spread and prediction.' }
          for (const r of rows) {
            if (Math.abs(parseFloat(r[2]) + 1.13727) > 0.02) return { pass: false, message: `At ${r[1]} shots the mean is ${r[2]}, too far from -1.13727. Check that each basis gets half the shots.` }
            const ratio = parseFloat(r[3]) / parseFloat(r[4])
            if (!(ratio > 0.6 && ratio < 1.6)) return { pass: false, message: `At ${r[1]} shots the measured spread (${r[3]} mHa) and the prediction (${r[4]} mHa) disagree. Check the variance formula.` }
          }
          const first = parseFloat(rows[0][4]); const last = parseFloat(rows[2][4])
          if (!(first / last > 7)) return { pass: false, message: 'A hundred times the shots should cut the predicted error by about ten.' }
          if (!/loglog|plot/.test(code) || !imageCount) return { pass: false, message: 'Chart the error against the shot budget.' }
          return { pass: true, message: `Shot noise follows the prediction: ${rows[0][3]} mHa at ${rows[0][1]} shots down to ${rows[2][3]} mHa at ${rows[2][1]}. Last step: a noisy device.` }
        },
      },
      {
        title: 'Noise, bias, and the dissociation curve',
        goal: 'Run the same estimate on a noisy simulator, show that the error is a bias no shot budget removes, and then trace the dissociation curve to see correlation grow as the bond stretches.',
        hint: 'Build a NoiseModel with depolarizing_error(0.05, 1) on "ry" and a ReadoutError. The predicted factor is F = (1 - 0.05) * (1 - 2*0.02), and the biased energy is gI + F*(E - gI). For the curve, call h2_terms at each bond length.',
        code: `# Step 5: a noisy device, and the shape of the molecule
import matplotlib.pyplot as plt
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator
from qiskit_aer.noise import NoiseModel, depolarizing_error, ReadoutError
${TERMS_GIVEN}

THETA = -0.226089
DEPOL, READOUT = 0.05, 0.02

noise = NoiseModel()
# on the rotation only, so both circuits carry exactly one noisy gate and
# the two Pauli terms are damped by the same factor
noise.add_all_qubit_quantum_error(depolarizing_error(DEPOL, 1), ["ry"])
noise.add_all_qubit_readout_error(ReadoutError([[1 - READOUT, READOUT], [READOUT, 1 - READOUT]]))
NOISY = AerSimulator(noise_model=noise, seed_simulator=3)

def measured_energy(theta, shots, sim):
    total = gI
    for basis, coeff in (("Z", gZ), ("X", gX)):
        qc = QuantumCircuit(1, 1)
        qc.ry(theta, 0)
        if basis == "X":
            qc.h(0)
        qc.measure(0, 0)
        counts = sim.run(qc, shots=shots // 2).result().get_counts()
        total += coeff * (counts.get("0", 0) - counts.get("1", 0)) / (shots // 2)
    return total

for shots in (2000, 50000):
    print(f"noisy, {shots:5d} shots: {measured_energy(THETA, shots, NOISY):+.5f} Ha")
# TODO: predict the biased energy: F = (1 - DEPOL) * (1 - 2 * READOUT),
#       then gI + F * (EXACT - gI)
predicted = 0.0
print(f"predicted with F: {predicted:+.5f} Ha, bias {(predicted - EXACT) * 1000:.1f} mHa")

# TODO: the dissociation curve: for each R in np.arange(0.3, 2.55, 0.1),
#       get (gI, gZ, gX) and append the Hartree-Fock and exact energies
lengths, hf_curve, exact_curve = [], [], []
for R in np.arange(0.3, 2.55, 0.1):
    pass

if lengths:
    print(f"at 2.5 A: Hartree-Fock {hf_curve[-1]:+.5f}, exact {exact_curve[-1]:+.5f}, "
          f"correlation {(hf_curve[-1] - exact_curve[-1]) * 1000:.1f} mHa")
    plt.plot(lengths, hf_curve, "--", label="Hartree-Fock")
    plt.plot(lengths, exact_curve, label="exact (and VQE)")
    plt.xlabel("bond length (A)"); plt.ylabel("energy (Ha)"); plt.legend()
    plt.title("H2 dissociation curve")
`,
        solution: `# Step 5: a noisy device, and the shape of the molecule
import matplotlib.pyplot as plt
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator
from qiskit_aer.noise import NoiseModel, depolarizing_error, ReadoutError
${TERMS_GIVEN}

THETA = -0.226089
DEPOL, READOUT = 0.05, 0.02

noise = NoiseModel()
# on the rotation only, so both circuits carry exactly one noisy gate and
# the two Pauli terms are damped by the same factor
noise.add_all_qubit_quantum_error(depolarizing_error(DEPOL, 1), ["ry"])
noise.add_all_qubit_readout_error(ReadoutError([[1 - READOUT, READOUT], [READOUT, 1 - READOUT]]))
NOISY = AerSimulator(noise_model=noise, seed_simulator=3)

def measured_energy(theta, shots, sim):
    total = gI
    for basis, coeff in (("Z", gZ), ("X", gX)):
        qc = QuantumCircuit(1, 1)
        qc.ry(theta, 0)
        if basis == "X":
            qc.h(0)
        qc.measure(0, 0)
        counts = sim.run(qc, shots=shots // 2).result().get_counts()
        total += coeff * (counts.get("0", 0) - counts.get("1", 0)) / (shots // 2)
    return total

for shots in (2000, 50000):
    print(f"noisy, {shots:5d} shots: {measured_energy(THETA, shots, NOISY):+.5f} Ha")
F = (1 - DEPOL) * (1 - 2 * READOUT)
predicted = gI + F * (EXACT - gI)
print(f"predicted with F: {predicted:+.5f} Ha, bias {(predicted - EXACT) * 1000:.1f} mHa")

lengths, hf_curve, exact_curve = [], [], []
for R in np.arange(0.3, 2.55, 0.1):
    i, z, x = h2_terms(float(R))
    lengths.append(float(R))
    hf_curve.append(i + z)
    exact_curve.append(i - np.hypot(z, x))

if lengths:
    print(f"at 2.5 A: Hartree-Fock {hf_curve[-1]:+.5f}, exact {exact_curve[-1]:+.5f}, "
          f"correlation {(hf_curve[-1] - exact_curve[-1]) * 1000:.1f} mHa")
    plt.plot(lengths, hf_curve, "--", label="Hartree-Fock")
    plt.plot(lengths, exact_curve, label="exact (and VQE)")
    plt.xlabel("bond length (A)"); plt.ylabel("energy (Ha)"); plt.legend()
    plt.title("H2 dissociation curve")
`,
        validate: ({ stdout, stderr, imageCount }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          const runs = [...stdout.matchAll(/noisy,\s*(\d+) shots: ([-+][\d.]+) Ha/g)].map((m) => ({ shots: +m[1], e: parseFloat(m[2]) }))
          if (runs.length < 2) return { pass: false, message: 'Print the noisy energy at both shot budgets.' }
          if (!runs.every((r) => r.e > -1.13)) return { pass: false, message: 'The noisy energy should sit clearly above the exact -1.13727: check that the noise model is attached.' }
          const pred = num(stdout, /predicted with F: ([-+][\d.]+) Ha/)
          if (pred === null || Math.abs(pred + 1.0661) > 5e-3) return { pass: false, message: 'The prediction should be gI + F(E - gI) with F = (1 - 0.05) * (1 - 2 * 0.02) = 0.912, which is about -1.0661 Ha.' }
          const bias = num(stdout, /bias ([\d.]+) mHa/)
          if (bias === null || bias < 50) return { pass: false, message: 'Report the bias in mHa: the predicted energy minus the exact one.' }
          if (Math.abs(runs[1].e - pred) > 0.02) return { pass: false, message: `At ${runs[1].shots} shots the measured ${runs[1].e} should be close to the predicted ${pred}: a bias does not average away.` }
          const far = stdout.match(/at 2\.5 A: Hartree-Fock ([-+][\d.]+), exact ([-+][\d.]+), correlation ([\d.]+) mHa/)
          if (!far) return { pass: false, message: 'Build the dissociation curve and print the values at 2.5 angstrom.' }
          if (parseFloat(far[3]) < 150) return { pass: false, message: `The correlation energy at 2.5 A is ${far[3]} mHa; it should be over 200. Check that the curve uses h2_terms at each R.` }
          if (!imageCount) return { pass: false, message: 'Chart the two curves.' }
          return { pass: true, message: `Project done. Noise biases the energy to about ${runs[1].e} Ha whatever the shots, and at 2.5 A correlation has grown to ${far[3]} mHa, ten times its value at equilibrium.` }
        },
      },
    ],
    challenges: [
      'Work out how many shots chemical accuracy needs at the optimum, then check it: the predicted error is about 12 mHa at 1,000 shots, and the error falls as one over the square root of the budget.',
      'Split the shots unevenly between the Z and X circuits. Since g_Z is four times g_X, the best split is not 50/50. Minimise the total variance and see how much you save.',
      'Repeat the noisy run at several depolarising rates and check the predicted factor F each time by fitting the measured energy to g_I + F(E - g_I).',
      'Give the optimiser only sampled energies at 500 shots and watch COBYLA struggle, then try SPSA, which is built for noisy evaluations.',
      'Take the two-qubit H_2 Hamiltonian (the II, IZ, ZI, ZZ, XX and YY terms before the symmetry reduction) and check that its ground energy matches the one-qubit answer.',
    ],
    expectedOutput:
      'Step 1 prints g_I = -0.328717, g_Z = -0.787967, g_X = 0.181289, a Hartree-Fock energy of -1.116684 Ha, an exact ground energy of -1.137270 Ha and 20.586 mHa of correlation. Step 2 prints E(0) equal to the Hartree-Fock value, three rows where the two circuits, the closed form, the parameter shift and the derivative agree to six decimals, and -1.137270 Ha at the optimal angle. Step 3 reaches -1.137270 Ha both ways: descent in 49 steps and 300 circuits, COBYLA in 24 energies and 48 circuits. Step 4 prints predicted errors of 24.98, 7.90 and 2.50 mHa at 200, 2,000 and 20,000 shots, with measured spreads of about 22, 8 and 2 mHa beside them, and charts both against the 1.6 mHa line. Step 5 prints noisy energies of about -1.056 and -1.063 Ha at the two budgets against a prediction of -1.0661 Ha, a bias of 71 mHa, and a correlation energy at 2.5 Å of 233 mHa, eleven times the value at equilibrium.',
    paper: {
      cite: 'A variational eigenvalue solver on a photonic quantum processor by Peruzzo et al. (2014)',
      arxiv: '1304.3061',
    },
}

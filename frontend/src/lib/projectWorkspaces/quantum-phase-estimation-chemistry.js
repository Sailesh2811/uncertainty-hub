// Brief, guided code track and lab wiring for one project workspace.
// One module per project so /projects/:slug downloads only its own brief —
// see ../projectWorkspaces.js for the loader that maps slugs to these files.
//
// Conventions, shared with lib/quantum/qpeChemistry.js and the lab:
//   H = gI I + gZ Z + gX X (one qubit, |0> = Hartree-Fock), U = exp(-i H tau);
//   phi = (-E tau / 2 pi) mod 1; counting qubit j controls U^(2^j); the
//   register reads k little-endian and phi_hat = k / 2^n; the reported energy
//   unwraps phi_hat into [-1/2, 1/2), so the window is [-pi/tau, pi/tau);
//   tau = pi / (1.05 * (|gI| + |gZ| + |gX|)), chosen from a bound and never
//   from the answer.

// Validators inspect only the lines the student actually runs. Every starter
// carries the missing code as comments, so a regex over the raw source matches
// the hint and the step passes before anything is written.
const live = (code) => code.split('\n').filter((line) => !line.trim().startsWith('#')).join('\n')
const num = (stdout, re) => {
  const m = stdout.match(re)
  return m ? Number(m[1]) : null
}

// Shared Python, built from one set of constants so the five steps agree.
// The coefficients are the VQE project's, from the same STO-3G integrals.
const MOLECULE = `import numpy as np
from scipy.linalg import expm

# H2 in a minimal basis, reduced to one qubit (|0> = Hartree-Fock).
# Coefficients from the molecular integrals, as in the VQE project.
BONDS = {
    0.7414: (-0.3287170365, -0.7879673507, 0.1812888076),
    2.5:    (-0.6486742026, -0.0542693975, 0.2822100461),
}
I2 = np.eye(2)
Z = np.diag([1.0, -1.0])
X = np.array([[0.0, 1.0], [1.0, 0.0]])


def hamiltonian(R):
    gI, gZ, gX = BONDS[R]
    return gI * I2 + gZ * Z + gX * X, (gI, gZ, gX)
`

const WINDOW = `

def safe_tau(g):
    """Evolution time that fits [-bound, bound) into one period of the phase."""
    bound = sum(abs(c) for c in g)
    return np.pi / (1.05 * bound)


def phase_of(E, tau):
    """U = exp(-i H tau) turns energy E into the phase (-E tau / 2 pi) mod 1."""
    return (-E * tau / (2 * np.pi)) % 1.0


def energy_of(phi_hat, tau):
    """Read a phase back as an energy in the window [-pi/tau, pi/tau)."""
    if phi_hat >= 0.5:
        phi_hat -= 1.0
    return -2 * np.pi * phi_hat / tau
`

const CIRCUIT = `
from qiskit import QuantumCircuit, transpile
from qiskit.circuit.library import UnitaryGate
from qiskit.quantum_info import Statevector


def controlled_power(H, tau, j):
    """Controlled U^(2^j), with U = exp(-i H tau). Keeps the identity term."""
    return UnitaryGate(expm(-1j * H * tau * 2 ** j), label=f"U^{2 ** j}").control()


def iqft(qc, n):
    for q in range(n // 2):
        qc.swap(q, n - q - 1)
    for j in range(n):
        for k in range(j):
            qc.cp(-np.pi / 2 ** (j - k), k, j)
        qc.h(j)


def qpe_circuit(H, tau, n, prep_angle=0.0, measure=False):
    """n counting qubits, then the molecule's qubit, which starts in RY(angle)|0>."""
    qc = QuantumCircuit(n + 1, n)
    qc.h(range(n))
    if prep_angle:
        qc.ry(prep_angle, n)
    for j in range(n):
        qc.append(controlled_power(H, tau, j), [j, n])
    iqft(qc, n)
    if measure:
        qc.measure(range(n), range(n))
    return qc


def counting_probabilities(qc, n):
    """Marginal over the counting register, the low n bits of the index."""
    probs = np.zeros(2 ** n)
    for index, p in enumerate(Statevector(qc).probabilities()):
        probs[index & (2 ** n - 1)] += p
    return probs
`

export default {
  slug: 'quantum-phase-estimation-chemistry',
  level: 'intermediate',
  levelLabel: 'Intermediate',
  tag: 'Phase Estimation',
  title: 'Quantum Phase Estimation as a Building Block for Chemistry Energies',
  summary:
    'An energy is a frequency. Evolve a molecule for a time \\tau and each energy eigenstate picks up the phase e^{-iE\\tau}, so reading that phase reads the energy. Quantum phase estimation (QPE) is the circuit that reads it: a register of n counting qubits, controlled powers of U = e^{-iH\\tau} that kick the phase back onto them, and an inverse quantum Fourier transform that turns the phase into a binary number you can measure. You will run it on the real Hamiltonian of the hydrogen molecule, the same one the VQE project uses, and meet the three things that decide whether it works. The phase only exists modulo 1, so \\tau has to be chosen from a bound on the energy before you know it. Each counting qubit halves the width of an energy bin, so chemical accuracy costs a definite number of qubits. And the register reports whichever eigenstate the input happened to contain, so a poor starting state gives a wrong answer some fraction of the time however many qubits you spend. Then you count the circuit, and see why QPE is the fault-tolerant method rather than the near-term one.',
  estimate: '65 to 85 min',
  concepts: ['Eigenphase and energy', 'Phase kickback', 'Controlled powers of U', 'Inverse QFT', 'Energy window and aliasing', 'State preparation', 'Circuit depth and noise'],
  objectives: [
    'Turn an energy into a phase with U = e^{-iH\\tau}, and choose \\tau from a bound on the spectrum so no two energies share a phase.',
    'Build a controlled power of U without losing the identity term, and check the one-qubit kickback against \\cos^2(\\pi 2^j \\varphi).',
    'Assemble the full QPE circuit and read the ground energy of H₂ from the most likely outcome.',
    'Work out how many counting qubits chemical accuracy needs, and why that is a bound on the bin and not a promise about every run.',
    'Show that the chance of reading the ground energy is capped by the input state’s overlap with the ground state.',
    'Count the CNOTs with and without computing U^{2^j} classically, and measure what depolarising noise does to the answer against an Aer run.',
  ],
  steps: [
    {
      title: 'An energy is a phase',
      workbench: 'lab',
      body:
        'If H|u\\rangle = E|u\\rangle, then U = e^{-iH\\tau} gives U|u\\rangle = e^{-iE\\tau}|u\\rangle. Write that as e^{2\\pi i\\varphi} and \\varphi = -E\\tau/2\\pi \\bmod 1. A phase on its own is invisible, since multiplying a state by e^{2\\pi i\\varphi} changes no measurement. QPE makes it visible by putting it on a branch of a superposition, where it becomes a relative phase. For H₂ in a minimal basis the problem is one qubit, H = g_I I + g_Z Z + g_X X with |0\\rangle the Hartree-Fock state, and at 0.7414 Å its eigenvalues are E_0 = -1.137270 and E_1 = 0.479836 Ha. Open the Molecule module and move the bond length: the coefficients, and both energies, are computed from the molecule’s integrals.',
    },
    {
      title: 'Choose the window before you know the answer',
      workbench: 'code',
      body:
        'Because \\varphi only exists modulo 1, the energies QPE can report fill a window 2\\pi/\\tau wide, here [-\\pi/\\tau, \\pi/\\tau). Two energies further apart than that land on the same phase and cannot be told apart: that is aliasing. You cannot pick \\tau by diagonalising H, because then you would not need QPE. Instead use a bound that costs nothing: every eigenvalue satisfies |E| \\leq |g_I| + |g_Z| + |g_X|, the sum of the Pauli weights. At equilibrium that is 1.298 Ha, so \\tau = \\pi/(1.05 \\times 1.298) = 2.3051 with a 5% margin, and the ground state sits at \\varphi = 0.417233. Halve the window in the Precision module at 0.5 Å and watch the excited state wrap round.',
    },
    {
      title: 'Kickback, and the term you must not drop',
      workbench: 'code',
      body:
        'Put a control qubit in |+\\rangle, the molecule in an eigenstate, and apply controlled-U. The branch where the control is 1 picks up e^{2\\pi i\\varphi}, so the control ends in (|0\\rangle + e^{2\\pi i\\varphi}|1\\rangle)/\\sqrt{2}, and a final Hadamard gives P(0) = \\cos^2(\\pi\\varphi). With controlled-U^{2^j} it is \\cos^2(\\pi 2^j \\varphi): each power doubles the phase, which is how n qubits collect n binary digits. One trap is worth a whole step. The term g_I I looks like a global phase, and a global phase of U does nothing. But a global phase of U becomes a relative phase of controlled-U, so dropping g_I moves every energy by g_I: at equilibrium the answer comes out at -0.81 Ha instead of -1.15.',
    },
    {
      title: 'The inverse QFT turns phases into a number',
      workbench: 'code',
      body:
        'With n counting qubits in |+\\rangle and qubit j controlling U^{2^j}, the register holds \\frac{1}{\\sqrt{2^n}}\\sum_x e^{2\\pi i x\\varphi}|x\\rangle: a Fourier state. The inverse QFT maps it to the integer nearest 2^n\\varphi. Exactly, P(k) = \\left|\\frac{1}{2^n}\\sum_x e^{2\\pi i x(\\varphi - k/2^n)}\\right|^2, one spike when \\varphi is a multiple of 1/2^n and a peak with leakage into its neighbours when it is not. For H₂ with n = 6 from the Hartree-Fock state the most likely outcome is k = 27, probability 0.732, which reports -1.149923 Ha: 12.7 mHa above the exact energy, inside the half-bin rounding limit of 21.3 mHa.',
    },
    {
      title: 'How many qubits chemical accuracy costs',
      workbench: 'lab',
      body:
        'One outcome bin is 2\\pi/(\\tau 2^n) wide in energy, so rounding to the nearest bin is off by at most half that. Chemical accuracy, 1.6 mHa, therefore needs 2\\pi/(\\tau 2^n) \\leq 3.2 mHa, and at \\tau = 2.3051 that is n = 10: bins of 2.66 mHa, and the nearest one reports the ground energy to within 0.66 mHa. Two honest caveats. The bound is on the bin, not on each run: the error for a fixed \\varphi does not halve cleanly with every qubit, because it depends on where \\varphi falls between bins; here eight and nine qubits give the same error, 2.01 mHa. And the nearest bin is only the most likely outcome, with about 80% of the probability here; the rest leaks to its neighbours. Use the coach to go from 6 qubits to 10 and watch the readout turn green.',
    },
    {
      title: 'The register reports whatever the input contains',
      workbench: 'lab',
      body:
        'Start the molecule in a mixture of eigenstates, a|u_0\\rangle + b|u_1\\rangle, and each branch runs its own phase estimation: the outcome distribution is |a|^2 times the ground peak plus |b|^2 times the excited one. QPE does not find the ground state. It measures the input in the energy basis. At equilibrium Hartree-Fock is 98.7% ground state, so this hardly shows. Stretch the bond to 2.5 Å and Hartree-Fock is only 59.4% ground state: 41% of the runs report the excited energy, and the two peaks, 0.42 and 0.37 at ten qubits, are close enough that a short run can pick the wrong one. More counting qubits cannot fix this. A better input can, and on a real machine that input comes from something like VQE or an adiabatic preparation.',
    },
    {
      title: 'What the circuit costs',
      workbench: 'code',
      body:
        'Each controlled evolution here is a controlled one-qubit unitary, which costs two CNOTs, and the inverse QFT costs n(n-1) + 3\\lfloor n/2\\rfloor more. With n = 6 that is 12 + 39 = 51 CNOTs, exactly what Qiskit transpiles. But that count cheats in a way worth naming: U^{2^j} was computed on a laptop and applied as one gate, which works only because this Hamiltonian is a 2 by 2 matrix. For a real molecule U^{2^j} means running the evolution 2^j times, so n bits need 2^n - 1 controlled evolutions: 165 CNOTs at n = 6, and over two thousand at the ten qubits chemical accuracy needed. Precision is paid for in circuit depth, doubling with each bit. That total evolution time grows like 1/\\epsilon, where VQE’s shot count grows like 1/\\epsilon^2, which is the case for QPE on a machine deep enough to run it.',
    },
    {
      title: 'Noise, and why this is a fault-tolerant algorithm',
      workbench: 'lab',
      body:
        'Put a depolarising error of 1% on every CNOT and the chance of the right outcome at n = 6 falls from 0.732 to 0.513 in an Aer simulation; at 3% it is 0.26. The most likely outcome is still the right one at both, so repeating the run and taking the mode rescues the answer for now. But the gate count doubles with every bit, the chance of an error-free run falls exponentially with the gate count, and the deeper bits are exactly the ones chemical accuracy needs. Near-term chemistry uses VQE for that reason, and QPE is the algorithm a fault-tolerant machine runs, where error correction holds the per-gate error far below these numbers. The lab’s noise model is Aer’s own channel, applied the same way, and it is optimistic: it leaves out single-qubit errors and decoherence while qubits wait.',
    },
  ],
  codeTrack: [
    {
      title: 'The Hamiltonian, the window and the phase',
      goal: 'Build the H₂ Hamiltonian, choose \\tau from the norm bound, and write the maps from energy to phase and back. Check that no eigenvalue aliases.',
      hint: 'phase_of returns (-E * tau / (2 * np.pi)) % 1.0. energy_of first moves phi_hat into [-0.5, 0.5) by subtracting 1 when phi_hat >= 0.5, then returns -2 * np.pi * phi_hat / tau.',
      code: `# Step 1: an energy is a phase, and the window has to be chosen first
# U = exp(-i H tau) gives an eigenstate of energy E the phase
# phi = (-E tau / 2 pi) mod 1. Phases wrap, so tau must make the energy window
# 2 pi / tau wide enough to hold every eigenvalue, chosen from a bound.
${MOLECULE}

def safe_tau(g):
    """Evolution time that fits [-bound, bound) into one period of the phase."""
    bound = sum(abs(c) for c in g)
    return np.pi / (1.05 * bound)


def phase_of(E, tau):
    """U = exp(-i H tau) turns energy E into the phase (-E tau / 2 pi) mod 1."""
    # TODO: return the phase, wrapped into [0, 1)
    # return (-E * tau / (2 * np.pi)) % 1.0
    return 0.0


def energy_of(phi_hat, tau):
    """Read a phase back as an energy in the window [-pi/tau, pi/tau)."""
    # TODO: unwrap phi_hat into [-0.5, 0.5), then invert the map
    # if phi_hat >= 0.5:
    #     phi_hat -= 1.0
    # return -2 * np.pi * phi_hat / tau
    return 0.0


H, g = hamiltonian(0.7414)
E0, E1 = np.linalg.eigvalsh(H)        # a reference only; QPE must not need it
tau = safe_tau(g)
print(f"norm bound {sum(abs(c) for c in g):.4f} Ha, tau = {tau:.4f}")
print(f"window: {-np.pi / tau:.4f} to {np.pi / tau:.4f} Ha")
for name, E in (("ground", E0), ("excited", E1)):
    phi = phase_of(E, tau)
    print(f"{name}: E = {E:.6f}  phi = {phi:.6f}  back to {energy_of(phi, tau):.6f}")
`,
      solution: `# Step 1: an energy is a phase, and the window has to be chosen first
${MOLECULE}${WINDOW}

H, g = hamiltonian(0.7414)
E0, E1 = np.linalg.eigvalsh(H)        # a reference only; QPE must not need it
tau = safe_tau(g)
print(f"norm bound {sum(abs(c) for c in g):.4f} Ha, tau = {tau:.4f}")
print(f"window: {-np.pi / tau:.4f} to {np.pi / tau:.4f} Ha")
for name, E in (("ground", E0), ("excited", E1)):
    phi = phase_of(E, tau)
    print(f"{name}: E = {E:.6f}  phi = {phi:.6f}  back to {energy_of(phi, tau):.6f}")
`,
      validate: ({ code: source, stdout, stderr }) => {
        if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
        const code = live(source)
        if (!/%\s*1/.test(code)) return { pass: false, message: 'phase_of still returns a placeholder. Wrap -E * tau / (2 * np.pi) into [0, 1) with % 1.0.' }
        const tau = num(stdout, /tau = ([\d.]+)/)
        if (tau == null || Math.abs(tau - 2.3051) > 5e-4) return { pass: false, message: 'tau should be 2.3051 for the equilibrium bond. Keep safe_tau as given.' }
        const phi0 = num(stdout, /ground: E = -?[\d.]+\s+phi = ([\d.]+)/)
        if (phi0 == null || Math.abs(phi0 - 0.417233) > 1e-5) {
          return { pass: false, message: `The ground-state phase should be 0.417233, and you printed ${phi0}. A value of 0.582767 means the sign of the exponent is flipped: U = exp(-i H tau) gives -E tau.` }
        }
        const back0 = num(stdout, /ground: .*back to (-?[\d.]+)/)
        const back1 = num(stdout, /excited: .*back to (-?[\d.]+)/)
        if (back0 == null || Math.abs(back0 + 1.137270) > 1e-5) return { pass: false, message: 'energy_of does not give the ground energy back. Unwrap phases of 0.5 and above by subtracting 1 before inverting.' }
        if (back1 == null || Math.abs(back1 - 0.479836) > 1e-5) {
          return { pass: false, message: `The excited energy should come back as 0.479836, and you got ${back1}. Its phase is above 0.5, so it must be unwrapped to a negative phase first.` }
        }
        return { pass: true, message: 'Both energies map to phases and back, and the window holds them. Now put a phase on a qubit.' }
      },
    },
    {
      title: 'Kickback, and the identity term',
      goal: 'Build controlled U^{2^j} and run the one-qubit version of phase estimation from the exact ground state. Check P(0) against \\cos^2(\\pi 2^j \\varphi), and see what dropping the identity term does.',
      hint: 'controlled_power returns UnitaryGate(expm(-1j * H * tau * 2 ** j)).control(). Build expm from the whole H, including gI times the identity: a global phase of U is a relative phase once U is controlled.',
      code: `# Step 2: phase kickback on one control qubit (a Hadamard test)
# Control in |+>, molecule in the ground state, controlled U^(2^j), then H on
# the control: P(0) = cos^2(pi 2^j phi). This is QPE with one counting qubit.
${MOLECULE}${WINDOW}
from qiskit import QuantumCircuit
from qiskit.circuit.library import UnitaryGate
from qiskit.quantum_info import Statevector


def controlled_power(H, tau, j):
    """Controlled U^(2^j), with U = exp(-i H tau). Keeps the identity term."""
    # TODO: exponentiate the WHOLE Hamiltonian and add a control
    # return UnitaryGate(expm(-1j * H * tau * 2 ** j), label=f"U^{2 ** j}").control()
    return UnitaryGate(np.eye(2), label="placeholder").control()


def p_zero(gate, ground_angle):
    qc = QuantumCircuit(2)
    qc.h(0)
    qc.ry(ground_angle, 1)          # the exact ground state, from |0>
    qc.append(gate, [0, 1])
    qc.h(0)
    probs = Statevector(qc).probabilities([0])
    return probs[0]


H, g = hamiltonian(0.7414)
gI, gZ, gX = g
tau = safe_tau(g)
E0 = np.linalg.eigvalsh(H)[0]
phi0 = phase_of(E0, tau)
ground_angle = np.arctan2(gX, gZ) + np.pi
for j in range(3):
    measured = p_zero(controlled_power(H, tau, j), ground_angle)
    expected = np.cos(np.pi * 2 ** j * phi0) ** 2
    print(f"j = {j}: P(0) = {measured:.6f}   cos^2(pi 2^j phi) = {expected:.6f}")

# The trap: drop gI as if it were a global phase.
dropped = UnitaryGate(expm(-1j * (H - gI * I2) * tau)).control()
print(f"without the identity term, j = 0: P(0) = {p_zero(dropped, ground_angle):.6f}")
`,
      solution: `# Step 2: phase kickback on one control qubit (a Hadamard test)
${MOLECULE}${WINDOW}
from qiskit import QuantumCircuit
from qiskit.circuit.library import UnitaryGate
from qiskit.quantum_info import Statevector


def controlled_power(H, tau, j):
    """Controlled U^(2^j), with U = exp(-i H tau). Keeps the identity term."""
    return UnitaryGate(expm(-1j * H * tau * 2 ** j), label=f"U^{2 ** j}").control()


def p_zero(gate, ground_angle):
    qc = QuantumCircuit(2)
    qc.h(0)
    qc.ry(ground_angle, 1)          # the exact ground state, from |0>
    qc.append(gate, [0, 1])
    qc.h(0)
    probs = Statevector(qc).probabilities([0])
    return probs[0]


H, g = hamiltonian(0.7414)
gI, gZ, gX = g
tau = safe_tau(g)
E0 = np.linalg.eigvalsh(H)[0]
phi0 = phase_of(E0, tau)
ground_angle = np.arctan2(gX, gZ) + np.pi
for j in range(3):
    measured = p_zero(controlled_power(H, tau, j), ground_angle)
    expected = np.cos(np.pi * 2 ** j * phi0) ** 2
    print(f"j = {j}: P(0) = {measured:.6f}   cos^2(pi 2^j phi) = {expected:.6f}")

dropped = UnitaryGate(expm(-1j * (H - gI * I2) * tau)).control()
print(f"without the identity term, j = 0: P(0) = {p_zero(dropped, ground_angle):.6f}")
`,
      validate: ({ code: source, stdout, stderr }) => {
        if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
        const code = live(source)
        if (!/expm\s*\(\s*-1j\s*\*\s*H\b/.test(code.split('def p_zero')[0])) {
          return { pass: false, message: 'controlled_power is still a placeholder. Exponentiate the whole Hamiltonian: expm(-1j * H * tau * 2 ** j), then .control().' }
        }
        const rows = [...stdout.matchAll(/j = (\d): P\(0\) = ([\d.]+)\s+cos\^2\(pi 2\^j phi\) = ([\d.]+)/g)]
        if (rows.length < 3) return { pass: false, message: 'Print one line for each of j = 0, 1 and 2.' }
        for (const r of rows) {
          if (Math.abs(Number(r[2]) - Number(r[3])) > 1e-6) {
            return { pass: false, message: `At j = ${r[1]} the circuit gives P(0) = ${r[2]} but the kickback formula says ${r[3]}. If they differ by the same shift at every j, the identity term has been dropped.` }
          }
        }
        return { pass: true, message: 'Every power doubles the phase, exactly as the formula says, and the identity term matters once U is controlled. Now read all the bits at once.' }
      },
    },
    {
      title: 'The full circuit, and the ground energy',
      goal: 'Assemble QPE with six counting qubits, start the molecule in the Hartree-Fock state, and read the ground energy from the most likely outcome.',
      hint: 'Hadamard every counting qubit, apply controlled_power(H, tau, j) on [j, n] for each j, then iqft(qc, n). The molecule starts in |0>, the Hartree-Fock state, so no preparation gate is needed.',
      code: `# Step 3: all n bits at once
# Counting qubit j controls U^(2^j), so the register holds a Fourier state of
# phi. The inverse QFT turns it into the integer nearest 2^n phi.
${MOLECULE}${WINDOW}
from qiskit import QuantumCircuit
from qiskit.circuit.library import UnitaryGate
from qiskit.quantum_info import Statevector


def controlled_power(H, tau, j):
    return UnitaryGate(expm(-1j * H * tau * 2 ** j), label=f"U^{2 ** j}").control()


def iqft(qc, n):
    for q in range(n // 2):
        qc.swap(q, n - q - 1)
    for j in range(n):
        for k in range(j):
            qc.cp(-np.pi / 2 ** (j - k), k, j)
        qc.h(j)


def qpe_circuit(H, tau, n):
    """n counting qubits, then the molecule's qubit in the Hartree-Fock state |0>."""
    qc = QuantumCircuit(n + 1, n)
    # TODO: superpose the counting register, kick back every power, decode
    # qc.h(range(n))
    # for j in range(n):
    #     qc.append(controlled_power(H, tau, j), [j, n])
    # iqft(qc, n)
    return qc


def counting_probabilities(qc, n):
    probs = np.zeros(2 ** n)
    for index, p in enumerate(Statevector(qc).probabilities()):
        probs[index & (2 ** n - 1)] += p
    return probs


H, g = hamiltonian(0.7414)
tau = safe_tau(g)
E0 = np.linalg.eigvalsh(H)[0]
n = 6
probs = counting_probabilities(qpe_circuit(H, tau, n), n)
k = int(np.argmax(probs))
E = energy_of(k / 2 ** n, tau)
print(f"most likely outcome k = {k}, probability {probs[k]:.4f}")
print(f"energy {E:.6f} Ha, exact {E0:.6f} Ha, off by {abs(E - E0) * 1000:.1f} mHa")
print(f"half a bin is {np.pi / (tau * 2 ** n) * 1000:.1f} mHa")
`,
      solution: `# Step 3: all n bits at once
${MOLECULE}${WINDOW}
from qiskit import QuantumCircuit
from qiskit.circuit.library import UnitaryGate
from qiskit.quantum_info import Statevector


def controlled_power(H, tau, j):
    return UnitaryGate(expm(-1j * H * tau * 2 ** j), label=f"U^{2 ** j}").control()


def iqft(qc, n):
    for q in range(n // 2):
        qc.swap(q, n - q - 1)
    for j in range(n):
        for k in range(j):
            qc.cp(-np.pi / 2 ** (j - k), k, j)
        qc.h(j)


def qpe_circuit(H, tau, n):
    """n counting qubits, then the molecule's qubit in the Hartree-Fock state |0>."""
    qc = QuantumCircuit(n + 1, n)
    qc.h(range(n))
    for j in range(n):
        qc.append(controlled_power(H, tau, j), [j, n])
    iqft(qc, n)
    return qc


def counting_probabilities(qc, n):
    probs = np.zeros(2 ** n)
    for index, p in enumerate(Statevector(qc).probabilities()):
        probs[index & (2 ** n - 1)] += p
    return probs


H, g = hamiltonian(0.7414)
tau = safe_tau(g)
E0 = np.linalg.eigvalsh(H)[0]
n = 6
probs = counting_probabilities(qpe_circuit(H, tau, n), n)
k = int(np.argmax(probs))
E = energy_of(k / 2 ** n, tau)
print(f"most likely outcome k = {k}, probability {probs[k]:.4f}")
print(f"energy {E:.6f} Ha, exact {E0:.6f} Ha, off by {abs(E - E0) * 1000:.1f} mHa")
print(f"half a bin is {np.pi / (tau * 2 ** n) * 1000:.1f} mHa")
`,
      validate: ({ code: source, stdout, stderr }) => {
        if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
        const code = live(source)
        if (!/iqft\s*\(\s*qc\s*,\s*n\s*\)/.test(code)) return { pass: false, message: 'qpe_circuit never decodes the register. Finish it with iqft(qc, n).' }
        const k = num(stdout, /outcome k = (\d+)/)
        const p = num(stdout, /probability ([\d.]+)/)
        if (k === 0 && p != null && p > 0.99) return { pass: false, message: 'Every run gives k = 0, so the circuit is still empty. Superpose the counting qubits, apply the controlled powers, then iqft(qc, n).' }
        if (k === 37) return { pass: false, message: 'k = 37 is the mirror image of the right answer, 64 - 27: the phase has the wrong sign. U is exp(-1j * H * tau), with the minus.' }
        if (k === 23) return { pass: false, message: 'k = 23 comes from reading the bits in the wrong order: either qubit j is not controlling U^(2^j), or the swaps at the start of the inverse QFT are missing.' }
        if (k !== 27) return { pass: false, message: `The most likely outcome should be k = 27, and you got ${k}. Check that every counting qubit is in superposition and controls its own power.` }
        if (p == null || Math.abs(p - 0.732) > 0.002) return { pass: false, message: `Outcome 27 should carry probability 0.732, and you got ${p}.` }
        const E = num(stdout, /energy (-?[\d.]+) Ha/)
        if (E == null || Math.abs(E + 1.149923) > 1e-5) return { pass: false, message: 'k = 27 should report -1.149923 Ha. Check energy_of.' }
        return { pass: true, message: 'The ground energy to within half a bin, 12.7 mHa. Now find out what chemical accuracy costs, and what a bad input does.' }
      },
    },
    {
      title: 'Precision, and the input state',
      goal: 'Sweep the counting register and find the smallest n that reaches chemical accuracy. Then stretch the bond to 2.5 Å and compare the chance of reading the ground energy from the Hartree-Fock state and from the exact ground state.',
      hint: 'ground_share adds up probs[k] for every k whose energy_of(k / 2**n, tau) is within half a bin, pi / (tau * 2**n), of E0. The exact ground state is RY(arctan2(gX, gZ) + pi) applied to |0>.',
      code: `# Step 4: how many bits, and how good an input
# Each counting qubit halves the energy bin 2 pi / (tau 2^n). But the register
# measures the input in the energy basis, so its overlap with the ground state
# caps how often you read the ground energy, however many bits you spend.
${MOLECULE}${WINDOW}${CIRCUIT}

def ground_share(probs, n, tau, E0):
    """Probability that one run reports an energy within half a bin of E0."""
    half = np.pi / (tau * 2 ** n)
    # TODO: add up the probability of every outcome whose energy is that close
    # return sum(p for k, p in enumerate(probs) if abs(energy_of(k / 2 ** n, tau) - E0) <= half + 1e-12)
    return 0.0


H, g = hamiltonian(0.7414)
tau = safe_tau(g)
E0 = np.linalg.eigvalsh(H)[0]
for n in range(4, 11):
    probs = counting_probabilities(qpe_circuit(H, tau, n), n)
    k = int(np.argmax(probs))
    err = abs(energy_of(k / 2 ** n, tau) - E0) * 1000
    print(f"n = {n:2d}: error {err:6.2f} mHa  {'chemically accurate' if err <= 1.6 else ''}")

H, g = hamiltonian(2.5)
gI, gZ, gX = g
tau = safe_tau(g)
E0 = np.linalg.eigvalsh(H)[0]
n = 8
hf = counting_probabilities(qpe_circuit(H, tau, n), n)
# TODO: prepare the exact ground state instead of Hartree-Fock
# exact = counting_probabilities(qpe_circuit(H, tau, n, prep_angle=np.arctan2(gX, gZ) + np.pi), n)
exact = hf
print(f"2.5 A, Hartree-Fock input: ground energy in {ground_share(hf, n, tau, E0):.4f} of runs")
print(f"2.5 A, exact ground input: ground energy in {ground_share(exact, n, tau, E0):.4f} of runs")
`,
      solution: `# Step 4: how many bits, and how good an input
${MOLECULE}${WINDOW}${CIRCUIT}

def ground_share(probs, n, tau, E0):
    """Probability that one run reports an energy within half a bin of E0."""
    half = np.pi / (tau * 2 ** n)
    return sum(p for k, p in enumerate(probs) if abs(energy_of(k / 2 ** n, tau) - E0) <= half + 1e-12)


H, g = hamiltonian(0.7414)
tau = safe_tau(g)
E0 = np.linalg.eigvalsh(H)[0]
for n in range(4, 11):
    probs = counting_probabilities(qpe_circuit(H, tau, n), n)
    k = int(np.argmax(probs))
    err = abs(energy_of(k / 2 ** n, tau) - E0) * 1000
    print(f"n = {n:2d}: error {err:6.2f} mHa  {'chemically accurate' if err <= 1.6 else ''}")

H, g = hamiltonian(2.5)
gI, gZ, gX = g
tau = safe_tau(g)
E0 = np.linalg.eigvalsh(H)[0]
n = 8
hf = counting_probabilities(qpe_circuit(H, tau, n), n)
exact = counting_probabilities(qpe_circuit(H, tau, n, prep_angle=np.arctan2(gX, gZ) + np.pi), n)
print(f"2.5 A, Hartree-Fock input: ground energy in {ground_share(hf, n, tau, E0):.4f} of runs")
print(f"2.5 A, exact ground input: ground energy in {ground_share(exact, n, tau, E0):.4f} of runs")
`,
      // Checked by numbers alone: the sweep itself calls energy_of, so a code
      // pattern could not tell a finished ground_share from the placeholder.
      validate: ({ stdout, stderr }) => {
        if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
        const first = stdout.match(/n = +(\d+): error +[\d.]+ mHa +chemically accurate/)
        if (!first || Number(first[1]) !== 10) return { pass: false, message: 'The sweep should first reach chemical accuracy at n = 10.' }
        const hf = num(stdout, /Hartree-Fock input: ground energy in ([\d.]+)/)
        const ex = num(stdout, /exact ground input: ground energy in ([\d.]+)/)
        if (hf === 0) return { pass: false, message: 'ground_share still returns 0. Add up the probability of every outcome whose energy is within half a bin of E0.' }
        if (hf == null || hf > 0.5944 + 1e-4) return { pass: false, message: `From Hartree-Fock the share cannot exceed 0.5944, the state's overlap with the ground state, and you got ${hf}.` }
        if (ex == null || ex < hf + 0.1) return { pass: false, message: 'The exact ground input should find the ground energy far more often. Prepare it with prep_angle = np.arctan2(gX, gZ) + np.pi.' }
        return { pass: true, message: 'Ten bits for chemical accuracy, and no number of bits rescues a poor input. Last step: what this costs on a device.' }
      },
    },
    {
      title: 'The gate count, and an Aer noise run',
      goal: 'Transpile the six-qubit circuit and count its CNOTs with U^{2^j} computed classically and with it repeated as a real molecule needs, then run it on Aer with depolarising noise and chart what survives.',
      hint: 'For the repeated version append controlled_power(H, tau, 0) 2**j times from qubit j. For the noise, NoiseModel().add_all_qubit_quantum_error(depolarizing_error(p, 2), ["cx"]) and AerSimulator(method="density_matrix", noise_model=...).',
      code: `# Step 5: the cost, and what noise does to the answer
# Each controlled evolution is two CNOTs. Here U^(2^j) was computed classically;
# a real molecule would run U 2^j times, so the count doubles with each bit.
${MOLECULE}${WINDOW}${CIRCUIT}
import matplotlib.pyplot as plt
from qiskit_aer import AerSimulator
from qiskit_aer.noise import NoiseModel, depolarizing_error

BASIS = ["cx", "rz", "sx", "x"]
H, g = hamiltonian(0.7414)
tau = safe_tau(g)
n = 6


def repeated_circuit(H, tau, n):
    """The same QPE, but U^(2^j) is U run 2^j times, as it would have to be."""
    qc = QuantumCircuit(n + 1, n)
    qc.h(range(n))
    # TODO: apply controlled U (power 0) 2**j times from every counting qubit j
    # for j in range(n):
    #     for _ in range(2 ** j):
    #         qc.append(controlled_power(H, tau, 0), [j, n])
    iqft(qc, n)
    qc.measure(range(n), range(n))
    return qc


def cx_count(qc):
    return transpile(qc, basis_gates=BASIS, optimization_level=1, seed_transpiler=7).count_ops().get("cx", 0)


print(f"U^(2^j) computed classically: {cx_count(qpe_circuit(H, tau, n, measure=True))} CNOTs")
print(f"U repeated 2^j times:         {cx_count(repeated_circuit(H, tau, n))} CNOTs")

tq = transpile(qpe_circuit(H, tau, n, measure=True), basis_gates=BASIS, optimization_level=1, seed_transpiler=7)
results = {}
for p in (0.0, 0.01, 0.03):
    noise = NoiseModel()
    if p:
        noise.add_all_qubit_quantum_error(depolarizing_error(p, 2), ["cx"])
    counts = AerSimulator(method="density_matrix", noise_model=noise).run(tq, shots=20000, seed_simulator=3).result().get_counts()
    probs = np.zeros(2 ** n)
    for bits, hits in counts.items():
        probs[int(bits, 2)] = hits / 20000
    results[p] = probs
    print(f"p = {p}: P(k = 27) = {probs[27]:.4f}, most likely k = {int(np.argmax(probs))}")

fig, ax = plt.subplots(figsize=(6, 3))
energies = [energy_of(k / 2 ** n, tau) for k in range(2 ** n)]
for p, probs in results.items():
    ax.plot(energies, probs, "o", ms=3, label=f"{p:.0%} per CNOT")
ax.axvline(np.linalg.eigvalsh(H)[0], ls="--", color="gray", label="exact ground energy")
ax.set_xlabel("reported energy (Ha)")
ax.set_ylabel("probability")
ax.legend(fontsize=8)
fig.tight_layout()
`,
      solution: `# Step 5: the cost, and what noise does to the answer
${MOLECULE}${WINDOW}${CIRCUIT}
import matplotlib.pyplot as plt
from qiskit_aer import AerSimulator
from qiskit_aer.noise import NoiseModel, depolarizing_error

BASIS = ["cx", "rz", "sx", "x"]
H, g = hamiltonian(0.7414)
tau = safe_tau(g)
n = 6


def repeated_circuit(H, tau, n):
    """The same QPE, but U^(2^j) is U run 2^j times, as it would have to be."""
    qc = QuantumCircuit(n + 1, n)
    qc.h(range(n))
    for j in range(n):
        for _ in range(2 ** j):
            qc.append(controlled_power(H, tau, 0), [j, n])
    iqft(qc, n)
    qc.measure(range(n), range(n))
    return qc


def cx_count(qc):
    return transpile(qc, basis_gates=BASIS, optimization_level=1, seed_transpiler=7).count_ops().get("cx", 0)


print(f"U^(2^j) computed classically: {cx_count(qpe_circuit(H, tau, n, measure=True))} CNOTs")
print(f"U repeated 2^j times:         {cx_count(repeated_circuit(H, tau, n))} CNOTs")

tq = transpile(qpe_circuit(H, tau, n, measure=True), basis_gates=BASIS, optimization_level=1, seed_transpiler=7)
results = {}
for p in (0.0, 0.01, 0.03):
    noise = NoiseModel()
    if p:
        noise.add_all_qubit_quantum_error(depolarizing_error(p, 2), ["cx"])
    counts = AerSimulator(method="density_matrix", noise_model=noise).run(tq, shots=20000, seed_simulator=3).result().get_counts()
    probs = np.zeros(2 ** n)
    for bits, hits in counts.items():
        probs[int(bits, 2)] = hits / 20000
    results[p] = probs
    print(f"p = {p}: P(k = 27) = {probs[27]:.4f}, most likely k = {int(np.argmax(probs))}")

fig, ax = plt.subplots(figsize=(6, 3))
energies = [energy_of(k / 2 ** n, tau) for k in range(2 ** n)]
for p, probs in results.items():
    ax.plot(energies, probs, "o", ms=3, label=f"{p:.0%} per CNOT")
ax.axvline(np.linalg.eigvalsh(H)[0], ls="--", color="gray", label="exact ground energy")
ax.set_xlabel("reported energy (Ha)")
ax.set_ylabel("probability")
ax.legend(fontsize=8)
fig.tight_layout()
`,
      validate: ({ code: source, stdout, stderr, imageCount }) => {
        if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
        const code = live(source)
        if (!/range\s*\(\s*2\s*\*\*\s*j\s*\)/.test(code)) return { pass: false, message: 'repeated_circuit applies no evolutions yet. Append controlled_power(H, tau, 0) 2**j times from each counting qubit j.' }
        if (!imageCount) return { pass: false, message: 'No chart was made. Make sure the plot runs.' }
        const short = num(stdout, /computed classically:\s*(\d+) CNOTs/)
        const long = num(stdout, /repeated 2\^j times:\s*(\d+) CNOTs/)
        if (short !== 51) return { pass: false, message: `The six-qubit circuit transpiles to 51 CNOTs, and you got ${short}.` }
        if (long == null || long < 150) return { pass: false, message: `With U repeated 2^j times the count should be about 165 CNOTs, and you got ${long}.` }
        const rows = [...stdout.matchAll(/p = ([\d.]+): P\(k = 27\) = ([\d.]+), most likely k = (\d+)/g)]
        if (rows.length < 3) return { pass: false, message: 'Print a line for each of the three error rates.' }
        const at1 = rows.find((r) => Number(r[1]) === 0.01)
        if (!at1 || Math.abs(Number(at1[2]) - 0.513) > 0.02) return { pass: false, message: 'At 1% per CNOT outcome 27 should keep about 0.513 of the shots. Check the noise model is on every cx.' }
        if (rows.some((r) => Number(r[3]) !== 27)) return { pass: false, message: 'Outcome 27 should still be the most likely at every error rate here.' }
        return { pass: true, message: 'Project done. The right outcome survives 3% noise as the most likely one, but the circuit doubles with every bit of precision, which is why QPE waits for fault-tolerant hardware.' }
      },
    },
  ],
  challenges: [
    'Add a readout error to the Aer noise model and find the rate at which the most likely outcome stops being k = 27.',
    'Write iterative phase estimation: one ancilla, reused n times, each round measuring one bit and feeding it forward as a phase correction. Check it reproduces the ground energy with a single counting qubit.',
    'Shift the Hamiltonian by the Hartree-Fock energy before exponentiating, so the window only has to hold the correlation energy, and find how many fewer bits chemical accuracy then needs.',
    'Replace the exact exponential with a first-order Trotter step, e^{-ig_Z Z\\tau} e^{-ig_X X\\tau}, and measure how far the reported energy moves as you shorten the step.',
    'Compare costs at chemical accuracy: QPE needs 2^n - 1 controlled evolutions, while VQE needs about (\\sigma/\\epsilon)^2 shots per energy. Find where one overtakes the other.',
  ],
  expectedOutput:
    'Step 1 prints tau = 2.3051, a window from -1.3629 to 1.3629 Ha, and the ground state at phase 0.417233 mapping back to -1.137270 Ha. Step 2 prints three matching pairs of P(0) and the kickback formula, then a different P(0) once the identity term is dropped. Step 3 finds k = 27 with probability 0.7320, reporting -1.149923 Ha, 12.7 mHa above the exact -1.137270 and inside the half bin of 21.3 mHa. Step 4 reaches chemical accuracy first at n = 10, with n = 8 and n = 9 giving the same 2.01 mHa, and at 2.5 Å with eight qubits reads the ground energy in 0.54 of runs from Hartree-Fock against 0.91 from the exact ground state. Step 5 counts 51 CNOTs with the powers computed classically and 165 with them repeated, and Aer keeps outcome 27 most likely at every noise level, with probability 0.513 at 1% per CNOT and 0.259 at 3%. The Lab runs the same circuit at any bond length, with any number of counting qubits and any gate error.',
  paper: {
    cite: 'Quantum algorithm providing exponential speed increase for finding eigenvalues and eigenvectors by Abrams & Lloyd (1999)',
    arxiv: 'quant-ph/9807070',
  },
}

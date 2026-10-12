// Brief, guided code track and lab wiring for one project workspace.
// One module per project so /projects/:slug downloads only its own brief;
// see ../projectWorkspaces.js for the loader that maps slugs to these files.
//
// Convention shared with the Lab (components/projects/HHLLab.jsx) and
// lib/quantum/hhl.js: system qubit 0 holds |b> = cos(beta)|0> + sin(beta)|1>;
// clock qubits 1..n, clock qubit 1 + j controls U^(2^j) with U = exp(iAt), so it
// holds bit j of the clock value y; ancilla qubit n + 1. Clock value y reads
// lam_hat(y) = 2 pi y / (2^n t), so the clock covers eigenvalues 0 to 2 pi / t.
// The ancilla turns by RY(2 arcsin f(y)), f(y) = min(1, C / lam_hat(y)), f(0) = 0,
// as one uniformly controlled RY. A run is kept when the ancilla reads 1 and the
// clock reads 0. The noise model is the flip model in hhl.js::noisyOutcomes.

// The checks read numbers from stdout only: every starter function returns a
// placeholder, so the script runs and the check can name what is missing.
const num = (stdout, re) => { const m = stdout.match(re); return m ? parseFloat(m[1]) : null }
const near = (a, b, tol) => a !== null && Math.abs(a - b) <= tol

const HEADER = `import numpy as np

# Convention shared with the Lab: system qubit 0 holds |b>; clock qubits 1..n,
# clock qubit 1 + j controls U^(2^j) with U = exp(iAt), so it holds bit j of the
# clock value y; ancilla qubit n + 1. Clock value y reads lam_hat = 2 pi y / (N t),
# N = 2^n. The ancilla turns by RY(2 arcsin f(y)), f(y) = min(1, C / lam_hat(y)),
# f(0) = 0. A run is kept when the ancilla reads 1 and the clock reads 0.

T = 3 * np.pi / 4                  # the clock covers eigenvalues from 0 up to 2 pi / T = 8/3
TEXTBOOK = np.array([[1.0, -1/3], [-1/3, 1.0]])
OFFGRID = np.array([[1.2, 0.5], [0.5, 0.8]])
B = np.array([1.0, 0.0])`

const CLASSICAL = `def classical(A, b):
    """The exact answer. Returns the eigenvalues (ascending), the eigenvectors as
    columns, b in the eigenbasis, the normalised solution x, kappa, and
    <Z> = x0^2 - x1^2 of the normalised x."""
    lam, V = np.linalg.eigh(A)
    beta = V.T @ (b / np.linalg.norm(b))
    x = V @ (beta / lam)
    x = x / np.linalg.norm(x)
    return lam, V, beta, x, lam[-1] / lam[0], x[0] ** 2 - x[1] ** 2`

const QPE_PROBS = `def qpe_probs(lam, n, t):
    """P(clock = y) after phase estimation of one eigenvalue: with phi = lam t / 2 pi,
    the amplitude on y is (1/N) sum_k exp(2 pi i k (phi - y/N))."""
    N = 2 ** n
    phi = lam * t / (2 * np.pi)
    k = np.arange(N)
    y = np.arange(N)
    amp = np.exp(2j * np.pi * np.outer(phi - y / N, k)).sum(axis=1) / N
    return np.abs(amp) ** 2`

const QISKIT_QPE = `from scipy.linalg import expm
from qiskit import QuantumCircuit
from qiskit.circuit.library import UnitaryGate
from qiskit.quantum_info import Statevector

def iqft(qc, qubits):
    n = len(qubits)
    for i in range(n // 2):
        qc.swap(qubits[i], qubits[n - 1 - i])
    for j in range(n):
        for m in range(j):
            qc.cp(-np.pi / 2 ** (j - m), qubits[m], qubits[j])
        qc.h(qubits[j])

def qpe_circuit(A, n, t):
    """Phase estimation of U = exp(iAt) on system qubit 0, clock qubits 1..n."""
    U = expm(1j * A * t)
    qc = QuantumCircuit(n + 1, name="QPE")
    for q in range(1, n + 1):
        qc.h(q)
    for j in range(n):
        qc.append(UnitaryGate(np.linalg.matrix_power(U, 2 ** j)).control(1), [1 + j, 0])
    iqft(qc, list(range(1, n + 1)))
    return qc`

const QISKIT_HHL = `from qiskit.circuit.library import UCRYGate

def hhl_circuit(A, b, n, t, C):
    """The whole HHL circuit: prepare |b>, phase estimation, one uniformly
    controlled RY on the ancilla (angle chosen by the clock value), undo."""
    qpe = qpe_circuit(A, n, t)
    qc = QuantumCircuit(n + 2)
    qc.ry(2 * np.arctan2(b[1], b[0]), 0)
    qc.compose(qpe, range(n + 1), inplace=True)
    angles = [float(2 * np.arcsin(v)) for v in rotation(n, t, C)]
    qc.append(UCRYGate(angles), [n + 1] + list(range(1, n + 1)))
    qc.compose(qpe.inverse(), range(n + 1), inplace=True)
    return qc`

const ROTATION = `def rotation(n, t, C):
    """f(y) = min(1, C / lam_hat(y)) for y >= 1, and 0 for y = 0 (no turn)."""
    N = 2 ** n
    y = np.arange(1, N)
    f = np.zeros(N)
    f[1:] = np.minimum(1.0, C / (2 * np.pi * y / (N * t)))
    return f`

const HHL = `def hhl(A, b, n, t, C):
    """Run the circuit exactly. Each eigencomponent j spreads over the clock as
    P_j(y); the ancilla turns by f(y); undoing the estimate leaves clock 0 with
    amplitude sum_y P_j(y) f(y) on the ancilla-1 branch and sum_y P_j(y) sqrt(1 - f^2)
    on the ancilla-0 branch. Returns P(ancilla 1), the kept probabilities
    [P(keep, system 0), P(keep, system 1)], the same for ancilla 0 and clock 0,
    and the kept state normalised."""
    lam, V, beta, *_ = classical(A, b)
    f = rotation(n, t, C)
    P = [qpe_probs(l, n, t) for l in lam]
    g1 = np.array([p @ f for p in P])
    g0 = np.array([p @ np.sqrt(1 - f ** 2) for p in P])
    x1 = V @ (beta * g1)
    x0 = V @ (beta * g0)
    p_anc = sum(bj ** 2 * (p @ f ** 2) for bj, p in zip(beta, P))
    return p_anc, x1 ** 2, x0 ** 2, x1 / (np.linalg.norm(x1) or 1)`

const MEASURE = `def measure(keep, shots, rng):
    """Draw shots runs. Each is kept with system bit 0 with probability keep[0],
    kept with bit 1 with probability keep[1], else thrown away. Returns the number
    kept, the estimate of <Z> from them, and its standard error sqrt((1 - z^2) / kept)."""
    k0, k1, _ = rng.multinomial(shots, [keep[0], keep[1], 1 - keep[0] - keep[1]])
    kept = k0 + k1
    z = (k0 - k1) / kept
    return kept, z, np.sqrt((1 - z ** 2) / kept)

def shots_needed(z, p_kept, eps):
    """Shots for a standard error eps on <Z>: (1 - z^2) / (eps^2 P(kept))."""
    return (1 - z ** 2) / (eps ** 2 * p_kept)`

const COST = `def cx_model(n):
    """CNOTs after transpiling: twice the phase estimation (n controlled U powers at
    2 CNOTs, n(n - 1)/2 controlled phases at 2, n // 2 swaps at 3) plus the
    uniformly controlled RY at 2^n."""
    return 2 * (2 * n + n * (n - 1) + 3 * (n // 2)) + 2 ** n

def flip_model(keep, keep0, n, eps):
    """Each CNOT fails with probability eps and applies one of 15 Paulis: 8 flip a
    given qubit, 12 flip at least one of two. A flipped clock qubit sends the run
    out of the filter; a flipped system qubit (in the 4n clock-system CNOTs)
    randomises the answer; an odd number of ancilla flips (in the 2^n
    clock-ancilla CNOTs) reports the ancilla-0 branch instead. Returns the noisy
    P(kept) and <Z> of the kept runs."""
    gcc, gcb, gca = 2 * (n * (n - 1) + 3 * (n // 2)), 4 * n, 2 ** n
    no_clock = (1 - 12 * eps / 15) ** gcc * (1 - 8 * eps / 15) ** (gcb + gca)
    p_sys = 1 - (1 - 4 * eps / 15) ** gcb
    p_flip = 0.5 * (1 - (1 - 8 * eps / 15) ** gca)
    mix = lambda v: (1 - p_sys) * v + p_sys * v.sum() / 2
    p = no_clock * ((1 - p_flip) * mix(keep) + p_flip * mix(keep0)) + (1 - no_clock) / 2 ** (n + 2)
    return p.sum(), (p[0] - p[1]) / p.sum()`

const STEP1_MAIN = `for name, A in (("textbook", TEXTBOOK), ("off-grid", OFFGRID)):
    lam, V, beta, x, kappa, z = classical(A, B)
    ref = np.linalg.solve(A, B)
    gap = 1 - abs(x @ ref) / np.linalg.norm(ref)
    print(f"{name}: eigenvalues {np.round(lam, 4)}, kappa = {kappa:.4f}, x = {np.round(x, 4)}, <Z> = {z:.4f}, gap to solve {gap:.1e}")

for name, A, n in (("textbook", TEXTBOOK, 2), ("off-grid", OFFGRID, 3)):
    lam, V, beta, *_ = classical(A, B)
    mine = sum(bj ** 2 * qpe_probs(l, n, T) for l, bj in zip(lam, beta))
    qc = QuantumCircuit(n + 1)
    qc.ry(2 * np.arctan2(B[1], B[0]), 0)
    qc.compose(qpe_circuit(A, n, T), inplace=True)
    qiskit = Statevector(qc).probabilities(list(range(1, n + 1)))
    print(f"{name} clock, n = {n}: {np.round(mine, 4)}  largest gap to Qiskit {np.abs(mine - qiskit).max():.1e}")`

const STEP2_MAIN = `def from_qiskit(A, b, n, t, C):
    sv = Statevector(hhl_circuit(A, b, n, t, C)).data
    a = 1 << (n + 1)
    p_anc = sum(abs(v) ** 2 for i, v in enumerate(sv) if i & a)
    return p_anc, np.abs(sv[[a, a | 1]]) ** 2, np.abs(sv[[0, 1]]) ** 2

gap = 0.0
for A, n, C in ((TEXTBOOK, 2, 2 / 3), (OFFGRID, 3, 0.46), (OFFGRID, 5, 0.3)):
    mine = hhl(A, B, n, T, C)
    ref = from_qiskit(A, B, n, T, C)
    gap = max(gap, abs(mine[0] - ref[0]), *np.abs(mine[1] - ref[1]), *np.abs(mine[2] - ref[2]))
print(f"Largest gap to the Qiskit circuit: {gap:.1e}")

p_anc, keep, keep0, xk = hhl(TEXTBOOK, B, 2, T, 2 / 3)
print(f"textbook, n = 2: P(ancilla 1) = {p_anc:.4f}, P(kept) = {keep.sum():.4f}, kept amplitudes {np.round(xk * np.sqrt(keep.sum()), 4)}")

x, z = classical(OFFGRID, B)[3:6:2]
print(f"off-grid, C = 0.46, exact <Z> = {z:.4f}")
print(" n  P(anc 1)  P(kept)  fidelity  <Z> kept")
for n in range(2, 7):
    p_anc, keep, keep0, xk = hhl(OFFGRID, B, n, T, 0.46)
    print(f"{n:2d}  {p_anc:8.4f}  {keep.sum():7.4f}  {(xk @ x) ** 2:8.4f}  {(keep[0] - keep[1]) / (keep.sum() or 1):8.4f}")
p_anc, keep, keep0, xk = hhl(OFFGRID, B, 6, T, 2 / 3)
print(f"C = 0.67, above the smallest eigenvalue, n = 6: fidelity {(xk @ x) ** 2:.4f}")`

const STEP3_MAIN = `import matplotlib.pyplot as plt

rng = np.random.default_rng(7)
p_anc, keep, keep0, xk = hhl(TEXTBOOK, B, 2, T, 2 / 3)
for shots in (1000, 10000, 100000):
    kept, z_hat, se = measure(keep, shots, rng)
    print(f"{shots:6d} shots: kept {kept:5d}, <Z> = {z_hat:.4f} +- {se:.4f}")
print(f"Shots for +-0.01 on the textbook system: {shots_needed(0.8, keep.sum(), 0.01):.0f}")

# The price of kappa: A = [[1, c], [c, 1]], b along the largest eigenvector,
# C = lam_min and a perfect clock, so P(kept) = (lam_min / lam_max)^2.
print(" kappa   P(kept)   shots for +-0.01")
kappas, costs = [], []
for c in (0.2, 0.5, 0.8, 0.9, 0.95, 0.98):
    lo, hi = 1 - c, 1 + c
    p = (lo / hi) ** 2
    kappas.append(hi / lo)
    costs.append(shots_needed(0.0, p, 0.01))
    print(f"{hi / lo:6.1f}  {p:8.5f}  {costs[-1]:16,.0f}")

plt.loglog(kappas, costs, "o-", label="post-selection, about kappa^2")
plt.loglog(kappas, [1e4 * k for k in kappas], "--", label="with amplitude amplification, about kappa")
plt.xlabel("condition number kappa")
plt.ylabel("circuit runs for +-0.01 on <Z>")
plt.legend()
plt.title("What a hard matrix costs")`

const STEP4_MAIN = `from qiskit import transpile
from qiskit_aer import AerSimulator
from qiskit_aer.noise import NoiseModel, depolarizing_error

BASIS = ["cx", "rz", "sx", "x"]
print(" n  model  Qiskit")
for n in range(2, 6):
    qc = transpile(hhl_circuit(OFFGRID, B, n, T, 0.46), basis_gates=BASIS, optimization_level=1, seed_transpiler=0)
    print(f"{n:2d}  {cx_model(n):5d}  {qc.count_ops().get('cx', 0):6d}")

EPS, SHOTS = 0.01, 20000
noise = NoiseModel()
noise.add_all_qubit_quantum_error(depolarizing_error(EPS, 2), ["cx"])
sim = AerSimulator(noise_model=noise, seed_simulator=1)
z_exact = classical(OFFGRID, B)[5]
print(f"off-grid, C = 0.46, {EPS:.0%} CNOT error, exact <Z> = {z_exact:.4f}")
print(" n  <Z> ideal  <Z> model  <Z> Aer  error at 10,000 shots: model  Aer")
for n in range(2, 6):
    p_anc, keep, keep0, xk = hhl(OFFGRID, B, n, T, 0.46)
    pk, zm = flip_model(keep, keep0, n, EPS)
    qc = hhl_circuit(OFFGRID, B, n, T, 0.46)
    qc.measure_all()
    counts = sim.run(transpile(qc, basis_gates=BASIS, optimization_level=1, seed_transpiler=0), shots=SHOTS).result().get_counts()
    k = [0, 0]
    for bits, c in counts.items():
        v = int(bits, 2)
        if (v >> (n + 1)) & 1 and (v >> 1) & (2 ** n - 1) == 0:
            k[v & 1] += c
    za = (k[0] - k[1]) / sum(k)
    error = lambda z, p: np.sqrt((z - z_exact) ** 2 + (1 - z ** 2) / (10000 * p))
    print(f"{n:2d}  {(keep[0] - keep[1]) / keep.sum():9.4f}  {zm:9.4f}  {za:7.4f}  {error(zm, pk):27.4f}  {error(za, sum(k) / SHOTS):.4f}")`

const pyHead = (title, line) => `# ${title}
# ${line}

${HEADER}`

const stderrMessage = (stderr) => {
  if (/invalid value encountered in (arcsin|sqrt)/.test(stderr)) return 'arcsin was given a number above 1: the turn C / lam_hat must be capped at 1 with np.minimum, because a sine cannot exceed 1.'
  if (/divide by zero/.test(stderr)) return 'A division by zero: clock value y = 0 reads lam_hat = 0, so leave f(0) = 0 and compute C / lam_hat only for y >= 1.'
  return 'Fix the error above first.'
}

export default {
    slug: 'hhl-linear-systems',
    level: 'advanced',
    levelLabel: 'Advanced',
    tag: 'Linear Systems',
    title: 'HHL Algorithm for Solving Small Linear Systems',
    estimate: '90 to 120 min',
    summary:
      'The HHL algorithm (Harrow, Hassidim and Lloyd, 2009) takes a linear system A x = b and prepares a quantum state whose amplitudes are proportional to the solution x. It never writes x down. It finds the eigenvalues of A with quantum phase estimation, divides each part of b by its eigenvalue using a rotation of one extra qubit, and keeps only the runs where that qubit reads 1. For a sparse, well-conditioned A whose state |b\\rangle is cheap to prepare, it does this in time that grows with \\log N instead of N. That is an exponential speed-up, and every condition in that sentence matters. You will write the whole circuit as your own exact simulator for a 2\\times 2 system and match Qiskit to rounding error. Then you will see what an eigenvalue between clock levels does to the answer, read the answer from shots the way hardware must, price the condition number in circuit runs, count the CNOTs, and test a noise model against Qiskit Aer.',
    concepts: ['Quantum phase estimation', 'Eigenvalue inversion', 'Post-selection', 'Condition number', 'Readout cost', 'Gate counts and noise'],
    objectives: [
      'Solve a 2\\times 2 system through its eigenvalues, and write the clock distribution phase estimation leaves for an eigenvalue on or between clock levels.',
      'Derive the kept amplitude C\\sum_y P_j(y)/\\hat\\lambda(y) for each eigencomponent, simulate the whole circuit, and match Qiskit to 10^{-15}.',
      'Choose the evolution time t and the constant C, and explain what goes wrong when the largest eigenvalue wraps past the clock or C exceeds the smallest eigenvalue.',
      'Show that fidelity 0.99 can still leave \\langle Z\\rangle off by 0.17, and find the clock size that fixes it.',
      'Estimate \\langle Z\\rangle from shots with an error bar, and show the runs needed grow as \\kappa^2.',
      'Count the circuit\'s CNOTs exactly, build a noise model from how a CNOT error flips qubits, and say how far it is from Qiskit Aer and in which direction.',
      'State the four conditions under which HHL is fast, and why a 2\\times 2 demo has no advantage.',
    ],
    steps: [
      {
        title: 'What HHL computes, and what it hands back',
        workbench: 'lab',
        body:
          'Take a Hermitian matrix A, one equal to its own conjugate transpose, so it has real eigenvalues \\lambda_j and orthonormal eigenvectors |u_j\\rangle with A|u_j\\rangle = \\lambda_j|u_j\\rangle. Write the right-hand side as a normalised state |b\\rangle = \\sum_j \\beta_j|u_j\\rangle. Then the solution is x = A^{-1}b = \\sum_j (\\beta_j/\\lambda_j)|u_j\\rangle: each eigencomponent of b divided by its own eigenvalue. HHL does exactly that division, with gates, and leaves the normalised x as a quantum state |x\\rangle. Worked example, the textbook system: A has 1 on the diagonal and -1/3 off it, and b = (1, 0). Its eigenvalues are 2/3 and 4/3, so the condition number \\kappa = \\lambda_{max}/\\lambda_{min} = 2. Solving gives x = (9/8)(1, 1/3) = (1.125, 0.375), which normalises to (0.9487, 0.3162). A measurement of |x\\rangle gives 0 with probability 0.9487^2 = 0.9 and 1 with probability 0.1. So HHL does not hand you x. It hands you a state you can measure, and the honest output is one number such as \\langle Z\\rangle = x_0^2 - x_1^2 = 0.8. Reading every entry of an N-entry x would need about N runs, which would cancel any speed-up.',
      },
      {
        title: 'Eigenvalues become phases',
        workbench: 'code',
        body:
          'Phase estimation needs a unitary, so HHL uses U = e^{iAt} for a chosen time t. U has the same eigenvectors as A, and turns eigenvalue \\lambda into the phase e^{i\\lambda t} = e^{2\\pi i\\varphi} with \\varphi = \\lambda t/2\\pi. With n clock qubits, N = 2^n, phase estimation leaves amplitude \\alpha(y) = \\tfrac{1}{N}\\sum_{k=0}^{N-1} e^{2\\pi i k(\\varphi - y/N)} on clock value y. When N\\varphi is a whole number this is 1 at y = N\\varphi and 0 elsewhere. Otherwise it spreads over the neighbouring values. Clock value y stands for the eigenvalue \\hat\\lambda(y) = 2\\pi y/(Nt), which the Lab writes \\lambda(y), so the clock covers 0 up to \\Lambda = 2\\pi/t. An eigenvalue at or above \\Lambda wraps round and reads as a small one, so t must be chosen from a known bound on the largest eigenvalue. Worked example: t = 3\\pi/4 gives \\Lambda = 8/3, and for the textbook system \\varphi = (2/3)(3\\pi/4)/2\\pi = 1/4 and 1/2. With n = 2 these are y = 1 and y = 2 exactly, each with probability \\tfrac{1}{2}. The off-grid system (1.2 and 0.8 on the diagonal, 0.5 off it) has eigenvalues 0.4615 and 1.5385, which sit 1.38 and 4.62 levels up a 3-qubit clock. Code step 1 prints their spread: 0.1993 on y = 1, 0.0877 on y = 2, 0.4183 on y = 5 and 0.1693 on y = 4, with the rest scattered.',
      },
      {
        title: 'Divide with a rotation, then undo the estimate',
        workbench: 'code',
        body:
          'Now add an ancilla qubit and turn it by RY(2\\arcsin f(y)), with f(y) = C/\\hat\\lambda(y), for each clock value. That puts amplitude C/\\hat\\lambda on the ancilla reading 1: the division. A sine cannot exceed 1, so C may be no larger than the smallest eigenvalue. A larger C is capped at 1 and under-weights that eigencomponent. y = 0 is given no turn. The turn is one uniformly controlled RY, a single gate whose angle is picked by the clock value. Then run phase estimation backwards. If the clock read the eigenvalue exactly, this returns the clock to 0. In general the amplitude left on clock 0, ancilla 1, for eigencomponent j is \\beta_j\\sum_y |\\alpha_j(y)|^2 f(y). So HHL divides by an average of 1/\\hat\\lambda over the clock spread, not by 1/\\lambda. Keeping only runs with the ancilla at 1 and the clock at 0 leaves |x\\rangle up to that error. Worked example, the textbook system with C = 2/3: f(1) = 1 and f(2) = \\tfrac{1}{2}, and \\beta_1 = \\beta_2 = 1/\\sqrt{2} with u_1 = (1, 1)/\\sqrt{2}, u_2 = (1, -1)/\\sqrt{2}. The kept amplitudes are \\tfrac{1}{2}(1, 1) + \\tfrac{1}{4}(1, -1) = (0.75, 0.25), kept with probability 0.75^2 + 0.25^2 = 0.625, and (0.75, 0.25) is proportional to x. Code step 2 matches this against Qiskit\'s statevector.',
      },
      {
        title: 'Clock size, and why the clock filter matters',
        workbench: 'lab',
        body:
          'Fidelity |\\langle x_{HHL}|x\\rangle|^2 measures how close the kept state is. It is not what you read. For the off-grid system with C = 0.46, code step 2 prints fidelity 0.9017 at n = 2, and 0.9900 at n = 3 while \\langle Z\\rangle reads 0.6080 against the exact 0.4382. \\langle Z\\rangle only comes within 0.01 at n = 6 (0.4365). Setting C = 0.67, above the smallest eigenvalue, holds the fidelity at 0.9771 even at n = 6, because the cap is a systematic error that a finer clock cannot remove. The clock filter matters too. In the Lab, set the Clock module to keep every ancilla-1 run: on the ill-conditioned system with C = 0.10 and n = 4, the fidelity falls from 0.752 to 0.621 and \\langle Z\\rangle from 0.850 to 0.548, against the exact 0.883, because runs whose clock still holds junk from an inexact estimate are let through. Try it in the Lab: load the off-grid system, set C below the smallest eigenvalue, and follow the coach until \\langle Z\\rangle is right.',
      },
      {
        title: 'Reading the answer costs runs',
        workbench: 'code',
        body:
          'Each run gives one bit, and only a fraction P(kept) of runs is kept. From K kept runs, \\langle Z\\rangle has standard error \\sqrt{(1 - z^2)/K}, and K \\approx S\\,P(kept) for S shots. So a target error \\epsilon needs S = (1 - z^2)/(\\epsilon^2 P(kept)) shots. For the textbook system that is 0.36/(10^{-4} \\times 0.625) = 5760 shots for \\pm 0.01. P(kept) is \\sum_j|\\beta_j|^2 (C/\\lambda_j)^2 with a perfect clock. It is at least (C/\\lambda_{max})^2, and with the best C = \\lambda_{min} that floor is 1/\\kappa^2, reached when b lies along the eigenvector of the largest eigenvalue. Code step 3 prices it: \\kappa = 19 needs 3{,}610{,}000 shots for \\pm 0.01, and \\kappa = 99 needs 98{,}010{,}000. Amplitude amplification, a Grover-style repetition of the circuit and its inverse, cuts the cost of a rare kept run from about \\kappa^2 to about \\kappa repetitions, at the price of a deeper circuit.',
      },
      {
        title: 'What the circuit costs',
        workbench: 'code',
        body:
          'Count CNOTs after transpiling to the gates IBM devices run. Phase estimation has n controlled powers of U at 2 CNOTs each (any controlled one-qubit unitary needs 2), n(n-1)/2 controlled phases at 2, and \\lfloor n/2\\rfloor swaps at 3. It runs twice, forwards and back. The rotation, as one uniformly controlled RY, costs 2^n. The total 2(2n + n(n-1) + 3\\lfloor n/2\\rfloor) + 2^n is 22, 38, 68, 104 and 166 for n = 2 to 6, which code step 4 checks against Qiskit for a generic matrix. Two other choices cost more. Writing the rotation as one multi-controlled RY per clock value, as many tutorials do, gives the same state at 52 CNOTs for n = 2 and 3612 for n = 6. Placing the qubits in a line, where only neighbours can interact, adds swaps: 35 CNOTs at n = 2 and 571 at n = 6. There is a larger cost that no count here includes. The controlled powers of e^{iAt} were computed classically from a 2\\times 2 matrix, which is already as much work as solving the system. For a large sparse A they must come from Hamiltonian simulation, and that is where most of a real HHL circuit goes.',
      },
      {
        title: 'Noise, and the best clock for a device',
        workbench: 'lab',
        body:
          'A two-qubit depolarising error replaces the gate\'s output, with probability \\epsilon, by one of the 15 non-identity two-qubit Pauli errors at random; 8 of them flip a given qubit (an X or Y on it). The flip model sorts runs by what was flipped. A flipped clock qubit leaves the clock away from 0, so the filter discards the run. A flipped system qubit makes the answer bit random. An odd number of ancilla flips passes off a run from the ancilla-0 branch as a kept one. That branch is large when \\kappa is, so at 1\\% CNOT error the ill-conditioned system\'s kept runs are mostly impostors. Code step 4 compares the model with Qiskit Aer on the off-grid system at 1\\%. They agree within 0.011 at n = 2, but at n = 5 the model reads 0.4878 where Aer reads 0.3701. The model is optimistic, because a real error also spreads through the gates after it. The best clock trades a sharper eigenvalue against more CNOTs. For 10{,}000 shots the model picks n = 5 (\\pm 0.054) and Aer\'s own numbers pick n = 4 (\\pm 0.022). Use the model to narrow the choice and a fuller simulation to make it. In the Lab, give the CNOTs 1\\% error and read the sweep in the Hardware module.',
      },
      {
        title: 'Where the speed-up is, and where it is not',
        body:
          'For an N\\times N matrix with at most s non-zero entries per row, HHL runs in time growing as \\log(N)\\,s^2\\kappa^2/\\epsilon. Later algorithms bring this to about \\kappa\\log(1/\\epsilon) (Childs, Kothari and Somma, 2017; Costa and others, 2022). The classical conjugate gradient method takes about N s\\sqrt{\\kappa}\\log(1/\\epsilon). The gap is exponential in N only if four things hold, which Aaronson\'s note Read the fine print (2015) lists. First, |b\\rangle must be prepared in about \\log N steps, though loading N arbitrary numbers generally costs N. Second, e^{iAt} must be simulable cheaply, which needs A sparse or otherwise structured. Third, \\kappa must stay small, since every factor of \\kappa costs runs. Fourth, you must want a few numbers like \\langle x|M|x\\rangle, not x itself. When A is low-rank and b can be sampled classically, Tang (2018) and later work found classical algorithms that also run in time polynomial in \\log N, removing the gap there. HHL is BQP-complete, meaning any quantum computation can be phrased as a linear system it solves, so some exponential advantage is believed to remain in general. A 2\\times 2 system has none: you solved it by hand in step 1.',
      },
    ],
    codeTrack: [
      {
        title: 'The exact answer, and the clock',
        goal: 'Write the classical solution through the eigenvalues (\\kappa, the normalised x and \\langle Z\\rangle), and the clock distribution phase estimation leaves for one eigenvalue. The textbook system should give \\kappa = 2 and \\langle Z\\rangle = 0.8, its clock should read y = 1 and 2 half the time each, and both clocks should match Qiskit to rounding error.',
        hint: 'classical: lam, V = np.linalg.eigh(A); beta = V.T @ (b / |b|); x = V @ (beta / lam), then normalise; kappa = lam[-1] / lam[0]; z = x[0]**2 - x[1]**2. qpe_probs: phi = lam * t / (2 pi); for each y the amplitude is the mean over k = 0..N-1 of exp(2 pi i k (phi - y / N)); return its squared magnitude.',
        code: `${pyHead('Step 1: the exact answer, and what phase estimation does to an eigenvalue', 'Two 2x2 systems: one with eigenvalues on the clock levels, one between them.')}

def classical(A, b):
    """The exact answer. Returns the eigenvalues (ascending), the eigenvectors as
    columns, b in the eigenbasis, the normalised solution x, kappa, and
    <Z> = x0^2 - x1^2 of the normalised x."""
    # TODO: diagonalise A and divide each eigencomponent of b by its eigenvalue
    return np.ones(2), np.eye(2), B, B, 1.0, 0.0

def qpe_probs(lam, n, t):
    """P(clock = y) after phase estimation of one eigenvalue: with phi = lam t / 2 pi,
    the amplitude on y is (1/N) sum_k exp(2 pi i k (phi - y/N))."""
    # TODO
    p = np.zeros(2 ** n)
    p[0] = 1.0
    return p

${QISKIT_QPE}

${STEP1_MAIN}
`,
        solution: `${pyHead('Step 1: the exact answer, and what phase estimation does to an eigenvalue', 'Two 2x2 systems: one with eigenvalues on the clock levels, one between them.')}

${CLASSICAL}

${QPE_PROBS}

${QISKIT_QPE}

${STEP1_MAIN}
`,
        validate: ({ stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: stderrMessage(stderr) }
          const k1 = num(stdout, /textbook: .*kappa = ([\d.]+)/)
          const z1 = num(stdout, /textbook: .*<Z> = (-?[\d.]+)/)
          const k2 = num(stdout, /off-grid: .*kappa = ([\d.]+)/)
          const g1 = num(stdout, /textbook clock.*largest gap to Qiskit ([\d.e+-]+)/)
          const g2 = num(stdout, /off-grid clock.*largest gap to Qiskit ([\d.e+-]+)/)
          if (k1 === null || k2 === null || g1 === null || g2 === null) return { pass: false, message: 'Print both systems and both clock lines.' }
          if (k1 === 1) return { pass: false, message: 'classical still returns placeholders. Diagonalise A with np.linalg.eigh and divide each part of b by its eigenvalue.' }
          if (!near(k1, 2, 1e-4) || !near(z1, 0.8, 1e-4)) return { pass: false, message: `The textbook system has kappa = 2 and <Z> = 0.8; you have ${k1} and ${z1}. Normalise x before taking x0^2 - x1^2.` }
          if (!near(k2, 3.3337, 2e-3)) return { pass: false, message: `The off-grid system has kappa = 3.3337; you have ${k2}.` }
          if (/textbook clock, n = 2: \[0\.\s+0\.\s+0\.5\s+0\.5\]/.test(stdout)) return { pass: false, message: 'Your clock peaks at y = 2 and 3 instead of 1 and 2: the phase is phi - y/N, not phi + y/N.' }
          if (g1 > 1e-10 || g2 > 1e-10) return { pass: false, message: `Your clock distribution is off from Qiskit's by ${Math.max(g1, g2)}. The amplitude on y is the mean over k of exp(2 pi i k (phi - y/N)), with phi = lam t / (2 pi).` }
          return { pass: true, message: 'The textbook clock reads 1 and 2 exactly, half the time each; the off-grid eigenvalues spread over neighbouring values. Your formula matches Qiskit. Next, the whole circuit.' }
        },
      },
      {
        title: 'The whole circuit, as your own simulator',
        goal: 'Write the ancilla turn f(y) = \\min(1, C/\\hat\\lambda(y)) and the exact simulator of the circuit, both ancilla branches. Match Qiskit\'s statevector, recover the textbook amplitudes (0.75, 0.25), and watch \\langle Z\\rangle approach 0.4382 on the off-grid system as the clock grows.',
        hint: 'rotation: f = zeros(N); for y >= 1, f[y] = min(1, C / (2 pi y / (N t))). hhl: for each eigenvalue, P_j = qpe_probs(lam_j, n, t); g1_j = P_j @ f and g0_j = P_j @ sqrt(1 - f**2); the clock-0 amplitudes are V @ (beta * g1) and V @ (beta * g0); P(ancilla 1) = sum_j beta_j^2 (P_j @ f**2).',
        code: `${pyHead('Step 2: the whole circuit, as your own simulator', 'Rotate the ancilla by C / lam_hat, undo the estimate, keep ancilla 1 and clock 0.')}

${CLASSICAL}

${QPE_PROBS}

def rotation(n, t, C):
    """f(y) = min(1, C / lam_hat(y)) for y >= 1, and 0 for y = 0 (no turn)."""
    # TODO
    return np.zeros(2 ** n)

def hhl(A, b, n, t, C):
    """Run the circuit exactly. Each eigencomponent j spreads over the clock as
    P_j(y); the ancilla turns by f(y); undoing the estimate leaves clock 0 with
    amplitude sum_y P_j(y) f(y) on the ancilla-1 branch and sum_y P_j(y) sqrt(1 - f^2)
    on the ancilla-0 branch. Returns P(ancilla 1), the kept probabilities
    [P(keep, system 0), P(keep, system 1)], the same for ancilla 0 and clock 0,
    and the kept state normalised."""
    # TODO
    return 0.0, np.zeros(2), np.zeros(2), np.zeros(2)

${QISKIT_QPE}

${QISKIT_HHL}

${STEP2_MAIN}
`,
        solution: `${pyHead('Step 2: the whole circuit, as your own simulator', 'Rotate the ancilla by C / lam_hat, undo the estimate, keep ancilla 1 and clock 0.')}

${CLASSICAL}

${QPE_PROBS}

${ROTATION}

${HHL}

${QISKIT_QPE}

${QISKIT_HHL}

${STEP2_MAIN}
`,
        validate: ({ stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: stderrMessage(stderr) }
          const gap = num(stdout, /Largest gap to the Qiskit circuit: ([\d.e+-]+)/)
          const pk = num(stdout, /textbook, n = 2: .*P\(kept\) = ([\d.]+)/)
          const rows = Object.fromEntries([...stdout.matchAll(/^\s*([2-6])\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+(-?[\d.]+)\s*$/gm)]
            .map((m) => [m[1], { fid: parseFloat(m[4]), z: parseFloat(m[5]) }]))
          const clip = num(stdout, /n = 6: fidelity ([\d.]+)/)
          if (gap === null || pk === null || clip === null || Object.keys(rows).length < 5) return { pass: false, message: 'Print the Qiskit gap, the textbook line, the off-grid table for n = 2 to 6 and the C = 0.67 line.' }
          if (pk === 0) return { pass: false, message: 'Nothing is kept yet. Write rotation (f(y) = min(1, C / lam_hat(y)), zero at y = 0) and hhl.' }
          if (gap > 1e-10) return { pass: false, message: `Your simulator is off from Qiskit's statevector by ${gap}. The clock-0 amplitude of eigencomponent j is beta_j times sum_y P_j(y) f(y) on the ancilla-1 branch and beta_j times sum_y P_j(y) sqrt(1 - f(y)^2) on the ancilla-0 branch; P(ancilla 1) uses f(y)^2.` }
          if (!near(pk, 0.625, 1e-4)) return { pass: false, message: `The textbook system should be kept with probability 0.625; you have ${pk}.` }
          if (!near(rows[3].fid, 0.99, 2e-4) || !near(rows[3].z, 0.608, 2e-4) || !near(rows[6].z, 0.4365, 2e-4)) return { pass: false, message: 'The off-grid table should show fidelity 0.9900 and <Z> 0.6080 at n = 3, and <Z> 0.4365 at n = 6.' }
          if (!near(clip, 0.9771, 2e-4)) return { pass: false, message: `With C = 0.67 the n = 6 fidelity should be held at 0.9771 by the cap; you have ${clip}.` }
          return { pass: true, message: 'Your simulator matches Qiskit to rounding error. Note the off-grid table: fidelity 0.990 at n = 3 while <Z> still reads 0.608 against 0.438, and a C above the smallest eigenvalue caps the fidelity at 0.977 however fine the clock. Next, read the answer the way hardware must.' }
        },
      },
      {
        title: 'Read the answer from shots, and price kappa',
        goal: 'Write the measurement: draw shots, keep the ones with the ancilla at 1 and the clock at 0, and estimate \\langle Z\\rangle with its standard error. Then write the shot count a target error needs. The textbook system needs 5760 shots for \\pm 0.01, and the cost table should grow as \\kappa^2.',
        hint: 'measure: k0, k1, rest = rng.multinomial(shots, [keep[0], keep[1], 1 - keep.sum()]); kept = k0 + k1; z = (k0 - k1) / kept; se = sqrt((1 - z**2) / kept). shots_needed: (1 - z**2) / (eps**2 * p_kept).',
        code: `${pyHead('Step 3: read the answer from shots, and price kappa', 'HHL hands back one number per run. Most runs are thrown away.')}

${CLASSICAL}

${QPE_PROBS}

${ROTATION}

${HHL}

def measure(keep, shots, rng):
    """Draw shots runs. Each is kept with system bit 0 with probability keep[0],
    kept with bit 1 with probability keep[1], else thrown away. Returns the number
    kept, the estimate of <Z> from them, and its standard error sqrt((1 - z^2) / kept)."""
    # TODO
    return 0, 0.0, float("inf")

def shots_needed(z, p_kept, eps):
    """Shots for a standard error eps on <Z>: (1 - z^2) / (eps^2 P(kept))."""
    # TODO
    return 0.0

${STEP3_MAIN}
`,
        solution: `${pyHead('Step 3: read the answer from shots, and price kappa', 'HHL hands back one number per run. Most runs are thrown away.')}

${CLASSICAL}

${QPE_PROBS}

${ROTATION}

${HHL}

${MEASURE}

${STEP3_MAIN}
`,
        validate: ({ stdout, stderr, imageCount }) => {
          if (stderr && stderr.trim()) return { pass: false, message: stderrMessage(stderr) }
          const big = stdout.match(/100000 shots: kept\s+(\d+), <Z> = (-?[\d.]+) \+- ([\d.inf]+)/)
          const need = num(stdout, /Shots for \+-0\.01 on the textbook system: ([\d.]+)/)
          const k99 = stdout.match(/^\s*99\.0\s+[\d.]+\s+([\d,]+)\s*$/m)
          if (!big || need === null || !k99) return { pass: false, message: 'Print the three shot lines, the textbook shot count and the kappa table.' }
          const kept = Number(big[1])
          const z = parseFloat(big[2])
          const se = parseFloat(big[3])
          if (kept === 0) return { pass: false, message: 'measure still keeps nothing. Draw the shots with rng.multinomial over (kept with bit 0, kept with bit 1, thrown away).' }
          if (Math.abs(kept - 62500) > 800) return { pass: false, message: `About 62,500 of 100,000 shots should be kept (P = 0.625); you kept ${kept}.` }
          if (Math.abs(z - 0.8) > 0.01) return { pass: false, message: `From 100,000 shots <Z> should be within 0.01 of 0.8; you have ${z}. It is (kept with 0 minus kept with 1) over the number kept.` }
          if (near(se, Math.sqrt((1 - z * z) / 100000), 2e-5)) return { pass: false, message: 'Your standard error divides by all the shots. Only the kept runs carry information: divide by the number kept.' }
          if (!near(se, Math.sqrt((1 - z * z) / kept), 2e-4)) return { pass: false, message: `The standard error should be sqrt((1 - z^2) / kept) = ${Math.sqrt((1 - z * z) / kept).toFixed(4)}; you have ${se}.` }
          if (near(need, 3600, 1)) return { pass: false, message: 'shots_needed gives 3600, the count for keeping every run. Divide by P(kept) too.' }
          if (!near(need, 5760, 1)) return { pass: false, message: `The textbook system needs (1 - 0.64) / (0.01^2 x 0.625) = 5760 shots; you have ${need}.` }
          if (Number(k99[1].replace(/,/g, '')) !== 98010000) return { pass: false, message: 'At kappa = 99 the table should need 98,010,000 shots.' }
          if (!imageCount) return { pass: false, message: 'No chart was made. Leave the plotting lines at the end as they are.' }
          return { pass: true, message: `${kept.toLocaleString()} of 100,000 runs kept give <Z> = ${z} +- ${se}. At kappa = 99 the same +-0.01 costs 98 million runs: the kappa^2 cost of post-selection. Next, what a run costs in gates, and what noise does to it.` }
        },
      },
      {
        title: 'Count the gates, add noise, and check against Aer',
        goal: 'Write the CNOT count of the circuit and check it against Qiskit\'s transpiler for 2 to 5 clock qubits. Then write the flip model of CNOT noise and compare its \\langle Z\\rangle with a Qiskit Aer run at 1\\% CNOT error: say which way the model errs, and which clock size each picks.',
        hint: 'cx_model: 2 * (2n + n(n - 1) + 3 * (n // 2)) + 2**n. flip_model: no_clock = (1 - 12 eps/15)^gcc * (1 - 8 eps/15)^(gcb + gca); p_sys = 1 - (1 - 4 eps/15)^gcb; p_flip = 0.5 * (1 - (1 - 8 eps/15)^gca); mix(v) = (1 - p_sys) v + p_sys sum(v) / 2; p = no_clock ((1 - p_flip) mix(keep) + p_flip mix(keep0)) + (1 - no_clock) / 2^(n + 2).',
        code: `${pyHead('Step 4: count the gates, add noise, and check against Aer', 'More clock qubits sharpen the answer and add CNOTs.')}

${CLASSICAL}

${QPE_PROBS}

${ROTATION}

${HHL}

def cx_model(n):
    """CNOTs after transpiling: twice the phase estimation (n controlled U powers at
    2 CNOTs, n(n - 1)/2 controlled phases at 2, n // 2 swaps at 3) plus the
    uniformly controlled RY at 2^n."""
    # TODO
    return 0

def flip_model(keep, keep0, n, eps):
    """Each CNOT fails with probability eps and applies one of 15 Paulis: 8 flip a
    given qubit, 12 flip at least one of two. A flipped clock qubit sends the run
    out of the filter; a flipped system qubit (in the 4n clock-system CNOTs)
    randomises the answer; an odd number of ancilla flips (in the 2^n
    clock-ancilla CNOTs) reports the ancilla-0 branch instead. Returns the noisy
    P(kept) and <Z> of the kept runs."""
    # TODO
    return keep.sum(), (keep[0] - keep[1]) / keep.sum()

${QISKIT_QPE}

${QISKIT_HHL}

${STEP4_MAIN}
`,
        solution: `${pyHead('Step 4: count the gates, add noise, and check against Aer', 'More clock qubits sharpen the answer and add CNOTs.')}

${CLASSICAL}

${QPE_PROBS}

${ROTATION}

${HHL}

${COST}

${QISKIT_QPE}

${QISKIT_HHL}

${STEP4_MAIN}
`,
        validate: ({ stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: stderrMessage(stderr) }
          const cx = [...stdout.matchAll(/^\s*([2-5])\s+(\d+)\s+(\d+)\s*$/gm)].map((m) => m.slice(1, 4).map(Number))
          const rows = [...stdout.matchAll(/^\s*([2-5])\s+(-?[\d.]+)\s+(-?[\d.]+)\s+(-?[\d.]+)\s+([\d.]+)\s+([\d.]+)\s*$/gm)]
            .map((m) => ({ n: Number(m[1]), ideal: parseFloat(m[2]), model: parseFloat(m[3]), aer: parseFloat(m[4]), em: parseFloat(m[5]), ea: parseFloat(m[6]) }))
          if (cx.length < 4 || rows.length < 4) return { pass: false, message: 'Print the CNOT table and the noise table for n = 2 to 5.' }
          if (cx.every((r) => r[1] === 0)) return { pass: false, message: 'cx_model still returns 0. Count the phase estimation twice (2n + n(n - 1) + 3 (n // 2) CNOTs each way) and add 2^n for the rotation.' }
          const bad = cx.find((r) => r[1] !== r[2])
          if (bad) return { pass: false, message: `At n = ${bad[0]} your count is ${bad[1]} and Qiskit's is ${bad[2]}. Each way, phase estimation has n controlled powers at 2, n(n - 1)/2 controlled phases at 2 and n // 2 swaps at 3; the rotation costs 2^n once.` }
          if (rows.every((r) => r.model === r.ideal)) return { pass: false, message: 'flip_model still returns the ideal <Z>. Write the three kinds of flip: clock (run thrown away), system (random answer) and ancilla (the ancilla-0 branch passes as kept).' }
          const by = Object.fromEntries(rows.map((r) => [r.n, r]))
          if (!near(by[2].model, 0.7854, 2e-3) || !near(by[5].model, 0.4878, 2e-3)) return { pass: false, message: `The flip model should give <Z> = 0.7854 at n = 2 and 0.4878 at n = 5; you have ${by[2].model} and ${by[5].model}. Check the exponents: 12 eps/15 per clock-clock CNOT, 8 eps/15 per CNOT with one clock qubit, 4 eps/15 for a system or ancilla flip that leaves the clock alone, and only an odd number of ancilla flips counts.` }
          const pickM = rows.reduce((b, r) => (r.em < b.em ? r : b)).n
          const pickA = rows.reduce((b, r) => (r.ea < b.ea ? r : b)).n
          return { pass: true, message: `Project done. Your count matches Qiskit at every size. The model agrees with Aer at n = 2 and reads ${(by[5].model - by[5].aer).toFixed(3)} too high at n = 5, because a real error spreads through the gates after it. For 10,000 shots the model picks n = ${pickM} and Aer picks n = ${pickA}.` }
        },
      },
    ],
    challenges: [
      'Solve a 4\\times 4 system with two system qubits: build the circuit in Qiskit with A = diag(1, 2, 3, 4) rotated by a random orthogonal matrix, pick t so the clock covers 0 to 5, and find the clock size that brings \\langle Z\\otimes I\\rangle within 0.01.',
      'Add amplitude amplification: reflect about the kept subspace and about the start state, and show that about \\kappa rounds, not \\kappa^2 runs, are needed to find a kept run when b lies along the largest eigenvector. For \\kappa = 9 compare the two counts.',
      'Replace the classically computed e^{iAt} with a first-order Trotter product e^{iA_1 t/r}e^{iA_2 t/r} repeated r times, splitting A into its diagonal and off-diagonal parts. How large must r be before the off-grid \\langle Z\\rangle moves by less than 0.01, and what does it do to the CNOT count?',
      'Write the flip model for the rule that reads only the ancilla, and find the CNOT error at which keeping only clock 0 starts to beat it on the off-grid system.',
      'Read Aaronson\'s Read the fine print (2015) and pick a real application of HHL that has been proposed. Which of the four conditions does it fail, or meet?',
    ],
    expectedOutput:
      'Code step 1 prints \\kappa = 2.0000 and \\langle Z\\rangle = 0.8000 for the textbook system (x = (0.9487, 0.3162)) and \\kappa = 3.3338, \\langle Z\\rangle = 0.4382 for the off-grid one (x = (0.848, -0.53)). The textbook clock reads [0, 0.5, 0.5, 0], the off-grid clock spreads (0.4183 on y = 5, 0.1993 on y = 1), and both match Qiskit to about 10^{-15}. Step 2 matches the whole circuit to 3.6\\times 10^{-15}, keeps the textbook system with probability 0.625 and amplitudes (0.75, 0.25), and on the off-grid system with C = 0.46 prints \\langle Z\\rangle 0.8873, 0.6080, 0.5349, 0.5121, 0.4365 for n = 2 to 6, with fidelity 0.9900 already at n = 3; C = 0.67 holds the fidelity at 0.9771. Step 3 keeps 62{,}448 of 100{,}000 shots for \\langle Z\\rangle = 0.8002 \\pm 0.0024, needs 5760 shots for \\pm 0.01, and prices \\kappa = 19 at 3{,}610{,}000 and \\kappa = 99 at 98{,}010{,}000 shots, with a log-log chart of both scalings. Step 4 counts 22, 38, 68 and 104 CNOTs for n = 2 to 5, equal to Qiskit, and at 1\\% CNOT error gives a model \\langle Z\\rangle of 0.7854, 0.5591, 0.5053, 0.4878 against Aer\'s 0.7963, 0.5299, 0.4287, 0.3701: the model picks n = 5, Aer n = 4. In the Lab, the coach takes you from the textbook run through noise to the ill-conditioned system, where ancilla flips swamp the kept runs.',
    paper: {
      cite: 'Quantum algorithm for linear systems of equations by Harrow, Hassidim & Lloyd (2009)',
      arxiv: '0811.3171',
    },
}

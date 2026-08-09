// Brief, guided code track and lab wiring for one project workspace.
// One module per project so /projects/:slug downloads only its own brief —
// see ../projectWorkspaces.js for the loader that maps slugs to these files.

export default {
    slug: 'portfolio-optimization-quantum-finance',
    level: 'intermediate',
    levelLabel: 'Intermediate',
    tag: 'Finance',
    title: 'Portfolio Optimization with QAOA / VQE (Quantum Finance)',
    summary:
      'Choose the basket of assets that earns the most return for the least risk — the classic mean-variance problem at the heart of finance. You encode "asset i is in or out" as a binary variable x_i \\in \\{0,1\\} and minimize the QUBO energy E(x) = q\\,x^{T}\\Sigma x - \\mu^{T}x + \\lambda(\\sum_i x_i - B)^2, where \\mu are expected returns, \\Sigma is the covariance, q is your risk aversion, B is the budget (how many to hold) and \\lambda enforces it. That QUBO maps straight onto an Ising Hamiltonian you can solve with QAOA or VQE, then benchmark against the exact classical eigensolver. The Lab lets you build your own market, set the trade-offs, and watch both quantum solvers hunt for the optimal portfolio.',
    estimate: '45 to 60 min',
    concepts: ['QUBO / Ising encoding', 'Mean-variance optimization', 'Penalty constraints', 'QAOA vs VQE', 'Risk-return trade-off'],
    objectives: [
      'Encode portfolio selection as a QUBO E(x) = q\\,x^{T}\\Sigma x - \\mu^{T}x + \\lambda(\\sum_i x_i - B)^2 and brute-force the exact optimum.',
      'Map the QUBO to an Ising Hamiltonian (x_i = (1 - Z_i)/2) of Z and ZZ terms.',
      'Solve it with QAOA: alternate the cost and mixer layers and tune the angles to minimize the energy.',
      'Solve the same Hamiltonian with a VQE hardware-efficient ansatz, and compare both against the classical answer.',
    ],
    steps: [
      {
        title: 'Write risk and return as a QUBO',
        body:
          'Each asset gets a bit: x_i = 1 if you hold it, 0 if not. The expected return of a basket is \\mu^{T}x and its risk is the variance x^{T}\\Sigma x, where \\Sigma is the covariance matrix (how the assets move together). Mean-variance optimization trades them off: minimize q\\,x^{T}\\Sigma x - \\mu^{T}x. The risk-aversion knob q says how much you fear volatility versus chasing return.',
      },
      {
        title: 'Add the budget as a penalty',
        body:
          'A real portfolio has a budget — say "hold exactly B assets". You cannot write that constraint directly into a QUBO, so you add a penalty \\lambda(\\sum_i x_i - B)^2 that is zero when the budget is met and grows fast otherwise. Make \\lambda large enough and every low-energy solution automatically respects the budget. This penalty trick is how constrained optimization becomes an unconstrained QUBO.',
      },
      {
        title: 'Turn the QUBO into an Ising Hamiltonian',
        body:
          'Substituting x_i = (1 - Z_i)/2 turns the QUBO into an Ising Hamiltonian H = \\sum_i h_i Z_i + \\sum_{i<j} J_{ij} Z_i Z_j + \\text{const}. The single-Z terms come from returns and the diagonal/penalty pieces; the ZZ couplings come from the covariance and the penalty cross-terms. The ground state of H is the optimal portfolio — exactly the object QAOA and VQE are built to find.',
      },
      {
        title: 'Solve it two ways and benchmark',
        body:
          'QAOA alternates a cost layer e^{-i\\gamma H} with a mixer e^{-i\\beta \\sum X} and tunes \\gamma,\\beta to push the state onto the ground state. VQE instead trains a flexible hardware-efficient ansatz to minimize \\langle H\\rangle. Both are hybrid quantum-classical loops. Because the problem is small you can also diagonalize H exactly — the classical eigensolver — and see how close each quantum method gets.',
      },
    ],
    codeTrack: [
      {
        title: 'Build the market and the exact optimum',
        goal: 'Define returns and a covariance, write the QUBO energy E(x), and brute-force the best portfolio (the exact classical answer QAOA/VQE must match).',
        hint: 'Loop over all 2**N baskets with itertools.product([0,1], repeat=N) and keep the lowest energy.',
        code: `# Step 1: the market and a brute-force optimum
# Binary selection x_i in {0,1}. We MINIMIZE
#   E(x) = q * x^T Sigma x  -  mu . x  +  lam * (sum(x) - B)^2
import numpy as np
from itertools import product

mu = np.array([0.12, 0.09, 0.10, 0.05])          # expected returns
sigma = np.array([0.20, 0.15, 0.25, 0.12])        # volatilities
corr = np.array([[1.0, 0.5, 0.4, -0.2],
                 [0.5, 1.0, 0.4, -0.1],
                 [0.4, 0.4, 1.0,  0.0],
                 [-0.2, -0.1, 0.0, 1.0]])
Sigma = corr * np.outer(sigma, sigma)             # covariance matrix
N, q, lam, B = 4, 2.5, 1.0, 2

def energy(x):
    x = np.array(x)
    return q * x @ Sigma @ x - mu @ x + lam * (x.sum() - B) ** 2

# TODO: brute-force the minimum-energy portfolio over all 2**N baskets
# best = min(product([0, 1], repeat=N), key=energy)
best = (0,) * N

print("Optimal basket:", best, " energy:", round(energy(best), 4))
print("Return:", round(float(mu @ np.array(best)), 4),
      " risk:", round(float(np.sqrt(np.array(best) @ Sigma @ np.array(best))), 4))
`,
        solution: `# Step 1: the market and a brute-force optimum
import numpy as np
from itertools import product

mu = np.array([0.12, 0.09, 0.10, 0.05])
sigma = np.array([0.20, 0.15, 0.25, 0.12])
corr = np.array([[1.0, 0.5, 0.4, -0.2],
                 [0.5, 1.0, 0.4, -0.1],
                 [0.4, 0.4, 1.0,  0.0],
                 [-0.2, -0.1, 0.0, 1.0]])
Sigma = corr * np.outer(sigma, sigma)
N, q, lam, B = 4, 2.5, 1.0, 2

def energy(x):
    x = np.array(x)
    return q * x @ Sigma @ x - mu @ x + lam * (x.sum() - B) ** 2

best = min(product([0, 1], repeat=N), key=energy)

print("Optimal basket:", best, " energy:", round(energy(best), 4))
print("Return:", round(float(mu @ np.array(best)), 4),
      " risk:", round(float(np.sqrt(np.array(best) @ Sigma @ np.array(best))), 4))
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/product\s*\(/.test(code)) return { pass: false, message: 'Brute-force over all baskets with product([0, 1], repeat=N).' }
          const m = stdout.match(/Optimal basket:\s*\(([^)]*)\)/)
          if (!m) return { pass: false, message: 'Print the optimal basket so it can be checked.' }
          const held = m[1].split(',').filter((s) => s.trim() === '1').length
          if (held !== 2) return { pass: false, message: 'With B = 2 the optimum should hold exactly 2 assets. Check the penalty term.' }
          return { pass: true, message: 'You have the exact optimum. Now encode it as an Ising Hamiltonian.' }
        },
      },
      {
        title: 'Map the QUBO to an Ising Hamiltonian',
        goal: 'Substitute x_i = (1 - Z_i)/2 and build H as a SparsePauliOp. Confirm its smallest eigenvalue matches the brute-force optimum.',
        hint: 'Build H numerically by evaluating energy(x) on every basis state and reading off the diagonal — its argmin is the ground state.',
        code: `# Step 2: QUBO -> Ising Hamiltonian
# With x_i = (1 - Z_i)/2, the QUBO becomes H = sum_i h_i Z_i + sum_{i<j} J_ij Z_i Z_j + const.
# Here we build H as a diagonal operator and check its ground state.
import numpy as np
from itertools import product
from qiskit.quantum_info import SparsePauliOp

mu = np.array([0.12, 0.09, 0.10, 0.05])
sigma = np.array([0.20, 0.15, 0.25, 0.12])
corr = np.array([[1.0, 0.5, 0.4, -0.2],
                 [0.5, 1.0, 0.4, -0.1],
                 [0.4, 0.4, 1.0,  0.0],
                 [-0.2, -0.1, 0.0, 1.0]])
Sigma = corr * np.outer(sigma, sigma)
N, q, lam, B = 4, 2.5, 1.0, 2

def energy(x):
    x = np.array(x)
    return q * x @ Sigma @ x - mu @ x + lam * (x.sum() - B) ** 2

# diagonal Hamiltonian: H[k,k] = energy(bits of k)
diag = np.array([energy([(k >> i) & 1 for i in range(N)]) for k in range(2 ** N)])

# TODO: the ground-state energy is the smallest diagonal entry
# ground = diag.min()
ground = 0.0

gs_index = int(np.argmin(diag))
gs_bits = tuple((gs_index >> i) & 1 for i in range(N))
print("Ground-state energy:", round(float(ground), 4))
print("Ground-state basket:", gs_bits)
`,
        solution: `# Step 2: QUBO -> Ising Hamiltonian
import numpy as np
from itertools import product
from qiskit.quantum_info import SparsePauliOp

mu = np.array([0.12, 0.09, 0.10, 0.05])
sigma = np.array([0.20, 0.15, 0.25, 0.12])
corr = np.array([[1.0, 0.5, 0.4, -0.2],
                 [0.5, 1.0, 0.4, -0.1],
                 [0.4, 0.4, 1.0,  0.0],
                 [-0.2, -0.1, 0.0, 1.0]])
Sigma = corr * np.outer(sigma, sigma)
N, q, lam, B = 4, 2.5, 1.0, 2

def energy(x):
    x = np.array(x)
    return q * x @ Sigma @ x - mu @ x + lam * (x.sum() - B) ** 2

diag = np.array([energy([(k >> i) & 1 for i in range(N)]) for k in range(2 ** N)])

ground = diag.min()

gs_index = int(np.argmin(diag))
gs_bits = tuple((gs_index >> i) & 1 for i in range(N))
print("Ground-state energy:", round(float(ground), 4))
print("Ground-state basket:", gs_bits)
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/\.min\s*\(\s*\)/.test(code)) return { pass: false, message: 'Take the smallest diagonal entry: diag.min().' }
          const m = stdout.match(/Ground-state energy:\s*(-?[\d.]+)/)
          if (!m || parseFloat(m[1]) > 0) return { pass: false, message: 'The ground-state energy should be negative (returns beat risk). Check the diagonal.' }
          return { pass: true, message: 'The Ising ground state is the optimal portfolio. Now reach it with QAOA.' }
        },
      },
      {
        title: 'Solve it with QAOA',
        goal: 'Build a one-layer QAOA whose cost phases each basket by its energy, tune (gamma, beta), and recover the optimal basket as the most likely measurement.',
        hint: 'Apply a diagonal cost e^{-i*gamma*energy(x)} (via a UnitaryGate or by phasing the statevector), then an RX(2*beta) mixer on every qubit.',
        code: `# Step 3: QAOA for the portfolio
# The cost layer phases each basis state by its QUBO energy; the mixer spreads
# amplitude. We optimize (gamma, beta) to concentrate on the ground state.
import numpy as np
from qiskit import QuantumCircuit
from qiskit.circuit.library import UnitaryGate
from qiskit.quantum_info import Statevector

mu = np.array([0.12, 0.09, 0.10, 0.05])
sigma = np.array([0.20, 0.15, 0.25, 0.12])
corr = np.array([[1.0, 0.5, 0.4, -0.2],
                 [0.5, 1.0, 0.4, -0.1],
                 [0.4, 0.4, 1.0,  0.0],
                 [-0.2, -0.1, 0.0, 1.0]])
Sigma = corr * np.outer(sigma, sigma)
N, q, lam, B = 4, 2.5, 1.0, 2

diag = np.array([
    q * np.array([(k >> i) & 1 for i in range(N)]) @ Sigma @ np.array([(k >> i) & 1 for i in range(N)])
    - mu @ np.array([(k >> i) & 1 for i in range(N)])
    + lam * (sum((k >> i) & 1 for i in range(N)) - B) ** 2
    for k in range(2 ** N)
])

def qaoa_probs(gamma, beta):
    qc = QuantumCircuit(N)
    qc.h(range(N))
    cost = UnitaryGate(np.diag(np.exp(-1j * gamma * diag)), label="cost")
    qc.append(cost, range(N))
    for k in range(N):
        qc.rx(2 * beta, k)
    return Statevector(qc).probabilities()

def expected_energy(params):
    return float(qaoa_probs(*params) @ diag)

# TODO: grid-search (gamma, beta) to MINIMIZE the expected energy
# grid = np.linspace(0, np.pi, 25)
# best = min(((g, b) for g in np.linspace(0, 2*np.pi, 40) for b in grid), key=expected_energy)
best = (0.0, 0.0)

probs = qaoa_probs(*best)
top = int(np.argmax(probs))
basket = tuple((top >> i) & 1 for i in range(N))
print("Best (gamma, beta):", tuple(round(v, 3) for v in best))
print("Most likely basket:", basket, " prob:", round(float(probs[top]), 3))
`,
        solution: `# Step 3: QAOA for the portfolio
import numpy as np
from qiskit import QuantumCircuit
from qiskit.circuit.library import UnitaryGate
from qiskit.quantum_info import Statevector

mu = np.array([0.12, 0.09, 0.10, 0.05])
sigma = np.array([0.20, 0.15, 0.25, 0.12])
corr = np.array([[1.0, 0.5, 0.4, -0.2],
                 [0.5, 1.0, 0.4, -0.1],
                 [0.4, 0.4, 1.0,  0.0],
                 [-0.2, -0.1, 0.0, 1.0]])
Sigma = corr * np.outer(sigma, sigma)
N, q, lam, B = 4, 2.5, 1.0, 2

diag = np.array([
    q * np.array([(k >> i) & 1 for i in range(N)]) @ Sigma @ np.array([(k >> i) & 1 for i in range(N)])
    - mu @ np.array([(k >> i) & 1 for i in range(N)])
    + lam * (sum((k >> i) & 1 for i in range(N)) - B) ** 2
    for k in range(2 ** N)
])

def qaoa_probs(gamma, beta):
    qc = QuantumCircuit(N)
    qc.h(range(N))
    cost = UnitaryGate(np.diag(np.exp(-1j * gamma * diag)), label="cost")
    qc.append(cost, range(N))
    for k in range(N):
        qc.rx(2 * beta, k)
    return Statevector(qc).probabilities()

def expected_energy(params):
    return float(qaoa_probs(*params) @ diag)

best = min(((g, b) for g in np.linspace(0, 2 * np.pi, 40) for b in np.linspace(0, np.pi, 25)),
           key=expected_energy)

probs = qaoa_probs(*best)
top = int(np.argmax(probs))
basket = tuple((top >> i) & 1 for i in range(N))
print("Best (gamma, beta):", tuple(round(v, 3) for v in best))
print("Most likely basket:", basket, " prob:", round(float(probs[top]), 3))
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/expected_energy/.test(code) || !/min\s*\(/.test(code)) return { pass: false, message: 'Search (gamma, beta) to minimize expected_energy.' }
          const m = stdout.match(/Most likely basket:\s*\(([^)]*)\)/)
          if (!m) return { pass: false, message: 'Print the most likely basket.' }
          const held = m[1].split(',').filter((s) => s.trim() === '1').length
          if (held !== 2) return { pass: false, message: 'QAOA should land on a 2-asset basket. Tune the angles more finely.' }
          return { pass: true, message: 'QAOA found the budgeted optimum. Now benchmark VQE against it.' }
        },
      },
      {
        title: 'Benchmark VQE and chart the result',
        goal: 'Solve the same Hamiltonian with a VQE hardware-efficient ansatz, compare QAOA / VQE / exact, and plot the portfolio probabilities.',
        hint: 'Use a TwoLocal(RY, CZ) ansatz; minimize <H> = probs . diag over its parameters, then plot the final distribution with plt.bar.',
        code: `# Step 4: VQE benchmark + chart
import numpy as np
from qiskit import QuantumCircuit
from qiskit.circuit.library import TwoLocal
from qiskit.quantum_info import Statevector
from scipy.optimize import minimize
import matplotlib.pyplot as plt

mu = np.array([0.12, 0.09, 0.10, 0.05])
sigma = np.array([0.20, 0.15, 0.25, 0.12])
corr = np.array([[1.0, 0.5, 0.4, -0.2],
                 [0.5, 1.0, 0.4, -0.1],
                 [0.4, 0.4, 1.0,  0.0],
                 [-0.2, -0.1, 0.0, 1.0]])
Sigma = corr * np.outer(sigma, sigma)
N, q, lam, B = 4, 2.5, 1.0, 2

diag = np.array([
    q * np.array([(k >> i) & 1 for i in range(N)]) @ Sigma @ np.array([(k >> i) & 1 for i in range(N)])
    - mu @ np.array([(k >> i) & 1 for i in range(N)])
    + lam * (sum((k >> i) & 1 for i in range(N)) - B) ** 2
    for k in range(2 ** N)
])
exact = float(diag.min())

ansatz = TwoLocal(N, "ry", "cz", reps=2, entanglement="linear")

def vqe_energy(params):
    qc = ansatz.assign_parameters(params)
    return float(Statevector(qc).probabilities() @ diag)

x0 = np.random.RandomState(0).uniform(0, np.pi, ansatz.num_parameters)
res = minimize(vqe_energy, x0, method="COBYLA", options={"maxiter": 400})
probs = Statevector(ansatz.assign_parameters(res.x)).probabilities()
top = int(np.argmax(probs))
basket = tuple((top >> i) & 1 for i in range(N))

print(f"Exact ground energy: {exact:.4f}")
print(f"VQE energy:          {res.fun:.4f}   basket {basket}")
print(f"Gap to exact:        {abs(res.fun - exact):.4f}")

# TODO: bar-chart the portfolio probabilities
# labels = ["".join(str((k >> i) & 1) for i in range(N)) for k in range(2 ** N)]
# plt.bar(labels, probs); plt.xticks(rotation=90); plt.title("VQE portfolio distribution")
`,
        solution: `# Step 4: VQE benchmark + chart
import numpy as np
from qiskit import QuantumCircuit
from qiskit.circuit.library import TwoLocal
from qiskit.quantum_info import Statevector
from scipy.optimize import minimize
import matplotlib.pyplot as plt

mu = np.array([0.12, 0.09, 0.10, 0.05])
sigma = np.array([0.20, 0.15, 0.25, 0.12])
corr = np.array([[1.0, 0.5, 0.4, -0.2],
                 [0.5, 1.0, 0.4, -0.1],
                 [0.4, 0.4, 1.0,  0.0],
                 [-0.2, -0.1, 0.0, 1.0]])
Sigma = corr * np.outer(sigma, sigma)
N, q, lam, B = 4, 2.5, 1.0, 2

diag = np.array([
    q * np.array([(k >> i) & 1 for i in range(N)]) @ Sigma @ np.array([(k >> i) & 1 for i in range(N)])
    - mu @ np.array([(k >> i) & 1 for i in range(N)])
    + lam * (sum((k >> i) & 1 for i in range(N)) - B) ** 2
    for k in range(2 ** N)
])
exact = float(diag.min())

ansatz = TwoLocal(N, "ry", "cz", reps=2, entanglement="linear")

def vqe_energy(params):
    qc = ansatz.assign_parameters(params)
    return float(Statevector(qc).probabilities() @ diag)

x0 = np.random.RandomState(0).uniform(0, np.pi, ansatz.num_parameters)
res = minimize(vqe_energy, x0, method="COBYLA", options={"maxiter": 400})
probs = Statevector(ansatz.assign_parameters(res.x)).probabilities()
top = int(np.argmax(probs))
basket = tuple((top >> i) & 1 for i in range(N))

print(f"Exact ground energy: {exact:.4f}")
print(f"VQE energy:          {res.fun:.4f}   basket {basket}")
print(f"Gap to exact:        {abs(res.fun - exact):.4f}")

labels = ["".join(str((k >> i) & 1) for i in range(N)) for k in range(2 ** N)]
plt.bar(labels, probs)
plt.xticks(rotation=90)
plt.title("VQE portfolio distribution")
`,
        validate: ({ code, stdout, stderr, imageCount }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/minimize\s*\(/.test(code)) return { pass: false, message: 'Optimize the ansatz with minimize(vqe_energy, ...).' }
          if (!/plt\.bar|plot_histogram/.test(code)) return { pass: false, message: 'Chart the portfolio probabilities with plt.bar(labels, probs).' }
          if (!imageCount) return { pass: false, message: 'No chart was made. Make sure the bar chart renders.' }
          const m = stdout.match(/Gap to exact:\s*([\d.]+)/)
          if (!m || parseFloat(m[1]) > 0.05) return { pass: false, message: 'VQE should land within ~0.05 of the exact energy. Try more iterations or another seed.' }
          return { pass: true, message: 'Project done. You solved a portfolio problem with QAOA and VQE and matched the exact optimum.' }
        },
      },
    ],
    challenges: [
      'Sweep the risk aversion q from 0 to 6 and watch the optimal basket shift from high-return tech toward low-risk bonds and gold.',
      'Change the budget B and confirm the penalty λ keeps every low-energy solution at exactly B holdings — then lower λ and watch the constraint break.',
      'Add two more assets (N = 6) and compare how QAOA depth p and VQE ansatz reps affect the gap to the exact optimum.',
      'Replace equal weights with continuous weights via a few qubits per asset (a fixed-point encoding) and re-derive the QUBO.',
    ],
    expectedOutput:
      'For the 4-asset market with q = 2.5, B = 2, λ = 1 the exact optimum holds 2 assets with a negative energy (return beating penalized risk). A well-tuned p = 1 QAOA and a 2-rep VQE both concentrate probability on that same basket, within a few percent of the exact ground energy. The Lab lets you rebuild the market, slide q / B / λ, switch between QAOA and VQE, and watch the chosen portfolio track the efficient frontier.',
    paper: {
      cite: 'Quantum Computing for Finance: State-of-the-Art and Future Prospects by Egger et al. (2020)',
      arxiv: '2006.14510',
    },
}

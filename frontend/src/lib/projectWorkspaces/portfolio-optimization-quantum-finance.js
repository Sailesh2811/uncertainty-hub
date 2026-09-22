// Brief, guided code track and lab wiring for one project workspace.
// One module per project so /projects/:slug downloads only its own brief —
// see ../projectWorkspaces.js for the loader that maps slugs to these files.
//
// Conventions, shared with lib/quantum/portfolio.js and the lab:
//   x_i = 1 means asset i is held, and asset i is qubit i (Qiskit's
//   little-endian order, so basis index k holds asset i when (k >> i) & 1);
//   E(x) = q x^T S x - mu^T x + lam (sum x - B)^2 is minimised;
//   x_i = (1 - Z_i)/2 gives E = c + sum h_i Z_i + sum_{i<j} J_ij Z_i Z_j;
//   QAOA applies RZ(2 gamma h_i / s), RZZ(2 gamma J_ij / s) and RX(2 beta),
//   with s = sum|h| + sum|J|; the XY mixer is XXPlusYYGate(2 beta) on ring
//   pairs, started from the Dicke state.

// Validators inspect only the lines the student actually runs. Every starter
// carries the missing code as comments, so a regex over the raw source matches
// the hint and the step passes before anything is written.
const live = (code) => code.split('\n').filter((line) => !line.trim().startsWith('#')).join('\n')
const num = (stdout, re) => {
  const m = stdout.match(re)
  return m ? Number(m[1]) : null
}

// Shared Python, built from one set of constants so the five steps agree
// with each other and with the lab.
const MARKET = `import numpy as np
from itertools import product, combinations

NAMES = ["TECH", "BANK", "ENRG", "GOLD", "BOND"]
mu = np.array([0.12, 0.09, 0.10, 0.05, 0.03])          # expected returns
vol = np.array([0.20, 0.15, 0.25, 0.12, 0.05])         # volatilities
corr = np.array([[1.00, 0.50, 0.40, -0.20, -0.30],
                 [0.50, 1.00, 0.40, -0.10, -0.20],
                 [0.40, 0.40, 1.00, 0.00, -0.15],
                 [-0.20, -0.10, 0.00, 1.00, 0.25],
                 [-0.30, -0.20, -0.15, 0.25, 1.00]])
S = corr * np.outer(vol, vol)                           # covariance
N, q, B = 5, 2.5, 2


def energy(x, lam):
    x = np.array(x)
    return q * x @ S @ x - mu @ x + lam * (x.sum() - B) ** 2


def bits(k):
    """Basis index k to holdings; asset i is qubit i."""
    return tuple((k >> i) & 1 for i in range(N))


def held(x):
    return " + ".join(n for n, b in zip(NAMES, x) if b) or "nothing"
`

const ISING = `

def to_ising(lam):
    """Constant c, fields h and couplings J with E = c + sum h_i z_i + sum J_ij z_i z_j."""
    Q = q * S + lam * np.ones((N, N))
    L = -mu - 2 * lam * B * np.ones(N)
    c = lam * B * B
    h = np.zeros(N)
    J = np.zeros((N, N))
    for i in range(N):
        c += (Q[i, i] + L[i]) / 2
        h[i] -= (Q[i, i] + L[i]) / 2
        for j in range(i + 1, N):
            w = Q[i, j] + Q[j, i]
            c += w / 4
            h[i] -= w / 4
            h[j] -= w / 4
            J[i, j] += w / 4
    return c, h, J
`

const QAOA = `
from qiskit import QuantumCircuit, transpile
from qiskit.circuit import Parameter
from qiskit.circuit.library import XXPlusYYGate, StatePreparation
from qiskit.quantum_info import Statevector

gamma, beta = Parameter("gamma"), Parameter("beta")
RING = [(0, 1), (2, 3), (1, 2), (3, 4), (4, 0)]


def cost_layer(qc, h, J, s):
    for i in range(N):
        qc.rz(2 * gamma * h[i] / s, i)
        for j in range(i + 1, N):
            qc.rzz(2 * gamma * J[i, j] / s, i, j)


def dicke():
    v = np.zeros(2 ** N)
    for k in range(2 ** N):
        if sum(bits(k)) == B:
            v[k] = 1
    return StatePreparation(v / np.linalg.norm(v))


def probabilities(qc, g, b, start=None):
    """Run the bound circuit from |0...0>, or from a prepared start state."""
    sv = Statevector.from_label("0" * N) if start is None else start
    return sv.evolve(qc.assign_parameters({gamma: g, beta: b})).probabilities()


def grid_search(qc, E, start=None, grid=24):
    """Best p = 1 angles on the same grid the lab starts from."""
    best = (np.inf, 0.0, 0.0)
    for a in range(1, grid + 1):
        for c in range(1, grid + 1):
            g, b = np.pi * a / grid, np.pi * c / (2 * grid)
            value = probabilities(qc, g, b, start) @ E
            if value < best[0]:
                best = (value, g, b)
    return best
`

export default {
  slug: 'portfolio-optimization-quantum-finance',
  level: 'intermediate',
  levelLabel: 'Intermediate',
  tag: 'Finance',
  title: 'Portfolio Optimization with QAOA / VQE (Quantum Finance)',
  summary:
    'Pick which assets to hold so that the basket earns the most for the risk it carries. Holding asset i or not is one bit x_i, the return of a basket is \\mu^{T}x, its risk is the variance x^{T}\\Sigma x, and a budget says hold exactly B of them. Written as an energy to minimise, E(x) = q\\,x^{T}\\Sigma x - \\mu^{T}x + \\lambda(\\sum_i x_i - B)^2, that is a QUBO, and substituting x_i = (1 - Z_i)/2 turns it into an Ising Hamiltonian whose ground state is the best basket. QAOA, the variational algorithm of the Max-Cut project, can search for that ground state. You will build every piece, then hold each quantum number up against three classical ones: trying every basket, a greedy rule, and picking a basket on budget at random. The honest result is worth the work. Penalty QAOA loses to random guessing on this market at every depth tried; a mixer that can never break the budget beats random guessing threefold at depth 3; and a few lines of classical code find the optimum outright. You will also find the narrow range of penalties that works, count the circuit and put it through noise.',
  estimate: '65 to 85 min',
  concepts: ['QUBO and Ising encoding', 'Mean-variance optimization', 'Penalty constraints', 'Constraint-preserving mixers', 'Classical baselines', 'Circuit cost and noise'],
  objectives: [
    'Write mean-variance selection with a budget as a QUBO, and find the optimum and a greedy answer classically.',
    'Find the smallest penalty \\lambda that makes the QUBO’s optimum meet the budget, and explain what goes wrong far above it.',
    'Map the QUBO to an Ising Hamiltonian and check it against the energy of every basket.',
    'Build penalty QAOA from RZ, RZZ and RX gates, tune it, and compare its chance of the optimum with random guessing.',
    'Build QAOA with an XY mixer started in the Dicke state, and show every shot meets the budget.',
    'Count the CNOTs, routed and not, and measure what depolarising noise does against an Aer run.',
  ],
  steps: [
    {
      title: 'Risk and return as an energy',
      workbench: 'lab',
      body:
        'The market has five assets with expected returns \\mu and a covariance matrix \\Sigma, built from each asset’s volatility and the correlations between them. Gold and bonds are negatively correlated with the rest, so adding one to a basket can lower its risk. For a basket x, the return is \\mu^{T}x and the variance x^{T}\\Sigma x, and mean-variance selection minimises q\\,x^{T}\\Sigma x - \\mu^{T}x. The risk aversion q sets the exchange rate: at q = 0 you chase return alone, and as q grows the hedges earn their place. With q = 2.5 and a budget of two, the best basket is BANK and BOND. Open the Market module, move q, and watch the outlined dot on the risk and return plane change basket.',
    },
    {
      title: 'The budget as a penalty, and its narrow working range',
      workbench: 'code',
      body:
        'A QUBO has no constraints, so the budget becomes a penalty \\lambda(\\sum_i x_i - B)^2: zero on budget, growing quadratically off it. Too small a \\lambda and the lowest energy belongs to a basket you are not allowed to hold. Raising \\lambda only lifts the baskets that break the budget, so there is a sharp threshold, and bisection finds it: \\lambda = 0.0243 for this market. The textbook advice to make \\lambda large enough is only half the story. The quantum optimiser sees the whole energy landscape, and a large penalty stretches it so far that the differences between baskets on budget, which are what you care about, become tiny by comparison. On four assets holding three, a tuned depth-2 circuit gives the optimum 23.7% of the time at \\lambda = 0.05 and exactly the uniform 6.25% at \\lambda = 0.3: the circuit learns nothing. The old default was \\lambda = 1.',
    },
    {
      title: 'From QUBO to Ising',
      workbench: 'code',
      body:
        'Substitute x_i = (1 - Z_i)/2. A term x_i x_j becomes (1 - Z_i - Z_j + Z_iZ_j)/4 and x_i^2 = x_i, so the energy becomes H = c + \\sum_i h_i Z_i + \\sum_{i<j} J_{ij} Z_iZ_j. The couplings J_{ij} come from the covariance and from the penalty, which couples every pair equally, so the Hamiltonian is all-to-all however sparse the correlations are. H is diagonal: each basket is an eigenstate and its eigenvalue is its energy. Check the map by comparing the diagonal of H with E(x) for all 32 baskets; they should agree to rounding error.',
    },
    {
      title: 'Penalty QAOA, and the baseline it has to beat',
      workbench: 'lab',
      body:
        'QAOA starts in the even superposition of all baskets and alternates e^{-i\\gamma H/s}, which is an RZ per field and an RZZ per coupling, with the mixer e^{-i\\beta\\sum X}, an RX on every qubit. The scale s = \\sum|h_i| + \\sum|J_{ij}| keeps \\gamma between 0 and \\pi for any market. Tune (\\gamma, \\beta) to minimise the average energy, then ask the question that matters: how often does a shot return the optimum? Picking one of the \\binom{5}{2} = 10 baskets on budget at random gives 10%. Penalty QAOA gives less than that at depth 1, 2 and 3, because most of its effort goes into steering away from baskets that break the budget. Run it in the lab and read the readout, which always shows the random baseline beside the quantum number.',
    },
    {
      title: 'A mixer that cannot break the budget',
      workbench: 'code',
      body:
        'Instead of penalising baskets off budget, never visit them. Start in the Dicke state, the even superposition of the ten baskets on budget and nothing else, and replace the X mixer with XY terms (X_iX_j + Y_iY_j)/2 on a ring of pairs. Each one swaps a held asset for an unheld neighbour and leaves the number held unchanged, so every shot meets the budget and \\lambda can be dropped from the cost altogether. The circuit starts exactly at the random baseline, 10%, so everything above that is QAOA’s doing: 14.7% at depth 1, 23.4% at depth 2 and 31.1% at depth 3 with the lab’s tuner. The code track’s plain grid, without the lab’s refinement, finds 10.9% at depth 1, which is how much the last few percent depend on tuning. One trap: starting from a single basket on budget instead of the Dicke state fails, because one round of ring swaps from |0011\\rangle reaches only four of the six baskets on budget in the four-asset market, and the optimum is not among them.',
    },
    {
      title: 'The classical answers, honestly',
      workbench: 'lab',
      body:
        'Every number above was checked by trying all 32 baskets, which takes microseconds. The greedy rule, adding whichever asset most improves the objective until the budget is met, also finds BANK and BOND here; on the four-asset market it misses, picking BANK and GOLD. Real portfolio problems have hundreds of assets, continuous weights, and constraints on sectors and turnover, and they are solved every day by classical quadratic and mixed-integer programming. No quantum advantage is known for this problem. What a small QAOA demonstration shows is how an optimisation problem becomes a circuit, and how to tell a result that beats guessing from one that does not.',
    },
    {
      title: 'What the circuit costs',
      workbench: 'code',
      body:
        'Each coupling is an RZZ, two CNOTs, and the penalty couples all \\binom{5}{2} = 10 pairs, so one cost layer is 20 CNOTs. The XY mixer adds one XX+YY gate per ring pair, two CNOTs each, and the Dicke state costs 26 CNOTs with Qiskit’s generic state preparation. Those are counts for a machine where any two qubits can interact. On a line of qubits the pairs have to be brought together with SWAPs: Qiskit’s router turns a bare 20-CNOT cost layer into 30, and the whole one-layer penalty circuit into 34. Routing is a heuristic search rather than a formula, so the lab reports the measured figures and says so.',
    },
    {
      title: 'Noise, and when it wins',
      workbench: 'lab',
      body:
        'The lab’s noise model says a run with any gate error returns a uniformly random basket, with the chance of no error (1 - 15p/16)^{n_{CX}} in Qiskit’s depolarising convention. It is pessimistic, because an error late in the circuit often leaves the answer right: on four assets at 1% per CNOT it predicts 14.8% for the optimum where Aer measures 15.3%. For the XY circuit the damage has a second face. An error breaks the conservation the mixer relies on, so shots start to break the budget again: the constraint that was built in becomes one you have to check after measuring. Find the error rate at which the XY circuit drops below random guessing; the code track measures it with Aer.',
    },
  ],
  codeTrack: [
    {
      title: 'The optimum, a greedy rule and the penalty threshold',
      goal: 'Find the best basket on budget by trying them all, write the greedy rule, and find the smallest penalty for which the QUBO’s optimum meets the budget.',
      hint: 'Brute force: min over product([0, 1], repeat=N) of energy(x, lam). For the threshold, write feasible(lam) as sum(best) == B and bisect between 0 and 1: if feasible(mid) then hi = mid else lo = mid.',
      code: `# Step 1: the classical answers come first
# E(x) = q x^T S x - mu . x + lam (sum x - B)^2, minimised over x in {0,1}^N.
${MARKET}

def brute_force(lam):
    """The basket with the lowest energy, over all 2^N baskets."""
    # TODO: try every basket
    # return min(product([0, 1], repeat=N), key=lambda x: energy(x, lam))
    return (0,) * N


def greedy():
    """Add the asset that most improves q x^T S x - mu . x, B times."""
    x = np.zeros(N, dtype=int)
    for _ in range(B):
        best, value = None, np.inf
        for i in range(N):
            if x[i]:
                continue
            trial = x.copy()
            trial[i] = 1
            v = q * trial @ S @ trial - mu @ trial
            if v < value:
                best, value = i, v
        x[best] = 1
    return tuple(int(v) for v in x)


def threshold():
    """Smallest lam for which the unconstrained optimum holds exactly B assets."""
    feasible = lambda lam: sum(brute_force(lam)) == B
    lo, hi = 0.0, 1.0
    # TODO: bisect 50 times
    # for _ in range(50):
    #     mid = (lo + hi) / 2
    #     if feasible(mid):
    #         hi = mid
    #     else:
    #         lo = mid
    return hi


best = brute_force(0.05)
print(f"optimum: {held(best)}  bits {best}  energy {energy(best, 0.05):.5f}")
print(f"greedy:  {held(greedy())}")
print(f"random basket on budget finds it with probability {1 / len(list(combinations(range(N), B))):.4f}")
print(f"penalty threshold: {threshold():.4f}")
print(f"at lam = 0.01 the optimum holds {sum(brute_force(0.01))} assets")
`,
      solution: `# Step 1: the classical answers come first
${MARKET}

def brute_force(lam):
    """The basket with the lowest energy, over all 2^N baskets."""
    return min(product([0, 1], repeat=N), key=lambda x: energy(x, lam))


def greedy():
    """Add the asset that most improves q x^T S x - mu . x, B times."""
    x = np.zeros(N, dtype=int)
    for _ in range(B):
        best, value = None, np.inf
        for i in range(N):
            if x[i]:
                continue
            trial = x.copy()
            trial[i] = 1
            v = q * trial @ S @ trial - mu @ trial
            if v < value:
                best, value = i, v
        x[best] = 1
    return tuple(int(v) for v in x)


def threshold():
    """Smallest lam for which the unconstrained optimum holds exactly B assets."""
    feasible = lambda lam: sum(brute_force(lam)) == B
    lo, hi = 0.0, 1.0
    for _ in range(50):
        mid = (lo + hi) / 2
        if feasible(mid):
            hi = mid
        else:
            lo = mid
    return hi


best = brute_force(0.05)
print(f"optimum: {held(best)}  bits {best}  energy {energy(best, 0.05):.5f}")
print(f"greedy:  {held(greedy())}")
print(f"random basket on budget finds it with probability {1 / len(list(combinations(range(N), B))):.4f}")
print(f"penalty threshold: {threshold():.4f}")
print(f"at lam = 0.01 the optimum holds {sum(brute_force(0.01))} assets")
`,
      validate: ({ code: source, stdout, stderr }) => {
        if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
        const code = live(source)
        if (!/product\s*\(\s*\[\s*0\s*,\s*1\s*\]/.test(code)) return { pass: false, message: 'brute_force still returns a placeholder. Take the min over product([0, 1], repeat=N).' }
        if (!/optimum: BANK \+ BOND/.test(stdout)) return { pass: false, message: 'The optimum at lam = 0.05 should be BANK and BOND. Check brute_force.' }
        const t = num(stdout, /penalty threshold: ([\d.]+)/)
        if (t === 1) return { pass: false, message: 'threshold still returns its starting value. Bisect: if feasible(mid) then hi = mid, else lo = mid.' }
        if (t == null || Math.abs(t - 0.0243) > 5e-4) return { pass: false, message: `The penalty threshold should be 0.0243, and you got ${t}.` }
        if (!/at lam = 0\.01 the optimum holds [013-9]/.test(stdout)) return { pass: false, message: 'Below the threshold the optimum should break the budget.' }
        return { pass: true, message: 'BANK and BOND, found three ways, and a penalty threshold of 0.0243. Now turn the QUBO into a Hamiltonian.' }
      },
    },
    {
      title: 'QUBO to Ising',
      goal: 'Write the substitution x_i = (1 - Z_i)/2 as code, build the Ising Hamiltonian as a Pauli operator, and check its diagonal against the energy of every basket.',
      hint: 'Q = q * S + lam * ones, L = -mu - 2 * lam * B. For i: c and -h[i] each get (Q[i,i] + L[i]) / 2. For i < j with w = Q[i,j] + Q[j,i]: c += w/4, h[i] -= w/4, h[j] -= w/4, J[i,j] += w/4.',
      code: `# Step 2: from QUBO to Ising
# x_i = (1 - Z_i)/2, so x_i x_j = (1 - Z_i - Z_j + Z_i Z_j)/4 and x_i^2 = x_i.
${MARKET}
from qiskit.quantum_info import SparsePauliOp


def to_ising(lam):
    """Constant c, fields h and couplings J with E = c + sum h_i z_i + sum J_ij z_i z_j."""
    Q = q * S + lam * np.ones((N, N))
    L = -mu - 2 * lam * B * np.ones(N)
    c = lam * B * B
    h = np.zeros(N)
    J = np.zeros((N, N))
    # TODO: substitute x_i = (1 - z_i)/2 term by term
    # for i in range(N):
    #     c += (Q[i, i] + L[i]) / 2
    #     h[i] -= (Q[i, i] + L[i]) / 2
    #     for j in range(i + 1, N):
    #         w = Q[i, j] + Q[j, i]
    #         c += w / 4
    #         h[i] -= w / 4
    #         h[j] -= w / 4
    #         J[i, j] += w / 4
    return c, h, J


def pauli(label_at):
    lab = ["I"] * N
    for i in label_at:
        lab[N - 1 - i] = "Z"            # Qiskit strings put qubit 0 on the right
    return "".join(lab)


lam = 0.05
c, h, J = to_ising(lam)
terms = [("I" * N, c)] + [(pauli([i]), h[i]) for i in range(N)]
terms += [(pauli([i, j]), J[i, j]) for i in range(N) for j in range(i + 1, N)]
H = SparsePauliOp.from_list(terms)
diag = np.real(np.diag(H.to_matrix()))
E = np.array([energy(bits(k), lam) for k in range(2 ** N)])
print(f"largest difference from the QUBO: {np.max(np.abs(diag - E)):.2e}")
print(f"ground state: {held(bits(int(np.argmin(diag))))}")
print(f"couplings that are not zero: {int(np.sum(np.abs(J) > 1e-12))} of {N * (N - 1) // 2}")
`,
      solution: `# Step 2: from QUBO to Ising
${MARKET}${ISING}
from qiskit.quantum_info import SparsePauliOp


def pauli(label_at):
    lab = ["I"] * N
    for i in label_at:
        lab[N - 1 - i] = "Z"            # Qiskit strings put qubit 0 on the right
    return "".join(lab)


lam = 0.05
c, h, J = to_ising(lam)
terms = [("I" * N, c)] + [(pauli([i]), h[i]) for i in range(N)]
terms += [(pauli([i, j]), J[i, j]) for i in range(N) for j in range(i + 1, N)]
H = SparsePauliOp.from_list(terms)
diag = np.real(np.diag(H.to_matrix()))
E = np.array([energy(bits(k), lam) for k in range(2 ** N)])
print(f"largest difference from the QUBO: {np.max(np.abs(diag - E)):.2e}")
print(f"ground state: {held(bits(int(np.argmin(diag))))}")
print(f"couplings that are not zero: {int(np.sum(np.abs(J) > 1e-12))} of {N * (N - 1) // 2}")
`,
      validate: ({ stdout, stderr }) => {
        if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
        const d = num(stdout, /largest difference from the QUBO: ([\d.e+-]+)/)
        if (d == null) return { pass: false, message: 'Print the largest difference between the Hamiltonian’s diagonal and the QUBO.' }
        if (d > 1e-9) return { pass: false, message: `The diagonal differs from the QUBO by ${d}. to_ising still misses terms: every i needs its (Q[i,i] + L[i]) / 2, and every pair its w / 4 in c, h[i], h[j] and J[i,j].` }
        if (!/ground state: BANK \+ BOND/.test(stdout)) return { pass: false, message: 'The ground state should be BANK and BOND.' }
        if (!/couplings that are not zero: 10 of 10/.test(stdout)) return { pass: false, message: 'Every pair should be coupled: the penalty touches all of them.' }
        return { pass: true, message: 'The Hamiltonian is the QUBO, term for term, and every pair is coupled. Now search it with QAOA.' }
      },
    },
    {
      title: 'Penalty QAOA against random guessing',
      goal: 'Build one layer of penalty QAOA from RZ, RZZ and RX gates, grid-search its angles, and compare the chance of the optimum with the 10% of a random guess on budget.',
      hint: 'After qc.h(range(N)), call cost_layer(qc, h, J, s), then qc.rx(2 * beta, i) on every qubit. Probabilities are indexed by basis state, so the optimum BANK + BOND is index 0b10010 = 18.',
      code: `# Step 3: penalty QAOA, measured against the baseline it has to beat
${MARKET}${ISING}${QAOA}
lam = 0.05
c, h, J = to_ising(lam)
s = np.sum(np.abs(h)) + np.sum(np.abs(J))
E = np.array([energy(bits(k), lam) for k in range(2 ** N)])
OPT = 0b10010                                # BANK + BOND

qc = QuantumCircuit(N)
qc.h(range(N))
# TODO: one cost layer, then the X mixer on every qubit
# cost_layer(qc, h, J, s)
# for i in range(N):
#     qc.rx(2 * beta, i)

value, g, b = grid_search(qc, E) if qc.parameters else (E.mean(), 0.0, 0.0)
p = probabilities(qc, g, b) if qc.parameters else Statevector(qc).probabilities()
on_budget = sum(p[k] for k in range(2 ** N) if sum(bits(k)) == B)
print(f"tuned gamma = {g:.4f}, beta = {b:.4f}, average energy {value:.5f}")
print(f"penalty QAOA: optimum {p[OPT]:.4f}, on budget {on_budget:.4f}")
print(f"random guess on budget: {1 / 10:.4f}")
`,
      solution: `# Step 3: penalty QAOA, measured against the baseline it has to beat
${MARKET}${ISING}${QAOA}
lam = 0.05
c, h, J = to_ising(lam)
s = np.sum(np.abs(h)) + np.sum(np.abs(J))
E = np.array([energy(bits(k), lam) for k in range(2 ** N)])
OPT = 0b10010                                # BANK + BOND

qc = QuantumCircuit(N)
qc.h(range(N))
cost_layer(qc, h, J, s)
for i in range(N):
    qc.rx(2 * beta, i)

value, g, b = grid_search(qc, E) if qc.parameters else (E.mean(), 0.0, 0.0)
p = probabilities(qc, g, b) if qc.parameters else Statevector(qc).probabilities()
on_budget = sum(p[k] for k in range(2 ** N) if sum(bits(k)) == B)
print(f"tuned gamma = {g:.4f}, beta = {b:.4f}, average energy {value:.5f}")
print(f"penalty QAOA: optimum {p[OPT]:.4f}, on budget {on_budget:.4f}")
print(f"random guess on budget: {1 / 10:.4f}")
`,
      validate: ({ code: source, stdout, stderr }) => {
        if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
        const code = live(source)
        if (!/cost_layer\s*\(\s*qc/.test(code) || !/\.rx\s*\(/.test(code)) return { pass: false, message: 'The circuit is still just Hadamards. Add cost_layer(qc, h, J, s) and an RX(2 beta) on every qubit.' }
        const opt = num(stdout, /penalty QAOA: optimum ([\d.]+)/)
        if (opt == null) return { pass: false, message: 'Print the chance of the optimum.' }
        if (opt >= 0.1) return { pass: false, message: `Penalty QAOA at depth 1 should come out below random guessing, and you got ${opt}. Check the angles use gamma / s and 2 * beta.` }
        if (Math.abs(opt - 1 / 32) < 1e-4) return { pass: false, message: 'Exactly 1/32 is the even superposition untouched: the cost layer or the mixer is not reaching the circuit.' }
        return { pass: true, message: `Penalty QAOA gives the optimum ${(opt * 100).toFixed(1)}% of the time, below the 10% of a random guess on budget. Next, a mixer that never leaves the budget.` }
      },
    },
    {
      title: 'The XY mixer from the Dicke state',
      goal: 'Start in the Dicke state, replace the X mixer with XX+YY gates on a ring, grid-search one layer, and show that every shot meets the budget and the optimum beats random guessing.',
      hint: 'qc.append(dicke(), range(N)) first; after the cost layer, qc.append(XXPlusYYGate(2 * beta), [a, b]) for every (a, b) in RING. The budget is built in, so use the cost without the penalty: to_ising(0.0).',
      code: `# Step 4: never leave the budget
# The Dicke state holds every basket on budget, equally weighted. XX + YY on a
# pair swaps a held asset for an unheld one, so the number held never changes.
${MARKET}${ISING}${QAOA}
lam = 0.0                                    # the budget is built in now
c, h, J = to_ising(lam)
s = np.sum(np.abs(h)) + np.sum(np.abs(J))
E = np.array([energy(bits(k), lam) for k in range(2 ** N)])
OPT = 0b10010

# The Dicke state is prepared once and every grid point evolves it, which
# is much faster than re-synthesising the preparation 576 times.
qc = QuantumCircuit(N)
cost_layer(qc, h, J, s)
# TODO: start from the Dicke state, and mix with XX + YY round the ring
# start = Statevector(dicke())
# for a, b in RING:
#     qc.append(XXPlusYYGate(2 * beta), [a, b])
start = Statevector.from_label("+" * N)
for i in range(N):
    qc.rx(2 * beta, i)

value, g, b = grid_search(qc, E, start)
p = probabilities(qc, g, b, start)
on_budget = sum(p[k] for k in range(2 ** N) if sum(bits(k)) == B)
print(f"start state alone: optimum {start.probabilities()[OPT]:.4f}")
print(f"XY QAOA: optimum {p[OPT]:.4f}, on budget {on_budget:.4f}")
`,
      solution: `# Step 4: never leave the budget
${MARKET}${ISING}${QAOA}
lam = 0.0                                    # the budget is built in now
c, h, J = to_ising(lam)
s = np.sum(np.abs(h)) + np.sum(np.abs(J))
E = np.array([energy(bits(k), lam) for k in range(2 ** N)])
OPT = 0b10010

# The Dicke state is prepared once and every grid point evolves it, which
# is much faster than re-synthesising the preparation 576 times.
qc = QuantumCircuit(N)
cost_layer(qc, h, J, s)
start = Statevector(dicke())
for a, b in RING:
    qc.append(XXPlusYYGate(2 * beta), [a, b])

value, g, b = grid_search(qc, E, start)
p = probabilities(qc, g, b, start)
on_budget = sum(p[k] for k in range(2 ** N) if sum(bits(k)) == B)
print(f"start state alone: optimum {start.probabilities()[OPT]:.4f}")
print(f"XY QAOA: optimum {p[OPT]:.4f}, on budget {on_budget:.4f}")
`,
      validate: ({ code: source, stdout, stderr }) => {
        if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
        const code = live(source)
        if (!/XXPlusYYGate\s*\(/.test(code) || !/Statevector\s*\(\s*dicke/.test(code)) return { pass: false, message: 'The circuit still starts in every basket and mixes with RX. Start from Statevector(dicke()) and use XXPlusYYGate(2 * beta) on the ring pairs.' }
        const budget = num(stdout, /on budget ([\d.]+)/)
        const opt = num(stdout, /XY QAOA: optimum ([\d.]+)/)
        if (budget == null || budget < 0.9999) return { pass: false, message: `Every shot should meet the budget, and ${budget} of them do. Something in the circuit does not conserve the number held: X or RX gates, or a Hadamard.` }
        if (opt == null || opt <= 0.1) return { pass: false, message: `XY QAOA should beat the random 10%, and you got ${opt}. Check the cost layer sits between the Dicke state and the mixer.` }
        return { pass: true, message: `Every shot on budget, and the optimum ${(opt * 100).toFixed(1)}% of the time against 10% for random guessing. Last step: the cost, and noise.` }
      },
    },
    {
      title: 'The CNOT count and an Aer noise run',
      goal: 'Count the CNOTs of both circuits, all-to-all and routed onto a line, then run the XY circuit under depolarising noise on Aer and find where it falls below random guessing.',
      hint: 'transpile(qc, basis_gates=["cx", "rz", "sx", "x"], optimization_level=1) for all-to-all; add coupling_map=CouplingMap.from_line(N) for the line. For noise, NoiseModel().add_all_qubit_quantum_error(depolarizing_error(p, 2), ["cx"]) and AerSimulator(method="density_matrix", noise_model=...).',
      code: `# Step 5: what it costs on a device, and what noise does
${MARKET}${ISING}${QAOA}
import matplotlib.pyplot as plt
from qiskit.transpiler import CouplingMap
from qiskit_aer import AerSimulator
from qiskit_aer.noise import NoiseModel, depolarizing_error

BASIS = ["cx", "rz", "sx", "x"]
OPT = 0b10010


def build(mixer, lam, g, b):
    c, h, J = to_ising(lam)
    s = np.sum(np.abs(h)) + np.sum(np.abs(J))
    qc = QuantumCircuit(N)
    if mixer == "xy":
        qc.append(dicke(), range(N))
    else:
        qc.h(range(N))
    cost_layer(qc, h, J, s)
    for i in range(N):
        if mixer == "x":
            qc.rx(2 * beta, i)
    if mixer == "xy":
        for a, c2 in RING:
            qc.append(XXPlusYYGate(2 * beta), [a, c2])
    return qc.assign_parameters({gamma: g, beta: b})


def cx_count(qc, line=False):
    # TODO: transpile and count CNOTs, on a line when asked
    # kw = {"coupling_map": CouplingMap.from_line(N)} if line else {}
    # t = transpile(qc, basis_gates=BASIS, optimization_level=1, seed_transpiler=7, **kw)
    # return t.count_ops().get("cx", 0)
    return 0


E0 = np.array([energy(bits(k), 0.0) for k in range(2 ** N)])
c, h, J = to_ising(0.0)
s = np.sum(np.abs(h)) + np.sum(np.abs(J))
probe = QuantumCircuit(N)
cost_layer(probe, h, J, s)
for a, c2 in RING:
    probe.append(XXPlusYYGate(2 * beta), [a, c2])
_, g, b = grid_search(probe, E0, Statevector(dicke()))
xy = build("xy", 0.0, g, b)
pen = build("x", 0.05, 1.0, 0.4)
print(f"penalty circuit: {cx_count(pen)} CNOTs all-to-all, {cx_count(pen, line=True)} on a line")
print(f"XY circuit: {cx_count(xy)} CNOTs all-to-all")

measured = xy.copy()
measured.measure_all()
tq = transpile(measured, basis_gates=BASIS, optimization_level=1, seed_transpiler=7)
rates, results = [0.0, 0.01, 0.03], []
for p in rates:
    noise = NoiseModel()
    if p:
        noise.add_all_qubit_quantum_error(depolarizing_error(p, 2), ["cx"])
    counts = AerSimulator(method="density_matrix", noise_model=noise).run(tq, shots=20000, seed_simulator=3).result().get_counts()
    opt = counts.get(format(OPT, f"0{N}b"), 0) / 20000
    budget = sum(v for key, v in counts.items() if key.count("1") == B) / 20000
    results.append((opt, budget))
    print(f"p = {p}: optimum {opt:.4f}, on budget {budget:.4f}, {'above' if opt > 0.1 else 'below'} random guessing")

fig, ax = plt.subplots(figsize=(5, 3))
ax.plot(rates, [r[0] for r in results], "o-", label="chance of the optimum")
ax.plot(rates, [r[1] for r in results], "s--", label="shots on budget")
ax.axhline(0.1, color="gray", ls=":", label="random guess on budget")
ax.set_xlabel("depolarising error per CNOT")
ax.set_ylim(0, 1.05)
ax.legend(fontsize=8)
fig.tight_layout()
`,
      solution: `# Step 5: what it costs on a device, and what noise does
${MARKET}${ISING}${QAOA}
import matplotlib.pyplot as plt
from qiskit.transpiler import CouplingMap
from qiskit_aer import AerSimulator
from qiskit_aer.noise import NoiseModel, depolarizing_error

BASIS = ["cx", "rz", "sx", "x"]
OPT = 0b10010


def build(mixer, lam, g, b):
    c, h, J = to_ising(lam)
    s = np.sum(np.abs(h)) + np.sum(np.abs(J))
    qc = QuantumCircuit(N)
    if mixer == "xy":
        qc.append(dicke(), range(N))
    else:
        qc.h(range(N))
    cost_layer(qc, h, J, s)
    for i in range(N):
        if mixer == "x":
            qc.rx(2 * beta, i)
    if mixer == "xy":
        for a, c2 in RING:
            qc.append(XXPlusYYGate(2 * beta), [a, c2])
    return qc.assign_parameters({gamma: g, beta: b})


def cx_count(qc, line=False):
    kw = {"coupling_map": CouplingMap.from_line(N)} if line else {}
    t = transpile(qc, basis_gates=BASIS, optimization_level=1, seed_transpiler=7, **kw)
    return t.count_ops().get("cx", 0)


E0 = np.array([energy(bits(k), 0.0) for k in range(2 ** N)])
c, h, J = to_ising(0.0)
s = np.sum(np.abs(h)) + np.sum(np.abs(J))
probe = QuantumCircuit(N)
cost_layer(probe, h, J, s)
for a, c2 in RING:
    probe.append(XXPlusYYGate(2 * beta), [a, c2])
_, g, b = grid_search(probe, E0, Statevector(dicke()))
xy = build("xy", 0.0, g, b)
pen = build("x", 0.05, 1.0, 0.4)
print(f"penalty circuit: {cx_count(pen)} CNOTs all-to-all, {cx_count(pen, line=True)} on a line")
print(f"XY circuit: {cx_count(xy)} CNOTs all-to-all")

measured = xy.copy()
measured.measure_all()
tq = transpile(measured, basis_gates=BASIS, optimization_level=1, seed_transpiler=7)
rates, results = [0.0, 0.01, 0.03], []
for p in rates:
    noise = NoiseModel()
    if p:
        noise.add_all_qubit_quantum_error(depolarizing_error(p, 2), ["cx"])
    counts = AerSimulator(method="density_matrix", noise_model=noise).run(tq, shots=20000, seed_simulator=3).result().get_counts()
    opt = counts.get(format(OPT, f"0{N}b"), 0) / 20000
    budget = sum(v for key, v in counts.items() if key.count("1") == B) / 20000
    results.append((opt, budget))
    print(f"p = {p}: optimum {opt:.4f}, on budget {budget:.4f}, {'above' if opt > 0.1 else 'below'} random guessing")

fig, ax = plt.subplots(figsize=(5, 3))
ax.plot(rates, [r[0] for r in results], "o-", label="chance of the optimum")
ax.plot(rates, [r[1] for r in results], "s--", label="shots on budget")
ax.axhline(0.1, color="gray", ls=":", label="random guess on budget")
ax.set_xlabel("depolarising error per CNOT")
ax.set_ylim(0, 1.05)
ax.legend(fontsize=8)
fig.tight_layout()
`,
      validate: ({ code: source, stdout, stderr, imageCount }) => {
        if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
        const code = live(source)
        if (!/count_ops\s*\(\s*\)/.test(code)) return { pass: false, message: 'cx_count still returns 0. Transpile the circuit and read count_ops()["cx"].' }
        if (!imageCount) return { pass: false, message: 'No chart was made. Make sure the plot runs.' }
        const all = num(stdout, /penalty circuit: (\d+) CNOTs all-to-all/)
        const line = num(stdout, /all-to-all, (\d+) on a line/)
        if (all !== 20) return { pass: false, message: `One penalty layer on five assets is 20 CNOTs, ten pairs at two each, and you counted ${all}.` }
        if (line == null || line <= all) return { pass: false, message: 'Routing onto a line should cost more CNOTs than all-to-all. Pass coupling_map=CouplingMap.from_line(N).' }
        const rows = [...stdout.matchAll(/p = ([\d.]+): optimum ([\d.]+), on budget ([\d.]+)/g)].map((m) => m.slice(1).map(Number))
        if (rows.length < 3) return { pass: false, message: 'Print a line for each of the three error rates.' }
        if (rows[0][2] < 0.999) return { pass: false, message: 'On perfect gates every shot should meet the budget.' }
        if (rows[2][2] > rows[0][2] - 0.05) return { pass: false, message: 'At 3% per CNOT noticeably fewer shots should meet the budget. Check the noise model is on every cx.' }
        return { pass: true, message: 'Project done. The circuit costs more once routed, and noise breaks the budget the mixer was meant to guarantee. On this market a few lines of classical code still win, and the checks above are how you would know if that ever changed.' }
      },
    },
  ],
  challenges: [
    'Take out BOND in the Lab, set the budget to three and raise λ from 0.05 to 0.3: find the value at which the tuned circuit stops learning anything and returns the uniform 6.25%.',
    'Tune the XY circuit at depth 2 and 3 in the code track with scipy.optimize.minimize, starting each depth from the previous one plus a zero layer, and compare with the lab’s 23.4% and 31.1%.',
    'Replace the average energy with CVaR, the mean of the best 10% of shots, as the quantity the tuner minimises, and see whether the chance of the optimum rises.',
    'Solve the same problem with continuous weights using scipy.optimize.minimize under the constraint that weights sum to one, and compare its risk and return with the best basket of two.',
    'Add a sixth asset and count the CNOTs of one penalty layer, all-to-all and on a line. The lab predicts 30 and 59.',
  ],
  expectedOutput:
    'Step 1 finds BANK and BOND by brute force and by the greedy rule, against a 0.1000 chance for a random basket on budget, a penalty threshold of 0.0243, and an optimum that breaks the budget at λ = 0.01. Step 2 matches the QUBO to rounding error, with all ten pairs coupled. Step 3 gives penalty QAOA a chance of the optimum below the random 0.1000. Step 4 starts from the Dicke state at 0.1000 and lifts the optimum above it with every shot on budget. Step 5 counts 20 CNOTs for the one-layer penalty circuit all-to-all and 34 on a line, and 54 for the XY circuit with its Dicke preparation, and Aer shows the XY circuit losing both its optimum and its budget as the error per CNOT rises. The Lab lets you choose the assets, the risk aversion, the budget and the penalty, switch mixers, and add gate error.',
  paper: {
    cite: 'Quantum Computing for Finance: State-of-the-Art and Future Prospects by Egger et al. (2020)',
    arxiv: '2006.14510',
  },
}

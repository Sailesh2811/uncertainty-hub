// Brief, guided code track and lab wiring for one project workspace.
// One module per project so /projects/:slug downloads only its own brief;
// see ../projectWorkspaces.js for the loader that maps slugs to these files.
//
// Convention shared with the Lab (components/projects/QAOALab.jsx) and
// lib/quantum/qaoa.js: bit k of a bitstring index is node k; the cost layer is
// rzz(2γ) on every edge, which is exp(-iγ Z_i Z_j) and multiplies |x> by
// exp(+2iγ C(x)) up to a global phase; the mixer is rx(2β) on every qubit.

// The starter code carries each missing line as a comment, so the checks read
// only the lines that will run.
const live = (code) => code.split('\n').filter((line) => !line.trim().startsWith('#')).join('\n')
const num = (stdout, re) => { const m = stdout.match(re); return m ? parseFloat(m[1]) : null }

const GRAPH = `N = 5
EDGES = [(0, 1), (1, 2), (2, 3), (3, 4), (0, 4)]   # a 5-node ring`

const STEP1_SOLUTION_FUNCS = `def cut_value(bits, edges):
    """Number of edges whose two ends are in different groups."""
    return sum(1 for i, j in edges if bits[i] != bits[j])

def brute_force(n, edges):
    """(best cut, number of assignments that reach it), over all 2**n."""
    values = [cut_value(b, edges) for b in product([0, 1], repeat=n)]
    best = max(values)
    return best, values.count(best)`

const STEP2_SOLUTION_FUNCS = `def qaoa_circuit(gammas, betas):
    """|+>^N, then for each layer: rzz(2g) on every edge, rx(2b) on every qubit."""
    qc = QuantumCircuit(N)
    qc.h(range(N))
    for g, b in zip(gammas, betas):
        for i, j in EDGES:
            qc.rzz(2 * g, i, j)
        for q in range(N):
            qc.rx(2 * b, q)
    return qc

def apply_rx(state, q, beta):
    """rx(2*beta) = cos(beta) I - i sin(beta) X on qubit q of an N-qubit state."""
    psi = state.reshape([2] * N)
    axis = N - 1 - q                      # qubit q is bit q: axis N-1-q
    a0 = np.take(psi, 0, axis=axis)
    a1 = np.take(psi, 1, axis=axis)
    c, s = np.cos(beta), np.sin(beta)
    return np.stack([c * a0 - 1j * s * a1, -1j * s * a0 + c * a1], axis=axis).reshape(-1)

def fast_expected_cut(gammas, betas):
    """<C> with no circuit: the cost layer is a phase exp(+2i g C(x))."""
    state = np.full(2 ** N, 2 ** (-N / 2), dtype=complex)
    for g, b in zip(gammas, betas):
        state = state * np.exp(2j * g * CUTS)
        for q in range(N):
            state = apply_rx(state, q, b)
    return float(np.abs(state) ** 2 @ CUTS)

def ring_formula(g, b):
    """Exact p = 1 value on a ring: each edge gives 1/2 - 1/4 sin(4b) sin(4g)."""
    return len(EDGES) * (0.5 - 0.25 * np.sin(4 * b) * np.sin(4 * g))`

const STEP2_HEADER = `import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

${GRAPH}

def cut_value(bits):
    return sum(1 for i, j in EDGES if bits[i] != bits[j])

# CUTS[x] is the cut of basis state x, where bit k of x is node k
CUTS = np.array([cut_value([(x >> k) & 1 for k in range(N)]) for x in range(2 ** N)])`

const STEP3_HEADER = `${STEP2_HEADER}

${STEP2_SOLUTION_FUNCS}`

const STEP3_SOLUTION_FUNCS = `def optimise(p, starts=4, seed=0):
    """Maximise <C> at depth p from several random starts with COBYLA."""
    rng = np.random.default_rng(seed)
    best, evals = None, 0
    for _ in range(starts):
        x0 = np.concatenate([rng.uniform(0, np.pi / 2, p), rng.uniform(0, np.pi / 2, p)])
        res = minimize(lambda x: -fast_expected_cut(x[:p], x[p:]), x0,
                       method="COBYLA", options={"maxiter": 400})
        evals += res.nfev
        if best is None or res.fun < best.fun:
            best = res
    return best.x[:p], best.x[p:], -best.fun, evals`

const STEP4_HEADER = `import numpy as np
import matplotlib.pyplot as plt
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

${GRAPH}
MAX_CUT, N_OPTIMAL = 4, 10
GAMMA, BETA = 3 * np.pi / 8, np.pi / 8     # the p = 1 optimum from step 3

def cut_value(bits):
    return sum(1 for i, j in EDGES if bits[i] != bits[j])

qc = QuantumCircuit(N)
qc.h(range(N))
for i, j in EDGES:
    qc.rzz(2 * GAMMA, i, j)
for q in range(N):
    qc.rx(2 * BETA, q)
qc.measure_all()

SHOTS = 2000
counts = AerSimulator().run(qc, shots=SHOTS, seed_simulator=11).result().get_counts()`

const STEP4_SOLUTION_FUNCS = `def summarise(counts):
    """Shots per cut value, the mean cut and its standard error."""
    per_cut = np.zeros(len(EDGES) + 1, dtype=int)
    for s, n in counts.items():
        per_cut[cut_value([int(c) for c in s[::-1]])] += n   # Qiskit strings are reversed
    shots = per_cut.sum()
    values = np.arange(len(EDGES) + 1)
    mean = (per_cut @ values) / shots
    var = (per_cut @ values ** 2) / shots - mean ** 2
    return per_cut, mean, np.sqrt(var / shots)`

const STEP4_PRINTS = `per_cut, mean, stderr = summarise(counts)
print(f"sampled <C> = {mean:.3f} +/- {stderr:.3f}  (exact 3.750)")
print(f"P(optimal) sampled = {per_cut[MAX_CUT] / SHOTS:.3f}  (exact 0.879, random guessing {N_OPTIMAL / 2 ** N:.3f})")`

const STEP5_HEADER = `import numpy as np
import matplotlib.pyplot as plt
from qiskit import QuantumCircuit, transpile
from qiskit.transpiler import CouplingMap
from qiskit_aer import AerSimulator
from qiskit_aer.noise import NoiseModel, depolarizing_error, ReadoutError

${GRAPH}
EPS2, READOUT = 0.01, 0.02                 # 1% per CNOT, 2% per readout
ANGLES = {1: ([3 * np.pi / 8], [np.pi / 8]),
          2: ([1.8332, 2.1224], [1.0192, 1.3084])}   # optima from step 3

def cut_value(bits):
    return sum(1 for i, j in EDGES if bits[i] != bits[j])

def qaoa_circuit(gammas, betas):
    qc = QuantumCircuit(N)
    qc.h(range(N))
    for g, b in zip(gammas, betas):
        for i, j in EDGES:
            qc.rzz(2 * g, i, j)
        for q in range(N):
            qc.rx(2 * b, q)
    qc.measure_all()
    return qc

def mean_cut(counts):
    shots = sum(counts.values())
    return sum(n * cut_value([int(c) for c in s[::-1]]) for s, n in counts.items()) / shots`

export default {
    slug: 'qaoa-maxcut-network-partitioning',
    level: 'intermediate',
    levelLabel: 'Intermediate',
    tag: 'Optimization',
    title: 'QAOA for Max-Cut: Network Partitioning and Logistics',
    summary:
      'Split the nodes of a network into two groups so that as many connections as possible run between the groups. This is Max-Cut, a hard problem behind clustering, circuit layout and load balancing. You will build the Quantum Approximate Optimization Algorithm (QAOA) and take it apart: write the cost as an energy, derive the exact p = 1 result by hand and check it against a simulator you write yourself, optimise deeper circuits, sample answers with honest error bars, and then price the circuit on hardware, where routing adds gates and every gate adds noise. The goal is to know what QAOA actually delivers, not only how to run it.',
    estimate: '60 to 80 min',
    concepts: ['Ising cost Hamiltonian', 'QAOA ansatz', 'Exact p = 1 analysis', 'Variational optimisation', 'Sampling error', 'Routing and noise'],
    objectives: [
      'Write Max-Cut as the energy H_C = \\sum_{(i,j)\\in E} Z_i Z_j and convert between H_C and the cut C = (|E| - H_C)/2.',
      'Derive the p = 1 expected cut on a ring, \\tfrac{1}{2} - \\tfrac{1}{4}\\sin 4\\beta\\sin 4\\gamma per edge, and confirm it matches a state-vector simulator you wrote.',
      'Read the p = 1 landscape: its period, its symmetry, and why triangles lower the peak.',
      'Optimise deeper circuits with a classical optimiser, and count what each extra layer costs in evaluations.',
      'Estimate the expected cut from shots with a standard error, and compare QAOA with random guessing honestly.',
      'Count the CNOTs a circuit needs on a given device, and predict how noise pulls the answer back toward random guessing.',
      'Choose the depth that works best on a noisy device.',
    ],
    // `workbench` names the panel where the step is done, and the Guide shows a
    // button that opens it. Omit it for a step that is reading only.
    steps: [
      {
        title: 'Max-Cut as an energy',
        body:
          'Put each node i in group z_i = +1 or z_i = -1. An edge (i, j) is cut when z_i \\ne z_j, that is when z_i z_j = -1, so its cut indicator is \\tfrac{1}{2}(1 - z_i z_j). Summing over edges gives the cut C(z) = \\tfrac{1}{2}\\sum_{(i,j)\\in E}(1 - z_i z_j). Replace each z_i with the Pauli operator Z_i, which has eigenvalue +1 on |0\\rangle and -1 on |1\\rangle, and the cost becomes an operator that is diagonal in the computational basis. It is convenient to use the energy H_C = \\sum_{(i,j)\\in E} Z_i Z_j, since C = (|E| - H_C)/2: a large cut is a low energy. Worked example on the 5-node ring: the assignment 01010 (nodes 1 and 3 in group 1) cuts every edge except (0, 4), so C = 4, which is the maximum for an odd ring. Ten of the 32 assignments reach it. Random guessing cuts each edge with probability \\tfrac{1}{2}, so it expects |E|/2 = 2.5 and finds an optimum with probability 10/32 \\approx 0.31. Those two numbers are the baseline QAOA must beat. Code step 1 computes them.',
        workbench: 'code',
      },
      {
        title: 'The QAOA circuit, with one convention',
        workbench: 'code',
        body:
          'QAOA prepares |\\gamma, \\beta\\rangle = U_B(\\beta_p)U_C(\\gamma_p)\\cdots U_B(\\beta_1)U_C(\\gamma_1)|+\\rangle^{\\otimes n}, where |+\\rangle^{\\otimes n} is the equal superposition of all 2^n assignments. The cost layer is U_C(\\gamma) = e^{-i\\gamma H_C}, which Qiskit writes as rzz(2\\gamma) on every edge. Since Z_i Z_j = 1 - 2c_{ij}, where c_{ij} is the cut indicator, this multiplies each basis state |x\\rangle by e^{-i\\gamma|E|}e^{+2i\\gamma C(x)}. The first factor is the same for every x (a global phase), so the cost layer marks each assignment with a phase proportional to its cut. The mixer is U_B(\\beta) = e^{-i\\beta\\sum_k X_k}, which is rx(2\\beta) on every qubit. The cost layer alone changes no probability, because it only adds phases. The mixer turns phase differences into amplitude differences. Code step 2 builds this circuit in Qiskit, then asks you to write your own simulator from the two facts above and check the two agree.',
      },
      {
        title: 'The p = 1 result, exactly',
        workbench: 'lab',
        body:
          'At depth p = 1 the expected cut has a closed form, because each edge term only feels its neighbours. For an edge (u, v) whose ends have degrees d_u and d_v and share \\lambda common neighbours, \\langle c_{uv}\\rangle = \\tfrac{1}{2} - \\tfrac{1}{4}\\sin 4\\beta\\,\\sin 2\\gamma\\,(\\cos^{d_u-1}2\\gamma + \\cos^{d_v-1}2\\gamma) - \\tfrac{1}{4}\\sin^2 2\\beta\\,\\cos^{d_u+d_v-2-2\\lambda}2\\gamma\\,(1 - \\cos^{\\lambda}4\\gamma) (Wang, Hadfield, Jiang and Rieffel, 2018, in this project\'s convention). On a ring every node has degree 2 and there are no triangles, so it collapses to \\langle c\\rangle = \\tfrac{1}{2} - \\tfrac{1}{4}\\sin 4\\beta\\sin 4\\gamma. Worked example at \\gamma = 0.8, \\beta = 0.5: \\sin 2.0 = 0.909 and \\sin 3.2 = -0.058, so \\langle c\\rangle = 0.5 + 0.25 \\times 0.909 \\times 0.058 = 0.513 and \\langle C\\rangle = 5 \\times 0.513 = 2.566, barely above random guessing. The best a ring can do at p = 1 is \\tfrac{3}{4} per edge, reached when \\sin 4\\beta\\sin 4\\gamma = -1, for example \\gamma = 3\\pi/8, \\beta = \\pi/8. That gives \\langle C\\rangle = 3.75 and an approximation ratio \\langle C\\rangle / C_{\\max} = 3.75/4 = 0.9375.',
      },
      {
        title: 'Read the landscape',
        workbench: 'lab',
        body:
          'Plot \\langle C\\rangle over (\\gamma, \\beta) and three facts show. First, the period. Cut values are whole numbers, so \\gamma \\to \\gamma + \\pi changes nothing, and \\beta \\to \\beta + \\pi/2 applies X to every qubit, which swaps the two groups and leaves every cut the same. So \\gamma \\in [0, \\pi) and \\beta \\in [0, \\pi/2) cover everything. Second, the symmetry: (\\gamma, \\beta) and (\\pi - \\gamma, \\pi/2 - \\beta) give the same value, so every peak has a twin. Third, triangles hurt. In the formula, \\lambda > 0 adds a term that pulls the value down, because the three edges of a triangle cannot all be cut at once. In the Lab, open Landscape: compare the ring with the Bowtie and K4, click the peak, and read off \\gamma and \\beta.',
      },
      {
        title: 'Deeper circuits and the optimiser',
        workbench: 'code',
        body:
          'Beyond p = 1 there is no simple formula, so a classical optimiser searches the 2p angles. Each step it asks the quantum circuit (here, your simulator) for \\langle C\\rangle and moves the angles. That loop is why QAOA is called hybrid. Depth helps: on the 5-ring, p = 2 reaches \\langle C\\rangle = 4.000, the exact optimum, because two layers let every edge feel the whole ring. On a long ring each edge only feels 2p + 2 nodes, and the best ratio is (2p + 1)/(2p + 2): 0.75, 0.83, 0.88 for p = 1, 2, 3. Depth also costs: 2p angles to search, more local optima, and many more evaluations. A good trick is to start depth p + 1 from the depth-p angles stretched to one more layer (interpolation), which the Lab uses. Code step 3 optimises p = 1, 2, 3 and counts the evaluations.',
      },
      {
        title: 'From amplitudes to answers',
        workbench: 'code',
        body:
          'A device gives bitstrings, not \\langle C\\rangle. With S shots the sample mean has standard error \\sigma/\\sqrt{S}, where \\sigma is the spread of the cut values: halve the error and you pay four times the shots. At the p = 1 optimum on the 5-ring an optimal cut comes out with probability 0.879, against 0.31 for random guessing. Be honest about what that shows. On 5 nodes, ten random guesses almost surely include an optimum too, and a classical algorithm (Goemans and Williamson, 1995) guarantees at least 0.878 of the Max-Cut on any graph in polynomial time. No quantum advantage for Max-Cut is known. Small examples teach the mechanism, not a speed-up. Code step 4 samples the circuit and reports the mean with its error bar.',
      },
      {
        title: 'Price it on hardware',
        workbench: 'lab',
        body:
          'Real chips have limited wiring. Each rzz is two CNOTs. On a device where every pair can interact, a p-layer circuit on the ring needs 2p|E| = 10p CNOTs. On a line of qubits the edge (0, 4) is not wired, so the router inserts SWAPs, three CNOTs each, and p = 1 needs 19 CNOTs, the same count Qiskit\'s transpiler gives. The ZZ gates of one layer commute, so a router may apply them in any order. The Lab does, and needs 35 CNOTs at p = 2, while Qiskit at optimisation level 1 keeps the listed order and needs 42. A simple noise model: if each CNOT fails with probability \\varepsilon, the chance nothing fails is F = (1 - \\varepsilon)^{N_{CX}}. Assume a failure scrambles the register completely and each bit is misread with probability r. Then \\langle C\\rangle_{noisy} = |E|/2 + F(1 - 2r)^2(\\langle C\\rangle - |E|/2): noise shrinks the advantage over random guessing by the factor F(1 - 2r)^2. Worked example: 19 CNOTs at \\varepsilon = 1% give F = 0.99^{19} = 0.826, and r = 2% gives (0.96)^2 = 0.922, so \\langle C\\rangle_{noisy} = 2.5 + 0.826 \\times 0.922 \\times 1.25 = 3.45. A full noisy simulation gives about 3.53. The model is pessimistic, because one local error does not scramble every qubit. In the Lab, open Depth and hardware and switch the device.',
      },
      {
        title: 'Choose the depth',
        workbench: 'code',
        body:
          'On an ideal device deeper is never worse. On a real one each layer adds CNOTs, so F falls while the ideal \\langle C\\rangle rises, and the best depth is where these balance. On the 5-ring over a line with 1% CNOT error, p = 2 still wins slightly (about 3.60 against 3.53 in simulation), but at 3% error p = 1 is better. In the Lab, run the depth sweep for different error rates and topologies and watch the best p move. Code step 5 transpiles p = 1 and p = 2 onto a line, runs them with a noise model, and compares the result with the formula above.',
      },
    ],
    codeTrack: [
      {
        title: 'The graph, the cut, and the baseline',
        goal: 'Write the cut function and a brute-force search that returns both the best cut and how many assignments reach it. Then compute the random-guessing baseline.',
        hint: 'cut_value(bits, edges) counts edges with bits[i] != bits[j]. brute_force(n, edges) loops over product([0, 1], repeat=n), keeps every value, and returns (max, count of the max).',
        code: `# Step 1: the graph, the cut, and what random guessing achieves
from itertools import product

${GRAPH}
TRIANGLE = [(0, 1), (1, 2), (0, 2)]

def cut_value(bits, edges):
    """Number of edges whose two ends are in different groups."""
    # TODO: count the edges (i, j) with bits[i] != bits[j]
    return 0

def brute_force(n, edges):
    """(best cut, number of assignments that reach it), over all 2**n."""
    # TODO: evaluate every assignment in product([0, 1], repeat=n)
    #       and return the best value and how many times it occurs
    return 0, 0

best, count = brute_force(N, EDGES)
print(f"5-ring: Max-Cut = {best}, reached by {count} of {2 ** N} assignments")
tb, tc = brute_force(3, TRIANGLE)
print(f"triangle: Max-Cut = {tb}, reached by {tc} of 8 assignments")
print(f"random guessing: expected cut = {len(EDGES) / 2}, P(optimal) = {count / 2 ** N:.4f}")
`,
        solution: `# Step 1: the graph, the cut, and what random guessing achieves
from itertools import product

${GRAPH}
TRIANGLE = [(0, 1), (1, 2), (0, 2)]

${STEP1_SOLUTION_FUNCS}

best, count = brute_force(N, EDGES)
print(f"5-ring: Max-Cut = {best}, reached by {count} of {2 ** N} assignments")
tb, tc = brute_force(3, TRIANGLE)
print(f"triangle: Max-Cut = {tb}, reached by {tc} of 8 assignments")
print(f"random guessing: expected cut = {len(EDGES) / 2}, P(optimal) = {count / 2 ** N:.4f}")
`,
        validate: ({ stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          const ring = stdout.match(/5-ring: Max-Cut = (\d+), reached by (\d+)/)
          if (!ring || ring[1] !== '4') return { pass: false, message: 'The 5-ring should have Max-Cut 4. Check cut_value and that brute_force returns the maximum.' }
          if (ring[2] !== '10') return { pass: false, message: `Found ${ring[2]} optimal assignments; there are 10. Count every assignment that reaches the maximum.` }
          const tri = stdout.match(/triangle: Max-Cut = (\d+), reached by (\d+)/)
          if (!tri || tri[1] !== '2' || tri[2] !== '6') return { pass: false, message: 'The triangle should give Max-Cut 2, reached by 6 assignments. Make sure the functions use the edges they are given.' }
          if (!/P\(optimal\) = 0\.3125/.test(stdout)) return { pass: false, message: 'Random guessing should find an optimum with probability 10/32 = 0.3125.' }
          return { pass: true, message: 'Max-Cut 4, ten optimal assignments, and a baseline of 2.5 and 0.3125 for QAOA to beat. Next, the circuit.' }
        },
      },
      {
        title: 'Two ways to compute the expected cut',
        goal: 'Write the depth-p QAOA circuit in Qiskit, then write your own state-vector simulator from the phase rule and the rx matrix, and the exact p = 1 ring formula. All three must agree.',
        hint: 'Cost layer as a phase: state * np.exp(2j * g * CUTS). rx(2b) on qubit q: reshape to [2]*N, take the two slices along axis N-1-q, and combine them as c*a0 - 1j*s*a1 and -1j*s*a0 + c*a1.',
        code: `# Step 2: the circuit, your own simulator, and the exact formula
${STEP2_HEADER}

def qaoa_circuit(gammas, betas):
    """|+>^N, then for each layer: rzz(2g) on every edge, rx(2b) on every qubit."""
    qc = QuantumCircuit(N)
    qc.h(range(N))
    # TODO: for each (g, b) in zip(gammas, betas): the cost layer, then the mixer
    return qc

def apply_rx(state, q, beta):
    """rx(2*beta) = cos(beta) I - i sin(beta) X on qubit q of an N-qubit state."""
    # TODO: reshape to [2]*N; qubit q is axis N-1-q; mix the two slices
    return state

def fast_expected_cut(gammas, betas):
    """<C> with no circuit: the cost layer is a phase exp(+2i g C(x))."""
    state = np.full(2 ** N, 2 ** (-N / 2), dtype=complex)
    # TODO: for each layer, multiply by the phase, then apply_rx to every qubit
    return float(np.abs(state) ** 2 @ CUTS)

def ring_formula(g, b):
    """Exact p = 1 value on a ring."""
    # TODO: len(EDGES) * (1/2 - 1/4 sin(4b) sin(4g))
    return 0.0

def qiskit_expected_cut(gammas, betas):
    return float(Statevector(qaoa_circuit(gammas, betas)).probabilities() @ CUTS)

print(f"Qiskit  <C>(0.8, 0.5) = {qiskit_expected_cut([0.8], [0.5]):.6f}")
print(f"yours   <C>(0.8, 0.5) = {fast_expected_cut([0.8], [0.5]):.6f}")
print(f"formula <C>(0.8, 0.5) = {ring_formula(0.8, 0.5):.6f}")
G2, B2 = [0.4, 0.9], [0.3, 0.6]
print(f"p=2: Qiskit {qiskit_expected_cut(G2, B2):.6f}, yours {fast_expected_cut(G2, B2):.6f}")
`,
        solution: `# Step 2: the circuit, your own simulator, and the exact formula
${STEP2_HEADER}

${STEP2_SOLUTION_FUNCS}

def qiskit_expected_cut(gammas, betas):
    return float(Statevector(qaoa_circuit(gammas, betas)).probabilities() @ CUTS)

print(f"Qiskit  <C>(0.8, 0.5) = {qiskit_expected_cut([0.8], [0.5]):.6f}")
print(f"yours   <C>(0.8, 0.5) = {fast_expected_cut([0.8], [0.5]):.6f}")
print(f"formula <C>(0.8, 0.5) = {ring_formula(0.8, 0.5):.6f}")
G2, B2 = [0.4, 0.9], [0.3, 0.6]
print(f"p=2: Qiskit {qiskit_expected_cut(G2, B2):.6f}, yours {fast_expected_cut(G2, B2):.6f}")
`,
        validate: ({ code: source, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          const code = live(source)
          if (!/\.rzz\s*\(/.test(code) || !/\.rx\s*\(/.test(code)) return { pass: false, message: 'Build the circuit with rzz(2g) on every edge and rx(2b) on every qubit, once per layer.' }
          const TARGET = 2.566349
          const q = num(stdout, /Qiskit\s+<C>\(0\.8, 0\.5\) = ([\d.]+)/)
          if (q === null || Math.abs(q - TARGET) > 1e-5) return { pass: false, message: `The Qiskit circuit gives ${q}; it should give 2.566349. Check that the cost layer is rzz(2*g) and the mixer rx(2*b).` }
          const y = num(stdout, /yours\s+<C>\(0\.8, 0\.5\) = ([\d.]+)/)
          if (y === null || Math.abs(y - TARGET) > 1e-5) {
            const hint = y !== null && Math.abs(y - 2.433651) < 1e-4 ? ' That is the value for the opposite phase: the cost layer is exp(+2i g C).' : ''
            return { pass: false, message: `Your simulator gives ${y}; it should match Qiskit's 2.566349.${hint}` }
          }
          const f = num(stdout, /formula <C>\(0\.8, 0\.5\) = ([\d.]+)/)
          if (f === null || Math.abs(f - TARGET) > 1e-5) return { pass: false, message: `The formula gives ${f}; it should give 2.566349. Each edge is 1/2 - 1/4 sin(4b) sin(4g).` }
          const p2 = stdout.match(/p=2: Qiskit ([\d.]+), yours ([\d.]+)/)
          if (!p2 || Math.abs(parseFloat(p2[1]) - parseFloat(p2[2])) > 1e-6) return { pass: false, message: 'At p = 2 your simulator and Qiskit disagree. Apply the phase and the mixer once per layer, in that order.' }
          return { pass: true, message: 'Three independent routes give 2.566349, and your simulator matches Qiskit at p = 2. Now optimise.' }
        },
      },
      {
        title: 'Optimise depth 1, 2 and 3',
        goal: 'Write an optimiser that maximises the expected cut at depth p from several random starts, using your fast simulator. Report the approximation ratio and the number of evaluations for p = 1, 2 and 3.',
        hint: 'scipy.optimize.minimize minimises, so pass the negative: lambda x: -fast_expected_cut(x[:p], x[p:]). Use method="COBYLA", and add up res.nfev over the starts.',
        code: `# Step 3: the hybrid loop, at three depths
from scipy.optimize import minimize
${STEP3_HEADER}

MAX_CUT = 4

def optimise(p, starts=4, seed=0):
    """Maximise <C> at depth p. Return (gammas, betas, best <C>, total evaluations)."""
    rng = np.random.default_rng(seed)
    # TODO: for each start, draw 2p angles in [0, pi/2), run COBYLA on
    #       -fast_expected_cut, keep the best result, and count res.nfev
    return np.zeros(p), np.zeros(p), 0.0, 0

for p in (1, 2, 3):
    g, b, value, evals = optimise(p)
    print(f"p={p}: <C> = {value:.4f}, ratio = {value / MAX_CUT:.4f}, evaluations = {evals}")
    if p == 1:
        print(f"      p=1 angles: gamma = {g[0]:.4f}, beta = {b[0]:.4f}")
print(f"random guessing: ratio = {len(EDGES) / 2 / MAX_CUT:.4f}")
`,
        solution: `# Step 3: the hybrid loop, at three depths
from scipy.optimize import minimize
${STEP3_HEADER}

MAX_CUT = 4

${STEP3_SOLUTION_FUNCS}

for p in (1, 2, 3):
    g, b, value, evals = optimise(p)
    print(f"p={p}: <C> = {value:.4f}, ratio = {value / MAX_CUT:.4f}, evaluations = {evals}")
    if p == 1:
        print(f"      p=1 angles: gamma = {g[0]:.4f}, beta = {b[0]:.4f}")
print(f"random guessing: ratio = {len(EDGES) / 2 / MAX_CUT:.4f}")
`,
        validate: ({ code: source, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          const code = live(source)
          if (!/minimize\s*\(/.test(code)) return { pass: false, message: 'Use scipy.optimize.minimize inside optimise.' }
          const ratio = (p) => num(stdout, new RegExp(`p=${p}: <C> = [\\d.]+, ratio = ([\\d.]+)`))
          const r1 = ratio(1); const r2 = ratio(2); const r3 = ratio(3)
          if (r1 === null || r1 < 0.935) return { pass: false, message: `The p = 1 ratio is ${r1}. The exact optimum is 0.9375; use several starts.` }
          if (r1 > 0.93751) return { pass: false, message: `A p = 1 ratio of ${r1} is above the proven maximum 0.9375. Check the simulator.` }
          if (r2 === null || r2 < 0.99) return { pass: false, message: `The p = 2 ratio is ${r2}. On the 5-ring p = 2 can reach 1.0; try more starts or iterations.` }
          if (r3 === null || r3 < r2 - 0.01) return { pass: false, message: 'p = 3 did worse than p = 2. More layers can always copy fewer, so the optimiser got stuck: add starts.' }
          const e = [...stdout.matchAll(/evaluations = (\d+)/g)].map((m) => Number(m[1]))
          if (e.length < 3 || e.some((v) => v <= 0)) return { pass: false, message: 'Report the total evaluations (sum of res.nfev) for each depth.' }
          return { pass: true, message: `p = 1 reaches ${r1}, p = 2 reaches ${r2}. The optimiser needed ${e.join(', ')} evaluations: going past p = 1 costs roughly ten times more. Now sample the answer.` }
        },
      },
      {
        title: 'Sample the answer, with an error bar',
        goal: 'Run the p = 1 optimum with shots, then write a summary that counts shots per cut value and returns the mean cut with its standard error. Compare the chance of an optimal cut with random guessing, and chart the shots per cut value.',
        hint: 'Qiskit bitstrings are written with qubit 0 on the right, so reverse the string before reading node k. The standard error is the standard deviation of the cut values divided by the square root of the shots.',
        code: `# Step 4: from amplitudes to answers
${STEP4_HEADER}

def summarise(counts):
    """Return (shots per cut value, mean cut, standard error of the mean)."""
    # TODO: fill an array indexed by cut value (0 to len(EDGES)), then compute
    #       the mean and sqrt(variance / shots)
    return np.zeros(len(EDGES) + 1, dtype=int), 0.0, 0.0

${STEP4_PRINTS}

# TODO: bar-chart shots per cut value
# plt.bar(range(len(per_cut)), per_cut)
# plt.xlabel("edges cut"); plt.ylabel("shots"); plt.title("QAOA p = 1 on the 5-ring")
`,
        solution: `# Step 4: from amplitudes to answers
${STEP4_HEADER}

${STEP4_SOLUTION_FUNCS}

${STEP4_PRINTS}

plt.bar(range(len(per_cut)), per_cut)
plt.xlabel("edges cut"); plt.ylabel("shots"); plt.title("QAOA p = 1 on the 5-ring")
`,
        validate: ({ code: source, stdout, stderr, imageCount }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          const code = live(source)
          const m = stdout.match(/sampled <C> = ([\d.]+) \+\/- ([\d.]+)/)
          if (!m) return { pass: false, message: 'Print the sampled mean and its standard error.' }
          const mean = parseFloat(m[1]); const se = parseFloat(m[2])
          if (se <= 0 || se > 0.05) return { pass: false, message: `A standard error of ${se} is off. With 2,000 shots it should be about 0.015: the standard deviation divided by the square root of the shots.` }
          if (Math.abs(mean - 3.75) > 5 * se) return { pass: false, message: `The sampled mean ${mean} is far from 3.75. Check that you reverse the bitstring before reading node k.` }
          const po = num(stdout, /P\(optimal\) sampled = ([\d.]+)/)
          if (po === null || Math.abs(po - 0.879) > 0.04) return { pass: false, message: `P(optimal) sampled is ${po}; it should be near 0.879.` }
          if (!/plt\.bar\s*\(/.test(code) || !imageCount) return { pass: false, message: 'Chart the shots per cut value with plt.bar.' }
          return { pass: true, message: `Sampled ${mean} +/- ${se}, and an optimal cut ${(po * 100).toFixed(0)}% of the time against 31% for guessing. Last step: hardware.` }
        },
      },
      {
        title: 'Price the circuit on noisy hardware',
        goal: 'Transpile p = 1 and p = 2 onto a line of 5 qubits, count the CNOTs, run each with a noise model, and compare the noisy result with the prediction |E|/2 + F(1 - 2r)^2(<C> - |E|/2). Chart ideal, noisy and predicted values.',
        hint: 'transpile(qc, basis_gates=["rz", "sx", "x", "cx"], coupling_map=CouplingMap.from_line(N), optimization_level=1, seed_transpiler=7). F = (1 - EPS2) ** cx. The noise model needs depolarizing_error(EPS2, 2) on "cx" and a ReadoutError.',
        code: `# Step 5: what the circuit costs on a device, and what noise does to it
${STEP5_HEADER}

# TODO: build the noise model
# noise = NoiseModel()
# noise.add_all_qubit_quantum_error(depolarizing_error(EPS2, 2), ["cx"])
# noise.add_all_qubit_readout_error(ReadoutError([[1 - READOUT, READOUT], [READOUT, 1 - READOUT]]))
noise = NoiseModel()

line = CouplingMap.from_line(N)
ideal_sim, noisy_sim = AerSimulator(), AerSimulator(noise_model=noise)
rows = []
for p, (g, b) in ANGLES.items():
    # TODO: transpile onto the line, count the CNOTs, run both simulators with
    #       4000 shots, and compute the model prediction
    cx, ideal, noisy, model = 0, 0.0, 0.0, 0.0
    rows.append((p, cx, ideal, noisy, model))
    print(f"p={p}: cx={cx}, ideal={ideal:.3f}, noisy={noisy:.3f}, model={model:.3f}")

# TODO: grouped bar chart of ideal, noisy and model for each p
`,
        solution: `# Step 5: what the circuit costs on a device, and what noise does to it
${STEP5_HEADER}

noise = NoiseModel()
noise.add_all_qubit_quantum_error(depolarizing_error(EPS2, 2), ["cx"])
noise.add_all_qubit_readout_error(ReadoutError([[1 - READOUT, READOUT], [READOUT, 1 - READOUT]]))

line = CouplingMap.from_line(N)
ideal_sim, noisy_sim = AerSimulator(), AerSimulator(noise_model=noise)
rows = []
for p, (g, b) in ANGLES.items():
    t = transpile(qaoa_circuit(g, b), basis_gates=["rz", "sx", "x", "cx"],
                  coupling_map=line, optimization_level=1, seed_transpiler=7)
    cx = t.count_ops().get("cx", 0)
    ideal = mean_cut(ideal_sim.run(t, shots=4000, seed_simulator=1).result().get_counts())
    noisy = mean_cut(noisy_sim.run(t, shots=4000, seed_simulator=1).result().get_counts())
    F = (1 - EPS2) ** cx
    model = len(EDGES) / 2 + F * (1 - 2 * READOUT) ** 2 * (ideal - len(EDGES) / 2)
    rows.append((p, cx, ideal, noisy, model))
    print(f"p={p}: cx={cx}, ideal={ideal:.3f}, noisy={noisy:.3f}, model={model:.3f}")

x = np.arange(len(rows))
for k, (label, col) in enumerate([("ideal", 2), ("noisy", 3), ("model", 4)]):
    plt.bar(x + (k - 1) * 0.27, [r[col] for r in rows], 0.27, label=label)
plt.axhline(len(EDGES) / 2, ls="--", color="gray", label="random guessing")
plt.xticks(x, [f"p={r[0]} ({r[1]} CX)" for r in rows]); plt.ylabel("<C>"); plt.legend()
plt.title("QAOA on a noisy line of qubits")
`,
        validate: ({ code: source, stdout, stderr, imageCount }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          const code = live(source)
          if (!/transpile\s*\(/.test(code)) return { pass: false, message: 'Transpile each circuit onto the line before counting CNOTs.' }
          const rows = [...stdout.matchAll(/p=(\d): cx=(\d+), ideal=([\d.]+), noisy=([\d.]+), model=([\d.]+)/g)]
            .map((m) => ({ p: +m[1], cx: +m[2], ideal: +m[3], noisy: +m[4], model: +m[5] }))
          if (rows.length < 2) return { pass: false, message: 'Print one line per depth: cx, ideal, noisy and model.' }
          const [a, b] = rows
          if (a.cx < 10) return { pass: false, message: `p = 1 needs at least 10 CNOTs (two per edge), and more on a line; found ${a.cx}.` }
          if (b.cx <= a.cx) return { pass: false, message: 'p = 2 should need more CNOTs than p = 1.' }
          if (a.ideal < 3.6) return { pass: false, message: `The ideal p = 1 value is ${a.ideal}; it should be near 3.75. Check the reversed bitstrings in the cut.` }
          if (!(a.noisy < a.ideal - 0.05 && b.noisy < b.ideal - 0.05)) return { pass: false, message: 'The noisy runs should score below the ideal ones. Check that the noise model is attached to the noisy simulator.' }
          if (!(a.model > 2.5 && a.model < a.ideal)) return { pass: false, message: 'The model should land between random guessing (2.5) and the ideal value.' }
          if (!imageCount) return { pass: false, message: 'Chart ideal, noisy and model values for each depth.' }
          return { pass: true, message: `Project done. p = 1 needs ${a.cx} CNOTs on a line and scores ${a.noisy} with noise; p = 2 needs ${b.cx} and scores ${b.noisy}. The model predicts ${a.model} and ${b.model}: pessimistic, because a local error does not scramble every qubit.` }
        },
      },
    ],
    challenges: [
      'Run step 3 on a 10-node ring. The best p = 1 ratio should be 0.75 and p = 2 about 0.833, following (2p + 1)/(2p + 2). Why is the 5-ring better at p = 1? (Hint: an odd ring cannot be cut completely, so its Max-Cut is smaller.)',
      'Use the general p = 1 formula on the Bowtie graph (two triangles sharing node 2) and check it against your simulator at five random angle pairs.',
      'Replace random starts at p = 2 with the interpolated p = 1 angles, (\\gamma_1, \\gamma_1) and (\\beta_1, \\beta_1), and compare the number of evaluations.',
      'In step 5, raise the CNOT error to 3%. Which depth wins now? Then set the coupling map to a ring and see how many CNOTs routing saves.',
      'Measure how many shots it takes for the sampled mean to separate from random guessing by five standard errors at a CNOT error of 5%.',
    ],
    expectedOutput:
      'Step 1 prints Max-Cut 4 reached by 10 of 32 assignments, the triangle with Max-Cut 2 reached by 6 of 8, and a random-guessing baseline of 2.5 and 0.3125. Step 2 prints 2.566349 three times (Qiskit, your simulator and the formula) and two equal values at p = 2. Step 3 prints ratios 0.9375, 1.0000 and 1.0000 for p = 1, 2, 3, with about 140 evaluations at p = 1 and over 1,000 at p = 2 and 3, against 0.625 for random guessing. Step 4 prints a sampled mean near 3.75 with a standard error near 0.015, and an optimal cut about 88% of the time, then charts it. Step 5 prints 19 CNOTs for p = 1 and about 42 for p = 2 on a line, noisy values near 3.53 and 3.60 below the ideal 3.76 and 4.00, and model values near 3.46 and 3.41, then charts all three.',
    paper: {
      cite: 'A Quantum Approximate Optimization Algorithm by Farhi, Goldstone and Gutmann (2014)',
      arxiv: '1411.4028',
    },
}

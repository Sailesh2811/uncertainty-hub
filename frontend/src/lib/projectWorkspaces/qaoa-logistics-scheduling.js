// Brief, guided code track and lab wiring for one project workspace.
// One module per project so /projects/:slug downloads only its own brief;
// see ../projectWorkspaces.js for the loader that maps slugs to these files.
//
// Convention shared with the Lab (components/projects/QAOALogisticsLab.jsx) and
// lib/quantum/scheduling.js: bit 2j is "job j runs on machine A", bit 2j + 1
// "on machine B" (Qiskit's little-endian order); the cost layer is
// exp(-iγf), which is rz(2γh_v) and rzz(2γJ_uv) for f = offset + Σh Z + ΣJ ZZ;
// the X mixer is rx(2β) on every qubit; the XY mixer is XXPlusYYGate(2β) on
// each job's two qubits, from (|01> + |10>)/√2 per job.
//
// The previous version used λ = 6 with the sum-of-squares objective, where
// the cheapest state is an illegal schedule (λ must exceed 28); its RZ/RZZ
// cost layer left out the single-Z fields that quadratic terms create; its
// step 3 solution failed its own check; and its step 4 "top schedule" put
// every job on both machines.

// The starter code carries each missing line as a comment, so the checks read
// only the lines that will run.
const live = (code) => code.split('\n').filter((line) => !line.trim().startsWith('#')).join('\n')
const num = (stdout, re) => { const m = stdout.match(re); return m ? parseFloat(m[1]) : null }
const fail = (message) => ({ pass: false, message })
const stderrFail = (stderr) => (stderr && stderr.trim() ? fail('Fix the error above first.') : null)

const HEADER = `import numpy as np

JOBS = [3, 2, 4]              # processing time of each job, in hours
J, N = len(JOBS), 2 * len(JOBS)
DIM = 2 ** N                  # bit 2j: job j on machine A, bit 2j + 1: job j on B`

const STEP1_FUNCS = `def analyse(x):
    """(load on A, load on B, penalty) of basis state x."""
    load_a = load_b = penalty = 0
    for j, p in enumerate(JOBS):
        on_a, on_b = (x >> (2 * j)) & 1, (x >> (2 * j + 1)) & 1
        load_a += p * on_a
        load_b += p * on_b
        penalty += (on_a + on_b - 1) ** 2      # 0 exactly when job j is on one machine
    return load_a, load_b, penalty

def objective(load_a, load_b, kind):
    """'imbalance' is (L_A - L_B)^2, 'squares' is L_A^2 + L_B^2."""
    return (load_a - load_b) ** 2 if kind == "imbalance" else load_a ** 2 + load_b ** 2

def critical_lambda(kind):
    """Smallest lambda above which every illegal state costs more than the best legal one."""
    states = [analyse(x) for x in range(DIM)]
    best = min(objective(a, b, kind) for a, b, pen in states if pen == 0)
    return max([(best - objective(a, b, kind)) / pen for a, b, pen in states if pen > 0] + [0.0])`

const STEP1_PRINTS = `states = [analyse(x) for x in range(DIM)]
legal = [x for x in range(DIM) if states[x][2] == 0]
makespans = [max(states[x][:2]) for x in legal]
best = min(makespans)
print(f"legal schedules: {len(legal)} of {DIM}")
print(f"best makespan: {best} h, reached by {makespans.count(best)} schedules")
print(f"lambda* imbalance = {critical_lambda('imbalance'):.4f}")
print(f"lambda* squares = {critical_lambda('squares'):.4f}")
print(f"random bits: P(legal) = {len(legal) / DIM:.4f}, P(optimal) = {makespans.count(best) / DIM:.4f}")
print(f"random legal schedule: P(optimal) = {makespans.count(best) / len(legal):.4f}")`

// Cost of every basis state, the legal and the optimal ones, as arrays.
const TABLES = `PARTS = np.array([analyse(x) for x in range(DIM)])     # (L_A, L_B, penalty) per state
LEGAL = PARTS[:, 2] == 0
MAKESPAN = PARTS[:, :2].max(axis=1)
OPTIMAL = LEGAL & (MAKESPAN == MAKESPAN[LEGAL].min())

def cost_vector(lam, kind):
    a, b, pen = PARTS.T
    obj = (a - b) ** 2 if kind == "imbalance" else a ** 2 + b ** 2
    return (obj + lam * pen).astype(float)`

const STEP2_SOLUTION_FUNCS = `def build_qubo(lam, kind):
    """f = const + sum_v a[v] x_v + sum_{u<v} b[(u, v)] x_u x_v."""
    const, a, b = 0.0, np.zeros(N), {}
    def add_square(c):                       # (sum_v c_v x_v)^2, using x^2 = x
        for u in range(N):
            a[u] += c[u] ** 2
            for v in range(u + 1, N):
                if c[u] * c[v]:
                    b[(u, v)] = b.get((u, v), 0.0) + 2 * c[u] * c[v]
    if kind == "imbalance":
        add_square([JOBS[v // 2] * (1 if v % 2 == 0 else -1) for v in range(N)])
    else:
        for m in (0, 1):
            add_square([JOBS[v // 2] if v % 2 == m else 0 for v in range(N)])
    for j in range(J):                       # lam (x_A + x_B - 1)^2 = lam (1 - x_A - x_B + 2 x_A x_B)
        const += lam
        a[2 * j] -= lam
        a[2 * j + 1] -= lam
        b[(2 * j, 2 * j + 1)] = b.get((2 * j, 2 * j + 1), 0.0) + 2 * lam
    return const, a, b

def qubo_to_ising(const, a, b):
    """x = (1 - Z)/2. Return (offset, h, Jzz) with f = offset + sum h_v Z_v + sum Jzz_uv Z_u Z_v."""
    offset = const + a.sum() / 2 + sum(b.values()) / 4
    h = -a / 2
    for (u, v), w in b.items():
        h[u] -= w / 4                        # the quadratic terms feed the fields too
        h[v] -= w / 4
    return offset, h, {k: w / 4 for k, w in b.items() if w}

def qaoa_circuit(lam, kind, gammas, betas):
    """|+>^N, then per layer: rz(2g h_v), rzz(2g J_uv), rx(2b) on every qubit."""
    _, h, Jzz = qubo_to_ising(*build_qubo(lam, kind))
    qc = QuantumCircuit(N)
    qc.h(range(N))
    for g, b in zip(gammas, betas):
        for v in range(N):
            if h[v]:
                qc.rz(2 * g * h[v], v)
        for (u, v), w in Jzz.items():
            qc.rzz(2 * g * w, u, v)
        for q in range(N):
            qc.rx(2 * b, q)
    return qc

def apply_rx(state, q, beta):
    """rx(2 beta) = cos(beta) I - i sin(beta) X on qubit q."""
    s = state.reshape(-1, 2, 2 ** q)         # the middle axis is bit q
    a0, a1 = s[:, 0, :], s[:, 1, :]
    c, si = np.cos(beta), np.sin(beta)
    return np.stack([c * a0 - 1j * si * a1, c * a1 - 1j * si * a0], axis=1).reshape(-1)

def simulate(cost, gammas, betas):
    """Probabilities after p layers of exp(-i g f) and rx(2b), from |+>^N."""
    state = np.full(DIM, DIM ** -0.5, dtype=complex)
    for g, b in zip(gammas, betas):
        state = state * np.exp(-1j * g * cost)
        for q in range(N):
            state = apply_rx(state, q, b)
    return np.abs(state) ** 2`

const STEP2_PRINTS = `Z = 1 - 2 * ((np.arange(DIM)[:, None] >> np.arange(N)) & 1)     # Z[x, v] is +1 or -1
for kind in ("imbalance", "squares"):
    off, h, Jzz = qubo_to_ising(*build_qubo(30, kind))
    ising = off + Z @ h + sum(w * Z[:, u] * Z[:, v] for (u, v), w in Jzz.items())
    err = np.abs(ising - cost_vector(30, kind)).max()
    print(f"{kind}: max |Ising - f| = {err:.1e}, {len(Jzz)} ZZ terms, largest |h| = {np.abs(h).max():.2f}, offset = {off:.2f}")
for kind, g, b in (("imbalance", 0.04, 1.1), ("squares", 0.02, 2.7)):
    f = cost_vector(30, kind)
    q = Statevector(qaoa_circuit(30, kind, [g], [b])).probabilities() @ f
    y = simulate(f, [g], [b]) @ f
    print(f"{kind} lambda=30: Qiskit <f> = {q:.6f}, yours <f> = {y:.6f}")`

const SIM_HEADER = `${HEADER}

${STEP1_FUNCS}

${TABLES}

def apply_rx(state, q, beta):
    s = state.reshape(-1, 2, 2 ** q)
    a0, a1 = s[:, 0, :], s[:, 1, :]
    c, si = np.cos(beta), np.sin(beta)
    return np.stack([c * a0 - 1j * si * a1, c * a1 - 1j * si * a0], axis=1).reshape(-1)

def simulate(cost, gammas, betas):
    state = np.full(DIM, DIM ** -0.5, dtype=complex)
    for g, b in zip(gammas, betas):
        state = state * np.exp(-1j * g * cost)
        for q in range(N):
            state = apply_rx(state, q, b)
    return np.abs(state) ** 2`

const STEP3_SOLUTION_FUNCS = `def tune_p1(cost, cols=48, rows=32):
    """Minimise <f> at p = 1: a grid over gamma in [0, 4/sigma) and beta in [0, pi),
    then Nelder-Mead from the best cell. sigma is the spread of f over all bitstrings."""
    window = 4 / cost.std()
    cells = [((c + 0.5) / cols * window, (r + 0.5) / rows * np.pi) for c in range(cols) for r in range(rows)]
    start = min(cells, key=lambda gb: simulate(cost, [gb[0]], [gb[1]]) @ cost)
    res = minimize(lambda x: simulate(cost, [x[0]], [x[1]]) @ cost, start, method="Nelder-Mead",
                   options={"xatol": 1e-6, "fatol": 1e-9})
    return res.x`

const STEP3_LOOP = `LAMBDAS = [0, 1, 4, 8, 16, 30, 60, 120]
rows = []
for lam in LAMBDAS:
    cost = cost_vector(lam, "imbalance")
    g, b = tune_p1(cost)
    P = simulate(cost, [g], [b])
    rows.append((lam, P[LEGAL].sum(), P[OPTIMAL].sum()))
    print(f"lambda = {lam:3d}: P(legal) = {P[LEGAL].sum():.3f}, P(optimal) = {P[OPTIMAL].sum():.3f}")`

const STEP4_PAIRS = `# For each job j: every index with job j on A only (bit 2j set, bit 2j + 1 clear),
# and the same index with job j moved to B. The XY mixer mixes exactly these pairs.
PAIRS = []
for j in range(J):
    a, b = 1 << (2 * j), 1 << (2 * j + 1)
    on_a = np.array([x for x in range(DIM) if x & a and not x & b])
    PAIRS.append((on_a, on_a ^ a ^ b))`

const STEP4_SOLUTION_FUNCS = `def apply_xy(state, beta):
    """exp(-i beta (XX + YY)/2) on each job's two qubits: |10> and |01> mix, |00> and |11> stay."""
    s = state.copy()
    c, si = np.cos(beta), np.sin(beta)
    for x, y in PAIRS:
        s[x], s[y] = c * s[x] - 1j * si * s[y], c * s[y] - 1j * si * s[x]
    return s

def simulate_xy(cost, gammas, betas):
    """From the equal superposition of legal schedules: exp(-i g f), then the XY mixer."""
    state = np.where(LEGAL, 2 ** (-J / 2), 0).astype(complex)
    for g, b in zip(gammas, betas):
        state = apply_xy(state * np.exp(-1j * g * cost), b)
    return np.abs(state) ** 2

def tune_xy(cost, p_max=3, seed=1):
    """p = 1 from a grid over one period, gamma in [0, pi/4) and beta in [0, pi).
    Each deeper circuit starts from the previous angles with a zero layer appended
    (so it can never do worse) and from four random points."""
    rng = np.random.default_rng(seed)
    period = np.pi / 4
    f = lambda x, p: simulate_xy(cost, x[:p], x[p:]) @ cost
    cells = [((c + 0.5) / 32 * period, (r + 0.5) / 32 * np.pi) for c in range(32) for r in range(32)]
    x = np.array(min(cells, key=lambda gb: f(gb, 1)))
    out = []
    for p in range(1, p_max + 1):
        starts = [x] if p == 1 else [np.concatenate([x[:p - 1], [0.0], x[p - 1:], [0.0]])] + [
            np.concatenate([rng.uniform(0, period, p), rng.uniform(0, np.pi, p)]) for _ in range(4)]
        runs = [minimize(f, s, args=(p,), method="Nelder-Mead", options={"maxiter": 1500 * p, "xatol": 1e-7, "fatol": 1e-10})
                for s in starts]
        x = min(runs, key=lambda r: r.fun).x
        out.append((p, x[:p], x[p:]))
    return out

def one_qubit_per_job(gammas, betas):
    """X-mixer QAOA on J qubits, qubit j = 1 meaning job j on B, cost (L_A - L_B)^2."""
    y = np.arange(2 ** J)
    sign = 1 - 2 * ((y[:, None] >> np.arange(J)) & 1)
    cost = (sign @ np.array(JOBS)) ** 2.0
    state = np.full(2 ** J, 2 ** (-J / 2), dtype=complex)
    for g, b in zip(gammas, betas):
        state = state * np.exp(-1j * g * cost)
        for q in range(J):
            s = state.reshape(-1, 2, 2 ** q)
            a0, a1 = s[:, 0, :], s[:, 1, :]
            state = np.stack([np.cos(b) * a0 - 1j * np.sin(b) * a1, np.cos(b) * a1 - 1j * np.sin(b) * a0], axis=1).reshape(-1)
    probs = np.abs(state) ** 2
    return probs[cost == cost.min()].sum()`

const STEP4_PRINTS = `cost = cost_vector(0, "imbalance")
results = tune_xy(cost)
for p, g, b in results:
    P = simulate_xy(cost, g, b)
    print(f"XY p={p}: <f> = {P @ cost:.4f}, P(legal) = {P[LEGAL].sum():.4f}, P(optimal) = {P[OPTIMAL].sum():.4f}")
_, g1, b1 = results[0]
print(f"p=1 angles: gamma = {g1[0]:.4f}, beta = {b1[0]:.4f}")
print(f"one qubit per job, same angles: P(optimal) = {one_qubit_per_job(g1, b1):.4f}")`

const STEP5_HEADER = `import numpy as np
import matplotlib.pyplot as plt
from qiskit import QuantumCircuit, transpile
from qiskit.circuit.library import XXPlusYYGate
from qiskit.quantum_info import Statevector
from qiskit.transpiler import CouplingMap
from qiskit_aer import AerSimulator
from qiskit_aer.noise import NoiseModel, depolarizing_error, ReadoutError

JOBS = [3, 2, 4]
J, N = len(JOBS), 2 * len(JOBS)
DIM = 2 ** N
EPS2, READOUT = 0.01, 0.02                        # 1% per CNOT, 2% per readout
ANGLES = {"X": (0.0451, 1.0889), "XY": (0.4418, 0.6382)}   # tuned p = 1 angles, steps 3 and 4

def loads(x):
    return (sum(p for j, p in enumerate(JOBS) if (x >> (2 * j)) & 1),
            sum(p for j, p in enumerate(JOBS) if (x >> (2 * j + 1)) & 1))
LEGAL = np.array([all(((x >> (2 * j)) & 1) + ((x >> (2 * j + 1)) & 1) == 1 for j in range(J)) for x in range(DIM)])
OPTIMAL = LEGAL & (np.array([max(loads(x)) for x in range(DIM)]) == 5)

def couplings(lam):
    """Ising ZZ couplings of the imbalance + lam * penalty (every field h is zero)."""
    c = [JOBS[v // 2] * (1 if v % 2 == 0 else -1) for v in range(N)]
    Jzz = {(u, v): c[u] * c[v] / 2 for u in range(N) for v in range(u + 1, N)}
    for j in range(J):
        Jzz[(2 * j, 2 * j + 1)] += lam / 2
    return Jzz

def circuit(mixer, gamma, beta):
    qc = QuantumCircuit(N)
    if mixer == "XY":
        for j in range(J):                       # (|01> + |10>)/sqrt2 per job
            qc.h(2 * j); qc.cx(2 * j, 2 * j + 1); qc.x(2 * j + 1)
    else:
        qc.h(range(N))
    for (u, v), w in couplings(30 if mixer == "X" else 0).items():
        qc.rzz(2 * gamma * w, u, v)
    for j in range(J):
        if mixer == "XY":
            qc.append(XXPlusYYGate(2 * beta), [2 * j, 2 * j + 1])
        else:
            qc.rx(2 * beta, 2 * j); qc.rx(2 * beta, 2 * j + 1)
    return qc

def shares(counts):
    """(P(legal), P(optimal)) from Qiskit counts; strings are written qubit 0 last."""
    shots = sum(counts.values())
    legal = sum(n for s, n in counts.items() if LEGAL[int(s, 2)]) / shots
    optimal = sum(n for s, n in counts.items() if OPTIMAL[int(s, 2)]) / shots
    return legal, optimal`

const STEP5_SOLUTION_FUNCS = `def model_probs(ideal, F, r):
    """With probability F the run is clean, else the register is uniformly random;
    then every bit is misread with probability r."""
    probs = F * ideal + (1 - F) / DIM
    for q in range(N):
        s = probs.reshape(-1, 2, 2 ** q)
        probs = np.stack([(1 - r) * s[:, 0, :] + r * s[:, 1, :], (1 - r) * s[:, 1, :] + r * s[:, 0, :]], axis=1).reshape(-1)
    return probs`

const STEP5_LOOP = `noise = NoiseModel()
noise.add_all_qubit_quantum_error(depolarizing_error(EPS2, 2), ["cx"])
noise.add_all_qubit_readout_error(ReadoutError([[1 - READOUT, READOUT], [READOUT, 1 - READOUT]]))
sim = AerSimulator(noise_model=noise)
line = CouplingMap.from_line(N)
rows = []
for mixer, (g, b) in ANGLES.items():
    qc = circuit(mixer, g, b)
    ideal = Statevector(qc).probabilities()
    full = transpile(qc, basis_gates=["rz", "sx", "x", "cx"], optimization_level=1).count_ops().get("cx", 0)
    qc.measure_all()                             # before routing, so each bit follows its qubit
    t = transpile(qc, basis_gates=["rz", "sx", "x", "cx"], coupling_map=line, optimization_level=3, seed_transpiler=7)
    cx = t.count_ops().get("cx", 0)
    legal, optimal = shares(sim.run(t, shots=4000, seed_simulator=3).result().get_counts())
    model = model_probs(ideal, (1 - EPS2) ** cx, READOUT)
    rows.append((mixer, ideal[OPTIMAL].sum(), optimal, model[OPTIMAL].sum()))
    print(f"{mixer}: cx all-to-all = {full}, cx line = {cx}, ideal P(optimal) = {ideal[OPTIMAL].sum():.3f}, "
          f"noisy P(legal) = {legal:.3f}, noisy P(optimal) = {optimal:.3f}, of legal = {optimal / legal:.3f}, "
          f"model P(optimal) = {model[OPTIMAL].sum():.3f}")`

const STEP5_PLOT = `x = np.arange(len(rows))
for k, (label, col) in enumerate([("ideal", 1), ("noisy (Aer)", 2), ("model", 3)]):
    plt.bar(x + (k - 1) * 0.27, [r[col] for r in rows], 0.27, label=label)
plt.axhline(0.25, ls="--", color="gray", label="random legal guess")
plt.xticks(x, [r[0] + " mixer" for r in rows]); plt.ylabel("P(optimal schedule) per shot"); plt.legend()
plt.title("Scheduling QAOA, p = 1, on a noisy line of 6 qubits")`

export default {
    slug: 'qaoa-logistics-scheduling',
    level: 'advanced',
    levelLabel: 'Advanced',
    tag: 'Optimization',
    title: 'QAOA for a Real Logistics Problem (Job-Shop Scheduling)',
    estimate: '70 to 90 min',
    summary:
      'In Max-Cut every bitstring is a valid answer. In scheduling most are not: a job left unassigned, or run on two machines at once, is illegal. You will assign jobs with processing times to two machines so the last machine finishes as early as possible, encode the rule "each job on exactly one machine" as a penalty, and find out what that penalty really does. You will compute the smallest penalty weight that makes the cheapest state legal, convert the cost to a circuit and check every term, sweep the penalty and watch success rise and then fall, replace the penalty with a mixer that cannot break the rule, and price both versions on noisy hardware. Every number is compared with random guessing and with a one-line greedy rule, because a scheduling demo that skips the baselines proves nothing.',
    concepts: ['One-hot encoding', 'Penalty weight and its critical value', 'QUBO to Ising', 'Constraint-preserving XY mixer', 'Swap networks and noise', 'Honest baselines'],
    objectives: [
      'Encode two-machine scheduling with one qubit per job and machine, and write the cost f = \\text{objective} + \\lambda P with a one-hot penalty P.',
      'Compute the critical penalty \\lambda^*, and explain why the sum of squares needs \\lambda > 28 while the imbalance needs only \\lambda > 1/3.',
      'Convert the QUBO to an Ising Hamiltonian, including the single-Z fields that quadratic terms create, and check it against f on all 64 bitstrings.',
      'Show with a sweep that a penalty buys legality but not optimality: success peaks near \\lambda = 30 and falls back toward a random legal guess.',
      'Build the XY mixer, show it never leaves the legal schedules, and explain why for two machines it is the same as one qubit per job.',
      'Count the CNOTs on a line of qubits, predict what noise does with a stated model, and compare it with an Aer noise simulation.',
      'Compare every result with random guessing and the longest-job-first rule, and say plainly that no quantum advantage is known.',
    ],
    // `workbench` names the panel where the step is done, and the Guide shows a
    // button that opens it. Omit it for a step that is reading only.
    steps: [
      {
        title: 'The problem, and what it is not',
        workbench: 'lab',
        body:
          'You have jobs with processing times p_j and two identical machines, A and B. Each job runs on one machine, and a machine runs its jobs one after another, so machine m finishes after its load L_m = \\sum_{j \\text{ on } m} p_j hours. The makespan is the time the last machine finishes, \\max(L_A, L_B), and you want it as small as possible. Worked example: jobs of 3, 2 and 4 hours, total work W = 9. The split \\{3, 2\\} and \\{4\\} gives loads 5 and 4, so the makespan is 5, and nothing does better because 9 hours cannot split into two halves of 4.5. Two schedules reach 5: that one and its mirror with A and B swapped. Since L_A + L_B = W, the makespan is (W + |L_A - L_B|)/2, so minimising it means balancing the two loads. Be clear about the name. Operations research calls this two-machine load balancing. A true job shop also fixes the order of operations inside each job, which needs a variable for every operation at every time slot and many more qubits. The encoding craft you learn here (penalties, mixers, gate counts) is the same.',
      },
      {
        title: 'One-hot encoding and the penalty',
        workbench: 'code',
        body:
          'Give each pair (job j, machine m) a bit x_{j,m}, 1 when job j runs on m. With three jobs that is six qubits and 2^6 = 64 bitstrings. A bitstring is a legal schedule when each job has exactly one of its two bits set, a pattern called one-hot. Only 2^3 = 8 of the 64 are legal, so random bits give a legal schedule 1/8 of the time and an optimal one 2/64 \\approx 3\\% of the time. QAOA works on any bitstring, so the rule goes into the cost as a penalty, P(x) = \\sum_j (x_{j,A} + x_{j,B} - 1)^2. It is 0 for a legal schedule, and each job that is missing or doubled adds 1. Two objectives balance the loads: the imbalance (L_A - L_B)^2, and the sum of squares L_A^2 + L_B^2. On a legal schedule L_A^2 + L_B^2 = (W^2 + (L_A - L_B)^2)/2, so both rank legal schedules the same way. The cost is f(x) = \\text{objective}(x) + \\lambda P(x), where \\lambda is the penalty weight. Code step 1 counts the legal and optimal schedules and the guessing baselines.',
      },
      {
        title: 'How big must the penalty be?',
        workbench: 'lab',
        body:
          'The cheapest state must be legal, or even a perfect optimiser returns an illegal schedule. Let OPT be the best objective over legal schedules. An illegal x is cheaper than the best legal schedule when \\text{obj}(x) + \\lambda P(x) \\le OPT, that is when \\lambda \\le (OPT - \\text{obj}(x))/P(x). So the cheapest state is legal exactly when \\lambda > \\lambda^* = \\max_{x \\text{ illegal}} (OPT - \\text{obj}(x))/P(x). For the imbalance, OPT = 1, and the worst illegal state is the empty schedule: objective 0, penalty 3, so \\lambda^* = 1/3. For the sum of squares, OPT = 5^2 + 4^2 = 41, and the worst illegal state drops the 4-hour job: loads 2 and 3, objective 13, penalty 1, so \\lambda^* = 41 - 13 = 28. The sum of squares rewards leaving work out, the imbalance does not, and that difference costs a factor of 84 in \\lambda. An earlier version of this project used \\lambda = 6 with the sum of squares: its cheapest state left two jobs unscheduled, at cost 16. In the Lab, start at \\lambda = 0 and read the cheapest state, then switch objectives.',
      },
      {
        title: 'From QUBO to an Ising circuit',
        workbench: 'code',
        body:
          'f is a QUBO: a constant plus terms a_v x_v and b_{uv} x_u x_v. Each objective is a square of a sum, and since x^2 = x, (\\sum_v c_v x_v)^2 = \\sum_v c_v^2 x_v + 2\\sum_{u<v} c_u c_v x_u x_v. The penalty for one job is \\lambda(1 - x_A - x_B + 2x_A x_B). A circuit needs Pauli Z operators, so substitute x_v = (1 - Z_v)/2. Then a\\,x_v = a/2 - (a/2)Z_v and b\\,x_u x_v = (b/4)(1 - Z_u - Z_v + Z_u Z_v). So the field on qubit v is h_v = -a_v/2 - \\sum_u b_{uv}/4 and the coupling is J_{uv} = b_{uv}/4. The quadratic terms feed the fields too. Leaving that out is the classic mistake, and an earlier version of this project made it. The cost layer e^{-i\\gamma f} is then rz(2\\gamma h_v) on each qubit and rzz(2\\gamma J_{uv}) on each pair, up to a global phase. Worked example, imbalance at \\lambda = 30: a job with itself gets J = (\\lambda - p_j^2)/2, which is 10.5 for the 3-hour job; two jobs on the same machine get +p_j p_k/2 and on different machines -p_j p_k/2. Every h_v is 0, because swapping A and B everywhere leaves f unchanged. So all 15 pairs of qubits interact, and the offset is the average of f over all bitstrings, 29/2 + 3 \\times 30/2 = 59.5. Code step 2 checks the Ising form on all 64 bitstrings and the circuit against your own simulator.',
      },
      {
        title: 'Sweep the penalty',
        workbench: 'lab',
        body:
          'Run QAOA at depth p = 1 with the X mixer, rx(2\\beta) on every qubit, and let an optimiser choose \\gamma and \\beta to minimise \\langle f\\rangle. At \\lambda = 1, just above \\lambda^*, the cheapest state is legal, yet the tuned circuit is legal only 9\\% of the time, less than random bits. A shallow circuit lowers the average cost; it does not reach the cheapest state. Raising \\lambda makes illegal states expensive, so they lose amplitude: at \\lambda = 30 the circuit is legal 73\\% of the time and optimal 33\\%. Then it turns. At \\lambda = 120 it is legal over 95\\% of the time but optimal less often than at 30, sliding toward 25\\%, which is what a random legal schedule gets. The reason is scale. The useful \\gamma is about one over the spread of f, and a large \\lambda makes that spread large, so the phase \\gamma times a difference in the objective becomes too small to tell legal schedules apart. A penalty buys legality, not optimality. In the Lab, open Penalty and run the sweep. Code step 3 reproduces it.',
      },
      {
        title: 'A mixer that keeps the rules',
        workbench: 'code',
        body:
          'Instead of punishing illegal states, never create them. Start each job in (|01\\rangle + |10\\rangle)/\\sqrt{2}, on A or B with equal amplitude, which takes H, a CNOT and an X. Replace the X mixer with the XY mixer e^{-i\\beta(XX + YY)/2} on each job\'s two qubits. On |01\\rangle and |10\\rangle it acts as \\cos\\beta\\,I - i\\sin\\beta times a swap, and it leaves |00\\rangle and |11\\rangle alone, so the number of 1s in each job\'s pair never changes. Every state the circuit visits is legal, and \\lambda no longer matters. The result: optimal 91\\% of the time at p = 1 and 100\\% at p = 3. The landscape is also tidy. On legal schedules L_A - L_B = \\pm 3 \\pm 2 \\pm 4 is odd, and every odd square is 1 more than a multiple of 8, so all legal costs differ by multiples of 8 and the picture repeats with period 2\\pi/8 = \\pi/4 in \\gamma. Be honest about what happened, though. For two machines a job\'s pair has two legal states, so it is one qubit in disguise, and this circuit is exactly QAOA on one qubit per job with no constraint at all. The one-hot encoding with an XY mixer earns its keep at three or more machines, where a binary code wastes states (Hadfield et al., 2019). Code step 4 builds the mixer and checks the equivalence.',
      },
      {
        title: 'Price it on hardware',
        workbench: 'lab',
        body:
          'Each ZZ term costs two CNOTs, and the imbalance couples all 15 pairs of the 6 qubits: 30 CNOTs per layer where every pair is wired. The XY mixer adds 2 per job per layer, and preparing the start state 1 per job, so 39 at p = 1. On a line of qubits a far pair must be brought together with SWAPs, 3 CNOTs each. When every pair interacts there is a known best pattern, the swap network: 15 neighbour blocks, each a ZZ then a SWAP that compile to 3 CNOTs together, which brings every pair together once. That is 45 CNOTs per layer, against 51 from Qiskit\'s router at its highest setting. Noise model: if each CNOT fails with probability \\varepsilon, the chance of no fault is F = (1 - \\varepsilon)^{N_{CX}}; assume a fault leaves the register uniformly random and each bit is then misread with probability r. Worked example for the XY circuit on a line: 54 CNOTs at \\varepsilon = 1\\% give F = 0.99^{54} = 0.581. A random register is legal only 1/8 of the time, and one misread bit breaks a legal schedule, so the XY guarantee does not survive: the model gives about 57\\% legal shots and 48\\% optimal ones, against 20\\% optimal for the penalty circuit. Deeper circuits lose here, because each layer adds 45 or more CNOTs. In the Lab, open Hardware, pick a line and compare both mixers.',
      },
      {
        title: 'Read the answer honestly',
        workbench: 'code',
        body:
          'Whether a schedule is legal takes a moment to check on an ordinary computer, so a sensible user throws illegal shots away and keeps the best legal one. In the Lab\'s model of the noisy line, the XY circuit is optimal in about 85\\% of its legal shots and the penalty circuit in about 43\\%. Code step 5, with Qiskit\'s routing (75 CNOTs for XY) and a full noise simulation, gives 76\\% and 42\\%. Now the baselines. Ten random legal schedules include an optimal one with probability 1 - 0.75^{10} \\approx 0.94. The longest-job-first rule (sort the jobs, longest first, and give each to the less loaded machine) finds the 5-hour schedule here at once and is never worse than 7/6 of the optimum on two machines (Graham, 1969). Two-machine load balancing is also solved exactly by dynamic programming in time proportional to the number of jobs times the total work. No quantum advantage is known for scheduling. What carries over to large problems is the craft: the critical penalty, the choice of objective, constraint-preserving mixers and an honest gate count. Code step 5 runs both circuits on a noisy simulator and compares them with the model.',
      },
    ],
    codeTrack: [
      {
        title: 'The encoding, the baselines and the critical penalty',
        goal: 'Write the decoder that reads loads and penalty off a bitstring, the two objectives, and the critical penalty \\lambda^*. Then count the legal and optimal schedules and the guessing baselines.',
        hint: 'Bit 2j is job j on A, bit 2j+1 is job j on B: read them with (x >> (2*j)) & 1. critical_lambda takes the best legal objective, then the largest (best - obj(x)) / penalty(x) over illegal x (keep 0.0 as a floor).',
        code: `# Step 1: the encoding, the baselines, and how big the penalty must be
${HEADER}

def analyse(x):
    """(load on A, load on B, penalty) of basis state x."""
    # TODO: for each job, read its two bits, add p to the loads it is on,
    #       and add (on_a + on_b - 1) ** 2 to the penalty
    return 0, 0, 0

def objective(load_a, load_b, kind):
    """'imbalance' is (L_A - L_B)^2, 'squares' is L_A^2 + L_B^2."""
    # TODO
    return 0

def critical_lambda(kind):
    """Smallest lambda above which every illegal state costs more than the best legal one."""
    # TODO: best legal objective, then max over illegal x of (best - obj(x)) / penalty(x)
    return 0.0

${STEP1_PRINTS}
`,
        solution: `# Step 1: the encoding, the baselines, and how big the penalty must be
${HEADER}

${STEP1_FUNCS}

${STEP1_PRINTS}
`,
        validate: ({ stdout, stderr }) => {
          const e = stderrFail(stderr); if (e) return e
          const legal = stdout.match(/legal schedules: (\d+) of (\d+)/)
          if (!legal || legal[1] !== '8') return fail(`Found ${legal ? legal[1] : 'no'} legal schedules; there are 8 of 64. Check that analyse adds (on_a + on_b - 1) ** 2 for every job.`)
          const best = stdout.match(/best makespan: (\d+) h, reached by (\d+)/)
          if (!best || best[1] !== '5' || best[2] !== '2') return fail('The best makespan is 5 h, reached by 2 schedules (one and its mirror). Check the loads in analyse.')
          const im = num(stdout, /lambda\* imbalance = ([\d.]+)/)
          if (im === null || Math.abs(im - 1 / 3) > 1e-3) return fail(`lambda* for the imbalance is ${im}; it should be 1/3, set by the empty schedule (objective 0, penalty 3).`)
          const sq = num(stdout, /lambda\* squares = ([\d.]+)/)
          if (sq === null || Math.abs(sq - 28) > 1e-3) return fail(`lambda* for the sum of squares is ${sq}; it should be 28. Check the 'squares' branch of objective.`)
          if (!/P\(legal\) = 0\.1250, P\(optimal\) = 0\.0312/.test(stdout) || !/random legal schedule: P\(optimal\) = 0\.2500/.test(stdout)) return fail('The baselines should be 0.1250 and 0.0312 for random bits and 0.2500 for a random legal schedule.')
          return { pass: true, message: '8 legal schedules of 64, a best makespan of 5, and lambda* = 1/3 against 28. Next, turn the cost into a circuit.' }
        },
      },
      {
        title: 'QUBO to Ising, and the circuit checked two ways',
        goal: 'Write the QUBO for either objective, convert it to Ising fields and couplings, and check the Ising form against f on all 64 bitstrings. Then build the Qiskit circuit from rz and rzz gates, write your own state-vector simulator, and make them agree at \\lambda = 30 for both objectives.',
        hint: 'add_square(c) adds c[u]**2 to a[u] and 2*c[u]*c[v] to b[(u, v)]. In qubo_to_ising every quadratic weight w also subtracts w/4 from h[u] and h[v]. The cost layer is rz(2*g*h[v]) and rzz(2*g*J), the mixer rx(2*b). In apply_rx, reshape to (-1, 2, 2**q): the middle axis is bit q.',
        code: `# Step 2: QUBO -> Ising -> circuit, checked against your own simulator
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector
${HEADER}

${STEP1_FUNCS}

${TABLES}

def build_qubo(lam, kind):
    """f = const + sum_v a[v] x_v + sum_{u<v} b[(u, v)] x_u x_v."""
    const, a, b = 0.0, np.zeros(N), {}
    # TODO: add the objective as a square (or two squares) of a linear form,
    #       using x^2 = x, then lam * (1 - x_A - x_B + 2 x_A x_B) for each job
    return const, a, b

def qubo_to_ising(const, a, b):
    """x = (1 - Z)/2. Return (offset, h, Jzz) with f = offset + sum h_v Z_v + sum Jzz_uv Z_u Z_v."""
    # TODO: remember that each b_uv also contributes to h_u and h_v
    return 0.0, np.zeros(N), {}

def qaoa_circuit(lam, kind, gammas, betas):
    """|+>^N, then per layer: rz(2g h_v), rzz(2g J_uv), rx(2b) on every qubit."""
    qc = QuantumCircuit(N)
    qc.h(range(N))
    # TODO: the cost layer from qubo_to_ising, then the mixer, once per layer
    return qc

def apply_rx(state, q, beta):
    """rx(2 beta) = cos(beta) I - i sin(beta) X on qubit q."""
    # TODO
    return state

def simulate(cost, gammas, betas):
    """Probabilities after p layers of exp(-i g f) and rx(2b), from |+>^N."""
    state = np.full(DIM, DIM ** -0.5, dtype=complex)
    # TODO: multiply by the phase exp(-1j * g * cost), then apply_rx to every qubit
    return np.abs(state) ** 2

${STEP2_PRINTS}
`,
        solution: `# Step 2: QUBO -> Ising -> circuit, checked against your own simulator
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector
${HEADER}

${STEP1_FUNCS}

${TABLES}

${STEP2_SOLUTION_FUNCS}

${STEP2_PRINTS}
`,
        validate: ({ code: source, stdout, stderr }) => {
          const e = stderrFail(stderr); if (e) return e
          const code = live(source)
          if (!/\.rzz\s*\(/.test(code) || !/\.rx\s*\(/.test(code)) return fail('Build the circuit from rz and rzz for the cost and rx for the mixer.')
          for (const kind of ['imbalance', 'squares']) {
            const m = stdout.match(new RegExp(`${kind}: max \\|Ising - f\\| = ([\\d.e+-]+), (\\d+) ZZ terms`))
            if (!m || !(parseFloat(m[1]) < 1e-6)) {
              if (kind === 'imbalance' && m && /imbalance: [^\n]*largest \|h\| = 13\.00/.test(stdout)) return fail('The imbalance should have no single-Z fields, but yours has |h| up to 13: that is h = -a/2 alone. Each coupling w also subtracts w/4 from h[u] and from h[v], and here those cancel the linear part exactly.')
              return fail(`The Ising form of the ${kind} does not reproduce f (max error ${m ? m[1] : 'missing'}). Check build_qubo first, then the offset and fields in qubo_to_ising.`)
            }
            if (kind === 'imbalance' && m[2] !== '15') return fail(`The imbalance at lambda = 30 should have 15 ZZ terms, one per pair of qubits; found ${m[2]}.`)
          }
          if (!/imbalance: [^\n]*largest \|h\| = 0\.00/.test(stdout)) return fail('Every field of the imbalance should be 0: swapping A and B everywhere leaves f unchanged.')
          const imQ = num(stdout, /imbalance lambda=30: Qiskit <f> = ([\d.]+)/)
          const imY = num(stdout, /imbalance lambda=30: Qiskit <f> = [\d.]+, yours <f> = ([\d.]+)/)
          const sqQ = num(stdout, /squares lambda=30: Qiskit <f> = ([\d.]+)/)
          const sqY = num(stdout, /squares lambda=30: Qiskit <f> = [\d.]+, yours <f> = ([\d.]+)/)
          if (imQ === null || Math.abs(imQ - 19.189933) > 1e-5 || sqQ === null || Math.abs(sqQ - 59.115552) > 1e-5) return fail(`The Qiskit circuit gives ${imQ} and ${sqQ}; expected 19.189933 and 59.115552. Check rz(2*g*h), rzz(2*g*J) and rx(2*b).`)
          if (imY === null || Math.abs(imY - imQ) > 1e-6 || sqY === null || Math.abs(sqY - sqQ) > 1e-6) {
            const flipped = imY !== null && Math.abs(imY - 74.213841) < 1e-4
            return fail(`Your simulator gives ${imY} and ${sqY}; it should match Qiskit.${flipped ? ' 74.213841 is the value for the opposite phase: the cost layer is exp(-1j * g * cost).' : ''}`)
          }
          return { pass: true, message: 'The Ising form matches f on every bitstring, and your simulator matches Qiskit for both objectives (19.189933 and 59.115552). Next, the penalty sweep.' }
        },
      },
      {
        title: 'Sweep the penalty weight',
        goal: 'Write a p = 1 tuner for the X mixer: a grid over \\gamma and \\beta, then Nelder-Mead from the best cell. Run it at eight values of \\lambda and chart the chance of a legal and of an optimal schedule.',
        hint: 'The gamma window is 4 / cost.std(); beta runs over [0, pi). Evaluate simulate(cost, [g], [b]) @ cost on every cell, start minimize(..., method="Nelder-Mead") from the best, and read P[LEGAL].sum() and P[OPTIMAL].sum() at the result.',
        code: `# Step 3: what the penalty weight buys
import matplotlib.pyplot as plt
from scipy.optimize import minimize
${SIM_HEADER}

def tune_p1(cost, cols=48, rows=32):
    """Minimise <f> at p = 1. Return (gamma, beta)."""
    window = 4 / cost.std()
    # TODO: evaluate <f> on a cols x rows grid over gamma in [0, window) and
    #       beta in [0, pi), then polish the best cell with Nelder-Mead
    return np.array([0.0, 0.0])

${STEP3_LOOP}

# TODO: chart P(legal) and P(optimal) against lambda, with the random legal guess (0.25)
# lams, legal, optimal = zip(*rows)
# plt.plot(lams, optimal, "o-", label="optimal"); plt.plot(lams, legal, "s--", label="legal")
# plt.axhline(0.25, ls=":", color="gray", label="random legal guess")
# plt.xscale("symlog"); plt.xlabel("penalty weight lambda"); plt.ylabel("probability"); plt.legend()
`,
        solution: `# Step 3: what the penalty weight buys
import matplotlib.pyplot as plt
from scipy.optimize import minimize
${SIM_HEADER}

${STEP3_SOLUTION_FUNCS}

${STEP3_LOOP}

lams, legal, optimal = zip(*rows)
plt.plot(lams, optimal, "o-", label="optimal"); plt.plot(lams, legal, "s--", label="legal")
plt.axhline(0.25, ls=":", color="gray", label="random legal guess")
plt.xscale("symlog"); plt.xlabel("penalty weight lambda"); plt.ylabel("probability"); plt.legend()
plt.title("X mixer, p = 1, tuned at each lambda")
`,
        validate: ({ code: source, stdout, stderr, imageCount }) => {
          const e = stderrFail(stderr); if (e) return e
          const code = live(source)
          if (!/minimize\s*\(/.test(code)) return fail('Polish the best grid cell with scipy.optimize.minimize.')
          const rows = [...stdout.matchAll(/lambda =\s*(\d+): P\(legal\) = ([\d.]+), P\(optimal\) = ([\d.]+)/g)].map((m) => ({ lam: +m[1], legal: +m[2], opt: +m[3] }))
          if (rows.length < 8) return fail('Print one line per lambda.')
          const at = (l) => rows.find((r) => r.lam === l)
          if (at(30).opt < 0.31) return fail(`At lambda = 30 the tuned circuit is optimal ${at(30).opt} of the time; it should reach about 0.33. The grid may be too coarse, or Nelder-Mead was not run.`)
          if (at(1).legal > 0.125) return fail(`At lambda = 1 the circuit is legal ${at(1).legal} of the time; tuned for <f> it should be below 0.125. Check that you minimise <f>, not maximise it.`)
          if (!(at(120).legal > 0.9 && at(120).opt < at(30).opt - 0.02)) return fail('At lambda = 120 the circuit should be legal over 90% of the time but optimal less often than at lambda = 30.')
          if (!imageCount) return fail('Chart P(legal) and P(optimal) against lambda.')
          return { pass: true, message: `Legal climbs from ${at(0).legal} to ${at(120).legal}, but optimal peaks at ${at(30).opt} near lambda = 30 and slides back toward 0.25. A penalty buys legality, not optimality. Next, a mixer that needs no penalty.` }
        },
      },
      {
        title: 'The XY mixer',
        goal: 'Write the XY mixer and the legal starting state, tune depths 1 to 3, and confirm the circuit never leaves the legal schedules. Then show that for two machines it is the same as X-mixer QAOA on one qubit per job.',
        hint: 'PAIRS[j] holds the indices with job j on A and the matching indices with job j on B. In apply_xy set s[x], s[y] = c*s[x] - 1j*si*s[y], c*s[y] - 1j*si*s[x] in one assignment. The start is 2**(-J/2) on every LEGAL index. The p = 1 grid covers one period, gamma in [0, pi/4).',
        code: `# Step 4: a mixer that cannot break the rule
from scipy.optimize import minimize
${SIM_HEADER}

${STEP4_PAIRS}

def apply_xy(state, beta):
    """exp(-i beta (XX + YY)/2) on each job's two qubits: |10> and |01> mix, |00> and |11> stay."""
    # TODO: for each (x, y) in PAIRS, set s[x], s[y] to cos(beta) s[x] - i sin(beta) s[y]
    #       and cos(beta) s[y] - i sin(beta) s[x], at the same time
    return state

def simulate_xy(cost, gammas, betas):
    """From the equal superposition of legal schedules: exp(-i g f), then the XY mixer."""
    # TODO: start with amplitude 2 ** (-J / 2) on every LEGAL index
    state = np.full(DIM, DIM ** -0.5, dtype=complex)
    return np.abs(state) ** 2

def tune_xy(cost, p_max=3):
    """[(p, gammas, betas)] for p = 1 .. p_max."""
    # TODO: p = 1 from a grid over gamma in [0, pi/4), beta in [0, pi), then
    #       Nelder-Mead; each deeper circuit starts from the last with a zero layer
    #       appended, plus a few random starts
    return [(p, np.zeros(p), np.zeros(p)) for p in range(1, p_max + 1)]

def one_qubit_per_job(gammas, betas):
    """X-mixer QAOA on J qubits (qubit j = 1: job j on B), cost (L_A - L_B)^2. Return P(optimal)."""
    # TODO
    return 0.0

${STEP4_PRINTS}
`,
        solution: `# Step 4: a mixer that cannot break the rule
from scipy.optimize import minimize
${SIM_HEADER}

${STEP4_PAIRS}

${STEP4_SOLUTION_FUNCS}

${STEP4_PRINTS}
`,
        validate: ({ stdout, stderr }) => {
          const e = stderrFail(stderr); if (e) return e
          const rows = [...stdout.matchAll(/XY p=(\d): <f> = ([\d.]+), P\(legal\) = ([\d.]+), P\(optimal\) = ([\d.]+)/g)].map((m) => ({ p: +m[1], cost: +m[2], legal: +m[3], opt: +m[4] }))
          if (rows.length < 3) return fail('Print one line per depth.')
          if (rows.some((r) => Math.abs(r.legal - 1) > 1e-4)) return fail('P(legal) should be 1.0000 at every depth: the XY mixer only swaps a job between machines. Check the starting state (only LEGAL indices) and that apply_xy updates s[x] and s[y] in one assignment.')
          if (rows[0].opt < 0.9) return fail(`At p = 1 the XY circuit is optimal ${rows[0].opt} of the time; it should exceed 0.9. Search gamma over a whole period, [0, pi/4).`)
          if (rows[2].cost > rows[0].cost + 1e-6) return fail('p = 3 did worse than p = 1. A deeper circuit can copy a shallower one (zero angles), so start each depth from the previous angles.')
          const eq = num(stdout, /one qubit per job, same angles: P\(optimal\) = ([\d.]+)/)
          if (eq === null || Math.abs(eq - rows[0].opt) > 1e-4) return fail(`One qubit per job gives ${eq}; it should equal the XY value ${rows[0].opt} at the same angles.`)
          return { pass: true, message: `Always legal, optimal ${rows[0].opt} at p = 1 and ${rows[2].opt} at p = 3, and identical to one qubit per job. Last step: hardware.` }
        },
      },
      {
        title: 'Both circuits on a noisy line of qubits',
        goal: 'Transpile the tuned p = 1 penalty and XY circuits onto a line of six qubits and count the CNOTs, run both with an Aer noise model, and compare the chance of an optimal schedule with the noise model F = (1 - \\varepsilon)^{N_{CX}} plus readout flips. Chart ideal, noisy and model values.',
        hint: 'model_probs mixes F * ideal + (1 - F) / DIM, then for each qubit q reshapes to (-1, 2, 2**q) and mixes the two slices with weights 1 - r and r.',
        code: `# Step 5: what noise does to each circuit
${STEP5_HEADER}

def model_probs(ideal, F, r):
    """With probability F the run is clean, else the register is uniformly random;
    then every bit is misread with probability r."""
    # TODO
    return ideal

${STEP5_LOOP}

# TODO: grouped bar chart of ideal, noisy and model P(optimal) for each mixer
`,
        solution: `# Step 5: what noise does to each circuit
${STEP5_HEADER}

${STEP5_SOLUTION_FUNCS}

${STEP5_LOOP}

${STEP5_PLOT}
`,
        validate: ({ stdout, stderr, imageCount }) => {
          const e = stderrFail(stderr); if (e) return e
          const rows = Object.fromEntries([...stdout.matchAll(/(XY|X): cx all-to-all = (\d+), cx line = (\d+), ideal P\(optimal\) = ([\d.]+), noisy P\(legal\) = ([\d.]+), noisy P\(optimal\) = ([\d.]+), of legal = ([\d.]+), model P\(optimal\) = ([\d.]+)/g)]
            .map((m) => [m[1], { full: +m[2], cx: +m[3], ideal: +m[4], legal: +m[5], opt: +m[6], ofLegal: +m[7], model: +m[8] }]))
          if (!rows.X || !rows.XY) return fail('Print one line for the X circuit and one for the XY circuit.')
          if (rows.X.full !== 30 || rows.XY.full !== 39) return fail(`All-to-all the circuits need 30 and 39 CNOTs; found ${rows.X.full} and ${rows.XY.full}.`)
          if (Math.abs(rows.XY.model - rows.XY.ideal) < 1e-3) return fail('The model equals the ideal value: model_probs has not mixed in the noise yet.')
          if (!(rows.XY.model < rows.XY.ideal && rows.XY.model > 0.25)) return fail(`The XY model value ${rows.XY.model} should fall between the random legal guess (0.25) and the ideal ${rows.XY.ideal}.`)
          if (!(rows.XY.legal < 0.95)) return fail('With noise the XY circuit should no longer be legal every time.')
          if (!(rows.XY.opt > rows.X.opt)) return fail('On this device the XY circuit should give an optimal schedule more often than the penalty circuit.')
          if (!imageCount) return fail('Chart the ideal, noisy and model values.')
          return { pass: true, message: `Project done. On a line the penalty circuit needs ${rows.X.cx} CNOTs and the XY circuit ${rows.XY.cx}. With noise the XY circuit is legal ${rows.XY.legal} of the time and optimal ${rows.XY.opt} (model ${rows.XY.model}), against ${rows.X.opt} for the penalty. Keeping only legal shots, XY is optimal ${rows.XY.ofLegal} of the time.` }
        },
      },
    ],
    challenges: [
      'Add a fourth job of 5 hours. Recompute \\lambda^* for both objectives, then rerun the penalty sweep: does the best \\lambda move, and does the peak chance of an optimal schedule rise or fall against a random legal guess?',
      'Use the sum of squares with the XY mixer. On legal schedules it equals (W^2 + (L_A - L_B)^2)/2, so its tuned \\gamma should be twice the imbalance one, with the same result. Count its ZZ terms: why does it need 6 where the imbalance needs 15 at \\lambda = 0?',
      'Find jobs where longest-job-first is not optimal: [3, 3, 2, 2, 2] gives 7 hours, but 6 is possible. Does the XY circuit at p = 1 still find 6 more often than a random legal guess?',
      'Go to three machines: three bits per job, one-hot over three, and an XY mixer on a ring of the three bits. Count the legal schedules (3^J of 8^J) and compare with a binary code, which needs two bits per job and wastes one of its four patterns.',
      'In step 5, lower the CNOT error to 0.5% and add p = 2 for the XY circuit. At what error rate does the deeper circuit start to win?',
    ],
    expectedOutput:
      'Step 1 prints 8 legal schedules of 64, a best makespan of 5 h reached by 2 schedules, critical penalties of 0.3333 (imbalance) and 28.0000 (sum of squares), and baselines of 0.1250 and 0.0312 for random bits and 0.2500 for a random legal schedule. Step 2 prints an Ising error of zero for both objectives, 15 ZZ terms and all fields zero for the imbalance, and Qiskit and your simulator agreeing at 19.189933 and 59.115552. Step 3 prints legality rising from 0.086 at \\lambda = 0 to 0.991 at \\lambda = 120, while the chance of an optimal schedule climbs from 0.053 to a peak of 0.330 at \\lambda = 30 and falls to 0.260 at \\lambda = 120, and charts both. Step 4 prints P(legal) = 1.0000 at every depth, P(optimal) = 0.9130 at p = 1, 0.9549 at p = 2 and 1.0000 at p = 3, and the same 0.9130 from one qubit per job. Step 5 prints 30 and 39 CNOTs all-to-all and 51 and 75 on a line after Qiskit routes them. With noise the penalty circuit is optimal 0.214 of the time and the XY circuit 0.430; the XY circuit is legal 0.566 of the time and optimal in 0.760 of its legal shots. The model predicts 0.189 and 0.397, a little low, as a pessimistic model should. It charts all three.',
    paper: {
      cite: 'Hadfield, Wang, O\'Gorman, Rieffel, Venturelli and Biswas, From the Quantum Approximate Optimization Algorithm to a Quantum Alternating Operator Ansatz (2019); penalty encodings follow Lucas, Ising formulations of many NP problems (2014)',
      arxiv: '1709.03489',
    },
}

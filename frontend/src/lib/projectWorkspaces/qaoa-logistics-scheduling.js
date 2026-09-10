// Brief, guided code track and lab wiring for one project workspace.
// One module per project so /projects/:slug downloads only its own brief —
// see ../projectWorkspaces.js for the loader that maps slugs to these files.

export default {
    slug: 'qaoa-logistics-scheduling',
    level: 'advanced',
    levelLabel: 'Advanced',
    tag: 'Optimization',
    title: 'QAOA for a Real Logistics Problem (Job-Shop Scheduling)',
    estimate: '55 to 75 min',
    summary:
      'Max-Cut is a toy because every bitstring is a valid answer. Real logistics is not: a schedule that runs one job on two machines, or a route that visits a city twice, is simply illegal. Encoding those hard constraints is the entire craft of applied QAOA. You will take a job-shop / load-balancing problem — assign jobs with processing times p_j to machines to minimise the makespan — and turn it into a constrained QUBO. Feasibility comes from a one-hot rule (each job on exactly one machine), and you enforce it not with special gates but with a penalty term \\lambda\\sum_j(\\sum_m x_{j,m}-1)^2 folded straight into the cost. You will reduce the QUBO to an Ising cost Hamiltonian, build the phase-separation and mixer layers, run the hybrid loop, and study the two dials that decide success: circuit depth p and the penalty weight \\lambda. Get \\lambda wrong and QAOA confidently returns garbage; get it right and it concentrates on the optimal schedule.',
    concepts: ['Constrained QUBO / Ising', 'Penalty terms & feasibility', 'QUBO-to-Ising reduction', 'Hybrid outer loop', 'Depth vs quality trade-off'],
    objectives: [
      'Encode job-shop scheduling as a QUBO: a load-balance objective \\sum_m(\\sum_j p_j x_{j,m})^2 plus a one-hot penalty \\lambda\\sum_j(\\sum_m x_{j,m}-1)^2.',
      'Reduce the QUBO to an Ising cost Hamiltonian and realise e^{-i\\gamma C} with RZ and RZZ rotations.',
      'Run multi-layer QAOA with a classical optimizer over \\{\\gamma_k,\\beta_k\\} to minimise the expected cost.',
      'Study feasibility vs the penalty weight \\lambda and solution quality vs the depth p.',
    ],
    steps: [
      {
        title: 'Encode the schedule as a constrained QUBO',
        body:
          'Give each (job, machine) pair a binary variable x_{j,m}: 1 if job j runs on machine m. The load on machine m is L_m=\\sum_j p_j x_{j,m}, and balancing the machines means minimising \\sum_m L_m^2, which is smallest when the work splits evenly. But nothing so far forbids assigning a job to both machines or neither. The fix is a penalty: \\lambda\\sum_j(\\sum_m x_{j,m}-1)^2 is zero exactly when every job is on one machine, and positive otherwise. The total cost f(x)=\\sum_m L_m^2+\\lambda\\sum_j(\\sum_m x_{j,m}-1)^2 is your QUBO — a pure quadratic function of bits.',
      },
      {
        title: 'Reduce QUBO to an Ising cost Hamiltonian',
        body:
          'QAOA phases states by e^{-i\\gamma C}, and C must be a sum of Pauli-Z terms. Substituting x_i=(1-Z_i)/2 turns every linear term a_i x_i and quadratic term b_{ij}x_i x_j into a constant plus single-Z terms (\\propto Z_i) and two-Z terms (\\propto Z_iZ_j). A single-Z coefficient becomes an RZ rotation and a Z_iZ_j coefficient becomes an RZZ rotation, so the whole cost layer is just a set of RZ and RZZ gates with angles proportional to \\gamma.',
      },
      {
        title: 'Run the hybrid loop',
        body:
          'Start in the equal superposition, then alternate the cost layer U_C(\\gamma)=e^{-i\\gamma C} with the mixer U_B(\\beta)=e^{-i\\beta\\sum_k X_k}. A classical optimizer evaluates the expected cost \\langle C\\rangle for the current angles and searches for the angles that minimise it. Because the penalty is baked into C, the optimizer is simultaneously pushing toward feasibility and toward a balanced schedule.',
      },
      {
        title: 'Tune the two dials: depth p and penalty \\lambda',
        body:
          'Two knobs govern the result. Depth p (the number of layers) buys expressivity: more layers can reach a higher-quality, more concentrated solution, at the cost of more parameters and a harder optimization. The penalty weight \\lambda governs feasibility: too small and the lowest-cost states are illegal schedules, too large and the feasible states all look alike so the balance objective is drowned out. The sweet spot is \\lambda just above the largest objective gain any single constraint violation could buy.',
      },
    ],
    codeTrack: [
      {
        title: 'Build the QUBO and brute-force the optimum',
        goal: 'Define a job-shop instance, write the cost f(x) = load-balance objective + one-hot penalty, and brute-force the best feasible makespan so you have a target.',
        hint: 'A variable index is v = 2*j + m for M = 2 machines. A schedule is feasible when every job has exactly one machine bit set.',
        code: `# Step 1: the constrained QUBO for job-shop scheduling
from itertools import product

JOBS = [3, 2, 4]     # processing times p_j
M = 2                # machines (A, B)
LAM = 6.0            # penalty weight lambda
N = len(JOBS) * M    # one binary var x_{j,m} per (job, machine)

def unpack(bits):
    # bits[2*j + m] == 1  <=>  job j runs on machine m
    loads = [0, 0]
    penalty = 0
    for j, p in enumerate(JOBS):
        chosen = bits[2 * j] + bits[2 * j + 1]
        penalty += (chosen - 1) ** 2          # one-hot: 0 iff exactly one machine
        loads[0] += p * bits[2 * j]
        loads[1] += p * bits[2 * j + 1]
    return loads, penalty

def cost(bits):
    loads, penalty = unpack(bits)
    objective = loads[0] ** 2 + loads[1] ** 2  # balance -> minimise
    return objective + LAM * penalty

# TODO: brute-force the best FEASIBLE makespan over all 2**N schedules
# best = min(max(unpack(b)[0]) for b in product([0,1], repeat=N) if unpack(b)[1] == 0)
best = 0

print("qubits:", N, " total work:", sum(JOBS))
print("best feasible makespan (brute force):", best)
`,
        solution: `# Step 1: the constrained QUBO for job-shop scheduling
from itertools import product

JOBS = [3, 2, 4]
M = 2
LAM = 6.0
N = len(JOBS) * M

def unpack(bits):
    loads = [0, 0]
    penalty = 0
    for j, p in enumerate(JOBS):
        chosen = bits[2 * j] + bits[2 * j + 1]
        penalty += (chosen - 1) ** 2
        loads[0] += p * bits[2 * j]
        loads[1] += p * bits[2 * j + 1]
    return loads, penalty

def cost(bits):
    loads, penalty = unpack(bits)
    objective = loads[0] ** 2 + loads[1] ** 2
    return objective + LAM * penalty

best = min(max(unpack(b)[0]) for b in product([0, 1], repeat=N) if unpack(b)[1] == 0)

print("qubits:", N, " total work:", sum(JOBS))
print("best feasible makespan (brute force):", best)
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/product\s*\(/.test(code) || !/penalty/.test(code)) return { pass: false, message: 'Brute-force the best FEASIBLE schedule (penalty == 0) over all assignments.' }
          const m = stdout.match(/makespan[^:]*:\s*(\d+)/)
          if (!m) return { pass: false, message: 'Print the best feasible makespan.' }
          if (Number(m[1]) !== 5) return { pass: false, message: 'For jobs [3,2,4] the balanced optimum is a makespan of 5 (loads 5 and 4). Check unpack/cost.' }
          return { pass: true, message: 'Optimal makespan is 5. Now turn this QUBO into an Ising cost layer.' }
        },
      },
      {
        title: 'Reduce the QUBO to Ising and build one QAOA layer',
        goal: 'Convert f(x) to Ising Z-coefficients, realise the cost layer with RZ/RZZ, add the RX mixer, and evaluate the expected cost of one layer.',
        hint: 'With x_i=(1-Z_i)/2, a linear a_i gives RZ angle 2*gamma*(-a_i/2) and a quadratic b_ij gives RZZ angle 2*gamma*(b_ij/4). Evaluate <C> by summing cost(bits)*prob over the statevector.',
        code: `# Step 2: QUBO -> Ising, then one QAOA layer
import numpy as np
from itertools import product
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

JOBS = [3, 2, 4]; M = 2; LAM = 6.0; N = len(JOBS) * M

def unpack(bits):
    loads = [0, 0]; penalty = 0
    for j, p in enumerate(JOBS):
        penalty += (bits[2*j] + bits[2*j+1] - 1) ** 2
        loads[0] += p * bits[2*j]; loads[1] += p * bits[2*j+1]
    return loads, penalty

def cost(bits):
    loads, penalty = unpack(bits)
    return loads[0]**2 + loads[1]**2 + LAM * penalty

# Build QUBO coefficients: linear[v] and quad[(u,v)] with f = sum linear x + sum quad x x + const
linear = {v: 0.0 for v in range(N)}
quad = {}
def add_quad(u, v, w):
    if u == v: linear[u] += w
    else: quad[(min(u,v), max(u,v))] = quad.get((min(u,v), max(u,v)), 0.0) + w

for m in range(M):                     # objective  (sum_j p_j x_{j,m})^2
    idx = [2*j + m for j in range(len(JOBS))]
    for a in range(len(idx)):
        for b in range(len(idx)):
            add_quad(idx[a], idx[b], JOBS[a] * JOBS[b])
for j in range(len(JOBS)):             # penalty  LAM*(x_{j,0}+x_{j,1}-1)^2
    add_quad(2*j, 2*j, -LAM); add_quad(2*j+1, 2*j+1, -LAM)
    add_quad(2*j, 2*j+1, 2*LAM)

def cost_layer(qc, gamma):
    for v, a in linear.items():
        qc.rz(2 * gamma * (-a / 2), v)              # x=(1-Z)/2  ->  RZ term
    for (u, v), b in quad.items():
        qc.rzz(2 * gamma * (b / 4), u, v)           # x x -> ZZ term

def qaoa(gamma, beta):
    qc = QuantumCircuit(N)
    qc.h(range(N))
    cost_layer(qc, gamma)
    for q in range(N):
        qc.rx(2 * beta, q)                          # mixer
    return qc

def expected_cost(gamma, beta):
    probs = Statevector(qaoa(gamma, beta)).probabilities_dict()
    return sum(p * cost([int(c) for c in b[::-1]]) for b, p in probs.items())

# TODO: print the expected cost of one layer at (gamma=0.03, beta=0.5)
val = 0.0

print("expected cost (p=1):", round(val, 3))
`,
        solution: `# Step 2: QUBO -> Ising, then one QAOA layer
import numpy as np
from itertools import product
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

JOBS = [3, 2, 4]; M = 2; LAM = 6.0; N = len(JOBS) * M

def unpack(bits):
    loads = [0, 0]; penalty = 0
    for j, p in enumerate(JOBS):
        penalty += (bits[2*j] + bits[2*j+1] - 1) ** 2
        loads[0] += p * bits[2*j]; loads[1] += p * bits[2*j+1]
    return loads, penalty

def cost(bits):
    loads, penalty = unpack(bits)
    return loads[0]**2 + loads[1]**2 + LAM * penalty

linear = {v: 0.0 for v in range(N)}
quad = {}
def add_quad(u, v, w):
    if u == v: linear[u] += w
    else: quad[(min(u,v), max(u,v))] = quad.get((min(u,v), max(u,v)), 0.0) + w

for m in range(M):
    idx = [2*j + m for j in range(len(JOBS))]
    for a in range(len(idx)):
        for b in range(len(idx)):
            add_quad(idx[a], idx[b], JOBS[a] * JOBS[b])
for j in range(len(JOBS)):
    add_quad(2*j, 2*j, -LAM); add_quad(2*j+1, 2*j+1, -LAM)
    add_quad(2*j, 2*j+1, 2*LAM)

def cost_layer(qc, gamma):
    for v, a in linear.items():
        qc.rz(2 * gamma * (-a / 2), v)
    for (u, v), b in quad.items():
        qc.rzz(2 * gamma * (b / 4), u, v)

def qaoa(gamma, beta):
    qc = QuantumCircuit(N)
    qc.h(range(N))
    cost_layer(qc, gamma)
    for q in range(N):
        qc.rx(2 * beta, q)
    return qc

def expected_cost(gamma, beta):
    probs = Statevector(qaoa(gamma, beta)).probabilities_dict()
    return sum(p * cost([int(c) for c in b[::-1]]) for b, p in probs.items())

val = expected_cost(0.03, 0.5)

print("expected cost (p=1):", round(val, 3))
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/\.rzz\s*\(/.test(code) || !/\.rz\s*\(/.test(code)) return { pass: false, message: 'Build the cost layer from RZ (linear) and RZZ (quadratic) Ising terms.' }
          if (!/\.rx\s*\(/.test(code)) return { pass: false, message: 'Add the RX mixer on every qubit.' }
          const m = stdout.match(/expected cost[^:]*:\s*([\d.]+)/)
          if (!m || parseFloat(m[1]) <= 0) return { pass: false, message: 'Expected cost should be a positive number. Check expected_cost.' }
          return { pass: true, message: `One layer gives <C> = ${m[1]}. Now let the optimizer minimise it.` }
        },
      },
      {
        title: 'Run the hybrid optimizer',
        goal: 'Search gamma and beta to MINIMISE the expected cost, then report the tuned cost and the probability the schedule is feasible.',
        hint: 'A grid search over gamma in np.linspace(0, 0.3, 30) and beta in np.linspace(0, pi, 30) works. Feasible probability = sum of probs where unpack(bits)[1] == 0.',
        code: `# Step 3: minimise <C> and measure feasibility
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

JOBS = [3, 2, 4]; M = 2; LAM = 6.0; N = len(JOBS) * M

def unpack(bits):
    loads = [0, 0]; penalty = 0
    for j, p in enumerate(JOBS):
        penalty += (bits[2*j] + bits[2*j+1] - 1) ** 2
        loads[0] += p * bits[2*j]; loads[1] += p * bits[2*j+1]
    return loads, penalty

def cost(bits):
    loads, penalty = unpack(bits)
    return loads[0]**2 + loads[1]**2 + LAM * penalty

linear = {v: 0.0 for v in range(N)}; quad = {}
def add_quad(u, v, w):
    if u == v: linear[u] += w
    else: quad[(min(u,v), max(u,v))] = quad.get((min(u,v), max(u,v)), 0.0) + w
for m in range(M):
    idx = [2*j + m for j in range(len(JOBS))]
    for a in range(len(idx)):
        for b in range(len(idx)):
            add_quad(idx[a], idx[b], JOBS[a] * JOBS[b])
for j in range(len(JOBS)):
    add_quad(2*j, 2*j, -LAM); add_quad(2*j+1, 2*j+1, -LAM); add_quad(2*j, 2*j+1, 2*LAM)

def state(gamma, beta):
    qc = QuantumCircuit(N); qc.h(range(N))
    for v, a in linear.items(): qc.rz(2 * gamma * (-a / 2), v)
    for (u, v), b in quad.items(): qc.rzz(2 * gamma * (b / 4), u, v)
    for q in range(N): qc.rx(2 * beta, q)
    return Statevector(qc).probabilities_dict()

def metrics(gamma, beta):
    probs = state(gamma, beta)
    exp_c, feas = 0.0, 0.0
    for b, p in probs.items():
        bits = [int(c) for c in b[::-1]]
        exp_c += p * cost(bits)
        if unpack(bits)[1] == 0: feas += p
    return exp_c, feas

best = (1e9, 0.0, 0.0)
# TODO: grid-search gamma in [0,0.3] and beta in [0,pi]; keep the min expected cost
# for g in np.linspace(0, 0.3, 30):
#     for bt in np.linspace(0, np.pi, 30):
#         c, _ = metrics(g, bt)
#         if c < best[0]: best = (c, g, bt)

c, feas = metrics(best[1], best[2])
print("tuned expected cost:", round(best[0], 3))
print("feasible probability:", round(feas, 3))
`,
        solution: `# Step 3: minimise <C> and measure feasibility
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

JOBS = [3, 2, 4]; M = 2; LAM = 6.0; N = len(JOBS) * M

def unpack(bits):
    loads = [0, 0]; penalty = 0
    for j, p in enumerate(JOBS):
        penalty += (bits[2*j] + bits[2*j+1] - 1) ** 2
        loads[0] += p * bits[2*j]; loads[1] += p * bits[2*j+1]
    return loads, penalty

def cost(bits):
    loads, penalty = unpack(bits)
    return loads[0]**2 + loads[1]**2 + LAM * penalty

linear = {v: 0.0 for v in range(N)}; quad = {}
def add_quad(u, v, w):
    if u == v: linear[u] += w
    else: quad[(min(u,v), max(u,v))] = quad.get((min(u,v), max(u,v)), 0.0) + w
for m in range(M):
    idx = [2*j + m for j in range(len(JOBS))]
    for a in range(len(idx)):
        for b in range(len(idx)):
            add_quad(idx[a], idx[b], JOBS[a] * JOBS[b])
for j in range(len(JOBS)):
    add_quad(2*j, 2*j, -LAM); add_quad(2*j+1, 2*j+1, -LAM); add_quad(2*j, 2*j+1, 2*LAM)

def state(gamma, beta):
    qc = QuantumCircuit(N); qc.h(range(N))
    for v, a in linear.items(): qc.rz(2 * gamma * (-a / 2), v)
    for (u, v), b in quad.items(): qc.rzz(2 * gamma * (b / 4), u, v)
    for q in range(N): qc.rx(2 * beta, q)
    return Statevector(qc).probabilities_dict()

def metrics(gamma, beta):
    probs = state(gamma, beta)
    exp_c, feas = 0.0, 0.0
    for b, p in probs.items():
        bits = [int(c) for c in b[::-1]]
        exp_c += p * cost(bits)
        if unpack(bits)[1] == 0: feas += p
    return exp_c, feas

best = (1e9, 0.0, 0.0)
for g in np.linspace(0, 0.3, 30):
    for bt in np.linspace(0, np.pi, 30):
        c, _ = metrics(g, bt)
        if c < best[0]: best = (c, g, bt)

c, feas = metrics(best[1], best[2])
print("tuned expected cost:", round(best[0], 3))
print("feasible probability:", round(feas, 3))
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/linspace/.test(code)) return { pass: false, message: 'Grid-search the angles with np.linspace over gamma and beta.' }
          const fm = stdout.match(/feasible probability:\s*([\d.]+)/)
          const cm = stdout.match(/tuned expected cost:\s*([\d.]+)/)
          if (!fm || !cm) return { pass: false, message: 'Print both the tuned expected cost and the feasible probability.' }
          if (parseFloat(fm[1]) < 0.4) return { pass: false, message: 'Feasible probability is low — the penalty is not dominating. Confirm LAM is folded into the cost layer.' }
          return { pass: true, message: `Tuned: feasible ${(parseFloat(fm[1]) * 100).toFixed(0)}% of the time. Now sample the schedule and study the dials.` }
        },
      },
      {
        title: 'Sample the schedule and sweep the penalty weight',
        goal: 'Read out the most-likely feasible schedule, then sweep lambda and plot how the feasible probability responds — the core lesson of constrained QAOA.',
        hint: 'Rebuild the cost layer inside a function of LAM, compute feasible probability for a range of lambdas, and plt.plot(lams, feas).',
        code: `# Step 4: read the schedule + sweep the penalty weight
import numpy as np
import matplotlib.pyplot as plt
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

JOBS = [3, 2, 4]; M = 2; N = len(JOBS) * M
GAMMA, BETA = 0.06, 0.79   # good angles from the tuning step

def unpack(bits):
    loads = [0, 0]; penalty = 0
    for j, p in enumerate(JOBS):
        penalty += (bits[2*j] + bits[2*j+1] - 1) ** 2
        loads[0] += p * bits[2*j]; loads[1] += p * bits[2*j+1]
    return loads, penalty

def qubo(LAM):
    linear = {v: 0.0 for v in range(N)}; quad = {}
    def aq(u, v, w):
        if u == v: linear[u] += w
        else: quad[(min(u,v), max(u,v))] = quad.get((min(u,v), max(u,v)), 0.0) + w
    for m in range(M):
        idx = [2*j + m for j in range(len(JOBS))]
        for a in range(len(idx)):
            for b in range(len(idx)):
                aq(idx[a], idx[b], JOBS[a] * JOBS[b])
    for j in range(len(JOBS)):
        aq(2*j, 2*j, -LAM); aq(2*j+1, 2*j+1, -LAM); aq(2*j, 2*j+1, 2*LAM)
    return linear, quad

def probs_for(LAM):
    linear, quad = qubo(LAM)
    qc = QuantumCircuit(N); qc.h(range(N))
    for v, a in linear.items(): qc.rz(2 * GAMMA * (-a / 2), v)
    for (u, v), b in quad.items(): qc.rzz(2 * GAMMA * (b / 4), u, v)
    for q in range(N): qc.rx(2 * BETA, q)
    return Statevector(qc).probabilities_dict()

def feasible_prob(LAM):
    return sum(p for b, p in probs_for(LAM).items()
               if unpack([int(c) for c in b[::-1]])[1] == 0)

# most-likely feasible schedule at a healthy lambda
best_b = max((b for b in probs_for(8.0)), key=lambda b: probs_for(8.0)[b])
loads, _ = unpack([int(c) for c in best_b[::-1]])
print("top schedule loads: A =", loads[0], "h, B =", loads[1], "h -> makespan", max(loads))

# TODO: sweep lambda and plot the feasible probability
# lams = np.linspace(0, 20, 15)
# feas = [feasible_prob(L) for L in lams]
# plt.plot(lams, feas, "o-"); plt.xlabel("penalty weight lambda"); plt.ylabel("feasible probability")
# plt.title("Feasibility vs penalty weight")
`,
        solution: `# Step 4: read the schedule + sweep the penalty weight
import numpy as np
import matplotlib.pyplot as plt
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

JOBS = [3, 2, 4]; M = 2; N = len(JOBS) * M
GAMMA, BETA = 0.06, 0.79

def unpack(bits):
    loads = [0, 0]; penalty = 0
    for j, p in enumerate(JOBS):
        penalty += (bits[2*j] + bits[2*j+1] - 1) ** 2
        loads[0] += p * bits[2*j]; loads[1] += p * bits[2*j+1]
    return loads, penalty

def qubo(LAM):
    linear = {v: 0.0 for v in range(N)}; quad = {}
    def aq(u, v, w):
        if u == v: linear[u] += w
        else: quad[(min(u,v), max(u,v))] = quad.get((min(u,v), max(u,v)), 0.0) + w
    for m in range(M):
        idx = [2*j + m for j in range(len(JOBS))]
        for a in range(len(idx)):
            for b in range(len(idx)):
                aq(idx[a], idx[b], JOBS[a] * JOBS[b])
    for j in range(len(JOBS)):
        aq(2*j, 2*j, -LAM); aq(2*j+1, 2*j+1, -LAM); aq(2*j, 2*j+1, 2*LAM)
    return linear, quad

def probs_for(LAM):
    linear, quad = qubo(LAM)
    qc = QuantumCircuit(N); qc.h(range(N))
    for v, a in linear.items(): qc.rz(2 * GAMMA * (-a / 2), v)
    for (u, v), b in quad.items(): qc.rzz(2 * GAMMA * (b / 4), u, v)
    for q in range(N): qc.rx(2 * BETA, q)
    return Statevector(qc).probabilities_dict()

def feasible_prob(LAM):
    return sum(p for b, p in probs_for(LAM).items()
               if unpack([int(c) for c in b[::-1]])[1] == 0)

pr = probs_for(8.0)
best_b = max(pr, key=pr.get)
loads, _ = unpack([int(c) for c in best_b[::-1]])
print("top schedule loads: A =", loads[0], "h, B =", loads[1], "h -> makespan", max(loads))

lams = np.linspace(0, 20, 15)
feas = [feasible_prob(L) for L in lams]
plt.plot(lams, feas, "o-")
plt.xlabel("penalty weight lambda"); plt.ylabel("feasible probability")
plt.title("Feasibility vs penalty weight")
`,
        validate: ({ code, stdout, stderr, imageCount }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/plt\.plot/.test(code)) return { pass: false, message: 'Plot the feasible probability vs lambda with plt.plot.' }
          if (!imageCount) return { pass: false, message: 'No chart was produced. Make sure the plot renders.' }
          if (!/top schedule loads/.test(stdout)) return { pass: false, message: 'Print the loads of the most-likely feasible schedule.' }
          return { pass: true, message: 'Project complete: you encoded a constrained schedule, solved it with QAOA, and saw feasibility rise with the penalty weight.' }
        },
      },
    ],
    challenges: [
      'Raise the number of machines to M = 3 (three bits per job, index v = 3*j + m) and confirm the one-hot penalty still forces exactly-one-machine schedules.',
      'Replace the grid search with scipy.optimize.minimize (COBYLA) over all 2p angles and compare how depth p = 1, 2, 3 changes the tuned expected cost.',
      'Find the smallest lambda for which the optimal feasible schedule is the global minimum of f(x): it should sit just above the largest objective gain a single constraint violation can buy.',
      'Swap the objective to true makespan minimisation by adding an inequality (slack-variable) constraint L_m <= T and minimising T, and note how many extra qubits the slack bits cost.',
    ],
    expectedOutput:
      'Step 1 reports 6 qubits and a brute-force optimal makespan of 5 (loads 5 and 4) for jobs [3, 2, 4]. Step 2 builds the cost layer from RZ and RZZ gates and prints a positive expected cost. Step 3 tunes the angles to a low expected cost with a feasible probability comfortably above ~0.5. Step 4 prints a top schedule whose loads are 5 and 4 (makespan 5) and produces a chart where the feasible probability starts low at lambda = 0, then rises and saturates as the penalty grows — the depth/penalty trade-off made visible. In the Lab, a too-small lambda leaves most amplitude on infeasible schedules; raising it and re-tuning drives the feasible probability up and lands the top schedule on the optimal makespan.',
    paper: {
      cite: 'A Quantum Approximate Optimization Algorithm by Farhi, Goldstone and Gutmann (2014); constrained encodings follow Lucas, Ising formulations of many NP problems (2014)',
      arxiv: '1411.4028',
    },
}

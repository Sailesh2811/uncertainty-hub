// Brief, guided code track and lab wiring for one project workspace.
// One module per project so /projects/:slug downloads only its own brief —
// see ../projectWorkspaces.js for the loader that maps slugs to these files.

export default {
    slug: 'qaoa-maxcut-network-partitioning',
    level: 'intermediate',
    levelLabel: 'Intermediate',
    tag: 'Optimization',
    title: 'QAOA for Max-Cut: Network Partitioning and Logistics',
    summary:
      'Split a network into two groups so that you cut as many connections as possible. This is the Max-Cut problem, and it shows up everywhere: clustering, VLSI layout, and spreading workloads across servers. You will build the Quantum Approximate Optimization Algorithm (QAOA) from scratch: turn the graph into a cost Hamiltonian, alternate a cost layer U_C(\\gamma) with a mixer layer U_B(\\beta), and tune the angles with a classical optimizer until the quantum state concentrates on the best cut. Everything depends on the graph you choose, so the Lab lets you draw your own network and watch the answer change.',
    estimate: '40 to 55 min',
    concepts: ['Cost Hamiltonian', 'Mixer Hamiltonian', 'Hybrid optimization', 'p-layer depth trade-off'],
    objectives: [
      'Encode a graph as a cost Hamiltonian C = \\sum_{(i,j)\\in E} \\tfrac{1}{2}(1 - Z_i Z_j) that counts cut edges.',
      'Build one QAOA layer: a cost unitary U_C(\\gamma) of ZZ rotations followed by a mixer U_B(\\beta) of RX rotations.',
      'Run the hybrid loop: a classical optimizer tunes \\gamma and \\beta to maximize the expected cut.',
      'Add more layers (depth p) and measure how the approximation ratio improves.',
    ],
    steps: [
      {
        title: 'Turn the graph into a cost',
        body:
          'A cut assigns every node to group 0 or group 1. An edge is "cut" when its two nodes land in different groups. For edge (i,j) the term \\tfrac{1}{2}(1 - Z_i Z_j) equals 1 when the nodes differ and 0 when they match, so summing over all edges gives the number of cut edges. Maximizing this cost is Max-Cut.',
      },
      {
        title: 'Build one QAOA layer',
        body:
          'Start in the equal superposition of every possible cut (a Hadamard on each qubit). The cost layer U_C(\\gamma) = e^{-i\\gamma C} applies a ZZ rotation on each edge, stamping a phase on good cuts. The mixer U_B(\\beta) = e^{-i\\beta \\sum_k X_k} applies an RX to every qubit and lets those phases turn into amplitude. One cost layer plus one mixer is a single QAOA layer (p = 1).',
      },
      {
        title: 'Tune the angles (the hybrid loop)',
        body:
          'The angles \\gamma and \\beta decide how good the result is. A classical optimizer evaluates the expected cut \\langle C\\rangle for some angles on the quantum computer, then nudges the angles uphill and repeats. This back-and-forth between a classical optimizer and a quantum circuit is what makes QAOA a hybrid algorithm.',
      },
      {
        title: 'Go deeper and sample the answer',
        body:
          'Stacking p layers, each with its own \\gamma_k and \\beta_k, gives the circuit more freedom and pushes the approximation ratio \\langle C\\rangle / C_{\\max} toward 1. Once the angles are tuned, measure many times: the most frequent bitstring is your proposed partition. Plot the histogram and the best cut should dominate.',
      },
    ],
    codeTrack: [
      {
        title: 'Define the graph and its Max-Cut',
        goal: 'Build the graph, write the cut-counting cost, and brute-force the true Max-Cut so you have something to compare QAOA against.',
        hint: 'For a bitstring assignment, an edge (i, j) is cut when assignment[i] != assignment[j].',
        code: `# Step 1: the graph and a brute-force Max-Cut
# Each node goes to group 0 or 1. An edge is "cut" when its two endpoints
# land in different groups. Max-Cut wants the assignment that cuts the most.
from itertools import product

N = 5
EDGES = [(0, 1), (1, 2), (2, 3), (3, 4), (0, 4)]   # a 5-node ring

def cut_value(bits):
    # bits[k] is the group (0 or 1) of node k
    return sum(1 for i, j in EDGES if bits[i] != bits[j])

# TODO: brute-force the best cut over all 2**N assignments
# best = max(cut_value(b) for b in product([0, 1], repeat=N))
best = 0

print("Edges:", len(EDGES))
print("Best possible cut (brute force):", best)
`,
        solution: `# Step 1: the graph and a brute-force Max-Cut
# Each node goes to group 0 or 1. An edge is "cut" when its two endpoints
# land in different groups. Max-Cut wants the assignment that cuts the most.
from itertools import product

N = 5
EDGES = [(0, 1), (1, 2), (2, 3), (3, 4), (0, 4)]   # a 5-node ring

def cut_value(bits):
    return sum(1 for i, j in EDGES if bits[i] != bits[j])

best = max(cut_value(b) for b in product([0, 1], repeat=N))

print("Edges:", len(EDGES))
print("Best possible cut (brute force):", best)
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/product\s*\(/.test(code)) return { pass: false, message: 'Brute-force the best cut over all assignments with product([0, 1], repeat=N).' }
          const m = stdout.match(/brute force\):\s*(\d+)/)
          if (!m || Number(m[1]) < 1) return { pass: false, message: 'Best cut should be a positive number. Check cut_value.' }
          return { pass: true, message: `True Max-Cut is ${m[1]}. Now build the QAOA circuit to find it.` }
        },
      },
      {
        title: 'Build one QAOA layer',
        goal: 'Construct a p = 1 QAOA circuit: Hadamards, a cost layer of ZZ rotations on every edge, then a mixer of RX rotations. Print the expected cut.',
        hint: 'Cost: for i, j in EDGES: qc.rzz(2*gamma, i, j). Mixer: qc.rx(2*beta, q) for every qubit.',
        code: `# Step 2: one QAOA layer (cost + mixer)
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

N = 5
EDGES = [(0, 1), (1, 2), (2, 3), (3, 4), (0, 4)]

def cut_value(bitstring):
    bits = [int(c) for c in bitstring[::-1]]   # Qiskit is little-endian
    return sum(1 for i, j in EDGES if bits[i] != bits[j])

def qaoa_circuit(gamma, beta):
    qc = QuantumCircuit(N)
    qc.h(range(N))                       # equal superposition of all cuts
    # TODO: cost layer -> a ZZ rotation on every edge
    # for i, j in EDGES:
    #     qc.rzz(2 * gamma, i, j)
    # TODO: mixer layer -> an RX on every qubit
    # for q in range(N):
    #     qc.rx(2 * beta, q)
    return qc

def expected_cut(gamma, beta):
    probs = Statevector(qaoa_circuit(gamma, beta)).probabilities_dict()
    return sum(p * cut_value(b) for b, p in probs.items())

print("Expected cut at (gamma=0.8, beta=0.5):", round(expected_cut(0.8, 0.5), 3))
`,
        solution: `# Step 2: one QAOA layer (cost + mixer)
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

N = 5
EDGES = [(0, 1), (1, 2), (2, 3), (3, 4), (0, 4)]

def cut_value(bitstring):
    bits = [int(c) for c in bitstring[::-1]]
    return sum(1 for i, j in EDGES if bits[i] != bits[j])

def qaoa_circuit(gamma, beta):
    qc = QuantumCircuit(N)
    qc.h(range(N))
    for i, j in EDGES:
        qc.rzz(2 * gamma, i, j)          # cost: phase on cut edges
    for q in range(N):
        qc.rx(2 * beta, q)               # mixer: spread amplitude
    return qc

def expected_cut(gamma, beta):
    probs = Statevector(qaoa_circuit(gamma, beta)).probabilities_dict()
    return sum(p * cut_value(b) for b, p in probs.items())

print("Expected cut at (gamma=0.8, beta=0.5):", round(expected_cut(0.8, 0.5), 3))
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/\.rzz\s*\(/.test(code)) return { pass: false, message: 'Add the cost layer: qc.rzz(2*gamma, i, j) for every edge.' }
          if (!/\.rx\s*\(/.test(code)) return { pass: false, message: 'Add the mixer layer: qc.rx(2*beta, q) for every qubit.' }
          const m = stdout.match(/Expected cut.*:\s*([\d.]+)/)
          if (!m || parseFloat(m[1]) <= 0) return { pass: false, message: 'Expected cut should be positive. Check the cost and mixer layers.' }
          return { pass: true, message: `One layer gives an expected cut of ${m[1]}. Now tune the angles to push it up.` }
        },
      },
      {
        title: 'Tune the angles to maximize the cut',
        goal: 'Search over gamma and beta to find the angles that give the largest expected cut. Print the best expected cut you reach.',
        hint: 'A grid search works: loop gamma over np.linspace(0, 2*pi, 30) and beta over np.linspace(0, pi, 30), keep the best.',
        code: `# Step 3: the hybrid loop -- tune gamma and beta
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

N = 5
EDGES = [(0, 1), (1, 2), (2, 3), (3, 4), (0, 4)]

def cut_value(bitstring):
    bits = [int(c) for c in bitstring[::-1]]
    return sum(1 for i, j in EDGES if bits[i] != bits[j])

def qaoa_circuit(gamma, beta):
    qc = QuantumCircuit(N)
    qc.h(range(N))
    for i, j in EDGES:
        qc.rzz(2 * gamma, i, j)
    for q in range(N):
        qc.rx(2 * beta, q)
    return qc

def expected_cut(gamma, beta):
    probs = Statevector(qaoa_circuit(gamma, beta)).probabilities_dict()
    return sum(p * cut_value(b) for b, p in probs.items())

best_cut, best_angles = 0.0, (0.0, 0.0)
# TODO: grid-search gamma in [0, 2pi] and beta in [0, pi], keep the best
# for gamma in np.linspace(0, 2*np.pi, 30):
#     for beta in np.linspace(0, np.pi, 30):
#         val = expected_cut(gamma, beta)
#         if val > best_cut:
#             best_cut, best_angles = val, (gamma, beta)

print("Best expected cut:", round(best_cut, 3))
print("Best angles (gamma, beta):", tuple(round(a, 3) for a in best_angles))
`,
        solution: `# Step 3: the hybrid loop -- tune gamma and beta
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

N = 5
EDGES = [(0, 1), (1, 2), (2, 3), (3, 4), (0, 4)]

def cut_value(bitstring):
    bits = [int(c) for c in bitstring[::-1]]
    return sum(1 for i, j in EDGES if bits[i] != bits[j])

def qaoa_circuit(gamma, beta):
    qc = QuantumCircuit(N)
    qc.h(range(N))
    for i, j in EDGES:
        qc.rzz(2 * gamma, i, j)
    for q in range(N):
        qc.rx(2 * beta, q)
    return qc

def expected_cut(gamma, beta):
    probs = Statevector(qaoa_circuit(gamma, beta)).probabilities_dict()
    return sum(p * cut_value(b) for b, p in probs.items())

best_cut, best_angles = 0.0, (0.0, 0.0)
for gamma in np.linspace(0, 2 * np.pi, 30):
    for beta in np.linspace(0, np.pi, 30):
        val = expected_cut(gamma, beta)
        if val > best_cut:
            best_cut, best_angles = val, (gamma, beta)

print("Best expected cut:", round(best_cut, 3))
print("Best angles (gamma, beta):", tuple(round(a, 3) for a in best_angles))
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/linspace/.test(code)) return { pass: false, message: 'Grid-search the angles with np.linspace over gamma and beta.' }
          const m = stdout.match(/Best expected cut:\s*([\d.]+)/)
          if (!m || parseFloat(m[1]) < 3) return { pass: false, message: 'The tuned cut should beat 3 for this 5-ring. Widen the search range.' }
          return { pass: true, message: `Tuned to an expected cut of ${m[1]}. Now sample the partition and chart it.` }
        },
      },
      {
        title: 'Sample the partition and chart it',
        goal: 'Run the tuned circuit with measurements, find the most common bitstring (the proposed partition), and plot the histogram.',
        hint: 'Add qc.measure_all(), run on AerSimulator with shots, then plot_histogram(counts).',
        code: `# Step 4: measure the answer and chart it
import numpy as np
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator
from qiskit.visualization import plot_histogram
import matplotlib.pyplot as plt

N = 5
EDGES = [(0, 1), (1, 2), (2, 3), (3, 4), (0, 4)]
GAMMA, BETA = 0.79, 0.39   # good angles from the tuning step

def cut_value(bitstring):
    bits = [int(c) for c in bitstring[::-1]]
    return sum(1 for i, j in EDGES if bits[i] != bits[j])

qc = QuantumCircuit(N)
qc.h(range(N))
for i, j in EDGES:
    qc.rzz(2 * GAMMA, i, j)
for q in range(N):
    qc.rx(2 * BETA, q)
qc.measure_all()

counts = AerSimulator().run(qc, shots=2048).result().get_counts()
best_bits = max(counts, key=counts.get)
print("Most common partition:", best_bits, "-> cuts", cut_value(best_bits), "edges")

# TODO: chart the result
# plot_histogram(counts, title="QAOA Max-Cut outcomes")
`,
        solution: `# Step 4: measure the answer and chart it
import numpy as np
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator
from qiskit.visualization import plot_histogram
import matplotlib.pyplot as plt

N = 5
EDGES = [(0, 1), (1, 2), (2, 3), (3, 4), (0, 4)]
GAMMA, BETA = 0.79, 0.39

def cut_value(bitstring):
    bits = [int(c) for c in bitstring[::-1]]
    return sum(1 for i, j in EDGES if bits[i] != bits[j])

qc = QuantumCircuit(N)
qc.h(range(N))
for i, j in EDGES:
    qc.rzz(2 * GAMMA, i, j)
for q in range(N):
    qc.rx(2 * BETA, q)
qc.measure_all()

counts = AerSimulator().run(qc, shots=2048).result().get_counts()
best_bits = max(counts, key=counts.get)
print("Most common partition:", best_bits, "-> cuts", cut_value(best_bits), "edges")

plot_histogram(counts, title="QAOA Max-Cut outcomes")
`,
        validate: ({ code, stderr, imageCount }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/plot_histogram/.test(code)) return { pass: false, message: 'Call plot_histogram(counts) to draw the outcomes.' }
          if (!imageCount) return { pass: false, message: 'No chart was made. Make sure plot_histogram runs.' }
          return { pass: true, message: 'Project done. You built QAOA from scratch and solved Max-Cut on your graph.' }
        },
      },
    ],
    challenges: [
      'Swap in your own graph (try a 6-node graph with a few extra edges) and confirm the tuned cut still tracks the brute-force Max-Cut.',
      'Add a second layer (p = 2) with its own gamma_2 and beta_2 and check the approximation ratio improves.',
      'Replace the grid search with scipy.optimize.minimize (COBYLA) and compare how many evaluations it needs.',
      'Map a real partitioning problem (split 6 servers to minimize cross-talk) onto a graph and solve it.',
    ],
    expectedOutput:
      'For the 5-node ring the true Max-Cut is 4. A tuned p = 1 circuit reaches an expected cut around 3.0 to 3.5, and the measurement histogram is dominated by bitstrings that cut 4 edges (alternating 0/1 around the ring). Adding layers pushes the approximation ratio closer to 1.',
    paper: {
      cite: 'A Quantum Approximate Optimization Algorithm by Farhi, Goldstone and Gutmann (2014)',
      arxiv: '1411.4028',
    },
}

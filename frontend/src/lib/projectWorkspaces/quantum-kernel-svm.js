// Brief, guided code track and lab wiring for one project workspace.
// One module per project so /projects/:slug downloads only its own brief —
// see ../projectWorkspaces.js for the loader that maps slugs to these files.

export default {
    slug: 'quantum-kernel-svm',
    level: 'intermediate',
    levelLabel: 'Intermediate',
    tag: 'Machine Learning',
    title: 'Quantum Kernel Methods and the Quantum Support Vector Machine',
    summary:
      'Classify data that no straight line can split, using a quantum computer to measure similarity. A feature map loads each classical point x into a quantum state |\\phi(x)\\rangle, and the quantum kernel k(x, y) = |\\langle\\phi(x)|\\phi(y)\\rangle|^2 measures how much two of those states overlap. Feed that kernel matrix to a support vector machine and it can draw curved decision boundaries a classical linear model cannot. You will build the ZZ feature map by hand, engineer the Havlíček "ad hoc" dataset (whose labels come from a parity measurement on the feature state, so the quantum kernel can separate it by construction while a straight line cannot), estimate the kernel from state overlaps, and train an SVM that reaches near-perfect accuracy where the linear baseline is stuck at a coin flip. The Lab lets you flip between a classical and a quantum kernel and watch the decision regions reshape.',
    estimate: '40 to 55 min',
    concepts: ['Feature map', 'Quantum kernel', 'State overlap (fidelity)', 'Support vector machine', 'Kernel trick'],
    objectives: [
      'Encode a point x into a quantum state with the ZZ feature map (Hadamards, single-qubit and entangling Z-rotations), repeated for depth.',
      'Engineer the Havlíček "ad hoc" dataset whose labels come from a parity measurement on the feature state — separable by the quantum kernel but not by a straight line.',
      'Estimate the quantum kernel k(x, y) = |\\langle\\phi(x)|\\phi(y)\\rangle|^2 from the overlap of two feature states.',
      'Fill the kernel matrix, train a least-squares SVM, and beat the linear baseline (near 100% versus a coin flip).',
    ],
    steps: [
      {
        title: 'Load the point into a quantum state',
        body:
          'A feature map sends a classical point to a quantum state |\\phi(x)\\rangle. The ZZ feature map puts every qubit in superposition with a Hadamard, encodes each coordinate with a single-qubit rotation R_Z(2x_i), then entangles the qubits to encode the cross term (\\pi - x_0)(\\pi - x_1). That cross term is the nonlinear ingredient. Repeating the block a few times (here twice) deepens the map so the resulting kernel is expressive enough to be useful.',
      },
      {
        title: 'Engineer a dataset that needs a quantum kernel',
        body:
          'Not every dataset benefits from a quantum kernel. We build one that does: label each point by a parity measurement on its own feature state, v(x) = \\langle\\phi(x)| Z\\!\\otimes\\!Z |\\phi(x)\\rangle, calling it +1 when v is clearly positive and -1 when clearly negative. This is the Havlíček "ad hoc" construction — separable by the quantum kernel by design, yet an ordinary straight-line classifier stays stuck near 50%.',
      },
      {
        title: 'Measure similarity as a state overlap',
        body:
          'The kernel is just how much two feature states overlap: k(x, y) = |\\langle\\phi(x)|\\phi(y)\\rangle|^2. Identical points map to identical states, so k(x, x) = 1. Points that the feature map pushes apart overlap little, so their kernel is small. On real hardware you estimate this overlap by running one circuit and counting how often it returns to |0\\dots 0\\rangle; here we read it straight from the statevector.',
      },
      {
        title: 'Train the SVM on the kernel matrix',
        body:
          'A support vector machine only ever needs the kernel between points, never the raw coordinates — that is the kernel trick. Fill the train-train kernel matrix K, solve for the model in closed form ((K + \\lambda I)\\,\\alpha = y, a least-squares SVM), and classify a new point by the sign of \\sum_i \\alpha_i\\, k(x, x_i). With the quantum kernel the ad hoc data becomes separable and test accuracy jumps from coin-flip to near perfect.',
      },
    ],
    codeTrack: [
      {
        title: 'Build the quantum feature map',
        goal: 'Complete the ZZ feature map: inside the repeated block, after the single-qubit rotations, entangle the qubits and encode the cross term (pi - x0)(pi - x1).',
        hint: 'The entangling block is qc.cx(0, 1); qc.rz(2 * (np.pi - x[0]) * (np.pi - x[1]), 1); qc.cx(0, 1).',
        code: `# Step 1: the quantum feature map
# A feature map loads a classical point x into a quantum state |phi(x)>. The ZZ
# feature map (repeated REPS times): Hadamards make superposition, R_Z(2*x_i)
# encodes each coordinate, and a CX-RZ-CX block encodes the cross term
# (pi - x0)(pi - x1) -- the entangling, nonlinear ingredient a line cannot see.
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

REPS = 2   # repeating the block deepens the map and enriches the kernel

def feature_map(x):
    qc = QuantumCircuit(2)
    for _ in range(REPS):
        qc.h([0, 1])
        qc.rz(2 * x[0], 0)
        qc.rz(2 * x[1], 1)
        # TODO: entangle and encode the cross term (pi - x0)(pi - x1)
        # qc.cx(0, 1)
        # qc.rz(2 * (np.pi - x[0]) * (np.pi - x[1]), 1)
        # qc.cx(0, 1)
    return qc

x = np.array([0.7, 2.1])
qc = feature_map(x)
print(qc.draw())
print("Circuit depth:", qc.depth())
`,
        solution: `# Step 1: the quantum feature map
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

REPS = 2   # repeating the block deepens the map and enriches the kernel

def feature_map(x):
    qc = QuantumCircuit(2)
    for _ in range(REPS):
        qc.h([0, 1])
        qc.rz(2 * x[0], 0)
        qc.rz(2 * x[1], 1)
        qc.cx(0, 1)
        qc.rz(2 * (np.pi - x[0]) * (np.pi - x[1]), 1)
        qc.cx(0, 1)
    return qc

x = np.array([0.7, 2.1])
qc = feature_map(x)
print(qc.draw())
print("Circuit depth:", qc.depth())
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/\.cx\s*\(/.test(code)) return { pass: false, message: 'Add the entangling block: qc.cx(0, 1) before and after the cross-term rotation.' }
          if (!/np\.pi\s*-\s*x/.test(code)) return { pass: false, message: 'Encode the cross term with qc.rz(2 * (np.pi - x[0]) * (np.pi - x[1]), 1).' }
          const m = stdout.match(/Circuit depth:\s*(\d+)/)
          if (!m || Number(m[1]) < 4) return { pass: false, message: 'The feature map should have several layers. Check the entangling block.' }
          return { pass: true, message: 'Feature map built. Every point now becomes an entangled quantum state.' }
        },
      },
      {
        title: 'Engineer a dataset that needs a quantum kernel',
        goal: 'Label points by a parity measurement on their feature state, then confirm a linear least-squares classifier is stuck near 50% on the result.',
        hint: 'Build A = [x0, x1, 1], solve A w = y with np.linalg.lstsq, then accuracy = mean(sign(A_test @ w) == y_test).',
        code: `# Step 2: engineer a dataset that needs a quantum kernel
# We label each point by a PARITY measurement on its feature state:
#   v(x) = <phi(x)| Z(x)Z |phi(x)>      (the ZZ expectation)
# Points with v > +gap are class +1, v < -gap are class -1. This is the Havlicek
# "ad hoc" dataset: separable by the quantum kernel by construction, but a plain
# straight line still cannot do better than a coin flip.
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector, SparsePauliOp

REPS = 2

def feature_map(x):
    qc = QuantumCircuit(2)
    for _ in range(REPS):
        qc.h([0, 1])
        qc.rz(2 * x[0], 0); qc.rz(2 * x[1], 1)
        qc.cx(0, 1); qc.rz(2 * (np.pi - x[0]) * (np.pi - x[1]), 1); qc.cx(0, 1)
    return qc

PARITY = SparsePauliOp.from_list([("ZZ", 1.0)])   # the Z⊗Z observable

def build_dataset():
    rng = np.random.default_rng(123)
    pos, neg = [], []
    while len(pos) < 20 or len(neg) < 20:
        x = rng.uniform(0, 2 * np.pi, size=2)
        v = Statevector(feature_map(x)).expectation_value(PARITY).real
        if v > 0.3 and len(pos) < 20:
            pos.append(x)
        elif v < -0.3 and len(neg) < 20:
            neg.append(x)
    X = np.array(pos + neg); y = np.array([1] * 20 + [-1] * 20)
    p = rng.permutation(len(X))
    return X[p], y[p]

X, y = build_dataset()
Xtr, ytr, Xte, yte = X[:28], y[:28], X[28:], y[28:]

# TODO: fit a LINEAR least-squares classifier and measure its test accuracy.
# A = np.c_[Xtr, np.ones(len(Xtr))]
# w, *_ = np.linalg.lstsq(A, ytr, rcond=None)
# pred = np.sign(np.c_[Xte, np.ones(len(Xte))] @ w)
# acc = np.mean(pred == yte)
acc = 0.0

print("Dataset:", len(Xtr), "train,", len(Xte), "test")
print(f"Linear classifier test accuracy: {acc*100:.0f}%")
`,
        solution: `# Step 2: engineer a dataset that needs a quantum kernel
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector, SparsePauliOp

REPS = 2

def feature_map(x):
    qc = QuantumCircuit(2)
    for _ in range(REPS):
        qc.h([0, 1])
        qc.rz(2 * x[0], 0); qc.rz(2 * x[1], 1)
        qc.cx(0, 1); qc.rz(2 * (np.pi - x[0]) * (np.pi - x[1]), 1); qc.cx(0, 1)
    return qc

PARITY = SparsePauliOp.from_list([("ZZ", 1.0)])

def build_dataset():
    rng = np.random.default_rng(123)
    pos, neg = [], []
    while len(pos) < 20 or len(neg) < 20:
        x = rng.uniform(0, 2 * np.pi, size=2)
        v = Statevector(feature_map(x)).expectation_value(PARITY).real
        if v > 0.3 and len(pos) < 20:
            pos.append(x)
        elif v < -0.3 and len(neg) < 20:
            neg.append(x)
    X = np.array(pos + neg); y = np.array([1] * 20 + [-1] * 20)
    p = rng.permutation(len(X))
    return X[p], y[p]

X, y = build_dataset()
Xtr, ytr, Xte, yte = X[:28], y[:28], X[28:], y[28:]

A = np.c_[Xtr, np.ones(len(Xtr))]
w, *_ = np.linalg.lstsq(A, ytr, rcond=None)
pred = np.sign(np.c_[Xte, np.ones(len(Xte))] @ w)
acc = np.mean(pred == yte)

print("Dataset:", len(Xtr), "train,", len(Xte), "test")
print(f"Linear classifier test accuracy: {acc*100:.0f}%")
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/lstsq/.test(code)) return { pass: false, message: 'Fit the linear model with np.linalg.lstsq and predict with sign(A_test @ w).' }
          const m = stdout.match(/Linear classifier test accuracy:\s*(\d+)%/)
          if (!m) return { pass: false, message: 'Print the linear classifier accuracy so it can be checked.' }
          if (Number(m[1]) > 80) return { pass: false, message: `Accuracy is ${m[1]}% — a straight line should NOT do this well on the ad hoc data. Check the build_dataset labels.` }
          return { pass: true, message: `Linear model is stuck at ${m[1]}%, near a coin flip. A quantum kernel will close that gap.` }
        },
      },
      {
        title: 'The quantum kernel = state overlap',
        goal: 'Return the squared overlap k(x, y) = |<phi(x)|phi(y)>|^2. Identical points should give k = 1.',
        hint: 'Statevector has an .inner method: float(np.abs(sx.inner(sy)) ** 2).',
        code: `# Step 3: the quantum kernel is a state overlap
# The kernel measures how similar two points are AFTER the feature map:
#   k(x, y) = |<phi(x)|phi(y)>|^2
# Identical points map to identical states (k = 1); points the map pushes apart
# overlap little. This one number is all the SVM needs.
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

REPS = 2

def feature_map(x):
    qc = QuantumCircuit(2)
    for _ in range(REPS):
        qc.h([0, 1])
        qc.rz(2 * x[0], 0); qc.rz(2 * x[1], 1)
        qc.cx(0, 1); qc.rz(2 * (np.pi - x[0]) * (np.pi - x[1]), 1); qc.cx(0, 1)
    return qc

def kernel(x, y):
    sx = Statevector(feature_map(x))
    sy = Statevector(feature_map(y))
    # TODO: return the squared overlap |<phi(x)|phi(y)>|^2
    # return float(np.abs(sx.inner(sy)) ** 2)
    return 0.0

a = np.array([0.7, 2.1])
b = np.array([2.5, 1.0])
print("k(a, a) =", round(kernel(a, a), 4), "(identical -> should be 1.0)")
print("k(a, b) =", round(kernel(a, b), 4), "(different -> less than 1)")
`,
        solution: `# Step 3: the quantum kernel is a state overlap
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

REPS = 2

def feature_map(x):
    qc = QuantumCircuit(2)
    for _ in range(REPS):
        qc.h([0, 1])
        qc.rz(2 * x[0], 0); qc.rz(2 * x[1], 1)
        qc.cx(0, 1); qc.rz(2 * (np.pi - x[0]) * (np.pi - x[1]), 1); qc.cx(0, 1)
    return qc

def kernel(x, y):
    sx = Statevector(feature_map(x))
    sy = Statevector(feature_map(y))
    return float(np.abs(sx.inner(sy)) ** 2)

a = np.array([0.7, 2.1])
b = np.array([2.5, 1.0])
print("k(a, a) =", round(kernel(a, a), 4), "(identical -> should be 1.0)")
print("k(a, b) =", round(kernel(a, b), 4), "(different -> less than 1)")
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/inner/.test(code)) return { pass: false, message: 'Use sx.inner(sy) to get the overlap, then square its absolute value.' }
          const m = stdout.match(/k\(a, a\)\s*=\s*([\d.]+)/)
          if (!m || Math.abs(parseFloat(m[1]) - 1) > 0.01) return { pass: false, message: 'k(a, a) should be 1.0. Return |<phi(x)|phi(y)>|^2.' }
          return { pass: true, message: 'A working quantum kernel: identical points overlap perfectly. Now build the full matrix.' }
        },
      },
      {
        title: 'Build the kernel matrix, train, and classify',
        goal: 'Fill the kernel matrices, solve the least-squares SVM, and plot the train kernel matrix. Test accuracy should jump well above the linear baseline.',
        hint: 'Solve (Ktr + 1e-3*I) alpha = ytr with np.linalg.solve, predict sign(Kte @ alpha), then plt.imshow(Ktr).',
        code: `# Step 4: build the kernel matrix, train, and classify
# An SVM only needs the kernel between points, never the raw coordinates -- the
# kernel trick. We fill the train-train matrix K, solve a least-squares SVM in
# closed form ((K + lambda I) alpha = y), classify the test points by the sign
# of sum_i alpha_i k(x_test, x_i), and plot the kernel matrix as a heatmap.
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector, SparsePauliOp
import matplotlib.pyplot as plt

REPS = 2

def feature_map(x):
    qc = QuantumCircuit(2)
    for _ in range(REPS):
        qc.h([0, 1])
        qc.rz(2 * x[0], 0); qc.rz(2 * x[1], 1)
        qc.cx(0, 1); qc.rz(2 * (np.pi - x[0]) * (np.pi - x[1]), 1); qc.cx(0, 1)
    return qc

PARITY = SparsePauliOp.from_list([("ZZ", 1.0)])

def build_dataset():
    rng = np.random.default_rng(123)
    pos, neg = [], []
    while len(pos) < 20 or len(neg) < 20:
        x = rng.uniform(0, 2 * np.pi, size=2)
        v = Statevector(feature_map(x)).expectation_value(PARITY).real
        if v > 0.3 and len(pos) < 20: pos.append(x)
        elif v < -0.3 and len(neg) < 20: neg.append(x)
    X = np.array(pos + neg); y = np.array([1] * 20 + [-1] * 20)
    p = rng.permutation(len(X)); return X[p], y[p]

X, y = build_dataset()
Xtr, ytr, Xte, yte = X[:28], y[:28], X[28:], y[28:]

states_tr = [Statevector(feature_map(x)) for x in Xtr]
states_te = [Statevector(feature_map(x)) for x in Xte]

def kmat(A, B):
    return np.array([[abs(a.inner(b)) ** 2 for b in B] for a in A])

Ktr = kmat(states_tr, states_tr)
Kte = kmat(states_te, states_tr)

# TODO: solve the least-squares SVM and classify the test points
# alpha = np.linalg.solve(Ktr + 1e-3 * np.eye(len(Xtr)), ytr)
# pred = np.sign(Kte @ alpha)
# acc = np.mean(pred == yte)
acc = 0.0
print(f"Quantum-kernel SVM test accuracy: {acc*100:.0f}%")

# TODO: plot the train kernel matrix as a heatmap
# plt.imshow(Ktr, cmap="viridis"); plt.colorbar()
# plt.title("Quantum kernel matrix")
`,
        solution: `# Step 4: build the kernel matrix, train, and classify
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector, SparsePauliOp
import matplotlib.pyplot as plt

REPS = 2

def feature_map(x):
    qc = QuantumCircuit(2)
    for _ in range(REPS):
        qc.h([0, 1])
        qc.rz(2 * x[0], 0); qc.rz(2 * x[1], 1)
        qc.cx(0, 1); qc.rz(2 * (np.pi - x[0]) * (np.pi - x[1]), 1); qc.cx(0, 1)
    return qc

PARITY = SparsePauliOp.from_list([("ZZ", 1.0)])

def build_dataset():
    rng = np.random.default_rng(123)
    pos, neg = [], []
    while len(pos) < 20 or len(neg) < 20:
        x = rng.uniform(0, 2 * np.pi, size=2)
        v = Statevector(feature_map(x)).expectation_value(PARITY).real
        if v > 0.3 and len(pos) < 20: pos.append(x)
        elif v < -0.3 and len(neg) < 20: neg.append(x)
    X = np.array(pos + neg); y = np.array([1] * 20 + [-1] * 20)
    p = rng.permutation(len(X)); return X[p], y[p]

X, y = build_dataset()
Xtr, ytr, Xte, yte = X[:28], y[:28], X[28:], y[28:]

states_tr = [Statevector(feature_map(x)) for x in Xtr]
states_te = [Statevector(feature_map(x)) for x in Xte]

def kmat(A, B):
    return np.array([[abs(a.inner(b)) ** 2 for b in B] for a in A])

Ktr = kmat(states_tr, states_tr)
Kte = kmat(states_te, states_tr)

alpha = np.linalg.solve(Ktr + 1e-3 * np.eye(len(Xtr)), ytr)
pred = np.sign(Kte @ alpha)
acc = np.mean(pred == yte)
print(f"Quantum-kernel SVM test accuracy: {acc*100:.0f}%")

plt.imshow(Ktr, cmap="viridis")
plt.colorbar()
plt.title("Quantum kernel matrix")
`,
        validate: ({ code, stdout, stderr, imageCount }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/np\.linalg\.solve/.test(code)) return { pass: false, message: 'Solve the SVM: np.linalg.solve(Ktr + 1e-3*np.eye(len(Xtr)), ytr).' }
          if (!/imshow/.test(code)) return { pass: false, message: 'Plot the kernel matrix with plt.imshow(Ktr).' }
          if (!imageCount) return { pass: false, message: 'No chart was made. Make sure plt.imshow runs.' }
          const m = stdout.match(/Quantum-kernel SVM test accuracy:\s*(\d+)%/)
          if (!m || Number(m[1]) < 80) return { pass: false, message: `Accuracy is ${m ? m[1] + '%' : 'missing'} — the quantum kernel should reach 90%+ on this data. Check the matrices.` }
          return { pass: true, message: `Project done. The quantum kernel hit ${m[1]}% where the straight line could not.` }
        },
      },
    ],
    challenges: [
      'Estimate the kernel the hardware way: run the overlap circuit (feature_map(x) followed by the inverse of feature_map(y)) with shots and read k from the fraction of all-zeros outcomes. Compare to the exact statevector value.',
      'Change REPS to 1 and watch the advantage vanish — with one layer the ZZ parity is flat, so the engineered labels disappear and accuracy collapses.',
      'Swap the quantum kernel for a classical RBF kernel and compare accuracy and the kernel-matrix structure.',
      'Lower the gap (0.3) when building the dataset so the classes sit closer together, and find where the quantum kernel starts to struggle.',
    ],
    expectedOutput:
      'The linear classifier sits near 50 to 60% on the ad hoc data. The quantum-kernel SVM reaches roughly 90 to 100% on the held-out test set, and the kernel matrix heatmap shows a clear block structure: high overlap (bright) within a class and low overlap (dark) between classes.',
    paper: {
      cite: 'Supervised learning with quantum-enhanced feature spaces by Havlíček et al. (2019)',
      arxiv: '1804.11326',
    },
}

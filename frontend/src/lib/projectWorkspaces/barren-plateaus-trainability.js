// Brief, guided code track and lab wiring for one project workspace.
// One module per project so /projects/:slug downloads only its own brief —
// see ../projectWorkspaces.js for the loader that maps slugs to these files.

export default {
    slug: 'barren-plateaus-trainability',
    level: 'research',
    levelLabel: 'Research',
    tag: 'Trainability',
    title: 'Investigating Barren Plateaus in Variational Circuit Training',
    estimate: '55 to 75 min',
    summary:
      'Variational quantum algorithms only work if their cost landscape has a slope to descend. Barren plateaus are the opposite: for random, deep, hardware-efficient ansätze the cost concentrates so tightly around its mean that the gradient \\partial_\\theta C is exponentially small almost everywhere. McClean et al. proved that for a global observable the variance \\mathrm{Var}[\\partial_\\theta C] decays like 2^{-n} in the number of qubits n, so an optimizer sees a flat, featureless surface and cannot train. You will reproduce this numerically — sampling gradients of random circuits with the exact parameter-shift rule and watching the variance collapse as you grow n — then test the two headline mitigations: switching to a local cost function and using identity-block (small-angle) initialisation. This single phenomenon caps the scalability of nearly every variational QML and optimization model, so understanding exactly when it strikes is essential.',
    concepts: ['Cost-landscape concentration', 'Parameter-shift gradients', 'Gradient variance & 2-designs', 'Global vs local cost functions', 'Identity-block initialisation'],
    objectives: [
      'Build a random hardware-efficient ansatz and compute its cost \\langle\\psi(\\theta)|H|\\psi(\\theta)\\rangle exactly.',
      'Compute a single gradient component \\partial_\\theta C with the parameter-shift rule.',
      'Estimate \\mathrm{Var}[\\partial_\\theta C] over many random circuits and confirm it shrinks with qubit count.',
      'Show the global cost decays like 2^{-n} while a local cost stays trainable, and explain identity-block init as a mitigation.',
    ],
    steps: [
      {
        title: 'Build a random variational circuit',
        body:
          'A hardware-efficient ansatz alternates a layer of single-qubit rotations (each a random Pauli axis with a trainable angle) with a ladder of entangling gates. As the depth grows, a random choice of angles makes the circuit behave like a random unitary — an approximate 2-design. That randomness is exactly what flattens the landscape, so start by building one such circuit and measuring its cost \\langle\\psi(\\theta)|H|\\psi(\\theta)\\rangle for an observable H.',
      },
      {
        title: 'Take a gradient with the parameter-shift rule',
        body:
          'For a gate e^{-i\\theta P/2} the derivative of the cost is exact: \\partial_\\theta C = \\tfrac12[C(\\theta+\\tfrac\\pi2) - C(\\theta-\\tfrac\\pi2)]. No finite differences, no noise from a step size. Pick one parameter, evaluate the cost at the two shifted points, and you have the true gradient component — the quantity whose statistics decide trainability.',
      },
      {
        title: 'Measure the gradient variance',
        body:
          'A single gradient tells you nothing; its distribution does. Sample many random circuits at fixed n, compute the same gradient component in each, and take the variance. On a barren plateau the mean is ~0 and the variance is tiny — the gradients cluster around zero, so a shot-based estimate of the slope is drowned in sampling noise.',
      },
      {
        title: 'Watch it vanish — and mitigate it',
        body:
          'Repeat the variance measurement for a range of qubit counts. With a global observable the variance falls geometrically, ~2^{-n} on a log axis — the barren plateau. Then change one thing at a time: a local observable (acting on a few qubits, with a shallow circuit) keeps the variance polynomially large, and small-angle "identity-block" initialisation starts the circuit near the identity so gradients are non-vanishing. Those are the levers that make variational algorithms scalable.',
      },
    ],
    codeTrack: [
      {
        title: 'Build the ansatz and compute its cost',
        goal: 'Assemble a random hardware-efficient ansatz on n qubits and evaluate the global cost C = \\langle Z^{\\otimes n}\\rangle exactly with a statevector.',
        hint: 'Use random Pauli-rotation gates (rx/ry/rz) per qubit per layer, a CZ ladder between layers, and qiskit.quantum_info.Statevector(qc).expectation_value(Pauli("Z"*n)).',
        code: `# Step 1: a random hardware-efficient ansatz and its cost
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector, Pauli

rng = np.random.default_rng(0)

def ansatz(n, depth, angles, axes):
    qc = QuantumCircuit(n)
    for q in range(n):
        qc.ry(np.pi / 4, q)          # initial spread
    for l in range(depth):
        for q in range(n):
            g = [qc.rx, qc.ry, qc.rz][axes[l][q]]
            g(angles[l][q], q)
        for q in range(n - 1):
            qc.cz(q, q + 1)          # entangling ladder
    return qc

n, depth = 4, 12
axes = rng.integers(0, 3, size=(depth, n))
angles = rng.uniform(0, 2 * np.pi, size=(depth, n))

qc = ansatz(n, depth, angles, axes)

# TODO: global cost = expectation of Z on every qubit
# H = Pauli("Z" * n)
# cost = Statevector(qc).expectation_value(H).real
cost = 0.0

print("qubits:", n, " depth:", depth)
print("global cost <Z^n> =", round(float(cost), 5))
`,
        solution: `# Step 1: a random hardware-efficient ansatz and its cost
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector, Pauli

rng = np.random.default_rng(0)

def ansatz(n, depth, angles, axes):
    qc = QuantumCircuit(n)
    for q in range(n):
        qc.ry(np.pi / 4, q)
    for l in range(depth):
        for q in range(n):
            g = [qc.rx, qc.ry, qc.rz][axes[l][q]]
            g(angles[l][q], q)
        for q in range(n - 1):
            qc.cz(q, q + 1)
    return qc

n, depth = 4, 12
axes = rng.integers(0, 3, size=(depth, n))
angles = rng.uniform(0, 2 * np.pi, size=(depth, n))

qc = ansatz(n, depth, angles, axes)

H = Pauli("Z" * n)
cost = Statevector(qc).expectation_value(H).real

print("qubits:", n, " depth:", depth)
print("global cost <Z^n> =", round(float(cost), 5))
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/expectation_value/.test(code)) return { pass: false, message: 'Compute the cost with Statevector(qc).expectation_value(...).' }
          const m = stdout.match(/global cost[^=]*=\s*(-?[\d.]+)/)
          if (!m) return { pass: false, message: 'Print the global cost <Z^n>.' }
          if (Math.abs(parseFloat(m[1])) > 0.9) return { pass: false, message: 'A random deep circuit should give a small cost near 0, not near ±1. Check the ansatz.' }
          return { pass: true, message: 'Ansatz built and cost measured. Now take its gradient.' }
        },
      },
      {
        title: 'Gradient with the parameter-shift rule',
        goal: 'Compute \\partial C/\\partial\\theta for the first parameter using the exact shift rule dC/d\\theta = \\tfrac12[C(\\theta+\\tfrac\\pi2)-C(\\theta-\\tfrac\\pi2)].',
        hint: 'Copy the angles, add +pi/2 and -pi/2 to angles[0][0], rebuild the circuit each time, and subtract the two costs over 2.',
        code: `# Step 2: exact gradient of one parameter via parameter-shift
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector, Pauli

rng = np.random.default_rng(0)

def ansatz(n, depth, angles, axes):
    qc = QuantumCircuit(n)
    for q in range(n):
        qc.ry(np.pi / 4, q)
    for l in range(depth):
        for q in range(n):
            [qc.rx, qc.ry, qc.rz][axes[l][q]](angles[l][q], q)
        for q in range(n - 1):
            qc.cz(q, q + 1)
    return qc

def cost(n, depth, angles, axes):
    H = Pauli("Z" * n)
    return Statevector(ansatz(n, depth, angles, axes)).expectation_value(H).real

n, depth = 4, 12
axes = rng.integers(0, 3, size=(depth, n))
angles = rng.uniform(0, 2 * np.pi, size=(depth, n))

# TODO: shift the first parameter by +-pi/2 and apply the rule
# plus = angles.copy();  plus[0][0]  += np.pi / 2
# minus = angles.copy(); minus[0][0] -= np.pi / 2
# grad = 0.5 * (cost(n, depth, plus, axes) - cost(n, depth, minus, axes))
grad = 0.0

print("dC/dtheta (first parameter) =", round(float(grad), 6))
`,
        solution: `# Step 2: exact gradient of one parameter via parameter-shift
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector, Pauli

rng = np.random.default_rng(0)

def ansatz(n, depth, angles, axes):
    qc = QuantumCircuit(n)
    for q in range(n):
        qc.ry(np.pi / 4, q)
    for l in range(depth):
        for q in range(n):
            [qc.rx, qc.ry, qc.rz][axes[l][q]](angles[l][q], q)
        for q in range(n - 1):
            qc.cz(q, q + 1)
    return qc

def cost(n, depth, angles, axes):
    H = Pauli("Z" * n)
    return Statevector(ansatz(n, depth, angles, axes)).expectation_value(H).real

n, depth = 4, 12
axes = rng.integers(0, 3, size=(depth, n))
angles = rng.uniform(0, 2 * np.pi, size=(depth, n))

plus = angles.copy();  plus[0][0]  += np.pi / 2
minus = angles.copy(); minus[0][0] -= np.pi / 2
grad = 0.5 * (cost(n, depth, plus, axes) - cost(n, depth, minus, axes))

print("dC/dtheta (first parameter) =", round(float(grad), 6))
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/np\.pi\s*\/\s*2/.test(code) || !/0\.5/.test(code)) return { pass: false, message: 'Use the ±π/2 shifts and the ½ prefactor of the parameter-shift rule.' }
          const m = stdout.match(/dC\/dtheta[^=]*=\s*(-?[\d.eE+-]+)/)
          if (!m) return { pass: false, message: 'Print the gradient dC/dtheta.' }
          return { pass: true, message: 'You have an exact gradient. Now sample its variance.' }
        },
      },
      {
        title: 'Estimate the gradient variance',
        goal: 'Sample the same gradient component over many random circuits at fixed n and report the mean (≈0) and the variance.',
        hint: 'Loop ~150 times: draw fresh axes/angles, compute the shift-rule gradient, collect them, then np.mean and np.var.',
        code: `# Step 3: the statistics of the gradient
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector, Pauli

def ansatz(n, depth, angles, axes):
    qc = QuantumCircuit(n)
    for q in range(n):
        qc.ry(np.pi / 4, q)
    for l in range(depth):
        for q in range(n):
            [qc.rx, qc.ry, qc.rz][axes[l][q]](angles[l][q], q)
        for q in range(n - 1):
            qc.cz(q, q + 1)
    return qc

def cost(n, depth, angles, axes):
    return Statevector(ansatz(n, depth, angles, axes)).expectation_value(Pauli("Z" * n)).real

def grad0(n, depth, rng):
    axes = rng.integers(0, 3, size=(depth, n))
    angles = rng.uniform(0, 2 * np.pi, size=(depth, n))
    plus = angles.copy();  plus[0][0]  += np.pi / 2
    minus = angles.copy(); minus[0][0] -= np.pi / 2
    return 0.5 * (cost(n, depth, plus, axes) - cost(n, depth, minus, axes))

rng = np.random.default_rng(1)
n, depth, samples = 4, 12, 150

# TODO: collect 'samples' gradients and take their variance
# grads = [grad0(n, depth, rng) for _ in range(samples)]
grads = [0.0]

print(f"n={n}  samples={samples}")
print("mean gradient =", round(float(np.mean(grads)), 5))
print("Var[dC/dtheta] =", float(np.var(grads)))
`,
        solution: `# Step 3: the statistics of the gradient
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector, Pauli

def ansatz(n, depth, angles, axes):
    qc = QuantumCircuit(n)
    for q in range(n):
        qc.ry(np.pi / 4, q)
    for l in range(depth):
        for q in range(n):
            [qc.rx, qc.ry, qc.rz][axes[l][q]](angles[l][q], q)
        for q in range(n - 1):
            qc.cz(q, q + 1)
    return qc

def cost(n, depth, angles, axes):
    return Statevector(ansatz(n, depth, angles, axes)).expectation_value(Pauli("Z" * n)).real

def grad0(n, depth, rng):
    axes = rng.integers(0, 3, size=(depth, n))
    angles = rng.uniform(0, 2 * np.pi, size=(depth, n))
    plus = angles.copy();  plus[0][0]  += np.pi / 2
    minus = angles.copy(); minus[0][0] -= np.pi / 2
    return 0.5 * (cost(n, depth, plus, axes) - cost(n, depth, minus, axes))

rng = np.random.default_rng(1)
n, depth, samples = 4, 12, 150

grads = [grad0(n, depth, rng) for _ in range(samples)]

print(f"n={n}  samples={samples}")
print("mean gradient =", round(float(np.mean(grads)), 5))
print("Var[dC/dtheta] =", float(np.var(grads)))
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/np\.var/.test(code)) return { pass: false, message: 'Report the variance with np.var(grads).' }
          const mean = stdout.match(/mean gradient\s*=\s*(-?[\d.eE+-]+)/)
          const varm = stdout.match(/Var\[dC\/dtheta\]\s*=\s*(-?[\d.eE+-]+)/)
          if (!mean || !varm) return { pass: false, message: 'Print both the mean gradient and the variance.' }
          if (Math.abs(parseFloat(mean[1])) > 0.05) return { pass: false, message: 'The mean gradient should be ≈ 0. Increase the sample count if it is noisy.' }
          if (parseFloat(varm[1]) > 0.2) return { pass: false, message: 'The variance should already be small (< 0.2) at n=4. Check the global cost.' }
          return { pass: true, message: 'Variance measured. Now sweep the qubit count to expose the plateau.' }
        },
      },
      {
        title: 'Expose the plateau and compare a local cost',
        goal: 'Sweep n = 2..6 for both a global (Z^n) and a local (Z on qubit 0) cost, then plot log Var[∂C] vs n — the global curve should fall like 2^{-n}.',
        hint: 'Parametrise the observable by cost type, loop n, collect variances, and plt.plot(ns, np.log10(var)) for each cost.',
        code: `# Step 4: variance vs qubits — the barren plateau appears
import numpy as np
import matplotlib.pyplot as plt
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector, Pauli

def ansatz(n, depth, angles, axes):
    qc = QuantumCircuit(n)
    for q in range(n):
        qc.ry(np.pi / 4, q)
    for l in range(depth):
        for q in range(n):
            [qc.rx, qc.ry, qc.rz][axes[l][q]](angles[l][q], q)
        for q in range(n - 1):
            qc.cz(q, q + 1)
    return qc

def observable(n, kind):
    return Pauli("Z" * n) if kind == "global" else Pauli("Z" + "I" * (n - 1))

def grad_var(n, depth, kind, rng, samples=120):
    H = observable(n, kind)
    def cost(a):
        return Statevector(ansatz(n, depth, a, axes)).expectation_value(H).real
    out = []
    for _ in range(samples):
        axes = rng.integers(0, 3, size=(depth, n))
        angles = rng.uniform(0, 2 * np.pi, size=(depth, n))
        p = angles.copy();  p[0][0]  += np.pi / 2
        m = angles.copy();  m[0][0]  -= np.pi / 2
        out.append(0.5 * (cost(p) - cost(m)))
    return np.var(out)

rng = np.random.default_rng(2)
ns, depth = range(2, 7), 12

# TODO: collect variances for both cost types and plot log10(var) vs n
# vg = [grad_var(n, depth, "global", rng) for n in ns]
# vl = [grad_var(n, depth, "local",  rng) for n in ns]
vg, vl = [], []

for n, g in zip(ns, vg):
    print(f"n={n}  global Var={g:.2e}")

# plt.plot(list(ns), np.log10(vg), "o-", label="global cost")
# plt.plot(list(ns), np.log10(vl), "s-", label="local cost")
# plt.xlabel("qubits n"); plt.ylabel("log10 Var[dC/dtheta]")
# plt.legend(); plt.title("Barren plateau: variance vs qubit count")
`,
        solution: `# Step 4: variance vs qubits — the barren plateau appears
import numpy as np
import matplotlib.pyplot as plt
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector, Pauli

def ansatz(n, depth, angles, axes):
    qc = QuantumCircuit(n)
    for q in range(n):
        qc.ry(np.pi / 4, q)
    for l in range(depth):
        for q in range(n):
            [qc.rx, qc.ry, qc.rz][axes[l][q]](angles[l][q], q)
        for q in range(n - 1):
            qc.cz(q, q + 1)
    return qc

def observable(n, kind):
    return Pauli("Z" * n) if kind == "global" else Pauli("Z" + "I" * (n - 1))

def grad_var(n, depth, kind, rng, samples=120):
    H = observable(n, kind)
    def cost(a):
        return Statevector(ansatz(n, depth, a, axes)).expectation_value(H).real
    out = []
    for _ in range(samples):
        axes = rng.integers(0, 3, size=(depth, n))
        angles = rng.uniform(0, 2 * np.pi, size=(depth, n))
        p = angles.copy();  p[0][0]  += np.pi / 2
        m = angles.copy();  m[0][0]  -= np.pi / 2
        out.append(0.5 * (cost(p) - cost(m)))
    return np.var(out)

rng = np.random.default_rng(2)
ns, depth = range(2, 7), 12

vg = [grad_var(n, depth, "global", rng) for n in ns]
vl = [grad_var(n, depth, "local",  rng) for n in ns]

for n, g in zip(ns, vg):
    print(f"n={n}  global Var={g:.2e}")

plt.plot(list(ns), np.log10(vg), "o-", label="global cost")
plt.plot(list(ns), np.log10(vl), "s-", label="local cost")
plt.xlabel("qubits n"); plt.ylabel("log10 Var[dC/dtheta]")
plt.legend(); plt.title("Barren plateau: variance vs qubit count")
`,
        validate: ({ code, stdout, stderr, imageCount }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/plt\.plot/.test(code)) return { pass: false, message: 'Plot log10(variance) vs n with plt.plot.' }
          if (!imageCount) return { pass: false, message: 'No chart was produced. Make sure the plot renders.' }
          const rows = [...stdout.matchAll(/n=(\d)\s+global Var=([\d.eE+-]+)/g)]
          if (rows.length < 3) return { pass: false, message: 'Print the global variance for each n in the sweep.' }
          const first = parseFloat(rows[0][2])
          const last = parseFloat(rows[rows.length - 1][2])
          if (!(last < first * 0.5)) return { pass: false, message: 'The global-cost variance should drop sharply as n grows — that is the barren plateau. Check the observable.' }
          return { pass: true, message: 'Plateau reproduced: global variance decays ~2^-n while the local cost stays flat. Project complete.' }
        },
      },
    ],
    challenges: [
      'Sweep the depth at fixed n: a global cost is barren at almost any depth, but a local cost only becomes barren once the circuit is deep — find the crossover.',
      'Add small-angle "identity-block" initialisation (angles ~ N(0, 0.1)) and show the gradient variance no longer collapses with n.',
      'Replace the CZ ladder with an all-to-all entangler and check whether the plateau appears at shallower depth (faster approach to a 2-design).',
      'Estimate how many measurement shots you would need to resolve the gradient sign at n = 8 for the global cost — this is why plateaus are fatal in practice.',
    ],
    expectedOutput:
      'Step 1 gives a small global cost near 0 for a random deep circuit. Step 2 returns an exact parameter-shift gradient. Step 3 reports a mean gradient ≈ 0 with a small variance at n = 4. Step 4 prints a global-cost variance that falls sharply with n and a chart where the global curve drops roughly linearly on a log axis (≈ 2^{-n}) while the local-cost curve stays nearly flat. In the Lab, choosing the global cost with random init traces the dashed 2^{-n} reference almost exactly, and switching to a local cost or identity-block init lifts the curve back into the trainable region.',
    paper: {
      cite: 'Barren plateaus in quantum neural network training landscapes by McClean, Boixo, Smelyanskiy, Babbush & Neven (2018)',
      arxiv: '1803.11173',
    },
}

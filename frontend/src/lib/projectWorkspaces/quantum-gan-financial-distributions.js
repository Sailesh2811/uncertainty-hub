// Brief, guided code track and lab wiring for one project workspace.
// One module per project so /projects/:slug downloads only its own brief —
// see ../projectWorkspaces.js for the loader that maps slugs to these files.

export default {
    slug: 'quantum-gan-financial-distributions',
    level: 'advanced',
    levelLabel: 'Advanced',
    tag: 'Generative QML',
    title: 'Quantum GAN for Loading and Generating Financial Distributions',
    estimate: '50 to 70 min',
    summary:
      'Quantum Monte-Carlo pricing has a hidden bottleneck: before you can compute anything, you must load a probability distribution into a quantum state, and doing that with rotations costs as many gates as there are outcomes. A quantum GAN (qGAN) learns that state instead. A parameterized generator circuit proposes a distribution over price bins; a classical discriminator tries to tell the real distribution from the generated one; and training them adversarially drives the generator to reproduce the target with a shallow, trainable circuit. You will build the generator, the discriminator, the min-max training loop, and then use the trained circuit to price a simple option, the exact place a qGAN plugs into quantum finance.',
    concepts: ['Parameterized ansatz', 'Amplitude/probability encoding', 'Adversarial training', 'Generator vs discriminator', 'State preparation'],
    objectives: [
      'Build a parameterized generator circuit (RY layers + entangling CZ gates) and read out the distribution it produces.',
      'Build a discriminator that scores each bin and show it can initially tell the real distribution from the generated one.',
      'Run the adversarial min-max loop and watch the total-variation distance between generator and target collapse.',
      'Use the trained generator as a state-preparation circuit to estimate an expected value / option payoff.',
    ],
    steps: [
      {
        title: 'Propose a distribution with a quantum generator',
        body:
          'Encode 8 price bins in 3 qubits. The generator is a shallow ansatz: a layer of RY rotations (one tunable angle per qubit) followed by a ring of CZ entanglers, repeated a few times. Whatever angles it holds, the squared amplitudes |\\langle x|G(\\theta)|0\\rangle|^{2} are a normalized probability distribution. Untrained, it looks nothing like the target log-normal, that gap is what training closes.',
      },
      {
        title: 'Judge it with a discriminator',
        body:
          'The discriminator assigns each bin a score D(x) = \\sigma(w_x) in (0, 1): its guess that a sample from that bin is real. Nudging the weights up where the real distribution has more mass and down where the generator does makes D(real) rise and D(generated) fall, so it learns to separate the two. That separation is the training signal the generator will try to erase.',
      },
      {
        title: 'Train them against each other',
        body:
          'Now alternate. The discriminator sharpens its verdict; then the generator shifts its angles to put probability where D is high (where the target has more mass than the generator does). Round after round the generated bars slide toward the target and the total-variation distance falls toward zero. When the discriminator can no longer beat a coin flip, the generator has learned the distribution.',
      },
      {
        title: 'Price with the loaded distribution',
        body:
          'The trained generator is a compact circuit that prepares the target distribution on demand, the state-preparation step quantum Monte-Carlo needs. Map each bin to a price, and the expectation \\sum_x p(x)\\,\\text{payoff}(x) estimated from the generator matches the true value. That is a European option priced from a quantum-loaded distribution.',
      },
    ],
    codeTrack: [
      {
        title: 'Build the quantum generator',
        goal: 'Fill in the generator ansatz (RY rotations + ring of CZ gates) and print how far its untrained output sits from the target. The initial distance should be large.',
        hint: 'In each layer, loop qc.ry(params[p], q) over the qubits; between layers add qc.cz(q, (q+1) % N) to entangle them.',
        code: `# Step 1: a parameterized generator proposes a distribution over 8 price bins
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

N = 3                 # qubits -> 2**3 = 8 bins
DIM = 2 ** N

def target_distribution():
    x = np.arange(DIM)   # discretized log-normal: right-skewed, like asset prices
    v = np.exp(-((np.log(x + 1) - 1.0) ** 2) / (2 * 0.5 ** 2)) / (x + 1)
    return v / v.sum()

def generator_probs(params, layers):
    qc = QuantumCircuit(N)
    p = 0
    for l in range(layers + 1):
        # TODO: apply an RY rotation params[p] to every qubit (increment p each time)
        # for q in range(N):
        #     qc.ry(params[p], q); p += 1
        if l < layers:
            pass
            # TODO: entangle with a ring of CZ gates
            # for q in range(N):
            #     qc.cz(q, (q + 1) % N)
    return np.abs(Statevector(qc).data) ** 2

layers = 2
rng = np.random.default_rng(0)
theta = rng.normal(0, 0.3, N * (layers + 1))

pr = target_distribution()
pg = generator_probs(theta, layers)
tv = 0.5 * np.abs(pr - pg).sum()
print("Target   :", np.round(pr, 3))
print("Generator:", np.round(pg, 3))
print(f"Generator sums to {pg.sum():.3f}")
print(f"Initial TV distance = {tv:.3f}")
`,
        solution: `# Step 1: a parameterized generator proposes a distribution over 8 price bins
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

N = 3                 # qubits -> 2**3 = 8 bins
DIM = 2 ** N

def target_distribution():
    x = np.arange(DIM)   # discretized log-normal: right-skewed, like asset prices
    v = np.exp(-((np.log(x + 1) - 1.0) ** 2) / (2 * 0.5 ** 2)) / (x + 1)
    return v / v.sum()

def generator_probs(params, layers):
    qc = QuantumCircuit(N)
    p = 0
    for l in range(layers + 1):
        for q in range(N):
            qc.ry(params[p], q); p += 1
        if l < layers:
            for q in range(N):
                qc.cz(q, (q + 1) % N)
    return np.abs(Statevector(qc).data) ** 2

layers = 2
rng = np.random.default_rng(0)
theta = rng.normal(0, 0.3, N * (layers + 1))

pr = target_distribution()
pg = generator_probs(theta, layers)
tv = 0.5 * np.abs(pr - pg).sum()
print("Target   :", np.round(pr, 3))
print("Generator:", np.round(pg, 3))
print(f"Generator sums to {pg.sum():.3f}")
print(f"Initial TV distance = {tv:.3f}")
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/\.ry\s*\(/.test(code) || !/\.cz\s*\(/.test(code)) {
            return { pass: false, message: 'Add the RY rotations and the ring of CZ gates to the ansatz.' }
          }
          const sum = stdout.match(/sums to\s*([\d.]+)/)
          if (!sum || Math.abs(parseFloat(sum[1]) - 1) > 0.02) return { pass: false, message: 'The generator output must be a probability distribution (sum to 1).' }
          const m = stdout.match(/Initial TV distance\s*=\s*([\d.]+)/)
          if (!m || parseFloat(m[1]) < 0.1) return { pass: false, message: 'The untrained generator should be far from the target (TV > 0.1).' }
          return { pass: true, message: `Generator built. It starts ${m[1]} away from the target — now train it down.` }
        },
      },
      {
        title: 'Train the discriminator to spot fakes',
        goal: 'Update the discriminator weights so D scores the real distribution higher than the generated one. Print both averages — D(real) should clearly exceed D(gen).',
        hint: 'Gradient ascent: w[x] += lr * (pr[x]*(1 - D[x]) - pg[x]*D[x]) for each bin, with D = sigmoid(w).',
        code: `# Step 2: a discriminator learns to tell real bins from generated ones
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

N = 3; DIM = 2 ** N
def target_distribution():
    x = np.arange(DIM)
    v = np.exp(-((np.log(x + 1) - 1.0) ** 2) / (2 * 0.5 ** 2)) / (x + 1)
    return v / v.sum()
def generator_probs(params, layers):
    qc = QuantumCircuit(N); p = 0
    for l in range(layers + 1):
        for q in range(N): qc.ry(params[p], q); p += 1
        if l < layers:
            for q in range(N): qc.cz(q, (q + 1) % N)
    return np.abs(Statevector(qc).data) ** 2
def sigmoid(z): return 1 / (1 + np.exp(-z))

layers = 2
theta = np.random.default_rng(0).normal(0, 0.3, N * (layers + 1))
pr = target_distribution()
pg = generator_probs(theta, layers)

w = np.zeros(DIM)          # discriminator log-odds per bin, D(x) = sigmoid(w[x])
for _ in range(40):
    D = sigmoid(w)
    # TODO: push D up where the target has mass, down where the generator has mass
    # w += 0.5 * (pr * (1 - D) - pg * D)

D = sigmoid(w)
d_real = (pr * D).sum()    # average score the discriminator gives real samples
d_gen = (pg * D).sum()     # ... and generated samples
print(f"mean D(real) = {d_real:.3f}")
print(f"mean D(gen)  = {d_gen:.3f}")
print("Discriminator separates real from fake" if d_real > d_gen + 0.1 else "Not separating yet")
`,
        solution: `# Step 2: a discriminator learns to tell real bins from generated ones
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

N = 3; DIM = 2 ** N
def target_distribution():
    x = np.arange(DIM)
    v = np.exp(-((np.log(x + 1) - 1.0) ** 2) / (2 * 0.5 ** 2)) / (x + 1)
    return v / v.sum()
def generator_probs(params, layers):
    qc = QuantumCircuit(N); p = 0
    for l in range(layers + 1):
        for q in range(N): qc.ry(params[p], q); p += 1
        if l < layers:
            for q in range(N): qc.cz(q, (q + 1) % N)
    return np.abs(Statevector(qc).data) ** 2
def sigmoid(z): return 1 / (1 + np.exp(-z))

layers = 2
theta = np.random.default_rng(0).normal(0, 0.3, N * (layers + 1))
pr = target_distribution()
pg = generator_probs(theta, layers)

w = np.zeros(DIM)          # discriminator log-odds per bin, D(x) = sigmoid(w[x])
for _ in range(40):
    D = sigmoid(w)
    w += 0.5 * (pr * (1 - D) - pg * D)

D = sigmoid(w)
d_real = (pr * D).sum()    # average score the discriminator gives real samples
d_gen = (pg * D).sum()     # ... and generated samples
print(f"mean D(real) = {d_real:.3f}")
print(f"mean D(gen)  = {d_gen:.3f}")
print("Discriminator separates real from fake" if d_real > d_gen + 0.1 else "Not separating yet")
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/w\s*\+=/.test(code)) return { pass: false, message: 'Add the discriminator weight update inside the loop.' }
          const r = stdout.match(/mean D\(real\)\s*=\s*([\d.]+)/)
          const g = stdout.match(/mean D\(gen\)\s*=\s*([\d.]+)/)
          if (!r || !g) return { pass: false, message: 'Print mean D(real) and mean D(gen).' }
          if (parseFloat(r[1]) <= parseFloat(g[1]) + 0.1) return { pass: false, message: 'D(real) should clearly exceed D(gen). Check the update sign.' }
          return { pass: true, message: `The discriminator tells them apart (${r[1]} vs ${g[1]}). Now make the generator fight back.` }
        },
      },
      {
        title: 'Run the adversarial game',
        goal: 'Complete the min-max loop: discriminator step, then a generator gradient step. Train until the total-variation distance drops below 0.08, and plot the result.',
        hint: 'Estimate dL_G/dtheta by finite differences (perturb each angle by eps, recompute -sum(pg*log D)), then theta -= lr * grad.',
        code: `# Step 3: adversarial training drives the generator onto the target
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector
import matplotlib.pyplot as plt

N = 3; DIM = 2 ** N
def target_distribution():
    x = np.arange(DIM)
    v = np.exp(-((np.log(x + 1) - 1.0) ** 2) / (2 * 0.5 ** 2)) / (x + 1)
    return v / v.sum()
def generator_probs(params, layers):
    qc = QuantumCircuit(N); p = 0
    for l in range(layers + 1):
        for q in range(N): qc.ry(params[p], q); p += 1
        if l < layers:
            for q in range(N): qc.cz(q, (q + 1) % N)
    return np.abs(Statevector(qc).data) ** 2
def sigmoid(z): return 1 / (1 + np.exp(-z))

layers = 2
npar = N * (layers + 1)
theta = np.random.default_rng(0).normal(0, 0.3, npar)
w = np.zeros(DIM)
pr = target_distribution()
tv = lambda pg: 0.5 * np.abs(pr - pg).sum()

for epoch in range(300):
    pg = generator_probs(theta, layers)
    # discriminator step
    for _ in range(2):
        D = sigmoid(w); w += 0.5 * (pr * (1 - D) - pg * D)
    D = sigmoid(w); logD = np.log(D + 1e-9)
    base = -(pg * logD).sum()
    grad = np.zeros(npar); eps = 1e-3
    # TODO: finite-difference gradient of the generator loss, then descend
    # for i in range(npar):
    #     t2 = theta.copy(); t2[i] += eps
    #     grad[i] = (-(generator_probs(t2, layers) * logD).sum() - base) / eps
    # theta -= 0.5 * grad

pg = generator_probs(theta, layers)
print(f"Final TV distance = {tv(pg):.4f}")

x = np.arange(DIM)
plt.bar(x - 0.2, pr, width=0.4, label="target", color="#A8A49C")
plt.bar(x + 0.2, pg, width=0.4, label="generator", color="#9CB57F")
plt.legend(); plt.title("qGAN: generated vs target distribution")
`,
        solution: `# Step 3: adversarial training drives the generator onto the target
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector
import matplotlib.pyplot as plt

N = 3; DIM = 2 ** N
def target_distribution():
    x = np.arange(DIM)
    v = np.exp(-((np.log(x + 1) - 1.0) ** 2) / (2 * 0.5 ** 2)) / (x + 1)
    return v / v.sum()
def generator_probs(params, layers):
    qc = QuantumCircuit(N); p = 0
    for l in range(layers + 1):
        for q in range(N): qc.ry(params[p], q); p += 1
        if l < layers:
            for q in range(N): qc.cz(q, (q + 1) % N)
    return np.abs(Statevector(qc).data) ** 2
def sigmoid(z): return 1 / (1 + np.exp(-z))

layers = 2
npar = N * (layers + 1)
theta = np.random.default_rng(0).normal(0, 0.3, npar)
w = np.zeros(DIM)
pr = target_distribution()
tv = lambda pg: 0.5 * np.abs(pr - pg).sum()

for epoch in range(300):
    pg = generator_probs(theta, layers)
    # discriminator step
    for _ in range(2):
        D = sigmoid(w); w += 0.5 * (pr * (1 - D) - pg * D)
    D = sigmoid(w); logD = np.log(D + 1e-9)
    base = -(pg * logD).sum()
    grad = np.zeros(npar); eps = 1e-3
    for i in range(npar):
        t2 = theta.copy(); t2[i] += eps
        grad[i] = (-(generator_probs(t2, layers) * logD).sum() - base) / eps
    theta -= 0.5 * grad

pg = generator_probs(theta, layers)
print(f"Final TV distance = {tv(pg):.4f}")

x = np.arange(DIM)
plt.bar(x - 0.2, pr, width=0.4, label="target", color="#A8A49C")
plt.bar(x + 0.2, pg, width=0.4, label="generator", color="#9CB57F")
plt.legend(); plt.title("qGAN: generated vs target distribution")
`,
        validate: ({ code, stdout, stderr, imageCount }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/theta\s*-=/.test(code)) return { pass: false, message: 'Add the generator gradient descent step: theta -= 0.5 * grad.' }
          const m = stdout.match(/Final TV distance\s*=\s*([\d.]+)/)
          if (!m) return { pass: false, message: 'Print the final TV distance.' }
          if (parseFloat(m[1]) > 0.08) return { pass: false, message: `TV is still ${m[1]}. Let it train — the generator update must run every epoch.` }
          if (!imageCount) return { pass: false, message: 'Plot the generated vs target distribution.' }
          return { pass: true, message: `Converged to TV = ${m[1]}. The generator learned the distribution — now put it to work.` }
        },
      },
      {
        title: 'Price an option with the loaded distribution',
        goal: 'Map each bin to a price and estimate an expected value / option payoff from the trained generator. It should match the target within a cent or two, and plot it.',
        hint: 'prices = 100 + 20*arange(DIM); expected value = sum(p * prices); call payoff = maximum(prices - K, 0).',
        code: `# Step 4: use the trained generator as a state-preparation circuit for pricing
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector
import matplotlib.pyplot as plt

N = 3; DIM = 2 ** N
def target_distribution():
    x = np.arange(DIM)
    v = np.exp(-((np.log(x + 1) - 1.0) ** 2) / (2 * 0.5 ** 2)) / (x + 1)
    return v / v.sum()
def generator_probs(params, layers):
    qc = QuantumCircuit(N); p = 0
    for l in range(layers + 1):
        for q in range(N): qc.ry(params[p], q); p += 1
        if l < layers:
            for q in range(N): qc.cz(q, (q + 1) % N)
    return np.abs(Statevector(qc).data) ** 2
def sigmoid(z): return 1 / (1 + np.exp(-z))

# --- quickly retrain the generator (same loop as step 3) ---
layers = 2; npar = N * (layers + 1)
theta = np.random.default_rng(0).normal(0, 0.3, npar); w = np.zeros(DIM)
pr = target_distribution()
for _ in range(300):
    pg = generator_probs(theta, layers)
    for _ in range(2):
        D = sigmoid(w); w += 0.5 * (pr * (1 - D) - pg * D)
    D = sigmoid(w); logD = np.log(D + 1e-9); base = -(pg * logD).sum()
    grad = np.zeros(npar)
    for i in range(npar):
        t2 = theta.copy(); t2[i] += 1e-3
        grad[i] = (-(generator_probs(t2, layers) * logD).sum() - base) / 1e-3
    theta -= 0.5 * grad
pg = generator_probs(theta, layers)

prices = 100 + 20 * np.arange(DIM)   # each bin -> an asset price
STRIKE = 150

# TODO: expected price and expected call payoff under the GENERATED distribution
# e_price = (pg * prices).sum()
# payoff = np.maximum(prices - STRIKE, 0)
# e_option = (pg * payoff).sum()
e_price = 0.0
e_option = 0.0

print(f"Expected price  target={(pr*prices).sum():.2f}  generated={e_price:.2f}")
print(f"Call payoff (K={STRIKE})  target={(pr*np.maximum(prices-STRIKE,0)).sum():.2f}  generated={e_option:.2f}")

plt.bar(prices, pg, width=14, color="#9CB57F")
plt.axvline(STRIKE, color="#CE8C79", linestyle="--", label=f"strike {STRIKE}")
plt.legend(); plt.title("Quantum-loaded price distribution")
`,
        solution: `# Step 4: use the trained generator as a state-preparation circuit for pricing
import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector
import matplotlib.pyplot as plt

N = 3; DIM = 2 ** N
def target_distribution():
    x = np.arange(DIM)
    v = np.exp(-((np.log(x + 1) - 1.0) ** 2) / (2 * 0.5 ** 2)) / (x + 1)
    return v / v.sum()
def generator_probs(params, layers):
    qc = QuantumCircuit(N); p = 0
    for l in range(layers + 1):
        for q in range(N): qc.ry(params[p], q); p += 1
        if l < layers:
            for q in range(N): qc.cz(q, (q + 1) % N)
    return np.abs(Statevector(qc).data) ** 2
def sigmoid(z): return 1 / (1 + np.exp(-z))

# --- quickly retrain the generator (same loop as step 3) ---
layers = 2; npar = N * (layers + 1)
theta = np.random.default_rng(0).normal(0, 0.3, npar); w = np.zeros(DIM)
pr = target_distribution()
for _ in range(300):
    pg = generator_probs(theta, layers)
    for _ in range(2):
        D = sigmoid(w); w += 0.5 * (pr * (1 - D) - pg * D)
    D = sigmoid(w); logD = np.log(D + 1e-9); base = -(pg * logD).sum()
    grad = np.zeros(npar)
    for i in range(npar):
        t2 = theta.copy(); t2[i] += 1e-3
        grad[i] = (-(generator_probs(t2, layers) * logD).sum() - base) / 1e-3
    theta -= 0.5 * grad
pg = generator_probs(theta, layers)

prices = 100 + 20 * np.arange(DIM)   # each bin -> an asset price
STRIKE = 150

e_price = (pg * prices).sum()
payoff = np.maximum(prices - STRIKE, 0)
e_option = (pg * payoff).sum()

print(f"Expected price  target={(pr*prices).sum():.2f}  generated={e_price:.2f}")
print(f"Call payoff (K={STRIKE})  target={(pr*np.maximum(prices-STRIKE,0)).sum():.2f}  generated={e_option:.2f}")

plt.bar(prices, pg, width=14, color="#9CB57F")
plt.axvline(STRIKE, color="#CE8C79", linestyle="--", label=f"strike {STRIKE}")
plt.legend(); plt.title("Quantum-loaded price distribution")
`,
        validate: ({ code, stdout, stderr, imageCount }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/np\.maximum/.test(code)) return { pass: false, message: 'Compute the call payoff with np.maximum(prices - STRIKE, 0).' }
          const m = stdout.match(/Expected price\s*target=([\d.]+)\s*generated=([\d.]+)/)
          if (!m) return { pass: false, message: 'Print the expected price for target and generated.' }
          if (Math.abs(parseFloat(m[1]) - parseFloat(m[2])) > 3) return { pass: false, message: 'The generated expected price should match the target. Make sure e_price uses pg and prices.' }
          if (!imageCount) return { pass: false, message: 'Plot the quantum-loaded price distribution.' }
          return { pass: true, message: 'Project done. You loaded a financial distribution with a trained quantum circuit and priced an option from it.' }
        },
      },
    ],
    challenges: [
      'Switch the target to a bimodal (two-regime) distribution and see whether 1 ansatz layer can fit it, or whether you need more depth.',
      'Track the discriminator and generator losses separately and plot them — can you spot the adversarial back-and-forth?',
      'Scale to 4 qubits (16 bins) and measure how the parameter count and training time grow.',
      'Replace the finite-difference gradient with the parameter-shift rule and confirm you get the same result with exact gradients.',
    ],
    expectedOutput:
      'Step 1: the untrained generator is far from the target (TV well above 0.1). Step 2: the discriminator scores the real distribution clearly higher than the generated one. Step 3: adversarial training drives the TV distance below 0.01 and the two bar charts overlap. Step 4: the expected price and option payoff from the generated distribution match the target to within a cent. In the Lab, pressing Train animates the generator bars sliding onto the target while the discriminator curve flattens toward 0.5.',
    paper: {
      cite: 'Quantum Generative Adversarial Networks for Learning and Loading Random Distributions by Zoufal, Lucchi & Woerner (2019)',
      arxiv: '1904.00043',
    },
}

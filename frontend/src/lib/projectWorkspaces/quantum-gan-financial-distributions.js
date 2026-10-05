// Brief, guided code track and lab wiring for one project workspace.
// One module per project so /projects/:slug downloads only its own brief;
// see ../projectWorkspaces.js for the loader that maps slugs to these files.
//
// Convention shared with the Lab (components/projects/QGANLab.jsx) and
// lib/quantum/qgan.js: bin x = b0 + 2 b1 + 4 b2 with qubit q holding bit q
// (Qiskit order); the generator is (L + 1) columns of RY(theta[p]) on qubits
// 0, 1, 2 with cz(0,1) cz(1,2) cz(2,0) between columns; the discriminator
// keeps one logit per bin and takes two ascent steps of 0.5 per epoch; the
// generator takes one descent step of 0.5 on -sum p log D with the
// parameter-shift gradient. Bins are prices 100 + 20x; the payoff is loaded on
// ancilla qubit 3; the Grover iterate is Q = A S0 A^dag S_chi.

// The checks read numbers from stdout only: every starter function returns a
// placeholder, so the script runs and the check can name what is missing.
const num = (stdout, re) => { const m = stdout.match(re); return m ? parseFloat(m[1]) : null }
const near = (a, b, tol) => a !== null && Math.abs(a - b) <= tol

const HEADER = `import numpy as np

N = 3                 # qubits; bin x = b0 + 2*b1 + 4*b2, qubit q holds bit q (Qiskit order)
DIM = 2 ** N
LAYERS = 2
PRICES = 100 + 20 * np.arange(DIM)

def target_distribution():
    """A log-normal density on the 8 bins: right-skewed, like asset prices."""
    x = np.arange(DIM)
    v = np.exp(-((np.log(x + 1) - 1.0) ** 2) / (2 * 0.5 ** 2)) / (x + 1)
    return v / v.sum()

def tv(p, q):
    """Total-variation distance: half the summed absolute difference."""
    return 0.5 * np.abs(p - q).sum()`

const GATES = `def apply_ry(psi, q, t):
    """RY(t) on qubit q of a real state vector (any length)."""
    c, s = np.cos(t / 2), np.sin(t / 2)
    idx = np.arange(len(psi))
    i = idx[(idx >> q) & 1 == 0]
    j = i | (1 << q)
    out = psi.copy()
    out[i] = c * psi[i] - s * psi[j]
    out[j] = s * psi[i] + c * psi[j]
    return out

def apply_cz(psi, a, b):
    """CZ on qubits a and b: a minus sign where both bits are 1."""
    idx = np.arange(len(psi))
    return psi * np.where(((idx >> a) & 1) & ((idx >> b) & 1), -1.0, 1.0)`

const GENERATOR = `def generator_amps(theta, layers=LAYERS, psi=None):
    """(layers + 1) columns of RY(theta[p]) on qubits 0, 1, 2, p counting up, with
    cz(0,1) cz(1,2) cz(2,0) between columns. Starts from |000> unless psi is given;
    psi may be longer than 8 (extra qubits are left alone)."""
    if psi is None:
        psi = np.zeros(DIM)
        psi[0] = 1.0
    p = 0
    for l in range(layers + 1):
        for q in range(N):
            psi = apply_ry(psi, q, theta[p])
            p += 1
        if l < layers:
            for q in range(N):
                psi = apply_cz(psi, q, (q + 1) % N)
    return psi

def generator_probs(theta, layers=LAYERS):
    return generator_amps(theta, layers) ** 2`

const SHIFT = `def shift_grad(theta, f, layers=LAYERS, probs=generator_probs):
    """Exact gradient of sum_x p_theta(x) f(x) by the parameter-shift rule: for
    each angle, half the difference of the expectation at theta_i + pi/2 and
    theta_i - pi/2."""
    g = np.zeros(len(theta))
    for i in range(len(theta)):
        up, dn = theta.copy(), theta.copy()
        up[i] += np.pi / 2
        dn[i] -= np.pi / 2
        g[i] = 0.5 * (probs(up, layers) @ f - probs(dn, layers) @ f)
    return g`

const TRAIN = `def sigmoid(z):
    return 1 / (1 + np.exp(-z))

def discriminator_step(w, pr, pg):
    """Two ascent steps of 0.5 on sum pr log D + sum pg log(1 - D), D = sigmoid(w)."""
    for _ in range(2):
        D = sigmoid(w)
        w = w + 0.5 * (pr * (1 - D) - pg * D)
    return w

def train(pr, theta, layers=LAYERS, epochs=300, probs=generator_probs):
    """The adversarial loop. Each epoch: read the generator, step the
    discriminator, then one descent step of 0.5 on L = -sum pg log D using the
    parameter-shift gradient. Returns theta, w, the TV history and the number
    of circuits run."""
    theta = theta.copy()
    w = np.zeros(DIM)
    history, circuits = [], 0
    for _ in range(epochs):
        pg = probs(theta, layers)
        w = discriminator_step(w, pr, pg)
        f = -np.log(sigmoid(w) + 1e-9)
        theta = theta - 0.5 * shift_grad(theta, f, layers, probs)
        circuits += 1 + 2 * len(theta)
        history.append(tv(pr, generator_probs(theta, layers)))
    return theta, w, history, circuits`

const START = `theta0 = np.random.default_rng(0).normal(0, 0.3, N * (LAYERS + 1))`

const STEP1_MAIN = `${START}
pr = target_distribution()
pg = generator_probs(theta0)

from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector
qc = QuantumCircuit(N)
p = 0
for l in range(LAYERS + 1):
    for q in range(N):
        qc.ry(theta0[p], q)
        p += 1
    if l < LAYERS:
        for q in range(N):
            qc.cz(q, (q + 1) % N)
gap = np.abs(Statevector(qc).probabilities() - pg).max()
print(f"Generator sums to {pg.sum():.6f}, largest gap to Qiskit {gap:.1e}")
print("Target   :", np.round(pr, 3))
print("Generator:", np.round(pg, 3))
print(f"Initial TV distance = {tv(pr, pg):.4f}")

f = np.array([0.3, -1.0, 2.0, 0.5, 0.0, 1.0, -0.4, 0.8])
g = shift_grad(theta0, f)
E = lambda t: generator_probs(t) @ f
fd = np.array([(E(theta0 + 1e-6 * np.eye(len(theta0))[i]) - E(theta0 - 1e-6 * np.eye(len(theta0))[i])) / 2e-6
               for i in range(len(theta0))])
print("Gradient:", np.round(g, 5))
print(f"Parameter shift vs finite difference: largest gap {np.abs(g - fd).max():.1e}")`

const STEP2_MAIN = `${START}
pr = target_distribution()
theta, w, history, circuits = train(pr, theta0)
for e in (1, 100, 200, 300):
    print(f"epoch {e:3d}: TV {history[e - 1]:.4f}")
D = sigmoid(w)
print(f"D ranges from {D.min():.3f} to {D.max():.3f}; circuits run {circuits}")

def normal_distribution():
    x = np.arange(DIM)
    v = np.exp(-((x - 3.5) ** 2) / (2 * 1.1 ** 2))
    return v / v.sum()

for layers in (1, 2):
    t0 = np.random.default_rng(0).normal(0, 0.3, N * (layers + 1))
    print(f"normal target, {layers} layer(s): final TV {train(normal_distribution(), t0, layers)[2][-1]:.4f}")`

const SAMPLED = `def sampled_probs(theta, layers=LAYERS, shots=256, rng=None):
    """What hardware returns: a histogram of shots measurements of the generator."""
    return rng.multinomial(shots, generator_probs(theta, layers)) / shots`

const STEP3_MAIN = `${START}
pr = target_distribution()
_, _, exact_hist, circuits = train(pr, theta0)
print(f"exact      : final TV {exact_hist[-1]:.4f}   circuits {circuits}")
for shots in (4096, 1024, 256, 64):
    rng = np.random.default_rng(1)
    probs = lambda t, l: sampled_probs(t, l, shots, rng)
    _, _, hist, circuits = train(pr, theta0, probs=probs)
    print(f"{shots:4d} shots : final TV {hist[-1]:.4f}   circuits {circuits}   shots spent {circuits * shots:,}")`

const LOADER = `def grover_rudolph_angles(p):
    """Angles that load p exactly, most significant qubit first. Level k holds
    2^k angles, one per value of the k bits already fixed: the bin range for
    that prefix splits in half, and theta = 2 arccos sqrt(P(lower half | prefix))."""
    n = int(np.log2(len(p)))
    levels = []
    for k in range(n):
        blocks = p.reshape(2 ** k, -1)
        half = blocks.shape[1] // 2
        tot = blocks.sum(axis=1)
        zero = blocks[:, :half].sum(axis=1)
        levels.append(2 * np.arccos(np.sqrt(np.where(tot > 0, zero / np.where(tot > 0, tot, 1), 1.0))))
    return levels

def load_exact(levels):
    """The distribution those angles prepare: each bin's amplitude is the
    product of cos(theta/2) or sin(theta/2) down its path of bits."""
    n = len(levels)
    probs = np.ones(2 ** n)
    for x in range(2 ** n):
        for k in range(n):
            q = n - 1 - k
            t = levels[k][x >> (q + 1)]
            probs[x] *= np.sin(t / 2) ** 2 if (x >> q) & 1 else np.cos(t / 2) ** 2
    return probs`

const STEP4_MAIN = `pr = target_distribution()
levels = grover_rudolph_angles(pr)
print("Top angle:", np.round(levels[0], 4), " level sizes:", [len(l) for l in levels])
print(f"Exact loader TV to target: {tv(pr, load_exact(levels)):.1e}")

from qiskit import QuantumCircuit, transpile
from qiskit.circuit.library import StatePreparation
print("qubits  exact formula  Qiskit StatePreparation  qGAN at L=2")
for n in (3, 4, 5, 6):
    v = np.random.default_rng(1).random(2 ** n)
    v /= v.sum()
    qc = QuantumCircuit(n)
    qc.append(StatePreparation(np.sqrt(v)), range(n))
    cx = transpile(qc, basis_gates=["cx", "ry", "rz", "u"], optimization_level=1, seed_transpiler=0).count_ops().get("cx", 0)
    print(f"{n:6d}  {2 ** n - 2:13d}  {cx:23d}  {n * 2:11d}")
print(f"    20  {2 ** 20 - 2:13,d}  {'':23s}  {20 * 2:11d}")`

const PRICING = `def apply_payoff(psi, f):
    """Rotate ancilla qubit 3 by 2 arcsin sqrt(f(x)) for each bin x, so the
    ancilla reads 1 with probability f(x) inside bin x."""
    out = psi.copy()
    for x in range(DIM):
        t = 2 * np.arcsin(np.sqrt(f[x]))
        c, s = np.cos(t / 2), np.sin(t / 2)
        out[x], out[x + DIM] = c * psi[x] - s * psi[x + DIM], s * psi[x] + c * psi[x + DIM]
    return out

def apply_A(psi, theta, f):
    for half in (slice(0, DIM), slice(DIM, 2 * DIM)):
        psi[half] = generator_amps(theta, LAYERS, psi[half])
    return apply_payoff(psi, f)

def apply_A_dag(psi, theta, f):
    out = psi.copy()
    for x in range(DIM):   # undo the payoff rotation
        t = 2 * np.arcsin(np.sqrt(f[x]))
        c, s = np.cos(t / 2), np.sin(t / 2)
        out[x], out[x + DIM] = c * psi[x] + s * psi[x + DIM], -s * psi[x] + c * psi[x + DIM]
    for half in (slice(0, DIM), slice(DIM, 2 * DIM)):
        v = out[half]
        p = len(theta)
        for l in range(LAYERS, -1, -1):   # undo the generator, last gate first
            for q in range(N - 1, -1, -1):
                p -= 1
                v = apply_ry(v, q, -theta[p])
            if l > 0:
                for q in range(N - 1, -1, -1):
                    v = apply_cz(v, q, (q + 1) % N)
        out[half] = v
    return out`

const GROVER = `def ancilla_after(theta, f, m):
    """P(ancilla = 1) after Q^m A|0000>, with Q = A S0 A^dag S_chi:
    S_chi flips the sign of every ancilla = 1 amplitude, S0 flips every
    amplitude except |0000> (the same reflection up to a global sign)."""
    psi = np.zeros(2 * DIM)
    psi[0] = 1.0
    psi = apply_A(psi, theta, f)
    for _ in range(m):
        psi[DIM:] = -psi[DIM:]
        psi = apply_A_dag(psi, theta, f)
        psi[1:] = -psi[1:]
        psi = apply_A(psi, theta, f)
    return (psi[DIM:] ** 2).sum()

def mlae(hits, schedule, shots, F):
    """Maximum-likelihood amplitude estimation: the theta in [0, pi/2] that best
    explains hits[i] ones out of shots after schedule[i] Grover iterates, when
    a circuit runs clean with probability F[i] and reads 0 or 1 at random
    otherwise. Returns a = sin(theta)^2."""
    grid = np.linspace(0, np.pi / 2, 20001)
    ll = np.zeros_like(grid)
    for m, h, fi in zip(schedule, hits, F):
        p = np.clip(fi * np.sin((2 * m + 1) * grid) ** 2 + (1 - fi) / 2, 1e-12, 1 - 1e-12)
        ll += h * np.log(p) + (shots - h) * np.log(1 - p)
    return np.sin(grid[np.argmax(ll)]) ** 2`

const STEP5_MAIN = `${START}
pr = target_distribution()
theta = train(pr, theta0)[0]
pg = generator_probs(theta)
STRIKE = 150
payoff = np.maximum(PRICES - STRIKE, 0)
f = payoff / payoff.max()
a = pg @ f
print(f"Call price from the target    = {pr @ payoff:.4f}")
print(f"Call price from the generator = {pg @ payoff:.4f}   a = {a:.5f}")
th = np.arcsin(np.sqrt(a))
gap = max(abs(ancilla_after(theta, f, m) - np.sin((2 * m + 1) * th) ** 2) for m in range(5))
print(f"Circuit against sin^2((2m+1)theta), m = 0..4: largest gap {gap:.1e}")

A2, Q2 = 14, 42          # two-qubit gates in A and in Q, from Qiskit's transpile
rng = np.random.default_rng(5)
SHOTS, REPS = 100, 200
print("powers up to  calls   MLAE ideal  sampling ideal  MLAE 0.5%  sampling 0.5%")
for kmax in range(6):
    schedule = [0] + [2 ** j for j in range(kmax)]
    calls = SHOTS * sum(2 * m + 1 for m in schedule)
    row = []
    for eps in (0.0, 0.005):
        F = [(1 - eps) ** (A2 + m * Q2) for m in schedule]
        P = [Fi * np.sin((2 * m + 1) * th) ** 2 + (1 - Fi) / 2 for m, Fi in zip(schedule, F)]
        e_mlae = [mlae([rng.binomial(SHOTS, p) for p in P], schedule, SHOTS, F) for _ in range(REPS)]
        e_samp = [(rng.binomial(calls, P[0]) / calls - (1 - F[0]) / 2) / F[0] for _ in range(REPS)]
        row += [np.sqrt(np.mean((np.array(e_mlae) - a) ** 2)) * payoff.max(),
                np.sqrt(np.mean((np.array(e_samp) - a) ** 2)) * payoff.max()]
    print(f"{schedule[-1]:12d}  {calls:5d}   {row[0]:10.3f}  {row[1]:14.3f}  {row[2]:9.3f}  {row[3]:13.3f}")
F0 = (1 - 0.005) ** A2
print(f"Ignoring the noise at 0.5% would read a price off by {(F0 * a + (1 - F0) / 2 - a) * payoff.max():+.2f}")`

const pyHead = (title, line) => `# ${title}
# ${line}

${HEADER}`

export default {
    slug: 'quantum-gan-financial-distributions',
    level: 'advanced',
    levelLabel: 'Advanced',
    tag: 'Generative QML',
    title: 'Quantum GAN for Loading and Generating Financial Distributions',
    estimate: '90 to 120 min',
    summary:
      'Quantum Monte Carlo prices an option by loading a probability distribution of future prices into a quantum state, writing the payoff onto an extra qubit, and estimating that qubit\'s probability with amplitude estimation, whose error falls as 1/N in circuit runs where classical sampling falls as 1/\\sqrt{N}. The catch is the first step: loading an arbitrary distribution over 2^n price bins exactly costs about 2^n two-qubit gates. A quantum generative adversarial network (qGAN) trains a shallow circuit to produce the distribution instead. A generator circuit proposes it, a classical discriminator tries to tell its output from the real one, and the two are trained against each other. You will write the generator as your own simulator, its exact gradient by the parameter-shift rule, and the adversarial loop. Then you will train it from shots as hardware would, count what exact loading would have cost, and finally price a call option with amplitude estimation, including what CNOT errors do to the promised speed-up.',
    concepts: ['Parameterized circuits', 'Adversarial training', 'Parameter-shift rule', 'State preparation cost', 'Amplitude estimation', 'Quantum Monte Carlo'],
    objectives: [
      'Simulate a 3-qubit RY and CZ generator, match Qiskit exactly, and compute its gradient by the parameter-shift rule.',
      'Derive the best discriminator D^{*} = p_r/(p_r + p_g), train the adversarial loop, and read the equilibrium D = \\tfrac{1}{2} off your own run.',
      'Show that one layer cannot fit a symmetric target while two can, and that shot noise sets a floor on how close training gets.',
      'Build the Grover-Rudolph exact loader, count its 2^n - 2 CNOTs, and compare it with Qiskit and with the qGAN at 3 and at 20 qubits.',
      'Load a call payoff onto an ancilla, check the Grover iterate against \\sin^2((2m+1)\\theta), and price the option with maximum-likelihood amplitude estimation.',
      'Measure where amplitude estimation beats sampling, and how a 0.5\\% CNOT error and the generator\'s own loading error limit the price.',
    ],
    steps: [
      {
        title: 'Why a distribution has to be loaded',
        body:
          'To price a European call option, take the expected payoff \\mathbb{E}[\\max(S - K, 0)] over the distribution of the future price S, where K is the strike. Classical Monte Carlo draws N samples of S and averages, so its error falls as 1/\\sqrt{N}: a ten times smaller error costs a hundred times the samples. Quantum Monte Carlo prepares the state \\sum_x \\sqrt{p(x)}|x\\rangle over 2^n price bins, rotates an extra qubit so it reads 1 with probability \\mathbb{E}[\\text{payoff}]/\\text{max payoff}, and estimates that probability by amplitude estimation, whose error falls as 1/N in circuit runs. That quadratic gain needs the first step to be cheap. An exact loader for an arbitrary distribution needs about 2^n two-qubit gates, which would erase the gain. A qGAN (Zoufal, Lucchi and Woerner, 2019) tries to replace it with a trained circuit of fixed shallow depth. Keep the scale honest: with 8 bins everything here is trivial classically. The project builds the full pipeline small enough to check every number.',
      },
      {
        title: 'The generator circuit',
        workbench: 'code',
        body:
          'Three qubits give 8 bins. Bin x is the bitstring b_2 b_1 b_0 read as a number, with qubit q holding bit q, the same order as Qiskit. The generator is L + 1 columns of RY(\\theta) rotations, one angle per qubit per column, with a ring of CZ gates between columns: cz(0,1), cz(1,2), cz(2,0). That is 3(L + 1) angles, 9 at L = 2. RY and CZ have real matrices, so every amplitude stays real and the circuit can only shape probabilities, which is all a distribution needs. With every angle 0 the output is |000\\rangle. Training starts from angles drawn with a spread of 0.3, so most of the probability still sits in bin 0: 0.944 of it, a total-variation distance of 0.8351 from the log-normal target. Total variation, \\tfrac{1}{2}\\sum_x|p(x) - q(x)|, is the largest difference the two distributions can give any event, so 0.8351 means almost entirely wrong. Code step 1 has you write this circuit as your own simulator and check it against Qiskit.',
      },
      {
        title: 'The discriminator, and where the game ends',
        workbench: 'lab',
        body:
          'The discriminator gives each bin a score D(x) = \\sigma(w_x) between 0 and 1, its belief that a sample from that bin is real, where \\sigma(z) = 1/(1 + e^{-z}). It maximises \\sum_x p_r(x)\\log D(x) + p_g(x)\\log(1 - D(x)), with p_r the real distribution and p_g the generator\'s. Each bin can be maximised on its own: setting the derivative p_r/D - p_g/(1 - D) to zero gives D^{*}(x) = p_r(x)/(p_r(x) + p_g(x)). So the best discriminator is above \\tfrac{1}{2} exactly where the generator has too little mass, and once p_g = p_r it is \\tfrac{1}{2} everywhere: the two can no longer be told apart, which is the end of the game. The generator lowers L_G = -\\sum_x p_g(x)\\log D(x), moving probability toward bins D calls real. In the Lab press Train: the dotted line is D, and you can watch it ride high over the bins the generator is missing, then flatten onto \\tfrac{1}{2}.',
      },
      {
        title: 'A gradient hardware can compute',
        workbench: 'code',
        body:
          'The generator learns by gradient descent, so it needs \\partial L_G/\\partial\\theta_i. A finite difference (L(\\theta + \\epsilon) - L(\\theta))/\\epsilon fails on hardware: each L is estimated from shots, and dividing their noise by a small \\epsilon makes it huge. The parameter-shift rule is exact instead. A single RY(\\theta_i) enters every probability only through \\cos\\theta_i and \\sin\\theta_i, so any expectation has the form E(\\theta_i) = A + B\\cos\\theta_i + C\\sin\\theta_i. Then E(\\theta_i + \\tfrac{\\pi}{2}) - E(\\theta_i - \\tfrac{\\pi}{2}) = 2(C\\cos\\theta_i - B\\sin\\theta_i) = 2E\'(\\theta_i). So the derivative is half the difference of two ordinary runs, shifted by a quarter turn, and no small number divides the noise. Each epoch therefore runs 1 + 2 \\times 9 = 19 circuits. Code step 1 checks the rule against a finite difference on an exact simulator, where they must agree to about 10^{-10}, and code step 2 trains with it.',
      },
      {
        title: 'Depth decides what the circuit can say',
        workbench: 'lab',
        body:
          'Run the loop for 300 epochs on the log-normal target at L = 2 and the distance falls from 0.8351 to 0.0035, while D settles between 0.476 and 0.515. From other random starts the Lab sometimes ends near 0.03, still swinging: the two players chase each other, so adversarial training can circle the answer instead of descending onto it, which is the best-known weakness of GANs.Now try the shapes. One layer fits the log-normal (about 0.01) and even the bimodal target with its two peaks (about 0.02), but it stalls at 0.1590 on the symmetric normal target, from every start tried. More epochs do not help: no setting of those six angles makes that shape. Two layers reach 0.0071. So depth is about what the circuit can express, not only how fast it trains. That is the hard question for larger n: nobody knows in general how deep a qGAN must be to load a given distribution, and deeper random circuits bring flat training landscapes (barren plateaus, project 17).',
      },
      {
        title: 'Training from shots',
        workbench: 'code',
        body:
          'Hardware never returns p_g. It returns a histogram of measured bitstrings, whose probabilities are each off by about \\sqrt{p(1 - p)/S} for S shots. Every one of the 19 circuits per epoch is now noisy, and the gradient with it, so the parameters jitter around the optimum instead of settling, and the distance stops at a floor. Code step 3 trains the same loop from 4096, 1024, 256 and 64 shots per circuit. The floor rises as the shots fall, from 0.0054 at 4096 shots to 0.0302 at 64, while 300 epochs of 19 circuits always cost 5700 circuit runs: at 1024 shots that is 5.8 million measurements to load 8 numbers. In the Lab, the Training module switches between exact and shot-based training on the same circuit.',
      },
      {
        title: 'Is it cheaper than loading exactly?',
        workbench: 'code',
        body:
          'Exact loading (Grover and Rudolph, 2002) splits the bins in half again and again. The top qubit is rotated so it reads 0 with the probability of the lower half, by \\theta = 2\\arccos\\sqrt{P(\\text{lower half})}. Each next qubit is rotated by an angle that depends on the bits already fixed. Level k needs 2^k angles, applied as a rotation controlled on k qubits, which costs 2^k CNOTs. Summing levels 1 to n - 1 gives 2 + 4 + \\dots + 2^{n-1} = 2^n - 2 CNOTs. For our log-normal the top angle is 0.7787, and the loader reproduces the target to rounding error. Now compare. At 3 qubits the formula gives 6, Qiskit\'s StatePreparation compiles to 4, and the 2-layer qGAN uses 6 CZ: no saving at all. At 20 qubits exact loading needs about a million CNOTs and a 2-layer ring 40, if 2 layers were enough, which nobody can promise. So the qGAN trades a known exponential gate cost for an unknown training cost and an approximate distribution. For smooth distributions such as the log-normal there are also efficient exact methods that integrate the density in a quantum circuit, at a large constant cost.',
      },
      {
        title: 'Price the option',
        workbench: 'lab',
        body:
          'Map bin x to price 100 + 20x and take strike K = 150. The payoff \\max(S - K, 0) is at most 90, so f(x) = \\text{payoff}(x)/90 lies in [0, 1]. A circuit A runs the generator, then rotates an ancilla by 2\\arcsin\\sqrt{f(x)} inside bin x, so the ancilla reads 1 with probability a = \\sum_x p_g(x) f(x) = \\mathbb{E}[\\text{payoff}]/90. Worked example: the target prices the call at 7.9415 and the trained generator at 7.9839, so a = 0.08871. The loading error of 0.042 is a bias that no estimator can remove. Plain sampling of the ancilla has error \\sqrt{a(1 - a)/N}. Amplitude estimation runs the Grover iterate Q = A S_0 A^{\\dagger} S_{\\chi}: S_{\\chi} flips the sign of every state with the ancilla at 1, and S_0 reflects about |0000\\rangle. If \\sin^2\\theta = a, then after m iterates the ancilla reads 1 with probability \\sin^2((2m + 1)\\theta), which turns a small change in \\theta into a large change in a measured probability. Maximum-likelihood amplitude estimation (Suzuki et al., 2019) runs m = 0, 1, 2, 4, \\dots and fits \\theta to all the counts at once. On an ideal device, at 6800 oracle calls it prices to about \\pm 0.06 where sampling gets \\pm 0.34, five times more accurate. But each Q costs 42 two-qubit gates. At a 0.5\\% CNOT error the deep circuits decohere and the advantage is gone, and an estimate that ignored the noise would be off by +2.51 on a price of 7.98. Code step 5 builds the whole pipeline.',
      },
    ],
    codeTrack: [
      {
        title: 'The generator, and its exact gradient',
        goal: 'Write the generator as your own simulator and match Qiskit exactly. Then write the parameter-shift gradient and check it against a finite difference. The untrained generator should sit TV 0.8351 from the target.',
        hint: 'generator_amps: for each of layers + 1 columns, apply_ry(psi, q, theta[p]) for q = 0, 1, 2 with p counting up; between columns, apply_cz(psi, q, (q + 1) % N) for q = 0, 1, 2. shift_grad: for each i, copy theta twice, add and subtract pi/2 to entry i, and take 0.5 * (probs(up) @ f - probs(dn) @ f).',
        code: `${pyHead('Step 1: the generator as your own simulator, and its exact gradient', 'Three qubits, eight price bins, nine angles.')}

${GATES}

def generator_amps(theta, layers=LAYERS, psi=None):
    """(layers + 1) columns of RY(theta[p]) on qubits 0, 1, 2, p counting up, with
    cz(0,1) cz(1,2) cz(2,0) between columns. Starts from |000> unless psi is given;
    psi may be longer than 8 (extra qubits are left alone)."""
    if psi is None:
        psi = np.zeros(DIM)
        psi[0] = 1.0
    # TODO: the rotation columns and the CZ rings between them
    return psi

def generator_probs(theta, layers=LAYERS):
    return generator_amps(theta, layers) ** 2

def shift_grad(theta, f, layers=LAYERS, probs=generator_probs):
    """Exact gradient of sum_x p_theta(x) f(x) by the parameter-shift rule: for
    each angle, half the difference of the expectation at theta_i + pi/2 and
    theta_i - pi/2."""
    # TODO
    return np.zeros(len(theta))

${STEP1_MAIN}
`,
        solution: `${pyHead('Step 1: the generator as your own simulator, and its exact gradient', 'Three qubits, eight price bins, nine angles.')}

${GATES}

${GENERATOR}

${SHIFT}

${STEP1_MAIN}
`,
        validate: ({ stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          const gap = num(stdout, /largest gap to Qiskit ([\d.e+-]+)/)
          const tv0 = num(stdout, /Initial TV distance = ([\d.]+)/)
          const sg = num(stdout, /Parameter shift vs finite difference: largest gap ([\d.e+-]+)/)
          if (gap === null || tv0 === null || sg === null) return { pass: false, message: 'Print the Qiskit gap, the initial TV distance and the gradient check.' }
          if (near(tv0, 0.8909, 2e-4)) return { pass: false, message: 'The generator still returns |000>: write the rotation columns and the CZ rings in generator_amps.' }
          if (gap > 1e-10) return { pass: false, message: `Your probabilities differ from Qiskit's by ${gap}. Check the angle order (qubit 0, 1, 2 within each column) and that CZ rings sit only between columns.` }
          if (!near(tv0, 0.835, 2e-4)) return { pass: false, message: `The initial TV distance should be 0.8351; you have ${tv0}.` }
          if (/Gradient: \[ ?0\.? +0\.? /.test(stdout) && sg > 1e-3) return { pass: false, message: 'shift_grad still returns zeros. Shift each angle by +pi/2 and -pi/2 and take half the difference.' }
          if (sg > 1e-8) return { pass: false, message: `The parameter-shift gradient is off from the finite difference by ${sg}. Use a shift of pi/2 and a factor of 1/2: a shift of pi/4 or a missing 1/2 gives the wrong size.` }
          return { pass: true, message: `Your simulator matches Qiskit to ${gap.toExponential(0)} and the shift rule matches the finite difference to ${sg.toExponential(0)}. Next, the adversarial loop.` }
        },
      },
      {
        title: 'The adversarial loop',
        goal: 'Write the discriminator step and the training loop. From the same start, the log-normal target should fall to TV 0.0035 in 300 epochs, with D ending close to \\tfrac{1}{2}. Then show that one layer stalls on the normal target where two layers do not.',
        hint: 'discriminator_step: twice, D = sigmoid(w), then w = w + 0.5 * (pr * (1 - D) - pg * D). train: each epoch pg = probs(theta, layers), w = discriminator_step(w, pr, pg), f = -log(sigmoid(w) + 1e-9), theta = theta - 0.5 * shift_grad(theta, f, layers, probs), circuits += 1 + 2 * len(theta), and append tv(pr, generator_probs(theta, layers)).',
        code: `${pyHead('Step 2: the adversarial loop', 'The discriminator learns D(x); the generator moves toward bins D calls real.')}

${GATES}

${GENERATOR}

${SHIFT}

def sigmoid(z):
    return 1 / (1 + np.exp(-z))

def discriminator_step(w, pr, pg):
    """Two ascent steps of 0.5 on sum pr log D + sum pg log(1 - D), D = sigmoid(w)."""
    # TODO
    return w

def train(pr, theta, layers=LAYERS, epochs=300, probs=generator_probs):
    """The adversarial loop. Each epoch: read the generator, step the
    discriminator, then one descent step of 0.5 on L = -sum pg log D using the
    parameter-shift gradient. Returns theta, w, the TV history and the number
    of circuits run."""
    theta = theta.copy()
    w = np.zeros(DIM)
    history, circuits = [], 0
    for _ in range(epochs):
        # TODO: read the generator, step the discriminator, step the generator
        history.append(tv(pr, generator_probs(theta, layers)))
    return theta, w, history, circuits

${STEP2_MAIN}
`,
        solution: `${pyHead('Step 2: the adversarial loop', 'The discriminator learns D(x); the generator moves toward bins D calls real.')}

${GATES}

${GENERATOR}

${SHIFT}

${TRAIN}

${STEP2_MAIN}
`,
        validate: ({ stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          const last = num(stdout, /epoch 300: TV ([\d.]+)/)
          const dr = stdout.match(/D ranges from ([\d.]+) to ([\d.]+); circuits run (\d+)/)
          const n1 = num(stdout, /normal target, 1 layer\(s\): final TV ([\d.]+)/)
          const n2 = num(stdout, /normal target, 2 layer\(s\): final TV ([\d.]+)/)
          if (last === null || !dr || n1 === null || n2 === null) return { pass: false, message: 'Print the TV at epochs 1, 100, 200, 300, the range of D, and the two normal-target lines.' }
          if (near(last, 0.835, 0.01)) return { pass: false, message: 'Nothing trained: the loop body is still empty. Step the discriminator, then the generator, every epoch.' }
          if (Number(dr[3]) !== 5700) return { pass: false, message: `300 epochs of 1 + 2 x 9 circuits is 5700; you counted ${dr[3]}.` }
          if (parseFloat(dr[1]) === 0.5 && parseFloat(dr[2]) === 0.5) return { pass: false, message: 'D is exactly 0.5 everywhere: discriminator_step never changes w.' }
          if (!near(last, 0.003545, 1e-4)) return { pass: false, message: `From this start the log-normal should reach TV 0.0035 after 300 epochs; you have ${last}. Check the signs: the discriminator ascends, the generator descends, both with step 0.5.` }
          if (!near(n1, 0.159, 1e-3) || !(n2 < 0.02)) return { pass: false, message: `On the normal target one layer should stall near 0.1590 and two should go below 0.02; you have ${n1} and ${n2}.` }
          return { pass: true, message: `TV 0.8351 to ${last}, with D between ${dr[1]} and ${dr[2]}: the discriminator can no longer tell. One layer stalls at ${n1} on the symmetric target, two reach ${n2}. Next, train the way hardware must.` }
        },
      },
      {
        title: 'Train from shots',
        goal: 'Write the shot-based generator and retrain with 4096, 1024, 256 and 64 shots per circuit. The final distance should rise as the shots fall, while the circuit count stays 5700.',
        hint: 'sampled_probs: rng.multinomial(shots, generator_probs(theta, layers)) / shots. The training loop already accepts a probs function and uses it for the generator read-out and for every shifted circuit in the gradient.',
        code: `${pyHead('Step 3: train from shots', 'Every probability the loop reads is now a histogram of measurements.')}

${GATES}

${GENERATOR}

${SHIFT}

${TRAIN}

def sampled_probs(theta, layers=LAYERS, shots=256, rng=None):
    """What hardware returns: a histogram of shots measurements of the generator."""
    # TODO
    return generator_probs(theta, layers)

${STEP3_MAIN}
`,
        solution: `${pyHead('Step 3: train from shots', 'Every probability the loop reads is now a histogram of measurements.')}

${GATES}

${GENERATOR}

${SHIFT}

${TRAIN}

${SAMPLED}

${STEP3_MAIN}
`,
        validate: ({ stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          const exact = num(stdout, /exact\s+: final TV ([\d.]+)/)
          const rows = [...stdout.matchAll(/^\s*(\d+) shots : final TV ([\d.]+)\s+circuits (\d+)\s+shots spent ([\d,]+)/gm)]
            .map((m) => ({ s: Number(m[1]), tv: parseFloat(m[2]), c: Number(m[3]) }))
          if (exact === null || rows.length < 4) return { pass: false, message: 'Print the exact line and one line for each shot count.' }
          if (rows.every((r) => near(r.tv, exact, 1e-9))) return { pass: false, message: 'Every shot count gives the exact result: sampled_probs still returns exact probabilities. Draw a multinomial histogram.' }
          const by = Object.fromEntries(rows.map((r) => [r.s, r.tv]))
          if (!(by[64] > by[1024] && by[64] > 3 * exact)) return { pass: false, message: `Fewer shots should leave a higher floor: you have ${by[1024]} at 1024 and ${by[64]} at 64.` }
          if (rows.some((r) => r.c !== 5700)) return { pass: false, message: 'Every run should still use 5700 circuits.' }
          return { pass: true, message: `Exact training reaches ${exact}; 64 shots stop at ${by[64]}. Each run spent 5700 circuits. Next, ask whether all this beats loading exactly.` }
        },
      },
      {
        title: 'What exact loading costs',
        goal: 'Write the Grover-Rudolph angles and the distribution they load, show it matches the target to rounding error, and compare the CNOT count with Qiskit and with the qGAN.',
        hint: 'grover_rudolph_angles: for level k, reshape p to 2^k rows; each row splits in half; theta = 2 * arccos(sqrt(lower half / row total)). load_exact: a bin\'s probability is the product, down its bits from the top, of cos(theta/2)^2 for a 0 and sin(theta/2)^2 for a 1, where the angle at level k is chosen by the bits above.',
        code: `${pyHead('Step 4: what exact loading costs', 'Grover-Rudolph splits the bins in half, again and again.')}

def grover_rudolph_angles(p):
    """Angles that load p exactly, most significant qubit first. Level k holds
    2^k angles, one per value of the k bits already fixed: the bin range for
    that prefix splits in half, and theta = 2 arccos sqrt(P(lower half | prefix))."""
    # TODO
    return [np.zeros(2 ** k) for k in range(int(np.log2(len(p))))]

def load_exact(levels):
    """The distribution those angles prepare: each bin's amplitude is the
    product of cos(theta/2) or sin(theta/2) down its path of bits."""
    # TODO
    probs = np.zeros(2 ** len(levels))
    probs[0] = 1.0
    return probs

${STEP4_MAIN}
`,
        solution: `${pyHead('Step 4: what exact loading costs', 'Grover-Rudolph splits the bins in half, again and again.')}

${LOADER}

${STEP4_MAIN}
`,
        validate: ({ stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          const top = num(stdout, /Top angle: \[([\d.]+)\]/)
          const err = num(stdout, /Exact loader TV to target: ([\d.e+-]+)/)
          if (top === null || err === null) return { pass: false, message: 'Print the top angle and the TV of the exact loader.' }
          if (top === 0) return { pass: false, message: 'The angles are still zero. At level k split each block of the distribution in half and take 2 arccos sqrt(lower / total).' }
          if (!near(top, 0.7787, 2e-4)) return { pass: false, message: `The top angle should be 2 arccos sqrt(P(bins 0 to 3)) = 0.7787; you have ${top}.` }
          if (err > 1e-12) return { pass: false, message: `The exact loader is off by TV ${err}. Check that the angle at level k is chosen by the bits above (x >> (q + 1)), and that a 1 bit takes sin and a 0 bit cos.` }
          const rows = [...stdout.matchAll(/^\s*([3-6])\s+(\d+)\s+(\d+)\s+(\d+)\s*$/gm)].map((m) => m.slice(1, 5).map(Number))
          if (rows.length < 4) return { pass: false, message: 'Print the cost table for 3 to 6 qubits.' }
          if (rows[0][1] !== 6 || rows[0][2] !== 4) return { pass: false, message: 'At 3 qubits the formula gives 6 CNOTs and Qiskit 4. Leave the table code as it is.' }
          return { pass: true, message: 'Exact to rounding error with a 4-CNOT circuit, against 6 CZ for the qGAN: at 3 qubits the qGAN saves nothing. Its case is the 2^n growth, if a shallow circuit can still express the target. Last, price the option.' }
        },
      },
      {
        title: 'Price the call with amplitude estimation',
        goal: 'Build the Grover iterate and check it against \\sin^2((2m+1)\\theta), then write the maximum-likelihood fit. Compare amplitude estimation with sampling at equal oracle calls, on an ideal device and at 0.5\\% CNOT error.',
        hint: 'ancilla_after: start from |0000>, apply A, then m times: negate psi[DIM:] (S_chi), apply A_dag, negate psi[1:] (S0 up to a global sign), apply A; return the summed squares of psi[DIM:]. mlae: on a grid of theta from 0 to pi/2, add h log p + (shots - h) log(1 - p) for each schedule entry with p = F sin^2((2m+1) theta) + (1 - F)/2, and return sin^2 of the best theta.',
        code: `${pyHead('Step 5: price the call with amplitude estimation', 'Load the payoff onto an ancilla, then estimate its probability.')}

${GATES}

${GENERATOR}

${SHIFT}

${TRAIN}

${PRICING}

def ancilla_after(theta, f, m):
    """P(ancilla = 1) after Q^m A|0000>, with Q = A S0 A^dag S_chi:
    S_chi flips the sign of every ancilla = 1 amplitude, S0 flips every
    amplitude except |0000> (the same reflection up to a global sign)."""
    psi = np.zeros(2 * DIM)
    psi[0] = 1.0
    psi = apply_A(psi, theta, f)
    # TODO: m Grover iterates
    return (psi[DIM:] ** 2).sum()

def mlae(hits, schedule, shots, F):
    """Maximum-likelihood amplitude estimation: the theta in [0, pi/2] that best
    explains hits[i] ones out of shots after schedule[i] Grover iterates, when
    a circuit runs clean with probability F[i] and reads 0 or 1 at random
    otherwise. Returns a = sin(theta)^2."""
    # TODO: grid search over theta
    return hits[0] / shots

${STEP5_MAIN}
`,
        solution: `${pyHead('Step 5: price the call with amplitude estimation', 'Load the payoff onto an ancilla, then estimate its probability.')}

${GATES}

${GENERATOR}

${SHIFT}

${TRAIN}

${PRICING}

${GROVER}

${STEP5_MAIN}
`,
        validate: ({ stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          const pt = num(stdout, /price from the target\s+= ([\d.]+)/)
          const pgen = num(stdout, /price from the generator = ([\d.]+)/)
          const gap = num(stdout, /m = 0\.\.4: largest gap ([\d.e+-]+)/)
          if (pt === null || pgen === null || gap === null) return { pass: false, message: 'Print both prices and the circuit check.' }
          if (!near(pt, 7.9415, 1e-3) || !near(pgen, 7.9839, 1e-3)) return { pass: false, message: `The prices should be 7.9415 from the target and 7.9839 from the trained generator; you have ${pt} and ${pgen}.` }
          if (gap > 1e-9) return { pass: false, message: `After m Grover iterates the ancilla should read 1 with probability sin^2((2m+1) theta); yours is off by ${gap}. Apply the m Grover iterates, each in the order S_chi, A dagger, S0, A.` }
          const rows = [...stdout.matchAll(/^\s*(\d+)\s+(\d+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*$/gm)]
            .map((m) => m.slice(1, 7).map(Number))
          if (rows.length < 6) return { pass: false, message: 'Print the comparison table for powers up to 0, 1, 2, 4, 8 and 16.' }
          const deep = rows[5]
          if (deep[1] !== 6800) return { pass: false, message: `Powers up to 16 with 100 shots each should cost 6800 oracle calls; you have ${deep[1]}.` }
          if (!(deep[2] < 0.5 * deep[3])) return { pass: false, message: `On an ideal device the deepest schedule should beat sampling by a wide margin; you have ${deep[2]} against ${deep[3]}. mlae must fit every schedule entry at once, not just the first.` }
          if (!(deep[4] > 2 * deep[2])) return { pass: false, message: 'At 0.5% CNOT error the deep schedule should lose most of its accuracy. Leave the noise model in the main block as it is.' }
          return { pass: true, message: `Project done. At 6800 calls amplitude estimation prices to ${deep[2]} where sampling gets ${deep[3]}, until 0.5% CNOT error takes it to ${deep[4]}. And both estimate the generator's ${pgen}, not the target's ${pt}.` }
        },
      },
    ],
    challenges: [
      'Replace the per-bin discriminator with a small neural network that sees only samples (bitstrings), as in Zoufal et al. Does training still converge, and how much slower?',
      'Train a 4-qubit generator on a 16-bin log-normal. Count the angles, the circuits per epoch, and the exact-loader CNOTs (2^4 - 2 = 14). How many layers does it need to reach TV 0.01?',
      'Price a put, \\max(K - S, 0), from the same trained circuit, and check put-call parity: call minus put should equal \\mathbb{E}[S] - K.',
      'Make the fit ignore the noise (set every F to 1) at 0.5\\% CNOT error and plot the price error against the deepest Grover power. Where does the bias of +2.51 come from?',
      'Read Woerner and Egger, Quantum risk analysis (2019), and redo the cost estimate: how many logical qubits and T gates would a 1/N advantage need for a realistic option?',
    ],
    expectedOutput:
      'Code step 1 prints a generator summing to 1 with a gap to Qiskit of about 10^{-17}, a starting distribution with 0.944 in bin 0, an initial TV of 0.8351, and a parameter-shift gradient that matches the finite difference to about 10^{-10}. Step 2 prints TV falling to 0.0035 by epoch 300, D between 0.476 and 0.515, 5700 circuits, and on the normal target 0.1590 for one layer against 0.0071 for two. Step 3 prints the exact 0.0035 and floors that rise as shots fall: 0.0054 at 4096 shots, 0.0144 at 1024, 0.0150 at 256 and 0.0302 at 64, each run spending 5700 circuits (23.3 million shots at 4096). Step 4 prints a top angle of 0.7787, an exact loader within 10^{-16} of the target, and CNOT counts of 6, 14, 30, 62 by formula against 4, 11, 26, 57 from Qiskit, with the 2-layer qGAN at 6, 8, 10, 12 and 40 at 20 qubits. Step 5 prints call prices 7.9415 (target) and 7.9839 (generator), a circuit gap near 10^{-16}, and the table: at 6800 oracle calls amplitude estimation reaches \\pm 0.064 against \\pm 0.335 for sampling on an ideal device; at 0.5\\% CNOT error its best is \\pm 0.69 (powers up to 8) while sampling reaches \\pm 0.38. An estimate that ignored the noise would be off by +2.51. In the Lab the coach walks the same path: train, add a layer where one stalls, retrain from shots, price the call, then add CNOT error.',
    paper: {
      cite: 'Quantum Generative Adversarial Networks for Learning and Loading Random Distributions by Zoufal, Lucchi & Woerner (2019)',
      arxiv: '1904.00043',
    },
}

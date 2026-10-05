// Brief, guided code track and lab wiring for one project workspace.
// One module per project so /projects/:slug downloads only its own brief;
// see ../projectWorkspaces.js for the loader that maps slugs to these files.
//
// Convention shared with the Lab (components/projects/ErrorMitigationLab.jsx)
// and lib/quantum/mitigation.js: two qubits, little-endian like Qiskit (basis
// index b0 + 2*b1); the circuit is LAYERS x [RY(pi/12) on q0, CNOT q0 -> q1],
// measured as <Z0 Z1>; every gate is followed by Qiskit's depolarizing_error
// (p1 for RY, p2 for CNOT), then amplitude damping t1 on the qubits it touched;
// readout flips each bit with probability r. Global folding is
// U (U^dag U)^n. PEC inverts the depolarizing part only and inserts one
// noiseless Pauli after each noisy gate.

// The starter code carries each missing line as a comment, so the checks read
// only the lines that will run.
const live = (code) => code.split('\n').filter((line) => !line.trim().startsWith('#')).join('\n')
const num = (stdout, re) => { const m = stdout.match(re); return m ? parseFloat(m[1]) : null }
const near = (a, b, tol) => a !== null && Math.abs(a - b) <= tol

const HEADER = `import numpy as np

# Two qubits, little-endian like Qiskit: basis index = b0 + 2*b1.
THETA = np.pi / 12
LAYERS = 6
DEVICE = {"p1": 0.004, "p2": 0.03, "readout": 0.03, "t1": 0.0}
NOISELESS = {"p1": 0.0, "p2": 0.0, "readout": 0.0, "t1": 0.0}`

const GATES = `I2 = np.eye(2, dtype=complex)
X = np.array([[0, 1], [1, 0]], dtype=complex)
Y = np.array([[0, -1j], [1j, 0]])
Z = np.diag([1.0, -1.0]).astype(complex)
PAULI = {"I": I2, "X": X, "Y": Y, "Z": Z}
CX = np.array([[1, 0, 0, 0], [0, 0, 0, 1], [0, 0, 1, 0], [0, 1, 0, 0]], dtype=complex)

def on(q, m):
    """A 1-qubit matrix acting on qubit q of two. Qubit 0 is the right factor."""
    return np.kron(I2, m) if q == 0 else np.kron(m, I2)

def ry(t):
    c, s = np.cos(t / 2), np.sin(t / 2)
    return np.array([[c, -s], [s, c]], dtype=complex)

def circuit(layers=LAYERS, theta=THETA):
    """The circuit as a list of ops: ("ry", qubit, angle) and ("cx", 0, 1)."""
    return [("ry", 0, theta), ("cx", 0, 1)] * layers

def damp(rho, q, a):
    """Amplitude damping of strength a on qubit q: T1 relaxation toward |0>."""
    if a == 0:
        return rho
    k0 = on(q, np.array([[1, 0], [0, np.sqrt(1 - a)]]))
    k1 = on(q, np.array([[0, np.sqrt(a)], [0, 0]]))
    return k0 @ rho @ k0.conj().T + k1 @ rho @ k1.conj().T

def zz_of(p):
    """<Z0 Z1> from the four outcome probabilities: even parity counts +1."""
    return p[0] - p[1] - p[2] + p[3]`

const NOISE = `def depolarize_1q(rho, q, p):
    """Qiskit's depolarizing_error(p, 1) on qubit q: (1 - p) rho + p (I/2 on q).
    As a Pauli mixture: keep rho with weight 1 - 3p/4, add (p/4) P rho P for
    P = X, Y, Z acting on qubit q."""
    out = (1 - 3 * p / 4) * rho
    for P in (X, Y, Z):
        M = on(q, P)
        out = out + (p / 4) * M @ rho @ M.conj().T
    return out

def depolarize_2q(rho, p):
    """Qiskit's depolarizing_error(p, 2): (1 - p) rho + p I/4."""
    return (1 - p) * rho + p * np.trace(rho) * np.eye(4) / 4

def read_out(probs, r):
    """Outcome probabilities after each bit flips independently with probability r."""
    C = np.array([[1 - r, r], [r, 1 - r]])
    return np.kron(C, C) @ probs`

const RUN = `def run(ops, device, after=None):
    """Evolve |00> through ops. Every gate is followed by its depolarizing noise,
    then T1 damping on the qubits it touched, then after(rho, op) if given.
    ("pauli", q, "X") is a noiseless Pauli, which PEC inserts. Returns the four
    outcome probabilities before readout, indexed b0 + 2*b1."""
    rho = np.zeros((4, 4), dtype=complex)
    rho[0, 0] = 1
    for op in ops:
        if op[0] == "pauli":
            M = on(op[1], PAULI[op[2]])
            rho = M @ rho @ M.conj().T
            continue
        if op[0] == "ry":
            U = on(op[1], ry(op[2]))
            rho = U @ rho @ U.conj().T
            rho = depolarize_1q(rho, op[1], device["p1"])
            rho = damp(rho, op[1], device["t1"])
        else:
            rho = CX @ rho @ CX.conj().T
            rho = depolarize_2q(rho, device["p2"])
            rho = damp(damp(rho, 0, device["t1"]), 1, device["t1"])
        if after is not None:
            rho = after(rho, op)
    return np.real(np.diag(rho))

def zz(ops, device):
    """Exact <Z0 Z1> on the device, readout included."""
    return zz_of(read_out(run(ops, device), device["readout"]))`

const FOLD = `def inverse(ops):
    """U dagger: the ops in reverse order, each RY angle negated (CNOT is its own inverse)."""
    return [(op[0], op[1], -op[2]) if op[0] == "ry" else op for op in reversed(ops)]

def fold(ops, scale):
    """Global folding: U (U^dag U)^n with scale = 2n + 1."""
    n = (scale - 1) // 2
    return ops + (inverse(ops) + ops) * n`

const EXTRAPOLATE = `def richardson_weights(scales):
    """Lagrange weights at lambda = 0: the polynomial through every point,
    evaluated at zero, is sum_i w_i y_i with w_i = prod_{j != i} x_j / (x_j - x_i)."""
    w = []
    for i, xi in enumerate(scales):
        wi = 1.0
        for j, xj in enumerate(scales):
            if j != i:
                wi *= xj / (xj - xi)
        w.append(wi)
    return np.array(w)

def extrapolate(scales, values, model):
    """The fitted value at lambda = 0. model is "linear", "richardson" or "exp"."""
    scales = np.asarray(scales, dtype=float)
    values = np.asarray(values, dtype=float)
    if model == "linear":
        return np.polyfit(scales, values, 1)[1]
    if model == "richardson":
        return richardson_weights(scales) @ values
    return np.exp(np.polyfit(scales, np.log(values), 1)[1])`

const QUASI = `def quasi_1q(p):
    """Inverse of depolarize_1q(p) as quasi-probabilities over I, X, Y, Z.
    It must shrink nothing on I and stretch X, Y, Z by 1/(1-p):
    qI + 3q = 1 and qI - q = 1/(1-p)."""
    inv = 1 / (1 - p)
    q = (1 - inv) / 4
    return {"I": (1 + 3 * inv) / 4, "X": q, "Y": q, "Z": q}

def quasi_2q(p):
    """Inverse of depolarize_2q(p) over the 16 two-qubit Paulis (P on q0, P on q1)."""
    inv = 1 / (1 - p)
    w = {}
    for a in "IXYZ":
        for b in "IXYZ":
            w[(a, b)] = (1 + 15 * inv) / 16 if a == b == "I" else (1 - inv) / 16
    return w

def gamma_of(ops, model):
    """The sampling overhead of the whole circuit: the product of sum|q| over every gate."""
    g = 1.0
    for op in ops:
        w = quasi_1q(model["p1"]) if op[0] == "ry" else quasi_2q(model["p2"])
        g *= sum(abs(v) for v in w.values())
    return g

def pec_exact(ops, device, model, cal):
    """The mean of the PEC estimator with no sampling: every noisy gate followed
    by the model's whole quasi-probability map. Readout divided out by cal."""
    def inverse_map(rho, op):
        if op[0] == "ry":
            w = quasi_1q(model["p1"])
            Ms = {P: on(op[1], PAULI[P]) for P in w}
        else:
            w = quasi_2q(model["p2"])
            Ms = {k: on(0, PAULI[k[0]]) @ on(1, PAULI[k[1]]) for k in w}
        return sum(w[k] * Ms[k] @ rho @ Ms[k].conj().T for k in w)
    return zz_of(read_out(run(ops, device, inverse_map), device["readout"])) / cal`

const PEC_SAMPLE = `def pec_sample(ops, device, model, cal, circuits, shots_each, rng):
    """One value per sampled circuit. After every gate draw one Pauli term with
    probability |q|/gamma_gate, insert it, and multiply the circuit's sign by the
    sign of its q. Run the circuit, take shots_each shots, and return
    gamma * sign * <Z0 Z1> / cal. The mean of the values is the PEC estimate."""
    g = gamma_of(ops, model)
    values = np.empty(circuits)
    for m in range(circuits):
        sampled, sign = [], 1.0
        for op in ops:
            sampled.append(op)
            if op[0] == "ry":
                w = quasi_1q(model["p1"])
                keys = list(w)
                k = keys[rng.choice(4, p=np.abs([w[x] for x in keys]) / sum(abs(v) for v in w.values()))]
                if k != "I":
                    sampled.append(("pauli", op[1], k))
            else:
                w = quasi_2q(model["p2"])
                keys = list(w)
                k = keys[rng.choice(16, p=np.abs([w[x] for x in keys]) / sum(abs(v) for v in w.values()))]
                for q, P in enumerate(k):
                    if P != "I":
                        sampled.append(("pauli", q, P))
            sign *= np.sign(w[k])
        p = read_out(run(sampled, device), device["readout"])
        counts = rng.multinomial(shots_each, p / p.sum())
        values[m] = g * sign * zz_of(counts) / shots_each / cal
    return values`

const STEP1_MAIN = `ideal = zz(circuit(), NOISELESS)
gates_only = zz(circuit(), {**DEVICE, "readout": 0.0})
noisy = zz(circuit(), DEVICE)
print(f"Ideal      <Z0Z1> = {ideal:+.5f}")
print(f"Gate noise <Z0Z1> = {gates_only:+.5f}")
print(f"Device     <Z0Z1> = {noisy:+.5f}")
print(f"Readout factor    = {noisy / gates_only:.5f}   (1-2r)^2 = {(1 - 2 * DEVICE['readout']) ** 2:.5f}")

# Cross-check the gate noise against Qiskit Aer's density-matrix simulator.
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator
from qiskit_aer.noise import NoiseModel, depolarizing_error
from qiskit.quantum_info import SparsePauliOp

qc = QuantumCircuit(2)
for op in circuit():
    if op[0] == "ry":
        qc.ry(op[2], op[1])
    else:
        qc.cx(op[1], op[2])
qc.save_expectation_value(SparsePauliOp("ZZ"), [0, 1])
nm = NoiseModel()
nm.add_all_qubit_quantum_error(depolarizing_error(DEVICE["p1"], 1), ["ry"])
nm.add_all_qubit_quantum_error(depolarizing_error(DEVICE["p2"], 2), ["cx"])
aer = AerSimulator(method="density_matrix", noise_model=nm).run(qc).result().data()["expectation_value"]
print(f"Aer gate noise    = {aer:+.5f}   difference {abs(aer - gates_only):.1e}")`

const STEP2_MAIN = `for s in (1, 3, 5, 7):
    f = fold(circuit(), s)
    print(f"lambda = {s}: {len(f):3d} gates   ideal {zz(f, NOISELESS):+.5f}   device {zz(f, DEVICE):+.5f}")`

const STEP3_MAIN = `ideal = zz(circuit(), NOISELESS)
scales = [1, 3, 5]
cal = zz([], DEVICE)   # calibration: the empty circuit, read out, gives (1-2r)^2
exact = np.array([zz(fold(circuit(), s), DEVICE) for s in scales])
w = richardson_weights(scales)
print("Richardson weights:", " ".join(f"{v:+.4f}" for v in w), f"  sum {w.sum():.4f}   sqrt(sum w^2) {np.sqrt((w ** 2).sum()):.4f}")
print("Richardson weights at 1, 3, 5, 7:", " ".join(f"{v:+.4f}" for v in richardson_weights([1, 3, 5, 7])))
print(f"Calibration: empty circuit reads {cal:.5f}")

# Shot noise: spend the same 30000 shots, split over the folds, 400 times.
budget, trials = 30000, 400
rng = np.random.default_rng(7)
probs = [read_out(run(fold(circuit(), s), DEVICE), DEVICE["readout"]) for s in scales]
runs = np.array([[zz_of(rng.multinomial(budget // len(scales), p / p.sum())) / (budget // len(scales))
                  for p in probs] for _ in range(trials)])
raw_runs = np.array([zz_of(rng.multinomial(budget, probs[0] / probs[0].sum())) / budget for _ in range(trials)])

print("model       readout     bias      spread")
for model in ("linear", "richardson", "exp"):
    for label, c in (("raw", 1.0), ("corrected", cal)):
        bias = extrapolate(scales, exact / c, model) - ideal
        spread = np.std([extrapolate(scales, r / c, model) for r in runs])
        print(f"{model:<11s} {label:<10s} {bias:+.4f}   {spread:.4f}")
print(f"no mitigation          {exact[0] - ideal:+.4f}   {np.std(raw_runs):.4f}")`

const STEP4_MAIN = `ideal = zz(circuit(), NOISELESS)
cal = zz([], DEVICE)
model = {"p1": DEVICE["p1"], "p2": DEVICE["p2"]}   # what calibration learned
w1, w2 = quasi_1q(model["p1"]), quasi_2q(model["p2"])
print("1-qubit weights:", "  ".join(f"{k} {v:+.5f}" for k, v in w1.items()))
print(f"2-qubit weights: II {w2[('I', 'I')]:+.5f}   each of the 15 others {w2[('X', 'X')]:+.5f}")
g1 = sum(abs(v) for v in w1.values())
g2 = sum(abs(v) for v in w2.values())
g = gamma_of(circuit(), model)
print(f"gamma per RY = {g1:.5f}, per CNOT = {g2:.5f}, circuit = {g:.5f}, shot cost gamma^2 = {g ** 2:.5f}")
print(f"Exact PEC mean = {pec_exact(circuit(), DEVICE, model, cal):+.5f}   ideal {ideal:+.5f}")

rng = np.random.default_rng(3)
values = pec_sample(circuit(), DEVICE, model, cal, circuits=6000, shots_each=5, rng=rng)
print(f"PEC sampled    = {values.mean():+.4f} +- {values.std() / np.sqrt(len(values)):.4f}   from 6000 circuits x 5 shots")
p = read_out(run(circuit(), DEVICE), DEVICE["readout"])
raw = zz_of(rng.multinomial(30000, p / p.sum())) / 30000
print(f"Raw, same shots = {raw:+.4f} +- {np.sqrt((1 - raw ** 2) / 30000):.4f}")`

const COST = `def pec_shots(gamma, cal, eps):
    """Shots for PEC to reach standard error eps. Each circuit value is
    +-gamma/cal, so one shot has variance at most (gamma/cal)^2."""
    return int(np.ceil((gamma / cal / eps) ** 2))

def zne_shots(weights, values, cal, eps):
    """Shots for a linear ZNE estimate to reach standard error eps, split evenly
    over the k folds. Point i has variance (1 - v_i^2) / (cal^2 N/k)."""
    k = len(values)
    var_one = sum(w ** 2 * (1 - v ** 2) for w, v in zip(weights, values)) / cal ** 2
    return int(np.ceil(k * var_one / eps ** 2))`

const STEP5_MAIN = `ideal = zz(circuit(), NOISELESS)
cal = zz([], DEVICE)
scales = [1, 3, 5]
model = {"p1": DEVICE["p1"], "p2": DEVICE["p2"]}   # PEC still believes depolarizing only
RELAXING = {**DEVICE, "t1": 0.02}

print(f"With T1 relaxation 0.02 per gate, ideal {ideal:+.5f}:")
exact = np.array([zz(fold(circuit(), s), RELAXING) for s in scales]) / cal
for name in ("linear", "richardson", "exp"):
    print(f"  ZNE {name:<11s} bias {extrapolate(scales, exact, name) - ideal:+.4f}")
print(f"  PEC depolarizing model bias {pec_exact(circuit(), RELAXING, model, cal) - ideal:+.4f}")

print("Shots for a standard error of 0.01 on the depolarizing device:")
exact0 = np.array([zz(fold(circuit(), s), DEVICE) for s in scales]) / cal
print(f"  ZNE Richardson, 6 layers: {zne_shots(richardson_weights(scales), exact0 * cal, cal, 0.01):,}")
for layers in (6, 12, 25, 50, 100):
    g = gamma_of(circuit(layers), model)
    print(f"  PEC {layers:3d} layers: gamma^2 = {g ** 2:12.3f}   shots {pec_shots(g, cal, 0.01):,}")`

const STEP5_HELPERS_STUB = `def pec_shots(gamma, cal, eps):
    """Shots for PEC to reach standard error eps. Each circuit value is
    +-gamma/cal, so one shot has variance at most (gamma/cal)^2."""
    # TODO: solve (gamma/cal)^2 / N = eps^2 for N, rounded up
    return 0

def zne_shots(weights, values, cal, eps):
    """Shots for a linear ZNE estimate to reach standard error eps, split evenly
    over the k folds. Point i has variance (1 - v_i^2) / (cal^2 N/k)."""
    # TODO: the estimate's variance is sum w_i^2 (1 - v_i^2) k / (cal^2 N); solve for N
    return 0`

const pyHead = (title, lines) => `# ${title}
${lines}

${HEADER}`

export default {
    slug: 'error-mitigation-zne-pec',
    level: 'advanced',
    levelLabel: 'Advanced',
    tag: 'Error Mitigation',
    title: 'Zero-Noise Extrapolation and Probabilistic Error Cancellation on NISQ Hardware',
    estimate: '90 to 120 min',
    summary:
      'A noisy quantum computer returns biased averages: run a circuit whose ideal \\langle Z_0 Z_1\\rangle is 0.707 and the device reports 0.515. Error correction would fix the qubits, but it needs hundreds of physical qubits per logical one. Error mitigation is the cheaper idea used on today\'s machines: leave the qubits noisy and remove the bias from the average, by spending more shots. You will build a noisy two-qubit device as a density-matrix simulator that matches Qiskit Aer to 15 digits, then implement the two standard methods on it. Zero-noise extrapolation (ZNE) runs the circuit at several amplified noise levels and fits back to zero noise. Probabilistic error cancellation (PEC) inverts each gate\'s noise as a signed mixture of extra Pauli gates and samples it. Then you find where each one breaks: ZNE trades bias for variance and cannot see readout error, PEC is exact only if its noise model is, and PEC\'s shot cost grows exponentially with the number of gates.',
    concepts: ['Density matrices', 'Depolarizing and T1 noise', 'Gate folding', 'Richardson extrapolation', 'Quasi-probabilities', 'Sampling overhead'],
    objectives: [
      'Write the depolarizing channel and readout error as maps on a density matrix, and match Qiskit Aer\'s noisy expectation value exactly.',
      'Fold a circuit to noise scale \\lambda = 1, 3, 5, 7 without changing its ideal output, and measure the decay along the noise axis.',
      'Derive the Richardson weights, extrapolate to \\lambda = 0 three ways, and measure each method\'s bias and its spread under shot noise.',
      'Explain why folding cannot amplify readout error, and remove it with a calibration run.',
      'Derive the quasi-probability inverse of a depolarizing channel, compute the overhead \\gamma per gate and per circuit, and run an unbiased PEC estimator.',
      'Show that both methods turn biased when the device has noise their model leaves out, and compute how fast PEC\'s shot cost grows with depth.',
    ],
    steps: [
      {
        title: 'What mitigation fixes, and what it cannot',
        body:
          'A quantum program usually wants an expectation value, the average of a measured quantity over many runs, written \\langle O\\rangle. Here O = Z_0 Z_1, which is +1 when the two qubits read the same bit and -1 when they differ. Noise does two separate things to an estimate of \\langle O\\rangle. It adds bias, a shift of the average itself that no number of shots removes. And each shot is random, so the estimate has a spread (statistical error) of about \\sigma/\\sqrt{N} for N shots. Error correction attacks the bias at its source by encoding qubits redundantly. Error mitigation does not touch the qubits. It runs extra or modified circuits and combines their averages so that the bias cancels, and it pays for that with a larger spread, which means more shots for the same error bar. Mitigation corrects averages, never individual shots, so it helps algorithms that need expectation values (VQE, dynamics, QAOA energies) and not those that need one exact bitstring (Shor).',
      },
      {
        title: 'The circuit and the device',
        workbench: 'lab',
        body:
          'The circuit is L layers of RY(\\pi/12) on qubit 0 followed by a CNOT from qubit 0 to qubit 1, and it measures \\langle Z_0 Z_1\\rangle. At L = 6 the ideal value is 0.70711, which is \\cos(\\pi/4). The device adds three kinds of error. After every RY, a depolarizing channel \\rho \\to (1 - p_1)\\rho + p_1 I/2 on that qubit, which keeps the state with probability 1 - p_1 and otherwise replaces it with a random one. After every CNOT, the two-qubit version \\rho \\to (1 - p_2)\\rho + p_2 I/4. And readout error: each bit is reported flipped with probability r. The noisy demo device uses p_1 = 0.4\\%, p_2 = 3\\% and r = 3\\%. Gate noise alone pulls the value from 0.70711 to 0.58281. Readout then multiplies it by (1 - 2r)^2 = 0.8836, because each flip negates Z on one qubit and a bit survives with sign 1 - r - r. The device reports 0.51497. Open the Lab, look at the Device module, and press Run to see raw sampling, ZNE and PEC side by side.',
      },
      {
        title: 'Build the device in code',
        workbench: 'code',
        body:
          'A noisy state is a density matrix \\rho, a 4 \\times 4 matrix for two qubits. A gate U maps it to U\\rho U^{\\dagger}, and outcome probabilities are its diagonal. The depolarizing channel is easiest to apply as a mixture of Paulis. Averaging P\\rho P over all four Paulis I, X, Y, Z on one qubit replaces that qubit with I/2. So (1 - p)\\rho + p\\,I/2 equals (1 - \\tfrac{3p}{4})\\rho + \\tfrac{p}{4}(X\\rho X + Y\\rho Y + Z\\rho Z). A common mistake writes \\tfrac{p}{3} for each Pauli. That is a different channel (Qiskit calls it a Pauli error), and it gives a different number. Code step 1 has you write both depolarizing channels and the readout map. A cross-check against Aer\'s density-matrix simulator should then agree to about 10^{-16}. With a matching device in hand, every number later in the project can be checked exactly.',
      },
      {
        title: 'Amplify the noise you cannot switch off',
        workbench: 'code',
        body:
          'You cannot make a device quieter on demand, but you can make it noisier in a controlled way. Global folding replaces the circuit U with U(U^{\\dagger}U)^n. Since U^{\\dagger}U = I, the ideal output is unchanged, but the device now runs \\lambda = 2n + 1 times as many gates, so it suffers \\lambda times the gate noise. The inverse U^{\\dagger} is the gates in reverse order with every rotation angle negated. A CNOT is its own inverse. At L = 6 that gives 12, 36, 60 and 84 gates for \\lambda = 1, 3, 5, 7. The device reads 0.51497, 0.34981, 0.23759 and 0.16136, while the ideal stays 0.70711 at every \\lambda. The hidden assumption is that U^{\\dagger} suffers the same noise as U. On hardware it may not, because the compiler can cancel U^{\\dagger}U unless told not to, and some errors depend on the gate. Code step 2 writes the fold and checks both facts.',
      },
      {
        title: 'Extrapolate back to zero noise',
        workbench: 'lab',
        body:
          'With values y_i at noise scales \\lambda_i, fit a curve and evaluate it at \\lambda = 0. Richardson extrapolation takes the polynomial through every point. Its value at zero is a weighted sum \\sum_i w_i y_i with Lagrange weights w_i = \\prod_{j \\ne i} \\lambda_j/(\\lambda_j - \\lambda_i). For \\lambda = 1, 3, 5 these are 15/8, -5/4 and 3/8, which sum to 1. Worked example, with readout divided out first: 1.875 \\times 0.58281 - 1.25 \\times 0.39589 + 0.375 \\times 0.26889 = 0.69874, which is 0.008 below the ideal 0.70711. A straight line through the same points gives 0.65130. The decay is convex, so a line through the points lies below the curve at \\lambda = 0, and the linear estimate undershoots. An exponential A e^{-b\\lambda} gives 0.70717 here, because two-qubit depolarizing noise decays this correlator almost exactly exponentially. Now the price. Each point carries shot noise, and the weights multiply it. With equal errors \\sigma on each point the Richardson error is \\sigma\\sqrt{\\sum w_i^2} = 2.28\\sigma, so for the same total shots ZNE has a wider error bar than the raw value it corrects. In the Lab, switch between the fits and add \\lambda = 7: the bias falls and the error bar grows.',
      },
      {
        title: 'Readout error does not fold',
        workbench: 'code',
        body:
          'Folding multiplies the gates, but the qubits are still measured once. So readout error is the same at every \\lambda and multiplies every point by the same factor (1 - 2r)^2. Extrapolation keeps that factor. Without correction, even the exponential fit lands on 0.8836 \\times 0.70711 = 0.62485, not on 0.70711. The fix is a separate calibration. Run the empty circuit, whose ideal \\langle Z_0 Z_1\\rangle is exactly 1, and it reads (1 - 2r)^2. Divide every point by that before fitting. This works because these flips are symmetric and independent. A real device has asymmetric flips (a 1 decays to 0 during a slow measurement) and correlated ones, and real readout mitigation inverts a measured confusion matrix or randomises the flips first (TREX). Code step 3 runs 400 repeated experiments of 30,000 shots, and prints the bias and the spread of every fit, with and without the calibration.',
      },
      {
        title: 'Cancel the noise by sampling its inverse',
        workbench: 'code',
        body:
          'PEC removes the noise gate by gate. A Pauli channel acts on a Pauli observable by shrinking it: depolarizing noise multiplies the X, Y and Z parts of one qubit by 1 - p. Its inverse must multiply them by 1/(1 - p), and as a mixture of Paulis \\sum_P q_P\\,P\\rho P that means q_I + 3q = 1 (keep I) and q_I - q = 1/(1 - p) (each of X, Y, Z commutes with itself and anticommutes with the other two). So q = \\tfrac{1}{4}(1 - \\tfrac{1}{1-p}), which is negative: the inverse is not a physical channel. It is a quasi-probability distribution. PEC samples it anyway. After each noisy gate it inserts Pauli P with probability |q_P|/\\gamma, where \\gamma = \\sum|q_P|, and it multiplies that circuit\'s result by \\gamma and by the sign of q_P. The average over many sampled circuits equals the noiseless value exactly. Worked example: \\gamma per RY is (2 + p_1)/(2(1 - p_1)) = 1.00602, and \\gamma per CNOT is (8 + 7p_2)/(8(1 - p_2)) = 1.05799. For six of each, \\gamma = 1.00602^6 \\times 1.05799^6 = 1.4539. Every result is now \\pm\\gamma instead of \\pm 1, so the variance grows by up to \\gamma^2 = 2.11, and PEC needs up to 2.11 times the shots for the same error bar. That bound holds with one shot per sampled circuit. Shots taken on the same circuit share its sign, so they average away the shot noise but not the circuit-to-circuit spread: spend the budget on many circuits with few shots each. Code step 4 builds the weights, checks that the exact mean is the ideal value, and runs the sampler.',
      },
      {
        title: 'When the model is wrong, and what it costs',
        workbench: 'lab',
        body:
          'Both methods assume something about the noise. PEC assumes its model is the device. Real qubits also relax toward |0\\rangle (amplitude damping, the T1 process), which no depolarizing model contains. Add 2\\% relaxation per gate: PEC with the old model is now off by +0.022, and nothing in its own output tells you. On hardware, Pauli twirling (randomly sandwiching each gate between Paulis that cancel) turns any noise into Pauli noise, and the Pauli rates are then learned layer by layer (van den Berg et al., 2023). The model is only as good as that learning and drifts between calibrations. ZNE assumes only that the curve is smooth, but an exponential fit also assumes it decays toward 0. With relaxation it decays toward |00\\rangle instead, so the exponential fit is off by -0.034 while Richardson stays near -0.009. Then the bill, for an error bar of \\pm 0.01 at 6 layers. Richardson ZNE needs about 157,000 shots, because its weights amplify the noise by 2.28. PEC needs about 27,000, so at this depth PEC is the cheaper method. But PEC\'s cost multiplies by about 1.133 per layer on this device: 25 layers cost 22 times the shots of a clean run and 100 layers about 260,000 times. ZNE\'s weights stay the same at any depth, and it pays in bias instead, as the folded points sink toward the noise floor. That exponential is why mitigation stretches today\'s machines and does not replace error correction. The 127-qubit IBM experiment of Kim et al. (2023) used ZNE on circuits of 2880 CNOTs. Classical methods reproduced its results within weeks, so no quantum advantage from mitigated circuits has been established. Code step 5 prints the biases and the shot table.',
      },
    ],
    codeTrack: [
      {
        title: 'A noisy device you can trust',
        goal: 'Write the two depolarizing channels and the readout map, then check that the device gives the ideal 0.70711, gate noise 0.58281, readout factor 0.8836 and a final 0.51497, and that Aer agrees to about 10^{-16}.',
        hint: 'depolarize_1q: out = (1 - 3p/4) rho, then add (p/4) M rho M^dagger for M = on(q, X), on(q, Y), on(q, Z). depolarize_2q: (1 - p) rho + p * trace(rho) * I4 / 4. read_out: C = [[1 - r, r], [r, 1 - r]] and return np.kron(C, C) @ probs. Writing p/3 per Pauli is the Pauli-error channel, a different one.',
        code: `${pyHead('Step 1: a two-qubit noisy device as a density-matrix simulator', '# Write the three noise maps, then compare with Qiskit Aer.')}

${GATES}

def depolarize_1q(rho, q, p):
    """Qiskit's depolarizing_error(p, 1) on qubit q: (1 - p) rho + p (I/2 on q).
    As a Pauli mixture: keep rho with weight 1 - 3p/4, add (p/4) P rho P for
    P = X, Y, Z acting on qubit q."""
    # TODO: build the Pauli mixture
    return rho

def depolarize_2q(rho, p):
    """Qiskit's depolarizing_error(p, 2): (1 - p) rho + p I/4."""
    # TODO
    return rho

def read_out(probs, r):
    """Outcome probabilities after each bit flips independently with probability r."""
    # TODO: a 2x2 flip matrix per qubit, np.kron of the two, applied to probs
    return probs

${RUN}

${STEP1_MAIN}
`,
        solution: `${pyHead('Step 1: a two-qubit noisy device as a density-matrix simulator', '# Write the three noise maps, then compare with Qiskit Aer.')}

${GATES}

${NOISE}

${RUN}

${STEP1_MAIN}
`,
        validate: ({ stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          const ideal = num(stdout, /Ideal\s+<Z0Z1> = ([+-][\d.]+)/)
          const gates = num(stdout, /Gate noise <Z0Z1> = ([+-][\d.]+)/)
          const dev = num(stdout, /Device\s+<Z0Z1> = ([+-][\d.]+)/)
          const diff = num(stdout, /difference ([\d.e+-]+)/)
          if (ideal === null || gates === null || dev === null) return { pass: false, message: 'Print the ideal, gate-noise and device lines.' }
          if (!near(ideal, 0.70711, 2e-5)) return { pass: false, message: `The ideal value should be +0.70711 (cos pi/4); you printed ${ideal}. Do not change the circuit or run().` }
          if (near(gates, ideal, 1e-5)) return { pass: false, message: 'Gate noise changed nothing: depolarize_1q and depolarize_2q still return rho unchanged.' }
          if (near(gates, 0.57917, 3e-4) || (!near(gates, 0.58281, 2e-5) && diff !== null && diff > 1e-3 && diff < 0.02)) {
            return { pass: false, message: `Gate noise gives ${gates}, Aer gives 0.58281. If you weighted each Pauli by p/3, that is a Pauli-error channel: depolarizing keeps 1 - 3p/4 and adds p/4 per Pauli.` }
          }
          if (!near(gates, 0.58281, 2e-5)) return { pass: false, message: `Gate noise should give +0.58281; you have ${gates}. Check both channels against their docstrings.` }
          if (near(dev, gates, 1e-5)) return { pass: false, message: 'Readout changed nothing: read_out still returns probs unchanged.' }
          if (!near(dev, 0.51497, 2e-5)) return { pass: false, message: `With readout the device should give +0.51497, which is 0.8836 times the gate-noise value; you have ${dev}.` }
          if (diff === null || diff > 1e-9) return { pass: false, message: 'Your gate-noise value should agree with Aer to about 1e-16. Check the depolarizing channels.' }
          return { pass: true, message: `Your device matches Aer${diff === 0 ? ' exactly' : ` to ${diff.toExponential(0)}`}. Noise took 0.192 off the answer, 0.124 from gates and 0.068 from readout. Next, amplify the gate noise on purpose.` }
        },
      },
      {
        title: 'Fold the circuit',
        goal: 'Write the circuit inverse and global folding, then show that \\lambda = 1, 3, 5, 7 give 12, 36, 60, 84 gates, the same ideal 0.70711 at every scale, and device values falling from 0.51497 to 0.16136.',
        hint: 'inverse(ops): reversed(ops), and for each ("ry", q, t) emit ("ry", q, -t); a ("cx", 0, 1) stays as it is. fold(ops, scale): n = (scale - 1) // 2, return ops + (inverse(ops) + ops) * n.',
        code: `${pyHead('Step 2: global folding, U (U^dag U)^n', '# Same ideal answer, scale times the gates and the gate noise.')}

${GATES}

${NOISE}

${RUN}

def inverse(ops):
    """U dagger: the ops in reverse order, each RY angle negated (CNOT is its own inverse)."""
    # TODO
    return []

def fold(ops, scale):
    """Global folding: U (U^dag U)^n with scale = 2n + 1."""
    # TODO: n = (scale - 1) // 2, then append (inverse, then ops) n times
    return ops

${STEP2_MAIN}
`,
        solution: `${pyHead('Step 2: global folding, U (U^dag U)^n', '# Same ideal answer, scale times the gates and the gate noise.')}

${GATES}

${NOISE}

${RUN}

${FOLD}

${STEP2_MAIN}
`,
        validate: ({ code: source, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          const rows = [...stdout.matchAll(/lambda = (\d): +(\d+) gates +ideal ([+-][\d.]+) +device ([+-][\d.]+)/g)]
            .map((m) => ({ s: Number(m[1]), n: Number(m[2]), ideal: parseFloat(m[3]), dev: parseFloat(m[4]) }))
          if (rows.length < 4) return { pass: false, message: 'Print one line for lambda = 1, 3, 5 and 7.' }
          const want = { 1: 0.51497, 3: 0.34981, 5: 0.23759, 7: 0.16136 }
          for (const r of rows) {
            if (r.n !== 12 * r.s) return { pass: false, message: `At lambda = ${r.s} the folded circuit should have ${12 * r.s} gates; yours has ${r.n}. fold() must append inverse(ops) + ops (scale - 1) / 2 times.` }
            if (!near(r.ideal, 0.70711, 2e-5)) return { pass: false, message: `At lambda = ${r.s} the ideal value changed to ${r.ideal}. U dagger must reverse the order of the gates and negate every RY angle, or the fold is not the identity.` }
            if (!near(r.dev, want[r.s], 2e-5)) return { pass: false, message: `At lambda = ${r.s} the device should read +${want[r.s].toFixed(5)}; you have ${r.dev}.` }
          }
          if (!/reversed\(|\[::-1\]|\.reverse\(\)/.test(live(source))) {
            return { pass: false, message: 'The numbers match, but inverse() must reverse the order of the gates: (AB)^dagger = B^dagger A^dagger. On this circuit the wrong order happens to give the same values; on most circuits it does not.' }
          }
          return { pass: true, message: 'The ideal value held at 0.70711 while the device decayed to 0.161: the noise axis, with the answer you want at lambda = 0. Next, extrapolate.' }
        },
      },
      {
        title: 'Extrapolate, and pay in shots',
        goal: 'Write the Richardson weights and a fit at \\lambda = 0 for three models. Then measure each fit\'s bias with exact values and its spread over 400 repeated 30,000-shot experiments, with and without the readout calibration.',
        hint: 'richardson_weights: w_i = product over j != i of x_j / (x_j - x_i); for 1, 3, 5 that is 1.875, -1.25, 0.375. extrapolate: "linear" is np.polyfit(scales, values, 1)[1]; "richardson" is richardson_weights(scales) @ values; "exp" is np.exp of the intercept of np.polyfit(scales, np.log(values), 1).',
        code: `${pyHead('Step 3: zero-noise extrapolation, bias against spread', '# Fit the folded points back to lambda = 0, three ways, with shot noise.')}

${GATES}

${NOISE}

${RUN}

${FOLD}

def richardson_weights(scales):
    """Lagrange weights at lambda = 0: the polynomial through every point,
    evaluated at zero, is sum_i w_i y_i with w_i = prod_{j != i} x_j / (x_j - x_i)."""
    # TODO
    return np.zeros(len(scales))

def extrapolate(scales, values, model):
    """The fitted value at lambda = 0. model is "linear", "richardson" or "exp"."""
    scales = np.asarray(scales, dtype=float)
    values = np.asarray(values, dtype=float)
    # TODO: three models
    return values[0]

${STEP3_MAIN}
`,
        solution: `${pyHead('Step 3: zero-noise extrapolation, bias against spread', '# Fit the folded points back to lambda = 0, three ways, with shot noise.')}

${GATES}

${NOISE}

${RUN}

${FOLD}

${EXTRAPOLATE}

${STEP3_MAIN}
`,
        validate: ({ code: source, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          const code = live(source)
          const w = stdout.match(/Richardson weights: ([+-][\d.]+) ([+-][\d.]+) ([+-][\d.]+)/)
          if (!w) return { pass: false, message: 'Print the Richardson weights.' }
          const ws = w.slice(1, 4).map(parseFloat)
          if (!near(ws[0], 1.875, 1e-4) || !near(ws[1], -1.25, 1e-4) || !near(ws[2], 0.375, 1e-4)) {
            return { pass: false, message: `The weights for lambda = 1, 3, 5 are 15/8, -5/4, 3/8; you have ${ws.join(', ')}. Each is a product over the other points of x_j / (x_j - x_i).` }
          }
          const w4 = stdout.match(/weights at 1, 3, 5, 7: ([+-][\d.]+) ([+-][\d.]+) ([+-][\d.]+) ([+-][\d.]+)/)
          if (!w4) return { pass: false, message: 'Print the Richardson weights for 1, 3, 5, 7 as well.' }
          const want4 = [2.1875, -2.1875, 1.3125, -0.3125]
          if (w4.slice(1, 5).some((v, i) => !near(parseFloat(v), want4[i], 1e-4))) {
            return { pass: false, message: `For 1, 3, 5, 7 the weights are +2.1875 -2.1875 +1.3125 -0.3125; you have ${w4.slice(1, 5).join(' ')}. With three points a sign error in x_j / (x_j - x_i) cancels out; with four it shows.` }
          }
          const rows = {}
          for (const m of stdout.matchAll(/^(linear|richardson|exp)\s+(raw|corrected)\s+([+-][\d.]+)\s+([\d.]+)/gm)) {
            rows[`${m[1]} ${m[2]}`] = { bias: parseFloat(m[3]), spread: parseFloat(m[4]) }
          }
          if (Object.keys(rows).length < 6) return { pass: false, message: 'Print the bias and spread for all three models, raw and corrected.' }
          const want = {
            'linear corrected': -0.0558, 'richardson corrected': -0.0084, 'exp corrected': 0.0001,
            'linear raw': -0.1316, 'richardson raw': -0.0897, 'exp raw': -0.0823,
          }
          if (near(rows['linear corrected'].bias, rows['exp corrected'].bias, 1e-6)) return { pass: false, message: 'Every model gives the same answer: extrapolate() still returns the first value. Write all three branches.' }
          for (const [k, b] of Object.entries(want)) {
            if (!near(rows[k].bias, b, 3e-4)) return { pass: false, message: `${k}: the bias should be ${b >= 0 ? '+' : ''}${b.toFixed(4)}; you have ${rows[k].bias}. Check that branch of extrapolate().` }
          }
          if (!(rows['richardson corrected'].spread > rows['linear corrected'].spread * 1.5)) return { pass: false, message: 'Richardson should spread much more than the line: its weights amplify shot noise. Check the trial loop is unchanged.' }
          if (!/polyfit/.test(code)) return { pass: false, message: 'Use np.polyfit for the linear and exponential fits.' }
          return { pass: true, message: `Richardson with calibration: bias ${rows['richardson corrected'].bias}, spread ${rows['richardson corrected'].spread}, against bias -0.1921 for no mitigation. Without calibration no fit gets close, because readout does not fold. Next, cancel the noise instead of extrapolating it.` }
        },
      },
      {
        title: 'Probabilistic error cancellation',
        goal: 'Write the quasi-probabilities of the inverse depolarizing channels, the circuit overhead \\gamma, and the PEC sampler. The exact PEC mean must equal the ideal 0.70711, \\gamma must be 1.4539, and the sampled estimate must land within its error bar.',
        hint: 'quasi_1q: inv = 1/(1-p), q = (1 - inv)/4, I gets (1 + 3 inv)/4. quasi_2q: (I,I) gets (1 + 15 inv)/16, each of the other 15 gets (1 - inv)/16. gamma_of multiplies sum(abs(w.values())) over every gate. In pec_sample, draw each gate\'s term with probabilities abs(w)/sum(abs(w)) and multiply sign by np.sign(w[k]).',
        code: `${pyHead('Step 4: probabilistic error cancellation', '# Invert each gate\'s noise as a signed mixture of Paulis, and sample it.')}

${GATES}

${NOISE}

${RUN}

def quasi_1q(p):
    """Inverse of depolarize_1q(p) as quasi-probabilities over I, X, Y, Z.
    It must shrink nothing on I and stretch X, Y, Z by 1/(1-p):
    qI + 3q = 1 and qI - q = 1/(1-p)."""
    # TODO: solve for qI and q
    return {"I": 1.0, "X": 0.0, "Y": 0.0, "Z": 0.0}

def quasi_2q(p):
    """Inverse of depolarize_2q(p) over the 16 two-qubit Paulis (P on q0, P on q1)."""
    # TODO: (I, I) and the 15 others, each stretched by 1/(1-p)
    return {(a, b): 1.0 if a == b == "I" else 0.0 for a in "IXYZ" for b in "IXYZ"}

def gamma_of(ops, model):
    """The sampling overhead of the whole circuit: the product of sum|q| over every gate."""
    # TODO
    return 1.0

def pec_exact(ops, device, model, cal):
    """The mean of the PEC estimator with no sampling: every noisy gate followed
    by the model's whole quasi-probability map. Readout divided out by cal."""
    def inverse_map(rho, op):
        if op[0] == "ry":
            w = quasi_1q(model["p1"])
            Ms = {P: on(op[1], PAULI[P]) for P in w}
        else:
            w = quasi_2q(model["p2"])
            Ms = {k: on(0, PAULI[k[0]]) @ on(1, PAULI[k[1]]) for k in w}
        return sum(w[k] * Ms[k] @ rho @ Ms[k].conj().T for k in w)
    return zz_of(read_out(run(ops, device, inverse_map), device["readout"])) / cal

def pec_sample(ops, device, model, cal, circuits, shots_each, rng):
    """One value per sampled circuit. After every gate draw one Pauli term with
    probability |q|/gamma_gate, insert it, and multiply the circuit's sign by the
    sign of its q. Run the circuit, take shots_each shots, and return
    gamma * sign * <Z0 Z1> / cal. The mean of the values is the PEC estimate."""
    g = gamma_of(ops, model)
    values = np.empty(circuits)
    for m in range(circuits):
        sampled, sign = list(ops), 1.0
        # TODO: rebuild sampled gate by gate, inserting a drawn Pauli after each
        # gate and multiplying sign by the sign of its weight
        p = read_out(run(sampled, device), device["readout"])
        counts = rng.multinomial(shots_each, p / p.sum())
        values[m] = g * sign * zz_of(counts) / shots_each / cal
    return values

${STEP4_MAIN}
`,
        solution: `${pyHead('Step 4: probabilistic error cancellation', '# Invert each gate\'s noise as a signed mixture of Paulis, and sample it.')}

${GATES}

${NOISE}

${RUN}

${QUASI}

${PEC_SAMPLE}

${STEP4_MAIN}
`,
        validate: ({ code: source, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          const w1 = stdout.match(/1-qubit weights: I ([+-][\d.]+)\s+X ([+-][\d.]+)/)
          const w2 = stdout.match(/2-qubit weights: II ([+-][\d.]+)\s+each of the 15 others ([+-][\d.]+)/)
          if (!w1 || !w2) return { pass: false, message: 'Print the 1-qubit and 2-qubit weights.' }
          if (parseFloat(w1[2]) === 0 && parseFloat(w2[2]) === 0) return { pass: false, message: 'The weights are still the identity. Solve qI + 3q = 1 and qI - q = 1/(1-p).' }
          if (!near(parseFloat(w1[1]), 1.00301, 2e-5) || !near(parseFloat(w1[2]), -0.00100, 2e-5)) return { pass: false, message: `For p1 = 0.004 the 1-qubit weights are I +1.00301 and X, Y, Z -0.00100 each; you have ${w1[1]} and ${w1[2]}.` }
          if (!near(parseFloat(w2[1]), 1.02899, 2e-5) || !near(parseFloat(w2[2]), -0.00193, 2e-5)) return { pass: false, message: `For p2 = 0.03 the 2-qubit weights are II +1.02899 and -0.00193 for each other Pauli; you have ${w2[1]} and ${w2[2]}.` }
          const g = num(stdout, /circuit = ([\d.]+)/)
          if (!near(g, 1.4539, 2e-4)) return { pass: false, message: `gamma for the circuit should be 1.00602^6 x 1.05799^6 = 1.4539; you have ${g}. gamma_of multiplies sum|q| over every gate.` }
          const ex = num(stdout, /Exact PEC mean = ([+-][\d.]+)/)
          if (!near(ex, 0.70711, 2e-5)) return { pass: false, message: `The exact PEC mean should equal the ideal +0.70711; you have ${ex}. The quasi-probabilities do not invert the channel.` }
          const pm = stdout.match(/PEC sampled\s+= ([+-][\d.]+) \+- ([\d.]+)/)
          if (!pm) return { pass: false, message: 'Print the sampled PEC estimate with its error.' }
          const est = parseFloat(pm[1])
          const err = parseFloat(pm[2])
          if (near(est, 0.51497 / 0.8836 * 1.4539, 0.03) && err > 0) return { pass: false, message: 'The estimate is gamma times the noisy value: no Paulis were inserted. Rebuild sampled gate by gate and draw a term after each gate.' }
          if (!(err > 0.004 && err < 0.02) || Math.abs(est - 0.70711) > 4 * err) return { pass: false, message: `PEC gave ${est} +- ${err}, more than four error bars from 0.70711. Check the sign bookkeeping: multiply by np.sign of the drawn weight.` }
          if (!/sign\s*\*=/.test(live(source))) {
            return { pass: false, message: 'Multiply sign by the sign of each drawn weight (sign *= np.sign(w[k])). Here the negative weights are small enough that leaving it out hides inside the error bar, but the estimator is then biased.' }
          }
          return { pass: true, message: `PEC: ${est} +- ${err}, unbiased, with 6000 circuits of 5 shots. Next, break its model and price a deeper circuit.` }
        },
      },
      {
        title: 'Wrong models and the shot bill',
        goal: 'Add 2\\% T1 relaxation per gate and measure each method\'s bias when its model leaves that out. Then write the shot counts for a 0.01 error bar, and print how PEC\'s cost grows from 6 to 100 layers.',
        hint: 'pec_shots: int(np.ceil((gamma / cal / eps) ** 2)). zne_shots: k = len(values); var_one = sum(w^2 * (1 - v^2)) / cal^2; return int(np.ceil(k * var_one / eps ** 2)).',
        code: `${pyHead('Step 5: what the models leave out, and what PEC costs', '# Same device plus T1 relaxation, then the shot bill.')}

${GATES}

${NOISE}

${RUN}

${FOLD}

${EXTRAPOLATE}

${QUASI}

${STEP5_HELPERS_STUB}

${STEP5_MAIN}
`,
        solution: `${pyHead('Step 5: what the models leave out, and what PEC costs', '# Same device plus T1 relaxation, then the shot bill.')}

${GATES}

${NOISE}

${RUN}

${FOLD}

${EXTRAPOLATE}

${QUASI}

${COST}

${STEP5_MAIN}
`,
        validate: ({ stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          const bias = (name) => num(stdout, new RegExp(`ZNE ${name}\\s+bias ([+-][\\d.]+)`))
          const pec = num(stdout, /PEC depolarizing model bias ([+-][\d.]+)/)
          if (!near(bias('exp'), -0.0344, 3e-4) || !near(bias('richardson'), -0.0093, 3e-4) || !near(pec, 0.0225, 3e-4)) {
            return { pass: false, message: 'With T1 0.02 the biases should be about: exponential ZNE -0.0344, Richardson -0.0093, PEC +0.0225. Leave the main block as it is.' }
          }
          const zs = stdout.match(/ZNE Richardson, 6 layers: ([\d,]+)/)
          if (!zs || zs[1] === '0') return { pass: false, message: 'zne_shots still returns 0. The estimate\'s variance is k sum w_i^2 (1 - v_i^2) / (cal^2 N); solve it for N.' }
          const rows = [...stdout.matchAll(/PEC\s+(\d+) layers: gamma\^2 =\s+([\d.]+)\s+shots ([\d,]+)/g)]
            .map((m) => ({ L: Number(m[1]), g2: parseFloat(m[2]), shots: Number(m[3].replace(/,/g, '')) }))
          if (rows.length < 5) return { pass: false, message: 'Print the PEC row for 6, 12, 25, 50 and 100 layers.' }
          if (rows.some((r) => r.shots === 0)) return { pass: false, message: 'pec_shots still returns 0. Each value is plus or minus gamma/cal, so N = (gamma / cal / eps)^2.' }
          const r6 = rows.find((r) => r.L === 6)
          const r100 = rows.find((r) => r.L === 100)
          if (!near(r6.g2, 2.114, 2e-3) || !(r100.g2 > 1e5)) return { pass: false, message: `gamma^2 should be 2.114 at 6 layers and about 2.6e5 at 100; you have ${r6.g2} and ${r100.g2}.` }
          if (Math.abs(r6.shots - 27075) > 30) return { pass: false, message: `At 6 layers PEC needs (1.4539 / 0.8836 / 0.01)^2, about 27,075 shots; you have ${r6.shots}.` }
          const zn = Number(zs[1].replace(/,/g, ''))
          if (Math.abs(zn - 157053) > 200) return { pass: false, message: `Richardson ZNE at 6 layers should need about 157,053 shots; you have ${zn}. Check zne_shots.` }
          return { pass: true, message: `Project done. Each method is honest only about the noise it models, and PEC's bill grows from ${r6.shots.toLocaleString()} shots at 6 layers to ${r100.shots.toLocaleString()} at 100.` }
        },
      },
    ],
    challenges: [
      'Add \\lambda = 7 and fit a quadratic through four points by least squares instead of Richardson. Where does it sit between Richardson\'s bias and its spread?',
      'Local folding: fold only the CNOTs, which carry most of the noise. How many gates does \\lambda = 3 cost now, and how much does the bias change?',
      'Learn the T1 term: Pauli-twirl amplitude damping of strength a and show it becomes a Pauli channel with p_X = p_Y = a/4 and p_Z = (1 - a/2 - \\sqrt{1-a})/2. Add it to the PEC model, insert random Paulis around each gate so the device really is twirled, and check the bias goes back to zero.',
      'Probabilistic error amplification: instead of inverting the noise, sample from the channel at 1.5 and 2 times its strength, then extrapolate. Compare its spread with folding.',
      'Run the same circuit on IBM hardware with the Estimator primitive at resilience levels 0, 1 and 2 (none, readout mitigation, ZNE), and compare with your own numbers. Note that the device has many more error sources than this model.',
      'Read Temme, Bravyi and Gambetta (2017) and match their \\gamma for the depolarizing channel to your (2 + p)/(2(1 - p)).',
    ],
    expectedOutput:
      'Code step 1 prints ideal +0.70711, gate noise +0.58281, device +0.51497, readout factor 0.88360, and agreement with Aer to about 10^{-16}. Step 2 prints 12, 36, 60 and 84 gates, the ideal +0.70711 at every scale, and device values +0.51497, +0.34981, +0.23759 and +0.16136. Step 3 prints weights +1.8750 -1.2500 +0.3750 with \\sqrt{\\sum w^2} = 2.2845 and a calibration of 0.88360. With calibration the biases are -0.0558 linear, -0.0084 Richardson and +0.0001 exponential; without it they are -0.1316, -0.0897 and -0.0823; no mitigation is -0.1921. The spreads are about 0.012 for the line, 0.023 for Richardson and 0.019 for the exponential, against 0.005 for no mitigation. Step 4 prints weights I +1.00301 and X, Y, Z -0.00100, II +1.02899 and -0.00193 for the other 15, \\gamma = 1.00602, 1.05799 and 1.45391, \\gamma^2 = 2.11387, an exact PEC mean of +0.70711, and a sampled PEC estimate from 6000 circuits of 5 shots with an error bar near 0.011, against 0.005 for the raw value with the same 30,000 shots. Step 5 prints biases -0.0552 linear, -0.0093 Richardson, -0.0344 exponential and +0.0225 PEC under T1, then about 157,000 shots for Richardson ZNE, and PEC costs of \\gamma^2 = 2.114 (27,075 shots) at 6 layers rising to about 2.6 \\times 10^5 at 100 layers. In the Lab, the coach walks the same path: raw against ZNE against PEC at equal shots, the readout calibration, Richardson against the line, T1 relaxation, and the depth that makes PEC unaffordable.',
    paper: {
      cite: 'Error mitigation for short-depth quantum circuits by Temme, Bravyi & Gambetta (2017)',
      arxiv: '1612.02058',
    },
}

// Brief, guided code track and lab wiring for one project workspace.
// One module per project so /projects/:slug downloads only its own brief —
// see ../projectWorkspaces.js for the loader that maps slugs to these files.
//
// CONVENTION: the feature map here is Qiskit's ZZFeatureMap with full
// entanglement, exactly the one in lib/quantum/quantumKernel.js, which the Lab
// uses. Both are pinned against Qiskit in quantumKernel.test.js, and the
// dataset generator below reproduces the Lab's random numbers bit for bit, so
// a number printed here is the number the Lab shows.

// A validator must only read the lines the student actually wrote: the starters
// carry the missing code as comments, and a regex over the raw source matches
// those too.
const live = (code) => code.split('\n').filter((line) => !line.trim().startsWith('#')).join('\n')

// ── Python the steps share, built from one string each so they cannot drift ──
const IMPORTS = `import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector`

const MAP = `REPS = 2

def feature_map(x, reps=REPS, entangle=True):
    """|phi(x)>: Hadamards, a phase per coordinate, then a phase on the parity."""
    n = len(x)
    qc = QuantumCircuit(n)
    for _ in range(reps):
        for q in range(n):
            qc.h(q)
        for q in range(n):
            qc.p(2 * x[q], q)
        if entangle:
            for i in range(n):
                for j in range(i + 1, n):
                    qc.cx(i, j)
                    qc.p(2 * (np.pi - x[i]) * (np.pi - x[j]), j)
                    qc.cx(i, j)
    return qc`

const DATA = `GAP = 0.3

def mulberry32(seed):
    """The Lab's generator, so the Lab and this program label the same points."""
    t = seed & 0xFFFFFFFF
    def rnd():
        nonlocal t
        t = (t + 0x6D2B79F5) & 0xFFFFFFFF
        r = ((t ^ (t >> 15)) * (1 | t)) & 0xFFFFFFFF
        r ^= (r + (((r ^ (r >> 7)) * (61 | r)) & 0xFFFFFFFF)) & 0xFFFFFFFF
        return ((r ^ (r >> 14)) & 0xFFFFFFFF) / 4294967296
    return rnd

def ad_hoc(per_class=11):
    """Points whose parity is clearly positive or clearly negative."""
    rnd = mulberry32(123)
    pos, neg = [], []
    tries = 0
    while (len(pos) < per_class or len(neg) < per_class) and tries < 2000:
        tries += 1
        x = np.array([rnd() * 2 * np.pi, rnd() * 2 * np.pi])
        v = parity(x)
        if v > GAP and len(pos) < per_class:
            pos.append(x)
        elif v < -GAP and len(neg) < per_class:
            neg.append(x)
    return np.array(pos + neg), np.array([1] * len(pos) + [-1] * len(neg))

def split(X, y, every=3):
    """Every third point is held out, exactly as the Lab splits it."""
    test = np.arange(len(X)) % every == every - 1
    return X[~test], y[~test], X[test], y[test]`

const KERNELS = `def kernel_matrix(A, B, kfn):
    return np.array([[kfn(a, b) for b in B] for a in A])

def quantum_kernel(x, y, entangle=True):
    sx = Statevector(feature_map(x, entangle=entangle))
    sy = Statevector(feature_map(y, entangle=entangle))
    return float(abs(sx.inner(sy)) ** 2)

def rbf_kernel(x, y, gamma=0.5):
    return float(np.exp(-gamma * np.sum((x - y) ** 2)))

def linear_kernel(x, y):
    return float(np.dot((x - np.pi) / np.pi, (y - np.pi) / np.pi) + 1)`

const PARITY_SOLUTION = `def parity(x):
    """<phi(x)| Z...Z |phi(x)>, the observable the ad hoc labels come from."""
    probs = np.abs(Statevector(feature_map(x)).data) ** 2
    signs = np.array([1 - 2 * (bin(k).count("1") % 2) for k in range(len(probs))])
    return float(probs @ signs)`

const PARITY_STARTER = `def parity(x):
    """<phi(x)| Z...Z |phi(x)>, the observable the ad hoc labels come from."""
    probs = np.abs(Statevector(feature_map(x)).data) ** 2
    # TODO: +1 for every basis state with an even number of ones, -1 for odd,
    # then average those signs over probs.
    # signs = np.array([1 - 2 * (bin(k).count("1") % 2) for k in range(len(probs))])
    # return float(probs @ signs)
    return 0.0`

const ALIGN_SOLUTION = `def alignment(K, y):
    """The cosine between K and the perfect kernel y y^T."""
    return float(y @ K @ y / (len(y) * np.linalg.norm(K)))`

const OVERLAP = `def overlap_circuit(x, y):
    """U(x), then U(y) undone. All zeros comes out with probability k(x, y)."""
    qc = QuantumCircuit(2, 2)
    qc.compose(feature_map(x), inplace=True)
    qc.compose(feature_map(y).inverse(), inplace=True)
    qc.measure([0, 1], [0, 1])
    return qc`

export default {
  slug: 'quantum-kernel-svm',
  level: 'intermediate',
  levelLabel: 'Intermediate',
  tag: 'Machine Learning',
  title: 'Quantum Kernel Methods and the Quantum Support Vector Machine',
  summary:
    'A support vector machine never needs to see a point, only how similar two points are. That number is the kernel, and a quantum computer can supply one no classical machine computes directly: load each point x into a state |\\phi(x)\\rangle and measure the overlap k(x, y) = |\\langle\\phi(x)|\\phi(y)\\rangle|^2. You will build the ZZ feature map gate by gate and check it against the one Qiskit ships, derive the overlap circuit that measures the kernel with a single run, engineer the Havlíček data whose labels come from the feature map itself, and train a least-squares SVM that separates it where a straight line reaches 71 percent. Then comes the part most demonstrations leave out. Every entry of the kernel matrix is a separate circuit, so a set of 22 points costs 210 of them; the estimate from shots is no longer a valid kernel matrix; gate noise squashes every entry toward a fixed value; and as the feature map grows, two unrelated points overlap so little that telling their entries apart takes exponentially many shots. You will measure all four, and see honestly how much of the accuracy the entangling block was actually carrying.',
  estimate: '60 to 80 min',
  concepts: ['Feature map', 'Quantum kernel', 'Overlap circuit', 'Kernel-target alignment', 'Support vector machine', 'Shot noise', 'Kernel concentration'],
  objectives: [
    'Build the ZZ feature map from Hadamards, phase gates and CNOT pairs, and show it reproduces Qiskit\'s own kernel exactly.',
    'Derive the overlap circuit and explain why counting all-zero results measures |\\langle\\phi(x)|\\phi(y)\\rangle|^2 in one run.',
    'Write the closed form of the kernel at one repetition, and show that removing the entangling block leaves a product of cosines a laptop can evaluate.',
    'Engineer the ad hoc dataset from a parity measurement on the feature state, and say plainly why separating it is not evidence of quantum advantage.',
    'Train a least-squares support vector machine on a kernel matrix and beat the straight-line baseline.',
    'Use kernel-target alignment to rank four kernels before training any of them.',
    'Count the circuits and shots a kernel matrix costs, and measure how shot noise, gate noise and concentration each spoil it in a different way.',
  ],
  steps: [
    {
      title: 'Load a point into a quantum state',
      workbench: 'lab',
      body:
        'A feature map is a rule that turns a classical point into a quantum state. The ZZ feature map builds |\\phi(x)\\rangle in three moves, repeated a few times. A Hadamard on every qubit spreads the register evenly over all 2^n basis states. A phase gate P(2x_i) on qubit i multiplies every basis state where that qubit is 1 by e^{2ix_i}, which writes the coordinate into the phases. Then for each pair of qubits a CNOT, a phase P(2(\\pi - x_i)(\\pi - x_j)), and a CNOT again: that sandwich puts a phase on the states where the two qubits disagree, so it encodes the product of the two coordinates. After one repetition the state is (1/\\sqrt{2^n})\\sum_z e^{i f_z(x)}|z\\rangle with f_z(x) = \\sum_i 2x_i z_i + \\sum_{i<j} 2(\\pi - x_i)(\\pi - x_j)(z_i \\oplus z_j). For the point x = (0.7, 2.1) the three angles are 1.400, 4.200 and 5.086. Repeating the block feeds the phases back through the Hadamards, and the state stops being writable as a single line of phases, which is what makes the kernel worth computing on a quantum computer at all. Open the Lab, switch to the Feature map module, and move the repetition slider while you watch the circuit grow.',
    },
    {
      title: 'The kernel is an overlap, and one circuit measures it',
      workbench: 'lab',
      body:
        'The kernel is how much two feature states overlap: k(x, y) = |\\langle\\phi(x)|\\phi(y)\\rangle|^2. Identical points give identical states, so k(x, x) = 1, and points the map drives apart overlap very little. Here is the part that makes it measurable. Write |\\phi(x)\\rangle = U(x)|0\\dots 0\\rangle. Then \\langle\\phi(y)|\\phi(x)\\rangle = \\langle 0|U(y)^\\dagger U(x)|0\\rangle, so k is the squared amplitude the circuit U(y)^\\dagger U(x) leaves on the all-zero string, which is exactly the probability of measuring all zeros. So you build one circuit, run U for x, run U for y backwards, measure, and count how often every bit came back 0. Nothing else in the run matters. With a finite number of shots that count is a binomial draw, so the estimate has standard error \\sqrt{k(1 - k)/M}. At k = 0.2947 and 1,000 shots that is 0.0144, and a real Aer run of 120 repeats spreads by 0.0154.',
    },
    {
      title: 'A closed form, and what the entangling block is actually for',
      workbench: 'code',
      body:
        'At one repetition every gate after the Hadamards is diagonal, so the whole state is a list of phases and the overlap is an average over basis states: k(x, y) = |2^{-n}\\sum_z e^{i(f_z(y) - f_z(x))}|^2. You can evaluate that by hand, and you will check your simulation against it. Now take the entangling sandwich out. The qubits never interact, so the state is a product and the kernel is a product of one-qubit kernels, one per coordinate, at any number of repetitions; at one repetition each factor is \\cos^2(x_i - y_i), an ordinary cosine kernel. A classical computer evaluates that in a few operations for any number of coordinates. So the entangling block is the only part of this feature map doing something a classical machine cannot shortcut, and the honest test of it is not whether the kernel works but whether it beats the same map with the sandwich removed.',
    },
    {
      title: 'Engineer a dataset the kernel can separate',
      workbench: 'lab',
      body:
        'Most data gains nothing from a quantum kernel, so we build data that does. Label each point by a parity measurement on its own feature state: v(x) = \\langle\\phi(x)|Z\\otimes Z|\\phi(x)\\rangle, which is +1 when the two qubits agree and -1 when they disagree, averaged over the state. Call a point class A when v is above +0.3, class B when it is below -0.3, and throw away everything in between so the two classes are cleanly apart. The first training point has v = +0.556, and it is class A. This is the Havlíček construction, and you should be clear about what it proves. The labels were written by the quantum feature map, so the kernel built from that same map was always going to fit them. It demonstrates that the machinery works end to end. It is not evidence that quantum kernels beat classical ones on data anyone collected.',
    },
    {
      title: 'Train on the matrix and nothing else',
      workbench: 'code',
      body:
        'A support vector machine only ever needs the kernel between pairs of points, never the coordinates. That is the kernel trick, and it is why a quantum computer can be dropped into a classical learning algorithm through a single number. Fill the train-train matrix K, then solve the least-squares support vector machine in closed form: (K + \\lambda I)\\alpha = y, where \\lambda keeps the matrix invertible and stops the model chasing noise. A new point is classified by the sign of \\sum_i \\alpha_i k(x, x_i), the vote of every training point weighted by how much its feature state overlaps the new one. A textbook SVM solves a quadratic program instead and keeps only the support vectors; on data this size the two agree closely and the closed form fits in a browser. On the ad hoc set the quantum kernel reaches 100 percent on the held-out points, the straight line 71 percent. Note the result you might not want: the same map with the entangling block removed also reaches 100 percent.',
    },
    {
      title: 'Judge a kernel before you train it',
      workbench: 'code',
      body:
        'Accuracy on seven held-out points cannot separate four kernels. Kernel-target alignment can, and it needs no training at all. Write the perfect kernel for these labels: the matrix whose entry (i, j) is y_i y_j, which is +1 when two points share a class and -1 when they do not. Alignment is the cosine between your kernel matrix and that one: A(K, y) = y^{T} K y / (N \\|K\\|_F), where \\|K\\|_F is the square root of the sum of every squared entry. It is 1 for the perfect kernel, 0 for a kernel that treats every pair alike, and it is the cheapest way to tell whether a feature map suits a dataset. On the ad hoc data the four kernels score 0.360 for the entangled quantum map, 0.225 with the entangling block removed, 0.118 for a classical radial basis function and 0.012 for a straight line. That ordering is the real result of this project, and it says the entangling block helps rather than decides.',
    },
    {
      title: 'What the matrix costs to measure',
      workbench: 'lab',
      body:
        'On a simulator the kernel matrix is one function call. On a device it is one circuit per pair of points. For 15 training points that is 105 circuits for the training matrix, plus 7 times 15 for the test rows, so 210 circuits and 210,000 shots at 1,000 shots each; double the dataset and the bill goes up fourfold. Each circuit runs the map twice, so at two repetitions on two qubits it holds 8 CNOTs as written. A compiler does better: the last CNOT of U(x) meets the first CNOT of U(y) undone and the pair cancels, which is the 6 Qiskit reports at optimisation level 1. At level 2 it gets to 3, by rebuilding the whole thing as a general two-qubit gate, which never needs more than three CNOTs. That last trick is particular to two qubits and does not survive a wider map. Then there is a subtler cost. An exact kernel matrix is positive semidefinite, meaning every eigenvalue is at least zero, because it is a matrix of inner products. Estimate each entry from shots and that stops being true: on a perfect device, 100 shots per entry give this matrix a smallest eigenvalue of -0.108. The solver is then fitting something no feature map could have produced.',
    },
    {
      title: 'Noise, and the ceiling nobody can raise',
      workbench: 'lab',
      body:
        'Gate noise does something different, and more predictable. If the circuit survives untouched with probability F and otherwise leaves the register random, the all-zero share becomes F k + (1 - F)/4, and readout error mixes in a little of the other three outcomes. Both are straight lines in k, so the whole kernel is squashed toward 0.25: a flat bias that more shots cannot remove, and one you can undo if you know the device. At 3 percent depolarising error on each CNOT and 3 percent readout error, an Aer noise model measures the squashing as 0.731k + 0.067, and the model above predicts 0.733k + 0.067 once you remember that a maximally mixed two-qubit state is still the right one a sixteenth of the time. Costing it as (1 - 0.03) per gate instead predicts 0.693, too pessimistic. And the surprise: the accuracy does not move. An affine squashing of a kernel barely changes which side of zero the decision lands on. The limit that actually bites needs no noise at all. As the feature map takes more qubits, two unrelated points overlap by roughly 2^{-n} and the spread between entries shrinks with it, so the shots needed to tell one entry from another climb like 4^{n}. This is kernel concentration, it happens on a perfect device, and it is why no one estimates a large quantum kernel pair by pair. Proven quantum advantages in learning do exist, on problems built from discrete logarithms; this feature map is not one of them.',
    },
  ],
  codeTrack: [
    {
      title: 'Build the feature map and prove it is the right one',
      goal: 'Write the entangling block of the feature map, and the closed form of the kernel at one repetition. Both must agree with Qiskit to better than one part in a billion.',
      hint: 'The sandwich is qc.cx(i, j); qc.p(2 * (np.pi - x[i]) * (np.pi - x[j]), j); qc.cx(i, j). In closed_form_kernel, add 2*(y[i]-x[i]) to the phase when bit i is set, and the cross term when bits i and j differ; then return the squared modulus of the average of exp(1j*phase).',
      code: `# Step 1: the ZZ feature map, and a closed form to check it against
# The map: Hadamards make an even superposition, a phase gate writes each
# coordinate into the phases, and a CNOT-phase-CNOT sandwich writes the product
# of two coordinates. At one repetition everything after the Hadamards is
# diagonal, so the kernel has a closed form you can write down by hand.
${IMPORTS}
from qiskit.circuit.library import zz_feature_map

REPS = 2

def feature_map(x, reps=REPS, entangle=True):
    """|phi(x)>: Hadamards, a phase per coordinate, then a phase on the parity."""
    n = len(x)
    qc = QuantumCircuit(n)
    for _ in range(reps):
        for q in range(n):
            qc.h(q)
        for q in range(n):
            qc.p(2 * x[q], q)
        if entangle:
            for i in range(n):
                for j in range(i + 1, n):
                    pass
                    # TODO: the entangling sandwich for the pair (i, j)
                    # qc.cx(i, j)
                    # qc.p(2 * (np.pi - x[i]) * (np.pi - x[j]), j)
                    # qc.cx(i, j)
    return qc

def closed_form_kernel(x, y, entangle=True):
    """k(x, y) at one repetition, as an average over the 2^n basis states."""
    n = len(x)
    total = 0j
    for z in range(2 ** n):
        phase = 0.0
        for i in range(n):
            zi = (z >> i) & 1
            # TODO: each coordinate contributes when its bit is set
            # if zi:
            #     phase += 2 * (y[i] - x[i])
            if not entangle:
                continue
            for j in range(i + 1, n):
                # TODO: the cross term contributes when the two bits differ
                # if zi ^ ((z >> j) & 1):
                #     phase += 2 * ((np.pi - y[i]) * (np.pi - y[j])
                #                   - (np.pi - x[i]) * (np.pi - x[j]))
                pass
        total += np.exp(1j * phase)
    return float(abs(total / 2 ** n) ** 2)

x = np.array([0.7, 2.1])
print("One repetition, gate by gate:")
one = feature_map(x, reps=1)
for inst in one.data:
    qubits = [one.find_bit(q).index for q in inst.qubits]
    args = ", ".join(f"{float(p):.3f}" for p in inst.params)
    print(f"   {inst.operation.name:<3} q{qubits}" + (f"  angle {args}" if args else ""))
print("CX gates:", feature_map(x).count_ops().get("cx", 0), " depth:", feature_map(x).depth())

def kernel(a, b, fm=feature_map, **kw):
    return float(abs(Statevector(fm(a, **kw)).inner(Statevector(fm(b, **kw)))) ** 2)

def qiskit_map(a, reps=REPS):
    return zz_feature_map(2, reps=reps, entanglement="full").assign_parameters(list(a))

rng = np.random.default_rng(0)
gap_qiskit = gap_closed = 0.0
for _ in range(200):
    a, b = rng.uniform(0, 2 * np.pi, 2), rng.uniform(0, 2 * np.pi, 2)
    gap_qiskit = max(gap_qiskit, abs(kernel(a, b) - kernel(a, b, qiskit_map)))
    gap_closed = max(gap_closed, abs(kernel(a, b, reps=1) - closed_form_kernel(a, b)))
print(f"Largest kernel gap from Qiskit's own zz_feature_map: {gap_qiskit:.2e}")
print(f"Largest kernel gap from the one-repetition closed form: {gap_closed:.2e}")
`,
      solution: `# Step 1: the ZZ feature map, and a closed form to check it against
${IMPORTS}
from qiskit.circuit.library import zz_feature_map

${MAP}

def closed_form_kernel(x, y, entangle=True):
    """k(x, y) at one repetition, as an average over the 2^n basis states."""
    n = len(x)
    total = 0j
    for z in range(2 ** n):
        phase = 0.0
        for i in range(n):
            zi = (z >> i) & 1
            if zi:
                phase += 2 * (y[i] - x[i])
            if not entangle:
                continue
            for j in range(i + 1, n):
                if zi ^ ((z >> j) & 1):
                    phase += 2 * ((np.pi - y[i]) * (np.pi - y[j])
                                  - (np.pi - x[i]) * (np.pi - x[j]))
        total += np.exp(1j * phase)
    return float(abs(total / 2 ** n) ** 2)

x = np.array([0.7, 2.1])
print("One repetition, gate by gate:")
one = feature_map(x, reps=1)
for inst in one.data:
    qubits = [one.find_bit(q).index for q in inst.qubits]
    args = ", ".join(f"{float(p):.3f}" for p in inst.params)
    print(f"   {inst.operation.name:<3} q{qubits}" + (f"  angle {args}" if args else ""))
print("CX gates:", feature_map(x).count_ops().get("cx", 0), " depth:", feature_map(x).depth())

def kernel(a, b, fm=feature_map, **kw):
    return float(abs(Statevector(fm(a, **kw)).inner(Statevector(fm(b, **kw)))) ** 2)

def qiskit_map(a, reps=REPS):
    return zz_feature_map(2, reps=reps, entanglement="full").assign_parameters(list(a))

rng = np.random.default_rng(0)
gap_qiskit = gap_closed = 0.0
for _ in range(200):
    a, b = rng.uniform(0, 2 * np.pi, 2), rng.uniform(0, 2 * np.pi, 2)
    gap_qiskit = max(gap_qiskit, abs(kernel(a, b) - kernel(a, b, qiskit_map)))
    gap_closed = max(gap_closed, abs(kernel(a, b, reps=1) - closed_form_kernel(a, b)))
print(f"Largest kernel gap from Qiskit's own zz_feature_map: {gap_qiskit:.2e}")
print(f"Largest kernel gap from the one-repetition closed form: {gap_closed:.2e}")
`,
      validate: ({ code: source, stdout, stderr }) => {
        if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
        const code = live(source)
        if (!/\.cx\s*\(/.test(code)) return { pass: false, message: 'The feature map has no CNOT in it. Add the entangling sandwich for the pair (i, j).' }
        if (!/np\.pi\s*-\s*x\[i\]/.test(code)) return { pass: false, message: 'The entangling phase is 2 * (np.pi - x[i]) * (np.pi - x[j]), applied to qubit j between the two CNOTs.' }
        const cx = stdout.match(/CX gates:\s*(\d+)/)
        if (!cx || Number(cx[1]) !== 4) return { pass: false, message: `The two-repetition map should hold 4 CNOTs and it holds ${cx ? cx[1] : 'none'}. Each repetition needs a CNOT on each side of the phase.` }
        const q = stdout.match(/gap from Qiskit's own zz_feature_map:\s*([\d.e+-]+)/)
        if (!q || parseFloat(q[1]) > 1e-9) return { pass: false, message: `Your kernel differs from Qiskit's zz_feature_map by ${q ? q[1] : 'an unknown amount'}. Check the angle: it is 2 * x, not x, and the cross term uses pi minus each coordinate.` }
        const c = stdout.match(/gap from the one-repetition closed form:\s*([\d.e+-]+)/)
        if (!c || parseFloat(c[1]) > 1e-9) return { pass: false, message: `The closed form is off by ${c ? c[1] : 'an unknown amount'}. Each set bit adds 2*(y[i]-x[i]); each pair of differing bits adds the difference of the two cross terms.` }
        return { pass: true, message: 'Your feature map is Qiskit\'s, to fifteen decimal places, and your closed form agrees with the simulator.' }
      },
    },
    {
      title: 'Measure the kernel the way a device does',
      goal: 'Write the overlap circuit and estimate the kernel from shots on Aer. The spread over repeated runs must match the predicted standard error.',
      hint: 'Compose feature_map(x), then feature_map(y).inverse(), then measure both qubits. k is the share of "00" outcomes. Run one long job with memory=True and slice it into repeats rather than launching 120 jobs.',
      code: `# Step 2: the kernel as a measurement, not a calculation
# k(x, y) = |<0|U(y)^dagger U(x)|0>|^2, so running U for x, then U for y
# backwards, and counting the all-zero results measures the kernel directly.
# The count is a binomial draw, so the estimate carries sqrt(k(1-k)/shots).
${IMPORTS}
from qiskit_aer import AerSimulator

${MAP}

def exact_kernel(x, y):
    return float(abs(Statevector(feature_map(x)).inner(Statevector(feature_map(y)))) ** 2)

def overlap_circuit(x, y):
    """U(x), then U(y) undone. All zeros comes out with probability k(x, y)."""
    qc = QuantumCircuit(2, 2)
    # TODO: compose the two halves, in this order
    # qc.compose(feature_map(x), inplace=True)
    # qc.compose(feature_map(y).inverse(), inplace=True)
    qc.measure([0, 1], [0, 1])
    return qc

SIM = AerSimulator()

def sampled_kernel(x, y, shots=1000):
    counts = SIM.run(overlap_circuit(x, y), shots=shots, seed_simulator=3).result().get_counts()
    # TODO: the kernel is the share of shots that came back all zeros
    # return counts.get("00", 0) / shots
    return 0.0

a = np.array([0.7, 2.1])
b = np.array([2.5, 1.0])
c = np.array([4.2, 5.3])

for name, (p, q) in {"k(a, a)": (a, a), "k(a, b)": (a, b), "k(a, c)": (a, c)}.items():
    k = exact_kernel(p, q)
    print(f"{name} exact {k:.4f}   sampled {sampled_kernel(p, q):.4f}   predicted error {np.sqrt(k*(1-k)/1000):.4f}")

# 120 repeats of each budget, as one job split up afterwards: a shot is a shot,
# so one job of 120 * shots is 120 independent experiments and runs far faster.
REPEATS = 120
k = exact_kernel(a, b)
circ = overlap_circuit(a, b)
for shots in (250, 1000, 4000):
    memory = SIM.run(circ, shots=REPEATS * shots, memory=True, seed_simulator=11).result().get_memory()
    draws = [memory[i * shots:(i + 1) * shots].count("00") / shots for i in range(REPEATS)]
    print(f"{shots:>5} shots: spread {np.std(draws):.4f}, predicted {np.sqrt(k*(1-k)/shots):.4f}")
`,
      solution: `# Step 2: the kernel as a measurement, not a calculation
${IMPORTS}
from qiskit_aer import AerSimulator

${MAP}

def exact_kernel(x, y):
    return float(abs(Statevector(feature_map(x)).inner(Statevector(feature_map(y)))) ** 2)

${OVERLAP}

SIM = AerSimulator()

def sampled_kernel(x, y, shots=1000):
    counts = SIM.run(overlap_circuit(x, y), shots=shots, seed_simulator=3).result().get_counts()
    return counts.get("00", 0) / shots

a = np.array([0.7, 2.1])
b = np.array([2.5, 1.0])
c = np.array([4.2, 5.3])

for name, (p, q) in {"k(a, a)": (a, a), "k(a, b)": (a, b), "k(a, c)": (a, c)}.items():
    k = exact_kernel(p, q)
    print(f"{name} exact {k:.4f}   sampled {sampled_kernel(p, q):.4f}   predicted error {np.sqrt(k*(1-k)/1000):.4f}")

REPEATS = 120
k = exact_kernel(a, b)
circ = overlap_circuit(a, b)
for shots in (250, 1000, 4000):
    memory = SIM.run(circ, shots=REPEATS * shots, memory=True, seed_simulator=11).result().get_memory()
    draws = [memory[i * shots:(i + 1) * shots].count("00") / shots for i in range(REPEATS)]
    print(f"{shots:>5} shots: spread {np.std(draws):.4f}, predicted {np.sqrt(k*(1-k)/shots):.4f}")
`,
      validate: ({ code: source, stdout, stderr }) => {
        if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
        const code = live(source)
        if (!/\.inverse\s*\(/.test(code)) return { pass: false, message: 'The second half of the circuit is feature_map(y).inverse(), not feature_map(y). Without the inverse you are measuring something else entirely.' }
        if (!/\.measure\s*\(/.test(code)) return { pass: false, message: 'Measure both qubits into the two classical bits, or there are no counts to read.' }
        const self = stdout.match(/k\(a, a\)\s+exact\s+([\d.]+)\s+sampled\s+([\d.]+)/)
        if (!self) return { pass: false, message: 'Print the three kernel lines so they can be checked.' }
        if (Math.abs(parseFloat(self[2]) - 1) > 0.02) {
          return { pass: false, message: `A point against itself should come back at 1.00 and yours gives ${self[2]}. U(x) followed by U(x) undone is the identity, so every shot should be all zeros.` }
        }
        const ab = stdout.match(/k\(a, b\)\s+exact\s+([\d.]+)\s+sampled\s+([\d.]+)/)
        if (!ab || Math.abs(parseFloat(ab[2]) - parseFloat(ab[1])) > 0.06) {
          return { pass: false, message: `The sampled value ${ab ? ab[2] : 'is missing'} is too far from the exact ${ab ? ab[1] : ''}. Count only the all-zero outcomes and divide by the shots.` }
        }
        const rows = [...stdout.matchAll(/(\d+) shots: spread ([\d.]+), predicted ([\d.]+)/g)]
        if (rows.length < 3) return { pass: false, message: 'Print the spread against the predicted error for all three shot budgets.' }
        for (const [, n, got, want] of rows) {
          if (Math.abs(parseFloat(got) - parseFloat(want)) > 0.4 * parseFloat(want)) {
            return { pass: false, message: `At ${n} shots the spread ${got} does not match the predicted ${want}. Each repeat must use its own block of shots, not the same counts reused.` }
          }
        }
        return { pass: true, message: 'One circuit, one kernel entry, and the shot noise lands exactly where the binomial says it should.' }
      },
    },
    {
      title: 'Engineer the data, and rank the kernels before training',
      goal: 'Write the parity observable that labels the ad hoc data, and the kernel-target alignment. The four kernels must come out in the order the alignment predicts.',
      hint: 'parity: the sign of a basis state is +1 when it has an even number of ones, so signs @ probs is the expectation. alignment: y @ K @ y divided by len(y) times np.linalg.norm(K), which is the Frobenius norm.',
      code: `# Step 3: data built for the kernel, and a way to judge a kernel for free
# Label a point by the parity of its own feature state: clearly positive is
# class A, clearly negative is class B, and the band in between is discarded.
# Then score four kernels with alignment, which needs no training at all.
${IMPORTS}

${MAP}

${PARITY_STARTER}

${DATA}

${KERNELS}

def alignment(K, y):
    """The cosine between K and the perfect kernel y y^T."""
    # TODO: y . K . y, divided by the number of points times the Frobenius norm
    # return float(y @ K @ y / (len(y) * np.linalg.norm(K)))
    return 0.0

X, y = ad_hoc()
if len(X) < 22:
    print(f"Only {len(X)} points were labelled: parity must return the ZZ expectation, not 0.")
    raise SystemExit

Xtr, ytr, Xte, yte = split(X, y)
print(f"Ad hoc data: {len(Xtr)} train, {len(Xte)} test, {int((ytr == 1).sum())} of the training points in class A")
print(f"Parity of the first training point: {parity(Xtr[0]):+.3f}  (label {ytr[0]:+d})")

KERNELS = {
    "quantum ZZ": lambda p, q: quantum_kernel(p, q),
    "ZZ, no entangling": lambda p, q: quantum_kernel(p, q, entangle=False),
    "classical RBF": rbf_kernel,
    "classical linear": linear_kernel,
}
for name, kfn in KERNELS.items():
    print(f"Alignment, {name:<18}: {alignment(kernel_matrix(Xtr, Xtr, kfn), ytr):.3f}")
`,
      solution: `# Step 3: data built for the kernel, and a way to judge a kernel for free
${IMPORTS}

${MAP}

${PARITY_SOLUTION}

${DATA}

${KERNELS}

${ALIGN_SOLUTION}

X, y = ad_hoc()
if len(X) < 22:
    print(f"Only {len(X)} points were labelled: parity must return the ZZ expectation, not 0.")
    raise SystemExit

Xtr, ytr, Xte, yte = split(X, y)
print(f"Ad hoc data: {len(Xtr)} train, {len(Xte)} test, {int((ytr == 1).sum())} of the training points in class A")
print(f"Parity of the first training point: {parity(Xtr[0]):+.3f}  (label {ytr[0]:+d})")

KERNELS = {
    "quantum ZZ": lambda p, q: quantum_kernel(p, q),
    "ZZ, no entangling": lambda p, q: quantum_kernel(p, q, entangle=False),
    "classical RBF": rbf_kernel,
    "classical linear": linear_kernel,
}
for name, kfn in KERNELS.items():
    print(f"Alignment, {name:<18}: {alignment(kernel_matrix(Xtr, Xtr, kfn), ytr):.3f}")
`,
      validate: ({ code: source, stdout, stderr }) => {
        if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
        const code = live(source)
        if (/Only \d+ points were labelled/.test(stdout)) {
          return { pass: false, message: 'parity returns 0 for every point, so nothing clears the gap and there is no dataset. Average the sign of each basis state, +1 for an even number of ones, over the probabilities.' }
        }
        if (!/np\.linalg\.norm/.test(code)) return { pass: false, message: 'Alignment divides by the Frobenius norm of K, which is np.linalg.norm(K).' }
        const first = stdout.match(/Parity of the first training point:\s*([+-][\d.]+)/)
        if (!first || Math.abs(parseFloat(first[1]) - 0.556) > 0.002) {
          return { pass: false, message: `The first training point should have parity +0.556 and yours gives ${first ? first[1] : 'nothing'}. The sign is +1 when the basis state has an even number of ones.` }
        }
        const rows = Object.fromEntries([...stdout.matchAll(/Alignment, (.+?)\s*:\s*([\d.]+)/g)].map((m) => [m[1].trim(), parseFloat(m[2])]))
        if (Object.keys(rows).length < 4) return { pass: false, message: 'Print the alignment of all four kernels.' }
        if (Math.abs(rows['quantum ZZ'] - 0.36) > 0.01) {
          return { pass: false, message: `The entangled quantum kernel should align at 0.360 and yours gives ${rows['quantum ZZ']}. Dividing by the number of points squared instead of by N times the norm is the usual slip.` }
        }
        if (!(rows['quantum ZZ'] > rows['ZZ, no entangling'] && rows['ZZ, no entangling'] > rows['classical RBF'] && rows['classical RBF'] > rows['classical linear'])) {
          return { pass: false, message: 'The four alignments should fall in the order quantum, then no entangling, then RBF, then linear. Check that each kernel is being given the training points only.' }
        }
        return { pass: true, message: `Alignment ranks them without training anything: ${rows['quantum ZZ']} for the entangled map against ${rows['classical linear']} for a straight line.` }
      },
    },
    {
      title: 'Train the machine, and count what it cost',
      goal: 'Solve the least-squares SVM for all four kernels and report the circuits a device would need. The quantum kernel should reach 100 percent where the straight line does not.',
      hint: 'alpha = np.linalg.solve(Ktr + lam * np.eye(len(y)), y), then predict with np.sign(Kte @ alpha). The test matrix has one row per test point and one column per training point.',
      code: `# Step 4: the kernel trick, in four lines of linear algebra
# An SVM never needs a coordinate, only the kernel between pairs. Solve the
# least-squares form in closed form, classify by the sign of the weighted vote,
# and count how many circuits a real device would have had to run.
${IMPORTS}

${MAP}

${PARITY_SOLUTION}

${DATA}

${KERNELS}

${ALIGN_SOLUTION}

LAMBDA = 0.01

def train_lssvm(K, y, lam=LAMBDA):
    """Solve (K + lam I) alpha = y."""
    # TODO: one call to np.linalg.solve
    # return np.linalg.solve(K + lam * np.eye(len(y)), y)
    return np.zeros(len(y))

def score(kfn):
    Ktr = kernel_matrix(Xtr, Xtr, kfn)
    alpha = train_lssvm(Ktr, ytr)
    train = float(np.mean(np.sign(Ktr @ alpha) == ytr))
    # TODO: the test rows are kernels between each test point and every
    # training point, in that order.
    # test = float(np.mean(np.sign(kernel_matrix(Xte, Xtr, kfn) @ alpha) == yte))
    test = 0.0
    return alignment(Ktr, ytr), train, test

X, y = ad_hoc()
Xtr, ytr, Xte, yte = split(X, y)

KERNELS = {
    "quantum ZZ": lambda p, q: quantum_kernel(p, q),
    "ZZ, no entangling": lambda p, q: quantum_kernel(p, q, entangle=False),
    "classical RBF": rbf_kernel,
    "classical linear": linear_kernel,
}
print(f"{'kernel':<18} {'align':>6} {'train':>7} {'test':>7}")
for name, kfn in KERNELS.items():
    a, tr, te = score(kfn)
    print(f"{name:<18} {a:>6.3f} {tr*100:>6.0f}% {te*100:>6.0f}%")

n_tr, n_te = len(Xtr), len(Xte)
circuits = n_tr * (n_tr - 1) // 2 + n_te * n_tr
print(f"Circuits for one kernel matrix: {circuits} ({n_tr*(n_tr-1)//2} train pairs, {n_te*n_tr} test pairs)")
print(f"At 1,000 shots each that is {circuits * 1000:,} shots, and it grows with the square of the dataset.")
`,
      solution: `# Step 4: the kernel trick, in four lines of linear algebra
${IMPORTS}

${MAP}

${PARITY_SOLUTION}

${DATA}

${KERNELS}

${ALIGN_SOLUTION}

LAMBDA = 0.01

def train_lssvm(K, y, lam=LAMBDA):
    """Solve (K + lam I) alpha = y."""
    return np.linalg.solve(K + lam * np.eye(len(y)), y)

def score(kfn):
    Ktr = kernel_matrix(Xtr, Xtr, kfn)
    alpha = train_lssvm(Ktr, ytr)
    train = float(np.mean(np.sign(Ktr @ alpha) == ytr))
    test = float(np.mean(np.sign(kernel_matrix(Xte, Xtr, kfn) @ alpha) == yte))
    return alignment(Ktr, ytr), train, test

X, y = ad_hoc()
Xtr, ytr, Xte, yte = split(X, y)

KERNELS = {
    "quantum ZZ": lambda p, q: quantum_kernel(p, q),
    "ZZ, no entangling": lambda p, q: quantum_kernel(p, q, entangle=False),
    "classical RBF": rbf_kernel,
    "classical linear": linear_kernel,
}
print(f"{'kernel':<18} {'align':>6} {'train':>7} {'test':>7}")
for name, kfn in KERNELS.items():
    a, tr, te = score(kfn)
    print(f"{name:<18} {a:>6.3f} {tr*100:>6.0f}% {te*100:>6.0f}%")

n_tr, n_te = len(Xtr), len(Xte)
circuits = n_tr * (n_tr - 1) // 2 + n_te * n_tr
print(f"Circuits for one kernel matrix: {circuits} ({n_tr*(n_tr-1)//2} train pairs, {n_te*n_tr} test pairs)")
print(f"At 1,000 shots each that is {circuits * 1000:,} shots, and it grows with the square of the dataset.")
`,
      validate: ({ code: source, stdout, stderr }) => {
        if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
        const code = live(source)
        if (!/np\.linalg\.solve/.test(code)) return { pass: false, message: 'Solve the model with np.linalg.solve(K + lam * np.eye(len(y)), y).' }
        if (!/kernel_matrix\s*\(\s*Xte\s*,\s*Xtr/.test(code)) return { pass: false, message: 'The test matrix is kernel_matrix(Xte, Xtr, kfn): one row per test point, one column per training point. The other way round will not multiply with alpha.' }
        const rows = Object.fromEntries([...stdout.matchAll(/^(\S.*?)\s{2,}([\d.]+)\s+(\d+)%\s+(\d+)%$/gm)]
          .map((m) => [m[1].trim(), { align: parseFloat(m[2]), train: Number(m[3]), test: Number(m[4]) }]))
        if (Object.keys(rows).length < 4) return { pass: false, message: 'Print one row per kernel with its alignment, train accuracy and test accuracy.' }
        if (rows['quantum ZZ'].test < 90) {
          return { pass: false, message: `The quantum kernel reaches ${rows['quantum ZZ'].test}% and should reach 100% on data labelled by its own feature map. Check that alpha comes from the training matrix alone.` }
        }
        if (rows['classical linear'].test > 85) {
          return { pass: false, message: `A straight line scores ${rows['classical linear'].test}%, which is too high for the ad hoc data. Check the labels: they come from the parity of the feature state, not from the coordinates.` }
        }
        const circuits = stdout.match(/Circuits for one kernel matrix:\s*(\d+)/)
        if (!circuits || Number(circuits[1]) !== 210) return { pass: false, message: `A device needs 210 circuits here and you reported ${circuits ? circuits[1] : 'none'}: 105 for the training pairs and 105 for the test rows.` }
        return { pass: true, message: `The quantum kernel took ${rows['quantum ZZ'].test}% of the held-out points where a line took ${rows['classical linear'].test}%. Note the row above it: the map without entangling did just as well.` }
      },
    },
    {
      title: 'Run it on a noisy device, and find the real ceiling',
      goal: 'Measure the whole kernel matrix through an Aer noise model, fit the squashing it causes, compare that with the prediction, and show that shot noise alone stops the matrix being a kernel.',
      hint: 'np.polyfit(exact_off_diagonal, measured_off_diagonal, 1) gives the slope and intercept. The predicted slope is (1 - eps2*15/16)**8 times ((1-r)**2 - (1-(1-r)**2)/3).',
      code: `# Step 5: what a device actually returns
# Two things spoil a measured kernel, and they are not the same thing. Gate
# noise squashes every entry toward 0.25, an affine bias more shots cannot
# remove. Shot noise scatters the entries, which costs the matrix the one
# property that made it a kernel: every eigenvalue at least zero.
${IMPORTS}
from qiskit_aer import AerSimulator
from qiskit_aer.noise import NoiseModel, depolarizing_error, ReadoutError
import matplotlib.pyplot as plt

${MAP}

${PARITY_SOLUTION}

${DATA}

${KERNELS}

${OVERLAP}

EPS2, READOUT, SHOTS, LAMBDA = 0.03, 0.03, 500, 0.01

noise = NoiseModel()
noise.add_all_qubit_quantum_error(depolarizing_error(EPS2, 2), ["cx"])
noise.add_all_qubit_readout_error(ReadoutError([[1 - READOUT, READOUT], [READOUT, 1 - READOUT]]))
SIM = AerSimulator(noise_model=noise, basis_gates=noise.basis_gates + ["h", "p", "cx"])
PERFECT = AerSimulator()

def measured_matrix(A, B, symmetric, backend=SIM, shots=SHOTS, seed=5):
    """One circuit per pair, all of them submitted as a single job."""
    pairs = [(i, j) for i in range(len(A)) for j in range(len(B)) if not symmetric or j < i]
    results = backend.run([overlap_circuit(A[i], B[j]) for i, j in pairs], shots=shots, seed_simulator=seed).result()
    K = np.eye(len(A)) if symmetric else np.zeros((len(A), len(B)))
    for n, (i, j) in enumerate(pairs):
        # TODO: read the share of all-zero outcomes for this pair into K
        # v = results.get_counts(n).get("00", 0) / shots
        # K[i][j] = v
        # if symmetric:
        #     K[j][i] = v
        pass
    return K

X, y = ad_hoc()
Xtr, ytr, Xte, yte = split(X, y)

exact_tr = kernel_matrix(Xtr, Xtr, quantum_kernel)
noisy_tr = measured_matrix(Xtr, Xtr, True)
noisy_te = measured_matrix(Xte, Xtr, False)

off = ~np.eye(len(Xtr), dtype=bool)
slope, intercept = np.polyfit(exact_tr[off], noisy_tr[off], 1)
CX = 8   # CX gates in the circuit as written, which is what Aer runs
crude = (1 - EPS2) ** CX * (1 - 2 * READOUT) ** 2
# A maximally mixed two-qubit state is still the right one a sixteenth of the
# time, so each CNOT survives with probability 1 - EPS2*15/16, not 1 - EPS2.
survival = (1 - EPS2 * 15 / 16) ** CX
hit = (1 - READOUT) ** 2
miss = (1 - hit) / 3
if slope < 0.05:
    print(f"Measured squashing:  slope {slope:.3f}: the matrix is still empty, so nothing can be fitted.")
    raise SystemExit
print(f"Measured squashing:  slope {slope:.3f}, intercept {intercept:.3f}")
print(f"Naive prediction:    slope {crude:.3f}  (too pessimistic)")
print(f"Correct prediction:  slope {survival*(hit-miss):.3f}, intercept {(1-survival)/4*(hit-miss)+miss:.3f}")
print(f"An exact 0.9 would be reported as {slope*0.9+intercept:.3f}, and an exact 0.1 as {slope*0.1+intercept:.3f}")

print(f"Smallest eigenvalue, exact:                     {np.linalg.eigvalsh(exact_tr).min():+.4f}")
print(f"Smallest eigenvalue, noisy device:              {np.linalg.eigvalsh(noisy_tr).min():+.4f}")
for shots in (100, 500):
    K = measured_matrix(Xtr, Xtr, True, backend=PERFECT, shots=shots, seed=8)
    print(f"Smallest eigenvalue, perfect device, {shots:>3} shots: {np.linalg.eigvalsh(K).min():+.4f}")

def test_accuracy(Ktr, Kte):
    alpha = np.linalg.solve(Ktr + LAMBDA * np.eye(len(ytr)), ytr)
    return float(np.mean(np.sign(Kte @ alpha) == yte))

undo = lambda K: (K - intercept) / slope
print(f"Test accuracy: exact {test_accuracy(exact_tr, kernel_matrix(Xte, Xtr, quantum_kernel))*100:.0f}%, "
      f"measured {test_accuracy(noisy_tr, noisy_te)*100:.0f}%, "
      f"squashing undone {test_accuracy(undo(noisy_tr), undo(noisy_te))*100:.0f}%")

plt.figure(figsize=(5, 4))
plt.scatter(exact_tr[off], noisy_tr[off], s=14, alpha=0.7, label="measured entries")
grid = np.linspace(0, 1, 50)
plt.plot(grid, grid, "--", lw=1, label="a perfect device")
plt.plot(grid, slope * grid + intercept, lw=2, label="fitted squashing")
plt.xlabel("exact kernel entry")
plt.ylabel("measured on the noisy device")
plt.title("Noise squashes every entry toward 0.25")
plt.legend(fontsize=8)
plt.tight_layout()
`,
      solution: `# Step 5: what a device actually returns
${IMPORTS}
from qiskit_aer import AerSimulator
from qiskit_aer.noise import NoiseModel, depolarizing_error, ReadoutError
import matplotlib.pyplot as plt

${MAP}

${PARITY_SOLUTION}

${DATA}

${KERNELS}

${OVERLAP}

EPS2, READOUT, SHOTS, LAMBDA = 0.03, 0.03, 500, 0.01

noise = NoiseModel()
noise.add_all_qubit_quantum_error(depolarizing_error(EPS2, 2), ["cx"])
noise.add_all_qubit_readout_error(ReadoutError([[1 - READOUT, READOUT], [READOUT, 1 - READOUT]]))
SIM = AerSimulator(noise_model=noise, basis_gates=noise.basis_gates + ["h", "p", "cx"])
PERFECT = AerSimulator()

def measured_matrix(A, B, symmetric, backend=SIM, shots=SHOTS, seed=5):
    """One circuit per pair, all of them submitted as a single job."""
    pairs = [(i, j) for i in range(len(A)) for j in range(len(B)) if not symmetric or j < i]
    results = backend.run([overlap_circuit(A[i], B[j]) for i, j in pairs], shots=shots, seed_simulator=seed).result()
    K = np.eye(len(A)) if symmetric else np.zeros((len(A), len(B)))
    for n, (i, j) in enumerate(pairs):
        v = results.get_counts(n).get("00", 0) / shots
        K[i][j] = v
        if symmetric:
            K[j][i] = v
    return K

X, y = ad_hoc()
Xtr, ytr, Xte, yte = split(X, y)

exact_tr = kernel_matrix(Xtr, Xtr, quantum_kernel)
noisy_tr = measured_matrix(Xtr, Xtr, True)
noisy_te = measured_matrix(Xte, Xtr, False)

off = ~np.eye(len(Xtr), dtype=bool)
slope, intercept = np.polyfit(exact_tr[off], noisy_tr[off], 1)
CX = 8   # CX gates in the circuit as written, which is what Aer runs
crude = (1 - EPS2) ** CX * (1 - 2 * READOUT) ** 2
survival = (1 - EPS2 * 15 / 16) ** CX
hit = (1 - READOUT) ** 2
miss = (1 - hit) / 3
if slope < 0.05:
    print(f"Measured squashing:  slope {slope:.3f}: the matrix is still empty, so nothing can be fitted.")
    raise SystemExit
print(f"Measured squashing:  slope {slope:.3f}, intercept {intercept:.3f}")
print(f"Naive prediction:    slope {crude:.3f}  (too pessimistic)")
print(f"Correct prediction:  slope {survival*(hit-miss):.3f}, intercept {(1-survival)/4*(hit-miss)+miss:.3f}")
print(f"An exact 0.9 would be reported as {slope*0.9+intercept:.3f}, and an exact 0.1 as {slope*0.1+intercept:.3f}")

print(f"Smallest eigenvalue, exact:                     {np.linalg.eigvalsh(exact_tr).min():+.4f}")
print(f"Smallest eigenvalue, noisy device:              {np.linalg.eigvalsh(noisy_tr).min():+.4f}")
for shots in (100, 500):
    K = measured_matrix(Xtr, Xtr, True, backend=PERFECT, shots=shots, seed=8)
    print(f"Smallest eigenvalue, perfect device, {shots:>3} shots: {np.linalg.eigvalsh(K).min():+.4f}")

def test_accuracy(Ktr, Kte):
    alpha = np.linalg.solve(Ktr + LAMBDA * np.eye(len(ytr)), ytr)
    return float(np.mean(np.sign(Kte @ alpha) == yte))

undo = lambda K: (K - intercept) / slope
print(f"Test accuracy: exact {test_accuracy(exact_tr, kernel_matrix(Xte, Xtr, quantum_kernel))*100:.0f}%, "
      f"measured {test_accuracy(noisy_tr, noisy_te)*100:.0f}%, "
      f"squashing undone {test_accuracy(undo(noisy_tr), undo(noisy_te))*100:.0f}%")

plt.figure(figsize=(5, 4))
plt.scatter(exact_tr[off], noisy_tr[off], s=14, alpha=0.7, label="measured entries")
grid = np.linspace(0, 1, 50)
plt.plot(grid, grid, "--", lw=1, label="a perfect device")
plt.plot(grid, slope * grid + intercept, lw=2, label="fitted squashing")
plt.xlabel("exact kernel entry")
plt.ylabel("measured on the noisy device")
plt.title("Noise squashes every entry toward 0.25")
plt.legend(fontsize=8)
plt.tight_layout()
`,
      validate: ({ code: source, stdout, stderr, imageCount }) => {
        if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
        const code = live(source)
        if (!/get_counts\s*\(\s*n\s*\)/.test(code)) return { pass: false, message: 'Read each pair with results.get_counts(n), where n is that circuit\'s place in the job.' }
        const fit = stdout.match(/Measured squashing:\s*slope ([\d.]+), intercept ([\d.]+)/)
        if (!fit) return { pass: false, message: 'Print the fitted slope and intercept of the squashing.' }
        const slope = parseFloat(fit[1])
        if (slope < 0.05) return { pass: false, message: 'The fitted slope is about zero, so the matrix is still full of zeros. The counts are not being written into K.' }
        if (Math.abs(slope - 0.731) > 0.05) {
          return { pass: false, message: `The measured slope is ${fit[1]} and it should be near 0.731. Check that the matrix is symmetric, with each measured pair written into both entries.` }
        }
        const predicted = stdout.match(/Correct prediction:\s*slope ([\d.]+)/)
        if (!predicted || Math.abs(parseFloat(predicted[1]) - slope) > 0.03) {
          return { pass: false, message: 'The prediction and the measurement should agree to within a hundredth. Each CNOT survives with probability 1 minus EPS2 times 15/16.' }
        }
        const low = stdout.match(/perfect device, 100 shots:\s*([+-][\d.]+)/)
        if (!low || parseFloat(low[1]) >= 0) {
          return { pass: false, message: `At 100 shots per entry the smallest eigenvalue should be clearly negative and you reported ${low ? low[1] : 'nothing'}. Make sure the low-shot matrices are measured, not copied from the exact one.` }
        }
        if (!/polyfit|lstsq/.test(code) && !/slope/.test(code)) return { pass: false, message: 'Fit the squashing with np.polyfit over the off-diagonal entries.' }
        if (!imageCount) return { pass: false, message: 'No chart was produced. Make sure the scatter plot of measured against exact entries runs.' }
        return { pass: true, message: `Project done. Noise squashed the kernel to ${fit[1]} times k plus ${fit[2]}, within a hundredth of the prediction, and left the accuracy alone; shot noise took the matrix to ${low[1]} and stopped it being a kernel at all.` }
      },
    },
  ],
  challenges: [
    'Set the repetitions to 1 in the Lab and watch the alignment fall. With one repetition the parity of the feature state is a much simpler function, so the engineered labels almost vanish. Find the repetition count where the alignment peaks.',
    'Narrow the gap used when labelling from 0.3 to 0.1 so the two classes sit closer together, and find where the quantum kernel starts getting held-out points wrong.',
    'Load the Rings and the Blobs data in the Lab and record which kernel wins on each. The classical radial basis function should take both, which is the honest half of this project.',
    'Clip the negative eigenvalues of a shot-estimated matrix to zero and rebuild it, then compare the accuracy with and without the repair. Numpy gives you the pieces: take the eigendecomposition, raise the eigenvalues to at least zero, and multiply back.',
    'Work out how many shots a 200-point training set would need at 1,000 shots per entry, and how long that is on a device that manages 2,000 circuits an hour.',
  ],
  expectedOutput:
    'Step 1 lists the seven gates of one repetition, with angles 1.400, 4.200 and 5.086, then reports a largest kernel gap of 0.00e+00 from Qiskit\'s own feature map and about 1.6e-15 from the closed form. Step 2 prints k(a, a) = 1.0000, k(a, b) = 0.2947 and k(a, c) = 0.5701, and spreads of roughly 0.028, 0.015 and 0.007 against predictions of 0.029, 0.014 and 0.007. Step 3 finds 15 training and 7 test points, a first parity of +0.556, and alignments of 0.360, 0.225, 0.118 and 0.012. Step 4 gives test accuracies of 100, 100, 71 and 71 percent in that order, and 210 circuits for one kernel matrix. Step 5 measures the squashing as slope 0.731 and intercept 0.067 against a prediction of 0.733 and 0.067, leaves the test accuracy at 100 percent either way, and shows the smallest eigenvalue falling from +0.0052 exact to -0.108 at 100 shots on a perfect device. The chart is a scatter of measured against exact entries sitting well below the diagonal, on a fitted line.',
  paper: {
    cite: 'Supervised learning with quantum-enhanced feature spaces by Havlíček et al. (2019)',
    arxiv: '1804.11326',
  },
}

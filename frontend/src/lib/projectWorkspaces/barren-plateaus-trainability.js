// Brief, guided code track and lab wiring for one project workspace.
// One module per project so /projects/:slug downloads only its own brief;
// see ../projectWorkspaces.js for the loader that maps slugs to these files.
//
// Convention shared with the Lab (components/projects/BarrenPlateauLab.jsx) and
// lib/quantum/plateau.js: qubit q is bit q of the basis index (Qiskit order);
// every qubit starts with RY(pi/4); layer l rotates qubit q by
// exp(-i theta[l][q] P / 2) with P = X, Y, Z for axis 0, 1, 2, then applies
// cz(0,1) cz(1,2) ... cz(n-2,n-1). Global cost <Z on every qubit>, local cost
// <Z on qubit 0>. Gradients are with respect to theta[0][0] by the shift rule
// (shift pi/2, factor 1/2). Random start: angles uniform on [0, 2 pi); small
// start: normal with spread 0.1.

// The checks read numbers from stdout, and code only from live lines: every
// starter keeps its missing lines as comments, which a regex would match.
const live = (code) => code.split('\n').filter((line) => !line.trim().startsWith('#')).join('\n')
const num = (stdout, re) => { const m = stdout.match(re); return m ? parseFloat(m[1]) : null }
const near = (a, b, tol) => a !== null && Math.abs(a - b) <= tol

const HEADER = `import numpy as np

# Convention (shared with the Lab): qubit q is bit q of the basis index, as in
# Qiskit. Every qubit starts with RY(TILT); then each layer l rotates qubit q
# about axis axes[l][q] (0 = X, 1 = Y, 2 = Z) by theta[l][q] and applies the CZ
# ladder cz(0,1) cz(1,2) ... cz(n-2,n-1). The global cost is <Z on every
# qubit>, the local cost <Z on qubit 0>. Gradients are taken with respect to
# theta[0][0], the first rotation on qubit 0.
TILT = np.pi / 4
SIGMA = 0.1          # spread of the small-angle start`

const ROT = `def apply_rot(psi, n, q, axis, t):
    """exp(-i t P / 2) on qubit q, with P = X, Y, Z for axis 0, 1, 2."""
    c, s = np.cos(t / 2), np.sin(t / 2)
    v = psi.reshape(2 ** (n - q - 1), 2, 2 ** q)
    a, b = v[:, 0, :], v[:, 1, :]
    if axis == 0:
        a, b = c * a - 1j * s * b, -1j * s * a + c * b
    elif axis == 1:
        a, b = c * a - s * b, s * a + c * b
    else:
        a, b = np.exp(-0.5j * t) * a, np.exp(0.5j * t) * b
    return np.stack([a, b], axis=1).reshape(-1)`

const LADDER = `def ladder_signs(n):
    """The CZ ladder is diagonal: a minus sign for every neighbouring pair of 1
    bits in the basis index."""
    i = np.arange(2 ** n)
    pairs = sum((i >> q) & (i >> (q + 1)) & 1 for q in range(n - 1))
    return np.where(pairs % 2 == 1, -1.0, 1.0)`

const STATE = `def ansatz_state(n, axes, theta):
    """|0...0>, RY(TILT) on every qubit, then the layers."""
    signs = ladder_signs(n)
    psi = np.zeros(2 ** n, dtype=complex)
    psi[0] = 1.0
    for q in range(n):
        psi = apply_rot(psi, n, q, 1, TILT)
    for l in range(len(theta)):
        for q in range(n):
            psi = apply_rot(psi, n, q, axes[l][q], theta[l][q])
        psi = psi * signs
    return psi

def costs(psi, n):
    """(global, local) = (<Z on every qubit>, <Z on qubit 0>)."""
    i = np.arange(2 ** n)
    p = np.abs(psi) ** 2
    parity = sum((i >> q) & 1 for q in range(n)) % 2
    return p @ (1 - 2 * parity), p @ (1 - 2 * (i & 1))`

const SIM = `${ROT}

${LADDER}

${STATE}`

const SHIFT_FN = `def shift_grad(n, axes, theta):
    """d(cost)/d theta[0][0] for both costs, by the parameter-shift rule."""
    up, dn = theta.copy(), theta.copy()
    up[0, 0] += np.pi / 2
    dn[0, 0] -= np.pi / 2
    gu, lu = costs(ansatz_state(n, axes, up), n)
    gd, ld = costs(ansatz_state(n, axes, dn), n)
    return 0.5 * (gu - gd), 0.5 * (lu - ld)`

const SLICE_FN = `def slice_coeffs(n, axes, theta, which=0):
    """A, B, C with cost = A + B cos t + C sin t as theta[0][0] = t turns, read
    off the cost at t = 0, pi/2 and pi. which = 0 global, 1 local."""
    def at(t):
        th = theta.copy()
        th[0, 0] = t
        return costs(ansatz_state(n, axes, th), n)[which]
    f0, f1, f2 = at(0.0), at(np.pi / 2), at(np.pi)
    A = (f0 + f2) / 2
    return A, (f0 - f2) / 2, f1 - A`

const SHIFT = `${SHIFT_FN}

${SLICE_FN}`

const SAMPLER_DOC = `def grad_samples(n, layers, samples, rng, init="random"):
    """One gradient of each cost per random circuit: axes uniform over X, Y, Z;
    angles uniform on [0, 2 pi), or normal with spread SIGMA for init="small"."""`

const SAMPLER = `${SAMPLER_DOC}
    out = np.zeros((samples, 2))
    for k in range(samples):
        axes = rng.integers(0, 3, size=(layers, n))
        if init == "small":
            theta = rng.normal(0, SIGMA, size=(layers, n))
        else:
            theta = rng.uniform(0, 2 * np.pi, size=(layers, n))
        out[k] = shift_grad(n, axes, theta)
    return out[:, 0], out[:, 1]`

const VAR_DOC = `def var_with_error(x):
    """Sample variance and its standard error sqrt((m4 - var^2) / N), where m4
    is the mean fourth power of the deviations."""`

const HAAR_DOC = `def haar_variance(n):
    """Var of the gradient when the rest of the circuit is a 2-design."""`

const STATS = `${VAR_DOC}
    d = x - x.mean()
    v = (d ** 2).mean()
    return v, np.sqrt(((d ** 4).mean() - v ** 2) / len(x))

${HAAR_DOC}
    return 2 ** n / (3 * (4 ** n - 1))`

const SHOT_DOC = `def shot_estimate(c, shots, rng):
    """What hardware returns for <P> = c: the mean of shots readings of +1 or -1."""`
const NEED_DOC = `def shots_needed(var):
    """Shots per shifted circuit for the typical gradient to be two standard
    errors: the estimate has variance at most 1/(2S), so S = 2 / Var."""`
const NOISE_DOC = `def noise_factor(eps, n, layers):
    """Global depolarizing model: every CZ keeps the signal with probability 1 - eps."""`

const HW = `${SHOT_DOC}
    return 2 * rng.binomial(shots, (1 + c) / 2) / shots - 1

${NEED_DOC}
    return 2 / var

${NOISE_DOC}
    return (1 - eps) ** (layers * (n - 1))`

const STEP1_MAIN = `rng = np.random.default_rng(0)
n, layers = 4, 6
axes = rng.integers(0, 3, size=(layers, n))
theta = rng.uniform(0, 2 * np.pi, size=(layers, n))
psi = ansatz_state(n, axes, theta)

from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector
qc = QuantumCircuit(n)
for q in range(n):
    qc.ry(TILT, q)
for l in range(layers):
    for q in range(n):
        [qc.rx, qc.ry, qc.rz][axes[l][q]](theta[l][q], q)
    for q in range(n - 1):
        qc.cz(q, q + 1)
gap = np.abs(Statevector(qc).data - psi).max()
g, loc = costs(psi, n)
print(f"norm {np.linalg.norm(psi):.6f}, largest gap to Qiskit {gap:.1e}")
print(f"global cost = {g:.5f}   local cost = {loc:.5f}")
print(f"{layers * n} angles, {layers * (n - 1)} CZ gates")`

const STEP2_MAIN = `rng = np.random.default_rng(0)
n, layers = 4, 6
axes = rng.integers(0, 3, size=(layers, n))
theta = rng.uniform(0, 2 * np.pi, size=(layers, n))

g, loc = shift_grad(n, axes, theta)
print(f"shift-rule gradient: global {g:+.6f}   local {loc:+.6f}")

h = 1e-5
up, dn = theta.copy(), theta.copy()
up[0, 0] += h
dn[0, 0] -= h
fd = (costs(ansatz_state(n, axes, up), n)[0] - costs(ansatz_state(n, axes, dn), n)[0]) / (2 * h)
print(f"finite difference vs shift rule: gap {abs(fd - g):.1e}")

A, B, C = slice_coeffs(n, axes, theta)
ts = np.linspace(0, 2 * np.pi, 64)
curve = []
for t in ts:
    th = theta.copy()
    th[0, 0] = t
    curve.append(costs(ansatz_state(n, axes, th), n)[0])
fit_gap = np.abs(np.array(curve) - (A + B * np.cos(ts) + C * np.sin(ts))).max()
t0 = theta[0, 0]
print(f"cost = {A:+.4f} {B:+.4f} cos t {C:+.4f} sin t, largest gap over 64 angles {fit_gap:.1e}")
print(f"slope of that curve at t0: {-B * np.sin(t0) + C * np.cos(t0):+.6f}   swing R = {np.hypot(B, C):.4f}")`

const STEP3_MAIN = `rng = np.random.default_rng(1)
LAYERS, SAMPLES = 12, 300
print(" n   global Var          local Var           2-design")
rows = []
for n in range(2, 9):
    gg, gl = grad_samples(n, LAYERS, SAMPLES, rng)
    (vg, eg), (vl, el) = var_with_error(gg), var_with_error(gl)
    rows.append((n, vg, vl))
    print(f"{n:2d}   {vg:.5f} +- {eg:.5f}   {vl:.5f} +- {el:.5f}   {haar_variance(n):.5f}")
ns, vg, vl = np.array(rows).T
if vg.min() > 0 and vl.min() > 0:
    print(f"halvings per qubit: global {-np.polyfit(ns, np.log2(vg), 1)[0]:.2f}, local {-np.polyfit(ns, np.log2(vl), 1)[0]:.2f}")
print(f"mean global gradient at n = 8: {gg.mean():+.4f}")`

const STEP4_MAIN = `import matplotlib.pyplot as plt
rng = np.random.default_rng(2)
n = 8
depths = [1, 2, 4, 8, 16, 32]
dg, dl = [], []
print("depth   global Var   local Var")
for L in depths:
    gg, gl = grad_samples(n, L, 200, rng)
    dg.append(np.var(gg))
    dl.append(np.var(gl))
    print(f"{L:5d}   {dg[-1]:.5f}      {dl[-1]:.5f}")
print(f"depth 1 by formula: global (1/4)(5/12)^(n-1) = {0.25 * (5 / 12) ** (n - 1):.5f}, local 1/4")
print(f"2-design limit for both: {haar_variance(n):.5f}")

ns = np.arange(2, 9)
sg, sl, rg = [], [], []
for m in ns:
    gg, gl = grad_samples(m, 4, 200, rng, init="small")
    sg.append(np.var(gg))
    sl.append(np.var(gl))
    rg.append(haar_variance(m))
print(" n   small-angle global   small-angle local")
for m, a, b in zip(ns, sg, sl):
    print(f"{m:2d}   {a:.5f}              {b:.5f}")
print(f"mean small-angle local gradient at n = 8: {gl.mean():+.4f}")
print(f"halvings per qubit, small-angle: global {-np.polyfit(ns, np.log2(sg), 1)[0]:.2f}, local {-np.polyfit(ns, np.log2(sl), 1)[0]:.2f}")`

const STEP4_PLOT = `fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(10, 4))
ax1.semilogy(depths, dg, "o-", label="global")
ax1.semilogy(depths, dl, "s--", label="local")
ax1.axhline(haar_variance(n), color="gray", lw=1, label="2-design")
ax1.set_xscale("log", base=2)
ax1.set_xlabel("layers L (n = 8)")
ax1.set_ylabel("Var of the gradient")
ax1.legend()
ax2.semilogy(ns, sg, "o-", label="small-angle, global")
ax2.semilogy(ns, sl, "s--", label="small-angle, local")
ax2.semilogy(ns, rg, color="gray", lw=1, label="2-design")
ax2.set_xlabel("qubits n (L = 4)")
ax2.legend()
plt.tight_layout()`

const STEP5_MAIN = `def duration(sec):
    if sec < 60:
        return f"{sec:.2f} s"
    if sec < 3600:
        return f"{sec / 60:.0f} min"
    if sec < 86400:
        return f"{sec / 3600:.1f} h"
    if sec < 3.156e7:
        return f"{sec / 86400:.1f} days"
    return f"{sec / 3.156e7:.1e} years"

rng = np.random.default_rng(3)
print("    n   2-design Var   shots per circuit   at 10,000 shots a second")
for n in (8, 12, 20, 30, 50):
    v = haar_variance(n)
    S = shots_needed(v)
    print(f"{n:5d}   {v:.2e}       {S:.2e}            {duration(2 * S / 1e4)}")

n, layers = 8, 12
cp, cm = [], []
for _ in range(300):
    axes = rng.integers(0, 3, size=(layers, n))
    theta = rng.uniform(0, 2 * np.pi, size=(layers, n))
    up, dn = theta.copy(), theta.copy()
    up[0, 0] += np.pi / 2
    dn[0, 0] -= np.pi / 2
    cp.append(costs(ansatz_state(n, axes, up), n)[0])
    cm.append(costs(ansatz_state(n, axes, dn), n)[0])
cp, cm = np.array(cp), np.array(cm)
g = 0.5 * (cp - cm)
print(f"n = 8, L = 12, global cost: typical gradient {g.std():.4f}, shots needed {shots_needed(g.var()):.0f}")
for S in (100, 1000, 10000):
    est = np.array([0.5 * (shot_estimate(a, S, rng) - shot_estimate(b, S, rng)) for a, b in zip(cp, cm)])
    right = np.mean(np.sign(est) == np.sign(g))
    pred = 0.5 + np.arctan(g.std() * np.sqrt(2 * S)) / np.pi
    print(f"{S:6d} shots: sign right {right:.3f}   normal approximation {pred:.3f}")

from qiskit import QuantumCircuit, transpile
from qiskit.transpiler import CouplingMap
from qiskit.quantum_info import SparsePauliOp
from qiskit_aer import AerSimulator
from qiskit_aer.noise import NoiseModel, depolarizing_error

def circuit(n, axes, theta, save=True):
    qc = QuantumCircuit(n)
    for q in range(n):
        qc.ry(TILT, q)
    for l in range(len(theta)):
        for q in range(n):
            [qc.rx, qc.ry, qc.rz][axes[l][q]](theta[l][q], q)
        for q in range(n - 1):
            qc.cz(q, q + 1)
    if save:
        qc.save_density_matrix()
    return qc

n, layers, eps = 4, 8, 0.01
noise = NoiseModel()
noise.add_all_qubit_quantum_error(depolarizing_error(eps, 2), ["cz"])
ideal, noisy = AerSimulator(method="density_matrix"), AerSimulator(method="density_matrix", noise_model=noise)
obs = [SparsePauliOp("Z" * n), SparsePauliOp("I" * (n - 1) + "Z")]

def grads(sim, axes, theta):
    up, dn = theta.copy(), theta.copy()
    up[0, 0] += np.pi / 2
    dn[0, 0] -= np.pi / 2
    rho = [sim.run(circuit(n, axes, t)).result().data()["density_matrix"] for t in (up, dn)]
    return [0.5 * (rho[0].expectation_value(o).real - rho[1].expectation_value(o).real) for o in obs]

gi, gn = [], []
for _ in range(8):
    axes = rng.integers(0, 3, size=(layers, n))
    theta = rng.uniform(0, 2 * np.pi, size=(layers, n))
    gi.append(grads(ideal, axes, theta))
    gn.append(grads(noisy, axes, theta))
gi, gn = np.array(gi), np.array(gn)
kept = (gi * gn).sum(axis=0) / (gi ** 2).sum(axis=0)   # least-squares slope of noisy against ideal
print(f"Aer, {layers * (n - 1)} CZ at eps = {eps}: gradient kept, global {kept[0]:.3f}, local {kept[1]:.3f}")
print(f"model (1 - eps)^(CZ count) = {noise_factor(eps, n, layers):.3f}")
lined = transpile(circuit(n, axes, theta, save=False), coupling_map=CouplingMap.from_line(n),
                  basis_gates=["cz", "rx", "ry", "rz"], optimization_level=1, seed_transpiler=0)
print(f"CZ after routing onto a line: {lined.count_ops().get('cz', 0)} (formula L(n-1) = {layers * (n - 1)})")`

const pyHead = (title, line) => `# ${title}
# ${line}

${HEADER}`

const fail = (message) => ({ pass: false, message })
const errored = (stderr) => stderr && stderr.trim()

export default {
    slug: 'barren-plateaus-trainability',
    level: 'research',
    levelLabel: 'Research',
    tag: 'Trainability',
    title: 'Investigating Barren Plateaus in Variational Circuit Training',
    estimate: '90 to 120 min',
    summary:
      'A variational algorithm trains a parameterised circuit by gradient descent, so it needs a cost whose slope a device can measure. A barren plateau is the case where it cannot: over random settings of the angles the gradient has mean 0 and a variance that halves with every added qubit, so almost everywhere the slope is smaller than the shot noise of any affordable measurement. You will write your own simulator of a random hardware-efficient circuit, derive why one angle shapes the cost as an exact sinusoid (the reason the parameter-shift rule works), and derive the variance a fully random circuit must give, 2^n/(3(4^n - 1)). Then you will measure which way out holds up. A local cost keeps its gradient only while the circuit is shallow. A small-angle start rescues a local cost but not a global one. On a device, the variance turns into a shot bill, and gate noise shrinks every gradient further as the circuit deepens.',
    concepts: ['Cost-landscape concentration', 'Parameter-shift rule', 'Unitary 2-designs', 'Light cones', 'Global and local costs', 'Shot budgets', 'Noise-induced plateaus'],
    objectives: [
      'Simulate a random-axis hardware-efficient circuit and match Qiskit to about 10^{-16}.',
      'Derive that one angle shapes the cost as A + B\\cos t + C\\sin t, derive the parameter-shift rule from it, and check both against a finite difference.',
      'Derive \\mathrm{Var}[\\partial C] = 2^n/(3(4^n - 1)) for a circuit that acts as a 2-design, and confirm a global gradient halves once per added qubit, within standard errors.',
      'Use the light cone and two depth-1 closed forms to show that a local cost is trainable only while the circuit is shallow, and a global cost is barren at every depth.',
      'Show that a small-angle start keeps a local gradient near \\mathrm{Var} = 1/9 but leaves a global one halving per qubit, and explain why.',
      'Turn a variance into shots, test a noise model against Qiskit Aer, and estimate the shot bill for one gradient at 50 qubits.',
    ],
    steps: [
      {
        title: 'What a barren plateau is',
        body:
          'A variational algorithm prepares |\\psi(\\theta)\\rangle with a circuit of tunable angles \\theta, measures a cost C(\\theta) = \\langle\\psi(\\theta)|H|\\psi(\\theta)\\rangle, and lets a classical optimiser move the angles downhill. Each step needs the gradient \\partial C/\\partial\\theta_k, estimated from measurements. Now draw the angles at random and ask how the gradient is spread across those draws. On a barren plateau its mean is 0 and its variance shrinks exponentially with the number of qubits n. By Chebyshev\'s inequality, the chance that the gradient exceeds any fixed \\delta is at most \\mathrm{Var}/\\delta^2, so almost everywhere the landscape is flat to within that variance. That is a different problem from a local minimum. The optimiser has nothing to follow at all, and measuring a slope of size \\sqrt{\\mathrm{Var}} costs about 1/\\mathrm{Var} shots. Keep the scale in mind throughout: below about ten qubits every variance here is easy to measure and every circuit easy to train. The question is how the numbers scale toward 50.',
      },
      {
        title: 'The circuit and the two costs',
        workbench: 'code',
        body:
          'Every qubit starts with RY(\\pi/4), a fixed tilt so no qubit sits on an axis. Then L layers. In each layer every qubit q turns by e^{-i\\theta P/2} about an axis P drawn at random from X, Y and Z, and a ladder of CZ gates links neighbours: cz(0,1), cz(1,2), up to cz(n-2,n-1). That is nL angles and L(n - 1) CZ gates. Qubit q is bit q of the basis index, the order Qiskit uses. The global cost is the product Z \\otimes Z \\otimes \\dots \\otimes Z over every qubit; the local cost is Z on qubit 0 alone. Both are Pauli operators, so both lie between -1 and 1. Code step 1 has you write the rotation and the ladder as your own simulator. A CZ ladder is diagonal, a minus sign for every neighbouring pair of 1 bits, so a whole ladder is one multiplication. For the seeded circuit with n = 4 and L = 6 your state should match Qiskit\'s to about 10^{-16}, with global cost 0.37032 and local cost -0.36817.',
      },
      {
        title: 'Why two runs give the exact gradient',
        workbench: 'code',
        body:
          'Take one angle t and hold the rest fixed. Its gate is e^{-itP/2} = \\cos(t/2) I - i\\sin(t/2) P, and the cost uses the gate once on each side of H, so it is a quadratic form in \\cos(t/2) and \\sin(t/2). Products of those are 1, \\cos t and \\sin t, so C(t) = A + B\\cos t + C\\sin t exactly. Three runs, at t = 0, \\pi/2 and \\pi, fix the whole curve. It follows that C(t + \\tfrac{\\pi}{2}) - C(t - \\tfrac{\\pi}{2}) = 2(C\\cos t - B\\sin t) = 2C\'(t): the derivative is half the difference of two ordinary runs a quarter turn apart. That is the parameter-shift rule, and no small step divides the shot noise. Worked example, the seeded circuit: A = 0.3198, B = 0.0400, C = -0.0327, so the cost swings by R = \\sqrt{B^2 + C^2} = 0.0517 either side of A as the angle turns, and the slope at the drawn angle is +0.010810. A finite difference agrees to 10^{-11}. The swing R matters more than the slope at one point: on a plateau the whole curve is flat. The landscape chart in the Lab draws this curve for eight random circuits at once.',
      },
      {
        title: 'What a fully random circuit predicts',
        workbench: 'code',
        body:
          'Write the gradient as \\mathrm{Tr}(U\\Delta U^{\\dagger}P), where U is everything after the gate being differentiated and \\Delta = \\tfrac{1}{2}(|\\psi_+\\rangle\\langle\\psi_+| - |\\psi_-\\rangle\\langle\\psi_-|) holds the two shifted states before it. A deep random circuit acts as a unitary 2-design: an ensemble whose averages of anything quadratic in U and U^{\\dagger} equal those of a uniformly random unitary. For a 2-design on d = 2^n dimensions, a Pauli P and a traceless \\Delta, the second moment is \\mathbb{E}[\\mathrm{Tr}(U\\Delta U^{\\dagger}P)^2] = d\\,\\mathrm{Tr}(\\Delta^2)/(d^2 - 1). Here \\mathrm{Tr}(\\Delta^2) = \\tfrac{1}{2}(1 - |\\langle\\psi_+|\\psi_-\\rangle|^2), and the two states differ by a half turn about the gate\'s axis \\sigma, so |\\langle\\psi_+|\\psi_-\\rangle|^2 = \\langle\\sigma\\rangle^2. On the tilted qubit \\langle X\\rangle^2 = \\langle Z\\rangle^2 = \\tfrac{1}{2} and \\langle Y\\rangle^2 = 0, so \\tfrac{1}{2}(1 - \\langle\\sigma\\rangle^2) averages to \\tfrac{1}{3}. Hence \\mathrm{Var}[\\partial C] = 2^n/(3(4^n - 1)), about \\tfrac{1}{3}2^{-n}, for either cost. At n = 4 that is 16/765 = 0.02092. Code step 3 samples 300 circuits per size at L = 12 and prints each variance with its standard error, \\sqrt{(m_4 - \\mathrm{Var}^2)/N}, where m_4 is the mean fourth power of the deviations. The global cost follows the formula within error at every n and halves 1.04 times per qubit. The local cost does not follow it at all: it holds near 0.06 from n = 3 to 8. So, at this depth, the circuit is a 2-design for the global cost but not for the local one.',
      },
      {
        title: 'Depth decides whether a local cost helps',
        workbench: 'lab',
        body:
          'Follow Z on qubit 0 backward through the circuit. The last ladder commutes with Z, so it does nothing. Each earlier layer rotates Z into X or Y and lets one more CZ reach it, which spreads it by one qubit. So after L layers the local cost depends on only \\min(n, L) qubits, its light cone. A random circuit on k qubits gives a variance near \\tfrac{1}{3}2^{-k}, so a shallow local cost keeps a large gradient however many qubits there are. Two exact results at L = 1, where the ladder commutes with Z and cannot affect either cost. The local gradient is -\\sin(\\pi/4 + t) for a Y axis (variance \\tfrac{1}{2}), -\\cos(\\pi/4)\\sin t for X (variance \\tfrac{1}{4}) and 0 for Z, so \\mathrm{Var} = \\tfrac{1}{4} at every n. The global cost is a product over qubits, and each other qubit contributes \\mathbb{E}[\\langle Z\\rangle^2] = (\\tfrac{1}{2} + \\tfrac{1}{4} + \\tfrac{1}{2})/3 = \\tfrac{5}{12}, so \\mathrm{Var} = \\tfrac{1}{4}(5/12)^{n-1}: barren with no two-qubit gate playing any part. At n = 8 that is 0.00055, and the sampler gives 0.00056. Then deepen the circuit: the local variance falls from 0.221 at L = 1 to 0.0111 at L = 32, on its way to the 2-design value 0.0013. In the Lab, open Sweeps and run both sweeps: the local curve stays flat across qubits at L = 12 and falls with depth at n = 8, while the global curve is low everywhere.',
      },
      {
        title: 'Small angles help only a local cost',
        workbench: 'lab',
        body:
          'If the trouble is a circuit that looks random, start it near the identity: draw every angle from a normal distribution of spread 0.1. In the limit where every angle is 0, the layers reduce to CZ ladders, which commute with Z, so both costs see the tilted product state. The derivative with respect to the first angle is then -\\sin(\\pi/4) = -0.707 for a Y axis and 0 for X or Z. So the local gradient is -0.707 a third of the time and 0 otherwise: mean -0.236, \\mathrm{Var} = \\tfrac{1}{6} - \\tfrac{1}{18} = \\tfrac{1}{9}, at every n. The global gradient carries a factor \\langle Z\\rangle = 0.707 from each of the other n - 1 qubits, so \\mathrm{Var} = \\tfrac{2}{9}2^{-n}: it still halves with every qubit. Measured at L = 4: the small-angle local variance stays between 0.111 and 0.124 from n = 2 to 8, with mean -0.2366, and the global halves 0.99 times per qubit. The global values sit about 1.2 times above \\tfrac{2}{9}2^{-n}, because four layers of 0.1 radian add up to about 0.2 radian on each qubit. In the Lab the small-angle sweep uses the depth on the slider, and at L = 12 the drift is larger. Grant et al. (2019) proposed identity-block initialisation, where each block of layers is set to undo itself, so the start is exactly the identity; the argument about a global cost is the same. Either start says nothing about the landscape once training has moved away from it.',
      },
      {
        title: 'What a gradient costs on a device',
        workbench: 'code',
        body:
          'A device estimates each shifted cost from S shots of \\pm 1, with variance (1 - \\langle P\\rangle^2)/S \\le 1/S, so the gradient estimate has variance at most 1/(2S). For the typical gradient \\sqrt{\\mathrm{Var}} to stand two standard errors clear, S = 2/\\mathrm{Var}. From the 2-design formula that is 1,536 shots per run at n = 8, 6.3 million at n = 20 and 6.8 \\times 10^{15} at n = 50: at 10,000 shots a second, 43,000 years for one component of one gradient. Code step 5 also measures the sign directly at n = 8. With 100, 1,000 and 10,000 shots the sign is right for 54\\%, 75\\% and 90\\% of random circuits. If gradient and noise were both normal it would be \\tfrac{1}{2} + \\arctan(\\sqrt{2S\\,\\mathrm{Var}})/\\pi, which gives 64\\%, 81\\% and 93\\%. The real figures are lower because most gradients sit closer to 0 than a normal curve puts them. Then noise. Model each CZ as keeping the signal with probability 1 - \\epsilon (global depolarizing), so every cost and gradient shrinks by F = (1 - \\epsilon)^{L(n-1)}. Qiskit Aer with depolarizing error \\epsilon = 0.01 on each of 24 CZ keeps 0.793 of the global gradient against the model\'s 0.786, but 0.907 of the local one: the model is pessimistic for a local cost, because errors outside its light cone never reach it. Either way F falls exponentially in the number of gates, so depth now costs shots for any cost, a noise-induced barren plateau (Wang et al., 2021). Error mitigation can undo F on average, but only by multiplying the shots by about 1/F^2.',
      },
      {
        title: 'What is known, and what is not',
        body:
          'The proven results cover three cases: circuits that act as 2-designs (McClean et al., 2018), global costs at any depth (Cerezo et al., 2021), and noise that grows with depth (Wang et al., 2021). The ways out all shrink the part of the system the gradient depends on: local costs with shallow circuits, starts near the identity, and circuits built from the problem\'s structure rather than at random. That raises an uncomfortable question (Cerezo et al., 2023). If a gradient depends on only a small piece of the system, a classical computer can often compute it too. The local cost here at depth L depends on only L qubits, which a laptop can simulate for any n. Whether there are variational models that are both trainable and hard to simulate classically is open. A careful claim about a variational algorithm therefore says three things: its cost and depth, how its gradient variance scales, and why that regime is not classically easy.',
      },
    ],
    codeTrack: [
      {
        title: 'Your own simulator, checked against Qiskit',
        goal: 'Write the single-qubit rotation and the CZ ladder, build the state of a seeded n = 4, L = 6 circuit, and match Qiskit\'s statevector to about 10^{-16}.',
        hint: 'apply_rot: view psi as shape (2^(n-q-1), 2, 2^q) so v[:, 0, :] and v[:, 1, :] are the amplitudes with bit q = 0 and 1 (call them a and b). With c = cos(t/2), s = sin(t/2): RX gives (c a - i s b, -i s a + c b), RY gives (c a - s b, s a + c b), RZ gives (e^(-it/2) a, e^(it/2) b). Stack them back on axis 1 and reshape to a vector. ladder_signs: for each basis index i, count q with bits q and q + 1 both set, and return -1 where that count is odd.',
        code: `${pyHead('Step 1: your own simulator, checked against Qiskit', 'A random-axis hardware-efficient circuit with a CZ ladder.')}

def apply_rot(psi, n, q, axis, t):
    """exp(-i t P / 2) on qubit q, with P = X, Y, Z for axis 0, 1, 2."""
    # TODO: the 2 x 2 rotation on bit q of every basis index
    return psi.copy()

def ladder_signs(n):
    """The CZ ladder is diagonal: a minus sign for every neighbouring pair of 1
    bits in the basis index."""
    # TODO
    return np.ones(2 ** n)

${STATE}

${STEP1_MAIN}
`,
        solution: `${pyHead('Step 1: your own simulator, checked against Qiskit', 'A random-axis hardware-efficient circuit with a CZ ladder.')}

${SIM}

${STEP1_MAIN}
`,
        validate: ({ stdout, stderr }) => {
          if (errored(stderr)) return fail('Fix the error above first.')
          const gap = num(stdout, /largest gap to Qiskit ([\d.e+-]+)/)
          const g = num(stdout, /global cost = (-?[\d.]+)/)
          const loc = num(stdout, /local cost = (-?[\d.]+)/)
          if (gap === null || g === null || loc === null) return fail('Print the gap to Qiskit and both costs.')
          if (g === 1 && loc === 1) return fail('Both costs are exactly 1: the state is still |0000>, so apply_rot does nothing yet. Write the rotation.')
          if (gap > 1e-10) return fail(`Your state differs from Qiskit's by ${gap}. Check each axis's 2 x 2 matrix (RX has -i s off the diagonal, RZ is a pair of phases) and that ladder_signs puts -1 on an odd number of neighbouring 1 pairs.`)
          if (!near(g, 0.37032, 1e-4) || !near(loc, -0.36817, 1e-4)) return fail(`The costs should be 0.37032 and -0.36817; you have ${g} and ${loc}. Leave the seeded circuit as it is.`)
          return { pass: true, message: `Your simulator matches Qiskit to ${gap.toExponential(0)}. Global cost ${g}, local cost ${loc}. Next, the exact gradient.` }
        },
      },
      {
        title: 'The exact gradient, and why it is exact',
        goal: 'Write the parameter-shift gradient and the three-run sinusoid A + B\\cos t + C\\sin t for the first angle. Check the gradient against a finite difference and the sinusoid against the cost at 64 angles.',
        hint: 'shift_grad: copy theta twice, add and subtract pi/2 at [0, 0], and return half the difference of costs(...) for each cost. slice_coeffs: set theta[0, 0] to 0, pi/2 and pi to get f0, f1, f2; then A = (f0 + f2) / 2, B = (f0 - f2) / 2 and C = f1 - A.',
        code: `${pyHead('Step 2: the exact gradient, and why it is exact', 'One angle shapes the cost as A + B cos t + C sin t.')}

${SIM}

def shift_grad(n, axes, theta):
    """d(cost)/d theta[0][0] for both costs, by the parameter-shift rule."""
    # TODO
    return 0.0, 0.0

def slice_coeffs(n, axes, theta, which=0):
    """A, B, C with cost = A + B cos t + C sin t as theta[0][0] = t turns, read
    off the cost at t = 0, pi/2 and pi. which = 0 global, 1 local."""
    # TODO
    return 0.0, 0.0, 0.0

${STEP2_MAIN}
`,
        solution: `${pyHead('Step 2: the exact gradient, and why it is exact', 'One angle shapes the cost as A + B cos t + C sin t.')}

${SIM}

${SHIFT}

${STEP2_MAIN}
`,
        validate: ({ stdout, stderr }) => {
          if (errored(stderr)) return fail('Fix the error above first.')
          const g = num(stdout, /gradient: global ([+-][\d.]+)/)
          const loc = num(stdout, /local ([+-][\d.]+)\s*$/m)
          const fd = num(stdout, /finite difference vs shift rule: gap ([\d.e+-]+)/)
          const fit = num(stdout, /largest gap over 64 angles ([\d.e+-]+)/)
          if (g === null || fd === null || fit === null) return fail('Print the shift-rule gradient, the finite-difference gap and the sinusoid gap.')
          if (g === 0) return fail('shift_grad still returns zeros. Shift theta[0, 0] by +pi/2 and -pi/2 and take half the difference of the costs.')
          if (near(g, 0.021619, 2e-5)) return fail('Your gradient is twice the right size: the rule has a factor of 1/2 in front of the difference.')
          if (fd > 1e-8) return fail(`The shift rule is off from the finite difference by ${fd}. Use a shift of exactly pi/2 and a factor of 1/2.`)
          if (!near(loc, -0.217524, 1e-5)) return fail(`The local gradient should be -0.217524; you have ${loc}. Return the global and the local gradient, in that order.`)
          if (fit > 1e-12) return fail(`A + B cos t + C sin t misses the cost by ${fit}. From the cost at 0, pi/2 and pi: A = (f0 + f2) / 2, B = (f0 - f2) / 2, C = f1 - A.`)
          return { pass: true, message: `Gradient ${g}, matching the finite difference to ${fd.toExponential(0)}, and the cost is exactly a sinusoid in the angle (gap ${fit.toExponential(0)}). Next, the statistics over many circuits.` }
        },
      },
      {
        title: 'Gradient variance against the 2-design formula',
        goal: 'Sample 300 random circuits per size from n = 2 to 8 at L = 12, report each variance with its standard error, and compare with 2^n/(3(4^n - 1)). The global variance should follow the formula; the local one should not.',
        hint: 'grad_samples: for each sample draw axes = rng.integers(0, 3, size=(layers, n)) and theta = rng.uniform(0, 2 pi, size=(layers, n)), store shift_grad(n, axes, theta), and return the two columns. var_with_error: d = x - x.mean(), v = mean of d^2, standard error sqrt((mean of d^4 - v^2) / len(x)). haar_variance: 2 ** n / (3 * (4 ** n - 1)).',
        code: `${pyHead('Step 3: gradient variance against the 2-design formula', 'Many random circuits per size, one exact gradient each.')}

${SIM}

${SHIFT}

${SAMPLER_DOC}
    # TODO: draw random axes and angles, take shift_grad for each sample
    return np.zeros(samples), np.zeros(samples)

${VAR_DOC}
    # TODO
    return 0.0, 0.0

${HAAR_DOC}
    # TODO
    return 0.0

${STEP3_MAIN}
`,
        solution: `${pyHead('Step 3: gradient variance against the 2-design formula', 'Many random circuits per size, one exact gradient each.')}

${SIM}

${SHIFT}

${SAMPLER}

${STATS}

${STEP3_MAIN}
`,
        validate: ({ stdout, stderr }) => {
          if (errored(stderr)) return fail('Fix the error above first.')
          const rows = [...stdout.matchAll(/^\s*(\d)\s+([\d.]+) \+- ([\d.]+)\s+([\d.]+) \+- ([\d.]+)\s+([\d.]+)\s*$/gm)]
            .map((m) => m.slice(1, 7).map(Number))
          if (rows.length < 7) return fail('Print one row for each n from 2 to 8.')
          const meanG = num(stdout, /mean global gradient at n = 8: ([+-][\d.]+)/)
          if (meanG === 0 && rows.every((r) => r[1] === 0 && r[3] === 0)) return fail('Every gradient is 0: grad_samples still returns zeros. Draw a random circuit per sample and take its gradient.')
          if (rows.every((r) => r[1] === 0)) return fail('The variances are printed as 0: write var_with_error.')
          if (rows.every((r) => r[2] === 0)) return fail('The standard errors are all 0: var_with_error should return sqrt((m4 - var^2) / N) as its second value.')
          if (rows.every((r) => r[5] === 0)) return fail('The 2-design column is 0: write haar_variance as 2^n / (3 (4^n - 1)).')
          if (!near(rows[2][5], 0.02092, 1e-5)) return fail(`At n = 4 the 2-design value is 16/765 = 0.02092; you have ${rows[2][5]}.`)
          const off = rows.find((r) => Math.abs(r[1] - r[5]) > 4 * r[2] + 0.15 * r[5])
          if (off) return fail(`At n = ${off[0]} the global variance ${off[1]} is far from the formula's ${off[5]}. Draw angles uniformly on [0, 2 pi) and axes uniformly from 0, 1, 2.`)
          const hg = num(stdout, /halvings per qubit: global ([\d.-]+)/)
          const hl = num(stdout, /halvings per qubit: global [\d.-]+, local ([\d.-]+)/)
          if (hg === null || hl === null) return fail('Print the halvings per qubit.')
          if (!(hg > 0.85 && hg < 1.2)) return fail(`The global variance should halve about once per qubit; yours halves ${hg} times.`)
          if (!(hl < 0.35)) return fail(`At L = 12 the local variance should stay roughly flat; yours halves ${hl} times per qubit. Check that the local cost reads only qubit 0.`)
          return { pass: true, message: `The global variance halves ${hg} times per qubit and matches 2^n / 3(4^n - 1) within error at every n. The local one halves only ${hl} times at L = 12. Next, find out why, and whether it lasts.` }
        },
      },
      {
        title: 'Depth, and the small-angle start',
        goal: 'Sweep the depth at n = 8 for both costs and compare L = 1 with its closed forms. Then add the small-angle start and sweep n again at L = 4. Plot both sweeps.',
        hint: 'In grad_samples, when init == "small", draw theta = rng.normal(0, SIGMA, size=(layers, n)) instead of the uniform angles. For the plot: two panels with plt.subplots(1, 2); semilogy the depth sweep (global and local, plus a horizontal line at haar_variance(8)) and the small-angle sweep against n (global, local, and the 2-design values).',
        code: `${pyHead('Step 4: depth, and the small-angle start', 'When does a local cost keep its gradient, and does starting near zero help?')}

${SIM}

${SHIFT}

${SAMPLER_DOC}
    out = np.zeros((samples, 2))
    for k in range(samples):
        axes = rng.integers(0, 3, size=(layers, n))
        # TODO: for init == "small", draw normal angles with spread SIGMA instead
        theta = rng.uniform(0, 2 * np.pi, size=(layers, n))
        out[k] = shift_grad(n, axes, theta)
    return out[:, 0], out[:, 1]

${STATS}

${STEP4_MAIN}

# TODO: plot both sweeps, two panels, log scale
`,
        solution: `${pyHead('Step 4: depth, and the small-angle start', 'When does a local cost keep its gradient, and does starting near zero help?')}

${SIM}

${SHIFT}

${SAMPLER}

${STATS}

${STEP4_MAIN}

${STEP4_PLOT}
`,
        validate: ({ code: source, stdout, stderr, imageCount }) => {
          if (errored(stderr)) return fail('Fix the error above first.')
          const code = live(source)
          const depth = [...stdout.matchAll(/^\s*(\d+)\s+([\d.]+)\s+([\d.]+)\s*$/gm)].map((m) => m.slice(1, 4).map(Number))
          const d = Object.fromEntries(depth.filter((r) => [1, 2, 4, 8, 16, 32].includes(r[0]) && r[1] < 1 && r[0] >= 1).slice(0, 6).map((r) => [r[0], r]))
          if (!d[1] || !d[32]) return fail('Print the depth sweep for L = 1 to 32.')
          if (!(d[1][2] > 0.15)) return fail(`At L = 1 the local variance should be near 1/4; you have ${d[1][2]}.`)
          if (!(d[32][2] < d[1][2] / 5)) return fail(`The local variance should fall with depth; it goes from ${d[1][2]} at L = 1 to ${d[32][2]} at L = 32.`)
          if (!(Math.abs(d[1][1] - 0.00055) < 0.0003)) return fail(`At L = 1 the global variance should be near (1/4)(5/12)^7 = 0.00055; you have ${d[1][1]}.`)
          const mean = num(stdout, /mean small-angle local gradient at n = 8: ([+-][\d.]+)/)
          const hs = num(stdout, /small-angle: global ([\d.-]+)/)
          if (mean === null || hs === null) return fail('Print the small-angle table, the mean local gradient and the halvings.')
          if (Math.abs(mean) < 0.1) return fail(`With small angles the local gradient should average near -0.236; yours is ${mean}, so the angles are still uniform. Draw normal angles with spread SIGMA when init is "small".`)
          if (!(hs > 0.7 && hs < 1.3)) return fail(`With small angles the global variance should still halve about once per qubit; yours halves ${hs} times.`)
          if (!/plt\.\w+/.test(code.replace(/^import matplotlib.*$/m, ''))) return fail('Plot both sweeps with matplotlib.')
          if (!imageCount) return fail('No chart was produced. Make sure the figure is drawn.')
          return { pass: true, message: `The local variance falls from ${d[1][2]} at L = 1 to ${d[32][2]} at L = 32, and a small start keeps it near 1/9 while the global still halves ${hs} times per qubit. Last, what a gradient costs on a device.` }
        },
      },
      {
        title: 'Shots, noise and the shot bill',
        goal: 'Turn the 2-design variance into shots for n = 8 to 50, measure how often a device gets the gradient\'s sign right at n = 8, and test the noise model F = (1 - \\epsilon)^{L(n-1)} against a Qiskit Aer run with depolarizing CZ gates.',
        hint: 'shot_estimate: 2 * rng.binomial(shots, (1 + c) / 2) / shots - 1, the mean of shots readings of +1 or -1. shots_needed: 2 / var. noise_factor: (1 - eps) ** (layers * (n - 1)). The main block runs the rest.',
        code: `${pyHead('Step 5: shots, noise and the shot bill', 'What a gradient costs when every number comes from measurements.')}

${SIM}

${STATS}

${SHOT_DOC}
    # TODO
    return c

${NEED_DOC}
    # TODO
    return 0.0

${NOISE_DOC}
    # TODO
    return 1.0

${STEP5_MAIN}
`,
        solution: `${pyHead('Step 5: shots, noise and the shot bill', 'What a gradient costs when every number comes from measurements.')}

${SIM}

${STATS}

${HW}

${STEP5_MAIN}
`,
        validate: ({ stdout, stderr }) => {
          if (errored(stderr)) return fail('Fix the error above first.')
          const s50 = num(stdout, /^\s*50\s+[\d.e+-]+\s+([\d.e+-]+)/m)
          const signs = [...stdout.matchAll(/(\d+) shots: sign right ([\d.]+)/g)].map((m) => [Number(m[1]), parseFloat(m[2])])
          const kg = num(stdout, /gradient kept, global ([\d.-]+)/)
          const kl = num(stdout, /gradient kept, global [\d.-]+, local ([\d.-]+)/)
          const model = num(stdout, /model \(1 - eps\)\^\(CZ count\) = ([\d.]+)/)
          const cz = num(stdout, /CZ after routing onto a line: (\d+)/)
          if (s50 === null || signs.length < 3 || kg === null || model === null || cz === null) return fail('Print the shot table, the three sign lines, the Aer comparison and the routing count.')
          if (s50 === 0) return fail('shots_needed returns 0: it should be 2 / Var.')
          if (!near(s50, 6.76e15, 0.05e15)) return fail(`At 50 qubits the 2-design needs about 6.76e15 shots per run; you have ${s50}.`)
          if (signs.every(([, r]) => r === 1)) return fail('Every sign is right: shot_estimate still returns the exact value. Draw a binomial count of +1 readings.')
          const [r100, r1k, r10k] = signs.map(([, r]) => r)
          if (!(r100 < r1k && r1k < r10k && r100 < 0.7)) return fail(`More shots should get more signs right; you have ${r100}, ${r1k}, ${r10k}.`)
          if (model === 1) return fail('noise_factor returns 1: it should be (1 - eps) to the power of the CZ count, L(n - 1).')
          if (!near(model, 0.786, 2e-3)) return fail(`For 24 CZ at eps = 0.01 the model gives 0.786; you have ${model}.`)
          if (!(Math.abs(kg - model) < 0.05 && kl > model)) return fail(`Aer should keep about the model's share of the global gradient and more of the local one; it kept ${kg} and ${kl}. Leave the Aer block as it is.`)
          if (cz !== 24) return fail(`A nearest-neighbour ladder needs no SWAPs on a line: expect 24 CZ, you have ${cz}.`)
          return { pass: true, message: `Project done. One gradient at 50 qubits needs about ${s50.toExponential(1)} shots per run. At n = 8, 100 shots get the sign right only ${(r100 * 100).toFixed(0)}% of the time. Aer keeps ${kg} of the global gradient against the model's ${model}, and ${kl} of the local one, because errors outside its light cone never reach it.` }
        },
      },
    ],
    challenges: [
      'Build true identity-block initialisation (Grant et al., 2019): split the layers into pairs and set each second layer so the pair multiplies to the identity. Does the global cost still halve with every qubit at the start? Does the local cost do better than with small angles?',
      'Take the gradient with respect to an angle in the middle layer instead of the first. McClean\'s argument needs the circuit on both sides to be random; at L = 12, does the local cost still escape?',
      'Replace the ladder with a ring, cz(n-1, 0) added. How fast does the light cone of Z on qubit 0 grow now, and at what depth does the local variance at n = 8 reach the 2-design value 0.0013?',
      'Compute the local cost at n = 50, L = 3 by simulating only the qubits inside its light cone. What does that say about whether a shallow local cost could show a quantum advantage?',
      'Train with shots: run gradient descent with 1,000 shots per run at n = 8, from the small-angle start, on the global and on the local cost. How many steps does each take to lower its cost by 0.5, if it gets there at all?',
    ],
    expectedOutput:
      'Code step 1 prints a norm of 1, a gap to Qiskit of 1.1 \\times 10^{-16}, global cost 0.37032 and local cost -0.36817, with 24 angles and 18 CZ gates. Step 2 prints a shift-rule gradient of +0.010810 (global) and -0.217524 (local), a finite-difference gap of 1.3 \\times 10^{-11}, the curve 0.3198 + 0.0400\\cos t - 0.0327\\sin t matching the cost to 6 \\times 10^{-16}, and a swing R = 0.0517. Step 3 prints global variances from 0.0837 at n = 2 to 0.00122 at n = 8, each within its standard error of 2^n/(3(4^n - 1)) (0.0889 to 0.0013); local variances of 0.0988 at n = 2 and near 0.06 from n = 3 to 8; 1.04 halvings per qubit for global against 0.09 for local; and a mean global gradient of -0.0015 at n = 8. Step 4 prints, at n = 8, a local variance falling from 0.221 at L = 1 to 0.0111 at L = 32, with the global between 0.00056 and 0.0026 at every depth (formula at L = 1: 0.00055). With small angles at L = 4 the local variance stays between 0.111 and 0.124 with mean -0.2366, and the global halves 0.99 times per qubit. It also draws the two-panel chart. Step 5 prints shot needs of 1,536 per run at n = 8 (0.31 s), 6.29 \\times 10^{6} at n = 20 (21 min) and 6.76 \\times 10^{15} at n = 50 (4.3 \\times 10^{4} years). It prints a typical gradient of 0.0331 at n = 8, signs right 0.540, 0.750 and 0.903 at 100, 1,000 and 10,000 shots, against 0.639, 0.811 and 0.933 from the normal approximation. Aer keeps 0.793 of the global gradient and 0.907 of the local one, against the model\'s 0.786, and routing onto a line leaves 24 CZ. In the Lab the coach walks the same path: sample, sweep n, sweep depth, sweep n with small angles, measure with shots, add CZ error.',
    paper: {
      cite: 'Barren plateaus in quantum neural network training landscapes by McClean, Boixo, Smelyanskiy, Babbush & Neven (2018); Cost function dependent barren plateaus in shallow parametrized quantum circuits by Cerezo, Sone, Volkoff, Cincio & Coles (2021)',
      arxiv: '1803.11173',
    },
}

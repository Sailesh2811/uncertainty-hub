// Brief, guided code track and lab wiring for one project workspace.
// One module per project so /projects/:slug downloads only its own brief —
// see ../projectWorkspaces.js for the loader that maps slugs to these files.

export default {
    slug: 'error-mitigation-zne-pec',
    level: 'advanced',
    levelLabel: 'Advanced',
    tag: 'Error Mitigation',
    title: 'Zero-Noise Extrapolation and Probabilistic Error Cancellation on NISQ Hardware',
    estimate: '45 to 60 min',
    summary:
      "Today's quantum chips are too noisy to trust a raw answer, but too small for full error correction. Error mitigation bridges that gap: instead of fixing the qubits, it uses clever post-processing to estimate what a clean device would have measured. You will build the two workhorse methods. Zero-Noise Extrapolation (ZNE) deliberately makes the noise worse at known scale factors, then extrapolates the results back to the zero-noise axis. Probabilistic Error Cancellation (PEC) inverts the noise channel mathematically using a quasi-probability decomposition with negative weights, and samples it with a signed estimator. Both recover the true expectation value \\langle Z\\rangle, at the cost of extra shots.",
    concepts: ['Noise channels', 'Gate folding', 'Richardson extrapolation', 'Quasi-probability', 'Sampling overhead'],
    objectives: [
      'Measure an observable on a simulated noisy device and see how far the noise pulls it from the true value.',
      'Amplify the noise with gate folding to known scale factors \\lambda = 1, 3, 5 without changing the ideal answer.',
      'Fit and extrapolate the noisy points back to \\lambda \\to 0 to recover a mitigated estimate (ZNE).',
      'Invert the depolarizing channel with a quasi-probability decomposition and recover the ideal value with a signed Monte-Carlo estimator (PEC).',
      'Read off the sampling overhead \\gamma and understand why mitigation only stretches, never replaces, fault tolerance.',
    ],
    steps: [
      {
        title: 'See the damage the noise does',
        body:
          'Build a small circuit whose ideal observable you know exactly (here four tiny rotations give \\langle Z\\rangle = \\cos(\\pi/3) = 0.5). Run it once with no noise and once through a depolarizing noise model. The noisy value is pulled toward zero: that gap is the error mitigation has to remove.',
      },
      {
        title: 'Amplify the noise on purpose (gate folding)',
        body:
          'You cannot make hardware quieter on demand, but you can make it noisier in a controlled way. Global folding replaces the circuit U with U(U^{\\dagger}U)^{n}, which is mathematically the same operation but runs 3, 5, 7... times as many gates. The ideal result is unchanged while the noise scales up by \\lambda, giving you several points along the noise axis.',
      },
      {
        title: 'Extrapolate back to zero noise (ZNE)',
        body:
          'With measured values at \\lambda = 1, 3, 5 you can fit a curve and evaluate it at \\lambda = 0, where the noise would vanish. A straight-line (Richardson) fit is the simplest; an exponential fit matches the real decay better. The extrapolated intercept is your mitigated estimate, much closer to the true 0.5 than the raw noisy number.',
      },
      {
        title: 'Invert the noise directly (PEC)',
        body:
          'PEC takes a different route: it writes the inverse of the depolarizing channel as a weighted sum of Pauli operations \\{I, X, Y, Z\\}. Two of the weights come out negative, so the inverse is not a physical channel, but you can still sample it. Apply each Pauli with probability |q|/\\gamma, keep its sign in the average, and the signed mean is an unbiased estimate of the ideal value. The overhead \\gamma = \\sum|q| tells you how many extra shots that costs.',
      },
    ],
    codeTrack: [
      {
        title: 'Measure a noisy observable',
        goal: 'Run the same circuit ideally and through a depolarizing noise model, and print the gap. The noisy \\langle Z\\rangle should sit clearly below the ideal 0.5.',
        hint: 'Build the noise model with NoiseModel() and add_all_qubit_quantum_error(depolarizing_error(0.04, 1), [...]). Pass it as AerSimulator(noise_model=noise).',
        code: `# Step 1: how badly does noise bias a measurement?
# Our circuit has a known ideal answer: <Z> = cos(pi/3) = 0.5.
import numpy as np
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator
from qiskit_aer.noise import NoiseModel, depolarizing_error

def build_circuit():
    qc = QuantumCircuit(1, 1)
    for _ in range(4):
        qc.ry(np.pi / 12, 0)   # four small rotations sum to pi/3
    return qc

def expectation_z(qc, noise_model=None, shots=16384):
    circ = qc.copy()
    circ.measure(0, 0)
    sim = AerSimulator(noise_model=noise_model)
    counts = sim.run(circ, shots=shots).result().get_counts()
    p0 = counts.get('0', 0) / shots
    p1 = counts.get('1', 0) / shots
    return p0 - p1

# TODO: build a depolarizing noise model (p = 0.04 on every 1-qubit gate)
# noise = NoiseModel()
# noise.add_all_qubit_quantum_error(depolarizing_error(0.04, 1), ['ry', 'id'])
noise = None

ideal = expectation_z(build_circuit())
noisy = expectation_z(build_circuit(), noise)
print(f"Ideal  <Z> = {ideal:+.3f}")
print(f"Noisy  <Z> = {noisy:+.3f}")
print(f"Error      = {abs(noisy - ideal):.3f}")
`,
        solution: `# Step 1: how badly does noise bias a measurement?
# Our circuit has a known ideal answer: <Z> = cos(pi/3) = 0.5.
import numpy as np
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator
from qiskit_aer.noise import NoiseModel, depolarizing_error

def build_circuit():
    qc = QuantumCircuit(1, 1)
    for _ in range(4):
        qc.ry(np.pi / 12, 0)   # four small rotations sum to pi/3
    return qc

def expectation_z(qc, noise_model=None, shots=16384):
    circ = qc.copy()
    circ.measure(0, 0)
    sim = AerSimulator(noise_model=noise_model)
    counts = sim.run(circ, shots=shots).result().get_counts()
    p0 = counts.get('0', 0) / shots
    p1 = counts.get('1', 0) / shots
    return p0 - p1

noise = NoiseModel()
noise.add_all_qubit_quantum_error(depolarizing_error(0.04, 1), ['ry', 'id'])

ideal = expectation_z(build_circuit())
noisy = expectation_z(build_circuit(), noise)
print(f"Ideal  <Z> = {ideal:+.3f}")
print(f"Noisy  <Z> = {noisy:+.3f}")
print(f"Error      = {abs(noisy - ideal):.3f}")
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/depolarizing_error/.test(code) || !/add_all_qubit_quantum_error/.test(code)) {
            return { pass: false, message: 'Build the noise model with depolarizing_error and add_all_qubit_quantum_error.' }
          }
          const m = stdout.match(/Error\s*=\s*([\d.]+)/)
          if (!m || parseFloat(m[1]) < 0.02) return { pass: false, message: 'The noisy value should sit clearly below the ideal 0.5. Make sure the noise model is passed in.' }
          return { pass: true, message: `Noise pulled <Z> off by ${m[1]}. Now amplify that noise on purpose.` }
        },
      },
      {
        title: 'Amplify the noise with gate folding',
        goal: 'Implement global folding U -> U(U† U)^n and measure at scale factors 1, 3, 5. The values should decay as the noise grows.',
        hint: 'For scale = 2n+1, compose the circuit with its inverse then itself, n times: folded = folded.compose(inv).compose(qc).',
        code: `# Step 2: gate folding amplifies noise WITHOUT changing the ideal answer
# Global folding maps U -> U (U^dag U)^n. That is the identity mathematically,
# so the ideal <Z> is unchanged, but it runs (2n+1)x as many noisy gates.
import numpy as np
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator
from qiskit_aer.noise import NoiseModel, depolarizing_error

def build_circuit():
    qc = QuantumCircuit(1)
    for _ in range(4):
        qc.ry(np.pi / 12, 0)
    return qc

def expectation_z(qc, noise_model, shots=16384):
    circ = qc.copy()
    circ.measure_all()
    counts = AerSimulator(noise_model=noise_model).run(circ, shots=shots).result().get_counts()
    p0 = sum(n for b, n in counts.items() if b[-1] == '0') / shots
    return 2 * p0 - 1

def fold_global(qc, scale):
    n = (scale - 1) // 2
    folded = qc.copy()
    inv = qc.inverse()
    # TODO: append (inv then qc) n times to amplify the noise
    # for _ in range(n):
    #     folded = folded.compose(inv).compose(qc)
    return folded

noise = NoiseModel()
noise.add_all_qubit_quantum_error(depolarizing_error(0.04, 1), ['ry', 'id'])

for scale in (1, 3, 5):
    val = expectation_z(fold_global(build_circuit(), scale), noise)
    print(f"lambda = {scale}:  <Z> = {val:+.3f}")
`,
        solution: `# Step 2: gate folding amplifies noise WITHOUT changing the ideal answer
# Global folding maps U -> U (U^dag U)^n. That is the identity mathematically,
# so the ideal <Z> is unchanged, but it runs (2n+1)x as many noisy gates.
import numpy as np
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator
from qiskit_aer.noise import NoiseModel, depolarizing_error

def build_circuit():
    qc = QuantumCircuit(1)
    for _ in range(4):
        qc.ry(np.pi / 12, 0)
    return qc

def expectation_z(qc, noise_model, shots=16384):
    circ = qc.copy()
    circ.measure_all()
    counts = AerSimulator(noise_model=noise_model).run(circ, shots=shots).result().get_counts()
    p0 = sum(n for b, n in counts.items() if b[-1] == '0') / shots
    return 2 * p0 - 1

def fold_global(qc, scale):
    n = (scale - 1) // 2
    folded = qc.copy()
    inv = qc.inverse()
    for _ in range(n):
        folded = folded.compose(inv).compose(qc)
    return folded

noise = NoiseModel()
noise.add_all_qubit_quantum_error(depolarizing_error(0.04, 1), ['ry', 'id'])

for scale in (1, 3, 5):
    val = expectation_z(fold_global(build_circuit(), scale), noise)
    print(f"lambda = {scale}:  <Z> = {val:+.3f}")
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/compose\s*\(/.test(code)) return { pass: false, message: 'Fold the circuit with folded.compose(inv).compose(qc) inside the loop.' }
          const vals = [...stdout.matchAll(/lambda\s*=\s*\d+:\s*<Z>\s*=\s*([+-][\d.]+)/g)].map((m) => parseFloat(m[1]))
          if (vals.length < 3) return { pass: false, message: 'Print <Z> at lambda = 1, 3 and 5.' }
          if (!(vals[0] > vals[1] && vals[1] > vals[2])) {
            return { pass: false, message: 'The value should decay as lambda grows. Check that folding actually appends gates.' }
          }
          return { pass: true, message: 'Noise amplified: the observable decays along the noise axis. Now extrapolate back.' }
        },
      },
      {
        title: 'Extrapolate to zero noise (ZNE)',
        goal: 'Fit the folded points and evaluate the fit at \\lambda = 0. The mitigated estimate should land close to the true 0.5, beating the raw noisy value.',
        hint: 'np.polyfit(scales, values, 1) gives [slope, intercept]; the intercept is the value at lambda = 0. Or fit ln(values) for an exponential model.',
        code: `# Step 3: extrapolate the noisy points back to zero noise
import numpy as np
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator
from qiskit_aer.noise import NoiseModel, depolarizing_error

def build_circuit():
    qc = QuantumCircuit(1)
    for _ in range(4):
        qc.ry(np.pi / 12, 0)
    return qc

def expectation_z(qc, noise_model, shots=16384):
    circ = qc.copy()
    circ.measure_all()
    counts = AerSimulator(noise_model=noise_model).run(circ, shots=shots).result().get_counts()
    p0 = sum(n for b, n in counts.items() if b[-1] == '0') / shots
    return 2 * p0 - 1

def fold_global(qc, scale):
    n = (scale - 1) // 2
    folded, inv = qc.copy(), qc.inverse()
    for _ in range(n):
        folded = folded.compose(inv).compose(qc)
    return folded

noise = NoiseModel()
noise.add_all_qubit_quantum_error(depolarizing_error(0.04, 1), ['ry', 'id'])

IDEAL = 0.5
scales = np.array([1, 3, 5])
values = np.array([expectation_z(fold_global(build_circuit(), s), noise) for s in scales])
noisy = values[0]

# TODO: fit a line to (scales, values) and read off the value at lambda = 0
# slope, intercept = np.polyfit(scales, values, 1)
# mitigated = intercept
mitigated = noisy   # placeholder

print(f"Noisy      <Z> = {noisy:+.3f}   (error {abs(noisy - IDEAL):.3f})")
print(f"Mitigated  <Z> = {mitigated:+.3f}   (error {abs(mitigated - IDEAL):.3f})")
print(f"Ideal      <Z> = {IDEAL:+.3f}")
`,
        solution: `# Step 3: extrapolate the noisy points back to zero noise
import numpy as np
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator
from qiskit_aer.noise import NoiseModel, depolarizing_error

def build_circuit():
    qc = QuantumCircuit(1)
    for _ in range(4):
        qc.ry(np.pi / 12, 0)
    return qc

def expectation_z(qc, noise_model, shots=16384):
    circ = qc.copy()
    circ.measure_all()
    counts = AerSimulator(noise_model=noise_model).run(circ, shots=shots).result().get_counts()
    p0 = sum(n for b, n in counts.items() if b[-1] == '0') / shots
    return 2 * p0 - 1

def fold_global(qc, scale):
    n = (scale - 1) // 2
    folded, inv = qc.copy(), qc.inverse()
    for _ in range(n):
        folded = folded.compose(inv).compose(qc)
    return folded

noise = NoiseModel()
noise.add_all_qubit_quantum_error(depolarizing_error(0.04, 1), ['ry', 'id'])

IDEAL = 0.5
scales = np.array([1, 3, 5])
values = np.array([expectation_z(fold_global(build_circuit(), s), noise) for s in scales])
noisy = values[0]

slope, intercept = np.polyfit(scales, values, 1)
mitigated = intercept   # the fit evaluated at lambda = 0

print(f"Noisy      <Z> = {noisy:+.3f}   (error {abs(noisy - IDEAL):.3f})")
print(f"Mitigated  <Z> = {mitigated:+.3f}   (error {abs(mitigated - IDEAL):.3f})")
print(f"Ideal      <Z> = {IDEAL:+.3f}")
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/polyfit|np\.exp|curve_fit/.test(code)) return { pass: false, message: 'Use np.polyfit (or an exponential fit) to extrapolate to lambda = 0.' }
          const m = stdout.match(/Mitigated\s*<Z>\s*=\s*([+-][\d.]+)/)
          if (!m) return { pass: false, message: 'Print the mitigated <Z>.' }
          const err = Math.abs(parseFloat(m[1]) - 0.5)
          if (err > 0.12) return { pass: false, message: `Mitigated value is still ${err.toFixed(2)} off the ideal 0.5. Check the extrapolation.` }
          return { pass: true, message: `ZNE recovered <Z> within ${err.toFixed(3)} of the ideal. Now try inverting the noise directly.` }
        },
      },
      {
        title: 'Cancel the noise by sampling (PEC)',
        goal: 'Build the quasi-probability inverse of the depolarizing channel and run the signed estimator. The PEC value should converge to the ideal 0.5.',
        hint: 'Accumulate gamma * sign(q_j) * z each shot, where z is the noisy Z outcome flipped for X and Y. The average is unbiased.',
        code: `# Step 4: Probabilistic Error Cancellation inverts the noise channel
# The inverse of the depolarizing channel is a quasi-probability sum over the
# Pauli ops {I, X, Y, Z} -- with NEGATIVE weights on X, Y, Z. We can't apply a
# negative-probability op, but we can sample it and keep the sign.
import numpy as np

p = 0.10          # depolarizing error probability
E0 = 0.5          # ideal <Z>
noisy = (1 - p) * E0   # depolarizing shrinks <Z> by (1-p)

inv = 1 / (1 - p)
weights = {'I': (1 + 3*inv) / 4, 'X': (1 - inv) / 4, 'Y': (1 - inv) / 4, 'Z': (1 - inv) / 4}
gamma = sum(abs(q) for q in weights.values())   # sampling overhead
print("Quasi-probabilities:", {k: round(v, 3) for k, v in weights.items()})
print(f"Overhead gamma = {gamma:.3f},  shot cost gamma^2 = {gamma**2:.2f}x")

rng = np.random.default_rng(0)
paulis = list(weights)
probs = np.array([abs(weights[k]) for k in paulis]) / gamma
signs = {k: (1 if weights[k] >= 0 else -1) for k in paulis}
flips = {'I': 1, 'Z': 1, 'X': -1, 'Y': -1}   # X, Y anticommute with Z

shots = 60000
acc = 0.0
for _ in range(shots):
    j = paulis[rng.choice(len(paulis), p=probs)]
    z = 1 if rng.random() < (1 + noisy) / 2 else -1
    z *= flips[j]
    # TODO: add this shot's signed, overhead-scaled contribution to acc
    # acc += gamma * signs[j] * z
est = acc / shots

print(f"Noisy   <Z> = {noisy:+.3f}")
print(f"PEC     <Z> = {est:+.3f}")
print(f"Ideal   <Z> = {E0:+.3f}")
`,
        solution: `# Step 4: Probabilistic Error Cancellation inverts the noise channel
# The inverse of the depolarizing channel is a quasi-probability sum over the
# Pauli ops {I, X, Y, Z} -- with NEGATIVE weights on X, Y, Z. We can't apply a
# negative-probability op, but we can sample it and keep the sign.
import numpy as np

p = 0.10          # depolarizing error probability
E0 = 0.5          # ideal <Z>
noisy = (1 - p) * E0   # depolarizing shrinks <Z> by (1-p)

inv = 1 / (1 - p)
weights = {'I': (1 + 3*inv) / 4, 'X': (1 - inv) / 4, 'Y': (1 - inv) / 4, 'Z': (1 - inv) / 4}
gamma = sum(abs(q) for q in weights.values())   # sampling overhead
print("Quasi-probabilities:", {k: round(v, 3) for k, v in weights.items()})
print(f"Overhead gamma = {gamma:.3f},  shot cost gamma^2 = {gamma**2:.2f}x")

rng = np.random.default_rng(0)
paulis = list(weights)
probs = np.array([abs(weights[k]) for k in paulis]) / gamma
signs = {k: (1 if weights[k] >= 0 else -1) for k in paulis}
flips = {'I': 1, 'Z': 1, 'X': -1, 'Y': -1}   # X, Y anticommute with Z

shots = 60000
acc = 0.0
for _ in range(shots):
    j = paulis[rng.choice(len(paulis), p=probs)]
    z = 1 if rng.random() < (1 + noisy) / 2 else -1
    z *= flips[j]
    acc += gamma * signs[j] * z
est = acc / shots

print(f"Noisy   <Z> = {noisy:+.3f}")
print(f"PEC     <Z> = {est:+.3f}")
print(f"Ideal   <Z> = {E0:+.3f}")
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/acc\s*\+=\s*gamma\s*\*\s*signs/.test(code)) {
            return { pass: false, message: 'Accumulate acc += gamma * signs[j] * z for each shot.' }
          }
          const m = stdout.match(/PEC\s*<Z>\s*=\s*([+-][\d.]+)/)
          if (!m) return { pass: false, message: 'Print the PEC <Z> estimate.' }
          const err = Math.abs(parseFloat(m[1]) - 0.5)
          if (err > 0.06) return { pass: false, message: `PEC estimate is ${err.toFixed(3)} off the ideal. Check the signed estimator.` }
          return { pass: true, message: 'Project done. The signed estimator cancelled the noise and recovered the true value.' }
        },
      },
    ],
    challenges: [
      'Add a lambda = 7 fold point and compare a linear fit against an exponential fit — which extrapolation is more accurate?',
      'Sweep the noise probability p and plot the PEC overhead gamma; confirm the shot cost grows like gamma squared.',
      'Replace the single-qubit circuit with a 2-qubit Bell circuit and mitigate the ZZ correlator instead of <Z>.',
      'Read Temme, Bravyi and Gambetta (arXiv:1612.02058) and match their quasi-probability overhead formula to what you measured.',
    ],
    expectedOutput:
      'Step 1: the noisy <Z> sits well below the ideal 0.5. Step 2: the value decays monotonically at lambda = 1, 3, 5. Step 3: the extrapolated (mitigated) value lands within ~0.05 of 0.5, far better than the raw noisy number. Step 4: the quasi-probabilities show negative X/Y/Z weights, the overhead gamma exceeds 1, and the signed PEC estimate converges to the ideal 0.5. In the Lab, the ZNE chart shows the fit crossing the true line at lambda = 0, and the PEC sampler crawls from the noisy value up to the ideal as shots grow.',
    paper: {
      cite: 'Error mitigation for short-depth quantum circuits by Temme, Bravyi & Gambetta (2017)',
      arxiv: '1612.02058',
    },
}

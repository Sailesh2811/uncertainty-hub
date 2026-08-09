// Brief, guided code track and lab wiring for one project workspace.
// One module per project so /projects/:slug downloads only its own brief —
// see ../projectWorkspaces.js for the loader that maps slugs to these files.

export default {
    slug: 'shor-factoring-rsa',
    level: 'intermediate',
    levelLabel: 'Intermediate',
    tag: 'Factoring',
    title: "Shor's Algorithm: Factoring 15 and 21, and the Threat to RSA",
    summary:
      'Break a number into its prime factors the way a quantum computer threatens to break RSA encryption. The secret is a detour: factoring N reduces to finding the period r of the function f(x) = a^x \\bmod N for a random base a. Once you know r, simple classical arithmetic (a greatest-common-divisor) hands you the factors. Finding that period is exponentially slow classically but fast on a quantum computer, which loads every x at once and uses the quantum Fourier transform to read the period out of the interference pattern. You will run the full pipeline on N = 15 and N = 21, recover the period with quantum phase estimation, and pull out the factors — the exact attack that makes large-scale quantum computers a threat to RSA.',
    estimate: '45 to 60 min',
    concepts: ['Period (order) finding', 'Modular exponentiation', 'Quantum Fourier transform', 'Continued fractions', 'RSA / public-key cryptography'],
    objectives: [
      'See why factoring N reduces to finding the period r of f(x) = a^x \\bmod N for a random base a.',
      'Recover the factors classically from the period using \\gcd(a^{r/2} \\pm 1,\\ N).',
      'Build the quantum order-finding circuit: a counting register, controlled modular exponentiation, and an inverse QFT.',
      'Measure the phase, turn it into the period with continued fractions, and factor N = 15 end-to-end.',
    ],
    steps: [
      {
        title: 'Turn factoring into period-finding',
        body:
          'Pick a random base a with no common factor with N. The function f(x) = a^x \\bmod N repeats with some period r (its "order"): a^{x+r} \\equiv a^x. If r is even and a^{r/2} \\not\\equiv -1 \\bmod N, then a^{r/2} - 1 and a^{r/2} + 1 share real factors with N. So \\gcd(a^{r/2} - 1, N) and \\gcd(a^{r/2} + 1, N) give you the prime factors. The whole problem now is: find r. That single step is the bottleneck a quantum computer demolishes.',
      },
      {
        title: 'Find the period the quantum way',
        body:
          'Put a counting register of t qubits into a uniform superposition over all x, and compute a^x \\bmod N into a work register. The work register now holds every power at once, and the counting register is entangled with it so that it only contains x-values spaced exactly r apart. An inverse quantum Fourier transform turns that hidden spacing into sharp peaks: measuring the counting register returns a value y close to a multiple of 2^t / r.',
      },
      {
        title: 'Read the period from the phase',
        body:
          'The measurement gives a fraction y / 2^t that is close to j / r for some integer j. Continued fractions find the best small-denominator fraction near y / 2^t, and that denominator is your candidate period r. You verify it (does a^r \\equiv 1?) and, if it is even and useful, feed it into the gcd step. A few shots are usually enough because the peaks are tall.',
      },
      {
        title: 'Factor — and see the RSA threat',
        body:
          'For N = 15 with a = 7 the period is r = 4, so a^{r/2} = 7^2 = 49 \\equiv 4 \\bmod 15, and \\gcd(3, 15) = 3, \\gcd(5, 15) = 5 — the factors. RSA public keys are exactly products of two large primes; the security rests on factoring being infeasible. Shor turns that infeasible step into a polynomial-time quantum computation, which is why a large fault-tolerant quantum computer would break RSA and why the world is moving to post-quantum cryptography.',
      },
    ],
    codeTrack: [
      {
        title: 'Factoring is period-finding (the classical core)',
        goal: 'Find the period r of a^x mod N classically, then recover the factors with gcd. This is the whole algorithm except the slow step.',
        hint: 'r is the smallest r >= 1 with pow(a, r, N) == 1. Then x = pow(a, r//2, N) and the factors are gcd(x-1, N) and gcd(x+1, N).',
        code: `# Step 1: factoring reduces to period-finding
# To factor N, pick a base a coprime to N and find the PERIOD r of
# f(x) = a^x mod N  (the smallest r with a^r = 1 mod N). If r is even and
# a^(r/2) != -1 mod N, then gcd(a^(r/2) +/- 1, N) are real factors of N.
# Finding r is the ONLY hard part -- everything else is fast arithmetic.
from math import gcd

N = 15
a = 7

# TODO: find the period r (smallest r >= 1 with pow(a, r, N) == 1)
# r = 1
# while pow(a, r, N) != 1:
#     r += 1
r = None

if r:
    x = pow(a, r // 2, N)
    f1, f2 = gcd(x - 1, N), gcd(x + 1, N)
    print(f"base a = {a}, period r = {r}")
    print(f"a^(r/2) mod N = {x}")
    print(f"factors of {N}: {f1} and {f2}")
else:
    print("period not found yet -- fill in the TODO")
`,
        solution: `# Step 1: factoring reduces to period-finding
from math import gcd

N = 15
a = 7

r = 1
while pow(a, r, N) != 1:
    r += 1

x = pow(a, r // 2, N)
f1, f2 = gcd(x - 1, N), gcd(x + 1, N)
print(f"base a = {a}, period r = {r}")
print(f"a^(r/2) mod N = {x}")
print(f"factors of {N}: {f1} and {f2}")
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/pow\s*\(\s*a\s*,\s*r/.test(code)) return { pass: false, message: 'Find the period with a loop on pow(a, r, N) == 1.' }
          const m = stdout.match(/factors of \d+:\s*(\d+)\s*and\s*(\d+)/)
          if (!m) return { pass: false, message: 'Print the two factors so they can be checked.' }
          const f1 = Number(m[1]), f2 = Number(m[2])
          if (f1 * f2 !== 15 || f1 === 1 || f2 === 1) return { pass: false, message: 'The factors should multiply to 15 (and not be 1). Check the gcd step.' }
          return { pass: true, message: `Period r = 4 gives 15 = ${f1} × ${f2}. Now do the period-finding the quantum way.` }
        },
      },
      {
        title: 'Build the quantum order-finding circuit',
        goal: 'Assemble the quantum phase-estimation circuit for N = 15, a = 7: Hadamards on the counting register, controlled a^(2^q) mod 15, then an inverse QFT.',
        hint: 'Apply the inverse QFT to the counting register with qc.append(qft_dagger(N_COUNT), range(N_COUNT)) before measuring.',
        code: `# Step 2: the quantum order-finding circuit (QPE)
# A counting register in superposition computes a^x mod 15 into a work register;
# the inverse QFT turns the hidden period into a measurable phase. The controlled
# modular multiplications for N = 15 are standard permutations of 4 work qubits.
import numpy as np
from qiskit import QuantumCircuit

def c_amod15(a, power):
    U = QuantumCircuit(4)
    for _ in range(power):
        if a in (2, 13):
            U.swap(2, 3); U.swap(1, 2); U.swap(0, 1)
        if a in (7, 8):
            U.swap(0, 1); U.swap(1, 2); U.swap(2, 3)
        if a in (4, 11):
            U.swap(1, 3); U.swap(0, 2)
        if a in (7, 11, 13):
            for q in range(4):
                U.x(q)
    gate = U.to_gate()
    gate.name = f"{a}^{power} mod 15"
    return gate.control()

def qft_dagger(n):
    qc = QuantumCircuit(n)
    for q in range(n // 2):
        qc.swap(q, n - q - 1)
    for j in range(n):
        for m in range(j):
            qc.cp(-np.pi / float(2 ** (j - m)), m, j)
        qc.h(j)
    gate = qc.to_gate()
    gate.name = "QFT_dg"
    return gate

N_COUNT = 8
a = 7
qc = QuantumCircuit(N_COUNT + 4, N_COUNT)
qc.h(range(N_COUNT))            # counting register -> superposition of all x
qc.x(N_COUNT)                   # work register -> |1>
for q in range(N_COUNT):
    qc.append(c_amod15(a, 2 ** q), [q] + [i + N_COUNT for i in range(4)])

# TODO: apply the inverse QFT to the counting register, then measure it
# qc.append(qft_dagger(N_COUNT), range(N_COUNT))

qc.measure(range(N_COUNT), range(N_COUNT))
print("Qubits:", qc.num_qubits, " Counting qubits:", N_COUNT)
print("Circuit depth:", qc.depth())
`,
        solution: `# Step 2: the quantum order-finding circuit (QPE)
import numpy as np
from qiskit import QuantumCircuit

def c_amod15(a, power):
    U = QuantumCircuit(4)
    for _ in range(power):
        if a in (2, 13):
            U.swap(2, 3); U.swap(1, 2); U.swap(0, 1)
        if a in (7, 8):
            U.swap(0, 1); U.swap(1, 2); U.swap(2, 3)
        if a in (4, 11):
            U.swap(1, 3); U.swap(0, 2)
        if a in (7, 11, 13):
            for q in range(4):
                U.x(q)
    gate = U.to_gate()
    gate.name = f"{a}^{power} mod 15"
    return gate.control()

def qft_dagger(n):
    qc = QuantumCircuit(n)
    for q in range(n // 2):
        qc.swap(q, n - q - 1)
    for j in range(n):
        for m in range(j):
            qc.cp(-np.pi / float(2 ** (j - m)), m, j)
        qc.h(j)
    gate = qc.to_gate()
    gate.name = "QFT_dg"
    return gate

N_COUNT = 8
a = 7
qc = QuantumCircuit(N_COUNT + 4, N_COUNT)
qc.h(range(N_COUNT))
qc.x(N_COUNT)
for q in range(N_COUNT):
    qc.append(c_amod15(a, 2 ** q), [q] + [i + N_COUNT for i in range(4)])

qc.append(qft_dagger(N_COUNT), range(N_COUNT))

qc.measure(range(N_COUNT), range(N_COUNT))
print("Qubits:", qc.num_qubits, " Counting qubits:", N_COUNT)
print("Circuit depth:", qc.depth())
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/qft_dagger/.test(code) || !/append\s*\(\s*qft_dagger/.test(code)) {
            return { pass: false, message: 'Apply the inverse QFT: qc.append(qft_dagger(N_COUNT), range(N_COUNT)).' }
          }
          const m = stdout.match(/Counting qubits:\s*(\d+)/)
          if (!m || Number(m[1]) < 4) return { pass: false, message: 'Use a counting register of several qubits (8 is standard).' }
          return { pass: true, message: 'Order-finding circuit assembled. Now run it and read off the period.' }
        },
      },
      {
        title: 'Run it and recover the period',
        goal: 'Run the circuit, convert each measured phase y/2^t into a fraction with continued fractions, and recover the period r = 4.',
        hint: 'For a measured integer y, the phase is y / 2**N_COUNT; Fraction(phase).limit_denominator(N).denominator is the candidate period.',
        code: `# Step 3: run order-finding and recover the period
# Each measurement gives y; the phase y/2^t is close to j/r. Continued fractions
# (Fraction.limit_denominator) find the small-denominator fraction near it, and
# that denominator is the period r.
import numpy as np
from fractions import Fraction
from qiskit import QuantumCircuit, transpile
from qiskit_aer import AerSimulator

def c_amod15(a, power):
    U = QuantumCircuit(4)
    for _ in range(power):
        if a in (7, 8):
            U.swap(0, 1); U.swap(1, 2); U.swap(2, 3)
        if a in (7, 11, 13):
            for q in range(4):
                U.x(q)
    gate = U.to_gate(); gate.name = "amod15"
    return gate.control()

def qft_dagger(n):
    qc = QuantumCircuit(n)
    for q in range(n // 2):
        qc.swap(q, n - q - 1)
    for j in range(n):
        for m in range(j):
            qc.cp(-np.pi / float(2 ** (j - m)), m, j)
        qc.h(j)
    gate = qc.to_gate(); gate.name = "QFT_dg"
    return gate

N_COUNT, N, a = 8, 15, 7
qc = QuantumCircuit(N_COUNT + 4, N_COUNT)
qc.h(range(N_COUNT)); qc.x(N_COUNT)
for q in range(N_COUNT):
    qc.append(c_amod15(a, 2 ** q), [q] + [i + N_COUNT for i in range(4)])
qc.append(qft_dagger(N_COUNT), range(N_COUNT))
qc.measure(range(N_COUNT), range(N_COUNT))

sim = AerSimulator()
counts = sim.run(transpile(qc, sim), shots=1024).result().get_counts()

periods = set()
for output in counts:
    y = int(output, 2)
    phase = y / (2 ** N_COUNT)
    # TODO: use continued fractions to turn the phase into a candidate period
    # r = Fraction(phase).limit_denominator(N).denominator
    # if r > 0 and pow(a, r, N) == 1:
    #     periods.add(r)

print("Candidate periods found:", sorted(periods))
print("True period r =", min(periods) if periods else None)
`,
        solution: `# Step 3: run order-finding and recover the period
import numpy as np
from fractions import Fraction
from qiskit import QuantumCircuit, transpile
from qiskit_aer import AerSimulator

def c_amod15(a, power):
    U = QuantumCircuit(4)
    for _ in range(power):
        if a in (7, 8):
            U.swap(0, 1); U.swap(1, 2); U.swap(2, 3)
        if a in (7, 11, 13):
            for q in range(4):
                U.x(q)
    gate = U.to_gate(); gate.name = "amod15"
    return gate.control()

def qft_dagger(n):
    qc = QuantumCircuit(n)
    for q in range(n // 2):
        qc.swap(q, n - q - 1)
    for j in range(n):
        for m in range(j):
            qc.cp(-np.pi / float(2 ** (j - m)), m, j)
        qc.h(j)
    gate = qc.to_gate(); gate.name = "QFT_dg"
    return gate

N_COUNT, N, a = 8, 15, 7
qc = QuantumCircuit(N_COUNT + 4, N_COUNT)
qc.h(range(N_COUNT)); qc.x(N_COUNT)
for q in range(N_COUNT):
    qc.append(c_amod15(a, 2 ** q), [q] + [i + N_COUNT for i in range(4)])
qc.append(qft_dagger(N_COUNT), range(N_COUNT))
qc.measure(range(N_COUNT), range(N_COUNT))

sim = AerSimulator()
counts = sim.run(transpile(qc, sim), shots=1024).result().get_counts()

periods = set()
for output in counts:
    y = int(output, 2)
    phase = y / (2 ** N_COUNT)
    r = Fraction(phase).limit_denominator(N).denominator
    if r > 0 and pow(a, r, N) == 1:
        periods.add(r)

print("Candidate periods found:", sorted(periods))
print("True period r =", min(periods) if periods else None)
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/limit_denominator/.test(code)) return { pass: false, message: 'Use Fraction(phase).limit_denominator(N) to recover the period.' }
          const m = stdout.match(/True period r\s*=\s*(\d+)/)
          if (!m || Number(m[1]) !== 4) return { pass: false, message: 'The period of 7 mod 15 should come out as 4. Keep only r with pow(a, r, N) == 1.' }
          return { pass: true, message: 'Recovered period r = 4 from the quantum measurement. Now factor and chart it.' }
        },
      },
      {
        title: 'Factor N = 15 and chart the phases',
        goal: 'Use the recovered period to factor 15 with gcd, and plot the histogram of measured phases (sharp peaks at multiples of 2^t / r).',
        hint: 'x = pow(a, r//2, N); factors are gcd(x-1, N) and gcd(x+1, N). Plot with plot_histogram(counts).',
        code: `# Step 4: factor N = 15 and chart the phase peaks
from math import gcd
import numpy as np
from fractions import Fraction
from qiskit import QuantumCircuit, transpile
from qiskit_aer import AerSimulator
from qiskit.visualization import plot_histogram
import matplotlib.pyplot as plt

def c_amod15(a, power):
    U = QuantumCircuit(4)
    for _ in range(power):
        if a in (7, 8):
            U.swap(0, 1); U.swap(1, 2); U.swap(2, 3)
        if a in (7, 11, 13):
            for q in range(4):
                U.x(q)
    gate = U.to_gate(); gate.name = "amod15"
    return gate.control()

def qft_dagger(n):
    qc = QuantumCircuit(n)
    for q in range(n // 2):
        qc.swap(q, n - q - 1)
    for j in range(n):
        for m in range(j):
            qc.cp(-np.pi / float(2 ** (j - m)), m, j)
        qc.h(j)
    gate = qc.to_gate(); gate.name = "QFT_dg"
    return gate

N_COUNT, N, a = 8, 15, 7
qc = QuantumCircuit(N_COUNT + 4, N_COUNT)
qc.h(range(N_COUNT)); qc.x(N_COUNT)
for q in range(N_COUNT):
    qc.append(c_amod15(a, 2 ** q), [q] + [i + N_COUNT for i in range(4)])
qc.append(qft_dagger(N_COUNT), range(N_COUNT))
qc.measure(range(N_COUNT), range(N_COUNT))

sim = AerSimulator()
counts = sim.run(transpile(qc, sim), shots=1024).result().get_counts()
r = min((Fraction(int(o, 2) / 2 ** N_COUNT).limit_denominator(N).denominator
         for o in counts if pow(a, Fraction(int(o, 2) / 2 ** N_COUNT).limit_denominator(N).denominator, N) == 1),
        default=0)

x = pow(a, r // 2, N)
f1, f2 = gcd(x - 1, N), gcd(x + 1, N)
print(f"period r = {r}  ->  {N} = {f1} x {f2}")

# TODO: chart the measured phases
# plot_histogram(counts, title="Shor order-finding: measured phases")
`,
        solution: `# Step 4: factor N = 15 and chart the phase peaks
from math import gcd
import numpy as np
from fractions import Fraction
from qiskit import QuantumCircuit, transpile
from qiskit_aer import AerSimulator
from qiskit.visualization import plot_histogram
import matplotlib.pyplot as plt

def c_amod15(a, power):
    U = QuantumCircuit(4)
    for _ in range(power):
        if a in (7, 8):
            U.swap(0, 1); U.swap(1, 2); U.swap(2, 3)
        if a in (7, 11, 13):
            for q in range(4):
                U.x(q)
    gate = U.to_gate(); gate.name = "amod15"
    return gate.control()

def qft_dagger(n):
    qc = QuantumCircuit(n)
    for q in range(n // 2):
        qc.swap(q, n - q - 1)
    for j in range(n):
        for m in range(j):
            qc.cp(-np.pi / float(2 ** (j - m)), m, j)
        qc.h(j)
    gate = qc.to_gate(); gate.name = "QFT_dg"
    return gate

N_COUNT, N, a = 8, 15, 7
qc = QuantumCircuit(N_COUNT + 4, N_COUNT)
qc.h(range(N_COUNT)); qc.x(N_COUNT)
for q in range(N_COUNT):
    qc.append(c_amod15(a, 2 ** q), [q] + [i + N_COUNT for i in range(4)])
qc.append(qft_dagger(N_COUNT), range(N_COUNT))
qc.measure(range(N_COUNT), range(N_COUNT))

sim = AerSimulator()
counts = sim.run(transpile(qc, sim), shots=1024).result().get_counts()
r = min((Fraction(int(o, 2) / 2 ** N_COUNT).limit_denominator(N).denominator
         for o in counts if pow(a, Fraction(int(o, 2) / 2 ** N_COUNT).limit_denominator(N).denominator, N) == 1),
        default=0)

x = pow(a, r // 2, N)
f1, f2 = gcd(x - 1, N), gcd(x + 1, N)
print(f"period r = {r}  ->  {N} = {f1} x {f2}")

plot_histogram(counts, title="Shor order-finding: measured phases")
`,
        validate: ({ code, stdout, stderr, imageCount }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/gcd/.test(code)) return { pass: false, message: 'Recover the factors with gcd(x-1, N) and gcd(x+1, N).' }
          if (!/plot_histogram/.test(code)) return { pass: false, message: 'Plot the measured phases with plot_histogram(counts).' }
          if (!imageCount) return { pass: false, message: 'No chart was made. Make sure plot_histogram runs.' }
          const m = stdout.match(/(\d+)\s*=\s*(\d+)\s*x\s*(\d+)/)
          if (!m || Number(m[2]) * Number(m[3]) !== 15) return { pass: false, message: 'The factors should multiply back to 15.' }
          return { pass: true, message: `Project done. Shor factored 15 = ${m[2]} × ${m[3]} from a quantum phase. This is the RSA threat in miniature.` }
        },
      },
    ],
    challenges: [
      'Factor N = 21: implement controlled a^(2^q) mod 21 (5 work qubits) for a base such as a = 2, and recover its period.',
      'Try several bases a for N = 15 and note which ones fail (odd period, or a^(r/2) = -1 mod N) and which succeed.',
      'Vary the number of counting qubits t and watch the phase peaks get sharper and the period estimate more reliable.',
      'Wrap the whole thing in the classical retry loop: pick random a, run order-finding, and repeat until you get real factors.',
    ],
    expectedOutput:
      'For N = 15 with a = 7 the period is r = 4. The phase histogram shows four sharp peaks at y = 0, 64, 128, 192 (multiples of 2^8 / 4). Continued fractions turn those into r = 4, and gcd(7^2 ∓ 1, 15) gives 15 = 3 × 5. The Lab lets you change N, the base a, and the counting qubits, then run many shots to see the success rate.',
    paper: {
      cite: 'Polynomial-Time Algorithms for Prime Factorization and Discrete Logarithms on a Quantum Computer by Shor (1997)',
      arxiv: 'quant-ph/9508027',
    },
}

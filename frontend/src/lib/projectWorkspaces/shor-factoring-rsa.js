// Brief, guided code track and lab wiring for one project workspace.
// One module per project so /projects/:slug downloads only its own brief —
// see ../projectWorkspaces.js for the loader that maps slugs to these files.

// Validators inspect only the lines the student actually runs. Every starter
// carries the missing code as comments, so a regex over the raw source matches
// the hint and the step passes before anything is written.
const live = (code) => code.split('\n').filter((line) => !line.trim().startsWith('#')).join('\n')

// Shared Python, built from one set of constants so the five steps cannot
// drift apart. Whatever a later step imports, an earlier step defined.

const IMPORTS = `import numpy as np
from math import gcd
from fractions import Fraction
`

// The classical reduction. Steps 1, 4 and 5 all need it.
const CLASSICAL = `
def order(a, N):
    """Smallest r >= 1 with a^r = 1 mod N, or None if a shares a factor."""
    if gcd(a, N) != 1:
        return None
    value, r = a % N, 1
    while value != 1:
        value, r = (value * a) % N, r + 1
        if r > N:
            return None
    return r


def factors_from_order(N, a, r):
    """(factors, reason). Two of the three endings are failures."""
    if not r:
        return None, "no order"
    if r % 2:
        return None, "odd order"
    half = pow(a, r // 2, N)
    if half == N - 1:
        return None, "half is N-1"
    pair = sorted(f for f in (gcd(half - 1, N), gcd(half + 1, N)) if 1 < f < N)
    return (pair, "ok") if pair else (None, "both gcds trivial")
`

// The quantum half, as a permutation ladder plus an inverse QFT. Written with
// Qiskit so the counts a later step transpiles are counts of this circuit.
const CIRCUIT = `
from functools import lru_cache
from qiskit import QuantumCircuit, transpile
from qiskit.circuit.library import UnitaryGate


def work_bits(N):
    return max(1, int(np.ceil(np.log2(N))))


@lru_cache(maxsize=None)     # the same multiplier turns up on several rungs
def controlled_multiplier(b, N, m):
    """Controlled |y> -> |b*y mod N>, handed over as a permutation matrix."""
    dim = 1 << m
    P = np.zeros((dim, dim))
    for y in range(dim):
        P[(y * b) % N if y < N else y, y] = 1
    return UnitaryGate(P, label=f"x{b}").control()


def qft_dagger(n):
    qc = QuantumCircuit(n)
    for q in range(n // 2):
        qc.swap(q, n - q - 1)
    for j in range(n):
        for k in range(j):
            qc.cp(-np.pi / float(2 ** (j - k)), k, j)
        qc.h(j)
    gate = qc.to_gate()
    gate.name = "QFTdg"
    return gate


def order_finding(N, a, n, skip_identity=True):
    """Counting register of n qubits, work register of ceil(log2 N)."""
    m = work_bits(N)
    qc = QuantumCircuit(n + m, n)
    qc.h(range(n))
    qc.x(n)                                   # work register starts at |1>
    for q in range(n):
        b = pow(a, 2 ** q, N)                 # reduce the exponent first
        if b == 1 and skip_identity:
            continue
        qc.append(controlled_multiplier(b, N, m), [q] + [i + n for i in range(m)])
    qc.append(qft_dagger(n), range(n))
    qc.measure(range(n), range(n))
    return qc
`

const CONTINUED = `
def period_from_outcome(k, n, a, N):
    """The first convergent denominator below N that passes a^q = 1 mod N."""
    p0, p1, q0, q1 = 0, 1, 1, 0
    x, y = k, 2 ** n
    while y:
        term = x // y
        p0, p1 = p1, term * p1 + p0
        q0, q1 = q1, term * q1 + q0
        if 1 <= q1 < N and pow(a, q1, N) == 1:
            return q1
        x, y = y, x - term * y
    return None
`

export default {
  slug: 'shor-factoring-rsa',
  level: 'intermediate',
  levelLabel: 'Intermediate',
  tag: 'Factoring',
  title: "Shor's Algorithm: Factoring 15 and 21, and the Threat to RSA",
  summary:
    'A quantum computer does not factor numbers. It finds the period of one function, and everything else in the algorithm is arithmetic you could do by hand. That is the whole idea and it is the part every retelling loses. To factor N you pick a base a with no common factor, and the function f(x) = a^x \\bmod N repeats with some period r. If r is even, then a^{r/2} is a square root of 1 that is usually not \\pm 1, and \\gcd(a^{r/2} \\pm 1, N) hands you the factors. Finding r is the only hard step, and it is the step a quantum computer does in one measurement: load every exponent at once, let the work register entangle with it, and use an inverse quantum Fourier transform to turn the hidden spacing into peaks. You will build that circuit, read a period out of one measured integer with continued fractions, factor 15 and 21, and then find out what it would actually cost. One shot succeeds about half the time on the best base for 15, so the algorithm is a loop, and the circuit for 21 is fifteen times larger than the one for 15 for a reason worth knowing.',
  estimate: '65 to 85 min',
  concepts: ['Order finding', 'Modular exponentiation', 'Quantum Fourier transform', 'Continued fractions', 'Circuit synthesis cost', 'RSA and post-quantum cryptography'],
  objectives: [
    'Reduce factoring to order finding, and name the two ways the reduction fails for a given base.',
    'Build the order-finding circuit: a counting register, a ladder of controlled modular multiplications, and an inverse quantum Fourier transform.',
    'Predict where the measurement peaks land, and derive the closed form P(k) for the counting register.',
    'Turn one measured integer into a candidate period with continued fractions, and check it honestly.',
    'Compute the real per-shot success rate and the expected number of attempts, instead of assuming the measurement always works.',
    'Count the two-qubit gates the circuit costs, and explain why the version that factors 15 is far cheaper than the one that factors 21.',
    'Say which half of the circuit noise damages, and what that means for the threat to RSA.',
  ],
  steps: [
    {
      title: 'Factoring is a detour through order finding',
      workbench: 'lab',
      body:
        'Pick a base a with \\gcd(a, N) = 1. The powers a^0, a^1, a^2, \\ldots \\bmod N cannot go on forever without repeating, because there are only N possible values, and once a value repeats the whole sequence does. The order r is the smallest r \\geq 1 with a^r \\equiv 1. For N = 15 and a = 7 the sequence is 1, 7, 4, 13, 1, 7, 4, 13, so r = 4. Open the Target module, click through the bases, and watch the shaded block in the sequence chart change width: that width is r, and it is the only thing the quantum computer is asked for.',
    },
    {
      title: 'Why an even order splits N, and when it does not',
      workbench: 'lab',
      body:
        'Suppose r is even. Then a^{r} - 1 \\equiv 0, and a^r - 1 = (a^{r/2} - 1)(a^{r/2} + 1), so N divides that product. Write h = a^{r/2} \\bmod N. Neither factor alone is divisible by N: the first is not, because r is the smallest exponent giving 1; the second fails only when h = N - 1. So whenever h \\neq N - 1, the primes of N are split between the two brackets and \\gcd(h - 1, N) picks one of them out. With a = 7 and N = 15: h = 7^2 = 49 \\equiv 4, and \\gcd(3, 15) = 3, \\gcd(5, 15) = 5. Two things go wrong, both common. An odd r leaves nothing to halve. And h = N - 1 makes both greatest common divisors trivial. Of the seven bases below 15, six work and one does not, and of the eleven below 21 only six do. The Target module labels each one.',
    },
    {
      title: 'The register, and the comb hiding inside it',
      workbench: 'code',
      body:
        'Put n counting qubits into an even superposition over every exponent x from 0 to 2^n - 1, and hold a work register at 1. Then run the ladder: counting qubit j controls multiplication by a^{2^j} \\bmod N. Because the exponent is reduced first, that is n controlled multiplications and not 2^n of them, which is the whole reason the algorithm is fast. The register now holds \\frac{1}{\\sqrt{2^n}} \\sum_x |x\\rangle |a^x \\bmod N\\rangle. Imagine measuring the work register and seeing some value y. Every x with a^x = y survives, and those x are spaced exactly r apart: the counting register collapses to a comb. You never have to do that measurement, but it is the clearest way to see what the entanglement bought.',
    },
    {
      title: 'The transform, and where the peaks land',
      workbench: 'lab',
      body:
        'An inverse quantum Fourier transform on the counting register turns spacing into position. Summing the geometric series in each residue class gives the exact distribution P(k) = \\frac{1}{4^n} \\sum_c \\left( \\frac{\\sin(L_c \\theta / 2)}{\\sin(\\theta / 2)} \\right)^2 with \\theta = 2\\pi r k / 2^n, where L_c counts the exponents below 2^n congruent to c \\bmod r. When r divides 2^n this is r perfect spikes at the multiples of 2^n / r and nothing anywhere else. For N = 15, a = 7 and n = 8 that is k = 0, 64, 128, 192, each with probability exactly 1 in 4. When r does not divide 2^n, as for the order 6 of base 2 mod 21, a peak that belongs at 42.67 spreads over its neighbours instead. Note what the comb told you: the offset of the first tooth is random, and the transform does not care, because shifting a comb changes only the phase of its transform and not the size.',
    },
    {
      title: 'One integer, one candidate period',
      workbench: 'code',
      body:
        'The register hands you a single integer k. What you want is r, and what you know is that k / 2^n sits near s / r for some unknown s. Continued fractions find the fraction with the smallest denominator near a given number, so expand k / 2^n and take the denominators in turn: the first one below N with a^q \\equiv 1 is your period. For k = 192 and n = 8, the expansion of 3/4 gives denominators 1, 1, 4, and 7^4 = 1 \\bmod 15, so r = 4. For k = 128 it gives 2, and 7^2 = 4, which is not 1, so that shot carries nothing at all. Neither does k = 0, which every run produces a quarter of the time. Open Order finding, take a few shots, and read the expansion table: it shows every convergent and marks the one that passed.',
    },
    {
      title: 'The honest success rate, and why this is a loop',
      workbench: 'lab',
      body:
        'Two of the four peaks for N = 15 with a = 7 carry a usable denominator, so one shot returns the period exactly half the time. Averaged over every base of 15, including the one that cannot work at all, it takes about 2.3 shots to reach factors; for 21 it is about 4.8. There is a tempting way to make those numbers look better: after the expansion, try 2q, 3q and so on until one satisfies a^r \\equiv 1. That does raise every rate to 100%, and it is a fraud, because a search over multiples up to N is a classical hunt for the order and works just as well on k = 0, which is the outcome that carries no information. This lab refuses it, which is why the numbers here are lower than the ones you will see elsewhere, and why the Run the loop button reports how many shots it really took.',
    },
    {
      title: 'What the circuit costs, and the gates you may not delete',
      workbench: 'code',
      body:
        'Hand a compiler a modular multiplication as a matrix and it synthesises a general unitary, which needs about \\frac{4^{m+1}}{4} two-qubit gates for an m-qubit work register. For N = 15 that is 252 per multiplier and 540 gates in total once Qiskit has transpiled it. Now look at the ladder: for a = 7, a^{2^j} = 1 for every j \\geq 2, because the order 4 divides those powers of two. Six of the eight controlled multipliers are the identity and can be deleted, which is exactly why every demonstration of factoring 15 is small enough to run. You may only delete them if you know r, and r is the thing you are looking for. Factor 21 instead, where the order 6 is divisible by no power of two, and every multiplier survives: 8100 gates, fifteen times as many.',
    },
    {
      title: 'Which half the noise breaks, and the threat to RSA',
      workbench: 'lab',
      body:
        'The two halves of the circuit fail differently. An error inside the ladder scrambles the work register, moving it into some other orbit. The peaks do not move at all, because the transform of a comb depends on the spacing of its teeth and not on where the first tooth sits, and for 15 with a = 7 three quarters of the residues still have an orbit of length 4. An error inside the inverse QFT acts on the counting register itself, and that is what blurs the peaks. An Aer run confirms both. At 1% per two-qubit gate and six counting qubits, errors placed only on the work register leave every single shot on a peak, while the same errors everywhere take that to 80%. The ladder errors still cost something: the period comes back 39% of the time instead of 50%, because a quarter of the residues sit in orbits of length 1. The RSA claim follows from arithmetic, not from any machine that exists. A 2048-bit key needs thousands of logical qubits and billions of Toffoli gates, which means a fault-tolerant machine, and the migration to post-quantum cryptography is happening now because data recorded today can be decrypted whenever that machine arrives.',
    },
  ],
  codeTrack: [
    {
      title: 'The reduction, and the bases it throws away',
      goal: 'Write the order and the classical reduction, then survey every base of 15 and 21 and report how many of them can actually produce factors.',
      hint: 'order(a, N) walks the sequence until it returns to 1. In factors_from_order, half = pow(a, r // 2, N); reject an odd r and reject half == N - 1, then take gcd(half - 1, N) and gcd(half + 1, N).',
      code: `# Step 1: factoring is order finding, and most bases are no use
# The order r of a mod N is the smallest r >= 1 with a^r = 1 mod N. If r is
# even and a^(r/2) is not N-1, then a^(r/2) - 1 and a^(r/2) + 1 each share a
# real factor with N. Everything here is cheap classical arithmetic; finding r
# is the only step that needs a quantum computer.
${IMPORTS}

def order(a, N):
    """Smallest r >= 1 with a^r = 1 mod N, or None if a shares a factor."""
    if gcd(a, N) != 1:
        return None
    # TODO: walk the sequence a, a^2, a^3, ... until it comes back to 1
    # value, r = a % N, 1
    # while value != 1:
    #     value, r = (value * a) % N, r + 1
    # return r
    return None


def factors_from_order(N, a, r):
    """(factors, reason). Two of the three endings are failures."""
    if not r:
        return None, "no order"
    if r % 2:
        return None, "odd order"
    # TODO: half = a^(r/2) mod N; reject half == N - 1; take the two gcds
    # half = pow(a, r // 2, N)
    # if half == N - 1:
    #     return None, "half is N-1"
    # pair = sorted(f for f in (gcd(half - 1, N), gcd(half + 1, N)) if 1 < f < N)
    # return (pair, "ok") if pair else (None, "both gcds trivial")
    return None, "not written yet"


for N in (15, 21):
    good = 0
    bases = [a for a in range(2, N) if gcd(a, N) == 1]
    print(f"N = {N}")
    for a in bases:
        r = order(a, N)
        pair, why = factors_from_order(N, a, r)
        good += pair is not None
        print(f"  a = {a:2d}  r = {str(r):>4}  {pair if pair else why}")
    print(f"  {good} of {len(bases)} bases give factors")
`,
      solution: `# Step 1: factoring is order finding, and most bases are no use
${IMPORTS}${CLASSICAL}

for N in (15, 21):
    good = 0
    bases = [a for a in range(2, N) if gcd(a, N) == 1]
    print(f"N = {N}")
    for a in bases:
        r = order(a, N)
        pair, why = factors_from_order(N, a, r)
        good += pair is not None
        print(f"  a = {a:2d}  r = {str(r):>4}  {pair if pair else why}")
    print(f"  {good} of {len(bases)} bases give factors")
`,
      validate: ({ code: source, stdout, stderr }) => {
        if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
        const code = live(source)
        if (!/pow\s*\(\s*a\s*,\s*r\s*\/\/\s*2/.test(code)) {
          return { pass: false, message: 'factors_from_order still has no half-order step. Compute half = pow(a, r // 2, N).' }
        }
        const rows = [...stdout.matchAll(/a\s*=\s*(\d+)\s+r\s*=\s*(\S+)/g)].map((m) => [Number(m[1]), m[2]])
        const seven = rows.find(([a]) => a === 7)
        if (!seven || seven[1] !== '4') return { pass: false, message: 'The order of 7 mod 15 is 4, and the survey does not say so. Check the loop in order().' }
        const counts = [...stdout.matchAll(/(\d+) of (\d+) bases give factors/g)].map((m) => [Number(m[1]), Number(m[2])])
        if (counts.length < 2) return { pass: false, message: 'Print the count line for both 15 and 21.' }
        if (counts[0][0] !== 6 || counts[0][1] !== 7) {
          return { pass: false, message: `For 15, 6 of the 7 coprime bases give factors, and you reported ${counts[0][0]} of ${counts[0][1]}. Both failures must be rejected: an odd order, and a half equal to N - 1.` }
        }
        if (counts[1][0] !== 6 || counts[1][1] !== 11) {
          return { pass: false, message: `For 21, 6 of the 11 coprime bases give factors, and you reported ${counts[1][0]} of ${counts[1][1]}.` }
        }
        return { pass: true, message: 'The reduction works, and it throws away one base of 15 and five of 21. Now build the circuit that finds r.' }
      },
    },
    {
      title: 'The ladder of controlled multiplications',
      goal: 'Build the controlled modular multiplier as a permutation, assemble the ladder with the exponent reduced first, and count how many of its gates come out as the identity.',
      hint: 'In controlled_multiplier, the matrix column for y must have its 1 in row (y * b) % N for y < N, and stay on the diagonal above that. In the ladder, compute b = pow(a, 2 ** q, N) before appending, so each counting qubit costs one multiplication and not 2**q of them.',
      code: `# Step 2: the ladder, built the way it has to be built
# Counting qubit j controls multiplication by a^(2^j) mod N. The exponent is
# reduced FIRST: applying "multiply by a" 2^j times would cost 2^n gates and
# there would be no algorithm. Multiplication by a fixed b is a permutation of
# the work register's basis states, so it goes in as a permutation matrix.
${IMPORTS}
from qiskit import QuantumCircuit
from qiskit.circuit.library import UnitaryGate


def work_bits(N):
    return max(1, int(np.ceil(np.log2(N))))


def controlled_multiplier(b, N, m):
    """Controlled |y> -> |b*y mod N>, handed over as a permutation matrix."""
    dim = 1 << m
    P = np.eye(dim)          # placeholder: the identity, which multiplies by 1
    # TODO: start from zeros and put a 1 in the row each column maps to
    # P = np.zeros((dim, dim))
    # for y in range(dim):
    #     P[(y * b) % N if y < N else y, y] = 1
    return UnitaryGate(P, label=f"x{b}").control()


def ladder(N, a, n):
    """[(counting qubit, multiplier, is it the identity)] for each rung."""
    rows = []
    for q in range(n):
        # TODO: reduce the exponent before building anything
        # b = pow(a, 2 ** q, N)
        b = a
        rows.append((q, b, b == 1))
    return rows


for N, a in ((15, 7), (21, 2)):
    rows = ladder(N, a, 8)
    trivial = sum(1 for _, _, t in rows if t)
    print(f"N = {N}, a = {a}: multipliers {[b for _, b, _ in rows]}")
    print(f"  {trivial} of {len(rows)} are the identity")

# the permutation has to be the arithmetic, or the circuit means nothing
m = work_bits(15)
P = np.zeros((1 << m, 1 << m))
for y in range(1 << m):
    P[(y * 7) % 15 if y < 15 else y, y] = 1
built = controlled_multiplier(7, 15, m).base_gate.to_matrix()
print("permutation matches y -> 7y mod 15:", bool(np.allclose(built, P)))
`,
      solution: `# Step 2: the ladder, built the way it has to be built
${IMPORTS}
from qiskit import QuantumCircuit
from qiskit.circuit.library import UnitaryGate


def work_bits(N):
    return max(1, int(np.ceil(np.log2(N))))


def controlled_multiplier(b, N, m):
    """Controlled |y> -> |b*y mod N>, handed over as a permutation matrix."""
    dim = 1 << m
    P = np.zeros((dim, dim))
    for y in range(dim):
        P[(y * b) % N if y < N else y, y] = 1
    return UnitaryGate(P, label=f"x{b}").control()


def ladder(N, a, n):
    """[(counting qubit, multiplier, is it the identity)] for each rung."""
    rows = []
    for q in range(n):
        b = pow(a, 2 ** q, N)
        rows.append((q, b, b == 1))
    return rows


for N, a in ((15, 7), (21, 2)):
    rows = ladder(N, a, 8)
    trivial = sum(1 for _, _, t in rows if t)
    print(f"N = {N}, a = {a}: multipliers {[b for _, b, _ in rows]}")
    print(f"  {trivial} of {len(rows)} are the identity")

m = work_bits(15)
P = np.zeros((1 << m, 1 << m))
for y in range(1 << m):
    P[(y * 7) % 15 if y < 15 else y, y] = 1
built = controlled_multiplier(7, 15, m).base_gate.to_matrix()
print("permutation matches y -> 7y mod 15:", bool(np.allclose(built, P)))
`,
      validate: ({ code: source, stdout, stderr }) => {
        if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
        const code = live(source)
        if (!/pow\s*\(\s*a\s*,\s*2\s*\*\*\s*q/.test(code)) {
          return { pass: false, message: 'The ladder still uses a itself on every rung. Reduce the exponent first: b = pow(a, 2 ** q, N).' }
        }
        const lists = [...stdout.matchAll(/multipliers\s*\[([^\]]*)\]/g)].map((m) => m[1].split(',').map((v) => Number(v.trim())))
        if (lists.length < 2) return { pass: false, message: 'Print the multiplier list for both 15 and 21.' }
        const want15 = [7, 4, 1, 1, 1, 1, 1, 1]
        if (lists[0].length !== 8 || lists[0].some((v, i) => v !== want15[i])) {
          return { pass: false, message: `For 15 with base 7 the multipliers are 7, 4, 1, 1, 1, 1, 1, 1, and you printed ${lists[0].join(', ')}.` }
        }
        const trivials = [...stdout.matchAll(/(\d+) of (\d+) are the identity/g)].map((m) => Number(m[1]))
        if (trivials[0] !== 6) return { pass: false, message: `Six of the eight rungs for 15 are the identity, and you counted ${trivials[0]}.` }
        if (trivials[1] !== 0) return { pass: false, message: `None of the rungs for 21 with base 2 are the identity, and you counted ${trivials[1]}. The order 6 is divisible by no power of two.` }
        if (!/permutation matches y -> 7y mod 15:\s*True/.test(stdout)) {
          return { pass: false, message: 'The gate you built is not multiplication by 7 mod 15. Each column y needs its 1 in row (y * b) % N.' }
        }
        return { pass: true, message: 'The ladder is right, and six of its eight rungs for 15 vanish only because the order is already known. Now run the circuit.' }
      },
    },
    {
      title: 'Run it, and find the peaks',
      goal: 'Finish the order-finding circuit with an inverse quantum Fourier transform, run it, and check that the outcomes pile up on the multiples of 2^8 / 4 with probability 1 in 4 each.',
      hint: 'The counting register needs qc.append(qft_dagger(n), range(n)) after the ladder and before the measurement. Without it the outcomes are uniform, because the comb has not been transformed into anything.',
      code: `# Step 3: run the order-finding circuit
# Everything is in place except the step that makes it work. A comb of spacing
# r in the counting register is invisible to a measurement; the inverse QFT is
# what turns that spacing into peaks you can read.
${IMPORTS}
from qiskit_aer import AerSimulator
${CIRCUIT.replace('    qc.append(qft_dagger(n), range(n))\n', `    # TODO: transform the counting register before measuring it
    # qc.append(qft_dagger(n), range(n))
`)}
N, a, n = 15, 7, 8
qc = order_finding(N, a, n)
sim = AerSimulator()
counts = sim.run(transpile(qc, sim), shots=4096, seed_simulator=7).result().get_counts()

top = sorted(counts.items(), key=lambda kv: -kv[1])[:6]
print("most common outcomes:", [(int(b, 2), c) for b, c in top])
peaks = [k * 2 ** n // 4 for k in range(4)]
on_peak = sum(counts.get(format(k, f"0{n}b"), 0) for k in peaks) / 4096
print(f"peaks expected at {peaks}")
print(f"share of shots landing on them: {on_peak:.4f}")
`,
      solution: `# Step 3: run the order-finding circuit
${IMPORTS}
from qiskit_aer import AerSimulator
${CIRCUIT}
N, a, n = 15, 7, 8
qc = order_finding(N, a, n)
sim = AerSimulator()
counts = sim.run(transpile(qc, sim), shots=4096, seed_simulator=7).result().get_counts()

top = sorted(counts.items(), key=lambda kv: -kv[1])[:6]
print("most common outcomes:", [(int(b, 2), c) for b, c in top])
peaks = [k * 2 ** n // 4 for k in range(4)]
on_peak = sum(counts.get(format(k, f"0{n}b"), 0) for k in peaks) / 4096
print(f"peaks expected at {peaks}")
print(f"share of shots landing on them: {on_peak:.4f}")
`,
      validate: ({ code: source, stdout, stderr }) => {
        if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
        const code = live(source)
        if (!/append\s*\(\s*qft_dagger/.test(code)) {
          return { pass: false, message: 'The counting register is never transformed. Add qc.append(qft_dagger(n), range(n)) after the ladder.' }
        }
        const m = stdout.match(/share of shots landing on them:\s*([\d.]+)/)
        if (!m) return { pass: false, message: 'Print the share of shots that land on the peaks.' }
        const share = Number(m[1])
        if (share < 0.99) {
          return { pass: false, message: `Only ${(share * 100).toFixed(1)}% of the shots land on 0, 64, 128 and 192, and it should be every one of them. A uniform spread near 1.6% means the inverse QFT is missing; anything else means the ladder is wrong.` }
        }
        const top = stdout.match(/most common outcomes:\s*\[([^\]]*)\]/)
        if (!top || !/\b64\b/.test(top[1]) || !/\b192\b/.test(top[1])) {
          return { pass: false, message: 'The four most common outcomes should be 0, 64, 128 and 192. Check the peak list you printed.' }
        }
        return { pass: true, message: 'Every shot lands on a peak, each about a quarter of the time. Now turn one of those integers into the period.' }
      },
    },
    {
      title: 'Continued fractions, and the rate nobody quotes',
      goal: 'Recover the period from a measured integer with continued fractions, then compute the exact per-shot success rate and show what a search over multiples would do to it.',
      hint: 'Expand k / 2**n and test each convergent denominator q with pow(a, q, N) == 1, taking the first that passes. Then sum the probability of every outcome whose expansion returns the true order. Fraction(k, 2**n).limit_denominator(N) gives the same denominator in one line.',
      code: `# Step 4: from one integer to a period, and the honest success rate
# k / 2^n is close to s / r for some unknown s. Continued fractions find the
# fraction with the smallest denominator near a real number, so the expansion
# of k / 2^n hands you candidates for r. Then the real question: how often does
# ONE shot actually work.
${IMPORTS}
from qiskit_aer import AerSimulator
from qiskit.quantum_info import Statevector
${CLASSICAL}${CIRCUIT}

def period_from_outcome(k, n, a, N):
    """The first convergent denominator below N that passes a^q = 1 mod N."""
    # TODO: expand k / 2**n and test each denominator
    # p0, p1, q0, q1 = 0, 1, 1, 0
    # x, y = k, 2 ** n
    # while y:
    #     term = x // y
    #     p0, p1 = p1, term * p1 + p0
    #     q0, q1 = q1, term * q1 + q0
    #     if 1 <= q1 < N and pow(a, q1, N) == 1:
    #         return q1
    #     x, y = y, x - term * y
    return None


def greedy_period(k, n, a, N):
    """The version that always works, and therefore proves nothing."""
    q = Fraction(k, 2 ** n).limit_denominator(N).denominator
    for mult in range(1, N):
        if q * mult < N and pow(a, q * mult, N) == 1:
            return q * mult
    return None


def outcome_probabilities(N, a, n):
    """Marginal over the counting register, which is the low n bits of the index."""
    qc = order_finding(N, a, n)
    qc.remove_final_measurements()
    probs = np.zeros(2 ** n)
    for index, amp in enumerate(Statevector(qc).data):
        probs[index & ((1 << n) - 1)] += abs(amp) ** 2
    return probs

print("k = 192 gives r =", period_from_outcome(192, 8, 7, 15))
print("k = 128 gives r =", period_from_outcome(128, 8, 7, 15))
print("k =   0 gives r =", period_from_outcome(0, 8, 7, 15))

for N, a in ((15, 7), (21, 2)):
    r = order(a, N)
    probs = outcome_probabilities(N, a, 8)
    honest = sum(p for k, p in enumerate(probs) if period_from_outcome(k, 8, a, N) == r)
    greedy = sum(p for k, p in enumerate(probs) if greedy_period(k, 8, a, N) == r)
    print(f"N = {N}, a = {a}, r = {r}: one shot works {honest:.4f} of the time")
    print(f"  searching multiples instead would claim {greedy:.4f}")
`,
      solution: `# Step 4: from one integer to a period, and the honest success rate
${IMPORTS}
from qiskit_aer import AerSimulator
from qiskit.quantum_info import Statevector
${CLASSICAL}${CIRCUIT}${CONTINUED}

def greedy_period(k, n, a, N):
    """The version that always works, and therefore proves nothing."""
    q = Fraction(k, 2 ** n).limit_denominator(N).denominator
    for mult in range(1, N):
        if q * mult < N and pow(a, q * mult, N) == 1:
            return q * mult
    return None


def outcome_probabilities(N, a, n):
    """Marginal over the counting register, which is the low n bits of the index."""
    qc = order_finding(N, a, n)
    qc.remove_final_measurements()
    probs = np.zeros(2 ** n)
    for index, amp in enumerate(Statevector(qc).data):
        probs[index & ((1 << n) - 1)] += abs(amp) ** 2
    return probs

print("k = 192 gives r =", period_from_outcome(192, 8, 7, 15))
print("k = 128 gives r =", period_from_outcome(128, 8, 7, 15))
print("k =   0 gives r =", period_from_outcome(0, 8, 7, 15))

for N, a in ((15, 7), (21, 2)):
    r = order(a, N)
    probs = outcome_probabilities(N, a, 8)
    honest = sum(p for k, p in enumerate(probs) if period_from_outcome(k, 8, a, N) == r)
    greedy = sum(p for k, p in enumerate(probs) if greedy_period(k, 8, a, N) == r)
    print(f"N = {N}, a = {a}, r = {r}: one shot works {honest:.4f} of the time")
    print(f"  searching multiples instead would claim {greedy:.4f}")
`,
      validate: ({ code: source, stdout, stderr }) => {
        if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
        const code = live(source)
        if (!/def period_from_outcome/.test(code)) return { pass: false, message: 'Keep the period_from_outcome function; the checks below call it.' }
        const hit = stdout.match(/k = 192 gives r =\s*(\S+)/)
        const miss = stdout.match(/k = 128 gives r =\s*(\S+)/)
        const zero = stdout.match(/k =\s+0 gives r =\s*(\S+)/)
        if (!hit || hit[1] !== '4') return { pass: false, message: 'period_from_outcome does not return a period yet: the outcome 192 should give r = 4, because 192 over 256 is 3/4. Expand k over 2**n and test each convergent denominator.' }
        if (!miss || miss[1] !== 'None') return { pass: false, message: 'The outcome 128 gives the denominator 2, and 7 squared is 4 rather than 1, so it must come back as None. Do not accept a denominator that fails the check.' }
        if (!zero || zero[1] !== 'None') return { pass: false, message: 'The outcome 0 carries no period at all and must come back as None.' }
        const rates = [...stdout.matchAll(/one shot works ([\d.]+) of the time/g)].map((m) => Number(m[1]))
        if (rates.length < 2) return { pass: false, message: 'Print the success rate for both 15 and 21.' }
        if (Math.abs(rates[0] - 0.5) > 0.002) {
          return { pass: false, message: `For 15 with base 7 exactly half the outcomes carry the order, and you got ${rates[0].toFixed(4)}. If you got 1.0 you are searching multiples; if you got 0.25 you are counting only one peak.` }
        }
        if (Math.abs(rates[1] - 0.3229) > 0.002) {
          return { pass: false, message: `For 21 with base 2 the rate is 0.3229, and you got ${rates[1].toFixed(4)}.` }
        }
        const greedy = [...stdout.matchAll(/would claim ([\d.]+)/g)].map((m) => Number(m[1]))
        if (!greedy.length || greedy[0] < 0.999) {
          return { pass: false, message: 'The multiple search should claim 1.0000, which is the point: it succeeds even on the outcome 0.' }
        }
        return { pass: true, message: 'Half the shots for 15, a third for 21, and the flattering version claims all of them. One step left: what this costs on hardware.' }
      },
    },
    {
      title: 'The gate count, and which half the noise breaks',
      goal: 'Transpile the circuit to a real gate set, count the two-qubit gates for 15 and 21, then run it under a depolarising noise model placed first on the whole circuit and then on the ladder alone.',
      hint: 'transpile(qc, basis_gates=["cx", "rz", "sx", "x"], optimization_level=1) and read count_ops()["cx"]. For the ladder-only noise model, add the error with add_quantum_error on the work-register qubit pairs rather than add_all_qubit_quantum_error.',
      code: `# Step 5: what it costs, and what noise does to it
# A compiler handed a permutation matrix synthesises a general unitary, which
# is exponential in the register width. That is the price of the obvious
# approach. Then the interesting question: the circuit has two halves, and they
# do not fail the same way.
${IMPORTS}
import matplotlib.pyplot as plt
from qiskit_aer import AerSimulator
from qiskit_aer.noise import NoiseModel, depolarizing_error
${CLASSICAL}${CIRCUIT}${CONTINUED}
BASIS = ["cx", "rz", "sx", "x"]
n = 8

for N, a in ((15, 7), (21, 2)):
    t = transpile(order_finding(N, a, n), basis_gates=BASIS, optimization_level=1, seed_transpiler=7)
    print(f"N = {N}, a = {a}: {t.count_ops()['cx']} two-qubit gates, depth {t.depth()}")

# The noise study uses six counting qubits and the density-matrix method,
# which is exact and fast here. Sampling one error history per shot would
# take minutes on this circuit.
N, a, n = 15, 7, 6
work = list(range(n, n + work_bits(N)))
tq = transpile(order_finding(N, a, n), basis_gates=BASIS, optimization_level=1, seed_transpiler=7)
peaks = [k * 2 ** n // 4 for k in range(4)]


def measure(noise, shots=8000):
    sim = AerSimulator(method="density_matrix", noise_model=noise)
    counts = sim.run(tq, shots=shots, seed_simulator=5).result().get_counts()
    probs = np.zeros(2 ** n)
    for bits, hits in counts.items():
        probs[int(bits, 2)] = hits / shots
    on_peak = sum(probs[k] for k in peaks)
    works = sum(p for k, p in enumerate(probs) if period_from_outcome(k, n, a, N) == 4)
    return on_peak, works


clean = measure(NoiseModel())          # a perfect device, run once
rows = [(0.0, clean, clean)]
for p in (0.001, 0.01):
    everywhere = NoiseModel()
    everywhere.add_all_qubit_quantum_error(depolarizing_error(p, 2), ["cx"])
    # TODO: build a noise model that touches the ladder only, by adding the
    # error to the work-register qubit pairs instead of to every qubit
    ladder_only = NoiseModel()
    # for i in work:
    #     for j in work:
    #         if i != j:
    #             ladder_only.add_quantum_error(depolarizing_error(p, 2), ["cx"], [i, j])
    rows.append((p, measure(everywhere), measure(ladder_only)))

for p, whole, ladder in rows:
    print(f"p = {p}: whole circuit {whole[0]:.3f} on peak, {whole[1]:.3f} works"
          f"  |  ladder only {ladder[0]:.3f} on peak, {ladder[1]:.3f} works")

fig, ax = plt.subplots(figsize=(5, 3))
ax.plot([r[0] for r in rows], [r[1][0] for r in rows], "o-", label="noise everywhere")
ax.plot([r[0] for r in rows], [r[2][0] for r in rows], "s--", label="noise on the ladder only")
ax.set_xlabel("depolarising error per two-qubit gate")
ax.set_ylabel("share of shots on a peak")
ax.set_ylim(0, 1.05)
ax.legend()
fig.tight_layout()
`,
      solution: `# Step 5: what it costs, and what noise does to it
${IMPORTS}
import matplotlib.pyplot as plt
from qiskit_aer import AerSimulator
from qiskit_aer.noise import NoiseModel, depolarizing_error
${CLASSICAL}${CIRCUIT}${CONTINUED}
BASIS = ["cx", "rz", "sx", "x"]
n = 8

for N, a in ((15, 7), (21, 2)):
    t = transpile(order_finding(N, a, n), basis_gates=BASIS, optimization_level=1, seed_transpiler=7)
    print(f"N = {N}, a = {a}: {t.count_ops()['cx']} two-qubit gates, depth {t.depth()}")

# The noise study uses six counting qubits and the density-matrix method,
# which is exact and fast here. Sampling one error history per shot would
# take minutes on this circuit.
N, a, n = 15, 7, 6
work = list(range(n, n + work_bits(N)))
tq = transpile(order_finding(N, a, n), basis_gates=BASIS, optimization_level=1, seed_transpiler=7)
peaks = [k * 2 ** n // 4 for k in range(4)]


def measure(noise, shots=8000):
    sim = AerSimulator(method="density_matrix", noise_model=noise)
    counts = sim.run(tq, shots=shots, seed_simulator=5).result().get_counts()
    probs = np.zeros(2 ** n)
    for bits, hits in counts.items():
        probs[int(bits, 2)] = hits / shots
    on_peak = sum(probs[k] for k in peaks)
    works = sum(p for k, p in enumerate(probs) if period_from_outcome(k, n, a, N) == 4)
    return on_peak, works


clean = measure(NoiseModel())          # a perfect device, run once
rows = [(0.0, clean, clean)]
for p in (0.001, 0.01):
    everywhere = NoiseModel()
    everywhere.add_all_qubit_quantum_error(depolarizing_error(p, 2), ["cx"])
    ladder_only = NoiseModel()
    for i in work:
        for j in work:
            if i != j:
                ladder_only.add_quantum_error(depolarizing_error(p, 2), ["cx"], [i, j])
    rows.append((p, measure(everywhere), measure(ladder_only)))

for p, whole, ladder in rows:
    print(f"p = {p}: whole circuit {whole[0]:.3f} on peak, {whole[1]:.3f} works"
          f"  |  ladder only {ladder[0]:.3f} on peak, {ladder[1]:.3f} works")

fig, ax = plt.subplots(figsize=(5, 3))
ax.plot([r[0] for r in rows], [r[1][0] for r in rows], "o-", label="noise everywhere")
ax.plot([r[0] for r in rows], [r[2][0] for r in rows], "s--", label="noise on the ladder only")
ax.set_xlabel("depolarising error per two-qubit gate")
ax.set_ylabel("share of shots on a peak")
ax.set_ylim(0, 1.05)
ax.legend()
fig.tight_layout()
`,
      validate: ({ code: source, stdout, stderr, imageCount }) => {
        if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
        const code = live(source)
        if (!/add_quantum_error/.test(code)) {
          return { pass: false, message: 'The ladder-only noise model is still empty. Add the error to the work-register qubit pairs with add_quantum_error.' }
        }
        if (!imageCount) return { pass: false, message: 'No chart was made. Make sure the plot runs.' }
        const costs = [...stdout.matchAll(/:\s*(\d+) two-qubit gates/g)].map((m) => Number(m[1]))
        if (costs.length < 2) return { pass: false, message: 'Print the transpiled gate count for both 15 and 21.' }
        if (Math.abs(costs[0] - 540) > 60) return { pass: false, message: `Factoring 15 with base 7 transpiles to about 540 two-qubit gates, and you got ${costs[0]}. Check that the identity rungs are being skipped.` }
        if (costs[1] < costs[0] * 8) return { pass: false, message: `Factoring 21 should cost more than ten times as much as 15, because none of its rungs are the identity. You got ${costs[1]} against ${costs[0]}.` }
        const rows = [...stdout.matchAll(/p = ([\d.]+): whole circuit ([\d.]+) on peak, ([\d.]+) works\s*\|\s*ladder only ([\d.]+) on peak, ([\d.]+) works/g)]
        if (rows.length < 3) return { pass: false, message: 'Print a line for each of the three error rates.' }
        const worst = rows[rows.length - 1]
        if (Number(worst[2]) > 0.9) return { pass: false, message: `At 1% per gate the whole circuit should lose about a fifth of the peak mass, and you measured ${worst[2]}. Check that the error is on every qubit in the first model.` }
        if (Number(worst[4]) < 0.98) return { pass: false, message: `With the noise on the ladder alone the peaks should stay put, near 1.000, and you measured ${worst[4]}. Check that the error is only on work-register pairs.` }
        if (Number(worst[5]) > Number(rows[0][5]) - 0.05) return { pass: false, message: `The ladder-only run still recovers the period ${worst[5]} of the time, as often as a perfect device. The noise is not reaching the work register: add it to every ordered pair of work qubits.` }
        return { pass: true, message: 'Project done. The peaks survive a scrambled work register untouched and blur only when the transform is damaged, and factoring 21 costs fifteen times what factoring 15 does. That gap, not the algorithm, is what stands between here and RSA.' }
      },
    },
  ],
  challenges: [
    'Add readout error to the noise model of the last step and find the rate at which it costs more than the gate error does.',
    'Sweep the counting register from 5 to 10 qubits for N = 21 with a = 2 and plot the success rate. The textbook asks for 2\\log_2 N qubits; find out what you actually lose below that.',
    'Write the full repeat-until-success loop: draw a random base, take the gcd shortcut if it fires, otherwise run one shot, and record the distribution of attempts. Compare its mean with 2.3 for 15 and 4.8 for 21.',
    'Build the multiplier for N = 33 or N = 35 and watch the transpiled gate count. Predict it first with \\frac{4^{m+1}}{4} per multiplier.',
    'Implement one controlled modular multiplication as an arithmetic circuit of adders instead of a permutation matrix, and compare the two gate counts. This is the difference between a cost cubic in the bits and one exponential in them.',
  ],
  expectedOutput:
    'Step 1 surveys every base: for 15, six of the seven coprime bases give factors and only 14 fails, because its half is 14 itself. For 21 it is six of eleven, with two odd orders and three halves equal to 20. Step 2 prints the multipliers 7, 4, 1, 1, 1, 1, 1, 1 for 15, of which six are the identity, and none for 21. Step 3 puts every one of 4096 shots on 0, 64, 128 or 192, about a quarter each. Step 4 gives r = 4 from the outcome 192, nothing from 128 or 0, and a per-shot success rate of 0.5000 for 15 and 0.3229 for 21, against the 1.0000 a search over multiples claims for 15. Step 5 transpiles to 540 two-qubit gates for 15 and 8100 for 21, and the chart shows the two noise models parting: with errors everywhere the peaks hold 80% of the shots at 1% per gate and six counting qubits, and with the same errors on the ladder alone they hold all of them, though the period comes back 39% of the time instead of 50%. The Lab lets you pick the number, the base, the counting register and the gate error, and takes shots one at a time.',
  paper: {
    cite: 'Polynomial-Time Algorithms for Prime Factorization and Discrete Logarithms on a Quantum Computer by Shor (1997)',
    arxiv: 'quant-ph/9508027',
  },
}

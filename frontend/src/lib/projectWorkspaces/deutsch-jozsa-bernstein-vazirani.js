// Brief, guided code track and lab wiring for one project workspace.
// One module per project so /projects/:slug downloads only its own brief —
// see ../projectWorkspaces.js for the loader that maps slugs to these files.

export default {
    slug: 'deutsch-jozsa-bernstein-vazirani',
    level: 'beginner',
    levelLabel: 'Beginner',
    tag: 'Oracles',
    title: 'Deutsch–Jozsa and Bernstein–Vazirani Oracle Algorithms',
    estimate: '40 to 50 min',
    summary:
      'You will build the circuit behind two of the first quantum algorithms. Both work with an oracle: a black box that computes a one-bit function f of n input bits, and that you may only call. Deutsch–Jozsa decides whether f is constant (the same output for every input) or balanced (1 for exactly half of the inputs) with one call, where a classical program that must be certain can need 2^{n-1}+1 calls. Bernstein–Vazirani finds a hidden bit string s from f(x) = s·x with one call, where a classical program needs n. Both rely on phase kickback: the oracle writes f(x) into the sign of each input\'s amplitude, and Hadamards turn those signs into a measurement result. You will also see the limit: Deutsch–Jozsa\'s big gap mostly disappears if the classical program is allowed to guess.',
    concepts: ['Quantum oracle', 'Phase kickback', 'Interference', 'Query complexity'],
    objectives: [
      'Prepare the output qubit in |-\\rangle and the inputs in an equal superposition, and explain how the oracle then turns f(x) into a sign.',
      'Tell a constant function from a balanced one with a single Deutsch–Jozsa query.',
      'Explain why the all-zeros amplitude is the average of the signs, so it is 1 or -1 for constant f and 0 for balanced f.',
      'Recover a hidden bit string s with a single Bernstein–Vazirani query.',
      'Count the queries a classical program needs, 2^{n-1}+1 to be certain for Deutsch–Jozsa and n for Bernstein–Vazirani, and say which gap survives guessing.',
      'Say what one query does not do: it does not read out every value of f.',
    ],
    steps: [
      {
        title: 'Oracles, promises and queries',
        body:
          'A function f takes n input bits and returns one bit. An oracle is f given as a black box: you can call it on an input, but you cannot look inside. Each call is one query, and the cost of an algorithm is counted in queries. Both algorithms here come with a promise about f. Deutsch–Jozsa promises f is either constant, the same output for every input, or balanced, 1 for exactly half of the 2^{n} inputs. Bernstein–Vazirani promises f(x) = s·x for a hidden string s: multiply the bits of x and s in pairs, add them up, and keep only whether the total is odd.',
      },
      {
        title: 'Prepare the qubits',
        workbench: 'code',
        body:
          'Use n input qubits and one output qubit. An X then an H puts the output qubit in |-\\rangle = (|0\\rangle - |1\\rangle)/\\sqrt{2}. A Hadamard on each input gives all 2^{n} inputs the same amplitude, 1/\\sqrt{2^{n}}. The quantum oracle adds f(x) to the output bit: it maps |x\\rangle|y\\rangle to |x\\rangle|y \\oplus f(x)\\rangle, where \\oplus is addition that wraps 1 + 1 back to 0. Code step 1 builds this setup.',
      },
      {
        title: 'See phase kickback',
        workbench: 'lab',
        body:
          'When f(x) = 0 the oracle leaves |x\\rangle|-\\rangle alone. When f(x) = 1 it swaps |0\\rangle and |1\\rangle in the output, and (|1\\rangle - |0\\rangle)/\\sqrt{2} is just -|-\\rangle. So the output qubit ends where it started, and |x\\rangle picks up a sign of -1 exactly when f(x) = 1. The answer moved from the output qubit into the phase of the inputs. This is called phase kickback. In the lab\'s Oracle module, flip outputs in the truth table and watch the matching bars turn negative.',
      },
      {
        title: 'Deutsch–Jozsa: constant or balanced',
        workbench: 'code',
        body:
          'After the oracle, a Hadamard on every input makes the signs interfere. The amplitude of the all-zeros result becomes the average of the 2^{n} signs. Worked example with n = 3: a constant f gives eight equal signs, so the average is 1 or -1 and you measure 000 every time. A balanced f gives four plus signs and four minus signs, so the average is 0 and you never measure 000. One query settles it: all zeros means constant, anything else means balanced. Run code steps 1 and 2, then try the Quantum query module in the lab.',
      },
      {
        title: 'Bernstein–Vazirani: read the secret',
        workbench: 'code',
        body:
          'Now let f(x) = s·x. Worked example with s = 101 and x = 011: the pairs are 1 and 0, 0 and 1, 1 and 1, so one pair of ones, the total is odd, and f(011) = 1. After the same circuit, every amplitude cancels except the one at s, so the measurement returns s itself, all n bits from one query. Such an f is balanced unless s is all zeros, so this is a special case of the same circuit. Run code step 3.',
      },
      {
        title: 'Count the classical queries',
        workbench: 'lab',
        body:
          'A classical program can only ask for f(x), one input per query. For Deutsch–Jozsa it can stop as soon as two answers differ, but if they keep agreeing it must ask 2^{n-1}+1 inputs, one more than half, before it can be certain f is constant. For n = 3 that is 5, and for n = 50 it is over 10^{14}. For Bernstein–Vazirani it asks the n inputs with a single 1 bit, and each answer is one bit of s. Run both in the lab\'s Classical module, then run code step 4, which recovers several secrets with one query each.',
      },
      {
        title: 'What one query does and does not show',
        body:
          'Three honest limits. First, one call on a superposition does not read every value of f: the measurement returns just n bits, and they answer one question about f, not its whole table. Second, Deutsch–Jozsa\'s huge gap is against a program that must be certain. A program that asks 4 random inputs and guesses constant if they agree is wrong about a balanced f with n = 3 only 2.9% of the time, and that error shrinks fast as it asks more. Third, Bernstein–Vazirani\'s gap, n queries against 1, survives guessing, because each classical answer carries only one bit. These promise problems matter less for their own sake than as the first examples of oracle speedups, which Simon\'s algorithm and Shor\'s algorithm later extend.',
      },
    ],
    codeTrack: [
      {
        title: 'Deutsch–Jozsa: test a constant function',
        goal: 'Complete the Deutsch–Jozsa circuit for a constant oracle. A constant function must give the all-zeros outcome.',
        hint: 'After the oracle, apply Hadamards to the input qubits again: qc.h(range(N)).',
        code: `# Step 1: Deutsch-Jozsa with a CONSTANT oracle
# A constant function returns the same value for every input. The DJ circuit
# should then measure all zeros. We build the shared setup and an oracle.
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

N = 3   # number of input qubits

def constant_oracle(qc):
    pass   # f(x) = 0 for every x -> the oracle does nothing

qc = QuantumCircuit(N + 1, N)
qc.x(N)                 # output qubit -> |1>
qc.h(range(N + 1))      # output -> |->, inputs -> superposition
constant_oracle(qc)

# TODO: apply Hadamards to the INPUT qubits again, then measure them
# qc.h(range(N))

qc.measure(range(N), range(N))
counts = AerSimulator().run(qc, shots=1024).result().get_counts()
print("Counts:", counts)
verdict = "constant" if set(counts) == {"0" * N} else "balanced"
print("Verdict:", verdict)
`,
        solution: `# Step 1: Deutsch-Jozsa with a CONSTANT oracle
# A constant function returns the same value for every input. The DJ circuit
# should then measure all zeros. We build the shared setup and an oracle.
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

N = 3   # number of input qubits

def constant_oracle(qc):
    pass   # f(x) = 0 for every x -> the oracle does nothing

qc = QuantumCircuit(N + 1, N)
qc.x(N)                 # output qubit -> |1>
qc.h(range(N + 1))      # output -> |->, inputs -> superposition
constant_oracle(qc)

qc.h(range(N))          # interference step turns phases into an answer

qc.measure(range(N), range(N))
counts = AerSimulator().run(qc, shots=1024).result().get_counts()
print("Counts:", counts)
verdict = "constant" if set(counts) == {"0" * N} else "balanced"
print("Verdict:", verdict)
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/\.h\s*\(\s*range\s*\(\s*N\s*\)/.test(code)) return { pass: false, message: 'Add the interference step: qc.h(range(N)) before measuring.' }
          if (!/Verdict:\s*constant/.test(stdout)) return { pass: false, message: 'A constant oracle should measure all zeros. Check the final Hadamards.' }
          return { pass: true, message: 'All zeros means constant, decided in one query. Now try a balanced function.' }
        },
      },
      {
        title: 'Deutsch–Jozsa: test a balanced function',
        goal: 'Fill in a balanced oracle so the circuit reports "balanced". A CNOT from each input to the output makes the parity function, which is balanced.',
        hint: 'In balanced_oracle, loop over the inputs: for i in range(N): qc.cx(i, N).',
        code: `# Step 2: Deutsch-Jozsa with a BALANCED oracle
# A balanced function returns 0 for half the inputs and 1 for the other half.
# The DJ circuit should then measure something other than all zeros.
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

N = 3

def balanced_oracle(qc):
    # TODO: CNOT from every input qubit onto the output qubit (qubit N).
    # This computes the parity of the inputs, which is a balanced function.
    pass

qc = QuantumCircuit(N + 1, N)
qc.x(N)
qc.h(range(N + 1))
balanced_oracle(qc)
qc.h(range(N))
qc.measure(range(N), range(N))
counts = AerSimulator().run(qc, shots=1024).result().get_counts()
print("Counts:", counts)
verdict = "constant" if set(counts) == {"0" * N} else "balanced"
print("Verdict:", verdict)
`,
        solution: `# Step 2: Deutsch-Jozsa with a BALANCED oracle
# A balanced function returns 0 for half the inputs and 1 for the other half.
# The DJ circuit should then measure something other than all zeros.
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

N = 3

def balanced_oracle(qc):
    for i in range(N):
        qc.cx(i, N)   # parity of the inputs -> a balanced function

qc = QuantumCircuit(N + 1, N)
qc.x(N)
qc.h(range(N + 1))
balanced_oracle(qc)
qc.h(range(N))
qc.measure(range(N), range(N))
counts = AerSimulator().run(qc, shots=1024).result().get_counts()
print("Counts:", counts)
verdict = "constant" if set(counts) == {"0" * N} else "balanced"
print("Verdict:", verdict)
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/\.cx\s*\(/.test(code)) return { pass: false, message: 'Add CNOTs in balanced_oracle: qc.cx(i, N).' }
          if (!/Verdict:\s*balanced/.test(stdout)) return { pass: false, message: 'A balanced oracle should NOT measure all zeros. Check the CNOTs.' }
          return { pass: true, message: 'A non-zero outcome means balanced. Same one query, opposite answer.' }
        },
      },
      {
        title: 'Bernstein–Vazirani: recover the secret',
        goal: 'Build the Bernstein–Vazirani oracle for the hidden string, f(x) = s·x, so one query measures the secret 1011.',
        hint: 'For each bit set to "1" in the secret, add a CNOT: qc.cx(i, N). Iterate over reversed(SECRET) so bit i lines up with qubit i.',
        code: `# Step 3: Bernstein-Vazirani recovers a hidden bit-string
# The oracle hides a secret string and computes secret . x. The same DJ-style
# circuit hands you the whole secret in ONE measurement.
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

SECRET = "1011"
N = len(SECRET)

def bv_oracle(qc):
    # TODO: for each '1' bit in SECRET, CNOT that input onto the output (qubit N)
    # for i, b in enumerate(reversed(SECRET)):
    #     if b == "1":
    #         qc.cx(i, N)
    pass

qc = QuantumCircuit(N + 1, N)
qc.x(N)
qc.h(range(N + 1))
bv_oracle(qc)
qc.h(range(N))
qc.measure(range(N), range(N))
counts = AerSimulator().run(qc, shots=1024).result().get_counts()
recovered = max(counts, key=counts.get)
print("Secret was:", SECRET)
print("Recovered: ", recovered)
print("Match:", recovered == SECRET)
`,
        solution: `# Step 3: Bernstein-Vazirani recovers a hidden bit-string
# The oracle hides a secret string and computes secret . x. The same DJ-style
# circuit hands you the whole secret in ONE measurement.
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

SECRET = "1011"
N = len(SECRET)

def bv_oracle(qc):
    for i, b in enumerate(reversed(SECRET)):
        if b == "1":
            qc.cx(i, N)

qc = QuantumCircuit(N + 1, N)
qc.x(N)
qc.h(range(N + 1))
bv_oracle(qc)
qc.h(range(N))
qc.measure(range(N), range(N))
counts = AerSimulator().run(qc, shots=1024).result().get_counts()
recovered = max(counts, key=counts.get)
print("Secret was:", SECRET)
print("Recovered: ", recovered)
print("Match:", recovered == SECRET)
`,
        validate: ({ code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          if (!/\.cx\s*\(/.test(code)) return { pass: false, message: 'Add CNOTs in bv_oracle for the "1" bits of the secret.' }
          if (!/Match:\s*True/.test(stdout)) return { pass: false, message: 'The recovered string does not match the secret yet. Check the bit/qubit ordering.' }
          return { pass: true, message: 'Secret recovered in a single query. Classically this needs one query per bit.' }
        },
      },
      {
        title: 'Count the speedup',
        goal: 'Recover several different secrets and confirm each takes exactly one quantum query versus n classical queries.',
        hint: 'Wrap the BV circuit in a function and loop over a list of secrets, counting one quantum query each.',
        code: `# Step 4: one query, every time
# Confirm the speedup: each secret is recovered in exactly ONE quantum query,
# while a classical attacker needs one query per bit.
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

def recover(secret):
    n = len(secret)
    qc = QuantumCircuit(n + 1, n)
    qc.x(n)
    qc.h(range(n + 1))
    for i, b in enumerate(reversed(secret)):
        if b == "1":
            qc.cx(i, n)
    qc.h(range(n))
    qc.measure(range(n), range(n))
    counts = AerSimulator().run(qc, shots=512).result().get_counts()
    return max(counts, key=counts.get)

secrets = ["101", "1111", "100110", "0001"]

# TODO: recover each secret and print quantum vs classical query counts
# for s in secrets:
#     got = recover(s)
#     print(f"secret {s}: recovered {got}  ok={got == s}  quantum_queries=1  classical_queries={len(s)}")
`,
        solution: `# Step 4: one query, every time
# Confirm the speedup: each secret is recovered in exactly ONE quantum query,
# while a classical attacker needs one query per bit.
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

def recover(secret):
    n = len(secret)
    qc = QuantumCircuit(n + 1, n)
    qc.x(n)
    qc.h(range(n + 1))
    for i, b in enumerate(reversed(secret)):
        if b == "1":
            qc.cx(i, n)
    qc.h(range(n))
    qc.measure(range(n), range(n))
    counts = AerSimulator().run(qc, shots=512).result().get_counts()
    return max(counts, key=counts.get)

secrets = ["101", "1111", "100110", "0001"]

for s in secrets:
    got = recover(s)
    print(f"secret {s}: recovered {got}  ok={got == s}  quantum_queries=1  classical_queries={len(s)}")
`,
        validate: ({ stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          const oks = [...stdout.matchAll(/ok=(True|False)/g)].map((m) => m[1])
          if (oks.length < 2) return { pass: false, message: 'Loop over the secrets and print the result for each.' }
          if (oks.some((v) => v !== 'True')) return { pass: false, message: 'At least one secret was not recovered. Check the oracle.' }
          return { pass: true, message: 'Project done. Every secret recovered in one query, no matter how long it is.' }
        },
      },
    ],
    challenges: [
      'Write a balanced oracle that is not the parity function, for example a CNOT from input 0 alone, and check that Deutsch–Jozsa still says balanced. Which string does it measure, and why?',
      'Make the constant oracle return 1 for every input by putting an X on the output qubit. Check the verdict is still constant: the amplitude of all zeros is now -1, and a sign cannot be measured.',
      'Grow the Bernstein–Vazirani secret to 8 bits and confirm it still takes one query. A classical program would need 8.',
      'Break the promise: make f equal to 1 on exactly one input of 3 and run 1,024 shots. Predict the share of all-zeros results first. The all-zeros amplitude is the average of the signs, (7 - 1)/8 = 0.75, so about 56% of shots.',
    ],
    expectedOutput:
      'Step 1 prints only 000 and the verdict constant. Step 2 prints only 111 and the verdict balanced. Step 3 prints the secret 1011 as recovered, with Match: True. Step 4 prints ok=True for all four secrets, each with one quantum query against as many classical queries as the secret has bits.',
    paper: {
      cite: 'Quantum Algorithms Revisited by Cleve, Ekert, Macchiavello and Mosca (1998)',
      arxiv: 'quant-ph/9708016',
    },
}

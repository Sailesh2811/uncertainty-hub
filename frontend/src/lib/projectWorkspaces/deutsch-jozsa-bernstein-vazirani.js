// Brief, guided code track and lab wiring for one project workspace.
// One module per project so /projects/:slug downloads only its own brief —
// see ../projectWorkspaces.js for the loader that maps slugs to these files.

export default {
    slug: 'deutsch-jozsa-bernstein-vazirani',
    level: 'beginner',
    levelLabel: 'Beginner',
    tag: 'Oracles',
    title: 'Deutsch–Jozsa and Bernstein–Vazirani Oracle Algorithms',
    estimate: '30 to 40 min',
    summary:
      'Answer a question about a hidden function in a single query that would take a classical computer many tries. A function is given as a black box (an "oracle"). In Deutsch–Jozsa you decide whether it is constant (same output for every input) or balanced (0 for half the inputs, 1 for the other half) with one quantum query instead of up to 2^{n-1}+1 classical ones. In Bernstein–Vazirani you recover a hidden bit-string s in one query instead of n. The trick behind both is phase kickback: the oracle writes its answer into the phase of a superposition, and a layer of Hadamards turns that phase into an answer you can read.',
    concepts: ['Quantum oracle', 'Phase kickback', 'Quantum parallelism', 'Interference'],
    objectives: [
      'Build the shared setup: inputs in superposition and an output qubit in the |-\\rangle state.',
      'Tell a constant function from a balanced one with a single Deutsch–Jozsa query.',
      'Recover a hidden bit-string s with a single Bernstein–Vazirani query.',
      'Compare the one quantum query against the many queries a classical algorithm needs.',
    ],
    steps: [
      {
        title: 'Set up the oracle workspace',
        body:
          'Use n input qubits plus one output qubit. Put the output qubit into |-\\rangle = (|0\\rangle - |1\\rangle)/\\sqrt{2} with an X then an H, and put the inputs into superposition with Hadamards. Now when the oracle flips the output for some inputs, that flip shows up as a phase on those input states. This is phase kickback.',
      },
      {
        title: 'Deutsch–Jozsa: constant or balanced',
        body:
          'After the oracle, apply Hadamards to the inputs again and measure them. The interference makes the answer crisp: you read all zeros if and only if the function is constant. Any other result means it is balanced. One query settles it, where a classical algorithm might need to check more than half of all 2^{n} inputs.',
      },
      {
        title: 'Bernstein–Vazirani: steal the secret string',
        body:
          'Now the oracle hides a secret string s and computes s·x (the bit-dot-product). The same circuit, measure the inputs after the final Hadamards, hands you s directly in the measurement outcome. One query reveals all n bits at once, instead of the n separate queries a classical attacker would need.',
      },
      {
        title: 'Count the speedup',
        body:
          'Change the secret or the function type and confirm the quantum circuit still answers in exactly one query. Then write down how many queries the classical approach would need (n for Bernstein–Vazirani, up to 2^{n-1}+1 for Deutsch–Jozsa). This is the conceptual blueprint behind the bigger oracle speedups in Grover and Shor.',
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
        goal: 'Build the BV oracle for the hidden string so the measurement returns SECRET in a single query.',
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
        validate: ({ _code, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          const oks = [...stdout.matchAll(/ok=(True|False)/g)].map((m) => m[1])
          if (oks.length < 2) return { pass: false, message: 'Loop over the secrets and print the result for each.' }
          if (oks.some((v) => v !== 'True')) return { pass: false, message: 'At least one secret was not recovered. Check the oracle.' }
          return { pass: true, message: 'Project done. Every secret recovered in one query, no matter how long it is.' }
        },
      },
    ],
    challenges: [
      'Make a balanced oracle that is NOT the parity function and confirm Deutsch–Jozsa still says "balanced".',
      'Grow the Bernstein–Vazirani secret to 8 bits and confirm it is still one query.',
      'Add a constant_oracle that returns 1 for every input (flip the output qubit) and check the verdict is still "constant".',
    ],
    expectedOutput:
      'The constant oracle measures the all-zeros string ("constant"); the balanced oracle measures a non-zero string ("balanced"). Bernstein–Vazirani returns exactly the hidden secret, and every secret is recovered in a single quantum query.',
    paper: {
      cite: 'Quantum Algorithms Revisited by Cleve, Ekert, Macchiavello and Mosca (1998)',
      arxiv: 'quant-ph/9708016',
    },
}

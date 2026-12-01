// The program Q-Path chapter 23 opens in the Compiler: the Bell version of
// the verified `ghz_shots` exercise in backend/content/intermediate/
// qasm_and_qiskit.json. One string, so the chapter, the Compiler link and
// backend/tests/test_qpath_program.py (which reads BELL_PROGRAM out of this
// file and runs it in the real sandboxed worker) cannot disagree about what
// the reader runs.
//
// PROGRAM_LINES is the same text one line at a time, with the four lines the
// chapter asks the reader to tap mapped to the part of the drawn circuit they
// are: the h line is the H box, the cx line is the dot and plus, the measure
// line is the meters, and the run line is the counts.

export const BELL_PROGRAM = `from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

qc = QuantumCircuit(2, 2)
qc.h(0)
qc.cx(0, 1)
qc.measure([0, 1], [0, 1])

counts = AerSimulator(seed_simulator=7).run(qc, shots=1024).result().get_counts()
for label in sorted(counts):
    print(label, counts[label])
`

/** The shots the program asks for, read off the text so the two agree. */
export const SHOTS = Number(BELL_PROGRAM.match(/shots=(\d+)/)[1])

/** The gates the program builds, as lib/qpathMany.js runs them. */
export const BELL_GATES = [
  { kind: 'H', on: 0 },
  { kind: 'CNOT', control: 0, target: 1 },
]

const PART_OF_LINE = [
  ['qc.h(', 'h'],
  ['qc.cx(', 'cx'],
  ['qc.measure(', 'measure'],
  ['counts = ', 'run'],
]

/** Every line of the program: { number (from 1), text, part (or null) }. */
export const PROGRAM_LINES = BELL_PROGRAM.trimEnd()
  .split('\n')
  .map((text, i) => ({
    number: i + 1,
    text,
    part: PART_OF_LINE.find(([starts]) => text.startsWith(starts))?.[1] ?? null,
  }))

/** What each tapped line is in the drawing, in the chapter's words. */
export const PARTS = {
  h: {
    name: 'The H box',
    says: 'qc.h(0) puts an H gate on the first wire, q0. The arrow turns to the front: a fair coin on its own.',
  },
  cx: {
    name: 'The dot and the plus',
    says: 'qc.cx(0, 1) is the CNOT. The dot is on q0 (the control), the plus on q1 (the target). This is the line that makes the pair agree.',
  },
  measure: {
    name: 'The two meters',
    says: 'qc.measure([0, 1], [0, 1]) asks each qubit up or down and writes the answer into a classical bit: q0 into bit 0, q1 into bit 1.',
  },
  run: {
    name: 'The counts',
    says: 'AerSimulator runs the circuit 1,024 times on a simulated machine (the seed makes the random answers repeatable) and get_counts tallies the patterns.',
  },
}

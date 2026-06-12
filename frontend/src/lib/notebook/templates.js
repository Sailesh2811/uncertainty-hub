// Seed templates for new notes. Each returns a fresh content array (block list)
// so blocks get unique ids on every creation. Templates are *just seed content*
// once the editor exists — no special-casing downstream.

import { textBlock, codeBlock, circuitBlock } from './notebookStore.js'

// A Bell-state circuit in the portable `qcircuit.json@1` shape, so the
// Experiment Log opens with a runnable, editable example circuit.
const BELL_CIRCUIT = {
  n: 2,
  i: ['|0>', '|0>'],
  g: [
    { t: 'H', tg: [0], c: [], col: 0 },
    { t: 'CX', tg: [1], c: [0], col: 1 },
    { t: 'MEASURE', tg: [0], c: [], col: 2 },
    { t: 'MEASURE', tg: [1], c: [], col: 2 },
  ],
}

const BELL_QISKIT = `from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

qc = QuantumCircuit(2, 2)
qc.h(0)
qc.cx(0, 1)
qc.measure([0, 1], [0, 1])

sim = AerSimulator()
counts = sim.run(qc, shots=1024).result().get_counts()
print(counts)
`

export const TEMPLATES = [
  {
    id: 'blank',
    label: 'Blank note',
    description: 'Start from an empty page.',
    build: () => ({
      title: 'Untitled note',
      tags: [],
      content: [textBlock('')],
    }),
  },
  {
    id: 'study',
    label: 'Study notes',
    description: 'Headings, key ideas, and inline LaTeX for a concept.',
    build: () => ({
      title: 'Study notes',
      tags: ['study'],
      content: [
        textBlock(
          `# Topic\n\n## Key idea\n\nWrite the core intuition here. Use inline math like $\\ket{\\psi} = \\alpha\\ket{0} + \\beta\\ket{1}$ and block math:\n\n$$ |\\alpha|^2 + |\\beta|^2 = 1 $$\n\n## Things to remember\n\n- First point\n- Second point\n\n## Questions\n\n> What am I still unsure about?`
        ),
      ],
    }),
  },
  {
    id: 'experiment',
    label: 'Experiment log',
    description: 'Objective → circuit → code → results, wired together.',
    build: () => ({
      title: 'Experiment log',
      tags: ['experiment'],
      content: [
        textBlock(`# Experiment log\n\n## Objective\n\nWhat are you testing, and what do you expect to happen?`),
        textBlock(`## Circuit\n\nThe circuit under test (imported from the Composer):`),
        circuitBlock({ data: BELL_CIRCUIT, source: 'manual', name: 'Bell state' }),
        textBlock(`## Code\n\nRun the experiment and capture the measurement counts:`),
        codeBlock({ framework: 'qiskit', code: BELL_QISKIT }),
        textBlock(`## Results & observations\n\n- Expected: roughly 50% \`00\` and 50% \`11\`.\n- Observed:\n- Notes:`),
      ],
    }),
  },
  {
    id: 'algorithm',
    label: 'Algorithm analysis',
    description: 'Break down an algorithm: setup, steps, complexity.',
    build: () => ({
      title: 'Algorithm analysis',
      tags: ['algorithm'],
      content: [
        textBlock(
          `# Algorithm\n\n## Problem\n\nWhat does this algorithm solve?\n\n## Setup\n\nInitial state and assumptions.\n\n## Steps\n\n1. Step one\n2. Step two\n3. Step three\n\n## Complexity\n\nClassical vs. quantum cost — where is the speedup?`
        ),
        textBlock(`## Reference circuit`),
        circuitBlock({ data: null, source: 'manual', name: '' }),
      ],
    }),
  },
  {
    id: 'lab-report',
    label: 'Quantum lab report',
    description: 'Formal write-up: abstract, method, data, conclusion.',
    build: () => ({
      title: 'Lab report',
      tags: ['report'],
      content: [
        textBlock(
          `# Lab report\n\n## Abstract\n\nA short summary of what was done and found.\n\n## Method\n\nDescribe the circuit and procedure.`
        ),
        circuitBlock({ data: null, source: 'manual', name: '' }),
        textBlock(`## Code & data`),
        codeBlock({ framework: 'qiskit', code: BELL_QISKIT }),
        textBlock(`## Results\n\nReport measurements and plots here.\n\n## Conclusion\n\nDid the results match the prediction? Why or why not?`),
      ],
    }),
  },
]

export function getTemplate(id) {
  return TEMPLATES.find((t) => t.id === id) || TEMPLATES[0]
}

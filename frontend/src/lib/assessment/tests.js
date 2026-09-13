// Assessment content: curated tests, each a roster of mixed-type questions.
//
// Same shape convention as lib/quantum/challenges.js and lib/lessonContent.js:
// plain data, no JSX, no network calls. A test is graded entirely client-side
// — the right answer ships with the build, same trust boundary the sandbox's
// circuit Challenge already relies on (see the note above CHALLENGES in
// lib/quantum/challenges.js). Content is curated fresh here rather than
// pulled from per-lesson quizzes: an assessment test is its own thing, meant
// to span a topic rather than one lesson's knowledge check.
//
// Question shapes:
//   mcq     — { type: 'mcq', id, prompt, options: [{ id, label, state? }],
//               correctOptionId, explanation }
//             `state`, when present, is { numQubits, target } in the same
//             amplitude form challenges.js uses — the right panel simulates it
//             live when that option is highlighted, so an option that claims
//             "equal superposition" can be checked against what that state
//             actually looks like on the Bloch sphere / probability chart.
//   circuit — { type: 'circuit', id, prompt, numQubits, target, par,
//               explanation }
//             Identical shape to a lib/quantum/challenges.js entry on purpose:
//             scoreChallenge() is imported and reused directly rather than
//             reimplementing fidelity scoring.
//   code    — { type: 'code', id, prompt, starterCode, expectedOutput,
//               explanation, hints? }
//             Runs for real through /api/execute (server-side Qiskit/NumPy),
//             same pipeline the Compiler uses. Graded by trimmed stdout match
//             — deterministic output only, no sampling in the reference code.
//             `hints`, when present, is an array of strings revealed one at a
//             time on request (components/assessment/HintList.jsx) — never
//             scored, so asking for one costs nothing.
//   explain — { type: 'explain', id, prompt, concepts: [{ id, label,
//               patterns }], minConcepts?, modelAnswer, explanation? }
//             Free text, graded on concept coverage rather than exact wording
//             — see lib/assessment/explainGrading.js. `patterns` are regexes
//             (any one matching counts the concept as touched); `label` is
//             what the student sees on the live checklist while writing.
//   order   — { type: 'order', id, prompt, steps: [{ id, text }],
//               correctOrder: [id, ...], explanation }
//             A sequencing puzzle. `steps` is authored already shuffled — that
//             shuffled order is the puzzle's starting position — and
//             `correctOrder` is the right sequence of step ids, checked
//             position for position.
//   match   — { type: 'match', id, prompt, left: [{ id, label }],
//               right: [{ id, label }], correctMap: { leftId: rightId },
//               explanation }
//             A drag-and-drop pairing puzzle: each card in `left` is dropped
//             onto the slot in `right` it matches. `answer` is a { leftId:
//             rightId } map; correct only when every pair in `correctMap`
//             holds. See components/assessment/questions/MatchQuestion.jsx.
//   numeric — { type: 'numeric', id, prompt, expectedAnswer, tolerance?,
//               unit?, hints?, explanation, state? }
//             A computed value, typed rather than picked. `tolerance`
//             defaults to 0.01. `state`, if present, drives the right panel's
//             preview the same way an mcq option's `state` does, but shown
//             unconditionally rather than on hover — it illustrates the
//             question's own state, not a choice between several.
//
// Only mcq/circuit/code can be graded by the contest server (see
// backend/app/services/assessment_content.py), so a question of any other
// type here is practice-only by construction — scripts/check-assessments.mjs
// does not require it to have a server-side mirror.

const R2 = Math.SQRT1_2

export const PASS_MARK = 0.7

export const TESTS = [
  {
    id: 'superposition-basics',
    title: 'Superposition & Measurement',
    level: 'Beginner',
    summary: 'What a qubit in superposition actually is, and what measuring it does to it.',
    questions: [
      {
        type: 'mcq',
        id: 'sb-q1',
        prompt: 'A qubit is prepared in the state (|0⟩ + |1⟩)/√2. What is the probability of measuring |1⟩?',
        options: [
          { id: 'a', label: '0%' },
          { id: 'b', label: '25%', state: { numQubits: 1, target: { 0: [Math.sqrt(0.75), 0], 1: [0.5, 0] } } },
          { id: 'c', label: '50%', state: { numQubits: 1, target: { 0: [R2, 0], 1: [R2, 0] } } },
          { id: 'd', label: '100%', state: { numQubits: 1, target: { 1: [1, 0] } } },
        ],
        correctOptionId: 'c',
        explanation: 'Probability is the squared magnitude of the amplitude: |1/√2|² = 1/2. Both outcomes are equally likely.',
      },
      {
        type: 'match',
        id: 'sb-q7',
        prompt: 'Match each state to what you get measuring it many times.',
        left: [
          { id: 'zero', label: '|0⟩' },
          { id: 'one', label: '|1⟩' },
          { id: 'plus', label: '(|0⟩ + |1⟩)/√2' },
          { id: 'biased', label: '0.6|0⟩ + 0.8|1⟩' },
        ],
        right: [
          { id: 'always0', label: '100% chance of 0' },
          { id: 'always1', label: '100% chance of 1' },
          { id: 'fiftyfifty', label: '50% chance of 0, 50% chance of 1' },
          { id: 'skewed', label: '36% chance of 0, 64% chance of 1' },
        ],
        correctMap: { zero: 'always0', one: 'always1', plus: 'fiftyfifty', biased: 'skewed' },
        explanation:
          'Squaring each amplitude gives the probability: |1|² = 1 for the two basis states, |1/√2|² = 0.5 '
          + 'for the equal superposition, and 0.6² = 0.36 / 0.8² = 0.64 for the biased one.',
      },
      {
        type: 'explain',
        id: 'sb-q2',
        prompt:
          'A qubit is in the state (|0⟩ + |1⟩)/√2. In your own words, explain why measuring it does not simply '
          + 'reveal a value it already had — and what happens to the qubit\'s state the moment you measure it.',
        concepts: [
          {
            id: 'amplitude-not-value',
            label: 'Amplitude is not a hidden classical value',
            patterns: [
              'not (a |an )?(hidden|pre.?determined|pre.?existing|fixed|definite) value',
              'no (definite|fixed|pre.?existing) (value|outcome|state) before',
              "doesn'?t (have|hold) a (definite|fixed) value",
            ],
          },
          {
            id: 'probability-is-amplitude-squared',
            label: 'Probability comes from squaring the amplitude',
            patterns: ['squar(e|ed|ing)', 'amplitude.{0,20}(squared|\\^2|²)', 'magnitude.{0,20}squared'],
          },
          {
            id: 'measurement-is-random',
            label: 'The outcome is genuinely random, weighted by that probability',
            patterns: ['random', 'chance', 'probabilit(y|ies)'],
          },
          {
            id: 'collapse',
            label: "Measuring collapses the state to the outcome observed",
            patterns: ['collapse', 'forces? it (in)?to', 'no longer in superposition', 'destroys? the superposition'],
          },
        ],
        minConcepts: 3,
        modelAnswer:
          'The two numbers in front of |0⟩ and |1⟩ are amplitudes, not probabilities and not hidden classical '
          + "values the qubit was secretly holding all along. A probability is the amplitude's squared magnitude: "
          + '|1/√2|² = 1/2 for each outcome here. Measuring the qubit samples one of the two outcomes at random, '
          + "weighted by those probabilities — and once it does, the qubit's state collapses to exactly that "
          + 'outcome. Ask it again immediately and you get the same answer every time: the superposition is gone.',
      },
      {
        type: 'order',
        id: 'sb-q3',
        prompt:
          'Put these steps of what happens when a qubit in the state (|0⟩ + |1⟩)/√2 is measured into the correct order.',
        steps: [
          { id: 'a', text: 'Each outcome\'s probability is the squared magnitude of its amplitude: |1/√2|² = 1/2 for both.' },
          { id: 'c', text: "After the measurement, the qubit's state collapses to exactly the outcome observed." },
          { id: 'd', text: 'The measurement samples one definite outcome at random, weighted by those probabilities.' },
          { id: 'b', text: 'The qubit starts as a superposition described by two amplitudes, not two probabilities.' },
        ],
        correctOrder: ['b', 'a', 'd', 'c'],
        explanation:
          'Amplitude comes first (it is what the state actually is), probability is derived from it by squaring, '
          + 'the measurement then samples according to that probability, and only after that does the state collapse '
          + 'to what was observed.',
      },
      {
        type: 'numeric',
        id: 'sb-q4',
        prompt:
          'A qubit is prepared as 0.6|0⟩ + 0.8|1⟩, with both amplitudes real and positive. What is the probability '
          + 'of measuring |1⟩? Give your answer as a decimal to 2 places.',
        expectedAnswer: 0.64,
        tolerance: 0.005,
        state: { numQubits: 1, target: { 0: [0.6, 0], 1: [0.8, 0] } },
        hints: [
          'Probability is the amplitude squared, not the amplitude itself.',
          'You need the amplitude in front of |1⟩ specifically, not |0⟩.',
          '0.8² = 0.64.',
        ],
        explanation: 'The amplitude on |1⟩ is 0.8, and probability is its squared magnitude: 0.8² = 0.64.',
      },
      {
        type: 'circuit',
        id: 'sb-q5',
        prompt: 'Build a circuit that takes |0⟩ to an equal superposition with both amplitudes positive.',
        numQubits: 1,
        par: 1,
        target: { 0: [R2, 0], 1: [R2, 0] },
        explanation: 'A single Hadamard gate does exactly this: H|0⟩ = (|0⟩ + |1⟩)/√2.',
      },
      {
        type: 'code',
        id: 'sb-q6',
        prompt: 'Complete the program so it prints the probability of measuring |1⟩ for a qubit put into an equal superposition by a Hadamard gate, rounded to 2 decimal places.',
        starterCode:
          'from qiskit import QuantumCircuit\n' +
          'from qiskit.quantum_info import Statevector\n\n' +
          'qc = QuantumCircuit(1)\n' +
          'qc.h(0)\n\n' +
          'state = Statevector.from_instruction(qc)\n' +
          'probs = state.probabilities_dict()\n\n' +
          '# TODO: print the probability of measuring |1>, rounded to 2 decimals\n',
        expectedOutput: '0.5',
        hints: [
          "probs is a dictionary keyed by outcome label, as strings — the label for |1⟩ is the string '1'.",
          "round(x, 2) rounds x to 2 decimal places.",
          "print(round(probs['1'], 2)) is the whole answer.",
        ],
        explanation: "probs['1'] is 0.5 — print(round(probs['1'], 2)) is the simplest way to get there.",
      },
    ],
  },
  {
    id: 'entanglement-basics',
    title: 'Entanglement',
    level: 'Intermediate',
    summary: 'Correlated qubits, Bell pairs, and what it means for two qubits to share one state.',
    questions: [
      {
        type: 'mcq',
        id: 'eb-q1',
        prompt: 'Two qubits are in the Bell state (|00⟩ + |11⟩)/√2. You measure the first qubit and get 1. What happens to the second?',
        options: [
          { id: 'a', label: 'It collapses to |1⟩ with certainty' },
          { id: 'b', label: 'It stays in superposition' },
          { id: 'c', label: 'It collapses to |0⟩ with certainty' },
          { id: 'd', label: 'It becomes undefined' },
        ],
        correctOptionId: 'a',
        explanation: 'The Bell state only has support on |00⟩ and |11⟩. Measuring the first qubit as 1 rules out |00⟩ entirely, leaving |11⟩ — so the second qubit is forced to 1.',
      },
      {
        type: 'circuit',
        id: 'eb-q2',
        prompt: 'Build a Bell pair: (|00⟩ + |11⟩)/√2.',
        numQubits: 2,
        par: 2,
        target: { '00': [R2, 0], 11: [R2, 0] },
        explanation: 'H on qubit 0, then a CX from qubit 0 to qubit 1: the Hadamard puts the control into superposition, and the CX correlates the target with it.',
      },
      {
        type: 'circuit',
        id: 'eb-q3',
        prompt: 'Build the anti-correlated pair (|01⟩ + |10⟩)/√2 — still maximally entangled, but the two qubits always disagree.',
        numQubits: 2,
        par: 3,
        target: { '01': [R2, 0], 10: [R2, 0] },
        explanation: 'Start from the Bell pair recipe (H, then CX), then an X on the second qubit flips both terms\' second bit.',
      },
      {
        type: 'mcq',
        id: 'eb-q4',
        prompt: 'Which of these is true of an entangled pair, but not of two independently random coins?',
        options: [
          { id: 'a', label: 'Each qubit measures 0 or 1 with 50% probability on its own' },
          { id: 'b', label: 'The outcomes are correlated in a way no shared classical randomness can reproduce' },
          { id: 'c', label: 'Measuring one qubit takes longer than measuring the other' },
          { id: 'd', label: 'The qubits must be physically adjacent' },
        ],
        correctOptionId: 'b',
        explanation: "Individually, each qubit in a Bell pair does look like a fair coin — option A is true of both. What's unique to entanglement is the correlation itself: it violates Bell inequalities that any classical shared-randomness scheme must obey.",
      },
    ],
  },
  {
    id: 'gates-circuits-basics',
    title: 'Gates & Circuits',
    level: 'Beginner',
    summary: 'Reading and building small circuits: what individual gates do, and how they compose.',
    questions: [
      {
        type: 'mcq',
        id: 'gc-q1',
        prompt: 'What does the X gate do to |0⟩?',
        options: [
          { id: 'a', label: 'Leaves it unchanged', state: { numQubits: 1, target: { 0: [1, 0] } } },
          { id: 'b', label: 'Flips it to |1⟩', state: { numQubits: 1, target: { 1: [1, 0] } } },
          { id: 'c', label: 'Puts it into superposition', state: { numQubits: 1, target: { 0: [R2, 0], 1: [R2, 0] } } },
          { id: 'd', label: 'Applies a phase flip', state: { numQubits: 1, target: { 0: [1, 0] } } },
        ],
        correctOptionId: 'b',
        explanation: 'X is the quantum NOT gate: it swaps the |0⟩ and |1⟩ amplitudes exactly, same as a classical bit flip.',
      },
      {
        type: 'circuit',
        id: 'gc-q2',
        prompt: 'Build the GHZ state on three qubits: (|000⟩ + |111⟩)/√2.',
        numQubits: 3,
        par: 3,
        target: { '000': [R2, 0], 111: [R2, 0] },
        explanation: 'H on qubit 0, then CX from 0→1 and CX from 0→2: the first CX makes a Bell pair, the second extends the correlation to the third qubit.',
      },
      {
        type: 'code',
        id: 'gc-q3',
        prompt: 'Complete the program so it prints how many gates are in a 2-qubit Bell-pair circuit (an H followed by a CX).',
        starterCode:
          'from qiskit import QuantumCircuit\n\n' +
          'qc = QuantumCircuit(2)\n' +
          'qc.h(0)\n' +
          'qc.cx(0, 1)\n\n' +
          '# TODO: print the number of gates in qc\n',
        expectedOutput: '2',
        explanation: 'qc.data holds one entry per instruction, so print(len(qc.data)) (or qc.size()) reports 2.',
      },
      {
        type: 'mcq',
        id: 'gc-q4',
        prompt: 'A CX (CNOT) gate has a control and a target qubit. When does it flip the target?',
        options: [
          { id: 'a', label: 'Always' },
          { id: 'b', label: 'Only when the control qubit is |1⟩' },
          { id: 'c', label: 'Only when the target qubit is |1⟩' },
          { id: 'd', label: 'Never — CX only measures' },
        ],
        correctOptionId: 'b',
        explanation: 'CX applies X to the target conditioned on the control being |1⟩ — in superposition, this is exactly what creates entanglement between the two.',
      },
    ],
  },
]

export function findTest(testId) {
  return TESTS.find(t => t.id === testId) || null
}

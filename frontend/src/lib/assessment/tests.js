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
        type: 'match',
        id: 'eb-q5',
        prompt:
          'Match each two-qubit state to what you see when you measure both qubits many times. '
          + 'In a label like |01⟩, the left digit is the left qubit and the right digit is the right qubit.',
        left: [
          { id: 'bell', label: '(|00⟩ + |11⟩)/√2' },
          { id: 'anti', label: '(|01⟩ + |10⟩)/√2' },
          { id: 'product', label: '(|00⟩ + |01⟩)/√2' },
          { id: 'uniform', label: '(|00⟩ + |01⟩ + |10⟩ + |11⟩)/2' },
        ],
        right: [
          { id: 'agree', label: 'Each bit is random, but the two bits always agree' },
          { id: 'disagree', label: 'Each bit is random, but the two bits always disagree' },
          { id: 'fixed-left', label: 'The left bit is always 0; the right bit is random' },
          { id: 'independent', label: 'Both bits are random, and knowing one tells you nothing about the other' },
        ],
        correctMap: { bell: 'agree', anti: 'disagree', product: 'fixed-left', uniform: 'independent' },
        explanation:
          'Read the labels that appear in each state. (|00⟩ + |11⟩)/√2 only contains 00 and 11, so the bits agree. '
          + '(|01⟩ + |10⟩)/√2 only contains 01 and 10, so they disagree. (|00⟩ + |01⟩)/√2 always has a 0 on the left '
          + 'and either digit on the right: that is a product state, with no correlation. The uniform state contains '
          + 'all four labels equally, so the bits are independent. A common mistake is to call any two-qubit '
          + 'superposition entangled: only the first two here are.',
      },
      {
        type: 'explain',
        id: 'eb-q6',
        prompt:
          'Two qubits share the state (|00⟩ + |11⟩)/√2. Explain why this state cannot be split into a separate state '
          + 'for each qubit, and why measuring one qubit still cannot be used to send a message to whoever holds the other.',
        concepts: [
          {
            id: 'not-product',
            label: 'It cannot be written as one qubit\'s state times the other\'s',
            patterns: [
              'product',
              'separab(le|ility)',
              'cannot be (split|separated|factored|factorised|factorized|written)',
              "can'?t be (split|separated|factored|factorised|factorized|written)",
              'no (separate|individual|own) state',
            ],
          },
          {
            id: 'correlated',
            label: 'The two outcomes are perfectly correlated',
            patterns: ['correlat', 'always (agree|match|the same)', 'same (outcome|result|value|answer)'],
          },
          {
            id: 'locally-random',
            label: 'Each qubit on its own gives a random 50/50 result',
            patterns: ['random', '50 ?(/|%|-) ?50', 'half the time', 'fair coin', 'equal (chance|probability)'],
          },
          {
            id: 'no-signal',
            label: 'The correlation only shows up after comparing results over a normal channel',
            patterns: [
              'compar(e|ing|ed)',
              'classical (channel|communication|message|signal)',
              'no (message|information|signal)',
              "(can'?t|cannot) (choose|control|pick)",
            ],
          },
        ],
        minConcepts: 3,
        modelAnswer:
          'If each qubit had its own state, the pair would be a product of two single-qubit states, and a product state '
          + 'that can give 00 and 11 would also have to give 01 and 10 sometimes. This state never does, so it cannot be '
          + 'factored into two separate states. The two outcomes are perfectly correlated: they always agree. But each '
          + 'person on their own sees a random 50/50 result, and nobody can choose which outcome they get. The holder of '
          + 'the second qubit sees the same random list whether or not the first qubit was measured. The correlation only '
          + 'appears when the two lists are compared, and comparing them needs an ordinary classical message.',
      },
      {
        type: 'order',
        id: 'eb-q7',
        prompt: 'Put these steps for preparing and checking a Bell pair into the correct order.',
        steps: [
          { id: 'c', text: 'Apply a CX with that qubit as the control: the target flips only in the branch where the control is 1.' },
          { id: 'e', text: 'Measure both qubits many times: every shot reads 00 or 11, never 01 or 10.' },
          { id: 'a', text: 'Both qubits start in |00⟩.' },
          { id: 'd', text: 'The two qubits now share the single state (|00⟩ + |11⟩)/√2.' },
          { id: 'b', text: 'Apply H to the control qubit, so it is in an equal superposition of 0 and 1.' },
        ],
        correctOrder: ['a', 'b', 'c', 'd', 'e'],
        explanation:
          'The Hadamard has to come first. A CX on |00⟩ does nothing, because its control is 0. Once the control is in '
          + 'superposition, the CX copies each branch of the control onto the target, which creates the shared state. '
          + 'The measurement is last because it is how you check the correlation, and it collapses the pair.',
      },
      {
        type: 'numeric',
        id: 'eb-q8',
        prompt:
          'Two qubits are in the state (|00⟩ + |01⟩ + |11⟩)/√3. You measure both. What is the probability that the two '
          + 'bits agree? Give your answer as a decimal to 2 places.',
        expectedAnswer: 0.67,
        tolerance: 0.01,
        state: { numQubits: 2, target: { '00': [1 / Math.sqrt(3), 0], '01': [1 / Math.sqrt(3), 0], 11: [1 / Math.sqrt(3), 0] } },
        hints: [
          'The bits agree on the outcomes 00 and 11. Check which of those appear in the state.',
          'Each amplitude is 1/√3, so each outcome has probability (1/√3)² = 1/3.',
          'Add the probabilities of 00 and 11: 1/3 + 1/3 = 2/3 ≈ 0.67.',
        ],
        explanation:
          'Each of the three outcomes has probability (1/√3)² = 1/3. The bits agree on 00 and 11, so the probability is '
          + '1/3 + 1/3 = 2/3 ≈ 0.67. Adding the amplitudes first (2/√3) and then squaring gives 4/3, which is more than 1: '
          + 'probabilities of different outcomes add, amplitudes of different outcomes do not.',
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
      {
        type: 'code',
        id: 'eb-q9',
        prompt:
          'Complete the program so it prints every outcome that can occur for a Bell pair, sorted and separated by a '
          + 'single space.',
        starterCode:
          'from qiskit import QuantumCircuit\n' +
          'from qiskit.quantum_info import Statevector\n\n' +
          'qc = QuantumCircuit(2)\n' +
          'qc.h(0)\n' +
          'qc.cx(0, 1)\n\n' +
          'state = Statevector.from_instruction(qc)\n' +
          'probs = state.probabilities_dict()\n\n' +
          '# TODO: print the possible outcomes, sorted, separated by spaces\n',
        expectedOutput: '00 11',
        hints: [
          'probs only contains outcomes whose probability is not zero, so its keys are exactly the possible outcomes.',
          "sorted(probs) gives the keys in order, and ' '.join(...) glues a list of strings together with spaces.",
          "print(' '.join(sorted(probs))) is the whole answer.",
        ],
        explanation:
          "print(' '.join(sorted(probs))) prints 00 11. The outcomes 01 and 10 never appear, which is the correlation "
          + 'a Bell pair is built to have.',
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
        type: 'match',
        id: 'gc-q5',
        prompt: 'Match each gate to what it does.',
        left: [
          { id: 'x', label: 'X' },
          { id: 'z', label: 'Z' },
          { id: 'h', label: 'H' },
          { id: 'cx', label: 'CX' },
        ],
        right: [
          { id: 'swap', label: 'Swaps the amplitudes of |0⟩ and |1⟩' },
          { id: 'sign', label: 'Flips the sign of the |1⟩ amplitude and leaves |0⟩ alone' },
          { id: 'super', label: 'Sends |0⟩ to (|0⟩ + |1⟩)/√2 and |1⟩ to (|0⟩ − |1⟩)/√2' },
          { id: 'cond', label: 'Flips a target qubit only when a control qubit is 1' },
        ],
        correctMap: { x: 'swap', z: 'sign', h: 'super', cx: 'cond' },
        explanation:
          'X is the bit flip. Z is the phase flip: it multiplies the |1⟩ amplitude by −1, so on its own it changes no '
          + 'probability. H creates and undoes equal superpositions. CX is the only two-qubit gate here: it applies X to '
          + 'the target when the control is 1. A common mix-up is X with Z, because both are called "flips".',
      },
      {
        type: 'explain',
        id: 'gc-q6',
        prompt:
          'Apply H to |0⟩, and then apply H again, with no measurement in between. The qubit ends in |0⟩ every time, '
          + 'not a random result. Explain why, using amplitudes.',
        concepts: [
          {
            id: 'first-h',
            label: 'The first H makes an equal superposition',
            patterns: ['superposition', '1/√2', 'equal (amplitude|parts|weight)'],
          },
          {
            id: 'signs',
            label: 'The second H gives the |1⟩ parts opposite signs',
            patterns: ['opposite sign', 'minus', 'negative', '−', '(plus|positive) and (minus|negative)'],
          },
          {
            id: 'interference',
            label: 'Amplitudes add or cancel (interference)',
            patterns: ['cancel', 'interfer', 'add up', 'add together', 'reinforce'],
          },
          {
            id: 'no-measurement',
            label: 'Nothing random happens because nothing was measured',
            patterns: ['no measurement', 'not measured', 'never measured', 'without measuring', 'reversible', 'inverse', 'undo(es)?'],
          },
        ],
        minConcepts: 3,
        modelAnswer:
          'The first H turns |0⟩ into the superposition (|0⟩ + |1⟩)/√2. The second H acts on each part separately. '
          + 'The |0⟩ part becomes (|0⟩ + |1⟩)/2 and the |1⟩ part becomes (|0⟩ − |1⟩)/2. Now add them. The two |0⟩ '
          + 'amplitudes are both positive, so they add up to 1. The two |1⟩ amplitudes have opposite signs, so they '
          + 'cancel to 0. This is interference. The result is exactly |0⟩. Nothing random happened, because the qubit was '
          + 'never measured: H is its own inverse, so the second H undoes the first.',
      },
      {
        type: 'order',
        id: 'gc-q7',
        prompt: 'A qubit starts in |0⟩ and goes through the circuit H, then Z, then H. Put the states it passes through in order.',
        steps: [
          { id: 'c', text: 'After Z: (|0⟩ − |1⟩)/√2' },
          { id: 'e', text: 'Measuring now gives 1 every time.' },
          { id: 'a', text: 'Start: |0⟩' },
          { id: 'd', text: 'After the second H: |1⟩' },
          { id: 'b', text: 'After the first H: (|0⟩ + |1⟩)/√2' },
        ],
        correctOrder: ['a', 'b', 'c', 'd', 'e'],
        explanation:
          'Gates act left to right in a circuit diagram, one at a time. H makes |+⟩. Z flips the sign of the |1⟩ '
          + 'amplitude, giving |−⟩, and the probabilities have not changed yet. The second H turns |−⟩ into |1⟩, so the '
          + 'sign change Z made now shows up as a different measurement result. This is why H, Z, H acts exactly like X.',
      },
      {
        type: 'numeric',
        id: 'gc-q8',
        prompt:
          'Three qubits start in |000⟩ and an H gate is applied to each of them. What is the probability of measuring '
          + '101? Give your answer as a decimal to 3 places.',
        expectedAnswer: 0.125,
        tolerance: 0.005,
        state: {
          numQubits: 3,
          target: Object.fromEntries(
            ['000', '001', '010', '011', '100', '101', '110', '111'].map(label => [label, [1 / Math.sqrt(8), 0]]),
          ),
        },
        hints: [
          'Each H gives its qubit a 1/2 chance of reading 0 and a 1/2 chance of reading 1.',
          'The three qubits are independent, so multiply their probabilities.',
          '1/2 × 1/2 × 1/2 = 1/8 = 0.125.',
        ],
        explanation:
          'Three qubits give 2³ = 8 possible outcomes, and the three H gates make them all equally likely. '
          + 'So 101 has probability 1/8 = 0.125. Each amplitude is 1/√8, and (1/√8)² = 1/8 gives the same answer.',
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
      {
        type: 'circuit',
        id: 'gc-q9',
        prompt:
          'Build a circuit that takes |0⟩ to |−⟩ = (|0⟩ − |1⟩)/√2. Its probability chart looks the same as |+⟩, '
          + 'so check the Bloch sphere.',
        numQubits: 1,
        par: 2,
        target: { 0: [R2, 0], 1: [-R2, 0] },
        explanation:
          'Two gates are enough. H then Z works: H makes (|0⟩ + |1⟩)/√2 and Z flips the sign of the |1⟩ amplitude. '
          + 'X then H also works: X makes |1⟩, and H sends |1⟩ to (|0⟩ − |1⟩)/√2. H alone is not enough, because it gives '
          + '|+⟩, which has the same probabilities but the opposite sign.',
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
        hints: [
          'qc.data is a list with one entry for each gate added to the circuit.',
          'len(some_list) gives the number of items in a list.',
          'print(len(qc.data)) is the whole answer. print(qc.size()) also works.',
        ],
        explanation: 'qc.data holds one entry per instruction, so print(len(qc.data)) (or qc.size()) reports 2.',
      },
    ],
  },
]

export function findTest(testId) {
  return TESTS.find(t => t.id === testId) || null
}

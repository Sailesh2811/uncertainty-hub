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
          + 'reveal a value it already had, and what happens to the qubit\'s state the moment you measure it.',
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
          + "weighted by those probabilities, and once it does, the qubit's state collapses to exactly that "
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
          "probs is a dictionary keyed by outcome label, as strings, the label for |1⟩ is the string '1'.",
          "round(x, 2) rounds x to 2 decimal places.",
          "print(round(probs['1'], 2)) is the whole answer.",
        ],
        explanation: "probs['1'] is 0.5, print(round(probs['1'], 2)) is the simplest way to get there.",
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
        explanation: 'The Bell state only has support on |00⟩ and |11⟩. Measuring the first qubit as 1 rules out |00⟩ entirely, leaving |11⟩, so the second qubit is forced to 1.',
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
        prompt: 'Build the anti-correlated pair (|01⟩ + |10⟩)/√2, still maximally entangled, but the two qubits always disagree.',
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
        explanation: "Individually, each qubit in a Bell pair does look like a fair coin, option A is true of both. What's unique to entanglement is the correlation itself: it violates Bell inequalities that any classical shared-randomness scheme must obey.",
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
          { id: 'd', label: 'Never, CX only measures' },
        ],
        correctOptionId: 'b',
        explanation: 'CX applies X to the target conditioned on the control being |1⟩, in superposition, this is exactly what creates entanglement between the two.',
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
  {
    id: 'oracles-search-basics',
    title: 'Oracles & Search',
    level: 'Intermediate',
    summary: 'Deutsch-Jozsa and Grover: what an oracle does, and how interference turns a phase into an answer.',
    questions: [
      {
        type: 'mcq',
        id: 'os-q1',
        prompt: 'An oracle in Grover\'s algorithm marks the answer. What does it actually do to the marked state?',
        options: [
          { id: 'a', label: 'Raises its probability to 1' },
          { id: 'b', label: 'Flips the sign of its amplitude and changes no probability' },
          { id: 'c', label: 'Measures it and reports the result' },
          { id: 'd', label: 'Removes every other state from the register' },
        ],
        correctOptionId: 'b',
        explanation:
          'The oracle multiplies the marked amplitude by −1. Squaring hides the sign, so straight after the oracle every '
          + 'outcome is as likely as before. The diffusion step is what turns that sign into a larger probability.',
      },
      {
        type: 'match',
        id: 'os-q2',
        prompt: 'Match each algorithm to what it gains over the best classical method.',
        left: [
          { id: 'dj', label: 'Deutsch-Jozsa' },
          { id: 'bv', label: 'Bernstein-Vazirani' },
          { id: 'grover', label: 'Grover' },
          { id: 'shor', label: 'Shor' },
        ],
        right: [
          { id: 'const', label: 'Tells constant from balanced in one query, where a certain classical answer needs 2^(n−1) + 1' },
          { id: 'hidden', label: 'Reads a hidden n bit string in one query, where classically it takes n' },
          { id: 'quad', label: 'Finds a marked item in about √N queries instead of about N' },
          { id: 'exp', label: 'Factors integers exponentially faster than any known classical method' },
        ],
        correctMap: { dj: 'const', bv: 'hidden', grover: 'quad', shor: 'exp' },
        explanation:
          'Deutsch-Jozsa and Bernstein-Vazirani each answer with a single query because the whole function is read off '
          + 'one interference pattern. Grover is only quadratically faster, and that is provably the best any quantum '
          + 'search can do. Shor\'s speedup comes from the Fourier transform finding a period.',
      },
      {
        type: 'explain',
        id: 'os-q3',
        prompt:
          'Grover\'s algorithm has an ideal number of iterations. Explain why running more iterations than that makes '
          + 'the answer less likely, not more.',
        concepts: [
          {
            id: 'rotation',
            label: 'Each iteration is a fixed rotation of the state',
            patterns: ['rotat', 'turn(s|ed)? (the state|by)', 'fixed angle'],
          },
          {
            id: 'overshoot',
            label: 'Past the ideal count the state turns beyond the answer',
            patterns: ['overshoot', 'past (the )?(answer|target|marked)', 'beyond', 'too far'],
          },
          {
            id: 'falls',
            label: 'The success probability falls again (it is periodic)',
            patterns: ['(falls|drops|decreases|goes down)', 'periodic', 'oscillat', 'less likely'],
          },
          {
            id: 'sqrt',
            label: 'The ideal count is about (π/4)√N',
            patterns: ['π/4', 'pi/4', '√n', 'sqrt', 'square root'],
          },
        ],
        minConcepts: 3,
        modelAnswer:
          'Each Grover iteration rotates the state by the same fixed angle in the plane spanned by the marked state and '
          + 'the rest. After about (π/4)√N iterations the state points almost exactly at the marked state. Another '
          + 'iteration keeps turning it the same way, so it moves past the answer and the success probability falls '
          + 'again. The probability is periodic in the number of iterations, which is why you stop at the right count.',
      },
      {
        type: 'order',
        id: 'os-q4',
        prompt: 'Put the steps of a Grover search into the correct order.',
        steps: [
          { id: 'c', text: 'Apply the diffusion operator, which reflects every amplitude about their mean.' },
          { id: 'e', text: 'Measure the register.' },
          { id: 'a', text: 'Apply H to every qubit, giving an equal superposition of all N items.' },
          { id: 'd', text: 'Repeat the oracle and diffusion pair about (π/4)√N times.' },
          { id: 'b', text: 'Apply the oracle, which flips the sign of the marked item.' },
        ],
        correctOrder: ['a', 'b', 'c', 'd', 'e'],
        explanation:
          'The search starts from the uniform superposition, and each iteration is oracle then diffusion. The pair is '
          + 'repeated the right number of times before a single measurement at the end.',
      },
      {
        type: 'numeric',
        id: 'os-q5',
        prompt:
          'A Grover search runs over N = 64 items with one marked. To the nearest whole number, how many iterations '
          + 'give the best chance of success? Use (π/4)√N.',
        expectedAnswer: 6,
        tolerance: 0,
        hints: [
          '√64 = 8.',
          'π/4 is about 0.785.',
          '0.785 × 8 ≈ 6.28, which rounds to 6.',
        ],
        explanation:
          '(π/4)√64 = 0.785 × 8 ≈ 6.28, so 6 iterations. A classical search would need about 32 guesses on average.',
      },
      {
        type: 'circuit',
        id: 'os-q6',
        prompt:
          'Build the state Grover\'s oracle leaves behind on two qubits when |11⟩ is marked: the equal superposition '
          + 'with a minus sign on |11⟩, that is (|00⟩ + |01⟩ + |10⟩ − |11⟩)/2.',
        numQubits: 2,
        par: 3,
        target: { '00': [0.5, 0], '01': [0.5, 0], 10: [0.5, 0], 11: [-0.5, 0] },
        explanation:
          'H on both qubits gives the equal superposition, and a CZ flips the sign of |11⟩ only. That CZ is the whole '
          + 'oracle for marking |11⟩. Every outcome is still 25% likely, which is why the diffusion step is needed.',
      },
      {
        type: 'mcq',
        id: 'os-q7',
        prompt: 'Deutsch-Jozsa reads all zeros on its input register. What does that say about the function?',
        options: [
          { id: 'a', label: 'It is constant' },
          { id: 'b', label: 'It is balanced' },
          { id: 'c', label: 'It returns 0 on the input 000' },
          { id: 'd', label: 'Nothing, the run must be repeated' },
        ],
        correctOptionId: 'a',
        explanation:
          'For a constant function every phase is the same, so the final Hadamards send all the amplitude back to 0…0. '
          + 'For a balanced function the amplitude of 0…0 cancels to exactly zero, so all zeros never appears. One run decides.',
      },
      {
        type: 'code',
        id: 'os-q8',
        prompt:
          'The program runs one full Grover iteration on two qubits with |11⟩ marked. Complete it so it prints the '
          + 'probability of measuring 11, rounded to 2 decimal places.',
        starterCode:
          'from qiskit import QuantumCircuit\n' +
          'from qiskit.quantum_info import Statevector\n\n' +
          'qc = QuantumCircuit(2)\n' +
          'qc.h([0, 1])\n' +
          'qc.cz(0, 1)           # oracle: mark |11>\n' +
          'qc.h([0, 1])          # diffusion\n' +
          'qc.x([0, 1])\n' +
          'qc.cz(0, 1)\n' +
          'qc.x([0, 1])\n' +
          'qc.h([0, 1])\n\n' +
          'probs = Statevector.from_instruction(qc).probabilities_dict()\n\n' +
          '# TODO: print the probability of 11, rounded to 2 decimals\n',
        expectedOutput: '1.0',
        hints: [
          "probs is keyed by outcome strings, so the key you want is '11'.",
          'round(x, 2) rounds to 2 decimal places.',
          "print(round(probs['11'], 2)) is the whole answer.",
        ],
        explanation:
          'With N = 4, a single iteration lands exactly on the marked state, so the probability is 1.0. This is the one '
          + 'size where Grover is certain after one step.',
      },
    ],
  },
  {
    id: 'fourier-phase-basics',
    title: 'Fourier Transform & Phase Estimation',
    level: 'Intermediate',
    summary: 'Phases, phase kickback and the QFT: how a quantum computer reads out a phase it cannot measure directly.',
    questions: [
      {
        type: 'mcq',
        id: 'fp-q1',
        prompt: 'What does the quantum Fourier transform do to the state |000⟩?',
        options: [
          { id: 'a', label: 'Leaves it as |000⟩' },
          { id: 'b', label: 'Turns it into an equal superposition of all eight basis states' },
          { id: 'c', label: 'Turns it into |111⟩' },
          { id: 'd', label: 'Measures it' },
        ],
        correctOptionId: 'b',
        explanation:
          'The QFT of |0…0⟩ is the uniform superposition with every phase equal to 1, the same state as H on every qubit. '
          + 'The phases only start to differ for other inputs.',
      },
      {
        type: 'match',
        id: 'fp-q2',
        prompt: 'Match each gate to the factor it multiplies the |1⟩ amplitude by.',
        left: [
          { id: 'z', label: 'Z' },
          { id: 's', label: 'S' },
          { id: 't', label: 'T' },
          { id: 'i', label: 'I' },
        ],
        right: [
          { id: 'minus', label: 'e^(iπ) = −1' },
          { id: 'i', label: 'e^(iπ/2) = i' },
          { id: 'eighth', label: 'e^(iπ/4)' },
          { id: 'one', label: '1' },
        ],
        correctMap: { z: 'minus', s: 'i', t: 'eighth', i: 'one' },
        explanation:
          'Z, S and T are phase gates of π, π/2 and π/4: each leaves |0⟩ alone and turns the |1⟩ amplitude by that angle. '
          + 'S² = Z and T² = S. The QFT is built from controlled versions of exactly this family.',
      },
      {
        type: 'explain',
        id: 'fp-q3',
        prompt:
          'In phase estimation the target register holds an eigenstate of U, yet the phase ends up on the control '
          + 'qubits. Explain how the phase gets there and how it is read out.',
        concepts: [
          {
            id: 'eigen',
            label: 'An eigenstate is unchanged by U except for a phase',
            patterns: ['eigen', 'unchanged', 'only (a|picks up a) phase'],
          },
          {
            id: 'kickback',
            label: 'A controlled U puts that phase on the control (phase kickback)',
            patterns: ['kick', 'onto the control', 'on the control', 'control (qubit )?(picks|gets|takes)'],
          },
          {
            id: 'powers',
            label: 'Controlled powers U, U², U⁴… write the phase in binary',
            patterns: ['power', 'u\\^?2', 'u²', 'doubl', 'binary', 'bits? of the phase'],
          },
          {
            id: 'inverse-qft',
            label: 'The inverse QFT turns those phases into a number you can measure',
            patterns: ['inverse (qft|fourier)', 'qft', 'fourier'],
          },
        ],
        minConcepts: 3,
        modelAnswer:
          'U acting on its eigenstate leaves it unchanged except for a phase e^(2πiφ). When U is controlled by a qubit '
          + 'in superposition, that phase multiplies only the branch where the control is 1, so it becomes a relative '
          + 'phase on the control: this is phase kickback, and the target is left untouched. Using controlled U, U², U⁴ '
          + 'and so on writes successive binary digits of φ onto successive control qubits. The inverse QFT then turns '
          + 'those phases into a basis state, so measuring the controls reads φ as a binary number.',
      },
      {
        type: 'order',
        id: 'fp-q4',
        prompt: 'Put the steps of quantum phase estimation into the correct order.',
        steps: [
          { id: 'd', text: 'Apply the inverse QFT to the counting register.' },
          { id: 'b', text: 'Apply H to every counting qubit.' },
          { id: 'e', text: 'Measure the counting register and read the phase as a binary fraction.' },
          { id: 'a', text: 'Prepare the target register in an eigenstate of U.' },
          { id: 'c', text: 'Apply controlled U^(2^k) from counting qubit k to the target.' },
        ],
        correctOrder: ['a', 'b', 'c', 'd', 'e'],
        explanation:
          'The eigenstate and the counting superposition come first, so the controlled powers have phases to kick back. '
          + 'The inverse QFT converts those phases into a basis state, and only then is anything measured.',
      },
      {
        type: 'numeric',
        id: 'fp-q5',
        prompt:
          'Phase estimation with 3 counting qubits is run on an eigenstate whose phase is φ = 0.375. What integer does '
          + 'the counting register read?',
        expectedAnswer: 3,
        tolerance: 0,
        hints: [
          'With t counting qubits the register reads φ × 2^t.',
          '2^3 = 8.',
          '0.375 × 8 = 3, which is 011 in binary.',
        ],
        explanation:
          'φ × 2³ = 0.375 × 8 = 3, read as 011. Because 0.375 = 3/8 is exactly a 3 bit fraction, the readout is certain. '
          + 'A phase that is not a multiple of 1/8 would spread over neighbouring readings.',
      },
      {
        type: 'circuit',
        id: 'fp-q6',
        prompt:
          'Show phase kickback. Put q1 in |1⟩ and q0 in |+⟩, then use a CZ so that q1 stays |1⟩ and q0 ends in |−⟩. '
          + 'The target state is (|10⟩ − |11⟩)/√2.',
        numQubits: 2,
        par: 3,
        target: { 10: [Math.SQRT1_2, 0], 11: [-Math.SQRT1_2, 0] },
        explanation:
          'X on q1 and H on q0 prepare |1⟩|+⟩, and CZ multiplies the |11⟩ branch by −1. The target |1⟩ is an eigenstate '
          + 'of Z with eigenvalue −1, so it is left as it was, and the −1 lands on the control as a relative phase.',
      },
      {
        type: 'mcq',
        id: 'fp-q7',
        prompt: 'Why does phase estimation need more counting qubits for a more precise answer?',
        options: [
          { id: 'a', label: 'Each counting qubit reads one more binary digit of the phase' },
          { id: 'b', label: 'More qubits make the eigenstate more stable' },
          { id: 'c', label: 'The inverse QFT only works on large registers' },
          { id: 'd', label: 'Extra qubits correct errors in U' },
        ],
        correctOptionId: 'a',
        explanation:
          'With t counting qubits the phase is read as a t bit binary fraction, so precision is 2^(−t). The cost is that '
          + 'the last qubit needs U applied 2^(t−1) times.',
      },
      {
        type: 'code',
        id: 'fp-q8',
        prompt:
          'Complete the program so it prints how many basis states have a non zero probability after the QFT is '
          + 'applied to three qubits in |000⟩.',
        starterCode:
          'from qiskit import QuantumCircuit\n' +
          'from qiskit.circuit.library import QFTGate\n' +
          'from qiskit.quantum_info import Statevector\n\n' +
          'qc = QuantumCircuit(3)\n' +
          'qc.append(QFTGate(3), [0, 1, 2])\n\n' +
          'probs = Statevector.from_instruction(qc).probabilities_dict()\n\n' +
          '# TODO: print the number of outcomes in probs\n',
        expectedOutput: '8',
        hints: [
          'probabilities_dict only lists outcomes whose probability is not zero.',
          'len(...) counts the entries of a dictionary.',
          'print(len(probs)) is the whole answer.',
        ],
        explanation:
          'The QFT of |000⟩ is the uniform superposition, so all 2³ = 8 outcomes appear, each with probability 1/8.',
      },
    ],
  },
  {
    id: 'protocols-basics',
    title: 'Teleportation & Superdense Coding',
    level: 'Intermediate',
    summary: 'Two protocols that trade entanglement and classical bits, and why neither one beats the speed of light.',
    questions: [
      {
        type: 'mcq',
        id: 'pr-q1',
        prompt: 'How many classical bits must Alice send to Bob to teleport one qubit?',
        options: [
          { id: 'a', label: 'None, the entanglement carries everything' },
          { id: 'b', label: 'One' },
          { id: 'c', label: 'Two' },
          { id: 'd', label: 'As many as it takes to describe α and β' },
        ],
        correctOptionId: 'c',
        explanation:
          'Alice\'s Bell measurement has four outcomes, so two bits. Bob needs them to pick which of I, X, Z or ZX to '
          + 'apply. Without them his qubit is a 50/50 mixture that carries no information.',
      },
      {
        type: 'match',
        id: 'pr-q2',
        prompt:
          'In superdense coding Alice and Bob share (|00⟩ + |11⟩)/√2. Match the gate Alice applies to her qubit to the '
          + 'Bell state that results (up to an overall sign).',
        left: [
          { id: 'i', label: 'I' },
          { id: 'x', label: 'X' },
          { id: 'z', label: 'Z' },
          { id: 'zx', label: 'Z, then X' },
        ],
        right: [
          { id: 'phip', label: '(|00⟩ + |11⟩)/√2' },
          { id: 'psip', label: '(|01⟩ + |10⟩)/√2' },
          { id: 'phim', label: '(|00⟩ − |11⟩)/√2' },
          { id: 'psim', label: '(|01⟩ − |10⟩)/√2' },
        ],
        correctMap: { i: 'phip', x: 'psip', z: 'phim', zx: 'psim' },
        explanation:
          'X flips Alice\'s bit, turning agreement into disagreement. Z puts a minus sign on the branch where her bit is '
          + '1. Both together do both. The four results are orthogonal, so Bob can tell them apart perfectly: two bits '
          + 'from one qubit sent.',
      },
      {
        type: 'explain',
        id: 'pr-q3',
        prompt:
          'Teleportation moves an unknown state from Alice to Bob. Explain why this does not copy the state and does '
          + 'not send anything faster than light.',
        concepts: [
          {
            id: 'destroyed',
            label: 'Alice\'s measurement destroys her copy',
            patterns: ['destroy', 'no longer has', 'collapse', 'lost', 'gone'],
          },
          {
            id: 'no-clone',
            label: 'So there is never more than one copy (no cloning)',
            patterns: ['clon', 'one copy', 'only one', 'never two'],
          },
          {
            id: 'bits-needed',
            label: 'Bob needs two classical bits, which travel no faster than light',
            patterns: ['classical', 'two bits', '2 bits', 'speed of light', 'phone', 'message'],
          },
          {
            id: 'random-before',
            label: 'Before the bits arrive Bob\'s qubit is random',
            patterns: ['random', '50 ?(/|%) ?50', 'mixture', 'no information', 'tells him nothing'],
          },
        ],
        minConcepts: 3,
        modelAnswer:
          'Alice measures her qubit together with her half of the Bell pair, and that measurement destroys her copy of '
          + 'the state, so there is only ever one copy and the no cloning rule is never broken. Bob\'s qubit is not yet '
          + 'the state: until he hears the result it is a random 50/50 mixture that tells him nothing. Alice has to send '
          + 'two classical bits, and an ordinary message travels no faster than light, so the protocol does not either.',
      },
      {
        type: 'order',
        id: 'pr-q4',
        prompt: 'Put the steps of quantum teleportation into the correct order.',
        steps: [
          { id: 'd', text: 'Alice measures both of her qubits.' },
          { id: 'a', text: 'Alice and Bob share a Bell pair, one qubit each.' },
          { id: 'f', text: 'Bob applies X and Z corrections chosen by the two bits.' },
          { id: 'c', text: 'Alice applies H to the qubit carrying the state.' },
          { id: 'e', text: 'Alice sends the two measured bits to Bob.' },
          { id: 'b', text: 'Alice applies a CX from the qubit carrying the state to her half of the pair.' },
        ],
        correctOrder: ['a', 'b', 'c', 'd', 'e', 'f'],
        explanation:
          'CX then H rotates the Bell basis onto the computational basis, so Alice\'s ordinary measurement is a Bell '
          + 'measurement. Her two bits say which correction leaves Bob holding the original state.',
      },
      {
        type: 'numeric',
        id: 'pr-q5',
        prompt:
          'Alice teleports |0⟩ and has measured, but her bits have not reached Bob yet. Bob measures his qubit now. '
          + 'What is the probability he reads 0?',
        expectedAnswer: 0.5,
        tolerance: 0.01,
        hints: [
          'Bob does not know which of the four outcomes Alice got.',
          'Averaged over those four outcomes, his qubit is |0⟩ or |1⟩ equally often.',
          'So the answer is 0.5, whatever state was teleported.',
        ],
        explanation:
          'Averaged over Alice\'s four equally likely outcomes, Bob holds a completely mixed qubit, so 0 comes up half '
          + 'the time whatever was sent. That is exactly why no information arrives before the classical bits do.',
      },
      {
        type: 'circuit',
        id: 'pr-q6',
        prompt: 'Build the singlet Bell state (|01⟩ − |10⟩)/√2 from |00⟩.',
        numQubits: 2,
        par: 4,
        target: { '01': [Math.SQRT1_2, 0], 10: [-Math.SQRT1_2, 0] },
        explanation:
          'One route: H on q0 then Z on q0 gives (|0⟩ − |1⟩)/√2 on q0, X on q1 sets it to 1, and a CX from q0 to q1 '
          + 'makes the two bits disagree in both branches. The overall sign the circuit leaves is unobservable, so it '
          + 'is not graded.',
      },
      {
        type: 'mcq',
        id: 'pr-q7',
        prompt: 'Superdense coding sends two classical bits by transmitting one qubit. What resource makes that possible?',
        options: [
          { id: 'a', label: 'A Bell pair shared before the message is chosen' },
          { id: 'b', label: 'A qubit that stores two bits on its own' },
          { id: 'c', label: 'A faster than light channel' },
          { id: 'd', label: 'Measuring the qubit twice' },
        ],
        correctOptionId: 'a',
        explanation:
          'One qubit on its own can carry at most one bit (Holevo\'s bound). The second bit comes from the entanglement '
          + 'shared beforehand, and Bob needs both halves of the pair to read it.',
      },
      {
        type: 'code',
        id: 'pr-q8',
        prompt:
          'Alice encodes a message by applying Z and then X to her half of a Bell pair, and Bob decodes with CX then H. '
          + 'Complete the program so it prints the two bit message Bob reads, which is the most likely outcome.',
        starterCode:
          'from qiskit import QuantumCircuit\n' +
          'from qiskit.quantum_info import Statevector\n\n' +
          'qc = QuantumCircuit(2)\n' +
          'qc.h(0)\n' +
          'qc.cx(0, 1)      # shared Bell pair\n' +
          'qc.z(0)\n' +
          'qc.x(0)          # Alice encodes\n' +
          'qc.cx(0, 1)\n' +
          'qc.h(0)          # Bob decodes\n\n' +
          'probs = Statevector.from_instruction(qc).probabilities_dict()\n\n' +
          '# TODO: print the most likely outcome\n',
        expectedOutput: '11',
        hints: [
          'Rounding can leave tiny probabilities such as 1e-34 on other outcomes, so pick the largest, not the first.',
          'max(probs, key=probs.get) returns the key with the largest value.',
          'print(max(probs, key=probs.get)) is the whole answer.',
        ],
        explanation:
          'Z then X turns the pair into (|01⟩ − |10⟩)/√2, and Bob\'s CX and H map that Bell state onto |11⟩, so he reads '
          + 'the message 11 with certainty.',
      },
    ],
  },
  {
    id: 'error-correction-basics',
    title: 'Noise & Error Correction',
    level: 'Intermediate',
    summary: 'What noise does to a qubit, and how a code finds an error without ever looking at the data.',
    questions: [
      {
        type: 'mcq',
        id: 'ec-q1',
        prompt: 'Why can a quantum code not simply keep three copies of a qubit and take a majority vote?',
        options: [
          { id: 'a', label: 'Three qubits are too expensive' },
          { id: 'b', label: 'An unknown state cannot be copied, and reading copies to vote would destroy it' },
          { id: 'c', label: 'Majority votes only work on even numbers of copies' },
          { id: 'd', label: 'Qubits never suffer bit flips' },
        ],
        correctOptionId: 'b',
        explanation:
          'The no cloning theorem forbids copying an unknown state. The bit flip code spreads it instead, into '
          + 'α|000⟩ + β|111⟩, and checks parities rather than reading any qubit.',
      },
      {
        type: 'match',
        id: 'ec-q2',
        prompt: 'Match each kind of noise to what it does.',
        left: [
          { id: 't1', label: 'T1 relaxation' },
          { id: 't2', label: 'T2 dephasing' },
          { id: 'readout', label: 'Readout error' },
          { id: 'depol', label: 'Depolarizing noise' },
        ],
        right: [
          { id: 'decay', label: 'The qubit loses energy and falls from |1⟩ towards |0⟩' },
          { id: 'phase', label: 'The relative phase between |0⟩ and |1⟩ is scrambled' },
          { id: 'bit', label: 'The state was fine, but the wrong bit is reported' },
          { id: 'pauli', label: 'An X, Y or Z error strikes at random with equal chance' },
        ],
        correctMap: { t1: 'decay', t2: 'phase', readout: 'bit', depol: 'pauli' },
        explanation:
          'T1 is energy loss and T2 is loss of phase, and T2 can never exceed 2 × T1 because energy loss scrambles phase '
          + 'too. Readout error happens only at the end. Depolarizing noise is the simple model that treats all three '
          + 'Pauli errors alike.',
      },
      {
        type: 'explain',
        id: 'ec-q3',
        prompt:
          'The bit flip code measures two ancilla qubits to find an error. Explain why that measurement does not destroy '
          + 'the encoded state α|000⟩ + β|111⟩.',
        concepts: [
          {
            id: 'parity',
            label: 'The ancillas measure parities: whether pairs of qubits agree',
            patterns: ['parit', 'agree', 'same value', 'compare'],
          },
          {
            id: 'no-alpha',
            label: 'Parity is the same in both branches, so it reveals nothing about α or β',
            patterns: ['α', 'alpha', 'β', 'beta', 'both branches', 'same for'],
          },
          {
            id: 'ancilla',
            label: 'Only the ancillas are measured, never the data qubits',
            patterns: ['ancilla', 'helper', 'never (measure|read)', 'not measured', 'data qubits? (are|is) not'],
          },
          {
            id: 'locates',
            label: 'The syndrome names which qubit flipped, so it can be undone',
            patterns: ['syndrome', 'which qubit', 'locat', 'undo', 'correct'],
          },
        ],
        minConcepts: 3,
        modelAnswer:
          'The two ancillas record parities: whether qubits 0 and 1 agree, and whether qubits 1 and 2 agree. In α|000⟩ '
          + 'and in β|111⟩ the answer is the same, so the result says nothing about α or β and the superposition survives. '
          + 'Only the ancillas are measured; the data qubits are never read. If one data qubit flipped, the syndrome '
          + 'names which one, and an X on it undoes the error.',
      },
      {
        type: 'order',
        id: 'ec-q4',
        prompt: 'Put one round of the three qubit bit flip code into the correct order.',
        steps: [
          { id: 'c', text: 'Use two ancillas to measure the parities of qubits 0 and 1, and of qubits 1 and 2.' },
          { id: 'a', text: 'Encode α|0⟩ + β|1⟩ as α|000⟩ + β|111⟩ with two CX gates.' },
          { id: 'e', text: 'The register is back to α|000⟩ + β|111⟩.' },
          { id: 'b', text: 'Noise flips one of the three data qubits.' },
          { id: 'd', text: 'Apply X to the qubit the syndrome points at.' },
        ],
        correctOrder: ['a', 'b', 'c', 'd', 'e'],
        explanation:
          'Encoding comes first, so the error lands on a protected state. The syndrome is read from ancillas, and the '
          + 'correction is chosen from it, so the data qubits are never measured.',
      },
      {
        type: 'numeric',
        id: 'ec-q5',
        prompt:
          'Each of the three qubits in a bit flip code flips independently with probability p = 0.1. The code fails '
          + 'when two or more flip. What is the probability of failure? Give 3 decimal places.',
        expectedAnswer: 0.028,
        tolerance: 0.0005,
        hints: [
          'Exactly two flips: 3 ways, each with probability p²(1 − p).',
          'All three flip: p³.',
          '3 × 0.01 × 0.9 + 0.001 = 0.028.',
        ],
        explanation:
          '3p²(1 − p) + p³ = 0.027 + 0.001 = 0.028, down from 0.1 for a bare qubit. The gain holds only while p is small '
          + 'and only against bit flips: a phase flip goes straight through this code.',
      },
      {
        type: 'circuit',
        id: 'ec-q6',
        prompt:
          'Encode the logical state |−⟩ in the bit flip code: build (|000⟩ − |111⟩)/√2 from |000⟩.',
        numQubits: 3,
        par: 4,
        target: { '000': [Math.SQRT1_2, 0], 111: [-Math.SQRT1_2, 0] },
        explanation:
          'Prepare |−⟩ on q0 with H then Z (or X then H), then CX from q0 to q1 and from q0 to q2. The encoder copies '
          + 'basis values, not the state: it gives (|000⟩ − |111⟩)/√2, not three copies of |−⟩.',
      },
      {
        type: 'mcq',
        id: 'ec-q7',
        prompt: 'A phase flip (Z) lands on one qubit of the three qubit bit flip code. What happens?',
        options: [
          { id: 'a', label: 'The syndrome finds it and it is corrected' },
          { id: 'b', label: 'The syndrome reads no error, and the logical state is damaged' },
          { id: 'c', label: 'Nothing, because Z changes no probabilities' },
          { id: 'd', label: 'All three qubits flip' },
        ],
        correctOptionId: 'b',
        explanation:
          'Z does not change any bit, so every parity still agrees and the code reports no error. But it turns '
          + 'α|000⟩ + β|111⟩ into α|000⟩ − β|111⟩, a different logical state. Catching both needs a code like Shor\'s.',
      },
      {
        type: 'code',
        id: 'ec-q8',
        prompt:
          'After an error the three data bits read as data = [0, 1, 0]. Complete the program so it prints the syndrome: '
          + 'the parity of bits 0 and 1, then the parity of bits 1 and 2, separated by a space.',
        starterCode:
          'data = [0, 1, 0]\n\n' +
          '# Parity is 1 when the two bits differ (use ^ for XOR)\n' +
          '# TODO: print the two parities separated by a space\n',
        expectedOutput: '1 1',
        hints: [
          'data[0] ^ data[1] is 1 when the two bits differ.',
          'print(a, b) prints two values separated by a space.',
          'print(data[0] ^ data[1], data[1] ^ data[2]) is the whole answer.',
        ],
        explanation:
          'Both parities are 1, and the only qubit in both pairs is qubit 1, so the syndrome 1 1 points at qubit 1. '
          + 'On hardware the same parities are read from ancillas without looking at the data.',
      },
    ],
  },
  {
    id: 'hardware-basics',
    title: 'Qubit Hardware',
    level: 'Hardware',
    summary: 'What physical qubits are made of, why they live so cold, and how to compare one platform with another.',
    questions: [
      {
        type: 'mcq',
        id: 'hw-q1',
        prompt: 'Why can a plain LC circuit not be used as a qubit?',
        options: [
          { id: 'a', label: 'It does not oscillate at microwave frequencies' },
          { id: 'b', label: 'Its levels are evenly spaced, so a pulse that drives 0 to 1 also drives 1 to 2' },
          { id: 'c', label: 'It loses its energy instantly' },
          { id: 'd', label: 'It has only one energy level' },
        ],
        correctOptionId: 'b',
        explanation:
          'A harmonic oscillator has equal spacing, so there is no way to address just two levels. The Josephson junction '
          + 'adds a nonlinear inductance that makes the spacing uneven (anharmonicity), which is what makes a transmon.',
      },
      {
        type: 'match',
        id: 'hw-q2',
        prompt: 'Match each platform to the trait it is known for.',
        left: [
          { id: 'sc', label: 'Superconducting transmons' },
          { id: 'ion', label: 'Trapped ions' },
          { id: 'atom', label: 'Neutral atoms' },
          { id: 'nv', label: 'NV centres in diamond' },
        ],
        right: [
          { id: 'fast', label: 'Gates of tens of nanoseconds, inside a dilution refrigerator' },
          { id: 'long', label: 'Long coherence and all to all gates, but slow ones' },
          { id: 'tweezer', label: 'Large arrays held and moved by optical tweezers, entangled through Rydberg states' },
          { id: 'sensor', label: 'A spin that keeps its state at room temperature, used for sensing' },
        ],
        correctMap: { sc: 'fast', ion: 'long', atom: 'tweezer', nv: 'sensor' },
        explanation:
          'Each platform buys one strength with a weakness: speed against coherence, scale against gate fidelity. NV '
          + 'centres are the odd one out, the leading sensor rather than a route to large computers.',
      },
      {
        type: 'explain',
        id: 'hw-q3',
        prompt:
          'Platform A has a coherence time ten times longer than platform B. Explain why that alone does not tell you '
          + 'A is the better computer.',
        concepts: [
          {
            id: 'gate-speed',
            label: 'Gate speed matters as much as coherence',
            patterns: ['gate (speed|time|duration)', 'fast(er)? gates?', 'slow(er)? gates?', 'how long (a|each) gate'],
          },
          {
            id: 'ratio',
            label: 'The figure that counts is gates per coherence time',
            patterns: ['ratio', 'how many gates', 'gates per', 'number of (operations|gates)', 'fit (in|inside)'],
          },
          {
            id: 'fidelity',
            label: 'Gate errors (fidelity) also limit the circuit',
            patterns: ['fidelit', 'gate error', 'error rate'],
          },
          {
            id: 'connectivity',
            label: 'Connectivity and scale change how many gates a circuit needs',
            patterns: ['connectiv', 'neighbou?r', 'swap', 'number of qubits', 'scale'],
          },
        ],
        minConcepts: 2,
        modelAnswer:
          'Coherence time only says how long the qubit keeps its state. What limits a computation is how many gates fit '
          + 'inside that time, so gate speed counts just as much: if A\'s gates are a hundred times slower, B fits more '
          + 'gates per coherence time. Gate fidelity matters too, since each gate adds its own error, and connectivity '
          + 'decides how many extra SWAP gates a circuit needs.',
      },
      {
        type: 'order',
        id: 'hw-q4',
        prompt: 'Put the readout chain of a superconducting qubit in order, from the chip up to the computer.',
        steps: [
          { id: 'c', text: 'A HEMT amplifier on the 4 K plate' },
          { id: 'a', text: 'The readout resonator, whose frequency depends on the qubit\'s state' },
          { id: 'e', text: 'Digitizer and classical electronics' },
          { id: 'b', text: 'A quantum limited parametric amplifier at millikelvin' },
          { id: 'd', text: 'Room temperature amplifiers' },
        ],
        correctOrder: ['a', 'b', 'c', 'd', 'e'],
        explanation:
          'The first amplifier sets the noise of the whole chain, because its noise is amplified by every stage after '
          + 'it. That is why the quietest amplifier sits coldest and closest to the chip.',
      },
      {
        type: 'numeric',
        id: 'hw-q5',
        prompt:
          'A transmon\'s T1 is limited by three independent loss channels with limits of 400 µs, 400 µs and 200 µs. '
          + 'What is its T1?',
        expectedAnswer: 100,
        tolerance: 1,
        unit: 'µs',
        hints: [
          'Decay rates add, not times. A rate is 1/T.',
          '1/400 + 1/400 + 1/200 = 4/400.',
          '1/T1 = 1/100, so T1 = 100 µs.',
        ],
        explanation:
          'Rates add: 1/400 + 1/400 + 1/200 = 1/100, so T1 = 100 µs, shorter than any single limit. The worst channel '
          + 'dominates, which is where engineering effort goes first.',
      },
      {
        type: 'mcq',
        id: 'hw-q6',
        prompt: 'Why does a superconducting qubit sit at about 15 mK rather than at 4 K?',
        options: [
          { id: 'a', label: 'Aluminium only superconducts below 15 mK' },
          { id: 'b', label: 'At 4 K the environment holds many thermal photons at the qubit\'s frequency, which excite it' },
          { id: 'c', label: 'Colder qubits have faster gates' },
          { id: 'd', label: 'Liquid helium is too expensive' },
        ],
        correctOptionId: 'b',
        explanation:
          'A 5 GHz photon carries about 0.24 K of energy. At 4 K there are many such photons in each mode, so the qubit '
          + 'would sit in a thermal mixture. At 15 mK there are almost none.',
      },
      {
        type: 'code',
        id: 'hw-q7',
        prompt:
          'A resonant pulse drives a qubit with Rabi frequency Ω = 40 MHz. An X gate is a π rotation, which takes '
          + 't = 1 / (2Ω). Complete the program so it prints the gate time in nanoseconds, rounded to 1 decimal place.',
        starterCode:
          'omega = 40e6   # Rabi frequency in Hz\n\n' +
          '# TODO: print the X gate time in ns, rounded to 1 decimal\n',
        expectedOutput: '12.5',
        hints: [
          '1 / (2 * omega) is the time in seconds.',
          'Multiply by 1e9 to get nanoseconds.',
          'print(round(1 / (2 * omega) * 1e9, 1)) is the whole answer.',
        ],
        explanation:
          '1 / (2 × 40 MHz) = 12.5 ns. A stronger drive would be faster, but its wider bandwidth starts to reach the '
          + '1 to 2 transition, which is the leakage a transmon\'s small anharmonicity invites.',
      },
    ],
  },
  {
    id: 'variational-basics',
    title: 'Variational Algorithms',
    level: 'Advanced',
    summary: 'VQE and QAOA: a short circuit on the quantum side, an optimiser on the classical side, and what each one is for.',
    questions: [
      {
        type: 'mcq',
        id: 'va-q1',
        prompt: 'Why is the energy VQE measures always at or above the true ground state energy?',
        options: [
          { id: 'a', label: 'Because measurements are noisy' },
          { id: 'b', label: 'Any state is a mix of eigenstates, and its average energy cannot be below the lowest one' },
          { id: 'c', label: 'Because the optimiser starts high' },
          { id: 'd', label: 'It is not; VQE can go below the ground state' },
        ],
        correctOptionId: 'b',
        explanation:
          'This is the variational principle. The measured energy is a weighted average of eigenvalues, and an average '
          + 'is never below its smallest term. (With shot noise a single estimate can dip below; the true value cannot.)',
      },
      {
        type: 'match',
        id: 'va-q2',
        prompt: 'Match each part of VQE to its job.',
        left: [
          { id: 'ansatz', label: 'Ansatz' },
          { id: 'optimizer', label: 'Classical optimiser' },
          { id: 'terms', label: 'Pauli terms of the Hamiltonian' },
          { id: 'shots', label: 'Shots' },
        ],
        right: [
          { id: 'circuit', label: 'A parametrised circuit that prepares trial states' },
          { id: 'update', label: 'Chooses the next parameters from the energies measured so far' },
          { id: 'measure', label: 'Measured separately and summed to estimate the energy' },
          { id: 'noise', label: 'Repetitions whose number sets the statistical error of each estimate' },
        ],
        correctMap: { ansatz: 'circuit', optimizer: 'update', terms: 'measure', shots: 'noise' },
        explanation:
          'The quantum computer only prepares states and measures Pauli strings. Everything that decides where to go '
          + 'next runs classically, and the shot count trades time for precision on every evaluation.',
      },
      {
        type: 'explain',
        id: 'va-q3',
        prompt:
          'QAOA has a depth p. Explain what one layer contains, and what increasing p buys and costs.',
        concepts: [
          {
            id: 'cost',
            label: 'Each layer applies the cost Hamiltonian, which phases good answers',
            patterns: ['cost (hamiltonian|layer|unitary|operator)', 'phase separat', 'phases? (the )?(good|cut|solution)'],
          },
          {
            id: 'mixer',
            label: 'and a mixer, which moves amplitude between candidates',
            patterns: ['mixer', 'mixing', 'rx', 'x rotation'],
          },
          {
            id: 'better',
            label: 'More layers can approximate the best answer more closely',
            patterns: ['better (approximation|answer|solution)', 'closer', 'approach', 'more accurate', 'adiabatic'],
          },
          {
            id: 'deeper',
            label: 'But the circuit is deeper and there are more parameters to optimise',
            patterns: ['deeper', 'more (gates|noise|parameters)', 'harder to optimi', 'longer circuit'],
          },
        ],
        minConcepts: 3,
        modelAnswer:
          'One QAOA layer applies the cost Hamiltonian for an angle γ, which puts a phase on each candidate according to '
          + 'how good it is, then a mixer for an angle β, a layer of X rotations that moves amplitude between candidates. '
          + 'With more layers the state can get closer to the best answer, and as p grows without limit it approaches '
          + 'the adiabatic path. The cost is a deeper circuit, which collects more noise, and twice as many parameters '
          + 'per layer, which makes the classical optimisation harder.',
      },
      {
        type: 'order',
        id: 'va-q4',
        prompt: 'Put one turn of the VQE loop into the correct order.',
        steps: [
          { id: 'c', text: 'Measure each Pauli term of the Hamiltonian over many shots.' },
          { id: 'e', text: 'The optimiser picks new parameters, and the loop repeats until the energy stops falling.' },
          { id: 'a', text: 'Choose an ansatz and starting parameters.' },
          { id: 'd', text: 'Combine the term averages into one energy estimate.' },
          { id: 'b', text: 'Prepare the trial state on the quantum computer.' },
        ],
        correctOrder: ['a', 'b', 'c', 'd', 'e'],
        explanation:
          'Each energy evaluation is a full prepare and measure cycle per term, and the optimiser only ever sees the '
          + 'combined number. That is why VQE needs so many circuit runs.',
      },
      {
        type: 'numeric',
        id: 'va-q5',
        prompt: 'A qubit is prepared as RY(θ)|0⟩ with θ = π/3. What is the expectation value ⟨Z⟩?',
        expectedAnswer: 0.5,
        tolerance: 0.01,
        hints: [
          'RY(θ)|0⟩ = cos(θ/2)|0⟩ + sin(θ/2)|1⟩.',
          '⟨Z⟩ = P(0) − P(1) = cos²(θ/2) − sin²(θ/2) = cos θ.',
          'cos(π/3) = 0.5.',
        ],
        explanation:
          '⟨Z⟩ = P(0) − P(1) = cos θ = 0.5: the qubit reads 0 three times in four. An ansatz energy is a sum of exactly '
          + 'such averages.',
      },
      {
        type: 'circuit',
        id: 'va-q6',
        prompt:
          'QAOA starts every candidate answer with the same amplitude. Build that starting state on three qubits: the '
          + 'equal superposition of all eight bit strings.',
        numQubits: 3,
        par: 3,
        target: Object.fromEntries(
          ['000', '001', '010', '011', '100', '101', '110', '111'].map(label => [label, [1 / Math.sqrt(8), 0]]),
        ),
        explanation:
          'H on each qubit. It is the ground state of the standard X mixer, which is why QAOA, like adiabatic '
          + 'computation, begins there.',
      },
      {
        type: 'mcq',
        id: 'va-q7',
        prompt: 'In MaxCut QAOA, a ZZ term on an edge contributes −1 when that edge is cut. When is an edge cut?',
        options: [
          { id: 'a', label: 'When its two vertices are on the same side' },
          { id: 'b', label: 'When its two vertices are on opposite sides, so their bits differ' },
          { id: 'c', label: 'When both bits are 1' },
          { id: 'd', label: 'When both bits are 0' },
        ],
        correctOptionId: 'b',
        explanation:
          'Z gives +1 for 0 and −1 for 1, so ZZ is −1 exactly when the two bits differ, which is when the edge crosses '
          + 'the cut. Minimising the sum of ZZ terms maximises the cut.',
      },
      {
        type: 'code',
        id: 'va-q8',
        prompt:
          'Complete the program so it prints the expectation value ⟨ZZ⟩ for a Bell pair, rounded to 2 decimal places.',
        starterCode:
          'from qiskit import QuantumCircuit\n' +
          'from qiskit.quantum_info import SparsePauliOp, Statevector\n\n' +
          'qc = QuantumCircuit(2)\n' +
          'qc.h(0)\n' +
          'qc.cx(0, 1)\n\n' +
          'state = Statevector.from_instruction(qc)\n' +
          'zz = SparsePauliOp("ZZ")\n\n' +
          '# TODO: print the expectation value of zz, rounded to 2 decimals\n',
        expectedOutput: '1.0',
        hints: [
          'state.expectation_value(zz) returns a complex number.',
          'Take its .real part before rounding.',
          'print(round(state.expectation_value(zz).real, 2)) is the whole answer.',
        ],
        explanation:
          'The Bell pair only contains 00 and 11, where the bits agree, so ZZ is +1 on every shot and ⟨ZZ⟩ = 1.0. In '
          + 'MaxCut terms, this edge is never cut.',
      },
    ],
  },
]

export function findTest(testId) {
  return TESTS.find(t => t.id === testId) || null
}

import { Link } from 'react-router-dom'
import { ABORT_QBER, interceptError, maxHiddenFraction, secretFraction } from '../../../lib/quantum/qkdAttacks'
import Choice from '../player/Choice'
import { BeEve, CatchCurve, ErrorRate, NoiseBudget, SecretShare } from './EveLeavesFingerprintsWidgets'

// Q-Path, the cryptography track, chapter 2: Eve leaves fingerprints. For a
// reader who has made a BB84 key in chapter 1. The arc: the reader plays the
// eavesdropper on eight qubits and sees Bob's errors appear wherever her
// question was wrong; reading every qubit leaves a quarter of the kept bits
// wrong, and the share grows with how much she reads; each compared bit lets
// her through three times in four, so seventeen of them catch her 99 times
// in 100; an error rate is a budget, because error correction and key
// shortening (privacy amplification) leave 1 − 2h(Q) of the key secret up to
// about 11%; she cannot dodge this by copying (chapter 12); and a fibre's own
// noise is room she could hide in, which the shortening already pays for.
//
// The maths is lib/quantum/bb84.js and lib/quantum/qkdAttacks.js.

const pct = (v) => `${Math.round(v * 100)}%`

export const STEPS = [
  {
    id: 'be-eve',
    title: 'Be the eavesdropper',
    body: (
      <p>
        You are Eve. Each qubit passes through your hands on its way to Bob. You do not know Alice's question, so
        you pick one, read the qubit, and send on a fresh qubit carrying what you read. These eight are qubits Alice
        and Bob will keep.
      </p>
    ),
    task: 'Intercept all eight qubits',
    render: ({ complete }) => <BeEve complete={complete} />,
    after: (
      <p>
        Where you guessed Alice's question, you read her bit and Bob never knew. Where you guessed wrong, you read a
        coin and sent on the wrong kind of state, and Bob read a coin too. Some of those coins came out wrong: those
        are your fingerprints.
      </p>
    ),
  },
  {
    id: 'quarter',
    title: 'How many fingerprints',
    body: <p>Follow one kept qubit through your hands.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Eve reads every qubit. What share of the kept bits does Bob read wrong?"
        options={['None', 'A quarter', 'A half', 'All of them']}
        answer={1}
        hint="She guesses Alice's question wrong half the time. When she does, Bob's answer is a coin."
        why={`Half the time her question is wrong, and then Bob's answer is a coin that is wrong half the time: a half of a half, ${pct(interceptError(1))}. She cannot make this smaller by being careful, because she cannot know the question in time.`}
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'rate',
    title: 'The more she reads, the more it shows',
    body: (
      <p>
        Send 200 qubits with Eve reading some share of them, then count how many kept bits came out wrong. The
        line is the prediction: a quarter of the share she reads.
      </p>
    ),
    task: 'Let Eve read every qubit',
    render: ({ complete }) => <ErrorRate complete={complete} />,
    after: (
      <p>
        The count follows the line, give or take the wobble of a hundred coin tosses. Reading a tenth of the qubits
        costs her a fortieth in errors. Reading all of them costs a quarter. There is no quiet way to read.
      </p>
    ),
  },
  {
    id: 'catch',
    title: 'How many bits to compare',
    body: (
      <p>
        Alice and Bob spot Eve by comparing kept bits in public. If she read every qubit, each compared bit still
        agrees three times in four. Find how many to compare so that she slips through less than one time in a
        hundred.
      </p>
    ),
    task: 'Compare enough bits',
    render: ({ complete }) => <CatchCurve complete={complete} />,
    after: (
      <p>
        Three quarters, multiplied by itself seventeen times, is under one per cent. A few dozen compared bits make
        a full attack all but certain to show. The key costs those bits, and that is all it costs.
      </p>
    ),
  },
  {
    id: 'budget',
    title: 'A small error rate',
    body: (
      <p>
        Real lines are never perfect, so the check never reads exactly zero. Say it reads 6% of the compared bits
        wrong.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="The check reads 6% wrong. What do Alice and Bob do?"
        options={[
          'Throw the key away: any error means Eve',
          'Keep the key exactly as it is',
          'Fix the errors, then shorten the key so that what Eve might know is squeezed out',
        ]}
        answer={2}
        hint="An error rate tells them how much Eve could know at most. Is there a way to pay for that and keep going?"
        why={`Errors are a budget. They correct the wrong bits with public parity checks, then hash the key down to a shorter one that Eve knows nothing about. At 6% about ${pct(secretFraction(0.06))} of the kept bits survive as secret key.`}
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'secret',
    title: 'Where the budget runs out',
    body: (
      <p>
        Fixing errors costs some bits, and shortening the key costs as many again. The more errors, the more it
        costs. Slide the error rate and watch how much of the key is left.
      </p>
    ),
    task: 'Try both sides of the line',
    render: ({ complete }) => <SecretShare complete={complete} />,
    after: (
      <p>
        At 5% wrong, {pct(secretFraction(0.05))} of the key is still secret. At 10%, only {pct(secretFraction(0.1))}.
        Past about {Math.round(ABORT_QBER * 100)}% nothing is left, so that is where Alice and Bob stop and start over.
      </p>
    ),
  },
  {
    id: 'copy',
    title: 'Why not just copy it',
    body: <p>Eve's trouble is that reading a qubit changes it. She might try something cleverer.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Why can Eve not copy each qubit, send the original on untouched, and read her copy later once the questions are announced?"
        options={[
          'Copying is allowed but too slow',
          'No set of gates copies an unknown qubit, as chapter 12 showed',
          'The qubits are encrypted',
        ]}
        answer={1}
        hint="Unit 3 tried to build a copier out of any gates you liked. How did it go?"
        why="A copier that works for both up-or-down states breaks the front-or-back states, and the other way round. Without a copy she has to read the one qubit there is, and reading leaves fingerprints."
        onCorrect={complete}
      />
    ),
    after: (
      <p>
        <Link to="/explore/why-it-cannot-be-copied">Chapter 12</Link> is the reason this whole track works.
      </p>
    ),
  },
  {
    id: 'noise',
    title: 'Room to hide',
    body: (
      <p>
        A real fibre flips a few bits on its own, and Alice and Bob cannot tell those errors from Eve's. So she
        could read some qubits and blame her errors on the fibre. Set the fibre to 2% and see how much room that
        leaves her.
      </p>
    ),
    task: 'Set the fibre noise to 2%',
    render: ({ complete }) => <NoiseBudget complete={complete} />,
    after: (
      <p>
        At 2% noise she could read about {pct(maxHiddenFraction(0.02))} of the qubits and stay under the line. That
        is why the shortening step counts every error as hers: whatever she learned, the shorter key does not
        contain it.
      </p>
    ),
  },
  {
    id: 'recap',
    title: 'What you now know',
    body: null,
    free: true,
    task: '',
    render: () => (
      <div className="qpc-recap">
        <ol>
          <li>
            <b>Reading leaves marks.</b> Intercepting every qubit leaves a quarter of the kept bits wrong, and
            seventeen compared bits catch it 99 times in 100.
          </li>
          <li>
            <b>Errors are a budget.</b> Correct them, shorten the key, and 1 − 2h(Q) of it stays secret, down to
            nothing at about {Math.round(ABORT_QBER * 100)}%.
          </li>
          <li>
            <b>No copies, so no quiet attack.</b> The security rests on no-cloning and on counting every error as
            Eve's.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: the attack you played is intercept-resend. The wrong share is the quantum bit error rate
          (QBER); h is the binary entropy, and 1 − 2h(Q) is the Shor and Preskill rate (2000), with the shortening
          called privacy amplification. Cleverer attacks on single qubits leave errors too, and the same threshold
          covers them. Real systems are attacked through their hardware (detectors, lasers), not their maths.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'Eve cannot hide.',
  text: 'Reading a qubit she does not know the question for leaves errors, a few dozen compared bits find them, and a key-shortening step squeezes out whatever she learned up to about 11 per cent errors. Chapter 3 swaps sent qubits for shared entangled pairs, where a Bell test is the alarm.',
}

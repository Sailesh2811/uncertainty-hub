import { siftedMean } from '../../../lib/quantum/qkdAttacks'
import Choice from '../player/Choice'
import { FourStates, OneTimePad, SendOne, Sift, SpotCheck } from './AKeyNobodyCanCopyWidgets'

/** About how many key bits survive from n sent: half kept by sifting, a third of those spent on the check. */
export const survivors = (n, spent = 1 / 3) => Math.round(siftedMean(n) * (1 - spent))

// Q-Path, the cryptography track, chapter 1: a key nobody can copy. For a
// reader who has finished unit 2 (a measurement is a question about an
// axis, and no single question tells the north pole from the front). The
// arc: four states, two questions, and a state asked the other question
// answers at random; Alice sends one qubit at a time with a random bit and a
// random question, Bob asks his own random question; afterwards they say
// the questions out loud and keep only the rows where they matched; a third
// of what is left is compared in public to check nobody was listening; and
// the bits that remain lock a message with a one-time pad. This is BB84.
//
// The maths is lib/quantum/bb84.js (shared with the BB84 project) and
// lib/quantum/qkdAttacks.js.

const ZERO = <span className="qpc-ket">|0⟩</span>
const ONE = <span className="qpc-ket">|1⟩</span>
const PLUS = <span className="qpc-ket">|+⟩</span>
const MINUS = <span className="qpc-ket">|−⟩</span>

export const STEPS = [
  {
    id: 'four-states',
    title: 'Four states, two questions',
    body: (
      <p>
        Alice can write a bit on a qubit in two ways. With the up-or-down question in mind, 0 is {ZERO} and 1 is{' '}
        {ONE}. With the front-or-back question in mind, 0 is {PLUS} and 1 is {MINUS}. Ask a state its own
        question, then ask it the other one.
      </p>
    ),
    task: 'Ask one state its own question and one state the other question',
    render: ({ complete }) => <FourStates complete={complete} />,
    after: (
      <p>
        Asked its own question, a state gives back its bit every time. Asked the other question, it gives a fair
        coin, and the bit is gone. Unit 2 said it: no single question tells {ZERO} from {PLUS}.
      </p>
    ),
  },
  {
    id: 'send-one',
    title: 'Send one qubit',
    body: (
      <p>
        Alice picks a bit and a question, writes the bit on a qubit and sends it. Bob does not know her question,
        so he picks one of his own and reads the qubit. Send a few and watch Bob's column.
      </p>
    ),
    task: 'Send until you have two rows of each kind',
    render: ({ complete }) => <SendOne complete={complete} />,
    after: (
      <p>
        When the two questions match, Bob reads Alice's bit exactly. When they differ, Bob reads a coin toss. Every
        row is one of the two, and nobody knows which until the questions are compared.
      </p>
    ),
  },
  {
    id: 'luck',
    title: 'Agreement by luck',
    body: <p>Look again at the rows where the questions were different.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="When Alice and Bob asked different questions, how often does Bob's bit still equal Alice's?"
        options={['Never', 'About half the time', 'Every time']}
        answer={1}
        hint="Bob's answer is a fair coin in those rows. How often does a coin happen to land on Alice's bit?"
        why="A coin lands on her bit half the time, so those rows look right half the time and wrong the other half. A row you cannot trust is worse than no row, so these are thrown away."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'sift',
    title: 'Sift',
    body: (
      <p>
        Now do it in bulk. Alice sends twenty qubits, each with a random bit and a random question, and Bob reads
        each with a random question. Then they <b>sift</b>: they say their questions out loud, never the bits, and
        keep only the rows where the questions matched.
      </p>
    ),
    task: 'Send, announce, keep',
    render: ({ complete }) => <Sift complete={complete} />,
    after: (
      <p>
        About half the rows survive, and in every one of them Bob's bit equals Alice's. They now share a string of
        random bits that was never written down anywhere on the way.
      </p>
    ),
  },
  {
    id: 'announce',
    title: 'Saying the questions out loud',
    body: <p>Anyone can hear the announcement. Think about when it happens.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="An eavesdropper hears every question Alice and Bob announce. Why does that not give away the key?"
        options={[
          'The questions are sent in code',
          'The questions are said only after the qubits have arrived, so knowing them is too late to read the qubits',
          'The questions say which bits are 0',
        ]}
        answer={1}
        hint="To use the right question on a qubit, you need it while the qubit is still in flight. When is it announced?"
        why="By the time the questions are public, the qubits are measured and gone. Knowing the right question afterwards does not let anyone ask it of a qubit that no longer exists, and the questions say nothing about the bits."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'check',
    title: 'Spend some to check',
    body: (
      <p>
        If someone read the qubits on the way, some kept bits would no longer match. So Alice and Bob pick a third of
        the kept bits at random, compare them in public, and throw them away. Send sixty and run the check.
      </p>
    ),
    task: 'Send sixty and compare a third',
    render: ({ complete }) => <SpotCheck complete={complete} />,
    after: (
      <p>
        No disagreements, so nobody was listening on this run. The compared bits are now public, which is why they
        are thrown away: the key is what is left.
      </p>
    ),
  },
  {
    id: 'pad',
    title: 'Use the key',
    body: (
      <p>
        A shared random key locks a message with a <b>one-time pad</b>: flip each message bit where the key has a
        1. Flip the same bits again and the message comes back. Lock the letter H, then unlock it.
      </p>
    ),
    task: 'Lock, then unlock',
    render: ({ complete }) => <OneTimePad complete={complete} />,
    after: (
      <p>
        The locked line is as random as the key, so it says nothing to anyone without the key. Used once and never
        again, this lock is unbreakable by any computer, quantum or not. The hard part was always sharing the key.
      </p>
    ),
  },
  {
    id: 'hundred',
    title: 'How much survives',
    body: <p>Put the two losses together.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Alice sends 100 qubits. About how many key bits are left after sifting and spending a third on the check?"
        options={['About 100', 'About 50', `About ${survivors(100)}`, 'About 10']}
        answer={2}
        hint="Sifting keeps about half. The check then spends a third of what was kept."
        why={`Half of 100 is 50, and spending a third of 50 leaves about ${survivors(100)}. A key costs about three qubits per bit, which is fine: qubits of light are cheap to send.`}
        onCorrect={complete}
      />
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
            <b>Two questions, four states.</b> A bit written for one question reads as a coin under the other, so
            a qubit hides its bit from anyone who guesses the question wrong.
          </li>
          <li>
            <b>Sift, then check.</b> Keep the rows where the questions matched, compare a random third in public, and
            throw the compared bits away.
          </li>
          <li>
            <b>A shared random key locks a message for good.</b> The one-time pad is unbreakable when the key is
            random, secret and used once.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: this is BB84 (Bennett and Brassard, 1984). The two questions are the Z and X bases,
          sifting is the basis reconciliation, and the public comparison is parameter estimation. Real systems send
          single photons through fibre and also correct the few errors that noise causes; chapter 2 is about what
          the comparison catches.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'You made a key.',
  text: 'Random bits on qubits, random questions on both ends, a public announcement of the questions and a public check of a third. What is left is a key that never travelled as bits. Chapter 2 puts an eavesdropper on the line and shows the marks she cannot help leaving.',
}

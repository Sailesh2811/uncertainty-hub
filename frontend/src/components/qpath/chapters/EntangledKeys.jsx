import { CHSH_ANGLES, chsh, winRate } from '../../../lib/quantum/bellInequality'
import { CLASSICAL_SOURCE, DI_WERNER_V, TSIRELSON, diRate, wernerPoint } from '../../../lib/quantum/e91'
import { BELL } from '../../../lib/qpathTwoQubits'
import Choice from '../player/Choice'
import { BellGame, FakeSource, WornPairs } from './EntangledKeysWidgets'
import { PairCounts } from './TwoQubitsWidgets'

// Q-Path, the cryptography track, chapter 3: entangled keys. For a reader
// who has made a BB84 key and caught Eve in chapters 1 and 2. The arc: a
// Bell pair (chapter 5) answers 00 or 11 at random, so measuring it gives
// Alice and Bob the same random bit, which is a key with nothing sent; it
// agrees front or back too; a source that wrote its answers down (00 or 11)
// agrees up or down but disagrees half the time sideways, because a written
// pair is two separate arrows; the Bell game turns that difference into a
// score no written list can push past 2, and real pairs reach 2.83; a high
// score proves nobody holds a copy of the answers; and worn pairs lose the
// key before they lose the score. This is E91 and the device-independent
// idea.
//
// The maths is lib/qpathTwoQubits.js, lib/quantum/e91.js and
// lib/quantum/bellInequality.js.

const pct = (v) => `${Math.round(v * 100)}%`
const H_BOTH = [{ kind: 'H', on: 0 }, { kind: 'H', on: 1 }]
const at = (v) => {
  const w = wernerPoint(v)
  return { ...w, rate: diRate(w.S, w.Q) }
}

export const STEPS = [
  {
    id: 'pair',
    title: 'A key from a pair',
    body: (
      <p>
        Chapter 5 made a Bell pair: two qubits that answer 00 or 11, at random, never 01 or 10. Give one qubit to
        Alice and the other to Bob, far apart, and let each measure. Do it for a hundred pairs.
      </p>
    ),
    task: 'Measure a hundred pairs',
    render: ({ complete }) => <PairCounts complete={complete} state={BELL} />,
    after: (
      <p>
        Each pair gave them the same bit, and nobody chose it. A hundred pairs are a hundred shared random bits, and
        no qubit travelled between them with the key on it.
      </p>
    ),
  },
  {
    id: 'sideways',
    title: 'Asked sideways',
    body: (
      <p>
        In chapter 1 the key used two questions. Ask the pair the front-or-back question instead: H on both
        qubits, then measure.
      </p>
    ),
    task: 'Measure a hundred pairs sideways',
    render: ({ complete }) => <PairCounts complete={complete} state={BELL} gates={H_BOTH} />,
    after: (
      <p>
        Still only 00 and 11. The pair agrees whichever question both ask. That is what a written-down pair cannot
        do, as the next step shows.
      </p>
    ),
  },
  {
    id: 'fake',
    title: 'A source that cheats',
    body: (
      <p>
        Alice and Bob do not make the pairs themselves. Suppose the source is Eve's, and she sends pairs she has
        written down: both up or both down, chosen at random, with a note of each. Ask her pairs both questions.
      </p>
    ),
    task: 'Ask the written pairs the sideways question',
    render: ({ complete }) => <FakeSource complete={complete} />,
    after: (
      <p>
        Up or down, they agree, and Eve knows every bit. Sideways, 01 and 10 turn up half the time. Written pairs
        give themselves away, as long as Alice and Bob ask more than one question.
      </p>
    ),
  },
  {
    id: 'written',
    title: 'Why the written pair fails',
    body: <p>Think back to chapter 5.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Why does a pair that is written as both up or both down disagree when asked front or back?"
        options={[
          'The source is noisy',
          'Each written pair is two separate arrows, and an arrow at a pole is a coin when asked sideways',
          'Front or back is harder to measure',
        ]}
        answer={1}
        hint="A written pair is |00⟩ or |11⟩: each qubit sits at a pole on its own. What does a pole answer to front or back?"
        why="Each qubit at a pole is a fair coin sideways, and the two coins are separate, so they disagree half the time. Only an entangled pair, which is not two separate arrows, agrees on both questions."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'game',
    title: 'The Bell game',
    body: (
      <p>
        Alice and Bob turn that into a test. Each round, each picks one of two tilted questions at random and they
        compare answers. The <b>score</b> adds up how often they agree on three pairings of questions and takes
        away the fourth: any list of answers written in advance scores at most 2. Play both sources.
      </p>
    ),
    task: 'Play both sources',
    render: ({ complete }) => <BellGame complete={complete} />,
    after: (
      <p>
        Entangled pairs score about {TSIRELSON.toFixed(2)} and win {pct(winRate(TSIRELSON))} of rounds. Eve's
        written pairs score about {chsh(CLASSICAL_SOURCE, CHSH_ANGLES).toFixed(2)} and win {pct(winRate(chsh(CLASSICAL_SOURCE, CHSH_ANGLES)))}. No
        written list, however clever, wins more than {pct(winRate(2))}.
      </p>
    ),
  },
  {
    id: 'proves',
    title: 'What a high score proves',
    body: <p>Suppose the score comes out at 2.4.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="The Bell game scores 2.4. What does that tell Alice and Bob about Eve?"
        options={[
          'Nothing: the score is about the pairs, not about Eve',
          'Their answers were not written in advance anywhere, so Eve cannot be holding a copy of them',
          'Eve is certainly absent from the line',
        ]}
        answer={1}
        hint="If Eve held a note of every answer, the answers would be a list written in advance. What is the most such a list can score?"
        why="A list held by Eve scores at most 2. Above 2, the answers did not exist until Alice and Bob measured, so nobody could have written them down. They do not even need to trust the boxes that made the pairs."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'worn',
    title: 'Worn pairs',
    body: (
      <p>
        Real pairs are not perfect. Mix in some noise and two things happen: the score drops, and some key bits
        come out wrong. Slide the pair quality down and watch both.
      </p>
    ),
    task: 'Find a score above 2 with no key left',
    render: ({ complete }) => <WornPairs complete={complete} />,
    after: (
      <p>
        At {pct(0.9)} quality the score is {at(0.9).S.toFixed(2)} and {pct(at(0.9).rate)} of the key is left. Below{' '}
        {(DI_WERNER_V * 100).toFixed(1)}% the key is gone although the score still reads about{' '}
        {at(DI_WERNER_V).S.toFixed(1)}: beating 2 is not enough, it has to beat it by a margin.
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
            <b>A Bell pair is a shared coin.</b> Both ends read the same random bit, for either question, with nothing
            sent.
          </li>
          <li>
            <b>Written answers are caught.</b> Any list fixed in advance scores at most 2 in the Bell game; entangled
            pairs reach 2√2, about {TSIRELSON.toFixed(2)}.
          </li>
          <li>
            <b>The score is the alarm.</b> A score well above 2 proves nobody holds a copy, but worn pairs lose the
            key first, at about {pct(DI_WERNER_V)} quality.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: this is E91 (Ekert, 1991). The score is the CHSH value, the limit of 2 is Bell's, and 2√2
          is Tsirelson's bound. A worn pair is a Werner state. Trusting the score alone, without trusting the
          devices, is device-independent key distribution, demonstrated over short distances in 2022.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'You can test the pairs themselves.',
  text: 'A Bell pair gives both ends the same random bit, written answers are caught by asking two questions, and a Bell score above 2 proves the answers were never written down. Chapter 4 turns to the locks that protect the internet today, and the quantum algorithm that breaks them.',
}

import Choice from '../player/Choice'
import { FRONT, NORTH } from '../../../lib/qpathBloch'
import { ErrorAsk, SidewaysVote, VoteBars } from './TwoKindsOfMistakeWidgets'

// Q-Path error correction, chapter 1: two kinds of mistake. For a reader who
// has done the spine to chapter 20 (the shrinking point, read errors, the
// three-copy vote with two lights). The arc: a bit flip swaps the poles and
// the up-or-down question sees it; a sign flip at a pole changes nothing the
// question can see, and at the front it shows only to the front-or-back
// question; three straight copies with a vote catch bit flips and are blind
// to a sign flip, whose only trace is a bar turning negative; H Z H is X, so
// the same three copies stored sideways turn a sign flip into a flip the
// vote can see; and each version misses what the other catches, which is
// why the first real code nested them (Shor's nine qubits).
//
// The maths is lib/qpathBloch.js for one qubit and lib/qpathMany.js for
// three; the figures are player/Globe.jsx and player/BarsN.jsx.

const ZERO = <span className="qpc-ket">|0⟩</span>
const ONE = <span className="qpc-ket">|1⟩</span>
const PLUS = <span className="qpc-ket">|+⟩</span>
const MINUS = <span className="qpc-ket">|−⟩</span>

/* ── The steps ───────────────────────────────────────────── */

export const STEPS = [
  {
    id: 'bit-flip',
    title: 'A mistake you can see',
    body: (
      <p>
        Chapter 20 guarded a bit against flips with three copies and a vote. A qubit can suffer the same mistake,
        a <b>bit flip</b>: the point jumps to the opposite pole, so {ZERO} becomes {ONE}. Put the qubit at {ZERO},
        apply a bit flip, and ask up or down.
      </p>
    ),
    task: 'Apply a bit flip and ask up or down',
    render: ({ complete }) => <ErrorAsk complete={complete} start={NORTH} startName="north pole" want={{ error: 'X', key: 'z' }} allowed={['z']} />,
    after: (
      <p>
        Twenty answers of 1. A bit flip is the X gate, a half turn about the front axis, and the up-or-down
        question sees it every time.
      </p>
    ),
  },
  {
    id: 'sign-flip',
    title: 'A mistake you cannot see',
    body: (
      <p>
        A qubit has a second kind of mistake that a bit never had: a <b>sign flip</b>. It is the Z gate, a half
        turn about the pole axis, which moves the hidden angle of chapter 6 by half a circle. Apply one at {ZERO}{' '}
        and ask up or down.
      </p>
    ),
    task: 'Apply a sign flip and ask up or down',
    render: ({ complete }) => <ErrorAsk complete={complete} start={NORTH} startName="north pole" want={{ error: 'Z', key: 'z' }} allowed={['z']} />,
    after: (
      <p>
        Twenty answers of 0, as if nothing happened. A turn about the pole axis leaves a pole where it is. But a
        sign flip moves every point that is not on that axis.
      </p>
    ),
  },
  {
    id: 'where-it-shows',
    title: 'Where a sign flip shows',
    body: <p>Think about where the half turn about the pole axis carries a point on the equator.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="The qubit is at the front, |+⟩, and suffers a sign flip. Which question shows the damage?"
        options={['Up or down', 'Front or back', 'Neither of them']}
        answer={1}
        hint="A half turn about the pole axis carries the front point to which point? Is that point higher or lower?"
        why="The sign flip carries the front to the back, |+⟩ to |−⟩. Both are a fair coin up or down, so that question cannot tell them apart. Front or back, the answer changes from + to − every time."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'sign-front',
    title: 'Catch a sign flip',
    body: (
      <p>
        Put the qubit at {PLUS}, apply a sign flip, and ask the question you chose.
      </p>
    ),
    task: 'Catch the sign flip with the right question',
    render: ({ complete }) => <ErrorAsk complete={complete} start={FRONT} startName="front" want={{ error: 'Z', key: 'x' }} allowed={['z', 'x']} />,
    after: (
      <p>
        Twenty answers of −. A sign flip swaps the two ends of the front axis exactly as a bit flip swaps the
        poles. Each kind of mistake is invisible to the question that suits the other.
      </p>
    ),
  },
  {
    id: 'vote-blind',
    title: 'Three copies do not see it',
    body: (
      <p>
        Spread one qubit over three copies, as chapter 20 did: a bar on 000 and a bar on 111, here 0.87 and 0.50.
        Measure 100 of them with no error. Then put a sign flip on one copy and measure again.
      </p>
    ),
    task: 'Measure with no error and with a sign flip',
    render: ({ complete }) => <VoteBars complete={complete} />,
    after: (
      <p>
        The bar of 111 turned negative and the counts did not move: about 75 of 000 and 25 of 111 both times. Every
        reading is 000 or 111, so the vote finds nothing to fix, while the qubit it guards has been changed.
      </p>
    ),
  },
  {
    id: 'hzh',
    title: 'A sign flip seen sideways',
    body: <p>Chapter 9 showed that H turns the globe so the front axis stands where the pole axis was.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="What does H, then a sign flip, then H do to a qubit?"
        options={['A sign flip again', 'A bit flip', 'Nothing at all']}
        answer={1}
        hint="H swaps the pole axis and the front axis. Seen through that swap, a half turn about the pole axis is a half turn about which axis?"
        why="H Z H is X. Turned sideways, a sign flip is a bit flip. So three copies stored sideways should turn a sign flip into a flip the vote can see."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'sideways-vote',
    title: 'Vote sideways',
    body: (
      <p>
        Store the three copies sideways: H on each. While they are sideways, a sign flip strikes one copy; you pick
        which. Then turn them back with H on each, and read all three.
      </p>
    ),
    task: 'Put a sign flip on a copy, then read the three',
    render: ({ complete }) => <SidewaysVote complete={complete} />,
    after: (
      <p>
        The reading has one copy out of step with the other two, and the vote names it: the copy the sign flip
        struck. But reading all three collapsed the qubit they stored. The next chapter finds the copy without
        reading the data.
      </p>
    ),
  },
  {
    id: 'both-kinds',
    title: 'What sideways copies miss',
    body: <p>Turn the argument round.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Three sideways copies catch a sign flip on one copy. Which mistake do they miss?"
        options={['None', 'A bit flip', 'A reading']}
        answer={1}
        hint="Straight copies missed the mistake that changes no up-or-down answer. Sideways copies ask front or back. Which mistake changes no front-or-back answer?"
        why="A bit flip, just as straight copies missed a sign flip. Nest the two: three sideways groups, each of three straight copies. Nine qubits then catch one mistake of either kind, which is Shor's code of 1995, the first quantum error-correcting code."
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
            <b>A qubit has two kinds of mistake.</b> A bit flip swaps the poles; a sign flip swaps {PLUS} and {MINUS}.
            Each one is invisible to the question that suits the other.
          </li>
          <li>
            <b>A sign flip is a bit flip seen sideways.</b> H Z H is X, so copies stored sideways catch sign flips the
            way straight copies catch bit flips.
          </li>
          <li>
            <b>Copies alone do not protect a qubit.</b> Straight copies miss sign flips and sideways ones miss bit
            flips; nesting one inside the other catches both.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: X is the bit-flip error and Z the phase-flip error. Y, a half turn about the east axis, is
          both at once up to a sign, so a code that fixes X and Z fixes Y as well. Three straight copies are the
          three-qubit repetition code, three sideways copies the phase-flip code, and the nine qubits that nest them
          are Shor's nine-qubit code.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'A qubit can go wrong in two ways.',
  text: 'A bit flip swaps the poles and a sign flip swaps front and back, and a sideways turn makes one into the other. Next: finding either mistake without reading the qubit it damaged.',
}

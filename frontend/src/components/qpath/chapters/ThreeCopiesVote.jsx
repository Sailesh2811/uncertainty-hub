import Choice from '../player/Choice'
import { majorityErrorRate } from '../../../lib/qpathNoise'
import { FixByLights, FlipOne, HundredRounds, SendDownWire, SpreadArrow, VoteByHand } from './ThreeCopiesVoteWidgets'

// Q-Path chapter 20: three copies vote. The third chapter of unit 5. The
// arc: a bit sent down a noisy wire sometimes arrives flipped; sending it
// three times and taking the majority fails only when two or more flip,
// which is far rarer; a qubit cannot be copied (chapter 12), but its arrow
// can be spread over three qubits with two CNOTs, so the patterns become
// 000 and 111; a flip on one qubit moves the bars without touching the
// arrow; two check lights, each asking whether two qubits agree, name the
// flipped qubit without reading the arrow, and an X puts it back; over a
// hundred rounds the vote beats one copy, and two flips still fool it.
//
// The maths is lib/qpathNoise.js (flipWire, majorityErrorRate, parityLights,
// copyFromLights) and lib/qpathMany.js (productN, CNOT, X, majorityVote).

const P = 0.1
const pct1 = (x) => (x * 100).toFixed(1)
const VOTE_FAILS = majorityErrorRate(P)

/* ── The steps ───────────────────────────────────────────── */

export const STEPS = [
  {
    id: 'noisy-wire',
    title: 'A wire that lies',
    body: (
      <p>
        Before qubits, plain bits. This wire carries a bit from one end to the other, and on the way it flips it with a
        chance of {Math.round(P * 100)} in 100. Send twenty and count what arrives.
      </p>
    ),
    task: 'Send 20 bits down the wire',
    render: ({ complete }) => <SendDownWire complete={complete} p={P} need={20} />,
    after: <p>About one bit in ten arrives flipped, and the receiver has no way to tell which ones.</p>,
  },
  {
    id: 'three-copies',
    title: 'Send it three times',
    body: (
      <p>
        A fix as old as telegraphs: send each bit three times and let the receiver take the <b>majority</b>, the value
        at least two of the three copies agree on.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Each copy flips with a chance of 10 per cent, independently. How often does the majority of three come out wrong?"
        options={['10 per cent, the same as one copy', '30 per cent, three chances to flip', `About ${pct1(VOTE_FAILS)} per cent`]}
        answer={2}
        hint="The majority is wrong only when at least two of the three copies flip."
        why={`Exactly two flip with chance 3 times 0.1 times 0.1 times 0.9, and all three with 0.1 cubed; together ${VOTE_FAILS.toFixed(3)}. One flip is outvoted, so the error rate falls from 10 in 100 to under 3. The vote wins whenever one flip is much likelier than two.`}
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'vote',
    title: 'Vote by hand',
    body: <p>Three copies of a message bit arrive. One of them was flipped on the way; you do not know which.</p>,
    task: 'Name the message right in five rounds',
    render: ({ complete }) => <VoteByHand complete={complete} need={5} />,
    after: <p>The odd copy out is the flip, every time, because only one copy flipped. The vote finds it without being told.</p>,
  },
  {
    id: 'spread',
    title: 'Spread, do not copy',
    body: (
      <p>
        A qubit cannot be copied: chapter 12 showed that no program makes two of an unknown arrow. But an arrow can be{' '}
        <b>spread</b>. The first qubit holds an arrow; two fresh qubits start at 0. Make the bars sit only on 000 and 111.
      </p>
    ),
    task: 'Leave bars only on 000 and 111',
    render: ({ complete }) => <SpreadArrow complete={complete} angle={30} />,
    after: (
      <p>
        Two CNOTs from the first qubit did it. This is not three copies of the arrow: it is one arrow written into
        how three qubits agree. 000 keeps the arrow's 0 shadow and 111 its 1 shadow, at the same heights.
      </p>
    ),
  },
  {
    id: 'flip-one',
    title: 'Flip one',
    body: <p>Now let the noise in. A flip is an X on one qubit, the gate from chapter 2, done by accident. Try it on each qubit.</p>,
    task: 'Flip each of the three qubits once',
    render: ({ complete }) => <FlipOne complete={complete} angle={30} />,
    after: (
      <p>
        Each flip moves the two bars to a new pair of patterns, one where a single qubit disagrees with the other two.
        The heights stay put: the arrow is still there, in a different place.
      </p>
    ),
  },
  {
    id: 'lights',
    title: 'Ask without looking',
    body: (
      <p>
        Reading the three qubits would end the arrow. So ask a smaller question twice: do the first and second agree,
        and do the second and third? Each answer is a <b>check light</b>, on when the two disagree.
      </p>
    ),
    task: 'Put the flipped qubit back',
    render: ({ complete }) => <FixByLights complete={complete} angle={30} />,
    after: (
      <p>
        The lights named the flipped qubit, an X put it back, and the arrow came through untouched. The checks asked
        whether qubits agree, never what they are, and that is why they can be read without spoiling the arrow.
      </p>
    ),
  },
  {
    id: 'read-lights',
    title: 'Reading the lights',
    body: <p>Light A watches the first and second qubits; light B watches the second and third.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Light A is on and light B is off. Which qubit was flipped?"
        options={['The first', 'The second', 'The third', 'None of them']}
        answer={0}
        hint="B off means the second and third still agree. A on means the first disagrees with the second."
        why="The second and third agree, and the first stands apart from them. If the second had flipped, both lights would be on; if the third, only B. Four combinations of two lights cover none and each of the three qubits exactly."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'hundred',
    title: 'A hundred rounds',
    body: <p>Every qubit now flips with a chance of {Math.round(P * 100)} in 100. Run a hundred rounds with one copy and a hundred with three and the vote.</p>,
    task: 'Run both',
    render: ({ complete }) => <HundredRounds complete={complete} p={P} rounds={100} />,
    after: (
      <p>
        About {Math.round((1 - P) * 100)} right alone and about {Math.round((1 - VOTE_FAILS) * 100)} right with the vote. Three qubits do the work of one and fail far less often,
        which is the trade every error-correcting code makes.
      </p>
    ),
  },
  {
    id: 'two-flips',
    title: 'Where the vote breaks',
    body: <p>The vote assumes only one copy flipped.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Two of the three qubits flip in the same round. What does the vote do?"
        options={['Puts both back', 'Picks the wrong value, and the fix is more copies', 'Notices and stops']}
        answer={1}
        hint="After two flips, which value do two of the three qubits hold?"
        why="Two flipped qubits are now the majority, so the lights point at the one good qubit and the repair finishes the job of the error. Five qubits outvote two flips, seven outvote three: more qubits fix more, as long as each flip stays rare."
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
            <b>Three copies and a vote beat one.</b> A majority fails only when two or more flip, about 3 times in 100
            when each flips 10 times in 100.
          </li>
          <li>
            <b>An arrow can be spread, not copied.</b> Two CNOTs write one arrow into how three qubits agree: 000 and
            111.
          </li>
          <li>
            <b>Checks ask whether, not what.</b> Two lights that compare neighbours name a flipped qubit without reading
            the arrow, and an X puts it back.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: this is the three-qubit repetition code (the bit-flip code). The two lights are the
          syndrome, read with parity measurements on extra qubits. It catches one bit flip only, and does nothing
          against a phase flip, a Z; real codes such as the surface code guard against both, and the error-correction
          track after the spine builds one.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'The first error-correcting code, by hand.',
  text: 'You spread an arrow over three qubits, let one flip, found it with two checks that never read the arrow, and put it back. The next chapter steps out of the maths and into the lab: what a qubit physically is, on three kinds of machine.',
}

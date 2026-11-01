import { BELL } from '../../../lib/qpathTwoQubits'
import Choice from '../player/Choice'
import { ImpossibleBuild, OneThenOther } from './EntanglementWidgets'
import { GateLab, PairCounts } from './TwoQubitsWidgets'

// Q-Path chapter 5: entanglement. For a reader who has done chapters 1 to
// 4. The arc: the pair from chapter 4 always agrees though each qubit alone
// is a coin; no two separate arrows can make it, because a product with 00
// and 11 possible must give 01 a chance; so it needs a two-qubit gate; one
// measurement decides both, however far apart, but carries no message; and
// the pair still agrees after H on both, so the agreement is not a pair of
// answers written down in advance for one question. Unit 1 ends here.
//
// Real amplitudes throughout (lib/qpathTwoQubits.js).

const ZERO = <span className="qpc-ket">|0⟩</span>
const near = (x, v, tol = 0.02) => Math.abs(x - v) <= tol
const H0 = { kind: 'H', on: 0 }
const H1 = { kind: 'H', on: 1 }

/* ── The steps ───────────────────────────────────────────── */

export const STEPS = [
  {
    id: 'agree',
    title: 'They always agree',
    body: (
      <p>
        Here is the pair from the end of chapter 4: H on the first qubit, then CNOT. Measure a hundred fresh copies
        of it and look at which patterns turn up.
      </p>
    ),
    task: 'Measure 100 pairs',
    render: ({ complete }) => <PairCounts complete={complete} state={BELL} label="100 pairs" />,
    after: (
      <p>
        Only 00 and 11, about half each. Each qubit on its own is a coin, but the two coins never disagree.
      </p>
    ),
  },
  {
    id: 'alone',
    title: 'Each one alone is a coin',
    body: <p>Suppose you could only see the first qubit of each pair.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="You measure only the first qubit of 100 pairs. What do you see?"
        options={['Always 0', 'Always 1', '0 or 1 at random, about half each']}
        answer={2}
        hint="Add up the bars: the first qubit is 0 in the pattern 00 and 1 in the pattern 11."
        why="Half the pairs give 00 and half give 11, so the first qubit alone reads 0 half the time and 1 half the time. The order is a coin. Only the agreement is certain."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'try-build',
    title: 'Try to build it from two arrows',
    body: (
      <p>
        In chapter 4 every pair was two arrows, and each bar was a product of two shadows. Try to point two arrows
        so that 00 and 11 get half each and 01 and 10 get nothing. Press Check when you think you have it.
      </p>
    ),
    task: 'Try, then ask why it cannot be done',
    render: ({ complete, done }) => <ImpossibleBuild complete={complete} done={done} />,
    after: (
      <p>
        No two arrows do it. A pair whose bars are not products of two shadows is called <b>entangled</b>. It is one
        thing, not two things side by side.
      </p>
    ),
  },
  {
    id: 'why-check',
    title: 'Why two arrows cannot',
    body: <p>Say the reason in words.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Why can two separate arrows never make 00 and 11 the only patterns?"
        options={[
          'Because 50% is not an allowed chance',
          'Because if the first arrow can read 0 and the second can read 1, the pattern 01 must have a chance',
          'Because gates cannot reach that pair',
        ]}
        answer={1}
        hint="Each bar is a product. Which two shadows make the bar for 01?"
        why="The bar for 01 is the first arrow's |0⟩ shadow times the second arrow's |1⟩ shadow, and both of those must be there for 00 and 11 to show up. So 01 cannot be zero. The agreeing pair is not two arrows at all."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'needs-both',
    title: 'It takes a gate on both',
    body: (
      <p>
        You built the agreeing pair in chapter 4 with H and CNOT. Now make the opposite: a pair that always
        disagrees, 01 and 10 with half each. Gates on one qubit at a time will not get you there without CNOT.
      </p>
    ),
    task: 'Make 01 and 10 each 50%, with 00 and 11 at 0',
    render: ({ complete }) => (
      <GateLab
        complete={complete}
        goal={(p) => near(p[1], 0.5) && near(p[2], 0.5) && p[0] <= 0.01 && p[3] <= 0.01}
        goalText="01 and 10 get 50% each, 00 and 11 get 0"
        hint="Build the agreeing pair first (H on the first, CNOT), then flip one qubit."
      />
    ),
    after: (
      <p>
        Agreeing pair, then X on either qubit. Entanglement is only ever made by a gate that touches both qubits.
        A gate on one qubit can never entangle it with another, and it can never untangle it either.
      </p>
    ),
  },
  {
    id: 'one-then-other',
    title: 'Measure one, know the other',
    body: (
      <p>
        Take the agreeing pair and measure the first qubit only. Watch the bars, then measure the second. Do it
        for a few fresh pairs.
      </p>
    ),
    task: 'Measure first, then second, on 3 pairs',
    render: ({ complete }) => <OneThenOther complete={complete} need={3} />,
    after: (
      <p>
        The first answer was a coin. The moment it landed, the second qubit's bars collapsed with it, and its
        answer was fixed before anyone touched it. This holds with the two qubits in the same chip or on opposite
        sides of the planet.
      </p>
    ),
  },
  {
    id: 'message',
    title: 'Faster than light?',
    body: (
      <p>
        One qubit is with you and the other with a friend far away. You measure yours and know, at once, what
        your friend's will read.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Can you use the pair to send your friend a message faster than light?"
        options={[
          'Yes: flip your qubit, and theirs flips too',
          'No: your answer is a coin you do not choose, so there is nothing to put in the message',
          'No: it only works when the qubits are close',
        ]}
        answer={1}
        hint="What did step 2 say about one qubit on its own?"
        why="You cannot pick your answer, and your friend sees a plain coin until you phone them and compare. The agreement is real and instant, but a message needs a choice, and the pair gives you none. Distance has nothing to do with it."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'second-way',
    title: 'They agree a second way',
    body: (
      <p>
        Two coins glued heads to heads also always agree. Here is something glued coins cannot do. Apply H to both
        qubits of the agreeing pair, which changes the question each one is asked, and measure 100 pairs.
      </p>
    ),
    task: 'Apply H to both and measure 100 pairs',
    render: ({ complete }) => <PairCounts complete={complete} state={BELL} gates={[H0, H1]} label="100 pairs after H on both" />,
    after: (
      <p>
        Still only 00 and 11. The pair agrees when asked the plain question and when asked the H question, and
        the arrows for those two questions are at 45 degrees to each other, where a single qubit, chapter 1, is
        a coin. Asking at angles in between is the test that showed no prearranged list of answers can do this, and
        it comes in unit 2, once you have the sphere.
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
            <b>An entangled pair</b> is one whose bars are not products of two shadows. Each qubit alone is a coin
            and together they always agree, or always disagree.
          </li>
          <li>
            <b>It takes a gate on both qubits to make</b>, and measuring one decides the other at once, however far
            apart, without carrying a message.
          </li>
          <li>
            <b>The agreement survives a change of question</b>, which no pair of answers fixed in advance for one
            question can explain.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: there are four pairs like this, and with phase in the picture the agreement can be
          checked at any angle. That is the Bell test, and the reason you need the sphere, which unit 2 builds. The
          state you kept meeting is written <span className="qpc-ket">(|00⟩ + |11⟩)/√2</span>, and now you can
          read it: two bars, equal, both plus.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'You have the whole first picture.',
  text: 'An arrow, gates that move it, pieces that cancel, bars for every pattern, and pairs that cannot be taken apart. Unit 2 adds the one thing left out: the angle measurement cannot see, and the sphere the arrow really lives on.',
}

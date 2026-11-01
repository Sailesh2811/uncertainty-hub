import Choice from '../player/Choice'
import {
  MeasureOne,
  MirrorPuzzle,
  OneSwitch,
  PointTheArrow,
  PredictRun,
  ShadowOdds,
  ThreeSwitches,
  TwoArrows,
} from './WhatIsAQubitWidgets'

// Q-Path chapter 1: what is a qubit. For a reader with no physics and no
// maths beyond squaring a number. The arc: a bit is a switch and reading it
// changes nothing; a qubit is an arrow; reading it gives 0 or 1 at random,
// with odds equal to the squared shadows; reading it moves the arrow; and two
// arrows with the same odds can still differ, which a gate (H) reveals. That
// last idea is the seed of interference, chapter 3.
//
// The arrow uses real amplitudes only (lib/qpathQubit.js says why that is
// exact for real states); the recap says plainly what was left out.

const ZERO = <span className="qpc-ket">|0⟩</span>
const ONE = <span className="qpc-ket">|1⟩</span>

/* ── The steps ───────────────────────────────────────────── */

export const STEPS = [
  {
    id: 'bit',
    title: 'A bit is a switch',
    body: (
      <p>
        Every computer stores information in <b>bits</b>. A bit is a switch with two settings, written 0 and 1.
        Flip this one, then flip it back.
      </p>
    ),
    task: 'Flip the switch twice',
    render: ({ complete }) => <OneSwitch complete={complete} />,
    after: <p>That is all a bit can do: be 0 or be 1. Nothing in between.</p>,
  },
  {
    id: 'bit-read',
    title: 'Reading a bit',
    body: <p>A computer reads a bit to find out its setting. Think about what that reading gives.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Your switch is set to 1. A computer reads it ten times. What does it get?"
        options={['1 every time', '1 most of the time', '0 or 1 at random']}
        answer={0}
        hint="Nothing touches the switch between readings."
        why="A bit holds exactly what you set, and reading it changes nothing. Keep this in mind: a qubit will not behave this way."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'patterns',
    title: 'More switches, more patterns',
    body: (
      <p>
        Put switches side by side and each combination of settings is a <b>pattern</b>. Flip the three switches
        until you have made every pattern they can show.
      </p>
    ),
    task: 'Find all 8 patterns',
    render: ({ complete }) => <ThreeSwitches complete={complete} />,
    after: <p>Eight patterns, but the switches only ever show one of them at a time.</p>,
  },
  {
    id: 'patterns-count',
    title: 'Doubling',
    body: <p>One switch makes 2 patterns, two make 4, three make 8.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="How many patterns can 4 switches make?"
        options={['8', '12', '16', '32']}
        answer={2}
        hint="A new switch can be 0 or 1 under every old pattern."
        why="Each new switch doubles the count: 2, 4, 8, 16. For n switches that is 2 multiplied by itself n times."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'arrow',
    title: 'A qubit is an arrow',
    body: (
      <p>
        A <b>qubit</b> is the quantum version of a bit. Its state is drawn as an arrow. Pointing right is the
        state written {ZERO}, read "ket zero". Pointing up is {ONE}. Unlike a switch, the arrow can point anywhere
        on the half circle between.
      </p>
    ),
    task: 'Drag the arrow to |0⟩ and to |1⟩',
    render: ({ complete }) => <PointTheArrow complete={complete} />,
    after: (
      <p>
        At {ZERO} the qubit acts like a bit set to 0, and at {ONE} like a bit set to 1. Everything in between is
        new.
      </p>
    ),
  },
  {
    id: 'measure',
    title: 'You never see the arrow',
    body: (
      <p>
        To read a qubit you <b>measure</b> it, and a measurement only ever answers 0 or 1. This arrow points
        halfway. Press Measure, then Reset to get a fresh qubit with the same arrow, and measure again.
      </p>
    ),
    task: 'Measure until you have seen both answers',
    render: ({ complete }) => <MeasureOne complete={complete} start={45} needBoth />,
    after: (
      <p>
        The same arrow gave different answers. A measurement of a qubit between {ZERO} and {ONE} is
        genuinely random: no hidden setting decides it in advance.
      </p>
    ),
  },
  {
    id: 'shadows',
    title: 'The shadows set the odds',
    body: (
      <p>
        Random, but not anything goes. Drop a line from the arrow's tip to each axis: the part of the axis it
        marks off is the arrow's <b>shadow</b> on that axis. Square a shadow's length and you get the chance of
        that answer. The squares are drawn for you, so their areas are the chances.
      </p>
    ),
    task: 'Set a 75% chance of 1',
    render: ({ complete }) => <ShadowOdds complete={complete} />,
    after: (
      <p>
        At 60 degrees the shadow along {ONE} is about 0.87 long, and 0.87 squared is 0.75. Lean the arrow toward
        an answer and that answer gets more likely.
      </p>
    ),
  },
  {
    id: 'add-to-one',
    title: 'The squares fill exactly one',
    body: <p>Watch the two squares as the arrow moves: when one grows, the other shrinks.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="An arrow gives 0 with a chance of 0.36. What is the chance it gives 1?"
        options={['0.36', '0.64', '0.8', '1']}
        answer={1}
        hint="One of the two answers always happens."
        why="The arrow has length 1, so the two squares always add up to 1. That is Pythagoras: the shadows are the two short sides of a right triangle whose long side is the arrow. So 1 minus 0.36 is 0.64."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'many-shots',
    title: 'Odds show up in the counts',
    body: <p>One measurement tells you almost nothing about the arrow. Many measurements of identical copies tell you a lot.</p>,
    task: 'Predict, then measure 100 copies',
    render: ({ complete }) => <PredictRun complete={complete} />,
    after: (
      <p>
        This is how real quantum computers report results: they run the same program many times and count the
        answers. Each run of the same program is called a <b>shot</b>.
      </p>
    ),
  },
  {
    id: 'collapse',
    title: 'Measuring moves the arrow',
    body: <p>Now measure without resetting. Measure once, then measure the same qubit again, and again. Watch the arrow.</p>,
    task: 'Measure the same qubit 3 times in a row',
    render: ({ complete }) => <MeasureOne complete={complete} start={45} needInARow={3} />,
    after: (
      <p>
        After a measurement the arrow points straight at the answer it gave, so every later measurement repeats
        that answer. Measuring is not a gentle look. It changes the qubit.
      </p>
    ),
  },
  {
    id: 'collapse-check',
    title: 'What did measuring do?',
    body: <p>Put what you just saw into words.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="What does measuring do to a qubit?"
        options={[
          'Nothing, it only reads the arrow',
          'It moves the arrow onto |0⟩ or |1⟩, whichever it answered',
          'It destroys the qubit',
        ]}
        answer={1}
        hint="Look at where the arrow was after the first measurement, and what the second one said."
        why="The arrow jumps to the answer you got. This is the big difference from a bit, which reading leaves alone."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'twins',
    title: 'Two arrows, same odds',
    body: (
      <p>
        Arrow A points up and right, at 45 degrees. Arrow B points down and right, at minus 45. Measure 100
        copies of each.
      </p>
    ),
    task: 'Measure both arrows',
    render: ({ complete }) => <TwoArrows complete={complete} withGate={false} />,
  },
  {
    id: 'twins-check',
    title: 'Can you tell them apart?',
    body: <p>Both shadows along {ZERO} have the same length, and so do both shadows along {ONE}.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Using measurements alone, can you tell arrow A from arrow B?"
        options={['Yes, A gives more 0s', 'Yes, B gives more 0s', 'No, both give 0 half the time and 1 half the time']}
        answer={2}
        hint="Square both shadows of each arrow. A minus sign disappears when you square it."
        why="Squaring hides the minus sign on B's shadow, so the counts look identical. Yet the arrows point different ways. Is that difference real, or just a drawing?"
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'mirror',
    title: 'A gate tells them apart',
    body: (
      <p>
        A quantum computer changes qubits with <b>gates</b>. The gate called <b>H</b> reflects the arrow in the
        dashed mirror line. Apply H to each arrow, then measure.
      </p>
    ),
    task: 'Apply H to both arrows, then measure both',
    render: ({ complete }) => <TwoArrows complete={complete} withGate />,
    after: (
      <p>
        After H, A always gives 0 and B always gives 1. The direction was real information all along, even
        though measuring alone could not see it. A qubit at 45 degrees is not a coin that has not landed yet.
      </p>
    ),
  },
  {
    id: 'puzzle',
    title: 'Puzzle: aim through the mirror',
    body: (
      <p>
        Choose the starting arrow so that after H, the qubit gives 1 on every measurement. You get as many tries
        as you like.
      </p>
    ),
    task: 'Find a start that H sends to |1⟩',
    render: ({ complete, done }) => <MirrorPuzzle complete={complete} done={done} />,
    after: (
      <p>
        Starting at minus 45 degrees, the mirror sends the arrow to {ONE}. Planning where gates will send the
        arrow is what writing a quantum program is.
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
            <b>A bit</b> is a switch, 0 or 1. Reading it changes nothing.
          </li>
          <li>
            <b>A qubit</b> is an arrow. Measuring it gives 0 or 1 at random, with chances equal to the squared
            shadows, and it moves the arrow onto the answer.
          </li>
          <li>
            <b>Arrows with the same odds can differ.</b> A gate such as H can turn that hidden difference into
            answers you can see.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: this chapter drew the arrow with ordinary numbers. A real qubit's state can also carry
          a twist called a phase, which needs complex numbers and a sphere instead of a half circle. An arrow
          flipped to point the opposite way is the same qubit, which is why the half circle is enough here.
          Later chapters add the rest.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'You know what a qubit is.',
  text: 'A switch shows one of two settings. A qubit is an arrow, and measuring it gives 0 or 1 with odds set by where the arrow points. Gates move the arrow before you look. That is the idea every later chapter builds on.',
}

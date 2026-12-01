import Choice from '../player/Choice'
import { DialGates, DialPuzzle, DialTurn, HLens, SameShadows } from './TheHiddenAngleWidgets'

// Q-Path chapter 6: the hidden angle. The first chapter of unit 2, for a
// reader who has done unit 1. The arc: two arrows with the same shadows can
// still differ (chapter 2's plus and minus); the sign that told them apart
// is one setting of a whole dial, the phase, which measuring cannot see; S
// and T turn the dial by a quarter and an eighth; H turns the dial into
// odds, so it can be read after all; and a qubit therefore needs two
// numbers, the lean and the dial, of which measuring reveals only the lean,
// and only as a chance. Chapter 7 puts the two numbers on a globe.
//
// The maths is lib/qpathBloch.js, the point on the globe, although the
// globe itself is held back a chapter: here only the dial is drawn.

const ZERO = <span className="qpc-ket">|0⟩</span>
const ONE = <span className="qpc-ket">|1⟩</span>
const PLUS = <span className="qpc-ket">|+⟩</span>
const MINUS = <span className="qpc-ket">|−⟩</span>

/* ── The steps ───────────────────────────────────────────── */

export const STEPS = [
  {
    id: 'same-shadows',
    title: 'Same shadows, different arrows',
    body: (
      <p>
        Chapter 2 left a loose end. Arrow A at 45 degrees and arrow B at minus 45 have the same two shadows,
        apart from a sign, so they give the same odds. Measure each one fifty times and check that nothing tells
        them apart.
      </p>
    ),
    task: 'Measure both arrows',
    render: ({ complete }) => <SameShadows complete={complete} />,
    after: (
      <p>
        Identical counts, as far as any measurement can tell. Yet chapter 3 showed that H sends A to {ZERO} and B
        to {ONE} every time. The sign is real. It is just hidden from a direct look.
      </p>
    ),
  },
  {
    id: 'dial',
    title: 'The sign is one setting of a dial',
    body: (
      <p>
        Think of the sign as a direction the {ONE} shadow carries: plus points right, minus points left. A real
        qubit can carry any direction in between. Here is that direction as a dial, with the two shadows and the
        odds beside it. Drag it all the way round, stopping at the marks.
      </p>
    ),
    task: 'Turn the dial all the way round',
    render: ({ complete }) => <DialTurn complete={complete} need={6} />,
    after: (
      <p>
        The shadows stay the same length and the odds never move. This dial is the <b>phase</b>, the hidden
        angle. The sign of unit 1 was the dial at 0 and at 180, and nothing more.
      </p>
    ),
  },
  {
    id: 'how-many',
    title: 'How many states look the same',
    body: <p>Every setting of the dial is a different state of the qubit, and every one of them gives a fair coin.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="How many different states of a qubit give exactly 50 per cent for 0 and 50 per cent for 1?"
        options={['Two: plus and minus', 'Four: one for each quarter of the dial', 'As many as there are settings of the dial']}
        answer={2}
        hint="The dial turns smoothly. How many places can a hand on a clock face point?"
        why="The dial can point anywhere, so there is a whole circle of states that measure the same. Unit 1 drew only two of them."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'dial-gates',
    title: 'Gates that turn the dial',
    body: (
      <p>
        Z flipped plus to minus, which is a half turn of the dial. Smaller turns have gates of their own: S turns
        the dial a quarter, T an eighth. Start from {PLUS}, the dial at the plus mark, and land it on the minus
        mark.
      </p>
    ),
    task: 'Turn the dial to the minus mark with S and T',
    render: ({ complete }) => <DialGates complete={complete} goal={180} />,
    after: (
      <p>
        Two S gates, or four T gates, or an S and two T gates: each adds up to a half turn, which is what Z does.
        A gate that only turns the dial changes no odds, which is why unit 1 could show Z doing nothing until H
        came along.
      </p>
    ),
  },
  {
    id: 'h-lens',
    title: 'H turns the dial into odds',
    body: (
      <p>
        The dial is hidden from a direct measurement, but not from H. Put H after the dial and the odds follow the
        dial setting: the plus mark gives a certain 0, the minus mark a certain 1. Trace what happens in between,
        and find the two settings where H gives a fair coin.
      </p>
    ),
    task: 'Find both dial settings where H gives a fair coin',
    render: ({ complete }) => <HLens complete={complete} wanted={[90, 270]} />,
    after: (
      <p>
        A quarter turn either way. Those two states, a quarter turn from plus, are ones unit 1 could not draw at
        all. The curve is the fringe of chapter 3 again, with the hidden dial as the knob.
      </p>
    ),
  },
  {
    id: 'lens-check',
    title: 'Read the curve',
    body: <p>Use the curve you traced. The chance of 0 after H is halfway between its top and bottom at a quarter turn, and the curve is smooth.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="The dial is at 60 degrees, a third of the way to the minus mark. What is the chance of 0 after H?"
        options={['0.75', '0.5', '0.25', '1']}
        answer={0}
        hint="At 0 the chance is 1, at 90 it is 0.5, at 180 it is 0. Sixty is before the halfway point, and the curve is not a straight line."
        why="The chance of 0 after H is (1 + cos 60°) / 2, which is 0.75. Like the fringe of chapter 3, the curve is a cosine, so a third of the way round the dial is a quarter of the way down the odds."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'two-numbers',
    title: 'Two numbers, one of them hidden',
    body: (
      <p>
        A qubit's state now needs two numbers: how far the arrow leans from {ZERO} towards {ONE}, which sets the
        odds, and where the dial points, which sets nothing you can measure directly.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="You measure a qubit many times, without any gate before the measurement. What do the counts tell you?"
        options={['Both the lean and the dial', 'The lean, as a chance, and nothing about the dial', 'The dial, and nothing about the lean']}
        answer={1}
        hint="Step 2: what moved when you turned the dial?"
        why="Counts give the chance of 1, which fixes the lean. The dial leaves no trace in a direct measurement. To learn it you need a gate like H first, and H trades the dial for the lean."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'puzzle',
    title: 'Puzzle: a certain 1 from the dial alone',
    body: (
      <p>
        Start from {PLUS}. Using only S, T and H, make a program that gives 1 every time. No X, no turn: the dial
        and the lens are all you have.
      </p>
    ),
    task: 'Make the program give 1 every time',
    render: ({ complete }) => <DialPuzzle complete={complete} want={1} />,
    after: (
      <p>
        S, S, H does it: a half turn of the dial takes {PLUS} to {MINUS}, and H sends {MINUS} to {ONE}. The hidden
        angle was moved by gates nobody could see working, and H made the result certain.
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
            <b>A sign was a dial all along.</b> The {ONE} shadow carries a direction, the phase, and plus and minus
            are two of its settings out of a whole circle.
          </li>
          <li>
            <b>The dial is hidden from a direct look.</b> Turning it moves no odds. S and T turn it by a quarter
            and an eighth; Z is a half turn.
          </li>
          <li>
            <b>H reads the dial.</b> After H the odds follow the dial setting on a cosine curve, so a change nobody
            could measure becomes one anybody can.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: the lean and the dial are a latitude and a longitude. Chapter 7 draws the globe they
          belong to.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'You have found the hidden angle.',
  text: 'A qubit carries a lean, which sets the odds, and a dial, which sets nothing a direct measurement can see. Gates turn the dial without a trace, and H turns the dial into odds. Next, the globe that holds both.',
}

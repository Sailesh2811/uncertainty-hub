import Choice from '../player/Choice'
import { AimAxis, AskQuestion, AxisOdds, RunPrediction, SidewaysTwins, ThirdAxis } from './MeasuringSidewaysWidgets'

// Q-Path chapter 9: measuring in a different direction. The last chapter of
// unit 2, for a reader who has done chapter 8. The arc: a measurement is a
// question about one axis of the globe, and so far every question was about
// the pole axis; the front axis is another question, with its own two
// answers; the odds for any question are how far along its axis the point
// sits; a real machine asks only up or down, so it turns the globe first,
// and H before measuring is the front-or-back question; the third axis
// completes the set; a point is certain for at most one of the three; and
// no single question tells two points apart unless they are opposite, which
// the cryptography track builds a key on.
//
// The maths is lib/qpathBloch.js and the figure is player/Globe.jsx.

const ZERO = <span className="qpc-ket">|0⟩</span>
const ONE = <span className="qpc-ket">|1⟩</span>
const PLUS = <span className="qpc-ket">|+⟩</span>
const MINUS = <span className="qpc-ket">|−⟩</span>
const PLUS_I = <span className="qpc-ket">|+i⟩</span>

/* ── The steps ───────────────────────────────────────────── */

export const STEPS = [
  {
    id: 'question',
    title: 'Measuring is asking a question',
    body: (
      <p>
        Every measurement so far asked one question: is the point up or down? The two answers, 0 and 1, are the
        two poles. You can ask a different question: is the point at the front or at the back? Put the qubit at
        {PLUS}, pick that question, and ask twenty copies.
      </p>
    ),
    task: 'Ask the front-or-back question',
    render: ({ complete }) => <AskQuestion complete={complete} wantKey="x" shots={20} />,
    after: (
      <p>
        Up or down, {PLUS} is a fair coin. Front or back, it answers front every single time. The state did not
        change. The question did, and a question has its own pair of answers: the two ends of its axis.
      </p>
    ),
  },
  {
    id: 'axis-odds',
    title: 'The odds follow the chosen axis',
    body: (
      <p>
        For the up-or-down question the odds followed the height. For the front-or-back question they follow how
        far forward the point sits, with the same rule. Find a point that is a fair coin for one question and
        certain for the other.
      </p>
    ),
    task: 'Find a point that is 50/50 up or down and certain front or back',
    render: ({ complete }) => <AxisOdds complete={complete} />,
    after: (
      <p>
        The front point, or the back. Halfway between the poles, so a coin for up or down; at the end of the front
        axis, so certain for front or back. One point, two questions, two different sets of odds.
      </p>
    ),
  },
  {
    id: 'pole-asked',
    title: 'A pole asked sideways',
    body: <p>Use the same rule the other way round.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="The point is at the north pole and you ask front or back. What are the odds?"
        options={['Front every time', 'A fair coin', 'Back every time']}
        answer={1}
        hint="How far forward does the north pole sit? It is neither in front nor behind."
        why="The north pole is on the equator of the front-or-back question, so it is a fair coin for it. A state that is certain for one question is a coin for any question at right angles to it."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'sideways',
    title: 'H then measure is the sideways question',
    body: (
      <p>
        A real machine can only ask up or down. To ask front or back it turns the globe first, so that the front
        axis stands where the pole axis was, and H is exactly that turn. Program A asks front or back. Program B
        applies H and asks up or down. Run both on the same point.
      </p>
    ),
    task: 'Run both programs',
    render: ({ complete }) => <SidewaysTwins complete={complete} start={[60, 0]} shots={100} />,
    after: (
      <p>
        The same counts, with front matching 0 and back matching 1. Every time unit 1 put an H before a
        measurement, it was asking the front-or-back question. Chapter 6's lens was this: H lets a machine that
        can only ask up or down ask sideways instead.
      </p>
    ),
  },
  {
    id: 'predict',
    title: 'Predict the counts',
    body: (
      <p>
        The point is on the equator, 60 degrees round from the front. How far forward does it sit? Cos 60 is 0.5,
        so it is half of the way from the equator of the front axis to its front end.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="One hundred copies are asked front or back. About how many answer front?"
        options={['About 50', 'About 60', 'About 75', 'About 100']}
        answer={2}
        hint="The chance is half of one plus how far forward the point sits. How far forward is cos 60?"
        why="Half of one plus 0.5 is 0.75, so about 75 of the 100. The angle round the dial is 60, but the chance is not 60 per cent: it follows the cosine, as every fringe did."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'run',
    title: 'Now run it',
    body: <p>Press the button and compare the count to your prediction.</p>,
    task: 'Ask the hundred copies',
    render: ({ complete }) => <RunPrediction complete={complete} start={[90, 60]} shots={100} predicted={75} />,
    after: (
      <p>
        About 75, give or take a few. The few is not a mistake in the prediction: a hundred coin tosses never come
        out exactly on the odds. Unit 5 and the sensing track are about that wobble and what it costs.
      </p>
    ),
  },
  {
    id: 'third',
    title: 'The third question',
    body: (
      <p>
        There is a third axis, through the east and west points, and a third question to go with it. Put the
        point at {PLUS_I}, the east point, and find the question it answers the same way every time.
      </p>
    ),
    task: 'Find the question the east point answers every time',
    render: ({ complete }) => <ThirdAxis complete={complete} shots={20} />,
    after: (
      <p>
        East or west. For the other two questions the east point is a coin. Three axes at right angles, three
        questions, and a point is certain for at most one of them.
      </p>
    ),
  },
  {
    id: 'both',
    title: 'Certain twice over',
    body: <p>Think about where a point would have to be.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Can a state be certain for the up-or-down question and certain for the front-or-back question at the same time?"
        options={['Yes, at the front point', 'Yes, at a pole', 'No. It would have to be at a pole and at the front at once']}
        answer={2}
        hint="Certain up or down means at a pole. Certain front or back means at the front or the back. Can one point be both?"
        why="A point on the globe is at the end of one axis at most. Certainty for one question is a coin for every question at right angles to it, which is the uncertainty principle drawn as a globe."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'aim',
    title: 'Any axis you like',
    body: (
      <p>
        A question does not have to be one of the three. Any axis through the globe is a question, with the odds
        following how far along it the point sits. The point is fixed. Aim the axis so that the answer is
        certain.
      </p>
    ),
    task: 'Aim the axis straight through the point',
    render: ({ complete }) => <AimAxis complete={complete} start={[50, 210]} />,
    after: (
      <p>
        Point the axis at the point and the answer is certain. Every state is certain for exactly one question,
        the one whose axis passes through it, and a coin for every question at right angles to that one.
      </p>
    ),
  },
  {
    id: 'tell-apart',
    title: 'Puzzle: tell two states apart',
    body: (
      <p>
        Someone hands you a qubit and says it is either at the north pole, {ZERO}, or at the front, {PLUS}. You
        may ask one question of it.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Which single question tells you which of the two states you were given, every time?"
        options={[
          'Up or down',
          'Front or back',
          'An axis tilted halfway between them',
          'None. No one question separates these two every time',
        ]}
        answer={3}
        hint="For a question to be certain for both states, both would have to sit at the two ends of its axis. Are the north pole and the front opposite each other?"
        why="Only opposite points on the globe are the two answers of one question. The north pole and the front are a quarter turn apart, so whichever axis you pick, at least one of them answers at random some of the time. This is the fact a quantum key is built on, in the cryptography track."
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
            <b>A measurement is a question about an axis.</b> Its two answers are the two ends, and the odds follow
            how far along the axis the point sits.
          </li>
          <li>
            <b>H before measuring asks sideways.</b> A machine that only asks up or down turns the globe first, and
            that is what every H before a measurement was doing in unit 1.
          </li>
          <li>
            <b>Certain for one question, a coin for the ones at right angles.</b> No single question tells two
            states apart unless they are opposite points.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: the three questions are the Z, X and Y measurements, and asking about any axis is
          measuring in that basis. {MINUS} and {ONE} are the minus ends of two of them. Unit 2 is done: the arrow
          is a point on the Bloch sphere, gates are its turns, and measurements are its axes. Unit 3 puts many
          such points side by side.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'You have the whole arrow.',
  text: 'A point on a globe, turns that move it, and questions along any axis, with the odds following how far along the axis the point sits. Unit 3 returns to many qubits with this picture in hand: patterns that double, qubits that steer each other, and a state sent across the room.',
}

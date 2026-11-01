import Choice from '../player/Choice'
import { EquatorTour, HalfToGlobe, LatitudeOdds, MatchTarget, PoleJump } from './TheArrowBecomesASphereWidgets'

// Q-Path chapter 7: the arrow becomes a sphere. For a reader who has done
// chapter 6. The arc: the half circle of unit 1 is one slice of a globe,
// with every angle doubled; the lean is the latitude and sets the odds, the
// dial is the longitude and sets nothing a measurement sees; the equator is
// the dial with four named points on it; at a pole the dial means nothing;
// measuring throws the point to a pole; and two numbers fix the state. The
// globe is the Bloch sphere, named only at the end.
//
// The maths is lib/qpathBloch.js and the figure is player/Globe.jsx.

const ZERO = <span className="qpc-ket">|0⟩</span>
const ONE = <span className="qpc-ket">|1⟩</span>
const PLUS = <span className="qpc-ket">|+⟩</span>
const MINUS = <span className="qpc-ket">|−⟩</span>

/* ── The steps ───────────────────────────────────────────── */

export const STEPS = [
  {
    id: 'half-to-globe',
    title: 'The half circle was a slice',
    body: (
      <p>
        Here is the arrow from unit 1, and next to it the same state drawn on a globe. {ZERO} is the north pole,
        {ONE} the south pole, and the arrow at 45 degrees sits on the equator. Drag the arrow and watch the point.
      </p>
    ),
    task: 'Visit the three marks on the half circle',
    render: ({ complete }) => <HalfToGlobe complete={complete} wanted={[0, 45, -45]} start={20} />,
    after: (
      <p>
        Every angle doubles: 45 on the half circle is 90 from the top of the globe. The arrow at minus 45 is on
        the equator too, round the back. The half circle was the front slice of the globe, and the dial of chapter
        6 is what takes you off that slice.
      </p>
    ),
  },
  {
    id: 'latitude',
    title: 'The odds follow the latitude',
    body: (
      <p>
        The chance of 0 depends only on how far the point is from the north pole. Points at the same height, the
        dashed ring, have the same odds, whatever their dial. Move the point until the chance of 1 is 75 per cent.
      </p>
    ),
    task: 'Find a point with a 75 per cent chance of 1',
    render: ({ complete }) => <LatitudeOdds complete={complete} wantOne={0.75} start={[30, 40]} />,
    after: (
      <p>
        120 degrees from the top, two thirds of the way to {ONE}. The chance of 0 is half of one plus the point's
        height above the equator, counting the equator as 0 and the north pole as 1. The height is all that
        measuring can see.
      </p>
    ),
  },
  {
    id: 'same-ring',
    title: 'Same ring, same odds',
    body: <p>Two states on the same dashed ring differ only in their dial.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Two points sit on the same ring, one at the front of the globe and one at the back. How do their odds compare?"
        options={['The front one gives more zeros', 'The same odds exactly', 'It depends on the size of the ring']}
        answer={1}
        hint="What did the odds bar do in chapter 6 while you turned the dial?"
        why="The odds come from the height alone. Front and back of the same ring are the plus and minus of chapter 2 at that height: the same counts, a different dial."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'equator',
    title: 'The equator is the dial',
    body: (
      <p>
        On the equator the point is a fair coin whatever its dial, and the dial is now a longitude. Four points on
        it have names: {PLUS} at the front, {MINUS} at the back, and two new ones at the sides, written |+i⟩ and
        |−i⟩. Turn the dial and visit all four.
      </p>
    ),
    task: 'Visit the four named points on the equator',
    render: ({ complete }) => <EquatorTour complete={complete} />,
    after: (
      <p>
        The sign of unit 1 was the front and back of the equator. The two side points are a quarter turn away,
        the states chapter 6 found where H gives a coin. The letter i in their names is the mark of a quarter
        turn, and that is all it means here.
      </p>
    ),
  },
  {
    id: 'pole',
    title: 'What the dial does at a pole',
    body: <p>Think about where the dial takes a point that sits exactly at the north pole.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="The point is at the north pole and you turn the dial. What happens?"
        options={['It moves along the equator', 'Nothing: at a pole every dial setting is the same point', 'It flips to the south pole']}
        answer={1}
        hint="The dial is a longitude. Where do all the longitude lines meet?"
        why="Every longitude passes through the pole, so the dial has nothing to set there. A qubit that reads 0 every time has no hidden angle, which is why unit 1 could start from |0⟩ without ever mentioning one."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'collapse',
    title: 'Measuring throws the point to a pole',
    body: (
      <p>
        Chapter 1 showed the arrow landing on {ZERO} or {ONE} when measured. On the globe that is a jump to a
        pole. Measure fresh copies of the same point and watch where each one lands.
      </p>
    ),
    task: 'Measure eight fresh copies',
    render: ({ complete }) => <PoleJump complete={complete} need={8} start={[60, 300]} />,
    after: (
      <p>
        A pole every time, with the odds set by the height. The dotted point is where the copy was. Wherever it
        was on its ring, the answer lands on the same two poles, so the dial leaves no trace.
      </p>
    ),
  },
  {
    id: 'thousand',
    title: 'What a thousand measurements know',
    body: <p>Each measurement gives one bit. Many of them pin down a chance.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="After a thousand measurements of fresh copies of the same point, what do you know?"
        options={['The ring it sits on, closely, and nothing about where on the ring', 'The exact point', 'Nothing, since every answer is random']}
        answer={0}
        hint="The counts give the chance of 1. The chance fixes the height. What does the height not fix?"
        why="A thousand answers pin the chance of 1 to within a few per cent, which pins the height and so the ring. The dial is not in the counts. To learn it you need a gate first, which is the next chapter."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'target',
    title: 'Puzzle: land on the target',
    body: (
      <p>
        A ring marks a target point. Set how far south the point sits, then its dial, until it is inside the
        ring. The point starts at the north pole.
      </p>
    ),
    task: 'Put the point inside the target ring',
    render: ({ complete }) => <MatchTarget complete={complete} target={[60, 240]} tolerance={5} />,
    after: (
      <p>
        Sixty degrees from the top and 240 round the dial. Two numbers, and the state is fixed: that is every
        state one qubit can be in, one point each.
      </p>
    ),
  },
  {
    id: 'name',
    title: 'Two numbers, one globe',
    body: <p>Latitude and longitude fix a place on the earth. The same two numbers fix a state of a qubit.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="How many numbers does it take to say which state a single qubit is in?"
        options={['One, the chance of 1', 'Two, the lean and the dial', 'Four, one for each pattern']}
        answer={1}
        hint="The chance of 1 fixes the ring. What else did the target puzzle need?"
        why="The lean and the dial, a latitude and a longitude. This globe is called the Bloch sphere, and from here on every state of one qubit is a point on it."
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
            <b>The half circle was the front slice of a globe.</b> Every angle on it doubles: 45 is the equator,
            90 is the south pole.
          </li>
          <li>
            <b>The odds follow the height.</b> {ZERO} at the north pole, {ONE} at the south, a fair coin anywhere on
            the equator, and the dial is the longitude round it.
          </li>
          <li>
            <b>Measuring is a jump to a pole.</b> The counts tell you the ring and nothing about where on it.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: the globe is the Bloch sphere. The point's height is cos of the lean, and the chance of
          0 is half of one plus that height. Opposite points on the globe are the two answers of one question,
          which chapter 9 uses.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'The arrow is a point on a globe.',
  text: 'The lean is its latitude and sets the odds; the dial is its longitude and hides from a direct look. Next, every gate you know becomes a turn of this globe.',
}

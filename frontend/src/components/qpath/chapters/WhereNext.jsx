import { Link } from 'react-router-dom'
import Choice from '../player/Choice'
import { bestRounds, groverChance } from '../../../lib/qpathMany'
import { CourseMap, TrackDoors, UnitsDone } from './WhereNextWidgets'

// Q-Path chapter 24: where next. The last chapter of the spine, and a map
// rather than a lesson. The arc: the six units the reader has finished;
// three questions that reach back across the spine (a state is certain for
// one question, H before CNOT makes the pair, two rounds find one box in
// eight); each unit's ideas linked to the /learn courses that take them
// further; and the six specialisation tracks, each a door to its first
// chapter. The finale points at "Choose your path" on /path.
//
// The Grover numbers come from lib/qpathMany.js; the units, chapters and
// tracks from lib/qpathChapters.js; the course names from lib/courses.js.

const ROUNDS = bestRounds(3)
const CHANCE = Math.round(groverChance(3, 0, ROUNDS) * 100)
const ONE_ROUND = Math.round(groverChance(3, 0, 1) * 100)

/* ── The steps ───────────────────────────────────────────── */

export const STEPS = [
  {
    id: 'units',
    title: 'Six units, read',
    body: (
      <p>
        You started with one arrow on a half circle. Here is everything since, one line per unit. Each line is a
        set of ideas you have used with your own hands.
      </p>
    ),
    free: true,
    task: '',
    render: () => <UnitsDone />,
    after: (
      <p>
        Qubits, phase, entanglement, algorithms, noise and a real program. That is the whole outline of the
        subject; what is left is depth.
      </p>
    ),
  },
  {
    id: 'certain',
    title: 'A look back: questions',
    body: (
      <p>
        Three questions, one from each end of the path. The first is about measuring. A point on the front of the
        globe, the state called plus, is a fair coin when you ask it up or down.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Which question does the front point answer the same way every time?"
        options={['Up or down', 'Front or back', 'East or west']}
        answer={1}
        hint="A point is certain only for the question whose axis it sits on. Which axis runs through the front?"
        why="It sits on the front-or-back axis, so that question always answers front. Up or down and east or west are both fair coins for it. Every state is certain for exactly one question, and a coin for the ones at right angles to it."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'order',
    title: 'A look back: the pair',
    body: <p>The second is about two qubits. Both start at 0, and you want 00 and 11 half each, never 01 or 10.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Which program makes the agreeing pair from 00?"
        options={['CNOT, then H on the first qubit', 'H on the first qubit, then CNOT', 'H on both qubits']}
        answer={1}
        hint="A CNOT on 00 does nothing, because its control reads 0. What has to happen to the control first?"
        why="H turns the control into a fair coin, and the CNOT then copies it onto the second qubit, so the two always agree. CNOT first does nothing at all, and H on both gives all four patterns a quarter each."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'rounds',
    title: 'A look back: the search',
    body: (
      <p>
        The third is about amplification. Eight boxes, one marked, three qubits. Each round flips the marked sign
        and reflects about the mean.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="How many rounds give the best chance of finding the marked box?"
        options={['1', String(ROUNDS), '8']}
        answer={1}
        hint="One round is not enough to peak, and too many rounds overshoot. The best count grows like the square root of the boxes."
        why={`${ROUNDS} rounds bring the marked box to about ${CHANCE} percent, against ${ONE_ROUND} percent after one. Eight rounds would be like opening every box, and by then the chance has swung down and back up more than once.`}
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'map',
    title: 'Where each idea goes deeper',
    body: (
      <p>
        Every unit on this path is the start of a full course on the Learn page. The courses use the same ideas
        with the mathematics written out. Follow a link to see a course's lessons.
      </p>
    ),
    free: true,
    task: '',
    render: () => <CourseMap />,
    after: (
      <p>
        A course is the same idea with the algebra in. The pictures you built here are what the algebra
        describes.
      </p>
    ),
  },
  {
    id: 'tracks',
    title: 'Choose your path',
    body: (
      <p>
        The spine ends here. After it come six <b>tracks</b>: short runs of chapters in this same style, each on
        one use of quantum computers, each ending at a course. Pick the one you want.
      </p>
    ),
    free: true,
    task: '',
    render: () => <TrackDoors />,
    after: <p>You can take them in any order, or more than one. Each starts from what you already know.</p>,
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
            <b>The whole outline.</b> One qubit, the hidden angle, many qubits, interference, noise, and a program
            you ran yourself.
          </li>
          <li>
            <b>Where it goes deeper.</b> Each unit leads to a course on the <Link to="/learn">Learn</Link> page, with
            the mathematics written out.
          </li>
          <li>
            <b>What comes next is your choice.</b> Six tracks, from machine learning to error correction, each a
            few chapters long.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: the path used real amplitudes until unit 2 and the Bloch sphere after it, and never wrote
          a complex number. The courses do, and the first of them is the Mathematical Methods course, if the
          algebra is new.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'You finished the path.',
  text: 'Twenty-four chapters, from one arrow to a program of your own. Go back to the path and find "Choose your path" under the last unit: six tracks, each a short run of chapters ending at a course.',
}

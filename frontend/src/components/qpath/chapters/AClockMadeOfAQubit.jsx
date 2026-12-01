import Choice from '../player/Choice'
import { BlindQuestion, FrontReads, HiddenField, QuarterTurn, TickClock } from './AClockMadeOfAQubitWidgets'

// Q-Path, the sensing track, chapter 1: a clock made of a qubit. For a
// reader who has finished unit 2. The arc: a qubit on the equator sits
// still with no field, and a magnetic field turns its hidden dial at a
// steady rate, about ten degrees per microtesla per microsecond; the turn is
// field times wait, so a quarter turn can be made either way; the
// up-or-down question cannot see the dial at all, but the front-or-back
// question reads it as a chance; so a count of front answers after a known
// wait is a measurement of the field, and a longer wait makes the same
// field difference a bigger turn.
//
// The maths is lib/qpathSensing.js (over lib/quantum/magnetometer.js) and
// the figures are player/PhaseDial.jsx and player/Globe.jsx.

const PLUS = <span className="qpc-ket">|+⟩</span>

/* ── The steps ───────────────────────────────────────────── */

export const STEPS = [
  {
    id: 'tick',
    title: 'A field turns the dial',
    body: (
      <p>
        Put a qubit at the front point, {PLUS}, on the equator of the globe. With no magnetic field it stays
        there. In a field, its hidden dial turns at a steady rate, like the hand of a clock. Hold it in a field
        of 10 microtesla (µT) and wait, half a microsecond (µs) at a time.
      </p>
    ),
    task: 'Wait until 3 µs have passed',
    render: ({ complete }) => <TickClock complete={complete} />,
    after: (
      <p>
        The hand moved the same amount every half microsecond: about 50 degrees. A steady turn is a clock, and
        the speed of this clock is set by the field.
      </p>
    ),
  },
  {
    id: 'quarter',
    title: 'Field times wait',
    body: (
      <p>
        The rate is about ten degrees for every microtesla, every microsecond. So the angle the dial turns is ten
        times the field times the wait. A strong field for a short time can match a weak field for a long time.
      </p>
    ),
    task: 'Make the dial turn a quarter turn',
    render: ({ complete }) => <QuarterTurn complete={complete} />,
    after: (
      <p>
        A quarter turn needs field times wait of about 8.9 µT·µs: 9 µT for 1 µs, or 4.5 µT for 2 µs. Only the
        product matters.
      </p>
    ),
  },
  {
    id: 'twice',
    title: 'Twice the field',
    body: <p>Use the rule the other way round.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="A field turns the dial a quarter turn in 1 µs. The field is doubled and the wait kept at 1 µs. How far does the dial turn?"
        options={['A quarter turn', 'A half turn', 'A full turn', 'It does not turn']}
        answer={1}
        hint="The angle is ten times the field times the wait. What happens to it when the field doubles?"
        why="The angle grows in proportion to the field, so twice the field is twice the angle: two quarter turns make a half turn."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'blind',
    title: 'Up or down cannot see it',
    body: (
      <p>
        The dial turned, so the field left its mark on the qubit. Now try to read it with the question you know
        best, up or down. Pick a wait and look at the odds.
      </p>
    ),
    task: 'Look at the odds after two different waits',
    render: ({ complete }) => <BlindQuestion complete={complete} />,
    after: (
      <p>
        A fair coin every time. Turning the dial moves the point round the equator, and every point on the
        equator is halfway between the poles. The up-or-down question is blind to the dial.
      </p>
    ),
  },
  {
    id: 'front',
    title: 'Front or back reads it',
    body: (
      <p>
        The front-or-back question asks how far forward the point sits, and turning the dial moves it forward
        and back. Pick a wait, ask a hundred copies, and repeat at other waits.
      </p>
    ),
    task: 'Ask front or back at three different waits',
    render: ({ complete }) => <FrontReads complete={complete} />,
    after: (
      <p>
        The count of front answers changes with the wait, because it follows how far round the dial has turned.
        The hidden angle is now a number you can count.
      </p>
    ),
  },
  {
    id: 'half',
    title: 'A half turn',
    body: <p>Think about where a half turn takes the point.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="The field and wait are set so that the dial turns exactly half a turn. You ask a hundred copies front or back. About how many answer front?"
        options={['About 100', 'About 50', 'About 0']}
        answer={2}
        hint="A half turn from the front point lands on the opposite side of the equator. Which point is that?"
        why="Half a turn from the front is the back point, |−⟩, which answers back every time. So about none of the hundred answer front."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'hidden',
    title: 'Read a hidden field',
    body: (
      <p>
        Now the field is hidden. You know the wait, 1 µs, and you can ask two hundred copies. Each guess of the
        field predicts a count of front answers. Move the guess until the prediction matches what you measured.
      </p>
    ),
    task: 'Find the hidden field to within 1 µT',
    render: ({ complete }) => <HiddenField complete={complete} />,
    after: (
      <p>
        That is a magnetometer: prepare, wait, ask, count, and turn the count back into a field. The qubit never
        touched a needle or a coil. The field reached it through the dial.
      </p>
    ),
  },
  {
    id: 'longer',
    title: 'Telling 6 from 7',
    body: <p>Two fields are close together. Think about what the wait does to the difference between them.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="You need to tell a 6 µT field from a 7 µT field. Which wait makes that easier?"
        options={['0.5 µs', '1 µs', '3 µs', 'The wait makes no difference']}
        answer={2}
        hint="How many degrees apart do the two dials end up after each wait? The rate is ten degrees per microtesla per microsecond."
        why="After 3 µs the two dials are about 30 degrees apart, against 10 degrees after 1 µs, so the counts differ by much more. A longer wait magnifies a small difference in field, up to a limit the next chapters find."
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
            <b>A field turns the dial at a steady rate.</b> The angle is about ten degrees per microtesla per
            microsecond, so it is the field times the wait.
          </li>
          <li>
            <b>Up or down is blind to the dial.</b> Every point on the equator is a fair coin for it; the
            front-or-back question reads the angle as a chance.
          </li>
          <li>
            <b>A count is a measurement of the field.</b> Prepare, wait, ask many copies, and turn the fraction of
            front answers back into a field.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: the steady turn is called precession, and its rate is the Larmor frequency, 28 MHz per
          millitesla for an electron spin such as the one in a nitrogen vacancy (NV) centre in diamond. Ten
          degrees per µT per µs is that rate in these units. Prepare, wait and ask sideways is a Ramsey
          measurement, the subject of the next chapter.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'A qubit can tell the time, and the field.',
  text: 'A field turns the hidden dial at a steady rate, the front-or-back question turns the angle into a count, and the count gives back the field. Next: the whole sequence as one fringe, and where on it a sensor is most sensitive.',
}

import { Link } from 'react-router-dom'
import { COURSES } from '../../../lib/courses'
import Choice from '../player/Choice'
import { ClockLock, FallingAtom, OdmrDips, OrderMoves, SensorScale } from './SensorsInTheWildWidgets'

// Q-Path, the sensing track, chapter 5: sensors in the wild. The last
// chapter of the track. The arc: every sensor so far was four moves,
// prepare, wait, turn back, measure; a diamond's NV centre reads a field as
// the gap between two dips in its glow; an atomic clock reads a frequency
// offset off a Ramsey fringe and steers onto its centre, and a longer free
// wait makes the fringe narrower; a cloud of falling atoms reads gravity the
// same way, with the dial turned by the fall; and a sensor is picked by how
// small a signal it can reach. What changes from one sensor to the next is
// only what turns the dial.
//
// The maths is components/chapters/figures/nvMath.js and
// lib/quantum/fieldSensors.js; the figures are player/Plot.jsx, the cards
// and the tables.

const SENSING = COURSES.find((c) => c.key === 'sensing')

/* ── The steps ───────────────────────────────────────────── */

export const STEPS = [
  {
    id: 'four-moves',
    title: 'The four moves',
    body: (
      <p>
        Every sensor in this track did the same four things in the same order. Before meeting real machines, put
        the four moves in order.
      </p>
    ),
    task: 'Tap the four moves in order',
    render: ({ complete }) => <OrderMoves complete={complete} />,
    after: (
      <p>
        Prepare, wait, turn back, measure. The machines below look nothing alike, and every one of them runs these
        four moves.
      </p>
    ),
  },
  {
    id: 'odmr',
    title: 'Diamond: two dips in the glow',
    body: (
      <p>
        A nitrogen vacancy (NV) centre is a defect in diamond that holds one spin, a qubit. Shine green light on it
        and it glows red; at two microwave frequencies the glow dips. A magnetic field pushes the two dips apart, 28
        MHz for every millitesla on each side. Set the field.
      </p>
    ),
    task: 'Make the dips 0.10 GHz apart',
    render: ({ complete }) => <OdmrDips complete={complete} />,
    after: (
      <p>
        1.8 mT. The gap is twice 0.028 GHz per millitesla times the field, so the field is the gap divided by
        0.056. The same rate as the dial in chapter 1, read off a glow.
      </p>
    ),
  },
  {
    id: 'odmr-choice',
    title: 'Read a field off the dips',
    body: <p>Use the rule the other way round.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="The two dips are 0.28 GHz apart. What is the field?"
        options={['1 mT', '5 mT', '10 mT', '28 mT']}
        answer={1}
        hint="Divide the gap by 0.056 GHz per millitesla."
        why="0.28 divided by 0.056 is 5, so the field is 5 mT. A diamond chip a few micrometres across reads it, at room temperature."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'clock',
    title: 'A clock: steer onto the fringe',
    body: (
      <p>
        The second is defined by caesium atoms: 9,192,631,770 turns of their dial. An atomic clock runs an
        oscillator, uses it to drive the atoms through the four moves, and reads a fringe. An error signal says
        which way the oscillator is off. Steer it until the signal is nearly zero.
      </p>
    ),
    task: 'Steer the error signal to 0.16 or less',
    render: ({ complete }) => <ClockLock complete={complete} />,
    after: (
      <p>
        Locked onto the centre of the fringe. A real clock does this steering on its own, cycle after cycle, and
        counts the oscillator's turns to tell the time.
      </p>
    ),
  },
  {
    id: 'clock-choice',
    title: 'Why atoms are thrown upwards',
    body: <p>Recall what a longer wait did to the fringe in chapter 2.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="A caesium fountain throws the atoms upwards so that half a second passes between the two pulses. Why not a few milliseconds?"
        options={[
          'So the atoms cool down',
          'A longer free wait makes the fringe narrower, so a smaller offset shows',
          'So more atoms can be counted',
        ]}
        answer={1}
        hint="In chapter 2, a longer wait squeezed the fringe. What does a narrower fringe do for a small offset?"
        why="The fringe is one over twice the wait wide: 1 Hz for half a second, against 50 Hz for ten milliseconds. A narrower fringe turns the same small offset into a bigger change of count."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'falling',
    title: 'Falling atoms weigh the Earth',
    body: (
      <p>
        Drop a cloud of atoms and hit it with three laser pulses: split, mirror, recombine. While it falls, gravity
        turns the atoms' dial, and the turn grows with the square of the time between pulses. Gravity is a little
        weaker a little higher up, so the sensor can tell its own height. Lengthen the fall.
      </p>
    ),
    task: 'Make one shot tell a height change under 1 cm',
    render: ({ complete }) => <FallingAtom complete={complete} />,
    after: (
      <p>
        At a tenth of a second the dial turns about 251,500 times, and one shot notices 4 mm of height. Such
        gravimeters map rock, water and tunnels under the ground.
      </p>
    ),
  },
  {
    id: 'scale',
    title: 'Which sensor for which signal',
    body: (
      <p>
        Sensors differ in how small a field they can reach in a second of shots, measured in tesla per root hertz.
        Match each signal to a sensor that can see it.
      </p>
    ),
    task: 'Find a sensor that reaches each signal',
    render: ({ complete }) => <SensorScale complete={complete} />,
    after: (
      <p>
        The Earth's field is easy for all of them. A heartbeat needs a large crowd of NV centres read together, or better, and a
        brain needs a superconducting loop or a heated vapour of atoms. Smaller signals cost colder or stranger
        machines.
      </p>
    ),
  },
  {
    id: 'differs',
    title: 'One idea, many machines',
    body: <p>Look back at the three machines.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="A diamond magnetometer, a caesium clock and an atom gravimeter. What is really different between them?"
        options={[
          'Only what turns the dial: a magnetic field, a frequency offset, gravity',
          'They use different rules for measuring',
          'Only the clock uses a qubit',
        ]}
        answer={0}
        hint="Run through the four moves for each. Which move changes from machine to machine?"
        why="Each prepares a qubit, lets something turn its dial, turns back and counts. What does the turning is what the sensor measures; the shot noise, the fringe and the memory time are the same story in each."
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
            <b>Every quantum sensor is four moves.</b> Prepare, wait, turn back, measure; only what turns the dial
            changes.
          </li>
          <li>
            <b>Diamond, clocks and falling atoms are all at work.</b> A field splits the NV dips, a clock steers onto
            its fringe, gravity turns a falling atom's dial.
          </li>
          <li>
            <b>The smallest signals need the most care.</b> A heartbeat or a thought needs many spins read together, cold
            superconductors or heated vapour.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: reading the NV dips is optically detected magnetic resonance (ODMR). The SI second is
          9,192,631,770 periods of the caesium 133 hyperfine transition. An atom gravimeter's phase is k g T², with
          k, the effective wavenumber, set by the laser's wavelength. A SQUID is a superconducting loop with Josephson junctions, and
          SERF is a spin-exchange-relaxation-free atomic vapour magnetometer. The whole story, with the physics in
          full, is the <Link to={`/learn?course=${SENSING.key}`}>{SENSING.short}</Link> course.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'You have finished the sensing track.',
  text: `A qubit is a clock, a field turns it, a fringe reads it, shots and memory limit it, linking can beat the square root for a while, and diamonds, clocks and falling atoms do all of this today. The ${SENSING.short} course takes it further.`,
}

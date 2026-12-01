import Choice from '../player/Choice'
import { BiasTwins, RamseySteps, SlopeProbe, TraceFringe, WrapPuzzle } from './TheFringeThatReadsAFieldWidgets'

// Q-Path, the sensing track, chapter 2: the fringe that reads a field. For a
// reader who has done chapter 1. The arc: the sensing sequence is three
// gates, H, a dial turn set by the field, H, and the second H turns the dial
// angle into a height up or down can see; the chance of 0 against the field
// is a fringe that repeats every full turn; the fringe is steepest halfway
// down, where a small change of field is the biggest change of count; a
// known extra quarter turn (S) moves a field near zero onto that steep part;
// and because the fringe repeats, two fields a full turn apart give the same
// count, which a shorter wait tells apart and a longer one makes finer.
//
// The maths is lib/qpathSensing.js and lib/qpathBloch.js; the figures are
// player/Globe.jsx, player/Plot.jsx and player/Counts.jsx.

const ZERO = <span className="qpc-ket">|0⟩</span>

/* ── The steps ───────────────────────────────────────────── */

export const STEPS = [
  {
    id: 'sequence',
    title: 'The whole sequence',
    body: (
      <p>
        Chapter 1 read the dial with the front-or-back question. A real machine asks only up or down, so it adds an
        H at the end, as unit 2 showed. Start at {ZERO}: H, then the wait in a 10 µT field for 1 µs, then H.
        Step through it.
      </p>
    ),
    task: 'Run all three steps of the sequence',
    render: ({ complete }) => <RamseySteps complete={complete} />,
    after: (
      <p>
        Split, wait, recombine. The first H puts the qubit on the equator where the field can turn it; the second H
        turns that angle into a height, and the height is the chance of 0: 41 per cent here.
      </p>
    ),
  },
  {
    id: 'trace',
    title: 'Trace the fringe',
    body: (
      <p>
        Keep the wait at 1 µs and change the field. Each field gives one chance of 0. Plot the chance for fields
        from 0 to 36 µT and watch the shape it makes.
      </p>
    ),
    task: 'Trace twelve points of the curve',
    render: ({ complete }) => <TraceFringe complete={complete} />,
    after: (
      <p>
        A wave: the chance falls from 1 to 0 and climbs back to 1 by 36 µT, where the dial has made one full
        turn. This curve is called a fringe, and reading a field off it is the whole job of a sensor.
      </p>
    ),
  },
  {
    id: 'period',
    title: 'A longer wait',
    body: <p>The fringe repeats once for every full turn of the dial.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="At a wait of 1 µs the fringe repeats every 35.7 µT. At a wait of 2 µs, how often does it repeat?"
        options={['Every 71.4 µT', 'Every 35.7 µT', 'Every 17.8 µT']}
        answer={2}
        hint="A full turn needs field times wait of 35.7 µT·µs. With twice the wait, how much field makes that product?"
        why="With twice the wait, half the field makes the same full turn, so the fringe repeats every 17.8 µT. A longer wait squeezes the fringe, which makes it steeper."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'slope',
    title: 'Where the fringe is steep',
    body: (
      <p>
        A sensor is useful where a small change of field makes a big change of count. On a flat part of the fringe
        a field can move and the chance hardly notices. Pick a home field and see how far 1 µT more moves the
        chance.
      </p>
    ),
    task: 'Find a home field where 1 µT moves the chance by 0.08 or more',
    render: ({ complete }) => <SlopeProbe complete={complete} />,
    after: (
      <p>
        Halfway down the fringe, near 9 µT, where the dial has made a quarter turn. At the top, near 0 µT, the
        same 1 µT moved the chance by less than 0.01. How steep the fringe is at the home field is called the
        responsivity.
      </p>
    ),
  },
  {
    id: 'bias-choice',
    title: 'A field near zero',
    body: <p>The field you want to measure is tiny, close to 0 µT, where the fringe is flat.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="How can the sensor read a field near zero on the steep part of the fringe?"
        options={[
          'Ask more copies',
          'Add a known quarter turn of the dial, so zero field already sits halfway down',
          'Wait for zero microseconds',
        ]}
        answer={1}
        hint="The steep part is where the dial has turned a quarter turn. Could you make that quarter turn some other way than with the field?"
        why="A gate can turn the dial a known quarter turn (S does exactly that), and the field then adds its small turn on top, right where the fringe is steepest. This is called biasing to the slope."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'bias',
    title: 'The bias in action',
    body: (
      <p>
        A field of 1 µT for 1 µs turns the dial about 10 degrees. Program A is the plain sequence. Program B adds S,
        a known quarter turn, before the last H. Run both and compare how far the field moved each count.
      </p>
    ),
    task: 'Run both programs',
    render: ({ complete }) => <BiasTwins complete={complete} />,
    after: (
      <p>
        In A almost every copy says 0 with or without the field, so 1 µT is lost in the noise. In B the field moves
        the chance by about 9 points. Same field, same wait: the bias decided whether it could be seen.
      </p>
    ),
  },
  {
    id: 'wrap',
    title: 'Puzzle: two fields, one count',
    body: (
      <p>
        Because the fringe repeats, two fields a whole turn apart look the same. Run a 3 µT field and a 38.7 µT
        field at 1 µs, then run them again with a shorter wait.
      </p>
    ),
    task: 'Run both fields at 1 µs and at 0.5 µs or less',
    render: ({ complete }) => <WrapPuzzle complete={complete} />,
    after: (
      <p>
        At 1 µs the counts agree, because 38.7 µT turns the dial one full turn more than 3 µT. A shorter wait
        turns both by less, the extra turn no longer fits, and the two fields come apart.
      </p>
    ),
  },
  {
    id: 'finest',
    title: 'The longest safe wait',
    body: <p>Longer waits make a steeper fringe, but a field that turns the dial past a half turn becomes ambiguous.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="The field is somewhere between 0 and 5 µT. Which is the longest wait that still never turns the dial more than half a turn?"
        options={['1 µs', '3 µs', '5 µs', '10 µs']}
        answer={1}
        hint="At 5 µT the dial turns about 50 degrees per µs. How many microseconds until 180 degrees?"
        why="At 3 µs the strongest field turns the dial about 151 degrees, still short of a half turn. At 5 µs it would turn 252 degrees and land on a count a weaker field also gives. Real sensors often run a short wait to find the turn and a long one to refine it."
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
            <b>Split, wait, recombine.</b> H, the field's dial turn, H: the chance of 0 against the field is a
            fringe that repeats every full turn.
          </li>
          <li>
            <b>Read on the slope.</b> The fringe is steepest halfway down, and a known quarter turn puts a small
            field there.
          </li>
          <li>
            <b>A longer wait is finer and less safe.</b> It squeezes the fringe, so fields a whole turn apart start
            to look the same.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: this sequence is Ramsey interferometry, named after Norman Ramsey, whose separated
          oscillating fields run every caesium clock. The steepness is the responsivity, the known extra turn is
          the bias point, and two fields that give one count differ by a phase of 2π, which is called the phase
          ambiguity.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'You can read a field off a fringe.',
  text: 'Split, wait and recombine, read on the steep part, and keep the turn short of half a circle. Next: every count wobbles, and the wobble sets how finely any of this can work.',
}

import Choice from '../player/Choice'
import { BestWait, ErrorBarPlot, EightRuns, FadingFringe, ShotsLadder } from './NoiseSetsTheLimitWidgets'

// Q-Path, the sensing track, chapter 3: noise sets the limit. For a reader
// who has done chapters 1 and 2. The arc: the same field and wait, asked of
// a hundred copies eight times, gives eight different counts, because each
// copy is a coin toss; the wobble of a count of N is about the square root
// of N times a half, so the fraction wobbles by one over twice the root of
// N; four times the shots halves the wobble, and the field error bar falls
// the same way; but the qubit forgets its dial as it waits, so the fringe
// fades and a longer wait stops helping; the best wait sits just under the
// memory time, and a longer memory is the way to a finer sensor.
//
// The maths is lib/qpathSensing.js (over lib/quantum/magnetometer.js and
// ramsey.js); the figures are the dot strip, player/Plot.jsx and Globe.

/* ── The steps ───────────────────────────────────────────── */

export const STEPS = [
  {
    id: 'eight-runs',
    title: 'The same run, eight times',
    body: (
      <p>
        Set the field and the wait so the dial makes exactly a quarter turn. Then the chance of front is exactly 50
        per cent. Ask a hundred copies, and do it again, eight times in all. Each dot is one run.
      </p>
    ),
    task: 'Run eight batches of a hundred',
    render: ({ complete }) => <EightRuns complete={complete} />,
    after: (
      <p>
        Nothing changed between runs, yet the counts did. Each copy answers like a coin toss, and a hundred coin
        tosses rarely land on exactly fifty. This wobble is called projection noise.
      </p>
    ),
  },
  {
    id: 'how-big',
    title: 'How big is the wobble',
    body: (
      <p>
        For a fair coin tossed N times, the count wobbles by about half the square root of N. Here N is a
        hundred.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="About how far does a count of front answers out of a hundred usually land from 50?"
        options={['About 1', 'About 5', 'About 25', 'About 50']}
        answer={1}
        hint="Half the square root of a hundred. The square root of 100 is 10."
        why="Half of the square root of 100 is 5, so most runs land between 45 and 55. That matches the spread of your eight dots."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'ladder',
    title: 'More shots, a smaller wobble',
    body: (
      <p>
        A sensor reads the fraction of front answers, so what matters is the wobble of the fraction. Run twenty
        batches at each size and compare the spread you measure with the rule: the square root of 0.25 divided by
        the number of shots.
      </p>
    ),
    task: 'Run all four sizes',
    render: ({ complete }) => <ShotsLadder complete={complete} />,
    after: (
      <p>
        Each step is four times the shots and half the spread. The fraction gets steadier only as the square root
        of the shots grows, never faster.
      </p>
    ),
  },
  {
    id: 'error-bar',
    title: 'The error bar on the field',
    body: (
      <p>
        On the steep part of the fringe, a wobble in the fraction is a wobble in the field you read off it. Move
        along the number of shots and see how well a 1 µs sensor knows the field. The scales are logarithmic, so
        each tick is ten times the last.
      </p>
    ),
    task: 'Look at 100 shots and at 1000 shots',
    render: ({ complete }) => <ErrorBarPlot complete={complete} />,
    after: (
      <p>
        A hundred shots give about ±0.57 µT; a thousand give about ±0.18 µT; ten thousand give ±0.057 µT. Ten times
        the shots buys about three times the precision.
      </p>
    ),
  },
  {
    id: 'thirty',
    title: 'Thirty times finer',
    body: <p>Use the square root rule.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="One shot gives a field error of about 5.7 µT. About how many shots make it thirty times smaller?"
        options={['About 30', 'About 1,000', 'About 30,000', 'About 1,000,000']}
        answer={1}
        hint="The error falls as one over the square root of the shots. What number has a square root of about 30?"
        why="The square root of 1,000 is about 32, so a thousand shots make the error about thirty times smaller, 0.18 µT. Each extra factor of ten in precision costs a hundred times the shots. This is the standard quantum limit."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'fading',
    title: 'The fringe fades',
    body: (
      <p>
        Chapter 2 said a longer wait makes a steeper fringe. But a real qubit slowly forgets its dial: tiny
        random fields nudge each copy a different way, and the copies drift apart. Make the wait longer and watch
        the arrow and the fringe.
      </p>
    ),
    task: 'Push the wait to 4 µs or more',
    render: ({ complete }) => <FadingFringe complete={complete} />,
    after: (
      <p>
        The arrow shrinks inside the globe and the fringe flattens towards one half. At 4 µs it is two per cent of
        its height: the copies have forgotten the dial, and no count can read a field off a flat line.
      </p>
    ),
  },
  {
    id: 'best-wait',
    title: 'The best wait',
    body: (
      <p>
        A short wait gives a small turn; a long wait gives a faded fringe. Somewhere between, the field error is
        smallest. This qubit forgets with a memory time of 2 µs. Find the best wait for a thousand shots.
      </p>
    ),
    task: 'Find the wait with the smallest field error',
    render: ({ complete }) => <BestWait complete={complete} />,
    after: (
      <p>
        About 1.4 µs, the memory time divided by the square root of two, where the error is 0.21 µT. Wait less and
        you waste turn; wait more and you waste fringe.
      </p>
    ),
  },
  {
    id: 'memory',
    title: 'A longer memory',
    body: <p>The best wait was set by the memory time.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="A better diamond keeps the dial for 20 µs instead of 2 µs. With a thousand shots at its own best wait, how much finer is it?"
        options={['The same', 'About three times finer', 'About ten times finer', 'About a hundred times finer']}
        answer={2}
        hint="The best wait grows with the memory, and the turn grows with the wait. How much longer can it wait?"
        why="Ten times the memory allows ten times the wait, so ten times the turn for the same field, with the same shots: about ten times finer. That is why sensor builders chase memory time as hard as they chase shots."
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
            <b>Every count wobbles.</b> Each copy is a coin toss, so a count of N wobbles by about half the square
            root of N.
          </li>
          <li>
            <b>Precision grows as the square root of the shots.</b> Ten times finer costs a hundred times the
            shots.
          </li>
          <li>
            <b>The memory time sets the best wait.</b> The fringe fades as the qubit forgets, and the best wait is
            just under the memory time.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: the wobble is projection noise, and the square root rule is the standard quantum limit.
          The memory time for this kind of forgetting is called T2*. Sensors quote their precision in tesla per
          root hertz, the field error after one second of shots, because it falls as the square root of the
          time spent.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'You know what limits a sensor.',
  text: 'Every count wobbles, the wobble falls only as the square root of the shots, and the fringe fades as the qubit forgets. Next: link the qubits together and the square root rule can be beaten.',
}

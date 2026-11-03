import { bestRounds } from '../../../lib/qpathMany'
import Choice from '../player/Choice'
import { MarkBySign, MeasureShots, OpenBoxes, ReflectStep, RepeatRounds } from './SearchingByAmplificationWidgets'

// Q-Path chapter 15: searching by amplification. The second chapter of unit
// 4, for a reader who has done chapter 14. The arc: eight boxes and no clue,
// so opening them costs four and a half on average and a thousand boxes
// cost five hundred; a box that writes the answer as a sign marks the prize
// on one of eight equal bars without moving a chance; reflecting every bar
// about their average swings the marked one up, because it was the only
// one below the line; ask and reflect again and the chance climbs, peaks,
// and then falls, so the number of rounds is chosen in advance; a million
// boxes take about 785 rounds against 500,000 opens; a hundred copies
// measured at the peak land on the prize about 95 times; and the honest
// frame: a square root, not an exponential, and the box must be a circuit
// that recognises the answer, not a list.
//
// The maths is lib/qpathMany.js (signFlip, diffusion, groverChance,
// bestRounds); the figures are in SearchingByAmplificationWidgets.jsx.

const MILLION_ROUNDS = Math.round((Math.PI / 4) * Math.sqrt(1_000_000))
const EIGHT_BEST = bestRounds(3)
const PAST_PEAK = EIGHT_BEST + 1

/* ── The steps ───────────────────────────────────────────── */

export const STEPS = [
  {
    id: 'open-boxes',
    title: 'Eight boxes, one prize',
    body: (
      <p>
        One of these eight boxes holds a prize, and nothing on the outside says which. The only way to find it is
        to open boxes. Open them until you have it, and count how many it took.
      </p>
    ),
    task: 'Open boxes until you find the prize',
    render: ({ complete }) => <OpenBoxes complete={complete} />,
    after: (
      <p>
        Sometimes one open, sometimes eight. Over many games the average is four and a half, a little over half
        the boxes, and no cleverness changes that when there is no clue.
      </p>
    ),
  },
  {
    id: 'thousand',
    title: 'A thousand boxes',
    body: <p>Same game, bigger room.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="With 1,000 boxes and no clue, about how many opens does it take on average?"
        options={['About 10', 'About 500', 'About 1,000']}
        answer={1}
        hint="With eight boxes the average was four and a half. Scale that up."
        why="On average the prize is halfway through whatever order you open them in, so about 500 opens. The cost grows in step with the number of boxes. That is the number the rest of the chapter is trying to beat."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'mark',
    title: 'The box marks the prize with a sign',
    body: (
      <p>
        Three qubits make eight patterns, one per box. Put all three through H and every pattern carries an equal
        bar. The box that knows where the prize is works like chapter 14's: it turns the bar of the prize pattern
        negative and leaves the rest alone. Choose where the prize is, then ask the box.
      </p>
    ),
    task: 'Choose the prize pattern and ask the box once',
    render: ({ complete }) => <MarkBySign complete={complete} />,
    after: (
      <p>
        One ask, and the prize bar carries a mark. But a sign moves no chance: every pattern is still one in
        eight, and measuring now would be the same blind opening as before. The mark has to be turned into height.
      </p>
    ),
  },
  {
    id: 'reflect',
    title: 'Reflect about the average',
    body: (
      <p>
        Here is the move that turns a sign into height. Draw a line at the average of the eight bars. Then flip
        every bar to the other side of the line, keeping its distance from the line. Press the button and watch
        the marked bar.
      </p>
    ),
    task: 'Reflect the bars about their average',
    render: ({ complete }) => <ReflectStep complete={complete} marked="101" />,
    after: (
      <p>
        One ask and one reflection, and the prize pattern holds 78 per cent of the chance. The other seven
        shrank to under one per cent each.
      </p>
    ),
  },
  {
    id: 'why-grew',
    title: 'Why the marked bar grew',
    body: <p>Think about where each bar sat relative to the average line before the swing.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Why did the marked bar grow when every bar was reflected about the same average?"
        options={[
          'The box told the reflection which bar to grow',
          'It was the only bar below the average, so the swing carried it far above',
          'A reflection always makes every bar taller',
        ]}
        answer={1}
        hint="Seven bars sat just above the line and one sat well below it. A reflection keeps each bar's distance from the line but swaps the side."
        why="The reflection knows nothing about the prize. It treats every bar the same way: same distance, other side. The marked bar was far below the line, so it landed far above; the other seven were barely above it, so they landed barely below. The sign the box wrote is what put the marked bar on the far side, and the average did the rest."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'repeat',
    title: 'Ask and reflect again',
    body: (
      <p>
        A round is one ask followed by one reflection. Do another round and the chance climbs further. Keep going
        and something else happens. The curve shows the chance of the prize against the number of rounds.
      </p>
    ),
    task: `Run rounds until you are past the peak (${PAST_PEAK} rounds or more)`,
    render: ({ complete }) => <RepeatRounds complete={complete} marked="101" />,
    after: (
      <p>
        Up to 78 per cent, then 94.5 per cent, then down to 33 per cent. The third round reflected the tall bar
        back towards the line. For eight boxes the right number of rounds is {EIGHT_BEST}, and it is known before
        you start, because the curve depends only on how many boxes there are.
      </p>
    ),
  },
  {
    id: 'million',
    title: 'A million boxes',
    body: (
      <p>
        The number of rounds that peaks grows with the square root of the number of boxes, times about 0.785
        (which is a quarter of pi). A million boxes have a square root of one thousand.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="For a million boxes, about how many rounds does it take to peak, and how does that compare with opening them?"
        options={[
          `About ${MILLION_ROUNDS} rounds, against about 500,000 opens`,
          'About 500,000 rounds, the same as opening them',
          'About 20 rounds, the same as the eight-box case',
        ]}
        answer={0}
        hint="Multiply the square root, one thousand, by 0.785."
        why={`A quarter of pi times a thousand is about ${MILLION_ROUNDS} rounds, each one ask and one reflection, against about half a million opens. The saving grows as the room grows, but only as a square root: a million boxes became a thousand, not ten.`}
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'measure',
    title: 'Now measure',
    body: (
      <p>
        Run two rounds, the peak for eight boxes, then measure a hundred fresh copies and count where they land.
      </p>
    ),
    task: 'Measure the hundred copies',
    render: ({ complete }) => <MeasureShots complete={complete} marked="101" rounds={2} shots={100} />,
    after: (
      <p>
        Most of them land on the prize: 94.5 per cent, about 95 in a hundred. A run that misses is answered by running again: the prize is easy
        to check once you have a candidate, and that check is what the box was built from.
      </p>
    ),
  },
  {
    id: 'honest',
    title: 'What the search trick is and is not',
    body: (
      <p>
        Two honest limits. The saving is a square root: a million boxes became about a thousand rounds, which is
        far short of what the next chapter manages. And the box was a circuit that recognised the prize pattern
        by its bits; it was never a list of boxes read into the machine.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Which of these is true of the search trick?"
        options={[
          'It makes any search exponentially faster',
          'It saves a square root of the work, and the box must be a circuit that recognises the answer, not a list to read in',
          'It finds the prize in one round however many boxes there are',
        ]}
        answer={1}
        hint="How many rounds did a million boxes take, and what was the box made of?"
        why="A square root is a real saving and not an exponential one. And the box only exists when the question has a checkable form, like a pattern that satisfies a circuit of rules. Reading a million items into the machine one by one would already cost the million steps the trick was meant to save."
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
            <b>The box marks the answer with a sign.</b> On equal bars that moves no chance, so the mark has to be
            turned into height.
          </li>
          <li>
            <b>Reflecting about the average does that.</b> The marked bar is the only one below the line, so each
            round swings it higher, until a round too many swings it back.
          </li>
          <li>
            <b>The saving is a square root.</b> About 0.785 times the square root of the number of boxes, chosen in
            advance, and the box must be a circuit that recognises the answer.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: this is Grover's algorithm. The box is the oracle, the reflection about the average is
          the diffusion operator, and a round of both is one Grover iteration. The chance of the prize follows a
          sine squared in the number of rounds, which is why it peaks and then falls.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'A sign, a swing, a square root.',
  text: 'Mark the answer with a sign, reflect every bar about the average, repeat the right number of times, and the prize bar stands tall. Next: the trick that goes far beyond a square root, by turning a rhythm into peaks.',
}

import { factorsFromPeriod, orbit, periodOf } from '../../../lib/qpathRhythm'
import Choice from '../player/Choice'
import { FourierStep, HiddenPeriod, OffsetSlider, RepeatingList, Stripes } from './FindingARhythmWidgets'

// Q-Path chapter 16: finding a rhythm. The third chapter of unit 4, for a
// reader who has done chapter 15. The arc: the powers of 2, each divided by
// 15 with only the remainder kept, repeat 1, 2, 4, 8, so the list has a
// period of 4, and a classical reader must list about as many values as
// the period to see it; a rhythm can be drawn as stripes, sixteen bars lit
// one in every period; the Fourier step turns stripes into peaks spaced
// sixteen divided by the period apart; a hidden period is read off twenty
// measured answers, which land only on the peaks; moving where the stripes
// start does not move the peaks; the period of 4 gives the factors 3 and 5
// of 15; and the honest frame: factoring a real number needs thousands of
// clean qubits, and the famous demonstrations on 15 and 21 used shortcuts.
//
// The maths is lib/qpathRhythm.js (orbit, stripes, fourierPower, peaks,
// periodOf, factorsFromPeriod); the figures are in FindingARhythmWidgets.jsx.

const PERIOD = periodOf(2, 15)
const HALF = orbit(2, 15, PERIOD / 2 + 1)[PERIOD / 2]
const [LOW, HIGH] = factorsFromPeriod(2, 15, PERIOD)

/* ── The steps ───────────────────────────────────────────── */

export const STEPS = [
  {
    id: 'the-list',
    title: 'A list that repeats',
    body: (
      <p>
        Take 2, 4, 8, 16, 32 and so on, the powers of 2, and divide each by 15, keeping only the{' '}
        <b>remainder</b>: what is left over after taking out as many 15s as fit. The list starts at 1 (2 to the
        power 0). Step along it and say how often it repeats. That length is its <b>period</b>.
      </p>
    ),
    task: 'List the values, then name the period',
    render: ({ complete }) => <RepeatingList complete={complete} />,
    after: (
      <p>
        The list goes round in a loop of {PERIOD}. You found it by listing values until the first one came back,
        one value per step.
      </p>
    ),
  },
  {
    id: 'classical-cost',
    title: 'What listing costs',
    body: (
      <p>
        For 15 the loop is short. For a number with hundreds of digits the loop can be longer than the number of
        atoms in the Earth.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="To see the period by listing, about how many values must you work out?"
        options={[
          'Two, the first and the second',
          'About as many as the period itself, since the loop shows only when it closes',
          'One, if you pick the right place to start',
        ]}
        answer={1}
        hint="When did you know the loop had closed in the last step? Could you have known any earlier?"
        why="Nothing in the first few values says when the 1 will come back. You see the loop close only by walking all the way round it, so the work grows with the period. For the numbers used to protect messages, that walk is far too long for any computer."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'stripes',
    title: 'A rhythm as stripes',
    body: (
      <p>
        A machine can hold a rhythm as bars: sixteen bars, lit at every period-th place and dark everywhere else.
        A period of 4 lights bars 0, 4, 8 and 12. Try three periods.
      </p>
    ),
    task: 'Draw the stripes for periods 2, 4 and 8',
    render: ({ complete }) => <Stripes complete={complete} />,
    after: (
      <p>
        A shorter period lights more bars, each one lower, so the chances still add to 1. Measuring the stripes
        directly would hand you one lit bar at random, which says nothing about the spacing.
      </p>
    ),
  },
  {
    id: 'fourier',
    title: 'The Fourier step',
    body: (
      <p>
        The <b>Fourier step</b> is a program on the qubits that adds up the bars in many different ways at once,
        the way H added two bars in chapter 3. Bars that sit in a regular rhythm add up at a few answers and
        cancel everywhere else. Press it on period 4.
      </p>
    ),
    task: 'Press the Fourier step',
    render: ({ complete }) => <FourierStep complete={complete} />,
    after: (
      <p>
        Four peaks, at 0, 4, 8 and 12, each a quarter. The rhythm is now in the spacing of the peaks, and a
        measurement can only land on one of them.
      </p>
    ),
  },
  {
    id: 'spacing',
    title: 'Spacing and period',
    body: (
      <p>
        With sixteen bars and a period of 4, the peaks came out 4 apart: sixteen divided by the period. The same
        rule holds for every period that divides sixteen.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Stripes with period 8 light bars 0 and 8. After the Fourier step, how far apart are the peaks?"
        options={['8 apart', '2 apart', '16 apart']}
        answer={1}
        hint="Divide sixteen by the period."
        why="Sixteen divided by 8 is 2, so the peaks sit at 0, 2, 4 and on to 14, eight of them. A long period gives close peaks and a short period gives far ones, which is how the spacing names the period."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'hidden',
    title: 'A hidden period',
    body: (
      <p>
        Now the stripes are hidden from you, as they are inside a real machine. Run the Fourier step and measure
        twenty copies. The answers land only on the peaks. Read their spacing and name the period.
      </p>
    ),
    task: 'Measure, then name the hidden period',
    render: ({ complete }) => <HiddenPeriod complete={complete} />,
    after: (
      <p>
        You never saw the stripes and you never listed the loop. A handful of measured answers, all on the
        peaks, was enough to read the spacing and so the period.
      </p>
    ),
  },
  {
    id: 'offset',
    title: 'Wherever it starts',
    body: (
      <p>
        In a real run the stripes start at a place nobody chose: they could begin at bar 0, 1, 2 or 3. Slide the
        start and watch both figures.
      </p>
    ),
    task: 'Try every starting place',
    render: ({ complete }) => <OffsetSlider complete={complete} />,
    after: (
      <p>
        The stripes slid along; the peaks stayed at 0, 4, 8 and 12 with the same heights. Moving the start only
        turns the hidden angles of chapter 6 after the Fourier step, and a hidden angle moves no chance.
      </p>
    ),
  },
  {
    id: 'factors',
    title: 'From a period to factors',
    body: (
      <p>
        Here is why anyone wants a period. The list for 15 has period {PERIOD}. Half of that is {PERIOD / 2},
        and 2 to the power {PERIOD / 2} is {HALF}. Take one away from it and add one to it.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question={`What are ${HALF} − 1 and ${HALF} + 1, and what do they have to do with 15?`}
        options={[
          `${LOW} and ${HIGH}, and ${LOW} times ${HIGH} is 15: they are its factors`,
          `${LOW} and ${HIGH}, which have nothing to do with 15`,
          'They are both 15',
        ]}
        answer={0}
        hint={`Work out ${HALF} − 1 and ${HALF} + 1, then multiply them.`}
        why={`${HALF} − 1 is ${LOW} and ${HALF} + 1 is ${HIGH}, and ${LOW} times ${HIGH} is 15. This is Shor's recipe: pick a number, find the period of its powers, and the period hands you the factors. The only hard part is the period, and that is the part the Fourier step does.`}
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'honest',
    title: 'How far this is from breaking codes',
    body: (
      <p>
        Many codes that protect messages rely on factoring being slow for numbers hundreds of digits long. It is
        worth being exact about where machines stand.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Which is the honest picture today?"
        options={[
          'Quantum computers already factor the numbers used in real codes',
          'Factoring a real code number needs thousands of error-free qubits; the famous runs on 15 and 21 used shortcuts that assumed the answer',
          'Factoring can never be done faster on a quantum computer',
        ]}
        answer={1}
        hint="How many clean qubits does today's largest machine have, and how did the demonstrations on 15 know which circuit to build?"
        why="The recipe is real and the speed-up is enormous, far beyond chapter 15's square root. But a number used in a real code needs thousands of qubits kept free of errors for a long run, and the demonstrations on 15 and 21 built circuits that already used the period. Unit 5 is about why clean qubits are hard."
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
            <b>A repeating list has a period.</b> Listing finds it only by walking the whole loop, and for large
            numbers the loop is far too long.
          </li>
          <li>
            <b>The Fourier step turns stripes into peaks.</b> The peaks sit sixteen divided by the period apart,
            wherever the stripes start, so a few measured answers name the period.
          </li>
          <li>
            <b>A period gives factors.</b> For 15 the period 4 gives 3 and 5. Doing this for real numbers needs a
            large machine with very few errors.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: the Fourier step is the quantum Fourier transform, and finding the period of the powers
          of a number is the heart of Shor's algorithm for factoring. The real amplitudes after the transform are
          complex numbers; this chapter showed only their chances, which is all a measurement ever reveals.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'A rhythm, read in a few shots.',
  text: 'Stripes become peaks under the Fourier step, the spacing names the period, and the period hands over the factors. Next: the honest list of what this machine is bad at.',
}

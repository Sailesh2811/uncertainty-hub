import Choice from '../player/Choice'
import { MODALITY_BY_KEY } from '../../chapters/figures/modalities'
import { FadeOdds, Race, TwoClocks, WaitTicks } from './TheArrowShrinksWidgets'

// Q-Path chapter 18: the arrow shrinks. The first chapter of unit 5, for a
// reader who has the globe (unit 2) and many qubits (units 3 and 4). The
// arc: a qubit left alone does not keep its point; the point sinks inside
// the globe, losing length toward the pole axis and drifting north toward
// |0>; a very long wait ends at |0> with every memory gone; the sideways
// odds fade from certain to a fair coin, and the time for them to halve is
// a clock; the sideways part goes before the height does, on two separate
// clocks; every gate spends a tick of those clocks, so two programs for the
// same target end with different scores; and the clock divided by the gate
// time is the budget of gates a real machine has, in orders of magnitude.
//
// The maths is lib/qpathNoise.js (shrink, fidelityB, lengthOf) over the
// Bloch point of lib/qpathBloch.js; the real numbers are the platform table
// in components/chapters/figures/modalities.js.

const ZERO = <span className="qpc-ket">|0⟩</span>

const CHIP = MODALITY_BY_KEY.transmon
const ION = MODALITY_BY_KEY.ion
const micro = (s) => Math.round(s * 1e6)
const nano = (s) => Math.round(s * 1e9)
const whole = (n) => Math.round(n).toLocaleString('en-US')
const budget = (m) => m.t2 / m.gate1
const CHIP_BUDGET = budget(CHIP)
const about = (n) => (n >= 1e6 ? `${n / 1e6} million` : whole(n))

/* ── The steps ───────────────────────────────────────────── */

export const STEPS = [
  {
    id: 'wait',
    title: 'Left alone, the point shrinks',
    body: (
      <p>
        So far a qubit kept its point until a gate moved it, always on the surface of the globe, at full length from
        the centre. A real qubit does not. Put the point at the front and press Wait: each press is one tick of time
        with nothing done to the qubit.
      </p>
    ),
    task: 'Wait five ticks',
    render: ({ complete }) => <WaitTicks complete={complete} need={5} />,
    after: (
      <p>
        The point sinks inside the globe. It loses length, pulling in toward the pole axis, and it drifts up toward
        {ZERO}. Length is memory: a point of full length knows exactly where it is, and a shorter one has forgotten
        part of it.
      </p>
    ),
  },
  {
    id: 'long-wait',
    title: 'Wait a very long time',
    body: <p>Think about where the drift was taking it.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Keep waiting for a very long time. Where does the point end up?"
        options={['At the centre of the globe, with no length at all', 'Back at the front, where it started', 'At the north pole, |0⟩, at full length']}
        answer={2}
        hint="The point was sinking toward the axis and drifting up it. Follow both to the end."
        why="The north pole is |0⟩, the state of lowest energy. Everything the qubit was told leaks away into its surroundings, and what is left is the state it would be in if nobody had ever touched it. A qubit that has waited long enough is a fresh |0⟩, with nothing of the program left in it."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'fade',
    title: 'The sideways odds fade',
    body: (
      <p>
        Ask the front-or-back question of the point at the front. At time zero it answers front every time. Slide
        the time forward and watch the odds.
      </p>
    ),
    task: 'Find the time where the chance of front reads 75 per cent',
    render: ({ complete }) => <FadeOdds complete={complete} want={75} />,
    after: (
      <p>
        At 7 ticks the chance has fallen from 100 to 75: the sideways part of the point has halved. Keep sliding and
        it heads for 50, a fair coin, which is what a point on the pole axis answers to any sideways question. The
        time the sideways part takes to fade is a clock, and it is the number that matters most about a qubit.
      </p>
    ),
  },
  {
    id: 'which-first',
    title: 'Which question breaks first',
    body: <p>Use what the shrinking does to the point.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="The point sinks toward the pole axis faster than it drifts north. Which question does that spoil first?"
        options={['Up or down', 'Front or back', 'Both, at the same rate']}
        answer={1}
        hint="The up-or-down odds follow the height. Does sinking toward the axis change the height?"
        why="Sinking toward the pole axis takes away the sideways part, and the sideways questions are the ones that read it. The height, and with it the up-or-down odds, changes only with the slower drift north. A real machine loses the hidden angle before it loses the bit."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'two-clocks',
    title: 'Two clocks',
    body: (
      <p>
        The sinking and the drift run on separate clocks. Call them the sideways clock and the height clock: each is
        the time its part takes to fade to about a third. The point starts halfway up the front. Set the sideways
        clock shorter than the height clock and look at the point after five ticks.
      </p>
    ),
    task: 'Set the sideways clock shorter than the height clock',
    render: ({ complete }) => <TwoClocks complete={complete} t={5} />,
    after: (
      <p>
        With a short sideways clock the point flattens onto the pole axis while its height barely moves. On most
        real machines that is the order: the sideways clock is the shorter of the two, so the hidden angle is the
        first thing to go.
      </p>
    ),
  },
  {
    id: 'race',
    title: 'The race against the clock',
    body: (
      <p>
        Every gate takes time, and the clocks run while it does. Two programs start at {ZERO} and aim for the west
        point: one takes 3 gates, the other 7. Each gate costs one tick of shrinking. A <b>score</b> says how close
        the end point is to the target: 1 is perfect, 0.5 is no better than a guess.
      </p>
    ),
    task: 'Run the gates until a program finishes with a score of 0.9 or better',
    render: ({ complete }) => <Race complete={complete} bar={0.9} />,
    after: (
      <p>
        The 3-gate program ends with a score above 0.9; the 7-gate one, aiming at the same point, ends well below
        it. A program is not just right or wrong. It is right to the extent that it finishes before the memory
        fades, which is why a shorter program for the same job is always worth having.
      </p>
    ),
  },
  {
    id: 'double',
    title: 'A longer clock',
    body: <p>The fade depends on the time spent divided by the clock.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="An engineer doubles the sideways clock of a qubit. About how many gates now fit before the score drops to the same level?"
        options={['The same number', 'About twice as many', 'About four times as many']}
        answer={1}
        hint="What is left after a wait depends on the time spent as a fraction of the clock."
        why="Double the clock and twice the time spends the same fraction of it, so about twice the gates fit. Making each gate half as long does the same. The budget is the clock divided by the gate time, and both halves of that fraction are what hardware teams work on."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'real-numbers',
    title: 'Real numbers',
    body: (
      <p>
        On a superconducting chip the sideways clock is about {micro(CHIP.t2)} microseconds, and a one-qubit gate
        takes about {nano(CHIP.gate1)} nanoseconds (a nanosecond is a thousandth of a microsecond). These are orders
        of magnitude for devices published from 2023 on, not a specification of any machine.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="About how many gates fit into one sideways clock on that chip?"
        options={[`About ${about(CHIP_BUDGET / 100)}`, `About ${about(CHIP_BUDGET / 10)}`, `About ${about(CHIP_BUDGET)}`, `About ${about(CHIP_BUDGET * 1000)}`]}
        answer={2}
        hint="Divide the clock by the gate time. A microsecond is a thousand nanoseconds."
        why={`${micro(CHIP.t2)} microseconds is ${whole(nano(CHIP.t2))} nanoseconds, and divided by ${nano(CHIP.gate1)} that is about ${whole(CHIP_BUDGET)} gates before the score starts to fall badly. A trapped ion keeps its memory for about ${ION.t2} second but its gates take about ${micro(ION.gate1)} microseconds, so it fits about ${whole(budget(ION))}, each one far slower. Which is better depends on the job, and chapter 21 puts the two side by side.`}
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
            <b>Left alone, the point shrinks.</b> Its sideways part fades toward the pole axis and its height drifts to
            {ZERO}, each on its own clock, and the sideways clock is usually the shorter.
          </li>
          <li>
            <b>Gates race the clock.</b> Every gate costs time; a program's score is how close it ends to its target,
            and fewer gates for the same job means a higher score.
          </li>
          <li>
            <b>The clock divided by the gate time is the budget.</b> Thousands of gates on a chip, far more on an
            ion, in orders of magnitude.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: the fading is called decoherence. The height clock is T1 (energy relaxation) and the sideways
          clock is T2 (dephasing); T2 is never longer than twice T1. The score is the fidelity, and a point shorter
          than the surface is a mixed state. The hardware numbers are from the site's platform table, orders of
          magnitude for 2023 to 2026 devices. Next: the other way a real machine lets you down.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'The machine forgets, and you know how fast.',
  text: 'A real qubit is a point that sinks while you work, on two clocks you can now read, and a program is good to the extent that it finishes before they run out. The next chapter is about the other failure: the answer was right, and the reading of it was wrong.',
}

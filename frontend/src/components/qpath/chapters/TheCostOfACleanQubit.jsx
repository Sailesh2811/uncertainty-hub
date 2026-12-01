import { Link } from 'react-router-dom'
import Choice from '../player/Choice'
import { COURSES } from '../../../lib/courses'
import { DISTILL_INPUTS, SURFACE_PREFACTOR, SURFACE_THRESHOLD, distanceForTarget, patchQubits, surfaceLadder } from '../../../lib/quantum/ftScaling'
import { ALGORITHMS } from '../../chapters/figures/faultTolerance'
import { RateLadder, RevealBars, TargetFinder } from './TheCostOfACleanQubitWidgets'

// Q-Path error correction, chapter 5: the cost of a clean qubit. The last
// chapter of the track, for a reader who has the threshold of chapter 4.
// The arc: below threshold the losses of a grid fall by a power of the
// error rate for each step of width, so the bars climb fast at 0.1 per
// cent; a long computation needs a clean qubit wrong less than once in a
// trillion rounds, which at 0.1 per cent takes width 23 and 1058 noisy
// qubits; ten times better qubits cut that to width 11 and 242; at the
// threshold no width reaches the target; the published plan for RSA-2048
// spends 20 million noisy qubits, and more than half of them run factories
// and routing, because the hard gate needs distilled special states; the
// 2024 hardware ran width 7, about eleven times short of one clean qubit.
//
// Every number is lib/quantum/ftScaling.js (the rule of thumb, 2d squared
// qubits a patch, the width search) and the published RSA-2048 plan in
// components/chapters/figures/faultTolerance.js, which ftScaling wraps. The
// one typed number is the width the 2024 hardware ran, 7, a reported fact.

const COURSE = COURSES.find((c) => c.key === 'faulttolerance')
const RSA = ALGORITHMS.find((a) => a.id === 'rsa')
const pctOf = (p) => `${Number((p * 100).toPrecision(2))} per cent`
const whole = (n) => Math.round(n).toLocaleString('en-US')

const LADDER = surfaceLadder(1e-3)
const D_NOW = distanceForTarget(1e-3, 1e-12)
const Q_NOW = patchQubits(D_NOW)
const D_BETTER = distanceForTarget(1e-4, 1e-12)
const Q_BETTER = patchQubits(D_BETTER)
const ALL_MEMORY = RSA.published.qubits / Q_NOW
const DATA_PART = RSA.logicalQubits * patchQubits(RSA.published.distance)
const REST = RSA.published.qubits - DATA_PART
const SHOWN_WIDTH = 7 // Google Quantum AI, 2024: a distance-7 surface code memory below threshold
const SHOWN = patchQubits(SHOWN_WIDTH)
const GAP = Q_NOW / SHOWN

/* ── The steps ───────────────────────────────────────────── */

export const STEPS = [
  {
    id: 'ladder',
    title: 'How fast the losses fall',
    body: (
      <p>
        For a real chip, a rule of thumb fitted to simulations gives the losses per round: with a threshold of{' '}
        {pctOf(SURFACE_THRESHOLD)}, a grid d wide loses about {SURFACE_PREFACTOR} × (error rate ÷ {SURFACE_THRESHOLD}) to
        the power (d + 1) / 2. A grid d wide uses about 2d² qubits, helpers included. Slide the error rate down.
      </p>
    ),
    task: 'Set the error rate to 0.1 per cent',
    render: ({ complete }) => <RateLadder complete={complete} />,
    after: (
      <p>
        At 0.1 per cent each step of width divides the losses by ten: {LADDER[0].d} wide loses 1 round in{' '}
        {whole(1 / LADDER[0].rate)}, {LADDER.at(-1).d} wide 1 in {whole(1 / LADDER.at(-1).rate)}, on{' '}
        {LADDER.at(-1).qubits} qubits. At the threshold every width loses the same.
      </p>
    ),
  },
  {
    id: 'target',
    title: 'Choose how clean',
    body: (
      <p>
        A long computation runs for billions of rounds on thousands of qubits, so a clean qubit has to be wrong less
        than once in a trillion rounds. Pick that target and read off the width it needs.
      </p>
    ),
    task: 'Find the width for 1 in a trillion at 0.1 per cent',
    render: ({ complete }) => (
      <TargetFinder
        complete={complete}
        goal={(p, t) => p === 1e-3 && t === 1e-12}
        goalText="the width for 1 in a trillion at 0.1 per cent"
      />
    ),
    after: (
      <p>
        Width {D_NOW}: {whole(Q_NOW)} noisy qubits to hold one clean one.
      </p>
    ),
  },
  {
    id: 'better-qubits',
    title: 'Better qubits',
    body: <p>Now make every qubit ten times better.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="At 0.01 per cent, what does one clean qubit at 1 in a trillion cost?"
        options={[`Width ${D_NOW}, ${whole(Q_NOW)} qubits`, `Width ${D_BETTER}, ${whole(Q_BETTER)} qubits`, `Width 3, ${patchQubits(3)} qubits`]}
        answer={1}
        hint="Each step of width now divides the losses by a hundred instead of ten. Fewer steps reach the same target."
        why={`Width ${D_BETTER}, ${whole(Q_BETTER)} qubits, under a quarter of the bill. Better qubits shrink the cost faster than anything else.`}
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'too-noisy',
    title: 'Too noisy to start',
    body: <p>Go the other way. Raise the error rate until no width reaches the target.</p>,
    task: 'Find an error rate where no width works',
    render: ({ complete }) => (
      <TargetFinder
        complete={complete}
        goal={(p, t, d) => d === null}
        goalText="an error rate where no width reaches the target"
        startTarget={1e-12}
      />
    ),
    after: (
      <p>
        At {pctOf(SURFACE_THRESHOLD)} and above, no width reaches it: at the threshold a wider grid stops helping, so
        there is no width to buy.
      </p>
    ),
  },
  {
    id: 'bill',
    title: 'The bill for a real problem',
    body: (
      <p>
        RSA-2048 is the encryption behind much of the web. The best-known plan to break it on a quantum computer (
        {RSA.source}) needs about {whole(RSA.published.qubits / 1e6)} million noisy qubits. Reveal the bars to see what
        they buy.
      </p>
    ),
    task: 'Reveal all three bars',
    render: ({ complete }) => (
      <RevealBars
        complete={complete}
        label="What the noisy qubits buy"
        items={[
          { key: 'noisy', label: 'Noisy qubits in the plan', value: RSA.published.qubits },
          { key: 'memory', label: `Clean qubits, if all were memory at width ${D_NOW}`, value: ALL_MEMORY },
          { key: 'data', label: 'Clean qubits the plan stores data in', value: RSA.logicalQubits, note: `at width ${RSA.published.distance}` },
        ]}
      />
    ),
    after: (
      <p>
        Spent only on memory, {whole(RSA.published.qubits / 1e6)} million would make about {whole(ALL_MEMORY)} clean
        qubits. The plan stores {whole(RSA.logicalQubits)}, on about {whole(DATA_PART / 1e6)} million. The other{' '}
        {whole(REST / 1e6)} million, more than half the machine, run factories and the paths between patches.
      </p>
    ),
  },
  {
    id: 'factories',
    title: 'Why factories',
    body: <p>A grid makes some gates easy. Not all of them.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="What do the factories in that machine make?"
        options={[
          'Cold: they keep the chip near absolute zero',
          `Special states for the one kind of gate a grid cannot do directly, cleaned by turning ${DISTILL_INPUTS} noisy copies into one better copy, again and again`,
          'Spare grids to swap in when one fails',
        ]}
        answer={1}
        hint="The surface code does X, Z, H and CNOT on its clean qubits easily. A universal machine needs one more gate. How would you supply it?"
        why={`The missing gate, called T, is done by consuming a special state. Those states are made noisy and cleaned ${DISTILL_INPUTS} to 1, round after round, in factories that take much of the machine.`}
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'today',
    title: 'Where hardware is',
    body: <p>Chapter 4 ended on Google's 2024 chip.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="What had real hardware shown by 2026?"
        options={[`A clean qubit at width ${D_NOW}`, `A grid ${SHOWN_WIDTH} wide, on 101 qubits, losing fewer rounds than the 5 wide one`, 'A 20-million-qubit machine']}
        answer={1}
        hint="The chip in chapter 4 ran three widths and showed the losses falling as the grid grew."
        why={`A grid ${SHOWN_WIDTH} wide on 101 qubits, below threshold, in 2024. A first, and well short of one clean qubit for a long computation.`}
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'gap',
    title: 'The gap',
    body: <p>Reveal both bars: the width shown so far, and the width one clean qubit needs at 0.1 per cent.</p>,
    task: 'Reveal both bars',
    render: ({ complete }) => (
      <RevealBars
        complete={complete}
        label="Shown against needed, in qubits by the 2d² count"
        items={[
          { key: 'shown', label: `Shown in 2024, width ${SHOWN_WIDTH}`, value: SHOWN },
          { key: 'needed', label: `One clean qubit, width ${D_NOW}`, value: Q_NOW },
        ]}
      />
    ),
    after: (
      <p>
        {SHOWN} qubits against {whole(Q_NOW)}, about {Math.round(GAP)} times as many, for one clean qubit. A useful
        machine needs thousands of them.
      </p>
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
            <b>Below threshold, width buys safety fast.</b> Each step of width divides the losses by the same factor, so
            a trillion-to-one target is a width you can compute.
          </li>
          <li>
            <b>A clean qubit costs hundreds to thousands of noisy ones.</b> {whole(Q_NOW)} at 0.1 per cent, {whole(Q_BETTER)}{' '}
            at 0.01 per cent: better qubits shrink the bill fastest.
          </li>
          <li>
            <b>Most of a machine is not memory.</b> Factories for the hard gate and the paths between patches take more
            than half of it.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: the rule of thumb is the surface code scaling ansatz (a fitted formula, not a simulation), and 2d² counts a patch's data and helper qubits but not the space between patches. The special states are magic
          states and the factories run magic state distillation. The whole subject, from codes to factories, is the{' '}
          <Link to={`/learn?course=${COURSE.key}`}>{COURSE.short}</Link> course.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'You can price a clean qubit.',
  text: `One clean qubit costs hundreds to thousands of noisy ones, better qubits shrink the bill fastest, and most of a machine runs factories. The ${COURSE.short} course works through the codes, the decoders and the factories in full.`,
}

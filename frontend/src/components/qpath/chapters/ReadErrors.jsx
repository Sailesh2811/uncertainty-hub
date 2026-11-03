import Choice from '../player/Choice'
import { smearOne } from '../../../lib/qpathNoise'
import { MeasureSpill, PairReadout, ReadZeros, Unsmear } from './ReadErrorsWidgets'

// Q-Path chapter 19: read errors. The second chapter of unit 5. The arc: a
// qubit prepared as |0> for certain still reads 1 now and then, so the
// fault is in the reading, not the state; reading states you prepared
// yourself measures the spill each way, and the two spills differ; the
// spill shifts every average in a way that can be worked out, so it can be
// undone on the average; with two qubits a pair that always agrees shows
// disagreements, and the chance that some reading is wrong grows with the
// number of qubits read; the real rates are smaller than these and still
// matter.
//
// The maths is lib/qpathNoise.js (smearOne, unsmearOne, smear,
// sampleWithReadout) over the states of lib/qpathMany.js. The spill rates
// here are made large on purpose so a hundred readings show them.

const E0 = 0.05
const E1 = 0.1
const PAIR_E = 0.05
const ZERO = <span className="qpc-ket">|0⟩</span>
const pct = (x) => Math.round(x * 100)
const pct1 = (x) => (x * 100).toFixed(1)
const COIN = smearOne(0.5, E0, E1)
const SOME_WRONG = 1 - (1 - PAIR_E) ** 2
const REAL = 0.01
const TWENTY = 1 - (1 - REAL) ** 20

/* ── The steps ───────────────────────────────────────────── */

export const STEPS = [
  {
    id: 'stray-ones',
    title: 'A few stray 1s',
    body: (
      <p>
        A <b>reading</b> is the step that turns a qubit into a 0 or a 1 you can write down. Prepare {ZERO}, which
        answers 0 every time, and read it a hundred times on a machine like a real one.
      </p>
    ),
    task: 'Measure the qubit 100 times',
    render: ({ complete }) => <ReadZeros complete={complete} e0={E0} e1={E1} />,
    after: (
      <p>
        A few of the hundred readings said 1. The state was {ZERO} each time, and {ZERO} has no chance of 1 at all.
      </p>
    ),
  },
  {
    id: 'who-was-wrong',
    title: 'Who was wrong',
    body: <p>The state and the reading cannot both be right.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="The qubit was prepared as |0⟩, and a reading said 1. What went wrong?"
        options={['The qubit secretly turned into |1⟩ before it was read', 'The reading was wrong: the state was |0⟩ and the instrument reported 1', 'Nothing: |0⟩ answers 1 a few times in a hundred']}
        answer={1}
        hint="Chapter 1 settled what |0⟩ answers. Which part of the machine is left to blame?"
        why="A reading is done by an instrument (on a chip, a weak microwave signal that has to be amplified and sorted into 0 or 1), and a noisy signal is sometimes sorted into the wrong bin. The state was fine. This is a read error, and it happens after all the quantum work is over."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'measure-spill',
    title: 'Measure the spill',
    body: (
      <p>
        You know what a state you prepared yourself should read, so every wrong reading of it can be counted. The
        <b> spill</b> is the share of readings that land in the wrong bin. Measure it for {ZERO} and for{' '}
        <span className="qpc-ket">|1⟩</span>.
      </p>
    ),
    task: 'Read 1000 copies of each',
    render: ({ complete }) => <MeasureSpill complete={complete} e0={E0} e1={E1} />,
    after: (
      <p>
        A 0 spills into 1 about {pct(E0)} times in 100, and a 1 spills into 0 about {pct(E1)} times in 100. They differ:
        on a chip a 1 can decay to 0 while it is being read, so 1s are lost more often than 0s are invented.
      </p>
    ),
  },
  {
    id: 'fair-coin',
    title: 'A fair coin, read badly',
    body: <p>Now read a qubit whose true chance of 1 is exactly a half, on the same machine.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="A qubit with a true chance of 1 of 50 per cent is read on this machine. How often does the reading say 1?"
        options={['50 per cent: a fair coin is a fair coin', `${pct1(COIN)} per cent`, `${pct1(1 - COIN)} per cent`]}
        answer={1}
        hint={`Half the time the truth is 1, and a 1 is read right ${100 - pct(E1)} times in 100. The other half it is 0, and a 0 is misread as 1 ${pct(E0)} times in 100.`}
        why={`Half of ${1 - E1} plus half of ${E0} is ${COIN.toFixed(3)}. The spill does not just add noise: it shifts the average in a definite direction, and anything definite can be worked out and taken back.`}
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'unsmear',
    title: 'Undo the spill',
    body: (
      <p>
        Here is a hidden state. Read it, then press Undo the spill: it takes the read chance of 1 and runs the sum of
        the last question backwards, using the two spills you measured.
      </p>
    ),
    task: 'Land within 3 points of the hidden chance',
    render: ({ complete }) => <Unsmear complete={complete} e0={E0} e1={E1} truth={0.3} />,
    after: (
      <p>
        The read number was off by a few points; the undone one lands close to the truth. It works on averages
        over many readings, never on one: a single 1 cannot say whether it was a true 1 or a spilled 0.
      </p>
    ),
  },
  {
    id: 'pair',
    title: 'Two qubits, two chances to be wrong',
    body: (
      <p>
        The agreeing pair from chapter 11 reads 00 or 11, never 01 or 10. Read it on a machine where each qubit's
        reading is wrong {pct(PAIR_E)} times in 100, either way.
      </p>
    ),
    task: 'Read 1000 pairs',
    render: ({ complete }) => <PairReadout complete={complete} e={PAIR_E} />,
    after: (
      <p>
        01 and 10 turn up a few per cent each. Not one of them happened in the state; each is a pair where exactly one
        of the two readings slipped.
      </p>
    ),
  },
  {
    id: 'some-wrong',
    title: 'More qubits, more slips',
    body: <p>Each of the two readings is wrong {pct(PAIR_E)} times in 100, independently.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="How often is at least one of the two readings wrong?"
        options={['About 5 per cent', 'About 10 per cent', 'About 25 per cent']}
        answer={1}
        hint="Both readings are right 95 times in 100 times 95 times in 100. The rest of the time at least one slipped."
        why={`Both are right with chance 0.95 times 0.95, so at least one is wrong with chance ${SOME_WRONG.toFixed(4)}, nearly double one qubit's rate. Read twenty qubits and the slips add up the same way, which is why a real machine's readings are corrected before anyone trusts a histogram.`}
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'real-rates',
    title: 'Honest numbers',
    body: (
      <p>
        The spills in this chapter were made large so a hundred readings would show them. Real machines do better,
        and how much better depends on the platform.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="On a superconducting chip of 2024, about how often is a single reading wrong?"
        options={['About 1 in a million', 'About 1 in 100 to 1 in 50', 'About 1 in 3']}
        answer={1}
        hint="Better than this chapter's 5 to 10 in 100, but not so good that it can be ignored."
        why={`A reading wrong 1 to 2 times in 100 is typical for chips of that year; trapped ions read better, about 1 in 1000, but far more slowly. Small still adds up: at 1 in 100 per qubit, a reading of 20 qubits has at least one slip ${pct(TWENTY)} times in 100.`}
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
            <b>The reading can be wrong when the state is right.</b> A 0 is sometimes reported as 1 and a 1 as 0, after
            the quantum work is over.
          </li>
          <li>
            <b>The spill can be measured and undone on average.</b> Read states you prepared yourself to count it each
            way, then run the shift backwards on many readings, never on one.
          </li>
          <li>
            <b>More qubits, more slips.</b> The chance that some reading is wrong grows with every qubit read.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: this is readout error, or measurement error. The two spills form the assignment matrix
          (or confusion matrix), measured by calibration runs on known states, and undoing it is readout error
          mitigation. Undoing the spill also widens the error bars, because it divides by a number less than 1.
          Next: errors that happen during the run, and the first way to fix them.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'A wrong reading is not a wrong answer.',
  text: 'You can tell the state from the instrument now: measure the spill on states you know, and undo it on the averages you care about. The next chapter turns to errors in the qubits themselves, and fixes the first of them with three copies and a vote.',
}

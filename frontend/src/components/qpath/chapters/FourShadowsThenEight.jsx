import Choice from '../player/Choice'
import GateLabN from '../player/GateLabN'
import { DoublingSlider, MeasureSpread, ThreeDials, ThreeSwitches } from './FourShadowsThenEightWidgets'

// Q-Path chapter 10: three qubits. The first chapter of unit 3, for a
// reader who has done units 1 and 2 (one qubit as an arrow and as a point
// on the globe, two qubits as four signed bars). The arc: three switches
// make eight patterns; three arrows make eight bars, each a product of
// three shadows; H on every qubit spreads the height evenly over all eight;
// H on only some of them leaves the others' bit fixed; a measurement of the
// spread answers with one pattern; and every extra qubit doubles the bars,
// which is the picture a quantum computer works on.
//
// The maths is lib/qpathMany.js: real amplitudes, n qubits, 2 to the n bars.

const ZERO = <span className="qpc-ket">|0⟩</span>
const ONE = <span className="qpc-ket">|1⟩</span>

const near = (x, v, tol = 0.02) => Math.abs(x - v) <= tol

/* ── The steps ───────────────────────────────────────────── */

export const STEPS = [
  {
    id: 'three-switches',
    title: 'Three switches, eight patterns',
    body: (
      <p>
        Two switches made four patterns. Add a third switch and every old pattern comes in two versions, one with
        the new switch down and one with it up. Flip them until you have made all eight.
      </p>
    ),
    task: 'Make all 8 patterns',
    render: ({ complete }) => <ThreeSwitches complete={complete} />,
    after: <p>Eight patterns, and still only one of them showing at a time.</p>,
  },
  {
    id: 'sixteen',
    title: 'A fourth switch',
    body: <p>Say how many patterns four switches make, without flipping anything.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Four switches. How many patterns can they show?"
        options={['12', '16', '8', '32']}
        answer={1}
        hint="Each pattern of three switches comes in two versions once a fourth switch is added: one with it down, one with it up."
        why="Eight patterns, each doubled by the fourth switch, is sixteen. Every switch you add doubles the count."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'three-dials',
    title: 'Three arrows, eight bars',
    body: (
      <p>
        Three qubits are three arrows, and together they have one <b>bar for every pattern</b>, eight of them. The
        bar for 101 is the first arrow's shadow along {ONE}, times the second arrow's shadow along {ZERO}, times
        the third arrow's shadow along {ONE}. Drag the arrows and watch all eight bars.
      </p>
    ),
    task: 'Make the pattern 101 certain',
    render: ({ complete }) => (
      <ThreeDials complete={complete} goal={(p) => p[5] >= 0.98} goalText="the pattern 101 gets 100%" start={[20, 60, 10]} />
    ),
    after: (
      <p>
        First arrow at {ONE}, second at {ZERO}, third at {ONE}: one full bar and seven empty ones. Three switches
        would show the same pattern. So far the arrows have done nothing a switch cannot.
      </p>
    ),
  },
  {
    id: 'spread',
    title: 'Spread the height over all eight',
    body: (
      <p>
        H turns a certain answer into a fair coin, on whichever qubit it is applied to. Starting from 000, use H
        gates to give every one of the eight patterns the same chance.
      </p>
    ),
    task: 'Give all 8 patterns 12.5% each',
    render: ({ complete }) => (
      <GateLabN
        complete={complete}
        n={3}
        single={['H']}
        cnot={false}
        goal={(p) => p.every((x) => near(x, 0.125))}
        goalText="every pattern gets 12.5%"
        hint="One H on each qubit. A second H on the same qubit undoes the first."
        barsLabel="The three qubits"
      />
    ),
    after: (
      <p>
        One H per qubit, and the height is spread evenly over eight bars, all plus. Three switches can show one
        pattern. Three qubits hold a bar for all eight at once.
      </p>
    ),
  },
  {
    id: 'two-of-three',
    title: 'H on two of the three',
    body: <p>Work it out without pressing anything. H on a qubit makes its bit a coin; a qubit left alone keeps its bit.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Starting from 000, H is applied to the first and second qubits only. Which patterns have a chance?"
        options={['All eight, an eighth each', 'The four patterns ending in 0, a quarter each', '000 and 110, half each']}
        answer={1}
        hint="The third qubit was left at |0⟩, so every pattern ending in 1 gets a bar of zero. How many patterns end in 0?"
        why="The first two bits are coins, the third is fixed at 0, so 000, 010, 100 and 110 share the chance, a quarter each. A qubit without an H keeps its bit in every pattern."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'measure-spread',
    title: 'Measuring three qubits',
    body: (
      <p>
        Here are the three qubits spread evenly. A measurement of all three answers with one pattern, with the
        chances equal to the squared bars, and leaves the bars collapsed onto it. Reset gives a fresh spread.
      </p>
    ),
    task: 'Measure until you have seen 4 different patterns',
    render: ({ complete }) => <MeasureSpread complete={complete} need={4} />,
    after: (
      <p>
        Eight bars went in and one pattern of three bits came out, a different one most times. You never see the
        eight bars. You see one answer, and the odds only show up over many runs.
      </p>
    ),
  },
  {
    id: 'doubling',
    title: 'One more qubit, twice the bars',
    body: (
      <p>
        One qubit has two bars, two have four, three have eight. Slide the number of qubits up and read how many
        bars the machine has to keep.
      </p>
    ),
    task: 'Slide up to 10 qubits',
    render: ({ complete }) => <DoublingSlider complete={complete} start={1} max={10} />,
    after: (
      <p>
        Ten qubits, 1024 bars. Every qubit you add doubles the list, so fifty qubits have more bars than any
        computer could write down, each with its own height and sign.
      </p>
    ),
  },
  {
    id: 'one-more',
    title: 'The rule for one more',
    body: <p>Use the doubling rule on a bigger machine.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="A machine with 20 qubits has about a million bars. One more qubit is added. About how many bars now?"
        options={['About a million and one', 'About two million', 'About a million times a million']}
        answer={1}
        hint="Every pattern of the twenty comes in two versions once a twenty-first qubit is added."
        why="One more qubit doubles the list: about two million bars. Adding a qubit is not adding a bar, it is doubling all of them."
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
            <b>Three qubits have eight bars</b>, one per pattern, each a product of one shadow from each arrow. The
            squares are the chances and a measurement answers with one pattern.
          </li>
          <li>
            <b>H on every qubit spreads the height over all the patterns</b>, and a qubit without an H keeps its bit
            in every one of them.
          </li>
          <li>
            <b>Every extra qubit doubles the bars.</b> Ten qubits hold 1024 numbers at once, and that list of
            signed bars is the picture a quantum computer works on.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: the bars are the amplitudes of the state, 2 to the power n of them for n qubits, and the
          even spread is the uniform superposition. The next chapter is the gate that lets one qubit act on
          another, and the chapter after that is the first thing this picture forbids.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'You can hold eight bars at once.',
  text: 'Three qubits, eight signed bars, every one of them tracked at the same time, and a list that doubles with every qubit you add. Next: a gate that makes one qubit answer for another, and three qubits that all agree.',
}

import Choice from '../player/Choice'
import { CnotTable, GateLab, MeasureTwo, TwoDials, TwoSwitches } from './TwoQubitsWidgets'

// Q-Path chapter 4: two qubits. For a reader who has done chapters 1 to 3.
// The arc: two switches make four patterns; two arrows make four signed
// bars, one per pattern, each the product of a shadow from each arrow; the
// four squares are the chances and a measurement picks one pattern; a gate
// on one qubit moves its own bars; CNOT is a gate on both, and after H on
// the first qubit it makes a state where the two always agree, which is
// what chapter 5 is about.
//
// Real amplitudes throughout (lib/qpathTwoQubits.js says why that is exact
// for everything here). Patterns read first qubit then second.

const ZERO = <span className="qpc-ket">|0⟩</span>
const ONE = <span className="qpc-ket">|1⟩</span>

const near = (x, v, tol = 0.02) => Math.abs(x - v) <= tol

/* ── The steps ───────────────────────────────────────────── */

export const STEPS = [
  {
    id: 'two-switches',
    title: 'Two switches, four patterns',
    body: (
      <p>
        Chapter 1 began with switches. Two of them show four patterns, written first switch then second: 00, 01,
        10 and 11. Flip them until you have made all four.
      </p>
    ),
    task: 'Make all 4 patterns',
    render: ({ complete }) => <TwoSwitches complete={complete} />,
    after: <p>Four patterns, and the switches show exactly one of them at a time.</p>,
  },
  {
    id: 'two-arrows',
    title: 'Two arrows, four bars',
    body: (
      <p>
        Two qubits are two arrows. Together they have one <b>bar for every pattern</b>: the bar for 10 is the
        first arrow's shadow along {ONE} times the second arrow's shadow along {ZERO}, and so on for the other
        three. Drag the arrows and watch the bars.
      </p>
    ),
    task: 'Make the pattern 10 certain',
    render: ({ complete }) => (
      <TwoDials complete={complete} goal={(p) => p[2] >= 0.98} goalText="the pattern 10 gets 100%" start={[30, 10]} />
    ),
    after: (
      <p>
        First arrow at {ONE}, second at {ZERO}: one bar at full height and the other three at nothing. Two bits
        would show the same pattern, so far nothing new.
      </p>
    ),
  },
  {
    id: 'product-check',
    title: 'Half of one, all of the other',
    body: <p>Work out the bars without dragging. Each bar is a product of one shadow from each arrow.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="The first arrow is at 45 degrees and the second points at |0⟩. Which patterns have a chance?"
        options={['00 and 10, half each', '00 and 01, half each', 'All four, a quarter each']}
        answer={0}
        hint="The second arrow has no shadow along |1⟩, so every pattern ending in 1 gets a bar of zero."
        why="The first qubit can be 0 or 1, the second is always 0, so the patterns are 00 and 10, and the first arrow's two equal shadows give them half each."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'four-bars',
    title: 'Four at once',
    body: (
      <p>
        Now lean both arrows halfway. Every pattern gets a bar, and all four are tracked at the same time, each
        with its own sign. Two switches could only ever show one of them.
      </p>
    ),
    task: 'Make all four patterns equally likely',
    render: ({ complete }) => (
      <TwoDials
        complete={complete}
        goal={(p) => p.every((x) => near(x, 0.25))}
        goalText="each pattern gets 25%"
        start={[0, 0]}
      />
    ),
    after: (
      <p>
        Two qubits carry four bars, three carry eight, and n carry 2 multiplied by itself n times. The doubling
        from chapter 1 is now a list of numbers the machine keeps all at once, and the signs on them are what
        interference works with.
      </p>
    ),
  },
  {
    id: 'measure-two',
    title: 'Measuring two qubits',
    body: (
      <p>
        A measurement of both qubits answers with one pattern, with chances equal to the squared bars, and leaves
        the bars collapsed onto that pattern. Reset gives a fresh pair.
      </p>
    ),
    task: 'Measure until you have seen 3 different patterns',
    render: ({ complete }) => <MeasureTwo complete={complete} need={3} />,
    after: (
      <p>
        Four bars went in and one pattern came out. You never see the bars, only the one answer they chose, and
        running the same pair many times is still the way to read the odds.
      </p>
    ),
  },
  {
    id: 'gate-on-one',
    title: 'A gate on one qubit',
    body: (
      <p>
        A gate from chapter 2 can be applied to either qubit on its own. X on the second qubit swaps the bars
        whose second bit differs: 00 with 01, and 10 with 11. Starting from 00, make 01 certain.
      </p>
    ),
    task: 'Make the pattern 01 certain',
    render: ({ complete }) => (
      <GateLab
        complete={complete}
        goal={(p) => p[1] >= 0.98}
        goalText="the pattern 01 gets 100%"
        cnot={false}
        hint="X flips one qubit. In 01, which qubit is the 1?"
      />
    ),
    after: <p>One X on the second qubit. A gate on one qubit never touches the other one's bit.</p>,
  },
  {
    id: 'gate-check',
    title: 'H on one qubit',
    body: <p>H turns a certain answer into a fair coin, chapter 2. Apply that to one qubit of a pair.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Starting from 00, H is applied to the first qubit only. Which patterns have a chance?"
        options={['00 and 10, half each', '00 and 01, half each', 'All four, a quarter each']}
        answer={0}
        hint="H on the first qubit makes the first bit a coin. The second qubit is still 0."
        why="The first bit becomes 0 or 1 half each, and the second stays 0, so 00 and 10 share the chance. To spread all four you would need H on both."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'cnot',
    title: 'A gate on both qubits',
    body: (
      <p>
        <b>CNOT</b> is the first gate that needs two qubits. It flips the second qubit, but only when the first one
        is 1. Set each pattern on the switches, apply CNOT, and fill in the table.
      </p>
    ),
    task: 'Send all 4 patterns through CNOT',
    render: ({ complete }) => <CnotTable complete={complete} />,
    after: (
      <p>
        The first qubit is the <b>control</b> and never changes. The second is the <b>target</b> and is flipped
        exactly when the control reads 1.
      </p>
    ),
  },
  {
    id: 'cnot-check',
    title: 'Read the table',
    body: <p>Put the rule to work without the switches.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="CNOT is applied to the pattern 11. What comes out?"
        options={['11', '10', '01', '00']}
        answer={1}
        hint="The first bit is 1, so the second bit is flipped."
        why="The control is 1, so the target flips from 1 to 0: the pattern 10."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'cnot-spread',
    title: 'CNOT on a spread',
    body: (
      <p>
        Now give CNOT a control that is not decided. Starting from 00, make a pair where 00 and 11 each get half
        and the other two patterns get nothing.
      </p>
    ),
    task: 'Make 00 and 11 each 50%, with 01 and 10 at 0',
    render: ({ complete }) => (
      <GateLab
        complete={complete}
        goal={(p) => near(p[0], 0.5) && near(p[3], 0.5) && p[1] <= 0.01 && p[2] <= 0.01}
        goalText="00 and 11 get 50% each, 01 and 10 get 0"
        hint="Spread the first qubit with H, then let CNOT copy its answer onto the second."
      />
    ),
    after: (
      <p>
        H on the first, then CNOT. Read the bars: the two qubits are now 00 or 11, never 01 or 10. Whatever the
        first one answers, the second will agree. Chapter 5 is about this pair.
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
            <b>Two qubits have four bars</b>, one per pattern, each a product of a shadow from each arrow. Their
            squares are the chances, and a measurement answers with one pattern.
          </li>
          <li>
            <b>A gate on one qubit moves only its own bit.</b> n qubits carry 2 to the power n bars, all tracked at
            once, signs included.
          </li>
          <li>
            <b>CNOT acts on both</b>: it flips the target when the control is 1. On a spread control it makes a pair
            that always agrees.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: the four bars are the four amplitudes of the pair, and the rule that a bar is a product
          of two shadows holds only while the two qubits are separate. The next chapter is about pairs where it
          stops holding.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'You can hold two qubits at once.',
  text: 'Four bars, one per pattern, every one of them tracked at the same time, and a gate that makes one qubit answer for the other. Next: the pair that cannot be taken apart.',
}

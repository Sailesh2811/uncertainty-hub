import Choice from '../player/Choice'
import { patternCount } from '../../../lib/qpathMolecules'
import { BigCount, CountUp, SignFirst, SpreadThree, ThreeOrbitals } from './WhyMoleculesAreHardWidgets'

// Q-Path track "Molecules and drugs", chapter 1: why a molecule is hard for
// an ordinary computer. The arc: an orbital is a place electrons can sit,
// so a molecule's electrons fill its orbitals in one of a list of ways, and
// the list doubles with each orbital, the same doubling as the switches of the
// spine; a real catalyst has tens of orbitals, which no computer can list;
// chemists dodge this by keeping one filling and patching it, which fails
// when the true state is a signed mix of many fillings; three qubits hold
// such a mix (a spread and a sign) as easily as they hold one filling; but
// reading it still gives one filling per run, so the machine is a place to
// keep the mix, not a way to print the list.
//
// The counting is lib/qpathMolecules.js and the mix is lib/qpathMany.js.

/* ── The steps ───────────────────────────────────────────── */

export const STEPS = [
  {
    id: 'three-orbitals',
    title: 'Electrons fill orbitals',
    body: (
      <p>
        An <b>orbital</b> is a place in a molecule where electrons can sit, at most two of them. Here are three
        orbitals, each either empty or holding a pair. Flip the switches and find every way to fill them.
      </p>
    ),
    task: 'Find all eight fillings',
    render: ({ complete }) => <ThreeOrbitals complete={complete} />,
    after: (
      <p>
        Three orbitals, eight fillings: the same list as three switches, because each orbital is on or off. A
        molecule is a list of this kind, one entry per way its electrons could be arranged.
      </p>
    ),
  },
  {
    id: 'ten-orbitals',
    title: 'Add more orbitals',
    body: <p>Each new orbital can be empty or full whatever the others are doing.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="How many fillings do ten orbitals have?"
        options={['20', '100', '1,024', '10 × 10 × 10']}
        answer={2}
        hint="Each orbital doubles the list. Start from 2 for one orbital and double nine more times."
        why="Ten doublings of one give 1,024. Each orbital doubles the list, so the count is 2 to the power of the number of orbitals."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'count-up',
    title: 'How long is the list',
    body: (
      <p>
        Hydrogen needs two orbitals for a fair picture, water about seven, benzene about 36. The iron and sulphur
        heart of the enzyme that turns air into fertiliser, called <b>FeMoco</b>, needs about 54. Slide up to it.
      </p>
    ),
    task: 'Slide up to FeMoco, 54 orbitals',
    render: ({ complete }) => <CountUp complete={complete} need={54} max={60} />,
    after: (
      <p>
        About <BigCount value={patternCount(54)} /> fillings, each with its own number to store. No computer holds that list, and adding one
        orbital doubles it again.
      </p>
    ),
  },
  {
    id: 'one-pattern',
    title: 'Why not keep one filling',
    body: (
      <p>
        Each filling has an <b>energy</b>: a score, and lower is better, because a molecule settles into the
        lowest score it can reach. Chemists usually keep the one filling with the best score and add small
        corrections to it.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="For most molecules one filling plus corrections works well. Why does it fail for FeMoco?"
        options={[
          'FeMoco has too many atoms to draw',
          'Its true state is a mix of many fillings at once, with signs, and no single filling is close to it',
          'Its electrons do not sit in orbitals',
        ]}
        answer={1}
        hint="Think of unit 3: a state of many qubits is a list of signed bars. What if many bars are large?"
        why="When many fillings carry large bars with different signs, no one filling is a good start and the corrections are as large as the guess. Chemists call such a molecule strongly correlated, and metal centres like FeMoco's are the classic case."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'spread',
    title: 'Qubits hold the mix',
    body: (
      <p>
        Give each orbital a qubit: 0 for empty, 1 for full. Then the three qubits hold one bar per filling, all
        eight at once. Spread them evenly over every filling.
      </p>
    ),
    task: 'Spread the three qubits over all eight fillings',
    render: ({ complete }) => <SpreadThree complete={complete} />,
    after: (
      <p>
        Three gates, eight bars. The machine did not write eight numbers anywhere; the three qubits are the mix,
        and with 54 qubits the mix has 2 to the 54 bars.
      </p>
    ),
  },
  {
    id: 'sign',
    title: 'And the signs',
    body: (
      <p>
        The hard part of a molecule is not only how large each bar is but its sign, which decides how fillings
        add up or cancel. Make every filling with the first orbital full negative, and leave the rest positive.
      </p>
    ),
    task: 'Flip the sign of the fillings with the first orbital full',
    render: ({ complete }) => <SignFirst complete={complete} />,
    after: (
      <p>
        One gate signed half the list. An ordinary computer would rewrite half its table; the qubits carry the
        signs for free, which is exactly what the corrections struggle to capture.
      </p>
    ),
  },
  {
    id: 'read-one',
    title: 'What you can read out',
    body: <p>Think back to measuring many qubits in unit 3.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="54 qubits hold all 2 to the 54 signed bars. Can you read the whole list off the machine?"
        options={[
          'Yes, one bar per measurement',
          'No. Each run gives one filling, so you can only collect averages, such as the energy',
          'Yes, but only the large bars',
        ]}
        answer={1}
        hint="What does one measurement of many qubits give you: a list, or one pattern?"
        why="A measurement gives one filling per run. The machine is a place to keep the mix while you ask it for a few averages, and the energy is one such average. Chapter 3 of this track measures it."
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
            <b>A molecule is a list of fillings.</b> Each orbital is empty or full, so the list doubles with every
            orbital, and a catalyst's list outgrows every computer.
          </li>
          <li>
            <b>One filling is not enough for the hard cases.</b> When many fillings carry large signed bars, the
            usual guess plus corrections fails.
          </li>
          <li>
            <b>Qubits hold the mix, not a printout.</b> One qubit per orbital keeps every bar and every sign, and
            a run still gives one filling, so you ask for averages.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: a filling is what chemists call a Slater determinant, the mix beyond one filling is
          called correlation, and a molecule needing many fillings is strongly correlated. An orbital really holds
          two electrons of opposite spin, so a careful count gives each orbital two qubits: FeMoco's 54 orbitals
          become 108 (Reiher, Wiebe, Svore, Wecker and Troyer, PNAS 2017). The counts on the slider are orders of
          magnitude for a minimal picture of each molecule.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'The list is the problem.',
  text: 'A molecule is a signed mix of fillings, and the list doubles with every orbital. Qubits hold that mix the way the molecule does. Next, the smallest real case: hydrogen, drawn on two qubits, with its true state as a pair of bars.',
}

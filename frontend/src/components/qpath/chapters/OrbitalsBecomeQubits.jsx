import Choice from '../player/Choice'
import { CHEMICAL_ACCURACY, H2_BOND, groundPhi, h2Terms, mHa, pairState } from '../../../lib/qpathMolecules'
import { PairCounts } from './TwoQubitsWidgets'
import { OneFilling, SeparateArrows, TiltPair, TwoLevels } from './OrbitalsBecomeQubitsWidgets'

// Q-Path track "Molecules and drugs", chapter 2: hydrogen on two qubits. The
// arc: two hydrogen atoms brought together share two orbitals, a low one
// (the bond) and a high one, and the energy, a score where lower is better,
// sets them apart; with one qubit per orbital the two electrons can only
// read 10 or 01; the one-filling guess (pattern 10) is Hartree-Fock; tilting
// the pair's arrow a few degrees towards 01 reaches the true lowest energy
// within chemical accuracy; that small tilt matters, and it cannot be made
// by two separate arrows, so the true state is entangled; measured, it gives
// 10 nearly every time and 01 now and then.
//
// The numbers are lib/qpathMolecules.js over lib/quantum/h2Vqe.js (the H2
// molecule in its smallest basis, at 0.735 ångström).

const TERMS = h2Terms(H2_BOND)
const GROUND_PHI = groundPhi(TERMS)
const GROUND = pairState(GROUND_PHI)
const sign = (e) => `${e < 0 ? '−' : '+'}${Math.abs(e).toFixed(4)}`

/* ── The steps ───────────────────────────────────────────── */

export const STEPS = [
  {
    id: 'two-levels',
    title: 'Two atoms, two orbitals',
    body: (
      <p>
        Every arrangement of electrons has an <b>energy</b>: a score in units called hartree, and lower is better.
        Two hydrogen atoms share two orbitals, and the score of putting the electron pair in each one depends on
        how far apart the atoms are. Bring them together.
      </p>
    ),
    task: 'Bring the atoms to 0.70 Å or closer',
    render: ({ complete }) => <TwoLevels complete={complete} need={0.7} />,
    after: (
      <p>
        Far apart the two orbitals score about the same. Close together they split: the low one drops below where
        the atoms started, which is the bond, and the high one climbs.
      </p>
    ),
  },
  {
    id: 'only-two',
    title: 'One qubit per orbital',
    body: (
      <p>
        Give each orbital a qubit, 1 when the pair sits in it. Hydrogen has two electrons, and they travel
        together as a pair here.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Which of the four patterns can hydrogen's two electrons actually be in?"
        options={['All four', '00 and 11', '10 and 01 only', '11 only']}
        answer={2}
        hint="00 holds no electrons and 11 holds two pairs. Which patterns hold exactly one pair?"
        why="Exactly one pair means exactly one orbital on, so 10 (the pair low) or 01 (the pair high). The bars for 00 and 11 stay at zero for the rest of the chapter."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'hartree-fock',
    title: 'The one-filling guess',
    body: (
      <p>
        The obvious guess puts the pair in the low orbital and stops there. Set that filling on the two switches
        and read its energy, here with the atoms at their usual distance of {H2_BOND} Å.
      </p>
    ),
    task: 'Put the pair in the low orbital',
    render: ({ complete }) => <OneFilling complete={complete} />,
    after: (
      <p>
        {sign(TERMS.hf)} hartree. Chemists call this one-filling guess Hartree-Fock, and it is the starting point
        of nearly every calculation.
      </p>
    ),
  },
  {
    id: 'tilt',
    title: 'Tilt the pair',
    body: (
      <p>
        The true lowest energy is {sign(TERMS.exact)}, a little lower than the guess. Chemists need it within{' '}
        {mHa(CHEMICAL_ACCURACY).toFixed(1)} millihartree (thousandths of a hartree), called <b>chemical
        accuracy</b>. The two allowed patterns make one arrow: right is 10, up is 01. Tilt it.
      </p>
    ),
    task: 'Reach chemical accuracy',
    render: ({ complete }) => <TiltPair complete={complete} start={0} />,
    after: (
      <p>
        A tilt of about {Math.abs(Math.round(GROUND_PHI))} degrees below the line, so a small negative bar on 01.
        The best state is a mix of the two fillings, not either one.
      </p>
    ),
  },
  {
    id: 'small-bar',
    title: 'A small bar that matters',
    body: (
      <p>
        At the best tilt the 01 bar is about −{Math.abs(GROUND[1]).toFixed(2)}, so the pair is found high about
        once in a hundred.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Could a chemist drop that small bar and keep the one-filling guess?"
        options={[
          'Yes, one per cent cannot matter',
          `No. Dropping it costs ${mHa(TERMS.correlation).toFixed(0)} millihartree, more than ten times chemical accuracy`,
          'Yes, because the bar is negative',
        ]}
        answer={1}
        hint="Compare the guess with the true energy. Which is larger: their difference, or the accuracy chemists need?"
        why={`The guess sits ${mHa(TERMS.correlation).toFixed(1)} millihartree above the truth, and the target is ${mHa(CHEMICAL_ACCURACY).toFixed(1)}. That difference has a name, the correlation energy, and in a hard molecule it is made of thousands of small bars like this one.`}
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'two-arrows',
    title: 'Two separate arrows',
    body: (
      <p>
        Could each orbital's qubit just hold its own arrow? Point the two arrows to build the ground state: a
        large bar on 10, a small negative one on 01, nothing on 00 and 11.
      </p>
    ),
    task: 'Build it, or find out why you cannot',
    render: ({ complete, done }) => <SeparateArrows complete={complete} done={done} />,
    after: (
      <p>
        The two orbitals are entangled, the Bell pair of chapter 5 in a gentler form. The mix lives in the pair, not
        in either qubit, and a classical list of one arrow per orbital misses it.
      </p>
    ),
  },
  {
    id: 'measure',
    title: 'Measure the molecule',
    body: <p>Prepare the ground state a hundred times and read both qubits each time.</p>,
    task: 'Measure 100 copies',
    render: ({ complete }) => <PairCounts complete={complete} state={GROUND} label="100 copies of hydrogen's ground state" />,
    after: (
      <p>
        Nearly always 10, now and then 01, never 00 or 11. The counts show the sizes of the bars; the minus sign
        does not show here, and the next chapter gets at it by asking a second question.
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
            <b>Energy is the score, and lower wins.</b> Bringing two atoms together splits their shared orbitals,
            and the low one is the bond.
          </li>
          <li>
            <b>Orbitals become qubits.</b> One qubit per orbital, on when filled, so hydrogen is two qubits that
            only ever read 10 or 01.
          </li>
          <li>
            <b>The truth is a tilt away from the guess.</b> A small, signed bar on the second filling brings the
            energy to chemical accuracy, and it makes the two orbitals entangled.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: this is H2 in the STO-3G basis, the smallest one, with the symmetry that leaves one pair
          and two orbitals. The 01 filling is a double excitation, both electrons promoted at once. The difference
          between the guess and the truth, {mHa(TERMS.correlation).toFixed(1)} millihartree here, is the correlation
          energy, and chemical accuracy is 1 kcal/mol, about 1.6 millihartree.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'Hydrogen fits on two qubits.',
  text: 'Two orbitals, two qubits, one tilted arrow whose small signed bar carries the correlation. Next, the method a real machine uses to find that tilt: turn a dial, measure the energy, keep the lower one.',
}

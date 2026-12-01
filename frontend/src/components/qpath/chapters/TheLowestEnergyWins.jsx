import Choice from '../player/Choice'
import { CHEMICAL_ACCURACY, H2_BOND, H2_BOND_MEASURED, bondCurve, curveMinimum, groundPhi, h2Terms, mHa } from '../../../lib/qpathMolecules'
import { BondScan, DialDescent, NoisyReadout, TwoQuestions } from './TheLowestEnergyWinsWidgets'

// Q-Path track "Molecules and drugs", chapter 3: the variational method. The
// arc: a machine cannot read an energy off a qubit; it asks many copies two
// questions (up or down, front or back), averages each, and the energy, the
// score where lower is better, is a fixed sum of the two averages; no single
// question reads both; so the method is to turn the dial, measure the score,
// keep the lowest, which reaches chemical accuracy; no setting ever scores
// below the true energy, which is why keeping the lowest is safe; wrong
// readings push the score up, and mitigation undoes that; repeating the
// whole search at each distance finds the bond length; and far apart the
// one-filling guess fails badly, which the dial fixes.
//
// The numbers are lib/qpathMolecules.js over lib/quantum/h2Vqe.js.

const TERMS = h2Terms(H2_BOND)
const CURVE = bondCurve()
const FAR = CURVE.at(-1)
const MIN = curveMinimum(CURVE)
const FAR_PHI = Math.abs(Math.round(groundPhi(h2Terms(FAR.R))))
const sign = (e) => `${e < 0 ? '−' : '+'}${Math.abs(e).toFixed(4)}`

/* ── The steps ───────────────────────────────────────────── */

export const STEPS = [
  {
    id: 'two-questions',
    title: 'The energy is two averages',
    body: (
      <p>
        A machine cannot read the energy, the score where lower is better, off a qubit. It asks many copies a
        question, each answers +1 or −1, and it averages. For hydrogen the energy is a fixed sum of two averages:
        one for up or down, one for front or back. Ask both.
      </p>
    ),
    task: 'Ask both questions',
    render: ({ complete }) => <TwoQuestions complete={complete} phi={-20} shots={200} />,
    after: (
      <p>
        Two averages and three fixed numbers give the energy. Ask again and it moves a little, because two
        hundred answers are never exactly the odds.
      </p>
    ),
  },
  {
    id: 'one-question',
    title: 'Why two runs',
    body: <p>Each copy was asked only one of the two questions.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Why not ask each copy both questions and save half the copies?"
        options={[
          'Asking twice is too slow',
          'A measurement moves the state to the end of its axis, so the second answer is about the moved state, not the molecule',
          'The second question always answers +1',
        ]}
        answer={1}
        hint="Think of measuring sideways: after an up-or-down answer, where is the point on the globe?"
        why="After the first answer the point sits at a pole, and a pole is a coin for front or back whatever the molecule was. So the copies are split: some asked one question, some the other."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'descend',
    title: 'Turn, read, keep the best',
    body: (
      <p>
        Now the method. Turn the dial that prepares the pair, read the energy, and keep the lowest you have seen.
        Each reading leaves a dot on the plot. You do not get to see the curve, only the dots you made.
      </p>
    ),
    task: `Get your best within ${mHa(CHEMICAL_ACCURACY).toFixed(1)} mHa of the truth`,
    render: ({ complete }) => <DialDescent complete={complete} start={30} />,
    after: (
      <p>
        A few degrees below zero, as in chapter 2. This loop, a classical computer turning the dial and a quantum
        one reading the score, is called the variational quantum eigensolver, or VQE.
      </p>
    ),
  },
  {
    id: 'never-below',
    title: 'Never below the truth',
    body: <p>Every dot you made sat on or above the true lowest energy.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Could some dial setting ever score below the true lowest energy?"
        options={[
          'Yes, with a lucky setting',
          'No. Every state is a mix of the true states, and a mix cannot score below its lowest member',
          'Only for large molecules',
        ]}
        answer={1}
        hint="If the true lowest energy is the lowest any state can have, what does a mix of states score?"
        why="A trial state scores an average of the true energies, weighted by how much of each it holds, and an average is never below its smallest part. So the lowest score you find is always an upper bound, and keeping the lowest is safe."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'noise',
    title: 'Wrong readings',
    body: (
      <p>
        A real machine sometimes reads +1 as −1. Set the dial to its best and compare a perfect machine with one
        that misreads 5 copies in a hundred.
      </p>
    ),
    task: 'See both 0% and 5% wrong readings',
    render: ({ complete }) => <NoisyReadout complete={complete} start={0.02} />,
    after: (
      <p>
        Misreadings shrink both averages towards zero, which pulls the score up, far outside chemical accuracy.
        Because the shrink is the same for both, it can be measured on known states and divided out: this is
        error mitigation.
      </p>
    ),
  },
  {
    id: 'bond-length',
    title: 'Find the bond',
    body: (
      <p>
        The score also depends on how far apart the atoms are. At each distance, turn the dial to its best and
        keep that lowest score. The distance with the lowest of all is the length of the bond.
      </p>
    ),
    task: 'Find the distance with the lowest energy',
    render: ({ complete }) => <BondScan complete={complete} />,
    after: (
      <p>
        {MIN.R.toFixed(2)} Å on this grid. Measured in the lab, the hydrogen bond is {H2_BOND_MEASURED} Å: two
        qubits and a dial found a real property of a real molecule.
      </p>
    ),
  },
  {
    id: 'far-apart',
    title: 'Pulled apart',
    body: (
      <p>
        At {FAR.R.toFixed(1)} Å the one-filling guess scores {sign(FAR.hf)} and the truth is {sign(FAR.exact)}, a
        miss of {mHa(FAR.hf - FAR.exact).toFixed(0)} millihartree.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Why does the one-filling guess fail so badly when the atoms are far apart?"
        options={[
          'The atoms stop having orbitals',
          'It keeps both electrons together in one orbital and cannot say one electron on each atom, which needs 10 and 01 in equal measure',
          'The machine is noisier at long distances',
        ]}
        answer={1}
        hint="Far apart, each hydrogen atom keeps its own electron. Can a single filling of the shared orbitals say that?"
        why={`One electron on each atom is a near even mix of the two fillings, so the best dial turns to about ${FAR_PHI} degrees, close to the halfway 45. The guess cannot mix, and pays for it in score. Breaking bonds is where the one-filling picture is worst.`}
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
            <b>The energy is measured as averages.</b> Copies are asked up or down or front or back, and the score
            is a fixed sum of the two averages.
          </li>
          <li>
            <b>Turn the dial, keep the lowest.</b> No setting can score below the truth, so the lowest you find is
            the best estimate, and the search reached chemical accuracy.
          </li>
          <li>
            <b>Noise lifts the score, and the scan finds the bond.</b> Wrong readings push the energy up until they
            are mitigated, and repeating the search at each distance finds the bond length.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: this is the variational quantum eigensolver (VQE), and the averages are expectation
          values of the Pauli operators Z and X. Chemical accuracy is 1 kcal/mol, about{' '}
          {mHa(CHEMICAL_ACCURACY).toFixed(1)} millihartree. The 2% and 5% are readout error rates; mitigation here
          is dividing by the known shrink factor. The truth at {H2_BOND} Å is {sign(TERMS.exact)} hartree in the
          STO-3G basis, which is partly why the lab's {H2_BOND_MEASURED} Å and this grid's {MIN.R.toFixed(2)} differ a little.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'The lowest energy wins.',
  text: 'Turn a dial, measure a score built from two averages, keep the lowest. It finds the true state, it survives noise once the noise is mitigated, and repeated at each distance it finds the bond. Next, why a lower score is what makes a drug stick.',
}

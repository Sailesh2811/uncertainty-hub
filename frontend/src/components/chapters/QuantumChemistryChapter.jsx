import MathText from '../MathText.jsx'
import SectionRail from '../SectionRail.jsx'
import { Link } from 'react-router-dom'
import LessonLink from '../LessonLink.jsx'
import {
  ChapterRoot,
  ChapterPageOpen,
  ChapterCover,
  Part,
  Prose,
  Figure,
  RealWorld,
  Trap,
  Takeaway,
  Worked,
  SelfCheck,
  ChapterExit,
  Split,
  Rail,
  Row,
} from './Chapter.jsx'
import { useChapterPage } from './useChapterPage.js'
import ChemDissociation from './figures/ChemDissociation.jsx'
import ChemMapping from './figures/ChemMapping.jsx'
import ChemScaling from './figures/ChemScaling.jsx'
import ChemMeasurement from './figures/ChemMeasurement.jsx'
import VariationalRecap from './figures/VariationalRecap.jsx'
import './chapters.css'

/**
 * Quantum Chemistry, lesson 3 of the Advanced Quantum Algorithms elective
 * (AICTE, 2026-10), written as the research track's fourth hand-built
 * chapter. The elective's capstone, the VQE ground state project, is this
 * lesson's calculation run end to end.
 *
 * This is the application everyone reaches for first when asked what a
 * quantum computer is for, which is exactly why it deserves a chapter that
 * runs the calculation instead of describing it. So this one does. Every
 * figure below is computed from the STO-3G basis functions up, with no
 * tabulated energies and no fitted curves:
 *
 *  - The dissociation curve is a complete minimal-basis calculation on H2,
 *    integrals and all, giving both the mean-field energy and the exact one.
 *    Its test checks it against the textbook values, which the module does
 *    not contain.
 *  - The mapping figure builds the Jordan-Wigner and Bravyi-Kitaev index sets
 *    and measures the operator weight exactly, giving an identity clean
 *    enough to state: N against log2(N) + 1.
 *  - The scaling table is plain combinatorics on orbital and electron counts.
 *  - The measurement figure is the same molecule as an actual four-qubit
 *    Pauli Hamiltonian, built by second quantization and projection, whose
 *    ground state energy agrees with the closed-form answer to machine
 *    precision. That agreement is the chapter's own check on itself.
 *
 * The argument the chapter is making, and the reason the figures are in this
 * order: the hard part of quantum chemistry is not writing the Hamiltonian
 * down, and it is not the qubit count either. It is that the quantity you
 * need is small, the precision you need on it is smaller, and paying for that
 * precision by sampling is expensive in a way that gets worse rather than
 * better as the molecule grows.
 *
 * See figures/quantumChemistry.js and figures/quantumChemistry.test.js.
 *
 * Voice: as the rest of the course. Short sentences, plain words, no em
 * dashes anywhere a reader sees.
 */

const FIGURES = ['dissoc', 'mapping', 'scaling', 'shots', 'claims']

/* The closing recap: each claim the chapter made, and what it rests on. */
const RECAP = [
  { claim: 'With the nuclei fixed, a molecule\'s energy is one electronic Hamiltonian.', rests: 'The Born-Oppenheimer approximation: a proton is about two thousand times heavier than an electron (part 1).' },
  { claim: 'The target is the correlation energy, to 1.6 millihartree.', rests: 'A complete minimal-basis calculation on H2: Hartree-Fock against exact (part 1).' },
  { claim: 'Mean-field theory fails qualitatively when a bond is stretched.', rests: 'The weight of the second configuration rising toward one half at long range (part 1).' },
  { claim: 'Jordan-Wigner touches up to N qubits per operator; Bravyi-Kitaev at most log2(N) + 1.', rests: 'The index sets built and counted exactly, orbital by orbital (part 2).' },
  { claim: 'The qubit count is not the obstacle; the exact classical cost is.', rests: 'Qubits, integrals and determinants for five molecules (part 3).' },
  { claim: 'One H2 energy at chemical accuracy costs millions of shots.', rests: 'The fifteen-term four-qubit Hamiltonian and the shot formula (part 4).' },
  { claim: 'An exact answer is still only exact within its basis set.', rests: 'The minimal-basis energy sits 37 millihartree above the real H2 energy (part 1).' },
]

const RECORD = [
  { k: 'Assumes', v: <>The loop from <LessonLink id="vqe" />, and its idea that a Hamiltonian is a matrix whose lowest eigenvalue you want. <LessonLink id="hamiltonian_simulation" /> for a Hamiltonian written as a sum of Pauli terms</> },
  { k: 'Figures', v: '5: four computed from a real electronic structure calculation run in the page, and a closing recap table' },
  { k: 'Ends with', v: 'A guided lab and this lesson\'s open research questions' },
]

export default function QuantumChemistryChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('quantum_chemistry', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="quantum_chemistry"
        title="Quantum Chemistry"
        lede="This is the application people name first, and it is the one where the numbers are most worth checking. So this chapter checks them: it runs a complete electronic structure calculation on a hydrogen molecule in the page, turns that molecule into an actual four-qubit Hamiltonian, and then prices what it would cost to solve on hardware."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Say what a molecular Hamiltonian is made of, and what the Born-Oppenheimer approximation removes from it.</li>
            <li>Name the quantity every method in the field is trying to recover, and show why the mean-field answer misses it by more than chemistry can tolerate.</li>
            <li>Put fermions on qubits two different ways, and say exactly what each one costs.</li>
            <li>Read the three cost columns of a molecule, and say which of them is the one that actually blocks progress.</li>
            <li>Compute the measurement budget for the smallest molecule there is, and explain why it is the binding constraint rather than the qubit count.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-problem') && (
      <Part
        id="part-problem"
        index={1}
        eyebrow="What is actually being computed"
        title="The energy is easy to write down and hard to get right"
        lede="A molecule's Hamiltonian fits on one line, and the answer it defines is out of reach for anything but the smallest cases. This part runs the smallest case, completely, and shows exactly where the difficulty enters."
      >
        <Split lean>
        <Prose>
          <p>
            Start with what a molecule is, as far as this calculation is
            concerned. It is a set of nuclei with positive charges and a set of
            electrons with negative ones, all attracting and repelling each
            other by Coulomb's law. Nothing else is in the problem.
          </p>
          <p>
            The first simplification is the Born-Oppenheimer approximation. A
            proton is about two thousand times heavier than an electron, so on
            the timescale over which electrons rearrange, the nuclei barely
            move. Treat them as fixed, and the nuclear repulsion becomes a
            constant rather than a term to solve for. What is left is the
            electronic Hamiltonian:
          </p>
          <MathText value="\hat{H} \;=\; \sum_{pq} h_{pq}\, a_p^\dagger a_q \;+\; \tfrac{1}{2}\sum_{pqrs} h_{pqrs}\, a_p^\dagger a_r^\dagger a_s a_q" display />
          <p>
            An orbital is a function of position that describes where one
            electron can be found; a spin orbital adds the electron's spin, up
            or down.
          </p>
          <p>
            The a operators create and destroy an electron in an
            orbital, and the h coefficients are integrals over those orbitals: the one-index
            ones cover kinetic energy and attraction to the nuclei, the
            four-index ones cover repulsion between electrons. Every one of
            those integrals can be computed on a laptop, quickly, and this
            chapter computes them. Writing the Hamiltonian down is not the hard
            part.
          </p>
        </Prose>

        <Rail>
          <Trap
            claim="A quantum computer would solve chemistry exactly."
            truth="It would solve the problem exactly within a chosen basis set, which is a different thing. The exact answer in this chapter's minimal basis is about -1.137 Hartree; the real answer for H2 is about -1.174. That gap of 37 millihartree is basis set error, more than twenty times chemical accuracy, and no algorithm removes it. Only a bigger basis does, and a bigger basis is more orbitals, which is more qubits."
          />
        </Rail>
        </Split>

        <Split>
        <Prose>
          <p>
            The hard part is its lowest eigenvalue. The obvious approach is
            mean-field: give each electron its own orbital, chosen so that each
            one moves in the average field of the others. That is the
            Hartree-Fock method, it is cheap, and it typically recovers about
            99 percent of the total energy. The remaining one percent is called
            the correlation energy, and it is where all the chemistry is.
          </p>
          <p>
            To see why one percent matters, you need the accuracy chemistry
            actually asks for. Reaction rates depend exponentially on energy
            differences, so a useful prediction needs the energy to about 1
            kcal/mol. In the hartree, the natural energy unit of atoms (about
            27.2 electronvolts), that is 1.6 millihartree. That number is
            called chemical accuracy. Now look at what mean-field theory misses.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="dissoc"
            label="The mean-field answer, the exact answer, and the gap"
            caption="A complete minimal-basis calculation on H2, run in the page. The upper curve is Hartree-Fock, the lower one is exact in the same basis, and the shaded gap is the correlation energy that every method in this chapter exists to recover."
          >
            <ChemDissociation />
          </Figure>

          <Takeaway>
            The target is not the total energy. It is the last one percent of it,
            to a precision of 1.6 millihartree, in cases where the mean-field
            starting point may be qualitatively wrong. That is the problem, and
            it is worth holding on to while the rest of the chapter prices the
            proposed solution.
          </Takeaway>
        </Rail>
        </Split>

        <Worked
          title="Why stretching a bond breaks mean-field theory completely"
          question="At the equilibrium bond length Hartree-Fock is out by about 20 millihartree. Pull the atoms apart and it is out by nearly 300. What changed?"
          steps={[
            { do: 'Write what Hartree-Fock assumes about H2: both electrons occupy the same bonding orbital, which is half on one atom and half on the other.', why: 'That is what a single determinant means. It is one arrangement of electrons among orbitals, and it is the only one the method has.' },
            { do: 'Ask what that state describes at large separation. Each electron is half on each atom, independently, so a quarter of the time both electrons are on the same nucleus.', why: 'Two hydrogen atoms miles apart are never both electrons on one nucleus. The mean-field state contains an ionic component that physically should not be there, and its energy cost does not go away with distance.' },
            { do: 'Add the second configuration, both electrons in the antibonding orbital, and let the two mix.', why: 'The mixture can cancel the ionic part exactly. The figure\'s readout shows the weight of that second configuration climbing from about 1 percent at equilibrium to nearly half at long range.' },
          ]}
          answer={<p>Nothing changed about the method; what changed is whether one arrangement of electrons is a good description at all. Near equilibrium it is, and the error is a small correction. At dissociation it is not, and no amount of optimizing a single determinant fixes it. This is the difference between weak and strong correlation, and strong correlation is exactly where classical methods are least reliable and where a quantum computer is most often proposed.</p>}
        />

        <SelfCheck
          question="Someone reports that their method gets 99.5 percent of the total energy of a molecule. Is that good?"
          answer="It is not enough information to say, and as stated it is probably a bad sign. For H2 the total energy is about 1.13 Hartree, so half a percent of it is 5.7 millihartree, which is three times chemical accuracy. For a larger molecule the total energy is much bigger and the same percentage is much worse. Percentages of the total energy are the wrong unit entirely: what matters is the absolute error in the energy differences being predicted."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-mapping') && (
      <Part
        id="part-mapping"
        index={2}
        eyebrow="Getting the molecule onto the machine"
        title="Electrons are antisymmetric and qubits are not"
        lede="A qubit register does not automatically behave like a set of electrons, because swapping two electrons flips the sign of the state and swapping two qubits does not. Fixing that is what a fermionic mapping is, and it has a measurable price."
      >
        <Split>
        <Prose>
          <p>
            The natural way to store an orbital is one qubit per spin orbital,
            holding whether it is occupied. Four spin orbitals, four qubits,
            and the basis state 1100 means the two lowest orbitals are full.
            That much is easy.
          </p>
          <p>
            The difficulty is antisymmetry. Exchanging two electrons multiplies
            the wavefunction by minus one, and this is not a convention: it is
            why matter has structure, since without it every electron in an
            atom would sit in the lowest orbital. Exchanging two qubits does
            nothing of the sort.
          </p>
          <p>
            The Jordan-Wigner encoding recovers the sign by keeping track of it
            explicitly. Acting on orbital p means also counting how many
            orbitals below p are occupied, and that count comes as a string of
            Z operators running from qubit 0 up to qubit p. The occupation is
            one qubit; the string is everything below it.
          </p>
          <MathText value="a_p \;\longrightarrow\; \Bigl(\textstyle\bigotimes_{q<p} Z_q\Bigr) \otimes \frac{X_p + iY_p}{2}" display />
          <p>
            The Bravyi-Kitaev encoding stores something different: a mixture of
            occupations and partial sums, arranged so that both the occupation
            of an orbital and the parity below it can be read from a
            logarithmic number of qubits. The figure measures both, exactly,
            by building the index sets rather than quoting the scaling.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="mapping"
            label="What one fermionic operator costs, in qubits touched"
            caption="How many qubits one creation or annihilation operator has to act on, orbital by orbital, under each encoding. Jordan-Wigner's worst case is the register size; Bravyi-Kitaev's is exactly log2 of it, plus one."
          >
            <ChemMapping />
          </Figure>

          <RealWorld title="Why this is a hardware question, not just a theory one">
            <p>
              A long Z string is nearly free on a trapped-ion machine, where any
              two qubits can interact directly. On a superconducting chip, where
              a qubit talks only to its neighbours, every operator that reaches
              across the register has to be routed there and back with swap
              gates, and the depth that costs is depth spent decohering. The
              choice between the two encodings is made per device, and neither is
              simply better.
            </p>
          </RealWorld>
        </Rail>
        </Split>

        <Row>
        <Takeaway>
          Jordan-Wigner is the natural encoding, in the precise sense that it
          stores exactly what you would think to store. It pays for
          antisymmetry with an operator that touches N qubits in the worst
          case. Bravyi-Kitaev pays a little more on the cheap orbitals and
          brings the worst case down to exactly log2(N) + 1.
        </Takeaway>

        <Trap
          claim="Bravyi-Kitaev is strictly better than Jordan-Wigner, so there is no reason to use the older encoding."
          truth="The figure shows the first few orbitals, where Jordan-Wigner needs fewer qubits per operator than Bravyi-Kitaev does. It is a trade, not an improvement: one encoding is cheap on occupations and expensive on parities, the other splits the difference. On top of that Jordan-Wigner keeps a physical meaning that Bravyi-Kitaev gives up, since each qubit is one orbital's occupation and can be read as such."
        />
        </Row>

        <SelfCheck
          question="Under Jordan-Wigner, an operator on the very first orbital touches one qubit and an operator on the last touches all of them. Why is the average cost still a problem?"
          answer="Because the Hamiltonian contains terms on every pair and quadruple of orbitals, not a few convenient ones, so the expensive operators are not avoidable by choosing which orbitals to use. The average Jordan-Wigner weight over the register is about half the register size, which still grows linearly, while the Bravyi-Kitaev average stays logarithmic. Reordering the orbitals can help for a particular molecule, and it does not change the scaling."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-scaling') && (
      <Part
        id="part-scaling"
        index={3}
        eyebrow="What it costs"
        title="Three numbers per molecule, and the alarming one is not the qubit count"
        lede="The number quoted in headlines is how many qubits a molecule needs. That is the least of the three costs, and putting all three in one table is the fastest way to see why."
      >
        <Split lean>
        <Prose>
          <p>
            A molecule's cost can be read in three currencies. The first is
            qubits: one per spin orbital, so a molecule with 54 spatial
            orbitals needs 108. The second is terms: the Hamiltonian has a
            distinct two-electron integral for each combination of four
            orbitals, which grows as the fourth power of the orbital count, and
            the number of Pauli terms a quantum algorithm must handle is
            proportional to it.
          </p>
          <p>
            The third is the exact classical cost. To solve the problem exactly
            you have to consider every way of placing the electrons among the
            orbitals, and that count is a binomial coefficient. It is the
            reason the field exists, so it is worth looking at directly rather
            than being told it is large.
          </p>
        </Prose>

        <Rail>
          <Trap
            claim="Exact classical chemistry is exponential, so a quantum computer offers an exponential speedup."
            truth="The comparison is against the wrong method. Nobody runs exact diagonalization on a real molecule; they run coupled cluster and its relatives, which are polynomial and often accurate to chemical accuracy. A speedup claim has to beat those, not the method everyone already abandoned. On top of that, a quantum algorithm needs a starting state with decent overlap on the true ground state, and preparing one is hard for exactly the strongly correlated molecules where the classical methods are shakiest."
          />

          <Takeaway>
            Across the whole table the qubit count grows by a factor of 27 and
            the determinant count by a factor of 10^29. The classical wall is
            real and it is the reason for the field. The qubit count is not the
            thing standing in the way.
          </Takeaway>
        </Rail>
        </Split>

        <Figure
          id="scaling"
          label="Qubits, terms and determinants, for five molecules"
          wide
          caption="Each row is a molecule in a named basis. Qubits and integrals grow slowly. The determinant count, which is what an exact classical calculation costs, does not."
        >
          <ChemScaling />
        </Figure>

        <SelfCheck
          question="A molecule needs 108 qubits for its Hamiltonian. Roughly how many logical qubits does a fault-tolerant machine need to run the calculation, and why is the answer not 108?"
          answer="Substantially more than 108, because the algorithm needs working space on top of the register that holds the state: ancillas for phase estimation, for arithmetic on the coefficients, and for magic state distillation. Those are logical qubits, each of which is itself hundreds or thousands of physical ones under a surface code. Published resource estimates for FeMoco land in the millions of physical qubits, and the 108 in the table is only the part of the machine that holds the molecule."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-measure') && (
      <Part
        id="part-measure"
        index={4}
        eyebrow="The bill"
        title="The shot count is the obstacle, and it is worse than it looks"
        lede="Here is the same molecule as an actual four-qubit Hamiltonian, and here is what it would cost to measure its energy to the accuracy chemistry needs. The number is larger than most accounts of the field mention."
      >
        <Split lean>
        <Prose>
          <p>
            Everything so far has been about writing the problem down. This
            part is about paying for the answer, and it uses the same molecule
            in its final form: the four-qubit Hamiltonian that comes out of
            applying the Jordan-Wigner encoding to the integrals computed in
            part one. Fifteen Pauli terms, which is the published count for H2
            in this basis.
          </p>
          <p>
            A variational algorithm estimates the energy by preparing a state,
            measuring one Pauli term, and repeating. Each run returns a single
            sample worth plus or minus that term's coefficient, so the estimate
            converges as one over the square root of the number of runs. Invert
            that and the runs needed grow as the square of the coefficients'
            total size divided by the accuracy wanted.
          </p>
          <MathText value="N_{\text{shots}} \;\approx\; \Bigl(\frac{\sum_i \lvert c_i \rvert}{\varepsilon}\Bigr)^{2}" display />
          <p>
            Both quantities in that fraction are known here. The coefficients
            are computed rather than assumed, and the accuracy is the 1.6
            millihartree chemistry asks for. So the number below is not an
            estimate of an estimate.
          </p>
        </Prose>

        <Rail>
          <Trap
            claim="The measurement problem will go away as hardware gets faster."
            truth="Faster hardware helps linearly and the problem grows polynomially in molecule size on top of the square in accuracy, so speed alone does not close the gap. The real progress is algorithmic: better grouping of commuting terms, importance sampling across terms, and moving away from term-by-term estimation altogether. Phase estimation on a fault-tolerant machine avoids the sampling cost entirely, and pays for it with circuits far deeper than current hardware can run."
          />

          <Takeaway>
            Two electrons in two orbitals, on four qubits, needs millions of
            circuit runs for one energy at chemical accuracy, and an optimizer
            needs thousands of energies. The qubit count for this molecule is
            four. Time, not width, is what stands in the way of variational
            quantum chemistry.
          </Takeaway>
        </Rail>
        </Split>

        <Figure
          id="shots"
          label="Fifteen terms, and what they cost to measure"
          wide
          caption="The four-qubit Hamiltonian of H2, term by term, with the measurement budget for one energy evaluation at three different accuracy targets."
        >
          <ChemMeasurement />
        </Figure>

        <SelfCheck
          question="A team reports a VQE energy for a small molecule accurate to 1 millihartree, using ten thousand shots per term. What should you check?"
          answer="Whether the accuracy quoted is statistical or total. Ten thousand shots per term gives a standard error per term of roughly the coefficient over a hundred, and those errors add in quadrature across terms, so the sampling error alone is typically well above a millihartree for anything but a trivial Hamiltonian. An agreement that good with that few shots usually means the result was compared against a known answer, or that error mitigation was tuned using one, which is a different and much weaker claim than predicting an unknown energy."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-verdict') && (
      <Part
        id="part-verdict"
        index={5}
        eyebrow="The chapter on one page"
        title="Every claim, and what it rests on"
        lede="A recap of the chapter in one table. Each row is something the chapter said about quantum chemistry, next to the calculation or count that supports it."
      >
        <Split lean>
        <Figure
          id="claims"
          label="The chapter's claims, and their support"
          wide
          caption="One row per claim, in the order the chapter made them. Every number in the right-hand column was computed in the page from the STO-3G basis functions up, or counted exactly. The lab's LiH and BeH2 curves are fitted shapes, not calculations, and no row here rests on them."
        >
          <VariationalRecap rows={RECAP} />
        </Figure>

        <Rail>
          <Takeaway>
            A molecular Hamiltonian is easy to write down and its integrals are
            cheap to compute. The difficulty is the last one percent of the
            energy, needed to 1.6 millihartree, in exactly the cases where the
            mean-field starting point is worst. The qubit count for an
            interesting molecule is about a hundred, which is not the obstacle.
            The measurement budget is millions of shots per energy for the
            smallest molecule there is, and that is what stands in the way
            today.
          </Takeaway>

          <SelfCheck
            question="One sentence: what would have to change for quantum chemistry to become useful?"
            answer="Either the measurement cost of the variational route has to fall by several orders of magnitude, through better term grouping and estimation rather than faster hardware, or error corrected machines have to arrive and make phase estimation possible, which removes the sampling problem and replaces it with a circuit depth problem. Both are being worked on, and neither is close to done."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>Every open question below is one this chapter's own figures ran into directly, which is why it belongs here rather than in a closing paragraph. The elective capstone, the <Link to="/projects/vqe-ground-state-chemistry" className="lesson-link">VQE ground state project</Link>, runs this calculation for H2 and LiH. Next in the elective is <LessonLink id="quantum_walks" />.</>}
        settled={[
          'Write down a molecular Hamiltonian and say what the Born-Oppenheimer approximation removed from it.',
          'Name correlation energy as the target, and show with a real calculation that the mean-field answer misses it by more than chemistry can tolerate.',
          'Put fermions on qubits two ways, and measure exactly what each costs per operator.',
          'Read a molecule\'s three cost columns and say which one is actually binding.',
          'Compute the shot budget for a real four-qubit Hamiltonian at chemical accuracy, and explain why it grows the way it does.',
        ]}
        deferred={[
          {
            k: 'Preparing a good starting state',
            v: 'Every quantum algorithm here assumes a state with decent overlap on the true ground state. Producing one is hard for exactly the strongly correlated molecules the field is aimed at, and it is not solved.',
          },
          {
            k: 'Basis set error',
            v: 'This chapter works in a minimal basis, where the exact answer is still 37 millihartree from reality. Getting a real answer means a much larger basis, and the qubit and term counts grow with it.',
          },
          {
            k: 'Which molecules actually need this',
            v: 'Classical methods are excellent on weakly correlated systems, which is most of chemistry. Pinning down the molecules whose structure those methods genuinely cannot exploit is an open question and a shorter list than the slogans suggest.',
          },
          {
            k: 'Fault-tolerant resource estimates',
            v: 'The estimates for a useful instance have fallen by several orders of magnitude over the past decade and are still large. Where they settle decides when, and whether, this becomes practical.',
          },
          {
            k: 'Further reading',
            v: 'McArdle et al., "Quantum computational chemistry", Reviews of Modern Physics 92, 015003 (2020); Szabo and Ostlund, Modern Quantum Chemistry, for Hartree-Fock and correlation energy; Peruzzo et al., Nature Communications 5, 4213 (2014), the first VQE experiment.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

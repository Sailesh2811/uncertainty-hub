import { Link } from 'react-router-dom'
import MathText from '../MathText.jsx'
import SectionRail from '../SectionRail.jsx'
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
} from './Chapter.jsx'
import { useChapterPage } from './useChapterPage.js'
import DmOuterProduct from './figures/DmOuterProduct.jsx'
import DmEnsembleMixer from './figures/DmEnsembleMixer.jsx'
import DmMeasure from './figures/DmMeasure.jsx'
import DmSameMatrix from './figures/DmSameMatrix.jsx'
import DmBlochBall from './figures/DmBlochBall.jsx'
import DmEigenOdds from './figures/DmEigenOdds.jsx'
import DmHalfPair from './figures/DmHalfPair.jsx'
import './chapters.css'

/**
 * Density matrices, in QTM 02 Principles of Quantum Mechanics (2026-10-29),
 * after Identical Particles and before Open Quantum Systems: the density
 * operator and mixed states of the AICTE syllabus. It once opened the Quantum
 * Information Theory course, which QTM 04 now continues from it.
 *
 * The noise lesson described a mixed qubit by a short Bloch vector and said,
 * on purpose, nothing about density matrices. This chapter supplies the
 * object that works for any number of qubits: ρ, a matrix that holds every
 * prediction a preparation makes, and only those.
 *
 * Eight parts on four pages:
 *
 *  - 01 why a ket is not enough, and the outer product |ψ⟩⟨ψ|.
 *  - 02 a mixture as a weighted sum of outer products; reading populations
 *    and coherences.
 *  - 03 the Born rule as ⟨φ|ρ|φ⟩, which is linear, so ρ predicts every
 *    measurement of the mixture.
 *  - 04 two different recipes give one ρ, and no experiment can tell them
 *    apart; that is why ρ, not the recipe, is the state.
 *  - 05 the Bloch ball: ρ = (I + xX + yY + zZ)/2 and purity (1 + |r|²)/2.
 *  - 06 eigenvalues are probabilities; positivity is what makes ρ a state.
 *  - 07 the partial trace, and half of Φ+ as the maximally mixed state.
 *  - 08 the chapter on one page.
 *
 * Every number comes from lib/quantum/densityMatrix.js, the module the course
 * lab and the tomography capstone share; the chapter test pins the worked
 * examples against it.
 */

const FIGURES = ['outer', 'mix', 'measure', 'same', 'ball', 'eigen', 'half']

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="postulates_and_dirac" />, <LessonLink id="measurement" />, <LessonLink id="entanglement" /> and <LessonLink id="noise_model" />: the Born rule, two-qubit states, and a mixed qubit as a Bloch vector shorter than one.</> },
  { k: 'Figures', v: '7, each computed from the density matrix it shows' },
  { k: 'Practice', v: 'Six worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'A pure state |ψ⟩ has the density matrix |ψ⟩⟨ψ|, with entries ψᵢ times the conjugate of ψⱼ.', rests: 'The outer product (Fig. 1). Its diagonal is the two Born probabilities.' },
  { claim: 'A mixture is the weighted sum ρ = Σ pᵢ |ψᵢ⟩⟨ψᵢ|.', rests: 'Each entry is the weighted average of the same entry over the states in the recipe (Fig. 2).' },
  { claim: 'The probability of finding |φ⟩ is ⟨φ|ρ|φ⟩, and the average of an observable A is Tr(ρA).', rests: 'The Born rule is linear, so the average of each state\'s probability equals the probability read off the average matrix (Fig. 3).' },
  { claim: 'Two recipes with the same ρ give the same statistics for every measurement.', rests: 'Every prediction is ⟨φ|ρ|φ⟩, which depends on ρ alone (Fig. 4).' },
  { claim: 'Every one-qubit state is ρ = (I + xX + yY + zZ)/2 with |r| at most 1, and its purity is (1 + |r|²)/2.', rests: 'Matching entries: ρ₀₀ = (1 + z)/2 and ρ₀₁ = (x − iy)/2 (Fig. 5).' },
  { claim: 'A matrix is a state when it is Hermitian, has trace 1 and no negative eigenvalue.', rests: 'The eigenvalues are the probabilities of an ensemble of orthogonal states. For a qubit they are (1 ± |r|)/2 (Fig. 6).' },
  { claim: 'The state of one qubit of a pair is the partial trace of the pair\'s ρ.', rests: 'It is the only matrix that predicts every measurement made on that qubit alone (Fig. 7).' },
  { claim: 'Each half of Φ+ is I/2, although the pair is pure.', rests: 'The partial trace of Φ+ keeps the two diagonal entries 1/2 and has no off-diagonal terms.' },
]

export default function DensityMatricesChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('density_matrices', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="density_matrices"
        title="Density Matrices"
        lede="A ket describes a qubit you know everything about. Real preparations come with doubt: a machine that sometimes misfires, or one qubit of an entangled pair. This chapter gives you the object that describes those cases exactly, the density matrix ρ, and shows that it holds every prediction a preparation makes."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Write the density matrix of a pure state and of a mixture, entry by entry.</li>
            <li>Read populations and coherences off a density matrix, and say which measurements show each.</li>
            <li>Compute the probability of any outcome as ⟨φ|ρ|φ⟩.</li>
            <li>Explain why two different recipes with the same ρ cannot be told apart.</li>
            <li>Move between a one-qubit ρ and its Bloch vector, and compute its purity and eigenvalues.</li>
            <li>Take the partial trace of a two-qubit state, and say why half of Φ+ is I/2.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-ignorance') && (
      <Part
        id="part-ignorance"
        index={1}
        eyebrow="Why a ket is not enough"
        title="A ket cannot say what you do not know"
        lede="What describes a qubit when you do not know which state the machine prepared? A ket cannot: the qubit is in one definite state, and the doubt is about which one."
      >
        <Split>
        <Prose>
          <p>
            Suppose a machine prepares |0⟩ with probability 3/4 and |+⟩ with
            probability 1/4, and does not say which. There is no ket for this.
            The qubit is not in a superposition of |0⟩ and |+⟩; it is in one of
            them, and you do not know which.
          </p>
          <p>
            The <LessonLink id="noise_model" /> lesson handled this for one qubit
            by averaging Bloch vectors. That works because one qubit has a Bloch
            vector. Two qubits do not: their states are not points on a sphere.
            The tool that works for any number of qubits is a matrix.
          </p>
          <p>
            Start with a pure state. Its ket |ψ⟩ is a column of amplitudes. Its
            bra ⟨ψ| is the row of the same amplitudes, each replaced by its
            complex conjugate (the sign of the imaginary part flipped). The
            outer product |ψ⟩⟨ψ| is the column times the row: a square matrix.
          </p>
          <MathText value="\rho \;=\; |\psi\rangle\langle\psi| \;=\; \begin{pmatrix} \psi_0 \\ \psi_1 \end{pmatrix} \begin{pmatrix} \psi_0^{*} & \psi_1^{*} \end{pmatrix} \;=\; \begin{pmatrix} |\psi_0|^2 & \psi_0\psi_1^{*} \\ \psi_1\psi_0^{*} & |\psi_1|^2 \end{pmatrix}" display />
          <p>
            This matrix is called the density matrix of the state, written ρ
            (the Greek letter rho). Its diagonal holds the two Born
            probabilities, P(0) and P(1). Its two off-diagonal entries (the
            corners) are products of different amplitudes, so they carry the
            relative phase between |0⟩ and |1⟩.
          </p>
          <p>
            Fig. 1 opens on |+⟩ at θ = 90°, φ = 0, where every cell reads 0.50.
            Before you drag φ, predict which cells move: the two diagonal cells,
            P(0) and P(1), or the two corners. Drag it and watch only the corners
            turn while 0.50 stays fixed on the diagonal.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="outer"
          label="The density matrix of a pure state"
          caption={<>Drag θ and φ to set the state cos(θ/2)|0⟩ + e<sup>iφ</sup> sin(θ/2)|1⟩. The grid is |ψ⟩⟨ψ|. The two diagonal cells are P(0) and P(1) and do not change when you drag φ. The corner cells keep their size but change phase as φ moves: they are where the phase lives.</>}
        >
          <DmOuterProduct />
        </Figure>

          <Takeaway>
            The density matrix of a pure state is ρ = |ψ⟩⟨ψ|. Its diagonal is the
            list of Born probabilities. Its off-diagonal entries carry the
            relative phases.
          </Takeaway>
        </Rail>
        </Split>

        <Worked
          title="The density matrix of |+⟩"
          question="Write |+⟩⟨+|, where |+⟩ = (|0⟩ + |1⟩)/√2."
          steps={[
            { do: 'The ket is the column (1/√2, 1/√2). Both amplitudes are real, so the bra is the row (1/√2, 1/√2).', why: 'Conjugating a real number leaves it alone.' },
            { do: 'Each entry is a product of one amplitude from the column and one from the row: 1/√2 times 1/√2 = 1/2.', why: 'Entry (i, j) is ψᵢ times the conjugate of ψⱼ.' },
            { do: 'All four entries are 1/2.', why: 'The two diagonal halves are P(0) and P(1). The off-diagonal halves record that the two amplitudes have the same phase.' },
          ]}
          answer={<p>|+⟩⟨+| has every entry equal to 1/2. Compare |0⟩⟨0|, which has a 1 in the top left and zeros elsewhere.</p>}
        />

        <SelfCheck
          question={<>What is |1⟩⟨1|? And why does the density matrix of e<sup>iγ</sup>|ψ⟩ equal that of |ψ⟩ for any γ?</>}
          answer={<>|1⟩⟨1| has a 1 in the bottom right and zeros elsewhere. Multiplying the ket by e<sup>iγ</sup> multiplies the bra by e<sup>−iγ</sup>, and the two cancel in every entry. A global phase was never observable, and the density matrix does not even record it.</>}
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-reading') && (
      <Part
        id="part-reading"
        index={2}
        eyebrow="Mixtures"
        title="A mixture is a weighted sum of outer products"
        lede="How do you write one matrix for a machine that prepares several states at random? Average their outer products, each weighted by how often it is prepared."
      >
        <Split>
        <Prose>
          <p>
            A recipe of this kind is called an ensemble: a list of states, each
            with the probability that the machine prepares it. Its density
            matrix is the weighted sum of their outer products:
          </p>
          <MathText value="\rho \;=\; \sum_i p_i\, |\psi_i\rangle\langle\psi_i|" display />
          <p>
            Each entry of ρ is the weighted average of that entry over the
            ensemble. The diagonal entries are called populations. ρ₀₀ is the
            chance of reading 0 in the Z basis, averaged over the recipe.
          </p>
          <p>
            The off-diagonal entries are called coherences. They are averages of
            complex numbers, so they can cancel. Mixing |+⟩ and |−⟩ half and half
            cancels them completely: |+⟩⟨+| has 1/2 in the corners and |−⟩⟨−| has
            minus 1/2 there. Mixing |0⟩ and |1⟩ has nothing to cancel, because
            neither has a coherence to begin with.
          </p>
          <p>
            Three facts hold for every density matrix. Its trace (the sum of the
            diagonal) is 1, because the populations add to 1. It is Hermitian:
            ρ₁₀ is the complex conjugate of ρ₀₁. And no outcome gets a negative
            probability, which part 06 turns into a test.
          </p>
          <p>
            Fig. 2 opens on |0⟩ and |+⟩ at w = 0.75, the worked example below:
            read 0.875 and 0.125 off the grid. Now switch the pair to |+⟩ and
            |−⟩ and slide w toward 0.50. Predict the corners first: they shrink
            to 0 while the diagonal holds at 0.50 each.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="mix"
          label="Two states and the matrix of their mixture"
          caption="Pick a pair of states and drag w, the probability of the first. The grid is w times the first outer product plus (1 − w) times the second. The populations move linearly with w. For |+⟩ and |−⟩ the coherence shrinks to zero at w = 0.50, while the populations stay at one half throughout."
        >
          <DmEnsembleMixer />
        </Figure>

          <Takeaway>
            A mixture is ρ = Σ pᵢ |ψᵢ⟩⟨ψᵢ|. Populations on the diagonal give
            Z-basis probabilities. Coherences off the diagonal can cancel when
            states are mixed.
          </Takeaway>

          <Trap
            claim="A small coherence means the state is close to |0⟩ or |1⟩."
            truth="Not necessarily. Half |+⟩ and half |−⟩ has no coherence at all, yet each state in the recipe is as far from |0⟩ and |1⟩ as a state can be. A missing coherence says the phases cancel on average, not that the states are near the poles."
          />
        </Rail>
        </Split>

        <Worked
          title="Mixing |0⟩ and |+⟩"
          question="A machine prepares |0⟩ with probability 3/4 and |+⟩ with probability 1/4. Write ρ, and read P(0) off it."
          steps={[
            { do: '|0⟩⟨0| has 1 top left and zeros elsewhere. |+⟩⟨+| has 1/2 in every entry.', why: 'From part 01.' },
            { do: 'Top left: 3/4 × 1 + 1/4 × 1/2 = 0.875. Bottom right: 3/4 × 0 + 1/4 × 1/2 = 0.125.', why: 'Each entry is the weighted average of the same entry.' },
            { do: 'Both corners: 3/4 × 0 + 1/4 × 1/2 = 0.125.', why: 'Only |+⟩ contributes a coherence.' },
            { do: 'P(0) is the top left entry, 0.875.', why: 'A population is the Z-basis probability, already averaged over the recipe.' },
          ]}
          answer={<p>ρ has 0.875 and 0.125 on the diagonal and 0.125 in both corners. The trace is 1, as it must be. Set w = 0.75 on |0⟩ and |+⟩ in Fig. 2 to see the same matrix.</p>}
        />

        <SelfCheck
          question="Write ρ for the recipe |0⟩ with probability 1/2 and |1⟩ with probability 1/2. What is its trace?"
          answer="1/2 on both diagonal entries and 0 in both corners: half the identity matrix, written I/2. Its trace is 1/2 + 1/2 = 1, as for every density matrix."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-born') && (
      <Part
        id="part-born"
        index={3}
        eyebrow="Predictions"
        title="The Born rule, read off ρ"
        lede="If the recipe is lost once the qubit is made, how do you predict a measurement? Every probability turns out to be a simple expression in ρ alone."
      >
        <Split>
        <Prose>
          <p>
            For a pure state, the probability of finding the state |φ⟩ is
            |⟨φ|ψ⟩|², the squared size of the overlap. The{' '}
            <LessonLink id="measurement" /> lesson called this the Born rule.
            Written with the density matrix it is:
          </p>
          <MathText value="P(\varphi) \;=\; |\langle\varphi|\psi\rangle|^2 \;=\; \langle\varphi|\,\psi\rangle\langle\psi\,|\varphi\rangle \;=\; \langle\varphi|\rho|\varphi\rangle" display />
          <p>
            The right-hand side is linear in ρ: double ρ and it doubles, add two
            matrices and it adds. So for a mixture, the average of the
            probabilities each state would give equals the probability read off
            the averaged matrix.
          </p>
          <MathText value="\sum_i p_i\, \langle\varphi|\psi_i\rangle\langle\psi_i|\varphi\rangle \;=\; \langle\varphi|\Big(\sum_i p_i |\psi_i\rangle\langle\psi_i|\Big)|\varphi\rangle \;=\; \langle\varphi|\rho|\varphi\rangle" display />
          <p>
            In words: to predict any measurement of the recipe, you do not need
            the recipe. You need ρ.
          </p>
          <p>
            Averages follow the same way. An observable A is a Hermitian matrix
            whose eigenvalues are the possible readings. Its average over many
            runs, the expectation value, is a trace:
          </p>
          <MathText value="\langle A \rangle \;=\; \mathrm{Tr}(\rho A)" display />
          <p>
            For a pure state this is ⟨ψ|A|ψ⟩, the formula of the{' '}
            <LessonLink id="postulates_and_dirac" /> lesson. For the mixture
            of part 02 and A = X it gives ⟨X⟩ = ρ₀₁ + ρ₁₀ = 0.25, which is
            P(+) − P(−) = 0.625 − 0.375.
          </p>
          <p>
            Fig. 3 opens on that mixture with the measurement at α = 45°. Pick a
            preparation, then turn α and predict whether any angle can split the
            two readouts, ⟨φ|ρ|φ⟩ from the matrix and the average over the
            prepared states. Sweep it: they stay equal everywhere.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="measure"
          label="Two ways to get the same probability"
          caption="Pick a preparation and turn the measurement direction α. The dashed line is the measurement axis and the + end is the outcome being counted. The first readout is ⟨φ|ρ|φ⟩ from the matrix. The second averages what each prepared state would give. They agree for every direction and every preparation."
        >
          <DmMeasure />
        </Figure>

          <Takeaway>
            The probability of finding |φ⟩ is ⟨φ|ρ|φ⟩. It is linear in ρ, so the
            density matrix of a recipe predicts every measurement of it.
          </Takeaway>
        </Rail>
        </Split>

        <Worked
          title="An X measurement of the mixture"
          question="Take ρ from part 02 (|0⟩ with 3/4, |+⟩ with 1/4). What is the probability of the outcome + in the X basis?"
          steps={[
            { do: 'The state counted is |+⟩, the column (1/√2, 1/√2).', why: 'The + outcome of an X measurement.' },
            { do: '⟨+|ρ|+⟩ = (1/2)(ρ₀₀ + ρ₀₁ + ρ₁₀ + ρ₁₁).', why: 'Each amplitude is 1/√2, so every entry is weighted by 1/2.' },
            { do: '(1/2)(0.875 + 0.125 + 0.125 + 0.125) = 0.625.', why: 'Read the four entries off the matrix.' },
            { do: 'Check the long way: 3/4 × 1/2 + 1/4 × 1 = 0.625.', why: '|0⟩ gives + half the time, |+⟩ always.' },
          ]}
          answer={<p>P(+) = 0.625 either way. The coherences add 0.125 to the answer: a matrix with the same populations and no coherence would give 0.5.</p>}
        />

        <SelfCheck
          question="Which entries of ρ does a Z measurement depend on, and which does an X measurement need?"
          answer={<>A Z measurement gives P(0) = ρ₀₀ and P(1) = ρ₁₁, the populations only. An X measurement gives (1/2)(1 + ρ₀₁ + ρ₁₀), so it needs the real part of the coherence. That is why a phase change is invisible in Z and visible in X, as the <LessonLink id="noise_model" /> lesson found.</>}
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-recipes') && (
      <Part
        id="part-recipes"
        index={4}
        eyebrow="Different recipes, one state"
        title="Equal ρ means indistinguishable recipes"
        lede="Can two machines follow different recipes and be impossible to tell apart? Yes, whenever their density matrices are equal, which is exactly what they share."
      >
        <Split>
        <Prose>
          <p>
            The recipe |0⟩ or |1⟩, half each, gives I/2. So does the recipe |+⟩
            or |−⟩, half each: the populations are 1/2 and the coherences cancel.
            The two machines prepare different states every time, but they
            produce the same ρ.
          </p>
          <p>
            Part 03 showed that every probability is ⟨φ|ρ|φ⟩. Equal matrices give
            equal probabilities for every |φ⟩, in every basis. So no measurement,
            however clever, can tell which machine you were handed. This is a
            stronger statement than "it is hard to tell". Which recipe was used
            is not recorded in the qubits at all.
          </p>
          <p>
            That is why the density matrix, not the recipe, is called the state.
            A recipe is a story about how the qubit was made. ρ is everything the
            qubit itself can reveal.
          </p>
          <p>
            The coincidence is not special to I/2. The recipe
            |0⟩ with 3/4 and |1⟩ with 1/4 has the Bloch vector (0, 0, 1/2). So
            does a half and half recipe of two states tilted 60° to either side
            of the z axis, because their x components cancel and their z
            components are both cos 60° = 1/2.
          </p>
          <p>
            Fig. 4 opens on two recipes that share one matrix, measured at
            θ = 90°. Each card shows its recipe's matrix and its + probability
            along the direction you aim. Before you move anything, predict
            whether any direction can split the two bars, then aim it anywhere:
            the difference stays 0.000.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="same"
          label="Different recipes, identical statistics"
          caption="Pick a pair of recipes, then aim the measurement in any direction with θ and φ. Each card shows its recipe's matrix and the probability of the + outcome along that direction. The matrices are equal and the two bars never move apart, whatever direction you choose."
        >
          <DmSameMatrix />
        </Figure>

          <Takeaway>
            Two ensembles with the same ρ give the same probabilities for every
            measurement. The density matrix is the state; the recipe is not
            observable.
          </Takeaway>
        </Rail>
        </Split>

        <Split lean>
        <Prose>
          <p>
            There is one recipe that every ρ has, and part 06 finds it: a set of
            orthogonal states, weighted by the eigenvalues. Every other recipe
            for the same ρ is just as good a story, and none of them is the true
            one.
          </p>
        </Prose>

        <Rail>
          <Trap
            claim="An X measurement would show that a machine sends |+⟩ and |−⟩ rather than |0⟩ and |1⟩."
            truth="For both machines, X gives + half the time and − half the time. On the |+⟩ or |−⟩ machine each outcome does match the state sent, but you can only check that with the machine's record of what it sent. The counts alone are a fair coin, the same as for the |0⟩ or |1⟩ machine, and so are the counts in every other basis."
          />

          <RealWorld title="Why this matters for security">
            Quantum key distribution sends random choices of |0⟩, |1⟩, |+⟩ and
            |−⟩. An eavesdropper who does not know the choices sees I/2 for every
            qubit, the same ρ whatever key is being sent.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="A machine prepares |+i⟩ or |−i⟩, half each. Can any measurement tell it apart from a machine that prepares |0⟩ or |1⟩, half each?"
          answer="No. |+i⟩⟨+i| has corners −i/2 and i/2, and |−i⟩⟨−i| has the opposite signs, so the coherences cancel. Both recipes give I/2, and equal matrices give equal statistics for every measurement."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-ball') && (
      <Part
        id="part-ball"
        index={5}
        eyebrow="One qubit"
        title="A one-qubit ρ is a point in the Bloch ball"
        lede="How many numbers does a one-qubit state really need? Three, and they are exactly the three components of the Bloch vector."
      >
        <Split>
        <Prose>
          <p>
            A one-qubit ρ has trace 1 and is Hermitian. So the diagonal is two
            real numbers adding to 1, and the two corners are a complex number
            and its conjugate. That leaves three real numbers to choose. The
            Pauli matrices organise them:
          </p>
          <MathText value="\rho \;=\; \tfrac{1}{2}\big(I + x X + y Y + z Z\big) \;=\; \tfrac{1}{2}\begin{pmatrix} 1 + z & x - i y \\ x + i y & 1 - z \end{pmatrix}" display />
          <p>
            Here (x, y, z) is the Bloch vector r, the same vector the{' '}
            <LessonLink id="noise_model" /> lesson used. Each component is an expectation value: x = Tr(ρX), the
            average of the +1 and minus 1 outcomes of an X measurement, and
            likewise for y and z.
          </p>
          <p>
            A pure state has |r| = 1 and sits on the sphere. A mixture has |r|
            less than 1 and sits inside it, which is why the full set of
            one-qubit states is called the Bloch ball. The centre, r = 0, is
            I/2, the maximally mixed state.
          </p>
          <p>
            The purity Tr ρ² (the trace of the matrix product ρρ) measures how
            mixed a state is. For one qubit it works out to (1 + |r|²)/2, which
            is the purity the <LessonLink id="noise_model" /> lesson read off the Bloch length. It is 1 on the
            sphere and 1/2 at the centre.
          </p>
          <p>
            A gate U changes the state to UρU†. For one qubit this rotates r
            and keeps its length, so a gate never changes the purity. Between
            gates the Hamiltonian H, the energy observable, moves ρ
            continuously by the von Neumann equation, the Schrödinger equation
            written for ρ:
          </p>
          <MathText value="i\hbar\,\frac{d\rho}{dt} \;=\; [H, \rho] \;=\; H\rho - \rho H" display />
          <p>
            Only something outside the qubit can shorten r. That is the subject
            of the <LessonLink id="open_quantum_systems" /> lesson.
          </p>
          <p>
            Fig. 5 opens on r = (0.36, 0, 0.48), the worked example below. Before
            you shorten the length, predict what happens to the corners and to
            the diagonal, then drag it toward 0: the corners shrink while the
            diagonal moves to 0.50 each, and the dot slides to the centre.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="ball"
          label="A Bloch vector and its density matrix"
          caption="Drag the length and the two angles. The disc is the x-z plane of the Bloch ball, and the dot is the state seen from along the y axis (its y component points out of the page). The grid is (I + xX + yY + zZ)/2: the top left entry is (1 + z)/2 and the corner is (x − iy)/2. Shorten the vector and the corners shrink while the diagonal moves toward one half each."
        >
          <DmBlochBall />
        </Figure>

          <Takeaway>
            One qubit: ρ = (I + xX + yY + zZ)/2 with |r| at most 1. Pure states
            are on the sphere, mixtures inside, I/2 at the centre. Purity is
            (1 + |r|²)/2.
          </Takeaway>
        </Rail>
        </Split>

        <Worked
          title="From a Bloch vector to ρ"
          question="Write ρ for r = (0.36, 0, 0.48), and compute its purity."
          steps={[
            { do: 'Top left: (1 + 0.48)/2 = 0.74. Bottom right: (1 − 0.48)/2 = 0.26.', why: 'The diagonal is (1 ± z)/2.' },
            { do: 'Corners: (0.36 − 0i)/2 = 0.18, both of them.', why: 'y = 0, so the coherence is real.' },
            { do: '|r|² = 0.36² + 0.48² = 0.1296 + 0.2304 = 0.36, so |r| = 0.6.', why: 'Length of the Bloch vector.' },
            { do: 'Purity = (1 + 0.36)/2 = 0.68.', why: 'Tr ρ² = (1 + |r|²)/2.' },
          ]}
          answer={<p>ρ has 0.74 and 0.26 on the diagonal and 0.18 in both corners, with purity 0.68. Check directly: Tr ρ² = 0.74² + 0.26² + 2 × 0.18² = 0.5476 + 0.0676 + 0.0648 = 0.68.</p>}
        />

        <SelfCheck
          question="What is the Bloch vector of the mixture from part 02, with ρ₀₀ = 0.875 and both corners 0.125?"
          answer="z = 2ρ₀₀ − 1 = 0.75 and x = 2 × 0.125 = 0.25, with y = 0. So r = (0.25, 0, 0.75): the weighted average of (0, 0, 1) with 3/4 and (1, 0, 0) with 1/4, as averaging Bloch vectors would give."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-eigen') && (
      <Part
        id="part-eigen"
        index={6}
        eyebrow="What makes a matrix a state"
        title="The eigenvalues of ρ are probabilities"
        lede="Which Hermitian, trace-1 matrices actually describe a state? The ones with no negative eigenvalue, and those eigenvalues double as a recipe."
      >
        <Split>
        <Prose>
          <p>
            An eigenvector of a matrix is a vector the matrix only stretches; the
            stretch factor is its eigenvalue. A Hermitian matrix has real
            eigenvalues and a full set of orthogonal eigenvectors, so ρ can always
            be written as
          </p>
          <MathText value="\rho \;=\; \lambda_1 |e_1\rangle\langle e_1| + \lambda_2 |e_2\rangle\langle e_2| + \dots" display />
          <p>
            Read this as a recipe: prepare the orthogonal state |e₁⟩ with
            probability λ₁, |e₂⟩ with probability λ₂, and so on. For that to make
            sense, every λ must be between 0 and 1, and the trace makes them add
            to 1.
          </p>
          <p>
            So the test for a state is: Hermitian, trace 1, and no negative
            eigenvalue. A matrix with a negative eigenvalue λ would give its
            eigenvector |e⟩ the probability ⟨e|ρ|e⟩ = λ, below zero, so it
            describes nothing.
          </p>
          <p>
            For one qubit the eigenvalues are (1 + |r|)/2 and (1 − |r|)/2, and
            the eigenvectors are the two pure states at the ends of the line
            through r. A Bloch vector longer than 1 makes the second eigenvalue
            negative, which is why the ball stops at the sphere.
          </p>
          <p>
            Fig. 6 opens at length 0.6, where the bars read 0.8 and 0.2. Predict
            where the lower bar reaches zero as you drag the length out, then push
            past 1: it crosses into red, and the matrix is no longer a state.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="eigen"
          label="Eigenvalues, and where a matrix stops being a state"
          caption="Drag the Bloch length, which this figure lets go past 1. The bars are the two eigenvalues (1 ± |r|)/2. Up to length 1 both are probabilities and the matrix is a state. Past 1 the lower bar crosses zero and turns red: the matrix still has trace 1, but it would predict a negative probability."
        >
          <DmEigenOdds />
        </Figure>

          <Takeaway>
            A density matrix is Hermitian, has trace 1, and has no negative
            eigenvalue. Its eigenvalues are the probabilities of a recipe of
            orthogonal states. Purity is the sum of their squares.
          </Takeaway>

          <Trap
            claim="If every entry of a trace-1 Hermitian matrix is between 0 and 1, it is a state."
            truth="Entries do not decide it. The matrix with 0.9 and 0.1 on the diagonal and 0.6 in the corners has every entry in range, but its determinant is 0.09 − 0.36, negative, so one eigenvalue is negative. Its Bloch vector (1.2, 0, 0.8) is outside the ball."
          />
        </Rail>
        </Split>

        <Worked
          title="Eigenvalues of the matrix from part 05"
          question="ρ has 0.74 and 0.26 on the diagonal and 0.18 in the corners. Find its eigenvalues."
          steps={[
            { do: 'Its Bloch length is |r| = 0.6.', why: 'From part 05.' },
            { do: 'λ = (1 ± 0.6)/2, so 0.8 and 0.2.', why: 'The one-qubit formula.' },
            { do: 'Check: they add to 1, the trace, and 0.8 × 0.2 = 0.16 = 0.74 × 0.26 − 0.18², the determinant.', why: 'The sum of eigenvalues is the trace and the product is the determinant.' },
          ]}
          answer={<p>The eigenvalues are 0.8 and 0.2. The same ρ is the recipe "the pure state along r with probability 0.8, the opposite pure state with probability 0.2". Its purity is 0.8² + 0.2² = 0.68, matching part 05.</p>}
        />

        <SelfCheck
          question="What are the eigenvalues of I/2, and of a pure state?"
          answer="I/2 has both eigenvalues 1/2: the most even split two probabilities can have, so it is the most mixed qubit. A pure state |ψ⟩⟨ψ| has eigenvalues 1 and 0: a recipe with one state for sure."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-partial') && (
      <Part
        id="part-partial"
        index={7}
        eyebrow="Half of a pair"
        title="The state of one qubit is a partial trace"
        lede={<>The <LessonLink id="entanglement" /> lesson said half of a Bell pair has no state of its own. With a density matrix it does have one, so what is it? The most mixed state there is.</>}
      >
        <Split>
        <Prose>
          <p>
            A two-qubit state has a 4 by 4 density matrix ρ, with rows and
            columns labelled |00⟩, |01⟩, |10⟩, |11⟩. The left digit is qubit A
            and the right digit is qubit B.
          </p>
          <p>
            Someone who measures only A needs a 2 by 2 matrix that predicts every
            measurement on A. That matrix is the partial trace over B, written
            ρ<sub>A</sub> = Tr<sub>B</sub> ρ. Each entry adds up the entries of ρ
            whose B digits match:
          </p>
          <MathText value="(\rho_A)_{ab} \;=\; \sum_{k} \rho_{ak,\,bk} \;=\; \rho_{a0,\,b0} + \rho_{a1,\,b1}" display />
          <p>
            Here a and b are A's digits and k runs over B's. Summing over k is
            averaging over what B could be, without looking at it. The result is
            the only 2 by 2 matrix that gives the right probability for every
            measurement on A alone.
          </p>
          <p>
            For a product state such as |1⟩|+⟩, the partial trace just returns
            each factor: A is |1⟩⟨1| and B is |+⟩⟨+|, both pure. For Φ+ =
            (|00⟩ + |11⟩)/√2 the answer is different, and the worked example
            below computes it.
          </p>
          <p>
            Fig. 7 opens on Φ+ at θ = 90°, where the pair's purity reads 1.00 and
            qubit A's reads 0.50. Slide θ down to 0° and predict which purity
            moves: the pair stays pure throughout, while A climbs back to 1.00 at
            the product state.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="half"
          label="A pure pair and its mixed halves"
          caption="Drag θ to move from the product |00⟩ (θ = 0°) to Φ+ (θ = 90°). The large grid is the pair, which stays pure. The two small grids are the halves. As θ grows their diagonals even out to one half each while their corners stay at zero, so each half slides to the centre of the Bloch ball. Press |1⟩|+⟩ for a product whose halves stay pure."
        >
          <DmHalfPair />
        </Figure>

          <Takeaway>
            The state of one qubit of a pair is ρA = TrB ρ, the partial trace.
            A product state gives pure halves. An entangled pure state gives
            mixed halves, and each half of Φ+ is I/2.
          </Takeaway>

          <Trap
            claim="If the pair is pure, each qubit must be pure too."
            truth="Only for a product state. Φ+ is a pure state of two qubits whose halves are both I/2. The certainty is in the correlation between the two qubits, not in either qubit alone, which is what entanglement means."
          />
        </Rail>
        </Split>

        <Worked
          title="Each half of Φ+"
          question={<>Compute ρ<sub>A</sub>, the state of qubit A alone, for Φ+ = (|00⟩ + |11⟩)/√2.</>}
          steps={[
            { do: 'ρ = |Φ+⟩⟨Φ+| has 1/2 in the four corner positions (00,00), (00,11), (11,00) and (11,11), and zeros elsewhere.', why: 'The only amplitudes are 1/√2 on |00⟩ and |11⟩.' },
            { do: 'Top left of ρA: ρ(00,00) + ρ(01,01) = 1/2 + 0 = 1/2.', why: 'a = b = 0, summed over B\'s digit.' },
            { do: 'Bottom right of ρA: ρ(10,10) + ρ(11,11) = 0 + 1/2 = 1/2.', why: 'a = b = 1.' },
            { do: 'Corner of ρA: ρ(00,10) + ρ(01,11) = 0 + 0 = 0.', why: 'The entry (00,11) does not count: its B digits differ.' },
          ]}
          answer={<p>ρ<sub>A</sub> = I/2, the centre of the Bloch ball, with purity 1/2. The pair is pure and each half is as mixed as a qubit can be. By symmetry, ρ<sub>B</sub> = I/2 too.</p>}
        />

        <SelfCheck
          question="Why can nothing done to qubit B alone change the statistics of measurements on A?"
          answer={<>An operation on B alone acts only on B's digits: a gate on B, or a measurement of B whose result A's holder never hears. The partial trace sums B's digits away, and that sum comes out the same after any such operation, so ρ<sub>A</sub> does not change. Every prediction for A comes from ρ<sub>A</sub>, so A's statistics cannot change. This is the no-signalling result of the <LessonLink id="entanglement" /> lesson, written as a formula.</>}
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-claims') && (
      <Part
        id="part-claims"
        index={8}
        eyebrow="The chapter on one page"
        title="Every claim, and what it rests on"
        lede="Eight claims, each next to the formula or the figure that supports it."
      >
        <Split>
        <div className="fig-nm-recap">
          <table>
            <thead>
              <tr>
                <th scope="col">Claim</th>
                <th scope="col">What it rests on</th>
              </tr>
            </thead>
            <tbody>
              {RECAP.map((r) => (
                <tr key={r.claim}>
                  <th scope="row">{r.claim}</th>
                  <td>{r.rests}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <Rail>
          <Takeaway>
            The density matrix ρ is the state. It holds every prediction a
            preparation makes, and nothing else. One qubit is a point in the
            Bloch ball, and the state of part of a system is a partial trace.
          </Takeaway>

          <SelfCheck
            question="In one sentence: why does quantum information describe states by ρ rather than by kets?"
            answer="Because ρ covers what a ket cannot, doubt about the preparation and parts of entangled systems, while giving exactly the same predictions as the ket whenever the state is pure."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below builds density matrices from recipes of your own and splits pairs into halves. The next lesson in the course, <LessonLink id="open_quantum_systems" />, lets a qubit touch its surroundings and finds the equation that shortens its Bloch vector.</>}
        settled={[
          'Write ρ for a pure state or a recipe, and read populations and coherences off it.',
          'Compute any probability as ⟨φ|ρ|φ⟩ and any average as Tr(ρA).',
          'Say why two recipes with the same ρ cannot be told apart.',
          'Move between a one-qubit ρ and its Bloch vector, and test a matrix for being a state.',
          'Take the partial trace of a two-qubit state.',
        ]}
        deferred={[
          {
            k: 'How the state changes',
            v: <>Gates act as UρU† and keep the purity. Noise acts as a sum of such terms, called a channel: <LessonLink id="open_quantum_systems" /> derives it from a qubit and its surroundings, and <LessonLink id="quantum_channels" /> in the Information Theory course studies every such map.</>,
          },
          {
            k: 'How close two states are',
            v: <>Two density matrices can be compared with a number that says how well any experiment could tell them apart. That number is the trace distance, in <LessonLink id="distance_measures" />.</>,
          },
          {
            k: 'Measuring the state',
            v: <>A density matrix can be rebuilt from measurement counts. The <Link to="/projects/quantum-state-tomography" className="lesson-link">state tomography project</Link> does exactly that, from one qubit to a Bell pair on a noisy device.</>,
          },
          {
            k: 'Further reading',
            v: 'Nielsen and Chuang, Quantum Computation and Quantum Information, §2.4 (the density operator and the reduced density operator). Shankar, Principles of Quantum Mechanics, 2nd ed., §4.2 (the density matrix and ensembles). Manenti and Motta, Quantum Information Science, the chapter on density operators. Griffiths, Introduction to Quantum Mechanics, 3rd ed., the section on mixed states.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

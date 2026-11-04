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
  Row,
} from './Chapter.jsx'
import { useChapterPage } from './useChapterPage.js'
import GroundStateCost from './figures/GroundStateCost.jsx'
import EnergySpectrum from './figures/EnergySpectrum.jsx'
import AnsatzReach from './figures/AnsatzReach.jsx'
import EnergyLandscape from './figures/EnergyLandscape.jsx'
import PauliTerms from './figures/PauliTerms.jsx'
import ShotBudget from './figures/ShotBudget.jsx'
import HybridLoop from './figures/HybridLoop.jsx'
import ParameterShift from './figures/ParameterShift.jsx'
import BarrenPlateau from './figures/BarrenPlateau.jsx'
import VariationalRecap from './figures/VariationalRecap.jsx'
import './chapters.css'

/**
 * The variational quantum eigensolver, the eighth intermediate chapter.
 *
 * Every algorithm before this one in the course is a proof. Deutsch-Jozsa,
 * phase estimation and Grover all come with a statement of what they return
 * and how many queries it takes, and the teaching job is to make the mechanism
 * visible. VQE is not that kind of object. It is a heuristic: a shape of
 * computation with no guarantee attached, whose case is that it fits on
 * hardware that exists today. Teaching it as though it were a proof is the
 * single most common way this material is got wrong, and a reader who leaves
 * believing VQE "computes ground state energies" has been misled.
 *
 * So the chapter is organised around the one thing that is guaranteed and the
 * three things that are not.
 *
 * The guarantee is the variational principle, and part 02 refuses to state it
 * as an inequality. An energy is a weighted average of eigenvalues, and an
 * average cannot fall below the smallest number in it. That is the whole
 * proof, it is visible in one figure, and everything else in the chapter
 * depends on the reader owning it rather than remembering it.
 *
 * The three failures each get a part of their own, and each is shown rather
 * than described:
 *
 *  - 03 is the ansatz that cannot reach. Rx(theta)|0> on this Hamiltonian
 *    bottoms out 0.166 above the true answer, converges cleanly, and reports a
 *    perfectly valid upper bound. Nothing in the run says it is wrong.
 *  - 06 is shot noise. Every number printed to four places in parts 01 to 05
 *    is really a sample mean, the error falls only as one over root shots, and
 *    chemical accuracy on a two term toy costs two hundred thousand shots.
 *  - 09 is the barren plateau, measured on the project's own engine rather
 *    than quoted, together with the fact that noise moves the landscape rather
 *    than blurring it.
 *
 * Between them, 04 is the landscape and the walk down it, 05 is the part
 * readers most often skip and most need, that a device cannot measure a
 * Hamiltonian at all and every Pauli term costs its own circuit, 07 draws the
 * loop with a line through it saying which side does what, and 08 is the
 * parameter-shift rule, which is the one piece of genuinely quantum-specific
 * calculus in the chapter.
 *
 * The energies in every figure come from lib/quantum/vqe.js, which is the
 * module the lab at the foot of the last page runs, so the chapter and the lab
 * cannot disagree about a number. The plateau figure and the term circuits go
 * through the project's statevector engine directly.
 *
 * Voice: as the rest of the course. Short sentences, plain words, and no em
 * dashes anywhere a reader sees.
 */

/* The figure order, which is where figure numbers come from. Keep it in step
   with the JSX below. */
const FIGURES = [
  'cost', 'spectrum', 'ansatz', 'landscape', 'terms', 'shots', 'loop',
  'shift', 'plateau', 'catalogue',
]

/* The closing recap: each claim the chapter made, and what it rests on. */
const RECAP = [
  { claim: 'The target is the smallest eigenvalue of H, the ground state energy E0.', rests: 'The definition of an eigenvalue, part 01. The matrix is 2ⁿ by 2ⁿ for n spin orbitals.' },
  { claim: 'Every energy VQE reports is an upper bound on E0.', rests: 'The variational principle: an energy is a weighted average of eigenvalues (part 02). This is the only guarantee.' },
  { claim: 'An ansatz can converge cleanly to the wrong answer.', rests: 'Rx(θ)|0⟩ stops at -1.000 against a true -1.166. The run cannot detect this.' },
  { claim: 'The optimiser sees only the height and slope where it stands.', rests: 'The gradient descent update, part 04.' },
  { claim: 'One energy costs one circuit per Pauli term.', rests: 'The device reads one axis, so each term needs its own basis change (part 05).' },
  { claim: 'The error on an energy falls as one over root S.', rests: 'The variance of a plus or minus one outcome (part 06). Chemical accuracy costs hundreds of thousands of shots per term.' },
  { claim: 'Only the state preparation and the measurement are quantum.', rests: 'The loop diagram, part 07. Nothing quantum survives between iterations.' },
  { claim: 'An exact gradient costs two energies per parameter.', rests: 'The parameter-shift rule, part 08.' },
  { claim: 'Deep random circuits flatten, and noise moves the landscape.', rests: 'Gradient variance measured against register size (part 09).' },
]

const RECORD = [
  { k: 'Assumes', v: <>Course 1, especially <LessonLink id="measurement" />, then <LessonLink id="multi_qubit_system" />, and <LessonLink id="phase_estimation" /> for the method VQE stands in for: rotations, expectation values, measurement in a chosen basis, and a register of n qubits.</> },
  { k: 'Figures', v: '10: nine live figures that compute rather than illustrate, and a closing recap table' },
  { k: 'Practice', v: 'Three worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

export default function VqeChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('vqe', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="vqe"
        title="The Variational Quantum Eigensolver"
        lede="Find the lowest energy a physical system can have, by preparing a guess on a quantum computer, measuring how good it is, and letting an ordinary optimiser improve it. It is the algorithm most likely to run on the hardware that exists now, and the only one in this course that comes with no guarantee at all."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Say what a ground state energy is, and why the exact method runs out at about fifty orbitals.</li>
            <li>Prove the variational principle in one line, from an average.</li>
            <li>Show an ansatz converging cleanly to the wrong answer.</li>
            <li>Count the circuits a single energy costs, and the shots chemical accuracy needs.</li>
            <li>Take an exact gradient with two circuits, and say when the landscape is too flat to walk.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-problem') && (
      <Part
        id="part-problem"
        index={1}
        eyebrow="The problem"
        title="One number, and why it is hard to get"
        lede="No quantum computing in this part. The problem is a linear algebra problem, and knowing exactly which one is what makes the rest of the chapter readable."
      >
        <Split>
        <Prose>
          <p>
            A physical system has a Hamiltonian. It is a matrix, written H, and
            it encodes the energy of the system: every state the system can be
            in has an energy, and H is the object that says which.
          </p>
          <p>
            Some states are special for H. An eigenvector of H is a state |v⟩
            that H only rescales, so that H|v⟩ = E|v⟩ for some number E. That
            number is the eigenvalue that goes with |v⟩. <LessonLink id="phase_estimation" /> met
            the same two words for a unitary; here the matrix is H.
          </p>
          <p>
            The eigenvalues of H are the energies the system can actually have.
            The smallest of them is the ground state energy, written E0, and the
            eigenvector that goes with it is the ground state, written |E0⟩.
            That one number, E0, is what this chapter computes.
          </p>
          <p>
            It is worth more than it sounds. Whether a molecule is stable, which
            shape it settles into, whether a reaction goes forward, what a
            material does when it is cooled: all of these are differences
            between ground state energies. Chemistry is largely the study of
            which arrangement has the lowest energy.
          </p>
          <p>
            Now the difficulty. A spin orbital is one slot an electron can
            occupy: a region of space together with a spin direction, up or
            down. The matrix has one row for every way of filling those slots,
            so a system with n spin orbitals gives a matrix of
            size 2<sup>n</sup> by 2<sup>n</sup>. Every orbital added doubles it. Around fifty
            orbitals, which is a small molecule, the matrix is larger than any
            computer that has been built or could be.
          </p>
          <p>
            Chemists do not give up at that point. They use approximate methods,
            and those methods are good, and for most molecules they are enough.
            The cases that motivate quantum computers are the ones where the
            approximations are known to fail and the exact method is the only
            alternative.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="cost"
            label="The matrix, and how fast it grows"
            caption="Drag the orbital count. The dimension doubles with every orbital, and the storage for a single vector of that length passes every machine on Earth at about fifty. Select a row to jump the slider to a real system."
          >
            <GroundStateCost />
          </Figure>

          <RealWorld title="Nitrogen fixation, the standard example">
            <p>
              Industry turns nitrogen into ammonia at high temperature and
              pressure, using a large fraction of the world's natural gas.
              Bacteria do the same reaction at room temperature with an enzyme.
              Nobody can say exactly how. The active site of that enzyme is one
              of the cases where the approximate methods are unreliable and the
              exact method is far out of reach. It is the example in almost every
              talk on quantum chemistry, and it is a fair one.
            </p>
          </RealWorld>
        </Rail>
        </Split>

        <Row>
        <Takeaway>
          The target is the smallest eigenvalue of a matrix whose size doubles
          with every orbital. That is the whole problem statement, and no
          quantum mechanics is needed to see why it is hard.
        </Takeaway>

        <Trap
          claim="Quantum computers are needed because chemistry is quantum."
          truth="Classical computers describe quantum systems perfectly well. They run out of memory, not out of physics. The reason a quantum computer might help is that its state space grows the same way the problem does, so 50 qubits describe 50 orbitals."
        />
        </Row>

        <SelfCheck
          question="A system has 40 spin orbitals. Roughly how much memory does one dense state vector need, at 16 bytes per amplitude?"
          answer="2⁴⁰ is about a thousand billion, so the vector holds about 1.1e12 amplitudes and needs about 17.6 terabytes. That fits on a large cluster, which is why 40 orbitals is done and 50 is not: 50 is a thousand times larger again, about 18 petabytes for one vector, and the calculation needs several."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-variational') && (
      <Part
        id="part-variational"
        index={2}
        eyebrow="The guarantee"
        title="You cannot guess too low"
        lede="The one thing in this chapter that is proved rather than hoped. It takes a line, and it is the reason the whole approach makes sense."
      >
        <Split lean>
        <Prose>
          <p>
            Take any state at all, and call it |ψ⟩. Its energy is the
            expectation value of H in that state. An expectation value is the
            average of the results you would get from measuring the same state
            many times. <LessonLink id="measurement" /> read one off counts for
            a single Z, as ⟨Z⟩ = P(0) - P(1). For H the definition is the same
            average, written
          </p>
          <MathText value="E(\psi) \;=\; \langle H \rangle \;=\; \langle \psi | H | \psi \rangle" display />
          <p>
            Now write |ψ⟩ in the eigenbasis of H, which is the basis made of
            the eigenvectors |E0⟩, |E1⟩, and so on. Every state can be written
            that way, because the eigenvectors of a Hamiltonian form a complete
            basis.
          </p>
          <p>
            So |ψ⟩ is some amount of each eigenvector. The amount of
            eigenvector |Ek⟩, squared, is a probability p<sub>k</sub>. Those
            probabilities add to 1.
          </p>
          <MathText value="E(\psi) \;=\; \sum_k p_k E_k, \qquad \sum_k p_k = 1" display />
          <p>
            That is an average of the eigenvalues. An average of a set of
            numbers is never smaller than the smallest number in the set. So:
          </p>
          <MathText value="E(\psi) \;\geq\; E_0 \quad \text{for every state } \psi" display />
          <p>
            This is the variational principle, and it is the licence for the
            whole algorithm. It says that any state you can prepare gives you an
            upper bound on the ground state energy, for free, with no need to
            know how good the state is. It also says how to compare two guesses
            without knowing the answer: the one with the lower energy is closer.
          </p>
          <p>
            The equality holds exactly when all of the weight sits on the ground
            state |E0⟩. So the search for the ground state energy becomes a search
            for the state that makes the energy as small as possible, which is
            an ordinary minimisation.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            Any state's energy is a weighted average of the eigenvalues, so it can
            never be below the lowest one. Every number VQE reports is an upper
            bound on the ground state energy, and lower is always better.
          </Takeaway>

          <Trap
            claim="If the energy stops falling, the ground state has been found."
            truth="It means no better state was found among the ones that were tried. The energy is a bound, and a bound can be loose. Nothing in the run measures how loose, because that would need the answer."
          />
        </Rail>
        </Split>

        <Figure
          id="spectrum"
          label="The energy as a weighted average"
          wide
          caption="The two levels of this chapter's Hamiltonian, with the trial state's weight on each drawn as a stacked bar. Drag the angle and watch the energy marker slide between the levels. It touches the lower one only when all the weight is there, and it never goes below it."
        >
          <EnergySpectrum />
        </Figure>

        <Worked
          title="A trial state that is 90 percent ground state"
          question="A Hamiltonian has eigenvalues E0 = -1.166 and E1 = +1.166. A trial state has 90 percent of its weight on the ground state. What energy does it report, and how far above the truth is that?"
          steps={[
            { do: 'Write the weights: p0 = 0.9 and p1 = 0.1.', why: 'They are the squared overlaps with each eigenvector, and they must add to 1.' },
            { do: 'Average: 0.9 x (-1.1662) + 0.1 x (1.1662).', why: 'The energy of any state is the weighted average of the eigenvalues.' },
            { do: 'That is -1.0496 + 0.1166 = -0.9330.', why: 'Ordinary arithmetic. No quantum mechanics is left at this point.' },
            { do: 'Subtract the true ground energy: -0.9330 - (-1.1662) = 0.2332.', why: 'The gap above the truth, which is what the optimiser is trying to close.' },
          ]}
          answer={<p>It reports -0.9330, which is 0.2332 too high. Ten percent of the wrong state costs ten percent of the whole distance between the two levels, and chemical accuracy is 0.0016. A state that is mostly right is nowhere near good enough.</p>}
        />

        <SelfCheck
          question="Two runs report -1.02 and -1.09. Which is the better answer, and how sure can you be?"
          answer="The one reporting -1.09, and you can be certain it is closer, without knowing the true energy at all. Both are upper bounds on the same number, so the smaller one is nearer to it. This is the only comparison in VQE that needs no further justification."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-ansatz') && (
      <Part
        id="part-ansatz"
        index={3}
        eyebrow="The circuit"
        title="The states you are allowed to try"
        lede="The variational principle says any state gives a bound. A circuit with knobs on it says which states you can actually reach, and that choice decides whether the answer is right."
      >
        <Split>
        <Prose>
          <p>
            A quantum computer cannot try every state. It runs a circuit, and a
            circuit with fixed gates prepares exactly one state. So the circuit
            is given parameters: rotation angles that can be set to any value.
            That is an ansatz, and the word means nothing more than "a
            parameterised guess".
          </p>
          <MathText value="|\psi(\theta)\rangle \;=\; U(\theta)\,|0\cdots 0\rangle" display />
          <p>
            The ansatz used through this chapter is the smallest one that does
            anything: one qubit, one rotation, one angle. It prepares
            |ψ(θ)⟩ = Ry(θ)|0⟩. The Hamiltonian is H = Z + 0.6 X, whose ground
            state energy is -1.166. At θ = 3.682 the ansatz state is exactly
            the ground state |E0⟩.
          </p>
          <p>
            Every setting of θ gives a state, that state gives an energy,
            and by the variational principle every one of those energies is an
            upper bound. The best the algorithm can do is the smallest energy
            reachable by any setting of the parameters.
          </p>
          <p>
            That last sentence is where the algorithm can go quietly wrong. If
            the ground state is not in the reachable set, the optimiser will
            find the best state that is, converge on it, and report it. The
            energy will be a valid upper bound. It will also be the wrong
            answer, and nothing in the run says so.
          </p>
          <p>
            The figure shows exactly that. Switch the ansatz from Ry to Rx.
            Every state Rx(θ)|0⟩ has an X expectation value of zero, so
            the X term of the Hamiltonian contributes nothing at any angle. The
            best it can report is -1.000 against a true answer of -1.166.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="ansatz"
            label="Two ansatze, one of which cannot reach"
            caption="The energy of every state each family can prepare, against its angle. Ry touches the ground line. Rx never does, and the gap of 0.166 is not something more optimisation can close."
          >
            <AnsatzReach />
          </Figure>

          <RealWorld title="Where a real ansatz comes from">
            <p>
              Two families are in use. A hardware-efficient ansatz is built from
              whatever gates the device runs well, in repeated layers, and it
              makes no reference to the problem. A chemistry-inspired ansatz such
              as UCCSD is built from the physics: its parameters are excitations
              of electrons between orbitals, and it is known to be able to express
              the states that matter. The second reaches the answer more reliably
              and costs far deeper circuits, which is a trade the hardware usually
              decides.
            </p>
          </RealWorld>
        </Rail>
        </Split>

        <Row>
        <Takeaway>
          The ansatz fixes the set of states that can ever be tried. If the
          ground state is not in that set, no optimiser can find it, and the run
          looks successful anyway.
        </Takeaway>

        <Trap
          claim="A more expressive ansatz is always better."
          truth="More parameters reach more states and make the landscape harder to search, deeper to run and flatter to walk, as part 09 shows. The useful ansatz is the smallest one that can express the answer, and knowing which that is means knowing something about the problem."
        />
        </Row>

        <SelfCheck
          question="The Rx ansatz reports -1.000 and converges cleanly. What could you do, without knowing the true answer, that would reveal something is wrong?"
          answer="Run a different ansatz and compare. Any state gives an upper bound, so if a second family reports -1.166 then the first was wrong by at least 0.166. This is what people actually do, and it is the only check available: it can prove a bound is loose and can never prove one is tight."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-landscape') && (
      <Part
        id="part-landscape"
        index={4}
        eyebrow="The search"
        title="A surface, and one point on it at a time"
        lede="The energy as a function of the parameters is a landscape. The optimiser stands on it, feels the slope under its feet, and steps downhill. It never sees the view."
      >
        <Split lean>
        <Prose>
          <p>
            Plot the energy against the parameter and you get a curve. With two
            parameters it is a surface. With three hundred it is a surface in
            three hundred dimensions, which cannot be drawn and cannot be
            scanned, and the number of settings to try grows exponentially with
            the parameter count.
          </p>
          <p>
            So the search is not a scan. The optimiser sits at one point, learns
            the slope there, and takes a step downhill:
          </p>
          <MathText value="\theta \;\longleftarrow\; \theta \;-\; \eta\,\frac{\partial E}{\partial \theta}" display />
          <p>
            The step is proportional to the slope, so the steps get shorter as
            the ground is approached and stop when the slope reaches zero. That
            is what convergence looks like, and the figure draws the trail so it
            can be watched rather than assumed.
          </p>
          <p>
            One thing to notice while dragging. The curve on screen is
            information the optimiser does not have. It sees the height where it
            stands and the slope there, and that is all. Everything else about
            the landscape, including whether a lower valley exists somewhere
            else, is invisible to it.
          </p>
          <p>
            With one parameter and one valley that costs nothing. With many
            parameters the landscape has many local minima, and a descent from a
            bad starting point converges to a bad one. Restarting from several
            starting points is the standard defence and it is not a guarantee.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            The optimiser knows the energy where it stands and the slope there. It
            steps downhill until the slope is zero. Everything else about the
            landscape, including a better valley elsewhere, is invisible to it.
          </Takeaway>

          <Trap
            claim="The quantum computer performs the optimisation."
            truth="The quantum computer prepares a state and measures it. Choosing the next set of angles is ordinary numerical optimisation, running on a laptop, using algorithms that predate quantum computing by decades."
          />
        </Rail>
        </Split>

        <Figure
          id="landscape"
          label="The landscape, and the walk down it"
          wide
          caption="The curve is every energy this ansatz can produce. Drag the marker to see the landscape from above, then press Descend to see what the optimiser does instead: measure the slope, step downhill, repeat. The short line through the marker is the slope, and it is the only part of this picture the optimiser can measure."
        >
          <EnergyLandscape />
        </Figure>

        <SelfCheck
          question="Why does the descent slow down near the bottom rather than overshooting?"
          answer="Because the step is proportional to the slope, and the slope goes to zero at the bottom. Near the minimum the steps get very small on their own. Too large a learning rate breaks this: the step can then be long enough to cross the valley and land higher up, and the run oscillates instead of converging."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-terms') && (
      <Part
        id="part-terms"
        index={5}
        eyebrow="The measurement"
        title="The device cannot measure the energy"
        lede="The formula for the energy reads like one measurement. It is not one, and the difference is where most of the running time of a real VQE goes."
      >
        <Split lean>
        <Prose>
          <p>
            A quantum computer reads qubits along one axis. Call it Z. That is
            the only measurement the hardware performs, and everything else has
            to be turned into it.
          </p>
          <p>
            A Hamiltonian is therefore written as a weighted sum of Pauli terms,
            which are products of X, Y and Z on individual qubits:
          </p>
          <MathText value="H \;=\; \sum_j c_j\,P_j" display />
          <p>
            Expectation values add the same way, so the energy is a weighted sum
            of the expectation values of the terms:
          </p>
          <MathText value="\langle H \rangle \;=\; \sum_j c_j \langle P_j \rangle" display />
          <p>
            Each of those is measured separately. A Z term is read directly. An
            X term needs a Hadamard in front of the readout, which turns the X
            axis onto the Z axis, exactly as in <LessonLink id="measurement" />.
            A Y term needs a different rotation. Then the numbers are multiplied by
            their coefficients and added up on an ordinary computer.
          </p>
          <p>
            So one energy is not one circuit. It is one circuit per term, each
            repeated for many shots. The Hamiltonian of this chapter has two
            terms. A water molecule has a few thousand. And the optimiser asks
            for a new energy at every step of the search.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            The device measures one Pauli term per circuit, in the basis that term
            needs. The energy is a classical sum of those numbers, and it costs
            one circuit per term, every time the optimiser asks.
          </Takeaway>

          <Trap
            claim="The energy comes out of the quantum computer."
            truth="Counts of zeros and ones come out of the quantum computer. The energy is assembled from them by an ordinary program, and no quantum state ever held that number."
          />
        </Rail>
        </Split>

        <Figure
          id="terms"
          label="Two terms, two circuits, one sum"
          wide
          caption="The same ansatz measured twice. The Z term is read as it stands. The X term gets a Hadamard first. The energy is assembled from the two numbers on the classical side, and the device never holds it. The table turns a term count into the shots a full run costs."
        >
          <PauliTerms />
        </Figure>

        <Worked
          title="Counting the circuits in a modest run"
          question="A Hamiltonian has 600 Pauli terms. The ansatz has 40 parameters. The optimiser runs 100 steps with parameter-shift gradients, at 10,000 shots per term. How many circuit executions is that?"
          steps={[
            { do: 'Shots for one energy: 600 terms x 10,000 shots = 6,000,000.', why: 'Every term needs its own circuit, and every circuit needs its own shots.' },
            { do: 'Energies per step: 2 per parameter for the gradient, plus 1 to report where you are, so 81.', why: 'The parameter-shift rule of part 08 costs two energy evaluations per parameter.' },
            { do: 'Energies in the run: 81 x 100 steps = 8,100.', why: 'The loop repeats the whole measurement effort every step.' },
            { do: 'Multiply: 8,100 x 6,000,000.', why: 'Circuit executions is the honest unit of work here, not gate count.' },
          ]}
          answer={<p>About 4.9e10 circuit executions. At a generous ten thousand circuits per second that is roughly two months of continuous device time, for one molecule at one geometry. This is why measurement cost, not qubit count, is the usual thing standing between VQE and a useful result.</p>}
        />

        <SelfCheck
          question="Terms that commute and share a measurement basis can be read from one circuit. Does grouping change how the cost grows with molecule size?"
          answer="No. It divides the number of circuits by a constant factor, often something like three or ten, which matters enormously in practice. The term count itself still grows roughly as the fourth power of the orbital count, and grouping does not change that exponent."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-shots') && (
      <Part
        id="part-shots"
        index={6}
        eyebrow="The precision"
        title="Every number so far was a sample mean"
        lede="Expectation values have been printed to four decimal places throughout this chapter. A device cannot supply them. It supplies plus ones and minus ones, and the average of a finite number of those."
      >
        <Split>
        <Prose>
          <p>
            A Pauli measurement returns +1 or -1. Its expectation value is the
            average of many such outcomes, so what a device reports is a sample
            mean with an error on it.
          </p>
          <p>
            The size of that error follows from the fact that each outcome is
            plus or minus one. The variance of a single shot is 1 minus the
            expectation value squared, so the error on the mean of S shots is
          </p>
          <MathText value="\sigma \;=\; \sqrt{\frac{1 - \langle P \rangle^2}{S}}" display />
          <p>
            One over root S. That square root is the wall. To divide the error
            by ten, multiply the number of shots by a hundred. To divide it by a
            hundred, multiply by ten thousand.
          </p>
          <p>
            Chemistry has a name for the precision it needs. Chemical accuracy
            is 1.6 millihartree, which is roughly the point at which a computed
            energy difference predicts whether a reaction proceeds. It is not a
            demanding standard in chemistry and it is a very demanding one here.
          </p>
          <p>
            On this chapter's two term Hamiltonian, reaching it takes about two
            hundred thousand shots for a single energy. Multiply by the term
            count of a real molecule, and by every energy the optimiser asks
            for, and the shot budget is the reason careful people are cautious
            about VQE.
          </p>
        </Prose>

        <Figure
          id="shots"
          label="Twenty estimates of the same number"
          caption="Each dot is an independent estimate of the energy at the same angle, from the same finite shot budget. The line is the exact value and the band is one standard error either side. Raise the shot count and the cloud tightens, slowly, as one over the square root."
        >
          <ShotBudget />
        </Figure>
        </Split>

        <Worked
          title="What chemical accuracy costs"
          question="A single Pauli term has an expectation value near zero, which is the worst case for variance. How many shots does it take to know it to within 1.6 millihartree?"
          steps={[
            { do: 'The variance of one shot is 1 minus 0 squared, so it is 1.', why: 'An expectation value near zero means the plus and minus outcomes are near equally likely, which is the noisiest case.' },
            { do: 'Set the error to the target: 1.6e-3 = root(1 over S).', why: 'The standard error on a mean of S shots is the shot standard deviation over root S.' },
            { do: 'Square both sides and invert: S = 1 over (1.6e-3) squared.', why: 'Solving for the shot count, which is where the square root becomes a square.' },
            { do: 'That is about 390,000 shots.', why: 'For one term. A Hamiltonian with hundreds of terms multiplies it.' },
          ]}
          answer={<p>About 390,000 shots for one term at one set of angles. This is why shot allocation, giving more shots to terms with larger coefficients and larger variance, is a research area in its own right rather than an implementation detail.</p>}
        />

        <Row>
        <Takeaway>
          The reported energy is a sample mean, and its error falls only as one
          over the square root of the shot count. Chemical accuracy costs
          hundreds of thousands of shots per term.
        </Takeaway>

        <Trap
          claim="A reported energy below the true ground energy means something is broken."
          truth="Not necessarily. The quantity being estimated cannot be below E0. The estimate of it is a random number that scatters either side, so a low reading can be luck. It is still worth checking, because it is also what a badly calibrated device looks like."
        />
        </Row>

        <SelfCheck
          question="A run reaches an error of 0.016 with ten thousand shots. What shot count reaches 0.0016?"
          answer="A million. The error falls as one over root S, so ten times the accuracy costs a hundred times the shots: 10,000 x 100. This factor of a hundred per decimal place is the single most quoted difficulty of VQE."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-loop') && (
      <Part
        id="part-loop"
        index={7}
        eyebrow="The shape"
        title="Which half is quantum"
        lede="VQE is called a hybrid algorithm, and that word hides how lopsided the split is. It is worth walking the loop once with a line drawn through it."
      >
        <Split lean>
        <Prose>
          <p>
            The loop has six stages and two of them run on the device. The
            device prepares a state and measures it. Everything else, choosing
            the angles, adding the terms up, deciding where to go next, and
            deciding when to stop, is ordinary classical computing.
          </p>
          <p>
            What crosses between them is worth noticing too. A list of angles
            goes to the device. Counts of zeros and ones come back. Nothing
            quantum ever leaves the machine, and no quantum state survives from
            one iteration to the next.
          </p>
          <p>
            That last point is the reason the algorithm exists at all. Phase
            estimation, which computes ground state energies with a proof
            attached and far fewer measurements, needs one long coherent circuit
            whose depth is set by the precision wanted. Today's hardware cannot
            hold a state that long.
          </p>
          <p>
            VQE trades that away. Each circuit is short, so the state only has
            to survive microseconds, and the algorithm buys the depth back by
            running many short circuits instead of one long one. The cost is
            paid in shots and in round trips, which is a cost of time rather
            than of coherence.
          </p>
          <p>
            That trade is the whole design. It is also why the phrase "the NISQ
            algorithm" attaches to VQE: it is what you write when circuits must
            be short, and it stops being the right choice as soon as they need
            not be.
          </p>
        </Prose>

        <Rail>
          <RealWorld title="Where the wall clock actually goes">
            <p>
              On cloud hardware a VQE run spends most of its time waiting. Each
              circuit is microseconds of device time, and each round trip is
              submission, queueing, execution and return. Runs are therefore
              batched aggressively, and one of the practical arguments for
              gradient-free optimisers is that they ask for fewer energies, even
              though each energy they ask for is less informative.
            </p>
          </RealWorld>

          <Takeaway>
            The device prepares and measures. Everything else is classical. No
            quantum state survives between iterations, which is why short circuits
            are enough and why the run costs time rather than coherence.
          </Takeaway>

          <Trap
            claim="VQE is what you use because it is better than phase estimation."
            truth="Phase estimation gives the same answer with a guarantee and far fewer measurements. It needs deep coherent circuits and error correction. VQE is what fits on the hardware that exists now, and that is the entire argument for it."
          />
        </Rail>
        </Split>

        <Figure
          id="loop"
          label="The loop, stage by stage"
          wide
          caption="Select a stage for who runs it, what crosses the boundary, and what it costs. Two of the six stages are on the device, and what passes between the halves is a handful of ordinary numbers."
        >
          <HybridLoop />
        </Figure>

        <SelfCheck
          question="Why does VQE not need error correction, when phase estimation does?"
          answer="Because its circuits are short enough that a state can survive one of them on a real device, and nothing is carried between circuits. Errors within a circuit still corrupt the energy, which part 09 comes back to, but there is no long coherent computation to protect."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-gradient') && (
      <Part
        id="part-gradient"
        index={8}
        eyebrow="The gradient"
        title="An exact derivative, from two more circuits"
        lede="The optimiser needs a slope. The obvious way to get one is the wrong way here, and the right way is a small piece of quantum-specific calculus worth knowing."
      >
        <Split>
        <Prose>
          <p>
            The obvious estimate of a derivative is to move a little and divide.
            Take the energy at theta plus h and at theta minus h, subtract, and
            divide by 2h.
          </p>
          <p>
            On a device that is close to the worst available option. The two
            energies differ by about 2h times the slope, which is small when h
            is small. The noise on each of them does not shrink with h at all.
            Dividing a noisy difference by a small number returns mostly noise.
          </p>
          <p>
            The parameter-shift rule avoids the problem entirely. For a rotation
            gate, the derivative of the energy with respect to its angle is
            exactly
          </p>
          <MathText
            value="\frac{\partial E}{\partial \theta} \;=\; \frac{E(\theta + \tfrac{\pi}{2}) - E(\theta - \tfrac{\pi}{2})}{2}"
            display
          />
          <p>
            This is not an approximation for small shifts. It is exact, at every
            theta, and the two energies in it are ordinary energy evaluations of
            the same kind the optimiser already knows how to do. The shift is a
            quarter turn, which is large, so the difference being measured is
            large compared to the noise on it.
          </p>
          <p>
            It works because the energy depends on a rotation angle as a
            sinusoid, and a sinusoid's derivative is another sinusoid a quarter
            turn out of phase. That holds for any gate whose generator has two
            eigenvalues, which covers Rx, Ry, Rz and the controlled rotations,
            so it covers nearly every ansatz in use.
          </p>
          <p>
            The cost is two circuit evaluations per parameter per step. That is
            the number to remember: a three hundred parameter ansatz costs six
            hundred energies for one gradient, and each energy costs one circuit
            per Pauli term.
          </p>
        </Prose>

        <Figure
          id="shift"
          label="Two estimators, one shot budget"
          caption="With no noise the parameter shift is exact and the finite difference is not. Add shots and shrink h: the finite difference gets worse while the parameter shift does not move. Both are given the same number of shots."
        >
          <ParameterShift />
        </Figure>
        </Split>

        <Row>
        <Takeaway>
          The parameter-shift rule gives an exact derivative from two energies a
          quarter turn either side. It costs two circuit evaluations per
          parameter, and it survives shot noise because the shift is large.
        </Takeaway>

        <Trap
          claim="Smaller steps give better numerical derivatives."
          truth="They do when the function can be evaluated exactly. When each evaluation carries noise that does not shrink with the step, a smaller step divides that noise by a smaller number and the estimate gets worse. This is why the finite difference is a poor fit for a sampled quantity."
        />
        </Row>

        <SelfCheck
          question="An ansatz has 120 parameters and the Hamiltonian has 200 Pauli terms. How many circuits does one gradient step cost?"
          answer="Two energies per parameter is 240 energies, and each energy is 200 circuits, so 48,000 circuits for one step, before shots are counted. At a thousand shots each that is 48 million circuit executions per step, which is why gradient-free optimisers stay in use despite giving less information per evaluation."
        />
      </Part>
      )}

      {/* 09 */}
      {show('part-plateau') && (
      <Part
        id="part-plateau"
        index={9}
        eyebrow="What goes wrong"
        title="Flat landscapes, and ones in the wrong place"
        lede="Two failures that do not look like failures. The first makes the slope too small to measure. The second gives a clean answer to a slightly different question."
      >
        <Split lean>
        <Prose>
          <p>
            Start with the flatness. For a deep circuit with random parameters
            and no structure from the problem, the gradient with respect to any
            one parameter is not just small on average. Its variance shrinks
            exponentially with the number of qubits, so the whole landscape is
            close to flat almost everywhere.
          </p>
          <p>
            That is called a barren plateau, and it is worse than slow. A slope
            of 1e-4 has to be told apart from zero, and telling it apart needs
            enough shots that the error is smaller than the slope. The shot cost
            grows as fast as the gradient shrinks, so past some width the
            optimiser is choosing its next step from noise.
          </p>
          <p>
            The figure measures this rather than quoting it: random circuits,
            exact parameter-shift derivatives, and the variance across samples.
            Two observables are drawn, because the difference between them is
            the practical lesson. A product over every qubit flattens fast. A
            single-qubit observable holds up much better.
          </p>
          <p>
            Now the second failure, which needs no plateau. Hardware noise does
            not add scatter around the right curve. It changes the curve. The
            energy landscape a noisy device reports is a different surface from
            the true one, with its minimum in a different place and often at a
            lower value.
          </p>
          <p>
            So the optimiser does its job perfectly and finds the minimum of the
            wrong function. The result can even sit below the true ground
            energy, which looks like a violation of part 02 and is not: the
            variational bound holds for the true Hamiltonian, and the device was
            not measuring that.
          </p>
        </Prose>

        <Rail>
          <Trap
            claim="A plateau just means the optimisation needs more iterations."
            truth="More iterations do not help if each step is chosen from noise. The fix is a different starting point, a shallower or problem-informed ansatz, or a local observable, all of which change the landscape rather than searching the same one harder."
          />

          <Trap
            claim="Noise makes the answer less precise."
            truth="Noise moves the answer. It shifts the landscape, so the minimum found is the minimum of a different function, and the result can be confidently wrong in either direction rather than merely scattered."
          />

          <Takeaway>
            Deep unstructured ansatze flatten the landscape until the gradient
            cannot be measured, and hardware noise moves the landscape rather than
            blurring it. Both produce runs that converge and report a number.
          </Takeaway>

          <RealWorld title="What people do about it">
            <p>
              Three things, none of them complete. Ansatze are built from the
              problem rather than from generic layers, which keeps the landscape
              structured. Parameters are initialised near a known good state
              rather than at random, so the run starts off the plateau. And error
              mitigation, which the research track covers, estimates what the
              energy would have been on a noiseless device by running deliberately
              noisier ones and extrapolating.
            </p>
          </RealWorld>
        </Rail>
        </Split>

        <Figure
          id="plateau"
          label="Gradient variance against register size"
          wide
          caption="Random hardware-efficient circuits, one exact parameter-shift derivative per sample, and the variance of those derivatives. The scale is logarithmic, so a straight line is exponential decay. The global observable falls away far faster than the local one, which is the reason real designs keep observables local."
        >
          <BarrenPlateau />
        </Figure>

        <SelfCheck
          question="A noisy run reports an energy below the true ground state energy. Does that break the variational principle?"
          answer="No. The principle says the expectation value of the true Hamiltonian in any state is at least E0. A noisy device is not preparing a pure state and is not measuring that Hamiltonian exactly, so the number it produces is not that expectation value. It is a good sign that the result cannot be trusted."
        />
      </Part>
      )}

      {/* 10 */}
      {show('part-traps') && (
      <Part
        id="part-traps"
        index={10}
        eyebrow="The chapter on one page"
        title="Every claim, and what it rests on"
        lede="A recap of the chapter in one table. Each row is something the chapter said, next to the proof, figure or number that supports it."
      >
        <Split>
        <Figure
          id="catalogue"
          label="The chapter's claims, and their support"
          caption="One row per claim, in the order the chapter made them. The right-hand column names what each claim rests on: a one-line proof, a figure, or a computed number. Only the second row is a guarantee; every other row describes a cost or a way the run can fail."
        >
          <VariationalRecap rows={RECAP} />
        </Figure>

        <Rail>
          <Takeaway>
            VQE prepares a parameterised state, measures the Hamiltonian one Pauli
            term at a time, and lets a classical optimiser lower the energy. The
            variational principle guarantees the result is an upper bound.
            Whether the bound is tight, whether the shots are enough, and whether
            the landscape is the right one are not guaranteed by anything.
          </Takeaway>

          <SelfCheck
            question="One sentence: what does VQE actually return?"
            answer="An estimate, from finite shots on noisy hardware, of the lowest energy that one particular family of circuits can reach. That number is an upper bound on the true ground state energy, and how far above it sits is exactly what the run cannot tell you."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The variational shape is now a tool rather than a story. It reappears wherever a quantum computer is too small to run a proved algorithm, with a different objective function each time, starting with the next lesson, <LessonLink id="qaoa" />.</>}
        settled={[
          'State the ground state problem, and say why the exact method fails at about fifty orbitals.',
          'Prove the variational principle from a weighted average, in one line.',
          'Show an ansatz converging cleanly to a wrong answer, and say what would reveal it.',
          'Count the circuits and shots one energy costs, and what chemical accuracy needs.',
          "Take an exact gradient with two circuits, and say why the lab's one-qubit landscape cannot show the barren plateau that part 09 measures.",
        ]}
        deferred={[
          {
            k: 'QAOA',
            v: <>The same loop pointed at combinatorial optimisation instead of chemistry. The ansatz comes from the problem itself, which removes some of the guesswork in part 03. It is the next lesson, <LessonLink id="qaoa" />.</>,
          },
          {
            k: 'Phase estimation for chemistry',
            v: 'The algorithm with the proof attached. The phase estimation lesson built the machinery; using it on a molecular Hamiltonian needs error corrected hardware and far fewer measurements.',
          },
          {
            k: 'Error mitigation',
            v: 'Estimating what the energy would have been on a noiseless device, by running noisier ones on purpose and extrapolating. It is what part 09 gestured at, and the research track has a studio for it.',
          },
          {
            k: 'Mapping a molecule to qubits',
            v: <>Where H = sum of Pauli terms actually comes from. Electron configurations become bit strings by the Jordan-Wigner or Bravyi-Kitaev transform, and the choice changes the term count and the circuit depth. <LessonLink id="quantum_chemistry" /> later in this course works it through.</>,
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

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
import HamGrowth from './figures/HamGrowth.jsx'
import HamEvolution from './figures/HamEvolution.jsx'
import HamTerms from './figures/HamTerms.jsx'
import HamCircuit from './figures/HamCircuit.jsx'
import HamCommutator from './figures/HamCommutator.jsx'
import HamTrotter from './figures/HamTrotter.jsx'
import HamDepth from './figures/HamDepth.jsx'
import HamErrorScale from './figures/HamErrorScale.jsx'
import HamHigherOrder from './figures/HamHigherOrder.jsx'
import VariationalRecap from './figures/VariationalRecap.jsx'
import './chapters.css'

/**
 * Hamiltonian simulation, lesson 2 of the Advanced Quantum Algorithms
 * elective (AICTE, 2026-10), written as the first advanced chapter.
 *
 * Every algorithm before this one in the course answers a single question
 * with a single measurement: a bit, a factor, a ground state energy. This
 * chapter is not about a number. It is about a state changing in time, and
 * the whole argument is a chain of three moves: name the exact operator the
 * physics demands (part 02), show that the natural way to build it in
 * pieces is not exact (part 05), and give the approximation that closes the
 * gap at a cost that can be counted rather than merely felt (parts 06 to
 * 08).
 *
 * One Hamiltonian carries the entire chapter: H = X + Z on a single qubit,
 * the smallest Hamiltonian whose two terms fail to commute. It has a closed
 * form for its exact evolution, which is what lets every figure check
 * itself against the truth instead of against another approximation, and it
 * is the same Hamiltonian HamiltonianLab.jsx runs at the foot of the last
 * page, both importing lib/quantum/hamiltonianSim.js so the chapter and the
 * lab cannot disagree about a number. A second, two-qubit example appears
 * only where more than one term is needed to make a structural point about
 * circuits, in parts 03 and 04.
 *
 * This chapter deliberately keeps circling back to the VQE chapter's shape
 * without assuming a reader has read it: both algorithms start from a
 * Hamiltonian written as a sum of Pauli terms, and diverge completely from
 * there, one measuring, one exponentiating. Part 09 says so directly, once,
 * rather than leaning on it as a prerequisite.
 *
 * Voice: as the rest of the course. Short sentences, plain words, and no em
 * dashes anywhere a reader sees.
 */

const FIGURES = [
  'growth', 'evolution', 'terms', 'circuit', 'commutator',
  'trotter', 'errorscale', 'depth', 'higherorder', 'catalogue',
]

/* The closing recap: each claim the chapter made, and what it rests on. */
const RECAP = [
  { claim: 'Tracking dynamics costs a 2^n state vector at every time step.', rests: 'The state of n qubits is 2^n complex numbers, touched once per step (part 01).' },
  { claim: 'The exact target is U(t) = e^(-iHt), and it is unitary.', rests: 'The Schrodinger equation, and H being Hermitian (part 02).' },
  { claim: 'Any Hermitian H is a weighted sum of Pauli strings.', rests: 'The Pauli strings form a basis for n-qubit operators (part 03).' },
  { claim: 'One Pauli term is exponentiated exactly.', rests: 'One rotation for a one-qubit term, a CNOT staircase around a rotation for more (part 04).' },
  { claim: 'Chaining the terms is not exact when they do not commute.', rests: '[X, Z] = -2iY is not zero (part 05).' },
  { claim: 'More, smaller Trotter steps converge to the exact evolution.', rests: 'The first-order product formula, compared with the closed form (part 06).' },
  { claim: 'First-order error falls roughly as one over the step count.', rests: 'Measured against the closed form: doubling m roughly halves the error (part 07).' },
  { claim: 'Gate count is steps times terms times gates per term.', rests: 'The count for systems from 2 to 631 terms (part 07).' },
  { claim: 'Second order wins, by less than a same-step comparison suggests.', rests: 'First against second order at matched gate budget (part 08).' },
]

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="single_gates" /> for rotations and unitary operators, <LessonLink id="multi_qubit_system" /> for gates on several qubits, and the Pauli decomposition from <LessonLink id="vqe" /></> },
  { k: 'Figures', v: '10: nine live figures computed from one closed-form Hamiltonian, and a closing recap table' },
  { k: 'Practice', v: 'Three worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

export default function HamiltonianSimulationChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('hamiltonian_simulation', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="hamiltonian_simulation"
        title="Hamiltonian Simulation"
        lede="Take a description of how a physical system's energy is arranged, and build a circuit that shows how the system actually changes over time. It is the algorithm Feynman had in mind when he first argued a quantum computer would be worth building, and the first lesson in this elective whose target is a moving state rather than a single number."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Say what U(t) = e^(-iHt) is, and why H being Hermitian is exactly what makes it a legal circuit.</li>
            <li>Split a Hamiltonian into Pauli terms and build the circuit for exponentiating one of them exactly.</li>
            <li>Show two non-commuting terms giving the wrong evolution when multiplied naively.</li>
            <li>Explain Trotterization, and read off how many more gates a target accuracy costs.</li>
            <li>State honestly what a higher-order product formula buys and what it costs.</li>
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
        title="A state that changes, not a number that sits still"
        lede="Every algorithm before this one asked for one answer. This one asks for a moving target, and that changes what hard even means."
      >
        <Split>
        <Prose>
          <p>
            A physical system, a molecule, a magnet, a handful of interacting
            spins, has a state that changes over time. What it does next is
            fixed entirely by its Hamiltonian H, the operator that encodes its
            energy. Predicting that change is called simulating the system,
            and it is the problem Richard Feynman pointed at in 1982 when he
            first argued that a computer built from quantum parts might do
            something an ordinary one cannot.
          </p>
          <p>
            A classical computer can try to track the state directly, and runs
            into the same wall the ground state search in <LessonLink id="vqe" /> does: a system of n qubits has a state described by 2^n complex
            numbers, and that number doubles with every qubit added.
          </p>
          <p>
            Dynamics makes the wall worse, not the same. A ground state search
            asks for the state vector once. Watching a system evolve means
            holding that vector and updating the whole thing at every step of
            the simulated time, so the exponential cost is paid over and over
            rather than once.
          </p>
          <p>
            A quantum computer does not face that wall, because its own state
            is already 2^n complex numbers, held in n qubits rather than a
            classical array. The bet, still open in general, is that its
            native state space can track another system's state space qubit
            for qubit, rather than needing to write the whole thing out.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="growth"
            label="The state vector, held at every time step"
            caption="Drag the qubit count and the step count. The dimension doubles with every qubit, exactly as in the VQE chapter, and here it has to be paid at every one of the steps a time evolution takes rather than once."
          >
            <HamGrowth />
          </Figure>

          <RealWorld title="Feynman's own example">
            <p>
              The 1982 talk that started this field used exactly this argument:
              a classical computer simulating a modest quantum system needs
              resources that grow exponentially with its size, while a machine
              built from quantum parts might track it directly. It was a
              conjecture then. This chapter builds the first piece of the
              evidence for it, a circuit that actually does the tracking for a
              small case.
            </p>
          </RealWorld>
        </Rail>
        </Split>

        <Row>
        <Takeaway>
          Simulating a system's dynamics means tracking a state of dimension
          2^n through time, and paying that cost at every step rather than
          once. That repetition is what separates this problem from a ground
          state search.
        </Takeaway>

        <Trap
          claim="Quantum computers are good at this because physics is quantum."
          truth="A classical computer describes a quantum system's evolution perfectly well, in principle. It runs out of memory and time, not out of physics. A quantum computer's advantage, where it has one, is that its own state space grows the same way the problem's does."
        />
        </Row>

        <SelfCheck
          question="A simulation tracks 30 qubits through 500 time steps. Roughly how many times does the full state vector get touched?"
          answer="500 times, once per step, and each touch works with a vector of 2^30, about a billion, complex numbers. The qubit count sets how big each touch is. The step count sets how many touches there are, and the two multiply."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-evolution') && (
      <Part
        id="part-evolution"
        index={2}
        eyebrow="The target"
        title="The one operator a circuit has to become"
        lede="Physics hands over an exact answer before any approximation is needed. The job is building a circuit that equals it, not one that merely resembles it."
      >
        <Split lean>
        <Prose>
          <p>
            A quantum state's evolution is governed by the Schrodinger
            equation:
          </p>
          <MathText value="i \frac{d}{dt}|\psi(t)\rangle \;=\; H\,|\psi(t)\rangle" display />
          <p>
            For a Hamiltonian that does not itself change in time, this
            equation has an exact solution, written as one operator applied to
            the starting state:
          </p>
          <MathText value="|\psi(t)\rangle \;=\; U(t)\,|\psi(0)\rangle, \qquad U(t) = e^{-iHt}" display />
          <p>
            That exponential of an operator means exactly what it means for a
            number: the same infinite sum, e^A = I + A + A^2/2! + ..., with
            matrix multiplication in place of ordinary multiplication. It is
            well defined for any H, and the circuit this whole chapter is
            about is a way to build U(t) out of gates.
          </p>
          <p>
            One fact makes that possible at all. H is Hermitian, meaning
            H equals its own conjugate transpose, because it represents a
            physical energy and energies are real numbers. That single
            property is what makes U(t) unitary:
          </p>
          <MathText value="U(t)^\dagger U(t) \;=\; e^{iHt} e^{-iHt} \;=\; e^{i(H-H)t} \;=\; I" display />
          <p>
            A circuit can only ever implement a unitary operator. So it is
            H being Hermitian, an ordinary fact about energy, that guarantees
            U(t) is the kind of object a circuit can be built to equal. Nothing
            about this section is an approximation. The exact target has been
            named. What follows is how to reach it with gates.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            U(t) = e^(-iHt) is the exact operator physics hands over, and H
            being Hermitian is exactly what makes it unitary. Everything after
            this part is about building a circuit that equals U(t), not about
            finding a different target.
          </Takeaway>

          <Trap
            claim="Simulating H means applying H as a gate."
            truth="H is Hermitian, not unitary in general, so it is not a legal gate. The circuit implements U(t) = e^(-iHt), the exponential of H, never H directly."
          />
        </Rail>
        </Split>

        <Figure
          id="evolution"
          label="P(1) under the exact evolution"
          wide
          caption="H = X + Z on one qubit, starting from |0⟩. The curve is the closed form for e^(-iHt)|0⟩, exact at every point. Drag t and read the amplitudes underneath. Nothing here is Trotterized yet."
        >
          <HamEvolution />
        </Figure>

        <Worked
          title="Checking that H = X + Z really is Hermitian"
          question="X and Z are both real, symmetric 2x2 matrices. Is H = X + Z Hermitian, and what does that buy?"
          steps={[
            { do: 'A matrix is Hermitian if it equals its own conjugate transpose.', why: 'That is the definition being checked.' },
            { do: 'X and Z have only real entries, so conjugating them changes nothing.', why: 'Complex conjugation only affects imaginary parts.' },
            { do: 'X and Z are each symmetric, so transposing them changes nothing either.', why: 'A symmetric real matrix already equals its own transpose.' },
            { do: 'A sum of Hermitian matrices is Hermitian, so H = X + Z is Hermitian.', why: 'The conjugate transpose of a sum is the sum of the conjugate transposes.' },
          ]}
          answer={<p>Yes. And because H is Hermitian, U(t) = e^(-iHt) is unitary, which is exactly the property a circuit needs. This is not special to X and Z: it holds for any Hamiltonian built from Pauli matrices, which is why part 04 can decompose an arbitrary H into Pauli terms without losing the guarantee.</p>}
        />

        <SelfCheck
          question="Would U(t) still be unitary if H had a small imaginary entry that broke the Hermitian property?"
          answer="No. The identity U(t) dagger U(t) = e^(iH dagger t) e^(-iHt) collapses to I only when H dagger equals H. Break that and the two exponents no longer cancel, and U(t) stops preserving the length of the state vector, which is exactly what happens when energy is allowed to leak out of or into a system that is supposed to be closed."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-decompose') && (
      <Part
        id="part-decompose"
        index={3}
        eyebrow="Building blocks"
        title="Writing H as something a circuit can exponentiate"
        lede="A circuit cannot exponentiate an arbitrary matrix directly. It can exponentiate a Pauli string. So H is rewritten as a sum of those, before a single gate is placed."
      >
        <Split>
        <Prose>
          <p>
            Any Hermitian operator on n qubits can be written as a weighted sum
            of Pauli strings, products of I, X, Y and Z, one per qubit:
          </p>
          <MathText value="H \;=\; \sum_k c_k\, P_k" display />
          <p>
            This is the same decomposition the VQE lesson uses, put to a
            different job. VQE needs it because a device can only measure one
            axis at a time, so each term gets its own circuit and its own
            readout.
          </p>
          <p>
            This chapter needs it for a different reason. A circuit can be
            built to exponentiate a single Pauli string exactly, the way part
            04 shows. There is no equally direct way to exponentiate a whole
            sum at once. So splitting the Hamiltonian is what makes
            exponentiating it possible at all.
          </p>
          <p>
            The running example for the rest of this chapter is small on
            purpose: H = X + Z on one qubit. It has exactly two terms, neither
            of which commutes with the other, which is the smallest case that
            shows every difficulty this chapter is about. A second example
            with more structure, H = X0 + Z0 + 0.5 Z0Z1 on two qubits,
            appears where the point is about circuits spanning more than one
            wire.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="terms"
            label="A Hamiltonian, split into terms"
            caption="H = X0 + Z0 + 0.5 Z0Z1. Select a term to see what exponentiating it costs. Two-qubit terms need more circuitry than one-qubit ones, which part 05 builds."
          >
            <HamTerms />
          </Figure>

          <RealWorld title="Where the terms come from">
            <p>
              For a lattice model such as the transverse-field Ising chain, the
              terms are written down directly from the physics: a field term on
              every site and a coupling term between neighbours. For a molecule,
              getting from electrons to Pauli terms needs an extra step, the
              Jordan-Wigner or Bravyi-Kitaev transform, the same mapping the VQE
              chapter gestures at. Either way, the term count is what parts 06
              to 08 will show growing the circuit.
            </p>
          </RealWorld>
        </Rail>
        </Split>

        <Row>
        <Takeaway>
          A circuit can exponentiate a single Pauli string. H is split into a
          sum of them for exactly that reason: the split is what makes
          building the circuit possible, and the number of terms is what the
          rest of the chapter counts as cost.
        </Takeaway>

        <Trap
          claim="Any Hermitian matrix can be exponentiated by one gate."
          truth="A gate exponentiates a Pauli string. An arbitrary Hermitian matrix has no such single gate, which is exactly why H is written as a sum of Pauli strings before any circuit is built."
        />
        </Row>

        <SelfCheck
          question="The two-qubit example has one term, 0.5 Z0Z1, that touches both qubits. Does that term need to be handled differently from the two single-qubit terms?"
          answer="Yes, and part 05 is about exactly that difference. A single-qubit term such as X0 exponentiates to one rotation on one wire. A two-qubit term needs a way to write a phase that depends on both qubits at once, which a single-qubit gate cannot do."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-single-term') && (
      <Part
        id="part-single-term"
        index={4}
        eyebrow="Building blocks"
        title="The circuit for one term, exactly"
        lede="One Pauli string, exponentiated with no approximation at all. This is the piece every later part of the chapter assembles many copies of."
      >
        <Split lean>
        <Prose>
          <p>
            A single-qubit Pauli term is the easy case. e^(-i theta Z) is, by
            definition, the Rz(2 theta) gate up to the usual convention on the
            angle, and e^(-i theta X) is Rx(2 theta) the same way. One
            rotation, on one wire, exact.
          </p>
          <p>
            A two-qubit term such as Z0Z1 needs one more idea. A CNOT computes
            the parity of two qubits onto the second one: it leaves that qubit
            reading 0 when the two inputs agree and 1 when they differ. That
            is exactly the pattern of the eigenvalues of Z0Z1, which are +1
            when the inputs agree and -1 when they differ.
          </p>
          <p>
            So put a CNOT in front to compute the parity, a Z rotation on the
            second qubit, and another CNOT behind to undo the parity. The
            rotation then applies a phase that depends only on the original
            parity of the two qubits:
          </p>
          <MathText value="e^{-i\theta\, Z_0 Z_1} \;=\; \mathrm{CNOT}_{01}\; \big(I \otimes R_z(2\theta)\big)\; \mathrm{CNOT}_{01}" display />
          <p>
            This is not an approximation. It holds for any theta, and the same
            staircase idea, with a basis change on each qubit before and after
            the CNOTs, exponentiates any Pauli string at all: a Hadamard turns
            an X into a Z for the purposes of this construction, and a
            different single-qubit rotation does the same for a Y.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            A single-qubit Pauli term is one rotation. A multi-qubit one needs a
            CNOT staircase around a rotation, exact for any angle. Both are
            built from gates already in the toolkit, with no new physics
            required.
          </Takeaway>

          <Trap
            claim="Multi-qubit terms need an approximation to build a circuit for."
            truth="The CNOT staircase is exact, not an approximation, for any Pauli string. The approximation in this chapter comes from a different place entirely: combining several terms together, which the next part turns to."
          />
        </Rail>
        </Split>

        <Figure
          id="circuit"
          label="e^(-i theta Z0Z1), staged"
          wide
          caption="Step through the four stages. The CNOT computes parity onto q1, the rotation applies a phase that depends on it, and the second CNOT restores q1 to what it held before, apart from that phase."
        >
          <HamCircuit />
        </Figure>

        <Worked
          title="Counting the gates for one Trotter step of the two-qubit example"
          question="H = X0 + Z0 + 0.5 Z0Z1. How many gates does exponentiating every term once cost?"
          steps={[
            { do: 'X0: one Rx gate on qubit 0.', why: 'A single-qubit term costs one rotation.' },
            { do: 'Z0: one Rz gate on qubit 0.', why: 'Same reasoning, different axis.' },
            { do: 'Z0Z1: two CNOTs and one Rz, three gates.', why: 'The staircase construction from this part.' },
            { do: 'Total: 1 + 1 + 3 = 5 gates for one pass through every term.', why: 'The terms are exponentiated one after another, in whatever order they are written.' },
          ]}
          answer={<p>Five gates for one Trotter step of this Hamiltonian. Part 07 multiplies this by the number of steps a target accuracy needs, which is where the real cost of a simulation shows up.</p>}
        />

        <SelfCheck
          question="How would the staircase change for a three-qubit term, Z0Z1Z2?"
          answer="Two CNOTs on the way in, from q0 to q1 and from q1 to q2, computing the running parity onto q2. One Rz on q2. Two CNOTs on the way out, undoing the staircase. Two more gates than the two-qubit case, one extra CNOT each way, for each additional qubit the term touches."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-noncommute') && (
      <Part
        id="part-noncommute"
        index={5}
        eyebrow="The approximation"
        title="Why the terms cannot just be multiplied"
        lede="Each term now has an exact circuit. Chaining those circuits together for the whole Hamiltonian is the next obvious move, and it is not exact."
      >
        <Split>
        <Prose>
          <p>
            For two operators A and B, it is an ordinary algebra fact, not a
            quantum one, that
          </p>
          <MathText value="e^{-i(A+B)t} \;=\; e^{-iAt}\,e^{-iBt} \quad \text{only if } AB = BA" display />
          <p>
            When A and B do not commute, exponentials do not split like that.
            For H = X + Z, the commutator is
          </p>
          <MathText value="[X, Z] \;=\; XZ - ZX \;=\; -2iY" display />
          <p>
            which is not zero. So the circuit that first applies e^(-iXt) and
            then e^(-iZt), the naive way of chaining the two exact circuits
            from part 04, does not equal e^(-i(X+Z)t). The two agree at t = 0
            and drift apart as t grows, at a rate set by the size of the
            commutator.
          </p>
          <p>
            This is the point where the exact target of part 02 and the exact
            per-term circuits of part 04 stop being enough on their own. The
            gap is real, it grows, and the rest of the chapter is about
            controlling it rather than pretending it away.
          </p>
        </Prose>

        <Figure
          id="commutator"
          label="Exact evolution against the naive product"
          caption="The solid curve is the true P(1). The faint one is what e^(-iXt) e^(-iZt) gives, no splitting into steps at all. They meet only at t = 0."
        >
          <HamCommutator />
        </Figure>
        </Split>

        <Row>
        <Takeaway>
          Two exact circuits for two terms do not chain into an exact circuit
          for their sum unless the terms commute. H = X + Z does not, and the
          resulting gap between the naive product and the true evolution grows
          with t.
        </Takeaway>

        <Trap
          claim="Splitting a Hamiltonian into terms loses nothing, since each term's circuit is exact."
          truth="Each term's own circuit is exact. Chaining them for the sum is not, whenever the terms fail to commute, and most physically interesting Hamiltonians have terms that do not commute with each other."
        />
        </Row>

        <SelfCheck
          question="If H had been Z + Z on the same qubit instead of X + Z, would the naive product have been exact?"
          answer="Yes. Z commutes with itself, [Z, Z] = 0, so e^(-iZt) e^(-iZt) equals e^(-i2Zt) exactly, which is what e^(-i(Z+Z)t) is. The whole difficulty of this part comes specifically from terms that act along different axes and therefore fail to commute, not from having more than one term."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-trotter') && (
      <Part
        id="part-trotter"
        index={6}
        eyebrow="The approximation"
        title="Splitting the gap into smaller steps closes it"
        lede="The naive product is one big step. Cutting the same evolution into many smaller ones, each one still a naive product, brings the result back toward the truth."
      >
        <Split lean>
        <Prose>
          <p>
            The Trotter-Suzuki formula, first order, replaces one big naive
            product with m smaller ones:
          </p>
          <MathText value="e^{-i(A+B)t} \;\approx\; \Big(e^{-iAt/m}\, e^{-iBt/m}\Big)^{m}" display />
          <p>
            m = 1 is exactly the naive product of part 05. Larger m splits the
            same total evolution time t into more, smaller pieces.
          </p>
          <p>
            Each piece commits a smaller version of the same error, because
            the error a naive product makes over a short time is itself small.
            It shrinks like the square of the time step. Repeating m small
            errors does not cancel them, but their total still falls as m
            grows, so the whole product converges to the true e^(-i(A+B)t).
          </p>
          <p>
            The word Trotterization refers to this: replacing one exponential
            of a sum with a repeated product of exponentials of the parts,
            traded off against how many repetitions the accuracy target needs.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            Splitting a fixed evolution time into more, smaller Trotter steps
            brings the approximate evolution back toward the exact one. The
            naive product of part 05 is this formula at m = 1, its worst
            setting.
          </Takeaway>

          <Trap
            claim="Trotterization is a different algorithm from the naive product."
            truth="It is the same construction, run with more and smaller steps. The naive product is not a separate mistake to avoid, it is literally this formula at m = 1, which is why increasing m is the entire fix."
          />
        </Rail>
        </Split>

        <Figure
          id="trotter"
          label="More steps, the same evolution time"
          wide
          caption="The dashed curve is exact. The solid one is the m-step Trotter approximation. Raise m and watch the solid curve pull onto the dashed one across the whole range, not only near wherever the slider sits."
        >
          <HamTrotter />
        </Figure>

        <SelfCheck
          question="Does raising m change what U(t) the circuit is trying to approximate?"
          answer="No. The target is still e^(-i(X+Z)t) for the same t. Only how that one exponential is built out of gates changes: more, smaller repeated pieces, chained together, rather than one large naive product."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-error') && (
      <Part
        id="part-error"
        index={7}
        eyebrow="Precision and cost"
        title="What accuracy actually costs, measured rather than assumed"
        lede="The error is not quoted here, it is computed at every step count against the closed-form answer, and the shape it traces is a straight line worth remembering."
      >
        <Split>
        <Prose>
          <p>
            The usual bound on the first-order formula's error, at fixed total
            time t, is O(t^2 / m) on the state itself. Doubling the step
            count roughly halves it. Halving it again needs another doubling.
            This is a straight tradeoff: to divide the error by ten, multiply
            the step count, and with it the circuit depth, by about ten.
          </p>
          <p>
            That is worth comparing to the VQE chapter's shot-noise wall, one
            over the square root of the shot count, where dividing the error
            by ten costs a hundred times the shots. Trotter error is a gentler
            slope to walk down. It is still a real cost: a target accuracy
            fixes a step count, and every one of those steps is more gates the
            circuit has to run through coherently.
          </p>
          <p>
            The figure computes this directly rather than asserting it:
            e^(-iHt)|0&#10217; from the closed form, and the m-step approximation
            from part 06, compared at a fixed t across a range of m, plotted
            on axes where a straight line means a power law.
          </p>
        </Prose>

        <Figure
          id="errorscale"
          label="Error against step count"
          caption="Both axes are logarithmic, so a straight line is a power law. Drag m and read the ratio between the error there and at 2m: it sits close to 2, which is the first-order formula's roughly one-over-m scaling, measured rather than quoted."
        >
          <HamErrorScale />
        </Figure>
        </Split>

        <Worked
          title="From an error target to a step count"
          question="A first-order run at m = 8 has error 0.09. Roughly what step count reaches 0.009, ten times better?"
          steps={[
            { do: 'The error falls close to 1 over m, so error x m is roughly constant.', why: 'This is the scaling the figure measures directly at this Hamiltonian and this evolution time.' },
            { do: '0.09 x 8 = 0.72, the approximate constant.', why: 'Reading the constant off the known point.' },
            { do: 'Solve 0.009 x m = 0.72 for m: m = 80.', why: 'Applying the same constant at the new target error.' },
            { do: 'Depth goes from 2 x 8 = 16 gates to 2 x 80 = 160 gates.', why: 'Two gates per step for this two-term Hamiltonian.' },
          ]}
          answer={<p>About tenfold more steps, and tenfold more gates, for tenfold better accuracy. That is the whole tradeoff this part is about, stated as a number rather than a slope.</p>}
        />

        <Split lean>
        <Prose>
          <p>
            The worked example counted gates for a two-term Hamiltonian. The
            same multiplication holds for any Hamiltonian: the gate count is
            the number of Trotter steps, times the number of terms in H, times
            the gates each term needs. A one-qubit term needs one rotation and
            a two-qubit term needs three gates, as part 04 counted. A larger or more connected
            system has more terms, so the same accuracy target costs it far
            more gates.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            First-order Trotter error falls at roughly one over the step count,
            so a target accuracy converts directly into a circuit depth: about
            ten times the depth for ten times the accuracy, a much gentler
            slope than a shot-noise wall.
          </Takeaway>

          <Trap
            claim="More Trotter steps are free, since the circuit is still simple."
            truth="Every step adds real gates to a single coherent circuit. On hardware where coherence itself is the scarce resource, that depth is exactly what limits how far a simulation can be pushed, independent of how simple any one gate is."
          />
        </Rail>
        </Split>

        <Figure
          id="depth"
          label="What a Trotter run costs in gates"
          wide
          caption="Each row is a Hamiltonian, from this chapter's two-term example up to a molecule with 631 terms. Drag the step count and read the count of term exponentials in every row: steps times terms for first order. The second-order formula of part 08 needs 2T - 1 exponentials per step for T terms, so 3 instead of 2 for the two-term example and nearly double for a large system. Each exponential is at least one gate, so a large system passes thousands of gates within a few steps."
        >
          <HamDepth />
        </Figure>

        <SelfCheck
          question="Why does this chapter's error fall roughly as one over m rather than one over the square root of a shot count, the way VQE's did?"
          answer="Because they come from entirely different sources. VQE's error is statistical, from estimating an expectation value with a finite number of measurements, and averages improve as the square root of the sample size. This chapter's error is a deterministic approximation to an exact operator, and product formulas have their own convergence rate, set by the size of the commutator terms being dropped at each order."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-higherorder') && (
      <Part
        id="part-higherorder"
        index={8}
        eyebrow="Precision and cost"
        title="A better formula, honestly priced"
        lede="First order is not the only option. A symmetric formula does better per step, and the honest comparison has to include what each step now costs."
      >
        <Split lean>
        <Prose>
          <p>
            The second-order, symmetric Trotter formula splits the first term
            across the front and back of every repeated step:
          </p>
          <MathText value="e^{-i(A+B)t} \;\approx\; \Big(e^{-iAt/2m}\, e^{-iBt/m}\, e^{-iAt/2m}\Big)^{m}" display />
          <p>
            That extra symmetry cancels the leading error term of the first
            order formula, so at the same step count its error is
            substantially smaller. It is not free: this formula needs three
            exponentials per step instead of two, about one and a half times
            the gates.
          </p>
          <p>
            The comparison that matters on hardware is not "same step count",
            it is "same gate budget", because gates are the resource being
            spent. At matched depth rather than matched step count, second
            order still wins, by a smaller margin than the naive comparison
            suggests.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            Second-order Trotterization converges faster per step and costs
            more gates per step. Compared at equal circuit depth rather than
            equal step count, it is still an improvement, though a smaller one
            than a same-step-count comparison implies.
          </Takeaway>

          <Trap
            claim="A higher-order formula is always the better choice."
            truth="It buys faster convergence at a real gate cost. For a loose accuracy target, the extra gates per step of a higher-order formula can cost more circuit depth than a first-order formula run with a few more steps needs. Which one wins depends on the target, not on the order alone."
          />
        </Rail>
        </Split>

        <Figure
          id="higherorder"
          label="First order against second order, two ways"
          wide
          caption="Toggle between matching step count and matching gate budget. The first flatters second order by hiding its extra gate per step. The second is the comparison a real circuit designer has to make."
        >
          <HamHigherOrder />
        </Figure>

        <SelfCheck
          question="Why does splitting the A term across the front and back of the step, rather than just reordering A and B, change the error at all?"
          answer="Because the symmetric ordering makes the formula its own inverse under time reversal, which cancels the error terms that are odd in the step size. An asymmetric ordering such as A then B, even repeated many times, does not have that cancellation and keeps the same order of error as the plain first-order formula."
        />
      </Part>
      )}

      {/* 09 */}
      {show('part-applications') && (
      <Part
        id="part-applications"
        index={9}
        eyebrow="In practice"
        title="Where this actually runs, and where it does not yet"
        lede="A different question from the one VQE answers, run on the same kind of hardware and limited by the same thing, circuit depth."
      >
        <Split lean>
        <Prose>
          <p>
            The natural targets are systems whose dynamics are hard to predict
            classically: spin chains such as the transverse-field Ising and
            Heisenberg models, small molecules evolving after a laser pulse,
            and toy lattice field theories used to test the method itself
            before it is pointed at anything larger.
          </p>
          <p>
            Both this chapter and VQE start from the same kind of object, a
            Hamiltonian written as Pauli terms. VQE searches for one number,
            the lowest energy the Hamiltonian can have, using a parameterised
            circuit and a classical optimiser.
          </p>
          <p>
            This chapter tracks a full quantum state as it changes in time,
            with no optimisation loop at all. A Trotter circuit is fixed once
            the Hamiltonian, the time and the step count are chosen, and then
            it is simply run.
          </p>
          <p>
            The practical limit is different too. For VQE it was measurement
            shots. Here it is circuit depth: a useful simulation needs enough
            Trotter steps, across enough Hamiltonian terms, that the qubits
            must stay coherent through hundreds or thousands of gates in a
            single run.
          </p>
          <p>
            Coherence time is exactly the resource current hardware is
            shortest on. That is why demonstrations to date run small
            Hamiltonians for short simulated times, rather than anything close
            to a real molecule's full dynamics.
          </p>
        </Prose>

        <Rail>
          <RealWorld title="What a demonstration actually looks like today">
            <p>
              Published experiments simulate a handful of spins for a short
              simulated time, often on a ring or chain where every Hamiltonian
              term touches only neighbouring qubits, which keeps the CNOT
              staircases of part 04 short. The result is compared against an
              exact classical calculation, since the system is still small
              enough for one. The interesting claims start once a system is
              reached that a classical computer can no longer check.
            </p>
          </RealWorld>

          <Trap
            claim="Hamiltonian simulation has already demonstrated a practical quantum advantage."
            truth="Demonstrations so far are on systems small enough to check against an exact classical calculation, which is also what makes them convincing as demonstrations. The systems large enough to be out of classical reach are exactly the ones current circuit depth cannot yet run."
          />

          <Takeaway>
            Hamiltonian simulation and VQE share a Hamiltonian and a Pauli
            decomposition and answer different questions: a moving state
            against a single ground energy. Both are limited by hardware today,
            one by circuit depth, the other by shot count.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="Name one way VQE and Hamiltonian simulation are alike and one way they are fundamentally different."
          answer="Alike: both start by writing a Hamiltonian as a weighted sum of Pauli terms. Different: VQE repeatedly measures a parameterised circuit and adjusts it with a classical optimiser to find one number, the ground energy. This chapter fixes a Trotter circuit from the Hamiltonian and the desired time and runs it once, with no optimisation loop, to produce a state rather than a number."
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
        lede="A recap of the chapter in one table. Each row is something the chapter said about simulating a Hamiltonian, next to the identity, construction or measured number that supports it."
      >
        <Split>
        <Figure
          id="catalogue"
          label="The chapter's claims, and their support"
          wide
          caption="One row per claim, in the order the chapter made them. The first four rows are exact: an identity or a construction, with no approximation. The approximation enters in the fifth row, and the last four rows say what it costs to control."
        >
          <VariationalRecap rows={RECAP} />
        </Figure>

        <Rail>
          <Takeaway>
            A circuit for U(t) = e^(-iHt) is built by splitting H into Pauli
            terms, exponentiating each one exactly, and repeating the whole
            product enough times to control the error that the split
            introduces. The error falls roughly as one over the step count for
            the first-order formula and faster for second order. Every step is
            more gates a real circuit has to survive.
          </Takeaway>

          <SelfCheck
            question="One sentence: what does a Trotterized circuit actually compute?"
            answer="An approximation to e^(-iHt)|0⟩, built from a fixed sequence of exact single-term rotations and CNOT staircases, whose accuracy is set by the step count and whose cost, in gates a real device has to run through coherently, grows directly with it."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The Pauli decomposition first met in the VQE chapter has a second use now: not a set of measurements, but a set of pieces to exponentiate and multiply. The same idea, pointed at a different question. Next in the elective is <LessonLink id="quantum_chemistry" />, which builds the Hamiltonians these circuits would simulate.</>}
        settled={[
          'State U(t) = e^{-iHt}, and say why H being Hermitian is what makes it unitary.',
          'Build the exact circuit for exponentiating one Pauli term, single-qubit or multi-qubit.',
          'Show two non-commuting terms giving the wrong evolution when multiplied without splitting into steps.',
          'Convert a target accuracy into a step count and a circuit depth, for first and second order formulas.',
          'Say honestly what a higher-order product formula costs as well as what it buys.',
        ]}
        deferred={[
          {
            k: 'QAOA',
            v: <>A different use of the same product-formula idea, alternating a problem Hamiltonian and a mixing Hamiltonian to search for a good combinatorial solution rather than to track real time evolution. <LessonLink id="qaoa" />, in the core computation course, runs exactly that alternation; reading its layers as coarse Trotter steps is the connection left to make.</>,
          },
          {
            k: 'Qubitization and LCU',
            v: 'Alternatives to Trotterization that reach a target accuracy with fewer gates by encoding H differently, at the cost of extra ancilla qubits. Where the error-corrected era is expected to move once depth stops being the binding constraint.',
          },
          {
            k: 'Phase estimation on H',
            v: <><LessonLink id="phase_estimation" /> built the machinery. Running it on this chapter's {'e^{-iHt}'} reads off an eigenvalue of H directly, which is a second route to a ground state energy, exact rather than variational, and far more expensive in circuit depth than VQE.</>,
          },
          {
            k: 'Mapping a molecule to qubits',
            v: 'Where a real chemistry Hamiltonian\'s Pauli terms actually come from: the Jordan-Wigner or Bravyi-Kitaev transform, the same one the VQE chapter gestures at.',
          },
          {
            k: 'Systems that are not isolated',
            v: <>Every H here is closed. A system coupled to its surroundings follows a master equation instead (<LessonLink id="open_quantum_systems" />, <LessonLink id="master_equation" />), and simulating that on a quantum computer needs methods beyond product formulas.</>,
          },
          {
            k: 'Further reading',
            v: 'Lloyd, "Universal quantum simulators", Science 273, 1073 (1996); Nielsen and Chuang, section 4.7; Childs et al., "Theory of Trotter error with commutator scaling", Physical Review X 11, 011020 (2021).',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

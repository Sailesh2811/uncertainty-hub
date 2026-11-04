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
import EigenPhase from './figures/EigenPhase.jsx'
import InvisiblePhase from './figures/InvisiblePhase.jsx'
import KickbackOne from './figures/KickbackOne.jsx'
import PowerLadder from './figures/PowerLadder.jsx'
import QpeCircuit from './figures/QpeCircuit.jsx'
import DecodeStep from './figures/DecodeStep.jsx'
import PhaseGrid from './figures/PhaseGrid.jsx'
import LeakProfile from './figures/LeakProfile.jsx'
import CostLadder from './figures/CostLadder.jsx'
import FourierRecap from './figures/FourierRecap.jsx'
import './chapters.css'

/**
 * Quantum Phase Estimation, the sixth intermediate chapter.
 *
 * Chapter 10 built the Fourier transform and ended by saying it is used to
 * turn hidden structure into a measurable position. This chapter is that
 * sentence made concrete, and it is also the first algorithm in the course
 * whose value is not a speedup over a classical method. There is no classical
 * method: the input is a unitary you can run and a state you can hold, and no
 * classical algorithm is even given those.
 *
 * The order is chosen around one obstacle. The eigenvalue of a unitary is a
 * phase on its eigenvector, and a phase on a state is exactly the thing the
 * Born rule destroys. So the reader has to meet the obstacle before the
 * machinery, or the machinery looks arbitrary.
 *
 *  - Part 01 says what phi is, on gates the reader already knows. Z, S and T
 *    are eigenvalue problems they have been solving since chapter 2.
 *  - Part 02 is the obstacle, watched rather than asserted. Apply U to its
 *    eigenvector as often as you like and the measurement never changes.
 *  - Part 03 is the whole algorithm at n = 1, which is small enough to hold in
 *    the head and already contains every idea in the full circuit.
 *  - Part 04 is the only genuinely new construction: the powers are powers of
 *    two, because doubling an angle shifts a binary fraction one place.
 *  - Part 06 is the moment chapter 10 pays for itself. The counting register
 *    after the kickbacks *is* the QFT of the answer, so nothing has to be
 *    invented for the readout.
 *  - Parts 07 and 08 are about the case the textbook picture hides, which is
 *    that phi is almost never exactly representable.
 *  - Part 09 is the cost, stated honestly. The precision is exponential in n
 *    and so is the work.
 *
 * Every figure runs on lib/quantum/phaseEstimation.js through figures/qpe.js,
 * which is the module the lab at the foot of the last page also runs. The
 * chapter and the lab therefore cannot drift apart, and the chapter test
 * checks that module against the analytic distribution rather than against
 * itself.
 *
 * Voice: as the rest of the course. Short sentences, plain words, and no em
 * dashes anywhere a reader sees.
 */

/* The figure order, which is where figure numbers come from. Keep it in step
   with the JSX below. */
const FIGURES = [
  'eigen', 'invisible', 'kickback', 'powers', 'circuit',
  'decode', 'spike', 'leak', 'cost', 'catalogue',
]

const RECORD = [
  { k: 'Assumes', v: <>Course 1, <LessonLink id="multi_qubit_system" />, <LessonLink id="deutsch_jozsa" /> for phase kickback, and <LessonLink id="qft" />: phase, controlled gates, and the Fourier transform in its product form.</> },
  { k: 'Figures', v: '10, all live, eight of them run on the sandbox engine' },
  { k: 'Practice', v: 'Three worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

/* The closing recap, one row per part: what the part claimed and what that
   claim rests on. Plain strings, because the recap is read as sentences. */
const RECAP = [
  { part: 1, claim: 'An eigenvalue of a unitary is e to the 2 pi i phi, one number phi between 0 and 1, measured in turns.', basis: 'U|u⟩ = λ|u⟩ defines the eigenvalue, and a unitary preserves length, so λ has magnitude 1.' },
  { part: 2, claim: 'Applying U to its eigenvector and measuring never reveals phi.', basis: 'The factor multiplies the whole state, so it is a global phase, and the Born rule squares magnitudes.' },
  { part: 3, claim: 'Controlled-U with the control in |+⟩ writes e to the 2 pi i phi onto the control and leaves |u⟩ alone.', basis: 'Working out the |0⟩ and |1⟩ branches of the control separately. This is phase kickback.' },
  { part: 4, claim: 'Counting qubit j applies U 2ʲ times and holds one binary digit of phi.', basis: 'Uᵏ multiplies the angle by k, and doubling a binary fraction shifts it one place.' },
  { part: 5, claim: 'The circuit is prepare, spread, kick, decode, measure, and only the decode step moves a probability.', basis: 'Every gate before the inverse transform changes only phases.' },
  { part: 6, claim: 'After the kickbacks the counting register is QFT|k⟩ when phi = k / 2ⁿ, so the inverse QFT reads k.', basis: 'The kicked angles equal the product form angles from the QFT lesson, wire for wire.' },
  { part: 7, claim: 'n counting qubits can report 2ⁿ evenly spaced values, and a phi on that grid comes back with certainty.', basis: 'The register holds integers k, read as phi = k / 2ⁿ.' },
  { part: 8, claim: 'Off the grid, the reading is within one step of phi with probability at least 8 over pi squared, about 81 percent.', basis: 'The worst case is phi halfway between two grid points, where the two neighbours share the probability.' },
  { part: 9, claim: 'n digits cost 2ⁿ minus 1 applications of U, plus about n squared over two gates for the readout.', basis: 'Counting: the powers 1, 2, 4 and so on add up to 2ⁿ minus 1.' },
]

export default function PhaseEstimationChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('phase_estimation', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="phase_estimation"
        title="Quantum Phase Estimation"
        lede="You are given a unitary you can run and a state it does not change. The only thing you do not know is the phase it multiplies that state by, and that phase is precisely what no measurement can see. This chapter is the circuit that reads it anyway, and it is the engine underneath Shor's algorithm and most of quantum chemistry."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Say what phi is, and why it is the only unknown in an eigenvalue of a unitary.</li>
            <li>Explain why measuring the eigenvector directly can never reveal it.</li>
            <li>Build the circuit from one counting qubit upward, and say what each gate is for.</li>
            <li>Show that the counting register holds the Fourier transform of the answer.</li>
            <li>State the precision, the failure probability and the cost, with numbers.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-eigenphase') && (
      <Part
        id="part-eigenphase"
        index={1}
        eyebrow="The unknown"
        title="One number, on the unit circle"
        lede="The problem sounds like it belongs to a linear algebra course. It is smaller than that, and you have been solving instances of it since the gates lesson."
      >
        <Split>
        <Prose>
          <p>
            Two terms first, because the whole chapter uses them. Let U be a
            gate. An <b>eigenvector</b> of U is a state |u⟩ that U does not
            change except for a factor: U|u⟩ = λ|u⟩, for some number λ. That
            number λ is the <b>eigenvalue</b> that belongs to |u⟩.
          </p>
          <p>
            You have met examples already. Z leaves |0⟩ alone, so |0⟩ is an
            eigenvector of Z with eigenvalue 1. Z sends |1⟩ to −|1⟩, so |1⟩ is
            an eigenvector with eigenvalue −1. Most states are not eigenvectors:
            Z sends |+⟩ to |−⟩, which is a different state, not a multiple of
            |+⟩.
          </p>
          <p>
            Now use the fact that U is unitary, which every gate is. A unitary
            preserves length, so it cannot make its eigenvector longer or
            shorter. The eigenvalue
            therefore has magnitude exactly 1, and every number of magnitude 1
            is a point on the unit circle. So the eigenvalue can always be
            written as
          </p>
          <MathText
            value="U|u\rangle \;=\; e^{2\pi i \varphi}\,|u\rangle, \qquad 0 \le \varphi < 1"
            display
          />
          <p>
            One real number, phi, between 0 and 1. It is the fraction of a full
            turn that U rotates its eigenvector by. Estimating it is the whole
            problem, and the reason it deserves an algorithm is that phi can
            carry an answer you actually want, which parts 09 and 10 come back
            to.
          </p>
          <p>
            The unit here matters and this chapter uses turns rather than
            radians throughout. phi = 0.5 is half a turn, which is the Z gate.
            phi = 0.25 is a quarter turn, which is S. Reading phi in turns is
            what makes its binary digits mean something in part 04.
          </p>
        </Prose>

        <Figure
          id="eigen"
          label="Familiar gates as eigenvalue problems"
          caption="Each of these gates leaves |1⟩ exactly where it is and multiplies it by a phase, so each is already an instance of the problem. The dial is the eigenvalue. Note the last one: a third of a turn is an ordinary phase that no register of any size can write down exactly."
        >
          <EigenPhase />
        </Figure>
        </Split>

        <Row>
        <Takeaway>
          A unitary cannot stretch its eigenvector, so its eigenvalue is a point
          on the unit circle and one number describes it. That number, measured
          in turns, is phi.
        </Takeaway>

        <Trap
          claim="Phase estimation finds the eigenvalues of a matrix."
          truth="It finds the phase of a unitary. A general matrix is not unitary and has no phase to read. Turning a physical problem into a unitary is a separate job, usually done by simulating time evolution, and it is often the harder half."
        />
        </Row>

        <SelfCheck
          question="The T gate multiplies |1⟩ by e to the i pi / 4. What is phi in turns, and how many counting qubits read it exactly?"
          answer="A full turn is 2 pi, so pi over 4 is one eighth of a turn and phi = 0.125. In binary that is 0.001, which needs three digits, so three counting qubits report it with certainty."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-invisible') && (
      <Part
        id="part-invisible"
        index={2}
        eyebrow="The obstacle"
        title="Looking at the phase shows nothing"
        lede="Before building anything, watch the obvious approach fail. It fails for a reason that is worth naming precisely, because the fix is aimed straight at it."
      >
        <Split lean>
        <Prose>
          <p>
            Here is the direct idea. You hold the eigenvector. Apply U to it.
            Measure. Something about phi should show up.
          </p>
          <p>
            Nothing does. After U the state is e to the 2 pi i phi times |u⟩, and the
            Born rule squares magnitudes. The factor in front has magnitude 1,
            so every probability is exactly what it was before. Apply U a
            thousand times and the state has turned a thousand times and the
            statistics have not moved at all.
          </p>
          <p>
            This is the definition of a <b>global phase</b>: a factor multiplying
            the whole state, which no measurement of any kind can detect.
            <LessonLink id="qubits_states" /> made that point about a single qubit. Here it is the thing
            standing between you and the answer.
          </p>
          <p>
            The fix follows from the word global. A phase is undetectable when
            it multiplies everything. It is very detectable when it multiplies
            one branch of a superposition and not the other, because then the
            two branches interfere and the interference shows up in
            probabilities.
          </p>
          <p>
            So do not apply U to the eigenvector. Apply it conditionally, from a
            qubit that is in a superposition of applying it and not applying it.
            The phase lands on one branch only, and it stops being global.
          </p>
        </Prose>

        <Rail>
          <Trap
            claim="Applying U many times makes the phase easier to see."
            truth="Not on its own. U applied k times gives a global phase of k times phi, and a global phase of any size is still invisible. Repetition only helps once the phase has been made relative, which is what part 04 does with it."
          />

          <Takeaway>
            A phase on the whole state is invisible. A phase on one branch of a
            superposition is measurable. The entire algorithm is the second
            sentence applied n times.
          </Takeaway>
        </Rail>
        </Split>

        <Figure
          id="invisible"
          label="Two places to point the detector"
          wide
          caption="The same phase gate and the same eigenvector, measured two ways. On the left, the eigenvector alone: 100 percent, for every phi and every number of applications. On the right, one control qubit in |+⟩ holding a controlled version of the same gate: the reading moves as soon as phi does."
        >
          <InvisiblePhase />
        </Figure>

        <SelfCheck
          question="Two states: e to the 2 pi i / 3 times |1⟩, and (|0⟩ + e to the 2 pi i / 3 times |1⟩) / root 2. Which one has a phase you can measure?"
          answer="The second. In the first the phase multiplies the only term present, so it is global and no measurement sees it. In the second it sits between two terms, so a Hadamard turns it into a probability difference between 0 and 1."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-kickback') && (
      <Part
        id="part-kickback"
        index={3}
        eyebrow="The mechanism"
        title="Borrowing the phase onto a counting qubit"
        lede="One extra qubit, three gates, and a complete working algorithm. Everything after this part is the same idea repeated with different exponents."
      >
        <Split>
        <Prose>
          <p>
            Take one qubit, call it the counting qubit, and put it in |+⟩ with a
            Hadamard. Take the eigenvector |u⟩ in a second register. Now apply
            controlled-U, with the counting qubit as the control.
          </p>
          <p>
            Work out what happens branch by branch. On the |0⟩ branch of the
            control, U does not run, so the state is |0⟩|u⟩. On the |1⟩ branch
            U does run, and because |u⟩ is an eigenvector it comes back as
            e to the 2 pi i phi times |u⟩. Adding the branches:
          </p>
          <MathText
            value="\tfrac{1}{\sqrt 2}\big(|0\rangle + |1\rangle\big)|u\rangle \;\longrightarrow\; \tfrac{1}{\sqrt 2}\big(|0\rangle + e^{2\pi i \varphi}|1\rangle\big)|u\rangle"
            display
          />
          <p>
            Look carefully at where the phase ended up. It multiplies the |1⟩
            branch of the <b>control</b>, and the second register is exactly
            what it was. The phase was written onto the qubit that did not have
            it, by a gate that acts on the qubit that did. This is called{' '}
            <b>phase kickback</b>, and it is the same trick <LessonLink id="deutsch_jozsa">the Deutsch-Jozsa lesson</LessonLink> used,
            with a phase in place of a sign.
          </p>
          <p>
            Two consequences are worth stating on their own. The eigenvector is
            not consumed, so one copy can serve every counting qubit you add.
            And the counting qubit is still on the equator of its Bloch sphere,
            so measuring it now still gives fifty fifty. A closing Hadamard is
            what turns the angle into a probability.
          </p>
        </Prose>

        <Figure
          id="kickback"
          label="The whole algorithm, at one counting qubit"
          caption="Drag phi. The dial is the angle the kickback wrote onto the control, read from the simulator's own reduced state. The bars are what the closing Hadamard turns that angle into. At phi = 0.25 the bars are level, which is one counting qubit telling you honestly that it cannot decide."
        >
          <KickbackOne />
        </Figure>
        </Split>

        <Worked
          title="One counting qubit on the S gate"
          question="U is the S gate, so phi = 0.25 and |1⟩ is the eigenvector. Run H, controlled-S, H on the counting qubit and work out the reading."
          steps={[
            {
              do: 'After the Hadamard the counting qubit is (|0⟩ + |1⟩) / root 2, and the second register holds |1⟩.',
              why: 'The counting qubit has to be in a superposition or there is no second branch for the phase to be relative to.',
            },
            {
              do: 'Controlled-S writes e to the 2 pi i / 4, which is i, on the |1⟩ branch, giving (|0⟩ + i|1⟩) / root 2.',
              why: 'The eigenvector is unchanged, which is what makes it reusable.',
            },
            {
              do: 'The closing Hadamard sends that to (1 + i)/2 |0⟩ + (1 - i)/2 |1⟩, so both outcomes have probability one half.',
              why: 'Squaring: |1 + i|² / 4 = 2/4. The two outcomes are equally likely.',
            },
          ]}
          answer="A coin toss, which is the correct answer. phi = 0.25 sits exactly halfway between the only two values one counting qubit can hold, 0 and 0.5, so a single bit genuinely cannot choose. Part 04 adds the qubit that can."
        />

        <Row>
        <Takeaway>
          Controlled-U with the control in |+⟩ leaves the eigenvector alone and
          writes e to the 2 pi i phi onto the control's |1⟩ branch. That is phase
          kickback, and it is the only physics in this chapter.
        </Takeaway>

        <Trap
          claim="The controlled operation entangles the two registers."
          truth="It does not, as long as the second register really is an eigenvector. Both branches leave it in the same state |u⟩, so it factors out and the counting qubit has a state of its own. If you feed in a superposition of eigenvectors instead, the registers do become entangled, and part 10 says what the algorithm returns then."
        />
        </Row>

        <SelfCheck
          question="After the kickback the counting qubit is (|0⟩ + e to the 2 pi i phi times |1⟩) / root 2. Why is measuring it now useless?"
          answer="Because both amplitudes still have magnitude 1 over root 2, so both outcomes have probability one half whatever phi is. The phase is relative, which means it is measurable in principle, but only after a gate that converts angle into magnitude. That gate is the Hadamard, and on n qubits it is the inverse Fourier transform."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-powers') && (
      <Part
        id="part-powers"
        index={4}
        eyebrow="The ladder"
        title="Why the powers are powers of two"
        lede="More counting qubits should mean more precision. That only works if each one is asked a different question, and there is exactly one sensible way to arrange that."
      >
        <Split lean>
        <Prose>
          <p>
            Add a second counting qubit and give it the same controlled-U. Both
            qubits pick up the same angle, phi, and both report the same bit.
            You have paid for a qubit and learned nothing new.
          </p>
          <p>
            Now give counting qubit j the operation U applied 2<sup>j</sup> times. Because
            |u⟩ is an eigenvector, applying U twice multiplies by the phase
            twice, so U<sup>k</sup> writes an angle of k times phi. Counting qubit j
            therefore ends at angle 2<sup>j</sup> times phi, wrapped back into one turn.
          </p>
          <MathText
            value="U^{2^j}|u\rangle = e^{2\pi i\, 2^j \varphi}|u\rangle \qquad\Longrightarrow\qquad \text{qubit } j \text{ holds } 2^j\varphi \bmod 1"
            display
          />
          <p>
            Doubling a number is a shift of one place in binary, and wrapping
            back into one turn throws away everything to the left of the point.
            So qubit j is looking at phi with its first j digits shifted out of
            view. Between them the wires hold the binary digits of phi, one
            digit each.
          </p>
          <p>
            Note which wire holds which digit, because most readers guess it
            the wrong way round. The wire that applies U once holds the whole
            of phi, to every digit the register can carry. The wire that applies
            it 2<sup>n−1</sup> times has had all but the last digit shifted away, so it
            holds only that digit. The swaps at the end of the inverse transform
            are what turn this into a register that reads as an ordinary binary
            number.
          </p>
          <p>
            That is the construction, and it explains the exponents. They are
            powers of two because binary is base two, and for no other reason.
          </p>
        </Prose>

        <Rail>
          <Trap
            claim="The counting register now holds the answer, so measure it."
            truth="Every one of those digits is stored as an angle, and every counting qubit is still exactly fifty fifty. Measuring here returns n random bits. Part 06 is the step that converts the angles into a number."
          />

          <Takeaway>
            Counting qubit j applies U 2ʲ times, so it holds 2ʲ times phi. In
            binary that is phi shifted j places, so each wire carries one digit of
            the answer.
          </Takeaway>
        </Rail>
        </Split>

        <Figure
          id="powers"
          label="One wire per binary digit"
          wide
          caption="Each row is a counting qubit: how many times U runs on it, the angle it ended at, and which digits of phi that angle carries. The angles are read from the simulator, not from the formula. Note the direction. The wire that applies U once holds the whole of phi, and the wire that applies it most often holds only the last digit." 
        >
          <PowerLadder />
        </Figure>

        <SelfCheck
          question="phi = 0.375, which is 0.011 in binary. What angle does each of three counting qubits hold?"
          answer="q0 applies U once and holds 0.375 of a turn. q1 applies it twice and holds 0.75. q2 applies it four times and holds 1.5, which wraps to 0.5. Now read the leading digit of each, starting at q0: 0.375 is under a half so 0, 0.75 is over so 1, 0.5 is on the line so 1. That spells 0.011, which is phi."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-circuit') && (
      <Part
        id="part-circuit"
        index={5}
        eyebrow="The circuit"
        title="Four stages, only the last moves the bars"
        lede="Every piece is now in place. Here is the whole circuit, with a note on what each stage is for and a warning about what you will see while stepping through it."
      >
        <Split lean>
        <Prose>
          <p>The algorithm is four stages, in this order.</p>
          <p>
            <b>Prepare.</b> Put the second register in the eigenvector |u⟩. In
            these figures U is a phase gate and its eigenvector is |1⟩, so this
            is a single X. In a real application it is often the hardest step of
            the lot.
          </p>
          <p>
            <b>Spread.</b> A Hadamard on each of the n counting qubits. Every
            one of them now has a |1⟩ branch for a controlled operation to write
            a phase onto.
          </p>
          <p>
            <b>Kick.</b> For each j, a controlled-U<sup>2<sup>j</sup></sup> with counting qubit j
            as the control. This is part 04, and after it the register holds phi
            in binary, one digit per wire, as angles.
          </p>
          <p>
            <b>Decode.</b> The inverse Fourier transform on the counting
            register. This is the step that turns the angles into a number, and
            part 06 is about why it is the right thing to use.
          </p>
          <p>
            Then measure the counting register and read it as a binary integer.
            The result k means phi is about k over 2<sup>n</sup>.
          </p>
          <p>
            Step through the figure and watch the bar chart. It stays perfectly
            level through the spread and through every kickback, because
            nothing in those stages changes any probability. All the visible
            action is in the last few gates. That is not a quirk of the drawing,
            it is what "the information is in the phases" looks like.
          </p>
        </Prose>

        <Rail>
          <Trap
            claim="The measurement collapses the answer out of a superposition of possibilities."
            truth="By the time you measure, an exactly representable phi leaves the register in a single basis state with probability 1. There is nothing left to collapse. The interference in the inverse transform has already done the work, and measurement only reads the result."
          />

          <Takeaway>
            Prepare, spread, kick, decode, measure. The first three stages leave
            every outcome equally likely, and the whole answer appears inside the
            inverse transform.
          </Takeaway>
        </Rail>
        </Split>

        <Figure
          id="circuit"
          label="The circuit, one gate at a time"
          wide
          bleed
          caption="Three counting qubits and one eigenstate qubit. The gates come from the same module the lab at the end of this chapter runs, and the bars are a simulation of the circuit up to the gate you have reached. Watch the histogram stay flat for eleven gates and then collapse in the last three."
        >
          <QpeCircuit />
        </Figure>

        <SelfCheck
          question="You run the circuit with the eigenstate register in |0⟩ instead of |1⟩, using the phase gate as U. What comes out?"
          answer="|0⟩ is also an eigenvector of a phase gate, with eigenvalue 1, so phi is 0. Every kickback writes an angle of zero, the inverse transform returns the register to all zeros, and the reading is 0 with certainty. The algorithm is correct, it just answered a question about a different eigenvector."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-decode') && (
      <Part
        id="part-decode"
        index={6}
        eyebrow="The readout"
        title="The register is already a Fourier transform"
        lede="The inverse QFT is not a clever choice at the end of the circuit. It is the only possible choice, and the reason is a line from the QFT lesson."
      >
        <Split>
        <Prose>
          <p>
            <LessonLink id="qft" /> showed that the Fourier transform of a number k on n
            qubits is a product state, with no entanglement anywhere in it, and
            that qubit q of that product sits at angle k over 2<sup>n−q</sup>.
          </p>
          <p>
            Now write down what the kickbacks produced. Counting qubit q sits at
            angle 2<sup>q</sup> times phi. Suppose phi is exactly k over 2<sup>n</sup>. Then
          </p>
          <MathText
            value="2^{q}\varphi \;=\; \frac{2^{q}k}{2^{n}} \;=\; \frac{k}{2^{\,n-q}}"
            display
          />
          <p>
            which is the same angle, on every wire. The counting register is not
            merely similar to the Fourier transform of the answer. It is that
            state exactly.
          </p>
          <p>
            So the readout problem was solved before this chapter started. A
            transform is undone by its inverse, the QFT lesson built the transform
            out of Hadamards and controlled rotations, and reversing that
            circuit with negated angles gives the inverse. Apply it and the
            register holds the plain binary number k.
          </p>
          <p>
            This is the cleanest way to see what phase estimation is. The
            kickback ladder is an encoder that writes phi in the Fourier basis.
            The inverse transform is the decoder. The Fourier transform is the
            readout half of this algorithm, and it is why the QFT lesson came first.
          </p>
        </Prose>

        <Figure
          id="decode"
          label="The same angles, from two different constructions"
          caption="Top numbers: the angles the kickbacks actually left on each wire, measured from the simulator. Bottom numbers: the angles the QFT lesson's formula says the Fourier transform of k would produce. They agree on every wire and every k. Then switch the histogram to after the inverse transform and watch it become one bar."
        >
          <DecodeStep />
        </Figure>
        </Split>

        <Worked
          title="Reading k = 3 on three qubits"
          question="phi = 3/8. Show that the kicked register is the Fourier transform of 3, and say what the inverse transform returns."
          steps={[
            {
              do: 'The kickbacks put q0 at 3/8 of a turn, q1 at 6/8, and q2 at 12/8 which wraps to 4/8.',
              why: 'Qubit q holds 2 to the q times phi, reduced into one turn.',
            },
            {
              do: 'The QFT lesson says the transform of k = 3 puts qubit q at k over 2 to the power 3 minus q, so q0 at 3/8, q1 at 3/4, q2 at 3/2 which wraps to 1/2.',
              why: 'Same three angles, written from a different starting point.',
            },
            {
              do: 'The register is therefore QFT|3⟩, and applying the inverse transform gives |3⟩ = |011⟩.',
              why: 'A unitary followed by its inverse is the identity, so nothing is approximated here.',
            },
          ]}
          answer="The measurement returns 011 with probability 1, and 3 over 8 is 0.375, which is phi exactly."
        />

        <Row>
        <Takeaway>
          After the kickbacks the counting register holds the Fourier transform
          of the answer. The inverse transform is what reads it, so the QFT is
          the decoder for this algorithm rather than a subroutine chosen for
          speed.
        </Takeaway>

        <Trap
          claim="The inverse QFT is where the quantum speedup comes from."
          truth="It is the cheap part. The inverse transform costs about n squared over two gates. The expensive part is the kickback ladder, which applies U a number of times that doubles with every counting qubit. Part 09 puts the two costs side by side."
        />
        </Row>

        <SelfCheck
          question="Why is an inverse transform needed rather than a forward one?"
          answer="Because the register is already in the transformed picture. The kickbacks encoded phi as a set of phases, which is what a forward transform produces from a number. Going back to a number means undoing that, and undoing a unitary is applying its inverse. A forward transform would move the register further away from a readable answer."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-grid') && (
      <Part
        id="part-grid"
        index={7}
        eyebrow="Precision"
        title="The grid the register can hold"
        lede="The textbook example always uses a phase that fits exactly. Almost no phase does, so it is worth being clear about what fitting means before looking at what happens when it does not."
      >
        <Split lean>
        <Prose>
          <p>
            An n qubit register has 2<sup>n</sup> possible readings and nothing in
            between. Reading k means phi is about k over 2<sup>n</sup>, so the algorithm
            can only ever report one of 2<sup>n</sup> evenly spaced values. Call them the
            grid.
          </p>
          <p>
            When phi sits exactly on a grid point the algorithm is exact.
            Every amplitude except the right one cancels completely in the
            inverse transform, and the measurement returns the correct k with
            probability 1. That is the case in every worked example, including
            the one in part 06.
          </p>
          <p>
            When phi sits between two grid points nothing cancels perfectly.
            The nearest value keeps most of the probability, its neighbour picks
            up a good deal of the rest, and a long thin tail spreads over every
            other outcome. The answer is still almost always the nearest grid
            point, and it is no longer certain.
          </p>
          <p>
            Adding one counting qubit doubles the number of grid points and
            halves the spacing. That is the sense in which precision is
            exponential in the register size, and it is worth saying carefully:
            each qubit adds one binary digit of phi, and the resolution is 1
            over 2<sup>n</sup> by construction rather than by any cleverness.
          </p>
        </Prose>

        <Rail>
          <Trap
            claim="More counting qubits make the answer more likely to be right."
            truth="They make it more precise, which is a different thing. Doubling the grid also moves the grid, so a phase that was awkwardly placed can stay awkwardly placed. Part 08 is about the qubits you add for confidence rather than for digits."
          />

          <Takeaway>
            n counting qubits give a grid of 2ⁿ evenly spaced values. Phases on
            the grid come back with certainty, and phases between grid points come
            back as the nearest grid value, most of the time.
          </Takeaway>
        </Rail>
        </Split>

        <Figure
          id="spike"
          label="On a tick, and between two ticks"
          wide
          caption="The ruler shows every value the register can report. Drag phi onto a tick and the histogram is a single bar at 100 percent. Drag it off and the bar shortens while its neighbour grows. The worst place to sit is exactly halfway between two ticks."
        >
          <PhaseGrid />
        </Figure>

        <SelfCheck
          question="U is the T gate, so phi = 0.125. How many counting qubits are needed for a certain answer, and what does the register read?"
          answer="0.125 is 0.001 in binary, so three digits are enough and three counting qubits give a certain answer. The register reads 001, which is 1, and 1 over 8 is 0.125."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-leak') && (
      <Part
        id="part-leak"
        index={8}
        eyebrow="Confidence"
        title="What happens when phi does not fit"
        lede="The realistic case, with the number that makes the algorithm usable anyway. It is not the number most people remember."
      >
        <Split>
        <Prose>
          <p>
            Take the worst possible position: phi exactly halfway between two
            grid points. Both neighbours are equally good estimates and the
            circuit has no reason to prefer either. The chance of getting one
            specific one never falls below 4 over pi squared, which is about
            40.5 percent. Small registers sit a little above that floor, and
            large ones sit on it.
          </p>
          <p>
            That sounds like a broken algorithm and it is not, because in this
            situation both neighbours are correct answers. The number that
            matters is the chance of landing on either of them, and that never
            falls below 8 over pi squared, about 81 percent, for any phi and any
            n at all.
          </p>
          <p>
            So the guarantee is: the register reports a value within one grid
            step of phi, with probability at least 81 percent. The remaining 19
            percent is spread across a tail that falls off quickly, so a badly
            wrong answer is possible and rare.
          </p>
          <p>
            There are two ways to buy more confidence. Run the circuit several
            times and take the outcome that appears most often, which costs
            repetitions. Or add counting qubits beyond the digits you actually
            want, which narrows the peak and pulls probability off the tail. The
            standard result is that
          </p>
          <MathText
            value="t \;=\; n + \left\lceil \log_2\!\left(2 + \frac{1}{2\epsilon}\right)\right\rceil"
            display
          />
          <p>
            counting qubits give n good digits with failure probability at most
            epsilon. The extra term is small: three or four qubits buys a
            failure probability of a few percent, whatever n is.
          </p>
        </Prose>

        <Figure
          id="leak"
          label="The guarantee, swept across a grid cell"
          caption="Horizontal axis: where phi sits between two ticks. Lower curve: the chance of reading the single nearest value, bottoming out just above 4 over pi squared. Upper curve: the chance of reading either neighbour, which never goes below 8 over pi squared. Change n and the curves do not move, which is the content of the guarantee."
        >
          <LeakProfile />
        </Figure>
        </Split>

        <Worked
          title="Estimating a third of a turn"
          question="phi = 1/3, which is 0.0101010101... in binary and fits no register. With three counting qubits, what should you expect?"
          steps={[
            {
              do: 'The grid is eighths. 1/3 is 0.3333, which sits between 2/8 = 0.25 and 3/8 = 0.375, nearer to 3/8.',
              why: 'The nearest grid point is the answer the algorithm is trying to report.',
            },
            {
              do: 'The register reads 011 about 69 percent of the time and 010 about 17 percent, with the rest spread thinly.',
              why: 'Two candidates share most of the probability whenever phi falls between ticks.',
            },
            {
              do: 'Together those two are about 86 percent, comfortably above the 8 over pi squared floor.',
              why: 'The floor is a worst case over all phi. This phi is not at the worst place, which is why the pair does better than 81 percent.',
            },
          ]}
          answer="You learn that phi is between 0.25 and 0.375, which is true and is all three digits can say. To do better, add counting qubits: at six the grid is sixty fourths and the reading pins phi to about 0.016."
        />

        <Row>
        <Takeaway>
          The register lands within one grid step of phi with probability at
          least 81 percent, for every phi. Extra counting qubits or extra runs
          push that as close to certain as you want.
        </Takeaway>

        <Trap
          claim="A 40 percent success rate makes the algorithm unreliable."
          truth="That figure is the chance of one specific neighbour at the single worst position for phi, where both neighbours are equally correct. The useful figure is 81 percent for either, and it is a floor rather than a typical value."
        />
        </Row>

        <SelfCheck
          question="You want 8 good bits of phi with at most a 5 percent chance of failure. Roughly how many counting qubits?"
          answer="Eight for the digits, plus the ceiling of log2(2 + 10), which is log2(12), so four more. Twelve counting qubits. The confidence costs four qubits regardless of how many digits you asked for, which is why the correction is usually described as a small constant."
        />
      </Part>
      )}

      {/* 09 */}
      {show('part-cost') && (
      <Part
        id="part-cost"
        index={9}
        eyebrow="The bill"
        title="What it costs, and what it needs"
        lede="The gate count you can see is the cheap half. The expensive half is inside one of the boxes, and there are three preconditions that decide whether an application is possible at all."
      >
        <Split lean>
        <Prose>
          <p>
            Count the visible gates and phase estimation looks small: n
            Hadamards, n controlled operations, and about n squared over two
            gates for the inverse transform.
          </p>
          <p>
            Now open the controlled boxes. Counting qubit j applies U 2<sup>j</sup> times,
            so the register as a whole applies U 2<sup>n</sup> minus 1 times. Every
            counting qubit doubles the total work. The precision is exponential
            in n and so is the cost, at a fixed exchange rate of one doubling
            per digit.
          </p>
          <p>
            That is only fatal when U<sup>2<sup>j</sup></sup> has to be built by repeating U. When
            the power has a short circuit of its own, the doubling is free. That
            is exactly the case in Shor's algorithm, where U is multiplication
            modulo N and U<sup>2<sup>j</sup></sup> is multiplication by a constant that ordinary
            classical arithmetic works out before the circuit is written.
          </p>
          <p>Three preconditions decide whether an application is possible.</p>
          <p>
            <b>U as a circuit.</b> You need to be able to run the unitary. A
            physical problem stated as a Hamiltonian has to be turned into one
            first, by simulating its evolution, which is a whole separate
            construction.
          </p>
          <p>
            <b>Cheap powers.</b> You need U<sup>2<sup>j</sup></sup> without paying 2<sup>j</sup> times over,
            or the depth kills you before the precision arrives.
          </p>
          <p>
            <b>A state that overlaps the eigenvector.</b> You do not need the
            exact eigenvector. Feed in a superposition of several and the
            algorithm still works: it returns one of their phases, chosen at
            random with probability equal to that eigenvector's weight in your
            state. So a decent guess is enough, and a poor guess means many
            repetitions.
          </p>
          <p>
            The third one is where quantum chemistry gets stuck. Preparing a
            state with good overlap on the ground state of a molecule is hard,
            which is the reason the variational methods of Course 5, starting with <LessonLink id="vqe" />, exist
            at all.
          </p>
        </Prose>

        <Rail>
          <RealWorld title="Where it is actually used">
            <p>
              Shor's algorithm is phase estimation on modular multiplication, and
              the phase it reads gives the period that factors the number. Quantum
              chemistry uses it to read the energy of a molecule, since the energy
              appears as the phase of the time evolution operator. Amplitude
              estimation, which underlies the quadratic speedups claimed for
              Monte Carlo methods, is phase estimation on the Grover operator from{' '}
              <LessonLink id="grovers_algorithm" />. All three are the same circuit with a different U.
            </p>
          </RealWorld>
        </Rail>
        </Split>

        <Figure
          id="cost"
          label="Two columns, one of them exponential"
          wide
          caption="Applications of U against gates in the readout, as the counting register grows. At ten counting qubits the readout is about sixty gates and the kickbacks are over a thousand applications of U, each of which is a circuit in its own right."
        >
          <CostLadder />
        </Figure>

        <Row>
        <Takeaway>
          The readout costs about n squared over two gates. The kickbacks cost
          2ⁿ minus 1 applications of U, so depth rather than width is what
          limits precision on real hardware.
        </Takeaway>

        <Trap
          claim="Phase estimation is exponentially faster than the classical method."
          truth="There is no classical method to compare with. The input is a unitary you can run and a state you can hold, which a classical algorithm is never given. What is true is that the number of applications of U is 2ⁿ for n digits, and that this is optimal."
        />
        </Row>

        <SelfCheck
          question="You add three counting qubits for confidence, as part 08 suggested. What does that cost in applications of U?"
          answer="Eight times as many, because each qubit doubles the total. Confidence is cheap in qubits and expensive in depth, which is why running the shorter circuit several times is often the better trade on hardware available today."
        />
      </Part>
      )}

      {/* 10 */}
      {show('part-traps') && (
      <Part
        id="part-traps"
        index={10}
        eyebrow="Recap"
        title="The chapter on one page"
        lede="Each claim the chapter made, with what it rests on and the part that shows it."
      >
        <Split>
        <Figure
          id="catalogue"
          label="Nine claims, and what each rests on"
          wide
          caption="One row per part. The first line is the claim. The second line is the reason it holds: a definition, an identity or a count you can check in that part's figure."
        >
          <FourierRecap rows={RECAP} />
        </Figure>

        <Rail>
          <Takeaway>
            Phase estimation reads phi in U|u⟩ = e to the 2 pi i phi times |u⟩ to n binary
            digits, using n counting qubits, 2ⁿ minus 1 applications of U, and an
            inverse Fourier transform to decode. It needs U as a circuit, cheap
            powers of U, and a state overlapping the eigenvector. It is the
            machine underneath Shor, amplitude estimation and quantum chemistry
            energies.
          </Takeaway>

          <SelfCheck
            question="One sentence: what does phase estimation do that nothing before it could?"
            answer="It moves a phase, which no measurement can see, into a register of ordinary bits that a single measurement can read. Everything else in the circuit is arrangements for that one conversion."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>You now have the algorithm that most of the famous ones are built out of. What follows splits two ways: the methods that use it, starting with the next lesson, <LessonLink id="shors_algorithm" />, and the methods invented because today&apos;s hardware cannot run it.</>}
        settled={[
          'Say what phi is and why it is the only unknown in a unitary eigenvalue.',
          'Explain why a global phase is invisible and a relative one is not.',
          'Build the circuit from one counting qubit up, and name what each stage does.',
          'Show that the kicked register is the Fourier transform of the answer.',
          'Quote the resolution, the 81 percent guarantee and the cost in applications of U.',
        ]}
        deferred={[
          {
            k: 'Variational methods',
            v: <><LessonLink id="vqe" />, which opens Course 5. VQE estimates the same molecular energies without phase estimation, precisely because the circuit depth here is beyond current hardware.</>,
          },
          {
            k: 'Shor\'s algorithm',
            v: <>The next lesson, <LessonLink id="shors_algorithm" />. It is phase estimation on modular multiplication, and the eigenphase it reads is the period that factors the number.</>,
          },
          {
            k: 'Amplitude estimation',
            v: 'Phase estimation applied to the Grover operator. It counts solutions, and it is the source of the quadratic speedup claimed for quantum Monte Carlo.',
          },
          {
            k: 'Iterative phase estimation',
            v: 'The same answer from a single counting qubit, measured and reused n times with classical feedback. Far shallower, and the version most likely to run on hardware in the next few years.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

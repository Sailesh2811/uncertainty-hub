import { lazy, Suspense } from 'react'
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
import GateVerbs from './figures/GateVerbs.jsx'
import MatrixApply from './figures/MatrixApply.jsx'
import BitFlip from './figures/BitFlip.jsx'
import PhaseFlip from './figures/PhaseFlip.jsx'
import HadamardBuild from './figures/HadamardBuild.jsx'
import OrderMatters from './figures/OrderMatters.jsx'
import PhaseDial from './figures/PhaseDial.jsx'
import Unitarity from './figures/Unitarity.jsx'
import GateZoo from './figures/GateZoo.jsx'
import FoundationsRecap from './figures/FoundationsRecap.jsx'
import './chapters.css'
import { LoadingState } from '../ui/QubitLoader'

// The only figure here that draws a projected sphere, and the only one a
// reader on page one will never reach. Split for the same reason chapter 1
// splits its Bloch tour.
const RotationAxes = lazy(() => import('./figures/RotationAxes.jsx'))

/**
 * Single Qubit Gates, the second chapter, written to be read straight after
 * the first and never before it.
 *
 * Chapter 1 ends with a reader who can write a state down and say what
 * measuring it would do. That reader knows exactly one verb, and it is the
 * destructive one. This chapter gives them the other verb, and the order it
 * does it in is chosen against the way gates are usually introduced.
 *
 * The usual order is: here is a table of seven gates, here is what each does,
 * now here is the Bloch sphere picture. That produces readers who can recite
 * X, Y, Z, H and cannot apply any of them to a state that is not |0>. So:
 *
 *  - The matrix product comes second, before any named gate at all, because a
 *    reader who cannot do the multiplication is memorising rather than
 *    computing, and every later part is checkable by hand once they can.
 *  - X and Z come next, and they are taught through the inputs on which they
 *    do the surprising thing. X is introduced on |+>, where it does nothing.
 *    Z is introduced through the measurement that cannot see it. Introducing
 *    them on |0>, where both behave like something classical, is what plants
 *    the misconceptions the chapter would then have to spend a part removing.
 *  - Rotations arrive in part 07, late, for the reason chapter 1 put the
 *    Bloch sphere after phase: the picture is a reward for having done the
 *    algebra, and handed over first it becomes a substitute for it.
 *  - Unitarity is second to last. It is the only genuinely abstract claim in
 *    the chapter, and by the time it lands the reader has already watched H
 *    undo itself and watched a measurement fail to be undone, so it reads as
 *    a name for something they saw rather than as an axiom.
 *
 * Voice: as chapter 1. Short sentences, plain words, and no em dashes in
 * anything a reader sees.
 */

/* The figure order, which is where figure numbers come from. Keep it in step
   with the JSX below. */
const FIGURES = [
  'verbs', 'matrix', 'xgate', 'zgate', 'hadamard', 'order', 'rotate', 'dials',
  'unitary', 'zoo',
]

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="qubits_states" />: amplitudes, the Born rule, phase, and the Bloch sphere.</> },
  { k: 'Figures', v: '10, all of them live' },
  { k: 'Practice', v: 'Four worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

export default function SingleGates({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('single_gates', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="single_gates"
        title="Single Qubit Gates"
        lede="Qubits and Quantum States gave you a state and one thing to do with it: measure it, which destroys it. A gate is the other thing you can do. It changes the amplitudes and nothing else. It can always be undone. Every gate on one qubit is a turn of the same sphere. We start from the multiplication and work up to the picture."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Apply any 2 by 2 gate to any state, by hand, and check your answer.</li>
            <li>Say what X, Z, H, S and T each do, and on which inputs they do nothing.</li>
            <li>Explain why a gate must be reversible, and what breaks when one is not.</li>
            <li>Read a short gate sequence as a path across the Bloch sphere.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-what') && (
      <Part
        id="part-what"
        index={1}
        eyebrow="The other verb"
        title="A gate changes a qubit without looking"
        lede="Measuring a qubit ends the story. What else can you do to a qubit that lets the story go on?"
      >
        <Split>
        <Prose>
          <p>
            <LessonLink id="qubits_states" /> left you with a qubit in some state and exactly one thing
            to do with it. Measure it, get a 0 or a 1, and watch everything
            else about the state disappear. That is a fine way to end an
            experiment and a hopeless way to compute, because you never got to
            arrange anything before the answer came out.
          </p>
          <p>
            A gate is the arranging. It takes the state that is there and
            replaces it with a different state, according to a fixed rule that
            does not depend on what the state happened to be. It does not look
            at the qubit. It does not learn anything. It does not decide
            anything. It moves the amplitudes around and steps out of the way.
          </p>
          <p>
            The property that matters most is one you can test in the figure.
            Every gate can be undone. Apply H and then H again and the state is
            not approximately back, it is back. Nothing was saved anywhere to
            make that work, because the state itself carries everything the
            reverse gate needs. Measurement is the one operation on this page
            with no such button.
          </p>
          <p>
            Try both in Fig. 1. Press H and watch the bars split to 0.50 and
            0.50. Press H again and they return to 1.00 and 0.00. Now press H,
            then Measure, and reach for Undo. It is greyed out, and no
            sequence of gates will bring the split back.
          </p>
        </Prose>

        <Figure
          id="verbs"
          label="Two verbs, one of them final"
          caption="Press the gates in any order and walk them back with Undo. Then press Measure and try Undo again. The refusal is the point: a gate rearranges what is there, and a measurement throws most of it away."
        >
          <GateVerbs />
        </Figure>
        </Split>

        <Row>
        <RealWorld title="What a gate is made of">
          <p>
            On a superconducting chip a single qubit gate is a microwave pulse,
            tens of nanoseconds long, at the frequency the qubit responds to. Its
            length and its shape decide which gate you got. On a trapped ion it
            is a laser pulse doing the same job. In both cases the gate is not
            a component the signal passes through. It is something done to the
            qubit while the qubit sits still.
          </p>
        </RealWorld>

        <Takeaway>
          A gate changes the state and learns nothing. A measurement learns
          something and destroys the state. Most algorithms are a long stretch
          of the first followed by a little of the second.
        </Takeaway>
        </Row>

        <SelfCheck
          question="A friend says a gate must look at the qubit to know what to do to it. What is wrong with that?"
          answer="A gate applies the same fixed rule to whatever comes in. That is why it can be reversed: nothing about the input was consumed in deciding what to do. If a gate did look, it would be a measurement, and the state would be gone."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-matrix') && (
      <Part
        id="part-matrix"
        index={2}
        eyebrow="The arithmetic"
        title="Applying a gate is one multiplication"
        lede="How do you work out what a gate does to a state you have never seen before? Two rows, two columns, four products. Learn this before any gate has a name and the rest of the chapter is checkable."
      >
        <Split>
        <Prose>
          <p>
            A state is two numbers stacked in a column. A gate is four numbers
            in a square. Applying the gate means one matrix times one vector,
            and the result is the new state.
          </p>
          <MathText value="|\psi'\rangle = U|\psi\rangle" display />
          <p>
            Written out, with the state as α on top and β underneath, it is two
            lines of arithmetic and nothing more:
          </p>
          <MathText
            value="\begin{pmatrix} a & b \\ c & d \end{pmatrix}\begin{pmatrix} \alpha \\ \beta \end{pmatrix} = \begin{pmatrix} a\alpha + b\beta \\ c\alpha + d\beta \end{pmatrix}"
            display
          />
          <p>
            Read the top line again, because it contains the idea that most
            beginners never quite absorb. The new α depends on the old β. A
            gate does not act on the 0 part and the 1 part separately. It mixes
            them, and that mixing is where superposition comes from and where
            interference will come from in <LessonLink id="superposition">the superposition lesson</LessonLink>.
          </p>
          <p>
            Check it in Fig. 2 before you read on. With H picked and θ at 0°,
            the input is |0⟩ and the top row reads (0.71)(1.00) + (0.71)(0.00)
            = 0.71. Now predict: when you drag θ to 180°, which row of the
            answer comes out negative? Drag it and see. Then pick X, Z and S in
            turn and watch the total at the bottom.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="matrix"
            label="The multiplication, live"
            caption="Pick a gate and tilt the input. Both rows are written out as products, so you can follow the arithmetic rather than trust it. Note the total at the bottom: it stays at 1.00 for every gate and every input, which is the first hint of part 09."
          >
            <MatrixApply />
          </Figure>

          <Takeaway>
            If you can do the two lines of arithmetic, you never have to remember
            what a gate does. You can work it out, for any input, in about ten
            seconds.
          </Takeaway>
        </Rail>
        </Split>

        <Row>
        <Worked
          title="H applied to |0⟩, all four products"
          question={<MathText value="H|0\rangle \text{ where } H = \tfrac{1}{\sqrt{2}}\begin{pmatrix} 1 & 1 \\ 1 & -1 \end{pmatrix}" display />}
          steps={[
            {
              do: 'Write the input as a column. |0⟩ means α = 1 and β = 0. Every entry of H is 1/√2 or −1/√2, and 1/√2 is about 0.71.',
              why: 'Every state is two numbers. A basis state is the case where one of them is zero, not a different kind of object.',
            },
            {
              do: 'Top row: (0.71)(1) + (0.71)(0) = 0.71.',
              why: 'The second product vanishes because β is 0. That is the only reason this case is easy.',
            },
            {
              do: 'Bottom row: (0.71)(1) + (−0.71)(0) = 0.71.',
              why: 'Same again. The minus sign in H is sitting on a term that is multiplied by zero, so it never gets a chance to matter here.',
            },
            {
              do: 'Check the total. (1/√2)² + (1/√2)² = ½ + ½ = 1.',
              why: 'Always do this. A gate that left the total at anything other than 1 would be arithmetic you got wrong, or a gate that is not allowed to exist.',
            },
          ]}
          answer={<span>0.71 |0⟩ + 0.71 |1⟩, which is the state Qubits and Quantum States called |+⟩.</span>}
        />

        <Worked
          title="The same gate on |1⟩, where the minus sign survives"
          question={<MathText value="H|1\rangle" display />}
          steps={[
            {
              do: 'Now α = 0 and β = 1, so the first product in each row is the one that vanishes.',
              why: 'The input decides which entries of the gate matter. This is why a gate cannot be summarised by what it does to |0⟩ alone.',
            },
            {
              do: 'Top row: (0.71)(0) + (0.71)(1) = 0.71.',
              why: 'The top row of H treats its two inputs identically, so this half of the answer is the same as before.',
            },
            {
              do: 'Bottom row: (0.71)(0) + (−0.71)(1) = −0.71.',
              why: 'Here the minus sign lands on a term that is not zero, and it stays in the answer.',
            },
          ]}
          answer={
            <span>
              0.71 |0⟩ − 0.71 |1⟩, which is |−⟩. Both probabilities are still
              0.50, so a measurement cannot tell this apart from H|0⟩. Part 04
              is about that gap.
            </span>
          }
        />
        </Row>

        <SelfCheck
          question="A gate has 0 in the top right entry. What does that tell you about the new α?"
          answer="That it does not depend on the old β at all. The top row is aα + 0β, so the new α is just a times the old α. Z is such a gate, and part 08 meets two more. That is why none of them can move probability from one outcome to the other."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-x') && (
      <Part
        id="part-x"
        index={3}
        eyebrow="The one that looks classical"
        title="X swaps. It only looks like a flip"
        lede="Does X always flip a qubit? It swaps two amplitudes. On |0⟩ that looks like a NOT gate, and the resemblance is a trap."
      >
        <Split>
        <Prose>
          <p>
            The X gate has 0s on the main diagonal and 1s on the other diagonal. Run the
            multiplication and the effect is easy to state: whatever was on top
            goes to the bottom, and whatever was on the bottom comes to the
            top.
          </p>
          <MathText value="X = \begin{pmatrix} 0 & 1 \\ 1 & 0 \end{pmatrix}" display />
          <p>
            Apply it to |0⟩ and you get |1⟩. Apply it to |1⟩ and you get |0⟩.
            So X is often called the quantum NOT gate, and for those two inputs
            the name is honest.
          </p>
          <p>
            Now apply it to |+⟩, where both amplitudes are 0.71. Swap them and
            you have 0.71 and 0.71 again. The state that comes out is the state
            that went in. X did its job faithfully and the qubit did not move,
            because there was nothing to exchange.
          </p>
          <p>
            This is worth slowing down for. There is no input on which X fails,
            and no input it treats specially. It swaps, every time. What
            changes is whether swapping is a change, and that depends entirely
            on the state you handed it. States a gate leaves alone are called
            its eigenstates, and |+⟩ is one of X's.
          </p>
          <p>
            Fig. 3 lets you run all three cases. Press the |0⟩ tab and then
            the |1⟩ tab, and watch the bars trade places from Before to After.
            Then go back to |+⟩ and compare the two columns line by line:
            nothing in After differs from Before.
          </p>
        </Prose>

        <Figure
          id="xgate"
          label="X on three inputs"
          caption="The first two tabs are the classical looking case. The third is the one to remember. |+⟩ goes in, |+⟩ comes out, and the probabilities were never going to move because they were equal to begin with."
        >
          <BitFlip />
        </Figure>
        </Split>

        <Row>
        <Trap
          claim="X flips the qubit, so it always changes what a measurement returns."
          truth="X exchanges the two amplitudes. Whether that changes anything depends on the input. On |0⟩ it takes P(0) from 1 to 0. On |+⟩ it changes nothing at all."
        />

        <Takeaway>
          Ask what a gate does to the amplitudes, not what it does to the
          answer. The answer is downstream, and the same gate can move it a
          lot, a little, or not at all.
        </Takeaway>
        </Row>

        <SelfCheck
          question="X is applied to a state with α = 0.6 and β = 0.8. What are P(0) and P(1) afterwards?"
          answer="Before: P(0) = 0.36 and P(1) = 0.64. X swaps the amplitudes, so afterwards α = 0.8 and β = 0.6, giving P(0) = 0.64 and P(1) = 0.36. The two probabilities traded places, which is what a swap of amplitudes does when they are not equal."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-z') && (
      <Part
        id="part-z"
        index={4}
        eyebrow="The one you cannot see"
        title="Z changes the state and never changes the odds"
        lede="Can a gate change a qubit and leave every measurement exactly as it was? Z can. Its entire effect is a minus sign, and squaring throws the sign away."
      >
        <Split>
        <Prose>
          <p>
            Z leaves the |0⟩ amplitude exactly as it is and multiplies the |1⟩
            amplitude by −1. That is all it does.
          </p>
          <MathText value="Z = \begin{pmatrix} 1 & 0 \\ 0 & -1 \end{pmatrix}" display />
          <p>
            Now apply the Born rule. P(1) is the squared size of the |1⟩
            amplitude, and squaring destroys a minus sign. So for any input at
            all, Z leaves both probabilities exactly where they were. Measure
            immediately after a Z and you cannot tell whether the gate ran.
          </p>
          <p>
            That does not make Z a gate that does nothing. <LessonLink id="qubits_states" />{' '}
            showed that a relative phase changes the state while leaving the
            0/1 probabilities alone. Z is that fact made into a gate.
          </p>
          <p>
            Start from |+⟩, and from Z|+⟩, which is |−⟩. Measured straight
            away, both read 50/50. Put one H in front of the measurement and
            the two separate completely. One reads 0 on every shot and the
            other reads 1 on every shot. The sign was there the whole time. The first
            measurement was simply not the question that could see it.
          </p>
          <p>
            Fig. 4 stages exactly this. Both panels start at 0.50 and 0.50.
            Before you press the button, predict: once one H stands in front
            of the measurement, will the two panels still match? Press it and
            the left panel goes to 1.00 for 0 while the right goes to 1.00
            for 1. This sign is what <LessonLink id="superposition" /> uses on
            purpose, to make some outcomes cancel.
          </p>
        </Prose>

        <Figure
          id="zgate"
          label="The gate that hides, until it does not"
          caption="Left is |+⟩ untouched, right is |+⟩ after Z. Measured straight away the two panels are identical at any number of shots. Press the button to put one H before the measurement, and the same two states become a certain 0 and a certain 1."
        >
          <PhaseFlip />
        </Figure>
        </Split>

        <Worked
          title="Z on a state that is not |+⟩"
          question={<MathText value="Z(0.6|0\rangle + 0.8|1\rangle)" display />}
          steps={[
            {
              do: 'Top row: (1)(0.6) + (0)(0.8) = 0.6.',
              why: 'The |0⟩ amplitude is untouched, always, by definition of the gate.',
            },
            {
              do: 'Bottom row: (0)(0.6) + (−1)(0.8) = −0.8.',
              why: 'The whole gate lives in this one entry.',
            },
            {
              do: 'Probabilities: 0.6² = 0.36 and (−0.8)² = 0.64.',
              why: 'Identical to before the gate. Squaring a negative number gives a positive one, and that is the entire reason Z is invisible to measurement.',
            },
          ]}
          answer={
            <span>
              0.6 |0⟩ − 0.8 |1⟩. A genuinely different state, with genuinely
              identical measurement statistics.
            </span>
          }
        />

        <Row>
        <Trap
          claim="Z has no effect, since it never changes any measurement result."
          truth="Z changes the state. What it does not change is the answer to one particular question, asked immediately. Ask a different question, by putting another gate first, and the difference is total."
        />

        <Takeaway>
          Two states with the same probabilities are not the same state. The
          difference is a phase. It is invisible to a 0/1 measurement made
          straight away, and a later gate can turn it into a certain answer.
        </Takeaway>
        </Row>

        <SelfCheck
          question="Z is applied twice in a row. What is the net effect?"
          answer="Nothing. The |1⟩ amplitude is multiplied by −1 and then by −1 again, which returns it. Z squared is the identity, and so is X squared."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-h') && (
      <Part
        id="part-h"
        index={5}
        eyebrow="The workhorse"
        title="H makes superposition, and takes it back"
        lede="Can one gate turn a certainty into an even split, and then turn the split back into the same certainty? H does both. It starts almost every quantum circuit, and it is the cleanest example of reversibility there is."
      >
        <Split>
        <Prose>
          <p>
            The Hadamard gate has 1/√2 (about 0.71) in three of its entries and
            −1/√2 in the fourth. The 1/√2 is there so the output is
            normalised.
          </p>
          <MathText value="H = \tfrac{1}{\sqrt{2}}\begin{pmatrix} 1 & 1 \\ 1 & -1 \end{pmatrix}" display />
          <p>
            You worked both of its actions on the basis states in part 02. H
            takes |0⟩ to |+⟩ and takes |1⟩ to |−⟩. Those two outputs have
            identical probabilities and opposite signs, which is exactly the
            distinction part 04 was about.
          </p>
          <p>
            Now the part that surprises people. Apply H to |+⟩ and you get |0⟩
            back. Apply it to |−⟩ and you get |1⟩ back. H undoes itself. The
            gate that turned a certainty into a coin flip turns the coin flip
            back into the same certainty it started from, and does it without
            consulting any record of what the certainty was.
          </p>
          <p>
            That is only possible because |+⟩ and |−⟩ are different states. If
            superposition meant the qubit was simply undecided, the two would
            be the same, and H could not send one to |0⟩ and the other to
            |1⟩.
          </p>
          <p>
            Press Apply H in Fig. 5 several times and keep count. Every odd
            count lands on the even split, |+⟩, and every even count is back at
            |0⟩ exactly. Then pick Start at |1⟩ and do it again: the odd counts
            now land on |−⟩, the same split with the opposite sign.
          </p>
        </Prose>

        <Figure
          id="hadamard"
          label="H, applied over and over"
          caption="Press Apply H and watch the state walk between a basis state and an even split. The counter keeps climbing and the state keeps returning exactly. Nothing is stored between presses, because the state is all the information the gate needs."
        >
          <HadamardBuild />
        </Figure>
        </Split>

        <Row>
        <RealWorld title="Why every circuit starts with a row of H gates">
          <p>
            Hardware hands you every qubit in |0⟩, which is a state with no
            superposition anywhere and nothing for an algorithm to work with.
            One H on each qubit is the standard opening move, and on n qubits
            it produces an even superposition of all of the basis states at
            once. Grover and Shor both begin this way, as do most circuits in
            the courses after this one.
          </p>
        </RealWorld>

        <Takeaway>
          H is its own inverse. So are X and Z. A gate being undoable is not
          a special property of nice gates: part 09 shows every gate has it.
        </Takeaway>
        </Row>

        <SelfCheck
          question="Starting from |0⟩, you apply H seventeen times. What state are you in?"
          answer="|+⟩. Pairs of H gates cancel, so sixteen of them do nothing at all and the seventeenth is the only one that acts. Any odd count leaves you at |+⟩ and any even count returns you to |0⟩."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-order') && (
      <Part
        id="part-order"
        index={6}
        eyebrow="Sequences"
        title="The order of gates is part of the answer"
        lede="Does it matter which order you apply gates in? Same three gates, one swap, and the outcome goes from never zero to always zero."
      >
        <Split>
        <Prose>
          <p>
            Gates compose by multiplication, and matrix multiplication does not
            commute. Applying H and then Z is not the same operation as
            applying Z and then H, and no amount of care with the individual
            gates will rescue a sequence written in the wrong order.
          </p>
          <p>
            There is a notational trap here worth naming once. A circuit
            diagram is read left to right, so H first then Z is drawn with H on
            the left. The matrix product for that same circuit is written ZH,
            with the first gate on the right, because it is the one closest to
            the state it acts on. Both conventions are standard and they run in
            opposite directions.
          </p>
          <p>
            The figure uses three gates rather than two, on purpose. Two gates
            swapped will give you two different states, and if you can only see
            probabilities they will often look identical, which teaches
            nothing. With one Z and two H gates the two orders give a certain 1
            and a certain 0, and the difference needs no interpretation at all.
          </p>
          <p>
            Press Apply the next gate in Fig. 6 once and look for the first
            place the lanes disagree. It is the very first gate. H moves the
            left lane to |+⟩, while Z leaves the right lane at |0⟩, because Z
            does nothing to |0⟩. Before the last press, predict which lane will
            end on a certain 1.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="order"
            label="Two orders, opposite certainties"
            caption="Both lanes start at |0⟩ and both use one Z and two H gates. Step them forward together. H, then Z, then H turns out to be the X gate, so the left lane always reads 1. Z, then H, then H is just Z, so the right lane always reads 0."
          >
            <OrderMatters />
          </Figure>

          <Takeaway>
            A circuit is a product, and products do not commute. Reading a
            circuit means walking it in order and carrying the state with you.
          </Takeaway>
        </Rail>
        </Split>

        <Worked
          title="Why H Z H is X"
          question={<span>Follow |0⟩ through H, then Z, then H, one gate at a time.</span>}
          steps={[
            {
              do: 'H takes |0⟩ to |+⟩, which is 0.71 |0⟩ + 0.71 |1⟩.',
              why: 'The worked example in part 02, unchanged.',
            },
            {
              do: 'Z flips the sign of the |1⟩ amplitude, giving 0.71 |0⟩ − 0.71 |1⟩, which is |−⟩.',
              why: 'Z only ever touches the bottom entry.',
            },
            {
              do: 'H takes |−⟩ to |1⟩.',
              why: 'H is its own inverse and it sent |1⟩ to |−⟩ in part 05, so it sends |−⟩ back to |1⟩.',
            },
            {
              do: 'Compare: X also takes |0⟩ to |1⟩.',
              why: 'Checking one input is not a proof. Run the same three gates on |1⟩ and you get |0⟩, and two agreements on a basis is enough for a linear operation.',
            },
          ]}
          answer={
            <span>
              H Z H and X are the same gate. This is the standard way to build
              a flip out of a phase, and it is why hardware that gives you only
              one of them is not missing anything.
            </span>
          }
        />

        <SelfCheck
          question="Does the order ever not matter?"
          answer="Sometimes. Two gates commute when their matrices multiply to the same thing either way, and gates about the same axis always do: S then T is the same as T then S, since both are turns about z. Gates about different axes generally do not."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-rotation') && (
      <Part
        id="part-rotation"
        index={7}
        eyebrow="The picture, once you have earned it"
        title="Every single qubit gate is a turn of the sphere"
        lede="X, Z and H look like three unrelated grids of numbers. What do they have in common? Each one is a turn of the Bloch sphere, named by an axis and an angle."
      >
        <Split lean>
        <Prose>
          <p>
            You now have three gates, X, Z and H, and three grids of numbers,
            with nothing connecting them. Here is the connection. <LessonLink id="qubits_states" /> put
            every possible state of a qubit on the surface of one sphere. A
            gate moves every point on that surface to another point on it, and
            keeps the distances between points the same. For a gate, a move
            like that is always a rotation.
          </p>
          <p>
            The sphere has three axes. The z axis runs from |0⟩ at the top to
            |1⟩ at the bottom. The x axis runs through |+⟩ and |−⟩, and the y
            axis through |+i⟩ and |−i⟩. Every single qubit gate is a rotation
            of the sphere about some axis n̂, by some angle γ. The named gates
            are the round numbers.
          </p>
          <MathText
            value="R_{\hat{n}}(\gamma) = \cos(\gamma/2)\,I - i\sin(\gamma/2)\,(\hat{n}\cdot\vec{\sigma})"
            display
          />
          <p>
            Here I is the identity, and σ stands for the X, Y and Z matrices
            taken together. You do not need to multiply this out. What matters
            is that every gate is named by an axis and an angle.
          </p>
          <p>
            X is half a turn about the x axis. Z is half a turn about z. A
            third named gate, Y, is half a turn about y. Each of these holds up
            to an overall phase that no measurement can see.
          </p>
          <p>
            H is half a turn about the diagonal between x and z. That is why it
            swaps the roles of those two axes and turns a Z into an X, as part
            06 showed.
          </p>
          <p>
            Two identities become obvious the moment you think this way. Any
            half turn done twice is a full turn, so X squared, Y squared and Z
            squared are all the identity. And a turn about the z axis slides
            the state along a line of constant height, so it can never change
            P(0), which is the geometric statement of part 04.
          </p>
          <p>
            Fig. 7 opens on the z axis at 90°, which is the S gate, starting
            from |+⟩. Drag the angle all the way round and watch P(0) hold at
            0.50. Now predict: what will a turn about the x axis do to |+⟩?
            Pick x and drag to find out. Nothing moves, because |+⟩ sits on the
            x axis, the same fact as X leaving |+⟩ alone in part 03. Pick y and
            drag once more, and P(0) finally changes.
          </p>
        </Prose>

        <Rail>
          <RealWorld title="The angle is a dial, not a menu">
            <p>
              Classical logic has a finite catalogue of gates, because a bit has
              only two values and there are only four functions of one bit. A
              qubit gate has a continuous angle. Many machines accept a rotation
              by any angle you like, and X is then the case where you asked for
              180° about x.
            </p>
          </RealWorld>

          <Trap
            claim="The Bloch sphere shows the qubit spinning around, so a gate speeds it up or slows it down."
            truth="Nothing is spinning. The sphere is a map of states, not a picture of an object. A gate moves the state from one point on the map to another. It does not set anything turning that keeps going afterwards."
          />

          <Takeaway>
            Axis and angle is the compressed form of everything in this chapter.
            If you can name a gate's axis, you can predict what it will and will
            not change without touching a matrix.
          </Takeaway>
        </Rail>
        </Split>

        <Figure
          id="rotate"
          label="Axis and angle"
          wide
          caption="Pick an axis, drag the angle, and watch X, Y, Z, S and T appear at the round settings. H is not on this dial, because its axis sits between x and z. The faint arrow is where the state started. Turning about z moves the point around a horizontal circle and the probabilities never budge."
        >
          <Suspense fallback={<LoadingState className="chapter-figure-loading" label="Loading the sphere" />}>
            <RotationAxes />
          </Suspense>
        </Figure>

        <SelfCheck
          question="A gate is a 90° rotation about the z axis. Without computing anything, what happens to P(0)?"
          answer="Nothing. A z rotation keeps the point at the same height on the sphere, and the height is exactly what sets P(0). Only rotations about x or y, or about an axis with some x or y in it, can move a probability."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-dials') && (
      <Part
        id="part-dials"
        index={8}
        eyebrow="Smaller turns"
        title="S and T are Z, cut in half and in half again"
        lede="What is half of a Z gate, and half of that? S and T: gates whose effect no measurement shows on its own, arranged in a ladder that makes them easy to keep straight."
      >
        <Split>
        <Prose>
          <p>
            Z is half a turn about the z axis. S is a quarter turn about the
            same axis, and T is an eighth of a turn about it. That single
            sentence is the whole relationship, and it is easier to hold than
            three matrices.
          </p>
          <MathText
            value="S = \begin{pmatrix} 1 & 0 \\ 0 & i \end{pmatrix}, \quad T = \begin{pmatrix} 1 & 0 \\ 0 & e^{i\pi/4} \end{pmatrix}"
            display
          />
          <p>
            Two T gates make an S. Two S gates make a Z. Two Z gates, or four
            S gates, or eight T gates, bring you back to where you began. Every
            one of them leaves both probabilities untouched, for every input,
            because they are all turns about z.
          </p>
          <p>
            Press Apply T in Fig. 8 and count the presses. The relative phase
            reads 45°, then 90°, which is an S, and after four presses 180°,
            which is a Z. The bars stay at 0.50 the whole way. The eighth press
            lands exactly back on |+⟩.
          </p>
          <p>
            T earns its place for a reason that only pays off much later. H and
            T together are enough to build any single qubit gate you want, to
            any accuracy you like, by stringing enough of them together. That
            is why H and T cover every single qubit gate, and why T counts are
            the number quoted for the cost of a fault tolerant algorithm (one
            that corrects its own errors as it runs).
          </p>
        </Prose>

        <Figure
          id="dials"
          label="Eight T gates, one full turn"
          caption="Each press of T advances the relative phase by an eighth of a turn. The state changes every time and the probability bars never move once. After eight presses you are exactly back at |+⟩."
        >
          <PhaseDial />
        </Figure>
        </Split>

        <Row>
        <Trap
          claim="S and T are advanced, so a beginner can skip them."
          truth="They are the simplest gates in the chapter. Each one multiplies a single amplitude by a fixed number and leaves the other alone. What makes them feel hard is that their effect is invisible until a later gate looks for it."
        />

        <Takeaway>
          A gate can change the state a lot while changing the measurement not
          at all. Z, S and T, the phase gates, are the pure case, and they are
          how interference gets set up.
        </Takeaway>
        </Row>

        <SelfCheck
          question="What single gate is the same as applying T six times?"
          answer="S run backwards, written S†. Six T gates are six eighths of a turn about z. Six eighths forward is two eighths short of a full turn, and two eighths is an S, so turning six eighths one way lands you where turning a quarter the other way would. Building it forwards agrees: four T gates make a Z and the last two make an S, and Z then S is S†."
        />
      </Part>
      )}

      {/* 09 */}
      {show('part-unitary') && (
      <Part
        id="part-unitary"
        index={9}
        eyebrow="The rule behind all of it"
        title="Why a gate has to be reversible"
        lede="Why can every gate be undone? Not by convention and not by preference. Two things break the moment a gate cannot be undone, and you can watch both."
      >
        <Split>
        <Prose>
          <p>
            Every gate in this chapter has been reversible, and you have
            checked it by hand more than once. The general statement is that a
            gate matrix must be unitary:
          </p>
          <MathText value="U^{\dagger}U = UU^{\dagger} = I" display />
          <p>
            U dagger is the conjugate transpose, which means flip the matrix
            about its diagonal and negate the imaginary part of every entry.
            The condition says that doing that gives you the inverse. Every
            gate has one, it is always this easy to write down, and it is
            always itself a legal gate.
          </p>
          <MathText value="U^{-1} = U^{\dagger}" display />
          <p>
            The reason is not aesthetic. Unitary is exactly the condition that
            keeps the total probability at 1. Break it and the two outcomes no
            longer account for every run, which is not an approximation to be
            tidied up later. It is a description of an experiment that returns
            nothing at all some of the time.
          </p>
          <p>
            The figure hands you the gentlest possible illegal gate, which
            shrinks one amplitude and does nothing else, and the total goes
            wrong immediately. Drag it all the way to zero and the second
            failure appears: two different inputs come out identical, so no
            rule could recover which one went in.
          </p>
          <p>
            Try the other direction too. Drag k past 1 and the total climbs
            above 1, which is just as impossible. Only one setting of the
            slider passes: k = 1, which is the identity.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="unitary"
            label="A gate that is not allowed"
            caption="At k = 1 this is the identity and everything is fine. Anywhere else the two probabilities stop adding to 1. At k = 0 a second thing breaks: |+⟩ and |−⟩ both come out as exactly 0.71 |0⟩, and the operation has destroyed the information that told them apart."
          >
            <Unitarity />
          </Figure>

          <Takeaway>
            Unitary means probability still adds to 1, for every input. That one
            condition also guarantees nothing is lost, so every gate can be
            undone.
          </Takeaway>
        </Rail>
        </Split>

        <Row>
        <RealWorld title="The gate classical computing has and quantum does not">
          <p>
            An AND gate takes two bits and returns one. Given the output 0 you
            cannot say which of three inputs produced it, so the operation
            throws information away and cannot be run backwards. That is why
            there is no direct quantum AND. Reversible versions exist, and later
            courses use them, but they work by keeping the inputs around rather
            than by discarding them.
          </p>
        </RealWorld>

        <Trap
          claim="Measurement is a gate too, since it changes the state."
          truth="It is not, and unitarity is precisely why. Measurement maps many different states onto the same outcome and cannot be reversed. It sits outside the set of operations this chapter is about, which is what made the Undo button in Fig. 1 refuse."
        />
        </Row>

        <SelfCheck
          question="Someone proposes a gate that maps both |0⟩ and |1⟩ to |0⟩, calling it a reset. Is it a gate?"
          answer="No. Two inputs give one output, so it cannot be inverted, and it is not unitary. Reset is a real operation on real hardware, but it works by measuring and then conditionally flipping, which is why it is grouped with measurement rather than with gates."
        />
      </Part>
      )}

      {/* 10 */}
      {show('part-traps') && (
      <Part
        id="part-traps"
        index={10}
        eyebrow="The chapter on one page"
        title="The gate table, and every claim it rests on"
        lede="Can you tell the gates apart from a single row of a table? Every gate in one frame, then each claim the chapter made with the part that showed it."
      >
        <Split>
        <Prose>
          <p>
            Here is every gate in the chapter in one table. X, Y and Z are
            called the Pauli gates.
          </p>
          <p>
            Each row of Fig. 10 feeds one input through the gate you pick and
            says whether the state changed. Pick the gates one at a time and
            read only the |+⟩ row. Keep a list of the gates that report no
            change, then check your list against the question at the end of
            this part.
          </p>
        </Prose>

        <Figure
          id="zoo"
          label="Every gate in the chapter"
          caption="Pick a gate and read the |+⟩ row first. That is the row where X does nothing and Z does something, so checking it is the quickest way to tell the gates apart."
        >
          <GateZoo />
        </Figure>
        </Split>

        <Split>
        <FoundationsRecap
          caption="Single Qubit Gates, claim by claim."
          rows={[
            { claim: 'A gate changes the state and learns nothing. A measurement learns one bit and destroys the state.', rests: 'Part 01 and Fig. 1: Undo works after a gate and refuses after Measure.' },
            { claim: 'Applying a gate is one matrix times one column.', rests: 'Part 02 and Fig. 2: the new α is aα + bβ, so the gate mixes both amplitudes.' },
            { claim: 'X swaps the two amplitudes, so it leaves |+⟩ unchanged.', rests: 'Part 03 and Fig. 3: swapping two equal numbers changes nothing.' },
            { claim: 'Z flips the sign of β and never moves a 0/1 probability.', rests: 'Part 04 and Fig. 4: squaring removes the sign, and an H before the readout reveals it.' },
            { claim: 'H takes |0⟩ to |+⟩ and |1⟩ to |−⟩, and undoes itself.', rests: 'Part 05 and Fig. 5: two H gates in a row return the starting state.' },
            { claim: 'Gate order matters: H Z H is X, while Z H H is Z.', rests: 'Part 06 and Fig. 6: matrix products do not commute.' },
            { claim: 'Every single qubit gate is a turn of the Bloch sphere about an axis.', rests: 'Part 07 and Fig. 7: a turn about z never changes P(0).' },
            { claim: 'S and T are a quarter and an eighth of a turn about z.', rests: 'Part 08 and Fig. 8: two T make S, two S make Z.' },
            { claim: 'Every gate is unitary, so total probability stays 1 and nothing is lost.', rests: 'Part 09 and Fig. 9: a shrinking gate breaks the total at once.' },
          ]}
        />

        <Rail>
          <Takeaway>
            A handful of gates, one multiplication, one rule. X swaps, Z flips a
            sign, H mixes, S and T turn the phase a little, and unitarity says
            every one of them can be undone.
          </Takeaway>

          <SelfCheck
            question="Which gates in the table leave |+⟩ completely unchanged?"
            answer="X and the identity. Everything else moves it. Z sends |+⟩ to |−⟩, and Y sends it to |−⟩ as well, apart from an overall factor that no measurement can detect. H sends it to |0⟩. S and T rotate it round the equator. The |+⟩ row is the fastest way to tell these gates apart."
          />
        </Rail>
        </Split>

      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede="You can now change a qubit as well as read one, which is the whole of what a single qubit computer can do."
        settled={[
          'Apply any 2 by 2 gate to any state by hand, and check the total is still 1.',
          'Predict what X, Z, H, S and T do, including the inputs they leave alone.',
          'Read a gate sequence in order, and say why the order cannot be swapped.',
          'Name the axis and angle of a gate, and use it to say what will not change. Fig. 7 is where any angle can be tried. The lab uses the named gates.',
          'Say what unitary means and what breaks without it.',
        ]}
        deferred={[
          {
            k: 'Two qubits',
            v: <>Everything here acted on one qubit alone. Gates that act on two are a different kind of object, and they are where entanglement comes from, which is where <LessonLink id="entanglement" /> picks up.</>,
          },
          {
            k: 'Interference',
            v: <>You have seen phase change and seen it hide. The next lesson, <LessonLink id="superposition" />, is where phases are made to cancel on purpose, which is what most quantum algorithms rely on.</>,
          },
          {
            k: 'Noise',
            v: 'Every gate here was exact. Real gates are pulses with errors, and a T count is quoted for a reason. That is a later course.',
          },
          {
            k: 'Universality',
            v: 'H and T together reach any single qubit gate. The proof, and what it takes to reach any multi qubit gate, is left for the intermediate track.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

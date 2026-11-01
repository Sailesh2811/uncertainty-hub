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
import FourAmplitudes from './figures/FourAmplitudes.jsx'
import ProductTest from './figures/ProductTest.jsx'
import CnotEntangler from './figures/CnotEntangler.jsx'
import BellFour from './figures/BellFour.jsx'
import EachHalf from './figures/EachHalf.jsx'
import PartialMeasure from './figures/PartialMeasure.jsx'
import NoSignalling from './figures/NoSignalling.jsx'
import BellGame from './figures/BellGame.jsx'
import SuperdenseCoding from './figures/SuperdenseCoding.jsx'
import EntangleTable from './figures/EntangleTable.jsx'
import FoundationsRecap from './figures/FoundationsRecap.jsx'
import './chapters.css'

/**
 * Entanglement, the fifth and last beginner chapter, and the first one that
 * needs two qubits.
 *
 * That is the structural fact to design around. Chapters 1 to 4 built a
 * complete account of one qubit, and every reader arrives here able to write a
 * state, change it, and measure it, with none of that machinery yet able to
 * express the subject. So the chapter spends its first two parts building the
 * two qubit state space properly, before the word entanglement is used for
 * anything.
 *
 * The order after that is chosen against the popular telling, which goes
 * "spooky action at a distance, the qubits are linked, measuring one instantly
 * changes the other". Every clause of that is either wrong or misleading, and
 * a chapter that opens with it spends the rest of its length apologising. So:
 *
 *  - Part 02 gives a test, not a definition. alpha*delta - beta*gamma, and the
 *    reader fails to beat it by hand with two dials. A definition of the form
 *    "cannot be factored" is unusable; a number you can compute is not.
 *  - Part 03 shows the same CNOT doing nothing and then entangling, so the
 *    reader sees that entanglement comes from linearity acting on a
 *    superposed control, not from a special gate with special powers.
 *  - Part 05 is the chapter's real subject and it comes before any talk of
 *    distance: each half of a Bell pair has no state of its own. The Bloch
 *    arrow shrinking to the centre is the picture, and the centre is somewhere
 *    a reader has never been in four chapters.
 *  - Part 07 removes the telephone before part 08 supplies the strangeness, in
 *    that order deliberately. A reader who meets the Bell violation while
 *    still half believing in instant signalling will file it under magic.
 *  - Part 08 is the Bell test, run as a game with a scoreboard. This is the
 *    one claim in the beginner track that cannot be argued away, and it is
 *    within reach precisely because the chapter has built the correlations
 *    numerically rather than describing them.
 *
 * Voice: as chapters 1 to 4. Short sentences, plain words, terms defined where
 * they first matter, and no em dashes anywhere a reader sees.
 */

/* The figure order, which is where figure numbers come from. Keep it in step
   with the JSX below. */
const FIGURES = [
  'four', 'product', 'cnot', 'bell', 'half', 'partial', 'signal', 'game',
  'dense', 'catalogue',
]

const RECORD = [
  { k: 'Assumes', v: <>The four lessons before it in this course, <LessonLink id="qubits_states" /> to <LessonLink id="measurement" />: amplitudes, gates, the Born rule, and what a measurement leaves behind.</> },
  { k: 'Figures', v: '10, all of them live' },
  { k: 'Practice', v: 'Three worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

export default function Entanglement({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('entanglement', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="entanglement"
        title="Entanglement"
        lede="Four lessons have described one qubit completely. This one needs two, and the reason is that a pair can be in a state that is not made of two states. When that happens you can know everything about the pair and nothing at all about either half. That is not a figure of speech, and by the end of this chapter you will have computed it."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Write a two qubit state and test by hand whether it factors.</li>
            <li>Build all four Bell states, and say what tells them apart.</li>
            <li>Explain why each half of a Bell pair has no state of its own.</li>
            <li>Say why entanglement is not a telephone, and what it is instead.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-two') && (
      <Part
        id="part-two"
        index={1}
        eyebrow="A bigger state space"
        title="Two qubits are four amplitudes"
        lede="Is a pair of qubits just two amplitudes each? No. It is four, and they belong to the pair rather than to either qubit."
      >
        <Split>
        <Prose>
          <p>
            One qubit has two possible answers, so it takes two amplitudes. Two
            qubits have four possible answers, so they take four.
          </p>
          <MathText
            value="|\psi\rangle = \alpha|00\rangle + \beta|01\rangle + \gamma|10\rangle + \delta|11\rangle"
            display
          />
          <p>
            The labels are the four things a measurement of both qubits could
            return. |01⟩ means the first qubit reads 0 and the second reads 1.
            The Born rule is unchanged: square an amplitude to get the chance of
            that pair of answers, and the four probabilities add to 1.
          </p>
          <p>
            One warning about notation, stated now because it causes real bugs
            later. In this course the left digit is the first qubit, which is
            the top wire in a circuit diagram. Qiskit writes the same state with
            the digits in the opposite order. Neither is wrong and both are
            common, so check which one a piece of software means before you
            trust an output.
          </p>
          <p>
            Sometimes those four numbers really are just two qubits side by
            side. |0⟩ for one and |1⟩ for the other gives a state with a single
            non zero amplitude. Sometimes they are not. The standard example is
            called Φ+ (say "phi plus"): amplitude 0.71 on |00⟩, 0.71 on |11⟩,
            and 0 on the other two.
          </p>
          <MathText
            value="\Phi^+ = \tfrac{1}{\sqrt{2}}(|00\rangle + |11\rangle)"
            display
          />
          <p>
            See the difference in Fig. 1. Click |00⟩, |01⟩, |+0⟩ and |++⟩ in
            turn, and the line under the table, Can it be split into two
            qubits?, names one state for A and one for B every time. Before you
            click Φ+, predict what that line will say. Then click it.
          </p>
          <p>
            Every lesson after this one that uses two or more qubits starts
            from a list like this. Part 02 is about telling the two kinds apart.
          </p>
        </Prose>

        <Figure
          id="four"
          label="Four amplitudes, and whether they split"
          caption="Every state here has four amplitudes and the same Born rule. The panel underneath asks whether the pair can be described as one qubit and then another. For the first four it can, and it names the two states. For Φ+ it cannot, and part 02 shows that this is a fact rather than a failure of effort."
        >
          <FourAmplitudes />
        </Figure>
        </Split>

        <Row>
        <Trap
          claim="n qubits means n separate states to keep track of."
          truth="It means 2ⁿ amplitudes for the register as a whole. Three qubits take eight, and ten take 1024. The lesson Superposition measured that growth. The point here is that the amplitudes belong to the group, which is what makes entanglement possible at all."
        />

        <Takeaway>
          Two qubits are described by one list of four numbers, not two lists of
          two. Whether that list can be taken apart again is the question this
          chapter answers.
        </Takeaway>
        </Row>

        <SelfCheck
          question="A two qubit state has amplitudes 0.5, 0.5, 0.5, 0.5. What is the chance of reading 10?"
          answer="0.25, because 0.5 squared is 0.25, and all four outcomes are equally likely. Note that this state is |++⟩, which is two independent random qubits and not entangled at all. Random and entangled are different things, and part 02 separates them."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-product') && (
      <Part
        id="part-product"
        index={2}
        eyebrow="A test you can do by hand"
        title="When two qubits really are two qubits"
        lede="How can you tell whether four amplitudes are really two qubits side by side? Multiply the outside pair, multiply the inside pair, subtract. Zero means the pair comes apart."
      >
        <Split>
        <Prose>
          <p>
            Suppose the two qubits are genuinely independent, with A in some
            state and B in another. Then the four amplitudes of the pair are
            just the products of theirs.
          </p>
          <MathText
            value="\begin{gathered}(a|0\rangle + b|1\rangle) \otimes (c|0\rangle + d|1\rangle) \\ = ac|00\rangle + ad|01\rangle \\ +\, bc|10\rangle + bd|11\rangle\end{gathered}"
            display
          />
          <p>
            The circled cross is the tensor product, and all it means here is
            "multiply out the brackets and keep track of which qubit each factor
            came from". Read the four results off. α is ac, β is ad, γ is bc,
            and δ is bd.
          </p>
          <p>
            Now do one piece of arithmetic. αδ is acbd, and βγ is adbc. Those
            are the same four numbers multiplied in a different order, so they
            are equal, and their difference is zero. Every product state, with
            no exceptions.
          </p>
          <MathText value="\alpha\delta - \beta\gamma = 0" display />
          <p>
            A state that fails this test cannot be written as two separate
            qubits, and that is what entangled means. Φ+ has α = δ = 0.71 and
            β = γ = 0, so the difference is 0.5, and no amount of cleverness
            will make it zero.
          </p>
          <p>
            Now try to beat the test in Fig. 2. Predict first: can the two dials
            make |00⟩ and |11⟩ both read 0.71 while |01⟩ and |10⟩ read 0? Then
            drag Qubit A and Qubit B and watch the test line at the bottom. It
            reads 0.00 at every setting. The closest you can get puts 0.50 on
            |00⟩ and |11⟩, with 0.50 left on the middle two as well. Failing at
            it is more convincing than the algebra above.
          </p>
          <p>
            This one subtraction is the test every later part of the chapter
            uses to call a state entangled.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="product"
            label="Every product state, and the number that gives it away"
            caption="The two dials build every product state whose amplitudes are real and positive. Aim for the Φ+ column and watch what happens: fixing two of the amplitudes always breaks the other two. The number at the bottom explains why, and it stays at 0.00 at every setting of both dials."
          >
            <ProductTest />
          </Figure>

          <Takeaway>
            Entangled means the four amplitudes do not come from multiplying two
            pairs. One subtraction decides it, and being random has nothing to do
            with it.
          </Takeaway>
        </Rail>
        </Split>

        <Worked
          title="Testing two states by hand"
          question={<span>Are |++⟩ and Φ+ entangled? Both have two or more non zero amplitudes.</span>}
          steps={[
            {
              do: '|++⟩ has all four amplitudes equal to 0.5.',
              why: 'Multiply out (|0⟩ + |1⟩)/√2 for each qubit: every combination gets 0.71 times 0.71, which is 0.5.',
            },
            {
              do: 'Test it: (0.5)(0.5) − (0.5)(0.5) = 0.25 − 0.25 = 0.',
              why: 'Zero, so it factors. Both qubits are random, and they are independently random.',
            },
            {
              do: 'Φ+ has α = 0.71, β = 0, γ = 0, δ = 0.71.',
              why: 'The middle two outcomes never happen, which is already a clue that the answers are linked.',
            },
            {
              do: 'Test it: (0.71)(0.71) − (0)(0) = 0.5.',
              why: 'Not zero, so no pair of single qubit states multiplies out to this.',
            },
          ]}
          answer={
            <span>
              |++⟩ is not entangled and Φ+ is. Both look equally random if you
              watch one qubit, which is exactly why the test is worth having.
            </span>
          }
        />

        <SelfCheck
          question="A state has α = 0.6, β = 0.8, γ = 0, δ = 0. Entangled?"
          answer="No. αδ − βγ = 0 − 0 = 0, so it factors. It is |0⟩ for the first qubit and 0.6|0⟩ + 0.8|1⟩ for the second: the first is certain and the second is biased, and neither knows anything about the other."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-cnot') && (
      <Part
        id="part-cnot"
        index={3}
        eyebrow="Where it comes from"
        title="Linearity lets one gate entangle"
        lede="Where does entanglement come from? On basis states CNOT is entirely classical. Linearity, the rule that a gate acts on a sum term by term, is what lets it entangle a control in superposition."
      >
        <Split lean>
        <Prose>
          <p>
            No single qubit gate can ever entangle anything. A gate on A rewrites
            A's amplitudes and leaves B's alone, so a product state stays a
            product state. You need a gate that acts on both qubits at once.
          </p>
          <p>
            CNOT is the standard one. It has a control qubit and a target
            qubit, and the rule is: flip the target if the control is 1, and do
            nothing if the control is 0. Written as a table it is a completely
            ordinary classical operation.
          </p>
          <p>
            Apply it to |00⟩ and nothing happens, because the control is 0. The
            pair is still |00⟩, and still separable.
          </p>
          <p>
            Every gate is <b>linear</b>. That means a gate applied to a sum of
            states gives the same sum of its results on each state, with the
            same amplitudes in front. This is the matrix multiplication from{" "}
            <LessonLink id="single_gates" />, stated as a rule: a gate acts on a
            sum term by term.
          </p>
          <p>
            Now put an H on the control first, so the control has amplitude
            0.71 on 0 and 0.71 on 1. By linearity the CNOT acts on each term
            separately. In the term where the control is 0 it leaves B alone,
            and in the term where the control is 1 it flips B.
          </p>
          <MathText
            value="\begin{gathered}\text{CNOT}\,\tfrac{1}{\sqrt{2}}(|00\rangle + |10\rangle) \\ = \tfrac{1}{\sqrt{2}}(|00\rangle + |11\rangle)\end{gathered}"
            display
          />
          <p>
            The result has α = δ = 0.71 and β = γ = 0, so the test from part 02
            gives 0.5 and the pair is entangled. It is Φ+. Nothing spooky was
            introduced. A linear gate acted on a superposition, which is the
            same mechanism that made interference work in{" "}
            <LessonLink id="superposition" />.
          </p>
          <p>
            You have met this state once already. The failed copier in{" "}
            <LessonLink id="measurement" /> produced exactly |00⟩ plus |11⟩,
            and left naming it to this chapter.
          </p>
          <p>
            The figure adds an entanglement meter under each lane. It reads
            twice the size of αδ − βγ, ignoring the sign. A product state reads
            0, and 1 is the most entangled two qubits can be. Φ+ gives 0.5 on
            the test, so it reads 1.00 on the meter.
          </p>
          <p>
            Fig. 3, below, runs both lanes side by side. Before you press
            anything, predict which lane&apos;s meter will move. Then press
            Apply the next gate twice. The left lane ends as |00⟩ with its meter
            at 0.00. The right lane&apos;s meter stays at 0.00 after the H and
            jumps to 1.00 the moment the CNOT runs.
          </p>
        </Prose>

        <Rail>
          <RealWorld title="Two qubit gates are the hard ones">
            <p>
              On real hardware a single qubit gate is a pulse on one qubit and is
              comfortably the easy case. A two qubit gate has to make two qubits
              interact in a controlled way, takes roughly ten times longer, and is
              usually ten times noisier. The two qubit gate error rate is the
              number most often quoted for how good a quantum computer is,
              because those are the gates that make entanglement.
            </p>
          </RealWorld>

          <Trap
            claim="Any circuit on two qubits produces entanglement."
            truth="Only a two qubit gate can, and even then only if it acts on something in superposition. CNOT on |00⟩ leaves |00⟩. A wall of H gates on ten qubits produces a huge superposition with no entanglement in it at all."
          />

          <Takeaway>
            Entanglement needs a two qubit gate acting on a superposed control.
            Both halves of that sentence are required, and neither is exotic.
          </Takeaway>
        </Rail>
        </Split>

        <Figure
          id="cnot"
          label="The same gate, twice, doing different jobs"
          wide
          caption="Both lanes start at |00⟩ and both end with the same CNOT. The only difference is the first gate. Step them together and watch the meter under each: the left lane never leaves zero, and the right lane jumps to 1.00 the moment the CNOT runs."
        >
          <CnotEntangler />
        </Figure>

        <SelfCheck
          question="You apply a CNOT and then a second CNOT, the same way round. What do you have?"
          answer="What you started with. CNOT undoes itself, exactly as X does, because flipping twice is not flipping. So a circuit can un-entangle a pair as easily as it entangled one, which is worth knowing before part 06 makes the contrast with measurement."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-bell') && (
      <Part
        id="part-bell"
        index={4}
        eyebrow="The four of them"
        title="The Bell states, and what tells them apart"
        lede="How many states are as entangled as two qubits can be, and how do you tell them apart? Four, each reading 1.00 on the meter, built from the same two gates plus at most two more."
      >
        <Split>
        <Prose>
          <p>
            Φ+, the state you just built, has three relatives. Together they
            are the Bell states. Each reads 1.00 on the meter, so each is as
            entangled as two qubits can be. The usual name for that is
            maximally entangled.
          </p>
          <MathText
            value="\begin{gathered}|\Phi^\pm\rangle = \tfrac{1}{\sqrt{2}}(|00\rangle \pm |11\rangle) \\ |\Psi^\pm\rangle = \tfrac{1}{\sqrt{2}}(|01\rangle \pm |10\rangle)\end{gathered}"
            display
          />
          <p>
            All four come from the same circuit: H on the first qubit, then
            CNOT, then at most two extra single qubit gates (a Z, an X, or both)
            to pick which one you get. Remember it as one recipe rather than as
            four separate formulas.
          </p>
          <p>
            Now compare Φ+ with Ψ+. Asked the 0 or 1 question, Φ+ always gives
            matching answers and Ψ+ always gives opposite ones.
          </p>
          <p>
            Then compare Φ+ with Φ−. Asked the 0 or 1 question they behave
            identically: both always match. Asked the + or − question, Φ+ always
            matches and Φ− always differs. So the correlation you see depends on
            which pair of questions you ask.
          </p>
          <p>
            Check it in Fig. 4. Click Φ+, then Φ−, and watch the two rows: 0 or
            1? stays at always agree, while + or −? flips to always disagree.
            The meter stays at 1.00. Now predict which row will flip when you
            click Ψ+, and click it.
          </p>
          <p>
            Be careful not to read too much into that yet. A list of answers
            written down in advance, one answer per question, could fake this
            particular pattern. Part 08 asks questions at angles in between,
            and there no list can keep up.
          </p>
        </Prose>

        <Figure
          id="bell"
          label="Four states, one circuit"
          caption="Pick a Bell state and read the last node of the circuit: that is the only thing that changed. The two correlation rows are the useful part. Φ+ and Φ− are identical in the first row and opposite in the second, so the correlation depends on the question asked. Part 08 builds its test on that."
        >
          <BellFour />
        </Figure>
        </Split>

        <Row>
        <Trap
          claim="Φ+ is entangled because the answers match."
          truth="Ψ+ always gives opposite answers and is just as entangled. Matching is one particular correlation, not the definition. The meter in the figure reads 1.00 for all four."
        />

        <Takeaway>
          One recipe, four states, all maximally entangled. Perfect disagreement
          carries exactly as much entanglement as perfect agreement.
        </Takeaway>
        </Row>

        <SelfCheck
          question="Starting from Φ+, which single gate gives you Ψ+?"
          answer="An X on either qubit. X on B sends |00⟩ to |01⟩ and |11⟩ to |10⟩, giving (|01⟩ + |10⟩)/√2. Note that one local gate, on one half, moved the pair between two different Bell states. Part 09 uses exactly that."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-half') && (
      <Part
        id="part-half"
        index={5}
        eyebrow="The parts of a pair"
        title="Each half has no state of its own"
        lede="What state is one half of a Bell pair in? You can know the pair exactly and have nothing to write down for either qubit. Here is that happening on a dial."
      >
        <Split>
        <Prose>
          <p>
            Take Φ+ and ask a simple question: what state is the first qubit in?
            Not what will it read, but what state is it in.
          </p>
          <p>
            There is no answer. Not "we do not know it yet" and not "it is in
            superposition". A superposition is a state, and this qubit does not
            have one. Everything there is to know about the pair is exactly
            known, and none of it is about either qubit separately.
          </p>
          <p>
            <LessonLink id="qubits_states" /> put every state of a qubit on the surface of the Bloch
            sphere, and every state in the lessons since has been a point on that
            surface, an arrow of length 1. Half of a Bell pair is an arrow of
            length 0. It is the centre of the sphere, and the centre is not a
            state in the sense the course has used the word so far.
          </p>
          <p>
            What sits there is called a maximally mixed qubit. Measure it in any
            basis you like, Z or X or Y or anything in between, and you get an
            even split. The tomography from <LessonLink id="measurement" /> would spend a million shots and
            come back with three averages of zero.
          </p>
          <p>
            The dial in Fig. 5 runs from |00⟩ at 0°, through Φ+ at 45°, to |11⟩
            at 90°. Predict first: when the meter reads 1.00, how long is each
            arrow? Then drag the dial from 0° to 45°. The meter climbs to 1.00,
            both lengths fall to 0.00, and the label under each sphere changes
            to the centre, not a point on the surface. Keep going to 90° and
            both arrows grow back.
          </p>
          <p>
            Nothing about the pair becomes unknown on the way. What is known is
            now about how the two qubits relate to each other, not about either
            one.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="half"
            label="Turn the dial and watch both arrows disappear"
            caption="At either end of the dial the pair is a product state, both arrows are full length, and the meter reads zero. In the middle the meter reads 1 and both arrows have shrunk to the centre of their spheres. The pair is exactly known at every setting."
          >
            <EachHalf />
          </Figure>

          <Takeaway>
            A Bell pair is exactly known and its halves are not. Complete
            knowledge of a whole with no knowledge of the parts is the thing
            classical physics has no room for.
          </Takeaway>
        </Rail>
        </Split>

        <Worked
          title="Why the arrow is zero, in one line"
          question={<span>What are the odds for the first qubit of Φ+, in the 0 or 1 question and in the + or − question?</span>}
          steps={[
            {
              do: '0 or 1: the amplitudes with a 0 on the left are α = 0.71 and β = 0. So P(0) = 0.5 + 0 = 0.5.',
              why: 'Add the probabilities of every outcome where the first qubit reads 0, ignoring what the second one did.',
            },
            {
              do: 'And P(1) = 0 + 0.5 = 0.5, so the 0 or 1 question is an even split.',
              why: 'That much a superposition could also produce, so this alone proves nothing.',
            },
            {
              do: '+ or −: it is an even split too, and so is every other question you could ask.',
              why: 'This is what a single superposed qubit could never do. |+⟩ is an even split in Z and a certainty in X. There is no basis in which half a Bell pair is certain.',
            },
            {
              do: 'From Measurement: each coordinate of the arrow is set by the odds of one question, Z, X or Y.',
              why: 'All of them are a half, so every coordinate is zero, and the arrow has nowhere to point.',
            },
          ]}
          answer={
            <span>
              Even in every basis, so the Bloch vector is (0, 0, 0). That is the
              centre, and it is why an entangled qubit cannot be drawn as its
              own arrow.
            </span>
          }
        />

        <SelfCheck
          question="Someone draws two Bloch spheres for a Bell pair, each with an arrow on it. What is wrong?"
          answer="Both arrows should be zero length, so there is nothing to draw at the surface. Two arrows on two spheres describe a product state by construction, which means the picture is showing a pair that is not entangled at all, whatever it is labelled."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-partial') && (
      <Part
        id="part-partial"
        index={6}
        eyebrow="Half a measurement"
        title="Measure one qubit, and the pair decides"
        lede="What happens if you measure only one qubit of a pair? Every measurement so far took the whole register. This one takes half, and leaves the other half alive."
      >
        <Split>
        <Prose>
          <p>
            Take a Φ+ pair and measure only the first qubit, in the 0 or 1
            question. The rule from <LessonLink id="measurement" /> applies unchanged: you get one answer,
            and the state is replaced by the part of it consistent with that
            answer.
          </p>
          <p>
            Get 0, and the only amplitude with a 0 on the left is the |00⟩ one.
            So the pair is left as |00⟩, which factors, and the second qubit is
            now |0⟩ with certainty. Get 1 instead and the pair is |11⟩ and the
            second qubit is |1⟩.
          </p>
          <p>
            Before the measurement the second qubit had no state at all. After
            it, it has a definite one. Nothing was applied to it, and nobody
            measured it.
          </p>
          <p>
            Be careful about the word that goes here. It is tempting to say the
            first measurement changed the second qubit. What changed is the
            description of the pair, which was never a description of two
            separate things in the first place. Part 07 shows that the second
            qubit's owner cannot detect that anything happened, which is the
            test of whether "changed" was the right word.
          </p>
          <p>
            Try it in Fig. 6. Before you press anything, decide which of
            B&apos;s bars goes to 1.00 if A reads 0. Then press Measure qubit A
            only. A shows its answer, B&apos;s bars jump from 0.50 and 0.50 to a
            certainty, and the meter drops from 1.00 to 0.00. Press Prepare a
            fresh pair to run it again, then switch to Ψ+, the opposite pair,
            and predict B before you press.
          </p>
          <p>
            Measuring one half drops the entanglement to zero. The pair
            afterwards is two ordinary qubits with ordinary values, and the
            entanglement has been spent. Measuring part of a register and
            keeping the rest is the move teleportation is built from.
          </p>
        </Prose>

        <Figure
          id="partial"
          label="One press, two consequences"
          caption="Both halves read an even split before the press. Afterwards the half you measured has an answer, the half you did not has a certainty, and the meter has dropped to zero. The entanglement is spent. Prepare a fresh pair makes a new entangled pair."
        >
          <PartialMeasure />
        </Figure>
        </Split>

        <Row>
        <Trap
          claim="Measuring the first qubit sends a signal to the second."
          truth="Nothing travels. The second qubit's own statistics are an even split before the measurement and an even split after it, as part 07 shows. The correlation only appears when the two records are compared, and comparing them means sending a message."
        />

        <Takeaway>
          A measurement on one half collapses the joint state, not the other
          qubit. Afterwards the pair is separable and the entanglement is gone.
        </Takeaway>
        </Row>

        <SelfCheck
          question="You hold half of a Ψ+ pair, measure it, and get 1. What does your partner have?"
          answer="|0⟩ with certainty, because Ψ+ is (|01⟩ + |10⟩)/√2 and the only term with a 1 on your side is |10⟩. Note that you know this and they do not: from their side the qubit is an even split until you tell them what you got."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-signal') && (
      <Part
        id="part-signal"
        index={7}
        eyebrow="Closing the obvious door"
        title="Entanglement is not a telephone"
        lede="If measuring one half settles the other, is something sent between them? The correlation shows up however far apart the qubits are, and still nothing travels. Here is why, in numbers."
      >
        <Split>
        <Prose>
          <p>
            Alice and Bob share a Bell pair and walk to opposite ends of the
            galaxy. Alice measures her half and Bob's half is decided
            immediately. It is very hard not to conclude that something was
            sent.
          </p>
          <p>
            Here is the test that settles it. Bob does not know what Alice did,
            so ask what Bob can see. His qubit reads 0 half the time and 1 half
            the time. If Alice measures, it still reads 0 half the time. If she
            measures in a different basis, applies any gate, or does nothing at
            all, it still reads 0 half the time.
          </p>
          <p>
            Bob's own record is a fair coin under every choice Alice can make.
            There is nothing for her to modulate, so there is no channel. This
            is a theorem rather than a practical difficulty.
          </p>
          <p>
            Check it against every option Alice has in Fig. 7. Predict first:
            which of her six buttons will move Bob&apos;s bars? Then click
            through them, from Do nothing to Measure in X. Bob&apos;s bars stay
            at 0.50 and 0.50 every time, and Run 400 more only wobbles his tally
            around 200 each way. The one thing that changes is the third row of
            the table, the row that needs both records.
          </p>
          <p>
            So where is the correlation? In the comparison. If both measure in
            Z, put Alice's list of results next to Bob's and they match
            perfectly. Neither list on its
            own carries any information at all, and getting them into the same
            place needs an ordinary message travelling at ordinary speed.
          </p>
          <p>
            That is the general shape of every use of entanglement in this
            course. The pair does something no classical resource could, and
            using it always requires a classical message as well.
          </p>
        </Prose>

        <Figure
          id="signal"
          label="Everything Alice can do, and the one thing Bob sees"
          caption="Work down Alice's list and watch Bob's bars. They do not move, at any setting, and the shot counter wobbles only as much as the square root rule from Measurement allows. The table underneath says where the correlation is instead: in the row that needs both records at once."
        >
          <NoSignalling />
        </Figure>
        </Split>

        <Row>
        <RealWorld title="Quantum key distribution needs the phone call too">
          <p>
            An entanglement based key distribution run has the two ends measuring shared pairs
            and then talking on an ordinary public channel to compare which
            bases they happened to choose and to check a sample for
            eavesdropping. The quantum part supplies correlations nobody can
            copy. The classical part is what turns them into a usable key, and
            it is not optional.
          </p>
        </RealWorld>

        <Takeaway>
          Each side alone sees noise, whatever the other does. Entanglement
          creates correlations that no message could, and it never creates a
          message.
        </Takeaway>
        </Row>

        <SelfCheck
          question="Alice decides to send a 1 by measuring her qubit and a 0 by leaving it alone. Does Bob learn anything?"
          answer="No. Bob's statistics are an even split either way, so his record looks the same in both cases. He could only tell the difference by comparing his results with Alice's, and that comparison is the message she was trying to avoid sending."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-game') && (
      <Part
        id="part-game"
        index={8}
        eyebrow="The Bell test"
        title="No prepared list can match a Bell pair"
        lede="Could the answers have been fixed when the pair was made? That is the last defence of the classical picture, and this is the experiment that closes it."
      >
        <Split lean>
        <Prose>
          <p>
            One reasonable story survives everything so far. Perhaps, when the
            pair was made, the two qubits agreed on what they would answer, and
            carried that list with them. The correlations would then be no
            stranger than two envelopes prepared at the same desk.
          </p>
          <p>
            That story makes a prediction, and it is a prediction that can be
            beaten. The cleanest way to see it is as a game.
          </p>
          <p>
            Alice and Bob are separated and cannot communicate. Each is handed a
            random bit, x for Alice and y for Bob. Each must reply with a single
            bit. They win the round if their two answers differ exactly when
            both questions were 1, and agree otherwise. This is called the CHSH
            game, after Clauser, Horne, Shimony and Holt, who proposed the
            experiment in 1969.
          </p>
          <p>
            Suppose they agreed on a plan in advance. With no communication,
            Alice's answer can depend only on x and Bob's only on y, so each has
            four possible rules and there are sixteen plans in total. Check all
            sixteen and the best of them wins three cases in four. The ceiling
            is 75%, and it is a ceiling for every prepared list there is.
          </p>
          <p>
            Now let them share a Bell pair. Alice measures her half along one of
            two axes depending on x, and Bob along one of two axes depending on
            y. Still no communication. They win about 85% of rounds.
          </p>
          <MathText value="\cos^2(22.5^\circ) \approx 0.8536" display />
          <p>
            That number has the same cos² shape as the axis rule in{" "}
            <LessonLink id="measurement" />. The angle 22.5° is half of 45°:
            on the sphere, Alice&apos;s and Bob&apos;s axes are set 45° apart,
            and the θ/2 of the Bloch sphere halves that. The worked example below goes through it case by case.
            Beating 75% is not a matter of a better plan. It means there was
            no list.
          </p>
          <p>
            Play it yourself in Fig. 8, below. Start on Answer 0, always: the
            score reads 75.0%, and the x=1, y=1 row reads 0%. Before you
            switch, predict which row the Bell pair will lose. Then click Share
            a Bell pair and press Play 400 more a few times. The score settles
            near 85%, and every row sits near 85%, including the one where the
            answers must differ.
          </p>
        </Prose>

        <Rail>
          <RealWorld title="This has been done, carefully, for fifty years">
            <p>
              The first convincing runs were in the 1970s and 1980s, and each one
              left a loophole that a determined sceptic could use. By 2015 three
              groups had closed the remaining ones at the same time, with detectors
              good enough and separations wide enough that no explanation of the
              classical kind survives. The 2022 Nobel Prize in Physics went to
              three of the people who did this work.
            </p>
          </RealWorld>

          <Trap
            claim="The qubits must be signalling each other during the game."
            truth="They are not, and part 07 is the reason. Each player's own answers are a fair coin regardless of the other's question. The correlation appears only in the joint score, which is computed afterwards by comparing both records."
          />

          <Takeaway>
            Above 75% there is no list. The answers were not decided when the pair
            was made, and no story in which they were can reproduce what a Bell
            pair does.
          </Takeaway>
        </Rail>
        </Split>

        <Figure
          id="game"
          label="Play it both ways"
          wide
          caption="The classical strategy is the best of the sixteen, and it stays at exactly three cases in four. The Bell pair crosses that line and settles near 85%. Read the per case column to see how: the classical rule wins three cases every time and loses the fourth every time, while the pair wins about 85% of the rounds in every case."
        >
          <BellGame />
        </Figure>

        <Worked
          title="Why 75%, and why about 85%"
          question={<span>Find the best score a prepared list can reach, then the score of the Bell pair.</span>}
          steps={[
            {
              do: 'A plan gives Alice a rule from x to her answer, and Bob a rule from y to his. Each rule turns one bit into one bit, so each player has 4 rules and there are 4 × 4 = 16 plans.',
              why: 'With no communication, Alice cannot use y and Bob cannot use x. That is the whole limit.',
            },
            {
              do: 'Take the plan "both always answer 0". They always agree, so they win the three cases that need agreement and lose x = 1, y = 1.',
              why: 'Three cases out of four, so 75%.',
            },
            {
              do: 'No plan wins all four. Agreeing in the first three cases means Alice\'s answer to 0 equals Bob\'s answer to 0 and to 1, and Alice\'s answer to 1 equals Bob\'s answer to 0.',
              why: 'Chain those together and Alice\'s answer to 1 equals Bob\'s answer to 1, so the fourth case agrees, and it needed to differ. Every plan loses at least one case, so 75% is the ceiling.',
            },
            {
              do: 'With a Bell pair, Alice measures along 0° or 90° on the sphere and Bob along 45° or −45°. For Φ+, two axes Δ apart agree with chance cos²(Δ/2).',
              why: 'In the three agree cases the axes are 45° apart, so they win with chance cos²(22.5°). In the differ case they are 135° apart, so they differ with chance sin²(67.5°), which is the same number.',
            },
          ]}
          answer={
            <span>
              The best plan wins 75%. The Bell pair wins cos²(22.5°) ≈ 0.854 in
              every case, so about 85% overall.
            </span>
          }
        />

        <SelfCheck
          question="Why does the classical ceiling not depend on how clever the strategy is?"
          answer="Because with no communication, Alice's answer is a function of x alone and Bob's of y alone. There are only four such functions each, so sixteen plans in total, and you can check every one of them. Three cases out of four is the best any of them manages."
        />
      </Part>
      )}

      {/* 09 */}
      {show('part-resource') && (
      <Part
        id="part-resource"
        index={9}
        eyebrow="What it is for"
        title="Entanglement is a resource that gets used up"
        lede="What is entanglement good for? Here, two classical bits carried by one qubit, using a pair that was shared before either bit existed."
      >
        <Split lean>
        <Prose>
          <p>
            Everything so far has been about what entanglement is. This part is
            a short preview of what it buys. The full protocol has its own
            lesson in Course 2, <LessonLink id="superdense_coding" />.
          </p>
          <p>
            Alice and Bob share a Φ+ pair, made at any time in the past. Later,
            Alice picks two classical bits to send. She applies one gate to her
            own qubit: nothing for 00, X for 01, Z for 10, Z then X for 11.
            Part 04&apos;s self check showed that an X on either qubit turns Φ+
            into Ψ+, and the other choices reach the remaining two Bell states.
          </p>
          <p>
            She sends Bob her single qubit, so he now holds both halves. The
            four Bell states are orthogonal, which means one measurement can
            tell them apart with certainty. Bob reads which one he has and
            recovers both bits.
          </p>
          <p>
            One qubit crossed the room and two bits arrived. The pair was used
            up doing it, so two more bits need a fresh pair. That is what it
            means to call entanglement a resource: it is made by a two qubit
            gate, it can be stored, and it is gone once spent. Teleportation
            and entanglement based key distribution spend it the same way.
          </p>
          <p>
            Step through it in Fig. 9, below. Pick 01 and press Next: Alice
            applies X and the pair becomes Ψ+. Press Next until the last step,
            and Bob&apos;s table reads 1.00 on Ψ+ and 0.00 on the other three.
            Before you pick 11, predict which Bell state it makes, then check.
          </p>
        </Prose>

        <Rail>
          <Trap
            claim="Superdense coding sends two bits using nothing but one qubit."
            truth="It uses one qubit and half of a pair that was distributed earlier. Count everything that crossed the room and it is two qubits for two bits. What is remarkable is that half of the cost can be paid in advance, before the message exists."
          />

          <Takeaway>
            A shared pair plus one qubit carries two bits. The pair is spent doing
            it, which is what makes entanglement a resource rather than a
            property.
          </Takeaway>
        </Rail>
        </Split>

        <Figure
          id="dense"
          label="Two bits on one qubit"
          wide
          caption="Pick two bits and step through. Alice only ever touches her own qubit, and that alone moves the pair between the four Bell states. Bob can separate those four with certainty because they are orthogonal, so exactly one row reads 1.00 and the other three read 0.00."
        >
          <SuperdenseCoding />
        </Figure>

        <SelfCheck
          question="Alice applies her gate before she has decided which bits to send. Does the protocol still work?"
          answer="No, because the gate is the message. What can happen in advance is the sharing of the pair, which carries no information at all and is why this is useful: the expensive part of the channel is paid for at a quiet moment, and the message itself costs one qubit."
        />
      </Part>
      )}

      {/* 10 */}
      {show('part-traps') && (
      <Part
        id="part-traps"
        index={10}
        eyebrow="The chapter on one page"
        title="Every state in the chapter, and every claim"
        lede="Which of the chapter's states are entangled, and how would you tell? Compare the |++⟩ and Φ+ rows of Fig. 10 first, then read each claim beside the part that showed it."
      >
        <Figure
          id="catalogue"
          label="Eight states, tested two ways"
          wide
          caption="Compare the |++⟩ row with the Φ+ row. Both are fifty fifty on each qubit, so nothing local separates them. The correlation columns do, and so does the |r| column. Press The product test for the one number that decides it."
        >
          <EntangleTable />
        </Figure>

        <Split>
        <FoundationsRecap
          caption="Entanglement, claim by claim."
          rows={[
            { claim: 'Two qubits are one list of four amplitudes.', rests: 'Part 01 and Fig. 1: α|00⟩ + β|01⟩ + γ|10⟩ + δ|11⟩.' },
            { claim: 'A pair is entangled exactly when αδ − βγ is not zero.', rests: 'Part 02 and Fig. 2: every product state gives zero.' },
            { claim: 'A CNOT entangles only a control that is in superposition.', rests: 'Part 03 and Fig. 3: linearity acts on each term of the sum.' },
            { claim: 'The four Bell states are all maximally entangled.', rests: 'Part 04 and Fig. 4: one recipe, H then CNOT, then at most X and Z.' },
            { claim: 'Each half of a Bell pair has no state of its own.', rests: 'Part 05 and Fig. 5: both Bloch arrows shrink to length 0.' },
            { claim: 'Measuring one half settles the other and spends the entanglement.', rests: 'Part 06 and Fig. 6: the meter drops to zero.' },
            { claim: 'No message travels: each side alone sees a fair coin.', rests: 'Part 07 and Fig. 7: Bob’s bars never move.' },
            { claim: 'A Bell pair wins the CHSH game about 85% of the time, above the 75% ceiling.', rests: 'Part 08 and Fig. 8: sixteen prepared plans, none above three cases in four.' },
            { claim: 'A shared pair plus one qubit carries two bits, once.', rests: 'Part 09 and Fig. 9: superdense coding.' },
          ]}
        />

        <Rail>
          <Takeaway>
            Four amplitudes, one test, and one consequence. If αδ does not equal
            βγ, the pair does not come apart, neither half has a state of its own,
            and the correlations that follow are beyond anything a prepared list
            could arrange.
          </Takeaway>

          <SelfCheck
            question="What single fact explains the shrunken Bloch arrows and the Bell game score at once?"
            answer="That the state belongs to the pair and not to the parts. There is nothing local to draw, so the arrows are zero. There is nothing local carrying an answer, so no prepared list exists. The only thing there is to describe is the relationship, which is exactly what the correlation columns measure."
          />
        </Rail>
        </Split>

      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>One qubit, completely. Two qubits, and the thing that only appears once there are two. That is the whole of what the rest of the curriculum is built from, and Course 2 starts on it with <LessonLink id="multi_qubit_system" />.</>}
        settled={[
          'Write a two qubit state and test by hand whether it factors.',
          'Build all four Bell states, and say what distinguishes them.',
          'Explain why each half of an entangled pair has no state of its own.',
          'Say why entanglement carries no message, and where the correlation actually lives.',
          'State what the Bell game rules out, and why 75% is a ceiling. The lab plays it with four measurement settings.',
        ]}
        deferred={[
          {
            k: 'Teleportation',
            v: <>Three qubits, and the protocol that moves a state Alice cannot even look at. It is <LessonLink id="quantum_teleportation" /> in Course 2, after <LessonLink id="multi_qubit_system" /> and <LessonLink id="superdense_coding" />, and this chapter is the whole of what it needs.</>,
          },
          {
            k: 'More than two',
            v: <>Three qubits can be entangled in genuinely different ways, and the neat single number from part 02 stops being enough. That is in <LessonLink id="multi_qubit_system" />.</>,
          },
          {
            k: 'Error correction',
            v: 'Entanglement is how one logical qubit is spread across many physical ones, so that a local error damages none of them enough to matter.',
          },
          {
            k: 'Decoherence',
            v: <>A qubit entangling with its surroundings by accident is exactly what noise is. <LessonLink id="measurement" /> described it as the environment measuring a qubit without telling you, and this chapter is why that is the right description.</>,
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

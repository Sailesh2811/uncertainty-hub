import MathText from '../MathText.jsx'
import SectionRail from '../SectionRail.jsx'
import {
  ChapterRoot,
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
  Row,
} from './Chapter.jsx'
import { chapterPagesFor, partIdsOnPage } from './chapterPages.js'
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
  { k: 'Assumes', v: 'Chapters 1 to 4. Amplitudes, gates, the Born rule, and what a measurement leaves behind.' },
  { k: 'Reading', v: 'Five short pages, about 35 minutes in total, plus the lab' },
  { k: 'Figures', v: '10, all of them live' },
  { k: 'Practice', v: 'Three worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a five question check' },
]

export default function Entanglement({ page = 0 }) {
  const pages = chapterPagesFor('entanglement')
  const current = pages[Math.min(Math.max(page, 0), pages.length - 1)]
  const onPage = partIdsOnPage(current)
  const show = (id) => onPage.has(id)
  const isFirstPage = current === pages[0]
  const isLastPage = current === pages[pages.length - 1]

  const rail = [
    { id: isFirstPage ? 'chapter-open' : 'chapter-page-open', label: isFirstPage ? 'Open' : 'Start' },
    ...current.parts,
    ...(isLastPage
      ? [{ id: 'simulation', label: 'Lab' }, { id: 'quiz', label: 'Check' }]
      : []),
  ]

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} />

      {!isFirstPage && (
        <header className="chapter-page-open" id="chapter-page-open">
          <p className="chapter-page-open-eyebrow">
            Entanglement · Part {pages.indexOf(current) + 1} of {pages.length}
          </p>
          <h1 className="chapter-page-open-title">{current.title}</h1>
          <p className="chapter-page-open-lede">{current.lede}</p>
        </header>
      )}

      {isFirstPage && (
      <ChapterCover
        eyebrow="Beginner · Chapter 5"
        title="Entanglement"
        lede="Four chapters have described one qubit completely. This one needs two, and the reason is that a pair can be in a state that is not made of two states. When that happens you can know everything about the pair and nothing at all about either half. That is not a figure of speech, and by the end of this chapter you will have computed it."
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
        lede="Not two amplitudes each. Four, belonging to the pair, and that difference is the whole chapter."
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
            non zero amplitude. Sometimes they are not, and part 02 is about
            telling the difference.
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
        <Takeaway>
          Two qubits are described by one list of four numbers, not two lists of
          two. Whether that list can be taken apart again is the question this
          chapter answers.
        </Takeaway>

        <Trap
          claim="n qubits means n separate states to keep track of."
          truth="It means 2ⁿ amplitudes for the register as a whole. Three qubits take eight, ten take 1024, and this is the growth chapter 3 measured. The point here is that those amplitudes belong to the group, which is what makes entanglement possible at all."
        />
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
        lede="Multiply the outside pair, multiply the inside pair, subtract. Zero means the pair comes apart."
      >
        <Split>
        <Prose>
          <p>
            Suppose the two qubits are genuinely independent, with A in some
            state and B in another. Then the four amplitudes of the pair are
            just the products of theirs.
          </p>
          <MathText
            value="(a|0\rangle + b|1\rangle) \otimes (c|0\rangle + d|1\rangle) = ac|00\rangle + ad|01\rangle + bc|10\rangle + bd|11\rangle"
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
            The figure hands you both dials and lets you try. It is worth
            actually trying, because failing at it is more convincing than
            reading the algebra above.
          </p>
        </Prose>

        <Figure
          id="product"
          label="Every product state, and the number that gives it away"
          caption="The two dials build every state that is genuinely two qubits. Aim for the Φ+ column and watch what happens: fixing two of the amplitudes always breaks the other two. The number at the bottom explains why, and it stays at 0.00 at every setting of both dials."
        >
          <ProductTest />
        </Figure>
        </Split>

        <Row>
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

        <Takeaway>
          Entangled means the four amplitudes do not come from multiplying two
          pairs. One subtraction decides it, and being random has nothing to do
          with it.
        </Takeaway>
        </Row>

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
        title="One gate can entangle, and only because of linearity"
        lede="Not because CNOT is mysterious. On basis states it is entirely classical. The superposition is what does the work."
      >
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
            pair is still |00⟩, still separable, still boring.
          </p>
          <p>
            Now put an H on the control first, so the control is 0 and 1 at
            once with amplitude 0.71 each. Chapter 2's rule was that a gate acts
            on a sum term by term, so the CNOT does both jobs at the same time:
            in the half where the control is 0 it leaves B alone, and in the
            half where the control is 1 it flips B.
          </p>
          <MathText
            value="\text{CNOT}\,\tfrac{1}{\sqrt{2}}(|00\rangle + |10\rangle) = \tfrac{1}{\sqrt{2}}(|00\rangle + |11\rangle)"
            display
          />
          <p>
            The result has α = δ = 0.71 and β = γ = 0, so the test from part 02
            gives 0.5 and the pair is entangled. Nothing spooky was introduced.
            A linear gate acted on a superposition, which is the same mechanism
            that made interference work two chapters ago.
          </p>
        </Prose>

        <Figure
          id="cnot"
          label="The same gate, twice, doing different jobs"
          wide
          caption="Both lanes start at |00⟩ and both end with the same CNOT. The only difference is the first gate. Step them together and watch the meter under each: the left lane never leaves zero, and the right lane jumps to 1.00 the moment the CNOT runs."
        >
          <CnotEntangler />
        </Figure>

        <Row>
        <RealWorld title="Two qubit gates are the hard ones">
          <p>
            On real hardware a single qubit gate is a pulse on one qubit and is
            comfortably the easy case. A two qubit gate has to make two qubits
            interact in a controlled way, takes roughly ten times longer, and is
            usually ten times noisier. Almost every number quoted about how good
            a quantum computer is comes down to its two qubit gate error rate,
            because those are the gates that make entanglement and entanglement
            is what a classical computer cannot follow.
          </p>
        </RealWorld>

        <Trap
          claim="Any circuit on two qubits produces entanglement."
          truth="Only a two qubit gate can, and even then only if it acts on something in superposition. CNOT on |00⟩ leaves |00⟩. A wall of H gates on ten qubits produces a huge superposition with no entanglement in it at all."
        />
        </Row>

        <Takeaway>
          Entanglement needs a two qubit gate acting on a superposed control.
          Both halves of that sentence are required, and neither is exotic.
        </Takeaway>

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
        lede="Four maximally entangled states, built from the same two gates plus at most one more."
      >
        <Split>
        <Prose>
          <p>
            The state you just built has a name, Φ+, and it has three siblings.
            Together they are the Bell states, and they are the most entangled
            two qubits can be.
          </p>
          <MathText
            value="|\Phi^\pm\rangle = \tfrac{1}{\sqrt{2}}(|00\rangle \pm |11\rangle), \qquad |\Psi^\pm\rangle = \tfrac{1}{\sqrt{2}}(|01\rangle \pm |10\rangle)"
            display
          />
          <p>
            All four come from the same circuit. H on the first qubit, CNOT,
            and then at most one extra gate on one qubit to pick which sibling
            you get. That is worth remembering as a recipe rather than as four
            separate formulas.
          </p>
          <p>
            Now the interesting part, and the one part 08 will need. Compare Φ+
            with Ψ+. Asked the 0 or 1 question, Φ+ always gives matching answers
            and Ψ+ always gives opposite ones. That is a difference you could
            imagine explaining by the pair having agreed in advance.
          </p>
          <p>
            Now compare Φ+ with Φ−. Asked the 0 or 1 question they behave
            identically: both always match. Asked the + or − question, Φ+ always
            matches and Φ− always differs. Two states that agree perfectly about
            one question and disagree perfectly about another are much harder to
            explain with a list of answers written down in advance, and part 08
            shows that it cannot be done at all.
          </p>
        </Prose>

        <Figure
          id="bell"
          label="Four states, one circuit"
          caption="Pick a sibling and read the last node of the circuit: that is the only thing that changed. The two correlation rows are the useful part. Φ+ and Φ− are identical in the first row and opposite in the second, which is the pattern the Bell test in part 08 turns into a number."
        >
          <BellFour />
        </Figure>
        </Split>

        <Row>
        <Takeaway>
          One recipe, four states, all maximally entangled. Perfect disagreement
          carries exactly as much entanglement as perfect agreement.
        </Takeaway>

        <Trap
          claim="Φ+ is entangled because the answers match."
          truth="Ψ+ always gives opposite answers and is just as entangled. Matching is one particular correlation, not the definition. The meter in the figure reads 1.00 for all four."
        />
        </Row>

        <SelfCheck
          question="Starting from Φ+, which single gate gives you Ψ+?"
          answer="An X on either qubit. X on B sends |00⟩ to |01⟩ and |11⟩ to |10⟩, giving (|01⟩ + |10⟩)/√2. Note that one local gate, on one half, moved the pair between two different Bell states. Part 09 is built entirely on that."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-half') && (
      <Part
        id="part-half"
        index={5}
        eyebrow="The strangest true sentence in the chapter"
        title="Each half has no state of its own"
        lede="You can know the pair exactly and have nothing to write down for either qubit. Here is that happening on a dial."
      >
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
            Chapter 1 put every state of a qubit on the surface of the Bloch
            sphere, and every state in four chapters has been a point on that
            surface, an arrow of length 1. Half of a Bell pair is an arrow of
            length 0. It is the centre of the sphere, and the centre is not a
            state in the sense the course has used the word so far.
          </p>
          <p>
            What sits there is called a maximally mixed qubit. Measure it in any
            basis you like, Z or X or Y or anything in between, and you get an
            even split. Chapter 4's tomography would spend a million shots and
            come back with three averages of zero.
          </p>
          <p>
            The dial in the figure runs from a product state through to a Bell
            state continuously. As the entanglement meter rises, both arrows
            shorten, and they reach the centre exactly when the meter reaches 1.
            The information does not go missing. It moves from the parts into
            the relationship.
          </p>
        </Prose>

        <Figure
          id="half"
          label="Turn the dial and watch both arrows disappear"
          wide
          caption="At either end of the dial the pair is a product state, both arrows are full length, and the meter reads zero. In the middle the meter reads 1 and both arrows have shrunk to the centre of their spheres. The pair is exactly known at every setting."
        >
          <EachHalf />
        </Figure>

        <Row>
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
              do: 'Chapter 1: the height on the sphere is set by P(0), and the sideways position by the + or − odds.',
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

        <Takeaway>
          A Bell pair is exactly known and its halves are not. Complete
          knowledge of a whole with no knowledge of the parts is the thing
          classical physics has no room for.
        </Takeaway>
        </Row>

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
        lede="Every measurement so far took the whole register. This one takes half, and leaves the other half alive."
      >
        <Split>
        <Prose>
          <p>
            Take a Φ+ pair and measure only the first qubit, in the 0 or 1
            question. Chapter 4's rule applies unchanged: you get one answer,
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
            Notice the meter in the figure as well. Measuring one half drops the
            entanglement to zero. The pair afterwards is two ordinary qubits
            with ordinary values, and the entanglement has been spent.
          </p>
        </Prose>

        <Figure
          id="partial"
          label="One press, two consequences"
          caption="Both halves read an even split before the press. Afterwards the half you measured has an answer, the half you did not has a certainty, and the meter has dropped to zero. Preparing a fresh pair is the only way to get the entanglement back."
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
        title="It is not a telephone"
        lede="The correlation is real and it is instant. Neither of those facts lets you send anything, and here is why in numbers."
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
            is a theorem rather than a practical difficulty, and the figure lets
            you check it against every option Alice has.
          </p>
          <p>
            So where is the correlation? In the comparison. Put Alice's list of
            results next to Bob's and they match perfectly. Neither list on its
            own carries any information at all, and getting them into the same
            place needs an ordinary message travelling at ordinary speed.
          </p>
          <p>
            That is the general shape of every use of entanglement in this
            course. The pair does something no classical resource could, and
            cashing it in always requires a classical message as well.
          </p>
        </Prose>

        <Figure
          id="signal"
          label="Everything Alice can do, and the one thing Bob sees"
          caption="Work down Alice's list and watch Bob's bars. They do not move, at any setting, and the shot counter wobbles only as much as chapter 4's square root allows. The table underneath says where the correlation is instead: in the row that needs both records at once."
        >
          <NoSignalling />
        </Figure>
        </Split>

        <Row>
        <RealWorld title="Quantum key distribution needs the phone call too">
          <p>
            A real key distribution run has the two ends measuring shared pairs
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
        eyebrow="The claim that cannot be argued away"
        title="The correlations are stronger than any prepared list"
        lede="The last defence of the classical picture is that the answers were fixed in advance. This is the experiment that closes it."
      >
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
            both questions were 1, and agree otherwise.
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
            That number is the same cos² that has appeared in every chapter of
            this course, evaluated at the angle halfway between Alice's two
            choices and Bob's. Beating 75% is not a matter of a better plan. It
            means there was no list.
          </p>
        </Prose>

        <Figure
          id="game"
          label="Play it both ways"
          wide
          caption="The classical strategy is the best of the sixteen, and it stops dead at three cases in four. The Bell pair passes that line and settles near 85%. Read the per case column to see how: the classical rule wins three cases outright and loses the fourth completely, while the pair wins about 85% of every case, and 85% four times beats 100% three times."
        >
          <BellGame />
        </Figure>

        <Row>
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
        </Row>

        <Takeaway>
          Above 75% there is no list. The answers were not decided when the pair
          was made, and no story in which they were can reproduce what a Bell
          pair does.
        </Takeaway>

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
        title="Entanglement is a resource, and it gets used up"
        lede="Two classical bits carried by one qubit, using a pair that was shared before either bit existed."
      >
        <Prose>
          <p>
            Everything so far has been about what entanglement is. This part is
            about what it buys, and the example fits in the two qubits this
            chapter already has.
          </p>
          <p>
            Alice and Bob share a Φ+ pair, made at any time in the past. Later,
            Alice decides on two classical bits she wants to send. She applies
            one gate to her own qubit: nothing for 00, X for 01, Z for 10, or
            both for 11. Part 04 showed what that does, and it moves the pair
            between the four Bell states.
          </p>
          <p>
            She sends Bob her single qubit. He now holds both halves, and the
            four Bell states are perfectly distinguishable from one another, so
            he reads out which one he has and recovers both bits with certainty.
          </p>
          <p>
            One qubit crossed the room and two classical bits arrived. That is
            superdense coding, and it does not break anything: the other qubit
            crossed earlier, and the pair was consumed in the process. Two more
            bits need a fresh pair.
          </p>
          <p>
            That last sentence is the part worth carrying forward. Entanglement
            behaves like fuel. It is made by a two qubit gate, it can be stored,
            spending it does something no classical resource could, and once
            spent it is gone. Teleportation, error correction and quantum key
            distribution are all accounting problems in the same currency.
          </p>
        </Prose>

        <Figure
          id="dense"
          label="Two bits on one qubit"
          wide
          caption="Pick two bits and step through. Alice only ever touches her own qubit, and that alone moves the pair between the four Bell states. Bob can separate those four with certainty because they are orthogonal, so exactly one row reads 1.00 and the other three read 0.00."
        >
          <SuperdenseCoding />
        </Figure>

        <Row>
        <Takeaway>
          A shared pair plus one qubit carries two bits. The pair is spent doing
          it, which is what makes entanglement a resource rather than a
          property.
        </Takeaway>

        <Trap
          claim="Superdense coding sends two bits using nothing but one qubit."
          truth="It uses one qubit and half of a pair that was distributed earlier. Count everything that crossed the room and it is two qubits for two bits. What is remarkable is that half of the cost can be paid in advance, before the message exists."
        />
        </Row>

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
        eyebrow="Before the lab"
        title="Every state in the chapter, and four beliefs to leave"
        lede="The states side by side, then the misreadings that survive a first pass."
      >
        <Figure
          id="catalogue"
          label="Eight states, tested two ways"
          wide
          caption="Compare the |++⟩ row with the Φ+ row. Both are fifty fifty on each qubit, so nothing local separates them. The correlation columns do, and so does the |r| column. Press the second button for the one number that decides it."
        >
          <EntangleTable />
        </Figure>

        <Row cols={2}>
        <Trap
          claim="Entangled qubits are just correlated, like a pair of gloves in two boxes."
          truth="Gloves carry an answer written before they were boxed, and part 08 shows that no such writing can produce what a Bell pair produces. The gloves also only answer one question. A Bell pair is correlated in every basis at once."
        />

        <Trap
          claim="Measuring one qubit instantly changes the other."
          truth="It changes the description of the pair. The other qubit's own statistics are unchanged and its owner can detect nothing, which is why this is not a signal. Say the pair collapsed, not that the far qubit was altered."
        />

        <Trap
          claim="Random qubits are entangled qubits."
          truth="|++⟩ is as random as a state can be and completely separable. Entanglement is about whether the pair factors, not about how unpredictable each qubit is. The test in part 02 is the one that tells you."
        />

        <Trap
          claim="Entangled qubits each have their own state, we just cannot see it."
          truth="Each half is at the centre of its Bloch sphere, which is a different situation from a state we happen not to know. Part 08 rules out the hidden state reading directly rather than by preference."
        />
        </Row>

        <Takeaway>
          Four amplitudes, one test, and one consequence. If αδ does not equal
          βγ, the pair does not come apart, neither half has a state of its own,
          and the correlations that follow are beyond anything a prepared list
          could arrange.
        </Takeaway>

        <SelfCheck
          question="What single fact explains the shrunken Bloch arrows, the failure of the glove picture, and the Bell game score at once?"
          answer="That the state belongs to the pair and not to the parts. There is nothing local to draw, so the arrows are zero. There is nothing local carrying an answer, so no prepared list exists. And the only thing there is to describe is the relationship, which is exactly what the correlation columns measure."
        />
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="End of chapter 5, and of the beginner track"
        lede="One qubit, completely. Two qubits, and the thing that only appears once there are two. That is the whole of what the rest of the course is built from."
        settled={[
          'Write a two qubit state and test by hand whether it factors.',
          'Build all four Bell states, and say what distinguishes them.',
          'Explain why each half of an entangled pair has no state of its own.',
          'Say why entanglement carries no message, and where the correlation actually lives.',
          'State what the Bell game rules out, and why 75% is a ceiling.',
        ]}
        deferred={[
          {
            k: 'Teleportation',
            v: 'Three qubits, and the protocol that moves a state Alice cannot even look at. It is the next track, and this chapter is the whole of what it needs.',
          },
          {
            k: 'More than two',
            v: 'Three qubits can be entangled in genuinely different ways, and the neat single number from part 02 stops being enough.',
          },
          {
            k: 'Error correction',
            v: 'Entanglement is how one logical qubit is spread across many physical ones, so that a local error damages none of them enough to matter.',
          },
          {
            k: 'Decoherence',
            v: 'A qubit entangling with its surroundings by accident is exactly what noise is. Chapter 4 called the environment an uninvited measurement, and this chapter is why that is the right description.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

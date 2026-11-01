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
import TheQuestion from './figures/TheQuestion.jsx'
import CollapseStep from './figures/CollapseStep.jsx'
import RotateToZ from './figures/RotateToZ.jsx'
import AxisDial from './figures/AxisDial.jsx'
import Polarizers from './figures/Polarizers.jsx'
import RepeatChain from './figures/RepeatChain.jsx'
import ShotNoise from './figures/ShotNoise.jsx'
import Tomography from './figures/Tomography.jsx'
import NoCloning from './figures/NoCloning.jsx'
import Rewind from './figures/Rewind.jsx'
import MeasureTable from './figures/MeasureTable.jsx'
import FoundationsRecap from './figures/FoundationsRecap.jsx'
import './chapters.css'

/**
 * Measurement, the fourth chapter, and the one with the most already said
 * about it before it starts.
 *
 * Chapter 1 taught collapse, the Born rule as |alpha|^2 and one bit per shot.
 * The polarizer chain now lives here, in part 04. Chapter 3 taught that superposition is relative to the
 * question. A chapter that repeats either of those is a waste of the reader's
 * evening, so this one is built out of the parts those two deliberately left
 * open:
 *
 *  - The Born rule written as an overlap rather than as |alpha|^2, which is
 *    the only form that can compute anything about a measurement that is not
 *    the usual one. Chapter 1's version is the special case, and saying so is
 *    part 01's job.
 *  - The post measurement state as a rule rather than as a picture. Chapter 1
 *    said "left at the pole". Part 02 says which pole, why the leftover state
 *    and the answer are the same object, and what renormalising means.
 *  - What a basis is on real hardware, which is a rotation in front of the one
 *    readout the machine has. This is the part that turns three chapters of
 *    "put an H before the measurement" into an instruction with a reason.
 *  - The measurement axis as a dial, so Z and X stop being two kinds of thing.
 *  - Repeatability, tested until it breaks. The flat version of the rule
 *    leaves a reader believing a measured qubit has a settled value, which is
 *    the classical picture the course spent three chapters removing.
 *  - Shot statistics and tomography, which together answer the question
 *    chapter 1 raised and could not yet answer: how does anyone learn a state
 *    at all, given that looking destroys it.
 *  - No cloning, proved rather than asserted. The argument needs only
 *    linearity, which chapter 2 already taught, and a reader who watches the
 *    contradiction appear owns the result instead of filing it.
 *
 * Part 09 is placed last of the arguments on purpose. Irreversibility is the
 * one claim that sounds like an axiom, and by the time it lands the reader has
 * watched a measurement erase a phase, break a repeat, and defeat a copier.
 *
 * Voice: as chapters 1 to 3. Short sentences, plain words, terms defined where
 * they first matter, and no em dashes anywhere a reader sees.
 */

/* The figure order, which is where figure numbers come from. Keep it in step
   with the JSX below. */
const FIGURES = [
  'question', 'collapse', 'rotate', 'axis', 'polarizers', 'repeat', 'shots',
  'tomography',
  'cloning', 'rewind', 'catalogue',
]

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="qubits_states" />, <LessonLink id="single_gates" /> and <LessonLink id="superposition" />: the Born rule, phase, gates, and superposition relative to a basis.</> },
  { k: 'Figures', v: '11, all of them live' },
  { k: 'Practice', v: 'Three worked examples, at least one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

export default function Measurement({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('measurement', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="measurement"
        title="Measurement"
        lede="Measurement is the only step in a quantum computer that cannot be undone, and it is the only step that produces anything you can read. This chapter treats it as an operation with rules rather than as the moment the physics gets mysterious. A measurement is a question, the question has to be chosen, and choosing it is a gate you write down."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Compute the odds for any state in any basis, not just 0 or 1.</li>
            <li>Say what the qubit is left in, and why it is the answer you got.</li>
            <li>Write the gate that turns a chosen basis into one a machine can read.</li>
            <li>Explain why a state cannot be copied, from linearity alone.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-question') && (
      <Part
        id="part-question"
        index={1}
        eyebrow="The rule, in the form that works"
        title="A measurement is a question you choose"
        lede="If a measurement can ask something other than 0 or 1, what sets the odds? The Born rule from Qubits and Quantum States, written so it works for every question."
      >
        <Split>
        <Prose>
          <p>
            A measurement has a fixed list of answers it can give, and that
            list is called a basis. For one qubit the list always has two
            entries, and each entry is itself a state. The usual list is |0⟩
            and |1⟩, called the Z basis, and its question is "is it 0 or 1".
            The list |+⟩ and |−⟩ is the X basis, and its question is "is it +
            or −".
          </p>
          <p>
            The probability of an answer is the squared size of the overlap
            between the state and that answer.
          </p>
          <MathText value="P(k) = |\langle k|\psi\rangle|^2" display />
          <p>
            The angled bracket is an inner product, also called the overlap.
            Written out it is one multiplication per amplitude, added up. Below,
            k₀ and k₁ are the answer's two amplitudes, and they are conjugated
            first. Conjugating means flipping the sign of the imaginary part,
            and for real amplitudes it does nothing at all.
          </p>
          <MathText
            value="\langle k|\psi\rangle = \overline{k_0}\,\alpha + \overline{k_1}\,\beta"
            display
          />
          <p>
            Put |0⟩ in as the answer and this reduces to α, so P(0) is |α|²
            and you are back to <LessonLink id="qubits_states" />. That is the point worth taking from
            this part. The general rule is not a harder rule. It is the same
            rule with the question written down instead of assumed.
          </p>
          <p>
            Try it in Fig. 1. Pick |+⟩ and ask in Z: both rows of the Squared
            column read 0.50. Before you switch the question to X, guess: will
            the same state look more random, or less? Switch and look. One row
            jumps to 1.00 and the other drops to 0.00. You did nothing to the
            state. You only changed the question.
          </p>
          <p>
            Every measurement later in the course that is not a plain 0 or 1
            readout is this formula with a different |k⟩.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="question"
            label="One rule, three questions"
            caption="Pick a state on the left and a question on the right. The Amplitude column is the overlap being taken, and the Squared column squares it. In the Z basis the overlaps are exactly α and β, which is why Qubits and Quantum States never had to mention a basis."
          >
            <TheQuestion />
          </Figure>

          <Takeaway>
            There is no such thing as measuring a qubit. There is only measuring
            it in some basis, and the basis is your choice, not the qubit's.
          </Takeaway>
        </Rail>
        </Split>

        <Worked
          title="P(+) for a biased state"
          question={<MathText value="\text{Measure } 0.6|0\rangle + 0.8|1\rangle \text{ in the X basis}" display />}
          steps={[
            {
              do: 'Write the answer you are asking about. |+⟩ is 0.71 |0⟩ + 0.71 |1⟩.',
              why: 'The answer is a state, and you need its two amplitudes to take an overlap with it.',
            },
            {
              do: 'Overlap: (0.71)(0.6) + (0.71)(0.8) = 0.43 + 0.57 = 0.99.',
              why: 'Both amplitudes are real, so conjugating changes nothing and this is ordinary arithmetic.',
            },
            {
              do: 'Square it. 0.99² = 0.98.',
              why: 'The Born rule. The overlap is an amplitude, not a probability, and the squaring is the step people skip.',
            },
            {
              do: 'Check the other answer. ⟨−|ψ⟩ = (0.71)(0.6) − (0.71)(0.8) = −0.14, and 0.14² = 0.02.',
              why: 'The two probabilities have to add to 1, and 0.98 + 0.02 does.',
            },
          ]}
          answer={
            <span>
              P(+) = 0.98. In the Z basis the same state is 0.36 against 0.64,
              which is much closer to a coin flip. Same qubit, two questions,
              two very different pictures of how random it is.
            </span>
          }
        />

        <SelfCheck
          question="Why does Qubits and Quantum States never mention a basis, if every measurement needs one?"
          answer="Because it only ever used one, and when the answers are |0⟩ and |1⟩ the two overlaps are just α and β. The rule was never different. The question was fixed and unstated, which is fine until you want to ask a different one."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-collapse') && (
      <Part
        id="part-collapse"
        index={2}
        eyebrow="What is left behind"
        title="The qubit is left holding the answer it gave"
        lede="When a measurement returns 0, what is left in the qubit? Not a damaged version of the old state, and not nothing. The answer itself, exactly."
      >
        <Split>
        <Prose>
          <p>
            <LessonLink id="qubits_states" /> said a measurement leaves the qubit at whichever pole the
            outcome named. Here is the rule that says so. Take the answer you
            got, keep only the part of the state pointing along it, and scale
            the result back up to length 1.
          </p>
          {/* `raw` skips MathText's repair pass, which rewrites |x> into \ket{x}
              with a regex that cannot cope with a bra and a ket sharing a bar.
              This string is already correct LaTeX and needs no repairing. */}
          <MathText
            value="|\psi'\rangle = \frac{|k\rangle\langle k|\psi\rangle}{|\langle k|\psi\rangle|}"
            raw
            display
          />
          <p>
            Look at what that expression actually is. The numerator is the
            answer |k⟩ multiplied by a number. Dividing by the size of that
            number leaves the answer with a size of 1. So the state afterwards
            is the answer, always, whatever went in. (At most it carries a
            global phase, which <LessonLink id="qubits_states" /> showed no measurement can see.)
          </p>
          <p>
            That is why a measurement is not a look at the qubit. Two different
            states that both happen to return 0 are left in the identical state
            afterwards, and nothing downstream can tell which one arrived. The
            measurement did not report on the qubit. It replaced it. Parts 04,
            05 and 09 all run on this one rule.
          </p>
          <p>
            Check it in Fig. 2. With Measure in Z selected, press Measure once
            and read the After panel. Before you press again, decide: can the
            second answer differ from the first? Press it a few times. The
            outcome never changes, because the state is already the answer.
            Press Prepare |+⟩ again and the randomness returns, because that
            builds a fresh |+⟩. Then switch to Measure in X: every press
            returns +, because |+⟩ is already an X answer.
          </p>
        </Prose>

        <Figure
          id="collapse"
          label="Before, outcome, after"
          caption="The After panel always holds the outcome as a state. In Z, press Measure repeatedly and watch the outcome stop changing, then press Prepare |+⟩ again and watch it start again. In X, |+⟩ is already an answer, so every press returns +. Nothing about the qubit remembers what it was before the first press."
        >
          <CollapseStep />
        </Figure>
        </Split>

        <Row>
        <Trap
          claim="Measurement damages the state, so what is left is a worse version of what was there."
          truth="What is left is a perfectly good state. It is just a different one, chosen by the answer rather than by you. |+⟩ measured as 0 becomes |0⟩, which is as clean and as usable as any state in the course."
        />

        <Takeaway>
          The outcome and the leftover state are the same object. That is the
          whole content of the collapse rule, and it is why a second identical
          measurement is worth nothing.
        </Takeaway>
        </Row>

        <SelfCheck
          question="Two different states are measured and both return 0. How does the next gate tell them apart?"
          answer="It cannot, because there is nothing to tell apart. Both are now |0⟩. Everything that distinguished them was in the amplitudes, and the measurement replaced those with the answer. This is the sense in which measurement destroys information: many inputs, one output."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-rotate') && (
      <Part
        id="part-rotate"
        index={3}
        eyebrow="What the machine actually does"
        title="Hardware reads only Z, so you rotate first"
        lede="Why does an H keep appearing just before a measurement? Because the hardware can ask only one question, and the H turns yours into it."
      >
        <Split>
        <Prose>
          <p>
            A superconducting chip reads each qubit with a readout circuit that
            answers one question: is the qubit 0 or 1? That is the Z
            measurement. The readout has no setting for any other basis.
          </p>
          <p>
            To measure in another basis, turn that basis onto Z first, then
            read out as usual. For the X basis the turn is a Hadamard: H sends
            |+⟩ to |0⟩ and |−⟩ to |1⟩. After the H, a readout of 0 means + and
            a readout of 1 means −.
          </p>
          <p>
            This H belongs to the measurement, not to the computation. A
            circuit diagram draws both kinds of H the same way, so only the
            author's intent tells them apart.
          </p>
          <p>
            The Y basis has the answers |+i⟩ and |−i⟩, which are 0.71 |0⟩ plus
            or minus 0.71i |1⟩ (the figure labels them i and −i). It needs two
            gates. S† removes the i first, turning |+i⟩ into |+⟩ and |−i⟩ into
            |−⟩. H then turns those onto |0⟩ and |1⟩. The table in the figure
            lists all three bases. Learn them as a set rather than deriving
            them each time.
          </p>
          <p>
            Watch the two lanes of Fig. 3. With |+⟩ and the X basis, the
            machine lane runs H and then a Z readout, and + comes back at 1.00.
            Now pick |+i⟩ and ask in Y. The machine lane grows to S† then H,
            and the i answer is the certain one. The written lane never
            changes shape. Only the machine lane does.
          </p>
        </Prose>

        <Figure
          id="rotate"
          label="What you write, and what runs"
          caption="One experiment, described twice. The left lane is the instruction you write. The right lane is what the machine runs, and it always ends in the same Z readout. The bars give the odds of each answer for the state and basis you pick. Pick Y to see the case that needs two gates."
        >
          <RotateToZ />
        </Figure>
        </Split>

        <Row>
        <RealWorld title="Reading a qubit is reading a resonator">
          <p>
            The readout does not touch the qubit directly. A weak microwave
            tone is sent to a resonator coupled to the qubit. The qubit's state
            shifts the resonator's frequency slightly, so the tone that comes
            out has a slightly different phase for 0 and for 1. That signal
            tells 0 from 1 and nothing else, so it is a Z measurement by
            construction. Every other question has to be turned into it first.
          </p>
        </RealWorld>

        <Takeaway>
          To measure in a basis, apply the gates that send that basis to |0⟩
          and |1⟩, then read out in Z. For X that is H. For Y it is S† then H.
        </Takeaway>
        </Row>

        <SelfCheck
          question="A circuit ends with H, then a measurement. Is that H part of the algorithm?"
          answer="You cannot tell from the gate alone. If the author is measuring in the X basis, the H changes the question. If the author is finishing an interference step, the H is part of the algorithm. Both run as the same instructions, so only a note from the author tells you which was meant."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-axis') && (
      <Part
        id="part-axis"
        index={4}
        eyebrow="Not two options, one dial"
        title="Any axis of the sphere is a legal question"
        lede="Z and X have names, so they look like the only two kinds of measurement. Are they? Every axis of the sphere is a question you can ask, and Z and X are two settings of one dial."
      >
        <Split>
        <Prose>
          <p>
            <LessonLink id="qubits_states" /> put every state of a qubit on a sphere. A measurement
            picks an axis through that sphere, and the two ends of the axis are
            the two answers. Z is the vertical axis, X is one horizontal one,
            and every other direction is available too.
          </p>
          <p>
            Call the chosen axis n̂, and call the answer at its far end +n̂. The
            probability of that answer depends on one number only, which is
            the angle between the state and that end.
          </p>
          <MathText value="P(+\hat{n}) = \cos^2(\theta/2)" display />
          <p>
            Here θ is the angle on the sphere between the state's arrow and the
            axis. Point them the same way and the answer is certain. Put them
            at right angles and it is an even split. Everything in between
            follows the curve smoothly.
          </p>
          <p>
            You have seen this shape before. It is the cos² from the
            interference curve in <LessonLink id="superposition" />, and it is
            the cos² of the Bloch sphere in <LessonLink id="qubits_states" />.
          </p>
          <p>
            One warning about the picture. The angle in the formula is halved
            because the sphere counts angles twice: |0⟩ and |1⟩ are opposite
            answers to the same question and sit 180 degrees apart on the
            sphere, not 90. The half is bookkeeping, not physics.
          </p>
          <p>
            Turn the dial in Fig. 4. The state starts at |+⟩, 90° from |0⟩,
            with the axis on Z, so the bars read 0.50 and 0.50. Press X axis:
            the angle between them drops to 0° and + becomes certain. Before
            you press 45° between them, guess whether + gets more likely or
            less than it was on Z. It reads 0.854. Then leave the axis where it
            is and drag the state instead. Any two settings with the same
            angle between them give the same odds.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="axis"
            label="Turn the state, or turn the question"
            caption="Two sliders and one formula. Moving either changes the odds in exactly the same way, because only the angle between them matters. Set them equal, or 180° apart, for certainty, and 90° apart for a fair coin. The named bases are just the round settings."
          >
            <AxisDial />
          </Figure>

          <Trap
            claim="Only Z and X measurements are real. The rest is mathematics."
            truth="Any axis is a real measurement and hardware performs them routinely. A rotation by whatever angle you like, followed by the ordinary readout, measures along the axis that the rotation carries onto Z. Variational algorithms, which tune gate angles to minimise a measured average, depend on exactly this."
          />
        </Rail>
        </Split>

        <Split>
        <Prose>
          <p>
            Light gives a version of this you can hold. A polarizing filter
            asks a photon one question: are you polarized along my axis? For
            light, the chance of a yes is cos² of the angle between the photon
            and the filter. That rule is called Malus's law. It is the Born
            rule for polarization, with no halving, because two polarizations
            at right angles are already opposite answers.
          </p>
          <p>
            Two filters at right angles pass no light at all. The first admits
            only horizontal photons, and the second asks for vertical ones, of
            which there are now none. Slide a third filter in between them at
            45° and light comes back.
          </p>
          <p>
            No ordinary sieve behaves like that. The middle filter is a
            measurement, so by part 02 a photon that passes it is left in the
            45° state. The last filter then asks a question 45° away instead
            of 90° away, and half the time the answer is yes.
          </p>
          <p>
            Run it in Fig. 5. Before you touch anything, decide: can adding a
            filter ever let more light through? Press Remove the middle filter
            and the output drops to nothing. Insert it again at 45° and 12.5%
            gets through. Then drag the middle filter toward 0° or 90°. As it
            lines up with either outer filter, the light fades back to nothing.
          </p>
        </Prose>

        <Figure
          id="polarizers"
          label="Three filters pass more than two"
          caption="Crossed filters pass nothing. Insert a third filter between them and 12.5% of the original light gets through. Each step uses cos² of the angle turned through. The middle filter is not only selecting photons. It is preparing a new polarization state."
        >
          <Polarizers />
        </Figure>
        </Split>

        <Row>
        <Trap
          claim="The middle filter lets light through because some photons were already diagonal."
          truth="Everything reaching it is horizontal, because the first filter prepared horizontal polarization. The diagonal photons leaving the middle filter were prepared by that middle measurement."
        />

        <Takeaway>
          Randomness is never a property of a state. It is a property of a state
          and an axis together, and either one can be moved to change it.
        </Takeaway>
        </Row>

        <SelfCheck
          question="A state sits 60 degrees from the measurement axis. What are the odds?"
          answer="cos²(30°) = 0.75 for the near end and 0.25 for the far end. Note the halving: 60 degrees on the sphere means a 30 degree angle inside the cosine. A common slip is to compute cos²(60°) = 0.25 and report the odds backwards."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-repeat') && (
      <Part
        id="part-repeat"
        index={5}
        eyebrow="A rule with a qualifier"
        title="Measure twice: same answer, same basis only"
        lede="Measure a qubit twice and do you get the same answer? Yes, inside one basis, and no as soon as a different question comes in between. The qualifier is the interesting half."
      >
        <Split>
        <Prose>
          <p>
            Measure a qubit in Z, get 0, measure it in Z again, get 0. That
            holds forever and follows from part 02: the first measurement left
            the qubit in |0⟩, and |0⟩ answers the Z question with certainty.
          </p>
          <p>
            It is tempting to summarise that as "the qubit now has a value".
            Test it. Measure Z, then X, then Z again. The final Z answer agrees
            with the first one only about half the time.
          </p>
          <p>
            Nothing strange happened. The X measurement in the middle is not a
            peek. It is a measurement, so by part 02 it left the qubit holding
            an X answer, and an X answer is an even split for the Z question.
            The first Z result was not stored anywhere for the third one to
            find.
          </p>
          <p>
            This is what a measurement costs. It does not add information to
            the qubit. It replaces
            whatever was there, including the results of your own earlier
            measurements.
          </p>
          <p>
            Fig. 6 runs 200 chains at a time and counts how often the last
            answer matches the first. Pick Z, Z: it matches in 100% of runs.
            Before you pick Z, X, Z, guess the rate. Then pick it, press Run
            200 more a few times, and watch the rate wobble around 50%. It
            never climbs back to 100%.
          </p>
        </Prose>

        <Figure
          id="repeat"
          label="Chains of measurements"
          caption="Every chain starts from |+⟩, so the first answer is a genuine coin flip. Pick Z, Z and the last answer matches the first every time. Pick Z, X, Z and the match rate drops to about a half: the final Z answer no longer depends on the first one."
        >
          <RepeatChain />
        </Figure>
        </Split>

        <Row>
        <Trap
          claim="Once measured, a qubit has a definite value."
          truth="It has a definite answer to the question that was asked. Ask a different question and it is undecided again, and asking that different question destroys the first answer. There is no underlying value that all questions are reading from."
        />

        <Takeaway>
          "Measurement is repeatable" needs the words "in the same basis"
          attached to it. Without them it says something false, and it says the
          exact thing the classical picture would predict.
        </Takeaway>
        </Row>

        <SelfCheck
          question="You measure Z and get 0, then measure X and get +. What will a third Z measurement give?"
          answer="0 or 1, with equal probability. The qubit is now |+⟩, which the Z question splits evenly. The 0 you got first is gone, and there is no sense in which the qubit is still 0 underneath."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-shots') && (
      <Part
        id="part-shots"
        index={6}
        eyebrow="How results are actually obtained"
        title="One shot is noise, so you run thousands"
        lede="How many runs does a probability need before it means anything? More than you would guess, because the error shrinks only with the square root of the number of runs."
      >
        <Split>
        <Prose>
          <p>
            A measurement returns one bit. A probability of 0.75 is not visible
            in one bit, so nobody runs a quantum circuit once. You run it a few
            thousand times, called shots, and the answer is the histogram.
          </p>
          <p>
            The accuracy improves, but slowly. An estimate from N shots is
            typically off by about one over twice the square root of N.
          </p>
          <MathText value="\text{error} \approx \frac{1}{2\sqrt{N}}" display />
          <p>
            Read what that costs. A hundred shots gets you to about 0.05. To
            halve the error to 0.025 you need four hundred shots, and to halve
            it again you need sixteen hundred. Every halving of the error costs
            four times the machine time.
          </p>
          <p>
            This is why shot counts appear in every quantum computing paper,
            and it is a real constraint on algorithms rather than an
            experimental detail. An algorithm whose answer is a small
            difference between two probabilities may need so many shots that
            the extra runs cancel the speedup it promised.
          </p>
          <p>
            See the cost in Fig. 7. It starts at 10 shots, where the band is
            wide. Before you press Run four times as many, guess: will four
            times the shots cut the error by four, or by two? Press it and read
            Expected error: 0.158, then 0.079, then 0.040. Each press halves
            it.
          </p>
          <p>
            Often the number you want from the shots is not one probability
            but one average. Give each 0 the value +1 and each 1 the value −1,
            then average those values over all the shots. That average is
            called the <b>expectation value</b> of Z, written ⟨Z⟩.
          </p>
          <MathText value="\langle Z\rangle = P(0) - P(1)" display />
          <p>
            ⟨Z⟩ runs from +1, for |0⟩, to −1, for |1⟩. An even split such as
            |+⟩ gives 0. The same recipe works in any basis: ⟨X⟩ counts + as +1
            and − as −1. Variational algorithms, which tune gate angles to make
            a measured average as small as possible, are built on this number.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="shots"
            label="The estimate closing in"
            caption="The state never changes. Only the shot count does. The shaded band is where an honest estimate should land, and at ten shots it is wide enough that a reading of 0.6 on a 0.75 state is ordinary luck rather than a broken theory."
          >
            <ShotNoise />
          </Figure>

          <RealWorld title="Why a result takes minutes, not microseconds">
            <p>
              A single run of a small circuit takes a few tens of microseconds,
              almost all of it readout and reset rather than gates. Eight
              thousand shots is therefore under a second of quantum time and
              several minutes of everything else: queueing, compilation, control
              electronics and data transfer. The quantum part is rarely the slow
              part.
            </p>
          </RealWorld>

          <Takeaway>
            Probabilities are only ever seen as frequencies, and a frequency
            costs shots. Four times the shots for twice the accuracy, always.
          </Takeaway>
        </Rail>
        </Split>

        <Worked
          title="From shot counts to an expectation value"
          question={<span>1000 shots in the Z basis return 700 zeros and 300 ones. What is ⟨Z⟩?</span>}
          steps={[
            {
              do: 'Turn counts into frequencies. P(0) ≈ 700/1000 = 0.70 and P(1) ≈ 0.30.',
              why: 'A frequency is the shot estimate of a probability, with the error from the formula above.',
            },
            {
              do: 'Subtract. ⟨Z⟩ ≈ 0.70 − 0.30 = 0.40.',
              why: 'Each 0 counts +1 and each 1 counts −1, so the average is the difference of the two frequencies.',
            },
            {
              do: 'Check the same thing from the counts directly: (700 − 300)/1000 = 0.40.',
              why: 'This is the form an experiment uses. Add +1 per zero and −1 per one, then divide by the shot count.',
            },
          ]}
          answer={
            <span>
              ⟨Z⟩ ≈ 0.40. Because ⟨Z⟩ = 2P(0) − 1, its shot error is twice the
              error on P(0), about 1/√N, so here roughly 0.03.
            </span>
          }
        />

        <SelfCheck
          question="You run 100 shots and see 47 zeros. Is the true probability 0.47?"
          answer="It is around 0.47, give or take about 0.05. That range comfortably includes 0.5, so this data cannot tell an even split from a slightly biased one. Deciding between them needs a few thousand shots, not a hundred."
        />

        <SelfCheck
          question="A state gives ⟨Z⟩ = 0.6. What is P(0)?"
          answer="0.8. ⟨Z⟩ = P(0) − P(1), and P(0) + P(1) = 1, so P(0) = (1 + ⟨Z⟩)/2 = (1 + 0.6)/2 = 0.8. A common slip is to read ⟨Z⟩ itself as a probability: 0.6 is an average of +1s and −1s, not a chance."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-tomography') && (
      <Part
        id="part-tomography"
        index={7}
        eyebrow="The question Qubits and Quantum States left open"
        title="How anyone ever learns what a state was"
        lede="If looking destroys a state, how does anyone check the state they built? Not by reading one qubit. By rebuilding it from three averages over many copies, and three is not a coincidence."
      >
        <Split>
        <Prose>
          <p>
            <LessonLink id="qubits_states" /> pointed out the imbalance and stopped there. A state has
            amplitudes with sizes and phases in them, a measurement returns one
            bit, and there is no operation anywhere that hands you α. So how
            does an experimenter ever check that the state they built is the
            state they wanted?
          </p>
          <p>
            By preparing it many times and asking all three questions. Measure
            a batch in Z, a batch in X and a batch in Y, and record the
            expectation value of each, as in part 06: ⟨Z⟩, ⟨X⟩ and ⟨Y⟩. Those
            three averages are exactly the three coordinates of the state's
            arrow on the Bloch sphere.
          </p>
          <MathText
            value="\vec{r} = (\langle X\rangle, \langle Y\rangle, \langle Z\rangle)"
            display
          />
          <p>
            Three is the right number because the arrow has three coordinates.
            One question leaves a whole circle of arrows consistent with the
            data. Two leave a pair, and the third picks one of them. A fourth
            question tells you nothing the first three did not. This procedure
            is called state tomography.
          </p>
          <p>
            Notice what it costs. Every shot destroys its qubit, so the state
            must be prepared afresh thousands of times. You never learn anything
            about the particular qubit you measured. You learn about the
            procedure that made it. For n qubits the number of question
            settings grows like 3ⁿ, and the number of averages to estimate
            like 4ⁿ. That is why full tomography stops being practical after
            about ten qubits, and why verifying a large quantum computer is a
            research problem in its own right.
          </p>
          <p>
            Rebuild one yourself in Fig. 8. Pick State A at 30 shots and read
            the arrow's length, which should be 1: it rarely is. Before you
            raise the budget, guess which row will wobble most. Step up to
            3,000 and the length closes on 1.000. Then press Reveal the state
            to lay the truth over your arrow. The true Y average is zero for
            every state here, and at a small budget the Y row wobbles well
            away from it. Spending shots on it is the only way to find out.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="tomography"
            label="Rebuilding a state from three averages"
            caption="Four hidden states and a shot budget. Each row is one question asked many times, and the bar is its average. The arrow on the right is built from those numbers alone. Raise the budget and it closes on the truth, and its length closes on 1."
          >
            <Tomography />
          </Figure>

          <Takeaway>
            A state is learned from many copies and three questions, never from
            one qubit. The thing you measure is the preparation, not the qubit in
            front of you.
          </Takeaway>
        </Rail>
        </Split>

        <Worked
          title="From three averages back to a state"
          question={<span>The three questions return ⟨X⟩ = 1, ⟨Y⟩ = 0 and ⟨Z⟩ = 0. What was the state?</span>}
          steps={[
            {
              do: 'Read ⟨Z⟩ = 0. The Z question is an even split, so P(0) = P(1) = 0.5 and both amplitudes have size 0.71.',
              why: 'The average is P(0) minus P(1). Zero means they are equal.',
            },
            {
              do: 'Read ⟨X⟩ = 1. The X question is certain, and it is certain on the + answer.',
              why: 'An average of exactly +1 means the first answer came back every single time.',
            },
            {
              do: 'That fixes the state as |+⟩, because |+⟩ is the state the X question is certain about.',
              why: 'Part 02: a state a question is certain about is one of that question’s answers.',
            },
            {
              do: 'Check ⟨Y⟩ = 0 against it. |+⟩ is split evenly by the Y question, so 0 is what it should read.',
              why: 'The third number is a consistency check here, but for a state with a phase in it, it is the only number that can see the phase.',
            },
          ]}
          answer={
            <span>
              |+⟩. Note that ⟨Z⟩ alone could not have told you this: |+⟩, |−⟩
              and |+i⟩ all give ⟨Z⟩ = 0, and it takes the other two questions to
              separate them.
            </span>
          }
        />

        <SelfCheck
          question="Why will measuring only in Z, however many shots you spend, never identify the state?"
          answer="Because ⟨Z⟩ is one number and the arrow has three. Every state on the horizontal circle of the sphere gives ⟨Z⟩ = 0, so |+⟩, |−⟩ and |+i⟩ are indistinguishable no matter how long you run. The other two questions are not extra confidence, they are missing information."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-cloning') && (
      <Part
        id="part-cloning"
        index={8}
        eyebrow="The obvious way out, closed"
        title="You cannot copy the qubit first"
        lede="If measuring destroys the state, why not copy it first and measure the copies? Everything above would be easier with a spare. A short proof shows no machine can make one."
      >
        <Split>
        <Prose>
          <p>
            Measurement destroys the state, so here is the obvious fix. Copy
            the qubit a thousand times, then measure the copies and keep the
            original. If that worked, tomography would be cheap and most of
            this chapter would be a curiosity.
          </p>
          <p>
            It cannot work, and the argument needs only one fact you already
            have: a gate acts on a sum term by term. That is the matrix
            multiplication from <LessonLink id="single_gates" />, and nothing else is required.
          </p>
          <p>
            Suppose a copier exists. It must send |0⟩ and a second qubit in |0⟩
            to two zeros, and |1⟩ and a second qubit in |0⟩ to two ones. Both are easy and a CNOT
            does exactly that.
          </p>
          <p>
            Now feed it |+⟩, which is a sum of |0⟩ and |1⟩. Acting term by
            term, the machine has no choice: it produces the sum of the two
            answers you already fixed, which is |00⟩ plus |11⟩ over root two.
          </p>
          <p>
            But two copies of |+⟩ would be |+⟩|+⟩, and multiplying that out
            gives equal amplitude on all four of |00⟩, |01⟩, |10⟩ and |11⟩. The
            two disagree on all four amplitudes, most visibly on |01⟩ and |10⟩,
            where one is zero and the other is not. No machine can produce both, so no
            machine copies an unknown qubit. This is the no cloning theorem.
          </p>
          <p>
            Step through Fig. 9. Steps 1 and 2 are the two cases you are free
            to define, and a CNOT handles both. Before you press 3, predict
            what the machine must do with |+⟩. Then press it. The What
            linearity forces row puts 0.71 on |00⟩ and |11⟩ and nothing on
            |01⟩ and |10⟩, while the row underneath, What copying would need,
            asks for 0.50 on all four.
          </p>
        </Prose>

        <Figure
          id="cloning"
          label="A copier, defined into a contradiction"
          caption="The first two steps are uncontroversial and a CNOT performs both. The third is decided by them, and it disagrees with what copying would need on every amplitude, most plainly on |01⟩ and |10⟩. What linearity produces instead is an entangled pair, which is the next lesson, Entanglement."
        >
          <NoCloning />
        </Figure>
        </Split>

        <Row>
        <RealWorld title="This is what makes quantum key distribution work">
          <p>
            Send a key as single photons prepared in randomly chosen bases. An
            eavesdropper cannot copy them to read later, and cannot measure them
            without choosing a basis, and a wrong choice disturbs the photon in
            a way the two ends can detect by comparing a sample. The security
            does not rest on a hard maths problem. It rests on this proof.
          </p>
        </RealWorld>

        <Trap
          claim="No cloning means quantum states cannot be moved or backed up."
          truth="They can be moved. Teleportation transfers a state exactly, and it obeys the theorem because the original is destroyed in the process. What is forbidden is ending up with two, not ending up with one somewhere else."
        />
        </Row>

        <SelfCheck
          question="A CNOT does copy |0⟩ and |1⟩ correctly. So why is it not a copier?"
          answer="Because a copier has to work on every state, and CNOT only works on those two. Feed it |+⟩ and it makes an entangled pair rather than two copies. It copies in one basis, which is exactly what a classical copier does, and that is not enough."
        />
      </Part>
      )}

      {/* 09 */}
      {show('part-oneway') && (
      <Part
        id="part-oneway"
        index={9}
        eyebrow="The one step with no inverse"
        title="Measurement is the one step you cannot undo"
        lede="Single Qubit Gates showed that every gate has an inverse. Does a measurement have one? No, and this part shows you exactly what it destroys."
      >
        <Split>
        <Prose>
          <p>
            The rule from <LessonLink id="single_gates" /> was that every gate is unitary, which means every
            gate has an inverse and no gate ever loses anything. Measurement is
            not a gate and does not obey that rule.
          </p>
          <p>
            The reason is part 02. Many different states return the answer 0,
            and every one of them is left as |0⟩. An operation that sends many
            inputs to one output has nothing to invert: given |0⟩ afterwards
            there is no rule that could say which state arrived.
          </p>
          <p>
            The figure shows it happening. Both lanes contain H, something, and
            H. On the left the something is nothing, and the two Hadamards
            cancel to give a certain 0. On the right the something is one
            measurement, and the certainty is gone.
          </p>
          <p>
            Before you look at the right lane of Fig. 10, predict: can the
            second H still undo the first with a measurement between them?
            Then press Run 200 more a few times. The left lane reads 0 at 1.00
            every time. The right lane hovers near 0.50 and 0.50.
          </p>
          <p>
            The measurement changed no probability at the moment it ran. Both
            lanes read an even split halfway through. What it destroyed was the
            relative phase between the two amplitudes, and that phase was the
            thing the second H needed in order to cancel the first.
          </p>
          <p>
            This is why most quantum algorithms have the shape they do. The
            interference steps happen first, while the amplitudes are intact,
            and the measurement is saved for the end, when there is nothing
            left to protect.
          </p>
        </Prose>

        <Figure
          id="rewind"
          label="One measurement, in the middle of a circuit that used to work"
          caption="Both lanes are H, then H, and both are an even split halfway through. The only difference is one measurement, and it turns a certain answer into a coin flip. Checking the halfway point cannot detect it, which is the whole problem."
        >
          <Rewind />
        </Figure>
        </Split>

        <Row>
        <Trap
          claim="An accidental measurement in the middle can be corrected later."
          truth="It cannot, and this is exactly what decoherence is. The environment measuring a qubit without telling you is the main obstacle to building a large quantum computer, and error correction works by protecting states from it rather than by undoing it."
        />

        <Takeaway>
          Gates preserve information by construction. Measurement is where
          information leaves, and it never comes back. That asymmetry is why a
          circuit is usually a long stretch of gates with the measurement at
          the end.
        </Takeaway>
        </Row>

        <SelfCheck
          question="Why is a measurement not just a gate with a random outcome?"
          answer="Because a gate maps different inputs to different outputs, always, which is what makes it reversible. Measurement maps many inputs to the same output. Randomness is not the problem: the many-to-one is."
        />
      </Part>
      )}

      {/* 10 */}
      {show('part-traps') && (
      <Part
        id="part-traps"
        index={10}
        eyebrow="The chapter on one page"
        title="Every state against every question"
        lede="Which question is certain about which state? Fig. 11 answers all eighteen pairs at once: find the two certain cells in each column, then press What is left afterwards. Below it, each claim the chapter made, with the part that showed it."
      >
        <Figure
          id="catalogue"
          label="Six states, three questions"
          wide
          caption="Read down a column and each question is certain about exactly two states. Read across a row and each state is certain about exactly one question. Then press What is left afterwards and see what each cell leaves behind."
        >
          <MeasureTable />
        </Figure>

        <Split>
        <FoundationsRecap
          caption="Measurement, claim by claim."
          rows={[
            { claim: 'P(k) = |⟨k|ψ⟩|² for any answer k of any basis.', rests: 'Part 01 and Fig. 1: in the Z basis the overlaps are α and β.' },
            { claim: 'After a measurement the qubit is the answer it gave.', rests: 'Part 02 and Fig. 2: the collapse rule leaves |k⟩, whatever went in.' },
            { claim: 'Hardware reads only Z, so another basis is a rotation, then Z.', rests: 'Part 03 and Fig. 3: H before the readout measures X.' },
            { claim: 'Any axis is a question, with P = cos²(θ/2) for the angle θ to it.', rests: 'Part 04, Figs. 4 and 5: the axis dial and the polarizer chain.' },
            { claim: 'Repeating a measurement repeats the answer only in the same basis.', rests: 'Part 05 and Fig. 6: Z, X, Z loses the first answer.' },
            { claim: 'Probabilities are seen as frequencies, and ⟨Z⟩ = P(0) − P(1).', rests: 'Part 06 and Fig. 7: the error falls as 1/(2√N).' },
            { claim: 'Three expectation values rebuild a one qubit state.', rests: 'Part 07 and Fig. 8: (⟨X⟩, ⟨Y⟩, ⟨Z⟩) is the Bloch arrow.' },
            { claim: 'No machine copies an unknown state.', rests: 'Part 08 and Fig. 9: linearity turns the copier on |+⟩ into an entangled pair.' },
            { claim: 'Measurement cannot be undone.', rests: 'Part 09 and Fig. 10: many states give the same answer and the same leftover state.' },
          ]}
        />

        <Rail>
          <Takeaway>
            Choose a question, get one answer, and be left holding it. Everything
            else in this chapter is a consequence of those three clauses.
          </Takeaway>

          <SelfCheck
            question="Which single fact in this chapter explains both irreversibility and the cost of tomography?"
            answer="That a measurement leaves the qubit holding the answer rather than the state. Many states give the same answer, so the operation is many-to-one. That is irreversibility, and it is why learning a state needs fresh copies rather than repeated looks. No cloning closes the last way around it, and it comes from a different fact: linearity."
          />
        </Rail>
        </Split>

      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>One qubit is now completely accounted for: how to write it, how to change it, what superposition buys, and what looking costs. The next lesson, <LessonLink id="entanglement" />, needs two.</>}
        settled={[
          'Compute the odds for any state in any basis, using the overlap form of the Born rule.',
          'Say what the qubit holds afterwards, and why it is the answer itself.',
          'Write the gate that turns a chosen basis onto the one hardware reads.',
          'Say exactly how far "measurement is repeatable" goes, and where it stops.',
          'Turn shot counts into an expectation value such as ⟨Z⟩ = P(0) − P(1). The lab reports the average beside its tally.',
          'Say why rebuilding a state takes three such averages, and why it cannot be copied instead. Figs. 8 and 9 are where those are tried. The lab has only the Z and X bases.',
        ]}
        deferred={[
          {
            k: 'Two qubits',
            v: <>The failed copier in Fig. 9 produced |00⟩ plus |11⟩, which is not two states side by side. Naming that object, and what measuring half of it does, is the next lesson, <LessonLink id="entanglement" />.</>,
          },
          {
            k: 'Partial measurement',
            v: 'Everything here measured the whole register. Measuring one qubit of several and leaving the rest alive is what teleportation and error correction are built from.',
          },
          {
            k: 'Weak measurement',
            v: 'A measurement can be made gentle, extracting a little information and disturbing the state a little. The trade is exact and it is a later topic.',
          },
          {
            k: 'Readout error',
            v: 'Real hardware sometimes reports 1 when the qubit was 0. That is a separate error from anything in this chapter, and the sandbox lets you switch it on.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

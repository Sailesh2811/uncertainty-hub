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
import OneStateTwoNumbers from './figures/OneStateTwoNumbers.jsx'
import BiasDial from './figures/BiasDial.jsx'
import CoinRace from './figures/CoinRace.jsx'
import MixtureTest from './figures/MixtureTest.jsx'
import PathSum from './figures/PathSum.jsx'
import PhaseCurve from './figures/PhaseCurve.jsx'
import RegisterScale from './figures/RegisterScale.jsx'
import CancelFirst from './figures/CancelFirst.jsx'
import BasisChoice from './figures/BasisChoice.jsx'
import SuperCatalogue from './figures/SuperCatalogue.jsx'
import './chapters.css'

/**
 * Superposition, the third chapter, and the first one whose subject the reader
 * has already been using for two chapters without it being named.
 *
 * Chapter 1 wrote a state down. Chapter 2 changed one. Both of them produced
 * states with two non zero amplitudes constantly, so the honest job here is
 * not to introduce superposition. It is to remove the wrong pictures of it
 * that a reader arrives with from outside this course, and to replace them
 * with the one idea that actually pays: interference.
 *
 * The order is chosen against the usual telling, which is "a qubit can be 0
 * and 1 at once, and that is why quantum computers are fast". Both halves of
 * that sentence are wrong, and they are wrong in ways that need separate
 * treatment, so:
 *
 *  - Parts 01 and 02 fix the picture. One state, one arrow, two numbers, and
 *    the split does not have to be even. The uneven case comes early on
 *    purpose: a reader who only ever sees |+> never notices that they have
 *    been reading amplitudes as probabilities, because at |+> both are about
 *    a half and the mistake is free.
 *  - Parts 03 and 04 deal with "it is just randomness". Arguing does not work
 *    here. An experiment does, so part 04 hands the reader two sealed boxes
 *    and the one measurement that separates them.
 *  - Parts 05 and 06 are the centre of the chapter. Superposition on its own
 *    buys nothing at all, which the reader is told plainly, and interference
 *    is the thing that does the work. It is taught as route counting, because
 *    every route and every number is something they can add up by hand.
 *  - Parts 07 and 08 deal with "tries everything at once". The scale is real,
 *    the readout is one outcome, and the gap between those two facts is where
 *    the whole difficulty of quantum algorithms lives.
 *  - Part 09 is the one most beginner treatments leave out, and it is the
 *    reason the earlier parts kept putting an H in front of a measurement.
 *    Superposition is relative to the question being asked.
 *
 * Voice: as chapters 1 and 2. Short sentences, plain words, technical terms
 * defined where they first matter, and no em dashes anywhere a reader sees.
 */

/* The figure order, which is where figure numbers come from. Keep it in step
   with the JSX below. */
const FIGURES = [
  'one-state', 'bias', 'race', 'mixture', 'paths', 'curve', 'register',
  'cancel', 'basis', 'catalogue',
]

const RECORD = [
  { k: 'Assumes', v: 'Chapters 1 and 2. Amplitudes, the Born rule, phase, and what H and Z do.' },
  { k: 'Reading', v: 'Five short pages, about 30 minutes in total, plus the lab' },
  { k: 'Figures', v: '10, all of them live' },
  { k: 'Practice', v: 'Two worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a six question check' },
]

export default function Superposition({ page = 0 }) {
  const pages = chapterPagesFor('superposition')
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
            Superposition · Part {pages.indexOf(current) + 1} of {pages.length}
          </p>
          <h1 className="chapter-page-open-title">{current.title}</h1>
          <p className="chapter-page-open-lede">{current.lede}</p>
        </header>
      )}

      {isFirstPage && (
      <ChapterCover
        eyebrow="Beginner · Chapter 3"
        title="Superposition"
        lede="You have been making superpositions since the first Hadamard in chapter 2. This chapter names the thing, takes away the wrong pictures of it that almost everybody arrives with, and then shows what it is actually for. The short version is that superposition on its own is worth nothing, and interference is what turns it into an answer."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Say what a superposition is without using the phrase "0 and 1 at the same time".</li>
            <li>Describe one experiment that tells a superposition from a hidden coin flip.</li>
            <li>Add up the routes through a small circuit and predict what it will return.</li>
            <li>Explain why holding 2ⁿ amplitudes is not the same as getting 2ⁿ answers.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-what') && (
      <Part
        id="part-what"
        index={1}
        eyebrow="The definition, carefully"
        title="A superposition is one state, not two values"
        lede="The state has two amplitudes. That is a description with two numbers in it, which is not the same as a thing with two values in it."
      >
        <Split>
        <Prose>
          <p>
            A qubit is described by two numbers, α and β. α is the amplitude on
            |0⟩ and β is the amplitude on |1⟩. When both of them are non zero,
            we say the qubit is in a superposition.
          </p>
          <MathText value="|\psi\rangle = \alpha|0\rangle + \beta|1\rangle" display />
          <p>
            That is the whole definition. It is worth noticing how little it
            claims. It does not say the qubit is 0 and also 1. It does not say
            the qubit is switching between them very fast. It says the state is
            one object, and that describing that one object takes two numbers.
          </p>
          <p>
            The figure draws every state as a single arrow, and that is the
            picture to keep. |0⟩ is one arrow. |+⟩ is one arrow. Choosing a
            different state swings the same arrow in a different direction. At
            no point are there two of anything.
          </p>
          <p>
            The basis states are in the list for a reason. |0⟩ has amplitudes 1
            and 0. It is described in exactly the same way as every other
            state, and the only special thing about it is that one of its two
            numbers happens to be zero. Superposition is not a mode a qubit
            gets switched into. It is the ordinary case, and the certain states
            are the edge of it.
          </p>
        </Prose>

        <Figure
          id="one-state"
          label="One arrow, whatever you pick"
          caption="Each choice draws exactly one arrow. The dashed lines drop it onto the two axes, and those two lengths are α and β. Notice that |+⟩ and |−⟩ are different arrows even though the numbers under P(0) and P(1) are identical for both."
        >
          <OneStateTwoNumbers />
        </Figure>
        </Split>

        <Row>
        <Trap
          claim="A qubit in superposition is 0 and 1 at the same time."
          truth="It is one state, described by two amplitudes. Saying it holds two values suggests two classical bits stored somewhere, and there is nowhere for them to be stored. A measurement returns one outcome, and the two amplitudes only ever decided how likely each was."
        />

        <Takeaway>
          Superposition means both amplitudes are non zero. It is a fact about
          the description, not a claim that the qubit is secretly two things.
        </Takeaway>
        </Row>

        <SelfCheck
          question="Is |1⟩ in superposition?"
          answer="No, not for the usual question of 0 or 1. Its amplitudes are 0 and 1, so one of them is zero and the outcome is certain. It is still described in exactly the same way as any other state, with two numbers. Part 09 shows that the answer changes if you ask the qubit a different question."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-uneven') && (
      <Part
        id="part-uneven"
        index={2}
        eyebrow="The case nobody shows you"
        title="A superposition does not have to be an even split"
        lede="Almost every example uses |+⟩, where the amplitude and the probability are both about a half. That is the one place the most common mistake in this lesson is free."
      >
        <Split>
        <Prose>
          <p>
            The only constraint on α and β is that the probabilities add to 1.
            That is the normalisation rule from chapter 1, and it leaves a
            whole continuum of states between the two certain ones.
          </p>
          <MathText value="|\alpha|^2 + |\beta|^2 = 1" display />
          <p>
            Take α = √0.8 and β = √0.2. Both amplitudes are non zero, so this is
            a superposition, and it is nothing like an even one. It returns 0
            about four times in five.
          </p>
          <p>
            Now the trap. The amplitude on |1⟩ here is √0.2, which is about
            0.45. The probability of getting 1 is 0.2. Those are different
            numbers, and a reader who has only ever seen |+⟩ has never had to
            notice, because at |+⟩ the amplitude is 0.71 and the probability is
            0.50 and both round to "about half" in the mind.
          </p>
          <p>
            Move the slider in the figure and watch the two columns come apart.
            Then read the shot strip underneath. The strip agrees with the
            probability column every time, and it never agrees with the
            amplitude column.
          </p>
        </Prose>

        <Figure
          id="bias"
          label="The dial between the outcomes"
          caption="At the default the amplitude on 0 is 0.894 and the probability of 0 is 0.800. Anyone reading the first number as a chance predicts 89 zeros in 100 and gets 80. The even split, where that mistake costs nothing, is one single point on the slider."
        >
          <BiasDial />
        </Figure>
        </Split>

        <Row>
        <Worked
          title="Reading a biased state"
          question={<MathText value="|\psi\rangle = \sqrt{0.8}\,|0\rangle + \sqrt{0.2}\,|1\rangle" display />}
          steps={[
            {
              do: 'Write the amplitudes as decimals. √0.8 = 0.894 and √0.2 = 0.447.',
              why: 'These are the numbers in the state. Neither of them is a probability, and neither of them is close to one.',
            },
            {
              do: 'Square each one. 0.894² = 0.80 and 0.447² = 0.20.',
              why: 'This is the Born rule from chapter 1. Squaring is the only step that turns a description into a prediction.',
            },
            {
              do: 'Check they add to 1. 0.80 + 0.20 = 1.00.',
              why: 'Always do this. A state whose probabilities do not add to 1 is arithmetic you got wrong.',
            },
            {
              do: 'Predict 1000 shots. About 800 zeros and about 200 ones.',
              why: 'The shot count is the only claim here an experiment can check, and it follows from the squared numbers.',
            },
          ]}
          answer={<span>P(0) = 0.80 and P(1) = 0.20, so roughly 200 of 1000 shots return 1.</span>}
        />

        <Takeaway>
          Amplitudes are the state. Probabilities are what you get after
          squaring them. If a number looks like a chance and you have not
          squared anything yet, it is not one.
        </Takeaway>
        </Row>

        <SelfCheck
          question="A state has α = 0.6. What is β, and what is P(1)?"
          answer="P(0) is 0.36, so P(1) must be 0.64 for them to add to 1, and β is the square root of that, which is 0.8. Note the direction of travel: you go from an amplitude to a probability by squaring, and back the other way by taking a square root."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-coin') && (
      <Part
        id="part-coin"
        index={3}
        eyebrow="The comparison everyone reaches for"
        title="A coin has a value you do not know. A qubit does not."
        lede="This is the objection worth taking seriously, because for one measurement it is completely correct."
      >
        <Prose>
          <p>
            Here is the reasonable version of the objection. A fair coin under a
            cup is already heads or tails. You do not know which, so you say
            "fifty fifty", and that is a statement about your ignorance rather
            than about the coin. Perhaps a qubit is the same, and all the talk
            of amplitudes is a complicated way of admitting we cannot see
            inside.
          </p>
          <p>
            If you only ever measure once, straight away, that objection cannot
            be refuted. Both stories predict the same thing. So do not argue
            about the single measurement. Run a longer experiment instead, and
            see whether the two stories still agree.
          </p>
          <p>
            The experiment has three steps. Spread the thing over both
            outcomes. Do something in the middle that no measurement taken at
            that moment could detect. Spread it again. Then measure.
          </p>
          <p>
            For the coin, the middle step has nothing to write on. A classical
            description is a list of probabilities, each one a single number
            that is never negative, and there is no room in it for the kind of
            information the middle step is trying to record. So the coin comes
            out at fifty fifty for every setting, and the second shake makes it
            no less random than the first.
          </p>
          <p>
            The qubit does have room, because an amplitude carries a sign and a
            phase as well as a size. The middle step writes there. The third
            step reads it back. And at two settings of the slider the qubit
            comes out certain, from a process that was an even split in the
            middle.
          </p>
        </Prose>

        <Figure
          id="race"
          label="The same three steps, on a coin and on a qubit"
          wide
          caption="Sweep the slider. The coin row never moves off 0.50, and there is nothing you could do to a coin in step two that would move it. The qubit row sweeps the full range and hits certainty at 0° and at 180°. Randomness a later step can remove was never randomness."
        >
          <CoinRace />
        </Figure>

        <Row>
        <RealWorld title="Mixing paint">
          <p>
            Stir white paint into black and you get grey. Stir the grey again
            and you get grey. There is no third stir that gives you back the
            white, because mixing classical things only ever loses track of
            where they came from. That is what the coin row is doing, and it is
            why the qubit row is surprising.
          </p>
        </RealWorld>

        <Trap
          claim="Superposition is just randomness that we cannot see yet."
          truth="A hidden value cannot be removed by a later operation, and a superposition can. Two Hadamards in a row return |0⟩ exactly, every time. If the first one had genuinely rolled a die, nothing after it could undo the roll."
        />
        </Row>

        <Takeaway>
          The difference between the two stories is not visible in one
          measurement. It is visible as soon as you do something after the
          split and before the measurement.
        </Takeaway>

        <SelfCheck
          question="Why does the argument need three steps rather than two?"
          answer="Because the disagreement is about what survives the middle. With two steps you spread the thing and then look, and both stories say fifty fifty. The third step is what reads back whatever the second step wrote, and the coin has nothing written."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-test') && (
      <Part
        id="part-test"
        index={4}
        eyebrow="Settle it with an experiment"
        title="Two sealed boxes, and the measurement that tells them apart"
        lede="One box makes a superposition. The other flips a hidden coin. Find out which is which, without opening either."
      >
        <Split>
        <Prose>
          <p>
            Box A prepares |+⟩ every time it runs. Box B flips a coin you never
            see and prepares |0⟩ or |1⟩ to match. Box B really is the hidden
            value story: after it runs, the qubit has a definite value, and the
            only thing missing is your knowledge of it.
          </p>
          <p>
            Measure either box straight away and you get 0 about half the time.
            Run it a thousand times and you still get about half. The two boxes
            are genuinely indistinguishable by that measurement, at any number
            of shots, which is why the objection in part 03 is a serious one
            rather than a silly one.
          </p>
          <p>
            Now put one H in front of the measurement. H sends |+⟩ to |0⟩, so
            box A reads 0 on every single shot. Box B is |0⟩ or |1⟩ underneath,
            H sends each of those to an even split, and averaging two even
            splits gives an even split. Box B does not move.
          </p>
          <p>
            Look at what that rules out. Nothing measured box A in between. No
            information was extracted and no choice was made. If box A had been
            hiding a definite value the whole time, the H could not have known
            which value to steer towards. The certainty at the end says the
            state that went into the H was one state, not one of two.
          </p>
        </Prose>

        <Figure
          id="mixture"
          label="Two boxes, one distinguishing measurement"
          caption="With the first button both counters sit near a half and no number of extra shots separates them. Press the second button and box A locks to 0 while box B stays where it was. That gap is the difference between a superposition and a hidden coin, measured rather than argued."
        >
          <MixtureTest />
        </Figure>
        </Split>

        <Row>
        <RealWorld title="This is a real calibration test">
          <p>
            Hardware teams run a version of this experiment every day. A qubit
            that should be in |+⟩ but has picked up noise starts behaving partly
            like box B, and how often the H fails to bring it back to a certain
            0 is one of the standard numbers quoted for how good a machine is.
          </p>
        </RealWorld>

        <Takeaway>
          A superposition and a mixture look identical until you measure them a
          different way. One extra Hadamard is the cheapest different way there
          is.
        </Takeaway>
        </Row>

        <SelfCheck
          question="Box B is |0⟩ half the time and |1⟩ half the time. After an H, why does it still read fifty fifty?"
          answer="Because H sends |0⟩ to |+⟩ and |1⟩ to |−⟩, and both of those give 0 half the time. You are averaging two identical fifty fifty predictions, so the average is fifty fifty. Box A instead had a single state going in, and H sent that one state to a certain answer."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-paths') && (
      <Part
        id="part-paths"
        index={5}
        eyebrow="What superposition is actually for"
        title="Two routes to the same answer, added up"
        lede="Superposition on its own buys nothing. This part is the thing it is the raw material for."
      >
        <Prose>
          <p>
            Say it plainly first. A superposition, measured, gives you one
            outcome chosen at random. That is not useful. If the whole story
            were "hold many possibilities at once", a quantum computer would be
            an expensive random number generator.
          </p>
          <p>
            The useful part is interference. Here is what the word means. When
            a circuit can reach the same final outcome by more than one route,
            the amplitude of that outcome is the sum of the amplitudes of those
            routes. Amplitudes carry signs, so that sum can be larger than
            either route on its own, or smaller, or exactly zero.
          </p>
          <p>
            Two words for the two cases. Constructive interference is when the
            routes add up. Destructive interference is when they cancel. There
            is nothing more to the vocabulary than that.
          </p>
          <p>
            The circuit in the figure is H, then a phase gate P(φ), then H. It
            is the smallest circuit where a route sum can happen, and it has
            exactly four routes. Each route has an amplitude you get by
            multiplying the three numbers it passes through, and every one of
            those numbers is written on the table.
          </p>
          <p>
            The phase gate is the one from chapter 2, generalised. It leaves the
            |0⟩ amplitude alone and multiplies the |1⟩ amplitude by a number of
            size 1 at angle φ. Z is the case φ = 180°, S is φ = 90°, and T is
            φ = 45°.
          </p>
          <MathText value="P(\varphi) = \begin{pmatrix} 1 & 0 \\ 0 & e^{i\varphi} \end{pmatrix}" display />
        </Prose>

        <Figure
          id="paths"
          label="Four routes, two sums"
          wide
          caption="Every route is one row, and its amplitude is the product of the three numbers in it. The two small planes add the pairs of routes tip to tail. At 180° the two routes to 0 are +0.5 and −0.5, so that resultant has no length at all and the outcome 0 becomes impossible."
        >
          <PathSum />
        </Figure>

        <Row>
        <Worked
          title="Why H then H returns |0⟩, route by route"
          question={<span>The same circuit with φ = 0, so the middle gate does nothing.</span>}
          steps={[
            {
              do: 'Route |0⟩ to |0⟩ to |0⟩ carries 0.71 × 1 × 0.71 = +0.5.',
              why: 'The first H puts 0.71 on |0⟩, the phase gate leaves it alone, and the second H puts 0.71 of that back on |0⟩.',
            },
            {
              do: 'Route |0⟩ to |1⟩ to |0⟩ also carries 0.71 × 1 × 0.71 = +0.5.',
              why: 'H sends |1⟩ to (|0⟩ − |1⟩)/√2, and the |0⟩ half of that is positive.',
            },
            {
              do: 'Add them. The amplitude on 0 is 0.5 + 0.5 = 1, so P(0) = 1.',
              why: 'Constructive interference. Both routes agree, so they reinforce.',
            },
            {
              do: 'Now the two routes to 1, which are +0.5 and −0.5.',
              why: 'H sends |1⟩ to |0⟩ − |1⟩, and that minus sign lands on this route. The two cancel, so P(1) = 0. That is destructive interference.',
            },
          ]}
          answer={
            <span>
              |0⟩ with certainty. The randomness after the first H was never
              randomness. It was two amplitudes, and the second H added them
              back together.
            </span>
          }
        />

        <Takeaway>
          Superposition is the raw material and interference is the mechanism.
          Every quantum algorithm is a scheme for making the wrong answers
          cancel before you look.
        </Takeaway>
        </Row>

        <SelfCheck
          question="Two routes arrive at the same outcome carrying +0.3 and −0.3. What is the probability of that outcome?"
          answer="Zero. The amplitudes add to 0, and squaring 0 gives 0. This is the step with no classical counterpart: two ways for something to happen, and the result is that it never happens."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-curve') && (
      <Part
        id="part-curve"
        index={6}
        eyebrow="The result in one line"
        title="The phase you could not measure decides the answer completely"
        lede="One formula covers the whole family of circuits from part 05, and the gates from chapter 2 sit on it as landmarks."
      >
        <Prose>
          <p>
            Do the route sum for a general φ and the answer collapses to one
            line. This is the formula worth remembering from this chapter.
          </p>
          <MathText value="P(0) = \cos^2(\varphi/2), \qquad P(1) = \sin^2(\varphi/2)" display />
          <p>
            Read the shape rather than the trigonometry. At φ = 0 the answer is
            a certain 0. At φ = 180° it is a certain 1. In between it moves
            smoothly through every value, and it is the phase that chooses.
          </p>
          <p>
            Now recall where that phase came from. It was applied in the middle
            of the circuit, by a gate that changed no probability at all. A
            measurement taken immediately after it would have read fifty fifty
            for every setting. So a quantity that was strictly invisible at step
            two decides with certainty what you get at step four.
          </p>
          <p>
            The tick marks on the axis are chapter 2's gates. Nothing at 0°, T
            at 45°, S at 90°, Z at 180°. Those gates were introduced as matrices
            that do nothing you can see, and this curve is where they collect.
            Choosing a phase gate is choosing a point on this curve.
          </p>
          <p>
            The flat line at 0.5 is the classical version of the same
            experiment, drawn on the same axes. It is flat because it has to be,
            and the gap between the curve and the line is the practical content
            of this whole chapter.
          </p>
        </Prose>

        <Figure
          id="curve"
          label="P(0) against the phase"
          wide
          caption="Drag along the curve. P(0) reaches both 1 and 0, so this circuit can be made certain in either direction. The straight line is what any classical version gives, at every setting. The gates marked underneath are chapter 2's, each one picking out a single point."
        >
          <PhaseCurve />
        </Figure>

        <Row>
        <RealWorld title="This is how atomic clocks work">
          <p>
            An atom is put into an even superposition, left alone for a while so
            that its two amplitudes drift apart in phase, and then recombined.
            The final probability follows a curve like this one, and reading it
            backwards gives the phase, which gives the elapsed time. The best
            clocks in the world are route sums.
          </p>
        </RealWorld>

        <Trap
          claim="A gate that does not change the probabilities is a wasted gate."
          truth="Those are the gates that do the work. Z, S and T change only the phase, and this curve is that phase being read back. A circuit with no phase gates in it has nothing to interfere."
        />
        </Row>

        <Takeaway>
          Invisible at step two, decisive at step four. That sentence is why
          phase is worth the trouble of learning.
        </Takeaway>

        <SelfCheck
          question="You want the circuit to return 0 and 1 equally often. What φ do you choose?"
          answer="90°, or 270°. You need cos²(φ/2) = 0.5, so cos(φ/2) = 0.71 and φ/2 = 45°. That is the S gate, and it is the setting where the two routes land at right angles, so neither pair cancels and neither reinforces."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-register') && (
      <Part
        id="part-register"
        index={7}
        eyebrow="Scaling up"
        title="n qubits carry 2ⁿ amplitudes, and return one answer"
        lede="Both of those numbers are true, they grow at completely different rates, and almost every wrong claim about quantum computing comes from quoting only the first."
      >
        <Split>
        <Prose>
          <p>
            Put one H on each of n qubits, all starting in |0⟩. The result is an
            even superposition of every n bit string at once, and describing it
            takes 2ⁿ amplitudes.
          </p>
          <MathText
            value="H^{\otimes n}|0\rangle^{\otimes n} = \tfrac{1}{\sqrt{2^n}}\sum_{x=0}^{2^n-1}|x\rangle"
            display
          />
          <p>
            The growth is real, and it is why simulating a quantum computer on a
            classical one is hard. Ten qubits is 1024 amplitudes. Fifty qubits
            is more than a thousand trillion. No classical machine stores that
            list.
          </p>
          <p>
            Now the other number. Measure the register and you get one n bit
            string. One. Not 2ⁿ strings, not a summary of them, not an average.
            One string, chosen at random with probability 1/2ⁿ each, and
            afterwards the other amplitudes are gone.
          </p>
          <p>
            Hold those two facts side by side, because the tension between them
            is the entire difficulty of designing quantum algorithms. The
            machine works with an enormous list. It hands back one item from it.
            Getting anything useful out means arranging, before you look, that
            the item you get is the one you wanted.
          </p>
        </Prose>

        <Figure
          id="register"
          label="Amplitudes held against answers returned"
          caption="Move the slider and the amplitude count doubles with each qubit while the row underneath it stays at 1. Press Measure and every bar but one goes out. Preparing the state again does not bring them back: it builds a fresh state that will collapse just as completely."
        >
          <RegisterScale />
        </Figure>
        </Split>

        <Row>
        <Takeaway>
          A register holds 2ⁿ amplitudes and a measurement returns one outcome.
          Any claim that skips the second half of that sentence is wrong.
        </Takeaway>

        <Trap
          claim="Adding a qubit doubles how much work the machine can do."
          truth="It doubles the number of amplitudes in the description. What the machine can deliver depends on whether an algorithm exists that can steer those amplitudes, which is why only some problems have quantum speedups and most do not."
        />
        </Row>

        <SelfCheck
          question="Twenty qubits are put into an even superposition and measured once. What have you learned?"
          answer="One twenty bit string, drawn uniformly at random, which you could have produced with twenty coin flips. The superposition held 1048576 amplitudes and the measurement told you nothing useful about any of them."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-parallel') && (
      <Part
        id="part-parallel"
        index={8}
        eyebrow="The famous wrong sentence"
        title="Quantum computers do not try every answer at once"
        lede="This is the most widespread misconception in the field, and by now you have everything you need to see exactly where it fails."
      >
        <Prose>
          <p>
            The claim goes like this. A register in superposition holds every
            possible input at once, so applying a function to it applies the
            function to every input at once, so the machine tries every answer
            in parallel and is therefore exponentially fast.
          </p>
          <p>
            The first two steps of that are fine. The third is where it breaks.
            Applying a function to a superposition really does put a result for
            every input into the amplitudes. Then you measure, and you get one
            of them, chosen at random. Reading one random answer out of a list
            you cannot inspect is exactly as good as guessing.
          </p>
          <p>
            The figure makes the cost concrete. Eight possible answers, one of
            them the one you want. Measure the even superposition and you find
            it one time in eight, which is what guessing costs, and which is
            what all eight amplitudes bought you.
          </p>
          <p>
            The second button runs one round of steering, and it is worth
            watching in two stages. First the amplitude on the marked answer has
            its sign flipped, which changes no probability whatsoever. Then
            every amplitude is reflected about the average, which turns that
            invisible sign flip into a large visible difference. The marked
            answer goes from 12.5% to 78%.
          </p>
          <p>
            That is the same mechanism as part 05, applied to eight outcomes
            instead of two. Nothing was measured in the middle. The gain came
            from arranging the amplitudes so that the wrong ones shrank towards
            zero, and it is the idea behind Grover's algorithm, which you will
            meet properly in the intermediate track.
          </p>
        </Prose>

        <Figure
          id="cancel"
          label="Guessing, and then not guessing"
          wide
          caption="Eight answers, one of them marked. The even superposition finds it 12.5% of the time. One round of steering, made of a sign flip that changes nothing measurable and a reflection that turns it into everything, takes it to 78%. Watch the seven wrong bars shrink."
        >
          <CancelFirst />
        </Figure>

        <Row>
        <Trap
          claim="Superposition is what makes quantum computers fast."
          truth="Superposition is free, and on its own it is worthless. Interference is what makes some quantum algorithms fast, and it is hard to arrange. That is why the list of problems with a real quantum speedup is short rather than endless."
        />

        <Takeaway>
          Holding every possibility is easy. Making the wrong ones cancel is the
          entire job, and it is only known how to do that for particular kinds
          of problem.
        </Takeaway>
        </Row>

        <SelfCheck
          question="In the figure, which of the two operations changes the measurement statistics?"
          answer="Only the reflection. The sign flip on the marked amplitude leaves every probability exactly where it was, because squaring destroys the sign. It is the same trick as the phase gate in part 05: write something invisible, then use a later step to read it back as a difference you can see."
        />
      </Part>
      )}

      {/* 09 */}
      {show('part-basis') && (
      <Part
        id="part-basis"
        index={9}
        eyebrow="The part usually left out"
        title="In superposition of what?"
        lede="Superposition is not stamped on a state. It is a relationship between the state and the question you have decided to ask."
      >
        <Split>
        <Prose>
          <p>
            Every measurement so far has asked the same question: is this qubit
            0 or 1? That question has two answers, and the two amplitudes we
            have been writing are the amplitudes for those two answers. A state
            is in superposition when both of them are non zero.
          </p>
          <p>
            But that is not the only question you can ask. You can ask instead:
            is this qubit |+⟩ or |−⟩? That question also has exactly two
            answers, it is asked on the same hardware by applying one H before
            the measurement, and every state has two amplitudes for it too.
          </p>
          <p>
            Now look at |+⟩ through that second question. The answer is + with
            probability 1. It is certain. So |+⟩ is not in superposition for
            that question, and |0⟩, which was the certain one a moment ago, is
            the one with the even split.
          </p>
          <p>
            Nothing about the states changed. Only the question changed. So
            "this qubit is in superposition" is an incomplete sentence, and the
            complete one names the question: in superposition of 0 and 1, or of
            + and −.
          </p>
          <p>
            This also explains a pattern you have seen three times already.
            Every figure in this chapter that needed to reveal a phase did it by
            putting an H in front of a measurement. That H was not decoration.
            It was how you change the question.
          </p>
        </Prose>

        <Figure
          id="basis"
          label="Same four states, two different questions"
          caption="Press the second button and the certainties swap places. |0⟩ and |1⟩ become even splits, and |+⟩ and |−⟩ become certain. The states on the left were never touched. Only the column headings changed."
        >
          <BasisChoice />
        </Figure>
        </Split>

        <Row>
        <RealWorld title="Sunglasses do this">
          <p>
            Polarised light through a filter is the same idea. Light that is
            definitely vertical is an even split with respect to a filter tilted
            at 45 degrees, and light that is definitely at 45 degrees is an even
            split with respect to a vertical filter. Which beam counts as split
            depends on how you turned the filter.
          </p>
        </RealWorld>

        <Takeaway>
          Superposition is relative to a basis, and a basis is just the set of
          answers your measurement can give. Every state is certain about some
          question.
        </Takeaway>
        </Row>

        <SelfCheck
          question="Is there a state that is in superposition no matter which question you ask?"
          answer="No. For any state you can build a question it answers with certainty, by using that state as one of the two answers. What you cannot do is find one question that every state answers with certainty, which is a different and much more interesting fact."
        />
      </Part>
      )}

      {/* 10 */}
      {show('part-traps') && (
      <Part
        id="part-traps"
        index={10}
        eyebrow="Before the lab"
        title="Everything in one table, and four beliefs to leave behind"
        lede="The states this chapter used, side by side, and then the misreadings that survive a first pass."
      >
        <Figure
          id="catalogue"
          label="The chapter in one table"
          wide
          caption="Read the P(0) column first. Four rows say 0.50, and by that measurement alone those four states are interchangeable. The relative phase column is the only thing separating them. Then press the second button and watch that column decide every answer."
        >
          <SuperCatalogue />
        </Figure>

        <Row cols={2}>
        <Trap
          claim="A superposition is 0 and 1 at the same time."
          truth="It is one state with two amplitudes. There are no two stored values, and a measurement returns one outcome. Say 'both outcomes have a non zero amplitude' instead, which is the same length and is true."
        />

        <Trap
          claim="Amplitudes are a technical detail and only the probabilities matter."
          truth="|+⟩ and |−⟩ have identical probabilities and behave completely differently. The probabilities are what one particular measurement can see. The amplitudes are what the next gate acts on."
        />

        <Trap
          claim="Measuring a superposition gives you all the outcomes."
          truth="One outcome per measurement, and the superposition is gone afterwards. To measure the same state again you have to prepare it again from scratch."
        />

        <Trap
          claim="More qubits means more answers per run."
          truth="More amplitudes per run, and still one answer. n qubits give 2ⁿ amplitudes and one n bit string, and closing that gap is the whole job of an algorithm."
        />
        </Row>

        <Takeaway>
          Two amplitudes, one state. Square them for the odds. The sign between
          them is invisible now and decisive later, and that is the part of
          superposition worth carrying into the next chapter.
        </Takeaway>

        <SelfCheck
          question="Someone tells you a qubit is in an even superposition. What have they not told you?"
          answer="The relative phase, and the basis. Without the phase you cannot tell |+⟩ from |−⟩ from |+i⟩, and those three behave completely differently under the next gate. Without the basis, 'even superposition' does not identify a state at all."
        />
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="End of chapter 3"
        lede="You now have the raw material and the mechanism. What is missing is a careful account of what measurement does to them, which is the next chapter."
        settled={[
          'Define superposition without saying a qubit is two values at once.',
          'Read a biased state, and never confuse an amplitude with a probability.',
          'Describe an experiment that separates a superposition from a hidden coin flip.',
          'Add the routes through a small circuit and predict what it returns.',
          'Say why 2ⁿ amplitudes do not give you 2ⁿ answers.',
        ]}
        deferred={[
          {
            k: 'Measurement',
            v: 'This chapter treated collapse as a fact to work around. The next one takes it seriously: what a measurement is, what it costs, and why you cannot copy a state to avoid paying.',
          },
          {
            k: 'Entanglement',
            v: 'Superposition across two qubits is a bigger idea than superposition twice over. That is chapter 5, and it is where correlations no classical system can produce come from.',
          },
          {
            k: 'Grover',
            v: 'The steering step in Fig. 8 was one round of a real algorithm. How many rounds to use, and why too many make it worse again, is in the intermediate track.',
          },
          {
            k: 'Decoherence',
            v: 'A real superposition leaks into its surroundings and turns into the mixture from Fig. 4. How fast that happens is the number every hardware team is fighting.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

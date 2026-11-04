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
  ScrollStage,
  Split,
  Rail,
  Row,
} from './Chapter.jsx'
import { useScrollStep } from './useChapterMotion.js'
import { useChapterPage } from './useChapterPage.js'
import ClassicalBit from './figures/ClassicalBit.jsx'
import PhysicalQubits from './figures/PhysicalQubits.jsx'
import StateVector from './figures/StateVector.jsx'
import Interference from './figures/Interference.jsx'
import BornRule from './figures/BornRule.jsx'
import ComplexAdd from './figures/ComplexAdd.jsx'
import Phase from './figures/Phase.jsx'
import Measurement from './figures/Measurement.jsx'
import FoundationsRecap from './figures/FoundationsRecap.jsx'
import { LANDMARKS } from './figures/blochLandmarks.js'
import './chapters.css'

// The Bloch figure is the only one that animates continuously while parked on
// screen; it is also the one furthest down the page. Split so the first three
// parts paint without waiting for it.
const BlochTour = lazy(() => import('./figures/BlochTour.jsx'))

/**
 * Qubits and Quantum States, the first chapter, written to be someone's first
 * contact with the subject.
 *
 * The order is chosen so that nothing is used before it is earned, which is
 * not the order most treatments use. In particular the Bloch sphere arrives
 * *after* phase rather than alongside the state vector: the sphere's second
 * angle is meaningless until the reader knows there is such a thing as a
 * relative phase, and introducing it early is what makes people memorise the
 * picture instead of reading it.
 *
 * Measurement is last of the reading parts, because it is the one that takes
 * something away. Everything before it builds up what a qubit has; that part
 * says how little of it you are ever allowed to see, and the guided lab that
 * follows is where the reader tests the claim themselves.
 *
 * Voice: short sentences, plain words, and no em dashes in anything a reader
 * sees. A beginner should never have to re-read a sentence to work out where
 * its clauses join.
 */

/* The figure order, which is where figure numbers come from. Keep it in step
   with the JSX below. An id here that no <Figure> uses is harmless; a
   <Figure> whose id is missing here loses its number and says so in dev. */
const FIGURES = [
  'bit', 'hardware', 'vector', 'interference', 'born', 'complex', 'phase',
  'bloch', 'measure',
]

const RECORD = [
  { k: 'Assumes', v: 'Arithmetic and one right triangle. No physics, no linear algebra.' },
  { k: 'Figures', v: '9, all of them live' },
  { k: 'Practice', v: 'Three worked examples done by hand, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

export default function QubitsStates({ page = 0 }) {
  const [step, setStepRef] = useScrollStep(LANDMARKS.length)

  // The chapter is read a page at a time (see chapterPages.js). Everything
  // below is written as one continuous argument and stays that way; the page
  // only decides which parts are on screen, so figure numbers, part numbers
  // and every "as Fig. 8 showed" in the prose keep pointing at the same thing
  // whichever page you are on.
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('qubits_states', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="qubits_states"
        title="Qubits and Quantum States"
        lede="A qubit is not a classical bit with an unknown value. It is a quantum state described by amplitudes. Those amplitudes tell us what measurement can return, and how likely each result is. We will build that idea slowly, using ordinary bits first and then adding one new idea at a time."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Read any single qubit state written in the standard notation.</li>
            <li>Work out what a measurement will do to it, and how often.</li>
            <li>Say exactly why a qubit is not a coin, a switch, or a hidden value.</li>
            <li>Place a state on the Bloch sphere and read it back off again.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* ── 01 ───────────────────────────────────────────────────────── */}
      {show('part-bit') && (
      <Part
        id="part-bit"
        index={1}
        eyebrow="Start from what you have"
        title="A bit is a physical thing, not a number"
        lede="What is a bit, physically? The question sounds too simple to ask. The answer is what every difference in this chapter is measured against."
      >
        <Split>
        <Prose>
          <p>
            Somewhere in the device you are reading this on, a number is being
            stored. Not as the symbol <b>0</b> or the symbol <b>1</b>, but as a
            voltage on a wire, or a pocket of charge in a capacitor, or the
            direction a tiny patch of magnetic material is magnetised in. The
            symbols are our reading of it. The physics is a quantity.
          </p>
          <p>
            Classical computing works because engineers leave a wide gap in the
            middle. On a chip running at 3.3 volts, a high voltage is read as 1
            and a low voltage is read as 0. The circuit is built so the wire
            spends almost no time in between. That gap is called a noise
            margin.
          </p>
          <p>
            The noise margin is the reason you can copy a digital file many
            times without slowly damaging it. A small disturbance is ignored unless it
            is large enough to cross the threshold.
          </p>
          <p>
            Flip the bit in Fig. 1 a few times and watch the trace. The voltage
            jumps from one band to the other and never rests in the strip marked
            as having no legal value. That strip is the whole trick.
          </p>
        </Prose>

        <Figure
          id="bit"
          label="One bit, one wire"
          caption="Flip the switch. The voltage moves between two allowed bands with a wide gap between them. The reading changes only when the voltage crosses the threshold. The wire may have a continuous voltage, but the bit you read is only 0 or 1."
        >
          <ClassicalBit />
        </Figure>
        </Split>

        <Split lean>
        <Prose>
          <p>
            Three useful properties follow from this. A classical bit is
            definitely in one of its two states. You can read it many times
            without changing it. You can also copy it as many times as you want.
            A qubit will not keep all three of these properties.
          </p>
        </Prose>

        <Rail>
          <RealWorld title="The gap is why your music does not wear out">
            <p>
              A cassette tape copied from a cassette copied from a cassette gets
              audibly worse each time. It stores a smooth quantity, and every
              copy adds a little noise. A digital file does not degrade in the
              same way, because each copy rounds every value back to the nearest
              allowed level. The noise is still present in the physical signal,
              but the gap prevents small noise from changing the stored bit.
            </p>
          </RealWorld>

          <Takeaway>
            A bit is a physical quantity plus an agreement about how to read it.
            Its reliability comes from the gap between the two allowed readings.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="A wire is sitting at 1.4 volts. Is that a 0, a 1, or something in between?"
          answer={
            <>
              <p>
                <b>None of those.</b> 1.4 V sits in the gap the figure marks as
                having no legal value. Circuits are built so the wire only
                passes through that gap on its way between the two bands and
                never rests there. A wire stuck at 1.4 V is a fault, not a
                third kind of bit.
              </p>
              <p>
                The voltage really is smooth. The <em>bit</em> is not. That
                clean split between the smooth physics and the two-valued
                reading is what you are about to lose.
              </p>
            </>
          }
        />
      </Part>
      )}

      {/* ── 02 ───────────────────────────────────────────────────────── */}
      {show('part-hardware') && (
      <Part
        id="part-hardware"
        index={2}
        eyebrow="What we are actually talking about"
        title="Three things that really are qubits"
        lede="Which physical things count as a qubit? Any system with two clean, well separated states that you can prepare, control and measure. The hardware can look very different, but the mathematics is the same."
      >
        <Split lean>
        <Prose>
          <p>
            The systems below look nothing alike. One is a superconducting
            circuit the size of a grain of rice, cooled to about ten
            millikelvin, which is colder than deep space. At that temperature
            it stops behaving like a wire and starts behaving like a single
            quantum object. One is the spin of a single electron sitting in a
            magnetic field. One is the polarization of a single particle of
            light.
          </p>
          <p>
            What makes all three systems qubits is that each one has two states
            we can reliably use. Other possible states are far enough away that
            we can usually ignore them. In a superconducting circuit, the gaps
            between energy levels are uneven. That uneven spacing lets a control
            pulse target the bottom two levels without also exciting the third.
            If the gaps were all the same, the pulse would not know which two
            levels you meant to use.
          </p>
          <p>
            Before reading on, find the two states in use in each panel of
            Fig. 2: the bottom two rungs of the ladder, up or down for the
            spin, horizontal or vertical for the photon. Everything from part
            03 onward applies to all three without change, which is why this
            chapter never has to pick one.
          </p>
        </Prose>

        <Rail>
          <RealWorld title="You have already used two of these">
            <p>
              An MRI scanner tips the spins of hydrogen nuclei in your body with
              a radio pulse and listens to them turn back. That is the same
              physics as panel (b), with nuclear spins instead of an electron
              spin, and roughly 10<sup>27</sup> of them at once instead of one.
            </p>
            <p>
              Polarized sunglasses are a measurement device for panel (c). They
              pass light polarized one way and block light polarized across it.
              Hold two pairs at right angles and almost nothing gets through.{' '}
              <LessonLink id="measurement" /> uses a chain of filters like these
              to show that a measurement can prepare a new state, not only
              reveal an old one.
            </p>
          </RealWorld>

          <Takeaway>
            A qubit is not one specific material. It is any system with two clean
            states that you can prepare, control and measure.
          </Takeaway>
        </Rail>
        </Split>

        <Figure
          wide
          id="hardware"
          label="Three implementations, one object"
          caption="(a) The lowest two rungs of an uneven energy ladder in a superconducting circuit. The rungs above are deliberately left unused. (b) An electron spin turning about a magnetic field. (c) The polarization angle of a single photon. The mathematics in the rest of this chapter does not know or care which of these you picked."
        >
          <PhysicalQubits />
        </Figure>

        <SelfCheck
          question="A harmonic oscillator has many evenly spaced energy levels. Why can you not just use its bottom two as a qubit and ignore the rest?"
          answer={
            <>
              <p>
                Because the pulse that drives level 0 to level 1 is tuned to
                the gap between them. If every gap is the same size, that pulse
                drives 1 to 2 just as well. Whatever you meant to put in level 1
                leaks
                straight up the ladder and out of the two states you wanted to
                use.
              </p>
              <p>
                Uneven spacing is not a bonus feature of a superconducting
                qubit. It is the thing that makes it addressable at all.
              </p>
            </>
          }
        />
      </Part>
      )}

      {/* ── 03 ───────────────────────────────────────────────────────── */}
      {show('part-vector') && (
      <Part
        id="part-vector"
        index={3}
        eyebrow="The notation, built up"
        title="A state is two numbers"
        lede="If a qubit is not simply 0 and not simply 1, what do you write down? Two numbers. The notation looks new, but the idea is compact."
      >
        <Split>
        <div>
        <Prose>
          <p>
            Give the two definite states names. Written in the standard
            notation they are <b>|0⟩</b> and <b>|1⟩</b>. The angled bracket is
            called a ket, and it means nothing more than "this is a quantum
            state, and its label is the thing inside". You could write them as{' '}
            <em>up</em> and <em>down</em> and no mathematics would change.
          </p>
          <p>
            The new part is that a qubit does not have to be only |0⟩ or only
            |1⟩. It can be in a state built from both:
          </p>
        </Prose>

        <div className="chapter-formula">
          <MathText value="|\psi\rangle = \alpha|0\rangle + \beta|1\rangle" display />
        </div>

        <Prose>
          <p>
            α and β are called <b>amplitudes</b>. They are numbers attached to
            the two possible measurement outcomes. A qubit does not secretly
            store a 0 or a 1. Its state is this pair of amplitudes. You can
            write the pair as a sum, as above, or as a column vector.
          </p>
          <p>
            Two rules come with them. First, they cannot be anything you like.
            The squares of their sizes have to add up to exactly 1, and part 05
            explains why. Second, and this is the most important warning,{' '}
            <b>an amplitude is not a probability</b>. The probability of
            measuring 0 is <MathText value="|\alpha|^2" />, not α.
          </p>
          <p>
            Fig. 3 sets the state with one angle, θ, the tilt of the state
            from |0⟩ towards |1⟩. Part 08 gives θ its full meaning. The slider
            opens at θ = 64°, where α sits at 0.85 while P(0) reads 0.72. Nudge
            it and watch the two numbers move at different rates.
          </p>
          <p>
            Then make a prediction before you touch the presets. At an even
            split, P(0) is 0.5. What does α read there? Press Even split and
            check the column against your guess.
          </p>
        </Prose>
        </div>

        <Figure
          id="vector"
          label="One state, three views"
          caption="The same state written as a sum, as a column of two numbers, and as an arrow of fixed length. The arrow is drawn at θ/2, so |0⟩ and |1⟩ sit a quarter turn apart. Move the tilt and all three move together, including the probability bars. Those bars are the squares of the amplitudes, so they match the amplitudes only when one is 0 and the other is 1."
        >
          <StateVector />
        </Figure>
        </Split>

        <Row>
        <Trap
          claim="A qubit is 0 and 1 at the same time."
          truth="A qubit is described by two amplitudes at the same time. That is not the same as storing two ordinary values."
        />

        <Takeaway>
          |ψ⟩ = α|0⟩ + β|1⟩ is a list of two numbers, one per outcome. The
          numbers are amplitudes, not probabilities.
        </Takeaway>
        </Row>

        <SelfCheck
          question="Someone writes a state as 0.6|0⟩ + 0.8|1⟩ and tells you the qubit is 60% likely to give 0. What is wrong with that sentence?"
          answer={
            <>
              <p>
                They have read the amplitude as a probability. 0.6 is α, so
                P(0) is <b>0.6² = 0.36</b>. The qubit is more likely to give 1
                than 0, which is the opposite of what they said.
              </p>
              <p>
                Check the pair: 0.36 + 0.64 = 1, so the state itself is
                perfectly legal. Only the reading was wrong.
              </p>
            </>
          }
        />
      </Part>
      )}

      {/* ── 04 ───────────────────────────────────────────────────────── */}
      {show('part-interference') && (
      <Part
        id="part-interference"
        index={4}
        eyebrow="The reason for all of this"
        title="Amplitudes can be negative. Probabilities cannot."
        lede="If you only remember one part of this chapter, make it this one. Interference, which every quantum algorithm relies on, comes from one fact about minus signs."
      >
        <Split lean>
        <Prose>
          <p>
            A probability is a number between 0 and 1. Two probabilities can
            only pile up. Give something two ways to happen and it becomes more
            likely, never less. This is so obviously true of the ordinary world
            that it is hard to notice you are assuming it.
          </p>
          <p>
            Amplitudes are not like that. They carry a sign, and as the part
            after next will show, in general they carry a whole{' '}
            <em>direction</em> rather than just forwards or backwards. So if
            there are two routes to the same outcome, their amplitudes add, and{' '}
            <b>+0.7 and −0.7 add to zero</b>. An outcome with two ways to
            happen can end up impossible.
          </p>
          <p>
            That is called destructive interference. A quantum algorithm is not
            useful because it simply tries every answer at once. It is useful
            when it makes amplitudes for wrong answers cancel and amplitudes for
            right answers reinforce.
          </p>
          <p>
            Fig. 4 lets you do this with two waves. Drag the offset to 180° and
            the sum line goes flat. Drag it back to 0° and the meter reads 100%.
            Then look at the right-hand column, which squares first: whatever
            you do with the slider, it never moves.
          </p>
        </Prose>

        <Rail>
          <RealWorld title="Noise cancelling headphones do exactly this">
            <p>
              A noise cancelling headphone listens to the sound arriving at your
              ear and plays the same wave back upside down. Two sounds arrive and
              you hear silence. Nobody finds this mysterious, and nobody says the
              headphone "removed" the noise. The two waves simply added, and the
              sum was zero. The coating on a camera lens is the same trick with
              light. Quantum mechanics says the numbers attached to{' '}
              <em>outcomes</em> behave this way too.
            </p>
          </RealWorld>

          <Takeaway>
            Amplitudes add and can cancel. Probabilities only pile up. Squaring
            happens last. That order is what makes interference possible.
          </Takeaway>
        </Rail>
        </Split>

        <Figure
          wide
          id="interference"
          label="Two routes to the same place"
          caption="Drag the offset between the waves. At 0° they reinforce and four times as much arrives as from either path alone, which the meter shows as 100%. At 180° they cancel exactly and nothing arrives at all. The 'Square first, then add' column combines the two paths the classical way, and it cannot produce the zero no matter what you do."
        >
          <Interference />
        </Figure>

        <SelfCheck
          question="An outcome can be reached by two routes, each of which on its own would give it a 25% chance. Classically the answer is exactly 50%. Quantum mechanically, what is the full range of answers?"
          answer={
            <>
              <p>
                Each route has amplitude 0.5, since 0.5² = 0.25. Added, they
                run from <b>1.0</b> (lined up) down to <b>0</b> (opposed), so
                the probability runs from <b>100%</b> down to <b>0%</b>.
              </p>
              <p>
                Neither end is reachable classically. 25% and 25% can never
                make certainty, and can never make impossibility either. The
                classical answer is the single point in the middle where the
                two routes happen not to interfere.
              </p>
            </>
          }
        />
      </Part>
      )}

      {/* ── 05 ───────────────────────────────────────────────────────── */}
      {show('part-born') && (
      <Part
        id="part-born"
        index={5}
        eyebrow="From amplitudes to predictions"
        title="Squaring, and why the numbers must total one"
        lede="How does a pair of amplitudes turn into something you can see? The rule is one line long, and its shape is not arbitrary."
      >
        <Split>
        <div>
        <Prose>
          <p>
            Measure a qubit in the state α|0⟩ + β|1⟩ and you get a single
            classical bit. The chance of each one is the square of the size of
            its amplitude:
          </p>
        </Prose>

        <div className="chapter-formula">
          <MathText value="P(0) = |\alpha|^2, \quad P(1) = |\beta|^2" display />
        </div>

        <Prose>
          <p>
            This is the <b>Born rule</b>. Since one of the two has to happen,
            the two numbers must add to one, and that is where normalisation
            comes from. It is not a tidiness rule imposed on the amplitudes
            from outside. It is the statement that the qubit always gives you
            an answer.
          </p>
          <p>
            Draw it and the arithmetic stops being something to memorise. Put α
            on one leg of a right triangle and β on the other, and pin the
            hypotenuse at length 1. Pythagoras then says{' '}
            <MathText value="|\alpha|^2 + |\beta|^2 = 1" /> whether you like it
            or not. The squares built on the two legs are the two
            probabilities, and their areas add to 1 at every tilt.
          </p>
          <p>
            Check that claim in Fig. 5. Drag θ from one end to the other and
            watch the two squares trade area. At no setting does the total under
            them leave 1.00.
          </p>
          <p>
            One thing this rule does <em>not</em> say is what happens to the
            qubit afterwards. It gives the odds and stops there. The state you
            measured is destroyed in the process and replaced by whichever
            answer came out. That is a separate rule, so it waits until part 09.
            Until then, read the Born
            rule as a prediction about the <em>readout</em>, not a description
            of the qubit.
          </p>
        </Prose>
        </div>

        <Figure
          id="born"
          label="Two probabilities are two areas"
          caption="The amplitudes are the legs. The probabilities are the squares built on them. The hypotenuse never changes length, so the two areas always total exactly one. Normalisation is the same geometry as Pythagoras."
        >
          <BornRule />
        </Figure>
        </Split>

        <Row>
        <Trap
          claim="A pair of amplitudes whose squares do not total 1 is still a qubit state, just a badly scaled one."
          truth="It describes no qubit at all. Rescaling it, as in the worked example below, finds the state it was meant to be. The rule was never optional."
        />

        <Takeaway>
          Square the size of the amplitude to get the probability. The squares
          add to one because the measurement always returns something.
        </Takeaway>
        </Row>

        <Worked
          title="Normalising a state, and reading its odds"
          question={
            <p>
              A calculation hands you a qubit described as{' '}
              <MathText value="3|0\rangle + 4|1\rangle" />. Those squares total
              25, not 1, so it is not yet a state. Fix it, and give the two
              probabilities.
            </p>
          }
          steps={[
            {
              do: <>Square each amplitude: 3² = <b>9</b> and 4² = <b>16</b>.</>,
              why: 'The Born rule only ever cares about squares, so work in squares from the start.',
            },
            {
              do: <>Add them: 9 + 16 = <b>25</b>.</>,
              why: 'This should have been 1. It is 25, so every squared amplitude here is 25 times too big.',
            },
            {
              do: <>Divide each square by the total: 9/25 = <b>0.36</b>, 16/25 = <b>0.64</b>.</>,
              why: 'Scaling both amplitudes by one shared factor is the only freedom you have, and it is exactly enough, because it rescales both squares equally.',
            },
            {
              do: <>The amplitudes themselves divide by √25 = 5: <b>0.6</b> and <b>0.8</b>.</>,
              why: 'A factor on the amplitude becomes its square on the probability, so the square root is what the amplitude line needs.',
            },
          ]}
          answer={
            <>
              <MathText value="|\psi\rangle = 0.6|0\rangle + 0.8|1\rangle" />,
              with P(0) = 36% and P(1) = 64%. The legs 3 and 4 with hypotenuse
              5, scaled down until the hypotenuse is 1, are the triangle Fig. 5
              opens on. That is all normalisation ever is.
            </>
          }
        />

        <SelfCheck
          question="A qubit gives 0 nine times in a hundred. Roughly what is |β|?"
          answer={
            <>
              <p>
                P(0) ≈ 0.09, so P(1) ≈ 0.91, and |β| is the square root of
                that, about <b>0.95</b>.
              </p>
              <p>
                Notice how different amplitude and probability can feel. A 9%
                outcome still means |α| = 0.3, which is not zero. Squaring
                makes small amplitudes much smaller as probabilities.
              </p>
            </>
          }
        />
      </Part>
      )}

      {/* ── 06 ───────────────────────────────────────────────────────── */}
      {show('part-complex') && (
      <Part
        id="part-complex"
        index={6}
        eyebrow="The one piece of new arithmetic"
        title="Numbers that carry a direction"
        lede="A sign gives two directions. Why would an amplitude need more? Because real interference is not all or nothing, and a number on a line cannot do anything in between."
      >
        <Split>
        <Prose>
          <p>
            On a number line there are exactly two directions, forwards and
            backwards. That was enough to show cancellation, since <b>+0.7</b>{' '}
            and <b>−0.7</b> add to nothing. But with only two directions, two
            routes of the same size can only fully reinforce or fully cancel.
            Quantum
            amplitudes need every direction in a plane, so that interference
            can vary smoothly between those two extremes.
          </p>
          <p>
            So amplitudes are not points on a line. They are{' '}
            <b>arrows in a plane</b>, with a length and an angle. Numbers of
            that kind are called <b>complex numbers</b>. For this chapter, you
            only need their picture: an arrow with a size and a direction. Walk
            three blocks east and four blocks north and you are five blocks from
            where you started, not seven. Direction is what stops lengths from
            simply piling up.
          </p>
          <p>
            Three facts are all this chapter needs. Amplitudes add{' '}
            <b>tip to tail</b>, like the blocks you walked. The probability is
            the <b>squared length</b> of what you end up with, which is the
            Born rule from the last part, unchanged, now measuring an arrow
            instead of a number. And multiplying by a complex number of length
            1 <b>turns</b> an amplitude without changing its length, which
            leaves every probability alone. That fact will matter when we talk
            about phase.
          </p>
          <p>
            Try it in Fig. 6. Set the angle to 90° and the squared length reads
            2.00, which is the classical answer for two paths of length 1. Now
            turn it to 0° and then to 180°, and watch the same two arrows give
            4.00 and then nothing.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="complex"
            label="Adding two arrows"
            caption="Both amplitudes have length 1. Turn the second one and watch the sum run from 2, through √2 at right angles, to exactly 0 when they oppose. The squared length underneath is how much arrives compared with one path alone. Fig. 4 charted the same quantity with 4.00 shown as 100%, and here the arithmetic shows instead of the waves."
          >
            <ComplexAdd />
          </Figure>

          <Takeaway>
            An amplitude is an arrow, with a length and an angle. Arrows add tip
            to tail, and the probability is the squared length of the result.
          </Takeaway>
        </Rail>
        </Split>

        <Row>
        <RealWorld title="Engineers have done this since the 1890s">
          <p>
            Alternating current is described in exactly this way. A voltage is
            drawn as a turning arrow, called a <em>phasor</em>, and two
            supplies that are out of step add to less than the sum of their
            sizes. Nobody calls this mysterious. The mathematics a quantum
            amplitude needs was already in daily industrial use in electrical
            engineering for about thirty years before anyone wrote down a
            wavefunction.
          </p>
        </RealWorld>

        <Trap
          claim="Complex numbers are an optional convenience."
          truth="They are the simplest system that fits the experiments. Two routes of fixed size on a line can only fully reinforce or fully cancel. A plane of directions lets interference vary smoothly between those extremes, which is what real experiments show."
        />
        </Row>

        <Worked
          title="Two routes, 60° apart"
          question={
            <p>
              An outcome can be reached two ways. Each route has amplitude 0.5,
              and the second is turned 60° from the first. What is the
              probability of that outcome, and what would it have been
              classically?
            </p>
          }
          steps={[
            {
              do: <>Write each arrow as across and up. The first is <b>0.5 across, 0 up</b>. The second is 0.5·cos 60° = <b>0.25 across</b> and 0.5·sin 60° = <b>0.433 up</b>.</>,
              why: 'An arrow is easier to add in across and up form than in length and angle form, and the two descriptions carry exactly the same information.',
            },
            {
              do: <>Add across to across and up to up: <b>0.75 across, 0.433 up</b>.</>,
              why: 'This is tip to tail written out. Walk 0.5 east, then walk the second leg from wherever you ended up.',
            },
            {
              do: <>Length of the result: <MathText value="\sqrt{0.75^2 + 0.433^2} = \sqrt{0.75} \approx 0.866" />.</>,
              why: 'The same Pythagoras as the three blocks east walk, and the same as the normalisation triangle in the previous part.',
            },
            {
              do: <>Square it: <b>0.75</b>.</>,
              why: 'Squaring is the last step, always. Doing it any earlier is what makes the answer classical.',
            },
          ]}
          answer={
            <>
              <b>75%</b>. Squaring first and then adding, which is the
              classical recipe, would have given 0.25 + 0.25 = 50%. The extra
              25 points came from the two arrows partly lining up. Run the same
              four lines at 180° and you get 0% instead. At 90° you get exactly
              the classical 50%, which is the one angle where interference does
              nothing.
            </>
          }
        />

        <SelfCheck
          question="You multiply one of a qubit's two amplitudes by i, which means a quarter turn. Which probability changes?"
          answer={
            <>
              <p>
                <b>Neither.</b> Multiplying by i turns the arrow 90° and leaves
                its length alone, and the probability is the squared length.
              </p>
              <p>
                But the state <em>is</em> different, and the next part is about
                exactly that. You have changed something no measurement of this
                qubit can currently report, and which will decide what happens
                the moment those two amplitudes are made to interfere.
              </p>
            </>
          }
        />
      </Part>
      )}

      {/* ── 07 ───────────────────────────────────────────────────────── */}
      {show('part-phase') && (
      <Part
        id="part-phase"
        index={7}
        eyebrow="The part that is invisible until it isn't"
        title="Phase: the information probabilities cannot see"
        lede="If squaring throws the angle away, does it matter at all? Two answers. The shared angle of both amplitudes does not. The angle between them does."
      >
        <Split lean>
        <Prose>
          <p>
            A complex number has a size and a direction. We have used the size:
            squaring it gives the probability. The direction is called the{' '}
            <b>phase</b>, and the Born rule throws it away completely. Squaring
            a size gives the same answer whichever way the number points.
          </p>
          <p>
            So does phase matter? There are two answers. Turn <em>both</em>{' '}
            amplitudes by the same angle and nothing observable changes. That is
            called the <b>global phase</b>, and it is not part of the physical state.
            |ψ⟩ and −|ψ⟩ are the same qubit written two ways.
          </p>
          <p>
            Turn only <em>one</em> of them and you have a different state. That
            is the <b>relative phase</b>. It changes no probability on its own,
            but it decides what happens when the two amplitudes later interfere.
            It is information that the current measurement cannot see, but a
            later operation can use.
          </p>
          <p>
            Fig. 7 shows both at once. Watch the left dial for a while: both
            hands turn together and nothing in the readout changes. Then drag
            the angle on the right dial from 180° down to 0°. The state changes
            name, from |−⟩ to |+⟩, and the two probabilities under the dials
            stay at 0.50 the whole way.
          </p>
        </Prose>

        <Rail>
          <RealWorld title="Wire one speaker backwards">
            <p>
              Swap the two wires on one speaker of a stereo pair and the bass
              largely disappears from the middle of the room. Each speaker plays
              just as loudly as before. The two cones now move in opposite directions, and where
              the waves overlap they cancel. Swap <em>both</em> speakers and
              nothing at all happens, because only the difference between them
              was ever audible. That is the difference between relative and
              global phase.
            </p>
          </RealWorld>

          <Takeaway>
            Global phase does not change the physical state. Relative phase does.
            Probabilities in the 0/1 basis cannot show it, but interference can.
          </Takeaway>
        </Rail>
        </Split>

        <Figure
          wide
          id="phase"
          label="Global phase versus relative phase"
          caption="Both dials show two hands, one per amplitude. On the left both turn together, so only the global phase changes and the physical state is the same. On the right only one hand turns, so the relative phase changes. At 0° the state is |+⟩ and at 180° it is |−⟩. They give the same 50/50 probabilities in the 0/1 basis, but they are different states."
        >
          <Phase />
        </Figure>

        <SelfCheck
          question="Two labs each hand you a qubit. One is (|0⟩ + |1⟩)/√2, the other is (|0⟩ − |1⟩)/√2. Can you tell which is which by measuring in the 0/1 basis, however many copies you are given?"
          answer={
            <>
              <p>
                <b>No.</b> Both give 50/50, forever. A million shots of each
                produce two histograms you could not tell apart, because the
                only difference between the states is a relative phase and the
                Born rule squares it away.
              </p>
              <p>
                They are still different states, and one gate, the Hadamard
                (taught in the next lesson, <LessonLink id="single_gates" />), separates them completely. |+⟩ becomes |0⟩ and |−⟩ becomes |1⟩,
                each with certainty. That is what "interference turns phase
                into something measurable" means in practice. You do not
                measure the phase. You arrange for it to decide an outcome
                first.
              </p>
            </>
          }
        />
      </Part>
      )}

      {/* ── 08 ───────────────────────────────────────────────────────── */}
      {show('part-bloch') && (
      <Part
        id="part-bloch"
        index={8}
        eyebrow="Putting it on a map"
        title="The Bloch sphere"
        lede="Two complex amplitudes hold four real numbers. Where do two of them go, and what does the picture that is left look like?"
      >
        <Split lean>
        <div>
        <Prose>
          <p>
            Count the free numbers. Two complex amplitudes contain four real
            numbers. Normalisation removes one because the total probability
            must be 1. Global phase removes another because a shared phase is
            not observable. Two numbers are left, so any single-qubit state can
            be written with two angles:
          </p>
        </Prose>

        <div className="chapter-formula">
          <MathText value="|\psi\rangle = \cos(\theta/2)\,|0\rangle + e^{i\phi}\sin(\theta/2)\,|1\rangle" display />
        </div>

        <Prose>
          <p>
            e<sup>iφ</sup> is an arrow of length 1 turned by the angle φ, so it
            turns β without changing its size. θ is how far down from the
            north pole you are, and it sets the balance of probabilities. φ is how far round, and it is the
            relative phase from the last part.
          </p>
          <p>
            Scroll through the landmarks and watch what each angle does. In
            particular, notice that walking
            round the equator changes the state without moving either
            probability at all.
          </p>
          <p>
            The picture is worth reading carefully now, because every gate in
            the next lesson, <LessonLink id="single_gates" />, is a turn of
            this sphere.
          </p>
        </Prose>
        </div>

        <Rail>
          <RealWorld title="It is latitude and longitude">
            <p>
              θ is measured down from the pole rather than up from the equator,
              and φ is longitude. The comparison is worth taking literally. Two
              numbers pin a point on the Earth's surface, and there is no third
              number hiding underneath. A state on the Bloch sphere is complete
              in the same way a latitude and longitude is complete. There is
              nothing else about the qubit left to specify.
            </p>
          </RealWorld>

          <Trap
            claim="The Bloch sphere shows where the qubit really is, and measurement reveals which pole it was secretly nearest."
            truth="The arrow is the complete state, not a pointer to a hidden value. A state on the equator is not secretly at one pole. When you measure it in the 0/1 basis, the measurement produces one of the two outcomes with equal probability."
          />

          <Takeaway>
            Two angles describe any single qubit. θ sets the odds, φ sets the
            phase, and the surface is the entire space of states.
          </Takeaway>
        </Rail>
        </Split>

        <Figure
          wide
          bleed
          id="bloch"
          label="A tour of the sphere"
          caption="θ carries the probabilities and φ carries the relative phase. Every point on the surface is a possible single-qubit state. The classical values |0⟩ and |1⟩ are the two poles."
        >
          <div className="chapter-stage-wrap">
            <ScrollStage
              activeIndex={step}
              onStepRefs={setStepRef}
              steps={LANDMARKS.map((l) => ({ id: l.id, title: l.title, body: l.body }))}
              figure={
                <Suspense fallback={<div className="fig-bloch-placeholder" />}>
                  <BlochTour active={step} />
                </Suspense>
              }
            />
          </div>
        </Figure>

        <Worked
          title="From a point on the sphere back to two amplitudes"
          question={
            <p>
              A state sits at θ = 120°, φ = 90°, which is thirty degrees below
              the equator and a quarter turn round. Write it out and give its
              probabilities.
            </p>
          }
          steps={[
            {
              do: <>Halve the polar angle: θ/2 = <b>60°</b>.</>,
              why: 'The half is the step people most often drop. On the sphere, |0⟩ and |1⟩ are opposite poles, 180° apart. In the amplitudes they are a quarter turn apart, as the arrow in Fig. 3 showed. Halving θ converts one picture into the other.',
            },
            {
              do: <>α = cos 60° = <b>0.5</b>.</>,
              why: 'In this form the |0⟩ amplitude is always real and never negative. All of the relative phase goes on β.',
            },
            {
              do: <>β = e<sup>i·90°</sup> · sin 60° = <b>0.866 i</b>.</>,
              why: 'A quarter turn is multiplication by i, the same quarter turn as the self check two parts back, now with a name and a coordinate.',
            },
            {
              do: <>Square the sizes: 0.5² = <b>0.25</b> and 0.866² = <b>0.75</b>.</>,
              why: 'The i contributes nothing here, exactly as it should. φ never touches a probability.',
            },
          ]}
          answer={
            <>
              <MathText value="|\psi\rangle = 0.5|0\rangle + 0.866\,i\,|1\rangle" />,
              with P(0) = 25% and P(1) = 75%. Every state below the equator
              favours 1 and every state above it favours 0, and moving round at
              a fixed height changes the state without touching either number.
            </>
          }
        />

        <SelfCheck
          question="Where do all the states that give a perfect 50/50 split live on the sphere, and how many of them are there?"
          answer={
            <>
              <p>
                On the <b>equator</b>. There θ = 90°, so cos(45°) = sin(45°)
                and both squares are ½. φ is free, so there are{' '}
                <b>infinitely many</b> of them, one for every longitude.
              </p>
              <p>
                Four have names you will meet constantly: |+⟩ and |−⟩ at φ = 0°
                and 180°, and |+i⟩ and |−i⟩ at 90° and 270°. All four look
                identical to a measurement in the 0/1 basis, and they behave
                completely differently under everything else.
              </p>
            </>
          }
        />
      </Part>
      )}

      {/* ── 09 ───────────────────────────────────────────────────────── */}
      {show('part-measure') && (
      <Part
        id="part-measure"
        index={9}
        eyebrow="The cost of looking"
        title="Measurement gives you one bit and destroys the rest"
        lede="What does one measurement hand you, and what does it cost? One bit, and the state that produced it."
      >
        <Split lean>
        <Prose>
          <p>
            Part 05 gave the Born rule, which says what a measurement{' '}
            <em>returns</em>. It said nothing about what a measurement{' '}
            <em>does</em> to the qubit. This part gives the short answer.
          </p>
          <p>
            Here is the imbalance that makes quantum computing hard. You can
            prepare infinitely many different states by choosing different
            values of α and β. When you measure, you get one bit.
          </p>
          <p>
            The qubit does not go back to how it was. It is left at whichever
            pole your outcome named, with the other amplitude gone. This is
            called <b>collapse</b>. A second measurement in the same basis
            then repeats the first answer, because it is reading the state the
            first measurement left behind.
          </p>
          <p>
            So a single measurement tells you almost nothing about the state
            that produced it. To estimate |α| and |β| you need many identical
            copies, measured one each.
          </p>
          <p>
            Test that in the figure below. Press Measure once and note the
            outcome, then re-prepare the qubit and measure again. Now press Run
            100 shots a few times and compare the observed P(0) with the
            predicted one. One shot is noise, and the tally only starts meaning
            something after a few dozen.
          </p>
        </Prose>

        <Rail>
          <RealWorld title="Some tests destroy what they test">
            <p>
              You can find out whether a match lights by striking it, and then
              you no longer have an unstruck match. Crash testing a car tells you
              what you wanted to know about that car and leaves you without the
              car. Quantum measurement is in that family.
            </p>
            <p>
              You might hope to copy the qubit first and measure the copies. The
              no cloning theorem says an unknown state cannot be copied, and{' '}
              <LessonLink id="measurement" /> proves it.
            </p>
          </RealWorld>
        </Rail>
        </Split>

        <Figure
          wide
          id="measure"
          label="One shot, then a thousand"
          caption="Measure once and the state collapses, so you have to prepare it again before you can measure again. Run enough shots and the bars settle on the marks, which are the Born rule predictions. Individual outcomes are random. The distribution is not."
        >
          <Measurement />
        </Figure>

        <Split lean>
        <Prose>
          <p>
            That is all this lesson needs from measurement. The rest has its
            own lesson, <LessonLink id="measurement" />: how to ask a question
            other than 0 or 1, why the state left behind is the answer itself,
            how filters in a row show a measurement preparing a state, and how
            anyone learns what a state was at all.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            One measurement gives one bit. The original state is not recoverable.
            What is left afterwards is the state matching the answer you got.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="You measure a qubit in some unknown state and get 0. You measure it again straight away. What comes out, and what have you learned?"
          answer={
            <>
              <p>
                <b>0</b>, with certainty, and every time after that too. The
                first measurement left the qubit in |0⟩, so the second
                measurement asks a question whose answer is now fixed.
              </p>
              <p>
                And you have learned <em>nothing new about the original
                state</em>. All the second reading tells you is that the first
                one worked. Repeating the same measurement checks the new state,
                not the original one.
              </p>
            </>
          }
        />
      </Part>
      )}

      {/* ── 10 ───────────────────────────────────────────────────────── */}
      {show('part-traps') && (
      <Part
        id="part-traps"
        index={10}
        eyebrow="The chapter on one page"
        title="Every claim, and what it rests on"
        lede="The chapter made nine claims about one qubit. Each one is listed with the part, figure or rule it came from, so you can go back to the evidence."
      >
        <Split>
        <FoundationsRecap
          caption="Qubits and Quantum States, claim by claim."
          rows={[
            { claim: 'A bit is a physical quantity read through a wide gap.', rests: 'Part 01 and Fig. 1: the noise margin between the two voltage bands.' },
            { claim: 'A qubit is any system with two clean states you can prepare, control and measure.', rests: 'Part 02 and Fig. 2: uneven level spacing makes the bottom two levels addressable.' },
            { claim: 'A state is two amplitudes, α and β, not two stored values.', rests: 'Part 03 and Fig. 3: |ψ⟩ = α|0⟩ + β|1⟩.' },
            { claim: 'Amplitudes add before squaring, so they can cancel.', rests: 'Part 04 and Fig. 4: +0.7 and −0.7 add to zero.' },
            { claim: 'P(0) = |α|² and P(1) = |β|², and the two add to 1.', rests: 'Part 05 and Fig. 5: the Born rule, drawn as Pythagoras.' },
            { claim: 'An amplitude is an arrow with a length and an angle.', rests: 'Part 06 and Fig. 6: arrows add tip to tail.' },
            { claim: 'Relative phase changes the state and no 0/1 probability.', rests: 'Part 07 and Fig. 7: |+⟩ and |−⟩ both read 50/50.' },
            { claim: 'Two angles, θ and φ, place any state on the Bloch sphere.', rests: 'Part 08 and Fig. 8: four real numbers, minus normalisation, minus global phase.' },
            { claim: 'A measurement returns one bit and leaves the state matching it.', rests: 'Part 09 and Fig. 9: collapse, then many shots to see the odds.' },
          ]}
        />

        <Rail>
          <Takeaway>
            A single-qubit state has two complex, normalised amplitudes. A
            measurement uses their squared magnitudes to return one bit, then
            leaves the qubit in the state matching that result.
          </Takeaway>

          <SelfCheck
            question="A friend insists the qubit really does have a definite value before you look, and that we simply cannot know it. Which part of this chapter would you ask them to explain?"
            answer={
              <>
                <p>
                  <b>Part 04.</b> Give a hidden value two routes to the same
                  outcome and that outcome can only become more likely. Amplitudes
                  on two routes can cancel, which needs something a hidden value
                  does not have: a sign, or more generally a phase.
                </p>
                <p>
                  <LessonLink id="superposition" /> turns this into an
                  experiment with a coin and a qubit side by side, and the coin
                  never leaves fifty fifty.
                </p>
              </>
            }
          />
        </Rail>
        </Split>

      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>One qubit, completely described. That is a smaller claim than it sounds, and knowing exactly how small is the best preparation for the next lesson, <LessonLink id="single_gates" />.</>}
        settled={[
          'Read any single qubit state written as α|0⟩ + β|1⟩, or as a column, or as a point on the sphere.',
          'Turn amplitudes into probabilities, and normalise a pair that does not yet total one.',
          'Say what a relative phase is, why no probability reports it, and how interference makes it visible.',
          'Predict what a measurement returns, what it leaves behind, and why a second look tells you nothing.',
          'Explain why amplitudes that cancel rule out a hidden value with odds attached.',
        ]}
        deferred={[
          {
            k: 'Doing things to a state',
            v: <>This chapter prepared states and measured them. What moves a state from one point on the sphere to another, meaning gates and why they have to be reversible, is the next lesson, <LessonLink id="single_gates" />.</>,
          },
          {
            k: 'More than one qubit',
            v: <>Everything here was one qubit, and the Bloch sphere does not survive the jump. Two qubits need four amplitudes, and no picture of two spheres can hold them. That gap is where entanglement lives, and <LessonLink id="entanglement" /> takes it up once gates and measurement are in place.</>,
          },
          {
            k: 'Other questions to ask',
            v: <>Every measurement here was in the 0/1 basis. Other questions exist and give different answers. <LessonLink id="measurement" /> makes that precise, and proves that a state cannot be copied.</>,
          },
          {
            k: 'What goes wrong',
            v: 'Real qubits lose their phase to the environment, in anything from microseconds to seconds depending on the hardware. Decoherence and error correction are the whole reason this is an engineering problem and not a solved one.',
          },
        ]}
      >
        <div className="chapter-handoff">
          <p className="chapter-handoff-label">Now try it</p>
          <p>
            The lab below is the same physics with the controls in your hands.
            Work the guided experiments in order. Each one turns a claim from
            the chapter into something you check rather than accept.
            Then the eight questions at the foot of the page will tell you
            whether it stuck.
          </p>
        </div>
      </ChapterExit>
      )}
    </ChapterRoot>
  )
}

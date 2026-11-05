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
import NoiseZoo from './figures/NoiseZoo.jsx'
import NoiseMixture from './figures/NoiseMixture.jsx'
import NoiseSlice from './figures/NoiseSlice.jsx'
import HiddenPhase from './figures/HiddenPhase.jsx'
import BitFlipMirror from './figures/BitFlipMirror.jsx'
import DepolShrink from './figures/DepolShrink.jsx'
import NoiseClock from './figures/NoiseClock.jsx'
import NoiseCorrelated from './figures/NoiseCorrelated.jsx'
import './chapters.css'

/**
 * Quantum noise models, the chapter that opens the error correction course.
 *
 * The chapter's job is to give a reader the vocabulary needed to talk about
 * imperfection precisely, before the error correction chapter uses every
 * word of it. Four channels, one Bloch picture, one rule: each channel
 * shrinks a different set of axes, and each is invisible in the basis whose
 * axis it leaves alone.
 *
 * Ten parts on five pages:
 *
 *  - 01 what a channel is: a rule that moves the Bloch vector inward.
 *  - 02 why inward: a mixture is a weighted average of Bloch vectors, and
 *    the average of two points on a sphere is inside it. This is the only
 *    tool the rest of the chapter needs, so no density matrices.
 *  - 03 and 04 the bit flip and the phase flip, each derived as an average.
 *  - 05 and 06 the blind basis, then the mirror image and the basis change
 *    that makes a hidden error visible.
 *  - 07 and 08 depolarizing, then amplitude damping and how T1 becomes p.
 *  - 09 what a single-qubit model leaves out: correlated errors (with the
 *    arithmetic), leakage, drift. The syndrome is defined here in one line,
 *    because the next chapter is where it is built.
 *  - 10 the chapter on one page.
 *
 * Every number in the figures comes from figures/noise.js, whose closed-form
 * Bloch maps the chapter test pins. The lab at the foot of the practice page
 * runs the same four maps.
 *
 * Voice: as the rest of the course. Short sentences, plain words, no em
 * dashes anywhere a reader sees.
 */

const FIGURES = ['zoo', 'mixture', 'slice', 'hidden', 'mirror', 'shrink', 'clock', 'correlated']

const RECORD = [
  { k: 'Assumes', v: <>Course 1, especially <LessonLink id="qubits_states" />, <LessonLink id="measurement" /> and <LessonLink id="entanglement" />: the Bloch sphere, measurement in a basis, and what it means for two systems to share one state.</> },
  { k: 'Figures', v: '8, computed from the closed-form Bloch map of each channel' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'A noise channel moves the Bloch vector and never makes it longer.', rests: 'A mixture is the weighted average of Bloch vectors, and an average of points on a sphere lies inside it (Fig. 2).' },
  { claim: 'A bit flip keeps rx and shrinks ry and rz by 1 minus 2p.', rests: 'The average of r, with weight 1 minus p, and the X-flipped vector (rx, minus ry, minus rz), with weight p.' },
  { claim: 'A phase flip keeps rz and shrinks rx and ry by 1 minus 2p.', rests: 'The same average with the Z-flipped vector (minus rx, minus ry, rz) (Fig. 3).' },
  { claim: 'A Z readout cannot see a phase flip on |+⟩. An X readout cannot see a bit flip on |0⟩.', rests: 'The Born rule on the Bloch sphere: P(+1 outcome) = (1 + that component)/2, and the channel leaves that component at its old value (Figs. 4 and 5).' },
  { claim: 'A Hadamard before a Z readout turns it into an X readout.', rests: 'H swaps the x and z axes of the sphere, so P(0) afterwards is (1 + rx)/2.' },
  { claim: 'Depolarizing multiplies every component by 1 minus p, for every state.', rests: 'The average of r with the centre, weights 1 minus p and p (Fig. 6).' },
  { claim: 'Amplitude damping slides every state toward |0⟩, and p = 1 minus exp(minus t/T1).', rests: 'The damping rule (1 minus p) rz + p, and the definition of T1 as the relaxation time (Figs. 6 and 7).' },
  { claim: 'A rare correlated event can decide how often two errors happen together.', rests: 'Two or more errors in three qubits: 3p² minus 2p³ if independent, plus c for a correlated event (Fig. 8).' },
  { claim: 'The dominant channel decides which code can help.', rests: 'A code that only catches bit flips cannot see the phase flips that a short T2 produces.' },
]

export default function NoiseModelChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('noise_model', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="noise_model"
        title="Quantum Noise Models"
        lede="Every real qubit is a device that interacts with its surroundings. This chapter gives you the words to describe what that does to the qubit: four channels, one picture on the Bloch sphere, and the rule that decides which errors a chosen measurement can and cannot see."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Say what a noise channel is, as a rule that moves a Bloch vector inward.</li>
            <li>Explain why a mixture of states has a shorter Bloch vector than a pure state.</li>
            <li>Name the two Pauli channels, and predict what each one does to any starting state.</li>
            <li>Say why a phase flip is invisible in the Z basis and a bit flip is invisible in the X basis, and choose a measurement that shows each.</li>
            <li>Distinguish depolarizing noise from amplitude damping, and turn a T1 time into a damping probability.</li>
            <li>Say what a single-qubit noise model leaves out, and why correlated errors matter to a code.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-channel') && (
      <Part
        id="part-channel"
        index={1}
        eyebrow="What a channel is"
        title="A rule that moves the Bloch vector"
        lede="An ideal gate rotates the Bloch sphere. A noise channel can do something a gate cannot: it can move a state inside the sphere."
      >
        <Split>
        <Prose>
          <p>
            A single qubit has a Bloch vector r = (rx, ry, rz). Its length is
            at most one. A pure state, which is any state you can write as one
            ket, sits on the sphere at length exactly one.
          </p>
          <p>
            A state inside the sphere is called a mixed state. It describes a
            qubit whose preparation you are unsure of. At the centre, length
            zero, the qubit is equally likely to read 0 or 1 in every basis.
            The next part shows exactly how a mixed state arises.
          </p>
          <p>
            An ideal gate is a rotation of the sphere. It moves a point to
            another point at the same length. A pure state stays pure. That is
            what unitary means, in one picture.
          </p>
          <p>
            A noise channel is a rule that takes the Bloch vector before the
            noise and returns the Bloch vector after it. The rules in this
            chapter never make the vector longer, and most of them make it
            shorter. Four channels turn up in almost every account of the
            subject:
          </p>
          <MathText value="\text{bit flip} \;:\; (r_x, r_y, r_z) \;\mapsto\; (r_x,\; (1{-}2p)\,r_y,\; (1{-}2p)\,r_z)" display />
          <MathText value="\text{phase flip} \;:\; (r_x, r_y, r_z) \;\mapsto\; ((1{-}2p)\,r_x,\; (1{-}2p)\,r_y,\; r_z)" display />
          <MathText value="\text{depolarizing} \;:\; (r_x, r_y, r_z) \;\mapsto\; (1{-}p)(r_x, r_y, r_z)" display />
          <MathText value="\text{amp. damping} \;:\; (r_x, r_y, r_z) \;\mapsto\; (\sqrt{1{-}p}\,r_x,\; \sqrt{1{-}p}\,r_y,\; (1{-}p)\,r_z + p)" display />
          <p>
            In each rule p is the error probability, a number from 0 (no
            noise) to 1. The rest of the chapter takes the four rules one at a
            time and says where each comes from.
          </p>
        </Prose>

        <Figure
          id="zoo"
          label="Four channels, one Bloch view"
          caption="Pick a state, pick a channel, drag the error probability p. The grey arrow is the state before the channel and the coloured arrow is the state after. Three channels pull the arrow toward the centre. Amplitude damping pulls it toward |0⟩ instead."
        >
          <NoiseZoo />
        </Figure>
        </Split>

        <Row>
        <Takeaway>
          A noise channel is a rule that maps the Bloch vector before the noise
          to the Bloch vector after it. The rule never makes the vector longer.
          Different channels shrink different axes, and one of them pulls
          toward |0⟩ rather than toward the centre.
        </Takeaway>

        <Trap
          claim="Noise is randomness added to the answer at the end."
          truth="Noise acts on the state before any measurement is made. The channel has already moved the Bloch vector by the time the readout starts. Adding random flips to the final counts would miss every effect on phase, which changes interference and leaves the counts in one basis alone."
        />
        </Row>

        <SelfCheck
          question="The Bloch vector after depolarizing at p = 1 is at the origin. What does its histogram look like in the Z basis, the X basis and the Y basis?"
          answer="50 and 50 in all three. The probability of the +1 outcome along any axis is (1 + that component)/2, and every component is zero. The state has forgotten every direction, so no measurement can tell it apart from any other state at the centre."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-mixture') && (
      <Part
        id="part-mixture"
        index={2}
        eyebrow="Where a shorter vector comes from"
        title="A mixture is a weighted average"
        lede="Why does noise shorten the Bloch vector? Every channel in this chapter is built from one idea: if you do not know which of two states was prepared, the qubit is described by the average of their Bloch vectors."
      >
        <Split>
        <Prose>
          <p>
            Suppose a machine prepares state A with probability w and state B
            with probability 1 minus w, and does not tell you which. Every
            measurement you make is then a weighted average of what A would
            give and what B would give.
          </p>
          <p>
            The Born rule on the Bloch sphere is linear in the components:
            the probability of the +1 outcome along an axis is (1 + that
            component)/2. So the averaged measurements are exactly those of
            one Bloch vector, the weighted average:
          </p>
          <MathText value="r \;=\; w\, r_A \;+\; (1-w)\, r_B" display />
          <p>
            This average lies on the straight line between rA and rB. If the
            two states differ, that line cuts through the inside of the
            sphere, so the mixture is shorter than one. A shorter Bloch vector
            means a state you know less about.
          </p>
          <p>
            Noise produces mixtures this way. A qubit interacts with its
            surroundings, called the environment, and becomes{' '}
            <LessonLink id="entanglement">entangled</LessonLink> with it. Nobody
            reads the environment, so from the qubit's side the result is a
            mixture of the possible outcomes.
          </p>
        </Prose>

        <Figure
          id="mixture"
          label="Two pure states and their mixture"
          caption="Pick a pair of pure states and drag w, the probability of the first one. The dot is the weighted average of the two vectors. It moves along the dashed chord between them, so it sits inside the circle for every w between 0 and 1. The readout gives its length and its purity."
        >
          <NoiseMixture />
        </Figure>
        </Split>

        <Split lean>
        <Prose>
          <p>
            A single number tracks how mixed a state is. The purity is (1 +
            length squared)/2. It is 1 for a pure state and 1/2 at the centre,
            which is the least pure a qubit can be.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            Not knowing which of two states was prepared is described by the
            weighted average of their Bloch vectors. That average is inside the
            sphere. Every channel in this chapter is an average of this kind.
          </Takeaway>

          <Trap
            claim="A mixture of |0⟩ and |1⟩ is the same as the superposition |+⟩."
            truth="An equal mixture of |0⟩ and |1⟩ averages (0, 0, 1) and (0, 0, -1) to the centre, length zero. |+⟩ is the pure state (1, 0, 0). Both read 50 and 50 in the Z basis, but |+⟩ reads + with certainty in the X basis and the mixture reads 50 and 50 there too."
          />
        </Rail>
        </Split>

        <Worked
          title="Mixing |0⟩ and |+⟩"
          question="A machine prepares |0⟩ or |+⟩ with probability one half each. What is the Bloch vector, its length, and the purity?"
          steps={[
            { do: 'Write the two vectors: |0⟩ is (0, 0, 1) and |+⟩ is (1, 0, 0).', why: 'These are the north pole and the point on the equator facing x.' },
            { do: 'Average with weights one half: r = (0.5, 0, 0.5).', why: 'Each component is the weighted average of the two components.' },
            { do: 'Length is the square root of 0.25 + 0.25, which is about 0.71.', why: 'The point is the midpoint of the chord, inside the sphere.' },
            { do: 'Purity is (1 + 0.5)/2 = 0.75.', why: 'Length squared is 0.5.' },
          ]}
          answer={<p>The mixture is (0.5, 0, 0.5), at length about 0.71 and purity 0.75. It reads 0 in the Z basis with probability (1 + 0.5)/2 = 0.75, which matches averaging 1 (from |0⟩) and 0.5 (from |+⟩).</p>}
        />

        <SelfCheck
          question="Mix |+⟩ and |−⟩ with probability one half each. What is the Bloch vector, and could any measurement tell it apart from an equal mixture of |0⟩ and |1⟩?"
          answer="(1, 0, 0) and (-1, 0, 0) average to (0, 0, 0), the centre. The equal mixture of |0⟩ and |1⟩ is also (0, 0, 0). Every measurement depends only on the Bloch vector, so no measurement can tell the two preparations apart."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-pauli') && (
      <Part
        id="part-pauli"
        index={3}
        eyebrow="The bit flip"
        title="An X error, applied some of the time"
        lede="The bit flip channel applies X with probability p and does nothing otherwise. Averaging the two cases gives its rule."
      >
        <Split lean>
        <Prose>
          <p>
            The X gate swaps the amplitudes of |0⟩ and |1⟩. On the Bloch
            sphere it is a half turn about the x axis. It sends (rx, ry, rz) to
            (rx, minus ry, minus rz).
          </p>
          <p>
            The bit flip channel leaves the state alone with probability 1
            minus p and applies X with probability p. By the previous part, the
            result is the weighted average of the two vectors:
          </p>
          <MathText value="(1-p)(r_x, r_y, r_z) + p\,(r_x, -r_y, -r_z) \;=\; (r_x,\; (1{-}2p)\,r_y,\; (1{-}2p)\,r_z)" display />
          <p>
            So rx is untouched, and ry and rz shrink by the factor 1 minus 2p.
            At p = 1/2 the factor is zero and the y and z components are gone.
            At p = 1 the factor is minus one, which is a certain X gate rather
            than noise.
          </p>
          <p>
            A state is an eigenstate of X when X leaves it unchanged up to a
            sign. |+⟩ and |−⟩ are the eigenstates of X, and they lie on the x
            axis. The bit flip channel leaves both of them exactly where they
            were. The next part shows the mirror image: a channel that leaves
            the z axis alone instead.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            The bit flip channel keeps rx and shrinks ry and rz by 1 minus 2p.
            It cannot affect |+⟩ or |−⟩, the eigenstates of X, which sit on the
            axis it keeps.
          </Takeaway>

          <Trap
            claim="A bit flip channel at p = 1/2 turns every state into a coin toss."
            truth="Only for the y and z components. At p = 1/2 the rule gives (rx, 0, 0), so |+⟩ is still |+⟩ and still reads + with certainty in the X basis. A channel shrinks the axes it acts on, not the whole vector."
          />
        </Rail>
        </Split>

        <Worked
          title="A bit flip on |0⟩ and on |+⟩"
          question="Apply the bit flip channel with p = 0.25 to |0⟩ and to |+⟩. Where does each go?"
          steps={[
            { do: 'The shrink factor is 1 minus 2p = 0.5.', why: 'One minus twice the error probability.' },
            { do: '|0⟩ is (0, 0, 1). It goes to (0, 0, 0.5).', why: 'Only rz is nonzero, and rz shrinks by 0.5.' },
            { do: 'In the Z basis it now reads 0 with probability (1 + 0.5)/2 = 0.75.', why: 'A quarter of the time X turned |0⟩ into |1⟩.' },
            { do: '|+⟩ is (1, 0, 0). It stays at (1, 0, 0).', why: 'rx is untouched, and ry and rz were already zero.' },
          ]}
          answer={<p>|0⟩ moves to (0, 0, 0.5) and reads 1 a quarter of the time. |+⟩ does not move at all, because it is an eigenstate of X. The same channel damages one state and leaves the other alone.</p>}
        />

        <SelfCheck
          question="Apply the bit flip channel with p = 0.1 to |1⟩. What is the probability of reading 1 in the Z basis afterwards?"
          answer="|1⟩ is (0, 0, -1). The factor is 1 minus 0.2 = 0.8, so rz becomes -0.8. P(0) is (1 - 0.8)/2 = 0.1, so P(1) is 0.9. That matches the description: X turned |1⟩ into |0⟩ one time in ten."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-phaseflip') && (
      <Part
        id="part-phaseflip"
        index={4}
        eyebrow="The phase flip"
        title="A Z error, and why it differs"
        lede="The phase flip channel applies Z with probability p. It damages the opposite axes from the bit flip, and on most hardware it is the more common of the two."
      >
        <Split>
        <Prose>
          <p>
            The Z gate leaves the amplitude of |0⟩ alone and changes the sign
            of the amplitude of |1⟩. The probabilities of 0 and 1 do not
            change. On the Bloch sphere Z is a half turn about the z axis. It
            sends (rx, ry, rz) to (minus rx, minus ry, rz).
          </p>
          <p>
            The phase flip channel applies Z with probability p. The same
            average as before gives the rule:
          </p>
          <MathText value="(1-p)(r_x, r_y, r_z) + p\,(-r_x, -r_y, r_z) \;=\; ((1{-}2p)\,r_x,\; (1{-}2p)\,r_y,\; r_z)" display />
          <p>
            Now rz is untouched and rx and ry shrink. Those two components
            describe the relative phase between |0⟩ and |1⟩, which is what
            every superposition carries. The eigenstates of Z, |0⟩ and |1⟩, are
            left alone.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="slice"
            label="What each channel does to every state at once"
            caption="Switch between channels and move the error probability slider. The grey circle is every pure state in the x and z plane. The coloured curve is where the channel sends all of them. A bit flip keeps the width along x and squashes z. A phase flip keeps the height along z and squashes x. Depolarizing shrinks the circle evenly, and damping shrinks it and moves its centre toward |0⟩."
          >
            <NoiseSlice />
          </Figure>

          <RealWorld title="Two clocks a hardware team quotes">
            <p>
              T2 is the time over which rx and ry decay on an idle qubit. T1,
              which part 08 uses, is the time over which |1⟩ relaxes to |0⟩. T2
              can never be longer than twice T1, and on many devices it is
              shorter than T1. That makes the phase the more fragile part of the
              state.
            </p>
          </RealWorld>
        </Rail>
        </Split>

        <Worked
          title="A phase flip on |+⟩"
          question="Apply the phase flip channel with p = 0.1 to |+⟩. What is the new Bloch vector, and what are its Z and X readouts?"
          steps={[
            { do: 'Start from (1, 0, 0).', why: '|+⟩ points along x.' },
            { do: 'The factor is 1 minus 0.2 = 0.8, so the vector is (0.8, 0, 0).', why: 'rx shrinks; rz was zero and stays zero.' },
            { do: 'Z basis: P(0) = (1 + 0)/2 = 0.5.', why: 'The same as before the noise.' },
            { do: 'X basis: P(+) = (1 + 0.8)/2 = 0.9.', why: 'Before the noise it was 1.' },
          ]}
          answer={<p>The state is (0.8, 0, 0). The Z readout is 50 and 50, exactly as before. The X readout drops from certain + to + nine times in ten. The damage is real, and only one of the two readouts reports it.</p>}
        />

        <Row>
        <Takeaway>
          The phase flip channel keeps rz and shrinks rx and ry by 1 minus 2p.
          A bit flip and a phase flip damage different axes, so a protection
          against one does nothing against the other.
        </Takeaway>

        <Trap
          claim="Only the bit flip really happens; a phase flip is a mathematical trick."
          truth="Both are physical, and on most hardware the phase flip happens more often. A slow drift in a qubit's frequency, from a stray magnetic field or a laser's phase, changes the relative phase of |0⟩ and |1⟩. The name only sounds abstract because a classical bit has no phase."
        />
        </Row>

        <SelfCheck
          question="Apply the phase flip channel to |0⟩ at any p. What comes out, and why?"
          answer="|0⟩, unchanged, at every p. Its Bloch vector is (0, 0, 1) and the phase flip channel leaves rz alone. Z acting on |0⟩ gives |0⟩ back, because |0⟩ is an eigenstate of Z."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-hidden') && (
      <Part
        id="part-hidden"
        index={5}
        eyebrow="The blind basis"
        title="How an error hides from one measurement"
        lede="A phase flip on |+⟩ leaves every Z-basis count untouched at every error rate. This is the most important fact in the chapter."
      >
        <Split>
        <Prose>
          <p>
            Start at |+⟩, whose Bloch vector is (1, 0, 0). Apply the phase
            flip channel with any probability p. The rule sends it to (1 minus
            2p, 0, 0). The z component was zero and it still is.
          </p>
          <p>
            The probability of reading 0 in the Z basis is (1 + rz)/2. That is
            1/2 before the channel and 1/2 after, at every value of p. A
            histogram of Z-basis shots looks the same however large p is.
          </p>
          <p>
            The probability of reading + in the X basis is (1 + rx)/2. That
            starts at 1 and falls in a straight line to 0 as p climbs to 1.
            The channel damaged the state either way. The two bases report on
            two different components, and only one of them changed.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="hidden"
            label="Phase flip on |+⟩, in two bases"
            caption="Drag the phase-flip probability. The Z bars stay at 0.50 and 0.50 at every p, because rz was zero and stays zero. The X bars move from 1 and 0 toward 0.50 and 0.50, and would reach |−⟩ at p = 1. Same channel, two different readouts."
          >
            <HiddenPhase />
          </Figure>

          <RealWorld title="Why a benchmark reads more than one basis">
            <p>
              Randomized benchmarking and process tomography both test a gate by
              preparing many states and reading many bases. A test that only read
              the Z basis would report no error for a phase flip channel at any
              rate. The device would then fail on every algorithm that depends
              on interference.
            </p>
          </RealWorld>
        </Rail>
        </Split>

        <Row>
        <Takeaway>
          The basis a measurement uses decides which errors it can see. A
          phase flip on |+⟩ is invisible in Z and visible in X. A check of a
          device has to read more than one basis.
        </Takeaway>

        <Trap
          claim="If the Z basis histogram is right, the state is right."
          truth="The histogram depends only on rz. A channel can leave rz alone and shrink rx and ry. That is exactly what a phase flip does to |+⟩, and phase flips are the more common error on most hardware."
        />
        </Row>

        <SelfCheck
          question="A device has phase-flip probability 0.2 per gate. A circuit prepares |+⟩, applies one gate, and measures Z. What histogram do you read, and what have you learned about the phase noise?"
          answer="50 and 50. You have learned nothing about the phase noise, because the Z readout only depends on rz and the phase flip does not change rz. Part 06 shows the one gate that fixes this."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-mirror') && (
      <Part
        id="part-mirror"
        index={6}
        eyebrow="The mirror image"
        title="Choosing a measurement that sees the error"
        lede="A bit flip hides from the X basis the way a phase flip hides from Z. Hardware usually measures only Z, so seeing a phase flip means rotating the state before reading it."
      >
        <Split>
        <Prose>
          <p>
            Swap the roles. Prepare |0⟩, at (0, 0, 1), and apply the bit flip
            channel. The rule sends it to (0, 0, 1 minus 2p). Now the Z readout
            moves and the X readout stays at 50 and 50.
          </p>
          <p>
            Each Pauli channel is invisible in the basis made of its own
            eigenstates. No single basis is blind to both, but no single basis
            sees both either. A check that wants to see both errors reads two
            bases.
          </p>
        </Prose>

        <Figure
          id="mirror"
          label="Bit flip on |0⟩, the mirror image"
          caption="Drag the bit-flip probability. Now the Z bars move and the X bars stay at 0.50 and 0.50. Compare with Fig. 4: each Pauli channel is invisible in the basis of its own eigenstates, so seeing both kinds of error takes two bases."
        >
          <BitFlipMirror />
        </Figure>
        </Split>

        <Split lean>
        <Prose>
          <p>
            Most hardware has one measurement, in the Z basis. To read rx
            instead, apply a Hadamard first. H is a half turn about the
            diagonal between x and z, so it swaps rx and rz. After H, the
            probability of reading 0 is (1 + the old rx)/2.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            A bit flip is invisible in X and a phase flip is invisible in Z. To
            see a phase flip on hardware that measures Z, apply a Hadamard before
            the readout.
          </Takeaway>

          <Trap
            claim="A basis change before readout adds an error of its own, so it cannot be used to measure noise."
            truth="The Hadamard is a gate like any other and has its own small error. Benchmarking separates the two by repeating the noisy gate many times before one readout, so the gate's error grows with the count and the readout's stays fixed."
          />
        </Rail>
        </Split>

        <Worked
          title="Making a phase flip visible"
          question="A phase flip channel with p = 0.1 acts on |+⟩. You can only measure in the Z basis. Which circuit shows the error, and what does it read?"
          steps={[
            { do: 'After the noise the state is (0.8, 0, 0).', why: 'Part 04 computed this.' },
            { do: 'Measuring Z now gives P(0) = 0.5.', why: 'rz is zero, so this shows nothing.' },
            { do: 'Apply H first. The vector becomes (0, 0, 0.8).', why: 'H swaps the x and z components and flips the sign of y.' },
            { do: 'Measure Z: P(0) = (1 + 0.8)/2 = 0.9.', why: 'With no noise this would be 1, so the 0.1 shortfall is the error probability p.' },
          ]}
          answer={<p>Apply H, then measure Z. You read 1 a tenth of the time, which is exactly p. The same hardware that showed nothing with a plain readout now reports the phase flip.</p>}
        />

        <SelfCheck
          question="A bit flip channel acts on |+⟩. Which readout, Z or X, would show the error, and how large would it be?"
          answer="Neither. |+⟩ is an eigenstate of X, so the bit flip leaves it at (1, 0, 0). The Z readout is 50 and 50 and the X readout is certain +, exactly as with no noise. There is no error to see: this state is immune to this channel."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-shrink') && (
      <Part
        id="part-shrink"
        index={7}
        eyebrow="Depolarizing"
        title="A channel with no favourite direction"
        lede="What if the noise has no favourite axis? The Pauli channels each leave one axis alone. Depolarizing shrinks all three by the same amount."
      >
        <Split lean>
        <Prose>
          <p>
            The depolarizing channel is a simple model of many small
            imperfections at once. With probability 1 minus p it leaves the
            state alone. With probability p it replaces the state with the
            centre of the sphere, the state that reads 50 and 50 in every
            basis.
          </p>
          <p>
            The average of r and the zero vector, with weights 1 minus p and p,
            is (1 minus p) r. Every component is multiplied by 1 minus p, for
            every starting state. At p = 1 every state reaches the centre.
          </p>
          <p>
            This is why depolarizing is the default model when nothing else is
            known. It does not prefer bit flips or phase flips. Benchmarking
            reports one number per gate, and depolarizing is the channel that
            one number describes most directly.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            Depolarizing multiplies the Bloch vector by 1 minus p, so every state
            shrinks toward the centre by the same factor. It is the channel with
            no preferred axis.
          </Takeaway>

          <Trap
            claim="Depolarizing at p means each qubit is replaced by a random bit with probability p, so the error rate in the Z basis is p."
            truth="Replacing the state with the centre gives a wrong outcome only half the time, because the centre still reads the right answer with probability one half. So the Z-basis error for |0⟩ is p/2, not p. At p = 0.2 it reads 1 with probability 0.1."
          />
        </Rail>
        </Split>

        <Worked
          title="The same shrink for every state"
          question="Apply depolarizing with p = 0.2 to |0⟩ and to |+⟩. What are the lengths, and what does each read in its own basis?"
          steps={[
            { do: '|0⟩ goes to (0, 0, 0.8). Length 0.8.', why: 'Every component times 1 minus 0.2.' },
            { do: '|+⟩ goes to (0.8, 0, 0). Length 0.8.', why: 'The same factor, along a different axis.' },
            { do: '|0⟩ now reads 0 in Z with probability 0.9.', why: '(1 + 0.8)/2.' },
            { do: '|+⟩ now reads + in X with probability 0.9.', why: 'The same number, in the matching basis.' },
          ]}
          answer={<p>Both states end at length 0.8, and each reads its own outcome nine times in ten. Depolarizing treats every state the same, which a bit flip or a phase flip does not.</p>}
        />

        <SelfCheck
          question="Under depolarizing at p = 0.5, what is the length of the Bloch vector for a pure input, and what is the purity?"
          answer="Half the input length, so 0.5. The purity is (1 + 0.25)/2 = 5/8. The state is neither pure nor at the centre. It is an equal mixture of the original state and the centre."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-damping') && (
      <Part
        id="part-damping"
        index={8}
        eyebrow="Amplitude damping"
        title="A channel with a destination"
        lede="Energy loss does not pull a state toward the centre. It pulls it toward |0⟩, the lowest energy state, and the rate is set by the qubit's T1."
      >
        <Split>
        <Prose>
          <p>
            On most hardware |1⟩ is a state with more energy than |0⟩. The
            environment can absorb that energy, which takes |1⟩ to |0⟩ and
            never the other way. The amplitude damping channel models this
            loss. Its rule is:
          </p>
          <MathText value="(r_x, r_y, r_z) \;\mapsto\; \bigl(\sqrt{1-p}\, r_x,\; \sqrt{1-p}\, r_y,\; (1-p)\, r_z + p\bigr)" display />
          <p>
            Here p is the probability that a |1⟩ has decayed. The rz rule moves
            rz a fraction p of the way toward 1. At p = 1 the vector is (0, 0,
            1), which is |0⟩, whatever the starting state. Damping is not a
            shrink toward the centre. It is a slide toward the ground state.
          </p>
          <p>
            The transverse components shrink by the square root of 1 minus p,
            more slowly than rz moves. That is why damping on |+⟩ and damping
            on |1⟩ trace different curves in the figure, while depolarizing
            gives every state the same straight line. In{' '}
            <LessonLink id="quantum_error_correction" />, the
            distinction matters: a code has to correct both the decay (a bit
            flip toward |0⟩) and the dephasing that comes with it.
          </p>
        </Prose>

        <Figure
          id="shrink"
          label="Bloch length against error probability"
          caption="Move the error probability slider and watch the three curves. Depolarizing is a straight line from 1 to 0, the same for every state. Damping on |+⟩ and damping on |1⟩ are two different curves, and both return to length 1 at p = 1, because there the state is |0⟩."
        >
          <DepolShrink />
        </Figure>
        </Split>

        <Worked
          title="Where |1⟩ goes under damping"
          question="|1⟩ has Bloch vector (0, 0, -1). Apply amplitude damping with p = 0.5. Where does it land?"
          steps={[
            { do: 'The rz rule gives (1 minus 0.5)(-1) + 0.5 = 0.', why: 'Half the population has relaxed.' },
            { do: 'rx and ry stay zero.', why: 'They start at zero, and the rule multiplies them.' },
            { do: 'The vector is (0, 0, 0), the centre.', why: 'An equal mixture of |0⟩ (relaxed) and |1⟩ (not yet).' },
          ]}
          answer={<p>|1⟩ at p = 0.5 is at the centre. For larger p the vector keeps moving up toward (0, 0, 1). The centre is a point damping passes through on the way to |0⟩, not where it stops.</p>}
        />

        <Split>
        <Prose>
          <p>
            A hardware sheet gives T1, a time, rather than p. T1 is the time
            constant of the decay of |1⟩. After waiting a time t the damping
            probability is:
          </p>
          <MathText value="p \;=\; 1 - e^{-t/T_1}" display />
        </Prose>

        <Rail>
          <Figure
            id="clock"
            label="Turning T1 into a damping probability"
            caption="Set T1 and a waiting time t. The curve is p = 1 minus exp(minus t/T1) and the dot is the chosen wait. At t = T1 the probability is about 0.63. A gate a thousand times shorter than T1 has p near 0.001."
          >
            <NoiseClock />
          </Figure>

          <Takeaway>
            Amplitude damping slides every state toward |0⟩. Its probability for
            a wait t is 1 minus exp(minus t/T1). It is the model of energy loss.
          </Takeaway>

          <Trap
            claim="At p = 1 the state is fully random for any channel."
            truth="For depolarizing, yes: the vector reaches the centre. For amplitude damping the vector reaches |0⟩, a pure state. Full damping resets a qubit and full depolarizing erases it."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A qubit has T1 = 100 µs. A gate takes 50 ns. What is the damping probability during one gate, roughly?"
          answer="t/T1 is 0.05/100 = 0.0005. For small values 1 minus exp(minus x) is close to x, so p is about 0.0005, or 5 in 10,000. A qubit that sits idle for 10 µs instead has p = 1 minus exp(-0.1), about 0.095."
        />
      </Part>
      )}

      {/* 09 */}
      {show('part-scope') && (
      <Part
        id="part-scope"
        index={9}
        eyebrow="What the model leaves out"
        title="A noise model is a description, not the device"
        lede="Every channel in this chapter acts on one qubit, independently of its neighbours. Real devices also have errors that hit several qubits together, and those matter most to a code."
      >
        <Split>
        <Prose>
          <p>
            The error correction lesson spreads one qubit over several and
            checks them for errors. A code that corrects one error fails when
            two happen in the same block. If each of three qubits fails
            independently with probability p, the chance of two or more
            failures is 3p² minus 2p³. For small p that is about 3p², far
            smaller than p.
          </p>
          <p>
            <b>Correlated errors</b> break that estimate. A correlated error is
            one physical event that damages two or more qubits at once. A high
            energy particle can disturb a patch of a chip. A control pulse can
            leak onto a neighbour, which is called crosstalk. If such an event
            has probability c, two errors happen together with probability at
            least c.
          </p>
        </Prose>

        <Figure
          id="correlated"
          label="Two errors at once, with and without correlated events"
          caption="Set the per-qubit error p and the probability c of one event that hits two qubits together. The bars show, on a log scale, how often a block of three qubits sees two or more errors. When c is larger than about 3p², the correlated events decide the failure rate even though c is much smaller than p."
        >
          <NoiseCorrelated />
        </Figure>
        </Split>

        <Worked
          title="A rare event that dominates"
          question="Three qubits each fail with p = 0.01. A correlated event that flips two of them happens with c = 0.001. How often do two or more errors occur?"
          steps={[
            { do: 'Independent part: 3(0.01)² minus 2(0.01)³ = 0.000298.', why: 'Three ways to pick a pair, minus the overlap where all three fail.' },
            { do: 'Add the correlated event: 0.001 + 0.999 times 0.000298, about 0.0013.', why: 'Either the event happens, or it does not and the qubits fail on their own.' },
            { do: 'Compare: 0.0013 is about 4.4 times 0.000298.', why: 'An event ten times rarer than a single error quadrupled the failure rate.' },
          ]}
          answer={<p>About 0.0013 per round, of which three quarters comes from the correlated event. A code designed for independent errors would underestimate its own failure rate by a factor of four.</p>}
        />

        <Split lean>
        <Prose>
          <p>
            <b>Leakage</b> is a second gap. A qubit is usually two levels of a
            device that has more. A control error can push population into a
            third level. That state is not on the Bloch sphere at all. A code
            reads errors through its syndrome, which is the list of results of
            its parity checks, measured without reading the stored data. A
            leaked qubit gives syndrome results the code was not designed to
            interpret.
          </p>
          <p>
            <b>Drift</b> is the third. Coherence times change from day to day
            and from qubit to qubit. A noise model is a snapshot, which is why
            devices are benchmarked again on a schedule.
          </p>
          <p>
            None of this is a reason to drop the four channels. The next lesson
            shows that a syndrome measurement turns any single-qubit error into
            one of the Pauli errors named here. The channel that dominates a
            device decides which code can help. If phase flips dominate, a code
            that only catches bit flips adds qubits for the phase noise to land
            on and catches none of it.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            A single-qubit noise model does not include correlated errors,
            leakage or drift. A rare event that hits two qubits together can
            decide how often a code fails. The channels are still the right
            vocabulary, because the dominant channel decides which code helps.
          </Takeaway>

          <Trap
            claim="Once a device is characterised, its noise model is fixed."
            truth="Every number in a noise model drifts. Coherence times vary from day to day and from qubit to qubit, gate errors change after a recalibration, and a defect near a qubit can change its T1 by a factor of two. The model has to be measured again."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A team reports T2 much shorter than T1. Which channel dominates, and what does that mean for a code that only catches bit flips?"
          answer="A short T2 means the phase components decay first, so the phase flip channel dominates. A code that only catches bit flips cannot see phase flips. It also uses three qubits where there was one, so there are three times as many places for a phase flip to land. It is worse than no code at all."
        />
      </Part>
      )}

      {/* 10 */}
      {show('part-claims') && (
      <Part
        id="part-claims"
        index={10}
        eyebrow="The chapter on one page"
        title="Every claim, and what it rests on"
        lede="Nine claims, each next to the rule or the figure that supports it."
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
            Four channels, one Bloch picture. Each channel is an average of the
            state with a damaged copy of it, and each one is invisible in the
            basis whose axis it leaves alone. Naming the channel comes before
            choosing the code.
          </Takeaway>

          <SelfCheck
            question="In one sentence: why name the noise channel rather than only quote an error rate?"
            answer="Because the channel decides which measurement can see the error and which code can correct it, and an error rate on its own decides neither."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below runs the same four channels on one qubit, with both readouts side by side. The next lesson, <LessonLink id="quantum_error_correction" />, starts on the two Pauli errors this one named.</>}
        settled={[
          'Pick a state and a channel and predict where the Bloch vector goes.',
          'Say which basis shows a phase flip and which shows a bit flip, and check both readouts.',
          'Tell depolarizing noise from amplitude damping by where the vector ends at full strength.',
          'Read the Bloch length as how much of the state survives the noise.',
        ]}
        deferred={[
          {
            k: 'Correlated errors',
            v: 'The lab acts on one qubit. The arithmetic of part 09 showed why events that hit two qubits at once matter to a code; measuring them needs a multi-qubit device.',
          },
          {
            k: 'Leakage',
            v: 'A qubit is two levels of a device with more, and control errors can push population out of the qubit levels. That is not on any Bloch sphere, and correcting it needs a separate leakage reduction step.',
          },
          {
            k: 'Noise with memory',
            v: 'Every rule here treated each gate as an independent chance to fail. On real hardware the environment can remember, so an error at one moment makes an error a moment later more likely. A serious noise budget models it.',
          },
          {
            k: 'What to do next',
            v: <>The next lesson is <LessonLink id="quantum_error_correction" />. It uses the bit flip and phase flip as targets and shows why catching only one kind of error is worse than catching none.</>,
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

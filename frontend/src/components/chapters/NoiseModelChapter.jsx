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
import NoiseZoo from './figures/NoiseZoo.jsx'
import HiddenPhase from './figures/HiddenPhase.jsx'
import BitFlipMirror from './figures/BitFlipMirror.jsx'
import DepolShrink from './figures/DepolShrink.jsx'
import NoiseClaims from './figures/NoiseClaims.jsx'
import './chapters.css'

/**
 * Quantum noise models, the intermediate track's ninth hand-built chapter.
 *
 * The chapter's job is to give a reader the vocabulary needed to talk about
 * imperfection precisely, and to do that before the error-correction chapter
 * uses every word of it. Four channels, one Bloch picture, one truth: each
 * channel shrinks a different pair of axes, and each is invisible in the
 * basis where the axis it does not touch happens to be measured.
 *
 * So the argument is laid out in that order:
 *
 *  - 01 says what a noise channel is, in one line: it is a rule for how the
 *    Bloch vector moves. This is the framing the rest of the chapter uses
 *    rather than the density matrix, because everything below is a picture
 *    on the sphere.
 *  - 02 is the bit flip and the phase flip, side by side. They are the two
 *    Pauli errors the QEC chapter needs, and they are the first place a
 *    reader meets an error that leaves classical counts alone.
 *  - 03 is the reason 02 exists. A phase flip on |+> is invisible in the Z
 *    basis at every error rate, and loud in the X basis. Its mirror image
 *    is a bit flip on |0>, which is silent in X and loud in Z. The two
 *    figures share a shape on purpose.
 *  - 04 is the depolarizing channel, which shrinks toward the centre, and
 *    amplitude damping, which does not: it has a destination, |0>, and the
 *    two curves in the figure cross rather than agree. That distinction is
 *    what makes damping a physical model and depolarizing a bookkeeping one.
 *  - 05 is the accounting: what a noise model actually models, what it does
 *    not, and why the whole vocabulary exists in the first place.
 *  - 06 is the claims table.
 *
 * Every number in the figures comes from figures/noise.js, whose closed-form
 * Bloch maps are the diagonal of the corresponding quantum-map matrix. So a
 * reader dragging a slider and a reader deriving it by hand see the same
 * numbers, and the lab at the foot of the last page runs on the same
 * equations.
 *
 * Voice: as the rest of the course. Short sentences, plain words, no em
 * dashes anywhere a reader sees.
 */

const FIGURES = ['zoo', 'hidden', 'mirror', 'shrink', 'claims']

const RECORD = [
  { k: 'Assumes', v: 'Chapters 1 to 4. The Bloch sphere, measurement in a basis, and what a superposition is.' },
  { k: 'Reading', v: 'Three short pages, about 30 minutes, plus the lab' },
  { k: 'Figures', v: '5, computed from the closed-form Bloch map of each channel' },
  { k: 'Practice', v: 'Two worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

export default function NoiseModelChapter({ page = 0 }) {
  const pages = chapterPagesFor('noise_model')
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
      <SectionRail items={rail} outline />

      {!isFirstPage && (
        <header className="chapter-page-open" id="chapter-page-open">
          <p className="chapter-page-open-eyebrow">
            Quantum noise models · Page {pages.indexOf(current) + 1} of {pages.length}
          </p>
          <h1 className="chapter-page-open-title">{current.title}</h1>
          <p className="chapter-page-open-lede">{current.lede}</p>
        </header>
      )}

      {isFirstPage && (
      <ChapterCover
        eyebrow="Intermediate · Chapter 9"
        title="Quantum Noise Models"
        lede="Every real qubit is a device wired into an environment that will not leave it alone. This chapter is the vocabulary for describing that leak: four channels, one picture on the Bloch sphere, and the rule that decides which errors a chosen measurement can and cannot see."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Say what a noise channel is, as a rule that moves a Bloch vector.</li>
            <li>Name the two Pauli channels, and predict what each one does to any starting state.</li>
            <li>Say why a phase flip is invisible in the Z basis and a bit flip is invisible in the X basis.</li>
            <li>Distinguish depolarizing noise from amplitude damping, and explain what the difference means physically.</li>
            <li>Read an error probability and choose a measurement that would let you see it.</li>
            <li>Say what a noise model does not cover, and why it is still the right first vocabulary for the next chapter.</li>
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
        lede="An ideal gate rotates the Bloch sphere. A noise channel does something a gate cannot: it shrinks it. That is the whole difference, and it fits on one line."
      >
        <Split>
        <Prose>
          <p>
            A single qubit in a mixed state has a Bloch vector r = (rx, ry,
            rz), with rx squared plus ry squared plus rz squared at most one.
            A pure state sits on the sphere, at length exactly one. A perfectly
            random state sits at the centre, with length zero. Everything in
            between is a mixture, and the length is the honest measure of how
            pure it is.
          </p>
          <p>
            An ideal gate is a rotation of the sphere. It moves a point to
            another point at the same length, so |0&gt; and |1&gt; and any
            equal superposition come out equally pure. That is what unitary
            means, in one picture.
          </p>
          <p>
            A noise channel is what a rotation cannot do. It moves a point
            inside the sphere, closer to the centre. The reason is that the
            qubit is entangled with something that will not be read, so the
            state on its own has less information than it did, and less
            information is a shorter Bloch vector.
          </p>
          <p>
            Four channels turn up in almost every account of the subject. Each
            one has a closed form for the vector after the noise, so this
            chapter does not need Kraus operators or density matrices to draw
            the pictures below.
          </p>
          <MathText value="\text{bit flip} \;:\; (r_x, r_y, r_z) \;\mapsto\; (r_x,\; (1{-}2p)\,r_y,\; (1{-}2p)\,r_z)" display />
          <MathText value="\text{phase flip} \;:\; (r_x, r_y, r_z) \;\mapsto\; ((1{-}2p)\,r_x,\; (1{-}2p)\,r_y,\; r_z)" display />
          <MathText value="\text{depolarizing} \;:\; (r_x, r_y, r_z) \;\mapsto\; (1{-}p)(r_x, r_y, r_z)" display />
          <MathText value="\text{amp. damping} \;:\; (r_x, r_y, r_z) \;\mapsto\; (\sqrt{1{-}p}\,r_x,\; \sqrt{1{-}p}\,r_y,\; (1{-}p)\,r_z + p)" display />
          <p>
            Each row is a rule. The figure runs all four of them so a reader
            can watch the vector move rather than read the equations off the
            page.
          </p>
        </Prose>

        <Figure
          id="zoo"
          label="Four channels, one Bloch view"
          caption="Pick a state, pick a channel, drag the probability. The grey arrow is the input, the coloured arrow is the vector after the channel. Three of the four shrink toward the centre. The fourth does not, and it is the one to remember."
        >
          <NoiseZoo />
        </Figure>
        </Split>

        <RealWorld title="Two clocks a hardware team quotes">
          <p>
            T1 is the time it takes for a |1&gt; to relax back toward |0&gt;,
            which is amplitude damping. T2 is the time it takes for the
            transverse part of the Bloch vector to decay, which is a mix of
            phase and amplitude noise. On almost every platform T2 is shorter
            than T1, so the fragile piece of information is the phase rather
            than the bit. That is the fact the whole next section is built on.
          </p>
        </RealWorld>

        <Row>
        <Takeaway>
          A noise channel is a rule for how the Bloch vector moves, and the
          rule always makes the vector no longer than it started. Different
          channels shrink different axes, and one of them has a destination
          rather than a centre.
        </Takeaway>

        <Trap
          claim="Noise is randomness added to the answer at the end."
          truth="Noise acts on amplitudes before any measurement is made. The final counts are what a channel plus the Born rule produce together, and the channel has already moved the Bloch vector by the time the readout starts. Adding noise to the histogram after the fact would miss every effect that lives in the coherence rather than the counts."
        />
        </Row>

        <SelfCheck
          question="The Bloch vector after depolarizing at p = 1 is at the origin. What state is that, and what does its histogram look like in any basis?"
          answer="The state is the maximally mixed one, which is I/2 written as a density matrix. In every basis the histogram reads 50 and 50. The state has forgotten every direction, so no measurement can distinguish it from any other maximally mixed state. This is why depolarizing at full strength is the worst thing a channel can do: not because the state is wrong, but because it is the same as every other fully damaged state."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-pauli') && (
      <Part
        id="part-pauli"
        index={2}
        eyebrow="The two Pauli channels"
        title="A bit flip and a phase flip are not the same error"
        lede="Both channels apply a Pauli with probability p. One damages values, the other damages phase. Handling one and forgetting the other is how a code silently makes things worse."
      >
        <Prose>
          <p>
            The bit flip channel applies X with probability p, and does nothing
            with probability 1 minus p. As a rule on density matrices:
          </p>
          <MathText value="\rho \;\mapsto\; (1-p)\,\rho \;+\; p\, X\rho X" display />
          <p>
            X swaps the amplitudes of |0&gt; and |1&gt;, so on the Bloch
            sphere it flips the vector about the x axis. Applied with
            probability p and averaged, it leaves rx alone and shrinks ry and
            rz by 1 minus 2p. At p = 1 the vector is fully flipped through
            the x axis, and at p = 1/2 the y and z components are gone.
          </p>
          <p>
            The phase flip channel applies Z instead:
          </p>
          <MathText value="\rho \;\mapsto\; (1-p)\,\rho \;+\; p\, Z\rho Z" display />
          <p>
            Z leaves the probabilities of |0&gt; and |1&gt; alone and negates
            the amplitude of |1&gt;. On the sphere it flips the vector about
            the z axis, so rz is untouched and rx and ry shrink by 1 minus 2p.
            That is a rotation in the equator, which is where every
            superposition lives.
          </p>
          <p>
            These two are the errors the next chapter's codes take turns
            catching. The three qubit code catches bit flips and is blind to
            phase flips. The phase flip code is the same code conjugated by
            Hadamards, and it catches phase flips and is blind to bit flips.
            Neither one alone is a real quantum code, and this chapter is why.
          </p>
        </Prose>

        <Worked
          title="A bit flip on |+>, by hand"
          question="|+> has Bloch vector (1, 0, 0). Apply the bit flip channel with p = 0.25. What is the new vector, and what does the state look like?"
          steps={[
            { do: 'Read the rule: rx stays, ry and rz shrink by 1 minus 2p.', why: 'The bit flip channel commutes with X, so anything along the x axis is untouched.' },
            { do: 'Plug in p = 0.25. Shrink factor is 1 minus 0.5 = 0.5.', why: 'One minus twice the error probability. At p = 1/2 the shrink is complete; at p = 0 it is one.' },
            { do: 'The new vector is (1, 0, 0), because ry and rz were already zero.', why: 'A bit flip does nothing at all to |+>. |+> is an eigenstate of X, and the channel is a mixture of I and X.' },
          ]}
          answer={<p>The state comes out at (1, 0, 0), which is still |+&gt;. A bit flip on |+&gt; is invisible, and this is the mirror of the fact the next part is about: a phase flip on |+&gt; is loud, and a phase flip on |0&gt; is invisible. Each channel has one state it leaves alone entirely.</p>}
        />

        <Row>
        <Takeaway>
          A bit flip and a phase flip are two different Pauli channels. Each
          one leaves one axis of the Bloch sphere untouched and shrinks the
          other two by 1 minus 2p. The axis each one leaves alone is the axis
          the reader will not see the damage on.
        </Takeaway>

        <Trap
          claim="Since a bit flip is a real physical event and a phase flip is a mathematical trick, only the bit flip really happens."
          truth="Both are real, and on most hardware the phase flip happens more often. A phase flip is what a stray magnetic field of the wrong sign does to a superconducting qubit, or what a slow drift in a laser's phase does to an ion. The name only sounds abstract because a classical bit has no phase to flip."
        />
        </Row>

        <SelfCheck
          question="Apply the phase flip channel to |0>. What comes out, and why?"
          answer="|0> comes out, unchanged, at every p. |0>'s Bloch vector is (0, 0, 1), and the phase flip channel leaves rz alone. Physically, Z acting on |0> gives |0> back, because |0> is an eigenstate of Z with eigenvalue +1. Each Pauli channel is invisible on the states that are eigenstates of its Pauli, and both eigenstates count."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-hidden') && (
      <Part
        id="part-hidden"
        index={3}
        eyebrow="The blind basis"
        title="How an error hides in plain sight"
        lede="A phase flip on |+> leaves every classical count untouched. The Bloch vector is the length that shortens, and only a measurement in the right basis reads it. This is the single most important fact in this chapter."
      >
        <Split>
        <Prose>
          <p>
            Start at |+&gt;, whose Bloch vector is (1, 0, 0). Apply the phase
            flip channel with any probability p. The rule from part 02 sends
            it to ((1-2p), 0, 0). The z component was zero and it still is.
          </p>
          <p>
            The Born rule says the probability of reading 0 in the Z basis is
            (1 + rz)/2. That is 1/2 before the channel and 1/2 after, at
            every value of p. A histogram of Z-basis shots is flat before and
            after the phase flip, whatever value of p the hardware has. The
            error is not showing up because rz is not the number it moved.
          </p>
          <p>
            The X basis probability is (1 + rx)/2. That starts at 1 and falls
            linearly to 0 as p climbs to 1, so the same channel is loud when
            read the other way. It is not that the phase flip damages the state
            only in the X basis. It damages the state, and the two bases
            report on two different components of the same damage.
          </p>
        </Prose>

        <Figure
          id="hidden"
          label="Phase flip on |+>, in two bases"
          caption="Drag the phase-flip probability. The Z bars stay at 50/50 at every p, because rz was zero and stayed zero. The X bars move from 100/0 toward 50/50, and would continue to |−> at p = 1. Same channel, two very different pictures."
        >
          <HiddenPhase />
        </Figure>
        </Split>

        <Figure
          id="mirror"
          label="Bit flip on |0>, mirror image"
          caption="Now the Z basis is loud and the X basis is silent. Each Pauli channel is invisible in the basis whose eigenstates it leaves untouched. There is no basis in which both channels are silent, so a good check reads two."
        >
          <BitFlipMirror />
        </Figure>

        <RealWorld title="Why a benchmark uses two bases">
          <p>
            Randomized benchmarking and process tomography both measure a gate
            by preparing many states and reading many bases, not one. This is
            why. A test that only reads the computational basis would give a
            phase flip channel a clean bill of health at every error rate, and
            the machine would carry every superposition-heavy algorithm to a
            useless answer.
          </p>
        </RealWorld>

        <Row>
        <Takeaway>
          The basis a measurement uses decides which errors it can see. A
          phase flip is invisible in Z and loud in X. A bit flip is the
          reverse. Any real check of a device reads more than one basis, or
          it lies to you about the quiet ones.
        </Takeaway>

        <Trap
          claim="If the Z basis histogram is right, the state is right."
          truth="The histogram is a projection onto one axis, and a channel can be zero along that axis and nonzero on the other two. This is not a rare case. It is exactly what a phase flip on |+> is doing, and phase flips are the more common error on most hardware."
        />
        </Row>

        <SelfCheck
          question="A device has phase-flip probability 0.2 per gate. A circuit prepares |+> and measures Z. What histogram do you read, and what have you learned about the noise?"
          answer="The histogram is 50 and 50, at every value of p. You have learned nothing about the phase noise, because Z is the wrong basis to read it in. Rotate the state to |0> at the end, which is Hadamard on |+>, and now the Z measurement is measuring rx. That is the same trick benchmarks use, and it is how the same hardware admits to the phase flip that the plain readout hid."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-shrink') && (
      <Part
        id="part-shrink"
        index={4}
        eyebrow="Two channels with no favourite basis"
        title="Depolarizing forgets direction; damping picks one"
        lede="The Pauli channels each leave one axis alone. These two do not: one shrinks the whole vector, the other pulls it toward |0>. Which one is a better model of a real device is a hardware question."
      >
        <Prose>
          <p>
            The depolarizing channel is the compact model of "many small
            imperfections at once". Written as a density matrix rule:
          </p>
          <MathText value="\rho \;\mapsto\; (1-p)\,\rho \;+\; p\,\tfrac{I}{2}" display />
          <p>
            On the Bloch sphere it is a scaling. Every component of the vector
            is multiplied by 1 minus p, at every state, along every axis. At
            p = 1 the vector reaches the origin, which is the fully random
            state, and no basis distinguishes it from any other fully random
            state.
          </p>
          <p>
            The amplitude damping channel is the compact model of energy
            relaxation. Its Bloch rule is not a scaling; it is a scaling of
            the transverse plane by root of 1 minus p, plus a pull of rz
            toward one:
          </p>
          <MathText value="(r_x, r_y, r_z) \;\mapsto\; \bigl(\sqrt{1-p}\, r_x,\; \sqrt{1-p}\, r_y,\; (1-p)\, r_z + p\bigr)" display />
          <p>
            The plus p at the end is the destination. At p = 1 the vector is
            at (0, 0, 1), which is |0&gt;, whatever it started as. Damping is
            not a shrink; it is a slide toward the ground state.
          </p>
          <p>
            The physical difference is visible in the figure. Two starting
            states are drawn under damping, and their length curves cross the
            depolarizing line rather than agreeing with it. Depolarizing gives
            every state the same story. Damping gives every state its own.
          </p>
        </Prose>

        <Figure
          id="shrink"
          label="Bloch length against error probability"
          caption="Depolarizing is a straight line from 1 to 0, the same for every state, because the rule multiplies every component by the same 1 minus p. Damping is a curve, and the curve depends on the starting state. Damping on |0> does nothing at any p: |0> is the destination already."
        >
          <DepolShrink />
        </Figure>

        <Worked
          title="Where |1> goes under damping"
          question="|1> has Bloch vector (0, 0, -1). Apply amplitude damping with p = 0.5. Where does it land?"
          steps={[
            { do: 'Read the rule for rz: it becomes (1 - p) rz + p.', why: 'Damping does two things to rz. It multiplies by 1 minus p and adds p, which is the same as a linear interpolation toward 1.' },
            { do: 'Plug in rz = -1 and p = 0.5. The new rz is 0.5 times minus 1 plus 0.5, which is zero.', why: 'Halfway from |1> to |0> on the vertical axis, which is the centre of the sphere in z.' },
            { do: 'The transverse components stay zero, since |1> has none.', why: 'The rule multiplies rx and ry by root of 1 minus p. Zero times anything is zero.' },
            { do: 'Final vector is (0, 0, 0). That is not a superposition. It is a mixture.', why: 'The vector reached the origin because half the population has already relaxed to |0> and the other half has not. Averaging those is the maximally mixed state.' },
          ]}
          answer={<p>|1&gt; at p = 0.5 under damping is the maximally mixed state, and this is the closest damping ever gets to erasing a state. Push p a hair further and the vector moves off the centre toward (0, 0, 1). Damping never lingers at the centre; the centre is a point it passes through on the way to |0&gt;.</p>}
        />

        <RealWorld title="Which model to reach for">
          <p>
            Amplitude damping is the honest single-parameter model of T1 on
            most platforms. Depolarizing is the honest single-parameter model
            of a gate whose imperfections are many and small, which is what
            benchmarking measures. Real devices are neither one exactly, and
            a serious noise model on hardware combines a T1 process, a
            dephasing process, and a per-gate depolarizing component. The
            single channels are the vocabulary; the combination is the actual
            description.
          </p>
        </RealWorld>

        <Row>
        <Takeaway>
          Depolarizing shrinks the Bloch vector uniformly toward the centre,
          for every state. Amplitude damping is not a shrink; it is a slide
          toward |0&gt;, so its length curve depends on where the state started.
          That asymmetry is the reason damping is the model of energy loss
          and depolarizing is the model of general imperfection.
        </Takeaway>

        <Trap
          claim="At p = 1 the state is fully random for any channel."
          truth="For depolarizing, yes: the vector reaches the origin. For amplitude damping the vector reaches |0>, which is a pure state. Same value of p, opposite outcomes: full damping resets a qubit; full depolarizing forgets it. Confusing the two makes an error budget look tolerable when it is not."
        />
        </Row>

        <SelfCheck
          question="Under depolarizing at p = 0.5, what is the length of the Bloch vector for any input state?"
          answer="Half the input length. The rule multiplies every component by 1 minus p, so a pure state at length 1 lands at length 0.5. The purity, which is (1 + length squared)/2, falls from 1 to 5/8. The state is not fully random yet, and it is not pure either; it is a mixture of the original state with the maximally mixed state, in equal parts."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-scope') && (
      <Part
        id="part-scope"
        index={5}
        eyebrow="What the vocabulary covers"
        title="A noise model is a vocabulary, not a device"
        lede="The four channels are what the next chapter's codes are designed against. They are not a full description of a real device, and being clear about that is what stops a code from being trusted where it will fail."
      >
        <Prose>
          <p>
            Every channel in this chapter acts on one qubit at a time,
            independently of what its neighbours are doing. That is the
            useful case, and it is the one QEC handles. It is also not what
            a real chip does. Two things a channel does not say out loud, both
            of which happen on hardware:
          </p>
          <p>
            <b>Correlated errors.</b> A stray photon can excite two neighbours
            at once. A control pulse crosstalks onto its neighbour and
            produces a rotation the neighbour did not ask for. Both cases move
            two qubits together, and any code that assumed independent errors
            treats them as two errors when one physical event caused both.
            Real designs measure the correlation length and pick a code whose
            distance beats it.
          </p>
          <p>
            <b>Leakage.</b> A qubit is two levels of a device with more than
            two levels. A control error can push population into a third
            level that the code does not model at all. The syndrome check
            then reads whatever the third-level state happens to project
            onto, which is neither error nor no-error. Handling this needs
            leakage reduction units, which are outside the model here.
          </p>
          <p>
            Neither is a reason to abandon the vocabulary. The bit flip and
            the phase flip are the two Pauli errors, and the syndrome
            measurement in the next chapter turns any single-qubit error into
            a Pauli error whether it started as one or not. The vocabulary is
            the right one; the completeness of the description is what a
            hardware team fights over.
          </p>
          <p>
            The other thing worth naming out loud is why anyone measures a
            noise model in the first place. It is because the answer decides
            which strategy pays. If the dominant error is amplitude damping,
            an amplitude damping code helps and a phase flip code does not.
            If the dominant error is phase flips, the bit flip code from the
            next chapter is worse than nothing. The vocabulary exists so a
            reader can look at a device and know which code to reach for.
          </p>
        </Prose>

        <Row>
        <Takeaway>
          A noise model is one qubit's story, and it is a vocabulary, not a
          device. It does not model correlated errors or leakage on its own,
          and a serious noise budget names both. The vocabulary still earns
          its place: naming the channel comes before choosing the code.
        </Takeaway>

        <Trap
          claim="Once a device is characterised, its noise model is fixed."
          truth="Every number in a noise model drifts. Coherence times vary from day to day and from qubit to qubit; gate errors change after a recalibration; a spurious two-level system appearing under a qubit can move its T1 by a factor of two. A noise model is a snapshot, and a benchmarking suite runs regularly for the same reason a weather station does."
        />
        </Row>

        <SelfCheck
          question="A team says their qubits have T1 much longer than T2. Which channel is the dominant error, and what does that mean for a code that only catches bit flips?"
          answer="T2 shorter than T1 means dephasing dominates, and dephasing is the phase flip channel. A code that only catches bit flips is blind to the dominant error. Worse, it adds two extra qubits for the phase noise to land on, so it is worse than doing nothing. This is exactly the accounting the next chapter's part 09 makes, and it is the reason distance 3 is the minimum a real code needs."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-claims') && (
      <Part
        id="part-claims"
        index={6}
        eyebrow="The chapter on one page"
        title="What holds about noise, and what only sounds right"
        lede="Six sentences a short account of noise leaves standing, next to whether each one holds and why. The chapter distilled into the shortest object it fits into."
      >
        <Figure
          id="claims"
          label="Six claims about noise"
          wide
          caption="Each row is a sentence a reader might repeat after a short account. Select one for the reason it holds or fails. Only one of the six holds, and it is the reason the vocabulary exists at all."
        >
          <NoiseClaims />
        </Figure>

        <Row cols={2}>
        <Trap
          claim="Noise on a quantum computer is like static on a radio: mostly cosmetic."
          truth="Coherence is not amplitude. A phase flip does not add hiss to the signal; it turns constructive interference into destructive interference. The circuit's output can be the exact opposite of what the algorithm was computing, at no cost to the amplitudes. Interference is the resource, and phase noise is the tax on it."
        />

        <Trap
          claim="Noise models are only useful for hardware people."
          truth="Every choice at the algorithm level rests on a noise model, whether it is spelled out or not. Circuit depth, choice of gates, choice of measurement basis, whether to error correct, which code to correct with, and how deep a variational ansatz to try are all noise-model questions. Reading the model comes before reading the algorithm, if the algorithm is going to run on hardware."
        />
        </Row>

        <Takeaway>
          Four channels, one Bloch picture. Each channel shrinks a particular
          pair of axes, and each is invisible in the basis where the axis it
          leaves alone is measured. Two of the four have a favourite basis and
          two do not, but one of those two has a destination rather than a
          centre. The vocabulary is enough to say what an error rate means
          and to say which code will help, and that is enough to walk into
          the error correction chapter with.
        </Takeaway>

        <SelfCheck
          question="One sentence: what is the point of naming a noise channel?"
          answer="Because the name decides which measurement can see the error, which code can catch it, and which algorithm can survive it. A number without a channel is a bit rate without a spectrum: correct in itself, and useless for choosing anything."
        />
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="End of intermediate chapter 9"
        lede="The chapter ends here, and the next one starts on the two errors this one named. Every code in the next chapter is built against the vocabulary you now have."
        settled={[
          'Say what a noise channel is, as a rule that moves the Bloch vector.',
          'Name the two Pauli channels and predict their effect on any starting state.',
          'Say why a phase flip is invisible in Z and a bit flip is invisible in X.',
          'Distinguish depolarizing noise from amplitude damping, and explain the difference physically.',
          'Read an error probability and choose a measurement that would let you see it.',
          'Say what a noise model does not cover, and why the vocabulary still earns its place.',
        ]}
        deferred={[
          {
            k: 'Correlated errors',
            v: 'The channels here act on one qubit independently. Real hardware has crosstalk, correlated environmental events and two-qubit gate errors that no single-qubit channel captures. The distance of the code chosen has to beat the correlation length of the errors.',
          },
          {
            k: 'Leakage',
            v: 'A qubit is two levels of a device with more than two, and control errors can push population out of the qubit subspace entirely. That is not on any Bloch sphere, and correcting it needs a separate leakage reduction step.',
          },
          {
            k: 'Non-Markovian noise',
            v: 'Every rule here treated each gate as an independent chance to fail. On real hardware the environment has memory, so an error at one moment makes an error a moment later more likely. Randomized benchmarking averages this out; a serious noise budget models it.',
          },
          {
            k: 'What to do next',
            v: 'The next chapter is quantum error correction. It uses every channel here as a target and shows why catching only one kind of error is worse than catching none.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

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
} from './Chapter.jsx'
import { useChapterPage } from './useChapterPage.js'
import PoSphere from './figures/PoSphere.jsx'
import PoPlates from './figures/PoPlates.jsx'
import PoReceiver from './figures/PoReceiver.jsx'
import PoDrift from './figures/PoDrift.jsx'
import PoBeat from './figures/PoBeat.jsx'
import PoQuadrature from './figures/PoQuadrature.jsx'
import PoDetectors from './figures/PoDetectors.jsx'
import PoClicks from './figures/PoClicks.jsx'
import './chapters.css'

/**
 * Polarisation Optics and Detectors, the first lesson of QTM 11
 * Introduction to Quantum Communication (AICTE: "Polarisation optics:
 * quarter and half wave plates, polarising beam splitters; linear and
 * square-law detectors: QAM, homodyne and heterodyne, photomultipliers,
 * APDs").
 *
 * The Jones calculus is taught in The Optical Bench, the quadratures in
 * Quantum Photodetection and the classical receiver in Receivers and
 * Noise; this lesson uses them for a quantum link and links back.
 *
 *  - 01 why a quantum link starts with optics and detectors.
 *  - 02 the polarisation qubit and the Poincaré sphere.
 *  - 03 wave plates turn the sphere, a PBS measures.
 *  - 04 the passive BB84 receiver.
 *  - 05 fibre drift and the misalignment error.
 *  - 06 square-law against linear detection; QAM.
 *  - 07 homodyne and heterodyne, and the 3 dB price.
 *  - 08 photon counters: PMT, SPAD, SNSPD.
 *  - 09 from detector numbers to the BB84 click model.
 *  - 10 the chapter on one page.
 *
 * Every number comes from lib/qcomm/polarisation.js; the chapter test pins
 * them.
 */

const FIGURES = ['sphere', 'plates', 'receiver', 'drift', 'beat', 'quadrature', 'detectors', 'clicks']

const RECORD = [
  { k: 'Assumes', v: <>Wave plates and Jones vectors from <LessonLink id="optical_bench" />, the Bloch sphere from <LessonLink id="qubits_states" />, and quadratures and photon counting from <LessonLink id="quantum_photodetection" />.</> },
  { k: 'Figures', v: '8, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Eight worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'Polarisation is a qubit: H and V are |0⟩ and |1⟩, D and A, R and L are the other two bases.', rests: 'Linear light at 30° has Bloch vector (0.87, 0.00, 0.50) and is found as H with probability 0.75 (Fig. 1).' },
  { claim: 'A wave plate turns the Poincaré sphere; a polarising beam splitter measures in H/V.', rests: 'A half wave plate at 22.5° turns H into D; a quarter wave plate at −45° turns H into R (Fig. 2). A 30 dB PBS adds 0.0999% error.' },
  { claim: 'A 50:50 beam splitter chooses the BB84 basis passively, and sifting keeps half.', rests: 'H fires the H, V, D and A detectors with 0.50, 0, 0.25 and 0.25 (Fig. 3).' },
  { claim: 'Fibre drift is a turn of the sphere, and a turn of Δ gives error sin²(Δ/2) in a basis it moves.', rests: '20° gives 3.02%; the 3.3% of From Raw Bits to a Secret Key is 20.9°. H/V can be blind to a turn that ruins D/A (Fig. 4).' },
  { claim: 'A square-law detector reads power; mixing with a local oscillator makes it read the field, phase included.', rests: '1 nW signal, 1 mW oscillator: beat term 2.00 × 10⁻⁶ W, 2,000 times the signal (Fig. 5).' },
  { claim: 'Homodyne reads one quadrature; heterodyne reads both at 3 dB more noise.', rests: 'n = 10 photons: SNR 40 (16.0 dB) against 20 (13.0 dB) (Fig. 6).' },
  { claim: 'Photon counters differ in efficiency, dark counts, dead time, afterpulsing and jitter.', rests: 'InGaAs SPAD: η 0.10, 10⁻⁶ dark clicks per gate, 10 µs dead time halves 10⁵ counts a second (Fig. 7).' },
  { claim: 'The detector sets Y₀ and the floor of the QBER, and so how far BB84 reaches.', rests: 'QBER 11% at 39.9 dB for InGaAs and 70.6 dB for an SNSPD (Fig. 8).' },
]

export default function PolarisationDetectorsChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('polarisation_optics_and_detectors', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="polarisation_optics_and_detectors"
        title="Polarisation Optics and Detectors"
        lede="A quantum link is built from ordinary optical parts: wave plates, beam splitters, fibre and detectors. This lesson treats the polarisation of a photon as a qubit, shows how wave plates and a polarising beam splitter prepare and measure it, and then looks at the detectors at the end of the link: the linear detectors that read a field and its phase, and the photon counters whose dark counts and dead time decide how far a key can be sent."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Write the six polarisation states as qubits and place them on the Poincaré sphere.</li>
            <li>Predict what a half or quarter wave plate does to a state, and measure any basis with a plate and a polarising beam splitter.</li>
            <li>Explain how a passive BB84 receiver chooses its basis, and why sifting keeps half.</li>
            <li>Turn a fibre&apos;s polarisation drift into a misalignment error.</li>
            <li>Tell square-law detection from linear detection, and say why QAM needs a local oscillator.</li>
            <li>Compare homodyne and heterodyne, including the 3 dB price of reading both quadratures.</li>
            <li>Compare photomultipliers, SPADs and superconducting nanowires by efficiency, dark counts, dead time, afterpulsing and jitter.</li>
            <li>Compute a BB84 click probability and QBER from detector numbers.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-why') && (
      <Part
        id="part-why"
        index={1}
        eyebrow="Why start here"
        title="A quantum link: optics in, a detector out"
        lede="What does it take to send one qubit from one place to another? Photons, a few optical parts to prepare them, and a detector at the far end."
      >
        <Split>
        <Prose>
          <p>
            A quantum communication link sends quantum states of light from
            one place to another. The sender, called Alice, prepares each
            photon in a chosen state. The receiver, called Bob, measures it.
            Between them is a <b>channel</b>: optical fibre, open air or the
            path to a satellite.
          </p>
          <p>
            The most common way to write a bit of quantum information on a
            photon is its <b>polarisation</b>, the direction in which its
            electric field oscillates. Polarisation has exactly two
            independent directions, so it is a qubit. Wave plates and
            polarising beam splitters, parts on every optical table, then
            prepare and measure that qubit.
          </p>
          <p>
            At the end of the link a <b>detector</b> turns light into an
            electrical signal. Two kinds matter. A <b>linear</b> detector
            mixes the signal with a strong reference beam and reads its field,
            including the phase. A <b>photon counter</b> clicks when a photon
            arrives. Its efficiency, its false clicks and its recovery time set
            how many key bits survive and how far a link reaches.
          </p>
          <p>
            Every protocol in this course, from{' '}
            <LessonLink id="quantum_key_distribution" /> to{' '}
            <LessonLink id="quantum_networking" />, is built from the parts
            in this lesson. Learn them once here and each later lesson can
            spend its pages on the protocol.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            Polarisation is a qubit carried by a photon. Wave plates and beam
            splitters prepare and measure it; detectors, linear or counting,
            end the link.
          </Takeaway>

          <RealWorld title="Where the parts come from">
            The same wave plates, beam splitters and photodiodes are used in
            classical fibre networks. A quantum link changes how weak the
            signal is, not which parts are on the bench.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Why is polarisation a natural qubit, rather than a qutrit with three levels?"
          answer="A plane light wave has an electric field perpendicular to its direction of travel, which leaves two independent directions. Any polarisation is a superposition of those two, so its state space is two dimensional."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-qubit') && (
      <Part
        id="part-qubit"
        index={2}
        eyebrow="The qubit"
        title="Polarisation states and the Poincaré sphere"
        lede="If polarisation is a qubit, where does each polarisation sit on the qubit's sphere? Horizontal and vertical light are the two basis states, and every other polarisation is a superposition of them."
      >
        <Split>
        <div>
        <Prose>
          <p>
            Write horizontal polarisation as |H⟩ and vertical as |V⟩, and take
            them as the qubit&apos;s |0⟩ and |1⟩. A general polarisation is
          </p>
          <MathText value="\begin{gathered} |\psi\rangle = \alpha\,|H\rangle + \beta\,|V\rangle, \\ |\alpha|^2 + |\beta|^2 = 1. \end{gathered}" display />
          <p>
            The amplitudes α and β are the components of the electric field
            along x and y, the <b>Jones vector</b> of{' '}
            <LessonLink id="optical_bench" />. Four more states have names:
          </p>
          <MathText value="\begin{gathered} |D\rangle, |A\rangle = \tfrac{1}{\sqrt 2}\big(|H\rangle \pm |V\rangle\big), \\ |R\rangle, |L\rangle = \tfrac{1}{\sqrt 2}\big(|H\rangle \pm i|V\rangle\big). \end{gathered}" display />
          <p>
            D and A are diagonal and antidiagonal light, at +45° and −45°. R
            and L are right and left circular light. Textbooks disagree about
            which circular state to call right-handed; this lesson fixes R by
            the formula above.
          </p>
          <p>
            Optics draws these states on the <b>Poincaré sphere</b>, with axes
            S1 (H to V), S2 (D to A) and S3 (R to L). It is the Bloch sphere of{' '}
            <LessonLink id="qubits_states" />, with S1 along z, S2 along x and
            S3 along y. Opposite points are orthogonal states. Linear light
            lies on the equator, the S1, S2 plane, and light at angle θ sits
            at angle 2θ there: turning a polariser by 90° takes H to V, which
            is half way round the sphere.
          </p>
          <p>
            Fig. 1 opens on D, with Bloch vector (1.00, 0.00, 0.00). Before you
            press R, predict its vector from the formula above, then check:
            (0.00, 1.00, 0.00). Now drag Linear at θ to 90° and watch the
            arrow reach V at (0.00, 0.00, −1.00) after a turn of only 90° in
            the lab. Set θ to 30° to get the worked example below: Bloch
            (0.87, 0.00, 0.50), and the readout P(H), P(D), P(R) gives 0.75,
            0.93, 0.50.
          </p>
        </Prose>

        <Worked
          title="Linear light at 30° as a qubit"
          question="Write linear polarisation at 30° from horizontal as a qubit, find its Bloch vector, and the probability that a PBS transmits it as H."
          steps={[
            { do: 'Amplitudes: α = cos 30° = 0.866, β = sin 30° = 0.5.', why: 'The field is split along x and y.' },
            { do: 'z = α² − β² = cos 60° = 0.50; x = 2αβ = sin 60° = 0.87; y = 0.', why: 'The angle doubles on the sphere; real amplitudes give y = 0.' },
            { do: 'P(H) = α² = 0.75.', why: 'This is Malus\'s law, cos²30°, read as a probability for one photon.' },
          ]}
          answer={<p>Bloch vector (0.87, 0.00, 0.50), and the photon passes as H with probability 0.75. Measured in D/A or R/L the probabilities would come from x and y in the same way.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="sphere"
            label="The polarisation qubit"
            caption="The six named states on the Poincaré sphere, with S1 to the right, S3 up and S2 toward you. Pick a state, or drag the slider for linear light at θ. The readout gives the Bloch vector (x, y, z) and the probability of H, D and R in the three bases. D is (1.00, 0.00, 0.00) and R is (0.00, 1.00, 0.00). Linear at 30° is (0.87, 0.00, 0.50), found as H with probability 0.75."
          >
            <PoSphere />
          </Figure>

          <Takeaway>
            |H⟩ and |V⟩ are |0⟩ and |1⟩. The Poincaré sphere is the Bloch
            sphere with S1 = z, S2 = x and S3 = y, and linear light at θ sits
            at 2θ.
          </Takeaway>

          <Trap
            claim="H and V are 90° apart, so they are halfway to being the same state."
            truth="On the sphere they are 180° apart, at opposite ends of the S1 axis, which is what orthogonal means. Physical angles double on the sphere."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A photon in |R⟩ meets a PBS that transmits H. With what probability does it pass?"
          answer="0.5. R has z = 0 on the sphere, half way between H and V, so |α|² = 1/2. Only a measurement in the R/L basis can tell R from L."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-plates') && (
      <Part
        id="part-plates"
        index={3}
        eyebrow="Preparing and measuring"
        title="Wave plates turn the sphere; a PBS measures"
        lede="How do you prepare any polarisation, and measure in any basis, with parts from an optical table? Every gate is a wave plate, and every measurement is a wave plate followed by a polarising beam splitter."
      >
        <Split>
        <div>
        <Prose>
          <p>
            A <b>wave plate</b> delays light polarised along one axis, its
            slow axis, relative to light along the perpendicular fast axis. A
            half wave plate delays by half a wavelength, a quarter wave plate
            by a quarter. On the sphere, a wave plate is a <b>rotation</b>: it
            turns every state by 180° (half wave) or 90° (quarter wave) about
            the axis in the S1, S2 plane at twice its fast-axis angle. So
            wave plates are the single-qubit gates of polarisation optics.
          </p>
          <ul>
            <li>A half wave plate at 22.5° turns H into D: on the sphere, H turns 180° about the axis at 45°.</li>
            <li>A half wave plate at 45° turns H into V. It is a NOT gate.</li>
            <li>A quarter wave plate at −45° turns H into R, and one at 0° turns D into R.</li>
          </ul>
          <p>
            A <b>polarising beam splitter</b> (PBS) transmits H and reflects V.
            With a detector on each port it is a measurement in the H/V basis.
            To measure another basis, first turn that basis onto H/V: a half
            wave plate at 22.5° before the PBS measures D/A, and a quarter wave
            plate at 45° measures R/L.
          </p>
          <p>
            A real PBS leaks a little light into the wrong port. Its
            <b> extinction ratio</b> is the power ratio of right to wrong. A
            ratio ER gives an error 1/(1 + ER) on its own: 0.0999% at 30 dB
            (1000 to 1) and 0.99% at 20 dB.
          </p>
          <p>
            Fig. 2 opens on H through a half wave plate at 22.5°: the output
            reads |D⟩, the turn reads 180° about the axis at 45°, and the PBS
            splits it 0.50 : 0.50. Before you move Fast axis to 45°, predict
            the output, then check: |V⟩ and 0.00 : 1.00. Then press Quarter
            wave and set −45°: H becomes |R⟩. These are the gates the BB84
            receiver of part 04 is built from.
          </p>
        </Prose>

        <Worked
          title="Measuring R/L with a PBS"
          question="Bob wants to know whether a photon is R or L. He places a quarter wave plate at 45° in front of a PBS. What do R, L and H give at the transmitted port?"
          steps={[
            { do: 'The plate turns R into H and L into V.', why: 'A quarter turn about the axis at 90° on the sphere, which is the D direction, carries the S3 axis onto S1.' },
            { do: 'So R is transmitted with probability 1 and L with probability 0.', why: 'The PBS transmits H and reflects V.' },
            { do: 'H is turned into L, a circular state, and is transmitted with probability 0.5.', why: 'H is unbiased in the R/L basis, so the plate takes it a quarter turn away from both H and V.' },
          ]}
          answer={<p>R always leaves the transmitted port, L always the reflected one, and H splits 0.5 : 0.5. A plate and a PBS make a measurement in any basis.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="plates"
            label="A wave plate turns the sphere"
            caption="Choose an input, a half or quarter wave plate and its fast-axis angle. The muted arrow is the input, the coloured one the output; the bars show how a PBS splits the output. H through a half wave plate at 22.5° becomes D and splits 0.50 : 0.50; at 45° it becomes V and is all reflected. A quarter wave plate at −45° turns H into R."
          >
            <PoPlates />
          </Figure>

          <Takeaway>
            A wave plate is a rotation of the sphere, a gate. A PBS measures
            H/V; a plate in front of it chooses the basis. A 30 dB PBS adds
            0.0999% error.
          </Takeaway>

          <Trap
            claim="A polariser and a polarising beam splitter do the same job."
            truth="A polariser absorbs or discards the rejected light. A PBS keeps both outputs, so with two detectors every photon gives an answer, which a measurement needs."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="H passes a half wave plate at 45° and then a half wave plate at 22.5°. Which state comes out?"
          answer="The first plate turns H into V. The second turns V into A, since a half wave plate at θ reflects linear light about the angle θ: V at 90° becomes 2 × 22.5° − 90° = −45°, which is A."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-receiver') && (
      <Part
        id="part-receiver"
        index={4}
        eyebrow="A BB84 receiver"
        title="Choosing the basis with a beam splitter"
        lede="How does Bob pick a basis at random for every photon, with no random number generator? An ordinary 50:50 beam splitter picks it for him."
      >
        <Split>
        <div>
        <Prose>
          <p>
            In BB84, which <LessonLink id="quantum_key_distribution" /> teaches
            in full, Alice sends one of H, V, D or A, and Bob measures each
            photon in H/V or D/A, chosen at random. The bits where their
            bases match form the <b>sifted key</b>.
          </p>
          <p>
            A <b>passive receiver</b> makes the choice with optics. A 50:50
            beam splitter (not polarising) sends each photon one way or the
            other at random. The transmitted arm has a PBS and two detectors
            for H and V. The reflected arm has a half wave plate at 22.5°, a
            PBS and two detectors for D and A. Which detector clicks gives
            both the basis and the bit.
          </p>
          <p>
            For H sent, the H/V arm is reached with probability ½ and always
            gives H. The D/A arm is reached with probability ½ and gives D or
            A at random. So the four detectors fire with probabilities 0.50,
            0, 0.25 and 0.25 (Fig. 3). Sifting throws away the D/A clicks,
            and on average half the detected photons are kept.
          </p>
          <p>
            The four detectors must match. If the D detector is more efficient
            than the A detector, the key is biased, and an eavesdropper can
            exploit the difference. Detector mismatch is a known side channel.
          </p>
          <p>
            Fig. 3 opens on H sent: the bars read 0.50, 0.00, 0.25 and 0.25,
            and Clicks in Alice&apos;s basis reads 0.50. Predict the four bars
            for A before you press it, then check: 0.25, 0.25, 0.00 and 0.50.
            That 0.50 kept is the sifting factor of one half that every BB84
            key rate in this course carries. Press D to see the worked example
            below.
          </p>
        </Prose>

        <Worked
          title="What sifting keeps"
          question="Alice sends D. Find the four detector probabilities and the fraction of clicks kept after sifting."
          steps={[
            { do: 'H/V arm, probability ½: D gives H or V with ½ each, so H 0.25 and V 0.25.', why: 'D is unbiased in H/V.' },
            { do: 'D/A arm, probability ½: the plate turns D into H, so the D detector fires: D 0.50, A 0.', why: 'The matching basis gives a certain answer.' },
            { do: 'Sifting keeps the D/A arm: 0.50 of the clicks.', why: 'Alice announces D/A, so Bob keeps only that arm.' },
          ]}
          answer={<p>H 0.25, V 0.25, D 0.50, A 0. Half the clicks are kept, and every kept bit agrees with Alice when the optics are perfect.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="receiver"
            label="A passive BB84 receiver"
            caption="One photon meets a 50:50 beam splitter, then a PBS in H/V on one arm, or a half wave plate at 22.5° and a PBS on the other. Bars: probability of each detector. For H sent: H 0.50, V 0, D 0.25, A 0.25. The clicks in Alice's basis add to 0.50, which is the fraction kept after sifting."
          >
            <PoReceiver />
          </Figure>

          <Takeaway>
            A 50:50 beam splitter chooses the basis passively. Each detector
            names basis and bit, and sifting keeps half.
          </Takeaway>

          <RealWorld title="Passive or active">
            Some systems choose the basis actively, with a fast phase or
            polarisation modulator driven by a random number generator. That
            needs only two detectors, at the cost of a fast modulator and a
            good random source.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="An eavesdropper sends R, which is not one of the four BB84 states. What does Bob's passive receiver record?"
          answer="R is unbiased in both H/V and D/A, so all four detectors fire with probability 0.25. Whatever basis Alice announces, Bob's bit is random, which shows up as errors."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-drift') && (
      <Part
        id="part-drift"
        index={5}
        eyebrow="The fibre"
        title="Polarisation drift and the misalignment error"
        lede="What does a long fibre do to a polarisation qubit on the way? It turns the sphere, by an amount that drifts with temperature and stress, and every degree of turn becomes error."
      >
        <Split>
        <div>
        <Prose>
          <p>
            Standard fibre is slightly <b>birefringent</b>: stress and bends
            make light polarised one way travel a little faster than light
            polarised the other way. Over kilometres this acts like a long
            chain of weak wave plates. The result is a rotation of the
            Poincaré sphere, a unitary on the qubit, which changes as the
            fibre warms, cools or moves.
          </p>
          <p>
            If Bob&apos;s frame is turned by an angle Δ on the sphere from
            Alice&apos;s, a state on the turned axis is measured wrongly with
            probability
          </p>
          <MathText value="e_d = \sin^2\!\left(\tfrac{\Delta}{2}\right)," display />
          <p>
            the <b>misalignment error</b>. A turn of 20° gives 3.02%. The
            value e<sub>d</sub> = 3.3% used in{' '}
            <LessonLink id="qkd_in_practice" /> is a turn of 20.9°, or 10.5°
            of a linear polariser in the lab, since angles double on the
            sphere.
          </p>
          <p>
            A turn about one axis leaves the states on that axis alone. Fig. 4
            turns the fibre about S1 and opens at 20°: D/A error 3.02%, H/V
            error 0.00%. Predict the D/A error at 90°, then drag Fibre turn Δ
            there: 50.00%, a coin toss, while the H/V error still reads 0.00%.
            So <b>compensation</b> must watch two bases. Bob sends reference
            pulses in H/V and in D/A, or reads the error in each basis from
            sifted data, and adjusts motorised wave plates or fibre squeezers
            until both errors are small. Systems repeat this every few seconds
            to minutes.
          </p>
        </Prose>

        <Worked
          title="How much turn a link can afford"
          question="Bob wants the misalignment error below 1%. What is the largest turn of his frame on the sphere, and what angle of a linear polariser is that?"
          steps={[
            { do: 'sin²(Δ/2) = 0.01 gives Δ/2 = asin(0.1) = 5.74°.', why: 'Invert the error formula.' },
            { do: 'Δ = 11.5° on the sphere.', why: 'Double it.' },
            { do: 'A linear polariser turned by 5.7° in the lab moves the state by 11.5° on the sphere.', why: 'Physical angles double on the sphere.' },
          ]}
          answer={<p>11.5° on the sphere, which is a polariser misset by under 6°. Fibre drift easily exceeds this, which is why links compensate continuously.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="drift"
            label="Fibre drift as a turn of the sphere"
            caption="A fibre that turns every state by Δ about the S1 axis. H and V lie on that axis: their error stays 0. D and A are carried round, and their error is sin²(Δ/2): 3.02% at 20°, 50% at 90°. A turn of 20.9° gives the 3.3% misalignment error of From Raw Bits to a Secret Key."
          >
            <PoDrift />
          </Figure>

          <Takeaway>
            Fibre drift is a rotation of the sphere. A frame turned by Δ gives
            e<sub>d</sub> = sin²(Δ/2); compensation must watch two bases.
          </Takeaway>

          <Trap
            claim="If the H/V error is zero, the polarisation is aligned."
            truth="A turn about the S1 axis leaves H and V untouched and still scrambles D and A. Only the errors in two bases together show the frame is aligned."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Why do many fibre QKD systems use time-bin or phase encoding instead of polarisation?"
          answer="A time-bin qubit is encoded in when the photon arrives and the relative phase of two pulses, which fibre birefringence barely touches. It needs stable interferometers instead, but no polarisation tracking."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-linear') && (
      <Part
        id="part-linear"
        index={6}
        eyebrow="Reading a field"
        title="Square-law against linear detection"
        lede="Why can a photodiode not read the phase of light? It reads power, and power has no phase. Mixing in a strong reference beam gives the field back."
      >
        <Split>
        <div>
        <Prose>
          <p>
            A photodiode produces a current proportional to the optical power,
            which is the square of the field: P ∝ |E|². It is a
            <b> square-law detector</b>. It is ideal for on-off keying, where
            a 1 is light and a 0 is darkness, as in{' '}
            <LessonLink id="receivers_and_noise" />. It cannot see the phase of
            the field.
          </p>
          <p>
            A <b>linear detector</b> mixes the signal field E<sub>s</sub> with
            a strong <b>local oscillator</b> E<sub>LO</sub> of the same
            frequency on a beam splitter, and reads the power:
          </p>
          <MathText value="\begin{aligned} |E_s + E_{LO}|^2 &= P_s + P_{LO} \\ &\quad + 2\sqrt{P_s P_{LO}}\,\cos\varphi. \end{aligned}" display />
          <p>
            The last term, the <b>beat term</b>, is proportional to the signal
            field and follows its phase φ. With a 1 nW signal and a 1 mW
            oscillator it swings by ±2.00 × 10⁻⁶ W, which is 2,000 times the
            direct signal: the oscillator amplifies the signal before any
            electronic noise is added.
          </p>
          <p>
            Phase is what modern links encode. <b>QAM</b> (quadrature
            amplitude modulation) places each symbol at a point of the plane
            of the two field quadratures, I and Q. 16-QAM uses sixteen points
            and carries 4 bits a symbol. Only a linear detector can tell its
            points apart, because many of them share the same power.
          </p>
          <p>
            Fig. 5 opens with a 1 mW oscillator: Beat amplitude 2.00 × 10⁻⁶ W
            and Gain 2,000 (33.0 dB). Predict the gain with ten times less
            oscillator power before you press 0.1 mW, then check: 632 (28.0
            dB), down by √10 rather than by 10, because the beat grows with the
            square root of the oscillator power. The curve keeps its shape,
            since it is drawn scaled to its peak; only the numbers move.
          </p>
        </Prose>

        <Worked
          title="The gain of a local oscillator"
          question="A 1 nW signal is mixed with a 1 mW local oscillator. How large is the beat term compared with the signal power?"
          steps={[
            { do: 'Beat amplitude 2√(Ps PLO) = 2√(10⁻⁹ × 10⁻³) = 2.00 × 10⁻⁶ W.', why: 'The term linear in the signal field.' },
            { do: 'Ratio 2√(PLO/Ps) = 2√(10⁶) = 2,000, or 33.0 dB.', why: 'Divide by Ps.' },
          ]}
          answer={<p>2,000 times. Coherent receivers use this gain to reach the shot noise of the oscillator rather than the thermal noise of the amplifier.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="beat"
            label="The beat term carries the phase"
            caption="A 1 nW signal mixed with a local oscillator. The curve is the beat term 2√(Ps PLO) cos φ against the signal phase φ, scaled to its peak; the chips set the oscillator power. A square-law reading of the signal alone is 1 nW and has no phase. With 1 mW of oscillator the beat swings by 2.00 × 10⁻⁶ W, 2,000 times (33.0 dB) the signal."
          >
            <PoBeat />
          </Figure>

          <Takeaway>
            Square-law detection reads power; mixing with a local oscillator
            makes the reading linear in the field and gives the phase. QAM
            needs it.
          </Takeaway>

          <Trap
            claim="A bigger local oscillator always gives more signal to noise."
            truth="It raises the beat term and the oscillator's own shot noise together. Once the oscillator's shot noise dominates the electronics, more oscillator power changes nothing."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Two QAM symbols have the same power but phases 90° apart. Can a single photodiode without a local oscillator tell them apart?"
          answer="No. Both give the same power and so the same current. The difference is in the phase, which only the beat term with a reference reveals."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-homodyne') && (
      <Part
        id="part-homodyne"
        index={7}
        eyebrow="Quantum limits of linear detection"
        title="Homodyne reads one quadrature, heterodyne two"
        lede="Can one receiver read both quadratures of a field at once? Yes, but it costs a fixed 3 dB of extra noise."
      >
        <Split>
        <div>
        <Prose>
          <p>
            <LessonLink id="quantum_photodetection" /> defined the
            <b> quadratures</b> x and p of a light mode, in units where the
            vacuum has variance ½ in each. A coherent state |α⟩ with |α|² = n
            photons has mean √(2n) along its phase direction and variance ½.
          </p>
          <p>
            <b>Homodyne</b> detection uses an oscillator at the signal&apos;s
            own frequency and reads one quadrature, chosen by the oscillator
            phase. The noise is the vacuum&apos;s ½. Its signal-to-noise ratio
            for the mean is
          </p>
          <MathText value="\mathrm{SNR}_{\text{hom}} = \frac{2n}{1/2} = 4n." display />
          <p>
            <b>Heterodyne</b> detection reads x and p at once, for example by
            splitting the signal in two and homodyning each half. The split
            mixes in one more unit of vacuum, so each quadrature has variance
            1 and the SNR per quadrature is 2n. That factor of two is 3 dB,
            and it is not a technical flaw: x and p do not commute, and no
            measurement reads both without extra noise.
          </p>
          <p>
            For a QAM symbol of n = 10 photons, homodyne gives SNR 40 (16.0
            dB) on one quadrature and heterodyne 20 (13.0 dB) on each. QAM
            needs both quadratures, so a QAM receiver is a heterodyne, or an
            intradyne, which is a heterodyne with the oscillator at nearly the
            signal frequency. Continuous-variable QKD uses the same
            receivers.
          </p>
          <p>
            Fig. 6 opens on 16-QAM read by heterodyne at n = 10: every point
            carries a circle one standard deviation wide, and the readout gives
            Homodyne SNR 40 (16.0 dB) and Heterodyne SNR 20 (13.0 dB). Press
            Homodyne, x only: the circles become narrower bars on the x axis,
            and points that differ only in p now land on the same bar. Predict
            what n = 100 does to the 3 dB gap before you press it, then check:
            both SNRs grow ten times, to 400 and 200, and the gap stays 3.0 dB.
          </p>
        </Prose>

        <Worked
          title="The 3 dB price"
          question="A coherent state of n = 10 photons is read by homodyne and by heterodyne. Find the SNR of each and the difference in decibels."
          steps={[
            { do: 'Homodyne: mean √20, variance ½, SNR 20/0.5 = 40, or 16.0 dB.', why: 'Mean squared over variance.' },
            { do: 'Heterodyne: mean √20, variance 1, SNR 20, or 13.0 dB.', why: 'One extra unit of vacuum in each quadrature.' },
            { do: '16.0 − 13.0 = 3.0 dB.', why: 'A factor of two.' },
          ]}
          answer={<p>40 against 20, a 3 dB difference. Heterodyne gets both quadratures; homodyne gets one with half the noise.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="quadrature"
            label="Homodyne and heterodyne on a constellation"
            caption="Each constellation point is a coherent state at √(2n) times its normalised position. Heterodyne: circles of one standard deviation, variance 1 in each quadrature. Homodyne: bars on the x axis, variance ½, and no information about p. For n = 10 the SNR is 40 (16.0 dB) for homodyne and 20 (13.0 dB) for heterodyne."
          >
            <PoQuadrature />
          </Figure>

          <Takeaway>
            Homodyne: one quadrature, vacuum variance ½, SNR 4n. Heterodyne:
            both, variance 1 each, SNR 2n. The 3 dB is the price of reading
            two non-commuting quantities.
          </Takeaway>

          <RealWorld title="The same receiver, two jobs">
            A coherent receiver in a 400 Gb/s fibre link and a
            continuous-variable QKD receiver are built alike: a 90° optical
            hybrid, balanced photodiodes and fast digitisers.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Why not read x by homodyne and then read p of the same pulse by a second homodyne?"
          answer="The first measurement disturbs the state: after reading x, the pulse no longer carries its original p. Heterodyne's extra vacuum noise is the least possible cost of getting both from one pulse."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-counters') && (
      <Part
        id="part-counters"
        index={8}
        eyebrow="Counting photons"
        title="Photon counters: PMT, SPAD and SNSPD"
        lede="What makes one photon counter better than another for a key? Five numbers describe it, and every one of them shows up in the key rate."
      >
        <Split>
        <div>
        <Prose>
          <p>
            A <b>photomultiplier</b> (PMT) frees an electron at a photocathode
            and multiplies it through a chain of dynodes into a pulse. A
            <b> single photon avalanche diode</b> (SPAD) is an APD biased above
            breakdown, so one photo-electron sets off a self-sustaining
            avalanche. Silicon SPADs work in the visible and near infrared;
            InGaAs SPADs reach the 1550 nm fibre band and are usually gated, armed
            only for about a nanosecond when a photon is expected. A
            <b> superconducting nanowire</b> detector (SNSPD) is a thin wire
            held just below its critical current at 1 to 3 K: a photon breaks
            superconductivity in a spot and the wire produces a voltage pulse.
          </p>
          <ul>
            <li><b>Detection efficiency</b> η: the probability a photon arriving gives a click.</li>
            <li><b>Dark counts</b>: clicks with no photon. The probability in one gate is the dark rate times the window.</li>
            <li><b>Dead time</b> τ: the detector is blind after a click. A true rate R is counted as R/(1 + Rτ).</li>
            <li><b>Afterpulsing</b>: charge trapped in an avalanche is released later and causes a false click.</li>
            <li><b>Jitter</b>: the spread in the time of the electrical pulse, which smears clicks into neighbouring time slots.</li>
          </ul>
          <p>
            Typical values (Fig. 7) are orders of magnitude for each
            technology, not one datasheet. A gated InGaAs SPAD has η about
            0.10, 10⁻⁶ dark clicks per 1 ns gate, 5% afterpulsing and a 10 µs
            dead time, which halves a 10⁵ per second count rate. An SNSPD has η
            about 0.90 and 10⁻⁸ dark clicks per gate, at the cost of a
            cryostat.
          </p>
          <p>
            Fig. 7 opens on the InGaAs SPAD: Dark per 1 ns gate 1.00 × 10⁻⁶,
            a 10 µs dead time with 10⁵/s counted as 5.00 × 10⁴/s, and 1.24%
            of clicks outside a 1 ns slot. Before you press SNSPD, predict
            which of these numbers improves most, then compare: 1.00 × 10⁻⁸
            dark per gate, 40 ns of dead time with 9.96 × 10⁴/s counted, and
            0.00% outside the slot. The worked example below is the InGaAs
            case.
          </p>
        </Prose>

        <Worked
          title="Dead time and jitter at a gigahertz"
          question="An InGaAs SPAD with a 10 µs dead time sees 10⁵ photons a second, and its jitter is 200 ps. What rate does it count, and what share of clicks falls outside a 1 ns slot?"
          steps={[
            { do: 'Counted rate R/(1 + Rτ) = 10⁵/(1 + 10⁵ × 10⁻⁵) = 5.00 × 10⁴ per second.', why: 'Each click blinds the detector for 10 µs.' },
            { do: 'A slot of 1 ns is ±500 ps around its centre, 2.5 standard deviations of 200 ps.', why: 'Jitter is a spread of arrival times.' },
            { do: 'The share outside is erfc(2.5/√2) = 1.24%.', why: 'Both tails of a normal distribution beyond 2.5 σ.' },
          ]}
          answer={<p>Half the photons are missed, and 1.24% of the clicks land in the wrong slot. A Si SPAD with 350 ps of jitter would put 15.3% outside, which is why gigahertz links prefer SNSPDs.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="detectors"
            label="Four photon counters"
            caption="Detection efficiency of a photomultiplier (0.25), a Si SPAD (0.65), a gated InGaAs SPAD (0.10) and an SNSPD (0.90), each at its own wavelengths. Pick one for its dark probability per 1 ns gate, its dead time and the counted rate at 10⁵ photons a second, and its jitter with the share of clicks outside a 1 ns slot. InGaAs: 1.00 × 10⁻⁶, 10 µs, 5.00 × 10⁴ per second, 200 ps and 1.24%. Typical values, not one datasheet."
          >
            <PoDetectors />
          </Figure>

          <Takeaway>
            Five numbers describe a photon counter: efficiency, dark counts,
            dead time, afterpulsing and jitter. InGaAs SPADs are cheap and
            noisy; SNSPDs are efficient and quiet but need a cryostat.
          </Takeaway>

          <Trap
            claim="An APD in a classical receiver and a SPAD are the same device."
            truth="The classical APD is biased below breakdown and gives a current proportional to the light, with modest gain. A SPAD is biased above breakdown and gives the same large pulse for one photon or many, so it counts but cannot tell one from two."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="An InGaAs SPAD has 5% afterpulsing and each false click lands in a random detector. How much QBER do afterpulses add on their own?"
          answer="A fraction 0.05/1.05 of all clicks are afterpulses, and half of those are wrong: 0.05/(2 × 1.05) = 2.38%. That is why gated detectors add a hold-off time after each click."
        />
      </Part>
      )}

      {/* 09 */}
      {show('part-clicks') && (
      <Part
        id="part-clicks"
        index={9}
        eyebrow="Detectors in the key rate"
        title="From detector numbers to the click model"
        lede="How much loss can a BB84 link survive with a given detector? The click probability and the error rate follow from the source, the channel loss and the detector's numbers."
      >
        <Split>
        <div>
        <Prose>
          <p>
            Alice sends weak coherent pulses with μ photons on average. The
            total transmittance η is the channel transmission times the
            detector efficiency. A photon number n reaches the detector
            unclicked with probability (1 − η)<sup>n</sup>, and averaged over
            the Poisson distribution of a coherent pulse that is
            e<sup>−ημ</sup>. With a dark click probability Y<sub>0</sub> per
            gate, Bob clicks with probability
          </p>
          <MathText value="Q_\mu = 1 - (1 - Y_0)\,e^{-\eta\mu} \approx Y_0 + 1 - e^{-\eta\mu}." display />
          <p>
            The error rate counts which clicks are wrong. A signal click is
            wrong with the misalignment probability e<sub>d</sub>. A dark
            click is wrong half the time, because it lands in a random
            detector. So
          </p>
          <MathText value="E_\mu = \frac{\tfrac12 Y_0 + e_d\,(1 - e^{-\eta\mu})}{Q_\mu}." display />
          <p>
            This is exactly the model of <LessonLink id="qkd_in_practice" />:
            with its parameters at 50 km and μ = 0.5 it gives Q = 2.01 × 10⁻³
            and E = 3.34%. (That lesson&apos;s own worked example uses its best
            μ there, 0.479, and gets Q = 1.92 × 10⁻³ with the same error.)
            Afterpulses add clicks that are wrong half the time, which this
            lesson adds as a fraction of all clicks.
          </p>
          <p>
            As loss grows, signal clicks fall as 10<sup>−loss/10</sup> while
            dark clicks stay. The QBER climbs, and BB84 gives no key above
            about 11%. Fig. 8 puts the four detectors through this model with
            μ = 0.5 and e<sub>d</sub> = 1%. The InGaAs SPAD reaches 11% at
            39.9 dB of channel loss, about 200 km of 0.2 dB/km fibre; the SNSPD
            at 70.6 dB, about 353 km. These are limits of the error rate only;
            finite key sizes and multi-photon pulses bring real links in
            closer.
          </p>
          <p>
            Fig. 8 opens on the InGaAs SPAD: Y0 per gate 1.00 × 10⁻⁶, QBER at
            20 dB 3.43%, and 11% reached at 39.9 dB. Predict where the SNSPD
            crosses 11% before you press it, then check: 70.6 dB, with 1.00% at
            20 dB. The PMT and the Si SPAD reach 54.8 and 59.0 dB, but neither
            works at 1550 nm, so read their curves as a comparison of noise
            only. The worked example below is the 20 dB point of both curves.
          </p>
        </Prose>

        <Worked
          title="One link, two detectors"
          question="A link has 20 dB of channel loss, μ = 0.5 and a 1% misalignment error. Find the click probability and QBER with a gated InGaAs SPAD, and the QBER with an SNSPD."
          steps={[
            { do: 'InGaAs: η = 10⁻² × 0.10 = 10⁻³, so signal clicks 1 − exp(−0.0005) = 5.00 × 10⁻⁴; with Y₀ = 10⁻⁶ and 5% afterpulses, Q = 5.26 × 10⁻⁴.', why: 'Loss times efficiency, then the click model.' },
            { do: 'QBER = 3.43%; without afterpulses it would be 1.10%.', why: 'Afterpulses are the largest error here, more than the dark counts.' },
            { do: 'SNSPD: η = 9 × 10⁻³, Y₀ = 10⁻⁸, no afterpulses: QBER = 1.00%.', why: 'Its dark clicks are negligible at this loss.' },
          ]}
          answer={<p>InGaAs: Q = 5.26 × 10⁻⁴ and QBER 3.43%. SNSPD: QBER 1.00%, set by misalignment alone, and nearly nine times the signal clicks.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="clicks"
            label="QBER against loss for four detectors"
            caption="BB84 QBER against channel loss with μ = 0.5 and a 1% misalignment error. Signal clicks fall with loss, dark clicks and afterpulses do not. The InGaAs curve starts at 3.33% because of its 5% afterpulsing; the SNSPD is still at 1.11% at 50 dB. The dashed line is 11%: InGaAs reaches it at 39.9 dB, the SNSPD at 70.6 dB. The PMT and Si SPAD do not work at 1550 nm; their curves compare noise only."
          >
            <PoClicks />
          </Figure>

          <Takeaway>
            Q = 1 − (1 − Y₀) exp(−ημ); signal clicks err with the misalignment
            probability, dark clicks and afterpulses half the time. The
            detector sets how much loss a link survives.
          </Takeaway>

          <Trap
            claim="Doubling μ doubles the key."
            truth="It doubles the clicks, but a weak coherent pulse with more photons more often carries two, which an eavesdropper can split off. From Raw Bits to a Secret Key shows how decoy states choose μ."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="With μ = 0.5 and no channel loss, an InGaAs SPAD of efficiency 0.10 and dark probability 10⁻⁶ per gate clicks with what probability?"
          answer="Q = 1 − (1 − 10⁻⁶) exp(−0.05) = 4.88%. The dark counts are invisible here; they matter only once loss has made the signal clicks as rare as they are."
        />
      </Part>
      )}

      {/* 10 */}
      {show('part-recap') && (
      <Part
        id="part-recap"
        index={10}
        eyebrow="The chapter on one page"
        title="Every claim, and what it rests on"
        lede="Which number supports each claim of this lesson? Eight claims, each next to the number or figure behind it."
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
            Polarisation is a qubit, wave plates are its gates and a PBS its
            measurement. Linear detectors read fields with a 3 dB price for
            both quadratures; photon counters set the click model and the
            reach of a key.
          </Takeaway>

          <SelfCheck
            question="A link's QBER is 5% and its detector is an InGaAs SPAD. Name two separate things you could change to lower it."
            answer="Realign the polarisation frame, which lowers the misalignment error, and lengthen the detector's hold-off time, which lowers afterpulsing. At long distance a lower dark count, or an SNSPD, would help too."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below has two benches: a polarisation bench where you send a state through a fibre and a wave plate into a beam splitter, and a detector bench where you put a photon counter at the end of a lossy link and read its clicks and QBER.</>}
        settled={[
          'Write the six polarisation states as qubits on the Poincaré sphere.',
          'Predict what a half or quarter wave plate does, and measure any basis.',
          'Explain the passive BB84 receiver and sifting.',
          'Turn a fibre turn into a misalignment error.',
          'Tell square-law from linear detection, and why QAM needs an oscillator.',
          'Compare homodyne and heterodyne and the 3 dB price.',
          'Compare PMTs, SPADs and SNSPDs by their five numbers.',
          'Compute a BB84 click probability and QBER from detector numbers.',
        ]}
        deferred={[
          {
            k: 'Where this goes next',
            v: <>The protocol these parts carry is <LessonLink id="quantum_key_distribution" />, and the full key rate with decoy states is in <LessonLink id="qkd_in_practice" />.</>,
          },
          {
            k: 'Not covered',
            v: 'Polarisation-maintaining fibre, the full algorithms of polarisation tracking, detector blinding attacks and measurement-device-independent QKD, and the electronics of gating and quenching a SPAD.',
          },
          {
            k: 'Further reading',
            v: 'B. E. A. Saleh and M. C. Teich, Fundamentals of Photonics: the chapters on polarisation optics and photodetectors. R. H. Hadfield, Single-photon detectors for optical quantum information applications, Nature Photonics 3, 696 (2009). N. Gisin, G. Ribordy, W. Tittel and H. Zbinden, Quantum cryptography, Rev. Mod. Phys. 74, 145 (2002), the sections on sources, channels and detectors.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

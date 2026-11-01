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
import ObBeam from './figures/ObBeam.jsx'
import ObPolarisers from './figures/ObPolarisers.jsx'
import ObWavePlate from './figures/ObWavePlate.jsx'
import ObSplitter from './figures/ObSplitter.jsx'
import ObGrating from './figures/ObGrating.jsx'
import ObMichelson from './figures/ObMichelson.jsx'
import ObMachZehnder from './figures/ObMachZehnder.jsx'
import './chapters.css'

/**
 * The Optical Bench, QTM 06 Quantum Technology Lab 1 (AICTE syllabus: "The
 * optical bench and linear optical elements; Michelson and Mach-Zehnder
 * interferometers"). The last lesson of the course.
 *
 * Follows Saleh and Teich, Fundamentals of Photonics (beam optics,
 * polarisation optics, interference), Hecht, Optics, and Lipson, Optics
 * Experiments and Demonstrations for Student Laboratories.
 *
 * Eight parts on four pages:
 *
 *  - 01 the bench, laser safety, and the Gaussian beam.
 *  - 02 polarisation, Jones vectors, polarisers and Malus's law.
 *  - 03 wave plates.
 *  - 04 beam splitters, and the variable splitter.
 *  - 05 the diffraction grating.
 *  - 06 the Michelson interferometer and coherence length.
 *  - 07 the Mach-Zehnder, and single photons in it.
 *  - 08 the chapter on one page.
 *
 * Every number comes from lib/lab/optics.js; the chapter test pins the
 * worked examples against it.
 */

const FIGURES = ['beam', 'polarisers', 'waveplate', 'splitter', 'grating', 'michelson', 'machzehnder']

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="complex_numbers" /> (phase as an angle), <LessonLink id="matrices_and_operators" /> (a 2 × 2 matrix acting on a vector), <LessonLink id="wave_equation" /> (light as a transverse wave with a polarisation), and from this course <LessonLink id="experiments_showing_quantum" /> (light arrives as photons).</> },
  { k: 'Figures', v: '7, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A virtual optical bench and a knowledge check' },
]

const RECAP = [
  { claim: 'A laser beam is a Gaussian beam: w(z) = w0 √(1 + (z/zR)²), nearly parallel within the Rayleigh range zR = π w0²/λ.', rests: 'A 0.5 mm waist at 632.8 nm has zR = 1.24 m and is 2.08 mm wide 5 m away (Fig. 1).' },
  { claim: 'Polarisation is a Jones vector. A polariser projects it, and passes cos² of the angle between them: Malus\'s law.', rests: 'Crossed polarisers pass nothing; a third at 45° between them passes one eighth of unpolarised light (Fig. 2).' },
  { claim: 'A half wave plate turns linear light through 2θ. A quarter wave plate at 45° makes it circular.', rests: 'H through a half wave plate at 22.5° leaves at 45°; circular light passes 0.5 through a polariser at any angle (Fig. 3).' },
  { claim: 'A lossless beam splitter conserves power. A half wave plate before a polarising cube is a variable splitter, cos² 2θ.', rests: 'θ = 22.5° gives 50:50, θ = 30° gives 25:75 (Fig. 4).' },
  { claim: 'A grating sends wavelength λ into orders at d sin θ = m λ, and resolves Δλ when m N ≥ λ/Δλ.', rests: '600 lines per mm sends 632.8 nm to 22.3° and 49.4°; the sodium doublet needs 982 lines in first order (Fig. 5).' },
  { claim: 'A Michelson measures length in wavelengths: moving a mirror d passes 2d/λ fringes. Fringes fade as exp(−Δ/Lc), with Lc = λ²/Δλ.', rests: '79 fringes over 25 µm gives λ = 632.9 nm. An LED with Lc = 19.8 µm shows visibility 0.604 at 10 µm (Fig. 6).' },
  { claim: 'A Mach-Zehnder has two outputs that always add to the input: (1 ± V cos φ)/2. Polarisation mismatch β and path imbalance lower V.', rests: 'φ = 60° gives 0.75 and 0.25; β = 60° halves the visibility. Single photons click with the same probabilities (Fig. 7).' },
]

export default function OpticalBenchChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('optical_bench', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="optical_bench"
        title="The Optical Bench"
        lede="Most quantum technology experiments with light are built on a flat steel table with holes in a grid. A laser, a few mirrors, polarisers, wave plates, beam splitters and a detector are enough to make the interferometers that quantum key distribution, photonic computing and quantum sensing all use. This lesson teaches each element, what it does to a beam, and how to read the two interferometers you will build again and again."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Align a beam with two mirrors, and work safely with a laser.</li>
            <li>Compute how wide a laser beam is at a distance from its waist.</li>
            <li>Write a polarisation as a Jones vector and pass it through polarisers and wave plates.</li>
            <li>Use a half wave plate and a polarising cube to split a beam in any ratio.</li>
            <li>Measure a wavelength with a grating, and say what resolving a doublet needs.</li>
            <li>Measure a wavelength or a distance by counting Michelson fringes, and find a coherence length.</li>
            <li>Predict both outputs of a Mach-Zehnder, and say what spoils its visibility.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-bench') && (
      <Part
        id="part-bench"
        index={1}
        eyebrow="The bench and the beam"
        title="A table, a laser, two mirrors, and a beam that spreads"
        lede="Before any element goes on the table, the beam has to be level, straight and safe, and you need to know how wide it will be where the next element sits."
      >
        <Split>
        <Prose>
          <p>
            An optical table is a heavy, flat steel surface with threaded
            holes every 25 mm (or 1 inch). Every element sits in a mount
            that is bolted to it, at one standard beam height. The table
            floats on air legs so that floor vibration does not shake the
            optics.
          </p>
          <p>
            Alignment uses two mirrors and two irises. An iris is an
            adjustable round hole set at the beam height. Steer with the
            first mirror until the beam passes through the near iris. Then
            steer with the second mirror until it passes through the far
            iris. Repeat, because each mirror moves the beam at both irises.
            Two mirrors are needed because a beam has two things to fix: its
            position and its direction.
          </p>
          <p>
            Laser safety comes first. Keep every beam horizontal and below
            eye level, never look along a beam, block every stray reflection
            with a beam block, take off watches and rings, and wear goggles
            rated for the laser&apos;s wavelength and power. A reflection from
            a shiny tool can be as bright as the beam.
          </p>
          <p>
            A laser beam is not a perfect parallel line. It has a Gaussian
            profile, brightest in the middle, and its radius w (where the
            intensity has fallen to 1/e² of the centre) is smallest at the
            waist w<sub>0</sub>. A distance z away from the waist,
          </p>
          <MathText value="w(z) = w_0\sqrt{1 + \left(\frac{z}{z_R}\right)^2}, \qquad z_R = \frac{\pi w_0^2}{\lambda}" display />
          <p>
            Within one Rayleigh range z<sub>R</sub> of the waist the beam stays
            nearly parallel. Far from it, the beam spreads at the half angle
            λ/(π w<sub>0</sub>). A smaller waist spreads faster.
          </p>
        </Prose>

        <Figure
          id="beam"
          label="The width of a Gaussian beam"
          caption="The two curves are the edges of a 632.8 nm HeNe beam, radius against distance from the waist. The dashed lines mark ±zR. Start at w0 = 0.50 mm: zR = 1.24 m and the radius at 5 m is 2.08 mm. Halve the waist to 0.25 mm: zR falls to a quarter and the beam spreads twice as fast."
        >
          <ObBeam />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="How wide is the beam at the far end of the table?"
          question="A HeNe laser (632.8 nm) has a waist of 0.5 mm at its output. How far does it stay nearly parallel, and how wide is it 5 m away?"
          steps={[
            { do: 'zR = π (0.5 × 10⁻³ m)² / 632.8 × 10⁻⁹ m = 1.24 m.', why: 'The Rayleigh range.' },
            { do: 'z/zR = 5/1.24 = 4.03, so w = 0.5 mm × √(1 + 4.03²) = 2.08 mm.', why: 'The beam radius formula.' },
            { do: 'Half angle λ/(π w0) = 0.40 mrad.', why: 'The far-field spread.' },
          ]}
          answer={<p>The beam is nearly parallel over about 1.2 m either side of the waist, and is 2.08 mm in radius 5 m away, about four times its waist.</p>}
        />

        <Rail>
          <Takeaway>
            Align with two mirrors and two irises. A laser beam is Gaussian:
            parallel within zR = π w0²/λ, then spreading at λ/(π w0).
          </Takeaway>

          <Trap
            claim="A laser beam is perfectly parallel, so its width does not matter."
            truth="Every beam spreads. A 0.5 mm waist is four times wider 5 m away. A lens, a fibre or a small detector placed there must be sized for the beam at that point."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="You double the waist from 0.5 mm to 1 mm. What happens to the Rayleigh range?"
          answer="zR goes as w0², so it is four times longer: 4.96 m instead of 1.24 m. A wider beam stays parallel for longer."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-polarisers') && (
      <Part
        id="part-polarisers"
        index={2}
        eyebrow="Polarisation and polarisers"
        title="A polariser passes one direction of the field"
        lede="Light is a transverse wave, so its electric field points across the beam. The direction it points is the polarisation, and a two-number vector describes it."
      >
        <Split>
        <Prose>
          <p>
            The <LessonLink id="wave_equation" /> lesson showed that the
            electric field of a light wave points across its direction of
            travel. Call the two directions across the beam horizontal (H) and
            vertical (V). The Jones vector lists the field&apos;s complex
            amplitude in each:
          </p>
          <MathText value="|H\rangle = \begin{pmatrix} 1 \\ 0 \end{pmatrix},\quad |V\rangle = \begin{pmatrix} 0 \\ 1 \end{pmatrix},\quad \text{linear at } \theta = \begin{pmatrix} \cos\theta \\ \sin\theta \end{pmatrix}" display />
          <p>
            The intensity is the sum of the squared sizes of the two entries.
            Each optical element is a 2 × 2 matrix that acts on the vector.
            An ideal polariser with its axis at θ keeps the part of the field
            along that axis and removes the rest:
          </p>
          <MathText value="P(\theta) = \begin{pmatrix} \cos^2\theta & \cos\theta\sin\theta \\ \cos\theta\sin\theta & \sin^2\theta \end{pmatrix}" display />
          <p>
            Linear light at angle α through a polariser at θ keeps the
            fraction cos²(θ − α) of its power. This is Malus&apos;s law. At 30°
            apart, 0.75 passes; at 90°, none. Unpolarised light, such as a
            lamp, is an equal mixture of every direction, so a polariser
            passes half of it whatever its angle.
          </p>
          <p>
            Two crossed polarisers, at 0° and 90°, pass nothing. Put a third
            polariser between them at 45° and light comes back: one eighth of
            the lamp. Adding an element increases the light, because the
            middle polariser does not filter out bad light. It prepares new
            light at 45°, which then has a component along 90°.
          </p>
        </Prose>

        <Figure
          id="polarisers"
          label="Three polarisers"
          caption="Each bar is the power after one element, as a share of an unpolarised lamp. With the middle polariser out, 0.500 passes the first and 0.000 passes the crossed one. Put the middle polariser in at 45°: 0.500, 0.250, then 0.125 comes out. Turn it to 0° or 90°: the output is 0 again."
        >
          <ObPolarisers />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Three polarisers with a 1 mW lamp"
          question="1 mW of unpolarised light meets polarisers at 0°, 45° and 90° in turn. What comes out of each? What if the middle one is at 30°?"
          steps={[
            { do: 'After 0°: 1 mW × ½ = 0.5 mW.', why: 'Unpolarised light: half passes.' },
            { do: 'After 45°: 0.5 × cos² 45° = 0.25 mW.', why: 'Malus, 45° apart.' },
            { do: 'After 90°: 0.25 × cos² 45° = 0.125 mW.', why: 'Malus again: 45° apart.' },
            { do: 'Middle at 30°: 0.5 × cos² 30° × cos² 60° = 0.5 × 0.75 × 0.25 = 0.094 mW.', why: 'The two angles are now 30° and 60°.' },
          ]}
          answer={<p>One eighth, 0.125 mW, comes out with the middle polariser at 45°, the most possible. At 30° it is 0.094 mW. Without it, nothing.</p>}
        />

        <Rail>
          <Takeaway>
            A Jones vector lists the field along H and V. A polariser at θ
            passes cos²(θ − α) of linear light at α, and half of unpolarised
            light.
          </Takeaway>

          <Trap
            claim="A polariser only removes light, so adding one can never make the output brighter."
            truth="A polariser re-prepares the polarisation. Between two crossed polarisers, a third at 45° raises the output from 0 to one eighth."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Horizontal light of 1 mW meets a polariser at 60°. How much passes, and what is its polarisation afterwards?"
          answer="cos² 60° = 0.25, so 0.25 mW passes. It leaves linearly polarised at 60°, along the polariser's axis."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-waveplates') && (
      <Part
        id="part-waveplates"
        index={3}
        eyebrow="Wave plates"
        title="Delay one direction to turn or round off the polarisation"
        lede="A wave plate removes no light. It delays the field along one axis relative to the other, and that delay changes the polarisation."
      >
        <Split>
        <Prose>
          <p>
            A wave plate is a thin slice of a birefringent crystal: light
            polarised along its fast axis travels slightly faster than light
            along the slow axis at right angles. After the plate, the slow
            component lags by a phase δ, the retardance.
          </p>
          <p>
            A half wave plate has δ = π, half a wavelength of delay. It
            reflects the polarisation in its fast axis, so linear light at α
            leaves at 2θ − α when the fast axis is at θ. For horizontal light
            (α = 0) the output is at 2θ: the plate turns the polarisation by
            twice its own angle. At θ = 22.5° horizontal light leaves at 45°.
          </p>
          <p>
            A quarter wave plate has δ = π/2. With its fast axis at 45° to
            linear light, it splits the field into two equal parts a quarter
            cycle apart. The tip of the field then traces a circle: circular
            polarisation. At other angles the tip traces an ellipse. In Jones
            form a wave plate is
          </p>
          <MathText value="W(\delta, \theta) = R(-\theta)\begin{pmatrix} 1 & 0 \\ 0 & e^{i\delta} \end{pmatrix} R(\theta)" display />
          <p>
            where R(θ) rotates the axes to the plate&apos;s own. Neither plate
            absorbs anything: every wave plate matrix is unitary, the same
            property a quantum gate has in <LessonLink id="matrices_and_operators" />.
          </p>
        </Prose>

        <Figure
          id="waveplate"
          label="What a wave plate does to horizontal light"
          caption="The cyan curve is the path the tip of the electric field traces over one cycle, after the plate; the thin line is the plate's fast axis at θ. Half wave at 22.5°: a line at 45°. Half wave at 45°: a line at 90°, vertical. Quarter wave at 45°: a circle. Quarter wave at 30°: an ellipse, s3 = 0.87."
        >
          <ObWavePlate />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Making circular light, and checking it"
          question="Horizontal light passes a quarter wave plate at 45°, then a polariser at angle θ. How much passes, and how would you tell circular light from unpolarised light?"
          steps={[
            { do: 'After the plate, the field is (1, i)/√2 up to an overall phase: equal H and V parts a quarter cycle apart.', why: 'The quarter wave plate at 45°.' },
            { do: 'A polariser at any θ passes ½ of it.', why: 'Circular light has equal power along every direction.' },
            { do: 'Add a second quarter wave plate at 45° first: the two make a half wave plate, and H becomes V.', why: 'Two quarter delays add to a half.' },
          ]}
          answer={<p>Half passes at every angle, just as for unpolarised light. A second quarter wave plate tells them apart: it turns circular light back into linear light, which a polariser can then block completely. Unpolarised light stays unpolarised.</p>}
        />

        <Rail>
          <Takeaway>
            Half wave plate at θ: linear light at α goes to 2θ − α. Quarter
            wave plate at 45°: linear goes to circular. Wave plates absorb
            nothing.
          </Takeaway>

          <RealWorld title="Wave plates in quantum key distribution">
            BB84 sends single photons polarised H, V, +45° or −45°. A half
            wave plate at 0° or 22.5° in front of a polarising cube chooses
            which pair a receiver measures. See <LessonLink id="quantum_key_distribution" />.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Vertical light (α = 90°) passes a half wave plate with its fast axis at 30°. What comes out?"
          answer="2θ − α = 60° − 90° = −30°, which is the same line as 150°. Linear light at 150°."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-splitters') && (
      <Part
        id="part-splitters"
        index={4}
        eyebrow="Beam splitters"
        title="Two inputs, two outputs, nothing lost"
        lede="A beam splitter divides one beam into two, or combines two into two. What it does to a pair of inputs is what makes interferometers work."
      >
        <Split>
        <Prose>
          <p>
            A non-polarising beam splitter reflects a fraction R of the power
            and transmits 1 − R, for any polarisation. A 50:50 splitter has
            R = ½. It has two input ports and two output ports. For a lossless
            splitter, the power out equals the power in, whatever enters each
            input port.
          </p>
          <p>
            Conservation of power fixes a phase. If the transmitted amplitude
            is √(1 − R), the reflected one must carry an extra quarter cycle,
            i√R. Then two beams entering both inputs can add in one output and
            cancel in the other, depending on their relative phase. A
            Mach-Zehnder, part 07, is built on exactly that.
          </p>
          <p>
            A polarising beam splitter (a PBS cube) transmits H and reflects
            V. Put a half wave plate at θ in front of it and send in H light.
            The plate turns the polarisation to 2θ, so the cube transmits
          </p>
          <MathText value="T = \cos^2 2\theta, \qquad R = \sin^2 2\theta" display />
          <p>
            This is a variable beam splitter: turning one plate sets any
            ratio. At θ = 22.5° it splits 50:50; at 0° everything is
            transmitted; at 45° everything is reflected.
          </p>
        </Prose>

        <Figure
          id="splitter"
          label="A half wave plate and a polarising cube"
          caption="Horizontal light passes a half wave plate at θ, then a cube that transmits H and reflects V. Line widths show the two shares. θ = 0°: 1.000 transmitted. θ = 22.5°: 0.500 and 0.500. θ = 30°: 0.250 transmitted, 0.750 reflected. The two always add to 1."
        >
          <ObSplitter />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Setting a 25:75 split"
          question="You need a quarter of a horizontally polarised beam in one arm and three quarters in the other. What half wave plate angle do you set before a polarising cube?"
          steps={[
            { do: 'Need cos² 2θ = 0.25, so cos 2θ = 0.5.', why: 'The transmitted share.' },
            { do: '2θ = 60°, so θ = 30°.', why: 'Solve for the plate angle.' },
            { do: 'Check: sin² 60° = 0.75 reflected.', why: 'The shares add to 1.' },
          ]}
          answer={<p>Set the half wave plate to 30°: 0.25 is transmitted (horizontal) and 0.75 reflected (vertical).</p>}
        />

        <Rail>
          <Takeaway>
            A lossless splitter conserves power, so reflection carries an
            extra quarter cycle. Half wave plate at θ plus a polarising cube
            transmits cos² 2θ.
          </Takeaway>

          <Trap
            claim="A 50:50 beam splitter always sends half of the total light each way."
            truth="Only for one input. With light in both inputs, the outputs depend on the relative phase: all of it can leave by one port. That is interference."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="With the half wave plate at 10°, what share does the cube transmit?"
          answer="cos² 20° = 0.883. The rest, 0.117, is reflected."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-grating') && (
      <Part
        id="part-grating"
        index={5}
        eyebrow="The diffraction grating"
        title="Many slits send each wavelength to its own angle"
        lede="A grating is a ruler for wavelength. Measure an angle and you have measured λ."
      >
        <Split>
        <Prose>
          <p>
            A diffraction grating is a surface with many equally spaced
            grooves, a distance d apart. Light from each groove spreads out,
            and in most directions the waves cancel. They add only where the
            path from neighbouring grooves differs by a whole number of
            wavelengths. At normal incidence that gives the grating equation
          </p>
          <MathText value="d\sin\theta = m\lambda, \qquad m = 0, \pm 1, \pm 2, \dots" display />
          <p>
            Each whole number m is an order. Order 0 goes straight through for
            every colour. Higher orders bend each wavelength to a different
            angle, so a grating spreads light into a spectrum. An order exists
            only while m λ ≤ d, so the highest order is the whole part of d/λ.
          </p>
          <p>
            To measure a wavelength, send the light at the grating, measure the
            angle θ of the first order, and compute λ = d sin θ. To separate
            two close wavelengths λ and λ + Δλ, the grating needs a resolving
            power
          </p>
          <MathText value="\frac{\lambda}{\Delta\lambda} \le m N" display />
          <p>
            where N is the number of grooves the beam lights up. A wider beam
            on the grating resolves finer detail.
          </p>
        </Prose>

        <Figure
          id="grating"
          label="Orders of a diffraction grating"
          caption="Light arrives from below at a grating and leaves along every order that exists. At 600 lines per mm and 633 nm the first orders sit at ±22.3° and the second at ±49.4°; there is no third. Lower the wavelength: the orders bend less. Choose 1200 per mm: the first order moves out to 49.4° and it is the only one."
        >
          <ObGrating />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A wavelength from an angle"
          question="A grating has 600 lines per mm. A green laser's first order leaves at 18.6°, and a HeNe's at 22.31°. Find both wavelengths, and the highest order for the HeNe."
          steps={[
            { do: 'd = 1 mm / 600 = 1.667 µm.', why: 'Groove spacing.' },
            { do: 'Green: λ = 1.667 µm × sin 18.6° = 532 nm.', why: 'd sin θ = λ in first order.' },
            { do: 'HeNe: λ = 1.667 µm × sin 22.31° = 633 nm.', why: 'The same formula.' },
            { do: 'd/λ = 1.667/0.633 = 2.6, so the highest order is 2, at 49.4°.', why: 'An order needs m λ ≤ d.' },
          ]}
          answer={<p>532 nm and 633 nm. The HeNe has orders 0, ±1 and ±2 only.</p>}
        />

        <Rail>
          <Takeaway>
            d sin θ = m λ. Measure the first order angle to find λ. Resolving
            Δλ needs m N ≥ λ/Δλ grooves lit.
          </Takeaway>

          <RealWorld title="The sodium doublet">
            Sodium lamps emit at 589.0 nm and 589.6 nm, 0.6 nm apart. To see two
            lines in first order needs λ/Δλ = 982 lit grooves; in second order,
            491. A 2 mm wide beam on a 600 per mm grating lights 1,200 grooves,
            which is enough.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Can a 1200 lines per mm grating show a second order of 633 nm light?"
          answer="No. d = 0.833 µm and 2λ = 1.266 µm is more than d, so sin θ would exceed 1. Only the first order, at 49.4°, exists."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-michelson') && (
      <Part
        id="part-michelson"
        index={6}
        eyebrow="The Michelson interferometer"
        title="Count fringes to measure a length in wavelengths"
        lede="Split a beam, send the halves to two mirrors, and recombine them. The brightness then depends on the difference in path to a fraction of a wavelength."
      >
        <Split>
        <Prose>
          <p>
            A Michelson interferometer has one beam splitter and two mirrors.
            The splitter sends half the light to each mirror; the mirrors send
            it back; the splitter recombines the two halves onto a detector.
            Each beam travels its arm twice, so the path difference is
            Δ = 2(L<sub>1</sub> − L<sub>2</sub>). At the detector
          </p>
          <MathText value="I = \frac{I_0}{2}\left(1 + V\cos\frac{2\pi\Delta}{\lambda}\right)" display />
          <p>
            Here V is the visibility, 1 for a perfect interferometer. The other
            half of the light goes back towards the laser. A fringe is one
            bright-dark cycle. Moving one mirror by d changes Δ by 2d, so
          </p>
          <MathText value="N = \frac{2d}{\lambda}" display />
          <p>
            fringes pass the detector. Count N over a known travel d and you
            have λ = 2d/N. Or use a known λ and count fringes to measure a
            displacement of less than a micrometre.
          </p>
          <p>
            Real light has a spread of wavelengths Δλ. Each wavelength makes
            its own fringes, and over a large path difference they drift out
            of step and wash out. The coherence length
          </p>
          <MathText value="L_c = \frac{\lambda^2}{\Delta\lambda}" display />
          <p>
            sets how far that is. In the bench model the visibility falls as
            V = exp(−|Δ|/L<sub>c</sub>). A HeNe laser has L<sub>c</sub> = 0.20 m, a
            laser diode about 1.0 mm, and a red LED about 20 µm (typical
            linewidths). With an LED, fringes appear only when the two arms
            are equal to within a few tens of micrometres.
          </p>
        </Prose>

        <Figure
          id="michelson"
          label="Fringes, and how they fade"
          caption="The curve is the detector intensity over three wavelengths of extra path around the chosen path difference Δ, as a share of the input. Choose the HeNe: full fringes from 0 to 1 at every Δ on the slider. Choose the red LED: full fringes at Δ = 0, visibility 0.604 at 10 µm and 0.365 at 20 µm, nearly flat by 60 µm."
        >
          <ObMichelson />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Measuring a wavelength by counting"
          question="With a HeNe in a Michelson, you turn a micrometer to move one mirror 25.00 µm and count 79 whole fringes. What wavelength do you get, and how could you do better?"
          steps={[
            { do: 'λ = 2d/N = 2 × 25.00 µm / 79 = 632.9 nm.', why: 'Each fringe is λ/2 of mirror travel.' },
            { do: 'The true value 632.8 nm gives 2d/λ = 79.01: the part fringe was not counted.', why: 'Counting rounds down.' },
            { do: 'Count over a longer travel: one missed fringe in 790 is ten times smaller an error.', why: 'The error is about one fringe out of N.' },
          ]}
          answer={<p>632.9 nm, within 0.02% of 632.8 nm. The error is about one part in N, so longer travels give better wavelengths.</p>}
        />

        <Rail>
          <Takeaway>
            Michelson: Δ = 2(L1 − L2), I = ½ I0 (1 + V cos 2πΔ/λ). N = 2d/λ
            fringes per mirror travel d. Fringes fade over Lc = λ²/Δλ.
          </Takeaway>

          <RealWorld title="The largest Michelson">
            Each LIGO gravitational wave detector is a Michelson with 4 km
            arms. It detects arm length changes far smaller than a proton,
            with the squeezed light of <LessonLink id="states_of_light" />.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="An LED has λ = 630 nm and Δλ = 20 nm. What is its coherence length, and what visibility do you expect at Δ = 20 µm?"
          answer="Lc = (630 nm)²/20 nm = 19.8 µm. At Δ = 20 µm, V = exp(−20/19.8) = 0.365."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-mach-zehnder') && (
      <Part
        id="part-mach-zehnder"
        index={7}
        eyebrow="The Mach-Zehnder interferometer"
        title="Two splitters, two paths, two outputs that add to one"
        lede="The Mach-Zehnder is the interferometer of quantum optics: it is used for phase sensing, for photonic quantum gates, and for single-photon experiments."
      >
        <Split>
        <Prose>
          <p>
            A Mach-Zehnder has two 50:50 beam splitters and two mirrors. The
            first splitter divides the light into two paths; the second
            recombines them into two output ports, A and B. Unlike the
            Michelson, each path is travelled once and both outputs can be
            used. With a phase difference φ between the paths,
          </p>
          <MathText value="I_A = I_0\,\frac{1 + V\cos\varphi}{2}, \qquad I_B = I_0\,\frac{1 - V\cos\varphi}{2}" display />
          <p>
            The two outputs always add to the input: light that leaves A does
            not leave B. At φ = 0 everything goes to A; at 180° everything goes
            to B; at 60°, 0.75 and 0.25.
          </p>
          <p>
            The visibility V falls below 1 for three reasons. Unequal path
            lengths beyond the coherence length lower it as in the Michelson.
            Polarisations turned by an angle β between the arms overlap only
            by cos β. And unequal powers I<sub>1</sub> and I<sub>2</sub> in the
            arms give at most 2√(I<sub>1</sub>I<sub>2</sub>)/(I<sub>1</sub> + I<sub>2</sub>).
            Measured from readings, V = (I<sub>max</sub> − I<sub>min</sub>)/(I<sub>max</sub> + I<sub>min</sub>).
          </p>
          <p>
            Send in single photons and the same formula gives probabilities:
            each photon clicks at A with probability (1 + V cos φ)/2. A photon
            does not split at the first beam splitter into two half photons.
            It is detected whole at one port, and the pattern appears only
            after many photons. This is the superposition of the{' '}
            <LessonLink id="superposition" /> lesson, built from glass.
          </p>
        </Prose>

        <Figure
          id="machzehnder"
          label="The two outputs of a Mach-Zehnder"
          caption="Solid curve: port A against the phase φ. Dashed: port B. The dots mark the current phase. At φ = 60°, A = 0.750 and B = 0.250, and A + B = 1.000 at every phase. Turn the polarisation in one arm by β = 60°: the visibility falls to 0.500 and the curves flatten towards 0.5. At β = 90° there is no interference at all."
        >
          <ObMachZehnder />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="What spoils the visibility"
          question="A Mach-Zehnder lit by the red LED (Lc = 19.8 µm) has its arms 10 µm different, and the polarisation in one arm turned by 30°. What visibility do you measure? What if the arms instead carried 0.8 and 0.2 of the power?"
          steps={[
            { do: 'Coherence factor: exp(−10/19.8) = 0.604.', why: 'The path imbalance.' },
            { do: 'Polarisation factor: cos 30° = 0.866.', why: 'The overlap of the two polarisations.' },
            { do: 'V = 0.604 × 0.866 = 0.523.', why: 'The factors multiply.' },
            { do: 'Unequal powers alone: 2√(0.8 × 0.2)/(0.8 + 0.2) = 0.80.', why: 'The power balance factor.' },
          ]}
          answer={<p>0.523 for the LED with the turned polarisation. An 80:20 power imbalance alone would cap the visibility at 0.80.</p>}
        />

        <Rail>
          <Takeaway>
            Mach-Zehnder: ports A and B get I0 (1 ± V cos φ)/2, adding to I0.
            V falls with path imbalance, polarisation mismatch and unequal
            arm powers. Single photons follow the same probabilities.
          </Takeaway>

          <RealWorld title="Photons choosing a port">
            In 1986 Grangier, Roger and Aspect sent single photons to a beam
            splitter and never saw both outputs click together; in a
            Mach-Zehnder the same photons interfered. <LessonLink id="photonic_computing" />{' '}
            builds quantum gates from such interferometers.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="1000 single photons enter a perfect Mach-Zehnder at φ = 60°. How many do you expect at each port, and does any photon split?"
          answer="On average 750 at A and 250 at B. In one seeded run of the lab you might count 764 and 236; the spread is about √(1000 × 0.75 × 0.25) = 14. Each photon clicks whole at one port."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-recap') && (
      <Part
        id="part-recap"
        index={8}
        eyebrow="The chapter on one page"
        title="What the chapter showed, and what each claim rests on"
        lede="Seven claims, each next to the result or figure that supports it."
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
            Polariser: cos². Half wave plate: 2θ. Splitter: power conserved.
            Grating: d sin θ = m λ. Michelson: 2d/λ fringes. Mach-Zehnder:
            (1 ± V cos φ)/2.
          </Takeaway>

          <SelfCheck
            question="A Michelson's mirror moves 1 µm with a HeNe laser. How many fringes pass, and what would the same travel give in a Mach-Zehnder mirror that changes one path by 1 µm?"
            answer="Michelson: 2 × 1 µm / 0.6328 µm = 3.16, so 3 whole fringes, because the light travels the arm twice. Mach-Zehnder: 1/0.6328 = 1.58, so 1 whole fringe."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here, and so does the first lab course. The bench below lets you build each setup from this lesson: a rail of polarisers and wave plates, a Michelson whose mirror you move, and a Mach-Zehnder whose phase you sweep. Each one takes readings with realistic detector noise into a table you can copy, and fits a curve to them. The same elements return in <LessonLink id="quantum_key_distribution" />, <LessonLink id="photonic_computing" /> and <LessonLink id="states_of_light" />, and the 3D labs at <a href="/labs" className="lesson-link">/labs</a> show them on real optical tables.</>}
        settled={[
          'Align a beam with two mirrors and size it with the Rayleigh range.',
          'Pass polarisation through polarisers and wave plates with Jones matrices.',
          'Set any split ratio with a half wave plate and a polarising cube.',
          'Measure a wavelength with a grating or by counting Michelson fringes.',
          'Predict both outputs of a Mach-Zehnder and what lowers its visibility.',
        ]}
        deferred={[
          {
            k: 'Single photons and quantum states of light',
            v: <>What changes when the light is a single photon, a squeezed beam or an entangled pair is taught in <LessonLink id="states_of_light" /> and <LessonLink id="quantum_photodetection" />.</>,
          },
          {
            k: 'Optics as quantum gates',
            v: <>Beam splitters and phase shifters as gates on photons are <LessonLink id="photonic_computing" />.</>,
          },
          {
            k: 'Further reading',
            v: 'B. E. A. Saleh and M. C. Teich, Fundamentals of Photonics, 3rd ed., the chapters on beam optics, polarisation optics and interference. E. Hecht, Optics. S. G. Lipson, Optics Experiments and Demonstrations for Student Laboratories. P. Grangier, G. Roger and A. Aspect, Europhysics Letters 1, 173 (1986).',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

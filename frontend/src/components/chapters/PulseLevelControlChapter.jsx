import { Link } from 'react-router-dom'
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
import SeeIn3D from './SeeIn3D.jsx'
import PulseFrame from './figures/PulseFrame.jsx'
import PulseDetuning from './figures/PulseDetuning.jsx'
import PulseEnvelope from './figures/PulseEnvelope.jsx'
import PulseCalibration from './figures/PulseCalibration.jsx'
import PulseLadder from './figures/PulseLadder.jsx'
import PulseDrag from './figures/PulseDrag.jsx'
import PulseCrossRes from './figures/PulseCrossRes.jsx'
import './chapters.css'

/**
 * Pulses and DRAG, the fourth lesson of Compiling and Running on Real
 * Hardware.
 *
 * The cryogenics chapter (part 05) states that a gate is a pulse with
 * θ = 2π f t, that leakage grows as (Ω/α)² and that DRAG cuts it about a
 * hundredfold. This chapter derives those statements and checks the last one
 * with the three-level propagator (20 ns π pulse, α = −250 MHz): shaping
 * alone cuts leakage 178-fold against a square pulse, shaping and DRAG
 * (β = −1/2) together 719-fold, while DRAG on its own cuts the Gaussian's
 * gate error 231-fold and its leakage only 4.0-fold. At 10 ns the same
 * factors are 65, 188, 55 and 2.9.
 *
 * Eight parts on four pages:
 *
 *  - 01 the rotating frame, the rotating-wave approximation, Rabi oscillation.
 *  - 02 detuning: √(Ω² + Δ²) and the top Ω²/(Ω² + Δ²).
 *  - 03 envelopes: pulse area, square against Gaussian, spectra.
 *  - 04 calibration: the Rabi sweep and the Ramsey experiment, fitted.
 *  - 05 the third level: leakage against gate time.
 *  - 06 DRAG: the spectral zero at β = −1, the phase error at β = −1/2.
 *  - 07 cross-resonance, the echo, and the virtual Z.
 *  - 08 the chapter on one page.
 *
 * Every number comes from lib/quantum/pulses.js, which is built on
 * lib/research/pulseControl.js (studio 24) and cryoMath.js; the chapter test
 * pins the worked examples against it.
 */

const FIGURES = ['frame', 'detuning', 'envelope', 'calibration', 'ladder', 'drag', 'crossres']

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="gate_decomposition" /> and <LessonLink id="running_on_hardware" />: rotations about X, Y and Z, and what a native gate is.</> },
  { k: 'Figures', v: '7, each computed from the pulse or the propagator it shows' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'In the frame rotating with the drive, a resonant drive is the Hamiltonian (Ω/2)(cos φ X + sin φ Y): a rotation about an axis in the equator.', rests: <>The rotating-wave approximation drops terms at 2ω<sub>d</sub>. Starting in |0⟩, P1 = sin²(Ωt/2); f = Ω/2π = 25 MHz gives a π pulse in 20 ns (Fig. 1).</> },
  { claim: 'A detuned drive oscillates faster and never fully inverts.', rests: 'Generalised Rabi frequency √(Ω² + Δ²), top Ω²/(Ω² + Δ²): 26.9 MHz and 0.862 at 25 and 10 MHz (Fig. 2).' },
  { claim: 'The rotation angle is the pulse area, θ = ∫Ω(t) dt, whatever the shape.', rests: 'A 20 ns Gaussian has area 10.70 ns per unit peak, so its π pulse peaks at 46.7 MHz. At 10 ns its spectral weight 250 MHz from the carrier is 18 times below that of a square pulse (Fig. 3).' },
  { claim: 'Calibration measures what the model cannot know: the frequency by Ramsey, the amplitude by a Rabi sweep.', rests: 'A 0.5 MHz detuning gives a 2 µs fringe; the fits recover 0.500 MHz and 46.68 MHz from 400 shots a point (Fig. 4).' },
  { claim: 'A transmon has a third level α away, and a short pulse reaches it.', rests: 'At 20 ns and α = −250 MHz a square π pulse leaks 0.49%, the Gaussian 2.7 × 10⁻⁵ (Fig. 5).' },
  { claim: 'DRAG adds Q = β I′(t)/α on the other phase. β = −1 cancels leakage to first order; β = −1/2 cancels the phase error, which dominates.', rests: 'At 20 ns, Gaussian to Gaussian with β = −1/2: error 4.34 × 10⁻³ to 1.88 × 10⁻⁵ (230 times), leakage 2.7 × 10⁻⁵ to 6.8 × 10⁻⁶ (4 times). Against a square pulse, shaping and DRAG together cut leakage 720 times (Fig. 6).' },
  { claim: 'A two-qubit gate is a cross-resonance drive, echoed; a Z gate is a change of frame.', rests: 'With illustrative error terms the echo lifts the fidelity to ZX90 from 0.856 to 0.99983 (Fig. 7).' },
]

export default function PulseLevelControlChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('pulse_level_control', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="pulse_level_control"
        title="Pulses and DRAG"
        lede="A transpiler hands the machine a list of native gates. The machine turns each one into a shaped microwave pulse of a few tens of nanoseconds. This chapter derives how a pulse rotates a qubit, how the rotation is calibrated, why a fast pulse leaks into a third level, and how the DRAG correction cancels most of the damage."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Write a driven qubit in the rotating frame and predict its Rabi oscillation.</li>
            <li>Compute the effect of detuning on the oscillation, and read a frequency from a Ramsey fringe.</li>
            <li>Set the amplitude of a shaped pulse from its area, and say why smooth envelopes are preferred.</li>
            <li>Estimate leakage to the third level of a transmon against gate time.</li>
            <li>Explain what the DRAG coefficient β cancels, and why the best β for a gate is not the best for leakage.</li>
            <li>Describe a cross-resonance gate, its echo, and the virtual Z gate.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-rotating-frame') && (
      <Part
        id="part-rotating-frame"
        index={1}
        eyebrow="The rotating frame"
        title="A resonant drive is a rotation about an axis in the equator"
        lede="Write the qubit and the drive as one Hamiltonian, then look at it from a frame that turns with the drive."
      >
        <Split>
        <Prose>
          <p>
            A Hamiltonian is the matrix that sets how a state changes in time:
            the state obeys i d|ψ⟩/dt = H|ψ⟩, with ħ = 1, so energies are
            written as angular frequencies. A qubit on its own, with
            transition frequency ω<sub>q</sub>, has
          </p>
          <MathText value="H_0 \;=\; -\tfrac{\omega_q}{2}\, Z" display />
          <p>
            Left alone, the state precesses about the Z axis of the Bloch
            sphere at ω<sub>q</sub>, about 5 GHz times 2π for a transmon. A microwave
            drive at frequency ω<sub>d</sub>, amplitude Ω and phase φ adds a term
            Ω cos(ω<sub>d</sub>t − φ) X. The X couples |0⟩ and |1⟩, so the drive can
            move population between them.
          </p>
          <p>
            Now change frame. Describe the state as seen by an observer who
            also turns about Z at ω<sub>d</sub>. In that frame the qubit's own term
            becomes −(ω<sub>q</sub> − ω<sub>d</sub>) Z/2, and the drive term splits into a slow
            part and a part that oscillates at 2ω<sub>d</sub>. The rotating-wave
            approximation keeps the slow part and drops the fast one. It is
            accurate when Ω is small next to ω<sub>d</sub>: tens of megahertz against
            gigahertz. What is left, with the detuning Δ = ω<sub>q</sub> − ω<sub>d</sub>, is
          </p>
          <MathText value="H \;=\; -\tfrac{\Delta}{2}\, Z \;+\; \tfrac{\Omega}{2}\,\big(\cos\varphi\, X + \sin\varphi\, Y\big)" display />
          <p>
            On resonance, Δ = 0, the Hamiltonian is a constant times one Pauli
            axis in the equator, so the state rotates about that axis at the
            rate Ω. Starting in |0⟩, the population of |1⟩ is
          </p>
          <MathText value="P_1(t) \;=\; \sin^2\!\big(\tfrac{\Omega t}{2}\big)" display />
          <p>
            This is Rabi oscillation, and Ω is the Rabi frequency. The angle
            turned is θ = Ωt. Written with the ordinary frequency f = Ω/2π this
            is θ = 2πft, the formula the <LessonLink id="cryogenics_and_control" /> lesson
            stated. The phase φ of the microwave chooses the axis: φ = 0 gives
            a rotation about X, φ = 90° a rotation about Y. That is how one
            drive line makes both kinds of gate.
          </p>
        </Prose>

        <Figure
          id="frame"
          label="Rabi oscillation on resonance"
          caption="Set the Rabi frequency f = Ω/2π and the time t. The curve is P1 = sin²(Ωt/2) and the dot is the value at t. At 25 MHz the curve first reaches 1 at 20 ns, a π pulse. The phase buttons move the rotation axis around the equator; P1 from |0⟩ does not change, because every equatorial axis tips |0⟩ towards |1⟩ at the same rate."
        >
          <PulseFrame />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Time a π and a π/2 pulse"
          question="A resonant drive has f = Ω/2π = 25 MHz. How long are an X gate (θ = π) and a √X gate (θ = π/2), and what is P1 after the second from |0⟩?"
          steps={[
            { do: 'Ω = 2π × 25 MHz = 0.157 rad/ns.', why: 'Convert the ordinary frequency to an angular one.' },
            { do: <>t<sub>π</sub> = π/Ω = 1/(2f) = 20 ns.</>, why: 'θ = Ωt = π.' },
            { do: <>t<sub>π/2</sub> = 10 ns.</>, why: 'Half the angle at the same rate.' },
            { do: 'P1 = sin²(π/4) = 0.5.', why: 'P1 = sin²(θ/2).' },
          ]}
          answer={<p>20 ns for X and 10 ns for √X, which leaves |0⟩ as an equal superposition with P1 = 0.5. A π pulse takes 500 ns divided by f in MHz.</p>}
        />

        <Rail>
          <Takeaway>
            In the frame of the drive, after the rotating-wave approximation,
            H = −ΔZ/2 + (Ω/2)(cos φ X + sin φ Y). On resonance the qubit rotates
            at Ω about the axis set by φ, and θ = Ωt.
          </Takeaway>
          <Trap
            claim="The drive's phase is a detail; only its amplitude and duration matter."
            truth="The phase picks the rotation axis. A pulse at φ = 90° is a Y rotation, not an X rotation, and a phase error in the electronics is a gate error."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A drive at f = 10 MHz runs for 75 ns on resonance. What angle has the qubit turned, and what is P1 from |0⟩?"
          answer="θ = 2π × 10 MHz × 75 ns = 1.5π, which is 270°. P1 = sin²(135°) = 0.5. The state passed through |1⟩ at 50 ns and is on its way back."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-detuning') && (
      <Part
        id="part-detuning"
        index={2}
        eyebrow="Detuning"
        title="A drive off resonance tilts the axis and never fully inverts"
        lede="When the drive frequency misses the qubit by Δ, the Z term stays in the Hamiltonian and the rotation axis leaves the equator."
      >
        <Split>
        <Prose>
          <p>
            With Δ ≠ 0 the Hamiltonian has a Z part, −Δ/2, and an equatorial
            part, Ω/2. Together they are a single rotation about a tilted axis,
            at the combined rate
          </p>
          <MathText value="W \;=\; \sqrt{\Omega^2 + \Delta^2}" display />
          <p>
            called the generalised Rabi frequency. The state circles that
            tilted axis. A circle about a tilted axis cannot reach the south
            pole, so the population of |1⟩ tops out below 1. Solving the
            two-level problem gives the Rabi formula:
          </p>
          <MathText value="P_1(t) \;=\; \frac{\Omega^2}{\Omega^2 + \Delta^2}\,\sin^2\!\big(\tfrac{W t}{2}\big)" display />
          <p>
            Two things change at once. The oscillation is faster, W instead of
            Ω. Its height falls to Ω²/(Ω² + Δ²). When Δ equals Ω the top is one
            half.
          </p>
          <p>
            This is how the qubit frequency is first found. Fix a pulse that
            would be a π pulse on resonance and sweep the drive frequency. P1
            after the pulse peaks where Δ = 0, and the width of the peak is set
            by Ω (Fig. 2, right). A weaker, longer pulse gives a narrower peak
            and a finer frequency estimate. Part 04 shows the sharper method
            that follows it.
          </p>
        </Prose>

        <Figure
          id="detuning"
          label="Detuning shrinks and speeds the oscillation"
          caption="The drive is fixed at 25 MHz. Drag the detuning. Left: P1 against time, with resonance dashed and the top Ω²/(Ω² + Δ²) dotted. The oscillation speeds up and stops short of 1. Right: P1 after the 20 ns π pulse against detuning, the peak a frequency sweep looks for; at 25 MHz detuning it has fallen well below one half."
        >
          <PulseDetuning />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A drive 10 MHz off"
          question="The drive has f = 25 MHz but misses the qubit by Δ/2π = 10 MHz. Find the generalised Rabi frequency, the highest P1 and P1 after the 20 ns pulse meant as a π pulse."
          steps={[
            { do: 'W/2π = √(25² + 10²) = 26.9 MHz.', why: 'The two rates add as the sides of a right triangle.' },
            { do: 'Top = 25²/(25² + 10²) = 625/725 = 0.862.', why: 'Ω²/(Ω² + Δ²).' },
            { do: 'P1(20 ns) = 0.862 × sin²(π × 26.9 MHz × 20 ns) = 0.850.', why: 'Wt/2 = π × (W/2π) × t, with W/2π = 26.9 MHz.' },
          ]}
          answer={<p>The pulse turns at 26.9 MHz and can never pass P1 = 0.862; after 20 ns it reaches 0.850. A 10 MHz frequency error spoils an X gate by fifteen percent, so the frequency must be known far better than this.</p>}
        />

        <Rail>
          <Takeaway>
            Detuned by Δ, the qubit rotates at √(Ω² + Δ²) about a tilted axis and
            reaches at most P1 = Ω²/(Ω² + Δ²).
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="How large must the detuning be, compared with Ω, for the largest P1 to fall to one half?"
          answer="Ω²/(Ω² + Δ²) = 1/2 when Δ = Ω. A 25 MHz drive that misses by 25 MHz never moves more than half the population."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-envelopes') && (
      <Part
        id="part-envelopes"
        index={3}
        eyebrow="Envelopes"
        title="The angle is the area under the envelope"
        lede="A real pulse switches on and off. Its amplitude follows a shape in time, the envelope, and the rotation depends only on the area under it."
      >
        <Split>
        <Prose>
          <p>
            Let the amplitude vary in time, Ω(t), with the phase φ held fixed.
            On resonance the Hamiltonian at every moment points along the same
            axis, so the small rotations simply add. The total angle is the
            area of the envelope:
          </p>
          <MathText value="\theta \;=\; \int_0^{t_g} \Omega(t)\, dt" display />
          <p>
            where t<sub>g</sub> is the gate time. A square pulse of height Ω has area
            Ωt<sub>g</sub>, which is the θ = Ωt of part 01. Any other shape with the
            same area gives the same rotation, as long as only two levels are
            involved.
          </p>
          <p>
            The envelope used here, and in the research studio that shares its
            code, is a Gaussian of width σ = t<sub>g</sub>/4, centred in the pulse, with
            its value at the two ends subtracted so that it starts and ends at
            exactly zero. That subtraction is called lifting, and it stops the
            pulse from switching on with a jump. For a 20 ns pulse the area per
            unit peak is 10.70 ns, about half the length, so a Gaussian π pulse
            needs a peak almost twice the square one's.
          </p>
          <p>
            Why bother? Shape decides spectrum. A pulse is made of the
            frequencies in its Fourier transform, and a sharp edge needs many
            far from the carrier. The Gaussian's spectrum falls off much faster.
            Part 05 shows why the frequency 250 MHz away from the carrier
            matters: it is where the transmon's next transition sits.
          </p>
        </Prose>

        <Figure
          id="envelope"
          label="Same area, different spectrum"
          caption={<>Set the pulse length. Top: a square and a lifted Gaussian π pulse of that length; the Gaussian's peak is higher so that the two areas agree. Bottom: how much of each pulse sits at a given offset from the carrier, on a log scale, with 250 MHz marked. At 10 ns the square keeps 0.127 of its weight there and the Gaussian 0.0070, 18 times less. The square's spectrum has zeros at multiples of 1/t<sub>g</sub>, but between them it stays high.</>}
        >
          <PulseEnvelope />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Size a Gaussian π pulse"
          question="A lifted Gaussian of length 20 ns has area 10.70 ns per unit peak. What peak Rabi frequency makes it a π pulse, and how does that compare with a square pulse of the same length?"
          steps={[
            { do: <>Need Ω<sub>peak</sub> × 10.70 ns = π.</>, why: 'θ = area.' },
            { do: <>Ω<sub>peak</sub> = π/10.70 ns = 0.293 rad/ns, so f<sub>peak</sub> = 46.7 MHz.</>, why: 'Divide by 2π for the ordinary frequency.' },
            { do: 'A square 20 ns π pulse needs 25 MHz.', why: 'Area 20 ns.' },
          ]}
          answer={<p>The Gaussian peaks at 46.7 MHz, 1.87 times the square pulse's 25 MHz. A smooth pulse of the same length costs more peak power, and buys a narrower spectrum.</p>}
        />

        <Rail>
          <Takeaway>
            θ = ∫Ω(t) dt. A shaped pulse needs a higher peak for the same area,
            and in return has far less weight far from the carrier.
          </Takeaway>
          <Trap
            claim="A shorter pulse at the same peak amplitude is the same gate, only faster."
            truth="Shortening a pulse at fixed peak shrinks its area, so it is a smaller rotation. To keep the gate, the peak must rise as the length falls, and the spectrum widens."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A 40 ns lifted Gaussian has twice the area per unit peak of the 20 ns one. What peak makes it a π pulse?"
          answer="Half the 20 ns value: 46.7/2 = 23.4 MHz. The shape scales with length, so the area per unit peak doubles and the peak halves."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-calibration') && (
      <Part
        id="part-calibration"
        index={4}
        eyebrow="Calibration"
        title="Find the frequency with Ramsey, then the amplitude with a Rabi sweep"
        lede="The formulas need Δ and Ω, and neither is known to the precision a gate needs until it is measured on the device."
      >
        <Split>
        <Prose>
          <p>
            The Rabi amplitude sweep finds the amplitude. Fix the envelope and
            its length, step the peak amplitude, and measure P1 after each
            pulse, a few hundred shots a point. On resonance P1 rises as
            sin²(θ/2), so the first maximum is the π amplitude. Fitting the
            whole curve, rather than picking the highest point, uses every
            shot and averages out the noise.
          </p>
          <p>
            The Ramsey experiment finds the frequency much more precisely than
            the sweep of part 02. Apply a π/2 pulse, wait a time τ with the
            drive off, apply a second π/2 pulse, and measure. During the wait
            the state sits on the equator and turns about Z at the detuning Δ.
            The second pulse turns that phase into population:
          </p>
          <MathText value="P_1(\tau) \;=\; \tfrac{1}{2}\big(1 + \cos \Delta\tau\big)" display />
          <p>
            for ideal short pulses. The fringes oscillate at exactly the
            detuning, so their period is 1/(Δ/2π). The wait can be microseconds
            long, so a fraction of a megahertz shows as a full fringe. In
            practice the fringe also decays, at a rate set by the dephasing time
            T2*, and the drive is set a known amount off on purpose, because
            the fringe alone cannot tell +Δ from −Δ.
          </p>
          <p>
            The order matters. A frequency estimate from spectroscopy comes
            first; then a rough Rabi sweep, so the π/2 pulses of Ramsey are
            good enough; then Ramsey, to fix the frequency; then a fine Rabi
            sweep at the corrected frequency; then DRAG, part 06. Each step
            assumes the ones before it.
          </p>
        </Prose>

        <Figure
          id="calibration"
          label="Two calibrations, fitted"
          caption={<>Simulated data, 400 shots a point, with the fit drawn through it. Rabi: a 20 ns Gaussian on a three-level transmon, peak amplitude a on the axis; the fit sin²(πa/2a<sub>π</sub>) gives the π amplitude a<sub>π</sub> = 46.68 MHz against a true 46.69. Ramsey: drag the detuning; the fringes keep their shape and change their period, 2 µs at 0.5 MHz, and the fit reads the detuning back. New shots redraws the noise and moves the fits only slightly.</>}
        >
          <PulseCalibration />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Read a Ramsey fringe"
          question="A Ramsey experiment with the drive 0.5 MHz below the qubit is run to τ = 4 µs. What is the fringe period, and what are P1 at τ = 0.5 µs and 1 µs?"
          steps={[
            { do: 'Period = 1/0.5 MHz = 2 µs.', why: 'The fringe oscillates at the detuning.' },
            { do: 'At 0.5 µs, Δτ = 2π × 0.5 × 0.5 = π/2, so P1 = (1 + 0)/2 = 0.5.', why: 'A quarter period.' },
            { do: 'At 1 µs, Δτ = π, so P1 = (1 − 1)/2 = 0.', why: 'Half a period.' },
          ]}
          answer={<p>Two fringes fit in 4 µs. A fit to 41 points of 400 shots recovers 0.500 MHz; a frequency error of a few kilohertz would show as a drift of the late fringes.</p>}
        />

        <Rail>
          <Takeaway>
            Rabi sweep: P1 against amplitude, fit sin², read the π amplitude.
            Ramsey: π/2, wait τ, π/2; the fringe period is one over the
            detuning.
          </Takeaway>
          <RealWorld title="Calibrations drift">
            A device recalibrates its single-qubit pulses every day or more
            often, because the qubit frequency and the line's attenuation drift.
            The calibration data that <LessonLink id="running_on_hardware" /> reads
            from a backend are the results of loops like these.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Why must the Rabi sweep be repeated after the Ramsey experiment corrects the frequency?"
          answer="The first sweep was taken slightly off resonance, where the oscillation is faster and lower. Its π amplitude is therefore a little wrong. At the corrected frequency the sweep gives the true value."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-third-level') && (
      <Part
        id="part-third-level"
        index={5}
        eyebrow="The third level"
        title="A transmon is a ladder, and a fast pulse climbs past the qubit"
        lede="The qubit is the bottom two levels of an oscillator whose rungs are almost evenly spaced."
      >
        <Split>
        <Prose>
          <p>
            A transmon is a weakly anharmonic oscillator. Its levels |0⟩, |1⟩,
            |2⟩, ... are spaced almost evenly: the 1 to 2 transition sits below
            the 0 to 1 transition by the anharmonicity α, about −200 to −340 MHz
            on current devices, against a qubit frequency near 5 GHz. The{' '}
            <LessonLink id="superconducting_chip" /> lesson derives α from the
            circuit. Population that reaches |2⟩ has left the qubit. That is
            called leakage, and the gate that caused it cannot be undone by
            later qubit gates.
          </p>
          <p>
            In the frame of the drive the third level adds one line to the
            Hamiltonian: |2⟩ has energy 2Δ + α, and the drive couples |1⟩ to
            |2⟩ as well as |0⟩ to |1⟩. The second coupling is √2 times
            stronger, because the oscillator's raising operator has matrix
            element √2 between |1⟩ and |2⟩. So a pulse on resonance with the
            qubit drives the 1 to 2 transition harder, but α away from its
            resonance.
          </p>
          <p>
            Part 02 says what an off-resonant drive does: little, if α is large
            next to the drive. Part 03 says a short pulse contains frequencies
            far from the carrier. Put together, leakage grows as the pulse gets
            shorter and as |α| gets smaller. The cryogenics lesson's rule of
            thumb, leakage of order (Ω/α)², is the off-resonant formula with
            Δ = α. The three-level propagator gives the actual value.
          </p>
        </Prose>

        <Figure
          id="ladder"
          label="Leakage against gate time"
          caption="Left: three levels; the drive couples 0 to 1 at Ω and 1 to 2 at √2 Ω, and the second transition is α away from the drive. Right: leakage of a π pulse, averaged over the inputs |0⟩ and |1⟩, against gate time, computed with the three-level propagator. The square pulse sits far above the Gaussian at every length. Choose α: a larger |α| moves both curves down."
        >
          <PulseLadder />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Check the rule of thumb"
          question="The cryogenics lesson priced a 20 ns square π pulse (25 MHz) at α = −250 MHz as (Ω/α)² = 1% leakage. What does the three-level propagator give, and what does a Gaussian of the same length give?"
          steps={[
            { do: 'Square, 25 MHz, 20 ns: leakage 4.88 × 10⁻³, about 0.49%.', why: 'The propagator, averaged over |0⟩ and |1⟩.' },
            { do: 'Gaussian, 46.7 MHz peak, 20 ns: leakage 2.7 × 10⁻⁵.', why: 'Same area, narrower spectrum.' },
            { do: 'At α = −200 MHz the Gaussian leaks 6.8 × 10⁻⁵; at −340 MHz, 8.6 × 10⁻⁶.', why: 'A larger |α| puts the transition further from the drive.' },
          ]}
          answer={<p>The rule of thumb is right to a factor of two for a square pulse: 0.49% against 1%. Shaping alone cuts the leakage about 180-fold at the same gate time, before any correction.</p>}
        />

        <Rail>
          <Takeaway>
            The 1 to 2 transition is α away and √2 times more strongly driven.
            Leakage falls steeply with gate time and with |α|, and a Gaussian
            leaks far less than a square pulse of the same length.
          </Takeaway>
          <Trap
            claim="Leakage is a small population in |2⟩, so it behaves like any other small error."
            truth="A leaked qubit is outside the space every later gate and every error-correcting code assumes. It can spread errors to neighbours until it decays, which is why leakage is tracked separately from the gate error."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Why can a transmon not simply be driven twice as hard to make gates twice as fast?"
          answer="Halving the gate time doubles the drive and widens the spectrum, and both bring more weight to the 1 to 2 transition. In Fig. 5 the Gaussian's leakage rises from 2.7 × 10⁻⁵ at 20 ns to 3.1 × 10⁻⁴ at 10 ns, more than tenfold."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-drag') && (
      <Part
        id="part-drag"
        index={6}
        eyebrow="DRAG"
        title="A derivative on the other phase cancels the third level to first order"
        lede="Motzoi, Gambetta, Rebentrost and Wilhelm (2009) added one term to the pulse: Derivative Removal by Adiabatic Gate, DRAG."
      >
        <Split>
        <Prose>
          <p>
            Call the main envelope I(t), the in-phase part, along X. DRAG adds
            a second envelope Q(t) on the other phase, along Y, proportional to
            the time derivative of the first:
          </p>
          <MathText value="Q(t) \;=\; \beta\, \frac{I'(t)}{\alpha}" display />
          <p>
            Here β is a pure number and α the anharmonicity. Dividing by α is
            what makes β a pure number: the same β means the same correction on
            a device with a different α. Q integrates to zero, because I starts
            and ends at zero, so it adds no rotation of its own about Y.
          </p>
          <p>
            Leakage first. To first order, the amplitude that reaches |2⟩ from
            |1⟩ is proportional to the drive's spectrum at the 1 to 2
            transition, ∫(I + iQ) e<sup>iαt</sup> dt. Integrating the
            derivative by parts turns the iQ term into β times the I term, so
            the integral is (1 + β) times the plain pulse's. At β = −1 the drive has a zero exactly on that
            transition, and leakage vanishes to first order.
          </p>
          <p>
            The phase error second. Even with no population left in |2⟩, the
            nearby level pushes |1⟩ during the pulse (a light shift of order
            Ω²/α), so the qubit picks up an unwanted Z rotation. Motzoi and
            co-authors' first-order pulse is a quadrature
            −I′(t)/(2α), which is β = −1/2 in this chapter's convention,
            together with a small shift of the drive frequency. Gambetta,
            Motzoi, Merkel and Wilhelm (2011) showed that with one quadrature
            coefficient the two errors want different values: β = −1/2
            cancels the phase error to first order and β = −1 cancels the
            leakage. The figures here keep the drive frequency fixed and leave
            the shift out.
          </p>
          <p>
            Which matters more? Fig. 6 answers with the propagator. For a
            Gaussian at 20 ns, the gate error is mostly phase error, so the gate
            is best near β = −1/2, while leakage is least at β = −1.
          </p>
        </Prose>

        <Figure
          id="drag"
          label="Error and leakage against β"
          caption="A Gaussian π pulse at α = −250 MHz. Solid: the gate error, one minus the average gate fidelity after the best virtual Z corrections. Dashed: leakage. Drag β. At 20 ns the error falls from 4.3 × 10⁻³ at β = 0 to 1.9 × 10⁻⁵ near β = −1/2; the leakage falls to about 10⁻¹⁰ at β = −1, where the error is as bad as with no DRAG. At 10 ns both minima move slightly."
        >
          <PulseDrag />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="How much DRAG buys, measured"
          question="The cryogenics lesson said DRAG cuts leakage about a hundredfold. For a 20 ns π pulse at α = −250 MHz, compare a square pulse, a Gaussian, and a Gaussian with β = −1/2."
          steps={[
            { do: 'Gaussian, β = 0: error 4.34 × 10⁻³, leakage 2.75 × 10⁻⁵.', why: 'Part 05.' },
            { do: 'β = −1/2: error 1.88 × 10⁻⁵, leakage 6.79 × 10⁻⁶.', why: 'The propagator.' },
            { do: 'Error falls 230-fold, leakage 4-fold. The best β for the error is −0.497, next to −1/2.', why: 'The phase error dominates.' },
            { do: 'Against the square pulse (leakage 4.88 × 10⁻³, error 6.52 × 10⁻³): leakage falls 720-fold and error 346-fold.', why: 'Shaping and DRAG together. Shaping alone gave 180-fold in leakage.' },
          ]}
          answer={<p>Against a square pulse, shaping and DRAG together cut the leakage 720-fold: 180-fold from the shaping, then a further fourfold from DRAG. DRAG at β = −1/2 cuts a Gaussian's gate error 230-fold but its leakage only fourfold, because it is tuned to the phase error. So a hundredfold is the right order only for shaping and DRAG together, and the factor depends on gate time: at 10 ns it is about 190-fold.</p>}
        />

        <Rail>
          <Takeaway>
            DRAG adds Q = β I′/α on the other phase. β = −1 puts a spectral zero
            on the 1 to 2 transition; β = −1/2 cancels the phase error, which
            dominates the gate error, and is the choice for fidelity.
          </Takeaway>
          <RealWorld title="On hardware">
            β is calibrated like the amplitude, by sequences whose outcome
            depends on the phase error, and IBM's backends use DRAG-shaped
            single-qubit pulses. The research studio <Link to="/projects/pulse-level-drag-control" className="lesson-link">DRAG pulse control</Link> runs
            randomized benchmarking on these pulses.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="The quadrature Q is proportional to I′. Why does adding it not change the rotation angle about Y?"
          answer="The angle from Q is ∫Q dt = (β/α)∫I′ dt = (β/α)(I(tg) − I(0)) = 0, because the lifted envelope starts and ends at zero. Q changes the path, not the net Y rotation."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-cross-resonance') && (
      <Part
        id="part-cross-resonance"
        index={7}
        eyebrow="Two qubits"
        title="Cross-resonance makes a ZX rotation, and an echo cleans it"
        lede="Fixed-frequency transmons are coupled through a small capacitance. Driving one at the other's frequency produces an entangling interaction."
      >
        <Split>
        <Prose>
          <p>
            Take two coupled qubits with different frequencies. Drive the first,
            the control, at the frequency of the second, the target. Because of
            the coupling, the target feels a drive whose strength depends on
            the state of the control. In the frame of the drive the leading term
            is ZX: a rotation of the target about X whose direction is set by
            the control's Z. This is the cross-resonance interaction, proposed by
            Rigetti and Devoret (2010) and demonstrated by Chow and co-authors
            (2011).
          </p>
          <p>
            A ZX rotation by π/2, exp(−iπ/4 ZX), equals a CNOT up to
            single-qubit gates, so it is a complete entangling gate. The drive
            also produces unwanted terms: IX (the target turns regardless of the
            control), ZI (a light shift of the control) and a static ZZ from
            the coupling itself.
          </p>
          <p>
            The echo removes most of them. Run half the pulse, flip the control
            with an X, run the second half with the drive's sign reversed, and
            flip the control back. Reversing the drive reverses ZX and IX. The X
            on the control reverses every term with Z on the control. ZX is
            reversed twice and keeps its sign; IX, ZI and ZZ are reversed once
            and cancel between the halves, to first order. IBM's ECR gate is
            this sequence.
          </p>
          <p>
            Z rotations need no pulse at all. Z(θ) followed by a pulse at phase
            φ is the same as a pulse at phase φ − θ followed by Z(θ). So a Z gate
            is implemented by subtracting θ from the phase of every later pulse on that
            qubit, a change of frame in the control software. A final Z before a
            measurement in the Z basis changes nothing. This virtual Z takes no
            time and has no error.
          </p>
        </Prose>

        <Figure
          id="crossres"
          label="The echo cancels the unwanted terms"
          caption="The echoed sequence on the control line: CR+, X, CR−, X. The rates are illustrative, not a device's: ZX 2 MHz, so 125 ns in all, and ZZ 0.1 MHz; drag the IX and ZI rates. The plain pulse loses fidelity quickly as IX grows. The echoed one stays above 0.9998, because what remains is second order."
        >
          <PulseCrossRes />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="One echo, computed"
          question="A cross-resonance drive has ZX 2 MHz, IX 1 MHz, ZI 0.5 MHz and ZZ 0.1 MHz (illustrative rates, each the coefficient of Pauli/2). Compare the plain and echoed gates against exp(−iπ/4 ZX)."
          steps={[
            { do: 'Gate time: ZX angle (2π × 2 MHz/2) t = π/4 gives t = 125 ns.', why: 'The ZX term alone sets the time.' },
            { do: 'Plain 125 ns pulse: average gate fidelity 0.856.', why: 'IX and ZI act for the whole time.' },
            { do: 'Echoed, two halves of 62.5 ns: fidelity 0.99983.', why: 'IX, ZI and ZZ cancel between the halves to first order.' },
          ]}
          answer={<p>The echo lifts the fidelity from 0.856 to 0.99983 with these rates. Doubling IX to 2 MHz drops the plain gate to 0.584 and leaves the echoed one at 0.99983.</p>}
        />

        <Rail>
          <Takeaway>
            Cross-resonance gives ZX; the echo (CR+, X, CR−, X) keeps ZX and
            cancels IX, ZI and ZZ to first order. Z gates are virtual: a phase
            shift of later pulses.
          </Takeaway>
          <Trap
            claim="A Z gate on hardware is a pulse like any other, so circuits should minimise Z gates."
            truth="On superconducting devices Z rotations are frame changes with zero duration and zero error. The transpiler of the transpilation lesson counts the pulsed gates, SX, X and the two-qubit gate, not the RZ."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="In the echo, why does ZX survive while IX cancels?"
          answer="Reversing the drive flips both. The X on the control flips only terms with Z on the control, so it flips ZX back and leaves IX flipped. Over the two halves ZX adds and IX subtracts."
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
        lede="Seven claims, each next to the formula or the figure that supports it."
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
            A gate is a calibrated pulse: area sets the angle, phase sets the
            axis, shape sets the leakage, DRAG removes the phase error, and two
            qubits are joined by an echoed cross-resonance drive.
          </Takeaway>

          <SelfCheck
            question="Put the calibration of a new single-qubit gate in order: DRAG β, fine Rabi sweep, Ramsey, rough Rabi sweep, spectroscopy."
            answer="Spectroscopy, rough Rabi sweep, Ramsey, fine Rabi sweep, DRAG β. Each step needs the ones before it: Ramsey needs working π/2 pulses, and β is tuned on a pulse whose frequency and amplitude are already right."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The lab below puts every knob of this chapter on one pulse: envelope, amplitude, length, detuning, β and α, with the three-level populations as they evolve. The next lesson, <LessonLink id="benchmarking" />, measures how good such gates are once they are strung together. The course capstone, the <Link to="/projects/transpile-and-run-on-ibm" className="lesson-link">transpile and run project</Link>, sends a circuit made of them to a real device.</>}
        settled={[
          'Write a driven qubit in the rotating frame and predict its Rabi oscillation.',
          'Compute the effect of detuning, and read a frequency from a Ramsey fringe.',
          'Set a shaped pulse\'s amplitude from its area.',
          'Estimate leakage against gate time, and say what DRAG\'s β cancels.',
          'Describe an echoed cross-resonance gate and the virtual Z.',
        ]}
        deferred={[
          'Randomized benchmarking of these pulses is the subject of the benchmarking lesson; the research studio runs it on DRAG pulses with decoherence.',
          'Optimal control (GRAPE and its relatives) shapes a pulse freely rather than within one coefficient; it is the research-grade version of part 06.',
          'Decoherence during the pulse (T1 and T2) and the classical crosstalk between drive lines are left out of every figure here.',
        ]}>
        <SeeIn3D lesson="pulse_level_control" />
      </ChapterExit>
      )}
    </ChapterRoot>
  )
}

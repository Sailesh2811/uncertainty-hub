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
import FieldNvSensitivity from './figures/FieldNvSensitivity.jsx'
import FieldRivals from './figures/FieldRivals.jsx'
import FieldClockLoop from './figures/FieldClockLoop.jsx'
import FieldAllan from './figures/FieldAllan.jsx'
import FieldInterferometer from './figures/FieldInterferometer.jsx'
import FieldGravimeter from './figures/FieldGravimeter.jsx'
import FieldWins from './figures/FieldWins.jsx'
import './chapters.css'

/**
 * Sensors in the Field, the last chapter of QTM 08 Introduction to Quantum
 * Sensing.
 *
 * The course built Ramsey and echo sequences, the standard quantum limit and
 * entangled probes. This chapter takes three working instruments and puts
 * numbers on each: the NV magnetometer, the atomic clock and the atom
 * gravimeter. ODMR and the CW sensitivity belong to the diamond chapter and
 * are only quoted here, from the same nvMath.js.
 *
 *  - 01 NV by Ramsey (DC) and echo (AC), against the CW figure.
 *  - 02 ensembles gain √n; NV against SQUID and SERF, as ranges.
 *  - 03 a clock is an oscillator locked to a Ramsey fringe; projection noise.
 *  - 04 the Allan deviation, computed from simulated records.
 *  - 05 the light-pulse atom interferometer, φ = k_eff g T².
 *  - 06 gravimeter sensitivity per shot and after an hour.
 *  - 07 where quantum sensors win today and where they do not.
 *  - 08 the chapter on one page.
 *
 * Every number comes from lib/quantum/fieldSensors.js, and the chapter test
 * pins each worked example against it.
 */

// Subscripted symbols used in props and table cells, where text is not typeset.
const Keff = () => <>k<sub>eff</sub></>
const Tc = () => <>T<sub>c</sub></>
const Sy = () => <>σ<sub>y</sub></>

const FIGURES = ['nv', 'rivals', 'clock', 'allan', 'interferometer', 'gravimeter', 'wins']

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="ramsey_interferometry" /> (Ramsey, echo, sensitivity in T/√Hz) and <LessonLink id="quantum_limits" /> (projection noise and the standard quantum limit).</> },
  { k: 'Figures', v: '7, six of them computed live from the formulas they illustrate' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: <>A single NV read by Ramsey has η = e<sup>τ/T2*</sup> / (γ C √τ), best at τ = T2*/2.</>, rests: 'Phase γBτ per shot, read to 1/C; 1/τ shots a second. Natural diamond with C = 0.03 gives 312 nT/√Hz, close to the 376 nT/√Hz of CW ODMR (Fig. 1).' },
  { claim: 'An echo trades DC for AC sensitivity and a much longer coherence time.', rests: 'T2 = 60 µs instead of T2* = 2 µs, with a π/2 penalty: 89.5 nT/√Hz at 30 µs (Fig. 1).' },
  { claim: 'n independent NVs improve η by √n; the NV wins on resolution and temperature, not raw sensitivity.', rests: 'Averaging n readings. SQUIDs and SERF magnetometers reach femtotesla but need cold or a heated cell at near zero field (Fig. 2).' },
  { claim: 'An atomic clock steers an oscillator to the centre of a Ramsey fringe.', rests: <>The error signal is the difference of P at δ ± 1/(4T). Projection noise gives <Sy /> = 1/(2πν₀CT√N) × √(<Tc />/τ) (Fig. 3).</> },
  { claim: 'Optical clocks beat microwave clocks because ν₀ is about 46,700 times higher.', rests: 'The fringe width 1/(2T) is the same; divided by ν₀ it is not. At the projection noise limit after 1 s, with C = 1 and T = 0.5 s: 4.24 × 10⁻¹⁴ for a caesium fountain (10⁶ atoms, 1.5 s cycle) against 2.35 × 10⁻¹⁷ for strontium (10³ atoms, 1 s cycle).' },
  { claim: 'The Allan deviation tells which noise limits a clock at each averaging time.', rests: <><Sy />² = ½⟨(ȳ<sub>k+1</sub> − ȳ<sub>k</sub>)²⟩. White: τ<sup>−½</sup>; flicker: flat; random walk: τ<sup>+½</sup> (Fig. 4).</> },
  { claim: <>An atom interferometer measures g through φ = <Keff /> g T².</>, rests: 'Rubidium with T = 0.1 s gives 1.611 × 10⁵ rad per m/s² (Fig. 5).' },
  { claim: <>At the shot noise limit, δg = 1/(C √N <Keff /> T²) per shot.</>, rests: 'C = 0.5, N = 10⁶, T = 0.1 s: 1.24 µGal per shot, 0.021 µGal after an hour (Fig. 6).' },
  { claim: 'These sensors use quantum states of independent particles, mostly without entanglement.', rests: 'Their limit is the standard quantum limit 1/√N; entanglement is the route below it (Fig. 7).' },
]

export default function SensorsInTheFieldChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('sensors_in_the_field', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="sensors_in_the_field"
        title="Sensors in the Field"
        lede="Ramsey sequences, echoes and the standard quantum limit are not only laboratory ideas. They are how a diamond measures a magnetic field, how a clock keeps the second, and how falling atoms weigh the Earth. This chapter puts numbers on all three."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Compute the Ramsey and echo sensitivity of an NV magnetometer and compare it with CW ODMR.</li>
            <li>Say what an ensemble gains, and where NV, SQUID and atomic magnetometers each fit.</li>
            <li>Explain how an atomic clock locks to atoms, and why optical clocks are more stable.</li>
            <li>Compute an Allan deviation and read the noise type off its slope.</li>
            <li>Compute the phase and sensitivity of a light-pulse atom gravimeter.</li>
            <li>Say where quantum sensors already win, and where they do not yet.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-nv-ramsey') && (
      <Part
        id="part-nv-ramsey"
        index={1}
        eyebrow="NV magnetometry"
        title="A diamond spin read by Ramsey and by echo"
        lede="The NV centre's ms = 0 and ms = +1 levels form a qubit whose frequency moves with the magnetic field. A Ramsey sequence turns that frequency shift into a phase."
      >
        <Split>
        <Prose>
          <p>
            The <LessonLink id="diamond_and_spin_qubits" /> lesson read a field
            off a continuous ODMR spectrum: sweep the microwave frequency, find
            the dip, and convert its position with the gyromagnetic ratio γ =
            28.02 GHz per tesla. This chapter keeps that diamond and changes the
            measurement. It uses the pulsed sequences of <LessonLink id="ramsey_interferometry" />.
          </p>
          <p>
            A Ramsey measurement on one NV works in four steps. A green laser
            pulse puts the spin in ms = 0. A microwave π/2 pulse makes an equal
            superposition of ms = 0 and ms = +1. The spin then waits for a time
            τ. During the wait a field B adds a phase φ = γBτ, where γ is now
            written in radians per second per tesla, 2π × 28.02 × 10⁹. A second
            π/2 pulse turns the phase into a population, and green light reads
            it.
          </p>
          <p>
            The readout is the weak step. Photon counting on one NV gives a few
            more photons from ms = 0 than from ms = +1, and most shots collect
            no photon at all. The effective readout contrast C summarises this:
            one shot resolves a phase of about 1/C. A typical value for a single
            NV is C ≈ 0.03, which means one shot is about thirty times noisier
            than a perfect projective measurement. How a detector turns that
            light into counts is the subject of{' '}
            <LessonLink id="quantum_photodetection" />.
          </p>
          <p>
            One shot then resolves a field of 1/(γCτ). In one second there are
            1/τ shots, and averaging divides by √(1/τ). The signal also fades
            as e<sup>−τ/T2*</sup>, where T2* is the dephasing time. Putting these
            together gives the sensitivity η, in tesla per root hertz:
          </p>
          <MathText value="\eta_{\text{Ramsey}} \;=\; \frac{e^{\tau/T_2^*}}{\gamma\, C\, \sqrt{\tau}}" display />
          <p>
            This is the photon shot noise model of Taylor and coauthors (2008)
            with simple exponential decay and with the time spent preparing and
            reading left out, so it is a best case. The 1/√τ factor rewards a
            long wait; the exponential punishes it. The product is smallest at
            τ = T2*/2.
          </p>
          <p>
            A Hahn echo adds a π pulse halfway through the wait. That cancels a
            constant field, so it cannot measure DC. It does measure a field
            that changes sign in step with the π pulse, an AC field at frequency
            1/τ. In return the decay time grows from T2* to T2, which the
            diamond chapter's model puts at 30 T2*. A sine field gathers only
            2/π of the phase a constant one would, so η picks up a factor π/2.
            Adding more π pulses (dynamical decoupling) stretches T2 further.
          </p>
        </Prose>

        <Figure
          id="nv"
          label="One NV, three ways to read a field"
          caption="The solid curve is the Ramsey sensitivity against the wait τ, the coloured dashed curve the echo sensitivity, and the flat grey dashed line the CW ODMR example of the diamond chapter (1 MHz, 30 percent, 10⁵ photons a second). Each pulsed curve falls as 1/√τ until decay takes over, so it has a lowest point at τ = T/2. Purify the carbon and both curves move down and right."
        >
          <FieldNvSensitivity />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Ramsey on natural diamond"
          question="One NV in natural diamond: T2* = 2 µs, effective contrast C = 0.03. Find the best Ramsey sensitivity and compare it with the CW figure."
          steps={[
            { do: 'Best wait: τ = T2*/2 = 1 µs.', why: 'Where the decay factor divided by √τ is smallest.' },
            { do: 'γ C √τ = 1.7605 × 10¹¹ × 0.03 × 10⁻³ = 5.28 × 10⁶.', why: 'γ in rad s⁻¹ T⁻¹, τ in seconds.' },
            { do: <>Without decay, 1/(5.28 × 10⁶) = 189 nT/√Hz. The decay factor e<sup>1/2</sup> = 1.65 makes it 312 nT/√Hz.</>, why: 'τ/T2* = ½.' },
            { do: 'CW ODMR, from the diamond chapter: 376 nT/√Hz.', why: 'η = Δν/((γ/2π) C √R), with linewidth Δν = 1 MHz, contrast 0.3 and R = 10⁵ photons a second.' },
          ]}
          answer={<p>Ramsey gives 312 nT/√Hz against 376 nT/√Hz for CW. For one NV in natural diamond the two methods are close; the pulsed method pulls ahead when T2* is long, and the echo when the field is AC. Purified diamond (T2* = 200 µs) gives 31.2 nT/√Hz by Ramsey.</p>}
        />

        <Rail>
          <Takeaway>
            η<sub>Ramsey</sub> = e<sup>τ/T2*</sup>/(γC√τ), best at τ = T2*/2. Natural diamond
            with C = 0.03 gives 312 nT/√Hz. An echo measures AC fields with
            T2 in place of T2* and a π/2 penalty: 89.5 nT/√Hz at τ = 30 µs.
          </Takeaway>

          <Trap
            claim="A longer wait always gives a better magnetometer, because the phase grows with τ."
            truth={<>The phase grows with τ, but the signal fades as e<sup>−τ/T2*</sup> and there are fewer shots per second. Past τ = T2*/2 the loss beats the gain.</>}
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Why can a Hahn echo not measure a constant field?"
          answer="The π pulse halfway through swaps the two levels, so the phase a constant field adds in the second half cancels the phase from the first half. Only a field that changes sign with the π pulse survives."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-ensembles') && (
      <Part
        id="part-ensembles"
        index={2}
        eyebrow="Ensembles and rivals"
        title="Many spins at once, and the magnetometers they compete with"
        lede="A diamond can hold billions of NV centres. Reading them together averages their noise, but the best magnetometers for weak fields are not diamonds."
      >
        <Split>
        <Prose>
          <p>
            An ensemble magnetometer reads n NV centres in the same laser spot.
            If each centre is an independent sensor, the ensemble averages n
            readings at once. The noise of an average of n independent readings
            falls as 1/√n, so to first order
          </p>
          <MathText value="\eta_n \;=\; \frac{\eta_1}{\sqrt n}" display />
          <p>
            This is the standard quantum limit of <LessonLink id="quantum_limits" />,
            applied to spins in a crystal. It is a first order estimate. Dense
            ensembles have shorter T2*, because the nitrogen that makes the
            centres is itself a spin bath, and the four possible NV orientations
            lower the contrast. Real devices give up part of the √n.
          </p>
          <p>
            The comparison with other magnetometers is best made in orders of
            magnitude, because the records move and depend on bandwidth and
            size. Typical sensitivities are:
          </p>
          <ul>
            <li>a single NV, about µT/√Hz to tens of nT/√Hz;</li>
            <li>NV ensembles, down to the pT/√Hz range in the best laboratory devices;</li>
            <li>SQUIDs (superconducting quantum interference devices), fT/√Hz, cooled to a few kelvin;</li>
            <li>spin-exchange-relaxation-free (SERF) atomic vapour magnetometers, below 1 fT/√Hz, first shown by Kominis, Kornack, Allred and Romalis in 2003.</li>
          </ul>
          <p>
            A SERF magnetometer is a heated glass cell of alkali vapour, run
            near zero field inside magnetic shielding. Its atoms collide so
            often that spin exchange stops dephasing them. It is among the most
            sensitive magnetometers built, but its sensing volume is millimetres
            to centimetres across.
          </p>
          <p>
            The NV wins elsewhere. It works at room temperature, in air and in
            liquids, and a single centre a few nanometres from a sample resolves
            fields on a nanometre scale. No SQUID or vapour cell gets that
            close.
          </p>
        </Prose>

        <Figure
          id="rivals"
          label="Where a diamond sits among magnetometers"
          caption="Each bar is the typical sensitivity range of one kind of magnetometer, with better to the right; they are orders of magnitude, not records. The vertical line is a natural diamond read by Ramsey at its best wait, 312 nT/√Hz for one NV, improved by √n for n NVs. Slide n up: even 10¹² NVs, at this first order estimate, reach only about 300 fT/√Hz, still well short of the SQUID range."
        >
          <FieldRivals />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="How many NVs for a picotesla"
          question="One NV gives 312 nT/√Hz. How much does an ensemble of 10⁶ NVs gain, and how many NVs would reach 1 pT/√Hz at the √n rate?"
          steps={[
            { do: '√(10⁶) = 1000, so η = 312 nT/√Hz / 1000 = 0.312 nT/√Hz = 312 pT/√Hz.', why: 'Divide the single NV figure by √n.' },
            { do: 'For 1 pT/√Hz the gain must be 312 × 10⁻⁹ / 10⁻¹² = 3.12 × 10⁵.', why: 'Ratio of the two sensitivities.' },
            { do: 'n = (3.12 × 10⁵)² = 9.7 × 10¹⁰.', why: 'The gain is √n.' },
          ]}
          answer={<p>10⁶ NVs gain a factor 1000. About 10¹¹ NVs would reach 1 pT/√Hz if each kept the single centre's T2* and contrast, which dense ensembles do not. That is why the best ensemble devices also use better readout and decoupling.</p>}
        />

        <Rail>
          <Takeaway>
            n independent NVs improve η by √n, to first order. SQUIDs (fT/√Hz,
            cryogenic) and SERF vapour cells (below fT/√Hz) are more
            sensitive. The NV's advantages are room temperature operation and
            nanometre spatial resolution.
          </Takeaway>

          <RealWorld title="Orders of magnitude, not records">
            The ranges here are typical values, to show which instrument sits
            where. Sensitivity always comes with a bandwidth, a sensing volume
            and an operating condition, and a fair comparison states all of
            them.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="An ensemble of 10⁴ NVs reads 100 times better than one NV. Is that a quantum advantage over 10⁴ classical sensors?"
          answer="No. A √n gain is what averaging any n independent sensors gives. It is the standard quantum limit. Beating √n needs correlations between the sensors, which is the subject of the entangled probes lesson."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-clocks') && (
      <Part
        id="part-clocks"
        index={3}
        eyebrow="Atomic clocks"
        title="A clock is an oscillator that atoms keep on frequency"
        lede="The ticking part of an atomic clock is an ordinary oscillator. The atoms only tell it, once a cycle, whether it is running fast or slow."
      >
        <Split>
        <Prose>
          <p>
            An atomic clock has two parts. The local oscillator is a microwave
            source or a laser; it produces the frequency that is counted. The
            atoms have a transition at a fixed frequency ν₀, the same for every
            atom of the species. Since 1967 the second has been defined by the
            caesium 133 hyperfine transition: exactly 9,192,631,770 periods of
            it make one second.
          </p>
          <p>
            Each cycle the clock runs a Ramsey sequence on a cloud of N atoms
            using the oscillator's frequency. If the oscillator is detuned from
            the atoms by δ, the probability of finding an atom excited is
          </p>
          <MathText value="P(\delta) \;=\; \tfrac12\big(1 + C\cos 2\pi\delta T\big)" display />
          <p>
            where T is the Ramsey free time and C the fringe contrast. At δ = 0
            the fringe is at its top, and there the slope is zero, so a small
            detuning cannot be seen. The clock therefore probes twice, at
            δ + 1/(4T) and δ − 1/(4T), where the slope is steepest. The
            difference of the two probabilities is the error signal: zero on
            the atomic line, and its sign says which way the oscillator has
            drifted. A feedback loop steers the oscillator by that amount.
          </p>
          <p>
            How well one cycle measures δ follows from <LessonLink id="quantum_limits" />.
            At the half fringe the slope is πCT per hertz. The projection noise
            of N atoms at P = ½ is 1/(2√N). One cycle therefore measures the
            frequency to 1/(2πCT√N). A run of length τ contains τ/T<sub>c</sub> cycles,
            where T<sub>c</sub> is the cycle time, including loading and readout. The
            fractional instability, written σ<sub>y</sub>, is
          </p>
          <MathText value="\sigma_y(\tau) \;=\; \frac{1}{2\pi\,\nu_0\, C\, T\sqrt N}\,\sqrt{\frac{T_c}{\tau}}" display />
          <p>
            This is the projection noise limit of a Ramsey clock. The review by
            Ludlow, Boyd, Ye, Peik and Schmidt (Rev. Mod. Phys., 2015) writes it
            in the same shape: the fractional linewidth Δν/ν₀, divided by
            √(Nτ/T<sub>c</sub>). The fringe width depends on T, not on the atom. So the larger ν₀ is, the smaller the fraction
            Δν/ν₀. A strontium optical clock runs at about 4.29 × 10¹⁴ Hz, about
            46,700 times the caesium frequency. That ratio is why optical
            clocks are more stable.
          </p>
        </Prose>

        <Figure
          id="clock"
          label="Locking an oscillator to a fringe"
          caption="The curve is the Ramsey fringe against the oscillator's detuning δ. The two dots are the probes at δ ± 1/(4T). Drag δ: at δ = 0 both probes read 0.5 and the error is zero; off the line one probe rises and the other falls, and the sign of the difference says which way to steer. Switch to strontium: the half width 1/(2T) in hertz is unchanged, and as a fraction of ν it is 46,700 times smaller."
        >
          <FieldClockLoop />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A caesium fountain and a strontium lattice clock"
          question={<>Find the projection noise limit at τ = 1 s for (a) caesium, N = 10⁶ atoms, T = 0.5 s, <Tc /> = 1.5 s, and (b) strontium, N = 1000, T = 0.5 s, <Tc /> = 1 s. Take C = 1 and an ideal oscillator.</>}
          steps={[
            { do: 'Caesium: 2π × 9.19 × 10⁹ × 0.5 × √(10⁶) = 2.89 × 10¹³, so one cycle gives 3.46 × 10⁻¹⁴.', why: 'The denominator 2πν₀CT√N.' },
            { do: <>Times √(<Tc />/τ) = √1.5 = 1.22: <Sy />(1 s) = 4.24 × 10⁻¹⁴.</>, why: 'Averaging over the cycles in τ. Here τ is shorter than one cycle, so this is the 1 s point of the line that falls as 1/√τ, which is how clock stabilities are quoted.' },
            { do: <>Strontium: 2π × 4.29 × 10¹⁴ × 0.5 × √1000 = 4.26 × 10¹⁶, so <Sy />(1 s) = 2.35 × 10⁻¹⁷.</>, why: 'One cycle per second, so the √ factor is 1.' },
          ]}
          answer={<p>4.24 × 10⁻¹⁴ for caesium and 2.35 × 10⁻¹⁷ for strontium: about 1,800 times better with a thousand times fewer atoms. The factor 46,700 in ν₀ is reduced by √1000 for the atoms and raised by √1.5 for the shorter cycle. These are limits from projection noise alone with perfect contrast; real clocks are also limited by the noise of their oscillator.</p>}
        />

        <Rail>
          <Takeaway>
            A clock probes a Ramsey fringe at δ ± 1/(4T) and steers its
            oscillator to the centre. Projection noise gives σ<sub>y</sub>(τ) =
            √(T<sub>c</sub>/τ)/(2πν₀CT√N). Higher ν₀ means a smaller fractional width:
            optical clocks win.
          </Takeaway>

          <Trap
            claim="An optical clock is more stable because its atoms are better isolated."
            truth="Isolation matters for accuracy, but the stability gain in the formula comes from ν₀ itself: the same fringe width in hertz is a much smaller fraction of a higher frequency."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A caesium clock's oscillator is 1 mHz above 9,192,631,770 Hz. What is its fractional error, and how much time does a fractional error of 10⁻¹³ gain in a day?"
          answer="10⁻³ / 9.19 × 10⁹ = 1.09 × 10⁻¹³. A fractional error of 10⁻¹³ gains 10⁻¹³ × 86,400 s = 8.64 ns a day."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-allan') && (
      <Part
        id="part-allan"
        index={4}
        eyebrow="Allan deviation"
        title="One curve that tells which noise limits a clock"
        lede="A clock's frequency record is a list of numbers. The Allan deviation asks how much the average over a time τ changes from one τ to the next."
      >
        <Split>
        <Prose>
          <p>
            Write the clock's output as a fractional frequency y = (ν − ν₀)/ν₀,
            one value per cycle. Split the record into blocks of length τ and
            average each block, giving ȳ₁, ȳ₂, and so on. The Allan variance is
            half the mean squared difference between neighbouring blocks:
          </p>
          <MathText value="\sigma_y^2(\tau) \;=\; \tfrac12\,\big\langle\,(\bar y_{k+1} - \bar y_k)^2\,\big\rangle" display />
          <p>
            Its square root is the Allan deviation. An ordinary standard
            deviation is not used because for some clock noises it grows
            without limit as the record lengthens. Comparing neighbours only
            keeps the Allan deviation finite. The figure uses every overlapping
            pair of blocks, which is the same quantity estimated with less
            scatter.
          </p>
          <p>
            Plotted against τ on log axes, each kind of noise has its own
            slope.
          </p>
          <ul>
            <li>White frequency noise, independent from cycle to cycle, falls as τ<sup>−½</sup>. Projection noise is of this kind.</li>
            <li>Flicker frequency noise gives a flat line: averaging longer stops helping. This is the floor of the plot.</li>
            <li>A random walk of the frequency rises as τ<sup>+½</sup>: the clock drifts.</li>
          </ul>
          <p>
            A real clock shows white noise at short τ, a floor, and often a rise
            at long τ. The lowest point says how long to average and how well
            the clock can do.
          </p>
        </Prose>

        <Figure
          id="allan"
          label="Three noises, three slopes"
          caption="A simulated record of 4,096 readings, one per second, in units of 10⁻¹⁵. Turn on white noise alone: the fitted slope is close to −0.5. Flicker alone: close to 0. Random walk alone: close to +0.5. All three together give the bathtub shape of a real clock plot, and New record draws a fresh simulated record to show how much the long-τ points scatter."
        >
          <FieldAllan />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Reading an Allan plot"
          question={<>(a) A record is 0, 0, 1, 1. Find <Sy /> for blocks of two readings. (b) The strontium clock of part 03 has white noise with <Sy />(1 s) = 2.35 × 10⁻¹⁷. How long must it average to reach 10⁻¹⁸?</>}
          steps={[
            { do: <>(a) Block averages 0 and 1. One difference, squared, is 1; half of it is 0.5; <Sy /> = √0.5 = 0.707.</>, why: 'The definition with one pair.' },
            { do: '(b) White noise falls as 1/√τ, so τ = (2.35 × 10⁻¹⁷ / 10⁻¹⁸)² s.', why: 'Set the 1 s value divided by √τ equal to 10⁻¹⁸.' },
            { do: '(23.5)² ≈ 550 s.', why: 'About nine minutes.' },
          ]}
          answer={<p>0.707, and about 550 s. A flicker floor above 10⁻¹⁸ would make (b) impossible however long the run: the Allan plot shows at once whether that is so.</p>}
        />

        <Rail>
          <Takeaway>
            σ<sub>y</sub>²(τ) = ½⟨(ȳ<sub>k+1</sub> − ȳ<sub>k</sub>)²⟩. White noise falls as τ<sup>−½</sup>,{' '}
            flicker is flat, a random walk rises as τ<sup>+½</sup>. The minimum is the
            best the clock can do.
          </Takeaway>

          <RealWorld title="Why it is named after Allan">
            David Allan introduced it in 1966 for exactly this problem:
            quartz and atomic frequency standards whose ordinary variance did
            not settle as the record grew.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="A clock's Allan deviation is 10⁻¹⁶ at 100 s and still falls with slope −½. What do you expect at 10,000 s?"
          answer="A hundred times longer divides it by √100 = 10, giving 10⁻¹⁷, provided no flicker floor appears before then."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-atom-interferometer') && (
      <Part
        id="part-atom-interferometer"
        index={5}
        eyebrow="Atom interferometers"
        title="Falling atoms split by light measure g"
        lede="A Ramsey sequence separates two internal states in time. A light-pulse interferometer also separates them in space, and gravity acts on both paths."
      >
        <Split>
        <Prose>
          <p>
            Mark Kasevich and Steven Chu built the first light-pulse atom
            interferometer in 1991. Cold atoms fall freely. Pairs of laser beams
            drive a two-photon transition between two hyperfine states, and each
            transition also gives the atom a momentum kick ħk<sub>eff</sub>, where k<sub>eff</sub>{' '}
            is the effective wavevector. For counter-propagating beams k<sub>eff</sub> is
            about twice one beam's wavevector: for rubidium at 780 nm,
            k<sub>eff</sub> ≈ 4π/780 nm = 1.611 × 10⁷ per metre.
          </p>
          <p>
            The sequence is π/2, π, π/2, with gaps T between pulses. The first
            π/2 pulse puts each atom in a superposition of kicked and unkicked,
            so the two parts separate. The π pulse at time T swaps them, so they
            move back together. The last π/2 pulse at 2T recombines them, and
            the population of each state depends on the phase difference φ
            between the paths.
          </p>
          <p>
            Each pulse writes the laser's phase onto the atom at the atom's
            position. Because the atom falls with acceleration g, the three
            positions do not lie on a straight line, and the phases do not
            cancel. What is left is
          </p>
          <MathText value="\varphi \;=\; k_{\text{eff}}\, g\, T^2" display />
          <p>
            The phase grows as T², because a falling atom's displacement from
            uniform motion grows as T². That is why gravimeters use long T:
            doubling T multiplies the phase by four.
          </p>
        </Prose>

        <Figure
          id="interferometer"
          label="Two paths of one atom"
          caption={<>Height against time, not to scale. The π/2 pulse at 0 splits the atom into a kicked path and an unkicked one; the π pulse at T swaps their momenta; the π/2 pulse at 2T recombines them. Both paths curve because the atom falls. Slide T and read the phase <Keff /> g T²: at T = 0.1 s it is 1.58 × 10⁶ rad, and doubling T multiplies it by four.</>}
        >
          <FieldInterferometer />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The phase of a rubidium gravimeter"
          question={<>Rubidium, <Keff /> = 4π/780 nm, T = 0.1 s. Find the phase per m/s², the phase for g = 9.81 m/s², and the phase change for 1 µGal = 10⁻⁸ m/s².</>}
          steps={[
            { do: <><Keff /> = 4π / (780 × 10⁻⁹ m) = 1.611 × 10⁷ m⁻¹.</>, why: 'Two photons, counter-propagating.' },
            { do: <><Keff /> T² = 1.611 × 10⁷ × 0.01 = 1.611 × 10⁵ rad per m/s².</>, why: 'The phase formula with g = 1 m/s².' },
            { do: 'For g = 9.81: φ = 1.58 × 10⁶ rad.', why: 'Multiply by g.' },
            { do: 'For 1 µGal: 1.611 × 10⁵ × 10⁻⁸ = 1.61 × 10⁻³ rad.', why: 'The same factor.' },
          ]}
          answer={<p>1.611 × 10⁵ rad per m/s², about 1.58 million radians in total, and 1.6 milliradians for each µGal. The instrument reads small changes of the phase, so the large total is resolved by scanning or chirping the lasers to stay on a fringe.</p>}
        />

        <Rail>
          <Takeaway>
            π/2, π, π/2 with gaps T; φ = k<sub>eff</sub> g T². Rubidium with T = 0.1 s
            gives 1.611 × 10⁵ rad per m/s². Doubling T quadruples φ.
          </Takeaway>

          <Trap
            claim="The interferometer measures g through the atoms' energy levels, like a clock."
            truth="The internal states only label the paths. The phase comes from where the atom is when each pulse arrives, which is set by its free fall."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="The same instrument runs with T = 0.05 s. By what factor does the phase change?"
          answer="φ scales as T², so halving T divides φ by 4: 1.58 × 10⁶ rad becomes about 3.95 × 10⁵ rad."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-gravimeter-numbers') && (
      <Part
        id="part-gravimeter-numbers"
        index={6}
        eyebrow="Gravimeter sensitivity"
        title="How small a change in g the atoms can see"
        lede="The phase is read from the populations of N atoms, so the shot noise of part 03 sets the limit again."
      >
        <Split>
        <Prose>
          <p>
            Reading φ from N atoms with fringe contrast C gives a phase
            uncertainty of 1/(C√N) per shot, the same projection noise as in
            a clock. Dividing by k<sub>eff</sub> T² converts it into an acceleration:
          </p>
          <MathText value="\delta g \;=\; \frac{1}{C\,\sqrt N\, k_{\text{eff}}\, T^2}\quad\text{per shot}" display />
          <p>
            Repeated shots average as 1/√(number of shots). Geophysicists quote
            gravity in gal: 1 Gal = 1 cm/s², so 1 µGal = 10⁻⁸ m/s², about
            10⁻⁹ of g. Near the Earth's surface, raising an instrument by 1 m
            lowers g by about 3.1 × 10⁻⁶ m/s² (the free-air gradient), so 1 cm
            of height is about 3 µGal.
          </p>
          <p>
            The shot noise limit is rarely what limits a real instrument. The
            retro-reflecting mirror shakes with the ground, and its vibration
            enters the phase exactly like g. As orders of magnitude: field and
            commercial atom gravimeters resolve tens of µGal in a second of
            averaging and reach about 1 µGal after hours; the best laboratory
            instruments do better. Peters, Chung and Chu (1999) compared an atom
            gravimeter with a classical falling corner cube and found agreement
            at the level of parts per billion.
          </p>
          <p>
            The uses follow from the size of the signals: geophysics (water
            tables, magma, mass changes in the ground), navigation by gravity
            maps, and tests of the equivalence principle, which compare how two
            isotopes or two elements fall.
          </p>
        </Prose>

        <Figure
          id="gravimeter"
          label="Averaging down to a centimetre of height"
          caption="The line is the shot noise limit δg against averaging time, one shot a second, in µGal; the dashed line is the change in g from raising the instrument 1 cm. At the default N = 10⁶, C = 0.5, T = 0.1 s, one shot gives 1.24 µGal and an hour 0.021 µGal. This is the ideal limit; vibration keeps real instruments well above it."
        >
          <FieldGravimeter />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Per shot and per hour"
          question="C = 0.5, N = 10⁶ atoms, T = 0.1 s, one shot a second. Find δg per shot and after an hour, in µGal, and the height change that equals one shot."
          steps={[
            { do: <>C √N <Keff /> T² = 0.5 × 1000 × 1.611 × 10⁵ = 8.06 × 10⁷.</>, why: 'The phase per m/s² from part 05.' },
            { do: 'δg = 1/(8.06 × 10⁷) = 1.24 × 10⁻⁸ m/s² = 1.24 µGal per shot.', why: '1 µGal = 10⁻⁸ m/s².' },
            { do: 'An hour is 3600 shots: 1.24/60 = 0.021 µGal.', why: 'Divide by √3600 = 60.' },
            { do: 'Height for 1.24 µGal: 1.24 × 10⁻⁸ / 3.086 × 10⁻⁶ = 4.0 mm.', why: 'The free-air gradient.' },
          ]}
          answer={<p>1.24 µGal per shot and 0.021 µGal after an hour, at the shot noise limit. One shot already resolves the change in g from lifting the instrument by 4 mm.</p>}
        />

        <Rail>
          <Takeaway>
            δg = 1/(C√N k<sub>eff</sub> T²) per shot, averaging as 1/√shots. The ideal
            limit for N = 10⁶, C = 0.5, T = 0.1 s is 1.24 µGal per shot;
            vibration, not atom number, usually sets the real figure.
          </Takeaway>

          <RealWorld title="Absolute, not relative">
            A spring gravimeter measures changes in g and drifts. An atom
            gravimeter measures g itself, from a wavelength and a time, so it
            can run for months without recalibration.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Which change helps most at the shot noise limit: four times the atoms, or twice the T?"
          answer="Twice the T. δg falls as 1/T², so doubling T gives a factor 4, while four times N gives only √4 = 2."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-quantum-advantage') && (
      <Part
        id="part-quantum-advantage"
        index={7}
        eyebrow="Where they win"
        title="Which quantum sensors are already the best tool"
        lede="Some quantum sensors are the standard instrument for their job. Others are promising research tools. It helps to know which is which."
      >
        <Split>
        <Prose>
          <p>
            Timekeeping is settled. The second is defined by caesium, national
            time scales are built from atomic clocks, and satellite navigation
            depends on clocks carried in orbit. There is no classical rival.
          </p>
          <p>
            Weak magnetic fields are shared. In magnetoencephalography (MEG),
            which records the femtotesla fields of brain activity, SQUID
            systems are the established instrument. Optically pumped atomic
            magnetometers, cousins of the SERF device, can be worn on the scalp
            without cryogenics and are used in research. At the nanoscale the
            NV centre has no competitor at room temperature.
          </p>
          <p>
            Navigation is not yet won. Atom interferometer accelerometers and
            gyroscopes are being tested as a way to navigate without satellites,
            but for most uses classical inertial sensors are still smaller,
            faster and more robust. Gravity surveying is in between: commercial
            atom gravimeters work in the field beside classical ones.
          </p>
          <p>
            One more point. Every sensor in this chapter uses quantum states,
            superposition and interference, but of independent particles. None
            of them needs entanglement, and each is limited by the standard
            quantum limit 1/√N. Going below that limit needs correlated probes,
            which is the subject of <LessonLink id="entangled_probes" />. Some
            instruments already use squeezed states; most do not yet.
          </p>
          <p>
            Single photons are a sensor too, in two different ways. A
            photon-counting lidar measures distance from the return time of
            very few photons, using single-photon detectors; the light is
            classical and the quantum part is the detector. Quantum
            illumination goes further: it sends one half of entangled photon
            pairs at a faint target hidden in bright thermal light and keeps
            the other half. Theory predicts up to a 6 dB gain in the error
            exponent for deciding whether the target is there (Tan and
            coauthors, 2008), and a laboratory experiment has shown a gain
            (Zhang and coauthors, 2015). The gain survives the noise that
            destroys the entanglement, which is unusual, but it is a research
            result, not a deployed sensor.
          </p>
        </Prose>

        <Figure
          id="wins"
          label="Five jobs and the instrument that does each"
          caption="Choose a job. The card gives the instrument used today, whether a quantum sensor is the clear choice, a research tool or not yet competitive, and whether the sensor relies on entanglement. In every case listed the answer to the last question is no."
        >
          <FieldWins />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Is it a quantum advantage?"
          question="A company advertises a quantum magnetometer with 10⁴ atoms, 100 times better than one atom. Which question should you ask before calling it a quantum advantage?"
          steps={[
            { do: 'Compare 100 with √(10⁴) = 100.', why: 'The standard quantum limit for 10⁴ independent atoms.' },
            { do: 'The gain is exactly what averaging gives. It shows a working sensor, not a gain from entanglement.', why: 'Part 02.' },
            { do: 'Ask instead how it compares with the best classical instrument for the same job: sensitivity, size, temperature, bandwidth.', why: 'That is the comparison a user makes.' },
          ]}
          answer={<p>A √N gain is not an advantage over classical averaging. A useful quantum sensor wins on what the job needs: an absolute reference, nanometre resolution, no cryogenics. That is how clocks, NV microscopes and atom gravimeters earn their place.</p>}
        />

        <Rail>
          <Takeaway>
            Quantum sensors already define time, image fields at the nanoscale
            and measure absolute gravity. For brain imaging they share the field
            with SQUIDs, and for most navigation they are not yet ahead. They
            rely on superposition, mostly without entanglement.
          </Takeaway>

          <Trap
            claim="A quantum sensor is better because it uses entanglement."
            truth="The sensors in use today almost all use independent particles. Their quantum feature is a well defined transition or phase, read by interference."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Why is the NV microscope's advantage not its sensitivity?"
          answer="SQUIDs and atomic magnetometers are many orders of magnitude more sensitive. The NV's advantage is distance: one atomic sized sensor nanometres from the sample, at room temperature, where the field from a small source is largest."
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
        lede="Nine claims, each next to the formula or figure that supports it."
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
              {RECAP.map((r, i) => (
                // Index keys: a static table whose cells may be nodes.
                <tr key={i}>
                  <th scope="row">{r.claim}</th>
                  <td>{r.rests}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <Rail>
          <Takeaway>
            Three instruments, one structure: prepare a superposition, let a
            field, a frequency or gravity write a phase, read it with
            projection noise 1/√N, and average.
          </Takeaway>

          <SelfCheck
            question="In one sentence: what do an NV magnetometer, an atomic clock and an atom gravimeter have in common?"
            answer="Each turns the quantity it measures into the phase of a superposition, reads that phase by interference, and is limited by projection noise that averages down as 1/√N per shot."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here, and so does the Quantum Sensing course. The lab below builds a magnetometer, a clock and a gravimeter from the formulas of this chapter. The course capstone, the <Link to="/projects/ramsey-magnetometer" className="lesson-link">Ramsey magnetometer project</Link>, builds one sensor end to end.</>}
        settled={[
          'Compute Ramsey and echo sensitivities of an NV and compare them with CW.',
          'Place NV, SQUID and atomic magnetometers by sensitivity, resolution and temperature.',
          'Compute the projection noise limit of a clock and read an Allan plot.',
          'Compute the phase and shot noise sensitivity of an atom gravimeter.',
          'Separate a √N gain from a quantum advantage.',
        ]}
        deferred={[
          {
            k: 'Systematic errors',
            v: 'A clock\'s accuracy, as opposed to its stability, is set by shifts from blackbody radiation, collisions and fields, each measured and corrected. This chapter covered only stability.',
          },
          {
            k: 'Rotation sensing',
            v: 'The same interferometer with the atoms moving sideways measures rotation through the Sagnac effect. Atom gyroscopes are a research topic of their own.',
          },
          {
            k: 'Clocks as sensors',
            v: <>Comparing two optical clocks measures height through the gravitational redshift, about 10⁻¹⁶ per metre, and tests physics. The trapped atoms of the <LessonLink id="trapped_ions_and_atoms" /> lesson are the same atoms these clocks use.</>,
          },
          {
            k: 'Further reading',
            v: 'Degen, Reinhard and Cappellaro, Reviews of Modern Physics 89, 035002 (2017), the sections on spin qubits, atomic vapours, clocks and atom interferometers. Braginsky and Khalili, Quantum Measurement, on the limits of macroscopic detectors. Lloyd, Science 321, 1463 (2008), and Tan et al., Physical Review Letters 101, 253601 (2008), for quantum illumination.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

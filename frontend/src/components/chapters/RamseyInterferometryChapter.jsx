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
import RamseyPrecession from './figures/RamseyPrecession.jsx'
import RamseySequence from './figures/RamseySequence.jsx'
import RamseyFringe from './figures/RamseyFringe.jsx'
import RamseyShots from './figures/RamseyShots.jsx'
import RamseyDephasing from './figures/RamseyDephasing.jsx'
import RamseyEcho from './figures/RamseyEcho.jsx'
import RamseyBestTime from './figures/RamseyBestTime.jsx'
import './chapters.css'

/**
 * Ramsey interferometry, in QTM 08 Introduction to Quantum Sensing. The
 * limits and entangled-probe lessons build on its δφ = 1/(C√N).
 *
 * A field shifts a spin's frequency; a wait turns the shift into a phase; two
 * quarter turns turn the phase into a probability; shots turn the probability
 * into a number with an error bar. Then the two things that limit it:
 * dephasing (T2*), the echo that undoes static dephasing at the price of
 * static fields, and the wait that balances phase against lost contrast.
 *
 * Eight parts on four pages:
 *
 *  - 01 φ = 2πδτ with δ = γB, γ the NV electron's 28.02 GHz/T.
 *  - 02 π/2, wait, π/2 on the Bloch sphere; H, Rz(φ), H; P(1) = (1 − cos φ)/2.
 *  - 03 fringes in τ and δ, slope C/2 at φ = π/2, contrast.
 *  - 04 δφ = 1/(C√N), δB = δφ/(2πγτ), η = δB √T.
 *  - 05 T2* as a Gaussian spread of detunings, simulated and matched.
 *  - 06 the Hahn echo: static fields cancel, a field at 1/τ gives 4γbτ.
 *  - 07 the best wait: half of T2* with no dead time, more with it.
 *  - 08 the chapter on one page.
 *
 * Every number comes from lib/quantum/ramsey.js; the chapter test pins the
 * worked examples against it.
 */

const FIGURES = ['precession', 'sequence', 'fringe', 'shots', 'dephasing', 'echo', 'best']

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="qubits_states" />, <LessonLink id="single_gates" /> and <LessonLink id="measurement" />: the Bloch sphere, H and Rz, and measurement probabilities. The binomial error bar is from <LessonLink id="probability_for_quantum" />.</> },
  { k: 'Figures', v: '7, each computed from the formulas it shows' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'A field B shifts the spin frequency by δ = γB, and a wait τ turns that into a relative phase φ = 2πδτ.', rests: 'γ = 28.02 GHz/T for the NV electron. 10 µT for 1 µs gives 1.761 rad (Fig. 1).' },
  { claim: 'π/2, wait, π/2 gives P(1) = (1 − cos φ)/2. In circuit form it is H, Rz(φ), H.', rests: 'The Bloch vector ends at (0, sin φ, cos φ) and P(1) = (1 − z)/2 (Fig. 2).' },
  { claim: 'The fringe is steepest at φ = π/2, with slope C/2, and real readout gives P(1) = (1 − C cos φ)/2.', rests: 'dP/dφ = (C sin φ)/2 (Fig. 3).' },
  { claim: 'N shots at the steepest point give δφ = 1/(C√N) and δB = δφ/(2πγτ); the sensitivity is η = δB√T.', rests: 'The binomial error 1/(2√N) divided by the slope C/2 (Fig. 4).' },
  { claim: 'A Gaussian spread of detunings makes the contrast fall as exp(−(τ/T2*)²).', rests: 'The average of cos(2πδτ) over a spread σ = 1/(√2 π T2*), matched by a seeded ensemble (Fig. 5).' },
  { claim: 'A Hahn echo cancels static fields and static spread; it detects a field oscillating at 1/τ, collecting 4γbτ.', rests: 'The π pulse reverses the sign of the phase collected after it (Fig. 6).' },
  { claim: 'At fixed total time, the best Ramsey wait is T2*/2 with no dead time, and moves towards T2*/√2 as dead time grows.', rests: <>δB ∝ exp((τ/T2*)²) √(τ + t<sub>dead</sub>)/τ (Fig. 7).</> },
]

export default function RamseyInterferometryChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('ramsey_interferometry', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="ramsey_interferometry"
        title="Ramsey Interferometry"
        lede="A magnetic field changes how fast a spin precesses. Wait, and the change becomes a phase. Two quarter turns make the phase a probability, and repeated shots make the probability a measured field with an error bar. This chapter builds that measurement and finds what limits it."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Turn a field into a frequency shift and a phase, with the units right.</li>
            <li>Follow the Ramsey sequence on the Bloch sphere and as the circuit H, Rz(φ), H.</li>
            <li>Read a fringe, and say why the steepest point is where to measure.</li>
            <li>Compute the phase error, field error and sensitivity from shots, contrast and wait.</li>
            <li>Explain T2* as an average over detunings, and what a spin echo cancels and keeps.</li>
            <li>Choose the wait that gives the smallest field error for a given T2*.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-phase') && (
      <Part
        id="part-phase"
        index={1}
        eyebrow="A field is a phase"
        title="A frequency shift, accumulated over a wait, is a phase"
        lede="The sensor is one qubit. A field changes its frequency slightly, and the change builds up as a relative phase between |0⟩ and |1⟩."
      >
        <Split>
        <Prose>
          <p>
            A qubit's two levels, |0⟩ and |1⟩, differ in energy. That
            difference sets a frequency, the rate at which the relative phase
            between the two amplitudes turns. We watch the qubit in a frame
            that turns at a known reference frequency, so a qubit exactly at the
            reference shows no turning at all.
          </p>
          <p>
            Now let something shift the qubit's frequency by δ, called the
            detuning. In the reference frame the state |0⟩ + |1⟩ (normalised)
            becomes |0⟩ + e<sup>iφ</sup>|1⟩, and the relative phase φ grows
            in proportion to time:
          </p>
          <MathText value="\varphi \;=\; 2\pi\,\delta\,\tau" display />
          <p>
            Here δ is in hertz (cycles per second) and τ in seconds, so δτ is a
            number of turns and 2π converts turns into radians. If you prefer
            the angular frequency ω = 2πδ, the same formula reads φ = ωτ.
          </p>
          <p>
            For an electron spin the shift comes from a magnetic field B:
            δ = γB, where γ is the gyromagnetic ratio. For the electron spin of
            the nitrogen vacancy (NV) centre in diamond, γ = 28.02 GHz per
            tesla, which is 28.02 kHz per microtesla. A field becomes a
            frequency, and a wait turns the frequency into a phase.
          </p>
        </Prose>

        <Figure
          id="precession"
          label="A field turns the arrow"
          caption={<>The Bloch sphere's equator, seen from above |0⟩. The arrow is the state |0⟩ + e<sup>iφ</sup>|1⟩, starting on x. Set the field B and the wait τ: the arrow turns by φ = 2πγBτ. At 10 µT and 1 µs it has turned 1.761 rad, a little more than a quarter turn. Double either B or τ and the angle doubles.</>}
        >
          <RamseyPrecession />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="10 µT for one microsecond"
          question="An NV spin sits in a field of 10 µT. Find its detuning δ and the phase it collects in τ = 1 µs."
          steps={[
            { do: 'δ = γB = 28.02 kHz/µT × 10 µT = 280.2 kHz.', why: 'γ = 28.02 GHz/T is 28.02 kHz per µT.' },
            { do: 'δτ = 280.2 × 10³ Hz × 10⁻⁶ s = 0.2802 turns.', why: 'Hertz times seconds is a count of turns.' },
            { do: 'φ = 2π × 0.2802 = 1.761 rad.', why: 'One turn is 2π radians.' },
          ]}
          answer={<p>φ = 1.761 rad, about 101°. The same phase would come from 1 µT over 10 µs: only the product Bτ matters.</p>}
        />

        <Rail>
          <Takeaway>
            δ = γB and φ = 2πδτ, with δ in hertz. For an NV electron spin,
            γ = 28.02 kHz per µT.
          </Takeaway>
          <Trap
            claim="φ = δτ, with δ in hertz."
            truth="δτ counts turns. The phase in radians is 2πδτ. Mixing hertz with angular frequency is the commonest factor of 2π error in sensing."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="What field gives φ = π after τ = 1 µs?"
          answer="φ = π needs δτ = ½, so δ = 500 kHz, and B = δ/γ = 500 kHz ÷ 28.02 kHz/µT = 17.84 µT."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-interferometer') && (
      <Part
        id="part-interferometer"
        index={2}
        eyebrow="The interferometer"
        title="Two quarter turns turn a phase into a probability"
        lede="A measurement in the 0/1 basis cannot see a relative phase directly. A pulse before the wait and a pulse after it can."
      >
        <Split>
        <Prose>
          <p>
            Measuring |0⟩ + e<sup>iφ</sup>|1⟩ in the 0/1 basis gives ½ and ½
            whatever φ is. The phase is real but invisible. Ramsey's method,
            from 1950, is to rotate the state before measuring so that the phase
            becomes a population.
          </p>
          <p>
            A π/2 pulse is a quarter turn of the Bloch sphere about an axis in
            the equator. The sequence starts in |0⟩, the north pole (step 0
            of Fig. 2), and has three steps:
          </p>
          <p>
            <b>Step 1.</b> A π/2 pulse about y lays the arrow on +x: the state
            (|0⟩ + |1⟩)/√2.
          </p>
          <p>
            <b>Step 2.</b> Wait τ. The arrow turns by φ around the equator.
          </p>
          <p>
            <b>Step 3.</b> A π/2 pulse about −y undoes step 1 if φ = 0. Then
            measure.
          </p>
          <p>
            After the last pulse the Bloch vector is (0, sin φ, cos φ). Its z
            component is cos φ, and the probability of reading 1 is (1 − z)/2:
          </p>
          <MathText value="P(1) \;=\; \frac{1 - \cos\varphi}{2}" display />
          <p>
            In circuit form the same steps are H, Rz(φ), H on |0⟩. H takes |0⟩
            to |+⟩ like the first pulse, and the second H undoes the first when
            φ = 0. H is not quite the same rotation as the second pulse: it
            leaves −sin φ on y instead of +sin φ. The z component, and so P(1),
            is the same.
          </p>
          <p>
            This circuit is also the one-counting-qubit case of{' '}
            <LessonLink id="phase_estimation" />. That lesson writes the phase
            in turns, e<sup>2πiφ</sup>, so its φ is our φ divided by 2π.
          </p>
          <p>
            On hardware the pulses are microwave bursts; the{' '}
            <LessonLink id="pulse_level_control" /> lesson shows how they are
            shaped and uses this same experiment to calibrate a qubit's
            frequency. It writes the detuning as an angular frequency Δ = 2πδ
            and turns the second pulse the same way as the first, which swaps
            the outcomes: P(1) = (1 + cos Δτ)/2 there. We keep
            (1 − cos φ)/2 throughout this chapter.
          </p>
        </Prose>

        <Figure
          id="sequence"
          label="The sequence on the Bloch sphere"
          caption="Step through the sequence and set the phase φ that the wait adds. Step 0 is |0⟩ at the pole; step 1 puts the arrow on x; step 2 turns it by φ; step 3 tips the x part back to the pole and leaves sin φ along y. After step 3, P(1) = (1 − cos φ)/2: 0 at φ = 0, ½ at 90°, 1 at 180°."
        >
          <RamseySequence />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The probability after 10 µT for 1 µs"
          question="Continue the example of part 01: φ = 1.761 rad. What is P(1), and does the circuit H, Rz(φ), H agree?"
          steps={[
            { do: 'cos 1.761 = −0.189.', why: 'φ is a little past a quarter turn, so the cosine is slightly negative.' },
            { do: 'P(1) = (1 − (−0.189))/2 = 0.594.', why: 'The Ramsey formula.' },
            { do: <>H|0⟩ = (|0⟩ + |1⟩)/√2; Rz(φ) gives (e<sup>−iφ/2</sup>|0⟩ + e<sup>iφ/2</sup>|1⟩)/√2; the second H makes the |1⟩ amplitude (e<sup>−iφ/2</sup> − e<sup>iφ/2</sup>)/2 = −i sin(φ/2).</>, why: 'Multiply out the three matrices.' },
            { do: 'P(1) = sin²(φ/2) = (1 − cos φ)/2 = 0.594.', why: 'A half-angle identity.' },
          ]}
          answer={<p>P(1) = 0.594 both ways. A field of 10 µT is now a probability a measurement can estimate.</p>}
        />

        <Rail>
          <Takeaway>
            π/2, wait τ, π/2, measure: P(1) = (1 − cos φ)/2. It is the circuit
            H, Rz(φ), H.
          </Takeaway>
          <RealWorld title="Ramsey's method">
            Norman Ramsey introduced separated oscillating fields in 1950 to
            measure molecular beam resonances, and shared the 1989 Nobel Prize
            in Physics for it. Caesium atomic clocks run on the same sequence.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="With no field at all, what does the sequence return, and why is that useful?"
          answer="φ = 0, so P(1) = 0: the second pulse exactly undoes the first and the qubit always reads 0. Any 1s then signal a phase, or an imperfection, which makes the zero point easy to check."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-fringes') && (
      <Part
        id="part-fringes"
        index={3}
        eyebrow="Fringes"
        title="Scanning the wait or the detuning traces a fringe"
        lede="Repeat the sequence at many waits, or many detunings, and P(1) rises and falls. The curve is called a fringe, and its steepest point is where a field is easiest to see."
      >
        <Split>
        <Prose>
          <p>
            P(1) depends only on φ = 2πδτ. Scanning τ at a fixed δ moves φ in
            steps, and P(1) oscillates with period 1/δ in τ. Scanning δ at a
            fixed τ gives the same oscillation with period 1/τ in δ. Either
            scan is called a Ramsey fringe.
          </p>
          <p>
            How much P(1) moves for a small change of φ is the slope:
          </p>
          <MathText value="\frac{dP}{d\varphi} \;=\; \frac{\sin\varphi}{2}" display />
          <p>
            It is zero at the top and bottom of the fringe, where a small field
            changes nothing to first order, and largest, ½, at φ = π/2 and every
            half turn after it. A sensor is run at one of those points.
          </p>
          <p>
            Real readout is imperfect: the qubit sometimes reads 1 when it is
            in |0⟩, and the reverse. The fringe then swings less than from 0 to
            1. We write this with a contrast C between 0 and 1:
          </p>
          <MathText value="P(1) \;=\; \frac{1 - C\cos\varphi}{2}, \qquad \max \frac{dP}{d\varphi} \;=\; \frac{C}{2}" display />
        </Prose>

        <Figure
          id="fringe"
          label="One fringe, three axes"
          caption="P(1) against φ, against the wait τ at δ = 250 kHz, or against δ at τ = 2 µs: the same curve with a different axis. The rings mark the steepest points, φ = π/2 + kπ, where the slope is C/2. Lower the contrast C and the fringe flattens towards ½, and the slope drops with it."
        >
          <RamseyFringe />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Where to sit on the fringe"
          question="δ = 250 kHz and the contrast is C = 0.8. Find the shortest wait at the steepest point, the slope there, and how much P(1) changes for a phase change of 0.01 rad."
          steps={[
            { do: 'φ = π/2 needs δτ = ¼, so τ = 1/(4 × 250 kHz) = 1 µs.', why: 'A quarter turn.' },
            { do: 'Slope = C/2 = 0.4 per radian.', why: 'sin(π/2) = 1.' },
            { do: 'ΔP = 0.4 × 0.01 = 0.004.', why: 'For small changes, ΔP = slope × Δφ.' },
          ]}
          answer={<p>At τ = 1 µs the fringe moves 0.004 in probability for 0.01 rad of phase. Part 04 asks how many shots it takes to see a change that small.</p>}
        />

        <Rail>
          <Takeaway>
            A fringe is P(1) against τ or δ. Measure where it is steepest,
            φ = π/2, slope C/2.
          </Takeaway>
          <Trap
            claim="Measure at the top of the fringe, where the signal is largest."
            truth="At the top the slope is zero: a small extra phase barely changes P(1). What converts a field into a change of signal is the slope, not the height."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A fringe in δ is taken with τ = 2 µs. How far apart are its peaks in detuning?"
          answer="P(1) repeats when φ = 2πδτ grows by 2π, so the peaks are 1/τ = 500 kHz apart. A longer wait gives narrower fringes, which is why a long τ resolves a smaller shift."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-sensitivity') && (
      <Part
        id="part-sensitivity"
        index={4}
        eyebrow="Precision"
        title="N shots pin the phase to 1/(C√N)"
        lede="One run of the sequence gives a single 0 or 1. The probability, and so the phase and the field, come from many repetitions, and their error shrinks as one over the square root of the count."
      >
        <Split>
        <Prose>
          <p>
            Repeat the sequence N times and count the fraction of 1s. That
            fraction estimates P(1). Each shot is a coin with probability P, so
            the fraction has a standard deviation √(P(1 − P)/N). At the steepest
            point P = ½, which gives 1/(2√N).
          </p>
          <p>
            To turn a probability error into a phase error, divide by the slope
            (error propagation: δφ = δP / |dP/dφ|). The slope there is C/2, so
          </p>
          <MathText value="\delta\varphi \;=\; \frac{1/(2\sqrt N)}{C/2} \;=\; \frac{1}{C\sqrt N}" display />
          <p>
            The field error follows from φ = 2πγBτ:
          </p>
          <MathText value="\delta B \;=\; \frac{\delta\varphi}{2\pi\gamma\tau} \;=\; \frac{1}{2\pi\gamma\,\tau\,C\sqrt N}" display />
          <p>
            A longer wait helps directly, because the same field writes more
            phase. More shots help as √N. To compare sensors that take
            different times, quote the sensitivity η = δB √T, where T is the
            total time spent. Since δB falls as 1/√T, η does not depend on how
            long you averaged. Its unit is tesla per root hertz, T/√Hz: the
            field you can resolve in one second.
          </p>
        </Prose>

        <Figure
          id="shots"
          label="The spread of the estimate"
          caption="The true phase is π/2. Each experiment takes N shots and estimates φ from its fraction of 1s; the histogram is 400 such experiments. At N = 400 and C = 1 the spread is 0.049 rad against the predicted 1/(C√N) = 0.050. Four times the shots halves the spread, and lowering C widens it."
        >
          <RamseyShots />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A field error in nanotesla"
          question="An NV magnetometer uses τ = 1 µs, contrast C = 0.5 and N = 10,000 shots. Find δφ, δB and the sensitivity, first with no time between shots, then with 2 µs per shot for preparation and readout."
          steps={[
            { do: 'δφ = 1/(0.5 × 100) = 0.02 rad.', why: '√10,000 = 100.' },
            { do: 'δB = 0.02 / (2π × 28.02 × 10⁹ × 10⁻⁶) = 0.02 / 176,055 T = 113.6 nT.', why: '2πγτ in radians per tesla.' },
            { do: 'T = 10,000 × 1 µs = 10 ms, so η = 113.6 nT × √0.01 s = 11.4 nT/√Hz.', why: 'η = δB √T.' },
            { do: 'With 2 µs dead time per shot, T = 30 ms and η = 113.6 nT × √0.03 = 19.7 nT/√Hz.', why: 'The field error is the same; the time is three times longer.' },
          ]}
          answer={<p>113.6 nT from ten thousand shots, a sensitivity of 11.4 nT/√Hz, or 19.7 nT/√Hz once preparation and readout are counted. Time spent not sensing still costs.</p>}
        />

        <Rail>
          <Takeaway>
            δφ = 1/(C√N) at the steepest point, δB = δφ/(2πγτ), and η = δB√T in
            T/√Hz.
          </Takeaway>
          <Trap
            claim="Doubling the shots halves the field error."
            truth="The error falls as 1/√N, so doubling the shots divides it by √2 ≈ 1.41. Halving it takes four times the shots. Doubling τ halves it, as long as the contrast survives the longer wait."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Why does the limit 1/√N assume the N shots are independent?"
          answer="The binomial error √(P(1 − P)/N) is the spread of a sum of independent coin flips. Probes that are entangled with each other can do better; the next lessons of this course take that up."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-t2star') && (
      <Part
        id="part-t2star"
        index={5}
        eyebrow="T2*"
        title="A spread of frequencies washes the fringe out"
        lede="Real sensors do not have one exact detuning. Each repetition, or each spin in an ensemble, sees a slightly different one, and the average fringe loses contrast as the wait grows."
      >
        <Split>
        <Prose>
          <p>
            An NV spin is surrounded by nuclear spins (in natural diamond,
            about 1.1% of the carbon is the magnetic isotope ¹³C). Their fields
            add a small random detuning that changes slowly from one repetition
            to the next. Each single run still follows a perfect fringe, but at
            its own δ. The data are the average over all of them.
          </p>
          <p>
            Take the extra detunings to be Gaussian with standard deviation σ
            (in hertz). The average of cos(2πδτ) over such a spread is
            exp(−(2πστ)²/2). Writing it in terms of a single time, T2*, defined
            by σ = 1/(√2 π T2*), the contrast becomes
          </p>
          <MathText value="C(\tau) \;=\; C_0\, e^{-(\tau/T_2^*)^2}" display />
          <p>
            T2* (read T-two-star) is the dephasing time: the wait at which the
            contrast has fallen to 1/e = 0.368 of its starting value C0. This
            is the same dephasing that the{' '}
            <LessonLink id="noise_model" /> lesson writes as a channel; here we
            see it come from an average.
          </p>
          <p>
            The figure checks the formula by brute force: it draws 2,000
            detunings from a seeded Gaussian, averages their fringes, and
            compares the contrast at τ = T2* with e<sup>−1</sup>.
          </p>
        </Prose>

        <Figure
          id="dephasing"
          label="Average of many fringes"
          caption="Faint lines: six members of the ensemble, each a full-contrast fringe at its own detuning near 1 MHz. Bold line: the average over 2,000 members. Dashed: the envelope (1 ± exp(−(τ/T2*)²))/2. Drag T2*: the average stays inside the envelope, and at τ = T2* the simulated contrast lands within 0.02 of 0.368."
        >
          <RamseyDephasing />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Natural diamond, T2* = 2 µs"
          question="An NV in natural diamond has T2* ≈ 2 µs. Find the spread σ, and the contrast left at τ = 1 µs and τ = 2 µs if C0 = 1."
          steps={[
            { do: 'σ = 1/(√2 π × 2 µs) = 112.5 kHz.', why: 'The definition of T2* for a Gaussian spread.' },
            { do: 'At τ = 1 µs, C = exp(−0.25) = 0.779.', why: '(τ/T2*)² = ¼.' },
            { do: 'At τ = 2 µs, C = exp(−1) = 0.368.', why: 'τ = T2*.' },
          ]}
          answer={<p>A spread of 112.5 kHz, which is a random field of about 4 µT, leaves only 0.368 of the contrast after 2 µs. That is why, in part 07, waits much longer than T2* gain nothing.</p>}
        />

        <Rail>
          <Takeaway>
            T2* is the decay of the averaged fringe, C0 exp(−(τ/T2*)²) for a
            Gaussian spread σ = 1/(√2 π T2*).
          </Takeaway>
          <Trap
            claim="T2* means each spin loses its quantum state after T2*."
            truth="Each run is still coherent; the runs disagree with each other. The loss is in the average. Part 06 undoes it with a pulse, which would be impossible if each state had really decayed."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="If the ¹³C fraction is cut ten times, what happens to T2* if σ scales with the fraction?"
          answer="σ falls ten times, so T2* = 1/(√2 π σ) grows ten times. This is why sensing diamonds are grown from isotopically purified carbon; the diamond lesson's model shows the same scaling."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-echo') && (
      <Part
        id="part-echo"
        index={6}
        eyebrow="Spin echo"
        title="A π pulse in the middle undoes static spread"
        lede="Flip the spin halfway through the wait. Whatever constant detuning wrote phase in the first half now unwrites it in the second."
      >
        <Split>
        <Prose>
          <p>
            Erwin Hahn found the spin echo in 1950. The sequence is π/2, wait
            τ/2, π, wait τ/2, π/2. A π pulse is a half turn: it swaps |0⟩ and
            |1⟩, which reverses the sign of the relative phase. Phase collected
            after the π pulse therefore subtracts from phase collected before
            it.
          </p>
          <p>
            For a constant detuning δ, each half adds 2πδτ/2 and the two cancel.
            Every member of the ensemble returns to the same point, whatever its
            δ, so the static spread behind T2* is removed. The coherence that
            remains decays over a longer time, T2, set by noise that changes
            during the wait.
          </p>
          <p>
            The price is that a static field is cancelled too: the echo cannot
            measure a constant B. It measures a field that changes sign at the π
            pulse. For a field b sin(2πft), the phase is
          </p>
          <MathText value="\Phi \;=\; 2\pi\gamma b\left[\int_0^{\tau/2}\!\sin(2\pi f t)\,dt - \int_{\tau/2}^{\tau}\!\sin(2\pi f t)\,dt\right] \;=\; 4\gamma b\tau \quad\text{at } f = 1/\tau" display />
          <p>
            At f = 1/τ the field is positive in the first half and negative in
            the second, so the flip makes both halves add. Plain Ramsey over the
            same wait collects nothing from it, because one full cycle averages
            to zero. For a field of known frequency f, the shortest wait that
            collects the most phase is τ = 1/f. The echo has turned the sensor into a detector for
            oscillating fields, a lock-in amplifier made of one spin.
          </p>
        </Prose>

        <Figure
          id="echo"
          label="Static and oscillating fields under an echo"
          caption="The dashed trace is the field over the wait; the solid trace is the same field with its sign flipped after the π pulse, and the shaded area is the echo phase. A static 1 µT field cancels: echo 0, plain Ramsey 0.704 rad at 4 µs. A 1 µT field at 250 kHz with τ = 4 µs = 1/f gives an echo phase of 0.448 rad and a plain Ramsey phase of 0."
        >
          <RamseyEcho />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="An oscillating field at 250 kHz"
          question="A 1 µT field oscillates as sin(2π × 250 kHz × t). Find the echo phase for τ = 4 µs and compare it with plain Ramsey on a static 1 µT field over the same wait."
          steps={[
            { do: 'f = 250 kHz means 1/f = 4 µs = τ, the matched case.', why: 'One full cycle in the wait.' },
            { do: 'Φ = 4γbτ = 4 × 28.02 × 10⁹ × 10⁻⁶ × 4 × 10⁻⁶ = 0.448 rad.', why: 'The formula above.' },
            { do: 'Static field, plain Ramsey: 2πγbτ = 0.704 rad.', why: 'Part 01.' },
            { do: 'Ratio 0.448/0.704 = 2/π = 0.637.', why: 'A sine averages to 2/π of its peak over each half.' },
          ]}
          answer={<p>The echo collects 0.448 rad, 64% of what a static field of the same size gives Ramsey, but it can wait for T2 instead of T2*, so its waits, and its phases, can be much longer.</p>}
        />

        <Rail>
          <Takeaway>
            A Hahn echo cancels any static detuning, the spread behind T2*
            included. It detects a field at f = 1/τ, collecting 4γbτ.
          </Takeaway>
          <RealWorld title="How much longer is T2?">
            In NV centres at room temperature the echo extends coherence from
            a few microseconds to tens or hundreds of microseconds, and more pulses stretch
            it further. The <LessonLink id="diamond_and_spin_qubits" /> lesson
            gives the model this chapter's lab uses: T2 about thirty times T2*,
            capped by T1.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="A field oscillates at 125 kHz. What is the shortest echo wait that collects the most phase from it, ignoring decay?"
          answer="τ = 1/f = 8 µs: then the field is positive through the first half and negative through the second, and the π pulse makes the two halves add. Odd multiples such as 24 µs collect the same phase, no more, and lose more coherence."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-optimal-time') && (
      <Part
        id="part-optimal-time"
        index={7}
        eyebrow="The best wait"
        title="Wait long enough to collect phase, not so long that the contrast is gone"
        lede="A longer wait writes more phase per shot but leaves less contrast and fewer shots. With a fixed total time there is a best wait, and it can be found exactly."
      >
        <Split>
        <Prose>
          <p>
            Fix the total time T. Each shot takes τ plus a dead time
            t<sub>dead</sub> for preparation and readout, so there are
            N = T/(τ + t<sub>dead</sub>) shots. The
            contrast at the wait τ is C0 exp(−(τ/T2*)²). Put both into the field
            error of part 04:
          </p>
          <MathText value="\delta B \;=\; \frac{1}{2\pi\gamma C_0\sqrt T}\cdot\frac{e^{(\tau/T_2^*)^2}\sqrt{\tau + t_\text{dead}}}{\tau}" display />
          <p>
            With no dead time the τ-dependent part is exp((τ/T2*)²)/√τ. Set the
            derivative of its logarithm to zero:
          </p>
          <MathText value="\frac{2\tau}{T_2^{*2}} - \frac{1}{2\tau} \;=\; 0 \quad\Longrightarrow\quad \tau_\text{best} \;=\; \frac{T_2^*}{2}" display />
          <p>
            Shorter waits waste shots on too little phase; longer ones lose
            contrast faster than they gain phase. With dead time, a shot costs
            more than its wait, so a longer wait is cheaper per unit of phase:
            the condition becomes 2τ/T2*² + 1/(2(τ + t<sub>dead</sub>)) = 1/τ,
            and the best wait moves up towards T2*/√2 as t<sub>dead</sub> grows.
          </p>
        </Prose>

        <Figure
          id="best"
          label="Field error against wait"
          caption="T2* = 2 µs, C0 = 0.5, one second in total. With no dead time the curve has its minimum at τ = 1.000 µs, half of T2*, with δB = 14.6 nT. Drag the dead time per shot: at 2 µs the best wait moves to 1.270 µs, and at long dead times it approaches T2*/√2 = 1.414 µs."
        >
          <RamseyBestTime />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="One second of NV magnetometry"
          question="T2* = 2 µs, C0 = 0.5, a total of 1 s and no dead time. Compare the field error at τ = 0.5, 1 and 2 µs."
          steps={[
            { do: 'τ = 1 µs: N = 10⁶ shots, C = 0.5 × exp(−0.25) = 0.389, δB = 1/(2πγ τ C √N) = 14.6 nT.', why: 'The best wait, T2*/2.' },
            { do: 'τ = 0.5 µs: N = 2 × 10⁶, C = 0.470, δB = 17.1 nT.', why: 'Twice the shots, but half the phase per shot.' },
            { do: 'τ = 2 µs: N = 5 × 10⁵, C = 0.184, δB = 21.8 nT.', why: 'More phase per shot, but most of the contrast is gone.' },
          ]}
          answer={<p>The best wait gives 14.6 nT in one second, so η = 14.6 nT/√Hz. Waiting a full T2* is 50% worse. With 2 µs of dead time per shot the best wait is 1.270 µs and δB rises to about 24 nT.</p>}
        />

        <Rail>
          <Takeaway>
            For Gaussian dephasing and fixed total time, the best Ramsey wait is
            T2*/2 with no dead time, rising towards T2*/√2 as dead time grows.
          </Takeaway>
          <Trap
            claim="Always wait as long as the qubit stays coherent."
            truth="Near T2* the contrast falls faster than the phase grows. The best wait is half of T2* here, and the minimum is shallow, so a wait a little off costs little."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="If the decay were exponential, exp(−τ/T2), with no dead time, where would the best wait be?"
          answer="δB ∝ e^{τ/T2}/√τ. The derivative of the logarithm is 1/T2 − 1/(2τ), which is zero at τ = T2/2. The rule of half the decay time holds for this shape too."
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
            A Ramsey sensor turns a field into a phase, a phase into a
            probability, and shots into an error bar: δB = 1/(2πγτC√N). T2*
            limits the wait, an echo trades static fields for oscillating ones,
            and the best wait is about half the decay time.
          </Takeaway>

          <SelfCheck
            question="In one sentence: which three numbers set how small a field one Ramsey shot sequence can resolve?"
            answer="The wait τ (more phase per field), the contrast C (more signal per phase) and the number of shots N (less noise), through δB = 1/(2πγτC√N), with τ itself limited by T2*."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The lab below runs the whole measurement: set a field, take a fringe with real shot noise, fit the field with its error bar, and switch on the echo. The course capstone, the <Link to="/projects/ramsey-magnetometer" className="lesson-link">Ramsey magnetometer project</Link>, builds the same instrument end to end.</>}
        settled={[
          'Turn a field into a detuning and a phase.',
          'Follow π/2, wait, π/2 on the Bloch sphere and as H, Rz(φ), H.',
          'Compute δφ, δB and the sensitivity η from shots, contrast and wait.',
          'Explain T2* as an average and what an echo cancels.',
          'Find the best wait for a given T2*.',
        ]}
        deferred={[
          {
            k: 'The best any measurement can do',
            v: <>1/(C√N) is the error of this estimator. The <LessonLink id="quantum_limits" /> lesson asks what the best possible estimator achieves, through the Fisher information.</>,
          },
          {
            k: 'Beyond independent probes',
            v: <>Entangled probes can beat 1/√N. The <LessonLink id="entangled_probes" /> lesson shows how, and why noise takes most of the gain back.</>,
          },
          {
            k: 'Sensors in use',
            v: <>Magnetometers, clocks and gravimeters built on this sequence are the subject of <LessonLink id="sensors_in_the_field" />.</>,
          },
          {
            k: 'Reading the spin',
            v: <>This chapter treats each shot as a clean 0 or 1, softened only by the contrast C. On a real spin the shot is a count of fluorescence photons, and how a detector turns light into counts is in <LessonLink id="quantum_photodetection" />.</>,
          },
          {
            k: 'Further reading',
            v: 'Ramsey, Physical Review 78, 695 (1950), for the separated oscillatory fields method. Degen, Reinhard and Cappellaro, Reviews of Modern Physics 89, 035002 (2017), the sections on Ramsey and echo sensing protocols and on sensitivity.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

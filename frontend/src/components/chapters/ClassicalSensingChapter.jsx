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
import CsChain from './figures/CsChain.jsx'
import CsResponsivity from './figures/CsResponsivity.jsx'
import CsShot from './figures/CsShot.jsx'
import CsBudget from './figures/CsBudget.jsx'
import CsTelegraph from './figures/CsTelegraph.jsx'
import CsMcWhorter from './figures/CsMcWhorter.jsx'
import CsLockin from './figures/CsLockin.jsx'
import './chapters.css'

/**
 * Classical Sensing and Noise, the first lesson of QTM 08 Introduction to
 * Quantum Sensing (AICTE syllabus lines: "Classical sensing: photodetection"
 * and "Classical noise: Johnson, telegraph and 1/f noise").
 *
 * Follows Saleh and Teich, Fundamentals of Photonics, the chapters on
 * photodetectors and on noise in photodetectors; Horowitz and Hill, The Art
 * of Electronics, on Johnson noise and lock-in detection; and Kogan,
 * Electronic Noise and Fluctuations in Solids, on telegraph and 1/f noise.
 * Johnson noise, spectra and the Allan deviation are taught in
 * statistics_and_noise (QTM 01); this chapter recaps them and uses them.
 *
 * Eight parts on four pages:
 *
 *  - 01 a sensor: transducer, signal, noise, bandwidth Δf = 1/(2τ).
 *  - 02 the photodiode: responsivity R = ηe/hν.
 *  - 03 shot noise √(2eIΔf) and the signal to noise ratio.
 *  - 04 Johnson noise of the load, and the crossover current 2kT/(eR).
 *  - 05 random telegraph noise: one trap, a Lorentzian.
 *  - 06 1/f noise: many traps (McWhorter), in detectors and qubits.
 *  - 07 noise equivalent power, and beating 1/f with a lock-in.
 *  - 08 the chapter on one page.
 *
 * Every number comes from lib/sensing/classicalNoise.js; the chapter test
 * pins the worked examples against it.
 */

const FIGURES = ['chain', 'responsivity', 'shot', 'budget', 'telegraph', 'mcwhorter', 'lockin']

const RECORD = [
  { k: 'Assumes', v: <>The <LessonLink id="statistics_and_noise" /> lesson (Gaussians, Johnson noise, spectra and the Allan deviation) and <LessonLink id="probability_for_quantum" /> (standard deviation, Poisson-like counts).</> },
  { k: 'Figures', v: '7, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'A sensor turns a quantity into a signal. Averaging for a time τ sets the noise bandwidth Δf = 1/(2τ), and white noise grows as √Δf.', rests: '10 nV/√Hz averaged for 1 ms gives 224 nV; for 100 ms, 22.4 nV (Fig. 1).' },
  { claim: 'A photodiode gives a current I = RP with responsivity R = ηe/hν, which grows with wavelength.', rests: '1 mW at 1550 nm with η = 0.8 gives 1.00 mA; at 780 nm with η = 0.9, R is 0.566 A/W (Fig. 2).' },
  { claim: 'Light arrives as photons, so the photocurrent has shot noise √(2eIΔf), and the best classical SNR is I/(2eΔf).', rests: 'Counts with mean N spread by √N. 1 µA in 1 MHz has 0.566 nA of shot noise and an SNR of 64.9 dB (Fig. 3).' },
  { claim: 'The load adds Johnson noise √(4kTΔf/R). Shot noise wins above the crossover current 2kT/(eR).', rests: '51.7 µA on 1 kΩ at 300 K, 51.7 nA on 1 MΩ. 1 µW on 1 kΩ is Johnson limited at 47.7 dB (Fig. 4).' },
  { claim: 'One two-state trap gives random telegraph noise with a Lorentzian spectrum, flat below γ/2π and falling as 1/f² above it.', rests: 'Rates 100 and 300 per second: up a quarter of the time, corner 63.7 Hz (Fig. 5).' },
  { claim: 'Many traps with rates spread evenly in log rate add up to 1/f noise, which longer averaging does not reduce.', rests: 'One trap per decade gives f·S(f) flat to a factor 1.12; two per decade, 1.03 (Fig. 6).' },
  { claim: 'NEP is the light that gives a signal equal to the noise in 1 Hz. A lock-in measures at a modulation frequency above the 1/f corner.', rests: 'Johnson-limited NEP is 4.07 pW/√Hz on 1 kΩ. Moving from 1 Hz to 10 kHz with a 1 kHz corner cuts the noise 30.2 times (Fig. 7).' },
]

export default function ClassicalSensingChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('classical_sensing_and_noise', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="classical_sensing_and_noise"
        title="Classical Sensing and Noise"
        lede="Every quantum sensor is read out by a classical one: a photodiode, a resistor and an amplifier. This lesson follows light into a detector, counts the noise that comes with it, and sets the classical floor that the rest of the course tries to go below."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Turn an averaging time into a noise bandwidth.</li>
            <li>Compute a photodiode&apos;s responsivity and photocurrent.</li>
            <li>Find the shot noise of a current and the best classical signal to noise ratio.</li>
            <li>Find the current above which shot noise beats Johnson noise.</li>
            <li>Read the rates of a telegraph trap off its spectrum.</li>
            <li>Explain how many traps make 1/f noise.</li>
            <li>Compute a noise equivalent power, and use modulation to escape 1/f noise.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-sensor') && (
      <Part
        id="part-sensor"
        index={1}
        eyebrow="What a sensor is"
        title="A quantity, a signal, and the noise beside it"
        lede="A sensor turns the quantity you care about into a signal you can record. Noise is everything else in that signal."
      >
        <Split>
        <Prose>
          <p>
            A sensor has a transducer: the part that turns the quantity you
            want, such as light, a magnetic field or a temperature, into an
            electrical signal. An amplifier makes the signal larger, a filter
            removes what is not wanted, and a reading is recorded.
          </p>
          <p>
            Noise is any random part of the signal that does not come from
            the quantity. It enters at every stage. The question a sensor
            answers is how small a change in the quantity it can tell apart
            from that noise.
          </p>
          <p>
            The filter decides how much noise gets through. Averaging the
            signal for a time τ passes frequencies up to about Δf, the noise
            bandwidth:
          </p>
          <MathText value="\Delta f = \frac{1}{2\tau}" display />
          <p>
            Noise is described by its spectral density: the noise power per
            hertz of bandwidth, taught in the{' '}
            <LessonLink id="statistics_and_noise" /> lesson. For white noise,
            which has the same density at every frequency, the rms noise is
            the density in V/√Hz times √Δf. Averaging longer narrows the
            bandwidth, so the noise falls as one over √τ.
          </p>
        </Prose>

        <Figure
          id="chain"
          label="The measurement chain and its bandwidth"
          caption="A sensor in five stages. Noise can enter at each one; the filter, here the averaging time τ, sets the bandwidth Δf = 1/(2τ) that lets noise through. Choose τ and read the rms noise from a white density of 10 nV/√Hz: 224 nV at 1 ms, 22.4 nV at 100 ms. A hundred times longer gives ten times less noise."
        >
          <CsChain />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Averaging longer"
          question="An amplifier has white noise of 10 nV/√Hz. What is the rms noise if you average for 1 ms, and for 100 ms?"
          steps={[
            { do: 'τ = 1 ms gives Δf = 1/(2 × 0.001) = 500 Hz.', why: 'Δf = 1/(2τ).' },
            { do: 'Noise = 10 nV × √500 = 224 nV.', why: 'White noise: density times √Δf.' },
            { do: 'τ = 100 ms gives Δf = 5 Hz and 10 nV × √5 = 22.4 nV.', why: 'The same two steps.' },
          ]}
          answer={<p>224 nV and 22.4 nV. A hundred times the averaging time cuts white noise ten times, at the price of a slower sensor.</p>}
        />

        <Rail>
          <Takeaway>
            A sensor is a transducer plus noise. Averaging for τ gives a
            bandwidth Δf = 1/(2τ), and white noise grows as √Δf.
          </Takeaway>

          <Trap
            claim="A more sensitive sensor is one with a bigger signal."
            truth="Gain makes the signal and the noise bigger together. What matters is the signal compared with the noise in the bandwidth you use."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="You average four times longer. By how much does white noise fall?"
          answer="Δf falls four times, so the noise, which goes as √Δf, halves."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-photodiode') && (
      <Part
        id="part-photodiode"
        index={2}
        eyebrow="Photodetection"
        title="A photodiode turns photons into electrons"
        lede="Each absorbed photon can free one electron. The current per watt of light is the responsivity."
      >
        <Split>
        <Prose>
          <p>
            A photodiode is a semiconductor junction. A photon whose energy
            is above the material&apos;s band gap can free an electron, and
            the junction sweeps it into the circuit as current.
          </p>
          <p>
            A photon of wavelength λ carries energy hν = hc/λ, where h is
            Planck&apos;s constant and c the speed of light. A beam of power
            P therefore delivers P/hν photons per second.
          </p>
          <p>
            Not every photon frees an electron that reaches the circuit. The
            fraction that does is the quantum efficiency η, a number between
            0 and 1. Each electron carries the charge e. The photocurrent is
            I = RP, with the responsivity
          </p>
          <MathText value="R = \frac{\eta e}{h\nu} = \frac{\eta e \lambda}{hc}" display />
          <p>
            R is in amperes per watt. It grows in proportion to λ: a redder
            photon has less energy, so a watt of red light holds more photons
            than a watt of blue. Silicon detects visible and near infrared
            light up to about 1,100 nm; InGaAs covers the 1,550 nm band used
            in optical fibre.
          </p>
        </Prose>

        <Figure
          id="responsivity"
          label="Responsivity against wavelength"
          caption="The ideal responsivity ηeλ/hc. Dashed: every photon gives an electron, η = 1. Solid: the chosen η. Move λ: R rises in a straight line, because longer wavelengths mean cheaper photons. A real photodiode follows this line only inside its material's band. At 1550 nm with η = 0.8, R is 1.000 A/W."
        >
          <CsResponsivity />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="1 mW at 1550 nm"
          question="1 mW of 1550 nm light falls on an InGaAs photodiode with η = 0.8. Find the photon energy, the photon rate, the responsivity and the photocurrent."
          steps={[
            { do: 'hν = hc/λ = 1.282 × 10⁻¹⁹ J = 0.800 eV.', why: 'Photon energy.' },
            { do: 'Photons per second = 10⁻³ / 1.282 × 10⁻¹⁹ = 7.80 × 10¹⁵.', why: 'P/hν.' },
            { do: 'R = 0.8 × e / hν = 0.8 × 1.250 = 1.000 A/W.', why: 'e/hν is 1.250 A/W at 1550 nm.' },
            { do: 'I = RP = 1.00 mA.', why: 'Current is responsivity times power.' },
          ]}
          answer={<p>0.800 eV, 7.80 × 10¹⁵ photons a second, 1.000 A/W and 1.00 mA. At 780 nm a silicon diode with η = 0.9 has only 0.566 A/W, because each photon carries twice the energy.</p>}
        />

        <Rail>
          <Takeaway>
            R = ηe/hν in A/W, and I = RP. At equal η, R grows in proportion
            to the wavelength.
          </Takeaway>

          <Trap
            claim="A detector with η = 1 gives 1 ampere per watt."
            truth="η = 1 means one electron per photon. How many photons a watt holds depends on λ: η = 1 gives 1.250 A/W at 1550 nm and 0.629 A/W at 780 nm."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Two diodes both have η = 0.8. One is lit at 1550 nm, the other at 775 nm. How do their responsivities compare?"
          answer="R is proportional to λ, so the 775 nm one has half: 0.500 A/W against 1.000 A/W. Each 775 nm photon carries twice the energy, so a watt holds half as many."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-shot') && (
      <Part
        id="part-shot"
        index={3}
        eyebrow="Shot noise"
        title="Light comes in photons, and the count fluctuates"
        lede="Even a perfectly steady beam delivers a random number of photons in each window. That randomness is shot noise."
      >
        <Split>
        <Prose>
          <p>
            Photons in a steady laser beam arrive independently of each
            other. The number counted in a fixed window follows a Poisson
            distribution. If the mean is N, the standard deviation is √N,
            the same spread you met for counts in the{' '}
            <LessonLink id="probability_for_quantum" /> lesson.
          </p>
          <p>
            The relative spread √N/N = 1/√N falls as the count grows. Fig. 3
            shows 2,000 counting windows with mean 100: the measured
            standard deviation is 10.02, against √100 = 10.
          </p>
          <p>
            Each counted photoelectron is a pulse of charge e in the current.
            Turned into a current measured in a bandwidth Δf, the Poisson
            spread becomes the shot noise:
          </p>
          <MathText value="i_{\text{shot}} = \sqrt{2 e I \Delta f}" display />
          <p>
            The signal to noise ratio, SNR, compares the signal with the
            noise. As a ratio of powers it is (I/i<sub>n</sub>)², often
            quoted in decibels, 10 log<sub>10</sub>(SNR). When shot noise is
            the only noise,
          </p>
          <MathText value="\text{SNR} = \frac{I^2}{2eI\Delta f} = \frac{I}{2e\Delta f}" display />
          <p>
            This is the shot noise limit: the best a classical measurement of
            light can do. It is not a fault of the detector. It comes from
            the light being made of photons.
          </p>
        </Prose>

        <Figure
          id="shot"
          label="Poisson counts spread by √N"
          caption="2,000 seeded counting windows with mean N. The bars are how often each count occurred; the cyan bar under them is the mean plus or minus one standard deviation. Choose N: the spread is close to √N each time (3.13 for 10, 10.02 for 100, 31.92 for 1,000), so the relative spread falls as 1/√N."
        >
          <CsShot />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The shot-noise-limited SNR of 1 µW"
          question="1 µW of 1550 nm light falls on the η = 0.8 diode. In a 1 MHz bandwidth, what is the shot noise, and what is the best possible SNR?"
          steps={[
            { do: 'I = 1.000 A/W × 1 µW = 1.00 µA.', why: 'I = RP.' },
            { do: 'i = √(2 × 1.602 × 10⁻¹⁹ × 10⁻⁶ × 10⁶) = 0.566 nA.', why: 'Shot noise √(2eIΔf).' },
            { do: 'SNR = I/(2eΔf) = 3.12 × 10⁶.', why: 'Signal power over shot noise power.' },
            { do: '10 log₁₀(3.12 × 10⁶) = 64.9 dB.', why: 'In decibels.' },
          ]}
          answer={<p>0.566 nA of noise on a 1 µA signal, an SNR of 64.9 dB. A thousand times more light, 1 mW, gives 94.9 dB: 30 dB more.</p>}
        />

        <Rail>
          <Takeaway>
            Shot noise √(2eIΔf) comes from photons arriving at random. The
            shot noise limit is SNR = I/(2eΔf), which grows in proportion to
            the light.
          </Takeaway>

          <Trap
            claim="A better detector removes shot noise."
            truth="A perfect detector with η = 1 still counts a Poisson number of photons. Shot noise belongs to the light. Only a quantum state of light, such as squeezed light, can go below it."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="You make the light 100 times brighter. What happens to the shot noise and to the SNR?"
          answer="The shot noise grows as √I, so ten times. The signal grows a hundred times, so the SNR as a power ratio grows a hundred times: 20 dB more."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-johnson') && (
      <Part
        id="part-johnson"
        index={4}
        eyebrow="Johnson noise"
        title="The resistor adds its own noise, and only light can beat it"
        lede="The photocurrent is read across a load. Thermal motion in the load adds noise that does not depend on the light at all."
      >
        <Split>
        <Prose>
          <p>
            The simplest readout turns the photocurrent into a voltage
            across a load resistor R. Electrons in any resistor move
            randomly with the temperature T. That motion is Johnson noise,
            √(4kTRΔf) as a voltage, from the{' '}
            <LessonLink id="statistics_and_noise" /> lesson. Divided by R, it
            is a noise current:
          </p>
          <MathText value="i_{\text{J}} = \sqrt{\frac{4 k T \Delta f}{R}}" display />
          <p>
            Here k is Boltzmann&apos;s constant. A larger load makes the
            Johnson noise current smaller. Johnson noise does not grow with
            the light, but shot noise does, as √I. So at low light Johnson
            noise is larger, and above some current shot noise is. The two
            are equal when 2eI = 4kT/R, at the crossover current
          </p>
          <MathText value="I_\times = \frac{2kT}{eR}" display />
          <p>
            Above I<sub>×</sub> the detector is shot noise limited: its
            noise comes from the light, not the electronics. Below it, more
            light or a quieter readout helps.
          </p>
        </Prose>

        <Figure
          id="budget"
          label="The noise budget of a photodiode"
          caption="Noise current in a 1 MHz bandwidth against photocurrent, both on log axes. Cyan: shot noise, rising as √I. Dashed: Johnson noise of the load, flat. Accent: the total, their quadrature sum. The dot is the crossover current 2kT/(eR). Raise the load or cool it: the dashed line drops and the crossover moves left, from 51.7 µA on 1 kΩ at 300 K to 51.7 nA on 1 MΩ."
        >
          <CsBudget />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Is this detector shot noise limited?"
          question="The 1 µA photocurrent of part 03 is read across 1 kΩ at 300 K in 1 MHz. Find the Johnson noise, the total noise and the SNR. Then repeat with a 1 MΩ load."
          steps={[
            { do: 'iJ = √(4 × 1.381 × 10⁻²³ × 300 × 10⁶ / 10³) = 4.07 nA.', why: 'Johnson current.' },
            { do: 'Total = √(4.07² + 0.566²) nA = 4.11 nA. SNR = (1 µA / 4.11 nA)² = 47.7 dB.', why: 'Independent noises add in quadrature.' },
            { do: 'I× = 2kT/(eR) = 51.7 µA, far above 1 µA: Johnson limited.', why: 'Compare with the crossover.' },
            { do: 'On 1 MΩ: iJ = 0.129 nA, total 0.581 nA, SNR 64.7 dB. Now I× = 51.7 nA.', why: 'A thousand times the load, √1000 less current noise.' },
          ]}
          answer={<p>On 1 kΩ the SNR is 47.7 dB, 17 dB below the shot noise limit. On 1 MΩ it is 64.7 dB, within 0.2 dB of the limit.</p>}
        />

        <Rail>
          <Takeaway>
            Johnson noise √(4kTΔf/R) is set by the load. Shot noise wins
            above I× = 2kT/(eR), and a detector there is shot noise limited.
          </Takeaway>

          <RealWorld title="Why not always use a huge load?">
            A photodiode has capacitance, about 10 pF for a small one. With a
            1 MΩ load the RC time limits the bandwidth to 1/(2πRC) = 15.9 kHz.
            A transimpedance amplifier gives a large effective gain without
            that RC limit, which is why it is the standard photodiode
            readout.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="You cool the 1 kΩ load from 300 K to 4 K. By what factor does its Johnson current fall, and where is the new crossover?"
          answer="Johnson current goes as √T, so it falls by √75 = 8.66. The crossover 2kT/(eR) falls 75 times, to 0.689 µA, so the 1 µA signal is now shot noise limited."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-telegraph') && (
      <Part
        id="part-telegraph"
        index={5}
        eyebrow="Telegraph noise"
        title="One trap that switches on and off"
        lede="A single defect that grabs and releases an electron makes a signal that jumps between two levels at random."
      >
        <Split>
        <Prose>
          <p>
            Some noise is not a sum of many tiny events. A single defect in a
            semiconductor or an oxide, called a trap, can capture an
            electron and later release it. While it holds the electron, the
            current or voltage nearby shifts by a fixed amount Δ.
          </p>
          <p>
            The result is random telegraph noise: a signal that jumps
            between two levels. It jumps up at rate γ<sub>u</sub> and down at
            rate γ<sub>d</sub>. A rate is the chance per second of a jump, so
            the mean time spent up is 1/γ<sub>d</sub> and the mean time spent
            down is 1/γ<sub>u</sub>. The fraction of time up is
            p = γ<sub>u</sub>/(γ<sub>u</sub> + γ<sub>d</sub>).
          </p>
          <p>
            Write γ = γ<sub>u</sub> + γ<sub>d</sub>. The spectrum of a
            telegraph signal is a Lorentzian:
          </p>
          <MathText value="S(f) = \frac{4\Delta^2 p(1-p)\,\gamma}{\gamma^2 + (2\pi f)^2}" display />
          <p>
            It is flat below the corner frequency f<sub>c</sub> = γ/2π and
            falls as 1/f² above it. Reading the corner off a measured
            spectrum gives the total switching rate of the trap.
          </p>
        </Prose>

        <Figure
          id="telegraph"
          label="A telegraph trace and its Lorentzian spectrum"
          caption="Top: 0.2 s of a seeded trace that jumps up at rate γu and down at rate γd. Bottom: its spectrum on log axes, flat at low frequency and falling as 1/f² above the corner γ/2π (cyan dot, where it has dropped to half). Start at γu = 100 and γd = 300 per second: the trace is up a quarter of the time and the corner is 63.7 Hz. Raise both rates and the corner moves right."
        >
          <CsTelegraph />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Reading a trap"
          question="A trap jumps up at 100 per second and down at 300 per second. Find the time it spends up, the mean dwell times and the corner frequency. A seeded 2 s trace of it is up 0.239 of the time and switches 284 times. Is that reasonable?"
          steps={[
            { do: 'p = 100/(100 + 300) = 0.25.', why: 'Fraction of time up.' },
            { do: 'Dwell up 1/300 s = 3.33 ms; dwell down 1/100 s = 10 ms.', why: 'A rate is jumps per second.' },
            { do: 'fc = 400/2π = 63.7 Hz.', why: 'The corner is γ/2π.' },
            { do: 'Expected switches in 2 s: 2 × 2 × 100 × 300/400 = 300.', why: 'Each up and down pair takes 13.3 ms on average.' },
          ]}
          answer={<p>Up a quarter of the time, corner 63.7 Hz. A 2 s trace holds only about 150 visits up, so 0.239 and 284 are within the scatter of a single run.</p>}
        />

        <Rail>
          <Takeaway>
            One trap gives telegraph noise: two levels, up a fraction
            γu/(γu + γd) of the time, with a Lorentzian spectrum whose corner
            is (γu + γd)/2π.
          </Takeaway>

          <Trap
            claim="Telegraph noise is just another white noise."
            truth="Its spectrum is flat only below the corner and falls as 1/f² above it. It also has a shape in time: a reading can sit at one level for many milliseconds, which white noise never does."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Both rates are 200 per second. What fraction of time is the trap up, and where is the corner?"
          answer="p = 200/400 = 0.5, and γ = 400 per second as before, so the corner is still 63.7 Hz. The low-frequency level 4p(1 − p)/γ rises from 0.001875 to 0.0025 per Δ²."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-flicker') && (
      <Part
        id="part-flicker"
        index={6}
        eyebrow="1/f noise"
        title="Many traps add up to 1/f"
        lede="A real device holds many traps with very different rates. Their Lorentzians add up to a spectrum that falls as 1/f."
      >
        <Split>
        <Prose>
          <p>
            1/f noise, also called flicker noise, has a spectral density that
            falls as one over the frequency. It appears in almost every
            device: resistors, transistors, photodiodes, lasers and qubits.
          </p>
          <p>
            McWhorter&apos;s model explains it with traps. Each trap gives a
            Lorentzian with its own corner. If the traps&apos; rates are
            spread evenly on a log scale, so there are about as many between
            1 and 10 per second as between 1,000 and 10,000, the
            Lorentzians fill in each other&apos;s gaps. Between the slowest
            and fastest corners their sum falls as 1/f.
          </p>
          <p>
            Fig. 6 tests this with traps spread from 1 to 10⁴ per second. For
            a pure 1/f spectrum, f·S(f) is constant. One trap gives f·S(f)
            that varies by a factor 5.05 across the band. One trap per decade
            of rate (5 traps) brings it to 1.12, and two per decade (9 traps)
            to 1.03.
          </p>
          <p>
            1/f noise has a property the{' '}
            <LessonLink id="statistics_and_noise" /> lesson showed with the
            Allan deviation: averaging longer does not reduce it. The Allan
            deviation of 1/f noise is flat. In superconducting qubits,
            two-level defects in the junction oxide and on surfaces act as
            these traps, making the qubit frequency and T1 wander over time.
          </p>
        </Prose>

        <Figure
          id="mcwhorter"
          label="Many Lorentzians make 1/f"
          caption="Traps with rates spread evenly in log rate from 1 to 10⁴ per second. Faint: each trap's Lorentzian. Accent: their sum. Dashed: a pure 1/f line. In the shaded band, 1.6 Hz to 160 Hz, the readout gives the largest f·S(f) over the smallest: 1 means pure 1/f. Choose 1, 3, 5 and 9 traps and watch the steps in the sum smooth out."
        >
          <CsMcWhorter />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="How many traps make 1/f?"
          question="Traps have rates spread evenly in log rate from 1 to 10⁴ per second. How close is their summed spectrum to 1/f in the middle band for 1, 3, 5 and 9 traps?"
          steps={[
            { do: '1 trap: f·S(f) varies by 5.05 across the band.', why: 'A single Lorentzian bends from flat to 1/f².' },
            { do: '3 traps (one every two decades): 2.61.', why: 'The gaps between corners still show.' },
            { do: '5 traps (one per decade): 1.12.', why: 'Each decade has its own corner.' },
            { do: '9 traps (two per decade): 1.03.', why: 'Within 3% of a pure 1/f.' },
          ]}
          answer={<p>About one trap per decade of rate already gives 1/f to within 12%. A real device has thousands, so its 1/f is smooth.</p>}
        />

        <Rail>
          <Takeaway>
            1/f noise is many Lorentzians with rates spread evenly in log
            rate. Its Allan deviation is flat, so averaging longer does not
            reduce it.
          </Takeaway>

          <RealWorld title="1/f in qubits">
            The <LessonLink id="ramsey_interferometry" /> lesson measures a
            qubit&apos;s phase over a wait time. Slow 1/f wandering of the
            qubit frequency is what makes its fringes fade, and the echo
            sequences there are partly a way of filtering it out.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="A white noise and a 1/f noise have the same Allan deviation at 1 s. Which is smaller at 100 s?"
          answer="The white noise. Its Allan deviation falls as 1/√τ, ten times smaller at 100 s. The 1/f noise stays flat."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-lockin') && (
      <Part
        id="part-lockin"
        index={7}
        eyebrow="NEP and the lock-in"
        title="The smallest light you can see, and how to measure above 1/f"
        lede="Noise equivalent power puts a detector's noise in units of light. A lock-in moves a slow signal to a frequency where the noise is lower."
      >
        <Split>
        <Prose>
          <p>
            The noise equivalent power, NEP, is the optical power whose
            photocurrent equals the noise current in a 1 Hz bandwidth:
          </p>
          <MathText value="\text{NEP} = \frac{i_n / \sqrt{\Delta f}}{R}" display />
          <p>
            It is in W/√Hz. A smaller NEP is a better detector. Dividing the
            square root of the detector area by NEP gives the specific
            detectivity D*, which compares detectors of different sizes.
          </p>
          <p>
            Many signals are slow: a temperature, a field, an absorption that
            changes over seconds. At those frequencies 1/f noise is far above
            the white floor. Write the noise density as
            S(f) = S<sub>w</sub>(1 + f<sub>c</sub>/f), where f<sub>c</sub> is
            the corner at which 1/f noise equals the white floor.
          </p>
          <p>
            A lock-in amplifier escapes it. You modulate the signal at a
            frequency f<sub>m</sub> above the corner, for example by chopping
            the light. The lock-in multiplies the detector output by a
            reference at f<sub>m</sub> and averages. Only the part of the
            output at f<sub>m</sub> survives, in a narrow bandwidth set by the
            averaging. The signal is measured where the noise is S(f<sub>m</sub>),
            not S near zero frequency.
          </p>
        </Prose>

        <Figure
          id="lockin"
          label="Modulation moves the signal above the 1/f corner"
          caption="Noise density S(f)/Sw with a 1/f corner at 1 kHz, on log axes. The grey dot is a slow signal near 1 Hz, where the noise is 1,001 times the white floor. Move the modulation frequency fm (cyan dot): above the corner the density settles to the floor. At 10 kHz the rms noise is 30.2 times lower than at 1 Hz; at 100 Hz, only 9.5 times."
        >
          <CsLockin />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="NEP and a lock-in measurement"
          question="(a) What is the Johnson-limited NEP of a diode with R = 1 A/W on a 1 kΩ load at 300 K? (b) A preamplifier has 10 nV/√Hz of white noise with a 1/f corner at 1 kHz. Compare measuring a slow signal at 1 Hz with chopping it at 10 kHz, both with a lock-in time constant of 100 ms."
          steps={[
            { do: 'NEP = √(4kT/R) / R = 4.07 pA/√Hz / (1 A/W) = 4.07 pW/√Hz.', why: 'Johnson current density over responsivity.' },
            { do: 'A 100 ms single-pole filter has a bandwidth 1/(4 × 0.1) = 2.5 Hz.', why: 'The lock-in output filter sets Δf.' },
            { do: 'At 1 Hz: 10 nV × √1001 = 316 nV/√Hz, so 500 nV in 2.5 Hz.', why: 'S(f) = Sw(1 + fc/f).' },
            { do: 'At 10 kHz: 10 nV × √1.1 = 10.5 nV/√Hz, so 16.6 nV in 2.5 Hz.', why: 'Above the corner, close to the floor.' },
          ]}
          answer={<p>NEP is 4.07 pW/√Hz (0.129 pW/√Hz on 1 MΩ). Chopping at 10 kHz cuts the noise from 500 nV to 16.6 nV, a factor of 30.2.</p>}
        />

        <Rail>
          <Takeaway>
            NEP = (noise current per √Hz)/R. A lock-in measures a signal
            modulated at fm, where the noise density is S(fm) rather than the
            1/f noise near zero frequency.
          </Takeaway>

          <Trap
            claim="A lock-in removes the noise."
            truth="It removes noise at other frequencies. The noise at fm, in the lock-in's bandwidth, is still there. Choosing fm above the 1/f corner and a long time constant is what makes that remainder small."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="With the same 1 kHz corner, you can only chop at 100 Hz. How much lower is the noise than at 1 Hz?"
          answer="√(1001/11) = 9.54 times lower. Below the corner the 1/f part is still ten times the floor, so you gain much less than at 10 kHz."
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
            Light is read as a current with shot noise √(2eIΔf). The readout
            adds Johnson noise, traps add telegraph and 1/f noise, and the
            shot noise limit I/(2eΔf) is the classical floor.
          </Takeaway>

          <SelfCheck
            question="What photocurrent gives a shot-noise-limited SNR of 60 dB in 1 MHz?"
            answer="SNR = I/(2eΔf) = 10⁶, so I = 2 × 1.602 × 10⁻¹⁹ × 10⁶ × 10⁶ = 0.320 µA."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below sets up a photodiode bench with every noise term, a telegraph trap with its spectrum, and a lock-in against a 1/f corner. Next in the course is <LessonLink id="ramsey_interferometry" />, the first quantum sensor: a qubit that turns a field into a phase.</>}
        settled={[
          'Turn an averaging time into a bandwidth.',
          'Compute responsivity and photocurrent.',
          'Find shot noise and the shot noise limit on SNR.',
          'Find the crossover between Johnson and shot noise.',
          'Read a telegraph trap off its spectrum.',
          'Explain 1/f noise as many traps, and beat it with a lock-in.',
        ]}
        deferred={[
          {
            k: 'Below the shot noise limit',
            v: <>Shot noise is the limit for light in a classical state. The <LessonLink id="states_of_light" /> lesson shows squeezed light, whose noise in one quadrature is below it, and <LessonLink id="quantum_photodetection" /> treats the detector itself as a quantum measurement.</>,
          },
          {
            k: 'The best possible estimate',
            v: <>How small a signal any measurement can resolve, given its noise, is a question about Fisher information. The <LessonLink id="quantum_limits" /> lesson answers it, classically and quantum mechanically.</>,
          },
          {
            k: 'Further reading',
            v: 'B. E. A. Saleh and M. C. Teich, Fundamentals of Photonics, 3rd ed., the chapters on photodetectors and on noise in photodetectors. P. Horowitz and W. Hill, The Art of Electronics, 3rd ed., the sections on noise and on lock-in detection. Sh. Kogan, Electronic Noise and Fluctuations in Solids, the chapters on random telegraph noise and 1/f noise. A. L. McWhorter, 1/f noise and germanium surface properties (1957). V. B. Braginsky and F. Ya. Khalili, Quantum Measurement, for where classical noise meets the quantum limit.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

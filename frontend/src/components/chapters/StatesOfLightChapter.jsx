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
import SlField from './figures/SlField.jsx'
import SlFock from './figures/SlFock.jsx'
import SlPoisson from './figures/SlPoisson.jsx'
import SlThermal from './figures/SlThermal.jsx'
import SlBunching from './figures/SlBunching.jsx'
import SlEllipse from './figures/SlEllipse.jsx'
import SlSqueezedNumbers from './figures/SlSqueezedNumbers.jsx'
import SlLoss from './figures/SlLoss.jsx'
import './chapters.css'

/**
 * States of Light, QTM 08 Introduction to Quantum Sensing (AICTE syllabus:
 * "States of light: Fock, coherent, squeezed").
 *
 * Follows Gerry and Knight, Introductory Quantum Optics (the chapters on field
 * quantisation, coherent states and nonclassical light), Loudon, The Quantum
 * Theory of Light, and Walls and Milburn, Quantum Optics. The LIGO numbers
 * are from Aasi et al., Nature Photonics 7, 613 (2013) and Tse et al., PRL
 * 123, 231107 (2019).
 *
 * Notation, shared with phase_space_and_tomography and quantum_photodetection:
 * x = (a + a†)/√2, p = (a − a†)/(i√2), vacuum Var(x) = Var(p) = ½; a squeezed
 * state has Var(x) = e^(−2r)/2; squeezing in dB is 10 log10(e^(2r)).
 *
 * Nine parts on four pages:
 *
 *  - 01 one mode of light is a harmonic oscillator.
 *  - 02 Fock states: n photons, no average field.
 *  - 03 coherent states: Poisson numbers and shot noise.
 *  - 04 thermal light: Bose-Einstein numbers.
 *  - 05 bunching and g2(0).
 *  - 06 quadratures and the vacuum circle.
 *  - 07 squeezed states.
 *  - 08 loss, and squeezed light in LIGO.
 *  - 09 the chapter on one page.
 *
 * Every number comes from lib/sensing/lightStates.js; the chapter test pins
 * the worked examples against it.
 */

const FIGURES = ['field', 'fock', 'poisson', 'thermal', 'bunching', 'ellipse', 'squeezed', 'loss']

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="statistics_and_noise" /> (the Bose-Einstein occupation), <LessonLink id="wave_equation" /> (a mode of the field), <LessonLink id="quantum_harmonic_oscillator" /> (ladder operators and coherent states), and from this course <LessonLink id="classical_sensing_and_noise" /> (shot noise).</> },
  { k: 'Figures', v: '8, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Eight worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'One mode of light is a harmonic oscillator. Its quanta are photons, and its field is proportional to x cos ωt + p sin ωt.', rests: 'The mode has the oscillator Hamiltonian ħω(a†a + ½). Even the vacuum has field noise, Var(x) = ½ (Fig. 1).' },
  { claim: 'A Fock state |n⟩ holds exactly n photons, and its average field is zero.', rests: '⟨n|a|n⟩ = 0, while Var(x) = n + ½ grows with n (Fig. 2).' },
  { claim: 'A coherent state, ideal laser light, has Poisson photon numbers: variance equal to the mean, so Δn/n̄ = 1/√n̄.', rests: 'For |α| = 2, mean and variance 4. A 1 mW beam at 1550 nm delivers 7.8 × 10⁹ photons in 1 µs, ±0.0011% (Fig. 3).' },
  { claim: 'Thermal light has Bose-Einstein numbers, p(n) = n̄ⁿ/(1 + n̄)ⁿ⁺¹, with variance n̄ + n̄².', rests: 'At n̄ = 4 the variance is 20, against 4 for a laser with the same mean (Fig. 4).' },
  { claim: 'g2(0) = ⟨n(n − 1)⟩/n̄² is 2 for thermal light, 1 for coherent light and 1 − 1/n for |n⟩. Below 1 is impossible for classical light.', rests: 'A single-photon source has g2(0) = 0: two detectors behind a beam splitter never click together (Fig. 5).' },
  { claim: 'Quadratures obey Var(x) Var(p) ≥ ¼. The vacuum and coherent states sit at ½ each, a circle.', rests: '[x, p] = i and the uncertainty relation. A coherent state is the vacuum circle moved to (√2 Re α, √2 Im α) (Fig. 6).' },
  { claim: 'A squeezed state has Var(x) = e⁻²ʳ/2 and Var(p) = e²ʳ/2. Squeezed vacuum holds only even photon numbers.', rests: '6 dB is r = 0.691: Var(x) = 0.126, Var(p) = 1.99, mean 0.558 photons (Fig. 7).' },
  { claim: 'Loss η replaces the lost part with vacuum, V → ηV + (1 − η)/2, so squeezing can never exceed 10 log₁₀(1/(1 − η)).', rests: '6 dB through η = 0.6 leaves 2.59 dB; the ceiling is 3.98 dB (Fig. 8).' },
]

export default function StatesOfLightChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('states_of_light', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="states_of_light"
        title="States of Light"
        lede="Two beams can have the same brightness and still be different kinds of light. A laser, a light bulb and a single-photon source differ in how their photons are counted and in how noisy their field is. Quantum sensors are built on those differences, and squeezed light, which is quieter than the vacuum in one direction, already makes the LIGO gravitational wave detectors more sensitive."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Explain why one mode of light is a harmonic oscillator and what a photon is.</li>
            <li>Give the photon-number statistics of Fock, coherent and thermal light.</li>
            <li>Compute the shot noise of a laser beam from its power.</li>
            <li>Compute g2(0) and say what bunching and anti-bunching mean.</li>
            <li>Describe a state by its quadratures and its noise ellipse.</li>
            <li>Convert squeezing between r and decibels, and find its photon numbers.</li>
            <li>Predict how much squeezing survives a loss.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-mode') && (
      <Part
        id="part-mode"
        index={1}
        eyebrow="One mode of light"
        title="Light in one mode is a harmonic oscillator"
        lede="Every result in this lesson comes from one fact: a single mode of the electromagnetic field has the same Hamiltonian as the oscillator you already know."
      >
        <Split>
        <Prose>
          <p>
            A mode is one pattern of the field that oscillates at one
            frequency ω. The <LessonLink id="wave_equation" /> lesson found
            these patterns: standing waves in a cavity, or a travelling wave
            in a beam. Classically, the strength of one mode is described by
            two numbers, the amplitudes of its cos ωt and sin ωt parts.
          </p>
          <p>
            In quantum mechanics those two amplitudes become operators. The
            energy of the mode, electric plus magnetic, has exactly the form
            of the <LessonLink id="quantum_harmonic_oscillator" /> Hamiltonian:
          </p>
          <MathText value="H = \hbar\omega\left(a^\dagger a + \tfrac{1}{2}\right)" display />
          <p>
            Here a and a† are the lowering and raising operators. A photon is
            one quantum of the mode: the state |n⟩ holds n photons, each
            carrying energy ħω. The two field amplitudes are the quadratures
          </p>
          <MathText value="x = \frac{a + a^\dagger}{\sqrt{2}}, \qquad p = \frac{a - a^\dagger}{i\sqrt{2}}, \qquad [x, p] = i" display />
          <p>
            They are not position and momentum of any particle. They are the
            in-phase and out-of-phase parts of the field: at a fixed point the
            electric field is proportional to x cos ωt + p sin ωt.
          </p>
          <p>
            Because x and p do not commute, neither can be exactly zero. Even
            the vacuum |0⟩, a mode with no photons, has Var(x) = Var(p) = ½.
            This is vacuum noise. Fig. 1 shows it as a band of constant width
            around a field that averages to zero.
          </p>
        </Prose>

        <Figure
          id="field"
          label="The field of one mode over a cycle"
          caption="The solid curve is the average field over one cycle of ωt; the shaded band is one standard deviation either side. Vacuum: no average field, a band of width 0.71 that never closes. Coherent, |α| = 2: a clean sine wave carrying the same band. Fock, n = 1: still no average field, but a wider band, 1.22. Squeezed, 6 dB: no average field, and a band that pinches to 0.35 at 0° and 180° and swells to 1.41 at 90°."
        >
          <SlField />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Counting the photons in a laser beam"
          question="A laser delivers 1 mW at a wavelength of 1550 nm, the telecom band. How much energy does one photon carry, and how many photons arrive per second?"
          steps={[
            { do: 'f = c/λ = 3.00 × 10⁸ / 1.55 × 10⁻⁶ = 1.93 × 10¹⁴ Hz.', why: 'Frequency from wavelength.' },
            { do: 'hf = 6.626 × 10⁻³⁴ × 1.93 × 10¹⁴ = 1.28 × 10⁻¹⁹ J, which is 0.80 eV.', why: 'The energy of one quantum of the mode.' },
            { do: 'Photons per second = P/hf = 10⁻³ / 1.28 × 10⁻¹⁹ = 7.8 × 10¹⁵.', why: 'Power is energy per second.' },
          ]}
          answer={<p>One photon carries 0.80 eV, and the beam delivers 7.8 × 10¹⁵ photons each second. Part 03 asks how much that count fluctuates.</p>}
        />

        <Rail>
          <Takeaway>
            One mode of light is an oscillator, H = ħω(a†a + ½). Its
            quadratures x and p are the field&apos;s cos and sin parts, and
            even the vacuum has Var(x) = Var(p) = ½.
          </Takeaway>

          <Trap
            claim="Vacuum means there is no field at all."
            truth="The average field of the vacuum is zero, but its spread is not. Every measurement of a quadrature on the vacuum gives a random value with variance ½. That noise rides on every beam, and part 03 shows it is the shot noise of a laser."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="How many photons per second are in 1 mW of green light at 532 nm? Is that more or fewer than at 1550 nm?"
          answer="hf = hc/λ = 3.73 × 10⁻¹⁹ J, so 10⁻³/3.73 × 10⁻¹⁹ = 2.7 × 10¹⁵ per second. Fewer: each green photon carries more energy, so the same power needs fewer of them."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-fock') && (
      <Part
        id="part-fock"
        index={2}
        eyebrow="Fock states"
        title="Exactly n photons, and no average field"
        lede="The number states of the oscillator are the states of light with a definite number of photons. They are the hardest states of light to make."
      >
        <Split>
        <Prose>
          <p>
            A Fock state |n⟩ is an eigenstate of the number operator a†a with
            eigenvalue n. Count its photons and you get n every time: the
            photon-number variance is zero.
          </p>
          <p>
            Its average field is zero. The lowering operator moves |n⟩ to
            |n − 1⟩, which is orthogonal to |n⟩, so ⟨n|a|n⟩ = 0 and
            therefore ⟨x⟩ = ⟨p⟩ = 0. The field still fluctuates, and more than
            the vacuum does:
          </p>
          <MathText value="\mathrm{Var}(x) = \mathrm{Var}(p) = n + \tfrac{1}{2}" display />
          <p>
            This is the same ⟨ξ²⟩ = n + ½ as in the oscillator lesson. A Fock
            state has a definite energy and a completely undefined phase: the
            field is equally likely to point any way in its cycle, so it
            averages away.
          </p>
          <p>
            Making one is hard. A laser does not do it. Single-photon sources
            instead use one emitter that can release only one photon at a
            time: a quantum dot, a trapped atom or ion, or a colour centre in
            diamond. Another method is heralding: a crystal makes photons in
            pairs, and detecting one announces that its partner is a single
            photon.
          </p>
        </Prose>

        <Figure
          id="fock"
          label="A Fock state"
          caption="One bar at n: the photon number is certain. Raise n. The mean field ⟨x⟩ stays at 0.00, while the field noise Var(x) = n + ½ grows: 0.5 for the vacuum, 1.5 for one photon, 10.5 for ten."
        >
          <SlFock />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The field of one photon"
          question="For the one-photon state |1⟩, find the photon-number mean and variance, ⟨x⟩, and Var(x). Compare Var(x) with the vacuum."
          steps={[
            { do: 'a†a|1⟩ = 1·|1⟩, so the mean is 1 and the variance 0.', why: '|1⟩ is an eigenstate of a†a.' },
            { do: 'a|1⟩ = |0⟩, so ⟨1|a|1⟩ = ⟨1|0⟩ = 0, and ⟨x⟩ = 0.', why: 'x is a combination of a and a†.' },
            { do: 'Var(x) = ⟨x²⟩ = 1 + ½ = 1.5.', why: '⟨x²⟩ = n + ½ in |n⟩.' },
            { do: '1.5/0.5 = 3.', why: 'Against the vacuum.' },
          ]}
          answer={<p>Exactly one photon, zero average field, and field noise three times the vacuum&apos;s. A definite number of photons means an undefined phase.</p>}
        />

        <Rail>
          <Takeaway>
            |n⟩ has exactly n photons (variance 0) and zero average field,
            with Var(x) = n + ½. Fock states come from single emitters or
            heralding, not from lasers.
          </Takeaway>

          <RealWorld title="Where single photons are used">
            Single-photon sources feed quantum key distribution (the{' '}
            <LessonLink id="quantum_key_distribution" /> lesson) and photonic
            quantum computing (the <LessonLink id="photonic_computing" />{' '}
            lesson), where a stray second photon is an error.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="A state is an equal superposition (|0⟩ + |1⟩)/√2. Is its average field zero?"
          answer="No. ⟨a⟩ = ½⟨0|a|1⟩ = ½, so ⟨x⟩ = (⟨a⟩ + ⟨a†⟩)/√2 = 1/√2 ≈ 0.71. Mixing neighbouring photon numbers gives the field a phase. Only a state with a single definite n has ⟨x⟩ = 0 for certain."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-coherent') && (
      <Part
        id="part-coherent"
        index={3}
        eyebrow="Coherent states"
        title="Laser light, Poisson photons and shot noise"
        lede="An ideal laser produces a coherent state. Its field is a clean wave, and its photon count fluctuates in the most random way possible."
      >
        <Split>
        <Prose>
          <p>
            A coherent state |α⟩ is an eigenstate of the lowering operator:
            a|α⟩ = α|α⟩, where α is a complex number. The oscillator lesson
            showed that its centre follows the classical orbit. For light,
            that centre is a classical field of amplitude |α| and phase θ,
            where α = |α|e<sup>iθ</sup>. Its quadratures have means
          </p>
          <MathText value="\langle x\rangle = \sqrt{2}\,|\alpha|\cos\theta, \qquad \langle p\rangle = \sqrt{2}\,|\alpha|\sin\theta" display />
          <p>
            and the vacuum noise, Var(x) = Var(p) = ½, unchanged.
          </p>
          <p>
            Its photon number is not definite. Counting photons gives a
            Poisson distribution with mean n̄ = |α|²:
          </p>
          <MathText value="p(n) = e^{-|\alpha|^2}\,\frac{|\alpha|^{2n}}{n!}, \qquad \mathrm{Var}(n) = \bar n" display />
          <p>
            Poisson statistics is what independent random arrivals give. The
            variance equals the mean, so the spread is √n̄ and the relative
            spread is
          </p>
          <MathText value="\frac{\Delta n}{\bar n} = \frac{1}{\sqrt{\bar n}}" display />
          <p>
            This is shot noise, the floor the{' '}
            <LessonLink id="classical_sensing_and_noise" /> lesson met in a
            photodiode. Quantum optics says where it comes from: the vacuum
            noise that every coherent state carries. A brighter beam has a
            smaller relative noise, but only as one over the square root of
            the photon number.
          </p>
        </Prose>

        <Figure
          id="poisson"
          label="Photon numbers of a coherent state"
          caption="Bars: p(n) for a coherent state, Poisson with mean |α|². At |α| = 2 the mean and variance are both 4, so Δn = 2 and Δn/n̄ = 0.50. Raise |α| to 4: the mean becomes 16 and the bars spread to Δn = 4, but the relative noise halves to 0.25. Relative noise falls as 1/|α| = 1/√n̄."
        >
          <SlPoisson />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The shot noise of a 1 mW beam"
          question="The 1 mW, 1550 nm beam of part 01 is counted for 1 µs. What are the mean count, its spread, and the relative spread?"
          steps={[
            { do: 'n̄ = 7.8 × 10¹⁵ s⁻¹ × 10⁻⁶ s = 7.8 × 10⁹.', why: 'Photons per second times the counting time.' },
            { do: 'Δn = √(7.8 × 10⁹) = 8.8 × 10⁴.', why: 'Poisson: the spread is the square root of the mean.' },
            { do: 'Δn/n̄ = 1/√n̄ = 1.1 × 10⁻⁵.', why: 'The relative shot noise.' },
          ]}
          answer={<p>About 7.8 billion photons, give or take 88,000: a relative noise of 0.0011%. Measuring a power change smaller than that needs more photons, a longer time, or a quieter state of light.</p>}
        />

        <Rail>
          <Takeaway>
            |α⟩: a clean field with vacuum noise, Poisson photon numbers with
            mean and variance |α|². Shot noise: Δn/n̄ = 1/√n̄.
          </Takeaway>

          <Trap
            claim="A laser emits photons at perfectly regular intervals."
            truth="A laser's photons arrive at random times: the count in a window is Poisson, with variance equal to the mean. Regular arrivals would be quieter than a laser, which needs a nonclassical state."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="To halve the relative shot noise of a measurement, by how much must the number of photons grow?"
          answer="Four times. Δn/n̄ = 1/√n̄, so halving it needs √n̄ to double, which is four times the photons: four times the power or four times the time."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-thermal') && (
      <Part
        id="part-thermal"
        index={4}
        eyebrow="Thermal light"
        title="Light from a hot object is noisier than a laser"
        lede="Thermal light has the Bose-Einstein photon numbers of the Statistics and Noise lesson. Its count fluctuates far more than a laser's with the same mean."
      >
        <Split>
        <Prose>
          <p>
            A mode in thermal equilibrium at temperature T holds a random
            number of photons. Its mean is the Bose-Einstein occupation from
            the <LessonLink id="statistics_and_noise" /> lesson,
            n̄ = 1/(e<sup>hf/kT</sup> − 1), and the probabilities form a
            geometric series:
          </p>
          <MathText value="p(n) = \frac{\bar n^{\,n}}{(1 + \bar n)^{n+1}}, \qquad \mathrm{Var}(n) = \bar n + \bar n^2" display />
          <p>
            Two things stand out. The most likely photon number is always
            zero, however bright the light. And the variance has an extra
            n̄² on top of the Poisson n̄, so for n̄ well above 1 the spread is
            about n̄ itself: thermal light fluctuates by about 100% of its
            mean.
          </p>
          <p>
            Its field has no average and a noise larger than the vacuum&apos;s:
            Var(x) = Var(p) = n̄ + ½. Whether a mode is full or empty depends
            on hf against kT. A 5 GHz microwave mode at room temperature holds
            about 1,250 thermal photons, which is why the{' '}
            <LessonLink id="cryogenics_and_control" /> lesson cools qubits to
            20 mK, where the same mode holds 6.2 × 10⁻⁶. An optical mode at
            room temperature holds essentially none: hf is 80 times kT.
          </p>
        </Prose>

        <Figure
          id="thermal"
          label="Thermal against coherent photon numbers"
          caption="Filled bars: thermal light with mean n̄. Cyan outlines: a coherent state with the same mean. At n̄ = 4 the thermal bars fall steadily from p(0) = 0.200, while the coherent ones peak near 4. The variances are 20 and 4. Raise n̄: the thermal distribution flattens but keeps its peak at zero."
        >
          <SlThermal />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Thermal light with one photon on average"
          question="A thermal mode has n̄ = 1. Find p(0), p(1), p(2) and the variance. Compare with a coherent state of mean 1."
          steps={[
            { do: 'p(n) = 1ⁿ/2ⁿ⁺¹: p(0) = 0.500, p(1) = 0.250, p(2) = 0.125.', why: 'The geometric series with n̄ = 1.' },
            { do: 'Var = n̄ + n̄² = 1 + 1 = 2.', why: 'The thermal variance.' },
            { do: 'Coherent: p(0) = e⁻¹ = 0.368, p(1) = 0.368, Var = 1.', why: 'Poisson with mean 1.' },
          ]}
          answer={<p>Half the time a thermal mode with one photon on average is empty, and its variance is twice a laser&apos;s. The extra n̄² is the signature of bunched photons, part 05.</p>}
        />

        <Rail>
          <Takeaway>
            Thermal light: p(n) = n̄ⁿ/(1 + n̄)ⁿ⁺¹, variance n̄ + n̄², most
            likely count zero. Microwaves are thermal at room temperature;
            light is not.
          </Takeaway>

          <Trap
            claim="Light with the same brightness has the same noise."
            truth="Brightness fixes only the mean photon number. At n̄ = 4, thermal light has variance 20, a laser 4 and a Fock state 0. The kind of light, not its power, sets the noise."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A 5 GHz mode sits at 4 K. Roughly how many thermal photons does it hold, and is its variance closer to n̄ or n̄²?"
          answer="hf/kT = 0.24 K/4 K = 0.06, so n̄ = 1/(e⁰·⁰⁶ − 1) ≈ 16. The variance n̄ + n̄² ≈ 280 is dominated by n̄²: the count fluctuates by about its own size."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-bunching') && (
      <Part
        id="part-bunching"
        index={5}
        eyebrow="Bunching"
        title="Do photons arrive together or apart?"
        lede="One number, g2(0), separates thermal, laser and single-photon light. It is measured with two detectors and a beam splitter."
      >
        <Split>
        <Prose>
          <p>
            The second-order coherence at zero delay compares the chance of
            finding two photons at once with what independent photons would
            give:
          </p>
          <MathText value="g^{(2)}(0) = \frac{\langle n(n - 1)\rangle}{\bar n^{\,2}}" display />
          <p>
            We write it g2(0). The numerator counts ordered pairs of photons,
            n(n − 1). For each kind of light it has a closed form:
          </p>
          <ul>
            <li>Thermal light: g2(0) = 2. Photons tend to arrive together, called bunching.</li>
            <li>Coherent light: g2(0) = 1. Arrivals are independent.</li>
            <li>A Fock state |n⟩: g2(0) = 1 − 1/n, below 1. Photons keep apart, called anti-bunching.</li>
          </ul>
          <p>
            A Hanbury Brown and Twiss set-up measures it (Fig. 5). A 50:50
            beam splitter sends the light to two detectors, and a counter
            records how often both click within a short window. Hanbury Brown
            and Twiss used this idea in 1956 to measure the sizes of stars
            from their thermal light.
          </p>
          <p>
            Any classical wave gives g2(0) ≥ 1, because the average of the
            square of an intensity is at least the square of its average.
            So a measured g2(0) below 1 proves the light is nonclassical. A
            perfect single-photon source has g2(0) = 0: its one photon goes
            to one detector or the other, never both.
          </p>
        </Prose>

        <Figure
          id="bunching"
          label="g2(0) for three kinds of light"
          caption="Left: the Hanbury Brown and Twiss set-up, a 50:50 beam splitter and detectors D1 and D2. Right: g2(0) for thermal light (2.00), coherent light (1.00) and a Fock state. The dashed line at 1 separates bunching above from anti-bunching below. Raise the Fock n: 0.00 at one photon, 0.50 at two, and towards 1 as n grows."
        >
          <SlBunching />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="g2(0) from the photon numbers"
          question="Compute g2(0) for the Fock state |2⟩ and for thermal light with n̄ = 1."
          steps={[
            { do: '|2⟩: ⟨n(n − 1)⟩ = 2 × 1 = 2, and n̄² = 4, so g2(0) = 0.5.', why: 'n is exactly 2 every time.' },
            { do: 'Thermal: ⟨n²⟩ = Var + n̄² = 2 + 1 = 3, so ⟨n(n − 1)⟩ = 3 − 1 = 2.', why: 'The variance from part 04.' },
            { do: 'g2(0) = 2/1² = 2.', why: 'The thermal value, for any n̄.' },
          ]}
          answer={<p>0.5 for two photons, anti-bunched, and 2 for thermal light, bunched. The thermal value is the same at every brightness.</p>}
        />

        <Rail>
          <Takeaway>
            g2(0) = ⟨n(n − 1)⟩/n̄²: 2 thermal, 1 coherent, 1 − 1/n Fock. Below
            1 means nonclassical light; a single-photon source should read
            close to 0.
          </Takeaway>

          <RealWorld title="Testing a single-photon source">
            The figure of merit quoted for every single-photon source is its
            measured g2(0). A value of a few percent means a stray second
            photon is rare, which matters for the security of{' '}
            <LessonLink id="quantum_key_distribution" />.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Half of the light in a beam is lost before the detectors. Does g2(0) change?"
          answer="No. Each photon survives independently, which scales ⟨n(n − 1)⟩ by η² and n̄² by η², so their ratio is unchanged. The lab confirms it: thermal light still reads 2.00 after loss. This is why g2(0) is easy to measure with imperfect detectors."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-quadratures') && (
      <Part
        id="part-quadratures"
        index={6}
        eyebrow="Quadratures"
        title="Drawing a state as a blob of noise"
        lede="Instead of counting photons, measure the field. A state then looks like a centre and a spread in the plane of x and p."
      >
        <Split>
        <Prose>
          <p>
            The quadratures x and p are the two numbers a field measurement
            can return. Because [x, p] = i, the uncertainty relation of the{' '}
            <LessonLink id="postulates_and_dirac" /> lesson gives
          </p>
          <MathText value="\mathrm{Var}(x)\,\mathrm{Var}(p) \ge \tfrac{1}{4}" display />
          <p>
            Draw each state in the (x, p) plane as its centre (⟨x⟩, ⟨p⟩) and
            an ellipse whose half-widths are its standard deviations. Then:
          </p>
          <ul>
            <li>The vacuum is a circle of radius √½ = 0.71 at the origin. It meets the bound exactly: ½ × ½ = ¼.</li>
            <li>A coherent state is the same circle moved out to (√2 Re α, √2 Im α). Its distance from the origin is the field amplitude; its angle is the phase.</li>
            <li>Thermal light is a larger circle at the origin, of variance n̄ + ½.</li>
            <li>A Fock state is a ring, not a blob: definite amplitude, random phase. The next lesson draws it properly.</li>
          </ul>
          <p>
            In this picture, measuring the amplitude of a laser beam means
            locating the centre of its circle, and the radius of the circle
            sets how well one measurement can do it. The vacuum circle is the
            standard quantum limit for a field measurement. The{' '}
            <LessonLink id="phase_space_and_tomography" /> lesson turns these
            blobs into full functions over the plane.
          </p>
        </Prose>

        <Figure
          id="ellipse"
          label="Noise in the quadrature plane"
          caption="The dashed circle is the vacuum, variance 0.5 in every direction. Choose a state. Coherent, |α| = 1: the same circle moved to x = 1.41. Thermal, n̄ = 1: a bigger circle at the origin, variance 1.5. Squeezed: an ellipse, thinner than the vacuum one way and wider the other. The product Var(x) Var(p) along its axes stays 0.25."
        >
          <SlEllipse />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Placing a coherent state"
          question="A coherent state has α = 1 (phase 0). Where is its centre, what are its variances, and does it meet the uncertainty bound?"
          steps={[
            { do: '⟨x⟩ = √2 × 1 × cos 0 = 1.41, ⟨p⟩ = 0.', why: 'The coherent-state means.' },
            { do: 'Var(x) = Var(p) = 0.5.', why: 'A coherent state carries vacuum noise.' },
            { do: '0.5 × 0.5 = 0.25 = ¼.', why: 'The bound, met exactly.' },
          ]}
          answer={<p>The centre is at (1.41, 0) with the vacuum&apos;s circle around it. Coherent states are minimum-uncertainty states, just like the vacuum they are built from.</p>}
        />

        <Rail>
          <Takeaway>
            In the (x, p) plane a state is a centre plus a noise ellipse, with
            Var(x) Var(p) ≥ ¼. Vacuum and coherent states are circles of
            variance ½; thermal light is a bigger circle.
          </Takeaway>

          <Trap
            claim="The uncertainty relation forbids any quadrature from being quieter than the vacuum."
            truth="It limits the product, not each factor. One quadrature can drop below ½ if the other grows to compensate. That is squeezing, part 07."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A coherent state has α = 2i, phase 90°. Where is its centre?"
          answer="⟨x⟩ = √2 × 2 × cos 90° = 0 and ⟨p⟩ = √2 × 2 × sin 90° = 2.83. The circle sits on the p axis, 2.83 from the origin."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-squeezed') && (
      <Part
        id="part-squeezed"
        index={7}
        eyebrow="Squeezed states"
        title="Quieter than the vacuum, in one direction"
        lede="A squeezed state moves noise out of one quadrature and into the other. A measurement of the quiet quadrature beats the shot noise limit."
      >
        <Split>
        <Prose>
          <p>
            A squeezed vacuum has no average field, and noise unequally shared
            between the quadratures. With squeezing parameter r ≥ 0 along x,
          </p>
          <MathText value="\mathrm{Var}(x) = \frac{e^{-2r}}{2}, \qquad \mathrm{Var}(p) = \frac{e^{2r}}{2}" display />
          <p>
            The product is still ¼, so it is a minimum-uncertainty state, but
            the circle has become an ellipse. The squeezing is usually quoted
            in decibels, how far the quiet quadrature sits below the vacuum:
          </p>
          <MathText value="\text{squeezing in dB} = 10\log_{10}\!\left(e^{2r}\right) = 8.686\,r" display />
          <p>
            So 3 dB halves the variance and 10 dB divides it by ten. The
            ellipse can point any way; turning it by an angle θ chooses which
            quadrature is quiet.
          </p>
          <p>
            Squeezed light is made by a nonlinear crystal pumped by a laser,
            which turns one pump photon into two photons of the signal mode.
            Photons are therefore created in pairs, and a squeezed vacuum
            holds only even photon numbers. Its mean photon number is
            sinh²r and its g2(0) = 3 + 1/n̄, strongly bunched. A squeezed
            state is both quiet in one quadrature and noisy in photon number:
            which you see depends on what you measure.
          </p>
        </Prose>

        <Figure
          id="squeezed"
          label="The photon numbers of a squeezed vacuum"
          caption="Bars: p(n) for a squeezed vacuum. Only even n appear, because the crystal makes photons in pairs. At 6 dB, r = 0.691, p(0) = 0.801, p(2) = 0.143 and the mean is 0.558 photons. Raise the squeezing: more weight moves to larger even n, and g2(0) falls towards 3."
        >
          <SlSqueezedNumbers />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Six decibels of squeezing"
          question="A squeezed vacuum is quoted as 6 dB. Find r, Var(x), Var(p) and the mean photon number."
          steps={[
            { do: 'r = 6/8.686 = 0.691.', why: 'dB = 8.686 r.' },
            { do: 'Var(x) = e⁻¹·³⁸²/2 = 0.126.', why: 'e⁻²ʳ/2: a quarter of the vacuum, since 6 dB is a factor of 4.' },
            { do: 'Var(p) = e¹·³⁸²/2 = 1.99.', why: 'e²ʳ/2. The product is 0.126 × 1.99 = 0.25.' },
            { do: 'n̄ = sinh²(0.691) = 0.558.', why: 'The mean photon number of a squeezed vacuum.' },
          ]}
          answer={<p>r = 0.691: the quiet quadrature has a quarter of the vacuum noise and the loud one four times, and the state holds about half a photon on average.</p>}
        />

        <Rail>
          <Takeaway>
            Squeezed: Var(x) = e⁻²ʳ/2, Var(p) = e²ʳ/2, product ¼. dB = 8.686 r.
            A squeezed vacuum holds only even photon numbers, mean sinh²r.
          </Takeaway>

          <Trap
            claim="Squeezed light is a very dim beam, so it is quiet."
            truth="A squeezed vacuum has a little more than nothing in it, about half a photon at 6 dB, and its photon number is very noisy, g2(0) = 4.79. It is quiet only in one quadrature, which is what an interferometer reads."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="How many dB is r = 1, and what fraction of the vacuum variance is left in the quiet quadrature?"
          answer="8.686 × 1 = 8.69 dB. Var(x) = e⁻²/2 = 0.068, which is 0.135 of the vacuum's 0.5."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-loss') && (
      <Part
        id="part-loss"
        index={8}
        eyebrow="Loss, and LIGO"
        title="Every lost photon lets the vacuum back in"
        lede="Squeezing is fragile. Any loss between the source and the detector mixes vacuum noise back into the quiet quadrature."
      >
        <Split>
        <Prose>
          <p>
            Model a loss as a beam splitter that keeps a fraction η of the
            light, the efficiency, and sends the rest away. The open port of
            that beam splitter lets in vacuum. So the variance that reaches
            the detector is a weighted mix of the state&apos;s and the
            vacuum&apos;s:
          </p>
          <MathText value="V \;\to\; \eta\,V + (1 - \eta)\,\tfrac{1}{2}" display />
          <p>
            For a squeezed quadrature, V = e⁻²ʳ/2 is pulled back towards ½.
            Even infinite squeezing, V = 0, leaves (1 − η)/2, so no state can
            show more squeezing than
          </p>
          <MathText value="10\log_{10}\frac{1}{1 - \eta}" display />
          <p>
            At η = 0.6 that ceiling is 3.98 dB. More squeezing at the source
            helps less and less; reducing the loss is what matters. Loss
            affects coherent states differently: their variance stays ½,
            since mixing vacuum with vacuum noise changes nothing.
          </p>
          <p>
            The LIGO detectors measure a gravitational wave as a tiny phase
            shift between the two arms of an interferometer. At high
            frequencies their limit is shot noise. Injecting squeezed vacuum
            into the unused port of the interferometer quiets the quadrature
            that carries the signal. Aasi et al. (2013) used it to improve an
            initial LIGO detector by about 2 dB, and Tse et al. (2019) report
            a quantum noise reduction of about 3 dB in Advanced LIGO. The
            squeezing made at the source is larger than what the detector
            sees, and loss along the way is the main reason.
          </p>
        </Prose>

        <Figure
          id="loss"
          label="How much squeezing survives a loss"
          caption="Curves: the squeezing left at the detector, in dB, against the fraction η kept, for 3, 6 and 10 dB made at the source. Dashed: the ceiling 10 log₁₀(1/(1 − η)). Drag η. At η = 0.6, 6 dB in leaves 2.59 dB and 10 dB in leaves only 3.37 dB, both under the 3.98 dB ceiling. Near η = 1 the curves rise steeply: the last few percent of loss cost the most."
        >
          <SlLoss />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Six decibels through a lossy line"
          question="6 dB of squeezing is made, and 40% of the light is lost before detection (η = 0.6). How much squeezing is measured? What is the most any source could give here?"
          steps={[
            { do: 'V = 0.5 × 10⁻⁰·⁶ = 0.126.', why: '6 dB below the vacuum, as in part 07.' },
            { do: 'V′ = 0.6 × 0.126 + 0.4 × 0.5 = 0.275.', why: 'Mix with vacuum in proportion η.' },
            { do: '10 log₁₀(0.5/0.275) = 2.59 dB.', why: 'Compare with the vacuum.' },
            { do: 'Ceiling: 10 log₁₀(1/0.4) = 3.98 dB.', why: 'Even V = 0 leaves 0.4 × 0.5 = 0.2.' },
          ]}
          answer={<p>About 2.6 dB of the 6 dB survives, and no squeezer could give more than 4.0 dB through this line. To see more squeezing, cut the loss.</p>}
        />

        <Rail>
          <Takeaway>
            Loss: V → ηV + (1 − η)/2. Squeezing can never exceed
            10 log₁₀(1/(1 − η)). In LIGO, squeezed vacuum lowers shot noise
            by a few dB, and loss sets how many.
          </Takeaway>

          <RealWorld title="Where squeezing is used">
            Besides LIGO and Virgo, squeezed light improves the readout of
            optical and microwave sensors, and squeezed spin states play the
            same role for atoms (the <LessonLink id="entangled_probes" />{' '}
            lesson). The <LessonLink id="quantum_photodetection" /> lesson
            treats a detector&apos;s efficiency as exactly this kind of loss.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="With η = 0.9, what is the most squeezing any source can show?"
          answer="10 log₁₀(1/0.1) = 10 dB. 6 dB at the source would arrive as about 4.9 dB."
        />
      </Part>
      )}

      {/* 09 */}
      {show('part-recap') && (
      <Part
        id="part-recap"
        index={9}
        eyebrow="The chapter on one page"
        title="What the chapter showed, and what each claim rests on"
        lede="Eight claims, each next to the result or the figure that supports it."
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
            Same brightness, different light. Count photons: Fock 0, laser n̄,
            thermal n̄ + n̄². Measure the field: vacuum and laser ½, squeezed
            e⁻²ʳ/2 in one quadrature, undone by loss.
          </Takeaway>

          <SelfCheck
            question="Three beams each carry n̄ = 4 photons: a Fock state, a coherent state and thermal light. Rank them by photon-number variance, and give each g2(0)."
            answer="Fock 0, coherent 4, thermal 20. g2(0) is 0.75, 1 and 2."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below builds Fock, coherent, thermal and squeezed states, shows their photon numbers, g2(0) and noise ellipse, and passes them through a loss. Next in the course is <LessonLink id="phase_space_and_tomography" />, which draws each of these states as a function over the (x, p) plane and shows how to rebuild one from measurements.</>}
        settled={[
          'Treat one mode of light as an oscillator, with photons as its quanta.',
          'Give the photon statistics of Fock, coherent and thermal light.',
          'Compute shot noise, Δn/n̄ = 1/√n̄, for a real beam.',
          'Compute g2(0) and recognise anti-bunching as nonclassical.',
          'Convert squeezing between r and dB, and predict what survives a loss.',
        ]}
        deferred={[
          {
            k: 'Full pictures of a state',
            v: <>A noise ellipse is only the first two moments. <LessonLink id="phase_space_and_tomography" /> draws the Wigner function, which is negative for a Fock state.</>,
          },
          {
            k: 'Measuring quadratures',
            v: <>How a detector reads x or p, by mixing the light with a strong reference beam, is <LessonLink id="quantum_photodetection" />.</>,
          },
          {
            k: 'Further reading',
            v: 'C. C. Gerry and P. L. Knight, Introductory Quantum Optics, the chapters on field quantisation, coherent states and nonclassical light. R. Loudon, The Quantum Theory of Light, 3rd ed. D. F. Walls and G. J. Milburn, Quantum Optics. J. Aasi et al., Nature Photonics 7, 613 (2013). M. Tse et al., Physical Review Letters 123, 231107 (2019).',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

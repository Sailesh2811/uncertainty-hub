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
import OcFirstOrder from './figures/OcFirstOrder.jsx'
import OcSpectrum from './figures/OcSpectrum.jsx'
import OcBunching from './figures/OcBunching.jsx'
import OcAntibunching from './figures/OcAntibunching.jsx'
import OcHistogram from './figures/OcHistogram.jsx'
import OcHom from './figures/OcHom.jsx'
import './chapters.css'

/**
 * Optical Coherence, the Quantum Optics elective (AICTE: "Hanbury Brown and
 * Twiss, bunching and antibunching; Hong-Ou-Mandel interference; optical
 * coherence: first and higher order, operator ordering, interferometry").
 *
 * Follows Gerry and Knight, Introductory Quantum Optics (the chapters on
 * optical coherence theory and on beam splitters and interferometers),
 * Loudon, The Quantum Theory of Light (classical and quantum coherence),
 * Fox, Quantum Optics (photon antibunching), Glauber PR 130, 2529 (1963),
 * Kimble, Dagenais and Mandel PRL 39, 691 (1977) and Hong, Ou and Mandel
 * PRL 59, 2044 (1987).
 *
 * Builds on states_of_light (g2(0) and the HBT set-up at zero delay),
 * optical_bench (Michelson visibility), quantum_photodetection (normal
 * order) and identical_particles (HOM at zero delay). This lesson adds the
 * delay τ and the formal theory.
 *
 *  - 01 first-order coherence g1(τ) and fringe visibility.
 *  - 02 the spectrum is the Fourier transform of g1.
 *  - 03 normal ordering, and what classical light can do.
 *  - 04 second-order coherence: bunching and the Siegert relation.
 *  - 05 antibunching from one atom.
 *  - 06 measuring g2(τ) with a correlator.
 *  - 07 Hong-Ou-Mandel interference with delay.
 *  - 08 the chapter on one page.
 *
 * Every number comes from lib/optics/coherence.js; the chapter test pins
 * the worked examples against it.
 */

const FIGURES = ['firstOrder', 'spectrum', 'bunching', 'antibunching', 'histogram', 'hom']

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="optical_bench" /> (Michelson fringes and their visibility), <LessonLink id="states_of_light" /> (g2(0) and the Hanbury Brown and Twiss set-up), <LessonLink id="quantum_photodetection" /> (normal order), <LessonLink id="identical_particles" /> (Hong-Ou-Mandel at zero delay), and from this course <LessonLink id="field_quantisation" />.</> },
  { k: 'Figures', v: '6, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'First-order coherence g1(τ) compares the field with itself a delay τ later. For two equal arms, fringe visibility is |g1(τ)|.', rests: 'A Lorentzian line gives exp(−|τ|/τc), 0.368 at τ = τc; a Gaussian line gives 0.208 (Fig. 1).' },
  { claim: 'The spectrum is the Fourier transform of g1, so a narrow line means a long coherence time: Δν τc is about 1.', rests: 'Δν τc = 0.318 for a Lorentzian line and 0.664 for a Gaussian one. A 1 MHz laser line has τc = 318 ns (Fig. 2).' },
  { claim: 'Detectors absorb photons, so correlations are normally ordered. Any classical intensity has g2(0) ≥ 1 and g2(0) ≥ g2(τ).', rests: '⟨I²⟩ ≥ ⟨I⟩². For |1⟩ the normally ordered pair count is 0, so g2(0) = 0, which no classical field gives.' },
  { claim: 'Chaotic light obeys g2(τ) = 1 + |g1(τ)|²: bunched to 2 at τ = 0 and back to 1 after a few τc. A laser stays at 1.', rests: 'Lorentzian line: g2(τc) = 1.135 (Fig. 3). g1 cannot tell a laser from filtered thermal light; g2 can.' },
  { claim: 'One atom emits antibunched light: g2(0) = 0, rising as (1 − exp(−Γτ/2))² at weak drive, oscillating at strong drive.', rests: 'After a photon the atom is in its ground state. Ω = 3Γ peaks at 1.45 near Γτ = 1.05 (Fig. 4).' },
  { claim: 'A correlator histograms the delays between photons and divides by N²·bin/T, so independent photons read 1.', rests: '4,068 laser photons in 10 µs predict 413.7 pairs per 0.25 ns bin; the first bin has 394, g2 = 0.95 ± 0.05 (Fig. 5).' },
  { claim: 'Two identical photons on a 50:50 beam splitter leave together: the coincidence rate dips to ½(1 − D) at zero delay, over a width of about the photon length.', rests: 'σ = 0.5 ps gives a dip 1.67 ps wide; D = 0.9 leaves 0.05. Classical light cannot dip below 0.25 (Fig. 6).' },
]

export default function OpticalCoherenceChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('optical_coherence', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="optical_coherence"
        title="Optical Coherence"
        lede="States of Light compared light at one instant: g2(0). This lesson adds time. How alike is a field to itself a little later, and how likely is a second photon a time τ after the first? Two functions, g1(τ) and g2(τ), answer those questions, and between them they separate a laser, a lamp and a single atom."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Compute fringe visibility from g1(τ) for a Lorentzian or Gaussian line.</li>
            <li>Convert between linewidth and coherence time.</li>
            <li>Explain why photodetection is normally ordered, and state the classical limits on g2.</li>
            <li>Sketch g2(τ) for thermal light, a laser and a single atom.</li>
            <li>Turn a list of photon arrival times into a measured g2(τ).</li>
            <li>Predict a Hong-Ou-Mandel dip from the photon length and how alike the photons are.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-first-order') && (
      <Part
        id="part-first-order"
        index={1}
        eyebrow="First-order coherence"
        title="How alike is a field to itself a moment later?"
        lede="Fringes form when a field interferes with a delayed copy of itself. How strong they are is the first-order coherence."
      >
        <Split>
        <Prose>
          <p>
            A Michelson interferometer splits a beam, delays one half by τ and
            recombines them. The <LessonLink id="optical_bench" /> lesson
            counted its fringes and saw them fade as the path difference grew.
            The quantity that controls that fading is the first-order
            coherence function:
          </p>
          <MathText value="g^{(1)}(\tau) = \frac{\langle E^{-}(t)\,E^{+}(t+\tau)\rangle}{\langle E^{-}(t)\,E^{+}(t)\rangle}" display />
          <p>
            Here E⁺ is the part of the field that oscillates as e<sup>−iωt</sup>{' '}
            and E⁻ is its conjugate. We write it g1(τ). It is 1 at τ = 0 and
            falls as the field forgets its phase. For two arms of equal
            intensity, the fringe visibility is exactly
          </p>
          <MathText value="V = |g^{(1)}(\tau)|" display />
          <p>
            The coherence time τc measures how long the field remembers its
            phase. We define it as the area under |g1|², so that every line
            shape below has the same τc. Two shapes matter in practice. A
            line broadened by collisions or by the lifetime of the emitter is
            Lorentzian, and |g1(τ)| = e<sup>−|τ|/τc</sup>. A line broadened
            by the Doppler shifts of moving atoms is Gaussian, and
            |g1(τ)| = e<sup>−(π/2)(τ/τc)²</sup>.
          </p>
        </Prose>

        <Figure
          id="firstOrder"
          label="Fringe visibility against delay"
          caption="Solid: a Lorentzian line. Dashed: a Gaussian line. Both have τc = 1 ps. Drag the delay τ. At τ = 1 ps the visibility is 0.37 for the Lorentzian line and 0.21 for the Gaussian one. The Gaussian holds on longer at first, then falls faster."
        >
          <OcFirstOrder />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Where the fringes fade to half"
          question="A source has τc = 1 ps. At what delay does the visibility fall to 0.5, for a Lorentzian line and for a Gaussian line? What path difference is that for the Lorentzian line?"
          steps={[
            { do: 'Lorentzian: exp(−τ/τc) = 0.5, so τ = τc ln 2 = 0.693 ps.', why: 'Solve |g1| = 0.5.' },
            { do: 'Gaussian: exp(−(π/2)(τ/τc)²) = 0.5, so τ = τc √(2 ln 2/π) = 0.664 ps.', why: 'Solve the Gaussian form.' },
            { do: 'Path difference cτ = 3.00 × 10⁸ m/s × 0.693 ps = 0.208 mm.', why: 'A delay is a path difference divided by c.' },
          ]}
          answer={<p>0.693 ps for the Lorentzian line and 0.664 ps for the Gaussian one. A fifth of a millimetre of extra path halves the fringes of this source.</p>}
        />

        <Rail>
          <Takeaway>
            g1(τ) is the field&apos;s overlap with itself a delay τ later.
            Visibility V = |g1(τ)|. Lorentzian: e<sup>−|τ|/τc</sup>.{' '}
            Gaussian: e<sup>−(π/2)(τ/τc)²</sup>.
          </Takeaway>

          <Trap
            claim="Fringes vanish because the two beams stop overlapping in space."
            truth="The beams still overlap. The fringes fade because the field at time t and at t + τ have unrelated phases, so the interference pattern moves faster than any detector can follow and averages out."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A Lorentzian source gives visibility 0.37 at a delay of 2 ps. What is its coherence time?"
          answer="0.37 is e⁻¹, so τ/τc = 1 and τc = 2 ps."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-spectrum') && (
      <Part
        id="part-spectrum"
        index={2}
        eyebrow="Spectrum"
        title="A narrow line remembers its phase for a long time"
        lede="The spectrum and g1(τ) carry the same information: one is the Fourier transform of the other."
      >
        <Split>
        <Prose>
          <p>
            The Wiener-Khinchin theorem says that the power spectrum S(ν) of a
            steady light source is the Fourier transform of its g1(τ). A field
            that stays in phase for a long time has a narrow spectrum; one
            that forgets quickly has a broad one.
          </p>
          <p>
            For the two shapes of part 01, the full width at half maximum Δν
            and the coherence time τc are tied together:
          </p>
          <MathText value="\Delta\nu\,\tau_c = \tfrac{1}{\pi} \approx 0.318 \;\;\text{(Lorentzian)}, \qquad \Delta\nu\,\tau_c = \sqrt{2\ln 2/\pi} \approx 0.664 \;\;\text{(Gaussian)}" display />
          <p>
            The product is a number of order 1 whatever the shape. To get a
            long coherence time, you need a narrow line.
          </p>
          <p>
            Widths are often quoted in wavelength. A width Δλ around a
            wavelength λ is a frequency width Δν = cΔλ/λ².
          </p>
          <p>
            A real laser is not perfectly coherent either. Spontaneous
            emission into the lasing mode kicks its phase by small random
            amounts, so the phase wanders. This phase diffusion gives a
            Lorentzian line, and its width sets the laser&apos;s coherence
            time. The intensity, by contrast, stays almost steady.
          </p>
          <p>
            There is a limit to what g1 can tell you. It is fixed by the
            spectrum, so it cannot tell a laser from thermal light filtered to
            the same spectrum. The two give identical fringes. Part 04 shows
            the measurement that does separate them.
          </p>
        </Prose>

        <Figure
          id="spectrum"
          label="Line shape and coherence time"
          caption="Solid: a Lorentzian spectrum. Dashed: a Gaussian spectrum. Both are drawn for the same coherence time τc, with the dotted line at half height. At τc = 1 ps the widths are 0.318 THz and 0.664 THz. Raise τc to 2 ps: both lines become half as wide."
        >
          <OcSpectrum />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="An LED and a laser"
          question="An LED at 850 nm has a width of 40 nm. A laser has a Lorentzian linewidth of 1 MHz. Treating both lines as Lorentzian, find each coherence time τc and the coherence length cτc."
          steps={[
            { do: 'LED: Δν = cΔλ/λ² = 3.00 × 10⁸ × 40 × 10⁻⁹/(850 × 10⁻⁹)² = 1.66 × 10¹³ Hz.', why: 'Convert the wavelength width to a frequency width.' },
            { do: 'τc = 1/(πΔν) = 19.2 fs, so cτc = 5.75 µm.', why: 'The Lorentzian relation.' },
            { do: 'Laser: τc = 1/(π × 10⁶ Hz) = 318 ns, so cτc = 95.4 m.', why: 'The same relation, a far narrower line.' },
          ]}
          answer={<p>The LED forgets its phase after a few micrometres of path; the laser after about 95 m. That is why an interferometer with unequal arms works with a laser and not with an LED.</p>}
        />

        <Rail>
          <Takeaway>
            S(ν) is the Fourier transform of g1(τ). Δν τc = 0.318 (Lorentzian)
            or 0.664 (Gaussian). g1 cannot tell a laser from filtered thermal
            light.
          </Takeaway>

          <Trap
            claim="The Optical Bench's coherence length λ²/Δλ and cτc are the same number."
            truth="They differ by a factor of order 1 that depends on the definition. For the LED, λ²/Δλ = 18.1 µm, while cτc with τc = 1/(πΔν) is 5.75 µm. The scaling with 1/Δλ is the same; the factor in front is a convention, so say which one you use."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A Gaussian line has Δν = 0.664 THz. What is τc?"
          answer="τc = 0.664/Δν = 0.664/(0.664 × 10¹² Hz) = 1 ps."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-ordering') && (
      <Part
        id="part-ordering"
        index={3}
        eyebrow="Operator ordering"
        title="A detector counts photons it can absorb"
        lede="Before defining g2, settle a question classical optics never had to ask: in what order do the field operators go?"
      >
        <Split>
        <Prose>
          <p>
            A photodetector works by absorbing a photon. Glauber showed in
            1963 that its click rate is proportional to ⟨E⁻E⁺⟩, with the
            absorbing part E⁺ on the right, acting first. This is called
            normal order: all the creation operators to the left of all the
            annihilation operators. The <LessonLink id="quantum_photodetection" />{' '}
            lesson showed the consequence for one detector: the vacuum never
            clicks.
          </p>
          <p>
            Two detectors that click at times t and t + τ absorb two photons.
            Their joint rate is the normally ordered product of four fields.
            Normalised by the single rates, it is the second-order coherence:
          </p>
          <MathText value="g^{(2)}(\tau) = \frac{\langle E^{-}(t)\,E^{-}(t+\tau)\,E^{+}(t+\tau)\,E^{+}(t)\rangle}{\langle E^{-}E^{+}\rangle^{2}}" display />
          <p>
            For a single mode at τ = 0 this is ⟨a†a†aa⟩/n̄², which equals the
            ⟨n(n − 1)⟩/n̄² of the <LessonLink id="states_of_light" /> lesson.
            The ordering matters. If you used ⟨n²⟩ instead, one photon would
            appear to make a pair with itself.
          </p>
          <p>
            For a classical field, g2 reduces to ⟨I(t)I(t + τ)⟩/⟨I⟩², a
            correlation of ordinary intensities. Two inequalities follow. The
            mean of a square is at least the square of the mean, so
            g2(0) ≥ 1. And by the Cauchy-Schwarz inequality,
            g2(τ) ≤ g2(0). Any light that breaks either one cannot be
            described by a classical field.
          </p>
        </Prose>

        <Rail>
          <Worked
            title="A flickering intensity"
            question="A classical beam has intensity I0(1 + m) or I0(1 − m), each half the time, with m = 0.5. Find g2(0)."
            steps={[
              { do: '⟨I⟩ = I0 and ⟨I²⟩ = I0²(1 + m²).', why: 'Average the two values and their squares.' },
              { do: 'g2(0) = 1 + m² = 1.25.', why: '⟨I²⟩/⟨I⟩².' },
            ]}
            answer={<p>1.25, above 1. Any fluctuation of a classical intensity raises g2(0); none can lower it below 1.</p>}
          />

          <Takeaway>
            Correlations are normally ordered, because detectors absorb.
            Classical light: g2(0) ≥ 1 and g2(τ) ≤ g2(0).
          </Takeaway>

          <Trap
            claim="One photon gives g2(0) = 1, since ⟨n²⟩/n̄² = 1 for |1⟩."
            truth="That uses the wrong order. The normally ordered count ⟨a†a†aa⟩ is 0 for |1⟩: one photon cannot be absorbed twice. So g2(0) = 0."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="For the Fock state |2⟩, find ⟨a†a†aa⟩ and g2(0)."
          answer="a a|2⟩ = √2 √1 |0⟩, so ⟨a†a†aa⟩ = 2. With n̄ = 2, g2(0) = 2/4 = 0.5, below the classical limit of 1."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-hbt') && (
      <Part
        id="part-hbt"
        index={4}
        eyebrow="Bunching"
        title="Thermal photons arrive in clumps, for about one coherence time"
        lede="For light from many independent emitters, g2 is fixed by g1. That relation explains bunching and gave astronomers a new way to measure stars."
      >
        <Split>
        <Prose>
          <p>
            Thermal, or chaotic, light comes from many atoms emitting
            independently. Its field is a sum of many random contributions,
            so it is a Gaussian random field. For such a field, g2 is fixed by
            g1. This is the Siegert relation:
          </p>
          <MathText value="g^{(2)}(\tau) = 1 + |g^{(1)}(\tau)|^{2}" display />
          <p>
            At τ = 0 it gives 2, the bunching of the{' '}
            <LessonLink id="states_of_light" /> lesson. As τ grows past a few
            τc, |g1| falls to zero and g2 returns to 1: photons far apart in
            time are independent. The bunching peak is about τc wide. For an
            ideal laser, g2(τ) = 1 at every delay.
          </p>
          <p>
            This is what separates a laser from filtered thermal light with
            the same spectrum. Their g1 are identical, but thermal light has
            a peak of 2 in g2 and the laser has none.
          </p>
          <p>
            The same relation holds in space. Hanbury Brown and Twiss
            correlated the intensities at two telescopes a distance d apart.
            The correlation falls to 1 once d exceeds the spatial coherence
            width of the starlight, which gave the angular size of the star.
            Intensities, unlike fields, do not need to be combined with
            wavelength accuracy, so the telescopes could be crude.
          </p>
          <p>
            Higher orders follow the same pattern. The probability of k
            photons arriving together, relative to independent arrivals, is
            g(k)(0) = k! for thermal light and 1 for a laser. Three thermal
            photons arrive together six times more often than chance.
          </p>
        </Prose>

        <Figure
          id="bunching"
          label="Bunching against delay"
          caption="Solid: g2(τ) for thermal light, from the Siegert relation. Dashed: an ideal laser at 1. The delay is in units of τc. Both line shapes start at 2 and end at 1. At τ = τc, the Lorentzian line reads 1.135 and the Gaussian 1.043."
        >
          <OcBunching />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Bunching half a coherence time out"
          question="Thermal light with a Lorentzian line has τc = 2 ns. Find g2 at τ = 0, at τ = 1 ns and at τ = 10 ns."
          steps={[
            { do: 'g2(0) = 1 + 1 = 2.', why: '|g1(0)| = 1.' },
            { do: 'g2(1 ns) = 1 + exp(−2 × 1/2) = 1 + e⁻¹ = 1.368.', why: '|g1|² = exp(−2|τ|/τc).' },
            { do: 'g2(10 ns) = 1 + e⁻¹⁰ = 1.000.', why: 'Five coherence times: the photons are independent.' },
          ]}
          answer={<p>2, 1.368 and 1.000. The excess pairs all sit within a few nanoseconds of zero delay, so a correlator must resolve times shorter than τc to see bunching.</p>}
        />

        <Rail>
          <Takeaway>
            Chaotic light: g2(τ) = 1 + |g1(τ)|², 2 at zero, back to 1 after a
            few τc. Laser: 1. Thermal g(k)(0) = k!.
          </Takeaway>

          <RealWorld title="Measuring a star with intensities">
            For a star seen as a uniform disc of angular diameter θ, the
            correlation first returns to 1 at a telescope separation
            d = 1.22 λ/θ. A star 5 milliarcseconds across at λ = 440 nm needs
            d = 22.1 m.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="A slow detector averages over 100 τc. What g2(0) does it report for thermal light?"
          answer="Close to 1. The bunching peak is only about τc wide, so averaging over 100 τc dilutes it almost completely. Seeing bunching needs a detector faster than the coherence time."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-antibunching') && (
      <Part
        id="part-antibunching"
        index={5}
        eyebrow="Antibunching"
        title="One atom cannot emit two photons at once"
        lede="Light from a single emitter does what no classical field can: g2 starts at zero and rises."
      >
        <Split>
        <Prose>
          <p>
            Drive a single two-level atom on resonance with a laser of Rabi
            frequency Ω. The excited state decays at rate Γ, the Einstein A
            coefficient, emitting one photon each time. Right after a photon
            the atom is in its ground state, so it cannot emit another one at
            once. It must first be driven back up. Hence g2(0) = 0.
          </p>
          <p>
            In fact g2(τ) is the excited population at time τ, starting from
            the ground state, divided by its steady value. Solving the optical
            Bloch equations gives (Carmichael and Walls, 1976)
          </p>
          <MathText value="g^{(2)}(\tau) = 1 - e^{-3\Gamma\tau/4}\left[\cos\mu\tau + \frac{3\Gamma}{4\mu}\sin\mu\tau\right], \qquad \mu = \sqrt{\Omega^{2} - \Gamma^{2}/16}" display />
          <p>
            At weak drive this becomes g2(τ) = (1 − e<sup>−Γτ/2</sup>)²: a
            smooth rise over a few lifetimes. At strong drive the atom
            Rabi-oscillates back up, g2 overshoots 1, and it rings at about
            Ω before settling.
          </p>
          <p>
            g2(0) = 0 &lt; g2(τ) breaks both classical inequalities of part
            03. Kimble, Dagenais and Mandel first saw this antibunching in
            1977, from a beam of sodium atoms. It was the first direct
            evidence of light that has no classical description.
          </p>
          <p>
            Real sources are never perfectly clean. Stray laser light and
            other emitters add photons that arrive independently. If a
            fraction ρ of the detected photons come from the single emitter
            and the rest are such background, the dip at zero delay fills in
            to g2(0) = 1 − ρ². A measured g2(0) of 0.4, for example, means
            ρ = √0.6 = 0.77: about a quarter of the light is background.
          </p>
        </Prose>

        <Figure
          id="antibunching"
          label="Antibunching from one atom"
          caption="g2(τ) for one atom driven on resonance, with time in lifetimes, Γτ. Choose the drive Ω. Every curve starts at 0. At Ω = 0.25 Γ it rises smoothly to 1. At Ω = 3 Γ it overshoots to 1.45 near Γτ = 1.05 and rings down. The excited population sets the photon rate, Γ times that population."
        >
          <OcAntibunching />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Weak drive, one lifetime out"
          question="An atom is driven weakly. Find g2 at τ = 1/Γ, and the delay at which g2 reaches 0.25."
          steps={[
            { do: 'g2(1/Γ) = (1 − exp(−0.5))² = (0.3935)² = 0.155.', why: 'The weak-drive form.' },
            { do: '(1 − exp(−Γτ/2))² = 0.25 means exp(−Γτ/2) = 0.5.', why: 'Take the square root first.' },
            { do: 'Γτ = 2 ln 2 = 1.386.', why: 'Solve for τ.' },
          ]}
          answer={<p>0.155 after one lifetime, and 0.25 after 1.39 lifetimes. A source with a 1 ns lifetime hardly ever emits two photons within a nanosecond.</p>}
        />

        <Rail>
          <Takeaway>
            One emitter: g2(0) = 0. Weak drive: (1 − e<sup>−Γτ/2</sup>)².
            Strong drive: Rabi ringing above 1. g2(0) &lt; g2(τ) is impossible
            for classical light.
          </Takeaway>

          <RealWorld title="Single-photon sources">
            Quantum dots, colour centres and trapped ions are all single
            emitters. A dot with a 1 ns lifetime emits at most about Γ/2, or
            5 × 10⁸ photons per second, and its measured g2(0) shows how often
            a stray second photon gets through.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Two identical atoms, independent, are focused onto the same detectors. Is g2(0) still 0?"
          answer="No. One atom can emit while the other does, so pairs at zero delay are possible. For N independent emitters g2(0) = 1 − 1/N, so two atoms give 0.5."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-correlator') && (
      <Part
        id="part-correlator"
        index={6}
        eyebrow="The correlator"
        title="Measuring g2(τ) from a list of arrival times"
        lede="A correlator turns clicks into g2. It counts how often two photons are separated by each delay, and compares that with chance."
      >
        <Split>
        <Prose>
          <p>
            Modern correlators time-tag every click: they record its arrival
            time to a few picoseconds. Afterwards, for every pair of photons,
            you take the delay between them and add it to a histogram with
            bins of width b, up to some maximum delay.
          </p>
          <p>
            Independent photons at mean rate R̄ = N/T, counted for a time T,
            put about N × R̄ × b pairs into every bin. Dividing each bin by that
            number gives the measured g2:
          </p>
          <MathText value="g^{(2)}(\tau_k) \approx \frac{\text{pairs in bin } k}{N \bar R\, b}, \qquad \bar R = N/T" display />
          <p>
            A bin with C pairs carries a counting error of about √C, so the
            measured g2 scatters by about 1/√C. Thermal light scatters more,
            because its pairs come in bunches.
          </p>
          <p>
            Older experiments used a start-stop counter, which only measures
            the time from each photon to the next one. That matches g2 only
            when R̄ times the largest delay is much less than 1. The run in
            Fig. 5 has R̄ × 6 ns = 2.4, so it needs all pairs.
          </p>
          <p>
            Detector losses do not change the result. Each photon is detected
            independently with some efficiency, which scales the pairs and N²
            alike.
          </p>
          <p>
            Timing does. Each detector reports a click a little early or late,
            by its timing jitter, typically tens to hundreds of picoseconds.
            The jitter of the two detectors blurs every feature of g2(τ)
            narrower than itself. A bunching peak of thermal light with
            τc = 1 ps is far too narrow for a typical detector: the measured
            peak is almost flat, which is why Hanbury Brown and Twiss needed
            a very broad optical band and a fast electronic correlator.
          </p>
        </Prose>

        <Figure
          id="histogram"
          label="A correlator run on simulated photons"
          caption="Bars: the measured g2 from 10 µs of simulated photons, seed 1, in 0.25 ns bins. Line: the theory averaged over each bin. Thermal light (τc = 1 ns) reads 1.84 in the first bin against 1.79 in theory. The laser reads 0.95 against 1. One atom (Γ = Ω = 1 per ns) reads 0.00. Each bar scatters by a few percent, because each holds a few hundred pairs."
        >
          <OcHistogram />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Normalising the laser run"
          question="The laser run of Fig. 5 recorded 4,068 photons in 10 µs. Its first 0.25 ns bin holds 394 pairs. Find the measured g2 and its error."
          steps={[
            { do: 'R̄ = 4,068/10,000 ns = 0.407 per ns.', why: 'Mean rate.' },
            { do: 'Expected pairs: N R̄ b = 4,068 × 0.407 × 0.25 = 413.7.', why: 'Independent photons.' },
            { do: 'g2 = 394/413.7 = 0.95, error about 1/√413.7 = 0.05.', why: 'Counting statistics.' },
          ]}
          answer={<p>0.95 ± 0.05: consistent with g2 = 1. One bin alone cannot show a laser is not slightly bunched; many bins, or a longer run, can.</p>}
        />

        <Rail>
          <Takeaway>
            Histogram the delays between all pairs, divide by N R̄ b. A bin
            with C pairs is good to about 1/√C. Loss does not change g2.
          </Takeaway>

          <Trap
            claim="A measured g2(0) of 0.4 means the source emits single photons 60% of the time."
            truth="g2(0) is a ratio of pair rates, not a fraction of single photons. One emitter with a fraction ρ of its light as signal gives 1 − ρ², so 0.4 means ρ = 0.77; but N independent emitters give 1 − 1/N, so a reading needs a model of the source to interpret."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="You run the laser for 40 µs instead of 10 µs at the same rate. By how much does the error on each bin shrink?"
          answer="Four times the time gives four times the photons and sixteen times the pairs per bin, since pairs grow as N². The error 1/√C shrinks by four."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-hom') && (
      <Part
        id="part-hom"
        index={7}
        eyebrow="Hong-Ou-Mandel"
        title="Two photons leave together, unless one is late"
        lede="Two identical photons on a beam splitter always leave by the same port. Delay one, and the effect fades over the length of a photon."
      >
        <Split>
        <Prose>
          <p>
            The <LessonLink id="identical_particles" /> lesson sent two
            identical photons into the two inputs of a 50:50 beam splitter
            at the same moment. The two ways of both leaving by different
            ports cancel, so the photons always leave together and a
            coincidence counter on the two outputs reads zero.
          </p>
          <p>
            Now delay one photon by τ. If the photons are wavepackets of rms
            duration σ, the cancellation needs them to overlap in time. The
            coincidence probability becomes
          </p>
          <MathText value="P_{c}(\tau) = \tfrac{1}{2}\left[1 - D\, e^{-\tau^{2}/(4\sigma^{2})}\right]" display />
          <p>
            Here D, between 0 and 1, says how alike the photons are in every
            other way: polarisation, colour and shape. Far from zero delay the
            photons act independently and P<sub>c</sub> = ½. The dip has full
            width 4σ√(ln 2) = 3.33σ, so it measures the length of a photon,
            which is its coherence time. The depth of the dip, D, measures
            how indistinguishable the photons are.
          </p>
          <p>
            Hong, Ou and Mandel used this in 1987 to measure time intervals of
            well under a picosecond with ordinary detectors. Classical light
            can also dip, but never below half of the far value: its dip
            visibility is at most 0.5. A deeper dip needs single photons.
            The <LessonLink id="photonic_computing" /> lesson uses this
            interference as the basic two-photon operation.
          </p>
          <p>
            The same measurement grades single-photon sources. Send two
            photons from one source, emitted one after the other, onto the
            beam splitter so that they meet, and read the depth of the dip.
            That depth is D, their indistinguishability. A source meant for
            photonic computing needs D close to 1, because every two-photon
            gate depends on this cancellation.
          </p>
        </Prose>

        <Figure
          id="hom"
          label="The Hong-Ou-Mandel dip"
          caption="The chance that the two photons leave by different ports, against the delay between them, for wavepackets with σ = 0.5 ps. At D = 1 it falls to 0 at zero delay, and the dip is 1.67 ps wide. Lower D to 0.9: the floor rises to 0.05. The dotted line at 0.25 is the deepest dip classical light can give."
        >
          <OcHom />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Reading a dip"
          question="Photons with σ = 0.5 ps and D = 1. Find the coincidence probability at τ = σ, and the delay where it reaches 0.25. Then find the floor for D = 0.9."
          steps={[
            { do: 'At τ = σ: ½(1 − exp(−1/4)) = ½(1 − 0.779) = 0.111.', why: 'τ²/(4σ²) = 1/4.' },
            { do: '0.25 = ½(1 − exp(−τ²/4σ²)) gives exp(−τ²/4σ²) = 0.5, so τ = 2σ√(ln 2) = 0.833 ps.', why: 'Half depth: half the full width.' },
            { do: 'D = 0.9 at τ = 0: ½(1 − 0.9) = 0.05.', why: 'The floor is ½(1 − D).' },
          ]}
          answer={<p>0.111 at one σ, half depth at ±0.833 ps (a full width of 1.67 ps), and a floor of 0.05 when the photons are 90% alike.</p>}
        />

        <Rail>
          <Takeaway>
            P<sub>c</sub>(τ) = ½[1 − D e<sup>−τ²/4σ²</sup>]. Width 3.33σ
            measures the photon length; depth D measures how alike the
            photons are. Classical light: depth at most 0.5.
          </Takeaway>

          <Trap
            claim="The photons stick together because they interact at the beam splitter."
            truth="Photons do not interact with each other there. The dip comes from interference of the two-photon amplitudes: both reflected and both transmitted cancel when nothing can tell the photons apart."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A measured dip has a floor of 0.10 against 0.5 far away. What is D, and could a classical field do this?"
          answer="½(1 − D) = 0.10 gives D = 0.8, a visibility of 0.8. Classical light cannot dip deeper than visibility 0.5, so this needs single photons."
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
        lede="Seven claims, each next to the result or the figure that supports it."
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
            g1 is the fringes and the spectrum. g2 is the photon pairs, and
            only g2 tells a laser from a lamp from a single atom: 1, then
            1 + |g1|², then a dip to 0.
          </Takeaway>

          <SelfCheck
            question="Three sources have the same spectrum. Their g2 at zero delay read 2.0, 1.0 and 0.1. Which is which?"
            answer="2.0 is thermal (chaotic) light, 1.0 is a laser, and 0.1 is a single emitter with a little background. g1 could not separate them, because they share a spectrum."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below sweeps the visibility of two line shapes, runs a correlator on thermal, laser and single-atom photons, and scans a Hong-Ou-Mandel dip. Next in the course is <LessonLink id="light_matter_interaction" />, which derives the Rabi oscillation that made the single atom&apos;s g2 ring.</>}
        settled={[
          'Relate fringe visibility to g1(τ), and g1 to the spectrum.',
          'Convert between linewidth and coherence time.',
          'Explain normal ordering and the classical limits on g2.',
          'Sketch g2(τ) for thermal light, a laser and a single atom.',
          'Normalise a correlator histogram and give its error.',
          'Read a Hong-Ou-Mandel dip for the photon length and indistinguishability.',
        ]}
        deferred={[
          {
            k: 'Where the atom\'s g2 comes from',
            v: <>The Rabi oscillation and the optical Bloch equations behind part 05 are <LessonLink id="light_matter_interaction" />; the decay rate Γ itself is derived in <LessonLink id="master_equation" />.</>,
          },
          {
            k: 'Using two-photon interference',
            v: <><LessonLink id="photonic_computing" /> builds gates from Hong-Ou-Mandel interference.</>,
          },
          {
            k: 'Further reading',
            v: 'C. C. Gerry and P. L. Knight, Introductory Quantum Optics, the chapters on optical coherence theory and on beam splitters and interferometers. R. Loudon, The Quantum Theory of Light, 3rd ed., the chapters on classical and quantum coherence. M. Fox, Quantum Optics: An Introduction, the chapters on photon statistics and antibunching. R. J. Glauber, Physical Review 130, 2529 (1963). H. J. Kimble, M. Dagenais and L. Mandel, Physical Review Letters 39, 691 (1977). C. K. Hong, Z. Y. Ou and L. Mandel, Physical Review Letters 59, 2044 (1987).',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

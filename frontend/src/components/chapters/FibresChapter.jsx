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
import FbRays from './figures/FbRays.jsx'
import FbSlab from './figures/FbSlab.jsx'
import FbVNumber from './figures/FbVNumber.jsx'
import FbLoss from './figures/FbLoss.jsx'
import FbModal from './figures/FbModal.jsx'
import FbPulse from './figures/FbPulse.jsx'
import FbPmd from './figures/FbPmd.jsx'
import FbWdm from './figures/FbWdm.jsx'
import FbComponents from './figures/FbComponents.jsx'
import './chapters.css'

/**
 * Fibres and Multiplexing, the last lesson of the Optical Communication
 * elective (AICTE: wave equations, reflection and transmission; single and
 * multimode fibre, attenuation and dispersion; polarisation, wavelength and
 * time multiplexing and WDM components).
 *
 * Follows Keiser, Optical Fiber Communications (5th ed.), Senior, Optical
 * Fiber Communications (3rd ed.), Agrawal, Fiber-Optic Communication Systems,
 * Saleh and Teich (fibre optics chapter) and the NPTEL courses the
 * curriculum names.
 *
 *  - 01 guiding light by total internal reflection: NA and acceptance.
 *  - 02 modes as solutions of the wave equation: the slab waveguide.
 *  - 03 the V number: single-mode and multimode fibre, mode field diameter.
 *  - 04 attenuation: Rayleigh scattering, the infrared edge, the water peak.
 *  - 05 modal dispersion, step and graded index.
 *  - 06 chromatic dispersion, a Gaussian pulse broadening.
 *  - 07 polarisation mode dispersion, dispersion management and DSP.
 *  - 08 multiplexing: time, wavelength, polarisation, space.
 *  - 09 WDM components, amplifiers, and quantum signals in the same fibre.
 *  - 10 the chapter on one page.
 *
 * Every number comes from lib/comm/fibres.js; the chapter test pins them.
 */

const FIGURES = ['rays', 'slab', 'vnumber', 'loss', 'modal', 'pulse', 'pmd', 'wdm', 'components']

const RECORD = [
  { k: 'Assumes', v: <>Decibels and the O, C and L bands from <LessonLink id="optical_links" />, and the pulse and bit rate ideas of <LessonLink id="transmitters_and_modulation" /> and <LessonLink id="receivers_and_noise" />. Modes as standing waves come from <LessonLink id="wave_equation" />, bound states from <LessonLink id="one_dimensional_potentials" />, and polarisation from <LessonLink id="optical_bench" />.</> },
  { k: 'Figures', v: '9, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Nine worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'Light stays in the core by total internal reflection; NA = √(n1² − n2²) sets the steepest ray it accepts.', rests: 'n1 = 1.48, n2 = 1.46: NA = 0.2425, acceptance 14.0°, critical angle 80.6° (Fig. 1).' },
  { claim: 'A guide carries only certain field patterns, its modes; a slab of thickness d carries ⌊Vs/π⌋ + 1 of them.', rests: 'Slabs of 1, 4 and 10 µm at 1550 nm carry 1, 2 and 4 modes (Fig. 2).' },
  { claim: 'A step-index fibre is single-mode when V = (2πa/λ) NA is below 2.405; a multimode fibre carries about V²/2 modes.', rests: 'The illustrative fibre has V = 1.99 at 1550 nm, cut-off 1285 nm and a 10.4 µm mode field; a 50 µm core at 850 nm carries about 683 modes (Fig. 3).' },
  { claim: 'Loss falls as 1/λ⁴ from scattering until infrared absorption takes over, leaving a minimum near 1550 nm.', rests: 'The model gives 1.63 dB/km at 850 nm, 0.29 at 1310 and 0.168 at 1550 (Fig. 4).' },
  { claim: 'Modal dispersion spreads a pulse by L n1 Δ/c in step-index fibre; a graded index cuts it about 600 times.', rests: '66.3 ns per km, so about 7.5 Mb/s over 1 km; 0.111 ns per km graded (Fig. 5).' },
  { claim: 'Chromatic dispersion spreads a pulse by |D| L Δλ; standard fibre has D near 17.5 ps/(nm km) at 1550 nm and zero near 1310.', rests: '100 km with a 0.1 nm source: 175 ps, about 2.9 Gb/s; a 25 ps pulse widens 3.70 times (Fig. 6).' },
  { claim: 'PMD grows only as √L, because the delays of many short sections add like a random walk.', rests: '0.1 ps/√km gives 1 ps over 100 km and 10 ps over 10,000 km (Fig. 7).' },
  { claim: 'Multiplexing shares a fibre: by time slot, by wavelength on the ITU grid, by polarisation and by space.', rests: 'The C band holds 44 channels at 100 GHz and 87 at 50 GHz; two polarisations double the capacity (Fig. 8).' },
  { claim: 'WDM systems rest on filters, gratings and the EDFA, but a quantum signal cannot be amplified, so it shares the fibre with care.', rests: 'The table of parts (Fig. 9), and the no-cloning theorem.' },
]

export default function FibresChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('fibres_and_multiplexing', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="fibres_and_multiplexing"
        title="Fibres and Multiplexing"
        lede="A strand of glass thinner than a hair carries most of the world's data, across oceans, with less than a fifth of a decibel lost per kilometre. This lesson explains how: why light stays inside the fibre, why a thin core carries only one mode, what makes light fade and pulses spread, and how one fibre is shared by many signals at once."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Compute the numerical aperture, acceptance angle and critical angle of a fibre.</li>
            <li>Explain what a mode is, as a solution of the wave equation that fits the guide.</li>
            <li>Use the V number to decide whether a fibre is single-mode, and estimate its mode count.</li>
            <li>Say why fibre loss is lowest near 1550 nm.</li>
            <li>Compute modal and chromatic pulse spread, and the bit rate each allows.</li>
            <li>Explain why polarisation mode dispersion grows only as the square root of length.</li>
            <li>Count channels on the ITU grid and the capacity of a WDM system.</li>
            <li>Say why a quantum signal cannot use an optical amplifier.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-tir') && (
      <Part
        id="part-tir"
        index={1}
        eyebrow="Guiding light"
        title="Total internal reflection, and how steep a ray can be"
        lede="A fibre is a glass core inside a glass cladding of slightly lower index. Light that strikes the boundary at a shallow enough angle cannot leave."
      >
        <Split>
        <Prose>
          <p>
            The <b>refractive index</b> n of a material is how much slower
            light travels in it than in vacuum. Silica glass has n near 1.46.
            A fibre has a <b>core</b> of index n<sub>1</sub> and a
            <b> cladding</b> of slightly lower index n<sub>2</sub>.
          </p>
          <p>
            At a boundary, light bends by Snell&apos;s law,
            n<sub>1</sub> sin θ<sub>1</sub> = n<sub>2</sub> sin θ<sub>2</sub>,{' '}
            with angles measured from the normal to the surface. Going from
            high index to low, the light bends away from the normal. At the
            <b> critical angle</b> θ<sub>c</sub>, given by
            sin θ<sub>c</sub> = n<sub>2</sub>/n<sub>1</sub>, it would leave
            along the surface. At any steeper angle from the normal no light
            leaves at all: this is <b>total internal reflection</b>.
          </p>
          <p>
            A ray launched from air at angle θ<sub>0</sub> to the axis bends
            into the core, then meets the wall. It is guided only if it meets
            the wall beyond the critical angle. That limits the launch angle
            to the <b>acceptance angle</b>, set by the <b>numerical
            aperture</b>:
          </p>
          <MathText value="\text{NA} \;=\; \sin\theta_{0,\max} \;=\; \sqrt{n_1^2 - n_2^2}." display />
          <p>
            The ray picture is useful but incomplete. Part 02 shows that only
            certain patterns of light, the modes, can travel in the core.
          </p>
        </Prose>

        <Figure
          id="rays"
          label="A ray in a fibre"
          caption="A side view of a core (n1 = 1.48) between claddings (n2 = 1.46). Drag the launch angle. At 10° the ray meets the wall at 83.3° from the normal, beyond the 80.6° critical angle, and zigzags down the core. At 20° it meets the wall at 76.6° and leaks out at every bounce (dashed). The change happens at the 14.0° acceptance angle."
        >
          <FbRays />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Numerical aperture and acceptance"
          question="A fibre has a core of index 1.48 and a cladding of 1.46. Find the critical angle, the numerical aperture and the acceptance angle in air."
          steps={[
            { do: 'sin θc = 1.46/1.48 = 0.9865, so θc = 80.6°.', why: 'Critical angle from the normal.' },
            { do: 'NA = √(1.48² − 1.46²) = √0.0588 = 0.2425.', why: 'The definition of NA.' },
            { do: 'θ0,max = arcsin 0.2425 = 14.0°.', why: 'From air, n0 = 1.' },
          ]}
          answer={<p>The core accepts light within a cone of 14.0° half-angle. A fibre with a larger index difference accepts a wider cone, but, as part 05 shows, spreads pulses more.</p>}
        />

        <Rail>
          <Takeaway>
            Light is guided by total internal reflection. NA = √(n1² − n2²)
            is the sine of the steepest launch angle the core accepts.
          </Takeaway>

          <Trap
            claim="The cladding is a mirror coating."
            truth="It is glass, only about 1% lower in index than the core. Total internal reflection needs no mirror: the index step alone keeps shallow rays inside, with no loss at the reflection."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Raise the cladding index from 1.46 to 1.47, with the core still 1.48. Does the acceptance angle grow or shrink?"
          answer="It shrinks. NA = √(1.48² − 1.47²) = 0.172, so the acceptance angle falls to about 9.9°. A smaller index step guides only shallower rays."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-modes') && (
      <Part
        id="part-modes"
        index={2}
        eyebrow="Modes"
        title="Only certain patterns fit the guide"
        lede="Light is a wave, so the core is a boundary value problem. Like a string or a particle in a well, it allows only certain solutions: the modes."
      >
        <Split>
        <Prose>
          <p>
            The electric field in the fibre obeys the wave equation of{' '}
            <LessonLink id="wave_equation" />. A <b>mode</b> is a field
            pattern across the guide that keeps its shape as it travels.
            Inside the core it oscillates; outside, in the cladding, it
            decays. Joining the two smoothly at the boundary allows only
            certain patterns.
          </p>
          <p>
            This is the same problem as a particle in a finite well in{' '}
            <LessonLink id="one_dimensional_potentials" />: oscillating
            inside, decaying outside, with a few bound states. The core plays
            the well, and the index step plays its depth.
          </p>
          <p>
            The simplest guide is a <b>slab</b>: a flat core of thickness d
            between claddings. Write k<sub>0</sub> = 2π/λ. Its guided modes
            are counted by one number,
          </p>
          <MathText value="V_s \;=\; k_0\, d\, \text{NA}, \qquad \text{number of modes} \;=\; \left\lfloor V_s/\pi \right\rfloor + 1." display />
          <p>
            Each mode travels at its own speed, set by its <b>effective
            index</b> n<sub>eff</sub>, which lies between n<sub>2</sub> and
            n<sub>1</sub>. The lowest mode is most confined, so its effective
            index is closest to the core&apos;s.
          </p>
        </Prose>

        <Figure
          id="slab"
          label="The modes of a slab"
          caption="The transverse field of each guided mode of a slab (n1 = 1.48, n2 = 1.46) at 1550 nm; the shaded band is the core. Choose 1 µm: one mode, a single hump that leaks well into the cladding. At 4 µm a second mode appears, with a node at the centre. At 10 µm there are four. Each count matches ⌊Vs/π⌋ + 1."
        >
          <FbSlab />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Counting slab modes"
          question="A slab of thickness 4 µm has n1 = 1.48 and n2 = 1.46. How many modes does it guide at 1550 nm?"
          steps={[
            { do: 'Vs = (2π/1.55) × 4 × 0.2425 = 3.93.', why: 'Vs = k0 d NA with d and λ in µm.' },
            { do: '3.93/π = 1.25, so ⌊1.25⌋ + 1 = 2.', why: 'A new mode appears each time Vs passes a multiple of π.' },
            { do: 'The effective indices are 1.4746 and 1.4618.', why: 'Solved from the boundary conditions; both lie between 1.46 and 1.48.' },
          ]}
          answer={<p>Two modes. The second has an effective index barely above the cladding, so it is weakly guided: a slightly thinner slab would lose it.</p>}
        />

        <Rail>
          <Takeaway>
            A mode is a field pattern that fits the guide, oscillating in the
            core and decaying outside. A slab carries ⌊Vs/π⌋ + 1 of them.
          </Takeaway>

          <Trap
            claim="Every ray angle inside the acceptance cone travels."
            truth="Only the angles that match a mode do. The continuous fan of rays in part 01 becomes a short list of modes once the wave nature of light is included."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A slab carries exactly one mode. You make it thinner. Can it lose that mode too?"
          answer="No. The symmetric slab always carries its lowest mode, at any thickness, just as a symmetric finite well always holds one bound state. A thinner slab only spreads that mode further into the cladding."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-v-number') && (
      <Part
        id="part-v-number"
        index={3}
        eyebrow="Single-mode and multimode"
        title="One number decides how many modes a fibre carries"
        lede="A round fibre has its own version of the slab's rule. Below a V number of 2.405 it carries one mode, and that single mode is what long-distance links use."
      >
        <Split>
        <Prose>
          <p>
            For a round step-index fibre of core radius a, the counting
            number is the <b>V number</b>, or normalised frequency:
          </p>
          <MathText value="V \;=\; \frac{2\pi a}{\lambda}\,\text{NA}." display />
          <p>
            Below V = 2.405 the fibre carries one mode (in two
            polarisations). That number is the first zero of a Bessel
            function, the round-core version of the slab&apos;s π. A fibre with
            V below 2.405 is <b>single-mode</b>. Setting V = 2.405 gives the
            <b> cut-off wavelength</b>: above it, the fibre is single-mode.
          </p>
          <p>
            A <b>multimode</b> fibre has a large core and V far above 2.405.
            It carries roughly V²/2 modes. Its large core is easy to couple
            light into, so it suits short links with cheap sources.
          </p>
          <p>
            The single mode is not confined to the core: part of it travels
            in the cladding. Its width is the <b>mode field diameter</b>,{' '}
            estimated by Marcuse&apos;s formula, w/a = 0.65 + 1.619 V<sup>−3/2</sup>
            + 2.879 V<sup>−6</sup>, with diameter 2w.
          </p>
        </Prose>

        <Figure
          id="vnumber"
          label="V against wavelength"
          caption="V falls as the wavelength grows. The dashed line is the single-mode limit, 2.405. The illustrative single-mode fibre (core radius 4.1 µm, NA 0.12) crosses it at 1285 nm: at 1310 and 1550 nm it is single-mode, at 850 nm it carries a few modes. Choose a multimode fibre: a 50 µm core at 850 nm has V = 37 and about 683 modes."
        >
          <FbVNumber />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Is this fibre single-mode?"
          question="An illustrative fibre has core radius 4.1 µm and NA 0.12. Find V at 1550 nm, its cut-off wavelength and its mode field diameter."
          steps={[
            { do: 'V = (2π × 4.1/1.55) × 0.12 = 1.99.', why: 'Below 2.405, so single-mode.' },
            { do: 'λc = 2π × 4.1 × 0.12/2.405 = 1.285 µm.', why: 'Set V = 2.405 and solve for λ.' },
            { do: 'w/a = 0.65 + 1.619/2.817 + 2.879/62.9 = 1.27, so w = 5.21 µm.', why: 'Marcuse’s formula: V to the power 1.5 is 2.817 and to the power 6 is 62.9.' },
            { do: 'Mode field diameter 2w = 10.4 µm.', why: 'Wider than the 8.2 µm core.' },
          ]}
          answer={<p>V = 1.99, single-mode above 1285 nm, with a mode field diameter of 10.4 µm. Standard single-mode fibre has a mode field near 10.4 µm at 1550 nm too, which is why these values were chosen; they are a model, not a datasheet.</p>}
        />

        <Rail>
          <Takeaway>
            V = (2πa/λ) NA. Below 2.405: single-mode. Far above: about V²/2
            modes. The single mode spreads beyond the core, into a mode field
            about 10 µm wide.
          </Takeaway>

          <RealWorld title="Why single-mode wins over distance">
            Different modes travel at different speeds, so a pulse spread over
            many modes arrives smeared (part 05). A single-mode fibre has no
            such spread, which is why long links, and the fibre links of quantum key
            distribution in <LessonLink id="qkd_in_practice" />, use
            single-mode fibre.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="The illustrative single-mode fibre is used at 850 nm. Is it still single-mode?"
          answer="No. V = 2π × 4.1 × 0.12/0.85 = 3.64, above 2.405, so it carries a few modes. Every single-mode fibre becomes multimode at short enough wavelengths."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-attenuation') && (
      <Part
        id="part-attenuation"
        index={4}
        eyebrow="Attenuation"
        title="Why fibre loss is lowest near 1550 nm"
        lede="Glass scatters short wavelengths and absorbs long ones. Between the two lies a window of very low loss."
      >
        <Split>
        <Prose>
          <p>
            <b>Attenuation</b> α is the power lost per kilometre, in dB/km.
            After L km the power is reduced by αL decibels, as in the link
            budget of <LessonLink id="optical_links" />.
          </p>
          <p>
            <b>Rayleigh scattering</b> comes from tiny, frozen-in density
            variations in the glass. It falls as 1/λ<sup>4</sup>, so it is
            sixteen times stronger at 775 nm than at 1550 nm. It is the floor
            at short wavelengths.
          </p>
          <p>
            <b>Infrared absorption</b> comes from vibrations of the silica
            molecules. It rises very steeply beyond about 1.6 µm. Between
            falling scattering and rising absorption there is a minimum, near
            1550 nm.
          </p>
          <p>
            <b>The water peak.</b> Traces of OH in the glass absorb near
            1383 nm. Older fibre has a peak there; modern low-water fibre
            removes most of it, which opens the E band between O and C.
          </p>
        </Prose>

        <Figure
          id="loss"
          label="Attenuation against wavelength (a model)"
          caption="Total loss (solid), with Rayleigh scattering and infrared absorption dashed. The model gives 1.63 dB/km at 850 nm, 0.29 at 1310 and 0.168 at 1550, with its minimum near 1546 nm. Switch to low-water fibre and the bump at 1383 nm drops from 0.73 to 0.23 dB/km. The coefficients are chosen to sit near published curves; real fibre at 1310 nm is usually a little higher, around 0.33 dB/km."
        >
          <FbLoss />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="How much light survives 100 km"
          question="Using the model's 0.168 dB/km at 1550 nm, what fraction of the power is left after 100 km?"
          steps={[
            { do: 'Loss = 0.168 × 100 = 16.8 dB.', why: 'Decibels add along the fibre.' },
            { do: 'Fraction = 10⁻¹·⁶⁸ = 0.021.', why: 'Convert decibels back to a ratio: divide by 10, then raise 10 to that power.' },
          ]}
          answer={<p>About 2.1% of the light arrives. For a classical signal an amplifier restores it. For a single photon there is no amplifier, which is why fibre loss sets the reach of quantum key distribution.</p>}
        />

        <Rail>
          <Takeaway>
            Scattering falls as 1/λ⁴ and infrared absorption rises past
            1.6 µm, so silica fibre is clearest near 1550 nm, at about
            0.17 dB/km.
          </Takeaway>

          <Trap
            claim="Loss comes mostly from dirt and bubbles in the glass."
            truth="Modern fibre is so pure that its loss near 1550 nm is close to the floor set by Rayleigh scattering, which comes from the glass itself."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="By how much does Rayleigh scattering change from 1310 nm to 1550 nm?"
          answer="It falls by (1550/1310)⁴ = 1.96, about half. In the model it drops from 0.29 to 0.147 dB/km."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-modal') && (
      <Part
        id="part-modal"
        index={5}
        eyebrow="Modal dispersion"
        title="Different modes, different arrival times"
        lede="In a multimode fibre the light of one pulse travels in many modes. The steep ones take longer paths, so the pulse arrives spread out."
      >
        <Split>
        <Prose>
          <p>
            <b>Dispersion</b> is anything that makes the parts of one pulse
            arrive at different times. It spreads each pulse, and once
            neighbouring pulses overlap the receiver can no longer tell the
            bits apart.
          </p>
          <p>
            In a step-index multimode fibre, the ray along the axis takes the
            shortest path. The steepest guided ray, at the critical angle,
            zigzags and travels farther. Using the relative index difference
            Δ = (n<sub>1</sub><sup>2</sup> − n<sub>2</sub><sup>2</sup>)/(2n<sub>1</sub><sup>2</sup>),
            the spread in arrival times over a length L is
          </p>
          <MathText value="\Delta\tau \;\approx\; \frac{L\, n_1 \Delta}{c}." display />
          <p>
            A rule of thumb used throughout this lesson: a spread uses up the
            bit slot when it reaches half the bit period, so the highest bit
            rate is about B = 1/(2Δτ).
          </p>
          <p>
            A <b>graded-index</b> core has its index falling smoothly from the
            centre outwards. Steep rays then travel through lower-index glass,
            where light is faster, and that almost cancels their longer path.
            For an ideal parabolic profile the spread falls to L n<sub>1</sub>Δ²/(8c).
          </p>
        </Prose>

        <Figure
          id="modal"
          label="Two paths through a multimode fibre"
          caption="The axial ray (straight) and the steepest guided ray in a step-index fibre with n1 = 1.48 and n2 = 1.46. Over 1 km they arrive 66.3 ns apart, which allows only about 7.5 Mb/s. Switch to graded index: the curved ray arrives just 0.111 ns behind, about 600 times less, and the limit rises to about 4.5 Gb/s. Choose 10 km and every spread grows tenfold."
        >
          <FbModal />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Modal spread in step-index fibre"
          question="A step-index fibre has n1 = 1.48 and n2 = 1.46. Find the spread over 1 km and the bit rate it allows."
          steps={[
            { do: 'Δ = (1.48² − 1.46²)/(2 × 1.48²) = 0.0134.', why: 'The relative index difference.' },
            { do: 'Δτ = 1000 × 1.48 × 0.0134/(3.00 × 10⁸) = 6.63 × 10⁻⁸ s = 66.3 ns.', why: 'Δτ ≈ L n1 Δ/c.' },
            { do: 'B = 1/(2 × 66.3 ns) = 7.5 Mb/s.', why: 'The half-slot rule.' },
          ]}
          answer={<p>66.3 ns per kilometre, about 7.5 Mb/s over 1 km. That is why step-index multimode fibre is limited to short, slow links, and graded-index fibre was invented.</p>}
        />

        <Rail>
          <Takeaway>
            Modal spread is L n1 Δ/c in step-index fibre and about 600 times
            less with a graded index. Single-mode fibre has none.
          </Takeaway>

          <Trap
            claim="A bigger index step is always better, because it guides more light."
            truth="It also spreads pulses more, since Δτ grows with Δ. Long-distance fibre uses a small step, about 0.3%, and a single mode."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A 2 km step-index link spreads pulses by 132.5 ns. What bit rate does the half-slot rule allow?"
          answer="1/(2 × 132.5 ns) = 3.8 Mb/s, half the 1 km value, because the spread doubled."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-chromatic') && (
      <Part
        id="part-chromatic"
        index={6}
        eyebrow="Chromatic dispersion"
        title="Different colours, different speeds"
        lede="Even with one mode, a pulse contains a spread of wavelengths, and glass carries each at a slightly different speed."
      >
        <Split>
        <Prose>
          <p>
            A real source is never one wavelength. Its spectral width Δλ is
            the range of wavelengths it emits. In glass the speed of a pulse
            depends on wavelength, so each part of the spectrum arrives at a
            slightly different time. This is <b>chromatic dispersion</b>.
          </p>
          <p>
            Its strength is the <b>dispersion parameter</b> D, in ps/(nm km):
            the delay difference per nanometre of spectrum per kilometre of
            fibre. The spread is
          </p>
          <MathText value="\Delta\tau \;=\; |D|\, L\, \Delta\lambda." display />
          <p>
            For standard single-mode fibre, D crosses zero near 1310 nm and is
            about 17.5 ps/(nm km) at 1550 nm (the ITU G.652 approximation
            gives 17.46). <b>Dispersion-shifted</b> fibre moves the zero to
            1550 nm.
          </p>
          <p>
            A short pulse has a wide spectrum, so it spreads fastest. For a
            Gaussian pulse of half-width T<sub>0</sub> the spreading length is
            L<sub>D</sub> = T<sub>0</sub>²/|β<sub>2</sub>|, where
            β<sub>2</sub> = −Dλ²/(2πc). After a length L the pulse is
            √(1 + (L/L<sub>D</sub>)²) times wider.
          </p>
        </Prose>

        <Figure
          id="pulse"
          label="A pulse spreading in single-mode fibre"
          caption="A Gaussian pulse with T0 = 25 ps at 1550 nm (dashed), propagated numerically through standard fibre with D = 17.5 ps/(nm km); the spreading length is 28.1 km. Choose 25 km: 1.34 times wider. At 50 km it is 2.04 times wider with half its peak height, and at 100 km 3.70 times wider. The computed width matches the formula at every length, and the pulse keeps its energy as it spreads."
        >
          <FbPulse />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The bit rate a laser's linewidth allows"
          question="A source with a 0.1 nm spectral width sends pulses through 100 km of standard fibre at 1550 nm. Find the spread and the bit rate it allows."
          steps={[
            { do: 'D = 17.46 ps/(nm km) at 1550 nm.', why: 'The G.652 approximation.' },
            { do: 'Δτ = 17.46 × 100 × 0.1 = 175 ps.', why: 'Δτ = |D| L Δλ.' },
            { do: 'B = 1/(2 × 175 ps) = 2.9 Gb/s.', why: 'The half-slot rule.' },
          ]}
          answer={<p>About 2.9 Gb/s. A source ten times narrower allows ten times the rate, until the signal's own modulation sets the spectrum width (see the trap).</p>}
        />

        <Rail>
          <Takeaway>
            Δτ = |D| L Δλ. Standard fibre has D ≈ 17.5 ps/(nm km) at 1550 nm
            and zero near 1310 nm; a short pulse spreads over the length
            T0²/|β2|.
          </Takeaway>

          <Trap
            claim="A laser with a very narrow line removes chromatic dispersion."
            truth="Modulating light at a bit rate B widens its spectrum to about B in frequency. At 10 Gb/s near 1550 nm that is about 0.08 nm, whatever the laser's own linewidth."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="At 1310 nm, D in standard fibre is zero. Does a pulse there not spread at all?"
          answer="It spreads much less, but not zero: the slope of D and polarisation effects remain. That is why early long links ran at 1310 nm, until amplifiers and dispersion compensation made the lower loss at 1550 nm worth using."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-pmd') && (
      <Part
        id="part-pmd"
        index={7}
        eyebrow="Polarisation mode dispersion"
        title="Two polarisations, slightly different speeds"
        lede="A real fibre is not perfectly round, so its two polarisations travel at slightly different speeds. The effect wanders along the fibre, and adds up like a random walk."
      >
        <Split>
        <Prose>
          <p>
            A single-mode fibre actually carries two modes: the two
            polarisations of <LessonLink id="optical_bench" />. In a perfectly
            round fibre they travel together. Real fibre is slightly oval and
            stressed, so they travel at slightly different speeds. This is
            <b> birefringence</b>, and the delay it causes is <b>polarisation
            mode dispersion</b> (PMD).
          </p>
          <p>
            The birefringence changes direction randomly along the fibre.
            Each short section adds a small delay, in a random direction, so
            the delays add like steps of a random walk. After N sections the
            total grows as √N, not N, and the mean spread is
          </p>
          <MathText value="\Delta\tau_{\text{PMD}} \;=\; D_{\text{PMD}}\,\sqrt{L}." display />
          <p>
            Modern fibre has D<sub>PMD</sub> around 0.1 ps/√km or less. PMD
            also changes with temperature and handling, so it cannot be
            compensated once and forgotten.
          </p>
          <p>
            <b>Fighting dispersion.</b> Older links inserted spools of
            dispersion-compensating fibre with the opposite sign of D. Today
            most high-speed links use <b>coherent detection</b> with digital
            signal processing: the receiver measures the full field and undoes
            chromatic dispersion and PMD in software.
          </p>
        </Prose>

        <Figure
          id="pmd"
          label="PMD as a random walk"
          caption="The total polarisation delay along a fibre of 100 sections, each adding one unit δ in a random direction. Three seeded fibres end at 12.1, 10.5 and 8.7 δ: they wander, and none reaches 100. The dashed curve is the average over many fibres, δ√(8N/(3π)), which is 9.2 δ at 100 sections and grows as √N."
        >
          <FbPmd />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="PMD over a long link"
          question="A fibre has DPMD = 0.1 ps/√km. Find the mean PMD spread over 100 km and over 10,000 km."
          steps={[
            { do: '0.1 × √100 = 1 ps.', why: 'Δτ = DPMD √L.' },
            { do: '0.1 × √10,000 = 10 ps.', why: 'A hundred times the length gives ten times the spread.' },
          ]}
          answer={<p>1 ps over 100 km and 10 ps over 10,000 km. Chromatic spread over 100 km was 175 ps with a 0.1 nm source, so PMD matters only for the fastest, longest links.</p>}
        />

        <Rail>
          <Takeaway>
            PMD adds like a random walk: Δτ = DPMD √L, about 1 ps per 100 km
            for modern fibre. Coherent receivers undo both PMD and chromatic
            dispersion digitally.
          </Takeaway>

          <RealWorld title="Polarisation and quantum links">
            Polarisation drifts along a fibre for the same reason PMD exists.
            Quantum key distribution that encodes bits in polarisation must
            track and correct that drift, which is one reason fibre QKD often
            uses phase or time-bin encoding instead (<LessonLink id="qkd_in_practice" />).
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="A link's PMD is 2 ps. You make it four times longer. What is the new PMD?"
          answer="4 ps. PMD grows as √L, and √4 = 2, so it doubles rather than quadrupling."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-multiplexing') && (
      <Part
        id="part-multiplexing"
        index={8}
        eyebrow="Multiplexing"
        title="Many signals in one fibre"
        lede="A single fibre can carry far more than one signal. Multiplexing shares it by time, by wavelength, by polarisation and by space."
      >
        <Split>
        <Prose>
          <p>
            <b>Time-division multiplexing</b> (TDM) interleaves several
            signals, giving each a time slot in turn. Four 2.5 Gb/s signals
            make one 10 Gb/s stream with a 100 ps bit slot; each signal gets
            one slot in every 400 ps frame.
          </p>
          <p>
            <b>Wavelength-division multiplexing</b> (WDM) sends each signal on
            its own wavelength. The channels sit on the <b>ITU grid</b>: the
            frequencies 193.1 THz + nΔf, with spacings Δf of 100, 50 or
            12.5 GHz. The 193.1 THz anchor is 1552.5 nm. Dense WDM is what
            gives a fibre its huge capacity.
          </p>
          <p>
            <b>Polarisation multiplexing</b> sends two independent signals on
            the two polarisations of one wavelength, doubling the capacity. A
            coherent receiver separates them.
          </p>
          <p>
            <b>Space-division multiplexing</b>, the newest, uses several
            cores in one fibre, or several modes of one core.
          </p>
        </Prose>

        <Figure
          id="wdm"
          label="Channels on the ITU grid"
          caption="Each tick is one grid channel inside the chosen band. The C band, 1530 to 1565 nm, is 4.38 THz wide: it holds 44 channels at 100 GHz, 87 at 50 GHz and 351 at 12.5 GHz. Choose the L band (7.07 THz) and the count rises to 71 at 100 GHz. The anchor, 193.1 THz, lies in the C band."
        >
          <FbWdm />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The capacity of a C-band system"
          question="A system uses the C band on a 50 GHz grid, with 100 Gb/s per polarisation and two polarisations. Find the number of channels and the total capacity."
          steps={[
            { do: 'Channels: 87.', why: 'The grid frequencies inside 191.56 to 195.94 THz at 50 GHz steps.' },
            { do: 'Per channel: 2 × 100 = 200 Gb/s.', why: 'Two polarisations.' },
            { do: 'Total: 87 × 200 Gb/s = 17.4 Tb/s.', why: 'Every channel runs in parallel.' },
          ]}
          answer={<p>17.4 Tb/s in one fibre core, from one band. Using the L band as well, and denser formats, takes real systems higher still.</p>}
        />

        <Rail>
          <Takeaway>
            TDM shares time, WDM shares wavelength on the ITU grid around
            193.1 THz, polarisation multiplexing doubles each channel, and
            space-division adds cores.
          </Takeaway>

          <Trap
            claim="Halving the grid spacing always doubles the capacity."
            truth="It doubles the number of channels, but each channel then has half the spectrum, so it must carry fewer bits per second or use a denser format. Spectrum, not channel count, is the real limit."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="TDM interleaves 16 signals of 2.5 Gb/s. What is the aggregate rate and the bit slot?"
          answer="16 × 2.5 = 40 Gb/s, with a bit slot of 1/(40 Gb/s) = 25 ps. The frame is still 400 ps."
        />
      </Part>
      )}

      {/* 09 */}
      {show('part-components') && (
      <Part
        id="part-components"
        index={9}
        eyebrow="Components and quantum signals"
        title="The parts of a WDM system, and what a quantum channel cannot use"
        lede="WDM is built from filters, gratings and amplifiers. One of them, the amplifier, is exactly what a quantum signal must avoid."
      >
        <Split>
        <Prose>
          <p>
            Channels are combined and separated by wavelength-selective
            parts. <b>Thin-film filters</b> and <b>fibre Bragg
            gratings</b> pick out one channel. An <b>arrayed waveguide
            grating</b> sends every wavelength to its own port at once. A
            <b> wavelength-selective switch</b> routes channels under software
            control.
          </p>
          <p>
            The <b>erbium-doped fibre amplifier</b> (EDFA) made long WDM links
            possible. A length of fibre doped with erbium and pumped by a
            laser amplifies every channel in its band, about 1530 to 1565 nm,
            without turning the light into electronics. That band is why the
            C band is called conventional.
          </p>
          <p>
            <b>A quantum signal cannot be amplified.</b> An amplifier makes
            extra copies of photons, and the no-cloning theorem forbids
            copying an unknown quantum state (<LessonLink id="quantum_key_distribution" />).
            An amplifier would add noise that destroys the encoded state. So
            quantum links bypass amplifiers, and their reach is set by loss
            alone; going further needs <LessonLink id="quantum_repeaters" />.
          </p>
          <p>
            <b>Sharing a fibre.</b> A quantum channel can share a fibre with
            classical WDM traffic. The bright classical channels scatter a
            little light into other wavelengths by spontaneous Raman
            scattering, which lands as noise in the quantum channel. Common
            remedies are to place the quantum channel far from the classical
            ones, for example at 1310 nm with classical traffic at 1550 nm, to
            filter narrowly, and to keep classical powers low.
          </p>
        </Prose>

        <Figure
          id="components"
          label="The parts of a WDM system"
          caption="Each part, what it does in a WDM system, and a typical scale. The scales are typical ranges, not one product. Only the EDFA amplifies; every other part routes or selects wavelengths, and those passive parts are equally usable by quantum signals."
        >
          <FbComponents />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Why loss limits a quantum link"
          question="A single-photon link runs over 100 km of fibre at 0.168 dB/km with no amplifier. What fraction of photons arrive, and what does doubling the length do?"
          steps={[
            { do: '100 km: 16.8 dB, so 10⁻¹·⁶⁸ = 0.021 of photons arrive.', why: 'Loss in dB adds; no amplifier helps.' },
            { do: '200 km: 33.6 dB, so 4.4 × 10⁻⁴ arrive.', why: 'Twice the decibels squares the fraction.' },
          ]}
          answer={<p>About 2% at 100 km and 0.04% at 200 km. The rate falls exponentially with distance, which is the limit quantum repeaters are designed to beat.</p>}
        />

        <Rail>
          <Takeaway>
            Filters, gratings and switches route WDM channels; the EDFA
            amplifies the C band. A quantum signal can use the passive parts
            but never the amplifier.
          </Takeaway>

          <RealWorld title="Quantum networks on existing fibre">
            Field trials of quantum key distribution run over installed
            telecom fibre, often alongside classical traffic, as{' '}
            <LessonLink id="quantum_networking" /> describes. The engineering
            of this lesson, low loss, single-mode fibre and careful filtering,
            is what makes that possible.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="An engineer proposes adding an EDFA halfway along a 200 km QKD link to double its reach. Will it work?"
          answer="No. The amplifier cannot copy the unknown quantum states without adding noise, so it would destroy the key. Extending a quantum link needs a quantum repeater or a trusted node, not an amplifier."
        />
      </Part>
      )}

      {/* 10 */}
      {show('part-recap') && (
      <Part
        id="part-recap"
        index={10}
        eyebrow="The chapter on one page"
        title="What the chapter showed, and what each claim rests on"
        lede="Nine claims, each next to the number or figure that supports it."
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
            A fibre guides light by total internal reflection in one or many
            modes, loses least near 1550 nm, spreads pulses by modal,
            chromatic and polarisation dispersion, and is shared by time,
            wavelength, polarisation and space.
          </Takeaway>

          <SelfCheck
            question="A 10 Gb/s link must run 80 km at 1550 nm in standard fibre. Which kind of dispersion matters most, and what is one fix?"
            answer="Chromatic dispersion: the signal's own spectrum, about 0.08 nm at 10 Gb/s, gives 17.46 × 80 × 0.08 = 112 ps, more than half a 100 ps bit slot. Fixes: dispersion-compensating fibre, a coherent receiver with DSP, or running nearer 1310 nm."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here, and so does the Optical Communication course. The lab below has three benches: a waveguide you can redesign, a dispersion budget for a chosen fibre, source and bit rate, and a WDM grid where you count channels and capacity. The same fibre, with its loss and polarisation drift, carries the quantum signals of <LessonLink id="qkd_in_practice" />, <LessonLink id="quantum_repeaters" /> and <LessonLink id="quantum_networking" />. The Quantum Communication lesson <LessonLink id="quantum_links" /> takes this hardware into free space and satellites.</>}
        settled={[
          'Compute NA, the acceptance angle and the critical angle of a fibre.',
          'Explain modes as solutions of the wave equation that fit the guide.',
          'Decide from V whether a fibre is single-mode, and estimate its mode count and mode field diameter.',
          'Say why loss is lowest near 1550 nm.',
          'Compute modal and chromatic spread, and the bit rate each allows.',
          'Explain why PMD grows as √L.',
          'Count ITU grid channels and the capacity of a WDM system.',
          'Say why a quantum signal cannot be amplified.',
        ]}
        deferred={[
          {
            k: 'Quantum signals in fibre',
            v: <>Loss and polarisation drift in real QKD links are in <LessonLink id="qkd_in_practice" />; beating loss without amplifiers is <LessonLink id="quantum_repeaters" />; whole networks are <LessonLink id="quantum_networking" />.</>,
          },
          {
            k: 'Nonlinear fibre optics',
            v: 'At high power the index depends on intensity: self-phase modulation, four-wave mixing and solitons. They limit dense WDM and are treated in Agrawal\'s nonlinear fibre optics.',
          },
          {
            k: 'Further reading',
            v: 'G. Keiser, Optical Fiber Communications, 5th ed.: the chapters on optical fibres, signal degradation and WDM concepts and components. J. M. Senior, Optical Fiber Communications, 3rd ed.: optical fiber waveguides, transmission characteristics and optical amplification. G. P. Agrawal, Fiber-Optic Communication Systems: dispersion and the dispersion length. B. E. A. Saleh and M. C. Teich, Fundamentals of Photonics: fiber optics. NPTEL courses noc21_ee42 and noc20_ee79. D. Marcuse, Bell Syst. Tech. J. 56, 703 (1977) for the mode field formula. ITU-T G.652 and G.694.1 for standard fibre and the DWDM grid.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

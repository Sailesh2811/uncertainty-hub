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
import FqModes from './figures/FqModes.jsx'
import FqExchange from './figures/FqExchange.jsx'
import FqLadder from './figures/FqLadder.jsx'
import FqPerPhoton from './figures/FqPerPhoton.jsx'
import FqCounting from './figures/FqCounting.jsx'
import FqPlanck from './figures/FqPlanck.jsx'
import FqCasimir from './figures/FqCasimir.jsx'
import './chapters.css'

/**
 * Quantising the Field, lesson 1 of the Quantum Optics elective (AICTE:
 * "Quantising the EM field: number, coherent and squeezed states").
 *
 * The states themselves (Fock, coherent, squeezed) are taught in
 * states_of_light. This chapter is the derivation behind them and its
 * consequences: Maxwell in a box gives modes, each mode's energy is an
 * oscillator, canonical quantisation turns it into ħω(a†a + ½), and the
 * vacuum that leaves behind has a field, a spectrum and a force.
 *
 * Follows Gerry and Knight, Introductory Quantum Optics, sections 2.1 to 2.4;
 * Walls and Milburn, Quantum Optics, section 2.1; Fox, Quantum Optics, the
 * chapter on photon states; Loudon, The Quantum Theory of Light, the chapter
 * on quantisation of the field. Casimir 1948; Lamoreaux 1997; Bressi et al.
 * 2002; Jaffe 2005 on what the effect does and does not show.
 *
 * Notation, shared with QTM 08 and the rest of the elective:
 * x = (a + a†)/√2, p = (a − a†)/(i√2), vacuum Var(x) = Var(p) = ½. The field
 * of one mode is E = √2 E1 (x cos ωt + p sin ωt) u(r), with the mode
 * function u averaging to 1 in square over the cavity, so the vacuum has
 * ⟨E²⟩ = E1² and E1 = √(ħω/(2 ε0 V)).
 *
 * Eight parts on four pages:
 *
 *  - 01 Maxwell in a box: standing-wave modes at n c / 2L.
 *  - 02 the energy of one mode is a harmonic oscillator.
 *  - 03 canonical quantisation: H = ħω(a†a + ½), photons.
 *  - 04 the vacuum field E1, and why small cavities couple strongly.
 *  - 05 counting modes in 3D: 8π f³ V / 3c³ and two polarisations.
 *  - 06 Planck's law from mode counting and photon numbers.
 *  - 07 the infinite vacuum energy, and the Casimir force.
 *  - 08 the chapter on one page.
 *
 * Every number comes from lib/optics/fieldQuantisation.js; the chapter test
 * pins the worked examples against it.
 */

const FIGURES = ['modes', 'exchange', 'ladder', 'perphoton', 'counting', 'planck', 'casimir']

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="wave_equation" /> (modes of a cavity and light as a wave), <LessonLink id="quantum_harmonic_oscillator" /> (ladder operators), <LessonLink id="statistics_and_noise" /> (thermal occupation) and <LessonLink id="states_of_light" /> (Fock, coherent and squeezed states).</> },
  { k: 'Figures', v: '7, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'Inside a cavity the field is a sum of standing-wave modes. In 1D, mode n has frequency n c / 2L.', rests: 'The wave equation with the field zero at both mirrors. A 2.5 cm cavity starts at 5.996 GHz (Fig. 1).' },
  { claim: 'The energy of one mode is ½(p² + ω² q²), a harmonic oscillator, with the electric field playing q and the magnetic field playing p.', rests: 'The electric energy goes as cos² ωt and the magnetic as sin² ωt; the sum is constant (Fig. 2).' },
  { claim: 'Quantising each mode gives H = ħω(a†a + ½). A photon is one quantum of one mode, energy ħω.', rests: '[q, p] = iħ, as for any oscillator. At 7 GHz one photon is 28.95 µeV and the vacuum keeps 14.47 µeV (Fig. 3).' },
  { claim: 'The vacuum has zero average field but ⟨E²⟩ = E1², with E1 = √(ħω/(2 ε0 V)). A small volume means a large field per photon.', rests: 'Half the zero-point energy is electric. E1 is 0.205 mV/m in a 3D cavity and 0.555 V/m in a coplanar resonator (Fig. 4).' },
  { claim: 'The number of modes up to f grows as 8π f³ V / 3c³, two polarisations for every wavevector.', rests: 'A 3 cm cube has 156 modes up to 30 GHz against 226.7 from the formula; the ratio reaches 0.946 by 200 GHz (Fig. 5).' },
  { claim: 'Planck\'s law is modes per frequency times h ν times n̄. It turns over where h ν passes k T; Rayleigh-Jeans never does.', rests: 'n̄ = 1/(exp(hν/kT) − 1). The peak is at 2.821 kT/h: 17.6 THz at 300 K (Fig. 6).' },
  { claim: 'The total vacuum energy is infinite, so only differences can be measured. Between mirrors the difference is the Casimir pressure π² ħ c / (240 d⁴).', rests: '1.30 mPa at 1 µm, 13.0 Pa at 100 nm, measured since 1997 (Fig. 7).' },
]

export default function FieldQuantisationChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('field_quantisation', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="field_quantisation"
        title="Quantising the Field"
        lede="Photons are not an extra assumption added to Maxwell's equations. Put the electromagnetic field in a box, and it splits into modes, each of which is a harmonic oscillator. Quantise those oscillators and photons appear, together with a vacuum that is never quite empty. This lesson does that derivation and follows its consequences to the spectrum of a hot body and a force between two mirrors."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Find the mode frequencies of a cavity from its length.</li>
            <li>Explain why the energy of one mode is a harmonic oscillator.</li>
            <li>Write the Hamiltonian of a quantised mode and say what a photon is.</li>
            <li>Compute the vacuum field per photon in a cavity, and why small cavities couple strongly.</li>
            <li>Count the modes in a volume and use the count to derive Planck&apos;s law.</li>
            <li>Explain why the vacuum energy is infinite and compute the Casimir pressure.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-modes') && (
      <Part
        id="part-modes"
        index={1}
        eyebrow="Modes"
        title="A field in a box splits into modes"
        lede="The first step is classical. Between two mirrors only certain standing waves fit, and any field in the box is a sum of them."
      >
        <Split>
        <Prose>
          <p>
            Take two perfect mirrors a distance L apart. The electric field
            along a mirror must be zero there, because a perfect conductor
            cancels it. The <LessonLink id="wave_equation" /> lesson solved
            this boundary value problem for a string. The answer is the same
            here: standing waves with a whole number n of half wavelengths
            between the mirrors.
          </p>
          <p>
            Each such pattern is a mode. A mode is one shape of the field that
            oscillates at one frequency. Mode n has the shape
            sin(nπz/L) and the frequency
          </p>
          <MathText value="f_n = \frac{n\,c}{2L}, \qquad n = 1, 2, 3, \dots" display />
          <p>
            Neighbouring modes are c/2L apart. This spacing is called the free
            spectral range.
          </p>
          <p>
            Any field in the box, however complicated, is a sum of modes, each
            with its own amplitude. The modes do not exchange energy with each
            other in an empty cavity. So the field is a collection of
            independent pieces, one per mode. The rest of this lesson treats
            one mode at a time.
          </p>
        </Prose>

        <Figure
          id="modes"
          label="The first four modes of a cavity"
          caption="Each row is one mode between the two mirrors: zero at both ends, with n half wavelengths in between. Drag L. Every frequency scales as 1/L, so doubling the spacing halves the whole ladder. At L = 2.5 cm the modes sit at 5.996, 11.99, 17.99 and 23.98 GHz, the range of superconducting qubits."
        >
          <FqModes />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A microwave cavity"
          question="Two mirrors are 2.5 cm apart. Find the lowest four mode frequencies."
          steps={[
            { do: 'c/2L = 2.998 × 10⁸ / 0.05 = 5.996 × 10⁹ Hz.', why: 'The lowest mode, n = 1.' },
            { do: 'f₂ = 11.992 GHz, f₃ = 17.988 GHz, f₄ = 23.983 GHz.', why: 'Mode n is n times the lowest.' },
          ]}
          answer={<p>5.996, 11.992, 17.988 and 23.983 GHz, evenly spaced by the free spectral range 5.996 GHz.</p>}
        />

        <Rail>
          <Takeaway>
            Between mirrors the field is a sum of standing-wave modes. Mode n
            has frequency n c / 2L, and the modes are independent.
          </Takeaway>

          <Trap
            claim="A cavity holds light of one frequency."
            truth="It holds every mode at once, an infinite ladder spaced by c/2L. A laser picks out one mode because its gain is narrow, not because the others are missing."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="An optical cavity is 10 cm long. What is its free spectral range, and roughly which mode number sits at 1550 nm?"
          answer="c/2L = 1.499 GHz. At 1550 nm, n = 2L/λ = 0.2 / 1.55 × 10⁻⁶ ≈ 129,000. Optical cavities work at very high mode numbers."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-oscillator') && (
      <Part
        id="part-oscillator"
        index={2}
        eyebrow="One mode"
        title="The energy of one mode is a harmonic oscillator"
        lede="Write the electric and magnetic fields of a single mode, add up their energy, and the formula for a mass on a spring appears."
      >
        <Split>
        <Prose>
          <p>
            Fix one mode with angular frequency ω = 2πf. Its electric field
            has a fixed shape u(r) times an amplitude that changes in time.
            Call that amplitude q(t), scaled so the formulas below have no
            extra constants. The magnetic field of the same mode then has its
            own fixed shape times an amplitude proportional to dq/dt. Call it
            p(t).
          </p>
          <p>
            The energy in the field is the electric part plus the magnetic
            part, each the square of its field integrated over the box. With
            this scaling the total is
          </p>
          <MathText value="H = \tfrac{1}{2}\left(p^2 + \omega^2 q^2\right)" display />
          <p>
            This is exactly the energy of a mass on a spring, with unit mass,
            position q and momentum p. Maxwell&apos;s equations for the mode
            become the oscillator&apos;s equations dq/dt = p and
            dp/dt = −ω²q, the equation solved in the{' '}
            <LessonLink id="differential_equations" /> lesson.
          </p>
          <p>
            So q goes as cos ωt and p as sin ωt. The electric energy goes as
            cos² ωt and the magnetic energy as sin² ωt. Energy moves back and
            forth between the two fields every half cycle, as it moves between
            stretch and speed in a spring. The total stays fixed.
          </p>
        </Prose>

        <Figure
          id="exchange"
          label="Energy moving between the electric and magnetic fields"
          caption="Solid accent curve: the electric share of the mode's energy over one cycle, cos² ωt. Dashed curve: the magnetic share, sin² ωt. Flat line: their sum. Drag ωt and watch the two bars on the right trade energy. At 0° it is all electric, at 90° all magnetic, at 45° half each. The total never changes."
        >
          <FqExchange />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Where the energy is"
          question="A mode oscillates with q = q₀ cos ωt. What share of its energy is electric at ωt = 30°, and what is the total?"
          steps={[
            { do: 'p = dq/dt = −ω q₀ sin ωt.', why: 'p is the time derivative of q.' },
            { do: 'Electric part ½ω²q² = ½ω²q₀² cos² ωt; magnetic part ½p² = ½ω²q₀² sin² ωt.', why: 'Substitute into H.' },
            { do: 'At 30°: cos² 30° = 0.75 and sin² 30° = 0.25.', why: 'The two shares.' },
          ]}
          answer={<p>Three quarters electric, one quarter magnetic, and the total is ½ω²q₀² at every instant.</p>}
        />

        <Rail>
          <Takeaway>
            One mode has energy ½(p² + ω²q²): an oscillator whose position is
            the electric field amplitude and whose momentum is the magnetic
            field amplitude.
          </Takeaway>

          <Trap
            claim="q is where a photon is, and p is how fast it moves."
            truth="Nothing is moving through space here. q and p are the amplitudes of the electric and magnetic fields of one mode. They only have the same algebra as a particle's position and momentum."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="At which phase of the cycle is all of a mode's energy in its magnetic field?"
          answer="When cos ωt = 0, at ωt = 90° and 270°. There q = 0 and p is at its largest."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-quantise') && (
      <Part
        id="part-quantise"
        index={3}
        eyebrow="Quantisation"
        title="Quantise the oscillator, and photons appear"
        lede="Because each mode is an oscillator, quantising the field means quantising oscillators. Nothing new is needed."
      >
        <Split>
        <Prose>
          <p>
            Canonical quantisation replaces q and p by operators with
            [q, p] = iħ. That is the step the{' '}
            <LessonLink id="quantum_harmonic_oscillator" /> lesson took for a
            mass on a spring, and every result carries over. The lowering and
            raising operators a and a† give
          </p>
          <MathText value="H = \hbar\omega\left(a^\dagger a + \tfrac{1}{2}\right)" display />
          <p>
            The energies are (n + ½)ħω. Each step up the ladder adds the same
            energy ħω = hf. That quantum of one mode is a photon. The state
            |n⟩ of the mode is the state with n photons in it.
          </p>
          <p>
            The field itself is now an operator. In the shared notation of
            this course, x = (a + a†)/√2 and p = (a − a†)/(i√2), the electric
            field of the mode is
          </p>
          <MathText value="E = \sqrt{2}\,E_1 \left(x \cos\omega t + p \sin\omega t\right) u(\mathbf{r})" display />
          <p>
            with E<sub>1</sub> a constant fixed in part 04. Many modes add: the
            full field is a sum of such terms, one per mode, each with its own
            a and a†.
          </p>
          <p>
            Once a mode is an oscillator, all its states follow. The{' '}
            <LessonLink id="states_of_light" /> lesson built them: Fock states
            |n⟩ with exact photon numbers, coherent states for laser light,
            thermal states and squeezed states. This lesson does not repeat
            them.
          </p>
        </Prose>

        <Figure
          id="ladder"
          label="The energy ladder of one mode"
          caption="The rungs are the energies (n + ½) hf of one mode. They are evenly spaced, one photon apart, and the lowest rung, the vacuum, sits half a photon above zero. Switch between a 7 GHz microwave mode and a 1550 nm optical mode. The ladder has the same shape; only the size of a rung changes, from 28.95 µeV to 0.800 eV."
        >
          <FqLadder />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Rungs at two frequencies"
          question="Find the energy of one photon and the vacuum energy of a 7 GHz mode and a 1550 nm mode."
          steps={[
            { do: '7 GHz: hf = 6.626 × 10⁻³⁴ × 7 × 10⁹ = 4.64 × 10⁻²⁴ J = 28.95 µeV.', why: 'One rung.' },
            { do: 'Vacuum: hf/2 = 14.47 µeV.', why: 'Half a rung.' },
            { do: '1550 nm: f = 1.934 × 10¹⁴ Hz, hf = 0.800 eV, vacuum 0.400 eV.', why: 'f = c/λ.' },
          ]}
          answer={<p>An optical photon carries about 28,000 times the energy of a microwave photon. That ratio is why optical light needs no refrigerator and microwave qubits do.</p>}
        />

        <Rail>
          <Takeaway>
            Each mode is quantised as an oscillator: H = ħω(a†a + ½). A photon
            is one quantum ħω of one mode.
          </Takeaway>

          <Trap
            claim="A photon is a small ball of light with a position."
            truth="A photon is one excitation of a mode, and a mode can fill a whole cavity. Where a photon is detected is a separate question, answered by the detector, not by the photon state alone."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A mode holds 3 photons. What is its energy, in units of hf?"
          answer="(3 + ½) hf = 3.5 hf. The half is the vacuum's share, which stays even with no photons."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-vacuum-field') && (
      <Part
        id="part-vacuum-field"
        index={4}
        eyebrow="The vacuum field"
        title="The vacuum has a field, and small boxes make it large"
        lede="The vacuum's half rung of energy is real field energy. How strong a field that is depends on the volume it fills."
      >
        <Split>
        <Prose>
          <p>
            In the vacuum |0⟩ the average field is zero, since ⟨x⟩ = ⟨p⟩ = 0.
            Its square is not zero. The vacuum keeps energy ħω/2, and half of
            that is electric, so ε<sub>0</sub>⟨E²⟩V = ħω/2 averaged over the
            volume V of the mode. That gives the vacuum rms field
          </p>
          <MathText value="E_1 = \sqrt{\frac{\hbar\omega}{2\varepsilon_0 V}}" display />
          <p>
            This is also the scale of the field one photon adds: in |n⟩,
            ⟨E²⟩ = (2n + 1) E<sub>1</sub>². One photon triples the mean square
            field of the vacuum.
          </p>
          <p>
            E<sub>1</sub> grows as the volume shrinks. That one fact is why
            cavity QED works. An atom or a qubit with dipole moment d couples
            to the mode with strength g = d E<sub>1</sub>/ħ. Squeeze the same
            photon into a smaller volume and the coupling grows.
          </p>
          <p>
            Fig. 4 compares three cavities. A coplanar resonator on a chip
            confines its field to a region about 10 µm across, so its field
            per photon is thousands of times larger than in a 3D box of a few
            cm³. An optical microcavity of about 0.1 µm³ reaches 10⁵ V/m.
          </p>
        </Prose>

        <Figure
          id="perphoton"
          label="The vacuum field of one mode in three cavities"
          caption="Bars give E1 on a log scale for a 3D microwave cavity at 7 GHz, an optical microcavity at 1550 nm and a coplanar resonator at 7 GHz. Pick a cavity to fill its bar and read E1 and the coupling g/2π to a dipole of one electron charge times the Bohr radius, about the dipole of a hydrogen atom. Smaller volume, larger field: 0.205 mV/m, 0.555 V/m and 2.69 × 10⁵ V/m. The volumes are illustrative orders of magnitude, not one device."
        >
          <FqPerPhoton />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The field per photon in a 3D cavity"
          question="A 7 GHz mode fills an aluminium cavity of 2.5 cm × 2.5 cm × 1 cm. Find E1, and the coupling to a dipole of e·a0."
          steps={[
            { do: 'V = 6.25 × 10⁻⁶ m³, ħω = 4.64 × 10⁻²⁴ J.', why: 'The volume and one photon.' },
            { do: 'E1 = √(4.64 × 10⁻²⁴ / (2 × 8.854 × 10⁻¹² × 6.25 × 10⁻⁶)) = 2.05 × 10⁻⁴ V/m.', why: 'The formula above.' },
            { do: 'd = e a0 = 8.48 × 10⁻³⁰ C m, so g/2π = d E1 / h = 2.62 Hz.', why: 'g = d E1 / ħ, in hertz.' },
          ]}
          answer={<p>About 0.2 mV/m, and a coupling of only 2.6 Hz to an atom-sized dipole. Strong coupling needs a smaller volume, a larger dipole, or both.</p>}
        />

        <Rail>
          <Takeaway>
            The vacuum has ⟨E⟩ = 0 but ⟨E²⟩ = E1², with
            E1 = √(ħω/(2 ε0 V)). Smaller volume, larger field per photon,
            stronger coupling g = d E1 / ħ.
          </Takeaway>

          <RealWorld title="Circuit QED does both">
            A transmon is coupled to a coplanar resonator with g/2π near
            100 MHz. With E1 = 0.555 V/m, that is the coupling of a dipole
            about 14,000 times e·a0: a tiny volume and a huge artificial atom
            at once. The <LessonLink id="superconducting_chip" /> lesson
            builds the qubit and resonator this describes.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="The volume of a cavity is made 100 times smaller at the same frequency. What happens to E1 and to g?"
          answer="Both grow ten times, because E1 goes as 1/√V and g is proportional to E1."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-counting') && (
      <Part
        id="part-counting"
        index={5}
        eyebrow="Many modes"
        title="Counting the modes in a volume"
        lede="A 3D box has far more modes than a 1D cavity, and their number grows as the cube of the frequency."
      >
        <Split>
        <Prose>
          <p>
            In a cube of side L, a mode is labelled by three whole numbers
            (n<sub>x</sub>, n<sub>y</sub>, n<sub>z</sub>), one per direction.
            Its frequency is
          </p>
          <MathText value="f = \frac{c}{2L}\sqrt{n_x^2 + n_y^2 + n_z^2}" display />
          <p>
            Each wavevector also comes with two independent polarisations,
            the two directions the field can point across the direction of
            travel. That is why a polariser, in the{' '}
            <LessonLink id="optical_bench" /> lesson, can always split light
            into two parts.
          </p>
          <p>
            Counting the modes up to f means counting whole-number points
            inside one eighth of a sphere of radius 2Lf/c, then doubling for
            polarisation. For large f the count is the volume of that piece of
            sphere:
          </p>
          <MathText value="N(f) = \frac{8\pi f^3 V}{3c^3}, \qquad \rho(\nu) = \frac{8\pi \nu^2}{c^3}" display />
          <p>
            Here V = L³ and ρ(ν) is the number of modes per unit volume per
            unit frequency. It grows as ν², so higher frequencies have many
            more modes.
          </p>
        </Prose>

        <Figure
          id="counting"
          label="Modes of a 3 cm cube, exact against the formula"
          caption="Dots: the exact number of modes at or below f, counted point by point with every index at least 1 and two polarisations. Line: the formula 8π f³ V / 3c³. On these log axes the formula is a straight line of slope 3. At 30 GHz the cube has 156 modes against 226.7 from the formula; at 200 GHz, 63,508, a ratio of 0.946. The formula is the large-f limit, and the dots approach it from below."
        >
          <FqCounting />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Modes in one cubic centimetre of green light"
          question="How many modes does 1 cm³ hold between 500 nm and 501 nm?"
          steps={[
            { do: 'ν = c/λ = 5.996 × 10¹⁴ Hz, and Δν = c Δλ / λ² = 1.199 × 10¹² Hz.', why: 'Convert the wavelength band to frequency.' },
            { do: 'ρ(ν) = 8πν²/c³ = 3.35 × 10⁵ modes per m³ per Hz.', why: 'The mode density.' },
            { do: 'N = ρ V Δν = 3.35 × 10⁵ × 10⁻⁶ × 1.199 × 10¹² = 4.0 × 10¹¹.', why: 'Multiply by the volume and the band.' },
          ]}
          answer={<p>About 4 × 10¹¹ modes in one nanometre of the spectrum, in one cubic centimetre. Free space is an enormous number of oscillators.</p>}
        />

        <Rail>
          <Takeaway>
            A volume V holds 8π f³ V / 3c³ modes up to f, two polarisations per
            wavevector. The density per frequency is 8π ν² / c³.
          </Takeaway>

          <Trap
            claim="The formula counts the modes of any box exactly."
            truth="It is the large-f limit. For a 3 cm cube it overcounts by about 45% at 30 GHz and by about 6% at 200 GHz. Near the lowest modes you must count them one by one."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="By what factor does the number of modes below f grow when f doubles?"
          answer="By 2³ = 8, because N(f) goes as f³."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-planck') && (
      <Part
        id="part-planck"
        index={6}
        eyebrow="Planck"
        title="Planck's law: modes times photons times energy"
        lede="Count the modes, put the thermal number of photons in each, and the spectrum of a hot body follows. This is where quantum theory began."
      >
        <Split>
        <Prose>
          <p>
            At temperature T, each mode holds a thermal average of photons,
            the Bose-Einstein number from the{' '}
            <LessonLink id="statistics_and_noise" /> lesson:
          </p>
          <MathText value="\bar{n} = \frac{1}{e^{h\nu / kT} - 1}" display />
          <p>
            The energy density per unit frequency is the number of modes per
            unit volume and frequency, times the photons per mode, times the
            energy per photon:
          </p>
          <MathText value="u(\nu, T) = \frac{8\pi\nu^2}{c^3}\, \frac{h\nu}{e^{h\nu / kT} - 1}" display />
          <p>
            This is Planck&apos;s law. Classical physics instead gives every
            mode the energy kT. That is the Rayleigh-Jeans law, u = ρ(ν) kT. It
            agrees with Planck while hν is much less than kT, but it grows as
            ν² forever: the total energy would be infinite. Quantisation fixes
            it. A mode with hν much larger than kT holds almost no photons, so
            the spectrum turns over.
          </p>
          <p>
            The peak sits at ν = 2.821 kT/h (Wien&apos;s law). Integrating
            Planck&apos;s law over all ν gives a total energy density
            proportional to T⁴.
          </p>
        </Prose>

        <Figure
          id="planck"
          label="Planck against Rayleigh-Jeans"
          caption="Solid curve: Planck's spectrum. Dashed curve: Rayleigh-Jeans, every mode holding kT. Frequency is in units of the peak and height in units of Planck's maximum, so the shape is the same at every temperature; the chips change only the numbers in the readout. The two curves agree at the far left and part ways near the peak, where hν reaches kT. At 300 K the peak is at 17.6 THz; at 5800 K, the Sun's surface, at 341 THz."
        >
          <FqPlanck />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Photons per mode, hot and cold"
          question="How many thermal photons are in a 5 GHz mode at 300 K and at 20 mK? And in a green mode at 500 nm at 300 K?"
          steps={[
            { do: '5 GHz, 300 K: hν/kT = 8.0 × 10⁻⁴, so n̄ ≈ kT/hν = 1250.', why: 'hν much smaller than kT: the classical limit.' },
            { do: '5 GHz, 20 mK: hν/kT = 12.0, so n̄ = 6.2 × 10⁻⁶.', why: 'Almost always empty.' },
            { do: '500 nm, 300 K: hν/kT = 95.9, so n̄ ≈ e⁻⁹⁵·⁹ = 2.2 × 10⁻⁴².', why: 'Optical modes are empty at room temperature.' },
          ]}
          answer={<p>A microwave mode at room temperature is full of thermal photons; cooled to 20 mK it is empty. Optical modes are empty even at room temperature.</p>}
        />

        <Rail>
          <Takeaway>
            u(ν, T) = (8πν²/c³) hν n̄. Quantisation makes high-frequency modes
            empty, which removes the infinity of Rayleigh-Jeans.
          </Takeaway>

          <RealWorld title="The coldest spectrum in the sky">
            The cosmic microwave background is a Planck spectrum at 2.725 K,
            peaking at 160 GHz. Its fit to Planck&apos;s law is one of the most
            precise measurements of a thermal spectrum.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Why do superconducting qubits sit in a dilution refrigerator at about 20 mK, while optical photons work at room temperature?"
          answer="At 5 GHz and 300 K a mode holds about 1250 thermal photons, which would scramble a qubit. At 20 mK it holds 6 × 10⁻⁶. Optical modes at 300 K already hold about 10⁻⁴²."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-casimir') && (
      <Part
        id="part-casimir"
        index={7}
        eyebrow="The vacuum energy"
        title="An infinite energy, and the force that is left over"
        lede="Every mode keeps ħω/2, and there are infinitely many modes. What can be measured is not the total but how it changes."
      >
        <Split>
        <Prose>
          <p>
            Add up ħω/2 over every mode of a cavity, or of free space, and the
            sum has no limit: there is always a higher mode. In a 2.5 cm
            cavity, raising the cut-off from 30 GHz to 300 GHz multiplies the
            sum by 85, and it keeps growing.
          </p>
          <p>
            The total cannot be measured. Only differences in energy do
            anything, so a constant offset, even an infinite one, drops out of
            every experiment that does not change the set of modes.
          </p>
          <p>
            Two mirrors do change the set. Between parallel plates a distance d
            apart, only modes that fit between them exist. Outside, all modes
            exist. The difference in zero-point energy, computed carefully, is
            finite, and it pulls the plates together. Casimir found the
            pressure in 1948:
          </p>
          <MathText value="P = \frac{\pi^2 \hbar c}{240\, d^4}" display />
          <p>
            It falls as the fourth power of the distance: halve the gap and the
            pressure grows sixteen times. At 1 µm it is 1.30 mPa, about
            10⁻⁸ of an atmosphere. At 100 nm it is 13.0 Pa, large enough to
            make parts of tiny machines stick together.
          </p>
          <p>
            The effect has been measured: with a sphere near a plate (Lamoreaux,
            1997), and with two parallel plates (Bressi and coworkers, 2002).
            What it proves is debated. The same force can be derived as an
            attraction between the charges in the two mirrors, without
            speaking of vacuum energy at all (Jaffe, 2005). Both descriptions
            give the same number.
          </p>
        </Prose>

        <Figure
          id="casimir"
          label="The Casimir pressure between two mirrors"
          caption="The line is the pressure π²ħc/(240 d⁴) for ideal mirrors, against the spacing d, on log axes. Its slope is −4. Drag d: at 1 µm the pressure is 1.30 mPa and the force on two 1 cm² plates is 1.30 × 10⁻⁷ N; at 100 nm it is 13.0 Pa. Real mirrors are not perfect, and measured forces fall below this line at the smallest gaps."
        >
          <FqCasimir />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Casimir force on two plates"
          question="Two ideal mirrors of area 1 cm² are 1 µm apart. Find the pressure and the force. What happens at 0.5 µm?"
          steps={[
            { do: 'P = π² × 1.0546 × 10⁻³⁴ × 2.998 × 10⁸ / (240 × 10⁻²⁴) = 1.30 × 10⁻³ Pa.', why: 'The formula with d = 10⁻⁶ m.' },
            { do: 'F = P A = 1.30 × 10⁻³ × 10⁻⁴ = 1.30 × 10⁻⁷ N.', why: 'Pressure times area.' },
            { do: 'At 0.5 µm: 16 times larger, 2.08 × 10⁻² Pa.', why: 'P goes as 1/d⁴, and 2⁴ = 16.' },
          ]}
          answer={<p>1.30 mPa and 0.13 µN at 1 µm; sixteen times more at half the gap.</p>}
        />

        <Rail>
          <Takeaway>
            The total vacuum energy is infinite and unmeasurable. Changes in it
            are measurable: two mirrors d apart feel P = π²ħc/(240 d⁴).
          </Takeaway>

          <Trap
            claim="The Casimir effect proves the vacuum is full of energy you could extract."
            truth="It shows that the energy depends on the boundaries, and the plates move to lower it, once. No cycle can extract energy from the vacuum. The force can also be described without vacuum energy at all."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="The gap between two plates is made ten times smaller. By what factor does the Casimir pressure change?"
          answer="10⁴ = 10,000 times larger, since P goes as 1/d⁴."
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
            Field in a box, then modes, then oscillators, then photons. The
            vacuum left over has a field E1 = √(ħω/(2 ε0 V)), a thermal
            spectrum when hot, and a force between mirrors.
          </Takeaway>

          <SelfCheck
            question="A coplanar resonator and a 3D cavity both resonate at 7 GHz. Which has the larger vacuum field, and why?"
            answer="The coplanar resonator: 0.555 V/m against 0.205 mV/m, because its mode fills a far smaller volume and E1 goes as 1/√V."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below sets the length of a cavity and counts its modes, compares the vacuum field of three cavities, and measures the Casimir pressure against the gap. Next in the course is <LessonLink id="optical_coherence" />, which asks how the field of one mode at one time is related to the field at another.</>}
        settled={[
          'Find the modes of a cavity, n c / 2L in 1D and 8π f³ V / 3c³ in 3D.',
          'Show that one mode is a harmonic oscillator, and quantise it into photons.',
          'Compute the vacuum field E1 and the coupling g = d E1 / ħ.',
          'Derive Planck\'s law from modes, photons and their energy.',
          'Compute the Casimir pressure, and say what it does and does not show.',
        ]}
        deferred={[
          {
            k: 'The states of one mode',
            v: <>Fock, coherent, thermal and squeezed states, with their photon statistics, are in <LessonLink id="states_of_light" />.</>,
          },
          {
            k: 'An atom in the field',
            v: <>How a two-level atom couples to one mode with strength g, the Jaynes-Cummings model, is <LessonLink id="light_matter_interaction" />.</>,
          },
          {
            k: 'Further reading',
            v: 'C. C. Gerry and P. L. Knight, Introductory Quantum Optics, sections 2.1 to 2.4. D. F. Walls and G. J. Milburn, Quantum Optics, section 2.1. M. Fox, Quantum Optics: An Introduction, the chapter on photon number states. R. Loudon, The Quantum Theory of Light, the chapter on quantisation of the field. H. B. G. Casimir, Proc. K. Ned. Akad. Wet. 51, 793 (1948). S. K. Lamoreaux, Physical Review Letters 78, 5 (1997). G. Bressi et al., Physical Review Letters 88, 041804 (2002). R. L. Jaffe, Physical Review D 72, 021301 (2005).',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

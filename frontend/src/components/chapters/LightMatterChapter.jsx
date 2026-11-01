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
import LmLorentz from './figures/LmLorentz.jsx'
import LmDipole from './figures/LmDipole.jsx'
import LmRabi from './figures/LmRabi.jsx'
import LmRwa from './figures/LmRwa.jsx'
import LmSaturation from './figures/LmSaturation.jsx'
import LmLineshape from './figures/LmLineshape.jsx'
import LmLadder from './figures/LmLadder.jsx'
import LmRevival from './figures/LmRevival.jsx'
import './chapters.css'

/**
 * Light and Matter, the Quantum Optics elective (AICTE syllabus line:
 * "Light-matter interaction: classical, semiclassical, quantum, Rabi and
 * Jaynes-Cummings models").
 *
 * Follows Gerry and Knight, Introductory Quantum Optics (the chapter on the
 * interaction of light and matter), Fox, Quantum Optics (the chapters on
 * resonant light-atom interactions and atoms in cavities), Allen and Eberly,
 * Optical Resonance and Two-Level Atoms, Jaynes and Cummings 1963, Rempe,
 * Walther and Klein PRL 58, 353 (1987), and Brune et al. PRL 76, 1800 (1996).
 *
 * Notation shared with the other optics lessons: ħ = 1 in dimensionless
 * work; Ω the Rabi frequency, Δ = ω − ω0, Ω' = √(Ω² + Δ²); lab-frame
 * H = (ω0/2)σz + Ω cos(ωt) σx; Jaynes-Cummings H = ωc a†a + (ω0/2)σz +
 * g(aσ+ + a†σ−), so the n-photon block oscillates at 2g√(n + 1).
 *
 * Nine parts on four pages:
 *
 *  - 01 the Lorentz atom: absorption and dispersion near resonance.
 *  - 02 the two-level atom and the dipole coupling; Ω = dE0/ħ.
 *  - 03 the rotating wave approximation and Rabi's formula, derived.
 *  - 04 what the RWA drops: the 2ω wobble and the Bloch-Siegert shift.
 *  - 05 the optical Bloch equations with radiative damping: saturation.
 *  - 06 power broadening.
 *  - 07 the Jaynes-Cummings model: dressed states and the vacuum Rabi splitting.
 *  - 08 collapse and revival; circuit QED.
 *  - 09 the chapter on one page.
 *
 * Every number comes from lib/optics/lightMatter.js; the chapter test pins
 * the worked examples against it.
 */

const FIGURES = ['lorentz', 'dipole', 'rabi', 'rwa', 'saturation', 'lineshape', 'ladder', 'revival']

const RECORD = [
  { k: 'Assumes', v: <>The driven, damped oscillator from <LessonLink id="differential_equations" />, spin one half and the Pauli matrices from <LessonLink id="angular_momentum_and_spin" />, the Bloch equations from <LessonLink id="open_quantum_systems" />, and a field mode as an oscillator from <LessonLink id="field_quantisation" />.</> },
  { k: 'Figures', v: '8, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Eight worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'A classical electron on a spring already absorbs near resonance with a Lorentzian of width γ, and its dispersion changes sign there.', rests: 'At Δ = γ/2 the absorption is half its peak and the dispersion is at its largest, ½ in size (Fig. 1).' },
  { claim: 'A light field couples two atomic levels through the dipole d, at the Rabi frequency Ω = dE0/ħ.', rests: 'd = e a0 in a 1 kV/m field gives Ω/2π = 12.8 MHz (Fig. 2).' },
  { claim: 'Dropping the terms at 2ω leaves a static rotating-frame Hamiltonian, and Rabi’s formula P(e) = (Ω²/Ω′²) sin²(Ω′t/2).', rests: 'At Δ = Ω the peak is ½; at Δ = 2Ω it is ⅕ (Fig. 3).' },
  { claim: 'The approximation costs a wobble of size about Ω/(4ω0) and moves the resonance up by Ω²/(4ω0), the Bloch-Siegert shift.', rests: 'At Ω/ω0 = 0.1 the gap is 0.025 and the exact resonance is 1.0025 ω0 (Fig. 4).' },
  { claim: 'With radiative damping a driven atom settles at ρee = (s/2)/(1 + s + (2Δ/Γ)²): never above ½.', rests: 's = 1 gives a quarter; rubidium at 10 mW/cm² scatters 1.63 × 10⁷ photons per second (Fig. 5).' },
  { claim: 'A strong drive broadens the line to Γ√(1 + s).', rests: 's = 3 doubles the width and gives a peak of 0.375 (Fig. 6).' },
  { claim: 'With a quantised field the atom and n + 1 photons form dressed states split by 2g√(n + 1). Even the vacuum splits them, by 2g.', rests: 'The splitting grows as √(n + 1): 2g, 2√2 g, 2√3 g, 4g (Fig. 7).' },
  { claim: 'A coherent field makes the Rabi oscillation collapse in a time of order 1/g and revive near 2π√n̄/g, because photon numbers are whole numbers.', rests: 'n̄ = 16: collapse by 1.46/g, revival peak at 25.98/g (Fig. 8).' },
]

export default function LightMatterChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('light_matter_interaction', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="light_matter_interaction"
        title="Light and Matter"
        lede="An atom in a light field can be described three ways. Classically, as an electron on a spring. Semiclassically, as a two-level atom in a classical wave. Fully quantum, as an atom and a field that are both quantised. Each model explains something the one before cannot, and this lesson builds all three."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Read absorption and dispersion off the Lorentz model of an atom.</li>
            <li>Compute the Rabi frequency from a dipole and a field.</li>
            <li>Derive Rabi&apos;s formula with the rotating wave approximation.</li>
            <li>Say when that approximation fails, and by how much.</li>
            <li>Compute the steady excited population and the linewidth of a saturated atom.</li>
            <li>Find the dressed-state energies of the Jaynes-Cummings model.</li>
            <li>Explain collapse and revival, and why they show the field is quantised.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-lorentz') && (
      <Part
        id="part-lorentz"
        index={1}
        eyebrow="The classical atom"
        title="An electron on a spring"
        lede="Before any quantum mechanics, Lorentz modelled an atom as a charge on a spring. It already explains why atoms absorb only near certain frequencies."
      >
        <Split>
        <Prose>
          <p>
            In the Lorentz model, an electron of charge −e and mass m sits on
            a spring of natural frequency ω0 and loses energy at a damping
            rate γ. A light wave of frequency ω pushes it with the force
            −eE0 cos ωt. This is the driven, damped oscillator of{' '}
            <LessonLink id="differential_equations" />:
          </p>
          <MathText value="\ddot x + \gamma \dot x + \omega_0^2 x \;=\; -\frac{e E_0}{m}\cos\omega t" display />
          <p>
            The electron oscillates at the drive frequency. Its displacement
            makes a dipole, and many dipoles together make the medium&apos;s
            polarisation. The ratio of polarisation to field is the
            susceptibility χ. It is complex: one part is in step with the
            field, the other a quarter cycle behind.
          </p>
          <p>
            Close to resonance, with the detuning Δ = ω − ω0 small, both parts
            take simple shapes. In units of the peak absorption:
          </p>
          <MathText value="A(\Delta) = \frac{(\gamma/2)^2}{\Delta^2 + (\gamma/2)^2}, \qquad D(\Delta) = \frac{-\Delta\,(\gamma/2)}{\Delta^2 + (\gamma/2)^2}" display />
          <p>
            A is the absorption: the part of the response a quarter cycle
            behind the field, which takes energy from the wave. Its shape is a
            Lorentzian with full width at half maximum γ. D is the dispersion:
            the in-step part, which changes the speed of light in the medium.
            D is positive below resonance, negative above it, and zero on
            resonance.
          </p>
        </Prose>

        <Figure
          id="lorentz"
          label="Absorption and dispersion of a Lorentz atom"
          caption="Solid: the absorption A against the detuning Δ in units of γ, a Lorentzian of full width γ. Dashed: the dispersion D, which changes sign at resonance. Drag Δ to γ/2: the absorption has fallen to half its peak, and the dispersion reaches its largest size, ½. Drag to γ: 0.2 and −0.4."
        >
          <LmLorentz />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Half width, half height"
          question="A Lorentz atom has damping rate γ. Find the absorption and dispersion at Δ = γ/2 and at Δ = γ."
          steps={[
            { do: 'At Δ = γ/2 the denominator is (γ/2)² + (γ/2)² = 2(γ/2)².', why: 'Δ² = (γ/2)².' },
            { do: 'A = (γ/2)²/(2(γ/2)²) = 0.5, and D = −(γ/2)(γ/2)/(2(γ/2)²) = −0.5.', why: 'The two formulas.' },
            { do: 'At Δ = γ the denominator is γ² + γ²/4 = 1.25 γ². A = 0.25/1.25 = 0.2 and D = −0.5/1.25 = −0.4.', why: 'Divide through by γ².' },
          ]}
          answer={<p>At Δ = γ/2: A = 0.5 and D = −0.5. At Δ = γ: A = 0.2 and D = −0.4. The full width at half maximum of the absorption is γ.</p>}
        />

        <Rail>
          <Takeaway>
            A Lorentz atom absorbs with a Lorentzian of full width γ. Its
            dispersion changes sign at resonance and is largest at Δ = ±γ/2.
          </Takeaway>

          <Trap
            claim="The Lorentz model is just wrong, because atoms are quantum."
            truth="For weak light it gives the right lineshapes, and quantum theory reproduces it with one number per transition (the oscillator strength). It fails for strong light: a spring never saturates, and an atom does."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="On the Lorentz model, how does the absorption at Δ = 3γ/2 compare with the peak?"
          answer="(γ/2)²/((3γ/2)² + (γ/2)²) = 0.25/(2.25 + 0.25) = 0.1, a tenth of the peak."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-dipole') && (
      <Part
        id="part-dipole"
        index={2}
        eyebrow="The semiclassical atom"
        title="Two levels and a dipole"
        lede="Keep the light classical, but make the atom quantum. A laser tuned near one transition reaches only two levels."
      >
        <Split>
        <Prose>
          <p>
            A real atom has many levels. A laser tuned close to one transition
            drives only the two levels it connects, the ground state |g⟩ and
            the excited state |e⟩, split by energy ħω0. Every other
            transition is far from resonance and can be ignored.
          </p>
          <p>
            Write the two-level atom as a spin one half, with |e⟩ up. Its
            Hamiltonian is (ω0/2)σz, as for a spin in a field in{' '}
            <LessonLink id="angular_momentum_and_spin" />.
          </p>
          <p>
            The light field E0 cos ωt couples to the atom&apos;s electric dipole.
            The dipole matrix element d = ⟨e|er|g⟩ measures how strongly the
            charge moves when the atom changes level. The coupling energy is
            dE0 cos ωt, and it flips the atom between the two levels, so it
            appears with σx:
          </p>
          <MathText value="H(t) \;=\; \frac{\omega_0}{2}\,\sigma_z \;+\; \Omega \cos(\omega t)\,\sigma_x, \qquad \Omega = \frac{d E_0}{\hbar}" display />
          <p>
            Ω is the Rabi frequency. It is set by the dipole and the field
            amplitude, not by the light&apos;s frequency. Since intensity grows
            as E0², the Rabi frequency grows as the square root of the
            intensity.
          </p>
        </Prose>

        <Figure
          id="dipole"
          label="The dipole coupling sets the Rabi frequency"
          caption="Left: the two levels, split by ω0, and the coupling Ω the light provides. The slider sets the field amplitude E0. The readout gives Ω/2π for a dipole of one electron charge times one Bohr radius, d = e a0, and the intensity of the wave. At 1 kV/m: 12.8 MHz and 132.7 mW/cm². Ten times the field gives ten times Ω and a hundred times the intensity."
        >
          <LmDipole />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="How fast a field turns an atom over"
          question="An atom has dipole d = e a0 = 8.48 × 10⁻³⁰ C m. Find Ω/2π in a light wave of amplitude E0 = 1 kV/m, and the wave's intensity."
          steps={[
            { do: 'Ω = dE0/ħ = 8.48 × 10⁻³⁰ × 10³ / 1.055 × 10⁻³⁴ = 8.04 × 10⁷ per second.', why: 'The definition of Ω.' },
            { do: 'Ω/2π = 12.8 MHz.', why: 'Divide by 2π for cycles per second.' },
            { do: 'I = cε0E0²/2 = 1327 W/m² = 132.7 mW/cm².', why: 'The intensity of a plane wave.' },
          ]}
          answer={<p>Ω/2π = 12.8 MHz in a beam of 132.7 mW/cm². A π pulse at that Rabi frequency, π/Ω, takes 39 ns.</p>}
        />

        <Rail>
          <Takeaway>
            A laser near one transition sees a two-level atom. The coupling is
            Ω cos(ωt) σx, with Rabi frequency Ω = dE0/ħ, proportional to the
            square root of the intensity.
          </Takeaway>

          <RealWorld title="Which dipole">
            Real transitions have dipoles of order e a0, but the exact value
            depends on the atom, the levels and the light&apos;s polarisation.
            Tables such as Steck&apos;s alkali data list them for each line.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="The field is raised to 10 kV/m. What are Ω/2π and the intensity now?"
          answer="Ω is proportional to E0, so 128 MHz. Intensity goes as E0², so it is a hundred times larger: 13.3 W/cm²."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-rabi') && (
      <Part
        id="part-rabi"
        index={3}
        eyebrow="The rotating wave approximation"
        title="Rabi's formula, derived"
        lede="The Hamiltonian changes in time. One change of frame and one dropped term turn it into a constant, and the motion into Rabi oscillation."
      >
        <Split>
        <Prose>
          <p>
            Write cos ωt as (e<sup>iωt</sup> + e<sup>−iωt</sup>)/2, and σx as
            σ+ + σ−, where σ+ = |e⟩⟨g| raises the atom and σ− lowers it. The
            coupling has four terms. Two of them, σ+e<sup>−iωt</sup> and
            σ−e<sup>iωt</sup>, raise the atom while taking energy ω from the
            field, or lower it while giving energy back. They are called
            co-rotating. The other two raise the atom while also giving energy
            to the field, or the reverse. They are counter-rotating.
          </p>
          <p>
            Now view the atom in a frame that rotates at the drive frequency
            ω. In that frame the co-rotating terms stand still and the
            counter-rotating terms oscillate at 2ω. If Ω and Δ are small
            compared with ω, those fast terms average to nearly nothing over
            the slow motion. Dropping them is the rotating wave approximation,
            or RWA. What is left is constant:
          </p>
          <MathText value="H_{\text{RWA}} \;=\; -\frac{\Delta}{2}\,\sigma_z + \frac{\Omega}{2}\,\sigma_x, \qquad \Delta = \omega - \omega_0" display />
          <p>
            A constant Hamiltonian makes the atom precess about a fixed axis
            at the rate Ω′ = √(Ω² + Δ²), the generalised Rabi frequency.
            Starting in |g⟩, the probability of |e⟩ is Rabi&apos;s formula:
          </p>
          <MathText value="P_e(t) \;=\; \frac{\Omega^2}{\Omega'^2}\,\sin^2\!\left(\frac{\Omega' t}{2}\right)" display />
          <p>
            <LessonLink id="differential_equations" /> and{' '}
            <LessonLink id="qutip_simulations" /> used this formula. Here it
            comes from the dipole coupling. On resonance the atom turns over
            completely. Detuned, it turns over faster but only partly.
          </p>
        </Prose>

        <Figure
          id="rabi"
          label="Rabi oscillations at three detunings"
          caption="The excited probability against time in units of 1/Ω, in the rotating wave approximation. Choose Δ = 0: full transfer every 2π/Ω. Choose Δ = Ω: the peak falls to ½ and the oscillation runs √2 times faster. Choose Δ = 2Ω: the peak is ⅕ and the rate √5 Ω. The dashed line marks the peak, Ω²/Ω′²."
        >
          <LmRabi />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A detuned π pulse"
          question="A transition is driven with Ω/2π = 10 MHz. How long is a π pulse on resonance? If the laser is detuned by Δ = Ω, what is the largest excited probability, and when is it reached?"
          steps={[
            { do: 'On resonance the atom is fully in |e⟩ at Ωt = π, so t = π/Ω = 1/(2 × 10 MHz) = 50 ns.', why: 'sin² reaches 1 at Ω′t/2 = π/2.' },
            { do: 'At Δ = Ω: Ω′ = √2 Ω, and the peak is Ω²/Ω′² = ½.', why: 'Rabi’s formula.' },
            { do: 'The peak comes at Ω′t = π, t = 50/√2 = 35.4 ns.', why: 'Ω′ is √2 times faster.' },
          ]}
          answer={<p>A 50 ns π pulse on resonance. Detuned by Ω, the atom reaches only ½, at 35.4 ns, and comes back.</p>}
        />

        <Rail>
          <Takeaway>
            In the frame rotating with the drive, the RWA leaves
            H = −(Δ/2)σz + (Ω/2)σx. The atom oscillates at Ω′ = √(Ω² + Δ²)
            and reaches |e⟩ with probability at most Ω²/Ω′².
          </Takeaway>

          <Trap
            claim="Detuning slows the Rabi oscillation down."
            truth="It speeds it up, to Ω′ = √(Ω² + Δ²), but makes it shallower. A detuned atom flips back and forth faster without ever fully turning over."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="At what detuning does the largest excited probability fall to 0.1?"
          answer="Ω²/(Ω² + Δ²) = 0.1 means Ω² + Δ² = 10Ω², so Δ = 3Ω."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-rwa') && (
      <Part
        id="part-rwa"
        index={4}
        eyebrow="When the approximation fails"
        title="What the dropped terms do"
        lede="The counter-rotating terms are small, not zero. Solving the full time-dependent equation shows what they cost."
      >
        <Split>
        <Prose>
          <p>
            The full Hamiltonian H(t) can be solved numerically, step by step,
            with the Runge-Kutta method of{' '}
            <LessonLink id="differential_equations" />. Two differences from
            the RWA appear.
          </p>
          <p>
            First, the exact curve wobbles at 2ω about the smooth Rabi curve.
            The wobble is the counter-rotating terms, which no longer average
            to zero over one fast cycle. Its size is about Ω/(4ω0) in
            probability. At Ω/ω0 = 0.1 the largest gap is 0.025; at 0.3 it is
            0.074.
          </p>
          <p>
            Second, the resonance moves. The counter-rotating terms push the
            two levels apart a little, so the drive must be slightly faster
            than ω0 to be on resonance. To second order the shift is
          </p>
          <MathText value="\omega_{\text{res}} \;=\; \omega_0 + \frac{\Omega^2}{4\omega_0}" display />
          <p>
            the Bloch-Siegert shift, first worked out for magnetic resonance
            in 1940. The exact resonance is where the effective Rabi frequency
            is smallest. Computing that from the full equation over one drive
            period (the Floquet method) gives 1.0025 ω0 at Ω/ω0 = 0.1, the
            formula&apos;s value. At 0.3 it gives 1.0216 ω0, against the
            formula&apos;s 1.0225: the next order is starting to show.
          </p>
          <p>
            For atoms driven by lasers, Ω/ω0 is below 10⁻⁷, and the RWA is
            excellent. It breaks down when the coupling becomes a sizeable
            fraction of the frequency. Superconducting circuits built for that
            purpose reach couplings above a tenth of the frequency, a regime
            called ultrastrong coupling.
          </p>
        </Prose>

        <Figure
          id="rwa"
          label="Exact evolution against the RWA"
          caption="On resonance, over one π pulse. Dashed: the RWA's smooth Rabi curve. Solid: the exact evolution with the counter-rotating terms. At Ω/ω0 = 0.1 the exact curve wobbles at 2ω0 by up to 0.025; at 0.3, by 0.074. The readout also gives the exact resonance from the Floquet calculation, beside the Bloch-Siegert estimate ω0 + Ω²/(4ω0)."
        >
          <LmRwa />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="How big is the shift"
          question="A drive has Ω/ω0 = 0.1. By how much does the resonance move, and is the RWA good enough for a π pulse?"
          steps={[
            { do: 'Shift = Ω²/(4ω0) = 0.01/4 = 0.0025 ω0.', why: 'The Bloch-Siegert formula.' },
            { do: 'Compare with the linewidth of the Rabi resonance, about Ω = 0.1 ω0: the shift is 2.5% of it.', why: 'Rabi’s formula falls to ½ at Δ = Ω.' },
            { do: 'The wobble is 0.025 in probability, so a π pulse from the RWA ends within about 2.5% of |e⟩.', why: 'The exact curve stays within Ω/(4ω0) of the smooth one.' },
          ]}
          answer={<p>The resonance moves up by 0.0025 ω0. At this drive strength the RWA is good to a few percent; at Ω/ω0 = 0.3 the errors are three times larger and the formula itself starts to drift.</p>}
        />

        <Rail>
          <Takeaway>
            The RWA drops terms at 2ω. Keeping them adds a wobble of about
            Ω/(4ω0) and moves the resonance up by Ω²/(4ω0), the Bloch-Siegert
            shift.
          </Takeaway>

          <Trap
            claim="The best test of the resonance is where a pulse from |g⟩ transfers the most."
            truth="The wobble depends on the drive's phase when the pulse starts, and it moves that test by as much as the shift itself. The effective Rabi frequency, smallest at resonance, does not depend on when the drive starts."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A laser drives an optical transition with Ω/ω0 = 10⁻⁷. Estimate the Bloch-Siegert shift as a fraction of the Rabi frequency."
          answer="Shift / Ω = Ω/(4ω0) = 2.5 × 10⁻⁸. It is far too small to matter, which is why the RWA is used without comment in atomic physics."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-bloch') && (
      <Part
        id="part-bloch"
        index={5}
        eyebrow="Adding damping"
        title="A driven atom saturates"
        lede="A real excited atom decays by emitting a photon. With that decay included, a steady drive settles the atom into a steady state."
      >
        <Split>
        <Prose>
          <p>
            An excited atom in free space decays to |g⟩ by spontaneous
            emission at a rate Γ, the natural linewidth.{' '}
            <LessonLink id="master_equation" /> derives Γ; here it is a given
            number. The decay is the amplitude damping of{' '}
            <LessonLink id="open_quantum_systems" />, with T1 = 1/Γ. With no
            other dephasing, T2 = 2T1.
          </p>
          <p>
            The atom then obeys the optical Bloch equations: the qubit Bloch
            equations of that lesson, with the drive of part 03. Their steady
            state has excited population
          </p>
          <MathText value="\rho_{ee} \;=\; \frac{s/2}{1 + s + (2\Delta/\Gamma)^2}, \qquad s = \frac{2\Omega^2}{\Gamma^2} = \frac{I}{I_{\text{sat}}}" display />
          <p>
            s is the saturation parameter. It compares the drive with the
            decay, and since Ω² is proportional to intensity, s = I/Isat for a
            fixed saturation intensity Isat. On resonance ρee = (s/2)/(1 + s):
            a quarter at s = 1, approaching ½ for a strong drive and never
            passing it. Each excited atom emits at rate Γ, so the photon
            scattering rate is R = Γρee, at most Γ/2.
          </p>
          <p>
            This is the effect the Lorentz atom cannot show. A spring driven
            harder absorbs more without limit. A two-level atom runs out of
            atoms in |g⟩.
          </p>
        </Prose>

        <Figure
          id="saturation"
          label="The steady excited population saturates"
          caption="On resonance, the steady excited population (s/2)/(1 + s) against the saturation parameter s = I/Isat. The dashed line is the ceiling ½. Drag s to 1: a quarter, half the ceiling. At s = 20 it is 0.476. The scattering rate in units of Γ is the same number."
        >
          <LmSaturation />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A rubidium atom in a laser beam"
          question="Rubidium's 780 nm line has Γ = 2π × 6.07 MHz. Its saturation intensity for the cycling transition is Isat = πhcΓ/(3λ³). Find Isat, then the excited population and scattering rate in a 10 mW/cm² resonant beam."
          steps={[
            { do: 'Isat = π × 6.626 × 10⁻³⁴ × 3.00 × 10⁸ × 3.81 × 10⁷ / (3 × (780 nm)³) = 1.67 mW/cm².', why: 'Γ = 2π × 6.07 MHz = 3.81 × 10⁷ per second.' },
            { do: 's = 10/1.67 = 5.99.', why: 's = I/Isat.' },
            { do: 'ρee = (5.99/2)/(1 + 5.99) = 0.428.', why: 'The steady state on resonance.' },
            { do: 'R = Γρee = 3.81 × 10⁷ × 0.428 = 1.63 × 10⁷ photons per second.', why: 'Each excited atom emits at rate Γ.' },
          ]}
          answer={<p>About 16 million photons per second, near the ceiling Γ/2 = 1.91 × 10⁷. Each scattered photon gives the atom a kick, which is how laser cooling and atom trapping work.</p>}
        />

        <Rail>
          <Takeaway>
            With decay Γ, a driven atom settles at ρee = (s/2)/(1 + s + (2Δ/Γ)²),
            s = 2Ω²/Γ² = I/Isat. It never passes ½, so it scatters at most Γ/2
            photons per second.
          </Takeaway>

          <RealWorld title="Counting scattered photons">
            Trapped ions and neutral atoms are read out by this scattering: a
            bright atom scatters millions of photons per second and a dark one
            none. See <LessonLink id="trapped_ions_and_atoms" />.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="What saturation parameter puts 40% of the atoms in |e⟩ on resonance?"
          answer="(s/2)/(1 + s) = 0.4 gives s = 0.8 + 0.8s, so 0.2s = 0.8 and s = 4."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-broadening') && (
      <Part
        id="part-broadening"
        index={6}
        eyebrow="Power broadening"
        title="A stronger drive makes a wider line"
        lede="Scan the laser across the transition at fixed intensity. The steady population traces a Lorentzian, and its width depends on the intensity."
      >
        <Split>
        <Prose>
          <p>
            Read the steady state as a function of detuning at fixed s. The
            denominator 1 + s + (2Δ/Γ)² is a Lorentzian in Δ. The population
            falls to half its peak where (2Δ/Γ)² = 1 + s, so the full width at
            half maximum is
          </p>
          <MathText value="\Delta\omega_{\text{FWHM}} \;=\; \Gamma\sqrt{1 + s}" display />
          <p>
            For a weak drive the line has its natural width Γ. A strong drive
            saturates the centre while the wings, which are far from
            saturation, keep rising. The line flattens and widens. This is
            power broadening.
          </p>
          <p>
            It matters in practice. A spectroscopist who wants to see the
            natural width must keep s well below 1. Someone who wants as many
            photons as possible from an atom, for readout or cooling, works at
            s of a few and accepts a wider line.
          </p>
        </Prose>

        <Figure
          id="lineshape"
          label="Power broadening"
          caption="The steady excited population against detuning in units of Γ, for s = 0.1, 1, 3 and 10. The chosen curve is the accent, with a bar across its full width at half maximum. At s = 0.1 the width is 1.05 Γ and the peak 0.045. At s = 3 the width is 2 Γ and the peak 0.375. At s = 10 the width is 3.32 Γ while the peak has only reached 0.455."
        >
          <LmLineshape />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A broadened rubidium line"
          question="At s = 3, find the peak population, the linewidth, and the population at Δ = Γ. What is the width of the rubidium line of part 05 at 10 mW/cm²?"
          steps={[
            { do: 'Peak: (3/2)/(1 + 3) = 0.375.', why: 'Δ = 0.' },
            { do: 'Width: Γ√(1 + 3) = 2Γ.', why: 'Power broadening.' },
            { do: 'At Δ = Γ: (3/2)/(1 + 3 + 4) = 0.1875, exactly half the peak.', why: 'Δ = Γ is half of the full width 2Γ.' },
            { do: 'Rubidium at s = 5.99: 6.07 MHz × √6.99 = 16.0 MHz.', why: 'Γ/2π times √(1 + s).' },
          ]}
          answer={<p>At s = 3 the line is twice its natural width, with a peak of 0.375. The rubidium line of part 05 is 16.0 MHz wide instead of 6.07 MHz.</p>}
        />

        <Rail>
          <Takeaway>
            The steady population is a Lorentzian in Δ of full width
            Γ√(1 + s). To see the natural width, keep s well below 1.
          </Takeaway>

          <Trap
            claim="Turning the laser up makes a line easier to resolve."
            truth="It makes the signal larger but the line wider. Above s = 1 the width grows faster than the peak, which can never pass ½."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="At what saturation parameter is the line three times its natural width?"
          answer="√(1 + s) = 3, so s = 8."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-jc') && (
      <Part
        id="part-jc"
        index={7}
        eyebrow="The quantum atom in a quantum field"
        title="The Jaynes-Cummings model"
        lede="Now quantise the light too. An atom in a cavity with one mode of light is the simplest fully quantum model of light and matter."
      >
        <Split>
        <Prose>
          <p>
            Put the atom in a cavity whose one mode, of frequency ωc, is close
            to ω0. In <LessonLink id="field_quantisation" /> a field mode is a
            quantum oscillator, with photons created by a† and removed by a.
            The classical field E0 cos ωt becomes an operator proportional to
            a + a†. Making the same rotating wave approximation as in part 03
            gives the Jaynes-Cummings Hamiltonian:
          </p>
          <MathText value="H \;=\; \omega_c\, a^\dagger a + \frac{\omega_0}{2}\,\sigma_z + g\left(a\,\sigma_+ + a^\dagger \sigma_-\right)" display />
          <p>
            The coupling g is the dipole times the field of a single photon in
            the cavity. The term aσ+ absorbs a photon and excites the atom;
            a†σ− does the reverse. Together they conserve the number of
            excitations: |e, n⟩ (atom up, n photons) only couples to
            |g, n + 1⟩.
          </p>
          <p>
            So the problem splits into separate two-level blocks, one for each
            n. Each is a spin one half like part 03. With atom-cavity detuning
            δ = ω0 − ωc, its two energies, measured from the middle of the
            block, are
          </p>
          <MathText value="E_\pm \;=\; \pm\frac{1}{2}\sqrt{\delta^2 + 4g^2(n+1)}" display />
          <p>
            The eigenstates are mixtures of atom and photon, called dressed
            states. On resonance they are equal mixtures, split by 2g√(n + 1).
            An atom that starts in |e, n⟩ swaps its excitation with the cavity
            at that frequency: P(e) = cos²(g√(n + 1) t), the oscillation{' '}
            <LessonLink id="qutip_simulations" /> simulated.
          </p>
          <p>
            For n = 0 the splitting is 2g with no photons at all. This is the
            vacuum Rabi splitting. A classical field of zero amplitude couples
            nothing, so the splitting is evidence that the field itself is
            quantised.
          </p>
        </Prose>

        <Figure
          id="ladder"
          label="The Jaynes-Cummings ladder"
          caption="The two dressed energies of each block, n = 0, 1 and 2, against the detuning δ in units of g, measured from the middle of each block. Dashed: the bare energies ±δ/2 they would have with no coupling. On resonance the blocks are split by 2g, 2√2 g and 2√3 g: the √(n + 1) ladder. Drag δ to 2g: the n = 0 splitting is 2.83 g, and the upper state is 0.854 excited atom."
        >
          <LmLadder />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Dressed states off resonance"
          question="An atom and a cavity are detuned by δ = 2g. Find the n = 0 splitting and the excited-atom weight of the upper dressed state. On resonance, how fast does |e, 3⟩ swap with the cavity?"
          steps={[
            { do: 'Splitting = √(δ² + 4g²) = √(4 + 4) g = 2.83 g.', why: 'E₊ − E₋ with n = 0.' },
            { do: 'tan 2θ = 2g/δ = 1, so 2θ = 45° and the weight cos²θ = 0.854.', why: 'The mixing angle of the block.' },
            { do: 'For n = 3 on resonance the splitting is 2g√4 = 4g, so P(e) = cos²(2gt) and the period is π/(2g) = 1.57/g.', why: 'The block oscillates at its splitting.' },
          ]}
          answer={<p>2.83 g, with the upper state 85% atom. On resonance with three photons the swap runs at 4g, twice as fast as in the vacuum.</p>}
        />

        <Rail>
          <Takeaway>
            The Jaynes-Cummings model splits into blocks {'{'}|e, n⟩, |g, n + 1⟩{'}'}.
            On resonance each splits by 2g√(n + 1); the vacuum splits by 2g.
          </Takeaway>

          <Trap
            claim="With no photons in the cavity, an excited atom simply decays as in free space."
            truth="If g is larger than the decay rates, the atom gives its photon to the cavity and takes it back again, oscillating at 2g. That is the strong coupling regime."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="By what factor does the swap frequency grow from the vacuum, n = 0, to n = 8 photons?"
          answer="√(n + 1) goes from 1 to 3, so three times faster."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-revival') && (
      <Part
        id="part-revival"
        index={8}
        eyebrow="Collapse and revival"
        title="Whole numbers of photons, seen in an atom"
        lede="A laser-like field has no definite photon number. Each number makes the atom oscillate at its own frequency, and their sum shows that the numbers are whole."
      >
        <Split>
        <Prose>
          <p>
            Fill the cavity with a coherent state, the state of a laser, with
            mean photon number n̄. It is a superposition of photon numbers with
            Poisson weights p<sub>n</sub>, as in{' '}
            <LessonLink id="states_of_light" />. Start the atom in |e⟩ on
            resonance. Each photon number contributes its own Rabi oscillation,
            and the inversion W = P(e) − P(g) is their weighted sum:
          </p>
          <MathText value="W(t) \;=\; \sum_n p_n \cos\!\left(2g\sqrt{n+1}\;t\right)" display />
          <p>
            At first all the terms oscillate together. Their frequencies
            differ, though, so they soon drift out of step and the sum
            collapses to nearly zero. The spread of frequencies is about g
            whatever n̄ is, so the collapse takes a time of order 1/g. For a
            Poisson field the envelope is close to exp(−g²t²/2), down to 1/e
            by about 1.46/g at n̄ = 16.
          </p>
          <p>
            Because n is a whole number, the frequencies are discrete. Two
            neighbouring terms near n̄ differ by about g/√n̄ and come back into
            step after t<sub>r</sub> = 2π√n̄/g. The oscillation revives. For
            n̄ = 16 that is 25.1/g, and the computed peak comes at 25.98/g,
            close to 2π√(n̄ + 1)/g. A classical field, with a continuous range
            of amplitudes, would collapse and never revive.
          </p>
          <p>
            Rempe, Walther and Klein saw signs of revival with Rydberg atoms
            in a microwave cavity in 1987. Brune and others in 1996 measured
            the Rabi oscillation of single atoms in small coherent fields and
            found the √(n + 1) frequencies directly.
          </p>
        </Prose>

        <Figure
          id="revival"
          label="Collapse and revival in a coherent field"
          caption="An atom starting in |e⟩ in a coherent field of mean photon number n̄, on resonance. The inversion W against time in units of 1/g. Dashed: the Gaussian envelope of the collapse. The cyan line marks 2π√n̄/g. Choose n̄ = 16: the oscillation dies within a few units of 1/g and revives near 25/g. Choose n̄ = 4 or 36: the collapse time hardly changes, while the revival moves with √n̄."
        >
          <LmRevival />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Collapse and revival times"
          question="A coherent field has n̄ = 16. Estimate the collapse and revival times. What happens to each if n̄ is raised to 36?"
          steps={[
            { do: 'Collapse: the envelope exp(−g²t²/2) reaches 1/e at t = √2/g = 1.41/g; with the exact n̄/(n̄ + 1) factor, 1.46/g.', why: 'The frequency spread is about g.' },
            { do: 'Revival: 2π√16/g = 8π/g = 25.1/g.', why: 'Neighbouring terms differ by g/√n̄.' },
            { do: 'At n̄ = 36: the collapse time is still about 1.4/g; the revival moves to 2π × 6/g = 37.7/g.', why: 'Only the revival depends on n̄.' },
          ]}
          answer={<p>Collapse within about 1.5/g, revival near 25/g. Raising n̄ leaves the collapse alone and pushes the revival out as √n̄.</p>}
        />

        <Rail>
          <Takeaway>
            In a coherent field the Rabi oscillation collapses in a time of
            order 1/g and revives near 2π√n̄/g. The revival happens because
            photon numbers are whole numbers.
          </Takeaway>

          <RealWorld title="The same Hamiltonian on a chip">
            A superconducting qubit coupled to a microwave resonator obeys the
            Jaynes-Cummings model, with g/2π of order 100 MHz. This is circuit
            QED. Far from resonance the coupling becomes the dispersive shift
            of <LessonLink id="approximation_methods" />, which is how qubits
            are read out in <LessonLink id="superconducting_chip" />.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="If photon numbers were continuous, what would the inversion do after the collapse?"
          answer="It would stay collapsed. The revival needs the frequencies to be a discrete set, which the whole numbers n give."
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
        lede="Eight claims, each next to the number or figure that supports it."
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
            Classical: a damped spring with a Lorentzian line. Semiclassical:
            Rabi oscillation at Ω′, saturation at ½, width Γ√(1 + s). Quantum:
            dressed states split by 2g√(n + 1), and collapse and revival.
          </Takeaway>

          <SelfCheck
            question="Which of the three models first predicts that an atom can absorb only so much light, and why?"
            answer="The semiclassical two-level atom. A spring has no ceiling, but a two-level atom saturates at ρee = ½, because a strong drive leaves as many atoms to emit as to absorb."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below has three benches: a Rabi bench that sets Ω and Δ and can switch on the exact evolution, a Bloch bench where a damped atom settles and saturates, and a Jaynes-Cummings bench that shows the inversion for a Fock or coherent field. Next in the course is <LessonLink id="master_equation" />, which derives the decay rate Γ this lesson took as given.</>}
        settled={[
          'Read absorption and dispersion off the Lorentz atom.',
          'Compute Ω = dE0/ħ from a dipole and a field.',
          'Derive Rabi’s formula with the rotating wave approximation.',
          'Say how big the Bloch-Siegert shift and the RWA wobble are.',
          'Compute the saturated population, scattering rate and power-broadened width.',
          'Find the Jaynes-Cummings dressed energies, and the vacuum Rabi splitting.',
          'Explain collapse and revival, and estimate their times.',
        ]}
        deferred={[
          {
            k: 'Where Γ comes from',
            v: <>Spontaneous emission is the atom coupled to every mode of free space. <LessonLink id="master_equation" /> derives its rate from Fermi&apos;s golden rule.</>,
          },
          {
            k: 'Beyond the RWA',
            v: 'The Rabi model keeps the counter-rotating terms with a quantised field. It matters in ultrastrong coupling, where g approaches ωc, and is solved by other methods.',
          },
          {
            k: 'Further reading',
            v: 'C. C. Gerry and P. L. Knight, Introductory Quantum Optics, the chapter on the interaction of light and matter. M. Fox, Quantum Optics: An Introduction, the chapters on resonant light-atom interactions and atoms in cavities. L. Allen and J. H. Eberly, Optical Resonance and Two-Level Atoms. E. T. Jaynes and F. W. Cummings, Proc. IEEE 51, 89 (1963). F. Bloch and A. Siegert, Phys. Rev. 57, 522 (1940). G. Rempe, H. Walther and N. Klein, PRL 58, 353 (1987). M. Brune and others, PRL 76, 1800 (1996). D. A. Steck, Rubidium 87 D Line Data.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

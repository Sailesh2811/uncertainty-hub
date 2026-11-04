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
import MqSinc from './figures/MqSinc.jsx'
import MqFirstOrder from './figures/MqFirstOrder.jsx'
import MqEinstein from './figures/MqEinstein.jsx'
import MqPurcell from './figures/MqPurcell.jsx'
import MqMemory from './figures/MqMemory.jsx'
import MqBath from './figures/MqBath.jsx'
import MqCavity from './figures/MqCavity.jsx'
import './chapters.css'

/**
 * The Master Equation, Quantum Optics elective (AICTE syllabus line: "Open
 * systems: Fermi's golden rule, Born-Markov Lindblad master equation").
 *
 * The Open Quantum Systems lesson states the Lindblad equation and solves it
 * for a qubit. This chapter derives it: first-order perturbation theory, the
 * golden rule, spontaneous emission as decay into the vacuum modes, the
 * Purcell effect, and the Born and Markov approximations, then tests them
 * on a system plus bath that can be solved exactly.
 *
 * Follows Breuer and Petruccione, Sections 3.2 and 3.3; Walls and Milburn,
 * the chapters on damping and on the master equation; Gerry and Knight, the
 * chapter on dissipative interactions; Carmichael, Statistical Methods in
 * Quantum Optics 1, its opening chapter; and Purcell (1946).
 *
 * Eight parts on four pages:
 *
 *  - 01 first-order perturbation theory: P = 4V² sin²(Δt/2)/Δ².
 *  - 02 Fermi's golden rule, Γ = 2π|V|²ρ, and when it holds.
 *  - 03 spontaneous emission: A21, worked for hydrogen 2p.
 *  - 04 the Purcell effect.
 *  - 05 system plus bath: the Born and Markov approximations give Lindblad.
 *  - 06 an exactly solvable bath: where Markov holds and where it fails.
 *  - 07 thermal baths and the damped cavity.
 *  - 08 the chapter on one page.
 *
 * Every number comes from lib/optics/masterEquation.js; the chapter test pins
 * the worked examples against it.
 */

const FIGURES = ['sinc', 'first-order', 'einstein', 'purcell', 'memory', 'bath', 'cavity']

const RECORD = [
  { k: 'Assumes', v: <>The <LessonLink id="open_quantum_systems" /> lesson (ρ, the Lindblad form, T1), the <LessonLink id="approximation_methods" /> lesson (perturbation theory) and the <LessonLink id="field_quantisation" /> lesson (field modes).</> },
  { k: 'Figures', v: '7, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'To first order, a coupling V moves a state to one detuned by Δ with probability 4V² sin²(Δt/2)/Δ².', rests: 'The peak V²t² grows as t², its width falls as 1/t, so its area grows as 2πV²t (Fig. 1).' },
  { claim: 'Into a continuum the total probability grows linearly, at the golden-rule rate Γ = 2π|V|²ρ.', rests: '10 MHz coupling to modes 50 MHz apart gives Γ = 0.0790 per ns, T1 = 12.7 ns (Fig. 2).' },
  { claim: 'Spontaneous emission is decay into the vacuum modes, at A21 = ω³|d|²/(3πε0ħc³).', rests: 'Hydrogen 2p to 1s: A = 6.27 × 10⁸ per s, 1.60 ns. The same dipole at 5 GHz: about 6 years (Fig. 3).' },
  { claim: 'A cavity changes the modes and so the rate: the Purcell factor F = (3/4π²)(λ/n)³ Q/V.', rests: 'Q = 1,000 and V = (λ/n)³ give F = 76.0: a 1 ns lifetime becomes 13.0 ps (Fig. 4).' },
  { claim: 'The Born (weak coupling) and Markov (short bath memory) approximations turn system plus bath into the Lindblad equation, with the golden-rule rate.', rests: 'Memory 0.49 ns against 1/Γ = 12.7 ns for 41 modes (Fig. 5).' },
  { claim: 'An exactly solvable bath decays as exp(−Γt) while it forgets, and stops obeying Lindblad when its memory returns.', rests: '0.456 against 0.454 at 10 ns; 0.831 against 0.019 at 50 ns, after the 20 ns round trip (Fig. 6).' },
  { claim: 'A thermal bath adds an upward jump at κn̄, and detailed balance fixes the ratio of the rates. A coherent state stays coherent; a Fock state thins binomially.', rests: '|4⟩ at κt = ln 2: mean 2, variance 1. 5 GHz at 50 mK: n̄ = 0.0083 (Fig. 7).' },
]

export default function MasterEquationChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('master_equation', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="master_equation"
        title="The Master Equation"
        lede="The Open Quantum Systems lesson wrote down the Lindblad equation and used it. This lesson derives it. It starts from a single coupling between two states, builds Fermi's golden rule, explains why an excited atom decays at all, and shows exactly which assumptions turn a system and its environment into one equation for ρ."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Compute a first-order transition probability and say why it grows linearly in a continuum.</li>
            <li>Use Fermi&apos;s golden rule, and state when it holds.</li>
            <li>Compute a spontaneous emission rate from a dipole and a frequency.</li>
            <li>Compute a Purcell factor and the lifetime it gives.</li>
            <li>Say what the Born and Markov approximations assume and how they give the Lindblad form.</li>
            <li>Recognise when a bath has memory and Lindblad fails.</li>
            <li>Write the master equation of a damped cavity in a thermal bath.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-perturbation') && (
      <Part
        id="part-perturbation"
        index={1}
        eyebrow="First-order perturbation theory"
        title="How fast a weak coupling moves a state"
        lede="A small coupling between two states moves a little amplitude from one to the other. For short times the amount can be computed by hand."
      >
        <Split>
        <Prose>
          <p>
            Take a system that starts in a state |i⟩ and a second state |f⟩
            whose energy is higher by ħΔ. Δ is the detuning: the difference
            of the two frequencies. At t = 0 a constant coupling V between
            them is switched on. We use units with ħ = 1, so V and Δ are
            angular frequencies.
          </p>
          <p>
            If V is small, almost all the amplitude stays in |i⟩. Then the
            amplitude that reaches |f⟩ can be found by integrating the
            Schrödinger equation once, with |i⟩ held fixed. This is
            first-order time-dependent perturbation theory. The time-independent
            version, for shifts of energy levels, is in the{' '}
            <LessonLink id="approximation_methods" /> lesson. The result is
          </p>
          <MathText value="P(t) = |c_f(t)|^2 = \frac{4V^2 \sin^2(\Delta t/2)}{\Delta^2}" display />
          <p>
            On resonance (Δ = 0) this is V²t²: the amplitude grows linearly,
            so the probability grows as t². Away from resonance the
            probability oscillates and stays small.
          </p>
          <p>
            Plotted against Δ, P is a peak of height V²t². Its first zero is
            at Δ = 2π/t, so the peak narrows as time goes on. Its area is
            2πV²t: height t² times width 1/t. That area, growing only as t,
            is the seed of the golden rule in part 02.
          </p>
        </Prose>

        <Figure
          id="sinc"
          label="First-order transition probability against detuning"
          caption="P after time t for V = 0.002 rad/ns, against the detuning Δ/2π in MHz. Drag t. At 100 ns the peak is 0.040 and the first zeros sit at ±10 MHz. Double t to 200 ns: the peak quadruples to 0.160 and the zeros close in to ±5 MHz. The area only doubles."
        >
          <MqSinc />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="On resonance and 5 MHz away"
          question="V = 0.002 rad/ns and t = 100 ns. Find P on resonance and at Δ/2π = 5 MHz, and the detuning of the first zero."
          steps={[
            { do: 'On resonance, P = V²t² = (0.002 × 100)² = 0.040.', why: 'sin²(Δt/2)/Δ² tends to t²/4 as Δ goes to 0.' },
            { do: 'Δ = 2π × 0.005 = 0.0314 rad/ns, so Δt/2 = π/2 and sin² = 1.', why: '5 MHz is 0.005 GHz.' },
            { do: 'P = 4 × 0.002² / 0.0314² = 0.0162.', why: 'The formula.' },
            { do: 'The first zero is at Δ = 2π/t, so Δ/2π = 1/t = 10 MHz.', why: '1/(100 ns) = 10 MHz.' },
          ]}
          answer={<p>0.040 on resonance, 0.0162 at 5 MHz, first zero at 10 MHz. The 5 MHz value is 4/π² of the peak, about 0.41.</p>}
        />

        <Rail>
          <Takeaway>
            First order: P(t) = 4V² sin²(Δt/2)/Δ². The peak is V²t², its
            width is about 2π/t, and its area is 2πV²t.
          </Takeaway>

          <Trap
            claim="A resonant transition probability grows as t² forever."
            truth="Only while P is small. First order holds the starting state fixed. For two levels the exact answer is a Rabi oscillation, sin²(Vt), which turns back at 1."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Keep V and halve t. What happens to the peak, the width and the area of the curve?"
          answer="The peak V²t² falls to a quarter. The width 2π/t doubles. The area 2πV²t halves."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-golden-rule') && (
      <Part
        id="part-golden-rule"
        index={2}
        eyebrow="Fermi's golden rule"
        title="A continuum of final states gives a rate"
        lede="When there are many final states at many detunings, the t² growth of each adds up to growth linear in t. That is decay at a fixed rate."
      >
        <Split>
        <Prose>
          <p>
            Now let |i⟩ couple to many final states, all with the same
            coupling V, spread in detuning. ρ, the density of states, is the
            number of final states per unit of angular frequency. The total
            probability of having left |i⟩ is the sum of part 01&apos;s peaks,
            one per final state.
          </p>
          <p>
            Once the peak is narrower than the spread of final states, the
            sum is the area of the peak times ρ: 2πV²t × ρ. It grows
            linearly in t, so |i⟩ is left at a constant rate:
          </p>
          <MathText value="\Gamma = 2\pi\, |V|^2\, \rho" display />
          <p>
            This is Fermi&apos;s golden rule, in units with ħ = 1. A comb of
            modes spaced δ apart has ρ = 1/δ, so Γ = 2πg²/δ, where g is the
            coupling to each mode.
          </p>
          <p>
            The rule has a window. It needs t long enough that the peak,
            width 2π/t, is narrower than the band of final states. It needs
            t short enough that the peak is still wider than the gap between
            neighbouring states, so the sum is still an area. And as a
            first-order result it needs Γt ≪ 1. The master equation of part
            05 removes the last limit.
          </p>
        </Prose>

        <Figure
          id="first-order"
          label="Leaving |e⟩: first order, the golden rule and the exact answer"
          caption="Over 10 ns, for an emitter coupled to 41 modes. Accent: the first-order sum of part 01's peaks. Dashed: the golden-rule line Γt. Cyan: the exact probability of having left, from the solvable model of part 06. At the defaults, 10 MHz and 50 MHz, at 5 ns the sum gives 0.387, Γt gives 0.395, and the exact answer is 0.322. Both first-order curves keep climbing past 1; the exact one cannot."
        >
          <MqFirstOrder />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="An emitter and a comb of modes"
          question="An emitter couples with g/2π = 10 MHz to modes spaced δ/2π = 50 MHz apart. Find ρ, Γ and the lifetime 1/Γ."
          steps={[
            { do: 'g = 2π × 0.010 = 0.0628 rad/ns and δ = 2π × 0.050 = 0.314 rad/ns.', why: 'Frequencies in GHz times 2π.' },
            { do: 'ρ = 1/δ = 3.18 ns.', why: 'One mode per spacing.' },
            { do: 'Γ = 2π × 0.0628² × 3.18 = 0.0790 per ns.', why: 'The golden rule.' },
            { do: '1/Γ = 12.7 ns.', why: 'The lifetime.' },
          ]}
          answer={<p>Γ = 0.0790 per ns, a lifetime of 12.7 ns. Doubling g would quadruple Γ; halving the spacing would double it.</p>}
        />

        <Rail>
          <Takeaway>
            Γ = 2π|V|²ρ. It holds once the peak is narrower than the band
            and while the states still look continuous.
          </Takeaway>

          <Trap
            claim="The golden rule is exact for a continuum."
            truth="It is the first-order rate. It says nothing about times so short that the peak is wider than the band, and as a probability Γt it is only good while Γt ≪ 1."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="With the modes 50 MHz apart, what coupling g/2π gives a lifetime of about 50 ns?"
          answer="Γ must be 0.02 per ns, a quarter of 0.0790. Γ goes as g², so g halves: g/2π = 5 MHz gives Γ = 0.0197 per ns, a lifetime of 50.7 ns."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-spontaneous') && (
      <Part
        id="part-spontaneous"
        index={3}
        eyebrow="Spontaneous emission"
        title="Why an excited atom decays"
        lede="An excited atom in empty space decays because it is coupled to the vacuum modes of the field. The golden rule gives the rate."
      >
        <Split>
        <Prose>
          <p>
            Classically an excited atom in empty space has nothing to push
            it. Quantum mechanically, empty space is the vacuum of every
            field mode, and the{' '}
            <LessonLink id="field_quantisation" /> lesson showed that each
            mode is a quantum oscillator. The atom&apos;s dipole d couples
            |e, vacuum⟩ to |g, one photon in mode k⟩ for every mode at
            nearly the right frequency.
          </p>
          <p>
            Those modes form a continuum, so the golden rule applies. The
            mode density in free space grows as ω², and the coupling to one
            mode grows as √ω. Adding up all directions and polarisations
            gives the Einstein A coefficient:
          </p>
          <MathText value="A_{21} = \frac{\omega^3 |d|^2}{3\pi \varepsilon_0 \hbar c^3}" display />
          <p>
            Here ω is the transition frequency, d the transition dipole
            ⟨g|qr|e⟩, ε<sub>0</sub> the vacuum permittivity and c the speed of
            light. The lifetime is 1/A<sub>21</sub>.
          </p>
          <p>
            The factor ω³ is the main point. The same dipole decays about
            10¹⁷ times more slowly at 5 GHz, a microwave frequency, than at
            the ultraviolet Lyman alpha line. This is why a superconducting
            qubit does not decay by radiating into free space, and why its
            T1 is set by the circuit around it.
          </p>
        </Prose>

        <Figure
          id="einstein"
          label="The spontaneous emission rate against wavelength"
          caption="A for the hydrogen 2p dipole, 0.745 e a0, moved to other wavelengths. On log axes A ∝ 1/λ³ is a straight line of slope −3. The ring is Lyman alpha at 121.5 nm: 6.27 × 10⁸ per second, a lifetime of 1.60 ns. Drag the wavelength to 6 cm, 5 GHz: the lifetime becomes years."
        >
          <MqEinstein />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Hydrogen 2p to 1s"
          question="The 2p to 1s line of hydrogen has energy (3/4) Ry = 10.20 eV and dipole e × 0.745 a0, where a0 is the Bohr radius. Find A and the lifetime. Treat the proton as infinitely heavy."
          steps={[
            { do: 'ω = 10.20 eV / ħ = 1.55 × 10¹⁶ rad/s, a wavelength of 121.5 nm.', why: 'E = ħω.' },
            { do: 'd = 1.602 × 10⁻¹⁹ C × 0.745 × 5.29 × 10⁻¹¹ m = 6.32 × 10⁻³⁰ C m.', why: 'The matrix element ⟨1s|z|2p⟩ = (2⁷√2/3⁵) a0.' },
            { do: 'A = ω³d²/(3πε0ħc³) = 6.27 × 10⁸ per s.', why: 'The Einstein A coefficient.' },
            { do: 'τ = 1/A = 1.60 ns.', why: 'Lifetime.' },
          ]}
          answer={<p>A = 6.27 × 10⁸ per second, a lifetime of 1.60 ns, in line with the accepted 2p lifetime of about 1.6 ns. The same dipole at 5 GHz would live about 6 years.</p>}
        />

        <Rail>
          <Takeaway>
            Spontaneous emission is golden-rule decay into the vacuum modes:
            A21 = ω³|d|²/(3πε0ħc³). It falls as ω³.
          </Takeaway>

          <Trap
            claim="Spontaneous emission is a property of the atom alone."
            truth="It depends on the modes around the atom. Change the mode density, with a cavity or a waveguide, and the rate changes. Part 04 does exactly that."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A transition has the same dipole as another but half its frequency. How do the rates compare?"
          answer="A goes as ω³, so half the frequency gives an eighth of the rate, and eight times the lifetime."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-purcell') && (
      <Part
        id="part-purcell"
        index={4}
        eyebrow="The Purcell effect"
        title="A cavity changes the rate"
        lede="Γ = 2π|V|²ρ depends on the density of modes. A cavity concentrates modes at one frequency and so speeds up emission there."
      >
        <Split>
        <Prose>
          <p>
            A cavity is a mirror box that supports a few modes, each with a
            linewidth set by how fast light leaks out. Q, the quality factor,
            is the cavity frequency over that linewidth. V, the mode volume,
            measures how tightly the mode&apos;s field is confined.
          </p>
          <p>
            An emitter on resonance with the cavity sees a mode density
            concentrated into the cavity line, and a stronger coupling
            because the field of one photon is squeezed into V. Purcell
            showed in 1946 that the rate into the cavity mode, relative to
            free space, is
          </p>
          <MathText value="F = \frac{3}{4\pi^2} \left(\frac{\lambda}{n}\right)^3 \frac{Q}{V}" display />
          <p>
            λ/n is the wavelength in the material. F is the Purcell factor.
            The formula assumes the emitter is on resonance, at the field
            maximum, with its dipole along the field. If the other modes are
            left as they were, the lifetime becomes τ<sub>0</sub>/(1 + F) and
            a fraction F/(1 + F) of the photons go into the cavity mode.
          </p>
          <p>
            Off resonance the cavity has few modes, so emission can also be
            suppressed. Both effects are used: to make single-photon sources
            bright, and to protect qubits.
          </p>
        </Prose>

        <Figure
          id="purcell"
          label="Emission into a cavity, relative to free space"
          caption="The rate into the cavity mode relative to free space, against detuning in cavity linewidths. Its peak is F. The dashed line at 1 is free space. At Q = 1,000 and V = (λ/n)³, F = 76.0 and a 1 ns lifetime becomes 13.0 ps. Raise Q tenfold and F rises tenfold. Raise V tenfold and F falls tenfold."
        >
          <MqPurcell />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A quantum dot in a micropillar"
          question="An emitter with a free-space lifetime of 1 ns sits at the field maximum of a cavity with Q = 1,000 and V = (λ/n)³. Find F, the new lifetime and the fraction of photons in the cavity mode."
          steps={[
            { do: 'F = (3/4π²) × 1,000 / 1 = 76.0.', why: 'V is already in units of (λ/n)³.' },
            { do: 'τ = 1 ns / (1 + 76.0) = 13.0 ps.', why: 'The other modes are unchanged.' },
            { do: 'F/(1 + F) = 0.987.', why: 'The share of the total rate.' },
          ]}
          answer={<p>F = 76.0, a lifetime of 13.0 ps, and 98.7% of photons emitted into the cavity mode.</p>}
        />

        <Rail>
          <Takeaway>
            F = (3/4π²)(λ/n)³ Q/V. The rate into the mode is F times the
            free-space rate; the lifetime becomes τ0/(1 + F).
          </Takeaway>

          <RealWorld title="Purcell in a quantum computer">
            A superconducting qubit beside its readout resonator decays
            through it, the same effect. The{' '}
            <LessonLink id="superconducting_chip" /> lesson computes that
            Purcell limit on T1 and the filter that pushes it back.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="A cavity has Q = 10,000 and V = 10 (λ/n)³. Is it better or worse than the worked example?"
          answer="Neither. Q/V is 1,000 in both, so F = 76.0 in both. Only the ratio Q/V matters for F."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-born-markov') && (
      <Part
        id="part-born-markov"
        index={5}
        eyebrow="Born and Markov"
        title="From system plus bath to the Lindblad equation"
        lede="Two approximations turn the exact evolution of a system and its bath into a first-order equation for the system alone."
      >
        <Split>
        <Prose>
          <p>
            Write the whole Hamiltonian as H = H<sub>S</sub> + H<sub>B</sub> + H<sub>I</sub>:{' '}
            system, bath and interaction. In the interaction picture, where
            the free motion is taken out, the exact equation for the total
            state, after one substitution into itself, is
          </p>
          <MathText value="\frac{d\tilde\rho}{dt} = -i[\tilde H_I(t), \tilde\rho(0)] - \int_0^t ds\, [\tilde H_I(t), [\tilde H_I(s), \tilde\rho(s)]]" display />
          <p>
            The Born approximation assumes the coupling is weak, so the bath
            is barely disturbed: ρ̃(s) ≈ ρ̃<sub>S</sub>(s) ⊗ ρ<sub>B</sub>. Tracing
            out the bath then leaves only the bath correlation function
            C(τ), how long the bath remembers what the system did to it.
          </p>
          <p>
            The Markov approximation assumes that memory is short compared
            with the time the system takes to change. Then ρ̃<sub>S</sub>(s)
            inside the integral can be replaced by ρ̃<sub>S</sub>(t), and the
            integral run to infinity. The equation becomes first order in
            time.
          </p>
          <p>
            For a two-level emitter, H<sub>I</sub> = σ+B + σ−B†, and a bath at
            zero temperature, the result is the Lindblad equation of the{' '}
            <LessonLink id="open_quantum_systems" /> lesson with one jump
            operator √Γ σ−. The rate is Γ = 2 Re ∫ C(τ) dτ, which for the
            comb is exactly the golden-rule 2πg²/δ. The imaginary part of
            the integral shifts the emitter&apos;s frequency, the Lamb shift.
          </p>
        </Prose>

        <Figure
          id="memory"
          label="How long the bath remembers"
          caption="The size of the bath correlation |C(τ)|/C(0) for N modes 50 MHz apart. The peak at τ = 0 has width about 2π/(Nδ), the memory time: 0.49 ns for 41 modes. The shaded band is 1/Γ = 12.7 ns, how long the emitter takes to change. Markov needs the peak far narrower than the band. Lower N to 3: the memory grows to 6.7 ns and the condition fails. The peak returns at 20 ns, 2π/δ."
        >
          <MqMemory />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Checking Born and Markov"
          question="The emitter of part 02 couples at 10 MHz to 41 modes 50 MHz apart. Compare the memory time with the emitter's time 1/Γ, and say until when the bath forgets."
          steps={[
            { do: 'Memory = 2π/(Nδ) = 2π/(41 × 0.314) = 0.49 ns.', why: 'The width of C(τ).' },
            { do: '1/Γ = 12.7 ns, 26 times longer.', why: 'From part 02.' },
            { do: 'Revival = 2π/δ = 20 ns.', why: 'Every mode is back in phase.' },
          ]}
          answer={<p>Markov holds from about 0.5 ns until 20 ns, when the bath&apos;s memory comes back. Part 06 shows what happens then.</p>}
        />

        <Rail>
          <Takeaway>
            Born: the bath is not changed by the system. Markov: the bath
            forgets faster than the system changes. Together they give
            dρ/dt in Lindblad form, with golden-rule rates.
          </Takeaway>

          <Trap
            claim="The Markov approximation means the bath has no memory at all."
            truth="It means the memory time is short compared with 1/Γ. Every real bath has some memory; the approximation compares two time scales."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Why can a weakly coupled atom in free space use the Lindblad equation, when its bath is the same vacuum it emits into?"
          answer="The emitted photon flies away and never returns, so the vacuum keeps no memory of the atom. The memory time is about one optical period, femtoseconds, against a nanosecond lifetime."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-exact-bath') && (
      <Part
        id="part-exact-bath"
        index={6}
        eyebrow="Testing the approximations"
        title="A bath you can solve exactly"
        lede="With one excitation, an emitter and N modes can be solved without any approximation. That shows where Lindblad is right and where it fails."
      >
        <Split>
        <Prose>
          <p>
            Put one excitation in the emitter and none in the modes. Then
            the state is always a mixture of |e⟩ and the N states with one
            photon in mode k, so the problem is an (N + 1) × (N + 1) matrix.
            Its eigenvalues give the exact P(e) at every time, with no Born or
            Markov step. This is the Wigner-Weisskopf problem.
          </p>
          <p>
            Fig. 6 sets that exact answer beside the Lindblad prediction
            e<sup>−Γt</sup>. With 41 modes 50 MHz apart and g/2π = 10 MHz, the
            two agree to three digits up to 20 ns: 0.456 against 0.454 at 10
            ns.
          </p>
          <p>
            At 20 ns, 2π/δ, every mode is back in phase and the emitted field
            returns. Physically, this comb is a long transmission line with a
            mirror at the far end: 20 ns is the round trip. The returning
            field first cancels the emitter&apos;s remaining amplitude, P(e)
            near 0 at 26 ns, then re-excites it, to 0.831 at 50 ns. Lindblad
            predicts 0.019. The bath has memory, so Markov fails.
          </p>
          <p>
            With N = 1 there is no bath at all, only one mode. P(e) is then
            cos²(gt), a vacuum Rabi oscillation, the strong-coupling regime of
            the <LessonLink id="light_matter_interaction" /> lesson.
          </p>
        </Prose>

        <Figure
          id="bath"
          label="The exact decay against the Lindblad prediction"
          caption="Accent: the exact P(e). Dashed: exp(−Γt) with the golden-rule Γ. Dotted lines: the revival times 20 and 40 ns. At the defaults the two agree to 20 ns, then the exact curve falls to near 0 at 26 ns and climbs to 0.831 at 50 ns. Set N = 1: a vacuum Rabi oscillation, P(e) = 0 at 25 ns. Raise N from 3 to 41 and read 5 ns: 0.764, then 0.678, closing on exp(−Γt) = 0.674."
        >
          <MqBath />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Exact and Lindblad, before and after the revival"
          question="For the default bath, Γ = 0.0790 per ns. Compare exp(−Γt) with the exact P(e) at 10 ns and at 50 ns."
          steps={[
            { do: 'At 10 ns, exp(−0.790) = 0.454. The exact value is 0.456.', why: 'Before 20 ns the bath has forgotten.' },
            { do: 'At 50 ns, exp(−3.95) = 0.019. The exact value is 0.831.', why: 'The field returned at 20 and 40 ns.' },
          ]}
          answer={<p>Lindblad is right to 0.002 before the revival and wrong by 0.81 after it. The difference is the bath&apos;s memory, not the coupling strength.</p>}
        />

        <Rail>
          <Takeaway>
            The Lindblad equation is exact in the limit of a bath that never
            returns what it took. When the bath has memory, or one mode
            dominates, it fails.
          </Takeaway>

          <RealWorld title="Baths with structure">
            Qubits coupled to a resonator, a defect or a waveguide with an
            end can see non-exponential decay and revivals. Modelling them
            needs the bath itself, or methods for environments with memory.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="With N = 1 and g/2π = 10 MHz, when does P(e) first reach 0?"
          answer="P(e) = cos²(gt) with g = 0.0628 rad/ns. It is 0 when gt = π/2, at t = 25 ns."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-cavity') && (
      <Part
        id="part-cavity"
        index={7}
        eyebrow="Thermal baths and the damped cavity"
        title="Temperature adds an upward jump"
        lede="A warm bath can also give energy back. The master equation then has a second jump, and detailed balance fixes how strong it is."
      >
        <Split>
        <Prose>
          <p>
            Apply the same derivation to a cavity mode, with annihilation
            operator a, leaking at rate κ into a bath at temperature T. The
            bath modes hold n̄ photons on average, the Bose-Einstein number
            from the <LessonLink id="statistics_and_noise" /> lesson. The
            result has two jump operators:
          </p>
          <MathText value="L_\downarrow = \sqrt{\kappa(\bar n + 1)}\; a, \qquad L_\uparrow = \sqrt{\kappa\, \bar n}\; a^\dagger" display />
          <p>
            Their ratio, (n̄ + 1)/n̄, equals e<sup>hf/kT</sup>. This is detailed
            balance: it is what makes the steady state the thermal state.
            The mean photon number then relaxes as
            ⟨n⟩(t) = n̄ + (⟨n⟩(0) − n̄)e<sup>−κt</sup>.
          </p>
          <p>
            At zero temperature only L<sub>↓</sub> is left. A coherent state
            stays coherent, with a shrinking amplitude α(t) = α e<sup>−κt/2</sup>.{' '}
            A Fock state |n⟩ does not stay a Fock state: each photon survives
            independently with probability e<sup>−κt</sup>, so the photon number
            becomes binomial.
          </p>
        </Prose>

        <Figure
          id="cavity"
          label="A cavity leaking into a cold bath"
          caption="Photon-number probabilities now (filled) and at the start (dashed outline). Fock |4⟩ at κt = 0.69, close to ln 2: bars 0.06, 0.25, 0.37, 0.25, 0.06, mean 2.0 and variance 1.0. Switch to the coherent state with α = 2: it stays Poisson, with mean and variance both 2.0. Drag κt up to 3: both empty out."
        >
          <MqCavity />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A Fock state and a coherent state, half drained"
          question="A cavity starts in |4⟩, or in the coherent state α = 2, which also has mean 4. At κt = ln 2, find the photon-number distribution, mean and variance of each."
          steps={[
            { do: 'Survival p = exp(−ln 2) = ½.', why: 'Each photon independently.' },
            { do: 'Fock: binomial(4, ½) = 1/16, 4/16, 6/16, 4/16, 1/16. Mean 2, variance 4 × ½ × ½ = 1.', why: 'Binomial thinning.' },
            { do: 'Coherent: α = 2/√2 = 1.414, Poisson with mean 2, variance 2.', why: 'α(t) = α exp(−κt/2).' },
          ]}
          answer={<p>Both have mean 2. The Fock state has variance 1, still below its mean; the coherent state stays Poisson with variance 2.</p>}
        />

        <Rail>
          <Takeaway>
            A thermal bath gives jumps √(κ(n̄ + 1)) a and √(κn̄) a†, in the
            ratio exp(hf/kT). Coherent states stay coherent; Fock states thin
            binomially.
          </Takeaway>

          <RealWorld title="Why qubits are cold">
            A 5 GHz mode at 50 mK has n̄ = 0.0083, so the upward rate is 121
            times smaller than the downward one. At 300 K, n̄ is about 1,250
            and the two are almost equal.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="A cavity with n̄ = 0.5 starts empty. What is its mean photon number after a long time, and after κt = ln 2?"
          answer="It relaxes to n̄ = 0.5. At κt = ln 2, ⟨n⟩ = 0.5 + (0 − 0.5) × ½ = 0.25."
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
        lede="Seven claims, each next to the rule or the figure that supports it."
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
            Golden rule: Γ = 2π|V|²ρ. Born and Markov turn that rate into a
            Lindblad jump operator. Both rest on a bath that forgets faster
            than the system changes.
          </Takeaway>

          <SelfCheck
            question="An emitter couples at g/2π = 10 MHz to modes 25 MHz apart. What are Γ and the revival time?"
            answer="Γ = 2πg²/δ doubles to 0.158 per ns, a lifetime of 6.3 ns. The revival time 2π/δ doubles to 40 ns."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below computes golden-rule rates, solves the emitter and its bath exactly beside the Lindblad prediction, and turns a cavity&apos;s Q and volume into a Purcell factor. Next in the course is <LessonLink id="photonic_computing" />, which uses light that has left its source to compute.</>}
        settled={[
          'Compute a first-order transition probability.',
          'Use Fermi\'s golden rule and state when it holds.',
          'Compute a spontaneous emission rate and a Purcell factor.',
          'Say what the Born and Markov approximations assume.',
          'Recognise a bath with memory, where Lindblad fails.',
          'Write the master equation of a cavity in a thermal bath.',
        ]}
        deferred={[
          {
            k: 'Environments with memory',
            v: 'Non-Markovian dynamics, beyond the Lindblad form, need the bath itself or dedicated methods. Breuer and Petruccione treat them in their later chapters.',
          },
          {
            k: 'Unravelling the master equation',
            v: 'The same equation can be read as quantum trajectories: random jumps and smooth evolution, one run at a time. Carmichael develops this picture.',
          },
          {
            k: 'Further reading',
            v: 'H.-P. Breuer and F. Petruccione, The Theory of Open Quantum Systems, Sections 3.2 and 3.3 (quantum Markovian master equations, microscopic derivation). D. F. Walls and G. J. Milburn, Quantum Optics, the chapters on damping and on the master equation. C. Gerry and P. Knight, Introductory Quantum Optics, the chapter on dissipative interactions. H. J. Carmichael, Statistical Methods in Quantum Optics 1, the opening chapter on the system and reservoir approach. E. M. Purcell, Physical Review 69, 681 (1946).',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

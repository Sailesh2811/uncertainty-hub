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
import OpStationary from './figures/OpStationary.jsx'
import OpInfiniteWell from './figures/OpInfiniteWell.jsx'
import OpSlosh from './figures/OpSlosh.jsx'
import OpGraphical from './figures/OpGraphical.jsx'
import OpFiniteStates from './figures/OpFiniteStates.jsx'
import OpStep from './figures/OpStep.jsx'
import OpBarrier from './figures/OpBarrier.jsx'
import OpGrid from './figures/OpGrid.jsx'
import './chapters.css'

/**
 * Potentials in One Dimension, QTM 02 Principles of Quantum Mechanics
 * (AICTE syllabus line: "1D potential problems").
 *
 * Follows Griffiths, Introduction to Quantum Mechanics, 3rd ed., Sections
 * 2.1, 2.2, 2.5 and 2.6 and Problems 2.5, 2.33 and 2.34, and Shankar,
 * Principles of Quantum Mechanics, 2nd ed., Sections 5.1 to 5.4. The
 * finite well uses Griffiths' half-width a and depth V0; energies are
 * quoted from the bottom of the well.
 *
 * Nine parts on four pages:
 *
 *  - 01 the time-independent Schrödinger equation and stationary states.
 *  - 02 the infinite square well: energies, states, orthogonality, scale.
 *  - 03 a superposition of two levels, which moves.
 *  - 04 the finite well: the matching conditions and how many states.
 *  - 05 the wave inside the walls: decay length, lower energies.
 *  - 06 the step: probability current, reflection and transmission.
 *  - 07 the barrier and tunnelling: the exact T and the thick-barrier form.
 *  - 08 solving any potential on a grid.
 *  - 09 the chapter on one page.
 *
 * Every number comes from lib/qm/potentials1d.js (electron, eV, nm, fs);
 * the chapter test pins the worked examples against it.
 */

const FIGURES = ['stationary', 'well', 'slosh', 'graphical', 'finite', 'step', 'barrier', 'grid']

const RECORD = [
  { k: 'Assumes', v: <>The <LessonLink id="postulates_and_dirac" /> lesson (states, the Hamiltonian, the Schrödinger equation), and from the Mathematical Methods course the <LessonLink id="wave_equation" /> lesson for separation of variables and boundary conditions.</> },
  { k: 'Figures', v: '8, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Eight worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'A state of definite energy has the form ψ(x) exp(−iEt/ħ), where ψ solves −(ħ²/2m)ψ\'\' + Vψ = Eψ. Its probability density does not change in time.', rests: 'Separation of variables in the Schrödinger equation. For an electron ħ²/2m = 0.0381 eV·nm² (Fig. 1).' },
  { claim: 'In an infinite well of width L the energies are n²π²ħ²/2mL², and ψn = √(2/L) sin(nπx/L).', rests: 'ψ = 0 at both walls. An electron in a 1 nm box has E1 = 0.376 eV and E2 = 1.504 eV (Fig. 2).' },
  { claim: 'A superposition of two energies is not stationary: its density moves with period h/(E2 − E1).', rests: 'The cross term in |Ψ|² oscillates. 3.67 fs for a 1 nm box (Fig. 3).' },
  { claim: 'A finite well holds a finite number of bound states, one for every π/2 in z0, and always at least one.', rests: 'Matching ψ and ψ\' at the walls. 1 eV deep and 1 nm wide: 2 states (Fig. 4).' },
  { claim: 'Outside a finite well a bound state decays as exp(−κ|x|). The leak makes its energies lower than the infinite well\'s.', rests: '0.191 eV against 0.376 eV, with 5.8% of the probability outside (Fig. 5).' },
  { claim: 'At a step part of the wave reflects even when E > V0. R + T = 1, with T counted by probability current.', rests: 'R = ((k1 − k2)/(k1 + k2))². At E = 2V0, R = 0.029 (Fig. 6).' },
  { claim: 'A barrier higher than E transmits with T ≈ 16(E/V0)(1 − E/V0) exp(−2κw) when it is thick.', rests: 'The exact formula. 1 eV through 2 eV and 0.5 nm: T = 0.0235; doubling w divides it by 166 (Fig. 7).' },
  { claim: 'Any potential can be solved by writing ψ\'\' as a difference on a grid and finding the eigenvalues of the matrix.', rests: 'The error falls as the square of the spacing: 0.68% at N = 10, 0.008% at N = 100 (Fig. 8).' },
]

export default function OneDimensionalPotentialsChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('one_dimensional_potentials', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="one_dimensional_potentials"
        title="Potentials in One Dimension"
        lede="A particle confined to a line, pushed around by a potential, is the simplest place where quantum mechanics gives answers classical physics cannot: energies that come in steps, particles found where they could not stand, and particles that pass through walls. This lesson solves those problems exactly, then on a computer."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Separate the Schrödinger equation into its time-independent form and say what a stationary state is.</li>
            <li>State the conditions a wavefunction must meet at a wall or a jump in the potential.</li>
            <li>Compute the energies and states of the infinite square well, in eV for an electron.</li>
            <li>Explain why a superposition of two energies moves, and how fast.</li>
            <li>Count and find the bound states of a finite well, and how far they reach into the walls.</li>
            <li>Compute reflection and transmission at a step and through a barrier, and estimate tunnelling.</li>
            <li>Solve any one-dimensional potential numerically on a grid.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-tise') && (
      <Part
        id="part-tise"
        index={1}
        eyebrow="The equation"
        title="States of definite energy"
        lede="What does a state of definite energy look like? When the potential does not change in time, the Schrödinger equation splits into a simpler equation in position alone, and its solutions are the states that keep their shape."
      >
        <Split>
        <div>
        <Prose>
          <p>
            A particle on a line has a wavefunction Ψ(x, t). Its squared size
            |Ψ(x, t)|² is the probability density: the probability of finding
            the particle between x and x + dx is |Ψ|² dx. The{' '}
            <LessonLink id="postulates_and_dirac" /> lesson gave the equation
            that moves it in time, the Schrödinger equation:
          </p>
          <MathText value="i\hbar\,\frac{\partial \Psi}{\partial t} = -\frac{\hbar^2}{2m}\,\frac{\partial^2 \Psi}{\partial x^2} + V(x)\,\Psi" display />
          <p>
            Here m is the mass, ħ is the reduced Planck constant, and V(x) is
            the potential energy at position x. The right-hand side is the
            Hamiltonian, the energy operator, acting on Ψ.
          </p>
          <p>
            Try a solution that is a product of a function of x and a
            function of t, as the <LessonLink id="wave_equation" /> lesson did
            for the string. The time part comes out as e<sup>−iEt/ħ</sup>, and
            the space part ψ(x) must solve the time-independent Schrödinger
            equation:
          </p>
          <MathText value="-\frac{\hbar^2}{2m}\,\psi''(x) + V(x)\,\psi(x) = E\,\psi(x)" display />
          <p>
            This is an eigenvalue equation: the Hamiltonian acting on ψ gives
            a number E times ψ. E is the energy of the state. For an electron
            the constant ħ²/2m is 0.0381 eV·nm², so energies in this lesson
            are in electronvolts and lengths in nanometres.
          </p>
          <p>
            A solution Ψ = ψ(x) e<sup>−iEt/ħ</sup> is a stationary state. Its
            phase turns in time, but |Ψ|² = |ψ|², so nothing you can measure
            about its position changes. Not every Ψ is stationary: sums of
            stationary states with different energies are not.
          </p>
          <p>
            ψ must meet three conditions. It is continuous everywhere. Its
            slope ψ&apos; is continuous wherever V is finite, because a jump in
            ψ&apos; would make ψ&apos;&apos; infinite. And ∫|ψ|² dx is finite, so it
            can be normalised to 1. Where V is infinite, ψ = 0.
          </p>
          <p>
            In Fig. 1, move the time slider and watch the real and imaginary
            parts of Ψ swing while |Ψ|² holds still. Before you touch it,
            predict which of the three curves stays put. Raise the state n and
            the phase turns faster, because the turn time h/En falls as 1/n².
          </p>
        </Prose>

        <Worked
          title="A sine wave in a box"
          question="Inside a region where V = 0, show that ψ = sin(kx) solves the time-independent equation, and find E for an electron with k = π per nm."
          steps={[
            { do: 'ψ\'\' = −k² sin(kx) = −k²ψ.', why: 'Differentiate sin twice.' },
            { do: '−(ħ²/2m)(−k²ψ) = (ħ²k²/2m)ψ, so E = ħ²k²/2m.', why: 'Put ψ\'\' into the equation with V = 0.' },
            { do: 'E = 0.0381 × π² = 0.0381 × 9.870 = 0.376 eV.', why: 'ħ²/2m = 0.0381 eV·nm² for an electron.' },
          ]}
          answer={<p>sin(kx) works for any k, with E = ħ²k²/2m. At k = π per nm an electron has 0.376 eV. Part 02 shows that a box allows only certain k.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="stationary"
            label="A stationary state turns its phase and keeps its density"
            caption="State n of an electron in a 1 nm box. Move the time slider: the real part (solid) and the imaginary part (dashed) of Ψ swing, but the probability density |Ψ|² (the filled curve) stays exactly where it is. The phase completes one turn in h/En: 11.0 fs for the ground state, faster for higher states."
          >
            <OpStationary />
          </Figure>

          <Takeaway>
            A state of definite energy is ψ(x) exp(−iEt/ħ), with
            −(ħ²/2m)ψ&apos;&apos; + Vψ = Eψ. ψ is continuous, ψ&apos; is continuous
            where V is finite, and ψ is normalisable.
          </Takeaway>

          <Trap
            claim="A stationary state is one where the particle is not moving."
            truth="It is one where no measured probability changes in time. The particle in it still has kinetic energy and a spread of momenta."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Is Ψ = ψ1 exp(−iE1t/ħ) + ψ2 exp(−iE2t/ħ), with E1 ≠ E2, a stationary state?"
          answer="No. It solves the time-dependent equation, but it is not of the form ψ(x) times one phase. Its density contains a cross term that oscillates at (E2 − E1)/ħ, as part 03 shows."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-infinite-well') && (
      <Part
        id="part-infinite-well"
        index={2}
        eyebrow="The infinite well"
        title="A particle in a box"
        lede="Why can a trapped particle take only certain energies? Walls that cannot be crossed force ψ to zero at both ends, and only some wavelengths fit between them."
      >
        <Split>
        <div>
        <Prose>
          <p>
            The infinite square well has V = 0 for 0 &lt; x &lt; L and V = ∞
            outside. The particle cannot be outside, so ψ = 0 there, and by
            continuity ψ(0) = ψ(L) = 0.
          </p>
          <p>
            Inside, ψ solves the V = 0 equation of part 01, so
            ψ = A sin(kx) + B cos(kx). ψ(0) = 0 removes the cosine. ψ(L) = 0
            needs sin(kL) = 0, so kL = nπ for n = 1, 2, 3 and so on. This is
            the same boundary value problem as the string fixed at both
            ends. The energies are
          </p>
          <MathText value="E_n = \frac{n^2 \pi^2 \hbar^2}{2 m L^2}, \qquad \psi_n(x) = \sqrt{\frac{2}{L}}\,\sin\!\left(\frac{n\pi x}{L}\right)" display />
          <p>
            The energies are quantised: only these values are allowed. They
            grow as n², so the gaps widen as you go up. They fall as 1/L²:
            a wider box has lower, closer levels. ψn has n − 1 nodes, points
            inside the box where it is zero.
          </p>
          <p>
            The lowest energy E1 is not zero. n = 0 would make ψ zero
            everywhere, which is no particle at all. This smallest possible
            energy is the zero-point energy.
          </p>
          <p>
            The states are orthonormal: ∫ψmψn dx is 1 when m = n and 0
            otherwise. In bra-ket form, ⟨ψm|ψn⟩ = δmn. They are also complete:
            any allowed ψ in the box is a sum of them, which is the Fourier
            sine series the <LessonLink id="wave_equation" /> lesson built.
          </p>
          <p>
            In Fig. 2, move the width slider from 1 nm to 2 nm and watch every
            energy drop to a quarter while E2/E1 stays at 4. Predict the ground
            energy at 2 nm before you read it off.
          </p>
        </Prose>

        <Worked
          title="An electron in a 1 nm box"
          question="Find the three lowest energies of an electron in an infinite well 1 nm wide, the energy of the photon emitted when it drops from n = 2 to n = 1, and that photon's wavelength."
          steps={[
            { do: 'E1 = π² × 0.0381 / 1² = 0.376 eV.', why: 'En = n²π²(ħ²/2m)/L² with ħ²/2m = 0.0381 eV·nm².' },
            { do: 'E2 = 4 E1 = 1.504 eV and E3 = 9 E1 = 3.384 eV.', why: 'En grows as n².' },
            { do: 'E2 − E1 = 1.128 eV.', why: 'The photon carries the difference.' },
            { do: 'λ = 1239.8 / 1.128 = 1099 nm.', why: 'λ = hc/ΔE, with hc = 1239.8 eV·nm.' },
          ]}
          answer={<p>0.376, 1.504 and 3.384 eV. The 2 to 1 drop emits 1.128 eV, at 1099 nm in the near infrared. A 5 nm box gives E1 = 0.0150 eV, below the thermal energy 0.026 eV at room temperature.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="well"
            label="Energies and states of an infinite well"
            caption="Each dashed line is an allowed energy En for an electron, labelled in eV on the right, and the curve drawn on it is ψn. The vertical scale follows E4, so the picture keeps its shape while the labels change. Move the width slider: from 1 nm to 2 nm every energy falls by four. E2 is always 4 E1."
          >
            <OpInfiniteWell />
          </Figure>

          <Takeaway>
            Infinite well: En = n²π²ħ²/2mL², ψn = √(2/L) sin(nπx/L). Energies
            grow as n² and fall as 1/L². E1 is never zero.
          </Takeaway>

          <RealWorld title="Quantum dots">
            A semiconductor quantum dot confines electrons to a few
            nanometres, and its colour shifts with its size because the
            confinement energies scale as 1/L². A real dot needs the
            effective mass of the material and adds its band gap, so the box
            gives the trend, not the exact colour. Gate-defined dots are also
            spin qubits; see <LessonLink id="diamond_and_spin_qubits" />.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="In the ground state of a 1 nm box, what is the probability of finding the electron in the middle third, from 1/3 nm to 2/3 nm? A classical particle bouncing at constant speed would give 1/3. What does n = 2 give?"
          answer="Integrating 2 sin²(πx) over the middle third gives 0.609, almost twice the classical 1/3, because ψ1 peaks in the centre. For n = 2 it is 0.196: ψ2 has a node at the centre."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-superposition') && (
      <Part
        id="part-superposition"
        index={3}
        eyebrow="Superposition"
        title="Two energies at once, and motion"
        lede="A stationary state never moves. So where does motion come from? From adding two of them, with different energies."
      >
        <Split>
        <div>
        <Prose>
          <p>
            Because the Schrödinger equation is linear, any sum of solutions
            is a solution. Take the equal superposition of the two lowest
            states of the box:
          </p>
          <MathText value="\Psi(x,t) = \frac{1}{\sqrt 2}\left(\psi_1(x)\,e^{-iE_1 t/\hbar} + \psi_2(x)\,e^{-iE_2 t/\hbar}\right)" display />
          <p>
            Its density is |Ψ|² = ½(ψ1² + ψ2² + 2ψ1ψ2 cos ωt), with
            ω = (E2 − E1)/ħ. The first two terms are constant. The last one,
            the cross term, oscillates. Where ψ1ψ2 is positive (the left
            half of the box) it adds, then half a period later it subtracts.
          </p>
          <p>
            So the density sloshes from one side to the other with period
            T = h/(E2 − E1). The mean position follows it:
          </p>
          <MathText value="\langle x\rangle(t) = \frac{L}{2}\left(1 - \frac{32}{9\pi^2}\cos\omega t\right)" display />
          <p>
            This is the general rule. A state of definite energy shows no
            motion. Anything that moves is a superposition of different
            energies, and it moves at the frequencies of their differences.
          </p>
          <p>
            In Fig. 3, move the time slider across one period and watch the
            density cross from left to right and back. Predict whether the
            triangle marking ⟨x⟩ reaches the walls or stops short before you
            drag it.
          </p>
        </Prose>

        <Worked
          title="How fast it sloshes"
          question="For the superposition of ψ1 and ψ2 in a 1 nm box, find the period and the range of ⟨x⟩."
          steps={[
            { do: 'E2 − E1 = 1.504 − 0.376 = 1.128 eV.', why: 'From part 02.' },
            { do: 'T = h/(E2 − E1) = 4.136 eV·fs / 1.128 eV = 3.67 fs.', why: 'h = 4.136 eV·fs.' },
            { do: '32/(9π²) = 0.360, so ⟨x⟩ = 0.5 (1 − 0.360 cos ωt) nm.', why: 'The formula with L = 1 nm.' },
            { do: '⟨x⟩ runs from 0.5 × 0.640 = 0.320 nm to 0.5 × 1.360 = 0.680 nm.', why: 'cos ωt runs from 1 to −1.' },
          ]}
          answer={<p>The density sloshes once every 3.67 fs, and ⟨x⟩ swings between 0.320 nm and 0.680 nm.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="slosh"
            label="A superposition that sloshes"
            caption="The equal superposition of ψ1 and ψ2 for an electron in a 1 nm box. Move the time slider across one period, 3.67 fs. The density starts piled up on the left, moves to the right at half a period, and returns. The triangle is the mean position ⟨x⟩, which swings between 0.320 nm and 0.680 nm."
          >
            <OpSlosh />
          </Figure>

          <Takeaway>
            A superposition of energies E1 and E2 moves with period
            h/(E2 − E1). A single energy does not move.
          </Takeaway>

          <Trap
            claim="The electron in this superposition has energy (E1 + E2)/2."
            truth="Its average energy is (E1 + E2)/2, but a measurement of energy gives E1 or E2, each with probability ½. No measurement returns the average."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="If the box is widened to 2 nm, what happens to the sloshing period?"
          answer="Every energy falls by four, so E2 − E1 falls by four and the period grows by four, from 3.67 fs to 14.7 fs."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-finite-well') && (
      <Part
        id="part-finite-well"
        index={4}
        eyebrow="The finite well"
        title="Walls you could climb with enough energy"
        lede="A real wall has a finite height. How many states can a well of finite depth trap? The matching conditions decide, and the answer is always a finite number."
      >
        <Split>
        <div>
        <Prose>
          <p>
            Let V = −V0 for |x| &lt; a and V = 0 outside: a well of depth V0
            and width 2a. A bound state has an energy between the bottom of
            the well and the top. In this lesson we measure E from the
            bottom, so a bound state has 0 &lt; E &lt; V0.
          </p>
          <p>
            Inside, the kinetic energy is E, so ψ is a cosine or a sine with
            wavenumber k = √(2mE)/ħ. Outside, the energy is below V, so the
            equation is ψ&apos;&apos; = κ²ψ with κ = √(2m(V0 − E))/ħ. Its
            normalisable solution is e<sup>−κ|x|</sup>, a decaying tail.
          </p>
          <p>
            The well is symmetric, so the states are even (cosines inside)
            or odd (sines inside). Matching ψ and ψ&apos; at x = a gives one
            equation for each kind. With z = ka and z0 = (a/ħ)√(2mV0):
          </p>
          <MathText value="\text{even: } \tan z = \sqrt{(z_0/z)^2 - 1}, \qquad \text{odd: } -\cot z = \sqrt{(z_0/z)^2 - 1}" display />
          <p>
            These are transcendental equations: they have no algebraic
            solution, so we solve them numerically or graphically. Each
            crossing of the curves in Fig. 4 is one bound state.
          </p>
          <p>
            A new branch begins every π/2, and the right-hand curve ends at
            z = z0. So the number of bound states is z0 divided by π/2,
            rounded up. The first branch always crosses, so every
            one-dimensional well, however shallow, holds at least one bound
            state.
          </p>
          <p>
            In Fig. 4, predict how many bound states a 2 eV well holds, then
            move the depth slider there and count the crossings. Notice that
            even at the shallowest 0.1 eV one crossing remains.
          </p>
        </Prose>

        <Worked
          title="Counting states in a 1 eV well"
          question="An electron is in a well 1 eV deep and 1 nm wide. Find z0, the number of bound states, and their energies."
          steps={[
            { do: 'a = 0.5 nm, so z0 = a√(V0/(ħ²/2m)) = 0.5 × √(1/0.0381) = 2.56.', why: 'z0 = (a/ħ)√(2mV0).' },
            { do: '2.56 / (π/2) = 1.63, rounded up is 2.', why: 'One state per π/2 begun.' },
            { do: 'The crossings are at z = 1.12 and z = 2.15; E = (ħ²/2m)(z/a)².', why: 'Solve both equations numerically.' },
            { do: 'E1 = 0.191 eV and E2 = 0.703 eV above the bottom.', why: 'Both are below V0 = 1 eV.' },
          ]}
          answer={<p>Two bound states, at 0.191 eV and 0.703 eV. The infinite well of the same width has 0.376 eV and 1.504 eV; part 05 explains why the finite well&apos;s are lower.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="graphical"
            label="Bound states as crossings"
            caption="The well is 1 nm wide and holds an electron. Solid accent branches are tan z (even states); dashed branches are −cot z (odd states). The grey curve is √((z0/z)² − 1), which reaches zero at z0, marked on the axis. Each marked dot is a bound state. Move the depth slider: at 1 eV there are 2, at 2 eV 3, at 10 eV 6, and at 0.1 eV still 1."
          >
            <OpGraphical />
          </Figure>

          <Takeaway>
            Finite well: z0 = (a/ħ)√(2mV0). It holds z0/(π/2) states, rounded
            up, found where tan z or −cot z meets √((z0/z)² − 1). There is
            always at least one.
          </Takeaway>

          <Trap
            claim="A shallow enough well holds no bound state."
            truth="In one dimension every attractive well holds at least one. A 0.1 eV, 1 nm well still binds an electron, at 0.064 eV. (In three dimensions this is no longer true.)"
          />
        </Rail>
        </Split>

        <SelfCheck
          question="How deep must a 1 nm well be to hold a third bound state for an electron?"
          answer="z0 must pass π, so √(V0/0.0381) × 0.5 > π, which gives V0 > 0.0381 × (2π)² = 1.50 eV."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-penetration') && (
      <Part
        id="part-penetration"
        index={5}
        eyebrow="Into the walls"
        title="Found where it could not stand"
        lede="Can a particle be found where its energy forbids? A bound state reaches into the walls, into a region a classical particle with that energy could never enter."
      >
        <Split>
        <div>
        <Prose>
          <p>
            Classically, a particle with energy E below the top of the wall
            turns around at the wall. Its kinetic energy would be negative
            beyond it. This region is called classically forbidden.
          </p>
          <p>
            The quantum state does not stop. Outside the well it falls as
            e<sup>−κ|x|</sup>, so its probability density falls as
            e<sup>−2κ|x|</sup>. The decay length 1/κ says how far it reaches:
            about the distance over which ψ falls by a factor e.
          </p>
          <p>
            States near the top of the well have small V0 − E, so small κ
            and long tails. Deep states barely leak.
          </p>
          <p>
            The leak explains why the finite well&apos;s energies are lower
            than the infinite well&apos;s of the same width. The state is
            spread over more than 2a, like a wider box, and a wider box has
            lower energies. As V0 grows the tails shrink and the energies
            rise towards the infinite-well values.
          </p>
          <p>
            In Fig. 5, keep the depth at 1 eV and step the state from 1 to 2.
            Predict which one leaks more before you switch; the Outside readout
            climbs from 5.8% to 29.3% as the state nears the top of the well.
          </p>
        </Prose>

        <Worked
          title="How far the ground state leaks"
          question="For the ground state of the 1 eV, 1 nm well (E = 0.191 eV), find κ and the decay length."
          steps={[
            { do: 'V0 − E = 1 − 0.191 = 0.809 eV.', why: 'How far the energy is below the top.' },
            { do: 'κ = √(0.809 / 0.0381) = 4.61 per nm.', why: 'κ = √(2m(V0 − E))/ħ.' },
            { do: '1/κ = 0.217 nm.', why: 'The decay length.' },
            { do: 'The second state, at 0.703 eV, has κ = 2.79 per nm and 1/κ = 0.358 nm.', why: 'Closer to the top, so a longer tail.' },
          ]}
          answer={<p>The ground state reaches about 0.22 nm into each wall, and 5.8% of its probability is outside the well. The second state reaches 0.36 nm, with 29.3% outside.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="finite"
            label="A bound state with its tails"
            caption="The shaded band is a well 1 nm wide; the dashed lines are its walls. The curve is the chosen bound state, normalised. Outside the walls it decays instead of stopping. The readout compares its energy with the infinite well of the same width and gives the probability of finding the electron outside. At 1 eV the ground state is 5.8% outside; the second state, nearer the top, 29.3%."
          >
            <OpFiniteStates />
          </Figure>

          <Takeaway>
            Outside a well ψ decays as exp(−κ|x|), κ = √(2m(V0 − E))/ħ. The
            leak lowers the energies below the infinite well&apos;s.
          </Takeaway>

          <Trap
            claim="The electron is sometimes found inside the wall with negative kinetic energy."
            truth="Energy is defined for the state, not at each point. Locating the electron in the wall precisely enough disturbs it with an energy of order ħ²κ²/2m, which is at least V0 − E."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="You make the 1 nm well ten times deeper, 10 eV. Does the ground state leak more or less, and is its energy closer to the infinite well's 0.376 eV?"
          answer="Less: V0 − E is larger, so κ is larger and the tail shorter, and only 0.3% is outside. Its energy, 0.298 eV, is closer to 0.376 eV."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-step') && (
      <Part
        id="part-step"
        index={6}
        eyebrow="The step"
        title="Bouncing off a step it could climb"
        lede="Can a particle bounce off a step it has more than enough energy to climb? In quantum mechanics it can, and the wave numbers on the two sides say how often."
      >
        <Split>
        <div>
        <Prose>
          <p>
            Now let the particle come in from the left and meet a step: V = 0
            for x &lt; 0 and V = V0 for x &gt; 0. These are scattering states.
            They are not normalisable, so we describe a steady beam instead
            of one particle.
          </p>
          <p>
            The probability current j says how much probability flows past a
            point per second:
          </p>
          <MathText value="j = \frac{\hbar}{m}\,\mathrm{Im}\!\left(\psi^*\,\psi'\right)" display />
          <p>
            For a plane wave A e<sup>ikx</sup> it is ħk|A|²/m: the density
            |A|² times the speed ħk/m.
          </p>
          <p>
            With E &gt; V0, the wave on the left is incident plus reflected,
            e<sup>ik1x</sup> + B e<sup>−ik1x</sup>, and on the right only
            transmitted, C e<sup>ik2x</sup>. k1 = √(2mE)/ħ and
            k2 = √(2m(E − V0))/ħ. Matching ψ and ψ&apos; at 0 gives B and C.
            The reflection and transmission probabilities are the ratios of
            currents:
          </p>
          <MathText value="R = \left(\frac{k_1 - k_2}{k_1 + k_2}\right)^2, \qquad T = \frac{4 k_1 k_2}{(k_1 + k_2)^2}, \qquad R + T = 1" display />
          <p>
            T is not |C|². The transmitted wave moves at a different speed,
            so its current carries the factor k2/k1. If E &lt; V0, k2 is
            imaginary, the wave decays into the step as in part 05, and
            R = 1: everything comes back.
          </p>
          <p>
            In Fig. 6, drag the E/V0 slider down toward 1 and watch R climb:
            0.029 at 2, 0.146 at 1.25, and 1 below 1. Predict whether any of
            the beam gets through when E is only just above V0.
          </p>
        </Prose>

        <Worked
          title="A step half the energy"
          question="An electron with E = 2 eV meets a step of V0 = 1 eV. Find R and T."
          steps={[
            { do: 'k1 ∝ √2 and k2 ∝ √1, so k2/k1 = 0.707.', why: 'k is √(2m(E − V))/ħ; the constants cancel in the ratios.' },
            { do: 'R = ((1 − 0.707)/(1 + 0.707))² = (0.293/1.707)² = 0.029.', why: 'The step formula, divided through by k1.' },
            { do: 'T = 4 × 0.707 / 1.707² = 0.971.', why: 'And R + T = 1.' },
          ]}
          answer={<p>2.9% of the electrons reflect from a step they have twice the energy to climb.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="step"
            label="Reflection and transmission at a step"
            caption="The horizontal axis is the energy E in units of the step height V0. Below 1, R = 1. Above 1, part of the beam is still reflected, falling fast at first: R = 0.146 at E = 1.25 V0 and 0.029 at 2 V0. R and T always add to 1."
          >
            <OpStep />
          </Figure>

          <Takeaway>
            j = (ħ/m) Im(ψ*ψ&apos;). At a step, R = ((k1 − k2)/(k1 + k2))² and
            R + T = 1. Some reflection happens even when E &gt; V0.
          </Takeaway>

          <Trap
            claim="T is the squared size of the transmitted amplitude."
            truth="T is the ratio of currents, (k2/k1)|C|². The transmitted wave has a different speed, so |C|² alone does not count the particles."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Does R depend on whether the particle meets a step up (V0 > 0) or a step down (V0 < 0) of the same size, at the same kinetic-energy ratio?"
          answer="No. R = ((k1 − k2)/(k1 + k2))² is unchanged when k1 and k2 swap, so a particle reflects off a drop as readily as off a rise. Classically it never reflects off a drop."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-tunnelling') && (
      <Part
        id="part-tunnelling"
        index={7}
        eyebrow="Tunnelling"
        title="Through a wall that cannot be climbed"
        lede="Can a particle cross a barrier it cannot climb over? Some of it gets through, and the fraction falls exponentially with the barrier's width."
      >
        <Split>
        <div>
        <Prose>
          <p>
            A rectangular barrier has V = V0 for 0 &lt; x &lt; w and 0 on both
            sides. Take E &lt; V0. Inside, ψ is a mix of e<sup>κx</sup> and
            e<sup>−κx</sup>, with κ = √(2m(V0 − E))/ħ. On the far side there
            is a transmitted wave. Matching at both edges gives the exact
            transmission:
          </p>
          <MathText value="T = \left[\,1 + \frac{V_0^2\,\sinh^2(\kappa w)}{4E\,(V_0 - E)}\right]^{-1}" display />
          <p>
            This is tunnelling: a particle crossing a region it does not have
            the energy to enter.
          </p>
          <p>
            For a thick barrier, κw much larger than 1, sinh(κw) is about
            e<sup>κw</sup>/2, and T simplifies:
          </p>
          <MathText value="T \;\approx\; 16\,\frac{E}{V_0}\left(1 - \frac{E}{V_0}\right) e^{-2\kappa w}" display />
          <p>
            The exponential dominates. Each extra 1/κ of width divides T by
            e² ≈ 7.4. A heavier particle has a larger κ, so tunnelling is an
            electron effect far more than an atom effect.
          </p>
          <p>
            Above the top, E &gt; V0, sinh becomes sin, and T is below 1
            except where the wave fits the barrier a whole number of half
            wavelengths. There the barrier is transparent.
          </p>
          <p>
            In Fig. 7, widen the barrier from 0.5 nm to 1 nm and watch T fall
            from 0.0235 to 1.42 × 10⁻⁴, a factor of 166 for one doubling.
            Predict the drop before you read it, then raise E above 2 eV and
            see that T still stays below 1.
          </p>
        </Prose>

        <Worked
          title="Tunnelling through 0.5 nm"
          question="An electron with E = 1 eV meets a barrier V0 = 2 eV high and 0.5 nm wide. Find κ, T exactly and in the thick-barrier form, then T for w = 1 nm."
          steps={[
            { do: 'κ = √((2 − 1)/0.0381) = 5.12 per nm, so κw = 2.56.', why: 'κ = √(2m(V0 − E))/ħ.' },
            { do: 'sinh(2.56) = 6.44, so T = 1/(1 + 4 × 41.5/4) = 0.0235.', why: 'V0²/(4E(V0 − E)) = 4/4 = 1.' },
            { do: 'Thick form: 16 × 0.5 × 0.5 × exp(−5.12) = 4 × 0.00596 = 0.0238.', why: 'Only 1.2% high, already at κw = 2.56.' },
            { do: 'At w = 1 nm: T = 1.42 × 10⁻⁴, 166 times smaller.', why: 'exp(−2κ × 0.5 nm) = exp(−5.12) = 1/168.' },
          ]}
          answer={<p>2.4% of the electrons tunnel through 0.5 nm; doubling the width leaves 0.014%. At w = 0.25 nm the thick form overestimates, 0.309 against the exact 0.266.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="barrier"
            label="A wave meeting a barrier"
            caption="An electron meets a barrier 2 eV high (grey band). The curve is |ψ|², with the incident wave scaled to 1. On the left, incident and reflected waves interfere into ripples. Inside, |ψ|² falls off. On the right the flat level is T. At E = 1 eV and w = 0.5 nm, T = 0.0235; at w = 1 nm, 1.42 × 10⁻⁴. Above the top, at E = 3 eV, T is 0.909, not 1."
          >
            <OpBarrier />
          </Figure>

          <Takeaway>
            Below the top, T ≈ 16(E/V0)(1 − E/V0) exp(−2κw) for a thick
            barrier. Each extra width 1/κ divides T by about 7.4.
          </Takeaway>

          <RealWorld title="Microscopes, junctions and nuclei">
            A scanning tunnelling microscope holds a tip a few tenths of a
            nanometre above a surface. With a 4 eV barrier, κ = 10.2 per nm,
            so moving 0.1 nm closer raises the current 7.8 times: this is
            why it resolves single atoms. In a Josephson junction, the heart
            of the transmon in <LessonLink id="superconducting_chip" />,
            electron pairs tunnel through about a nanometre of oxide. Alpha
            decay is an alpha particle tunnelling out of a nucleus.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="At the same 1 eV, would a proton tunnel through the same 0.5 nm barrier more or less easily, and roughly how much?"
          answer="Far less. κ grows as √m and a proton is 1836 times heavier, so κ is 43 times larger: κw is about 110 and T is around e⁻²²⁰, effectively zero."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-numerical') && (
      <Part
        id="part-numerical"
        index={8}
        eyebrow="On a grid"
        title="Any potential, solved by a computer"
        lede="Most potentials have no closed-form answer, so how do you solve one? Replace the derivative by a difference, and the equation becomes a matrix whose eigenvalues are the energies."
      >
        <Split>
        <div>
        <Prose>
          <p>
            Put N points on the region, spaced h apart, with ψ = 0 just beyond
            each end. Write ψi for ψ at point i. The second derivative is
            close to a difference of neighbours:
          </p>
          <MathText value="\psi''(x_i) \;\approx\; \frac{\psi_{i+1} - 2\psi_i + \psi_{i-1}}{h^2}" display />
          <p>
            Put this into the time-independent equation and it becomes N
            linear equations, one per point: Hψ = Eψ with H an N × N matrix.
            Its diagonal is 2(ħ²/2m)/h² + V(xi), and its two neighbouring
            diagonals are −(ħ²/2m)/h². Every other entry is zero.
          </p>
          <p>
            The eigenvalues of this matrix approximate the energies, and its
            eigenvectors are ψ sampled at the points. This is the same
            eigenvalue problem as in <LessonLink id="matrices_and_operators" />,
            only larger. The error falls as h²: halve the spacing and it
            falls about four times.
          </p>
          <p>
            The method needs nothing special about V. To solve the finite
            well, put it inside a larger box and give each point its own V.
            States below the top of the well come out as the bound states.
            States above it are standing waves of the larger box, not of the
            well, and must be discarded.
          </p>
          <p>
            The lab in this lesson solves every well this way, and prints the
            exact energies beside it so you can see the agreement.
          </p>
          <p>
            In Fig. 8, click through the grid-point chips from N = 10 to
            N = 100 and watch the dots close on the exact curve as the error
            falls from 0.68% to 0.008%. Predict how much the error shrinks each
            time you double N before you step from 10 to 20.
          </p>
        </Prose>

        <Worked
          title="Ten grid points"
          question="On a grid of N = 10 points across a 1 nm box, the grid energies are exactly (2C/h²)(1 − cos(nπh/L)), with C = ħ²/2m and h = L/11. Find the grid E1 and its error."
          steps={[
            { do: 'h = 1/11 = 0.0909 nm, so 2C/h² = 2 × 0.0381 × 121 = 9.22 eV.', why: 'The diagonal scale of the matrix.' },
            { do: '1 − cos(π/11) = 1 − 0.9595 = 0.0405.', why: 'n = 1.' },
            { do: 'E1 on the grid = 9.22 × 0.0405 = 0.3735 eV.', why: 'Against the exact 0.3760 eV.' },
            { do: 'Error = −0.68%. At N = 20, h is about half and the error is −0.19%.', why: 'The error falls as h².' },
          ]}
          answer={<p>Ten points already give the ground energy to 0.7%. The grid underestimates because the difference formula is too small for the sharp curvature of a coarse sine.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="grid"
            label="The box solved on a grid"
            caption="The line is the exact ground state of a 1 nm box. The dots are the lowest eigenvector of the grid matrix with N points. The readout compares the grid energy with the exact 0.376 eV: off by 0.68% at N = 10, 0.19% at N = 20 and 0.008% at N = 100."
          >
            <OpGrid />
          </Figure>

          <Takeaway>
            Replace ψ&apos;&apos; by (ψi+1 − 2ψi + ψi−1)/h², and the equation is a
            matrix eigenvalue problem. Its eigenvalues are the energies, with
            an error that falls as h².
          </Takeaway>

          <Trap
            claim="Every eigenvalue of the grid matrix is a bound state of the well."
            truth="Only those below the top of the well. Above it, the states are standing waves of the computing box, and they move when you change the box size."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="The 1 eV, 1 nm finite well is solved on a box from −2 nm to 2 nm with 400 points. The three lowest eigenvalues, measured from the bottom of the well, are 0.191, 0.705 and 1.111 eV. Which are bound states?"
          answer="The first two, which match the exact 0.191 and 0.703 eV. The third is above V0 = 1 eV: it is a state of the 4 nm computing box, not of the well."
        />
      </Part>
      )}

      {/* 09 */}
      {show('part-recap') && (
      <Part
        id="part-recap"
        index={9}
        eyebrow="The chapter on one page"
        title="Every claim, and what it rests on"
        lede="Eight claims, each next to the rule or the figure that supports it."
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
            Confinement quantises energy, walls of finite height let the state
            leak, barriers let it through with a probability that falls
            exponentially with width, and a grid solves whatever has no
            formula.
          </Takeaway>

          <SelfCheck
            question="An electron in a 2 nm infinite well: what is E1, and what is the period of the ψ1 plus ψ2 superposition?"
            answer="E1 = 0.376 / 4 = 0.0940 eV. E2 − E1 = 3 × 0.0940 = 0.282 eV, so the period is 4.136 / 0.282 = 14.7 fs."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below solves an infinite or finite well of any width and depth on a grid beside the exact answer, and sends an electron at a barrier of your choosing. Next in the course is <LessonLink id="quantum_harmonic_oscillator" />, a potential that rises without limit but smoothly, whose evenly spaced levels describe every resonator and the transmon.</>}
        settled={[
          'Separate the Schrödinger equation and recognise a stationary state.',
          'Apply the conditions on ψ at walls and jumps.',
          'Compute infinite-well energies and states, and the motion of a superposition.',
          'Count finite-well bound states and their decay lengths.',
          'Compute R and T at a step and through a barrier.',
          'Solve a potential on a grid and judge the error.',
        ]}
        deferred={[
          {
            k: 'Smooth potentials',
            v: <>The <LessonLink id="quantum_harmonic_oscillator" /> lesson solves V = ½mω²x² exactly, with ladder operators instead of matching at walls.</>,
          },
          {
            k: 'Junctions in qubits',
            v: <>Tunnelling through a Josephson junction sets the energy scale EJ of a transmon; see <LessonLink id="superconducting_chip" />.</>,
          },
          {
            k: 'Further reading',
            v: 'D. J. Griffiths, Introduction to Quantum Mechanics, 3rd ed., Sections 2.1 and 2.2 (stationary states, the infinite well), 2.5 and 2.6 (the delta function and finite square wells) and Problems 2.33 to 2.35 (the barrier and the step). R. Shankar, Principles of Quantum Mechanics, 2nd ed., Sections 5.1 to 5.4 (simple problems in one dimension).',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

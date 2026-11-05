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
import HoPotential from './figures/HoPotential.jsx'
import HoMatrices from './figures/HoMatrices.jsx'
import HoLadder from './figures/HoLadder.jsx'
import HoWavefunctions from './figures/HoWavefunctions.jsx'
import HoClassicalLimit from './figures/HoClassicalLimit.jsx'
import HoCoherent from './figures/HoCoherent.jsx'
import HoAnharmonic from './figures/HoAnharmonic.jsx'
import './chapters.css'

/**
 * The Quantum Harmonic Oscillator, QTM 02 Principles of Quantum Mechanics
 * (AICTE syllabus: 1D potential problems; the oscillator with ladder
 * operators, per AICTE_CURRICULUM_PLAN.md).
 *
 * Follows Griffiths, Introduction to Quantum Mechanics 3e, Section 2.3
 * (2.3.1 the algebraic method, 2.3.2 the analytic method) and Shankar,
 * Principles of Quantum Mechanics 2e, the harmonic oscillator chapter.
 * Units: ξ = x/x0 with x0 = √(ħ/mω), p in units of ħ/x0, E in units of ħω.
 *
 * Eight parts on four pages:
 *
 *  - 01 near any minimum, a potential is a parabola.
 *  - 02 the ladder operators a and a†, and [a, a†] = 1.
 *  - 03 the spectrum: E_n = (n + ½)ħω, and a†|n⟩ = √(n + 1)|n + 1⟩.
 *  - 04 wavefunctions, nodes, and the forbidden region.
 *  - 05 uncertainty, and the classical limit at large n.
 *  - 06 coherent states.
 *  - 07 in hardware: resonators, ion traps, the transmon.
 *  - 08 the chapter on one page.
 *
 * Every number comes from lib/qm/harmonicOscillator.js; the chapter test
 * pins the worked examples against it.
 */

const FIGURES = ['potential', 'matrices', 'ladder', 'wavefunctions', 'classical', 'coherent', 'anharmonic']

const RECORD = [
  { k: 'Assumes', v: <>The <LessonLink id="matrices_and_operators" /> and <LessonLink id="differential_equations" /> lessons, and from this course <LessonLink id="postulates_and_dirac" /> (kets, operators, commutators) and <LessonLink id="one_dimensional_potentials" /> (the Schrödinger equation in one dimension).</> },
  { k: 'Figures', v: '7, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'Near a minimum, any smooth potential is a parabola, so small motions are a harmonic oscillator with ω = √(k/m).', rests: 'The Taylor series: the slope is zero at the minimum. 1 − cos φ is within 2.1% of φ²/2 at 0.5 rad (Fig. 1).' },
  { claim: 'a = (ξ + ip)/√2 and a† = (ξ − ip)/√2 obey [a, a†] = 1, and H = ħω(a†a + ½).', rests: '[ξ, p] = i. A finite matrix cannot obey [a, a†] = 1, because a commutator has trace 0 (Fig. 2).' },
  { claim: 'The levels are Eₙ = (n + ½)ħω, evenly spaced, with a zero-point energy ½ħω. a†|n⟩ = √(n + 1)|n + 1⟩ and a|n⟩ = √n|n − 1⟩.', rests: 'N a† = a†(N + 1), and ‖a|n⟩‖² = n cannot be negative, so the ladder stops at a|0⟩ = 0 (Fig. 3).' },
  { claim: 'ψ0 is a Gaussian, exp(−ξ²/2) up to a constant. ψₙ has n nodes, and a chance of being beyond the classical turning points.', rests: 'a|0⟩ = 0 written as (ξ + d/dξ)ψ0 = 0. The chance is 0.157 for n = 0 and 0.112 for n = 1 (Fig. 4).' },
  { claim: 'In |n⟩, Δx Δp = (n + ½)ħ. The ground state has the least uncertainty allowed. At large n, |ψₙ|² averages to the classical density.', rests: 'ξ = (a + a†)/√2 gives ⟨ξ²⟩ = n + ½ (Fig. 5).' },
  { claim: 'A coherent state |α⟩ is an eigenstate of a. Its photon numbers are Poisson with mean |α|², and its centre goes round like a classical oscillator.', rests: 'α(t) = α exp(−iωt). For |α| = 2, mean 4 and p(0) = 0.018 (Fig. 6).' },
  { claim: 'Resonators and trapped ions are oscillators. A transmon is an anharmonic one, and that is what makes it a qubit.', rests: 'A 5 GHz resonator holds 6.2 × 10⁻⁶ thermal photons at 20 mK. With α = −250 MHz, f12 = 4.75 GHz, not 5 (Fig. 7).' },
]

export default function HarmonicOscillatorChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('quantum_harmonic_oscillator', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="quantum_harmonic_oscillator"
        title="The Quantum Harmonic Oscillator"
        lede="Almost every physical system, pushed a little away from where it rests, oscillates. In quantum mechanics that oscillator has evenly spaced energy levels, a lowest energy that is not zero, and two operators that climb and descend its ladder. It is the model behind every microwave resonator, every trapped ion's motion and, with one change, the transmon qubit."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Explain why small motions near any minimum are a harmonic oscillator.</li>
            <li>Define the ladder operators and derive [a, a†] = 1 and H = ħω(a†a + ½).</li>
            <li>Find the energy levels and the action of a and a† on a number state.</li>
            <li>Write the ground state wavefunction and describe the excited ones.</li>
            <li>Compute ⟨x²⟩ and ⟨p²⟩ in a number state, and the uncertainty product.</li>
            <li>Describe a coherent state and its Poisson photon numbers.</li>
            <li>Say why a resonator must be cold and why a transmon must be anharmonic.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-near-a-minimum') && (
      <Part
        id="part-near-a-minimum"
        index={1}
        eyebrow="Why oscillators"
        title="Near any minimum, a potential is a parabola"
        lede="Why does one potential describe a pendulum, a chemical bond and a microwave circuit alike? Because near its lowest point, every potential looks the same."
      >
        <Split>
        <Prose>
          <p>
            Take a particle of mass m in a potential V(x) with a minimum at
            x = 0. Expand V in a Taylor series around the minimum:
          </p>
          <MathText value="V(x) = V(0) + V'(0)\,x + \tfrac{1}{2}V''(0)\,x^2 + \tfrac{1}{6}V'''(0)\,x^3 + \cdots" display />
          <p>
            The constant V(0) only shifts every energy by the same amount, so
            we drop it. The slope V&apos;(0) is zero, because x = 0 is a
            minimum. For small x the next terms are tiny compared with the
            x² term, so what is left is a parabola:
          </p>
          <MathText value="V(x) \approx \tfrac{1}{2}k\,x^2, \qquad k = V''(0)" display />
          <p>
            k is the spring constant: the curvature of the potential at its
            bottom. Classically the particle obeys x&apos;&apos; = −(k/m)x,
            the free oscillator of the <LessonLink id="differential_equations" />{' '}
            lesson, with angular frequency ω = √(k/m).
          </p>
          <p>
            In quantum mechanics the same system has the Hamiltonian, the
            operator for the total energy:
          </p>
          <MathText value="H = \frac{p^2}{2m} + \frac{1}{2}m\omega^2 x^2" display />
          <p>
            Here x and p are the position and momentum operators. The rest of
            this lesson solves this one Hamiltonian.
          </p>
          <p>
            Fig. 1 draws 1 − cos φ, a pendulum&apos;s potential, against its
            Taylor parabola. Before you move the φ slider out from the bottom,
            predict whether the parabola will run above or below the true curve.
            The readout shows it climbing from 2.1% too high at 0.5 rad to 8.8%
            at 1 rad, and by 3 rad the two have nothing in common.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="potential"
            label="A potential and its parabola"
            caption="The solid curve is 1 − cos φ, the shape of a pendulum's potential and of a transmon's Josephson energy. The dashed curve is its Taylor parabola φ²/2. Move the φ slider. Near the bottom the two agree: at 0.5 rad the parabola is 2.1% too high. At 1 rad it is 8.8% too high, and at 3 rad the two have nothing in common."
          >
            <HoPotential />
          </Figure>

          <Takeaway>
            Near a minimum, V ≈ ½kx² with k = V&apos;&apos;(0). Small motions are a
            harmonic oscillator with ω = √(k/m) and H = p²/2m + ½mω²x².
          </Takeaway>

          <Trap
            claim="Real systems are only roughly harmonic, so the oscillator is a toy."
            truth="The leftover terms are small corrections that can be added on top (perturbation theory, two lessons on). And the small deviation is sometimes the most useful part: part 07 shows it is what turns a transmon into a qubit."
          />
        </Rail>
        </Split>

        <Worked
          title="The parabola inside 1 − cos φ"
          question="A potential is V(φ) = E(1 − cos φ), where E is a fixed energy. Find its spring constant at φ = 0, and how far the parabola is from the true potential at φ = 0.5 and φ = 1."
          steps={[
            { do: 'V\'(φ) = E sin φ and V\'\'(φ) = E cos φ, so k = V\'\'(0) = E.', why: 'The spring constant is the curvature at the minimum.' },
            { do: 'The parabola is Eφ²/2: 0.125E at φ = 0.5, against 1 − cos 0.5 = 0.1224, so E × 0.1224.', why: 'Evaluate both.' },
            { do: '0.125/0.1224 − 1 = 0.021, about 2.1%.', why: 'The relative gap.' },
            { do: 'At φ = 1: 0.5 against 0.4597, a gap of 8.8%.', why: 'The next Taylor term is −Eφ⁴/24, which grows fast.' },
          ]}
          answer={<p>k = E. The parabola is within about 2% at half a radian and 9% at one radian. Small swings are harmonic; large ones are not.</p>}
        />

        <SelfCheck
          question="A particle of mass m = 1.5 sits in V(x) = 3x² + x³ (in consistent units). What is ω for small oscillations around x = 0?"
          answer="V''(x) = 6 + 6x, so k = V''(0) = 6. Then ω = √(k/m) = √(6/1.5) = √4 = 2. The x³ term matters only for larger swings."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-ladder-operators') && (
      <Part
        id="part-ladder-operators"
        index={2}
        eyebrow="Ladder operators"
        title="Factor the Hamiltonian into two operators"
        lede="Can you find every energy of this Hamiltonian without ever solving a differential equation? Dirac's method writes H as a product of two simpler operators and does exactly that, with algebra alone."
      >
        <Split>
        <Prose>
          <p>
            First choose units that remove the constants. The oscillator
            length is x<sub>0</sub> = √(ħ/mω). Measure position as
            ξ = x/x<sub>0</sub>, momentum in units of ħ/x<sub>0</sub>, and
            energy in units of ħω. Then
          </p>
          <MathText value="H = \frac{\hbar\omega}{2}\left(p^2 + \xi^2\right), \qquad [\xi, p] = i" display />
          <p>
            The commutator [ξ, p] = ξp − pξ = i is the canonical commutation
            relation [x, p] = iħ in these units. It is the only fact about x
            and p this part uses.
          </p>
          <p>
            For numbers, p² + ξ² factors as (ξ + ip)(ξ − ip). For operators
            the factors do not commute, so try it and see what is left over.
            Define the lowering operator a and the raising operator a†:
          </p>
          <MathText value="a = \frac{\xi + ip}{\sqrt{2}}, \qquad a^\dagger = \frac{\xi - ip}{\sqrt{2}}" display />
          <p>
            a† is the adjoint of a, not its inverse. Multiplying them out and
            using [ξ, p] = i gives two results, worked below:
          </p>
          <MathText value="[a, a^\dagger] = 1, \qquad H = \hbar\omega\left(a^\dagger a + \tfrac{1}{2}\right)" display />
          <p>
            The operator N = a†a is called the number operator. Finding the
            energies of H is now the same as finding the eigenvalues of N.
          </p>
          <p>
            Fig. 2 writes a, a†a and the commutator as matrices in the first N
            levels. Press the N buttons. Predict what happens to the one wrong
            entry in [a, a†] as you keep more levels, then watch it stay in the
            last slot and never vanish, however large N is.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="matrices"
            label="The ladder operators as matrices"
            caption="a, a†a and aa† − a†a in the basis of the first N levels. a has √1, √2, √3, … just above the diagonal, and a†a is diagonal with 0, 1, 2, …. The commutator is 1 down the diagonal except in the last slot (outlined), where cutting the ladder off leaves −(N − 1). Press a different N: the defect moves to the new last slot and never goes away."
          >
            <HoMatrices />
          </Figure>

          <Takeaway>
            a = (ξ + ip)/√2, a† = (ξ − ip)/√2. They obey [a, a†] = 1, and
            H = ħω(N + ½) with N = a†a.
          </Takeaway>

          <Trap
            claim="A big enough matrix makes [a, a†] = 1 exactly."
            truth="No finite matrix can. The trace of any commutator AB − BA is 0, but the trace of the N × N identity is N. A simulation that keeps N levels is correct only for states that stay well below the top, where the defect sits."
          />
        </Rail>
        </Split>

        <Worked
          title="Deriving [a, a†] = 1 and H"
          question="Using only [ξ, p] = i, compute aa† and a†a, then their difference and their link to H."
          steps={[
            { do: 'aa† = ½(ξ + ip)(ξ − ip) = ½(ξ² + p² − iξp + ipξ).', why: 'Multiply out, keeping the order.' },
            { do: '−iξp + ipξ = −i[ξ, p] = −i × i = 1, so aa† = ½(ξ² + p²) + ½.', why: 'The cross terms are a commutator.' },
            { do: 'In the same way a†a = ½(ξ² + p²) − ½.', why: 'The cross terms come with the opposite sign.' },
            { do: 'aa† − a†a = 1, and ½(ξ² + p²) = a†a + ½.', why: 'Subtract, then rearrange the second line.' },
          ]}
          answer={<p>[a, a†] = 1, and H = ħω(a†a + ½). The ½ is not decoration: it is the zero-point energy of part 03.</p>}
        />

        <SelfCheck
          question="Express ξ and p in terms of a and a†."
          answer="Add and subtract the definitions: a + a† = √2 ξ and a − a† = √2 ip. So ξ = (a + a†)/√2 and p = (a − a†)/(i√2). Part 05 uses the first."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-spectrum') && (
      <Part
        id="part-spectrum"
        index={3}
        eyebrow="The energy levels"
        title="An evenly spaced ladder above zero"
        lede="How far apart are the energy levels, and where does the lowest one sit? The commutator alone settles both."
      >
        <Split>
        <Prose>
          <p>
            Suppose |n⟩ is an eigenstate of N with eigenvalue n, so
            N|n⟩ = n|n⟩. From [a, a†] = 1 it follows that Na† = a†(N + 1).
            Apply both sides to |n⟩:
          </p>
          <MathText value="N\,(a^\dagger|n\rangle) = (n + 1)\,(a^\dagger|n\rangle)" display />
          <p>
            So a†|n⟩ is again an eigenstate of N, one step higher. In the
            same way a|n⟩ is one step lower. This is why a† and a are called
            raising and lowering operators.
          </p>
          <p>
            The ladder cannot go down for ever. The squared length of a|n⟩ is
            ⟨n|a†a|n⟩ = n, and a squared length cannot be negative. The only
            way lowering can stop is a|0⟩ = 0, which forces n = 0, 1, 2, ….
            The energies are therefore
          </p>
          <MathText value="E_n = \hbar\omega\left(n + \tfrac{1}{2}\right), \qquad n = 0, 1, 2, \ldots" display />
          <p>
            Adjacent levels are exactly ħω apart. The lowest, E<sub>0</sub> = ½ħω,
            is the zero-point energy: the oscillator can never be completely
            at rest.
          </p>
          <p>
            The lengths fix the factors. ‖a†|n⟩‖² = ⟨n|aa†|n⟩ = n + 1 and
            ‖a|n⟩‖² = n, so
          </p>
          <MathText value="a^\dagger|n\rangle = \sqrt{n + 1}\,|n + 1\rangle, \qquad a|n\rangle = \sqrt{n}\,|n - 1\rangle" display />
          <p>
            Every level can be built from the ground state:
            |n⟩ = (a†)<sup>n</sup>|0⟩ / √(n!). The states |n⟩ are called
            number states or Fock states.
          </p>
          <p>
            Fig. 3 draws the ladder inside the parabola. Pick a level with the
            buttons: the rising arrow is a†, with factor √(n + 1). Before you
            select |0⟩, predict what the falling arrow a should do there, then
            watch it disappear, because a|0⟩ = 0 and the ladder has nowhere
            lower to go.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="ladder"
            label="The ladder of levels"
            caption="The parabola is the potential, and each horizontal line is a level drawn at its energy (n + ½)ħω and as wide as the classical swing at that energy. Pick a level. The rising arrow is a†, which climbs one rung and multiplies by √(n + 1). The falling arrow is a, which steps down and multiplies by √n. On |0⟩ the falling arrow disappears: a|0⟩ = 0."
          >
            <HoLadder />
          </Figure>

          <Takeaway>
            Eₙ = (n + ½)ħω, evenly spaced by ħω, lowest ½ħω.
            a†|n⟩ = √(n + 1)|n + 1⟩, a|n⟩ = √n|n − 1⟩, a|0⟩ = 0.
          </Takeaway>

          <Trap
            claim="The ground state has zero energy, because nothing is moving."
            truth="E0 = ½ħω. Zero energy would need both x and p to be exactly zero, which the uncertainty principle forbids. Part 05 shows the ground state has the smallest spread the principle allows."
          />
        </Rail>
        </Split>

        <Worked
          title="Climbing two rungs"
          question="Apply a† twice to |1⟩. What state do you get, and what is its energy? What does a do to |3⟩?"
          steps={[
            { do: 'a†|1⟩ = √2 |2⟩.', why: 'a†|n⟩ = √(n + 1)|n + 1⟩ with n = 1.' },
            { do: 'a†(√2 |2⟩) = √2 × √3 |3⟩ = √6 |3⟩.', why: 'The same rule with n = 2.' },
            { do: 'E3 = (3 + ½)ħω = 3.5ħω.', why: 'Eₙ = (n + ½)ħω.' },
            { do: 'a|3⟩ = √3 |2⟩.', why: 'a|n⟩ = √n|n − 1⟩.' },
          ]}
          answer={<p>(a†)²|1⟩ = √6 |3⟩, a state of energy 3.5ħω. The raising and lowering factors are not 1, so the result is not normalised until it is divided by √6.</p>}
        />

        <SelfCheck
          question="An oscillator has ħω equal to 20 µeV. How much energy does it take to go from |0⟩ to |2⟩, and what is the energy of |2⟩ itself?"
          answer="Each rung is ħω, so |0⟩ to |2⟩ takes 2ħω = 40 µeV. The energy of |2⟩ is 2.5ħω = 50 µeV, which includes the zero-point 10 µeV."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-wavefunctions') && (
      <Part
        id="part-wavefunctions"
        index={4}
        eyebrow="Wavefunctions"
        title="A Gaussian, then Hermite polynomials"
        lede="The algebra gave the energies. What shape does each state have? Writing a|0⟩ = 0 in position space turns the algebra into wavefunctions."
      >
        <Split>
        <Prose>
          <p>
            In position space, p acts as −i d/dξ in our units, so
            a = (ξ + d/dξ)/√2. The condition a|0⟩ = 0 becomes a first-order
            differential equation for the ground state ψ<sub>0</sub>(ξ):
          </p>
          <MathText value="\left(\xi + \frac{d}{d\xi}\right)\psi_0 = 0 \quad\Longrightarrow\quad \psi_0(\xi) = \pi^{-1/4}\, e^{-\xi^2/2}" display />
          <p>
            The ground state is a Gaussian. The factor π<sup>−1/4</sup> makes
            the total probability ∫|ψ<sub>0</sub>|² dξ equal to 1.
          </p>
          <p>
            Each higher state comes from applying a† = (ξ − d/dξ)/√2 and
            dividing by √(n + 1). The result is a polynomial of degree n,
            called a Hermite polynomial, times the same Gaussian. Two
            features follow. ψ<sub>n</sub> has exactly n nodes, points where
            it is zero. And it is even for even n and odd for odd n, because
            the potential is symmetric.
          </p>
          <p>
            A classical oscillator with energy E<sub>n</sub> swings between two
            turning points, where all its energy is potential energy:
            ξ²/2 = n + ½, so ξ = ±√(2n + 1). It never goes beyond them. The
            quantum wavefunction does not stop there: it decays smoothly into
            the classically forbidden region, as the wavefunctions did in the{' '}
            <LessonLink id="one_dimensional_potentials" /> lesson. In the
            ground state the chance of finding the particle beyond the turning
            points is 0.157.
          </p>
          <p>
            Fig. 4 shades the forbidden region beyond the turning points. Move
            the n slider up from 0. Predict how the number of times ψₙ crosses
            zero changes at each step, then count the nodes and watch the shaded
            chance fall slowly, from 0.157 at n = 0 to 0.112 at n = 1.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="wavefunctions"
            label="Wavefunctions and the forbidden region"
            caption="The curve is ψn(ξ), with ξ = x/x0. The dashed lines are the classical turning points ±√(2n + 1), and the shaded bands beyond them are the classically forbidden region. Move the n slider from 0 to 6: the number of nodes equals n, the shape alternates between even and odd, and the chance of being in the shaded region falls slowly, from 0.157 at n = 0 to 0.112 at n = 1."
          >
            <HoWavefunctions />
          </Figure>

          <Takeaway>
            ψ0 is a Gaussian. ψn is a degree-n Hermite polynomial times that
            Gaussian, with n nodes and parity (−1)ⁿ. It reaches past the
            turning points ±√(2n + 1).
          </Takeaway>

          <Trap
            claim="The particle is never found where the energy is below the potential."
            truth="That is the classical rule. In the ground state the chance of finding the particle beyond the turning points is 15.7%, and a position measurement does find it there that often."
          />
        </Rail>
        </Split>

        <Worked
          title="The first excited state from the ground state"
          question="Apply a† to the ground state ψ0 = c exp(−ξ²/2), where c = π to the power −¼, and find ψ1."
          steps={[
            { do: 'dψ0/dξ = −ξ ψ0.', why: 'The derivative of exp(−ξ²/2) is −ξ exp(−ξ²/2).' },
            { do: '(ξ − d/dξ)ψ0 = ξψ0 + ξψ0 = 2ξ ψ0.', why: 'a† = (ξ − d/dξ)/√2, before the √2.' },
            { do: 'a†ψ0 = 2ξψ0/√2 = √2 ξ ψ0, and a†|0⟩ = √1 |1⟩, so ψ1 = √2 ξ ψ0.', why: 'Divide by √2, then by √(0 + 1) = 1.' },
            { do: 'ψ1 is odd and is zero at ξ = 0: one node.', why: 'ξ changes sign there; the Gaussian does not.' },
          ]}
          answer={<p>ψ<sub>1</sub>(ξ) = √2 ξ ψ<sub>0</sub>(ξ). Its energy is 1.5ħω, its turning points are ±√3 = ±1.73, and the chance of finding it beyond them is 0.112.</p>}
        />

        <SelfCheck
          question="How many nodes does ψ3 have, and is it even or odd? Where are its classical turning points?"
          answer="Three nodes, and it is odd, since n = 3 is odd. Its turning points are at ±√(2 × 3 + 1) = ±√7 = ±2.65."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-classical-limit') && (
      <Part
        id="part-classical-limit"
        index={5}
        eyebrow="Uncertainty and the classical limit"
        title="Each state's width, and the classical limit"
        lede="How much does an oscillator spread in position and momentum, and when does it start to look classical? The ladder operators answer both, without a single integral."
      >
        <Split>
        <Prose>
          <p>
            Write position with the ladder operators, ξ = (a + a†)/√2, and
            square it:
          </p>
          <MathText value="\xi^2 = \tfrac{1}{2}\left(a^2 + a^{\dagger 2} + aa^\dagger + a^\dagger a\right)" display />
          <p>
            In the number state |n⟩, a² and a†² move the state two rungs, so
            their averages are zero. The other two terms give n + 1 and n:
          </p>
          <MathText value="\langle \xi^2 \rangle = \langle p^2 \rangle = n + \tfrac{1}{2}, \qquad \langle \xi \rangle = \langle p \rangle = 0" display />
          <p>
            The standard deviation Δx is the square root of the mean of the
            squared distance from the mean. Since the means are zero, in
            ordinary units Δx Δp = (n + ½)ħ. The uncertainty principle says
            Δx Δp ≥ ħ/2. The ground state reaches that limit exactly: it is a
            minimum-uncertainty state. That is the reason for the zero-point
            energy: a smaller ½ħω would need a smaller Δx Δp than the
            principle allows.
          </p>
          <p>
            A classical oscillator spends most of its time near its turning
            points, where it moves slowly, and least time in the middle,
            where it moves fastest. For n = 0 the quantum density is the
            opposite: largest in the middle. As n grows, |ψ<sub>n</sub>|²
            wiggles faster and faster around the classical curve. At n = 20
            the quantum density at ξ = 0 is 0.099, twice the classical 0.050,
            because ξ = 0 sits on the top of a wiggle. Averaged over a few
            wiggles, the two agree. This is the correspondence principle:
            quantum results approach classical ones at large quantum numbers.
          </p>
          <p>
            Fig. 5 lays |ψₙ|² over the classical density at the same energy.
            Drag n toward 25. Predict whether the quantum curve at the centre
            will end up above or below the classical one, then watch it oscillate
            around it, sitting at 0.099 against the classical 0.050 at n = 20.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="classical"
            label="Quantum against classical probability density"
            caption="The solid curve is |ψn(ξ)|². The dashed curve is the classical density at the same energy, which rises steeply at the turning points ±√(2n + 1). At n = 0 they look nothing alike. Drag n to 25: the quantum curve oscillates around the dashed one, and its average follows it."
          >
            <HoClassicalLimit />
          </Figure>

          <Takeaway>
            In |n⟩: ⟨ξ²⟩ = ⟨p²⟩ = n + ½ and Δx Δp = (n + ½)ħ. The ground
            state is a minimum-uncertainty state. At large n, |ψn|² averages
            to the classical density.
          </Takeaway>

          <Trap
            claim="A high number state is a classical oscillator swinging back and forth."
            truth="|n⟩ is a stationary state: its probability density never moves, and ⟨x⟩ = 0 at all times. A swinging oscillator is a coherent state, the subject of part 06."
          />
        </Rail>
        </Split>

        <Worked
          title="The spread of |2⟩"
          question="Find ⟨ξ²⟩, ⟨p²⟩ and Δx Δp in the state |2⟩, and check the average energy."
          steps={[
            { do: '⟨2|aa†|2⟩ = 3 and ⟨2|a†a|2⟩ = 2.', why: 'aa† = N + 1 and a†a = N.' },
            { do: '⟨ξ²⟩ = ½(3 + 2) = 2.5. The same for ⟨p²⟩.', why: 'The a² and a†² terms average to zero.' },
            { do: 'Δx = √2.5 x0 = 1.58 x0, and Δx Δp = 2.5ħ.', why: 'The means are zero, so Δx² = ⟨x²⟩.' },
            { do: '⟨H⟩ = ½ħω(2.5 + 2.5) = 2.5ħω = E2.', why: 'H = ħω(p² + ξ²)/2.' },
          ]}
          answer={<p>In |2⟩, Δx Δp = 2.5ħ, five times the minimum. Half the energy is kinetic and half potential, on average.</p>}
        />

        <SelfCheck
          question="What is Δx Δp in the ground state, and why can no state of any system do better?"
          answer="(0 + ½)ħ = ħ/2. The uncertainty principle Δx Δp ≥ ħ/2 follows from [x, p] = iħ, which holds for every particle, so ħ/2 is the floor."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-coherent') && (
      <Part
        id="part-coherent"
        index={6}
        eyebrow="Coherent states"
        title="The state that swings like a classical one"
        lede="A number state just sits there. So what quantum state actually swings back and forth, the way a laser beam or a microwave pulse does?"
      >
        <Split>
        <Prose>
          <p>
            A coherent state |α⟩ is an eigenstate of the lowering operator:
            a|α⟩ = α|α⟩, where α is any complex number. Solving this in the
            number basis gives
          </p>
          <MathText value="|\alpha\rangle = e^{-|\alpha|^2/2} \sum_{n=0}^{\infty} \frac{\alpha^n}{\sqrt{n!}}\,|n\rangle" display />
          <p>
            The chance of finding n quanta is the squared size of each
            coefficient, p(n) = e<sup>−|α|²</sup> |α|<sup>2n</sup>/n!. This is a
            Poisson distribution with mean |α|² and variance |α|². For light,
            the quanta are photons; for a resonator, microwave photons; for a
            trapped ion, quanta of motion called phonons.
          </p>
          <p>
            Each |n⟩ picks up a phase e<sup>−iE<sub>n</sub>t/ħ</sup> as time
            passes. Collecting them shows that a coherent state stays coherent,
            with α(t) = α e<sup>−iωt</sup>. Its average position and momentum
            are ⟨ξ⟩ = √2 Re α(t) and ⟨p⟩ = √2 Im α(t). They go round a circle
            of radius √2|α| in the (ξ, p) plane, which is the path of a
            classical oscillator. The wavefunction is the ground-state
            Gaussian moved to the centre ⟨ξ⟩, so the state carries the minimum
            uncertainty with it.
          </p>
          <p>
            Fig. 6 shows the state as a disc in the (⟨ξ⟩, ⟨p⟩) plane, with its
            photon numbers beside it. Raise the |α| slider. Predict what happens
            to the relative width of the photon-number bars as the mean grows,
            then watch the distribution slide right and tighten. Turn the ωt
            slider and the disc circles the dashed orbit at a fixed size.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="coherent"
            label="A coherent state in phase space, and its photon numbers"
            caption="Left: the (⟨ξ⟩, ⟨p⟩) plane. The shaded disc is the state: its centre goes round the dashed circle of radius √2|α| as ωt advances, and its size, the ground state's spread, never changes. Right: p(n), Poisson with mean |α|². Raise |α|: the circle grows and the distribution moves right and widens, but its relative width 1/|α| shrinks."
          >
            <HoCoherent />
          </Figure>

          <Takeaway>
            a|α⟩ = α|α⟩. Photon numbers are Poisson with mean |α|² and
            spread |α|. The centre follows a classical orbit, α(t) = α exp(−iωt),
            with minimum uncertainty.
          </Takeaway>

          <RealWorld title="Coherent states in the lab">
            A microwave pulse sent into a readout resonator leaves it in a
            coherent state, and an ideal laser beam is close to one. The{' '}
            <LessonLink id="bosonic_codes" /> lesson builds error-correcting
            codes out of superpositions of coherent states in a resonator.
          </RealWorld>
        </Rail>
        </Split>

        <Worked
          title="A coherent state with |α| = 2"
          question="For |α⟩ with |α| = 2, find the mean photon number, its spread, the chance of no photons, and the most likely photon numbers."
          steps={[
            { do: 'Mean n = |α|² = 4.', why: 'The Poisson mean.' },
            { do: 'Variance = 4, so Δn = 2, a relative spread of 2/4 = 0.5.', why: 'For Poisson, variance equals the mean.' },
            { do: 'p(0) = e⁻⁴ = 0.018.', why: 'The n = 0 term of the formula.' },
            { do: 'p(3) = p(4) = e⁻⁴ 4³/3! = 0.195.', why: 'Consecutive terms differ by a factor 4/n, which is 1 at n = 4.' },
          ]}
          answer={<p>About 4 ± 2 photons, with a 1.8% chance of none and the peak shared by 3 and 4. A larger |α| has more photons and a smaller relative spread.</p>}
        />

        <SelfCheck
          question="A coherent state has |α| = 3. What are the mean photon number and its spread, and what is the chance of finding no photons?"
          answer="Mean |α|² = 9, spread |α| = 3. p(0) = e⁻⁹ = 1.2 × 10⁻⁴: an empty resonator is very unlikely."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-hardware') && (
      <Part
        id="part-hardware"
        index={7}
        eyebrow="In quantum hardware"
        title="Resonators, trapped ions, and the transmon"
        lede="Where is this oscillator built on purpose, and what single change turns it into a qubit?"
      >
        <Split>
        <Prose>
          <p>
            A superconducting LC resonator is a harmonic oscillator for
            charge and current, and its quanta are microwave photons. At
            5 GHz one photon carries hf = 3.3 × 10⁻²⁴ J, which is 20.7 µeV.
            Dividing by Boltzmann&apos;s constant gives the temperature where
            thermal energy matches it: 0.24 K. The mean number of thermal
            photons is n̄ = 1/(e<sup>hf/kT</sup> − 1), the Bose-Einstein
            occupation from the <LessonLink id="statistics_and_noise" />{' '}
            lesson. At 4 K it is about 16. At 20 mK, the temperature of a
            dilution refrigerator, it is 6.2 × 10⁻⁶: the resonator is in its
            ground state.
          </p>
          <p>
            A trapped ion vibrates in its trap, and each direction of motion
            is a harmonic oscillator. Its quanta are phonons. For a calcium-40
            ion in a 1 MHz trap, x<sub>0</sub> = √(ħ/mω) = 15.9 nm, and the
            ground state has Δx = x<sub>0</sub>/√2 = 11.2 nm. Laser cooling
            brings the motion close to n = 0, and gates on the ion&apos;s
            internal states use these phonons to couple ions together.
          </p>
          <p>
            A harmonic oscillator cannot be a qubit. Every gap is the same
            ħω, so a drive tuned to |0⟩ → |1⟩ is also tuned to |1⟩ → |2⟩, and
            the state climbs out of the two levels a qubit needs. A transmon
            fixes this. Its potential is −E<sub>J</sub> cos φ, the curve of
            Fig. 1, which is a parabola plus a negative φ⁴ term. That term
            lowers each gap a little more than the one below:
          </p>
          <MathText value="f_{n \to n+1} = f_{01} + n\,\alpha" display />
          <p>
            The anharmonicity α is negative for a transmon, typically a few
            hundred megahertz. A drive at f<sub>01</sub> is then off resonance
            for f<sub>12</sub>, and the lowest two levels behave as a qubit.
          </p>
          <p>
            Fig. 7 sets a harmonic ladder beside an anharmonic one. Move the α
            slider. At 0 the two match; predict what happens to the higher gaps
            as you make α more negative, then watch f12 and f23 drop below f01,
            reaching 4.75 and 4.50 GHz at −250 MHz.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="anharmonic"
            label="Harmonic against anharmonic levels"
            caption="Left: a harmonic oscillator with f01 = 5 GHz, every gap 5.00 GHz. Right: an anharmonic one with levels n f01 + (α/2) n(n − 1). The numbers between its levels are the gaps. Drag α from 0 to −400 MHz. At α = 0 the two ladders match. At −250 MHz the gaps are 5.00, 4.75 and 4.50 GHz, so a drive at 5.00 GHz no longer reaches |2⟩."
          >
            <HoAnharmonic />
          </Figure>

          <Takeaway>
            Resonators and ion motion are harmonic oscillators, cooled until
            n̄ ≪ 1. A transmon is anharmonic: f(n → n + 1) = f01 + nα, so its
            lowest two levels can be driven alone.
          </Takeaway>

          <RealWorld title="Where these are built">
            The <LessonLink id="superconducting_chip" /> lesson designs
            readout resonators and transmons, the{' '}
            <LessonLink id="trapped_ions_and_atoms" /> lesson computes an
            ion chain&apos;s motional modes, and the{' '}
            <LessonLink id="qubit_modalities" /> lesson compares the
            platforms.
          </RealWorld>
        </Rail>
        </Split>

        <Worked
          title="A cold resonator and a transmon ladder"
          question="A resonator at 5 GHz sits at 20 mK. A transmon has f01 = 5 GHz and α = −250 MHz. Find the resonator's thermal photon number and the transmon's next two transition frequencies."
          steps={[
            { do: 'hf/k = 6.626 × 10⁻³⁴ × 5 × 10⁹ / 1.381 × 10⁻²³ = 0.240 K.', why: 'Express the photon energy as a temperature.' },
            { do: 'hf/kT = 0.240/0.020 = 12.0, so n̄ = 1/(e¹² − 1) = 6.2 × 10⁻⁶.', why: 'The Bose-Einstein occupation.' },
            { do: 'f12 = 5 + (−0.25) = 4.75 GHz.', why: 'f(n → n + 1) = f01 + nα with n = 1.' },
            { do: 'f23 = 5 + 2(−0.25) = 4.50 GHz.', why: 'The same with n = 2.' },
          ]}
          answer={<p>The resonator is empty except for six photons in a million runs. The transmon&apos;s second gap sits 250 MHz below its first, which is what lets a pulse at 5 GHz address only |0⟩ and |1⟩.</p>}
        />

        <SelfCheck
          question="Why must a 5 GHz resonator be colder than about 0.24 K to be useful as an empty oscillator? What is n̄ at 100 mK?"
          answer="Above about hf/k = 0.24 K, thermal energy is enough to fill it with photons. At 100 mK, hf/kT = 2.4 and n̄ = 1/(exp(2.4) − 1) = 0.10: one run in ten has a thermal photon."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-recap') && (
      <Part
        id="part-recap"
        index={8}
        eyebrow="The chapter on one page"
        title="Every claim, and what it rests on"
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
            H = ħω(a†a + ½). Levels (n + ½)ħω, evenly spaced. a and a† move
            one rung with factors √n and √(n + 1). Coherent states swing;
            number states do not. Anharmonicity makes a qubit.
          </Takeaway>

          <SelfCheck
            question="An oscillator is in |4⟩. What is its energy, and what is ⟨x²⟩ in units of x0²?"
            answer="E4 = 4.5ħω, and ⟨ξ²⟩ = 4 + ½ = 4.5, so ⟨x²⟩ = 4.5 x0²."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below shows number and coherent states side by side, with their densities, spreads and photon numbers, applies the ladder operators in a truncated basis, and tunes a transmon&apos;s anharmonicity. Next in the course is <LessonLink id="approximation_methods" />, which handles the potentials that are almost, but not quite, an oscillator.</>}
        settled={[
          'Turn any small motion near a minimum into a harmonic oscillator.',
          'Derive [a, a†] = 1 and H = ħω(a†a + ½).',
          'Use a†|n⟩ = √(n + 1)|n + 1⟩ and a|n⟩ = √n|n − 1⟩.',
          'Write ψ0 and describe ψn, its nodes and its forbidden region.',
          'Compute ⟨x²⟩ and Δx Δp in |n⟩, and the Poisson numbers of |α⟩.',
          'Explain why a transmon needs anharmonicity.',
        ]}
        deferred={[
          {
            k: 'Correcting the parabola',
            v: <>The φ⁴ term that makes a transmon anharmonic can be treated as a small correction. <LessonLink id="approximation_methods" /> computes it with perturbation theory.</>,
          },
          {
            k: 'Oscillators that lose energy',
            v: <>A real resonator leaks photons. <LessonLink id="open_quantum_systems" /> describes that loss with the Lindblad equation.</>,
          },
          {
            k: 'Further reading',
            v: 'D. J. Griffiths, Introduction to Quantum Mechanics, 3rd ed., Section 2.3 (2.3.1 the algebraic method, 2.3.2 the analytic method). R. Shankar, Principles of Quantum Mechanics, 2nd ed., the chapter on the harmonic oscillator.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

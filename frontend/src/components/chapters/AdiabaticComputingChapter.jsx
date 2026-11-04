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
import AdiaLandauZener from './figures/AdiaLandauZener.jsx'
import AdiaSpectrum from './figures/AdiaSpectrum.jsx'
import AdiaGap from './figures/AdiaGap.jsx'
import AdiaSearch from './figures/AdiaSearch.jsx'
import AdiaThermal from './figures/AdiaThermal.jsx'
import AdiaQubo from './figures/AdiaQubo.jsx'
import AdiaTrotter from './figures/AdiaTrotter.jsx'
import './chapters.css'

/**
 * Adiabatic computing and annealing, lesson 5 of the Advanced Quantum
 * Algorithms elective (AICTE, 2026-10); written for the earlier Alternative
 * Models of Computation course.
 *
 * Eight parts on four pages:
 *
 *  - 01 the adiabatic theorem, with Landau-Zener as the worked two-level case.
 *  - 02 the path H(s) = (1 − s)H₀ + s H_P and its spectrum for a small Ising
 *    instance.
 *  - 03 the gap condition T ≫ max |⟨1|dH/ds|0⟩| / Δ_min², and success
 *    against T.
 *  - 04 adiabatic search: linear schedule T ~ N, local schedule T ~ √N.
 *  - 05 annealing hardware: temperature, noise, and the state of the
 *    speedup question, told qualitatively.
 *  - 06 QUBO and Ising encodings with penalties.
 *  - 07 equivalence with circuits, stoquastic Hamiltonians, QAOA as a
 *    Trotterised schedule.
 *  - 08 the chapter on one page.
 *
 * Every number comes from lib/quantum/adiabatic.js (exact evolution of small
 * systems); the chapter test pins the worked examples against it.
 */

const FIGURES = ['lz', 'spectrum', 'gap', 'search', 'thermal', 'qubo', 'trotter']

const RECORD = [
  { k: 'Assumes', v: <>From earlier in this elective: Hamiltonians and e<sup>−iHt</sup> from <LessonLink id="hamiltonian_simulation" />, and computing by letting a Hamiltonian act from <LessonLink id="quantum_walks" />. From the core course: search from <LessonLink id="grovers_algorithm" />.</> },
  { k: 'Figures', v: '7, each computed by exact evolution of a small system' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'A system that starts in the ground state of H(0) stays close to the instantaneous ground state if H changes slowly enough.', rests: 'The adiabatic theorem. For two levels with coupling a crossing at rate v, the jump probability is exp(−2πa²/v): 0.208 at a = 0.5, v = 1, which the simulation reproduces (Fig. 1).' },
  { claim: <>Adiabatic computing follows H(s) = (1 − s)H₀ + s H<sub>P</sub> from H₀ = −ΣXᵢ, whose ground state is easy, to H<sub>P</sub>, whose ground state is the answer.</>, rests: 'The spectrum of a three-qubit Ising instance: the ground state goes from the flat |+++⟩ to the single string 010 (Fig. 2).' },
  { claim: <>The run time must exceed roughly max |⟨1|dH/ds|0⟩| / Δ<sub>min</sub>².</>, rests: <>For the instance, Δ<sub>min</sub> = 0.481 and the time scale is 5.0; success climbs from 0.471 at T = 5 to 0.946 at T = 20 (Fig. 3).</> },
  { claim: <>Adiabatic search has g<sub>min</sub> = 1/√N. A linear schedule needs T of order N, a schedule that slows near the gap needs order √N.</>, rests: 'The 2 × 2 reduction. At N = 256, success 0.9 takes T = 749 linear and 54 local (Fig. 4).' },
  { claim: 'Annealers run this at a finite temperature with noise, on Ising problems; a general speedup is not established.', rests: 'A thermal end state spreads probability over low-energy strings (Fig. 5). Experiments show coherent quantum dynamics; speedup claims are contested.' },
  { claim: 'A constrained problem becomes a QUBO by adding a penalty, and the penalty must be large enough.', rests: 'Choose one of items worth 3, 2, 1: the minimum is −3 at 100 only when P > 2 (Fig. 6).' },
  { claim: 'Adiabatic computing is polynomially equivalent to circuits, and QAOA is a Trotterised adiabatic schedule.', rests: 'Aharonov and coauthors (2004/2007). Twenty layers of the schedule reach 0.913 against 0.946 continuous (Fig. 7).' },
]

export default function AdiabaticComputingChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('adiabatic_computing', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="adiabatic_computing"
        title="Adiabatic Computing and Annealing"
        lede="A circuit computes by applying gates. An adiabatic computer computes by changing a Hamiltonian slowly: it starts in a ground state that is easy to prepare and ends in a ground state that encodes the answer. This chapter says how slowly, what sets the speed, and what annealing machines do with the idea."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>State the adiabatic theorem and compute a Landau-Zener jump probability.</li>
            <li>Write the interpolating Hamiltonian H(s) and read its spectrum.</li>
            <li>Estimate the run time from the minimum gap.</li>
            <li>Explain why adiabatic search needs a schedule that slows near the gap to reach √N.</li>
            <li>Encode a small problem as a QUBO or Ising Hamiltonian with a penalty.</li>
            <li>Say what is and is not established about annealers, and how adiabatic computing relates to circuits and QAOA.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-adiabatic-theorem') && (
      <Part
        id="part-adiabatic-theorem"
        index={1}
        eyebrow="The adiabatic theorem"
        title="Change the Hamiltonian slowly and the system stays in its ground state"
        lede="The ground state is the lowest-energy eigenstate. If the Hamiltonian changes slowly, a state that begins there follows it."
      >
        <Split>
        <Prose>
          <p>
            A Hamiltonian H is the Hermitian matrix that gives a system&apos;s
            energies. Its eigenvalues are the allowed energies and its
            eigenvectors the states with those energies. The ground state is
            the eigenvector with the lowest eigenvalue. The gap is the
            difference between the lowest eigenvalue and the next one. A
            state evolves under H by the Schrödinger equation; the{' '}
            <LessonLink id="hamiltonian_simulation" /> lesson solved it for a
            fixed H as e<sup>−iHt</sup>. Here H changes with time.
          </p>
          <p>
            The adiabatic theorem says: if H(t) changes slowly enough, and the
            gap never closes, a system that starts in the ground state of
            H(0) is still close to the ground state of H(t) at every later
            time. Here &quot;the ground state of H(t)&quot; means the
            instantaneous ground state, the eigenvector of the matrix H at that
            moment. &quot;Slowly enough&quot; is measured against the gap: the
            smaller the gap, the slower the change must be.
          </p>
          <p>
            The simplest test is two levels. Take
          </p>
          <MathText value="H(t) \;=\; \tfrac{v t}{2}\, Z \;+\; a\, X" display />
          <p>
            Without the coupling a, the two states |0⟩ and |1⟩ have energies
            +vt/2 and −vt/2. These lines are called diabatic, and they cross at
            t = 0. The coupling a pushes the true eigenvalues apart, to
            ±√(v²t²/4 + a²), so they never come closer than 2a. A state
            starting in the ground state long before the crossing either
            follows the lower curve or jumps to the upper one. Landau and
            Zener found the jump probability in 1932. Here a is the
            off-diagonal coupling, half the minimum gap, and v is the rate at
            which the diabatic energy difference vt changes. With ħ = 1
            (energies are frequencies) it is
          </p>
          <MathText value="P_{\text{jump}} \;=\; \exp\!\left(-\frac{2\pi a^2}{v}\right)" display />
          <p>
            With ħ written out, the exponent is 2πa²/(ħv). Slow sweeps (small
            v) or wide gaps (large a) make the jump rare. The exponent is a²
            over v: the gap squared over the rate, which is the same comparison
            the general theorem makes in part 03.
          </p>
        </Prose>

        <Figure
          id="lz"
          label="A two-level sweep"
          caption="Drag the sweep rate v. The dashed lines are the energies of |0⟩ and |1⟩ alone; the solid curves are the true levels, held 2a = 1 apart at the crossing. The readout gives the Landau-Zener jump probability and an exact simulation of the same sweep. At v = 1 both give 0.208; slow the sweep to 0.5 and the jump falls to 0.043."
        >
          <AdiaLandauZener />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="One crossing at a = 0.5"
          question="A two-level system with coupling a = 0.5 is swept through the crossing at rate v = 1. What is the chance it ends in the excited state? What if the rate is halved?"
          steps={[
            { do: 'P = exp(−2π × 0.25 / 1) = exp(−π/2) = 0.208.', why: 'The Landau-Zener formula with a² = 0.25.' },
            { do: 'The simulation of the same sweep, from detuning −20 to +20, gives 0.208 as well.', why: 'The formula is exact for an infinitely long sweep; a long finite one agrees to three places.' },
            { do: 'At v = 0.5 the exponent doubles: P = exp(−π) = 0.043.', why: 'Halving the rate doubles a²/v.' },
          ]}
          answer={<p>About 21% of runs jump at v = 1, so 79% end in the ground state. Halving the speed brings the jump down to 4.3%. The probability falls exponentially as the sweep slows.</p>}
        />

        <Rail>
          <Takeaway>
            A slowly changing H keeps a ground state a ground state. For two
            levels with minimum gap 2a, crossed at rate v, the chance of
            leaving is exp(−2πa²/v).
          </Takeaway>

          <Trap
            claim="Adiabatic means no heat is exchanged, so the theorem is about thermodynamics."
            truth="In quantum mechanics adiabatic means slow compared with the gap. The theorem is about a closed system following an eigenstate; heat and temperature enter only in part 05, when real machines are discussed."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="If the coupling a doubles and the rate v stays the same, what happens to the exponent of the jump probability?"
          answer="It is proportional to a², so it grows four times. At v = 1 the jump probability goes from exp(−π/2) = 0.208 to exp(−2π) = 0.0019."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-interpolation') && (
      <Part
        id="part-interpolation"
        index={2}
        eyebrow="The path"
        title="Start where the ground state is easy, end where it is the answer"
        lede="Adiabatic computing draws a straight line between two Hamiltonians and moves along it slowly."
      >
        <Split>
        <Prose>
          <p>
            Edward Farhi, Jeffrey Goldstone, Sam Gutmann and Michael Sipser
            proposed the method in 2000. Choose two Hamiltonians on n qubits.
            The first, H₀, has a ground state that is easy to prepare. The
            second, H<sub>P</sub>, is the problem Hamiltonian: it is diagonal in the
            computational basis, and its diagonal entry for a bit string x is
            the cost of x. Its ground state is therefore the bit string with
            the lowest cost. Then follow the path
          </p>
          <MathText value="H(s) \;=\; (1 - s)\, H_0 \;+\; s\, H_P" display />
          <p>
            The parameter s runs from 0 to 1 over the run time T. The usual
            choice is H₀ = −X₁ − X₂ − … − Xₙ. Each −X has ground state |+⟩, so
            the ground state of H₀ is |+⟩ on every qubit, an equal
            superposition of all 2ⁿ strings, with energy −n. If the run is
            slow enough, the state at s = 1 is the ground state of H<sub>P</sub>, and
            measuring it gives the lowest-cost string.
          </p>
          <p>
            The example used through the chapter has three qubits and the
            Ising cost
          </p>
          <MathText value="H_P \;=\; Z_0 Z_1 + Z_1 Z_2 + 0.5\, Z_0 Z_2 - 0.5\, Z_0" display />
          <p>
            Here zᵢ = +1 for bit 0 and −1 for bit 1. The terms ZZ reward
            neighbours that differ, the field −0.5Z₀ prefers qubit 0 at bit 0,
            and the three bonds cannot all be satisfied at once, which makes
            the problem frustrated. The unique lowest cost is −2, at the string
            010. Fig. 2 draws all eight eigenvalues of H(s). Symmetries can hide
            some levels from the state; this instance has none that matter, so
            all eight are reachable.
          </p>
        </Prose>

        <Figure
          id="spectrum"
          label="The spectrum along the path"
          caption="Drag s from 0 to 1. The curves are the eight energies of H(s), the lowest coloured. The bars are the probabilities of the eight bit strings in the ground state at that s. At s = 0 they are flat, 1/8 each; at s = 1 all the probability is on 010. The ground energy moves from −3 to −2."
        >
          <AdiaSpectrum />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The two ends of the path"
          question="Find the ground energy of H(s) at s = 0 and at s = 1 for the three-qubit instance, and the cost of the strings 000 and 111."
          steps={[
            { do: 'At s = 0, H = −X₀ − X₁ − X₂. |+++⟩ has X = +1 on each qubit, so energy −3.', why: 'Each −X term contributes −1 in |+⟩, its lowest value.' },
            { do: 'At s = 1, 010 has z = (+1, −1, +1): −1 − 1 + 0.5 − 0.5 = −2.', why: 'Two satisfied bonds, the weak bond unsatisfied, and the field satisfied.' },
            { do: '000 has every z = +1: 1 + 1 + 0.5 − 0.5 = 2. 111 has every z = −1: 1 + 1 + 0.5 + 0.5 = 3.', why: 'All bonds unsatisfied; the field helps 000 and hurts 111.' },
          ]}
          answer={<p>The ground energy goes from −3 to −2. No other string reaches −2: the next lowest are 001, 101 and 011 at −1. So the final ground state is unique, and the state the run ends in is the answer 010.</p>}
        />

        <Rail>
          <Takeaway>
            H(s) = (1 − s)(−ΣXᵢ) + s H<sub>P</sub>. The run starts in |+⟩ on every
            qubit and, if slow enough, ends in the lowest-cost string of H<sub>P</sub>.
          </Takeaway>

          <Trap
            claim="The state at s = 1 is the answer whatever the run time."
            truth="Only if the run was slow enough. A fast run leaves weight on excited states, and measuring gives a wrong string with that probability. Part 03 says how slow is enough."
          />
        </Rail>
        </Split>

        <SelfCheck
          question={<>Why is H₀ chosen so that it does not commute with H<sub>P</sub>?</>}
          answer="If they commuted they would share eigenvectors, and |+++⟩ would stay an eigenvector all the way along the path. The state would never move toward 010. The transverse field −ΣX mixes bit strings, which is what lets the ground state change."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-gap') && (
      <Part
        id="part-gap"
        index={3}
        eyebrow="The gap"
        title="The smallest gap sets the run time"
        lede="The run time must be long compared with one over the minimum gap squared, times how hard the path pushes between levels."
      >
        <Split>
        <Prose>
          <p>
            Write Δ(s) for the gap between the ground and first excited
            energies of H(s), and Δ<sub>min</sub> for its smallest value along the path.
            Write |0(s)⟩ and |1(s)⟩ for the two lowest eigenvectors. The
            standard form of the adiabatic condition is
          </p>
          <MathText value="T \;\gg\; \frac{\max_s \left|\langle 1(s)|\,\tfrac{dH}{ds}\,|0(s)\rangle\right|}{\Delta_{\min}^2}" display />
          <p>
            The numerator measures how strongly moving along the path couples
            the ground state to the next one. For the straight path,
            dH/ds = H<sub>P</sub> − H₀, so it is bounded by the size of the two
            Hamiltonians. The denominator is the gap squared, as the
            Landau-Zener exponent a²/v suggested. Only levels the state can
            reach count: if a symmetry keeps a level apart from the ground
            state, crossing it does no harm.
          </p>
          <p>
            This is a rule of thumb, not a theorem with fixed constants.
            Rigorous versions differ: some use the maximum of the second
            derivative, some integrate along the path, and some prove a bound
            of order 1/Δ<sub>min</sub>³ or with a logarithm. All agree on the main point:
            the run time is controlled by the minimum gap, and a gap that
            shrinks with problem size makes the run time grow.
          </p>
          <p>
            Fig. 3 measures it for the three-qubit instance. The minimum gap
            is 0.481, at s = 0.664. The largest coupling is 1.158, so the time
            scale is 1.158 / 0.481² = 5.0. Success at T = 5 is only 0.471, at
            T = 10 it is 0.702, and at T = 20, four times the scale, it is 0.946.
          </p>
        </Prose>

        <Figure
          id="gap"
          label="Success against run time"
          caption="Drag the run time T. The solid curve is the probability of ending in 010 with the linear schedule s = t/T; the dashed curve slows down where the gap is small. The dotted line marks the time scale 5.0 from the gap condition. The linear run passes 0.9 between two and four times that scale; the adapted schedule gets there sooner: 0.949 at T = 10 against 0.702."
        >
          <AdiaGap />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The time scale of the instance"
          question={<>With Δ<sub>min</sub> = 0.481 and max |⟨1|dH/ds|0⟩| = 1.158, estimate the time scale. What if a harder instance had half the gap?</>}
          steps={[
            { do: '0.481² = 0.231, and 1.158 / 0.231 = 5.0.', why: 'The standard condition.' },
            { do: 'Simulation: success 0.471 at T = 5, 0.702 at T = 10, 0.946 at T = 20, 0.996 at T = 40.', why: 'The linear schedule in Fig. 3.' },
            { do: 'Half the gap: the denominator falls by 4, so the time scale grows 4 times, to about 20.', why: <>T scales as 1/Δ<sub>min</sub>².</> },
          ]}
          answer={<p>T has to be several times 5.0 for high success. The scaling, not the constant, is the useful output: halve the gap and the run takes four times as long.</p>}
        />

        <Rail>
          <Takeaway>
            T ≫ max |⟨1|dH/ds|0⟩| / Δ<sub>min</sub>². Rigorous versions vary in the
            constants and powers, but all make the minimum gap the bottleneck.
          </Takeaway>

          <Trap
            claim="The gap is the difference between the two lowest costs of the problem."
            truth={<>That is only the gap at s = 1. The minimum usually sits in the middle of the path, where the transverse field and the cost compete. For this instance the cost gap is 1 but Δ<sub>min</sub> is 0.481, at s = 0.664.</>}
          />
        </Rail>
        </Split>

        <SelfCheck
          question={<>An instance on n qubits has a minimum gap that shrinks as 2<sup>−n/2</sup>. How does the time scale grow?</>}
          answer={<>As 1/Δ<sub>min</sub>² = 2<sup>n</sup>: exponentially in n. An exponentially small gap means an exponentially long run, which is how a hard instance shows up in this model.</>}
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-search') && (
      <Part
        id="part-search"
        index={4}
        eyebrow="Adiabatic search"
        title="A schedule that slows at the gap recovers √N"
        lede="Searching N items has a gap of 1/√N. Moving at constant speed costs N; moving at a speed set by the local gap costs √N."
      >
        <Split>
        <Prose>
          <p>
            Search is the problem <LessonLink id="grovers_algorithm" /> solves
            in about √N queries: find the one marked item m among N. Jérémie
            Roland and Nicolas Cerf wrote it as an adiabatic run in 2002. Let
            |ψ₀⟩ be the equal superposition of all N items and take
          </p>
          <MathText value="H_0 = I - |\psi_0\rangle\langle\psi_0|" display />
          <MathText value="H_P = I - |m\rangle\langle m|" display />
          <p>
            The ground state of H₀ is |ψ₀⟩, with energy 0; the ground state of
            H<sub>P</sub> is |m⟩. Both Hamiltonians act only inside the plane spanned by
            |m⟩ and |ψ₀⟩, and leave everything orthogonal to it alone. So the
            whole run is a two-level problem for any N. The overlap is
            ⟨m|ψ₀⟩ = 1/√N, and the gap of the 2 × 2 problem is
          </p>
          <MathText value="g(s) \;=\; \sqrt{1 - 4\left(1 - \tfrac{1}{N}\right) s (1 - s)}" display />
          <MathText value="g_{\min} \;=\; g(\tfrac12) \;=\; \tfrac{1}{\sqrt N}" display />
          <p>
            With the linear schedule s = t/T the condition of part 03 asks for
            T of order 1/g<sub>min</sub>² = N. That is no better than checking the items
            one by one.
          </p>
          <p>
            Roland and Cerf instead let the speed follow the gap: ds/dt = ε
            g(s)², fast where the gap is wide and slow only near s = ½. The
            total time is then T = (1/ε) ∫ ds / g(s)², and that integral is
            (N/√(N − 1)) · arctan √(N − 1), which approaches (π/2)√N. The run time
            is of order √N, Grover&apos;s scaling. The{' '}
            <LessonLink id="optimality_of_grover" /> lesson proves no method
            does better, so the local schedule is optimal up to a constant.
          </p>
        </Prose>

        <Figure
          id="search"
          label="The search gap and two schedules"
          caption="Choose N. Top: the gap g(s), which dips to 1/√N at s = ½. Bottom: s against time. The linear schedule is the dashed diagonal; the local schedule rushes through the wide ends and spends most of its time near the middle. The readout gives the run time each needs for success 0.9, found by simulation: at N = 256, 749 linear and 54 local."
        >
          <AdiaSearch />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="N = 256"
          question="For adiabatic search over N = 256 items, find the minimum gap and compare the run times the two schedules need for success 0.9."
          steps={[
            { do: <>g<sub>min</sub> = 1/√256 = 1/16 = 0.0625.</>, why: 'The gap formula at s = ½.' },
            { do: 'Linear schedule: success first reaches 0.9 at T = 749, about 2.9 N.', why: 'Simulated in the 2 × 2 plane; the same ratio holds at N = 16 and 64.' },
            { do: 'Local schedule: T = 54, about 3.4 √N.', why: 'Simulated with ds/dt ∝ g(s)²; the ratio to √N is steady.' },
            { do: 'Ratio: 749 / 54 = 14, close to √256 = 16.', why: 'N against √N.' },
          ]}
          answer={<p>The minimum gap is 0.0625. Moving at a constant speed costs a run time proportional to N; slowing near the gap cuts it to one proportional to √N, about fourteen times shorter here and more for larger N.</p>}
        />

        <Rail>
          <Takeaway>
            Adiabatic search has g<sub>min</sub> = 1/√N. A linear schedule needs T ~ N;
            the local schedule ds/dt ∝ g(s)² needs T ~ √N, matching Grover.
          </Takeaway>

          <Trap
            claim="The local schedule is free to use on any problem."
            truth="It needs to know where the gap is small, and how small, before the run. For search the gap has a formula. For a hard optimisation problem, finding the gap can be as hard as solving the problem."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Why can a search over N items be simulated with a 2 × 2 matrix?"
          answer={<>H₀ and H<sub>P</sub> are both built from |ψ₀⟩ and |m⟩. They act as the identity on everything orthogonal to those two vectors, so a state that starts in the plane of |ψ₀⟩ and |m⟩ stays in it.</>}
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-annealing') && (
      <Part
        id="part-annealing"
        index={5}
        eyebrow="Annealing"
        title="Annealers run the path at a temperature, with noise"
        lede="Quantum annealing hardware sweeps a transverse field against an Ising cost on many qubits. It is not a closed, slow, zero-temperature run."
      >
        <Split>
        <Prose>
          <p>
            A quantum annealer is a device built for one path: a transverse
            field −ΣXᵢ turned down while an Ising cost Σ Jᵢⱼ ZᵢZⱼ + Σ hᵢ Zᵢ is
            turned up, with the couplings J and fields h programmable. The
            largest are D-Wave&apos;s, built from superconducting flux qubits
            and sold since 2011, with thousands of qubits coupled on a fixed
            sparse graph. A problem whose graph does not fit is embedded by
            using chains of physical qubits for one logical spin.
          </p>
          <p>
            Three things separate the machine from part 02. It runs at a small
            but nonzero temperature, so the qubits exchange energy with their
            surroundings. Its control has noise, so J and h are not exactly the
            programmed values. And an anneal usually lasts longer than the
            qubits stay coherent, so the run is not the closed evolution the
            theorem describes, and many runs end near, not in, the ground
            state. The output is a sample of low-energy strings,
            read many times. Fig. 5 shows the simplest model of the
            temperature part: an end state in thermal equilibrium, where each
            string appears with probability proportional to exp(−E/kT).
          </p>
          <p>
            What is established. In 2023 Andrew King and colleagues at D-Wave
            showed, on spin glasses of thousands of qubits, that fast anneals
            follow the dynamics predicted for a coherent, closed quantum system,
            not a classical one. That is evidence that the device does quantum
            annealing, not only classical thermal annealing.
          </p>
          <p>
            What is not established. No general speedup over the best classical
            algorithms has been shown for optimisation. Earlier benchmarks on
            random spin glasses (Rønnow and colleagues, 2014) found none, and
            reported advantages on crafted problems were measured against
            particular classical methods, not the best. A 2025 claim by the
            same D-Wave group of simulating quantum dynamics beyond classical
            reach was answered by other groups with classical simulations of
            some of the same cases. The debate is open, and a careful statement names
            both the problem and the classical competitor.
          </p>
        </Prose>

        <Figure
          id="thermal"
          label="Temperature spreads the answer"
          caption="Drag the temperature kT. The bars are thermal probabilities of the eight strings of the three-qubit instance, with energies printed underneath; the coloured bar is the ground state 010. At kT = 0.25 it is read 94.7% of the time, at 0.5 only 69.3%, and at kT = 1 under half: the three strings at energy −1 take the rest first."
        >
          <AdiaThermal />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Thermal readout at kT = 0.5"
          question="If the three-qubit anneal ends in equilibrium at kT = 0.5, how often is 010 read?"
          steps={[
            { do: 'Energies above the ground: 0 once, 1 three times, 2 twice, 4 once, 5 once.', why: 'Costs −2, −1 (×3), 0 (×2), 2, 3.' },
            { do: 'Weights exp(−ΔE/0.5): 1, 3 × 0.135, 2 × 0.018, 0.0003, 0.00005. Sum 1.443.', why: 'exp(−2) = 0.135, exp(−4) = 0.018.' },
            { do: 'P(010) = 1 / 1.443 = 0.693.', why: 'The ground state weight over the sum.' },
          ]}
          answer={<p>About 69% of reads give the answer, even though every run ended in equilibrium with no dynamical error at all. Temperature alone costs about 30%, mostly to the three strings one unit above the ground.</p>}
        />

        <Rail>
          <Takeaway>
            Annealers sweep a transverse field against a programmable Ising
            cost, at finite temperature and with noise, and return samples of
            low-energy strings. Coherent quantum dynamics has been shown; a
            general speedup has not.
          </Takeaway>

          <RealWorld title="How to read a speedup claim">
            Ask three questions: which problem family, which classical method
            it was compared with, and whether the time includes everything
            (embedding, repeated reads, readout). Most disagreements about
            annealing come down to one of the three.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Why does a cold machine help even if the anneal were perfectly slow?"
          answer="A perfectly slow anneal at a temperature still ends in a thermal mixture, not the ground state. The ground state's share is exp(−E₀/kT)/Z, which approaches 1 only when kT is small compared with the gap above the ground state."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-qubo') && (
      <Part
        id="part-qubo"
        index={6}
        eyebrow="QUBO"
        title="A problem becomes an energy, and a constraint becomes a penalty"
        lede="Annealers and adiabatic runs need the problem as a quadratic function of bits. Constraints go in as penalty terms."
      >
        <Split>
        <Prose>
          <p>
            A QUBO (quadratic unconstrained binary optimisation) is the problem
            of minimising
          </p>
          <MathText value="f(x) \;=\; \sum_{i \le j} Q_{ij}\, x_i x_j, \qquad x_i \in \{0, 1\}" display />
          <p>
            Since xᵢ² = xᵢ, the diagonal entries are linear terms. Substituting
            xᵢ = (1 − zᵢ)/2 turns any QUBO into an Ising cost in the spins
            zᵢ = ±1, and replacing zᵢ by Zᵢ gives the diagonal Hamiltonian H<sub>P</sub>.{' '}
            So the two forms are the same problem written in different
            variables. The <LessonLink id="qaoa" /> lesson wrote MaxCut this
            way; this part does two other problems, and{' '}
            <LessonLink id="optimisation_applications" /> writes portfolios
            and travelling salesman tours the same way.
          </p>
          <p>
            Unconstrained means every bit string is allowed. A real problem
            usually forbids some strings, and the forbidden ones are made
            expensive with a penalty. Example: choose exactly one of three
            items worth 3, 2 and 1. Reward each chosen item and add a penalty
            for choosing any number other than one:
          </p>
          <MathText value="f(x) = -3x_1 - 2x_2 - x_3 + P(\textstyle\sum_i x_i - 1)^2" display />
          <p>
            The penalty is zero exactly on the allowed strings. Its size P
            matters. If P is too small, a forbidden string can be cheaper than
            every allowed one: choosing items 1 and 2 earns 5 and pays P. With
            P = 2 the forbidden 110 ties with the right answer 100; any P above
            2 makes 100 the unique minimum. A P far larger than needed works
            too, but it stretches the energy range and so shrinks the gaps the
            machine must resolve.
          </p>
          <p>
            A second example, number partitioning: split {'{2, 3, 4, 5, 6}'}{' '}
            into two sets of equal sum. Give each number a spin zᵢ = ±1 for
            its side; the cost (Σ aᵢzᵢ)² is zero for a perfect split. Fixing
            the first number&apos;s side removes the mirror copy of each
            answer, leaving four qubits. The unique ground state puts{' '}
            {'{2, 3, 5}'} against {'{4, 6}'}, both summing to 10. Its next cost
            is only 4. With the cost divided by 50 to match the size of −ΣXᵢ,
            the annealing path for this instance has a minimum gap of 0.055
            near s = 0.9, which the lab lets you feel.
          </p>
        </Prose>

        <Figure
          id="qubo"
          label="A penalty enforces choose one"
          caption="Set the penalty P and toggle the three bits. The table lists all eight strings by f(x), marks the minimum and says which strings are allowed. At P = 0 the minimum is 111, take everything. At P = 2 the forbidden 110 ties with 100. From P = 3 up, 100 alone is the minimum, at f = −3."
        >
          <AdiaQubo />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Expanding the penalty into Q"
          question="Write f(x) = −3x₁ − 2x₂ − x₃ + 4(x₁ + x₂ + x₃ − 1)² as a QUBO and find its minimum."
          steps={[
            { do: '(x₁ + x₂ + x₃ − 1)² = −(x₁ + x₂ + x₃) + 2(x₁x₂ + x₁x₃ + x₂x₃) + 1.', why: 'Square, then use xᵢ² = xᵢ.' },
            { do: 'Diagonal: Q₁₁ = −7, Q₂₂ = −6, Q₃₃ = −5. Off-diagonal: 8 each. Constant: 4.', why: 'Each diagonal is −wᵢ − P; each pair gets 2P.' },
            { do: 'f(100) = −7 + 4 = −3, f(010) = −2, f(001) = −1, f(110) = −13 + 8 + 4 = −1.', why: 'Add the entries for the bits that are 1.' },
          ]}
          answer={<p>The minimum is −3 at 100: take the item worth 3. The best forbidden string, 110, sits at −1, two units higher. With P = 2 it would have tied.</p>}
        />

        <Rail>
          <Takeaway>
            QUBO and Ising are the same problem in different variables
            (x = (1 − z)/2). A constraint becomes a penalty that is zero on the
            allowed strings and large enough that no forbidden string wins.
          </Takeaway>

          <Trap
            claim="Make the penalty as large as possible to be safe."
            truth="A huge P is correct but costly: hardware has a fixed energy range, so scaling a large P into it squeezes the differences between allowed strings and shrinks the gap. Choose the smallest P that provably works."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="In the partitioning example, what is the cost of putting {2, 3, 4} against {5, 6}?"
          answer="The sums are 9 and 11, so Σ aᵢzᵢ = 9 − 11 = −2 and the cost is (−2)² = 4. That is one of the strings just above the ground state."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-equivalence') && (
      <Part
        id="part-equivalence"
        index={7}
        eyebrow="Equivalence"
        title="Adiabatic computing can do what circuits do, and QAOA sits between them"
        lede="With general enough Hamiltonians, adiabatic and circuit computing simulate each other with polynomial overhead. Annealers use a restricted kind."
      >
        <Split>
        <Prose>
          <p>
            Circuits can simulate adiabatic runs: cut the schedule into short
            steps and apply e<sup>−iH(s)δt</sup> for each, using the methods of the
            Hamiltonian simulation lesson. The cost is polynomial in T and n.
          </p>
          <p>
            The converse is harder and was proved by Dorit Aharonov, Wim van
            Dam, Julia Kempe, Zeph Landau, Seth Lloyd and Oded Regev (2004,
            published 2007). Given any circuit of L gates, they built a path of
            local Hamiltonians whose final ground state is the history state, a
            superposition over the steps of the computation, with a clock
            register recording the step. The gap along the path is at least
            one over a polynomial in L, so the run time is polynomial.
            Measuring the final state finds the clock at the last step with a
            probability that padding the circuit with idle steps makes large,
            and the rest of the register then holds the circuit&apos;s output.
            So adiabatic computing with suitable Hamiltonians is
            polynomially equivalent to the circuit model: it is universal.
          </p>
          <p>
            Annealers are not obviously universal. Their Hamiltonians are
            stoquastic: in the computational basis every off-diagonal entry is
            zero or negative. −ΣXᵢ plus a diagonal cost is stoquastic, and so
            are the Ising, partitioning and search paths in this chapter. A stoquastic ground state can be chosen
            with all amplitudes nonnegative, which lets classical Monte Carlo
            methods sample it without the sign problem in many cases. Bravyi,
            DiVincenzo, Oliveira and Terhal (2008) gave complexity evidence
            that stoquastic Hamiltonians are weaker than general ones. Evidence,
            not proof: no efficient classical simulation of all stoquastic
            adiabatic runs is known either.
          </p>
          <p>
            The <LessonLink id="qaoa" /> of Farhi, Goldstone and Gutmann (2014)
            starts from the same two Hamiltonians and cuts the path into p
            layers, e<sup>−iγₖH<sub>P</sub></sup> then e<sup>−iβₖH₀</sup>.{' '}
            Reading the angles off a slow schedule gives an adiabatic run as p
            grows. QAOA then frees the angles and tunes them, so with few
            layers it can do better than the schedule it came from. The QAOA
            lesson wrote the mixer as B = ΣXᵢ, which is −H₀, so its β has the
            opposite sign to the β here; the circuits are the same.
          </p>
        </Prose>

        <Figure
          id="trotter"
          label="The schedule as layers"
          caption="Drag the number of layers p. The linear schedule of time T = 20 on the three-qubit instance is cut into p layers, with γₖ = sₖ T/p and βₖ = (1 − sₖ) T/p. Few long layers miss badly: p = 10 gives 0.138. From p = 20 (0.913) the layered run tracks the continuous one, 0.946, shown dashed."
        >
          <AdiaTrotter />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Angles for twenty layers"
          question="Cut the T = 20 linear schedule into p = 20 layers. Give the first and last angles and the result."
          steps={[
            { do: 'Each layer spans T/p = 1 of time, at sₖ = (k − ½)/20.', why: 'The midpoint of each slice.' },
            { do: 'First layer: s₁ = 0.025, so γ₁ = 0.025, β₁ = 0.975. Last: s₂₀ = 0.975, γ₂₀ = 0.975, β₂₀ = 0.025.', why: 'γ = s T/p and β = (1 − s) T/p.' },
            { do: 'Simulated success: 0.913, against 0.946 for the continuous run.', why: 'Fig. 7.' },
          ]}
          answer={<p>A depth-20 QAOA circuit with these fixed angles reaches 91.3%. The angles ramp γ up and β down, which is what tuned QAOA angles are often found to do.</p>}
        />

        <Rail>
          <Takeaway>
            Adiabatic computing with general local Hamiltonians is universal
            (Aharonov and coauthors). Annealers use stoquastic Hamiltonians and
            may be weaker. QAOA is a layered, tunable form of the adiabatic
            path.
          </Takeaway>

          <Trap
            claim="Universality means an annealer can run any quantum algorithm efficiently."
            truth="The universality proof needs non-stoquastic, carefully built Hamiltonians with a clock register. A machine limited to a transverse field and an Ising cost is not covered by it."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Why does the layered run in Fig. 7 do badly at p = 10 although the total time is the same?"
          answer={<>Each layer then covers 2 units of time, so splitting e<sup>−iHδt</sup> into e<sup>−iγH<sub>P</sub></sup> e<sup>−iβH₀</sup> makes a large error: the two parts do not commute, and the error of each layer grows as δt². At p = 20 the step is 1 and the run tracks the continuous one.</>}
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
              {RECAP.map((r, i) => (
                <tr key={i}>
                  <th scope="row">{r.claim}</th>
                  <td>{r.rests}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <Rail>
          <Takeaway>
            Adiabatic computing follows a ground state along a path. The
            minimum gap sets the run time, the schedule can adapt to it, and
            the model is equivalent to circuits when its Hamiltonians are
            general enough.
          </Takeaway>

          <SelfCheck
            question="In one sentence: what decides whether an adiabatic run is fast?"
            answer="How the minimum gap along the path shrinks with problem size, since the run time grows roughly as one over that gap squared."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The lab below runs every problem of the chapter: a two-level sweep, the three-qubit Ising instance, the partitioning instance and search over N items, with the run time and the schedule yours to set. Next in the elective is <LessonLink id="measurement_based_computing" />, a model that computes by measurement alone.</>}
        settled={[
          'State the adiabatic theorem and compute a Landau-Zener jump.',
          'Write H(s) and read its spectrum and minimum gap.',
          'Estimate the run time from the gap condition.',
          'Explain the √N local schedule for adiabatic search.',
          'Encode a small problem as a QUBO with a penalty.',
        ]}
        deferred={[
          {
            k: 'Hard instances',
            v: 'For some optimisation families the minimum gap closes exponentially, often at a first-order transition late in the path. Whether other paths or non-stoquastic drivers avoid this is an open research question.',
          },
          {
            k: 'Open systems',
            v: 'A full theory of annealing at a temperature treats the qubits as coupled to a bath. Thermal relaxation can help as well as hurt, and models of it are still being tested against devices.',
          },
          {
            k: 'Other models',
            v: <><LessonLink id="measurement_based_computing" />, next in this elective, computes by measurement alone. The Quantum Optics elective adds <LessonLink id="photonic_computing" />, which computes with light, and <LessonLink id="bosonic_codes" />, which stores a qubit in an oscillator.</>,
          },
          {
            k: 'Further reading',
            v: 'Albash and Lidar, "Adiabatic quantum computation", Reviews of Modern Physics 90, 015002 (2018); Farhi et al., "Quantum computation by adiabatic evolution", arXiv:quant-ph/0001106 (2000); Roland and Cerf, Physical Review A 65, 042308 (2002), for the local schedule; Lucas, "Ising formulations of many NP problems", Frontiers in Physics 2, 5 (2014).',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

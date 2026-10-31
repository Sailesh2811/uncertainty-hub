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
  CodeListing,
} from './Chapter.jsx'
import { useChapterPage } from './useChapterPage.js'
import QtQobj from './figures/QtQobj.jsx'
import QtLevels from './figures/QtLevels.jsx'
import QtRabi from './figures/QtRabi.jsx'
import QtDecay from './figures/QtDecay.jsx'
import QtCavity from './figures/QtCavity.jsx'
import QtVacuumRabi from './figures/QtVacuumRabi.jsx'
import { LISTINGS } from '../../lib/programming/qutipListings.js'
import './chapters.css'

/**
 * Simulating Quantum Systems in QuTiP, QTM 05 Programming for Quantum
 * Technologies (AICTE syllabus line: "Simulating closed and open quantum
 * systems in QuTiP").
 *
 * Follows the QuTiP 5 documentation and its papers: Johansson, Nation and
 * Nori, Comput. Phys. Commun. 183, 1760 (2012) and 184, 1234 (2013), and
 * Lambert et al., QuTiP 5 (arXiv:2412.04705).
 *
 * Every program below was run in the sandboxed worker
 * (backend/app/services/executor_worker.py) with QuTiP 5.3, and its output
 * is pasted as printed. lib/programming/qutipChecks.js recomputes each
 * printed number from a closed form, and the chapter test holds the two
 * equal. Units are ħ = 1 throughout.
 *
 * Nine parts on four pages:
 *
 *  - 01 states and operators are Qobj: data, shape, dims.
 *  - 02 several systems: tensor, ptrace.
 *  - 03 a Hamiltonian and its eigenstates.
 *  - 04 closed evolution with sesolve: a Rabi oscillation.
 *  - 05 open evolution with mesolve: T1 and T2.
 *  - 06 a damped cavity, and truncation.
 *  - 07 two coupled systems: Jaynes-Cummings.
 *  - 08 habits that keep a simulation honest.
 *  - 09 the chapter on one page.
 */

const FIGURES = ['qobj', 'levels', 'rabi', 'decay', 'cavity', 'vacuum-rabi']

const L = (key) => <CodeListing {...LISTINGS[key]} />

const RECORD = [
  { k: 'Assumes', v: <>Python and numpy from <LessonLink id="python_and_algorithms" />; kets, operators and the Schrödinger equation from <LessonLink id="postulates_and_dirac" />; ladder operators from <LessonLink id="quantum_harmonic_oscillator" />; T1, T2 and the Lindblad equation from <LessonLink id="open_quantum_systems" />.</> },
  { k: 'Figures', v: '6, each computed from the numbers it shows, and 10 programs with their real output' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'Five programs to finish and run, and a knowledge check' },
]

const RECAP = [
  { claim: 'A Qobj holds a matrix of numbers and its dims. basis(2, 0) is a ket with dims [[2], [1]]; dag() makes the bra; expect(A, ψ) is ⟨ψ|A|ψ⟩.', rests: '⟨Z⟩ = 1 in |0⟩, ⟨Z⟩ = 0 and ⟨X⟩ = 1 in |+⟩ (Fig. 1).' },
  { claim: 'tensor builds composite states and operators, and ptrace keeps one subsystem. The dims record where each subsystem sits.', rests: 'Half of a Bell pair is I/2, with 1 bit of entropy.' },
  { claim: 'H.eigenstates() returns energies lowest first. For (Δ/2)σz + (Ω/2)σx the gap is √(Δ² + Ω²).', rests: 'Δ = 3, Ω = 4 give ∓2.5, a gap of 5, and 0.8 of |1⟩ in the ground state (Fig. 2).' },
  { claim: 'sesolve integrates the Schrödinger equation. A resonant drive gives P(1) = sin²(Ωt/2); detuning lowers the peak to Ω²/(Ω² + Δ²).', rests: 'Ω = 2π gives 0, 0.5, 1, 0.5, 0 at quarter periods; Δ = Ω peaks at 0.5 (Fig. 3).' },
  { claim: 'mesolve adds collapse operators. √(1/T1) destroy(2) relaxes the qubit and √(1/(2Tφ)) σz dephases it, so 1/T2 = 1/(2T1) + 1/Tφ.', rests: 'T1 = 10, Tφ = 20 from |+⟩: P(1) 0.5, 0.184, 0.068 and ⟨X⟩ 1, 0.368, 0.135 (Fig. 4).' },
  { claim: 'A cavity is cut at N levels. The cut must hold the state, and the answer must stop changing when N grows.', rests: 'qt.coherent(N, 2) gives ⟨n⟩ 1.721, 3.193, 3.989, 4.0 for N = 3, 5, 10, 20 (Fig. 5).' },
  { claim: 'A qubit coupled to a cavity on resonance swaps one excitation back and forth: P(e) = cos²(g√(n + 1) t).', rests: 'g = 2π × 0.25 from |0, e⟩ gives 1, 0.5, 0, 0.5, 1; a cut with no room for the photon freezes it (Fig. 6).' },
]

export default function QutipChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('qutip_simulations', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="qutip_simulations"
        title="Simulating Quantum Systems in QuTiP"
        lede="QuTiP is a Python library for the quantum mechanics of small systems: a qubit, a cavity, a few of each coupled together. This lesson writes the states, operators and equations of the earlier lessons as short QuTiP programs, runs them, and checks every printed number against a formula you already know."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Build kets, bras and operators as Qobj objects and read their dims.</li>
            <li>Combine systems with tensor and keep one with ptrace.</li>
            <li>Find the energy levels of a Hamiltonian with eigenstates.</li>
            <li>Simulate a closed system with sesolve and check it against the Rabi formula.</li>
            <li>Simulate an open system with mesolve and read off T1 and T2.</li>
            <li>Choose a truncation for a cavity and show that it has converged.</li>
            <li>Simulate a qubit coupled to a cavity.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-qobj') && (
      <Part
        id="part-qobj"
        index={1}
        eyebrow="States and operators"
        title="Everything is a Qobj"
        lede="QuTiP stores every ket, bra and operator as one kind of object, and that object knows which system it belongs to."
      >
        <Split>
        <Prose>
          <p>
            QuTiP stands for Quantum Toolbox in Python. It is a library: a
            collection of Python functions you import and call. You write the
            state and the Hamiltonian of a small quantum system, and QuTiP
            solves the equations that say how the state changes. It runs on
            numpy and scipy, so everything is ordinary Python.
          </p>
          <p>
            Every quantum object in QuTiP is a Qobj, short for quantum object.
            A Qobj holds three things. The first is a matrix of complex
            numbers. The second is its type: a ket (a column), a bra (a row)
            or an operator (a square matrix). The third is its dims, a short
            list that says how the matrix is built from smaller systems.
          </p>
          <p>
            The function basis(N, k) makes the ket with N entries and a 1 in
            position k. So basis(2, 0) is |0⟩ and basis(2, 1) is |1⟩. Adding
            kets adds their numbers, and the method unit() divides by the
            length, so the sum has length 1. The method dag(), for dagger,
            takes the conjugate transpose and turns a ket into its bra.
          </p>
          <p>
            Operators come ready made. sigmax(), sigmay() and sigmaz() are the
            Pauli matrices X, Y and Z, and qeye(N) is the N × N identity. The
            function expect(A, ψ) returns the expectation value ⟨ψ|A|ψ⟩, the
            average result of measuring A many times in the state ψ.
          </p>
        </Prose>

        <Figure
          id="qobj"
          label="A Qobj: numbers, shape and dims"
          caption="Pick an object. The matrix is its numbers, and the line underneath is what QuTiP printed for its type, shape and dims. A ket is a column and its bra is a row. An operator is square. The two-qubit ket has four numbers, and its dims [[2, 2], [1]] record that they belong to two systems of two levels."
        >
          <QtQobj />
        </Figure>
        </Split>

        <Split lean>
        {L('qobj')}

        <Rail>
          <Takeaway>
            A Qobj is a matrix plus its dims. basis(N, k) makes a ket, dag()
            makes the bra, and expect(A, ψ) gives ⟨ψ|A|ψ⟩.
          </Takeaway>

          <Trap
            claim="basis(2, 1) is the state with σz = +1."
            truth="basis(2, 0) is |0⟩, and sigmaz() gives +1 on it. basis(2, 1) is |1⟩, with σz = −1. The program prints ⟨Z⟩ = 1.0 for ket0."
          />
        </Rail>
        </Split>

        <Worked
          title="Reading the program's output"
          question="The first program prints six lines. Explain each from what you know about |0⟩, |+⟩, X and Z."
          steps={[
            { do: 'plus has dims [[2], [1]] and shape (2, 1).', why: 'One two-level system, stored as a column.' },
            { do: 'Its bra has shape (1, 2).', why: 'dag() turns the column into a row.' },
            { do: 'sigmaz() is (2, 2) and Hermitian, so isherm is True.', why: 'Observables are Hermitian operators.' },
            { do: '⟨0|Z|0⟩ = 1.', why: 'Z gives +1 on |0⟩.' },
            { do: '⟨+|Z|+⟩ = ½(1) + ½(−1) = 0, and ⟨+|X|+⟩ = 1.', why: '|+⟩ is an equal mix of the Z outcomes and the +1 state of X.' },
          ]}
          answer={<p>Every printed number is one you could compute by hand. That is the habit this lesson builds: run the program, then check the output against a result you trust.</p>}
        />

        <SelfCheck
          question="What does qt.expect(qt.sigmaz(), qt.basis(2, 1)) return?"
          answer="−1. basis(2, 1) is |1⟩, and Z gives −1 on |1⟩."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-tensor') && (
      <Part
        id="part-tensor"
        index={2}
        eyebrow="Several systems"
        title="tensor builds, ptrace takes apart"
        lede="Two qubits are one system with four levels, and QuTiP keeps track of which level belongs to which qubit."
      >
        <Split>
        <Prose>
          <p>
            The state of two systems together is the tensor product of their
            states, as in the <LessonLink id="tensor_products" /> lesson. In
            QuTiP the function tensor(A, B) builds it. The order matters: the
            first argument is the first system. So tensor(basis(2, 0),
            basis(2, 1)) is |0⟩ ⊗ |1⟩ = |01⟩.
          </p>
          <p>
            An operator on one qubit of a pair must also be a tensor product.
            Z on the first qubit and nothing on the second is Z ⊗ I, written
            tensor(sigmaz(), qeye(2)). Forgetting the identity is a common
            error. QuTiP then refuses to multiply a two-level operator into a
            four-level state, because their dims do not match.
          </p>
          <p>
            The partial trace goes the other way. ptrace(k) keeps subsystem k
            and averages over the rest. The result is the density matrix of
            subsystem k alone, as in the <LessonLink id="density_matrices" />{' '}
            lesson. For half of a Bell pair it is I/2: a fully mixed qubit.
            Its von Neumann entropy, from <code>entropy_vn</code>, is 1 bit when you ask for
            base 2.
          </p>
        </Prose>

        {L('tensor')}
        </Split>

        <Split lean>
        <Worked
          title="Z on each qubit of |01⟩"
          question="For ψ = |01⟩, what are ⟨Z ⊗ I⟩ and ⟨I ⊗ Z⟩, and why does the program print them in that order?"
          steps={[
            { do: 'Z ⊗ I reads the first qubit, which is |0⟩: +1.', why: 'The first factor of the tensor acts on the first system.' },
            { do: 'I ⊗ Z reads the second qubit, which is |1⟩: −1.', why: 'The identity leaves the first qubit alone.' },
          ]}
          answer={<p>The program prints 1.0 −1.0. If the two numbers came out swapped, the ordering of tensor would be the first thing to check.</p>}
        />

        <Rail>
          <Takeaway>
            tensor(A, B) puts A on the first system and B on the second. An
            operator on one qubit of a pair needs qeye on the other. ptrace(k)
            keeps system k.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="What are the dims of tensor(basis(2, 0), basis(3, 0))?"
          answer="[[2, 3], [1]]: a ket of a two-level system followed by a three-level system, with 6 numbers in all."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-hamiltonian') && (
      <Part
        id="part-hamiltonian"
        index={3}
        eyebrow="Hamiltonians"
        title="A Hamiltonian and its energy levels"
        lede="A Hamiltonian is an operator like any other, and eigenstates() returns its energy levels and the states that have them."
      >
        <Split>
        <Prose>
          <p>
            The Hamiltonian H is the operator for energy. Its eigenvalues are
            the energies the system can have, and its eigenvectors are the
            stationary states, as in the{' '}
            <LessonLink id="postulates_and_dirac" /> lesson. QuTiP works with
            ħ = 1, so an energy is written as an angular frequency, and time
            is measured in the matching unit.
          </p>
          <p>
            A qubit driven near resonance and viewed in the frame that rotates
            with the drive has the Hamiltonian
          </p>
          <MathText value="H = \tfrac{\Delta}{2}\,\sigma_z + \tfrac{\Omega}{2}\,\sigma_x" display />
          <p>
            Here Δ is the detuning, the difference between the qubit and drive
            frequencies, and Ω is the Rabi frequency, set by the drive
            strength. Built from Qobj operators, this is one line of Python.
          </p>
          <p>
            The method H.eigenstates() returns two lists: the energies, lowest
            first, and the matching states. For this H the energies are
          </p>
          <MathText value="E_\pm = \pm\tfrac{1}{2}\sqrt{\Delta^2 + \Omega^2}" display />
          <p>
            so the gap between them is √(Δ² + Ω²). The drive mixes |0⟩ and
            |1⟩, and the ground state of H has weight (1 + Δ/E)/2 on |1⟩,
            where E is the gap.
          </p>
        </Prose>

        <Figure
          id="levels"
          label="Energy levels of a driven qubit"
          caption="The two curves are the energies H.eigenstates() returns, with Ω = 4, as Δ moves. The dashed lines are ±Δ/2, the levels with no drive. The drive pushes the levels apart, so they never cross: the smallest gap is Ω, at Δ = 0. At Δ = 3 the gap is 5, as the program prints."
        >
          <QtLevels />
        </Figure>
        </Split>

        <Split lean>
        {L('levels')}

        <Rail>
          <Takeaway>
            H.eigenstates() gives the energies lowest first. For (Δ/2)σz +
            (Ω/2)σx they are ∓½√(Δ² + Ω²).
          </Takeaway>

          <Trap
            claim="The gap is Δ + Ω."
            truth="σz and σx do not commute, so their eigenvalues do not add. The gap is √(Δ² + Ω²): 5 for Δ = 3 and Ω = 4, not 7."
          />
        </Rail>
        </Split>

        <Worked
          title="The ground state at Δ = 3, Ω = 4"
          question="Check the three printed numbers by hand."
          steps={[
            { do: 'E = √(9 + 16) = 5, so the energies are −2.5 and +2.5.', why: 'E± = ±½√(Δ² + Ω²).' },
            { do: 'The gap is 2.5 − (−2.5) = 5.', why: 'The difference of the two eigenvalues.' },
            { do: 'Weight on |1⟩ in the ground state: (1 + 3/5)/2 = 0.8.', why: 'With Δ > 0, |1⟩ has the lower bare energy, −Δ/2.' },
          ]}
          answer={<p>The program prints [−2.5, 2.5], 5.0 and 0.8, the same numbers.</p>}
        />

        <SelfCheck
          question="At Δ = 0 and Ω = 4, what are the energies, and what is the weight of |1⟩ in the ground state?"
          answer="±2, a gap of 4. The weight is (1 + 0)/2 = 0.5: the ground state is an equal superposition, |−⟩ for this sign of the drive."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-sesolve') && (
      <Part
        id="part-sesolve"
        index={4}
        eyebrow="Closed evolution"
        title="sesolve: a Rabi oscillation"
        lede="sesolve integrates the Schrödinger equation and reports the expectation values you ask for, at the times you ask for."
      >
        <Split>
        <Prose>
          <p>
            A closed system changes by the Schrödinger equation, i dψ/dt = Hψ
            with ħ = 1. The function <code>sesolve(H, ψ0, times, e_ops)</code> solves it
            numerically. ψ0 is the starting state. times is a list of the
            moments you want results for. <code>e_ops</code> is a list of operators whose
            expectation values QuTiP should record at each of those moments.
          </p>
          <p>
            The result has an attribute expect. expect[0] is the list of
            values for the first operator in <code>e_ops</code>, one per time. To record
            the probability of |1⟩, pass the projector |1⟩⟨1|, built as
            basis(2, 1) * basis(2, 1).dag().
          </p>
          <p>
            Drive the qubit on resonance, Δ = 0, starting in |0⟩. The exact
            answer is
          </p>
          <MathText value="P_1(t) = \sin^2\!\left(\tfrac{\Omega t}{2}\right)" display />
          <p>
            With Ω = 2π, one full cycle takes one time unit. P(1) is 0.5 at
            t = 0.25, reaches 1 at t = 0.5 and is back to 0 at t = 1. With a
            detuning Δ, the oscillation runs at the generalised Rabi frequency
            Ω<sub>R</sub> = √(Ω² + Δ²), and its peak falls to Ω²/(Ω² + Δ²).
          </p>
        </Prose>

        <Figure
          id="rabi"
          label="P(1) under a drive, for several detunings"
          caption="Ω = 2π. The curve is the closed form (Ω²/ΩR²) sin²(ΩR t/2). The open circles are what the program printed on resonance. Choose Δ = Ω: the peak falls to 0.5 and arrives sooner, at t = 0.354, because ΩR is larger. The circles stay where they are, so they sit on the curve only when Δ = 0."
        >
          <QtRabi />
        </Figure>
        </Split>

        <Split lean>
        {L('rabi')}

        <Rail>
          <Takeaway>
            sesolve returns result.expect, one list per operator in its
            list of expectation operators. On resonance P(1) = sin²(Ωt/2); off resonance the peak
            is Ω²/(Ω² + Δ²).
          </Takeaway>

          <RealWorld title="Calibrating a π pulse">
            A real qubit is calibrated the same way: drive it for a range of
            times, record P(1), and fit a sine. The time of the first peak is
            the π pulse, the gate that takes |0⟩ to |1⟩. The{' '}
            <LessonLink id="pulse_level_control" /> lesson does this on
            hardware.
          </RealWorld>
        </Rail>
        </Split>

        <Worked
          title="A drive detuned by Δ = Ω"
          question="With Ω = 2π and Δ = Ω, when does P(1) first peak, and how high?"
          steps={[
            { do: 'ΩR = √(Ω² + Ω²) = √2 × 2π = 8.886.', why: 'The generalised Rabi frequency.' },
            { do: 'The first peak is at t = π/ΩR = 0.354.', why: 'sin²(ΩR t/2) first reaches its top when ΩR t/2 = π/2.' },
            { do: 'Its height is Ω²/(2Ω²) = 0.5.', why: 'The contrast Ω²/(Ω² + Δ²).' },
          ]}
          answer={<p>P(1) peaks at 0.5 at t = 0.354. Running sesolve with the detuning term added prints 0.354 0.5. The guided experiment in the lab asks you to try it.</p>}
        />

        <SelfCheck
          question="If you halve the drive to Ω = π on resonance, when does P(1) first reach 1?"
          answer="At t = π/Ω = 1. Half the drive strength takes twice as long."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-mesolve') && (
      <Part
        id="part-mesolve"
        index={5}
        eyebrow="Open evolution"
        title="mesolve: relaxation and dephasing"
        lede="An open system needs a density matrix and collapse operators, and mesolve takes both."
      >
        <Split>
        <Prose>
          <p>
            A qubit that loses energy to its surroundings is not a closed
            system. Its state is a density matrix ρ, and it follows the
            Lindblad master equation of the{' '}
            <LessonLink id="open_quantum_systems" /> lesson:
          </p>
          <MathText value="\dot\rho = -i[H, \rho] + \sum_k \left(C_k \rho C_k^\dagger - \tfrac{1}{2}\{C_k^\dagger C_k, \rho\}\right)" display />
          <p>
            Each C<sub>k</sub> is a collapse operator. It names one way the
            environment acts on the system, and its size sets the rate.
            <code>mesolve(H, ρ0, times, c_ops, e_ops)</code> solves this equation. It
            takes a ket or a density matrix as the start, and <code>c_ops</code> is the
            list of collapse operators.
          </p>
          <p>
            Two operators cover a qubit. Energy relaxation at rate 1/T1 is
            √(1/T1) a, where a = destroy(2) takes |1⟩ to |0⟩. Pure dephasing
            at rate 1/Tφ is √(1/(2Tφ)) σz; the factor 2 is there because σz
            changes the sign of the coherence, which doubles its rate. With
            both, the populations relax as e<sup>−t/T1</sup> and the coherence
            as e<sup>−t/T2</sup>, where 1/T2 = 1/(2T1) + 1/Tφ.
          </p>
        </Prose>

        <Figure
          id="decay"
          label="What mesolve returns for a qubit in |+⟩"
          caption="P(1) (accent) falls as ½exp(−t/T1). ⟨X⟩ (cyan), the coherence, falls as exp(−t/T2). At T1 = 10 and Tφ = 20 the dots are the six numbers the program printed, on the curves. Lengthen Tφ: only the cyan curve moves, because dephasing does not move population."
        >
          <QtDecay />
        </Figure>
        </Split>

        <Split lean>
        {L('decay')}

        <Rail>
          <Takeaway>
            mesolve takes collapse operators: √(1/T1) destroy(2) for
            relaxation, √(1/(2Tφ)) σz for dephasing. Then 1/T2 = 1/(2T1) +
            1/Tφ.
          </Takeaway>
        </Rail>
        </Split>

        <Split lean>
        {L('lowering')}

        <Rail>
          <Trap
            claim="sigmam() is the qubit's lowering operator."
            truth="Not with basis(2, 0) as |0⟩. QuTiP's sigmam() follows the spin convention and takes basis(2, 0) to basis(2, 1). The program shows it: sigmam() sends |1⟩ to zero. Use destroy(2), which takes |1⟩ to |0⟩, or a decay term would pump the qubit up."
          />
        </Rail>
        </Split>

        <Worked
          title="Checking the six printed numbers"
          question="T1 = 10, Tφ = 20, starting in |+⟩. Predict P(1) and ⟨X⟩ at t = 0, 10 and 20."
          steps={[
            { do: '1/T2 = 1/20 + 1/20 = 0.1, so T2 = 10.', why: '1/T2 = 1/(2T1) + 1/Tφ.' },
            { do: 'P(1) = 0.5 exp(−t/10): 0.5, 0.184, 0.068.', why: '|+⟩ starts half excited, and the population relaxes at 1/T1.' },
            { do: '⟨X⟩ = exp(−t/10): 1, 0.368, 0.135.', why: 'The coherence relaxes at 1/T2.' },
          ]}
          answer={<p>All six match the output. Here T2 = T1 only because these particular T1 and Tφ were chosen; in general T2 can be anything up to 2T1.</p>}
        />

        <SelfCheck
          question="Remove the dephasing operator, keeping T1 = 10. What is T2 now, and what is ⟨X⟩ at t = 20?"
          answer="T2 = 2T1 = 20, so ⟨X⟩ = exp(−20/20) = e⁻¹ = 0.368."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-cavity') && (
      <Part
        id="part-cavity"
        index={6}
        eyebrow="A damped cavity"
        title="Infinitely many levels, cut to a few"
        lede="A cavity has a level for every photon number, and a computer can hold only some of them."
      >
        <Split>
        <Prose>
          <p>
            A cavity, or a microwave resonator, is a harmonic oscillator. Its
            levels are |0⟩, |1⟩, |2⟩ and on without end, one for each photon
            number, as in the <LessonLink id="quantum_harmonic_oscillator" />{' '}
            lesson. A computer must stop somewhere. destroy(N) is the lowering
            operator a cut to N levels, photon numbers 0 to N − 1. This cut is
            called the truncation.
          </p>
          <p>
            A coherent state |α⟩ is the state a classical drive leaves in a
            cavity. Its photon number is spread out, with mean ⟨n⟩ = |α|².
            coherent(N, α) builds it in the cut space. When the cavity leaks
            photons at rate κ, the collapse operator is √κ a, and the mean
            photon number decays as
          </p>
          <MathText value="\langle n \rangle(t) = |\alpha|^2 e^{-\kappa t}" display />
          <p>
            With α = 2 and κ = 0.5 that is 4, then 2.426 at t = 1, 1.472 at
            t = 2 and 0.541 at t = 4. The program cuts the cavity at N = 15
            and prints exactly these numbers.
          </p>
          <p>
            Is 15 enough? The cut must hold almost all of the state. A
            coherent state with α = 2 puts a weight of 0.371 on photon numbers
            5 and above, so N = 5 is far too small. Past 15 the weight is
            below 10<sup>−4</sup>, too little to change three printed
            decimals.
          </p>
        </Prose>

        <Figure
          id="cavity"
          label="How many levels a coherent state needs"
          caption="Each bar is ⟨n⟩ of qt.coherent(N, α) for a cut at N levels, computed the way QuTiP builds the state. The dashed line is the true |α|². Small cuts fall well short: α = 2 gives 1.721 at N = 3 and 3.193 at N = 5. The bars reach the line once the cut holds nearly all of the Poisson weight. A larger α needs a larger cut."
        >
          <QtCavity />
        </Figure>
        </Split>

        <Split lean>
        {L('cavity')}

        <Rail>
          <Takeaway>
            destroy(N) cuts the cavity at N levels. A coherent state leaks as
            ⟨n⟩ = |α|² exp(−κt). Pick N so the state fits, then check it.
          </Takeaway>
        </Rail>
        </Split>

        <Split lean>
        {L('truncation')}

        <Rail>
          <Trap
            claim="A small cut only loses the tail of the state."
            truth="qt.coherent builds the state inside the cut space, so a small cut changes the whole state, not only its tail. At N = 5 the mean photon number is 3.193 instead of 4, and nothing in the output warns you."
          />
        </Rail>
        </Split>

        <Worked
          title="A cavity that leaks"
          question="α = 2 and κ = 0.5. Predict ⟨n⟩ at t = 1, 2 and 4, and say how long the photon number takes to halve."
          steps={[
            { do: '⟨n⟩(1) = 4exp(−0.5) = 2.426.', why: '⟨n⟩ = |α|² exp(−κt).' },
            { do: '⟨n⟩(2) = 4exp(−1) = 1.472 and ⟨n⟩(4) = 4exp(−2) = 0.541.', why: 'The same formula at later times.' },
            { do: 'Half-life: ln 2 / κ = 1.386.', why: 'Solve exp(−κt) = ½.' },
          ]}
          answer={<p>The output is [4.0, 2.426, 1.472, 0.541], as predicted. The amplitude α itself decays at κ/2, half the rate of the photon number.</p>}
        />

        <SelfCheck
          question="A coherent state with α = 3 has ⟨n⟩ = 9. Would N = 15 still be a safe cut?"
          answer="Probably not. Its photon number is spread around 9 with a width of about 3, so a cut at 15 is only two widths above the mean. Raise N until the printed answer stops changing; Fig. 5 shows the bars for α = 3."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-jc') && (
      <Part
        id="part-jc"
        index={7}
        eyebrow="Coupled systems"
        title="A qubit in a cavity"
        lede="Put the two pieces together with tensor, and a qubit and a cavity trade one quantum of energy back and forth."
      >
        <Split>
        <Prose>
          <p>
            A qubit coupled to a cavity is the Jaynes-Cummings model. It is
            the basic model of cavity quantum electrodynamics, and of a
            superconducting qubit beside its readout resonator. When the
            qubit and the cavity have the same frequency, and in the frame
            that rotates with both, the Hamiltonian is
          </p>
          <MathText value="H = g\,(a^\dagger \sigma + a\,\sigma^\dagger)" display />
          <p>
            Here g is the coupling strength, a lowers the cavity and σ lowers
            the qubit. The first term moves the qubit down and puts a photon
            in the cavity. The second does the reverse.
          </p>
          <p>
            In QuTiP each operator is a tensor product over both systems:
            a = tensor(destroy(N), qeye(2)) acts on the cavity, and σ =
            tensor(qeye(N), destroy(2)) acts on the qubit. Start the qubit
            excited with no photons, |0, e⟩. The energy swaps into the cavity
            and back:
          </p>
          <MathText value="P_e(t) = \cos^2(g t)" display />
          <p>
            This is the vacuum Rabi oscillation. With n photons already
            present it runs faster, as cos²(g√(n + 1) t), because a† on |n⟩
            gives a factor √(n + 1).
          </p>
        </Prose>

        <Figure
          id="vacuum-rabi"
          label="Vacuum Rabi oscillation, with and without enough levels"
          caption="g = 2π × 0.25, and the qubit starts excited with n photons in the cavity. With a cut of n + 3 levels, P(e) follows cos²(g√(n + 1) t), faster for more photons. Choose the cut N = n + 1: the level the photon would go to is missing, the qubit cannot emit, and the curve stays at 1. The program runs without any error either way."
        >
          <QtVacuumRabi />
        </Figure>
        </Split>

        <Split lean>
        {L('jc')}

        <Rail>
          <Takeaway>
            Build coupled systems with tensor on every operator. On resonance
            a qubit and a cavity swap one excitation: P(e) = cos²(g√(n + 1) t).
          </Takeaway>

          <RealWorld title="Where the model is used">
            The Jaynes-Cummings model describes atoms in optical cavities and
            superconducting qubits coupled to resonators. When the qubit is
            far from the cavity frequency, the same model gives the
            dispersive shift used to read a qubit out, as in the{' '}
            <LessonLink id="approximation_methods" /> lesson.
          </RealWorld>
        </Rail>
        </Split>

        <Worked
          title="Reading the swap"
          question="With g = 2π × 0.25 and the start |0, e⟩, check the printed P(e) and photon numbers at t = 0, 0.5, 1, 1.5 and 2."
          steps={[
            { do: 'g t at those times is 0, π/4, π/2, 3π/4, π.', why: 'g = π/2.' },
            { do: 'cos² of those is 1, 0.5, 0, 0.5, 1.', why: 'P(e) = cos²(gt).' },
            { do: '⟨n⟩ = 1 − P(e): 0, 0.5, 1, 0.5, 0.', why: 'One excitation is shared, so the two add to 1.' },
          ]}
          answer={<p>Both printed lines match. At t = 1 the excitation is entirely in the cavity, one photon and a qubit in its ground state.</p>}
        />

        <SelfCheck
          question="If you double g, at what time is the excitation first entirely in the cavity?"
          answer="At t = 0.5. P(e) = cos²(gt) first reaches 0 at gt = π/2, so doubling g halves the time."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-habits') && (
      <Part
        id="part-habits"
        index={8}
        eyebrow="Good practice"
        title="Habits that keep a simulation honest"
        lede="A simulation that runs is not a simulation that is right. Four habits catch most of the difference."
      >
        <Split>
        <Prose>
          <p>
            <b>Check a case you can solve.</b> Every program in this lesson
            was checked against a closed form: a Rabi formula, an exponential
            decay, cos²(gt). Before you trust a new simulation, run it where
            you know the answer.
          </p>
          <p>
            <b>Check the truncation.</b> Raise N until the answer stops
            changing at the precision you report. The program beside this
            text starts one photon and an excited qubit, so it needs room for
            two photons. At N = 2 it is wrong and silent. At N = 3 and N = 4
            it prints the same number, 0.197, so N = 3 is enough.
          </p>
          <p>
            <b>Choose times and units with care.</b> The times list sets only
            where results are reported, not the solver&apos;s internal steps.
            A list too coarse to show an oscillation hides it. With ħ = 1,
            every frequency is an angular frequency: a drive of 1 MHz is
            Ω = 2π × 1 per microsecond.
          </p>
          <p>
            <b>Know the solver&apos;s tolerance.</b> sesolve and mesolve stop
            when their error estimate is small, not zero. That is why the
            programs here round to three decimals. A result that changes in
            the fourth decimal between runs or versions is still the same
            result.
          </p>
        </Prose>

        {L('convergence')}
        </Split>

        <Split lean>
        <Worked
          title="Why N = 2 fails here"
          question="The start is |1, e⟩. Which state does it couple to, and why is it missing at N = 2?"
          steps={[
            { do: 'The term a†σ takes |1, e⟩ to |2, g⟩.', why: 'The qubit drops and adds a second photon.' },
            { do: 'N = 2 keeps photon numbers 0 and 1 only.', why: 'destroy(N) has levels 0 to N − 1.' },
            { do: 'With N = 3: cos²(g√2 × 0.5) = 0.197.', why: 'P(e) = cos²(g√(n + 1) t) with n = 1.' },
          ]}
          answer={<p>At N = 2 the coupling has nothing to reach, so P(e) stays 1.0. The convergence check, two cuts agreeing, is what exposes it.</p>}
        />

        <Rail>
          <Takeaway>
            Test against a known case, raise N until the answer stops
            changing, report times fine enough to resolve the dynamics, and
            remember ħ = 1 means angular frequencies.
          </Takeaway>

          <Trap
            claim="If the program ran without an error, the answer is right."
            truth="A truncation that is too small, a missing qeye, or a frequency in hertz instead of radians per unit time all run without complaint. Only a check against something you know catches them."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A drive is 5 MHz and you measure time in microseconds. What number do you put for Ω in H = (Ω/2)σx?"
          answer="Ω = 2π × 5 = 31.4 per microsecond. With ħ = 1 the Hamiltonian takes angular frequencies, so a frequency in hertz must be multiplied by 2π."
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
        lede="Seven claims, each next to the program output or figure that supports it."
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
            Qobj for states and operators, tensor and ptrace for composites,
            eigenstates for levels, sesolve for closed systems, mesolve with
            collapse operators for open ones. Check every result against a
            case you can solve, and check every truncation.
          </Takeaway>

          <SelfCheck
            question="A qubit with T1 = 50 and no pure dephasing starts in |+⟩. What does mesolve give for ⟨X⟩ at t = 100?"
            answer="T2 = 2T1 = 100, so ⟨X⟩ = exp(−100/100) = e⁻¹ = 0.368."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below has five short QuTiP programs to finish and run on the server: a state, a Hamiltonian&apos;s levels, a Rabi oscillation, a T1 decay and a truncation check. Each says whether your output matches. Next in the course is <LessonLink id="cirq_and_pennylane" />, which writes circuits in two more frameworks.</>}
        settled={[
          'Build kets, bras and operators and read their dims.',
          'Combine systems with tensor and reduce them with ptrace.',
          'Find energy levels with eigenstates.',
          'Simulate a closed system with sesolve and an open one with mesolve.',
          'Choose and check a truncation.',
          'Simulate a qubit coupled to a cavity.',
        ]}
        deferred={[
          {
            k: 'Time-dependent drives',
            v: 'QuTiP also accepts Hamiltonians that change in time, written as a list of operators and coefficient functions. They are how shaped pulses are simulated; the QuTiP documentation on time-dependent systems covers them.',
          },
          {
            k: 'Larger systems',
            v: <>A Qobj stores the whole matrix, so the cost grows as the dimension squared or worse. Many qubits call for circuit simulators instead, as in the <LessonLink id="qasm_and_qiskit" /> lesson, or for methods that never store the full state.</>,
          },
          {
            k: 'Further reading',
            v: 'The QuTiP 5 documentation, qutip.org, in particular the guides to states and operators and to the master equation solver. J. R. Johansson, P. D. Nation and F. Nori, Computer Physics Communications 183, 1760 (2012) and 184, 1234 (2013). N. Lambert et al., QuTiP 5: The Quantum Toolbox in Python, arXiv:2412.04705.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

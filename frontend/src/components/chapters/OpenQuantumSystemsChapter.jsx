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
import OsClosedOpen from './figures/OsClosedOpen.jsx'
import OsEnvironment from './figures/OsEnvironment.jsx'
import OsPointer from './figures/OsPointer.jsx'
import OsTerms from './figures/OsTerms.jsx'
import OsDecay from './figures/OsDecay.jsx'
import OsRamsey from './figures/OsRamsey.jsx'
import OsSteady from './figures/OsSteady.jsx'
import './chapters.css'

/**
 * Open Quantum Systems, QTM 02 Principles of Quantum Mechanics (AICTE
 * syllabus line: "limits of closed systems and basic open systems").
 *
 * Follows Nielsen and Chuang, Sections 8.2 to 8.4 (environments, the
 * operator-sum form, decoherence examples, master equations), and Breuer and
 * Petruccione, Section 3.2 (quantum Markovian master equations). The Kraus
 * and environment pictures are taught in quantum_channels; this chapter
 * links to them and goes on to the equation of motion.
 *
 * Eight parts on four pages:
 *
 *  - 01 what a closed system cannot describe: a unitary keeps purity.
 *  - 02 system plus environment, then a partial trace: overlap cos θ.
 *  - 03 decoherence: many weak kicks, exponential loss, pointer states.
 *  - 04 the Lindblad equation, its jump and no-jump terms.
 *  - 05 T1, T2 and Tφ from the closed-form solution.
 *  - 06 how T1, T2 and T2* are measured: inversion recovery, Ramsey, echo.
 *  - 07 a driven, damped qubit: Bloch equations, RK4, the steady state,
 *       relaxation to the Gibbs state.
 *  - 08 the chapter on one page.
 *
 * Every number comes from lib/qm/openSystems.js; the chapter test pins the
 * worked examples against it.
 */

const FIGURES = ['closed', 'environment', 'pointer', 'terms', 'decay', 'ramsey', 'steady']

const RECORD = [
  { k: 'Assumes', v: <>The <LessonLink id="density_matrices" /> lesson (ρ, purity, the Bloch ball, the partial trace) and the <LessonLink id="differential_equations" /> lesson (exponential decay, RK4).</> },
  { k: 'Figures', v: '7, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'A closed system evolves by a unitary, which keeps purity Tr ρ² fixed. A qubit that relaxes or dephases loses purity, so it is not closed.', rests: 'Tr (UρU†)² = Tr ρ². A qubit in |1⟩ with T1 = 50 µs has purity 0.535 after 50 µs (Fig. 1).' },
  { claim: 'Coupling to an environment and tracing it out multiplies the coherence by the overlap ⟨E0|E1⟩ of the two environment states.', rests: 'One environment qubit turned by 60° leaves |ρ01| = 0.25 and purity 0.625; by 90°, 0 and 0.5 (Fig. 2).' },
  { claim: 'Many weak interactions make the coherence decay exponentially. States of the basis the environment reads, the pointer states, are untouched.', rests: 'cosⁿ θ ≈ exp(−nθ²/2): 100 kicks of 10° leave 0.108 of the 0.5 (Fig. 3).' },
  { claim: 'With a memoryless environment, dρ/dt = −i[H, ρ] + Σ (LρL† − ½{L†L, ρ}). A jump operator √Γ1 σ− relaxes the qubit; √(Γφ/2) Z dephases it.', rests: 'For |1⟩ and T1 = 50 µs, dρ11/dt = −0.02 per µs (Fig. 4).' },
  { claim: 'The populations relax at 1/T1 and the coherence at 1/T2 = 1/(2T1) + 1/Tφ, so T2 is at most 2T1.', rests: 'T1 = 100 µs and Tφ = 200 µs give T2 = 100 µs (Fig. 5).' },
  { claim: 'T1 is measured by inversion recovery, T2* by Ramsey, and T2 by an echo, which cancels a static spread of frequencies.', rests: 'T2 = 40 µs and a 10 kHz spread give T2* = 17.0 µs (Fig. 6).' },
  { claim: 'A driven, damped qubit settles to a steady state with at most ½ in |1⟩. With no drive and a warm environment, it settles to the Gibbs state.', rests: 'Ω = 1/T1 with no pure dephasing gives 1/3. 5 GHz at 50 mK gives 0.0082 (Fig. 7).' },
]

export default function OpenQuantumSystemsChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('open_quantum_systems', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="open_quantum_systems"
        title="Open Quantum Systems"
        lede="The postulates describe a system that nothing else touches. No real qubit is like that: it leaks energy into its circuit and is nudged by every stray field. This lesson describes a system together with what surrounds it, derives the equation that tracks it, and shows where the numbers T1 and T2 come from."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Say why a unitary cannot describe a qubit that relaxes or dephases.</li>
            <li>Trace out an environment and read the lost coherence from an overlap.</li>
            <li>Explain why decoherence is exponential and why it picks a basis.</li>
            <li>Write the Lindblad equation and the jump operators for T1 and dephasing.</li>
            <li>Relate T1, T2 and Tφ, and solve the undriven qubit exactly.</li>
            <li>Say how T1, T2 and T2* are measured.</li>
            <li>Find the steady state of a driven, damped qubit.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-closed-limits') && (
      <Part
        id="part-closed-limits"
        index={1}
        eyebrow="The limits of a closed system"
        title="What a unitary cannot do"
        lede="If a real qubit leaks energy and gets dephased, can a unitary still describe it? A closed system keeps its purity; a real qubit does not."
      >
        <Split>
        <Prose>
          <p>
            A closed system is one that does not exchange energy or
            information with anything else. Its state can be a ket |ψ⟩, and
            it changes in time by a unitary U, the solution of the
            Schrödinger equation with the system&apos;s Hamiltonian H.
          </p>
          <p>
            Write the state as a density matrix ρ, as in the{' '}
            <LessonLink id="density_matrices" /> lesson. A unitary takes ρ to
            UρU†. The purity Tr ρ² is 1 for a pure state and less than 1 for
            a mixed one. Under a unitary it does not change:
          </p>
          <MathText value="\mathrm{Tr}\,(U\rho U^\dagger)^2 = \mathrm{Tr}\,(U\rho^2 U^\dagger) = \mathrm{Tr}\,\rho^2" display />
          <p>
            The last step uses U†U = I and the fact that a trace does not
            change when its factors are cycled.
          </p>
          <p>
            Now take a real superconducting qubit prepared in |1⟩, its
            excited state. It decays to the ground state |0⟩. After a wait t
            it is still in |1⟩ with probability exp(−t/T1), where T1 is the
            relaxation time. Half way through, it is a mixture of |0⟩ and
            |1⟩ with no coherence between them. Its purity has fallen below
            1, so no unitary on the qubit alone can describe it.
          </p>
          <p>
            A second reason: a unitary is reversible. Relaxation sends both
            |1⟩ and |0⟩ towards |0⟩, and two different starting states that
            end at the same state cannot be told apart afterwards.
          </p>
          <p>
            The figure opens at t = 50 µs. Before you move the time slider,
            predict which of the two points still has purity 1. Then read the
            panel: the relaxing point shows 0.535 and the rotating point
            1.000, and the relaxing point returns to 1 only when it reaches
            |0⟩ at the top.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="closed"
            label="A closed evolution against an open one"
            caption="The x-z slice of the Bloch ball. Both points start at |1⟩, the bottom. One point follows a unitary rotation: it stays on the circle and its purity stays 1. The other relaxes with T1 = 50 µs: it moves straight up, inside the disc. Its purity falls to ½ at the centre and climbs back to 1 only when it reaches |0⟩. Move the time slider."
          >
            <OsClosedOpen />
          </Figure>

          <Takeaway>
            A unitary keeps Tr ρ² fixed and is reversible. A qubit that
            relaxes loses purity and forgets where it started, so its
            evolution is not a unitary on the qubit alone.
          </Takeaway>

          <Trap
            claim="Losing purity means the qubit ends up mixed for ever."
            truth="Pure relaxation ends in |0⟩, which is pure again. Purity falls and then returns. What cannot be undone is the loss of the starting state."
          />
        </Rail>
        </Split>

        <Worked
          title="Purity after relaxation"
          question="A qubit in |1⟩ has T1 = 50 µs. After 50 µs, what are its populations, and what is its purity?"
          steps={[
            { do: 'P(1) = exp(−50/50) = exp(−1) = 0.368, and P(0) = 0.632.', why: 'Relaxation leaves exp(−t/T1) in |1⟩.' },
            { do: 'Relaxation from |1⟩ creates no coherence, so ρ is diagonal.', why: 'ρ01 starts at 0 and decay only shrinks it.' },
            { do: 'Tr ρ² = 0.632² + 0.368² = 0.535.', why: 'For a diagonal ρ the purity is the sum of the squared populations.' },
          ]}
          answer={<p>The populations are 0.632 and 0.368, and the purity is 0.535. A unitary would have kept it at 1.</p>}
        />

        <SelfCheck
          question="A qubit in |+⟩ is rotated by a Hadamard gate, then by an X gate. What is its purity at the end?"
          answer="1. Both gates are unitaries, and a unitary never changes Tr ρ²."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-environment') && (
      <Part
        id="part-environment"
        index={2}
        eyebrow="System and environment"
        title="Closed together, open alone"
        lede="If the qubit alone is not closed, what is? Put the qubit and its surroundings together, and recover the qubit by a partial trace."
      >
        <Split>
        <Prose>
          <p>
            The environment is everything the system interacts with: the
            circuit, the substrate, stray fields. The fix for part 01 is to
            treat the system and the environment together as one closed
            system. Together they evolve by a unitary. The system alone is
            then described by its reduced density matrix, the partial trace
            over the environment.
          </p>
          <p>
            The simplest case has one environment qubit. The system starts
            in |+⟩ and the environment in |0⟩. They interact so that the
            environment turns by an angle θ only when the system is |1⟩.
            Afterwards the pair is
          </p>
          <MathText value="\tfrac{1}{\sqrt 2}\big(|0\rangle|E_0\rangle + |1\rangle|E_1\rangle\big), \qquad \langle E_0|E_1\rangle = \cos\theta" display />
          <p>
            Here |E0⟩ = |0⟩ and |E1⟩ = cos θ|0⟩ + sin θ|1⟩ are the two
            environment states. Tracing out the environment leaves the
            populations at ½ and multiplies the coherence by the overlap:
          </p>
          <MathText value="\rho_{01} = \tfrac12\,\langle E_1|E_0\rangle = \tfrac12\cos\theta" display />
          <p>
            The overlap measures how much the environment learned. If the
            two environment states are the same (θ = 0), it learned nothing
            and the system keeps its coherence. If they are orthogonal
            (θ = 90°), the environment holds a perfect record of 0 or 1, and
            the coherence is gone. The{' '}
            <LessonLink id="quantum_channels" /> lesson builds the same
            picture with Kraus operators.
          </p>
          <p>
            The figure opens at θ = 60°, where the panel reads coherence
            0.250 and purity 0.625. Before you move the θ slider to 90°,
            predict whether the two populations move. They hold at 0.5 while
            the coherence falls to 0 and the environment ends with a perfect
            copy of the bit.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="environment"
            label="One environment qubit learns a little"
            caption="The system starts in |+⟩. Left: the two environment states, θ apart. Right: the system's reduced ρ. Move the θ slider. The populations stay at 0.5. The off-diagonal entries are ½ cos θ, so the coherence falls as the two environment states separate, and the purity (1 + cos²θ)/2 falls with it. At 90° the environment has copied the bit and ρ is diagonal."
          >
            <OsEnvironment />
          </Figure>

          <Takeaway>
            System plus environment is closed. The system alone is the
            partial trace, and its coherence is multiplied by ⟨E0|E1⟩, the
            overlap of the environment states the two branches leave
            behind.
          </Takeaway>

          <Trap
            claim="The environment destroyed the superposition."
            truth="The superposition still exists, in the pair. It has become entangled with the environment, and from the system alone it looks like a mixture."
          />
        </Rail>
        </Split>

        <Worked
          title="A 60° turn"
          question="The environment turns by θ = 60° when the system is |1⟩. Find the system's coherence and purity. What changes at 90°?"
          steps={[
            { do: 'Overlap ⟨E0|E1⟩ = cos 60° = 0.5.', why: 'The overlap of the two environment states.' },
            { do: '|ρ01| = ½ × 0.5 = 0.25.', why: 'Coherence = ½ × overlap for |+⟩.' },
            { do: 'Tr ρ² = 0.5² + 0.5² + 2 × 0.25² = 0.625.', why: 'Purity is the sum of all |ρij|².' },
            { do: 'At 90°: overlap 0, coherence 0, purity 0.5.', why: 'Orthogonal environment states are a perfect record.' },
          ]}
          answer={<p>The coherence is 0.25 and the purity 0.625. At 90° the system is fully mixed, while the pair of qubits is still in a pure state.</p>}
        />

        <SelfCheck
          question="The environment turns by 30° instead. What is the system's purity?"
          answer="cos 30° = 0.866, so |ρ01| = 0.433 and the purity is (1 + 0.866²)/2 = (1 + 0.75)/2 = 0.875."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-decoherence') && (
      <Part
        id="part-decoherence"
        index={3}
        eyebrow="Decoherence"
        title="Many small records, an exponential loss, and a preferred basis"
        lede="A real environment is not one qubit but many parts, each learning a little. What does that do to a superposition?"
      >
        <Split>
        <Prose>
          <p>
            Decoherence is the loss of the off-diagonal entries of ρ, the
            coherences, through entanglement with an environment. Suppose the
            system meets n environment qubits one after another, and each is
            turned by a small angle θ when the system is |1⟩. Each meeting
            multiplies the coherence by cos θ, so after n of them
          </p>
          <MathText value="|\rho_{01}| = \tfrac12 \cos^n\theta \;\approx\; \tfrac12\, e^{-n\theta^2/2}" display />
          <p>
            The approximation uses cos θ ≈ 1 − θ²/2 for small θ. If the
            meetings happen at a steady rate, n grows in proportion to time,
            and the coherence falls exponentially in time. That is the
            origin of the exponential dephasing that T2 measures.
          </p>
          <p>
            Decoherence also picks a basis. The environment here only reads
            whether the system is 0 or 1. A system that starts in |0⟩ or
            |1⟩ is not changed at all: its populations stay put. Those
            states are called pointer states. A superposition of pointer
            states is what decoheres. Which states are pointer states is set
            by the interaction, not by the system.
          </p>
          <p>
            One more assumption is needed before an equation of motion. In
            the Markov approximation each part of the environment meets the
            system briefly and then carries its record away, never to come
            back. The change in ρ then depends only on ρ now, not on its
            past.
          </p>
          <p>
            Pick the θ = 10° chip and move the qubit-count slider to n = 100:
            the coherence reads 0.108 and the small-angle form 0.109, nearly
            on top of it, while the dotted pointer state holds flat. Lower θ
            and predict whether the curve falls faster or slower before you
            read it.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="pointer"
          label="Many weak kicks"
          caption="The falling curve is the coherence of |+⟩ after n environment qubits, ½ cosⁿ θ. The dashed curve is the small-angle form ½ exp(−nθ²/2), almost on top of it. The dotted line is a state of the pointer basis, |0⟩, which keeps its populations whatever n is. Pick a θ chip and move the n slider: a weaker kick only stretches the same exponential."
        >
          <OsPointer />
        </Figure>

          <Takeaway>
            Many weak interactions multiply the coherence by a factor each,
            which is exponential decay. Pointer states, the states the
            environment reads, do not decohere.
          </Takeaway>

          <RealWorld title="Why qubits are shielded">
            Every stray field, two-level defect and photon in the wiring is
            part of the environment. The{' '}
            <LessonLink id="cryogenics_and_control" /> lesson shows how much
            of a dilution refrigerator exists to keep these records from
            being written.
          </RealWorld>
        </Rail>
        </Split>

        <Worked
          title="A hundred kicks of 10°"
          question="The system starts in |+⟩ and meets 100 environment qubits, each turned by 10° when the system is |1⟩. How much coherence is left? Compare the small-angle form."
          steps={[
            { do: 'cos 10° = 0.98481, so cos¹⁰⁰ 10° = 0.216.', why: 'Each meeting multiplies the coherence by cos θ.' },
            { do: '|ρ01| = ½ × 0.216 = 0.108.', why: 'It started at ½.' },
            { do: 'θ = 0.1745 rad, so nθ²/2 = 1.52, and ½ exp(−1.52) = 0.109.', why: 'The small-angle form.' },
          ]}
          answer={<p>About 0.108 of the starting 0.5 is left. The exponential form gives 0.109, close enough that the two curves of Fig. 3 nearly overlap.</p>}
        />

        <SelfCheck
          question="A system starts in |1⟩ and meets the same 100 environment qubits. What is its state afterwards?"
          answer="Still |1⟩. Each environment qubit turns, so the pair is |1⟩ times a turned environment, a product state. |1⟩ is a pointer state, and a pointer state is not disturbed."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-lindblad') && (
      <Part
        id="part-lindblad"
        index={4}
        eyebrow="The master equation"
        title="An equation of motion for ρ"
        lede="Is there one equation of motion for ρ, with the environment already traced out? With a memoryless environment, yes, and it has a fixed form."
      >
        <Split>
        <Prose>
          <p>
            A master equation is an equation of motion for ρ itself, with
            the environment already traced out. Under the Markov
            approximation of part 03 it takes the Lindblad form, found by
            Lindblad, and by Gorini, Kossakowski and Sudarshan, in 1976:
          </p>
          <MathText value="\frac{d\rho}{dt} = -i[H,\rho] + \sum_k \Big( L_k \rho L_k^\dagger - \tfrac12\{L_k^\dagger L_k,\, \rho\} \Big)" display />
          <p>
            We use units with ħ = 1, so H is measured as an angular
            frequency. [A, B] = AB − BA is the commutator and
            {' {A, B} = AB + BA '}is the anticommutator.
          </p>
          <p>
            Each term has a job. The first, −i[H, ρ], is the closed
            evolution of part 01. Each L<sub>k</sub> is a jump operator: one
            way the environment can act. The term L<sub>k</sub>ρL<sub>k</sub>†
            is the state after a jump. The anticommutator term removes the
            same weight from the state with no jump, so the trace of ρ stays
            1. The form also guarantees that ρ stays a valid density matrix
            at every time.
          </p>
          <p>
            For a qubit two jump operators cover the common noise. Energy
            relaxation is √Γ1 σ−, where σ− = |0⟩⟨1| takes |1⟩ to |0⟩ and
            Γ1 = 1/T1 is the relaxation rate. Pure dephasing is √(Γφ/2) Z,
            a random phase kick, with Γφ = 1/Tφ. It leaves the populations
            alone. The equation is linear and first order in time, so the
            tools of the <LessonLink id="differential_equations" /> lesson
            solve it.
          </p>
          <p>
            Pick ρ = |1⟩ with T1 = 50 µs: the sum panel shows +0.0200 per µs
            filling ρ00 and −0.0200 draining ρ11, so the trace stays at 1.
            Before you switch to ρ = |0⟩, predict what its sum panel shows.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="terms"
          label="The terms of the Lindblad equation, as matrices"
          caption="Choose a state and the two rates; there is no H here. Top left: the jump term, the weight arriving from jumps. Top right: the no-jump term, the weight leaving. Bottom: their sum, dρ/dt per µs. For |1⟩ the jump term fills ρ00 at 1/T1 while the no-jump term drains ρ11 at the same rate. For |+⟩ the off-diagonal entries fall at the rate 1/T2 = 1/(2T1) + 1/Tφ."
        >
          <OsTerms />
        </Figure>

          <Takeaway>
            dρ/dt = −i[H, ρ] + Σ (LρL† − ½{'{'}L†L, ρ{'}'}). Relaxation is
            L = √Γ1 σ−, dephasing L = √(Γφ/2) Z.
          </Takeaway>

          <Trap
            claim="The Lindblad equation is exact."
            truth="It assumes a memoryless environment and weak coupling. An environment with memory, such as a slow two-level defect, needs more than this form."
          />
        </Rail>
        </Split>

        <Worked
          title="Relaxation of |1⟩, term by term"
          question="Take ρ = |1⟩⟨1| and the single jump operator L = √Γ1 σ− with T1 = 50 µs. Compute each term of dρ/dt."
          steps={[
            { do: 'LρL† = Γ1 |0⟩⟨1|1⟩⟨1|1⟩⟨0| = Γ1 |0⟩⟨0|.', why: 'The jump moves the weight to |0⟩.' },
            { do: 'L†L = Γ1 σ+σ− = Γ1 |1⟩⟨1|, so −½{L†L, ρ} = −Γ1 |1⟩⟨1|.', why: 'Both products in the anticommutator give Γ1 |1⟩⟨1|.' },
            { do: 'dρ/dt = Γ1 (|0⟩⟨0| − |1⟩⟨1|), with Γ1 = 1/50 = 0.02 per µs.', why: 'Add the two terms.' },
          ]}
          answer={<p>dρ11/dt = −0.02 per µs and dρ00/dt = +0.02 per µs: weight flows from |1⟩ to |0⟩ at 1/T1, and the trace stays 1.</p>}
        />

        <SelfCheck
          question="For ρ = |+⟩⟨+| with T1 = 50 µs and Tφ = 100 µs, how fast does ρ01 fall at the start?"
          answer="dρ01/dt = −(1/(2T1) + 1/Tφ) ρ01 = −(0.01 + 0.01) × 0.5 = −0.01 per µs. Fig. 4 shows this number for the |+⟩ start."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-t1-t2') && (
      <Part
        id="part-t1-t2"
        index={5}
        eyebrow="Relaxation and dephasing"
        title="T1, T2 and the rule that ties them"
        lede="Where do the two times quoted for every qubit come from? With no drive the master equation can be solved by hand."
      >
        <Split>
        <Prose>
          <p>
            With no drive (H = 0) the equations for the entries of ρ
            separate. The excited population obeys dρ11/dt = −Γ1 ρ11, and
            each coherence obeys a decay equation of its own. The solutions
            are exponentials:
          </p>
          <MathText value="\rho_{11}(t) = \rho_{11}(0)\, e^{-t/T_1}, \qquad \rho_{01}(t) = \rho_{01}(0)\, e^{-t/T_2}" display />
          <p>
            T1 is the relaxation time: how long the populations take to
            reach the ground state. T2 is the coherence time: how long a
            superposition keeps its phase. The two are related:
          </p>
          <MathText value="\frac{1}{T_2} = \frac{1}{2T_1} + \frac{1}{T_\varphi}" display />
          <p>
            Every relaxation jump also destroys the phase, but only at half
            the rate, because σ− acts on only one of the two branches of the
            superposition. Pure dephasing with time Tφ adds on top. Since
            1/Tφ is never negative, T2 is never longer than 2T1. A qubit
            with T2 = 2T1 is called T1-limited.
          </p>
          <p>
            A qubit that is detuned by Δ from the frame also turns: ρ01
            picks up a phase exp(−iΔt). That turning is what a Ramsey
            experiment reads in part 06.
          </p>
          <p>
            The figure opens at T1 = 100 µs and Tφ = 200 µs, where T2 reads
            100.0 µs, half of 2T1. Push the Tφ slider to ∞ and predict whether
            T2 can pass 2T1 before you read the new value.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="decay"
          label="Relaxation and dephasing from the closed form"
          caption="One curve is the chance that a qubit started in |1⟩ is still in |1⟩, exp(−t/T1). The other is the coherence of a qubit started in |+⟩, as a fraction of its start, exp(−t/T2). Move the T1 and Tφ sliders. With Tφ at ∞ the coherence curve is the slower one, T2 = 2T1. Shorten Tφ and the coherence curve drops below the relaxation curve: dephasing is now the faster process."
        >
          <OsDecay />
        </Figure>

          <Takeaway>
            Populations relax at 1/T1. Coherences decay at
            1/T2 = 1/(2T1) + 1/Tφ. T2 is at most 2T1.
          </Takeaway>

          <Trap
            claim="T2 is always shorter than T1."
            truth="Often, but not always. T2 can be up to 2T1. A measured T2 above 2T1 means something is wrong with the measurement."
          />
        </Rail>
        </Split>

        <Worked
          title="Combining the rates"
          question="A qubit has T1 = 100 µs and Tφ = 200 µs. Find T2. What would it be with no pure dephasing?"
          steps={[
            { do: '1/(2T1) = 1/200 = 0.005 per µs.', why: 'The relaxation part.' },
            { do: '1/Tφ = 1/200 = 0.005 per µs.', why: 'The pure dephasing part.' },
            { do: '1/T2 = 0.010 per µs, so T2 = 100 µs.', why: 'Rates add.' },
            { do: 'With no pure dephasing, T2 = 2T1 = 200 µs.', why: '1/Tφ = 0.' },
          ]}
          answer={<p>T2 = 100 µs. Removing pure dephasing would double it to the limit 2T1 = 200 µs.</p>}
        />

        <SelfCheck
          question="A qubit has T1 = 80 µs and T2 = 100 µs. What is Tφ?"
          answer="1/Tφ = 1/T2 − 1/(2T1) = 0.01 − 0.00625 = 0.00375 per µs, so Tφ = 267 µs."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-measuring') && (
      <Part
        id="part-measuring"
        index={6}
        eyebrow="Measuring T1 and T2"
        title="Three short experiments"
        lede="How do you measure T1 and T2 on a real qubit? Each one is read by preparing a state, waiting, and counting many shots."
      >
        <Split>
        <Prose>
          <p>
            T1 is measured by inversion recovery. Prepare |1⟩ with a π pulse,
            wait t, measure. Repeat for a range of waits. The fraction of 1s
            falls as exp(−t/T1), and a fit gives T1.
          </p>
          <p>
            T2 is read with a Ramsey sequence: a π/2 pulse, a wait t, a
            second π/2 pulse, then a measurement. The first pulse makes a
            superposition. During the wait the coherence decays and, if the
            drive is detuned by Δ, turns. The second pulse maps the
            remaining coherence onto the populations:
          </p>
          <MathText value="P_1(t) = \tfrac12\big(1 + e^{-t/T_2}\cos\Delta t\big)" display />
          <p>
            The oscillation is a fringe, and its envelope shrinks with T2.
            The <LessonLink id="ramsey_interferometry" /> lesson uses the
            same sequence as a sensor.
          </p>
          <p>
            In practice the frequency also wanders slowly from one shot to
            the next. Averaging over a static spread of detunings with
            standard deviation σ adds a factor exp(−σ²t²/2) to the
            envelope. The 1/e time of this shorter envelope is called T2*.
            A Hahn echo inserts a π pulse in the middle of the wait. It
            reverses the phase picked up so far, so a static offset cancels,
            and the echo envelope decays at the true T2.
          </p>
          <p>
            The figure opens at Δ/2π = 100 kHz with no spread, where P1 at
            5 µs reads 0.059. Raise the spread σ to 10 kHz and predict whether
            the echo envelope moves as T2* falls to 17.0 µs.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="ramsey"
          label="A Ramsey fringe and the echo envelope"
          caption="T2 = 40 µs. The oscillating curve is the Ramsey signal P1 against the wait. The solid line through its peaks is its envelope; the dashed line is the echo envelope, set by T2 alone. Move the detuning slider Δ: the fringe gets faster, and the envelope does not move. Raise the spread σ: the Ramsey envelope collapses sooner, T2* falls below T2, and the echo envelope stays put."
        >
          <OsRamsey />
        </Figure>

          <Takeaway>
            T1: inversion recovery. T2*: Ramsey, which includes slow
            frequency wander. T2: an echo, which cancels static offsets.
            T2* ≤ T2 ≤ 2T1.
          </Takeaway>

          <RealWorld title="On real devices">
            Device calibration pages list T1 and T2 for every qubit. The{' '}
            <LessonLink id="running_on_hardware" /> lesson reads them and
            turns them into error estimates for a circuit.
          </RealWorld>
        </Rail>
        </Split>

        <Worked
          title="Reading a Ramsey fringe"
          question="T2 = 40 µs and Δ/2π = 100 kHz. Find P1 after waits of 5 µs and 10 µs. Then add a static spread σ/2π = 10 kHz: what is T2*?"
          steps={[
            { do: 'At 5 µs, Δt = 2π × 0.1 × 5 = π, so cos Δt = −1.', why: 'Half a fringe.' },
            { do: 'P1 = ½(1 − exp(−5/40)) = ½(1 − 0.882) = 0.059.', why: 'The Ramsey formula.' },
            { do: 'At 10 µs, cos Δt = 1, so P1 = ½(1 + exp(−0.25)) = 0.889.', why: 'A full fringe.' },
            { do: 'Solve t/40 + σ²t²/2 = 1 with σ = 2π × 0.01 per µs: t = 17.0 µs.', why: 'T2* is where the envelope is 1/e.' },
          ]}
          answer={<p>P1 is 0.059 at 5 µs and 0.889 at 10 µs. A 10 kHz spread shortens the Ramsey envelope to T2* = 17.0 µs, while an echo would still show 40 µs.</p>}
        />

        <SelfCheck
          question="With no static spread, how do the Ramsey and echo envelopes compare?"
          answer="They are the same curve, exp(−t/T2), and T2* = T2. The echo only helps when the frequency offset is static over each shot."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-steady-state') && (
      <Part
        id="part-steady-state"
        index={7}
        eyebrow="Driven and damped"
        title="A drive pumps, the environment drains, and the qubit settles"
        lede="Drive a decaying qubit on and on: where does it end up? It oscillates, but the oscillation dies away into a steady state."
      >
        <Split>
        <Prose>
          <p>
            Add a resonant drive. In the frame rotating with the drive the
            Hamiltonian is H = (Δ/2)Z + (Ω/2)X, where Ω is the Rabi
            frequency. With no environment the qubit would oscillate between
            |0⟩ and |1⟩ for ever, as in the Rabi formula of the{' '}
            <LessonLink id="differential_equations" /> lesson.
          </p>
          <p>
            With the environment, write ρ = (I + xX + yY + zZ)/2. The master
            equation becomes three linear equations for the Bloch vector r,
            the Bloch equations: dr/dt = Mr + b. M holds the rotation from H
            and the decay rates 1/T1 and 1/T2; b pulls r towards the ground
            state. Every solution settles at the steady state Mr + b = 0.
            For a resonant drive with no thermal excitation the steady
            excited population is
          </p>
          <MathText value="\rho_{11} = \frac{\Omega^2 T_1 / (2T_2)}{1/T_2^{\,2} + \Omega^2 T_1/T_2}" display />
          <p>
            For a strong drive it approaches ½ and never passes it: a
            continuous drive cannot hold a decaying qubit in |1⟩.
          </p>
          <p>
            The figure solves the equation numerically with RK4, the method
            of the <LessonLink id="differential_equations" /> lesson, applied
            to the matrix ρ. With no drive the same integration agrees with
            the closed form of part 05 to better than one part in ten
            million.
          </p>
          <p>
            A warm environment also excites the qubit, at the rate of an
            upward jump σ+. With no drive the qubit then relaxes to the Gibbs
            state of the <LessonLink id="statistics_and_noise" /> lesson, with
            excited population 1/(1 + exp(hf/kT)).
          </p>
          <p>
            The figure opens near Ω/2π = 16 kHz, where the steady P1 reads
            about 0.33. Lower Ω to 8 kHz and predict whether the plateau rises
            or falls before you read it.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="steady"
          label="A driven, damped qubit settles"
          caption="T1 = 10 µs, no pure dephasing, resonant drive, start in |0⟩. The curve is P1(t) from an RK4 integration of the master equation; the dashed line is the steady value from the formula. Move the Rabi frequency slider Ω. A weak drive gives a slow climb to a low plateau; a strong drive gives fast oscillations that die away towards ½, never above it."
        >
          <OsSteady />
        </Figure>

          <Takeaway>
            The master equation for a qubit is three linear ODEs for the
            Bloch vector. A driven, damped qubit settles with at most ½ in
            |1⟩; an undriven one settles in the Gibbs state.
          </Takeaway>

          <Trap
            claim="A strong enough drive keeps a qubit in |1⟩."
            truth="Driving rotates the qubit; decay pulls it down. The balance never puts more than half the weight in |1⟩. Inversion needs a pulse, not a steady drive."
          />
        </Rail>
        </Split>

        <Worked
          title="A drive as strong as the decay"
          question="T1 = 10 µs, no pure dephasing, and a resonant drive with Ω = 1/T1 = 0.1 per µs. What is the steady excited population? What happens in a 5 GHz qubit at 50 mK with no drive?"
          steps={[
            { do: 'No pure dephasing, so T2 = 2T1 = 20 µs.', why: '1/T2 = 1/(2T1).' },
            { do: 'Ω²T1/T2 = 0.01 × 0.5 = 0.005, and 1/T2² = 0.0025.', why: 'The two pieces of the formula, per µs².' },
            { do: 'ρ11 = (0.005/2)/(0.0025 + 0.005) = 0.0025/0.0075 = 1/3.', why: 'The steady state formula.' },
            { do: 'hf/kT = 4.80 at 5 GHz and 50 mK, so p = 1/(1 + exp(4.80)) = 0.0082.', why: 'The Gibbs state.' },
          ]}
          answer={<p>The driven qubit settles with one third of its weight in |1⟩. The undriven qubit at 50 mK settles with 0.8% in |1⟩, which is a readout error before any gate is applied.</p>}
        />

        <SelfCheck
          question="In the driven example, the drive is made very strong. What steady P1 does the formula give?"
          answer="Both the top and the bottom are dominated by Ω²T1/T2, so ρ11 approaches (Ω²T1/2T2)/(Ω²T1/T2) = ½."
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
            A system that touches an environment is described by ρ and the
            Lindblad equation. Its two numbers are T1 for populations and
            T2 for coherence, with T2 ≤ 2T1.
          </Takeaway>

          <SelfCheck
            question="A qubit has T1 = 60 µs and a measured echo T2 of 60 µs. What is Tφ, and is the qubit T1-limited?"
            answer="1/Tφ = 1/60 − 1/120 = 1/120 per µs, so Tφ = 120 µs. It is not T1-limited: that would need T2 = 120 µs."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below integrates the master equation for any T1, Tφ, drive and detuning, shows ρ and the Bloch vector over time, and fits T1 and T2 to simulated shots. Next in the course is <LessonLink id="bell_inequalities" />, which asks what entanglement says about reality itself.</>}
        settled={[
          'Say why a unitary cannot describe relaxation.',
          'Trace out an environment and read the coherence from an overlap.',
          'Explain exponential decoherence and pointer states.',
          'Write the Lindblad equation with relaxation and dephasing.',
          'Relate T1, T2 and Tφ, and say how each is measured.',
          'Find the steady state of a driven, damped qubit.',
        ]}
        deferred={[
          {
            k: 'Noise on gates',
            v: <>The <LessonLink id="noise_model" /> lesson turns T1 and dephasing into error channels on circuits, and <LessonLink id="quantum_channels" /> writes every such process in Kraus form.</>,
          },
          {
            k: 'Environments with memory',
            v: 'Non-Markovian dynamics, where information flows back from the environment, need methods beyond the Lindblad form. Breuer and Petruccione treat them.',
          },
          {
            k: 'Further reading',
            v: 'M. A. Nielsen and I. L. Chuang, Quantum Computation and Quantum Information, Sections 8.2 to 8.4 (environments and quantum operations, examples of decoherence, master equations). H.-P. Breuer and F. Petruccione, The Theory of Open Quantum Systems, Section 3.2 (quantum Markovian master equations). R. Manenti and M. Motta, Quantum Information Science, the material on decoherence and open systems.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

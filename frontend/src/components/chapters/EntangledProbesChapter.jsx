import { Link } from 'react-router-dom'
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
import ProbeGhzPhase from './figures/ProbeGhzPhase.jsx'
import ProbeParity from './figures/ProbeParity.jsx'
import ProbeDephasing from './figures/ProbeDephasing.jsx'
import ProbeLadder from './figures/ProbeLadder.jsx'
import ProbeSpinSphere from './figures/ProbeSpinSphere.jsx'
import ProbeTwist from './figures/ProbeTwist.jsx'
import ProbeXiScaling from './figures/ProbeXiScaling.jsx'
import './chapters.css'

/**
 * GHZ probes and spin squeezing, in QTM 08 Introduction to Quantum Sensing,
 * after the limits and Ramsey lessons it builds on.
 *
 * The limits lesson proved that N independent probes reach δφ = 1/√N and
 * that entangled ones could reach 1/N. This chapter builds the two entangled
 * probes used in practice and asks what each one really buys:
 *
 *  - 01 a GHZ state gathers Nφ; prepared with H and a CNOT fan-out.
 *  - 02 parity readout: ⟨P⟩ = cos Nφ, δφ = 1/N, period 2π/N.
 *  - 03 independent dephasing: coherence e^{−Nγt}; at the best run time GHZ
 *       and separate qubits tie (Huelga et al. 1997).
 *  - 04 a ladder of probe sizes 1, 2, 4, 8 removes the 2π/N ambiguity.
 *  - 05 the collective spin and its uncertainty disc, Var = N/4.
 *  - 06 one-axis twisting and the Wineland parameter ξ², about N^{−2/3}.
 *  - 07 squeezed clocks, squeezed light in LIGO and Virgo, GHZ ions.
 *  - 08 the chapter on one page.
 *
 * Every number comes from lib/quantum/entangledProbes.js; the chapter test
 * pins the worked examples against it.
 */

const FIGURES = ['ghz-phase', 'parity', 'dephasing', 'ladder', 'sphere', 'twist', 'scaling']

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="ramsey_interferometry" /> and <LessonLink id="quantum_limits" />: Ramsey fringes, the quantum Fisher information F<sub>Q</sub>, the limits 1/√N and 1/N.</> },
  { k: 'Figures', v: '7, each computed from the state it shows' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'A GHZ state of N qubits, with phase φ on each qubit, gathers the relative phase Nφ.', rests: <>Only |0…0⟩ and |1…1⟩ appear, and |1…1⟩ collects e<sup>iφ</sup> from every qubit (Fig. 1).</> },
  { claim: 'Its parity of X on all qubits has mean cos Nφ, so one shot gives δφ = 1/N at a fringe midpoint.', rests: 'The fringe is N times steeper; it also repeats every 2π/N, so φ is known only modulo 2π/N (Fig. 2).' },
  { claim: <>Under independent dephasing at rate γ the GHZ coherence decays as e<sup>−Nγt</sup>, and at the best run time it ties with N separate qubits.</>, rests: <>Information per unit time, N²t e<sup>−2Nγt</sup> and N t e<sup>−2γt</sup>, has the same peak, N/(2eγ), for both (Fig. 3).</> },
  { claim: 'A ladder of probe sizes 1, 2, 4, … resolves the ambiguity.', rests: 'Each stage halves the spacing of the candidates; the previous stage picks one (Fig. 4).' },
  { claim: 'N spin-½ along x form a collective spin of length N/2 with Var(Jy) = Var(Jz) = N/4.', rests: 'Independent spins add their variances, ¼ each; the angle 1/√N is the standard quantum limit (Fig. 5).' },
  { claim: <>One-axis twisting squeezes the disc, and ξ² = N Var(J<sub>⊥,min</sub>)/⟨Jx⟩² below 1 is a gain of 1/ξ² in variance.</>, rests: 'Kitagawa and Ueda 1993; Wineland et al. 1992 and 1994; Sørensen et al. 2001 showed ξ² < 1 also certifies entanglement (Fig. 6).' },
  { claim: <>The best twisting gives ξ² that falls roughly as N<sup>−2/3</sup>: 0.063 at N = 100.</>, rests: 'Optimised for each N; slopes −0.69 from 10 to 100 and −0.72 from 100 to 1000, tending to −2/3 only for much larger N (Fig. 7).' },
]

export default function EntangledProbesChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('entangled_probes', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="entangled_probes"
        title="GHZ Probes and Spin Squeezing"
        lede="The limits lesson showed that N separate probes reach δφ = 1/√N and that entangled probes could reach 1/N. This chapter builds the two entangled probes used in laboratories, the GHZ state and the squeezed spin, and asks what each one gains once noise is included."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Prepare a GHZ probe and compute the phase Nφ it gathers.</li>
            <li>Read it out by parity, and state its precision and its ambiguity.</li>
            <li>Show that independent dephasing cancels the GHZ gain at the best run time.</li>
            <li>Resolve the 2π/N ambiguity with a ladder of probe sizes.</li>
            <li>Describe N spins as one collective spin and compute its projection noise.</li>
            <li>Compute the Wineland parameter of a twisted state and convert it to decibels.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-ghz-phase') && (
      <Part
        id="part-ghz-phase"
        index={1}
        eyebrow="N times the phase"
        title="A GHZ state gathers Nφ"
        lede="Put N qubits in one shared superposition of all zeros and all ones. A phase on each qubit then adds up in a single relative phase."
      >
        <Split>
        <Prose>
          <p>
            In the <LessonLink id="ramsey_interferometry" /> lesson one qubit
            sat in (|0⟩ + |1⟩)/√2 while a field acted on it. The field
            multiplied |1⟩ by e<sup>iφ</sup> and left |0⟩ alone. The number φ is
            the phase per qubit, the quantity we want to estimate.
          </p>
          <p>
            A GHZ state of N qubits, named after Greenberger, Horne and
            Zeilinger, is an equal superposition of two basis states: every
            qubit 0 and every qubit 1.
          </p>
          <MathText value="|\mathrm{GHZ}_N\rangle \;=\; \tfrac{1}{\sqrt 2}\big(|0\cdots0\rangle + |1\cdots1\rangle\big)" display />
          <p>
            Apply the same field to every qubit. The term |0…0⟩ has no qubit in
            |1⟩, so it is unchanged. The term |1…1⟩ has N qubits in |1⟩, so it
            collects the factor e<sup>iφ</sup> N times:
          </p>
          <MathText value="\tfrac{1}{\sqrt 2}\big(|0\cdots0\rangle + e^{iN\varphi}\,|1\cdots1\rangle\big)" display />
          <p>
            The relative phase between the two terms is Nφ. The state is
            entangled, so the phase does not belong to any one qubit; it is a
            property of the whole register.
          </p>
          <p>
            Preparation takes N gates. A Hadamard on qubit 0 makes
            (|0⟩ + |1⟩)/√2. Then a CNOT from qubit 0 to each other qubit in turn,
            a fan-out, copies the bit value: |0⟩ leaves the targets at 0, |1⟩
            flips them all to 1.
          </p>
        </Prose>

        <Figure
          id="ghz-phase"
          label="One qubit against a GHZ state"
          caption="Set N and the phase φ per qubit. The left arrow is one qubit's relative phase, φ. The right arrow is the GHZ state's relative phase, read from the simulated circuit (H, CNOT fan-out, then the phase on every qubit). It turns N times as fast: at N = 4 and φ = 0.20 it points at 0.80."
        >
          <ProbeGhzPhase />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Four qubits, φ = 0.2"
          question="A GHZ state of N = 4 qubits sees φ = 0.2 rad on each qubit. Find the relative phase it gathers and the mean of its parity."
          steps={[
            { do: 'Relative phase Nφ = 4 × 0.2 = 0.8 rad.', why: '|1111⟩ collects the phase φ once per qubit.' },
            { do: 'Parity mean cos Nφ = cos 0.8 = 0.697.', why: 'Part 02 shows the parity of X on all qubits reads cos Nφ.' },
            { do: 'One qubit with the same φ would read cos 0.2 = 0.980.', why: 'Its fringe has moved only a little from 1.' },
          ]}
          answer={<p>The GHZ state gathers 0.8 rad, and its parity mean has already dropped to 0.697. One qubit would still read 0.980. The same small φ moves the GHZ signal four times further around its fringe.</p>}
        />

        <Rail>
          <Takeaway>
            H on one qubit and a CNOT fan-out make (|0…0⟩ + |1…1⟩)/√2. A phase φ
            on every qubit gives it the relative phase Nφ.
          </Takeaway>
          <Trap
            claim="A GHZ state gathers more phase because each qubit somehow feels a stronger field."
            truth="Each qubit feels the same field and the same φ. The term |1…1⟩ simply contains N qubits in |1⟩, so its phase is the sum of N equal phases."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A GHZ state of N = 5 sees φ = 0.1 rad per qubit. What relative phase does it gather?"
          answer={<>Nφ = 5 × 0.1 = 0.5 rad. The state is (|00000⟩ + e<sup>0.5i</sup>|11111⟩)/√2.</>}
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-ghz-readout') && (
      <Part
        id="part-ghz-readout"
        index={2}
        eyebrow="Reading the parity"
        title="Parity reads cos Nφ, and the fringe repeats N times"
        lede="The relative phase must be turned into a measurement outcome. Two readouts do it, and both give a fringe that is N times steeper and N times shorter."
      >
        <Split>
        <Prose>
          <p>
            Readout one: run the preparation backwards. Undo the CNOT fan-out,
            then apply H to qubit 0. The other qubits return to 0, and qubit 0
            reads 0 with probability (1 + cos Nφ)/2. This is a Ramsey sequence
            on one effective qubit whose phase is Nφ.
          </p>
          <p>
            Readout two: measure every qubit in the X basis and multiply the N
            outcomes, each ±1. That product is the parity P. The operator
            X⊗X⊗…⊗X swaps |0…0⟩ and |1…1⟩, so its mean in the GHZ state is
          </p>
          <MathText value="\langle P \rangle \;=\; \langle X^{\otimes N} \rangle \;=\; \cos N\varphi" display />
          <p>
            Parity needs no second round of entangling gates, which matters
            because those gates add their own errors.
          </p>
          <p>
            A single ±1 shot with mean cos Nφ carries Fisher information
            F = N² sin²Nφ / (1 − cos²Nφ) = N² about φ. So one shot gives
            δφ = 1/√F = 1/N. The quantum Fisher information of the GHZ state
            is also F<sub>Q</sub> = N², so parity is the best possible measurement, and
            it reaches the Heisenberg limit of the{' '}
            <LessonLink id="quantum_limits" /> lesson.
          </p>
          <p>
            The price is the period. cos Nφ repeats every 2π/N. Phases φ and
            φ + 2π/N give identical statistics, so a GHZ probe alone knows φ
            only modulo 2π/N. Part 04 removes this ambiguity.
          </p>
        </Prose>

        <Figure
          id="parity"
          label="The parity fringe"
          caption="Set N. The solid curve is the GHZ parity mean cos Nφ; the dashed curve is one qubit's fringe cos φ. The cyan bar marks one period, 2π/N. At N = 8 the period is 0.785 rad and the best error per shot is 1/8 = 0.125, against 0.354 for eight separate qubits read once each."
        >
          <ProbeParity />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Eight qubits, one shot"
          question="Compare a GHZ probe of N = 8 with eight separate qubits, each read once. Find the best δφ of each and the fringe period of the GHZ probe."
          steps={[
            { do: 'GHZ: δφ = 1/N = 0.125 rad.', why: 'Fisher information N² = 64 per shot.' },
            { do: 'Separate qubits: δφ = 1/√N = 0.354 rad.', why: 'Each qubit gives information 1, and eight give 8.' },
            { do: 'Ratio of variances 0.354² / 0.125² = 8.', why: 'The separate qubits would need 8 times as many repetitions to match.' },
            { do: 'Period 2π/8 = 0.785 rad.', why: 'cos 8φ repeats every 2π/8.' },
          ]}
          answer={<p>One GHZ shot gives δφ = 0.125, as good as eight rounds of eight separate qubits. But it cannot tell φ from φ + 0.785.</p>}
        />

        <Rail>
          <Takeaway>
            Parity of X on all qubits has mean cos Nφ. One shot gives δφ = 1/N,
            the Heisenberg limit, but φ is known only modulo 2π/N.
          </Takeaway>
          <RealWorld title="A GHZ argument in another lesson">
            The <LessonLink id="bell_inequalities" /> lesson uses the same
            three-qubit state to rule out local hidden variables. Here it is
            used only as a probe, and the X and Y parities that argument
            checks are the cos and sin readouts of part 04.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Over what range of φ can a GHZ probe of N = 4 report φ without ambiguity?"
          answer="One period of the fringe, 2π/4 = π/2 ≈ 1.571 rad. A phase of 0.3 and a phase of 0.3 + 1.571 give the same parity statistics."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-ghz-dephasing') && (
      <Part
        id="part-ghz-dephasing"
        index={3}
        eyebrow="GHZ under noise"
        title="Dephasing hits a GHZ state N times as hard"
        lede="The same multiplication that adds up the phase also adds up the noise. At the best run time the gain is gone."
      >
        <Split>
        <Prose>
          <p>
            Dephasing is noise that randomises the relative phase of a qubit
            without flipping its bits. The <LessonLink id="noise_model" /> lesson
            treats it as a channel. Here we need one fact: if each qubit
            dephases independently at rate γ, its coherence, the size of the
            off-diagonal element of its density matrix, shrinks by the factor
            e<sup>−γt</sup> after a time t.
          </p>
          <p>
            The GHZ coherence is the element between |0…0⟩ and |1…1⟩. Those two
            states differ in all N qubits, so each qubit's factor applies once:
          </p>
          <MathText value="\langle P \rangle \;=\; e^{-N\gamma t}\cos N\varphi" display />
          <p>
            The visibility of the fringe, the factor in front of the cosine,
            falls N times as fast as one qubit's.
          </p>
          <p>
            Now estimate a frequency ω, so that φ = ωt and a longer run gathers
            more phase. In a fixed total time T there are T/t runs. Each run
            gives Fisher information t² F about ω, where F is the information
            about φ. Per unit of total time this is
          </p>
          <MathText value="\text{separate: } N\,t\,e^{-2\gamma t}, \qquad \text{GHZ: } N^2\,t\,e^{-2N\gamma t}" display />
          <p>
            The separate qubits do best at t = 1/(2γ). The GHZ state does best
            at t = 1/(2Nγ), a run N times shorter. At those times both rates
            equal N/(2eγ). Susana Huelga, Chiara Macchiavello, Thomas
            Pellizzari, Artur Ekert, Martin Plenio and Ignacio Cirac showed this
            in 1997: with independent dephasing, a maximally entangled probe
            gives the same frequency resolution as separate qubits.
          </p>
          <p>
            The <LessonLink id="quantum_limits" /> lesson states the general
            result: under this noise no probe, entangled or not, beats 1/√N
            scaling by more than a constant factor.
          </p>
        </Prose>

        <Figure
          id="dephasing"
          label="Information per second against run time"
          caption="Dephasing rate γ = 10 per second. Set N. The dashed curve is N separate qubits, the solid curve a GHZ state, both as Fisher information about the frequency per second of total time. The GHZ curve peaks N times earlier but at the same height, N/(2eγ). At N = 10 the best run is 5.0 ms for the GHZ state and 50 ms for separate qubits, and both reach δω = 2.332 rad/s after 1 s."
        >
          <ProbeDephasing />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Ten qubits for one second"
          question="Ten qubits dephase at γ = 10 per second. You have T = 1 s. Find the best run time and δω for separate qubits and for a GHZ state."
          steps={[
            { do: 'Separate: t = 1/(2γ) = 50 ms, so 20 runs fit in 1 s.', why: 'Maximise N t exp(−2γt).' },
            { do: 'GHZ: t = 1/(2Nγ) = 5 ms, so 200 runs fit.', why: 'Maximise N² t exp(−2Nγt).' },
            { do: <>Visibility at the best time: e<sup>−1/2</sup> = 0.607 in both cases.</>, why: 'γt = 1/2 for one qubit, Nγt = 1/2 for the GHZ state.' },
            { do: 'δω = √(2eγ/(NT)) = √(2 × 2.718 × 10/10) = 2.332 rad/s for both.', why: 'One over the square root of the peak rate times T.' },
          ]}
          answer={<p>Both strategies reach δω = 2.332 rad/s. The GHZ probe runs ten times shorter and ten times more often, and ends up exactly where the separate qubits are.</p>}
        />

        <Rail>
          <Takeaway>
            Independent dephasing shrinks the GHZ visibility as e<sup>−Nγt</sup>. At the
            best run time, a GHZ probe and N separate qubits give the same
            frequency resolution (Huelga et al. 1997).
          </Takeaway>
          <Trap
            claim="A GHZ probe is always better because 1/N is smaller than 1/√N."
            truth="1/N is the error per shot with no noise. With dephasing the GHZ run must be N times shorter to keep its visibility. A shorter run carries less information about the frequency, and at the best run time that loss cancels the gain exactly."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Eight qubits dephase at γ = 0.1 per ms, and the run time is fixed. Below what run time does a GHZ shot beat eight separate qubits read once?"
          answer={<>The GHZ error is 1/(8e<sup>−8γt</sup>) and the separate error is 1/(√8 e<sup>−γt</sup>). GHZ wins while 8e<sup>−8γt</sup> &gt; √8 e<sup>−γt</sup>, that is while t &lt; ln √8 / (7γ) = 1.040/0.7 = 1.485 ms. At t = 1 ms the GHZ error is 0.278 against 0.391; at t = 3 ms it is 1.378 against 0.477.</>}
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-adaptive') && (
      <Part
        id="part-adaptive"
        index={4}
        eyebrow="Resolving the ambiguity"
        title="A ladder of probe sizes finds φ in the full circle"
        lede="A big probe is precise but ambiguous; a small one is coarse but unambiguous. Use both, smallest first."
      >
        <Split>
        <Prose>
          <p>
            A probe that gathers Mφ, read with the parity, reports β = Mφ
            modulo 2π. To read β in the full circle it needs two settings: the
            plain parity gives cos Mφ, and the same parity after an extra phase
            of −π/2 on one qubit gives sin Mφ. Together they fix β.
          </p>
          <p>
            From β there are M candidates for φ, namely (β + 2πj)/M for
            j = 0, …, M − 1, spaced 2π/M apart. The probe cannot choose between
            them. A smaller probe can, provided its own error is well below
            half the spacing.
          </p>
          <p>
            So use a ladder. Stage 1 uses M = 1 and gives a rough φ in the full
            circle. Stage 2 uses M = 2: of its two candidates, keep the one
            nearer the stage 1 estimate. Stage 3 uses M = 4, and so on,
            doubling each time. Each stage is twice as precise as the last, and
            the previous stage has already narrowed φ enough to pick the right
            candidate. This is the idea behind Kitaev's phase estimation, used
            in quantum algorithms for the same reason.
          </p>
          <p>
            The probe of size M can be a GHZ state of M qubits, or one qubit
            that sees the phase M times in a row. In 2007 Brendon Higgins,
            Dominic Berry, Stephen Bartlett, Howard Wiseman and Geoff Pryde used
            the second form with single photons passed repeatedly through the
            phase, and an adaptive measurement, to reach Heisenberg scaling
            without any entanglement.
          </p>
        </Prose>

        <Figure
          id="ladder"
          label="A ladder of probe sizes"
          caption="The true phase is φ = 2.00. Each row is a stage with a probe of size M = 1, 2, 4, 8, read 24 times with the cos setting and 24 with the sin setting. β is what that stage measures; the estimate is the candidate nearest the stage above. With seed 1 the estimates are 1.837, 1.963, 1.963 and 1.974, an error of 0.026. Press New shots to draw again."
        >
          <ProbeLadder />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Reading the ladder for seed 1"
          question="The ladder with φ = 2.00 measures β = 1.837 at M = 1 and β = 3.927 at M = 2. Which candidate does stage 2 keep?"
          steps={[
            { do: 'Stage 1: one candidate, 1.837.', why: 'M = 1 is unambiguous.' },
            { do: 'Stage 2 candidates: 3.927/2 = 1.963 and (3.927 + 2π)/2 = 5.105.', why: '(β + 2πj)/M for j = 0, 1.' },
            { do: 'Keep 1.963, which is 0.13 from 1.837; 5.105 is 3.02 away around the circle.', why: 'The nearer candidate to the previous estimate.' },
            { do: 'Stages 3 and 4 refine it to 1.963 and 1.974.', why: 'Error 0.026 after 720 phase uses.' },
          ]}
          answer={<p>Stage 2 keeps 1.963. The final estimate is 1.974, error 0.026. The probe sizes used were 1, 2, 4 and 8, and the 2π/8 ambiguity of the last stage never appeared.</p>}
        />

        <Rail>
          <Takeaway>
            A probe of size M reports Mφ mod 2π, with M candidates for φ. A
            ladder M = 1, 2, 4, … keeps at each stage the candidate nearest the
            previous estimate, and so finds φ in the full circle.
          </Takeaway>
          <Trap
            claim="The ladder needs entangled states at every stage."
            truth="Any probe that gathers Mφ works, including one qubit that sees the phase M times. Higgins et al. reached Heisenberg scaling that way in 2007, with no entanglement at all."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Why must a stage's error be small compared with half the spacing 2π/M of the next stage's candidates?"
          answer="The next stage picks the candidate nearest the current estimate. If the current error were comparable to half the spacing, the wrong candidate could be nearer, and the estimate would jump by a whole 2π/M. That is why each stage needs enough shots."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-collective-spin') && (
      <Part
        id="part-collective-spin"
        index={5}
        eyebrow="The collective spin"
        title="N qubits as one spin of length N/2"
        lede="A second family of entangled probes works with large N. To describe it, treat the N qubits as one big spin."
      >
        <Split>
        <Prose>
          <p>
            Write each qubit as a spin ½ with components X/2, Y/2, Z/2. The
            collective spin adds them over the N qubits:
          </p>
          <MathText value="J_x = \tfrac{1}{2}\sum_i X_i, \qquad J_y = \tfrac{1}{2}\sum_i Y_i, \qquad J_z = \tfrac{1}{2}\sum_i Z_i" display />
          <p>
            When every qubit is in the same state, the register is symmetric
            under swapping qubits. Symmetric states form a space of dimension
            N + 1, spanned by the Dicke states |J, m⟩ with J = N/2 and
            m = −J, …, J, where m is half the difference between the number of
            qubits up and down. All the states in the rest of this chapter
            live in that space, which is why 100 qubits need 101 numbers, not
            2<sup>100</sup>.
          </p>
          <p>
            Put every qubit in |+⟩, the +1 state of X. This is a coherent spin
            state: the collective spin points along x with ⟨Jx⟩ = N/2, the
            longest a spin of N qubits can be. The qubits are independent, so
            their variances add. Each qubit has Var(Y/2) = Var(Z/2) = ¼, so
          </p>
          <MathText value="\mathrm{Var}(J_y) \;=\; \mathrm{Var}(J_z) \;=\; \frac{N}{4}" display />
          <p>
            This spread is called projection noise: each qubit, measured along
            y or z, gives ±½ at random. On the collective Bloch sphere, of
            radius N/2, the state is a disc of radius ΔJ = √N/2 at the tip of
            the arrow. A small rotation by φ moves the tip by (N/2)φ. It is
            visible once it exceeds the disc, which gives
            δφ = (√N/2)/(N/2) = 1/√N, the standard quantum limit.
          </p>
        </Prose>

        <Figure
          id="sphere"
          label="The uncertainty disc"
          caption="Pick N. Left: the collective Bloch sphere of radius N/2 with the mean spin along x and its uncertainty disc. Right: the disc face on, in the plane of Jy and Jz. Its radius is ΔJ = √(N/4). At N = 100 that is 5 on a sphere of radius 50, an angle of 0.1 rad: the standard quantum limit 1/√N."
        >
          <ProbeSpinSphere />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A hundred atoms"
          question="N = 100 qubits all in |+⟩. Find ⟨Jx⟩, Var(Jz), ΔJz and the smallest rotation angle the disc allows."
          steps={[
            { do: '⟨Jx⟩ = N/2 = 50.', why: 'Each qubit contributes ⟨X/2⟩ = ½.' },
            { do: 'Var(Jz) = N/4 = 25.', why: 'Independent variances of ¼ add.' },
            { do: 'ΔJz = √25 = 5.', why: 'Standard deviation.' },
            { do: 'δφ = ΔJz/⟨Jx⟩ = 5/50 = 0.1 rad = 1/√100.', why: 'The tip must move by one disc radius.' },
          ]}
          answer={<p>The disc has radius 5 on a sphere of radius 50, so the smallest resolvable angle is 0.1 rad, exactly 1/√N.</p>}
        />

        <Rail>
          <Takeaway>
            N spin-½ along x form a collective spin with ⟨Jx⟩ = N/2 and
            Var(Jy) = Var(Jz) = N/4. The disc's angular size, 1/√N, is the
            standard quantum limit.
          </Takeaway>
          <RealWorld title="Clocks already work here">
            Atomic clocks with thousands of atoms read a collective spin. Their
            best runs are limited by exactly this projection noise, which is
            why squeezing it is worth the trouble. The{' '}
            <LessonLink id="trapped_ions_and_atoms" /> lesson describes the
            atoms themselves.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="A coherent spin state of N = 400 qubits points along x. What is Var(Jy), and what angle does its disc span?"
          answer="Var(Jy) = 400/4 = 100, so ΔJy = 10 on a sphere of radius 200. The angle is 10/200 = 0.05 rad = 1/√400."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-squeezing') && (
      <Part
        id="part-squeezing"
        index={6}
        eyebrow="Spin squeezing"
        title="Twisting squeezes the disc into an ellipse"
        lede="Make the uncertainty smaller in the direction the signal moves the spin, at the cost of the direction it does not."
      >
        <Split>
        <Prose>
          <p>
            Masahiro Kitagawa and Masahito Ueda proposed one-axis twisting in
            1993. An interaction between the qubits produces the evolution
          </p>
          <MathText value="U(\mu) \;=\; \exp\!\big(-i\,\mu\, J_z^2/2\big)" display />
          <p>
            where μ, the twisting strength, grows with the interaction time.
            Its effect is a rotation about z whose angle grows with Jz: parts
            of the disc above the equator turn one way, parts below turn the
            other. The disc shears into an ellipse. Its short axis is tilted
            from Jz by an angle θ, and its area stays roughly the same.
          </p>
          <p>
            In a Ramsey sequence the signal tilts the spin toward one axis and
            the readout measures that component. Call the readout component
            J<sub>θ</sub>, at angle θ from Jz in the plane of Jy and Jz. A rotation about
            x before the signal turns the ellipse so that its short axis is the
            read one. Then the error is δφ = ΔJ<sub>θ</sub>/⟨Jx⟩, and David Wineland and
            colleagues (1992, 1994) compared it with the standard limit through
          </p>
          <MathText value="\xi^2 \;=\; \frac{N\,\mathrm{Var}(J_{\perp,\min})}{\langle J_x\rangle^2}, \qquad \delta\varphi \;=\; \frac{\xi}{\sqrt N}" display />
          <p>
            For the coherent spin state ξ² = N(N/4)/(N/2)² = 1. Below 1, the
            state beats the standard limit, and the gain in variance is 1/ξ²,
            usually quoted in decibels, 10 log₁₀ ξ², where a negative number
            is a gain. The numerator rewards a
            narrow ellipse; the denominator punishes a shorter spin, because
            twisting also spreads the state around the sphere and shortens
            ⟨Jx⟩. Twist too far and ξ² climbs back above 1.
          </p>
          <p>
            Anders Sørensen, Lu-Ming Duan, Ignacio Cirac and Peter Zoller showed
            in 2001 that ξ² &lt; 1 is impossible for any separable state. A
            measured ξ² below 1 therefore certifies that the atoms are
            entangled.
          </p>
        </Prose>

        <Figure
          id="twist"
          label="Twisting the disc"
          caption="N = 100. Drag the twisting strength μ. The dashed circle is the untwisted disc, radius 5. The ellipse shows the smallest and largest spread, with its short axis at θ from Jz. At μ = 0.100 the short axis is tilted −12.3° and ξ² = 0.063, a gain of 12.0 dB. Read along bare Jz instead and ξ² = 1.281, worse than no twisting."
        >
          <ProbeTwist />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A hundred atoms, twisted"
          question="N = 100 qubits along x are twisted with μ = 0.10. Find ξ² along the best axis and in decibels, and compare reading the bare Jz."
          steps={[
            { do: '⟨Jx⟩ falls from 50 to 44.18.', why: 'Twisting spreads the state around the sphere.' },
            { do: 'The smallest perpendicular variance is 1.229, along θ = −12.3°.', why: 'Down from 25 for the coherent state.' },
            { do: 'ξ² = 100 × 1.229 / 44.18² = 0.063, that is −12.0 dB.', why: 'Wineland parameter; 10 log₁₀ 0.063.' },
            { do: 'Along Jz, Var(Jz) is still 25, so ξ² = 100 × 25 / 44.18² = 1.281.', why: 'Twisting about z cannot change Jz.' },
          ]}
          answer={<p>Along the right axis the gain is 1/0.063 ≈ 16 in variance, as if there were 16 times as many atoms. Along the wrong axis the twisted state is worse than the untwisted one. This μ is the optimum for N = 100.</p>}
        />

        <Rail>
          <Figure
            id="scaling"
            label="The best squeezing against N"
            caption="For each N the twist μ is chosen to minimise ξ². On log axes the points lie close to the dashed line of slope −2/3, slightly steeper at these sizes (−0.69 from 10 to 100, −0.72 from 100 to 1000). At N = 100 the best is ξ² = 0.063 at μ = 0.101; at N = 1000 it is 0.012, about −19.2 dB."
          >
            <ProbeXiScaling />
          </Figure>
          <Takeaway>
            ξ² = N Var(J<sub>⊥,min</sub>)/⟨Jx⟩². Below 1 it is a gain of 1/ξ² in variance
            and proof of entanglement. One-axis twisting reaches roughly
            N<sup>−2/3</sup>, short of the Heisenberg 1/N.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="A squeezed state has ξ² = 0.25. What is the gain in decibels, and what is δφ for N = 100?"
          answer="10 log₁₀ 0.25 = −6.02 dB, a gain of 4 in variance. δφ = ξ/√N = 0.5/10 = 0.05 rad, half the standard limit of 0.1."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-experiments') && (
      <Part
        id="part-experiments"
        index={7}
        eyebrow="In experiments"
        title="Squeezed clocks, squeezed light, and GHZ ions"
        lede="Entangled probes are in use, mostly where the probes are many and the noise is under control."
      >
        <Split>
        <Prose>
          <p>
            Spin-squeezed atoms. Ensembles of cold atoms have been squeezed by
            interactions through an optical cavity and by atom-atom collisions,
            and the squeezed states have been used in atom interferometers and
            atomic clocks. In optical lattice clocks, groups have shown
            squeezing of a few decibels on the clock transition itself and
            compared two squeezed ensembles directly. The gains are modest
            because, as part 03 warned, the harm done by noise acting on each
            atom grows with the number of entangled atoms and eats into the
            advantage.
          </p>
          <p>
            Squeezed light. The same idea applies to the quadratures of a
            light field instead of a spin; <LessonLink id="states_of_light" />{' '}
            defines quadratures and squeezed light. LIGO and Virgo inject a squeezed
            vacuum into the unused port of their interferometers, the dark
            port, and have done so in every observing run since 2019. It
            lowers the photon shot noise that limits them at high frequencies,
            which raises the rate of detected events. At those frequencies each
            detector measures below the shot-noise limit for its laser power.
          </p>
          <p>
            GHZ states of trapped ions. Dietrich Leibfried and colleagues at
            NIST prepared three beryllium ions in a GHZ state in 2004 and used
            it for Ramsey spectroscopy. The fringe repeated three times faster,
            as part 02 predicts, and the measured sensitivity was better than
            three separate ions could give. Ion experiments since then have
            made larger GHZ states, and their fidelity falls as N grows, for
            the reason of part 03.
          </p>
          <p>
            The pattern is the same everywhere. Entanglement helps most when
            the probe count is large, the noise acting on each probe is small
            compared with the measurement time, and the readout is clean.
          </p>
        </Prose>

        <Rail>
          <Worked
            title="What a few decibels buys"
            question="A clock reports 3 dB of metrological squeezing. What is ξ², and how many times as many unsqueezed atoms would match it?"
            steps={[
              { do: <>ξ² = 10<sup>−3/10</sup> = 0.501.</>, why: 'Undo 10 log₁₀ ξ² = −3.' },
              { do: 'The variance gain is 1/ξ² = 2.0.', why: 'Variance scales as 1/N for unsqueezed atoms.' },
              { do: 'δφ improves by √2.0 = 1.41.', why: 'Square root of the variance gain.' },
            ]}
            answer={<p>3 dB of squeezing is worth doubling the atom number. That is useful, but far from the factor of about 16 that ideal twisting gives at N = 100 (Fig. 6), and further still from what it gives for larger N.</p>}
          />
          <Takeaway>
            Squeezed atoms in clocks and interferometers, squeezed light in
            LIGO and Virgo since 2019, and GHZ ions in spectroscopy all beat
            the standard limit by modest factors, limited by noise on each
            probe.
          </Takeaway>
          <Trap
            claim="Squeezing in LIGO means the mirrors are entangled."
            truth="LIGO squeezes the light: the vacuum entering the dark port has less noise in one quadrature. The squeezing is in the field, not in the mirrors."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Why are the gains in squeezed clocks a few decibels and not the −12 dB the twisting figure shows for N = 100?"
          answer="The figure has no noise and a perfect readout. In a clock, dephasing of each atom, losses and detection noise all add variance; like the GHZ case of part 03, noise acting on every atom limits how much of the ideal gain survives."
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
        lede="Seven claims, each next to the formula or figure that supports it."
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
            A GHZ probe gathers Nφ and reaches 1/N per shot, but dephasing
            cancels the gain at the best run time. Squeezing reduces the
            projection noise in one direction, ξ² &lt; 1, and survives in
            larger ensembles.
          </Takeaway>
          <SelfCheck
            question="In one sentence: why do GHZ probes and squeezed states both fall short of 1/N in practice?"
            answer="Noise acting independently on each probe grows with N in an entangled state, so the best strategy shortens the run or limits the entanglement, and the gain over 1/√N stays a modest factor."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The lab below lets you vary N, the phase and the dephasing of a GHZ probe, then twist a spin of up to 100 qubits and read ξ² in decibels. The last lesson, <LessonLink id="sensors_in_the_field" />, turns to sensors in use, and the course capstone, the <Link to="/projects/ramsey-magnetometer" className="lesson-link">Ramsey magnetometer project</Link>, builds one.</>}
        settled={[
          'Prepare a GHZ probe and compute the phase Nφ it gathers.',
          'Read it by parity, with δφ = 1/N and period 2π/N.',
          'Show why dephasing cancels the GHZ gain at the best run time.',
          'Resolve the ambiguity with a ladder of probe sizes.',
          'Compute projection noise and the Wineland parameter ξ².',
        ]}
        deferred={[
          {
            k: 'Optimal noisy states',
            v: <>Partly entangled states do slightly better than GHZ under dephasing. The <LessonLink id="quantum_limits" /> lesson gives the bound they approach.</>,
          },
          {
            k: 'Two-axis twisting and measurement-based squeezing',
            v: 'Other interactions squeeze closer to 1/N, and a quantum nondemolition measurement can squeeze an ensemble without any interaction between the atoms.',
          },
          {
            k: 'Error correction for sensing',
            v: 'Some noise can be corrected during the run, which restores Heisenberg scaling when the noise and the signal point in different directions.',
          },
          {
            k: 'Further reading',
            v: 'Giovannetti, Lloyd and Maccone, Nature Photonics 5, 222 (2011). Pezzè, Smerzi, Oberthaler, Schmied and Treutlein, Reviews of Modern Physics 90, 035005 (2018), on entangled atomic ensembles. Degen, Reinhard and Cappellaro, Reviews of Modern Physics 89, 035002 (2017), the section on entanglement-enhanced sensing.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

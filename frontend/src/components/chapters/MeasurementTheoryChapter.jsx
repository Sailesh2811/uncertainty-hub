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
import MtTwoStates from './figures/MtTwoStates.jsx'
import MtPovm from './figures/MtPovm.jsx'
import MtMeter from './figures/MtMeter.jsx'
import MtWeakUpdate from './figures/MtWeakUpdate.jsx'
import MtTrajectories from './figures/MtTrajectories.jsx'
import MtTradeoff from './figures/MtTradeoff.jsx'
import MtSql from './figures/MtSql.jsx'
import MtQnd from './figures/MtQnd.jsx'
import './chapters.css'

/**
 * Quantum Measurement Theory, QTM 08 Introduction to Quantum Sensing (AICTE
 * syllabus line: "Quantum measurements: projective, non-orthogonal, weak
 * continuous, error-disturbance, standard quantum limit, QND").
 *
 * Follows Wiseman and Milburn, Quantum Measurement and Control (quantum
 * measurement theory; quantum trajectories), Braginsky and Khalili, Quantum
 * Measurement, Jacobs and Steck (2006) for continuous measurement, Clerk et
 * al. (2010) for imprecision and back-action, and Ozawa (2003).
 *
 * Nine parts on four pages:
 *
 *  - 01 two overlapping states: Helstrom against a Z guess.
 *  - 02 Kraus operators and POVMs: the never-wrong measurement, the trine.
 *  - 03 the von Neumann meter: a pointer of spread σ.
 *  - 04 one weak reading: Bayes, a pure state stays pure, the average dephases.
 *  - 05 continuous measurement: seeded trajectories, Γ and the time to learn.
 *  - 06 error and disturbance: the trade-off, imprecision times back-action, Ozawa.
 *  - 07 the standard quantum limit for a free mass, √(ħτ/m).
 *  - 08 quantum non-demolition measurement, dispersive readout, back-action evasion.
 *  - 09 the chapter on one page.
 *
 * Every number comes from lib/sensing/measurementTheory.js; the chapter test
 * pins the worked examples against it.
 */

const FIGURES = ['twostates', 'povm', 'meter', 'weak', 'trajectories', 'tradeoff', 'sql', 'qnd']

const RECORD = [
  { k: 'Assumes', v: <>Projective measurement and the Born rule from <LessonLink id="postulates_and_dirac" />, the best guess between two states from <LessonLink id="distance_measures" />, Kraus operators from <LessonLink id="quantum_channels" />, and <LessonLink id="ramsey_interferometry" /> and <LessonLink id="quantum_limits" />.</> },
  { k: 'Figures', v: '8, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Eight worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'Two states with overlap s can be told apart in one shot with probability at most ½(1 + √(1 − s²)).', rests: 'Helstrom. For |0⟩ and |+⟩, s = 0.707: the best guess is 0.854 and a Z guess 0.750 (Fig. 1).' },
  { claim: 'A general measurement is a set of Kraus operators Mm with Σ Mm†Mm = I. The POVM elements Em = Mm†Mm give the probabilities, and there may be more of them than the dimension.', rests: 'The never-wrong measurement on |0⟩ and |+⟩ succeeds 0.293 of the time and is unsure 0.707. On the trine a POVM guesses 0.667, every projective guess at most 0.622 (Fig. 2).' },
  { claim: 'A measurement is an interaction with a meter followed by reading the meter. The meter spread σ sets how strong it is.', rests: 'For σz with pointer peaks at ±1, the sign is right with probability Φ(1/σ) and the average coherence keeps exp(−1/2σ²) (Fig. 3).' },
  { claim: 'A weak reading moves a pure state a little and keeps it pure. Only the average over readings loses coherence.', rests: 'From |+⟩ with σ = 2, the reading x = 1 gives P(0) = 0.622 and coherence 0.485, against an average of 0.441 (Fig. 4).' },
  { claim: 'Continuous monitoring is many weak readings. Each trajectory ends in an eigenstate, with the Born frequencies, and the average decoheres at the measurement rate.', rests: 'Γ = 1 per µs: the answer is learnt by about 0.5 µs; 0.495 of 200 trajectories from |+⟩ end at |0⟩ (Fig. 5).' },
  { claim: 'The more a measurement learns, the more it disturbs. For position, imprecision times back-action is at least ħ/2.', rests: 'σ = 1 is right 0.841 of the time and keeps 0.607 of the coherence; σ = 0.5 is right 0.977 and keeps 0.135 (Fig. 6).' },
  { claim: 'Tracking a free mass, imprecision and back-action balance at the standard quantum limit √(ħτ/m).', rests: '40 kg over 10 ms: 1.62 × 10⁻¹⁹ m. Ten times stronger or weaker gives 7.07 times the SQL (Fig. 7).' },
  { claim: 'A QND measurement reads an observable that commutes with the Hamiltonian, so the answer repeats. It is how sensors get past the SQL.', rests: 'σz under H along σz repeats with probability 1; under H along σx at 1 MHz, 0.905 after 100 ns (Fig. 8).' },
]

export default function MeasurementTheoryChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('quantum_measurement_theory', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="quantum_measurement_theory"
        title="Quantum Measurement Theory"
        lede="The postulates describe a measurement as a projection: instant, complete and repeatable. Real sensors are gentler and messier. They read through a meter, learn a little at a time, and disturb what they read. This lesson gives the general rules for any measurement and shows what they say about the limits of sensing."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Find the best chance of telling two overlapping states apart.</li>
            <li>Write a measurement as Kraus operators and check that a POVM is valid.</li>
            <li>Describe a measurement as a meter coupled to the system, and say what makes it weak.</li>
            <li>Update a state after a weak reading, and explain why the average dephases.</li>
            <li>Read a continuous measurement as a quantum trajectory.</li>
            <li>Compute the standard quantum limit for a free mass.</li>
            <li>Say what makes a measurement quantum non-demolition, and why sensors want one.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-limits') && (
      <Part
        id="part-limits"
        index={1}
        eyebrow="Beyond projectors"
        title="Two states that overlap cannot be told apart for sure"
        lede="A projective measurement is the textbook kind. It is also the reason two overlapping states can never be told apart with certainty."
      >
        <Split>
        <Prose>
          <p>
            In the <LessonLink id="postulates_and_dirac" /> lesson a
            measurement is projective. An observable has eigenvalues and
            orthogonal eigenspaces with projectors Pm. Outcome m happens with
            probability ⟨ψ|Pm|ψ⟩, and the state jumps to Pm|ψ⟩, normalised.
            Measuring again gives m again.
          </p>
          <p>
            That rule has three limits. A qubit measurement has at most two
            outcomes, one per dimension. The state is changed completely in
            one step. And many real readouts are not repeatable at all: a
            photon detector destroys the photon it counts.
          </p>
          <p>
            The first limit shows up in a sensing question. Suppose a qubit
            is in one of two known states, |ψ1⟩ or |ψ2⟩, with equal
            chance, and you must say which after one measurement. If the
            states are orthogonal, a measurement in their basis never fails.
            If they overlap, no measurement can always succeed. Write the
            overlap s = |⟨ψ1|ψ2⟩|. The best chance of guessing right is
            Helstrom&apos;s result from the{' '}
            <LessonLink id="distance_measures" /> lesson:
          </p>
          <MathText value="P_{\text{best}} = \tfrac12\left(1 + \sqrt{1 - s^2}\right)" display />
          <p>
            Here the two states sit on the x-z circle of the Bloch sphere at
            an angle θ apart, so s = cos(θ/2). For |0⟩ and |+⟩, θ = 90° and
            s = 0.707.
          </p>
        </Prose>

        <Figure
          id="twostates"
          label="Guessing between two states"
          caption="Left: |0⟩ (up) and a second state ψ2 at angle θ on the Bloch circle. Right: the chance of naming the state correctly in one shot, three ways. The Z guess measures σz and names |0⟩ on outcome 0. The best guess is Helstrom's measurement. The never-wrong measurement is part 02's: it never names the wrong state, but it is unsure the rest of the time. Drag θ to 180°: the states become orthogonal and every bar reaches 1."
        >
          <MtTwoStates />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="|0⟩ or |+⟩?"
          question="A qubit is |0⟩ or |+⟩ with equal chance. What is the overlap, the success of a Z guess, and the best possible success?"
          steps={[
            { do: 's = |⟨0|+⟩| = 1/√2 = 0.707.', why: 'The overlap of the two states.' },
            { do: 'Z guess: |0⟩ always gives 0; |+⟩ gives 1 half the time. P = ½(1 + ½) = 0.750.', why: 'Name |0⟩ on outcome 0 and |+⟩ on outcome 1.' },
            { do: 'Best: ½(1 + √(1 − 0.5)) = ½(1 + 0.707) = 0.854.', why: 'Helstrom, with s² = 0.5.' },
          ]}
          answer={<p>The overlap is 0.707. A Z guess is right 75.0% of the time; the best measurement, whose two outcomes sit symmetrically either side of the pair, 85.4%. Nothing does better.</p>}
        />

        <Rail>
          <Takeaway>
            Two states with overlap s cannot be told apart for sure. The best
            one-shot success is ½(1 + √(1 − s²)), and only orthogonal states
            reach 1.
          </Takeaway>

          <Trap
            claim="A cleverer measurement could tell |0⟩ from |+⟩ every time."
            truth="Not in one shot. A measurement that always named the state could be used to copy whichever of the two you were given, and no-cloning forbids copying two non-orthogonal states. The overlap fixes the best success at 0.854."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Two states are 120° apart on the Bloch circle. What is the best one-shot success?"
          answer="s = cos 60° = 0.5, so P = ½(1 + √0.75) = ½(1 + 0.866) = 0.933."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-povm') && (
      <Part
        id="part-povm"
        index={2}
        eyebrow="POVMs and Kraus operators"
        title="Measurements with more outcomes than dimensions"
        lede="The general rule replaces projectors with measurement operators. It allows three outcomes on a qubit, and that buys something."
      >
        <Split>
        <Prose>
          <p>
            A general measurement is a set of measurement operators Mm, one
            per outcome m. They are also called Kraus operators, as in the{' '}
            <LessonLink id="quantum_channels" /> lesson. The rules are:
          </p>
          <MathText value="p(m) = \langle\psi|M_m^\dagger M_m|\psi\rangle, \qquad |\psi\rangle \to \frac{M_m|\psi\rangle}{\sqrt{p(m)}}, \qquad \sum_m M_m^\dagger M_m = I" display />
          <p>
            The last condition makes the probabilities add to 1 for every
            state. A projective measurement is the special case Mm = Pm.
          </p>
          <p>
            Often only the probabilities matter. Then the measurement is
            described by its POVM elements Em = Mm†Mm (POVM stands for
            positive operator-valued measure). Each Em must be positive,
            meaning ⟨ψ|Em|ψ⟩ ≥ 0 for every state, and they must add to the
            identity. Unlike projectors they need not be orthogonal, and
            there can be more of them than the dimension.
          </p>
          <p>
            Here is what that buys. Measure |0⟩ or |+⟩ with three outcomes.
            E1 points along |−⟩, the state orthogonal to |+⟩, so |+⟩ never
            triggers it: outcome 1 means &quot;it was |0⟩&quot; for certain.
            E2 points along |1⟩, orthogonal to |0⟩, and means &quot;it was
            |+⟩&quot;. Both carry the weight 1/(1 + s). E? is the rest and
            means &quot;don&apos;t know&quot;. This is unambiguous
            discrimination. It is never wrong, and it succeeds with
            probability 1 − s.
          </p>
          <p>
            Any POVM can be built as a projective measurement on the system
            together with an extra qubit, an ancilla. This is Naimark&apos;s
            theorem, and it is how such measurements are done in the
            laboratory.
          </p>
        </Prose>

        <Figure
          id="povm"
          label="A three-outcome measurement on a qubit"
          caption="Never wrong: the two measurement directions, E1 opposite |+⟩ and E2 along |1⟩. The bars show what each state produces: the right answer 0.293 of the time, the wrong one never, and &quot;unsure&quot; 0.707. Trine: three states 120° apart. The POVM with one element along each state guesses right 2/3 of the time; the best two-outcome projective measurement reaches only 0.622."
        >
          <MtPovm />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The never-wrong measurement on |0⟩ and |+⟩"
          question="Build E1, E2 and E? for |0⟩ or |+⟩, check E? is positive, and find the success and the unsure rate."
          steps={[
            { do: 'Weight w = 1/(1 + s) = 1/1.707 = 0.586.', why: 'The largest weight that keeps E? positive.' },
            { do: 'From |0⟩: p(1) = w |⟨−|0⟩|² = 0.586 × 0.5 = 0.293, p(2) = 0.', why: 'E1 = w|−⟩⟨−|, E2 = w|1⟩⟨1|.' },
            { do: 'p(?) = 1 − 0.293 = 0.707 = s.', why: 'The three probabilities add to 1.' },
            { do: 'The smaller eigenvalue of E? = I − E1 − E2 is 0.', why: 'E? sits on the edge of positivity, so w cannot grow.' },
          ]}
          answer={<p>Success 0.293, never wrong, unsure 0.707. It is right less often than Helstrom&apos;s 0.854, but when it answers it is certain.</p>}
        />

        <Rail>
          <Takeaway>
            A measurement is a set of Kraus operators with Σ Mm†Mm = I. Its
            POVM elements Em = Mm†Mm are positive and add to I, and a qubit
            may have three or more of them.
          </Takeaway>

          <Trap
            claim="A POVM never beats the best projective measurement."
            truth="For two states and the fewest errors, Helstrom's projective measurement is already best. For three trine states, the three-outcome POVM is right 0.667 of the time against 0.622 for any projective guess."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Two states have overlap 0.5. What are the success and the unsure rate of the never-wrong measurement?"
          answer="Success 1 − s = 0.5, unsure s = 0.5. Helstrom's best guess would be right 0.933 of the time but sometimes wrong."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-meter') && (
      <Part
        id="part-meter"
        index={3}
        eyebrow="The meter"
        title="Measuring is coupling to a meter, then reading the meter"
        lede="Von Neumann's model turns the abstract rule into a picture of an instrument, and shows where weak measurements come from."
      >
        <Split>
        <Prose>
          <p>
            No instrument looks at a qubit directly. It lets the qubit
            interact with a second system, the meter, and then reads the
            meter. John von Neumann described this in 1932.
          </p>
          <p>
            Take a meter with a pointer position x. The interaction moves the
            pointer by +1 if the qubit is |0⟩ (σz = +1) and by −1 if it is
            |1⟩ (σz = −1). The pointer did not start at an exact position: it
            has a spread σ. So after the interaction its position is
            Gaussian, centred on +1 or −1, with standard deviation σ.
          </p>
          <p>
            Reading x is a measurement of σz with infinitely many outcomes,
            one per value of x. Its Kraus operators are diagonal:
          </p>
          <MathText value="M(x) = \begin{pmatrix} g(x - 1) & 0 \\ 0 & g(x + 1) \end{pmatrix}, \qquad g(y)^2 = \frac{e^{-y^2/2\sigma^2}}{\sqrt{2\pi}\,\sigma}" display />
          <p>
            The spread σ sets the strength. If σ is much smaller than 1, the
            two peaks do not overlap, the reading names the state almost
            surely, and this is a projective measurement. If σ is much larger
            than 1, the peaks overlap almost completely. One reading then
            says very little. That is a weak measurement.
          </p>
          <p>
            Two numbers summarise a meter. The chance that the sign of x
            names the right state is Φ(1/σ), where Φ is the standard normal
            cumulative distribution from the{' '}
            <LessonLink id="statistics_and_noise" /> lesson. And averaged
            over every reading, the coherence ρ01 is multiplied by
            exp(−1/2σ²). That factor is the overlap of the two pointer
            states, exactly as the environment overlap was in the{' '}
            <LessonLink id="open_quantum_systems" /> lesson.
          </p>
        </Prose>

        <Figure
          id="meter"
          label="Two pointer peaks of spread σ"
          caption="Where the pointer lands if the qubit is |0⟩ (accent, around +1) or |1⟩ (cyan, around −1), each weighted by ½. Drag σ. At σ = 0.25 the peaks are far apart: one reading tells you the state. At σ = 4 they overlap almost entirely: one reading tells you little, and the coherence is barely touched."
        >
          <MtMeter />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A strong meter and a weak one"
          question="Compare a meter with σ = 0.5 and one with σ = 2: how often is the sign right, and what fraction of the coherence survives on average?"
          steps={[
            { do: 'σ = 0.5: Φ(1/0.5) = Φ(2) = 0.977.', why: 'The sign is right unless the noise exceeds 1, two standard deviations.' },
            { do: 'σ = 0.5: exp(−1/(2 × 0.25)) = exp(−2) = 0.135.', why: 'The coherence factor.' },
            { do: 'σ = 2: Φ(0.5) = 0.691, and exp(−1/8) = 0.882.', why: 'The same two formulas.' },
          ]}
          answer={<p>The strong meter is right 97.7% of the time and keeps 13.5% of the coherence. The weak meter is right only 69.1% of the time and keeps 88.2%.</p>}
        />

        <Rail>
          <Takeaway>
            A measurement couples the system to a meter, then reads the
            meter. A pointer spread σ well below the separation gives a
            projective measurement; well above it, a weak one.
          </Takeaway>

          <RealWorld title="Meters in the laboratory">
            In a superconducting qubit the meter is a microwave pulse in the
            readout resonator, and its phase is the pointer. In an ion trap
            it is fluorescence counted on a camera. Both are pointers with a
            spread.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="A meter has σ = 1. How often is the sign right, and how much coherence is kept on average?"
          answer="Φ(1) = 0.841, and exp(−1/2) = 0.607."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-weak') && (
      <Part
        id="part-weak"
        index={4}
        eyebrow="Weak measurement"
        title="A weak reading learns a little and moves the state a little"
        lede="One weak reading updates the state by Bayes' rule. The state stays pure; only the average over readings loses coherence."
      >
        <Split>
        <Prose>
          <p>
            Start in |+⟩, so P(0) = P(1) = ½, and read a meter with σ = 2.
            Suppose the reading is x = 1. Apply M(x) and normalise. Because
            M(x) is diagonal, the populations change by Bayes&apos; rule,
            with the Gaussian likelihoods as the evidence:
          </p>
          <MathText value="\frac{P(0 \mid x)}{P(1 \mid x)} = \frac{P(0)}{P(1)}\; e^{2x/\sigma^2}" display />
          <p>
            For x = 1 and σ = 2 the factor is e<sup>0.5</sup> = 1.649. A
            positive reading tilts the state towards |0⟩; a negative one
            towards |1⟩; a reading of 0 changes nothing.
          </p>
          <p>
            The state after one reading is still pure. M(x) has real,
            positive entries, so the amplitudes are rescaled but no phase
            noise is added. On the Bloch circle the point slides along the
            edge, up or down. Its coherence is √(P(0) P(1)), the largest a
            state with those populations can have.
          </p>
          <p>
            Disturbance appears only in the average. If you do not look at x,
            or look at many qubits and pool them, the coherence is the
            average over readings, which is ½ exp(−1/2σ²). For σ = 2 that is
            0.441. The difference between &quot;each outcome is pure&quot;
            and &quot;the average is mixed&quot; is the difference between
            a measurement you record and one you ignore.
          </p>
        </Prose>

        <Figure
          id="weak"
          label="One weak reading on |+⟩"
          caption="The state starts at |+⟩, on the right of the circle, and the meter has σ = 2. Drag the reading x. The cyan point is the state after the reading: it stays on the circle, so it stays pure, and moves up for a positive reading and down for a negative one. The dashed ring is the average over all readings, inside the circle at coherence 0.441."
        >
          <MtWeakUpdate />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="One reading, x = 1"
          question="A qubit in |+⟩ is read with σ = 2 and the reading is x = 1. Find P(0), ⟨σz⟩ and the coherence after, and the average coherence."
          steps={[
            { do: 'Likelihood ratio exp(2 × 1/4) = exp(0.5) = 1.649.', why: 'The Bayes factor for x = 1, σ = 2.' },
            { do: 'P(0) = 1.649/(1 + 1.649) = 0.622, so ⟨σz⟩ = 2 × 0.622 − 1 = 0.245.', why: 'The prior odds were 1.' },
            { do: 'Coherence √(0.622 × 0.378) = 0.485.', why: 'The state is still pure.' },
            { do: 'Average coherence ½ exp(−1/8) = 0.441.', why: 'Averaged over every reading x.' },
          ]}
          answer={<p>After the reading the qubit is a pure state with P(0) = 0.622 and coherence 0.485. Someone who does not know x must describe it by the average, with coherence 0.441.</p>}
        />

        <Rail>
          <Takeaway>
            A weak reading updates the state by Bayes&apos; rule and keeps a
            pure state pure. Averaged over readings, the coherence is
            multiplied by exp(−1/2σ²).
          </Takeaway>

          <Trap
            claim="A weak measurement leaves the state almost unchanged."
            truth="Each reading moves it a little, in a random direction set by the reading. Over many readings the moves add up, which is part 05."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="The reading is x = 0. What happens to the state?"
          answer="Nothing. The likelihoods of x = 0 are equal for |0⟩ and |1⟩, so P(0) stays 0.5 and the state stays |+⟩."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-continuous') && (
      <Part
        id="part-continuous"
        index={5}
        eyebrow="Continuous measurement"
        title="Many weak readings collapse a qubit gradually"
        lede="Watch a qubit with a stream of weak readings. Each record is a quantum trajectory that wanders to an eigenstate."
      >
        <Split>
        <Prose>
          <p>
            A continuous measurement is a stream of weak readings, one every
            short time step dt. Readings combine: n readings of spread σ are
            worth one reading of spread σ/√n. So information grows steadily
            with time.
          </p>
          <p>
            Choose the step spread so that the average coherence falls by
            exp(−Γ dt) per step. That needs σ<sup>2</sup> = 1/(2Γ dt). Γ is
            the measurement rate: the rate at which the measurement dephases
            the qubit. After a time t the accumulated readings have spread
          </p>
          <MathText value="\sigma_{\text{eff}} = \frac{1}{\sqrt{2\Gamma t}}, \qquad \overline{|\rho_{01}|} = \tfrac12 \sin\theta_0\, e^{-\Gamma t}" display />
          <p>
            Here θ0 is the starting Bloch angle. The answer is learnt when
            σeff reaches 1, at t = 1/(2Γ). With Γ = 1 per µs and dt = 0.01 µs,
            each step has σ = 7.07, very weak, yet by 0.5 µs the readings
            name the state with probability 0.841, and by 2 µs with 0.977.
          </p>
          <p>
            One run of the record gives a quantum trajectory: the state,
            updated after every reading. Each trajectory wanders and ends near
            |0⟩ or |1⟩. Which one is random, and the fraction that end at
            |0⟩ is the Born probability cos²(θ0/2). Projective collapse is
            the limit of this process when Γ is very large. The ensemble
            average of the trajectories is the dephasing of the{' '}
            <LessonLink id="open_quantum_systems" /> lesson, with Γ as its
            rate.
          </p>
        </Prose>

        <Figure
          id="trajectories"
          label="Quantum trajectories under continuous σz monitoring"
          caption="Top: ⟨σz⟩ for twelve of 200 seeded trajectories, Γ = 1 per µs. Each starts at 0 (for |+⟩) and wanders until it settles near +1 (accent) or −1 (cyan). Bottom: the coherence averaged over all 200 (cyan) beside the prediction ½ sin θ0 exp(−Γt) (dashed). Start at θ0 = 60° and about three quarters settle at +1."
        >
          <MtTrajectories />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="How fast a measurement learns"
          question="A qubit in |+⟩ is monitored with Γ = 1 per µs in steps of 0.01 µs. Find the spread of one step, when the answer is learnt, and the average coherence at 1 µs. In the seeded run of 200 trajectories, how many end above zero?"
          steps={[
            { do: 'σ = √(1/(2 × 1 × 0.01)) = √50 = 7.07.', why: 'σ² = 1/(2Γ dt).' },
            { do: 'σeff = 1 at t = 1/(2Γ) = 0.5 µs; then Φ(1) = 0.841.', why: 'σeff = 1/√(2Γt).' },
            { do: 'Average coherence ½ exp(−1) = 0.184 at 1 µs.', why: 'sin 90° = 1.' },
            { do: 'The seeded run: 0.495 of 200 end above zero; its average coherence at 1 µs is 0.194.', why: 'Sampling noise of 200 trajectories, against 0.5 and 0.184.' },
          ]}
          answer={<p>Each step is very weak, but the answer is learnt in about 0.5 µs. Half the trajectories go each way, as the Born rule says for |+⟩.</p>}
        />

        <Rail>
          <Takeaway>
            Continuous measurement is many weak readings. Each trajectory
            ends in an eigenstate with the Born probability, and the average
            dephases at the measurement rate Γ.
          </Takeaway>

          <RealWorld title="Watching a qubit jump">
            Continuous weak readout of superconducting qubits is routine.
            Murch, Weber, Macklin and Siddiqi recorded single trajectories
            of a transmon in 2013 (Nature 502, 211), and Minev and
            colleagues caught and reversed a quantum jump mid-flight in 2019
            (Nature 570, 200).
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="A qubit starts at θ0 = 60°. What fraction of trajectories should end at |0⟩?"
          answer="cos²(30°) = 0.75. The seeded run of 200 gives 0.785, within the scatter of 200 samples."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-disturbance') && (
      <Part
        id="part-disturbance"
        index={6}
        eyebrow="Error and disturbance"
        title="Every measurement pays for what it learns"
        lede="Information and disturbance come from the same overlap. Turning one up turns the other up."
      >
        <Split>
        <Prose>
          <p>
            Parts 03 to 05 already show the trade-off. The meter learns more
            when its two pointer states overlap less, and the coherence
            factor is that same overlap. So a meter that tells you more
            leaves less coherence. There is no meter that learns everything
            and disturbs nothing.
          </p>
          <p>
            For position the trade-off has a standard form. A meter that
            reads position with imprecision Δx (the spread of its error) must
            give the object a random momentum kick, the back-action, of
            spread Δp at least
          </p>
          <MathText value="\Delta x\,\Delta p_{\text{ba}} \;\ge\; \frac{\hbar}{2}" display />
          <p>
            Imprecision is how little you learn; back-action is how much you
            disturb. Clerk and colleagues derive this from the noise of any
            linear detector. A detector that meets it with equality is called
            quantum limited.
          </p>
          <p>
            Heisenberg first stated the uncertainty principle as a
            trade-off of exactly this kind, between the error of a position
            measurement and the disturbance to momentum. The relation taught
            today, Δx Δp ≥ ħ/2, is about something else: the spreads of a
            state, measured on separate copies. Masanao Ozawa showed in 2003
            that the simple product of error ε and disturbance η can fall
            below ħ/2, and proved a three-term relation that always holds:
          </p>
          <MathText value="\varepsilon(A)\,\eta(B) + \varepsilon(A)\,\sigma(B) + \sigma(A)\,\eta(B) \;\ge\; \tfrac12\,\big|\langle [A, B] \rangle\big|" display />
          <p>
            Here σ(A) and σ(B) are the spreads of the state. Experiments with
            neutron spins (Erhart and colleagues, 2012) and photons (Rozema
            and colleagues, 2012) confirmed it. How best to define error and
            disturbance is still argued over, and Busch, Lahti and Werner
            give a different definition with a Heisenberg-like bound.
          </p>
        </Prose>

        <Figure
          id="tradeoff"
          label="Information against disturbance"
          caption="Each point is one meter spread σ. Across: the chance that one reading names the right state, Φ(1/σ). Up: the coherence an average state keeps, exp(−1/2σ²). Large σ sits top left: no information, no disturbance. Small σ sits bottom right: full information, coherence gone. Drag σ along the curve: no meter reaches the top right."
        >
          <MtTradeoff />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The kick from a nanometre measurement"
          question="A position is read with imprecision Δx = 1 nm. What is the smallest back-action spread in momentum, and the velocity spread for a 1 ng mass?"
          steps={[
            { do: 'Δp ≥ ħ/(2Δx) = 1.0546 × 10⁻³⁴ / (2 × 10⁻⁹) = 5.27 × 10⁻²⁶ kg m/s.', why: 'Imprecision times back-action is at least ħ/2.' },
            { do: 'Δv = Δp/m = 5.27 × 10⁻²⁶ / 10⁻¹² = 5.27 × 10⁻¹⁴ m/s.', why: '1 ng = 10⁻¹² kg.' },
          ]}
          answer={<p>The kick is 5.27 × 10⁻²⁶ kg m/s. Tiny, but it grows into a position error the longer you wait, which is part 07.</p>}
        />

        <Rail>
          <Takeaway>
            The more a measurement learns, the more it disturbs. For
            position, imprecision times back-action is at least ħ/2.
          </Takeaway>

          <Trap
            claim="Δx Δp ≥ ħ/2 says that measuring x disturbs p by at least ħ/(2Δx)."
            truth="That textbook relation is about the spreads of a state, not about a measurement. The error-disturbance trade-off is a separate statement, and Ozawa's form is the one that holds in general."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A position meter's imprecision is halved. What happens to its smallest back-action?"
          answer="It doubles. Δx Δp ≥ ħ/2, so halving Δx raises the least Δp by a factor of two."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-sql') && (
      <Part
        id="part-sql"
        index={7}
        eyebrow="The standard quantum limit"
        title="Imprecision against back-action for a free mass"
        lede="Measure where a mass is, wait, and measure again. The best you can do is set by the balance of two noises."
      >
        <Split>
        <Prose>
          <p>
            Track a free mass m: measure its position, wait a time τ, and
            predict where it is now. Two noises spoil the prediction. The
            first measurement had imprecision Δx. And its back-action gave a
            momentum kick of at least ħ/(2Δx), which after the wait has moved
            the mass by ħτ/(2mΔx). The two are independent, so they add in
            quadrature:
          </p>
          <MathText value="\Delta x_{\text{total}}^2 = \Delta x^2 + \left(\frac{\hbar\tau}{2m\,\Delta x}\right)^2" display />
          <p>
            A sharper measurement lowers the first term and raises the
            second. The total is smallest when the two are equal, at
            Δx = √(ħτ/2m), and its minimum is the standard quantum limit
            (SQL):
          </p>
          <MathText value="\Delta x_{\text{SQL}} = \sqrt{\frac{\hbar\tau}{m}}" display />
          <p>
            The name appeared in the{' '}
            <LessonLink id="quantum_limits" /> lesson too, as the 1/√N phase
            error of N independent probes. The two meet in the same idea: the
            best you can do with independent, unengineered quantum noise.
            Braginsky named the limit for position in the 1960s while
            designing gravitational-wave detectors, and LIGO&apos;s mirrors
            are the classic example.
          </p>
        </Prose>

        <Figure
          id="sql"
          label="The standard quantum limit for a free mass"
          caption="Both axes are in units of the SQL, √(ħτ/m), on log scales. The accent dashed line is the imprecision, rising to the right. The grey dashed line is the back-action spread, falling. The cyan curve is their sum in quadrature, lowest where the two cross. Move the imprecision ten times either side of the optimum: the total reaches 7.07 times the SQL at both ends."
        >
          <MtSql />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A 40 kg mirror over 10 ms"
          question="Find the SQL and the best imprecision for a 40 kg mass tracked over τ = 10 ms. What is the total if the imprecision is ten times the optimum?"
          steps={[
            { do: 'ħτ/m = 1.0546 × 10⁻³⁴ × 0.01 / 40 = 2.64 × 10⁻³⁸ m², so the SQL is 1.62 × 10⁻¹⁹ m.', why: 'Δx(SQL) = √(ħτ/m).' },
            { do: 'Best imprecision √(ħτ/2m) = 1.15 × 10⁻¹⁹ m.', why: 'Where imprecision equals back-action.' },
            { do: 'Ten times that: total² = (100 + 0.01) × ħτ/2m, so the total is √(100.01/2) = 7.07 times the SQL.', why: 'The back-action term falls by 100 and the imprecision rises by 100.' },
          ]}
          answer={<p>The SQL is 1.62 × 10⁻¹⁹ m, about a ten-thousandth of a proton&apos;s width. Measuring ten times too gently, or ten times too hard, is 7.07 times worse.</p>}
        />

        <Rail>
          <Takeaway>
            Tracking a free mass, imprecision and back-action balance at the
            standard quantum limit √(ħτ/m). A lighter mass or a longer wait
            raises it.
          </Takeaway>

          <Trap
            claim="The SQL is a law of nature, like the uncertainty principle."
            truth="It is the best you can do with independent imprecision and back-action. Correlating them, or measuring a quantity the back-action does not touch, gets below it. That is part 08."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A 1 ng membrane is tracked over 1 ms. What is its SQL?"
          answer="√(1.0546 × 10⁻³⁴ × 10⁻³ / 10⁻¹²) = √(1.05 × 10⁻²⁵) = 3.25 × 10⁻¹³ m."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-qnd') && (
      <Part
        id="part-qnd"
        index={8}
        eyebrow="Quantum non-demolition"
        title="Measurements that leave their answer alone"
        lede="If the measured quantity does not change between readings, the back-action never reaches it."
      >
        <Split>
        <Prose>
          <p>
            A quantum non-demolition (QND) measurement reads an observable A
            that the evolution does not change. Two conditions make this so:
            A commutes with the system&apos;s Hamiltonian, and with the
            coupling to the meter. Then the back-action goes into other
            quantities, A keeps its value, and a second reading repeats the
            first.
          </p>
          <p>
            Compare two qubits read twice with σz, 100 ns apart, with
            ω/2π = 1 MHz. If H = (ω/2)σz, σz commutes with H and the second
            reading always repeats the first. If H = (ω/2)σx, the state
            precesses away after the first reading, and the second agrees
            with probability (1 + cos ωt)/2 = 0.905.
          </p>
          <p>
            Dispersive readout of a superconducting qubit is QND. The
            coupling to the readout resonator is χσz a†a: the resonator
            frequency shifts by ±χ depending on σz, and the probe tone
            picks up a state-dependent phase. This term commutes with σz, so
            reading the phase does not flip the qubit (see{' '}
            <LessonLink id="superconducting_chip" />). In 2007 Haroche and
            colleagues used the same idea in reverse: atoms crossing a
            cavity counted its photons without absorbing them, and recorded
            single photons being born and lost (Gleyzes et al., Nature 446,
            297).
          </p>
          <p>
            QND is also how sensors pass the SQL. In back-action evasion the
            meter reads one quadrature of an oscillator and sends all of its
            back-action into the other quadrature, which is never read.
            Squeezed light cuts the imprecision below the vacuum level, and
            LIGO has injected it since 2019. Both are taught next, in{' '}
            <LessonLink id="states_of_light" />, and entanglement does the
            same for atoms in <LessonLink id="entangled_probes" />.
          </p>
        </Prose>

        <Figure
          id="qnd"
          label="Repeating a measurement of σz"
          caption="The chance that a second σz reading agrees with the first, after a wait t. Cyan: H along σz, which commutes with σz, so the answer always repeats: QND. Accent: H along σx at 1 MHz; the qubit precesses, and the repeat chance falls to 0.905 at 100 ns, 0.5 at 250 ns and 0 at 500 ns. Drag t."
        >
          <MtQnd />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Repeatable and not"
          question="A qubit is read in σz, then again 100 ns later. ω/2π = 1 MHz. Find the chance the readings agree if H = (ω/2)σz, and if H = (ω/2)σx."
          steps={[
            { do: 'H along σz: [σz, H] = 0, so the eigenstate after the first reading stays put. P = 1.', why: 'A conserved quantity is QND.' },
            { do: 'H along σx: ωt = 2π × 1 MHz × 100 ns = 0.628 rad = 36°.', why: 'The precession angle.' },
            { do: 'P = (1 + cos 36°)/2 = (1 + 0.809)/2 = 0.905.', why: 'The eigenstate is rotated by 36° on the Bloch sphere.' },
          ]}
          answer={<p>The QND reading repeats every time; the other one only 90.5% of the time after 100 ns, and never after 500 ns.</p>}
        />

        <Rail>
          <Takeaway>
            A QND measurement reads a quantity that commutes with the
            Hamiltonian and the coupling, so its answer repeats. Steering
            back-action away from what you read is how sensors get past the
            SQL.
          </Takeaway>

          <Trap
            claim="A QND measurement does not disturb the system."
            truth="It disturbs it fully, but only in the quantities conjugate to the one it reads. Dispersive readout dephases the qubit; it just does not flip it."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A photodetector absorbs each photon it counts. Is it a QND measurement of photon number?"
          answer="No. After counting, the photon is gone, so a second count gives 0. Haroche's atoms read the number without absorbing the photons, which is what made that measurement QND."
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
            Any measurement is a set of Kraus operators, realised by a meter.
            It learns as much as it disturbs. Independent imprecision and
            back-action set the SQL, and QND measurements get past it.
          </Takeaway>

          <SelfCheck
            question="A meter on σz has σ = 0.25. Is it weak or strong, and how much coherence does an average state keep?"
            answer="Strong: the peaks at ±1 are eight spreads apart. The coherence factor is exp(−1/(2 × 0.0625)) = exp(−8) = 0.000335."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below tells two states apart three ways, runs seeded quantum trajectories at any starting angle, and tracks a free mass against the standard quantum limit. Next in the course is <LessonLink id="states_of_light" />, which builds the coherent and squeezed states sensors use to get past it.</>}
        settled={[
          'Find the best one-shot chance of telling two states apart.',
          'Write a measurement as Kraus operators and check a POVM.',
          'Model a measurement as a meter with spread σ.',
          'Update a state after a weak reading.',
          'Read a continuous measurement as quantum trajectories.',
          'Compute the SQL for a free mass, and say what QND changes.',
        ]}
        deferred={[
          {
            k: 'Light as the meter',
            v: <>Coherent and squeezed states, and how a photodetector reads them, are <LessonLink id="states_of_light" /> and <LessonLink id="quantum_photodetection" />.</>,
          },
          {
            k: 'Feedback',
            v: 'A continuous record can be fed back to steer the qubit while it is measured. Wiseman and Milburn treat quantum feedback control.',
          },
          {
            k: 'Further reading',
            v: 'H. M. Wiseman and G. J. Milburn, Quantum Measurement and Control, the chapters on quantum measurement theory and on quantum trajectories. V. B. Braginsky and F. Ya. Khalili, Quantum Measurement. K. Jacobs and D. A. Steck, A straightforward introduction to continuous quantum measurement, Contemporary Physics 47, 279 (2006). A. A. Clerk et al., Introduction to quantum noise, measurement, and amplification, Reviews of Modern Physics 82, 1155 (2010). M. Ozawa, Physical Review A 67, 042105 (2003).',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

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
import BellCorrelator from './figures/BellCorrelator.jsx'
import BellStrategies from './figures/BellStrategies.jsx'
import BellAngles from './figures/BellAngles.jsx'
import BellLadder from './figures/BellLadder.jsx'
import BellNoise from './figures/BellNoise.jsx'
import BellGhz from './figures/BellGhz.jsx'
import BellDetection from './figures/BellDetection.jsx'
import './chapters.css'

/**
 * Bell inequalities, the last chapter of QTM 02 Principles of Quantum
 * Mechanics (2026-10-29): the foundations and entanglement line of the AICTE
 * syllabus. It once closed the Quantum Information Theory course.
 *
 * The entanglement chapter played the CHSH game and found 85% against a
 * classical 75%. This chapter turns the game into the inequality, proves the
 * classical limit, finds the quantum limit and proves it too, and then asks
 * what it takes for an experiment to make the result stick: noise, the GHZ
 * argument that needs no statistics, and the loopholes the 2015 tests closed.
 *
 * Eight parts on four pages:
 *
 *  - 01 correlators: E(a, b) = cos(a − b) for Φ+, against a local model.
 *  - 02 the CHSH inequality |S| ≤ 2, proved from the sixteen lists.
 *  - 03 the angles that reach 2√2, and why a product state cannot.
 *  - 04 Tsirelson's bound, proved by squaring the CHSH operator; the PR box.
 *  - 05 noise: S = 2√2 v, and entangled states that do not violate.
 *  - 06 GHZ: three qubits, four checks, no statistics.
 *  - 07 loopholes, the 2015 tests, and what the result is used for.
 *  - 08 the chapter on one page.
 *
 * Every number comes from lib/quantum/bellInequality.js, built on densityMatrix.js and
 * using the axes of the entanglement chapter's CHSH game; the chapter test
 * pins the worked examples against it.
 */

const FIGURES = ['correlator', 'strategies', 'angles', 'ladder', 'noise', 'ghz', 'detect']

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="entanglement" />, <LessonLink id="angular_momentum_and_spin" />, <LessonLink id="density_matrices" />, <LessonLink id="quantum_channels" /> and <LessonLink id="quantum_entropy" />: the CHSH game, Bell states, ρ, noisy pairs and the partial transpose test.</> },
  { k: 'Figures', v: '7, each computed from the correlations it shows' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'For Φ+ measured along Bloch angles a and b in the x-z plane, the correlator is E = cos(a − b).', rests: 'E = Tr ρ(A ⊗ B) with A = cos a Z + sin a X. A local hidden direction gives the straight line 1 − 2|Δ|/180° instead (Fig. 1).' },
  { claim: 'EPR asked whether outcomes are fixed in advance by local hidden variables; Bell showed experiment can decide.', rests: 'For the singlet at 0°, 60°, 120°, Bell’s 1964 inequality |E(a, b) − E(a, c)| ≤ 1 + E(b, c) reads 1 ≤ 0.5, which fails.' },
  { claim: 'Every local model satisfies |S| ≤ 2, where S = E(a0, b0) + E(a0, b1) + E(a1, b0) − E(a1, b1).', rests: 'Each prepared list gives A0(B0 + B1) + A1(B0 − B1) = ±2, and averages stay within 2 (Fig. 2).' },
  { claim: 'A Bell pair at angles 0°, 90°, 45°, −45° reaches S = 2√2; the game win rate is ½ + S/8.', rests: 'Four correlators of size cos 45° with the right signs (Fig. 3).' },
  { claim: 'No quantum state reaches more than 2√2.', rests: 'Tsirelson: C² = 4I − [A0, A1] ⊗ [B0, B1], and each commutator has size at most 2. A PR box would reach 4 without signalling (Fig. 4).' },
  { claim: 'A Bell pair with visibility v gives S = 2√2 v, so it violates only above v ≈ 0.707, though it stays entangled down to 1/3.', rests: 'The noise term I/4 has no correlations (Fig. 5).' },
  { claim: 'The GHZ state contradicts every local list in a single pattern of outcomes, not just on average.', rests: 'XXX = +1 while XYY = YXY = YYX = −1; the product of the last three forces XXX = −1 (Fig. 6).' },
  { claim: 'A convincing test must close the locality and detection loopholes; the 2015 experiments did both.', rests: 'With silent detectors counted, S beats 2 only above η ≈ 0.828 (Fig. 7).' },
]

export default function BellInequalitiesChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('bell_inequalities', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="bell_inequalities"
        title="Beyond the CHSH Game"
        lede="The entanglement lesson played a game that a Bell pair wins 85% of the time and any prepared plan only 75%. This chapter turns that game into an inequality, proves both limits, and asks what an experiment needs before the result can be trusted."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Compute correlators of a two-qubit state and the CHSH value S.</li>
            <li>Prove that every local model has |S| ≤ 2.</li>
            <li>Choose the angles that give S = 2√2, and prove that nothing quantum goes higher.</li>
            <li>Say how much noise a Bell test tolerates, and why entanglement alone is not enough.</li>
            <li>Run the GHZ argument, which needs no statistics.</li>
            <li>Name the loopholes of a Bell test and how the 2015 experiments closed them.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-correlator') && (
      <Part
        id="part-correlator"
        index={1}
        eyebrow="Correlators"
        title="One number for how often two answers agree"
        lede="How do you capture in one number whether two measurements tend to agree? Record each outcome as +1 or −1 and average the product: that is the correlator."
      >
        <Split>
        <Prose>
          <p>
            Alice measures her qubit along the Bloch angle a in the x-z plane,
            which is the observable A = cos a Z + sin a X with outcomes ±1. Bob
            does the same at angle b. The correlator is the average of the
            product of their two outcomes:
          </p>
          <MathText value="E(a, b) \;=\; P(\text{same}) - P(\text{different}) \;=\; \mathrm{Tr}\,\rho\,(A_a \otimes B_b)" display />
          <p>
            E = 1 means the answers always agree, −1 that they always differ,
            and 0 that they are unrelated. For Φ+ the correlator is
            E = cos(a − b): it depends only on the angle Δ between the two axes.
          </p>
          <p>
            Why test this at all? In 1935 Einstein, Podolsky and Rosen (EPR)
            argued that if measuring one qubit lets you predict the other with
            certainty, the answer must have existed before the measurement.
            Quantum mechanics does not list such answers, so they called it
            incomplete and expected hidden variables: extra values, carried by
            each particle, that fix every outcome in advance. A theory is local
            when one side&apos;s result cannot depend on the other side&apos;s
            setting. In 1964 John Bell showed that the question can be settled
            by experiment.
          </p>
          <p>
            A local model can produce correlations too. Suppose the pair
            carries a hidden direction, chosen at random when it is made, and
            each side answers +1 when its axis lies within 90° of that
            direction. Then E falls in a straight line, 1 − 2|Δ|/180°. It agrees
            with cos Δ at 0°, 90° and 180°. In between, the quantum curve bulges
            above the line. The next two parts build a test that sees that
            bulge.
          </p>
          <p>
            Fig. 1 opens at Δ = 45°, where the pair reads 0.707 and the
            straight line 0.500. Move the Δ slider and predict where the gap
            between the two is widest before they meet again.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="correlator"
          label="Correlation against angle"
          caption="Move the Δ slider for the angle between the two axes. The solid curve is cos Δ, the correlation of Φ+. The dashed line is the hidden-direction model. They meet at 0°, 90° and 180°. At 45° the pair gives 0.707 and the model 0.500: the gap the CHSH test uses."
        >
          <BellCorrelator />
        </Figure>
          <Takeaway>
            E(a, b) = P(same) − P(different) = Tr ρ(A ⊗ B). For Φ+ it is
            cos(a − b), which lies above the straight line of a simple local
            model between 0° and 90°.
          </Takeaway>
        </Rail>
        </Split>

        <Worked
          title="Two axes 45° apart"
          question="Alice measures Φ+ at 0° and Bob at 45°. Find E and the chance their answers agree, and compare the hidden-direction model."
          steps={[
            { do: 'E = cos 45° = 0.707.', why: 'E = cos(a − b) for Φ+.' },
            { do: 'P(same) = (1 + E)/2 = 0.854.', why: 'E = P(same) − P(different) and the two add to 1.' },
            { do: 'The model gives E = 1 − 2 × 45/180 = 0.5, so P(same) = 0.75.', why: 'The straight line.' },
          ]}
          answer={<p>The pair agrees 85.4% of the time at 45°, the model 75%. These are the two win rates of the CHSH game, and part 02 shows why that is no coincidence.</p>}
        />

        <SelfCheck
          question="What is E for Φ+ when both measure at the same angle, and when their axes are 90° apart?"
          answer="At the same angle E = cos 0 = 1: the answers always agree. At 90° E = cos 90° = 0: the answers are unrelated, each a fair coin with no link to the other."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-inequality') && (
      <Part
        id="part-inequality"
        index={2}
        eyebrow="The CHSH inequality"
        title="Every prepared list gives |S| ≤ 2"
        lede="Can one number separate a quantum pair from every list of pre-agreed answers? Combine four correlators into S. A local model keeps it within 2, and the proof fits on one line."
      >
        <Split>
        <Prose>
          <p>
            Alice has two settings, a0 and a1, and Bob has b0 and b1. Clauser,
            Horne, Shimony and Holt combined the four correlators into
          </p>
          <MathText value="S \;=\; E(a_0, b_0) + E(a_0, b_1) + E(a_1, b_0) - E(a_1, b_1)" display />
          <p>
            In a local model each pair carries a list of answers fixed in
            advance: A0 and A1 for Alice's two settings, B0 and B1 for Bob's,
            each ±1. For one such list,
          </p>
          <MathText value="A_0 B_0 + A_0 B_1 + A_1 B_0 - A_1 B_1 \;=\; A_0 (B_0 + B_1) + A_1 (B_0 - B_1) \;=\; \pm 2" display />
          <p>
            because B0 and B1 are each ±1, so one of B0 + B1 and B0 − B1 is 0 and
            the other is ±2. Every list gives +2 or −2. A local model is a
            random mixture of lists, and S is then an average of numbers that
            are each ±2, so |S| ≤ 2. That is the CHSH inequality.
          </p>
          <p>
            The game is the same test. Write an answer bit 0 as +1 and 1 as
            −1, and let question 0 or 1 pick setting 0 or 1. Alice and Bob win
            a round when their answers agree, except when both questions were
            1, where they must differ. So the win rate is ½ + S/8, and
            |S| ≤ 2 is the 75% ceiling.
          </p>
          <p>
            Bell&apos;s own 1964 inequality came first. It is written for the
            singlet Ψ−, the pair whose two spins add to total spin zero (see{' '}
            <LessonLink id="angular_momentum_and_spin" />), for which
            E(a, b) = −cos(a − b). If outcomes are fixed in advance and the
            answers at equal settings are always opposite, then for any three
            settings
          </p>
          <MathText value="|E(a, b) - E(a, c)| \;\le\; 1 + E(b, c)" display />
          <p>
            At a = 0°, b = 60° and c = 120° the singlet gives 1 on the left
            and 0.5 on the right. Bell&apos;s form needs perfect
            anticorrelation, which no real source gives exactly. CHSH (1969)
            drops that assumption, which is why experiments test CHSH.
          </p>
          <p>
            In Fig. 2, toggle the four pre-agreed answers and watch the bars.
            Before you start, predict whether any setting can push the total
            past 2.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="strategies"
          label="Every list gives ±2"
          caption="Toggle the four pre-agreed answers. The bars are the four terms of S for one run, with the last one subtracted. Whatever you set, one of B0 + B1 and B0 − B1 is 0, and S comes out +2 or −2. There are sixteen lists and not one of them reaches 3."
        >
          <BellStrategies />
        </Figure>
          <Takeaway>
            S = E₀₀ + E₀₁ + E₁₀ − E₁₁. Each prepared list gives S = ±2, so every
            local model has |S| ≤ 2, which is a game win rate of at most 75%.
          </Takeaway>

          <Trap
            claim="A cleverer classical strategy, using shared randomness, could beat 2."
            truth="Shared randomness only picks a list at random before the round. S is then an average of values that are each ±2, and an average cannot exceed its largest value."
          />
        </Rail>
        </Split>

        <Worked
          title="From S to the win rate"
          question="Show that the CHSH game win rate is ½ + S/8."
          steps={[
            { do: 'For questions (x, y) other than (1, 1), the round is won when the answers agree, with probability (1 + E)/2.', why: 'P(same) = (1 + E)/2.' },
            { do: 'For (1, 1) the round is won when they differ, with probability (1 − E)/2.', why: 'P(different) = (1 − E)/2.' },
            { do: 'Each pair of questions comes up a quarter of the time. The average is ½ + (E₀₀ + E₀₁ + E₁₀ − E₁₁)/8.', why: 'Add the four and divide by 4.' },
          ]}
          answer={<p>The win rate is ½ + S/8. S = 2 gives 0.75, the best a list can do, and S = 2√2 gives 0.854, the Bell pair of the entanglement lesson.</p>}
        />

        <SelfCheck
          question="Every answer is +1. What is S, and what is the game win rate?"
          answer="All four correlators are 1, so S = 1 + 1 + 1 − 1 = 2, and the win rate is ½ + 2/8 = 0.75: the classical ceiling, reached by the simplest list."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-angles') && (
      <Part
        id="part-angles"
        index={3}
        eyebrow="The quantum value"
        title="The right four angles reach 2√2"
        lede="Which four angles push S as high as a quantum pair allows? Choose the axes so that each correlator is as large as it can be with the sign S needs."
      >
        <Split>
        <Prose>
          <p>
            With Φ+ each correlator is cos of an angle difference. S wants the
            first three large and positive and the last large and negative.
            Put Alice's axes at 0° and 90° and Bob's at 45° and −45°. Then three
            pairs of axes are 45° apart and the last pair, a1 = 90° and
            b1 = −45°, is 135° apart:
          </p>
          <MathText value="S \;=\; \cos 45^\circ + \cos 45^\circ + \cos 45^\circ - \cos 135^\circ \;=\; 4 \times \tfrac{\sqrt 2}{2} \;=\; 2\sqrt 2 \approx 2.828" display />
          <p>
            These are the axes of the game in the{' '}
            <LessonLink id="entanglement" /> lesson, and ½ + 2√2/8 =
            cos²(22.5°) ≈ 0.854 is the win rate it found. The Bell/CHSH
            project quotes half these angles, 0°, 45°, 22.5° and −22.5°,
            because it gives the rotation angle θ of its circuit, and the Bloch
            angle is 2θ. Both describe the same four axes.
          </p>
          <p>
            Entanglement is needed. For a product state the outcomes of the two
            sides are independent, so each correlator splits into a product of
            two averages, and a product state behaves like a list of answers.
            No angles take it past 2.
          </p>
          <p>
            Fig. 3 opens on Φ+ at these standard angles, with S sitting on 2√2.
            Switch the state to the product |0⟩|+⟩ and predict whether any
            angles can get the dot past 2 for it.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="angles"
          label="Choose the four angles"
          caption="Set Alice's angles a0, a1 and Bob's b0, b1. The bars are the four correlators, the last one subtracted, and the gauge shows S against the local limit 2 and the quantum limit 2√2. Φ+ at 0°, 90°, 45°, −45° sits on 2√2. Switch to the product |0⟩|+⟩ and no setting gets the dot past 2."
        >
          <BellAngles />
        </Figure>
          <Takeaway>
            Φ+ at 0°, 90°, 45° and −45° gives S = 2√2. Product states, like
            lists of answers, never exceed 2.
          </Takeaway>
        </Rail>
        </Split>

        <Worked
          title="The standard angles"
          question="Compute the four correlators of Φ+ at a0 = 0°, a1 = 90°, b0 = 45°, b1 = −45°, then S."
          steps={[
            { do: 'E(0°, 45°) = cos(−45°) = 0.707.', why: 'cos(a − b).' },
            { do: 'E(0°, −45°) = cos 45° = 0.707, and E(90°, 45°) = cos 45° = 0.707.', why: 'Both pairs are 45° apart.' },
            { do: 'E(90°, −45°) = cos 135° = −0.707.', why: 'This pair is 135° apart.' },
            { do: 'S = 0.707 + 0.707 + 0.707 − (−0.707) = 2.828.', why: 'The last term is subtracted.' },
          ]}
          answer={<p>S = 2√2 ≈ 2.828, and the win rate is 0.854. Each correlator is only 0.707, short of perfect, but all four carry the sign S needs, which no list of answers manages.</p>}
        />

        <SelfCheck
          question="Bob moves both his axes to 0°. What is S for Φ+ with Alice at 0° and 90°?"
          answer="E(0°, 0°) = 1, E(0°, 0°) = 1, E(90°, 0°) = 0 and E(90°, 0°) = 0, so S = 1 + 1 + 0 − 0 = 2. With both of Bob's settings the same, he is one list of answers, and S cannot pass 2."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-tsirelson') && (
      <Part
        id="part-tsirelson"
        index={4}
        eyebrow="The quantum ceiling"
        title="No quantum state goes past 2√2"
        lede="If a quantum pair beats 2, what stops it reaching 4? Quantum correlations beat every list, but not without limit. Boris Tsirelson proved the ceiling in 1980."
      >
        <Split>
        <Prose>
          <p>
            Write the test as one operator, C = A0⊗B0 + A0⊗B1 + A1⊗B0 − A1⊗B1,
            so that S = Tr ρC. Each observable squares to I, because its
            outcomes are ±1. Multiplying C by itself, most terms collapse, and
            what is left is
          </p>
          <MathText value="C^2 \;=\; 4I \;-\; [A_0, A_1] \otimes [B_0, B_1]" display />
          <p>
            where [A0, A1] = A0A1 − A1A0 is the commutator. Each commutator has
            size at most 2, so C² has no eigenvalue above 4 + 4 = 8 and C has
            none above √8 = 2√2. Since S is an average of C over the state, no
            quantum state and no choice of observables reaches more than 2√2.
            That is Tsirelson's bound.
          </p>
          <p>
            For a list of answers, the observables all commute, the commutator
            term vanishes, and C² = 4: the classical limit of 2 comes from the
            same formula.
          </p>
          <p>
            Why not 4? A Popescu-Rohrlich box, a made-up device, wins the game
            every time and still cannot send a message: each side's own answers
            are fair coins. So no-signalling alone does not explain the quantum
            ceiling. Nature stops at 2√2 for reasons still being studied.
          </p>
          <p>
            Fig. 4 opens on the quantum resource at 2√2. Before you switch to
            the PR box, predict how high it would push S and whether that would
            let the two sides send a message.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="ladder"
          label="Three ceilings for one test"
          caption="Pick a resource. Pre-agreed answers reach S = 2 and win 75%. A Bell pair reaches 2√2 and wins 85.4%: each correlator is 0.707, with the right signs. A PR box would reach 4 and win every round. Only the first two exist."
        >
          <BellLadder />
        </Figure>
          <Takeaway>
            Tsirelson's bound: quantum S ≤ 2√2. The square of the CHSH operator
            is 4I minus a product of commutators, each of size at most 2.
          </Takeaway>

          <Trap
            claim="Entanglement lets the two sides signal, which is why it beats the classical limit."
            truth="No message passes. Each side's own outcomes are fair coins whatever the other side chooses. The violation appears only when both records are compared, and even a PR box, which wins every round, sends nothing."
          />
        </Rail>
        </Split>

        <Worked
          title="The bound at the standard angles"
          question="With A0 = Z, A1 = X, B0 = (Z + X)/√2 and B1 = (Z − X)/√2, compute C² and the largest eigenvalue of C."
          steps={[
            { do: '[Z, X] = 2iY, and [B0, B1] = −[Z, X] = −2iY.', why: 'B0B1 − B1B0 = ½[(Z + X)(Z − X) − (Z − X)(Z + X)] = XZ − ZX.' },
            { do: '[A0, A1] ⊗ [B0, B1] = (2iY) ⊗ (−2iY) = 4 Y⊗Y.', why: 'i times −i is 1.' },
            { do: 'C² = 4I − 4 Y⊗Y. Y⊗Y has eigenvalues ±1, so C² has eigenvalues 0 and 8.', why: 'Its largest eigenvalue comes from Y⊗Y = −1.' },
            { do: 'Φ+ has Y⊗Y = −1, so it reaches C² = 8 and S = √8 = 2√2.', why: 'Y⊗Y|00⟩ = −|11⟩ and Y⊗Y|11⟩ = −|00⟩.' },
          ]}
          answer={<p>The largest eigenvalue of C is 2√2, reached by Φ+. These are exactly the angles 0°, 90°, 45°, −45° of part 03.</p>}
        />

        <SelfCheck
          question="If Alice's two observables commute, can S exceed 2?"
          answer="No. With [A0, A1] = 0 the commutator term vanishes and C² = 4I, so |S| ≤ 2. Incompatible measurements on at least one side are necessary for a violation."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-noise') && (
      <Part
        id="part-noise"
        index={5}
        eyebrow="Noise"
        title="How much noise a violation survives"
        lede="How much noise can a Bell pair carry and still break the limit? Real pairs arrive mixed, the violation shrinks in proportion, and it fades before the entanglement does."
      >
        <Split>
        <Prose>
          <p>
            Model a noisy source as v·Φ+ + (1 − v)·I/4: a Bell pair with
            probability v and a fully mixed pair otherwise. The number v is
            called the visibility. The mixed part has no correlations at all,
            so every correlator, and S, is multiplied by v:
          </p>
          <MathText value="S \;=\; 2\sqrt 2\, v \;>\; 2 \quad\Longleftrightarrow\quad v \;>\; \tfrac{1}{\sqrt 2} \approx 0.707" display />
          <p>
            The partial transpose test of the{' '}
            <LessonLink id="quantum_channels" /> lesson decides whether it is
            entangled. Transposing one half gives eigenvalues (1 + v)/4 three
            times and (1 − 3v)/4 once, and the last is negative for every v
            above 1/3. So between 1/3 and 0.707 the pair is entangled and still
            fails to violate the CHSH inequality.
          </p>
          <p>
            Reinhard Werner showed in 1989 that this is not a weakness of one
            test: for v up to 1/2, a local model reproduces every projective
            measurement the pair allows. Entanglement is needed for a
            violation, but it is not enough.
          </p>
          <p>
            Fig. 5 opens at visibility 0.90. Move the visibility slider down and
            predict which it crosses first: the violation limit, or the point
            where the pair stops being entangled.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="noise"
          label="S against visibility"
          caption="Move the visibility slider. S falls on a straight line from 2√2 at v = 1 to 0 at v = 0, and crosses the local limit at 0.707. The second mark, at 1/3, is where entanglement ends. Between the marks the pair is entangled and the test sees nothing."
        >
          <BellNoise />
        </Figure>
          <Takeaway>
            A Bell pair with visibility v gives S = 2√2 v. It violates only for
            v &gt; 0.707, although it is entangled for v &gt; 1/3.
          </Takeaway>
        </Rail>
        </Split>

        <Worked
          title="A source with visibility 0.8"
          question="A source makes Φ+ with visibility 0.8. Find S and the game win rate."
          steps={[
            { do: 'S = 2√2 × 0.8 = 2.263.', why: 'Noise scales S by v.' },
            { do: 'Win rate = ½ + 2.263/8 = 0.783.', why: 'The game formula from part 02.' },
          ]}
          answer={<p>S = 2.263 still violates, with a margin of 0.263. The win rate is 78.3%: above 75%, but closer to it than the ideal 85.4%.</p>}
        />

        <SelfCheck
          question="An experiment measures S = 2.1. What is the smallest visibility consistent with it?"
          answer="S = 2√2 v at best, so v ≥ 2.1/2.828 = 0.742. Any visibility below that could not have produced S = 2.1."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-ghz') && (
      <Part
        id="part-ghz"
        index={6}
        eyebrow="Three qubits"
        title="GHZ: a contradiction with no statistics"
        lede="Can a single run, not an average, rule out every list? With three qubits, four predictions that each hold with certainty do exactly that."
      >
        <Split>
        <Prose>
          <p>
            Daniel Greenberger, Michael Horne and Anton Zeilinger found it in
            1989. Share the three-qubit state
          </p>
          <MathText value="|\mathrm{GHZ}\rangle \;=\; \tfrac{1}{\sqrt 2}\big(|000\rangle + |111\rangle\big)" display />
          <p>
            Each qubit is measured in X or Y, with outcomes ±1. Quantum
            mechanics predicts the product of the three outcomes with
            certainty for four choices of settings: XXX always multiplies to +1,
            and XYY, YXY and YYX always multiply to −1.
          </p>
          <p>
            Now suppose each qubit carries a list: values X₁, Y₁ for the first,
            X₂, Y₂ and X₃, Y₃ for the others, each ±1. Multiply the last three
            checks together:
          </p>
          <MathText value="(X_1 Y_2 Y_3)(Y_1 X_2 Y_3)(Y_1 Y_2 X_3) \;=\; X_1 X_2 X_3 \,(Y_1 Y_2 Y_3)^2 \;=\; X_1 X_2 X_3" display />
          <p>
            The left side is (−1)³ = −1, so the list forces X₁X₂X₃ = −1. Quantum
            mechanics says +1. No list passes all four checks, and the
            contradiction shows in definite outcomes, not in an average.
          </p>
          <p>
            In Fig. 6, set each qubit's X and Y answer and watch the four
            checks. Predict how many of the four a single list can ever get
            right at once.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="ghz"
          label="Try to pass all four checks"
          caption="Set a pre-agreed X and Y answer for each of the three qubits. The table compares your list's product with the quantum prediction for each check. Flip any answers you like: three of four is the best a list can do, while the GHZ state passes all four every time."
        >
          <BellGhz />
        </Figure>
          <Takeaway>
            GHZ: XXX = +1 and XYY = YXY = YYX = −1 for certain. Any list of
            answers that satisfies the last three gives XXX = −1.
          </Takeaway>

          <RealWorld title="Tested with photons">
            GHZ correlations of three photons were measured in 2000 by Pan,
            Bouwmeester, Daniell, Weinfurter and Zeilinger. The products came
            out as quantum mechanics predicts and against every list.
          </RealWorld>
        </Rail>
        </Split>

        <Worked
          title="Why XXX is +1"
          question="Check that X⊗X⊗X leaves |GHZ⟩ unchanged and that X⊗Y⊗Y flips its sign."
          steps={[
            { do: 'X flips a bit, so X⊗X⊗X takes |000⟩ to |111⟩ and back. The sum is unchanged: eigenvalue +1.', why: 'Each term maps to the other.' },
            { do: 'Y = iXZ flips a bit and multiplies by i for |0⟩, −i for |1⟩.', why: 'Y|0⟩ = i|1⟩, Y|1⟩ = −i|0⟩.' },
            { do: 'X⊗Y⊗Y takes |000⟩ to i·i|111⟩ = −|111⟩, and |111⟩ to (−i)(−i)|000⟩ = −|000⟩.', why: 'Two factors of Y.' },
          ]}
          answer={<p>X⊗Y⊗Y multiplies |GHZ⟩ by −1, so the product of those three outcomes is always −1. By symmetry the same holds for YXY and YYX.</p>}
        />

        <SelfCheck
          question="Why does the GHZ argument need three qubits, when CHSH needs only two?"
          answer="With one qubit on each of two sides there is no set of certain predictions that clashes with every list; the contradiction appears only in averages, as in CHSH. Three parties is the smallest number where certain products can clash outright."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-loopholes') && (
      <Part
        id="part-loopholes"
        index={7}
        eyebrow="Loopholes"
        title="What an experiment must rule out"
        lede="When does a measured violation actually prove something? Only when no local model could have produced the data another way. Two ways it could mattered most."
      >
        <Split>
        <Prose>
          <p>
            The locality loophole. If a signal could travel from one side to
            the other while the measurement happens, Bob's outcome could depend
            on Alice's setting. A clean test chooses each setting at random
            after the pair has left the source and finishes both measurements
            before light could cross between them.
          </p>
          <p>
            The detection loophole. Detectors miss some particles. If the runs
            where a detector stays silent are thrown away, a local model can
            choose which runs to lose and fake a violation. Counting the silent
            runs instead, as an answer of +1, with a perfect Bell pair and
            detector efficiency η, gives
          </p>
          <MathText value="S(\eta) \;=\; 2\sqrt 2\,\eta^2 + 2(1 - \eta)^2 \;>\; 2 \quad\Longleftrightarrow\quad \eta \;>\; \frac{2}{1 + \sqrt 2} \approx 0.828" display />
          <p>
            With less entangled states and other inequalities, Philippe
            Eberhard showed in 1993 that about 2/3 is enough. A third question,
            whether the random setting choices are truly independent of the
            pair, can be narrowed but never closed entirely.
          </p>
          <p>
            In 2015 three groups closed locality and detection in one
            experiment each: Hensen and colleagues in Delft, with electron
            spins in diamond 1.3 km apart, and Giustina and colleagues in
            Vienna and Shalm and colleagues at NIST, with photons. The 2022
            Nobel Prize in Physics went to Alain Aspect, John Clauser and Anton
            Zeilinger for experiments with entangled photons that established
            the violation of Bell inequalities and pioneered quantum
            information science, work that began decades before 2015.
          </p>
          <p>
            Fig. 7 opens at efficiency 0.90, still a violation. Move the
            efficiency slider down and predict the value where the curve drops
            below the local limit of 2.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="detect"
          label="Detector efficiency and the violation"
          caption="Move the efficiency slider. A silent detector answers +1 and the run is kept. The curve is the S that remains from a perfect Bell pair. It falls below the local limit 2 at η = 0.828: below that, missed detections alone could fake the data."
        >
          <BellDetection />
        </Figure>
          <Takeaway>
            A Bell test must close the locality loophole (fast random settings,
            far apart) and the detection loophole (efficiency above about
            0.83 for this test). The 2015 experiments closed both at once.
          </Takeaway>

          <RealWorld title="What a violation is used for">
            A violation certifies that the outcomes were not written in
            advance, without trusting the devices. That is the basis of
            device-independent key distribution and of randomness that can be
            certified by its statistics alone. The{' '}
            <Link to="/projects/quantum-state-tomography" className="lesson-link">state tomography project</Link>{' '}
            measures the noisy Bell pair such tests rely on.
          </RealWorld>
        </Rail>
        </Split>

        <Worked
          title="Detectors at 90%"
          question="Both detectors click 90% of the time. What S does a perfect Bell pair show?"
          steps={[
            { do: 'Runs where both click, η² = 0.81 of them, give 2√2: 0.81 × 2.828 = 2.291.', why: 'The ideal value.' },
            { do: 'Runs where both are silent, (1 − η)² = 0.01, answer +1 on both sides and contribute 2.', why: 'Each correlator is 1 there, so S = 1 + 1 + 1 − 1.' },
            { do: 'Runs where one side is silent contribute 0, because the clicking side is a fair coin.', why: 'Its average is 0.' },
            { do: 'S = 2.291 + 0.02 = 2.311.', why: 'Add the parts.' },
          ]}
          answer={<p>S = 2.311 still violates. At η = 0.8 the same sum gives 1.89, and the test would prove nothing.</p>}
        />

        <SelfCheck
          question="Why can an experimenter not simply discard the runs where a detector failed?"
          answer="Because a local model could arrange to fail on exactly the runs that would have spoiled the violation. The surviving runs would then look quantum although nothing quantum happened. Either count the silent runs or assume fair sampling, and a loophole-free test does not assume it."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-claims') && (
      <Part
        id="part-claims"
        index={8}
        eyebrow="The chapter on one page"
        title="Every claim, and what it rests on"
        lede="Eight claims, each next to the formula or the figure that supports it."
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
            Local models obey |S| ≤ 2. Quantum pairs reach 2√2 and no more.
            Noise shrinks the gap. Missed detections and slow settings could
            fake it, and the 2015 tests closed both loopholes together.
          </Takeaway>

          <SelfCheck
            question="In one sentence: what does a loophole-free violation of the CHSH inequality rule out?"
            answer="It rules out every account in which the outcomes were fixed in advance by a shared list and neither side's result depended on the other side's setting."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here, and so does QTM 02, Principles of Quantum Mechanics. The lab below lets you choose angles, add noise and lose detections, then play the CHSH game a thousand rounds at a time. The course capstone, the <Link to="/projects/bell-state-entanglement-chsh" className="lesson-link">Bell state and CHSH project</Link>, prepares a Bell pair and runs this test in code.</>}
        settled={[
          'Compute correlators and the CHSH value S of a two-qubit state.',
          'Prove |S| ≤ 2 for every local model.',
          'Choose the angles that give 2√2, and prove Tsirelson\'s bound.',
          'Say how much noise and detector loss a violation tolerates.',
          'Run the GHZ argument.',
          'State the EPR question, and check Bell\'s 1964 inequality on the singlet.',
        ]}
        deferred={[
          {
            k: 'Other inequalities',
            v: 'CHSH is the simplest of many. The CH and Eberhard inequalities, used by the 2015 photon tests, tolerate lower detector efficiency; there are Bell inequalities for more settings, more outcomes and more parties.',
          },
          {
            k: 'Device-independent protocols',
            v: <>Key distribution whose security rests on a measured violation, not on trusting the hardware. The <LessonLink id="entanglement_based_qkd" /> lesson builds one on the CHSH test of this chapter.</>,
          },
          {
            k: 'Why 2√2',
            v: 'Information causality and other principles have been proposed to explain why nature stops at Tsirelson\'s bound rather than at 4. None is settled.',
          },
          {
            k: 'What a violation does not decide',
            v: 'A violation rules out local hidden variables, not every reading of quantum mechanics. Bohmian mechanics keeps hidden variables by making them non-local. The Copenhagen and many-worlds readings have no hidden variables at all. All three predict the same statistics, so Bell tests do not choose between them.',
          },
          {
            k: 'Further reading',
            v: 'Einstein, Podolsky and Rosen, Physical Review 47, 777 (1935). Bell, Physics 1, 195 (1964). Clauser, Horne, Shimony and Holt, Physical Review Letters 23, 880 (1969). Griffiths, Introduction to Quantum Mechanics, 3rd ed., §12.2 (Bell\'s theorem). Nielsen and Chuang, Quantum Computation and Quantum Information, §2.6 (EPR and the Bell inequality).',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

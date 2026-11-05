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
import AmLevels from './figures/AmLevels.jsx'
import AmAverage from './figures/AmAverage.jsx'
import AmRepulsion from './figures/AmRepulsion.jsx'
import AmSeries from './figures/AmSeries.jsx'
import AmCrossing from './figures/AmCrossing.jsx'
import AmMixture from './figures/AmMixture.jsx'
import AmTrialWidth from './figures/AmTrialWidth.jsx'
import './chapters.css'

/**
 * Perturbation and Variational Methods, QTM 02 Principles of Quantum
 * Mechanics (AICTE syllabus line: "Approximation techniques: perturbation
 * theory, variational methods").
 *
 * Follows Griffiths, Introduction to Quantum Mechanics, 3rd ed., Sections 7.1
 * and 7.2 (non-degenerate and degenerate perturbation theory) and 8.1 (the
 * variational principle, Example 8.1's Gaussian trial), and Shankar,
 * Principles of Quantum Mechanics, 2nd ed., on the variational method and
 * time-independent perturbation theory. Units ħ = m = 1,
 * so the oscillator H0 = p²/2 + x²/2 has levels n + ½.
 *
 * Eight parts on four pages:
 *
 *  - 01 why approximate: H = H0 + λV, and three test problems.
 *  - 02 first order: the energy is the average of V; the state mixes.
 *  - 03 second order: the ground always drops; levels repel; g²/Δ.
 *  - 04 checking: the linear term (exact at second order), the quartic one
 *       (good at small λ, worse with more terms at large λ).
 *  - 05 failure near degeneracy, and degenerate perturbation theory.
 *  - 06 the variational principle: ⟨H⟩ ≥ E0, with its proof.
 *  - 07 a Gaussian trial, against the exact answer and against perturbation
 *       theory; VQE is this method on a quantum computer.
 *  - 08 the chapter on one page.
 *
 * Every number comes from lib/qm/approximation.js; the chapter test pins the
 * worked examples against it.
 */

const FIGURES = ['levels', 'average', 'repulsion', 'series', 'crossing', 'mixture', 'trial']

const RECORD = [
  { k: 'Assumes', v: <>Eigenvalues and eigenvectors from <LessonLink id="matrices_and_operators" />; bras, kets and expectation values from <LessonLink id="postulates_and_dirac" />; the levels n + ½ and ξ = (a + a†)/√2 (written x here, in units ħ = m = ω = 1) from <LessonLink id="quantum_harmonic_oscillator" />.</> },
  { k: 'Figures', v: '7, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'Split the Hamiltonian as H = H0 + λV, where H0 is solved exactly and λV is small. Then expand the answers in powers of λ.', rests: 'Almost no realistic Hamiltonian can be diagonalised by hand (Fig. 1).' },
  { claim: 'First order: the energy shift is ⟨n|V|n⟩, the average of the perturbation over the unperturbed state.', rests: 'The quartic oscillator\'s ground shifts by 3λ/4: 0.575 at λ = 0.1, against an exact 0.5591 (Fig. 2).' },
  { claim: 'Second order: a sum of |Vmn|² over energy differences. The ground state always drops, and coupled levels push apart.', rests: 'Two levels 1 apart with coupling 0.1: second order gives −0.0100, exact −0.0099 (Fig. 3).' },
  { claim: 'The series is an expansion in λ times matrix elements over level spacings. For the quartic oscillator it is good at λ = 0.01 and worse with two terms than one by λ = 0.3.', rests: 'At λ = 0.3: exact 0.6380, first order 0.7250, second 0.4888 (Fig. 4).' },
  { claim: 'When the coupling is not small next to the spacing, the formula fails. Exactly degenerate levels need V diagonalised inside their own subspace.', rests: 'At Δ = 0.05, g = 0.1 second order gives −0.200, exact −0.078. At Δ = 0 the levels split to ±g (Fig. 5).' },
  { claim: 'For any normalised trial state, ⟨ψ|H|ψ⟩ ≥ E0.', rests: 'The average of the eigenvalues, weighted by |cn|², cannot be below the smallest one (Fig. 6).' },
  { claim: 'Minimising ⟨H⟩ over a family of trial states gives an upper bound on E0, often a close one.', rests: 'A Gaussian gives 0.6814 for x⁴, 2.0% above the exact 0.6680, and 0.5603 for x²/2 + 0.1x⁴, against an exact 0.5591 (Fig. 7).' },
]

export default function ApproximationMethodsChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('approximation_methods', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="approximation_methods"
        title="Perturbation and Variational Methods"
        lede="The Schrödinger equation can be solved exactly for only a handful of systems: a free particle, a box, an oscillator, hydrogen. Every real device adds something to those: a field, a coupling, a bump in the potential. This lesson teaches the two methods physicists use when the exact answer is out of reach, and how to tell whether to trust them."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Split a Hamiltonian into a solved part and a small perturbation.</li>
            <li>Compute first-order energy shifts and first-order states.</li>
            <li>Compute second-order energy shifts and explain why levels repel.</li>
            <li>Check an approximation against an exact answer, and say when it fails.</li>
            <li>Handle degenerate levels by diagonalising inside the degenerate subspace.</li>
            <li>State and prove the variational principle.</li>
            <li>Estimate a ground energy with a trial state and judge how good it is.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-why-approximate') && (
      <Part
        id="part-why-approximate"
        index={1}
        eyebrow="Why approximate"
        title="A solved problem plus something small"
        lede="How do you find the energies of a system you cannot solve exactly? Start from one you can, and ask how much a small addition changes its answers."
      >
        <Split>
        <Prose>
          <p>
            A Hamiltonian H is the operator for a system&apos;s energy. Its
            eigenvalues are the allowed energies, and its eigenvectors are the
            states with those energies. Solving a quantum system means finding
            them.
          </p>
          <p>
            For most Hamiltonians this cannot be done with a formula. But many
            are close to one that can. Write
          </p>
          <MathText value="H \;=\; H_0 + \lambda V" display />
          <p>
            H<sub>0</sub> is the solved part. Its energies E<sub>n</sub> and
            states |n⟩ are known. V is the perturbation, the part that makes
            the problem hard. λ is a number that sets its size. At λ = 0 the
            answer is known; perturbation theory finds how the energies and
            states move as λ grows from zero.
          </p>
          <p>
            The method writes each answer as a power series in λ. For the
            energy of level n:
          </p>
          <MathText value="E_n(\lambda) \;=\; E_n + \lambda E_n^{(1)} + \lambda^2 E_n^{(2)} + \cdots" display />
          <p>
            E<sub>n</sub><sup>(1)</sup> is the first-order correction and
            E<sub>n</sub><sup>(2)</sup> the second-order one. If λV is small,
            the first two or three terms are enough.
          </p>
          <p>
            This chapter tests every approximation on problems with a known
            exact answer. The main one is the oscillator from the{' '}
            <LessonLink id="quantum_harmonic_oscillator" /> lesson, with a
            quartic term added: H = p²/2 + x²/2 + λx⁴. We use units where
            ħ = m = ω = 1, so the levels of H<sub>0</sub> are n + ½. Its exact
            levels come from writing H as a matrix in 80 oscillator states and
            finding the eigenvalues numerically.
          </p>
          <p>
            Fig. 1 opens at λ = 0.1, where the ground reads 0.5591 exact
            against a first-order 0.5750. Before you move the slider, guess
            which of the four levels its first-order tick will miss by the
            most. Then push λ to 0.3 and watch the ticks drift from the exact
            levels, the top one first.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="levels"
            label="A small term moves every level a little"
            caption="Left: the four lowest levels of the oscillator, ½, 3/2, 5/2 and 7/2. Right: the exact levels once λx⁴ is added. The short ticks on the right are the first-order estimates of part 02. Move the λ slider: each level rises, the high ones most, and the ticks drift away from the exact levels first at the top."
          >
            <AmLevels />
          </Figure>

          <Takeaway>
            Write H = H0 + λV with H0 solved. Expand each energy and state in
            powers of λ. It works when λV is small next to the spacing of H0&apos;s
            levels.
          </Takeaway>

          <Trap
            claim="Perturbation theory is a different theory of the system."
            truth="It is the same Schrödinger equation. Perturbation theory is a method of solving it, by a series in λ, and its answers agree with the exact ones whenever the series converges."
          />
        </Rail>
        </Split>

        <Worked
          title="Two levels as H0 plus V"
          question="A system has two states |a⟩ and |b⟩ with energies 0 and Δ, and a coupling g between them. Write H as H0 + V and say what is small."
          steps={[
            { do: 'H = [[0, g], [g, Δ]] in the basis |a⟩, |b⟩.', why: 'Energies on the diagonal, coupling off it.' },
            { do: 'H0 = [[0, 0], [0, Δ]], with states |a⟩, |b⟩ and energies 0, Δ.', why: 'The diagonal part is already solved.' },
            { do: 'V = [[0, g], [g, 0]]. Its diagonal is zero.', why: 'The perturbation only couples the two states.' },
            { do: 'Small means |g| much less than |Δ|.', why: 'Part 05 shows why this is the condition.' },
          ]}
          answer={<p>H<sub>0</sub> is the diagonal and V the coupling. The exact levels are Δ/2 ± √(Δ²/4 + g²), so this problem can check every formula in the chapter.</p>}
        />

        <SelfCheck
          question="In H = p²/2 + x²/2 + λx⁴ with λ = 0.1, what is H0 and what is V? What are the energies of H0?"
          answer="H0 = p²/2 + x²/2, the oscillator, with energies n + ½: 0.5, 1.5, 2.5 and so on. V = x⁴, and λ = 0.1 sets its size."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-first-order') && (
      <Part
        id="part-first-order"
        index={2}
        eyebrow="First order"
        title="The first correction is an average"
        lede="By how much does a level move when the perturbation is small? The first answer is an average."
      >
        <Split>
        <Prose>
          <p>
            Put the series for E<sub>n</sub> and a similar series for the state
            into the eigenvalue equation H|ψ<sub>n</sub>⟩ = E<sub>n</sub>(λ)|ψ<sub>n</sub>⟩,
            and collect the terms that have one power of λ. Taking the inner
            product with ⟨n| leaves the first-order energy:
          </p>
          <MathText value="E_n^{(1)} \;=\; \langle n | V | n \rangle" display />
          <p>
            This is the expectation value of V in the state |n⟩: the average of
            the perturbation, weighted by where the unperturbed state is likely
            to be. For a potential V(x) it is an integral,
            ∫ |ψ<sub>n</sub>(x)|² V(x) dx.
          </p>
          <p>
            For the quartic term, ⟨n|x⁴|n⟩ = (3/4)(2n² + 2n + 1). The ground
            state gets 3/4 and level 1 gets 15/4. Higher levels spread further
            out in x, where x⁴ is large, so they move more.
          </p>
          <p>
            The same step, with ⟨m| for m ≠ n, gives the first-order state. Each
            other level |m⟩ is mixed in with an amplitude set by its coupling to
            |n⟩ over the energy gap:
          </p>
          <MathText value="|\psi_n\rangle \;\approx\; |n\rangle + \lambda \sum_{m \ne n} \frac{\langle m|V|n\rangle}{E_n - E_m}\, |m\rangle" display />
          <p>
            Levels close in energy mix most. Levels far away barely mix.
          </p>
          <p>
            Fig. 2 draws |ψ<sub>n</sub>(x)|² times x⁴, and the area under the
            product is the first-order shift. At n = 0 that area is 0.75.
            Predict what it becomes when you press n = 1, then read it: 3.75,
            five times larger, because the state has spread out to where x⁴ is
            big.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="average"
            label="First order: the average of x⁴ in the state"
            caption="The solid curve is the probability density |ψn(x)|² of level n. The dashed curve is x⁴, drawn forty times smaller. The shaded area is their product, drawn four times smaller: its full area is ⟨n|x⁴|n⟩, 0.75 for n = 0 and 3.75 for n = 1. Press n = 1: the density moves out to where x⁴ is large, and the shift is five times bigger."
          >
            <AmAverage />
          </Figure>

          <Takeaway>
            E⁽¹⁾ = ⟨n|V|n⟩: the average of V in the unperturbed state. The
            first-order state mixes in each |m⟩ with amplitude
            ⟨m|V|n⟩/(En − Em).
          </Takeaway>

          <Trap
            claim="If ⟨n|V|n⟩ = 0, the perturbation does nothing to level n."
            truth="Only to first order. The second-order term of part 03 can still move the level, and for a coupling with no diagonal part, such as the two-level V, it is the whole effect."
          />
        </Rail>
        </Split>

        <Worked
          title="The quartic oscillator to first order"
          question="Estimate the ground energy and the energy of level 1 for H = p²/2 + x²/2 + 0.1x⁴ to first order. Compare with the exact values 0.5591 and 1.7695."
          steps={[
            { do: 'Ground: 0.5 + 0.1 × 3/4 = 0.575.', why: 'E0 + λ⟨0|x⁴|0⟩, with ⟨0|x⁴|0⟩ = 3/4.' },
            { do: 'Error: 0.575 − 0.5591 = 0.016, about 3% of the energy.', why: 'Compare with the exact value.' },
            { do: 'Level 1: 1.5 + 0.1 × 15/4 = 1.875.', why: '⟨1|x⁴|1⟩ = (3/4)(2 + 2 + 1) = 15/4.' },
            { do: 'Error: 1.875 − 1.7695 = 0.105.', why: 'Over six times the ground error.' },
          ]}
          answer={<p>First order gives 0.575 and 1.875. It overestimates both, and it is much worse for level 1, whose larger spread in x feels more of the x⁴ term.</p>}
        />

        <SelfCheck
          question="A perturbation V = x is added to the oscillator. What is the first-order shift of every level?"
          answer="Zero. Each oscillator state is symmetric or antisymmetric in x, so |ψn(x)|² is even and the average of x over it is 0. Part 04 finds the shift at second order."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-second-order') && (
      <Part
        id="part-second-order"
        index={3}
        eyebrow="Second order"
        title="Coupled levels push each other apart"
        lede="Where does the next correction come from, and can you tell its sign in advance? From mixing with other levels, and yes."
      >
        <Split>
        <Prose>
          <p>
            Collecting the terms with λ² gives the second-order energy:
          </p>
          <MathText value="E_n^{(2)} \;=\; \sum_{m \ne n} \frac{|\langle m|V|n\rangle|^2}{E_n - E_m}" display />
          <p>
            Each other level m adds one term. The top is a squared size, so it
            is never negative. The sign comes from the bottom alone.
          </p>
          <p>
            A level above n (E<sub>m</sub> greater than E<sub>n</sub>) gives a
            negative term: it pushes level n down. A level below n pushes it up.
            So coupled levels repel. For the ground state every other level is
            above it, so its second-order correction is never positive: the
            ground state always drops.
          </p>
          <p>
            For the two levels of part 01, the sum has one term. Level |a⟩ at
            energy 0 drops by g²/Δ, and level |b⟩ at Δ rises by the same amount.
            The exact levels are Δ/2 ± √(Δ²/4 + g²). Expanding the square root
            for small g gives exactly 0 − g²/Δ and Δ + g²/Δ, so the two answers
            agree to order g².
          </p>
          <p>
            For the quartic oscillator the sum has two terms for the ground
            state, from levels 2 and 4, and adds up to −21/8. So
            E<sub>0</sub> ≈ ½ + 3λ/4 − 21λ²/8.
          </p>
          <p>
            Fig. 3 starts the two levels at 0 and 1. Predict whether raising the
            coupling moves them together or apart, then drag g up from 0.1 and
            watch the gap widen. The dashed parabolas (second order) track the
            exact curves until about g = 0.3, then fall behind.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="repulsion"
            label="Two coupled levels repel"
            caption="Two levels at 0 and 1, coupled by g. The solid curves are the exact levels, the dashed parabolas second order, −g² and 1 + g². First order is the flat pair 0 and 1, because V has no diagonal part. Move the g slider: the levels push apart. Second order stays within 10% of the exact lower level up to g = 0.3, then falls behind."
          >
            <AmRepulsion />
          </Figure>

          <Takeaway>
            E⁽²⁾ = Σ |Vmn|²/(En − Em). Levels above push down, levels below
            push up. The ground state&apos;s second-order shift is never
            positive.
          </Takeaway>

          <RealWorld title="Reading a qubit is second order">
            A superconducting qubit is read through a resonator detuned from it
            by Δ, with coupling g. Each pushes the other by g²/Δ, and the sign
            depends on the qubit&apos;s state. That shift is the dispersive
            shift of the <LessonLink id="superconducting_chip" /> lesson: for
            g = 70 MHz and Δ = 1500 MHz, g²/Δ = 3.27 MHz before the transmon
            correction.
          </RealWorld>
        </Rail>
        </Split>

        <Worked
          title="Two levels to second order"
          question="Two levels at 0 and Δ = 1 are coupled by g = 0.1. Find the second-order energy of the lower level, the first-order state, and compare with the exact answer."
          steps={[
            { do: 'E⁽²⁾ = g²/(0 − Δ) = 0.01/(−1) = −0.0100.', why: 'One term in the sum, from |b⟩.' },
            { do: 'Exact: ½ − √(¼ + 0.01) = 0.5 − 0.5099 = −0.0099.', why: 'The closed form.' },
            { do: 'First-order state: |a⟩ + (g/(0 − Δ))|b⟩ = |a⟩ − 0.1|b⟩.', why: 'The mixing amplitude ⟨b|V|a⟩/(Ea − Eb).' },
            { do: 'Exact state: 0.995|a⟩ − 0.099|b⟩, a ratio of −0.099.', why: 'The lower eigenvector, found numerically.' },
          ]}
          answer={<p>Second order gives −0.0100 against an exact −0.0099, and the mixing amplitude −0.1 against an exact −0.099. With g ten times smaller than Δ, the errors are about 1%.</p>}
        />

        <SelfCheck
          question="A level has two neighbours: one 2 above it with coupling 0.2, one 1 below it with coupling 0.1. What is its second-order shift?"
          answer="0.04/(−2) + 0.01/(+1) = −0.02 + 0.01 = −0.01. The level above pushes it down by 0.02, the level below pushes it up by 0.01."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-checking') && (
      <Part
        id="part-checking"
        index={4}
        eyebrow="Checking against exact answers"
        title="How far the series can be trusted"
        lede="How far can you trust the series? Only a check against an exact answer tells you. Here are two, one that comes out perfect and one that does not."
      >
        <Split>
        <Prose>
          <p>
            First check: a linear term, H = p²/2 + x²/2 + λx. Completing the
            square, x²/2 + λx = (x + λ)²/2 − λ²/2. The potential is the same
            oscillator shifted sideways by λ and lowered by λ²/2. So every level
            drops by exactly λ²/2.
          </p>
          <p>
            Perturbation theory gives: first order ⟨n|x|n⟩ = 0, as part 02
            found. Second order: x couples level n only to n + 1 and n − 1, and
            the two terms add to −λ²/2 for every n. All higher orders are zero.
            Here the series stops after two terms and is exact.
          </p>
          <p>
            Second check: the quartic term. The exact ground energies, found
            numerically, are 0.507256 at λ = 0.01, 0.559146 at λ = 0.1 and
            0.637992 at λ = 0.3. At λ = 0.01, first order is off by 0.0002 and
            second order by 0.00002: each term helps. At λ = 0.1 second order is
            still better. At λ = 0.3 the second-order term, −21λ²/8 = −0.236, is
            larger than the first-order one, 0.225, and the two-term answer is
            worse than the one-term answer.
          </p>
          <p>
            This is not a slip in the algebra. For the quartic oscillator the
            coefficients of the series grow so fast that the series diverges for
            every λ above zero (Bender and Wu, 1969). It is still useful: at
            small λ the first few terms are excellent. The rule is to stop
            adding terms once they stop getting smaller.
          </p>
          <p>
            Fig. 4 plots the exact ground energy against the first- and
            second-order estimates. Predict whether adding the second-order
            term always helps, then drag λ past 0.16 and watch the two-term
            dotted curve dive away while the exact curve keeps climbing.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="series"
            label="Ground energy of the quartic oscillator"
            caption="The solid curve is the exact ground energy of p²/2 + x²/2 + λx⁴. The dashed line is first order, ½ + 3λ/4. The dotted parabola adds second order, −21λ²/8. Move the λ slider: below about 0.1 both stay close, and second order is closer. From about λ = 0.16 the second-order curve heads down and away, and first order is the better of the two."
          >
            <AmSeries />
          </Figure>

          <Takeaway>
            Check an approximation against something exact. Add terms only
            while they keep shrinking. For x⁴ at λ = 0.3, the second term is
            bigger than the first, and that is the signal to stop.
          </Takeaway>

          <Trap
            claim="More orders of perturbation theory always mean a better answer."
            truth="Only while the terms shrink. For the quartic oscillator at λ = 0.3 the two-term answer, 0.4888, is further from the exact 0.6380 than the one-term answer, 0.7250."
          />
        </Rail>
        </Split>

        <Worked
          title="A linear term, exactly"
          question="The oscillator gets a term 0.5x. Find every level to second order, and check against the exact answer."
          steps={[
            { do: 'First order: 0.5 × ⟨n|x|n⟩ = 0.', why: 'x averages to zero in every oscillator state.' },
            { do: 'Second order: −(0.5)²/2 = −0.125, for every n.', why: 'The two terms from n + 1 and n − 1 add to −λ²/2.' },
            { do: 'Exact: x²/2 + 0.5x = (x + 0.5)²/2 − 0.125.', why: 'Complete the square.' },
            { do: 'Levels: 0.375, 1.375, 2.375, …', why: 'n + ½ − 0.125.' },
          ]}
          answer={<p>Every level drops by 0.125, at second order and exactly. The diagonalisation in 80 states gives 0.375, 1.375 and 2.375 too.</p>}
        />

        <SelfCheck
          question="At λ = 0.01 the first-order term for the quartic ground state is 0.0075 and the second-order term is −0.00026. Should you trust a third term?"
          answer="Probably yes. The terms are shrinking fast, by a factor of about 30, and the second-order answer 0.507237 is already within 0.00002 of the exact 0.507256."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-degenerate') && (
      <Part
        id="part-degenerate"
        index={5}
        eyebrow="Degeneracy"
        title="When two levels are close, solve them together"
        lede="The formulas divide by energy differences, so what happens when two levels are close? They fail, and the fix is to treat the close levels exactly."
      >
        <Split>
        <Prose>
          <p>
            Every correction has E<sub>n</sub> − E<sub>m</sub> on the bottom. If
            two levels are close, the term is large, and if they are equal it is
            infinite. The real energy stays finite. What fails is the
            assumption that the state barely changes.
          </p>
          <p>
            The precise condition for non-degenerate perturbation theory is
          </p>
          <MathText value="|\lambda \langle m|V|n\rangle| \;\ll\; |E_n - E_m| \quad \text{for every } m \ne n" display />
          <p>
            Each coupling must be small next to the gap it crosses. For two
            levels, g must be small next to Δ.
          </p>
          <p>
            When levels are exactly degenerate (equal in energy), any
            combination of their states is an eigenstate of H<sub>0</sub>. The
            perturbation chooses the right combinations. The method, degenerate
            perturbation theory, is: write V as a matrix inside the degenerate
            subspace only, and diagonalise that small matrix. Its eigenvalues
            are the first-order shifts. Its eigenvectors are the correct
            zeroth-order states.
          </p>
          <p>
            For two degenerate levels coupled by g, V in the subspace is
            [[0, g], [g, 0]]. Its eigenvalues are +g and −g, with states
            (|a⟩ + |b⟩)/√2 and (|a⟩ − |b⟩)/√2. The level splits by 2g. Near
            degeneracy the exact levels never cross; they come within 2g of each
            other. This is an avoided crossing.
          </p>
          <p>
            Fig. 5 sweeps the detuning Δ through zero at fixed coupling g.
            Predict whether the two exact levels ever touch, then move Δ towards
            0: they bend apart and stop 2g short, while the dashed second-order
            estimate runs off to infinity.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="crossing"
            label="An avoided crossing"
            caption="Level |a⟩ at 0 and level |b⟩ at Δ, with Δ swept through zero. The thin lines are the uncoupled levels, which cross at Δ = 0. The solid curves are the exact levels with coupling g: they bend away and never come closer than 2g. The dashed curve is the second-order estimate for |a⟩, −g²/Δ, which runs off to infinity at the crossing. Move the Δ slider towards 0 and watch the estimate leave the exact curve."
          >
            <AmCrossing />
          </Figure>

          <Takeaway>
            Non-degenerate formulas need each coupling small next to its gap.
            For degenerate levels, diagonalise V inside their subspace; the
            levels split and never cross.
          </Takeaway>

          <RealWorld title="Two qubits at the same frequency">
            Two coupled qubits tuned to the same frequency have the degenerate
            states |01⟩ and |10⟩. The coupling g splits them into
            (|01⟩ ± |10⟩)/√2, 2g apart, and an excitation swaps between the
            qubits. Some superconducting two-qubit gates are built on exactly
            this swap.
          </RealWorld>
        </Rail>
        </Split>

        <Worked
          title="Close, then equal"
          question="Two levels are coupled by g = 0.1. Find the lower level by second order and exactly when Δ = 0.05, then when Δ = 0."
          steps={[
            { do: 'Δ = 0.05: second order −g²/Δ = −0.01/0.05 = −0.200.', why: 'The formula, applied outside its range.' },
            { do: 'Exact: 0.025 − √(0.000625 + 0.01) = −0.078.', why: 'Δ/2 − √(Δ²/4 + g²).' },
            { do: 'g/Δ = 2: the coupling is not small next to the gap.', why: 'The condition fails, so the estimate fails.' },
            { do: 'Δ = 0: diagonalise [[0, 0.1], [0.1, 0]] to get ±0.1.', why: 'Degenerate perturbation theory.' },
          ]}
          answer={<p>At Δ = 0.05 second order gives −0.200 against an exact −0.078. At Δ = 0 the levels are ±0.1, split by 2g = 0.2, with states (|a⟩ ± |b⟩)/√2.</p>}
        />

        <SelfCheck
          question="Two degenerate levels have V = [[0.3, 0.1], [0.1, 0.3]] in their subspace. What are the first-order energies?"
          answer="The eigenvalues of that matrix: 0.3 + 0.1 = 0.4 and 0.3 − 0.1 = 0.2, with states (|a⟩ + |b⟩)/√2 and (|a⟩ − |b⟩)/√2. The diagonal shifts both; the off-diagonal splits them."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-variational-principle') && (
      <Part
        id="part-variational-principle"
        index={6}
        eyebrow="The variational principle"
        title="No state has an average energy below the ground energy"
        lede="The second method needs no small parameter. What keeps it honest? One inequality."
      >
        <Split>
        <Prose>
          <p>
            Let E<sub>0</sub> be the ground energy of H, its smallest
            eigenvalue. The variational principle says that for any normalised
            state |ψ⟩,
          </p>
          <MathText value="E_0 \;\le\; \langle \psi | H | \psi \rangle" display />
          <p>
            The proof is short. The eigenstates |k⟩ of H form a basis, so
            |ψ⟩ = Σ c<sub>k</sub>|k⟩ with Σ |c<sub>k</sub>|² = 1. Then
          </p>
          <MathText value="\langle \psi | H | \psi \rangle \;=\; \sum_k |c_k|^2 E_k \;\ge\; \sum_k |c_k|^2 E_0 \;=\; E_0" display />
          <p>
            The average energy is a weighted average of the eigenvalues, with
            weights |c<sub>k</sub>|² that add to 1. A weighted average cannot be
            smaller than the smallest value it averages. Equality holds only
            when all the weight is on the ground state.
          </p>
          <p>
            So any state you can write down, called a trial state, gives an
            upper bound on E<sub>0</sub>. You do not need to know the
            eigenstates to compute ⟨ψ|H|ψ⟩: you only need H and your trial.
          </p>
          <p>
            Fig. 6 mixes |0⟩ and |2⟩ of the oscillator and shows ⟨H⟩ as the
            balance point of their two weights. At θ = 30° it reads 1.00.
            Predict whether any angle can drop the balance point below the
            dashed line at E<sub>0</sub> = ½, then sweep θ and watch it touch
            the line only at θ = 0.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="mixture"
            label="The trial energy is a weighted average"
            caption="The trial state is cos θ|0⟩ + sin θ|2⟩ of the oscillator. The bars are its weights, cos²θ at energy ½ and sin²θ at energy 5/2. The triangle is ⟨H⟩, their balance point. Move the θ slider: the triangle moves between ½ and 5/2 and never passes the dashed line at E0 = ½. It touches it only at θ = 0."
          >
            <AmMixture />
          </Figure>

          <Takeaway>
            For every normalised |ψ⟩, ⟨ψ|H|ψ⟩ ≥ E0. Any trial state gives an
            upper bound on the ground energy, and equality needs the trial to be
            the ground state.
          </Takeaway>

          <Trap
            claim="A trial energy close to E0 means the trial state is close to the ground state."
            truth="Not necessarily. An error of size ε in the state gives an error of order ε² in the energy, so the energy can be very good while the state is only fair."
          />
        </Rail>
        </Split>

        <Worked
          title="A mixed trial state"
          question="For the oscillator, take the trial state cos 30°|0⟩ + sin 30°|2⟩. Compute ⟨H⟩ and check the variational principle."
          steps={[
            { do: 'Weights: cos²30° = 0.75 on |0⟩, sin²30° = 0.25 on |2⟩.', why: 'The squared sizes of the coefficients.' },
            { do: '⟨H⟩ = 0.75 × 0.5 + 0.25 × 2.5 = 1.0.', why: 'The weighted average of the eigenvalues.' },
            { do: '1.0 ≥ 0.5 = E0.', why: 'The bound holds.' },
          ]}
          answer={<p>⟨H⟩ = 1.0, twice the ground energy. A quarter of the weight on a level five times higher costs a lot.</p>}
        />

        <SelfCheck
          question="Someone reports a trial state for the oscillator with ⟨H⟩ = 0.45. What do you conclude?"
          answer="There is a mistake. The ground energy is 0.5, and no normalised state can average below it. Check the normalisation first."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-trial-state') && (
      <Part
        id="part-trial-state"
        index={7}
        eyebrow="A variational estimate"
        title="Choose a family of trials, then minimise"
        lede="How do you turn the variational principle into a number? A trial state with an adjustable parameter, its energy as a function of that parameter, and the minimum."
      >
        <Split>
        <Prose>
          <p>
            Pick a family of trial states with a parameter you can tune.
            Compute ⟨H⟩ as a function of the parameter. Every value is an upper
            bound on E<sub>0</sub>, so the lowest one is the best bound the
            family can give.
          </p>
          <p>
            A Gaussian ψ(x) ∝ exp(−x²/(2b²)) with width b suits any potential
            with one well. For H = p²/2 + V(x), its averages are
            ⟨p²/2⟩ = 1/(4b²), ⟨x²⟩ = b²/2 and ⟨x⁴⟩ = 3b⁴/4. For the pure
            quartic H = p²/2 + x⁴:
          </p>
          <MathText value="\langle H \rangle(b) \;=\; \frac{1}{4b^2} + \frac{3b^4}{4}" display />
          <p>
            The first term, kinetic energy, wants b large. The second,
            potential energy, wants b small. Setting the derivative to zero,
            −1/(2b³) + 3b³ = 0, gives b⁶ = 1/6, so b = 0.742 and
            ⟨H⟩ = 0.6814.
          </p>
          <p>
            The exact ground energy, from diagonalisation, is 0.6680. The
            Gaussian is 2.0% high, as the principle requires it to be high. This
            problem has no small parameter, so perturbation theory has nothing
            to expand in, but the variational method works.
          </p>
          <p>
            For x²/2 + 0.1x⁴, the best Gaussian gives 0.5603 against the exact
            0.5591, an error of 0.2%. Second-order perturbation theory gave
            0.5488, an error of 1.9%, and in the wrong direction to be a bound.
          </p>
          <p>
            Fig. 7 plots the trial energy against the width b for the quartic
            well, which opens at b = 1 reading 1.00. Predict which way b must
            move to lower it, then drag to the dip at b = 0.742 and read 0.6814,
            still above the exact 0.6680.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="trial"
            label="Trial energy against the width b"
            caption="The curve is ⟨H⟩ for a Gaussian of width b. The dashed line is the exact ground energy. Choose a potential and move the b slider: the curve dips towards the line but never crosses it. Its lowest point, marked, is the best Gaussian estimate. For x²/2 alone the minimum sits right on the line, because the oscillator's ground state is itself this Gaussian."
          >
            <AmTrialWidth />
          </Figure>

          <Takeaway>
            Choose trials with a parameter, minimise ⟨H⟩ over it, and the
            minimum is an upper bound on E0. Adding parameters can only lower
            it.
          </Takeaway>

          <RealWorld title="VQE is this method">
            The <LessonLink id="vqe" /> lesson prepares a trial state with a
            parameterised quantum circuit, measures ⟨H⟩ on the hardware, and
            lets a classical optimiser lower it. The circuit angles play the
            part of b, and the variational principle is why the lowest value
            found is an upper bound on the molecule&apos;s ground energy.
          </RealWorld>
        </Rail>
        </Split>

        <Worked
          title="The best Gaussian for x⁴"
          question="For H = p²/2 + x⁴, compute ⟨H⟩ at b = 1, find the best width, and compare with the exact 0.6680."
          steps={[
            { do: 'At b = 1: ⟨H⟩ = 1/4 + 3/4 = 1.0.', why: 'Put b = 1 into 1/(4b²) + 3b⁴/4.' },
            { do: 'dE/db = −1/(2b³) + 3b³ = 0 gives b⁶ = 1/6, b = 0.742.', why: 'The minimum of the curve.' },
            { do: '⟨H⟩ = 0.4543 + 0.2271 = 0.6814.', why: 'Kinetic plus potential at b = 0.742.' },
            { do: '(0.6814 − 0.6680)/0.6680 = 2.0%.', why: 'Compare with the exact value.' },
          ]}
          answer={<p>The best Gaussian gives 0.6814, 2.0% above the exact 0.6680. A trial with more parameters can only do as well or better.</p>}
        />

        <SelfCheck
          question="For the plain oscillator, H = p²/2 + x²/2, the Gaussian gives ⟨H⟩(b) = 1/(4b²) + b²/4. What is the best b and the best ⟨H⟩?"
          answer="dE/db = −1/(2b³) + b/2 = 0 gives b = 1, and ⟨H⟩ = 1/4 + 1/4 = 0.5. That is exact, because the oscillator's ground state is this Gaussian."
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
            Perturbation theory: a series in λ, good while each coupling is
            small next to its gap and each term is smaller than the last. The
            variational method: any trial state bounds the ground energy from
            above.
          </Takeaway>

          <SelfCheck
            question="Which method would you use for H = p²/2 + x⁴, and why?"
            answer="The variational method. There is no small parameter to expand in, since the whole potential is the x⁴ term, while any trial state still gives an upper bound."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below sets up two coupled levels or the quartic oscillator and puts first and second order beside the exact answer, then lets you tune a Gaussian trial state and watch the variational bound. Next in the course is <LessonLink id="angular_momentum_and_spin" />.</>}
        settled={[
          'Split H into H0 and a small λV.',
          'Compute first-order energies and states, and second-order energies.',
          'Predict the sign of a second-order shift and explain level repulsion.',
          'Judge when the series can be trusted, and treat degenerate levels.',
          'Prove the variational principle and use it with a trial state.',
        ]}
        deferred={[
          {
            k: 'Time-dependent perturbations',
            v: <>A perturbation that switches on and off drives transitions between levels. Rabi&apos;s formula in <LessonLink id="differential_equations" /> is the exact two-level case, and Fermi&apos;s golden rule is the general one.</>,
          },
          {
            k: 'Variational circuits',
            v: <>The <LessonLink id="vqe" /> lesson runs the variational method on a quantum computer.</>,
          },
          {
            k: 'Further reading',
            v: 'D. J. Griffiths, Introduction to Quantum Mechanics, 3rd ed., Sections 7.1 and 7.2 (non-degenerate and degenerate perturbation theory) and 8.1 (the variational principle). R. Shankar, Principles of Quantum Mechanics, 2nd ed., the chapters on the variational method and on time-independent perturbation theory. C. M. Bender and T. T. Wu, Physical Review 184, 1231 (1969), on why the quartic series diverges.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

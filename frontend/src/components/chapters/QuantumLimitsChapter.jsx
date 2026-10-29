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
import LimEstimator from './figures/LimEstimator.jsx'
import LimFisher from './figures/LimFisher.jsx'
import LimCramerRao from './figures/LimCramerRao.jsx'
import LimQfi from './figures/LimQfi.jsx'
import LimSpread from './figures/LimSpread.jsx'
import LimScaling from './figures/LimScaling.jsx'
import LimDephasing from './figures/LimDephasing.jsx'
import './chapters.css'

/**
 * The Limits of Measurement, in QTM 08 Introduction to Quantum Sensing. It
 * builds on the Ramsey lesson's 1/(C√N), so Ramsey is read first.
 *
 * The Ramsey lesson found δφ = 1/(C√N) by propagating the shot noise of a
 * fringe through its slope. This chapter makes that rigorous and then asks
 * how far it can be pushed:
 *
 *  - 01 estimators: bias, variance, mean squared error, exactly for N = 4.
 *  - 02 the Fisher information of the Ramsey readout, F = C² sin²φ/(1 − C² cos²φ).
 *  - 03 the Cramér-Rao bound and the maximum likelihood estimator that reaches it.
 *  - 04 the quantum Fisher information, 4 Var(H) for pure states, (r sin θ)² for a qubit.
 *  - 05 N independent qubits: F_Q = N, the standard quantum limit 1/√N.
 *  - 06 entangled probes: F_Q = N², the Heisenberg limit 1/N, and resource counting.
 *  - 07 dephasing: the product optimum computed, the general bound quoted.
 *  - 08 the chapter on one page.
 *
 * Every number comes from lib/quantum/metrology.js, which builds on
 * densityMatrix.js; the chapter test pins the worked examples against it.
 */

const FIGURES = ['estimator', 'fisher', 'crb', 'qfi', 'spread', 'scaling', 'dephasing']

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="classical_sensing_and_noise" /> (shot noise and the signal to noise ratio), <LessonLink id="ramsey_interferometry" /> (fringes, contrast, δφ = 1/(C√N)), <LessonLink id="density_matrices" /> and <LessonLink id="distance_measures" />.</> },
  { k: 'Figures', v: '7, each computed from the formula it shows' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'An estimator turns outcomes into a guess φ̂. Its error splits into bias and variance: MSE = Var + bias².', rests: 'For N = 4 shots at φ = 60° the exact numbers are bias −0.164, variance 0.447, MSE 0.473 (Fig. 1).' },
  { claim: 'The Fisher information of the Ramsey readout is F = C² sin²φ/(1 − C² cos²φ) per shot.', rests: 'F = Σ (∂p/∂φ)²/p over the two outcomes. It is 1 at C = 1 for every φ, and C² at best when C < 1 (Fig. 2).' },
  { claim: 'No unbiased estimator has variance below 1/(N F), and the maximum likelihood estimator reaches it as N grows.', rests: 'The Cramér-Rao bound. At C = 0.9, φ = 60°, the MLE variance is 1.231, 1.024 and 1.002 times the bound at N = 10, 100 and 1000 (Fig. 3).' },
  { claim: <>The best measurement gives the quantum Fisher information, F<sub>Q</sub> = 4 Var(H) for a pure state.</>, rests: <>Braunstein and Caves 1994. For one qubit turning about z, F<sub>Q</sub> = (r sin θ)², and the Ramsey readout reaches it (Fig. 4).</> },
  { claim: <>N independent qubits give F<sub>Q</sub> = N: the standard quantum limit δφ = 1/√N.</>, rests: <>F<sub>Q</sub> adds over independent probes; Var(J<sub>z</sub>) = N/4 for |+⟩ on every qubit (Fig. 5).</> },
  { claim: <>Entangled probes can reach F<sub>Q</sub> = N²: the Heisenberg limit δφ = 1/N. One qubit used N times in a row also reaches it, at N times the probe time.</>, rests: <>GHZ has Var(J<sub>z</sub>) = N²/4. A product state has at most N/4 (Fig. 5, Fig. 6).</> },
  { claim: 'With independent dephasing, entanglement improves δω by a constant factor of at most √e ≈ 1.65, and the scaling returns to 1/√N.', rests: 'Product optimum computed here, √(2eγ/(N T)); the general bound √(2γ/(N T)) quoted from Escher et al. 2011 and Demkowicz-Dobrzański et al. 2012 (Fig. 7).' },
]

export default function QuantumLimitsChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('quantum_limits', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="quantum_limits"
        title="The Limits of Measurement"
        lede="The Ramsey lesson found that N shots measure a phase to about 1/(C√N), by pushing shot noise through the slope of a fringe. This chapter proves that number is a real limit, finds the measurement that reaches it, and then asks what quantum mechanics allows beyond it, with and without noise."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Compute the bias, variance and mean squared error of an estimator.</li>
            <li>Compute the Fisher information of a measurement and the Cramér-Rao bound for N shots.</li>
            <li>Say when the maximum likelihood estimator reaches the bound and when it does not.</li>
            <li>Compute the quantum Fisher information of a pure state and of a qubit.</li>
            <li>Derive the standard quantum limit and the Heisenberg limit, and count the resources each uses.</li>
            <li>Say how much of the entangled advantage survives dephasing.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-estimators') && (
      <Part
        id="part-estimators"
        index={1}
        eyebrow="Estimators"
        title="A rule that turns outcomes into a number"
        lede="An experiment gives outcomes, not a phase. An estimator is the rule that turns the outcomes into a guess, and every guess has an error."
      >
        <Split>
        <Prose>
          <p>
            Take the Ramsey probe of the <LessonLink id="ramsey_interferometry" />{' '}
            lesson. A qubit starts in |+⟩, picks up an unknown phase φ, and is
            measured in the X basis. The two outcomes, + and −, have
            probabilities
          </p>
          <MathText value="p(+\mid\varphi) = \tfrac12\,(1 + C\cos\varphi), \qquad p(-\mid\varphi) = \tfrac12\,(1 - C\cos\varphi)" display />
          <p>
            where C is the contrast, between 0 and 1. Repeat the shot N times
            and count k outcomes +. The count k is random. It follows the
            binomial distribution: the chance of exactly k is the number of
            ways to choose k shots, times p(+)ᵏ p(−)ᴺ⁻ᵏ.
          </p>
          <p>
            An estimator is any rule φ̂(k) that turns the data into a number.
            A natural one inverts the fringe: the fraction k/N estimates
            p(+), so φ̂ = arccos((2k/N − 1)/C), kept between 0 and π. Because
            k is random, φ̂ is random too. Two numbers describe how it
            scatters.
          </p>
          <p>
            The bias is the average of φ̂ minus the true φ. An estimator with
            zero bias at every φ is called unbiased. The variance is the
            average squared distance of φ̂ from its own average. Their
            combination, the mean squared error, is the average squared
            distance from the true φ:
          </p>
          <MathText value="\mathrm{MSE} \;=\; \mathbb E\big[(\hat\varphi - \varphi)^2\big] \;=\; \mathrm{Var}(\hat\varphi) + \mathrm{bias}^2" display />
          <p>
            The standard deviation, the square root of the variance, is what
            the Ramsey lesson called δφ.
          </p>
        </Prose>

        <Figure
          id="estimator"
          label="The exact scatter of an estimate"
          caption="N shots at contrast 1 and true phase φ. Each possible count k gives one estimate, and the bar height is its probability. The dashed line is the true φ and the solid line is the average estimate. At N = 4 and φ = 60° they differ by 0.164 rad: the estimator is biased. Raise N and the bars close in on φ and the bias shrinks."
        >
          <LimEstimator />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Four shots at 60°"
          question="C = 1, φ = 60°, N = 4 shots, estimator φ̂ = arccos(2k/4 − 1). Find the bias, variance and mean squared error exactly."
          steps={[
            { do: 'p(+) = (1 + cos 60°)/2 = 0.75.', why: 'The fringe at C = 1.' },
            { do: 'k = 0, 1, 2, 3, 4 have probabilities 1, 12, 54, 108, 81 out of 256.', why: 'Binomial: the number of ways times 0.75ᵏ 0.25⁴⁻ᵏ.' },
            { do: 'The estimates are 180°, 120°, 90°, 60° and 0°.', why: 'arccos of −1, −½, 0, ½ and 1.' },
            { do: 'The average estimate is 0.884 rad (50.6°), so the bias is 0.884 − 1.047 = −0.164 rad.', why: 'Weight each estimate by its probability.' },
            { do: 'Variance 0.447 rad², and MSE = 0.447 + 0.164² = 0.473 rad².', why: 'MSE = Var + bias².' },
          ]}
          answer={<p>Bias −0.164 rad, variance 0.447 rad², MSE 0.473 rad². The commonest outcome, k = 4 with chance 0.32, reports 0°, far from the truth, because four shots cannot tell 60° from 0° very often.</p>}
        />

        <Rail>
          <Takeaway>
            An estimator φ̂ is a rule from data to a number. Its bias is
            average minus truth, its variance is its own scatter, and
            MSE = Var + bias².
          </Takeaway>

          <Trap
            claim="An estimator that is right on average is right."
            truth="Zero bias says nothing about one experiment. An unbiased estimator can still scatter widely; the variance measures that scatter, and it is the variance the rest of the chapter bounds."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="With C = 0.9 you count k = 70 outcomes + in N = 100 shots. What does the estimator φ̂ = arccos((2k/N − 1)/C) report?"
          answer="2k/N − 1 = 0.4, divided by 0.9 is 0.444, and arccos(0.444) = 1.110 rad, about 63.6°."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-fisher') && (
      <Part
        id="part-fisher"
        index={2}
        eyebrow="Fisher information"
        title="How much one shot says about φ"
        lede="A measurement is informative where its outcome probabilities change quickly with φ, compared with how random they already are. The Fisher information puts that into one number."
      >
        <Split>
        <Prose>
          <p>
            Write p(x|φ) for the probability of outcome x. The Fisher
            information of the measurement at φ is
          </p>
          <MathText value="F(\varphi) \;=\; \sum_x \frac{\big(\partial p(x\mid\varphi)/\partial\varphi\big)^2}{p(x\mid\varphi)}" display />
          <p>
            Each term is large when the probability of outcome x moves fast
            with φ (the numerator) and when that outcome is rare (the
            denominator), so a small change shows. F has units of 1/rad² per
            shot, and for N independent shots the information adds: N F.
          </p>
          <p>
            For the Ramsey readout the two derivatives are ∓(C sin φ)/2, and
            the product of the two probabilities is (1 − C² cos²φ)/4. Adding
            the two terms gives
          </p>
          <MathText value="F(\varphi) \;=\; \frac{C^2 \sin^2\varphi}{1 - C^2\cos^2\varphi}" display />
          <p>
            At C = 1 the numerator and the denominator are both sin²φ, so
            F = 1 at every φ. A perfect fringe is equally informative
            everywhere: where it is flat, near φ = 0, the rare outcome −
            becomes very rare, and its appearance says a lot.
          </p>
          <p>
            For C &lt; 1 that compensation fails. F peaks at C² on the side of
            the fringe, φ = 90°, and falls to 0 at the top and bottom, where
            neither outcome is rare and the slope is zero. This is why the
            Ramsey lesson worked at the side of the fringe.
          </p>
        </Prose>

        <Figure
          id="fisher"
          label="Fisher information against phase"
          caption="Set the contrast C. The curve is F(φ) per shot. At C = 1 it is the flat line at 1. Below 1 it becomes a hump with its top, C², at 90°, and it reaches 0 at 0° and 180°. At C = 0.8 the value is 0.640 at 90° and 0.471 at 45°."
        >
          <LimFisher />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Contrast 0.8 at three phases"
          question="Compute F per shot for C = 0.8 at φ = 90°, 45° and 30°."
          steps={[
            { do: 'At 90°: sin² = 1, cos² = 0, so F = 0.64.', why: 'F = C² sin²φ/(1 − C² cos²φ).' },
            { do: 'At 45°: F = 0.64 × 0.5/(1 − 0.64 × 0.5) = 0.32/0.68 = 0.471.', why: 'sin² 45° = cos² 45° = 0.5.' },
            { do: 'At 30°: F = 0.64 × 0.25/(1 − 0.64 × 0.75) = 0.16/0.52 = 0.308.', why: 'sin² 30° = 0.25.' },
          ]}
          answer={<p>0.640, 0.471 and 0.308. Moving from the side of the fringe to 30° costs half the information, so it takes twice as many shots for the same precision.</p>}
        />

        <Rail>
          <Takeaway>
            F(φ) = Σ (∂p/∂φ)²/p. For the Ramsey readout F = C² sin²φ/(1 − C² cos²φ):
            1 everywhere at C = 1, and at most C², at 90°, otherwise.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="With C = 1, is the readout at φ = 10° worse than at 90°?"
          answer="No. At C = 1, F = 1 at every φ. The slope at 10° is small, but the outcome − is then rare, and the two effects cancel exactly. With any contrast below 1 they no longer cancel, and 10° becomes a poor place to sit."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-crb') && (
      <Part
        id="part-crb"
        index={3}
        eyebrow="The Cramér-Rao bound"
        title="No unbiased estimator does better than 1/(N F)"
        lede="The Fisher information sets a floor on the variance of every unbiased estimator, and one estimator reaches that floor when N is large."
      >
        <Split>
        <Prose>
          <p>
            The Cramér-Rao bound, proved by Harald Cramér and C. R. Rao in the
            1940s, says that for any unbiased estimator built from N
            independent shots,
          </p>
          <MathText value="\mathrm{Var}(\hat\varphi) \;\ge\; \frac{1}{N\,F(\varphi)}, \qquad \delta\varphi \;\ge\; \frac{1}{\sqrt{N F(\varphi)}}" display />
          <p>
            For the Ramsey readout at 90° this is δφ ≥ 1/(C√N): the error
            propagation result of the Ramsey lesson, now as a floor for every
            unbiased estimator, not one particular recipe. In fact error
            propagation gives exactly 1/√(N F) at every φ for this
            measurement.
          </p>
          <p>
            Which estimator reaches it? The maximum likelihood estimator
            (MLE) picks the φ that makes the observed data most probable: it
            maximises L(φ) = p(+|φ)ᵏ p(−|φ)ᴺ⁻ᵏ. For two outcomes the
            likelihood peaks where p(+|φ) = k/N, so the MLE is exactly the
            arccos rule of part 01. A theorem of statistics says the MLE is
            asymptotically unbiased and efficient: as N grows its bias goes to
            0 and its variance approaches 1/(N F).
          </p>
          <p>
            At small N it does not. The estimate is clipped to the range 0 to
            π, and the arccos bends the scatter, so the variance sits above
            the bound and the average is pulled away from φ.
          </p>
        </Prose>

        <Figure
          id="crb"
          label="The MLE closes on the bound"
          caption="The vertical axis is the variance of the maximum likelihood estimate divided by the bound 1/(N F), so the bound is the dashed line at 1. The curve is exact, summed over every count; the circles are 300 seeded experiments each. At C = 0.9 and φ = 60° the ratio is 1.231 at N = 10, 1.024 at N = 100 and 1.002 at N = 1000."
        >
          <LimCramerRao />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="How many shots for a target"
          question="C = 0.9 and the phase is near 60°. Find F, the Cramér-Rao width for N = 100, and how close the MLE comes."
          steps={[
            { do: 'F = 0.81 × 0.75/(1 − 0.81 × 0.25) = 0.6075/0.7975 = 0.762.', why: 'The Fisher information of part 02.' },
            { do: 'Bound on the variance: 1/(100 × 0.762) = 0.0131 rad², a width of 0.115 rad.', why: 'Var ≥ 1/(N F).' },
            { do: 'The exact MLE variance at N = 100 is 1.024 times the bound, and its bias is −0.004 rad.', why: 'Summed over the binomial distribution of k.' },
          ]}
          answer={<p>The width is 0.115 rad, and 100 shots already put the MLE within 2.4% of the bound in variance. At N = 10 it is 23% above, with a bias of −0.047 rad.</p>}
        />

        <Rail>
          <Takeaway>
            Cramér-Rao: Var(φ̂) ≥ 1/(N F) for every unbiased estimator. The
            maximum likelihood estimator reaches it as N grows; at small N it
            is biased and above it.
          </Takeaway>

          <Trap
            claim="My estimator has a variance below 1/(N F), so I beat the Cramér-Rao bound."
            truth="The bound holds for unbiased estimators. With N = 4, C = 1 and φ = 0.2 rad the arccos rule reports 0 in 96% of experiments: its variance is 0.042, well under 1/(N F) = 0.25, but its bias is −0.159 rad. Low scatter around the wrong answer is not precision."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="With C = 1, how many shots does the bound say you need for δφ = 0.01 rad?"
          answer="At C = 1, F = 1, so δφ ≥ 1/√N. δφ = 0.01 needs N ≥ 10,000 shots."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-qfi') && (
      <Part
        id="part-qfi"
        index={4}
        eyebrow="Quantum Fisher information"
        title="The best any measurement can do"
        lede="F belongs to a measurement. Changing the measurement changes F. The largest F over every possible measurement depends only on the state and how φ enters it."
      >
        <Split>
        <Prose>
          <p>
            Suppose φ enters through a unitary U = exp(−iφH), where H is a
            Hermitian operator called the generator. For the Ramsey probe
            H = Z/2. The quantum Fisher information F<sub>Q</sub> is the maximum of the
            Fisher information F over all measurements of the state ρ(φ).
            Samuel Braunstein and Carlton Caves showed in 1994 that this
            maximum exists, has a formula, and is reached by some
            measurement, which gives the quantum Cramér-Rao bound
          </p>
          <MathText value="\delta\varphi \;\ge\; \frac{1}{\sqrt{N\,F_Q}}" display />
          <p>
            For a pure state |ψ⟩ the formula is four times the variance of the
            generator:
          </p>
          <MathText value="F_Q \;=\; 4\,\mathrm{Var}(H) \;=\; 4\big(\langle\psi|H^2|\psi\rangle - \langle\psi|H|\psi\rangle^2\big)" display />
          <p>
            For a mixed state, write ρ = Σ λᵢ|i⟩⟨i|. Then
            F<sub>Q</sub> = 2 Σ (λᵢ − λⱼ)²/(λᵢ + λⱼ) |⟨i|H|j⟩|², summed over pairs with
            λᵢ + λⱼ &gt; 0. This is the expectation of L², where L is the
            symmetric logarithmic derivative, the operator with
            ∂ρ/∂φ = (Lρ + ρL)/2. For a pure state it reduces to 4 Var(H).
          </p>
          <p>
            For one qubit turning about z there is a shorter route. The phase
            rotates the Bloch vector, and only its part in the equator moves.
            If that part has length r sin θ, where r is the Bloch length and θ
            the tilt from |0⟩, then F<sub>Q</sub> = (r sin θ)².
          </p>
        </Prose>

        <Figure
          id="qfi"
          label="Only the equatorial part counts"
          caption={<>Set the tilt θ and the Bloch length r. The thick segment on the equator is r sin θ, the part of the Bloch vector that the phase moves. F<sub>Q</sub> is its square. At θ = 90° and r = 1 (the state |+⟩) F<sub>Q</sub> = 1. At θ = 0 (the state |0⟩) the phase does nothing and F<sub>Q</sub> = 0.</>}
        >
          <LimQfi />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Three qubits, one formula"
          question={<>With H = Z/2, find F<sub>Q</sub> for |+⟩, for a pure state tilted θ = 30° from |0⟩, and for a qubit on the equator with Bloch length C.</>}
          steps={[
            { do: <>|+⟩: ⟨H⟩ = 0 and ⟨H²⟩ = 1/4, since Z² = I. So F<sub>Q</sub> = 4 × 1/4 = 1.</>, why: 'Four times the variance of the generator.' },
            { do: <>Tilted 30°: F<sub>Q</sub> = sin² 30° = 0.25.</>, why: 'Var(Z/2) = sin²θ/4 for a pure state.' },
            { do: <>Equator, length C: F<sub>Q</sub> = C².</>, why: '(r sin θ)² with r = C and θ = 90°.' },
          ]}
          answer={<p>1, 0.25 and C². The last one equals the best Ramsey Fisher information of part 02, so for a dephased qubit on the equator, the X readout at the side of the fringe is already the optimal measurement.</p>}
        />

        <Rail>
          <Takeaway>
            F<sub>Q</sub> is the largest F over all measurements. Pure state:
            F<sub>Q</sub> = 4 Var(H). One qubit turning about z: F<sub>Q</sub> = (r sin θ)². The
            quantum Cramér-Rao bound is δφ ≥ 1/√(N F<sub>Q</sub>).
          </Takeaway>

          <Trap
            claim="A cleverer measurement on |+⟩ could beat F = 1."
            truth={<>F<sub>Q</sub> = 4 Var(Z/2) = 1 for |+⟩, and F<sub>Q</sub> is the maximum over every measurement. The X readout already reaches it. To do better you must change the state or how the phase enters it, not the measurement.</>}
          />
        </Rail>
        </Split>

        <SelfCheck
          question={<>Dephasing shrinks a qubit's Bloch vector on the equator to length 0.6. What is F<sub>Q</sub>, and what is the best δφ in 100 shots?</>}
          answer={<>F<sub>Q</sub> = 0.6² = 0.36. δφ ≥ 1/√(100 × 0.36) = 1/6 ≈ 0.167 rad.</>}
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-sql') && (
      <Part
        id="part-sql"
        index={5}
        eyebrow="The standard quantum limit"
        title="N independent qubits gain as √N"
        lede="Use N qubits side by side, each prepared and measured on its own. Their information adds, and the error falls as one over the square root of N."
      >
        <Split>
        <Prose>
          <p>
            From this part on, N counts qubits, not shots. Repetitions of the
            whole experiment get their own symbol, ν, and the quantum
            Cramér-Rao bound reads δφ ≥ 1/√(ν F<sub>Q</sub>), with
            F<sub>Q</sub> the information of one run of all N qubits.
          </p>
          <p>
            N qubits each turning by exp(−iφZ/2) together turn by exp(−iφJ<sub>z</sub>),
            where J<sub>z</sub> = Σ Zᵢ/2 is the total generator. Its eigenvalues m run
            from −N/2 to N/2 in steps of 1.
          </p>
          <p>
            In a product state, each qubit in its own state with no
            entanglement, the variance of a sum of independent terms is the
            sum of their variances. So F<sub>Q</sub> adds: F<sub>Q</sub> = Σ 4 Var(Zᵢ/2). With
            every qubit in |+⟩ each term is 1, and
          </p>
          <MathText value="F_Q = N, \qquad \delta\varphi \;\ge\; \frac{1}{\sqrt{\nu N}}" display />
          <p>
            This is the standard quantum limit, also called the shot-noise
            limit. For one run (ν = 1) it is 1/√N, the same as N repeated
            shots of one qubit: independent probes and independent
            repetitions are interchangeable, and only their product νN
            counts.
          </p>
          <p>
            Every product state is held to it. Each qubit contributes
            4 Var(Zᵢ/2) = sin²θᵢ at most 1 (part 04), so F<sub>Q</sub> ≤ N whatever the
            tilts. Fig. 5 shows why: for |+⟩ on every qubit, J<sub>z</sub> has a
            binomial distribution whose variance is N/4. The spread grows only
            as √N, because the independent ±½ values mostly cancel.
          </p>
        </Prose>

        <Figure
          id="spread"
          label="The spread of the total generator"
          caption={<>The bars are the distribution of the eigenvalue m of J<sub>z</sub> for N qubits. For |+⟩ on every qubit it is binomial: variance N/4, so F<sub>Q</sub> = N. Switch to GHZ and all the weight jumps to the two ends, m = ±N/2: variance N²/4, so F<sub>Q</sub> = N². Read F<sub>Q</sub> and the bound on δφ below.</>}
        >
          <LimSpread />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A hundred qubits in parallel"
          question="100 qubits, each in |+⟩, are used once. What is the best δφ? How many repetitions does a single qubit need for the same?"
          steps={[
            { do: <>F<sub>Q</sub> = 100 × 1 = 100.</>, why: 'Information adds over independent qubits.' },
            { do: 'δφ ≥ 1/√100 = 0.1 rad.', why: 'Quantum Cramér-Rao.' },
            { do: 'One qubit repeated ν times gives 1/√ν, so ν = 100.', why: 'Shots and qubits count the same way.' },
          ]}
          answer={<p>0.1 rad, the same as one qubit measured 100 times. Independent qubits buy speed, not a better scaling.</p>}
        />

        <Rail>
          <Takeaway>
            For N independent qubits F<sub>Q</sub> = N and, for one run, δφ ≥ 1/√N: the standard quantum
            limit. No product state does better.
          </Takeaway>

          <RealWorld title="Where atomic sensors sit">
            Atomic clocks and atom interferometers with thousands to millions
            of atoms have operated close to the standard quantum limit set by
            their atom number, which is why it is also called the projection
            noise limit in that field.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question={<>Two qubits, one in |+⟩ and one in |0⟩. What is F<sub>Q</sub> for H = J<sub>z</sub>?</>}
          answer={<>F<sub>Q</sub> adds: 1 from |+⟩ and 0 from |0⟩, which the phase does not move. F<sub>Q</sub> = 1, no better than one qubit.</>}
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-heisenberg') && (
      <Part
        id="part-heisenberg"
        index={6}
        eyebrow="The Heisenberg limit"
        title="Entangled probes can gain as N"
        lede={<>The variance of J<sub>z</sub> is at most N²/4. A product state reaches only N/4. An entangled state can reach the top.</>}
      >
        <Split>
        <Prose>
          <p>
            The largest eigenvalue of J<sub>z</sub> is N/2 and the smallest is −N/2. A
            quantity that lies between −N/2 and N/2 has variance at most
            (N/2)², reached by putting half the weight on each end. So for any
            pure N-qubit state, F<sub>Q</sub> ≤ 4 × N²/4 = N², and for one run
          </p>
          <MathText value="\delta\varphi \;\ge\; \frac{1}{N}" display />
          <p>
            This is the Heisenberg limit, set out for quantum metrology by
            Vittorio Giovannetti, Seth Lloyd and Lorenzo Maccone in 2004 and
            2006. The state that reaches it is (|0…0⟩ + |1…1⟩)/√2, the GHZ
            state: it has m = N/2 or −N/2, each with probability one half. It
            is entangled, and it must be: part 05 showed that a product state
            stops at N.
          </p>
          <p>
            How a GHZ probe is prepared, why it picks up N times the phase,
            and the parity measurement that reads it are the subject of{' '}
            <LessonLink id="entangled_probes" />.
          </p>
          <p>
            Count the resources before celebrating. Entanglement is not the
            only way to reach 1/N. Send one qubit through the phase N times in
            a row: it picks up Nφ, so its generator is N Z/2 and F<sub>Q</sub> = N². In
            2007 Higgins and colleagues used single photons passed repeatedly
            through a phase to reach Heisenberg scaling without entanglement.
            That costs N times the probe time with one qubit, where GHZ costs
            N qubits for one probe time. In both, the total qubit-time spent
            is N t. The fair statement of the Heisenberg limit is 1/N in the
            total number of uses of the phase, however they are arranged.
          </p>
        </Prose>

        <Figure
          id="scaling"
          label="Two scalings and their costs"
          caption="Log axes: error δφ against N. The solid line is the standard quantum limit 1/√N and the dashed line the Heisenberg limit 1/N. Choose how the N uses are arranged. At N = 100 the product state gives 0.1 and both the GHZ state and one qubit passed 100 times give 0.01. The table shows what each spends: the qubit-time is N t in every case."
        >
          <LimScaling />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A hundred probes, two ways"
          question="Compare the best δφ of 100 qubits in |+⟩ with 100 qubits in a GHZ state, each used once, with no noise."
          steps={[
            { do: <>Product: F<sub>Q</sub> = 100, δφ = 0.1 rad.</>, why: 'The standard quantum limit.' },
            { do: <>GHZ: Var(J<sub>z</sub>) = 50² = 2500, F<sub>Q</sub> = 10,000, δφ = 0.01 rad.</>, why: 'Half the weight at each of m = ±50.' },
            { do: 'Ratio 0.1/0.01 = 10 = √100.', why: '1/√N against 1/N.' },
          ]}
          answer={<p>The GHZ probe is 10 times more precise, a factor √N. For the product state to match it, it would need 100 times as many repetitions.</p>}
        />

        <Rail>
          <Takeaway>
            F<sub>Q</sub> ≤ N² for N qubits, reached by GHZ: the Heisenberg limit
            δφ ≥ 1/N. Product states stop at N. Compare at equal total
            uses of the phase.
          </Takeaway>

          <Trap
            claim="The Heisenberg limit needs entanglement."
            truth="It needs N coherent uses of the phase in one probe. N entangled qubits do it at once; one qubit sent through N times does it in sequence, at N times the probe time. Both spend the same qubit-time."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="For N = 10, what are the standard quantum limit and the Heisenberg limit on δφ?"
          answer="1/√10 ≈ 0.316 rad and 1/10 = 0.1 rad. The gap, √10 ≈ 3.16, grows as √N."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-noise-limits') && (
      <Part
        id="part-noise-limits"
        index={7}
        eyebrow="With noise"
        title="Dephasing turns 1/N back into 1/⁠√N"
        lede="Real probes dephase. With independent dephasing on each qubit, the best entangled strategy beats the best product strategy by a constant factor, not by a growing one."
      >
        <Split>
        <Prose>
          <p>
            Dephasing at rate γ shrinks a qubit's equatorial Bloch length as
            e<sup>−γt</sup> during a probe of time t (the{' '}
            <LessonLink id="noise_model" /> lesson treats it as a channel).
            Part 04 then gives, per qubit and per run, F<sub>Q</sub> = e<sup>−2γt</sup> for the
            phase φ.
          </p>
          <p>
            A sensor measures a frequency ω, with φ = ωt, in a fixed total
            time T, so it repeats T/t runs. Information about ω picks up a
            factor t² from φ = ωt. For N qubits in a product state the total
            is
          </p>
          <MathText value="F_\omega \;=\; \frac{T}{t}\cdot N\,t^2 e^{-2\gamma t} \;=\; N T\, t\, e^{-2\gamma t}" display />
          <p>
            Longer probes gather more phase, but lose coherence. Setting the
            derivative of t e<sup>−2γt</sup> to zero gives the best probe time
            t = 1/(2γ) and the peak 1/(2eγ), so
          </p>
          <MathText value="\delta\omega_{\text{product}} \;=\; \sqrt{\frac{2e\gamma}{N T}}" display />
          <p>
            A GHZ state dephases N times as fast, e<sup>−Nγt</sup>, while gaining Nφ.
            The same steps give N t e<sup>−2Nγt</sup> per qubit per unit time, with the
            same peak 1/(2eγ), at t = 1/(2Nγ). The ideal GHZ state, timed
            optimally, gains nothing at all over the product state. Huelga and
            colleagues found this in 1997.
          </p>
          <p>
            Other entangled states do somewhat better, and there is a bound
            for all of them. We state it without deriving it. Escher, de Matos
            Filho and Davidovich (2011) and Demkowicz-Dobrzański, Kołodyński
            and Guţă (2012) showed that with independent dephasing every
            N-qubit state obeys, per run,
          </p>
          <MathText value="\delta\varphi \;\ge\; \frac{\sqrt{e^{2\gamma t} - 1}}{\sqrt N}" display />
          <p>
            Turned into frequency over a total time T and minimised over t
            (the minimum is at short t), it reads δω ≥ √(2γ/(N T)). That is
            1/√N again. Against the product optimum it is a factor of
            √e ≈ 1.65 in δω at most. The bound holds for every N, but a
            state comes close to it only when N is large.
          </p>
        </Prose>

        <Figure
          id="dephasing"
          label="Information per unit time under dephasing"
          caption="The horizontal axis is the probe time t in units of 1/γ, the vertical one the information about ω per qubit per unit total time. The product curve peaks at 0.184 = 1/(2e) at γt = 0.5. Move N: the GHZ curve peaks at the same height, sooner. The dashed curve is the quoted bound for any state, which rises to 0.5 as t shrinks, e times the product peak. No state of a few qubits reaches it; it is approached only as N grows large."
        >
          <LimDephasing />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Ten thousand atoms for one second"
          question="N = 10,000 atoms dephase at γ = 100 per second, and the measurement lasts T = 1 s. Find the best probe time and δω for a product state, and the bound for any state."
          steps={[
            { do: 'Best probe time t = 1/(2γ) = 5 ms, so 200 runs.', why: 'The best probe time found above.' },
            { do: 'δω = √(2e × 100/(10,000 × 1)) = 0.233 rad/s.', why: 'The product optimum.' },
            { do: 'Bound: √(2 × 100/10,000) = 0.141 rad/s.', why: 'The quoted bound, minimised over t.' },
            { do: 'Ratio 0.233/0.141 = 1.649 = √e.', why: 'The whole entangled advantage.' },
          ]}
          answer={<p>0.233 rad/s with no entanglement, and no state can do better than 0.141 rad/s. Entanglement is worth at most 39% off the error here, and that fraction does not grow with N.</p>}
        />

        <Rail>
          <Takeaway>
            Under independent dephasing the best product strategy gives
            δω = √(2eγ/(N T)), and no state beats √(2γ/(N T)). The scaling is
            1/√N for both; entanglement buys a factor of at most √e.
          </Takeaway>

          <Trap
            claim="At γt = 0.01 a 100-qubit GHZ state is almost 4 times better than a product state, so entanglement wins under noise."
            truth="At that fixed probe time, yes: 0.027 against 0.101 rad. But the product state is then badly timed. Let each choose its best probe time for the same total time and the ideal GHZ state gains nothing. A fair comparison optimises both."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Without noise, what does the GHZ advantage over a product state grow like with N? With independent dephasing?"
          answer="Without noise it grows as √N (1/N against 1/√N). With independent dephasing it is bounded by a constant, √e ≈ 1.65, whatever N is."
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
            Precision is limited by information: 1/√(N F) for a measurement,
            1/√(N F<sub>Q</sub>) for the best one. Independent probes give 1/√N,
            entangled ones up to 1/N, and dephasing brings the best back to
            1/√N with a better constant.
          </Takeaway>

          <SelfCheck
            question="In one sentence: why can no measurement on N independent qubits beat 1/√N?"
            answer={<>Because F<sub>Q</sub> adds over independent qubits and each contributes at most 4 Var(Z/2) = 1, so F<sub>Q</sub> ≤ N and δφ ≥ 1/√N by the quantum Cramér-Rao bound.</>}
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The lab below runs hundreds of Ramsey experiments, estimates φ from each by maximum likelihood and lays the scatter against the Cramér-Rao width, then scales up to N probes with and without dephasing. Next, <LessonLink id="quantum_measurement_theory" /> widens the measurements this chapter optimised over, and <LessonLink id="entangled_probes" /> builds the GHZ probe. The course capstone, the <Link to="/projects/ramsey-magnetometer" className="lesson-link">Ramsey magnetometer project</Link>, fits real fringes with these tools.</>}
        settled={[
          'Compute the bias, variance and MSE of an estimator.',
          'Compute the Fisher information of a readout and the Cramér-Rao bound for N shots.',
          <>Compute F<sub>Q</sub> = 4 Var(H) and (r sin θ)² for a qubit.</>,
          'Derive the standard quantum limit and the Heisenberg limit, with their resource counts.',
          'Say how much of the entangled advantage survives dephasing.',
        ]}
        deferred={[
          {
            k: 'GHZ probes in practice',
            v: <>Preparation, parity readout and the phase ambiguity of an N-fold phase are in <LessonLink id="entangled_probes" />.</>,
          },
          {
            k: 'Bayesian and adaptive estimation',
            v: 'The Cramér-Rao bound is a statement about many repetitions. With few shots, or a prior on φ, Bayesian bounds and adaptive measurements that change the next setting after each outcome do better than the bound suggests.',
          },
          {
            k: 'Correlated noise and error correction',
            v: 'The √e bound assumes each qubit dephases independently. When the noise has structure, error correction and other tricks can recover Heisenberg scaling in some settings.',
          },
          {
            k: 'Further reading',
            v: 'Braunstein and Caves, Physical Review Letters 72, 3439 (1994), for the quantum Fisher information. Giovannetti, Lloyd and Maccone, Nature Photonics 5, 222 (2011), for the standard quantum and Heisenberg limits. Degen, Reinhard and Cappellaro, Reviews of Modern Physics 89, 035002 (2017), the section on sensitivity and the quantum Cramér-Rao bound. Wiseman and Milburn, Quantum Measurement and Control, the chapter on quantum parameter estimation.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

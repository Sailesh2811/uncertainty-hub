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
import NlLandscape from './figures/NlLandscape.jsx'
import NlDescent from './figures/NlDescent.jsx'
import NlMethods from './figures/NlMethods.jsx'
import NlNewton from './figures/NlNewton.jsx'
import NlKkt from './figures/NlKkt.jsx'
import NlDual from './figures/NlDual.jsx'
import NlAugmented from './figures/NlAugmented.jsx'
import NlBayes from './figures/NlBayes.jsx'
import './chapters.css'

/**
 * Nonlinear Optimisation, lesson 3 of the Optimization Problems elective
 * (AICTE: KKT conditions; gradient descent; Newton-Raphson; dual ascent and
 * decomposition; augmented Lagrangian; Bayesian optimisation).
 *
 * Follows Nocedal and Wright, Numerical Optimization (2nd ed.), Boyd and
 * Vandenberghe, Convex Optimization, Boyd et al., Distributed Optimization
 * and Statistical Learning via ADMM (2011), and Frazier, A Tutorial on
 * Bayesian Optimization (2018).
 *
 * Gradient descent and the step size were met in classical_ml_basics and
 * neural_networks; this lesson recaps them in a paragraph and goes on to
 * conditioning, line search, momentum and convergence rates, then
 * constraints.
 *
 *  - 01 minima and convexity: the second-derivative test.
 *  - 02 gradient descent and the condition number.
 *  - 03 line search and momentum.
 *  - 04 Newton-Raphson and quadratic convergence.
 *  - 05 constraints: Lagrange multipliers and the KKT conditions.
 *  - 06 duality: dual ascent and decomposition.
 *  - 07 penalty against the augmented Lagrangian.
 *  - 08 Bayesian optimisation for expensive black boxes.
 *  - 09 the chapter on one page.
 *
 * Every number comes from lib/optimisation/nonlinear.js; the chapter test
 * pins them.
 */

const FIGURES = ['landscape', 'descent', 'methods', 'newton', 'kkt', 'dual', 'augmented', 'bayes']

const RECORD = [
  { k: 'Assumes', v: <>Derivatives and matrices from <LessonLink id="matrices_and_operators" />, and gradient descent as met in <LessonLink id="classical_ml_basics" />. The earlier lessons of this course, <LessonLink id="linear_programming" /> and <LessonLink id="integer_programming" />, help with duality in part 06.</> },
  { k: 'Figures', v: '8, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Eight worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'A smooth function is convex where its Hessian has no negative eigenvalue. On a convex function every local minimum is global.', rests: 'x⁴ − 3x² bends down for |x| < 0.71 and has minima at ±1.22; Rosenbrock\'s Hessian at (0, 1) has eigenvalues −398 and 200 (Fig. 1).' },
  { claim: 'Gradient descent with step 1/L shrinks the error by 1 − 1/κ a step, so it needs about κ ln(1/ε) steps.', rests: 'On ½(x² + κy²) from (1, 1): 132 steps at κ = 10 and 1,375 at κ = 100, exactly as predicted (Fig. 2).' },
  { claim: 'Tuned momentum shrinks the error by (√κ − 1)/(√κ + 1), so it needs about √κ times fewer steps.', rests: 'κ = 100: rate 0.818 against 0.99, 95 steps against 1,375 (Fig. 3).' },
  { claim: 'Newton\'s method roughly doubles the correct digits each step near a minimum, but each step solves an n × n linear system.', rests: 'On eˣ − 2x from 0 the error falls 0.307, 0.0426, 8.95 × 10⁻⁴, 4.0 × 10⁻⁷. On Rosenbrock, 21 steps against 34,374 for gradient descent (Fig. 4).' },
  { claim: 'At a constrained minimum, −∇f is a non-negative combination of the active constraint gradients: the KKT conditions.', rests: '(1.5, 0.5) passes with μ = 1; (1, 0.5) is not stationary; (2, 0) needs μ = −2 and fails (Fig. 5).' },
  { claim: 'Dual ascent sets a price and lets each part of a separable problem solve alone. The step must stay below 2 over the dual curvature.', rests: 'Three units, b = 7: price 4, outputs 4, 2, 1. α = 0.5 settles in 8 rounds, α = 1.2 never (Fig. 6).' },
  { claim: 'A pure penalty meets the constraint only as ρ → ∞, and its Hessian grows ill-conditioned. The augmented Lagrangian meets it at a fixed ρ by updating the multiplier.', rests: 'Penalty at ρ = 1000 misses by 1.33 × 10⁻³ with condition 668; the augmented Lagrangian at ρ = 10 misses by 1.92 × 10⁻⁴ after 4 rounds (Fig. 7).' },
  { claim: 'Bayesian optimisation fits a surrogate to a few expensive evaluations and evaluates next where expected improvement is largest.', rests: 'Over 20 seeds, within 0.01 of the minimum: 20 of 20 runs at 10 evaluations, against 3 of 20 for random search; at 6 evaluations, 1 against 2 (Fig. 8).' },
]

export default function NonlinearOptimisationChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('nonlinear_optimisation', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="nonlinear_optimisation"
        title="Nonlinear Optimisation"
        lede="Linear programs have flat sides and corner answers. Most real objectives are curved: the energy of a molecule, the loss of a model, the risk of a portfolio. This lesson is about finding the lowest point of a curved function, first freely and then under constraints, and about what to do when each evaluation is so expensive that you can afford only ten."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Test a point for a minimum with the first and second derivatives, and say when a function is convex.</li>
            <li>Predict how many steps gradient descent needs from the condition number.</li>
            <li>Explain what a line search and momentum add, and when each helps.</li>
            <li>Run Newton&apos;s method and recognise quadratic convergence.</li>
            <li>Check the KKT conditions at a candidate point.</li>
            <li>Split a separable problem with dual ascent.</li>
            <li>Say why the augmented Lagrangian beats a pure penalty.</li>
            <li>Describe Bayesian optimisation and when it is worth using.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-convexity') && (
      <Part
        id="part-convexity"
        index={1}
        eyebrow="Minima and convexity"
        title="Where the slope is zero, and which way the curve bends"
        lede="A minimum has zero slope and bends up. Convexity is the property that makes every such point the lowest one."
      >
        <Split>
        <Prose>
          <p>
            We want the x that makes f(x) as small as possible. A point is a
            <b> local minimum</b> if f is no smaller anywhere close by, and the
            <b> global minimum</b> if f is no smaller anywhere at all.
          </p>
          <p>
            For a smooth function of one variable, a local minimum has
            f′(x) = 0: the slope is flat. A point with zero slope is called
            <b> stationary</b>. Stationary is not enough: a maximum is flat too.
            The second derivative f″(x) says which way the curve bends. If
            f″ &gt; 0 it bends up, like a bowl, and a stationary point there is a
            minimum. If f″ &lt; 0 it bends down, like a hill.
          </p>
          <p>
            With n variables the slope becomes the <b>gradient</b> ∇f, the
            vector of first derivatives, and the bend becomes the
            <b> Hessian</b> H, the n × n matrix of second derivatives. A
            stationary point with every eigenvalue of H positive is a minimum.
            Mixed signs make a <b>saddle</b>: downhill in one direction, uphill
            in another.
          </p>
          <p>
            A function is <b>convex</b> if the straight line between any two
            points on its graph never dips below the graph. For a smooth
            function that is the same as the Hessian having no negative
            eigenvalue anywhere. Convexity is what makes optimisation reliable:
            on a convex function every local minimum is a global one, so a
            method that walks downhill cannot get stuck in the wrong valley.
          </p>
          <p>
            Fig. 1 shows both cases. The double well x⁴ − 3x² bends down for
            |x| below 1/√2 = 0.71 and has two separate minima. The curve
            eˣ − 2x bends up everywhere (its second derivative eˣ is always
            positive), so its one stationary point, x = ln 2, is the global
            minimum.
          </p>
        </Prose>

        <Figure
          id="landscape"
          label="Curvature decides convexity"
          caption="The curve f and a point on it. The readout gives the slope f′ and the curvature f″ at the point. On the double well the shaded band is where f″ is negative: the function bends down there, so it is not convex, and walking downhill from x = 0.3 or from x = −0.3 ends in different minima. Switch to the convex curve: f″ is positive everywhere and there is one minimum."
        >
          <NlLandscape />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Classifying the stationary points of x⁴ − 3x²"
          question="Find every stationary point of f(x) = x⁴ − 3x² and say what each one is."
          steps={[
            { do: 'f′(x) = 4x³ − 6x = 2x(2x² − 3) = 0 gives x = 0 or x = ±√1.5 = ±1.22.', why: 'Stationary means zero slope.' },
            { do: 'f″(x) = 12x² − 6. At x = 0, f″ = −6.', why: 'Negative curvature: a local maximum.' },
            { do: 'At x = ±1.22, f″ = 12 × 1.5 − 6 = 12, and f = 2.25 − 4.5 = −2.25.', why: 'Positive curvature: two minima, equal in value.' },
          ]}
          answer={<p>A local maximum at 0 and two global minima at ±1.22 with f = −2.25. A method started at x = 0.3 slides into the right-hand one; started at −0.3, into the left.</p>}
        />

        <Rail>
          <Takeaway>
            A minimum has zero gradient and a Hessian with no negative
            eigenvalue. A convex function bends up everywhere, so its local
            minima are global.
          </Takeaway>

          <Trap
            claim="If the gradient is zero, you have found a minimum."
            truth="A zero gradient also marks maxima and saddles. Check the curvature: at x = 0 on x⁴ − 3x² the slope is zero but f″ = −6, a hilltop."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Rosenbrock's function (1 − x)² + 100(y − x²)² has its Hessian eigenvalues 23.6 and 1,506 at (−1.2, 1), and −398 and 200 at (0, 1). Is the function convex?"
          answer="No. A convex function needs no negative eigenvalue anywhere, and (0, 1) has one. Being curved up at one point, as at (−1.2, 1), says nothing about the whole function. Rosenbrock still has a single minimum, at (1, 1), but it is not convex."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-gradient') && (
      <Part
        id="part-gradient"
        index={2}
        eyebrow="Gradient descent"
        title="Walking downhill, and why a stretched valley is slow"
        lede="Gradient descent is reliable but slow when the function curves much more steeply one way than another. The condition number measures that."
      >
        <Split>
        <Prose>
          <p>
            You met <b>gradient descent</b> in <LessonLink id="classical_ml_basics" />:
            step against the gradient, x ← x − α ∇f(x), with a step size α. Too
            large a step overshoots and the iterates blow up. Here we ask how
            many steps it takes.
          </p>
          <p>
            Take the stretched bowl f(x, y) = ½(x² + κ y²). Its Hessian is
            diag(1, κ). The largest curvature L = κ belongs to y and the
            smallest μ = 1 to x. Their ratio κ = L/μ is the <b>condition
            number</b>. A round bowl has κ = 1; a long narrow valley has a
            large κ.
          </p>
          <p>
            The step has to suit the steep direction, or it overshoots there.
            With α = 1/L the steep y part is removed in one step, but the
            gentle x part only shrinks by a factor 1 − 1/κ each step. To shrink
            an error of 1 below ε takes about
          </p>
          <MathText value="k \;\approx\; \frac{\ln(1/\varepsilon)}{-\ln(1 - 1/\kappa)} \;\approx\; \kappa \ln(1/\varepsilon) \text{ steps.}" display />
          <p>
            For ε = 10<sup>−6</sup> that is 132 steps at κ = 10 and 1,375 at
            κ = 100. The best fixed step, 2/(L + μ), shrinks both directions by
            (κ − 1)/(κ + 1), about twice as fast, but the step count still grows
            in proportion to κ. In Fig. 2 that step zig-zags across the valley:
            it overshoots the steep direction on purpose to make progress along
            the gentle one.
          </p>
        </Prose>

        <Figure
          id="descent"
          label="Gradient descent in a stretched bowl"
          caption="Contours of ½(x² + κy²) and the iterates of gradient descent from (1, 1), the open circle marking the minimum. With step 1/L the first step drops straight to the x axis and then crawls along it. With step 2/(L + μ) the path zig-zags across the valley. Raise κ from 10 to 100: the steps needed rise about tenfold, from 132 to 1,375 with step 1/L and from 71 to 709 with the best step."
        >
          <NlDescent />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Counting steps at κ = 10"
          question="Gradient descent with step 1/L on ½(x² + 10 y²) starts at (1, 1). How many steps until the error is below 10⁻⁶?"
          steps={[
            { do: 'Step 1/L = 0.1. The y part becomes y − 0.1 × 10y = 0 after one step.', why: 'The step matches the steep curvature exactly.' },
            { do: 'The x part becomes x − 0.1x = 0.9x each step.', why: 'Shrink factor 1 − 1/κ = 0.9.' },
            { do: 'Need 0.9ᵏ < 10⁻⁶, so k > 13.82/0.1054 = 131.1.', why: 'Take logarithms: k ln 0.9 < ln 10⁻⁶.' },
          ]}
          answer={<p>132 steps, which is what the method takes. At κ = 100 the factor is 0.99 and the count is 1,375.</p>}
        />

        <Rail>
          <Takeaway>
            The condition number κ is the ratio of the largest to the
            smallest curvature. Gradient descent needs a number of steps
            proportional to κ.
          </Takeaway>

          <RealWorld title="Why scaling inputs helps">
            Training a model on features measured in very different units
            (metres and millimetres, say) makes a stretched loss surface with a
            large κ. Rescaling the features to similar ranges rounds the bowl
            and speeds up descent. It is the cheapest fix there is.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="With step 1/L, how many steps does gradient descent need at κ = 1,000 to reach 10⁻⁶?"
          answer="About κ ln(10⁶) = 1,000 × 13.8, roughly 13,800. The exact count from ln 10⁻⁶ / ln 0.999 is 13,809."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-momentum') && (
      <Part
        id="part-momentum"
        index={3}
        eyebrow="Line search and momentum"
        title="Choosing the step as you go, and keeping some speed"
        lede="Two cheap changes to gradient descent: pick each step size by testing it, and carry part of the last step forward."
      >
        <Split>
        <Prose>
          <p>
            A fixed step needs L, which you rarely know. A <b>backtracking line
            search</b> chooses the step at each iteration instead. Try α = 1. If
            f has not dropped by at least a small fraction of what the slope
            promises (the <b>Armijo condition</b>, f(x + αd) ≤ f(x) + c α ∇f·d
            with c = 10<sup>−4</sup>), halve α and try again. It costs extra
            function evaluations each step but never needs L.
          </p>
          <p>
            <b>Momentum</b> (Polyak&apos;s heavy ball) adds a fraction β of the
            previous step to the new one:
          </p>
          <MathText value="x_{k+1} = x_k - \alpha \nabla f(x_k) + \beta\,(x_k - x_{k-1})" display />
          <p>
            In a narrow valley the zig-zags across the valley point opposite
            ways on alternate steps and cancel, while the steps along the
            valley point the same way and add up. With the tuned values
            α = 4/(√L + √μ)² and β = ((√κ − 1)/(√κ + 1))², the error shrinks by
            (√κ − 1)/(√κ + 1) per step. The count now grows like √κ instead of
            κ.
          </p>
          <p>
            Fig. 3 compares four methods on three problems. On the bowl with
            κ = 100: fixed-step descent 1,375 steps, line search 620, momentum
            95, Newton 1 (part 04). On Rosenbrock&apos;s curved valley from
            (−1.2, 1): fixed step 0.001 needs 34,374 steps, line search 14,446,
            momentum (β = 0.9) 3,241, and Newton 21.
          </p>
        </Prose>

        <Figure
          id="methods"
          label="Four methods, one problem"
          caption="Steps each method needs to get within 10⁻⁶ of the minimum, on a log scale where each grid line is ten times the last. On the bowl with κ = 10 the gaps are modest. At κ = 100 momentum needs 95 steps against 1,375. On Rosenbrock the range spans more than three powers of ten, from Newton's 21 to fixed-step descent's 34,374."
        >
          <NlMethods />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Tuning momentum for κ = 100"
          question="On ½(x² + 100y²), set the heavy-ball step α and momentum β, and compare the shrink factor with plain descent."
          steps={[
            { do: 'L = 100, μ = 1, √L = 10, √μ = 1.', why: 'Read off the curvatures.' },
            { do: 'α = 4/(10 + 1)² = 4/121 = 0.0331, β = (9/11)² = 0.669.', why: 'The tuned formulas.' },
            { do: 'Shrink factor (10 − 1)/(10 + 1) = 0.818 per step, against 0.99 for step 1/L.', why: '(√κ − 1)/(√κ + 1).' },
          ]}
          answer={<p>Steps fall from 1,375 to 95. The theory predicts 69 from the rate alone; the extra steps are the start-up before the momentum builds.</p>}
        />

        <Rail>
          <Takeaway>
            A line search picks each step by testing it, so it needs no L.
            Tuned momentum cuts the step count from about κ to about √κ times
            ln(1/ε).
          </Takeaway>

          <Trap
            claim="A line search finds the best step along the line."
            truth="Backtracking accepts the first step that lowers f enough, not the lowest point on the line. It still zig-zags in a narrow valley: 620 steps at κ = 100, against 95 for momentum."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="For κ = 10,000, roughly how much fewer steps does tuned momentum need than plain gradient descent?"
          answer="Plain descent scales like κ = 10,000 and momentum like √κ = 100, so roughly 100 times fewer steps."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-newton') && (
      <Part
        id="part-newton"
        index={4}
        eyebrow="Newton-Raphson"
        title="Use the curvature, and the digits double"
        lede="Newton's method fits a parabola at the current point and jumps to its bottom. Near a minimum it converges extremely fast; each step costs more."
      >
        <Split>
        <Prose>
          <p>
            Gradient descent uses only the slope. <b>Newton&apos;s method</b>{' '}
            also uses the curvature. In one variable it fits a parabola with
            the same f, f′ and f″ at x, and jumps to that parabola&apos;s
            minimum:
          </p>
          <MathText value="x_{k+1} = x_k - \frac{f'(x_k)}{f''(x_k)}" display />
          <p>
            This is the Newton-Raphson root finder applied to f′: it follows
            the tangent of f′ down to zero. With n variables the step solves the
            linear system H d = −∇f and moves to x + d. On a quadratic the
            fitted parabola is the function itself, so one Newton step lands
            exactly on the minimum, whatever κ is.
          </p>
          <p>
            Near a minimum the error is roughly squared each step:
            e<sub>k+1</sub> ≈ C e<sub>k</sub><sup>2</sup>. This is
            <b> quadratic convergence</b>. An error of 10<sup>−3</sup> becomes
            about 10<sup>−6</sup>, then 10<sup>−12</sup>: the number of correct
            digits doubles. For g(x) = eˣ − 2x from x = 0 the errors are
            0.693, 0.307, 0.0426, 8.95 × 10<sup>−4</sup>, 4.0 × 10<sup>−7</sup>,
            8 × 10<sup>−14</sup>.
          </p>
          <p>
            The price is each step. Forming and solving an n × n system costs
            roughly n³ operations, which is fine for n = 2 and impossible for a
            model with a million parameters. Newton can also go uphill: where
            H has a negative eigenvalue the parabola has no bottom, and the
            step may head for a maximum or a saddle. Practical codes add a line
            search, as on Rosenbrock, where damped Newton takes 21 steps.
          </p>
        </Prose>

        <Figure
          id="newton"
          label="Newton-Raphson on g(x) = eˣ − 2x"
          caption="The curve is g′(x) = eˣ − 2, whose zero at ln 2 is the minimum of g. From x = 0 each step follows the tangent of g′ down to the axis. Step through: by step 2 the iterate 0.7358 is already close, and the table shows the error squaring each step, from 0.0426 to 8.95 × 10⁻⁴ to 4.0 × 10⁻⁷."
        >
          <NlNewton />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Two Newton steps by hand"
          question="Minimise g(x) = eˣ − 2x starting at x = 0. Take two Newton steps and check the convergence."
          steps={[
            { do: 'g′(x) = eˣ − 2, g″(x) = eˣ. At 0: g′ = −1, g″ = 1, so x₁ = 0 − (−1)/1 = 1.', why: 'The Newton step.' },
            { do: 'At 1: g′ = e − 2 = 0.718, g″ = e = 2.718, so x₂ = 1 − 0.264 = 0.7358.', why: 'The second step.' },
            { do: 'Errors from ln 2 = 0.6931: 0.307, then 0.0426. Ratio 0.0426/0.307² = 0.45.', why: 'Quadratic convergence: e₂ ≈ C e₁².' },
          ]}
          answer={<p>x₂ = 0.7358. The next error is 8.95 × 10⁻⁴ and 8.95 × 10⁻⁴/0.0426² = 0.49: the constant settles at g‴/(2g″) = ½.</p>}
        />

        <Rail>
          <Takeaway>
            Newton: solve H d = −∇f and step to x + d. Near a minimum the
            correct digits double each step; each step costs about n³.
          </Takeaway>

          <RealWorld title="Between gradient and Newton">
            Quasi-Newton methods such as BFGS build an estimate of the
            Hessian from successive gradients, so they need no second
            derivatives and no n³ solve, yet still converge much faster than
            gradient descent. They are the default in most scientific libraries.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Near the minimum of eˣ − 2x the next Newton error is about ½ times the square of the current one. If the error is 10⁻⁴, what is it after one more step?"
          answer="About ½ × 10⁻⁸ = 5 × 10⁻⁹. Four correct digits become about eight."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-kkt') && (
      <Part
        id="part-kkt"
        index={5}
        eyebrow="Constraints"
        title="Lagrange multipliers, then the KKT conditions"
        lede="With constraints, the minimum is where no allowed move goes downhill. The multipliers say how hard each constraint is pushing."
      >
        <Split>
        <Prose>
          <p>
            Start with an <b>equality constraint</b> h(x) = 0. At the
            constrained minimum, moving along the constraint cannot lower f, so
            ∇f has no part along it. That makes ∇f parallel to ∇h:
          </p>
          <MathText value="\nabla f(x^*) = \lambda\, \nabla h(x^*)" display />
          <p>
            The number λ is the <b>Lagrange multiplier</b>. It measures how
            much the best value would change if the constraint were relaxed by
            a little. For min x² + y² with x + y = 1: (2x, 2y) = λ(1, 1) gives
            x = y = ½, λ = 1 and f = ½.
          </p>
          <p>
            <b>Inequality constraints</b> gᵢ(x) ≤ 0 are either <b>active</b>
            (gᵢ = 0, the point is on that edge) or inactive (gᵢ &lt; 0). The
            <b> Karush-Kuhn-Tucker (KKT) conditions</b> say a point is a
            candidate minimum when
          </p>
          <ul>
            <li>it is feasible: every gᵢ ≤ 0;</li>
            <li>it is stationary: ∇f + Σ μᵢ ∇gᵢ = 0;</li>
            <li>every multiplier μᵢ ≥ 0;</li>
            <li>μᵢ gᵢ = 0: an inactive constraint has μᵢ = 0 (complementary slackness).</li>
          </ul>
          <p>
            The sign condition is the new part. A negative μ would mean that
            stepping off that constraint, into the allowed region, lowers f. For
            convex problems the KKT conditions are also sufficient: a point that
            passes them is the global minimum.
          </p>
        </Prose>

        <Figure
          id="kkt"
          label="Checking the KKT conditions at three points"
          caption="Minimise (x − 2)² + (y − 1)² over the shaded triangle x + y ≤ 2, x ≥ 0, y ≥ 0. The circles are contours around (2, 1), which lies outside. The arrow at the candidate is −∇f. At (1.5, 0.5) it points straight out through the edge x + y = 2, and μ = 1: KKT holds. At (1, 0.5) no constraint is active and −∇f points to an allowed downhill direction, so the point is not stationary. At the corner (2, 0) stationarity needs μ = −2 for y ≥ 0: moving up off that edge lowers f, so it fails."
        >
          <NlKkt />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="KKT at (1.5, 0.5)"
          question="Check the KKT conditions for min (x − 2)² + (y − 1)² with x + y ≤ 2, x ≥ 0, y ≥ 0 at the point (1.5, 0.5)."
          steps={[
            { do: 'Constraints: 1.5 + 0.5 − 2 = 0 (active), −1.5 ≤ 0 and −0.5 ≤ 0 (inactive).', why: 'Feasible, with one active constraint.' },
            { do: '∇f = (2(1.5 − 2), 2(0.5 − 1)) = (−1, −1). The active gradient is (1, 1).', why: 'Stationarity: (−1, −1) + μ(1, 1) = 0.' },
            { do: 'μ = 1 ≥ 0 for the active constraint, and μ = 0 for the two inactive ones.', why: 'Sign condition and complementary slackness both hold.' },
          ]}
          answer={<p>All four conditions hold and the problem is convex, so (1.5, 0.5) is the minimum, with f = 0.5. Relaxing x + y ≤ 2 to x + y ≤ 2.01 would lower f by about μ × 0.01 = 0.01.</p>}
        />

        <Rail>
          <Takeaway>
            KKT: feasible, stationary with ∇f + Σ μᵢ ∇gᵢ = 0, every μᵢ ≥ 0, and
            μᵢ = 0 for inactive constraints. A negative multiplier means the
            point is not a minimum.
          </Takeaway>

          <Trap
            claim="If ∇f + Σ μᵢ ∇gᵢ = 0 can be solved, the point is optimal."
            truth="Only if every μᵢ is non-negative. At the corner (2, 0) the equation solves with μ = −2, and the corner is not optimal: f is 1 there and 0.5 at (1.5, 0.5)."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="If the constraint were x + y ≤ 4 instead of 2, where would the minimum be, and what would its multiplier be?"
          answer="The unconstrained minimum (2, 1) has x + y = 3 ≤ 4, so it is feasible. The constraint is inactive, its multiplier is 0, and the minimum is (2, 1) with f = 0."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-duality') && (
      <Part
        id="part-duality"
        index={6}
        eyebrow="Duality"
        title="Set a price, and let each part solve alone"
        lede="The multiplier of a shared constraint acts as a price. Adjusting the price until supply meets demand solves a large problem as many small ones."
      >
        <Split>
        <Prose>
          <p>
            In <LessonLink id="linear_programming" /> every linear program had
            a dual whose variables were prices for the constraints. The same
            idea works for nonlinear problems. Put the constraint into the
            objective with a multiplier y, minimise over x, and you get the
            <b> dual function</b> d(y). For a convex problem the largest value
            of d(y) equals the smallest value of the original problem.
          </p>
          <p>
            <b>Dual ascent</b> climbs d(y). Example: three units produce
            amounts x₁, x₂, x₃ at costs ½aᵢxᵢ² with a = (1, 2, 4), and together
            they must make b = 7. Read y as a price paid per unit of output.
            Given y, unit i maximises its profit y xᵢ − ½aᵢxᵢ² on its own and
            chooses xᵢ = y/aᵢ. The coordinator raises the price while the units
            make too little:
          </p>
          <MathText value="y \leftarrow y + \alpha \Big(b - \sum_i x_i\Big)" display />
          <p>
            This is <b>decomposition</b>: each unit solves only its own small
            problem, and only the total output travels back. At y = 4 the
            outputs are 4, 2 and 1, which make 7. The dual function here curves
            by Σ 1/aᵢ = 1.75, so the step must stay below 2/1.75 = 1.14 or the
            price overshoots further each round.
          </p>
          <p>
            Dual ascent needs each part&apos;s minimum to exist and be unique,
            which fails for linear costs. The augmented Lagrangian in part 07
            fixes that, and its split form, ADMM, is widely used to fit large
            models across many machines.
          </p>
        </Prose>

        <Figure
          id="dual"
          label="Dual ascent sets a price"
          caption="The price y after each round, starting at 0; the dashed line is the right price, 4. With α = 0.5 the price goes 3.5, 3.94, 3.99 and agrees to within 10⁻⁶ after 8 rounds. With α = 0.25 it creeps up and takes 28. With α = 1 it overshoots to 7 and swings for 55 rounds. With α = 1.2, past the limit 1.14, every swing is larger and the price never settles."
        >
          <NlDual />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The right price"
          question="Three units with costs ½aᵢxᵢ², a = (1, 2, 4), must make 7 together. Find the price, the outputs and the total cost."
          steps={[
            { do: 'At price y each unit makes xᵢ = y/aᵢ: y, y/2, y/4.', why: 'Each unit solves its own problem.' },
            { do: 'y(1 + ½ + ¼) = 1.75y = 7, so y = 4.', why: 'Supply must meet the demand of 7.' },
            { do: 'Outputs 4, 2, 1. Cost ½(1·16 + 2·4 + 4·1) = 14.', why: 'Add up the three costs.' },
          ]}
          answer={<p>Price 4, outputs (4, 2, 1), cost 14. The cheapest unit makes the most, and every unit ends with the same marginal cost aᵢxᵢ = 4, equal to the price.</p>}
        />

        <Rail>
          <Takeaway>
            A multiplier is a price for a constraint. Dual ascent updates the
            price by the shortfall, and a separable problem splits into one
            small problem per part.
          </Takeaway>

          <RealWorld title="Prices in practice">
            Electricity markets clear in a similar way: each generator offers
            output at a price, and the market price moves until supply meets
            demand. Distributed training splits a model fit across machines
            with the same price-and-respond pattern.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="If the demand rose from 7 to 14, what would the price and outputs be?"
          answer="1.75y = 14 gives y = 8, and outputs 8, 4 and 2. The price doubles with the demand, because every cost here is a quadratic."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-augmented') && (
      <Part
        id="part-augmented"
        index={7}
        eyebrow="Augmented Lagrangian"
        title="A moderate penalty plus a learned multiplier"
        lede="Punishing constraint violation works, but only with huge penalties that make the problem hard to solve. Adding the multiplier back fixes that."
      >
        <Split>
        <Prose>
          <p>
            A simple way to handle h(x) = 0 is a <b>quadratic penalty</b>:{' '}
            minimise f(x) + (ρ/2) h(x)² with no constraint. Larger ρ forces the
            answer closer to h = 0. Take min x² + 2y² with x + y = 1, whose
            answer is (2/3, 1/3) with λ = 4/3. The penalty solution misses the
            constraint by 0.571 at ρ = 1, 0.118 at ρ = 10, 0.0132 at ρ = 100 and
            0.00133 at ρ = 1,000. The miss falls only like 1/ρ.
          </p>
          <p>
            Large ρ also ruins the problem the inner solver faces. The
            condition number of its Hessian is 2.1 at ρ = 1 but 668 at
            ρ = 1,000, and part 02 showed what a large κ does to gradient
            descent.
          </p>
          <p>
            The <b>augmented Lagrangian</b> (the method of multipliers) adds a
            multiplier estimate λ:
          </p>
          <MathText value="\min_x \; f(x) - \lambda\, h(x) + \tfrac{\rho}{2}\, h(x)^2, \qquad \text{then} \qquad \lambda \leftarrow \lambda - \rho\, h(x)" display />
          <p>
            Each round solves an unconstrained problem at a fixed, moderate ρ,
            then corrects λ using the violation it sees. The multiplier
            converges to the true λ = 4/3, and with it the violation goes to
            zero without ρ growing. At ρ = 10 the first round equals the
            penalty answer (miss 0.118), and each round then cuts the miss by
            a factor of about 8.5: 0.0138, 0.00163, 1.92 × 10<sup>−4</sup>.
          </p>
        </Prose>

        <Figure
          id="augmented"
          label="Penalty against augmented Lagrangian"
          caption="Grey bars: how far the pure penalty answer misses x + y = 1 at ρ = 1, 10, 100 and 1,000, log scale. Coloured bars: the augmented Lagrangian at a fixed ρ, round by round. At ρ = 10 round 4 already misses by less than the penalty at ρ = 1,000, while its inner problem has condition number 7.8 instead of 668. Try ρ = 1: progress per round is slower, but the miss still falls every round."
        >
          <NlAugmented />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="One round at ρ = 10"
          question="Minimise x² + 2y² − λ(x + y − 1) + 5(x + y − 1)² with λ = 0, then update λ."
          steps={[
            { do: 'Setting the gradient to zero: 12x + 10y = 10 and 10x + 14y = 10.', why: 'With λ = 0 this is the penalty problem at ρ = 10.' },
            { do: 'Solve: x = 40/68 = 0.5882, y = 20/68 = 0.2941.', why: 'A 2 × 2 linear system.' },
            { do: 'Violation h = 0.8824 − 1 = −0.1176, so λ ← 0 − 10 × (−0.1176) = 1.176.', why: 'The multiplier update.' },
          ]}
          answer={<p>After one round λ = 1.176, already near the true 4/3. Round 2 gives a miss of 0.0138 and λ = 1.315; by round 6 the miss is 2.65 × 10⁻⁶.</p>}
        />

        <Rail>
          <Takeaway>
            Pure penalties need ρ → ∞ and make the inner problem
            ill-conditioned. The augmented Lagrangian keeps ρ moderate and
            learns the multiplier: λ ← λ − ρ h.
          </Takeaway>

          <Trap
            claim="A bigger penalty is always safer."
            truth="It meets the constraint better but makes each inner solve harder: condition number 668 at ρ = 1,000. The augmented Lagrangian gets ten times closer at ρ = 10."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Why does the augmented Lagrangian's first round at ρ = 10 give exactly the penalty answer at ρ = 10?"
          answer="It starts with λ = 0, and with λ = 0 its objective is f + (ρ/2) h², the penalty function. The rounds that follow differ because λ is updated."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-bayes') && (
      <Part
        id="part-bayes"
        index={8}
        eyebrow="Bayesian optimisation"
        title="When each evaluation is expensive"
        lede="If one evaluation takes an hour and there is no gradient, every evaluation must be chosen carefully. A statistical model of the unknown function does the choosing."
      >
        <Split>
        <Prose>
          <p>
            Every method so far assumed f is cheap and has a gradient. Some
            functions are neither: a lab experiment, a long simulation, the
            accuracy of a model trained with given settings. Such a function is
            a <b>black box</b>, and the budget may be ten evaluations.
          </p>
          <p>
            <b>Bayesian optimisation</b> keeps a <b>surrogate</b>: a statistical
            model that gives, at every x, a best guess for f and how uncertain
            that guess is. The usual surrogate is a <b>Gaussian process</b>,{' '}
            which assumes nearby points have similar values. It passes through
            the points already measured, and its uncertainty grows with
            distance from them.
          </p>
          <p>
            An <b>acquisition function</b> then decides where to evaluate next.
            <b> Expected improvement</b> asks: by how much do we expect to beat
            the best value so far at this x? With mean m, standard deviation s
            and best value f<sub>best</sub>, and z = (f<sub>best</sub> − m)/s,
          </p>
          <MathText value="\mathrm{EI} = (f_{\text{best}} - m)\,\Phi(z) + s\,\varphi(z)" display />
          <p>
            where Φ and φ are the standard normal distribution and density. The
            first term rewards a low mean (exploitation), the second a large
            uncertainty (exploration). Fig. 8 runs it on a test function with
            three valleys whose deepest point is −0.779 at x = 1.83. With 10
            evaluations it gets within 0.01 of that on all 20 seeds tried;
            random search with the same 10 evaluations does so on 3. With only
            6 evaluations it manages 1 of 20, against 2 for random search: the
            surrogate needs a few points before its advice is any good.
          </p>
        </Prose>

        <Figure
          id="bayes"
          label="Bayesian optimisation, one evaluation at a time"
          caption="Top: the hidden function (dashed, never seen by the method), the evaluations so far (dots), the surrogate mean (solid) and a band two standard deviations wide. Bottom: expected improvement; the dashed line marks the next evaluation, where it peaks. With seed 2, the first evaluations go to gaps and both ends of the range, where the band is widest. By evaluation 10 the best value is −0.776, against −0.779 for the true minimum."
        >
          <NlBayes />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Exploration against exploitation"
          question="The best value so far is −0.7. Point A has surrogate mean −0.5 and standard deviation 0.3. Point B has mean −0.6 and standard deviation 0.05. Which has the larger expected improvement (ξ = 0.01)?"
          steps={[
            { do: 'A: improvement needed −0.7 − (−0.5) − 0.01 = −0.21, z = −0.70.', why: 'Its mean is worse than the best.' },
            { do: 'EI(A) = −0.21 × 0.242 + 0.3 × 0.312 = 0.0429.', why: 'Φ(−0.7) = 0.242, φ(−0.7) = 0.312.' },
            { do: 'B: z = −0.11/0.05 = −2.2, EI(B) = 0.00024.', why: 'Its mean is closer, but it is too certain to beat the best.' },
          ]}
          answer={<p>A wins by a factor of about 180: its large uncertainty gives a real chance of a big improvement. Expected improvement explores where the surrogate does not know enough.</p>}
        />

        <Rail>
          <Takeaway>
            Bayesian optimisation fits a surrogate with uncertainty to the
            evaluations so far, and evaluates next where expected improvement
            is largest. It pays off when evaluations are few and expensive.
          </Takeaway>

          <RealWorld title="Tuning quantum circuits">
            Variational algorithms such as <LessonLink id="vqe" /> tune circuit
            angles by measuring energies, and every estimate costs thousands of
            shots on hardware. Bayesian optimisation is one of the optimisers
            used for small numbers of angles; with many angles, gradient
            methods take over (see <LessonLink id="variational_quantum_algorithms" />).
            The surrogate&apos;s cost grows with the cube of the number of
            evaluations, and it struggles beyond about twenty variables.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Why does the method sometimes evaluate at the very ends of the range early on, even though those values turn out poor?"
          answer="Far from every measured point the surrogate's uncertainty is largest, so expected improvement is large there even if the mean is unremarkable. Once those gaps are measured, the uncertainty there shrinks and the method turns to the promising valley."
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
        lede="Eight claims, each next to the number or figure that supports it."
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
            Match the method to the problem: gradient steps for cheap,
            high-dimensional functions, Newton when the dimension is small,
            multipliers and KKT for constraints, prices for problems that
            split, and a surrogate when every evaluation is precious.
          </Takeaway>

          <SelfCheck
            question="You must tune 4 settings of an experiment that takes a day per run, with no gradient. Which method from this chapter fits?"
            answer="Bayesian optimisation: few variables, no gradient, and very expensive evaluations. Gradient and Newton methods would need far more evaluations, and finite-difference gradients would cost extra runs each step."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below has three benches: descent methods on a bowl and on Rosenbrock&apos;s valley, a constraint bench with KKT checks and the penalty against the augmented Lagrangian, and a Bayesian optimisation bench against random search. Next in the course is <LessonLink id="optimisation_applications" />, which puts these methods to work on portfolios, routes and capacity plans, and tests quantum solvers against them.</>}
        settled={[
          'Classify stationary points with the Hessian, and recognise convexity.',
          'Predict gradient-descent step counts from κ.',
          'Explain line search and momentum.',
          'Run Newton\'s method and spot quadratic convergence.',
          'Check the KKT conditions and read a multiplier.',
          'Solve a separable problem by dual ascent.',
          'Choose the augmented Lagrangian over a pure penalty.',
          'Say when Bayesian optimisation is worth it.',
        ]}
        deferred={[
          {
            k: 'Learning-rate schedules and stochastic gradients',
            v: <>Training with noisy mini-batch gradients, and Adam, are in <LessonLink id="neural_networks" />.</>,
          },
          {
            k: 'Optimising quantum circuits',
            v: <>The parameter-shift gradient and barren plateaus are in <LessonLink id="variational_quantum_algorithms" />.</>,
          },
          {
            k: 'Further reading',
            v: 'J. Nocedal and S. J. Wright, Numerical Optimization, 2nd ed., Springer (2006): line search methods, Newton and quasi-Newton methods, the theory of constrained optimisation (KKT), and penalty and augmented Lagrangian methods. S. Boyd and L. Vandenberghe, Convex Optimization, Cambridge University Press (2004): convex functions, duality, and unconstrained minimisation. S. Boyd, N. Parikh, E. Chu, B. Peleato and J. Eckstein, Distributed Optimization and Statistical Learning via the Alternating Direction Method of Multipliers, Foundations and Trends in Machine Learning (2011): dual ascent, dual decomposition and the method of multipliers. B. T. Polyak, Some methods of speeding up the convergence of iteration methods (1964). P. I. Frazier, A Tutorial on Bayesian Optimization, arXiv:1807.02811 (2018).',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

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
import OaSpaces from './figures/OaSpaces.jsx'
import OaFrontier from './figures/OaFrontier.jsx'
import OaPenalty from './figures/OaPenalty.jsx'
import OaTour from './figures/OaTour.jsx'
import OaCapacity from './figures/OaCapacity.jsx'
import OaTspPenalty from './figures/OaTspPenalty.jsx'
import OaSolvers from './figures/OaSolvers.jsx'
import './chapters.css'

/**
 * Optimisation in Practice, the last lesson of the Optimization Problems
 * elective (AICTE: "Applications: portfolio optimisation, TSP, capacity
 * planning").
 *
 * Follows Markowitz (1952); Cornuéjols and Tütüncü, Optimization Methods in
 * Finance; Applegate, Bixby, Chvátal and Cook, The Traveling Salesman Problem
 * (2006); Lucas, "Ising formulations of many NP problems" (2014); Farhi,
 * Goldstone and Gutmann (2014); and Glover, Kochenberger and Du's QUBO
 * tutorial (2019).
 *
 * Builds on linear_programming, integer_programming and nonlinear_optimisation
 * for the methods, and on qaoa and adiabatic_computing for the quantum
 * solvers, which it uses rather than re-teaches. The binary portfolio, its
 * QUBO and every QAOA number come from lib/quantum/portfolio.js, the module
 * the portfolio-optimization-quantum-finance capstone uses.
 *
 *  - 01 the modelling loop, and how big each search space is.
 *  - 02 Markowitz mean-variance: the KKT system and the efficient frontier.
 *  - 03 hold exactly two: the cardinality penalty and its threshold.
 *  - 04 the travelling salesman: exact, 2-opt, and real solvers.
 *  - 05 capacity planning as a mixed-integer model.
 *  - 06 QUBO and Ising, and what the penalty weight does to a solver.
 *  - 07 QAOA and annealing beside the classical answer; fair benchmarks.
 *  - 08 the chapter on one page.
 *
 * Every number comes from lib/optimisation/applications.js; the chapter test
 * pins them.
 */

const FIGURES = ['spaces', 'frontier', 'penalty', 'tour', 'capacity', 'tsp-penalty', 'solvers']

const RECORD = [
  { k: 'Assumes', v: <>The methods of <LessonLink id="linear_programming" />, <LessonLink id="integer_programming" /> and <LessonLink id="nonlinear_optimisation" />, and the quantum solvers of <LessonLink id="qaoa" /> and <LessonLink id="adiabatic_computing" />.</> },
  { k: 'Figures', v: '7, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'Solving a real problem is a loop: state the problem, write a model, run a solver, check the answer against the problem.', rests: 'The toys here have 10 to 1,701 candidates and can be checked one by one; 20 cities already have 6.1 × 10¹⁶ tours (Fig. 1).' },
  { claim: 'Mean-variance with a budget is a quadratic program, solved exactly by one linear system: its KKT conditions.', rests: 'At q = 5 the four weights are 0.222, 0.177, 0.220, 0.381: return 6.50%, risk 6.21%. The least-risk portfolio earns 4.33% at 4.10% (Fig. 2).' },
  { claim: 'Holding exactly B assets makes the problem binary. A penalty λ(Σx − B)² enforces the budget only if λ is large enough.', rests: 'At λ = 0.01 the lowest basket holds three assets. The threshold is 0.0243 (Fig. 3).' },
  { claim: 'The travelling salesman is hard in general, but small and even large instances are routinely solved: exactly by search, well by local moves.', rests: '5 cities: 12 tours, shortest 13.48. 2-opt reached it from 20 of 20 random starts (Fig. 4).' },
  { claim: 'Capacity planning mixes yes or no choices with costs. The cheapest plan changes with the fixed costs.', rests: 'North and South for 82.20 at scale 1; Centre alone above a scale of about 1.66 (Fig. 5).' },
  { claim: 'QUBO and Ising are one language for quantum solvers. Every constraint becomes a penalty, and its weight decides what a solver returns.', rests: 'TSP QUBO, 5 cities, 25 variables: A = 0.5 gives 0 valid tours in 40 runs; A = 4 gives 40 valid but only 2 shortest (Fig. 6).' },
  { claim: 'On these instances QAOA and annealing do not beat the classical answer, and the approximation ratio can hide that.', rests: 'At λ = 0.1 the chance of the optimum is 0.028 for QAOA X at p = 1 against 0.100 for a random valid basket; brute force checks all 10 (Fig. 7).' },
]

export default function OptimisationApplicationsChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('optimisation_applications', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="optimisation_applications"
        title="Optimisation in Practice"
        lede="Three problems that companies solve every day: choosing a portfolio, routing a vehicle through every stop, and deciding where to build. Each is modelled, solved exactly at a size small enough to check, and then written as a QUBO, the input a quantum optimiser takes. The quantum solvers are then run on the same instance as the classical ones, and the comparison is reported as it comes out."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Go from a problem to a model, and check a solver&apos;s answer against the problem.</li>
            <li>Solve a mean-variance portfolio with a budget from its KKT system.</li>
            <li>Write a cardinality limit as a penalty and find the smallest weight that works.</li>
            <li>Solve a small travelling salesman instance exactly and with 2-opt.</li>
            <li>Model capacity planning with yes or no decisions and capacities.</li>
            <li>Turn a QUBO into an Ising energy and say what the penalty weight does to a solver.</li>
            <li>Compare a quantum solver with a classical baseline fairly.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-loop') && (
      <Part
        id="part-loop"
        index={1}
        eyebrow="The modelling loop"
        title="A problem, a model, a solver, a check"
        lede="Optimisation in practice is mostly modelling. The solver is one step of four."
      >
        <Split>
        <Prose>
          <p>
            An <b>optimisation problem</b> asks for the best choice among many.
            It has three parts: the <b>decision variables</b> (what you choose),
            the <b>objective</b> (the number to make as small or as large as
            possible) and the <b>constraints</b> (the rules every choice must
            obey).
          </p>
          <p>
            Practice runs in a loop. First state the problem in words. Then
            write a <b>model</b>: variables, objective and constraints in
            symbols. Then run a <b>solver</b>, an algorithm that searches for
            the best choice the model allows. Last, <b>check</b> the answer
            against the original problem. If it is wrong, the model usually
            is, and the loop starts again.
          </p>
          <p>
            Each model belongs to a class taught earlier in this elective. A
            linear objective with linear constraints is a linear program (<LessonLink id="linear_programming" />).
            Whole-number or yes or no variables make an integer program (<LessonLink id="integer_programming" />).
            A curved objective makes a nonlinear program (<LessonLink id="nonlinear_optimisation" />).
            The class decides which solvers work.
          </p>
          <p>
            Fig. 1 counts the candidates in each problem of this chapter. The
            toy instances are small enough to check every candidate, so every
            solver can be judged against the true optimum. Real instances are
            not. Twenty cities already have 6.1 × 10¹⁶ different tours.
          </p>
        </Prose>

        <Figure
          id="spaces"
          label="How many candidates each problem has"
          caption="Each bar is the number of candidates on a log scale. Baskets of two from five assets: 10. Tours of five and six cities: 12 and 60. Capacity plans for three sites and five customers: 1,701. Tours of twenty cities: about 6.1 × 10¹⁶, grey because no one could check them all. The toys can be solved by listing every candidate, which is what makes them good tests for other solvers."
        >
          <OaSpaces />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Counting tours"
          question="A salesman must visit n cities once each and return home. How many different tours are there for 5, 6 and 20 cities?"
          steps={[
            { do: 'Fix the starting city. The others can follow in (n − 1)! orders.', why: 'A loop has no first city, so starting anywhere gives the same tour.' },
            { do: 'Each tour can be travelled in two directions, so divide by 2: (n − 1)!/2.', why: 'Forwards and backwards cover the same roads.' },
            { do: '5 cities: 4!/2 = 12. 6 cities: 5!/2 = 60. 20 cities: 19!/2 ≈ 6.1 × 10¹⁶.', why: 'The factorial grows faster than any power of n.' },
          ]}
          answer={<p>12, 60 and about 6.1 × 10¹⁶. At a billion tours a second, the last would take about two years to list.</p>}
        />

        <Rail>
          <Takeaway>
            Model first: variables, objective, constraints. Then solve, then
            check against the problem. Small instances let you check every
            solver against the true optimum.
          </Takeaway>
          <Trap
            claim="A better solver is the first thing to reach for."
            truth="Most failures are model failures: a missing constraint, a wrong cost, a penalty too weak to hold. The check step catches them. A faster solver only finds the wrong answer sooner."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Why does fixing the starting city not lose any tours?"
          answer="A tour is a loop. Every loop passes through city 0, so each one can be written starting there. Fixing it removes the n copies of the same loop that differ only in where you start."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-markowitz') && (
      <Part
        id="part-markowitz"
        index={2}
        eyebrow="Mean-variance"
        title="A portfolio with a budget, solved in one linear system"
        lede="Markowitz turned choosing investments into a quadratic program: high expected return, low variance, all the money invested."
      >
        <Split>
        <Prose>
          <p>
            Four assets: TECH, BANK, GOLD and BOND, with expected yearly
            returns μ of 12%, 9%, 5% and 3%. Their returns move together in a
            way measured by the <b>covariance matrix</b> Σ. A <b>portfolio</b>{' '}
            is a list of weights w, the fraction of the money in each asset,
            and the <b>budget</b> says the weights add to 1.
          </p>
          <p>
            The portfolio&apos;s expected return is μᵀw. Its <b>risk</b> is the
            standard deviation of its return, the square root of the variance
            wᵀΣw. Markowitz (1952) proposed choosing w to balance the two:
          </p>
          <MathText value="\min_w \; q\, w^\top \Sigma w - \mu^\top w \quad \text{subject to} \quad w_1 + w_2 + w_3 + w_4 = 1" display />
          <p>
            Here q is the <b>risk aversion</b>: a large q cares mostly about
            variance, a small q mostly about return. The objective is
            quadratic and the constraint linear, so the KKT conditions from <LessonLink id="nonlinear_optimisation" /> are
            exactly a linear system. With one multiplier ν for the budget:
          </p>
          <MathText value="2q\,\Sigma w - \mu + \nu \mathbf{1} = 0, \qquad \mathbf{1}^\top w = 1" display />
          <p>
            That is five equations in five unknowns, the four weights and ν.
            Solving them for every q traces the <b>efficient frontier</b>{' '}
            (Fig. 2): the least risk available at each return. No portfolio
            lies to its left.
          </p>
          <p>
            The model allows negative weights, which mean <b>short
            selling</b>: borrowing an asset to sell it now. At q = 1 the
            answer holds −1.173 in BOND. If short selling is not allowed,
            add the constraints w ≥ 0, and the problem becomes a quadratic
            program with inequalities, solved by the same KKT conditions
            with complementary slackness.
          </p>
        </Prose>

        <Figure
          id="frontier"
          label="The efficient frontier of four assets"
          caption="Risk across, return up. The accent curve is the least risk at each return; the dashed part below the grey dot is the inefficient half, which no one should hold. Open circles are the assets held alone. Choose the risk aversion q: the filled point is the Markowitz portfolio from the KKT system, and it always lies on the curve. As q rises it slides down towards the least-risk portfolio, 4.33% at 4.10%."
        >
          <OaFrontier />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The portfolio at q = 5"
          question="Solve the KKT system at q = 5. Check the budget and read the return and risk."
          steps={[
            { do: 'Solve the five equations: w = (0.222, 0.177, 0.220, 0.381).', why: 'One linear solve gives the four weights and ν together.' },
            { do: 'Budget: 0.222 + 0.177 + 0.220 + 0.381 = 1.000.', why: 'The last equation forces it.' },
            { do: 'Return μᵀw = 6.50%. Risk √(wᵀΣw) = 6.21%.', why: 'Substitute the weights.' },
            { do: 'At q = 1: BOND weight −1.173, return 15.20%, risk 23.67%.', why: 'Low risk aversion borrows the safe asset to buy more of the others.' },
          ]}
          answer={<p>At q = 5 the money splits about 22%, 18%, 22% and 38%, for 6.50% expected return at 6.21% risk. Lower q buys return with risk, and at q = 1 the model shorts BOND.</p>}
        />

        <Rail>
          <Takeaway>
            Mean-variance with a budget is a quadratic program. Its KKT
            conditions are one linear system, so it is solved exactly and
            fast. Sweeping q traces the efficient frontier.
          </Takeaway>
          <RealWorld title="Where the numbers come from">
            Expected returns and covariances are estimated from history, and
            the estimates are noisy. Optimised portfolios amplify that noise,
            which is why practitioners add limits and shrink the estimates.
            The optimisation is exact; the inputs are not.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Without solving anything, which way does the BOND weight move as q rises from 1 to 10?"
          answer="Up. A larger q weighs variance more, and BOND has the lowest volatility (5%) and hedges the others. The weight goes from −1.173 at q = 1 to 0.575 at q = 10."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-cardinality') && (
      <Part
        id="part-cardinality"
        index={3}
        eyebrow="Cardinality"
        title="Hold exactly two assets"
        lede="A limit on how many assets you hold turns the portfolio into a binary problem, and a penalty is one way to write the limit."
      >
        <Split>
        <Prose>
          <p>
            Managing many small positions costs money, so a fund may hold
            exactly B assets. Now each asset is in or out: a <b>binary
            variable</b> x<sub>i</sub> that is 1 if asset i is held. Five
            assets give 2⁵ = 32 baskets, of which 10 hold exactly two.
          </p>
          <p>
            The capstone project writes the cost of basket x as
          </p>
          <MathText value="E(x) = q\, x^\top \Sigma x - \mu^\top x + \lambda \Big(\sum_i x_i - B\Big)^2" display />
          <p>
            The last term is a <b>penalty</b>. It is zero for a basket of
            the right size and positive otherwise, so a large enough λ makes
            every wrong-size basket cost more than the best right-size one.
            This turns a constrained problem into an unconstrained one, which
            is the form quantum solvers take.
          </p>
          <p>
            &quot;Large enough&quot; is a real number, not a figure of speech.
            With q = 2.5 and B = 2, the best right-size basket is BANK + BOND
            at −0.0650. Without a penalty, TECH + GOLD + BOND would score
            −0.0892, because it holds three assets. Its penalty is λ(3 − 2)²
            = λ, so the budget holds only once λ is above about 0.0243
            (Fig. 3).
          </p>
          <p>
            At this size, checking all 10 valid baskets is instant, and so is
            a greedy rule that adds the asset that improves the score most,
            one at a time. Both find BANK + BOND.
          </p>
        </Prose>

        <Figure
          id="penalty"
          label="The lowest baskets at a chosen penalty"
          caption="Each bar is one basket's energy E(x), lowest at the top. Accent bars hold exactly two assets; grey bars break the budget. At λ = 0.01 the lowest is TECH + GOLD + BOND, three assets, so the QUBO's own answer is a basket you may not hold. Choose λ = 0.03 or more: BANK + BOND moves to the top and the three-asset baskets sink."
        >
          <OaPenalty />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The smallest penalty that works"
          question="With q = 2.5 and B = 2, BANK + BOND scores −0.0650 and TECH + GOLD + BOND scores −0.0892 without a penalty. Find the penalty at which the three-asset basket stops winning."
          steps={[
            { do: 'With penalty, TECH + GOLD + BOND scores −0.0892 + λ(3 − 2)² = −0.0892 + λ.', why: 'One asset over the budget costs λ.' },
            { do: 'It loses once −0.0892 + λ > −0.0650, that is λ > 0.02425.', why: 'Compare with the best valid basket.' },
            { do: 'No other wrong-size basket needs more: the search over all of them gives the same 0.02425.', why: 'The module bisects on λ until the lowest basket is valid.' },
          ]}
          answer={<p>Any λ above about 0.0243 works for this market. Far above it, the penalty dwarfs the returns and risks, which causes its own trouble for solvers (part 06).</p>}
        />

        <Rail>
          <Takeaway>
            A cardinality limit makes the problem binary. A penalty
            λ(Σx − B)² enforces it only above a threshold, here 0.0243;
            below it the QUBO&apos;s best answer breaks the budget.
          </Takeaway>
          <Trap
            claim="Any positive penalty enforces the constraint."
            truth="A penalty only trades against the objective. At λ = 0.01 holding a third asset gains more than the penalty costs, so the lowest-energy basket is invalid. Always check the answer against the constraint."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="If you double every expected return, does the smallest working penalty go up, down, or stay?"
          answer="Up. The three-asset basket's advantage comes from its higher return, so doubling returns roughly doubles how much it gains, and the penalty must grow to cancel that gain."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-tsp') && (
      <Part
        id="part-tsp"
        index={4}
        eyebrow="The travelling salesman"
        title="Visit every city once, as briefly as possible"
        lede="A famous hard problem that is, in practice, solved every day."
      >
        <Split>
        <Prose>
          <p>
            The <b>travelling salesman problem</b> (TSP): given the distance
            between every pair of cities, find the shortest tour that visits
            each city once and returns to the start. Delivery routes, drilling
            holes in circuit boards and scheduling telescope observations all
            reduce to it.
          </p>
          <p>
            It is <b>NP-hard</b>: no known algorithm solves every instance in
            time that grows only as a power of the number of cities. That is a
            statement about the worst case as the size grows. It does not mean
            a given instance is hard to solve.
          </p>
          <p>
            Small instances are solved <b>exactly</b> by listing every tour.
            Five cities (Fig. 4) have 12; the shortest is 13.48 and the
            longest 17.94. Larger ones use <b>heuristics</b>: rules that find
            good tours fast without a guarantee. The classic is <b>2-opt</b>:{' '}
            remove two roads and reconnect the tour the other way round
            whenever that makes it shorter, and repeat until no such move
            helps.
          </p>
          <p>
            From 20 random starting tours, 2-opt reached the shortest tour in
            20 of 20 for these five cities. For seed 2 it reached it in 11,
            and otherwise stopped at 23.90 against 23.58: a <b>local
            optimum</b>, a tour no single 2-opt move can improve.
          </p>
        </Prose>

        <Figure
          id="tour"
          label="A small instance and its shortest tour"
          caption="Cities in a 10 × 10 square, placed by a seeded generator. The accent loop is the shortest tour, found by checking all of them. The readout gives the longest tour, the number of distinct tours and how many of 20 random starts 2-opt carried to the optimum. Choose 6 cities: 60 tours. Choose seed 2: 2-opt reaches the optimum from only 11 of 20 starts."
        >
          <OaTour />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="One 2-opt move"
          question="A tour uses the roads a to b and c to d. Removing them and adding a to c and b to d reverses the stretch between them. When is the move worth making?"
          steps={[
            { do: 'Change in length: d(a, c) + d(b, d) − d(a, b) − d(c, d).', why: 'Two roads leave, two arrive; the reversed stretch keeps its length.' },
            { do: 'Make the move when the change is negative.', why: 'The tour gets shorter.' },
            { do: 'Stop when no pair of roads gives a negative change.', why: 'That tour is a 2-opt local optimum.' },
          ]}
          answer={<p>Each move costs four distance lookups, so 2-opt is fast. It removes every crossing in the tour, because two crossing roads can always be uncrossed more cheaply.</p>}
        />

        <Rail>
          <Takeaway>
            TSP is NP-hard in the worst case, yet small instances are solved
            exactly by search and larger ones well by heuristics such as
            2-opt, which can stop at a local optimum.
          </Takeaway>
          <RealWorld title="How good classical solvers are">
            The Concorde solver has proved optimal tours for instances with
            tens of thousands of cities, the largest about 85,900, and
            heuristics such as Lin-Kernighan come within a percent or two on
            millions. Any new TSP solver is measured against these.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="2-opt reached the optimum in 11 of 20 starts for seed 2. How would you raise the chance of finding the optimum?"
          answer="Run it from more random starts and keep the best tour. If one start succeeds with probability 0.55, ten independent starts all fail with probability 0.45¹⁰, about 0.0003."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-capacity') && (
      <Part
        id="part-capacity"
        index={5}
        eyebrow="Capacity planning"
        title="Where to build, and who each site serves"
        lede="Yes or no decisions with fixed costs and capacities: a mixed-integer model."
      >
        <Split>
        <Prose>
          <p>
            A company can open warehouses at three sites: North, Centre and
            South. Opening site f costs a <b>fixed cost</b> per year and lets
            it ship up to its <b>capacity</b>. Five customers, A to E, need
            110 units between them. Serving a customer costs 0.1 per unit per
            unit of distance.
          </p>
          <p>
            The model has two kinds of yes or no variable: y<sub>f</sub> = 1
            if site f opens, and a<sub>fc</sub> = 1 if site f serves customer
            c. The objective is fixed costs plus serving costs. The
            constraints say each customer is served by one site, only open
            sites serve, and no site ships more than its capacity. That is 18
            binary variables, an <b>integer program</b> as in <LessonLink id="integer_programming" />.
          </p>
          <p>
            Here every candidate can be checked: 7 ways to choose open sites
            times 243 assignments gives 1,701 candidates, of which 210 obey
            every constraint. At the base fixed costs (Fig. 5) the cheapest
            plan opens North and South for 82.20: 60 fixed plus 22.20 for
            serving. North ships exactly its capacity of 60, so the capacity
            constraint is <b>binding</b>.
          </p>
          <p>
            Fixed costs drive the answer. Centre alone serves everyone for
            50 fixed plus 38.82 serving. The two plans cost the same when the
            fixed costs are scaled by about 1.66, and above that one big site
            wins.
          </p>
        </Prose>

        <Figure
          id="capacity"
          label="The cheapest plan as fixed costs change"
          caption="Squares are candidate sites, filled when open; circles are customers, sized by demand; each line joins a customer to the site that serves it. At × 1 North and South open and North runs at its capacity of 60. Choose × 2: Centre alone is cheaper, because one fixed cost now outweighs the longer deliveries."
        >
          <OaCapacity />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The fixed-cost scale at which the plan changes"
          question="North + South costs 60 s + 22.20 and Centre alone costs 50 s + 38.82, where s scales the fixed costs. When does Centre alone become cheaper?"
          steps={[
            { do: 'Set them equal: 60 s + 22.20 = 50 s + 38.82.', why: 'The plans tie at the switching point.' },
            { do: '10 s = 16.62, so s ≈ 1.66.', why: 'Solve for s.' },
            { do: 'At s = 2: North + South costs 142.20, Centre 138.82.', why: 'Check a value above the switch.' },
          ]}
          answer={<p>Above a fixed-cost scale of about 1.66 one big site wins; below it, two sites near their customers win. The full search agrees that no other plan is cheaper at either scale.</p>}
        />

        <Rail>
          <Takeaway>
            Capacity planning is an integer program: binary open and assign
            variables, fixed plus variable costs, capacity constraints. The
            answer can switch completely as costs change.
          </Takeaway>
          <Trap
            claim="The cheapest plan only changes a little when a cost changes a little."
            truth="Integer models jump. Between scales 1.6 and 1.7 the best plan goes from two sites to one, a completely different network. Sensitivity has to be checked, not assumed."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Why would rounding the solution of the relaxed model, with y between 0 and 1, be a poor way to solve this?"
          answer="A relaxed model can open each site a fraction and pay only that fraction of its fixed cost, which never happens. Rounding the fractions can give a plan that breaks capacity or costs far more. Branch and bound, as in the integer programming lesson, avoids this."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-qubo') && (
      <Part
        id="part-qubo"
        index={6}
        eyebrow="QUBO and Ising"
        title="One language for quantum solvers"
        lede="Quantum optimisers take one kind of problem. Every constraint has to become a penalty to fit it."
      >
        <Split>
        <Prose>
          <p>
            A <b>QUBO</b> (quadratic unconstrained binary optimisation) is the
            problem of minimising
          </p>
          <MathText value="E(x) = \sum_i \sum_j Q_{ij}\, x_i x_j \quad\text{over } x_i \in \{0, 1\}" display />
          <p>
            with no constraints. Substituting x<sub>i</sub> = (1 − z<sub>i</sub>)/2
            with z<sub>i</sub> = ±1 turns it into an <b>Ising energy</b>{' '}
            c + Σ h<sub>i</sub> z<sub>i</sub> + Σ J<sub>ij</sub> z<sub>i</sub> z<sub>j</sub>,{' '}
            which is a Hamiltonian made of Z and ZZ terms. That is the form
            QAOA (<LessonLink id="qaoa" />) and quantum annealers (<LessonLink id="adiabatic_computing" />) take.
          </p>
          <p>
            Constraints become penalties. Lucas (2014) wrote the TSP this way:
            a binary x<sub>it</sub> for &quot;city i is visited at stop t&quot;,
            so n cities need n² variables. Two penalties, each A times a
            squared difference, force every city to appear once and every
            stop to hold one city. The distances are added on top.
          </p>
          <p>
            Five cities give 25 variables and 2²⁵ = 33,554,432 bitstrings. Only
            120 are valid tours: each of the 12 tours, written from any of 5
            starts in either of 2 directions. A solver has to land in that tiny
            valid set and then on the shortest tour within it.
          </p>
          <p>
            Fig. 6 runs simulated annealing, the classical baseline, on this
            QUBO. <b>Simulated annealing</b> flips one bit at a time, accepts a
            worse state with a probability that falls as a temperature is
            lowered, and so can climb out of shallow traps early on. The
            penalty weight A, measured in units of the longest distance,
            decides what it returns.
          </p>
        </Prose>

        <Figure
          id="tsp-penalty"
          label="What the penalty weight does to the answers"
          caption="Five cities, seed 1, the 25-variable QUBO, 40 seeded annealing runs at each penalty weight A. Grey bars count runs that ended on a valid tour; accent bars count runs that ended on the shortest tour. At A = 0.5 no run is valid: dropping a city saves more distance than the penalty costs. From A = 1 every run is valid, but as A grows the distances become small next to the penalty and fewer runs find the shortest tour: 6, then 4, then 2."
        >
          <OaTspPenalty />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A QUBO turned into an Ising energy"
          question="E = −x₁ − x₂ + 2x₁x₂ rewards picking exactly one of two items. Write it in Ising form and check it on all four inputs."
          steps={[
            { do: 'Substitute x = (1 − z)/2 and collect terms: E = −0.5 + 0.5 z₁ z₂.', why: 'The single-variable terms cancel: h₁ = h₂ = 0, J = 0.5, c = −0.5.' },
            { do: 'x = (0, 0) is z = (1, 1): E = −0.5 + 0.5 = 0. x = (1, 1) is z = (−1, −1): E = 0.', why: 'Both items, or neither, cost 0.' },
            { do: 'x = (1, 0) is z = (−1, 1): E = −0.5 − 0.5 = −1. The same for (0, 1).', why: 'Exactly one item is the minimum.' },
          ]}
          answer={<p>The Ising form is −0.5 + 0.5 z₁z₂: a coupling that prefers opposite spins. This is exactly the kind of term a cost layer in QAOA applies as a ZZ rotation.</p>}
        />

        <Rail>
          <Takeaway>
            QUBO and Ising are the input language of quantum optimisers. Each
            constraint becomes a penalty, and its weight is a dial: too low
            gives invalid answers, too high hides the objective.
          </Takeaway>
          <Trap
            claim="Make the penalty huge and the solver cannot go wrong."
            truth="A huge penalty makes every valid answer look almost equally good, and it builds high walls between them. At A = 4 every run was valid but only 2 of 40 were shortest, against 6 of 40 at A = 1."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="How many binary variables does the TSP QUBO need for 6 cities, and how many for 20?"
          answer="n²: 36 for 6 cities and 400 for 20. Fixing the starting city reduces this to (n − 1)², 25 and 361, at the price of a slightly different model."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-quantum') && (
      <Part
        id="part-quantum"
        index={7}
        eyebrow="Solvers compared"
        title="QAOA and annealing beside the classical answer"
        lede="The same five-asset portfolio, the same penalty, every solver measured the same way: how likely one sample is to be the optimum."
      >
        <Split>
        <Prose>
          <p>
            Return to the two-of-five portfolio at λ = 0.1. Each solver
            produces samples: a basket per run or per measurement. A fair,
            simple score is the <b>chance that one sample is the optimum</b>,{' '}
            BANK + BOND, and from it the number of samples needed to see the
            optimum at least once with 99% confidence.
          </p>
          <p>
            The baselines first. Picking one of the 10 valid baskets at random
            hits the optimum with chance 0.100, so 44 samples give 99%. One
            simulated annealing run hits it with chance 0.29, so 14 runs. And
            brute force simply checks all 10 baskets once.
          </p>
          <p>
            QAOA, tuned exactly in simulation with no noise, at depth p = 1
            and 2 (Fig. 7). With the X mixer the budget is kept only by the
            penalty: the chance of the optimum is 0.028 at p = 1 and 0.076 at
            p = 2, worse than a random valid basket, and only 31% and 65% of
            samples meet the budget. The <b>XY mixer</b> starts in an equal
            mix of all valid baskets and only swaps a held asset for an unheld
            one, so every sample meets the budget. It reaches 0.134 and
            0.195, which beats random guessing but not one annealing run.
          </p>
          <p>
            A note on annealing: at λ = 0.1 every valid basket is a local
            minimum for single bit flips, because swapping one asset for
            another passes through a basket of the wrong size. A lower
            penalty lowers that wall (36 hits in 100 at λ = 0.03) but lets
            more runs end outside the budget.
          </p>
          <p>
            None of this is a verdict on quantum computers at scale, where no
            exact answer can be checked. It is the honest result at this size,
            and as of mid-2026 no study had shown a practical quantum advantage
            on portfolio, routing or capacity problems against the best
            classical solvers.
          </p>
        </Prose>

        <Figure
          id="solvers"
          label="Chance one sample is the optimal basket"
          caption="Five assets, hold two, penalty λ. Accent bars are classical: a random valid basket and one annealing run. Cyan bars are QAOA, with the X and XY mixers at depth 1 and 2, exact simulation without noise. The right-hand number is how many samples give a 99% chance of seeing the optimum. Below, the approximation ratio. Choose λ = 1: the X mixer's ratio rises to 0.874 while its chance of the optimum stays near 0.03."
        >
          <OaSolvers />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Samples needed for 99%"
          question="A solver returns the optimum with probability p per sample. How many independent samples k give a 99% chance of seeing it at least once? Work it for p = 0.1 and p = 0.195."
          steps={[
            { do: 'All k samples miss with probability (1 − p)ᵏ. Require (1 − p)ᵏ ≤ 0.01.', why: 'At least one hit is the complement of all misses.' },
            { do: 'k ≥ ln 0.01 / ln(1 − p).', why: 'Take logarithms; ln(1 − p) is negative, so the inequality turns.' },
            { do: 'p = 0.1: k = 44. p = 0.195: k = 22.', why: 'Round up.' },
          ]}
          answer={<p>44 random valid baskets, or 22 samples of depth-2 QAOA with the XY mixer. Multiplying by the time per sample gives the <b>time to solution</b>, the quantity a fair benchmark compares.</p>}
        />

        <Rail>
          <Takeaway>
            Measure every solver the same way, against the true optimum and a
            classical baseline. On this instance QAOA with a penalty does
            worse than random valid guessing; with the XY mixer it does
            better than guessing but worse than annealing.
          </Takeaway>
          <Trap
            claim="A high approximation ratio means QAOA is finding good answers."
            truth="The ratio averages energy over all bitstrings, so it rewards avoiding badly penalised baskets. With the X mixer it rises from 0.715 at λ = 0.03 to 0.874 at λ = 1 while the chance of the optimum stays near 0.03."
          />
          <RealWorld title="What a fair benchmark needs">
            Time to solution at a fixed confidence, including compiling,
            embedding and every repetition; a family of instances that grows,
            not one; and the best classical solver, tuned, not a weak one.
            Claims that skip any of these are not yet evidence.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Why can a solver with a lower chance per sample still be the better choice?"
          answer="If each of its samples is much cheaper. Time to solution is samples needed times time per sample. One annealing run on a laptop takes microseconds; one QAOA sample on hardware includes circuit execution and readout, and noise lowers its chance further."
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
        lede="Seven claims, each next to the number or figure that supports it."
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
            Model carefully, solve exactly where you can, and judge every
            other solver, classical or quantum, against that answer and a
            strong classical baseline.
          </Takeaway>
          <SelfCheck
            question="A paper reports QAOA on a 100-asset portfolio with approximation ratio 0.95. What else do you need before believing it helps?"
            answer="The chance of the optimum or a near-optimal valid basket, the share of samples that meet the constraints, the time to solution including all overheads, and the same measure for a good classical solver on the same instances."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here, and so does the Optimization Problems elective. The lab below puts the portfolio, the travelling salesman and the capacity plan on three benches, with every solver on the same instance. The elective&apos;s capstone, the <Link to="/projects/portfolio-optimization-quantum-finance" className="lesson-link">portfolio optimisation project</Link>, builds the cardinality QUBO in Qiskit, runs QAOA on it and compares it with brute force and the greedy rule.</>}
        settled={[
          'Go from a problem to a model and check the answer against the problem.',
          'Solve mean-variance with a budget from its KKT system.',
          'Find the smallest penalty that enforces a cardinality limit.',
          'Solve a small TSP exactly and with 2-opt.',
          'Model capacity planning as an integer program.',
          'Write a QUBO as an Ising energy and set its penalty weight.',
          'Compare quantum and classical solvers by chance and time to solution.',
        ]}
        deferred={[
          {
            k: 'The quantum solvers themselves',
            v: <>How QAOA chooses its angles and why depth helps is in <LessonLink id="qaoa" />; the adiabatic theorem behind annealers is in <LessonLink id="adiabatic_computing" />.</>,
          },
          {
            k: 'Noise',
            v: 'Every QAOA number here is an exact, noiseless simulation. On hardware each two-qubit gate fails sometimes, and the chance of the optimum falls; the capstone project measures how far.',
          },
          {
            k: 'Further reading',
            v: 'H. Markowitz, "Portfolio Selection", Journal of Finance 7, 77 (1952). G. Cornuéjols and R. Tütüncü, Optimization Methods in Finance, the chapters on quadratic programming and integer programming. D. Applegate, R. Bixby, V. Chvátal and W. Cook, The Traveling Salesman Problem: A Computational Study (2006). A. Lucas, "Ising formulations of many NP problems", Frontiers in Physics 2, 5 (2014), the sections on the travelling salesman and on penalties. E. Farhi, J. Goldstone and S. Gutmann, "A Quantum Approximate Optimization Algorithm", arXiv:1411.4028 (2014). F. Glover, G. Kochenberger and Y. Du, "Quantum Bridge Analytics I: a tutorial on formulating and using QUBO models", 4OR 17, 335 (2019).',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

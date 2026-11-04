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
import LpRegion from './figures/LpRegion.jsx'
import LpCorners from './figures/LpCorners.jsx'
import LpBasic from './figures/LpBasic.jsx'
import LpSimplex from './figures/LpSimplex.jsx'
import LpStart from './figures/LpStart.jsx'
import LpSpecial from './figures/LpSpecial.jsx'
import LpDuality from './figures/LpDuality.jsx'
import LpRange from './figures/LpRange.jsx'
import './chapters.css'

/**
 * Linear Programming, the first lesson of the Optimization Problems elective
 * (AICTE: "Modelling for LPP; the graphical method; Simplex, dual simplex,
 * revised simplex; Big M and two-phase").
 *
 * Follows Hillier and Lieberman, Introduction to Operations Research (the
 * chapters on linear programming, the simplex method, duality and
 * sensitivity), Taha, Operations Research: An Introduction, and Bertsimas
 * and Tsitsiklis, Introduction to Linear Optimization. The factory is
 * Hillier and Lieberman's Wyndor Glass example.
 *
 *  - 01 modelling: variables, objective, constraints.
 *  - 02 the graphical method: an optimum sits at a corner.
 *  - 03 standard form, slack variables, basic feasible solutions.
 *  - 04 the simplex method, pivot by pivot.
 *  - 05 starting when the origin is not feasible: Big M and two-phase.
 *  - 06 infeasible, unbounded, tied and degenerate problems; the cost of simplex.
 *  - 07 duality and shadow prices.
 *  - 08 the dual simplex, the revised simplex and sensitivity.
 *  - 09 the chapter on one page.
 *
 * Every number comes from lib/optimisation/linear.js, in exact fractions;
 * the chapter test pins them.
 */

const FIGURES = ['region', 'corners', 'basic', 'simplex', 'start', 'special', 'duality', 'range']

const RECORD = [
  { k: 'Assumes', v: <>School algebra: straight lines and solving two equations. <LessonLink id="matrices_and_operators" /> for the matrix form in part 08.</> },
  { k: 'Figures', v: '8, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Eight worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'A linear program chooses numbers to maximise or minimise a linear objective under linear constraints.', rests: 'The factory: max Z = 3x1 + 5x2 subject to x1 ≤ 4, 2x2 ≤ 12, 3x1 + 2x2 ≤ 18 (Fig. 1).' },
  { claim: 'If a linear program has an optimum, a corner of the feasible region is optimal.', rests: 'The factory\'s five corners score 0, 12, 27, 36 and 30; the best is (2, 6) (Fig. 2).' },
  { claim: 'Corners are basic feasible solutions: set the nonbasic variables to 0 and solve for the rest.', rests: 'Of the factory\'s 10 bases, 5 are feasible, and those 5 are its corners (Fig. 3).' },
  { claim: 'The simplex method walks from corner to better corner: the most negative Z-row entry enters, the smallest ratio leaves.', rests: 'Two pivots: x2 enters and s2 leaves (Z = 30), then x1 enters and s3 leaves (Z = 36) (Fig. 4).' },
  { claim: 'When the origin is not feasible, artificial variables start the method: Big M penalises them, two-phase removes them first.', rests: 'The diet reaches (6/5, 8/5) with cost 36/5 either way (Fig. 5).' },
  { claim: 'The method reports infeasible, unbounded and tied problems, and Bland\'s rule stops it cycling on degenerate ones.', rests: 'Beale\'s example returns to its first basis after 6 pivots; Bland\'s rule ends at Z = 5/4 (Fig. 6).' },
  { claim: 'Every LP has a dual with the same optimum, and the dual solution is the shadow prices.', rests: 'Factory: W = 36 at y = (0, 3/2, 1); one more plant 2 hour is worth 3/2 (Fig. 7).' },
  { claim: 'A shadow price holds over a range of the right-hand side, where the optimal basis does not change.', rests: 'For plant 2 the range is 6 to 18 hours; past 18 an extra hour is worth 0 (Fig. 8).' },
]

export default function LinearProgrammingChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('linear_programming', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="linear_programming"
        title="Linear Programming"
        lede="How much of each product should a factory make? What is the cheapest diet that meets every nutrient target? Questions like these become linear programs: choose numbers to make a linear objective as large or as small as possible, while linear constraints hold. This lesson writes them down, solves them on a graph, then solves them by the simplex method, the algorithm that has run industry since 1947."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Turn a decision problem into variables, an objective and constraints.</li>
            <li>Solve a two-variable LP on a graph, and say why the optimum is at a corner.</li>
            <li>Write an LP in standard form and find its basic feasible solutions.</li>
            <li>Run the simplex method by hand, choosing the entering and leaving variables.</li>
            <li>Start the method with Big M or two-phase when the origin is not feasible.</li>
            <li>Recognise infeasible, unbounded, tied and degenerate problems.</li>
            <li>Write the dual, read shadow prices, and say how far each one holds.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-modelling') && (
      <Part
        id="part-modelling"
        index={1}
        eyebrow="Modelling"
        title="From a decision to three lists"
        lede="A linear program is written as decision variables, an objective and constraints. Writing it down is half the work."
      >
        <Split>
        <Prose>
          <p>
            A factory makes two products in three plants. Each batch of
            product 1 earns a profit of 3 (in thousands), and each batch of
            product 2 earns 5. Product 1 uses 1 hour of plant 1 and 3 hours
            of plant 3. Product 2 uses 2 hours of plant 2 and 2 hours of
            plant 3. Each week plant 1 has 4 free hours, plant 2 has 12 and
            plant 3 has 18.
          </p>
          <p>
            The <b>decision variables</b> are the numbers we choose: x1
            batches of product 1 and x2 batches of product 2 per week. The{' '}
            <b>objective</b> is the quantity to make as large (or as small)
            as possible, here the profit Z. Each <b>constraint</b> is a limit
            the choice must respect, here one per plant, plus x1, x2 ≥ 0
            because a factory cannot make a negative number of batches.
          </p>
          <MathText value="\begin{gathered}\max\ Z = 3x_1 + 5x_2 \\ x_1 \le 4,\quad 2x_2 \le 12,\quad 3x_1 + 2x_2 \le 18,\quad x_1, x_2 \ge 0\end{gathered}" display />
          <p>
            The problem is <b>linear</b> because every term is a constant
            times one variable: no products of variables, no squares. A
            choice that meets every constraint is <b>feasible</b>, and the set
            of all of them is the <b>feasible region</b>. Fig. 1 builds that
            region one plant at a time.
          </p>
        </Prose>

        <Figure
          id="region"
          label="The feasible region, one constraint at a time"
          caption="Each plant's limit is a line, and the plans it allows lie on one side of it. Turn plants on and off. With all three on, the shaded region is every weekly plan the factory can run. It is a polygon with 5 corner points. With plant 3 off and only plant 1 or plant 2 on, the region is open: it runs off the edge of the window."
        >
          <LpRegion />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Checking two plans"
          question="Is the plan x1 = 2, x2 = 6 feasible, and what does it earn? What about x1 = 4, x2 = 6?"
          steps={[
            { do: 'Plan (2, 6): plant 1 uses 2 ≤ 4, plant 2 uses 12 ≤ 12, plant 3 uses 6 + 12 = 18 ≤ 18.', why: 'Put the numbers into each constraint.' },
            { do: 'It earns Z = 3 × 2 + 5 × 6 = 36.', why: 'The objective.' },
            { do: 'Plan (4, 6): plant 3 needs 12 + 12 = 24 hours, but only 18 are free.', why: 'One broken constraint is enough to rule a plan out.' },
          ]}
          answer={<p>(2, 6) is feasible and earns 36; it uses every hour of plants 2 and 3. (4, 6) is not feasible.</p>}
        />

        <Rail>
          <Takeaway>
            A linear program is: decision variables, a linear objective to
            maximise or minimise, and linear constraints. The feasible region
            is every choice that meets all the constraints.
          </Takeaway>

          <RealWorld title="A diet, the other way round">
            A minimum-cost diet is the same kind of problem. Food 1 costs 2
            per unit and food 2 costs 3. Nutrient A needs at least 6 units
            (1 and 3 per unit of food) and nutrient B at least 4 (2 and 1).
            Minimise 2x1 + 3x2 with x1 + 3x2 ≥ 6 and 2x1 + x2 ≥ 4. Part 05
            solves it.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="A third product would earn 4 per batch and use 1 hour of each plant. What changes in the model?"
          answer="A new variable x3, a term 4x3 in the objective, and x3 added to each plant's constraint: x1 + x3 ≤ 4, 2x2 + x3 ≤ 12, 3x1 + 2x2 + x3 ≤ 18, with x3 ≥ 0."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-graphical') && (
      <Part
        id="part-graphical"
        index={2}
        eyebrow="The graphical method"
        title="Slide the profit line until it last touches the region"
        lede="With two variables the whole problem fits on a page, and the answer can be read off a picture."
      >
        <Split>
        <Prose>
          <p>
            All plans with the same profit Z lie on one straight line,
            3x1 + 5x2 = Z. Raising Z slides the line out, parallel to itself.
            The best plan is the last point of the region the line touches
            before it leaves the region altogether.
          </p>
          <p>
            Because the region is a polygon and the line is straight, that
            last point is a <b>corner</b>, a point where two boundary lines
            meet. This is the key fact of linear programming: if an optimum
            exists, a corner is optimal. So a finite list of corners holds the
            answer.
          </p>
          <p>
            The <b>graphical method</b> therefore has two steps. Find each
            corner by solving two boundary equations together. Evaluate Z at
            each corner and take the best. The factory has five corners:
            (0, 0) earns 0, (4, 0) earns 12, (4, 3) earns 27, (2, 6) earns 36
            and (0, 6) earns 30. The optimum is (2, 6) with Z = 36.
          </p>
          <p>
            When the profit line is parallel to an edge of the region, the
            whole edge touches at once and two corners tie. With profits 3
            and 2, the line 3x1 + 2x2 = 18 lies along plant 3&apos;s
            boundary, and (4, 3) and (2, 6) both earn 18.
          </p>
        </Prose>

        <Figure
          id="corners"
          label="The profit line and the corners"
          caption="The dashed line is every plan earning Z. Drag Z up: the line slides out, and at Z = 36 it touches the region only at the corner (2, 6), marked. The table lists Z at all five corners. Choose profits 3 and 2: the line now lies along an edge, and (4, 3) and (2, 6) tie at 18. Choose 1 and 5: the best corner moves to (0, 6)."
        >
          <LpCorners />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Finding a corner"
          question="Where do plant 2's line, 2x2 = 12, and plant 3's line, 3x1 + 2x2 = 18, meet, and is that point feasible?"
          steps={[
            { do: '2x2 = 12, so x2 = 6.', why: 'Plant 2\'s line involves x2 only.' },
            { do: '3x1 + 12 = 18, so x1 = 2.', why: 'Put x2 = 6 into plant 3\'s line.' },
            { do: 'Plant 1: x1 = 2 ≤ 4. Both x1 and x2 are ≥ 0.', why: 'A corner must meet the remaining constraints too.' },
          ]}
          answer={<p>The lines meet at (2, 6), which is feasible, so it is a corner of the region. Its profit is 36, the best of the five.</p>}
        />

        <Rail>
          <Takeaway>
            If an LP has an optimum, a corner of the feasible region is
            optimal. Find the corners, evaluate Z at each, and take the best.
          </Takeaway>

          <Trap
            claim="The optimum is wherever the constraints are tightest, so it must use every resource."
            truth="Not always. At (2, 6) the factory uses every hour of plants 2 and 3 but leaves 2 hours of plant 1 idle. The objective, not the constraints alone, picks the corner."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Two lines meet at (6, 0): plant 3's line and the x1 axis. Why is (6, 0) not a corner of the factory's region?"
          answer="It breaks plant 1's limit: x1 = 6 is more than 4. A corner must be an intersection that meets every constraint."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-standard') && (
      <Part
        id="part-standard"
        index={3}
        eyebrow="Standard form"
        title="Slack variables, and corners as equations"
        lede="To compute corners in more than two dimensions, turn each inequality into an equation."
      >
        <Split>
        <Prose>
          <p>
            A <b>slack variable</b> measures the unused part of a ≤
            constraint. Plant 1&apos;s limit x1 ≤ 4 becomes x1 + s1 = 4 with
            s1 ≥ 0: s1 is plant 1&apos;s idle hours. The factory in{' '}
            <b>standard form</b> is three equations in five variables:
          </p>
          <MathText value="\begin{gathered}x_1 + s_1 = 4 \\ 2x_2 + s_2 = 12 \\ 3x_1 + 2x_2 + s_3 = 18\end{gathered}" display />
          <p>
            Three equations in five unknowns leave two degrees of freedom.
            Choose three variables to be <b>basic</b>, set the other two, the{' '}
            <b>nonbasic</b> ones, to 0, and solve. The result is a{' '}
            <b>basic solution</b>. If every value is ≥ 0, it is a{' '}
            <b>basic feasible solution</b>.
          </p>
          <p>
            Setting two variables to 0 means standing on two boundary lines
            at once, and that is a corner. So basic feasible solutions are
            exactly the corner points. Of the factory&apos;s 10 possible
            choices of three basic variables, 5 give a feasible solution (the
            five corners), 3 give a negative value, and 2 cannot be solved at
            all. This algebraic view of corners works in any number of
            dimensions, where no picture can be drawn.
          </p>
        </Prose>

        <Figure
          id="basic"
          label="Basic solutions are corners"
          caption="Choose three basic variables; the other two are set to 0 and the equations are solved. x1, x2, s1 gives (2, 6) with s1 = 2: a corner. x1, x2, s3 gives s3 = −6: infeasible, a point outside the region. Step through all ten: the five feasible ones land on the five corners."
        >
          <LpBasic />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Two basic solutions"
          question="Take x1, x2 and s1 as basic, then x1, x2 and s3. Solve each, with the other variables at 0."
          steps={[
            { do: 'Basic x1, x2, s1 (s2 = s3 = 0): 2x2 = 12 gives x2 = 6; 3x1 + 12 = 18 gives x1 = 2; s1 = 4 − 2 = 2.', why: 'Each equation in turn.' },
            { do: 'All values ≥ 0, so it is feasible: the corner (2, 6).', why: 'A basic feasible solution.' },
            { do: 'Basic x1, x2, s3 (s1 = s2 = 0): x1 = 4, x2 = 6, s3 = 18 − 12 − 12 = −6.', why: 'Now plant 3 would need negative idle time.' },
          ]}
          answer={<p>The first is the corner (2, 6). The second is the point (4, 6), where plant 1&apos;s and plant 2&apos;s lines cross, outside the region: s3 = −6 says plant 3 would be 6 hours over.</p>}
        />

        <Rail>
          <Takeaway>
            Add a slack to each ≤ row. Choose m basic variables, set the rest
            to 0 and solve: a basic solution. If it is ≥ 0 it is a basic
            feasible solution, which is a corner.
          </Takeaway>

          <Trap
            claim="Checking every basic solution is a fine way to solve an LP."
            truth="With n variables and m equations there are up to n!/(m!(n − m)!) choices. For 50 variables and 25 constraints that is about 1.3 × 10¹⁴. The simplex method visits only a few of them."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="With s1, s2 and s3 basic and x1 = x2 = 0, what is the basic solution, and which corner is it?"
          answer="s1 = 4, s2 = 12, s3 = 18, all ≥ 0: feasible. It is the corner (0, 0), where nothing is made and every plant is idle."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-simplex') && (
      <Part
        id="part-simplex"
        index={4}
        eyebrow="The simplex method"
        title="From corner to better corner"
        lede="Start at a corner, move along an edge to a neighbouring corner with a higher Z, and stop when no neighbour is better."
      >
        <Split>
        <Prose>
          <p>
            The <b>simplex method</b> (Dantzig, 1947) keeps the equations in
            a table, the <b>tableau</b>. Each row expresses one basic
            variable. The Z row holds the <b>reduced costs</b>: how much Z
            changes, with the sign flipped, if one unit of a nonbasic
            variable is brought in. A negative entry means bringing that
            variable in raises Z.
          </p>
          <p>
            One step, a <b>pivot</b>, has three parts. First, the{' '}
            <b>entering variable</b>: a nonbasic column with a negative Z-row
            entry; the classic rule takes the most negative. Second, the{' '}
            <b>ratio test</b>: for each row with a positive entry in that
            column, divide the right-hand side by it. The smallest ratio is
            how far the variable can grow before some basic variable hits 0,
            and that variable is the <b>leaving variable</b>. Third, rewrite
            the tableau so the entering variable is basic in that row.
          </p>
          <p>
            On the factory, the start is the corner (0, 0) with the slacks
            basic. The Z row reads −3 for x1 and −5 for x2, so x2 enters. Its
            ratios are 12/2 = 6 and 18/2 = 9, so s2 leaves, and Z becomes 30
            at (0, 6). Now x1&apos;s entry is −3; its ratios are 4 and 2, so
            s3 leaves, and Z becomes 36 at (2, 6). The Z row is now
            0, 0, 0, 3/2, 1: nothing negative, so this corner is optimal.
          </p>
        </Prose>

        <Figure
          id="simplex"
          label="The simplex method on the factory"
          caption="Step through the tableaux. The outlined column enters and the outlined row leaves; the pivot is in bold. The line on the plot is the path from corner to corner. With the largest coefficient rule: (0, 0), then (0, 6) at Z = 30, then (2, 6) at Z = 36, two pivots. Choose Bland's rule: it goes (4, 0), (4, 3), (2, 6), three pivots, and ends at the same optimum."
        >
          <LpSimplex />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The first pivot, by hand"
          question="From the starting tableau of the factory, choose the entering and leaving variables and give the new Z."
          steps={[
            { do: 'Z row: −3 under x1, −5 under x2. Most negative: x2 enters.', why: 'Each unit of x2 adds 5 to Z, the most per unit.' },
            { do: 'Ratios in x2\'s column: row s2: 12/2 = 6; row s3: 18/2 = 9; row s1 has 0 there, so no ratio.', why: 'Only positive entries limit the growth.' },
            { do: 'Smallest ratio 6: s2 leaves, and x2 = 6.', why: 'Plant 2 runs out first.' },
            { do: 'Z = 5 × 6 = 30, at the corner (0, 6).', why: 'x1 is still 0.' },
          ]}
          answer={<p>x2 enters, s2 leaves, Z = 30. One more pivot (x1 in, s3 out) reaches the optimum Z = 36.</p>}
        />

        <Rail>
          <Takeaway>
            Pivot: the most negative Z-row entry enters; the smallest ratio of
            right-hand side to positive column entry leaves. Stop when no
            Z-row entry is negative.
          </Takeaway>

          <Trap
            claim="The ratio test should pick the largest ratio, to move as far as possible."
            truth="The largest ratio overshoots: some other basic variable would turn negative, leaving the region. The smallest ratio is the furthest you can go and stay feasible."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="In the final factory tableau the Z row has 3/2 under s2. What would bringing s2 into the basis do?"
          answer="It would lower Z by 3/2 per unit: freeing an hour of plant 2 (making s2 positive) costs 3/2 of profit. That 3/2 is plant 2's shadow price, which part 07 explains."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-starting') && (
      <Part
        id="part-starting"
        index={5}
        eyebrow="Big M and two-phase"
        title="When the origin is not a corner"
        lede="The method needs a feasible corner to start from. With ≥ or = constraints the origin is often not one, so we build a start artificially."
      >
        <Split>
        <Prose>
          <p>
            In the diet problem, x1 = x2 = 0 meets no nutrient target, so
            (0, 0) is not feasible and the slack trick does not give a start.
            A ≥ row first gets a <b>surplus variable</b> e, the amount above
            the minimum: x1 + 3x2 − e1 = 6. Then it gets an{' '}
            <b>artificial variable</b> a, which has no meaning in the problem
            and is only there to make a first basis: x1 + 3x2 − e1 + a1 = 6.
            With a1 = 6 and a2 = 4 the start is feasible for the enlarged
            problem.
          </p>
          <p>
            The artificials must then be driven to 0. The <b>Big M</b>{' '}
            method charges each one a huge cost M in the objective, larger
            than any other number in the problem, so the method removes them
            as fast as it can. The Z row then holds entries such as −4M + 3,
            compared on the M part first.
          </p>
          <p>
            The <b>two-phase</b> method separates the jobs. Phase one
            minimises the sum of the artificials alone. If that minimum is 0,
            the final tableau is a genuine corner of the original problem;
            phase two drops the artificial columns and optimises the real
            objective from there. If the minimum is above 0, no feasible
            point exists. Both methods take the diet from (0, 0) through
            (0, 2) to the optimum (6/5, 8/5), with cost 36/5 = 7.2.
          </p>
        </Prose>

        <Figure
          id="start"
          label="Big M and two-phase on the diet"
          caption="Step through the tableaux for the diet problem. The first point, (0, 0), is outside the region: the artificials a1 and a2 hold it up. x2 enters and a1 leaves, reaching (0, 2), still outside with a2 basic. Then x1 enters and a2 leaves, and the point (6/5, 8/5) is a real corner. Switch to two-phase: phase one's Z falls 10, 2, 0, and phase two finds the corner already optimal."
        >
          <LpStart />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Phase one, by hand"
          question="Phase one minimises a1 + a2. At the start a1 = 6 and a2 = 4. What is its value after the first pivot, where x2 enters and a1 leaves?"
          steps={[
            { do: 'Start: a1 + a2 = 6 + 4 = 10.', why: 'The artificials take the whole right-hand sides.' },
            { do: 'x2 enters at the ratio 6/3 = 2 (row 1) against 4/1 = 4 (row 2), so a1 leaves and x2 = 2.', why: 'The ratio test, as before.' },
            { do: 'Row 2 now reads 2x1 + x2 − e2 + a2 = 4 with x2 = 2, so a2 = 2.', why: 'x1 and e2 are still 0.' },
          ]}
          answer={<p>a1 + a2 = 2. One more pivot (x1 in, a2 out) brings it to 0: the artificials are gone, and phase two starts from the corner (6/5, 8/5).</p>}
        />

        <Rail>
          <Takeaway>
            A ≥ row gets a surplus and an artificial. Big M penalises the
            artificials with a huge cost; two-phase removes them first by
            minimising their sum. A positive minimum means infeasible.
          </Takeaway>

          <Trap
            claim="Big M needs a number for M, such as 1000."
            truth="Any fixed number can be too small for some problem. Keeping M as a symbol and comparing the M part first is exact, and two-phase avoids M altogether, which is why solvers prefer it."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="An equality constraint x1 + x2 = 5 needs which extra variables?"
          answer="Only an artificial: x1 + x2 + a = 5. There is no slack or surplus, because the row has no room in either direction."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-special') && (
      <Part
        id="part-special"
        index={6}
        eyebrow="Special cases"
        title="No answer, endless answers, many answers, going round in circles"
        lede="A linear program does not always have one tidy optimum. The simplex method tells you which case you are in."
      >
        <Split>
        <Prose>
          <p>
            <b>Infeasible</b>: no point meets every constraint, such as
            x1 + x2 ≤ 2 together with x1 + x2 ≥ 4. The method ends with an
            artificial variable still positive, or phase one ends above 0.
          </p>
          <p>
            <b>Unbounded</b>: Z can grow without limit. A column can enter,
            but no entry in it is positive, so the ratio test finds nothing to
            stop it. In a real model this almost always means a constraint was
            left out.
          </p>
          <p>
            <b>Multiple optima</b>: at the optimum a nonbasic column has a
            Z-row entry of exactly 0. Bringing it in moves to another corner
            with the same Z, and every point on the edge between is optimal.
          </p>
          <p>
            <b>Degenerate</b>: a basic variable equals 0, so a pivot can have
            ratio 0 and change the basis without moving. Then the method can{' '}
            <b>cycle</b>, returning to a basis it has seen. On Beale&apos;s
            1955 example the largest coefficient rule returns to the first
            basis after 6 pivots. <b>Bland&apos;s rule</b>, which always takes
            the lowest-numbered eligible variable both to enter and to leave,
            never cycles; on Beale&apos;s example it reaches the optimum,
            Z = 5/4.
          </p>
          <p>
            How fast is the method? In practice it needs a small multiple of
            the number of constraints. But Klee and Minty (1972) built
            problems where the largest coefficient rule visits every one of
            2<sup>n</sup> corners: 7 pivots for n = 3, 15 for n = 4.
            Khachiyan (1979) showed LPs can be solved in polynomial time, and
            Karmarkar&apos;s <b>interior-point</b> method (1984) made that
            practical by cutting through the inside of the region instead of
            walking its edges. Linear programming is in the class P, which
            the <LessonLink id="complexity_classes" /> lesson defines.
          </p>
        </Prose>

        <Figure
          id="special"
          label="Four ways an LP can surprise you"
          caption="Choose a case. Infeasible: the two constraints leave nothing to shade, and the method reports infeasible after one pivot. Unbounded: the region is a strip running off to the top right, and the method stops when x2 can enter with nothing to limit it. Tied: profits 3 and 2, optimal Z = 18 with a tie flagged. Degenerate: the bases visited on Beale's example; the largest coefficient column comes back to s1, s2, s3 after 6 pivots, while Bland's column ends at the optimum."
        >
          <LpSpecial />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Spotting an unbounded problem"
          question="Maximise x1 + x2 subject to x1 − x2 ≤ 2 and −x1 + x2 ≤ 1. After x1 enters and s1 leaves, x2's column has entries −1 and 0. What does that mean?"
          steps={[
            { do: 'x2\'s Z-row entry is negative, so x2 should enter.', why: 'It still raises Z.' },
            { do: 'No entry in x2\'s column is positive, so no ratio exists.', why: 'No basic variable falls as x2 grows.' },
            { do: 'x2 can grow for ever, and Z with it.', why: 'Along the direction (1, 1) both constraints stay satisfied.' },
          ]}
          answer={<p>The problem is unbounded: plans with ever larger Z are all feasible. Real problems that do this have a missing constraint.</p>}
        />

        <Rail>
          <Takeaway>
            Infeasible: an artificial stays positive. Unbounded: an entering
            column with no positive entry. Tied: a zero reduced cost at the
            optimum. Degenerate: use Bland&apos;s rule to stop cycling.
          </Takeaway>

          <RealWorld title="Simplex or interior point?">
            Commercial solvers carry both. Interior-point methods are often
            faster on very large problems; the simplex method is better at
            re-solving after a small change, which is what the next lessons
            on integer programming need.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Why can cycling only happen when the problem is degenerate?"
          answer="A pivot with a positive ratio raises Z strictly, so the method can never return to an earlier corner. Only a ratio-0 pivot, possible only when a basic variable is 0, leaves Z unchanged and allows a repeat."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-duality') && (
      <Part
        id="part-duality"
        index={7}
        eyebrow="Duality"
        title="Every LP has a twin that prices its resources"
        lede="Behind every linear program is a second one, the dual, whose solution says what each resource is worth."
      >
        <Split>
        <Prose>
          <p>
            Imagine someone offers to rent the factory&apos;s plant hours.
            They pay y1, y2 and y3 per hour of plants 1, 2 and 3, and want to
            pay as little as possible. But the offer must beat making each
            product: the hours in one batch of product 1 must be worth at
            least its profit 3, and those in product 2 at least 5. That is
            the <b>dual</b>:
          </p>
          <MathText value="\begin{gathered}\min\ W = 4y_1 + 12y_2 + 18y_3 \\ y_1 + 3y_3 \ge 3,\quad 2y_2 + 2y_3 \ge 5,\quad y_1, y_2, y_3 \ge 0\end{gathered}" display />
          <p>
            The rule: a max problem with ≤ rows has a min dual with ≥ rows.
            The right-hand sides become the dual&apos;s costs, the costs
            become its right-hand sides, and the matrix is turned on its side
            (transposed).
          </p>
          <p>
            <b>Weak duality</b>: any feasible plan earns at most what any
            feasible price set charges, so Z ≤ W. <b>Strong duality</b>: at
            the optima they are equal. For the factory, y = (0, 3/2, 1) gives
            W = 0 + 18 + 18 = 36, the same as Z.
          </p>
          <p>
            The dual solution is the set of <b>shadow prices</b>: y<sub>i</sub>{' '}
            is how much the optimum rises per extra unit of resource i. One
            more hour of plant 2 is worth 3/2 and one of plant 3 is worth 1.
            Plant 1 is worth 0: it already has 2 idle hours, so more would not
            help. They are the Z-row entries under the slacks in the final
            tableau.
          </p>
        </Prose>

        <Figure
          id="duality"
          label="The factory and its dual"
          caption="Change the plant hours. Both problems are solved each time. Z and W are always equal, which is strong duality. At the start: Z = W = 36, x = (2, 6), and the dual's y = (0, 3/2, 1) is exactly the primal's shadow prices. Give plant 1 extra hours: nothing changes, because its price is 0."
        >
          <LpDuality />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Bracketing the optimum"
          question="x = (1, 1) is a feasible plan and y = (1, 2, 1) a feasible price set. What do they say about the optimum?"
          steps={[
            { do: 'Z at (1, 1): 3 + 5 = 8.', why: 'The primal objective.' },
            { do: 'Check y: 1 + 3 = 4 ≥ 3 and 4 + 2 = 6 ≥ 5. W = 4 + 24 + 18 = 46.', why: 'The dual objective.' },
            { do: 'Weak duality: 8 ≤ optimum ≤ 46.', why: 'Every plan earns at most every price set charges.' },
          ]}
          answer={<p>The optimum lies between 8 and 46. The true value, 36, has a plan and a price set that meet there, which proves both are optimal.</p>}
        />

        <Rail>
          <Takeaway>
            The dual of max c·x, Ax ≤ b is min b·y, Aᵀy ≥ c. Weak duality:
            Z ≤ W. Strong duality: they meet at the optimum. The dual solution
            is the shadow prices.
          </Takeaway>

          <Trap
            claim="A resource with a high cost per hour must have a high shadow price."
            truth="The shadow price is what one more unit adds to the optimum, not what it costs. A resource with idle capacity, like plant 1, has a shadow price of 0 however expensive it is."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="The diet's dual is: maximise 6y1 + 4y2 with y1 + 2y2 ≤ 2 and 3y1 + y2 ≤ 3. Its optimum is y = (4/5, 3/5). What is W, and what does y1 mean?"
          answer="W = 6 × 4/5 + 4 × 3/5 = 36/5, the same as the cheapest diet. y1 = 4/5 means raising the nutrient A target by one unit raises the cheapest cost by 4/5."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-sensitivity') && (
      <Part
        id="part-sensitivity"
        index={8}
        eyebrow="Dual simplex, revised simplex, sensitivity"
        title="Three tools built on the same tableau"
        lede="The dual simplex starts from the other side, the revised simplex stores less, and sensitivity analysis says how far an answer holds."
      >
        <Split>
        <Prose>
          <p>
            The <b>dual simplex</b> method keeps the Z row optimal-looking
            (no negative entries) and works towards feasibility. Write the
            diet&apos;s rows as −x1 − 3x2 + s1 = −6 and −2x1 − x2 + s2 = −4.
            The slack start has negative right-hand sides, so it is not
            feasible. Each step, the most negative right-hand side leaves, and
            the entering column is the one with the smallest ratio of Z-row
            entry to the size of its negative entry in that row. Two pivots
            reach (6/5, 8/5). It is the method of choice after a new
            constraint is added to a solved problem.
          </p>
          <p>
            The <b>revised simplex</b> method never stores the whole tableau.
            It keeps only B, the columns of the current basic variables, or
            rather B<sup>−1</sup>. Everything else follows: the basic values
            are B<sup>−1</sup>b and the prices are c<sub>B</sub>B<sup>−1</sup>.{' '}
            For the factory&apos;s final basis (s1, x2, x1) that gives the
            values (2, 6, 2) and the prices (0, 3/2, 1). With many more
            columns than rows, which is usual in practice, this saves most of
            the work.
          </p>
          <p>
            <b>Sensitivity analysis</b> asks how much a number can change
            before the optimal basis does. If plant 2&apos;s hours b2 move by
            Δ, the basic values become B<sup>−1</sup>(b + Δe<sub>2</sub>), and
            the basis stays optimal while they stay ≥ 0. For the factory that
            holds for 6 ≤ b2 ≤ 18, and inside that range each extra hour is
            worth exactly the shadow price 3/2. Past 18 hours the basis
            changes and an extra hour is worth 0.
          </p>
        </Prose>

        <Figure
          id="range"
          label="How far a shadow price holds"
          caption="The best profit against plant 2's hours b2, solved at every whole number. In the shaded range, 6 to 18, the line is straight with slope 3/2, the shadow price. Below 6 the slope is 5/2, and above 18 it is flat: more plant 2 hours no longer help, because plant 3 is the limit. Drag b2 to 14: Z = 39, three more than at 12."
        >
          <LpRange />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Reading B⁻¹"
          question="For the factory's final basis (s1, x2, x1), B⁻¹ has rows (1, 1/3, −1/3), (0, 1/2, 0) and (0, −1/3, 1/3). Find the basic values and the prices."
          steps={[
            { do: 'B⁻¹b with b = (4, 12, 18): s1 = 4 + 4 − 6 = 2; x2 = 6; x1 = −4 + 6 = 2.', why: 'Basic values are B⁻¹b.' },
            { do: 'The basic profits cB = (0, 5, 3) for (s1, x2, x1).', why: 'Each basic variable\'s profit.' },
            { do: 'Prices cB B⁻¹: (0, 5/2 − 1, 1) = (0, 3/2, 1).', why: 'Row vector times matrix.' },
          ]}
          answer={<p>s1 = 2, x2 = 6, x1 = 2 and prices (0, 3/2, 1): the optimum and the shadow prices, read from B⁻¹ alone.</p>}
        />

        <Rail>
          <Takeaway>
            Dual simplex: stay optimal, work towards feasible. Revised
            simplex: carry B⁻¹, not the tableau. A shadow price holds over a
            range of its right-hand side; for plant 2 it is 6 to 18.
          </Takeaway>

          <Trap
            claim="A shadow price of 3/2 means 8 more hours of plant 2, from 12 to 20, are worth 12."
            truth="Only inside the range. From 12 to 18 hours adds 9; beyond 18 plant 3 binds and extra plant 2 hours add nothing. Twenty hours earn 45, not 48."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Plant 3's hours can range from 12 to 24 with the same basis, at a shadow price of 1. What is the best profit at 20 hours?"
          answer="20 is inside the range, so Z = 36 + 1 × (20 − 18) = 38."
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
        lede="Eight claims, each next to the result or the figure that supports it."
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
            Model, then solve at a corner. The simplex method walks the
            corners; duality prices the resources; sensitivity says how far
            the prices hold.
          </Takeaway>

          <SelfCheck
            question="A tableau's Z row has no negative entries, but an artificial variable is basic at value 3. What do you conclude?"
            answer="The problem is infeasible: the method cannot improve further, yet it could only stay this far by keeping a fictitious variable positive. No real point meets every constraint."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below draws and solves two-variable problems with your own profits and limits, steps the simplex method tableau by tableau with either rule and either start, and solves the factory and its dual side by side. Next in the elective is <LessonLink id="integer_programming" />, where the answers must be whole numbers and these LP solutions become bounds.</>}
        settled={[
          'Model a decision as variables, an objective and constraints.',
          'Solve a two-variable LP by its corners.',
          'Find basic feasible solutions and run the simplex method by hand.',
          'Start with Big M or two-phase when the origin is not feasible.',
          'Recognise infeasible, unbounded, tied and degenerate problems.',
          'Write the dual, read shadow prices, and find the range they hold over.',
        ]}
        deferred={[
          {
            k: 'Whole-number answers',
            v: <><LessonLink id="integer_programming" /> uses these LP solutions as bounds inside branch and bound.</>,
          },
          {
            k: 'Curved objectives',
            v: <><LessonLink id="nonlinear_optimisation" /> generalises shadow prices to Lagrange multipliers and the KKT conditions.</>,
          },
          {
            k: 'Further reading',
            v: 'F. S. Hillier and G. J. Lieberman, Introduction to Operations Research, the chapters on linear programming, the simplex method, duality theory and sensitivity analysis. H. A. Taha, Operations Research: An Introduction, the chapters on the simplex method and duality. D. Bertsimas and J. N. Tsitsiklis, Introduction to Linear Optimization, Athena Scientific (1997). G. B. Dantzig, Linear Programming and Extensions, Princeton University Press (1963). E. M. L. Beale, Naval Research Logistics Quarterly 2, 269 (1955). R. G. Bland, Mathematics of Operations Research 2, 103 (1977). V. Klee and G. J. Minty, in Inequalities III (1972). N. Karmarkar, Combinatorica 4, 373 (1984).',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

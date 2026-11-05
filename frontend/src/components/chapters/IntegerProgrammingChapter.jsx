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
import BbFixedCost from './figures/BbFixedCost.jsx'
import BbRounding from './figures/BbRounding.jsx'
import BbTree from './figures/BbTree.jsx'
import BbOrder from './figures/BbOrder.jsx'
import BbCuts from './figures/BbCuts.jsx'
import BbBranchCut from './figures/BbBranchCut.jsx'
import BbKnapsack from './figures/BbKnapsack.jsx'
import './chapters.css'

/**
 * Integer Programming, lesson 2 of the Optimization Problems elective
 * (AICTE: "Modelling for integer programs; Branch and bound; branch and
 * cut").
 *
 * Follows Wolsey, Integer Programming (Wiley, 2nd ed. 2020), Hillier and
 * Lieberman, Introduction to Operations Research (the integer programming
 * chapter), Land and Doig (1960) for branch and bound, Gomory (1958) for
 * cutting planes, and Padberg and Rinaldi (1991) for branch and cut.
 *
 * Builds on linear_programming, which teaches modelling, the graphical
 * method, the simplex tableau and duality. This lesson owns what changes when
 * the answers must be whole numbers.
 *
 *  - 01 whole-number decisions: integer and binary variables, big-M.
 *  - 02 rounding fails, and the LP relaxation as a bound.
 *  - 03 branch and bound, worked as a tree.
 *  - 04 node order: depth-first against best-first.
 *  - 05 Gomory cuts, read off a tableau.
 *  - 06 branch and cut, and what real solvers add.
 *  - 07 the knapsack by dynamic programming, NP-hardness and QUBO.
 *  - 08 the chapter on one page.
 *
 * Every number comes from lib/optimisation/integer.js, which solves every LP
 * exactly in fractions; the chapter test pins them.
 */

const FIGURES = ['fixedcost', 'rounding', 'tree', 'order', 'cuts', 'branchcut', 'knapsack']

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="linear_programming" />: modelling a linear program, the simplex tableau with its slack variables, and reading an optimum off it.</> },
  { k: 'Figures', v: '7, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'An integer program is a linear program whose variables must be whole numbers. Binary variables model yes-or-no decisions, and big-M constraints tie them to the rest of the model.', rests: 'x ≤ M y switches production off when y = 0. With M = 10 the setup model is solved in 3 nodes; a looser M = 40 lifts the LP bound from 22 to 47 (Fig. 1).' },
  { claim: 'Rounding an LP optimum can break a constraint or land far from the integer optimum.', rests: 'The LP optimum (2.25, 3.75) rounds to (2, 4), which needs 5 · 2 + 9 · 4 = 46 > 45. The integer optimum is (0, 5), with 40 (Fig. 2).' },
  { claim: 'The LP relaxation, the same model with whole numbers dropped, gives an upper bound on a maximisation.', rests: '41.25 ≥ 40. With whole-number objective coefficients the bound can be rounded down, to 41.' },
  { claim: 'Branch and bound splits on a fractional variable, solves an LP in each piece, and stops a piece that is infeasible, already whole, or whose bound cannot beat the best answer found.', rests: 'The running example takes 9 nodes: 34, then 37, then 40 are found, and the branch x ≥ 3 is pruned at 39 (Fig. 3).' },
  { claim: 'The order in which nodes are solved changes how many are needed.', rests: 'On the six-item knapsack, depth-first solves 23 nodes and best-first 5 (Fig. 4).' },
  { claim: 'A Gomory cut, read off an optimal tableau, removes the LP optimum and keeps every whole-number point.', rests: 'First cut 4x + 7y ≤ 35. Three cuts move the optimum from 41.25 through 41 and 40.5 to 40 at (0, 5) (Fig. 5).' },
  { claim: 'Branch and cut adds cuts before branching. Better bounds usually mean fewer nodes, but not always.', rests: 'Knapsack, depth-first: 23, 5, 3, 1 nodes for 0 to 3 root cuts. Best-first: 5, 7, 3, 1 (Fig. 6).' },
  { claim: 'Integer programming is NP-hard. Special structure helps: the knapsack has a table method whose cost grows with the capacity.', rests: '6 items, capacity 14: 90 table cells give 27 (Fig. 7).' },
]

export default function IntegerProgrammingChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('integer_programming', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="integer_programming"
        title="Integer Programming"
        lede="Many decisions come in whole numbers: build a plant or not, send three trucks or four, put an item in the bag or leave it out. A linear program cannot say so. This lesson adds the rule that some variables must be whole numbers, shows why that one rule makes problems much harder, and teaches the two methods every solver is built on: branch and bound, and cutting planes."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Model yes-or-no decisions with binary variables and big-M constraints.</li>
            <li>Explain why rounding an LP optimum fails, and use the LP relaxation as a bound.</li>
            <li>Run branch and bound by hand and say why each node is branched, pruned or closed.</li>
            <li>Compare depth-first and best-first node orders.</li>
            <li>Derive a Gomory cut from a simplex tableau.</li>
            <li>Describe branch and cut and what modern solvers add to it.</li>
            <li>Solve a knapsack by dynamic programming, and say what NP-hard means for integer programs.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-integers') && (
      <Part
        id="part-integers"
        index={1}
        eyebrow="Whole-number decisions"
        title="When a fraction is not an answer"
        lede="An integer program is a linear program in which some or all variables must take whole-number values."
      >
        <Split>
        <Prose>
          <p>
            In <LessonLink id="linear_programming" /> every variable could take
            any value in a range. That suits litres of fuel or hours of machine
            time. It does not suit trucks, people or factories. Half a truck is
            not a plan.
          </p>
          <p>
            An <b>integer program</b> adds one rule to a linear program: some
            variables must be whole numbers. If every variable must be whole it
            is a pure integer program; if only some must, it is a mixed integer
            program.
          </p>
          <p>
            A <b>binary variable</b> is a whole number that can only be 0 or 1.
            It models a yes-or-no decision: y = 1 means &quot;build it&quot;, y = 0
            means &quot;do not&quot;. Binary variables are what make integer
            programs useful, because they let a linear model make choices.
          </p>
          <p>
            To connect a choice to an amount, use a <b>big-M constraint</b>.{' '}
            Suppose a production line costs 20 to set up and makes x units. With
            y binary, write
          </p>
          <MathText value="x \le M y, \qquad \text{cost} = 20 y" display />
          <p>
            If y = 0 the constraint forces x = 0. If y = 1 it allows x up to M,
            and the setup is paid. M must be at least the largest x you could
            ever want, or it would forbid real plans. Any M at least that large
            gives the same integer answer.
          </p>
          <p>
            The same trick builds other logic. &quot;Either x ≤ 4 or y ≤ 4&quot;
            becomes x ≤ 4 + M z and y ≤ 4 + M(1 − z) with z binary: whichever
            value z takes, one of the two is enforced. &quot;If line 1 is set up,
            line 2 must be too&quot; becomes y<sub>1</sub> ≤ y<sub>2</sub>.
          </p>
          <p>
            But the size of M is not harmless. Fig. 1 shows what the methods of
            this lesson see when y may be a fraction: the setup charge becomes a
            ramp, 20x/M, instead of a step. A large M makes the ramp nearly flat,
            and the model looks cheaper than it is.
          </p>
        </Prose>

        <Figure
          id="fixedcost"
          label="A setup charge: a step for the integer model, a ramp for its relaxation"
          caption="The solid step is the setup charge of product 1 in the integer model: 0 if nothing is made, 20 as soon as anything is. The dashed ramp is what the LP relaxation pays when y may be a fraction: 20x/M. Choose M = 10, the smallest valid value: the LP bound is 22 and the integer answer 20, found in 3 nodes. Choose M = 40: the ramp flattens, the bound rises to 47 and the search takes 7 nodes. Every M here gives the same answer; only the bound gets worse."
        >
          <BbFixedCost />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A setup cost with big-M"
          question="Product 1 earns 4 a unit and costs 20 to set up; product 2 earns 5 a unit and costs 40 to set up. At most 10 of each and 12 in all can be made. With M = 10, what does the LP relaxation choose, and what is the integer answer?"
          steps={[
            { do: 'Variables x₁, x₂ (units) and y₁, y₂ (setups, binary); maximise 4x₁ + 5x₂ − 20y₁ − 40y₂.', why: 'Profit minus setup costs.' },
            { do: 'Constraints x₁ + x₂ ≤ 12, x₁ ≤ 10y₁, x₂ ≤ 10y₂.', why: 'The shared limit and the two big-M links.' },
            { do: 'LP relaxation: x = (10, 2), y = (1, 1/5), value 40 + 10 − 20 − 8 = 22.', why: 'Making 2 units of product 2 needs only y₂ = 2/10, so only a fifth of its setup is paid.' },
            { do: 'Integer: setting up line 2 for 2 units costs 40 to earn 10. Make 10 of product 1 only: 40 − 20 = 20.', why: 'y₂ must be 0 or 1, and 1 does not pay.' },
          ]}
          answer={<p>The relaxation reports 22 by paying a fifth of a setup. The integer answer is 20: product 1 only. Branch and bound finds it in 3 nodes.</p>}
        />

        <Rail>
          <Takeaway>
            An integer program is an LP with whole-number variables. Binary
            variables model choices; x ≤ M y links an amount to a choice. Use
            the smallest M that is valid: a larger M gives the same answer and
            a weaker relaxation.
          </Takeaway>

          <Trap
            claim="Big-M just needs to be big, so pick a million to be safe."
            truth="Any valid M gives the same integer answer, but the relaxation pays only 20x/M of each setup. With M = 40 the bound here rises from 22 to 47, and every method in this lesson leans on that bound."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Three warehouses can be opened, and at most two may be. With binary y₁, y₂, y₃, write that constraint, and the rule that warehouse 3 may open only if warehouse 1 does."
          answer="y₁ + y₂ + y₃ ≤ 2, and y₃ ≤ y₁. If y₁ = 0 the second forces y₃ = 0; if y₁ = 1 it allows y₃ to be either."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-relaxation') && (
      <Part
        id="part-relaxation"
        index={2}
        eyebrow="Rounding and the bound"
        title="Solve the LP and round? Not safely"
        lede="Dropping the whole-number rule gives a linear program that is easy to solve. Its answer is a bound, not an answer."
      >
        <Split>
        <Prose>
          <p>
            The running example of this lesson: maximise
          </p>
          <MathText value="z = 5x + 8y \quad\text{subject to}\quad x + y \le 6,\;\; 5x + 9y \le 45,\;\; x, y \ge 0 \text{ whole}" display />
          <p>
            Drop the word &quot;whole&quot; and the result is the <b>LP
            relaxation</b>. Its optimum is the corner where both constraints
            meet: (2.25, 3.75), with z = 41.25.
          </p>
          <p>
            The obvious move is to round. The nearest whole point is (2, 4), but
            5 · 2 + 9 · 4 = 46, which breaks the second constraint. Of the four
            roundings, (2, 3) gives 34 and (3, 3) gives 39; the other two are
            infeasible. The true integer optimum is (0, 5), with z = 40. It is
            not next to the LP point at all.
          </p>
          <p>
            What the relaxation does give is a <b>bound</b>. Every whole-number
            point is also a point of the relaxation, so no whole-number point
            can score more than the LP optimum. For a maximisation:
          </p>
          <MathText value="z_{\text{integer}} \;\le\; z_{\text{LP}}" display />
          <p>
            Here 40 ≤ 41.25. When every objective coefficient is a whole number,
            every whole-number point scores a whole number, so the bound can be
            rounded down: the answer is at most 41. The difference between the
            bound and the answer, here 1.25, is the <b>integrality gap</b>.
          </p>
          <p>
            Sometimes the gap is zero for a reason. In an assignment problem,
            each worker gets one job and each job one worker, and the LP
            relaxation always has a whole-number optimum. Its constraint matrix
            has a property called total unimodularity, so the simplex method
            lands on whole numbers without being told to.
          </p>
        </Prose>

        <Figure
          id="rounding"
          label="Rounding the LP optimum"
          caption="The shaded region is the LP relaxation; the grey dots are its 25 whole-number points. The square is the LP optimum (2.25, 3.75). Crosses mark roundings that break a constraint, (2, 4) and (3, 4); rings mark the two that do not, (2, 3) and (3, 3), worth 34 and 39. The double ring is the integer optimum (0, 5), worth 40, on the far side of the region."
        >
          <BbRounding />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="An assignment that needs no branching"
          question="Three workers take 9, 2, 7 / 6, 4, 3 / 5, 8, 1 hours on jobs 1, 2, 3. Assign one job each to minimise total time, solving only the LP relaxation."
          steps={[
            { do: 'Variables xᵢⱼ = 1 if worker i does job j; each row and each column of x sums to 1.', why: 'One job per worker, one worker per job.' },
            { do: 'Solve the relaxation with 0 ≤ xᵢⱼ ≤ 1: worker 1 to job 2, worker 2 to job 1, worker 3 to job 3.', why: 'The simplex optimum is already whole.' },
            { do: 'Total 2 + 6 + 1 = 9 hours.', why: 'Checking all 6 assignments by hand also gives 9 as the least.' },
          ]}
          answer={<p>The LP relaxation is the answer, 9 hours, and branch and bound stops at the root: one node. Assignment, transport and network-flow problems all have this property.</p>}
        />

        <Rail>
          <Takeaway>
            Never round an LP optimum and call it done. Use the relaxation as a
            bound: z integer ≤ z LP for a maximisation, rounded down when the
            objective coefficients are whole numbers.
          </Takeaway>

          <Trap
            claim="The integer optimum is one of the roundings of the LP optimum."
            truth="Here the roundings are (2, 3), (2, 4), (3, 3) and (3, 4). Two are infeasible and the best feasible one scores 39. The optimum (0, 5) is not among them."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A maximisation with whole-number objective coefficients has LP relaxation value 87.6. You have found a whole-number solution worth 87. Is it optimal?"
          answer="Yes. Every whole-number point scores a whole number at most 87.6, so at most 87. A solution worth 87 meets the bound."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-branch-bound') && (
      <Part
        id="part-branch-bound"
        index={3}
        eyebrow="Branch and bound"
        title="Split on a fraction, and solve each half"
        lede="Branch and bound searches a tree of smaller problems, using LP bounds to skip most of it."
      >
        <Split>
        <Prose>
          <p>
            <b>Branch and bound</b> (Land and Doig, 1960) starts from the LP
            relaxation. If its optimum has a variable with a fractional value,
            say x = 2.25, then no whole-number solution has x strictly between 2
            and 3. So split the problem into two: one with x ≤ 2, one with
            x ≥ 3. Together they contain every whole-number point, and neither
            contains (2.25, 3.75). This is <b>branching</b>.
          </p>
          <p>
            Each piece is a node of a tree. Solve its LP relaxation, then one of
            four things happens:
          </p>
          <ul>
            <li>The LP is infeasible. Close the node: nothing is in it.</li>
            <li>The LP optimum is whole. It is a candidate. If it beats the best found so far, called the <b>incumbent</b>, it becomes the incumbent. Close the node.</li>
            <li>The LP value cannot beat the incumbent. Close the node: this is <b>pruning by bound</b>.</li>
            <li>Otherwise, branch again on a fractional variable.</li>
          </ul>
          <p>
            The search ends when no node is open. The incumbent is then
            optimal, because every closed node either held nothing better or
            was searched.
          </p>
          <p>
            Fig. 3 runs this on the running example, depth-first with the down
            branch (x ≤ 2) first. The first whole point found is (2, 3), worth 34.
            Two more improve it, to 37 and then 40. The last node, x ≥ 3, has LP
            value 39, below the incumbent 40, so it is pruned without branching.
            Nine LP solves prove that 40 is optimal.
          </p>
        </Prose>

        <Figure
          id="tree"
          label="Branch and bound on the running example"
          caption="Drag the slider through the 9 nodes. Left: the tree, each box holding its LP value; a filled box is a whole-number solution, a dashed box was pruned by bound, a dotted grey box was infeasible, and the outlined box is the node just solved. Right: that node's region, the original polygon cut down by the branches on the way to it, with its LP point. At node 3, (2, 3) becomes the incumbent at 34; at node 7, (0, 5) at 40. Node 9, x ≥ 3, scores 39 and is pruned."
        >
          <BbTree />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The first branches by hand"
          question="Follow the tree from the root to the first incumbent."
          steps={[
            { do: 'Root: LP optimum (2.25, 3.75), z = 41.25. x is fractional: branch on it.', why: 'x ≤ 2 or x ≥ 3.' },
            { do: 'Node x ≤ 2: the optimum moves to (2, 35/9) ≈ (2, 3.89), z = 41.11. Now y is fractional.', why: 'With x = 2, 9y ≤ 35 gives y = 35/9.' },
            { do: 'Node x ≤ 2, y ≤ 3: optimum (2, 3), z = 34. Whole: the first incumbent.', why: 'Both variables are whole numbers.' },
            { do: 'Node x ≤ 2, y ≥ 4: optimum (1.8, 4), z = 41. It beats 34, so branch on x.', why: '5x + 36 ≤ 45 gives x = 1.8.' },
          ]}
          answer={<p>The search continues to (1, 4.44) at 40.56, then (1, 4) at 37 and (0, 5) at 40. The branch x ≤ 2, y ≥ 4, x ≥ 2 is infeasible, and the root's other half, x ≥ 3, is pruned at 39.</p>}
        />

        <Rail>
          <Takeaway>
            Branch on a fractional variable: x ≤ ⌊v⌋ or x ≥ ⌈v⌉. Close a node if
            it is infeasible, whole, or its bound cannot beat the incumbent.
            When no node is open, the incumbent is optimal.
          </Takeaway>

          <RealWorld title="Where it runs">
            Every commercial and open-source integer programming solver is built
            on branch and bound. Airlines schedule crews with it, grid operators
            decide which power stations to switch on, and chip designers place
            components with it.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="The incumbent is worth 40. A node has LP value 40.56. Can it be pruned, if every objective coefficient is a whole number?"
          answer="Yes. Every whole-number point in it scores a whole number at most 40.56, so at most 40, which cannot beat 40. With fractional coefficients it could not be pruned: something between 40 and 40.56 might exist."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-node-order') && (
      <Part
        id="part-node-order"
        index={4}
        eyebrow="Node order"
        title="Which open node next?"
        lede="Branch and bound is correct in any order. How fast it finishes depends heavily on the order."
      >
        <Split>
        <Prose>
          <p>
            The 0-1 <b>knapsack</b> is the classic test: six items, each with a
            weight and a value, and a bag that holds weight 14. Choose items to
            carry the most value. The items, as (weight, value), are (4, 9),
            (3, 6), (2, 4), (6, 10), (7, 12) and (6, 10).
          </p>
          <p>
            Its LP relaxation has a simple solution: rank the items by value per
            unit of weight and fill the bag in that order, taking a fraction of
            the first item that does not fit. Items 1, 2 and 3 fill weight 9;
            then 5/7 of item 5 fills the rest. That is worth 27.57, the root
            bound. The best whole choice is items 1, 2 and 5: weight 14, value 27.
          </p>
          <p>
            <b>Depth-first</b> order always solves the newest node: go down one
            branch until it closes, then back up. It needs little memory and
            finds whole solutions quickly. On this knapsack, with the down
            branch first, it starts by leaving item 5 out, and works through
            that whole half of the tree, finding 19 and then 25, before it tries
            putting item 5 in. That is where 27 is. It takes 23 nodes, and the
            optimum is the very last.
          </p>
          <p>
            <b>Best-first</b> order always solves the open node with the highest
            bound. It goes where the most value could still be. Here it tries
            item 5 at its third node, finds 27, and prunes everything else: 5
            nodes. Its cost is memory, since it may hold many open nodes at once.
          </p>
          <p>
            Real solvers mix the two: dive depth-first to find a good incumbent
            early, then switch to best-first to prove it optimal.
          </p>
        </Prose>

        <Figure
          id="order"
          label="The same knapsack, two node orders"
          caption="Each box is one LP solved; filled boxes are whole solutions, dashed boxes were pruned by bound and dotted grey boxes were infeasible. Depth-first: 23 nodes, with the optimum 27 found at node 23, after 19 and 25. Switch to best-first: 5 nodes, with 27 found at node 3. Both prove the same answer."
        >
          <BbOrder />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The knapsack root"
          question="Compute the root bound of the knapsack and say which variable best-first branches on."
          steps={[
            { do: 'Value per weight: 2.25, 2, 2, 1.67, 1.71, 1.67 for items 1 to 6.', why: '9/4, 6/3, 4/2, 10/6, 12/7, 10/6.' },
            { do: 'Take items 1, 2, 3: weight 9, value 19. Room left: 5.', why: 'The three best ratios.' },
            { do: 'Next is item 5 (ratio 1.71), weight 7: take 5/7 of it, value 12 · 5/7 = 8.57.', why: 'Only 5 units of room remain.' },
            { do: 'Bound 19 + 8.57 = 27.57. Item 5 is fractional, so branch on it.', why: 'It is the only fractional variable.' },
          ]}
          answer={<p>The root bound is 27.57, so no whole choice beats 27. Best-first solves both children, finds 27 with item 5 in, and prunes the rest against it.</p>}
        />

        <Rail>
          <Takeaway>
            Depth-first: little memory, quick incumbents, can wander far.
            Best-first: highest bound next, fewest nodes, more memory. Solvers
            dive first, then go best-first.
          </Takeaway>

          <Trap
            claim="Branch and bound is a smart search, so its run time is predictable."
            truth="The same 6-item problem took 5 nodes or 23 depending only on the order. In the worst case branch and bound can visit a number of nodes that doubles with every added binary variable."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Best-first's last two nodes have LP values 27.33 and 27. Why are both pruned once 27 is found?"
          answer="Values are whole numbers, so neither can hold more than 27, which does not beat the incumbent 27. A tie is not an improvement."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-cuts') && (
      <Part
        id="part-cuts"
        index={5}
        eyebrow="Cutting planes"
        title="Shave the region without losing a whole point"
        lede="Instead of splitting the problem, add a constraint that removes the fractional optimum and no whole-number point."
      >
        <Split>
        <Prose>
          <p>
            A <b>cutting plane</b>, or cut, is an extra linear constraint that
            every whole-number solution satisfies but the current LP optimum
            does not. Adding it shrinks the relaxation, so the next LP optimum
            is closer to the integer answer.
          </p>
          <p>
            Gomory (1958) showed how to read a cut off the final simplex
            tableau. Take a row whose basic variable is fractional:
          </p>
          <MathText value="x_B + \sum_j a_j v_j = b" display />
          <p>
            where the v<sub>j</sub> are the non-basic variables, all zero at the
            LP optimum, and b is fractional. Write f(a) for the fractional part
            of a, the amount by which a exceeds the whole number at or below it:
            f(2.25) = 0.25 and f(−0.25) = 0.75. Gomory&apos;s cut is
          </p>
          <MathText value="\sum_j f(a_j)\, v_j \;\ge\; f(b)" display />
          <p>
            Every whole-number point satisfies it, because moving the whole
            parts to one side leaves a whole number on the left, so the
            fractional parts on the right must make up at least f(b). At the LP
            optimum every v<sub>j</sub> is 0 and the left side is 0, less than
            f(b) &gt; 0. So the cut removes the optimum.
          </p>
          <p>
            On the running example three cuts are enough. The LP value falls
            from 41.25 to 41, then 40.5, then 40, where the LP optimum is (0, 5):
            whole, and so optimal.
          </p>
        </Prose>

        <Figure
          id="cuts"
          label="Gomory cuts on the running example"
          caption="Choose how many cuts are added. The dashed lines are the cuts and the darker region is what remains of the relaxation; every grey whole-number point survives. One cut, 4x + 7y ≤ 35, moves the LP optimum from (2.25, 3.75) to (2.33, 3.67) at 41. Two cuts: (2.5, 3.5) at 40.5. Three cuts: (0, 5) at 40, a whole point, so the LP now solves the integer program."
        >
          <BbCuts />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The first cut, from the tableau"
          question="At the LP optimum the tableau row for x is x + (9/4)s₁ − (1/4)s₂ = 9/4, where s₁ = 6 − x − y and s₂ = 45 − 5x − 9y are the slacks. Derive the Gomory cut in x and y."
          steps={[
            { do: 'Fractional parts: f(9/4) = 1/4 for the s₁ coefficient and for the right side, f(−1/4) = 3/4 for s₂.', why: '−1/4 is 3/4 above −1.' },
            { do: 'Cut: (1/4)s₁ + (3/4)s₂ ≥ 1/4, or s₁ + 3s₂ ≥ 1.', why: 'Multiply by 4.' },
            { do: '(6 − x − y) + 3(45 − 5x − 9y) ≥ 1 gives 141 − 16x − 28y ≥ 1.', why: 'Substitute the slacks.' },
            { do: '16x + 28y ≤ 140, or 4x + 7y ≤ 35.', why: 'Divide by 4.' },
            { do: 'Check: 4 · 2.25 + 7 · 3.75 = 35.25 > 35, so (2.25, 3.75) is cut off; (0, 5) gives 35 and (3, 3) gives 33.', why: 'It removes the LP optimum and keeps whole points.' },
          ]}
          answer={<p>The cut is 4x + 7y ≤ 35. The next two are 3x + 5y ≤ 25 and 2x + 3y ≤ 15, after which the LP optimum is (0, 5).</p>}
        />

        <Rail>
          <Takeaway>
            A Gomory cut Σ f(aⱼ) vⱼ ≥ f(b) is read off a tableau row with a
            fractional right side. It removes the LP optimum and keeps every
            whole-number point. Repeating it converges, but it can take many
            cuts.
          </Takeaway>

          <Trap
            claim="Cutting planes alone solve integer programs efficiently."
            truth="Gomory proved pure cutting converges, but in practice the cuts get weaker and the tableau numbers get large. Three cuts suffice here; on real problems pure cutting can stall for thousands of rounds. Solvers combine cuts with branching."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Why must the slack variables be whole numbers for this cut to be valid, and why are they here?"
          answer="The argument moves whole parts across and needs every vⱼ to be a whole number at every candidate point. The slacks are 6 − x − y and 45 − 5x − 9y: whole numbers whenever x and y are, because all the data are whole numbers."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-branch-cut') && (
      <Part
        id="part-branch-cut"
        index={6}
        eyebrow="Branch and cut"
        title="Cut first, then branch"
        lede="Branch and cut adds cutting planes to branch and bound, at the root and in the tree, to tighten every bound it relies on."
      >
        <Split>
        <Prose>
          <p>
            <b>Branch and cut</b> (Padberg and Rinaldi, 1991) is branch and bound
            with cuts added along the way. A tighter LP means a lower bound at
            every node, and a lower bound means more nodes are pruned.
          </p>
          <p>
            Fig. 6 adds Gomory cuts at the root of the knapsack before
            branching. The root bound falls from 27.57 to 27.33 with one cut,
            and to 27 with two. Depth-first then needs 23, 5 and 3 nodes. A third
            cut makes the root LP whole, and branching is not needed at all.
          </p>
          <p>
            Cuts do not always help. With best-first order one cut makes the
            search slower, 7 nodes instead of 5, because the cut changes which
            fractional variables appear and so which branches are made. A
            better bound is a better guarantee, not a promise of a smaller tree.
          </p>
          <p>
            Modern solvers add much more. <b>Presolve</b> tightens bounds and
            removes redundant constraints before the search starts. Primal
            <b> heuristics</b> look for good whole solutions early, to prune
            sooner. They use many families of cuts besides Gomory&apos;s, choose
            branching variables by testing which branch moves the bound most,
            and run the tree in parallel. None of this changes the worst case;
            it changes how often the worst case shows up.
          </p>
        </Prose>

        <Figure
          id="branchcut"
          label="Branch and cut on the knapsack"
          caption="For 0 to 3 Gomory cuts at the root, the filled bars count depth-first nodes and the outlined bars best-first nodes; the root bound is printed under each pair. Depth-first falls 23, 5, 3, 1 as the bound falls 27.57, 27.33, 27, 27. Best-first goes 5, 7, 3, 1: one cut makes it worse before more cuts make it better."
        >
          <BbBranchCut />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="What a cut is worth"
          question="Depth-first on the knapsack solves 23 nodes with no cuts. With two root cuts the root LP value is 27 and it solves 3. Why so few?"
          steps={[
            { do: 'Without cuts, the first dive leaves item 5 out. The best whole solutions in that half are 19 and 25.', why: 'Down branch first, at every level.' },
            { do: 'Nodes in that half have bounds up to 27.33. Above an incumbent of 25, each could hold 26 or 27, so each must be opened.', why: 'Pruning needs the bound, rounded down, to be at most the incumbent.' },
            { do: 'With two cuts the root LP moves to a different point, and its first child is already the whole solution 27.', why: 'The cuts changed both the bound and the branch.' },
            { do: 'The other child has LP value 26.78, which holds at most 26: pruned. Three nodes in all.', why: 'Nothing left can beat 27.' },
          ]}
          answer={<p>The cuts brought the bound down to the answer, so the first whole solution found was also proved optimal. Without them, the search spent 21 of its 23 nodes in a half whose best is 25.</p>}
        />

        <Rail>
          <Takeaway>
            Branch and cut = branch and bound + cutting planes. Cuts lower the
            bounds, which usually prunes more, but can change the tree for the
            worse. Real solvers add presolve, heuristics and smarter branching.
          </Takeaway>

          <RealWorld title="Solvers you can use">
            Open-source solvers such as HiGHS, CBC and SCIP and commercial ones
            such as Gurobi and CPLEX all implement branch and cut. A model
            written once in a modelling language can be handed to any of them.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="A cut lowers the root bound but the node count goes up. Does that mean the cut was invalid?"
          answer="No. A valid cut never removes a whole-number point, and the answer is unchanged. It changed the LP optima and so the branching choices. Best-first on the knapsack shows exactly this: 5 nodes become 7 with one cut."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-knapsack') && (
      <Part
        id="part-knapsack"
        index={7}
        eyebrow="Knapsack and hardness"
        title="A table instead of a tree, and the limits of both"
        lede="Some integer programs have structure a general method ignores. None of them, as far as anyone knows, can all be solved fast."
      >
        <Split>
        <Prose>
          <p>
            The knapsack has a method that needs no LP at all: <b>dynamic
            programming</b>. Let best(i, w) be the most value you can carry
            using only the first i items with weight at most w. Item i is either
            left out, giving best(i − 1, w), or put in, giving best(i − 1, w − wᵢ)
            + vᵢ when it fits. Take the larger. Fill the table row by row, and
            the bottom-right cell is the answer.
          </p>
          <p>
            For six items and capacity 14 that is 6 × 15 = 90 cells, each one
            comparison. The corner is 27, and tracing back which cells changed
            recovers items 1, 2 and 5.
          </p>
          <p>
            That looks fast, but the table has one column per unit of capacity.
            A capacity written in 30 binary digits needs about a billion
            columns. The cost grows with the size of the numbers, not with the
            length of their description. Such a method is called
            <b> pseudo-polynomial</b>.
          </p>
          <p>
            In general, integer programming is <b>NP-hard</b>: no method is
            known that solves every instance in time polynomial in its size, and
            finding one would solve every problem in NP fast (see{' '}
            <LessonLink id="complexity_classes" />). That is why solvers rely on
            bounds, cuts and good luck rather than a guarantee.
          </p>
          <p>
            It is also why integer problems are a target for quantum methods.
            A 0-1 program can be rewritten as a <b>QUBO</b>, a quadratic
            unconstrained binary optimisation: move each constraint into the
            objective as a squared penalty. The knapsack&apos;s capacity becomes
            P(Σ wᵢxᵢ + s − 14)², with the slack s written in 4 bits, since it
            must reach 14: 6 + 4 = 10 binary variables. QUBOs are what QAOA and
            quantum annealers take as input; <LessonLink id="optimisation_applications" />{' '}
            tests them honestly against classical solvers.
          </p>
        </Prose>

        <Figure
          id="knapsack"
          label="The knapsack by dynamic programming"
          caption="Row i, column w holds the best value using the first i items, labelled (weight, value), with total weight at most w. Each cell is the larger of the cell above (leave the item out) and the cell above and wᵢ to the left plus vᵢ (put it in). The outlined cells trace the answer back from the corner, 27: wherever a cell differs from the one above, that item is in. Items 1, 2 and 5; 90 cells in all."
        >
          <BbKnapsack />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="One row of the table"
          question="Row 1 uses only item 1, weight 4 and value 9. Fill it, then compute best(2, 7) with item 2 (weight 3, value 6)."
          steps={[
            { do: 'Row 1: 0 for w = 0 to 3, then 9 for w = 4 to 14.', why: 'Item 1 fits once w ≥ 4.' },
            { do: 'best(2, 7) = max(best(1, 7), best(1, 7 − 3) + 6) = max(9, 9 + 6).', why: 'Leave item 2 out, or put it in.' },
            { do: 'best(2, 7) = 15.', why: 'Both items fit in weight 7.' },
          ]}
          answer={<p>Each cell is one comparison of two cells in the row above. The full table is 6 × 15 = 90 cells, and its corner is 27.</p>}
        />

        <Rail>
          <Takeaway>
            The knapsack has a pseudo-polynomial table method: n × (W + 1)
            cells. Integer programming in general is NP-hard. Writing a 0-1
            program as a QUBO puts constraints into penalties, which is the
            form quantum optimisers take.
          </Takeaway>

          <Trap
            claim="The knapsack table runs in polynomial time, so the knapsack is easy."
            truth="The table has W + 1 columns, and W can be exponentially large compared with the number of digits used to write it. The knapsack is NP-hard; the table is only fast when the capacity is small."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="How many cells would the table need for 50 items and capacity 1,000?"
          answer="50 × 1,001 = 50,050 cells: easy. Capacity 10¹² would need 50 × (10¹² + 1) cells, out of reach, although the problem is written down just as briefly."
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
            Integer programs are LPs with whole-number variables. Solve the
            relaxation for a bound, branch on fractions, prune by bound, and
            cut to tighten. When structure allows, use a special method like the
            knapsack table.
          </Takeaway>

          <SelfCheck
            question="A branch-and-bound search has incumbent 120 and three open nodes with LP values 119.5, 121.2 and 120.0, all objective coefficients whole. Which nodes must still be solved further?"
            answer="Only the one at 121.2, which might hold 121. The node at 119.5 holds at most 119 and the node at 120.0 at most 120; neither can beat 120."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below has three benches: the running example on the plane, with its roundings and the branch-and-bound regions; a tree you step through in depth-first or best-first order, on the example or the knapsack; and Gomory cuts added one at a time. Next in the course is <LessonLink id="nonlinear_optimisation" />, where the objective and the constraints are no longer straight lines.</>}
        settled={[
          'Model choices with binary variables and big-M, with the smallest valid M.',
          'Use the LP relaxation as a bound, and say why rounding fails.',
          'Run branch and bound: branch, close as infeasible or whole, prune by bound.',
          'Compare depth-first and best-first orders.',
          'Derive a Gomory cut from a tableau row.',
          'Describe branch and cut and what solvers add.',
          'Solve a knapsack by dynamic programming, and explain NP-hard and pseudo-polynomial.',
        ]}
        deferred={[
          {
            k: 'Quantum solvers',
            v: <>Writing integer problems as QUBOs and testing QAOA and annealing against classical solvers is <LessonLink id="optimisation_applications" />; the algorithms are <LessonLink id="qaoa" /> and <LessonLink id="adiabatic_computing" />.</>,
          },
          {
            k: 'Why no method is fast on everything',
            v: <>NP-hardness and what quantum computers are and are not expected to do about it: <LessonLink id="complexity_classes" />.</>,
          },
          {
            k: 'Further reading',
            v: 'L. A. Wolsey, Integer Programming, 2nd ed., Wiley (2020): the formulations, branch-and-bound and cutting-plane chapters. F. S. Hillier and G. J. Lieberman, Introduction to Operations Research, McGraw-Hill: the integer programming chapter. A. H. Land and A. G. Doig, An automatic method of solving discrete programming problems, Econometrica (1960). R. E. Gomory, Outline of an algorithm for integer solutions to linear programs, Bulletin of the AMS (1958). M. Padberg and G. Rinaldi, A branch-and-cut algorithm for the resolution of large-scale symmetric traveling salesman problems, SIAM Review (1991).',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

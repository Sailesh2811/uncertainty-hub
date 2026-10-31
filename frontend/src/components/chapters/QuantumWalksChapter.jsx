import SectionRail from '../SectionRail.jsx'
import LessonLink from '../LessonLink.jsx'
import MathText from '../MathText.jsx'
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
  Row,
} from './Chapter.jsx'
import { useChapterPage } from './useChapterPage.js'
import QwClassicalSpread from './figures/QwClassicalSpread.jsx'
import QwCoinShift from './figures/QwCoinShift.jsx'
import QwOneStep from './figures/QwOneStep.jsx'
import QwInterference from './figures/QwInterference.jsx'
import QwSpreadScaling from './figures/QwSpreadScaling.jsx'
import QwContinuous from './figures/QwContinuous.jsx'
import QwSearchTrace from './figures/QwSearchTrace.jsx'
import QwHittingTime from './figures/QwHittingTime.jsx'
import SearchRecap from './figures/SearchRecap.jsx'
import './chapters.css'

/**
 * Quantum walks, lesson 4 of the Advanced Quantum Algorithms elective
 * (AICTE, 2026-10), written as an advanced chapter.
 *
 * Every earlier advanced chapter answered one question with a fixed circuit:
 * a ground state energy, a good graph coloring. This one is about a
 * mechanism, interference reshaping where a walker ends up, and it is built
 * around three running examples that each earn their place rather than
 * varying for variety's sake.
 *
 *  - A one-dimensional line, walked by a single coin qubit, parts 1 to 5.
 *    Small enough to walk by hand for 2 or 3 steps, and the only place in
 *    the chapter where "quantum" and "classical" can be compared entry by
 *    entry rather than by eye.
 *  - A short 9-node path, part 6, for the continuous-time construction: no
 *    coin, evolution generated directly by the graph's own adjacency
 *    matrix, the same U(t) = e^{-iHt} the Hamiltonian simulation chapter
 *    built a circuit for, evaluated here in closed form instead.
 *  - The complete graph, at several sizes, parts 7 and 8, for the search
 *    construction: the one graph on which the continuous-time search
 *    Hamiltonian has a clean, symmetric answer, which is what lets its
 *    hitting time be measured honestly against the classical one.
 *
 * Every number in every figure comes from lib/quantum/quantumWalk.js:
 * amplitude propagation for the discrete walk, and a from-scratch
 * eigendecomposition (Jacobi rotations) for the continuous one, never a
 * quoted asymptotic formula standing in for a computed result.
 *
 * Voice: as the rest of the course. Short sentences, plain words, no em
 * dashes anywhere a reader sees.
 */

const FIGURES = [
  'classical', 'coinshift', 'onestep', 'interference',
  'scaling', 'continuous', 'search', 'hitting', 'catalogue',
]

/* The closing recap, one row per part: what the part claimed and what that
   claim rests on. Plain strings, because the recap is read as sentences. */
const RECAP = [
  { part: 1, claim: 'A classical random walk spreads with the square root of the step count.', basis: 'Each step is an independent displacement of variance 1, and independent variances add, so the variance after t steps is t.' },
  { part: 2, claim: 'A quantum walk on a line needs a coin qubit beside the position register.', basis: 'A shift that used a coin outcome and then discarded it would not be reversible, and a circuit can only apply unitary operations.' },
  { part: 3, claim: 'The Hadamard walk from coin |0⟩ matches the classical walk for two steps and differs at step 3: P(-1) is 5/8 against 3/8.', basis: 'At step 3 the coin mixes two amplitudes that met at position 0, and the coin |1⟩ part cancels exactly.' },
  { part: 4, claim: 'After many steps the distribution is two unequal peaks near the edges, not a bell curve.', basis: 'Interference between paths keeps favouring one side for a given starting coin. Starting from |1⟩ mirrors the picture.' },
  { part: 5, claim: 'The quantum spread grows linearly in the step count, the classical one as its square root.', basis: 'Both standard deviations are computed from the distributions themselves, at every step count from 1 to 60.' },
  { part: 6, claim: 'A continuous-time walk has no coin. It applies U(t) = e^(-iAt), with the adjacency matrix A as the Hamiltonian.', basis: 'A is real and symmetric, so it is Hermitian, and e^(-iHt) is unitary for any Hermitian H.' },
  { part: 7, claim: 'On the complete graph, H = -A/n - |m⟩⟨m| moves probability from 1/n to almost 1 on the marked node.', basis: 'The symmetry keeps the evolution in a two dimensional subspace, and the figure diagonalises H exactly.' },
  { part: 8, claim: 'The search time grows like the square root of n, against n - 1 for a classical walk: a quadratic speedup, not an exponential one.', basis: 'Peak times measured at seven graph sizes, against the classical hitting time of exactly n - 1 steps.' },
]

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="superposition" />, <LessonLink id="single_gates" /> for unitary operators, <LessonLink id="multi_qubit_system" />, and <LessonLink id="grovers_algorithm" /> for the speedup a walk search is measured against. <LessonLink id="hamiltonian_simulation" />, earlier in this elective, helps with part 06 but is not required</> },
  { k: 'Figures', v: '9: eight live figures computed from a line, a path and the complete graph, and a one page recap' },
  { k: 'Practice', v: 'One worked example, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

export default function QuantumWalksChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('quantum_walks', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="quantum_walks"
        title="Quantum Walks"
        lede="Take the most ordinary random process there is, a coin flip deciding a step left or right, and replace the coin with a qubit. Nothing about the mechanics looks dramatic at first. What comes out is a walker that spreads over positions in a shape no classical coin could ever produce, and that shape is the working part behind several genuine quantum speedups."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Explain why a coin qubit, not a classical coin, is what keeps a quantum walk's shift reversible.</li>
            <li>Walk a Hadamard coin walk by hand for a few steps, and say exactly where it first disagrees with the classical one.</li>
            <li>Read a standard deviation growing linearly in step count off a figure, against a classical square root.</li>
            <li>Build a continuous-time walk with no coin at all, straight from a graph's adjacency matrix.</li>
            <li>State the quadratic speedup a quantum walk search gets on the complete graph, and why it is not exponential.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-problem') && (
      <Part
        id="part-problem"
        index={1}
        eyebrow="The baseline"
        title="A fair coin, walked many times"
        lede="No quantum anything yet. The classical random walk is the yardstick every later figure in this chapter is measured against."
      >
        <Split>
        <Prose>
          <p>
            <LessonLink id="grovers_algorithm" /> found a marked item among N
            with about root N queries, by rotating a state step by step. This
            lesson reaches a speedup of the same size by a different
            mechanism: a walker whose position spreads by interference. It
            starts with the classical walk it will be compared against.
          </p>
          <p>
            A random walk is the simplest process there is: start at position
            0, flip a fair coin, move one step left or right depending on the
            result, and repeat. After t steps the walker's position is the sum
            of t independent, identically distributed steps of size +1 or -1,
            and its distribution over positions is the ordinary binomial
            distribution, the same shape a Bell curve approaches as t grows.
          </p>
          <p>
            What matters for this chapter is how far that distribution
            spreads. Each step contributes an independent displacement of
            variance 1, and variances of independent quantities add, so the
            position's variance after t steps is exactly t, and its standard
            deviation is the square root of t. Doubling the number of steps
            only multiplies the spread by about 1.4, not by 2.
          </p>
          <p>
            This square-root growth is called diffusive spreading, and it is
            not a property of coins specifically. It is a property of adding
            up independent random steps, and it shows up anywhere that
            happens: heat spreading through a material, a scent diffusing
            through still air, a stock price under the simplest model anyone
            ever writes down for one.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="classical"
            label="The classical walk's own distribution"
            caption="Drag the step count. The distribution stays a symmetric bell shape at every step count, and its spread, read off directly rather than assumed, grows with the square root of the step count."
          >
            <QwClassicalSpread />
          </Figure>

          <RealWorld title="Where diffusive spreading shows up">
            <p>
              Almost anywhere a quantity accumulates many small, independent,
              random nudges. A pollen grain jittering in water, a gas molecule's
              path between collisions, and the price series behind the simplest
              option-pricing models all share this same square-root law, for
              the same underlying reason: independent contributions, added.
            </p>
          </RealWorld>
        </Rail>
        </Split>

        <Row>
        <Takeaway>
          A classical random walk's spread grows with the square root of the
          step count, because each step is an independent random
          displacement and independent variances add. This is the baseline
          the rest of the chapter measures a quantum walk against.
        </Takeaway>

        <Trap
          claim="A random walk eventually drifts consistently in one direction."
          truth="A fair walk has zero mean displacement at every step count: it spreads, it does not drift. The distribution widens around position 0 forever, symmetrically, which is exactly what the figure draws."
        />
        </Row>

        <SelfCheck
          question="A classical walk has standard deviation 5 after 25 steps. Roughly what step count would double that spread?"
          answer="About 100 steps. Standard deviation grows with the square root of the step count, so doubling it requires multiplying the step count by four: sqrt(100)/sqrt(25) = 10/5 = 2."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-coin') && (
      <Part
        id="part-coin"
        index={2}
        eyebrow="The construction"
        title="A coin that cannot be thrown away"
        lede="Building a quantum version of this walk needs one more register than a reader might expect, and the reason is not decoration. It is what keeps the whole thing reversible."
      >
        <Split lean>
        <Prose>
          <p>
            A natural first guess is to skip the coin and put the position
            register into superposition directly, shifting it left or right
            each step. That fails for a specific reason. A circuit can only
            implement a unitary operator, and a unitary operator is a
            reversible, one-to-one map from states to states.
          </p>
          <p>
            An operation that moves left or right on a coin flip and then
            discards the coin is not reversible. The record of which way the
            walker moved is gone, so there is no way to run the step backward
            and recover the state it came from.
          </p>
          <p>
            The fix is to keep the coin. A quantum walk on a line uses two
            registers: a single coin qubit and a position register. Each step
            has exactly two parts, both unitary:
          </p>
          <ol>
            <li>
              <b>The coin.</b> A Hadamard is applied to the coin qubit alone.
              Coin state |0⟩ and |1⟩ both survive in superposition, and
              nothing about position has changed yet.
            </li>
            <li>
              <b>The shift.</b> A single unitary, conditioned on the coin,
              moves the position register: one step left wherever the coin
              reads |0⟩, one step right wherever it reads |1⟩. Because the
              coin value survives alongside the new position, this operation
              can always be undone by reading the coin and shifting back.
            </li>
          </ol>
          <p>
            Both steps together are unitary because each one is. Nothing in
            this construction throws information away, which is exactly what
            a classical coin flip followed by "forget the coin" would have
            done.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            A quantum walk needs a coin qubit alongside the position register
            because a shift that threw the coin's outcome away would not be
            reversible, and a circuit can only implement a reversible,
            unitary operation.
          </Takeaway>

          <Trap
            claim="The coin qubit is just a label for which classical branch the walker is on."
            truth="A label could be copied and discarded freely. The coin qubit cannot: it stays in superposition with position, entangled with it after the very first step, and it is exactly that entanglement that lets later steps interfere constructively or destructively rather than merely branching."
          />
        </Rail>
        </Split>

        <Figure
          id="coinshift"
          label="One step, staged: coin, then shift"
          wide
          caption="Step through the three stages. The coin splits the amplitude at one position into a superposition. The shift, and only the shift, moves anything: the two coin branches slide to two different positions, both still populated."
        >
          <QwCoinShift />
        </Figure>

        <SelfCheck
          question="Why can't a quantum walk just measure the coin after each flip and move the position classically based on the result?"
          answer="Measuring the coin collapses its superposition to a single outcome, throwing away the other branch for good. That turns the walk back into an ordinary classical random walk, one branch at a time, with no possibility of the two branches later interfering. The coin has to stay unmeasured, in superposition, for interference to have anything to act on."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-onestep') && (
      <Part
        id="part-onestep"
        index={3}
        eyebrow="By hand"
        title="Three steps, tracked exactly"
        lede="The first two steps match the classical walk amplitude for amplitude. The third is where interference first changes the answer, and it is worth seeing exactly how."
      >
        <Split>
        <Prose>
          <p>
            Start the walker at position 0 with coin state |0⟩. Step 1 applies
            the coin, splitting |0⟩ into (|0⟩+|1⟩)/sqrt2, then the shift, which
            sends the |0⟩-coin amplitude to position -1 and the |1⟩-coin
            amplitude to position +1. Both amplitudes have magnitude 1/sqrt2,
            so both positions carry probability 1/2, exactly the classical
            50-50 split after one coin flip.
          </p>
          <p>
            Step 2 applies the coin separately to each occupied position, then
            shifts each result. Position -1's amplitude splits and moves to
            positions -2 and 0; position +1's amplitude splits and moves to 0
            and +2.
          </p>
          <p>
            Read off the probabilities and they are 1/4, 1/2, 1/4 at
            -2, 0 and +2, again exactly the classical binomial row for two
            steps. Two steps in, nothing quantum has shown up yet in what gets
            measured.
          </p>
          <p>
            Step 3 is different, and the difference happens at position 0.
            Two amplitudes arrive there from step 2, in different coin states,
            so they do not interfere and their probabilities simply add:
            1/2 total, split as 1/2 on coin |0⟩ and 1/2 on coin |1⟩.
          </p>
          <p>
            Applying the Hadamard coin a third time to that combined state,
            (1/2, 1/2), gives ((1/2+1/2)/sqrt2, (1/2-1/2)/sqrt2) = (1/sqrt2, 0):
            an exact cancellation of the coin |1⟩ component. That surviving
            amplitude then shifts left, landing at position -1 alongside a
            smaller contribution from position -2.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="onestep"
            label="Quantum against classical, one step at a time"
            caption="Toggle between step 1, 2 and 3. The first two steps overlay exactly. At step 3 the quantum bars pull away from the classical ones, most visibly at position -1."
          >
            <QwOneStep />
          </Figure>

          <Takeaway>
            The first two steps of a Hadamard walk match the classical binomial
            distribution exactly. The third step is where a destructive
            cancellation first changes what gets measured, pushing extra
            probability toward one side at the other side's expense.
          </Takeaway>

          <Trap
            claim="Any two-step-and-beyond quantum walk must already look totally unlike its classical counterpart."
            truth="Steps 1 and 2 of this walk match the classical distribution exactly, not approximately. Interference has to have more than one path reaching the same position before it can do anything at all, and with only one or two steps taken, not enough paths have crossed yet."
          />
        </Rail>
        </Split>

        <Worked
          title="Where the extra probability at position -1 comes from"
          question="After 3 steps, P(-1) is 5/8 for the quantum walk and 3/8 for the classical one. What produces that difference?"
          steps={[
            { do: 'After step 2, position 0 holds probability 1/2, split as 1/2 on coin |0⟩ and 1/2 on coin |1⟩.', why: 'Two amplitudes from step 2 arrive there in different coin states, so their probabilities add rather than interfere.' },
            { do: 'Applying the coin a third time to (1/2, 1/2) gives (1/sqrt2, 0): the coin |1⟩ part cancels exactly.', why: 'The Hadamard\'s minus sign in its second row makes equal positive amplitudes cancel on that output.' },
            { do: 'That surviving 1/sqrt2 amplitude, on coin |0⟩, shifts left to position -1.', why: 'Coin |0⟩ always shifts left, by this chapter\'s stated convention.' },
            { do: 'Position -1 also receives a smaller amplitude from position -2\'s own step-3 coin split, 1/(2sqrt2) on coin |1⟩.', why: 'Position -2 held amplitude 1/2 on coin |0⟩ after step 2, and the coin splits any single input into two equal-magnitude outputs.' },
            { do: 'Total: P(-1) = |1/sqrt2|^2 + |1/(2sqrt2)|^2 = 1/2 + 1/8 = 5/8.', why: 'The two contributions arrive in different coin states, so their probabilities add, exactly as at position 0 one step earlier.' },
          ]}
          answer={<p>5/8, against the classical 3/8. The extra 2/8 did not appear from nowhere: it is exactly the probability that a destructive cancellation at position 0 kept from ever reaching position +1. Nothing here is a coincidence of this particular coin or graph; it is the same coin, the same shift, applied one more time.</p>}
        />

        <SelfCheck
          question="Why does position +1 hold less probability than position -1 after 3 steps, rather than the two being equal by some symmetry?"
          answer="Starting the coin in state |0⟩ rather than a symmetric superposition breaks the left-right symmetry from the very first step. The specific destructive cancellation worked out above only helps position -1, because it is fed by the coin |0⟩ output that the Hadamard combination favours starting from this particular initial coin state."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-interference') && (
      <Part
        id="part-interference"
        index={4}
        eyebrow="The shape"
        title="What the third step's asymmetry grows into"
        lede="Run the same walk for far more steps than anyone would track by hand, and the shape the interference in part 3 builds is a distribution no classical coin could produce."
      >
        <Split lean>
        <Prose>
          <p>
            The classical walk's distribution, at any step count, is a
            symmetric bell curve centred on 0. The quantum walk's distribution
            is not a taller, narrower version of that same shape. It is two
            asymmetric peaks, one considerably larger than the other, sitting
            near the two edges of the range the walk can possibly have
            reached, with almost nothing left in the middle where the
            classical curve is at its tallest.
          </p>
          <p>
            This shape comes from the mechanism part 3 worked through by hand.
            At every step, amplitudes arriving at the same position from
            different histories interfere, some constructively and some
            destructively. For the starting coin |0⟩ the net effect keeps
            favouring one side.
          </p>
          <p>
            Starting the coin in |1⟩ instead mirrors the whole picture, so the
            other side is favoured. That is evidence the asymmetry is an
            interference effect set by the starting coin, and not a numerical
            accident of the direction chosen.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            A Hadamard walk's long-run distribution is two asymmetric peaks near
            the edges of its reachable range, not a scaled copy of the
            classical bell curve. The asymmetry traced by hand in part 3 is
            the same mechanism, simply run for more steps.
          </Takeaway>

          <Trap
            claim="A quantum walk's distribution is just a narrower version of the classical bell curve."
            truth="Narrower would still be centred on 0 and symmetric. This distribution is neither: its probability sits in two peaks away from the centre, and the classical walk's most likely position, 0, is close to the quantum walk's least likely one."
          />
        </Rail>
        </Split>

        <Figure
          id="interference"
          label="The distribution, quantum against classical"
          wide
          caption="Bars are the quantum walk. The faint line is the classical bell curve at the same step count. Drag the step count and watch the quantum bars stay concentrated near the edges rather than filling in around the classical peak."
        >
          <QwInterference />
        </Figure>

        <SelfCheck
          question="If the coin started in state |1⟩ instead of |0⟩, what would happen to the figure's two peaks?"
          answer="They would swap sides: the larger peak would appear on the positive side and the smaller on the negative side, a mirror image of the distribution shown. The physics is symmetric under swapping |0⟩ and |1⟩; only the starting choice breaks the tie for which side ends up favoured."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-spread') && (
      <Part
        id="part-spread"
        index={5}
        eyebrow="The gap, measured"
        title="Linear against square root, read off the numbers"
        lede="The asymmetric shape is the mechanism. The growth rate is the payoff, and it is worth reading directly off the same distributions rather than taking on faith."
      >
        <Split>
        <Prose>
          <p>
            Standard deviation is a single number summarising how spread out a
            distribution is, and it can be computed directly from either
            distribution's own probabilities: multiply each position by its
            probability to get the mean, do the same with the square of each
            position to get the mean square, and the standard deviation is
            the square root of the difference.
          </p>
          <p>
            Doing this at every step count from 1 to 60 gives two curves. The
            classical one grows with the square root of the step count,
            exactly as part 1 argued from first principles. The quantum one
            grows linearly: doubling the step count roughly doubles the
            spread, rather than multiplying it by 1.4.
          </p>
          <p>
            Linear spread against square-root spread is called a quadratic
            gap. To reach a spread of d, the classical walk needs about d
            squared steps and the quantum walk needs about d steps.
          </p>
          <p>
            It is the same order of improvement Grover's algorithm gets,
            reached by a different mechanism: interference between a coin and
            a position register, rather than amplitude amplification of a
            marked state.
          </p>
        </Prose>

        <Figure
          id="scaling"
          label="Standard deviation, quantum against classical"
          caption="Both curves are computed directly from the distributions the earlier figures already drew, at every step count from 1 to 60. The quantum curve visibly outpaces the classical one, and the gap between them widens rather than staying fixed."
        >
          <QwSpreadScaling />
        </Figure>
        </Split>

        <Row>
        <Takeaway>
          A coined quantum walk's standard deviation grows linearly in the
          step count. A classical walk's grows with the square root of the
          step count. The gap between linear and square-root growth is the
          same quadratic order Grover's algorithm reaches by a different
          route.
        </Takeaway>

        <Trap
          claim="A quantum walk's advantage is that it reaches a target position in fewer steps."
          truth="What this part measures is spread, how wide the whole distribution has become, not a guaranteed arrival at any one position. Whether that spread translates into an algorithmic speedup depends on what question is being asked of the walk, which is exactly what parts 7 and 8 pin down for a specific one: search."
        />
        </Row>

        <SelfCheck
          question="A quantum walk's standard deviation is 14 after 30 steps. Roughly what would it be after 60 steps, and how does that compare to the classical case?"
          answer="Roughly 28, about double, since the quantum spread grows linearly with the step count. The classical standard deviation, by contrast, would only grow by a factor of about 1.4, from sqrt(30) to sqrt(60), which is the entire content of the quadratic gap this part measures."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-continuous') && (
      <Part
        id="part-continuous"
        index={6}
        eyebrow="A second construction"
        title="A walk with no coin at all"
        lede="Everything so far used a coin and discrete steps. Neither is required: a walk can be built directly from a graph's own structure, evolving in continuous time."
      >
        <Split lean>
        <Prose>
          <p>
            A continuous-time quantum walk has no coin register and no
            discrete steps. It is built from a Hamiltonian. A Hamiltonian H is
            a matrix that says how a quantum state changes in time: letting the
            state evolve for a time t applies the operator{' '}
            <MathText value="U(t) = e^{-iHt}" />. H must be Hermitian, meaning
            equal to its own conjugate transpose, and that is what makes U(t)
            unitary.
          </p>
          <p>
            The walk takes its Hamiltonian from the graph. The adjacency
            matrix A of a graph has a 1 in row i, column j where nodes i and j
            are joined by an edge, and 0 elsewhere. A is real and symmetric,
            so it is Hermitian. Setting H = A, the walk applies{' '}
            <MathText value="U(t) = e^{-iAt}" /> to the position register
            alone.
          </p>
          <p>
            There is no step count in this construction, only a real-valued
            time t. Start the walker at one node of a small path graph and let
            t increase. Probability spreads to the node's neighbours, then to
            their neighbours, continuously rather than in discrete jumps.
          </p>
          <p>
            The figure computes this evolution exactly. An eigenvector of A is
            a vector that A only rescales, and the scale factor is its
            eigenvalue λ. In the basis of A's eigenvectors, U(t) multiplies
            each eigenvector by the phase e^(-iλt), so no approximation is
            needed anywhere.
          </p>
          <p>
            The discrete coined walk and this continuous one are different
            constructions. They share a name because both spread by
            interference rather than by classical randomness. A discrete walk
            can be shown to approach a continuous-time walk in a suitable
            limit, but nothing here depends on that connection: the
            continuous walk is built directly from A.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            A continuous-time quantum walk has no coin and no discrete step. Its
            entire evolution is U(t), the exponential of -iAt, built directly from a graph's
            adjacency matrix, evaluated at any real-valued time t.
          </Takeaway>

          <Trap
            claim="A continuous-time walk is just the coined walk with very small steps."
            truth="They are two separate constructions. The coined walk needs a coin register and a shift conditioned on it; the continuous walk needs neither, and is generated directly by the graph's own adjacency matrix. Reserve the connection between them for the note in the prose above, not for something either construction here depends on."
          />
        </Rail>
        </Split>

        <Figure
          id="continuous"
          label="Probability spreading on a 9-node path"
          wide
          caption="Drag t. At t = 0 all probability sits on the middle node. As t grows it spreads to both neighbours, then further outward, continuously rather than in the discrete jumps a coined walk takes."
        >
          <QwContinuous />
        </Figure>

        <SelfCheck
          question="What plays the role that the coin operator played in the discrete walk, in this construction?"
          answer="Nothing does, and that is the point. The Hamiltonian A already encodes the graph's structure directly, and exponentiating it is the entire evolution. There is no separate coin step because there is no coin register to act on."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-search') && (
      <Part
        id="part-search"
        index={7}
        eyebrow="An application"
        title="Building a walk that finds one marked node"
        lede="A continuous-time walk can be pointed at a specific goal: concentrate probability on one chosen vertex, faster than a classical walk could."
      >
        <Split>
        <Prose>
          <p>
            Take the complete graph on n nodes, every pair joined by an edge,
            and pick one node as marked. Write |m⟩ for the basis state of the
            marked node. The search Hamiltonian is
          </p>
          <MathText value="H \;=\; -\gamma A \;-\; |m\rangle\langle m|, \qquad \gamma = \frac{1}{n}" display />
          <p>
            The first term is the walk, with its weight gamma. The second term,
            |m⟩⟨m|, is the matrix with a single 1 on the marked node's diagonal
            entry, so subtracting it lowers that one entry below the others.
          </p>
          <p>
            Start from the uniform superposition over all n nodes. The marked
            node begins with probability 1/n. Under this H, that probability
            climbs, reaches almost 1 at a specific time, and then falls back.
          </p>
          <p>
            The figure computes this the same way as part 06: an exact
            diagonalisation of H, not a formula assumed in advance. The
            complete graph's symmetry keeps the evolution simple enough to
            check.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="search"
            label="Probability at the marked node, over time"
            caption="Pick a graph size. Probability at the marked node rises from 1/n toward almost 1, at a time that grows with n, then falls if the walk keeps running past that peak."
          >
            <QwSearchTrace />
          </Figure>

          <RealWorld title="Where this construction actually comes from">
            <p>
              This is the Childs-Goldstone construction, one of the first clean
              demonstrations that a continuous-time quantum walk can search a
              graph faster than a classical one. It is deliberately built on
              the complete graph because that graph's symmetry makes the answer
              exact and small enough to compute directly. Real applications
              point the same idea at structured graphs, such as the glued-trees
              graph, where a quantum walk provably outruns any classical
              algorithm exploring the same structure.
            </p>
          </RealWorld>
        </Rail>
        </Split>

        <Row>
        <Takeaway>
          A rank-one modification to a graph's adjacency matrix, subtracting
          extra weight at one marked node, builds a continuous-time walk that
          concentrates probability there. On the complete graph this is exact
          and computable directly, with no approximation involved.
        </Takeaway>

        <Trap
          claim="This construction finds the marked node with certainty, given enough time."
          truth="Probability at the marked node peaks below 1 in general and falls afterward if the walk keeps running. A real search stops the walk near its peak and reads out a measurement, which is not certain to land on the marked node but is likely to, at the time part 08 measures directly."
        />
        </Row>

        <SelfCheck
          question="Why does this construction need the complete graph's symmetry rather than working on any graph of the same size?"
          answer="The complete graph's full symmetry among its unmarked nodes means the whole evolution only ever touches a two-dimensional subspace, spanned by the marked node and the uniform superposition of the rest, which is what makes an exact, computable answer possible. A less symmetric graph does not collapse the problem the same way, and its search behaviour would need to be computed node by node rather than read off a clean two-level picture."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-applications') && (
      <Part
        id="part-applications"
        index={8}
        eyebrow="In practice"
        title="How much faster, measured against the classical case"
        lede="Part 07 showed the search working on one graph size. Measuring it across several sizes turns 'faster' into a number, and names what it does not claim."
      >
        <Split lean>
        <Prose>
          <p>
            A simple classical random walk on the complete graph, moving to a
            uniformly random other node at each step, hits the marked node
            with probability 1/(n-1) at every step, so its expected hitting
            time is exactly n - 1 steps: a straight line against graph size.
            The quantum walk's peak time, measured directly from part 07's
            construction at several sizes rather than fit to a formula
            afterward, grows far more slowly.
          </p>
          <p>
            At the smallest graphs the two are close, because a quadratic gap
            needs room between the numbers to show up at all. By the largest
            size this chapter checks, the classical hitting time has grown by
            more than a factor of ten while the quantum time has grown by
            only about three, close to that factor's own square root. That
            is the quadratic speedup this construction actually delivers:
            the same order Grover's algorithm gets, on a differently built
            search.
          </p>
          <p>
            It is worth being precise about what this does and does not
            claim. Quantum walk search on the complete graph is a clean
            demonstration of the mechanism, not evidence that every graph
            search speeds up this way. Which graphs a quantum walk searches
            faster, and by how much, is a property of the graph's own
            structure. The complete graph is chosen here because its
            symmetry makes the answer exact and checkable, not because it is
            the hardest or most representative case.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            On the complete graph, quantum walk search's hitting time grows with
            the square root of the number of nodes, against a classical hitting
            time that grows linearly, a quadratic speedup measured directly
            rather than assumed. It is a property of this graph's symmetry,
            not a guarantee for every graph.
          </Takeaway>

          <Trap
            claim="Quantum walks give an exponential speedup for graph search, the way Shor's algorithm does for factoring."
            truth="The measured gap here is quadratic, the same order as Grover's algorithm, not exponential. No construction in this chapter, or in the wider literature on quantum walk search, claims an exponential speedup for a general search problem."
          />
        </Rail>
        </Split>

        <Figure
          id="hitting"
          label="Hitting time, quantum against classical"
          wide
          caption="Classical hitting time is exactly n - 1, a straight line. Quantum hitting time, measured at each size from part 07's own construction, bends visibly below it: a square-root gap rather than a linear one."
        >
          <QwHittingTime />
        </Figure>

        <SelfCheck
          question="A colleague claims a quantum walk search speeds up every graph search problem exponentially. What single number from this part is the fastest way to correct them?"
          answer="The measured hitting-time ratio: classical time growing roughly linearly in graph size against quantum time growing roughly as its square root, a quadratic gap. Naming the actual order of the speedup, quadratic rather than exponential, and pointing at the specific numbers this part measured is a faster correction than a general argument about what is or is not possible."
        />
      </Part>
      )}

      {/* 09 */}
      {show('part-traps') && (
      <Part
        id="part-traps"
        index={9}
        eyebrow="Recap"
        title="The chapter on one page"
        lede="Each claim the chapter made, with what it rests on and the part that shows it."
      >
        <Split>
        <Figure
          id="catalogue"
          label="Eight claims, and what each rests on"
          wide
          caption="One row per part. The first line is the claim. The second line is the reason it holds: a count, a formula or a measurement you can check in that part's figure."
        >
          <SearchRecap rows={RECAP} />
        </Figure>

        <Rail>
          <Takeaway>
            A quantum walk keeps a coin qubit in superposition with a position
            register so that its shift stays reversible, and the interference
            that superposition makes possible produces an asymmetric
            distribution whose spread grows linearly rather than as a square
            root. A continuous-time version drops the coin entirely, generated
            directly by a graph's adjacency matrix, and the same interference
            mechanism, pointed at a marked node on the complete graph, delivers
            a measured quadratic speedup in hitting time over the classical
            case.
          </Takeaway>

          <SelfCheck
            question="One sentence: what does a quantum walk actually add to a classical random walk?"
            answer="A coin register kept in superposition rather than measured after each step, so that amplitudes arriving at the same position from different histories interfere, producing a spread and a search behaviour no classical random process can reach."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>A coin qubit and a shift, kept unmeasured long enough to interfere, is the entire mechanism. Everything measured in this chapter, the asymmetric spread and the search speedup alike, traces back to that one decision. Next in the elective is <LessonLink id="adiabatic_computing" />, which also computes by letting a Hamiltonian act, but slowly.</>}
        settled={[
          'Explain why a coin qubit, kept unmeasured, is what keeps a quantum walk\'s shift reversible.',
          'Walk a Hadamard coin walk by hand for three steps, and name where it first disagrees with the classical one.',
          'Run a coined walk from different starting coins and read its spread, growing linearly, against a classical square root.',
          'Run a continuous-time walk on a path, generated by the adjacency matrix with no coin, and compare its spread with a classical one.',
          'Run a walk search on the complete graph, read the peak time, and say why the speedup is quadratic and not exponential.',
        ]}
        deferred={[
          {
            k: 'The glued-trees graph',
            v: 'A structured graph on which a continuous-time quantum walk provably crosses exponentially faster than any classical algorithm exploring the same structure can, the strongest known separation this mechanism produces.',
          },
          {
            k: 'Element distinctness and other algorithmic uses',
            v: 'Quantum walk search is not only a standalone algorithm: it is a building block inside faster algorithms for element distinctness, triangle finding, and several other problems, each embedding a marked-vertex search inside a larger structure.',
          },
          {
            k: 'Discrete-time walks on general graphs',
            v: 'This chapter\'s coined walk ran on a line, the simplest case. The same coin-and-shift idea extends to arbitrary graphs, with a per-vertex coin whose dimension matches that vertex\'s degree.',
          },
          {
            k: 'Circuits for continuous-time walks',
            v: <>Part 06 evaluated {'e^{-iAt}'} directly rather than building it from gates. Doing that for a graph too large to diagonalise by hand is exactly the subject of <LessonLink id="hamiltonian_simulation" />, earlier in this elective, aimed at a different H.</>,
          },
          {
            k: 'Further reading',
            v: 'Kempe, "Quantum random walks: an introductory overview", Contemporary Physics 44, 307 (2003); Aharonov, Davidovich and Zagury, Physical Review A 48, 1687 (1993); Childs and Goldstone, "Spatial search by quantum walk", Physical Review A 70, 022314 (2004); Childs et al., "Exponential algorithmic speedup by a quantum walk", STOC 2003, for the glued trees.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

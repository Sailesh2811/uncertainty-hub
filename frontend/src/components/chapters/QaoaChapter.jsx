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
  Row,
} from './Chapter.jsx'
import { useChapterPage } from './useChapterPage.js'
import QaoaSearchSpace from './figures/QaoaSearchSpace.jsx'
import QaoaCostTable from './figures/QaoaCostTable.jsx'
import QaoaPhaseKick from './figures/QaoaPhaseKick.jsx'
import QaoaMixerBars from './figures/QaoaMixerBars.jsx'
import QaoaLandscape from './figures/QaoaLandscape.jsx'
import QaoaDepthRatio from './figures/QaoaDepthRatio.jsx'
import QaoaSampling from './figures/QaoaSampling.jsx'
import QaoaSpread from './figures/QaoaSpread.jsx'
import VariationalRecap from './figures/VariationalRecap.jsx'
import './chapters.css'

/**
 * The quantum approximate optimization algorithm, an advanced chapter.
 *
 * QAOA needs a different kind of running example from every algorithm chapter
 * before it, because its object is a graph rather than a number or a single
 * qubit's Hamiltonian. Two graphs carry the whole chapter, and which one is
 * on screen changes for a reason each time, never for variety's sake:
 *
 *  - The single edge, parts 1 to 4. It is the smallest instance with both a
 *    cost layer and a mixer to talk about, and it happens to be exactly
 *    solvable at depth 1, which lets the cost layer's "phase only, no
 *    probability yet" claim and the mixer's "now watch it move" claim both be
 *    shown as an exact number rather than approached from below.
 *  - The triangle, part 5, and the 6-node ring, parts 6 to 8. The triangle is
 *    the smallest graph no cut can satisfy completely, and it turns out to be
 *    nearly solved at depth 1 anyway, because its diameter is 1: one layer's
 *    light cone already reaches every edge. The 6-node ring does not have
 *    that property, and it is where "more layers help" and "more layers cost
 *    something to find" both become numbers instead of slogans.
 *
 * Every number in every figure comes from figures/qaoa.js, which runs the
 * project's own statevector engine (registerMath.js, the same one chapter 6
 * onward all share) rather than a closed form copied from a paper. Depth
 * curves are warm-started so "more layers never hurt" is a property of the
 * code, not an assertion; the restart-spread figure deliberately removes that
 * warm start to show what an honest, unaided search actually delivers.
 *
 * Voice: as the rest of the course. Short sentences, plain words, no em
 * dashes anywhere a reader sees.
 */

const FIGURES = [
  'growth', 'terms', 'phase', 'mixer', 'landscape',
  'depth', 'sampling', 'spread', 'catalogue',
]

/* The closing recap: each claim the chapter made, and what it rests on. */
const RECAP = [
  { claim: 'Checking a coloring is instant; finding the best one is believed hard.', rests: 'Scoring is one pass over the edge list, and there are 2ⁿ colorings (part 1). Max-Cut is NP-hard.' },
  { claim: 'The cost operator reads a coloring as a phase.', rests: "Each edge's Z-Z term is +1 when its two nodes agree and -1 when they differ, summed over the edges (part 2)." },
  { claim: 'The cost layer alone changes no probability.', rests: 'A phase has magnitude 1, and the Born rule reads magnitudes (part 3). Exact.' },
  { claim: 'The mixer turns those phases into probability.', rests: 'Interference, shown exactly on the single edge (part 4).' },
  { claim: 'The classical half climbs F(beta, gamma).', rests: 'The triangle landscape, every grid point an exact evaluation (part 5).' },
  { claim: 'More layers never lower the best reachable value.', rests: 'An all-zero extra layer is the identity (part 6). On the 6-node ring the ratio climbs from 0.75 at p = 1.' },
  { claim: 'A run returns samples, and keeping the best beats the average.', rests: 'The running-best trail on the ring, and nine samples for a 95 percent chance of the optimum (part 7).' },
  { claim: 'Deeper circuits are harder to tune.', rests: 'Twelve unaided restarts per depth: the spread passes 1.2 by p = 3 (part 8).' },
]

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="single_gates" /> for rotations, <LessonLink id="multi_qubit_system" /> for multi-qubit circuits, and the hybrid loop from <LessonLink id="vqe" />, the lesson before this one</> },
  { k: 'Figures', v: '9: eight live figures computed on two small graphs the whole chapter shares, and a closing recap table' },
  { k: 'Practice', v: 'Two worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

export default function QaoaChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('qaoa', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="qaoa"
        title="The Quantum Approximate Optimization Algorithm"
        lede="Point a circuit at a graph instead of a molecule, and ask it to propose a good two-coloring rather than a low energy. QAOA runs the same hybrid loop the VQE chapter built, with a circuit that comes straight from the problem instead of a generic guess, on a family of problems where checking an answer is instant and finding a good one is the entire difficulty."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>State Max-Cut precisely, and say why an exhaustive check costs 2<sup>n</sup> while a good answer does not need to be complicated.</li>
            <li>Show that the cost layer alone changes phase and nothing a measurement can see, then add the mixer and watch probability move.</li>
            <li>Read the two-angle landscape a real QAOA run optimises, off a picture rather than a formula.</li>
            <li>Explain why more layers never lower the best reachable answer, and show a graph where they visibly help.</li>
            <li>Say what a QAOA run actually returns, and why sampling repeatedly beats trusting the average.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-problem') && (
      <Part
        id="part-problem"
        index={1}
        eyebrow="The problem"
        title="Color a graph, and score the coloring"
        lede="No quantum computing yet. Max-Cut is a question about a graph, checking an answer is trivial, and finding the best one is where the difficulty lives."
      >
        <Split>
        <Prose>
          <p>
            A graph is a set of nodes and a set of edges joining pairs of
            them. Max-Cut asks for a way to split the nodes into two groups so
            that as many edges as possible have their two endpoints in
            different groups. Splitting into two groups is the same thing as
            coloring every node one of two colors, so a candidate answer is
            just a bitstring: one bit per node, saying which group it is in.
          </p>
          <p>
            Scoring a candidate is instant. Walk the edge list once, count how
            many edges join two different colors, and that count is the cut
            value. For a graph with n nodes there are 2<sup>n</sup> candidate
            colorings, and nothing about scoring one of them gets harder as n
            grows.
          </p>
          <p>
            Finding the best one is a different matter. No shortcut is known
            that beats checking an exponential number of colorings in the
            worst case, and Max-Cut is one of the textbook NP-hard problems:
            problems believed to have no algorithm that stays fast as the
            input grows, on any computer, quantum included.
          </p>
          <p>
            This matters for what QAOA promises. It is not a fast algorithm
            for Max-Cut in the sense <LessonLink id="grovers_algorithm" /> and <LessonLink id="shors_algorithm" /> used
            the word. It is a way to propose good colorings quickly, with no
            claim that the proposal is the best one, and no proof it beats
            the best classical proposal either. The recap in part 9 lists
            exactly what is and is not claimed.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="growth"
            label="The search space against the answer"
            caption="Move the size slider. The number of candidate colorings doubles with every node. The best cut on a ring grows by at most one. Checking every answer gets exponentially harder while the answer itself stays a small, ordinary number."
          >
            <QaoaSearchSpace />
          </Figure>

          <RealWorld title="Where Max-Cut actually shows up">
            <p>
              Rarely as a literal graph-cutting question. It shows up as the
              general shape underneath scheduling conflicts, chip layout,
              portfolio selection with pairwise interactions, and any problem
              that reduces to splitting a set of things into two groups while
              satisfying as many pairwise preferences as possible. Max-Cut is
              the benchmark because it is the simplest member of that family,
              not because anyone specifically needs graphs cut.
            </p>
          </RealWorld>
        </Rail>
        </Split>

        <Row>
        <Takeaway>
          Checking a coloring is instant. Finding the best one is believed
          hard for every known algorithm, quantum or classical. QAOA's job is
          to propose good colorings quickly, not to solve the hard part.
        </Takeaway>

        <Trap
          claim="A quantum algorithm for Max-Cut would prove P equals NP."
          truth="Only if it ran in time that stays polynomial as the graph grows and always found the exact optimum. QAOA does neither: it runs a fixed circuit shape and returns a distribution over colorings with no guarantee of optimality. Nothing in this chapter touches the P versus NP question."
        />
        </Row>

        <SelfCheck
          question="A graph has 24 nodes. Roughly how many candidate colorings does an exhaustive check examine, and does scoring one of them get any harder than scoring one on an 8-node graph?"
          answer="2²⁴, about 16.8 million. Scoring one candidate is exactly as cheap either way: walk the edge list once and count mismatches. The exponential growth is entirely in how many candidates there are, not in how expensive any single one is to check."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-cost') && (
      <Part
        id="part-cost"
        index={2}
        eyebrow="The encoding"
        title="Turning a coloring into a phase"
        lede="A quantum circuit does not compare bitstrings. It has to be given an operator whose action encodes the score, and that operator is built one edge at a time."
      >
        <Split>
        <Prose>
          <p>
            Put one qubit on each node. A computational basis state, a
            bitstring like 011, is exactly one coloring: bit q is which group
            node q is in. So the register already holds every candidate
            coloring, in superposition, the moment it is prepared that way.
          </p>
          <p>
            What is missing is a way for the circuit to know a good coloring
            from a bad one. That is the job of the cost operator. For each
            edge (i, j), the operator Z<sub>i</sub>Z<sub>j</sub> has eigenvalue +1 on a basis
            state where q<sub>i</sub> and q<sub>j</sub> agree, and -1 where they differ, because Z
            reads +1 on |0⟩ and -1 on |1⟩ and the two qubits' readings
            multiply.
          </p>
          <MathText value="C \;=\; \sum_{(i,j)\,\in\,\text{edges}} Z_i Z_j" display />
          <p>
            Summed over every edge, C is diagonal in the computational basis
            and its eigenvalue on a bitstring is low exactly when many edges
            disagree, which is exactly when the cut is good. The cost layer
            of QAOA applies exp(-i gamma C), one edge at a time, using the
            same CNOT, rotate, CNOT pattern that turns a two-qubit
            interaction into a circuit anywhere else in this course.
          </p>
          <p>
            Nothing forces this particular sign or scale for C. Another common
            choice is (1 - Z<sub>i</sub>Z<sub>j</sub>)/2, which equals 1 exactly on a cut edge. It
            differs from the one above only by a constant shift and a
            rescaling.
          </p>
          <p>
            Either convention works, for two reasons. The angle gamma that
            multiplies C is searched over its full range anyway. And the score
            reported at the end is always read off the measured bitstring
            classically, by counting cut edges directly.
          </p>
        </Prose>

        <Figure
          id="terms"
          label="A bitstring, drawn as a coloring of the graph"
          caption="Select a row. Color marks which group each node is in; a highlighted edge joins two different colors and counts toward the cost. Six of the triangle's eight colorings tie for best, because no two-coloring of an odd cycle ever cuts every edge."
        >
          <QaoaCostTable />
        </Figure>
        </Split>

        <Row>
        <Takeaway>
          One qubit per node, one Z<sub>i</sub>Z<sub>j</sub> term per edge, summed into a cost
          operator that is diagonal in the computational basis. Its
          eigenvalue on a bitstring is a direct readout of how good that
          coloring is, and the final score is always counted classically off
          the measured bits.
        </Takeaway>

        <Trap
          claim="The circuit has to compute the cut count as a number."
          truth="It never does. The cost operator only ever multiplies a basis state's amplitude by a phase that depends on that state's eigenvalue. Counting cut edges as an actual number happens afterward, on a classical computer, from a measured bitstring, exactly the way part 7 measures a run."
        />
        </Row>

        <SelfCheck
          question="On a triangle, what is the eigenvalue of C = Z0Z1 + Z1Z2 + Z0Z2 on the bitstring 010?"
          answer="Node 1 differs from both its neighbors, so both edges touching it contribute -1, and the remaining edge (0,2) agrees, contributing +1. Total: -1 -1 +1 = -1, the lowest value on this graph, matching that 010 cuts 2 of the 3 edges, the best a triangle allows."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-phase') && (
      <Part
        id="part-phase"
        index={3}
        eyebrow="The first layer"
        title="A rotation that a measurement cannot see"
        lede="Run the cost layer by itself, on top of the equal superposition, and measure. Nothing about the result changes. That is worth watching before trusting."
      >
        <Split>
        <Prose>
          <p>
            Start from H applied to every qubit, the equal superposition over
            every coloring. Apply the cost layer, exp(-i gamma C), and stop.
            Every basis state's amplitude gets multiplied by a phase, and a
            phase has magnitude 1: it moves a complex number around a circle
            without changing its distance from the center.
          </p>
          <p>
            The Born rule reads off probability from the squared magnitude of
            an amplitude, and magnitude is exactly what a phase leaves alone.
            So a measurement taken right here, after the cost layer and
            before anything else, returns the same distribution the plain
            superposition would: uniform, every coloring equally likely,
            with no trace that the cost layer ran at all.
          </p>
          <p>
            This is easy to state and easy to forget while looking at the
            circuit, because the cost layer is where the graph's structure
            enters and it looks like it should be doing the interesting work.
            It is doing real work, on the phase. That work is invisible until
            something turns phase differences into probability differences,
            which is exactly what the next part adds.
          </p>
        </Prose>

        <Figure
          id="phase"
          label="Four amplitudes, spun and unread"
          caption="The single edge's four basis states, plotted as arrows in the complex plane after the cost layer alone. Move the gamma slider and watch them spin at different rates. The circle they trace never changes size, and every probability underneath stays at 25%."
        >
          <QaoaPhaseKick />
        </Figure>
        </Split>

        <Row>
        <Takeaway>
          The cost layer, run alone, changes the phase of every basis state
          and changes no probability. A measurement taken there reads the
          plain superposition, with no evidence the cost layer happened.
        </Takeaway>

        <Trap
          claim="Increasing gamma makes good colorings more likely, on its own."
          truth="Not by itself. Gamma sets how fast each basis state's phase spins, and spinning faster does not change any probability while the mixer is absent. Every bit of gamma's effect on what gets measured is mediated by the interference the mixer creates next."
        />
        </Row>

        <SelfCheck
          question="Two basis states have the same cut value on some graph. After the cost layer alone, do their amplitudes end up with the same phase?"
          answer="Yes. The phase applied is exp(-i gamma times the eigenvalue), and two states with the same cost eigenvalue get exactly the same phase factor. Cost value, not the bitstring itself, is what the cost layer actually reads."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-mixer') && (
      <Part
        id="part-mixer"
        index={4}
        eyebrow="The second layer"
        title="Where the answer actually shows up"
        lede="Add exp(-i beta B), a rotation on every qubit, and the phases from the last part finally turn into something a measurement can read."
      >
        <Split>
        <Prose>
          <p>
            The mixer is B = sum of X on every qubit, and the mixer layer is
            exp(-i beta B), which factors into one single-qubit X-rotation
            per wire. On its own, with no cost layer before it, it just spins
            each qubit's Bloch vector and mixes |0⟩ with |1⟩: nothing about a
            graph enters, because B knows nothing about the edges.
          </p>
          <p>
            Run the cost layer first and the mixer changes character. Each
            qubit's rotation now mixes amplitudes that already carry
            different phases from the cost layer, so instead of adding
            plainly they interfere: constructively for some outcomes,
            destructively for others. That is the entire mechanism, stated
            once, plainly. QAOA works by interference, exactly as every
            earlier algorithm in this course did, on phases the cost layer
            put there for this reason.
          </p>
          <p>
            On the single edge, this can be watched exactly. At gamma close
            to 3 pi over 4 and beta close to pi over 8, the two cut colorings,
            01 and 10, take essentially all of the probability, and the two
            uncut colorings, 00 and 11, drop to essentially none. One layer
            fully solves the one-edge graph, because there is only one edge
            for it to see.
          </p>
        </Prose>

        <Figure
          id="mixer"
          label="Probability, after both layers"
          caption="Both angle sliders move. Beta alone mixes with no cost information to sort by. Gamma alone changes nothing, matching the last figure. Only together do the cut states pull ahead."
        >
          <QaoaMixerBars />
        </Figure>
        </Split>

        <Worked
          title="Checking the claim by hand, on the smallest case"
          question="On the single edge, at the optimal angles, the cut states hold essentially all the probability. What does that predict for the expected cut value F, the probability-weighted average of the cut count?"
          steps={[
            { do: 'The single edge has max cut 1: 01 and 10 cut it, 00 and 11 do not.', why: 'There is exactly one edge, so the cut value is either 0 or 1.' },
            { do: 'If P(cut) is essentially 1 and P(uncut) is essentially 0, the expected cut is 1 x P(cut) + 0 x P(uncut) = P(cut).', why: 'F is defined as the probability-weighted average of the cut value across all four outcomes.' },
            { do: 'So F is essentially 1, the maximum possible on this graph.', why: 'A weighted average that puts nearly all its weight on the maximum value is itself nearly that value.' },
          ]}
          answer={<p>F reaches essentially the maximum of 1. This is the cleanest possible outcome for QAOA: a graph small enough that one layer's light cone covers it completely, so there is nothing left for a second layer to improve. Part 6 finds a graph where that stops being true.</p>}
        />

        <Row>
        <Takeaway>
          The cost layer sets phases that depend on cut value. The mixer
          turns those phase differences into probability differences through
          interference. Neither layer alone moves probability toward good
          colorings; together they do.
        </Takeaway>

        <Trap
          claim="A bigger beta always helps once gamma is fixed well."
          truth="Both angles are periodic and the landscape has more than one good region, visible directly in part 5's figure. Past the best beta the probability moves away from the cut states again, exactly as overshooting does in the Grover's chapter's rotation picture."
        />
        </Row>

        <SelfCheck
          question="Set beta to 0 in the mixer figure, with gamma at its usual best value. What happens to the bars, and why?"
          answer="They return to 25% each, the plain superposition's probabilities. With beta at 0 the mixer layer is the identity, so the state right after the cost layer is exactly part 3's spinning-but-unread state, and a measurement there sees nothing."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-landscape') && (
      <Part
        id="part-landscape"
        index={5}
        eyebrow="The outer loop"
        title="A surface with two knobs, and the peak on it"
        lede="F(beta, gamma) is an ordinary function of two numbers. It can be drawn directly, and the classical half of QAOA is nothing more than climbing it."
      >
        <Split lean>
        <Prose>
          <p>
            QAOA is a hybrid algorithm in exactly the sense the loop in <LessonLink id="vqe" /> was: the quantum circuit evaluates F at a chosen (beta,
            gamma), and an ordinary classical optimiser, running on ordinary
            hardware, decides where to evaluate it next. The device never
            searches. It answers one question, how good is this coloring on
            average, as many times as asked.
          </p>
          <MathText value="F(\beta,\gamma) \;=\; \langle \psi(\beta,\gamma)|\,C'\,|\psi(\beta,\gamma)\rangle" display />
          <p>
            where C' here is the count of cut edges, read classically off
            sampled bitstrings, not the operator C from part 2. On a graph
            small enough to enumerate, F over every (beta, gamma) can simply
            be plotted, which is what the figure does: one statevector run
            per grid point, the same computation a real optimiser would do
            one point at a time, laid out all at once.
          </p>
          <p>
            The triangle's landscape has a broad, high peak, and finding it
            is easy: at the best point F reaches essentially 2 out of a
            possible 2, the same near-perfect result part 4 found on the
            single edge and for the same reason. A triangle's diameter is 1,
            so one cost layer's information about any edge already involves
            both of that edge's neighbors too. There is barely a harder
            question left for a second layer to answer.
          </p>
        </Prose>

        <Rail>
          <RealWorld title="What a real optimiser actually does here">
            <p>
              Nobody plots the whole surface on a graph worth running QAOA on;
              the point of the loop is to avoid that. Gradient-free optimisers,
              or gradients from the parameter-shift rule the VQE chapter
              introduced, which applies here too since every gate is still a
              rotation, walk toward a peak using a handful of evaluations
              rather than thousands. This figure's grid is a teaching device,
              not the algorithm.
            </p>
          </RealWorld>

          <Trap
            claim="A better landscape figure would use more layers to get a higher peak."
            truth="More layers change the picture from a surface into something in more dimensions than can be drawn at all: p layers means 2p angles. Part 6 shows what more layers buy on a graph where one layer's reach is not already enough, without pretending the landscape itself stays drawable."
          />

          <Takeaway>
            F is an ordinary two-variable function, evaluated by the quantum
            circuit and searched by an ordinary classical optimiser. On the
            triangle the peak is broad and nearly perfect, because one layer's
            reach already covers the whole graph.
          </Takeaway>
        </Rail>
        </Split>

        <Figure
          id="landscape"
          label="F over every beta and gamma"
          wide
          caption="Brighter is a higher expected cut. Click anywhere to read that point's exact value. The marked peak is where a grid search lands, at essentially the maximum possible on this graph."
        >
          <QaoaLandscape />
        </Figure>

        <SelfCheck
          question="Why does clicking a grid point in the figure give the same value as running the circuit at that beta and gamma directly, rather than an approximation?"
          answer="Because each grid point is the circuit run directly: the figure computes the expected cut at that beta and gamma with the same calculation the rest of the chapter uses, once per grid point. The figure is a plot of exact evaluations, not an interpolation between a few sampled ones."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-depth') && (
      <Part
        id="part-depth"
        index={6}
        eyebrow="More layers"
        title="Why p is called depth, and what it buys"
        lede="The triangle was solved almost perfectly at p = 1 because it is small enough to see all at once. A bigger graph is not, and that is where depth starts to matter."
      >
        <Split>
        <Prose>
          <p>
            A general p-layer QAOA circuit alternates p cost layers with p
            mixer layers, each with its own gamma and beta. So depth p has 2p
            angles rather than 2.
          </p>
          <p>
            Depth also sets how far information travels. Each cost layer
            spreads a qubit's influence to its neighbors. So a p-layer
            circuit's outcome on one qubit depends only on nodes within p
            steps of it in the graph. That region is the circuit's light
            cone. A triangle has every node within one step of every other,
            so p = 1 already sees the whole graph. A larger ring does not.
          </p>
          <p>
            The 6-node ring makes this a number. At p = 1, the best reachable
            expected cut is 4.5 out of a possible 6, three quarters. Each
            added layer is warm-started from the last: its new angles start
            at zero, so the search can only match or improve on what it
            already had. The reachable value climbs: 4.95 at p = 2, 5.45 at
            p = 3, 5.86 at p = 4. It closes in on the true optimum without
            ever passing it.
          </p>
          <p>
            That the curve cannot go down is not an empirical observation
            about this graph. It follows from the construction: an all-zero
            extra layer is the identity, so whatever depth p - 1 could reach,
            depth p can reach too by simply not using its new layer. Finding
            the better angles that a real extra layer allows is a separate
            question, and part 8 is about exactly how much harder that
            question gets as p grows.
          </p>
        </Prose>

        <Figure
          id="depth"
          label="Depth against the best reachable ratio"
          caption="Each point is the best expected cut a search after warm-starting from the previous depth finds, on the 6-node ring, as a fraction of the true best cut of 6. The curve climbs and cannot fall, by construction."
        >
          <QaoaDepthRatio />
        </Figure>
        </Split>

        <Row>
        <Takeaway>
          Depth p means p layers each of cost and mixer, 2p angles, and a
          light cone of reach p in the graph. More layers never lower the
          best reachable expected cut, and on a graph too large for one layer
          to see all at once, they measurably raise it.
        </Takeaway>

        <Trap
          claim="Depth in QAOA is like depth in a neural network: more is generically better."
          truth="More layers never hurt the best reachable value, which is true and worth stating precisely rather than loosely. What it costs is a longer circuit exposed to more hardware noise, more angles for the classical optimiser to place well, and, as part 8 shows on this same graph, a search that finds those angles far less reliably."
        />
        </Row>

        <SelfCheck
          question="Why can the p = 4 curve on the ring not simply keep climbing forever with no cost?"
          answer="Because reaching a higher point on the curve needs a longer circuit, exposed to more gate noise on real hardware, and 2p angles that a bounded classical search has to find well rather than approximately. The curve is about the best reachable value in principle. Part 8 is about how hard reaching it actually is."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-sampling') && (
      <Part
        id="part-sampling"
        index={7}
        eyebrow="Reading the output"
        title="A run returns samples, not a number"
        lede="F is what the optimiser climbs. It is not what a user walks away with. What actually comes off a QAOA run is a bitstring, one sample at a time."
      >
        <Split>
        <Prose>
          <p>
            Every measurement in this course reads a full register in one
            basis, and QAOA's readout is no exception: measuring after the
            circuit gives one classical bitstring, drawn from the
            distribution the circuit prepared. Because every term of the cost
            operator is a product of Z's, every edge's outcome is available
            from that one measurement, in the standard basis, with no
            rotation needed first. This is the opposite of the VQE chapter's
            Hamiltonian, where non-commuting terms forced one circuit per
            term.
          </p>
          <p>
            F is the average cut value across many such samples. A user
            running the algorithm does not usually want the average. They
            want the best single coloring seen, because a coloring can be
            checked for free once it is in hand: count its cut edges and
            compare to the best seen so far. That "keep the best of many
            draws" strategy is what a real deployment does, and it can do
            much better than F suggests.
          </p>
          <p>
            The 6-node ring's p = 1 angles from part 6 give F = 4.5 out of 6,
            seventy five percent. Sampling repeatedly from that same
            distribution, the true optimum of 6 typically appears within a
            handful of draws, and every draw after that can only match or
            beat the best seen so far. A distribution whose average is
            middling can still be an excellent place to draw from, because
            the thing kept is the maximum, not the mean.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="sampling"
            label="The running best, against the average"
            caption="Samples drawn from the ring's p = 1 distribution, whose expected cut is only 4.5 of 6. The line is the best cut seen after each sample. It reaches the true optimum quickly and can never fall afterward."
          >
            <QaoaSampling />
          </Figure>

          <Takeaway>
            A QAOA run returns bitstrings, sampled from the circuit's output
            distribution. The expected cut F describes the average of those
            samples. A practical run keeps the best one seen, which reaches the
            true optimum far sooner than F alone would suggest.
          </Takeaway>

          <Trap
            claim="A low F means the run failed."
            truth="F describes the average sample, and the average is not what gets kept. A distribution that puts even modest probability on the true optimum will produce it within a small number of draws, and every additional draw is nearly free once the circuit has been built. F is the number the optimiser climbs, not the number a user reports."
          />
        </Rail>
        </Split>

        <Worked
          title="How many samples until the best cut appears"
          question="At the ring's p = 1 angles, the two optimal colorings 010101 and 101010 together hold probability 0.285. How many samples does it take for the optimum to have appeared at least once with 95 percent probability?"
          steps={[
            { do: 'One sample misses the optimum with probability 1 - 0.285 = 0.715.', why: 'Each sample is an independent draw from the same distribution.' },
            { do: 'k samples all miss with probability 0.715 to the k.', why: 'Independent misses multiply.' },
            { do: 'Ask for 0.715 to the k to be at most 0.05, so k is at least ln(0.05) / ln(0.715).', why: 'A 95 percent chance of at least one hit is a 5 percent chance of no hit at all.' },
            { do: 'That is -3.00 / -0.335, about 8.9, so k = 9.', why: 'Round up, because a sample count is a whole number.' },
          ]}
          answer={<p>Nine samples. The expected cut F is only 4.5 of 6 at these angles, yet nine draws are enough to see the true optimum 95 percent of the time. Checking which of the nine is best costs one pass over the edge list per sample. This is why a practical run keeps the best sample rather than reporting F.</p>}
        />

        <SelfCheck
          question="Why does every term of QAOA's cost operator being diagonal in the computational basis matter for how many circuits one run costs?"
          answer="It means every edge's contribution can be read from a single measurement in the standard basis, with no basis-changing gate needed first. One circuit, run for many shots, is enough to estimate F and to draw the samples a best-of-many strategy needs. A Hamiltonian with non-commuting terms, like VQE's, would need a separate circuit per term instead."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-tuning') && (
      <Part
        id="part-tuning"
        index={8}
        eyebrow="What goes wrong"
        title="The angles that work exist. Finding them is the hard part"
        lede="Part 6 showed that a deeper circuit can always reach at least as good an answer. It did not show that finding the angles that reach it is easy, and on this same graph, it visibly is not."
      >
        <Split lean>
        <Prose>
          <p>
            The depth curve in part 6 was warm-started: each depth's search
            began from the previous depth's answer, with the new layer's
            angles opened at zero. That is a legitimate thing to do. It is
            also a generous head start that a first attempt at a new problem
            does not have.
          </p>
          <p>
            This figure removes the head start. It runs twelve independent
            searches at each depth. Each one draws its own random starting
            angles and runs the same coordinate-ascent search, with no help
            from a neighboring depth. That is what a bounded classical search
            delivers on its own.
          </p>
          <p>
            At p = 1 the twelve searches land within 0.03 of each other:
            the landscape has one basin, essentially, and every attempt finds
            it. By p = 3 the spread between the best and worst of the twelve
            passes 1.2, more than a fifth of the graph's entire max cut of 6,
            purely from where each search happened to start. The best
            reachable value at that depth did not get worse. Finding it
            reliably did.
          </p>
        </Prose>

        <Rail>
          <Trap
            claim="If deeper circuits can always reach at least as good an answer, running deeper is free."
            truth="Reaching that answer costs a longer circuit exposed to more hardware noise, and this figure's own numbers: a fixed classical search finds a meaningfully worse point more often as depth grows. Depth buys reachable quality and spends search reliability, and both sides of that trade are real."
          />
        </Rail>
        </Split>

        <Figure
          id="spread"
          label="Twelve unaided searches, at each depth"
          wide
          caption="Each dot is one restart's final value, at that depth, with no help from a neighboring depth. The vertical spread is what a fixed search budget actually delivers: nearly none at p = 1, over a fifth of the max cut by p = 3."
        >
          <QaoaSpread />
        </Figure>

        <Split lean>
        <Prose>
          <p>
            This is the same shape of difficulty the VQE chapter's barren
            plateau part described for a different reason: a real algorithm's
            classical half is not free just because it runs on ordinary
            hardware. QAOA's landscape gains local optima as p grows, from
            the added angles and from symmetries of the cost and mixer
            operators, and a fixed search budget increasingly lands in one of
            the worse ones rather than the best.
          </p>
          <p>
            Two things soften this in practice. First, warm-starting from a
            smaller depth's answer, exactly as part 6 did, is a real and
            widely used strategy, not just a way to draw a rising curve.
            Second, a modest amount of restarting, the very thing this figure
            counts, is often enough at the depths people run today.
          </p>
          <p>
            Neither claim extends to arbitrarily large p or arbitrarily large
            graphs. That is why this is listed as a limitation rather than a
            solved problem.
          </p>
        </Prose>

        <Rail>
          <Trap
            claim="QAOA's classical optimisation is the easy half, since it runs on ordinary computers."
            truth="Ordinary hardware does not make a search easy; it makes it cheap to run many times. The landscape genuinely gets harder to search as p grows, on this chapter's own graph, and warm-starting and restarts are real mitigations rather than a proof the difficulty goes away."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A colleague reports a QAOA run at p = 4 that converged cleanly to a value noticeably below what a p = 1 run on the same graph found. What does part 6's construction say must be true, and what does that imply happened?"
          answer="Part 6's construction guarantees depth 4 can always match depth 1's best value, by leaving the extra layers at zero, so the true best reachable value at p = 4 is at least as good as at p = 1. A p = 4 run reporting worse means the search landed in a poor local optimum rather than that depth hurt, exactly the failure the restart-spread figure measures."
        />
      </Part>
      )}

      {/* 09 */}
      {show('part-traps') && (
      <Part
        id="part-traps"
        index={9}
        eyebrow="The chapter on one page"
        title="Every claim, and what it rests on"
        lede="A recap of the chapter in one table. Each row is something the chapter said about QAOA, next to the figure, construction or computed number that supports it."
      >
        <Split>
        <Figure
          id="catalogue"
          label="The chapter's claims, and their support"
          wide
          caption="One row per claim, in the order the chapter made them. The right-hand column names what each claim rests on. Two rows are exact facts about the construction (the cost layer alone changes no probability, and more layers cannot lower the best reachable value); the rest are measurements on the chapter's two small graphs."
        >
          <VariationalRecap rows={RECAP} />
        </Figure>

        <Rail>
          <Takeaway>
            QAOA alternates a cost layer, whose graph-derived phases do nothing
            to probability alone, with a mixer, whose interference turns those
            phases into a distribution over colorings. A classical optimiser
            tunes two angles per layer to improve it. More layers can only
            raise the best reachable score, at the cost of a longer circuit and
            a harder classical search to actually find it.
          </Takeaway>

          <SelfCheck
            question="One sentence: what does a QAOA run actually hand back?"
            answer="A stream of sampled colorings, drawn from a distribution the circuit's tuned angles shaped to favor good cuts, with the best one seen so far kept and checked classically, and no guarantee that any particular sample, or the run as a whole, is the true optimum."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede="The hybrid loop that VQE built now runs on a circuit that comes from the problem itself. The same shape, cost layer and mixer alternating under a classical optimiser, reappears wherever a near-term device is pointed at a combinatorial question."
        settled={[
          'State Max-Cut precisely, and separate checking a coloring from finding the best one.',
          'Show the cost layer alone changing phase and nothing a measurement can see.',
          'Read F(beta, gamma) off a picture, as the quantity the classical half of the loop climbs.',
          'Explain why more layers cannot lower the best reachable score, and show a graph where they raise it.',
          'Say what a run returns, why sampling beats trusting the average, and why deeper circuits are also harder to tune well.',
        ]}
        deferred={[
          {
            k: 'Custom mixers for constrained problems',
            v: 'A mixer built to stay inside a feasible subspace, so the circuit never even proposes a colouring that breaks a hard constraint, rather than penalising bad ones after the fact.',
          },
          {
            k: 'Quantum annealing',
            v: 'The analogue cousin of this chapter\'s idea: instead of p discrete layers, a continuous schedule interpolating from the mixer to the cost Hamiltonian, run on dedicated annealing hardware rather than a gate-based circuit.',
          },
          {
            k: 'Warm starts from a classical approximation algorithm',
            v: 'Seeding QAOA\'s angles, or even its initial state, from a classical algorithm with its own known approximation guarantee, rather than from random angles the way part 8\'s restarts do.',
          },
          {
            k: 'Larger, weighted and constrained instances',
            v: 'Every graph in this chapter was small enough to enumerate exactly. Real instances carry weighted edges, additional constraints, and enough nodes that even the classical scoring step needs care.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

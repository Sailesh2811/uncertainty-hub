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
import SearchCost from './figures/SearchCost.jsx'
import PhaseMark from './figures/PhaseMark.jsx'
import MeanMirror from './figures/MeanMirror.jsx'
import TwoReflections from './figures/TwoReflections.jsx'
import RotationCount from './figures/RotationCount.jsx'
import GroverRun from './figures/GroverRun.jsx'
import GroverCircuit from './figures/GroverCircuit.jsx'
import ManySolutions from './figures/ManySolutions.jsx'
import SearchScaling from './figures/SearchScaling.jsx'
import SearchRecap from './figures/SearchRecap.jsx'
import './chapters.css'

/**
 * Grover's algorithm, the seventh intermediate chapter.
 *
 * Two beliefs arrive with the reader and both have to be dismantled before the
 * algorithm can be taught rather than recited.
 *
 * The first is that Grover searches a database. It does not. It calls a
 * checker, and the difference decides whether the algorithm applies to a given
 * problem at all: if the candidates are a list sitting in memory then loading
 * them costs N and the saving is gone before the first iteration. Part 01
 * therefore spends its whole length on the problem statement, with no quantum
 * mechanics in it, because a reader who does not have that distinction cannot
 * be told later without feeling cheated.
 *
 * The second is that the oracle does the work: mark the answer, and the answer
 * is somehow now findable. Part 02 kills that with a picture rather than a
 * sentence. The amplitude chart and the probability chart are shown together,
 * the sign flips in one and nothing at all moves in the other. Every step after
 * that is the reader wanting to know how the sign becomes visible, which is the
 * question the rest of the chapter answers.
 *
 * The order that follows:
 *
 *  - 01 and 02 set the problem and show the mark that cannot be seen.
 *  - 03 is the diffusion step as arithmetic, one line, worked on real numbers.
 *    The mean is dragged down by the negative entry, so reflecting about it
 *    moves that entry furthest. Nothing about this needs the geometry yet.
 *  - 04 is the geometry, and it is where the chapter earns the square root.
 *    Two reflections make a rotation, the plane is two dimensional, and the
 *    angle is fixed by N. Everything quantitative in the chapter falls out of
 *    that one picture.
 *  - 05 counts iterations from the angle, and 06 runs past the count on
 *    purpose. Over-rotation is the fact readers refuse to believe from prose.
 *  - 07 turns the arithmetic into gates, on the project's own engine, because
 *    "reflect about the mean" does not look implementable until you watch H, X
 *    and a controlled Z do it.
 *  - 08 is several marked items, which is every real use, and the trap that the
 *    iteration count has to be known before the run starts.
 *  - 09 is the honest size of the win, including where it is not enough, and
 *    the lower bound that says nothing better exists.
 *  - 10 is the claims table.
 *
 * The amplitude figures run lib/quantum/grover.js, which is the module the
 * lesson lab at the foot of the last page also runs, and the circuit figure
 * runs lib/quantum/simulator.js through registerMath.js. So the chapter, the
 * lab and the sandbox cannot disagree about a number.
 *
 * Voice: as the rest of the course. Short sentences, plain words, and no em
 * dashes anywhere a reader sees.
 */

/* The figure order, which is where figure numbers come from. Keep it in step
   with the JSX below. */
const FIGURES = [
  'search', 'oracle', 'mirror', 'rotation', 'count', 'run', 'circuit',
  'solutions', 'scaling', 'catalogue',
]

/* The closing recap, one row per part: what the part claimed and what that
   claim rests on. Plain strings, because the recap is read as sentences. */
const RECAP = [
  { part: 1, claim: 'Unstructured search is a checker and nothing else. Classically it costs about N/2 queries on average.', basis: 'A no rules out one candidate and says nothing about any other.' },
  { part: 2, claim: 'The oracle flips the sign of |w⟩ and changes no probability.', basis: "Phase kickback writes the checker's answer as a sign, and probability is amplitude squared." },
  { part: 3, claim: 'Diffusion sends each amplitude a to 2m - a, where m is the mean, and that lifts the marked amplitude.', basis: 'The marked amplitude is the only negative one, so it sits far below the mean and is thrown far above it.' },
  { part: 4, claim: 'The state stays in the plane of |w⟩ and |s′⟩, and each iteration turns it by 2 theta, where sin theta is 1 over root N.', basis: 'The oracle and the diffusion are two reflections in that plane, and two reflections make a rotation.' },
  { part: 5, claim: 'The best count is about (pi/4) root N iterations, fixed before the run.', basis: 'The state starts at angle theta and must turn through a right angle in steps of 2 theta.' },
  { part: 6, claim: 'Past the best count the success probability falls, and at the best count it is usually a little below 1.', basis: 'P(k) is sin squared of (2k + 1) theta, and a whole number of steps rarely lands exactly on a right angle.' },
  { part: 7, claim: 'The oracle is X gates around a multi controlled Z. The diffusion is the same controlled Z between Hadamards and X gates.', basis: 'A Z controlled on every wire flips the sign of one basis state, and H on every wire turns a reflection about |0...0⟩ into one about |s⟩.' },
  { part: 8, claim: 'With M answers the count is about (pi/4) root (N over M), so an unknown M must be estimated or worked around.', basis: 'The starting angle becomes arcsin of root (M over N), and a count chosen for the wrong M over-rotates.' },
  { part: 9, claim: 'The speedup is quadratic, and no quantum algorithm with only the checker can do better.', basis: 'The square root of 2ⁿ is 2 to the power n/2, still exponential, and a lower bound of about root N queries was proved before the algorithm.' },
]

const RECORD = [
  { k: 'Assumes', v: <>Course 1, <LessonLink id="multi_qubit_system" />, and <LessonLink id="deutsch_jozsa" /> for the oracle and phase kickback: superposition, phase, interference, controlled gates, and a register of n qubits.</> },
  { k: 'Figures', v: '10: nine live figures, most running the same code as the lab, and a one page recap' },
  { k: 'Practice', v: 'Three worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

export default function GroversChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('grovers_algorithm', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="grovers_algorithm"
        title="Grover's Search Algorithm"
        lede="Find the one input a checker accepts, using about the square root of the number of candidates instead of half of them. It is the clearest quantum speedup in the course, it is provably the best any quantum computer can do on this problem, and it is smaller than most people think."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>State the problem Grover solves, and say which problems it does not.</li>
            <li>Show that the oracle changes no probability at all.</li>
            <li>Work the diffusion step by hand on real numbers.</li>
            <li>Derive the root N count from two reflections in a plane.</li>
            <li>Say what goes wrong when you run too long, or do not know how many answers there are.</li>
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
        title="A checker, and nothing else"
        lede="No quantum mechanics in this part. The setup decides everything that follows, and it is not the setup most readers assume."
      >
        <Split>
        <Prose>
          <p>
            <LessonLink id="deutsch_jozsa" /> answered a question that came with
            a promise: the function was constant or balanced, and nothing
            else. This lesson drops the promise. It keeps the same oracle and
            the same phase kickback, and uses them on a search problem that
            people actually have.
          </p>
          <p>
            There are N candidates, numbered 0 to N minus 1. You have a checker:
            hand it a candidate and it answers yes or no. Exactly one candidate
            gets a yes. Find it.
          </p>
          <p>
            The word unstructured is the important one. A no tells you that this
            candidate is wrong and tells you nothing about any other candidate.
            There is no order to exploit, no hint to follow, and no way to rule
            out a group at once.
          </p>
          <p>
            So a classical algorithm has no strategy beyond trying candidates.
            In the worst case it tries all N. On average, with the answer
            equally likely anywhere, it tries about half of them.
          </p>
        </Prose>

        <Figure
          id="search"
          label="Unstructured search, played by hand"
          caption="Click candidates to query the checker. Nothing you learn changes where to look next, so no order of clicking beats any other. The readout puts the classical average next to the count Grover would need for the same N."
        >
          <SearchCost />
        </Figure>
        </Split>

        <Split lean>
        <Prose>
          <p>
            Now say what the checker is. It is a function you can compute, such
            as "does this key decrypt the message into readable text" or "does
            this assignment satisfy the formula". It is not a lookup in a list.
            If the candidates were sitting in a list you had already built, you
            would have paid N to build it, and the search would not be the
            expensive part.
          </p>
          <p>
            Hold on to that. Grover replaces the N calls to the checker with
            about root N calls. It does not replace anything else, and part 09
            comes back to what that means for the phrase "database search".
          </p>
        </Prose>

        <Rail>
          <RealWorld title="Where this shape turns up">
            <p>
              Key search is the standard example: the checker decrypts with a
              candidate key and looks at the result. Constraint problems are the
              common one: the checker evaluates a formula on a candidate
              assignment. Both have an enormous space of candidates, a cheap
              checker, and no structure the checker exposes.
            </p>
          </RealWorld>
        </Rail>
        </Split>

        <Row>
        <Takeaway>
          Unstructured search means a checker and nothing else. Classically it
          costs about N over 2 queries on average, and there is no cleverer
          classical method, because a no carries no information about any other
          candidate.
        </Takeaway>

        <Trap
          claim="This is the problem of finding a record in a database."
          truth="Only if the database has no index and you are willing to pay N to load it into a quantum register first. The problems where Grover pays are the ones where the candidates are never written down at all, and the checker is a computation."
        />
        </Row>

        <SelfCheck
          question="Why does sorting not help here?"
          answer="Sorting needs a key you can compare, and the checker gives no key. It answers yes or no about one candidate, so there is nothing to sort by. Binary search over a sorted list is a different problem with a much stronger tool, and it costs about log N."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-oracle') && (
      <Part
        id="part-oracle"
        index={2}
        eyebrow="The mark"
        title="The oracle changes nothing you can measure"
        lede="The first quantum step, and the surprise is how little it appears to achieve. This part is the reason the rest of the algorithm exists."
      >
        <Split lean>
        <Prose>
          <p>
            Write each candidate as a basis state |x⟩ of an n qubit register,
            so there are N = 2<sup>n</sup> of them. Start the register in |s⟩, the
            uniform superposition: every |x⟩ with the same amplitude, 1 over
            root N. A Hadamard on each wire of |0...0⟩ makes it.
          </p>
          <MathText
            value="|s\rangle \;=\; \frac{1}{\sqrt N}\sum_{x=0}^{N-1}|x\rangle"
            display
          />
          <p>
            Call the candidate the checker accepts w, and its basis state |w⟩
            the marked state. The oracle U<sub>w</sub> is the checker, written as a
            quantum operation. It leaves every |x⟩ alone except |w⟩, whose
            amplitude changes sign:
          </p>
          <MathText
            value="U_w\,|x\rangle \;=\; \begin{cases} -|x\rangle & x = w \\ \ \ \,|x\rangle & x \neq w \end{cases}"
            display
          />
          <p>
            <LessonLink id="deutsch_jozsa" /> built exactly this from an ordinary yes or no circuit. Put
            the answer wire in the state |−⟩ and the circuit that would
            have written the answer writes a sign onto the input instead. That
            is phase kickback, and it is what makes a sign flip a thing a
            computer can do.
          </p>
          <p>
            Now look at what the oracle changed. Probability is amplitude
            squared, and squaring throws the sign away. Every |x⟩, |w⟩
            included, still has probability 1 over N. A measurement here returns a uniformly random candidate,
            exactly as it would have before the query.
          </p>
          <p>
            One call to the checker touched every candidate at once, and the
            result is invisible. This is the honest version of "quantum
            parallelism": the parallel part is real, and on its own it is worth
            nothing.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            The oracle writes a sign, not a height. After one call every
            probability is unchanged, so measuring at this point is exactly as
            good as guessing. The information is in the register and no
            measurement can reach it.
          </Takeaway>

          <Trap
            claim="The oracle finds the answer, and the rest is bookkeeping."
            truth="The oracle marks the answer where no measurement can see it. Turning that mark into something measurable is the whole algorithm, it takes about root N further steps, and those steps are the reason the speedup is quadratic rather than total."
          />
        </Rail>
        </Split>

        <Figure
          id="oracle"
          label="The mark, in amplitude and in probability"
          wide
          caption="The same eight candidates drawn twice. The oracle flips the sign of candidate 5 in the amplitude chart, and the probability chart does not move at all. Every candidate stays at 12.5 percent, before the query and after it."
        >
          <PhaseMark />
        </Figure>

        <SelfCheck
          question="One oracle call acts on all N candidates. Why is that not already an N times speedup?"
          answer="Because a measurement returns one candidate, chosen with probability equal to its amplitude squared, and the oracle changed no amplitude's size. All N answers are present in the register and none of them are readable. Turning a sign that no measurement sees into a probability that one does is the job of the rest of the algorithm."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-mirror') && (
      <Part
        id="part-mirror"
        index={3}
        eyebrow="The second step"
        title="Reflect every amplitude about their mean"
        lede="One line of arithmetic that turns an invisible sign into a visible height. Worth doing by hand once, on real numbers."
      >
        <Split>
        <Prose>
          <p>
            The diffusion step takes the list of amplitudes, computes their mean
            m, and replaces each one with
          </p>
          <MathText value="a \;\longmapsto\; 2m - a" display />
          <p>
            That is a reflection about m. An amplitude sitting above the mean
            comes out below it by the same distance, and one sitting below comes
            out above.
          </p>
          <p>
            Now apply it after the oracle. One amplitude is negative and the
            other N minus 1 are positive, so the mean is slightly below the
            common positive value. Two things follow.
          </p>
          <p>
            The marked amplitude is a long way below the mean, about twice its
            own size below it, so it is thrown a long way above. Every other
            amplitude is barely above the mean, so it barely moves, and it moves
            down.
          </p>
          <p>
            Nothing was created. The marked candidate rose because the others
            each gave up a little, and the total of the squares stays at 1
            because a reflection is a legal quantum operation.
          </p>
          <p>
            The pair of steps has a name, amplitude amplification, and it is the
            general tool. Grover is the case where the thing being amplified is
            the answer to a search.
          </p>
        </Prose>

        <Figure
          id="mirror"
          label="The reflection, with the arithmetic beside it"
          caption="The line across the chart is the mean. The two rows underneath work 2m minus a for the marked candidate and for an ordinary one, so the asymmetry between them can be read rather than asserted. Raise N and watch how much less one iteration buys."
        >
          <MeanMirror />
        </Figure>
        </Split>

        <Worked
          title="One iteration at N = 4, by hand"
          question="Four candidates, the answer is candidate 3. Start in equal superposition and work one full iteration."
          steps={[
            { do: 'Start: every amplitude is 1/root 4 = 0.5, so every probability is 0.25.', why: 'Four Hadamards on two qubits give an equal superposition.' },
            { do: 'Oracle: the amplitudes become 0.5, 0.5, 0.5, -0.5.', why: 'The marked amplitude changes sign. Every probability is still 0.25.' },
            { do: 'Mean: (0.5 + 0.5 + 0.5 - 0.5) / 4 = 0.25.', why: 'The one negative entry drags the mean down to half its old value.' },
            { do: 'Reflect the unmarked ones: 2(0.25) - 0.5 = 0.', why: 'They were 0.25 above the mean, so they land 0.25 below it, which is exactly zero.' },
            { do: 'Reflect the marked one: 2(0.25) - (-0.5) = 1.', why: 'It was 0.75 below the mean, so it lands 0.75 above it.' },
          ]}
          answer="The amplitudes are 0, 0, 0, 1. The answer is found with certainty after a single iteration, and the three wrong candidates have cancelled completely. N = 4 is the one size where this happens exactly, which part 06 comes back to."
        />

        <Row>
        <Takeaway>
          Diffusion replaces each amplitude a with 2m minus a, where m is the
          mean. Because the marked amplitude is the only negative one, it is far
          below the mean and is thrown far above it. That is where the sign
          becomes a height.
        </Takeaway>

        <Trap
          claim="The diffusion step needs to know which candidate is marked."
          truth="It does not, and it could not. It is the same operation whatever the answer is: reflect about the mean. All the problem specific information entered through the oracle, one call earlier."
        />
        </Row>

        <SelfCheck
          question="At N = 16 the amplitudes after the oracle are fifteen at 0.25 and one at -0.25. What is the mean, and what does the marked amplitude become?"
          answer="The mean is (15 × 0.25 - 0.25)/16 = 0.21875. The marked amplitude becomes 2(0.21875) + 0.25 = 0.6875, so its probability rises from 6.25 percent to about 47 percent. One iteration is not enough at this size, which is exactly what the next part counts."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-rotation') && (
      <Part
        id="part-rotation"
        index={4}
        eyebrow="The geometry"
        title="Two mirrors make a rotation"
        lede="The picture that explains the square root, the best iteration count, and why running longer makes it worse. All three come from one drawing."
      >
        <Split lean>
        <Prose>
          <p>
            However large N is, only two directions ever matter. One is the
            marked state |w⟩. The other is |s′⟩, the even spread over every
            candidate that is not marked:
          </p>
          <MathText value="|s'\rangle \;=\; \frac{1}{\sqrt{N-1}}\sum_{x \neq w}|x\rangle" display />
          <p>
            The two are perpendicular, because they share no basis state. The
            uniform superposition |s⟩ is a combination of them, and it is
            almost entirely |s′⟩:
          </p>
          <MathText value="|s\rangle \;=\; \frac{1}{\sqrt N}\,|w\rangle \;+\; \sqrt{\frac{N-1}{N}}\,|s'\rangle" display />
          <p>
            So |s⟩ sits at a small angle theta above the |s′⟩ axis, in the
            plane spanned by |w⟩ and |s′⟩. Its |w⟩ component is sin theta, so
            that angle is
          </p>
          <MathText value="\theta \;=\; \arcsin\!\left(\frac{1}{\sqrt N}\right)" display />
          <p>
            Neither step ever leaves this plane. The oracle flips the sign of the
            |w⟩ part and leaves |s′⟩ alone, which is a reflection in the
            |s′⟩ axis. As one operator it is U<sub>w</sub> = I - 2|w⟩⟨w|. The diffusion
            reflects about |s⟩, the starting vector.
          </p>
          <p>
            Two reflections in lines that meet at an angle make a rotation by
            twice that angle. So one full iteration rotates the state by 2 theta,
            towards |w⟩, and it does the same thing every time.
          </p>
          <p>
            After k iterations the state is at angle (2k + 1) theta above the
            |s′⟩ axis:
          </p>
          <MathText value="\sin\!\big((2k+1)\theta\big)\,|w\rangle \;+\; \cos\!\big((2k+1)\theta\big)\,|s'\rangle" display />
          <p>
            The chance of measuring the answer is the square of the |w⟩
            amplitude:
          </p>
          <MathText value="P(k) \;=\; \sin^2\!\big((2k+1)\,\theta\big)" display />
          <p>
            Everything the chapter has left to say is a reading of that formula.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            Grover is a rotation in the plane spanned by |w⟩ and |s′⟩, by 2
            theta per iteration, where sin theta is 1 over root N. The success probability
            after k iterations is sin squared of (2k + 1) theta.
          </Takeaway>

          <Trap
            claim="A big register means a huge space to move through."
            truth="The state never leaves a plane, whatever n is. That is why the algorithm can be analysed exactly with school trigonometry, and why the only quantity that depends on N is one angle."
          />
        </Rail>
        </Split>

        <Figure
          id="rotation"
          label="The state as a vector between two mirrors"
          wide
          bleed
          caption="The horizontal axis is |s′⟩ and the vertical axis is |w⟩. Step through half iterations. The oracle drops the vector below the horizontal axis and the diffusion throws it past where it started, which is a turn by 2 theta. The angle per iteration shrinks as N grows, and that shrinking is the square root."
        >
          <TwoReflections />
        </Figure>

        <SelfCheck
          question="At N = 4, what is theta, and what does the formula give after one iteration?"
          answer="sin theta = 1/2, so theta is 30 degrees. After one iteration the state is at (2 + 1) times 30, which is 90 degrees, and sin squared of 90 degrees is 1. That is the certainty the worked example in part 03 found by arithmetic, from the other direction."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-count') && (
      <Part
        id="part-count"
        index={5}
        eyebrow="The count"
        title="Where root N comes from"
        lede="The famous number is one line of trigonometry away, now that the rotation angle is known."
      >
        <Split>
        <Prose>
          <p>
            The state starts at theta and should end pointing at |w⟩,
            which is a right angle away. Each iteration adds 2 theta. So the
            ideal number of iterations solves
          </p>
          <MathText value="(2k+1)\,\theta \;=\; \frac{\pi}{2} \qquad\Longrightarrow\qquad k \;=\; \frac{\pi}{4\theta} - \frac12" display />
          <p>
            For large N the angle theta is close to 1 over root N, because
            arcsin of a small number is about that number. Substituting gives
            the count everyone quotes:
          </p>
          <MathText value="k \;\approx\; \frac{\pi}{4}\sqrt N" display />
          <p>
            That is the whole derivation. The square root is not a trick and it
            is not a guess: it is the reciprocal of the starting angle, and the
            starting angle is small because one candidate out of N carries very
            little of an equal superposition.
          </p>
          <p>
            Two practical notes. The count has to be a whole number, so the real
            answer is that formula rounded, and the rounding is why success is
            usually a little short of certain. And the count depends only on N,
            so it is fixed before the run starts. Grover is not a search that
            stops when it finds something.
          </p>
        </Prose>

        <Figure
          id="count"
          label="Success against iteration count"
          caption="The curve is sin squared of (2k+1) theta. Raise N and the peak moves right, like root N, while the classical count in the readout moves right like N. The dashed line is the best whole number of iterations."
        >
          <RotationCount />
        </Figure>
        </Split>

        <Worked
          title="How many iterations for a million candidates"
          question="N = 2²⁰, which is 1,048,576 candidates, with one answer. How many oracle calls?"
          steps={[
            { do: 'theta = arcsin(1/root N) = arcsin(1/1024), which is about 0.000977 radians.', why: 'Root of 2²⁰ is 2¹⁰ = 1024.' },
            { do: 'k = pi/(4 theta) - 0.5, which is about 804.', why: 'The state has to cover a right angle in steps of 2 theta.' },
            { do: 'Check against the shortcut: (pi/4) root N = 0.785 × 1024, which is about 804.', why: 'The two agree because theta is small enough that arcsin is nearly the identity.' },
          ]}
          answer="About 804 oracle calls, against about 524,000 on average classically. That is the quadratic speedup in one concrete case: a factor of 650, not a factor of a million."
        />

        <Row>
        <Takeaway>
          The best iteration count is about (pi/4) root N. It comes from
          covering a right angle in steps of 2 theta, with sin theta equal to 1
          over root N, and it is decided before the algorithm runs.
        </Takeaway>

        <Trap
          claim="Grover runs until it finds the answer."
          truth="It cannot. Looking to see whether the answer has been found means measuring, and measuring collapses the state and destroys the progress. The number of iterations is computed from N in advance and the measurement happens once, at the end."
        />
        </Row>

        <SelfCheck
          question="If N goes up by a factor of 100, what happens to the number of iterations?"
          answer="It goes up by a factor of 10, because the count grows like root N. The classical count goes up by 100. That widening gap is the entire benefit, and it widens like a square root and never faster."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-overshoot') && (
      <Part
        id="part-overshoot"
        index={6}
        eyebrow="Stopping"
        title="Run it too long and it gets worse"
        lede="The most surprising fact about Grover, and the one no reader believes until they watch the bars come back down."
      >
        <Split lean>
        <Prose>
          <p>
            The iteration is a rotation by a fixed angle. It has no idea where
            the state currently points, and it does not stop when the state
            reaches |w⟩. Applied again, it carries on turning, past the
            answer and away from it.
          </p>
          <p>
            The formula says so plainly. P(k) is sin squared of (2k + 1) theta,
            and a sine squared comes back down after a right angle. At N = 4,
            one iteration gives certainty and two give 25 percent, which is
            exactly the probability you started with.
          </p>
          <p>
            So more work makes the answer less likely. That is not true of any
            classical search, and it is the clearest sign that this is
            interference rather than checking.
          </p>
          <p>
            Certainty is also rare. The best whole number of iterations usually
            lands slightly short of a right angle, so the peak is high but below
            1. At N = 8 the best run succeeds about 94.5 percent of the time.
            That is not a problem in practice: measure, run the candidate you got
            through the checker once, and repeat the whole thing if it says no.
            Checking is cheap and a failure costs one more run.
          </p>
          <p>
            N = 4 is the exception where the rotation lands exactly on the
            answer. It is also the size every short demonstration uses, which is
            why so many people believe Grover is deterministic.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            Grover has a best number of iterations and going past it lowers the
            success probability. Success at the best count is high but usually not
            certain, and a failed run is detected by checking the answer and fixed
            by running again.
          </Takeaway>

          <Trap
            claim="N = 4 with one iteration shows how the algorithm behaves."
            truth="It shows the one case that is exactly certain. Everywhere else the peak is short of 1 and the count is more than one, so a demonstration at N = 4 teaches two wrong things at once."
          />
        </Rail>
        </Split>

        <Figure
          id="run"
          label="A whole run, allowed to go too far"
          wide
          caption="Scrub through the run. The bars climb while the state turns towards the answer, and past the best count they fall again. The amplitudes come from the same module as the lab at the foot of this chapter, so the two agree exactly."
        >
          <GroverRun />
        </Figure>

        <SelfCheck
          question="You run twice the optimal number of iterations. Roughly what happens?"
          answer="The state has turned through about 180 degrees from the starting axis, so it points almost along the unmarked directions and the chance of finding the answer is near zero, which is worse than the guess you started with. Keep going and it climbs again, because sine squared is periodic. That is why running longer is not a safe default: it is not an improvement in either direction unless you know exactly where on the curve you are."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-circuit') && (
      <Part
        id="part-circuit"
        index={7}
        eyebrow="The gates"
        title="What the machine actually runs"
        lede="Reflecting about a mean does not look like something built from H, X and controlled Z. Here it is, running on the same engine as the sandbox."
      >
        <Split lean>
        <Prose>
          <p>
            The oracle is built from the marked string, not looked up. Put an X
            on every wire where the marked string has a 0, apply a Z controlled
            on all the other wires, then undo the X gates. The controlled Z fires
            only when every wire is 1, which after the X gates means only on the
            marked string.
          </p>
          <p>
            The diffusion step is the same controlled Z, wrapped differently.
            Hadamards on every wire, X on every wire, the controlled Z, then the
            X gates and the Hadamards again:
          </p>
          <MathText
            value="D \;=\; H^{\otimes n}\,\big(2|0\rangle\langle 0| - I\big)\,H^{\otimes n} \;=\; 2|s\rangle\langle s| - I"
            display
          />
          <p>
            Read it right to left. The Hadamards turn the equal superposition
            into the all zeros state, the middle flips the sign of everything
            except all zeros, and the Hadamards turn it back. Reflecting about
            all zeros in one basis is reflecting about the mean in the other.
          </p>
          <p>
            Two things are worth noticing before the figure. The circuit contains
            no measurement until the very end, because a measurement in the
            middle would collapse the state and throw the rotation away. And the
            gate cost per iteration is small, roughly 4n single qubit gates plus
            two multi controlled Z gates, so the query count really is the thing
            that matters.
          </p>
          <p>
            The multi controlled Z is not free on real hardware. It has to be
            built from two qubit gates and usually some helper qubits, and on an
            error corrected machine that is the expensive part of an iteration.
            That cost is separate from the query count, and part 09 is where it
            starts to matter.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            The oracle is X gates around a multi controlled Z, built from the
            marked string. The diffusion is the same controlled Z between
            Hadamards and X gates, which is a reflection about all zeros conjugated
            into a reflection about the mean.
          </Takeaway>

          <Trap
            claim="You could measure halfway to check on progress."
            truth="A measurement collapses the register to one candidate and destroys the amplitudes the rotation was building. The whole run is one uninterrupted sequence of gates, and there is exactly one measurement, at the end."
          />
        </Rail>
        </Split>

        <Figure
          id="circuit"
          label="The circuit, stepped, on the project's own simulator"
          wide
          caption="Three qubits, eight candidates, two iterations. Step the stages and watch the same bars the arithmetic figures drew. Change the marked candidate and the X gates inside the oracle move to the wires that candidate has a 0 on."
        >
          <GroverCircuit />
        </Figure>

        <SelfCheck
          question="The oracle circuit contains the marked string. Is that cheating?"
          answer="In the figure, yes, and it is honest about it. A real oracle is a circuit for the checker, such as an encryption function compared against a known plaintext, and the marked string is nowhere in it. The figure builds the oracle from the answer because a three qubit demonstration has nothing else to check, and the algorithm around it never reads that string."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-solutions') && (
      <Part
        id="part-solutions"
        index={8}
        eyebrow="More than one"
        title="Several answers, a count you must guess"
        lede="Every real use of Grover has an unknown number of answers, and the iteration count depends on that number."
      >
        <Split>
        <Prose>
          <p>
            Say M candidates are marked rather than one. The geometry is
            unchanged. Let |w⟩ now be the even spread over the M marked
            states and |s′⟩ the even spread over the rest. The state stays in
            the plane they span, and only the starting angle changes.
          </p>
          <MathText value="\theta \;=\; \arcsin\!\sqrt{\frac{M}{N}}, \qquad k \;\approx\; \frac{\pi}{4}\sqrt{\frac{N}{M}}" display />
          <p>
            More answers means a larger starting angle, so fewer iterations are
            needed. Four answers in a space of a million need half as many
            iterations as one answer does.
          </p>
          <p>
            That is the good news and it comes with a catch that is easy to
            miss. The iteration count is chosen before the run, and now it
            depends on M. Guess M too small and you over-rotate, exactly as in
            part 06, and the run can end up worse than a random guess.
          </p>
          <p>
            There are two standard fixes. Quantum counting estimates M first, by
            running phase estimation (taught later, in{' '}
            <LessonLink id="phase_estimation" />) on the Grover iteration to measure its
            rotation angle, and costs about root N queries of its own. Or run
            with an iteration count drawn at random from a range that grows each
            time it fails, which keeps the expected cost at order root N and
            makes the constant worse.
          </p>
          <p>
            Either way, not knowing M is a real cost and not a footnote.
          </p>
        </Prose>

        <Figure
          id="solutions"
          label="Guessing the number of answers"
          caption="Set how many candidates are actually marked, then set how many the run assumed when it chose its iteration count. When the two disagree the state over-rotates and the chance of landing on an answer falls, sometimes below where it started."
        >
          <ManySolutions />
        </Figure>
        </Split>

        <Worked
          title="Four answers instead of one"
          question="N = 1024 and M = 4. How many iterations, and what does the wrong assumption cost?"
          steps={[
            { do: 'theta = arcsin(root(4/1024)) = arcsin(1/16), about 0.0625 radians.', why: 'M over N is 1 over 256, and its square root is 1 over 16.' },
            { do: 'k = pi/(4 theta) - 0.5, which rounds to 12.', why: 'Half as many as the 25 iterations one answer would need, because the starting angle doubled.' },
            { do: 'Run 25 iterations by assuming M = 1: the state turns through about (51)(0.0625) radians, which is 3.19, well past a right angle.', why: 'The rotation does not stop at the answer.' },
          ]}
          answer="About 12 iterations is right. Using 25 rotates the state well past the answer and back down, and the chance of measuring an answer falls to well under 1 percent. Twice the work, for a result far worse than guessing."
        />

        <Row>
        <Takeaway>
          With M answers the angle is arcsin of root M over N and the count is
          about (pi/4) root (N over M). The count must be fixed in advance, so an
          unknown M has to be estimated or worked around, and both cost extra.
        </Takeaway>

        <Trap
          claim="More solutions can only make the search easier."
          truth="They make the ideal run shorter and they make choosing the run length harder. If you do not know M, a longer run is not a safer one, which is the opposite of every classical search."
        />
        </Row>

        <SelfCheck
          question="What happens if M is larger than N over 2?"
          answer="The starting angle is already past 45 degrees, so a single iteration over-rotates and the algorithm is the wrong tool. It is also unnecessary: with that many answers, picking a candidate at random and checking it succeeds more than half the time."
        />
      </Part>
      )}

      {/* 09 */}
      {show('part-speedup') && (
      <Part
        id="part-speedup"
        index={9}
        eyebrow="The size of the win"
        title="Quadratic, optimal, and often not enough"
        lede="What a square root buys at real sizes, why nothing better exists, and the two places the saving is spent before you get it."
      >
        <Split lean>
        <Prose>
          <p>
            A quadratic speedup halves the exponent. A problem needing 2<sup>40</sup>{' '}
            classical queries needs about 2<sup>20</sup> quantum ones, which is a real and
            useful saving. A problem needing 2<sup>128</sup> needs about 2<sup>64</sup>, which is
            still far out of reach.
          </p>
          <p>
            That is the difference between Grover and Shor. Shor takes an
            exponential cost down to a polynomial one, and the problem changes
            category. Grover takes an exponential cost down to its square root,
            and the problem stays exponential.
          </p>
          <p>
            Two costs sit either side of the query count and both are often left
            out. The oracle has to be a reversible circuit for the checker, run
            once per iteration, and for something like AES that circuit is
            large. And the iterations are strictly sequential, because each one
            needs the state the last one produced, so a million machines cannot
            share the work the way they can classically.
          </p>
          <p>
            For AES-128 the sums come out at about 2<sup>64</sup> sequential evaluations
            on error corrected hardware, which nobody can run. The standard
            response is to double the key length, and it is cheap. Grover is a
            reason to prefer AES-256 and not a reason to panic.
          </p>
          <p>
            One more fact is in the algorithm's favour. Root N is not just what
            this algorithm achieves, it is the floor for the problem: any quantum algorithm with
            nothing but the checker needs at least about root N queries, and that
            was proved before Grover was found. So this algorithm is optimal.
            For most quantum algorithms nobody knows whether something faster is
            waiting.
          </p>
        </Prose>

        <Rail>
          <RealWorld title="Where the quadratic factor is enough">
            <p>
              It is enough when the exponent is small to begin with. Sub-routines
              inside larger quantum algorithms are the main case: finding a minimum,
              counting solutions, speeding up collision search, and the inner loops
              of some optimisation and machine learning proposals. It is rarely
              enough when the exponent is a cryptographic key length.
            </p>
          </RealWorld>

          <Takeaway>
            Grover halves the exponent, which changes what is feasible only when
            the exponent was small enough to start with. It is provably the best
            possible for unstructured search, and it is not an exponential
            speedup.
          </Takeaway>

          <Trap
            claim="Grover breaks modern cryptography."
            truth="It halves the effective key length of a symmetric cipher, which is answered by doubling the key. The cryptography actually broken by quantum computers is the public key kind, and the algorithm that does it is Shor's, which is a different mechanism entirely."
          />
        </Rail>
        </Split>

        <Figure
          id="scaling"
          label="Queries at sizes worth caring about"
          wide
          caption="Counts are oracle queries, not seconds. Halving the exponent is worth having at small sizes and does not rescue a 128 bit search, because 2⁶⁴ sequential evaluations of a checker is not a computation anyone can run."
        >
          <SearchScaling />
        </Figure>

        <SelfCheck
          question="Why does a quadratic speedup not change whether a problem is tractable?"
          answer="Because the square root of an exponential is still exponential. 2ⁿ becomes 2 to the power n/2, so the problem grows just as fast, and doubling n undoes the whole saving. An exponential speedup takes 2ⁿ to something like n³, which grows in a completely different way."
        />
      </Part>
      )}

      {/* 10 */}
      {show('part-traps') && (
      <Part
        id="part-traps"
        index={10}
        eyebrow="Recap"
        title="The chapter on one page"
        lede="Each claim the chapter made, with what it rests on and the part that shows it."
      >
        <Split>
        <Figure
          id="catalogue"
          label="Nine claims, and what each rests on"
          caption="One row per part. The first line is the claim. The second line is the reason it holds: a formula, a count or a reflection you can check in that part's figure."
        >
          <SearchRecap rows={RECAP} />
        </Figure>

        <Rail>
          <Takeaway>
            Grover finds an input a checker accepts in about (pi/4) root (N over M)
            calls, by alternating a phase mark with a reflection about the mean.
            The pair is a rotation by a fixed angle in a plane, which is why there
            is a best number of iterations, why going past it is harmful, and why
            the count is a square root.
          </Takeaway>

          <SelfCheck
            question="One sentence: what does Grover actually do?"
            answer="It converts a mark that no measurement can see into a height that one can, a fixed amount at a time, and the amount per step is small enough that about root N steps are needed. Everything else in the chapter is a consequence of that rate."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>Amplitude amplification is now a tool rather than a story. It reappears as a subroutine inside larger algorithms. The next lesson, <LessonLink id="quantum_walks" />, closes this course, and Course 4 is where the exponential speedups live.</>}
        settled={[
          'State the search problem precisely, and say which problems are not it.',
          'Show that the oracle changes no probability, and say why that matters.',
          'Work the diffusion step by hand and predict where an amplitude lands.',
          'Derive the root N count from the rotation angle.',
          'Say what over-rotation is, and what an unknown number of answers costs.',
        ]}
        deferred={[
          {
            k: 'Amplitude amplification',
            v: 'The general form. Any procedure that succeeds with probability p can be boosted with about 1 over root p repetitions, and Grover is the case where p is 1 over N.',
          },
          {
            k: 'Quantum counting',
            v: <>Phase estimation applied to the Grover iteration, which measures the rotation angle and so estimates how many answers there are. It comes after <LessonLink id="phase_estimation" /> in Course 4.</>,
          },
          {
            k: 'The lower bound',
            v: 'The proof that root N queries are necessary. It is a hybrid argument about how little one query can change a state, and it predates the algorithm.',
          },
          {
            k: 'Quantum walks',
            v: <>Where search goes when the space does have structure, such as a graph. That is the next lesson, <LessonLink id="quantum_walks" />, and the speedups there can beat root N.</>,
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

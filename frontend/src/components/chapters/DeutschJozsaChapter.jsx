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
import OracleBox from './figures/OracleBox.jsx'
import ClassicalQueries from './figures/ClassicalQueries.jsx'
import OracleAsGate from './figures/OracleAsGate.jsx'
import PhaseKickback from './figures/PhaseKickback.jsx'
import DJCircuit from './figures/DJCircuit.jsx'
import SignedRegister from './figures/SignedRegister.jsx'
import InterferenceSum from './figures/InterferenceSum.jsx'
import VerdictReadout from './figures/VerdictReadout.jsx'
import BrokenPromise from './figures/BrokenPromise.jsx'
import TheGapHonestly from './figures/TheGapHonestly.jsx'
import SearchRecap from './figures/SearchRecap.jsx'
import './chapters.css'

/**
 * Deutsch-Jozsa, the fourth intermediate chapter, and the first algorithm in
 * the course that is faster than any classical one.
 *
 * Chapters 7 and 8 were about moving things. This one goes back to computing,
 * and it is the first time the reader is shown a complete quantum algorithm
 * rather than a protocol. Everything it needs is already in hand: Hadamards
 * from chapter 2, superposition and interference from chapter 3, the
 * measurement rule from chapter 4, and a multi-qubit register from chapter 6.
 * Nothing new is introduced except the oracle and phase kickback.
 *
 * The chapter is arranged around two risks, which are the two ways a reader
 * comes away from this algorithm with something false.
 *
 * The first is believing the speedup comes from evaluating f everywhere at
 * once. It does not, and the chapter is careful about where it says so. Part
 * 05 puts the whole table in the register and then states plainly that
 * measuring there returns one random input and nothing else. The work is done
 * by part 06, where interference turns a sign pattern into a height. Splitting
 * those two parts is the main structural decision here: they are usually one
 * paragraph, and that paragraph is where "quantum parallelism" gets smuggled
 * in as an explanation.
 *
 * The second is believing the exponential speedup is the headline. Part 09
 * gives the honest version on one set of axes: against exact classical
 * algorithms the gap is exponential, and against a classical algorithm allowed
 * to be wrong once in a billion it is about thirty queries against one, at
 * every n. Both numbers are true and only quoting the first is how the field's
 * worst overclaims start. A reader who leaves with the caveat will understand
 * why Simon and Shor are the ones that matter.
 *
 * Order of the mechanism, which is the part that is easy to get wrong:
 *  - Part 03 makes the oracle reversible before it is used, because the XOR
 *    looks arbitrary until the alternative has been broken on screen.
 *  - Part 04 does kickback on one input with no superposition anywhere, which
 *    is the only way it is ever clearly seen.
 *  - Part 05 adds superposition to a mechanism the reader already believes.
 *
 * Part 08 is the promise, and it is late on purpose. A reader is only ready to
 * care what the promise buys once they have watched the algorithm work, and
 * the demonstration is that breaking it produces no error, just an answer that
 * is quietly meaningless.
 *
 * Figures run on lib/quantum/simulator.js through registerMath.js, with the
 * problem itself in figures/deutsch.js. Two figures compute from the truth
 * table instead, because part 08 needs a function no small gate sequence
 * expresses; the test asserts the two routes agree wherever both exist.
 *
 * Voice: as the rest of the course. Short sentences, plain words, and no em
 * dashes anywhere a reader sees.
 */

/* The figure order, which is where figure numbers come from. Keep it in step
   with the JSX below. */
const FIGURES = [
  'promise', 'classical', 'unitary', 'kickback', 'circuit', 'signs', 'sum',
  'verdict', 'broken', 'gap', 'catalogue',
]

/* The closing recap, one row per part: what the part claimed and what that
   claim rests on. Plain strings, because the recap is read as sentences. */
const RECAP = [
  { part: 1, claim: 'The task is one bit about f: constant or balanced. The promise says f is one of the two.', basis: 'Any single answer from the box fits both kinds, so the property is global.' },
  { part: 2, claim: 'A deterministic classical algorithm needs 2ⁿ⁻¹ + 1 queries in the worst case.', basis: 'Half the table can be all zeros for a balanced f, so one query past half is needed, whichever inputs you pick.' },
  { part: 3, claim: 'The oracle sends |x⟩|y⟩ to |x⟩|y XOR f(x)⟩.', basis: 'An overwrite sends two inputs to the same output and cannot be undone. XOR keeps every row distinct, so the oracle is unitary.' },
  { part: 4, claim: 'With the target in |−⟩, the oracle multiplies |x⟩ by -1 when f(x) is 1 and leaves the target unchanged.', basis: 'X|−⟩ = -|−⟩, and a scalar in front of a product can be written on the input wire.' },
  { part: 5, claim: 'One query writes the whole truth table into the register as signs, and measuring then tells you nothing.', basis: 'Every term keeps magnitude 1 over root 2ⁿ, and probability ignores sign.' },
  { part: 6, claim: 'After the closing Hadamards, the amplitude of |0...0⟩ is the average of the signs: plus or minus 1 if f is constant, 0 if f is balanced.', basis: 'Every sign enters that one amplitude with weight 1 over 2ⁿ, and a balanced f has equal numbers of each sign.' },
  { part: 7, claim: 'All zeros means constant, anything else means balanced, with certainty. For f(x) = a.x the register reads a.', basis: 'The two possible amplitudes are exact, and the Hadamard transform of the signs of a parity is a single basis state.' },
  { part: 8, claim: 'Without the promise, the circuit still returns a verdict, and the verdict means nothing.', basis: 'The all zeros amplitude can take any value between -1 and 1, and the rule has no output for neither.' },
  { part: 9, claim: 'The gap is exponential against exact classical algorithms and about thirty queries against one against randomized ones.', basis: 'k agreeing random queries fool a randomized algorithm with probability about 2¹⁻ᵏ, whatever n is.' },
]

const RECORD = [
  { k: 'Assumes', v: <>Course 1 and <LessonLink id="multi_qubit_system" />: Hadamards, interference, the measurement rule, and a register of n qubits.</> },
  { k: 'Figures', v: '11: ten live figures and a one page recap' },
  { k: 'Practice', v: 'Three worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

export default function DeutschJozsaChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('deutsch_jozsa', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="deutsch_jozsa"
        title="The Deutsch-Jozsa Algorithm"
        lede="The first algorithm with a proven speedup over every exact classical method. A function is hidden in a box, you are promised it is one of two kinds, and you have to say which. A classical method that must be right every time can cost more than half the table. Here it costs one query, at any size, with certainty."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>State the problem and why half the table settles nothing.</li>
            <li>Explain why an oracle must be an XOR rather than an assignment.</li>
            <li>Derive phase kickback, and say which wire ends up carrying the answer.</li>
            <li>Say what interference does that superposition alone cannot.</li>
            <li>Give the honest size of the speedup, including the caveat.</li>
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
        title="A function in a box, and a promise about it"
        lede="The setup is artificial and it is meant to be. It is the smallest question with a provable quantum advantage, which is why it is the first algorithm anyone learns."
      >
        <Split>
        <Prose>
          <p>
            The previous course ended with <LessonLink id="quantum_networking" />,
            which was about moving qubits from one place to another. This
            course goes back to computing. It starts with the first complete
            quantum algorithm: a short circuit that answers a question with
            fewer queries than any classical method can.
          </p>
          <p>
            You are given a function f. It takes an n bit input and returns a
            single bit. You may hand it an input and read back the answer, and
            you may not look inside it. Each time you hand it an input, that
            counts as one query, and queries are what we are counting.
          </p>
          <p>
            Along with the box comes a promise. The function is one of exactly
            two kinds. It is <b>constant</b>, meaning it returns the same
            answer for every input. Or it is <b>balanced</b>, meaning it returns
            0 for exactly half the inputs and 1 for the other half.
          </p>
          <p>
            The task is to say which kind it is. Not what f does, not its truth
            table, just the one word. This is a global property: no single
            answer from the box can settle it, because any one answer is
            consistent with both kinds.
          </p>
          <p>
            The promise is a strong assumption, and it is worth being
            suspicious of it now. Most functions are neither constant nor
            balanced. Ruling those out is not a technicality, and part 08 comes
            back to it once the algorithm is built.
          </p>
          <p>
            Nobody has this problem in practice. That is fine. The point of
            Deutsch-Jozsa is not that the answer is useful, it is that the
            speedup is provable, and a proof needs a question narrow enough to
            reason about completely.
          </p>
        </Prose>

        <Figure
          id="promise"
          label="The box, and the tally that decides its kind"
          caption="Pick a function and an input size. Nothing about the box tells you which kind it is. Open the table and count the ones: none or all means constant, exactly half means balanced. Try one of the illegal functions to see the third answer the promise exists to rule out."
        >
          <OracleBox />
        </Figure>
        </Split>

        <Row>
        <Takeaway>
          One bit out, n bits in, and a promise that the answer column is either
          uniform or exactly split. The question is which, and the currency is
          queries.
        </Takeaway>

        <Trap
          claim="The algorithm works out what f is."
          truth="It works out one bit about f. Two different balanced functions are indistinguishable to it, and it never learns the truth table. Part 07 shows the register does say a little more than the verdict, but even that is far short of f."
        />
        </Row>

        <SelfCheck
          question="At n = 3 there are 8 inputs. How many functions from 3 bits to 1 bit are there, and how many of them are legal here?"
          answer="There are 2 to the power 8, which is 256 functions. Two of them are constant, and 70 of them are balanced, which is the number of ways to choose 4 of the 8 inputs to send to 1. So 72 of 256 are legal, and the promise rules out roughly three quarters of all functions."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-classical') && (
      <Part
        id="part-classical"
        index={2}
        eyebrow="The classical cost"
        title="Why half the table settles nothing"
        lede="The number to beat, and the reason it is a proper bound rather than the best anybody has managed so far."
      >
        <Split lean>
        <Prose>
          <p>
            Start querying. If two answers ever disagree, the function cannot be
            constant, so it is balanced and you are done in two queries. That is
            the lucky case and it is common.
          </p>
          <p>
            The unlucky case is the one that sets the price. Suppose every
            answer so far has been 0. How many of those do you need before you
            can say the function is constant?
          </p>
          <p>
            Exactly half the inputs can return 0 and the function still be
            balanced, with every 1 hiding in the half you have not checked. So
            checking half is not enough. Checking one more than half is, because
            a balanced function only has half a table of zeros to offer.
          </p>
          <MathText value="\text{worst case} = 2^{\,n-1} + 1 \text{ queries}" display />
          <p>
            This is a lower bound as well as an upper one. It is not that nobody
            has found a cleverer classical algorithm. It is that no such
            algorithm exists, because the difficulty is not which inputs you
            choose to look at: half the table genuinely does not determine the
            answer, whichever half it is.
          </p>
          <p>
            At n = 10 that is 513 queries. At n = 20 it is over half a million.
            The quantum algorithm will use one, at every n, and it will be
            certain rather than likely.
          </p>
        </Prose>

        <Rail>
          <Trap
            claim="A cleverer choice of which inputs to check would do better."
            truth="It would not. Any half of the table is consistent with both kinds, so no strategy for picking inputs escapes it. This is why the bound is a proof and not a record."
          />

          <Takeaway>
            Two queries in the best case, and one more than half the table in the
            worst. The worst case is what a deterministic algorithm must survive,
            and it grows exponentially in n.
          </Takeaway>
        </Rail>
        </Split>

        <Figure
          id="classical"
          label="Running the worst case, one query at a time"
          wide
          caption="Query inputs one at a time and watch the verdict stay undecided. At exactly half the table every answer agrees and the function could still be either kind. The next query is the one that settles it, which is where the plus one comes from."
        >
          <ClassicalQueries />
        </Figure>

        <Worked
          title="The cost at n = 4"
          question="Sixteen possible inputs. How many queries in the worst case, and what does the unlucky sequence look like?"
          steps={[
            'Half of 16 is 8, so eight answers can agree and settle nothing.',
            'Suppose the first eight queries all return 0. A constant 0 function produces this. So does a balanced function whose eight 1s are exactly the inputs not yet checked.',
            'Query a ninth input. If it returns 1 the function is balanced. If it returns 0 there are now nine zeros, and a balanced function has only eight to give, so it must be constant.',
          ]}
          answer="Nine queries, which is 2³ + 1. Either answer to the ninth query is decisive, which is what makes nine sufficient as well as necessary."
        />

        <SelfCheck
          question="You have checked 6 of 16 inputs and all returned 0. What can you rule out?"
          answer="Nothing yet. Constant 1 is ruled out, but that was ruled out by the first query alone. Both constant 0 and a balanced function are still possible, and will stay possible until the ninth query."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-oracle') && (
      <Part
        id="part-oracle"
        index={3}
        eyebrow="The oracle"
        title="Putting a function into a circuit without breaking reversibility"
        lede="The gates lesson said every gate is reversible. A function that throws information away is not, so the first job is to fix that."
      >
        <Split>
        <Prose>
          <p>
            To query f on a quantum computer, f has to be a gate. That is a
            harder requirement than it sounds, because <LessonLink id="single_gates" /> established
            that every quantum gate is unitary, and a unitary is reversible.
          </p>
          <p>
            A function from n bits to 1 bit is not reversible. It has 2<sup>n</sup>{' '}
            possible inputs and 2 possible outputs, so a great many inputs share
            an output and there is no way back.
          </p>
          <p>
            The fix is standard and it is used by every algorithm in the rest of
            this course. Keep the input, and add a second register for the
            answer. Then instead of writing the answer into that register,
            exclusive-or it in.
          </p>
          <MathText value="U_f\,|x\rangle|y\rangle \;=\; |x\rangle\,|y \oplus f(x)\rangle" display />
          <p>
            The input wire x comes out unchanged. The target wire y comes out
            holding y XOR f(x). Nothing has been discarded, so the step can be
            undone, and applying U<sub>f</sub> twice returns everything to where it
            started because f(x) XOR f(x) is 0.
          </p>
          <p>
            If you set y to 0, the target ends up holding f(x), which is the
            ordinary query you would expect. Part 04 sets it to something else
            instead, and that is where the algorithm actually comes from.
          </p>
        </Prose>

        <Figure
          id="unitary"
          label="XOR against overwrite, on the same table"
          caption="Switch the rule for the target wire. Under XOR every input row lands on a different output row, so the table can be read backwards. Under overwrite two rows collide, the figure names which two, and the step becomes something no unitary can do."
        >
          <OracleAsGate />
        </Figure>
        </Split>

        <Row>
        <Takeaway>
          An oracle is a gate on n + 1 wires. It leaves the input alone and
          exclusive-ors f(x) into the target. That keeps it reversible, which is
          the only way f can appear in a circuit at all.
        </Takeaway>

        <Trap
          claim="One call to the oracle is cheaper than one classical evaluation of f."
          truth="It is not, and the algorithm does not claim it is. The oracle is built from ordinary gates and costs about what evaluating f costs. What we are counting is how many calls are needed, and the answer will be one instead of exponentially many."
        />
        </Row>

        <SelfCheck
          question="What does the oracle do to the state |x⟩|1⟩, and how does that differ from |x⟩|0⟩?"
          answer="It gives |x⟩ times |1 XOR f(x)⟩. So the target reads 1 when f(x) is 0, and 0 when f(x) is 1, which is the answer inverted. The input is untouched in both cases. Neither setting is more correct: the target holds whatever was there, exclusive-ored with the answer."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-kickback') && (
      <Part
        id="part-kickback"
        index={4}
        eyebrow="Phase kickback"
        title="The answer ends up on the wire the oracle did not write to"
        lede="Set the target to |−⟩ and something strange happens: the target does not change, and the input does."
      >
        <Split lean>
        <Prose>
          <p>
            Prepare the target in the state |−⟩, which is
            (|0⟩ minus |1⟩) over root 2. <LessonLink id="single_gates" /> called
            this the minus state and noted its one useful property: X leaves it
            alone except for a sign.
          </p>
          <MathText value="X|-\rangle \;=\; \tfrac{1}{\sqrt2}(|1\rangle - |0\rangle) \;=\; -\,|-\rangle" display />
          <p>
            Now apply the oracle with the input fixed at some x. The oracle
            flips the target when f(x) is 1 and does nothing when f(x) is 0. So
            the target comes out as |−⟩ either way, and the whole term picks up
            a factor of -1 exactly when f(x) is 1.
          </p>
          <MathText value="U_f\,|x\rangle|-\rangle \;=\; (-1)^{f(x)}\,|x\rangle|-\rangle" display />
          <p>
            Read that carefully. The factor sits in front of the whole product,
            so it can be written as belonging to either wire, and we choose to
            write it on the input. The target has not changed at all. The answer
            has been kicked back onto the input register as a phase.
          </p>
          <p>
            With one input this is a curiosity and nothing more. A minus sign in
            front of a single state is a global phase, and <LessonLink id="qubits_states" /> proved
            global phase is invisible to every measurement. It becomes useful
            only when there are several terms and the signs differ between them,
            which is the next part.
          </p>
        </Prose>

        <Rail>
          <Trap
            claim="The sign really belongs to the target, since that is the wire the oracle acted on."
            truth="A scalar in front of a product state belongs to neither wire in particular. Writing it on the input is a choice, and it is the useful choice, because the input register is the one about to be interfered."
          />

          <Takeaway>
            With the target in |−⟩, the oracle stops writing bits and starts
            writing signs. That is the whole mechanism, and every algorithm in the
            rest of this course uses it.
          </Takeaway>
        </Rail>
        </Split>

        <Figure
          id="kickback"
          label="The target does not move, the input picks up a sign"
          wide
          caption="One input wire, one target wire, no superposition over inputs. Compare the target's Bloch reading before and after: it is |−⟩ in every case. The sign appears on the input exactly when f(x) is 1, and it appears there without the oracle ever touching that wire."
        >
          <PhaseKickback />
        </Figure>

        <Worked
          title="Kickback with a constant oracle"
          question="f(x) = 1 for every x. What does the oracle do to |x⟩|−⟩ for each x, and why can no measurement see it?"
          steps={[
            'f(x) is 1 for every input, so the oracle flips the target on every branch.',
            'Flipping |−⟩ gives back |−⟩ with a minus sign, so every term picks up the same factor of -1.',
            'A single overall factor of -1 in front of the entire state is a global phase.',
          ]}
          answer="Every term is multiplied by -1, which changes no probability anywhere and is undetectable. This is why the algorithm cannot tell constant 0 from constant 1, and does not need to: both are constant."
        />

        <SelfCheck
          question="Why does the target have to be |−⟩ rather than |0⟩, given that |0⟩ is what would hold the answer?"
          answer="With the target at |0⟩ the answer is stored as an ordinary bit, and reading it gives you one value of f, which is one classical query. With the target at |−⟩ the answer becomes a sign on the input register, which is the only form that later interference can act on."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-superposition') && (
      <Part
        id="part-superposition"
        index={5}
        eyebrow="One query, every input"
        title="The whole truth table, in signs, after a single call"
        lede="Put the input register in a superposition of all 2ⁿ inputs first. The one oracle call then marks every one of them."
      >
        <Split lean>
        <Prose>
          <p>
            Apply a Hadamard to each of the n input wires. <LessonLink id="superposition" /> showed what
            this gives: an equal superposition of every n bit string, all 2<sup>n</sup> of
            them, each with the same amplitude.
          </p>
          <MathText value="H^{\otimes n}|0\rangle^{\otimes n} \;=\; \frac{1}{\sqrt{2^n}}\sum_{x} |x\rangle" display />
          <p>
            Now apply the oracle once, with the target in |−⟩. Kickback is
            linear, so it acts on every term separately, and each term gets the
            sign belonging to its own input.
          </p>
          <MathText value="\frac{1}{\sqrt{2^n}}\sum_{x} (-1)^{f(x)}|x\rangle \;\otimes\; |-\rangle" display />
          <p>
            The entire truth table is now in the register, written as signs, and
            it took one oracle call to put it there. This is the step people
            call quantum parallelism, and it is real.
          </p>
          <p>
            It is also, on its own, worth nothing. Every term still has the same
            magnitude, so every outcome is still equally likely. Measure now and
            you get one input chosen uniformly at random, which tells you
            nothing about f, and the state is gone.
          </p>
          <p>
            That is worth stating flatly because it is the most common
            misunderstanding about quantum computing. Evaluating a function
            everywhere at once is easy and by itself useless. The speedup comes
            from what happens next.
          </p>
        </Prose>

        <Rail>
          <Trap
            claim="The computer evaluated f at 2ⁿ places, so it did 2ⁿ times the work."
            truth="It applied one gate to one register. Nothing was evaluated 2ⁿ times, and nothing is stored 2ⁿ ways that you can read out. The register holds one state, and it is the interference of that state that produces an answer."
          />

          <Takeaway>
            One oracle call puts the whole truth table into the register as a
            pattern of signs. Nothing about that pattern is measurable yet,
            because the signs do not affect any probability.
          </Takeaway>
        </Rail>
        </Split>

        <Figure
          id="circuit"
          label="The circuit, stepped through"
          wide
          caption="Five stages on two input wires and one target. Step through and watch the count of terms carrying amplitude: one, then many, then many, then one. Spread out, mark, collapse back. Note that the two sets of Hadamards are the same gates doing opposite jobs."
        >
          <DJCircuit />
        </Figure>

        <Figure
          id="signs"
          label="Every input marked, by one query"
          wide
          caption="The register in the middle of the algorithm, straight from the simulator. Bars point up for a plus sign and down for a minus, and every bar is the same length because the oracle changed no magnitudes. A constant oracle gives one uniform sign, a balanced one gives exactly half of each. A measurement here cannot tell those apart."
        >
          <SignedRegister />
        </Figure>

        <SelfCheck
          question="Two different balanced oracles produce different sign patterns. What do their measurement statistics look like at this point in the circuit?"
          answer="Identical, and identical to a constant oracle's as well. Every outcome has probability 1 over 2ⁿ in all three cases. The sign patterns differ, and signs contribute nothing to probability, so no measurement here distinguishes anything."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-interference') && (
      <Part
        id="part-interference"
        index={6}
        eyebrow="Interference"
        title="Turning signs into heights"
        lede="The closing Hadamards do the work. One sum, over 2ⁿ terms, with only two possible answers."
      >
        <Split>
        <Prose>
          <p>
            Apply a Hadamard to each input wire again. To see what that does,
            look at just one outcome: the all zeros string. Its amplitude after
            the closing Hadamards is
          </p>
          <MathText value="\alpha_{0\ldots0} \;=\; \frac{1}{2^{n}}\sum_{x}(-1)^{f(x)}" display />
          <p>
            which is the plain average of the signs. No dot products, no cross
            terms, because every sign contributes with weight one to this
            particular outcome.
          </p>
          <p>
            Now use the promise. If f is constant, every sign is the same, so
            the average is +1 or -1 and the probability of reading all zeros is
            1. If f is balanced, exactly half the signs are +1 and half are -1,
            they cancel exactly, and the probability of reading all zeros is 0.
          </p>
          <p>
            There is nothing in between. The promise leaves the sum only two
            possible values, which is why one query is enough and why the answer
            is certain rather than probable. No shot count, no error bar.
          </p>
          <p>
            This is destructive interference doing the work, and it is the same
            mechanism <LessonLink id="superposition" /> introduced with two paths. Here there are 2<sup>n</sup>{' '}
            paths into the all zeros outcome, and a balanced function arranges
            for them to cancel in pairs.
          </p>
        </Prose>

        <Figure
          id="sum"
          label="The sum, one term at a time"
          caption="Add the signs up in order and watch the running total. A constant oracle walks it out to plus or minus one. A balanced oracle walks it out and back to exactly zero, which is cancellation rather than absence: the amplitude arrived and destroyed itself."
        >
          <InterferenceSum />
        </Figure>
        </Split>

        <Row>
        <Takeaway>
          The amplitude of the all zeros outcome is the average of the signs.
          The promise makes that average either plus or minus one, or exactly
          zero. Interference, not superposition, is what produces the answer.
        </Takeaway>

        <Trap
          claim="The final Hadamards undo the first ones."
          truth="They would, if the oracle had not run in between. That is exactly what the last row of the summary table describes: with no oracle call the register returns to all zeros and the algorithm reports constant for everything. The signs are what stops the two layers cancelling."
        />
        </Row>

        <Worked
          title="Both cases at n = 2"
          question="Four inputs. Work out the amplitude of |00⟩ for a constant oracle and for f(x) = x0."
          steps={[
            'Constant 0 gives signs +1, +1, +1, +1. The sum is 4, divided by 2² = 4, so the amplitude is 1.',
            'An amplitude of 1 means probability 1, and every other outcome must therefore be 0.',
            'For f(x) = x0 the signs follow the first bit: +1, -1, +1, -1. The sum is 0, so the amplitude is 0.',
            'Probability 0 means the all zeros outcome never happens, so whatever is measured, the verdict is balanced.',
          ]}
          answer="Amplitude 1 for the constant oracle and exactly 0 for the balanced one. Both results are exact, so a single run decides it with no repetition."
        />

        <SelfCheck
          question="A balanced oracle gives amplitude 0 for the all zeros outcome. Where did that amplitude go?"
          answer="Onto the other outcomes. Total probability is always 1, so the amplitude that cancelled at all zeros appears elsewhere in the register. Part 07 shows it is not spread randomly: for many oracles it concentrates on a single outcome that names which input bits f depends on."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-verdict') && (
      <Part
        id="part-verdict"
        index={7}
        eyebrow="The answer"
        title="Reading the register, and what else it says"
        lede="The verdict is one bit. The register is n bits, and the rest of it is not noise."
      >
        <Split lean>
        <Prose>
          <p>
            Measure the input register. If every wire reads 0, the function is
            constant. If any wire reads 1, it is balanced. That is the whole
            algorithm, and it used one oracle call.
          </p>
          <p>
            The verdict is certain. This is unusual, and it is worth pausing on:
            most quantum algorithms are probabilistic and have to be repeated.
            Here the promise makes the answer exact, so one run is the whole
            computation.
          </p>
          <p>
            The verdict uses one bit of an n bit answer, and the rest is free.
            Try a balanced oracle that depends only on the second input bit. The
            register does not come out random. It comes out with a single 1, on
            the wire the oracle read.
          </p>
          <p>
            That generalises. For any oracle of the form f(x) = a.x, meaning the
            parity of some subset of the input bits, the register reads back a
            itself, with certainty, from one query. Learning an n bit secret
            classically takes n queries, one per bit.
          </p>
          <p>
            That is the Bernstein-Vazirani algorithm, and it is Deutsch-Jozsa
            with nothing added. It is a smaller speedup, n queries down to one,
            and a more satisfying one, because the thing recovered is the
            function rather than a single fact about it.
          </p>
        </Prose>

        <Rail>
          <Trap
            claim="Since the result is exact, running the circuit twice is pointless."
            truth="It is pointless on a perfect simulator. On hardware it is not, because a real device has readout error and gate error, and repetition is how those are distinguished from the answer. The algorithm is exact, the machine is not."
          />

          <Takeaway>
            All zeros means constant, anything else means balanced, and the answer
            is exact. The measured string additionally names which input bits f
            reads, which is Bernstein-Vazirani for free.
          </Takeaway>
        </Rail>
        </Split>

        <Figure
          id="verdict"
          label="One query, one readout, the whole register"
          wide
          caption="The complete algorithm on the simulator, with every possible outcome drawn including the empty ones. A constant oracle puts everything on all zeros. A balanced one puts nothing there, and for these oracles it puts everything on a single other outcome whose 1s mark exactly the input bits the function depends on."
        >
          <VerdictReadout />
        </Figure>

        <SelfCheck
          question="An oracle at n = 4 returns the parity of the first and third input bits. What does the register read?"
          answer="A string with 1s on exactly those two wires and 0s on the other two, with certainty. It is not all zeros, so the verdict is balanced, and the position of the 1s says which bits the function actually used."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-promise') && (
      <Part
        id="part-promise"
        index={8}
        eyebrow="The promise"
        title="What happens when the function is neither"
        lede="Nothing objects. The circuit runs, the register reads something, and the answer is quietly meaningless."
      >
        <Split>
        <Prose>
          <p>
            Most functions from n bits to 1 bit are neither constant nor
            balanced. At n = 3 the promise rules out 184 of the 256 possible
            functions. So it is fair to ask what the algorithm does with one of
            the excluded ones.
          </p>
          <p>
            It does not fail. It has no way to fail. The circuit is the same
            circuit, the measurement returns a string, and the rule turns that
            string into one of two words.
          </p>
          <p>
            What changes is the amplitude of the all zeros outcome. It is still
            the average of the signs, but without the promise that average can
            be anything between -1 and 1. So the probability of reporting
            constant is somewhere strictly between 0 and 1, and two runs of the
            same circuit can disagree.
          </p>
          <p>
            This is the worst kind of wrong answer, because it looks exactly
            like a right one. There is no error flag and no warning. The
            algorithm was never given an output that means neither.
          </p>
          <p>
            So the promise is not a technical convenience. It is what makes the
            answer mean anything, and it is the reason Deutsch-Jozsa is a proof
            about a restricted problem rather than a useful tool.
          </p>
        </Prose>

        <Figure
          id="broken"
          label="Breaking the promise, and watching nothing complain"
          caption="The illegal oracles sit next to the legal ones. For a legal function the all zeros probability is exactly 1 or exactly 0. For an illegal one it slides to somewhere in between, so the verdict becomes a coin flip weighted by how close to balanced the function happened to be."
        >
          <BrokenPromise />
        </Figure>
        </Split>

        <Row>
        <Takeaway>
          Break the promise and the algorithm reports a confident answer that
          means nothing. The promise is a precondition, not a simplification,
          and it is what buys certainty.
        </Takeaway>

        <Trap
          claim="You could run it a few times and detect the inconsistency."
          truth="Sometimes, and only if you already suspected the promise was broken. A function very close to constant gives all zeros nearly every time, so a handful of runs looks exactly like a constant function. Detecting it reliably costs queries, which is the cost the algorithm was avoiding."
        />
        </Row>

        <SelfCheck
          question="A function at n = 3 returns 1 on 3 of the 8 inputs. What is the amplitude of the all zeros outcome?"
          answer="Five signs are +1 and three are -1, so the sum is 2 and the amplitude is 2 divided by 8, which is 0.25. The probability of reading all zeros is 0.0625, so the algorithm reports balanced about 94 percent of the time, and the function is not balanced."
        />
      </Part>
      )}

      {/* 09 */}
      {show('part-gap') && (
      <Part
        id="part-gap"
        index={9}
        eyebrow="The speedup, honestly"
        title="Exponential against what, exactly"
        lede="The gap is real, and it is against classical algorithms that must be right every time. Allow a classical algorithm to be wrong once in a billion and the picture changes a lot."
      >
        <Split lean>
        <Prose>
          <p>
            The headline is exponential. One query against 2<sup>n−1</sup> + 1 is as
            large a separation as query complexity allows, and it is proved
            rather than observed. That is the result, and it was the first of
            its kind.
          </p>
          <p>
            Now the caveat, which belongs in the same breath. Here is a
            classical algorithm: query ten inputs at random. If they all agree,
            say constant. Otherwise say balanced.
          </p>
          <p>
            It is wrong only when the function was balanced and all ten queries
            happened to land on the same side, which has probability about 2 to
            the power -9, or one in five hundred. Twenty queries takes that to
            one in five hundred thousand. Around thirty queries puts it below
            one in a billion.
          </p>
          <p>
            The number that matters is what is missing from those sentences: n.
            The randomized cost does not depend on the size of the problem at
            all. So against a classical algorithm allowed a vanishing chance of
            error, the real gap is about thirty queries against one.
          </p>
          <p>
            That is still a win. It is a constant factor rather than an
            exponential one, and a reader who leaves believing Deutsch-Jozsa
            demonstrates exponential quantum advantage in any practical sense
            has learned something false.
          </p>
          <p>
            What it does demonstrate is that the separation exists at all, in
            the exact setting, provably. Simon's algorithm is the next step and
            its speedup survives the randomized argument. <LessonLink id="shors_algorithm" />,
            which closes the next course, is the one that survives it and matters.
          </p>
        </Prose>

        <Rail>
          <Trap
            claim="Deutsch-Jozsa shows quantum computers are exponentially faster."
            truth="It shows one query problem where the exact classical cost is exponential. It says nothing about problems anyone has, and nothing about a classical algorithm willing to be wrong once in a billion. The honest sentence is that it was the first provable separation, and that is a claim about theory."
          />

          <RealWorld title="Why it still gets taught first">
            <p>
              Because every part of it is reusable. Prepare a uniform
              superposition, query an oracle once with the target in |−⟩, and
              interfere the result: that is the skeleton of Bernstein-Vazirani,
              Simon, Grover and phase estimation. The problem is a toy and the
              machinery is not.
            </p>
          </RealWorld>

          <Takeaway>
            Exponential against exact classical algorithms, and about thirty
            queries against one against randomized ones. Both are true. Quoting
            only the first is how the overclaims start.
          </Takeaway>
        </Rail>
        </Split>

        <Figure
          id="gap"
          label="Three costs, on one set of axes"
          wide
          caption="Queries against input size, on a log scale. The exact classical curve climbs out of the frame. The randomized one is flat, because being allowed to be wrong removes the dependence on n entirely. The quantum line sits at one. Change the allowed error and watch the flat line move up or down but never tilt."
        >
          <TheGapHonestly />
        </Figure>

        <SelfCheck
          question="Why does the randomized classical cost not depend on n?"
          answer="Because the chance of being fooled depends only on how many queries agreed, not on how many inputs exist. A balanced function sends half the inputs each way whatever n is, so each new random query is another coin flip, and k of them agreeing has probability about 2 to the power 1 minus k regardless of the size of the table."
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
          wide
          caption="One row per part. The first line is the claim. The second line is the reason it holds: a count, a formula or a cancellation you can check in that part's figure."
        >
          <SearchRecap rows={RECAP} />
        </Figure>

        <Rail>
          <Takeaway>
            Spread the inputs, put the target in |−⟩, query once so the answer
            lands as signs, then interfere so the signs become heights. Read the
            register: all zeros means constant. The promise is what makes the
            answer exact, and the speedup is exponential only against classical
            algorithms that are never allowed to be wrong.
          </Takeaway>

          <SelfCheck
            question="Which single idea from this chapter is used by every later algorithm in the course?"
            answer="Phase kickback. Preparing the target in |−⟩ so that an oracle writes its answer as a phase on the input register is what makes the answer something interference can act on, and Bernstein-Vazirani, Simon, Grover and phase estimation all open with the same move."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The first quantum algorithm is done. Everything after this reuses its skeleton and asks a question somebody actually has, starting with the next lesson, <LessonLink id="grovers_algorithm" />.</>}
        settled={[
          'State the problem, the promise, and why half the table settles nothing.',
          'Explain why an oracle is an XOR and what breaks if it is an assignment.',
          'Derive phase kickback and say which register ends up carrying the answer.',
          'Separate what superposition does from what interference does.',
          'Give the speedup honestly, including the randomized classical caveat.',
        ]}
        deferred={[
          {
            k: 'Bernstein-Vazirani',
            v: 'Already in your hands from part 07. The same circuit, read for the whole string rather than one bit, recovers an n bit secret in one query.',
          },
          {
            k: 'Simon\'s algorithm',
            v: 'The next real step, and the first speedup that survives the randomized argument part 09 makes. It is also the algorithm Shor\'s was built from.',
          },
          {
            k: 'The Fourier transform',
            v: <><LessonLink id="qft" />, which opens Course 4. The closing Hadamards here are the Fourier transform over n bits, and generalising them is what turns period finding into an algorithm.</>,
          },
          {
            k: 'Grover',
            v: <>The next lesson, <LessonLink id="grovers_algorithm" />. The same oracle, the same kickback, and a different way of using the marks. It gets a quadratic speedup on a problem that has no promise attached.</>,
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

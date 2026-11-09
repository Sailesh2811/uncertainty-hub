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
import TuTape from './figures/TuTape.jsx'
import TuQuadratic from './figures/TuQuadratic.jsx'
import TuGrowth from './figures/TuGrowth.jsx'
import TuColouring from './figures/TuColouring.jsx'
import TuErase from './figures/TuErase.jsx'
import TuGates from './figures/TuGates.jsx'
import TuBennett from './figures/TuBennett.jsx'
import './chapters.css'

/**
 * Turing Machines and Reversible Computing, the first lesson of QTM 10.3
 * Quantum Computation 3 (AICTE: "Turing machines and classical complexity:
 * P, NP, PSPACE; reversible computation").
 *
 * Follows Sipser, Introduction to the Theory of Computation (machines,
 * decidability, time complexity, P, NP, PSPACE), Nielsen and Chuang
 * section 3 (models of computation, reversible computation), Landauer
 * (1961) and Bennett (1973).
 *
 *  - 01 why a quantum course starts with classical machines.
 *  - 02 the Turing machine; binary increment step by step.
 *  - 03 universality, the Church-Turing thesis and the halting problem.
 *  - 04 counting steps, and big-O.
 *  - 05 P, NP and PSPACE; SAT by brute force.
 *  - 06 reductions: 3-colouring becomes SAT.
 *  - 07 Landauer: erasing a bit costs heat.
 *  - 08 reversible gates: Toffoli and Fredkin.
 *  - 09 Bennett: compute, copy, uncompute.
 *  - 10 why quantum circuits must be reversible.
 *  - 11 the chapter on one page.
 *
 * Every number comes from lib/complexity/turing.js; the chapter test pins
 * them.
 */

const FIGURES = ['tape', 'quadratic', 'growth', 'colouring', 'erase', 'gates', 'bennett']

const RECORD = [
  { k: 'Assumes', v: <>Logic gates (AND, OR, NOT) from <LessonLink id="electronics_for_quantum" />, qubits and the CNOT from <LessonLink id="multi_qubit_system" />, and the Toffoli gate from <LessonLink id="gate_decomposition" />. Big-O notation is defined here from the start.</> },
  { k: 'Figures', v: '7, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'A Turing machine is a finite rule table, a tape and a head. It is the reference definition of what a computer can do.', rests: 'Binary increment: three states, 1011 becomes 1100 in 8 steps (Fig. 1).' },
  { claim: 'One universal machine can run any other, and no machine decides whether every machine halts.', rests: 'Turing 1936. A step cap only says "not yet": the runaway machine is still running at 1,000 steps.' },
  { claim: 'Big-O keeps the fastest-growing term of a step count and drops constants.', rests: 'Palindrome check: (n + 1)(n + 2)/2 steps, 45 at n = 8 and 561 at n = 32, so O(n²) (Fig. 2).' },
  { claim: 'P is what can be solved in polynomial time; NP is what can be checked in polynomial time; PSPACE is what needs only polynomial memory.', rests: 'At 10⁹ steps a second, 2⁶⁰ steps take 36.5 years while n³ at n = 100 takes 1 ms (Fig. 3). Checking a SAT answer took 5 reads.' },
  { claim: 'A reduction rewrites one problem as another, so a solver for the second solves the first.', rests: '3-colouring a graph: 3V variables and V + 3V + 3E clauses; 21 for a triangle, 34 for four mutually joined vertices (Fig. 4).' },
  { claim: 'Erasing a bit costs at least kT ln 2 of heat, and an AND gate erases.', rests: '2.87 × 10⁻²¹ J at 300 K; AND destroys 1.19 bits (Fig. 5). Landauer 1961.' },
  { claim: 'Reversible gates permute bit strings, and the Toffoli alone is universal for classical logic.', rests: 'Toffoli swaps 110 and 111; with its target at 1 it is a NAND (Fig. 6).' },
  { claim: 'Any computation can be made reversible with no garbage by computing, copying the answer and uncomputing.', rests: 'Full adder: 4 gates leave 3 garbage wires; 10 gates leave none (Fig. 7). Bennett 1973.' },
  { claim: 'Quantum gates are unitary, hence reversible, so every quantum oracle is a reversible classical circuit with its garbage cleaned up.', rests: 'The oracle maps x, y to x, y ⊕ f(x); leftover garbage would spoil the interference of the next lesson.' },
]

export default function TuringMachinesChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('turing_machines_and_reversibility', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="turing_machines_and_reversibility"
        title="Turing Machines and Reversible Computing"
        lede="Before asking what a quantum computer can do faster, we need a precise answer to two older questions: what is a computer, and how do we measure how long a problem takes? This lesson builds the Turing machine, uses it to define P, NP and PSPACE, shows how one problem is rewritten as another, and then asks what computing costs in energy. The answer leads to reversible logic, which is the kind every quantum circuit has to use."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Run a Turing machine by hand from its rule table and count its steps.</li>
            <li>State the Church-Turing thesis and explain why the halting problem cannot be decided.</li>
            <li>Write a step count in big-O notation and compare polynomial with exponential growth.</li>
            <li>Define P, NP and PSPACE, and say what a certificate is.</li>
            <li>Reduce graph 3-colouring to satisfiability and count the clauses.</li>
            <li>Compute Landauer&apos;s bound and the information an irreversible gate destroys.</li>
            <li>Build a reversible full adder with Toffoli and CNOT gates and remove its garbage by uncomputing.</li>
            <li>Explain why a quantum oracle must be a reversible circuit with no garbage left over.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-why') && (
      <Part
        id="part-why"
        index={1}
        eyebrow="Why start here"
        title="A speedup is a claim about step counts"
        lede="What has to be fixed before you can say a quantum computer is faster than a classical one?"
      >
        <Split>
        <Prose>
          <p>
            A claim like &quot;Grover&apos;s algorithm searches faster&quot; or
            &quot;Shor&apos;s algorithm factors faster&quot; compares two
            numbers: the steps a quantum computer takes and the steps the best
            classical computer takes. The comparison only means something if
            both numbers are counted in a model everyone agrees on.
          </p>
          <p>
            That model is the <b>Turing machine</b>, defined by Alan Turing in
            1936. It is deliberately simple: a tape of symbols, a head that
            reads and writes one cell, and a finite table of rules. Every
            laptop, phone and supercomputer can be simulated by one, and every
            Turing machine by them, with at most a polynomial slowdown. So a
            problem that is fast on one is fast on the others, and
            &quot;fast&quot; becomes a property of the problem rather than of
            the hardware.
          </p>
          <p>
            The second half of this lesson asks a physical question: does
            computing have to cost energy? The answer is that only
            <b> erasing</b> information must. Computing without erasing is
            called <b>reversible computing</b>, and quantum mechanics forces
            it on us, because every quantum gate can be undone.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            Speedups are comparisons of step counts. The Turing machine fixes
            what a step is, and reversibility is the rule quantum circuits
            add.
          </Takeaway>

          <RealWorld title="Two questions, one lesson">
            The Algorithms and Complexity course asks where quantum speedups come from and
            whether they are proved. This lesson supplies the classical side
            of every comparison that follows.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="An algorithm runs in 1 s on a laptop and in 0.1 s on a supercomputer. Does that make the problem easier on the supercomputer, in the sense of this lesson?"
          answer="No. A constant factor of ten is a property of the hardware. The question here is how the step count grows with the size of the input, which is the same on both machines up to such factors."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-tm') && (
      <Part
        id="part-tm"
        index={2}
        eyebrow="The machine"
        title="A tape, a head and a table of rules"
        lede="How little does a machine need in order to compute anything at all?"
      >
        <Split>
        <Prose>
          <p>
            A <b>Turing machine</b> has three parts. The <b>tape</b> is a row
            of cells, unlimited in both directions, each holding one symbol
            from a finite alphabet such as 0, 1 and blank. The <b>head</b>{' '}
            sits over one cell. The machine is in one of finitely many
            <b> states</b>, which is its only memory apart from the tape.
          </p>
          <p>
            A <b>rule</b> says: in state q, reading symbol s, write symbol
            s&apos;, move the head left (L), right (R) or not at all (N), and
            go to state q&apos;. One application of a rule is one
            <b> step</b>. The machine is <b>deterministic</b>: for each
            state and symbol there is at most one rule. It stops when it
            enters a halting state, and the tape then holds the answer.
          </p>
          <p>
            Fig. 1 runs a machine that adds one to a binary number. In state
            <b> right</b> it moves to the end of the number. On the blank
            past the end it turns left and enters <b>carry</b>. In carry, a 1
            becomes 0 and the carry moves left; a 0 or a blank becomes 1 and
            the machine halts. Three states are enough.
          </p>
          <p>
            Press Step in Fig. 1 and watch one rule fire at a time: the head
            walks right to the blank, the carry turns the trailing 1s into 0s,
            and the Steps counter stops at 8 as 1011 becomes 1100.
          </p>
        </Prose>

        <Figure
          id="tape"
          label="A Turing machine, step by step"
          caption="Eleven tape cells around the head, with the state above it and the next rule below. Press Step to apply one rule. Binary increment turns 1011 into 1100 in 8 steps: four moves right, one turn at the blank, two carries and the final write. The palindrome check and unary addition use the same kind of table."
        >
          <TuTape />
        </Figure>
        </Split>

        <Worked
          title="Running binary increment by hand"
          question="Run the increment machine on 1011 and count its steps."
          steps={[
            { do: 'In state right, read 1, 0, 1, 1 and move right each time: 4 steps.', why: 'The rule for right leaves 0 and 1 unchanged and moves R.' },
            { do: 'Read the blank, move left, enter carry: step 5.', why: 'The number has ended; the carry starts at the last digit.' },
            { do: 'Read 1, write 0, move left (step 6); read 1, write 0, move left (step 7).', why: 'Each trailing 1 becomes 0 and passes the carry on.' },
            { do: 'Read 0, write 1, halt: step 8.', why: 'The carry is absorbed.' },
          ]}
          answer={<p>The tape reads 1100 after 8 steps. On 111 the machine also takes 8 steps and writes 1000: the carry runs off the left end and the blank there becomes 1.</p>}
        />

        <Row>
          <Takeaway>
            One step reads one cell, writes one cell, moves one cell and
            changes state. A finite rule table plus an unlimited tape is the
            whole machine.
          </Takeaway>

          <Trap
            claim="A Turing machine is a historical curiosity; real computers have random access memory."
            truth="A random access machine can be simulated on a Turing machine with a polynomial slowdown. Since complexity classes such as P ignore polynomial factors, the simple tape model gives the same classes."
          />
        </Row>

        <SelfCheck
          question="The unary addition machine turns 111+11 into 11111: it changes the + to 1, runs to the end and erases the last 1. How many steps does it take?"
          answer="8. Three moves over 111, one step writing 1 over the +, two moves over 11, one step turning left at the blank and one step erasing the last 1."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-limits') && (
      <Part
        id="part-limits"
        index={3}
        eyebrow="What machines cannot do"
        title="Universal machines and the halting problem"
        lede="One machine can run every other, so what simple question can no machine answer?"
      >
        <Split>
        <Prose>
          <p>
            A rule table is finite, so it can be written on a tape as a string
            of symbols. A <b>universal Turing machine</b> reads such a
            description plus an input, and does what the described machine
            would do. This is the idea of a stored-program computer: one piece
            of hardware, any program.
          </p>
          <p>
            The <b>Church-Turing thesis</b> says that anything that can be
            computed by a step-by-step procedure can be computed by a Turing
            machine. It is a thesis, not a theorem, because &quot;step-by-step
            procedure&quot; is not a mathematical definition. Every model
            proposed since 1936 has agreed with it, including quantum
            computers: a quantum computer can be simulated by a Turing
            machine, only slowly. So quantum computing changes how fast
            things can be computed, not what can be computed.
          </p>
          <p>
            A problem is <b>decidable</b> if some machine always halts with
            the correct yes or no. The <b>halting problem</b> asks: given a
            machine M and input x, does M halt on x? Turing proved no machine
            decides it. Suppose H did. Build D, which runs H on (M, M) and
            then does the opposite: it loops for ever if H says M halts on
            its own description, and halts otherwise. Now run D on D. If D
            halts, H said D loops; if D loops, H said D halts. Both are
            contradictions, so H cannot exist.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            Universal machines exist, and quantum computers compute the same
            functions as Turing machines. The halting problem is undecidable:
            no program can check every program.
          </Takeaway>

          <Trap
            claim="Run the machine for a long time; if it has not halted, it never will."
            truth="A step cap only says &quot;not yet&quot;. The runaway machine of the lab is still running at 1,000 steps, and so is a machine that halts at step 1,001. No cap works for every machine."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A compiler warns that a loop may never end. Does the halting problem say such warnings are impossible?"
          answer="No. It says no tool can be right about every program. A tool can still be right on many programs, and answer &quot;do not know&quot; on the rest."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-bigo') && (
      <Part
        id="part-bigo"
        index={4}
        eyebrow="Counting steps"
        title="Big-O: how the step count grows"
        lede="Should you count the exact steps a machine takes, or only how fast that count grows?"
      >
        <Split>
        <Prose>
          <p>
            Let n be the length of the input, the number of symbols on the
            tape at the start. The <b>running time</b> T(n) is the largest
            number of steps the machine takes on any input of length n.
          </p>
          <p>
            <b>Big-O notation</b> keeps only how fast T(n) grows. We write
            T(n) = O(g(n)) if some constant c makes T(n) at most c g(n) for
            every n past some starting point:
          </p>
          <MathText value="T(n) = O(g(n)) \iff \exists\, c, n_0 : \; T(n) \le c\, g(n) \text{ for all } n \ge n_0." display />
          <p>
            In practice: keep the fastest-growing term and drop its constant.
            3n² + 5n + 7 is O(n²). Constants are dropped because they depend
            on the machine model and the hardware, while the growth does not.
          </p>
          <p>
            Fig. 2 counts the palindrome checker. It erases the first symbol,
            runs to the end, checks and erases the last symbol, and runs back.
            Each round trip crosses the remaining string twice, so on n zeros
            it takes (n + 1)(n + 2)/2 steps. That is O(n²). Binary increment,
            which crosses the number about once, is O(n).
          </p>
          <p>
            Watch the gaps between the dots in Fig. 2 widen: each time n
            doubles, the step count roughly triples and then climbs towards
            four times, which is what O(n²) looks like on a graph.
          </p>
        </Prose>

        <Figure
          id="quadratic"
          label="The palindrome check is quadratic"
          caption="Steps the palindrome machine takes on n zeros (dots), with the formula (n + 1)(n + 2)/2 (dashed). 45 at n = 8, 153 at n = 16, 561 at n = 32. Each doubling of n multiplies the steps by 3.40, then 3.67, and the factor approaches 4 for long inputs: that is what O(n²) means."
        >
          <TuQuadratic />
        </Figure>
        </Split>

        <Worked
          title="Reading off big-O"
          question="The palindrome machine takes (n + 1)(n + 2)/2 steps on n zeros. Expand it, find its big-O class, and check the count at n = 8."
          steps={[
            { do: '(n + 1)(n + 2)/2 = n²/2 + 3n/2 + 1.', why: 'Multiply out.' },
            { do: 'The fastest-growing term is n²/2; drop the 1/2.', why: 'Big-O ignores constant factors.' },
            { do: 'At n = 8: 9 × 10 / 2 = 45 steps.', why: 'The machine itself, run in the lab, takes 45.' },
          ]}
          answer={<p>O(n²), with 45 steps at n = 8. A cleverer machine with two tapes checks palindromes in O(n), so the class depends on the model; P does not, as the next part explains.</p>}
        />

        <Row>
          <Takeaway>
            T(n) = O(g(n)) means T grows no faster than g, up to a constant.
            Keep the leading term and drop its coefficient.
          </Takeaway>

          <RealWorld title="Why constants are dropped">
            A rule on a tape and an instruction on a processor take very
            different times. Big-O is the part of the count that survives a
            change of machine.
          </RealWorld>
        </Row>

        <SelfCheck
          question="One algorithm takes 100n steps and another takes n². Which is O(n)? Which is faster at n = 50?"
          answer="100n is O(n). At n = 50 it takes 5,000 steps while n² takes 2,500, so the O(n²) one is faster there. Big-O describes large n: past n = 100 the linear one wins for good."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-classes') && (
      <Part
        id="part-classes"
        index={5}
        eyebrow="P, NP and PSPACE"
        title="Solving, checking and remembering"
        lede="Is checking that an answer is right any easier than finding it in the first place?"
      >
        <Split>
        <Prose>
          <p>
            A <b>decision problem</b> has a yes or no answer, such as
            &quot;is this number prime?&quot;. A problem is in <b>P</b> if a
            deterministic Turing machine decides it in O(n<sup>k</sup>) steps
            for some fixed k. Polynomial time is the working definition of
            efficient, because the polynomials stay usable while 2ⁿ does not
            (Fig. 3).
          </p>
          <p>
            Press n = 40 in Fig. 3 and compare the two times: 2ⁿ has already
            reached 18.3 minutes while every polynomial is still down in the
            microseconds. That gap is why exponential time is called
            intractable.
          </p>
          <p>
            A problem is in <b>NP</b> if every yes instance has a
            <b> certificate</b>, a short piece of evidence, that a
            polynomial-time machine can check. The standard example is
            <b> SAT</b>: given a formula in conjunctive normal form, an AND of
            clauses that are each an OR of variables or their negations, is
            there an assignment of true and false that makes it true? The
            certificate is the assignment. Checking it is fast; finding it
            may need trying up to 2ⁿ assignments.
          </p>
          <p>
            A problem is in <b>PSPACE</b> if it is decided using a polynomial
            number of tape cells, however long it takes. Deciding who wins a
            game from a given position is the typical example. The known
            containments are P ⊆ NP ⊆ PSPACE. Whether P = NP is the most
            famous open problem in computer science; most researchers
            believe P ≠ NP.
          </p>
        </Prose>

        <Figure
          id="growth"
          label="Polynomial against exponential"
          caption="Time to run n, n log n, n², n³ and 2ⁿ steps at 10⁹ steps a second, against n from 1 to 100, on a logarithmic time axis. Dashed lines mark one second and one year. Every polynomial stays under a millisecond at n = 100. The exponential takes 1.05 ms at n = 20, 18.3 min at n = 40, 36.5 years at n = 60 and 4.02 × 10¹³ years at n = 100."
        >
          <TuGrowth />
        </Figure>
        </Split>

        <Worked
          title="Brute force against a certificate"
          question="Take the formula (x1 ∨ x2) ∧ (¬x1 ∨ x3) ∧ (¬x2 ∨ ¬x3) ∧ (x1 ∨ ¬x3). Find a satisfying assignment by trying 000, 001, 010 and so on, then check the certificate x1 = 1, x2 = 0, x3 = 1."
          steps={[
            { do: '000 fails the first clause; 001 fails the first clause; 010 satisfies all four.', why: 'Brute force tried 3 of the 8 assignments.' },
            { do: 'Counting every assignment, 2 of the 8 satisfy the formula.', why: 'The other is 101.' },
            { do: 'To check 101, read one literal per clause until one is true: 1 + 2 + 1 + 1 = 5 reads.', why: 'Checking is linear in the length of the formula.' },
          ]}
          answer={<p>010 is found after 3 tries, and checking a given answer takes 5 reads. With n variables the search may need 2ⁿ tries while the check stays proportional to the formula: that gap is what NP is about.</p>}
        />

        <Row>
          <Takeaway>
            P: solved in polynomial time. NP: a yes answer has a certificate
            checked in polynomial time. PSPACE: polynomial memory. P ⊆ NP ⊆
            PSPACE, and P = NP is open.
          </Takeaway>

          <Trap
            claim="NP means not polynomial."
            truth="NP means nondeterministic polynomial: solvable in polynomial time by a machine allowed to guess, which is the same as checkable in polynomial time. Every problem in P is also in NP."
          />
        </Row>

        <SelfCheck
          question="With n = 60 variables, brute force SAT tries up to 2⁶⁰ assignments. At 10⁹ a second, how long is that?"
          answer="2⁶⁰ is 1.15 × 10¹⁸, so 1.15 × 10⁹ s, which is 36.5 years. Each extra variable doubles it."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-reductions') && (
      <Part
        id="part-reductions"
        index={6}
        eyebrow="Reductions"
        title="Rewriting one problem as another"
        lede="How can a solver for one problem hand you the answer to a completely different one?"
      >
        <Split>
        <Prose>
          <p>
            A <b>reduction</b> from A to B is a polynomial-time translation of
            each instance of A into an instance of B with the same yes or no
            answer. Then any fast algorithm for B gives a fast algorithm for A:
            translate, then solve.
          </p>
          <p>
            Take <b>graph 3-colouring</b>: can the vertices of a graph be
            given one of three colours so that no edge joins two vertices of
            the same colour? Introduce a variable x<sub>v,c</sub> for
            &quot;vertex v has colour c&quot;. That is 3V variables for V
            vertices. Then write three kinds of clause:
          </p>
          <ul>
            <li>each vertex has a colour: one clause of three literals per vertex, V clauses;</li>
            <li>no vertex has two colours: one clause per pair of colours per vertex, 3V clauses;</li>
            <li>the ends of an edge differ: one clause per colour per edge, 3E clauses.</li>
          </ul>
          <p>
            The formula has V + 3V + 3E clauses and is satisfiable exactly
            when the graph is 3-colourable. Fig. 4 solves it by brute force
            and reads the colours back.
          </p>
          <p>
            Before you run it, guess whether four mutually joined vertices can
            take three colours. Then pick the complete graph on four in Fig. 4
            and watch all 4,096 assignments fail: it needs a fourth colour.
          </p>
          <p>
            A problem is <b>NP-complete</b> if it is in NP and every NP
            problem reduces to it. The Cook-Levin theorem says SAT is
            NP-complete, and 3-colouring is too. The lesson{' '}
            <LessonLink id="complexity_classes" /> takes this further.
          </p>
        </Prose>

        <Figure
          id="colouring"
          label="3-colouring as SAT"
          caption="Pick a graph. The reduction writes 3V variables and V + 3V + 3E clauses, and brute force reads a colouring back from the first satisfying assignment, shown as colours 1, 2 and 3. Triangle: 9 variables, 21 clauses, found after 85 of 512 tries. Square with a diagonal: 12 variables, 31 clauses, found after 675 of 4,096. Complete graph on four: 34 clauses and no colouring, so all 4,096 fail."
        >
          <TuColouring />
        </Figure>
        </Split>

        <Worked
          title="Counting the clauses"
          question="Reduce 3-colouring of the complete graph on four vertices (every pair joined) to SAT. How many variables and clauses?"
          steps={[
            { do: 'V = 4 and E = 6, so 3V = 12 variables.', why: 'Three colour variables per vertex.' },
            { do: 'Clauses: V + 3V + 3E = 4 + 12 + 18 = 34.', why: 'Has a colour, not two colours, edge ends differ.' },
            { do: 'Brute force tries all 2¹² = 4,096 assignments and none satisfies.', why: 'Four mutually joined vertices need four colours.' },
          ]}
          answer={<p>12 variables and 34 clauses, unsatisfiable. The SAT answer and the colouring answer agree, as a reduction requires.</p>}
        />

        <Row>
          <Takeaway>
            A reduction translates A into B with the same answer. If A reduces
            to B, B is at least as hard as A.
          </Takeaway>

          <Trap
            claim="If a quantum computer could solve one NP problem fast, it could solve them all."
            truth="Only if that problem is NP-complete. Factoring is in NP but is not believed to be NP-complete, so Shor's algorithm does not carry over to SAT."
          />
        </Row>

        <SelfCheck
          question="The triangle has 6 proper 3-colourings. How many satisfying assignments does its SAT formula have?"
          answer="Also 6. The clauses force exactly one colour per vertex, so each satisfying assignment is one colouring and each colouring is one assignment."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-landauer') && (
      <Part
        id="part-landauer"
        index={7}
        eyebrow="The cost of erasing"
        title="Landauer: erasing a bit releases heat"
        lede="Physics puts a floor under the energy of computing, but only for operations that throw information away."
      >
        <Split>
        <Prose>
          <p>
            A gate is <b>irreversible</b> if its inputs cannot be recovered
            from its outputs. AND is irreversible: the output 0 could have
            come from 00, 01 or 10. Information about the inputs is lost.
          </p>
          <p>
            Rolf Landauer argued in 1961 that losing information has a
            physical price. Erasing one bit at temperature T must release at
            least
          </p>
          <MathText value="E_{\min} = k_B T \ln 2" display />
          <p>
            of heat into the surroundings, where k<sub>B</sub> = 1.380649 ×
            10⁻²³ J/K is Boltzmann&apos;s constant. The reason is the second
            law of thermodynamics: erasing maps two states onto one, which
            lowers the entropy of the memory, so the entropy of the
            surroundings must rise by at least k<sub>B</sub> ln 2.
          </p>
          <p>
            How much does a gate lose? With random inputs, the inputs of AND
            carry 2 bits. Its output is 1 with probability 1/4, which carries
            0.811 bits of entropy. So AND destroys 1.19 bits, and XOR, whose
            output is 1 half the time, destroys exactly 1 (Fig. 5).
          </p>
          <p>
            In Fig. 5, switch the temperature from 300 K to 20 mK and watch the
            heat per bit drop from 2.87 × 10⁻²¹ J to 1.91 × 10⁻²⁵ J, 15,000
            times less, while the bits each gate destroys do not move at all.
          </p>
        </Prose>

        <Figure
          id="erase"
          label="Bits destroyed, and their heat"
          caption="Bits each gate destroys on random inputs: AND 1.19, XOR 1.00, Toffoli 0. The chips set the temperature. At 300 K one bit costs at least 2.87 × 10⁻²¹ J, or 0.0179 eV, and an AND at least 3.41 × 10⁻²¹ J. At 20 mK, the temperature of a dilution refrigerator, the bound is 1.91 × 10⁻²⁵ J, 15,000 times less."
        >
          <TuErase />
        </Figure>
        </Split>

        <Worked
          title="The heat of erasing a gigabyte"
          question="What is the least heat released when 1 GB (8 × 10⁹ bits) is erased at 300 K?"
          steps={[
            { do: 'kT ln 2 = 1.380649 × 10⁻²³ × 300 × 0.6931 = 2.87 × 10⁻²¹ J per bit.', why: 'Landauer at room temperature.' },
            { do: '8 × 10⁹ × 2.87 × 10⁻²¹ J = 2.30 × 10⁻¹¹ J.', why: 'One bound per bit erased.' },
          ]}
          answer={<p>2.30 × 10⁻¹¹ J, far less than a real memory spends. Today&apos;s chips dissipate many orders of magnitude more per operation than the bound, so the bound is a floor, not a description of current hardware.</p>}
        />

        <Row>
          <Takeaway>
            Erasing one bit releases at least kT ln 2 of heat: 2.87 × 10⁻²¹ J
            at 300 K. Only information loss is charged; a reversible step has
            no such floor.
          </Takeaway>

          <RealWorld title="The bound has been measured">
            Experiments with a single colloidal particle in a double-well
            trap have measured heat approaching kT ln 2 when one bit is
            erased slowly.
          </RealWorld>
        </Row>

        <SelfCheck
          question="Why does XOR destroy exactly 1 bit on random inputs?"
          answer="Its two input bits carry 2 bits of entropy, and its output is 0 or 1 with equal probability, which carries 1 bit. 2 − 1 = 1 bit is lost."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-gates') && (
      <Part
        id="part-gates"
        index={8}
        eyebrow="Reversible gates"
        title="Toffoli and Fredkin: logic as a permutation"
        lede="What makes a logic gate reversible, so that you can always read its inputs back?"
      >
        <Split>
        <Prose>
          <p>
            A gate on k bits is <b>reversible</b> if it is a
            <b> permutation</b> of the 2<sup>k</sup> bit strings: every output
            string comes from exactly one input string. NOT is reversible on
            one bit. The CNOT of{' '}
            <LessonLink id="multi_qubit_system" /> flips its target when its control is 1, and is reversible on two.
          </p>
          <p>
            The <b>Toffoli</b> gate acts on three bits: it flips the third
            bit when the first two are both 1, sending (a, b, c) to
            (a, b, c ⊕ ab). The <b>Fredkin</b> gate swaps the second and
            third bits when the first is 1. Each moves just two of the eight
            strings (Fig. 6), and each undoes itself when applied twice.
          </p>
          <p>
            Switch between the two gates in Fig. 6 and check that every output
            string still appears exactly once: the Toffoli swaps only 110 and
            111, the Fredkin only 101 and 110, and the other six rows stay put.
          </p>
          <p>
            The Toffoli is <b>universal</b> for classical logic. With its
            target set to 1 it outputs 1 ⊕ ab, which is NAND, and NAND alone
            builds every Boolean function. With b set to 1 and c to 0 it
            copies a onto c, which is fan-out. The price is extra input
            bits fixed at 0 or 1, called <b>ancillas</b>, and extra output
            bits that nobody asked for, called <b>garbage</b>. The lesson{' '}
            <LessonLink id="gate_decomposition" /> showed what a Toffoli costs
            on quantum hardware: six CNOTs and seven T gates.
          </p>
        </Prose>

        <Figure
          id="gates"
          label="Reversible gates permute strings"
          caption="Each row maps an input string a b c to an output. The Toffoli swaps 110 and 111 and leaves the other six alone; the Fredkin swaps 101 and 110. Every output appears exactly once, so the input can always be read back, and applying either gate twice gives the identity."
        >
          <TuGates />
        </Figure>
        </Split>

        <Worked
          title="NAND from a Toffoli"
          question="Set the Toffoli target to c = 1. What does the third output give for the four inputs a, b?"
          steps={[
            { do: 'The third output is c ⊕ ab = 1 ⊕ ab.', why: 'The Toffoli rule with c = 1.' },
            { do: 'For ab = 00, 01, 10, 11 it gives 1, 1, 1, 0.', why: 'Only ab = 1 flips the 1 to 0.' },
          ]}
          answer={<p>1, 1, 1, 0: the NAND truth table. Outputs a and b are still there, so the inputs are not lost; they are garbage if we only wanted the NAND.</p>}
        />

        <Row>
          <Takeaway>
            Reversible gates are permutations of bit strings. The Toffoli,
            with ancillas, makes NAND and fan-out, so it can build any
            classical circuit.
          </Takeaway>

          <Trap
            claim="A reversible circuit cannot compute AND, because AND loses information."
            truth="It computes AND onto a fresh bit: (a, b, 0) goes to (a, b, ab). The information is kept by keeping the inputs, so nothing is erased."
          />
        </Row>

        <SelfCheck
          question="Is the gate that sends (a, b) to (a, a AND b) reversible?"
          answer="No. 00 and 01 both go to 00, so two inputs share an output. Four inputs land on only three outputs."
        />
      </Part>
      )}

      {/* 09 */}
      {show('part-bennett') && (
      <Part
        id="part-bennett"
        index={9}
        eyebrow="Cleaning up"
        title="Bennett's trick: compute, copy, uncompute"
        lede="Garbage bits cannot be erased for free, but they can be returned to their starting values by running the circuit backwards."
      >
        <Split>
        <Prose>
          <p>
            A reversible circuit leaves garbage on its wires. Erasing it would
            cost Landauer heat and undo the point. Charles Bennett showed in
            1973 how to remove it with no erasing at all:
          </p>
          <ol>
            <li><b>Compute</b> the answer reversibly, leaving garbage.</li>
            <li><b>Copy</b> the answer onto fresh wires that start at 0, with CNOTs.</li>
            <li><b>Uncompute</b>: run the compute gates again in reverse order. Each gate undoes itself, so every wire except the copies returns to its start.</li>
          </ol>
          <p>
            Fig. 7 does this for a <b>full adder</b>, which adds bits a, b and
            a carry c. Compute uses two Toffolis and two CNOTs on wires a, b,
            c and an ancilla d: the carry lands on d, the sum on c, and b is
            left holding a ⊕ b. That is three garbage wires. Two CNOTs copy
            sum and carry onto s and co. Running the four compute gates
            backwards returns b, c and d to their starting values.
          </p>
          <p>
            Guess what copying alone does to the garbage count, then step the
            three stages in Fig. 7: 3 garbage wires after Compute, still 3
            after Compute and copy, and 0 after Compute, copy, uncompute.
          </p>
          <p>
            The cost is about twice the gates plus the copies, and enough
            wires to hold everything until the uncompute. For long programs
            Bennett&apos;s later schemes trade extra time for less memory.
          </p>
        </Prose>

        <Figure
          id="bennett"
          label="Garbage removed by uncomputing"
          caption="A reversible full adder run on a = b = c = 1. Dots are controls, circles with a cross are flipped targets. Compute: 4 gates, 3 garbage wires (b, c and d). Compute and copy: 6 gates, sum and carry on s and co, still 3 garbage wires. Compute, copy, uncompute: 10 gates, 4 of them Toffolis, and no garbage."
        >
          <TuBennett />
        </Figure>
        </Split>

        <Worked
          title="Following one input through"
          question="Run the compute stage on a = 1, b = 1, c = 0, d = 0."
          steps={[
            { do: 'Toffoli on a, b onto d: d = 1.', why: 'Both controls are 1.' },
            { do: 'CNOT a onto b: b = 0.', why: 'b now holds a ⊕ b.' },
            { do: 'Toffoli on b, c onto d: b = 0, so d stays 1.', why: 'd holds the carry, ab ⊕ c(a ⊕ b).' },
            { do: 'CNOT b onto c: c = 0.', why: 'c holds the sum a ⊕ b ⊕ c.' },
          ]}
          answer={<p>The wires read a, b, c, d = 1, 0, 0, 1: sum 0 and carry 1, since 1 + 1 + 0 = 2 is binary 10. b and d have changed, and after the uncompute they read 1 and 0 again.</p>}
        />

        <Row>
          <Takeaway>
            Compute, copy the answer, uncompute. Every wire but the copy
            returns to its start, so the garbage is gone with nothing erased.
          </Takeaway>

          <RealWorld title="The same pattern in quantum algorithms">
            Quantum arithmetic, such as the modular exponentiation inside
            Shor&apos;s algorithm, is built from Toffoli and CNOT gates in
            exactly this compute, copy, uncompute shape.
          </RealWorld>
        </Row>

        <SelfCheck
          question="Why does running the compute gates in reverse order undo them, rather than in the same order?"
          answer="The last gate applied must be undone first. Each Toffoli and CNOT is its own inverse, so applying the list backwards undoes the gates one by one, last to first."
        />
      </Part>
      )}

      {/* 10 */}
      {show('part-quantum') && (
      <Part
        id="part-quantum"
        index={10}
        eyebrow="Into quantum circuits"
        title="Why quantum circuits are reversible"
        lede="Quantum gates are unitary, every unitary can be undone, and so a quantum circuit is a reversible circuit by construction."
      >
        <Split>
        <Prose>
          <p>
            A quantum gate is a <b>unitary</b> matrix U, one with an inverse
            U<sup>†</sup>. So every quantum computation can be run backwards,
            and a classical function can only enter a quantum circuit in
            reversible form. On basis states, a reversible circuit is a
            permutation, and a permutation of basis states is a unitary.
          </p>
          <p>
            The standard way to put a function f into a circuit is the
            <b> oracle</b>, which leaves the input register x alone and adds
            f(x) onto an output register y:
          </p>
          <MathText value="U_f\,|x\rangle|y\rangle = |x\rangle|y \oplus f(x)\rangle." display />
          <p>
            This is a compute, copy, uncompute circuit. Garbage matters even
            more here than in classical logic. If the circuit left garbage
            g(x) on extra wires, the state would be a sum over x of
            |x⟩|f(x)⟩|g(x)⟩. The garbage is entangled with x, and terms with
            different garbage can no longer interfere. Interference is what
            the algorithms of this course use, so the uncompute step is not
            tidiness: without it the algorithm fails.
          </p>
          <p>
            <LessonLink id="deutsch_jozsa" /> uses exactly this oracle, and
            shows how one query in superposition answers a question a
            classical machine needs many queries for.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            Unitary means reversible. A quantum oracle is a reversible
            classical circuit with its garbage uncomputed, because garbage
            entangled with the input destroys interference.
          </Takeaway>

          <Trap
            claim="A quantum computer could just measure and reset its garbage qubits."
            truth="Measuring a qubit entangled with the input collapses the superposition over inputs, and resetting it is an erasure. Either way the interference the algorithm needs is lost."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="The oracle sends |x⟩|y⟩ to |x⟩|y ⊕ f(x)⟩. Apply it twice. What do you get?"
          answer="|x⟩|y ⊕ f(x) ⊕ f(x)⟩ = |x⟩|y⟩. The oracle is its own inverse, like the Toffoli and the CNOT."
        />
      </Part>
      )}

      {/* 11 */}
      {show('part-recap') && (
      <Part
        id="part-recap"
        index={11}
        eyebrow="The chapter on one page"
        title="Every claim, and what it rests on"
        lede="Nine claims, each next to the number or figure that supports it."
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
            Turing machines fix what a step is; big-O and P, NP, PSPACE sort
            problems by how steps grow. Erasing costs heat, reversible gates
            erase nothing, and quantum circuits are reversible by nature.
          </Takeaway>

          <SelfCheck
            question="A friend says a quantum computer will solve the halting problem by trying all inputs at once. What is wrong?"
            answer="A quantum computer can be simulated by a Turing machine, so it computes the same functions. The halting problem is undecidable for both; quantum computing can only change how fast decidable problems are solved."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below has two benches: a Turing machine you can step through on four machines, and a reversible adder you build from Toffoli and CNOT gates while it counts the garbage.</>}
        settled={[
          'Run a Turing machine from its rule table and count its steps.',
          'State the Church-Turing thesis and why the halting problem is undecidable.',
          'Write a step count in big-O notation.',
          'Define P, NP and PSPACE and what a certificate is.',
          'Reduce 3-colouring to SAT and count the clauses.',
          'Compute Landauer\'s bound and the bits a gate destroys.',
          'Build a reversible adder and uncompute its garbage.',
          'Explain why a quantum oracle must leave no garbage.',
        ]}
        deferred={[
          {
            k: 'Where this goes next',
            v: <>The first quantum oracle algorithm is <LessonLink id="deutsch_jozsa" />. The quantum complexity classes BPP, BQP and QMA, and where factoring sits, are in <LessonLink id="complexity_classes" />.</>,
          },
          {
            k: 'Not covered',
            v: 'Nondeterministic and multi-tape machines in detail, the time and space hierarchy theorems, the proof of the Cook-Levin theorem, and Bennett\'s space-efficient pebbling schemes.',
          },
          {
            k: 'Further reading',
            v: 'M. Sipser, Introduction to the Theory of Computation, 3rd ed.: the chapters on Turing machines, decidability, time complexity and space complexity. M. A. Nielsen and I. L. Chuang, Quantum Computation and Quantum Information: the chapter on computer science, especially reversible computation. R. Landauer, IBM J. Res. Dev. 5, 183 (1961). C. H. Bennett, IBM J. Res. Dev. 17, 525 (1973).',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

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
import QueryOracle from './figures/QueryOracle.jsx'
import QueryBv from './figures/QueryBv.jsx'
import QueryPhase from './figures/QueryPhase.jsx'
import QuerySimonDist from './figures/QuerySimonDist.jsx'
import QuerySimonSolver from './figures/QuerySimonSolver.jsx'
import QueryBirthday from './figures/QueryBirthday.jsx'
import QueryScaling from './figures/QueryScaling.jsx'
import './chapters.css'

/**
 * Query complexity, the first chapter of the Quantum Complexity and
 * Algorithms Theory course.
 *
 * The Deutsch-Jozsa lesson already built the oracle, phase kickback and
 * Bernstein-Vazirani in one part. This chapter steps back to the model those
 * algorithms live in, where the cost is the number of oracle calls, proves
 * the classical bounds that make the quantum counts mean something, and
 * centres on Simon's problem, the first exponential separation that survives
 * randomised classical algorithms.
 *
 * Eight parts on four pages:
 *
 *  - 01 the query model: U_f|x⟩|y⟩ = |x⟩|y ⊕ f(x)⟩, cost = calls.
 *  - 02 classical bounds: OR (N deterministic, 2N/3 randomised), BV (n).
 *  - 03 Bernstein-Vazirani worked at n = 3, s = 101.
 *  - 04 phase oracles from the bit oracle and |−⟩.
 *  - 05 Simon's algorithm, the GF(2) solve, expected runs.
 *  - 06 the birthday bound for classical algorithms.
 *  - 07 what an oracle separation shows and what it does not.
 *  - 08 the chapter on one page.
 *
 * Every number comes from lib/quantum/queryComplexity.js; the chapter test
 * pins the worked examples against it.
 */

// Inline maths that recurs. JSX text is not typeset, so powers are <sup>.
const SIGN_SX = <>(−1)<sup>s·x</sup></>
const SIGN_F = <>(−1)<sup>f(x)</sup></>
const ROOT_N = <>2<sup>n/2</sup></>
const BIRTHDAY = <>k²/2<sup>n+1</sup></>

const FIGURES = ['oracle', 'bv', 'phase', 'simon-dist', 'solver', 'birthday', 'scaling']

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="deutsch_jozsa" /> for the oracle and phase kickback, and <LessonLink id="grovers_algorithm" /> for search in about √N queries. Big-O notation is defined here.</> },
  { k: 'Figures', v: '7, each computed from the query counts it shows' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'In the query model the input is a black box Uf|x⟩|y⟩ = |x⟩|y ⊕ f(x)⟩, and the cost is the number of calls.', rests: 'All other work is free, so a lower bound only has to count what the box revealed (Fig. 1).' },
  { claim: 'OR of N bits needs N queries deterministically and Θ(N) randomised for error 1/3.', rests: 'An adversary answers 0 until the last bit. A random single 1 is found with chance k/N after k reads, so 2N/3 reads if the algorithm must find it, and at least N/3 even if it may guess.' },
  { claim: 'Bernstein-Vazirani reads an n-bit s with one query; classically it takes n.', rests: <>H, the phase {SIGN_SX}, H again puts amplitude 1 on s. Each classical answer is one bit (Fig. 2).</> },
  { claim: <>A bit oracle with its target in |−⟩ acts as the phase oracle {SIGN_F}.</>, rests: <>|0 ⊕ f⟩ − |1 ⊕ f⟩ = (−1)<sup>f</sup>(|0⟩ − |1⟩) (Fig. 3).</> },
  { claim: 'Each run of Simon’s circuit returns a uniform z with z·s = 0, and about n runs pin down s.', rests: 'The collapsed pair |x₀⟩ + |x₀ ⊕ s⟩ interferes away every z with z·s = 1; Gaussian elimination over GF(2) solves the equations. Expected runs are below n + 0.61 (Figs. 4, 5).' },
  { claim: <>A classical algorithm needs about {ROOT_N} = √(2ⁿ) queries.</>, rests: <>k queries hold about k²/2 pairs, each a collision with chance about 2<sup>−n</sup>, so the chance is about {BIRTHDAY} (Fig. 6).</> },
  { claim: 'This is an exponential separation relative to an oracle, not a proof that BQP ≠ BPP.', rests: 'Oracle results can point both ways (Baker, Gill and Solovay, 1975). Simon’s idea, with the Fourier transform, became Shor’s algorithm (Fig. 7).' },
]

export default function QueryComplexityChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('query_complexity', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="query_complexity"
        title="Query Complexity"
        lede="We cannot yet prove that a quantum computer is faster than a classical one at anything, if speed means running time. We can prove it if speed means the number of questions asked of a black box. This chapter sets up that model, proves the classical costs, and works through Simon’s problem, where the gap is exponential."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Define an oracle and the query cost of an algorithm.</li>
            <li>Prove simple classical query bounds, for OR and for Bernstein-Vazirani.</li>
            <li>Run Bernstein-Vazirani by hand and turn a bit oracle into a phase oracle.</li>
            <li>Explain why each run of Simon’s algorithm gives an equation z·s = 0, and solve the equations over GF(2).</li>
            <li>Estimate the classical cost of Simon’s problem with the birthday bound.</li>
            <li>Say what an oracle separation proves and what it leaves open.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-oracle-model') && (
      <Part
        id="part-oracle-model"
        index={1}
        eyebrow="The query model"
        title="The input is a box, and the cost is the number of times you open it"
        lede="An oracle answers one question per call. Everything else an algorithm does is free. The only cost is the count of calls."
      >
        <Split>
        <Prose>
          <p>
            A function f takes an n-bit string x to one bit f(x). An oracle
            for f is a gate we may call but not look inside. On a quantum
            computer it acts on n input qubits and one target qubit as
          </p>
          <MathText value="U_f\,|x\rangle|y\rangle \;=\; |x\rangle\,|y \oplus f(x)\rangle" display />
          <p>
            where ⊕ is addition mod 2: the target bit y is flipped exactly when
            f(x) = 1. The input register is left as it was. Calling U<sub>f</sub> twice
            flips the target twice, so U<sub>f</sub> is its own inverse, and in
            particular it is unitary. A classical algorithm uses the same box
            on one definite x at a time. A quantum algorithm may call it on a
            superposition of inputs.
          </p>
          <p>
            The query complexity of a problem is the smallest number of calls
            to the oracle that any algorithm needs to solve it, in the worst
            case over all allowed f. Gates that do not touch the oracle are not
            counted, however many there are.
          </p>
          <p>
            That choice is what makes proofs possible. To prove that a problem
            needs a long running time, we would have to rule out every clever
            program, which is the P versus NP question and is open. To prove
            that it needs many queries, we only have to show that a few
            answers from the box do not determine the result. The algorithm
            knows nothing about f except what the box has told it, so this is
            a counting argument, and it can be finished.
          </p>
          <p>
            Big-O notation is used to compare counts. A cost is O(g(n)) when it
            is at most a constant times g(n) for large n, and Ω(g(n)) when it
            is at least a constant times g(n).
          </p>
        </Prose>

        <Figure
          id="oracle"
          label="Pay one query per answer"
          caption="Four hidden two-bit functions, f = ? (1) to (4). Each press of Query on a row is one call Uf|x⟩|y⟩ = |x⟩|y ⊕ f(x)⟩ and adds one to the count. Try to tell AND from constant 1 with as few queries as you can, then press Reveal f. One query on x = 00 separates them: AND gives 0, constant 1 gives 1."
        >
          <QueryOracle />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The AND oracle on two bits"
          question="For f = AND on two bits, write Uf on |11⟩|0⟩ and on |11⟩|1⟩, then apply Uf twice to |10⟩|1⟩."
          steps={[
            { do: 'f(11) = 1, so Uf|11⟩|0⟩ = |11⟩|1⟩ and Uf|11⟩|1⟩ = |11⟩|0⟩.', why: 'The target flips when f(x) = 1.' },
            { do: 'f(10) = 0, so Uf|10⟩|1⟩ = |10⟩|1⟩, and a second call changes nothing again.', why: 'y ⊕ 0 = y.' },
            { do: 'In general Uf Uf|x⟩|y⟩ = |x⟩|y ⊕ f(x) ⊕ f(x)⟩ = |x⟩|y⟩.', why: 'f(x) ⊕ f(x) = 0.' },
          ]}
          answer={<p>Uf permutes the eight basis states and undoes itself. That is why a reversible, unitary box can compute any f, even one that is not one-to-one.</p>}
        />

        <Rail>
          <Takeaway>
            An oracle is Uf|x⟩|y⟩ = |x⟩|y ⊕ f(x)⟩. Query complexity counts
            calls to it and nothing else, which is why its lower bounds can be
            proved.
          </Takeaway>
          <Trap
            claim="Fewer queries means a faster program."
            truth="Only if the oracle is the expensive part and the rest of the work stays small. The query model ignores all other gates on purpose, so a query count is a statement about calls, not about running time."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Why can the oracle not simply be |x⟩|0⟩ → |f(x)⟩, overwriting the input with the answer?"
          answer="For a function that is not one-to-one, such as AND, two different inputs would map to the same output state. That map is not reversible, so it is not unitary and no quantum gate does it. Keeping x and adding f(x) into a separate bit keeps the map reversible."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-classical-bounds') && (
      <Part
        id="part-classical-bounds"
        index={2}
        eyebrow="Classical bounds"
        title="How many questions a classical algorithm must ask"
        lede="Two small examples of classical lower bounds: OR of N bits, and recovering a hidden string from parities."
      >
        <Split>
        <Prose>
          <p>
            A deterministic algorithm chooses each query from the answers so
            far, with no randomness. A randomised algorithm may also flip coins,
            and we allow it to be wrong with some small probability, usually
            at most 1/3. Repeating it and taking a majority vote then drives the
            error down as far as we like at a constant factor in queries.
          </p>
          <p>
            OR. The input is N bits x<sub>1</sub> to x<sub>N</sub>, and the question is whether any
            of them is 1. A deterministic algorithm needs all N queries. The
            proof is an adversary: answer 0 to every query. Until the last bit
            has been read, both answers are still possible, because the unread
            bit could be 0 or 1.
          </p>
          <p>
            Randomness does not help much. Put a single 1 at a uniformly random
            place. An algorithm that reads k bits finds it with probability at
            most k/N. If it answers 1 only after it has seen a 1, error at most
            1/3 needs k ≥ 2N/3 reads.
          </p>
          <p>
            An algorithm that may also guess does a little better, but not
            much. On the all-zero input it must answer 0 with probability at
            least 2/3. On an input with one 1, it behaves exactly as on the
            all-zero input until it reads that bit. So it must read each place
            with probability at least 1/3, which needs k ≥ N/3. OR costs Θ(N)
            randomised queries either way, where Θ means both O and Ω. Grover’s
            algorithm does it with about √N quantum queries, and the next
            lesson, <LessonLink id="optimality_of_grover" />, proves that no
            quantum algorithm does better.
          </p>
          <p>
            Bernstein-Vazirani. The oracle computes f(x) = s·x, the parity of
            the bits of x where s has a 1 (the dot product mod 2). The task is
            to find the hidden n-bit string s. Querying the unit string e<sub>i</sub>,
            which has a single 1 in place i, returns bit i of s, so n queries
            suffice. They are also necessary: each answer is one bit, s has
            2<sup>n</sup> possible values, and k one-bit answers can tell apart
            at most 2<sup>k</sup> of them.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            OR of N bits: N deterministic queries, and Θ(N) randomised ones
            (2N/3 if the algorithm must find the 1). Bernstein-Vazirani: n classical queries, because each answer
            is one bit and s has n.
          </Takeaway>
          <Trap
            claim="A randomised algorithm can always guess its way to a big saving."
            truth="Randomness helps when there are many good places to look. With one 1 hidden among N places, k random reads find it with chance k/N, so a constant success probability still costs a constant fraction of N."
          />
        </Rail>
        </Split>

        <Worked
          title="OR on sixteen bits, and a four-bit string"
          question="A randomised OR algorithm answers 1 only after it has seen a 1. How many reads does it need on N = 16 bits for error at most 1/3? How many classical queries find a 4-bit s in Bernstein-Vazirani?"
          steps={[
            { do: 'Success with k reads is at most k/16. We need k/16 ≥ 2/3, so k ≥ 10.67.', why: 'Error 1/3 means success 2/3.' },
            { do: 'So k = 11 reads, which succeed with chance 11/16 = 0.6875.', why: 'Round up.' },
            { do: 'For s with 4 bits, ask f(1000), f(0100), f(0010), f(0001): 4 queries.', why: 'Each unit string reads one bit of s.' },
          ]}
          answer={<p>11 of the 16 bits for OR, and 4 queries for a 4-bit s. The first saves less than a third; the second cannot save anything, because four one-bit answers are the least that can name one of 16 strings.</p>}
        />

        <SelfCheck
          question="A deterministic OR algorithm has read 15 of 16 bits and seen only zeros. Why can it not stop?"
          answer="The 16th bit has not been read and could be 1, in which case the answer is 1, or 0, in which case it is 0. Both inputs agree on every answer so far, so the algorithm has no way to tell them apart."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-bv') && (
      <Part
        id="part-bv"
        index={3}
        eyebrow="Bernstein-Vazirani"
        title="One query reads the whole string"
        lede={<>Spread the input over all strings, query once so each picks up the sign {SIGN_SX}, then undo the spread. Only s is left.</>}
      >
        <Split>
        <Prose>
          <p>
            Ethan Bernstein and Umesh Vazirani gave this algorithm in 1993. The{' '}
            <LessonLink id="deutsch_jozsa" /> lesson met it as the Deutsch-Jozsa
            circuit read for the whole register, with the hidden string called
            a. Here it is called s, and we follow the amplitudes step by step.
          </p>
          <p>
            Start with n qubits in |0…0⟩ and the target in |−⟩. Apply H to
            every input qubit. The input becomes the equal superposition of all
            N = 2<sup>n</sup> strings, each with amplitude 1/√N.
          </p>
          <p>
            Query once. With the target in |−⟩ the oracle multiplies each |x⟩
            by {SIGN_F} = {SIGN_SX} and leaves the target alone (part 04
            shows why). The amplitudes keep their size and change sign.
          </p>
          <p>
            Apply H to every input qubit again. H on n qubits sends |x⟩ to the
            sum over z of (−1)<sup>x·z</sup>|z⟩/√N, so the amplitude of an
            outcome z is
          </p>
          <MathText value="a_z \;=\; \frac{1}{N}\sum_{x} (-1)^{s\cdot x}\,(-1)^{x\cdot z} \;=\; \frac{1}{N}\sum_x (-1)^{(s \oplus z)\cdot x}" display />
          <p>
            When z = s every term is +1 and a<sub>z</sub> = 1. When z ≠ s, the
            string s ⊕ z has a 1 somewhere, and half of all x give each sign,
            so a<sub>z</sub> = 0. Measuring gives s with certainty, after one query.
          </p>
        </Prose>

        <Figure
          id="bv"
          label="Three stages of Bernstein-Vazirani"
          caption={<>Three qubits and a hidden s you set. After H every amplitude is 1/√8 ≈ 0.354. After the one query the sizes are unchanged and the signs are {SIGN_SX}. After the second H all eight amplitudes but one cancel, and the bar left standing is s. Change s and watch the sign pattern change.</>}
        >
          <QueryBv />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="n = 3, s = 101"
          question="Follow Bernstein-Vazirani for s = 101. Give the signs after the query and the amplitudes of z = 101 and z = 000 at the end."
          steps={[
            { do: 'After H: all eight amplitudes are 1/√8 ≈ 0.354.', why: 'The equal superposition.' },
            { do: 's·x is 1 for x = 001, 011, 100, 110. So the signs for x = 000 to 111 are +, −, +, −, −, +, −, +.', why: 's·x is the parity of the first and last bits of x.' },
            { do: 'a₁₀₁ = (1/8) × (8 terms of +1) = 1.', why: 's ⊕ z = 000.' },
            { do: 'a₀₀₀ = (1/8)(1 − 1 + 1 − 1 − 1 + 1 − 1 + 1) = 0.', why: 'Four plus signs and four minus signs.' },
          ]}
          answer={<p>The register ends in |101⟩ exactly. One query found three bits that cost three classical queries.</p>}
        />

        <Rail>
          <Takeaway>
            Bernstein-Vazirani: H on all, one phase query {SIGN_SX}, H on all,
            measure s. One query against n classical ones.
          </Takeaway>
          <RealWorld title="Small, but proved">
            The gap is n against 1, not exponential. Its value is that it is
            exact and provable, and that its last step is the n-qubit Hadamard
            transform, which Simon’s algorithm uses again.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="With s = 000, what does Bernstein-Vazirani return, and what was the oracle?"
          answer="f(x) = 000·x = 0 for every x, so the query changes no sign, the second H undoes the first, and the register returns 000. That is the right answer: s = 000."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-phase-oracle') && (
      <Part
        id="part-phase-oracle"
        index={4}
        eyebrow="Phase oracles"
        title="The target in |−⟩ turns an answer into a sign"
        lede={<>The bit oracle writes f(x) into a qubit. Put that qubit in |−⟩ and the answer comes back as a factor {SIGN_F} on the input instead.</>}
      >
        <Split>
        <Prose>
          <p>
            A phase oracle is the gate O<sub>f</sub>|x⟩ = {SIGN_F}|x⟩. It changes the
            sign of the amplitude of every x with f(x) = 1, and leaves the
            others. A sign is invisible to one measurement, but after a second
            layer of gates it decides which amplitudes add and which cancel.
          </p>
          <p>
            The bit oracle gives a phase oracle for free. Set the target to
            |−⟩ = (|0⟩ − |1⟩)/√2. Then
          </p>
          <MathText value="U_f\,|x\rangle|-\rangle \;=\; |x\rangle\,\frac{|f(x)\rangle - |1 \oplus f(x)\rangle}{\sqrt 2} \;=\; (-1)^{f(x)}\,|x\rangle|-\rangle" display />
          <p>
            because if f(x) = 0 the bracket is |0⟩ − |1⟩, and if f(x) = 1 it is
            |1⟩ − |0⟩, which is the same with a minus sign. The target is left
            in |−⟩. The sign belongs to the whole state, and for a superposition
            of inputs it lands on each |x⟩ separately. This is phase kickback,
            derived in the <LessonLink id="deutsch_jozsa" /> lesson.
          </p>
          <p>
            Bernstein-Vazirani, Grover’s search and many other query
            algorithms are written with a phase oracle. Simon’s algorithm is
            the exception in this chapter: its oracle writes an n-bit answer
            into n target qubits that start in |0⟩, so no sign is kicked back.
            Its interference comes instead from pairs of inputs that share an
            output value.
          </p>
        </Prose>

        <Figure
          id="phase"
          label="Bit oracle or phase oracle"
          caption="One input |x⟩ and the target. With the target in |0⟩ or |1⟩ and f(x) = 1, the target bit flips: the answer is written into it. With the target in |−⟩ and f(x) = 1, the target comes out as |−⟩ again and the input picks up −1. With f(x) = 0 nothing changes in any case."
        >
          <QueryPhase />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The sign on a superposition"
          question="Two inputs, (|0⟩ + |1⟩)/√2, f(0) = 0 and f(1) = 1, target |−⟩. What is the input after one call?"
          steps={[
            { do: 'Uf|0⟩|−⟩ = |0⟩|−⟩.', why: 'f(0) = 0.' },
            { do: 'Uf|1⟩|−⟩ = −|1⟩|−⟩.', why: 'f(1) = 1.' },
            { do: 'By linearity the state is (|0⟩ − |1⟩)/√2 ⊗ |−⟩.', why: 'Apply Uf to each term.' },
          ]}
          answer={<p>The input went from |+⟩ to |−⟩, and an H now reads 1 with certainty. The sign that was global for one input is a relative sign between two.</p>}
        />

        <Rail>
          <Takeaway>
            U<sub>f</sub>|x⟩|−⟩ = {SIGN_F}|x⟩|−⟩. A bit oracle with its target in |−⟩ is
            a phase oracle, one query for one call.
          </Takeaway>
          <Trap
            claim="Phase kickback changes the target qubit."
            truth="The target starts and ends in |−⟩. The factor −1 multiplies the whole state, and in a superposition it sits on the inputs with f(x) = 1, so it is the input register that changes."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="What happens if the target is |+⟩ instead of |−⟩?"
          answer="|+⟩ = (|0⟩ + |1⟩)/√2 is unchanged by a bit flip, so Uf|x⟩|+⟩ = |x⟩|+⟩ for every x. No sign appears and the query tells the algorithm nothing."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-simon') && (
      <Part
        id="part-simon"
        index={5}
        eyebrow="Simon’s problem"
        title="Each run gives one equation, and about n equations give s"
        lede="A function that repeats with a hidden shift s. One quantum query gives a random z with z·s = 0, and linear algebra over bits does the rest."
      >
        <Split>
        <Prose>
          <p>
            Daniel Simon posed this problem in 1994. The oracle computes an
            n-bit to n-bit function f, with the promise that for some hidden
            nonzero string s,
          </p>
          <MathText value="f(x) = f(y) \quad\Longleftrightarrow\quad y = x \;\text{or}\; y = x \oplus s" display />
          <p>
            So f is two-to-one, and its values repeat with the shift s. The
            task is to find s. The oracle is U<sub>f</sub>|x⟩|y⟩ = |x⟩|y ⊕ f(x)⟩ with
            an n-bit y, ⊕ acting bit by bit.
          </p>
          <p>
            One run of the circuit: apply H to n input qubits, query once into
            n target qubits that start in |0…0⟩, and measure the target. The
            target reads some value f(x<sub>0</sub>), and the input collapses to
            the two inputs that give it, (|x<sub>0</sub>⟩ + |x<sub>0</sub> ⊕ s⟩)/√2. Apply H to the input
            again. The amplitude of an outcome z is
          </p>
          <MathText value="\frac{1}{\sqrt{2N}}\Big((-1)^{x_0\cdot z} + (-1)^{(x_0\oplus s)\cdot z}\Big) \;=\; \frac{(-1)^{x_0\cdot z}}{\sqrt{2N}}\big(1 + (-1)^{s\cdot z}\big)" display />
          <p>
            If z·s = 1 the bracket is 0 and z never appears. If z·s = 0 the
            probability is 4/(2N) = 2/N. Half of all strings satisfy z·s = 0,
            so each run returns one of them, uniformly at random. The value
            x<sub>0</sub> that was seen drops out, and measuring the target first is only
            a convenience: the input’s distribution is the same without it.
          </p>
          <p>
            Each z gives one linear equation z·s = 0 over GF(2), the
            arithmetic of bits with 1 + 1 = 0. The strings with z·s = 0 form a
            space of dimension n − 1, so once we hold n − 1 independent
            equations, only s and 0 satisfy them all, and s is the nonzero one.
            Gaussian elimination over GF(2) finds it: the usual row reduction,
            with subtraction replaced by XOR.
          </p>
        </Prose>

        <Figure
          id="simon-dist"
          label="The outcomes one run can give"
          caption="Three bits and a hidden s ≠ 000 you choose. The bars are the exact probabilities of each outcome z. Four of the eight have probability 1/4, and they are exactly the z with z·s = 0. The others never occur. For s = 110 the possible outcomes are 000, 001, 110 and 111."
        >
          <QuerySimonDist />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Three bits, s = 110, seed 1"
          question="A seeded run returns z = 110, 000, 110, 111. Solve for s and count the queries."
          steps={[
            { do: 'z = 110 gives s₁ ⊕ s₂ = 0. Candidates left: 001, 110, 111.', why: 'The nonzero s with z·s = 0.' },
            { do: 'z = 000 and the repeated 110 add nothing.', why: 'Each is in the span of the equations already held.' },
            { do: 'z = 111 gives s₁ ⊕ s₂ ⊕ s₃ = 0. With the first, s₃ = 0 and s₁ = s₂.', why: 'Subtract (XOR) the two rows.' },
            { do: 'The nonzero solution is s = 110.', why: 's₁ = s₂ = 1, s₃ = 0.' },
          ]}
          answer={<p>Four queries, two of them wasted. The exact expected number of runs for three bits is 10/3 ≈ 3.333.</p>}
        />

        <Rail>
          <Figure
            id="solver"
            label="Elimination narrows the candidates"
            caption="Four bits, hidden s = 1011. Press Run once: each press is one query and one outcome z. An outcome already in the span of the earlier ones, 0000 included, adds nothing. The candidates are the nonzero strings that satisfy every equation so far: 15, then 7, 3 and 1. The expected number of queries for four bits is 4.476."
          >
            <QuerySimonSolver />
          </Figure>
        </Rail>
        </Split>

        <Split lean>
        <Prose>
          <p>
            How many runs? With r independent equations held, out of the n − 1
            needed, the 2<sup>n−1</sup> possible outcomes include 2<sup>r</sup>{' '}
            already in their span. A new run adds information with probability
            1 − 2<sup>r−(n−1)</sup>, so it takes 1/(1 − 2<sup>r−(n−1)</sup>) runs
            on average. Adding these waits,
          </p>
          <MathText value="E[\text{runs}] \;=\; \sum_{r=0}^{n-2} \frac{1}{1 - 2^{\,r-(n-1)}} \;<\; n + 0.61" display />
          <p>
            which is 2 for n = 2, 3.333 for n = 3, 4.476 for n = 4 and 5.543
            for n = 5. Written with k = n − 1 − r, the sum is n − 1 plus the
            sum of 1/(2<sup>k</sup> − 1) for k from 1 to n − 1. That extra
            amount grows with n but stays below its limit, 1.6067, so the
            expected count stays below n − 1 + 1.607, which is n + 0.61. So Simon’s algorithm uses O(n) queries
            and, for the elimination, O(n³) further gates.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            Each run of Simon’s circuit gives a uniform z with z·s = 0. About
            n runs (fewer than n + 0.61 on average) give n − 1 independent
            equations, and elimination over GF(2) returns s.
          </Takeaway>
          <Trap
            claim="An outcome z tells you part of s directly."
            truth="z is a random string orthogonal to s, not a piece of it. Only the set of equations, solved together, fixes s. One equation rules out half of the candidates."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="For s = 011, which outcomes can a run of Simon’s circuit return?"
          answer="Those with z·011 = 0, that is z₂ ⊕ z₃ = 0: 000, 011, 100 and 111, each with probability 1/4."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-simon-classical') && (
      <Part
        id="part-simon-classical"
        index={6}
        eyebrow="The classical cost"
        title="A classical algorithm waits for a collision"
        lede={<>Classically the only way to learn s is to find two inputs with the same value. With random queries that takes about {ROOT_N} = √(2ⁿ) of them.</>}
      >
        <Split>
        <Prose>
          <p>
            A classical algorithm asks f(x) for chosen inputs x. Once it finds
            two inputs x ≠ x′ with f(x) = f(x′), called a collision, it has s =
            x ⊕ x′. Before that, every answer it has seen is a fresh value,
            and the possible values of s are only those not yet ruled out.
          </p>
          <p>
            Ask k distinct random inputs. There are k(k − 1)/2 ≈ k²/2 pairs
            among them. A given pair is a collision when it is {'{'}x, x ⊕ s{'}'},
            which has chance 1/(N − 1) ≈ 1/2<sup>n</sup>. So the chance of a
            collision is about
          </p>
          <MathText value="P(\text{collision after } k) \;\approx\; \frac{k^2}{2^{\,n+1}}" display />
          <p>
            while that number is small. Exactly, the i-th new query must avoid
            the i partners of the earlier ones among the N − i inputs not yet
            asked, so the chance of no collision is the product of
            (N − 2i)/(N − i) over i from 0 to k − 1. This is the birthday
            problem: in a room of 23 people, two probably share a birthday,
            because the number of pairs grows as the square of the number of
            people.
          </p>
          <p>
            A constant chance needs k of order {ROOT_N}, the square root of the
            2<sup>n</sup> inputs. Simon proved that no classical algorithm,
            adaptive or randomised, does better than Ω({ROOT_N}) queries: before a collision, each answer is a fresh
            value that says nothing about s beyond ruling out a few strings.
          </p>
        </Prose>

        <Figure
          id="birthday"
          label="The chance of a collision"
          caption={<>Set n and the number of queries k. The solid curve is the exact chance that k random distinct queries contain a collision; the dashed one is {BIRTHDAY}. They agree while small, then the approximation overshoots. At n = 10 and k = 32 the approximation says 0.5 and the exact chance is 0.393. Half a chance first comes at k = 38.</>}
        >
          <QueryBirthday />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Ten bits and twenty bits"
          question={<>For n = 10, compare {BIRTHDAY} at k = 32 with the exact chance. How many queries give half a chance at n = 20, and how many does the quantum algorithm expect?</>}
          steps={[
            { do: <>{BIRTHDAY} = 1024/2048 = 0.5.</>, why: <>k = 32 = {ROOT_N}.</> },
            { do: <>The exact chance is 0.393, close to 1 − e<sup>−0.5</sup>.</>, why: 'The product formula above.' },
            { do: 'At n = 10, half a chance first comes at k = 38; at n = 20, at k = 1206.', why: <>About √(2 ln 2 × 2<sup>n</sup>) = 1.18 × {ROOT_N}.</> },
            { do: 'Simon’s algorithm expects 20.607 runs at n = 20.', why: 'The sum of part 05.' },
          ]}
          answer={<p>1206 classical queries for an even chance, against about 21 quantum ones. At n = 10 the counts are 38 against 10.6, and the gap widens exponentially from there.</p>}
        />

        <Rail>
          <Takeaway>
            Classically, Simon’s problem needs about {ROOT_N} = √(2ⁿ) queries: k
            queries find a collision with chance about {BIRTHDAY}. Quantumly it
            needs about n.
          </Takeaway>
          <Trap
            claim="A clever classical algorithm could choose its queries to force a collision."
            truth={<>Until a collision appears every answer is a new value, which is equally consistent with every s not yet ruled out. Choosing queries cleverly does not change that, and Simon proved the Ω({ROOT_N}) bound for every classical algorithm, adaptive or not.</>}
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Five bits. Roughly what chance does a classical search have after 4 queries, and what is the exact value?"
          answer={<>{BIRTHDAY} = 16/64 = 0.25. The exact chance is 0.190, lower, mainly because the approximation counts k²/2 = 8 pairs where there are only 6.</>}
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-separations') && (
      <Part
        id="part-separations"
        index={7}
        eyebrow="Separations"
        title="Exponential in queries, relative to an oracle"
        lede="Simon’s problem gives an exponential gap that a classical algorithm cannot close even with randomness. What that proves is narrower than it sounds."
      >
        <Split>
        <Prose>
          <p>
            BPP is the class of problems a classical computer solves in
            polynomial time with error at most 1/3, and BQP is the same for a
            quantum computer. Simon’s problem shows that there is an oracle
            relative to which BQP contains a problem that BPP does not. In
            words: if both machines may call the same black box, the quantum
            one can solve something in polynomial time that the classical one
            provably cannot.
          </p>
          <p>
            It does not prove BQP ≠ BPP. A real problem comes with its
            function written out as a circuit, and a classical algorithm may
            read that circuit and use its structure, which the oracle hides.
            Oracle results can also point both ways: Theodore Baker, John Gill
            and Robert Solovay showed in 1975 that there are oracles relative
            to which P = NP and others relative to which P ≠ NP. So an oracle
            separation is evidence and a guide, not a proof about unrelativised
            classes. Separating BQP from BPP without an oracle would separate P
            from PSPACE, which nobody knows how to do.
          </p>
          <p>
            The idea did not stay a toy. Peter Shor read Simon’s paper and
            replaced the group of bit strings under XOR with the integers mod N
            and the Hadamard transform with the quantum Fourier transform. The
            hidden period became the period of a<sup>x</sup> mod N, and that is{' '}
            <LessonLink id="shors_algorithm" />. Both are instances of the
            hidden subgroup problem.
          </p>
          <p>
            Later oracle separations went further. Ran Raz and Avishay Tal
            showed in 2018 an oracle relative to which BQP is not contained in
            the polynomial hierarchy. The <LessonLink id="complexity_classes" />{' '}
            lesson places these classes on one map.
          </p>
        </Prose>

        <Figure
          id="scaling"
          label="Quantum and classical query counts"
          caption={<>Simon’s problem, n from 2 to 32, on a log scale. The lower line is the exact expected number of quantum runs, always below n + 0.61. The upper line is the number of classical random queries that first gives an even chance of a collision, about 1.18 × {ROOT_N}. At n = 20 they are 20.607 and 1206; at n = 32, 32.607 and 77,163.</>}
        >
          <QueryScaling />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Forty bits"
          question="For n = 40, compare the expected quantum runs with the classical queries for half a chance."
          steps={[
            { do: 'Quantum: the sum of part 05 gives 40.607 expected runs.', why: 'Below n + 0.61.' },
            { do: 'Classical: the exact product first passes 1/2 at k = 1,234,604.', why: <>About 1.18 × 2<sup>20</sup>.</> },
          ]}
          answer={<p>About 41 queries against about 1.2 million. Every extra two bits doubles the classical count and adds about two quantum runs.</p>}
        />

        <Rail>
          <Takeaway>
            Simon’s problem separates quantum and classical query complexity
            exponentially, relative to an oracle. It does not prove BQP ≠ BPP,
            but it led to Shor’s algorithm.
          </Takeaway>
          <Trap
            claim="Simon’s algorithm proves quantum computers are exponentially faster."
            truth="It proves an exponential gap in calls to a black box. A problem with its function written out might have a fast classical algorithm that reads the circuit, and no one has proved otherwise for any problem."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Why is it harder to beat Simon’s separation classically than Deutsch-Jozsa’s?"
          answer="Deutsch-Jozsa’s exponential gap is only against exact classical algorithms; a randomised one with small error needs a constant number of queries. Simon’s gap holds against randomised algorithms too: they still need Ω(2^(n/2)) queries."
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
        lede="Seven claims, each next to the argument or the figure that supports it."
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
            Count oracle calls and the gaps become provable: n against 1 for
            Bernstein-Vazirani, about {ROOT_N} against about n for Simon. They
            are gaps relative to an oracle, not proofs about running time.
          </Takeaway>

          <SelfCheck
            question="In one sentence: what does Simon’s algorithm get from each query, and how does it combine them?"
            answer="Each query gives a uniformly random z with z·s = 0, and Gaussian elimination over GF(2) on about n such equations leaves s as the only nonzero solution."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below runs Simon’s algorithm shot by shot for up to five bits, solves the equations as they arrive and races a classical collision search, then runs Bernstein-Vazirani against its classical count. The next lesson, <LessonLink id="optimality_of_grover" />, proves a quantum lower bound. The course capstone, the <Link to="/projects/hhl-linear-systems" className="lesson-link">HHL linear systems project</Link>, tests a claimed speedup condition by condition.</>}
        settled={[
          'Define an oracle and the query cost of an algorithm.',
          'Prove the classical query bounds for OR and Bernstein-Vazirani.',
          'Run Bernstein-Vazirani and turn a bit oracle into a phase oracle.',
          'Run Simon’s algorithm and solve its equations over GF(2).',
          'Estimate the classical cost of Simon’s problem with the birthday bound.',
        ]}
        deferred={[
          {
            k: 'Quantum lower bounds',
            v: <>This chapter proved classical lower bounds only. <LessonLink id="optimality_of_grover" /> proves that quantum search needs about √N queries, with the hybrid and polynomial methods.</>,
          },
          {
            k: 'The hidden subgroup problem',
            v: 'Simon (bit strings under XOR) and Shor (integers under addition) are both hidden subgroup problems over abelian groups. The non-abelian cases, such as graph isomorphism, have resisted the same approach.',
          },
          {
            k: 'Classes without oracles',
            v: <>Where BQP sits among P, NP and PSPACE, and what is known and open, is the subject of <LessonLink id="complexity_classes" />.</>,
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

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
import CcVerifier from './figures/CcVerifier.jsx'
import CcAmplify from './figures/CcAmplify.jsx'
import CcPathSum from './figures/CcPathSum.jsx'
import CcFactoring from './figures/CcFactoring.jsx'
import CcCollapse from './figures/CcCollapse.jsx'
import CcPorterThomas from './figures/CcPorterThomas.jsx'
import CcEvidence from './figures/CcEvidence.jsx'
import './chapters.css'

/**
 * BQP, NP and sampling hardness, the third lesson of the Quantum Complexity
 * and Algorithms Theory course.
 *
 * The first two lessons counted oracle queries. This one leaves the oracle
 * behind and places quantum computing among the ordinary complexity classes:
 * what is proved (BPP ⊆ BQP ⊆ PP ⊆ PSPACE, factoring in BQP), what is proved
 * only relative to an oracle, and what is believed. Then sampling: why an
 * exact classical sampler would collapse the polynomial hierarchy, and what
 * extra conjectures the approximate claims behind quantum advantage need.
 *
 * Eight parts on four pages:
 *
 *  - 01 P, NP, reductions and SAT, with a certificate checked in one pass.
 *  - 02 BPP and BQP, and the exact majority-vote error that makes 1/3 arbitrary.
 *  - 03 BPP ⊆ BQP ⊆ PP ⊆ PSPACE through the Feynman path sum.
 *  - 04 Factoring: in BQP and in NP ∩ coNP, believed not NP-complete.
 *  - 05 Sampling, the polynomial hierarchy, PostBQP = PP and the collapse.
 *  - 06 Approximate sampling, Porter-Thomas and anticoncentration.
 *  - 07 Proved, proved relative to an oracle, believed.
 *  - 08 The chapter on one page.
 *
 * Every number comes from lib/quantum/complexityClasses.js (Porter-Thomas
 * through lib/research/rcsXeb.js); the chapter test pins them.
 */

const FIGURES = ['verifier', 'amplify', 'pathsum', 'factoring', 'collapse', 'porter', 'evidence']

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="query_complexity" /> and <LessonLink id="optimality_of_grover" />: oracles, query counts and the BBBV lower bound.</> },
  { k: 'Figures', v: '7, each computed from the problem it shows' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'NP is the class of decision problems whose yes answers have a certificate a polynomial-time verifier can check. SAT is NP-complete.', rests: 'A 7-clause formula is checked in 12 literal reads; brute force reads 196 across all 16 assignments (Fig. 1). Cook and Levin, 1971 and 1973.' },
  { claim: 'BPP and BQP allow error 1/3, and any constant below ½ gives the same class.', rests: 'Majority vote: at p = 1/3, three runs give 0.259, 47 runs give under 1%, and the error falls exponentially in k (Fig. 2).' },
  { claim: 'BPP ⊆ BQP ⊆ PP ⊆ PSPACE.', rests: 'A quantum circuit simulates a classical coin. The path sum writes an amplitude as a signed count of paths (PP) and visits them one at a time in polynomial space (Fig. 3).' },
  { claim: 'Factoring is in BQP and in NP ∩ coNP. It is not known to be NP-hard, and is believed not to be.', rests: 'Shor 1994. A factor certifies yes, a prime factorisation certifies no (Fig. 4). NP-completeness would force NP = coNP.' },
  { claim: 'An exact classical sampler for IQP or boson sampling circuits would collapse the polynomial hierarchy.', rests: <>PostBQP = PP (Aaronson 2005), PostBPP ⊆ Σ3, and PH ⊆ P<sup>PP</sup> (Toda 1991) (Fig. 5).</> },
  { claim: 'Hardness of approximate sampling needs the same belief about PH plus two more conjectures: anticoncentration and average-case hardness.', rests: <>Random circuits approach Porter-Thomas: Pr[2<sup>n</sup> p &gt; 2] = e<sup>−2</sup> = 0.135 (Fig. 6). Classical simulation has since matched specific advantage claims.</> },
  { claim: 'BQP ⊄ PH and NP ⊄ BQP are proved only relative to oracles; without oracles, BQP versus NP is open in both directions. P ≠ NP and BPP ≠ BQP are conjectures.', rests: 'Raz and Tal 2018; Bennett, Bernstein, Brassard and Vazirani 1997 (Fig. 7).' },
]

export default function ComplexityClassesChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('complexity_classes', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="complexity_classes"
        title="BQP, NP and Sampling Hardness"
        lede="The last two lessons counted queries to an oracle. This one asks the question without the oracle: which problems can a quantum computer solve in polynomial time, how does that set compare with the classical ones, and which of the answers are theorems and which are beliefs."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Define P, NP, BPP and BQP, and say what a reduction and NP-completeness are.</li>
            <li>Compute the exact error of a majority vote and explain why the 1/3 in BQP is arbitrary.</li>
            <li>Prove BQP ⊆ PSPACE with the path sum, and say why the same sum gives BQP ⊆ PP.</li>
            <li>Place factoring: in BQP, in NP ∩ coNP, and probably not NP-complete.</li>
            <li>Follow the argument that exact classical sampling would collapse the polynomial hierarchy.</li>
            <li>Separate theorems, oracle results and conjectures in a quantum advantage claim.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-p-np') && (
      <Part
        id="part-p-np"
        index={1}
        eyebrow="P and NP"
        title="Finding an answer against checking one"
        lede="Must a machine find an answer, or is checking one enough? The first two complexity classes split on exactly that question. A complexity class is a set of problems some machine solves within a resource bound."
      >
        <Split>
        <Prose>
          <p>
            A decision problem is a question with a yes or no answer, asked
            about an input written in n bits. "Is this number prime?" and "does
            this formula have a satisfying assignment?" are decision problems.
            Restricting to yes or no keeps the definitions simple; most search
            problems can be turned into a short series of decision questions.
          </p>
          <p>
            An algorithm runs in polynomial time if its number of steps is at
            most some fixed power of n, such as n² or n⁵. P is the class of
            decision problems a deterministic classical algorithm solves in
            polynomial time. Polynomial is the working definition of
            efficient: an exponential cost such as 2ⁿ doubles with every extra
            input bit, and a polynomial does not.
          </p>
          <p>
            NP is the class of decision problems whose yes answers can be
            checked in polynomial time. For each yes instance there is a short
            certificate, a string of polynomial length, and a polynomial-time
            verifier that accepts the instance with the right certificate and
            rejects every no instance whatever certificate it is given. NP does
            not stand for "not polynomial". It stands for nondeterministic
            polynomial time, an equivalent definition.
          </p>
          <p>
            The standard example is SAT. The input is a formula in
            conjunctive normal form: an AND of clauses, each clause an OR of
            variables or their negations. The question is whether some
            assignment of true and false to the variables makes every clause
            true. The certificate is the assignment itself. Checking it is one
            pass over the clauses. Finding it, with no better idea, means
            trying up to 2ⁿ assignments.
          </p>
          <p>
            Every problem in P is in NP, because a verifier can ignore the
            certificate and solve the problem itself. Whether P = NP is the
            central open question of the field. Almost everyone believes
            P ≠ NP, and nobody has a proof.
          </p>
        </Prose>

        <Figure
          id="verifier"
          label="Checking a certificate against searching"
          caption="The formula has four variables and seven clauses. Toggle x1 to x4 to propose an assignment: the verifier reads each clause until one literal is true and reports any clause that fails. Press Search to try all sixteen assignments in order. Two satisfy the formula, x2 = 0 and x3 = x4 = 1, and the search reads 196 literals to find them, against 12 to check one."
        >
          <CcVerifier />
        </Figure>
        </Split>

        <Split>
        <Prose>
          <p>
            A reduction turns one problem into another. Problem A reduces to
            problem B if a polynomial-time algorithm converts every instance of
            A into an instance of B with the same answer. Then a fast algorithm
            for B gives a fast algorithm for A, so B is at least as hard as A.
          </p>
          <p>
            A problem is NP-hard if every problem in NP reduces to it, and
            NP-complete if it is NP-hard and also in NP. Stephen Cook (1971)
            and Leonid Levin (1973) proved that SAT is NP-complete: the run of
            any polynomial-time verifier can be written as a formula that is
            satisfiable exactly when some certificate is accepted. Thousands of
            problems, from graph colouring to scheduling, have since been shown
            NP-complete by reducing SAT to them. A polynomial algorithm for any
            one of them would give one for all of NP.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            P: solvable in polynomial time. NP: yes answers checkable in
            polynomial time with a certificate. SAT is NP-complete: every NP
            problem reduces to it.
          </Takeaway>

          <Trap
            claim="NP means the problems that need exponential time."
            truth="NP means the yes answers can be checked fast. P is inside NP. Whether any NP problem truly needs more than polynomial time is the open P versus NP question."
          />
        </Rail>
        </Split>

        <Worked
          title="Check one certificate, then search"
          question="For the formula of Fig. 1, check the assignment x1 = 0, x2 = 0, x3 = 1, x4 = 1, then x1 = x2 = x3 = x4 = 1, and compare with brute force."
          steps={[
            { do: 'Read each clause until a true literal appears. For 0011 every clause holds, after 12 literal reads in all.', why: 'A clause is an OR, so one true literal settles it.' },
            { do: 'For 1111 the fourth clause, (¬x1 ∨ ¬x2 ∨ ¬x3), has all three literals false. The verifier rejects.', why: 'One false clause makes the AND false.' },
            { do: 'Brute force in order 0000, 1000, ... first meets a satisfying assignment at number 13 and reads 196 literals over all sixteen.', why: 'Without a certificate it must try assignments.' },
            { do: 'With n variables the search grows as 2ⁿ, the check as the formula length.', why: 'Twenty variables already give 1,048,576 assignments.' },
          ]}
          answer={<p>The certificate is checked in 12 reads; the search takes 196 here and 2ⁿ assignments in general. That gap, short to check and possibly long to find, is what NP captures.</p>}
        />

        <SelfCheck
          question="Is the problem 'does this formula have no satisfying assignment?' obviously in NP?"
          answer="No. A yes answer here means every assignment fails, and there is no obvious short certificate for that. This complement of SAT is in coNP, the class whose no answers have short certificates. Whether NP = coNP is open; it is believed false."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-bpp-bqp') && (
      <Part
        id="part-bpp-bqp"
        index={2}
        eyebrow="BPP and BQP"
        title="Allowed to be wrong, a third of the time"
        lede="How wrong is a randomised or quantum algorithm allowed to be? Its answer is a random variable, and the classes for it allow a bounded chance of error that repetition shrinks as far as we like."
      >
        <Split>
        <Prose>
          <p>
            A randomised algorithm may flip coins. Its answer is then a random
            variable. BPP, bounded-error probabilistic polynomial time, is the
            class of decision problems for which a polynomial-time randomised
            algorithm gives the right answer with probability at least 2/3 on
            every input. The error probability is at most 1/3, for every input,
            not just on average.
          </p>
          <p>
            BQP, bounded-error quantum polynomial time, is the same definition
            with a quantum circuit in place of the coins: prepare n input
            qubits and some extra qubits in |0⟩, apply a polynomial number of
            gates, measure one qubit, and answer yes if it reads 1. The answer
            must be right with probability at least 2/3.
          </p>
          <p>
            The 1/3 is arbitrary. Run the algorithm k times independently and
            take the majority answer. If each run is wrong with probability p,
            the majority is wrong only when more than half the runs are wrong:
          </p>
          <MathText value="P_{\text{wrong}}(k) \;=\; \sum_{j > k/2} \binom{k}{j}\, p^{\,j}\, (1-p)^{\,k-j} \;\le\; e^{-2k(1/2 - p)^2}" display />
          <p>
            The sum is the exact binomial tail. The bound on the right is
            Hoeffding's inequality, one of the Chernoff bounds. It falls
            exponentially in k as long as p stays a constant below ½. So any
            error 1/2 − ε with constant ε gives the same class, and so does
            any error as small as 2<sup>−n</sup>, at the cost of a polynomial
            number of repetitions (k grows in proportion to n).
          </p>
        </Prose>

        <Figure
          id="amplify"
          label="Majority vote against the number of runs"
          caption="Set the error per run p and the number of runs k. The solid curve is the exact chance that the majority of k runs is wrong; the dashed curve is the bound exp(−2k(½ − p)²). At p = 0.33 three runs give 0.255 and the curve keeps falling on this log scale. Push p towards 0.45 and many more runs are needed for the same error, but the fall is still exponential."
        >
          <CcAmplify />
        </Figure>
        </Split>

        <Split>
        <Prose>
          <p>
            One more detail makes the definition sound. A circuit has a fixed
            number of input wires, so one circuit handles inputs of one size
            only. BQP uses a uniform circuit family: one circuit C<sub>n</sub> for each
            input length n, with size polynomial in n, and a classical
            polynomial-time algorithm that writes down C<sub>n</sub> when given n.
            Without uniformity, the circuit for each n could encode the answer
            to an undecidable question, which no physical device could build.
          </p>
          <p>
            The gate set does not matter either, within reason. By the
            Solovay-Kitaev theorem, any universal finite set, such as H, T and
            CNOT, approximates any other gate to accuracy δ with a number of
            gates that grows only polylogarithmically in 1/δ. A different
            universal set changes the circuit size by a polylogarithmic factor
            and leaves BQP unchanged.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            BPP and BQP: polynomial time, right with probability at least 2/3
            on every input. Majority vote over k runs drives the error down
            exponentially in k, so any constant below ½ defines the same class.
          </Takeaway>

          <Trap
            claim="An algorithm that is right 51% of the time is useless."
            truth={<>If 51% is a fixed constant above ½, repetition fixes it: the majority error falls as exp(−2k(0.01)²). It needs many runs, but a polynomial number. Only an advantage that shrinks fast with n, like ½ + 2<sup>−n</sup>, cannot be amplified cheaply.</>}
          />
        </Rail>
        </Split>

        <Worked
          title="Three runs, then enough runs for 1%"
          question="Each run of a BQP algorithm is wrong with probability p = 1/3. Find the exact majority error for 3 and 5 runs, and the fewest runs that bring it below 1%."
          steps={[
            { do: 'k = 3: the majority is wrong when 2 or 3 runs are wrong: 3 × (1/3)² × (2/3) + (1/3)³ = 6/27 + 1/27 = 7/27 = 0.259.', why: 'Binomial tail from j = 2.' },
            { do: 'k = 5: wrong when 3, 4 or 5 runs are wrong: (10 × 4 + 5 × 2 + 1)/243 = 51/243 = 0.210.', why: <>Terms C(5, j) 2<sup>5 − j</sup>/3⁵.</> },
            { do: 'Increase k until the tail is at most 0.01: k = 47 is the first odd value that gets there; 193 runs give one in a million.', why: 'The exact sum, computed for each odd k.' },
            { do: 'The bound exp(−k/18) at k = 47 is 0.073, much weaker than the exact 0.01.', why: '2(½ − 1/3)² = 1/18.' },
          ]}
          answer={<p>Three runs give 0.259, five give 0.210, and 47 runs give under 1%. The bound is loose, but it is the bound that proves the error falls exponentially.</p>}
        />

        <SelfCheck
          question="Why must the majority vote use independent runs?"
          answer="The binomial formula assumes each run fails independently. If the runs shared their random coins, they would all fail together on the same unlucky coins, and the majority would be wrong exactly as often as a single run."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-containment') && (
      <Part
        id="part-containment"
        index={3}
        eyebrow="Containments"
        title="BPP ⊆ BQP ⊆ PP ⊆ PSPACE"
        lede="Can a classical computer run any quantum circuit, and at what cost? It can, slowly, in polynomial memory, while a quantum computer can do anything a classical randomised one does. The tool for the hard direction is the path sum."
      >
        <Split>
        <Prose>
          <p>
            BPP ⊆ BQP: a quantum circuit can simulate any classical circuit
            with reversible gates such as Toffoli, and can make a fair coin by
            applying H to |0⟩ and measuring. Bernstein and Vazirani set this out
            in 1997. Whether the inclusion is strict is open.
          </p>
          <p>
            PSPACE is the class of problems solvable with a polynomial amount
            of memory and any amount of time. To show BQP ⊆ PSPACE we need to
            compute the acceptance probability of a quantum circuit in
            polynomial memory. Storing the state is out of the question: n
            qubits need 2ⁿ amplitudes.
          </p>
          <p>
            Richard Feynman's path sum avoids storing it. Write the circuit as
            gates U<sub>1</sub>, ..., U<sub>g</sub> and insert a sum over basis states between each
            pair:
          </p>
          <MathText value="\langle y|\,U_g \cdots U_1\,|x\rangle \;=\; \sum_{s_1, \dots, s_{g-1}} \langle y|U_g|s_{g-1}\rangle \cdots \langle s_2|U_2|s_1\rangle\langle s_1|U_1|x\rangle" display />
          <p>
            Each term is a path: a sequence of basis states x, s<sub>1</sub>, ..., y. For
            gates H, T, S, X, Z, CNOT and CZ, only H branches. Every other gate
            sends a basis state to one basis state with a phase. So a circuit
            with h Hadamards has exactly 2<sup>h</sup> paths from x, and the amplitude is the
            sum over the ones that end on y.
          </p>
        </Prose>

        <Figure
          id="pathsum"
          label="A path sum, drawn"
          caption="Choose a circuit and an output y. Every path from |0⟩ is drawn; paths ending on y are solid if their sign is + and dashed if it is −. For H then H, both paths to |0⟩ carry +½ and add to 1; the two paths to |1⟩ carry +½ and −½ and cancel. Inserting Z swaps the roles. The amplitude is always (N+ − N−) × (1/√2) to the power h, the number of Hadamards."
        >
          <CcPathSum />
        </Figure>
        </Split>

        <Split>
        <Prose>
          <p>
            Visit the paths depth first: follow one path to its end, add its
            term to a running total, back up to the last H and take the other
            branch. At any moment the walk holds only the current path: an
            n-bit basis state and a phase at each of the g + 1 levels, plus a
            running total of about h bits. That is roughly n × g bits,
            polynomial in the size of the circuit. Its time is 2<sup>h</sup>{' '}
            terms, which is exponential.
            A statevector simulation makes the opposite trade: 2ⁿ amplitudes
            in memory, and only a few passes over them per gate. That is
            BQP ⊆ PSPACE.
          </p>
          <p>
            The same sum gives more. With gates H and Toffoli, which are already
            universal for BQP, every path's phase is +1 or −1, so
          </p>
          <MathText value="\langle y|U|x\rangle \;=\; \frac{N_+ - N_-}{2^{h/2}}" display />
          <p>
            where N+ and N− count the positive and negative paths ending on y.
            The acceptance probability is a sum of squares of such amplitudes,
            and it too can be written as a difference of two path counts that a
            nondeterministic machine can make. PP is the class of problems
            decided by a polynomial-time randomised machine that is right with
            probability strictly above ½, by any margin, however small.
            Adleman, DeMarrais and Huang proved BQP ⊆ PP in 1997 by turning this
            signed count into such a machine. PP ⊆ PSPACE because a polynomial
            memory machine can count all its coin flips one at a time.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            A path sum computes an amplitude as a sum over 2<sup>h</sup> paths,
            one at a time: polynomial memory, exponential time. That proves
            BQP ⊆ PSPACE; writing the sum as N+ − N− proves BQP ⊆ PP.
          </Takeaway>

          <RealWorld title="Simulators use both trades">
            Statevector simulators hold 2ⁿ amplitudes and stop near 50 qubits.
            Path-sum and tensor-network simulators trade memory for time, and
            the best classical simulations of random circuits mix the two.
            The <LessonLink id="benchmarking" /> lesson and the{' '}
            <Link to="/projects/random-circuit-sampling-xeb" className="lesson-link">random circuit sampling studio</Link>{' '}
            show what such simulations are compared against.
          </RealWorld>
        </Rail>
        </Split>

        <Worked
          title="Memory against time for 50 qubits"
          question="Compare a statevector of 50 qubits with a path sum over a 50-qubit circuit of 1,000 gates, 100 of them H."
          steps={[
            { do: 'The statevector holds 2⁵⁰ amplitudes at 16 bytes each: 2⁵⁴ bytes ≈ 1.8 × 10¹⁶ bytes, about 18 petabytes.', why: 'Two 8-byte numbers per complex amplitude.' },
            { do: 'The path sum holds, at each of the 1,001 levels, a 50-bit basis state and a 3-bit phase: about 53,000 bits, under 7 kilobytes, plus counters of about 100 bits.', why: 'Depth-first walk, one path at a time. A counter only has to reach the number of paths.' },
            { do: 'Its time is 2¹⁰⁰ ≈ 1.3 × 10³⁰ terms, far beyond any computer.', why: 'Each H doubles the number of paths.' },
          ]}
          answer={<p>Memory is polynomial and time exponential for the path sum; memory is exponential for the statevector. Neither is efficient, which is why BQP ⊆ PSPACE is believed far from tight.</p>}
        />

        <SelfCheck
          question="For H then H on one qubit, which paths cancel in ⟨1|HH|0⟩?"
          answer="The paths 0 → 0 → 1 and 0 → 1 → 1. The first has sign + (each H gives +1/√2), the second picks up −1/√2 at the second H because it starts from |1⟩. They add to ½ − ½ = 0, so HH|0⟩ = |0⟩."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-factoring') && (
      <Part
        id="part-factoring"
        index={4}
        eyebrow="Factoring and NP"
        title="Factoring: in BQP, likely not NP-complete"
        lede="Does Shor's algorithm mean quantum computers crack NP-complete problems? It puts factoring in BQP, but not NP, and the evidence points the other way."
      >
        <Split>
        <Prose>
          <p>
            As a decision problem, factoring asks: given N and k, does N have a
            factor d with 1 &lt; d ≤ k? A sequence of such questions finds the
            factors by binary search. The <LessonLink id="shors_algorithm" />{' '}
            lesson showed that a quantum computer factors N in time polynomial
            in the number of digits, so factoring is in BQP (Shor, 1994). No
            polynomial-time classical algorithm is known.
          </p>
          <p>
            Factoring is also in NP, and in coNP, the class of problems whose
            no answers have short certificates. A yes is certified by a factor
            at most k. A no is certified by the full prime factorisation: the
            verifier multiplies the primes, checks the product is N, checks
            each is prime, and checks each is above k. Primality has short
            certificates (Pratt, 1975) and is in fact in P (Agrawal, Kayal and
            Saxena, 2002).
          </p>
          <p>
            Factoring is not known to be NP-hard, and it is believed not to
            be NP-complete. If it were, every NP problem would reduce to a problem in coNP, which
            would give NP = coNP, and that is believed false. So Shor's
            algorithm, important as it is, is evidence about one structured
            problem, not about NP as a whole.
          </p>
        </Prose>

        <Figure
          id="factoring"
          label="A certificate either way"
          caption="Pick N and move the k slider. The circles are the prime factors of N. If one lies at or below k, the answer is yes and that factor is the certificate. Otherwise the answer is no, and the certificate is the whole factorisation with every prime above k. Both checks are a multiplication and a few primality tests."
        >
          <CcFactoring />
        </Figure>
        </Split>

        <Split>
        <Prose>
          <p>
            Could a quantum computer solve NP-complete problems in polynomial
            time? Nothing proves it cannot, because nothing even proves
            P ≠ NP. The evidence is of two kinds. The{' '}
            <LessonLink id="optimality_of_grover" /> lesson proved that finding a
            marked item among N needs on the order of √N quantum queries, so
            relative to a random oracle NP ⊄ BQP (Bennett, Bernstein, Brassard
            and Vazirani, 1997). A quantum algorithm for SAT would therefore
            have to use the structure of the formula, not treat it as a black
            box. And decades of searching have found no such structure to
            exploit. The usual expectation is a quadratic speedup from Grover
            search and no more for NP-complete problems in the worst case.
          </p>
          <p>
            The other direction is open too. Factoring is in NP, but other
            problems in BQP need not be: nobody knows whether BQP ⊆ NP.
            Relative to the oracle of Raz and Tal in Part 7, BQP is not even
            inside PH, which contains NP. So BQP versus NP is unknown both
            ways, and most researchers expect neither class to contain the
            other.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            Factoring is in BQP and in NP ∩ coNP. If it were NP-complete, NP
            would equal coNP, so it is believed not to be. Without oracles,
            BQP versus NP is open in both directions.
          </Takeaway>

          <Trap
            claim="Shor's algorithm shows quantum computers solve NP-complete problems."
            truth="Factoring is in NP but is almost certainly not NP-complete. A fast factoring algorithm says nothing about SAT, scheduling or the travelling salesman problem."
          />
        </Rail>
        </Split>

        <Worked
          title="Two certificates for 91"
          question="Answer 'does 91 have a factor at most 10?' and 'at most 5?', and give a certificate for each answer."
          steps={[
            { do: '91 = 7 × 13, and 7 ≤ 10, so the first answer is yes. Certificate: 7. Check: 91 / 7 = 13.', why: 'One division.' },
            { do: 'Neither 7 nor 13 is at most 5, so the second answer is no. Certificate: the factorisation 7 × 13.', why: 'Every prime factor exceeds the bound.' },
            { do: 'Check the no certificate: 7 × 13 = 91, both prime, both above 5.', why: 'Multiplication and primality are polynomial time.' },
          ]}
          answer={<p>Yes, with certificate 7; no, with certificate 7 × 13. Short checks for both answers place the problem in NP ∩ coNP.</p>}
        />

        <SelfCheck
          question="Why is 'NP ⊄ BQP relative to a random oracle' weaker than 'NP ⊄ BQP'?"
          answer="An oracle result is about algorithms that may only query the black box. A real SAT instance comes with its formula, which an algorithm can read and exploit. Some oracle separations are known to fail without the oracle, so the oracle result is evidence, not proof."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-sampling-hardness') && (
      <Part
        id="part-sampling-hardness"
        index={5}
        eyebrow="Sampling hardness"
        title="Exact sampling would collapse the hierarchy"
        lede="A quantum computer's natural output is not a yes or no but a sample. Could a classical computer draw the same samples? For sampling the evidence of hardness is stronger than for any decision problem."
      >
        <Split>
        <Prose>
          <p>
            A sampling problem asks for a random output drawn from a given
            distribution, not for a yes or no. Running a circuit C on |0...0⟩
            and measuring every qubit gives a bitstring x with probability
            p(x) = |⟨x|C|0...0⟩|². A quantum computer solves "sample from p"
            just by running. The question is whether a classical randomised
            algorithm can too.
          </p>
          <p>
            The answer uses the polynomial hierarchy, PH. Its first level, Σ1,
            is NP: "there exists a certificate the verifier accepts". The
            second level, Σ2, allows one more quantifier: "there exists x such
            that for all y, the verifier accepts (x, y)". Each level adds an
            alternation, and PH is the union of all the levels. It is believed
            that every level is strictly larger than the one below. If two
            levels were equal, all the levels above them would be equal too:
            the hierarchy would collapse. P ≠ NP is the statement that it does
            not collapse to level zero.
          </p>
          <p>
            Postselection is the other ingredient. A postselecting machine may
            discard every run in which a chosen bit reads 1 and keep only the
            rest, however rare they are. PostBPP and PostBQP are the classical
            and quantum classes with this power. Aaronson proved in 2005 that
            PostBQP = PP, while PostBPP sits inside the third level of PH, Σ3.
          </p>
        </Prose>

        <Figure
          id="collapse"
          label="The collapse argument, step by step"
          caption="Step through the argument. If a classical algorithm sampled exactly what the quantum circuit samples, postselecting both would make PostBPP equal PostBQP, which is PP. PostBPP lies in Σ3, and Toda's theorem puts the whole hierarchy inside P with a PP oracle. At the last step every level above Σ3 folds onto it: the hierarchy collapses."
        >
          <CcCollapse />
        </Figure>
        </Split>

        <Split>
        <Prose>
          <p>
            Bremner, Jozsa and Shepherd (2011) ran this argument for IQP
            circuits: H on every qubit, then gates diagonal in the
            computational basis, then H again. These circuits look too simple
            to compute anything useful, yet postselected IQP equals PostBQP. So
            a classical sampler for IQP, exact or within a constant factor on
            each probability (they allow up to 41% relative error), would
            collapse PH to its third level. Aaronson
            and Arkhipov (2011) proved the same for boson sampling, where
            photons pass through a linear optical network and the output
            probabilities are permanents of matrices. The{' '}
            <LessonLink id="photonic_computing" /> lesson covers the boson
            sampling experiments.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            A classical exact sampler for IQP or boson sampling circuits would
            give PostBPP = PostBQP = PP and collapse the polynomial hierarchy
            to its third level. That is believed false, so such samplers are
            believed not to exist.
          </Takeaway>

          <Trap
            claim="Sampling hardness proves that BQP is larger than BPP."
            truth="It is a statement about sampling problems, and it is conditional: it holds if PH does not collapse. BPP versus BQP for decision problems stays open."
          />
        </Rail>
        </Split>

        <Worked
          title="Why a collapse follows"
          question="Assume a classical algorithm samples exactly from every IQP circuit. Derive a collapse of PH."
          steps={[
            { do: 'Postselecting the classical sampler gives everything postselected IQP gives, so PostBPP = PostBQP.', why: 'Bremner, Jozsa and Shepherd: postselected IQP equals PostBQP.' },
            { do: 'PostBQP = PP, so PP = PostBPP.', why: 'Aaronson 2005.' },
            { do: <>PH ⊆ P<sup>PP</sup> = P<sup>PostBPP</sup>.</>, why: 'Toda 1991: polynomial time with a PP oracle contains PH.' },
            { do: <>PostBPP ⊆ BPP<sup>NP</sup>, so P<sup>PostBPP</sup> ⊆ BPP<sup>NP</sup> ⊆ Σ3 and PH ⊆ Σ3.</>, why: 'A postselected classical machine is simulated with randomness and an NP oracle, and that class lies in Σ3.' },
          ]}
          answer={<p>PH equals its third level. The theorem is unconditional; the hardness conclusion rests on the belief that PH does not collapse.</p>}
        />

        <SelfCheck
          question="Why does sampling give stronger evidence than decision problems such as factoring?"
          answer="For factoring, a fast classical algorithm would contradict nothing we believe beyond 'factoring is hard'. For exact sampling, a fast classical algorithm would collapse the polynomial hierarchy, a much more widely believed structural conjecture."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-anticoncentration') && (
      <Part
        id="part-anticoncentration"
        index={6}
        eyebrow="Approximate sampling"
        title="Approximate sampling needs more conjectures"
        lede="Every real device has gate error, so it samples only approximately. Does the hardness survive that? The exact-sampling theorem does not cover noise, so advantage claims lean on two more conjectures."
      >
        <Split>
        <Prose>
          <p>
            A realistic classical competitor only has to sample from some
            distribution close to p, within total variation distance ε, a
            small constant. The exact argument breaks: a classical sampler
            could be wrong on exactly the few outputs that postselection
            relies on. The approximate argument still assumes PH does not
            collapse, and it needs two extra conjectures on top.
          </p>
          <p>
            Anticoncentration: for a random circuit, the output probabilities
            are spread out, not piled on a few strings. A useful form is
            Pr[2ⁿ p(x) &gt; 1] is at least some fixed constant. Average-case hardness:
            estimating p(x) to small multiplicative error is #P-hard not only
            for the worst circuit but for most random circuits. Bouland,
            Fefferman, Nirkhe and Vazirani (2019) proved that computing these
            probabilities exactly is #P-hard on average; the approximate
            version the argument needs is still a conjecture. Anticoncentration
            has since been proved for several random circuit families.
          </p>
          <p>
            Deep random circuits are expected to follow the Porter-Thomas law:
            the rescaled probabilities y = 2ⁿ p(x) are distributed as an
            exponential with mean 1, so
          </p>
          <MathText value="\Pr\big[\,2^n p(x) > t\,\big] \;=\; e^{-t}, \qquad \mathbb{E}\big[(2^n p)^2\big] \;=\; 2" display />
          <p>
            Under this law a fraction e<sup>−1</sup> = 0.368 of outputs have
            2ⁿ p &gt; 1. That is anticoncentration, measured.
          </p>
        </Prose>

        <Figure
          id="porter"
          label="Porter-Thomas from a random circuit"
          caption="The bars are the histogram of y = 2ⁿ p over every output of one seeded random circuit; the dashed curve is the law, e to the power −y. At n = 12 and depth 20 the bars follow the curve: 0.354 of outputs lie above 1 and 0.134 above 2, against 0.368 and 0.135. Move the depth slider to 1: the circuit is nearly a product of single-qubit states, too few outputs exceed 1 and the second moment jumps to about 9."
        >
          <CcPorterThomas />
        </Figure>
        </Split>

        <Split>
        <Prose>
          <p>
            This is the basis of the random circuit sampling claim of Arute et
            al. (2019), the Sycamore experiment with 53 qubits. They sampled
            from random circuits, checked the samples with linear
            cross-entropy benchmarking (XEB), which rewards samples that land on
            heavy outputs, and estimated that a supercomputer would take about
            10,000 years to do the same. The{' '}
            <LessonLink id="benchmarking" /> lesson defines XEB.
          </p>
          <p>
            The claim was soon challenged. IBM argued that a different
            simulation strategy using disk storage would take days, not
            millennia, and tensor-network methods later produced samples with
            comparable XEB for the same circuits on classical hardware (for
            example Pan, Chen and Zhang, 2022). These results do not refute
            the complexity theory: they exploit the specific circuit size, the
            low fidelity of the experiment, and the fact that XEB can be
            matched without sampling the full distribution. Later experiments
            used more qubits and lower error to stay ahead. The honest summary:
            the asymptotic evidence is strong, and every finite claim is a
            moving target.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            Approximate sampling hardness needs PH not to collapse, plus
            anticoncentration and average-case hardness. Random circuits approach Porter-Thomas,
            Pr[2ⁿ p &gt; t] = e<sup>−t</sup>. Specific advantage claims have been
            challenged by better classical simulation.
          </Takeaway>

          <RealWorld title="Fidelity as small as the signal">
            Sycamore's estimated circuit fidelity was about two thousandths.
            A sampler that reproduces only that small bias towards heavy
            outputs scores the same XEB, which is the opening classical
            spoofing methods use. The{' '}
            <Link to="/projects/random-circuit-sampling-xeb" className="lesson-link">random circuit sampling studio</Link>{' '}
            lets you run that comparison.
          </RealWorld>
        </Rail>
        </Split>

        <Worked
          title="Porter-Thomas fractions"
          question="Under the Porter-Thomas law, what fraction of outputs have 2ⁿ p > 2, and what does the n = 12, depth 20 circuit of Fig. 6 give?"
          steps={[
            { do: <>Pr[y &gt; 2] = e<sup>−2</sup> = 0.135.</>, why: 'Exponential tail with mean 1.' },
            { do: 'The circuit has 0.134 of its 4,096 outputs above 2 and 0.354 above 1, against 0.368.', why: 'Counted over every output string.' },
            { do: 'Its second moment 2ⁿ Σ p² is 2.152, against 2 for the law.', why: 'E[y²] = 2 for an exponential with mean 1.' },
          ]}
          answer={<p>The law gives 0.135 and the deep circuit 0.134. At depth 1 the second moment is 9.110 and only 0.197 of outputs exceed 1: shallow circuits do not anticoncentrate.</p>}
        />

        <SelfCheck
          question="An ideal sampler from a Porter-Thomas distribution: what is its expected linear XEB, 2ⁿ E[p(x)] − 1, with x drawn from p?"
          answer="2ⁿ E[p(x)] = 2ⁿ Σ p² = E[y²] = 2, so the linear XEB is 2 − 1 = 1. A uniform sampler scores 0. A device with fidelity F scores about F."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-evidence') && (
      <Part
        id="part-evidence"
        index={7}
        eyebrow="Evidence"
        title="Proved, relative to an oracle, or believed"
        lede="Which statements in this chapter are theorems, which hold only against an oracle, and which are just believed? Telling the three apart is most of what it takes to read a quantum speedup claim."
      >
        <Split>
        <Prose>
          <p>
            A theorem holds unconditionally: BQP ⊆ PP, factoring in BQP,
            PostBQP = PP, and the conditional statement "exact sampling implies
            a collapse". A theorem relative to an oracle holds for algorithms
            that access a black box and only query it, as in the first two
            lessons of this course. A conjecture is believed, with evidence,
            and unproved.
          </p>
          <p>
            Oracle separations are the strongest unconditional evidence about
            the classes themselves. Simon's problem, from the{' '}
            <LessonLink id="query_complexity" /> lesson, separates BQP from BPP
            relative to an oracle. Raz and Tal (2018) went further: relative to
            an oracle, BQP is not contained in PH at all. Their problem,
            Forrelation, asks whether one Boolean function is correlated with
            the Fourier transform of another. A quantum computer answers with
            one query; no machine in the polynomial hierarchy can, even with
            all its alternating quantifiers.
          </p>
          <p>
            Unconditional separations without oracles are out of reach.
            Because BQP ⊆ PSPACE, a proof that BPP ≠ BQP would also prove
            P ≠ PSPACE, which is itself a famous open problem. So every claimed
            exponential quantum speedup for a decision problem is either
            relative to an oracle, or conditional on a conjecture such as
            "factoring is classically hard".
          </p>
        </Prose>

        <Rail>
          <Figure
            id="evidence"
            label="What kind of statement is it?"
            caption="Filter the statements of this chapter by status. Six are theorems, three are theorems relative to an oracle, and six are conjectures. Note that NP ⊄ BQP appears twice: proved relative to a random oracle, believed without one."
          >
            <CcEvidence />
          </Figure>
        </Rail>
        </Split>

        <Split>
        <Worked
          title="Why BPP ≠ BQP is hard to prove"
          question="Show that a proof of BPP ≠ BQP would separate P from PSPACE."
          steps={[
            { do: 'Suppose P = PSPACE. Then BPP and BQP both lie between P and PSPACE.', why: 'P ⊆ BPP ⊆ BQP ⊆ PSPACE.' },
            { do: 'All four classes are then equal, so BPP = BQP.', why: 'Squeezed between two equal classes.' },
            { do: 'So BPP ≠ BQP implies P ≠ PSPACE.', why: 'The contrapositive.' },
          ]}
          answer={<p>A separation of BPP from BQP would settle P versus PSPACE, open since the 1970s. That is why the separations we have are relative to oracles.</p>}
        />

        <Rail>
          <Takeaway>
            Theorems: BPP ⊆ BQP ⊆ PP ⊆ PSPACE, factoring in BQP, PostBQP = PP.
            Oracle theorems: BQP ⊄ BPP, NP ⊄ BQP, BQP ⊄ PH (Raz and Tal 2018).
            Conjectures: P ≠ NP, BPP ≠ BQP, PH infinite, approximate sampling
            hardness.
          </Takeaway>

          <Trap
            claim="BQP ⊄ PH relative to an oracle means quantum computers can solve problems beyond the polynomial hierarchy."
            truth="It means that for black-box problems, no PH machine matches one quantum query. Without the oracle, BQP ⊆ PP ⊆ PSPACE still holds and whether BQP ⊆ PH is open."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A paper claims an exponential quantum speedup for a practical problem. What two questions does this chapter suggest asking first?"
          answer="Is the speedup proved relative to an oracle, or for an explicit input? And if explicit, which conjecture does it rest on, and how carefully was the best classical algorithm compared? The dequantisation results later in this course show the second question has sometimes had a surprising answer."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-recap') && (
      <Part
        id="part-recap"
        index={8}
        eyebrow="The chapter on one page"
        title="Every claim, and what it rests on"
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
            BQP sits between BPP and PP. Factoring is in it; NP-complete
            problems are believed not to be. Sampling gives the strongest
            evidence of quantum advantage, conditional on PH not collapsing and,
            for real devices, on two more conjectures.
          </Takeaway>

          <SelfCheck
            question="In one sentence: why can a classical computer simulate any quantum circuit, and why does that not make quantum computers pointless?"
            answer="The path sum computes any amplitude in polynomial memory, so BQP ⊆ PSPACE, but it takes time exponential in the number of Hadamards, and no polynomial-time classical simulation is known or expected."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below amplifies a noisy answer by majority vote, sums the paths of a random circuit and counts them against a statevector, and compares a random circuit's outputs with the Porter-Thomas law. The next lesson, <LessonLink id="hhl_algorithm" />, reads the fine print on one claimed exponential speedup, and the course capstone, the <Link to="/projects/hhl-linear-systems" className="lesson-link">HHL linear systems project</Link>, tests every condition it needs.</>}
        settled={[
          'Define P, NP, BPP, BQP, PP and PSPACE.',
          'Compute the exact error of a majority vote.',
          'Prove BQP ⊆ PSPACE with the path sum.',
          'Place factoring in BQP and in NP ∩ coNP.',
          'Follow the collapse argument for exact sampling.',
          'Tell a theorem from an oracle result and a conjecture.',
        ]}
        deferred={[
          {
            k: 'QMA and Hamiltonians',
            v: 'QMA is the quantum analogue of NP: a quantum certificate checked by a quantum verifier. Estimating the ground energy of a local Hamiltonian is QMA-complete (Kitaev, 1999), a hint that quantum computers will not solve every chemistry problem quickly.',
          },
          {
            k: 'Interactive proofs',
            v: 'A classical verifier can check a quantum computation by interacting with it (Mahadev, 2018), and MIP* = RE (2020) shows how much entangled provers can certify.',
          },
          {
            k: 'Dequantisation',
            v: <>Some claimed exponential speedups disappear when the classical algorithm gets the same input access. The <LessonLink id="dequantization" /> lesson covers them.</>,
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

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
import FactoringWall from './figures/FactoringWall.jsx'
import OrderReduction from './figures/OrderReduction.jsx'
import ModularOrbit from './figures/ModularOrbit.jsx'
import WorkCollapse from './figures/WorkCollapse.jsx'
import PeakSpacing from './figures/PeakSpacing.jsx'
import ShorCircuit from './figures/ShorCircuit.jsx'
import ContinuedFraction from './figures/ContinuedFraction.jsx'
import RepeatUntilSuccess from './figures/RepeatUntilSuccess.jsx'
import CostTable from './figures/CostTable.jsx'
import FourierRecap from './figures/FourierRecap.jsx'
import './chapters.css'

/**
 * Shor's algorithm, the first advanced chapter.
 *
 * This is the algorithm everybody has heard of and almost nobody can state.
 * The popular summary, "a quantum computer factors big numbers by trying every
 * possibility at once", is wrong twice in nine words, and a chapter that
 * corrects it at the end has already lost: the reader will have spent the
 * whole lesson fitting each new fact into a picture that cannot hold it.
 *
 * So the correction comes first and the argument is built to make it
 * unavoidable.
 *
 *  - 01 sets the problem, in numbers rather than adjectives. The classical
 *    cost and the quantum cost of the same key are printed side by side, and
 *    the gap between how they scale is the whole subject.
 *  - 02 is the part most accounts skip. Factoring is reduced to order finding
 *    by arithmetic that has nothing quantum in it, and the reduction is run on
 *    screen, including the two ways it fails. A reader who works this figure
 *    knows before any quantum mechanics appears that the quantum computer has
 *    exactly one job.
 *  - 03 is that job. a^x mod N is periodic, any single value of it is cheap,
 *    and the period can be astronomically large. The figure lets a reader hunt
 *    for the period by hand, which is the classical algorithm.
 *  - 04 removes the "tries everything at once" reading by taking it seriously.
 *    The register really does hold every exponent, and measuring it really does
 *    give one at random. The state left after the work register drops out is a
 *    comb with a random offset.
 *  - 05 is the payoff, and both charts come from the same simulated register:
 *    flat before the transform, peaked after it. The period was in the state
 *    the whole time and no measurement could see it until the transform moved
 *    it into the probabilities.
 *  - 06 assembles the circuit and says out loud that the famous part is the
 *    cheap part.
 *  - 07 and 08 are the honest ending. One run gives an integer, not a period,
 *    and a third of them are worth nothing. Continued fractions do the
 *    recovery and the failures are counted rather than hidden.
 *  - 09 is the resource estimate, with the two soft assumptions exposed as
 *    sliders, because a number quoted without them is not information.
 *  - 10 is the claims table.
 *
 * Every distribution in the chapter is the marginal of a real statevector run
 * by lib/quantum/shor.js: two registers, a controlled multiplication ladder,
 * and an inverse quantum Fourier transform. The lab at the foot of the last
 * page runs the same module, so the chapter and the lab cannot disagree.
 *
 * Voice: as the rest of the course. Short sentences, plain words, and no em
 * dashes anywhere a reader sees.
 */

/* The figure order, which is where figure numbers come from. Keep it in step
   with the JSX below. */
const FIGURES = [
  'wall', 'reduction', 'orbit', 'collapse', 'peaks',
  'circuit', 'fractions', 'trial', 'cost', 'claims',
]

const RECORD = [
  { k: 'Assumes', v: <>The two lessons before this one, <LessonLink id="qft" /> and <LessonLink id="phase_estimation" />, and the circuit basics they rest on.</> },
  { k: 'Figures', v: '10, all live, and every distribution is the marginal of a real two register simulation' },
  { k: 'Practice', v: 'Three worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

/* The closing recap, one row per part: what the part claimed and what that
   claim rests on. Plain strings, because the recap is read as sentences. */
const RECAP = [
  { part: 1, claim: 'The best known classical factoring method grows faster than any power of the key length. Shor grows roughly as its cube.', basis: 'The number field sieve heuristic against the gate count of part 09. Classical hardness is believed, not proved.' },
  { part: 2, claim: 'Factoring reduces to finding the order r of a random a modulo N.', basis: 'If r is even and a to the r/2 is not minus one, the gcd of a to the r/2 plus or minus 1 with N gives the factors.' },
  { part: 3, claim: 'The order is the period of f(x) = aˣ mod N, which is cheap at any point and may be nearly as large as N.', basis: 'aʳ = 1 mod N, so f(x + r) = f(x). Repeated squaring computes one value fast.' },
  { part: 4, claim: 'Evaluating f on every exponent at once gives nothing by itself. Dropping the work register leaves a comb r apart with an unknown offset.', basis: 'Every outcome is equally likely before the transform, so one measurement is one random exponent.' },
  { part: 5, claim: 'The inverse QFT turns the comb into peaks at multiples of 2ⁿ / r, whatever the offset.', basis: 'The QFT lesson\'s period result. A shift changes only phases, and a phase changes no probability.' },
  { part: 6, claim: 'The circuit is Hadamards, modular exponentiation, then the inverse QFT, and the arithmetic dominates the cost.', basis: 'The transform is about n squared gates, the reversible multiplier about n cubed.' },
  { part: 7, claim: 'One measured integer k gives r by continued fractions, checked exactly.', basis: 'k / 2ⁿ is close to s / r, and with 2ⁿ above N squared only one fraction with denominator below N is that close.' },
  { part: 8, claim: 'The algorithm is a repeat until success loop that never returns wrong factors.', basis: 'Quantum failures cost another shot, classical failures need a new base, and every factor is checked by multiplying.' },
  { part: 9, claim: 'Breaking 2048 bit RSA needs about twenty million physical qubits for several hours.', basis: 'About three logical qubits per bit, 0.3 n cubed Toffoli gates, and assumed error correction overhead and gate speed.' },
]

export default function ShorsChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('shors_algorithm', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="shors_algorithm"
        title="Shor's Algorithm"
        lede="Almost every secure connection in the world rests on one assumption: that nobody can factor a large number quickly. In 1994 Peter Shor showed that a quantum computer could, and the way he showed it is stranger than the headline suggests. The quantum computer never factors anything. It measures the period of a function, and the rest is arithmetic."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Say exactly which step of the algorithm needs a quantum computer, and why the others do not.</li>
            <li>Run the reduction from factoring to order finding by hand, including the two ways it fails.</li>
            <li>Explain why holding every exponent at once is worth nothing without interference.</li>
            <li>Say what state the register is in after the work register drops out, and why its offset is irrelevant.</li>
            <li>Read the measured integer, recover the period from it with continued fractions, and check the answer.</li>
            <li>Say why the algorithm is a repeat until success loop, and what each kind of failure costs.</li>
            <li>Explain why the Fourier transform is the cheap part of the circuit.</li>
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
        title="What factoring is worth"
        lede="Multiplying two large primes is easy. Undoing it is not, as far as anyone knows, and the entire public key infrastructure is built on that asymmetry."
      >
        <Split>
        <Prose>
          <p>
            Take two prime numbers of about six hundred digits each and multiply
            them. The multiplication takes a computer no time at all. Publishing
            the product is safe, because recovering the two primes from it is a
            problem nobody knows how to solve quickly.
          </p>
          <p>
            That is RSA in one paragraph. Your public key is the product. Your
            private key is the pair of primes. Anyone who can factor the product
            can read your traffic and sign messages as you.
          </p>
          <p>
            The best known classical method is the general number field sieve.
            Its cost is not a polynomial in the number of digits. It grows
            faster than any power of the key length, which is why key sizes went
            from 512 bits to 1024 to 2048 rather than growing smoothly: each
            step multiplies the attacker's work by an enormous factor for a
            small increase in yours.
          </p>
          <p>
            Shor's algorithm has a cost that is a polynomial in the number of
            digits. Roughly the cube of it. Doubling the key size multiplies the
            quantum work by about eight, and multiplies the classical work by
            millions.
          </p>
          <p>
            Two things are worth saying before the gap gets admired. Nobody has
            proved that factoring is hard for classical computers, so the
            comparison is with the best method known and not with the best
            method possible. And no machine capable of running the right hand
            row exists, or is close to existing. Part 09 counts exactly how far
            away it is.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="wall"
            label="The same key, two ways"
            caption="Pick a key size. The first row is the number field sieve heuristic, on a machine doing a million million operations a second. The second is Shor's algorithm on hardware nobody has built. Watch the two ratios underneath as you double the key: the classical work multiplies by millions, the quantum work by about eight."
          >
            <FactoringWall />
          </Figure>

          <RealWorld title="Harvest now, decrypt later">
            <p>
              Encrypted traffic can be recorded today and stored. If a machine
              capable of running this algorithm is built in twenty years, every
              recorded session that used RSA or elliptic curve key exchange can be
              opened then. Anything that has to stay secret for decades, such as
              medical records, state communications and long-lived signing keys,
              is already exposed. That is why the United States standards body
              finished selecting post-quantum replacements in 2024, long before
              any device could threaten the current ones.
            </p>
          </RealWorld>
        </Rail>
        </Split>

        <Row>
        <Takeaway>
          Factoring is believed to be hard classically and is provably easy for
          a quantum computer that can be built in principle. The speedup is a
          claim about scaling, not about any machine that exists today.
        </Takeaway>

        <Trap
          claim="Shor's algorithm has broken RSA."
          truth="It has broken the assumption RSA rests on, on paper. The largest number factored by an honest run of the algorithm is in the tens, and several published records used circuits simplified with knowledge of the answer. The threat is real and it is in the future tense."
        />
        </Row>

        <SelfCheck
          question="If a classical factoring method were discovered that ran in time proportional to the cube of the key length, what would happen to the case for Shor's algorithm?"
          answer="It would collapse. The algorithm's value is entirely relative to the best classical method, and a classical cubic method would match it. This is not idle: the hardness of factoring is an assumption, not a theorem, which is why the honest statement is a superpolynomial speedup over the number field sieve rather than over all possible classical algorithms."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-reduction') && (
      <Part
        id="part-reduction"
        index={2}
        eyebrow="The reduction"
        title="Factoring, without a quantum computer"
        lede="Most of Shor's algorithm is arithmetic that was known in the eighteenth century. It reduces factoring to one hard question, and only that question needs new hardware."
      >
        <Split>
        <Prose>
          <p>
            Start with the number to factor, called <MathText raw value="N" />.
            Pick any number <MathText raw value="a" /> below it at random.
          </p>
          <p>
            First check whether <MathText raw value="a" /> happens to share a
            factor with <MathText raw value="N" />. That check is the greatest
            common divisor, computed by Euclid's algorithm, and it is instant.
            If it comes back as anything other than 1, you have found a factor
            by luck and you are finished. For the numbers RSA uses this never
            happens, because the factors are enormous and a random guess almost
            never hits a multiple of one.
          </p>
          <p>
            So assume <MathText raw value="a" /> and <MathText raw value="N" /> share
            nothing. Now define the <b>order</b> of <MathText raw value="a" />:
            the smallest whole number <MathText raw value="r" /> with
          </p>
          <MathText value="a^{r} \equiv 1 \pmod{N}" display />
          <p>
            The notation means that dividing <MathText raw value="a^r" /> by <MathText raw value="N" /> leaves
            remainder 1. Such an <MathText raw value="r" /> always exists when the
            two numbers share no factor.
          </p>
          <p>
            Suppose you know <MathText raw value="r" />, and suppose it is even.
            Then <MathText raw value="a^{r/2}" /> is a whole number whose square
            leaves remainder 1, which is the same as saying
          </p>
          <MathText value="\left(a^{r/2} - 1\right)\left(a^{r/2} + 1\right) \equiv 0 \pmod{N}" display />
          <p>
            So <MathText raw value="N" /> divides that product. If <MathText raw value="N" /> divides
            neither bracket on its own, then its factors have been split between
            the two brackets, and the greatest common divisor of each bracket
            with <MathText raw value="N" /> pulls them out.
          </p>
          <p>
            That is the whole reduction. It fails in exactly two ways, and both
            are common. If <MathText raw value="r" /> is odd there is no{' '}
            <MathText raw value="a^{r/2}" /> to use. If <MathText raw value="a^{r/2}" /> is
            congruent to minus one then the second bracket is a multiple of{' '}
            <MathText raw value="N" /> and both divisors are trivial.
          </p>
          <p>
            Either way you pick a different <MathText raw value="a" /> and
            start again. For a number with two prime factors, at least half of
            all choices work.
          </p>
          <p>
            Notice what is left. Every line above is arithmetic on integers.
            Only one line is expensive: finding the order.
          </p>
        </Prose>

        <Figure
          id="reduction"
          label="The reduction, run line by line"
          caption="Pick a number and a base. Each row is one line of the argument, and a row that fails stops the chain and names the reason. Try a = 14 with N = 15, and a = 4 with N = 21, which are the two failures. The census underneath counts how many bases work."
        >
          <OrderReduction />
        </Figure>
        </Split>

        <Worked
          title="Factoring 15 with a = 7, by hand"
          question={<p>No quantum computer. The order is given.</p>}
          steps={[
            { do: 'gcd(7, 15) = 1.', why: 'The lucky shortcut is closed, so the order is needed.' },
            { do: 'Powers of 7 mod 15: 7, 4, 13, 1. So r = 4.', why: 'The order is the first exponent that returns to 1. This is the only line that needs a quantum computer at scale.' },
            { do: 'r = 4 is even, so r/2 = 2.', why: 'An odd order would stop the chain here.' },
            { do: '7 squared is 49, and 49 mod 15 is 4.', why: 'This is a to the r/2. It is not 14, which would be minus one mod 15, so the chain continues.' },
            { do: 'gcd(3, 15) = 3 and gcd(5, 15) = 5.', why: 'The two brackets are 4 minus 1 and 4 plus 1. Each gcd pulls out one factor.' },
          ]}
          answer={<p>15 = 3 times 5. Every step was integer arithmetic, and the only hard one was step 2.</p>}
        />

        <Row>
        <Takeaway>
          Shor's algorithm is a classical factoring algorithm with one
          expensive subroutine. The subroutine is order finding, and that is the
          only place a quantum computer appears.
        </Takeaway>

        <Trap
          claim="The quantum computer factors the number."
          truth="It returns an integer from which the order can usually be recovered. The reduction above, and the gcd that finishes the job, run on an ordinary computer and would still be needed if factoring were done by magic."
        />
        </Row>

        <SelfCheck
          question="Why does the algorithm check gcd(a, N) before doing anything quantum?"
          answer="Because if it is not 1 the answer is already there, at the cost of one Euclid run. It is a formality for RSA sized numbers, where a random guess essentially never shares a factor with N, but skipping it would mean running an expensive subroutine to learn something free. It also matters for the small numbers in this chapter, where the shortcut fires often."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-period') && (
      <Part
        id="part-period"
        index={3}
        eyebrow="The hard part"
        title="One periodic function"
        lede="Order finding is period finding. The function repeats, any single value of it is cheap, and the repeat length can be astronomically large."
      >
        <Split>
        <Prose>
          <p>
            Fix <MathText raw value="a" /> and <MathText raw value="N" />, and
            look at the function
          </p>
          <MathText value="f(x) \;=\; a^{x} \bmod N" display />
          <p>
            It takes a whole number in and gives a remainder out. Because{' '}
            <MathText raw value="a^r" /> is 1, multiplying by{' '}
            <MathText raw value="a^r" /> changes nothing, so
          </p>
          <MathText value="f(x + r) \;=\; f(x) \quad \text{for every } x" display />
          <p>
            The function is periodic and its period is the order. Finding the
            period and finding the order are the same task.
          </p>
          <p>
            Two facts about this function pull in opposite directions, and
            holding both at once is the point of this part.
          </p>
          <p>
            The first is that computing <MathText raw value="f" /> at any single
            point is cheap. You never multiply <MathText raw value="a" /> by
            itself <MathText raw value="x" /> times. You square repeatedly, which
            gets you <MathText raw value="a^x" /> in about as many
            multiplications as <MathText raw value="x" /> has binary digits. A
            thousand digit exponent costs a few thousand multiplications.
          </p>
          <p>
            The second is that <MathText raw value="r" /> itself can be nearly as
            large as <MathText raw value="N" />. For a 2048 bit modulus that is a
            number with six hundred digits. Walking the sequence until it comes
            back to 1 is not slow, it is impossible: there are more steps than
            there are atoms in the observable universe.
          </p>
          <p>
            So the classical difficulty is not in evaluating the function. It is
            that the period is a global property, and every classical method for
            finding it looks at one value at a time.
          </p>
        </Prose>

        <Figure
          id="orbit"
          label="The sequence, and hunting its period by hand"
          caption="The values of aˣ mod N, laid out in rows. Drag the row length. When it matches the period every column holds one repeated value and the block is made of identical rows. When it does not, the pattern shears. A classical period finder tries lengths one at a time, and for a real modulus there are far too many to try."
        >
          <ModularOrbit />
        </Figure>
        </Split>

        <Row>
        <Takeaway>
          The function is periodic, cheap at any single point, and its period
          can be as large as the number being factored. The period is a
          property of the whole sequence, which is what a classical search
          cannot reach.
        </Takeaway>

        <Trap
          claim="Finding the period is hard because modular exponentiation is hard."
          truth="Modular exponentiation is easy, by repeated squaring. What is hard is that the period may be exponentially large in the number of digits, so a search that inspects values one at a time never finishes."
        />
        </Row>

        <SelfCheck
          question="A friend proposes finding r by computing f(1), f(2), f(3) and so on until a value repeats. What is wrong with the plan?"
          answer="Nothing, except the time. Each step is cheap and the plan is correct, but it takes about r steps, and r can have hundreds of digits. The birthday style improvement of storing values and looking for a collision reduces it to about the square root of r, which for a six hundred digit r is still hopeless. Both are exponential in the number of digits."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-superposition') && (
      <Part
        id="part-superposition"
        index={4}
        eyebrow="The register"
        title="Every exponent at once, and why that alone is worthless"
        lede="The quantum computer really does evaluate the function on every input at the same time. Taking that seriously is the fastest way to see that it is not where the speedup comes from."
      >
        <Split>
        <Prose>
          <p>
            Use two registers. The counting register holds{' '}
            <MathText raw value="n" /> qubits and will hold the exponent. The
            work register holds enough qubits to store a remainder modulo{' '}
            <MathText raw value="N" />.
          </p>
          <p>
            Put a Hadamard on every counting qubit. The counting register is now
            an equal superposition of every whole number from 0 to{' '}
            <MathText raw value="2^n - 1" />, and the work register holds 1.
          </p>
          <MathText value="\frac{1}{\sqrt{2^{n}}} \sum_{x} |x\rangle\,|1\rangle" display />
          <p>
            Now apply the circuit that multiplies the work register by{' '}
            <MathText raw value="a^x" /> modulo <MathText raw value="N" />,
            controlled on the counting register. The result is one line, and it
            is the line every popular account stops at:
          </p>
          <MathText value="\frac{1}{\sqrt{2^{n}}} \sum_{x} |x\rangle\,|a^{x} \bmod N\rangle" display />
          <p>
            The function has been evaluated at every input at once. Now measure
            the counting register and see what that was worth.
          </p>
          <p>
            You get one exponent, chosen uniformly at random, and the matching
            value of the function. That is exactly what you would have got by
            picking a random <MathText raw value="x" /> on a laptop and computing{' '}
            <MathText raw value="f(x)" />. The superposition bought nothing,
            because every outcome had the same probability.
          </p>
          <p>
            Measure the <b>work</b> register instead. It returns some remainder{' '}
            <MathText raw value="y" />, at random. The counting register is left
            holding an equal superposition of exactly those exponents with{' '}
            <MathText raw value="f(x) = y" />, and those exponents are spaced{' '}
            <MathText raw value="r" /> apart:
          </p>
          <MathText value="|x_0\rangle + |x_0 + r\rangle + |x_0 + 2r\rangle + \cdots" display />
          <p>
            The period is now written into the state as a spacing. The offset{' '}
            <MathText raw value="x_0" /> is whatever it happens to be, and it is
            unknown. Measuring this register would return one tooth of the comb,
            which is a random number and says nothing about the spacing.
          </p>
          <p>
            This is the honest position after the expensive part of the
            circuit. The information wanted is in the state, and no measurement
            of the state can reach it. Part 05 is the step that fixes that.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="collapse"
            label="What one measurement of the work register leaves"
            caption="Every exponent from 0 to 31 is present at the start. Measure the work register and only the exponents mapping to that one remainder survive, spaced r apart. Measure again: the spacing is the same and the offset has moved. The offset is random, and no run ever learns it."
          >
            <WorkCollapse />
          </Figure>

          <RealWorld title="Why the work register can be ignored afterwards">
            <p>
              A real implementation does not measure the work register. It leaves
              it entangled and never touches it again. That gives the counting
              register exactly the same statistics as measuring would, because a
              register that is never used again cannot influence anything, and
              treating it as though it had been measured is the standard way to
              reason about it. The measurement is drawn in the figure only because
              it makes the comb visible.
            </p>
          </RealWorld>
        </Rail>
        </Split>

        <Row>
        <Takeaway>
          A superposition over every input is not a speedup. Measuring it gives
          one random input, which is free classically. The period is in the
          state as a spacing with an unknown offset, and no direct measurement
          can see it.
        </Takeaway>

        <Trap
          claim="Quantum computers are fast because they try every possibility at once."
          truth="They do hold every possibility at once, and reading one out gives a uniformly random answer. Speed comes from arranging for the wrong answers to cancel before anything is read. Superposition without interference is an expensive random number generator."
        />
        </Row>

        <SelfCheck
          question="After the work register is measured, the counting register holds a comb starting at some unknown x0. Why can x0 not simply be worked out from the measured remainder y?"
          answer="It could be, if you knew the discrete logarithm of y to base a, which is the problem of finding x0 from y. That problem is at least as hard as the one being solved, so it is no shortcut. The reason the algorithm works is that it never needs x0 at all, which is what part 05 shows."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-transform') && (
      <Part
        id="part-transform"
        index={5}
        eyebrow="The payoff"
        title="A spacing becomes a position"
        lede="The quantum Fourier transform turns a comb of unknown offset into a set of peaks whose positions depend only on the spacing. This is the entire speedup, and it is one step."
      >
        <Split>
        <Prose>
          <p>
            <LessonLink id="qft" /> built the transform and{' '}
            <LessonLink id="phase_estimation" /> used it to read a phase. Here it does the one thing it is uniquely good
            at.
          </p>
          <p>
            Apply the inverse transform to the counting register. A comb with
            teeth <MathText raw value="r" /> apart becomes a state concentrated
            on the multiples of <MathText raw value="2^n / r" />:
          </p>
          <MathText value="\text{teeth every } r \;\longrightarrow\; \text{peaks every } 2^{n}/r" display />
          <p>
            Two things about that are worth separating, because they are usually
            run together.
          </p>
          <p>
            The first is that the period has moved from the state into the
            probabilities. Before the transform the counting register gives a
            uniform distribution. Not approximately uniform: exactly uniform, at
            every setting, which the figure shows by drawing it. After the
            transform the probability piles up on a handful of outcomes. One
            measurement now lands on a peak.
          </p>
          <p>
            The second is that the unknown offset does not matter. Shifting the
            comb multiplies each transformed amplitude by a phase, and a phase
            has no effect on probability. So every run produces the same peak
            positions, whatever remainder came back from the work register. That
            is the fact the whole algorithm depends on, and it is the reason
            part 04 could afford to leave the offset unknown.
          </p>
          <p>
            When <MathText raw value="r" /> divides <MathText raw value="2^n" /> exactly
            the peaks are single spikes. In general it does not, and each peak
            spreads over a few neighbouring outcomes. The measurement then lands
            near a multiple of <MathText raw value="2^n/r" /> rather than on one.
            Near is enough, and part 07 is the machinery that makes it enough.
          </p>
          <p>
            One number is worth holding on to. The transform costs about{' '}
            <MathText raw value="n^2" /> gates. That is the cheap part of this
            circuit.
          </p>
        </Prose>

        <Figure
          id="peaks"
          label="The counting register, before and after the transform"
          caption="Both charts are the marginal of the same simulated two register state. Before the transform every outcome is equally likely, at every setting. After it the probability sits on multiples of 2ⁿ over r. Nothing was measured more often and nothing was searched. The change is one layer of Fourier gates."
        >
          <PeakSpacing />
        </Figure>
        </Split>

        <Worked
          title="Where the peaks are for N = 15, a = 7, n = 8"
          question={<p>The order is 4 and the register holds 256 outcomes.</p>}
          steps={[
            { do: 'r = 4, and 2⁸ = 256.', why: 'The comb has teeth 4 apart across 256 exponents.' },
            { do: '256 divided by 4 is 64.', why: 'The peak spacing is 2ⁿ over r, and here it is a whole number, so the peaks are exact.' },
            { do: 'The peaks sit at 0, 64, 128 and 192.', why: 'There are r of them, evenly spread across the register.' },
            { do: 'Each carries probability 1/4.', why: 'The r peaks share all the probability equally, so more counting qubits do not make a peak taller.' },
          ]}
          answer={<p>One measurement returns one of 0, 64, 128 or 192, each a quarter of the time. Three of those four carry the period. The outcome 0 does not, and it is just as likely as the others.</p>}
        />

        <Row>
        <Takeaway>
          The transform converts a spacing into a position and destroys the
          dependence on the offset. Before it the register is exactly uniform.
          After it one measurement is informative.
        </Takeaway>

        <Trap
          claim="More counting qubits give a taller peak and so a better answer."
          truth="The r peaks always share the probability equally, so height does not change. What changes is that the peaks get narrower relative to the register, which is what makes the fraction recoverable. That is a claim about resolution, not about certainty."
        />
        </Row>

        <SelfCheck
          question="Two runs measure the work register and get different remainders. Why do both runs produce peaks in the same places?"
          answer="Because a different remainder only shifts where the comb starts, and shifting the input to a Fourier transform multiplies the output amplitudes by phases. Probability is the squared magnitude of an amplitude, and a phase does not change a magnitude. So the peak positions depend on the spacing alone, which is the quantity being measured."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-circuit') && (
      <Part
        id="part-circuit"
        index={6}
        eyebrow="The circuit"
        title="Four stages, and the famous one is the cheap one"
        lede="Written out as a circuit the algorithm is short. Almost all of its cost is in the block that does ordinary arithmetic."
      >
        <Split>
        <Prose>
          <p>
            The circuit has four stages, and each leaves the register in a state
            already named in this chapter.
          </p>
          <p>
            <b>Hadamards</b> on the counting register make the even
            superposition over exponents.
          </p>
          <p>
            <b>Modular exponentiation</b> writes{' '}
            <MathText raw value="a^x \bmod N" /> into the work register. It is
            built as a ladder: counting qubit <MathText raw value="j" /> controls
            multiplication by <MathText raw value="a^{2^j}" />, which is a number
            that can be computed classically in advance. Running all{' '}
            <MathText raw value="n" /> rungs gives{' '}
            <MathText raw value="a^x" /> on the branch where the counting
            register holds <MathText raw value="x" />, at a cost of{' '}
            <MathText raw value="n" /> multiplications rather than{' '}
            <MathText raw value="2^n" />.
          </p>
          <p>
            <b>The work register drops out</b>, either measured or simply
            abandoned, leaving the comb.
          </p>
          <p>
            <b>The inverse quantum Fourier transform</b> turns the comb into
            peaks, and the counting register is measured.
          </p>
        </Prose>

        <Figure
          id="circuit"
          label="The circuit, stage by stage"
          caption="The registers are drawn as two buses rather than as individual wires, because a real run has thousands of them. Step through the four stages. The name of the state after each one is the vocabulary the rest of the chapter uses."
        >
          <ShorCircuit />
        </Figure>
        </Split>

        <Split lean>
        <Prose>
          <p>
            Now count the cost. The transform is about{' '}
            <MathText raw value="n^2" /> gates. The arithmetic is about{' '}
            <MathText raw value="n^3" />, and the constant in front of it is
            large, because a reversible modular multiplier is built from adders
            and adders are built from Toffoli gates. In any serious resource
            estimate more than ninety nine percent of the circuit is the
            multiplication.
          </p>
          <p>
            This is worth saying plainly because the usual telling gets the
            emphasis backwards. The Fourier transform is the beautiful step and
            the arithmetic is the expensive one.
          </p>
          <p>
            There is a second way to read the same circuit. Let{' '}
            <MathText raw value="U" /> be the operation that multiplies the
            work register by <MathText raw value="a" /> modulo{' '}
            <MathText raw value="N" />. Its eigenvalues, in the sense{' '}
            <LessonLink id="phase_estimation" /> defined, are{' '}
            <MathText raw value="e^{2\pi i s/r}" /> for whole numbers{' '}
            <MathText raw value="s" />: phases with the period in the
            denominator.
          </p>
          <p>
            So this circuit is exactly phase estimation applied to{' '}
            <MathText raw value="U" />, and the peak positions are the phase
            estimation output. Same circuit, two descriptions. The second
            explains why the counting register reports a fraction{' '}
            <MathText raw value="s/r" />.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            Hadamards, modular exponentiation, then an inverse Fourier transform.
            The transform costs about n squared gates and the arithmetic costs
            about n cubed, so the algorithm is mostly a reversible multiplier.
          </Takeaway>

          <Trap
            claim="Shor's algorithm is a Fourier transform."
            truth="The Fourier transform is the step that makes it work and a small fraction of what it costs. Building a reversible modular multiplier that runs on a superposition, without leaving garbage entangled to the answer, is the engineering problem."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Why can the numbers a, a squared, a to the fourth and so on be computed classically before the circuit runs?"
          answer="Because they do not depend on x. The ladder needs the constant a to the 2ʲ mod N for each wire, and each is one classical squaring of the previous one. The quantum circuit only has to multiply by a known constant, conditioned on a qubit. Computing aˣ for a superposition of x is what the ladder achieves, and it never needs a quantum exponentiation."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-reading') && (
      <Part
        id="part-reading"
        index={7}
        eyebrow="The read out"
        title="From one integer to the period"
        lede="The measurement gives a number near a multiple of 2ⁿ over r. Turning that into r is a piece of classical number theory, and it is exact even though the measurement was not."
      >
        <Split>
        <Prose>
          <p>
            The register reports an integer <MathText raw value="k" />. What is
            known about it is only this:
          </p>
          <MathText value="\frac{k}{2^{n}} \;\approx\; \frac{s}{r}" display />
          <p>
            for some whole number <MathText raw value="s" /> that nobody knows,
            with <MathText raw value="r" /> the period being hunted. One equation,
            two unknowns, and an approximation rather than an equality.
          </p>
          <p>
            The extra piece of information that makes it solvable is that{' '}
            <MathText raw value="r" /> is smaller than <MathText raw value="N" />.
            Among all fractions with denominator below{' '}
            <MathText raw value="N" />, only one is close enough to{' '}
            <MathText raw value="k/2^n" />, provided the register is long enough.
            Continued fractions are the standard tool for finding the fraction
            with the smallest denominator near a given number, so run the
            expansion of <MathText raw value="k/2^n" /> and read the
            denominators off it.
          </p>
          <p>
            Each denominator is a candidate for <MathText raw value="r" />, and
            each is checked in one line: compute{' '}
            <MathText raw value="a^{q} \bmod N" /> and see whether it is 1. That
            check is exact. The quantum step was approximate and probabilistic,
            and the answer coming out of the classical step is either right or
            rejected. Nothing is ever accepted on trust.
          </p>
          <p>
            This is where the register length is decided. Choosing{' '}
            <MathText raw value="n" /> so that <MathText raw value="2^n" /> is
            above <MathText raw value="N^2" /> guarantees that no two fractions
            with denominators below <MathText raw value="N" /> lie within half a
            register step of each other, so the expansion cannot return the
            wrong one.
          </p>
          <p>
            That is the reason the counting register is about twice as long as
            the number. It is a fact about fractions rather than about quantum
            mechanics.
          </p>
          <p>
            The step fails sometimes, and the failures are ordinary. The outcome{' '}
            <MathText raw value="k = 0" /> is legal, as likely as any peak, and
            carries no fraction at all. An outcome whose unknown{' '}
            <MathText raw value="s" /> shares a factor with{' '}
            <MathText raw value="r" /> returns a divisor of the period rather
            than the period, which fails the check. Both cost one more shot.
          </p>
        </Prose>

        <Figure
          id="fractions"
          label="Continued fractions, applied to a real outcome"
          caption="Pick an outcome the register actually produces, or drag to any outcome at all. Each row is a convergent, and the test in the last column is the same test the algorithm runs. Try k = 0, which is a legal measurement with real probability and no information in it."
        >
          <ContinuedFraction />
        </Figure>
        </Split>

        <Worked
          title="Recovering the period from k = 85, with N = 21 and a = 2"
          question={<p>The register has 9 counting qubits, so the outcomes run from 0 to 511.</p>}
          steps={[
            { do: 'The measured fraction is 85 over 512, which is 0.16602.', why: 'This is all the run reports. The true value it is near is s over r.' },
            { do: 'Expand it as a continued fraction. The convergents are 0/1 and 1/6.', why: 'Continued fractions give the best approximations with small denominators, in order.' },
            { do: 'Test q = 1: 2 to the power 1 mod 21 is 2, not 1. Reject.', why: 'Each candidate is checked exactly. A wrong candidate costs one modular exponentiation.' },
            { do: 'Test q = 6: 2 to the power 6 is 64, and 64 mod 21 is 1. Accept.', why: 'So r = 6. The check is certain, which is what makes an approximate measurement usable.' },
          ]}
          answer={<p>r = 6, which is even, and 2 cubed is 8, which is not 20. So gcd(7, 21) = 7 and gcd(9, 21) = 3, and 21 = 3 times 7.</p>}
        />

        <Row>
        <Takeaway>
          The measurement gives a fraction near s over r. Continued fractions
          recover the denominator, and one modular exponentiation checks it
          exactly. The register is made twice as long as the number so that only
          one candidate can be close enough.
        </Takeaway>

        <Trap
          claim="The quantum computer outputs the period."
          truth="It outputs one integer. Everything that turns that integer into a period, and the check that decides whether to believe it, is classical arithmetic performed after the run."
        />
        </Row>

        <SelfCheck
          question="Why is it safe to accept a candidate q as soon as a to the q mod N equals 1?"
          answer="Because that congruence is the definition of a being an exponent that returns to 1, and it is verified exactly rather than estimated. The only subtlety is that q could be a multiple of the true order rather than the order itself. That is harmless: any such q is even or odd exactly as the reduction requires, and the final factors are checked by multiplying them together."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-luck') && (
      <Part
        id="part-luck"
        index={8}
        eyebrow="The honest ending"
        title="One run is not enough, and that is fine"
        lede="A single run of the circuit fails a good fraction of the time, in several distinct ways. The algorithm is a loop, and each attempt is cheap."
      >
        <Split>
        <Prose>
          <p>
            Textbook pseudocode ends with the factors. Real runs end with an
            integer, and there are four things that integer can turn out to be
            worth.
          </p>
          <p>
            It can carry the period, and the period can factor{' '}
            <MathText raw value="N" />. That is a success.
          </p>
          <p>
            It can carry no usable fraction. The outcome{' '}
            <MathText raw value="k = 0" /> is the clearest case, and outcomes
            whose <MathText raw value="s" /> shares a factor with{' '}
            <MathText raw value="r" /> are the common one. This is the quantum
            part failing, and it costs one more run of the circuit.
          </p>
          <p>
            The period can come back correct and odd, in which case the
            reduction has nothing to work with. Or{' '}
            <MathText raw value="a^{r/2}" /> can be minus one, in which case both
            greatest common divisors are trivial. These two are the classical
            part failing, and no amount of extra quantum runs helps: the base
            itself is the problem, so the fix is to pick a different one.
          </p>
          <p>
            Telling those two kinds of failure apart matters, because they have
            different remedies. Run the circuit again for the first. Pick a new
            base for the second.
          </p>
          <p>
            None of this makes the algorithm unreliable, because the runs are
            independent and every candidate answer is checked exactly. At a
            success rate of about one third, ten runs give better than ninety
            eight percent. The loop terminates quickly and it never returns a
            wrong answer, because a proposed factor is confirmed by
            multiplication before it is believed.
          </p>
        </Prose>

        <Figure
          id="trial"
          label="A batch of shots, sorted by what happened"
          caption="Shots drawn from the real distribution, tallied by outcome. The exact rate beside the bars is summed over every outcome rather than sampled, so the two should agree. Pick a base whose order is odd and every shot fails at the classical step, which is the case that more shots cannot fix."
        >
          <RepeatUntilSuccess />
        </Figure>
        </Split>

        <Row>
        <Takeaway>
          The algorithm is a repeat until success loop with two different
          failure modes and two different remedies. It never returns a wrong
          answer, because every candidate factor is checked by multiplication.
        </Takeaway>

        <Trap
          claim="A probabilistic algorithm might give the wrong factors."
          truth="It might give none. It cannot give wrong ones, because the last step multiplies the candidates and compares with N. This is the usual shape for randomized algorithms: uncertain about how long they take, certain about what they output."
        />
        </Row>

        <SelfCheck
          question="A run returns k = 0. What should the implementation do, and what would be wrong with treating it as an error?"
          answer="Run the circuit again. Zero is a legal outcome with about the same probability as any peak, and it carries no fraction, so there is nothing to recover. Treating it as an error would suggest something went wrong with the hardware, which invites debugging a machine that behaved correctly."
        />
      </Part>
      )}

      {/* 09 */}
      {show('part-cost') && (
      <Part
        id="part-cost"
        index={9}
        eyebrow="The bill"
        title="What a machine that could run this looks like"
        lede="The algorithm is polynomial and the hardware is not built. Both halves of that sentence deserve numbers."
      >
        <Split>
        <Prose>
          <p>
            Count logical qubits first. A working estimate is about three per
            bit of the modulus: one register for the number, one for the running
            product, and a little more for the arithmetic. For a 2048 bit key
            that is roughly six thousand logical qubits.
          </p>
          <p>
            Count gates next. The dominant cost is the reversible modular
            exponentiation, and a good construction needs about{' '}
            <MathText raw value="0.3\,n^3" /> Toffoli gates. For 2048 bits that is
            a few billion.
          </p>
          <p>
            Now convert to hardware, which is where the estimate stops being
            arithmetic and starts being assumption. A logical qubit is not a
            physical qubit. It is an error corrected block, and{' '}
            <LessonLink id="quantum_error_correction" />, in a later course, puts
            the price at roughly a thousand physical qubits per logical one at
            realistic error rates.
          </p>
          <p>
            That is before adding the factories that produce the special states
            a Toffoli gate consumes. Including those, a few
            thousand physical qubits per logical qubit is the usual working
            figure.
          </p>
          <p>
            Multiplying through gives about twenty million physical qubits
            running for something like eight hours. That is the widely quoted
            2019 estimate, and the numbers behind it are the two sliders in the
            figure.
          </p>
          <p>
            Drag either one and the answer moves by an order of magnitude. This
            is not a defect in the estimate, it is what a resource estimate is:
            the algorithm is fixed and the machine is a set of assumptions about
            error rates, cycle times and code choices. Two papers quoting
            different numbers for the same algorithm are usually assuming
            different machines.
          </p>
          <p>
            Against that, the largest devices built to date have on the order of
            a thousand physical qubits, with error rates that do not yet support
            error correction at scale. The gap is about four orders of magnitude
            in qubit count, and it has to close in every dimension at once.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="cost"
            label="Resource estimates, with the assumptions exposed"
            caption="The table is computed from the standard formulas. The sliders are the two soft numbers underneath every published estimate: how many physical qubits make one logical qubit, and how fast Toffoli gates can be executed. Move either and the whole table moves."
          >
            <CostTable />
          </Figure>

          <RealWorld title="Why post-quantum cryptography is already deployed">
            <p>
              The standards were finalised in 2024 and the algorithms are in
              browsers and messaging apps now, well before any machine can run
              Shor's on a real key. The reason is the recording problem: traffic
              captured today can be decrypted whenever the machine arrives, so
              protecting anything with a long secrecy requirement has to happen in
              advance. The replacements rest on different mathematics, chiefly
              problems about lattices, for which no efficient quantum algorithm is
              known.
            </p>
          </RealWorld>
        </Rail>
        </Split>

        <Row>
        <Takeaway>
          About three logical qubits per bit and about 0.3 n cubed Toffoli
          gates, which for 2048 bit RSA is roughly twenty million physical
          qubits for several hours. Every such number is only meaningful next to
          the error rate and cycle time it assumed.
        </Takeaway>

        <Trap
          claim="Someone factored a large number with Shor's algorithm on real hardware."
          truth="Published demonstrations run 15, 21 and a few similar numbers, and several of them use circuits that were simplified using knowledge of the answer. Reports of large numbers factored on quantum hardware generally use a different method, usually an annealing or optimisation heuristic with no proven speedup."
        />
        </Row>

        <SelfCheck
          question="Error correction costs a factor of a few thousand in qubits. Why not run the algorithm without it?"
          answer="Because the circuit is billions of gates deep. At any physical error rate a real device has, the state is destroyed within a tiny fraction of that depth, so the output is noise. The algorithm needs the answer to survive to the end of the run, which is exactly what error correction buys and exactly why it dominates the cost."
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
          id="claims"
          label="Nine claims, and what each rests on"
          caption="One row per part. The first line is the claim. The second line is the reason it holds: an identity, a count or a check you can run in that part's figure."
        >
          <FourierRecap rows={RECAP} />
        </Figure>

        <Rail>
          <Takeaway>
            Reduce factoring to order finding, classically. Build a superposition
            over exponents and evaluate aˣ mod N on it. Let the work register go,
            leaving a comb of spacing r. Transform, so the spacing becomes peak
            positions that do not depend on the unknown offset. Measure once,
            recover r by continued fractions, check it exactly, and finish with a
            gcd.
          </Takeaway>

          <SelfCheck
            question="One sentence: what does the quantum computer contribute to factoring?"
            answer="It measures the period of aˣ mod N, by turning that period into the positions of the peaks in a probability distribution, which is something no classical method is known to do efficiently. Every other step of the algorithm, including the factoring itself, is classical arithmetic."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede="This chapter is where the Fourier thread has been heading. It is the clearest case of a quantum algorithm with a proven exponential advantage over the best known classical method, and it is also the clearest case of an algorithm that needs hardware nobody has built."
        settled={[
          'Name the one step of the algorithm that needs a quantum computer, and say what the others do.',
          'Run the reduction from factoring to order finding, including both ways it fails.',
          'Explain why a superposition over every input is worth nothing without interference.',
          'Say what the counting register holds after the work register drops out, and why the offset is irrelevant.',
          'Recover a period from a measured integer with continued fractions, and check it exactly.',
          'Say why the algorithm is a repeat until success loop, and which failures more shots cannot fix.',
          'Say where the cost of the circuit really sits, and what a machine that could run it would look like.',
        ]}
        deferred={[
          {
            k: 'Building the multiplier',
            v: 'The reversible modular arithmetic that is over ninety nine percent of the circuit. It is adders, controlled adders and uncomputation, and it is where every serious resource estimate spends its effort.',
          },
          {
            k: 'Discrete logarithms',
            v: 'The same machinery, one register wider, breaks Diffie-Hellman and elliptic curve cryptography as well. That is why the post-quantum replacements had to change the underlying problem rather than the key size.',
          },
          {
            k: 'The hidden subgroup problem',
            v: 'Period finding, discrete logarithms and Simon\'s problem are the same problem over different groups. The abelian case is solved by this circuit. The nonabelian case is open, and graph isomorphism sits inside it.',
          },
          {
            k: 'Making it fault tolerant',
            v: <>Every number in part 09 assumes error corrected logical qubits and a supply of the special states a Toffoli gate consumes. <LessonLink id="surface_code" /> and <LessonLink id="fault_tolerant_quantum_computing" />, in a later course, are where that machinery is built.</>,
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

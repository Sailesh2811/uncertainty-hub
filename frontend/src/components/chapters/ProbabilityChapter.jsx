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
import ProbBars from './figures/ProbBars.jsx'
import ProbMean from './figures/ProbMean.jsx'
import ProbConverge from './figures/ProbConverge.jsx'
import ProbErrorBars from './figures/ProbErrorBars.jsx'
import ProbJoint from './figures/ProbJoint.jsx'
import ProbBayesTree from './figures/ProbBayesTree.jsx'
import ProbPaths from './figures/ProbPaths.jsx'
import './chapters.css'

/**
 * Probability for Quantum, the fifth lesson of QTM 01, Mathematical Methods
 * for Quantum Technologies (the course once called the Mathematical Toolkit).
 * Gaussian variables and the central limit theorem are left to the course's
 * last lesson, statistics_and_noise.
 *
 * Everything a quantum computer hands back is a list of shots, and every
 * claim about it is a probability. This chapter teaches the classical
 * probability the later lessons lean on, and ends on the one place quantum
 * mechanics changes the rules: amplitudes add before they are squared.
 *
 * Eight parts on four pages:
 *
 *  - 01 distributions over 00, 01, 10, 11.
 *  - 02 mean and variance; a ±1 outcome has mean p(+1) − p(−1).
 *  - 03 sampling: frequencies approach probabilities.
 *  - 04 the standard error √(p(1 − p)/N) and the 95% band.
 *  - 05 joint and marginal distributions, independence.
 *  - 06 conditional probability and Bayes' rule for a readout.
 *  - 07 the Born rule: amplitudes add, then square.
 *  - 08 the chapter on one page.
 *
 * Every number comes from lib/toolkit/probability.js; the chapter test pins
 * the worked examples against it.
 */

const FIGURES = ['bars', 'mean', 'converge', 'errorbars', 'joint', 'bayes', 'paths']

const RECORD = [
  { k: 'Assumes', v: <>School algebra, and for part 07 the <LessonLink id="complex_numbers" /> lesson: the size of a complex number and its phase.</> },
  { k: 'Figures', v: '7, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'A distribution gives each outcome a probability between 0 and 1, and the probabilities add to 1.', rests: 'Normalisation. Two qubits have four outcomes, 00, 01, 10 and 11 (Fig. 1).' },
  { claim: 'The mean is Σ x p(x) and the variance is the mean of (x − mean)². For a ±1 outcome the mean is p(+1) − p(−1) and the variance is 1 − mean².', rests: 'x² = 1 for both outcomes, so the mean of x² is 1 (Fig. 2).' },
  { claim: 'Frequencies from N shots approach the probabilities as N grows.', rests: 'The law of large numbers, seen in one seeded run of 10,000 shots (Fig. 3).' },
  { claim: 'A measured frequency has a standard error of √(p(1 − p)/N), and about 95% of runs land within two of them.', rests: 'Shots are independent, so variances add: N p(1 − p) for the count. 1,000 shots at p = 0.5 give ±0.016 (Fig. 4).' },
  { claim: 'Marginals are row and column sums of the joint table. Two bits are independent when every cell equals the product of its marginals.', rests: 'A Bell pair has p(00) = 0.5 where independence would need 0.25 (Fig. 5).' },
  { claim: 'p(a | b) = p(a, b)/p(b), and Bayes\' rule turns the readout\'s error rates into the chance a reading is right.', rests: 'With a 0.5 prior, a reading of 1 is right with probability 0.978; with a 0.1 prior, 0.833 (Fig. 6).' },
  { claim: 'In quantum mechanics a probability is the squared size of an amplitude, and amplitudes from different paths add before squaring.', rests: 'Two paths of ½ give 1 in phase and 0 out of phase, against ½ for added probabilities (Fig. 7).' },
]

export default function ProbabilityChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('probability_for_quantum', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="probability_for_quantum"
        title="Probability for Quantum"
        lede="A quantum computer does not return a state. It returns a list of results, one per run, and every claim you make about it is a claim about probabilities. This lesson teaches the probability you need to read those lists, and then shows the one rule quantum mechanics changes."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Check that a list of numbers is a probability distribution.</li>
            <li>Compute a mean and a variance, including for a ±1 outcome.</li>
            <li>Say how close a frequency from N shots is to the true probability.</li>
            <li>Choose the number of shots needed for a given error bar.</li>
            <li>Find marginals, test independence, and compute a conditional probability.</li>
            <li>Use Bayes&apos; rule to judge a noisy readout.</li>
            <li>Explain why amplitudes, not probabilities, add when two paths combine.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-distributions') && (
      <Part
        id="part-distributions"
        index={1}
        eyebrow="Distributions"
        title="A list of outcomes and a chance for each"
        lede="What makes a list of numbers a probability distribution, and how do you get the chance of an event that covers several outcomes?"
      >
        <Split>
        <div>
        <Prose>
          <p>
            An outcome is one possible result of an experiment. Measuring one
            qubit has two outcomes, 0 and 1. Measuring two qubits has four:
            00, 01, 10 and 11. We write the left bit as a and the right bit
            as b.
          </p>
          <p>
            A probability is a number between 0 and 1 that says how likely an
            outcome is. 0 means it never happens. 1 means it always happens.
            We write the probability of outcome x as p(x).
          </p>
          <p>
            A probability distribution gives a probability to every outcome,
            and the probabilities add to exactly 1:
          </p>
          <MathText value="0 \le p(x) \le 1, \qquad \sum_x p(x) = 1" display />
          <p>
            The sum is 1 because exactly one outcome happens on each run.
            This rule is called normalisation. A list of non-negative weights
            can always be made into a distribution by dividing each weight by
            the total.
          </p>
          <p>
            The probability of an event that covers several outcomes is the
            sum of their probabilities. For example, &quot;both bits are the
            same&quot; covers 00 and 11, so its probability is p(00) + p(11).
          </p>
          <p>
            Every result a quantum computer returns is a distribution over bit
            strings like this one, so it is the object the rest of the course
            reads.
          </p>
          <p>
            Fig. 1 opens on the Bell-like preset: 0.50 on 00, 0.50 on 11 and
            nothing on the mixed outcomes. Answer the self check at the foot
            of this part first: can 0.6, 0.3, 0.2 and 0 be a distribution?
            Then set the four weights to those numbers. Total weight reads
            1.10, yet the bars read 0.55, 0.27, 0.18 and 0.00 and still add to
            1.00, because the figure divides every weight by the total. Set
            the weights to 0.45, 0.05, 0.05 and 0.45 and you are looking at
            the worked example below.
          </p>
        </Prose>

        <Worked
          title="The missing outcome"
          question="A two-qubit measurement gives 00 with probability 0.45, 01 with 0.05 and 10 with 0.05. What is p(11), and how likely is it that the two bits agree?"
          steps={[
            { do: 'p(11) = 1 − 0.45 − 0.05 − 0.05 = 0.45.', why: 'The four probabilities add to 1.' },
            { do: 'The bits agree on 00 and on 11, so p(agree) = 0.45 + 0.45 = 0.90.', why: 'An event covering two outcomes has the sum of their probabilities.' },
          ]}
          answer={<p>p(11) = 0.45, and the bits agree 90% of the time.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="bars"
            label="A distribution over two bits"
            caption="Each bar is the probability of one outcome. Move the four weights: the bars are the weights divided by their total, so they always add to 1. The Bell-like preset puts 0.5 on 00 and 0.5 on 11 and nothing on the mixed outcomes."
          >
            <ProbBars />
          </Figure>

          <Takeaway>
            A distribution gives every outcome a probability between 0 and
            1, and the probabilities add to 1. An event that covers several
            outcomes has the sum of their probabilities.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="Can 0.6, 0.3, 0.2 and 0 be the probabilities of 00, 01, 10 and 11?"
          answer="No. Each number is between 0 and 1, but they add to 1.1, not 1. Dividing each by 1.1 would turn them into a distribution."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-expectation') && (
      <Part
        id="part-expectation"
        index={2}
        eyebrow="Mean and variance"
        title="One number for the centre, one for the spread"
        lede="When each outcome is a number, what single number says where the results sit, and what number says how far they scatter?"
      >
        <Split>
        <div>
        <Prose>
          <p>
            Suppose each outcome x is a number. The mean, also called the
            expectation value, is each value times its probability, all added:
          </p>
          <MathText value="\text{mean} \;=\; \sum_x x\,p(x)" display />
          <p>
            The variance measures spread. It is the mean of the squared
            distance from the mean:
          </p>
          <MathText value="\begin{aligned} \text{var} &= \sum_x (x - \text{mean})^2\, p(x) \\ &= \sum_x x^2 p(x) - \text{mean}^2 \end{aligned}" display />
          <p>
            The standard deviation is the square root of the variance. It has
            the same units as x.
          </p>
          <p>
            Quantum experiments often record each run as +1 or −1. The mean is
            then (+1)p(+1) + (−1)p(−1) = p(+1) − p(−1). Because (+1)² and (−1)²
            are both 1, the mean of x² is 1, and the variance is 1 − mean².
            In the <LessonLink id="measurement" /> lesson this mean is the
            expectation value of Z: a qubit in |0⟩ always gives +1 and has
            mean 1 and variance 0.
          </p>
          <p>
            Fig. 2 opens at p(+1) = 0.80, the case the worked example below
            computes: Mean 0.60, Variance 0.64, Standard deviation 0.80. Before
            you touch the slider, predict where the variance is largest as
            p(+1) runs from 0 to 1. Then drag it. At 0.50 the mean reads 0.00
            and the variance 1.00, its largest value. At 1.00 the variance
            reads 0.00, because every run gives +1 and nothing scatters.
          </p>
        </Prose>

        <Worked
          title="A ±1 outcome at 0.8"
          question="An outcome is +1 with probability 0.8 and −1 with probability 0.2. Find its mean and variance."
          steps={[
            { do: 'mean = 0.8 − 0.2 = 0.6.', why: 'mean = p(+1) − p(−1).' },
            { do: 'Mean of x² = 1 × 0.8 + 1 × 0.2 = 1.', why: 'Both outcomes square to 1.' },
            { do: 'var = 1 − 0.6² = 1 − 0.36 = 0.64.', why: 'var = mean of x² − mean².' },
          ]}
          answer={<p>The mean is 0.6 and the variance 0.64, so the standard deviation is 0.8. One run is always +1 or −1, never 0.6: the mean is a property of many runs.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="mean"
            label="Mean and variance of a ±1 outcome"
            caption="Drag p(+1). The two bars are p(−1) and p(+1). The triangle is the mean, p(+1) − p(−1), the point where the two bars would balance. The shaded band is the mean plus or minus one standard deviation. At p(+1) = 0.5 the mean is 0 and the variance is 1, the largest it can be. At 0 or 1 the variance is 0."
          >
            <ProbMean />
          </Figure>

          <Takeaway>
            mean = Σ x p(x). var = Σ x² p(x) − mean². For a ±1 outcome,
            mean = p(+1) − p(−1) and var = 1 − mean².
          </Takeaway>

          <Trap
            claim="The mean is the most likely outcome."
            truth="Not in general. For a ±1 outcome with mean 0.6, no single run ever gives 0.6. The mean is the average over many runs."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Count the 1s in two fair, independent bits: the count is 0, 1, 1 or 2 for 00, 01, 10, 11, each with probability ¼. What are the mean and variance?"
          answer="mean = (0 + 1 + 1 + 2)/4 = 1. var = ((0 − 1)² + 0 + 0 + (2 − 1)²)/4 = 2/4 = 0.5."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-sampling') && (
      <Part
        id="part-sampling"
        index={3}
        eyebrow="Sampling"
        title="Frequencies approach probabilities"
        lede="You never see a probability, only counts. How close do the counts get to the probabilities behind them?"
      >
        <Split>
        <div>
        <Prose>
          <p>
            A shot is one run of an experiment that ends in one outcome.
            Running N shots and counting gives a count for each outcome. The
            frequency of an outcome is its count divided by N.
          </p>
          <p>
            A frequency is not a probability. With 10 shots of a fair coin you
            may see 3 heads or 7. As N grows, the frequency of each outcome
            gets closer to its probability. This is the law of large numbers.
          </p>
          <p>
            The expected count of an outcome is N p(x). The actual count
            scatters around it. Every number a quantum computer reports is one
            of these frequencies, which is why the{' '}
            <LessonLink id="measurement" /> lesson runs thousands of shots
            rather than one.
          </p>
          <p>
            The figures and the lab draw their shots from a seeded random
            generator. A seed is a starting number: the same seed gives the
            same shots every time, so the numbers in the text can be checked.
            A new seed gives a new run.
          </p>
          <p>
            Fig. 3 opens on one run of 10,000 shots of a bit that is 1 with
            probability 0.3, seed 1. Read its four numbers: after 10 shots the
            frequency of 1 is 0.40, after 100 it is 0.29, after 1,000 0.279
            and after 10,000 0.2966. It starts far from 0.3 and ends close to
            it. Now predict: if you press New run, which end of the curve
            will move more? Press it. Seed 2 reads 0.30, 0.37, 0.312 and
            0.3059: the early readings jump, the late ones barely move. Seed 1
            brings back the run in the text.
          </p>
        </Prose>

        <Worked
          title="1,000 shots of a uniform distribution"
          question="Four outcomes, each with probability 0.25. A run of 1,000 shots with seed 1 (the lab's Uniform preset) counts 255, 250, 259 and 236 for 00, 01, 10 and 11. Compare with what is expected."
          steps={[
            { do: 'Expected count = 1,000 × 0.25 = 250 for each outcome.', why: 'Expected count = N p(x).' },
            { do: 'Frequencies are 0.255, 0.250, 0.259 and 0.236.', why: 'Divide each count by 1,000.' },
            { do: 'The largest gap from 0.25 is 0.014, for 11.', why: '0.250 − 0.236.' },
          ]}
          answer={<p>All four frequencies are within 0.014 of 0.25. Part 04 shows that a gap of this size is normal for 1,000 shots: the standard error at p = 0.25 is 0.014, so the largest gap is about one standard error.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="converge"
            label="Frequency against the number of shots"
            caption="The solid curve is the frequency of 1 after n shots, in one seeded run, with n on a log scale. The dashed line is the probability p. The shaded funnel is p plus or minus two standard errors, which part 04 explains. Press New run: the left end jumps about, the right end barely moves."
          >
            <ProbConverge />
          </Figure>

          <Takeaway>
            Frequency = count / N. It is an estimate of the probability, and
            it gets closer as N grows.
          </Takeaway>

          <Trap
            claim="After a run of too many 1s, a 0 becomes more likely."
            truth="Shots are independent. Each shot has the same probabilities whatever came before. The frequency settles because new shots dilute the early ones, not because later shots correct them."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="With 10,000 shots of a fair coin, must the count of heads be exactly 5,000?"
          answer="No. The expected count is 5,000, but the actual count scatters around it, typically by about 50. Exactly 5,000 happens in fewer than 1% of runs."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-binomial') && (
      <Part
        id="part-binomial"
        index={4}
        eyebrow="Error bars"
        title="The error bar on a measured frequency"
        lede="How far from its probability can a frequency land, and how many shots does it take to pin it down?"
      >
        <Split>
        <div>
        <Prose>
          <p>
            Fix one outcome with probability p. Each shot either gives it
            (value 1) or does not (value 0). That is a bit with mean p and
            variance p(1 − p). The count over N shots is a sum of N such
            bits. Because the shots are independent, their variances add, so
            the count has variance N p(1 − p).
          </p>
          <p>
            The count of an outcome in N independent shots, each with the
            same p, follows the binomial distribution. It has mean N p and
            variance N p(1 − p), the two numbers just found.
          </p>
          <p>
            The frequency is the count divided by N, which divides the
            variance by N². Its standard deviation is called the standard
            error:
          </p>
          <MathText value="\text{SE} \;=\; \sqrt{\frac{p(1 - p)}{N}}" display />
          <p>
            For 1,000 shots at p = 0.5 this is √(0.25/1000) = 0.0158, about
            ±0.016. The error falls as one over √N. Four times the shots
            halves the error. A hundred times the shots divides it by ten.
          </p>
          <p>
            About 95% of runs land within two standard errors of p (the exact
            factor is 1.96). That range is the 95% band. A frequency outside
            it is a sign that the probability is not p, or that something in
            the experiment changed.
          </p>
          <p>
            The 95% figure is an approximation. It holds once the outcome is
            expected at least about 10 times and missed at least about 10
            times, so it is rough at 10 shots. In practice you do not know p,
            so you put the measured frequency into the formula instead.
          </p>
          <p>
            Fig. 4 opens at p = 0.50 and 640 shots: Standard error 0.0198, and
            a 95% band from 0.460 to 0.540. Each chip to the right is four
            times the shots. Predict what one step does to the error, then
            press 2,560. The error reads 0.0099, half as big, and the band
            narrows to 0.480 to 0.520. The figure&apos;s Shots for ±0.01
            readout says 2,500 at p = 0.50, the number the worked example
            below derives by hand.
          </p>
        </Prose>

        <Worked
          title="Is this coin fair?"
          question="A qubit prepared to give 1 with probability 0.5 is measured 1,000 times and gives 540 ones. Is that consistent with p = 0.5? How many shots would make the error ±0.01?"
          steps={[
            { do: 'SE = √(0.5 × 0.5 / 1000) = 0.0158.', why: 'The formula with p = 0.5, N = 1,000.' },
            { do: 'The 95% band is 0.5 ± 0.032, from 0.468 to 0.532.', why: 'Two standard errors either side.' },
            { do: '0.540 is outside the band: it is 0.04 / 0.0158 = 2.5 standard errors from 0.5.', why: 'Compare the gap with the error.' },
            { do: 'For SE = 0.01: N = 0.25 / 0.01² = 2,500 shots.', why: 'Solve √(p(1 − p)/N) = 0.01 for N.' },
          ]}
          answer={<p>540 ones is unlikely for p = 0.5: suspect a small bias. 2,500 shots give ±0.01; 10,000 shots give ±0.005.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="errorbars"
            label="The standard error shrinks as one over root N"
            caption="Left: the standard error against the number of shots N, both on log scales, a straight line going down. Each chip multiplies N by 4, and each step halves the error. Right: the 95% band, p plus or minus two standard errors, at the chosen N. The error is largest at p = 0.5."
          >
            <ProbErrorBars />
          </Figure>

          <Takeaway>
            SE = √(p(1 − p)/N). 1,000 shots at p = 0.5 give ±0.016. Four times
            the shots halve the error, and the 95% band is about two standard
            errors wide on each side.
          </Takeaway>

          <RealWorld title="Shots on real hardware">
            Every result from a quantum computer is a frequency from a finite
            number of shots, often 1,000 to 10,000. The{' '}
            <LessonLink id="running_on_hardware" /> lesson puts these error
            bars on real counts and separates shot noise from the device&apos;s
            own errors.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="An error of ±0.016 at 1,000 shots is too big. You want ±0.008. How many shots?"
          answer="Halving the error needs four times the shots: 4,000. The error goes as one over √N, so doubling N only divides it by √2."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-joint') && (
      <Part
        id="part-joint"
        index={5}
        eyebrow="Joint and marginal"
        title="Two bits at once"
        lede="When two bits are measured together, how do you get the chance for one bit alone, and how can you tell whether the two are linked?"
      >
        <Split>
        <div>
        <Prose>
          <p>
            The joint distribution p(a, b) gives the probability that the left
            bit is a and the right bit is b. For two bits it is the same four
            numbers as before, written as a 2 × 2 table: rows for a, columns
            for b.
          </p>
          <p>
            The marginal distribution of one bit ignores the other. To get it,
            add over the bit you ignore:
          </p>
          <MathText value="\begin{gathered} p(a) \;=\; \sum_b p(a, b) \\ p(b) \;=\; \sum_a p(a, b) \end{gathered}" display />
          <p>
            In the table, p(a) is a row sum and p(b) a column sum. They are
            written in the margins, which is where the name comes from.
          </p>
          <p>
            Two bits are independent when knowing one tells you nothing about
            the other. In numbers, every cell equals the product of its
            marginals:
          </p>
          <MathText value="p(a, b) \;=\; p(a)\,p(b) \quad \text{for every } a, b" display />
          <p>
            A Bell pair measured on both qubits gives 00 or 11, each with
            probability 0.5. Each bit alone is a fair coin: p(a = 1) = 0.5 and
            p(b = 1) = 0.5. Independence would need p(00) = 0.25, but the pair
            gives 0.5. The two bits are not independent. The{' '}
            <LessonLink id="entanglement" /> lesson explains where this
            correlation comes from.
          </p>
          <p>
            Fig. 5 opens on Correlated, the table the worked example below
            uses: p(a = 1) reads 0.50, p(b = 1) reads 0.40, and the Largest
            gap is 0.10 with the verdict Not independent. Before you try the
            other three tables, guess which of them will read Independent.
            Then press each one. Biased reads a gap of 0.00, because it was
            built from two independent bits, and so does Uniform. Bell-like
            has the same fair marginals as Uniform, yet its gap is 0.25.
          </p>
        </Prose>

        <Worked
          title="Marginals and a test of independence"
          question="p(00) = 0.4, p(01) = 0.1, p(10) = 0.2, p(11) = 0.3. Find both marginals and decide whether the bits are independent."
          steps={[
            { do: 'p(a = 0) = 0.4 + 0.1 = 0.5 and p(a = 1) = 0.2 + 0.3 = 0.5.', why: 'Row sums.' },
            { do: 'p(b = 0) = 0.4 + 0.2 = 0.6 and p(b = 1) = 0.1 + 0.3 = 0.4.', why: 'Column sums.' },
            { do: 'p(a = 0) p(b = 0) = 0.5 × 0.6 = 0.30, but p(00) = 0.40.', why: 'One cell that fails is enough.' },
          ]}
          answer={<p>The bits are not independent: 00 happens more often than independence allows. The largest gap from the product table is 0.10.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="joint"
            label="A joint table and its marginals"
            caption="Left: the joint table, rows a and columns b, with the row sums p(a) at the right and the column sums p(b) below. Right: the table two independent bits with the same marginals would have, p(a) times p(b). Cells that differ are outlined. Biased matches cell by cell; Correlated and Bell-like do not."
          >
            <ProbJoint />
          </Figure>

          <Takeaway>
            Marginals are sums over the other bit. Independent means
            p(a, b) = p(a)p(b) in every cell. A Bell pair has fair marginals
            and is not independent.
          </Takeaway>

          <Trap
            claim="If each bit alone is a fair coin, the pair is uniform."
            truth="The marginals do not fix the joint. The uniform table and the Bell-like table both have p(a = 1) = p(b = 1) = 0.5, but one gives 01 a quarter of the time and the other never."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Two independent bits have p(a = 1) = 0.4 and p(b = 1) = 0.3. What is p(11), and what is p(00)?"
          answer="p(11) = 0.4 × 0.3 = 0.12. p(00) = 0.6 × 0.7 = 0.42. This is the Biased preset in Fig. 5."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-conditional') && (
      <Part
        id="part-conditional"
        index={6}
        eyebrow="Conditional probability"
        title="What one result tells you about another"
        lede="A readout said 1. How likely is it that the qubit really was in 1, and why does the answer depend on what you expected before you looked?"
      >
        <Split>
        <div>
        <Prose>
          <p>
            The conditional probability p(a | b) is read &quot;the probability
            of a given b&quot;. It keeps only the runs where the right bit was
            b, and asks what fraction of them had left bit a:
          </p>
          <MathText value="p(a \mid b) \;=\; \frac{p(a, b)}{p(b)}" display />
          <p>
            Dividing by p(b) makes the kept runs add to 1 again. For
            independent bits p(a | b) = p(a): learning b changes nothing. For
            the Bell-like table, p(a = 1 | b = 1) = 0.5 / 0.5 = 1: the right
            bit tells you the left bit exactly.
          </p>
          <p>
            Writing p(a, b) two ways, as p(a | b)p(b) and as p(b | a)p(a),
            gives Bayes&apos; rule:
          </p>
          <MathText value="p(a \mid b) \;=\; \frac{p(b \mid a)\,p(a)}{p(b)}" display />
          <p>
            It turns a question you can measure into the one you want. A
            readout is the step that turns a qubit into a 0 or 1 on a
            computer, and it makes mistakes. You can measure how often a qubit
            known to be in 1 reads 1. You want the reverse: given a reading of
            1, how likely was the qubit in 1? p(a) is called the prior: what
            you believed before the reading. The{' '}
            <LessonLink id="running_on_hardware" /> lesson reads these
            readout errors off a real device.
          </p>
          <p>
            Fig. 6 opens at a prior of 0.50, the first case of the worked
            example below: p(read 1) reads 0.460 and p(in 1 | read 1) reads
            0.978. Predict before you drag: if the qubit is rarely in 1, does
            a reading of 1 become more trustworthy or less? Drag the prior to
            0.10. The answer falls to 0.833, the second case below. At 0.01 it
            reads 0.313, so about two readings of 1 in three are misread 0s.
          </p>
        </Prose>

        <Worked
          title="Trusting a reading of 1"
          question="A qubit in 1 reads 1 with probability 0.9. A qubit in 0 reads 1 with probability 0.02. The qubit is in 1 with prior probability 0.5. Given a reading of 1, how likely was it in 1? What if the prior is 0.1?"
          steps={[
            { do: 'p(in 1, read 1) = 0.5 × 0.9 = 0.45.', why: 'p(b | a)p(a): the top leaf.' },
            { do: 'p(in 0, read 1) = 0.5 × 0.02 = 0.01.', why: 'The other way to read 1.' },
            { do: 'p(read 1) = 0.45 + 0.01 = 0.46.', why: 'The marginal: add both ways.' },
            { do: 'p(in 1 | read 1) = 0.45 / 0.46 = 0.978.', why: 'Bayes\' rule.' },
            { do: 'With prior 0.1: 0.09 / (0.09 + 0.018) = 0.833.', why: 'The same steps; the false 1s now weigh more.' },
          ]}
          answer={<p>A reading of 1 is right 97.8% of the time when the prior is 0.5, but only 83.3% when it is 0.1. The same readout is less trustworthy when 1 is rare.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="bayes"
            label="Bayes' rule as a tree"
            caption="First branch: the qubit is in 1 with the prior probability, or in 0. Second branch: the readout says 1 or 0. Here a qubit in 1 reads 1 with probability 0.9, and a qubit in 0 reads 1 with probability 0.02. Each leaf is the product along its path. Given a reading of 1, keep the two highlighted leaves: the qubit was in 1 with the first leaf's share. Lower the prior and that share falls."
          >
            <ProbBayesTree />
          </Figure>

          <Takeaway>
            p(a | b) = p(a, b)/p(b). Bayes&apos; rule: p(a | b) =
            p(b | a)p(a)/p(b). The answer depends on the prior p(a), not only
            on the error rates.
          </Takeaway>

          <Trap
            claim="p(read 1 | in 1) = 0.9, so a reading of 1 is right 90% of the time."
            truth="Those are different conditionals. p(in 1 | read 1) also depends on how often the qubit is in 1 and how often a 0 is misread. It came to 0.978 for a prior of 0.5 and 0.833 for 0.1."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="For the table p(00) = 0.4, p(01) = 0.1, p(10) = 0.2, p(11) = 0.3, what is p(a = 1 | b = 1)?"
          answer="p(b = 1) = 0.1 + 0.3 = 0.4, so p(a = 1 | b = 1) = 0.3 / 0.4 = 0.75. Without the condition, p(a = 1) is only 0.5: learning b = 1 makes a = 1 more likely."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-born') && (
      <Part
        id="part-born"
        index={7}
        eyebrow="What quantum changes"
        title="Amplitudes add, then square"
        lede="Everything so far is ordinary probability, and quantum outcomes obey all of it. So what does quantum mechanics change? Only how the probabilities are made."
      >
        <Split>
        <div>
        <Prose>
          <p>
            A quantum state gives each outcome an amplitude: a complex number.
            The probability of the outcome is the squared size of its
            amplitude. This is the Born rule:
          </p>
          <MathText value="p(x) \;=\; |\alpha_x|^2" display />
          <p>
            An amplitude is not a probability. It can be negative or complex.
            Only its squared size is a probability.
          </p>
          <p>
            The difference shows when two paths lead to the same outcome.
            Classically, if an outcome can happen by path 1 or by path 2, you
            add the two probabilities. In quantum mechanics you add the two
            amplitudes first, and square the sum:
          </p>
          <MathText value="\begin{aligned} |a_1 + a_2|^2 &= |a_1|^2 + |a_2|^2 \\ &\quad + 2|a_1||a_2|\cos\varphi \end{aligned}" display />
          <p>
            Here a<sub>1</sub> and a<sub>2</sub> are the two path amplitudes,
            and φ is the relative phase: the angle between them in the
            complex plane. The last term is called interference. It is
            positive when the amplitudes point the same way and negative when
            they point opposite ways. In phase the result is
            (|a<sub>1</sub>| + |a<sub>2</sub>|)², the largest it can be. That
            largest value must still be a probability, no more than 1, so the
            two sizes add to at most 1. The lab keeps to this limit.
          </p>
          <p>
            Take two paths of amplitude ½ each. Added probabilities give
            ¼ + ¼ = ½. In phase (φ = 0°) the amplitudes add to 1 and the
            probability is 1. Opposite (φ = 180°) they add to 0 and the
            outcome never happens. This is what happens when a Hadamard gate
            is applied twice in the <LessonLink id="superposition" /> lesson:
            |0⟩ is reached by two paths of ½ that add, and |1⟩ by ½ and −½,
            which cancel.
          </p>
          <p>
            Fig. 7 opens with the two paths in phase, φ = 0°: |a1 + a2|²
            reads 1.000 against |a1|² + |a2|² = 0.500. Is there a phase where
            the quantum and the classical answers agree? Answer the self check
            at the foot of this part, then drag φ to check it. On the way, stop
            at 180°: the quantum probability reads 0.000 while the classical
            sum stays at 0.500. The worked example below runs the same sums
            for two unequal amplitudes, 0.6 and 0.3.
          </p>
        </Prose>

        <Worked
          title="Two amplitudes that add"
          question="An outcome is reached by two paths with amplitudes 0.6 and 0.3. Find the probability when they are in phase, when they are opposite, and if you added probabilities instead."
          steps={[
            { do: 'In phase: |0.6 + 0.3|² = 0.9² = 0.81.', why: 'Add amplitudes, then square.' },
            { do: 'Opposite: |0.6 − 0.3|² = 0.3² = 0.09.', why: 'φ = 180° flips the sign of a2.' },
            { do: 'Added probabilities: 0.6² + 0.3² = 0.36 + 0.09 = 0.45.', why: 'The classical rule, with no interference term.' },
            { do: 'Check: 0.45 + 2 × 0.6 × 0.3 = 0.81 and 0.45 − 0.36 = 0.09.', why: 'The interference term is ±0.36.' },
          ]}
          answer={<p>0.81 in phase, 0.09 opposite, against 0.45 for added probabilities. The phase decides which.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="paths"
            label="Two paths: amplitudes against probabilities"
            caption="Two amplitudes of size ½ reach the same outcome. Drag the relative phase φ. The two arrows add head to tail, and the thick arrow from the origin to the tip is their sum. Its squared length is the quantum probability: 1 at 0°, 0.5 at 90°, 0 at 180°. The classical bar adds ¼ + ¼ and stays at 0.5."
          >
            <ProbPaths />
          </Figure>

          <Takeaway>
            p = |amplitude|². When paths combine, amplitudes add first:
            |a1 + a2|² = |a1|² + |a2|² + 2|a1||a2| cos φ. Two paths of ½ give
            1 or 0, not ½.
          </Takeaway>

          <Trap
            claim="Quantum probability is a different kind of probability."
            truth="The outcomes obey every rule of parts 01 to 06: they add to 1, have means, error bars and conditionals. Only the step from state to probabilities is new: square the summed amplitudes."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Two paths of amplitude ½ meet with relative phase 90°. What is the probability?"
          answer="cos 90° = 0, so the interference term vanishes: ¼ + ¼ = 0.5. At 90° the quantum and classical answers agree."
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
        lede="What did this lesson actually establish? Seven claims, each next to the rule or the figure that supports it."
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
            Outcomes follow ordinary probability: distributions, means,
            error bars of √(p(1 − p)/N), marginals and conditionals. Quantum
            mechanics changes only how the probabilities are made: amplitudes
            add, then square.
          </Takeaway>

          <SelfCheck
            question="A circuit should give 0 with probability 0.5. How many shots make the standard error 0.005?"
            answer="N = p(1 − p)/SE² = 0.25 / 0.000025 = 10,000 shots."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below samples two-bit distributions with error bars, tests independence, runs Bayes&apos; rule on a readout, and adds two amplitudes. With this lesson you have everything the course capstone, the <Link to="/projects/statevector-simulator-from-scratch" className="lesson-link">statevector simulator project</Link>, needs: complex amplitudes, kets, matrices, tensor products, and sampling shots with the Born rule. The course goes on with <LessonLink id="differential_equations" />, which shows how a quantity, and later a state, changes in time.</>}
        settled={[
          'Check a distribution and compute its mean and variance.',
          'Put an error bar of √(p(1 − p)/N) on a frequency, and choose N.',
          'Find marginals, test independence, compute p(a | b).',
          'Use Bayes\' rule to judge a noisy reading.',
          'Add amplitudes before squaring.',
        ]}
        deferred={[
          {
            k: 'Where shots are used',
            v: <>The <LessonLink id="measurement" /> lesson measures in different bases, and the <LessonLink id="running_on_hardware" /> lesson reads error bars and readout errors from a real device.</>,
          },
          {
            k: 'Correlated outcomes',
            v: <>The <LessonLink id="entanglement" /> lesson shows a Bell pair&apos;s outcomes, whose joint table is not a product of its marginals.</>,
          },
          {
            k: 'Mixed states',
            v: <>When a state is itself uncertain, quantum and classical probability are combined in one object, the density matrix. The <LessonLink id="density_matrices" /> lesson teaches it.</>,
          },
          {
            k: 'The bell curve',
            v: <>Why sums of many shots follow a Gaussian, and how thermal noise is described with the same tools, is the course&apos;s last lesson, <LessonLink id="statistics_and_noise" />.</>,
          },
          {
            k: 'Further reading',
            v: 'Kreyszig, Advanced Engineering Mathematics: the chapters on probability theory and on mathematical statistics, for random variables, the binomial distribution and confidence intervals. Arfken and Weber, Mathematical Methods for Physicists: the chapter on probability.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

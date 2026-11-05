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
import SnDensity from './figures/SnDensity.jsx'
import SnGaussian from './figures/SnGaussian.jsx'
import SnIntervals from './figures/SnIntervals.jsx'
import SnClt from './figures/SnClt.jsx'
import SnBoltzmann from './figures/SnBoltzmann.jsx'
import SnJohnson from './figures/SnJohnson.jsx'
import SnSpectrum from './figures/SnSpectrum.jsx'
import SnAllan from './figures/SnAllan.jsx'
import './chapters.css'

/**
 * Statistics and Noise, the last lesson of QTM 01, Mathematical Methods for
 * Quantum Technologies.
 *
 * Probability for Quantum taught discrete outcomes and the error bar on a
 * frequency. This chapter goes on to continuous variables, the Gaussian,
 * averages and the central limit theorem, then applies them to the two
 * places statistics meets hardware: thermal populations and thermal noise,
 * and the characterisation of a noisy signal.
 *
 * Eight parts on four pages:
 *
 *  - 01 densities: probability as an area.
 *  - 02 the Gaussian, z-scores, 68, 95, 99.7; readout error from overlap.
 *  - 03 sums: variances add; the mean of n has spread σ/√n; 95% intervals.
 *  - 04 the central limit theorem.
 *  - 05 Boltzmann, the partition function, Gibbs averages; thermal qubits.
 *  - 06 equipartition and Johnson noise.
 *  - 07 spectra and the Allan deviation; a drifting qubit frequency.
 *  - 08 the chapter on one page.
 *
 * Follows Kreyszig, Advanced Engineering Mathematics, Sections 24.5 to 24.8
 * and 25.3, and the probability chapter of Arfken and Weber. Every number
 * comes from lib/toolkit/statisticsNoise.js; the chapter test pins them.
 */

const FIGURES = ['density', 'gaussian', 'intervals', 'clt', 'boltzmann', 'johnson', 'spectrum', 'allan']

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="probability_for_quantum" /> (mean, variance, the error bar on a frequency), and that an integral is the area under a curve.</> },
  { k: 'Figures', v: '8, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'A continuous variable has a density f(x). Probability is the area under it, and the total area is 1.', rests: 'An exponential decay time with mean T1 lies between 0 and 2T1 with probability 1 − exp(−2) = 0.865 (Fig. 1).' },
  { claim: 'A Gaussian puts 68.3%, 95.4% and 99.7% of its probability within 1, 2 and 3 standard deviations of the mean.', rests: 'P(|z| < k) = erf(k/√2). Two readout peaks 4σ apart, split halfway, misread 2.3% of the time (Fig. 2).' },
  { claim: 'Means always add. For independent variables, variances add, so the mean of n readings has spread σ/√n.', rests: 'Errors of 3 and 4 combine to 5. A 95% interval x̄ ± 1.96σ/√n covered the truth in 19 of 20 repeats (Fig. 3).' },
  { claim: 'A sum of many independent terms is close to Gaussian, whatever the shape of one term.', rests: 'The central limit theorem. An exponential sum\'s skewness falls from 2 to 0.36 by n = 30 (Fig. 4).' },
  { claim: 'In equilibrium at temperature T a state of energy E has probability exp(−E/kT)/Z, and a Gibbs average weights by these probabilities.', rests: 'A 5 GHz qubit is excited with probability 6.2 × 10⁻⁶ at 20 mK and 0.4998 at 300 K. A resonator holds 1/(exp(hf/kT) − 1) photons (Fig. 5).' },
  { claim: 'Thermal motion makes every resistor a noise source of √(4kTRΔf) volts rms.', rests: 'Johnson and Nyquist. 50 Ω at 300 K in 1 MHz gives 0.91 µV; cooling to 4 K gives 0.11 µV (Fig. 6).' },
  { claim: 'A spectrum and an Allan deviation tell white, flicker and random-walk noise apart, and say how long averaging helps.', rests: 'Slopes 0, −1, −2 in the spectrum and −½, 0, +½ in the Allan deviation. Drift sets a best averaging time, about 2 to 3 minutes for the qubit example (Figs. 7 and 8).' },
]

export default function StatisticsNoiseChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('statistics_and_noise', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="statistics_and_noise"
        title="Statistics and Noise"
        lede="Every measurement on a quantum device is a number with scatter, and every device sits at a temperature that sets how much scatter there is. This lesson teaches the statistics of continuous quantities, why averages behave the way they do, how temperature turns into probabilities and noise, and how engineers measure what kind of noise they have."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Turn a probability density into a probability by finding an area.</li>
            <li>Use the Gaussian and the 68, 95, 99.7 rule, and estimate a readout error.</li>
            <li>Combine independent errors, and put a 95% interval on an average.</li>
            <li>State the central limit theorem and say why noise is so often Gaussian.</li>
            <li>Compute Boltzmann probabilities, a partition function and a Gibbs average.</li>
            <li>Say why a 5 GHz qubit must be colder than about 50 mK.</li>
            <li>Compute Johnson noise, and read a spectrum and an Allan deviation.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-densities') && (
      <Part
        id="part-densities"
        index={1}
        eyebrow="Densities"
        title="Probability as an area"
        lede="If a reading can be any number in a range, what is the chance of one exact value? Zero. Ranges have probabilities, and a density says how much."
      >
        <Split>
        <div>
        <Prose>
          <p>
            A random variable is a number whose value is set by chance: the
            next reading of a voltage, or the time until an excited atom
            decays. The <LessonLink id="probability_for_quantum" /> lesson
            used variables with a list of outcomes, such as 0 and 1. Here the
            variable X is continuous: it can take any value in a range.
          </p>
          <p>
            For a continuous variable, the chance of hitting one exact value
            is zero. There are too many values for each to get a share. What
            has a probability is a range. A probability density f(x) gives
            it: the probability that X lands between a and b is the area
            under f from a to b.
          </p>
          <MathText value="\begin{gathered} P(a < X < b) \;=\; \int_a^b f(x)\,dx \\ \int_{-\infty}^{\infty} f(x)\,dx = 1 \end{gathered}" display />
          <p>
            The total area is 1 because X lands somewhere. A density is never
            negative, but it can be larger than 1. Only an area is a
            probability, not a height.
          </p>
          <p>
            The mean and variance are the averages from the discrete case,
            with the sum replaced by an integral:
          </p>
          <MathText value="\begin{gathered} \mu = \int x\,f(x)\,dx \\ \sigma^2 = \int (x - \mu)^2 f(x)\,dx \end{gathered}" display />
          <p>
            Our first example is the exponential density f(x) = e<sup>−x</sup> for
            x ≥ 0. It describes the time a qubit in |1⟩ waits before it decays
            to |0⟩, measured in units of its mean lifetime T<sub>1</sub>. Its
            mean is 1 and its variance is 1. <LessonLink id="differential_equations" />{' '}
            derived this exponential as the solution of a decay equation;
            here the same curve becomes a density.
          </p>
          <p>
            Fig. 1 opens on a = 0.0 and b = 2.0, the case the worked example
            below does by hand: P(0.0 &lt; X &lt; 2.0) reads 0.865. Before you
            move anything, guess which is larger, the area from 0 to 1 or the
            area from 1 to 2. Then set b to 1.0 and read 0.632. Set a to 1.0
            and b back to 2.0 and read 0.233. The curve is highest near 0, so
            the first lifetime holds most of the decays.
          </p>
        </Prose>

        <Worked
          title="When does the qubit decay?"
          question="A qubit has T1 = 100 µs, so its decay time in units of T1 has density exp(−x). What is the chance it decays within 200 µs? What is the chance it is still excited after 300 µs?"
          steps={[
            { do: '200 µs is x = 2. P(0 < X < 2) = 1 − exp(−2) = 0.865.', why: 'The area of exp(−x) from 0 to 2.' },
            { do: '300 µs is x = 3. P(X > 3) = exp(−3) = 0.050.', why: 'The area from 3 to infinity.' },
          ]}
          answer={<p>The qubit decays within 200 µs 86.5% of the time and survives past 300 µs 5.0% of the time. Survival falls by a factor e for each T1.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="density"
            label="An exponential density and an area under it"
            caption="The curve is the exponential density, the time to a decay in units of the mean lifetime. Move the a and b sliders: the shaded area is the probability that the decay happens between them, exp(−a) − exp(−b). From 0 to 2 it is 0.865. The curve starts at height 1, but the probability of any single instant is 0."
          >
            <SnDensity />
          </Figure>

          <Takeaway>
            A density f(x) gives probability as area: P(a &lt; X &lt; b) is
            the integral of f from a to b. The total area is 1. A single exact
            value has probability 0.
          </Takeaway>

          <Trap
            claim="A density can never be more than 1."
            truth="It can. Only the area must stay at or below 1. A variable spread evenly over 0 to 0.5 has density 2 there, and area 2 × 0.5 = 1."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="X is uniform on 0 to 1: f(x) = 1 there. Show that its mean is ½ and its variance 1/12."
          answer="Mean: the integral of x from 0 to 1 is ½. The mean of x² is the integral of x², which is ⅓. Variance = ⅓ − ¼ = 1/12, about 0.083."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-gaussian') && (
      <Part
        id="part-gaussian"
        index={2}
        eyebrow="The Gaussian"
        title="The bell curve and the 68, 95, 99.7 rule"
        lede="How much of a measurement lands near its mean? For the density that turns up in almost every measurement, the answer depends only on how many standard deviations you go out."
      >
        <Split>
        <div>
        <Prose>
          <p>
            The Gaussian, or normal, density with mean μ and standard
            deviation σ is
          </p>
          <MathText value="\begin{aligned} f(x) \;&=\; \frac{1}{\sigma\sqrt{2\pi}} \\ &\quad\times\, \exp\!\left(-\frac{(x-\mu)^2}{2\sigma^2}\right) \end{aligned}" display />
          <p>
            It is symmetric about μ, and σ sets its width. Every Gaussian is
            the same shape once you measure distance from the mean in units
            of σ. That distance is the z-score:
          </p>
          <MathText value="z \;=\; \frac{x - \mu}{\sigma}" display />
          <p>
            The area within k standard deviations of the mean is the same for
            every Gaussian. It is written with the error function, erf, which
            is tabulated and built into every numerical library:
          </p>
          <MathText value="P(|z| < k) \;=\; \operatorname{erf}\!\left(k/\sqrt{2}\right)" display />
          <p>
            For k = 1, 2 and 3 this gives 0.683, 0.954 and 0.997. That is the
            68, 95, 99.7 rule. The exact factor for 95% is 1.96, which is why
            the <LessonLink id="probability_for_quantum" /> lesson rounded it
            to two.
          </p>
          <p>
            Fig. 2 opens at k = 1.0: Inside μ ± 1.0σ reads 0.6827. Going out
            from 1σ to 2σ adds about 27 points of probability. Predict how
            many going from 2σ to 3σ adds, then step k to 2.0 and read
            0.9545, and to 3.0 and read 0.9973. Only about 4 more: the tails
            thin out so fast that each extra σ buys less. A misread, in the
            worked example below, is one of those thin tails.
          </p>
        </Prose>

        <Worked
          title="Readout error from two Gaussians"
          question="A qubit readout produces a voltage. For a qubit in |0⟩ it is Gaussian with mean 0; for |1⟩, mean 4; both with σ = 1. Readings above 2 are called 1. How often is a qubit in |0⟩ misread?"
          steps={[
            { do: 'The threshold 2 is z = (2 − 0)/1 = 2 standard deviations above the |0⟩ mean.', why: 'The z-score.' },
            { do: 'P(z > 2) = (1 − 0.954)/2 = 0.023.', why: 'Outside ±2σ is 4.6%, half of it on each side.' },
            { do: 'By symmetry a qubit in |1⟩ is misread with the same 0.023.', why: 'Its mean is also 2σ from the threshold.' },
          ]}
          answer={<p>Each state is misread 2.3% of the time. Separating the two peaks by more standard deviations is how a better readout lowers its error.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="gaussian"
            label="The Gaussian and the band μ ± kσ"
            caption="The curve is a Gaussian with mean μ and standard deviation σ. The shaded band runs from μ − kσ to μ + kσ, and the number in it is the probability inside. Move the k slider: 68.3% at k = 1, 95.4% at k = 2, 99.7% at k = 3. The tails outside 3σ hold only 0.3%."
          >
            <SnGaussian />
          </Figure>

          <Takeaway>
            A Gaussian is fixed by μ and σ. z = (x − μ)/σ. 68.3% lies within
            1σ, 95.4% within 2σ, 99.7% within 3σ, and 95% exactly within
            1.96σ.
          </Takeaway>

          <RealWorld title="Readout on real hardware">
            A superconducting qubit is read by a microwave signal whose two
            quadratures land in two Gaussian clouds, one for each state. The{' '}
            <LessonLink id="running_on_hardware" /> lesson measures the
            resulting readout error and corrects counts for it.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="If the two readout peaks were 6σ apart with the threshold halfway, how often would a qubit in |0⟩ be misread?"
          answer="The threshold is 3σ from each mean. P(z > 3) = (1 − 0.9973)/2 = 0.00135, or roughly 1 in 740. Rounding the band to 0.997 first would give 0.0015, so keep the fourth figure here."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-sums') && (
      <Part
        id="part-sums"
        index={3}
        eyebrow="Sums and averages"
        title="Variances add; averages settle as σ/√n"
        lede="If one reading has a spread σ, how good is the average of a hundred? Most quantities you report are sums or averages, and their spread follows two short rules."
      >
        <Split>
        <div>
        <Prose>
          <p>
            Two random variables are independent when the value of one tells
            you nothing about the other. For any two variables, the mean of a
            sum is the sum of the means. For independent variables, the
            variance of a sum is also the sum of the variances:
          </p>
          <MathText value="\mu_{X+Y} = \mu_X + \mu_Y, \qquad \sigma^2_{X+Y} = \sigma^2_X + \sigma^2_Y" display />
          <p>
            Standard deviations do not add. They combine like the sides of a
            right triangle: errors of 3 and 4 give a total of √(9 + 16) = 5,
            not 7. This is called adding in quadrature.
          </p>
          <p>
            Now average n independent readings, each with mean μ and standard
            deviation σ. The sum has variance nσ². Dividing by n divides the
            variance by n², so the mean has standard deviation σ/√n. As n
            grows the average settles on μ. This is the law of large numbers
            for averages; the error bar √(p(1 − p)/N) on a frequency was the
            special case of a 0 or 1 reading.
          </p>
          <p>
            When the readings are Gaussian, the average x̄ lies within
            1.96σ/√n of μ 95% of the time. Turned around, the range
          </p>
          <MathText value="\bar{x} \;\pm\; 1.96\,\frac{\sigma}{\sqrt{n}}" display />
          <p>
            is a 95% confidence interval for μ. The interval is what is
            random: if you repeat the whole experiment many times, about 95%
            of the intervals you draw contain the true value. This is how{' '}
            <LessonLink id="measurement" /> turns a run of shots into a
            probability with an error bar.
          </p>
          <p>
            Fig. 3 opens at n = 25: Half width 1.96σ/√n reads 0.078 and
            Intervals covering 5.00 reads 19 of 20, the interval of the
            worked example below. Before you press n = 100, predict the half
            width. It reads 0.039: four times the readings, half the width.
            Press n = 4 and it grows to 0.196. Now press New repeats a few
            times and count the misses. They come and go, about one in
            twenty, at every n: a larger n makes each interval narrower, not
            more often right.
          </p>
        </Prose>

        <Worked
          title="An average and its interval"
          question="Twenty-five readings, each with σ = 0.20, average to x̄ = 5.02. Give the 95% interval. How many readings would make it half as wide?"
          steps={[
            { do: 'σ/√n = 0.20/5 = 0.04.', why: 'The spread of the mean.' },
            { do: 'Half width 1.96 × 0.04 = 0.078.', why: '95% of a Gaussian is within 1.96σ.' },
            { do: 'Interval 5.02 ± 0.078, from 4.94 to 5.10.', why: 'x̄ plus and minus the half width.' },
            { do: 'Half the width needs √n twice as large: n = 100.', why: 'The width goes as one over √n.' },
          ]}
          answer={<p>4.94 to 5.10. Halving it takes four times the readings, 100.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="intervals"
            label="Twenty 95% confidence intervals"
            caption="Twenty repeats of one experiment: average n readings of a quantity whose true value is 5.00 (dashed), each reading with σ = 0.20. Each row is one repeat's mean and its interval. At n = 25 the half width is 0.078 and 19 of the 20 intervals cross 5.00; the miss is hollow. Larger n narrows every interval, and about 1 in 20 still misses."
          >
            <SnIntervals />
          </Figure>

          <Takeaway>
            Means add. For independent variables variances add, so σ values
            add in quadrature. The mean of n readings has spread σ/√n, and
            x̄ ± 1.96σ/√n is a 95% confidence interval.
          </Takeaway>

          <Trap
            claim="A 95% interval has a 95% chance of containing μ after you compute it."
            truth="μ is fixed, so a given interval either contains it or not. The 95% describes the method: of many intervals drawn this way, about 95% contain μ, as Fig. 3 shows."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A voltage is the sum of a signal error with σ = 6 µV and an independent amplifier error with σ = 8 µV. What is the σ of the total?"
          answer="√(36 + 64) = √100 = 10 µV. Not 14: independent errors add in quadrature."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-clt') && (
      <Part
        id="part-clt"
        index={4}
        eyebrow="Central limit"
        title="Why so much noise is Gaussian"
        lede="Why is so much noise Gaussian, when the things that cause it are not? Add up enough independent pieces and the total is Gaussian, whatever the pieces look like."
      >
        <Split>
        <div>
        <Prose>
          <p>
            Take n independent variables, all with the same distribution, with
            mean μ and a finite variance σ². Their sum S has mean nμ and
            standard deviation σ√n, by part 03. The central limit theorem
            adds a statement about its shape. As n grows, the standardised sum
          </p>
          <MathText value="Z \;=\; \frac{S - n\mu}{\sigma\sqrt{n}}" display />
          <p>
            approaches the standard Gaussian, with mean 0 and σ = 1. The
            starting distribution can be lopsided, flat, or have only two
            values. Only the mean and variance survive the adding.
          </p>
          <p>
            One measure of lopsidedness is the skewness, the mean of z³. A
            Gaussian has skewness 0. The exponential has skewness 2, and a sum
            of n of them has 2/√n, so 0.37 at n = 30. In Fig. 4 the sampled
            skewness falls from 2.03 at n = 1 to 0.36 at n = 30, and the
            fraction inside ±1 falls from 0.869 to 0.692, close to the
            Gaussian&apos;s 0.683.
          </p>
          <p>
            This is why measured noise is so often Gaussian. A voltage
            fluctuation is the sum of many small kicks from many electrons. A
            readout signal averages many photons. Each kick need not be
            Gaussian; their sum is. That is why the two readout clouds of
            part 02 are Gaussian.
          </p>
          <p>
            Fig. 4 opens on the Exponential base at n = 1: Inside ±1 reads
            0.869 and Skewness reads 2.03. Predict which base gets closer to
            the Gaussian&apos;s 0.683 at n = 5, Exponential or Uniform. Step n
            through 2, 5 and 30 for each. Exponential reads 0.736, 0.703,
            0.692; Uniform reads 0.644, 0.677, 0.685, closer at every step,
            because it starts symmetric and has only its flatness to lose.
          </p>
        </Prose>

        <Worked
          title="Twelve uniform numbers"
          question="Add 12 independent numbers, each uniform on 0 to 1 (mean ½, variance 1/12). Give the mean and σ of the sum, and estimate the chance the sum is above 8."
          steps={[
            { do: 'Mean = 12 × ½ = 6.', why: 'Means add.' },
            { do: 'Variance = 12 × 1/12 = 1, so σ = 1.', why: 'Variances of independent terms add.' },
            { do: '8 is z = (8 − 6)/1 = 2. P(z > 2) ≈ 0.023.', why: 'The sum is close to Gaussian by the central limit theorem.' },
          ]}
          answer={<p>Mean 6, σ = 1, and about a 2.3% chance of exceeding 8. Old random number libraries used this very sum, minus 6, as a quick approximate Gaussian with mean 0 and σ = 1.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="clt"
            label="Sums of n draws against the Gaussian"
            caption="Bars: 10,000 seeded sums of n draws from the chosen distribution, shifted by nμ and divided by σ√n. Curve: the standard Gaussian. The figure opens on Exponential at n = 1: the bars are lopsided, with skewness 2.03. Step n up to 30: the bars settle on the curve and the skewness falls to 0.36. Uniform gets there faster because it starts symmetric."
          >
            <SnClt />
          </Figure>

          <Takeaway>
            A sum of n independent, identically distributed terms with finite
            variance is close to Gaussian, with mean nμ and standard
            deviation σ√n, and closer as n grows.
          </Takeaway>

          <Trap
            claim="With enough readings, each reading becomes Gaussian."
            truth="The readings keep their own distribution. It is the sum, or the average, that becomes Gaussian. A decay time stays exponential however many you record."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="What are the mean and σ of a sum of 48 numbers, each uniform on 0 to 1?"
          answer="Mean 48 × ½ = 24. Variance 48 × 1/12 = 4, so σ = 2."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-boltzmann') && (
      <Part
        id="part-boltzmann"
        index={5}
        eyebrow="Boltzmann and Gibbs"
        title="Temperature sets the odds of every level"
        lede="Does a qubit cooled to 20 mK start in |0⟩ every time? A system in contact with its surroundings does not sit in one state. Temperature decides how likely each state is."
      >
        <Split>
        <div>
        <Prose>
          <p>
            Put a small system, such as a qubit, in contact with a large one
            at temperature T, such as the metal plate it is mounted on. After
            a while they reach thermal equilibrium: the averages stop
            changing. The system is then in state i, with energy E<sub>i</sub>,{' '}
            with the Boltzmann probability
          </p>
          <MathText value="p_i \;=\; \frac{e^{-E_i/kT}}{Z}, \qquad Z \;=\; \sum_i e^{-E_i/kT}" display />
          <p>
            Here k = 1.380649 × 10⁻²³ J/K is Boltzmann&apos;s constant, so kT
            is an energy. The sum Z, the partition function, makes the
            probabilities add to 1. A state kT above another is e ≈ 2.7 times
            less likely.
          </p>
          <p>
            The thermal average of any quantity A is its Gibbs average, the
            mean over these probabilities:
          </p>
          <MathText value="\langle A \rangle \;=\; \frac{1}{Z}\sum_i A_i\, e^{-E_i/kT}" display />
          <p>
            A qubit has two levels a gap hf apart, where h is Planck&apos;s
            constant and f the qubit frequency. For f = 5 GHz, hf/k is 0.240 K.
            The excited probability is 1/(1 + e<sup>hf/kT</sup>). A resonator
            has a ladder of levels n hf, one per photon. Its Gibbs average
            photon number sums a geometric series:
          </p>
          <MathText value="\langle n \rangle \;=\; \frac{1}{e^{hf/kT} - 1}" display />
          <p>
            Fig. 5 opens at 100 mK: hf/kT reads 2.40, Z reads 1.100 and ⟨n⟩
            reads 0.100. Predict what halving the temperature does to ⟨n⟩:
            does it halve, or fall much further? Choose 50 mK. hf/kT doubles
            to 4.80 and ⟨n⟩ falls to 0.008, more than ten times lower,
            because the Boltzmann factor is exponential. Choose 1 K and Z
            reads 4.687: the photons spread over many levels. The worked
            example below does the same sum for a qubit, which has only two
            levels.
          </p>
        </Prose>

        <Worked
          title="A qubit at 20 mK and at room temperature"
          question="A qubit at f = 5 GHz is in equilibrium at 20 mK. What is the probability it is in its excited state? What would it be at 300 K?"
          steps={[
            { do: 'hf/k = 6.626 × 10⁻³⁴ × 5 × 10⁹ / 1.381 × 10⁻²³ = 0.240 K.', why: 'The gap as a temperature.' },
            { do: 'At 20 mK, hf/kT = 0.240/0.020 = 12.0.', why: 'Ratio of gap to thermal energy.' },
            { do: 'p(excited) = 1/(1 + e¹²) = 6.2 × 10⁻⁶.', why: 'Boltzmann, two levels.' },
            { do: 'At 300 K, hf/kT = 0.0008 and p(excited) = 0.4998.', why: 'The two levels are almost equally likely.' },
          ]}
          answer={<p>At 20 mK the qubit starts in |0⟩ all but 6 times in a million. At room temperature it would be a fair coin, and useless as a qubit.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="boltzmann"
            label="Thermal populations of a 5 GHz resonator"
            caption="The ladder of a 5 GHz resonator: level n holds n photons. Each bar is the probability exp(−n hf/kT)/Z of that level. At 20 mK hf/kT is 12.0 and the bottom level holds everything. At 100 mK the first level holds 0.083 and the mean photon number is 0.100. By 1 K many levels share the probability and the mean is 3.7."
          >
            <SnBoltzmann />
          </Figure>

          <Takeaway>
            p = exp(−E/kT)/Z. A qubit is cold when kT is well below hf: for
            5 GHz, hf/k = 0.240 K, so the qubit must sit far below that, in a
            dilution refrigerator at about 10 to 20 mK.
          </Takeaway>

          <RealWorld title="Why the fridge">
            The <LessonLink id="cryogenics_and_control" /> lesson shows the
            refrigerator that holds a chip near 10 mK. A real qubit often looks
            warmer than the plate it sits on, because heat and stray radiation
            reach it through its wiring.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="A two-level system has Boltzmann factors 1 and 0.25 for its lower and upper level. What is the probability of the upper level?"
          answer="Z = 1 + 0.25 = 1.25, so p(upper) = 0.25/1.25 = 0.2."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-fluctuations') && (
      <Part
        id="part-fluctuations"
        index={6}
        eyebrow="Thermal fluctuations"
        title="Equipartition, and noise in every resistor"
        lede="Where does a voltage come from across a resistor that carries no current? Temperature is not only an average energy. It is a fluctuation, and in a circuit it shows up as a noise voltage."
      >
        <Split>
        <div>
        <Prose>
          <p>
            When kT is much larger than the level spacing, the levels act like
            a continuum and the Gibbs average takes a simple form, the
            equipartition theorem: every term in the energy that is quadratic
            in a coordinate, such as ½mv² for motion or ½mω²x² for a spring, has mean ½kT. An oscillator
            has two such terms, so its thermal energy is kT.
          </p>
          <p>
            The quantum oscillator agrees when it is hot. Its mean energy is
            hf(⟨n⟩ + ½). For 5 GHz at 300 K this is 1.000 kT, as equipartition
            says. At 20 mK the thermal part ⟨n⟩hf is only 6 × 10⁻⁶ hf.
            Equipartition fails when kT is below hf, which is the regime
            qubits are built to live in.
          </p>
          <p>
            Thermal energy is not steady. It fluctuates, and those
            fluctuations are noise. In a resistor R the electrons move
            randomly, and their motion makes a random voltage across its
            ends. Johnson measured it and Nyquist derived it in 1928. In a
            bandwidth Δf its root mean square value is
          </p>
          <MathText value="V_{\text{rms}} \;=\; \sqrt{4kTR\,\Delta f}" display />
          <p>
            The voltage is Gaussian, because it is the sum of many electron
            motions. Its variance grows in proportion to T, to R and to the
            bandwidth Δf. The formula is the classical limit, which holds
            while hf is well below kT for every frequency in the band.
          </p>
          <p>
            Fig. 6 opens at 300 K in 1 MHz: V<sub>rms</sub> reads 0.91 µV,
            the answer of the worked example below. Predict the 4 K reading
            before you choose it: V<sub>rms</sub> goes as √T, so about
            √(4/300) of 0.91 µV. Choose 4 K and read 0.11 µV. Choose 20 mK and
            read 7.4 nV, more than a hundred times below room temperature.
            This is the noise the cold stages in{' '}
            <LessonLink id="cryogenics_and_control" /> keep away from the chip.
          </p>
        </Prose>

        <Worked
          title="Noise in a 50 Ω line"
          question="Find the Johnson noise of a 50 Ω resistor at 300 K over a 1 MHz bandwidth, and at 4 K."
          steps={[
            { do: '4kTRΔf = 4 × 1.381 × 10⁻²³ × 300 × 50 × 10⁶ = 8.28 × 10⁻¹³ V².', why: 'The mean squared voltage.' },
            { do: 'V rms = √(8.28 × 10⁻¹³) = 0.91 µV.', why: 'The square root.' },
            { do: 'At 4 K: 0.91 µV × √(4/300) = 0.11 µV.', why: 'V rms goes as √T.' },
          ]}
          answer={<p>0.91 µV at room temperature, 0.11 µV at 4 K. Qubit control lines pass through cold attenuators for this reason: a warm 50 Ω source would send its thermal noise down to the chip.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="johnson"
            label="Johnson noise across 50 Ω"
            caption="One seeded trace of Gaussian noise, scaled to the rms voltage √(4kTRΔf) for a 50 Ω resistor, on a fixed scale of ±30 µV. The shaded band is ± one rms. At 300 K in 1 MHz the rms is 0.91 µV. Cool to 4 K and it drops to 0.11 µV. Widen the band to 100 MHz and it grows ten times, to 9.1 µV."
          >
            <SnJohnson />
          </Figure>

          <Takeaway>
            Equipartition: ½kT per quadratic term when kT ≫ hf. Johnson noise:
            V rms = √(4kTRΔf), Gaussian, growing as √T, √R and √Δf.
          </Takeaway>

          <Trap
            claim="A resistor with no current through it is silent."
            truth="Johnson noise needs no current. It comes from the thermal motion of the electrons and is there in any resistor above absolute zero."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="You widen the measurement bandwidth from 1 MHz to 100 MHz. By what factor does the Johnson noise voltage grow?"
          answer="By √100 = 10. The power grows a hundred times, the rms voltage ten times."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-noise') && (
      <Part
        id="part-noise"
        index={7}
        eyebrow="Characterising noise"
        title="Which noise, and how long to average?"
        lede="Two noise records have the same spread. Which one gets better if you average longer? Two tools tell them apart."
      >
        <Split>
        <Prose>
          <p>
            A noise record is a list of readings y<sub>1</sub>, y<sub>2</sub>, …,
            here one a second. The power spectral density S(f) splits its
            variance by frequency: the area under S between two frequencies
            is the variance contributed by fluctuations in that band. Johnson
            noise has the same S at every frequency, 4kTR. Noise with a flat
            spectrum is called white.
          </p>
          <p>
            Many sources are not white. Flicker noise has S proportional to
            1/f: more power in slow wandering. It appears in amplifiers and in
            the defects near a qubit. A random walk adds a new independent
            step each second, and its spectrum falls as 1/f². On log axes the
            three are straight lines of slope 0, −1 and −2.
          </p>
          <p>
            Fig. 7 opens on White: Fitted slope reads −0.04 against an Ideal
            of 0. Before you choose Flicker (1/f), look at the trace and
            predict whether you could tell it from white noise by eye. Choose
            it and the slope reads −1.11; choose Random walk and it reads
            −1.99. The traces can look alike at a glance; the slopes cannot.
          </p>
        </Prose>

        <Figure
          id="spectrum"
          label="Three noises and their spectra"
          caption="Choose a noise kind. Top: the first 512 seconds of one seeded record of 4,096 readings. Bottom: its power spectral density on log axes, with the fitted slope dashed. White fits a slope of −0.04, close to 0. Flicker fits −1.11 and the random walk −1.99. The traces look alike at a glance; the slopes do not."
        >
          <SnSpectrum />
        </Figure>
        </Split>

        <Split>
        <div>
        <Prose>
          <p>
            The second tool asks the practical question directly. Average the
            record over blocks of length τ, and compare each block average
            with the next. The Allan deviation is
          </p>
          <MathText value="\sigma_A(\tau) \;=\; \sqrt{\tfrac{1}{2}\big\langle (\bar{y}_{k+1} - \bar{y}_k)^2 \big\rangle}" display />
          <p>
            For white noise of standard deviation σ it is σ/√τ, the
            averaging of part 03. For flicker noise it stays flat: averaging
            longer does not help. For a random walk it grows as √τ: the longer
            you average, the further the value has moved. The ordinary
            standard deviation cannot show this, because for drifting noise it
            keeps growing with the length of the record.
          </p>
          <p>
            Fig. 8 opens on Qubit drift: At τ = 1 s reads 2.01 kHz and Lowest
            reads 0.232 kHz at 128 s, the point the worked example below
            estimates by hand. Before you choose the pure noises, predict
            which one rises from the very first point. Choose White: Fitted slope, 4
            to 256 s reads −0.53, against an Ideal of −0.5. Flicker reads
            −0.06, flat. Random walk reads 0.44: it rises from τ = 1 s, so
            for it the shortest average is the best one.
          </p>
        </Prose>

        <Worked
          title="How long to average a drifting qubit"
          question="A qubit frequency is measured once a second by a Ramsey experiment. Each reading has white noise of 2 kHz, and the frequency also wanders as a random walk of 0.02 kHz a second. Roughly how long should you average?"
          steps={[
            { do: 'White part: σA = 2/√τ kHz.', why: 'White noise averages down.' },
            { do: 'Walk part: σA ≈ 0.02 √(τ/3) kHz.', why: 'A random walk grows as √τ.' },
            { do: 'Equal when 2/√τ = 0.02 √(τ/3), so τ = √3 × 2/0.02 = 173 s.', why: 'Below this white noise dominates, above it the drift does.' },
            { do: 'There each part is 0.15 kHz, about 0.21 kHz together.', why: 'Independent parts add in quadrature.' },
          ]}
          answer={<p>Average for about 3 minutes. The seeded record in Fig. 8 bottoms out at 0.232 kHz at τ = 128 s, the closest point it computes. Averaging longer makes the estimate worse.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="allan"
            label="The Allan deviation"
            caption="The Allan deviation of the same records against the averaging time τ, on log axes. White falls with slope −½, flicker is flat, the random walk rises with slope +½. Qubit drift (2 kHz white noise on a 0.02 kHz walk) starts at 2.01 kHz at 1 s, falls, and bottoms out at 0.232 kHz at 128 s; the dashed lines are its two parts."
          >
            <SnAllan />
          </Figure>

          <Takeaway>
            Spectrum slopes 0, −1, −2 mean white, flicker, random walk. The
            Allan deviation falls as τ to the −½ for white noise, is flat for
            flicker and rises as τ to the +½ for a walk. Its minimum is the
            best averaging time.
          </Takeaway>

          <RealWorld title="Drifting qubits">
            Qubit frequencies wander as nearby defects change state, which
            is why devices are recalibrated regularly. The{' '}
            <LessonLink id="ramsey_interferometry" /> lesson measures a
            frequency the way this example assumes.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="White frequency noise gives an Allan deviation of 4 kHz at τ = 1 s. What should it be at τ = 100 s?"
          answer="4/√100 = 0.4 kHz. White noise averages down as one over √τ."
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
        lede="Can you name the rule or figure behind each claim before you read it? Seven claims, each next to its support."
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
            Densities give probability as area. Averages settle as σ/√n and
            sums become Gaussian. Temperature sets Boltzmann probabilities and
            Johnson noise. A spectrum and an Allan deviation say which noise
            you have and how long to average.
          </Takeaway>

          <SelfCheck
            question="Readings have σ = 0.5 kHz of white noise. How many must you average for a 95% interval of ±0.1 kHz?"
            answer="1.96 × 0.5/√n = 0.1 gives √n = 9.8, so n = 96.04: 97 readings."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here, and so does Mathematical Methods for Quantum Technologies. The lab below sums random numbers until they turn Gaussian, sets a qubit&apos;s temperature, and measures the spectrum and Allan deviation of three kinds of noise. The course capstone, the <Link to="/projects/statevector-simulator-from-scratch" className="lesson-link">statevector simulator project</Link>, puts the course&apos;s algebra and its sampling to work: complex amplitudes, kets, matrices, tensor products and shots with error bars.</>}
        settled={[
          'Turn a density into a probability, and use the 68, 95, 99.7 rule.',
          'Add independent errors in quadrature and put a 95% interval on an average.',
          'Say why sums of many small effects are Gaussian.',
          'Compute Boltzmann probabilities, a partition function and a Gibbs average.',
          'Compute Johnson noise, and read a spectrum and an Allan deviation.',
        ]}
        deferred={[
          {
            k: 'Where it is used',
            v: <>The <LessonLink id="cryogenics_and_control" /> lesson budgets thermal photons and wiring heat, the <LessonLink id="noise_model" /> lesson turns noise into gate errors, and the <LessonLink id="quantum_limits" /> lesson asks how small an error bar quantum mechanics allows.</>,
          },
          {
            k: 'Further reading',
            v: 'E. Kreyszig, Advanced Engineering Mathematics: Sections 24.5 to 24.8 (random variables, mean and variance, the normal distribution) and 25.3 (confidence intervals). G. B. Arfken and H. J. Weber, Mathematical Methods for Physicists: the chapter on probability and statistics. J. B. Johnson and H. Nyquist, Physical Review 32 (1928), for thermal noise; D. W. Allan, Proceedings of the IEEE 54 (1966), for the Allan variance.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

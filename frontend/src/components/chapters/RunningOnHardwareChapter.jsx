import { Link } from 'react-router-dom'
import MathText from '../MathText.jsx'
import SectionRail from '../SectionRail.jsx'
import LessonLink from '../LessonLink.jsx'
import SeeIn3D from './SeeIn3D.jsx'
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
import RunShotNoise from './figures/RunShotNoise.jsx'
import RunEstimator from './figures/RunEstimator.jsx'
import RunConfusion from './figures/RunConfusion.jsx'
import RunMitigation from './figures/RunMitigation.jsx'
import RunCalibration from './figures/RunCalibration.jsx'
import RunPrediction from './figures/RunPrediction.jsx'
import RunJudge from './figures/RunJudge.jsx'
import './chapters.css'

/**
 * Shots, Readout Mitigation, a Real Run: the third lesson of the Compiling and
 * Running on Real Hardware course.
 *
 * The two lessons before it turned a circuit into native gates and placed it
 * on a chip. This one is about what comes back: a histogram of N shots, its
 * error bars, the readout errors that bias it and the matrix that undoes
 * them, then a device calibration used to choose qubits and to predict the
 * histogram before the job is sent, and how to judge the result against that
 * prediction. The app's real path to IBM hardware (the Sandbox's hardware run
 * panel, /api/hardware) is explained and pointed at, not rebuilt.
 *
 * Eight parts on four pages:
 *  - 01 shot noise: √(p(1 − p)/N), ±0.016 at p = 0.5 and N = 1,000.
 *  - 02 estimators: ⟨Z⟩ and ⟨ZZ⟩ from counts, with their errors.
 *  - 03 the confusion matrix, per qubit and as a tensor product.
 *  - 04 mitigation: M⁻¹, negative entries, the nearest probability vector.
 *  - 05 reading a calibration and choosing a chain (bestChain).
 *  - 06 predicting a Bell run on the snapshot.
 *  - 07 the job's life, judging a result, and the free daily run.
 *  - 08 the chapter on one page.
 *
 * Every number comes from lib/quantum/readoutMitigation.js and the trimmed
 * snapshot in lib/quantum/deviceSnapshot.js; RunningOnHardwareChapter.test.jsx
 * pins them. The snapshot is saved calibration in realistic ranges, not a live
 * reading, and the prose says so wherever it quotes it.
 */

const FIGURES = ['shots', 'estimator', 'confusion', 'mitigation', 'calibration', 'prediction', 'judge']

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="gate_decomposition" /> and <LessonLink id="transpilation_and_routing" />: native gates, layout and routing. Measurement and Bell states from the first course.</> },
  { k: 'Figures', v: '7, each computed from the counts or the calibration it shows' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'A run of N shots estimates each probability p with standard error √(p(1 − p)/N). Halving the error costs four times the shots.', rests: 'Each shot is an independent yes or no with chance p: a binomial count (Fig. 1). At p = 0.5 and N = 1,000 the error is ±0.016.' },
  { claim: '⟨Z⟩ = (N0 − N1)/N, with error √((1 − ⟨Z⟩²)/N). A parity ⟨ZZ⟩ counts even bitstrings as +1 and odd ones as −1.', rests: 'An average of ±1 outcomes has variance 1 − ⟨Z⟩² (Fig. 2).' },
  { claim: <>Readout errors form a confusion matrix M with p<sub>measured</sub> = M p<sub>true</sub>. For independent qubits M is a tensor product of 2×2 matrices.</>, rests: 'Each column is measured by preparing a basis state and counting what is read (Fig. 3).' },
  { claim: 'Applying M⁻¹ removes the readout bias, enlarges the error bars, and can leave negative entries; the nearest probability vector fixes those.', rests: 'For one qubit, p0 = (p̂0 − P(0|1)) / (1 − P(1|0) − P(0|1)) (Fig. 4).' },
  { claim: 'A calibration lists T1, T2, gate errors and readout error per qubit. Choose qubits along the lowest-error couplers, and check their readout.', rests: 'bestChain on the snapshot can pick a poor reader, as on ibm_fez (Fig. 5).' },
  { claim: 'Gate and readout errors from the calibration predict a run. Readout mitigation removes the readout part only.', rests: 'On ibm_torino the Bell prediction is 0.4905 for 00 and 11, 0.0095 for 01 and 10; mitigation leaves 0.4996 (Fig. 6).' },
  { claim: 'Judge a run by its total variation distance from the prediction, against what shot noise alone gives, and by two-sigma bands per outcome.', rests: 'Shot noise alone puts a 1,024-shot run about 0.015 from the Bell prediction it was drawn from (Fig. 7).' },
]

export default function RunningOnHardwareChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('running_on_hardware', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="running_on_hardware"
        title="Shots, Readout Mitigation, a Real Run"
        lede="A simulator can hand you exact probabilities. A chip hands you a histogram: N repetitions of the circuit, each read once, some read wrong. This chapter is about turning that histogram into numbers with honest error bars, correcting the readout, and predicting the result before you spend a run."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Give the error bar on a probability or an expectation value measured with N shots.</li>
            <li>Say how many shots a target error needs.</li>
            <li>Build a confusion matrix from calibration runs, and invert it to mitigate readout errors.</li>
            <li>Read a device calibration and choose qubits from it.</li>
            <li>Predict a run's histogram from the calibration, and judge a real result against that prediction.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-shots') && (
      <Part
        id="part-shots"
        index={1}
        eyebrow="Shot noise"
        title="A run is N shots, and N sets the error bar"
        lede="A quantum computer does not return probabilities. It runs the circuit N times, reads every qubit each time, and returns how often each bitstring came up."
      >
        <Split>
        <Prose>
          <p>
            One execution of a circuit, ending in a measurement of every
            qubit, is called a shot. A run is N shots. The device returns
            counts: for each bitstring, the number of shots that produced it.
            A Bell pair run with N = 1,000 might return 00: 507, 11: 493.
          </p>
          <p>
            The probability of an outcome is estimated by its share of the
            shots. If the outcome has true probability p and appeared k times,
            the estimate is
          </p>
          <MathText value="\hat p \;=\; \frac{k}{N}" display />
          <p>
            Each shot is an independent trial that gives the outcome with
            chance p. So k follows a binomial distribution, and its spread
            gives the standard error of p̂, the typical size of the gap
            between p̂ and p:
          </p>
          <MathText value="\sigma(\hat p) \;=\; \sqrt{\frac{p(1 - p)}{N}}" display />
          <p>
            At p = 0.5 and N = 1,000 this is 0.0158, so a Bell pair's 00 share
            will usually land within about ±0.016 of 0.5. The error falls as
            one over the square root of N. To halve it you need four times the
            shots. In practice p is unknown, so p̂ is put in its place.
          </p>
        </Prose>

        <Figure
          id="shots"
          label="Standard error against shots"
          caption="Choose p and the shot count N. The curve is √(p(1 − p)/N) on a logarithmic shot axis; the filled dot is your N and the open dot is 4N, where the error is half as large. At p = 0.5 and 1,000 shots the error is ±0.0158; ±0.01 needs 2,500 shots."
        >
          <RunShotNoise />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Shots for a target error"
          question="You want P(00) of a Bell pair, about 0.5, to within a standard error of 0.01. How many shots? And for an outcome near p = 0.1?"
          steps={[
            { do: 'Solve √(p(1 − p)/N) = 0.01 for N: N = p(1 − p)/0.01².', why: 'Square both sides.' },
            { do: 'p = 0.5: N = 0.25/0.0001 = 2,500.', why: 'p(1 − p) is largest at p = 0.5.' },
            { do: 'p = 0.1: N = 0.09/0.0001 = 900.', why: 'A rare outcome has a smaller absolute spread.' },
          ]}
          answer={<p>2,500 shots for p near 0.5 and 900 near 0.1. Going from ±0.01 to ±0.005 would need four times as many: 10,000 at p = 0.5.</p>}
        />

        <Rail>
          <Takeaway>
            A run of N shots estimates p with standard error √(p(1 − p)/N):
            ±0.016 at p = 0.5 and N = 1,000. Halving the error costs four times
            the shots.
          </Takeaway>

          <Trap
            claim="If two runs disagree by 0.02 in P(00), the device changed between them."
            truth="Two 1,000-shot estimates of p = 0.5 each wander by about ±0.016, so their difference wanders by about ±0.022. A gap of 0.02 is ordinary shot noise."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A run of 4,000 shots gives P(0) = 0.5. What is its standard error?"
          answer="√(0.25/4,000) = 0.0079: half of the 0.0158 at 1,000 shots, because there are four times as many shots."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-estimators') && (
      <Part
        id="part-estimators"
        index={2}
        eyebrow="Error bars"
        title="Expectation values from counts"
        lede="Many algorithms want an average of ±1 outcomes rather than a probability. The counts give it, and the same binomial argument gives its error."
      >
        <Split>
        <Prose>
          <p>
            Measuring Z on one qubit gives +1 for the outcome 0 and −1 for the
            outcome 1. The expectation value ⟨Z⟩ is the average of those
            numbers over many shots. With N0 shots reading 0 and N1 reading 1,
          </p>
          <MathText value="\langle Z\rangle \;\approx\; \frac{N_0 - N_1}{N}, \qquad \sigma \;=\; \sqrt{\frac{1 - \langle Z\rangle^2}{N}}" display />
          <p>
            The error follows from the variance of a ±1 outcome, which is
            1 − ⟨Z⟩². It is largest at ⟨Z⟩ = 0, where each shot is a fair coin,
            and zero at ⟨Z⟩ = ±1, where every shot agrees.
          </p>
          <p>
            For two qubits, the parity ⟨ZZ⟩ multiplies the two ±1 outcomes. A
            shot counts +1 when the two bits are equal (00 or 11) and −1 when
            they differ (01 or 10). The same formula gives its error. In this
            app, as in Qiskit, a bitstring is written with qubit 0 on the
            right, so 01 means qubit 0 read 1 and qubit 1 read 0. Parity does
            not care about that order, but a single-qubit average does.
          </p>
        </Prose>

        <Figure
          id="estimator"
          label="⟨Z⟩ with its error bar"
          caption="Choose the shot count and the share of shots that read 1. The dot is ⟨Z⟩ = (N0 − N1)/N on the line from −1 to +1 and the shaded box is ±1 standard error. The box is widest near 0 and vanishes at the ends; at 1,000 shots with 12% ones, ⟨Z⟩ = 0.760 ± 0.021."
        >
          <RunEstimator />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="⟨Z⟩ and ⟨ZZ⟩ from counts"
          question="One qubit returns 0: 880, 1: 120. A Bell pair returns 00: 470, 11: 455, 01: 40, 10: 35. Find ⟨Z⟩, ⟨ZZ⟩ and their errors."
          steps={[
            { do: '⟨Z⟩ = (880 − 120)/1,000 = 0.76.', why: 'N0 − N1 over N.' },
            { do: 'σ = √((1 − 0.76²)/1,000) = √(0.4224/1,000) = 0.021.', why: 'The ±1 variance formula.' },
            { do: '⟨ZZ⟩ = (470 + 455 − 40 − 35)/1,000 = 0.85.', why: 'Even parity counts +1, odd −1.' },
            { do: 'σ = √((1 − 0.85²)/1,000) = 0.017.', why: 'The same formula.' },
          ]}
          answer={<p>⟨Z⟩ = 0.760 ± 0.021 and ⟨ZZ⟩ = 0.850 ± 0.017. An ideal Bell pair has ⟨ZZ⟩ = 1; the gap of 0.15 is about nine error bars wide, so it is a real error, not shot noise.</p>}
        />

        <Rail>
          <Takeaway>
            ⟨Z⟩ = (N0 − N1)/N with error √((1 − ⟨Z⟩²)/N). A parity counts equal
            bits as +1 and unequal bits as −1.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="A run of 1,000 shots gives ⟨Z⟩ = 0. What is its error, and how does it compare with the error on P(0)?"
          answer="√(1/1,000) = 0.032. Since ⟨Z⟩ = 2P(0) − 1, its error is twice the 0.016 on P(0) at p = 0.5."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-readout-errors') && (
      <Part
        id="part-readout-errors"
        index={3}
        eyebrow="The confusion matrix"
        title="Readout errors are a matrix you can measure"
        lede="A qubit in |1⟩ is sometimes read as 0, and one in |0⟩ sometimes as 1. The two rates are measured by preparing each state and counting."
      >
        <Split>
        <Prose>
          <p>
            Readout is itself a noisy measurement: the{' '}
            <LessonLink id="superconducting_chip" /> lesson shows how a
            transmon's state shifts a resonator, and{' '}
            <LessonLink id="cryogenics_and_control" /> how that weak signal is
            amplified. Two numbers summarise the result for one qubit. P(1|0)
            is the chance of reading 1 after preparing |0⟩, and P(0|1) the
            chance of reading 0 after preparing |1⟩. P(0|1) is usually the
            larger, because |1⟩ can decay to |0⟩ during the readout.
          </p>
          <p>
            Both are measured directly: prepare |0⟩ many times and count the
            ones, then prepare |1⟩ with an X gate and count the zeros. Put them
            in a matrix M whose column is the prepared state and whose row is
            the reading. This is the confusion matrix:
          </p>
          <MathText value="M \;=\; \begin{pmatrix} 1 - P(1|0) & P(0|1) \\ P(1|0) & 1 - P(0|1) \end{pmatrix}, \qquad p_{\text{measured}} \;=\; M\, p_{\text{true}}" display />
          <p>
            For several qubits, assume each qubit's readout errs independently
            of the others. Then M is the tensor product of the single-qubit
            matrices, M = M₁ ⊗ M₀ for two qubits, and has 2ⁿ rows and columns.
            The assumption fails when one resonator's signal leaks into its
            neighbour's; then the full matrix must be measured.
          </p>
          <p>
            IBM publishes one readout error per qubit, the average of P(1|0)
            and P(0|1). The calibration this app keeps is a snapshot saved on
            2026-09-19 with numbers in realistic ranges. It is not a live
            reading of any device, and every figure here labels it as a
            snapshot. On it, ibm_torino's median readout error is 1.39%. Its qubit q15, the one
            this app picks for a one-qubit circuit, reads wrong 0.29% of the
            time, and its worst qubit 17.44%.
          </p>
        </Prose>

        <Figure
          id="confusion"
          label="The confusion matrix"
          caption="Set P(1|0), P(0|1) and the true chance of 1. The table is M and the bars compare the true distribution with the one the readout reports. With P(1|0) = 0.02 and P(0|1) = 0.05, an even superposition is read as 0: 0.515, 1: 0.485. Each device chip puts the readout error of that snapshot device's best single qubit into both sliders, since IBM reports one number per qubit."
        >
          <RunConfusion />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Two qubits on ibm_torino"
          question="The snapshot's best pair on ibm_torino is q130 (readout error 0.69%) and q131 (1.14%). Taking each error as symmetric, how often is a prepared |00⟩ read correctly?"
          steps={[
            { do: 'M₀ has 1 − 0.0069 = 0.9931 on its diagonal, M₁ has 0.9886.', why: 'Logical qubit 0 sits on q130, qubit 1 on q131.' },
            { do: 'The entry of M = M₁ ⊗ M₀ for 00 read as 00 is 0.9931 × 0.9886.', why: 'Independent readouts multiply.' },
            { do: '0.9931 × 0.9886 = 0.9818.', why: 'Multiply.' },
          ]}
          answer={<p>98.18% of the time. The other 1.82% is spread over 01, 10 and 11, almost all of it on the single flips.</p>}
        />

        <Rail>
          <Takeaway>
            p<sub>measured</sub> = M p<sub>true</sub>, with M[read][prepared]. Each column comes from
            preparing a basis state. Independent qubits give M as a tensor
            product of 2×2 matrices.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="A qubit with P(1|0) = 0.02 and P(0|1) = 0.05 is prepared in |1⟩ for 1,000 shots. About how many shots read 0?"
          answer="About 50: P(0|1) × 1,000. The column of M for |1⟩ is (0.05, 0.95)."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-mitigation') && (
      <Part
        id="part-mitigation"
        index={4}
        eyebrow="Mitigation"
        title="Inverting the matrix, and what it costs"
        lede={<>If p<sub>measured</sub> = M p<sub>true</sub>, then p<sub>true</sub> = M⁻¹ p<sub>measured</sub>. That undoes the readout bias, at a price.</>}
      >
        <Split>
        <Prose>
          <p>
            Readout mitigation applies the inverse matrix to the measured
            distribution. For one qubit the inverse has a closed form. The
            determinant of M is 1 − P(1|0) − P(0|1), and the mitigated P(0) is
          </p>
          <MathText value="p_0 \;=\; \frac{\hat p_0 - P(0|1)}{1 - P(1|0) - P(0|1)}" display />
          <p>
            Two costs come with it. First, the estimate gets noisier. The
            formula divides by a number less than 1, so the shot noise on p̂0
            is divided by it too and the error bar grows. Second, p̂ carries
            shot noise that M did not produce, so M⁻¹ can push an entry below
            zero. A negative probability is not a probability.
          </p>
          <p>
            The usual fix is to replace the result by the nearest probability
            vector in the least squares sense: the vector with nonnegative
            entries summing to 1 that is closest in Euclidean distance. It is
            found by subtracting one constant from every entry and clipping at
            zero (the method Smolin, Gambetta and Smith described in 2012 for
            density matrices).
          </p>
          <p>
            A third cost appears with many qubits. The full M has 2ⁿ × 2ⁿ
            entries, so twenty qubits would need about 10¹² numbers and 2²⁰
            calibration circuits. The tensor product needs only 2n
            numbers, but misses correlated errors. Bravyi, Sheldon, Kandala,
            McKay and Gambetta (2021) model correlated readout errors with a
            few parameters per pair of qubits and apply the inverse without
            ever building the matrix; methods like it are how mitigation
            scales.
          </p>
        </Prose>

        <Figure
          id="mitigation"
          label="M⁻¹ applied to counts"
          caption="With P(1|0) = 0.02 and P(0|1) = 0.05 fixed, choose how many of 1,000 shots read 0. The bars are the raw estimate, M⁻¹ applied to it, and the nearest probability vector, with ±1 standard error. At 600 the mitigated P(0) is 0.5914 with a larger error bar. Drag above 980 and M⁻¹ gives P(1) below zero; below 50 it gives P(0) below zero, and the nearest probability vector clips it."
        >
          <RunMitigation />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Mitigating 600 of 1,000"
          question="With P(1|0) = 0.02 and P(0|1) = 0.05, a run reads 0 on 600 of 1,000 shots. Find the mitigated P(0) and its error. Then do the same for 985 of 1,000."
          steps={[
            { do: 'p0 = (0.600 − 0.05)/(1 − 0.02 − 0.05) = 0.55/0.93 = 0.5914.', why: 'The closed form.' },
            { do: 'Raw error √(0.6 × 0.4/1,000) = 0.0155; mitigated 0.0155/0.93 = 0.0167.', why: 'The same division scales the noise.' },
            { do: 'For 985: p0 = (0.985 − 0.05)/0.93 = 1.0054, so p1 = −0.0054.', why: 'Shot noise put p̂0 above what M allows.' },
            { do: 'The nearest probability vector is (1, 0).', why: 'Subtract 0.0054 from both, then clip at zero.' },
          ]}
          answer={<p>0.5914 ± 0.0167 for the first run, against a raw 0.600 ± 0.0155. The second run's inverse is (1.0054, −0.0054), which clips to (1, 0).</p>}
        />

        <Rail>
          <Takeaway>
            Mitigation is p = M⁻¹ p̂. It removes the readout bias, enlarges the
            error bars, can go negative (clip to the nearest probability
            vector), and as a full matrix costs 2ⁿ × 2ⁿ.
          </Takeaway>

          <Trap
            claim="After readout mitigation the result is free of hardware error."
            truth="M describes only the readout. Errors in the gates happened before the measurement, and M⁻¹ leaves them in place. Part 06 shows how much of a Bell run's error is left after mitigation."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="With P(1|0) = P(0|1) = 0.05, how much does mitigation enlarge a one-qubit error bar?"
          answer="By 1/(1 − 0.05 − 0.05) = 1/0.9, about 11%. With 2% errors on each side it would be 1/0.96, about 4%."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-calibration') && (
      <Part
        id="part-calibration"
        index={5}
        eyebrow="Calibration"
        title="Reading a calibration, and choosing qubits from it"
        lede="A device publishes its error rates, qubit by qubit and coupler by coupler, every day. That table is how you choose where a circuit runs."
      >
        <Split>
        <Prose>
          <p>
            A calibration lists, for each qubit: T1, the time over which |1⟩
            decays to |0⟩; T2, the time over which a superposition loses its
            phase; the error of a one-qubit gate (the √X pulse, called sx); and
            the readout error. For each coupler it lists the error of the
            two-qubit gate (ECR on Eagle chips, CZ on Heron chips). The errors
            are probabilities per gate, measured by randomized benchmarking,
            which the <LessonLink id="benchmarking" /> lesson covers.
          </p>
          <p>
            On the snapshot the medians are: T1 near 200 µs, one-qubit errors
            near 0.04%, two-qubit errors of 0.5% to 0.8%, and readout errors
            near 1.4%. The spread matters more than the median. Every snapshot
            device has at least one qubit with a readout error above 10%, and a
            circuit placed on it will read badly however good the rest are.
          </p>
          <p>
            The transpiler chooses a layout, as the{' '}
            <LessonLink id="transpilation_and_routing" /> lesson showed. This
            app makes its own choice for Hardware Weather and for the
            predictions in this chapter, with a function called bestChain.
            For two or more qubits it starts from the coupler with the lowest
            two-qubit error and grows the chain one neighbour at a time along
            the next cheapest coupler. It looks only at couplers. For one
            qubit there is no coupler, so it picks the qubit with the lowest
            readout error plus one-qubit gate error. On ibm_fez the
            three-qubit chain includes q96, whose readout error is 2.71%,
            about 1.8 times the device median of 1.53%.
          </p>
        </Prose>

        <Figure
          id="calibration"
          label="A calibration and the chain chosen from it"
          caption="Choose a snapshot device and how many qubits the circuit needs. The note gives the device medians, the table the qubits bestChain picks with their T1, T2, one-qubit error and readout error, and the line under it each coupler's two-qubit error. On ibm_fez with three qubits the chain is q95, q96, q97, and q96 is marked as a weak reader."
        >
          <RunCalibration />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="How much one poor reader costs"
          question="A three-qubit GHZ circuit reads every qubit once. Using symmetric readout errors, how often is a prepared 000 read correctly on fez's chain (0.42%, 2.71%, 0.71%), and on torino's (0.69%, 1.14%, 0.99%)?"
          steps={[
            { do: 'fez: 0.9958 × 0.9729 × 0.9929 = 0.9620.', why: 'Independent readouts multiply.' },
            { do: 'torino: 0.9931 × 0.9886 × 0.9901 = 0.9721.', why: 'Same rule.' },
          ]}
          answer={<p>96.2% on fez against 97.2% on torino, even though fez's couplers are as good. One qubit at 2.71% costs more than the other two together.</p>}
        />

        <Rail>
          <Takeaway>
            A calibration gives T1, T2, one-qubit, two-qubit and readout errors.
            Choose qubits along low-error couplers, then check their readout:
            a chain chosen on gate error alone can include a poor reader.
          </Takeaway>

          <RealWorld title="Calibrations go stale">
            Error rates drift over hours as defects in the chip's materials
            move in and out of resonance with a qubit. IBM recalibrates its
            devices daily, and a careful user checks the date of the
            calibration before choosing qubits.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="On ibm_torino, a one-qubit circuit goes on q15 (readout 0.29%) while the two-qubit chain is q130 and q131. Why is q15 not in the pair?"
          answer="The two rules look at different numbers. A one-qubit circuit uses no two-qubit gate, so bestChain ranks single qubits by readout plus one-qubit error, and q15 is best. A pair is chosen by its coupler's error, and the best coupler is between q130 and q131."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-prediction') && (
      <Part
        id="part-prediction"
        index={6}
        eyebrow="Prediction"
        title="Predicting the histogram before the run"
        lede="The calibration's error rates are enough to simulate the circuit with noise. That gives a prediction to hold the real run against."
      >
        <Split>
        <Prose>
          <p>
            The app's noise model takes three numbers from the calibration for
            each qubit and coupler in the chain. After every one-qubit gate, the
            state suffers a random Pauli error (X, Y or Z) with probability
            equal to the gate's error. After every two-qubit gate, one of the
            fifteen non-identity two-qubit Paulis with the coupler's error.
            At the end each bit is flipped with the qubit's readout error. T1
            and T2 are not simulated: the gates of a short circuit take on the
            order of a microsecond, far shorter than either.
          </p>
          <p>
            For a Bell pair on ibm_torino's q130 and q131 the prediction is
            0.4905 for 00 and for 11, and 0.0095 for 01 and for 10. Ideal is 0.5
            and 0. The total variation distance between the two, defined as
            half the sum of the absolute differences, is 0.0189.
          </p>
          <MathText value="\mathrm{TVD}(p, q) \;=\; \tfrac12 \sum_x \lvert p(x) - q(x) \rvert" display />
          <p>
            Apply the readout mitigation of part 04 to the prediction and 00
            rises to 0.4996. The TVD to ideal falls to 0.0008: about 96% of the
            predicted error on this circuit is readout. What is left is the CZ
            and single-qubit gate error, which no readout correction touches.
          </p>
        </Prose>

        <Figure
          id="prediction"
          label="Ideal, predicted and mitigated"
          caption="Choose a circuit and a snapshot device. Outlined bars are the ideal distribution, cyan bars the prediction from the calibration, and accent bars the prediction with readout mitigated. For the Bell pair on ibm_torino the TVD to ideal is 0.0189 predicted and 0.0008 mitigated. The GHZ state, with one more gate and one more readout, starts further away."
        >
          <RunPrediction />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The readout share of a Bell prediction"
          question="Before readout, the Bell prediction on q130 and q131 has P(01) = P(10) = 0.0004. Estimate what readout adds."
          steps={[
            { do: 'A 00 shot reads 01 when only qubit 0 flips: 0.0069 × (1 − 0.0114) = 0.0068.', why: 'Qubit 0 is on q130, the rightmost bit.' },
            { do: 'A 11 shot reads 01 when only qubit 1 flips: 0.0114 × (1 − 0.0069) = 0.0113.', why: 'Qubit 1 is on q131.' },
            { do: '00 and 11 each have 0.4996 before readout, so readout adds 0.4996 × (0.0068 + 0.0113) = 0.0091.', why: 'Weight each flip by how often its starting state occurs.' },
            { do: 'With the 0.0004 already there: 0.0095.', why: 'The exact prediction is 0.0095.' },
          ]}
          answer={<p>Readout supplies 0.0091 of the 0.0095 on 01, and the same on 10. That is why mitigation brings the prediction so close to ideal on this pair.</p>}
        />

        <Rail>
          <Takeaway>
            A calibration predicts a run: gate errors as random Paulis, then
            readout flips. Readout mitigation removes the readout part of the
            gap to ideal and leaves the gate part.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="A prediction and a mitigated prediction are both 0.03 from ideal. What does that tell you about the circuit's errors?"
          answer="Mitigation removed almost nothing, so readout is not the main error. The gap comes from the gates, and the remedy is fewer or better two-qubit gates, not more readout correction."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-real-run') && (
      <Part
        id="part-real-run"
        index={7}
        eyebrow="A real run"
        title="Sending the job, and judging what comes back"
        lede="A hardware job is transpiled, queued, executed and returned as counts. The prediction tells you whether the counts are what the device should have done."
      >
        <Split>
        <Prose>
          <p>
            A job goes through four stages. The circuit is transpiled into the
            device's native gates and placed on physical qubits (the two
            lessons before this one). It waits in a queue shared with other
            users, from seconds to hours. The device runs it N times, resetting
            the qubits between shots. It returns the counts.
          </p>
          <p>
            To judge the counts, compare them with the prediction, not with the
            ideal. Two checks are useful. Per outcome: the count of an outcome
            predicted at p should lie within N·p ± 2√(Np(1 − p)) about 95% of
            the time. Overall: the TVD between the run and the prediction should
            be about the size shot noise alone produces, which for 1,024 shots
            drawn from the Bell prediction is about 0.015. A distance much larger than that means
            the device did something the calibration did not describe: drift
            since the calibration, crosstalk, or a qubit that has degraded.
          </p>
          <p>
            This app can send a circuit to a real IBM device when the site has
            IBM access configured and you are signed in. In the Sandbox,
            under Hardware Weather, the hardware run panel sends the circuit's
            OpenQASM to the device you picked. A run takes up to five qubits
            and a depth of at most 40 layers, and always uses 1,024 shots. At
            submit time the panel freezes a noisy simulation of the circuit on
            that device's calibration as the prediction. When the job returns
            it draws predicted against measured for each bitstring. The first
            run each day (UTC) is free; further runs that day cost credits.
            Bitstrings are written with qubit 0 on the right on both sides, so
            the bars line up without reordering. One caution: IBM's
            transpiler picks the physical qubits for the job, and they need
            not be the chain the prediction assumed.
          </p>
        </Prose>

        <Figure
          id="judge"
          label="A run against its prediction"
          caption="A Bell pair on ibm_torino, simulated with the snapshot's noise in place of the chip. Outlined bars are the prediction and shaded bands its two-sigma shot-noise bands; cyan bars are one run. Press Another run: the bars move about but usually stay inside the bands, and the TVD to the prediction stays near the shot-noise level. Run 1 of 1,024 shots is 0.0137 from the prediction against a shot-noise level of 0.0149."
        >
          <RunJudge />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Is this run normal?"
          question="A 1,024-shot Bell run on q130 and q131 returns 00: 492. The prediction for 00 is 0.4905. Is 492 inside the two-sigma band?"
          steps={[
            { do: 'Mean N·p = 1,024 × 0.4905 = 502.3.', why: 'The predicted count.' },
            { do: 'σ = √(1,024 × 0.4905 × 0.5095) = 16.0.', why: 'The binomial spread in counts.' },
            { do: 'Band: 502.3 ± 32.0, from 470 to 534.', why: 'Two sigma either side.' },
          ]}
          answer={<p>492 lies inside 470 to 534, so the 00 count agrees with the prediction. A count of 440 would be almost four sigma low and worth investigating.</p>}
        />

        <Rail>
          <Takeaway>
            Judge a run against the prediction: each count within its two-sigma
            band, and a TVD near the shot-noise level. A much larger distance
            means the calibration no longer describes the device.
          </Takeaway>

          <RealWorld title="Try it">
            Build a Bell pair in the <Link to="/sandbox" className="lesson-link">Sandbox</Link>,
            pick a device in Hardware Weather, and send it with the hardware run
            panel. The course capstone,{' '}
            <Link to="/projects/transpile-and-run-on-ibm" className="lesson-link">transpile and run on IBM</Link>,
            takes a larger circuit through the whole path and compares the
            result with your prediction.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="A real Bell run is 0.09 from its prediction, with 1,024 shots. What do you conclude?"
          answer="Shot noise alone gives about 0.015, so 0.09 is far too large. The device behaved worse than its calibration says: check the calibration date, try other qubits, or rerun later."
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
        lede="Seven claims, each next to the formula or the figure that supports it."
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
                <tr key={r.rests}>
                  <th scope="row">{r.claim}</th>
                  <td>{r.rests}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <Rail>
          <Takeaway>
            Counts carry shot noise of √(p(1 − p)/N). Readout bias is a matrix
            that can be inverted. A calibration predicts the run, and the run is
            judged against that prediction.
          </Takeaway>

          <SelfCheck
            question="In one sentence: what does readout mitigation fix, and what does it not?"
            answer="It removes the bias that misread bits put into the counts, but not gate errors, and not shot noise, which it makes slightly larger."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The lab below runs a Bell pair, a GHZ state or a one-qubit rotation on a snapshot device, shows the confusion matrix of the chosen qubits, and compares raw and mitigated counts with the ideal. The next lesson, <LessonLink id="pulse_level_control" />, goes beneath the gates to the microwave pulses that make them.</>}
        settled={[
          'The standard error of a probability from N shots is √(p(1 − p)/N): ±0.016 at p = 0.5 and 1,000 shots.',
          'The standard error of ⟨Z⟩ is √((1 − ⟨Z⟩²)/N).',
          <>p<sub>measured</sub> = M p<sub>true</sub>; one-qubit mitigation is (p̂0 − P(0|1)) / (1 − P(1|0) − P(0|1)).</>,
          'A calibration predicts a run; mitigation removes only the readout part of its error.',
          'A run is judged by its distance from the prediction against the shot-noise level.',
        ]}
        deferred={[
          { k: 'Correlated readout', v: 'Crosstalk between resonators makes M more than a tensor product. Bravyi and coauthors (2021) and the M3 method of Nation and coauthors (2021) mitigate it at scale.' },
          { k: 'Gate error mitigation', v: 'Zero-noise extrapolation and probabilistic error cancellation address the gate errors readout mitigation leaves behind; the error mitigation research studio explores them.' },
          { k: 'Idle decoherence', v: 'The app\'s prediction leaves out T1 and T2 between gates, which is fair for a few gates and wrong for deep circuits.' },
        ]}
      >
        <SeeIn3D lesson="running_on_hardware" />
      </ChapterExit>
      )}
    </ChapterRoot>
  )
}

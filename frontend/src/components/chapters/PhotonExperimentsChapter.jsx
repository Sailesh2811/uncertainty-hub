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
import PbxBench from './figures/PbxBench.jsx'
import PbxCar from './figures/PbxCar.jsx'
import PbxGrangier from './figures/PbxGrangier.jsx'
import PbxHom from './figures/PbxHom.jsx'
import PbxBell from './figures/PbxBell.jsx'
import PbxTomo from './figures/PbxTomo.jsx'
import PbxQrng from './figures/PbxQrng.jsx'
import PbxBb84 from './figures/PbxBb84.jsx'
import './chapters.css'

/**
 * Single and Entangled Photon Experiments, the last lesson of QTM 12
 * Quantum Technology Lab 2 (AICTE: "Free space experiments: heralded and
 * entangled photons, HOM, tomography, Grangier, Bell test, optical gates,
 * QRNG, BB84").
 *
 *  - 01 the bench: singles, coincidences, the window and Poisson errors.
 *  - 02 heralded photons: pair rate, Klyshko efficiencies, CAR.
 *  - 03 Grangier, Roger and Aspect: α from three-fold counts.
 *  - 04 the Hong-Ou-Mandel dip: width from the filter, depth from overlap.
 *  - 05 a CHSH Bell test with counts, errors and accidentals.
 *  - 06 two-photon tomography: linear inversion and maximum likelihood.
 *  - 07 optical gates: wave plates, and a CNOT that works one time in nine.
 *  - 08 a quantum random number generator: bias, min-entropy, extractors.
 *  - 09 BB84 on the bench: the QBER from a misaligned wave plate.
 *  - 10 the lesson on one page.
 *
 * A lab lesson: the theory is in states_of_light, identical_particles,
 * bell_inequalities, quantum_key_distribution and
 * polarisation_optics_and_detectors, and this chapter is about what the
 * counts look like and what is taken from them. Every number comes from
 * lib/lab/photons.js; the chapter test pins them.
 */

const FIGURES = ['bench', 'car', 'grangier', 'hom', 'bell', 'tomo', 'qrng', 'bb84']

const RECORD = [
  { k: 'Assumes', v: <>Photon statistics and g<sup>(2)</sup> from <LessonLink id="states_of_light" />, two-photon interference from <LessonLink id="identical_particles" />, CHSH from <LessonLink id="bell_inequalities" />, the optical bench from <LessonLink id="optical_bench" />, polarisation qubits and detectors from <LessonLink id="polarisation_optics_and_detectors" />, and BB84 from <LessonLink id="quantum_key_distribution" />.</> },
  { k: 'Figures', v: '8, seven of them computed from seeded counts or the model behind them' },
  { k: 'Practice', v: 'Six worked examples, one self check per part' },
  { k: 'Ends with', v: 'A six-bench lab and a knowledge check' },
]

const RECAP = [
  { claim: 'A count of N has a Poisson error of √N, and two unrelated detectors coincide at N1 N2 τ per second.', rests: '10,000 counts: 1%. Singles of 2.5 × 10⁵ and 2.0 × 10⁵ per second in a 2 ns window: 100 accidentals per second (Fig. 1).' },
  { claim: 'The coincidence-to-accidental ratio falls as one over the pump power.', rests: 'CAR 495 at 10 mW, 50 at 100 mW; CAR = 100 needs 50 mW or less (Fig. 2).' },
  { claim: 'Three counts give both arm efficiencies and the pair rate, with no calibrated detector.', rests: 'Klyshko: 0.249 and 0.199, and 1.01 × 10⁶ pairs per second, from one second of counts.' },
  { claim: 'A heralded photon gives α far below 1, which no classical field can.', rests: '86 three-fold counts: α = 0.0034 ± 0.0004 at 10 mW; it grows with the pump because pairs share windows (Fig. 3).' },
  { claim: 'The HOM dip is as wide as the photon is long, and as deep as the photons are alike.', rests: '3 nm filter: 137.5 µm measured, 136.5 µm expected. 20° mismatch: visibility 0.881, against cos²20° = 0.883 (Fig. 4).' },
  { claim: 'S = 2√2 V, so a Bell violation needs a visibility above 1/√2.', rests: 'V = 0.95: S = 2.675 ± 0.007. V = 0.70: 1.966 ± 0.009. Accidentals of 300 per second pull 2.672 down to 2.055 (Fig. 5).' },
  { claim: 'Linear inversion can return a matrix that is not a state; maximum likelihood cannot.', rests: '200 per setting: smallest eigenvalue −0.0244, fidelity 0.9675 against a true 0.9625; maximum likelihood 0.9660 (Fig. 6).' },
  { claim: 'Linear optics makes two-photon gates only by post-selection.', rests: 'The CNOT with three 1/3 beam splitters succeeds one time in nine, 11.1%.' },
  { claim: 'A biased generator keeps only its min-entropy, which an extractor turns into fair bits.', rests: 't = 0.55: P(1) = 0.45, 0.8625 bits per raw bit, 17,183 Toeplitz bits from 20,000 (Fig. 7).' },
  { claim: 'A wave plate off by θ gives a QBER of sin²2θ, and the key dies at 9.81%.', rests: '2°: 0.49%, 8,731 secret bits from 9,658. 10°: 11.69%, none. Intercept and resend: 24.98% (Fig. 8).' },
]

export default function PhotonExperimentsChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('photon_experiments_lab', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="photon_experiments_lab"
        title="Single and Entangled Photon Experiments"
        lede="Every famous photon experiment ends in a table of counts. This lesson runs seven of them on a virtual bench, with the counting statistics a real bench has: heralded photons and the Grangier test, the Hong-Ou-Mandel dip, a Bell test, two-photon tomography, a random number generator and BB84. For each one it shows what is measured, what is computed from the counts, and how large the error is."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Compute the accidental coincidence rate and the coincidence-to-accidental ratio from singles counts.</li>
            <li>Find both arm efficiencies and the pair rate of a source from three counts.</li>
            <li>Compute the Grangier α and its error from heralded counts, and say what α below 1 rules out.</li>
            <li>Predict the width of a Hong-Ou-Mandel dip from a filter, and its depth from how alike the photons are.</li>
            <li>Compute a CHSH value and its error from sixteen counts, and say when subtracting accidentals is allowed.</li>
            <li>Reconstruct a two-photon state, and explain why linear inversion can fail and maximum likelihood cannot.</li>
            <li>Say why a linear-optics CNOT works only one time in nine.</li>
            <li>Turn biased raw bits into fair ones, and say how many survive.</li>
            <li>Read a QBER from a bench BB84 run and decide whether a key survives.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-bench') && (
      <Part
        id="part-bench"
        index={1}
        eyebrow="The bench"
        title="Counting photons: singles, coincidences and their errors"
        lede="A photon experiment records clicks. Two numbers come out of every detector pair: how often each clicks, and how often both click together."
      >
        <Split>
        <Prose>
          <p>
            A <b>single photon detector</b> gives an electrical pulse, a
            <b> click</b>, when it absorbs a photon, and sometimes when it has
            not (a <b>dark count</b>). A counter records two kinds of number.
            The <b>singles</b> N1 and N2 are the clicks per second of each
            detector. The <b>coincidences</b> Nc are the times both detectors
            click within a short <b>coincidence window</b> τ. On this bench
            τ = 2 ns.
          </p>
          <p>
            Clicks arrive at random times, so a count over a fixed time is a
            <b> Poisson</b> number. If N counts are expected, the count
            scatters by about √N from run to run. A count of 10,000 is
            therefore known to 1%, and a count of 100 only to 10%. Every
            error bar in this lesson comes from that rule.
          </p>
          <p>
            Two detectors that see unrelated light still click together
            sometimes, by chance. A click of detector 1 finds a click of
            detector 2 inside its window with probability N2 τ, so the
            <b> accidental</b> coincidence rate is
          </p>
          <MathText value="N_{\text{acc}} = N_1\,N_2\,\tau." display />
          <p>
            A real correlation shows up as coincidences well above
            N<sub>acc</sub>. Every bench below measures singles and
            coincidences, and subtracts or at least states the accidentals.
          </p>
        </Prose>

        <Figure
          id="bench"
          label="The photon bench"
          caption="A 405 nm pump enters a crystal that turns a small fraction of pump photons into pairs at 810 nm. Each photon of a pair passes a filter and a fibre coupler to a single photon detector. The counter records each detector alone (singles N1, N2) and both within τ = 2 ns (coincidences Nc). The later benches change what sits between the crystal and the detectors."
        >
          <PbxBench />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="How many accidentals?"
          question="Detector 1 counts 2.5 × 10⁵ per second and detector 2 counts 2.0 × 10⁵ per second, from unrelated sources. The window is 2 ns. How many coincidences per second come by chance, and how well is a 10 s total known?"
          steps={[
            { do: 'N1 N2 τ = 2.5 × 10⁵ × 2.0 × 10⁵ × 2 × 10⁻⁹ = 100 per second.', why: 'The accidental rate formula.' },
            { do: 'In 10 s: about 1000 accidental coincidences.', why: 'Multiply by the counting time.' },
            { do: 'Poisson error √1000 ≈ 32, about 3%.', why: 'A count of N scatters by √N.' },
          ]}
          answer={<p>100 per second, so about 1000 ± 32 in 10 s. A genuine pair source must show far more coincidences than this.</p>}
        />

        <Rail>
          <Takeaway>
            A count of N is known to √N. Unrelated detectors coincide at
            N1 N2 τ per second; correlations are measured above that.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="A detector records 400 counts in 10 s. What is the count rate and its error?"
          answer="40 ± 2 per second: the count is 400 ± 20, since √400 = 20, which is 5%."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-heralding') && (
      <Part
        id="part-heralding"
        index={2}
        eyebrow="Heralded photons"
        title="A pair source, its efficiencies, and the price of more pump"
        lede="One photon of a pair announces the other. Three counts give the source's pair rate and both arm efficiencies, and the accidentals set how hard the source can be pumped."
      >
        <Split>
        <Prose>
          <p>
            In <b>spontaneous parametric down-conversion</b> (SPDC) a pump
            photon in a nonlinear crystal sometimes splits into two photons
            of lower energy, here 405 nm into two at 810 nm. The pair is made
            at one instant, so if one photon is detected the other is known
            to be on its way. Detecting the first photon <b>heralds</b> the
            second.
          </p>
          <p>
            The bench source makes R = 10<sup>5</sup> pairs per second for each
            mW of pump. The herald arm detects a photon with probability
            η<sub>H</sub> = 0.25 and the idler arm with
            η<sub>I</sub> = 0.20, counting coupling, filters and detector
            together. These are illustrative values of the right size for a
            bulk crystal and silicon detectors. The counts are then
          </p>
          <MathText value="N_1 = R\,\eta_H,\qquad N_2 = R\,\eta_I,\qquad N_c = R\,\eta_H\eta_I." display />
          <p>
            Dividing turns the counts round. D. N. Klyshko pointed out in 1980
            that a pair source calibrates its own detectors:
          </p>
          <MathText value="\eta_I = \frac{N_c}{N_1},\qquad \eta_H = \frac{N_c}{N_2},\qquad R = \frac{N_1 N_2}{N_c}." display />
          <p>
            At 10 mW the source makes 10<sup>6</sup> pairs per second. One
            second of seeded counts gives N1 = 250,921, N2 = 200,963 and
            Nc = 50,047, with 100.9 accidentals.
          </p>
          <p>
            Accidentals grow faster than pairs. True coincidences are
            proportional to R, but N1 N2 τ is proportional to R², so the
            <b> coincidence-to-accidental ratio</b>
          </p>
          <MathText value="\text{CAR} = \frac{N_c - N_{\text{acc}}}{N_{\text{acc}}} \approx \frac{1}{R\,\tau}" display />
          <p>
            falls as one over the pump. Fig. 2 shows a CAR of about 500 at
            10 mW and 50 at 100 mW. A high CAR also means few windows with two pairs: at
            10 mW only 2.00 × 10<sup>−6</sup> of windows hold two or more.
          </p>
        </Prose>

        <Figure
          id="car"
          label="Coincidences and accidentals against pump power"
          caption="True coincidences per second (solid) rise in proportion to the pump; accidentals N1 N2 τ (dashed) rise as its square. The gap between them is the CAR: about 500 at 10 mW and 50 at 100 mW. Pick a pump power to read the pair rate, the two rates and the CAR."
        >
          <PbxCar />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Calibrating the source from its own counts"
          question="In one second: N1 = 250,921, N2 = 200,963, Nc = 50,047. The window is 2 ns. Find the accidentals, the CAR, both efficiencies and the pair rate."
          steps={[
            { do: 'Accidentals: 250,921 × 200,963 × 2 × 10⁻⁹ = 100.9.', why: 'N1 N2 τ, from the singles.' },
            { do: 'True coincidences: 50,047 − 100.9 = 49,946. CAR = 49,946 / 100.9 = 495.', why: 'Subtract the chance coincidences first.' },
            { do: 'Herald arm: 49,946 / 200,963 = 0.249. Idler arm: 49,946 / 250,921 = 0.199.', why: 'Klyshko: each arm\'s efficiency is coincidences over the other arm\'s singles.' },
            { do: 'Pair rate: 250,921 × 200,963 / 49,946 = 1.01 × 10⁶ per second.', why: 'R = N1 N2 / Nc.' },
          ]}
          answer={<p>CAR 495, efficiencies 0.249 and 0.199, and 1.01 × 10⁶ pairs per second: the source values 0.25, 0.20 and 10⁶, to within the counting error.</p>}
        />

        <Rail>
          <Takeaway>
            Three counts give both efficiencies and the pair rate. Doubling
            the pump doubles the pairs but halves the CAR.
          </Takeaway>

          <Trap
            claim="More pump power always makes a better heralded source."
            truth="More pump gives more pairs, but accidentals grow as the pump squared, so the CAR falls as one over the pump, and two pairs share a window more often. For CAR 100 this source must stay at 50 mW or below."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="The pump is raised from 10 mW to 100 mW. By about how much do the true coincidences, the accidentals and the CAR change?"
          answer="True coincidences rise ten times, from about 50,000 to 500,000 per second. Accidentals rise a hundred times, from about 100 to 10,000. The CAR falls ten times, from about 500 to 50."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-grangier') && (
      <Part
        id="part-grangier"
        index={3}
        eyebrow="Grangier"
        title="One photon cannot take both paths: the Grangier test"
        lede="Send the heralded photon to a beam splitter with a detector on each output. A wave would sometimes fire both; a single photon never does."
      >
        <Split>
        <Prose>
          <p>
            Grangier, Roger and Aspect (1986) asked whether a single photon
            behaves like a wave that splits or like a particle that chooses.
            The heralded photon goes to a 50:50 beam splitter with detectors
            A and B on its two outputs. Counting only while the herald h has
            clicked, they measured four numbers: heralds N<sub>h</sub>,{' '}
            heralded clicks of A and of B, N<sub>hA</sub> and
            N<sub>hB</sub>, and heralded clicks of both, N<sub>hAB</sub>.{' '}
            The <b>anticorrelation parameter</b> is
          </p>
          <MathText value="\alpha = \frac{N_{hAB}\,N_h}{N_{hA}\,N_{hB}}." display />
          <p>
            For any classical field, a wave of any shape and intensity
            fluctuations, α ≥ 1; a laser gives exactly 1, because A and B
            then click independently. A single photon gives α = 0, because
            it is absorbed by one detector or the other, never both. α is the
            heralded form of g<sup>(2)</sup>(0) from
            {' '}<LessonLink id="states_of_light" />.
          </p>
          <p>
            Ten seconds at 10 mW give 2,505,901 heralds, 250,896 and 250,310
            heralded clicks of A and B, and only 86 of both. So
            α = 0.0034 ± 0.0004, more than 2,600 standard errors below 1.
          </p>
          <p>
            α is not zero because the source sometimes makes two pairs in one
            window. Then two photons reach the beam splitter, and A and B can
            both click. α therefore grows with the pump: 0.00352 at 10 mW
            and 0.0342 at 100 mW in the model, about 1.7 times the mean
            number of pairs per window.
          </p>
        </Prose>

        <Figure
          id="grangier"
          label="α against pump power"
          caption="The shaded band, α ≥ 1, is where every classical field lies; a laser sits on the line at α = 1. The heralded source (solid) is two to four orders of magnitude below it and rises with the pump, because a window holding two pairs can fire both detectors. Pick a pump power to read the pairs per window μ and α."
        >
          <PbxGrangier />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="α and its error from the counts"
          question="In 10 s: N(h) = 2,505,901, N(hA) = 250,896, N(hB) = 250,310, N(hAB) = 86. Find α, its error, and how far below 1 it is."
          steps={[
            { do: 'α = 86 × 2,505,901 / (250,896 × 250,310) = 0.0034.', why: 'The definition.' },
            { do: 'σα/α = √(1/86 + 1/250,896 + 1/250,310 + 1/2,505,901) ≈ 0.108, so σα = 0.0004.', why: 'Poisson errors add in quadrature for a product; the smallest count dominates.' },
            { do: '(1 − 0.0034)/0.0004: about 2,700 standard errors.', why: 'Distance from the classical bound.' },
          ]}
          answer={<p>α = 0.0034 ± 0.0004. The 86 three-fold counts set the error, so a longer run helps more than a brighter source, which would raise α.</p>}
        />

        <Rail>
          <Takeaway>
            α below 1 rules out every classical field. Heralded photons give
            α near zero, raised only by windows that hold two pairs.
          </Takeaway>

          <RealWorld title="The 1986 source">
            Grangier, Roger and Aspect used photon pairs from a calcium
            atomic cascade, not a crystal, and found α well below 1.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Replacing the heralded source with a laser attenuated to the same count rate, what α would the bench measure, and why?"
          answer="α = 1, within its error. The gate carries no information about when a laser photon arrives, and laser photons arrive independently, so A and B click independently and N(hAB) N(h) equals N(hA) N(hB)."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-hom') && (
      <Part
        id="part-hom"
        index={4}
        eyebrow="Hong-Ou-Mandel"
        title="Two photons on one beam splitter: measuring the dip"
        lede="Identical photons meeting on a 50:50 beam splitter leave together. Scanning the delay between them traces a dip whose width and depth say how long the photons are and how alike."
      >
        <Split>
        <Prose>
          <p>
            <LessonLink id="identical_particles" /> showed why two identical
            photons arriving together at a 50:50 beam splitter always leave
            by the same port: the two ways of leaving by different ports
            cancel. A detector on each output then records no coincidences.
            Hong, Ou and Mandel measured this in 1987.
          </p>
          <p>
            On the bench, the two photons of a pair go to the beam splitter
            through paths whose difference x is set by a translation stage.
            Far from x = 0 the photons do not overlap in time and the
            coincidences are those of two independent photons, half the
            pairs. Near x = 0 they fall. The probability of a coincidence at
            delay τ = x/c is
          </p>
          <MathText value="P_c(\tau) = \tfrac12\left[1 - D\,e^{-\tau^2/4\sigma^2}\right]," display />
          <p>
            the formula of <LessonLink id="optical_coherence" />. Here σ is
            the photon&apos;s duration and D, between 0 and 1, says how alike
            the photons are in polarisation, colour and shape.
          </p>
          <p>
            Two things are measured from a scan. The <b>width</b> is the
            full width at half depth, 4σ√(ln 2). The filter fixes σ: a
            narrower filter means a longer photon and a wider dip. The
            <b> visibility</b> V = (B − C<sub>min</sub>)/B compares the
            baseline B with the minimum, and equals D. A polarisation
            mismatch θ gives D = cos²θ. Classical light can show at most
            V = 0.5, so a visibility above 0.5 is a two-photon effect.
          </p>
          <p>
            With a 3 nm filter the scan in Fig. 4 has a baseline of 20,202
            counts in 10 s and a minimum of 52, so V = 0.997. The 52 counts
            are almost all accidentals, 5 per second; they, not the photons,
            stop V reaching 1.
          </p>
        </Prose>

        <Figure
          id="hom"
          label="A Hong-Ou-Mandel scan"
          caption="Coincidences in 10 s at 25 delays (dots) and the expected curve. With identical photons and a 3 nm filter the dip falls from 20,202 to 52 counts and is 137.5 µm wide. A 10 nm filter makes it 41.4 µm wide; a 1 nm filter 412.6 µm. A polarisation mismatch of 20° leaves visibility 0.881, and 45° leaves 0.501, the classical limit. Pick a filter and a mismatch to read the scan."
        >
          <PbxHom />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="How wide is the dip?"
          question="Both photons pass 3 nm filters centred on 810 nm. Assume the photons are transform limited with Gaussian shapes. How wide is the dip in path difference?"
          steps={[
            { do: 'Δν = cΔλ/λ² = 3.00 × 10⁸ × 3 × 10⁻⁹ / (810 × 10⁻⁹)² = 1.37 × 10¹² Hz.', why: 'Filter width in frequency.' },
            { do: 'σ = 2.355 / (4π × 1.37 × 10¹²) = 137 fs.', why: 'For a Gaussian, the time width times the frequency width is 1/(4π), with the frequency width Δν/2.355.' },
            { do: 'Width 4σ√(ln 2) = 3.33 × 137 fs = 455 fs.', why: 'Full width at half depth of the dip.' },
            { do: 'Times c: 455 fs × 3.00 × 10⁸ m/s = 136.5 µm.', why: 'The stage moves path length, not time.' },
          ]}
          answer={<p>136.5 µm. The seeded scan measures 137.5 µm; the difference is counting noise.</p>}
        />

        <Rail>
          <Takeaway>
            The dip is as wide as the photons are long, set by the filter,
            and its visibility measures how alike they are, cos²θ for a
            polarisation mismatch θ.
          </Takeaway>

          <Trap
            claim="A visibility of 0.5 proves two-photon interference."
            truth="Classical light can reach V = 0.5. Only a visibility above 0.5 is a quantum effect, which is why the mismatch of 45° on this bench, V = 0.501, proves nothing."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="The 3 nm filters are swapped for 10 nm filters. What happens to the width and the visibility?"
          answer="The width falls about 3.3 times, from 136.5 to 40.9 µm expected (41.4 µm measured), because a wider filter makes a shorter photon. The visibility stays at 0.997: it depends on how alike the photons are, not how long."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-bell') && (
      <Part
        id="part-bell"
        index={5}
        eyebrow="Bell test"
        title="A CHSH test with counts, error bars and accidentals"
        lede="Sixteen coincidence counts give one number, S. Local hidden variables keep S at or below 2; the source gives up to 2√2 times its visibility."
      >
        <Split>
        <Prose>
          <p>
            A source built to make the polarisation state
            |Φ+⟩ = (|HH⟩ + |VV⟩)/√2 sends one photon to Alice and one to
            Bob. Each has a polariser at an angle and a detector. With
            polarisers at a and b, and at a + 90° and b + 90°, four counts
            N<sub>++</sub>, N<sub>+−</sub>, N<sub>−+</sub> and N<sub>−−</sub>{' '}
            give the <b>correlation</b>
          </p>
          <MathText value="E(a,b) = \frac{N_{++} + N_{--} - N_{+-} - N_{-+}}{N_{++} + N_{--} + N_{+-} + N_{-+}}." display />
          <p>
            <LessonLink id="bell_inequalities" /> showed that with the
            settings a = 0°, a′ = 45°, b = 22.5° and b′ = 67.5°,
          </p>
          <MathText value="S = E(a,b) - E(a,b') + E(a',b) + E(a',b')" display />
          <p>
            is at most 2 for any local hidden variable model. For |Φ+⟩ each E
            is ±1/√2 and S = 2√2 ≈ 2.828. A real source mixes in noise. If a
            fraction V of pairs is in |Φ+⟩ and the rest are random, each
            correlation shrinks by V and
          </p>
          <MathText value="S = 2\sqrt2\,V," display />
          <p>
            so S passes 2 only when V &gt; 1/√2 ≈ 0.707.
          </p>
          <p>
            The bench counts 10 s at each of 16 settings, with 4,000 pairs
            per second reaching the polarisers. A source of V = 0.95 gives
            S = 2.675 ± 0.007, against 2.687 expected: 90.8 standard errors
            above 2. A source of V = 0.70 gives 1.966 ± 0.009, no violation.
          </p>
          <p>
            Accidentals add the same count to every setting and so shrink
            every correlation. At 300 accidentals per second the V = 0.95
            source gives S = 2.055 ± 0.008 raw. Subtracting the estimate
            N1 N2 τ T from each count restores 2.672 ± 0.010. Subtraction is
            fair when describing a source. It is not allowed in a test meant
            to rule out local models, or in device-independent QKD, because
            there the accidentals are part of what an opponent could
            control.
          </p>
        </Prose>

        <Figure
          id="bell"
          label="S against source visibility"
          caption="Solid: S = 2√2 V with no accidentals, crossing the local bound S = 2 at V = 0.707. Dashed: the S seen without subtraction when accidentals add a flat rate to every count. Dots: seeded runs at V = 1, 0.95, 0.75 and 0.70, hollow raw and filled with the accidentals subtracted. At 300 accidentals per second, V = 0.95 gives 2.055 raw and 2.672 subtracted. Pick an accidental rate to compare."
        >
          <PbxBell />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="One correlation from four counts"
          question="With polarisers at 0° and 22.5°, and at 90° and 112.5°, 10 s give N++ = 16,842, N+− = 3,347, N−+ = 3,280, N−− = 16,694. Find E(0°, 22.5°)."
          steps={[
            { do: 'Sum: 16,842 + 3,347 + 3,280 + 16,694 = 40,163.', why: 'The denominator.' },
            { do: 'Agreeing minus disagreeing: 16,842 + 16,694 − 3,347 − 3,280 = 26,909.', why: 'The numerator.' },
            { do: 'E = 26,909 / 40,163 = 0.6700.', why: 'Compare with V/√2 = 0.95 × 0.7071 = 0.6718.' },
          ]}
          answer={<p>E = 0.6700. The other three are −0.6632, 0.6688 and 0.6734, so S = 0.6700 + 0.6632 + 0.6688 + 0.6734 = 2.675.</p>}
        />

        <Rail>
          <Takeaway>
            S = 2√2 V, so a violation needs V above 0.707. Accidentals
            lower S; subtracting them is fair for describing a source, not
            for a loophole-free test.
          </Takeaway>

          <RealWorld title="The source behind the bench">
            Kwiat and colleagues (1995) made polarisation-entangled pairs
            from one crystal, at the crossing of two cones of
            down-converted light. Two thin crossed crystals are the common
            design now.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="A student finds S = 1.97 ± 0.01 and concludes that entanglement is absent. What else should they check?"
          answer="The visibility: S = 2√2 V gives 1.97 at V = 0.70, so the state may be entangled but too noisy to violate CHSH. Accidentals, alignment of the polariser angles, and the spectral and spatial overlap of the two photons all lower V. Tomography, in the next part, can show entanglement that CHSH misses."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-tomography') && (
      <Part
        id="part-tomography"
        index={6}
        eyebrow="Tomography"
        title="Reconstructing the two-photon state from 36 counts"
        lede="Measure each photon in three polarisation bases, nine settings in all, and the counts determine the whole density matrix. How it is computed decides whether the answer is a state."
      >
        <Split>
        <Prose>
          <p>
            A two-qubit <b>density matrix</b> is fixed by 15 numbers, the
            averages ⟨P⟩ of the Pauli products such as XX, XZ and ZY. In
            polarisation, Z is a measurement in H/V, X in D/A and Y in R/L,
            the labels of <LessonLink id="polarisation_optics_and_detectors" />.
            Measuring each photon in one of three bases gives 9 settings,
            and each setting has 4 outcomes, so 36 counts.
          </p>
          <p>
            <b>Linear inversion</b> turns the measured averages straight
            into a matrix:
          </p>
          <MathText value="\rho = \tfrac14 \sum_{P} \langle P\rangle\, P." display />
          <p>
            It always has trace 1, but nothing stops it having a negative
            eigenvalue, which would mean a negative probability for some
            measurement. With few counts that happens often. The bench
            source has V = 0.95, so its fidelity with |Φ+⟩ is
            (1 + 3V)/4 = 0.9625. With 200 coincidences per setting,
            1,800 in all, linear inversion gives a fidelity of 0.9675 and a
            smallest eigenvalue of −0.0244. The fidelity is higher than the
            truth, and the matrix is not a state.
          </p>
          <p>
            Two repairs. The <b>closest state</b> keeps the eigenvectors and
            sets the negative eigenvalues to zero; here it gives 0.9535.
            <b> Maximum likelihood</b> (Hradil, 1997) searches for the state
            that makes the observed counts most probable; here it gives
            0.9660, and every eigenvalue is at least zero. James, Kwiat,
            Munro and White (2001) set out this procedure for photon pairs.
          </p>
        </Prose>

        <Figure
          id="tomo"
          label="The reconstructed two-photon state"
          caption="The real part of ρ in the basis HH, HV, VH, VV. Filled squares are positive, outlined squares negative, area showing size. |Φ+⟩ shows as four equal corners. With 200 coincidences per setting, linear inversion gives fidelity 0.9675 and smallest eigenvalue −0.0244; maximum likelihood gives 0.9660 and no negative eigenvalue. Pick an estimator and a number of coincidences per setting."
        >
          <PbxTomo />
        </Figure>
        </Split>

        <Split>
        <Prose>
          <p>
            More counts shrink the problem but do not remove it. With 50 per
            setting the smallest eigenvalue from linear inversion is
            −0.1229; with 1,000 it is −0.0076. Even a perfect source,
            V = 1, gives a negative eigenvalue from 1,000 per setting
            (−0.0204), because a pure state sits on the edge of the set of
            states and noise pushes the estimate outside.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            Nine settings and 36 counts fix a two-photon state. Linear
            inversion can return an impossible matrix; maximum likelihood
            always returns a state.
          </Takeaway>

          <Trap
            claim="Linear inversion found a fidelity of 0.9675, above the source's 0.9625, so the source is better than thought."
            truth="The excess is counting noise. A fidelity from a matrix with a negative eigenvalue is not a fidelity of any state; report a physical estimate and its error bar."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Why does a nearly pure state make linear inversion more likely to give a negative eigenvalue than a very mixed one?"
          answer="A pure state has eigenvalues 1, 0, 0, 0: three sit exactly at zero. Any counting noise moves some of them slightly up and some slightly down, and the ones pushed down are negative. A mixed state has every eigenvalue well above zero, so small noise leaves them positive."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-gates') && (
      <Part
        id="part-gates"
        index={7}
        eyebrow="Optical gates"
        title="Gates on photons: wave plates, and a CNOT that works one time in nine"
        lede="One-qubit gates on a polarisation qubit are easy and certain. Two-qubit gates are hard, because photons do not interact."
      >
        <Split>
        <Prose>
          <p>
            A <b>one-qubit gate</b> on a polarisation qubit is a wave plate.
            A half wave plate at 22.5° is a Hadamard gate, turning H into D
            and V into A; a quarter wave plate adds a phase between H and V.
            These gates work every time, and their error comes only from
            the angle and the retardance being slightly wrong.
          </p>
          <p>
            A <b>two-qubit gate</b> needs one photon to change what happens
            to the other. Photons pass through each other without
            interacting, and in ordinary glass the effect of one photon on
            another is far too weak to use. The way round it is two-photon
            interference, the effect of the HOM dip, plus
            <b> post-selection</b>: keeping only the runs in which the
            detectors show that the gate worked.
          </p>
          <p>
            The linear-optics CNOT proposed in 2002 by Ralph, Langford, Bell
            and White, and by Hofmann and Takeuchi, and built by O&apos;Brien
            and colleagues in 2003, uses beam splitters that reflect a third of
            the light falling on them. It works when one photon
            leaves in each pair of outputs, which happens with probability
            1/9 = 11.1%. A source delivering 9,000 pairs per second to the
            gate gives 1,000 successful gates per second; the other 8,000
            pairs are discarded.
          </p>
          <p>
            Post-selection destroys the photons, so these gates cannot be
            chained. Scalable photonic computing replaces them with heralded
            gates and fusion measurements that announce success with extra
            photons, the subject of <LessonLink id="photonic_computing" />.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            Wave plates give certain one-qubit gates. A two-photon gate from
            linear optics works only by post-selection: the CNOT here
            succeeds one time in nine.
          </Takeaway>

          <RealWorld title="Checking a gate on the bench">
            A gate is tested like a state: send in each input, measure the
            output, and compare with the truth table. A full test is process
            tomography, the same reconstruction as part 06 applied to every
            input.
          </RealWorld>

          <Trap
            claim="A gate that succeeds with probability 1/9 is a CNOT with fidelity 1/9."
            truth="Its success probability and its fidelity are different numbers. When it succeeds, the gate can be close to a perfect CNOT; it simply succeeds rarely, and the detectors say when."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="How many photon pairs per second must reach a 1/9 CNOT to complete 100 gate operations per second?"
          answer="900: each pair succeeds with probability 1/9, so 900 × 1/9 = 100."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-qrng') && (
      <Part
        id="part-qrng"
        index={8}
        eyebrow="Random numbers"
        title="A quantum random number generator, and how many of its bits to keep"
        lede="A single photon at a beam splitter gives a random bit. Imperfect parts bias it, and the min-entropy says how many fair bits can be extracted."
      >
        <Split>
        <Prose>
          <p>
            A single photon at a 50:50 beam splitter is transmitted or
            reflected with probability ½ each, and quantum mechanics says
            the outcome is not fixed in advance. A detector on each output
            turns each photon into a bit: transmitted is 0, reflected is 1.
          </p>
          <p>
            A real splitter has a transmission t not exactly ½, and the
            detectors have different efficiencies η<sub>A</sub> and
            η<sub>B</sub>. Keeping only windows with exactly one click,
          </p>
          <MathText value="P(1) = \frac{(1-t)\,\eta_B}{t\,\eta_A + (1-t)\,\eta_B}." display />
          <p>
            A splitter with t = 0.55 and matched detectors gives
            P(1) = 0.45. The bits are biased, and an opponent who knows the
            bias guesses each bit right with probability 0.55. The
            <b> min-entropy</b> per bit,
          </p>
          <MathText value="H_{\min} = -\log_2 \max\big(P(1),\,1-P(1)\big)," display />
          <p>
            counts the fair bits each raw bit is worth: 0.8625 here.
          </p>
          <p>
            Two ways to remove the bias. The <b>von Neumann</b> extractor
            reads bits in pairs, keeps 01 as 0 and 10 as 1, and drops 00 and
            11. It needs no knowledge of the bias but keeps at most a quarter
            of the raw bits: from 20,000 raw bits it keeps 4,934, of which a
            fraction 0.4964 are ones. A <b>Toeplitz</b> hash, the extractor
            of <LessonLink id="quantum_key_distribution" />&apos;s privacy
            amplification, keeps nearly all the min-entropy, less
            2 log<sub>2</sub>(1/ε) bits for an error ε = 10<sup>−10</sup>.
          </p>
        </Prose>

        <Figure
          id="qrng"
          label="What bias costs a random number generator"
          caption="Solid: the min-entropy per raw bit, the most an extractor can keep; it is 1 only for P(1) = 0.5. Dashed: the von Neumann yield P(1)(1 − P(1)) per raw bit, never above 0.25. The dot is the chosen bench. With t = 0.55 and matched detectors, 20,000 raw bits give 4,934 von Neumann bits or 17,183 Toeplitz bits. Pick a splitter and detectors to read a seeded run."
        >
          <PbxQrng />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="How many fair bits?"
          question="20,000 raw bits come from a splitter with t = 0.55 and matched detectors. How many bits can a Toeplitz hash keep at ε = 10⁻¹⁰?"
          steps={[
            { do: 'P(1) = 0.45 × η / (0.55 η + 0.45 η) = 0.45.', why: 'Equal efficiencies cancel.' },
            { do: 'Min-entropy −log2 0.55 = 0.8625 bits per raw bit.', why: 'The likelier outcome sets the min-entropy.' },
            { do: '20,000 × 0.8625 = 17,250 bits of min-entropy.', why: 'Min-entropy adds over independent bits.' },
            { do: '17,250 − 2 log2(10¹⁰) = 17,250 − 66.4, so 17,183 bits.', why: 'The leftover hash lemma\'s cost for error ε.' },
          ]}
          answer={<p>17,183 bits, against 4,934 from von Neumann. With a balanced splitter the same run keeps 19,933.</p>}
        />

        <Rail>
          <Takeaway>
            Biased raw bits are worth their min-entropy. Von Neumann keeps
            at most a quarter of them; a Toeplitz hash keeps nearly all the
            min-entropy.
          </Takeaway>

          <Trap
            claim="If the raw bits pass statistical tests, they are random."
            truth="Tests check patterns, not unpredictability. A pseudorandom sequence passes them and is fully predictable. The security of a QRNG rests on a model of the device that bounds the min-entropy."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Detector B's efficiency drops from 0.60 to 0.50 with a balanced splitter. What is P(1), and does von Neumann still give fair bits?"
          answer="P(1) = 0.5 × 0.5 / (0.5 × 0.6 + 0.5 × 0.5) = 0.4545. Von Neumann still gives fair bits, because 01 and 10 are equally likely whatever the bias, as long as the raw bits are independent; it just keeps a little fewer."
        />
      </Part>
      )}

      {/* 09 */}
      {show('part-bb84') && (
      <Part
        id="part-bb84"
        index={9}
        eyebrow="BB84"
        title="BB84 on the bench: a QBER from a wave plate"
        lede="Alice and Bob on one table, with an attenuated laser and a passive receiver. A wave plate a few degrees out is enough to end the key."
      >
        <Split>
        <Prose>
          <p>
            The bench runs the BB84 of
            {' '}<LessonLink id="quantum_key_distribution" /> with the
            receiver of <LessonLink id="polarisation_optics_and_detectors" />:
            Alice sends weak pulses with μ = 0.5 in H, V, D or A; the
            transmittance, detectors included, is 0.2; a 50:50 beam splitter
            at Bob picks the basis. Of 200,000 pulses, 19,161 click, and
            9,658 are sifted, the ones where the bases agree.
          </p>
          <p>
            Bob&apos;s half wave plate sets his D/A basis. If it sits θ away
            from its correct angle, every polarisation is turned by 2θ, and
            a bit is read wrongly with probability
          </p>
          <MathText value="e = \sin^2 2\theta." display />
          <p>
            At θ = 2° that is 0.49%: 47 errors in 9,658 bits. At 5° it is
            3.01%, and at 10° it is 11.69%.
          </p>
          <p>
            The key survives while the secret fraction 1 − h(E) − f h(E) is
            positive, with h the binary entropy and f = 1.16 the
            inefficiency of practical error correction. That fraction
            reaches zero at E = 9.81%, below the 11% of perfect error
            correction. So 2° leaves 8,731 secret bits, 5° leaves 5,589, and
            10° leaves none. An intercept and resend attacker on every pulse
            gives 24.98%.
          </p>
          <p>
            This count ignores pulses that carry two photons, which an
            attacker could split. Decoy states, in
            {' '}<LessonLink id="qkd_in_practice" />, handle them.
          </p>
        </Prose>

        <Figure
          id="bb84"
          label="QBER against wave plate offset"
          caption="The expected QBER against the offset θ of Bob's half wave plate, sin²2θ plus a dark-count floor of about 0.005%. Above the line at 9.81% no key survives. Dots are seeded runs of 200,000 pulses: 2° gives 0.49% and 8,731 secret bits, 10° gives 11.69% and none. The attacker choice adds intercept and resend on every pulse. Pick an offset and an attacker."
        >
          <PbxBb84 />
        </Figure>
        </Split>

        <Split>
        <Prose>
          <p>
            Here Alice and Bob compared every sifted bit to find the QBER, a
            shortcut for teaching. A real run compares a random sample and
            discards it, which leaves fewer bits and puts an error bar on E;{' '}
            <LessonLink id="qkd_in_practice" /> does that accounting.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            A wave plate off by θ costs sin²2θ in QBER. With practical error
            correction the key ends at 9.81%, which a 10° offset passes.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="At what wave plate offset does the optical error alone reach 9.81%?"
          answer="sin²2θ = 0.0981 gives sin 2θ = 0.313, so 2θ = 18.3° and θ = 9.1°. Alignment to within a degree or two keeps the QBER well clear of the limit."
        />
      </Part>
      )}

      {/* 10 */}
      {show('part-recap') && (
      <Part
        id="part-recap"
        index={10}
        eyebrow="The lesson on one page"
        title="What each bench showed, and what each claim rests on"
        lede="Ten claims, each next to the counts or figure that support it."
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
            Every photon experiment is a table of counts. State the
            accidentals, give each result with its Poisson error, and say
            which corrections were applied.
          </Takeaway>

          <SelfCheck
            question="A paper reports S = 2.70 with accidentals subtracted, and does not give the raw value. What should a reader ask?"
            answer="The raw S and the accidental rate. Subtraction can turn a raw S below 2 into one above it: on this bench a V = 0.75 source with 100 accidentals per second gives 1.915 raw and 2.107 subtracted. A test of local models must use the raw counts."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below has six benches: the pair source with the Grangier gate, the HOM scan, the Bell test, two-photon tomography, the random number generator and BB84, each with a Run choice to see the counting scatter.</>}
        settled={[
          'Compute accidentals and the CAR from singles counts.',
          'Find arm efficiencies and the pair rate from three counts.',
          'Compute the Grangier α and its error.',
          'Predict a HOM dip width from the filter and its visibility from the overlap.',
          'Compute S and its error from sixteen counts, raw and subtracted.',
          'Reconstruct a two-photon state and check it is physical.',
          'Explain post-selected linear-optics gates.',
          'Extract fair bits from biased ones.',
          'Read a BB84 QBER and decide on the key.',
        ]}
        deferred={[
          {
            k: 'Where this goes next',
            v: <>This is the last lesson of the second lab course. Photonic gates that do not destroy their photons are in <LessonLink id="photonic_computing" />, and the full key accounting, decoy states included, is in <LessonLink id="qkd_in_practice" />.</>,
          },
          {
            k: 'Not covered',
            v: 'Loophole-free Bell tests and their detection and locality conditions, process tomography of a gate, multiphoton interference, device-independent random number generation, timing jitter and dead time in the counting electronics, and building the optics: crystal phase matching, fibre coupling and alignment.',
          },
          {
            k: 'Further reading',
            v: 'H.-A. Bachor and T. C. Ralph, A Guide to Experiments in Quantum Optics, 2nd ed., Wiley-VCH (2004). M. Beck, Quantum Mechanics: Theory and Experiment, Oxford University Press (2012). D. N. Klyshko, Sov. J. Quantum Electron. 10, 1112 (1980). P. Grangier, G. Roger and A. Aspect, Europhys. Lett. 1, 173 (1986). C. K. Hong, Z. Y. Ou and L. Mandel, Phys. Rev. Lett. 59, 2044 (1987). P. G. Kwiat et al., Phys. Rev. Lett. 75, 4337 (1995). D. F. V. James, P. G. Kwiat, W. J. Munro and A. G. White, Phys. Rev. A 64, 052312 (2001). T. C. Ralph, N. K. Langford, T. B. Bell and A. G. White, Phys. Rev. A 65, 062324 (2002). J. L. O\'Brien et al., Nature 426, 264 (2003). M. Herrero-Collantes and J. C. Garcia-Escartin, Rev. Mod. Phys. 89, 015004 (2017).',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

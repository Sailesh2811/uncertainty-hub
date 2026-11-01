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
import QdOrdering from './figures/QdOrdering.jsx'
import QdThinning from './figures/QdThinning.jsx'
import QdDetectors from './figures/QdDetectors.jsx'
import QdHbt from './figures/QdHbt.jsx'
import QdHomodyne from './figures/QdHomodyne.jsx'
import QdHeterodyne from './figures/QdHeterodyne.jsx'
import QdLoss from './figures/QdLoss.jsx'
import './chapters.css'

/**
 * Quantum Photodetection, QTM 08 Introduction to Quantum Sensing (AICTE
 * syllabus line: "Quantum photodetection: square-law and linear detectors").
 *
 * Follows Gerry and Knight, Introductory Quantum Optics (the sections on
 * photodetection, coherence and homodyne detection), Loudon, The Quantum
 * Theory of Light, Bachor and Ralph, A Guide to Experiments in Quantum
 * Optics (detection), Hadfield, Nature Photonics 3, 696 (2009), and Wiseman
 * and Milburn, Quantum Measurement and Control (homodyne and heterodyne).
 *
 * Notation is shared with states_of_light, phase_space_and_tomography and
 * quantum_harmonic_oscillator: x = (a + a†)/√2, vacuum variance ½,
 * x_θ = (a e^(−iθ) + a† e^(iθ))/√2, squeezing in dB as 10 log10(e^(2r)),
 * efficiency η as a beam splitter, Var → η Var + (1 − η)/2.
 *
 * Eight parts on four pages:
 *
 *  - 01 square-law detection: a detector measures a†a; the vacuum never clicks.
 *  - 02 efficiency as binomial thinning: Poisson stays Poisson, g2 never moves.
 *  - 03 real single-photon detectors: efficiency, dark counts, dead time, jitter.
 *  - 04 click detectors and number resolution; g2 from an HBT setup.
 *  - 05 balanced homodyne: the difference count is a quadrature.
 *  - 06 heterodyne: both quadratures at the price of one vacuum unit.
 *  - 07 loss limits squeezing; detectors inside sensors.
 *  - 08 the chapter on one page.
 *
 * Every number comes from lib/sensing/photodetection.js; the chapter test
 * pins the worked examples against it.
 */

const FIGURES = ['ordering', 'thinning', 'detectors', 'hbt', 'homodyne', 'heterodyne', 'loss']

const RECORD = [
  { k: 'Assumes', v: <>Photodiodes, responsivity and shot noise from <LessonLink id="classical_sensing_and_noise" />, POVMs from <LessonLink id="quantum_measurement_theory" />, and Fock, coherent, thermal and squeezed states with their quadratures from <LessonLink id="states_of_light" />.</> },
  { k: 'Figures', v: '7, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'A photon-absorbing detector measures the normally ordered ⟨a†a⟩, so the vacuum never clicks.', rests: 'The other order, ⟨aa†⟩ = n̄ + 1, would make the vacuum click (Fig. 1). 1 µW at 1550 nm is 7.80 × 10¹² photons per second, 1.00 µA at η = 0.8.' },
  { claim: 'Efficiency η thins the photon number binomially. A coherent state stays Poisson, a thermal state stays thermal, a Fock state spreads, and g2 does not change.', rests: 'Fock |2⟩ at η = 0.5 gives counts 0, 1, 2 with 0.25, 0.5, 0.25: Fano 0.5, g2 0.5 (Fig. 2).' },
  { claim: 'Real single-photon detectors trade efficiency, dark counts, dead time and jitter.', rests: 'A 50 ns dead time loses 4.8% of a 10⁶ per s stream and 33% of 10⁷ (Fig. 3).' },
  { claim: 'A click detector cannot tell one photon from two. Two of them behind a beam splitter still measure g2.', rests: 'One photon gives g2 = 0.0008 with 10⁻⁴ dark counts; a coherent beam gives 1; weak thermal light 1.95 (Fig. 4).' },
  { claim: 'Balanced homodyne turns a quadrature into a current. The vacuum sets the shot-noise level, the reference for every squeezing figure.', rests: 'The difference count is √(2 NLO) times the quadrature; 10 dB of squeezing reads −10 dB at θ = 0 and +10 dB at 90° (Fig. 5).' },
  { claim: 'Heterodyne measures x and p at once and adds one vacuum unit, ½, to each variance.', rests: 'The vacuum reads 1, which is +3.01 dB; 10 dB squeezed reads only 0.55 (Fig. 6).' },
  { claim: 'Loss mixes in vacuum, so squeezing measured at efficiency η can never beat 10 log10(1 − η).', rests: '10 dB at η = 0.9 reads −7.21 dB; 15 dB needs η above 0.968 (Fig. 7).' },
]

export default function PhotodetectionChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('quantum_photodetection', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="quantum_photodetection"
        title="Quantum Photodetection"
        lede="Every optical quantum sensor ends at a detector. A detector is not a passive window: it is a measurement, and which measurement it makes decides what the sensor can see. This lesson covers the two kinds. Square-law detectors count photons. Linear detectors read a field quadrature."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Say why a photodetector measures a†a and why the vacuum does not click.</li>
            <li>Predict the counts a detector of efficiency η records from a given state.</li>
            <li>Compare single-photon detectors by efficiency, dark counts, dead time and jitter.</li>
            <li>Measure g2 with two click detectors and read the result.</li>
            <li>Explain how balanced homodyne measures a quadrature against the shot-noise level.</li>
            <li>Say what heterodyne measures and what it costs.</li>
            <li>Compute how much squeezing survives a detector of efficiency η.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-square-law') && (
      <Part
        id="part-square-law"
        index={1}
        eyebrow="Square-law detection"
        title="A detector measures photon number"
        lede="A photodetector absorbs light and reports electrons. That makes it a measurement of a†a, and that one fact explains why the vacuum is dark."
      >
        <Split>
        <Prose>
          <p>
            A photodiode turns each absorbed photon into a free electron with
            probability η, the quantum efficiency. The current is therefore
            proportional to the photon rate. Classically the photon rate is
            proportional to the intensity, the square of the field amplitude.
            A detector that responds to the square of the field is called a
            square-law detector.
          </p>
          <p>
            In quantum optics the field is an operator, so its square needs an
            order. Glauber worked out the answer in 1963. An absorbing detector
            removes a photon, so its rate depends on how many photons there are
            to remove:
          </p>
          <MathText value="\text{count rate} \;\propto\; \langle a^\dagger a \rangle \;=\; \bar n" display />
          <p>
            Here a† is the creation operator and a the annihilation operator
            of the mode, as in <LessonLink id="quantum_harmonic_oscillator" />.
            The product a†a, with every a† to the left of every a, is called
            normally ordered. Its mean is the mean photon number n̄.
          </p>
          <p>
            The other order gives ⟨aa†⟩ = n̄ + 1. That extra 1 is the
            zero-point energy of the mode. If a detector responded to it, a
            detector in a dark room would still click. It does not, because
            the vacuum has no photon to give up. Fig. 1 shows both orders for
            four states.
          </p>
        </Prose>

        <Figure
          id="ordering"
          label="Normal order and the other order"
          caption="Two bars per state. The first is ⟨a†a⟩, which a photon-absorbing detector responds to. The second is ⟨aa†⟩, which is always one larger. Choose Vacuum: the first bar is 0, so a detector reports nothing, even though the second bar is 1."
        >
          <QdOrdering />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="From microwatts to photons"
          question="A beam of 1 µW at 1550 nm falls on a photodiode with η = 0.8. How many photons arrive per second, and what current flows?"
          steps={[
            { do: 'Photon energy hc/λ = (6.626 × 10⁻³⁴ × 2.998 × 10⁸)/(1550 × 10⁻⁹) = 1.282 × 10⁻¹⁹ J.', why: 'E = hf = hc/λ.' },
            { do: 'Photon rate = 10⁻⁶ / 1.282 × 10⁻¹⁹ = 7.80 × 10¹² per second.', why: 'Power divided by energy per photon.' },
            { do: 'Electron rate = 0.8 × 7.80 × 10¹² = 6.24 × 10¹² per second.', why: 'Each photon frees an electron with probability η.' },
            { do: 'Current = 6.24 × 10¹² × 1.602 × 10⁻¹⁹ C = 1.00 µA.', why: 'One electron charge per counted photon.' },
          ]}
          answer={<p>7.80 × 10¹² photons per second and 1.00 µA, a responsivity of 1.00 A/W. The detector counts photons, so the current carries the photon statistics of the light.</p>}
        />

        <Rail>
          <Takeaway>
            A photon-absorbing detector measures n = a†a, normally ordered. Its
            rate is proportional to n̄, and the vacuum gives none.
          </Takeaway>

          <Trap
            claim="The vacuum has zero-point energy, so a perfect detector should see it."
            truth="An absorbing detector must take a photon out of the field. The vacuum has none to give, so ⟨a†a⟩ = 0. The zero-point energy shows up as noise in homodyne detection (part 05), not as clicks."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A thermal state has n̄ = 2. What do ⟨a†a⟩ and ⟨aa†⟩ equal, and which sets the count rate?"
          answer="⟨a†a⟩ = 2 and ⟨aa†⟩ = 3. The count rate follows ⟨a†a⟩ = 2."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-thinning') && (
      <Part
        id="part-thinning"
        index={2}
        eyebrow="Efficiency"
        title="Losing photons is binomial thinning"
        lede="A detector with efficiency η misses each photon independently. That rule decides what happens to every photon-number distribution."
      >
        <Split>
        <Prose>
          <p>
            Model an imperfect detector as a perfect one behind a beam splitter
            that passes each photon with probability η. The photons are lost
            independently. If n photons arrive, the number counted k follows
            the binomial distribution:
          </p>
          <MathText value="P_{\text{count}}(k) \;=\; \sum_{n \ge k} P(n)\, \binom{n}{k}\, \eta^{k}(1-\eta)^{n-k}" display />
          <p>
            This is called binomial thinning. Three results follow, and Fig. 2
            shows each.
          </p>
          <p>
            A coherent state has Poisson photon numbers with mean |α|². After
            thinning it is still Poisson, with mean η|α|². A thermal state stays
            thermal, with mean ηn̄. A Fock state |N⟩, with exactly N photons,
            becomes a binomial with mean ηN.
          </p>
          <p>
            Two numbers summarise a count distribution. The Fano factor is the
            variance divided by the mean: 1 for Poisson, below 1 for
            sub-Poissonian light. The second-order coherence g2 compares the
            chance of two photons together with the chance for independent
            ones:
          </p>
          <MathText value="g^{(2)} \;=\; \frac{\langle n(n-1)\rangle}{\langle n\rangle^2}" display />
          <p>
            Thinning pulls the Fano factor toward 1. It leaves g2 exactly
            where it was: both ⟨n(n − 1)⟩ and ⟨n⟩² scale by η². So g2 is the
            number to quote when the efficiency is uncertain.
          </p>
        </Prose>

        <Figure
          id="thinning"
          label="Counts after an efficiency η"
          caption="Dashed outlines: the photon numbers arriving, mean 2. Filled bars: the counts recorded at efficiency η. Choose Fock |2⟩ at η = 0.5: the counts spread to 0, 1 and 2 with 0.25, 0.5 and 0.25. The Fano factor rises from 0 to 0.5, while g2 stays 0.5. Coherent stays Poisson with g2 = 1, and thermal keeps g2 = 2."
        >
          <QdThinning />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Two states with the same mean"
          question="A coherent state with |α|² = 4 and the Fock state |2⟩ each meet a detector. The coherent state meets η = 0.25 and |2⟩ meets η = 0.5. What is counted?"
          steps={[
            { do: 'Coherent: Poisson with mean 0.25 × 4 = 1, so P(0) = e⁻¹ = 0.368.', why: 'Thinning a Poisson gives a Poisson of mean η|α|².' },
            { do: '|2⟩: P(0) = 0.5² = 0.25, P(1) = 2 × 0.5 × 0.5 = 0.5, P(2) = 0.25.', why: 'Binomial with N = 2 and η = 0.5.' },
            { do: 'Fano for |2⟩: variance 0.5 over mean 1, so 0.5.', why: 'Binomial variance Nη(1 − η) = 0.5.' },
            { do: 'g2 for |2⟩ = ⟨n(n − 1)⟩/⟨n⟩² = 0.5/1 = 0.5, as before the loss.', why: 'Only k = 2 contributes to n(n − 1): 2 × 0.25 = 0.5.' },
          ]}
          answer={<p>Both average 1 count, but the coherent state counts with Fano 1 and g2 = 1, and |2⟩ with Fano 0.5 and g2 = 0.5. g2 still shows the light was not classical.</p>}
        />

        <Rail>
          <Takeaway>
            Efficiency thins photons binomially. Poisson stays Poisson, thermal
            stays thermal, Fock spreads. Fano moves toward 1; g2 does not move.
          </Takeaway>

          <Trap
            claim="Enough loss turns any light into ordinary, Poisson light."
            truth="Loss pulls the Fano factor toward 1 but never past it, and it leaves g2 unchanged. Sub-Poissonian light stays sub-Poissonian at any η above 0; it just becomes harder to see in the variance."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A single photon |1⟩ meets a detector with η = 0.6. What is the chance of a count?"
          answer="0.6. Thinning |1⟩ gives one count with probability η and none with 1 − η."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-detectors') && (
      <Part
        id="part-detectors"
        index={3}
        eyebrow="Real detectors"
        title="Efficiency, dark counts, dead time and jitter"
        lede="Every single-photon detector is a compromise between four numbers. Which one matters most depends on the sensor."
      >
        <Split>
        <Prose>
          <p>
            A single-photon detector produces an electrical pulse, called a
            click, from one photon. Four kinds dominate.
          </p>
          <p>
            A single-photon avalanche diode (SPAD) is a photodiode biased
            above breakdown. One electron starts an avalanche of millions.
            Silicon SPADs work in the visible; InGaAs SPADs work at the
            1550 nm telecom wavelength but are noisier. A superconducting
            nanowire single-photon detector (SNSPD) is a thin wire held just
            below its critical current. An absorbed photon breaks the
            superconductivity in a small spot and a voltage pulse appears. A
            photomultiplier tube (PMT) frees an electron from a photocathode
            and multiplies it through a chain of electrodes.
          </p>
          <p>
            The four numbers in Fig. 3 are these. The efficiency η is the
            chance a photon gives a click. A dark count is a click with no
            photon, from heat or stray light. The dead time is how long the
            detector is blind after a click. The timing jitter is the spread
            in when the click arrives.
          </p>
          <p>
            Dark counts are quoted per second. What matters is the chance of
            one inside the time window you look in. 100 dark counts per second
            in a 1 ns window gives a dark-count probability d = 100 × 10⁻⁹ =
            10⁻⁷ per window.
          </p>
          <p>
            Dead time makes a detector undercount at high rates. If each click
            blinds it for τ, a true rate R is measured as
          </p>
          <MathText value="R_{\text{measured}} \;=\; \frac{R}{1 + R\tau}" display />
        </Prose>

        <Figure
          id="detectors"
          label="Four single-photon detectors"
          caption="Typical ranges, not one device: compare across a row to see each detector's trade, and down a column to see who leads on that number. Nanowires lead on efficiency, dark counts and jitter, at the cost of a cryostat. InGaAs SPADs reach 1550 nm but have long dead times and many dark counts. Ranges from Hadfield (2009) and Eisaman and others (2011), with nanowires updated to recent devices."
        >
          <QdDetectors />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="When a detector saturates"
          question="A silicon SPAD has a dead time τ = 50 ns. What rate does it report for true rates of 10⁶ and 10⁷ photons per second (after efficiency)?"
          steps={[
            { do: 'Rτ = 10⁶ × 50 × 10⁻⁹ = 0.05, so R measured = 10⁶/1.05 = 952,381 per second.', why: 'R/(1 + Rτ).' },
            { do: 'That misses 4.8% of the clicks.', why: '1 − 1/1.05.' },
            { do: 'Rτ = 10⁷ × 50 × 10⁻⁹ = 0.5, so R measured = 10⁷/1.5 = 6.67 × 10⁶ per second.', why: 'The same formula.' },
            { do: 'That misses 33% of the clicks.', why: '1 − 1/1.5.' },
          ]}
          answer={<p>At 10⁶ per second the loss is 4.8%; at 10⁷ it is a third. Above about 1/τ = 2 × 10⁷ per second the detector cannot keep up at all.</p>}
        />

        <Rail>
          <Takeaway>
            Four numbers describe a single-photon detector: η, dark counts per
            window, dead time τ and jitter. Rates above about 1/τ are
            undercounted.
          </Takeaway>

          <RealWorld title="Which detector for which sensor">
            Quantum key distribution over fibre runs at 1550 nm and needs low
            dark counts over long distances, which is why nanowires are now
            common there. A diamond magnetometer counts red fluorescence near
            700 nm, where silicon SPADs work at room temperature.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="A detector has 1,000 dark counts per second and you look in 10 ns windows. What is the dark-count probability per window?"
          answer="1,000 × 10 × 10⁻⁹ = 10⁻⁵ per window."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-hbt') && (
      <Part
        id="part-hbt"
        index={4}
        eyebrow="Clicks and g2"
        title="A click cannot count, but two clicks can test"
        lede="Most single-photon detectors only say click or no click. Two of them behind a beam splitter still measure whether photons arrive together."
      >
        <Split>
        <Prose>
          <p>
            A click detector, also called an on/off detector, reports whether
            at least one photon was absorbed. One photon and five photons give
            the same click. A photon-number-resolving detector reports how
            many; some nanowire arrays and transition-edge sensors do this.
          </p>
          <p>
            For a coherent state of mean μ a click happens with probability
            1 − e<sup>−ημ</sup>. Weak laser pulses in key distribution use
            μ ≈ 0.1. A click detector cannot see that some pulses held two
            photons: at μ = 0.1 that is 4.9% of the non-empty pulses.
          </p>
          <p>
            Hanbury Brown and Twiss (HBT) measured g2 with clicks alone. The
            light meets a 50:50 beam splitter with a click detector on each
            output. Count the singles P<sub>1</sub> and P<sub>2</sub> and the
            coincidences P<sub>c</sub>, both clicking in the same window. Then
          </p>
          <MathText value="g^{(2)}_{\text{measured}} \;=\; \frac{P_c}{P_1 P_2}" display />
          <p>
            One photon can only go one way, so it never makes a coincidence:
            g2 = 0. That is the signature of a single-photon source. A
            coherent beam splits into two independent Poisson streams, so
            g2 = 1 exactly, even with dark counts. Thermal light arrives in
            bunches and gives about 2.
          </p>
        </Prose>

        <Figure
          id="hbt"
          label="g2 from two click detectors"
          caption="Light meets a 50:50 splitter with a click detector of efficiency 0.5 on each side. The readouts are the chance of each single, the coincidence and g2 = Pc/(P1 P2). Choose One photon: g2 is 0 with no dark counts and 0.0008 at 10⁻⁴. Coherent reads 1.0000 at any dark-count level. Thermal reads 1.9524, a little under 2, because a click detector reports two photons in one detector as one click."
        >
          <QdHbt />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Dark counts fake coincidences"
          question="A single photon meets the HBT setup with η = 0.5 per detector and a dark-count probability d = 10⁻⁴ per window on each. Find the measured g2."
          steps={[
            { do: 'Single: the photon reaches detector 1 and clicks with probability 0.25. With dark counts P1 = 1 − 0.75 × (1 − 10⁻⁴) = 0.250075.', why: 'No click needs no photon click and no dark count.' },
            { do: 'Coincidence: one detector clicks from the photon and the other from a dark count. Pc = 5.0 × 10⁻⁵.', why: 'The photon cannot click both.' },
            { do: 'g2 = 5.0 × 10⁻⁵ / 0.250075² = 0.0008.', why: 'Pc/(P1 P2).' },
          ]}
          answer={<p>g2 = 0.0008: far below 1, so the source is clearly single-photon, and the small residue is the detectors, not the light.</p>}
        />

        <Rail>
          <Takeaway>
            A click detector reports at least one photon. Two behind a
            splitter measure g2 = Pc/(P1 P2): 0 for one photon, 1 for a
            coherent beam, about 2 for thermal light.
          </Takeaway>

          <Trap
            claim="An attenuated laser pulse with μ = 0.1 is a single photon."
            truth="It is a coherent state with g2 = 1. Most pulses are empty and 4.9% of the non-empty ones carry two or more photons. A true single-photon source has g2 near 0."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Why does a coherent beam give g2 = 1 in the HBT setup even with dark counts?"
          answer="A coherent state split in two gives two independent Poisson streams, and dark counts are independent too. Independent clicks make Pc = P1 P2 exactly."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-homodyne') && (
      <Part
        id="part-homodyne"
        index={5}
        eyebrow="Linear detection"
        title="Balanced homodyne reads a quadrature"
        lede="Mix the signal with a strong laser and subtract two photocurrents. What is left is proportional to one quadrature of the signal."
      >
        <Split>
        <Prose>
          <p>
            A quadrature is one component of the field, like the real or
            imaginary part of a complex amplitude. With the conventions of{' '}
            <LessonLink id="states_of_light" />, x = (a + a†)/√2 and
            p = (a − a†)/(i√2), and the quadrature at angle θ is
          </p>
          <MathText value="x_\theta \;=\; \frac{a\,e^{-i\theta} + a^\dagger e^{i\theta}}{\sqrt 2}" display />
          <p>
            Balanced homodyne measures x<sub>θ</sub>. The signal meets a strong
            coherent beam, the local oscillator (LO), on a 50:50 beam splitter.
            Each output goes to a photodiode, and the two counts are
            subtracted. θ is the phase of the LO relative to the signal.
          </p>
          <p>
            With N<sub>LO</sub> local oscillator photons per window, the
            difference count is
          </p>
          <MathText value="n_c - n_d \;=\; \sqrt{2 N_{\text{LO}}}\; x_\theta" display />
          <p>
            The LO amplifies the signal's quadrature. Its own intensity noise
            cancels in the subtraction, which is why the detector is balanced.
          </p>
          <p>
            Block the signal and the input is the vacuum, with Var(x<sub>θ</sub>)
            = ½. The difference count then has variance N<sub>LO</sub>. This is
            the shot-noise level, and it is the reference for every homodyne
            measurement. Noise below it is squeezing; noise above it is excess
            noise. Both are quoted in dB, 10 log<sub>10</sub>(Var/½).
          </p>
        </Prose>

        <Figure
          id="homodyne"
          label="Homodyne noise against the oscillator phase"
          caption="The curve is the noise of the quadrature at angle θ relative to shot noise, in dB, as θ sweeps from 0° to 180°. The dashed line at 0 dB is the vacuum. A coherent state lies on it: its mean moves with θ, its noise does not. Thermal light with n̄ = 1 sits 4.77 dB above. 10 dB of squeezing reads −10 dB at θ = 0 and +10 dB at 90°. Lower η and every curve moves toward 0 dB."
        >
          <QdHomodyne />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Counts behind a homodyne"
          question="The LO delivers 10⁶ photons per window. Find the difference-count variance for the vacuum and for 10 dB of squeezing at θ = 0, and the mean for a coherent state α = 2 at θ = 0."
          steps={[
            { do: 'Vacuum: 2 × 10⁶ × ½ = 10⁶.', why: 'Variance 2 NLO times the quadrature variance: the shot-noise level equals NLO.' },
            { do: '10 dB squeezing: Var(x) = ½ × 0.1 = 0.05, so 2 × 10⁶ × 0.05 = 10⁵.', why: '10 dB means e⁻²ʳ = 0.1.' },
            { do: 'Coherent α = 2: x has mean √2 × 2 = 2.828, so the difference mean is √(2 × 10⁶) × 2.828 = 4,000.', why: 'The quadrature mean is √2 |α| cos(θ − φ).' },
          ]}
          answer={<p>Shot noise is 10⁶; squeezing brings it to 10⁵, ten times lower, which is −10 dB. The coherent signal shifts the mean to 4,000 counts without changing the noise.</p>}
        />

        <Rail>
          <Takeaway>
            Balanced homodyne gives a current proportional to x<sub>θ</sub>, with θ set
            by the oscillator phase. The vacuum fixes the shot-noise level, 0
            dB, against which squeezing is measured.
          </Takeaway>

          <Trap
            claim="Shot noise is the noise of the local oscillator, so a quieter laser would remove it."
            truth="Balancing cancels the oscillator's own intensity noise. What remains at the shot-noise level is the vacuum entering the signal port. Only a squeezed input can go below it."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Thermal light with n̄ = 1 enters a homodyne. What does it read in dB relative to shot noise, and does θ matter?"
          answer="Var = n̄ + ½ = 1.5, so 10 log10(1.5/0.5) = 4.77 dB, the same at every θ."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-heterodyne') && (
      <Part
        id="part-heterodyne"
        index={6}
        eyebrow="Heterodyne"
        title="Both quadratures at once, for one unit of vacuum"
        lede="x and p do not commute, so no measurement reads both exactly. Heterodyne reads both anyway, and pays in noise."
      >
        <Split>
        <Prose>
          <p>
            Homodyne measures one quadrature per run. To see x and p of the
            same pulse, split the signal on a 50:50 beam splitter and homodyne
            one half at θ = 0 and the other at θ = 90°. This is heterodyne
            detection, also called double homodyne. A single detector with an
            LO at a slightly shifted frequency does the same thing.
          </p>
          <p>
            The splitter's empty port lets in vacuum. Each half carries the
            signal plus vacuum noise. Rescaled to the signal, each outcome has
            one extra unit of ½ in its variance:
          </p>
          <MathText value="\mathrm{Var}_{\text{het}}(x) \;=\; \mathrm{Var}(x) + \tfrac12, \qquad \mathrm{Var}_{\text{het}}(p) \;=\; \mathrm{Var}(p) + \tfrac12" display />
          <p>
            For the vacuum each variance doubles, from ½ to 1, which is +3.01
            dB. This extra noise is not a flaw of the hardware. x and p do not
            commute, and the uncertainty relation says a joint reading of both
            must add at least this much.
          </p>
          <p>
            The outcomes (x, p) of heterodyne are distributed exactly as the
            Husimi Q function of the state from{' '}
            <LessonLink id="phase_space_and_tomography" />. Heterodyne is the
            measurement that draws Q. It is also what coherent optical
            receivers use to read the amplitude and phase of a signal.
          </p>
        </Prose>

        <Figure
          id="heterodyne"
          label="Homodyne spread and heterodyne spread"
          caption="Dots: 400 heterodyne outcomes (x, p), seeded. Dashed ellipse: the state's own spread, which homodyne finds one quadrature at a time. Solid ellipse: the heterodyne spread, each variance plus ½. For the vacuum the variance goes from 0.5 to 1. For 10 dB of squeezing the narrow axis goes from 0.05 to 0.55, so most of the squeezing disappears."
        >
          <QdHeterodyne />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Heterodyne on squeezed light"
          question="10 dB of squeezing has Var(x) = 0.05 and Var(p) = 5. What does heterodyne read, and how far below the heterodyne vacuum is the squeezed quadrature?"
          steps={[
            { do: 'Var het(x) = 0.05 + 0.5 = 0.55, and Var het(p) = 5 + 0.5 = 5.5.', why: 'One vacuum unit added to each.' },
            { do: 'The heterodyne vacuum reads 1 in each quadrature.', why: '0.5 + 0.5.' },
            { do: '10 log10(0.55/1) = −2.60 dB.', why: 'Compare with the heterodyne vacuum.' },
          ]}
          answer={<p>10 dB of squeezing shows as only 2.6 dB below the heterodyne vacuum. To see squeezing, measure one quadrature with homodyne.</p>}
        />

        <Rail>
          <Takeaway>
            Heterodyne reads x and p together and adds ½ to each variance.
            Its outcomes sample the Q function. Homodyne is the choice for
            squeezing; heterodyne for amplitude and phase together.
          </Takeaway>

          <Trap
            claim="Heterodyne's extra noise could be engineered away with better detectors."
            truth="It comes from measuring two observables that do not commute. Any joint measurement of x and p adds at least one vacuum unit, whatever the hardware."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A coherent state α = 2 is measured with heterodyne. What are the means and variances of the outcomes x and p?"
          answer="Means √2 × 2 = 2.828 in x and 0 in p (for real α); variances 0.5 + 0.5 = 1 in each."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-loss') && (
      <Part
        id="part-loss"
        index={7}
        eyebrow="Loss and sensors"
        title="Efficiency caps the squeezing you can see"
        lede="Every missed photon is replaced by vacuum. For squeezed light that sets a hard floor, and it is why squeezed sensors chase efficiency above 0.97."
      >
        <Split>
        <Prose>
          <p>
            An efficiency η works like a beam splitter that keeps a fraction η
            of the light and mixes in vacuum for the rest. For a quadrature
            variance V:
          </p>
          <MathText value="V_{\text{measured}} \;=\; \eta V + (1-\eta)\,\tfrac12" display />
          <p>
            Squeezing r gives V = e<sup>−2r</sup>/2. Relative to shot noise,
            the measured noise is ηe<sup>−2r</sup> + 1 − η. However large r
            is, the first term cannot go below 0, so the measured squeezing can
            never beat
          </p>
          <MathText value="10 \log_{10}(1 - \eta)\ \text{dB}" display />
          <p>
            At η = 0.9 the floor is −10 dB. To see 15 dB at all, 1 − η must be
            below 10<sup>−1.5</sup>, so η must be above 0.968. Vahlbruch and
            others reported 15 dB in 2016 only after making every loss in the
            chain, detectors included, a few percent or less.
          </p>
          <p>
            Detectors set limits inside working sensors too. Advanced LIGO
            injects squeezed vacuum into its interferometer and reads the
            output with a homodyne-style readout, in which a small offset of
            the main laser acts as the local oscillator. Optical losses between
            the squeezer and the photodiodes are a large part of why the
            improvement it reported in 2019 was about 3 dB, well below what the
            squeezer itself produces. A diamond
            magnetometer in <LessonLink id="sensors_in_the_field" /> uses the
            other kind of detector: it counts fluorescence photons, and its
            sensitivity improves with the square root of the collected counts.
          </p>
        </Prose>

        <Figure
          id="loss"
          label="Measured squeezing against efficiency"
          caption="Solid: the squeezing measured at efficiency η when the chosen amount is injected. Dashed: the floor 10 log10(1 − η), reached only with infinite squeezing. Cyan line: the efficiency 0.968 below which 15 dB cannot be seen. Set 10 dB and η = 0.9: −7.21 dB. Inject 20 dB at η = 0.95: only −12.25 dB, close to the floor of −13.01 dB."
        >
          <QdLoss />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="How much of 10 dB survives"
          question="10 dB of squeezing reaches a homodyne with η = 0.9. What squeezing and anti-squeezing are measured?"
          steps={[
            { do: 'e⁻²ʳ = 0.1, so the squeezed noise is 0.9 × 0.1 + 0.1 = 0.19 of shot noise.', why: 'ηe⁻²ʳ + 1 − η.' },
            { do: '10 log10(0.19) = −7.21 dB.', why: 'Convert to dB.' },
            { do: 'Anti-squeezed: 0.9 × 10 + 0.1 = 9.1 of shot noise, 10 log10(9.1) = +9.59 dB.', why: 'e²ʳ = 10 on the other quadrature.' },
          ]}
          answer={<p>−7.21 dB of squeezing and +9.59 dB of anti-squeezing. A 10% loss cost almost 3 dB of squeezing but under 0.5 dB of anti-squeezing.</p>}
        />

        <Rail>
          <Takeaway>
            Loss mixes in vacuum: V → ηV + (1 − η)/2. Measured squeezing can
            never beat 10 log10(1 − η); 15 dB needs η above 0.968.
          </Takeaway>

          <RealWorld title="Why the anti-squeezing tells you the loss">
            Experiments report both numbers. Loss shrinks the squeezing far
            more than the anti-squeezing, so the pair together tells you how
            much was injected and how much was lost along the way.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="A detector has η = 0.95. What is the most squeezing it could ever show?"
          answer="10 log10(0.05) = −13.01 dB, reached only with infinite squeezing."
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
        lede="Seven claims, each next to the number or figure that supports it."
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
            Square-law detectors count photons and measure g2. Linear detectors
            read quadratures against the shot-noise level. Efficiency thins
            counts, adds vacuum to quadratures, and caps squeezing at
            10 log10(1 − η).
          </Takeaway>

          <SelfCheck
            question="A source gives g2 = 0.05 at η = 0.3. What would it give at η = 0.9?"
            answer="0.05. Binomial loss does not change g2, so the efficiency only changes how long the measurement takes."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below has three benches: a counter that thins Fock, coherent and thermal light and measures g2 with click detectors, a homodyne that sweeps the oscillator phase and samples the difference current, and an efficiency bench for squeezing. Next in the course is <LessonLink id="entangled_probes" />, where squeezed and entangled probes beat the standard quantum limit, and the detectors of this lesson decide how much of that gain survives.</>}
        settled={[
          'Say why a photodetector measures a†a and the vacuum does not click.',
          'Thin a photon-number distribution by η, and know g2 does not change.',
          'Compare detectors by efficiency, dark counts, dead time and jitter.',
          'Measure g2 with two click detectors.',
          'Read a quadrature with balanced homodyne against shot noise.',
          'Say what heterodyne adds, and why.',
          'Compute the squeezing that survives an efficiency η.',
        ]}
        deferred={[
          {
            k: 'Photon-number-resolving detectors',
            v: 'Transition-edge sensors and multiplexed nanowire arrays count photons directly. They let a lab measure a full photon-number distribution, at the cost of speed or cooling.',
          },
          {
            k: 'Time-resolved detection',
            v: 'Real homodyne detectors have a finite bandwidth, and squeezing is quoted at a sideband frequency. That spectral picture is in Bachor and Ralph.',
          },
          {
            k: 'Further reading',
            v: 'C. C. Gerry and P. L. Knight, Introductory Quantum Optics, the sections on photodetection, the HBT experiment and homodyne detection. R. Loudon, The Quantum Theory of Light, on photocounting. H.-A. Bachor and T. C. Ralph, A Guide to Experiments in Quantum Optics, on detection. R. H. Hadfield, Nature Photonics 3, 696 (2009). M. D. Eisaman, J. Fan, A. Migdall and S. V. Polyakov, Rev. Sci. Instrum. 82, 071101 (2011). H. M. Wiseman and G. J. Milburn, Quantum Measurement and Control, on homodyne and heterodyne detection. H. Vahlbruch and others, PRL 117, 110801 (2016), for 15 dB of squeezing. M. Tse and others, PRL 123, 231107 (2019), for squeezing in Advanced LIGO.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

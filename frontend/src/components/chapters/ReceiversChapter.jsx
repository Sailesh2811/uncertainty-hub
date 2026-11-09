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
import RxChain from './figures/RxChain.jsx'
import RxSpeed from './figures/RxSpeed.jsx'
import RxNoise from './figures/RxNoise.jsx'
import RxQ from './figures/RxQ.jsx'
import RxWaterfall from './figures/RxWaterfall.jsx'
import RxApd from './figures/RxApd.jsx'
import RxLimit from './figures/RxLimit.jsx'
import RxEye from './figures/RxEye.jsx'
import RxCoherent from './figures/RxCoherent.jsx'
import './chapters.css'

/**
 * Receivers and Noise, the third lesson of the Optical Communication
 * elective (AICTE: receivers, photodetectors, noise, NEP, transimpedance
 * amplifiers).
 *
 * The photodiode and its noise sources are taught in Classical Sensing and
 * Noise, detectors as quantum measurements in Quantum Photodetection, and the
 * transimpedance amplifier in Electronics for the Lab. This chapter recaps
 * each in a sentence and spends its length on the communication receiver:
 * how noise turns into a bit error rate, and what that costs in power.
 *
 * Follows Agrawal, Fiber-Optic Communication Systems (the receiver and
 * receiver-sensitivity chapters), Keiser, Optical Fiber Communications 5e,
 * and Senior, Optical Fiber Communications 3e (photodetectors, receiver
 * noise and performance); McIntyre (1966) for APD excess noise.
 *
 *  - 01 the receiver chain.
 *  - 02 how fast a photodiode can be.
 *  - 03 the noise, in one table.
 *  - 04 from noise to errors: Q and the bit error rate.
 *  - 05 receiver sensitivity and the bit rate.
 *  - 06 avalanche photodiodes and the best gain.
 *  - 07 the quantum limit.
 *  - 08 eye diagrams and inter-symbol interference.
 *  - 09 coherent receivers and error correction.
 *  - 10 the chapter on one page.
 *
 * Every number comes from lib/comm/receivers.js; the chapter test pins them.
 */

const FIGURES = ['chain', 'speed', 'noise', 'q', 'waterfall', 'apd', 'limit', 'eye', 'coherent']

const RECORD = [
  { k: 'Assumes', v: <>Responsivity, shot noise, Johnson noise and NEP from <LessonLink id="classical_sensing_and_noise" />, the Gaussian distribution from <LessonLink id="statistics_and_noise" />, and decibels and dBm from <LessonLink id="optical_links" />. <LessonLink id="transmitters_and_modulation" /> explains the on-off signal this receiver reads.</> },
  { k: 'Figures', v: '9, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Nine worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'A receiver turns light into a current (photodiode), the current into a voltage (TIA), and the voltage into a 1 or a 0 (decision circuit).', rests: 'At −20 dBm a 1 gives 20.0 µA and 10.0 mV with R = 1.00 A/W and RF = 500 Ω (Fig. 1).' },
  { claim: 'A photodiode\'s speed is set by the transit time and the RC time, and a depletion width balances the two.', rests: 'W = 1 µm: 10.0 ps and 4.04 ps, 11.3 GHz; the best W, 0.635 µm, gives 12.5 GHz (Fig. 2).' },
  { claim: 'Near its sensitivity a PIN receiver is limited by the thermal noise of its front end.', rests: 'Thermal 0.576 µA against signal shot 0.106 µA; shot noise only wins above −9.86 dBm (Fig. 3).' },
  { claim: 'BER = ½ erfc(Q/√2), with Q = (I1 − I0)/(σ1 + σ0). Q = 6 gives one error in a billion bits; Q = 7 one in a trillion.', rests: 'Q = 6 gives 9.87 × 10⁻¹⁰; Q = 7 gives 1.28 × 10⁻¹²; at −25 dBm Q = 5.45 and BER 2.48 × 10⁻⁸ (Fig. 4).' },
  { claim: 'Sensitivity is the least power for the target BER. A thermal-limited receiver needs P̄ = Qσ/R, which grows as the square root of the bit rate.', rests: '−24.58 dBm at 10 Gb/s; −27.61 at 2.5 and −21.54 at 40 Gb/s (Fig. 5).' },
  { claim: 'An APD\'s gain lifts the signal over thermal noise, but its excess noise sets a best gain.', rests: 'kA = 0.7 at −30 dBm: Q rises from 1.73 to 8.90 at M = 10.5; sensitivity improves by 7.98 dB (Fig. 6).' },
  { claim: 'A perfect photon counter needs about 10 photons per bit for BER 10⁻⁹. Real receivers need hundreds to thousands.', rests: 'BER = ½ exp(−Np) gives 10.0 photons per bit; the APD needs 433 and the PIN 2,717 (Fig. 7).' },
  { claim: 'A receiver that is too slow lets each bit spill into the next and closes the eye even without noise.', rests: 'Opening 0.975 at 0.7 B and 0.584 at 0.25 B; with σ = 0.15 the BER rises from 4.75 × 10⁻⁴ to 9.50 × 10⁻³ (Fig. 8).' },
  { claim: 'A strong local oscillator makes a coherent receiver shot-noise limited, at ηPs/(hνΔf), whatever its amplifier.', rests: '−40 dBm signal: 7.60 dB SNR at a −20 dBm LO, 20.15 dB at 0 dBm, limit 20.96 dB (Fig. 9).' },
]

export default function ReceiversChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('receivers_and_noise', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="receivers_and_noise"
        title="Receivers and Noise"
        lede="At the end of a fibre a few microwatts of light arrive, ten billion times a second, and a receiver has to say for each moment whether it was a 1 or a 0. Noise makes it sometimes wrong. This lesson follows the receiver from photodiode to decision, turns its noise into a bit error rate, and asks how little light it can work with, down to the limit set by counting photons."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Name the stages of an optical receiver and the current or voltage at each.</li>
            <li>Estimate a photodiode&apos;s bandwidth from its transit and RC times.</li>
            <li>List a receiver&apos;s noise terms and say which one limits it.</li>
            <li>Turn a Q factor into a bit error rate and back.</li>
            <li>Find a receiver&apos;s sensitivity and say how it changes with bit rate.</li>
            <li>Explain why an avalanche photodiode has a best gain.</li>
            <li>Derive the quantum limit of about 10 photons per bit.</li>
            <li>Read an eye diagram, and say why a coherent receiver reaches the shot-noise limit.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-chain') && (
      <Part
        id="part-chain"
        index={1}
        eyebrow="The receiver chain"
        title="From light to a bit, in three stages"
        lede="Every direct-detection receiver has the same three blocks. Each one changes what is carried: light to current, current to voltage, voltage to a decision."
      >
        <Split>
        <Prose>
          <p>
            The signal arriving is <b>on-off keying</b> (OOK): a 1 is a pulse
            of light and a 0 is no light. The <LessonLink id="transmitters_and_modulation" /> lesson
            built that signal. We describe it by its <b>average power</b> P̄.
            Half the bits are 1s, so a 1 carries 2P̄.
          </p>
          <p>
            <b>The photodiode</b> turns light into current with responsivity
            R = ηe/hν, where η is the quantum efficiency. You met R in <LessonLink id="classical_sensing_and_noise" />.
            At 1550 nm with η = 0.8, R = 1.00 A/W. A 1 gives I1 = 2RP̄ and
            a 0 gives I0 = 0.
          </p>
          <p>
            <b>The transimpedance amplifier</b> (TIA) turns the current into a
            voltage V = I R<sub>F</sub>, where R<sub>F</sub> is its feedback
            resistor. The op amp behind it is taught in <LessonLink id="electronics_for_quantum" />.
            Our receiver uses R<sub>F</sub> = 500 Ω.
          </p>
          <p>
            <b>The decision circuit</b> samples the voltage once per bit and
            compares it with a <b>threshold</b>. Above it, the bit is a 1;
            below, a 0. A wrong decision is a <b>bit error</b>, and the
            fraction of bits decided wrongly is the <b>bit error rate</b> (BER).
          </p>
        </Prose>

        <Figure
          id="chain"
          label="The three stages of a receiver"
          caption="Light at average power P̄ enters on the left. The photodiode makes a current, the TIA a voltage, and the decision circuit a stream of bits. Drag the power: at −20 dBm a 1 gives 20.0 µA and 10.0 mV. Every 10 dB less light gives ten times less current, while the noise added in the next part stays the same."
        >
          <RxChain />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Currents and photons at −20 dBm"
          question="The receiver gets P̄ = −20 dBm of OOK at 1550 nm and 10 Gb/s. Find the current and voltage in a 1, and how many photons a 1 contains."
          steps={[
            { do: '−20 dBm is 20 dB below 1 mW, a factor of 100: P̄ = 10 µW, so a 1 carries 20 µW.', why: 'dBm counts decibels above 1 mW, and a 1 has twice the average.' },
            { do: 'I1 = R × 20 µW = 1.00 × 20 µW = 20.0 µA.', why: 'Responsivity turns watts into amperes.' },
            { do: 'V1 = I1 RF = 20.0 µA × 500 Ω = 10.0 mV.', why: 'The TIA gives a voltage across its feedback resistor.' },
            { do: 'A bit lasts 100 ps, so a 1 holds 20 µW × 100 ps = 2.0 × 10⁻¹⁵ J, or 15,606 photons of 1.28 × 10⁻¹⁹ J.', why: 'Energy over photon energy hν.' },
          ]}
          answer={<p>20.0 µA, 10.0 mV and about 15,600 photons in each 1. Part 07 shows a perfect receiver could manage with about 20.</p>}
        />

        <Rail>
          <Takeaway>
            Photodiode, TIA, decision circuit. A 1 at average power P̄ gives
            I1 = 2RP̄; a 0 gives no current; the threshold sits between.
          </Takeaway>

          <Trap
            claim="A bit error means the light was lost."
            truth="The light usually arrived. Noise added in the receiver pushed the sample to the wrong side of the threshold. Part 04 turns that into a number."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="The power drops from −20 dBm to −30 dBm. What happens to the current in a 1?"
          answer="It falls ten times, to 2.00 µA. A drop of 10 dB is a factor of ten in power, and the photodiode current is proportional to power."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-speed') && (
      <Part
        id="part-speed"
        index={2}
        eyebrow="Photodiode speed"
        title="How fast a photodiode can be"
        lede="A receiver at 10 Gb/s must follow a change in 100 ps. Two times limit how fast a PIN photodiode answers."
      >
        <Split>
        <Prose>
          <p>
            A <b>PIN photodiode</b> has a thin intrinsic layer between p and
            n regions. Under reverse bias that layer is the <b>depletion
            region</b>, of width W. Light absorbed there makes electrons and
            holes that the field sweeps out.
          </p>
          <p>
            <b>Transit time.</b> Carriers drift at about v<sub>d</sub> = 10<sup>5</sup> m/s,
            their saturation speed. Crossing the layer takes τ<sub>tr</sub> = W/v<sub>d</sub>.{' '}
            A wider layer is slower.
          </p>
          <p>
            <b>RC time.</b> The depletion region is also a capacitor,
            C = εA/W for area A. With the load resistance R it charges in
            τ<sub>RC</sub> = RC. A wider layer has less capacitance, so this
            time falls as W grows.
          </p>
          <p>
            A simple estimate adds the two times:
          </p>
          <MathText value="\Delta f \;=\; \frac{1}{2\pi(\tau_{tr} + \tau_{RC})}." display />
          <p>
            One time grows with W and the other shrinks, so there is a best
            width, where the two are equal: W = √(RεAv<sub>d</sub>). A smaller
            area lowers C and allows a faster diode, which is why 10 Gb/s
            photodiodes are only tens of micrometres across.
          </p>
        </Prose>

        <Figure
          id="speed"
          label="Bandwidth against depletion width"
          caption="An InGaAs PIN photodiode 30 µm across, into 50 Ω. Drag the width W. A thin layer is fast to cross but has a large capacitance; a thick one is the reverse. The bandwidth peaks at W = 0.635 µm, 12.5 GHz, and falls to 3.88 GHz at 4 µm."
        >
          <RxSpeed />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A 1 µm photodiode"
          question="A PIN diode 30 µm across has W = 1 µm, εr = 12.9, vd = 10⁵ m/s and a 50 Ω load. Find its transit time, RC time and bandwidth."
          steps={[
            { do: 'τtr = W/vd = 10⁻⁶ / 10⁵ = 10.0 ps.', why: 'Distance over drift speed.' },
            { do: 'C = εr ε0 A/W = 12.9 × 8.85 × 10⁻¹² × 7.07 × 10⁻¹⁰ / 10⁻⁶ = 80.7 fF.', why: 'A parallel-plate capacitor of area π(15 µm)².' },
            { do: 'τRC = 50 Ω × 80.7 fF = 4.04 ps.', why: 'Load resistance times capacitance.' },
            { do: 'Δf = 1/(2π × 14.0 ps) = 11.3 GHz.', why: 'Agrawal\'s estimate with the two times added.' },
          ]}
          answer={<p>11.3 GHz, enough for 10 Gb/s, whose noise bandwidth is about 5 GHz. Thinning the layer to 0.635 µm balances the two times and gives 12.5 GHz.</p>}
        />

        <Rail>
          <Takeaway>
            Δf ≈ 1/(2π(τtr + τRC)). Transit time grows with W, RC time
            shrinks with W, and the best W balances them.
          </Takeaway>

          <RealWorld title="Waveguide photodiodes">
            The thinner the layer, the less light it absorbs. Fast receivers
            for 100 Gb/s and beyond send light along the absorbing layer from
            the side, so a thin, fast layer still absorbs the whole beam.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Halving the diode's area halves its capacitance. Which time changes, and does the best width get wider or narrower?"
          answer="The RC time halves. The best width, √(RεAvd), shrinks by √2, so a smaller diode is best made thinner and is faster overall."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-noise') && (
      <Part
        id="part-noise"
        index={3}
        eyebrow="The noise"
        title="Three noise currents, and which one wins"
        lede="The noise sources are those of any photodetector. A communication receiver adds only one question: which is largest at the power it must work with."
      >
        <Split>
        <Prose>
          <p>
            The decision circuit sees a current with noise on it. Three terms
            matter. All three are taught in <LessonLink id="classical_sensing_and_noise" />;
            here they are side by side for our receiver at 10 Gb/s. The noise
            is counted over the receiver&apos;s <b>noise bandwidth</b>, which
            for a bit rate B is about Δf = B/2, here 5 GHz.
          </p>
          <ul>
            <li><b>Thermal noise</b> of the front end, σ<sub>T</sub>² = 4kTF<sub>n</sub>Δf/R<sub>F</sub>. F<sub>n</sub> is the amplifier&apos;s <b>noise figure</b>, how much noise it adds on top of its resistor; ours is 2. This gives 0.576 µA, whatever the light.</li>
            <li><b>Signal shot noise</b>, √(2eIΔf), from photons arriving at random. It grows as the square root of the power, and is present only in a 1.</li>
            <li><b>Dark-current shot noise</b>, the same formula for the 10 nA that flows with no light: 4.00 nA, present in every bit.</li>
          </ul>
          <p>
            The noise terms are independent, so their variances add:
            σ<sub>1</sub>² = σ<sub>shot</sub>² + σ<sub>dark</sub>² + σ<sub>T</sub>² for a 1,
            and σ<sub>0</sub>² = σ<sub>dark</sub>² + σ<sub>T</sub>² for a 0.
          </p>
          <p>
            The front end&apos;s <b>noise equivalent power</b>, its thermal
            noise current density divided by R, is 8.14 pW/√Hz. It is the
            signal power that would just equal the noise in one hertz.
          </p>
        </Prose>

        <Figure
          id="noise"
          label="Noise currents against received power"
          caption="The rms noise of the PIN receiver at 10 Gb/s on a log scale. Thermal noise (accent) is flat at 0.576 µA. Signal shot noise rises with power. Dark-current noise is flat at 4.00 nA. Choose −25 dBm: thermal noise is five times the shot noise. The two cross near −10 dBm, far above where this receiver works."
        >
          <RxNoise />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Which noise limits the receiver"
          question="Find the three noise currents in a 1 when P̄ = 3.48 µW, the power this receiver needs (part 05)."
          steps={[
            { do: 'σT = √(4 × 1.38 × 10⁻²³ × 300 × 2 × 5 × 10⁹ / 500) = 0.576 µA.', why: 'Thermal noise of the 500 Ω front end with noise figure 2.' },
            { do: 'I1 = 2 × 1.00 × 3.48 µW = 6.97 µA, so σshot = √(2e × 6.97 µA × 5 GHz) = 0.106 µA.', why: 'Shot noise of the signal current in a 1.' },
            { do: 'σdark = √(2e × 10 nA × 5 GHz) = 4.00 nA.', why: 'Shot noise of the dark current.' },
            { do: 'σ1 = 0.585 µA, of which σT² is 97% of the variance.', why: 'Variances add.' },
          ]}
          answer={<p>Thermal noise is 0.576 µA against 0.106 µA of shot noise: this PIN receiver is thermal-noise limited. Shot noise would win only above −9.86 dBm.</p>}
        />

        <Rail>
          <Takeaway>
            Variances add: σ1² = shot² + dark² + thermal². A PIN receiver near
            its sensitivity is limited by thermal noise.
          </Takeaway>

          <Trap
            claim="More light always means more noise, so a stronger signal cannot help much."
            truth="Shot noise grows as √P, the signal as P. And at these powers the noise is mostly thermal, which does not grow at all."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Cooling the TIA from 300 K to 77 K. By what factor does the thermal noise current fall?"
          answer="By √(300/77) = 1.97. Thermal noise variance is proportional to temperature, so the rms current goes as its square root."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-q') && (
      <Part
        id="part-q"
        index={4}
        eyebrow="From noise to errors"
        title="The Q factor and the bit error rate"
        lede="Noise turns each decision into a draw from a Gaussian. How far the threshold sits from each level, in units of the noise, decides how often the draw lands on the wrong side."
      >
        <Split>
        <Prose>
          <p>
            Sample a 1 many times and the values scatter around I1 with
            standard deviation σ1. A 0 scatters around I0 with σ0. Both
            spreads are close to Gaussian (the bell curve of <LessonLink id="statistics_and_noise" />).
          </p>
          <p>
            An error happens when a 1 falls below the threshold or a 0 rises
            above it. The <b>Q factor</b> measures how far apart the two
            levels are, in units of their noise:
          </p>
          <MathText value="Q \;=\; \frac{I_1 - I_0}{\sigma_1 + \sigma_0}." display />
          <p>
            With the threshold placed at its best position, each level sits
            Q standard deviations from it. The chance of crossing is the tail
            of a Gaussian beyond Q, which gives
          </p>
          <MathText value="\text{BER} \;=\; \tfrac{1}{2}\,\operatorname{erfc}\!\left(\frac{Q}{\sqrt{2}}\right)." display />
          <p>
            erfc is the complementary error function, the area of the
            Gaussian tail. The BER falls very fast with Q. Q = 3 gives
            1.35 × 10⁻³. Q = 6 gives 9.87 × 10⁻¹⁰, one error in a billion
            bits. Q = 7 gives 1.28 × 10⁻¹². Every extra unit of Q buys
            roughly two orders of magnitude.
          </p>
        </Prose>

        <Figure
          id="q"
          label="Two levels, one threshold, and the error tails"
          caption="The grey curve is where samples of a 0 fall, the accent curve where samples of a 1 fall. The dashed line is the threshold, and the shaded tails beyond it are errors. Drag Q from 1 to 7: the curves narrow, the tails vanish, and the BER drops from 0.159 to 1.28 × 10⁻¹²."
        >
          <RxQ />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The BER at −25 dBm"
          question="At P̄ = −25 dBm the receiver gives I1 = 6.33 µA, σ1 = 0.584 µA and σ0 = 0.576 µA. Find Q and the BER."
          steps={[
            { do: 'Q = (6.33 − 0)/(0.584 + 0.576) = 5.45.', why: 'Level spacing over the summed noise.' },
            { do: 'BER = ½ erfc(5.45/√2) = 2.48 × 10⁻⁸.', why: 'The Gaussian tail beyond Q standard deviations.' },
          ]}
          answer={<p>Q = 5.45, BER 2.48 × 10⁻⁸: about 250 errors a second at 10 Gb/s. Part 05 finds the power that brings it to 10⁻⁹.</p>}
        />

        <Rail>
          <Takeaway>
            Q = (I1 − I0)/(σ1 + σ0) and BER = ½ erfc(Q/√2). Q = 6 is one
            error in a billion; Q = 7 one in a trillion.
          </Takeaway>

          <Trap
            claim="The threshold should always sit halfway between the levels."
            truth="Only if both have equal noise. A 1 carries extra shot noise, so the best threshold sits lower: at −10 dBm it is 0.416 of the way up from a 0."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A link runs at Q = 4. Roughly how many errors in a billion bits?"
          answer="BER = ½ erfc(4/√2) = 3.17 × 10⁻⁵, about 31,700 errors in a billion bits. Going from Q = 4 to Q = 6 cuts the errors more than thirty thousand times."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-sensitivity') && (
      <Part
        id="part-sensitivity"
        index={5}
        eyebrow="Receiver sensitivity"
        title="The least light that is enough"
        lede="A receiver's single most quoted number is its sensitivity: the average power it needs to reach a target bit error rate."
      >
        <Split>
        <Prose>
          <p>
            Raise the power and Q rises. The <b>receiver sensitivity</b> is
            the average power at which Q reaches its target: Q = 6 for a BER
            of 10⁻⁹, or about 7 for 10⁻¹². It is quoted in dBm, and the power
            budget of <LessonLink id="optical_links" /> must deliver at least
            this much.
          </p>
          <p>
            When thermal noise dominates, σ1 ≈ σ0 ≈ σ<sub>T</sub> and
            I1 = 2RP̄, so Q = 2RP̄/(2σ<sub>T</sub>). Solving for the power:
          </p>
          <MathText value="\bar{P}_{rec} \;\approx\; \frac{Q\,\sigma_T}{R}." display />
          <p>
            For our receiver this gives 3.45 µW, −24.62 dBm. The full
            calculation, with shot and dark noise included, gives 3.48 µW,
            −24.58 dBm. The approximation is good because thermal noise is
            97% of the variance.
          </p>
          <p>
            <b>Bit rate.</b> A faster receiver needs a wider noise bandwidth,
            Δf = B/2. Thermal noise grows as √Δf, so the sensitivity gets
            worse as √B: 1.5 dB for every doubling of the bit rate.
          </p>
        </Prose>

        <Figure
          id="waterfall"
          label="Bit error rate against received power"
          caption="Each curve is the PIN receiver at one bit rate, BER on a log scale against average power. The dashed line is BER 10⁻⁹ and the dot is where the chosen curve crosses it, the sensitivity. Choose each rate: −27.61 dBm at 2.5 Gb/s, −24.58 at 10 and −21.54 at 40. Sixteen times the bit rate costs 6.07 dB."
        >
          <RxWaterfall />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Sensitivity at 10 Gb/s"
          question="Estimate the sensitivity for BER 10⁻⁹ of the thermal-limited PIN receiver, σT = 0.576 µA, R = 1.00 A/W."
          steps={[
            { do: 'Q = 6.00 for 10⁻⁹.', why: 'From BER = ½ erfc(Q/√2).' },
            { do: 'P̄ = Qσ/R = 6.00 × 0.576 µA / 1.00 A/W = 3.45 µW.', why: 'Thermal-limited sensitivity.' },
            { do: '10 log₁₀(3.45 µW / 1 mW) = −24.62 dBm.', why: 'Convert to dBm.' },
          ]}
          answer={<p>About −24.6 dBm. For 10⁻¹² the target is Q = 7.03 and the sensitivity rises to −23.88 dBm, only 0.70 dB more light for a thousand times fewer errors.</p>}
        />

        <Rail>
          <Takeaway>
            Sensitivity ≈ Qσ<sub>T</sub>/R for a thermal-limited receiver:
            −24.58 dBm at 10 Gb/s here, worse by 1.5 dB per doubling of the
            bit rate.
          </Takeaway>

          <RealWorld title="Lowering the thermal noise">
            A larger feedback resistor lowers the thermal noise current: at
            1,000 Ω the sensitivity improves to −26.07 dBm. But a larger
            resistor makes the TIA slower, the trade-off taught in <LessonLink id="electronics_for_quantum" />.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="A receiver has a sensitivity of −24.6 dBm at 10 Gb/s. Estimate it at 40 Gb/s."
          answer="Four times the bit rate is two doublings, 2 × 1.5 = 3 dB worse: about −21.6 dBm. The full calculation gives −21.54 dBm."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-apd') && (
      <Part
        id="part-apd"
        index={6}
        eyebrow="Avalanche photodiodes"
        title="Gain, its noise, and the best gain"
        lede="If thermal noise is the problem, amplify the photocurrent before it reaches the amplifier. An avalanche photodiode does this inside the diode, at a price."
      >
        <Split>
        <Prose>
          <p>
            An <b>avalanche photodiode</b> (APD) has a region of very high
            field. A carrier crossing it gains enough energy to knock loose
            another electron-hole pair, which can knock loose more. One
            absorbed photon gives on average M carriers: M is the
            <b> gain</b>. The signal current becomes M R P.
          </p>
          <p>
            The avalanche is random, so it adds noise. The shot noise is
            multiplied by M² F(M), where F is the <b>excess noise factor</b>.{' '}
            McIntyre&apos;s formula gives it in terms of k<sub>A</sub>, the ratio
            of hole to electron ionisation rates:
          </p>
          <MathText value="F(M) \;=\; k_A M + (1 - k_A)\left(2 - \frac{1}{M}\right)." display />
          <p>
            Thermal noise is not multiplied. So at first gain helps: the
            signal grows while the dominant noise stays put. But the shot
            noise grows faster than the signal, and eventually it dominates
            and Q falls. In between is a <b>best gain</b>.
          </p>
          <p>
            A small k<sub>A</sub> means less excess noise and a higher best
            gain. InGaAs, used at 1550 nm, has k<sub>A</sub> of about 0.7; APDs
            with a separate multiplication layer of a better material reach
            about 0.2.
          </p>
        </Prose>

        <Figure
          id="apd"
          label="Q against avalanche gain at −30 dBm"
          caption="Q of an APD receiver at −30 dBm and 10 Gb/s against gain M. With no gain Q is 1.73, far below the dashed Q = 6. With kA = 0.7, Q peaks at 8.90 at M = 10.5, then falls to 5.02 at M = 60. With kA = 0.2 the peak is higher and later: 12.07 at M = 16.7."
        >
          <RxApd />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="How much an APD buys"
          question="At −30 dBm the PIN receiver gives Q = 1.73. What does an InGaAs APD (kA = 0.7) give at M = 10, and how much better is its sensitivity?"
          steps={[
            { do: 'F(10) = 0.7 × 10 + 0.3 × (2 − 0.1) = 7.57.', why: 'McIntyre\'s excess noise factor.' },
            { do: 'Signal × 10, thermal noise unchanged, shot noise × √(100 × 7.57): Q = 8.89.', why: 'The budget with gain applied.' },
            { do: 'Re-optimising M at each power, Q = 6 is reached at −32.56 dBm with M = 12.6.', why: 'The APD\'s sensitivity at its best gain.' },
            { do: '−24.58 − (−32.56) = 7.98 dB.', why: 'Compare with the PIN receiver.' },
          ]}
          answer={<p>Q rises from 1.73 to 8.89, and the sensitivity improves by 7.98 dB. With kA = 0.2 the gain would be 10.11 dB, at M = 22.8.</p>}
        />

        <Rail>
          <Takeaway>
            An APD multiplies the signal by M and the shot noise by √(M²F).
            Gain beats thermal noise until excess noise takes over: there is a
            best M, higher for smaller kA.
          </Takeaway>

          <Trap
            claim="More gain is always better."
            truth="Past the best gain Q falls. At −30 dBm with kA = 0.7, M = 60 gives Q = 5.02, worse than M = 10."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A receiver is already shot-noise limited, as at high power. Does an APD help?"
          answer="No. Gain multiplies signal and shot noise together, and the excess noise F(M) only makes things worse. An APD helps only when thermal noise dominates."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-limit') && (
      <Part
        id="part-limit"
        index={7}
        eyebrow="The quantum limit"
        title="How few photons a bit can carry"
        lede="Take away every source of noise the receiver adds. What remains is that light comes in photons, and a pulse can by chance contain none."
      >
        <Split>
        <Prose>
          <p>
            Imagine a perfect receiver: it counts every photon (η = 1), has
            no dark current and no thermal noise. It decides a 1 if it counts
            at least one photon and a 0 if it counts none.
          </p>
          <p>
            A 0 has no light, so it is never wrong. A 1 carries on average
            N<sub>p</sub> photons. Photon counts from a laser follow Poisson
            statistics (see <LessonLink id="states_of_light" />), so the chance a 1 contains
            no photon is e<sup>−N<sub>p</sub></sup>. Half the bits are 1s:
          </p>
          <MathText value="\text{BER} \;=\; \tfrac{1}{2}\,e^{-N_p}." display />
          <p>
            For BER = 10⁻⁹, N<sub>p</sub> = ln(5 × 10⁸) = 20.0 photons in a 1.
            Averaged over 1s and 0s that is 10.0 photons per bit. This is the
            <b> quantum limit</b> of direct detection with on-off keying.
          </p>
          <p>
            At 10 Gb/s and 1550 nm, 10 photons per bit is 12.8 nW, −48.92 dBm.
            Our PIN receiver needs 2,717 photons per bit, 24.33 dB more. The
            APD needs 433, 16.36 dB more. The gap is the price of thermal
            noise.
          </p>
        </Prose>

        <Figure
          id="limit"
          label="Photons per bit for one error in a billion"
          caption="Average photons per bit each receiver needs for BER 10⁻⁹ at 10 Gb/s and 1550 nm, on a log scale. The PIN receiver needs 2,717, the APD 433 and a perfect photon counter 10.0. Each step to the left is a better receiver; the quantum limit cannot be beaten without changing the modulation or the state of light."
        >
          <RxLimit />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Deriving 10 photons per bit"
          question="Find the average photons per bit a perfect photon counter needs for BER 10⁻⁹ with OOK, and the power at 10 Gb/s and 1550 nm."
          steps={[
            { do: '½ exp(−Np) = 10⁻⁹, so Np = ln(5 × 10⁸) = 20.0.', why: 'Only a 1 that happens to hold no photon is misread.' },
            { do: 'Average per bit: Np/2 = 10.0 photons.', why: 'Half the bits are 0s and carry none.' },
            { do: 'P̄ = 10.0 × 1.28 × 10⁻¹⁹ J × 10¹⁰ per second = 1.28 × 10⁻⁸ W.', why: 'Photons per bit × photon energy × bit rate.' },
            { do: 'That is −48.92 dBm.', why: 'Convert to dBm.' },
          ]}
          answer={<p>10 photons per bit, −48.92 dBm. For BER 10⁻¹² it rises only to 13.5 photons per bit.</p>}
        />

        <Rail>
          <Takeaway>
            Quantum limit for OOK: BER = ½ e<sup>−Np</sup>, about 10 photons
            per bit for 10⁻⁹. Real receivers need hundreds to thousands.
          </Takeaway>

          <RealWorld title="Counting single photons">
            Quantum key distribution sends less than one photon per pulse, so
            it needs the single-photon detectors of <LessonLink id="quantum_photodetection" /> rather
            than a TIA. Its numbers are in <LessonLink id="qkd_in_practice" />.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Why is a 0 never misread by the perfect receiver, while a 1 sometimes is?"
          answer="A 0 has no light and the receiver adds no noise, so it always counts zero. A 1 is a Poisson number of photons, and with some small probability that number is zero."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-eye') && (
      <Part
        id="part-eye"
        index={8}
        eyebrow="Eye diagrams"
        title="When one bit spills into the next"
        lede="Noise is not the only enemy. A receiver too slow for its bit rate lets each bit leak into the next, and the decision gets harder even with no noise at all."
      >
        <Split>
        <Prose>
          <p>
            A receiver of bandwidth f<sub>c</sub> cannot change its output
            instantly. If f<sub>c</sub> is small compared with the bit rate,
            a 1 that follows a run of 0s has not risen fully by the time it
            is sampled, and a 0 after a 1 has not fallen. Each bit depends on
            the bits before it. This is <b>inter-symbol interference</b> (ISI).
          </p>
          <p>
            An <b>eye diagram</b> shows it. Cut the received waveform into
            two-bit windows and overlay them on one screen. The 1s and 0s
            trace out a shape like an eye. Its <b>opening</b> at the decision
            point is the gap between the lowest 1 and the highest 0.
          </p>
          <p>
            A wide-open eye means the decision is easy. ISI closes the eye
            from inside, and noise blurs its edges. Engineers read both from
            one picture on an oscilloscope.
          </p>
          <p>
            With Gaussian noise of known σ, the expected BER of a stream is
            the average, over its bits, of the tail probability for each bit&apos;s
            own noiseless level. That is how the prediction in the lab is
            made, and it includes ISI exactly.
          </p>
        </Prose>

        <Figure
          id="eye"
          label="An eye diagram and the bandwidth that closes it"
          caption="64 bits through a single-pole receiver, with small noise, folded into two-bit windows. The cyan line is the decision point, the dashed line the threshold. At a bandwidth of 0.7 times the bit rate the noiseless opening is 0.975. At 0.35 it is 0.778, and at 0.25 only 0.584: slow edges make the eye droop from the middle."
        >
          <RxEye />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Errors from a closed eye"
          question="The same noise, σ = 0.15 of the 1 level, is added to 40,000 bits at two receiver bandwidths. Seed 1 gives these counts. Compare."
          steps={[
            { do: 'At 0.7 B: 19 errors in 39,999 bits, BER 4.75 × 10⁻⁴; predicted 5.01 × 10⁻⁴.', why: 'The eye is open (0.975), so noise alone decides.' },
            { do: 'At 0.25 B: 380 errors, BER 9.50 × 10⁻³; predicted 9.80 × 10⁻³.', why: 'ISI has moved some samples near the threshold.' },
            { do: '9.50 × 10⁻³ / 4.75 × 10⁻⁴ = 20.', why: 'Compare the measured rates.' },
          ]}
          answer={<p>Narrowing the bandwidth raises the BER twenty times with the same noise. Measured and predicted agree within the counting scatter of a few hundred errors.</p>}
        />

        <Rail>
          <Takeaway>
            ISI closes the eye from inside; noise blurs its edges. A receiver
            needs a bandwidth near the bit rate, not far below it.
          </Takeaway>

          <Trap
            claim="Narrowing a receiver's bandwidth always hurts."
            truth="It also cuts the noise, since noise grows with bandwidth. Here σ is held fixed to show ISI alone. Real receivers choose a bandwidth near 0.7 times the bit rate as the compromise."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="An eye diagram is wide open but its edges are thick and fuzzy. Is the problem ISI or noise?"
          answer="Noise. ISI would pull the 1s and 0s toward the threshold and shrink the opening; a fuzzy but open eye means random noise on otherwise clean levels."
        />
      </Part>
      )}

      {/* 09 */}
      {show('part-coherent') && (
      <Part
        id="part-coherent"
        index={9}
        eyebrow="Coherent receivers"
        title="A local oscillator, and the noise it beats"
        lede="Mix the weak signal with a strong laser of its own frequency, and the receiver measures the field itself, phase and all. The strong laser also drowns out the thermal noise."
      >
        <Split>
        <Prose>
          <p>
            A <b>coherent receiver</b> adds the signal to a strong
            <b> local oscillator</b> (LO) laser on a beam splitter before
            detection. The photocurrent then contains a beat term,
            2R√(P<sub>s</sub>P<sub>LO</sub>), which carries the signal&apos;s
            amplitude and phase. This is the balanced homodyne detector of <LessonLink id="quantum_photodetection" />,
            used to read classical bits.
          </p>
          <p>
            The LO multiplies the signal, but its own light adds shot noise,
            2eRP<sub>LO</sub>Δf. Thermal noise does not grow. Once the LO&apos;s
            shot noise is well above the thermal noise, both signal and
            noise scale with P<sub>LO</sub>, and the SNR stops depending on it:
          </p>
          <MathText value="\text{SNR} \;\to\; \frac{R P_s}{e\,\Delta f} \;=\; \frac{\eta P_s}{h\nu\,\Delta f}." display />
          <p>
            This is the <b>shot-noise limit</b>, set only by the signal&apos;s
            own photons. Measuring phase as well as amplitude lets a link
            send QPSK and QAM, the formats of <LessonLink id="transmitters_and_modulation" />,
            which carry several bits per symbol.
          </p>
          <p>
            <b>Forward error correction</b> (FEC) then cleans up the errors
            that remain. The transmitter adds redundant bits; the receiver
            uses them to find and fix errors, the same syndrome idea as in <LessonLink id="channel_coding" />.
            A hard-decision code with 7% overhead is usually quoted as fixing a
            pre-FEC BER of about 3.8 × 10⁻³ (Q = 2.67); a soft-decision code
            with about 20% overhead about 2 × 10⁻² (Q = 2.05). These are
            typical figures, not one standard&apos;s exact values. Modern links
            therefore run at a raw Q well below 6.
          </p>
        </Prose>

        <Figure
          id="coherent"
          label="SNR against local oscillator power"
          caption="A −40 dBm signal at 10 Gb/s, received coherently. Drag the LO power. At −20 dBm the LO's shot noise is a twentieth of the thermal noise and the SNR is 7.60 dB. At 0 dBm the shot noise is 4.84 times the thermal noise and the SNR is 20.15 dB, close to the dashed shot-noise limit of 20.96 dB."
        >
          <RxCoherent />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The shot-noise limit at −40 dBm"
          question="Find the shot-noise-limited SNR for a −40 dBm signal at 10 Gb/s with R = 1.00 A/W."
          steps={[
            { do: 'Ps = 10⁻⁷ W and Δf = 5 GHz.', why: '−40 dBm, and half the bit rate.' },
            { do: 'SNR = RPs/(eΔf) = 10⁻⁷ / (1.602 × 10⁻¹⁹ × 5 × 10⁹) = 125.', why: 'The shot-noise limit.' },
            { do: '10 log₁₀ 125 = 20.96 dB.', why: 'In decibels.' },
          ]}
          answer={<p>20.96 dB. Direct detection of the same −40 dBm with the PIN receiver gives Q = 0.17, useless: the LO turns an unreadable signal into a clean one.</p>}
        />

        <Rail>
          <Takeaway>
            A strong LO lifts the signal above thermal noise and leaves only
            the signal&apos;s shot noise: SNR = ηPs/(hνΔf). FEC then fixes
            errors up to a pre-FEC BER near 10⁻³ to 10⁻².
          </Takeaway>

          <RealWorld title="Coherent links today">
            Long-haul and data-centre links at 400 Gb/s and above are coherent,
            with digital signal processing after the detector. The same
            front end, run at the quantum noise floor, is how continuous-variable
            QKD is measured.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Doubling the LO power from 0 dBm to 3 dBm. Does the SNR double?"
          answer="No. Near the shot-noise limit both signal and noise grow in proportion to the LO power, so the SNR barely changes. It can never pass 20.96 dB for this signal."
        />
      </Part>
      )}

      {/* 10 */}
      {show('part-recap') && (
      <Part
        id="part-recap"
        index={10}
        eyebrow="The chapter on one page"
        title="What the chapter showed, and what each claim rests on"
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
            Noise decides the BER through Q. Thermal noise sets a PIN
            receiver&apos;s sensitivity; an APD or a local oscillator buys some
            of the way back toward the quantum limit of about 10 photons per
            bit.
          </Takeaway>

          <SelfCheck
            question="A thermal-limited receiver needs −24.6 dBm. You fit an APD that improves it by 8 dB, and double the bit rate. Roughly what does it need now?"
            answer="−24.6 − 8 + 1.5 = −31.1 dBm, roughly. The APD gains 8 dB; doubling the bit rate costs about 1.5 dB while thermal noise still matters."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below has three benches: a receiver whose power, bit rate, temperature and feedback resistor you set, an APD whose gain you tune, and an eye diagram with a measured bit error rate. Next in the course is <LessonLink id="fibres_and_multiplexing" />, which follows the light through the fibre between transmitter and receiver.</>}
        settled={[
          'Trace a signal through photodiode, TIA and decision circuit.',
          'Estimate a photodiode\'s bandwidth from transit and RC times.',
          'Name a receiver\'s noise terms and find the largest.',
          'Convert between Q and BER.',
          'Find a sensitivity and scale it with bit rate.',
          'Choose an APD gain, and know why it has a best value.',
          'Derive the quantum limit of about 10 photons per bit.',
          'Read an eye diagram and explain coherent detection.',
        ]}
        deferred={[
          {
            k: 'Optical amplifiers',
            v: 'An erbium-doped fibre amplifier before the receiver adds its own noise, signal-spontaneous beat noise, which changes the noise budget. It is part of long-haul link design.',
          },
          {
            k: 'Single photons and quantum light',
            v: <>Detectors that count single photons, and states of light whose noise is below the shot-noise limit, are in <LessonLink id="quantum_photodetection" /> and <LessonLink id="states_of_light" />.</>,
          },
          {
            k: 'Further reading',
            v: 'G. P. Agrawal, Fiber-Optic Communication Systems: the chapters on optical receivers and receiver sensitivity, and on coherent lightwave systems. G. Keiser, Optical Fiber Communications, 5th ed.: photodetectors and optical receiver operation. J. M. Senior, Optical Fiber Communications, 3rd ed.: optical detectors and receiver noise. R. J. McIntyre, IEEE Trans. Electron Devices 13, 164 (1966), for APD excess noise. NPTEL courses noc21_ee42 and noc20_ee79.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

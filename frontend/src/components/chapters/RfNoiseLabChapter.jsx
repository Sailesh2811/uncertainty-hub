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
import RfSideband from './figures/RfSideband.jsx'
import RfBlobs from './figures/RfBlobs.jsx'
import RfFidelity from './figures/RfFidelity.jsx'
import RfSpectrum from './figures/RfSpectrum.jsx'
import RfCorrelation from './figures/RfCorrelation.jsx'
import RfCoherence from './figures/RfCoherence.jsx'
import './chapters.css'

/**
 * RF, IQ and Noise Measurements, the fifth lesson of QTM 12 Quantum
 * Technology Lab 2 (AICTE: "RF electronics: IQ modulation and demodulation;
 * Noise spectral measurements; correlation and coherence with FPGA
 * electronics"). A virtual bench lesson, in the voice of QTM 06's labs.
 *
 *  - 01 the bench, and I and Q as one complex amplitude.
 *  - 02 an IQ mixer makes a single sideband.
 *  - 03 imbalance leaks an image; a digital correction cancels it.
 *  - 04 digital demodulation of a sampled record.
 *  - 05 dispersive readout: two points in the IQ plane, and the blobs.
 *  - 06 assignment fidelity against integration time.
 *  - 07 noise spectra: the thermal floor, white and 1/f, Welch averaging.
 *  - 08 the Allan deviation of a drifting frequency.
 *  - 09 cross-correlation: a signal under the noise.
 *  - 10 first-order coherence by digital correlation, and the FPGA.
 *  - 11 the chapter on one page.
 *
 * Builds on electronics_for_quantum (the bench), classical_sensing_and_noise
 * and statistics_and_noise (Johnson noise, PSD, Allan), and
 * pulse_level_control, superconducting_chip and cryogenics_and_control (the
 * pulses, the dispersive shift and the readout chain). Every number comes
 * from lib/lab/rf.js; the chapter test pins them.
 */

const FIGURES = ['sideband', 'blobs', 'fidelity', 'spectrum', 'correlation', 'coherence']

const RECORD = [
  { k: 'Assumes', v: <>The bench, filters and amplifiers from <LessonLink id="electronics_for_quantum" />, Johnson noise and noise spectra from <LessonLink id="classical_sensing_and_noise" />, and microwave pulses on a qubit from <LessonLink id="pulse_level_control" />. Complex numbers in polar form are recalled here.</> },
  { k: 'Figures', v: '6, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Six worked examples, one self check per part' },
  { k: 'Ends with', v: 'A four-bench guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'I and Q are the real and imaginary parts of one complex amplitude A e to the iφ.', rests: 'I = 0.866, Q = 0.500 is A = 1 at φ = 30°; the mixer sends out A cos(ωt + φ).' },
  { claim: 'An IQ mixer with I = cos and Q = sin of an IF tone makes one sideband.', rests: 'LO 5.9 GHz, IF 100 MHz: 6.0 GHz out; flip the sign of Q for 5.8 GHz (Fig. 1).' },
  { claim: 'Gain and phase imbalance leak an image; the inverse correction cancels it.', rests: '0.5 dB and 4°: 26.9 dB of image rejection. A 0.01 and 0.5° grid gets 53.3 dB.' },
  { claim: 'Digital demodulation is multiply by e to the −iωt and average; noise falls as σ√(2/n).', rests: '1000 samples at 1 GS/s: 0.0447 per quadrature for σ = 1.' },
  { claim: 'A dispersive shift moves the resonator, so the two qubit states give two IQ points.', rests: 'χ = 0.653 MHz, κ = 1 MHz: points 0.965 apart, the largest possible being 1 at 2χ = κ (Fig. 2).' },
  { claim: 'Longer integration narrows the blobs but lets the qubit decay, so there is a best time.', rests: 'T1 = 50 µs: 98.72% at 2.14 µs. T1 = 200 µs: 99.59% at 2.80 µs (Fig. 3).' },
  { claim: 'A matched load at temperature T delivers kT per hertz: the thermal floor.', rests: '−173.8 dBm/Hz at 300 K, −192.6 dBm/Hz at 4 K; 0.910 nV/√Hz for 50 Ω at 300 K.' },
  { claim: 'Averaging segments (Welch) shrinks the scatter of a spectrum as 1/√segments.', rests: 'Scatter 1.00, 0.49, 0.23, 0.14 for 1, 4, 16, 64 segments; 1/f lifts the low end 9.04 times (Fig. 4).' },
  { claim: 'The Allan deviation separates white noise from drift and finds the best averaging time.', rests: 'Slope −0.49 then +0.40, minimum 0.143 Hz at 64 s; the model predicts 86.6 s.' },
  { claim: 'Cross-correlating two channels removes their independent noise and keeps the shared signal.', rests: 'A signal 20 dB under the noise: 0.0098 ± 0.0010 from a million samples (Fig. 5).' },
  { claim: 'A digital correlator measures first-order coherence directly.', rests: '1 MHz linewidth: |g1| = 0.364 at 320 ns against e to the −1 = 0.368; coherence time 318 ns (Fig. 6).' },
]

export default function RfNoiseLabChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('rf_and_noise_lab', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="rf_and_noise_lab"
        title="RF, IQ and Noise Measurements"
        lede="Every superconducting qubit is driven and read with microwaves, and every reading is buried in noise. This lesson is a virtual RF bench: put a complex amplitude on a carrier with an IQ mixer, take it off again by digital demodulation, read a qubit in the IQ plane, measure noise as a spectrum and as an Allan deviation, and pull a signal out from under the noise by correlation, as the FPGA behind a digitiser does."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Write a pulse as a complex amplitude I + iQ and say what the IQ mixer does with it.</li>
            <li>Compute the image rejection of an imbalanced mixer, and the correction that cancels the image.</li>
            <li>Demodulate a sampled record and predict the noise on the result.</li>
            <li>Place the two qubit states in the IQ plane from the dispersive shift and the resonator linewidth.</li>
            <li>Find the integration time that gives the best assignment fidelity, given T1.</li>
            <li>Convert between kT, dBm/Hz and nV/√Hz, and read white and 1/f noise in a measured spectrum.</li>
            <li>Read an Allan deviation and find the best averaging time.</li>
            <li>Use cross-correlation and a digital correlator to measure what one noisy channel cannot.</li>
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
        title="A microwave signal is one complex number on a carrier"
        lede="Any narrowband signal at a carrier frequency is fixed by two numbers, its amplitude and its phase. I and Q are the same two numbers in Cartesian form."
      >
        <Split>
        <Prose>
          <p>
            The bench in this lesson is the room-temperature electronics of a
            superconducting qubit: an arbitrary waveform generator (AWG) that
            makes slow signals, an <b>IQ mixer</b> that moves them up to the
            qubit&apos;s frequency near 6 GHz, and on the way back a mixer and
            a fast <b>digitiser</b> (an analogue to digital converter, ADC)
            feeding an <b>FPGA</b>, a chip of programmable logic that
            processes samples as they arrive.
          </p>
          <p>
            A signal near one frequency ω is fixed by an amplitude A and a
            phase φ: A cos(ωt + φ). Write the pair as one complex number, the
            <b> complex amplitude</b>
          </p>
          <MathText value="z = I + iQ = A e^{i\varphi}, \qquad A\cos(\omega t + \varphi) = I\cos\omega t - Q\sin\omega t." display />
          <p>
            <b>I</b> (in phase) is the part that follows cos ωt, and
            <b> Q</b> (quadrature) the part that follows −sin ωt. For example
            I = 0.866 and Q = 0.500 give A = 1 and φ = 30°. The right-hand
            side is a recipe: two slow signals I(t) and Q(t), each multiplied
            by one of two carriers 90° apart, then added. That is exactly what
            an IQ mixer does.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            I and Q are the real and imaginary parts of the complex amplitude
            A e<sup>iφ</sup>. Changing them changes the amplitude and phase of
            the microwave signal.
          </Takeaway>

          <RealWorld title="Where this lesson sits">
            <LessonLink id="pulse_level_control" /> shaped pulses as
            envelopes; this lesson is the hardware that puts those envelopes
            on a carrier and reads the answer back.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="A pulse has I = 0 and Q = 1. What are its amplitude and phase, and what is the microwave signal?"
          answer="A = 1 and φ = 90°. The signal is 0 × cos ωt − 1 × sin ωt = −sin ωt, which is cos(ωt + 90°)."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-sideband') && (
      <Part
        id="part-sideband"
        index={2}
        eyebrow="Single sideband"
        title="An IF tone on I and Q puts one tone above the LO and none below"
        lede="Feeding the mixer a cosine on I and a sine on Q shifts the local oscillator by the intermediate frequency, to one side only."
      >
        <Split>
        <Prose>
          <p>
            In practice the AWG does not drive the qubit at baseband. It
            makes I and Q at an <b>intermediate frequency</b> (IF) of tens to
            hundreds of MHz, and the mixer adds the <b>local oscillator</b>
            (LO) frequency. With I = cos ω<sub>IF</sub>t and
            Q = sin ω<sub>IF</sub>t,
          </p>
          <MathText value="\cos\omega_{\text{IF}}t\,\cos\omega_{\text{LO}}t - \sin\omega_{\text{IF}}t\,\sin\omega_{\text{LO}}t = \cos(\omega_{\text{LO}} + \omega_{\text{IF}})t." display />
          <p>
            One tone comes out, at LO + IF. With the bench&apos;s LO at 5.9 GHz
            and IF at 100 MHz that is 6.0 GHz. Flip the sign of Q and the
            single tone moves to LO − IF, 5.8 GHz. This is a <b>single
            sideband</b> (SSB) mixer. The tone it should not make, on the
            other side of the LO, is called the <b>image</b>.
          </p>
          <p>
            Why not set the LO on the qubit and use I and Q at zero
            frequency? Two reasons. Some LO leaks through every real mixer,
            and at IF it sits 100 MHz away from the qubit instead of on it.
            And the noise of the electronics rises at low frequency (part 07),
            so slow signals are noisier. An IF also lets one LO drive several
            qubits at once, each at its own IF.
          </p>
        </Prose>

        <Figure
          id="sideband"
          label="The output of an IQ mixer"
          caption="Power in dB relative to the wanted tone (dBc), around an LO at 5.9 GHz with a 100 MHz IF. An ideal mixer makes only the wanted tone at 6.0 GHz. The bench mixer, with 0.5 dB of gain imbalance and 4° of phase skew, also leaks an image at 5.8 GHz, 26.9 dB down. After the correction of part 03 the image is 53.3 dB down. Pick a mixer to compare."
        >
          <RfSideband />
        </Figure>
        </Split>

        <SelfCheck
          question="With the LO at 5.9 GHz, which IF and which sign of Q put a tone at 5.75 GHz?"
          answer="IF = 150 MHz with Q set to minus the sine of the IF tone, which picks the lower sideband: 5.9 − 0.15 = 5.75 GHz."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-image') && (
      <Part
        id="part-image"
        index={3}
        eyebrow="The image"
        title="A small imbalance leaks an image, and the AWG can cancel it"
        lede="If the Q path of the mixer has a slightly different gain or phase from the I path, the two sidebands no longer cancel exactly."
      >
        <Split>
        <Prose>
          <p>
            A real mixer passes Q with a gain g relative to I and an extra
            phase δ. Drive it with I = cos θ and Q = sin θ, where
            θ = ω<sub>IF</sub>t, and it behaves as if Q were g sin(θ + δ).
            Splitting cos and sin into exponentials gives
          </p>
          <MathText value="\cos\theta + i g\sin(\theta+\delta) = \tfrac{1}{2}(1 + g e^{i\delta})\,e^{i\theta} + \tfrac{1}{2}(1 - g e^{-i\delta})\,e^{-i\theta}." display />
          <p>
            The first term is the wanted sideband and the second the image.
            Their power ratio is the <b>image rejection ratio</b> (IRR):
          </p>
          <MathText value="\text{IRR} = \frac{1 + 2g\cos\delta + g^2}{1 - 2g\cos\delta + g^2} \approx \frac{4}{\varepsilon^2 + \delta^2}, \quad \varepsilon = g - 1." display />
          <p>
            For small errors, a gain error of 1% (ε = 0.01) and a phase error
            of 0.01 rad (0.57°) cost the same, and either alone gives 46.0 dB.
            The bench mixer has 0.5 dB of gain imbalance (g = 1.0593) and 4°:
            26.9 dB. The gain alone gives 30.8 dB, the phase alone 29.1 dB.
          </p>
          <p>
            The cure is digital. The AWG multiplies its Q samples by c and
            shifts them by a phase before the mixer, so the mixer sees a gain
            g·c and a phase δ + shift. With c = 1/g = 0.9441 and a shift of
            −4° the image vanishes. A real calibration searches a grid while
            watching the image on a spectrum analyser: with steps of 0.01 and
            0.5° the best point is c = 0.94, shift −4.0°, at 53.3 dB.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            Image rejection depends on how well the I and Q paths match:
            about 4/(ε² + δ²). Pre-distorting Q in the AWG cancels the image.
          </Takeaway>

          <Trap
            claim="An image 27 dB down is harmless because it is so weak."
            truth="The image sits 200 MHz from the wanted tone, which may be on another qubit or a transition of this one. A pulse that rotates the wanted qubit by π puts a field about 22 times weaker in amplitude on the image frequency, enough to disturb a neighbour."
          />
        </Rail>
        </Split>

        <Split lean>
        <Worked
          title="The bench mixer"
          question="Find the image rejection of a mixer with 0.5 dB of gain imbalance and 4° of phase skew, and say how good a correction on a 0.01 grid can be."
          steps={[
            { do: 'g = 10 to the 0.5/20 = 1.0593, and cos 4° = 0.99756.', why: 'A gain in dB is 20 log10 of an amplitude ratio.' },
            { do: 'Wanted: 1 + 2g cos δ + g² = 1 + 2.11335 + 1.12202 = 4.235.', why: 'The top of the IRR formula, with 2g cos δ = 2 × 1.0593 × 0.99756.' },
            { do: 'Image: 1 − 2.11335 + 1.12202 = 0.00867.', why: 'The bottom: a small difference of nearly equal numbers, so keep five decimals.' },
            { do: 'IRR = 4.235/0.00867 = 488, which is 26.9 dB.', why: '10 log10 of the power ratio.' },
            { do: 'Correction c = 0.94 instead of 0.9441: 53.3 dB; c = 0.95: 50.1 dB.', why: 'The grid step leaves a gain error, and the IRR formula prices it.' },
          ]}
          answer={<p>26.9 dB uncorrected, 53.3 dB after a grid calibration. An exact correction would remove the image entirely.</p>}
        />

        <SelfCheck
          question="After calibration the correction phase is off by 0.5° but the gain is exact. Roughly what image rejection is left?"
          answer="4/δ² with δ = 0.5° = 0.00873 rad: 4/7.6 × 10⁻⁵ = 52,500, about 47.2 dB. A half degree matters more than a 0.4% gain error."
        />
        </Split>
      </Part>
      )}

      {/* 04 */}
      {show('part-demod') && (
      <Part
        id="part-demod"
        index={4}
        eyebrow="Demodulation"
        title="Taking the complex amplitude off the carrier: multiply and average"
        lede="On the way back the signal is mixed down to the IF and sampled. The FPGA finds I and Q by multiplying the samples by a reference and averaging."
      >
        <Split>
        <Prose>
          <p>
            The returning signal is mixed down by the same LO, so it arrives
            at the IF: x(t) = A cos(ω<sub>IF</sub>t + φ) plus noise. The
            digitiser samples it, here at 1 GS/s (10<sup>9</sup> samples a
            second), so a 1 µs record has n = 1000 samples x<sub>k</sub>.
          </p>
          <p>
            <b>Digital demodulation</b> multiplies each sample by
            e<sup>−iωk</sup> at the IF and averages:
          </p>
          <MathText value="Z = \frac{2}{n}\sum_{k=0}^{n-1} x_k\, e^{-i\omega_{\text{IF}} t_k} = I + iQ." display />
          <p>
            Multiplying shifts the tone at the IF down to zero frequency, and
            averaging is a low-pass filter that removes everything still
            oscillating. The factor 2 restores the amplitude, because a real
            cosine is half a positive and half a negative frequency. A clean
            50 MHz record with A = 1 and φ = 30° gives back I = 0.8660,
            Q = 0.5000 exactly.
          </p>
          <p>
            Noise of standard deviation σ per sample leaves a standard
            deviation on I and on Q of
          </p>
          <MathText value="\sigma_I = \sigma\sqrt{2/n}." display />
          <p>
            For σ = 1: 0.1414 at n = 100, 0.0447 at 1000 and 0.0141 at
            10,000. Averaging four times longer halves the noise.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            Demodulation is multiply by e<sup>−iωt</sup> and average. The
            noise on I and Q falls as σ√(2/n), so as the square root of the
            integration time.
          </Takeaway>

          <RealWorld title="In the FPGA">
            At 1 GS/s the FPGA has 1000 samples per microsecond per channel.
            It multiplies by a stored sine and cosine table and sums as the
            samples arrive, so I and Q are ready a few clock cycles after the
            record ends.
          </RealWorld>
        </Rail>
        </Split>

        <Worked
          title="A noisy record"
          question="A 1 µs record at 1 GS/s carries A = 1, φ = 30° with white noise σ = 1 per sample, the noise as large as the signal. How well is the amplitude known?"
          steps={[
            { do: 'n = 1000 samples.', why: '1 µs at 10⁹ samples a second.' },
            { do: 'σ on I and Q = 1 × √(2/1000) = 0.0447.', why: 'The demodulation noise formula.' },
            { do: 'The seeded bench record gives A = 1.005 and φ = 33.8°.', why: 'Within one or two standard deviations of the truth.' },
            { do: 'The phase uncertainty is about 0.0447/A rad, 2.6°.', why: 'A small sideways error ε on a vector of length A turns it by ε/A.' },
          ]}
          answer={<p>To about 4.5% in amplitude and 2.6° in phase from one microsecond, though a single sample is as noisy as the signal.</p>}
        />

        <SelfCheck
          question="The digitiser is swapped for one at 2 GS/s with the same noise per sample. What is the noise on I after the same 1 µs?"
          answer="n doubles to 2000, so the noise is 1 × √(2/2000) = 0.0316, smaller by √2. Faster sampling helps only while the noise in neighbouring samples is independent."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-blobs') && (
      <Part
        id="part-blobs"
        index={5}
        eyebrow="The IQ plane"
        title="Dispersive readout: the qubit moves the resonator, the resonator moves the point"
        lede="A qubit coupled to a resonator shifts its frequency by ±χ. A probe at the middle frequency comes back at one of two points in the IQ plane."
      >
        <Split>
        <Prose>
          <p>
            In <LessonLink id="cryogenics_and_control" /> and the
            superconducting chip lesson a transmon was read through a
            resonator whose frequency depends on the qubit state. In the
            <b> dispersive</b> regime it sits at f<sub>r</sub> − χ for one state
            and f<sub>r</sub> + χ for the other. For the chip lesson&apos;s
            transmon (coupling g = 70 MHz, detuning 1500 MHz, anharmonicity
            −250 MHz) the shift is χ = 0.653 MHz.
          </p>
          <p>
            Send a probe at f<sub>r</sub>, in the middle. A resonator of
            linewidth κ transmits a probe detuned by Δ with the complex
            amplitude
          </p>
          <MathText value="S = \frac{1}{1 + i x}, \qquad x = \frac{2\Delta}{\kappa}." display />
          <p>
            For the two states Δ = +χ and −χ, so the demodulated points are
            S(+χ) and S(−χ), mirror images across the I axis. With κ = 1 MHz
            they are (0.369, −0.483) for state 0 and (0.369, 0.483) for
            state 1, a distance 0.965 apart. The separation is 2x/(1 + x²)
            with x = 2χ/κ, largest, equal to 1, when 2χ = κ. That is why
            readout resonators are designed with κ close to 2χ.
          </p>
          <p>
            Each shot is one demodulated record, so it lands near its point
            with Gaussian scatter of σ per quadrature. On the bench
            σ = 0.25 after 1 µs. Fig. 2 shows 1000 shots of each state as two
            <b> blobs</b>. A threshold line half way between the points
            assigns each shot to a state.
          </p>
        </Prose>

        <Figure
          id="blobs"
          label="Two blobs in the IQ plane"
          caption="1000 seeded shots of each state, 400 drawn: grey prepared in 0, accent prepared in 1. Rings: the noiseless points 0.965 apart. Dashed: the threshold. At 0.5 µs the blobs overlap (78 and 88 shots on the wrong side); at 1 µs, 30 and 33 (fidelity 96.85%); at 2 µs, 5 and 16. The streak from the state 1 blob towards state 0 is shots where the qubit decayed during the readout."
        >
          <RfBlobs />
        </Figure>
        </Split>

        <SelfCheck
          question="A redesign doubles κ to 2 MHz with χ unchanged. Does the separation of the points go up or down?"
          answer="Down slightly. x = 2 × 0.653/2 = 0.653, and 2x/(1 + x²) = 1.306/1.426 = 0.916, below 0.965. It also lets photons out twice as fast, so the measurement gathers signal faster; real designs balance the two."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-fidelity') && (
      <Part
        id="part-fidelity"
        index={6}
        eyebrow="Integration time"
        title="Integrate long enough to separate the blobs, short enough that the qubit stays put"
        lede="The blobs narrow as the square root of the integration time, but an excited qubit can decay while it is being read."
      >
        <Split>
        <Prose>
          <p>
            Integrating for τ narrows each blob to σ(τ) = 0.25/√(τ in µs),
            by part 04. A Gaussian blob a distance D/2 from the threshold puts
            a fraction
          </p>
          <MathText value="\epsilon = \tfrac{1}{2}\,\text{erfc}\!\left(\frac{D}{2\sqrt{2}\,\sigma}\right)" display />
          <p>
            on the wrong side. At 1 µs, ε = 2.68%. State 1 has a second way to
            fail: the qubit decays to 0 with lifetime T<sub>1</sub>. A shot
            that decays partway lands between the blobs, and in this simple
            model is called wrong half the time. With T<sub>1</sub> = 50 µs
            state 1 is misread 3.61% of the time at 1 µs.
          </p>
          <p>
            The <b>assignment fidelity</b> F = 1 − [P(1|0) + P(0|1)]/2 is
            91.18% at 0.5 µs, 96.85% at 1 µs, 98.71% at 2 µs, then falls:
            98.07% at 4 µs and 96.30% at 8 µs. The best is 98.72% at 2.14 µs.
            A qubit with T<sub>1</sub> = 200 µs can be read longer: 99.59% at
            2.80 µs. Seeded shots agree: 30 and 33 errors in 1000 each at
            1 µs give 96.85%.
          </p>
          <p>
            Faster readout without more noise needs a quieter first
            amplifier, which lowers σ. That is what the parametric amplifier
            in <LessonLink id="cryogenics_and_control" /> is for.
          </p>
        </Prose>

        <Figure
          id="fidelity"
          label="Fidelity against integration time"
          caption="Assignment fidelity of the bench readout against integration time τ, for T1 = 50 µs and T1 = 200 µs. Left of the peak, overlap of the blobs dominates and falls as τ grows; right of it, decay during the readout dominates and grows with τ. Dashed: the best time, 2.14 µs (98.72%) or 2.80 µs (99.59%)."
        >
          <RfFidelity />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="One microsecond"
          question="Find the assignment fidelity of the bench readout at τ = 1 µs with T1 = 50 µs."
          steps={[
            { do: 'σ = 0.25, D = 0.965, so D/(2√2 σ) = 1.365.', why: 'The argument of erfc.' },
            { do: 'ε = ½ erfc(1.365) = 2.68%.', why: 'The overlap error, the same for both states.' },
            { do: 'Decay in 1 µs: 1 − e to the −1/50 = 1.98%; half of those misread: 0.99%.', why: 'The simple decay model.' },
            { do: 'P(0|1) = 2.68% × 0.980 + 0.99% = 3.61%.', why: 'Overlap for shots that did not decay, plus the decayed ones.' },
            { do: 'F = 1 − (2.68% + 3.61%)/2 = 96.85%.', why: 'The average of the two errors.' },
          ]}
          answer={<p>96.85%. Doubling τ to 2 µs cuts the overlap almost tenfold and raises F to 98.71%.</p>}
        />

        <Rail>
          <Takeaway>
            Readout fidelity has a best integration time: overlap falls with
            τ, decay grows with it. Longer T<sub>1</sub> and quieter
            amplifiers both move the peak up.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="Why does the decay error affect only state 1?"
          answer="State 0 is the ground state, so it cannot decay. An excited qubit relaxes to 0 during the readout, which moves its point towards the state 0 blob; nothing moves state 0 towards state 1 in this model."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-spectrum') && (
      <Part
        id="part-spectrum"
        index={7}
        eyebrow="Noise spectra"
        title="The thermal floor, white and 1/f noise, and Welch averaging"
        lede="A noise spectrum says how much noise power falls in each hertz of bandwidth. Its floor is set by temperature; its shape says where the noise comes from."
      >
        <Split>
        <Prose>
          <p>
            A resistor at temperature T delivers a noise power kT per hertz
            into a matched load (k is Boltzmann&apos;s constant). Engineers
            write this as a density in <b>dBm/Hz</b>, 10 log10 of the power
            in milliwatts per hertz: −173.8 dBm/Hz at 300 K, −174.0 at 290 K,
            and −192.6 at 4 K. As a voltage across 50 Ω it is the Johnson
            density √(4kTR) of <LessonLink id="classical_sensing_and_noise" />:
            0.910 nV/√Hz at 300 K, 0.105 at 4 K, and 0.910 µV rms over 1 MHz
            at 300 K. An amplifier is described by the noise temperature it
            adds; a 4 K HEMT amplifier has a noise figure of only 0.059 dB.
          </p>
          <p>
            A <b>power spectral density</b> (PSD) is measured by taking the
            Fourier transform of a record and squaring it. One record gives a
            noisy estimate: each frequency bin scatters by 100% of its mean.
            <b> Welch&apos;s method</b> cuts the record into segments and
            averages their spectra. Fig. 4 uses 16,384 samples, one each
            microsecond, of white noise with σ = 1, whose floor should be
            2σ²·dt = 2. The scatter falls as 1/√segments: 1.00, 0.49, 0.23
            and 0.14 for 1, 4, 16 and 64 segments. The price is resolution:
            64 segments of 256 samples cannot see below about 4 kHz.
          </p>
          <p>
            <b>White</b> noise is flat. <b>1/f</b> noise rises at low
            frequency, from slow fluctuations in the electronics. A model
            spectrum S = S<sub>w</sub>(1 + f<sub>c</sub>/f) has a corner
            f<sub>c</sub> where the two are equal. With f<sub>c</sub> = 10 kHz
            the density at 100 Hz is 101 times the floor, while at a 50 MHz
            IF it is 1.0002 times the floor. That is the noise argument for
            demodulating at an IF. Add 1/f noise to the bench trace and the
            spectrum below 10 kHz averages 9.04 times the floor, with a
            slope of −0.64 on log axes; white noise alone gives 0.86 and 0.10.
          </p>
        </Prose>

        <Figure
          id="spectrum"
          label="A measured spectrum"
          caption="Welch PSD of 16,384 seeded samples, one a microsecond, on log axes. Dashed: the expected white floor of 2. Choose 1 to 64 segments: the curve narrows around the floor, its scatter falling from 1.00 to 0.14, but the lowest frequency it reaches rises. Add 1/f noise and the low end climbs, 9.04 times the floor below 10 kHz with 16 segments."
        >
          <RfSpectrum />
        </Figure>
        </Split>

        <Worked
          title="Why the first amplifier is cold"
          question="A readout signal of −120 dBm reaches the first amplifier through a line at 4 K. Find the signal to noise ratio in a 1 MHz bandwidth for a HEMT amplifier with a noise temperature of 4 K, and for a room temperature amplifier with 290 K."
          steps={[
            { do: 'HEMT: system noise temperature 4 + 4 = 8 K, so kT is −189.6 dBm/Hz.', why: 'Noise temperatures of the line and the amplifier add.' },
            { do: 'Over 1 MHz add 10 log10(10⁶) = 60 dB: −129.6 dBm of noise.', why: 'A density times a bandwidth is a power.' },
            { do: 'SNR = −120 − (−129.6) = 9.6 dB.', why: 'In dB a ratio is a difference.' },
            { do: 'Room temperature amplifier: 4 + 290 = 294 K, −173.9 dBm/Hz, −113.9 dBm in 1 MHz, SNR −6.1 dB.', why: 'The same steps with the warm noise temperature.' },
          ]}
          answer={<p>9.6 dB with the cold HEMT, −6.1 dB with a warm amplifier: 15.7 dB lost, which would take about 37 times longer to average back.</p>}
        />

        <SelfCheck
          question="A 50 Ω line is cooled from 300 K to 4 K. By how many dB does its thermal floor fall?"
          answer="10 log10(300/4) = 18.8 dB, from −173.8 to −192.6 dBm/Hz. That is why the first amplifier of a qubit readout chain sits cold."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-allan') && (
      <Part
        id="part-allan"
        index={8}
        eyebrow="Allan deviation"
        title="How a drifting frequency averages: the Allan deviation"
        lede="A spectrum describes fast noise well. For slow drift of an LO or a qubit frequency, the Allan deviation says how much averaging helps and when it stops helping."
      >
        <Split>
        <Prose>
          <p>
            <LessonLink id="statistics_and_noise" /> defined the <b>Allan
            deviation</b> σ(τ): average the readings in blocks of length τ,
            and take the root mean square difference of neighbouring blocks,
            divided by √2. White noise averages down, so σ(τ) falls as
            τ<sup>−1/2</sup>, a slope of −1/2 on log axes. A random walk, a
            frequency that drifts, grows as τ<sup>+1/2</sup>.
          </p>
          <p>
            The bench trace is one frequency reading a second for 4096 s: a
            white measurement noise of 1 Hz on top of a random walk that
            steps by 0.02 Hz a second. Its Allan deviation is 0.989 Hz at 1 s
            and falls with slope −0.49 to 16 s. It bottoms out at 0.143 Hz at
            64 s, then rises with slope +0.40 out to 512 s, where it is 0.301
            Hz. Averaging past about a minute makes the estimate worse,
            because the frequency has moved.
          </p>
          <p>
            The model predicts the turn: white noise w/√τ meets the walk
            r√(τ/3) at τ = √3·w/r = 86.6 s, close to the measured 64 s on a
            grid of powers of two. This is how a lab decides how often to
            recalibrate a qubit frequency.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            On an Allan plot, slope −1/2 is white noise and +1/2 is drift. The
            bottom of the curve is the best averaging time.
          </Takeaway>

          <Trap
            claim="If averaging for 1 minute is good, averaging for 10 minutes is better."
            truth="Only while white noise dominates. Here the deviation at 512 s is 0.301 Hz, twice the 0.143 Hz at 64 s, because the drift adds more than the averaging removes."
          />
        </Rail>
        </Split>

        <Worked
          title="When to recalibrate"
          question="A qubit frequency is measured once a second with 1 Hz of white noise and drifts by a random walk of 0.02 Hz per second. How long should readings be averaged?"
          steps={[
            { do: 'White part of the Allan deviation: 1/√τ Hz.', why: 'Slope −1/2.' },
            { do: 'Drift part: 0.02 √(τ/3) Hz.', why: 'A random walk of step r has Allan deviation about r √(τ/3).' },
            { do: 'Equal when τ = √3 × 1/0.02 = 86.6 s.', why: 'Set the two equal and solve.' },
            { do: 'The bench trace has its minimum, 0.143 Hz, at 64 s, the grid point nearest 86.6 s.', why: 'The measured curve agrees with the model.' },
          ]}
          answer={<p>About a minute to a minute and a half. Averaging longer lets the drift back in, so the frequency should be re-measured on that time scale.</p>}
        />

        <SelfCheck
          question="The drift doubles to a random walk of 0.04 Hz per second, with the same white noise. Where does the best averaging time move?"
          answer="τ = √3 × 1/0.04 = 43.3 s, half as long. Faster drift means the frequency must be re-measured more often."
        />
      </Part>
      )}

      {/* 09 */}
      {show('part-correlation') && (
      <Part
        id="part-correlation"
        index={9}
        eyebrow="Cross-correlation"
        title="Two noisy channels that agree only on the signal"
        lede="Split a weak signal into two channels with independent noise and multiply them. The noise averages to zero; the signal does not."
      >
        <Split>
        <Prose>
          <p>
            One channel measures x<sub>1</sub> = s + n<sub>1</sub>: a signal
            s of variance S plus noise of variance N. Its mean square
            ⟨x<sub>1</sub>²⟩ estimates S + N, and if N is unknown the signal
            is lost in it. Now add a second channel with its own amplifier,
            x<sub>2</sub> = s + n<sub>2</sub>, and form the
            <b> cross-correlation</b>
          </p>
          <MathText value="\langle x_1 x_2\rangle = S + \langle s\,n_2\rangle + \langle n_1 s\rangle + \langle n_1 n_2\rangle \to S," display />
          <p>
            because the three cross terms average to zero. The estimate from
            n samples has a standard error of about N/√n.
          </p>
          <p>
            On the bench S = 0.01 and N = 1: the signal is 20 dB below either
            channel&apos;s noise. The auto-correlation from a million samples
            reads 1.011, the noise plus the signal. The cross-correlation
            reads −0.0523 ± 0.0319 from 1000 samples (nothing visible),
            0.0139 ± 0.0101 from 10,000, 0.0117 ± 0.0032 from 100,000 and
            0.0098 ± 0.0010 from a million. Seeing S at 5 standard errors
            needs 255,050 samples, a quarter of a millisecond at 1 GS/s.
          </p>
          <p>
            The same trick measures the noise of a quantum-limited amplifier,
            or the spectrum of a weak microwave field, below the noise of the
            amplifiers that follow it.
          </p>
        </Prose>

        <Figure
          id="correlation"
          label="Cross-correlation against the number of samples"
          caption="Two channels share a signal of variance 0.01 (dashed) under independent noise of variance 1. The cross-correlation estimate with its standard error bar, at 10³ to 10⁶ samples. At 1000 samples the bar is three times the signal; at a million it is a tenth of it, and the estimate is 0.0098 ± 0.0010."
        >
          <RfCorrelation />
        </Figure>
        </Split>

        <Worked
          title="A signal 30 dB down"
          question="The signal is now 30 dB below each channel's noise. How many samples, and how long at 1 GS/s, does the cross-correlation need to show it at five standard errors?"
          steps={[
            { do: 'S/N = 10 to the −3, so S = 0.001 with N = 1.', why: '30 dB is a factor of 1000 in power.' },
            { do: 'Standard error N/√n must be S/5: n = 25 × N²/S² = 2.5 × 10⁷.', why: 'Square both sides; the exact count with the small signal terms is 25,050,050.' },
            { do: 'At 10⁹ samples a second that is 25 ms.', why: 'Samples divided by the sample rate.' },
          ]}
          answer={<p>About 25 million samples, 25 ms. Every 10 dB deeper costs 100 times more samples, because the error falls only as one over √n.</p>}
        />

        <SelfCheck
          question="How many samples does the cross-correlation need to show the 0.01 signal at one standard error?"
          answer="About N²/S², which is 10⁴; the exact count with the small signal terms is 10,202. Five standard errors need 25 times more, 255,050."
        />
      </Part>
      )}

      {/* 10 */}
      {show('part-coherence') && (
      <Part
        id="part-coherence"
        index={10}
        eyebrow="Coherence"
        title="First-order coherence from a digital correlator, and what the FPGA must do"
        lede="Correlating a field with a delayed copy of itself measures its coherence, the same quantity an interferometer's fringe visibility measures."
      >
        <Split>
        <Prose>
          <p>
            The <b>first-order coherence</b> of a field E(t) is
          </p>
          <MathText value="g^{(1)}(\tau) = \frac{\langle E^*(t)\,E(t+\tau)\rangle}{\langle |E|^2\rangle}." display />
          <p>
            For an oscillator whose phase wanders randomly, giving a
            Lorentzian line of width Δν, |g<sup>(1)</sup>(τ)| =
            e<sup>−πΔν|τ|</sup>, and the <b>coherence time</b> 1/(πΔν) is
            where it falls to 1/e. An optical interferometer measures this as
            fringe visibility. With I and Q already digitised, the FPGA can
            compute it directly: multiply each sample by the conjugate of a
            delayed sample and average.
          </p>
          <p>
            On the bench a 1 MHz linewidth oscillator is sampled every 10 ns
            for 200,000 samples. The correlator gives 0.731 at 100 ns
            (theory 0.730), 0.364 at 320 ns (0.366) and 0.128 at 640 ns
            (0.134). The coherence time is 318 ns.
          </p>
          <p>
            All of this runs in an FPGA because it must keep up with the
            digitiser. At 1 GS/s, eight readout channels deliver
            8 × 10<sup>9</sup> samples a second. The samples are fixed-point
            integers: an ideal 12-bit converter has a signal to quantisation
            noise ratio of 74.0 dB for a full-scale sine and a 14-bit one
            86.0 dB. Demodulation, thresholding and correlation are all
            multiply-and-add, which an FPGA does in parallel, so a readout
            result is ready in time to steer the next pulse.
          </p>
        </Prose>

        <Figure
          id="coherence"
          label="Coherence by digital correlation"
          caption="|g1| of a 1 MHz linewidth oscillator from a digital correlator (points) against e to the −π Δν τ (curve). Dashed: the coherence time 318 ns, where the curve reaches 1/e. The measured points sit within a few hundredths of the curve; the scatter at long delay is the finite length of the record."
        >
          <RfCoherence />
        </Figure>
        </Split>

        <Split lean>
        <Rail>
          <Takeaway>
            A correlator measures g<sup>(1)</sup>(τ) by multiplying a signal
            by a delayed, conjugated copy and averaging. A Lorentzian line of
            width Δν has coherence time 1/(πΔν).
          </Takeaway>

          <RealWorld title="The same correlator in optics">
            <LessonLink id="photon_experiments_lab" /> correlates photon
            detections instead of voltages. Second-order coherence g2 is the
            same multiply-and-average, applied to intensities.
          </RealWorld>
        </Rail>

        <SelfCheck
          question="An LO has a linewidth of 100 Hz. What is its coherence time, and is it long enough for a 2 µs readout?"
          answer="1/(π × 100) = 3.2 ms, far longer than 2 µs, so the LO phase does not wander during a readout. Linewidth matters for long experiments, not single shots."
        />
        </Split>
      </Part>
      )}

      {/* 11 */}
      {show('part-recap') && (
      <Part
        id="part-recap"
        index={11}
        eyebrow="The chapter on one page"
        title="What the chapter showed, and what each claim rests on"
        lede="Eleven claims, each next to the number or figure that supports it."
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
            Up: I and Q on a carrier, with the image calibrated away. Down:
            multiply, average, threshold. Around both: know the noise floor,
            its spectrum and its drift, and correlate to see below it.
          </Takeaway>

          <SelfCheck
            question="A readout looks noisier than expected. Name two measurements from this lesson that would locate the problem."
            answer="A noise spectrum of the digitised record, to see whether the excess is white (an amplifier noise temperature) or 1/f (slow electronics, fixed by a higher IF), and an Allan deviation of the readout signal, to see whether it drifts. A cross-correlation between two amplifier chains separates their noise from the signal."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below has four benches: an IQ mixer whose image you calibrate away, a readout in the IQ plane where you choose the integration time, a noise spectrum with Welch averaging and an Allan plot, and a two-channel correlator.</>}
        settled={[
          'Write a pulse as I + iQ and say what the IQ mixer does with it.',
          'Compute the image rejection of an imbalanced mixer and its correction.',
          'Demodulate a record and predict the noise on I and Q.',
          'Place the two qubit states in the IQ plane from χ and κ.',
          'Find the integration time that maximises assignment fidelity.',
          'Convert kT to dBm/Hz and nV/√Hz, and read white and 1/f noise in a spectrum.',
          'Read an Allan deviation and find the best averaging time.',
          'Use cross-correlation and a digital correlator to measure below the noise.',
        ]}
        deferred={[
          {
            k: 'Where this goes next',
            v: <>The optical half of the course&apos;s bench work is <LessonLink id="photon_experiments_lab" />, where the correlations are between photon detections.</>,
          },
          {
            k: 'Not covered',
            v: 'LO leakage and its DC offset calibration, mixer nonlinearity and intermodulation, phase noise of oscillators in detail, matched filters and optimal integration weights, frequency multiplexed readout of many qubits on one line, and FPGA programming itself.',
          },
          {
            k: 'Further reading',
            v: 'D. M. Pozar, Microwave Engineering, 4th ed., Wiley (2012), chapters on noise and mixers. P. Krantz et al., A quantum engineer\'s guide to superconducting qubits, Applied Physics Reviews 6, 021318 (2019), section on readout. P. Horowitz and W. Hill, The Art of Electronics, 3rd ed., Cambridge University Press (2015), chapter on noise. E. Rubiola, Phase Noise and Frequency Stability in Oscillators, Cambridge University Press (2008), on cross-spectrum methods. D. W. Allan, Proc. IEEE 54, 221 (1966).',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

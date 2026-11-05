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
import TxSources from './figures/TxSources.jsx'
import TxLi from './figures/TxLi.jsx'
import TxStep from './figures/TxStep.jsx'
import TxLinewidth from './figures/TxLinewidth.jsx'
import TxMzm from './figures/TxMzm.jsx'
import TxConstellation from './figures/TxConstellation.jsx'
import TxSer from './figures/TxSer.jsx'
import TxShannon from './figures/TxShannon.jsx'
import './chapters.css'

/**
 * Transmitters and Modulation, lesson 2 of the Optical Communication elective
 * (AICTE: lasers and LEDs, direct and indirect modulation; digital modulation
 * ASK, PSK, QAM; laser rate equations, linewidth and coherence).
 *
 * Follows Keiser, Optical Fiber Communications (light sources, laser
 * modulation); Senior, Optical Fiber Communications (the semiconductor laser
 * and LED); Agrawal, Fiber-Optic Communication Systems (rate equations,
 * modulation formats, coherent systems); Coldren, Corzine and Mašanović,
 * Diode Lasers and Photonic Integrated Circuits (dynamics and linewidth); and
 * Henry (1982) for the linewidth enhancement factor.
 *
 *  - 01 LEDs and lasers.
 *  - 02 the semiconductor laser: gain, threshold, the LI curve.
 *  - 03 rate equations: turn-on delay and relaxation oscillations.
 *  - 04 linewidth and coherence.
 *  - 05 direct modulation and its chirp; the Mach-Zehnder modulator.
 *  - 06 digital modulation: points in the I-Q plane.
 *  - 07 noise on a constellation and symbol errors.
 *  - 08 bit rates and the Shannon limit.
 *  - 09 the chapter on one page.
 *
 * Every number comes from lib/comm/transmitters.js; the chapter test pins them.
 */

const FIGURES = ['sources', 'li', 'step', 'linewidth', 'mzm', 'constellation', 'ser', 'shannon']

const RECORD = [
  { k: 'Assumes', v: <>Decibels and dBm from <LessonLink id="optical_links" />, stepping an equation in time from <LessonLink id="differential_equations" />, the interferometer of <LessonLink id="optical_bench" />, linewidth and coherence time from <LessonLink id="optical_coherence" />, and Gaussian noise from <LessonLink id="statistics_and_noise" />.</> },
  { k: 'Figures', v: '8, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Eight worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'An LED emits by spontaneous emission: a broad spectrum and a modulation bandwidth set by the carrier lifetime.', rests: 'About 1.8 kT wide in energy, 27.1 nm at 850 nm; √3/(2πτ) = 138 MHz for τ = 2 ns (Fig. 1).' },
  { claim: 'A laser lases once gain covers loss. Above threshold each extra electron makes light in the mode.', rests: 'Ith = 14.29 mA, slope 0.240 mW per mA, 3.77 mW (5.76 dBm) at 30 mA (Fig. 2).' },
  { claim: 'The rate equations predict a turn-on delay below threshold and relaxation oscillations above it.', rests: 'Delay 1.29 ns by formula, 1.42 ns to half power; small steps ring at 3.98 GHz at 30 mA (Fig. 3).' },
  { claim: 'The linewidth falls as 1/P and is raised by 1 + α² by the Henry factor.', rests: '10.6 MHz at 3.77 mW, coherence time 30.2 ns, coherence length 9.0 m (Fig. 4).' },
  { claim: 'Direct modulation chirps the frequency; a Mach-Zehnder modulator changes only the light passing through.', rests: 'A 1 to 4 mW edge in 50 ps chirps 9.55 GHz; at quadrature a 2 V swing gives 7.7 dB, and v = 0.99 caps it at 23.0 dB (Fig. 5).' },
  { claim: 'A format is a set of points in the I-Q plane. More points carry more bits but sit closer together.', rests: 'Minimum distance at unit energy: BPSK 2, QPSK 1.414, 16-QAM 0.632, 64-QAM 0.309 (Fig. 6).' },
  { claim: 'Gaussian noise moves each received point; an error is a point pushed past a decision boundary.', rests: '16-QAM at 14 dB: 138 of 4,000 wrong against 0.0372 in theory (Fig. 7).' },
  { claim: 'Shannon caps the bits per hertz at log₂(1 + SNR); uncoded formats sit about 6 dB short of it.', rests: '16-QAM needs 17.63 dB for a symbol error rate of 10⁻³, where Shannon needs 11.76 dB (Fig. 8).' },
]

export default function TransmittersChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('transmitters_and_modulation', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="transmitters_and_modulation"
        title="Transmitters and Modulation"
        lede="A transmitter turns bits into light. It needs a source, an LED or a laser, and a way to write the bits onto the light, by switching its power or by shaping its amplitude and phase. This lesson builds both: how a semiconductor laser starts, settles and rings, how wide its line is, how a modulator writes symbols, and how noise and the Shannon limit decide how many bits each symbol can carry."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Compare an LED and a laser by spectrum, power and speed.</li>
            <li>Read a threshold and a slope off an LI curve and turn current into power in dBm.</li>
            <li>Use the rate equations to estimate a turn-on delay and a relaxation frequency.</li>
            <li>Estimate a laser&apos;s linewidth and coherence length from its power.</li>
            <li>Bias a Mach-Zehnder modulator and compute its extinction ratio.</li>
            <li>Draw OOK, PSK and QAM constellations and compare their minimum distances.</li>
            <li>Estimate a symbol error rate from the SNR, and the gap to the Shannon limit.</li>
            <li>Turn a symbol rate, a format and a polarisation count into a bit rate.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-sources') && (
      <Part
        id="part-sources"
        index={1}
        eyebrow="Two light sources"
        title="LEDs and lasers"
        lede="Both are semiconductor diodes that turn current into light. They differ in how the light is made, and that difference sets their spectrum, power and speed."
      >
        <Split>
        <Prose>
          <p>
            Current through a diode junction brings electrons and holes
            together. When a pair <b>recombines</b>, the electron drops across
            the band gap and may give out a photon with about the gap energy.
          </p>
          <p>
            In a <b>light-emitting diode</b> (LED) each photon is emitted
            <b> spontaneously</b>: at a random moment, in a random direction,
            with a random phase. The electrons sit spread over a range of
            energies of a few kT, so the photons do too. The spectrum is
            about 1.8 kT wide in energy. At 850 nm and 300 K that is 27.1 nm.
          </p>
          <p>
            In a <b>laser</b> most photons come from <b>stimulated
            emission</b>: a photon already in the cavity makes a pair emit a
            copy of itself, in the same direction and with the same phase.
            Mirrors at the ends keep feeding the light back. The result is a
            narrow beam and a line far narrower than a picometre. The physics
            of a single emitter driven by light is in{' '}
            <LessonLink id="light_matter_interaction" />.
          </p>
          <p>
            Speed differs too. An LED can only change its light as fast as
            its carriers recombine. With a carrier lifetime τ = 2 ns its
            power bandwidth is √3/(2πτ) = 138 MHz. A laser, as part 03
            shows, responds in tens of picoseconds.
          </p>
        </Prose>

        <Figure
          id="sources"
          label="An LED's spectrum beside a laser's"
          caption="Power per nanometre against the offset from the centre wavelength. The LED line is about 1.8 kT wide in energy: 27.1 nm at 850 nm and 300 K. The laser line is far narrower than a picometre and is drawn as a spike. Choose 350 K: the LED line widens to 31.6 nm, because the electrons spread over more energy."
        >
          <TxSources />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="An LED's power and width"
          question="An 850 nm LED turns 2% of its electrons into photons that leave the chip. What power does it give at 50 mA, and how wide is its spectrum at 300 K?"
          steps={[
            { do: 'One photon at 850 nm carries hc/λ = 1.459 eV.', why: 'Photon energy in electronvolts is about 1240/λ in nm.' },
            { do: 'P = 0.02 × 1.459 V × 0.050 A = 1.46 mW.', why: 'Each electron that makes a photon carries hν/q volts of energy.' },
            { do: 'Width: λ² × 1.8 kT/(hc) = 27.1 nm.', why: 'Convert the energy spread to wavelength.' },
          ]}
          answer={<p>1.46 mW in a 27.1 nm line. A laser at the same wavelength would give milliwatts in a line a hundred thousand times narrower.</p>}
        />

        <Rail>
          <Takeaway>
            LED: spontaneous emission, a line about 1.8 kT wide, bandwidth
            about √3/(2πτ). Laser: stimulated emission, a narrow beam and a
            narrow line.
          </Takeaway>

          <Trap
            claim="An LED is just a dim laser."
            truth="An LED never builds up light in a cavity mode. Its photons are spontaneous, so its spectrum stays broad and its phase random however hard it is driven."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="The LED spectrum is about 1.8 kT wide in energy. Is a 1300 nm LED wider or narrower than an 850 nm one, measured in nanometres?"
          answer="Wider. The width in wavelength is λ² ΔE/(hc), so at the same ΔE it grows as λ²: about 63.4 nm at 1300 nm against 27.1 nm at 850 nm."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-threshold') && (
      <Part
        id="part-threshold"
        index={2}
        eyebrow="The semiconductor laser"
        title="Gain, threshold and the LI curve"
        lede="A laser gives almost no light until the current crosses a threshold, and then a straight line of power against current."
      >
        <Split>
        <Prose>
          <p>
            Light in the cavity grows by stimulated emission and leaks away
            through the mirrors and by absorption. The average time a photon
            survives is the <b>photon lifetime</b> τ<sub>p</sub>, here 2 ps.
          </p>
          <p>
            Stimulated emission beats absorption only once enough carriers
            are packed into the active region. The density at which the two
            balance is the <b>transparency density</b> N<sub>0</sub>. Above it
            the gain grows with N. In this lesson&apos;s model the stimulated
            rate per photon is A(N − N<sub>0</sub>), and only the fraction Γ
            of the light that overlaps the active region, the
            <b> confinement factor</b>, sees it.
          </p>
          <p>
            <b>Threshold</b> is reached when the gain replaces the loss:
            ΓA(N<sub>th</sub> − N<sub>0</sub>) = 1/τ<sub>p</sub>. To hold that
            density against recombination the current must be
          </p>
          <MathText value="I_{th} \;=\; \frac{q\,V\,N_{th}}{\tau_n}," display />
          <p>
            with V the active volume and τ<sub>n</sub> the carrier lifetime.
            Above threshold the carrier density stops rising: it is clamped
            at N<sub>th</sub>. Every extra electron per second then makes one
            more photon per second in the mode, and a fraction η<sub>0</sub>{' '}
            of them leaves through the output facet. The output power is a
            straight line, the <b>LI curve</b>:
          </p>
          <MathText value="P \;=\; \eta_0\,\frac{h\nu}{q}\,(I - I_{th})." display />
          <p>
            Powers in links are given in <b>dBm</b>, decibels above one
            milliwatt (<LessonLink id="optical_links" />): P(dBm) = 10 log₁₀(P/1 mW).
          </p>
        </Prose>

        <Figure
          id="li"
          label="The LI curve"
          caption="Output power against drive current for the lesson's laser at 1550 nm. Nothing comes out of the mode below the threshold, drawn dashed at 14.29 mA. Above it the power rises along a straight line of 0.240 mW per mA. Drag the current to 30 mA: 3.77 mW, which is 5.76 dBm."
        >
          <TxLi />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Threshold and output of a typical laser"
          question="A laser has active volume 1 × 10⁻¹⁶ m³, carrier lifetime 2 ns, photon lifetime 2 ps, Γ = 0.3, A = 2.125 × 10⁻¹² m³/s, N0 = 1 × 10²⁴ m⁻³ and η0 = 0.3 at 1550 nm. Find Ith and the power at 30 mA."
          steps={[
            { do: 'Nth − N0 = 1/(ΓAτp) = 7.84 × 10²³ m⁻³, so Nth = 1.784 × 10²⁴ m⁻³.', why: 'Gain equals loss at threshold.' },
            { do: 'Ith = qVNth/τn = 14.29 mA.', why: 'The current that replaces recombination at Nth.' },
            { do: 'Slope = η0 hν/q = 0.3 × 0.800 V = 0.240 mW per mA.', why: 'One photon of 0.800 eV per extra electron, 30% of them out of the front.' },
            { do: 'P = 0.240 × (30 − 14.29) = 3.77 mW = 5.76 dBm.', why: 'Only the current above threshold counts.' },
          ]}
          answer={<p>Ith = 14.29 mA and 3.77 mW at 30 mA. Real lasers add a little curvature from heating and gain compression; this model leaves both out.</p>}
        />

        <Rail>
          <Takeaway>
            Threshold: gain equals loss. Above it N is clamped and
            P = η<sub>0</sub>(hν/q)(I − I<sub>th</sub>).
          </Takeaway>

          <Trap
            claim="Doubling the current doubles the light."
            truth="Only the current above threshold makes laser light. From 20 mA to 40 mA the power goes from 1.37 mW to 6.17 mW, four and a half times."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="What current does the lesson's laser need for 5 mW?"
          answer="I = Ith + P/slope = 14.29 + 5/0.240 = 35.13 mA."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-rate-equations') && (
      <Part
        id="part-rate-equations"
        index={3}
        eyebrow="Rate equations"
        title="How a laser starts and settles"
        lede="Two coupled equations, one for carriers and one for photons, predict the delay before a laser lights and the ringing as it settles."
      >
        <Split>
        <Prose>
          <p>
            Write N for the carrier density and S for the photon density in
            the mode. Carriers arrive with the current and leave by
            recombination and by stimulated emission. Photons are made by
            stimulated emission and by the small fraction β of spontaneous
            emission that lands in the mode, and they leave at the rate
            1/τ<sub>p</sub>:
          </p>
          <MathText value="\frac{dN}{dt} = \frac{I}{qV} - \frac{N}{\tau_n} - A(N - N_0)S" display />
          <MathText value="\frac{dS}{dt} = \Gamma A (N - N_0) S - \frac{S}{\tau_p} + \Gamma\beta\,\frac{N}{\tau_n}" display />
          <p>
            These are ordinary differential equations, stepped in time the
            same way as in <LessonLink id="differential_equations" />. The
            figure solves them with the fourth-order Runge-Kutta method.
          </p>
          <p>
            <b>Turn-on delay.</b> From below threshold, almost no photons
            exist, so the carriers fill up as if the light were not there:
            N rises towards Iτ<sub>n</sub>/(qV). Light starts only when N
            reaches N<sub>th</sub>. From a bias I<sub>b</sub> that takes
          </p>
          <MathText value="t_d \;=\; \tau_n \ln\!\frac{I - I_b}{I - I_{th}}." display />
          <p>
            <b>Relaxation oscillations.</b> Once lasing, carriers and photons
            trade energy back and forth: too many carriers make a burst of
            photons, which drains the carriers, which starves the photons. For
            a small change around a steady photon density S<sub>0</sub> they
            ring at
          </p>
          <MathText value="f_R \;=\; \frac{1}{2\pi}\sqrt{\frac{A S_0}{\tau_p}}," display />
          <p>
            and the ringing dies away at a rate of about
            (1/τ<sub>n</sub> + AS<sub>0</sub>)/2. f<sub>R</sub> sets how fast
            the laser can be switched.
          </p>
        </Prose>

        <Figure
          id="step"
          label="A current step, solved from the rate equations"
          caption="Output power after the drive jumps to 30 mA at time zero; the dashed line is the final 3.77 mW. From 0 mA the light waits 1.42 ns, overshoots to 23.62 mW and rings at 3.48 GHz. From 10 mA it waits only 0.61 ns. From 28 mA, already lasing, it rings gently at 3.98 GHz, the small-signal fR."
        >
          <TxStep />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Delay and ringing at 30 mA"
          question="The lesson's laser (Ith = 14.29 mA, τn = 2 ns) is stepped from 0 mA to 30 mA. Estimate the turn-on delay and the relaxation frequency."
          steps={[
            { do: 'td = 2 ns × ln(30/(30 − 14.29)) = 2 ns × 0.647 = 1.29 ns.', why: 'The time for N to reach threshold from zero.' },
            { do: 'S0 = Γτp(I − Ith)/(qV) = 5.88 × 10²⁰ photons per m³.', why: 'The steady photon density at 30 mA.' },
            { do: 'fR = √(AS0/τp)/2π = 3.98 GHz.', why: 'The small-signal formula.' },
            { do: 'The simulation reaches half power at 1.42 ns.', why: 'After threshold the photons still need about 0.13 ns to build up.' },
          ]}
          answer={<p>About 1.3 to 1.4 ns of delay and ringing near 4 GHz. A step from zero is not small, so its first ringing is slower, 3.48 GHz; small steps above threshold ring at the formula&apos;s 3.98 GHz.</p>}
        />

        <Rail>
          <Takeaway>
            Below threshold a step waits t<sub>d</sub> = τ<sub>n</sub> ln((I − I<sub>b</sub>)/(I − I<sub>th</sub>)).
            Above it the laser rings at f<sub>R</sub> = √(AS<sub>0</sub>/τ<sub>p</sub>)/2π.
          </Takeaway>

          <RealWorld title="Why transmitters bias above threshold">
            Directly modulated lasers keep a bias current above threshold
            for the 0 bits. That removes the turn-on delay, which would
            otherwise smear every 0 to 1 edge, and keeps the laser in the
            small-signal regime where it is fastest.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Stepping to 40 mA instead of 30 mA, does the small-signal ringing get faster or slower, and by about how much?"
          answer="Faster. fR grows as the square root of S0, which grows with I − Ith. √((40 − 14.29)/(30 − 14.29)) = 1.28, so fR goes from 3.98 to 5.09 GHz."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-linewidth') && (
      <Part
        id="part-linewidth"
        index={4}
        eyebrow="Linewidth and coherence"
        title="How pure a laser's colour is"
        lede="Every spontaneous photon that joins the mode nudges its phase at random. The phase wanders, and the line has a width."
      >
        <Split>
        <Prose>
          <p>
            A small fraction of the light in the mode always comes from
            spontaneous emission. Each such photon adds a random phase kick.
            The kicks add up to a random walk of the phase, and a random walk
            of phase gives a Lorentzian line of full width Δν.
          </p>
          <p>
            The more photons the mode already holds, the less one extra photon
            moves its phase. So the width falls as one over the power. The
            <b> modified Schawlow-Townes formula</b> gives
          </p>
          <MathText value="\Delta\nu \;=\; \frac{n_{sp}\,(1 + \alpha^2)}{4\pi\,\tau_p\,N_{ph}}," display />
          <p>
            where N<sub>ph</sub> is the number of photons in the cavity and
            n<sub>sp</sub> ≈ 2 measures how incomplete the inversion is.
          </p>
          <p>
            The factor 1 + α² is special to semiconductor lasers. In them a
            change of carrier density changes the refractive index as well as
            the gain, so every intensity kick also shifts the phase. Charles
            Henry identified this in 1982; α, the <b>Henry factor</b> or
            linewidth enhancement factor, is typically 3 to 6. With α = 5 the
            line is 26 times wider than without.
          </p>
          <p>
            A Lorentzian line of width Δν has a coherence time
            τ<sub>c</sub> = 1/(πΔν) and a coherence length cτ<sub>c</sub>, as
            defined in <LessonLink id="optical_coherence" />.
          </p>
        </Prose>

        <Figure
          id="linewidth"
          label="Linewidth against output power"
          caption="The modified Schawlow-Townes linewidth against power, both on log axes: a straight line of slope −1, so ten times the power gives a tenth of the width. Choose α = 0: the whole line drops by a factor of 26. With α = 5 at 4 mW the width is 9.94 MHz and the coherence length 9.6 m."
        >
          <TxLinewidth />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The lesson's laser at 3.77 mW"
          question="With nsp = 2, α = 5, τp = 2 ps and η0 = 0.3 at 1550 nm, what is the linewidth at 3.77 mW, and the coherence length?"
          steps={[
            { do: 'Nph = Pτp/(η0hν) = 3.77 mW × 2 ps / (0.3 × 1.282 × 10⁻¹⁹ J) = 1.96 × 10⁵ photons.', why: 'Photons in the cavity, from the power that leaves it.' },
            { do: 'Δν = 2 × 26/(4π × 2 ps × 1.96 × 10⁵) = 10.6 MHz.', why: 'The formula with 1 + α² = 26.' },
            { do: 'τc = 1/(πΔν) = 30.2 ns, so cτc = 9.0 m.', why: 'A Lorentzian line.' },
          ]}
          answer={<p>10.6 MHz and 9.0 m. That is plenty for direct detection. Coherent receivers, which measure phase, prefer lasers below about 100 kHz, built with long external cavities or narrow gratings.</p>}
        />

        <Rail>
          <Takeaway>
            Δν falls as 1/P and is raised by 1 + α². Coherence time
            1/(πΔν), coherence length c/(πΔν).
          </Takeaway>

          <Trap
            claim="A laser's linewidth is set by how good its mirrors are, so it is fixed."
            truth="The mirrors set τp, but the width also falls as 1/P and depends on α. The same laser is four times narrower at four times the power."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="The lesson's laser is run at four times the power. What is its linewidth?"
          answer="A quarter: 10.6/4 = 2.6 MHz. The width falls as 1/P."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-modulators') && (
      <Part
        id="part-modulators"
        index={5}
        eyebrow="Writing the bits"
        title="Direct modulation, chirp and the Mach-Zehnder modulator"
        lede="The simplest way to send bits is to switch the laser's current. The cleanest is to leave the laser on and switch the light after it."
      >
        <Split>
        <Prose>
          <p>
            <b>Direct modulation</b> switches the current between two levels
            above threshold. It is cheap, and part 03 shows it can be fast.
            Its flaw is <b>chirp</b>. Changing the current changes the
            carrier density, and through the Henry factor that changes the
            refractive index and so the frequency. On each edge the frequency
            swings by about
          </p>
          <MathText value="\Delta\nu(t) \;\approx\; \frac{\alpha}{4\pi}\,\frac{1}{P}\frac{dP}{dt}." display />
          <p>
            Different frequencies travel at different speeds in a fibre, so a
            chirped pulse spreads (<LessonLink id="fibres_and_multiplexing" />).
          </p>
          <p>
            <b>External modulation</b> keeps the laser on and modulates the
            light afterwards. The workhorse is the <b>Mach-Zehnder
            modulator</b>: the interferometer of <LessonLink id="optical_bench" />{' '}
            built in lithium niobate or silicon, with electrodes that shift
            the phase of the arms by a voltage V. The output power is
          </p>
          <MathText value="\frac{P_{out}}{P_{in}} \;=\; \cos^2\!\frac{\pi V}{2V_\pi}," display />
          <p>
            where V<sub>π</sub> is the voltage that turns full transmission
            into none. For on-off keying it is biased at
            <b> quadrature</b>, V<sub>π</sub>/2, where the curve is steepest,
            and swung either side. The <b>extinction ratio</b> is the ratio of
            the 1 level to the 0 level. Imperfect arms leave some light at the
            null: with visibility v the best ratio is (1 + v)/(1 − v).
          </p>
          <p>
            Biased at the null, V<sub>π</sub>, the modulator does something
            else. Swinging either side gives the same power with opposite
            signs of the field: a 0 and a π phase. That is BPSK, the subject
            of the next part.
          </p>
        </Prose>

        <Figure
          id="mzm"
          label="The Mach-Zehnder modulator's transfer curve"
          caption="Transmission against drive voltage with Vπ = 4 V. The bias sits at quadrature, 2 V, dashed; the shaded band is the swing, and the dots are the 1 and 0 levels. A 2 V swing gives 0.854 and 0.146, a 7.7 dB extinction ratio. A 4 V swing reaches full and zero. Choose v = 0.99: the null now leaks 0.005, and the ratio is 23.0 dB."
        >
          <TxMzm />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Chirp on one edge"
          question="A directly modulated laser with α = 5 rises from 1 mW to 4 mW in 50 ps. Estimate the frequency shift halfway up the edge."
          steps={[
            { do: 'dP/dt = 3 mW / 50 ps = 6 × 10¹⁰ mW/s.', why: 'Treat the edge as a straight line.' },
            { do: 'Halfway, P = 2.5 mW, so (1/P) dP/dt = 2.4 × 10¹⁰ per second.', why: 'The relative rate of change.' },
            { do: 'Δν = (5/4π) × 2.4 × 10¹⁰ = 9.55 GHz.', why: 'The transient chirp formula.' },
          ]}
          answer={<p>About 9.5 GHz, as wide as the whole spectrum of a 10 Gb/s signal. This is why long links at 10 Gb/s and above use external modulators. The full chirp formula also has an adiabatic term that grows with power; this example keeps only the transient one.</p>}
        />

        <Rail>
          <Takeaway>
            Direct modulation chirps by (α/4π)(1/P)dP/dt. A Mach-Zehnder
            modulator transmits cos²(πV/2Vπ): bias at Vπ/2 for on-off, at Vπ
            for BPSK.
          </Takeaway>

          <RealWorld title="Modulators in quantum links">
            The transmitters of quantum key distribution use the same parts:
            a laser attenuated to well under one photon per pulse, intensity
            modulators to make decoy pulses, and phase or polarisation
            modulators to write the qubit (<LessonLink id="qkd_in_practice" />).
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="A modulator with visibility 0.95 is biased at quadrature and swung the full 4 V. What extinction ratio does it reach?"
          answer="(1 + 0.95)/(1 − 0.95) = 39, which is 15.9 dB. Even a perfect drive cannot beat the leak at the null."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-constellations') && (
      <Part
        id="part-constellations"
        index={6}
        eyebrow="Digital modulation"
        title="Points in the I-Q plane"
        lede="Any narrowband optical signal is two numbers at each moment: the in-phase part I and the quadrature part Q. A format is a list of allowed points."
      >
        <Split>
        <Prose>
          <p>
            A field of fixed frequency can be written as
            I cos(ωt) + Q sin(ωt). The pair (I, Q) is a point in a plane, the
            <b> I-Q plane</b>: its distance from the centre is the amplitude
            and its angle is the phase. These are the classical cousins of
            the quadratures of <LessonLink id="states_of_light" />.
          </p>
          <p>
            Each <b>symbol</b> sent is one point from a fixed set, the
            <b> constellation</b>. With M points a symbol carries log₂ M bits.
          </p>
          <ul>
            <li><b>OOK</b> (on-off keying, the simplest ASK): two points, off and on.</li>
            <li><b>BPSK</b>: two points of equal power and opposite phase, +1 and −1.</li>
            <li><b>QPSK</b>: four points at 45°, 135°, 225° and 315°: 2 bits.</li>
            <li><b>16-QAM</b> and <b>64-QAM</b>: square grids of levels ±1, ±3, ...: 4 and 6 bits.</li>
          </ul>
          <p>
            To compare formats fairly, scale each to the same <b>average
            symbol energy</b>, 1. Then what matters is the <b>minimum
            distance</b> d<sub>min</sub> between points, because noise has to
            push a point at least half of it to cause an error.
          </p>
          <p>
            Bits are attached with a <b>Gray code</b>: neighbouring points
            differ in one bit. The likely error, a jump to a neighbour, then
            costs one bit, not several.
          </p>
          <p>
            Optical QAM is built with an <b>IQ modulator</b>: two
            Mach-Zehnder modulators biased at their nulls, one for I and one
            for Q, recombined with a 90° phase shift between them.
          </p>
        </Prose>

        <Figure
          id="constellation"
          label="Constellations in the I-Q plane"
          caption="Each format's points, scaled to average energy 1, with their Gray labels for up to 16 points: any two nearest neighbours differ in one bit. Step from BPSK to 64-QAM. The bits per symbol rise from 1 to 6, while the minimum distance falls from 2 to 0.309."
        >
          <TxConstellation />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Normalising 16-QAM"
          question="16-QAM uses the levels ±1 and ±3 on each axis. Find its average symbol energy and its minimum distance at unit energy."
          steps={[
            { do: 'Each axis is ±1 or ±3 equally often, so its mean square is (1 + 9)/2 = 5.', why: 'Average over the four levels.' },
            { do: 'Two axes: Es = 5 + 5 = 10.', why: 'Energy is I² + Q².' },
            { do: 'Scale by 1/√10: neighbours 2 apart become 2/√10 = 0.632 apart.', why: 'Unit average energy.' },
          ]}
          answer={<p>Es = 10 before scaling and d<sub>min</sub> = 0.632 after, against 1.414 for QPSK. Doubling the bits costs about 7 dB of distance squared.</p>}
        />

        <Rail>
          <Takeaway>
            M points carry log₂ M bits. At equal energy, more points means a
            smaller d<sub>min</sub>: BPSK 2, QPSK 1.414, 16-QAM 0.632,
            64-QAM 0.309.
          </Takeaway>

          <Trap
            claim="OOK and BPSK both send one bit, so they are equally good."
            truth="OOK spends half its symbols at zero. At the same average energy its points are √2 apart against BPSK's 2, so BPSK needs 3 dB less power for the same errors."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="How many bits does a 256-QAM symbol carry, and what happens to its minimum distance compared with 64-QAM?"
          answer="8 bits, since 2⁸ = 256. Its points are closer still, so it needs a higher SNR for the same error rate."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-noise') && (
      <Part
        id="part-noise"
        index={7}
        eyebrow="Noise and errors"
        title="Noise moves the points"
        lede="The receiver never sees the exact point that was sent. Noise adds a small random offset in I and in Q, and sometimes the offset is large enough to land nearer another point."
      >
        <Split>
        <Prose>
          <p>
            Model the noise as Gaussian, independent in I and Q, the same in
            every direction (<LessonLink id="statistics_and_noise" />). The
            receiver decides each symbol by the <b>nearest point</b>. A
            <b> symbol error</b> happens when noise pushes the received point
            past the boundary halfway to a neighbour.
          </p>
          <p>
            The strength of the noise is set by the <b>SNR</b>, here the
            symbol energy over the noise spectral density, E<sub>s</sub>/N<sub>0</sub>,{' '}
            in decibels. The chance a Gaussian goes more than x standard
            deviations to one side is the tail function Q(x). With it the
            symbol error rates are
          </p>
          <MathText value="P_{BPSK} = Q\!\left(\sqrt{2\,E_s/N_0}\right), \qquad P_{QPSK} \approx 2\,Q\!\left(\sqrt{E_s/N_0}\right)," display />
          <MathText value="P_{M\text{-QAM}} \;\approx\; 4\left(1 - \frac{1}{\sqrt{M}}\right) Q\!\left(\sqrt{\frac{3\,E_s/N_0}{M-1}}\right)." display />
          <p>
            Q(x) falls very fast: Q(3) = 1.35 × 10⁻³ but Q(4.47) = 3.87 × 10⁻⁶.
            A few decibels of SNR can change the error rate a thousandfold.
          </p>
          <p>
            With Gray coding most symbol errors flip one bit, so the bit
            error rate is about the symbol error rate divided by the bits per
            symbol. How the receiver turns light into I and Q, and where its
            noise comes from, is <LessonLink id="receivers_and_noise" />.
          </p>
        </Prose>

        <Figure
          id="ser"
          label="Symbol error rate against SNR"
          caption="The curves are the formulas for BPSK, QPSK, 16-QAM and 64-QAM, the chosen one highlighted. The dots are 4,000 seeded symbols per SNR, decided by the nearest point; where none was wrong the dot is left out. For 16-QAM at 16 dB, 24 of 4,000 come out wrong, 0.0060 against 0.0072 in theory."
        >
          <TxSer />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Three formats at their working SNR"
          question="Find the symbol error rate of QPSK at 10 dB and of 16-QAM at 20 dB."
          steps={[
            { do: 'QPSK: Es/N0 = 10, so Q(√10) = Q(3.16) = 7.83 × 10⁻⁴.', why: '10 dB is a factor of 10.' },
            { do: 'Ps = 1 − (1 − 7.83 × 10⁻⁴)² = 1.56 × 10⁻³.', why: 'An error on either axis.' },
            { do: '16-QAM: √(3 × 100/15) = √20 = 4.47, Q = 3.87 × 10⁻⁶, p = 1.5 × Q = 5.8 × 10⁻⁶.', why: 'The per-axis error.' },
            { do: 'Ps ≈ 2p = 1.16 × 10⁻⁵, a bit error rate of about 2.9 × 10⁻⁶.', why: 'Two axes; 4 bits per symbol with Gray coding.' },
          ]}
          answer={<p>1.56 × 10⁻³ for QPSK at 10 dB and 1.16 × 10⁻⁵ for 16-QAM at 20 dB. At a symbol error rate of 10⁻³, 16-QAM needs 17.63 dB against QPSK&apos;s 10.35 dB: 7.3 dB more to carry twice the bits.</p>}
        />

        <Rail>
          <Takeaway>
            Errors come from noise crossing halfway to a neighbour. The rate
            falls as Q of the distance over the noise: steeply with SNR.
          </Takeaway>

          <Trap
            claim="A symbol error rate of 10⁻³ means one bit in a thousand is wrong."
            truth="With Gray coding a wrong 16-QAM symbol usually flips one of its 4 bits, so the bit error rate is nearer 2.5 × 10⁻⁴."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="In the lab, 16-QAM at 18 dB with seed 1 gives 3 wrong symbols out of 4,000, against a theory of 5.73 × 10⁻⁴. Is the measurement in conflict with the theory?"
          answer="No. The theory predicts about 2.3 wrong symbols in 4,000, and counts that small scatter by about their square root, here ±1.5. Seed 3 gives 4."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-shannon') && (
      <Part
        id="part-shannon"
        index={8}
        eyebrow="Rates and limits"
        title="Bits per second, and the Shannon limit"
        lede="A format's bits per symbol, the symbol rate and the number of polarisations multiply to the bit rate. Shannon says how far that can go at a given SNR."
      >
        <Split>
        <Prose>
          <p>
            The <b>symbol rate</b>, in baud (Bd), is how many symbols are sent
            per second. Light has two independent polarisations, and coherent
            systems use both. So
          </p>
          <MathText value="\text{bit rate} \;=\; \text{symbol rate} \times \log_2 M \times \text{polarisations}." display />
          <p>
            A signal at R baud needs at least about R hertz of bandwidth, so
            log₂ M is also roughly the <b>spectral efficiency</b>, in bits per
            second per hertz, per polarisation.
          </p>
          <p>
            Shannon showed that no code can carry more than
          </p>
          <MathText value="C/B \;=\; \log_2(1 + \text{SNR})" display />
          <p>
            bits per second per hertz without errors
            (<LessonLink id="channel_coding" />). Turned around, k bits per
            hertz need an SNR of at least 2<sup>k</sup> − 1. Four bits need
            15, which is 11.76 dB.
          </p>
          <p>
            Uncoded formats fall short of this. 16-QAM reaches a symbol error
            rate of 10⁻³ only at 17.63 dB, 5.9 dB above Shannon. Strong
            forward error correction closes most of that gap: the link
            accepts a raw error rate near 10⁻² and the decoder removes the
            errors.
          </p>
          <p>
            Long-haul and data-centre links now use coherent detection with
            dual-polarisation QPSK and 16-QAM and powerful error correction.
            A 400 Gb/s module of the 400ZR kind sends dual-polarisation
            16-QAM at about 60 GBd: 2 × 4 × 60 = 480 Gb/s on the line,
            400 Gb/s of data after the coding and framing overhead.
          </p>
        </Prose>

        <Figure
          id="shannon"
          label="The Shannon limit and uncoded formats"
          caption="The curve is log₂(1 + SNR), the most bits per second per hertz possible. Each dot is a format at the SNR where its symbol error rate falls to 10⁻³; the dashed line runs back to the curve. QPSK sits 5.6 dB from the limit, 16-QAM 5.9 dB and 64-QAM 6.0 dB: the room error correction works in."
        >
          <TxShannon />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A 100 Gb/s and a 400 Gb/s line"
          question="Find the raw bit rate of dual-polarisation QPSK at 32 GBd and of dual-polarisation 16-QAM at 60 GBd."
          steps={[
            { do: 'DP-QPSK: 32 × 2 × 2 = 128 Gb/s.', why: '2 bits per symbol, 2 polarisations.' },
            { do: 'DP-16QAM: 60 × 4 × 2 = 480 Gb/s.', why: '4 bits per symbol, 2 polarisations.' },
            { do: 'After about 20% for error correction and framing: roughly 100 and 400 Gb/s of data.', why: 'The overhead buys the coding gain of the previous paragraph.' },
          ]}
          answer={<p>128 and 480 Gb/s on the line, carrying 100 and 400 Gb/s of data. The 16-QAM line needs about 7 dB more SNR than the QPSK one, which limits how far it can reach.</p>}
        />

        <Rail>
          <Takeaway>
            Bit rate = baud × log₂ M × polarisations. Shannon: at most
            log₂(1 + SNR) bits per hertz. Uncoded QAM sits about 6 dB short.
          </Takeaway>

          <RealWorld title="Numbers to check">
            The 400ZR figures here (dual-polarisation 16-QAM near 60 GBd) are
            from the published implementation agreement as recalled for this
            lesson, not measured here. Check the current standard before
            relying on them.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="At an SNR of 20 dB, what is the most any format could carry, in bits per second per hertz?"
          answer="log₂(1 + 100) = 6.66. 64-QAM's 6 bits fit under it, but uncoded 64-QAM at 20 dB still makes symbol errors at 5.0 × 10⁻²."
        />
      </Part>
      )}

      {/* 09 */}
      {show('part-recap') && (
      <Part
        id="part-recap"
        index={9}
        eyebrow="The chapter on one page"
        title="What the chapter showed, and what each claim rests on"
        lede="Eight claims, each next to the number or figure that supports it."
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
            A laser above threshold gives clean, fast light; a modulator writes
            symbols onto it; noise and Shannon decide how many bits each
            symbol can safely carry.
          </Takeaway>

          <SelfCheck
            question="A link must carry 200 Gb/s on one polarisation at 50 GBd. How many bits per symbol, and which format?"
            answer="200/50 = 4 bits per symbol: 16-QAM. It needs an SNR near 18 dB uncoded, or less with error correction."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below has three benches: a laser whose current you set and step, a Mach-Zehnder modulator you bias and swing, and a constellation bench that sends seeded noisy symbols. Next in the course is <LessonLink id="receivers_and_noise" />, which turns the light back into I and Q and finds where the noise comes from.</>}
        settled={[
          'Compare an LED and a laser by spectrum, power and speed.',
          'Find Ith and the power in dBm from the LI curve.',
          'Estimate the turn-on delay and the relaxation frequency.',
          'Estimate a linewidth and a coherence length.',
          'Bias a Mach-Zehnder modulator and compute its extinction ratio.',
          'Compare constellations by bits per symbol and minimum distance.',
          'Estimate a symbol error rate and the gap to Shannon.',
          'Turn baud, format and polarisations into a bit rate.',
        ]}
        deferred={[
          {
            k: 'Receivers',
            v: <>Photodiodes, their noise and coherent detection of I and Q are in <LessonLink id="receivers_and_noise" />.</>,
          },
          {
            k: 'What the fibre does',
            v: <>Dispersion, which turns chirp into spread pulses, and wavelength multiplexing are in <LessonLink id="fibres_and_multiplexing" />.</>,
          },
          {
            k: 'Error correction',
            v: <>How codes close the gap to Shannon is the subject of <LessonLink id="channel_coding" />.</>,
          },
          {
            k: 'Further reading',
            v: 'G. Keiser, Optical Fiber Communications, 5th ed. (2019): the chapters on light sources and on digital transmission. J. M. Senior, Optical Fiber Communications, 3rd ed. (2009): the chapters on the semiconductor laser and the LED. G. P. Agrawal, Fiber-Optic Communication Systems: optical transmitters, and coherent and multilevel modulation. L. A. Coldren, S. W. Corzine and M. L. Mašanović, Diode Lasers and Photonic Integrated Circuits: dynamic effects and linewidth. C. H. Henry, IEEE J. Quantum Electron. 18, 259 (1982). C. E. Shannon, Bell Syst. Tech. J. 27, 379 (1948).',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

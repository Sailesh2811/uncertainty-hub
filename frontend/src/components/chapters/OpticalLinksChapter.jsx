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
import OlCarrier from './figures/OlCarrier.jsx'
import OlWindow from './figures/OlWindow.jsx'
import OlGrid from './figures/OlGrid.jsx'
import OlDecibel from './figures/OlDecibel.jsx'
import OlBudget from './figures/OlBudget.jsx'
import OlRise from './figures/OlRise.jsx'
import OlFreeSpace from './figures/OlFreeSpace.jsx'
import OlQuantum from './figures/OlQuantum.jsx'
import './chapters.css'

/**
 * Optical Links, lesson 1 of the Optical Communication elective (AICTE:
 * "Free space and fibre communication: O, C and L bands, the ITU grid";
 * "EM theory: ... beam divergence").
 *
 * Follows Keiser, Optical Fiber Communications 5e (the overview, attenuation
 * and link design chapters), Senior, Optical Fiber Communications 3e, and the
 * ITU-T recommendations G.652 (fibre), G.694.1 (the DWDM grid) and G.Sup39
 * (the band names).
 *
 * Decibels, photodiodes and noise are taught in classical_sensing_and_noise;
 * the Gaussian beam and its Rayleigh range in optical_bench; fibre loss and
 * the repeaterless bound for quantum signals in quantum_channel_capacity and
 * qkd_in_practice. This chapter recaps each and builds a link from them.
 *
 *  - 01 why light: bandwidth from a 193 THz carrier, and the parts of a link.
 *  - 02 the loss window of silica and the bands O to U.
 *  - 03 the ITU DWDM grid.
 *  - 04 decibels and dBm.
 *  - 05 the power budget of an 80 km span.
 *  - 06 the rise-time budget: how fast the span can switch.
 *  - 07 free-space links: divergence, geometric loss, air, satellites.
 *  - 08 quantum signals on the same fibre, and why they cannot be amplified.
 *  - 09 the chapter on one page.
 *
 * Every number comes from lib/comm/links.js; the chapter test pins them.
 */

const FIGURES = ['carrier', 'window', 'grid', 'decibel', 'budget', 'rise', 'freespace', 'quantum']

const RECORD = [
  { k: 'Assumes', v: <>Decibels and photodiodes from <LessonLink id="classical_sensing_and_noise" />, the Gaussian beam from <LessonLink id="optical_bench" />, and light as a wave from <LessonLink id="wave_equation" />.</> },
  { k: 'Figures', v: '8, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Eight worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'Light carries more data than radio because its carrier frequency is far higher, so even a small fraction of it is a wide band.', rests: 'One per cent of 193.4 THz is 1.93 THz, about 80,000 times the 24 MHz one per cent of Wi-Fi gives (Fig. 1).' },
  { claim: 'Silica fibre loses least near 1550 nm. Rayleigh scattering falls as 1/λ⁴ and infrared absorption rises past 1.6 µm.', rests: 'The model gives 0.336 dB/km at 1310 nm and 0.206 dB/km at 1550 nm, with its minimum at 1549 nm (Fig. 2).' },
  { claim: 'DWDM channels sit on a frequency grid, 193.1 THz plus n times the spacing.', rests: 'Channel 0 is 1552.52 nm; 100 GHz is 0.80 nm near 1550 nm; the C band holds 44 channels at 100 GHz and 87 at 50 GHz (Fig. 3).' },
  { claim: 'Powers are written in dBm and losses in dB, so a chain of losses is a sum.', rests: '16 dB of loss leaves 0.0251 of the power; 0 dBm minus 16.5 dB is −16.5 dBm, 22.4 µW (Fig. 4).' },
  { claim: 'A span works when the received power beats the receiver sensitivity by the required margin.', rests: 'At 80 km: 18.5 dB of loss, −18.5 dBm received, 5.5 dB above −24 dBm; the longest span with a 3 dB margin is 91 km (Fig. 5).' },
  { claim: 'Power is not the only limit: dispersion spreads each pulse and caps the bit rate.', rests: 'A 0.1 nm laser over 80 km spreads by 136 ps, limiting the span to about 5.0 Gb/s; a 0.01 nm source allows about 18.2 Gb/s (Fig. 6).' },
  { claim: 'A free-space beam spreads with half-angle λ/(πw0), so its loss grows by 20 dB per tenfold distance in the far field.', rests: 'A 5 cm beam at 1550 nm loses 4.7 dB of geometry over 10 km and matches fibre near 124 km; a satellite downlink beats 1200 km of fibre by over 200 dB (Fig. 7).' },
  { claim: 'A quantum signal cannot be amplified, so fibre loss sets how far it reaches.', rests: 'At 0.2 dB/km, 1% survives 100 km and 10⁻¹⁰ survives 500 km (Fig. 8).' },
]

export default function OpticalLinksChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('optical_links', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="optical_links"
        title="Optical Links"
        lede="Almost every long-distance bit on Earth travels as light: down a glass fibre, or across open air to a satellite and back. This lesson follows a signal from transmitter to receiver. It explains why fibre links use wavelengths near 1550 nm, how channels are placed on a shared frequency grid, how engineers decide whether a link will work, and why a beam in free space behaves so differently from light in a fibre. It ends on the quantum signals that now share the same fibres."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Explain why light carries so much more data than radio.</li>
            <li>Read the loss spectrum of silica and name the O, C and L bands.</li>
            <li>Find the frequency and wavelength of any channel on the ITU grid.</li>
            <li>Convert between mW, dBm and dB, and add losses.</li>
            <li>Work out a power budget and the longest span it allows.</li>
            <li>Estimate the bit rate a span allows from a rise-time budget.</li>
            <li>Compute the spread and geometric loss of a free-space beam.</li>
            <li>Say why a quantum signal cannot be amplified on the way.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-why') && (
      <Part
        id="part-why"
        index={1}
        eyebrow="Why light"
        title="A carrier at 193 terahertz, and the three parts of a link"
        lede="Light wins because its frequency is enormous, so a small slice of it is a very wide channel, and because glass barely absorbs it."
      >
        <Split>
        <Prose>
          <p>
            A <b>communication link</b> moves information from a sender to a
            receiver. It has three parts. The <b>transmitter</b> turns bits
            into a signal. The <b>channel</b> carries the signal: a fibre, a
            copper cable or open air. The <b>receiver</b> turns what arrives
            back into bits.
          </p>
          <p>
            Most links put the information on a <b>carrier</b>, a wave at one
            frequency, by changing its strength or phase. The changes take up
            a band of frequencies around the carrier. In practice a channel can
            use only a small fraction of its carrier frequency. So a higher
            carrier allows a wider band, and a wider band carries more bits per
            second.
          </p>
          <p>
            Light at a wavelength of 1550 nm has a frequency of
            c/λ = 193.4 THz, about 80,000 times the 2.4 GHz of Wi-Fi. One per
            cent of it is 1.93 THz. That is why a single glass fibre carries
            more traffic than all the radio links of a city put together.
          </p>
          <p>
            The second reason is loss. Good fibre loses about 0.2 dB of power
            per kilometre near 1550 nm, so a signal keeps one hundredth of its
            power after 100 km (decibels are recapped in part 04). The next
            three lessons take the three parts in turn:
            {' '}<LessonLink id="transmitters_and_modulation" />,
            {' '}<LessonLink id="receivers_and_noise" /> and
            {' '}<LessonLink id="fibres_and_multiplexing" />. This lesson builds
            the link as a whole.
          </p>
        </Prose>

        <Figure
          id="carrier"
          label="Why a high carrier gives a wide band"
          caption="Each row is one carrier on a logarithmic frequency axis: the dot is the carrier and the bar runs up to one per cent of it, a bandwidth a channel could use. Choose Wi-Fi: 24 MHz. Choose the microwave link: 0.8 GHz. Choose light: 1.93 THz, five decades further along the axis."
        >
          <OlCarrier />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Bandwidth from a carrier"
          question="Compare one per cent of a 1550 nm optical carrier with one per cent of a 2.4 GHz Wi-Fi carrier."
          steps={[
            { do: 'f = c/λ = 299,792,458 / (1550 × 10⁻⁹) = 193.4 THz.', why: 'The frequency of the light.' },
            { do: 'One per cent of 193.4 THz is 1.934 THz.', why: 'The band a channel could use.' },
            { do: 'One per cent of 2.4 GHz is 24 MHz.', why: 'The same fraction of Wi-Fi.' },
            { do: '1.934 × 10¹² / 2.4 × 10⁷ = 80,589.', why: 'The ratio of the two bands.' },
          ]}
          answer={<p>About 80,000 times more band. That ratio, not any speed advantage, is why long links are optical.</p>}
        />

        <Rail>
          <Takeaway>
            A link is transmitter, channel and receiver. Light wins because its
            193 THz carrier makes even a small fraction a terahertz-wide band,
            and because glass loses only about 0.2 dB/km.
          </Takeaway>

          <Trap
            claim="Fibre is used because light travels faster than radio."
            truth="In glass light is slower than radio in air: it travels at c divided by the glass's index, about 1.47, so roughly 5 µs per kilometre. Fibre wins on bandwidth and low loss, not on speed."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A microwave link uses an 80 GHz carrier. How wide is one per cent of it, and how many times narrower is that than one per cent of 193.4 THz?"
          answer="One per cent of 80 GHz is 0.8 GHz. One per cent of 193.4 THz is 1934 GHz, about 2,400 times wider."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-window') && (
      <Part
        id="part-window"
        index={2}
        eyebrow="The loss window"
        title="Why 1310 and 1550 nm, and the names of the bands"
        lede="Glass loses light in two ways that pull in opposite directions, and the best wavelength sits between them."
      >
        <Split>
        <Prose>
          <p>
            The <b>attenuation</b> of a fibre, written α, is the power it
            loses per kilometre, in decibels. It depends strongly on the
            wavelength λ. Three effects set it.
          </p>
          <p>
            <b>Rayleigh scattering</b> comes from tiny density fluctuations
            frozen into the glass when it cooled. They scatter light out of the
            core, much more at short wavelengths: the loss goes as 1/λ⁴. Going
            from 850 to 1550 nm cuts it by a factor of (1550/850)⁴ = 11.
          </p>
          <p>
            <b>Infrared absorption</b> comes from the vibrations of the
            silicon-oxygen bonds. It is negligible at 1300 nm but rises
            steeply past about 1600 nm. A third, smaller term covers the
            imperfections of real fibre. In older fibre, traces of water add a
            <b> water peak</b> near 1383 nm, from the vibration of OH bonds.
          </p>
          <MathText value="\alpha(\lambda) \;\approx\; \frac{A}{\lambda^{4}} \;+\; B\,e^{-\beta/\lambda} \;+\; \alpha_0" display />
          <p>
            Rayleigh scattering falls with λ and infrared absorption rises, so
            the total has a minimum between them, near 1550 nm. The chapter&apos;s
            model, with coefficients chosen to match typical standard fibre,
            gives 0.336 dB/km at 1310 nm and 0.206 dB/km at 1550 nm, with its
            lowest point at 1549 nm.
          </p>
          <p>
            The spectrum is divided into named <b>bands</b>: O (original,
            1260 to 1360 nm), E (extended, to 1460), S (short, to 1530), C
            (conventional, 1530 to 1565), L (long, to 1625) and U (ultralong,
            to 1675). Long links use the C band, where loss is least and where
            the erbium-doped fibre amplifier works. The O band is used where
            standard fibre has almost no dispersion, near 1310 nm; that is
            taught in <LessonLink id="fibres_and_multiplexing" />. Short links
            inside buildings use 850 nm, where cheap sources exist and a few
            hundred metres of extra loss do not matter.
          </p>
        </Prose>

        <Figure
          id="window"
          label="The loss spectrum of silica fibre"
          caption="Loss in dB/km against wavelength. The dashed curve is Rayleigh scattering, the dotted curve infrared absorption, and the accent curve the total from the chapter's model; the strips along the top are the bands, with C highlighted. Drag λ to 1310 nm: 0.336 dB/km. To 1550 nm: 0.206, the lowest. Choose Older fibre: a water peak rises at 1383 nm to 1.276 dB/km."
        >
          <OlWindow />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="1310 against 1550 over 50 km"
          question="Using the model, how much more does 50 km of fibre lose at 1310 nm than at 1550 nm, and by what factor does the received power differ?"
          steps={[
            { do: 'At 1310 nm: 0.336 × 50 = 16.8 dB.', why: 'Loss per km times length.' },
            { do: 'At 1550 nm: 0.206 × 50 = 10.3 dB.', why: 'The same span in the C band.' },
            { do: 'The difference is 6.5 dB.', why: 'Losses in dB subtract directly.' },
            { do: '10 raised to 6.5/10 = 0.65 is 4.4.', why: 'A dB difference converts to a power ratio.' },
          ]}
          answer={<p>The 1550 nm signal arrives about 4.4 times stronger. Over long spans that difference decides how often a signal must be amplified.</p>}
        />

        <Rail>
          <Takeaway>
            Rayleigh scattering (1/λ⁴) and infrared absorption pull in
            opposite directions, so silica loses least near 1550 nm, about
            0.2 dB/km. The C band, 1530 to 1565 nm, carries long-haul traffic.
          </Takeaway>

          <Trap
            claim="Better manufacturing will remove the Rayleigh loss."
            truth="Rayleigh scattering comes from density fluctuations that every glass freezes in as it cools. Manufacturing removed the water peak and most impurities, but the 1/λ⁴ floor is set by the physics of glass."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Why did older fibre links avoid wavelengths near 1383 nm, and why can newer ones use them?"
          answer="Older fibre held traces of water, whose OH bonds absorb near 1383 nm: in the model the loss there rises to 1.276 dB/km. Low-water-peak fibre removes the water, and the loss at 1383 nm falls to 0.276 dB/km, so the E band became usable."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-grid') && (
      <Part
        id="part-grid"
        index={3}
        eyebrow="The ITU grid"
        title="Many channels in one fibre, on a shared frequency grid"
        lede="Lasers of slightly different colours can share one fibre without disturbing each other, if everyone agrees where each colour sits."
      >
        <Split>
        <Prose>
          <p>
            <b>Wavelength division multiplexing</b> (WDM) sends several
            channels down one fibre, each on its own wavelength. Light at
            different frequencies passes through glass without mixing, so the
            channels can be separated again at the far end by filters. Dense
            WDM (DWDM) packs the channels close together.
          </p>
          <p>
            For equipment from different makers to work together, the channels
            must sit at agreed places. The International Telecommunication
            Union fixes them on a <b>grid</b> defined in frequency, in the
            recommendation ITU-T G.694.1. Channel n sits at
          </p>
          <MathText value="f_n \;=\; 193.1\ \mathrm{THz} \;+\; n\,\Delta f" display />
          <p>
            where the spacing Δf is 100, 50 or 12.5 GHz. The grid is defined
            in frequency rather than wavelength because a frequency does not
            change as light moves between media, while a wavelength does.
            Channel 0, 193.1 THz, is 1552.52 nm in vacuum.
          </p>
          <p>
            Near 1550 nm a spacing in frequency becomes a spacing in wavelength
            of Δλ = λ²Δf/c. For 100 GHz that is 0.80 nm. The C band spans
            4.38 THz, so it holds 44 channels at 100 GHz, 87 at 50 GHz and 351
            at 12.5 GHz. The finest spacing is used by the flexible grid, in
            which a channel takes as many 12.5 GHz slots as its signal needs.
          </p>
        </Prose>

        <Figure
          id="grid"
          label="The DWDM grid across the C band"
          caption="One tick per grid channel across the C band, with long wavelengths on the left so that n rises to the right; the black tick is channel 0 at 193.1 THz. Choose 100 GHz: 44 channels about 0.80 nm apart. Choose 50 GHz: 87. Choose 12.5 GHz: 351, so close the ticks merge. Drag n to read any channel's frequency and wavelength."
        >
          <OlGrid />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Channel 10 on the 100 GHz grid"
          question="Find the frequency and wavelength of channel 10 on the 100 GHz grid, and say which band it is in."
          steps={[
            { do: 'f = 193.1 + 10 × 0.1 = 194.1 THz.', why: 'f = 193.1 THz + n Δf.' },
            { do: 'λ = c/f = 299,792,458 / 194.1 × 10¹² = 1544.53 nm.', why: 'Convert to wavelength in vacuum.' },
            { do: '1544.53 nm lies between 1530 and 1565 nm.', why: 'The C band limits.' },
          ]}
          answer={<p>194.1 THz, 1544.53 nm, in the C band. Higher channel numbers mean higher frequencies and shorter wavelengths.</p>}
        />

        <Rail>
          <Takeaway>
            DWDM channels sit at 193.1 THz + nΔf, with Δf of 100, 50 or
            12.5 GHz. Near 1550 nm, 100 GHz is 0.80 nm, and the C band holds
            44 such channels.
          </Takeaway>

          <RealWorld title="Filling the band">
            A long-haul fibre carries tens of channels at once, each at a high
            bit rate, across the C band and often the L band too. Upgrading a
            link usually means adding channels or faster channels to the same
            glass, not laying new fibre.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="What is the wavelength spacing near 1550 nm on the 50 GHz grid?"
          answer="Δλ = λ²Δf/c = (1550 nm)² × 50 GHz / c = 0.40 nm, half the 0.80 nm of the 100 GHz grid."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-decibels') && (
      <Part
        id="part-decibels"
        index={4}
        eyebrow="Decibels and dBm"
        title="Losses add, powers multiply"
        lede="A link multiplies its power by many small factors. In decibels those factors become a sum."
      >
        <Split>
        <Prose>
          <p>
            A <b>decibel</b> (dB) measures a ratio of powers on a logarithmic
            scale: a loss of L dB leaves a fraction 10<sup>−L/10</sup> of the
            power. The scale was introduced in
            {' '}<LessonLink id="classical_sensing_and_noise" />; here it is
            used for whole links.
          </p>
          <p>
            A <b>dBm</b> is a power, not a ratio. It compares the power with
            one milliwatt:
          </p>
          <MathText value="P_{\mathrm{dBm}} \;=\; 10\,\log_{10}\frac{P}{1\ \mathrm{mW}}" display />
          <p>
            So 1 mW is 0 dBm, 2 mW is 3.01 dBm, 0.1 mW is −10 dBm and
            1 µW is −30 dBm. Every factor of ten in power is 10 dB, and every
            factor of two is about 3 dB.
          </p>
          <p>
            The point of the notation is that a chain of losses becomes a sum.
            A signal leaving a transmitter at P dBm and passing losses of
            L<sub>1</sub>, L<sub>2</sub> and L<sub>3</sub> dB arrives at
            P − L<sub>1</sub> − L<sub>2</sub> − L<sub>3</sub> dBm. A gain, from
            an amplifier, is added. No multiplication is needed until the very
            end, when you want the answer in milliwatts.
          </p>
        </Prose>

        <Figure
          id="decibel"
          label="Decibels as equal steps"
          caption="1 mW goes into a loss of L dB. The bar shows the power that comes out on a logarithmic scale, so each 10 dB is one equal step and a longer bar means a weaker signal. Set 16 dB, the loss of 80 km of fibre: 0.0251 mW is left. Set 20 dB: 0.01 mW, one hundredth. Set 30 dB: 1 µW."
        >
          <OlDecibel />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A signal through a connector and 80 km"
          question="A transmitter launches 0 dBm. The signal passes a 0.5 dB connector and 80 km of fibre at 0.2 dB/km. What power arrives, in dBm and in µW?"
          steps={[
            { do: 'Fibre loss = 0.2 × 80 = 16 dB.', why: 'α times length.' },
            { do: 'Total = 0.5 + 16 = 16.5 dB.', why: 'Losses in dB add.' },
            { do: 'Received = 0 − 16.5 = −16.5 dBm.', why: 'Subtract the loss from the launched power.' },
            { do: '10 raised to −16.5/10 = −1.65 is 0.0224, so 0.0224 mW = 22.4 µW.', why: 'Convert dBm back to power.' },
          ]}
          answer={<p>−16.5 dBm, or 22.4 µW. About 2.2% of the launched milliwatt arrives.</p>}
        />

        <Rail>
          <Takeaway>
            dBm is power relative to 1 mW; dB is a ratio. Subtract losses in dB
            from a power in dBm. 10 dB is a factor of ten, 3 dB a factor of
            two.
          </Takeaway>

          <Trap
            claim="Two 0 dBm signals combined give 0 dBm, because 0 + 0 = 0."
            truth="dBm values are logarithms of powers and must not be added. Two 1 mW signals make 2 mW, which is 3.01 dBm. Only losses and gains in dB add to a power in dBm."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="What fraction of the power survives a 20 dB loss, and what is 1 mW after it?"
          answer="10 raised to −20/10 = −2 is 0.01, one hundredth. 1 mW becomes 0.01 mW, which is −20 dBm."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-budget') && (
      <Part
        id="part-budget"
        index={5}
        eyebrow="The power budget"
        title="Will enough light arrive?"
        lede="A power budget adds up every loss between transmitter and receiver and compares what is left with what the receiver needs."
      >
        <Split>
        <Prose>
          <p>
            A receiver needs a minimum power to read bits with an acceptably
            low error rate. That minimum is its <b>sensitivity</b>, quoted in
            dBm for a stated bit error rate. A PIN photodiode receiver at
            10 Gb/s might need about −18 dBm; an avalanche photodiode (APD),
            which amplifies its own photocurrent, about −24 dBm. These are
            typical values, not one product&apos;s; receivers are taught in
            {' '}<LessonLink id="receivers_and_noise" />.
          </p>
          <p>
            The <b>power budget</b> lists every loss. Fibre comes on reels of
            a few kilometres that are joined by fusion <b>splices</b>, each
            losing about 0.1 dB. Each end has a <b>connector</b>, about
            0.5 dB. Then:
          </p>
          <MathText value="P_{\mathrm{rx}} \;=\; P_{\mathrm{tx}} - \alpha L - n_{c}\,\ell_{c} - n_{s}\,\ell_{s}" display />
          <p>
            The <b>margin</b> is P<sub>rx</sub> minus the sensitivity. A
            link is designed with a required margin, often about 3 dB, to
            cover ageing components, repair splices added over the years, and
            temperature. A link <b>closes</b> when the margin is at least the
            required margin.
          </p>
          <p>
            The worked 80 km link below arrives with 5.5 dB of margin, 2.5 dB
            more than required. Lengthen it and the margin shrinks by about
            0.22 dB per km (0.2 dB of fibre plus a splice every 5 km). The
            longest span that still keeps 3 dB is 91 km. Past that, the signal
            must be amplified or regenerated.
          </p>
        </Prose>

        <Figure
          id="budget"
          label="The power budget drawn along the span"
          caption="The accent line is the power along the fibre: a 0.5 dB step at each connector, a steady fall of 0.2 dB/km, and a 0.1 dB step at each splice every 5 km. The black line is the receiver sensitivity, −24 dBm, and the dashed line 3 dB above it is where the link must arrive. At 80 km the dot lands at −18.5 dBm, 5.5 dB above the sensitivity. Drag to 100 km: −22.9 dBm, only 1.1 dB above it, inside the margin."
        >
          <OlBudget />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The 80 km budget"
          question="0 dBm in; 80 km of fibre at 0.2 dB/km on 5 km reels with 0.1 dB splices; two 0.5 dB connectors; an APD receiver at −24 dBm; a required margin of 3 dB. Does the link close?"
          steps={[
            { do: 'Fibre: 0.2 × 80 = 16 dB.', why: 'α L.' },
            { do: '16 reels need 15 splices: 15 × 0.1 = 1.5 dB.', why: 'One splice between each pair of reels.' },
            { do: 'Connectors: 2 × 0.5 = 1 dB. Total 18.5 dB.', why: 'Add every loss in dB.' },
            { do: 'Received: 0 − 18.5 = −18.5 dBm, which is 14.1 µW.', why: 'Launched power minus total loss.' },
            { do: 'Margin: −18.5 − (−24) = 5.5 dB, above the 3 dB required.', why: 'Compare with the sensitivity.' },
          ]}
          answer={<p>It closes, with 2.5 dB to spare. The longest span with the same parts is 91 km.</p>}
        />

        <Rail>
          <Takeaway>
            Received power = launched power − every loss in dB. The margin is
            the received power minus the sensitivity, and the link closes when
            it is at least the required margin.
          </Takeaway>

          <Trap
            claim="Any positive margin means the link works."
            truth="At 100 km this link still has 1.1 dB of margin, but the design asks for 3 dB to absorb ageing and repairs. A link built to 1.1 dB would fail after its first repair splice or a cold winter."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Swap the APD for a PIN receiver with a sensitivity of −18 dBm. Does the 80 km link still close?"
          answer="No. The received power is still −18.5 dBm, so the margin is −18.5 − (−18) = −0.5 dB: the signal is below the sensitivity. With the PIN receiver the longest span is 64 km."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-rise') && (
      <Part
        id="part-rise"
        index={6}
        eyebrow="The rise-time budget"
        title="Will the bits stay apart?"
        lede="Enough light can arrive and still be unreadable, if each pulse has spread into its neighbours."
      >
        <Split>
        <Prose>
          <p>
            A digital signal is a stream of pulses, one per bit. Every part of
            the link slows the edges of those pulses. The <b>rise time</b> is
            how long an edge takes to go from 10% to 90% of its final value.
          </p>
          <p>
            The transmitter and the receiver each have a rise time. The fibre
            adds its own spread through <b>chromatic dispersion</b>: different
            wavelengths travel at slightly different speeds, so a pulse with a
            spectral width Δλ spreads by
          </p>
          <MathText value="\Delta t \;=\; |D|\,L\,\Delta\lambda" display />
          <p>
            where D is the dispersion of the fibre, about 17 ps per nm per km
            for standard fibre at 1550 nm. Dispersion is explained in
            {' '}<LessonLink id="fibres_and_multiplexing" />. The rise times
            combine as a root sum of squares,
            t<sub>sys</sub> = √(t<sub>tx</sub>² + t<sub>rx</sub>² + Δt²).
          </p>
          <p>
            A non-return-to-zero signal, in which each bit holds its level for
            the whole bit period, works when t<sub>sys</sub> is below about 0.7
            of a bit period. So the highest bit rate is about
            0.7/t<sub>sys</sub>. This is a rough rule, used to see early in a
            design whether dispersion will matter.
          </p>
        </Prose>

        <Figure
          id="rise"
          label="The rise-time budget"
          caption="Bars in picoseconds: the transmitter (20 ps), the receiver (30 ps), the dispersion spread |D|LΔλ with D = 17 ps/(nm km), and the system rise time, their root sum of squares. With a directly modulated laser 0.1 nm wide, 80 km spreads each pulse by 136 ps and the span allows about 5.0 Gb/s. Choose an external modulator 0.01 nm wide: 13.6 ps of spread and about 18.2 Gb/s."
        >
          <OlRise />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The 80 km span at two linewidths"
          question="Transmitter 20 ps, receiver 30 ps, D = 17 ps/(nm km), 80 km. Find the highest bit rate for a 0.1 nm source and for a 0.01 nm source."
          steps={[
            { do: 'Δt = 17 × 80 × 0.1 = 136 ps.', why: 'The dispersion spread for 0.1 nm.' },
            { do: 'System rise time = √(20² + 30² + 136²) = 140.7 ps.', why: 'Root sum of squares.' },
            { do: 'B ≈ 0.7 / 140.7 ps = 5.0 Gb/s.', why: 'The non-return-to-zero rule.' },
            { do: 'With 0.01 nm: Δt = 13.6 ps, system rise time 38.5 ps, B ≈ 18.2 Gb/s.', why: 'The same steps.' },
          ]}
          answer={<p>About 5.0 Gb/s with the wide source and 18.2 Gb/s with the narrow one. The power budget closes either way; dispersion is what separates them.</p>}
        />

        <Rail>
          <Takeaway>
            t<sub>sys</sub> = √(t<sub>tx</sub>² + t<sub>rx</sub>² + (DLΔλ)²),
            and a non-return-to-zero link runs up to about 0.7/t<sub>sys</sub>.{' '}
            A narrow source keeps dispersion small.
          </Takeaway>

          <Trap
            claim="A link that closes its power budget runs at any bit rate."
            truth="The 80 km span closes its power budget with 5.5 dB to spare, yet with a 0.1 nm source it cannot carry 10 Gb/s: the pulses spread by 136 ps, more than a 100 ps bit."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Halve the span to 40 km with the 0.1 nm source. What is the highest bit rate now?"
          answer="Δt = 17 × 40 × 0.1 = 68 ps, so the system rise time is √(400 + 900 + 4624) = 77.0 ps and the rate is about 0.7/77.0 ps = 9.1 Gb/s."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-free-space') && (
      <Part
        id="part-free-space"
        index={7}
        eyebrow="Free-space links"
        title="A beam with no fibre to guide it"
        lede="In open air a beam spreads as it travels, and the receiver catches only the part that lands on it."
      >
        <Split>
        <Prose>
          <p>
            A laser beam has a narrowest point, its <b>waist</b> of radius
            w<sub>0</sub>. Away from the waist it spreads. Within the
            <b> Rayleigh range</b> z<sub>R</sub> = πw<sub>0</sub>²/λ it stays
            nearly the same size; far beyond it the beam spreads at a fixed
            half-angle, its <b>divergence</b>:
          </p>
          <MathText value="\theta \;=\; \frac{\lambda}{\pi w_0}, \qquad w(L) \;=\; w_0\sqrt{1 + \left(L/z_R\right)^{2}}" display />
          <p>
            These are the Gaussian beam formulas from
            {' '}<LessonLink id="optical_bench" />, where they governed a
            beam across a lab table. Here the table is kilometres long. A
            5 cm waist at 1550 nm has θ = 9.87 µrad and z<sub>R</sub> = 5.07 km.
          </p>
          <p>
            A receiving telescope of radius r catches the fraction
            1 − e<sup>−2r²/w²</sup> of the beam. Far from the waist, w grows in
            proportion to L, so the caught fraction falls as 1/L². That is a
            loss of 20 dB for every tenfold increase in distance. Fibre loss
            grows in proportion to L instead. So fibre wins at short range and
            free space wins at long range, if the path is clear.
          </p>
          <p>
            The atmosphere adds its own loss, from scattering and absorption,
            often a fraction of a dB per km in clear air and far more in fog or
            cloud. <b>Turbulence</b>, small changes in the air&apos;s refractive
            index, makes the beam wander and flicker. And the beam must be
            aimed: missing the receiver by one divergence angle θ costs about
            8.7 dB, and by θ/2 about 2.2 dB.
          </p>
        </Prose>

        <Figure
          id="freespace"
          label="Free space against fibre"
          caption="Loss against distance on a logarithmic distance axis, with no air loss. The accent curve is a 1550 nm free-space link with a 5 cm beam waist and a 5 cm receiver radius; the black curve is fibre at 0.2 dB/km. Close in, the free-space loss is a few dB because the beam is wider than the receiver. Far out it rises 20 dB per tenfold distance while fibre rises much faster, and they cross near 124 km. Drag the range to 10 km: the beam radius there is 11.1 cm and the loss 4.7 dB."
        >
          <OlFreeSpace />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A ground link and a satellite downlink"
          question="(a) The ground link of Fig. 7 at 10 km, with 0.2 dB/km of air. (b) An illustrative satellite downlink: 850 nm, a 13 cm beam waist, 1200 km to a ground telescope of 0.6 m radius, with 3 dB of air loss in the last 10 km."
          steps={[
            { do: '(a) w(10 km) = 0.05 × √(1 + (10/5.07)²) = 11.1 cm; caught 1 − exp(−2 × 0.05²/0.111²) = 0.335, so 4.7 dB.', why: 'Beam radius, then the caught fraction.' },
            { do: '(a) Add 2 dB of air: 6.7 dB, against 2 dB for 10 km of fibre.', why: 'Fibre wins at this range.' },
            { do: '(b) θ = 850 nm / (π × 0.13 m) = 2.08 µrad, so w(1200 km) = 2.50 m.', why: 'Far beyond the Rayleigh range of 62 km.' },
            { do: '(b) Caught: 1 − exp(−2 × 0.6²/2.50²) = 0.109, so 9.6 dB; with air, 12.6 dB.', why: 'Against 0.2 × 1200 = 240 dB for fibre.' },
          ]}
          answer={<p>The ground link loses more than fibre, but the satellite link loses over 200 dB less than fibre of the same length. These are diffraction-limited numbers; real downlinks lose more, because pointing jitter and turbulence spread the beam further.</p>}
        />

        <Rail>
          <Takeaway>
            A beam spreads with θ = λ/(πw<sub>0</sub>). In the far field its
            geometric loss rises 20 dB per tenfold distance, so free space
            beats fibre at long range, where fibre loss in dB grows with L.
          </Takeaway>

          <RealWorld title="Satellites">
            The Chinese satellite Micius, launched in 2016, sent entangled and
            single photons to ground stations over a thousand kilometres
            apart. The figures in the worked example are illustrative, on the
            scale of that mission, not its measured values.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="At 10 km, would a 10 cm beam waist beat the 5 cm one? (The Rayleigh range of a 10 cm waist at 1550 nm is 20.3 km.)"
          answer="No. At 10 km the 10 cm beam is still inside its Rayleigh range, so it stays about 11.2 cm in radius and loses 4.8 dB, slightly worse than the 5 cm beam's 4.7 dB. A wider waist only helps when the receiver is in its far field."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-quantum') && (
      <Part
        id="part-quantum"
        index={8}
        eyebrow="Quantum signals"
        title="The same fibre, without amplifiers"
        lede="Quantum signals use the wavelengths, fibres and grids of this lesson, with one rule that changes everything."
      >
        <Split>
        <Prose>
          <p>
            Quantum key distribution and quantum networks send single photons
            or very weak pulses through the same telecom fibre, usually in the
            O or C band. They are placed on grid channels, sometimes beside
            classical traffic in the same fibre. That brings a new problem:
            strong classical channels scatter a little light into the quantum
            channel, through Raman scattering in the glass, and that light
            looks like noise.
          </p>
          <p>
            A classical link restores its signal with an <b>optical
            amplifier</b> every 80 km or so, typically an erbium-doped fibre
            amplifier working in the C band. The amplifier makes more photons
            in the same state as the ones that arrive.
          </p>
          <p>
            A quantum signal cannot be treated that way. Making a faithful
            copy of an unknown quantum state is impossible, the no-cloning
            theorem met in <LessonLink id="quantum_key_distribution" />. An
            amplifier would add noise that destroys the quantum information.
            So a quantum signal simply fades: at 0.2 dB/km, 1% survives
            100 km and 10<sup>−10</sup> survives 500 km. The limits this sets
            are worked out in <LessonLink id="qkd_in_practice" />.
          </p>
          <p>
            The ways round it are the subject of later lessons:
            {' '}<LessonLink id="quantum_repeaters" />, which divide the
            distance using entanglement and stored states, the
            {' '}<LessonLink id="quantum_networking" /> that connects them,
            and satellites, whose loss grows as distance squared rather than
            exponentially. The Quantum Communication course (QTM 11) ends with
            {' '}<LessonLink id="quantum_links" />, which works out those
            links in fibre, in free space and from orbit.
          </p>
        </Prose>

        <Figure
          id="quantum"
          label="Amplified and unamplified signals along 500 km"
          caption="Power relative to the launch, in dB, along fibre at 0.2 dB/km. The grey line is a classical signal restored by an amplifier every 80 km, so it saws between 0 and −16 dB. The accent line is a quantum signal with no amplifier: a straight fall. Drag to 100 km: 20 dB, so 1% is left. Drag to 500 km: 100 dB, so 10⁻¹⁰ is left."
        >
          <OlQuantum />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Photons through 500 km"
          question="A quantum source sends 10⁹ photons per second into 500 km of fibre at 0.2 dB/km, with no amplifiers and a perfect detector. How many arrive per second?"
          steps={[
            { do: 'Loss = 0.2 × 500 = 100 dB.', why: 'α L.' },
            { do: 'Fraction = 10 raised to −100/10 = −10, which is 10⁻¹⁰.', why: 'Convert dB to a fraction.' },
            { do: '10⁹ × 10⁻¹⁰ = 0.1 per second.', why: 'Photons sent times the fraction.' },
          ]}
          answer={<p>One photon every ten seconds. A classical link with amplifiers carries the same distance easily; a quantum link needs repeaters or a satellite.</p>}
        />

        <Rail>
          <Takeaway>
            Quantum signals share telecom fibre and the ITU grid, but cannot
            be amplified, because an unknown quantum state cannot be copied.
            Their reach is set directly by α L.
          </Takeaway>

          <Trap
            claim="A quiet enough amplifier would let a quantum signal go further."
            truth="No amplifier can copy an unknown quantum state faithfully, however quiet it is. That is a theorem, not an engineering limit, and it is why quantum repeaters work so differently from classical amplifiers."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="What fraction of a quantum signal survives 200 km of fibre at 0.2 dB/km?"
          answer="200 × 0.2 = 40 dB, so 10⁻⁴: one photon in ten thousand."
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
            An optical link works in the C band near 1550 nm, on channels of
            the ITU grid, when its power budget and its rise-time budget both
            close. Free space trades fibre&apos;s steady loss for geometry, and
            quantum signals must do without amplifiers.
          </Takeaway>

          <SelfCheck
            question="A designer wants an unamplified 120 km span at 1550 nm with the parts of part 05. What are two ways to make it close?"
            answer="At 120 km the losses are 24 dB of fibre, 2.3 dB of splices and 1 dB of connectors, 27.3 dB in all, so −27.3 dBm arrives, 3.3 dB below the −24 dBm sensitivity and 6.3 dB short of the 3 dB margin. Two ways: raise the launch power by at least 6.3 dB, or use a receiver with a sensitivity of −30.3 dBm or better. Lower-loss fibre or longer reels with fewer splices would also help."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below has three benches: a fibre budget bench to build a span and find how long it can be, a grid bench to place channels on the ITU grid, and a free-space bench to aim a beam across the air. Next in the course is <LessonLink id="transmitters_and_modulation" />, where the light that enters the link is made.</>}
        settled={[
          'Explain why optical carriers give wide bands.',
          'Read the silica loss window and name the bands.',
          'Place a channel on the ITU DWDM grid.',
          'Work in mW, dBm and dB.',
          'Close a power budget and find the longest span.',
          'Estimate the bit rate from a rise-time budget.',
          'Compute the spread and geometric loss of a free-space beam.',
          'Explain why quantum signals cannot be amplified.',
        ]}
        deferred={[
          {
            k: 'Inside the fibre',
            v: <>Why fibre guides light, single and multimode fibre, and dispersion in detail are in <LessonLink id="fibres_and_multiplexing" />.</>,
          },
          {
            k: 'Amplifiers',
            v: 'How an erbium-doped fibre amplifier works, and the noise it adds to classical signals, belong to a fuller treatment of optical networks than this elective gives.',
          },
          {
            k: 'Further reading',
            v: 'G. Keiser, Optical Fiber Communications, 5th ed.: the chapters on attenuation, WDM concepts and point-to-point links. J. M. Senior, Optical Fiber Communications, 3rd ed.: the chapters on transmission characteristics and system design. ITU-T Recommendations G.652 (single-mode fibre), G.694.1 (the DWDM frequency grid) and Supplement 39 (the band names). The NPTEL courses noc21_ee42 and noc20_ee79.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

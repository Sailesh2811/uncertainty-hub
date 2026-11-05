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
import QlRates from './figures/QlRates.jsx'
import QlTwinField from './figures/QlTwinField.jsx'
import QlBeam from './figures/QlBeam.jsx'
import QlBackground from './figures/QlBackground.jsx'
import QlPass from './figures/QlPass.jsx'
import QlUplink from './figures/QlUplink.jsx'
import './chapters.css'

/**
 * Fibre, Free Space and Satellite Links, the last lesson of QTM 11
 * Introduction to Quantum Communication (AICTE: "Hardware: free space,
 * satellite and fibre based communication"; "Quantum networks and the
 * quantum internet").
 *
 *  - 01 three media, one question: what fraction arrives.
 *  - 02 fibre: decoy BB84 against the PLOB and TGW bounds.
 *  - 03 twin-field QKD: √η from a station in the middle.
 *  - 04 free space: a Gaussian beam and a telescope; loss as distance squared.
 *  - 05 turbulence: the Fried parameter and the extra spread.
 *  - 06 background light: day, night, and three kinds of filter.
 *  - 07 satellites: slant range, air mass and the downlink budget.
 *  - 08 Micius, and why the uplink loses more.
 *  - 09 from links to networks.
 *  - 10 the chapter on one page.
 *
 * Builds on qkd_in_practice (decoy rate), quantum_repeaters and
 * quantum_networking (PLOB, the stages), and the free-space beam of
 * optical_links. Every number comes from lib/qcomm/links.js; the chapter
 * test pins them. Mission and record figures are quoted from the papers
 * named in Further reading.
 */

const FIGURES = ['rates', 'twinfield', 'beam', 'background', 'pass', 'uplink']

const RECORD = [
  { k: 'Assumes', v: <>Decoy BB84 and its key rate from <LessonLink id="qkd_in_practice" />, entanglement swapping from <LessonLink id="quantum_repeaters" />, and fibre loss and the repeaterless bound from <LessonLink id="quantum_networking" />. The Gaussian beam is recalled here.</> },
  { k: 'Figures', v: '6, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Five worked examples, a self check in most parts' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'Fibre loses a fixed fraction per kilometre, so transmittance falls exponentially with distance.', rests: '0.2 dB/km: 10⁻⁴ at 200 km, 10⁻²⁴ at 1200 km, one photon every 3.17 million years from a 10 GHz source.' },
  { claim: 'No point to point protocol beats −log2(1 − η) secret bits per pulse.', rests: 'PLOB 1.44 × 10⁻⁴ at 200 km; decoy BB84 reaches 1.02 × 10⁻⁵, 7.07% of it, and stops at 338 km (Fig. 1).' },
  { claim: 'Twin-field QKD scales as √η because each photon crosses only half the link.', rests: 'Model: beats PLOB beyond 235 km, 4.43 times the bound at 300 km, reach 676 km, twice decoy BB84 (Figs. 1 and 2).' },
  { claim: 'In free space the loss grows as distance squared, not exponentially.', rests: 'A 5 cm beam at 1550 nm: 0.94 dB at 10 km, 20.1 dB at 144 km in still air.' },
  { claim: 'Turbulence adds a spread 2λ/(π r0), and r0 grows as λ to the 6/5.', rests: 'At 144 km: 27.0 dB with r0 = 5 cm, 34.2 dB with 2 cm (Fig. 3). r0 = 10 cm at 500 nm is 18.9 cm at 850 nm.' },
  { claim: 'Sky light sets the QBER of a free-space link, and filtering in angle, wavelength and time is the defence.', rests: 'Day, 850 nm, wide: 49.9%. Narrow filtering is 1500 times darker: 16.9% at 850 nm, 4.95% at 1550 nm (Fig. 4).' },
  { claim: 'A satellite link loses tens of dB where fibre of the same length loses hundreds.', rests: 'Downlink 18.4 dB at 20° elevation, 1193 km; fibre over 1193 km: 239 dB (Fig. 5).' },
  { claim: 'The uplink loses more: a smaller telescope in orbit and turbulence at the start of the path.', rests: '12.0 dB from the telescope; turbulence 1.2 dB at zenith, 5.7 dB at 10° (Fig. 6).' },
  { claim: 'Today\'s long networks join links through trusted nodes; end to end entanglement networks need memories.', rests: 'Trusted-node backbones and a satellite relay; the six stages of a quantum internet in Quantum Networking.' },
]

export default function QuantumLinksChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('quantum_links', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="quantum_links"
        title="Fibre, Free Space and Satellite Links"
        lede="A quantum signal cannot be amplified, so every link is judged by one number: the fraction of photons that arrive. This lesson computes that fraction for fibre, for a beam through the air and for a satellite in orbit, compares it with the most any protocol could extract, and shows how twin-field QKD, careful filtering and satellites push the distance from hundreds to thousands of kilometres."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Convert fibre loss in dB/km to a transmittance and compare a key rate with the PLOB bound.</li>
            <li>Explain why twin-field QKD scales as the square root of the transmittance, and what that does to its reach.</li>
            <li>Compute the geometric loss of a free-space link from the beam radius and the telescope size.</li>
            <li>Use the Fried parameter to estimate the extra spread caused by turbulence.</li>
            <li>Estimate background photons per detection gate and the QBER they cause, and name three ways to filter them.</li>
            <li>Find the slant range to a satellite at a given elevation and budget a downlink.</li>
            <li>Explain why an uplink loses more than a downlink, and split the difference into its two causes.</li>
            <li>Say what today&apos;s long-distance quantum networks are, and what they still need.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-why') && (
      <Part
        id="part-why"
        index={1}
        eyebrow="The one number"
        title="Three media, one question: what fraction arrives"
        lede="How do you put a fibre, a laser beam through the air and a satellite on one scale? With transmittance η, the chance that a photon sent is a photon received."
      >
        <Split>
        <Prose>
          <p>
            A quantum link carries single photons or very weak pulses from a
            sender to a receiver. Its <b>transmittance</b> η is the
            probability that one photon sent arrives. Loss in decibels and
            transmittance are two names for the same thing:
          </p>
          <MathText value="\eta = 10^{-\text{loss}/10}, \qquad 10\ \text{dB} \to 0.1,\quad 30\ \text{dB} \to 10^{-3}." display />
          <p>
            A classical link fixes a small η with an amplifier. A quantum link
            cannot: an amplifier would copy an unknown quantum state, which
            the no-cloning theorem forbids. So η sets the key rate directly,
            and the whole design of a quantum link is a fight for η.
          </p>
          <p>
            There are three media, and they lose photons in different ways.
            In <b>fibre</b>, every kilometre absorbs or scatters the same
            fraction, so η falls <b>exponentially</b> with length. In
            <b> free space</b>, nothing is absorbed in vacuum, but the beam
            spreads and the receiving telescope catches only part of it, so η
            falls as the <b>square</b> of the distance. A <b>satellite</b>{' '}
            link is free space with only the last ten kilometres or so in
            air.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            Transmittance η is the fraction of photons that arrive. Fibre
            loses exponentially with length, free space as distance squared.
          </Takeaway>

          <RealWorld title="Where this lesson sits">
            It is the last lesson of the Quantum Communication course. The protocols are already
            built; this lesson asks how far each kind of link can carry
            them.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="A link loses 25 dB. What fraction of photons arrives?"
          answer="10 to the −2.5, about 3.2 × 10⁻³: three photons in a thousand."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-fibre') && (
      <Part
        id="part-fibre"
        index={2}
        eyebrow="Fibre"
        title="Decoy BB84 against the repeaterless bound"
        lede="How far can plain fibre carry a key, and how close to the limit does the best protocol get? Fibre at 1550 nm loses 0.2 dB per kilometre, and a bound says how much key any protocol could make of what is left."
      >
        <Split>
        <Prose>
          <p>
            Standard single-mode fibre at 1550 nm loses about α = 0.2 dB/km,
            so L km transmit
          </p>
          <MathText value="\eta(L) = 10^{-\alpha L/10}." display />
          <p>
            Every 50 km divides η by ten: 10<sup>−4</sup> at 200 km.
            <LessonLink id="quantum_networking" /> met the
            <b> PLOB bound</b> (Pirandola, Laurenza, Ottaviani and Banchi,
            2017): no protocol over a single lossy channel makes more than
          </p>
          <MathText value="R_{\text{PLOB}} = -\log_2(1 - \eta) \approx 1.44\,\eta" display />
          <p>
            secret bits per pulse. An earlier bound, <b>TGW</b> (Takeoka,
            Guha and Wilde, 2014), is log<sub>2</sub>[(1 + η)/(1 − η)],
            about 2.89η: twice PLOB at small η, so PLOB is the tighter one.
          </p>
          <p>
            Fig. 1 draws the decoy BB84 rate of
            {' '}<LessonLink id="qkd_in_practice" /> with modern parts: a
            superconducting nanowire detector of efficiency 0.8, a dark click
            probability Y<sub>0</sub> = 10<sup>−8</sup> per gate,
            misalignment e<sub>d</sub> = 1% and error correction inefficiency
            f = 1.16, with μ chosen for the best rate. Decoy BB84 runs
            parallel to the bound, at about 7% of it, because both are
            proportional to η. Near 338 km the dark clicks catch up with the
            signal, the error rate climbs and the key stops.
          </p>
          <p>
            Try it on Fig. 1. Pick 200 km and read the four rows, then before
            you step to 300 km predict whether decoy BB84 holds the same share
            of the PLOB bound, and which line outlasts the others.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="rates"
          label="Key per pulse against fibre length"
          caption="Secret bits per pulse on a log axis, for 0.2 dB/km fibre. Black: the PLOB bound. Dotted: the looser TGW bound. Dashed: decoy BB84 at the best μ, about 7% of PLOB until the dark clicks end it at 338 km. Accent: the twin-field model of part 03, which falls half as fast, crosses PLOB at 235 km and reaches 676 km. Pick a length to read the four values."
        >
          <QlRates />
        </Figure>

          <Takeaway>
            Decoy BB84 keeps a roughly fixed fraction of the PLOB bound, so
            both fall 10 dB per 50 km. Dark clicks end it near 338 km here.
          </Takeaway>

          <RealWorld title="The fibre record for BB84">
            Decoy BB84 has run over 421 km of ultra-low-loss fibre (0.17
            dB/km) with cooled nanowire detectors (Boaron et al., 2018).
          </RealWorld>
        </Rail>
        </Split>

        <Worked
          title="The 200 km link"
          question="At 200 km of 0.2 dB/km fibre, compare decoy BB84 with the PLOB bound, and turn both into bits per second for a 1 GHz source."
          steps={[
            { do: 'Loss 0.2 × 200 = 40 dB, so η = 10⁻⁴.', why: 'Convert dB to a fraction.' },
            { do: 'PLOB: −log2(1 − 10⁻⁴) = 1.44 × 10⁻⁴ bits per pulse.', why: 'At small η the bound is 1.44η.' },
            { do: 'Decoy BB84 at μ = 0.78: 1.02 × 10⁻⁵ bits per pulse, 7.07% of PLOB.', why: 'The decoy rate formula of From Raw Bits to a Secret Key, with the modern parameters.' },
            { do: 'At 10⁹ pulses a second: 10.2 kbit/s of key, against a ceiling of 144 kbit/s.', why: 'Multiply by the pulse rate.' },
          ]}
          answer={<p>About 10 kbit/s, a fourteenth of what any single-channel protocol could ever give at this length.</p>}
        />

        <SelfCheck
          question="A better detector doubles the decoy BB84 rate at every distance. Can it lift the rate above the PLOB curve?"
          answer="No. PLOB is a property of the fibre channel itself, not of the equipment at its ends. A better detector moves decoy BB84 closer to the bound, from 7% towards 100%, but never past it."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-twinfield') && (
      <Part
        id="part-twinfield"
        index={3}
        eyebrow="Twin field"
        title="A station in the middle: the √η scaling"
        lede="What if each photon had to cross only half the link? Then the rate falls as √η, and a protocol can beat the repeaterless bound with no quantum memory."
      >
        <Split>
        <Prose>
          <p>
            In <b>twin-field QKD</b> (Lucamarini, Yuan, Dynes and Shields,
            2018) Alice and Bob each send a weak pulse with a phase they chose
            at random towards a station, Charlie, in the middle. Charlie puts
            the two pulses on a beam splitter. If the phases agree, light
            leaves by one port; if they differ by π, by the other. Charlie
            announces which detector clicked, and that tells Alice and Bob
            whether their phases agreed, but not what either phase was.
          </p>
          <p>
            A click needs only <b>one</b> photon, from either side, crossing
            only <b>half</b> the link. So the click rate is proportional to
            the transmittance of one half:
          </p>
          <MathText value="\eta\!\left(\tfrac{L}{2}\right) = 10^{-\alpha L/20} = \sqrt{\eta(L)}." display />
          <p>
            At 400 km, η = 10<sup>−8</sup> but each half transmits
            10<sup>−4</sup> (Fig. 2). Charlie does not have to be trusted: a
            dishonest Charlie learns only whether the phases matched.
          </p>
          <p>
            The phases must be compared, so the two lasers must stay locked
            in phase across hundreds of kilometres, and Alice and Bob keep
            only pulse pairs whose random phases fall in the same one of M
            slices. Our <b>model</b> prices this simply: the decoy rate of
            one half, divided by M = 16. Real security analyses differ by
            constant factors, but the √η scaling is the point, and it means
            the key falls 10 dB per 100 km instead of per 50 km.
          </p>
          <p>
            Pick 400 km on Fig. 2 and predict the two η values before you read
            them: the whole link against each half. The ratio of the two is the
            square root at work.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="twinfield"
          label="Twin-field QKD"
          caption="Alice and Bob each send a phase-encoded weak pulse L/2 to Charlie, who interferes them on a beam splitter and announces which detector, D0 or D1, clicked. One photon from either side, crossing one half, makes a click. Choose 400 km: the whole link transmits 10⁻⁸, each half 10⁻⁴, the square root."
        >
          <QlTwinField />
        </Figure>

          <Trap
            claim="Twin-field QKD shows that the PLOB bound is wrong."
            truth="PLOB bounds a single channel from Alice to Bob. Twin field uses two channels that meet at a measuring station, so the bound for one channel does not apply to it. The station plays a part a repeater would, without storing anything."
          />

          <RealWorld title="The fibre record">
            Twin-field QKD has been run over about 1000 km of ultra-low-loss
            fibre, at a very low rate (Liu et al., 2023).
          </RealWorld>
        </Rail>
        </Split>

        <Worked
          title="Past the bound at 300 km"
          question="At 300 km compare the twin-field model with the PLOB bound."
          steps={[
            { do: 'η(300) = 10⁻⁶, so PLOB is 1.44 × 10⁻⁶ bits per pulse.', why: '60 dB of loss.' },
            { do: 'Each half is 150 km: η = 10⁻³.', why: 'Half the dB.' },
            { do: 'Twin-field model: 6.39 × 10⁻⁶ bits per pulse.', why: 'The decoy rate at 150 km divided by 16 slices.' },
            { do: 'Ratio: 6.39 / 1.44 = 4.43.', why: 'Divide.' },
          ]}
          answer={<p>4.43 times the bound. The model crosses PLOB at 235 km, and it keeps a key to 676 km, exactly twice the 338 km of decoy BB84, because each half is then 338 km.</p>}
        />

        <SelfCheck
          question="On a log plot of key rate against distance, decoy BB84 falls one decade per 50 km. How fast does twin-field QKD fall?"
          answer="One decade per 100 km. Its rate is proportional to √η, and √η falls by ten when η falls by a hundred, which takes 100 km at 0.2 dB/km."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-beam') && (
      <Part
        id="part-beam"
        index={4}
        eyebrow="Free space"
        title="Free space: loss grows as distance squared"
        lede="If clear air absorbs almost nothing, what makes a free-space link lose photons? The beam grows wider than the telescope that catches it."
      >
        <Split>
        <Prose>
          <p>
            A laser beam has a <b>Gaussian</b> profile: its intensity falls
            as exp(−2r²/w²) away from the axis, where w is the
            <b> beam radius</b>. A beam that starts with radius
            w<sub>0</sub> (its <b>waist</b>) stays about that wide for a
            Rayleigh range z<sub>R</sub> = πw<sub>0</sub>²/λ and then spreads
            at the diffraction half-angle θ = λ/(πw<sub>0</sub>), so far away
            w ≈ θz. The Optical Links lesson of the Optical Communication
            course derives these.
          </p>
          <p>
            A telescope of radius r catches the fraction
          </p>
          <MathText value="\eta_{\text{geo}} = 1 - e^{-2r^2/w^2} \approx \frac{2r^2}{w^2} \quad (w \gg r)." display />
          <p>
            Far away w grows in proportion to the distance z, so
            η<sub>geo</sub> falls as 1/z²: 6 dB for each doubling of the
            distance, 20 dB for each factor of ten. Compare fibre, where
            every extra 100 km costs another 20 dB whatever the length
            already is. Over long distances, quadratic loss wins easily.
          </p>
          <p>
            Air adds a small absorption and scattering loss, about 0.1 dB/km
            in clear weather at 1550 nm in our example, and fog or cloud ends
            a link entirely. That is why free space is used for paths where
            fibre cannot go, and why satellites, which cross only the bottom
            few kilometres of air, are the long-distance case.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            Free-space loss is geometric: the telescope catches 2r²/w² of a
            beam much wider than itself, and w grows in proportion to
            distance.
          </Takeaway>

          <Trap
            claim="A wider transmitting beam always arrives with less loss."
            truth="Only in the far field. A wider waist w0 diffracts less, but it starts wide; at short range, inside its Rayleigh range, a wider beam is simply wider at the receiver. And turbulence, next part, limits how much a wide beam helps."
          />

          <RealWorld title="144 km between two islands">
            Entangled photons were sent 144 km between La Palma and Tenerife
            in the Canary Islands (Ursin et al., 2007), a test of the
            distances and losses a satellite link would meet.
          </RealWorld>
        </Rail>
        </Split>

        <Worked
          title="A 10 km link in still air"
          question="A 1550 nm beam with a 5 cm waist crosses 10 km to a telescope of 10 cm radius. What is the geometric loss?"
          steps={[
            { do: 'zR = π × 0.05² / 1.55 × 10⁻⁶ = 5.07 km.', why: 'Rayleigh range.' },
            { do: 'w = 0.05 × √(1 + (10/5.07)²) = 11.1 cm.', why: 'The beam has roughly doubled.' },
            { do: 'Caught: 1 − exp(−2 × 0.1² / 0.111²) = 0.805.', why: 'The telescope is almost as wide as the beam.' },
            { do: 'Loss: −10 log10 0.805 = 0.94 dB.', why: 'Convert to dB.' },
          ]}
          answer={<p>0.94 dB of geometric loss, plus 1 dB of air: about 2 dB. At 144 km the same optics lose 20.1 dB geometrically in still air.</p>}
        />

        <SelfCheck
          question="Far from the transmitter, a link loses 20 dB geometrically at 100 km. What does it lose at 200 km?"
          answer="26 dB. Doubling the distance doubles the beam radius, so the telescope catches a quarter as much: 6 dB more."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-turbulence') && (
      <Part
        id="part-turbulence"
        index={5}
        eyebrow="Turbulence"
        title="The Fried parameter, and the spread it adds"
        lede="Why does a beam through air spread more than diffraction alone would? Warm and cool pockets of air bend the light, and over a width r0 the wavefront stays nearly flat; beyond it, the beam spreads as if its waist were only r0 wide."
      >
        <Split>
        <Prose>
          <p>
            Air whose temperature varies from place to place has a varying
            refractive index, so it distorts the flat wavefront of a beam.
            The <b>Fried parameter</b> r<sub>0</sub> is the width over which
            the distortion stays below about one radian: a telescope narrower
            than r<sub>0</sub> sees a nearly perfect wave, one wider sees a
            broken one. A good site has r<sub>0</sub> of about 10 cm at
            500 nm looking straight up.
          </p>
          <p>
            r<sub>0</sub> grows with wavelength as λ<sup>6/5</sup>, because a
            fixed path difference is a smaller phase at a longer wavelength:
            10 cm at 500 nm becomes 18.9 cm at 850 nm and 38.9 cm at 1550 nm.
            It shrinks when looking through more air, as
            (sin ε)<sup>3/5</sup> at elevation ε: 18.9 cm at zenith is
            12.5 cm at 30°.
          </p>
          <p>
            A beam launched through turbulence spreads extra. Averaged over
            time, including the wandering of the beam centre, the far-field
            effect is close to an added half-angle
          </p>
          <MathText value="\theta_{\text{turb}} \approx \frac{2\lambda}{\pi r_0}," display />
          <p>
            which we add to the diffraction spread in quadrature (the
            large-aperture limit of Fante&apos;s long-term beam, 1975).
            Turbulence also makes the received power flicker, which is called
            scintillation; our model keeps only the average.
          </p>
          <p>
            Fig. 3 shows the 144 km link of part 04. Still air: 20.1 dB.
            With r<sub>0</sub> = 5 cm along the path: 27.0 dB. With 2 cm:
            34.2 dB, and 48.6 dB with the air loss added.
          </p>
          <p>
            Set Fig. 3 to 144 km and r<sub>0</sub> = 2 cm, and predict before
            you read the loss: has the beam grown past the dashed 10 cm
            telescope line? Then step the turbulence back to still air and
            watch the loss fall.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="beam"
          label="A 1550 nm beam over a horizontal path"
          caption="Beam radius against range for a 5 cm waist: still air, r0 = 5 cm and r0 = 2 cm. The dashed line is the 10 cm telescope radius. At 10 km turbulence of r0 = 5 cm doubles the radius, from 11.1 to 22.6 cm, and the geometric loss rises from 0.9 to 4.9 dB. At 144 km: 20.1, 27.0 and 34.2 dB."
        >
          <QlBeam />
        </Figure>

          <Takeaway>
            r0 is the width over which air keeps a wavefront flat. It grows
            as λ to the 6/5 and adds a spread of about 2λ/(π r0) to a beam
            launched through it.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="Why does turbulence matter much more for a beam sent up to a satellite than for one sent down from it?"
          answer="The turbulence is in the bottom few kilometres of air. Going up, it bends the beam at the very start, and the small angle error grows over the next 500 km. Coming down, the beam is already many metres wide when it meets the turbulence, and only a few kilometres remain, so the extra spread is negligible."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-background') && (
      <Part
        id="part-background"
        index={6}
        eyebrow="Background light"
        title="Day, night, and three ways to filter"
        lede="What stops a free-space link from working in daylight? A fibre is dark inside, but a telescope pointed at the sky is not, and every stray photon that clicks a detector is a random bit in the key."
      >
        <Split>
        <Prose>
          <p>
            Sky light reaching a detector during one <b>gate</b> (the short
            window when a signal photon could arrive) is
          </p>
          <MathText value="B = \frac{L_{\text{sky}}\;\Omega\;A\;\Delta\lambda\;\Delta t}{hc/\lambda}," display />
          <p>
            where L<sub>sky</sub> is the sky&apos;s spectral radiance, Ω the
            solid angle the telescope looks at, A its area, Δλ the filter
            width and Δt the gate. A background click gives a random bit, so
            it is wrong half the time. With signal clicks S at misalignment
            error e<sub>d</sub>, the error rate is
          </p>
          <MathText value="E = \frac{e_d\,S + B/2}{S + B}." display />
          <p>
            The clear daytime sky is about 50,000 times brighter than a
            moonless night in our illustrative values. Fig. 4 uses a 0.6 m
            radius telescope and a signal of μ = 0.5 through 15 dB:
            S = 1.58 × 10<sup>−2</sup> per gate. At night, even a wide filter
            gives E = 1.70%. In daylight at 850 nm the same filter lets in
            11.4 photons per gate, and E = 49.9%: no key.
          </p>
          <p>
            There are three filters, and they multiply. <b>Spatial</b>: a
            narrower field of view, 20 instead of 100 µrad, is 25 times less
            sky. <b>Spectral</b>: a 0.2 nm instead of 3 nm filter, 15 times.
            <b> Temporal</b>: a 0.5 ns instead of 2 ns gate, 4 times. Together
            1500 times: E falls to 16.9%, still too high. Moving to
            1550 nm, where the daytime sky is about ten times darker and the
            photons carry less energy each, brings E to 4.95%.
          </p>
          <p>
            Walk Fig. 4 through it. Choose Day, 850 nm and the Wide filter, and
            predict the QBER before you read it; then switch to Narrow, and to
            1550 nm, and watch the error fall below the 11% line.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="background"
          label="Background photons per gate against the signal"
          caption="Signal and background photons per gate on a log scale, for a 0.6 m radius telescope and a signal of μ = 0.5 through 15 dB. Choose day or night, 850 or 1550 nm, and wide or narrow filtering; the readout gives the QBER. Night, wide: 1.70%. Day, 850 nm, wide: 49.9%. Day, 850 nm, narrow: 16.9%. Day, 1550 nm, narrow: 4.95%, below the 11% limit."
        >
          <QlBackground />
        </Figure>

          <Takeaway>
            Background clicks are random bits. Filter in angle, wavelength and
            time; the factors multiply. Daylight links use 1550 nm and very
            narrow filters.
          </Takeaway>

          <RealWorld title="QKD in daylight">
            Free-space QKD over 53 km in daylight was shown at 1550 nm with
            narrow spectral and spatial filtering (Liao et al., 2017). The
            Micius experiments ran at night.
          </RealWorld>
        </Rail>
        </Split>

        <Worked
          title="Narrow filtering in daylight"
          question="The wide filter lets 11.4 background photons per gate through in daylight at 850 nm. Narrow the field of view from 100 to 20 µrad, the filter from 3 to 0.2 nm and the gate from 2 to 0.5 ns. What is left, and what is the QBER?"
          steps={[
            { do: 'Field of view: solid angle goes as the angle squared, (100/20)² = 25.', why: 'Spatial filter.' },
            { do: 'Filter: 3/0.2 = 15. Gate: 2/0.5 = 4.', why: 'Spectral and temporal filters.' },
            { do: '11.4 / (25 × 15 × 4) = 11.4 / 1500 = 7.60 × 10⁻³ per gate.', why: 'The three factors multiply.' },
            { do: 'E = (0.01 × 0.0158 + 0.0038) / (0.0158 + 0.0076) = 16.9%.', why: 'Half the background clicks are errors.' },
          ]}
          answer={<p>16.9%, above the 11% at which BB84 stops making key. Daylight operation also needs the longer wavelength, which brings it to 4.95%.</p>}
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-orbit') && (
      <Part
        id="part-orbit"
        index={7}
        eyebrow="Satellites"
        title="Slant range, air mass and the downlink budget"
        lede="How far away is a satellite, and how much does its link lose? In low orbit it is 500 km away overhead and more than three times that near the horizon, and only the last few kilometres are air."
      >
        <Split>
        <Prose>
          <p>
            A satellite at height h above a spherical Earth of radius
            R = 6371 km, seen at <b>elevation</b> ε above the horizon, is at
            the <b>slant range</b>
          </p>
          <MathText value="d = \sqrt{(R+h)^2 - R^2\cos^2\varepsilon} \;-\; R\sin\varepsilon." display />
          <p>
            For h = 500 km: 500 km at zenith, 683 km at 45°, 1193 km at 20°
            and 1695 km at 10°. A low-orbit satellite crosses the sky in a few
            minutes, so a ground station gets a short pass during which the
            loss changes continuously.
          </p>
          <p>
            Our illustrative satellite is on the scale of Micius. Its beam has
            a half-angle of 5 µrad, about 10 µrad full angle, which is wider
            than the diffraction limit of its telescope, as real beams are.
            The ground telescope has a 0.6 m radius. At zenith the beam is
            2.50 m in radius when it lands, and the downlink loses 9.6 dB
            geometrically, plus 0.5 dB of air: 10.1 dB in all. Air loss grows
            as 1/sin ε, the <b>air mass</b>. At 20° the total is 18.4 dB.
          </p>
          <p>
            Fibre over the same 1193 km would lose 239 dB. Even at
            1200 km of fibre, a 10 GHz source would deliver one photon every
            3.17 million years.
          </p>
          <p>
            Pick 20° on Fig. 5 and read the slant range with its three losses:
            18.4 dB down, 33.8 dB up, 239 dB through the same length of fibre.
            Then predict how much each has grown by the time the satellite
            drops to the horizon.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="pass"
          label="Loss through a satellite pass"
          caption="Total loss against elevation for a 500 km orbit, downlink (accent) and uplink (dashed), with loss increasing downward. Choose an elevation: the readout gives the slant range, both losses and what fibre of the same length would lose. At 20°: 1193 km, 18.4 dB down, 33.8 dB up, 239 dB through fibre."
        >
          <QlPass />
        </Figure>

          <Takeaway>
            Slant range sets the geometric loss and air mass sets the
            atmospheric loss. A satellite downlink loses tens of dB where
            fibre of the same length loses hundreds.
          </Takeaway>
        </Rail>
        </Split>

        <Worked
          title="Downlink at 20° elevation"
          question="Budget the downlink when the satellite is 20° above the horizon."
          steps={[
            { do: 'Slant range from the formula: d = 1193 km.', why: 'h = 500 km, ε = 20°.' },
            { do: 'Beam radius 5 µrad × 1193 km = 5.96 m.', why: 'w = θd in the far field.' },
            { do: 'Caught: 2 × 0.6² / 5.96² ≈ 0.020, 17.0 dB.', why: 'Telescope radius 0.6 m.' },
            { do: 'Air: 0.5 / sin 20° = 1.46 dB. Total 18.4 dB.', why: 'Air mass grows near the horizon.' },
          ]}
          answer={<p>18.4 dB, a transmittance of about 1.4%. Detector efficiency and telescope optics add more in a real link, but the comparison with 239 dB of fibre is not close.</p>}
        />

        <SelfCheck
          question="The satellite moves from zenith to 10° elevation. By roughly what factor does the slant range grow, and what does that do to the geometric loss?"
          answer="From 500 to 1695 km, a factor of 3.4. The beam radius grows by the same factor, so the telescope catches about 3.4² ≈ 11.5 times less, roughly 10.5 dB more. The full model gives 9.6 dB at zenith and 20.0 dB at 10°."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-micius') && (
      <Part
        id="part-micius"
        index={8}
        eyebrow="Micius"
        title="One satellite, and why the uplink loses more"
        lede="Why is sending a photon up to a satellite harder than receiving one down? Micius used downlinks to share keys and entanglement and an uplink to receive teleported states, and the uplink lost more for two separate reasons."
      >
        <Split>
        <Prose>
          <p>
            <b>Micius</b>, launched by China in August 2016 into a roughly
            500 km orbit, carried sources and detectors for three
            experiments published in 2017: satellite-to-ground decoy BB84
            at distances up to about 1200 km (Liao et al.); entangled pairs
            sent to two ground stations about 1200 km apart, which then
            violated a Bell inequality (Yin et al.); and teleportation of
            single-photon states from the ground up to the satellite over up
            to about 1400 km (Ren et al.). In 2020 the same satellite
            distributed entanglement for entanglement-based QKD between
            stations 1120 km apart (Yin et al.).
          </p>
          <p>
            The QKD and entanglement experiments ran as <b>downlinks</b>; the
            teleportation, whose photon source had to be on the ground, ran
            as an <b>uplink</b>. With the same beam quality both ways, the
            uplink loses more, for two reasons (Fig. 6). The telescope in
            orbit is smaller, here 0.15 m in radius against 0.6 m on the
            ground: a factor of 16 in area, 12.0 dB at every elevation. And
            turbulence now sits at the start of the path, where it adds the
            spread of part 05: 1.2 dB at zenith and 5.7 dB at 10°, where the
            beam crosses more air and r<sub>0</sub> is smaller.
          </p>
          <p>
            The model gives 10 to 23 dB for the downlink over a pass. The
            measured Micius downlink losses were higher, from roughly 20 to
            35 dB, and the teleportation uplink lost roughly 40 to 50 dB:
            real pointing, optics and detectors add loss our model leaves
            out. The model&apos;s job is the comparison, and it gets the
            uplink penalty of about 13 to 18 dB about right.
          </p>
          <p>
            Pick zenith on Fig. 6 and read the two extras the uplink pays, then
            predict which one grows as the satellite drops to the horizon and
            which stays the same at every elevation.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="uplink"
          label="Why the uplink loses more"
          caption="The downlink loss, and the uplink as the same loss plus two extras: the smaller telescope in orbit (12.0 dB, the same at every elevation) and the turbulence spread at the ground transmitter (1.2 dB at zenith, 5.7 dB at 10°). Choose an elevation. The two extras add up to the difference because both beams are far wider than either telescope."
        >
          <QlUplink />
        </Figure>

          <Takeaway>
            Micius used downlinks for keys and entanglement and an uplink for
            teleportation. The uplink pays for the smaller telescope in orbit
            and for turbulence at its start.
          </Takeaway>

          <Trap
            claim="Light paths are reversible, so an uplink and a downlink lose the same."
            truth="Diffraction is reciprocal, but the two directions use different telescopes, and turbulence near the ground affects a beam that starts there much more than one that ends there."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="An engineer proposes a 0.6 m radius telescope on the satellite. Which part of the uplink penalty does that remove, and which remains?"
          answer="It removes the 12.0 dB from the smaller receiving telescope. The turbulence term remains, 1.2 dB at zenith and 5.7 dB at 10°, because it comes from the air next to the ground transmitter, not from the receiver."
        />
      </Part>
      )}

      {/* 09 */}
      {show('part-network') && (
      <Part
        id="part-network"
        index={9}
        eyebrow="Networks"
        title="From links to networks"
        lede="How do you reach farther than any single link can carry a key? You join links, and how you join them decides what the network can do."
      >
        <Split>
        <Prose>
          <p>
            The long quantum networks running today join links at
            <b> trusted nodes</b>. Each link makes its own key; a node holding
            keys with both neighbours passes a key along by combining them.
            Every node sees the key it relays, so every node must be trusted.
            A fibre backbone of about 2000 km between Beijing and Shanghai
            works this way, and Micius acted as a trusted node in orbit when
            it gave keys to stations in China and Austria, about 7600 km
            apart. In 2021 the fibre and satellite links were reported as one
            network spanning about 4600 km.
          </p>
          <p>
            Twin-field QKD and measurement-device-independent QKD remove
            trust from the <b>measuring</b> station, but still need a key per
            link. Removing trust from every node needs end-to-end
            entanglement, and over long fibre that needs the{' '}
            <LessonLink id="quantum_repeaters" /> of this course, built from
            <LessonLink id="quantum_memories" />. Satellites offer a second
            path: a satellite sending one photon of a pair to each of two
            stations, as Micius did, distributes entanglement over 1000 km
            with no node in between.
          </p>
          <p>
            <LessonLink id="quantum_networking" /> sorted networks into six
            stages, after Wehner, Elkouss and Hanson (2018). Trusted-node
            backbones are the first stage, and prepare-and-measure links the
            second. Satellite entanglement distribution reaches the third for
            short passes. The stages above need quantum memories that hold
            entanglement for the length of a round trip, which is the
            hardware still being built.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            Today&apos;s long networks relay keys through trusted nodes.
            Removing the trust needs end-to-end entanglement, from repeaters
            with memories or from satellites.
          </Takeaway>

          <Trap
            claim="A 4600 km quantum network means a 4600 km quantum link."
            truth="It means many links joined at trusted nodes. No single fibre link carries a key that far; the network relays keys, and each relay must be trusted."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A trusted-node backbone has 32 nodes. An attacker controls one of them. What can the attacker learn?"
          answer="Every key relayed through that node, because the node holds the key in the clear while combining its two link keys. The physics of each link is secure; the node is not, which is why trusted nodes are physically guarded."
        />
      </Part>
      )}

      {/* 10 */}
      {show('part-recap') && (
      <Part
        id="part-recap"
        index={10}
        eyebrow="The chapter on one page"
        title="Every claim, and what it rests on"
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
            Fibre is exponential, free space is quadratic, and satellites
            cross most of the distance in vacuum. Twin field halves the
            exponent; filtering keeps the sky out; networks still trust their
            nodes.
          </Takeaway>

          <SelfCheck
            question="A city 1500 km away needs a key today with no trusted node on the ground. Which link from this lesson could do it?"
            answer="A satellite. Fibre at 1500 km loses 300 dB, and even twin-field QKD stops near 676 km in our model. A satellite downlink loses tens of dB; with the satellite itself as a trusted node, or by sending one photon of an entangled pair to each city, the key can be shared."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below has three benches: fibre key rates against the PLOB bound with twin field, a free-space link with turbulence and sky light, and a satellite pass from horizon to zenith in both directions.</>}
        settled={[
          'Convert dB to transmittance and compare a key rate with the PLOB bound.',
          'Explain the √η scaling and doubled reach of twin-field QKD.',
          'Compute the geometric loss of a free-space link.',
          'Estimate turbulence spread from the Fried parameter.',
          'Estimate background clicks per gate and the QBER they cause.',
          'Budget a satellite downlink from the slant range.',
          'Split the uplink penalty into telescope and turbulence.',
          'Say what trusted-node networks are and what they still need.',
        ]}
        deferred={[
          {
            k: 'Where this goes next',
            v: <>This is the last lesson of the Quantum Communication course. The stages of a quantum internet are in <LessonLink id="quantum_networking" />, and the hardware the upper stages need is in <LessonLink id="quantum_memories" /> and <LessonLink id="quantum_repeaters" />.</>,
          },
          {
            k: 'Not covered',
            v: 'Finite-key effects in a short satellite pass, adaptive optics, scintillation statistics, clock synchronisation and pointing systems, measurement-device-independent QKD in detail, and the exact twin-field security analyses.',
          },
          {
            k: 'Further reading',
            v: 'S. Pirandola, R. Laurenza, C. Ottaviani and L. Banchi, Nat. Commun. 8, 15043 (2017). M. Takeoka, S. Guha and M. M. Wilde, Nat. Commun. 5, 5235 (2014). M. Lucamarini, Z. L. Yuan, J. F. Dynes and A. J. Shields, Nature 557, 400 (2018). A. Boaron et al., Phys. Rev. Lett. 121, 190502 (2018). Y. Liu et al., Phys. Rev. Lett. 130, 210801 (2023). R. Ursin et al., Nature Physics 3, 481 (2007). S.-K. Liao et al., Nature 549, 43 (2017). J. Yin et al., Science 356, 1140 (2017). J.-G. Ren et al., Nature 549, 70 (2017). J. Yin et al., Nature 582, 501 (2020). Y.-A. Chen et al., Nature 589, 214 (2021). S. Wehner, D. Elkouss and R. Hanson, Science 362, eaam9288 (2018).',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

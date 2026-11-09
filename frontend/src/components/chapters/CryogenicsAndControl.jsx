import SectionRail from '../SectionRail.jsx'
import LessonLink from '../LessonLink.jsx'
import SeeIn3D from './SeeIn3D.jsx'
import {
  ChapterRoot,
  ChapterPageOpen, ChapterCover, Part, Prose, Figure, RealWorld, Trap, Takeaway, Worked, SelfCheck, ChapterExit, Split, Rail,
} from './Chapter.jsx'
import { useChapterPage } from './useChapterPage.js'
import ThermalPhotons from './figures/ThermalPhotons.jsx'
import FridgeBudget from './figures/FridgeBudget.jsx'
import RabiPulse from './figures/RabiPulse.jsx'
import AmplifierChain from './figures/AmplifierChain.jsx'
import HardwareRecap from './figures/HardwareRecap.jsx'
import './chapters.css'

/**
 * The Room Around the Qubit, the fifth hardware chapter.
 *
 * Four chapters put a qubit on a chip. This one is everything between that
 * chip and the person typing the circuit: the refrigerator that empties the
 * qubit's environment of photons, the wires that carry pulses down to it and
 * the heat they carry with them, the pulse that is a rotation, and the chain
 * of amplifiers that brings a few photons back up through fifty kelvin of
 * noise. It closes with the machine as a whole and the wall the wiring hits.
 *
 * Ten parts over five pages, two per page:
 *  - Thermal photons, then what frequency does to them, because "why 15
 *    millikelvin" has a one line answer (a 5 GHz photon is 0.24 K).
 *  - The fridge as a stack of heat budgets, then the wires that spend them,
 *    with the wiring wall worked out from the per line loads.
 *  - A pulse as an angle, then the attenuators that keep room temperature
 *    off the line (the decibel is defined there, at its first use).
 *  - The amplifier chain, then integration time as what a noisy first stage
 *    costs.
 *  - The machine as a whole, and the chapter on one page.
 *
 * Every number in the prose and the worked examples comes from
 * figures/cryoMath.js and is pinned in CryogenicsAndControl.test.jsx. Loads
 * and powers are order of magnitude figures after Krinner et al. 2019, and
 * the leakage formula is schematic; the prose says so.
 */

const FIGURES = ['thermal', 'fridge', 'rabi', 'amps']

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="superconducting_chip" />: a transmon on a chip, its readout resonator, and its anharmonicity. <LessonLink id="single_gates" /> for a gate as a rotation.</> },
  { k: 'Figures', v: '4, all of them live' },
  { k: 'Practice', v: 'Five worked examples, ten self checks' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'A 5 GHz photon is worth 0.24 K, so 15 mK empties the qubit\'s surroundings and 4 K does not.', rests: 'Bose Einstein occupation: about 16 photons per mode at 4 K, 0.1 at 100 mK, one in ten million at 15 mK.' },
  { claim: 'A higher frequency qubit could run warmer, but the electronics get harder.', rests: 'hf/k has frequency on top: a 20 GHz qubit at 100 mK is excited 0.007 percent of the time.' },
  { claim: 'A dilution refrigerator is five plates, each with a fixed cooling power.', rests: 'About 30 W at 50 K, 1.5 W at 4 K, 20 mW at the still, 400 µW at the cold plate, 20 µW at the mixing chamber.' },
  { claim: 'The 4 K plate fills first. That is the wiring wall.', rests: '1 mW per line and 10 mW per amplifier: 600 qubits with one line each reach 1.5 W.' },
  { claim: 'A gate is a pulse, and its angle is 2π times the Rabi frequency times the duration.', rests: 'A 25 MHz drive gives a 20 ns π pulse. Leakage grows as (Ω/α) squared; DRAG cuts it a hundredfold.' },
  { claim: 'Sixty decibels of attenuation keep room temperature off the chip.', rests: '60 dB is a factor of a million: 0.0044 photons reach the qubit, an effective 44 mK.' },
  { claim: 'The first amplifier sets the noise of the whole readout chain.', rests: 'Later noise is divided by the gain in front: 6 HEMT photons behind 20 dB of gain become 0.06.' },
  { claim: 'A noisy first stage is paid for in integration time.', rests: 'Error below 2 percent takes 0.7 µs with a parametric amplifier and 3.2 µs without one.' },
  { claim: 'The machine is the room, and the wall near a thousand lines is the open problem.', rests: 'Multiplexing, cryogenic control and linked fridges each move the 4 K budget; none is finished.' },
]

export default function CryogenicsAndControl({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('cryogenics_and_control', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="cryogenics_and_control"
        title="The Room Around the Qubit"
        lede="Four lessons put a qubit on a chip. This one is everything between that chip and you: a refrigerator that empties the qubit's surroundings of photons, wires that carry your pulses down and room temperature's heat with them, a pulse that is a rotation, and a chain of amplifiers that brings a few photons back up through fifty kelvin of noise. By the end you can look at a photograph of a quantum computer, the gold chandelier, and name what every part is for and which one will run out first."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Say why 15 millikelvin and not 4 kelvin, with the thermal photon number to back it.</li>
            <li>Describe the five plates of a dilution refrigerator and add up the heat a wire dumps on each.</li>
            <li>Explain a gate as a pulse: Rabi frequency times duration is the angle, and leakage is the price of speed.</li>
            <li>Explain why attenuators go down the line and why the first amplifier decides the readout.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-cold') && (
      <Part id="part-cold" index={1} eyebrow="A 5 GHz photon is 0.24 kelvin" title="Why 15 millikelvin and not 4"
        lede="Superconductivity would be happy at one kelvin. The qubit is not, and the reason is a number you can compute.">
        <Split>
        <Prose>
          <p>
            Aluminium superconducts below 1.2 kelvin. Liquid helium is 4.2 kelvin. So the first question
            about a superconducting quantum computer is why it needs a refrigerator two hundred times
            colder than helium. The answer is not the metal. It is the photons.
          </p>
          <p>
            Anything at a temperature glows: it fills its surroundings with thermal photons. A mode is one
            frequency of the electromagnetic field, and the mean number of thermal photons in one mode is
            written n̄. It depends on one ratio, the photon's energy hf against the thermal energy kT. Here
            h is Planck's constant and k is Boltzmann's constant, so hf/k is the temperature one photon is
            worth.
          </p>
          <p>
            A photon at the qubit's frequency, 5 GHz, is worth 0.24 kelvin. An environment much warmer
            than that is full of photons that can excite the qubit. One much colder is empty. At 4 kelvin
            n̄ is about 16, and a qubit left alone is excited nearly half the time. At 100 millikelvin n̄ is
            about one in ten, and the qubit starts in the wrong state 8 percent of the time. At 15
            millikelvin n̄ is about one in ten million.
          </p>
          <p>
            Fig. 1 plots n̄ against temperature, with a card for each plate. Before you touch it, predict
            what raising the qubit frequency does to the 4 K card: more photons or fewer? Slide the
            frequency up and the whole curve drops, so the warm plates empty out and the cold ones were
            already empty.
          </p>
        </Prose>
        <Rail>
          <Figure id="thermal" label="Photons at the qubit's frequency, against temperature"
            caption="The mean thermal photon number at the chosen frequency, on a log axis, with the four temperatures a refrigerator offers marked. Slide the frequency up and the whole curve drops: a higher pitch qubit needs less cold. The cards give the fraction of the time the qubit would be found excited at each plate.">
            <ThermalPhotons />
          </Figure>
          <Trap claim="The fridge is cold so the metal superconducts." truth="Superconductivity needs about 1 K. The remaining factor of a hundred is to empty the qubit's environment of photons at its own frequency. At 1 K a 5 GHz mode holds about four photons; at 15 mK it holds none." />
          <Takeaway>A 5 GHz photon is 0.24 K. Colder than that by a factor of ten and the environment is empty; warmer and it is full. 15 mK is the price of an empty room.</Takeaway>
        </Rail>
        </Split>
        <Worked title="Thermal population at a plate" question="How often is a 5 GHz qubit excited at 100 mK, and at 15 mK?"
          steps={[
            { do: 'hf/k for 5 GHz: 4.8 × 10⁻¹¹ K/Hz × 5 × 10⁹ Hz = 0.24 K.', why: 'The temperature a single photon is worth. Everything else is this number against the plate temperature.' },
            { do: <>At 100 mK: n̄ = 1/(e<sup>0.24/0.1</sup> − 1) = 1/(e<sup>2.4</sup> − 1) = 0.10. Excited fraction n̄/(1 + 2n̄) = 0.10/1.2 ≈ 8 %.</>, why: 'One shot in twelve starts wrong before any gate is applied.' },
            { do: <>At 15 mK: n̄ = 1/(e<sup>16</sup> − 1) ≈ 10⁻⁷.</>, why: 'Ten million to one. Real qubits sit higher, because the wires bring warmer photons down, which is part 6.' },
          ]}
          answer="8 percent at 100 mK, effectively zero at 15 mK. The refrigerator's coldest plate exists for that last factor." />
        <SelfCheck question="The still plate sits near 1 K. What is n̄ for a 5 GHz qubit there, and how often would the qubit be found excited?"
          answer={<>hf/kT = 0.24/1 = 0.24, so n̄ = 1/(e<sup>0.24</sup> − 1) ≈ 3.7 photons per mode. The excited fraction n̄/(1 + 2n̄) = 3.7/8.4 ≈ 44 percent. The qubit would be close to a coin toss before any gate, which is why it cannot sit on the still.</>} />
      </Part>
      )}

      {/* 02 */}
      {show('part-frequency') && (
      <Part id="part-frequency" index={2} eyebrow="Frequency sets the cold" title="A higher frequency qubit runs warmer"
        lede="The ratio that decides the photon count has the qubit's frequency on top. That gives designers a second knob, and it has a price.">
        <Split lean>
        <Prose>
          <p>
            The ratio hf/kT has frequency in the numerator. Raise the qubit's frequency and the same
            temperature holds fewer photons at that frequency. A 20 GHz photon is worth 0.96 kelvin, four
            times what a 5 GHz photon is worth.
          </p>
          <p>
            At 100 millikelvin a 20 GHz qubit is excited about 0.007 percent of the time. A 5 GHz qubit
            on the same plate is excited 8 percent of the time, more than a thousand times as often. A
            high frequency qubit could therefore sit on the cold plate, which removes 400 microwatts,
            instead of the mixing chamber, which removes 20. Some groups build such qubits for that
            reason.
          </p>
          <p>
            The cost is in everything around the qubit. Cables, filters, mixers and amplifiers get lossier
            and harder to build as frequency rises. The coupling and the anharmonicity have to scale up
            with it. The industry settled on 4 to 6 GHz: low enough for mature microwave electronics, and
            high enough that 15 millikelvin empties the room.
          </p>
          <p>
            Real qubits do not reach the one in ten million that the mixing chamber allows. They are
            usually found excited a fraction of a percent of the time. The extra photons are not from the
            plate. They come down the wires from warmer stages, and part 6 counts them.
          </p>
        </Prose>
        <Rail>
          <RealWorld title="Where this ratio shows up again">
            <p>The same hf against kT decides the readout amplifier's noise in part 7: an amplifier whose noise temperature is 2 K adds about six photons at 7 GHz, because 2 K divided by the 0.34 K a 7 GHz photon is worth is about six. One ratio sets both the cold the qubit needs and the noise the readout fights.</p>
          </RealWorld>
          <Takeaway>n̄ is set by hf against kT. A higher frequency qubit holds fewer photons at the same temperature. The industry chose 4 to 6 GHz electronics and pays for it with 15 mK.</Takeaway>
        </Rail>
        </Split>
        <SelfCheck question="A 20 GHz qubit sits at 250 mK. Estimate n̄ and the excited fraction. Is it better or worse off than a 5 GHz qubit at 100 mK?"
          answer={<>hf/kT = 0.96/0.25 ≈ 3.8, so n̄ = 1/(e<sup>3.8</sup> − 1) ≈ 0.022 and the excited fraction is about 2 percent. That is better than the 5 GHz qubit at 100 mK, which is excited 8 percent of the time, and far worse than a 5 GHz qubit at 15 mK.</>} />
      </Part>
      )}

      {/* 03 */}
      {show('part-fridge') && (
      <Part id="part-fridge" index={3} eyebrow="Five plates, five budgets" title="A fridge is five plates, each with a budget"
        lede="What does the gold chandelier in the photographs actually do? It is a stack of colder and colder plates, each able to remove a fixed power and no more.">
        <Split lean>
        <Prose>
          <p>
            A dilution refrigerator is a set of horizontal plates hanging one below the other inside a
            vacuum can. The top two, at 50 K and 4 K, are cooled by a pulse tube. A pulse tube is a
            mechanical helium gas cycle that runs day and night, with no liquid helium to top up.
          </p>
          <p>
            Below that, a closed loop of helium 3 and helium 4 does the rest. The still sits near 1 K and
            the cold plate near 100 mK. At the bottom is the mixing chamber. There helium 3 dissolves into
            helium 4, and the dissolving absorbs heat, the way evaporating sweat cools skin. It reaches 10
            to 15 mK, and the chip bolts to it.
          </p>
          <p>
            Each plate can remove a fixed power, called its cooling power. In this chapter's model it is
            30 watts at 50 K, 1.5 watts at 4 K, 20 milliwatts at the still, 400 microwatts at the cold
            plate, and 20 microwatts at the mixing chamber. Twenty millionths of a watt is all the cooling
            available at the qubits. A single LED draws a thousand times more.
          </p>
        </Prose>
        <Rail>
          <RealWorld title="What is actually in the can">
            <p>Between the plates, besides the coaxial lines, sit the attenuators of part 6, circulators and isolators that let signals travel one way, low pass filters that block infrared, and the parametric amplifiers of part 7. Around the chip is a magnetic shield and often a radiation shield with a black inner coating, because a stray infrared photon breaks Cooper pairs and shortens T1. The whole assembly is about the size of a person and takes a day to cool from room temperature.</p>
          </RealWorld>
          <Takeaway>Five plates, each with a fixed cooling power. 1.5 W at 4 K, 20 µW at the bottom. Anything that brings heat down spends those budgets.</Takeaway>
        </Rail>
        </Split>
        <SelfCheck question="One drive line puts about 15 nW on the mixing chamber. Ignoring every other plate, how many lines could the mixing chamber take before its 20 µW ran out?"
          answer="20 µW divided by 15 nW is about 1300 lines. The coldest plate has the smallest budget, but the wires barely touch it. The next part shows that a warmer plate runs out first." />
      </Part>
      )}

      {/* 04 */}
      {show('part-wiring') && (
      <Part id="part-wiring" index={4} eyebrow="The wiring wall" title="Every wire spends a little of every budget"
        lede="Each line from the room to the chip conducts heat onto every plate it passes. Add qubits and one plate runs out.">
        <Split>
        <Prose>
          <p>
            Every drive line is a coaxial cable running from room temperature to the chip. It conducts heat
            onto every plate it passes through. In this chapter's model one line puts about a milliwatt on
            the 4 K plate, 10 microwatts on the still, and 15 nanowatts on the mixing chamber.
          </p>
          <p>
            Readout adds more. One readout line serves about eight qubits, and it needs two cables, one in
            and one out. The outgoing cable has a cryogenic transistor amplifier at 4 K, called a HEMT,
            that dissipates 10 milliwatts by itself.
          </p>
          <p>
            Add qubits and the loads add up. The plate that runs out of cooling power first caps the
            machine. With these numbers that plate is 4 K, and it fills at several hundred qubits. This is
            the wiring wall. It is why a thousand qubit machine in 2026 is several refrigerators, not one.
          </p>
          <p>
            Fig. 2 stacks each plate's heat load against its budget. Before you add qubits, guess which
            plate's bar reaches the top first. Drag the count up and watch it fill: it is the 4 K plate,
            not the coldest one, because the wires barely touch the bottom.
          </p>
        </Prose>
        <Rail>
          <Figure id="fridge" label="The stack, and what the wires cost it"
            caption="Each bar is a plate's heat load against its cooling power. Add qubits and watch which plate fills first: it is 4 K, near 600 qubits and 750 lines with one line per qubit. Then give each qubit three lines, as a tunable qubit with tunable couplers needs, and watch the wall arrive near 330 qubits.">
            <FridgeBudget />
          </Figure>
          <Trap claim="The coldest plate is the one that limits the machine." truth="The coldest plate has the smallest budget, but the wires deliver almost nothing to it. The 4 K plate takes a milliwatt per line and the amplifiers, and it fills first." />
          <Takeaway>Every wire spends a little on every plate. With one line per qubit, 4 K fills at about 600 qubits and 750 lines. Beyond that you build another fridge.</Takeaway>
        </Rail>
        </Split>
        <Worked title="Find the wiring wall" question="Fixed frequency qubits, one drive line each, one readout line per eight qubits. How many qubits fill the 4 K plate?"
          steps={[
            { do: 'Try 600 qubits. Drive lines: 600. Readout lines: 600/8 = 75, each with a cable in and a cable out, so 150 cables.', why: 'Count cables, because each cable is what carries heat.' },
            { do: 'Cables: 600 + 150 = 750. At 1 mW each on 4 K: 0.75 W.', why: 'The conducted load scales with the cable count.' },
            { do: 'HEMTs: 75 × 10 mW = 0.75 W. Total on 4 K: 0.75 + 0.75 = 1.5 W.', why: 'The amplifiers are half the load, although there is one per eight qubits.' },
            { do: 'Mixing chamber: 750 × 15 nW ≈ 11 µW, about half of its 20 µW.', why: 'The coldest plate still has room when 4 K is full.' },
          ]}
          answer="About 600 qubits. The 4 K plate reaches its 1.5 W exactly there, while the mixing chamber is only half full." />
        <SelfCheck question="A team switches to tunable qubits with tunable couplers, three lines per qubit instead of one. About how many qubits fit in the same fridge?"
          answer="About 330 instead of 600, a little over half. Per qubit the 4 K load rises from 2.5 mW (1 for the line, 0.25 for readout cables, 1.25 for the amplifier share) to 4.5 mW. Google's tunable lattice pays this in wires for collision immunity; IBM's fixed heavy hex pays it in connectivity." />
      </Part>
      )}

      {/* 05 */}
      {show('part-pulse') && (
      <Part id="part-pulse" index={5} eyebrow="A matrix is a pulse" title="A gate is a pulse: amplitude times time"
        lede="A gate has been a matrix all course. What is it physically? A burst of microwaves tens of nanoseconds long.">
        <Split>
        <Prose>
          <p>
            A single qubit gate begins as a number in a program. It becomes a microwave pulse at the
            qubit's frequency, shaped by an arbitrary waveform generator in a rack at room temperature.
          </p>
          <p>
            Applied on resonance, the pulse rotates the qubit's state at a steady rate. That rate is the
            Rabi frequency Ω, and it is set by the pulse amplitude; tens of megahertz is typical. The
            rotation angle is θ = 2πΩt, where t is the duration. A rotation by π is an X gate. A rotation
            by π/2 is the rotation inside a Hadamard. That is what the matrix is.
          </p>
          <p>
            The speed limit is leakage. A shorter pulse is broader in frequency. Once its width approaches
            the anharmonicity α, about 250 MHz away, it drives the 1 to 2 transition as well as 0 to 1, and
            the qubit leaks out of its two levels.
          </p>
          <p>
            The cure is pulse shaping. Adding a small quadrature component that cancels the leakage is
            called DRAG, and it cuts leakage about a hundredfold. Two qubit gates are the same idea at
            lower speed: a few hundred nanoseconds of drive, and their errors dominate every circuit.
          </p>
          <p>
            Fig. 3 turns the pulse into a rotation on the left and shows its knobs on the right. Find the π
            pulse; then, before you shorten it, predict what halving its length does to the leakage. Shorten
            it, watch leakage climb, and switch DRAG on to watch it drop.
          </p>
        </Prose>
        <Rail>
          <Figure id="rabi" label="Amplitude times duration is the angle"
            caption="Left, the rotation the pulse produces on the Bloch sphere. Right, the pulse envelope and its knobs. Find the π pulse; then shorten it and watch leakage rise; then switch DRAG on and watch it fall a hundredfold.">
            <RabiPulse />
          </Figure>
          <Trap claim="A gate is applied instantly." truth="A gate is a pulse with a length, and the length is set by the anharmonicity: shorter than about 4/|α| and the pulse cannot tell 0→1 from 1→2. Twenty nanoseconds is not a limitation of the electronics. It is a limitation of the qubit's own ladder." />
          <Takeaway>A gate is θ = 2πΩt: amplitude and duration. Leakage grows as (Ω/α) squared and caps the speed. Pulse shaping buys most of it back.</Takeaway>
        </Rail>
        </Split>
        <Worked title="Time a π pulse, and price its speed" question="A drive gives Ω = 25 MHz on a qubit with α = −250 MHz. How long is an X gate, and how much does it leak? What changes at 50 MHz?"
          steps={[
            { do: 'θ = 2πΩt = π gives t = 1/(2Ω) = 1/(50 MHz) = 20 ns.', why: 'An X gate is a rotation by π. In the lab\'s units, a π pulse lasts 500 ns divided by Ω in MHz.' },
            { do: 'Leakage of a square pulse ≈ (Ω/|α|)² = (25/250)² = 1 %.', why: 'A schematic order of magnitude estimate: leakage grows with the square of drive over anharmonicity.' },
            { do: 'With DRAG: 1 % × 0.01 = 0.01 %.', why: 'Pulse shaping cancels most of the drive at the 1 to 2 frequency.' },
            { do: 'At 50 MHz: t = 10 ns, square leakage (50/250)² = 4 %, with DRAG 0.04 %.', why: 'Twice as fast is four times the leakage.' },
          ]}
          answer="20 ns, leaking about 1 percent as a square pulse and 0.01 percent with DRAG. Halving the time to 10 ns quadruples the leakage." />
        <SelfCheck question="At Ω = 25 MHz, how long a pulse makes a π/2 rotation?"
          answer="Half the π pulse: 10 ns. θ = 2π × 25 MHz × 10 ns = π/2, which is 90 degrees." />
      </Part>
      )}

      {/* 06 */}
      {show('part-attenuation') && (
      <Part id="part-attenuation" index={6} eyebrow="Keeping the room off the line" title="Sixty decibels between the rack and the chip"
        lede="A coaxial cable carries the room's own radiation as well as the pulse. Attenuators along the line throw most of both away.">
        <Split lean>
        <Prose>
          <p>
            A coaxial cable is a pipe for thermal radiation as well as for pulses. A 5 GHz mode at 300 K
            holds about 1250 photons. Connect the chip straight to the rack and the qubit sees them all,
            although part 1 said it must see almost none.
          </p>
          <p>
            So the line carries attenuators. An attenuator absorbs a fixed fraction of the power passing
            through it. Its strength is quoted in decibels. A decibel (dB) is a logarithmic unit for a
            ratio of powers: x dB is a factor of 10 to the power x/10. So 10 dB is a factor of ten, 20 dB a
            hundred, and 60 dB a million.
          </p>
          <p>
            A typical line has 20 dB at 4 K, 20 dB at the cold plate and 20 dB at the mixing chamber. Each
            one divides the radiation coming down by a hundred. It also emits its own thermal photons, at
            its own colder temperature, and those are divided by the attenuators below it.
          </p>
          <p>
            The price is power. The pulse leaving the rack must be a million times stronger than the one
            that arrives, and the attenuators turn the difference into heat on the plates.
          </p>
        </Prose>
        <Rail>
          <Trap claim="Attenuators are a loss to be kept as small as possible." truth="They are the filter that sets the qubit's temperature. Take them out and room temperature reaches the chip. The loss of drive power is the price, paid in rack power and heat on the plates." />
          <Takeaway>A decibel is a power ratio on a log scale: 20 dB is a hundred, 60 dB a million. Sixty decibels down the line leave the qubit at an effective 44 mK, at the cost of a million-fold stronger drive.</Takeaway>
        </Rail>
        </Split>
        <Worked title="What reaches the qubit through 60 dB" question="20 dB at 4 K, the cold plate and the mixing chamber. How many 5 GHz thermal photons reach the qubit, and what temperature is that?"
          steps={[
            { do: 'Room: 1250 photons ÷ 10⁶ (all 60 dB below it) = 0.0013.', why: 'The room\'s radiation passes every attenuator.' },
            { do: '4 K: its own 16 photons ÷ 10⁴ (the 40 dB below it) = 0.0016.', why: 'The 4 K attenuator re-emits at 4 K, and only two stages remain to divide it.' },
            { do: 'Cold plate: its 0.10 photons ÷ 100 (20 dB below) = 0.0010. The 50 K plate and still add 0.0005 together.', why: 'Each plate contributes its own n̄ divided by what lies below it.' },
            { do: <>Sum ≈ 0.0044 photons. Solving n̄ = 1/(e<sup>0.24/T</sup> − 1) for T gives about 44 mK, and an excited fraction near 0.4 %.</>, why: 'An effective temperature is the plate temperature that would give the same photon number.' },
          ]}
          answer="About 0.0044 photons, an effective 44 mK. The qubit starts in its ground state 99.6 percent of the time, and the largest share comes from the 4 K stage, not the room." />
        <SelfCheck question="The lab spreads a line's attenuation evenly over the three cold plates. Cut it from 60 dB to 40 dB. Roughly how warm does the qubit look?"
          answer="About 0.19 photons reach the qubit, an effective temperature near 130 mK, and the qubit starts excited about 14 percent of the time. Each 20 dB removed lets a hundred times more of the warm stages' radiation through." />
      </Part>
      )}

      {/* 07 */}
      {show('part-readout-chain') && (
      <Part id="part-readout-chain" index={7} eyebrow="The first stage decides" title="A few photons back up through the noise"
        lede="The readout tone that leaves the chip is a handful of microwave photons. Every amplifier on the way up adds noise, and the first one matters most.">
        <Split>
        <Prose>
          <p>
            <LessonLink id="superconducting_chip" /> read the qubit by bouncing a weak tone off its
            resonator and measuring the phase of what came back. That tone, on the way out of the chip, is
            a few photons at 7 GHz: femtowatts. Nothing at room temperature can measure it directly, so it
            is amplified in stages on the way up.
          </p>
          <p>
            The rule for a chain of amplifiers is simple. The noise the first stage adds is amplified along
            with the signal by every later stage. The noise each later stage adds is divided by all the
            gain in front of it. So the first amplifier sets the noise of the whole chain.
          </p>
          <p>
            An amplifier's added noise is quoted as a noise temperature: the temperature of a source that
            would add the same noise. For twenty years the first stage was the HEMT at 4 K, with a noise
            temperature of about 2 kelvin. At 7 GHz that is about six photons of noise added to a signal of
            five.
          </p>
          <p>
            Parametric amplifiers changed this. They are Josephson junction circuits at the mixing chamber
            that amplify by pumping a nonlinear inductance. They add the minimum quantum mechanics permits,
            half a photon. With 20 dB of their gain in front, the HEMT's six photons become six hundredths.
            Every processor with single shot readout has one on every readout line, a JPA or a travelling
            wave TWPA.
          </p>
          <p>
            Fig. 4 sums each stage's noise, divided by the gain in front of it, into the noise the chip
            sees. Before you untick the parametric amplifier, predict whether the one microsecond readout
            error creeps up or jumps. Untick it and watch, then lengthen the integration to buy the accuracy
            back and read the time it costs.
          </p>
        </Prose>
        <Rail>
          <Figure id="amps" label="Noise referred to the chip"
            caption="The chain from the chip up: parametric amplifier at the mixing chamber, HEMT at 4 K, room temperature stages. Each stage's added noise, divided by the gain in front of it, sums to the noise the chip effectively sees. Untick the parametric amplifier and watch the readout error at one microsecond jump; lengthen the integration to buy it back and read what it costs.">
            <AmplifierChain />
          </Figure>
          <RealWorld title="The symmetry with part 6">
            <p>Going down, room temperature's noise is fought with attenuators, which throw away signal and noise alike and rely on the pulse being strong. Coming up, the signal is a few photons and cannot be thrown away, so noise is fought with gain: get above the noise floor as early and as quietly as possible. Attenuation on the way down, amplification on the way up, and in both directions the stage nearest the chip decides.</p>
          </RealWorld>
          <Takeaway>Noise referred to the input is the first amplifier's noise plus everyone else's divided by the gain in front. Half a photon at 15 mK against six at 4 K decides the readout.</Takeaway>
        </Rail>
        </Split>
        <SelfCheck question="A readout chain has a parametric amplifier with 20 dB gain and 0.5 photons of noise, then a HEMT with 6 photons. If the parametric amplifier's gain is turned down to 10 dB, what happens to the noise the chip sees?"
          answer="It rises from about 0.56 photons to about 1.1: the HEMT's six photons are now divided by 10 instead of 100, adding 0.6 instead of 0.06. Signal to noise falls by about 14 percent, and the readout error at one microsecond rises from about 0.7 to 1.7 percent. Gain in the first stage protects you from everything after it." />
      </Part>
      )}

      {/* 08 */}
      {show('part-readout-time') && (
      <Part id="part-readout-time" index={8} eyebrow="Time buys signal" title="A noisy amplifier is paid in time"
        lede="Noise can always be averaged down by listening longer. The question is how much longer, and whether the qubit waits.">
        <Split lean>
        <Prose>
          <p>
            Each readout gives one measured phase. Repeat it with the qubit in 0 and the results form a
            blurred cloud; with the qubit in 1, a second cloud. The readout error is the overlap of the two
            clouds. Signal to noise ratio, SNR, is how far apart the cloud centres are compared with their
            width.
          </p>
          <p>
            Listening longer averages the noise down. In this chapter's model SNR grows as the square root
            of the integration time τ, and falls as the square root of one plus the added noise photons.
            Twice the SNR takes four times as long.
          </p>
          <p>
            After the amplifiers, a mixer brings the signal down to a few hundred megahertz and a digitiser
            samples it. A small FPGA program integrates the phase and compares it with a threshold. Within
            about a microsecond of the tone leaving the chip, a bit is in a register in the rack.
          </p>
          <p>
            Feed that bit into the next pulse and you have the conditional operation that error correction
            depends on, as <LessonLink id="quantum_error_correction" /> and <LessonLink id="surface_code" />{' '}
            described it. A slow readout makes every error correction cycle slow, while the qubits keep
            decaying.
          </p>
        </Prose>
        <Rail>
          <Trap claim="A noisy amplifier makes the readout wrong." truth="It makes the readout slow. Any error target can be reached by integrating longer. The cost is time, and during that time the qubit decays and the error correction cycle stretches." />
          <Takeaway>SNR grows as the square root of integration time. A noisy first stage is paid for in microseconds per shot.</Takeaway>
        </Rail>
        </Split>
        <Worked title="What the parametric amplifier is worth" question="Five probe photons, a 1 MHz resonator, 30 % collection. How long must a readout run to reach 2 % error, with and without the parametric amplifier?"
          steps={[
            { do: 'Without it, the HEMT adds about 6 photons. At τ = 1 µs, SNR ≈ 1.6 and the error is about 12 %.', why: 'Error is half the complementary error function of SNR/2, the overlap of two Gaussian clouds.' },
            { do: 'Lengthen τ. The error passes below 2 % at about 3.2 µs.', why: 'SNR grows as √τ, so the clouds separate slowly.' },
            { do: 'With it, the chain adds about 0.56 photons. At 1 µs SNR ≈ 3.5 and the error is about 0.7 %.', why: 'The divisor √(1 + added noise) falls from √7 to √1.56.' },
            { do: 'With the amplifier, 2 % is reached at about 0.7 µs.', why: 'The same target, four or five times sooner.' },
          ]}
          answer="About 3.2 µs without the parametric amplifier and 0.7 µs with it. The amplifier saves about two and a half microseconds on every shot." />
        <SelfCheck question="With the parametric amplifier, SNR at 1 µs is about 3.5. What is it at 4 µs?"
          answer="About 7.0. Four times the time is twice the SNR, because SNR grows as the square root of τ. The readout error at that SNR is below one in a million." />
      </Part>
      )}

      {/* 09 */}
      {show('part-machine') && (
      <Part id="part-machine" index={9} eyebrow="The whole machine" title="The whole machine, and where it stops"
        lede="Put the five lessons of this course together and read a photograph of one.">
        <Split lean>
        <Prose>
          <p>
            You can now read the photograph. The gold chandelier is the refrigerator with its vacuum cans
            off: five plates, warm to cold from top to bottom. Coaxial lines hang between them, with
            attenuators on the way down and circulators, parametric amplifiers and HEMTs on the way up. The
            chip is a few centimetres square in a copper and aluminium box on the bottom plate, inside a
            magnetic shield.
          </p>
          <p>
            Beside the fridge stand the racks. There is an arbitrary waveform generator channel per line,
            mixers to move pulses to 5 GHz, and digitisers on the return. FPGAs hold the timing and the
            readout thresholds, and a computer turns a circuit into a schedule of pulses. By volume and by
            cost the racks are most of the machine.
          </p>
          <p>
            And you can see where it stops. The 4 K plate caps a fridge at several hundred qubits. Every
            attenuator, amplifier and line is assembled by hand, and each new qubit is a new channel of
            electronics at a few thousand dollars.
          </p>
          <p>
            Three responses are being built at once. Multiplexing sends several qubits' pulses down one
            line at different frequencies. Cryogenic control chips at 4 K generate pulses inside the fridge
            from a few digital lines; Intel's Horse Ridge was the first. Modularity links several fridges,
            each holding a few hundred qubits, which is what IBM's System Two is. None is finished, and
            linking two fridges without losing the quantum state is an open problem.
          </p>
          <p>
            Every other platform in this course has its own version of this chapter. An ion trap's room is
            a vacuum chamber and dozens of stabilised lasers. A neutral atom array's is the same plus a
            spatial light modulator. The qubit is never the machine. The machine is the room built around
            it, and the room is where the engineering and the cost live.
          </p>
        </Prose>
        <Rail>
          <RealWorld title="Numbers for the room, as ranges">
            <p>Dilution refrigerator: 10 to 15 mK base, 10 to 30 µW of cooling at the mixing chamber, one to two days to cool down, roughly a million dollars for a large one. Lines: 1 to 3 per qubit plus one readout per 4 to 10 qubits, about 60 dB of attenuation each, 1 mW per line and 10 mW per HEMT at 4 K. Pulses: 20 to 50 ns single qubit, 100 to 500 ns two qubit, 99.9 and 99.5 percent typical fidelities. Readout: 0.5 to 2 µs at 98 to 99.5 percent with a parametric amplifier. Wiring wall: several hundred to about a thousand lines per fridge in 2024 to 2026.</p>
          </RealWorld>
          <Takeaway>The machine is the room. Five plates, a wire per qubit, an amplifier per readout, a rack channel per line, and a wall that multiplexing, cryogenic control and modularity are each trying to move.</Takeaway>
        </Rail>
        </Split>
        <SelfCheck question="Multiplexing puts four qubits on each drive line, and readout stays at one line per eight qubits. Using part 4's loads, how many qubits fit before 4 K fills?"
          answer="About 850. Per qubit the 4 K load is now 0.25 mW for drive, 0.25 mW for readout cables and 1.25 mW for the amplifier share, 1.75 mW in all, and 1.5 W divided by 1.75 mW is about 857. The amplifiers are now most of the load, so multiplexing the drive alone does not move the wall far." />
      </Part>
      )}

      {/* 10 */}
      {show('part-recap') && (
      <Part id="part-recap" index={10} eyebrow="The chapter on one page" title="Every claim, and the number under it"
        lede="Nine claims made in this chapter, each next to the calculation or measurement that supports it.">
        <HardwareRecap caption="The room around a superconducting qubit, claim by claim." rows={RECAP} />
        <SelfCheck question="Which plate fills first as qubits are added, and what two things put most of the heat there?"
          answer="The 4 K plate. Each cable conducts about a milliwatt onto it, and each readout line's HEMT amplifier dissipates 10 milliwatts there." />
      </Part>
      )}

      {isLastPage && (
      <ChapterExit label="Where this leaves you" lede="The hardware course ends here. You can read a device, a chip, a trap, a defect and a refrigerator as sets of decisions with numbers attached."
        settled={[
          'Attenuation sets the qubit\'s temperature: with none the line brings room temperature to the chip; with 60 dB the qubit sees about 44 mK.',
          'The 4 K plate fills first: one line per qubit reaches 1.5 W near 600 qubits, three lines per qubit near 330.',
          'A π pulse lasts 500 ns divided by the Rabi frequency in MHz. Faster pulses leak more; DRAG cuts the leakage a hundredfold.',
          'The first amplifier decides the readout: without the parametric amplifier a one microsecond readout is wrong about 12 percent of the time, with it under 1 percent.',
        ]}
        deferred={[
          'A browser chip designer on top of the transmon lab: draw pads and junctions, read out EJ, EC and the coupling map.',
          'Multiplexing, cryogenic control chips and linked fridges as knobs on the machine; the lab holds readout at one line per eight qubits and the qubit at 5 GHz.',
          <>What it costs to run Shor on this machine, and how error correction pays that cost: <LessonLink id="shors_algorithm" /> and <LessonLink id="fault_tolerant_quantum_computing" /> priced it in logical qubits, and translating that price into fridges, lines and racks is still open.</>,
        ]}>
        <SeeIn3D lesson="cryogenics_and_control" />
      </ChapterExit>
      )}
    </ChapterRoot>
  )
}

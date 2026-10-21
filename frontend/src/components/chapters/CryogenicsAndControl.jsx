import SectionRail from '../SectionRail.jsx'
import {
  ChapterRoot, ChapterCover, Part, Prose, Figure, RealWorld, Trap, Takeaway, Worked, SelfCheck, ChapterExit, Split, Row,
} from './Chapter.jsx'
import { chapterPagesFor, partIdsOnPage } from './chapterPages.js'
import ThermalPhotons from './figures/ThermalPhotons.jsx'
import FridgeBudget from './figures/FridgeBudget.jsx'
import RabiPulse from './figures/RabiPulse.jsx'
import AmplifierChain from './figures/AmplifierChain.jsx'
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
 *  - Thermal photons first, because "why 15 millikelvin" has a one line
 *    answer (a 5 GHz photon is 0.24 K) that most readers have never heard.
 *  - The fridge as a stack of heat budgets, because that is how the people
 *    who scale these machines think about it, and the reader can watch a
 *    plate run out.
 *  - A pulse as an angle, because every gate in this course has been a
 *    matrix and this is the first time the reader sees what a matrix
 *    physically is.
 *  - The amplifier chain last, as the mirror of the attenuation chain: noise
 *    going down is fought with attenuators, noise coming up with gain, and
 *    the first stage decides both.
 *
 * Numbers come from figures/cryoMath.js; loads and powers are order of
 * magnitude figures after Krinner et al. 2019 and the figures say so.
 */

const FIGURES = ['thermal', 'fridge', 'rabi', 'amps']

const RECORD = [
  { k: 'Assumes', v: 'Hardware chapter 2: a transmon on a chip, its readout resonator, and its anharmonicity.' },
  { k: 'Reading', v: 'Five short pages, about 35 minutes, plus the system lab' },
  { k: 'Figures', v: '4, all of them live' },
  { k: 'Practice', v: 'One thermal population computed, one heat budget added, one self check per part' },
  { k: 'Ends with', v: 'A whole machine design lab and a six question check' },
]

export default function CryogenicsAndControl({ page = 0 }) {
  const pages = chapterPagesFor('cryogenics_and_control')
  const current = pages[Math.min(Math.max(page, 0), pages.length - 1)]
  const onPage = partIdsOnPage(current)
  const show = (id) => onPage.has(id)
  const isFirstPage = current === pages[0]
  const isLastPage = current === pages[pages.length - 1]

  const rail = [
    { id: isFirstPage ? 'chapter-open' : 'chapter-page-open', label: isFirstPage ? 'Open' : 'Start' },
    ...current.parts,
    ...(isLastPage ? [{ id: 'simulation', label: 'Lab' }, { id: 'quiz', label: 'Check' }] : []),
  ]

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && (
        <header className="chapter-page-open" id="chapter-page-open">
          <p className="chapter-page-open-eyebrow">The Room Around the Qubit · Page {pages.indexOf(current) + 1} of {pages.length}</p>
          <h1 className="chapter-page-open-title">{current.title}</h1>
          <p className="chapter-page-open-lede">{current.lede}</p>
        </header>
      )}

      {isFirstPage && (
      <ChapterCover
        eyebrow="Hardware · Chapter 5"
        title="The Room Around the Qubit"
        lede="Four chapters put a qubit on a chip. This one is everything between that chip and you: a refrigerator that empties the qubit's surroundings of photons, wires that carry your pulses down and room temperature's heat with them, a pulse that is a rotation, and a chain of amplifiers that brings a few photons back up through fifty kelvin of noise. By the end you can look at a photograph of a quantum computer, the gold chandelier, and name what every part is for and which one will run out first."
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
        lede="Superconductivity would be happy at one kelvin. The qubit is not, and the reason is a number every reader can compute.">
        <Split>
        <Prose>
          <p>
            Aluminium superconducts below 1.2 kelvin, and liquid helium is 4.2 kelvin, so the first question about a superconducting quantum computer is why it needs a refrigerator two hundred times colder than helium. The answer is not the metal. It is the photons.
          </p>
          <p>
            Anything at a temperature glows: it fills its surroundings with thermal photons, more of them at low frequencies and fewer at high. A photon at the qubit's frequency, 5 GHz, carries an energy equal to 0.24 kelvin of temperature. If the environment is much warmer than that, it is full of photons that can excite the qubit; if it is much colder, it is empty. At 4 kelvin the mean number of such photons in each mode is about 16 and a qubit left alone would be excited nearly half the time. At 100 millikelvin it is one in eleven, and the qubit starts in the wrong state eight percent of the time. At 15 millikelvin it is one in ten million.
          </p>
          <p>
            That is the whole reason. Everything in this chapter that costs money and space, the refrigerator, the attenuators, the shielding, exists to make the number of 5 GHz photons around the qubit as close to zero as engineering allows. A higher frequency qubit could run warmer, and some groups build 20 GHz qubits for that reason, but the control electronics get harder with frequency and 4 to 6 GHz is where the industry settled.
          </p>
        </Prose>
        <Figure id="thermal" label="Photons at the qubit's frequency, against temperature"
          caption="The mean thermal photon number at the chosen frequency, on a log axis, with the four temperatures a refrigerator offers marked. Slide the frequency up and the whole curve drops: a higher pitch qubit needs less cold. The cards give the fraction of the time the qubit would be found excited at each plate.">
          <ThermalPhotons />
        </Figure>
        </Split>
        <Worked title="Thermal population at a plate" question="How often is a 5 GHz qubit excited at 100 mK, and at 15 mK?"
          steps={[
            { do: 'hf/k for 5 GHz: 4.8 × 10⁻¹¹ K/Hz × 5 × 10⁹ Hz = 0.24 K.', why: 'The temperature a single photon is worth. Everything else is this number against the plate temperature.' },
            { do: 'At 100 mK: n = 1/(e^(0.24/0.1) − 1) = 1/(e^2.4 − 1) = 0.10. Excited fraction n/(1 + 2n) ≈ 8 %.', why: 'One shot in twelve starts wrong before any gate is applied.' },
            { do: 'At 15 mK: n = 1/(e^16 − 1) ≈ 10⁻⁷.', why: 'Ten million to one. Real qubits sit near 1 % excited because the wires bring warmer photons, which is part 2.' },
          ]}
          answer="8 percent at 100 mK, effectively zero at 15 mK. The refrigerator's coldest plate exists for that last factor." />
        <Row>
        <Trap claim="The fridge is cold so the metal superconducts." truth="Superconductivity needs 1 K. The remaining factor of a hundred is to empty the qubit's environment of photons at its own frequency. A 1 K qubit environment holds two photons per mode; a 15 mK one holds none." />
        <Takeaway>A 5 GHz photon is 0.24 K. Colder than that by a factor of ten and the environment is empty; warmer and it is full. 15 mK is the price of an empty room.</Takeaway>
        </Row>
      </Part>
      )}

      {/* 02 */}
      {show('part-fridge') && (
      <Part id="part-fridge" index={2} eyebrow="Five plates, five budgets" title="The dilution refrigerator, and the heat every wire brings"
        lede="The gold chandelier is a stack of colder and colder plates, each with a fixed power it can remove. The wires spend it.">
        <Prose>
          <p>
            A dilution refrigerator is a set of horizontal plates hanging one below the other inside a vacuum can. The top two, at 50 K and 4 K, are cooled by a pulse tube, a mechanical helium cycle that hums day and night with no liquid helium to top up. Below that, a closed loop of helium 3 and helium 4 does the rest: the still at about a kelvin, a cold plate near 100 mK, and at the bottom the mixing chamber, where helium 3 dissolving into helium 4 absorbs heat the way evaporating sweat cools skin, down to 10 or 15 mK. The chip bolts to the bottom plate.
          </p>
          <p>
            Each plate can remove a fixed amount of heat: tens of watts at 50 K, about a watt and a half at 4 K, twenty milliwatts at the still, a few hundred microwatts at the cold plate, and about twenty microwatts at the mixing chamber. Twenty millionths of a watt is the entire cooling power available at the qubits. A single LED draws a thousand times more.
          </p>
          <p>
            The wires spend those budgets. Every drive line is a coaxial cable running from room temperature to the chip, and it conducts heat onto every plate it passes through: about a milliwatt onto 4 K, microwatts onto the still, tens of nanowatts onto the mixing chamber, with the attenuators fitted along it dissipating more. Every readout line has a cryogenic amplifier at 4 K that dissipates ten milliwatts by itself. Add qubits and the wires add up, and the plate that runs out of budget first caps the machine. With a line per qubit and an amplifier per eight, that plate is 4 K and the number is about a thousand lines. This is the wiring wall, and it is why a thousand qubit machine in 2026 is several refrigerators, not one.
          </p>
        </Prose>
        <Figure id="fridge" label="The stack, and what the wires cost it"
          caption="Each bar is a plate's heat load against its cooling power. Add qubits and watch which plate fills first; it is 4 K, and it fills near a thousand lines. Then give each qubit two or three lines, as a tunable qubit needs, and watch the wall arrive sooner.">
          <FridgeBudget />
        </Figure>
        <Row>
        <RealWorld title="What is actually in the can">
          <p>Between the plates, besides the coaxial lines, sit the attenuators (part 3), circulators and isolators that let signals travel one way, low pass filters that block infrared, and the parametric amplifiers of part 4. Around the chip is a magnetic shield and often a radiation shield with a black inner coating, because a stray infrared photon breaks Cooper pairs and shortens T1. The whole assembly is about the size of a person and takes a day to cool from room temperature.</p>
        </RealWorld>
        <Takeaway>Five plates, each with a fixed power. Twenty microwatts at the bottom. Every wire spends a little on every plate; 4 K fills first, near a thousand lines. Beyond that you build another fridge.</Takeaway>
        </Row>
        <SelfCheck question="A team switches from fixed frequency qubits to tunable ones with tunable couplers, three lines per qubit instead of one. How many qubits fit in the same fridge?" answer="About a third as many. The 4 K load is dominated by the line count, and three lines per qubit reaches the same load at a third of the qubits. This is a real trade Google and IBM made differently: Google's tunable lattice buys collision immunity at the cost of wires, IBM's fixed heavy hex buys wires at the cost of connectivity." />
      </Part>
      )}

      {/* 03 */}
      {show('part-pulse') && (
      <Part id="part-pulse" index={3} eyebrow="A matrix is a pulse" title="How a gate reaches the chip, and what it is when it gets there"
        lede="Every gate in this course has been a matrix. Physically it is a burst of microwaves, tens of nanoseconds long, that has travelled through a million-fold attenuator.">
        <Prose>
          <p>
            A single qubit gate begins as a number in a program and becomes a microwave pulse at the qubit's frequency, shaped by an arbitrary waveform generator in a rack at room temperature. Applied on resonance, the pulse rotates the qubit's state at a rate called the Rabi frequency Ω, set by the pulse amplitude: tens of megahertz is typical. The angle of rotation is 2πΩ times the duration. A pulse that rotates by π is an X gate; by π/2, the rotation inside a Hadamard. A 25 MHz drive for 20 nanoseconds is a π pulse. That is what the matrix is.
          </p>
          <p>
            Two things stand between the rack and the chip. The first is thermal noise: a coaxial cable is a pipe for blackbody radiation as well as for pulses, and a cable from a 300 K room would deliver hundreds of thermal photons to a qubit that part 1 said must see none. So the line carries attenuators, typically 20 dB at 4 K, 20 dB at the cold plate and 20 dB at the mixing chamber. Each divides the radiation coming down by a hundred and re-emits at its own, colder, temperature. After 60 dB the qubit sees a few thousandths of a photon, an effective temperature near 40 mK. The price is that the pulse leaving the rack must be a million times stronger than the one that arrives, and the attenuators dissipate that heat onto the plates.
          </p>
          <p>
            The second is leakage. A shorter pulse is a broader one in frequency, and once its width approaches the anharmonicity, 250 MHz away, it drives the 1 to 2 transition as well as 0 to 1 and the qubit leaks out of its two levels. A square 10 nanosecond pulse loses percent-level population that way. The cure is pulse shaping: adding a small quadrature component that cancels the leakage, a technique called DRAG, cuts it by a hundred and is why 20 nanosecond gates with 99.9 percent fidelity are routine. Two qubit gates are the same idea at lower speed, a few hundred nanoseconds of drive on a coupler or a cross resonance tone, and it is their errors that dominate every circuit.
          </p>
        </Prose>
        <Figure id="rabi" label="Amplitude times duration is the angle"
          caption="Left, the rotation the pulse produces on the Bloch sphere. Right, the pulse envelope and its knobs. Find the π pulse; then shorten it and watch leakage rise; then switch DRAG on and watch it fall a hundredfold.">
          <RabiPulse />
        </Figure>
        <Row>
        <Trap claim="A gate is applied instantly." truth="A gate is a pulse with a length, and the length is set by the anharmonicity: shorter than about 4/|α| and the pulse cannot tell 0→1 from 1→2. Twenty nanoseconds is not a limitation of the electronics. It is a limitation of the qubit's own ladder." />
        <Takeaway>A gate is Ω × t: amplitude and duration. Attenuators along the line keep room temperature's photons off the chip at the cost of a million-fold stronger drive. Leakage caps the speed, and pulse shaping buys most of it back.</Takeaway>
        </Row>
      </Part>
      )}

      {/* 04 */}
      {show('part-readout-chain') && (
      <Part id="part-readout-chain" index={4} eyebrow="The first stage decides" title="Bringing a few photons back up through fifty kelvin of noise"
        lede="The readout tone that leaves the chip is a handful of microwave photons. Every amplifier between it and the rack adds noise, and only the first one matters.">
        <Prose>
          <p>
            Chapter 2 read the qubit by bouncing a weak tone off its resonator and measuring the phase of what came back. That tone, on the way out of the chip, is a few photons at 7 GHz: femtowatts. Nothing at room temperature can measure it directly, so it is amplified in stages on the way up. The rule for a chain of amplifiers is simple and merciless. Whatever noise the first stage adds is amplified along with the signal by every stage after it. Whatever the later stages add is divided by all the gain in front of them. The first amplifier sets the noise of the whole chain.
          </p>
          <p>
            For twenty years the first stage was a cryogenic transistor amplifier at 4 K, a HEMT, with a noise temperature of a few kelvin. At 7 GHz two kelvin is six photons of noise added to a signal of five. The readout worked, but slowly: many microseconds of integration to average the noise down. The change came with parametric amplifiers, Josephson junction circuits mounted at the mixing chamber that amplify by pumping a nonlinear inductance. They add the minimum quantum mechanics permits, half a photon, and with 20 dB of their gain in front, the HEMT's six photons become six hundredths. Signal to noise doubles; the readout error at one microsecond falls from over ten percent to under one. Every processor with single shot readout you have heard of has one of these, a JPA or a travelling wave TWPA, on every readout line.
          </p>
          <p>
            The signal then passes the HEMT, more amplifiers at room temperature, a mixer that brings it down to a few hundred megahertz, and a digitiser, and a small FPGA program integrates the phase and compares it to a threshold. Within a microsecond of the pulse leaving the chip, a bit is in a register in the rack. Feed that bit back into the next pulse and you have the conditional operation that error correction, chapter 4 of Level 4, depends on.
          </p>
        </Prose>
        <Figure id="amps" label="Noise referred to the chip"
          caption="The chain from the chip up: parametric amplifier at the mixing chamber, HEMT at 4 K, room temperature stages. Each stage's added noise, divided by the gain in front of it, sums to the noise the chip effectively sees. Untick the parametric amplifier and watch the readout error at one microsecond jump; lengthen the integration to buy it back and read what it costs.">
          <AmplifierChain />
        </Figure>
        <Row>
        <RealWorld title="The symmetry with part 3">
          <p>Going down, room temperature's noise is fought with attenuators, which throw away signal and noise alike and rely on the pulse being strong. Coming up, the signal is a few photons and cannot be thrown away, so noise is fought with gain: get above the noise floor as early and as quietly as possible. Attenuation at the top, amplification at the bottom, and in both directions the stage nearest the chip decides.</p>
        </RealWorld>
        <Takeaway>Noise referred to the input is the first amplifier's noise plus everyone else's divided by the gain in front. A half photon parametric amplifier at 15 mK versus a six photon HEMT at 4 K is the difference between a one microsecond readout and a ten microsecond one.</Takeaway>
        </Row>
        <SelfCheck question="A readout chain has a parametric amplifier with 20 dB gain and 0.5 photons of noise, then a HEMT with 6 photons. If the parametric amplifier's gain is turned down to 10 dB, what happens to the noise the chip sees?" answer="It rises from about 0.56 photons to about 1.1: the HEMT's six photons are now divided by 10 instead of 100, adding 0.6 instead of 0.06. Signal to noise falls by about a third and the readout error at fixed time roughly triples. Gain in the first stage is what protects you from everything after it." />
      </Part>
      )}

      {/* 05 */}
      {show('part-machine') && (
      <Part id="part-machine" index={5} eyebrow="The whole machine" title="What a quantum computer is, and where it stops"
        lede="Put the five chapters together and read a photograph of one. Then the lab: design the machine and watch four verdicts fight.">
        <Prose>
          <p>
            You can now read the photograph. The gold chandelier is the refrigerator with its vacuum cans off: five plates, warm to cold from top to bottom, hung with coaxial lines carrying attenuators on the way down and circulators, parametric amplifiers and HEMTs on the way up. The chip is a few centimetres square in a copper and aluminium box on the bottom plate, inside a magnetic shield. Beside the fridge stand the racks: an arbitrary waveform generator channel per line, mixers to move pulses to 5 GHz, digitisers on the return, FPGAs holding the timing and the readout thresholds, and a computer that turns a circuit into a schedule of pulses. By volume and by cost the racks are most of the machine.
          </p>
          <p>
            And you can see where it stops. The 4 K plate caps the line count near a thousand. Every attenuator, amplifier and coaxial line is assembled by hand. Each new qubit is a new channel of electronics at a few thousand dollars. Three responses are being built at once: multiplexing, sending several qubits' pulses down one line at different frequencies; cryogenic control chips at 4 K that generate pulses inside the fridge from a few digital lines, Intel's Horse Ridge being the first; and modularity, linking several fridges each holding a few hundred qubits, which is what IBM's System Two is. None is finished. The link between two fridges without losing the quantum state is one of the open problems of the field.
          </p>
          <p>
            Every other platform in this track has its own version of this chapter. An ion trap's room is a vacuum chamber and dozens of stabilised lasers; a neutral atom array's is the same plus a spatial light modulator; a photonic machine's is a rack of fibre and detectors that themselves need a fridge. The qubit is never the machine. The machine is the room built around it, and the room is where the engineering and the cost live.
          </p>
        </Prose>
        <Row>
        <RealWorld title="Numbers for the room, as ranges">
          <p>Dilution refrigerator: 10 to 15 mK base, 10 to 30 µW of cooling at the mixing chamber, one to two days to cool down, roughly a million dollars for a large one. Lines: 1 to 3 per qubit plus one readout per 4 to 10 qubits, about 60 dB of attenuation each, 1 mW per line and 10 mW per HEMT at 4 K. Pulses: 20 to 50 ns single qubit, 100 to 500 ns two qubit, 99.9 and 99.5 percent typical fidelities. Readout: 0.5 to 2 µs at 98 to 99.5 percent with a parametric amplifier. Wiring wall: about a thousand lines per fridge in 2024 to 2026.</p>
        </RealWorld>
        <Takeaway>The machine is the room. Five plates, a wire per qubit, an amplifier per readout, a rack channel per line, and a wall near a thousand lines that multiplexing, cryogenic control and modularity are each trying to move.</Takeaway>
        </Row>
        <ChapterExit label="Where this leaves you" lede="The hardware track ends here. You can read a device, a chip, a trap, a defect and a refrigerator as sets of decisions with numbers attached."
          settled={[
            'A 5 GHz photon is 0.24 K. 15 mK exists to make the qubit environment empty of them.',
            'A fridge is five plates with fixed powers. Wires spend them; 4 K fills first, near a thousand lines.',
            'A gate is Ω × t. Attenuators keep the room off the chip at the price of a million-fold drive. Leakage caps speed; DRAG buys it back.',
            'The first amplifier decides the readout: half a photon at 15 mK versus six at 4 K.',
            'The machine is the room, and the room is where the cost, the engineering, and the open problems live.',
          ]}
          deferred={[
            'A browser chip designer on top of the transmon lab: draw pads and junctions, read out EJ, EC and the coupling map.',
            'Level 4: what it costs to run Shor on this machine, and how error correction pays that cost.',
          ]} />
      </Part>
      )}
    </ChapterRoot>
  )
}

import SectionRail from '../SectionRail.jsx'
import {
  ChapterRoot, ChapterCover, Part, Prose, Figure, RealWorld, Trap, Takeaway, Worked, SelfCheck, ChapterExit, Split, Row,
} from './Chapter.jsx'
import { chapterPagesFor, partIdsOnPage } from './chapterPages.js'
import NvLevels from './figures/NvLevels.jsx'
import OdmrSpectrum from './figures/OdmrSpectrum.jsx'
import SpinBath from './figures/SpinBath.jsx'
import ProtonSensing from './figures/ProtonSensing.jsx'
import './chapters.css'

/**
 * Diamond and the Solid State Spins, the fourth hardware chapter.
 *
 * The NV centre is the one qubit in this track a reader could run on a lab
 * bench, and the one whose best use is not computing. The chapter is built
 * around that: what the defect is and how it is made, how green light reads
 * a spin, why the same measurement is a magnetometer, where its coherence
 * comes from and goes, what it senses and how it networks. Silicon spins
 * and the other solid state spins close it as the platforms that share the
 * material logic and made the opposite bet: scale over perfection.
 *
 *  - The defect and its making come first because a reader who knows a
 *    defect is placed by chance already understands why this platform
 *    leads sensing and trails counting.
 *  - ODMR is one figure for two ideas, readout and sensing, because on the
 *    NV they are literally one curve.
 *  - Coherence is a three knob figure (bath, pulses, temperature) so the
 *    reader sees one defect span microseconds to hours.
 *  - Sensing gets the worked example: one proton, 5 nm, how long.
 *
 * All numbers come from figures/nvMath.js; the two models in it say so.
 */

const FIGURES = ['levels', 'odmr', 'bath', 'proton']

const RECORD = [
  { k: 'Assumes', v: 'Hardware chapter 1: a spin as a qubit, and why atoms are identical while fabricated qubits are not.' },
  { k: 'Reading', v: 'Five short pages, about 35 minutes, plus the magnetometer lab' },
  { k: 'Figures', v: '4, all of them live' },
  { k: 'Practice', v: 'One field read off an ODMR spectrum, one proton detection timed, one self check per part' },
  { k: 'Ends with', v: 'A sensor design lab and a six question check' },
]

export default function DiamondAndSpinQubits({ page = 0 }) {
  const pages = chapterPagesFor('diamond_and_spin_qubits')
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
          <p className="chapter-page-open-eyebrow">Diamond and the Solid State Spins · Page {pages.indexOf(current) + 1} of {pages.length}</p>
          <h1 className="chapter-page-open-title">{current.title}</h1>
          <p className="chapter-page-open-lede">{current.lede}</p>
        </header>
      )}

      {isFirstPage && (
      <ChapterCover
        eyebrow="Hardware · Chapter 4"
        title="Diamond and the Solid State Spins"
        lede="One missing carbon atom, next to a nitrogen, inside the stiffest and purest crystal there is. That defect holds a spin that keeps its state at room temperature, can be read with a green torch and a camera, and feels the magnetic field of a single proton a few nanometres away. It is the qubit you could run on a bench, and its best job is not computing. This chapter is what it is, how it is made, what it senses, how it networks, and why the spins in silicon made the opposite bet."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Describe the NV centre's structure, its energy levels, and the two steps that make one.</li>
            <li>Explain ODMR and read a magnetic field off a spectrum using γ = 28 MHz per mT.</li>
            <li>Say what sets T2*, T2 and T1 in diamond, and which one temperature changes.</li>
            <li>Estimate how long an NV needs to detect a given field, and say why depth matters as the sixth power.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-defect') && (
      <Part id="part-defect" index={1} eyebrow="A hole and a stranger" title="The defect: a nitrogen next to a missing carbon"
        lede="Diamond is a lattice of carbon so rigid that a single flaw in it becomes an atom-like system you can address one at a time.">
        <Split>
        <Prose>
          <p>
            Every carbon in diamond is bonded to four neighbours, and the lattice is so stiff that vibrations barely disturb anything sitting inside it. Replace one carbon with a nitrogen and leave the site next to it empty, and you have a nitrogen vacancy centre. The vacancy's dangling bonds trap electrons; in the negatively charged form, the one used for qubits, six electrons arrange into a state with total spin 1. That spin is the qubit, and it sits inside the best vacuum chamber nature makes.
          </p>
          <p>
            A spin 1 has three levels: ms = 0, +1 and −1. In the NV the ms = 0 level lies 2.87 GHz below the other two even with no magnetic field, a property of the defect's shape called the zero field splitting, D. A magnetic field along the defect's axis then splits +1 from −1 by 28 MHz for every millitesla. The qubit is ms = 0 and one of the ±1 levels, driven by microwaves near 2.87 GHz, and that 28 MHz per millitesla is the reason the same qubit is a magnetometer.
          </p>
          <p>
            Making one takes two steps and a good deal of chance. Nitrogen is put into the diamond either during growth or by firing nitrogen ions into the surface, with an energy that sets how deep they stop. Then the crystal is irradiated with electrons to knock carbons out of place, and heated to about 800 °C so the vacancies wander until one finds a nitrogen and sticks. A few percent of the nitrogen ends up as NV centres. Where each one forms is statistical, and that single fact decides the platform's shape: superb qubits, placed by luck.
          </p>
        </Prose>
        <Figure id="levels" label="Three levels and a field"
          caption="The ground state triplet: ms = 0 alone at the bottom, ms = ±1 a fixed 2.87 GHz above it at zero field. Drag the field and the ±1 pair splits by 28 MHz per millitesla. The two dashed arrows are the microwave transitions the next figure measures.">
          <NvLevels />
        </Figure>
        </Split>
        <Row>
        <Trap claim="A defect is a flaw, so it must be noisy." truth="In diamond it is the opposite. The lattice around the defect is so stiff and so pure that the trapped spin sees less disturbance than an atom in most traps. The flaw is the qubit; the perfection is everything around it." />
        <Takeaway>Nitrogen plus a vacancy, six electrons, spin 1, D = 2.87 GHz, γ = 28 MHz per mT. Made by implanting nitrogen and annealing vacancies toward it, so each defect is placed by chance.</Takeaway>
        </Row>
        <SelfCheck question="Why can you not draw an NV centre where you want it, the way you draw a transmon pad?" answer="A transmon is patterned in metal on a surface. An NV is a substitution inside a crystal, made by implanting a nitrogen and hoping a vacancy anneals to it. The nitrogen's landing spot scatters by tens of nanometres and the yield is a few percent, so you find the good defects afterward rather than placing them." />
      </Part>
      )}

      {/* 02 */}
      {show('part-odmr') && (
      <Part id="part-odmr" index={2} eyebrow="Green in, red out" title="Reading the spin with a torch, and reading a field with the same curve"
        lede="Optically detected magnetic resonance: the readout and the sensor are one measurement.">
        <Prose>
          <p>
            Shine green light on the defect and it absorbs it, climbs to an excited state, and falls back emitting red, around 637 nanometres and longer. That happens millions of times a second and a lens collects the red. The trick is that the fall back is not the same for every spin state. From ms = ±1 the excited defect has an extra way down, through a dark intermediate state that emits no red light and lands the spin in ms = 0. So ms = ±1 fluoresces about 30 percent less brightly than ms = 0, and after a few cycles of green the spin is left in ms = 0 whatever it started as. One laser both initialises the qubit and reads it, at room temperature, with a photodiode.
          </p>
          <p>
            Now sweep a microwave across 2.87 GHz while the green is on. Where the microwave matches a spin transition it drives the defect into ms = ±1 and the red dims. Plot fluorescence against microwave frequency and you see two dips, at D − γB and D + γB. That plot is optically detected magnetic resonance, ODMR, and it is the whole instrument. Read where the dips are and you have read the spin's transition frequencies. Read how far apart they are and you have read the magnetic field along the defect's axis, to a precision set by how narrow the dips are.
          </p>
          <p>
            Three numbers set that precision: the linewidth Δν of the dip, the contrast C, and the photon rate R you collect. The smallest field you can resolve in one second is about Δν / (γ C √R). A single defect with a linewidth of a megahertz, 30 percent contrast and a hundred thousand photons a second reaches a few hundred nanotesla per root hertz. A dense ensemble of a billion defects in a millimetre of diamond reaches picotesla, and that is a magnetometer that reads a heartbeat through a shirt.
          </p>
        </Prose>
        <Figure id="odmr" label="Two dips, one instrument"
          caption="Red fluorescence against microwave frequency, with the two dips at D ± γB. Move the field and they separate; the labels under the dips are the field read back. The four sliders are the terms of the shot noise sensitivity; narrow, deep and bright is a good magnetometer.">
          <OdmrSpectrum />
        </Figure>
        <Worked title="Read a field off a spectrum" question="An ODMR spectrum shows dips at 2.758 GHz and 2.982 GHz. What field is the defect in?"
          steps={[
            { do: 'The dips sit at D − γB and D + γB, so their separation is 2γB = 2.982 − 2.758 = 0.224 GHz = 224 MHz.', why: 'D drops out of the difference. You do not need to know it precisely.' },
            { do: 'γ = 28.02 MHz per mT, so B = 224 / (2 × 28.02) = 4.0 mT.', why: 'This is the field component along the defect axis; a field at an angle reads lower.' },
          ]}
          answer="4.0 mT along the NV axis. The centre of the two dips, 2.870 GHz, checks against D and tells you the temperature has not shifted it." />
        <Takeaway>Green light pumps the spin to ms = 0 and reads it: ms = ±1 is 30 percent dimmer. Sweep a microwave and the two dips are the spin's transitions and the field's value. Sensitivity is Δν / (γ C √R).</Takeaway>
      </Part>
      )}

      {/* 03 */}
      {show('part-coherence') && (
      <Part id="part-coherence" index={3} eyebrow="Microseconds to hours" title="Where diamond coherence comes from and where it goes"
        lede="Three times, three causes, and only one of them cares about temperature.">
        <Prose>
          <p>
            Diamond is 98.9 percent carbon 12, which has no nuclear spin, and 1.1 percent carbon 13, which does. Around any defect a few hundred of those ¹³C nuclei sit within a few nanometres, each a tiny magnet flipping slowly. Together they produce a wandering magnetic field of a few microtesla that the NV's transition frequency follows, and the qubit loses track of its phase in a couple of microseconds. That is T2*, and in natural diamond the ¹³C bath owns it.
          </p>
          <p>
            Two things recover it. The first is to grow the diamond from isotopically purified carbon: at 0.01 percent ¹³C the bath is a hundred times thinner and T2* is hundreds of microseconds. The second is dynamical decoupling: a train of microwave π pulses flips the spin repeatedly so the slow bath field averages away. A single echo pulse buys a factor of tens; hundreds of pulses buy more, growing roughly as the two thirds power of the count. What stops it is T1, the time for the spin itself to relax.
          </p>
          <p>
            T1 is phonons. At room temperature lattice vibrations flip the spin in about six milliseconds. Phonons freeze out steeply with temperature, as the fifth power, so by liquid helium temperatures T1 is hours. That is the one place cooling enters this chapter: a room temperature NV is a fine sensor and a poor memory, a 4 kelvin NV with decoupling holds a superposition for a second, the 2018 record, and holds a stored state in a nearby ¹³C nucleus for a minute. Sensing does not need the cold. Networking does.
          </p>
        </Prose>
        <Figure id="bath" label="Three times, three knobs"
          caption="T2* against the ¹³C fraction, T2 against decoupling pulses, T1 against temperature, all on one log axis from a microsecond to an hour. Purify the carbon and T2* jumps; add pulses and T2 climbs until it hits T1; cool the crystal and T1 leaves the chart. Models fit to published devices, good to a factor of two.">
          <SpinBath />
        </Figure>
        <Row>
        <RealWorld title="The nuclear spins are a register, not only a nuisance">
          <p>The same ¹³C nuclei that dephase the electron can be addressed one by one through it, because each sits at a different distance and so has a different coupling. Delft's 2019 experiment controlled ten of them around one NV as a ten qubit register with coherence over a minute, using the electron as the bus and the nuclei as the memory. The bath is the problem in a natural diamond and the resource in a designed one.</p>
        </RealWorld>
        <Takeaway>T2*: the ¹³C bath, fixed by purity. T2: what pulses recover, up to T1. T1: phonons, so temperature, from milliseconds warm to hours cold. Sensing lives in the first two at room temperature; networking needs the third.</Takeaway>
        </Row>
        <SelfCheck question="A group cools its NV from 300 K to 4 K and sees no improvement in its DC magnetometer. Why not, and what did improve?" answer="The DC sensitivity is set by the ODMR linewidth, which the ¹³C bath sets through T2*, and the bath does not care about temperature. What improved is T1, from milliseconds to hours, which a memory or a network node needs and a DC sensor does not." />
      </Part>
      )}

      {/* 04 */}
      {show('part-uses') && (
      <Part id="part-uses" index={4} eyebrow="What it is for" title="Sensing at the nanoscale and networking across a city"
        lede="Two jobs where a handful of perfect qubits beats a thousand adequate ones.">
        <Split lean>
        <Prose>
          <p>
            A magnetic field falls as the cube of distance, so a sensor that can be placed nanometres from its target sees fields nothing else can. An NV five nanometres below a diamond surface feels about ten nanotesla from a single proton sitting on that surface. With a sensitivity of a few hundred nanotesla per root hertz that is an hour of averaging; with a better lens and a purer crystal, seconds. This is nanoscale nuclear magnetic resonance, and it has detected the protons in a single protein. Put the diamond on the tip of a scanning probe and the same defect maps the magnetic texture of a material atom layer by atom layer. Put a billion of them in a bulk crystal and they read the currents in a beating heart or a firing nerve without contact. None of this needs cooling, vacuum or a cleanroom, which is why NV magnetometers are already commercial instruments while NV computers are not.
          </p>
          <p>
            The second job is networking. The NV emits red photons that carry its spin state, and two defects in different laboratories can be entangled by sending those photons to a beam splitter between them and measuring. Delft did this across 1.3 kilometres in 2015, in the experiment that closed the loopholes on Bell's theorem, linked three nodes into a small network in 2021, and by 2024 had entangled two NVs through 25 kilometres of deployed telecom fibre under the city. The nuclear spin register from part 3 is the memory each node needs while photons are in flight. The rate is slow, tens of entangled pairs a second, and the photons need frequency conversion to survive fibre. But the pieces exist, which is more than any other platform can say about a quantum network.
          </p>
        </Prose>
        <Figure id="proton" label="One defect, one proton, how long"
          caption="An NV at a chosen depth under the surface, a proton on top. The field falls as the cube of the depth and the averaging time to see it as the sixth power. Slide the depth from 5 nm to 20 nm and watch seconds become hours: this is why shallow implantation is the whole craft of NV sensing.">
          <ProtonSensing />
        </Figure>
        </Split>
        <Worked title="Time to see a proton" question="A single proton sits on the surface 5 nm above an NV. The sensor reaches 300 nT per root hertz. How long to detect it at three sigma?"
          steps={[
            { do: 'Field of a proton: μ0 μp / (4π d³) = 10⁻⁷ × 1.41 × 10⁻²⁶ / (5 × 10⁻⁹)³ = 1.1 × 10⁻⁸ T, about 11 nT.', why: 'A dipole field. The cube is the point.' },
            { do: 'Averaging time: (3 η / B)² = (3 × 300 / 11)² s ≈ 6700 s.', why: 'Shot noise averages down as the square root of time, so the time goes as the square of the ratio.' },
            { do: 'Nearly two hours. At 20 nm the field is 64 times smaller and the time 4096 times longer: months.', why: 'Sixth power in depth. Two hours at 5 nm is a real experiment; the same at 20 nm is not.' },
          ]}
          answer="About two hours at 300 nT/√Hz. Ten times more photons cuts it to twelve minutes; a purified diamond cuts it again. Or move the defect closer." />
        <Takeaway>Nanometre proximity beats raw sensitivity: 1/d³ in the field, 1/d⁶ in the time. Diamond leads nanoscale sensing for that reason, and leads networking because its photons carry its spin and its nuclei remember.</Takeaway>
      </Part>
      )}

      {/* 05 */}
      {show('part-silicon') && (
      <Part id="part-silicon" index={5} eyebrow="The opposite bet" title="Spins in silicon, and the other solid state spins"
        lede="Same physics, a spin in a crystal. A different wager: give up the room temperature and the perfect isolation, and build it in the fab that makes everything else.">
        <Prose>
          <p>
            A spin qubit in silicon is the spin of one electron, or one nucleus, held in the same material and by the same tools as a transistor. In a quantum dot, gate electrodes on top of a silicon chip pinch off a puddle of electrons until exactly one remains, at a temperature below a kelvin; its spin is the qubit, driven by microwaves or by shaking the electron in a magnetic field gradient, read by converting the spin to a charge that a nearby transistor senses. The donor version puts a single phosphorus atom into the silicon and uses its electron and its nucleus. The 1998 proposals that started this, from Loss and DiVincenzo for dots and from Kane for donors, made the argument in one line: if it works, it scales the way chips do.
          </p>
          <p>
            Silicon has the same isotope trick as diamond. Natural silicon is 4.7 percent silicon 29, which has a nuclear spin; purify it to silicon 28 and the electron spin's coherence goes from microseconds to tens of milliseconds, and a phosphorus nuclear spin holds for half a minute. Single qubit gates pass 99.9 percent and two qubit gates reached 99.5 percent in 2022 in three laboratories at once. Intel has made a twelve qubit chip on a standard 300 millimetre production line, and the dots have been run at 1 kelvin rather than 10 millikelvin, which would make the refrigerator ten times simpler. The difficulty is the one chapter 1 named: every dot sits in a slightly different local environment, so every qubit has a slightly different frequency and a slightly different response, and calibrating a dozen has taken the field a decade.
          </p>
          <p>
            The family is wider. Divacancies in silicon carbide behave like NV centres in a wafer the semiconductor industry already grows. Rare earth ions such as erbium in a crystal emit at the telecom wavelength fibres carry, which diamond does not, and hold nuclear spin memories for hours. Each is a spin in a lattice, read optically or electrically, and each occupies a different point on the trade this whole chapter has been about: place it by chance and get isolation, or place it by design and get scatter.
          </p>
        </Prose>
        <Row>
        <RealWorld title="Numbers from the record devices, as ranges">
          <p>NV centres: T2 of a second at 3.7 K with decoupling (2018), a ten qubit nuclear register with coherence over a minute (2019), entanglement over 25 km of deployed fibre (2024), single NV DC sensitivity of hundreds of nT/√Hz, ensembles at pT/√Hz. Silicon spins: two qubit fidelity 99.5 percent (2022), electron T2 tens of milliseconds in ²⁸Si, donor nuclear T2 about 30 seconds, 12 qubits on a 300 mm line (2023), operation at 1 K demonstrated. All figures are best reported values, not products.</p>
        </RealWorld>
        <Takeaway>A spin in a crystal is the shared idea. Diamond places it by chance and gets room temperature isolation, so it senses and networks. Silicon places it by design and gets fabrication scatter, so it scales slowly toward a processor. Both purify their isotopes for the same reason.</Takeaway>
        </Row>
        <ChapterExit label="Where this leaves you" lede="Four kinds of qubit, each read as a set of decisions. The last chapter is the room they all need."
          settled={[
            'An NV is a nitrogen beside a vacancy: spin 1, D = 2.87 GHz, γ = 28 MHz per mT, made by implanting and annealing, so placed by chance.',
            'Green in, red out: ms = ±1 is 30 percent dimmer. ODMR reads the spin and the field on one curve; sensitivity is Δν / (γ C √R).',
            'T2* is the ¹³C bath, T2 is what pulses recover, T1 is phonons. Only T1 cares about temperature.',
            'Proximity beats sensitivity: 1/d³ in field, 1/d⁶ in time. Diamond leads nanoscale sensing and quantum networking.',
            'Silicon spins share the physics and the isotope trick, and bet on the fab instead of the isolation.',
          ]}
          deferred={[
            'Why 15 millikelvin, how a dilution refrigerator gets there, and how a microwave pulse reaches the chip through it. Chapter 5.',
          ]} />
      </Part>
      )}
    </ChapterRoot>
  )
}

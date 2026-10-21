import SectionRail from '../SectionRail.jsx'
import {
  ChapterRoot, ChapterCover, Part, Prose, Figure, RealWorld, Trap, Takeaway, Worked, SelfCheck, ChapterExit, Split, Row,
} from './Chapter.jsx'
import { chapterPagesFor, partIdsOnPage } from './chapterPages.js'
import JunctionFab from './figures/JunctionFab.jsx'
import ReadoutCoupling from './figures/ReadoutCoupling.jsx'
import HeavyHexLattice from './figures/HeavyHexLattice.jsx'
import T1Budget from './figures/T1Budget.jsx'
import './chapters.css'

/**
 * How a Superconducting Chip Is Made, the second hardware chapter.
 *
 * Chapter 1 ended with a transmon as two energies. This chapter is about the
 * object: how the junction that sets EJ is actually evaporated, how the qubit
 * is read without being touched, why the wiring diagram looks the way it
 * does, and where the lifetime goes. It is ordered by the fabrication and
 * operation of one real chip rather than by physics topic, because the
 * question a reader brings is "what is in the box", and the honest answer is
 * a sequence of engineering decisions, each with a number attached.
 *
 *  - The junction comes first because it is the only part made to nanometre
 *    tolerance and the only part whose number cannot be trimmed later.
 *  - Readout comes second because a qubit you cannot read is not a qubit,
 *    and the dispersive shift is the single most reused idea on the chip.
 *  - Heavy hex is third: it is a decision that looks like a loss (fewer
 *    neighbours) and is actually a yield calculation. The reader re-rolls a
 *    wafer and counts collisions.
 *  - Lifetime is fourth, as a budget rather than a number, because that is
 *    how the people who improve it think about it.
 *  - The last part reads a real chip's calibration, which is the lab.
 *
 * Every figure reads its numbers from figures/scMath.js. Hardware figures are
 * ranges for 2023 to 2026 devices and the prose says so.
 */

const FIGURES = ['junction', 'readout', 'lattice', 't1budget']

const RECORD = [
  { k: 'Assumes', v: 'Hardware chapter 1: a transmon as EJ and EC, and what anharmonicity is for.' },
  { k: 'Reading', v: 'Five short pages, about 35 minutes, plus the chip map' },
  { k: 'Figures', v: '4, all of them live' },
  { k: 'Practice', v: 'One junction sized by hand, one T1 budget added up, one self check per part' },
  { k: 'Ends with', v: 'A real calibration map and a six question check' },
]

export default function SuperconductingChip({ page = 0 }) {
  const pages = chapterPagesFor('superconducting_chip')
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
          <p className="chapter-page-open-eyebrow">How a Superconducting Chip Is Made · Page {pages.indexOf(current) + 1} of {pages.length}</p>
          <h1 className="chapter-page-open-title">{current.title}</h1>
          <p className="chapter-page-open-lede">{current.lede}</p>
        </header>
      )}

      {isFirstPage && (
      <ChapterCover
        eyebrow="Hardware · Chapter 2"
        title="How a Superconducting Chip Is Made"
        lede="Chapter 1 gave you a transmon as two numbers. This chapter is the object those numbers describe: a nanometre of oxide evaporated under a stencil, a resonator that reads the qubit from two gigahertz away, a lattice shaped by a yield calculation, and a lifetime that is a budget rather than a property. By the end you can look at a real chip's calibration and know what each number cost."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Describe how a Josephson junction is evaporated, and size one from its room temperature resistance.</li>
            <li>Explain dispersive readout: why the resonator is detuned, what χ is, and what the Purcell effect costs.</li>
            <li>Say why heavy hex beats a square lattice for fixed frequency qubits, with a collision count.</li>
            <li>Add up a T1 budget from its loss channels, and say why T2 cannot exceed 2T1.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-junction') && (
      <Part id="part-junction" index={1} eyebrow="A nanometre of oxide" title="The qubit is made by evaporating aluminium twice"
        lede="Everything on the chip is ordinary lithography except one part, and that part is made to a tolerance of a few atoms.">
        <Split>
        <Prose>
          <p>
            A transmon chip is a wafer of sapphire or silicon with a thin film of aluminium on it. The capacitor pads, the resonators and the wiring are all patterned from that film by the same lithography that makes any microchip, at sizes of tens of micrometres, and nothing about them is delicate. The junction is different. It is two films of aluminium with about one nanometre of aluminium oxide between them, and it is made by a trick rather than by drawing.
          </p>
          <p>
            The trick is called shadow evaporation. A layer of resist is patterned with a narrow bridge left hanging over a gap. Aluminium is evaporated onto the wafer from one side, so the bridge casts a shadow and the film has a break in it. The chamber is then filled with a little oxygen for a few minutes, and the exposed aluminium grows a skin of oxide about a nanometre thick. Then aluminium is evaporated again from the other side. The second film lands shifted, and it overlaps the first only in the strip under the bridge. That overlap is the junction: metal, one nanometre of oxide, metal.
          </p>
          <p>
            The junction's area sets its critical current, at roughly one microamp per square micrometre, and the critical current sets EJ. A junction 150 nanometres on a side gives about 22 nanoamps and an EJ near 11 GHz. Change the side by 20 nanometres and the qubit frequency moves by a few hundred megahertz. No other feature on the chip is this sensitive, and it cannot be adjusted once the chip is cold, which is why the fab measures every junction at room temperature before deciding which chips to cool.
          </p>
        </Prose>
        <Figure id="junction" label="Two evaporations, one overlap"
          caption="Step through the four stages. The first film (light) is shadowed by the bridge; oxide (thin line) grows on it; the second film (dark) lands offset and overlaps only under the bridge, where the red box marks the junction. Then drag the junction side and watch Ic, the room temperature resistance and EJ follow the area.">
          <JunctionFab />
        </Figure>
        </Split>
        <Worked title="Size a junction from a multimeter" question="A finished junction reads 10 kΩ at room temperature. What EJ will the qubit have?"
          steps={[
            { do: 'Ic × Rn = πΔ/2e. For aluminium, Δ is about 180 µeV, so the product is about 0.28 mV.', why: 'Ambegaokar and Baratoff, 1963. It depends only on the superconductor, not on the junction.' },
            { do: 'Ic = 0.28 mV / 10 kΩ = 28 nA.', why: 'A room temperature resistance is a cold critical current in disguise.' },
            { do: 'EJ = 0.497 GHz per nA × 28 nA = 14 GHz.', why: 'The chapter 1 conversion. Nothing about the capacitor has entered.' },
          ]}
          answer="About 14 GHz. With a typical 80 fF pad (EC ≈ 240 MHz) that is a 5.0 GHz qubit. The fab knows this before the chip sees a refrigerator." />
        <Row>
        <Trap claim="The whole chip is nanotechnology." truth="Only the junction is. The pads and wires are tens of micrometres across, visible in an optical microscope. A transmon chip is a normal microchip with one nanometre-scale feature per qubit, and that feature is where all the variation comes from." />
        <Takeaway>Two evaporations at two angles through one stencil, oxide grown in between. The overlap is the junction, its area is Ic, and Ic × Rn is fixed by aluminium at 0.28 mV, so a multimeter reads EJ.</Takeaway>
        </Row>
      </Part>
      )}

      {/* 02 */}
      {show('part-readout') && (
      <Part id="part-readout" index={2} eyebrow="Reading without touching" title="A resonator two gigahertz away tells you the state"
        lede="The qubit is never measured directly. A strip of metal next to it changes pitch depending on the qubit's state, and a weak tone listens.">
        <Prose>
          <p>
            Next to every qubit is a readout resonator: a quarter wavelength strip of aluminium, a few millimetres long, that rings at 6 to 7 GHz. It is coupled to the qubit through a small capacitance, with a coupling strength g of 50 to 100 MHz, and it is deliberately tuned 1 to 2 GHz away from the qubit. That detuning, written Δ, is the whole idea.
          </p>
          <p>
            On resonance the qubit and the resonator would swap energy back and forth, and the qubit's state would leak into the resonator. Detuned, they cannot exchange energy. What remains is a shift: the resonator's frequency moves by a small amount χ, up when the qubit is in one state and down when it is in the other. Send a weak microwave tone at the resonator, look at the phase of what comes back, and you have read the qubit without its energy going anywhere. The shift is about g² / Δ, times a correction of order EC / Δ that is what makes it small for a transmon; real values are half a megahertz to a megahertz.
          </p>
          <p>
            The cost is called the Purcell effect. The resonator is connected to the outside world so it can be probed, which means the qubit, coupled to the resonator, is connected to the outside world too. It decays through the resonator at a rate that grows with g² and shrinks with Δ². The same two knobs that make readout strong make the qubit short lived. Designers escape by adding a Purcell filter, a second resonator that lets the readout tone through and blocks the qubit's frequency, buying back a factor of 20 to 100 in lifetime.
          </p>
        </Prose>
        <Figure id="readout" label="χ and Purcell, the same two knobs"
          caption="The two peaks are the resonator's response with the qubit in 0 and in 1, 2χ apart. Turn g up or Δ down: the peaks separate (readout gets easier) and the Purcell lifetime falls (the qubit gets shorter). The filter column shows what a Purcell filter buys back.">
          <ReadoutCoupling />
        </Figure>
        <Row>
        <RealWorld title="What a readout looks like">
          <p>The probe tone is a few photons' worth of microwave power, on for about a microsecond. It travels down the fridge, reflects off the resonator, and comes back up through a chain of amplifiers, the first of which is itself a superconducting device sitting at 15 mK. The phase of the returning tone is compared with the phase that went in, and a threshold on that phase is the bit. A good readout is right 99 times in 100, in about a microsecond.</p>
        </RealWorld>
        <Takeaway>Detune the resonator and it cannot take the qubit's energy, only report its state as a shift χ. The same coupling leaks the qubit out through the resonator; a Purcell filter closes that door without closing the readout one.</Takeaway>
        </Row>
        <SelfCheck question="A designer doubles g to get a bigger χ. What happens to the Purcell limited T1 without a filter, and why?" answer="It falls by a factor of four. The Purcell rate scales as (g/Δ)², so doubling g quadruples the rate and quarters the lifetime. The bigger χ came at the price of a shorter qubit, which is why the filter exists." />
      </Part>
      )}

      {/* 03 */}
      {show('part-lattice') && (
      <Part id="part-lattice" index={3} eyebrow="A yield calculation" title="Heavy hex: fewer neighbours, more working chips"
        lede="IBM's chips connect each qubit to only two or three others. That looks like a weakness. It is an answer to a fabrication problem.">
        <Prose>
          <p>
            Part 1 said the junction sets the qubit frequency and cannot be trimmed. Across a wafer the junctions come out slightly different, so a chip designed with every qubit at 5.0 GHz arrives with qubits scattered over a few hundred megahertz. For qubits whose frequency is fixed, that scatter is the problem the lattice has to survive.
          </p>
          <p>
            Two neighbouring qubits collide if their frequencies land too close together, or if one qubit's 0 to 1 transition sits on the other's 1 to 2 transition, an anharmonicity apart. Either way the two qubit gate between them stops working. The chance of a collision on any one coupled pair is fixed by the scatter. The number of collisions on a chip is therefore proportional to the number of coupled pairs, and a square lattice, with four neighbours per qubit, has about twice as many pairs as one with two or three.
          </p>
          <p>
            Heavy hex is a hexagonal lattice with an extra qubit on every edge. Corner qubits have three neighbours, edge qubits have two. Same qubit count, half the collisions, and so a much larger fraction of fabricated chips in which every gate works. IBM took this trade in 2021 and has kept it through the 127 qubit Eagle and the 133 and 156 qubit Herons. The price is real: routing a circuit through a sparser lattice needs more swap gates. The judgement was that a working sparse chip beats a broken dense one.
          </p>
        </Prose>
        <Figure id="lattice" label="Same wafer, two lattices" wide
          caption="Both lattices hold the same qubits with the same random frequency scatter; red edges are collisions (detuning within 40 MHz of zero or of the anharmonicity). Re-roll the fab a few times and compare the counts. Then widen the scatter and watch the square lattice fail first.">
          <HeavyHexLattice />
        </Figure>
        <Row>
        <Trap claim="More connectivity is always better." truth="Only if the connections work. For fixed frequency qubits every extra coupler is another chance of a collision that kills a gate. Heavy hex trades connectivity you would have to route around anyway for gates that reliably exist." />
        <Takeaway>Junction scatter fixes the collision probability per pair. Collisions scale with the number of pairs. Fewer neighbours, fewer pairs, higher yield: heavy hex is a decision about wafers, not about algorithms.</Takeaway>
        </Row>
        <SelfCheck question="Google's Sycamore and Willow chips use a square lattice with four neighbours. How do they avoid the collision problem?" answer="Their qubits are tunable: each transmon has a second junction in a loop, and a small magnetic flux moves its frequency by hundreds of megahertz. Collisions can be steered away from after the chip is cold. The price is a new noise channel, flux noise, which is why tunable qubits typically have shorter T2." />
      </Part>
      )}

      {/* 04 */}
      {show('part-lifetime') && (
      <Part id="part-lifetime" index={4} eyebrow="A budget, not a property" title="Where the lifetime goes"
        lede="T1 is every way energy can leave, added up as rates. Fix the biggest leak and the next one takes over.">
        <Prose>
          <p>
            A transmon's T1, the time for an excitation to decay, is quoted as one number. It is really the sum of several. Each independent loss channel has its own rate, and rates add, so the qubit's total rate is the sum of the parts and its lifetime is always shorter than the shortest channel alone. Three channels carry most of it.
          </p>
          <p>
            Dielectric loss is energy absorbed by defects in the materials, mostly at the surfaces and interfaces of the metal and the substrate. It is described by an internal quality factor Q: a Q of one million at 5 GHz is a T1 of about 30 µs, and every factor of ten in Q is a factor of ten in lifetime. Moving from aluminium on silicon to tantalum on sapphire, and cleaning the interfaces, is what lifted Q from a million toward ten million over the last decade. Purcell loss is part 2's leak through the readout resonator, tamed by a filter. Quasiparticles are stray broken Cooper pairs, produced by heat, cosmic rays and infrared light leaking down the wiring; they set a floor that shielding and better filtering keep lowering.
          </p>
          <p>
            T2, the time a superposition keeps its phase, obeys one hard rule: it cannot exceed 2T1, because losing energy scrambles phase too. Everything else that jitters the qubit frequency, flux noise in tunable qubits, stray photons in the resonator, charge noise for low EJ / EC, lowers T2 below that ceiling. A fixed frequency transmon in 2024 typically has T1 of 100 to 300 µs and a T2 close to T1.
          </p>
        </Prose>
        <Figure id="t1budget" label="Three channels, one lifetime"
          caption="Each bar is the T1 that channel alone would allow; the vertical line is the qubit's actual T1, always to the left of the shortest bar. Raise the materials Q and watch the red bar move to the next channel. Remove the Purcell filter and watch it move back.">
          <T1Budget />
        </Figure>
        <Worked title="Add up a lifetime" question="Dielectric alone would allow 300 µs, Purcell alone 300 µs, quasiparticles alone 600 µs. What is T1?"
          steps={[
            { do: 'Convert each to a rate: 1/300, 1/300 and 1/600 per µs.', why: 'Independent channels add as rates, not as times.' },
            { do: 'Sum: 2/600 + 2/600 + 1/600 = 5/600 per µs.', why: 'Put everything over 600 to add.' },
            { do: 'Invert: T1 = 600/5 = 120 µs.', why: 'Shorter than any single channel. Two equal channels halve the lifetime on their own.' },
          ]}
          answer="120 µs. The tempting answer is 300 µs, the smallest bar. The real lifetime is always below it." />
        <Takeaway>T1 is a sum of rates, so it is shorter than its shortest channel. T2 is at most 2T1 and usually less. Improving coherence is removing the current worst channel and meeting the next.</Takeaway>
      </Part>
      )}

      {/* 05 */}
      {show('part-real-chip') && (
      <Part id="part-real-chip" index={5} eyebrow="What it is for" title="What a superconducting chip is good at, and reading one"
        lede="The platform's shape, who builds it, what the record devices did, and then the lab: a real chip's calibration as a map.">
        <Prose>
          <p>
            Put the chapter together and the platform's shape appears. Fast gates, tens of nanoseconds for one qubit and a few hundred for two, because the qubit couples strongly to its microwave drive. Short coherence, hundreds of microseconds, for the same reason. Fixed wiring set in lithography, which is why the lattice mattered. And a fabrication process that is a normal semiconductor process plus one nanometre-scale step, which is why it scaled from 5 qubits in 2016 to over a thousand on one chip by 2023.
          </p>
          <p>
            That shape decides what it is used for. Superconducting processors are the platform for running deep circuits fast: error correction experiments where a cycle must finish inside the coherence time, and any algorithm where you would rather run a million shots in a minute than a thousand in an hour. Google's 2024 Willow result, a surface code whose logical error fell as the code grew, needed exactly that combination. IBM's Heron processors, with tunable couplers replacing fixed ones, are where most cloud quantum jobs run today. Rigetti, IQM and a dozen groups build the same physics with different choices at every step of this chapter.
          </p>
          <p>
            What it is not for, yet: anything needing a qubit to hold a state for seconds, or a machine you can put in a rack at room temperature. Every processor in this family lives at 15 millikelvin at the bottom of a dilution refrigerator, and chapter 5 is about why.
          </p>
        </Prose>
        <Row>
        <RealWorld title="Numbers from the record devices, as ranges">
          <p>Qubit counts: 127 (IBM Eagle, 2021), 1121 (IBM Condor, 2023, never offered as a product), 156 (IBM Heron r2, 2024), 105 (Google Willow, 2024). Two qubit gate errors on the best devices: 0.1 to 0.5 percent. T1: 100 to 300 µs typical, with individual qubits past a millisecond in research devices. Readout: about a microsecond at 99 percent. Every one of these is a median over a population, and the lab below shows what the population looks like.</p>
        </RealWorld>
        <Takeaway>Strong coupling to the drive is the whole platform: fast gates and short lives from the same fact. Good for deep circuits and error correction cycles, not for holding a state. The chip is a population, and the compiler picks from it every morning.</Takeaway>
        </Row>
        <ChapterExit label="Where this leaves you" lede="You can now read a superconducting chip as a set of decisions. The next chapters change the qubit and then build the room around it."
          settled={[
            'The junction is two evaporations through one stencil, its area is Ic, and Ic × Rn is fixed by the superconductor.',
            'Readout is a detuned resonator shifting by χ. The Purcell leak is the same coupling, and a filter closes it.',
            'Heavy hex is a yield decision: fewer coupled pairs, fewer frequency collisions.',
            'T1 is a sum of rates and T2 is at most twice it. Coherence work is chasing the current worst channel.',
          ]}
          deferred={[
            'Ions and neutral atoms as machines: traps, lasers, and what identical qubits buy. Chapter 3.',
            'Diamond and the solid state spins: how a defect is made and what it senses. Chapter 4.',
            'Why 15 millikelvin, and the wiring that gets a microwave pulse to the chip. Chapter 5.',
          ]} />
      </Part>
      )}
    </ChapterRoot>
  )
}

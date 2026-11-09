import SectionRail from '../SectionRail.jsx'
import LessonLink from '../LessonLink.jsx'
import SeeIn3D from './SeeIn3D.jsx'
import {
  ChapterRoot,
  ChapterPageOpen, ChapterCover, Part, Prose, Figure, RealWorld, Trap, Takeaway, Worked, SelfCheck, ChapterExit, Split, Rail,
} from './Chapter.jsx'
import { useChapterPage } from './useChapterPage.js'
import JunctionFab from './figures/JunctionFab.jsx'
import ReadoutCoupling from './figures/ReadoutCoupling.jsx'
import HeavyHexLattice from './figures/HeavyHexLattice.jsx'
import T1Budget from './figures/T1Budget.jsx'
import HardwareRecap from './figures/HardwareRecap.jsx'
import './chapters.css'

/**
 * How a Superconducting Chip Is Made, the second hardware chapter.
 *
 * Kinds of Qubits ended with a transmon as two energies. This chapter is about
 * the object: how the junction that sets EJ is actually evaporated, how the
 * qubit is read without being touched, why the wiring diagram looks the way
 * it does, and where the lifetime goes. It is ordered by the fabrication and
 * operation of one real chip rather than by physics topic, because the
 * question a reader brings is "what is in the box", and the honest answer is
 * a sequence of engineering decisions, each with a number attached.
 *
 * Five pages, two parts each:
 *  - The junction: how it is made, then how a multimeter reads its EJ.
 *  - Readout: the dispersive shift, then the Purcell leak it brings.
 *  - The lattice: frequency collisions, then heavy hex as the answer.
 *  - Lifetime: T1 as a sum of rates, then T2 and its ceiling.
 *  - The platform's uses, then the chapter on one page.
 *
 * Every figure and every worked number reads from figures/scMath.js and
 * figures/transmonMath.js; SuperconductingChip.test.jsx pins the worked
 * numbers. Hardware figures are ranges for 2023 to 2026 devices and the prose
 * says so.
 */

const FIGURES = ['junction', 'readout', 'lattice', 't1budget']

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="qubit_modalities" />: a transmon as EJ and EC, and what anharmonicity is for.</> },
  { k: 'Figures', v: '4, all of them live' },
  { k: 'Practice', v: 'Four worked examples (a junction, a dispersive shift, a Purcell limit, a T1 budget) and ten self checks' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  {
    claim: 'The junction is two aluminium films with about a nanometre of oxide between them.',
    rests: 'Shadow evaporation: two angles through one stencil, oxidised in between.',
  },
  {
    claim: 'A room temperature resistance tells you the cold EJ.',
    rests: 'Ambegaokar and Baratoff: Ic × Rn ≈ 0.28 mV for aluminium, so 10 kΩ gives 28 nA and 14 GHz.',
  },
  {
    claim: 'The resonator reads the qubit without taking its energy.',
    rests: 'Detuning Δ of 1 to 2 GHz; the resonator shifts by χ ≈ (g²/Δ) × α/(Δ + α), about 0.65 MHz.',
  },
  {
    claim: 'Strong readout coupling shortens the qubit.',
    rests: 'Purcell T1 = (Δ/g)² / κ, about 73 µs unfiltered; a filter multiplies it by 20 to 100.',
  },
  {
    claim: 'Fixed frequency qubits collide when neighbours sit too close in frequency.',
    rests: 'Junction scatter of a few hundred MHz, and a collision band of about 40 MHz around 0 and |α|.',
  },
  {
    claim: 'Heavy hex has fewer coupled pairs than a square lattice of the same size.',
    rests: '50 qubits: 55 pairs in heavy hex against 85 in a square lattice. Collisions scale with pairs.',
  },
  {
    claim: 'T1 is shorter than its shortest loss channel.',
    rests: 'Rates add: 300, 300 and 600 µs channels give 120 µs.',
  },
  {
    claim: 'T2 is at most 2T1.',
    rests: 'Losing the energy also loses the phase; every frequency jitter lowers T2 further.',
  },
]

export default function SuperconductingChip({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('superconducting_chip', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="superconducting_chip"
        title="How a Superconducting Chip Is Made"
        lede="Kinds of Qubits gave you a transmon as two numbers. This chapter is the object those numbers describe: a nanometre of oxide evaporated under a stencil, a resonator that reads the qubit from two gigahertz away, a lattice shaped by a yield calculation, and a lifetime that is a budget rather than a property. By the end you can look at a real chip's calibration and know what each number cost."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Describe how a Josephson junction is evaporated, and size one from its room temperature resistance.</li>
            <li>Explain dispersive readout: why the resonator is detuned, what χ is, and what the Purcell effect costs.</li>
            <li>Say why heavy hex beats a square lattice for fixed frequency qubits, with a pair count.</li>
            <li>Add up a T1 budget from its loss channels, and say why T2 cannot exceed 2T1.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-junction') && (
      <Part id="part-junction" index={1} eyebrow="A nanometre of oxide" title="The junction: aluminium evaporated twice"
        lede="Everything on the chip is ordinary lithography except one part, and that part is made to a tolerance of a few atoms.">
        <Split>
        <Prose>
          <p>
            A transmon chip is a wafer of sapphire or silicon with a thin film of aluminium on it.
            The capacitor pads, the resonators and the wiring are all patterned from that film.
            The patterning is lithography: light or an electron beam draws the shapes into a
            protective layer called resist, and the uncovered metal is etched away. These
            features are tens of micrometres across, and nothing about them is delicate.
          </p>
          <p>
            The junction is different. It is two films of aluminium with about one nanometre of
            aluminium oxide between them. It is made by a trick called shadow evaporation rather
            than by drawing it directly.
          </p>
          <p>
            First, the resist is patterned with a narrow bridge left hanging over a gap.
            Aluminium is evaporated onto the wafer from one side, so the bridge casts a shadow and
            the film has a break in it. Next, the chamber is filled with a little oxygen for a few
            minutes. The exposed aluminium grows a skin of oxide about a nanometre thick.
          </p>
          <p>
            Then aluminium is evaporated again from the other side. The second film lands
            shifted, and it overlaps the first only in the strip under the bridge. That overlap is
            the junction: metal, one nanometre of oxide, metal.
          </p>
          <p>
            Step through 1 to 4 in the figure and watch the stack build: the first film, then the
            thin oxide line on top of it, then the second film landing offset. Before you reveal
            step 4, predict where the two films overlap. Then drag the Junction side slider and
            notice EJ on the panel following the junction's area, the one number on the chip set by
            a few nanometres.
          </p>
        </Prose>
        <Rail>
          <Figure id="junction" label="Two evaporations, one overlap"
            caption="Step through the four stages. The first film (light) is shadowed by the bridge; oxide (thin line) grows on it; the second film (dark) lands offset and overlaps only under the bridge, where the red box marks the junction. Then drag the junction side and watch Ic, the room temperature resistance and EJ follow the area.">
            <JunctionFab />
          </Figure>
          <Trap claim="The whole chip is nanotechnology." truth="Only the junction is. The pads and wires are tens of micrometres across, visible in an optical microscope. A transmon chip is a normal microchip with one nanometre scale feature per qubit, and that feature is where all the variation comes from." />
          <Takeaway>Two evaporations at two angles through one stencil, with oxide grown in between. The overlap of the two films is the junction.</Takeaway>
        </Rail>
        </Split>
        <SelfCheck question="Why is the oxide grown between the two evaporations, and not before the first or after the second?"
          answer="The oxide has to sit between the two metal films, because the junction is metal, insulator, metal. Oxidising before the first film would put oxide under everything. Oxidising after the second would coat the top of the stack and leave the two films touching directly where they overlap." />
      </Part>
      )}

      {/* 02 */}
      {show('part-junction-size') && (
      <Part id="part-junction-size" index={2} eyebrow="Reading EJ at room temperature" title="A multimeter tells you the qubit frequency"
        lede="How can a room temperature multimeter tell you a cold qubit's frequency? The junction's area sets its critical current, and one constant of aluminium turns a resistance into an energy.">
        <Split lean>
        <Prose>
          <p>
            The critical current Ic is the largest supercurrent the junction can carry with no
            voltage across it. It grows with the junction's area, at roughly one microamp per
            square micrometre for a typical oxide. A junction 150 nanometres on a side has an
            area of 0.0225 square micrometres, so Ic is about 22.5 nA. The conversion from{' '}
            <LessonLink id="qubit_modalities" />, 0.497 GHz per nA, gives an EJ near 11 GHz.
          </p>
          <p>
            That number is sensitive. With an 80 fF capacitor, a side of 150 nm gives a 4.41 GHz
            qubit and a side of 170 nm gives a 5.03 GHz qubit. Twenty nanometres moved the
            frequency by about 600 MHz. No other feature on the chip is this sensitive, and the
            junction cannot be adjusted once the chip is cold.
          </p>
          <p>
            So the fab measures every junction at room temperature before deciding which chips to
            cool. It measures the normal state resistance Rn, the ordinary resistance of the
            junction when it is not superconducting. Ambegaokar and Baratoff showed in 1963 that
            Ic × Rn depends only on the superconductor. For aluminium it is about 0.28 mV. A
            resistance reading is therefore a critical current reading.
          </p>
        </Prose>
        <Rail>
          <Trap claim="A lower resistance means a worse junction." truth="Lower Rn means a larger Ic and a larger EJ, so a higher qubit frequency. Neither is better. The target is the Rn that puts the qubit at its designed frequency." />
          <Takeaway>Area sets Ic. Ic × Rn is fixed by aluminium at about 0.28 mV. So a room temperature resistance gives EJ, and EJ with EC gives the qubit frequency.</Takeaway>
        </Rail>
        </Split>
        <Worked title="Size a junction from a multimeter" question="A finished junction reads 10 kΩ at room temperature. What EJ will the qubit have?"
          steps={[
            { do: 'Ic × Rn = πΔ/2e. For aluminium the superconducting gap Δ is about 180 µeV, so the product is about 0.28 mV.', why: 'Ambegaokar and Baratoff, 1963. It depends only on the superconductor, not on the junction.' },
            { do: 'Ic = 0.28 mV / 10 kΩ = 28 nA.', why: 'A room temperature resistance is a cold critical current in disguise.' },
            { do: 'EJ = 0.497 GHz per nA × 28 nA = 14 GHz.', why: 'The conversion from Kinds of Qubits. Nothing about the capacitor has entered.' },
          ]}
          answer="About 14 GHz. With a typical 80 fF pad (EC ≈ 240 MHz) that is a 5.0 GHz qubit. The fab knows this before the chip sees a refrigerator." />
        <SelfCheck question="A second junction reads 20 kΩ. Roughly what are its Ic and EJ?"
          answer="Half of the 10 kΩ junction's: about 14 nA and an EJ of about 7 GHz. Ic × Rn is fixed, so doubling the resistance halves the critical current, and EJ is proportional to Ic." />
      </Part>
      )}

      {/* 03 */}
      {show('part-readout') && (
      <Part id="part-readout" index={3} eyebrow="Reading without touching" title="A detuned resonator reads the state"
        lede="The qubit is never measured directly. A strip of metal next to it changes pitch depending on the qubit's state, and a weak tone listens.">
        <Split>
        <Prose>
          <p>
            Next to every qubit is a readout resonator: a quarter wavelength strip of aluminium,
            a few millimetres long, that rings at 6 to 7 GHz. It is coupled to the qubit through a
            small capacitance. The coupling strength g, the rate at which the two would swap
            energy if they were tuned together, is 50 to 100 MHz.
          </p>
          <p>
            The resonator is deliberately tuned 1 to 2 GHz away from the qubit. That difference
            in frequency is called the detuning, written Δ. On resonance, the qubit and the
            resonator would swap energy back and forth, and the qubit's state would leak into the
            resonator. Detuned, they cannot exchange energy.
          </p>
          <p>
            What remains is a shift. The resonator's frequency moves by a small amount χ, the
            dispersive shift, in one direction when the qubit is in 0 and in the other when it is
            in 1. Send a weak microwave tone at the resonator and look at the phase of what comes
            back. That phase tells you the qubit's state, and the qubit's energy went nowhere.
          </p>
          <p>
            For a two level system the shift would be g²/Δ. A transmon has a third level close
            by, and its anharmonicity α corrects the result to χ = (g²/Δ) × α/(Δ + α). The
            correction factor is small, which is why real shifts are only half a megahertz to a
            megahertz.
          </p>
          <p>
            The figure opens at g = 70 MHz and Δ = 1500 MHz, with the two peaks 2χ = 1.31 MHz
            apart, just wider than the 1 MHz linewidth. Predict first: as you push Coupling g
            toward 150 MHz, do the peaks move apart or together? Then drag it, and notice that the
            Purcell T1 readout falls as the peaks separate, the tension the next part is about.
          </p>
        </Prose>
        <Rail>
          <Figure id="readout" label="χ and Purcell, the same two knobs"
            caption="The two peaks are the resonator's response with the qubit in 0 and in 1, 2χ apart. Turn g up or Δ down: the peaks separate (readout gets easier) and the Purcell lifetime falls (the qubit gets shorter). The filter column shows what a Purcell filter buys back.">
            <ReadoutCoupling />
          </Figure>
          <Trap claim="Reading the qubit means pulling a photon out of it." truth="The qubit's energy stays put. The resonator is detuned, so the two cannot exchange energy. The readout measures a shift in the resonator's frequency, and the probe photons are the resonator's, not the qubit's." />
          <Takeaway>Detune the resonator and it cannot take the qubit's energy. It can only report the state, as a frequency shift χ of about a megahertz.</Takeaway>
        </Rail>
        </Split>
        <Worked title="Compute a dispersive shift" question="g = 70 MHz, Δ = 1500 MHz, and the transmon's anharmonicity α = −250 MHz. What is χ?"
          steps={[
            { do: 'Two level part: g²/Δ = 70² / 1500 = 4900 / 1500 = 3.27 MHz.', why: 'This is what a qubit with no third level would give.' },
            { do: 'Transmon factor: α/(Δ + α) = −250 / 1250 = −0.2.', why: 'The nearby third level partly cancels the shift, and flips its sign.' },
            { do: 'χ = 3.27 × (−0.2) = −0.65 MHz.', why: 'The two peaks in the figure sit 2χ, about 1.3 MHz, apart.' },
          ]}
          answer="About −0.65 MHz. The peaks sit 1.3 MHz apart, just over the 1 MHz linewidth, so they overlap partly. The probe has to run for about a microsecond to tell 0 from 1." />
        <SelfCheck question="A designer moves the resonator from 1500 MHz to 3000 MHz away from the qubit, keeping g and α. Does χ get bigger or smaller?"
          answer="Smaller. The two level part g²/Δ halves, and the transmon factor α/(Δ + α) also shrinks in size. The readout signal gets weaker, which is why the resonator is not placed as far away as possible." />
      </Part>
      )}

      {/* 04 */}
      {show('part-purcell') && (
      <Part id="part-purcell" index={4} eyebrow="The price of a strong readout" title="The readout resonator is also a leak"
        lede="The coupling that lets the resonator hear the qubit also lets the qubit's energy escape through it. A filter closes that path.">
        <Split lean>
        <Prose>
          <p>
            The resonator is connected to the outside world so that it can be probed. Its
            linewidth κ says how fast energy leaves it through that connection. A κ of 1 MHz means
            a photon stays in the resonator for a fraction of a microsecond.
          </p>
          <p>
            The qubit is coupled to the resonator, so it is connected to the outside world too,
            weakly. It decays through the resonator. This is called the Purcell effect. The
            Purcell limited lifetime is T1 = (Δ/g)² / κ. It grows with the detuning squared and
            shrinks with the coupling squared.
          </p>
          <p>
            So the same two knobs that make χ large make the qubit short lived. Designers escape
            with a Purcell filter: a second resonator between the readout resonator and the
            output line. It passes the readout tone and blocks the qubit's frequency. A filter
            multiplies the Purcell lifetime by 20 to 100.
          </p>
        </Prose>
        <Rail>
          <RealWorld title="What a readout looks like">
            <p>The probe tone is a few photons' worth of microwave power, on for about a microsecond. It travels down the fridge, reflects off the resonator, and comes back up through a chain of amplifiers, the first of which is itself a superconducting device sitting at 15 mK. The phase of the returning tone is compared with the phase that went in, and a threshold on that phase is the bit. A good readout is right 99 times in 100, in about a microsecond.</p>
          </RealWorld>
          <Takeaway>The Purcell lifetime is (Δ/g)² / κ. Bigger g or smaller Δ gives a bigger χ and a shorter qubit. A Purcell filter takes the readout without paying the lifetime.</Takeaway>
        </Rail>
        </Split>
        <Worked title="Find the Purcell limit" question="The same design as before: g = 70 MHz, Δ = 1500 MHz, κ = 1 MHz. What T1 does the leak allow, without and with a filter that gives a factor of 50?"
          steps={[
            { do: '(Δ/g)² = (1500 / 70)² = 21.4² ≈ 459.', why: 'The leak is suppressed by the square of how far apart the qubit and resonator are, measured in units of g.' },
            { do: 'κ as a rate is 2π × 1 MHz ≈ 6.3 per µs. T1 = 459 / 6.3 ≈ 73 µs.', why: 'Divide the suppression by how fast the resonator itself empties.' },
            { do: 'With the filter: 73 µs × 50 ≈ 3.7 ms.', why: 'The filter blocks the qubit frequency, so the leak shrinks by its factor.' },
          ]}
          answer="About 73 µs without a filter, shorter than a good transmon's other channels. With the filter the leak allows about 3.7 ms and stops being the limit." />
        <SelfCheck question="A designer doubles g to get a bigger χ. What happens to the Purcell limited T1 without a filter, and why?"
          answer="It falls by a factor of four. The Purcell rate scales as (g/Δ)², so doubling g quadruples the rate and quarters the lifetime. The bigger χ came at the price of a shorter qubit, which is why the filter exists." />
      </Part>
      )}

      {/* 05 */}
      {show('part-lattice') && (
      <Part id="part-lattice" index={5} eyebrow="A fabrication problem" title="Fixed frequency qubits collide"
        lede="Junctions come out slightly different, so qubit frequencies scatter, and two coupled qubits that land too close stop working together.">
        <Split lean>
        <Prose>
          <p>
            A junction sets the qubit frequency and cannot be trimmed after cooling. Across a
            wafer the junctions come out slightly different. So a chip designed with every qubit
            at 5.0 GHz arrives with qubits scattered over a few hundred megahertz. IBM's qubits
            are fixed frequency: nothing on the chip can move them once it is cold.
          </p>
          <p>
            Two coupled qubits collide if their frequencies land too close together. They also
            collide if one qubit's 0 to 1 transition sits on the other's 1 to 2 transition, which
            happens when they are one anharmonicity apart. Either way the two qubit gate between
            them stops working.
          </p>
          <p>
            The chance of a collision on any one coupled pair is fixed by the scatter. So the
            number of collisions on a chip is proportional to the number of coupled pairs. A
            lattice with fewer pairs has fewer collisions, for the same fabrication.
          </p>
          <p>
            In the figure below, press Re-roll the fab a few times at the opening ±200 MHz scatter
            and compare the two collision counts: the square lattice, with up to four neighbours a
            qubit, reddens more often than heavy hex with up to three. Predict before you widen
            Frequency scatter toward ±400 MHz: which lattice tips into failure first?
          </p>
        </Prose>
        <Rail>
          <Trap claim="A collision is a fabrication defect in one qubit." truth="Both qubits can be fine on their own. A collision is a property of a pair: two good qubits whose frequencies happen to line up. Move one of them to a different neighbour and the problem is gone." />
          <Takeaway>Junction scatter fixes the collision probability per pair. Collisions on a chip scale with the number of coupled pairs.</Takeaway>
        </Rail>
        </Split>
        <Figure id="lattice" label="Same wafer, two lattices" wide
          caption="Both lattices hold the same qubits with the same random frequency scatter; red edges are collisions (detuning within 40 MHz of zero or of the anharmonicity). Re-roll the fab a few times and compare the counts. Then widen the scatter and watch the square lattice fail first.">
          <HeavyHexLattice />
        </Figure>
        <SelfCheck question="Two coupled qubits sit at 4.90 GHz and 5.15 GHz, and the anharmonicity is −250 MHz. Do they collide?"
          answer="Yes. They are 250 MHz apart, exactly one anharmonicity, so the 0 to 1 transition of the higher qubit lines up with the 1 to 2 transition of the lower one. Being far apart in frequency is not enough; the gap must also avoid |α|." />
      </Part>
      )}

      {/* 06 */}
      {show('part-heavy-hex') && (
      <Part id="part-heavy-hex" index={6} eyebrow="A yield calculation" title="Heavy hex: fewer pairs, higher yield"
        lede="IBM's chips connect each qubit to only two or three others. That looks like a weakness. It is an answer to the collision problem.">
        <Split lean>
        <Prose>
          <p>
            Heavy hex is a hexagonal lattice with an extra qubit on every edge. Qubits at the
            corners of a hexagon have three neighbours. Qubits on the edges have two. A square
            lattice gives most qubits four.
          </p>
          <p>
            Count the pairs on a patch of 50 qubits. Heavy hex, two rows of three hexagons, has 55
            coupled pairs. A square lattice of the same 50 qubits has 85. Fewer pairs means fewer
            collisions, so a larger fraction of fabricated chips has every gate working. The
            fraction of chips that work is called the yield.
          </p>
          <p>
            IBM took this trade in 2021 and has kept it through the 127 qubit Eagle and the 133
            and 156 qubit Herons. The price is real. Routing a circuit through a sparser lattice
            needs more swap gates. The judgement was that a working sparse chip beats a broken
            dense one.
          </p>
        </Prose>
        <Rail>
          <Trap claim="More connectivity is always better." truth="Only if the connections work. For fixed frequency qubits every extra coupler is another chance of a collision that kills a gate. Heavy hex trades connectivity you would have to route around anyway for gates that reliably exist." />
          <Takeaway>Fewer neighbours, fewer pairs, fewer collisions, higher yield. Heavy hex is a decision about wafers, not about algorithms.</Takeaway>
        </Rail>
        </Split>
        <SelfCheck question="Google's Sycamore and Willow chips use a square lattice with four neighbours. How do they avoid the collision problem?"
          answer="Their qubits are tunable: each transmon has a second junction in a loop, and a small magnetic flux moves its frequency by hundreds of megahertz. Collisions can be steered away from after the chip is cold. The price is a new noise channel, flux noise, which is why tunable qubits typically have shorter T2." />
      </Part>
      )}

      {/* 07 */}
      {show('part-lifetime') && (
      <Part id="part-lifetime" index={7} eyebrow="A budget, not a property" title="Where the lifetime goes"
        lede="T1 is every way energy can leave, added up as rates. Fix the biggest leak and the next one takes over.">
        <Split>
        <Prose>
          <p>
            T1 is the time for an excited qubit to decay to 0. It is quoted as one number, and it
            is really the sum of several. Each independent loss channel has its own rate, and
            rates add. So the qubit's total rate is the sum of the parts, and its lifetime is
            always shorter than the shortest channel alone. Three channels carry most of it.
          </p>
          <p>
            Dielectric loss is energy absorbed by defects in the materials, mostly at the surfaces
            and interfaces of the metal and the substrate. It is described by an internal quality
            factor Q, which is 2π times the number of oscillations the energy survives. A Q of one million
            at 5 GHz is a T1 of about 32 µs, and every factor of ten in Q is a factor of ten in
            lifetime.
          </p>
          <p>
            Moving from aluminium on silicon to tantalum on sapphire, and cleaning the
            interfaces, is what lifted Q from a million toward ten million over the last decade.
            Purcell loss is the leak through the readout resonator, tamed by a filter.
            Quasiparticles are stray broken Cooper pairs, produced by heat, cosmic rays and
            infrared light leaking down the wiring. They set a floor that shielding and filtering
            keep lowering.
          </p>
          <p>
            In the figure, the dielectric bar opens as the shortest and shows red, with the T1
            line to its left near 57 µs. Predict first: turn the Purcell filter off, and does that
            line barely move or jump left?
          </p>
        </Prose>
        <Rail>
          <Figure id="t1budget" label="Three channels, one lifetime"
            caption="Each bar is the T1 that channel alone would allow; the vertical line is the qubit's actual T1, always to the left of the shortest bar. Raise the materials Q and watch the red bar move to the next channel. Remove the Purcell filter and watch it move back.">
            <T1Budget />
          </Figure>
          <Takeaway>T1 is a sum of rates, so it is shorter than its shortest channel. Improving it means removing the current worst channel and then meeting the next.</Takeaway>
        </Rail>
        </Split>
        <Worked title="Add up a lifetime" question="Dielectric alone would allow 300 µs, Purcell alone 300 µs, quasiparticles alone 600 µs. What is T1?"
          steps={[
            { do: 'Convert each to a rate: 1/300, 1/300 and 1/600 per µs.', why: 'Independent channels add as rates, not as times.' },
            { do: 'Sum: 2/600 + 2/600 + 1/600 = 5/600 per µs.', why: 'Put everything over 600 to add.' },
            { do: 'Invert: T1 = 600/5 = 120 µs.', why: 'Shorter than any single channel. Two equal channels halve the lifetime on their own.' },
          ]}
          answer="120 µs. The tempting answer is 300 µs, the smallest bar. The real lifetime is always below it." />
        <SelfCheck question="A qubit's T1 is limited by dielectric loss at Q = one million, about 32 µs. The materials team reaches Q = ten million. Does T1 become ten times longer?"
          answer="Only if nothing else limits it. Dielectric loss alone would now allow about 320 µs, but the Purcell and quasiparticle channels are still there, and their rates still add. T1 rises until the next channel becomes the largest rate, and that channel sets the new limit." />
      </Part>
      )}

      {/* 08 */}
      {show('part-t2') && (
      <Part id="part-t2" index={8} eyebrow="The ceiling on phase" title="T2 can never exceed twice T1"
        lede="A superposition loses its phase whenever the qubit loses its energy, and also whenever anything jitters its frequency.">
        <Split lean>
        <Prose>
          <p>
            T2 is the time a superposition keeps its phase, the relative angle between the 0 and
            1 parts. It is a different number from T1, and it obeys one hard rule: T2 cannot
            exceed 2T1. Losing the energy destroys the superposition, so every T1 decay is also a
            loss of phase.
          </p>
          <p>
            Everything that jitters the qubit frequency lowers T2 further below that ceiling,
            because a frequency that wanders makes the phase wander. Flux noise does this in
            tunable qubits. Stray photons in the readout resonator do it through χ, since each
            photon shifts the qubit by the same amount the qubit shifts the resonator. Charge
            noise does it when EJ/EC is low.
          </p>
          <p>
            A fixed frequency transmon in 2024 typically has T1 of 100 to 300 µs and a T2 close to
            T1. T1 and T2 are measured separately and both drift, so a calibration sheet taken at
            two different times can occasionally list a T2 above 2T1. The rule holds at any one
            moment.
          </p>
        </Prose>
        <Rail>
          <Trap claim="T2 is just another name for T1." truth="T1 is about energy, T2 is about phase. A qubit can keep its energy for a long time and still lose its phase quickly if its frequency jitters. T2 is at most 2T1 and is often much less." />
          <Takeaway>T2 is at most 2T1. Every source of frequency jitter pushes it lower. A tunable qubit buys collision freedom with flux noise, paid in T2.</Takeaway>
        </Rail>
        </Split>
        <SelfCheck question="A qubit has T1 = 200 µs. What is the longest T2 it can have, and what would it mean if T2 measured 120 µs?"
          answer="The ceiling is 2T1 = 400 µs. A T2 of 120 µs means something besides energy loss is scrambling the phase: frequency jitter from flux noise, stray resonator photons or charge noise. Finding that source is the next coherence job." />
      </Part>
      )}

      {/* 09 */}
      {show('part-real-chip') && (
      <Part id="part-real-chip" index={9} eyebrow="What it is for" title="What a superconducting chip is good at"
        lede="The platform's shape, who builds it, and what the record devices did.">
        <Split lean>
        <Prose>
          <p>
            Put the chapter together and the platform's shape appears. Gates are fast: tens of
            nanoseconds for one qubit and a few hundred for two, because the qubit couples
            strongly to its microwave drive. Coherence is short, hundreds of microseconds, for
            the same reason. The wiring is fixed in lithography, which is why the lattice mattered.
          </p>
          <p>
            The fabrication process is a normal semiconductor process plus one nanometre scale
            step. That is why it scaled from 5 qubits in 2016 to over a thousand on one chip by
            2023.
          </p>
          <p>
            That shape decides the uses. Superconducting processors run deep circuits fast. They
            suit error correction experiments, where a cycle must finish inside the coherence
            time, and any algorithm where a million shots in a minute beats a thousand in an hour.
            Google's 2024 Willow result, a surface code whose logical error fell as the code grew,
            needed exactly that combination.
          </p>
          <p>
            IBM's Heron processors, with tunable couplers replacing fixed ones, run most cloud
            quantum jobs today. What the platform is not for, yet: holding a state for seconds,
            or a machine in a room temperature rack. Every processor in this family lives at 15
            millikelvin, and <LessonLink id="cryogenics_and_control" /> is about why.
          </p>
        </Prose>
        <Rail>
          <RealWorld title="Numbers from the record devices, as ranges">
            <p>Qubit counts: 127 (IBM Eagle, 2021), 1121 (IBM Condor, 2023, never offered as a product), 156 (IBM Heron r2, 2024), 105 (Google Willow, 2024). Two qubit gate errors on the best devices: 0.1 to 0.5 percent. T1: 100 to 300 µs typical, with individual qubits past a millisecond in research devices. Readout: about a microsecond at 99 percent. Every one of these is a median over a population.</p>
          </RealWorld>
          <Takeaway>Strong coupling to the drive gives fast gates and short lives from the same fact. Good for deep circuits and error correction cycles, not for holding a state. A chip is a population, and the compiler picks from it every day.</Takeaway>
        </Rail>
        </Split>
        <SelfCheck question="A chip's median T1 is 200 µs and its best qubit has 400 µs. Why does a compiler not simply run every circuit on the best qubits?"
          answer="A circuit needs several qubits that are coupled to each other, and the best qubit's neighbours may be poor, or its couplers may have high gate error. The compiler picks a connected group with the best combination of lifetime, gate error and readout error, which is rarely the single best qubit." />
      </Part>
      )}

      {/* 10 */}
      {show('part-recap') && (
      <Part id="part-recap" index={10} eyebrow="The chapter on one page" title="Every claim, and what it rests on"
        lede="The chapter as a list of claims, each next to the formula or the measurement that supports it.">
        <HardwareRecap caption="Superconducting chip: the claims of this chapter" rows={RECAP} />
        <SelfCheck question="Which two rows of the table are the same trade seen from two sides?"
          answer="The dispersive shift and the Purcell limit. Both grow with g and shrink with Δ, so a stronger readout signal comes with a shorter Purcell lifetime unless a filter separates them." />
      </Part>
      )}

      {isLastPage && (
      <ChapterExit label="Where this leaves you" lede="You can now read a superconducting chip as a set of decisions. The next lessons change the qubit and then build the room around it."
        settled={[
          'The junction is two evaporations through one stencil, its area is Ic, and Ic × Rn is fixed by the superconductor. The lab shows the frequency scatter that results.',
          'Readout is a detuned resonator shifting by χ. The Purcell leak is the same coupling, and a filter closes it. The lab shows how readout error varies from qubit to qubit.',
          'Heavy hex is a yield decision: fewer coupled pairs, fewer frequency collisions. The lab lets you count each qubit\'s neighbours on a real chip.',
          'T1 is a sum of rates and T2 is at most twice it. The lab shows both for every qubit on a real device.',
        ]}
        deferred={[
          <>Ions and neutral atoms as machines: traps, lasers, and what identical qubits buy. Next, in <LessonLink id="trapped_ions_and_atoms" />.</>,
          <>Diamond and the solid state spins: how a defect is made and what it senses. <LessonLink id="diamond_and_spin_qubits" />.</>,
          <>Why 15 millikelvin, and the wiring that gets a microwave pulse to the chip. <LessonLink id="cryogenics_and_control" />.</>,
        ]}>
        <SeeIn3D lesson="superconducting_chip" />
      </ChapterExit>
      )}
    </ChapterRoot>
  )
}

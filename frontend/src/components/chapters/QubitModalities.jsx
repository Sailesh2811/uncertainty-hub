import SectionRail from '../SectionRail.jsx'
import LessonLink from '../LessonLink.jsx'
import SeeIn3D from './SeeIn3D.jsx'
import {
  ChapterRoot,
  ChapterPageOpen, ChapterCover, Part, Prose, Figure, RealWorld, Trap, Takeaway, Worked, SelfCheck, ChapterExit, Split, Rail,
} from './Chapter.jsx'
import { useChapterPage } from './useChapterPage.js'
import TwoLevelLadder from './figures/TwoLevelLadder.jsx'
import TransmonDial from './figures/TransmonDial.jsx'
import ModalityCards from './figures/ModalityCards.jsx'
import ModalityMap from './figures/ModalityMap.jsx'
import Scorecard from './figures/Scorecard.jsx'
import HardwareRecap from './figures/HardwareRecap.jsx'
import './chapters.css'

/**
 * Kinds of Qubits, the first chapter of the hardware track.
 *
 * Every earlier chapter treats a qubit as two amplitudes. This one asks what
 * physical object holds them, and it is ordered against the way the subject
 * is usually taught, which is a tour of technologies with a table at the
 * end. That order produces readers who can name the platforms and cannot say
 * why any of them is shaped the way it is. So:
 *
 *  - The first two parts are not a technology. They are the single
 *    requirement every technology meets (two levels you can address without
 *    touching a third), the oscillator failing it, and the junction fixing it.
 *  - The transmon gets two parts and the design lab, not because it is best
 *    but because it is the one platform whose design is two numbers. A
 *    reader who has moved E_J/E_C and watched charge noise vanish owns an
 *    idea that transfers: every platform is a trade, and its parameters are
 *    the terms.
 *  - Ions and atoms are the same qubit held two ways, one part each. Photons
 *    and silicon spins share a part, diamond and the topological proposal
 *    another: each is defined by what it lacks or promises.
 *  - The scorecard comes last and has no winner. Every number in the worked
 *    examples comes from figures/transmonMath.js or figures/modalities.js,
 *    and QubitModalities.test.jsx pins them.
 *
 * Voice: as every chapter. Short sentences, plain words, no em dash in any
 * text a reader sees. Hardware numbers are ranges and say so.
 */

const FIGURES = ['ladder', 'dial', 'cards', 'map', 'scorecard']

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="qubits_states" />, <LessonLink id="single_gates" /> and <LessonLink id="measurement" />: a qubit as two amplitudes, gates as rotations, measurement as collapse.</> },
  { k: 'Figures', v: '5, all of them live' },
  { k: 'Practice', v: 'Four worked examples and ten self checks' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'A qubit is two levels you can drive without exciting a third.', rests: 'An oscillator has equal gaps, so one pulse drives every rung. The ladder figure.' },
  { claim: 'Anharmonicity, the gap between the gaps, sets the shortest clean gate.', rests: 'A pulse of duration t spreads over about 1/t in frequency. The 1→2 line must sit outside that spread.' },
  { claim: 'A transmon is two energies: EJ from the junction, EC from the capacitor.', rests: 'f01 ≈ √(8 EJ EC) − EC and α ≈ −EC (Koch et al. 2007). Worked: 25 nA and 80 fF give 4.66 GHz.' },
  { claim: 'The ratio EJ/EC buys immunity to stray charge.', rests: 'Charge dispersion falls exponentially in √(8 EJ/EC). Worked: about 100 MHz at a ratio of 10, about 12 kHz at 50.' },
  { claim: 'Ions are identical, long lived and slow, and any ion can gate with any other.', rests: 'Gates through the shared motion of the chain. Worked: 20,000 gates per lifetime against the transmon’s 500.' },
  { claim: 'Neutral atoms scale by splitting one laser into many tweezers.', rests: 'The Rydberg interaction is switched on only during a gate. Arrays past a thousand atoms.' },
  { claim: 'Photons do not decohere at rest and do not interact.', rests: 'Two qubit gates need a measurement and succeed only some of the time.' },
  { claim: 'Silicon spins and diamond defects are small, but no two are alike.', rests: 'Each sits in its own local environment, so each has its own frequency.' },
  { claim: 'Topological qubits are a hypothesis, not yet a device.', rests: 'No topological qubit has been measured. Reported signatures also fit other explanations.' },
  { claim: 'The fair comparison is gates per lifetime, and no platform wins every row.', rests: 'T2 divided by the two qubit gate time. Worked: the gates per lifetime row of the scorecard.' },
]

export default function QubitModalities({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('qubit_modalities', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="qubit_modalities"
        title="Kinds of Qubits"
        lede="So far a qubit has been two numbers. This chapter asks what physical object holds them. The answer is not one thing. This chapter compares seven platforms. Five are already in working processors, one is in sensors and small networks, and one is still a proposal. Each is a different bargain between how fast you can push it and how long it survives. By the end you will be able to read a hardware announcement and know which bargain was struck."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Say what any physical system needs before it can be called a qubit, and why a plain oscillator fails.</li>
            <li>Design a transmon from its junction and its capacitor, and predict its frequency and anharmonicity.</li>
            <li>Explain the trade each of seven platforms makes, in one sentence each.</li>
            <li>Compare two platforms by the number that is fair to both: gates per lifetime.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-two-levels') && (
      <Part id="part-two-levels" index={1} eyebrow="The requirement" title="Two levels you can reach without a third"
        lede="What does a physical system need before it can hold a qubit? One test, and the simplest oscillator fails it.">
        <Split>
        <Prose>
          <p>
            A qubit needs two states. It also needs a way to move between them that does not spill
            into anything else. That second half is the hard part. Real physical systems do not have
            two states. They have ladders of them, called energy levels, and the levels are named
            |0⟩, |1⟩, |2⟩ and so on from the bottom.
          </p>
          <p>
            To drive a system is to shine on it a tone whose frequency matches the gap between two
            levels. A tone at the 0 to 1 gap moves the system between |0⟩ and |1⟩. That is how every
            gate in this course is applied to real hardware.
          </p>
          <p>
            Take the simplest electrical resonator, a capacitor and an inductor, called an LC
            circuit. Its levels are evenly spaced, like rungs on a ladder. A tone tuned to lift the
            system from |0⟩ to |1⟩ also lifts it from |1⟩ to |2⟩, because the gap is the same. You
            can never address the bottom two alone. The oscillator is not a qubit.
          </p>
          <p>
            Fig. 1 sets the two side by side. Before you touch it, predict which
            of the two arrows on the right should move. Then drag the charging
            energy up to 250 MHz and watch the 1 to 2 arrow pull below the 0 to 1
            arrow. The gap that opens between them is exactly what a pulse needs
            to pick one rung.
          </p>
        </Prose>
        <Rail>
        <Figure id="ladder" label="Even rungs cannot be a qubit"
          caption="Left, an LC circuit: every rung the same distance apart, so the 0→1 arrow and the 1→2 arrow are the same length. Right, with a Josephson junction: the rungs squeeze upward by EC each step. Drag EC and watch the two arrows separate. When they differ by more than a pulse's bandwidth, a pulse can pick one.">
          <TwoLevelLadder />
        </Figure>
        <Trap claim="A qubit is any system with two states." truth="Every system has more than two. A qubit is a system whose bottom two you can drive without exciting the third. That is a property of the spacing, not of the count." />
        <Takeaway>A drive is a tone at one gap. If every gap is equal, one tone climbs the whole ladder, and there is no qubit.</Takeaway>
        </Rail>
        </Split>
        <SelfCheck question="An LC resonator has its 0 to 1 gap at 5 GHz. You drive it with a 5 GHz tone. Which transitions does the tone drive?"
          answer="All of them. Every gap in an LC circuit is 5 GHz, so the tone that moves |0⟩ to |1⟩ also moves |1⟩ to |2⟩, |2⟩ to |3⟩, and so on up the ladder. The system never stays in the bottom two levels." />
      </Part>
      )}

      {/* 02 */}
      {show('part-anharmonicity') && (
      <Part id="part-anharmonicity" index={2} eyebrow="The fix" title="Uneven rungs set the gate-speed limit"
        lede="How short can a gate be? A Josephson junction squeezes the ladder, and how much it squeezes sets the limit.">
        <Split lean>
        <Prose>
          <p>
            The fix is to make the ladder uneven. Replace the inductor with a Josephson junction: a
            thin insulating barrier, about a nanometre of oxide, between two superconductors. With the
            junction in place the rungs bunch together going up. Now the 0 to 1 gap and the 1 to 2 gap
            differ, and a tone tuned to the first misses the second.
          </p>
          <p>
            The difference between those two gaps is called the anharmonicity, written α. For a
            superconducting qubit it is negative, because the upper gap is the smaller one. It is the
            first number a hardware engineer quotes, and the right half of the ladder figure above
            lets you set it.
          </p>
          <p>
            Anharmonicity limits gate speed. A pulse that lasts a time t is not one pure frequency. It
            spreads over a band of roughly 1/t. A 10 ns pulse spreads over about 100 MHz. If the 1 to 2
            line falls inside that band, the pulse drives it too, and some of the qubit leaks into |2⟩.
            So a qubit with a small anharmonicity needs long pulses, and long pulses mean slow gates.
          </p>
        </Prose>
        <Rail>
        <Trap claim="A bigger anharmonicity is always better." truth="It allows shorter gates, but on a transmon it comes from a smaller capacitor, and the next two parts show what a small capacitor costs: sensitivity to stray charge." />
        <Takeaway>Anharmonicity is the gap between the gaps. Without it there is no qubit. Its size sets the shortest pulse that still picks one rung.</Takeaway>
        </Rail>
        </Split>
        <SelfCheck question="A pulse lasting 10 ns has a frequency spread of roughly 100 MHz. What is the smallest anharmonicity that still lets it drive 0→1 without touching 1→2?"
          answer="About 100 MHz or more. If the two transitions are closer than the pulse's spread, the pulse cannot tell them apart. This is why transmons run at 200 to 300 MHz of anharmonicity and why their gates are tens of nanoseconds, not shorter." />
      </Part>
      )}

      {/* 03 */}
      {show('part-transmon') && (
      <Part id="part-transmon" index={3} eyebrow="Two energies" title="A transmon is two energies"
        lede="The platform behind IBM and Google, set by one junction and one capacitor.">
        <Split lean>
        <Prose>
          <p>
            A transmon is a Josephson junction in parallel with a capacitor, cooled to about 15
            millikelvin. It is described by two energies, quoted in gigahertz (energy divided by
            Planck's constant). E<sub>J</sub>, the Josephson energy, is set by the junction. A larger
            junction passes more supercurrent, and its critical current I<sub>c</sub>, the largest
            current it carries without resistance, gives a larger E<sub>J</sub>.
          </p>
          <p>
            E<sub>C</sub>, the charging energy, is set by the capacitor: E<sub>C</sub> = e² / 2C, where
            e is the electron charge and C the capacitance. A bigger capacitor gives a smaller
            E<sub>C</sub>.
          </p>
          <p>
            Two formulas follow from those energies. The qubit frequency f<sub>01</sub> is about
            √(8 E<sub>J</sub> E<sub>C</sub>) − E<sub>C</sub>. The anharmonicity α is about
            −E<sub>C</sub>. So the capacitor alone sets how uneven the ladder is, and the junction
            moves the frequency without changing α.
          </p>
        </Prose>
        <Rail>
          <RealWorld title="What the fab actually sets">
            <p>The junction is two aluminium films with about a nanometre of aluminium oxide between them, made by evaporating metal through a shadow mask at two angles. Its area, a few hundred nanometres on a side, sets I<sub>c</sub> and so E<sub>J</sub>.</p>
            <p>The capacitor is two pads of aluminium on sapphire or silicon, hundreds of micrometres across; their shape sets C. Neither can be trimmed after the chip is cold, which is why designers simulate first.</p>
          </RealWorld>
          <Takeaway>Junction sets EJ. Capacitor sets EC. The frequency needs both. The anharmonicity is minus EC alone.</Takeaway>
        </Rail>
        </Split>
        <Worked title="Design a transmon by hand" question="A junction with critical current 25 nA and a capacitor of 80 fF. What qubit comes out?"
          steps={[
            { do: 'EJ = Φ₀ Ic / 2π. With Φ₀ / 2πh = 0.497 GHz per nA, EJ = 25 × 0.497 = 12.4 GHz.', why: 'The junction sets EJ alone. Nothing about the capacitor enters.' },
            { do: 'EC = e² / 2C. In these units that is 19.4 GHz·fF / C = 19.4 / 80 = 0.242 GHz.', why: 'The capacitor sets EC alone. Bigger pad, smaller EC.' },
            { do: 'EJ / EC = 12.4 / 0.242 = 51. Transmon regime.', why: 'The next part explains why a ratio above about 50 matters.' },
            { do: 'f01 = √(8 × 12.4 × 0.242) − 0.242 = 4.90 − 0.24 = 4.66 GHz. Anharmonicity −242 MHz.', why: 'Inside the 4 to 6 GHz band the control electronics are built for, with enough anharmonicity for 20 ns gates.' },
          ]}
          answer="A 4.66 GHz transmon with −242 MHz anharmonicity. Those are the numbers on a real IBM qubit, and the lab at the end of the chapter lets you move the two knobs and watch them change." />
        <SelfCheck question="Keep the 25 nA junction and double the capacitor from 80 fF to 160 fF. What happens to EC, the anharmonicity and f01?"
          answer="EC halves, from 242 MHz to 121 MHz, so the anharmonicity becomes −121 MHz. The frequency falls to about 3.35 GHz, below the 4 to 6 GHz band. To bring it back you would need a larger junction, and the gates would still be slower, because α is now smaller." />
      </Part>
      )}

      {/* 04 */}
      {show('part-ratio') && (
      <Part id="part-ratio" index={4} eyebrow="One ratio" title="The ratio EJ/EC made the transmon work"
        lede="The transmon's ancestor drifted with every stray electron. One large capacitor fixed it, and the fix has a price.">
        <Split>
        <Prose>
          <p>
            The transmon's ancestor was the Cooper pair box, a junction with a tiny capacitor, so
            E<sub>J</sub> was about equal to E<sub>C</sub>. Stray charge is any electron trapped in the
            materials near the qubit. Each time one moved, the box's frequency shifted by megahertz,
            and the qubit lost its phase in nanoseconds.
          </p>
          <p>
            The charge dispersion is how far f<sub>01</sub> can wander as that stray charge changes. It
            falls off exponentially with √(8 E<sub>J</sub> / E<sub>C</sub>). The 2007 insight (Koch and
            colleagues at Yale) was to add a large capacitor and push E<sub>J</sub> / E<sub>C</sub> to
            50 or more. The charge dispersion then drops by many orders of magnitude, below the
            linewidth of the qubit, and stray charge stops mattering.
          </p>
          <p>
            The price is the anharmonicity. A large capacitor means a small E<sub>C</sub>, and α is
            about −E<sub>C</sub>, so gates must be slower. The transmon is the decision to pay that
            price.
          </p>
          <p>
            Turn the ratio in Fig. 2 and predict which moves faster, the frequency
            or the charge dispersion. The frequency climbs only as the square root
            of E<sub>J</sub>, while the dispersion on the log scale beneath falls
            from about 100 MHz at a ratio of 10 to about 12 kHz at 50. The
            anharmonicity label does not move at all.
          </p>
        </Prose>
        <Rail>
          <Figure id="dial" label="One ratio, two consequences"
            caption="EC is held at 250 MHz while you turn EJ / EC. The anharmonicity stays at −250 MHz and the frequency grows only as the square root of EJ. The charge dispersion, on a log scale underneath, falls from about 100 MHz at a ratio of 10 to about 12 kHz at 50. The coloured label names the regime; above 50 is where every shipping superconducting qubit sits.">
            <TransmonDial />
          </Figure>
          <Takeaway>The ratio EJ/EC buys immunity to stray charge, exponentially. The price is a small EC, which is a small anharmonicity, which is slower gates.</Takeaway>
        </Rail>
        </Split>
        <Worked title="What a ratio of 50 buys" question="Hold EC at 0.25 GHz. Compare EJ / EC = 10 with EJ / EC = 50."
          steps={[
            { do: 'At a ratio of 10, EJ = 2.5 GHz. f01 = √(8 × 2.5 × 0.25) − 0.25 = 1.99 GHz. The charge dispersion is about 100 MHz.', why: 'The closed form of Koch et al. 2007 for the charge dispersion, with m = 1.' },
            { do: 'At a ratio of 50, EJ = 12.5 GHz. f01 = √(8 × 12.5 × 0.25) − 0.25 = 4.75 GHz. The charge dispersion is about 12 kHz.', why: 'The exponential in √(8 EJ / EC) has gone from √80 to √400.' },
            { do: 'Divide: 100 MHz / 12 kHz is about 8,500.', why: 'The frequency moved by a factor of 2.4. The sensitivity to stray charge moved by almost four orders of magnitude.' },
            { do: 'The anharmonicity is −250 MHz in both designs.', why: 'α is about −EC, and EC was held fixed.' },
          ]}
          answer="Raising the ratio from 10 to 50 cuts the charge dispersion from about 100 MHz to about 12 kHz while the anharmonicity stays at −250 MHz. That is why every shipping transmon sits above a ratio of 50." />
        <SelfCheck question="If a ratio of 50 is good, why not build a transmon at 500?"
          answer="At 50 the charge dispersion is already below the qubit's linewidth, so more ratio buys almost nothing. Keeping f01 in the 4 to 6 GHz band at a ratio of 500 would need a much smaller EC, and α is about −EC, so the gates would be several times slower for no gain." />
      </Part>
      )}

      {/* 05 */}
      {show('part-atoms') && (
      <Part id="part-atoms" index={5} eyebrow="Nature's qubits" title="Trapped ions: identical, and slow"
        lede="A single atom is a two level system identical to every other atom of its kind. The engineering is in how you hold it.">
        <Split>
        <Prose>
          <p>
            An atom's energy levels are set by physics, not by a fab. Two ytterbium ions are as alike
            as two electrons. That solves the problem every fabricated qubit has, which is that no two
            are quite the same. It is why atomic platforms post the best gate fidelities. A gate's
            fidelity is the probability that it does exactly what it should, so 99.9 percent means one
            error in a thousand gates.
          </p>
          <p>
            A trapped ion is an atom with one electron removed, so it carries a charge and can be held
            by electric fields in a vacuum chamber. The qubit is two long lived internal levels, and
            gates are laser pulses. Two ions talk to each other through their shared motion in the
            trap, so any ion in a chain can gate with any other.
          </p>
          <p>
            The cost is speed. A two qubit gate takes tens of microseconds, and a chain longer than a
            few dozen ions becomes hard to control. <LessonLink id="trapped_ions_and_atoms" /> builds
            the trap and the gate in detail.
          </p>
          <p>
            Open the ion card in Fig. 3, then the transmon card, and read the same
            three rows on each: what holds the two levels, how you push it, how you
            read it. Predict which platform answers the push with a laser and which
            answers with a microwave pulse before you look.
          </p>
        </Prose>
        <Rail>
          <Figure id="cards" label="Three questions every platform answers"
            caption="Pick a platform. The three questions stay in the same place on every card: what holds the two levels, how you push it, how you read it. Compare answers across cards rather than reading each card as a description.">
            <ModalityCards />
          </Figure>
          <Trap claim="Longer coherence means a better qubit." truth="Only if gates are not slower by the same factor. An ion's T2 is about 6,700 times a transmon's, and its two qubit gate is about 170 times slower. Divide one by the other before deciding." />
          <Takeaway>Ions are identical and long lived, so they win on fidelity. They are slow to push, so they lose on speed. The fair number is gates per lifetime.</Takeaway>
        </Rail>
        </Split>
        <Worked title="Gates per lifetime, ion against transmon" question="Using the typical figures in this chapter's table, how many two qubit gates fit in one coherence time on each platform?"
          steps={[
            { do: 'Transmon: T2 is about 150 µs and a two qubit gate about 300 ns. 150 µs / 300 ns = 500.', why: 'T2 is the time a superposition keeps its phase. Dividing by the gate time counts the gates that fit inside it.' },
            { do: 'Ion: T2 is about 1 s and a two qubit gate about 50 µs. 1 s / 50 µs = 20,000.', why: 'The ion lives about 6,700 times longer and its gate is about 170 times slower.' },
            { do: 'Divide: 20,000 / 500 = 40.', why: 'The long life wins, but by a factor of 40, not by a factor of thousands.' },
          ]}
          answer="About 500 gates per lifetime for the transmon and about 20,000 for the ion. The ion is ahead by a factor of 40, far less than its coherence time alone suggests." />
        <SelfCheck question="Why can any ion in a chain perform a two qubit gate with any other, when a transmon can only gate with its neighbours on the chip?"
          answer="The ions are coupled through the motion of the whole chain, which every ion shares. A laser can link any two ions through that motion. Transmons are coupled by wires drawn on the chip, so each one reaches only the qubits it is wired to." />
      </Part>
      )}

      {/* 06 */}
      {show('part-neutral-atoms') && (
      <Part id="part-neutral-atoms" index={6} eyebrow="Held by light" title="Neutral atoms, held by light"
        lede="No charge to hold, so light holds them instead, a thousand at a time.">
        <Split lean>
        <Prose>
          <p>
            A neutral atom has no charge, so electric fields cannot hold it. It is held instead by a
            focused laser beam, an optical tweezer. Thousands of tweezers can be made from one laser
            and a hologram, which is why neutral atom arrays now hold over a thousand qubits.
          </p>
          <p>
            Two neutral atoms barely interact in their ground states. A laser lifts them into a
            Rydberg state: a highly excited state in which the outer electron orbits far from the
            nucleus and the atom becomes enormous. Two Rydberg atoms interact strongly, and a two
            qubit gate built on that takes under a microsecond. Outside the gate the interaction is
            off, so the atoms keep long coherence.
          </p>
          <p>
            The tweezers can also move, so which atoms are neighbours can change during a
            computation. The costs are different from the ion's: atoms are occasionally lost from
            their tweezers, and reading them out is slow and usually knocks them out.
          </p>
        </Prose>
        <Rail>
          <Trap claim="Neutral atoms are slow because they are atoms." truth="Their two qubit gates, under a microsecond, are faster than an ion's by about a factor of a hundred. What is slow is the readout and the reloading of lost atoms." />
          <Takeaway>Neutral atoms are held by light and coupled through Rydberg states. They scale to thousands and can be rearranged. They lose atoms and read out slowly.</Takeaway>
        </Rail>
        </Split>
        <SelfCheck question="Why do neutral atom arrays scale to thousands of qubits when ion chains stop at a few dozen?"
          answer="Tweezers are made by splitting one laser with a hologram, and a thousand tweezers cost little more than one. Ions repel each other and share one trap, so every extra ion makes the chain's motion harder to control. The trap is the bottleneck, not the atom." />
      </Part>
      )}

      {/* 07 */}
      {show('part-light-and-silicon') && (
      <Part id="part-light-and-silicon" index={7} eyebrow="Defined by what they lack" title="Photons and silicon spins"
        lede="Light that never decoheres but will not interact, and a transistor sized qubit that is hard to copy.">
        <Split lean>
        <Prose>
          <p>
            A photonic qubit is one particle of light in one of two paths, or in one of two time
            slots. Light does not decohere while it travels: a photon in a fibre is the same photon a
            kilometre later. It works at room temperature, and it is already how the internet moves
            information.
          </p>
          <p>
            Those advantages come with one large gap. Photons do not interact; two photons pass
            through each other. A two qubit gate therefore has to be built from beam splitters and a
            measurement, and it succeeds only some of the time. Photonic computing is the project of
            making that partial success enough, by attempting many gates and keeping the ones a
            detector confirms.
          </p>
          <p>
            A spin qubit in silicon is the spin of one electron held in a quantum dot, a region a few
            tens of nanometres across where the electron is trapped by gate voltages. It is made in a
            process close to a normal transistor's, so if it scales, it scales the way chips do.
            Isotopically purified silicon gives coherence times of milliseconds.
          </p>
          <p>
            The difficulty is uniformity. Every dot sits in a slightly different local environment,
            so every qubit has a slightly different frequency. Lining up a dozen has taken the field a
            decade.
          </p>
        </Prose>
        <Rail>
          <Trap claim="Photons are the obvious qubit because they do not decohere." truth="Not decohering and not interacting are the same fact. A photon that ignores its environment also ignores the other photon a gate needs it to feel." />
          <Takeaway>Photons: no decoherence at rest, no deterministic two qubit gates. Silicon spins: transistor sized, and the challenge is making two of them the same.</Takeaway>
        </Rail>
        </Split>
        <SelfCheck question="Why can a better beam splitter not turn a photonic two qubit gate into one that always works?"
          answer="A beam splitter acts on each photon separately, and photons do not interact, so no arrangement of beam splitters alone makes one photon's path depend on the other's. The entangling step comes from measuring some photons and keeping the runs where the detectors clicked the right way. Better optics raise the success rate but do not remove the measurement." />
      </Part>
      )}

      {/* 08 */}
      {show('part-diamond-topological') && (
      <Part id="part-diamond-topological" index={8} eyebrow="Defined by what they promise" title="Diamond, and a qubit that does not exist yet"
        lede="A room temperature spin built for sensing and networks, and a design still waiting for its first qubit.">
        <Split lean>
        <Prose>
          <p>
            A nitrogen vacancy centre, or NV centre, is a spin qubit in diamond: a nitrogen atom next
            to a missing carbon, deep inside a stiff, pure crystal. Its electron spin keeps its state
            for milliseconds at room temperature. A green laser resets it, and it answers in red
            light, brighter in one spin state than the other. It is the one qubit in this chapter you
            can run on a lab bench.
          </p>
          <p>
            That makes it the leading platform for quantum sensing, where a single defect measures a
            magnetic field a few nanometres away. It also leads in quantum networking, where two
            diamonds in different buildings have been entangled through a fibre. What it does not do
            well is scale on one chip: each defect lands where a nitrogen atom happened to be.
          </p>
          <p>
            A topological qubit is the one entry here with no device behind it yet. The proposal
            stores a qubit in a pair of Majorana modes, states that sit at the two ends of a
            superconducting nanowire, so that no local disturbance can read or flip it. If that works,
            much of the error correction in <LessonLink id="quantum_error_correction" /> and{' '}
            <LessonLink id="surface_code" /> would be done by the physics.
          </p>
          <p>
            Signatures consistent with Majoranas have been reported since 2012, and each time other
            explanations have also fitted the data. The honest status in 2026 is a hypothesis under
            test, funded because the payoff would be large.
          </p>
          <p>
            On the map in Fig. 4, predict which platform sits highest before you
            hover any of them. Then find the transmon and the ion and follow a
            dashed diagonal: every platform on one line gets the same gates per
            lifetime. Photons and topological qubits are missing, and that absence
            is the point.
          </p>
        </Prose>
        <Rail>
          <Figure id="map" label="Where each platform sits"
            caption="Two qubit gate time across, coherence time up, both on logarithmic axes. The dashed diagonals join points with the same number of gates per lifetime. Hover a platform to read that number. Photons and topological qubits are absent: photons have no idle lifetime to plot, and no topological qubit has been measured. Both absences are the story.">
            <ModalityMap />
          </Figure>
          <Takeaway>Diamond: room temperature, built for sensing and networking rather than counting. Topological: a promise, not yet a qubit.</Takeaway>
        </Rail>
        </Split>
        <SelfCheck question="An NV centre in this chapter's table has T2 of about 1 ms and a two qubit gate of about 5 µs. How many gates per lifetime is that, and why is diamond still worth building?"
          answer="1 ms / 5 µs = 200, fewer than the transmon's 500. Diamond is not built to run long circuits. It is built to sense fields at room temperature and to link to photons for networks, two jobs where a few excellent qubits matter more than gate count." />
      </Part>
      )}

      {/* 09 */}
      {show('part-scorecard') && (
      <Part id="part-scorecard" index={9} eyebrow="No winner" title="Reading a scorecard with no first place"
        lede="Five criteria, seven platforms, and a shape rather than a ranking. This is why several companies can each be right.">
        <Split lean>
        <Prose>
          <p>
            Put the platforms in five rows: gate speed, coherence, gates per lifetime, two qubit
            fidelity, and qubit count today. Rank each row. No platform is first in more than two
            rows. The ion leads fidelity and is last on speed, 250 times slower than the fastest
            platform. Neutral atoms lead the count and gates per lifetime, and do not lead fidelity.
            The scorecard has a shape, not a winner.
          </p>
          <p>
            This shape follows from the physics. A system that couples strongly to its controls, so it
            can be driven fast, also couples strongly to its environment, so it decoheres fast. A
            system isolated enough to live for seconds is hard to push. Every platform is a point on
            that trade.
          </p>
          <p>
            Neutral atoms come closest to escaping it, because their Rydberg interaction is switched
            on only during a gate. Their costs, atom loss and slow readout, are not rows in this
            table. That is a reminder that any table leaves something out.
          </p>
          <p>
            Before you read Fig. 5, guess which platform is first on gates per
            lifetime. Then read down one column to see a platform's shape, and
            across one row to see how far apart the platforms are.
          </p>
        </Prose>
        <Rail>
          <RealWorld title="What a hardware announcement is telling you">
            <p>A claim of a thousand qubits is a claim about the count row alone. A claim of 99.9% two qubit fidelity is a claim about one row, usually made by the slowest platform. A claim of a million operations per second is a speed claim from a platform with short coherence.</p>
            <p>None are false. Each is one row of a five row table, and the chapter has given you the other four.</p>
          </RealWorld>
          <Takeaway>Fast to push usually means fast to lose. Every platform picks a point on that line. Read announcements as a row, not a verdict.</Takeaway>
        </Rail>
        </Split>
        <Figure id="scorecard" label="Rank, not value" wide
          caption="Each cell is a rank, 1 is best, with the order of magnitude figure beneath it. Read down a column to see a platform's shape. Read across a row to see how far apart the platforms are. Photons have no coherence or fidelity rank because those numbers do not apply to them; the topological column is empty because nothing has been measured.">
          <Scorecard />
        </Figure>
        <Worked title="Fill one row of the scorecard" question="Rank the five platforms with both numbers on gates per lifetime, T2 divided by the two qubit gate time."
          steps={[
            { do: 'Neutral atom: 1 s / 500 ns = 2,000,000.', why: 'Long coherence and a fast Rydberg gate together.' },
            { do: 'Ion: 1 s / 50 µs = 20,000. Spin in silicon: 1 ms / 200 ns = 5,000.', why: 'The spin is fast; the ion lives long.' },
            { do: 'Transmon: 150 µs / 300 ns = 500. Diamond: 1 ms / 5 µs = 200.', why: 'Short coherence for the transmon, slow two qubit gates for diamond.' },
            { do: 'Order them: atom, ion, spin, transmon, diamond.', why: 'Photons and topological qubits have no entry, because one of the two numbers does not exist.' },
          ]}
          answer="Atom first, then ion, spin, transmon, diamond. The transmon, which leads the count of processors in the cloud today, is fourth on this row. One row is not a verdict." />
        <SelfCheck question="A company announces a 1,000 qubit processor. Which rows of the scorecard does that claim tell you about, and what would you ask next?"
          answer="Only the qubit count row. You would ask for the two qubit fidelity and for gates per lifetime, because a thousand qubits that each survive a few hundred noisy gates cannot run the same circuits as fewer qubits that survive tens of thousands." />
      </Part>
      )}

      {/* 10 */}
      {show('part-recap') && (
      <Part id="part-recap" index={10} eyebrow="The chapter on one page" title="Every claim, and what it rests on"
        lede="One row per idea, with the formula, figure or worked example behind it.">
        <HardwareRecap caption="Kinds of Qubits, claim by claim" rows={RECAP} />
        <SelfCheck question="Which single number does this chapter use to compare platforms fairly, and which two quantities make it?"
          answer="Gates per lifetime: the coherence time T2 divided by the two qubit gate time. Either quantity alone misleads, because the platforms with long coherence are usually the ones with slow gates." />
      </Part>
      )}

      {isLastPage && (
      <ChapterExit label="Where this leaves you" lede="The physical qubit is chosen. The rest of this course builds the machine around it."
        settled={[
          'Say why a qubit needs a gap between the gaps, and why an LC oscillator fails.',
          'Design a transmon in the lab from its junction and capacitor, and read its frequency, anharmonicity and charge dispersion.',
          'Trade charge immunity against gate speed by moving EJ/EC, and watch the fastest clean gate change with the capacitor.',
          'Compare platforms by gates per lifetime, and say in one sentence what each of the seven trades.',
        ]}
        deferred={[
          <>How a chip is laid out: couplers, resonators, and why the lattice is heavy hex. Next, in <LessonLink id="superconducting_chip" />.</>,
          <>Ions and atoms as machines, then diamond and the solid state spins: <LessonLink id="trapped_ions_and_atoms" /> and <LessonLink id="diamond_and_spin_qubits" />.</>,
          <>Why 15 millikelvin, how a pulse becomes a gate, and how a few photons are read back: <LessonLink id="cryogenics_and_control" />.</>,
        ]}>
        <SeeIn3D lesson="qubit_modalities" />
      </ChapterExit>
      )}
    </ChapterRoot>
  )
}

import SectionRail from '../SectionRail.jsx'
import {
  ChapterRoot, ChapterCover, Part, Prose, Figure, RealWorld, Trap, Takeaway, Worked, SelfCheck, ChapterExit, Split, Row,
} from './Chapter.jsx'
import { chapterPagesFor, partIdsOnPage } from './chapterPages.js'
import TwoLevelLadder from './figures/TwoLevelLadder.jsx'
import TransmonDial from './figures/TransmonDial.jsx'
import ModalityCards from './figures/ModalityCards.jsx'
import ModalityMap from './figures/ModalityMap.jsx'
import Scorecard from './figures/Scorecard.jsx'
import './chapters.css'

/**
 * Kinds of Qubits, the first chapter of the hardware track.
 *
 * Every earlier chapter treats a qubit as two amplitudes. This one asks what
 * physical object holds them, and it is ordered against the way the subject
 * is usually taught, which is a tour of five technologies with a table at the
 * end. That order produces readers who can name the platforms and cannot say
 * why any of them is shaped the way it is. So:
 *
 *  - The first part is not a technology. It is the single requirement every
 *    technology meets: two levels you can address without touching a third.
 *    The harmonic oscillator fails it, and watching it fail is what makes the
 *    Josephson junction make sense when it arrives.
 *  - The transmon gets a whole part and the design lab, not because it is
 *    best but because it is the one platform whose design is two numbers.
 *    A reader who has moved E<sub>J</sub>/E<sub>C</sub> and watched charge noise vanish owns an
 *    idea that transfers: every platform is a trade, and its parameters are
 *    the terms.
 *  - Ions and atoms share a part because they are the same qubit held two
 *    ways. Photons and spins share one because each is defined by what it
 *    lacks rather than what it has.
 *  - The scorecard comes last and has no winner. That is the honest answer
 *    and the chapter is built to make the reader able to read it.
 *
 * Voice: as every chapter. Short sentences, plain words, no em dash in any
 * text a reader sees. Hardware numbers are ranges and say so.
 */

const FIGURES = ['ladder', 'dial', 'cards', 'map', 'scorecard']

const RECORD = [
  { k: 'Assumes', v: 'Level 1. A qubit as two amplitudes, gates as rotations, measurement as collapse.' },
  { k: 'Reading', v: 'Five short pages, about 30 minutes, plus the design lab' },
  { k: 'Figures', v: '5, all of them live' },
  { k: 'Practice', v: 'One transmon designed by hand, one self check per part' },
  { k: 'Ends with', v: 'A design lab and a six question check' },
]

export default function QubitModalities({ page = 0 }) {
  const pages = chapterPagesFor('qubit_modalities')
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
          <p className="chapter-page-open-eyebrow">Kinds of Qubits · Page {pages.indexOf(current) + 1} of {pages.length}</p>
          <h1 className="chapter-page-open-title">{current.title}</h1>
          <p className="chapter-page-open-lede">{current.lede}</p>
        </header>
      )}

      {isFirstPage && (
      <ChapterCover
        eyebrow="Hardware · Chapter 1"
        title="Kinds of Qubits"
        lede="So far a qubit has been two numbers. This chapter asks what holds them. The answer is not one thing: five different physical systems are being built into computers right now, and each one is a different bargain between how fast you can push it and how long it survives. By the end you will be able to read a hardware announcement and know which bargain was struck."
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
      <Part id="part-two-levels" index={1} eyebrow="The requirement" title="A qubit is two levels you can reach without touching a third"
        lede="Before any technology, the one test every candidate has to pass. The simplest oscillator fails it.">
        <Split>
        <Prose>
          <p>
            A qubit needs two states, and it needs a way to move between them that does not spill into anything else. That second half is the hard part. Real physical systems do not have two states. They have ladders of them.
          </p>
          <p>
            Take the simplest electrical resonator, a capacitor and an inductor. Its energy levels are evenly spaced, like rungs on a ladder. A microwave pulse tuned to lift the system from the bottom rung to the second also lifts it from the second to the third, because the gap is the same. You can never address the bottom two alone. The oscillator is not a qubit. It is a bucket that leaks upward.
          </p>
          <p>
            The fix is to make the ladder uneven. Replace the inductor with a Josephson junction, a thin insulating barrier between two superconductors, and the rungs bunch together going up. Now the 0 to 1 gap and the 1 to 2 gap differ. A pulse tuned to the first misses the second. The difference between those two gaps is called the anharmonicity, and it is the first number a hardware engineer quotes.
          </p>
        </Prose>
        <Figure id="ladder" label="Even rungs cannot be a qubit"
          caption="Left, an LC circuit: every rung the same distance apart, so the 0→1 arrow and the 1→2 arrow are the same length. Right, with a Josephson junction: the rungs squeeze upward by EC each step. Drag EC and watch the two arrows separate. When they differ by more than a pulse's bandwidth, a pulse can pick one.">
          <TwoLevelLadder />
        </Figure>
        </Split>
        <Row>
        <Trap claim="A qubit is any system with two states." truth="Every system has more than two. A qubit is a system whose bottom two you can drive without exciting the third. That is a property of the spacing, not of the count." />
        <Takeaway>Anharmonicity is the gap between the gaps. Without it there is no qubit, only an oscillator. With it, a pulse can choose one rung.</Takeaway>
        </Row>
        <SelfCheck question="A pulse lasting 10 ns has a frequency spread of roughly 100 MHz. What is the smallest anharmonicity that still lets it drive 0→1 without touching 1→2?" answer="About 100 MHz or more. If the two transitions are closer than the pulse's spread, the pulse cannot tell them apart. This is why transmons run at 200 to 300 MHz of anharmonicity and why their gates are tens of nanoseconds, not shorter." />
      </Part>
      )}

      {/* 02 */}
      {show('part-transmon') && (
      <Part id="part-transmon" index={2} eyebrow="Two numbers" title="The transmon is a bargain written in two energies"
        lede="The platform behind IBM and Google, designed from exactly two quantities, and why one ratio between them changed everything in 2007.">
        <Prose>
          <p>
            A transmon is a Josephson junction in parallel with a capacitor, cooled to about 15 millikelvin. It is described by two energies. E<sub>J</sub>, the Josephson energy, is set by the junction: a bigger or thinner junction passes more supercurrent and has a larger E<sub>J</sub>. E<sub>C</sub>, the charging energy, is set by the capacitor: E<sub>C</sub> = e² / 2C, so a bigger capacitor gives a smaller E<sub>C</sub>.
          </p>
          <p>
            Everything you can measure follows from those two. The qubit frequency is about the square root of 8 E<sub>J</sub> E<sub>C</sub>, minus E<sub>C</sub>. The anharmonicity is about minus E<sub>C</sub>. And the sensitivity to stray charge, the thing that killed the transmon's ancestor, falls off exponentially with the square root of E<sub>J</sub> / E<sub>C</sub>.
          </p>
          <p>
            That last line is the discovery. The ancestor, the Cooper pair box, had E<sub>J</sub> about equal to E<sub>C</sub>. Every stray electron that landed near it shifted its frequency by megahertz, and the qubit forgot its phase in nanoseconds. The 2007 insight was to add a large capacitor and push E<sub>J</sub> / E<sub>C</sub> to 50 or more. Charge sensitivity dropped by a factor of a million. The cost was a smaller anharmonicity, which means slower gates. The transmon is the decision to pay that cost.
          </p>
        </Prose>
        <Figure id="dial" label="One ratio, two consequences"
          caption="EC is held at 250 MHz while you turn EJ / EC. The frequency and anharmonicity barely move. The charge dispersion, on a log scale underneath, crosses from megahertz to hertz. The coloured label names the regime; above 50 is where every shipping superconducting qubit sits.">
          <TransmonDial />
        </Figure>
        <Worked title="Design a transmon by hand" question="A junction with critical current 25 nA and a capacitor of 80 fF. What qubit comes out?"
          steps={[
            { do: 'EJ = Φ₀ Ic / 2π. With Φ₀ / 2πh = 0.497 GHz per nA, EJ = 25 × 0.497 = 12.4 GHz.', why: 'The junction sets EJ alone. Nothing about the capacitor enters.' },
            { do: 'EC = e² / 2C. In these units that is 19.4 GHz·fF / C = 19.4 / 80 = 0.24 GHz.', why: 'The capacitor sets EC alone. Bigger pad, smaller EC.' },
            { do: 'EJ / EC = 12.4 / 0.24 = 51. Transmon regime.', why: 'Above about 50 the charge dispersion is below the linewidth and stops mattering.' },
            { do: 'f01 = √(8 × 12.4 × 0.24) − 0.24 = 4.88 − 0.24 = 4.64 GHz. Anharmonicity −240 MHz.', why: 'Inside the 4 to 6 GHz band the control electronics are built for, with enough anharmonicity for 20 ns gates.' },
          ]}
          answer="A 4.6 GHz transmon with −240 MHz anharmonicity and kilohertz charge dispersion. Those are the numbers on a real IBM qubit, and the lab at the end of the chapter lets you move the two knobs and watch them change." />
        <Row>
        <RealWorld title="What the fab actually sets">
          <p>The junction is two aluminium films with about a nanometre of aluminium oxide between them, made by evaporating metal through a shadow mask at two angles. Its area, a few hundred nanometres on a side, sets I<sub>c</sub> and so E<sub>J</sub>. The capacitor is two pads of aluminium on sapphire or silicon, hundreds of micrometres across; their shape sets C. Neither can be trimmed after the chip is cold, which is why designers simulate first.</p>
        </RealWorld>
        <Takeaway>Junction sets EJ. Capacitor sets EC. Their ratio buys immunity to charge noise, and the price is anharmonicity, which is gate speed.</Takeaway>
        </Row>
      </Part>
      )}

      {/* 03 */}
      {show('part-atoms') && (
      <Part id="part-atoms" index={3} eyebrow="Nature's qubits" title="Ions and atoms: the same qubit, held two ways"
        lede="A single atom is a perfect two level system, identical to every other atom of its kind. The engineering is entirely in how you hold it.">
        <Prose>
          <p>
            An atom's energy levels are set by physics, not by a fab. Two ytterbium ions are as alike as two electrons. That solves the problem every fabricated qubit has, which is that no two are quite the same, and it is why atomic platforms post the best gate fidelities.
          </p>
          <p>
            A trapped ion is an atom with one electron removed, so it carries a charge and can be held by electric fields in a vacuum chamber. The qubit is two long lived internal levels. Gates are laser pulses. Two ions talk to each other through their shared motion in the trap, which means any ion in a chain can talk to any other. The cost is speed: a two qubit gate takes tens of microseconds, and a chain longer than a few dozen ions becomes hard to control.
          </p>
          <p>
            A neutral atom has no charge, so it is held instead by a focused laser beam, an optical tweezer. Thousands of tweezers can be made from one laser and a hologram, which is why neutral atom arrays now hold over a thousand qubits. Two atoms interact only when a laser lifts them into a huge, highly excited Rydberg state, and that interaction is fast, under a microsecond. The tweezers can also move, so the wiring of the computer can change during a computation.
          </p>
        </Prose>
        <Figure id="cards" label="Three questions every platform answers"
          caption="Pick a platform. The three questions stay in the same place on every card: what holds the two levels, how you push it, how you read it. Compare answers across cards rather than reading each card as a description.">
          <ModalityCards />
        </Figure>
        <Row>
        <Trap claim="Longer coherence means a better qubit." truth="Only if gates are not slower by the same factor. An ion's T2 is ten thousand times a transmon's, and its two qubit gate is a hundred times slower. Divide one by the other before deciding." />
        <Takeaway>Atoms are identical and long lived, so they win on fidelity. They are slow to push, so they lose on speed. Ions hold with electricity and talk all to all. Atoms hold with light and can be rearranged.</Takeaway>
        </Row>
        <SelfCheck question="Why do neutral atom arrays scale to thousands of qubits when ion chains stop at a few dozen?" answer="Tweezers are made by splitting one laser with a hologram, and a thousand tweezers cost little more than one. Ions repel each other and share one trap, so every extra ion makes the chain's motion harder to control. The trap is the bottleneck, not the atom." />
      </Part>
      )}

      {/* 04 */}
      {show('part-light-and-silicon') && (
      <Part id="part-light-and-silicon" index={4} eyebrow="Defined by what they lack" title="Photons, spins, diamond, and a qubit that does not exist yet"
        lede="Four platforms defined by what they lack or what they promise: no decoherence but no gate, a transistor sized qubit that is hard to duplicate, a room temperature sensor, and a design still waiting for its first qubit.">
        <Split lean>
        <Prose>
          <p>
            A photonic qubit is one particle of light in one of two paths, or in one of two time slots. Light does not decohere while it travels; a photon in a fibre is the same photon a kilometre later. It works at room temperature and it is already how the internet moves information. Those are large advantages, and they come with one large gap. Photons do not interact. Two photons pass through each other. A two qubit gate therefore has to be built from beam splitters and a measurement, and it succeeds only some of the time. Photonic computing is the project of making that some of the time enough.
          </p>
          <p>
            A spin qubit is the spin of one electron held in a quantum dot in silicon, a few tens of nanometres across. It is made in a process close to a normal transistor's, which is the whole attraction: if it scales, it scales the way chips do. Isotopically purified silicon gives coherence times of milliseconds. The difficulty is uniformity. Every dot sits in a slightly different local environment, so every qubit has a slightly different frequency, and lining up a dozen has taken the field a decade.
          </p>
          <p>
            A nitrogen vacancy centre is a spin qubit in diamond rather than silicon: a nitrogen atom next to a missing carbon, deep inside a crystal so stiff and so pure that the spin keeps its state for milliseconds at room temperature. A green laser resets it and it answers in red light, brighter in one spin state than the other. It is the one qubit in this chapter you can run on a lab bench. That makes it the leading platform for quantum sensing, where a single defect measures a magnetic field a few nanometres away, and for quantum networking, where two diamonds in different buildings have been entangled through a fibre. What it does not do well is scale on one chip: each defect lands where the nitrogen happened to be.
          </p>
          <p>
            A topological qubit is the one entry here with no device behind it yet. The proposal stores a qubit in a pair of Majorana modes at the two ends of a superconducting nanowire, so that no local disturbance can read or flip it. If that works, most of the error correction the later levels of this course spend their effort on would be done by the physics. Signatures consistent with Majoranas have been reported since 2012 and each time other explanations have also fitted the data. The honest status in 2026 is a hypothesis under test, funded because the payoff would be large.
          </p>
        </Prose>
        <Figure id="map" label="Where each platform sits"
          caption="Two qubit gate time across, coherence time up, both on logarithmic axes. The dashed diagonals join points with the same number of gates per lifetime. Hover a platform to read that number. Photons and topological qubits are absent: photons have no idle lifetime to plot, and no topological qubit has been measured. Both absences are the story.">
          <ModalityMap />
        </Figure>
        </Split>
        <Takeaway>Photons: no decoherence at rest, no deterministic gates. Spins: a transistor sized qubit, and the challenge is making two the same. Diamond: room temperature, built for sensing and networking rather than counting. Topological: a promise, not yet a qubit.</Takeaway>
      </Part>
      )}

      {/* 05 */}
      {show('part-scorecard') && (
      <Part id="part-scorecard" index={5} eyebrow="No winner" title="Reading a scorecard with no first place"
        lede="Five criteria, five platforms, and a shape rather than a ranking. This is why five companies can each be right.">
        <Prose>
          <p>
            Put the platforms in five rows: gate speed, coherence, gates per lifetime, two qubit fidelity, and qubit count today. Rank each row. No platform is first in more than two rows. The one that leads fidelity trails speed by a factor of a thousand. The one that leads count trails fidelity. The scorecard has a shape, not a winner.
          </p>
          <p>
            This is not a temporary state that engineering will resolve. It follows from the physics. A system that couples strongly to its controls, so it can be driven fast, also couples strongly to its environment, so it decoheres fast. A system that is isolated enough to live for seconds is hard to push. Every platform is a point on that trade, and the interesting question about any hardware announcement is which direction along it the team chose to move.
          </p>
        </Prose>
        <Figure id="scorecard" label="Rank, not value" wide
          caption="Each cell is a rank, 1 is best, with the order of magnitude figure beneath it. Read down a column to see a platform's shape. Read across a row to see how far apart the platforms are. Photons have no coherence or fidelity rank because those numbers do not apply to them; the topological column is empty because nothing has been measured.">
          <Scorecard />
        </Figure>
        <Row>
        <RealWorld title="What a hardware announcement is telling you">
          <p>A claim of a thousand qubits is a claim about the count row alone. A claim of 99.9% two qubit fidelity is a claim about one row, usually made by the slowest platform. A claim of a million operations per second is a speed claim from the platform with the shortest coherence. None are false. Each is one row of a five row table, and the chapter has given you the other four.</p>
        </RealWorld>
        <Takeaway>Fast to push means fast to lose. Every platform picks a point on that line. Read announcements as a row, not a verdict.</Takeaway>
        </Row>
        <ChapterExit label="Where this leaves you" lede="The physical qubit is chosen. The next chapters build the machine around it."
          settled={[
            'A qubit is two levels with a gap between the gaps. The oscillator fails; the junction fixes it.',
            'A transmon is two energies, and their ratio trades charge immunity for gate speed.',
            'Atoms are identical and slow. Photons are lossless and cannot interact. Spins are small and hard to match. Diamond works warm and senses. Topological is a hypothesis.',
            'The fair comparison is gates per lifetime, and on it the platforms are closer than their headline numbers.',
          ]}
          deferred={[
            'How a chip is laid out: couplers, resonators, and why the lattice is heavy hex. Chapter 2.',
            'Ions and atoms as machines, then diamond and the solid state spins. Chapters 3 and 4.',
            'Why 15 millikelvin, how a pulse becomes a gate, and how a few photons are read back. Chapter 5.',
          ]} />
      </Part>
      )}
    </ChapterRoot>
  )
}

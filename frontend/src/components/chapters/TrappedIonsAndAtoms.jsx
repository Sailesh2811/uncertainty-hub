import SectionRail from '../SectionRail.jsx'
import {
  ChapterRoot, ChapterCover, Part, Prose, Figure, RealWorld, Trap, Takeaway, Worked, SelfCheck, ChapterExit, Split, Row,
} from './Chapter.jsx'
import { chapterPagesFor, partIdsOnPage } from './chapterPages.js'
import TrapPotential from './figures/TrapPotential.jsx'
import FluorescenceReadout from './figures/FluorescenceReadout.jsx'
import ChainModes from './figures/ChainModes.jsx'
import RydbergBlockade from './figures/RydbergBlockade.jsx'
import './chapters.css'

/**
 * Ions and Atoms as Machines, the third hardware chapter.
 *
 * Chapter 1 said atoms are nature's qubits, identical and long lived, and
 * that the engineering is in how you hold them. This chapter is that
 * engineering, for the two ways of holding: an electric trap for a charged
 * atom, a focused laser for a neutral one. It is ordered as a machine is
 * built: hold the atom, define and read the qubit, make two atoms talk,
 * then the neutral atom variant of each step, then what the machines are
 * for.
 *
 *  - The trap comes first because it is the part nobody expects: you cannot
 *    hold a charge still, so you shake it. The figure is the flipping
 *    saddle; the number is q.
 *  - Readout is second and is the platform's quiet superpower: counting
 *    photons for long enough gives errors a transmon cannot reach.
 *  - Gates through shared motion, and the mode crowding that caps a chain,
 *    are third, because they explain both the best fidelities and the
 *    smallest qubit counts in the field.
 *  - Neutral atoms get one part: same atom, held by light, coupled by
 *    making it briefly enormous. The r⁶ is the whole story.
 *
 * All numbers come from figures/trapMath.js; the five ion equilibrium and
 * mode frequencies are asserted against James (1998) in the test.
 */

const FIGURES = ['trap', 'fluorescence', 'modes', 'blockade']

const RECORD = [
  { k: 'Assumes', v: 'Hardware chapter 1: what an atom qubit is and why it is identical to its neighbours.' },
  { k: 'Reading', v: 'Five short pages, about 35 minutes, plus the ion trap lab' },
  { k: 'Figures', v: '4, all of them live' },
  { k: 'Practice', v: 'One trap checked for stability by hand, one blockade radius computed, one self check per part' },
  { k: 'Ends with', v: 'A shot budget lab and a six question check' },
]

export default function TrappedIonsAndAtoms({ page = 0 }) {
  const pages = chapterPagesFor('trapped_ions_and_atoms')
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
          <p className="chapter-page-open-eyebrow">Ions and Atoms as Machines · Page {pages.indexOf(current) + 1} of {pages.length}</p>
          <h1 className="chapter-page-open-title">{current.title}</h1>
          <p className="chapter-page-open-lede">{current.lede}</p>
        </header>
      )}

      {isFirstPage && (
      <ChapterCover
        eyebrow="Hardware · Chapter 3"
        title="Ions and Atoms as Machines"
        lede="An atom is a qubit nature made, identical to every other of its kind and able to hold a state for seconds. Chapter 1 said the engineering is entirely in how you hold it. This chapter is that engineering: an electric trap that works only because it shakes, a readout that counts photons, gates carried by the shared motion of a chain, and then the same atom held by light and coupled by making it briefly enormous."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Explain why a charge cannot be held by static fields, and check a Paul trap for stability from its three numbers.</li>
            <li>Describe fluorescence readout and say why its error falls as the detection window grows.</li>
            <li>Explain how two ions that never touch perform a gate, and why a long chain makes that gate slow.</li>
            <li>Compute a Rydberg blockade radius and say why r⁶ makes it a switch.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-trap') && (
      <Part id="part-trap" index={1} eyebrow="Hold it by shaking it" title="You cannot hold a charge still, so you shake the field"
        lede="A theorem says no arrangement of static electrodes can trap an ion. The Paul trap gets around it by never being static.">
        <Split>
        <Prose>
          <p>
            An ion is an atom with one electron removed, so it carries a charge, and a charge can be pushed with electric fields. The obvious plan is to build a little electric bowl and let the ion settle at the bottom. Earnshaw's theorem says you cannot. Any static electric potential in empty space is a saddle: it curves up in some directions and down in others, and the ion always has a way to roll out. There is no static bowl.
          </p>
          <p>
            The Paul trap uses the saddle anyway, by flipping it. Apply a radio frequency voltage, a few hundred volts at tens of megahertz, to the electrodes, and the hill and the valley swap places millions of times a second. In any instant the ion is being pushed out along one axis. But the push is stronger the further the ion is from the centre, and half a cycle later the same axis is pulling in. Averaged over a cycle, the ion is pushed inward along every axis. The average of a flipping saddle is a bowl.
          </p>
          <p>
            One number decides whether that works: q = 2eV0 / (m r0² Ω²), the RF push relative to how fast it flips. Below about 0.9 the ion sits in the averaged bowl and oscillates in it at the secular frequency, about qΩ / 2√2, a few megahertz. Above 0.9 the oscillation grows every cycle and the ion is gone. Turn the amplitude up and you lose it; turn the frequency up and you hold it harder.
          </p>
        </Prose>
        <Figure id="trap" label="The flipping saddle and its average"
          caption="The solid curve is the potential along one axis, the dashed along the other, swapping at the RF frequency. The sliders set the three numbers in q. Watch q cross 0.9 as you raise the amplitude, and recover the trap by raising the frequency instead of lowering the voltage.">
          <TrapPotential />
        </Figure>
        </Split>
        <Worked title="Check a trap for stability" question="A ytterbium ion in a trap with 200 V RF at 25 MHz and electrodes 150 µm away. Is it held?"
          steps={[
            { do: 'q = 2eV0 / (m r0² Ω²). Ω = 2π × 25 MHz; m = 171 atomic mass units; r0 = 150 µm.', why: 'The Mathieu parameter. Everything about the trap is in these three numbers and the ion mass.' },
            { do: 'Numerator: 2 × 1.6e-19 × 200 = 6.4e-17. Denominator: 2.84e-25 × (1.5e-4)² × (1.57e8)² = 1.58e-16.', why: 'SI units throughout. The mass is 171 × 1.66e-27 kg.' },
            { do: 'q = 0.41. Below 0.908, so the ion is trapped, with a secular frequency near 0.41 × 25 / 2.83 = 3.6 MHz.', why: 'Comfortably inside the stable region; real traps run q between 0.1 and 0.5.' },
          ]}
          answer="Yes. q ≈ 0.4 and the ion oscillates at about 3.6 MHz in the averaged well. Doubling the voltage would push q to 0.8, at the edge." />
        <Row>
        <Trap claim="The ion sits still in the trap." truth="It never does. It is driven at the RF frequency (micromotion) and oscillates in the averaged well (secular motion). Laser cooling shrinks the secular motion to its quantum ground state, a few nanometres, but the ion is a moving thing held by an average." />
        <Takeaway>Static fields make saddles, never bowls. Flip the saddle fast enough and its average is a bowl. q below 0.9 is the condition; the secular frequency is how stiff the bowl is.</Takeaway>
        </Row>
      </Part>
      )}

      {/* 02 */}
      {show('part-readout') && (
      <Part id="part-readout" index={2} eyebrow="Count the photons" title="The qubit is two levels of one atom, and you read it by making it glow"
        lede="The states are chosen for being deaf to the world. The readout is a laser that makes one of them shine.">
        <Prose>
          <p>
            The qubit lives in two hyperfine levels of the ion's ground state: two arrangements of the nuclear and electron spins, split by a fixed microwave frequency, 12.6 GHz in ytterbium 171. These are the states atomic clocks use, chosen for the same reason: their splitting barely depends on magnetic fields, so the qubit's phase drifts slowly. A T2 of seconds is routine, and with the right choice of states, minutes.
          </p>
          <p>
            Gates are laser or microwave pulses at that splitting, taking microseconds. Before any gate the ion is cooled: a laser tuned just below an optical transition takes energy out with every scattered photon, until the ion sits in the ground state of its motion in the trap. That takes about half a millisecond and happens on every shot.
          </p>
          <p>
            Readout is state dependent fluorescence. A laser at a chosen optical transition scatters photons off one qubit state continuously, millions per second, and is far off resonance for the other, which stays dark. A lens collects a few percent of the light onto a detector and you count. The bright state gives tens of photons in a few hundred microseconds; the dark state gives one or two from background. A threshold between the two is the bit, and because the two Poisson distributions separate as the window grows, the error can be pushed below a tenth of a percent, then a hundredth, by waiting longer. No other platform reads this well. None reads this slowly.
          </p>
        </Prose>
        <Figure id="fluorescence" label="Two Poisson histograms and a threshold"
          caption="Grey: photons counted from the dark state. Blue: from the bright state. Lengthen the detection window and the two pull apart; the dashed line is the best threshold and the error card is the overlap past it. Hundreds of microseconds buy errors a transmon readout cannot reach in one.">
          <FluorescenceReadout />
        </Figure>
        <Row>
        <RealWorld title="Why the qubit states are called clock states">
          <p>The same two hyperfine levels define the second in caesium clocks and ytterbium ion clocks. Their splitting is set by the atom, is the same in every atom of the isotope, and shifts only quadratically with a stray magnetic field. A qubit built on them inherits all of that: no fabrication scatter, no frequency crowding, and a phase that survives for seconds. Chapter 2's heavy hex problem does not exist here because there is nothing to scatter.</p>
        </RealWorld>
        <Takeaway>The qubit is a clock transition, identical in every ion and deaf to the world. Readout counts photons from a state that glows against one that does not, and trades time for an error no other platform matches.</Takeaway>
        </Row>
        <SelfCheck question="A readout at 200 µs has an error of 0.05%. Roughly what happens to the error if the window is doubled, and what is the cost?" answer="The bright and dark means both double, so the distributions separate further and the error falls by orders of magnitude, not by half. The cost is 200 more microseconds on every shot, on a platform where a shot already takes about a millisecond." />
      </Part>
      )}

      {/* 03 */}
      {show('part-gates') && (
      <Part id="part-gates" index={3} eyebrow="Through the motion" title="Two ions that never touch, coupled by the chain they share"
        lede="The gate that gives ions the best fidelities in the field, and the crowding that caps how many ions can share it.">
        <Prose>
          <p>
            Ions in a trap repel each other, so a line of them settles into a crystal a few micrometres apart, and the Coulomb repulsion couples their motion. Push one and they all move. The chain has collective ways of vibrating, its normal modes: all ions swaying together at the trap frequency, alternate ions moving in opposite directions at a higher one, and so on, N modes for N ions.
          </p>
          <p>
            A two qubit gate uses one of those modes as a bus. A laser applies a force on each ion that depends on its qubit state. Because the force acts on a shared mode, the motion of the chain ends up correlated with both spins, and after one full cycle of the mode the motion returns to where it started while the spins have picked up a phase that depends on both of them. That is the Mølmer Sørensen gate. It touches the motion only in passing, so it is insensitive to how hot the ions are, and it gives the best two qubit fidelities measured on any platform, above 99.9 percent. Because every ion shares the modes, any ion can be gated with any other. No lattice, no routing.
          </p>
          <p>
            The price is set by counting modes. The lowest mode sits at the trap frequency and the highest is bounded, so N modes must fit in a fixed band. Add ions and the gaps between modes shrink, roughly as 1/N². A gate that addresses one mode has to last longer than one over the gap to its neighbours, or it drives the wrong mode too. Past twenty ions or so the gaps are tens of kilohertz and gates stretch past a hundred microseconds. This is why the largest single chains are around thirty ions and why Quantinuum's processors hold their ions in short chains and physically shuttle them between zones of the trap to bring pairs together.
          </p>
        </Prose>
        <Figure id="modes" label="More ions, closer modes, slower gates"
          caption="Top: the equilibrium chain, spacing set by Coulomb repulsion against the trap. Middle: the axial mode frequencies, the lowest always at the trap frequency. Drag the ion count up and watch the modes crowd and the gate time floor rise.">
          <ChainModes />
        </Figure>
        <Row>
        <Trap claim="All to all connectivity means an ion computer has no wiring problem." truth="It moves the problem from space to time. Every ion can talk to every other, but the shared bus gets slower and noisier as the chain grows. The compiler's job on a transmon chip is routing; on an ion chain it is scheduling, and past a few dozen ions it is shuttling." />
        <Takeaway>Ions share their motion, and a state dependent push on one mode entangles the spins: the Mølmer Sørensen gate, the best fidelity in the field. N ions give N modes under one ceiling, so long chains mean slow gates.</Takeaway>
        </Row>
        <SelfCheck question="A five ion chain has its lowest axial mode at 1 MHz. Where is the next one, and why is that number the same for any trap?" answer="At √3 MHz, about 1.73 MHz. The breathing mode, ions stretching outward from the centre, is always √3 times the centre of mass mode because both are set by the same Coulomb and trap forces; only the ratio survives. The figure shows 1.732 for any trap frequency." />
      </Part>
      )}

      {/* 04 */}
      {show('part-atoms') && (
      <Part id="part-atoms" index={4} eyebrow="Held by light" title="Neutral atoms: the same qubit, held by a laser and coupled by making it enormous"
        lede="Take the charge away and the electric trap stops working. Use light instead, and a thousand traps cost little more than one.">
        <Split lean>
        <Prose>
          <p>
            A neutral atom has no charge for a Paul trap to grip. It does have a polarisability: a strong laser beam, focused to a spot a micrometre across, induces a dipole in the atom and pulls it toward the brightest point. That spot is an optical tweezer, and a single rubidium or strontium atom will sit in it, cooled, for seconds. Split one laser with a hologram or a pair of acoustic deflectors and you have a thousand tweezers in a grid, each holding one atom, imaged all at once on a camera. That is how the largest arrays reached over a thousand qubits.
          </p>
          <p>
            Two atoms a few micrometres apart do not interact at all; that is the point of being neutral. To make a gate, a laser excites an atom to a Rydberg state, an orbit with a principal quantum number near 70, where the electron is thousands of times further from the nucleus than usual. That atom is now enormous and highly polarisable, and it shifts the Rydberg level of its neighbour by an energy C6 / r⁶. If the shift exceeds the laser's Rabi frequency, the neighbour cannot be excited while the first atom is: the Rydberg blockade. Drive two atoms inside the blockade radius for one Rabi cycle and three of their four joint states pick up one phase while the doubly excited state is forbidden. That asymmetry is a CZ gate, under a microsecond, at 99.5 percent in 2023.
          </p>
          <p>
            The r⁶ is what makes this work as a switch. Halve the distance and the shift grows 64 times. So there is a sharp radius, a few micrometres for rubidium, inside which atoms interact and outside which they do not, and the tweezers can move atoms in and out of it during the computation. The wiring of the computer is rearranged mid circuit. The costs are an atom occasionally lost from its tweezer, and a readout that is a camera exposure of tens of milliseconds and destroys the atom's state.
          </p>
        </Prose>
        <Figure id="blockade" label="The blockade radius is a switch"
          caption="The dashed circle is the blockade radius for the chosen Rabi frequency; the second atom is grey when it cannot be excited. Drag it across the boundary and watch the shift cross Ω. Then raise Ω: the radius shrinks, but only as the sixth root.">
          <RydbergBlockade />
        </Figure>
        </Split>
        <Worked title="Find the blockade radius" question="Rubidium atoms driven to a 70S Rydberg state with a Rabi frequency of 5 MHz. How close must two atoms be to blockade?"
          steps={[
            { do: 'The shift is C6 / r⁶ with C6 / h ≈ 8.6 × 10¹¹ Hz·µm⁶ for this state.', why: 'C6 grows as n¹¹; the choice of Rydberg level is the choice of interaction strength.' },
            { do: 'Set C6 / r⁶ = Ω: r⁶ = 8.6 × 10¹¹ / 5 × 10⁶ = 1.7 × 10⁵ µm⁶.', why: 'Blockade means the shift beats the drive.' },
            { do: 'r = (1.7 × 10⁵)^(1/6) ≈ 7.5 µm.', why: 'The sixth root: a factor of 64 in C6 or Ω moves the radius by only a factor of 2.' },
          ]}
          answer="About 7.5 µm. Atoms placed 4 µm apart are firmly inside and blockaded; atoms 12 µm apart do not see each other. Tweezers are typically spaced 5 µm, so nearest neighbours interact and next nearest do not." />
        <Takeaway>Light holds a neutral atom where charge cannot. A thousand tweezers come from one laser. Atoms ignore each other until one is made Rydberg; then C6 / r⁶ blockades the neighbour inside a sharp radius, and that forbidden state is the gate.</Takeaway>
      </Part>
      )}

      {/* 05 */}
      {show('part-uses') && (
      <Part id="part-uses" index={5} eyebrow="What they are for" title="What atomic machines are good at, and the shot budget"
        lede="The platform shape, the record devices as ranges, and then the lab: a whole shot, from cooling to readout, on a chain you set up.">
        <Prose>
          <p>
            Put the chapter together. Identical qubits with no fabrication scatter. Coherence of seconds. Gate fidelities at the top of the field. All to all connectivity within a chain, or a connectivity you can rearrange in an atom array. And on the other side: gates of tens of microseconds, readouts of hundreds, a half millisecond of cooling on every shot, and a chain that gets slower as it grows. An ion processor runs perhaps a thousand shots a second where a transmon runs a hundred thousand, and each of its shots is worth more.
          </p>
          <p>
            That shape decides the uses. Atomic machines are the platform for circuits that are deep in the sense of needing many good gates on few qubits, and for anything where a single wrong answer is expensive: chemistry at high precision, error correction experiments that need a low physical error rate to start from, and benchmarks where fidelity, not speed, is the score. Quantinuum's H2 ran 56 ions with two qubit errors near 0.1 percent in 2024. Neutral atoms took the other direction: QuEra's 256 atom analogue machine, Atom Computing's array of over a thousand, and the Harvard 2023 experiment that encoded 48 logical qubits in 280 atoms by moving them between zones mid circuit.
          </p>
          <p>
            What they are not for: anything needing a million shots in a minute, or a gate under a microsecond. And an open question for both: whether the laser systems that make them work, dozens of stabilised beams per machine today, can be engineered down to something a data centre can keep running.
          </p>
        </Prose>
        <Row>
        <RealWorld title="Numbers from the record devices, as ranges">
          <p>Ions: two qubit gate error 0.1 to 0.3 percent (Quantinuum, IonQ, Oxford Ionics, 2023 to 2025), readout error below 0.1 percent, T2 of seconds to minutes, 30 to 56 qubits per machine. Neutral atoms: two qubit gate error about 0.5 percent (Harvard, QuEra, 2023), arrays of 256 to 1200 atoms, coherence of seconds in the nuclear spin, readout of tens of milliseconds. Every figure is a population median.</p>
        </RealWorld>
        <Takeaway>Slow, exquisite, and identical. Atomic machines win wherever one good answer beats a million fast ones. Ions lead fidelity; atoms lead count; both pay in time on every shot.</Takeaway>
        </Row>
        <ChapterExit label="Where this leaves you" lede="You can now read an ion or atom machine as a shot budget. The next chapter changes the material entirely."
          settled={[
            'Static fields make saddles. A Paul trap flips the saddle; q below 0.9 is a trap, and the secular frequency is its stiffness.',
            'The qubit is a clock transition, read by counting photons from a bright state against a dark one.',
            'Gates travel through the shared motion. N ions give N modes under one ceiling, so long chains are slow.',
            'Tweezers hold neutral atoms; the Rydberg blockade, C6 / r⁶, is a sharp switch that makes a CZ gate.',
          ]}
          deferred={[
            'Diamond and the solid state spins: how a defect is made, why it works warm, and what it senses. Chapter 4.',
            'Why 15 millikelvin, and how a microwave pulse reaches a chip through a refrigerator. Chapter 5.',
          ]} />
      </Part>
      )}
    </ChapterRoot>
  )
}

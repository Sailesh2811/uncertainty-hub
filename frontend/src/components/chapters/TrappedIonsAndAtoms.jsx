import SectionRail from '../SectionRail.jsx'
import LessonLink from '../LessonLink.jsx'
import SeeIn3D from './SeeIn3D.jsx'
import {
  ChapterRoot,
  ChapterPageOpen, ChapterCover, Part, Prose, Figure, RealWorld, Trap, Takeaway, Worked, SelfCheck, ChapterExit, Split, Rail,
} from './Chapter.jsx'
import { useChapterPage } from './useChapterPage.js'
import TrapPotential from './figures/TrapPotential.jsx'
import FluorescenceReadout from './figures/FluorescenceReadout.jsx'
import ChainModes from './figures/ChainModes.jsx'
import RydbergBlockade from './figures/RydbergBlockade.jsx'
import HardwareRecap from './figures/HardwareRecap.jsx'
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
 *  - Neutral atoms get two parts: same atom, held by light, then coupled
 *    by making it briefly enormous. The r⁶ is the whole story.
 *  - The last page puts the platform together as a shot budget and ends
 *    with the chapter on one page.
 *
 * Ten parts, two per page, a self check in each. Four worked examples
 * (trap stability, readout window, blockade radius, shot budget) have their
 * numbers pinned in the chapter test.
 *
 * All numbers come from figures/trapMath.js; the five ion equilibrium and
 * mode frequencies are asserted against James (1998) in the test. Gates use
 * the transverse modes (chainForRadial), the ones that crowd into a fixed
 * band as a chain grows.
 */

const FIGURES = ['trap', 'fluorescence', 'modes', 'blockade']

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="qubit_modalities" />: what an atom qubit is and why it is identical to its neighbours. <LessonLink id="superconducting_chip" /> for the comparison with a fabricated qubit.</> },
  { k: 'Figures', v: '4, all of them live' },
  { k: 'Practice', v: 'Four worked examples (a trap checked for stability, a readout window, a blockade radius, a shot budget) and ten self checks' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'No static electric field can hold an ion.', rests: 'Earnshaw\'s theorem: a static potential in empty space is a saddle, never a bowl.' },
  { claim: 'A Paul trap holds it by flipping the saddle at radio frequency.', rests: 'The time average of a flipping saddle pushes inward on every axis.' },
  { claim: 'The trap holds while q stays below about 0.9.', rests: 'q = 2eV0 / (m r0² Ω²). The worked trap gives q = 0.41 and a 3.6 MHz secular frequency.' },
  { claim: 'The qubit is a clock transition, identical in every ion.', rests: 'Two hyperfine levels whose splitting moves only quadratically with a magnetic field.' },
  { claim: 'Readout error falls fast as the window grows.', rests: 'Two Poisson counts that separate: 0.02 percent at 150 µs, about 2 in 10 million at 300 µs.' },
  { claim: 'Any ion in a chain can be gated with any other.', rests: 'The Mølmer Sørensen gate pushes on a mode that every ion shares.' },
  { claim: 'Long chains have slow gates.', rests: 'N transverse modes in one fixed band: a 7 kHz gap and a gate over 130 µs at 32 ions.' },
  { claim: 'A neutral atom is held by light, a thousand at a time.', rests: 'An optical tweezer pulls a polarisable atom to the bright spot; one laser makes many spots.' },
  { claim: 'The Rydberg blockade is a sharp switch.', rests: 'The shift goes as C6 / r⁶: a 7.5 µm radius at 5 MHz for rubidium 70S.' },
  { claim: 'Atomic machines are slow per shot and accurate per shot.', rests: 'Cooling, gates and readout add to about a millisecond: under a thousand shots a second.' },
]

export default function TrappedIonsAndAtoms({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('trapped_ions_and_atoms', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="trapped_ions_and_atoms"
        title="Ions and Atoms as Machines"
        lede="An atom is a qubit nature made, identical to every other of its kind and able to hold a state for seconds. Kinds of Qubits said the engineering is entirely in how you hold it. This chapter is that engineering: an electric trap that works only because it shakes, a readout that counts photons, gates carried by the shared motion of a chain, and then the same atom held by light and coupled by making it briefly enormous."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Explain why a charge cannot be held by static fields, and check a Paul trap for stability from its three numbers.</li>
            <li>Describe fluorescence readout and say why its error falls as the detection window grows.</li>
            <li>Explain how two ions that never touch perform a gate, and why a long chain makes that gate slow.</li>
            <li>Compute a Rydberg blockade radius and say why r⁶ makes it a switch.</li>
            <li>Add up the time one shot takes on an ion processor.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-trap') && (
      <Part id="part-trap" index={1} eyebrow="Hold it by shaking it" title="Hold a charge by shaking the field"
        lede="How do you hold a charged atom still when a theorem says no static field can? The Paul trap gets around it by never being static.">
        <Split>
        <Prose>
          <p>
            An ion is an atom with one electron removed. It carries a charge, so electric fields can
            push it. The obvious plan is to build a small electric bowl and let the ion settle at the
            bottom.
          </p>
          <p>
            Earnshaw&apos;s theorem says you cannot. Any static electric potential in empty space is
            a saddle. It curves up in some directions and down in others, so the ion always has a
            way to roll out. There is no static bowl.
          </p>
          <p>
            The Paul trap uses the saddle anyway, by flipping it. A radio frequency (RF) voltage, a
            few hundred volts at tens of megahertz, is applied to the electrodes. The hill and the
            valley swap places millions of times a second. At any instant the ion is pushed outward
            along one axis. But that push is stronger the further the ion is from the centre, and
            half a cycle later the same axis pulls inward.
          </p>
          <p>
            Averaged over a cycle, the ion is pushed inward along every axis. The average of a
            flipping saddle is a bowl.
          </p>
          <p>
            Try it in Fig. 1. Raise the RF voltage and predict whether the Stability q card
            crosses 0.91, and the trap lets go, before you watch it happen. Then raise the
            frequency instead and watch q fall again while the secular frequency climbs.
          </p>
        </Prose>
        <Rail>
          <Figure id="trap" label="The flipping saddle and its average"
            caption="The solid curve is the potential along one axis and the dashed curve along the other; they swap at the RF frequency. The three sliders set the RF voltage, the RF frequency and the electrode distance, which the next part combines into one number, q. Raise the voltage and watch q cross 0.9 and the trap fail. Then recover it by raising the frequency instead of lowering the voltage.">
            <TrapPotential />
          </Figure>
          <Takeaway>Static fields make saddles, never bowls. Flip the saddle fast enough and its average is a bowl.</Takeaway>
        </Rail>
        </Split>
        <SelfCheck question="Why can a stronger static field not trap the ion where a weaker one failed?"
          answer="Making the field stronger makes the saddle steeper, not a different shape. It still curves down along some direction, so the ion still has a way out, now faster. Only a field that changes in time can average to a bowl." />
      </Part>
      )}

      {/* 02 */}
      {show('part-stability') && (
      <Part id="part-stability" index={2} eyebrow="One number" title="Whether the trap holds is decided by q"
        lede="The RF push compared with how fast it flips. Below 0.9 the ion is held; above it the ion is lost.">
        <Split lean>
        <Prose>
          <p>
            Write V0 for the RF amplitude, Ω for its angular frequency (2π times the frequency in
            hertz), r0 for the distance from the trap centre to an electrode, m for the ion&apos;s mass
            and e for its charge. The motion of an ion in a flipping field is described by
            Mathieu&apos;s equation, an equation for motion under a force that repeats in time.
          </p>
          <p>
            The Mathieu parameter q = 2eV0 / (m r0² Ω²) is the one number that decides the trap. It
            measures how far the RF pushes the ion during one flip, compared with the size of the
            trap. A small q means the field flips before the ion gets far.
          </p>
          <p>
            Below about 0.908 the ion sits in the averaged bowl. It oscillates there at the secular
            frequency, the slow back and forth in the averaged bowl, about qΩ / 2√2: a few megahertz.
            Above 0.908 the oscillation grows every cycle and the ion is gone. Turning up the
            amplitude raises q. Turning up the frequency lowers it.
          </p>
        </Prose>
        <Rail>
          <Trap claim="The ion sits still in the trap." truth="It never does. It is driven at the RF frequency (micromotion) and oscillates in the averaged well (secular motion). Laser cooling shrinks the secular motion to its quantum ground state, a few nanometres, but the ion is a moving thing held by an average." />
          <Takeaway>q below 0.9 is a trap. The secular frequency is how stiff the bowl is. Raise the frequency to hold the ion harder.</Takeaway>
        </Rail>
        </Split>
        <Worked title="Check a trap for stability" question="A ytterbium ion in a trap with 200 V RF at 25 MHz and electrodes 150 µm away. Is it held?"
          steps={[
            { do: 'q = 2eV0 / (m r0² Ω²). Ω = 2π × 25 MHz; m = 171 atomic mass units; r0 = 150 µm.', why: 'The Mathieu parameter defined above. Everything about the trap is in these three numbers and the ion mass.' },
            { do: 'Numerator: 2 × 1.6e-19 × 200 = 6.4e-17. Denominator: 2.84e-25 × (1.5e-4)² × (1.57e8)² = 1.58e-16.', why: 'SI units throughout. The mass is 171 × 1.66e-27 kg.' },
            { do: 'q = 0.41. Below 0.908, so the ion is trapped, with a secular frequency near 0.41 × 25 / 2.83 = 3.6 MHz.', why: 'Comfortably inside the stable region; real traps run q between 0.1 and 0.5.' },
          ]}
          answer="Yes. q ≈ 0.4 and the ion oscillates at about 3.6 MHz in the averaged well. Doubling the voltage would push q to 0.8, at the edge." />
        <SelfCheck question="The worked trap has its electrodes moved in from 150 µm to 100 µm, with the same 200 V at 25 MHz. Is the ion still held, and how would you rescue it?"
          answer="q goes as 1 / r0², so it rises by (150 / 100)² = 2.25, from 0.41 to about 0.91. That is just past 0.908, so the ion is lost. Raising the RF frequency to 40 MHz divides q by (40 / 25)², bringing it down to about 0.36, and the ion is held again with a secular frequency near 5 MHz." />
      </Part>
      )}

      {/* 03 */}
      {show('part-qubit') && (
      <Part id="part-qubit" index={3} eyebrow="Clock states" title="A qubit in two untouchable levels"
        lede="The states are chosen for being deaf to stray fields, and the ion is cooled before every shot.">
        <Split lean>
        <Prose>
          <p>
            The qubit lives in two hyperfine levels of the ion&apos;s ground state. Hyperfine levels
            are two arrangements of the nuclear spin and the electron spin. In ytterbium 171 they are
            split by a fixed microwave frequency, 12.6 GHz.
          </p>
          <p>
            Atomic clocks use these same states, and for the same reason. Their splitting barely
            depends on the magnetic field: it moves only with the square of a small stray field. So
            the qubit&apos;s phase drifts slowly. A T2 (the time a superposition keeps its phase) of
            seconds is routine, and with the right choice of states, minutes.
          </p>
          <p>
            Gates are laser or microwave pulses at that splitting, taking microseconds. Before any
            gate the ion is cooled. A laser tuned just below an optical transition removes a little
            motional energy with every photon it scatters. After about half a millisecond the ion
            sits in the ground state of its motion in the trap. This happens on every shot.
          </p>
        </Prose>
        <Rail>
          <RealWorld title="Why the qubit states are called clock states">
            <p>The same kind of hyperfine levels define the second in caesium clocks and ytterbium ion clocks. Their splitting is set by the atom and is the same in every atom of the isotope. A qubit built on them inherits that: no fabrication scatter, no frequency crowding, and a phase that survives for seconds. The frequency collision problem from <LessonLink id="superconducting_chip" /> does not exist here, because there is nothing to scatter.</p>
          </RealWorld>
          <Takeaway>The qubit is a clock transition, identical in every ion and nearly deaf to magnetic noise. Cooling to the motional ground state costs about half a millisecond on every shot.</Takeaway>
        </Rail>
        </Split>
        <SelfCheck question="Two ytterbium 171 ions sit in two different labs. Do their qubit frequencies need to be calibrated separately, the way two transmons do?"
          answer="Not the splitting itself. The 12.6 GHz is set by the atom, so it is the same in every ion of the isotope. What a lab calibrates is the small shift from its own stray fields, which is small because clock states respond only to the square of the field." />
      </Part>
      )}

      {/* 04 */}
      {show('part-readout') && (
      <Part id="part-readout" index={4} eyebrow="Count the photons" title="Read the qubit by making one state glow"
        lede="How do you tell two atomic states apart well enough to be almost never wrong? Scatter light off one and not the other, and count longer.">
        <Split>
        <Prose>
          <p>
            Readout is state dependent fluorescence. A laser at a chosen optical transition scatters
            photons off one qubit state continuously, millions per second. It is far off resonance
            for the other state, which stays dark.
          </p>
          <p>
            A lens collects a few percent of the light onto a detector, and you count photons for a
            fixed time, the detection window. The bright state gives tens of photons in a few hundred
            microseconds. The dark state gives one or two, from background light. A threshold count
            between the two is the bit.
          </p>
          <p>
            The photon count in each case follows a Poisson distribution: the spread of counts for
            random, independent arrivals at a fixed average rate. Both averages grow with the window,
            so the two distributions pull apart and overlap less. The error can be pushed below a
            tenth of a percent, then a hundredth, by waiting longer. No other platform reads this
            well. None reads this slowly.
          </p>
          <p>
            Widen the detection window in Fig. 2. Before the two histograms separate, predict
            where the dashed threshold will sit against the grey dark-state peak, then read the
            Readout error card as the window grows.
          </p>
        </Prose>
        <Rail>
          <Figure id="fluorescence" label="Two Poisson histograms and a threshold"
            caption="Grey, bunched near zero: the dark state. The filled histogram further right: the bright state. Lengthen the detection window and the two pull apart; the dashed line is the best threshold and the error card is the overlap past it. Hundreds of microseconds buy errors a transmon readout cannot reach in one.">
            <FluorescenceReadout />
          </Figure>
        </Rail>
        </Split>
        <Worked title="Choose a detection window" question="The detector collects 120,000 photons a second from the bright state and 4,000 a second of background. How good is a 150 µs readout?"
          steps={[
            { do: 'Mean counts in 150 µs: bright 120,000 × 150e-6 = 18, dark 4,000 × 150e-6 = 0.6.', why: 'A Poisson count has a mean equal to rate times time.' },
            { do: 'Try every threshold and keep the one with the smallest average error. The best is: 5 or fewer photons means dark.', why: 'The error is the bright state counting 5 or fewer, plus the dark state counting 6 or more, averaged.' },
            { do: 'The error at that threshold is about 0.018 percent.', why: 'Almost all of it is the bright tail falling to 5 or below.' },
            { do: 'Double the window to 300 µs: means 36 and 1.2, best threshold 10, error about 2 in 10 million.', why: 'Doubling the time does not halve the error. It cuts it by about a thousand.' },
          ]}
          answer="About 0.02 percent at 150 µs, already better than a transmon readout. At 300 µs it is about 2 in 10 million, paid for with 150 µs more on every shot." />
        <SelfCheck question="A readout at 200 µs has an error of 0.05%. Roughly what happens to the error if the window is doubled, and what is the cost?" answer="The bright and dark means both double, so the distributions separate further and the error falls by orders of magnitude, not by half. The cost is 200 more microseconds on every shot, on a platform where a shot already takes about a millisecond." />
      </Part>
      )}

      {/* 05 */}
      {show('part-chain') && (
      <Part id="part-chain" index={5} eyebrow="A crystal of ions" title="Ions in a line share their motion"
        lede="Coulomb repulsion holds the ions apart and ties their movements together into normal modes.">
        <Split lean>
        <Prose>
          <p>
            Ions in the same trap repel each other. The trap pushes them toward the centre and the
            repulsion pushes them apart, so a line of ions settles into a crystal a few micrometres
            apart. Two ytterbium ions in a 1 MHz axial well sit about 3.5 µm apart. The axial
            direction is along the line; the transverse directions are sideways to it.
          </p>
          <p>
            The same repulsion couples their motion. Push one ion and they all move. The chain
            therefore has collective ways of vibrating called normal modes: patterns in which every
            ion oscillates at one shared frequency. N ions have N modes along the line, and N more
            in each sideways direction.
          </p>
          <p>
            Along the line, the lowest mode is all ions swaying together at the trap frequency. This
            is the centre of mass mode. The next is the breathing mode, the ions stretching outward
            from the centre and back.
          </p>
        </Prose>
        <Rail>
          <Trap claim="Each ion in the chain has its own motion." truth="Not after the repulsion couples them. A push on one ion is shared across the whole chain as a mix of normal modes. That sharing is a cost when you want an ion left alone, and the whole basis of the two qubit gate in the next part." />
          <Takeaway>A chain of N ions is one crystal with N shared modes along its axis and N in each sideways direction. Push one ion and every ion moves.</Takeaway>
        </Rail>
        </Split>
        <SelfCheck question="A five ion chain has its lowest axial mode at 1 MHz. Where is the next one, and why is that number the same for any trap?" answer="At √3 MHz, about 1.73 MHz. The breathing mode is always √3 times the centre of mass mode because both are set by the same Coulomb and trap forces; only the ratio survives. The same holds for any number of ions." />
      </Part>
      )}

      {/* 06 */}
      {show('part-gates') && (
      <Part id="part-gates" index={6} eyebrow="Through the motion" title="Two ions coupled by the chain they share"
        lede="How do two ions that never touch run a gate, and why does a longer chain make that gate slower?">
        <Split>
        <Prose>
          <p>
            A two qubit gate uses a shared mode as a bus. A laser applies a force on each of two ions
            that depends on its qubit state. Because the force acts on a shared mode, the chain&apos;s
            motion becomes correlated with both spins. After one full cycle of the mode the motion
            returns to where it started, and the spins have picked up a phase that depends on both of
            them. That is the Mølmer Sørensen gate.
          </p>
          <p>
            The gate touches the motion only in passing, so it barely cares how warm the ions are.
            It gives the best two qubit fidelities measured on any platform, above 99.9 percent.
            Every ion shares the modes, so any ion can be gated with any other. There is no lattice
            and no routing.
          </p>
          <p>
            The price comes from counting modes. Gates usually run on the transverse modes. The
            highest is the whole chain swaying sideways at the radial trap frequency. To keep a long
            chain in a straight line, the axial well must be weakened as ions are added, and that
            keeps all N transverse modes inside one band of fixed width below the radial frequency.
            More ions in the same band means smaller gaps between neighbouring modes.
          </p>
          <p>
            A gate that addresses one mode must last longer than one over the gap to its neighbours,
            or it drives the wrong mode too. In the worked trap, with a 3.6 MHz radial frequency,
            the closest gap is about 85 kHz at 8 ions, 17 kHz at 20 and 7 kHz at 32. The gate then
            needs about 20 µs, 60 µs and over 130 µs. This is why the largest single chains are about
            thirty ions, and why Quantinuum holds its ions in short chains and moves them between
            zones of the trap to bring pairs together.
          </p>
          <p>
            Set Fig. 3 to 8 ions and note the Shortest gate card. Predict whether a 30 ion chain
            keeps that gate under 100 µs, then raise the ion-count slider and read the Closest
            mode gap as it closes.
          </p>
        </Prose>
        <Rail>
          <Figure id="modes" label="More ions, closer modes, slower gates"
            caption="Top: the equilibrium chain, its spacing set by Coulomb repulsion against an axial well that is weakened as ions are added. Below: the transverse mode frequencies in the worked trap. The highest, drawn darker, stays at the 3.6 MHz radial frequency and the band below it does not widen. Raise the ion-count slider and watch the modes crowd and the shortest allowed gate grow.">
            <ChainModes />
          </Figure>
          <Trap claim="All to all connectivity means an ion computer has no wiring problem." truth="It moves the problem from space to time. Every ion can talk to every other, but the shared bus gets slower as the chain grows. The compiler's job on a transmon chip is routing; on an ion chain it is scheduling, and past a few dozen ions it is shuttling." />
          <Takeaway>A state dependent push on a shared mode entangles two spins: the Mølmer Sørensen gate, the best fidelity in the field. N modes in one fixed band means long chains have slow gates.</Takeaway>
        </Rail>
        </Split>
        <SelfCheck question="In the worked trap, a chain grows from 16 ions to 32. Roughly how much slower does a mode selective gate get?"
          answer="About three times slower. The closest transverse gap falls from about 25 kHz to about 7 kHz, so the shortest gate rises from about 40 µs to about 134 µs. Doubling the ions more than triples the gate, because twice the modes are packed into the same band and the tightest gaps close faster than the average one." />
      </Part>
      )}

      {/* 07 */}
      {show('part-tweezers') && (
      <Part id="part-tweezers" index={7} eyebrow="Held by light" title="A neutral atom held in a laser focus"
        lede="Take the charge away and the electric trap stops working. Use light instead, and a thousand traps cost little more than one.">
        <Split lean>
        <Prose>
          <p>
            A neutral atom has no charge for a Paul trap to grip. It does have a polarisability: an
            electric field can pull its electron cloud slightly off centre, inducing a dipole. A
            strong laser beam focused to a spot a micrometre across does exactly that, and the
            induced dipole pulls the atom toward the brightest point.
          </p>
          <p>
            That focused spot is an optical tweezer. A single rubidium or strontium atom will sit in
            it, cooled, for seconds. The qubit is two ground state levels of the atom, chosen for the
            same reasons as an ion&apos;s.
          </p>
          <p>
            Split one laser with a hologram or a pair of acoustic deflectors and you have a thousand
            tweezers in a grid, each holding one atom. The whole grid is imaged at once on a camera.
            That is how the largest arrays reached over a thousand qubits. The tweezers can also be
            moved, which carries atoms to new positions during a computation.
          </p>
        </Prose>
        <Rail>
          <Trap claim="Every tweezer always holds an atom." truth="Loading is random: each tweezer catches an atom about half the time. Arrays are imaged, and the filled tweezers are moved together into a full grid before the computation starts. An atom can also be lost during a run." />
          <Takeaway>Light holds a neutral atom where charge cannot. A thousand tweezers come from one laser, and they can move.</Takeaway>
        </Rail>
        </Split>
        <SelfCheck question="Why do neutral atom arrays scale to a thousand qubits when single ion chains stop at a few dozen?"
          answer="Each extra tweezer is another spot cut from the same laser, and the atoms in different tweezers do not push on each other. Ions share one trap and repel each other, so each extra ion crowds the shared modes and slows every gate. The atoms scale with the optics; the ions scale with the mode band." />
      </Part>
      )}

      {/* 08 */}
      {show('part-atoms') && (
      <Part id="part-atoms" index={8} eyebrow="Coupled by making it enormous" title="Atoms couple only when one goes Rydberg"
        lede="How do two atoms that ignore each other suddenly interact? Lift one into a huge orbit, and the r⁶ law makes a switch.">
        <Split lean>
        <Prose>
          <p>
            Two neutral atoms a few micrometres apart do not interact at all. That is the point of
            being neutral. To make a gate, a laser excites an atom to a Rydberg state: an orbit with
            a principal quantum number near 70, where the electron is thousands of times further from
            the nucleus than usual.
          </p>
          <p>
            That atom is now enormous and easy to polarise. It shifts the Rydberg level of a
            neighbour by an energy C6 / r⁶, where r is the distance between them and C6 is a constant
            set by the atom and the chosen Rydberg state. The laser drives the transition at a rate
            called the Rabi frequency, Ω.
          </p>
          <p>
            If the shift exceeds Ω, the neighbour cannot be excited while the first atom is. This is
            the Rydberg blockade. Drive two atoms inside the blockade radius for one Rabi cycle and
            three of their four joint states pick up one phase, while the doubly excited state is
            forbidden. That asymmetry is a CZ gate, under a microsecond, at 99.5 percent in 2023.
          </p>
          <p>
            The r⁶ makes this a switch. Halve the distance and the shift grows 64 times. So there is
            a sharp radius, a few micrometres for rubidium, inside which atoms interact and outside
            which they do not. The costs are an atom occasionally lost from its tweezer, and a
            readout that is a camera exposure of tens of milliseconds which destroys the state.
          </p>
          <p>
            Move the separation slider in Fig. 4 and predict where the Verdict flips from
            blockaded to free. Then raise the Rabi slider and watch how little the crossing point
            moves, because the shift goes as the sixth power.
          </p>
        </Prose>
        <Rail>
          <Figure id="blockade" label="The blockade radius is a switch"
            caption="The dashed circle is the blockade radius for the chosen Rabi frequency; the second atom is grey when it cannot be excited. Move the separation slider across the boundary and watch the shift cross Ω. Then raise Ω: the radius shrinks, but only as the sixth root.">
            <RydbergBlockade />
          </Figure>
          <Takeaway>Atoms ignore each other until one is made Rydberg. Then C6 / r⁶ blockades the neighbour inside a sharp radius, and that forbidden state is the gate.</Takeaway>
        </Rail>
        </Split>
        <Worked title="Find the blockade radius" question="Rubidium atoms driven to a 70S Rydberg state with a Rabi frequency of 5 MHz. How close must two atoms be to blockade?"
          steps={[
            { do: 'The shift is C6 / r⁶ with C6 / h ≈ 8.6 × 10¹¹ Hz·µm⁶ for this state.', why: 'C6 grows as n¹¹; the choice of Rydberg level is the choice of interaction strength.' },
            { do: 'Set C6 / r⁶ = Ω: r⁶ = 8.6 × 10¹¹ / 5 × 10⁶ = 1.7 × 10⁵ µm⁶.', why: 'Blockade means the shift beats the drive.' },
            { do: 'r = ⁶√(1.7 × 10⁵) ≈ 7.5 µm.', why: 'The sixth root: a factor of 64 in C6 or Ω moves the radius by only a factor of 2.' },
          ]}
          answer="About 7.5 µm. Atoms 5 µm apart see a 55 MHz shift and are firmly blockaded; atoms 10 µm apart see under 1 MHz and do not see each other." />
        <SelfCheck question="Tweezers sit on a square grid with 5 µm spacing and Ω = 5 MHz. Is a diagonal neighbour, 7.1 µm away, blockaded? What would keep it out?"
          answer="Yes, just. At 7.1 µm the shift is about 6.9 MHz, above the 5 MHz drive, because the 7.5 µm radius reaches past the diagonal. Raising Ω to 10 MHz shrinks the radius to about 6.6 µm, which keeps the diagonal out while the nearest neighbours, at 55 MHz, stay blockaded." />
      </Part>
      )}

      {/* 09 */}
      {show('part-uses') && (
      <Part id="part-uses" index={9} eyebrow="What they are for" title="What they are good at, and the shot budget"
        lede="The platform shape, the time one shot takes, and the record devices as ranges.">
        <Split lean>
        <Prose>
          <p>
            Put the chapter together. Identical qubits with no fabrication scatter. Coherence of
            seconds. Gate fidelities at the top of the field. All to all connectivity within a chain,
            or a connectivity you can rearrange in an atom array.
          </p>
          <p>
            On the other side: gates of tens of microseconds, readouts of hundreds, half a
            millisecond of cooling on every shot, and a chain that gets slower as it grows. An ion
            processor runs perhaps a thousand shots a second where a transmon runs tens of
            thousands, and each of its shots is worth more.
          </p>
          <p>
            That shape decides the uses. Atomic machines suit circuits that need many good gates on
            few qubits, and work where a single wrong answer is expensive: chemistry at high
            precision, error correction experiments that need a low physical error rate to start
            from, and benchmarks where fidelity is the score. Quantinuum&apos;s H2 ran 56 ions with
            two qubit errors near 0.1 percent in 2024.
          </p>
          <p>
            Neutral atoms took the other direction: QuEra&apos;s 256 atom analogue machine, Atom
            Computing&apos;s array of over a thousand, and the Harvard 2023 experiment that encoded
            48 logical qubits in 280 atoms by moving them between zones mid circuit. What neither is
            for yet: a million shots in a minute, or a gate under a microsecond.
          </p>
        </Prose>
        <Rail>
          <RealWorld title="Numbers from the record devices, as ranges">
            <p>Ions: two qubit gate error 0.1 to 0.3 percent (Quantinuum, IonQ, Oxford Ionics, 2023 to 2025), readout error below 0.1 percent, T2 of seconds to minutes, 30 to 56 qubits per machine. Neutral atoms: two qubit gate error about 0.5 percent (Harvard, QuEra, 2023), arrays of 256 to 1200 atoms, coherence of seconds in the nuclear spin, readout of tens of milliseconds. Every figure is a population median.</p>
          </RealWorld>
          <Takeaway>Slow, accurate, and identical. Atomic machines win wherever one good answer beats a million fast ones. Ions lead fidelity; atoms lead count; both pay in time on every shot.</Takeaway>
        </Rail>
        </Split>
        <Worked title="Add up one shot" question="Eight ions in the worked trap, a circuit of 20 two qubit gates and a 150 µs readout. How long is one shot, and how many shots fit in a second?"
          steps={[
            { do: 'Gate time: the closest transverse gap is about 85 kHz, so a mode selective gate needs only 1 / 85 kHz ≈ 12 µs. A fast Mølmer Sørensen gate takes 20 µs, so 20 µs it is.', why: 'At eight ions the gap is not the limit yet.' },
            { do: 'Gates: 20 × 20 µs = 400 µs. Readout: 150 µs. Cooling and preparation: 500 µs.', why: 'Cooling is paid on every shot, whatever the circuit.' },
            { do: 'One shot: 400 + 150 + 500 = 1050 µs, so about 950 shots a second.', why: 'The circuit is less than half of the shot.' },
            { do: 'At 32 ions the gate is about 134 µs, the gates take about 2.7 ms, and the shot is about 3.3 ms: about 300 shots a second.', why: 'The mode band now sets the pace.' },
          ]}
          answer="About 1.05 ms and 950 shots a second at eight ions, falling to about 300 a second at 32. A transmon processor runs tens of thousands." />
        <SelfCheck question="In the eight ion shot above, which change saves more time: halving the readout window, or halving the cooling?"
          answer="Halving the cooling. It saves 250 µs against 75 µs for the readout, and it does not raise the readout error. The readout saving would also cost accuracy: the error at 75 µs is far worse than at 150 µs." />
      </Part>
      )}

      {/* 10 */}
      {show('part-recap') && (
      <Part id="part-recap" index={10} eyebrow="The chapter on one page" title="Ions and atoms, claim by claim"
        lede="Every claim the chapter made, next to the formula, number or figure it rests on.">
        <HardwareRecap caption="The chapter's claims and what each rests on" rows={RECAP} />
        <SelfCheck question="Which single number from this chapter would you ask for first to judge whether an ion processor can run a 30 qubit circuit quickly?"
          answer="The closest transverse mode gap at that chain length, or equivalently its two qubit gate time. Trap stability, readout and coherence are all comfortable at 30 ions; the shared mode band is what sets how fast the gates can go." />
      </Part>
      )}

      {isLastPage && (
      <ChapterExit label="Where this leaves you" lede="You can now read an ion or atom machine as a shot budget. The next chapter changes the material entirely."
        settled={[
          'Static fields make saddles. A Paul trap flips the saddle; q below 0.9 is a trap, and the secular frequency is its stiffness.',
          'Readout counts photons from a bright state against a dark one, and its error falls fast as the window grows.',
          'Gates travel through the shared motion. N modes in one fixed band means long chains have slow gates.',
          'The Rydberg blockade, C6 / r⁶, is a sharp switch between atoms that interact and atoms that do not.',
          'One shot is cooling, gates and readout added up, about a millisecond for a short circuit.',
        ]}
        deferred={[
          <>Diamond and the solid state spins: how a defect is made, why it works warm, and what it senses. Next, in <LessonLink id="diamond_and_spin_qubits" />.</>,
          <>Why 15 millikelvin, and how a microwave pulse reaches a chip through a refrigerator. <LessonLink id="cryogenics_and_control" />.</>,
        ]}>
        <SeeIn3D lesson="trapped_ions_and_atoms" />
      </ChapterExit>
      )}
    </ChapterRoot>
  )
}

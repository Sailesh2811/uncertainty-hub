import SectionRail from '../SectionRail.jsx'
import LessonLink from '../LessonLink.jsx'
import {
  ChapterRoot,
  ChapterPageOpen, ChapterCover, Part, Prose, Figure, RealWorld, Trap, Takeaway, Worked, SelfCheck, ChapterExit, Split, Rail,
} from './Chapter.jsx'
import { useChapterPage } from './useChapterPage.js'
import NvLevels from './figures/NvLevels.jsx'
import OdmrSpectrum from './figures/OdmrSpectrum.jsx'
import SpinBath from './figures/SpinBath.jsx'
import ProtonSensing from './figures/ProtonSensing.jsx'
import HardwareRecap from './figures/HardwareRecap.jsx'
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
 *    NV they are literally one curve. The optical cycle and the field
 *    reading are separate parts so each gets its own check.
 *  - Coherence is a three knob figure (bath, pulses, temperature) so the
 *    reader sees one defect span microseconds to hours. T1 has its own part
 *    because it is the one time temperature changes.
 *  - Four worked examples, every number from nvMath.js and pinned in the
 *    chapter test: a field off a spectrum, a sensitivity, a T1 at 77 K, a
 *    proton's detection time.
 *
 * All numbers come from figures/nvMath.js; the two models in it say so.
 */

const FIGURES = ['levels', 'odmr', 'bath', 'proton']

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="qubit_modalities" />: a spin as a qubit, and why atoms are identical while fabricated qubits are not. <LessonLink id="trapped_ions_and_atoms" /> for photon counting readout.</> },
  { k: 'Figures', v: '4, all of them live, and a one page recap' },
  { k: 'Practice', v: 'Four worked examples (a field, a sensitivity, a cold T1, a proton timed) and ten self checks' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'An NV centre is a nitrogen beside a vacancy, holding a spin 1 with three levels.', rests: 'Six electrons in the defect pair up to total spin 1: ms = 0, +1 and −1.' },
  { claim: 'ms = ±1 sit 2.87 GHz above ms = 0 with no field, and split by 28 MHz per millitesla.', rests: 'The zero field splitting D, and the electron gyromagnetic ratio γ = 28.02 MHz per mT.' },
  { claim: 'Each defect is placed by chance.', rests: 'Implanted nitrogen scatters by tens of nanometres and a few percent anneal into NV centres.' },
  { claim: 'Green light both resets and reads the spin.', rests: 'ms = ±1 has a dark way down that lands in ms = 0, so it glows about 30 percent less.' },
  { claim: 'The distance between the two ODMR dips is the field.', rests: 'The dips sit at D − γB and D + γB, so their separation is 2γB.' },
  { claim: 'A narrow, deep, bright dip is a good magnetometer.', rests: 'Sensitivity η ≈ Δν / (γ C √R).' },
  { claim: 'T2* is set by the carbon 13 bath, and purifying the carbon lengthens it.', rests: 'The bath field scales with the carbon 13 fraction: 2 µs at 1.1 percent, 200 µs at 0.011 percent.' },
  { claim: 'Only T1 depends on temperature.', rests: 'Phonon relaxation grows as the fifth power of temperature: 6 ms at 300 K, about 5 s at 77 K, hours at 4 K.' },
  { claim: 'Distance beats sensitivity.', rests: 'A dipole field falls as 1/d³, so the averaging time grows as d⁶.' },
  { claim: 'Diamond leads quantum networking.', rests: 'Its red photons carry the spin state and its nuclear spins store a state while photons travel.' },
  { claim: 'Silicon spins share the physics and bet on the fab.', rests: 'Purified silicon 28 removes the nuclear bath; dot to dot scatter is what slows scaling.' },
]

export default function DiamondAndSpinQubits({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('diamond_and_spin_qubits', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="diamond_and_spin_qubits"
        title="Diamond and the Solid State Spins"
        lede="One missing carbon atom, next to a nitrogen, inside the stiffest and purest crystal there is. That defect holds a spin that keeps its state at room temperature, can be read with a green light and a camera, and feels the magnetic field of a single proton a few nanometres away. It is the qubit you could run on a bench, and its best job is not computing. This chapter is what it is, how it is made, what it senses, how it networks, and why the spins in silicon made the opposite bet."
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
      <Part id="part-defect" index={1} eyebrow="A hole and a stranger" title="A nitrogen next to a missing carbon"
        lede="How can a single flaw in a crystal become an atom-like system you address one at a time?">
        <Split>
        <Prose>
          <p>
            Every carbon in diamond is bonded to four neighbours. The lattice is so stiff that its
            vibrations barely disturb anything sitting inside it. Replace one carbon with a nitrogen and
            leave the site next to it empty. That pair is a nitrogen vacancy centre, an NV centre for
            short. The empty site is the vacancy.
          </p>
          <p>
            The vacancy leaves broken bonds that trap electrons. In the negatively charged form, the one
            used for qubits, six electrons pair up into a state with total spin 1. Spin is the small
            magnetic moment an electron carries. That spin 1 is the qubit, and it sits inside a crystal
            that shields it like a vacuum chamber would.
          </p>
          <p>
            A spin 1 has three levels, labelled by ms, the spin's component along the defect's axis: ms
            = 0, +1 and −1. In the NV the ms = 0 level lies 2.87 GHz below the other two even with no
            magnetic field. That gap comes from the defect's shape and is called the zero field
            splitting, D.
          </p>
          <p>
            A magnetic field B along the defect's axis then splits +1 from −1. Each moves by γB, where γ
            = 28.02 MHz per millitesla is the electron's gyromagnetic ratio, so the pair separates by 2γB.
            The qubit is ms = 0 and one of the ±1 levels, driven by microwaves near 2.87 GHz. That 28
            MHz per millitesla is the reason the same qubit is a magnetometer.
          </p>
          <p>
            Fig. 1 opens at 3 mT. Before you move the field slider, work the
            splitting from 2γB yourself, then read the card: it shows 168 MHz.
            Slide the field down to zero and watch the two levels fall back
            together at D.
          </p>
        </Prose>
        <Rail>
          <Figure id="levels" label="Three levels and a field"
            caption="The ground state triplet: ms = 0 alone at the bottom, ms = ±1 a fixed 2.87 GHz above it at zero field. Drag the field and the ±1 pair splits by 28 MHz per millitesla. The two dashed arrows are the microwave transitions the next figure measures.">
            <NvLevels />
          </Figure>
          <Trap claim="A defect is a flaw, so it must be noisy." truth="In diamond it is the opposite. The lattice around the defect is so stiff and so pure that the trapped spin sees less disturbance than an atom in most traps. The flaw is the qubit; the perfection is everything around it." />
          <Takeaway>Nitrogen plus a vacancy, six electrons, spin 1. D = 2.87 GHz sets the zero field gap. γ = 28 MHz per mT sets how far a field moves the ±1 levels.</Takeaway>
        </Rail>
        </Split>
        <SelfCheck question="An NV sits in a 2 mT field along its axis. At what two microwave frequencies does it absorb?" answer="Each ±1 level moves by γB = 28.02 × 2 = 56 MHz. So the transitions sit at 2.870 − 0.056 = 2.814 GHz and 2.870 + 0.056 = 2.926 GHz, 112 MHz apart." />
      </Part>
      )}

      {/* 02 */}
      {show('part-making') && (
      <Part id="part-making" index={2} eyebrow="Placed by chance" title="Making one: two steps and a lot of luck"
        lede="Nitrogen goes in, vacancies wander to it, and where each defect forms is a statistic.">
        <Split lean>
        <Prose>
          <p>
            The first step puts nitrogen into the diamond. It goes in either during growth or by firing
            nitrogen ions into the surface. The ion energy sets how deep they stop, from a few nanometres
            to microns. The landing spot scatters by tens of nanometres, because each ion bounces off
            carbons on the way in.
          </p>
          <p>
            The second step brings a vacancy to each nitrogen. The crystal is irradiated with electrons
            to knock carbons out of place. It is then heated to about 800 °C, an anneal, so the vacancies
            wander through the lattice. When one finds a nitrogen it sticks, and an NV centre has formed.
          </p>
          <p>
            Only a few percent of the nitrogen ends up as NV centres. Where each one forms is
            statistical, so you find the good defects afterwards rather than placing them. That one fact
            decides the platform's shape: superb qubits, placed by luck. It is why diamond leads sensing,
            which needs one good defect, and trails computing, which needs many on a grid.
          </p>
        </Prose>
        <Rail>
          <RealWorld title="How a lab finds its defect">
            <p>A confocal microscope scans a green spot across the diamond and records the red light that comes back. Each bright point is a candidate. A second measurement checks it is a single defect rather than two close together, and an ODMR sweep checks it is an NV with the right axis. A good sample yields a handful of useful defects in a scan of tens of micrometres.</p>
          </RealWorld>
          <Takeaway>Implant nitrogen, irradiate to make vacancies, anneal so a vacancy joins a nitrogen. A few percent succeed, at positions set by chance.</Takeaway>
        </Rail>
        </Split>
        <SelfCheck question="Why can you not draw an NV centre where you want it, the way you draw a transmon pad?" answer="A transmon is patterned in metal on a surface. An NV is a substitution inside a crystal, made by implanting a nitrogen and hoping a vacancy anneals to it. The nitrogen's landing spot scatters by tens of nanometres and the yield is a few percent, so you find the good defects afterwards rather than placing them." />
      </Part>
      )}

      {/* 03 */}
      {show('part-odmr') && (
      <Part id="part-odmr" index={3} eyebrow="Green in, red out" title="Reading the spin with a green light"
        lede="One laser both prepares the qubit and reads it, at room temperature, because one spin state glows less than the others.">
        <Split lean>
        <Prose>
          <p>
            Shine green light on the defect and it absorbs it. It climbs to an excited state and falls
            back, emitting red light at around 637 nanometres and longer. That cycle repeats millions of
            times a second, and a lens collects the red. The red light is called fluorescence.
          </p>
          <p>
            The fall back is not the same for every spin state. From ms = ±1 the excited defect has an
            extra way down. It passes through a dark intermediate state that emits no red light, and it
            lands in ms = 0. So ms = ±1 fluoresces about 30 percent less brightly than ms = 0. That
            fraction is the contrast, C.
          </p>
          <p>
            The dark path has a second effect. After a few cycles of green, the spin is left in ms = 0
            whatever it started as. So one laser does two jobs. A short green pulse reads the spin by its
            brightness. A longer one resets it to ms = 0. Both work at room temperature with a
            photodiode.
          </p>
        </Prose>
        <Rail>
          <Trap claim="One flash of green tells you the spin state." truth="One readout collects well under one photon on average, and the two states differ by 30 percent in brightness. A single shot cannot tell them apart. The answer comes from repeating the measurement thousands of times and averaging." />
          <Takeaway>Green light pumps the spin to ms = 0 and reads it: ms = ±1 is about 30 percent dimmer. That 30 percent is the contrast C.</Takeaway>
        </Rail>
        </Split>
        <SelfCheck question="Why does green light leave the spin in ms = 0, instead of leaving it where it started?" answer="From ms = ±1 the excited defect sometimes takes the dark path down, and that path ends in ms = 0. From ms = 0 it almost always returns to ms = 0. Each cycle moves some population into ms = 0 and none out, so after a few cycles the spin is in ms = 0." />
      </Part>
      )}

      {/* 04 */}
      {show('part-field') && (
      <Part id="part-field" index={4} eyebrow="The same curve" title="Reading a field with the same curve"
        lede="How can the same green light that reads the spin also read a magnetic field?">
        <Split>
        <Prose>
          <p>
            Now sweep a microwave across 2.87 GHz while the green is on. Where the microwave matches a
            spin transition, it drives the defect into ms = ±1 and the red dims. Plot fluorescence
            against microwave frequency and you see two dips, at D − γB and D + γB.
          </p>
          <p>
            That plot is optically detected magnetic resonance, ODMR. Read where the dips are and you
            have read the spin's transition frequencies. Read how far apart they are and you have read the
            magnetic field along the defect's axis. How precisely you read it depends on how narrow the
            dips are.
          </p>
          <p>
            Three numbers set that precision. The linewidth Δν is the width of a dip. The contrast C is
            its depth. The photon rate R is how many red photons you collect per second. The sensitivity
            η ≈ Δν / (γ C √R) is the smallest field you can resolve in one second of averaging. Its unit
            is tesla per root hertz: averaging for t seconds resolves η / √t.
          </p>
          <p>
            A single defect with a 1 MHz linewidth, 30 percent contrast and a hundred thousand photons a
            second reaches a few hundred nanotesla per root hertz. A dense ensemble of a billion defects in
            a millimetre of diamond reaches picotesla, enough to read a heartbeat through a shirt.
          </p>
          <p>
            In Fig. 2, predict which way the two dips move as you raise the
            field, then drag it: they pull apart, and the labels under them read
            the field straight back. The other three sliders are the terms of η,
            so narrowing the linewidth or adding photons sharpens and deepens
            the dip.
          </p>
        </Prose>
        <Rail>
          <Figure id="odmr" label="Two dips, one instrument"
            caption="Red fluorescence against microwave frequency, with the two dips at D ± γB. Move the field and they separate; the labels under the dips are the field read back. The four sliders are the terms of the shot noise sensitivity; narrow, deep and bright is a good magnetometer.">
            <OdmrSpectrum />
          </Figure>
          <Takeaway>Two dips at D ± γB. Their separation divided by 2γ is the field along the axis. Sensitivity is Δν / (γ C √R): narrow, deep and bright.</Takeaway>
        </Rail>
        </Split>
        <Worked title="Read a field off a spectrum" question="An ODMR spectrum shows dips at 2.758 GHz and 2.982 GHz. What field is the defect in?"
          steps={[
            { do: 'The dips sit at D − γB and D + γB, so their separation is 2γB = 2.982 − 2.758 = 0.224 GHz = 224 MHz.', why: 'D drops out of the difference. You do not need to know it precisely.' },
            { do: 'γ = 28.02 MHz per mT, so B = 224 / (2 × 28.02) = 4.0 mT.', why: 'This is the field component along the defect axis; a field at an angle reads lower.' },
          ]}
          answer="4.0 mT along the NV axis. The centre of the two dips, 2.870 GHz, checks against D and tells you the temperature has not shifted it." />
        <Worked title="Compute a sensitivity" question="One NV: linewidth 1 MHz, contrast 30 percent, 100,000 photons a second. What is η?"
          steps={[
            { do: '√R = √100,000 ≈ 316, so C √R = 0.3 × 316 ≈ 94.9.', why: 'Shot noise falls as the square root of the photons counted.' },
            { do: 'Δν / (C √R) = 1,000,000 Hz / 94.9 ≈ 10,500 Hz.', why: 'This is the frequency shift you can resolve in one second.' },
            { do: 'Divide by γ = 28.02 × 10⁹ Hz per tesla: 10,500 / 28.02 × 10⁹ ≈ 3.76 × 10⁻⁷ T.', why: 'γ turns a frequency shift into a field.' },
          ]}
          answer="About 376 nT per root hertz. Ten times more photons improves it by √10, to about 119 nT per root hertz; a ten times narrower line improves it tenfold." />
        <SelfCheck question="The dips sit at 2.842 GHz and 2.898 GHz. What is the field along the axis, and what happens to the dips if the field doubles?" answer="Separation 56 MHz, so B = 56 / (2 × 28.02) = 1.0 mT. Doubling the field doubles the separation to 112 MHz, with the centre still at 2.870 GHz." />
      </Part>
      )}

      {/* 05 */}
      {show('part-coherence') && (
      <Part id="part-coherence" index={5} eyebrow="The spin bath" title="Where coherence comes from, and goes"
        lede="What blurs an NV's phase in microseconds, and how do you win it back?">
        <Split>
        <Prose>
          <p>
            T2* is the time a superposition keeps its phase while left alone. In diamond it is set by
            nuclear spins. Diamond is 98.9 percent carbon 12, which has no nuclear spin, and 1.1 percent
            carbon 13 (¹³C), which does.
          </p>
          <p>
            Around any defect a few hundred ¹³C nuclei sit within a few nanometres. Each is a tiny magnet
            flipping slowly. Together they make a wandering field of a few microtesla, called the spin
            bath. The NV's transition frequency follows that field, so the qubit loses track of its phase
            in about 2 µs in natural diamond.
          </p>
          <p>
            Two things recover it. The first is to grow the diamond from isotopically purified carbon. The
            bath field scales with the ¹³C fraction, so at 0.011 percent the bath is a hundred times
            thinner and T2* is 200 µs. A narrower line also means a better sensor, because T2* sets the
            ODMR linewidth.
          </p>
          <p>
            The second is dynamical decoupling. A π pulse is a microwave pulse that flips the spin from
            one state to the other. A train of them flips the spin repeatedly, so the slow bath field
            averages away. The coherence time under pulses is called T2. A single echo pulse buys a factor
            of about 30; more pulses buy more, roughly as the two thirds power of the count.
          </p>
          <p>
            Try it in Fig. 3. Before you touch the pulse slider, predict what a
            train of π pulses does to T2, then push it up: T2 climbs until it
            stalls at T1, the ceiling no pulse train can pass.
          </p>
        </Prose>
        <Rail>
          <Figure id="bath" label="Three times, three knobs"
            caption="T2* against the ¹³C fraction, T2 against decoupling pulses, T1 against temperature, all on one log axis from a microsecond to an hour. Purify the carbon and T2* jumps; add pulses and T2 climbs until it hits T1; cool the crystal and T1 leaves the chart. Models fit to published devices, good to a factor of two.">
            <SpinBath />
          </Figure>
          <Trap claim="Decoupling pulses make a better DC magnetometer." truth="Pulses average away any field that is slow compared with the pulse spacing, and a DC field is the slowest of all. They lengthen T2 for oscillating signals and for memory. The DC linewidth is still set by T2*." />
          <Takeaway>T2* is the ¹³C bath, fixed by isotope purity. T2 is what pulse trains recover. A purer crystal sharpens the ODMR line as well.</Takeaway>
        </Rail>
        </Split>
        <SelfCheck question="A diamond goes from 1.1 percent ¹³C to 0.011 percent. By what factor does T2* change, and what does that do to the DC linewidth?" answer="The bath field scales with the fraction, so T2* grows a hundredfold, from 2 µs to 200 µs. The linewidth is about 1 / (π T2*), so it narrows a hundredfold too, and the sensitivity improves by the same factor." />
      </Part>
      )}

      {/* 06 */}
      {show('part-t1') && (
      <Part id="part-t1" index={6} eyebrow="Microseconds to hours" title="T1 is phonons, so T1 is temperature"
        lede="Lattice vibrations flip the spin itself. They freeze out steeply, and that is the one place cooling enters this chapter.">
        <Split lean>
        <Prose>
          <p>
            T1 is the time for the spin itself to relax from ms = ±1 to its thermal mix. No pulse train
            can push T2 past it. In diamond T1 is set by phonons, the quantised vibrations of the lattice.
            At room temperature they flip the spin in about 6 milliseconds.
          </p>
          <p>
            Phonons freeze out steeply. The relaxation rate falls as the fifth power of temperature, so
            halving the temperature cuts it by a factor of 32. By liquid helium temperature, 4 K, T1 is
            hours. That is the one time in this chapter that cooling changes anything.
          </p>
          <p>
            A room temperature NV is a fine sensor and a poor memory. A 4 K NV with decoupling holds a
            superposition for about a second, the 2018 record. Sensing does not need the cold. A network
            node, which must hold a state while photons travel, does.
          </p>
        </Prose>
        <Rail>
          <RealWorld title="The nuclear spins are a register, not only a nuisance">
            <p>The same ¹³C nuclei that dephase the electron can be addressed one by one through it, because each sits at a different distance and so has a different coupling. Delft's 2019 experiment controlled ten of them around one NV as a ten qubit register with coherence over a minute, using the electron as the bus and the nuclei as the memory. The bath is the problem in a natural diamond and the resource in a designed one.</p>
          </RealWorld>
          <Takeaway>T1 is phonons: 6 ms at 300 K, about 5 s at 77 K, hours at 4 K. Only T1 depends on temperature, and memory needs it; DC sensing does not.</Takeaway>
        </Rail>
        </Split>
        <Worked title="Cool the crystal to 77 K" question="T1 is 6 ms at 300 K, with the rate growing as the fifth power of temperature. What is T1 in liquid nitrogen, 77 K?"
          steps={[
            { do: 'Rate at 300 K: 1 / 6 ms ≈ 167 per second.', why: 'Work in rates, because the temperature law is a law for rates.' },
            { do: '(77 / 300)⁵ ≈ 0.00111, so the rate at 77 K is 167 × 0.00111 ≈ 0.186 per second.', why: 'The fifth power turns a factor of four in temperature into a factor of about 900 in rate.' },
            { do: 'Add the low temperature floor, 1 / 3.6 hours ≈ 0.00008 per second. It is negligible here. T1 ≈ 1 / 0.186 ≈ 5.4 s.', why: 'The floor matters only below about 20 K.' },
          ]}
          answer="About 5.4 seconds, nearly a thousand times longer than at room temperature, from a cooling that costs only liquid nitrogen." />
        <SelfCheck question="A group cools its NV from 300 K to 4 K and sees no improvement in its DC magnetometer. Why not, and what did improve?" answer="The DC sensitivity is set by the ODMR linewidth, which the ¹³C bath sets through T2*, and the bath does not care about temperature. What improved is T1, from milliseconds to hours, which a memory or a network node needs and a DC sensor does not." />
      </Part>
      )}

      {/* 07 */}
      {show('part-uses') && (
      <Part id="part-uses" index={7} eyebrow="What it is for" title="Sensing at the nanoscale"
        lede="Why is an NV's best job feeling something only a few nanometres away?">
        <Split lean>
        <Prose>
          <p>
            A magnetic dipole's field falls as the cube of distance. A sensor placed nanometres from its
            target therefore sees fields nothing else can. An NV 5 nanometres below a diamond surface
            feels about 11 nanotesla from a single proton on that surface.
          </p>
          <p>
            The averaging time to see a field B at three sigma is (3η / B)². Since B falls as 1/d³, the
            time grows as d⁶. Twice as deep means 64 times longer. That is why shallow implantation is the
            central craft of NV sensing.
          </p>
          <p>
            This is nanoscale nuclear magnetic resonance, and it has detected the protons in a single
            protein. Put the diamond on the tip of a scanning probe and the same defect maps a material's
            magnetic texture. Put a billion defects in a bulk crystal and they read the currents in a
            beating heart or a firing nerve without contact.
          </p>
          <p>
            None of this needs cooling, vacuum or a cleanroom. That is why NV magnetometers are already
            commercial instruments while NV computers are not.
          </p>
          <p>
            Fig. 4 opens with the defect 5 nm deep. Predict what happens to the
            averaging time as you slide it deeper, then drag the depth toward 20
            nm: a two hour measurement turns into months, because the time
            climbs as the sixth power of the depth.
          </p>
        </Prose>
        <Rail>
          <Figure id="proton" label="One defect, one proton, how long"
            caption="An NV at a chosen depth under the surface, a proton on top. The field falls as the cube of the depth and the averaging time to see it as the sixth power. Slide the depth from 5 nm to 20 nm and watch seconds become hours: this is why shallow implantation is the whole craft of NV sensing.">
            <ProtonSensing />
          </Figure>
          <Takeaway>Nanometre proximity beats raw sensitivity: 1/d³ in the field, d⁶ in the averaging time. Diamond leads nanoscale sensing for that reason.</Takeaway>
        </Rail>
        </Split>
        <Worked title="Time to see a proton" question="A single proton sits on the surface 5 nm above an NV. The sensor reaches 300 nT per root hertz. How long to detect it at three sigma?"
          steps={[
            { do: 'Field of a proton: μ0 μp / (4π d³) = 10⁻⁷ × 1.41 × 10⁻²⁶ / (5 × 10⁻⁹)³ = 1.1 × 10⁻⁸ T, about 11 nT.', why: 'A dipole field. The cube is the point.' },
            { do: 'Averaging time: (3 η / B)² = (3 × 300 / 11)² s ≈ 6400 s.', why: 'Shot noise averages down as the square root of time, so the time goes as the square of the ratio.' },
            { do: 'Nearly two hours. At 20 nm the field is 64 times smaller and the time 4096 times longer: months.', why: 'Sixth power in depth. Two hours at 5 nm is a real experiment; the same at 20 nm is not.' },
          ]}
          answer="About two hours at 300 nT/√Hz. Ten times more photons cuts it to about eleven minutes; a purified diamond cuts it again. Or move the defect closer." />
        <SelfCheck question="The same proton now sits 10 nm above the defect instead of 5 nm. How do the field and the averaging time change?" answer="Doubling the distance divides the field by 2³ = 8, to about 1.4 nT. The time goes as the square of 1/B, so it grows by 8² = 64, from about two hours to nearly five days." />
      </Part>
      )}

      {/* 08 */}
      {show('part-networks') && (
      <Part id="part-networks" index={8} eyebrow="Across a city" title="Networking: photons that carry the spin"
        lede="Two defects in different buildings can share an entangled state, and diamond was first to show it.">
        <Split lean>
        <Prose>
          <p>
            The NV emits red photons whose properties depend on its spin state. Two defects in different
            laboratories can be entangled this way. Each sends a photon to a beam splitter between them,
            and a detector click there projects the two spins into an entangled state.
          </p>
          <p>
            Delft did this across 1.3 kilometres in 2015, in the experiment that closed the loopholes on
            Bell's theorem. It linked three nodes into a small network in 2021. By 2024 it had entangled
            two NVs through 25 kilometres of deployed telecom fibre under a city.
          </p>
          <p>
            A node needs a memory while photons are in flight and attempts are repeated. The nuclear spin
            register from part 6 is that memory. The rate is slow, tens of entangled pairs a second, and
            the red photons need frequency conversion to survive long fibre. But the pieces exist, which
            no other platform can yet say about a quantum network.
          </p>
        </Prose>
        <Rail>
          <Trap claim="A quantum network sends qubits down a fibre like bits." truth="It mostly sends photons to a midpoint and keeps the result only when a detector clicks. Most attempts fail, so each node must hold its state in a memory until one succeeds." />
          <Takeaway>Diamond networks because its photons carry its spin and its nuclei remember. The rate is tens of pairs a second; the distance record is 25 km of city fibre.</Takeaway>
        </Rail>
        </Split>
        <SelfCheck question="Why does a network node need a long T1 and T2 when a DC sensor does not?" answer="Entanglement attempts mostly fail, so a node has to hold its share of a state for many attempts, and for the photon's travel time, before the link succeeds. That is a memory job, which needs long coherence. A DC sensor only needs a narrow line during one readout, which T2* sets." />
      </Part>
      )}

      {/* 09 */}
      {show('part-silicon') && (
      <Part id="part-silicon" index={9} eyebrow="The opposite bet" title="Spins in silicon, and the other solid state spins"
        lede="Same physics, a spin in a crystal. A different wager: give up the room temperature and the perfect isolation, and build it in the fab that makes everything else.">
        <Split lean>
        <Prose>
          <p>
            A spin qubit in silicon is the spin of one electron, or one nucleus, held by the same tools as
            a transistor. In a quantum dot, gate electrodes on a silicon chip pinch off a puddle of
            electrons until exactly one remains, below a kelvin. Its spin is the qubit. It is read by
            converting the spin to a charge that a nearby transistor senses.
          </p>
          <p>
            The donor version puts a single phosphorus atom into the silicon and uses its electron and its
            nucleus. The 1998 proposals that started this, from Loss and DiVincenzo for dots and from Kane
            for donors, made one argument: if it works, it scales the way chips do.
          </p>
          <p>
            Silicon has the same isotope trick as diamond. Natural silicon is 4.7 percent silicon 29,
            which has a nuclear spin. Purify it to silicon 28 and the electron's coherence goes from
            microseconds to tens of milliseconds. Two qubit gates reached 99.5 percent in 2022, and Intel
            has made a twelve qubit chip on a standard 300 millimetre production line.
          </p>
          <p>
            The difficulty is the one <LessonLink id="qubit_modalities" /> named. Every dot sits in a
            slightly different local environment, so every qubit has a slightly different frequency.
            Calibrating a dozen has taken the field a decade. Wider still, divacancies in silicon carbide
            behave like NV centres, and erbium ions emit at the wavelength fibres carry.
          </p>
        </Prose>
        <Rail>
          <RealWorld title="Numbers from the record devices, as ranges">
            <p>NV centres: T2 of a second at 3.7 K with decoupling (2018), a ten qubit nuclear register with coherence over a minute (2019), entanglement over 25 km of deployed fibre (2024), single NV DC sensitivity of hundreds of nT/√Hz, ensembles at pT/√Hz. Silicon spins: two qubit fidelity 99.5 percent (2022), electron T2 tens of milliseconds in ²⁸Si, donor nuclear T2 about 30 seconds, 12 qubits on a 300 mm line (2023), operation at 1 K demonstrated. All figures are best reported values, not products.</p>
          </RealWorld>
          <Takeaway>A spin in a crystal is the shared idea. Diamond places it by chance and gets isolation, so it senses and networks. Silicon places it by design and gets scatter, so it scales slowly. Both purify their isotopes for the same reason.</Takeaway>
        </Rail>
        </Split>
        <SelfCheck question="Diamond and silicon both purify their isotopes. What problem does that solve, and what problem does it leave in silicon?" answer="It removes the nuclear spins (carbon 13, silicon 29) whose wandering field dephases the electron, so coherence grows. It does nothing about dot to dot variation: each dot's local environment still gives it its own frequency, and that scatter is what slows silicon's scaling." />
      </Part>
      )}

      {/* 10 */}
      {show('part-recap') && (
      <Part id="part-recap" index={10} eyebrow="The chapter on one page" title="Every claim, and what it rests on"
        lede="One row per claim this chapter made, next to the number or mechanism behind it.">
        <HardwareRecap caption="Diamond and the solid state spins, in eleven rows" rows={RECAP} />
        <SelfCheck question="Without looking up, which of T2*, T2 and T1 would you change to improve each: a DC magnetometer, an AC magnetometer, a network memory?" answer="A DC magnetometer: T2*, through isotope purity, because it sets the linewidth. An AC magnetometer: T2, through decoupling pulses. A network memory: T1 and T2 together, through cooling and pulses, because the state has to last while attempts repeat." />
      </Part>
      )}

      {isLastPage && (
      <ChapterExit label="Where this leaves you" lede="Four kinds of qubit, each read as a set of decisions. The last lesson of the course is the room they all need."
        settled={[
          'D = 2.87 GHz and γ = 28 MHz per mT: the two ODMR dips sit at D ± γB, so their separation is the field along the axis.',
          'Green in, red out: ms = ±1 is about 30 percent dimmer, and sensitivity is Δν / (γ C √R). Narrow, deep and bright wins.',
          'T2* is the ¹³C bath, T2 is what pulses recover, T1 is phonons. Only T1 cares about temperature.',
          'Proximity beats sensitivity: 1/d³ in field, d⁶ in averaging time.',
        ]}
        deferred={[
          <>Why 15 millikelvin, how a dilution refrigerator gets there, and how a microwave pulse reaches the chip through it. Next, in <LessonLink id="cryogenics_and_control" />.</>,
        ]} />
      )}
    </ChapterRoot>
  )
}

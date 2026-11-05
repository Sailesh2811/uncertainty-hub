import MathText from '../MathText.jsx'
import SectionRail from '../SectionRail.jsx'
import LessonLink from '../LessonLink.jsx'
import {
  ChapterRoot,
  ChapterPageOpen,
  ChapterCover,
  Part,
  Prose,
  Figure,
  RealWorld,
  Trap,
  Takeaway,
  Worked,
  SelfCheck,
  ChapterExit,
  Split,
  Rail,
} from './Chapter.jsx'
import { useChapterPage } from './useChapterPage.js'
import PhChain from './figures/PhChain.jsx'
import PhAlias from './figures/PhAlias.jsx'
import PhGroup from './figures/PhGroup.jsx'
import PhDiatomic from './figures/PhDiatomic.jsx'
import PhRing from './figures/PhRing.jsx'
import PhDos from './figures/PhDos.jsx'
import PhHeat from './figures/PhHeat.jsx'
import PhOccupation from './figures/PhOccupation.jsx'
import './chapters.css'

/**
 * Phonons, lesson 2 of the Solid State Physics elective (AICTE: "Phonons: 1D
 * lattice dispersion, lattices with a basis, optical and acoustic modes").
 *
 * Follows Kittel, Introduction to Solid State Physics (the two phonon
 * chapters), Ashcroft and Mermin (the classical and quantum theory of the
 * harmonic crystal) and Marder (lattice vibrations).
 *
 * The quantum oscillator, normal modes, Bose-Einstein occupation and mode
 * counting are already taught (quantum_harmonic_oscillator, wave_equation,
 * statistics_and_noise, field_quantisation); this chapter recaps each in a
 * sentence and does them for lattice vibrations.
 *
 *  - 01 the monatomic chain and its dispersion relation.
 *  - 02 the first Brillouin zone: k beyond it is the same motion.
 *  - 03 group velocity, sound, and the standing wave at the zone edge.
 *  - 04 the diatomic chain: acoustic and optical branches and the gap.
 *  - 05 a finite crystal has N modes per branch; three dimensions.
 *  - 06 phonons as quanta, and the density of states.
 *  - 07 heat capacity: Dulong-Petit, Einstein, Debye and T³.
 *  - 08 phonons in quantum technology.
 *  - 09 the chapter on one page.
 *
 * Every number comes from lib/solid/phonons.js; the chapter test pins them.
 */

const FIGURES = ['chain', 'alias', 'group', 'diatomic', 'ring', 'dos', 'heat', 'occupation']

const RECORD = [
  { k: 'Assumes', v: <>Normal modes from <LessonLink id="wave_equation" />, the quantum oscillator from <LessonLink id="quantum_harmonic_oscillator" />, thermal occupation from <LessonLink id="statistics_and_noise" />, and the reciprocal lattice from <LessonLink id="crystal_structure" />.</> },
  { k: 'Figures', v: '8, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Eight worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'A chain of masses M joined by springs C carries waves with ω = 2√(C/M)|sin(ka/2)|.', rests: 'The equation of motion with a travelling-wave guess. At k = π/2a, ω = 1.414√(C/M) (Fig. 1).' },
  { claim: 'Wavevectors that differ by 2π/a move the atoms identically, so the first Brillouin zone, −π/a to π/a, holds every mode.', rests: 'k = 2.5π/a and −1.5π/a both fold to 0.5π/a; the atom displacements agree exactly (Fig. 2).' },
  { claim: 'Long waves travel at the speed of sound a√(C/M); at the zone edge the group velocity is zero and the wave stands still.', rests: 'At k = π/2a the group velocity is 0.707 and the phase velocity 0.900; at π/a neighbours move opposite (Fig. 3).' },
  { claim: 'Two masses per cell give an acoustic and an optical branch with a gap between √(2C/M1) and √(2C/M2).', rests: 'M1 = 2, M2 = 1: the gap runs from 1 to 1.414, and the optical top is √3 = 1.732; at k = 0 the light atom moves twice as far, opposite (Fig. 4).' },
  { claim: 'A crystal of N cells with p atoms each has N allowed k per branch and 3p branches in 3D.', rests: 'A ring of 8 atoms has exactly 8 frequencies, and diagonalising its matrix gives the formula\'s values (Fig. 5).' },
  { claim: 'Each mode is a quantum oscillator: energy ħω(n + ½), with n phonons, occupied by the Bose-Einstein rule.', rests: 'In 1D one third of the modes lie below half the top frequency, and the density of states piles up at the band edge (Fig. 6).' },
  { claim: 'The heat capacity reaches Dulong-Petit, 3R = 24.94 J/(mol K), at high T and falls as T³ at low T (Debye), not exponentially (Einstein).', rests: 'At T = 0.1θ: Debye 0.0758, Einstein 0.0045, T³ law 0.0779 of 3R. Copper at 300 K: 23.4 J/(mol K) (Fig. 7).' },
  { claim: 'At 20 mK a 5 GHz phonon mode is almost empty; at room temperature it holds about 1,250 phonons.', rests: 'hf/kB = 0.240 K, so n̄ = 1/(e¹² − 1) = 6.2 × 10⁻⁶ at 20 mK (Fig. 8).' },
]

export default function PhononsChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('phonons', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="phonons"
        title="Phonons"
        lede="The atoms of a crystal are not frozen in place. Each one sits in a valley made by its neighbours and jiggles about it, and because neighbours push on each other, the jiggling travels through the crystal as waves. This lesson builds those waves from a chain of balls and springs, finds which frequencies a crystal allows, turns each wave into a quantum oscillator whose quanta are called phonons, and uses them to explain how much heat a solid can hold."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Derive the dispersion relation of a chain of masses and springs.</li>
            <li>Explain why every mode fits in the first Brillouin zone.</li>
            <li>Find the group velocity and the speed of sound, and say what happens at the zone edge.</li>
            <li>Tell an acoustic branch from an optical one, and compute the gap between them.</li>
            <li>Count the modes and branches of a crystal.</li>
            <li>Describe a phonon as a quantum of a normal mode, and read a density of states.</li>
            <li>Explain the Dulong-Petit, Einstein and Debye heat capacities and the T³ law.</li>
            <li>Say why quantum hardware is cooled, in terms of phonons.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-chain') && (
      <Part
        id="part-chain"
        index={1}
        eyebrow="The monatomic chain"
        title="Atoms on springs, and the frequency each wave must have"
        lede="A row of equal masses joined by equal springs is the simplest crystal. Its waves obey one formula, the dispersion relation."
      >
        <Split>
        <Prose>
          <p>
            Model a crystal as a row of atoms of mass M, spaced a apart, with
            each neighbouring pair joined by a spring of stiffness C. The
            spring stands for the chemical bond: pull two atoms apart and the
            bond pulls them back with a force proportional to the stretch.
            This is the <b>harmonic approximation</b>. It holds for small
            vibrations, which is what atoms make at ordinary temperatures.
          </p>
          <p>
            Let u<sub>n</sub> be how far atom n has moved from its rest
            position. The spring on its right pulls with C(u<sub>n+1</sub> − u<sub>n</sub>){' '}
            and the spring on its left with C(u<sub>n−1</sub> − u<sub>n</sub>).
            Newton&apos;s second law gives one equation per atom:
          </p>
          <MathText value="M\,\ddot u_n \;=\; C\,(u_{n+1} + u_{n-1} - 2u_n)" display />
          <p>
            Every atom obeys the same equation, so try the same motion at every
            atom, shifted in phase from one to the next: a travelling wave
            u<sub>n</sub> = A cos(kna − ωt). Here k is the
            <b> wavevector</b> (2π divided by the wavelength) and ω the angular
            frequency. Putting it in, every atom gives the same condition:
          </p>
          <MathText value="\omega(k) \;=\; 2\sqrt{\frac{C}{M}}\;\left|\sin\frac{ka}{2}\right|" display />
          <p>
            This is the <b>dispersion relation</b>: the frequency a wave of
            wavevector k must have. It is not a straight line. It starts at
            zero for long waves, bends over, and tops out at
            2√(C/M) when k = π/a. A chain cannot vibrate faster than that,
            because the shortest wave it can carry has neighbours moving
            exactly opposite, which stretches every spring as much as possible.
          </p>
          <p>
            The method is the one used for normal modes in
            {' '}<LessonLink id="wave_equation" />. The difference is that the
            string there was continuous, while here the medium is made of
            separate atoms, and that is what bends the curve.
          </p>
        </Prose>

        <Figure
          id="chain"
          label="The monatomic chain and its dispersion"
          caption="Top: ω against k across −π/a to π/a, in units of √(C/M), with the chosen wave marked. Bottom: twelve atoms, each displaced by cos(kna − ωt), with the springs between them. Move k from 0 towards π/a: the wave gets shorter and faster, until at π/a neighbours move exactly opposite and ω reaches its top, 2√(C/M). Step the phase ωt to watch the wave travel."
        >
          <PhChain />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A wave of wavelength 4a"
          question="Take C = M = a = 1. Find the frequency of the wave with k = π/2a, and its wavelength."
          steps={[
            { do: 'ka/2 = π/4, and sin(π/4) = 0.707.', why: 'Put k = π/2a into the dispersion relation.' },
            { do: 'ω = 2 × 1 × 0.707 = 1.414.', why: 'ω = 2√(C/M)|sin(ka/2)| with √(C/M) = 1.' },
            { do: 'Wavelength = 2π/k = 4a.', why: 'The wavevector is 2π over the wavelength.' },
          ]}
          answer={<p>ω = 1.414√(C/M), with a wavelength of four atom spacings. A straight line through the origin with the long-wave slope would give π/2 = 1.571: the true curve is already bending over.</p>}
        />

        <Rail>
          <Takeaway>
            A chain of masses M and springs C carries waves with
            ω = 2√(C/M)|sin(ka/2)|. The frequency rises with k, bends over,
            and stops at 2√(C/M).
          </Takeaway>

          <Trap
            claim="Waves in a solid have a frequency proportional to k, like sound in air."
            truth="Only for long waves. Once the wavelength is a few atom spacings the curve bends over, because the medium is made of atoms. At k = π/2a the true ω is 1.414, not the 1.571 a straight line would give."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="With C = M = a = 1, what is the frequency of the wave with k = π/a, and how do neighbouring atoms move?"
          answer="ω = 2 sin(π/2) = 2, the top of the band. The wavelength is 2a, so neighbouring atoms move exactly opposite each other."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-zone') && (
      <Part
        id="part-zone"
        index={2}
        eyebrow="The first Brillouin zone"
        title="Why k from −π/a to π/a is enough"
        lede="Only the atoms move, so two waves that agree at every atom are the same wave, even if they look different in between."
      >
        <Split>
        <Prose>
          <p>
            A wave in a continuous string can have any wavelength. A wave on a
            chain of atoms cannot, in a useful sense. The displacement
            cos(kna − ωt) only means something at the atoms, n = 0, 1, 2, and
            so on. What happens between them is a drawing aid.
          </p>
          <p>
            Add 2π/a to k. At atom n the phase changes by 2πn, a whole number
            of turns, so the cosine is unchanged. Every atom moves exactly as
            before. The two wavevectors k and k + 2π/a describe one and the
            same motion. This is called <b>aliasing</b>, the same effect that
            makes a fast wheel look slow on film.
          </p>
          <p>
            So we only ever need k in one window of width 2π/a. The standard
            choice is −π/a to π/a, the <b>first Brillouin zone</b>. The width
            2π/a is the length of the reciprocal lattice vector of the chain,
            met in <LessonLink id="crystal_structure" />. Any k outside the
            zone is folded back into it by adding or subtracting a multiple of
            2π/a.
          </p>
          <p>
            The zone also says how short a wave the chain can carry. The
            shortest wavelength is 2a, at the zone edge. A &quot;wave&quot;
            with a shorter wavelength puts no new pattern on the atoms: it is a
            longer wave in disguise.
          </p>
        </Prose>

        <Figure
          id="alias"
          label="A wave and its alias move the atoms the same way"
          caption="The accent curve is cos(kx) for k = 0.5π/a; the dashed curve is the chosen wave, drawn through space. The dots are the atoms. Choose k = 2.5π/a: the dashed curve wiggles much faster, yet passes through every dot. Choose −1.5π/a: the same. The readout folds the chosen k into the zone and shows the largest difference between the two waves at the atoms: zero."
        >
          <PhAlias />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Folding two wavevectors"
          question="Fold k = 2.5π/a and k = −1.5π/a into the first Brillouin zone."
          steps={[
            { do: '2.5π/a − 2π/a = 0.5π/a.', why: 'Subtract one reciprocal lattice vector 2π/a.' },
            { do: '−1.5π/a + 2π/a = 0.5π/a.', why: 'Add one instead.' },
            { do: 'Both land on 0.5π/a, inside −π/a to π/a.', why: 'The zone is one window of width 2π/a.' },
          ]}
          answer={<p>Both are the wave k = 0.5π/a, with wavelength 4a. They move every atom identically, as Fig. 2 shows.</p>}
        />

        <Rail>
          <Takeaway>
            Wavevectors that differ by 2π/a describe the same motion. Every
            mode of the chain has a k in the first Brillouin zone, −π/a to
            π/a, and the shortest wavelength is 2a.
          </Takeaway>

          <Trap
            claim="A wave shorter than 2a would show finer detail of the crystal."
            truth="The atoms are the only places that move, and a wave shorter than 2a puts the same pattern on them as a longer wave inside the zone. It carries no new information."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Fold k = 1.9π/a into the first Brillouin zone. Is it a long wave or a short one?"
          answer="1.9π/a − 2π/a = −0.1π/a. It is a long wave, wavelength 20a, travelling the other way, even though 1.9π/a looks short."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-velocity') && (
      <Part
        id="part-velocity"
        index={3}
        eyebrow="Group velocity and sound"
        title="How fast energy moves, and the wave that stands still"
        lede="The slope of the dispersion curve is the speed at which a pulse travels. It is the speed of sound for long waves and zero at the zone edge."
      >
        <Split>
        <Prose>
          <p>
            A single wave of one frequency fills the whole crystal and carries
            nothing from place to place. A pulse, a short burst of vibration,
            is a group of waves with nearby k. It travels at the
            <b> group velocity</b>, the slope of the dispersion curve:
          </p>
          <MathText value="v_g \;=\; \frac{d\omega}{dk} \;=\; a\sqrt{\frac{C}{M}}\,\cos\frac{ka}{2}" display />
          <p>
            The crests of a single wave move at the <b>phase velocity</b>,
            ω/k. For long waves, with k much smaller than π/a,
            sin(ka/2) ≈ ka/2, so ω ≈ a√(C/M) k: a straight line. Then both
            velocities equal a√(C/M), the <b>speed of sound</b> in the chain.
            Sound is the long-wavelength end of the phonon spectrum.
          </p>
          <p>
            As k grows the curve flattens and the two velocities part. At the
            zone edge, k = π/a, the slope is zero: the group velocity
            vanishes. There neighbouring atoms move exactly opposite, and the
            pattern is a <b>standing wave</b>. It is the sum of two equal waves
            travelling in opposite directions, so it carries no energy either
            way.
          </p>
          <p>
            To put in numbers, take a chain with copper&apos;s atomic mass,
            63.5 atomic mass units, its nearest-neighbour spacing 0.256 nm, and
            a spring of 25 N/m. This is an illustrative one-dimensional model,
            not a fit to copper. It gives a sound speed of 3,940 m/s and a top
            frequency of 4.9 THz, the same order of magnitude as real metals.
          </p>
        </Prose>

        <Figure
          id="group"
          label="Group and phase velocity, and the zone-edge standing wave"
          caption="Velocities in units of a√(C/M) across 0 to π/a. The dashed curve is the phase velocity ω/k, the solid one the group velocity dω/dk. Both start at 1, the speed of sound. Move k up: the group velocity falls faster, and at π/a it is zero. The chain below shows the mode: at the zone edge each atom moves opposite to its neighbours."
        >
          <PhGroup />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The two velocities at k = π/2a"
          question="With C = M = a = 1, find the group and phase velocities of the wave with k = π/2a."
          steps={[
            { do: 'The group velocity is cos(π/4) = 0.707.', why: 'It is a√(C/M) cos(ka/2).' },
            { do: 'ω = 1.414, so the phase velocity is 1.414/(π/2) = 0.900.', why: 'Phase velocity is ω/k.' },
            { do: 'Both are below the sound speed, 1, and the group velocity is the smaller.', why: 'The curve bends over, so its slope falls faster than ω/k.' },
          ]}
          answer={<p>Group velocity 0.707, phase velocity 0.900, against 1 for long waves. A pulse made of these waves travels at 0.707 of the speed of sound.</p>}
        />

        <Rail>
          <Takeaway>
            Energy travels at the group velocity dω/dk. Long waves move at the
            speed of sound a√(C/M); at the zone edge the group velocity is
            zero and the wave stands.
          </Takeaway>

          <RealWorld title="Measuring a dispersion curve">
            Real dispersion curves are measured by scattering neutrons or X-rays
            off a crystal: each scattered particle gains or loses one phonon&apos;s
            energy and momentum, and mapping these traces ω(k) along each
            direction.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="A pulse is built from waves with k near π/a. How fast does it travel along the chain?"
          answer="Almost not at all. The group velocity a√(C/M) cos(ka/2) is close to zero near ka = π. The energy stays put, as in a standing wave."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-diatomic') && (
      <Part
        id="part-diatomic"
        index={4}
        eyebrow="Two atoms per cell"
        title="Acoustic and optical branches, and the gap between them"
        lede="Give the chain two different masses, alternating. The single curve splits into two branches with a band of forbidden frequencies between."
      >
        <Split>
        <Prose>
          <p>
            Many crystals have more than one atom in each repeating cell: two
            in salt (sodium and chlorine) or silicon (two silicon atoms in
            different positions). Model this with masses M1 and M2 alternating,
            every spring C, and a cell of length a holding one of each.
          </p>
          <p>
            Each atom type gets its own equation of motion, and a travelling
            wave now has two amplitudes, u for M1 and v for M2. Solving the
            two equations together gives two frequencies for each k:
          </p>
          <MathText value="\omega^2 \;=\; C\Big(\tfrac{1}{M_1} + \tfrac{1}{M_2}\Big) \;\mp\; C\sqrt{\Big(\tfrac{1}{M_1} + \tfrac{1}{M_2}\Big)^2 - \frac{4\sin^2(ka/2)}{M_1 M_2}}" display />
          <p>
            The lower sign is the <b>acoustic branch</b>. It starts at ω = 0
            like the monatomic curve, and near k = 0 the two atoms move
            together, in phase: this is sound again. The upper sign is the
            <b> optical branch</b>. At k = 0 it has its highest frequency,
            √(2C(1/M1 + 1/M2)), and the two atoms move against each other, the
            light one further, so their centre of mass stays still.
          </p>
          <p>
            At the zone edge the branches end at √(2C/M1) and √(2C/M2). If the
            masses differ, no wave can travel with a frequency between these:
            this is a <b>gap</b>. There each branch moves only one kind of
            atom while the other kind stays at rest.
          </p>
          <p>
            The name &quot;optical&quot; comes from ionic crystals. If the two
            atoms carry opposite charges, moving them against each other makes
            an oscillating electric dipole, which absorbs and emits infrared
            light.
          </p>
        </Prose>

        <Figure
          id="diatomic"
          label="Acoustic and optical branches of the diatomic chain"
          caption="Both branches across the zone, in units of √(C/M2), for the chosen mass ratio; the shaded band is the gap at the zone edge. The chain below shows six cells of the marked mode, the heavier atom drawn larger and filled. With M1 = 2M2, choose Optical at k = 0: the light atom moves twice as far as the heavy one and opposite to it. Choose Acoustic near k = 0: they move together. Set the masses equal: the gap closes."
        >
          <PhDiatomic />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The branches for M1 = 2, M2 = 1"
          question="With C = a = 1, M1 = 2 and M2 = 1, find the optical frequency at k = 0, the gap at the zone edge, and how the atoms move in the optical mode at k = 0."
          steps={[
            { do: '1/M1 + 1/M2 = 1.5, so the optical top is √(2 × 1.5) = √3 = 1.732.', why: 'At k = 0 the square root equals 1.5, so ω² = 3.' },
            { do: 'At k = π/a: √(2/2) = 1 and √(2/1) = 1.414.', why: 'The branches end at √(2C/M1) and √(2C/M2).' },
            { do: 'The ratio v/u = −M1/M2 = −2.', why: 'The centre of mass M1u + M2v must stay at rest.' },
          ]}
          answer={<p>The optical branch starts at 1.732, the gap runs from 1 to 1.414, and in the optical mode at k = 0 the light atom moves twice as far as the heavy one, in the opposite direction.</p>}
        />

        <Rail>
          <Takeaway>
            Two atoms per cell give two branches. Acoustic: starts at zero,
            atoms in phase. Optical: starts high, atoms opposite. Unequal
            masses open a gap between √(2C/M1) and √(2C/M2).
          </Takeaway>

          <Trap
            claim="Optical phonons are a kind of light."
            truth="They are vibrations of the atoms, like acoustic phonons. They are called optical because in ionic crystals they make an oscillating dipole that couples to infrared light."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Set M1 = M2 in the diatomic chain. What happens to the gap, and why?"
          answer="It closes: √(2C/M1) = √(2C/M2). With equal masses the chain is really monatomic with spacing a/2, described in a cell twice too long, so its one curve appears folded into two."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-counting') && (
      <Part
        id="part-counting"
        index={5}
        eyebrow="Counting modes"
        title="A finite crystal, and the branches of a real one"
        lede="A crystal of N cells has exactly as many modes as its atoms have ways to move. Each branch holds N of them."
      >
        <Split>
        <Prose>
          <p>
            A real crystal is finite. To count its modes, join the ends of a
            chain of N atoms into a ring. A wave must then fit around the ring
            a whole number of times, so only N values of k are allowed:
          </p>
          <MathText value="k \;=\; \frac{2\pi m}{N a}, \qquad m = -\tfrac{N}{2} + 1, \ldots, \tfrac{N}{2}" display />
          <p>
            These N points are spread evenly across the first zone. A chain of
            N atoms has N ways to move (one displacement per atom), and the
            ring has exactly N modes, one per allowed k. Nothing is lost and
            nothing is added. The diatomic ring of N cells has 2N atoms and
            2N modes: N on each branch.
          </p>
          <p>
            Fig. 5 checks this a second way. It writes the equations of motion
            of the whole ring as one matrix (the <b>dynamical matrix</b>) and
            finds its eigenvalues numerically. Their square roots are the mode
            frequencies, and they land on the dispersion curve at the allowed
            k.
          </p>
          <p>
            In three dimensions each atom can move in three directions. With p
            atoms per primitive cell there are 3p branches: 3 acoustic (one
            longitudinal, where atoms move along the wave, and two transverse,
            where they move across it) and 3p − 3 optical. Copper, with one
            atom per cell, has only acoustic branches. Silicon, diamond and salt,
            with two, have three acoustic and three optical.
          </p>
        </Prose>

        <Figure
          id="ring"
          label="A ring of N cells has N allowed k per branch"
          caption="The dispersion curve with the allowed points of a ring of N cells marked. Choose N = 4, 8 and 16: the points fill the curve more densely, but there are always exactly N per branch. Choose Diatomic: each k now has two points, one per branch. The readout diagonalises the ring's dynamical matrix directly and gives the largest difference from the dots, which is only rounding."
        >
          <PhRing />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The eight modes of a ring of eight atoms"
          question="With C = M = a = 1, list the frequencies of a ring of 8 atoms."
          steps={[
            { do: 'k = 2πm/8 for m = −3 to 4: multiples of π/4.', why: 'The allowed values for N = 8.' },
            { do: 'ω = 2|sin(πm/8)|: 0, 0.765, 1.414, 1.848 and 2.', why: 'The dispersion relation at each k.' },
            { do: 'k and −k give the same ω, so 0.765, 1.414 and 1.848 appear twice.', why: 'Waves going left and right.' },
          ]}
          answer={<p>0, 0.765, 0.765, 1.414, 1.414, 1.848, 1.848 and 2: eight modes for eight atoms. The ω = 0 mode is the whole ring sliding round without stretching any spring.</p>}
        />

        <Rail>
          <Takeaway>
            A crystal of N cells has N allowed k per branch, and as many modes
            as degrees of freedom. In 3D, p atoms per cell give 3 acoustic and
            3p − 3 optical branches.
          </Takeaway>

          <Trap
            claim="A bigger crystal has higher-frequency vibrations."
            truth="A bigger crystal has more allowed k, packed more closely, but the same band. The top frequency 2√(C/M) depends only on the springs and masses."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A crystal has 3 atoms in each primitive cell. How many acoustic and optical branches does it have?"
          answer="3p = 9 branches: 3 acoustic and 6 optical."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-quanta') && (
      <Part
        id="part-quanta"
        index={6}
        eyebrow="Phonons"
        title="Each mode is a quantum oscillator, and its quanta are phonons"
        lede="So far the vibrations were classical. In quantum mechanics each normal mode is a harmonic oscillator, and its energy comes in steps."
      >
        <Split>
        <Prose>
          <p>
            A normal mode is a pattern in which every atom moves at one
            frequency ω. Its equation of motion is that of a single harmonic
            oscillator. The quantum oscillator from
            {' '}<LessonLink id="quantum_harmonic_oscillator" /> therefore applies
            to each mode: its energy can only be
          </p>
          <MathText value="E \;=\; \hbar\omega\left(n + \tfrac{1}{2}\right), \qquad n = 0, 1, 2, \ldots" display />
          <p>
            We say the mode holds n <b>phonons</b>. A phonon is one quantum of
            vibration in one mode, with energy ħω and a wavevector k. It is not
            an atom moving through the crystal; it is a step up the energy
            ladder of a pattern that involves every atom. The ½ is the
            zero-point motion that remains even at absolute zero.
          </p>
          <p>
            Phonons are bosons: any number can share a mode. In thermal
            equilibrium at temperature T the mean number in a mode of
            frequency ω is the Bose-Einstein occupation, n̄ = 1/(e<sup>ħω/kT</sup> − 1),
            the same formula used for photons in
            {' '}<LessonLink id="statistics_and_noise" />.
          </p>
          <p>
            To add up over all modes we need the <b>density of states</b>{' '}
            g(ω): how many modes lie per unit of frequency. For the chain it is
            g(ω) = (2/π)/√(ω<sub>max</sub><sup>2</sup> − ω<sup>2</sup>) per
            atom. It grows without limit at the band top, because the curve is
            flat there and many k share almost the same ω. Such a peak is a
            <b> van Hove singularity</b>. In 3D, Debye replaced the real curves
            by sound-like modes up to a cutoff ω<sub>D</sub>, and then
            g(ω) = 9ω<sup>2</sup>/ω<sub>D</sub><sup>3</sup> per atom, the same
            mode counting as for light in a box in
            {' '}<LessonLink id="field_quantisation" />.
          </p>
        </Prose>

        <Figure
          id="dos"
          label="The density of states"
          caption="1D chain: the bars count the frequencies of a ring of 400 atoms, per atom per unit ω; the curve is (2/π)/√(4 − ω²). The bars follow the curve, flat at low ω and rising steeply at the band top, ω = 2. Choose Debye, 3D: the density grows as ω² up to the cutoff, here placed at ω = 2. That ω² shape at low frequency is what gives the T³ law of the next part."
        >
          <PhDos />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="How many modes lie below half the top frequency"
          question="In the 1D chain, what fraction of the modes have ω below half the top frequency?"
          steps={[
            { do: 'The fraction below ω is (2/π) arcsin(ω/ωmax).', why: 'Integrate g(ω) from 0 to ω.' },
            { do: 'At ω = ωmax/2: arcsin(1/2) = π/6.', why: 'Half the top frequency.' },
            { do: '(2/π)(π/6) = 1/3.', why: 'The fraction of modes.' },
          ]}
          answer={<p>One third of the modes lie in the lower half of the band and two thirds in the upper half, because the flat top of the curve crowds modes there. At ω = 0 the density is 1/π = 0.318 per atom, at ω = 1 it is 0.368, and at 1.99 it is 3.187.</p>}
        />

        <Rail>
          <Takeaway>
            Each mode has energy ħω(n + ½); n is the number of phonons in it.
            Thermal phonons follow the Bose-Einstein rule. The density of states
            says how many modes lie at each frequency.
          </Takeaway>

          <Trap
            claim="A phonon is a small particle of matter moving through the crystal."
            truth="A phonon is a quantum of energy in a collective vibration of all the atoms. It carries energy ħω and a wavevector, but no atom travels with it."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A mode at the band top of the 1D chain has ω = 2√(C/M). What is the energy of one phonon in it, and of the mode's ground state?"
          answer="One phonon has energy ħω = 2ħ√(C/M). The ground state, with no phonons, still has ħω/2 = ħ√(C/M), the zero-point energy."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-heat') && (
      <Part
        id="part-heat"
        index={7}
        eyebrow="Heat capacity"
        title="Dulong-Petit, Einstein, Debye and the T³ law"
        lede="How much heat a solid holds per degree is the clearest everyday sign that its vibrations are quantised."
      >
        <Split>
        <Prose>
          <p>
            The <b>heat capacity</b> C is the energy needed to warm a solid by
            one kelvin. Classically each atom is three oscillators, and by
            equipartition each oscillator holds kT of energy (half kinetic,
            half potential). So a mole of atoms holds 3RT and C = 3R =
            24.94 J/(mol K), whatever the solid. This is the
            <b> Dulong-Petit law</b>, and it works well at room temperature for
            most metals.
          </p>
          <p>
            It fails when the solid is cold, and for hard solids such as
            diamond even at room temperature: measured heat capacities fall
            towards zero as T falls. Einstein (1907) saw why. A quantum
            oscillator cannot take energy in amounts smaller than ħω, so once
            kT is well below ħω the oscillator is &quot;frozen out&quot;. He
            gave every atom the same frequency, which makes C fall
            exponentially at low T.
          </p>
          <p>
            Measured heat capacities fall more slowly, as T³. Debye (1912)
            explained this: the real modes reach down to zero frequency (the
            acoustic branches), and the lowest ones always stay active. Using
            the ω<sup>2</sup> density of states up to a cutoff ω<sub>D</sub>,{' '}
            and defining the <b>Debye temperature</b> θ<sub>D</sub> by
            kθ<sub>D</sub> = ħω<sub>D</sub>, he found at low temperature
          </p>
          <MathText value="C \;=\; \frac{12\pi^4}{5}\,R\left(\frac{T}{\theta_D}\right)^3 \;\approx\; 1944\ \tfrac{\mathrm{J}}{\mathrm{mol\,K}} \left(\frac{T}{\theta_D}\right)^3" display />
          <p>
            Debye temperatures (Kittel&apos;s table): lead about 105 K, copper
            343 K, aluminium 428 K, silicon 645 K, diamond about 2230 K. A
            solid with stiff bonds and light atoms has a high θ<sub>D</sub>.
          </p>
        </Prose>

        <Figure
          id="heat"
          label="Heat capacity against temperature"
          caption="Heat capacity as a fraction of the Dulong-Petit value 3NkB, against T/θ, with the same θ in both models. Accent: Debye. Ink: Einstein. Dotted: the T³ law. Dashed: Dulong-Petit. At high T both models reach 1. Move T/θ down to 0.1: Debye gives 0.0758, close to the T³ law's 0.0779, while Einstein has fallen to 0.0045."
        >
          <PhHeat />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Copper at 300 K and at 20 K"
          question="Copper has θD = 343 K. Find its Debye heat capacity per mole at 300 K and at 20 K."
          steps={[
            { do: 'At 300 K, T/θD = 0.875, and the Debye model gives 0.938 of 3R.', why: 'Evaluate the Debye integral.' },
            { do: '0.938 × 24.94 = 23.4 J/(mol K).', why: 'Close to Dulong-Petit.' },
            { do: 'At 20 K: 1944 × (20/343)³ = 0.385 J/(mol K).', why: 'Far below θD, the T³ law applies, and the full integral agrees.' },
          ]}
          answer={<p>23.4 J/(mol K) at room temperature, near the classical 24.94, and 0.385 J/(mol K) at 20 K, about sixty times less. The heat capacity of copper at 20 K is set almost entirely by long-wavelength acoustic phonons.</p>}
        />

        <Rail>
          <Takeaway>
            At high T, C → 3R (Dulong-Petit). At low T, C falls as T³ (Debye),
            because the acoustic modes reach down to zero frequency. Einstein's
            single frequency falls too fast.
          </Takeaway>

          <Trap
            claim="Dulong-Petit holds for every solid at room temperature."
            truth="Only when room temperature is well above θD. Diamond, with θD near 2230 K, is at T/θD = 0.135 and has a Debye heat capacity of 0.166 of 3R, about 4.1 J/(mol K)."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Lead has θD about 105 K. Should Dulong-Petit work for lead at room temperature?"
          answer="Yes. At 300 K, T/θD is about 2.9, and the Debye model gives 0.994 of 3R. Soft, heavy solids reach the classical value at low temperatures."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-quantum-tech') && (
      <Part
        id="part-quantum-tech"
        index={8}
        eyebrow="Phonons and quantum technology"
        title="Why quantum hardware is cold, and phonons that do useful work"
        lede="Phonons are a source of noise for most qubits and a resource for some. Their thermal occupation decides which."
      >
        <Split>
        <Prose>
          <p>
            A qubit couples to its surroundings, and in a solid the surroundings
            include the lattice. A phonon can carry energy into or out of a
            qubit, flipping it, or jiggle its frequency, scrambling its phase.
            How much this happens depends on how many phonons are around, and
            the Bose-Einstein rule says that is set by hf/kT.
          </p>
          <p>
            A 5 GHz phonon, at the frequency of a superconducting qubit, has
            hf/kB = 0.240 K. At room temperature its mode holds about 1,250
            phonons. At the 20 mK of a dilution refrigerator, hf/kT = 12 and the
            mode holds 6.2 × 10<sup>−6</sup>: it is almost always empty. That
            is the main reason this hardware is cooled, as
            {' '}<LessonLink id="cryogenics_and_control" /> explains for the
            whole fridge. High-frequency optical phonons, near 5 THz, are already
            sparse at room temperature (0.82 per mode) and gone when cold.
          </p>
          <p>
            Spin qubits in solids, such as the NV centre of
            {' '}<LessonLink id="diamond_and_spin_qubits" />, relax by trading
            energy with phonons, and their T1 shortens quickly as the crystal
            warms. In superconducting chips, a particle of radiation striking
            the substrate makes a burst of high-energy phonons that spreads
            across the chip and breaks Cooper pairs in many qubits at once,
            causing errors that strike several qubits together.
          </p>
          <p>
            Phonons can also be the resource. In an ion trap the ions share
            vibrational modes of their chain, and gates between ions work by
            briefly putting phonons into a shared mode: the phonon is the bus
            that carries quantum information from one ion to another (see
            {' '}<LessonLink id="trapped_ions_and_atoms" />). Researchers also
            couple superconducting qubits to mechanical resonators and store
            quantum states as single phonons. Phonons are also the glue in
            conventional superconductivity, which the Quantum Materials
            course takes up in <LessonLink id="superconductivity" />.
          </p>
        </Prose>

        <Figure
          id="occupation"
          label="Thermal phonons per mode"
          caption="The mean number of phonons, n̄ = 1/(exp(hf/kT) − 1), in a 5 GHz mode and a 5 THz mode at four temperatures. Choose 20 mK: the 5 GHz mode holds 6.2 × 10⁻⁶ phonons, the 5 THz mode none to any precision. Choose 300 K: the 5 GHz mode holds 1,250 and the 5 THz mode 0.82. Cooling by a factor of 15,000 empties the qubit-frequency mode."
        >
          <PhOccupation />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Thermal phonons at a qubit's frequency"
          question="How many thermal phonons does a 5 GHz mode hold at 20 mK?"
          steps={[
            { do: 'hf/kB = (6.626 × 10⁻³⁴ × 5 × 10⁹)/(1.381 × 10⁻²³) = 0.240 K.', why: 'The phonon energy as a temperature.' },
            { do: 'hf/kT = 0.240/0.020 = 12.', why: 'Compare with the fridge temperature.' },
            { do: 'n̄ = 1/(e¹² − 1) = 6.2 × 10⁻⁶.', why: 'The Bose-Einstein occupation.' },
          ]}
          answer={<p>About six millionths of a phonon on average. At 300 K the same mode holds 1,250, so cooling empties it.</p>}
        />

        <Rail>
          <Takeaway>
            A mode holds many thermal phonons when kT ≫ ħω and almost none when
            kT ≪ ħω. Qubits at gigahertz frequencies need millikelvin
            temperatures for their phonon modes to be empty.
          </Takeaway>

          <RealWorld title="Phonons as a quantum bus">
            Two trapped ions that never touch can be entangled through their
            shared motion: a laser puts a phonon into a common mode conditioned
            on one ion and takes it out conditioned on the other. The ions are
            first cooled so that mode starts nearly empty.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="An ion's motional mode has frequency 1 MHz. Is it empty at 20 mK without further cooling?"
          answer="No. hf/kB is only 48 µK, so at 20 mK hf/kT is about 0.0024 and the mode holds roughly 400 phonons. That is why trapped ions are laser cooled to their motional ground state."
        />
      </Part>
      )}

      {/* 09 */}
      {show('part-recap') && (
      <Part
        id="part-recap"
        index={9}
        eyebrow="The chapter on one page"
        title="What the chapter showed, and what each claim rests on"
        lede="Eight claims, each next to the number or figure that supports it."
      >
        <Split>
        <div className="fig-nm-recap">
          <table>
            <thead>
              <tr>
                <th scope="col">Claim</th>
                <th scope="col">What it rests on</th>
              </tr>
            </thead>
            <tbody>
              {RECAP.map((r) => (
                <tr key={r.claim}>
                  <th scope="row">{r.claim}</th>
                  <td>{r.rests}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <Rail>
          <Takeaway>
            Atoms joined by springs carry waves with a bent dispersion
            curve, folded into one Brillouin zone. Each mode is a quantum
            oscillator whose quanta are phonons, and their occupation sets the
            heat a solid holds and the noise a qubit feels.
          </Takeaway>

          <SelfCheck
            question="A crystal has a high Debye temperature. Is its room-temperature heat capacity near Dulong-Petit, and are its thermal phonons a bigger or smaller problem for a qubit embedded in it?"
            answer="Below Dulong-Petit, because room temperature is a small fraction of θD and many modes are frozen out. Its stiff, light lattice puts more of its modes at high frequency, but what matters for a qubit is the occupation of modes near the qubit's own frequency, and that is set by hf/kT, not by θD."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below has three benches: a chain bench with the monatomic and diatomic dispersion curves and the motion of any mode, a ring bench that checks the allowed modes of a finite crystal against its dynamical matrix, and a heat capacity bench with real Debye temperatures. Next in the course is <LessonLink id="electrons_in_solids" />, where electrons moving through the same lattice form bands and gaps, much as phonons did here.</>}
        settled={[
          'Derive the dispersion relation of the monatomic chain.',
          'Fold any k into the first Brillouin zone.',
          'Find the group velocity and the speed of sound.',
          'Compute the acoustic and optical branches and the gap.',
          'Count modes and branches.',
          'Describe phonons and the density of states.',
          'Explain Dulong-Petit, Einstein, Debye and the T³ law.',
          'Estimate thermal phonons at a qubit\'s frequency.',
        ]}
        deferred={[
          {
            k: 'Anharmonic effects',
            v: 'Real bonds are not perfect springs. The anharmonic terms let phonons scatter off each other, which limits thermal conductivity and causes thermal expansion. Kittel\'s second phonon chapter treats them.',
          },
          {
            k: 'Phonons and electrons',
            v: <>Electrons scattering off phonons set the resistance of a metal, taught in <LessonLink id="electrons_in_solids" />. Phonon-mediated pairing in superconductors is taught in <LessonLink id="superconductivity" />, part of the Quantum Materials course.</>,
          },
          {
            k: 'Further reading',
            v: 'C. Kittel, Introduction to Solid State Physics: the chapters Crystal Vibrations and Phonons: Thermal Properties. N. W. Ashcroft and N. D. Mermin, Solid State Physics: the chapters on the classical and the quantum theory of the harmonic crystal. M. P. Marder, Condensed Matter Physics, 2nd ed.: the chapter on lattice vibrations. A. Einstein, Annalen der Physik 22, 180 (1907). P. Debye, Annalen der Physik 39, 789 (1912).',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

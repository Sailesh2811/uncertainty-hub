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
import TmWinding from './figures/TmWinding.jsx'
import TmBerryCone from './figures/TmBerryCone.jsx'
import TmAharonovBohm from './figures/TmAharonovBohm.jsx'
import TmSshWinding from './figures/TmSshWinding.jsx'
import TmSshEdge from './figures/TmSshEdge.jsx'
import TmChern from './figures/TmChern.jsx'
import TmStrip from './figures/TmStrip.jsx'
import TmKitaev from './figures/TmKitaev.jsx'
import './chapters.css'

/**
 * Topological Matter, the fifth lesson of QTM 09 Introduction to Quantum
 * Materials (AICTE: topology basics, Berry phase, Aharonov-Bohm effect,
 * topological phases).
 *
 * Follows Asbóth, Oroszlány and Pályi, A Short Course on Topological
 * Insulators (the SSH chain, the Qi-Wu-Zhang model, edge states), Bernevig
 * and Hughes, Topological Insulators and Topological Superconductors, Marder
 * (the quantum Hall effect), Berry (1984), Aharonov and Bohm (1959), Fukui,
 * Hatsugai and Suzuki (2005) and Kitaev (2001).
 *
 *  - 01 what a topological invariant is: winding numbers and holes.
 *  - 02 the Berry phase of a spin, and the gauge-invariant discrete form.
 *  - 03 the Aharonov-Bohm effect.
 *  - 04 the SSH chain and its winding number.
 *  - 05 edge states and bulk-boundary correspondence.
 *  - 06 the QWZ Chern insulator and its Chern number.
 *  - 07 edge states on a strip and the quantum Hall effect.
 *  - 08 topological insulators and the Kitaev chain.
 *  - 09 the chapter on one page.
 *
 * The Kitaev chain's qubit, its splitting against length and braiding stay in
 * topological_quantum_computing, which this chapter links to.
 *
 * Every number comes from lib/materials/topology.js; the chapter test pins them.
 */

const FIGURES = ['winding', 'berry', 'ab', 'ssh', 'edges', 'chern', 'strip', 'kitaev']

const RECORD = [
  { k: 'Assumes', v: <>Spin-1/2 states on the Bloch sphere from <LessonLink id="angular_momentum_and_spin" />, Bloch states and band gaps from <LessonLink id="band_theory" />, the Hall effect from <LessonLink id="correlated_systems_and_magnetism" />, the flux quantum from <LessonLink id="superconductivity" />, and the honeycomb bands of <LessonLink id="two_dimensional_materials" />.</> },
  { k: 'Figures', v: '8, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Eight worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'A topological invariant is a whole number that a smooth change cannot alter, such as how many times a curve winds around a point.', rests: 'The limaçon winds 2, 1 and 0 times around three points (Fig. 1). Euler characteristic 2 − 2g: sphere 2, torus 0.' },
  { claim: 'A spin that follows a field around a loop gains a Berry phase equal to minus half the solid angle the loop encloses.', rests: 'θ = 60° encloses π, giving −90.0°; the product of 32 overlaps gives −89.8° (Fig. 2).' },
  { claim: 'An electron round a ring picks up a phase eΦ/ħ from flux it never touches, so the current repeats every h/e of flux.', rests: 'One period is 5.27 mT for a 0.5 µm ring, and 2.63 mT for Cooper pairs, h/2e (Fig. 3).' },
  { claim: 'The SSH chain has winding number 1 when the bond between cells is stronger than the bond inside a cell, and 0 otherwise.', rests: 'd(k) = v + w eⁱᵏ encloses the origin only for v < w; the gap 2|v − w| closes at v = w (Fig. 4).' },
  { claim: 'A nonzero bulk invariant forces states at zero energy on the ends: bulk-boundary correspondence.', rests: '10 cells, v = 0.5: smallest |E| 7.32 × 10⁻⁴ with 0.375 of the weight on the first site; v = 1.5: 0.584 (Fig. 5).' },
  { claim: 'A two-dimensional band has a Chern number, the total Berry curvature over the zone divided by 2π, which a lattice sum computes exactly.', rests: 'QWZ: Chern number −1 for −2 < m < 0, 1 for 0 < m < 2, 0 beyond; it changes only where the gap closes (Fig. 6).' },
  { claim: 'A Chern number C means C edge channels, and a Hall conductance Ce²/h fixed to the parts per billion.', rests: 'Strip at m = 1: states at zero energy; m = 3: the smallest |E| is 1.049 (Fig. 7). h/e² = 25812.807 Ω.' },
  { claim: 'The Kitaev chain is topological for |μ| < 2t and then carries Majorana end modes at zero energy.', rests: '20 sites: lowest energy 1.4 × 10⁻⁶ at μ = 1, 0.093 at μ = 1.9, 0.576 at μ = 2.5 (Fig. 8).' },
]

export default function TopologicalMatterChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('topological_matter', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="topological_matter"
        title="Topological Matter"
        lede="The quantum Hall resistance of a messy semiconductor sample is the same to better than a part in a billion, from one laboratory to the next. That exactness comes from topology: a property of the electron bands that is a whole number, so small imperfections cannot change it. This lesson builds the idea in steps, from winding numbers and the Berry phase to chains and sheets whose edges are forced to conduct."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Say what a topological invariant is and count a winding number.</li>
            <li>Compute the Berry phase of a spin from a solid angle, and from a product of overlaps.</li>
            <li>Explain the Aharonov-Bohm effect and find its field period for a ring.</li>
            <li>Find the winding number of the SSH chain and predict its edge states.</li>
            <li>State bulk-boundary correspondence and test it on an open chain.</li>
            <li>Compute a Chern number on a grid and read the phases of the QWZ model.</li>
            <li>Connect a Chern number to edge channels and the quantised Hall resistance.</li>
            <li>Say what makes a topological insulator and where Majorana end modes come from.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-invariants') && (
      <Part
        id="part-invariants"
        index={1}
        eyebrow="Invariants"
        title="Numbers that a smooth change cannot alter"
        lede="Topology studies the properties of a shape that survive any stretching or bending, as long as nothing is cut or glued."
      >
        <Split>
        <Prose>
          <p>
            A coffee mug and a doughnut have one hole each. Squash and stretch
            a mug made of clay and you can turn it into a doughnut without
            tearing it. You cannot turn it into a ball: that needs the hole
            closed. The number of holes, the <b>genus</b> g, is a
            <b> topological invariant</b>: a quantity that does not change
            under smooth deformation.
          </p>
          <p>
            Invariants are whole numbers, which is why they are robust. A
            quantity that can only take the values 0, 1, 2 cannot drift a
            little. It stays fixed until something drastic happens, and then
            it jumps. For a closed surface the genus also fixes the
            <b> Euler characteristic</b> 2 − 2g: 2 for a sphere, 0 for a
            torus, −2 for a surface with two holes.
          </p>
          <p>
            The invariant used most in this lesson is the <b>winding
            number</b>. Take a closed curve in the plane and a point P not on
            it. Walk along the curve once and watch the direction from P to
            where you are. The winding number is the number of full turns
            that direction makes, counted with sign:
          </p>
          <MathText value="n \;=\; \frac{1}{2\pi}\oint d\vartheta." display />
          <p>
            You can deform the curve as much as you like and n stays the
            same, unless the curve is dragged across P. At that moment the
            direction from P is undefined, and n can jump.
          </p>
          <p>
            For bands of electrons, the shape is not a lump of clay but a
            curve or surface built from the Bloch states. The drastic event
            that lets the invariant jump is a band gap closing. That is the
            whole plan of this lesson.
          </p>
        </Prose>

        <Figure
          id="winding"
          label="Counting turns"
          caption="The limaçon r = 1 + 2 cos t, a closed curve with a small inner loop. Choose a point P. Inside the inner loop the curve goes round P twice; inside the outer loop only, once; outside the curve, not at all. The counts are 2, 1 and 0, found by adding the small turns of the dashed line from P to the curve. Moving P changes the count only when P crosses the curve."
        >
          <TmWinding />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A winding number by steps"
          question="A curve passes through the points 1, i, −1, −i in the complex plane and back to 1. What is its winding number around 0? And around the point 2?"
          steps={[
            { do: 'Seen from 0, each step turns the direction by +90°: four steps give 360°.', why: 'From 1 to i is a quarter turn anticlockwise, and so on.' },
            { do: 'n = 360°/360° = 1 around 0.', why: 'One full turn.' },
            { do: 'Seen from 2, the direction swings left and back but never goes all the way round: n = 0.', why: 'The point 2 lies outside the curve.' },
          ]}
          answer={<p>1 around the origin and 0 around 2. A computer does exactly this with many small steps; the figure uses 240.</p>}
        />

        <Rail>
          <Takeaway>
            A topological invariant is a whole number that stays fixed under
            smooth changes and can only jump when something is torn: a curve
            crossing a point, or, for bands, a gap closing.
          </Takeaway>

          <Trap
            claim="Topological means the material has an unusual shape."
            truth="The crystal is an ordinary crystal. What is topological is a whole number built from its electron wavefunctions, which shape and disorder cannot change while the gap stays open."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A curve winds once around P. You push the curve smoothly until it passes through P and out the other side. What is the winding number now?"
          answer="0. While the curve avoids P the number is fixed at 1; it can change only at the instant the curve crosses P, and after the crossing P is outside."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-berry') && (
      <Part
        id="part-berry"
        index={2}
        eyebrow="Berry phase"
        title="The phase a state remembers from its path"
        lede="Change a Hamiltonian slowly around a loop and bring it back. The state returns to itself, but with an extra phase that depends only on the loop's geometry."
      >
        <Split>
        <Prose>
          <p>
            Take a spin-1/2 in a magnetic field. Its lowest state points
            along the field (<LessonLink id="angular_momentum_and_spin" />).
            Now turn the field direction slowly around a cone of half-angle θ
            and back to where it started. If the turn is slow enough the spin
            follows the field at every moment: this is the <b>adiabatic</b>{' '}
            condition.
          </p>
          <p>
            At the end the state is the same state, up to a phase. Part of
            that phase is the ordinary dynamical one, the energy times the
            time. Michael Berry (1984) showed the rest does not depend on how
            fast the loop was taken, only on its shape. This geometric part is
            the <b>Berry phase</b> γ. For a spin-1/2 aligned with the field
          </p>
          <MathText value="\gamma \;=\; -\tfrac{1}{2}\,\Omega, \qquad \Omega \;=\; 2\pi(1 - \cos\theta)," display />
          <p>
            where Ω is the <b>solid angle</b> the loop encloses on the unit
            sphere. At θ = 60° the loop encloses exactly a quarter of the
            sphere, Ω = π, and γ = −90°.
          </p>
          <p>
            The state at each point carries an arbitrary phase of its own, so
            how can the total be meaningful? Space N points around the loop,
            with states |n<sub>1</sub>⟩ to |n<sub>N</sub>⟩, and form the product
            of overlaps of neighbours:
          </p>
          <MathText value="\gamma \;=\; -\arg\big(\langle n_1|n_2\rangle\langle n_2|n_3\rangle\cdots\langle n_N|n_1\rangle\big)." display />
          <p>
            Each state appears once as a ket and once as a bra, so any phase
            put on it cancels. The product is <b>gauge invariant</b>, and as N
            grows it approaches −Ω/2. The phase is only defined up to whole
            turns of 360°, which is why the product gives a number in a range
            one turn wide.
          </p>
          <p>
            The Berry phase per unit area enclosed is the <b>Berry
            curvature</b>. For the spin-1/2 it is ½ per unit solid angle,
            everywhere on the sphere. Integrate it over the whole sphere and
            divide by 2π: ½ × 4π / 2π = 1. That whole number, the curvature
            over a closed surface, is the seed of the Chern number in part 06.
          </p>
        </Prose>

        <Figure
          id="berry"
          label="The phase a spin remembers"
          caption="The unit sphere seen side on, with the field loop at cone angle θ (shaded ellipse) and the N field directions the product formula uses (dots). At θ = 60° the loop encloses Ω = 1.000π and the exact phase is −90.0°. With N = 3 points the product gives −57.3°, with 8 points −86.4° and with 32 points −89.8°: it converges. At θ = 90°, the equator, every N gives −180.0°."
        >
          <TmBerryCone />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A smaller cone"
          question="The field sweeps a cone of half-angle 30°. Find the solid angle and the Berry phase."
          steps={[
            { do: 'Ω = 2π(1 − cos 30°) = 2π × 0.134 = 0.268π.', why: 'cos 30° = 0.866.' },
            { do: 'γ = −Ω/2 = −0.134π = −24.1°.', why: 'Half the solid angle, with a minus sign.' },
          ]}
          answer={<p>−24.1°. The phase grows with the area of the loop on the sphere, not with the time taken.</p>}
        />

        <Rail>
          <Takeaway>
            Berry phase: γ = −Ω/2 for a spin-1/2. It is gauge invariant as a
            product of overlaps around the loop, and its curvature integrated
            over a closed sphere gives the whole number 1.
          </Takeaway>

          <Trap
            claim="The Berry phase is just the dynamical phase from the energy."
            truth="The dynamical phase grows with the time taken. The Berry phase does not: take the loop twice as slowly and it is unchanged, because it depends only on the loop's shape."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A cone of half-angle 150° gives −Ω/2 = −335.9°. Why can you equally say the Berry phase is +24.1°?"
          answer="A phase is defined only up to whole turns: −335.9° + 360° = +24.1°. Geometrically, the loop at 150° encloses Ω on one side and 4π − Ω on the other, and −(4π − Ω)/2 differs from −Ω/2 by exactly 2π."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-aharonov-bohm') && (
      <Part
        id="part-aharonov-bohm"
        index={3}
        eyebrow="Aharonov-Bohm"
        title="A phase from a field the electron never meets"
        lede="An electron going round a region of magnetic flux picks up a phase, even if the field is zero everywhere it travels."
      >
        <Split>
        <Prose>
          <p>
            Split an electron wave into two paths that go either side of a
            thin solenoid and recombine them. The magnetic field is inside the
            solenoid only; outside it is zero. Classically the electron feels
            no force. Yakir Aharonov and David Bohm (1959) pointed out that
            quantum mechanics disagrees.
          </p>
          <p>
            In quantum mechanics a charge couples to the vector potential A,
            which is not zero outside the solenoid. Going round a closed loop,
            the wave gains the phase e∮A·dl/ħ, and that integral is the flux
            Φ through the loop. The two paths together enclose the solenoid,
            so they differ in phase by
          </p>
          <MathText value="\Delta\varphi \;=\; \frac{e\,\Phi}{\hbar} \;=\; 2\pi\,\frac{\Phi}{h/e}." display />
          <p>
            This is a Berry phase: the loop is a loop in space, and the
            curvature is the magnetic field. The interference pattern shifts
            with Φ and repeats every <b>flux quantum</b>
            Φ<sub>0</sub> = h/e = 4.1357 × 10<sup>−15</sup> Wb.
          </p>
          <p>
            In a small metal ring the same thing happens with a field through
            the hole: the current through the ring oscillates as Φ changes,
            one period per h/e. In a superconducting ring the carriers are
            Cooper pairs of charge 2e, and the period becomes h/2e =
            2.0678 × 10<sup>−15</sup> Wb, the flux quantum of{' '}
            <LessonLink id="superconductivity" /> and of every SQUID.
          </p>
        </Prose>

        <Figure
          id="ab"
          label="Interference set by enclosed flux"
          caption="The transmission of an ideal two-arm ring, cos²(πΦ/Φ0), against the enclosed flux in units of Φ0. At a quarter of a flux quantum it is 0.500; at half it is zero; at one it is back to 1. The readout converts one period into a field step. For a ring of radius 0.5 µm it is 5.27 mT; at 1 µm, 1.32 mT. Switch to Cooper pairs and the period halves to 2.63 mT at 0.5 µm."
        >
          <TmAharonovBohm />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The field period of a ring"
          question="A metal ring has radius 0.5 µm. What field change moves the interference through one period?"
          steps={[
            { do: 'Area A = π r² = π × (0.5 × 10⁻⁶)² = 7.85 × 10⁻¹³ m².', why: 'Flux is field times area.' },
            { do: 'ΔB = (h/e)/A = 4.1357 × 10⁻¹⁵ / 7.85 × 10⁻¹³ = 5.27 × 10⁻³ T.', why: 'One flux quantum per period.' },
          ]}
          answer={<p>5.27 mT. Double the radius and the area quadruples, so the period falls to 1.32 mT; halve it to 0.25 µm and the period rises to 21.1 mT.</p>}
        />

        <Rail>
          <Takeaway>
            Aharonov-Bohm: flux Φ through a loop gives a phase eΦ/ħ to a
            charge going round it, even where B = 0, so ring interference
            repeats every h/e of flux.
          </Takeaway>

          <RealWorld title="Flux in a qubit">
            The flux-tunable transmon and the flux qubit are rings of
            superconductor. Their frequency repeats every h/2e of applied
            flux, the same phase seen by Cooper pairs (<LessonLink id="superconducting_chip" />).
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="An experiment on a superconducting ring and on a normal metal ring of the same size uses the same magnet. Which shows the shorter field period, and by what factor?"
          answer="The superconducting ring, by a factor of 2. Its carriers have charge 2e, so one period is h/2e of flux, half of h/e."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-ssh') && (
      <Part
        id="part-ssh"
        index={4}
        eyebrow="The SSH chain"
        title="A chain with two bonds, and the loop its Bloch states trace"
        lede="The Su-Schrieffer-Heeger chain is the simplest band with a topological invariant. Two numbers decide everything: the bond inside each cell and the bond between cells."
      >
        <Split>
        <Prose>
          <p>
            Su, Schrieffer and Heeger (1979) modelled polyacetylene, a chain
            of carbon atoms whose bonds alternate short and long. Keep only
            that: a chain of cells, each with two sites A and B. An electron
            hops between A and B in the same cell with amplitude v, and from
            B to the next cell&apos;s A with amplitude w.
          </p>
          <p>
            In a long chain the Bloch states of <LessonLink id="band_theory" />{' '}
            have wavevector k. In each cell the Hamiltonian is a 2 × 2 matrix
            with zero on the diagonal and one off-diagonal number,
          </p>
          <MathText value="d(k) \;=\; v + w\,e^{ik}, \qquad E(k) \;=\; \pm\,|d(k)|." display />
          <p>
            So there are two bands, symmetric about zero energy. They are
            closest at k = π, where |d| = |v − w|, so the gap is 2|v − w|.
            The gap closes only when v = w.
          </p>
          <p>
            Now draw d(k) as a point in the complex plane while k runs across
            the zone. It traces a circle of radius w centred at v. If v &lt; w
            the circle goes round the origin once: winding number 1. If
            v &gt; w the origin is outside: winding number 0.
          </p>
          <p>
            The two cases have the same band shapes when v and w are swapped,
            so no measurement of the bulk energies tells them apart. Yet they
            cannot be deformed into each other without passing v = w, where
            the curve hits the origin and the gap closes. They are two
            different <b>topological phases</b>.
          </p>
        </Prose>

        <Figure
          id="ssh"
          label="The SSH loop and its bands"
          caption="Left, d(k) = v + w eⁱᵏ as k crosses the zone, with w = 1; the dot is the origin. Right, the bands ±|d(k)|. At v = 0.5 the circle encloses the origin, the winding number is 1 and the gap is 1.00. At v = 1.5 the origin lies outside: winding 0, the same gap 1.00. At v = 1 the circle passes through the origin and the gap closes."
        >
          <TmSshWinding />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Winding without a picture"
          question="For v = 0.5 and w = 1, follow d(k) at k = 0, π/2, π and 3π/2."
          steps={[
            { do: 'k = 0: d = 1.5. k = π/2: d = 0.5 + i. k = π: d = −0.5. k = 3π/2: d = 0.5 − i.', why: 'd = v + w eⁱᵏ.' },
            { do: 'The points go anticlockwise through all four quarters of the plane round the origin.', why: 'Right, top, left, bottom.' },
          ]}
          answer={<p>Winding number 1. With v = 1.5 the same four points are 2.5, 1.5 + i, 0.5 and 1.5 − i, all to the right of the origin: winding number 0.</p>}
        />

        <Rail>
          <Takeaway>
            SSH: d(k) = v + w e<sup>ik</sup>, gap 2|v − w|. The winding of d(k)
            round the origin is 1 for v &lt; w and 0 for v &gt; w, and can
            change only when the gap closes.
          </Takeaway>

          <Trap
            claim="The two SSH phases differ in their band structure."
            truth="Swapping v and w leaves the bulk energies unchanged. The phases differ only in how the Bloch states wind, which shows up at the ends of the chain (part 05)."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Which value of v makes the SSH gap 0.5 with w = 1, and what are the possible winding numbers?"
          answer="2|v − 1| = 0.5 gives v = 0.75 or v = 1.25. At v = 0.75 the winding number is 1; at v = 1.25 it is 0."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-edges') && (
      <Part
        id="part-edges"
        index={5}
        eyebrow="Edge states"
        title="The bulk invariant forces states at the ends"
        lede="Cut the chain. If the bulk winds, the ends must carry states at zero energy, whatever the details of the cut."
      >
        <Split>
        <Prose>
          <p>
            Picture the extreme case v = 0, w = 1. Every B site is bonded to
            the next A site, and nothing else. The bonded pairs make states at
            +1 and −1. But the first A site and the last B site have no
            partner: two states at exactly zero energy, one at each end.
          </p>
          <p>
            Turn v up a little. The end states stay, but now leak into the
            chain. On a long chain the zero mode lives on the A sites only,
            and its amplitude shrinks by a factor −v/w per cell. For v = 0.5
            the probability falls by 4 every cell. The decay length, for the
            amplitude, is ξ = 1/ln(w/v) = 1.44 cells.
          </p>
          <p>
            On a chain of 10 cells the two end states overlap a little and
            split: their energies are ±7.32 × 10<sup>−4</sup>, tiny next to
            the bulk gap of 1. At v = 0.25 the splitting falls to
            8.94 × 10<sup>−7</sup>. In the trivial phase, v = 1.5, there is no
            such state: the energy nearest zero is 0.584, at the bulk band
            edge.
          </p>
          <p>
            This is <b>bulk-boundary correspondence</b>: the number of
            protected end states equals the change in the bulk invariant
            across the boundary. Outside the chain is vacuum, which has
            winding 0; a chain with winding 1 must therefore end with one zero
            mode at each end. The protection comes from <b>chiral
            symmetry</b>: every term hops between A and B, never A to A, so
            the spectrum is symmetric about zero and a lone state at zero
            cannot move away from it without a partner.
          </p>
        </Prose>

        <Figure
          id="edges"
          label="Edge states of the open chain"
          caption="An open SSH chain of 10 cells with w = 1. Left, its 20 energies in order; right, the probability on each site of the state just above zero. At v = 0.5 two energies sit at ±7.32 × 10⁻⁴ (large dots), and that state has 0.375 of its weight on site 1, 0.094 on site 3 and 0.023 on site 5, mirrored at the other end. At v = 1.5 nothing sits near zero and the state is spread through the chain."
        >
          <TmSshEdge />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="How far an edge state reaches"
          question="With v = 0.5 and w = 1, what fraction of an end state's weight is in its first cell?"
          steps={[
            { do: 'The weight per cell falls by (v/w)² = 0.25.', why: 'The amplitude falls by v/w.' },
            { do: 'A geometric series 1 + 0.25 + 0.0625 + ... sums to 1/(1 − 0.25) = 4/3, so the first cell holds 3/4.', why: 'First term over the total.' },
            { do: 'The state shared by both ends puts half its weight at each end: 0.5 × 0.75 = 0.375 on site 1.', why: 'The figure reads 0.375.' },
          ]}
          answer={<p>Three quarters of each end&apos;s weight is in its first cell. The decay length of the amplitude is ξ = 1/ln 2 = 1.44 cells.</p>}
        />

        <Rail>
          <Takeaway>
            Bulk-boundary correspondence: a winding of 1 forces one
            zero-energy state at each end, decaying into the chain as
            (v/w) per cell, protected by chiral symmetry while the gap is open.
          </Takeaway>

          <Trap
            claim="The edge states are caused by something special about the surface, such as a defect."
            truth="They are caused by the bulk. Any end, clean or rough, of a chain with winding 1 has a zero mode, as long as the chiral symmetry is kept."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Take v = 0.75, w = 1. Do you expect the end states of a 10-cell chain to split more or less than at v = 0.5?"
          answer="More. Each end state now reaches further, ξ = 1/ln(4/3) = 3.48 cells, so the two ends overlap more. The lab gives a smallest |E| of 0.0249, against 7.32 × 10⁻⁴ at v = 0.5."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-chern') && (
      <Part
        id="part-chern"
        index={6}
        eyebrow="Chern number"
        title="Berry curvature summed over a two-dimensional zone"
        lede="In two dimensions the Bloch states form a closed surface, the zone with its edges joined into a torus, and the invariant is how much Berry curvature it holds."
      >
        <Split>
        <Prose>
          <p>
            The Qi-Wu-Zhang (QWZ) model is a square lattice with two orbitals
            per site, the two-dimensional cousin of SSH. Its Bloch
            Hamiltonian at wavevector (k<sub>x</sub>, k<sub>y</sub>) is a spin-1/2
            in an effective field d(k):
          </p>
          <MathText value="H(\mathbf k) \;=\; \sin k_x\,\sigma_x + \sin k_y\,\sigma_y + (m + \cos k_x + \cos k_y)\,\sigma_z." display />
          <p>
            The bands are ±|d(k)|. The parameter m, the <b>mass</b>, tunes
            the gap. At the four special points of the zone |d| is |m + 2|,
            |m| (twice) and |m − 2|, so the gap closes at m = −2, 0 and 2.
          </p>
          <p>
            The lower band&apos;s state at each k is a spin pointing against
            d(k). As k sweeps the whole zone, the direction of d(k) sweeps
            over the unit sphere. The <b>Chern number</b> C is the total
            Berry curvature of the band over the zone, divided by 2π. From
            part 02 that equals the number of times the direction of d(k)
            covers the sphere, with sign.
          </p>
          <p>
            Fukui, Hatsugai and Suzuki (2005) gave a way to compute it that
            is exact on a coarse grid. On each small square of the grid,
            multiply the four overlaps of neighbouring states around its
            edge, the product from part 02. Its phase is the Berry flux
            through that square. Add the fluxes and divide by 2π: the answer
            is a whole number even with a 6 × 6 grid. For QWZ it is −1 for
            −2 &lt; m &lt; 0, 1 for 0 &lt; m &lt; 2 and 0 for |m| &gt; 2.
          </p>
        </Prose>

        <Figure
          id="chern"
          label="The Chern number of the QWZ model"
          caption="Dots: the Chern number of the lower band computed by the lattice sum, against the mass m. Dashed: the bulk gap. The Chern number is 0 for |m| > 2, −1 between −2 and 0, and 1 between 0 and 2. It changes only at m = −2, 0 and 2, where the gap falls to zero; at m = ±1 and ±3 the gap is 2.00."
        >
          <TmChern />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Where the gap closes"
          question="Find |d| at the four special points (0, 0), (0, π), (π, 0), (π, π) for m = 1, and the bulk gap."
          steps={[
            { do: 'At these points both sines vanish, so |d| = |m + cos kx + cos ky|.', why: 'Only the σz term survives.' },
            { do: '(0, 0): |1 + 2| = 3. (0, π) and (π, 0): |1| = 1. (π, π): |1 − 2| = 1.', why: 'cos 0 = 1, cos π = −1.' },
            { do: 'The smallest is 1, so the gap is 2 × 1 = 2.00.', why: 'Twice the smallest |d|; it is reached at these points.' },
          ]}
          answer={<p>Gap 2.00 at m = 1. The same counts show the gap closing at m = −2 (at (0, 0)), m = 0 (at (0, π) and (π, 0)) and m = 2 (at (π, π)): the only places C can change.</p>}
        />

        <Rail>
          <Takeaway>
            Chern number: total Berry curvature of a band over the zone over
            2π, a whole number. For QWZ it is −1, 1 or 0 depending on m, and
            changes only where the gap closes.
          </Takeaway>

          <Trap
            claim="A Chern number needs a magnetic field."
            truth="QWZ has no magnetic field at all. It needs broken time-reversal symmetry, which here comes from the way the orbitals are coupled. Haldane (1988) first showed a Chern band without a net field."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Why does the lattice sum give an exact whole number on a coarse grid, when the Berry curvature itself would need a fine grid to integrate?"
          answer="Each plaquette's phase is the Berry flux through it, taken mod 2π. Around the closed torus every link is used twice in opposite directions, so the total is a multiple of 2π exactly. A coarse grid only risks miscounting when the curvature in one square approaches π, which happens near a gap closing."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-hall') && (
      <Part
        id="part-hall"
        index={7}
        eyebrow="Quantum Hall"
        title="Edge channels, and a resistance fixed by nature"
        lede="Cut a Chern insulator into a strip. Each edge carries states that cross the gap, and they carry current in one direction only."
      >
        <Split>
        <Prose>
          <p>
            Keep the QWZ model periodic along x but give it only 12 rows in y,
            with open edges. Now k<sub>x</sub> is still a good label, and at each
            k<sub>x</sub> there are 24 energies. For m = 1, Chern number 1, two
            lines cross the gap: one state on the top edge moving one way and
            one on the bottom edge moving the other way. For m = 3, Chern
            number 0, the gap is empty.
          </p>
          <p>
            This is bulk-boundary correspondence again: |C| edge channels per
            edge. They are <b>chiral</b>, travelling one way only along each
            edge, so an impurity cannot scatter an electron backwards: there
            is no backward state on that edge to go to.
          </p>
          <p>
            The <b>integer quantum Hall effect</b> (von Klitzing, 1980) is the
            same physics in a two-dimensional electron gas in a strong
            magnetic field. The field turns the bands into Landau levels,
            each with Chern number 1. With ν levels filled, the Hall
            conductance is exactly
          </p>
          <MathText value="\sigma_{xy} \;=\; \nu\,\frac{e^2}{h}, \qquad R_{xy} \;=\; \frac{h}{\nu e^2} \;=\; \frac{25812.807\ \Omega}{\nu}." display />
          <p>
            Thouless, Kohmoto, Nightingale and den Nijs (1982) showed that ν
            is a Chern number, which is why the plateaus are flat and the same
            in every sample. The <b>von Klitzing constant</b>{' '}
            h/e<sup>2</sup> = 25812.807 Ω is now a primary resistance standard.
            You met the ordinary Hall effect in{' '}
            <LessonLink id="correlated_systems_and_magnetism" />.
          </p>
        </Prose>

        <Figure
          id="strip"
          label="A strip of Chern insulator"
          caption="Every energy of a QWZ strip 12 rows wide, at 41 values of kx; dots inside the gap are in the accent colour. At m = 1 (Chern number 1) two lines cross zero energy, one for each edge, and the smallest |E| is 0.000. At m = 3 (Chern number 0) the gap is empty: the smallest |E| is 1.049."
        >
          <TmStrip />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Reading the plateaus"
          question="Find the Hall resistance on the first four plateaus, and the conductance quantum."
          steps={[
            { do: 'ν = 1: h/e² = 25812.807 Ω.', why: 'h and e are exact in the SI since 2019.' },
            { do: 'ν = 2, 3, 4: 12906.404, 8604.269 and 6453.202 Ω.', why: 'Divide by ν.' },
            { do: 'e²/h = 3.874 × 10⁻⁵ S.', why: 'The inverse.' },
          ]}
          answer={<p>25812.807, 12906.404, 8604.269 and 6453.202 Ω. A plateau is flat because ν, a Chern number, cannot change until the Fermi level crosses into the next Landau level.</p>}
        />

        <Rail>
          <Takeaway>
            A Chern number C gives |C| one-way edge channels and a Hall
            conductance Ce²/h, exact because C is a whole number.
          </Takeaway>

          <RealWorld title="A resistance standard">
            National metrology institutes realise the ohm with quantum Hall
            devices, increasingly made of graphene
            (<LessonLink id="two_dimensional_materials" />), which shows wide
            plateaus at higher temperature and lower field than gallium
            arsenide.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Why can an impurity on the edge of a quantum Hall sample not reflect an electron back the way it came?"
          answer="The edge channels on one edge all move the same way. Reflection needs a state moving the other way at the same energy, and the only such states are on the opposite edge, too far away for a local impurity to reach."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-beyond') && (
      <Part
        id="part-beyond"
        index={8}
        eyebrow="Insulators and Majoranas"
        title="Topological insulators, and the chain that leads to topological qubits"
        lede="Two more phases matter for quantum technology: insulators whose surfaces conduct, and superconducting wires with Majorana modes at their ends."
      >
        <Split>
        <Prose>
          <p>
            <b>Topological insulators.</b> A Chern number needs broken
            time-reversal symmetry. With time reversal kept, a different
            invariant can be nonzero: a Z<sub>2</sub> number, which is either 0 or
            1. Kane and Mele (2005) found it in two dimensions; in three
            dimensions crystals such as Bi<sub>2</sub>Se<sub>3</sub> are
            insulating inside with a gap of about 0.3 eV, but every surface
            carries a single Dirac cone, like the one in graphene. Strong
            spin-orbit coupling locks each surface electron&apos;s spin to its
            direction of motion, so a non-magnetic impurity cannot turn it
            back.
          </p>
          <p>
            <b>The Kitaev chain.</b> Alexei Kitaev (2001) took spinless
            electrons on a chain with hopping t, chemical potential μ and a
            superconducting pairing Δ between neighbours. Written in the
            right variables it is an SSH-like chain, with a winding number
            that is 1 for |μ| &lt; 2t and 0 beyond. The bulk gap is
            2|2t − μ| for t = Δ.
          </p>
          <p>
            In the topological phase each end carries a <b>Majorana zero
            mode</b>: half of an ordinary electron state, with one half at
            each end. The two halves together make one fermion level at zero
            energy. On 20 sites with t = Δ = 1 its energy is
            1.4 × 10<sup>−6</sup> at μ = 1. Near the phase boundary the end
            modes spread and split: 0.093 at μ = 1.9. Past μ = 2 they are
            gone, and the lowest energy is 0.576 at μ = 2.5.
          </p>
          <p>
            Storing a qubit in two Majorana modes far apart, and how the
            splitting falls exponentially with length, is the subject of{' '}
            <LessonLink id="topological_quantum_computing" />. That lesson
            also covers braiding and what Majorana qubits cannot do.
          </p>
        </Prose>

        <Figure
          id="kitaev"
          label="The Kitaev chain's two phases"
          caption="The quasiparticle energies of an open Kitaev chain of 20 sites, t = Δ = 1, against μ; the large dots are the lowest. For μ below 2 (dashed line) the lowest energy stays at zero: 0 at μ = 0 and 1.4 × 10⁻⁶ at μ = 1. Near the boundary the end modes spread and split, 0.093 at μ = 1.9. Past 2 the chain is trivial and the lowest energy is 0.576 at μ = 2.5."
        >
          <TmKitaev />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The Kitaev gap near the boundary"
          question="With t = Δ = 1, find the bulk gap at μ = 1.9 and say why the end modes of a 20-site chain split there."
          steps={[
            { do: 'Gap = 2|2 − μ| = 2 × 0.1 = 0.20.', why: 'The bulk bands are closest at k = π.' },
            { do: 'A small gap means the end modes decay slowly into the chain.', why: 'As in SSH, the decay length grows as the gap closes.' },
            { do: 'Their tails meet in the middle and the two halves split, to 0.093.', why: 'The lowest energy in Fig. 8.' },
          ]}
          answer={<p>The gap is 0.20, ten times smaller than at μ = 1, and the end modes overlap enough to split visibly. A topological qubit needs a gap that is large compared with the inverse length.</p>}
        />

        <Rail>
          <Takeaway>
            With time reversal, a Z<sub>2</sub> invariant gives topological
            insulators with Dirac cone surfaces. The Kitaev chain is
            topological for |μ| &lt; 2t and then holds a Majorana mode at each
            end.
          </Takeaway>

          <Trap
            claim="Majorana qubits are in routine use."
            truth="Signatures consistent with Majorana modes have been reported in nanowires, and several had ordinary explanations. Whether a topological qubit has been demonstrated is still contested; the Topological Quantum Computing lesson goes through the evidence."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Why does breaking time-reversal symmetry, for example with a magnetic impurity, endanger the surface states of a topological insulator but not the edge states of a Chern insulator?"
          answer="The topological insulator is protected by time reversal: its Z2 invariant is defined only while that symmetry holds, and a magnetic impurity can flip a surface electron's spin and open a gap. A Chern number needs no symmetry, so a Chern insulator's edge channels survive any weak local perturbation."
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
            Topological phases are labelled by whole numbers built from the
            Bloch states. The numbers change only when a gap closes, and a
            nonzero number forces states at every edge.
          </Takeaway>

          <SelfCheck
            question="Two insulators are joined. One has Chern number 1, the other 0. What must exist at the interface, and why?"
            answer="One chiral edge channel. The Chern number changes by 1 across the interface, and the gap must close there for that to happen, which shows up as a state crossing the gap along the boundary."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below has three benches: the Berry phase of a spin against cone angle and the number of points, the SSH chain with its edge states as v changes, and the QWZ model with its Chern number and the spectrum of a strip. The last lesson of the course, <LessonLink id="material_growth" />, turns to how these materials are made.</>}
        settled={[
          'Count a winding number and say what makes a quantity topological.',
          'Compute a Berry phase from a solid angle or a product of overlaps.',
          'Find the Aharonov-Bohm field period of a ring, for h/e and h/2e.',
          'Find the SSH winding number and predict its edge states.',
          'State bulk-boundary correspondence.',
          'Compute a Chern number on a grid and read the QWZ phases.',
          'Relate a Chern number to edge channels and the Hall resistance h/(νe²).',
          'Say where Majorana end modes come from in the Kitaev chain.',
        ]}
        deferred={[
          {
            k: 'Topological qubits',
            v: <>Majorana qubits, the exponential splitting against length, anyons and braiding are in <LessonLink id="topological_quantum_computing" />. The flux quantum h/2e returns in <LessonLink id="superconducting_chip" />.</>,
          },
          {
            k: 'Not covered',
            v: 'The fractional quantum Hall effect, symmetry-protected phases beyond chiral and time-reversal symmetry, Weyl semimetals, and the full Z2 calculation for a three-dimensional crystal.',
          },
          {
            k: 'Further reading',
            v: 'J. K. Asbóth, L. Oroszlány and A. Pályi, A Short Course on Topological Insulators, Springer (2016): the SSH model, the Berry phase and Chern number, the Qi-Wu-Zhang model. B. A. Bernevig with T. L. Hughes, Topological Insulators and Topological Superconductors, Princeton (2013). M. P. Marder, Condensed Matter Physics, 2nd ed. (2010): the quantum Hall effect. M. V. Berry, Proc. R. Soc. Lond. A 392, 45 (1984). Y. Aharonov and D. Bohm, Phys. Rev. 115, 485 (1959). T. Fukui, Y. Hatsugai and H. Suzuki, J. Phys. Soc. Jpn. 74, 1674 (2005). A. Yu. Kitaev, Physics-Uspekhi 44, 131 (2001).',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

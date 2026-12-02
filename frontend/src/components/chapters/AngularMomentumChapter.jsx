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
import AjRotations from './figures/AjRotations.jsx'
import AjLadder from './figures/AjLadder.jsx'
import AjHarmonics from './figures/AjHarmonics.jsx'
import AjSpinDirection from './figures/AjSpinDirection.jsx'
import AjSternGerlach from './figures/AjSternGerlach.jsx'
import AjLarmor from './figures/AjLarmor.jsx'
import AjAddition from './figures/AjAddition.jsx'
import './chapters.css'

/**
 * Angular Momentum and Spin, QTM 02 Principles of Quantum Mechanics (AICTE
 * syllabus line: "Angular momentum algebra"; spin one half).
 *
 * Follows Griffiths, Introduction to Quantum Mechanics, 3rd ed., Sections
 * 4.3 (angular momentum: eigenvalues and eigenfunctions) and 4.4 (spin, an
 * electron in a magnetic field, addition of angular momenta), and Shankar,
 * Principles of Quantum Mechanics, 2nd ed., Chapters 12, 14 and 15.
 *
 * Eight parts on four pages:
 *
 *  - 01 the commutators, and why rotations about different axes clash.
 *  - 02 the ladder: allowed j and m, J± and their matrix elements.
 *  - 03 orbital angular momentum: integer l and the spherical harmonics.
 *  - 04 spin one half: S = (ħ/2)σ, a spin pointing anywhere.
 *  - 05 Stern-Gerlach, and measuring along a tilted axis.
 *  - 06 Larmor precession, ESR, NMR and NV centres.
 *  - 07 adding two spin halves: triplet and singlet.
 *  - 08 the chapter on one page.
 *
 * Every number comes from lib/qm/angularMomentum.js; the chapter test pins
 * the worked examples against it.
 */

const FIGURES = ['rotations', 'ladder', 'harmonics', 'direction', 'stern-gerlach', 'larmor', 'addition']

const RECORD = [
  { k: 'Assumes', v: <>Commutators, eigenvalues and the Pauli matrices from <LessonLink id="matrices_and_operators" />, two-part states from <LessonLink id="tensor_products" />, and ladder operators from <LessonLink id="quantum_harmonic_oscillator" />.</> },
  { k: 'Figures', v: '7, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'The components of angular momentum do not commute: [Jx, Jy] = iħJz and its cyclic partners. J² commutes with each one.', rests: 'Rotations about different axes do not commute. At 90° the two orders send z to (0, −1, 0) and (1, 0, 0) (Fig. 1).' },
  { claim: 'A state is labelled by j and m. j is 0, ½, 1, 3/2, ... and m runs from −j to j in whole steps: 2j + 1 states.', rests: 'The ladder operators J± move m by one and must stop at both ends (Fig. 2).' },
  { claim: 'J+|j m⟩ = ħ√(j(j + 1) − m(m + 1)) |j m + 1⟩, and J² = j(j + 1)ħ².', rests: 'For j = 1 both steps up multiply by √2 ħ. The vector, of length √2 ħ, is longer than its largest z part, ħ (Fig. 2).' },
  { claim: 'Orbital angular momentum allows only whole numbers l, and its states are the spherical harmonics.', rests: 'The wavefunction must return to itself after a full turn in φ. l = 2 has 5 states and |L| = √6 ħ (Fig. 3).' },
  { claim: 'Spin one half has S = (ħ/2)σ. Every state is spin up along some direction, and a qubit is exactly this system.', rests: 'cos(θ/2)|↑⟩ + eⁱᵠ sin(θ/2)|↓⟩ points along (θ, φ) (Fig. 4).' },
  { claim: 'Measured along an axis at angle α to its own, a spin reads up with probability cos²(α/2).', rests: 'Stern-Gerlach: z, then x, then z sends a quarter of the beam each way (Fig. 5).' },
  { claim: 'In a field B a spin precesses at f = (γ/2π)B.', rests: 'A proton at 1 T: 42.58 MHz. An electron at 0.1 T: 2.80 GHz (Fig. 6).' },
  { claim: 'Two spin halves combine into three triplet states (S = 1) and one singlet (S = 0).', rests: '↑↓ is half triplet, half singlet, with ⟨S²⟩ = ħ². The singlet reads opposite along every axis (Fig. 7).' },
]

export default function AngularMomentumChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('angular_momentum_and_spin', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="angular_momentum_and_spin"
        title="Angular Momentum and Spin"
        lede="Angular momentum is the quantity that rotations conserve. In quantum mechanics its three components cannot all be known at once, its values come in fixed steps, and one kind of it, spin, has no classical version at all. A qubit is a spin one half, so this algebra is the algebra of every single-qubit gate."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>State the commutation relations and say what they forbid.</li>
            <li>List the allowed j and m and build the ladder of states.</li>
            <li>Apply J+ and J− to a state and write the matrices for small j.</li>
            <li>Write a spin one half pointing in any direction.</li>
            <li>Predict the beams in a series of Stern-Gerlach magnets.</li>
            <li>Compute a Larmor frequency for an electron or a proton.</li>
            <li>Split two spin halves into triplet and singlet states.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-commutators') && (
      <Part
        id="part-commutators"
        index={1}
        eyebrow="The algebra"
        title="Three components that do not commute"
        lede="Does the order of two rotations matter? It does, and that one fact, written as operators, is the whole theory of angular momentum."
      >
        <Split>
        <Prose>
          <p>
            Angular momentum is a vector with three components, Jx, Jy and
            Jz. In quantum mechanics each component is an observable: a
            Hermitian operator whose eigenvalues are the values a measurement
            can give. We write J for angular momentum in general. Later in
            the chapter L will mean the orbital kind and S the spin kind.
          </p>
          <p>
            The defining property is the commutator. The commutator of two
            operators A and B is [A, B] = AB − BA. It is zero when the order
            does not matter. For angular momentum it is not zero:
          </p>
          <MathText value="[J_x, J_y] = i\hbar J_z,\qquad [J_y, J_z] = i\hbar J_x,\qquad [J_z, J_x] = i\hbar J_y" display />
          <p>
            ħ is the reduced Planck constant, 1.055 × 10⁻³⁴ J s. It sets the
            size of every angular momentum in this chapter, so we quote values
            as multiples of ħ.
          </p>
          <p>
            Where do these relations come from? Angular momentum is the
            generator of rotations: a small rotation by angle ε about the z
            axis acts on a state as 1 − iεJz/ħ. Rotations about different axes
            do not commute, as Fig. 1 shows for ordinary arrows, so their
            generators cannot commute either. The commutator is what is left
            over when two small rotations are done in opposite orders.
          </p>
          <p>
            The postulates in <LessonLink id="postulates_and_dirac" /> say
            what a non-zero commutator means. Two observables that do not
            commute have no common set of eigenstates, so no state has sharp
            values of both. You cannot know Jx and Jz together.
          </p>
          <p>
            One combination does commute with everything. The squared length
            J² = Jx² + Jy² + Jz² satisfies [J², Jx] = [J², Jy] = [J², Jz] = 0.
            So a state can have a sharp J² and a sharp value of one
            component. By convention that component is Jz.
          </p>
          <p>
            Before you touch the slider, guess whether doing the two turns in
            the other order lands the arrow in the same place. The figure opens
            at 90°: the Gap reads 1.414, a quarter turn apart. Slide it down
            to 10° and the Gap drops below 0.006. Small turns almost commute;
            the commutator is the leftover.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="rotations"
          label="Two rotations in two orders"
          caption="The arrow starts on the z axis. The solid path turns it by a about x, then by a about y. The dashed path does y first, then x. At a = 90° one ends at (0, −1, 0) and the other at (1, 0, 0), a gap of √2. Move the a slider down and the gap shrinks fast, to under 0.006 at 10°. Small rotations nearly commute, and the commutator measures the part that does not."
        >
          <AjRotations />
        </Figure>

          <Takeaway>
            [Jx, Jy] = iħJz and cyclic. J² commutes with every component. So
            a state can have sharp J² and sharp Jz, but not sharp Jx and Jz.
          </Takeaway>

          <Trap
            claim="The angular momentum vector points in some definite direction; we just do not know which."
            truth="No state has sharp values of two components. This is not missing knowledge: the commutator forbids such a state from existing."
          />
        </Rail>
        </Split>

        <Worked
          title="The commutator for spin one half"
          question="For spin one half, Sx = (ħ/2)σx and Sy = (ħ/2)σy, with the Pauli matrices σx = rows (0, 1), (1, 0) and σy = rows (0, −i), (i, 0). Show that [Sx, Sy] = iħSz."
          steps={[
            { do: 'σxσy = rows (i, 0), (0, −i) = iσz.', why: 'Multiply the matrices.' },
            { do: 'σyσx = rows (−i, 0), (0, i) = −iσz.', why: 'The other order.' },
            { do: '[σx, σy] = iσz − (−iσz) = 2iσz.', why: 'Subtract.' },
            { do: '[Sx, Sy] = (ħ/2)² × 2iσz = iħ (ħ/2)σz = iħSz.', why: 'Each S carries a factor ħ/2.' },
          ]}
          answer={<p>[Sx, Sy] = iħSz, exactly the general rule. The Pauli matrices are one example of angular momentum, the smallest one.</p>}
        />

        <SelfCheck
          question="Using [Jx, Jy] = iħJz, what is [Jy, Jx]?"
          answer="[Jy, Jx] = −[Jx, Jy] = −iħJz. Swapping the two operators in a commutator flips its sign."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-ladder') && (
      <Part
        id="part-ladder"
        index={2}
        eyebrow="The ladder"
        title="Which values are allowed"
        lede="Which values can angular momentum take? The commutators alone fix every one, through two operators that step m up and down and must stop at both ends."
      >
        <Split>
        <Prose>
          <p>
            Label a state with sharp J² and Jz as |j m⟩. Its eigenvalues are
            written as
          </p>
          <MathText value="J^2 |j\,m\rangle = j(j+1)\hbar^2\,|j\,m\rangle,\qquad J_z |j\,m\rangle = m\hbar\,|j\,m\rangle" display />
          <p>
            j is called the angular momentum quantum number and m the
            magnetic quantum number. The form j(j + 1) looks odd now; the
            steps below show why it is the natural one.
          </p>
          <p>
            Define the ladder operators J+ = Jx + iJy and J− = Jx − iJy. You
            met operators of this kind in the{' '}
            <LessonLink id="quantum_harmonic_oscillator" /> lesson. From the
            commutators, [Jz, J±] = ±ħJ±. That one line says: if |j m⟩ has Jz
            equal to mħ, then J+|j m⟩ has Jz equal to (m + 1)ħ. J+ raises m by
            one and J− lowers it by one. Neither changes j, because J² commutes
            with both.
          </p>
          <p>
            The ladder cannot go on for ever. Jz² can never exceed J², so m is
            bounded above and below. There must be a top rung where J+ gives
            zero and a bottom rung where J− gives zero. Working this through
            (Griffiths 4.3.1) gives the rules:
          </p>
          <ul>
            <li>j is 0, ½, 1, 3/2, 2, ... : a whole or a half-whole number.</li>
            <li>m runs j, j − 1, ..., −j, in whole steps.</li>
            <li>So there are 2j + 1 states for each j.</li>
          </ul>
          <p>
            The ladder operators also fix the numbers they multiply by:
          </p>
          <MathText value="J_\pm |j\,m\rangle = \hbar\sqrt{j(j+1) - m(m\pm 1)}\;|j\,m\pm 1\rangle" display />
          <p>
            These numbers are all you need to write the matrices of Jx and Jy
            for any j, since Jx = (J+ + J−)/2 and Jy = (J+ − J−)/2i. For j = 1,
            in the basis m = 1, 0, −1:
          </p>
          <MathText value="J_x = \frac{\hbar}{\sqrt 2}\begin{pmatrix}0&1&0\\1&0&1\\0&1&0\end{pmatrix},\qquad J_z = \hbar\begin{pmatrix}1&0&0\\0&0&0\\0&0&-1\end{pmatrix}" display />
          <p>
            The figure starts at j = 1. Predict whether the vector can point
            straight along z. The readout shows |J| = 1.414 ħ but a smallest
            angle to z of 45.0°, so it always leans. Switch to j = 3/2 and that
            angle drops to 39.2°; it keeps shrinking as j grows.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="ladder"
          label="The ladder of states for one j"
          caption="Left: the 2j + 1 rungs, m = j at the top and −j at the bottom, one ħ apart. Each arrow is J+, labelled with the number it multiplies by in units of ħ. J+ on the top rung gives zero. Right: the vector model. The vector has length √(j(j + 1)) ħ but its largest z part is only jħ, so it always leans away from the z axis, by at least 45° for j = 1 and 54.7° for j = ½."
        >
          <AjLadder />
        </Figure>

          <Takeaway>
            j = 0, ½, 1, 3/2, ...; m = −j to j in whole steps; 2j + 1 states.
            J² = j(j + 1)ħ², Jz = mħ, and J± moves m by one with the factor
            ħ√(j(j + 1) − m(m ± 1)).
          </Takeaway>

          <Trap
            claim="The largest angular momentum in a state with j = 1 is ħ."
            truth="The largest Jz is ħ, but the length is √2 ħ. The difference is the spread in Jx and Jy, which never vanishes: ⟨Jx²⟩ + ⟨Jy²⟩ = j(j + 1)ħ² − m²ħ² is ħ² even at m = 1."
          />
        </Rail>
        </Split>

        <Worked
          title="Climbing the j = 1 and j = 3/2 ladders"
          question="Apply J+ to each state of j = 1. Then give the numbers J+ multiplies by for j = 3/2."
          steps={[
            { do: 'J+|1 −1⟩ = ħ√(2 − 0)|1 0⟩ = √2 ħ|1 0⟩.', why: 'j(j + 1) = 2, m(m + 1) = 0.' },
            { do: 'J+|1 0⟩ = ħ√(2 − 0)|1 1⟩ = √2 ħ|1 1⟩.', why: 'm(m + 1) = 0 again.' },
            { do: 'J+|1 1⟩ = ħ√(2 − 2) = 0.', why: 'The top rung.' },
            { do: 'j = 3/2: from m = −3/2, −½, ½ the numbers are √3, 2, √3.', why: 'j(j + 1) = 15/4; m(m + 1) = 3/4, −1/4, 3/4.' },
          ]}
          answer={<p>j = 1 has three states and both steps up multiply by √2 ħ. j = 3/2 has four states, with steps √3 ħ, 2ħ and √3 ħ. The ladder is symmetric: it is widest in the middle.</p>}
        />

        <SelfCheck
          question="How many states does j = 2 have, and what number does J+ multiply |2 0⟩ by?"
          answer="2j + 1 = 5 states. J+|2 0⟩ = ħ√(6 − 0)|2 1⟩ = √6 ħ|2 1⟩, about 2.449ħ."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-orbital') && (
      <Part
        id="part-orbital"
        index={3}
        eyebrow="Orbital angular momentum"
        title="Orbital motion allows only whole numbers"
        lede="Does a particle orbiting a centre obey the same rules? The algebra is identical, with one extra rule that cuts the list in half."
      >
        <Split>
        <Prose>
          <p>
            Orbital angular momentum is L = r × p, the quantum version of the
            classical one, with p the momentum operator. Its components obey
            exactly the commutators of part 01, so everything in part 02
            applies. We write l and m for its quantum numbers.
          </p>
          <p>
            One extra rule cuts the list in half. In spherical coordinates Lz
            is −iħ ∂/∂φ, where φ is the angle round the z axis. Its eigenstates
            go as e<sup>imφ</sup>. Turning by a full circle, φ to φ + 2π, must
            give back the same wavefunction. That needs e<sup>2πim</sup> = 1,
            so m is a whole number, and so is l. Orbital angular momentum has
            l = 0, 1, 2, ... only.
          </p>
          <p>
            The states |l m⟩ as functions of direction are the spherical
            harmonics, written <MathText value="Y_l^m(\theta, \varphi)" />.
            Here θ is the angle from the z axis. The first few, up to a
            constant, are:
          </p>
          <ul>
            <li>l = 0: a constant. The same in every direction.</li>
            <li>l = 1, m = 0: cos θ. Two lobes along z.</li>
            <li>l = 1, m = ±1: sin θ e<sup>±iφ</sup>. A ring round the equator.</li>
          </ul>
          <p>
            Chemists know these shapes as the s, p and d orbitals of an atom,
            for l = 0, 1 and 2. The hydrogen atom, solved in Griffiths 4.2,
            is these angular parts times a radial function.
          </p>
          <p>
            Pick the l = 2, m = 0 state and predict how many m values share that
            l. The readout gives 5, with |L| = 2.449 ħ and Lz = 0 ħ, and the
            curve pinches to zero on two cones at 54.7° from the z axis.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="harmonics"
          label="Where an orbital state points"
          caption="The distance from the centre in direction θ is proportional to |Y(θ)|², the probability per unit solid angle, drawn in a plane containing the z axis. Spin the curve round z for the full shape. l = 0 is a circle. l = 1, m = 0 has two lobes and is zero on the equator. l = 1, m = 1 is the opposite. l = 2, m = 0 is zero on two cones at 54.7° from the z axis."
        >
          <AjHarmonics />
        </Figure>

          <Takeaway>
            Orbital angular momentum: l = 0, 1, 2, ... only, because the
            wavefunction must come back to itself after a full turn. Its
            states are the spherical harmonics.
          </Takeaway>

          <Trap
            claim="Half-whole j is a mathematical curiosity with no physical system."
            truth="The algebra allows it, and nature uses it: the electron, proton and neutron all have j = ½. That kind of angular momentum cannot come from motion in space. It is spin, the next part."
          />
        </Rail>
        </Split>

        <Worked
          title="A d state"
          question="An electron in an atom has l = 2. How many states are there, how long is L, what is the largest Lz, and what is the smallest angle L can make with the z axis?"
          steps={[
            { do: '2l + 1 = 5 states, m = −2 to 2.', why: 'The ladder rule.' },
            { do: '|L| = √(2 × 3) ħ = √6 ħ = 2.449ħ.', why: 'L² = l(l + 1)ħ².' },
            { do: 'Largest Lz = 2ħ, at m = 2.', why: 'Lz = mħ.' },
            { do: 'cos θ = 2/√6 = 0.816, so θ = 35.3°.', why: 'The vector model of Fig. 2.' },
          ]}
          answer={<p>Five states, |L| = 2.449ħ, Lz at most 2ħ, and L leans at least 35.3° from z. As l grows the smallest angle shrinks, and the classical picture of a vector along z comes back.</p>}
        />

        <SelfCheck
          question="Can an orbital state have l = 1 and m = 2?"
          answer="No. m runs from −l to l, so for l = 1 the only values are −1, 0 and 1."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-spin-half') && (
      <Part
        id="part-spin-half"
        index={4}
        eyebrow="Spin one half"
        title="The smallest angular momentum, and the qubit"
        lede="What is the smallest angular momentum there can be, and why is it a qubit? For the electron, spin is the j = ½ rung of the ladder: two states and nothing else."
      >
        <Split>
        <Prose>
          <p>
            Spin is an intrinsic angular momentum: it belongs to the particle
            the way its charge does, not to its motion. We write S for it and
            s for its quantum number. The electron has s = ½, so it has two
            states, m = +½ and −½. They are written |↑⟩ and |↓⟩: spin up and
            spin down along z.
          </p>
          <p>
            In the basis |↑⟩, |↓⟩ the spin operators are the Pauli matrices
            from <LessonLink id="matrices_and_operators" /> times ħ/2:
          </p>
          <MathText value="S_x = \frac{\hbar}{2}\begin{pmatrix}0&1\\1&0\end{pmatrix},\quad S_y = \frac{\hbar}{2}\begin{pmatrix}0&-i\\i&0\end{pmatrix},\quad S_z = \frac{\hbar}{2}\begin{pmatrix}1&0\\0&-1\end{pmatrix}" display />
          <p>
            Each has eigenvalues +ħ/2 and −ħ/2. S² = (3/4)ħ² for every state,
            since s(s + 1) = 3/4. The length of the spin is therefore
            (√3/2)ħ, about 0.866ħ, larger than the ħ/2 any one component can
            show.
          </p>
          <p>
            A general state is a|↑⟩ + b|↓⟩ with |a|² + |b|² = 1. Up to a
            global phase it can always be written with two angles θ and φ:
          </p>
          <MathText value="|\psi\rangle = \cos\tfrac{\theta}{2}\,|{\uparrow}\rangle + e^{i\varphi}\sin\tfrac{\theta}{2}\,|{\downarrow}\rangle" display />
          <p>
            This state is spin up along the direction with polar angle θ and
            azimuth φ. Every spin one half state points somewhere. That
            direction is the point on the Bloch sphere, and the{' '}
            <LessonLink id="qubits_states" /> lesson uses exactly this
            formula: a qubit is a spin one half, |0⟩ is |↑⟩ and |1⟩ is |↓⟩,
            whatever the hardware.
          </p>
          <p>
            With the figure at θ = 90°, predict the chance Sz reads up. The
            readout gives both amplitudes 0.707 and P(Sz = +ħ/2) = 0.500: on
            the equator the spin is a fair coin along z. Tilt θ toward 0° and
            watch that chance climb toward 1.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="direction"
          label="A spin one half pointing along (θ, φ)"
          caption="Move the θ and φ sliders. The arrow is the direction the spin points, the readout gives the two amplitudes cos(θ/2) and sin(θ/2) with relative phase φ, the expectation ⟨S⟩ = (ħ/2) times the arrow, and the chance a measurement of Sz gives +ħ/2, which is cos²(θ/2). At θ = 90° the spin lies in the equator and Sz is a fair coin."
        >
          <AjSpinDirection />
        </Figure>

          <Takeaway>
            Spin one half: S = (ħ/2)σ, eigenvalues ±ħ/2, S² = (3/4)ħ².
            cos(θ/2)|↑⟩ + e<sup>iφ</sup> sin(θ/2)|↓⟩ is spin up along (θ, φ).
            A qubit is this system.
          </Takeaway>

          <RealWorld title="Spin qubits">
            Electron spins in silicon quantum dots and the spin of the NV
            centre in diamond are qubits in the most literal sense. The{' '}
            <LessonLink id="diamond_and_spin_qubits" /> lesson builds them.
          </RealWorld>
        </Rail>
        </Split>

        <Worked
          title="Spin along x"
          question="A spin points along +x: θ = 90°, φ = 0. Write the state, find ⟨S⟩, and the chance a measurement of Sz gives +ħ/2."
          steps={[
            { do: 'cos 45° = sin 45° = 0.707, so the state is 0.707|↑⟩ + 0.707|↓⟩.', why: 'θ/2 = 45° and e⁰ = 1.' },
            { do: '⟨S⟩ = (ħ/2)(1, 0, 0).', why: 'The direction (sin θ cos φ, sin θ sin φ, cos θ) = (1, 0, 0).' },
            { do: 'P(+ħ/2 along z) = 0.707² = 0.5.', why: 'The Born rule on the |↑⟩ amplitude.' },
          ]}
          answer={<p>The state is (|↑⟩ + |↓⟩)/√2, the qubit state |+⟩. Its spin points along x, so Sz is ±ħ/2 with equal chances.</p>}
        />

        <SelfCheck
          question="Which θ and φ describe the state (|↑⟩ − |↓⟩)/√2?"
          answer="θ = 90° and φ = 180°, because a phase of 180° multiplies the |↓⟩ amplitude by −1. The spin points along −x."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-stern-gerlach') && (
      <Part
        id="part-stern-gerlach"
        index={5}
        eyebrow="Stern-Gerlach"
        title="Measuring spin along any axis"
        lede="How do you measure one component of a spin, and what happens to the others? A magnet with an uneven field sorts atoms by one component, and two in a row show the commutator at work."
      >
        <Split>
        <Prose>
          <p>
            A spin carries a magnetic moment μ, proportional to S. In a
            magnetic field that is stronger on one side than the other, the
            force on the moment depends on its component along the field
            gradient. A Stern-Gerlach magnet uses this to split a beam of
            atoms by that one component of spin.
          </p>
          <p>
            In 1922 Otto Stern and Walther Gerlach sent silver atoms, which
            carry the spin of one unpaired electron, through such a magnet. A
            classical spin could point any way and would smear the beam into
            a band. They saw two separate spots: 2s + 1 = 2 beams, up and
            down.
          </p>
          <p>
            Now tilt the magnet. A spin prepared up along one direction and
            measured along another, at angle α to the first, reads up with
            probability
          </p>
          <MathText value="P(\text{up}) = \cos^2\frac{\alpha}{2}" display />
          <p>
            At α = 0 that is 1, at α = 90° it is ½, and at α = 180° it is 0.
          </p>
          <p>
            Put magnets in series. The first keeps only spin up along z. The
            second measures along x and keeps only its up beam: half the atoms.
            Those atoms now have sharp Sx, so by part 01 they cannot also have
            sharp Sz. A third magnet along z splits them evenly again. The
            middle measurement erased the z information. This is the
            commutator [Sx, Sz] ≠ 0 seen in a beam of atoms.
          </p>
          <p>
            With α at 90° and the third magnet on, predict whether that third
            magnet along z still splits the beam. The readout shows 0.500
            through the second magnet, then 0.250 up and 0.250 down: the middle
            measurement erased the original z value.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="stern-gerlach"
          label="Stern-Gerlach magnets in series"
          caption="The first magnet passes only spin up along z; call that beam 1. The second is turned by α from z and passes only its up beam: cos²(α/2) of the atoms. The third measures z again and keeps both beams. At α = 90° it sends 0.25 up and 0.25 down, although every atom entering the second magnet was up along z. At α = 0 nothing reaches the down exit; at α = 180° nothing passes the second magnet."
        >
          <AjSternGerlach />
        </Figure>

          <Takeaway>
            A spin up along one axis, measured along another at angle α,
            reads up with probability cos²(α/2). A measurement leaves the spin
            along the axis it measured.
          </Takeaway>

          <Trap
            claim="The second magnet only filters the beam; the atoms keep the z value they had."
            truth="If they did, the third magnet would send every atom up. It sends half of them down: measuring Sx made Sz uncertain again."
          />
        </Rail>
        </Split>

        <Worked
          title="Flipping a spin by measuring it"
          question="A beam is spin up along z. Compare three set-ups: one magnet at 180° (keeping its up beam); magnets at 90° then 180°; magnets at 60°, 120° and 180°. What fraction leaves the last magnet on its up exit, which points along −z?"
          steps={[
            { do: 'One magnet at 180°: cos²(90°) = 0.', why: 'α = 180°.' },
            { do: '90° then 180°: cos²(45°) × cos²(45°) = 0.5 × 0.5 = 0.25.', why: 'Each step turns by 90°.' },
            { do: '60°, 120°, 180°: cos²(30°)³ = 0.75³ = 0.422.', why: 'Three steps of 60°.' },
          ]}
          answer={<p>Measuring directly along −z flips none of the beam. Measuring in smaller steps flips more: a quarter in two steps, 42% in three. Each measurement leaves the spin along its own axis, so the beam is walked round.</p>}
        />

        <SelfCheck
          question="A spin is up along z. It is measured along an axis at 60° from z. What is the chance of up?"
          answer="cos²(30°) = 0.75."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-larmor') && (
      <Part
        id="part-larmor"
        index={6}
        eyebrow="Precession"
        title="A spin precesses at the Larmor frequency"
        lede="What does a steady magnetic field do to a spin? It does not line the spin up. It turns the spin round the field, at a rate set by the field strength."
      >
        <Split>
        <Prose>
          <p>
            The magnetic moment of a spin is μ = γS, where γ is the
            gyromagnetic ratio, a constant for each kind of particle. Its
            energy in a field B along z is −μ·B, so the Hamiltonian, the
            operator for the energy, is
          </p>
          <MathText value="H = -\gamma B\, S_z" display />
          <p>
            Its two energy levels are split by ħω, where ω = |γ|B. The sign
            of γ only decides which way the spin turns, so below we take
            H = ωSz.
          </p>
          <p>
            Solve the Schrödinger equation with this H. The |↑⟩ amplitude
            picks up the phase e<sup>−iωt/2</sup> and the |↓⟩ amplitude
            e<sup>+iωt/2</sup>. In the formula of part 04 that changes only φ:
            φ grows as ωt while θ stays fixed. The spin turns round the field
            at angular frequency ω, keeping its angle to the field. This is
            Larmor precession, and its frequency is
          </p>
          <MathText value="f = \frac{\gamma}{2\pi}\,B" display />
          <p>
            For the electron γ/2π is 28.0 GHz per tesla. For the proton it is
            42.58 MHz per tesla, about 660 times smaller, because the proton
            is about 1,840 times heavier, partly offset by its larger
            magnetic moment per unit of spin.
          </p>
          <p>
            A drive at exactly this frequency flips the spin, which is the
            resonance of the <LessonLink id="differential_equations" /> lesson.
            Electron spin resonance (ESR) and nuclear magnetic resonance (NMR)
            are this idea. An MRI scanner at 1.5 T drives the protons in the
            body at 63.9 MHz.
          </p>
          <p>
            Pick the electron and predict whether it precesses faster or slower
            than the proton. Move the B slider to 0.10 T and read 2.80 GHz;
            switch to the proton at 1 T and it drops to 42.58 MHz, a period of
            23.5 ns. The electron, hundreds of times faster, is already in the
            microwave band.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="larmor"
          label="Larmor precession"
          caption="The spin starts along x in a field B along z, which points out of the page. Left: seen from above, it turns round z once every period T = 1/f. Right: ⟨Sx⟩ over two periods, a cosine of amplitude ħ/2, with the chosen time marked. Pick the particle and move the B slider: the shape stays the same, and the readout shows how the frequency and period scale."
        >
          <AjLarmor />
        </Figure>

          <Takeaway>
            In a field B a spin precesses round the field at f = (γ/2π)B,
            keeping its angle to the field. Electron: 28.0 GHz/T. Proton:
            42.58 MHz/T.
          </Takeaway>

          <RealWorld title="Sensing with precession">
            The NV centre in diamond is an electron spin whose resonance
            shifts by 28 GHz per tesla, so measuring the shift measures the
            field. The <LessonLink id="diamond_and_spin_qubits" /> lesson
            turns this into a magnetometer.
          </RealWorld>
        </Rail>
        </Split>

        <Worked
          title="Three Larmor frequencies"
          question="Find the precession frequency of a proton at 1 T and in the Earth's field of 50 µT, and of an electron at 0.1 T."
          steps={[
            { do: 'Proton, 1 T: 42.58 MHz × 1 = 42.58 MHz. Period 1/f = 23.5 ns.', why: 'f = (γ/2π)B.' },
            { do: 'Proton, 50 µT: 42.58 MHz × 5 × 10⁻⁵ = 2.13 kHz.', why: 'Linear in B.' },
            { do: 'Electron, 0.1 T: 28.0 GHz × 0.1 = 2.80 GHz.', why: 'The electron\'s γ/2π is 28.0 GHz/T.' },
          ]}
          answer={<p>42.58 MHz, 2.13 kHz and 2.80 GHz. The electron at a tenth of a tesla is already in the microwave band, where superconducting qubits also live.</p>}
        />

        <SelfCheck
          question="A spin starts along x and precesses at f. After a quarter period, which way does it point, and what is ⟨Sx⟩?"
          answer="It has turned 90° round z, so it points along y and ⟨Sx⟩ = 0."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-addition') && (
      <Part
        id="part-addition"
        index={7}
        eyebrow="Adding angular momenta"
        title="Two spin halves make a triplet and a singlet"
        lede="What is the total spin of two spin halves, and why is it not obvious? Their combined states are not the four you would write first, and one of them is the most famous entangled state."
      >
        <Split>
        <Prose>
          <p>
            Take two spin halves. Their joint states live in the tensor
            product of the two spaces, from <LessonLink id="tensor_products" />:
            four states, |↑↑⟩, |↑↓⟩, |↓↑⟩ and |↓↓⟩. The total spin is
            S = S<sub>1</sub> + S<sub>2</sub>, and it obeys the same algebra,
            so its states can be labelled by a total s and m.
          </p>
          <p>
            The total Sz just adds: |↑↑⟩ has m = 1, |↓↓⟩ has m = −1, and both
            mixed states have m = 0. But S² is not diagonal in this basis. Its
            eigenstates are
          </p>
          <MathText value="\begin{gathered}|1,1\rangle = |{\uparrow\uparrow}\rangle,\quad |1,0\rangle = \tfrac{1}{\sqrt2}\big(|{\uparrow\downarrow}\rangle + |{\downarrow\uparrow}\rangle\big),\quad |1,-1\rangle = |{\downarrow\downarrow}\rangle\\[4pt] |0,0\rangle = \tfrac{1}{\sqrt2}\big(|{\uparrow\downarrow}\rangle - |{\downarrow\uparrow}\rangle\big)\end{gathered}" display />
          <p>
            The first three have s = 1 and S² = 2ħ². They form the triplet, a
            j = 1 ladder. The last has s = 0 and S² = 0: the singlet. In
            short, ½ ⊗ ½ = 1 ⊕ 0, and the 4 states split as 3 + 1. The
            numbers in front, here 1 and 1/√2, are called Clebsch-Gordan
            coefficients. Shankar&apos;s chapter on adding angular momenta
            tabulates them for larger spins.
          </p>
          <p>
            The singlet has total spin zero along every axis. Measure both
            spins along the same direction, whichever it is, and the results
            are always opposite. Measured along directions at angle α apart,
            they are opposite with probability cos²(α/2). This is the Bell
            state that <LessonLink id="bell_inequalities" /> tests against
            every classical explanation.
          </p>
          <p>
            The figure opens on the ↑↓ state. Predict whether its total spin is
            definitely 1, definitely 0, or neither. The readout splits it 0.500
            and 0.500 with ⟨S²⟩ = 1.000 ħ²: a product state is half triplet,
            half singlet. Switch to ↑↑ and the triplet share jumps to 1.000.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="addition"
          label="Two spin halves in two bases"
          caption="Choose a two-spin state. Left: its four amplitudes on ↑↑, ↑↓, ↓↑ and ↓↓. Right: the chance that a measurement of total S² finds S = 1 (the triplet) or S = 0 (the singlet). ↑↑ is pure triplet. ↑↓ is half and half, with ⟨S²⟩ = ħ². The triplet |1, 0⟩ and the singlet have the same two amplitudes up to one sign, and opposite totals."
        >
          <AjAddition />
        </Figure>

          <Takeaway>
            ½ ⊗ ½ = 1 ⊕ 0: three triplet states with S² = 2ħ² and one singlet
            with S² = 0. The singlet reads opposite along every axis.
          </Takeaway>

          <Trap
            claim="Adding two spin halves gives total spin 1, since ½ + ½ = 1."
            truth="Total s runs from |s1 − s2| to s1 + s2 in whole steps. Here that is 0 and 1. The singlet, with s = 0, is a real state of two spins."
          />
        </Rail>
        </Split>

        <Worked
          title="Splitting ↑↓"
          question="Write |↑↓⟩ in the triplet and singlet states, and find the chance of each total spin and the average S²."
          steps={[
            { do: '|1,0⟩ + |0,0⟩ = (2/√2)|↑↓⟩ = √2|↑↓⟩.', why: 'The |↓↑⟩ terms cancel.' },
            { do: 'So |↑↓⟩ = (|1,0⟩ + |0,0⟩)/√2.', why: 'Divide by √2.' },
            { do: 'P(s = 1) = P(s = 0) = (1/√2)² = 0.5.', why: 'The Born rule.' },
            { do: '⟨S²⟩ = 0.5 × 2ħ² + 0.5 × 0 = ħ².', why: 'The average of the two eigenvalues.' },
          ]}
          answer={<p>|↑↓⟩ is an equal mixture, in amplitude, of triplet and singlet. Its total S² is not sharp: a measurement gives 2ħ² or 0, each half the time, and the average is ħ².</p>}
        />

        <SelfCheck
          question="A pair is in the singlet. Both spins are measured along axes 90° apart. What is the chance they read opposite?"
          answer="cos²(45°) = 0.5. Along the same axis it would be 1."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-recap') && (
      <Part
        id="part-recap"
        index={8}
        eyebrow="The chapter on one page"
        title="Every claim, and what it rests on"
        lede="Eight claims, each next to the rule or the figure that supports it."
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
            Three commutators fix everything: j and m in whole or half steps,
            2j + 1 states, and the ladder numbers. Spin one half is the qubit,
            it precesses at (γ/2π)B, and two of them make a triplet and a
            singlet.
          </Takeaway>

          <SelfCheck
            question="A spin one half is measured along z, then along an axis 120° from z, keeping the up beam each time. What fraction of the first up beam passes the second magnet?"
            answer="cos²(60°) = 0.25."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below builds the matrices for any small j and checks the commutator, precesses a spin in a field, runs Stern-Gerlach measurements along any axis, and splits two spins into triplet and singlet. Next in the course is <LessonLink id="identical_particles" />, where two particles of the same kind must have a symmetric or antisymmetric joint state.</>}
        settled={[
          'State the commutators and what they forbid.',
          'List the allowed j and m and apply J+ and J−.',
          'Write a spin one half along any direction.',
          'Predict Stern-Gerlach beams with cos²(α/2).',
          'Compute a Larmor frequency.',
          'Split two spin halves into triplet and singlet.',
        ]}
        deferred={[
          {
            k: 'Identical spins',
            v: <>Two electrons are not just two spins. <LessonLink id="identical_particles" /> shows that their spin state and their spatial state must combine to be antisymmetric, which is where the singlet returns.</>,
          },
          {
            k: 'The singlet as a test',
            v: <><LessonLink id="bell_inequalities" /> uses the singlet&apos;s correlation, −cos α, to rule out local hidden variables.</>,
          },
          {
            k: 'Further reading',
            v: 'D. J. Griffiths, Introduction to Quantum Mechanics, 3rd ed., Sections 4.3 (angular momentum: eigenvalues and eigenfunctions) and 4.4 (spin, an electron in a magnetic field, addition of angular momenta). R. Shankar, Principles of Quantum Mechanics, 2nd ed., the chapters on rotation invariance and angular momentum, on spin, and on addition of angular momenta.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

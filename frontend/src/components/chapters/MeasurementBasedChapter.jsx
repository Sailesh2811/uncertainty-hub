import { Link } from 'react-router-dom'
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
import MbqcGraph from './figures/MbqcGraph.jsx'
import MbqcStabilizer from './figures/MbqcStabilizer.jsx'
import MbqcOneBit from './figures/MbqcOneBit.jsx'
import MbqcByproduct from './figures/MbqcByproduct.jsx'
import MbqcWire from './figures/MbqcWire.jsx'
import MbqcBond from './figures/MbqcBond.jsx'
import MbqcCarve from './figures/MbqcCarve.jsx'
import './chapters.css'

/**
 * Cluster States and MBQC, lesson 6 of the Advanced Quantum Algorithms
 * elective (AICTE, 2026-10); written as the first chapter of the earlier
 * Alternative Models of Computation course.
 *
 * A computation without gates: prepare one large entangled state, then
 * measure its qubits one at a time, each in a basis chosen from the earlier
 * outcomes. Eight parts on four pages:
 *
 *  - 01 graph states |G⟩ = Π CZ |+⟩^n; the CZs commute.
 *  - 02 the stabilizers K_a = X_a Π Z_b, checked on the state.
 *  - 03 one-bit teleportation: X^m H Rz(θ)|ψ⟩, each outcome ½.
 *  - 04 byproducts, the sign flip of the next angle, feed-forward.
 *  - 05 a wire of five qubits applies Rz(γ) Rx(β) Rz(α); all 16 patterns.
 *  - 06 two wires and one bond carry a CZ; the 15-qubit CNOT named.
 *  - 07 universality, carving with Z, photonic and fusion-based machines.
 *  - 08 the chapter on one page.
 *
 * Every number comes from lib/quantum/mbqc.js, a statevector simulator of
 * small graph states; the chapter test pins the worked examples against it.
 * Conventions: Rz(θ) = diag(1, e^{iθ}) and the measurement basis is
 * (|0⟩ ± e^{−iθ}|1⟩)/√2.
 */

const FIGURES = ['graph', 'stabilizer', 'onebit', 'byproduct', 'wire', 'bond', 'carve']

const RECORD = [
  { k: 'Assumes', v: 'Gates and circuits on two qubits (CZ, CNOT, H), the teleportation protocol, and the stabilizer idea from the error correction lessons. Each is restated where it is used.' },
  { k: 'Figures', v: '7, each computed on the state it draws' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'A graph state is |+⟩ on every vertex and one CZ per edge; the order of the CZs does not matter.', rests: 'CZ gates are diagonal, so they commute. A 2 × 3 grid needs 7 CZs, a line of n qubits n − 1 (Fig. 1).' },
  { key: 'stabilizers', claim: <>Each vertex a gives a stabilizer K<sub>a</sub> = X<sub>a</sub> Π Z<sub>b</sub> over its neighbours b, and the n stabilizers fix the state.</>, rests: <>X stabilizes |+⟩, and CZ turns X<sub>a</sub> into X<sub>a</sub> Z<sub>b</sub>. Checked on the six-qubit grid: ⟨K<sub>a</sub>⟩ = 1 for every a (Fig. 2).</> },
  { key: 'one-bit', claim: <>Measuring qubit 1 of a two-qubit cluster at angle θ leaves X<sup>m</sup> H Rz(θ)|ψ⟩ on qubit 2.</>, rests: <>Project CZ|ψ⟩|+⟩ onto (|0⟩ ± e<sup>−iθ</sup>|1⟩)/√2. Each outcome has probability ½ (Fig. 3).</> },
  { claim: 'An X byproduct flips the sign of the next angle; the frame updates as x′ = m ⊕ z, z′ = x.', rests: 'Rz(θ) X = X Rz(−θ) up to phase, and H X = Z H (Fig. 4).' },
  { claim: 'A five-qubit wire with angles α, β, γ, 0 applies Rz(γ) Rx(β) Rz(α), every one-qubit gate.', rests: 'H Rz(β) H = Rx(β). All 16 outcome patterns give fidelity 1 with adaptation; without it the Hadamard example averages 0.5 (Fig. 5).' },
  { claim: 'Two wires joined by one bond carry a CZ between the logical qubits.', rests: 'The bond commutes with the measurements on the input qubits; X byproducts pick up Z partners through it (Fig. 6).' },
  { claim: 'A 2D cluster with one-qubit measurements and feed-forward is universal.', rests: 'Raussendorf and Briegel 2001. Z measurements delete vertices, so any pattern is carved from a large enough grid (Fig. 7).' },
]

export default function MeasurementBasedChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('measurement_based_computing', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="measurement_based_computing"
        title="Cluster States and MBQC"
        lede="A quantum computer can run with no gates during the computation at all. Prepare one large entangled state first, then measure its qubits one at a time. The choice of measurement bases is the program, and the result appears on the qubits left unmeasured."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Build a graph state from |+⟩ states and CZ gates, and write its stabilizers.</li>
            <li>Derive the one-bit teleportation step X<sup>m</sup> H Rz(θ)|ψ⟩.</li>
            <li>Track Pauli byproducts and adapt each angle to the outcomes before it.</li>
            <li>Choose the angles that make a line of qubits apply any one-qubit gate.</li>
            <li>Explain how a bond between two wires carries a CZ, and why a 2D cluster is universal.</li>
            <li>Say why photonic and fusion-based machines compute this way.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-graph-states') && (
      <Part
        id="part-graph-states"
        index={1}
        eyebrow="Graph states"
        title="Draw a graph, and it names an entangled state"
        lede="Put every qubit in |+⟩, then apply one CZ for each edge of a graph. The result is called a graph state."
      >
        <Split>
        <Prose>
          <p>
            Start with two definitions. The state |+⟩ = (|0⟩ + |1⟩)/√2 is an equal
            superposition of 0 and 1. The CZ gate acts on two qubits and
            multiplies the amplitude of |11⟩ by −1; it leaves |00⟩, |01⟩ and |10⟩
            unchanged. CZ treats its two qubits the same way, so it has no
            control and no target.
          </p>
          <p>
            A graph is a set of vertices joined by edges. Put one qubit on each
            vertex, prepare every qubit in |+⟩, and apply a CZ to every pair of
            qubits joined by an edge:
          </p>
          <MathText value="|G\rangle \;=\; \prod_{(a, b) \in E} \mathrm{CZ}_{ab}\; |+\rangle^{\otimes n}" display />
          <p>
            Here E is the list of edges and n the number of vertices. This
            |G⟩ is the graph state of the graph. The number of CZ gates is the
            number of edges.
          </p>
          <p>
            The order of the CZs does not matter. Each CZ is diagonal: it only
            multiplies basis states by +1 or −1. Diagonal matrices commute, so
            any order gives the same product. A machine can therefore apply all
            the bonds at once, in a few layers, however large the graph.
          </p>
          <p>
            Two shapes have their own name. A line of qubits gives a linear
            cluster state. A square grid gives a 2D cluster state. Hans Briegel
            and Robert Raussendorf introduced cluster states in 2001, as the
            states that a lattice of qubits with nearest-neighbour Ising
            interactions produces in one step.
          </p>
        </Prose>

        <Figure
          id="graph"
          label="A graph and its CZ gates"
          caption="Pick a shape. Each edge is one CZ, so the readout's CZ count is the number of lines drawn. Press Apply the CZs in another order to apply the same CZs in a random new order: the overlap with the state built in the listed order stays 1.000, because CZ gates commute."
        >
          <MbqcGraph />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The smallest cluster, and the 2 × 3 grid"
          question="Write the two-qubit cluster state in the computational basis, then count the CZs of a 2 × 3 grid."
          steps={[
            { do: '|+⟩|+⟩ = (|00⟩ + |01⟩ + |10⟩ + |11⟩)/2.', why: 'Expand the product of two equal superpositions.' },
            { do: 'CZ flips the sign of |11⟩: (|00⟩ + |01⟩ + |10⟩ − |11⟩)/2.', why: 'The only basis state with both qubits 1.' },
            { do: 'A 2 × 3 grid has 2 rows of 3, so 2 × 2 = 4 horizontal edges, and 3 columns of 2, so 3 vertical edges.', why: 'Each row of k vertices has k − 1 edges.' },
          ]}
          answer={<p>The two-qubit cluster is (|00⟩ + |01⟩ + |10⟩ − |11⟩)/2, which is entangled: it is not a product of two one-qubit states. The 2 × 3 grid needs 4 + 3 = 7 CZ gates.</p>}
        />

        <Rail>
          <Takeaway>
            |G⟩ = Π CZ |+⟩<sup>⊗n</sup>, one CZ per edge. CZs commute, so the order does
            not matter. A line gives a linear cluster, a grid a 2D cluster.
          </Takeaway>

          <Trap
            claim="The bonds of a cluster must be made one after another, in a careful order."
            truth="Every CZ is diagonal, and diagonal gates commute. Any order, or all at once, gives the same state."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="How many CZ gates make a linear cluster of 5 qubits, and how many make a 3 × 3 grid?"
          answer="A line of 5 has 4 edges, so 4 CZs. A 3 × 3 grid has 3 rows with 2 edges each and 3 columns with 2 edges each: 6 + 6 = 12 CZs."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-stabilizers') && (
      <Part
        id="part-stabilizers"
        index={2}
        eyebrow="Stabilizers"
        title="One Pauli check per vertex fixes the whole state"
        lede="A graph state on n qubits is described by n operators that each leave it unchanged."
      >
        <Split>
        <Prose>
          <p>
            An operator S stabilizes a state |ψ⟩ when S|ψ⟩ = |ψ⟩: applying S
            leaves the state exactly as it was. The Pauli operators are X, which
            swaps |0⟩ and |1⟩, and Z, which multiplies |1⟩ by −1. The state |+⟩
            is stabilized by X, since swapping 0 and 1 in an equal superposition
            changes nothing.
          </p>
          <p>
            Now follow X through a CZ. A short calculation gives
            CZ (X ⊗ I) CZ = X ⊗ Z: an X on one end of a bond comes out as an X
            there and a Z on the other end. Each qubit a started stabilized by
            X<sub>a</sub>. After every CZ touching a, that X has collected one Z on each
            neighbour:
          </p>
          <MathText value="K_a \;=\; X_a \prod_{b \in N(a)} Z_b, \qquad K_a\,|G\rangle = |G\rangle" display />
          <p>
            N(a) is the set of neighbours of a in the graph. There is one K<sub>a</sub>{' '}
            per vertex, so n of them. They commute with each other, and no one
            of them is a product of the others. Together they fix the state:
            |G⟩ is the only state, up to a global phase, that all n leave
            unchanged. Their products form a group of 2<sup>n</sup> operators that all
            stabilize |G⟩.
          </p>
          <p>
            A state described this way is called a stabilizer state. The idea
            of describing a state by the checks it passes, rather than by its
            2<sup>n</sup> amplitudes, is the language of the{' '}
            <LessonLink id="quantum_error_correction" /> and{' '}
            <LessonLink id="surface_code" /> lessons. Here it gives a short,
            exact description of the resource state, and the figure checks it
            on six qubits.
          </p>
        </Prose>

        <Figure
          id="stabilizer"
          label="The stabilizer of each vertex"
          caption={<>Pick a vertex a of the 2 × 3 cluster. The drawing puts X on a and Z on each neighbour: that operator is K<sub>a</sub>. The readout computes ⟨G|K<sub>a</sub>|G⟩ on the full six-qubit state and finds 1.000 for every vertex. X on a alone averages 0.000: the Z partners are what make it a stabilizer.</>}
        >
          <MbqcStabilizer />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Checking K1 on two qubits"
          question="Show that K1 = X1 Z2 leaves (|00⟩ + |01⟩ + |10⟩ − |11⟩)/2 unchanged. The first symbol of each ket is qubit 1."
          steps={[
            { do: 'Apply Z2, which flips the sign of terms with qubit 2 in 1: (|00⟩ − |01⟩ + |10⟩ + |11⟩)/2.', why: 'Z multiplies |1⟩ by −1.' },
            { do: 'Apply X1, which swaps qubit 1 between 0 and 1: (|10⟩ − |11⟩ + |00⟩ + |01⟩)/2.', why: 'X swaps |0⟩ and |1⟩.' },
            { do: 'Reorder: (|00⟩ + |01⟩ + |10⟩ − |11⟩)/2.', why: 'The same four terms with the same signs.' },
          ]}
          answer={<p>K1 = X1 Z2 returns the cluster state unchanged, and by symmetry so does K2 = Z1 X2. Two qubits, two stabilizers, and the group they generate has 2² = 4 elements: I, X1Z2, Z1X2 and their product.</p>}
        />

        <Rail>
          <Takeaway>
            K<sub>a</sub>, an X on a and a Z on each neighbour of a, stabilizes |G⟩.
            The n stabilizers of an n-qubit graph state fix it completely.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="Write the stabilizer of the middle qubit of a linear cluster of 3, and say how many independent stabilizers the 2 × 3 grid has."
          answer="The middle qubit has neighbours 1 and 3, so K2 = Z1 X2 Z3. The 2 × 3 grid has 6 vertices, so 6 independent stabilizers, and their products make 2⁶ = 64 operators that stabilize it."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-one-bit') && (
      <Part
        id="part-one-bit"
        index={3}
        eyebrow="One step"
        title="Measure one qubit, and its neighbour holds a rotated copy"
        lede="Two qubits and one CZ. Measuring the first in a chosen basis moves its state to the second, with a gate applied on the way."
      >
        <Split>
        <Prose>
          <p>
            Put an input state |ψ⟩ = α|0⟩ + β|1⟩ on qubit 1 and |+⟩ on qubit 2,
            and apply a CZ. Writing |−⟩ = (|0⟩ − |1⟩)/√2, the CZ gives
          </p>
          <MathText value="\mathrm{CZ}\,|\psi\rangle|+\rangle \;=\; \alpha\,|0\rangle|+\rangle + \beta\,|1\rangle|-\rangle" display />
          <p>
            because the CZ flips the sign of the |1⟩ part of qubit 2 exactly
            when qubit 1 is 1, and that turns |+⟩ into |−⟩.
          </p>
          <p>
            Now measure qubit 1 in the basis made of the two states
          </p>
          <MathText value="|m_\theta\rangle \;=\; \tfrac{1}{\sqrt 2}\big(|0\rangle + (-1)^m e^{-i\theta}|1\rangle\big)" display />
          <p>
            Here m, which is 0 or 1, labels the outcome. The two states lie on
            the equator of the Bloch sphere, opposite each other. Projecting onto |m<sub>θ</sub>⟩ leaves qubit 2 in
            (α|+⟩ + (−1)<sup>m</sup> e<sup>iθ</sup> β|−⟩)/√2. Define Rz(θ) = diag(1, e<sup>iθ</sup>),
            which multiplies |1⟩ by e<sup>iθ</sup>; it differs from the symmetric
            form diag(e<sup>−iθ/2</sup>, e<sup>iθ/2</sup>) only by a global phase. Then
            the state of qubit 2 is
          </p>
          <MathText value="|\text{out}\rangle \;=\; X^m\, H\, R_z(\theta)\, |\psi\rangle" display />
          <p>
            H takes |0⟩ to |+⟩ and |1⟩ to |−⟩, and X leaves |+⟩ alone and flips the
            sign of |−⟩, which is the (−1)<sup>m</sup>. The squared norm of the projected
            state is ½ for both outcomes, whatever |ψ⟩ and θ are.
          </p>
          <p>
            The sign inside the basis is a convention, and papers differ. With
            e<sup>+iθ</sup> in the basis instead, the same step applies Rz(−θ). This
            chapter, its lab and the cluster-state project all use e<sup>−iθ</sup>.
          </p>
          <p>
            This is one-bit teleportation. The{' '}
            <LessonLink id="quantum_teleportation" /> lesson moved a state with a
            Bell pair and two classical bits; here one CZ and one measured bit
            move it to a neighbour, and the choice of θ applies the gate
            H Rz(θ) on the way. The extra X<sup>m</sup> is called the byproduct.
          </p>
        </Prose>

        <Figure
          id="onebit"
          label="One-bit teleportation"
          caption={<>Set the input |ψ⟩ by its Bloch angles a and b, the measurement angle θ and the outcome m. The solid point is qubit 2 after the measurement, computed on the two-qubit state. The ring is the prediction X<sup>m</sup> H Rz(θ)|ψ⟩. They coincide for every setting, and the readout gives probability 0.500 for each outcome.</>}
        >
          <MbqcOneBit />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Input |+⟩, angle 90°"
          question="Qubit 1 holds |+⟩ and is measured at θ = 90°. What does qubit 2 hold for each outcome?"
          steps={[
            { do: 'Rz(90°)|+⟩ = (|0⟩ + i|1⟩)/√2, the state |+i⟩ on the y axis.', why: 'Because e to the power i90° is i.' },
            { do: 'H|+i⟩ = (|0⟩ − i|1⟩)/√2 up to a global phase, the state |−i⟩.', why: 'H swaps the z and x axes and reverses y.' },
            { do: 'For m = 1, X|−i⟩ = (|1⟩ − i|0⟩)/√2, which is |+i⟩ up to a phase.', why: 'X also reverses y.' },
          ]}
          answer={<p>Outcome 0 leaves |−i⟩ (Bloch y = −1) and outcome 1 leaves |+i⟩ (y = +1). Each happens with probability ½. The two results differ by the known gate X, so neither is lost.</p>}
        />

        <Rail>
          <Takeaway>
            Measuring qubit 1 of CZ|ψ⟩|+⟩ at angle θ with outcome m leaves
            X<sup>m</sup> H Rz(θ)|ψ⟩ on qubit 2. Each outcome has probability ½.
          </Takeaway>

          <Trap
            claim="The measurement outcome tells us something about |ψ⟩."
            truth="Both outcomes have probability ½ for every input, so the outcome carries no information about |ψ⟩. That is why the state survives the measurement: it moves to qubit 2 instead."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Measure qubit 1 at θ = 0. Which gate reaches qubit 2?"
          answer={<>Rz(0) is the identity, so qubit 2 holds X<sup>m</sup> H|ψ⟩: a Hadamard, followed by X when the outcome is 1.</>}
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-byproducts') && (
      <Part
        id="part-byproducts"
        index={4}
        eyebrow="Byproducts"
        title="A random X now decides the sign of the next angle"
        lede="The byproduct is not corrected straight away. It is carried forward, and the next measurement angle is chosen to account for it."
      >
        <Split>
        <Prose>
          <p>
            Chain two steps: a line of three qubits, input on qubit 1, measure
            qubit 1 at θ1 and then qubit 2 at θ2. After the first step qubit 2
            holds X<sup>m1</sup> H Rz(θ1)|ψ⟩. The second step applies H Rz(θ2) to that,
            and the X is in the way.
          </p>
          <p>
            Two identities move it. A Pauli X passes through a rotation about z
            by reversing the rotation, and through H by becoming Z:
          </p>
          <MathText value="\begin{gathered} R_z(\theta)\, X \;\simeq\; X\, R_z(-\theta) \\ H X = Z H, \qquad H Z = X H \end{gathered}" display />
          <p>
            Here ≃ means equal up to a global phase. So measuring qubit 2 at
            −θ2 instead of θ2 gives H Rz(−θ2) X = Z H Rz(θ2): the intended gate,
            followed by a Z. The rule is: measure at (−1)<sup>x</sup> θ, where x says
            whether an X byproduct is waiting.
          </p>
          <p>
            Keep the waiting byproduct as X<sup>x</sup> Z<sup>z</sup>, two classical bits. A Z
            passes through Rz unchanged and through H as X. After a measurement
            with outcome m, the bits update as
          </p>
          <MathText value="x' = m \oplus z, \qquad z' = x" display />
          <p>
            where ⊕ is addition mod 2. This record is called the Pauli frame.
            Choosing an angle from earlier outcomes is called adaptive
            measurement, or feed-forward: the classical result of one
            measurement is sent forward to set the next. It forces an order on
            the measurements. The byproduct left at the very end is undone by
            applying Z<sup>z</sup> X<sup>x</sup> to the output, or, if the output is about to be
            measured in Z, by flipping the recorded bit when x = 1.
          </p>
          <p>
            Not every angle needs to wait. For θ = 0°, ±90° and 180°, the basis
            at −θ is the same pair of states as the basis at θ, with the labels
            0 and 1 possibly swapped. Those measurements can be made at once and
            their outcomes relabelled later.
          </p>
        </Prose>

        <Figure
          id="byproduct"
          label="Adapting the second angle"
          caption="A three-qubit wire. Set θ1, θ2 and both outcomes. With the first outcome 1 and adaptation on, qubit 2 is measured at −θ2 and the fidelity after correction is 1.000. Keep the first outcome 1, input |0⟩, θ1 = 0° and θ2 = 90°, and turn adaptation off: the fidelity drops to 0.000, because the wrong rotation sends the output to the opposite pole."
        >
          <MbqcByproduct />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="When the first outcome is 1"
          question="Input |0⟩, θ1 = 0°, θ2 = 90°, and qubit 1 gives m1 = 1. At what angle is qubit 2 measured, and what goes wrong without the flip?"
          steps={[
            { do: 'After qubit 1 the frame is x = 1, z = 0.', why: 'x′ = m ⊕ z = 1, z′ = x = 0.' },
            { do: 'Measure qubit 2 at (−1)¹ × 90° = −90°.', why: 'An X is waiting.' },
            { do: 'The intended output is H Rz(90°) H|0⟩ = H|+i⟩ = |−i⟩, Bloch y = −1.', why: 'Apply the gates in order.' },
            { do: 'Measured at +90° instead, the rotation acts as Rz(−90°), which yields |+i⟩: fidelity 0 with |−i⟩.', why: 'The X reversed the rotation.' },
          ]}
          answer={<p>Adapted, the output is |−i⟩ after correction, fidelity 1.000. Without the flip it is the orthogonal state, fidelity 0.000. Half of the outcome patterns hit this case.</p>}
        />

        <Rail>
          <Takeaway>
            Measure at (−1)<sup>x</sup> θ, where x is the X byproduct waiting. The frame
            updates as x′ = m ⊕ z, z′ = x, and the last byproduct is undone at
            the end.
          </Takeaway>

          <Trap
            claim="Each byproduct must be corrected with a real X gate before the next measurement."
            truth="No gate is needed. The byproduct is tracked as two classical bits, the next angle is adjusted, and one Pauli correction at the end, or a relabelled final bit, finishes the job."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="The frame is x = 1, z = 1 and the next intended angle is 60°. At what angle do you measure, and what is the frame afterwards if the outcome is 0?"
          answer="x = 1, so measure at −60°. Afterwards x′ = m ⊕ z = 0 ⊕ 1 = 1 and z′ = x = 1: the frame is still X Z."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-wire') && (
      <Part
        id="part-wire"
        index={5}
        eyebrow="A wire"
        title="Four measurements apply any one-qubit gate"
        lede="Chain the step along a line of five qubits. With the right angles the output is any rotation of the input, whatever the outcomes were."
      >
        <Split>
        <Prose>
          <p>
            On a linear cluster of n qubits with the input on qubit 1, measure
            qubits 1 to n − 1 in order at θ1, ..., θ(n−1), each adapted to the
            frame. After the final correction, qubit n holds
          </p>
          <MathText value="H R_z(\theta_{n-1}) \cdots H R_z(\theta_2)\, H R_z(\theta_1)\, |\psi\rangle" display />
          <p>
            A rotation about z between two Hadamards is a rotation about x:
            H Rz(β) H = Rx(β), up to a global phase. So a five-qubit wire with
            angles α, β, γ and 0 applies
          </p>
          <MathText value="\begin{gathered} H R_z(0)\, H R_z(\gamma)\, H R_z(\beta)\, H R_z(\alpha) \\ \simeq\; R_z(\gamma)\, R_x(\beta)\, R_z(\alpha) \end{gathered}" display />
          <p>
            Every one-qubit unitary can be written as Rz(γ) Rx(β) Rz(α) for
            some angles, up to a global phase. These are its Euler angles. So
            four measurements on five qubits apply any one-qubit gate.
          </p>
          <p>
            A shorter wire also works if the gate may carry a Hadamard: four
            qubits and three angles give H Rz(γ) Rx(β) Rz(α). Two measurements
            at 0° in a row give H H = I, which just moves the state two places
            along the line.
          </p>
          <p>
            The simulation in the figure does what a machine would. It builds
            the five-qubit cluster with the input on qubit 1, measures in order,
            adapts each angle to the frame, and applies the final Pauli
            correction. It does this for all 2⁴ = 16 outcome patterns, since
            each is equally likely.
          </p>
        </Prose>

        <Figure
          id="wire"
          label="A wire applies a rotation"
          caption="Pick a gate and an input. Each of the 16 rows is one pattern of outcomes, the angles actually used, the byproduct left on qubit 5 and the fidelity of the corrected output with the intended one. With adaptation on every row reads 1.000. Turn it off for the Hadamard on |+⟩: half the rows fall to 0.000 and the average is 0.500."
        >
          <MbqcWire />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A Hadamard by measurement"
          question="H = Rz(90°) Rx(90°) Rz(90°) up to a phase. Run it on |+⟩ with the outcome pattern 0, 1, 0, 0."
          steps={[
            { do: 'Angles α, β, γ, 0 = 90°, 90°, 90°, 0°. The intended output is H|+⟩ = |0⟩.', why: 'The Euler angles of H.' },
            { do: 'Qubit 1 at 90°, outcome 0: frame x = 0, z = 0. Qubit 2 at 90°, outcome 1: x = 1, z = 0.', why: 'x′ = m ⊕ z, z′ = x.' },
            { do: 'Qubit 3 at −90°, because x = 1. Outcome 0: x = 0, z = 1.', why: 'The flipped angle.' },
            { do: 'Qubit 4 at 0°, outcome 0: x = 1, z = 0. Apply X to qubit 5.', why: 'The final byproduct is X.' },
          ]}
          answer={<p>The angles used are 90°, 90°, −90°, 0°, the byproduct is X, and after the correction qubit 5 is |0⟩ with fidelity 1.000. The same holds for all 16 patterns. Without adaptation, 8 of the 16 give fidelity 0.000.</p>}
        />

        <Rail>
          <Takeaway>
            A linear cluster applies H Rz(θ) per measured qubit. Five qubits
            with angles α, β, γ, 0 give Rz(γ) Rx(β) Rz(α), so any one-qubit
            gate, for every outcome pattern.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="A linear cluster of 3 qubits is measured at 0° and 0°. What gate reaches qubit 3?"
          answer="H Rz(0) H Rz(0) = H H = I. The input arrives on qubit 3 unchanged, after the byproduct is corrected: the wire has only moved it."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-two-qubit') && (
      <Part
        id="part-two-qubit"
        index={6}
        eyebrow="Two qubits"
        title="A bond between two wires is a CZ between two logical qubits"
        lede="Single-qubit gates come from wires. The two-qubit gate comes from a bond that joins them, and it is already in the state before any measurement."
      >
        <Split>
        <Prose>
          <p>
            Take two short wires: qubits 1 and 2 on top, 3 and 4 below. Put the
            inputs |ψ1⟩ on qubit 1 and |ψ2⟩ on qubit 3, join 1 to 2 and 3 to 4,
            and add one more bond between the outputs 2 and 4. Measure qubit 1
            at θ and qubit 3 at φ.
          </p>
          <p>
            The bond CZ<sub>24</sub> acts only on qubits 2 and 4, so it commutes with the
            measurements of qubits 1 and 3. It can be applied after them, and
            then each wire has done its one-bit step first:
          </p>
          <MathText value="\begin{gathered} \mathrm{CZ}_{24}\,\big(X^{m_1} H R_z(\theta) \\ \otimes\, X^{m_3} H R_z(\varphi)\big)\,|\psi_1\rangle|\psi_2\rangle \end{gathered}" display />
          <p>
            Pushing the byproducts through the CZ uses CZ (X ⊗ I) = (X ⊗ Z) CZ:
            an X on one side of a bond picks up a Z on the other. So qubit 2
            carries X<sup>m1</sup> Z<sup>m3</sup> and qubit 4 carries Z<sup>m1</sup> X<sup>m3</sup>, and after those
            are undone the outputs hold CZ (H Rz(θ) ⊗ H Rz(φ))|ψ1⟩|ψ2⟩. The
            entangling gate came from the resource state. Every measurement
            was on one qubit.
          </p>
          <p>
            A CNOT is a CZ with a Hadamard on the target before and after, so
            extending the wires around the bond gives a CNOT. Raussendorf,
            Browne and Briegel (2003) gave the standard pattern on a 2D cluster:
            a 15-qubit section of the lattice, a control wire and a target
            wire joined through a short vertical bridge. It is larger than our
            four-qubit example because it keeps the inputs and outputs on
            matching rows of a regular lattice, and its measurements are all in
            the X or Y basis.
          </p>
        </Prose>

        <Figure
          id="bond"
          label="Two wires and one bond"
          caption="Inputs on qubits 1 and 3, outputs on 2 and 4, with a CZ bond between the outputs. Set the inputs, the angles θ and φ and the two outcomes. The readout gives the byproducts on 2 and 4 and the fidelity with CZ (H Rz(θ) ⊗ H Rz(φ))|ψ1⟩|ψ2⟩, 1.000 in every case. With |0⟩ on both and both angles 0°, the concurrence is 1.000: a maximally entangled pair, made by measurements alone."
        >
          <MbqcBond />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="An entangled pair from two measurements"
          question="Both inputs are |0⟩ and both angles are 0°. Qubit 1 gives 1 and qubit 3 gives 0. What do the outputs hold?"
          steps={[
            { do: 'Each wire applies H Rz(0) = H: |0⟩ becomes |+⟩.', why: 'The one-bit step at θ = 0.' },
            { do: 'The bond applies CZ: CZ|+⟩|+⟩, the two-qubit cluster state.', why: 'Part 01.' },
            { do: <>With m1 = 1 and m3 = 0, qubit 2 gets X<sup>m1</sup> Z<sup>m3</sup> = X, qubit 4 gets Z<sup>m1</sup> X<sup>m3</sup> = Z.</>, why: 'X on wire 1 picks up Z on wire 2 through the bond.' },
          ]}
          answer={<p>After applying X to qubit 2 and Z to qubit 4, the outputs hold CZ|+⟩|+⟩ with fidelity 1.000. Its concurrence, a measure of entanglement that is 0 for product states and 1 for Bell states, is 1.000.</p>}
        />

        <Rail>
          <Takeaway>
            A bond between two wires is a CZ between their logical qubits. The
            byproducts pick up Z partners across the bond, and a CNOT needs only
            Hadamards around it.
          </Takeaway>

          <Trap
            claim="An entangling gate in MBQC needs a measurement of two qubits together."
            truth="Every measurement is on one qubit. The entanglement was put into the cluster when it was made, and the measurements decide where it ends up."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Both inputs are |+⟩ and both angles 0°. Is the output pair entangled?"
          answer="No. Each wire applies H, which takes |+⟩ to |0⟩, and CZ|0⟩|0⟩ = |0⟩|0⟩. The concurrence is 0: the gate is entangling, but this input is one it leaves as a product."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-why-mbqc') && (
      <Part
        id="part-why-mbqc"
        index={7}
        eyebrow="Why MBQC"
        title="A grid of qubits and single-qubit measurements is enough for anything"
        lede="Wires give every one-qubit gate and bonds give CZ. A 2D cluster contains both, so it can run any quantum circuit."
      >
        <Split>
        <Prose>
          <p>
            Raussendorf and Briegel showed in 2001 that a 2D cluster state,
            measured one qubit at a time with feed-forward, is universal: it can
            carry out any quantum computation. They called it the one-way
            quantum computer, because the measurements use up the
            entanglement and the cluster cannot be run backwards.
          </p>
          <p>
            Measuring a vertex in the Z basis removes it. The rest is left in
            the graph state of the graph without that vertex, up to a Z on each
            neighbour when the outcome is 1, which joins the Pauli frame. So the
            shape of the computation, a set of wires and bonds, is carved out of
            a uniform grid by Z measurements. The remaining qubits are measured
            at the angles of the program.
          </p>
          <p>
            A measurement pattern is the full program: the graph, the input
            and output vertices, the angle of each measurement, and the rule
            that says which earlier outcomes flip each angle and which
            corrections apply at the end. MBQC and circuits are equivalent: any
            circuit becomes a pattern with a number of qubits proportional to
            its gates, and any pattern can be written back as a circuit of CZs,
            rotations and measurements. The order of measurements is set by the
            feed-forward, not by the layout, and the X, Y and Z measurements
            can all be made in the first round.
          </p>
          <p>
            Some hardware suits this model better than circuits. Photons
            travel and are lost if stored, and two photons barely interact, so a
            deterministic CZ between them is hard. Measuring a photon in a
            chosen basis is easy. Browne and Rudolph (2005) proposed fusion: a
            measurement of two photons, which can fail, that joins small
            clusters into larger ones. Fusion-based quantum computation
            (Bartolucci and coauthors, 2023) builds a fault-tolerant machine
            out of small entangled states and fusions alone; the{' '}
            <LessonLink id="photonic_computing" /> lesson describes the optics.
            A 3D cluster can also carry a{' '}
            <LessonLink id="surface_code" />, which is how such machines
            plan to correct errors.
          </p>
        </Prose>

        <Figure
          id="carve"
          label="Carving a pattern with Z measurements"
          caption="Toggle vertices of a 3 × 3 cluster to measure them in Z. Their bonds fade. After a Z correction on the neighbours of each vertex that gave 1, the rest is exactly the graph state of the remaining graph: fidelity 1.000. Press Carve an L-shaped wire to leave the five-qubit line 1, 4, 7, 8, 9 with 4 bonds."
        >
          <MbqcCarve />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A line from a 2 × 3 grid"
          question="Number the 2 × 3 grid 1 2 3 on the top row and 4 5 6 below. Measure qubit 2 in Z. What graph is left?"
          steps={[
            { do: 'Qubit 2 has neighbours 1, 3 and 5. Its three bonds go with it.', why: 'A Z measurement removes a vertex and its edges.' },
            { do: 'Of the 7 bonds, 4 remain: 1-4, 4-5, 5-6 and 3-6.', why: '7 − 3 = 4.' },
            { do: 'Each outcome has probability ½. For outcome 1, apply Z to 1, 3 and 5, or record it in the frame.', why: 'The rule for a Z measurement.' },
          ]}
          answer={<p>The remaining qubits form the line 1, 4, 5, 6, 3: a five-qubit wire, enough for any one-qubit gate. The simulation finds fidelity 1.000 with that line's cluster state for both outcomes.</p>}
        />

        <Rail>
          <Takeaway>
            A 2D cluster, single-qubit measurements and feed-forward are
            universal. Z measurements carve the pattern; the other angles run
            it.
          </Takeaway>

          <RealWorld title="Photonic machines">
            Photonic companies build machines around this model because a
            photon is easy to measure and hard to make interact. Small entangled
            states come from sources, fusions join them, and the computation is
            a stream of measurements with classical feed-forward.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Why must a measurement-based computer process its classical outcomes quickly?"
          answer="Each non-Pauli angle depends on earlier outcomes through the frame. The next measurement cannot be made until those outcomes are known and the angle set, so slow classical processing stalls the whole computation, and for photons the qubits waiting are flying away."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-recap') && (
      <Part
        id="part-recap"
        index={8}
        eyebrow="The chapter on one page"
        title="What the chapter showed, and what each claim rests on"
        lede="Seven claims, each next to the formula or the figure that supports it."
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
                <tr key={r.key ?? r.claim}>
                  <th scope="row">{r.claim}</th>
                  <td>{r.rests}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <Rail>
          <Takeaway>
            Prepare a cluster with CZs, measure one qubit at a time at chosen
            angles, flip each angle by the X byproduct before it, and correct
            the output at the end. That runs any quantum circuit.
          </Takeaway>

          <SelfCheck
            question="In one sentence: where does the computation happen in MBQC?"
            answer="The entanglement is made before the computation starts, and the computation is the sequence of single-qubit measurement angles, each adapted to the outcomes before it."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The lab below builds a linear cluster, measures it one qubit at a time with seeded outcomes, and lets you switch adaptation off to watch the output go wrong. A related project, the <Link to="/projects/cluster-state-mbqc" className="lesson-link">cluster-state MBQC project</Link>, runs a full computation by measurement alone. Next in the elective is <LessonLink id="dequantization" />, which asks of every claimed speedup what the best classical method can do.</>}
        settled={[
          'Build a graph state and write its stabilizers.',
          <>Derive X<sup>m</sup> H Rz(θ)|ψ⟩ for one measurement.</>,
          'Track the Pauli frame and adapt each angle.',
          'Choose wire angles for any one-qubit gate.',
          'Explain the bond that carries a CZ, and why a 2D cluster is universal.',
        ]}
        deferred={[
          {
            k: 'Flow and gflow',
            v: 'Danos and Kashefi (2006) gave a condition on the graph, called flow, that says when a pattern can be run deterministically and in what order. Its generalisation, gflow, covers more patterns.',
          },
          {
            k: 'Fault tolerance',
            v: <>Raussendorf, Harrington and Goyal showed that a 3D cluster carries a topological code, the measurement-based form of the <LessonLink id="surface_code" />.</>,
          },
          {
            k: 'Blind computing',
            v: 'Broadbent, Fitzsimons and Kashefi (2009) used MBQC so that a client can have a server compute on a cluster without the server learning the angles, and so without learning the program.',
          },
          {
            k: 'Further reading',
            v: 'Raussendorf and Briegel, "A one-way quantum computer", Physical Review Letters 86, 5188 (2001); Briegel et al., "Measurement-based quantum computation", Nature Physics 5, 19 (2009); Nielsen, "Cluster-state quantum computation", Reports on Mathematical Physics 57, 147 (2006).',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

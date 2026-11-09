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
import DecEuler from './figures/DecEuler.jsx'
import DecNative from './figures/DecNative.jsx'
import DecIdentities from './figures/DecIdentities.jsx'
import DecCnotCount from './figures/DecCnotCount.jsx'
import DecToffoli from './figures/DecToffoli.jsx'
import DecCounting from './figures/DecCounting.jsx'
import DecSearch from './figures/DecSearch.jsx'
import './chapters.css'

/**
 * Gate Sets and Decomposition, the last lesson of the Foundations course
 * (QTM 02 in lib/courses.js); Coupling Maps, SWAPs and Heavy Hex picks it up
 * in the compiling course.
 *
 * Layout: each part puts its prose and its first worked example in the left
 * column and the figure with the part's cards in the right rail. Every first
 * worked example uses the figure's opening state (H in Figs. 1 and 2, SWAP in
 * Figs. 3 and 4, n = 10 in Fig. 6), so the rail rides beside the steps.
 *
 * The single gates lesson ended with "every single-qubit gate is a turn of the
 * sphere", and the multi-qubit lesson introduced CNOT and CZ. This chapter
 * asks what a machine that offers only a few gates can build from them.
 *
 * Eight parts on four pages:
 *
 *  - 01 Euler angles: U = e^{iα} Rz(β) Ry(γ) Rz(δ), with the formulas.
 *  - 02 native gate sets: rz, sx, x and ecr or cz; R(θ, φ) and MS; virtual Z.
 *  - 03 CZ, SWAP and controlled-U from CNOTs.
 *  - 04 three CNOTs suffice for any two-qubit gate, and a test for how many.
 *  - 05 the Toffoli from six CNOTs and seven T gates; T count.
 *  - 06 the parameter count: most unitaries need about 4^n gates.
 *  - 07 Clifford plus T, a brute-force search, Solovay-Kitaev, Ross-Selinger.
 *  - 08 the chapter on one page.
 *
 * Every number comes from lib/quantum/decompose.js; the chapter test pins the
 * worked examples against it.
 */

const FIGURES = ['euler', 'native', 'identities', 'cnot-count', 'toffoli', 'counting', 'search']

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="single_gates" /> and <LessonLink id="multi_qubit_system" />: rotations of the Bloch sphere, H, S, T, CNOT and CZ.</> },
  { k: 'Figures', v: '7, each computed by multiplying the matrices it shows' },
  { k: 'Practice', v: 'Ten worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'Every one-qubit unitary is a global phase times Rz(β) Ry(γ) Rz(δ).', rests: 'γ = 2 atan2(|U10|, |U00|); β ± δ from the phases of the bottom row once the determinant is 1 (Fig. 1).' },
  { claim: 'A global phase changes nothing you can measure.', rests: 'It multiplies every amplitude by the same number, so every probability is the same.' },
  { claim: 'On IBM hardware any one-qubit gate is rz sx rz sx rz, and H is rz(π/2) sx rz(π/2) up to a global phase.', rests: 'sx is Rz(−π/2) Ry(π/2) Rz(π/2) up to phase; an rz is a change of the phase of later pulses and takes no time (Fig. 2).' },
  { claim: 'CZ takes one CNOT, SWAP three, and controlled-U at most two.', rests: 'CZ = (I ⊗ H) CNOT (I ⊗ H); the ABC construction of Nielsen and Chuang (Fig. 3).' },
  { claim: 'Every two-qubit gate takes at most three CNOTs, and SWAP needs all three.', rests: 'The KAK decomposition; Vidal and Dawson, Vatan and Williams, and Shende, Markov and Bullock (all 2004). The trace of γ(U) sorts gates into 0, 1, 2 or 3 (Fig. 4).' },
  { claim: 'The Toffoli takes six CNOTs and seven T or T† gates.', rests: 'Nielsen and Chuang Fig. 4.9, multiplied out exactly (Fig. 5). Six CNOTs is the minimum (Shende and Markov), and so is seven T gates without helper qubits (Gosset and co-authors).' },
  { claim: 'Almost every n-qubit unitary needs on the order of 4ⁿ gates.', rests: 'It has 4ⁿ − 1 parameters and each gate fixes at most 15 (Fig. 6).' },
  { claim: 'Clifford plus T approximates any gate; an Rz to error ε costs about 3 log₂(1/ε) T gates.', rests: 'Solovay-Kitaev, length growing like a power (about 3.97) of log(1/ε); Ross and Selinger (2016), linear in log(1/ε). Brute force over H and T words improves only slowly (Fig. 7).' },
]

export default function GateDecompositionChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('gate_decomposition', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="gate_decomposition"
        title="Gate Sets and Decomposition"
        lede="A circuit on paper may use any gate. A real machine offers a few native gates and nothing else. This chapter shows how every gate is built from a small set: exactly for one and two qubits, and approximately once the set is finite."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Find the Euler angles of any one-qubit gate, and say why the global phase does not matter.</li>
            <li>Write a one-qubit gate in IBM's rz, sx form and explain why an rz is free.</li>
            <li>Build CZ, SWAP and controlled gates from CNOTs, and check each by multiplying matrices.</li>
            <li>Say how many CNOTs a two-qubit gate needs, and why three always suffice.</li>
            <li>Count the CNOTs and T gates of a Toffoli, and say why the T count matters.</li>
            <li>Explain why most unitaries are expensive and how a finite gate set approximates a rotation.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-euler') && (
      <Part
        id="part-euler"
        index={1}
        eyebrow="Euler angles"
        title="Any one-qubit gate is three rotations"
        lede="How few turns does it take to make any one-qubit gate? Three: a turn about z, a turn about y, and a turn about z again. Four numbers name the gate: three angles and a phase."
      >
        <Split>
        <div>
        <Prose>
          <p>
            The <LessonLink id="single_gates" /> lesson ended with one claim:
            every one-qubit gate is a turn of the Bloch sphere. A gate is a
            unitary matrix U, which means U†U = I, so it keeps lengths and
            probabilities. This part makes the claim exact, and it is where
            every compiler starts: Part 02 turns these angles straight into a
            machine's pulses.
          </p>
          <p>
            Write Rz(θ) for a turn by the angle θ about the z axis and Ry(θ) for
            a turn by θ about the y axis:
          </p>
          <MathText value="\begin{gathered} R_z(\theta) = \begin{pmatrix} e^{-i\theta/2} & 0 \\ 0 & e^{i\theta/2} \end{pmatrix} \\[6pt] R_y(\theta) = \begin{pmatrix} \cos\frac{\theta}{2} & -\sin\frac{\theta}{2} \\ \sin\frac{\theta}{2} & \cos\frac{\theta}{2} \end{pmatrix} \end{gathered}" display />
          <p>
            The ZYZ decomposition says that every 2×2 unitary can be written as
          </p>
          <MathText value="U \;=\; e^{i\alpha}\, R_z(\beta)\, R_y(\gamma)\, R_z(\delta)" display />
          <p>
            for four real numbers α, β, γ and δ. Read the product from the
            right: first a turn by δ about z, then by γ about y, then by β about
            z. The three angles are called Euler angles.
          </p>
          <p>
            The number e<sup>iα</sup> is a global phase. It multiplies every amplitude
            of every output state by the same complex number of size 1. A
            probability is the squared size of an amplitude, so no probability
            changes, now or after any later gate. Two gates that differ only by
            a global phase are the same physical operation.
          </p>
          <p>
            To find the angles from a matrix, use the size and then the phase
            of its entries:
          </p>
          <MathText value="\begin{gathered} \gamma = 2\,\mathrm{atan2}\big(|U_{10}|, |U_{00}|\big) \\ \alpha_0 = \tfrac12 \arg \det U \end{gathered}" display />
          <p>
            Divide U by e<sup>iα₀</sup> so that its determinant is 1, and call the
            result V. Then the phases of its bottom row give the other two:
            β + δ = 2 arg V₁₁ and β − δ = 2 arg V₁₀.
          </p>
          <p>
            Fig. 1 opens on H. Its readout shows α = 90.0°, β = 0.0°, γ = 90.0°
            and δ = 180.0°, the four numbers the worked example below finds by
            hand. Before you press T, predict γ: T only changes the phase of
            |1⟩, so does it tilt the state at all? Press T and check that γ
            reads 0.0°. Then press (3, 4, 5) gate for the usual case, an angle
            that is not round: γ = 106.3°.
          </p>
        </Prose>

        <Worked
          title="The Euler angles of H"
          question="Find α, β, γ and δ for H = (1/√2)[[1, 1], [1, −1]]."
          steps={[
            { do: 'γ = 2 atan2(1/√2, 1/√2) = 2 × 45° = 90°.', why: 'Both entries of the first column have size 1/√2.' },
            { do: 'det H = −1, so α₀ = ½ arg(−1) = 90°, and V = −iH.', why: 'For a 2×2 matrix, det(H/i) = det H / i² = 1.' },
            { do: 'V₁₁ = i/√2, so β + δ = 2 × 90° = 180°. V₁₀ = −i/√2, so β − δ = 2 × (−90°) = −180°.', why: 'The phases of the bottom row.' },
            { do: 'β = 0 and δ = 180°.', why: 'Add and subtract the two equations.' },
          ]}
          answer={<p>H = e<sup>iπ/2</sup> Ry(π/2) Rz(π): a half turn about z, then a quarter turn about y, with the phase i in front. The phase is 90° and changes nothing you can measure.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="euler"
            label="Three rotations of the Bloch sphere"
            caption="Pick a gate. The readout gives the four numbers read off its matrix. The sphere shows the Bloch vector of |+⟩ (open dot) turned first by δ about z, then by γ about y, then by β about z. The filled dot is where the gate sends |+⟩. For H the path goes to the far side of the equator and then up to |0⟩, so H|+⟩ = |0⟩."
          >
            <DecEuler />
          </Figure>

          <Takeaway>
            Every one-qubit gate is e<sup>iα</sup> Rz(β) Ry(γ) Rz(δ). γ comes from the
            sizes of the first column, β and δ from the phases of the bottom
            row, and the global phase α can be dropped.
          </Takeaway>

          <Trap
            claim="The Euler angles of a gate are always unique."
            truth="When γ is 0 only the sum β + δ is fixed (T is a turn about z, so any split of 45° between β and δ works), and when γ is 180° only the difference is. Angles are also only fixed up to full turns, with the phase adjusting to match."
          />
        </Rail>
        </Split>

        <Worked
          title="A gate with no special symmetry"
          question="Find the Euler angles of U = (1/5)[[3, −4], [4i, 3i]]."
          steps={[
            { do: 'γ = 2 atan2(4/5, 3/5) = 2 × 53.13° = 106.26°.', why: 'The sizes of the first column are 3/5 and 4/5.' },
            { do: 'det U = (9i + 16i)/25 = i, so α₀ = 45°.', why: 'arg i = 90°.' },
            { do: <>V = e<sup>−iπ/4</sup> U. V₁₁ = e<sup>−iπ/4</sup> × 0.6i has phase 90° − 45° = 45°, and V₁₀ = e<sup>−iπ/4</sup> × 0.8i also has phase 45°.</>, why: 'Dividing by the phase factor of α₀ = 45° subtracts 45° from every phase.' },
            { do: 'β + δ = 90° and β − δ = 90°, so β = 90° and δ = 0.', why: 'Twice each phase.' },
          ]}
          answer={<p>U = e<sup>iπ/4</sup> Rz(π/2) Ry(106.26°). The angle γ is not a round number, which is the usual case: a gate chosen at random has three angles that are not round.</p>}
        />

        <SelfCheck
          question={<>What are the Euler angles of T = diag(1, e<sup>iπ/4</sup>)?</>}
          answer={<>γ = 0, because the bottom-left entry is 0. T = e<sup>iπ/8</sup> Rz(π/4), so with δ = 0 the angles are β = 45° and α = 22.5°. T is a turn of 45° about z with a phase in front.</>}
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-native') && (
      <Part
        id="part-native"
        index={2}
        eyebrow="Native gates"
        title="What a machine actually offers"
        lede="What can a real processor actually do? It calibrates a few gates very carefully and builds everything else from them. The set it calibrates is its native gate set."
      >
        <Split>
        <div>
        <Prose>
          <p>
            A native gate is one the hardware performs directly, with a pulse
            shape that has been tuned and measured. Every other gate in a
            circuit must be rewritten in native gates before it runs.
          </p>
          <p>
            IBM's superconducting processors use rz(θ), sx and x on one qubit,
            where sx is the square root of X:
          </p>
          <MathText value="\mathrm{sx} = \tfrac12 \begin{pmatrix} 1+i & 1-i \\ 1-i & 1+i \end{pmatrix}, \qquad \mathrm{sx}^2 = X" display />
          <p>
            For two qubits they add one entangling gate. As of 2025 that was the
            echoed cross resonance gate ecr on the Eagle processors and cz on
            the Heron processors. These lists change as the hardware changes,
            so a compiler reads the native set from the device instead of
            assuming it. Trapped ion machines use a different set: a pulse
            R(θ, φ) that turns the qubit by θ about an axis in the x-y plane at
            angle φ, and the Mølmer-Sørensen gate MS, which is exp(−iπ/4 X⊗X).
          </p>
          <p>
            The rz gate is special. A pulse drives a turn about an axis in the
            x-y plane, and the angle φ of that axis is set by the phase of the
            microwave or laser. Turning every later pulse's axis by −θ has the
            same effect as a turn Rz(θ) on the qubit, because a last turn about
            z does not change a measurement in the z basis. So the control software
            just adds θ to a phase counter and plays no pulse. This is called a
            virtual Z gate. It takes no time and adds no error.
          </p>
          <p>
            Since sx is Rz(−π/2) Ry(π/2) Rz(π/2) up to a phase, part 01 turns
            into a recipe for any one-qubit gate in this set:
          </p>
          <MathText value="U \;\propto\; R_z(\beta + \pi)\; \mathrm{sx}\; R_z(\gamma + \pi)\; \mathrm{sx}\; R_z(\delta)" display />
          <p>
            where ∝ means equal up to a global phase. That is two pulses and
            three free rz gates for any gate at all. When γ is 90° one sx is
            enough, and when γ is 0 no pulse is needed. So the pulse cost of a
            one-qubit gate is set by its γ alone.
          </p>
          <p>
            Fig. 2 opens on H for IBM: one sx box between two thin rz lines,
            Pulses: 1, and Global phase: 45.0°, the e<sup>iπ/4</sup> the worked
            example below finds. Part 01 gave T a γ of 0, so predict its pulse
            count before you press T, then check: Pulses: 0. Press (3, 4, 5)
            gate and watch a second sx box appear. Then switch to Trapped ion
            and notice that every gate needs at most one R(θ, φ) box.
          </p>
        </Prose>

        <Worked
          title="H in IBM's gates"
          question={<>Show that H = e<sup>iπ/4</sup> rz(π/2) sx rz(π/2), and find the pulse count.</>}
          steps={[
            { do: 'H has γ = 90°, so one sx is enough: H ∝ Rz(β + 90°) sx Rz(δ − 90°).', why: 'sx ∝ Rz(−π/2) Ry(π/2) Rz(π/2), so the outer turns shift by 90°.' },
            { do: 'With β = 0 and δ = 180° from part 01, the outer angles are both 90°.', why: '0 + 90° and 180° − 90°.' },
            { do: <>Multiply rz(π/2) sx rz(π/2) out: it equals e<sup>−iπ/4</sup> H.</>, why: 'Multiply the three 2×2 matrices and compare any nonzero entry with the same entry of H.' },
          ]}
          answer={<p>H = e<sup>iπ/4</sup> rz(π/2) sx rz(π/2). It costs one sx pulse; the two rz gates are free. The phase e<sup>iπ/4</sup> is global and is dropped.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="native"
            label="One gate in two native sets"
            caption="Pick a machine and a gate. Boxes are pulses and take time. Thin lines are virtual rz gates and take none. On IBM, H is rz(90°) sx rz(90°): one pulse. On a trapped ion every gate is at most one pulse R(θ, φ) and one virtual rz. S and T need no pulse anywhere. The check multiplies the sequence back out and finds the gate times a global phase."
          >
            <DecNative />
          </Figure>

          <Takeaway>
            IBM (as of 2025): rz, sx, x and ecr or cz. Trapped ions: R(θ, φ)
            and MS. Any
            one-qubit gate is rz sx rz sx rz, and every rz is a virtual Z: a
            change of phase for later pulses, with no time and no error.
          </Takeaway>

          <RealWorld title="Virtual Z on real devices">
            McKay and co-authors described the virtual Z gate for
            superconducting qubits in 2017. Device calibration data lists an
            error for sx and x but none for rz, because there is no rz pulse to
            measure.
          </RealWorld>
        </Rail>
        </Split>

        <Worked
          title="The asymmetric gate on IBM"
          question="Write U = (1/5)[[3, −4], [4i, 3i]] from part 01 in the five-gate rz sx form."
          steps={[
            { do: 'Its Euler angles are β = 90°, γ = 106.26°, δ = 0.', why: 'Part 01.' },
            { do: 'The first rz is δ = 0. The middle one is γ + 180° = 286.26°, which is −73.74°. The last is β + 180° = 270°, which is −90°.', why: 'Angles are reduced to the range −180° to 180°.' },
          ]}
          answer={<p>U ∝ rz(0) sx rz(−73.74°) sx rz(−90°), applied left to right. Two pulses; γ is neither 0 nor 90°, so no shorter IBM sequence exists.</p>}
        />

        <SelfCheck
          question="How many pulses does a T gate cost on an IBM device?"
          answer={<>None. T = e<sup>iπ/8</sup> Rz(π/4), so it is rz(π/4) up to a global phase, which the control software performs by shifting the phase of later pulses.</>}
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-cnot-count') && (
      <Part
        id="part-cnot-count"
        index={3}
        eyebrow="Counting CNOTs"
        title="CZ, SWAP and controlled gates from CNOTs"
        lede="How many CNOTs does a two-qubit gate cost? A two-qubit gate adds far more error than a one-qubit gate, so a decomposition is judged by how many it uses, and the CNOT is the usual unit."
      >
        <Split>
        <div>
        <Prose>
          <p>
            The <LessonLink id="multi_qubit_system" /> lesson introduced CNOT and
            CZ and noted that some hardware offers only one of them. Each can be
            made from the other. H turns X into Z, because HXH = Z, so
          </p>
          <MathText value="\mathrm{CZ} \;=\; (I \otimes H)\;\mathrm{CNOT}\;(I \otimes H)" display />
          <p>
            with the control on the first qubit. One CNOT and two H.
          </p>
          <p>
            SWAP exchanges two qubits. It takes three CNOTs, the middle one
            pointing the other way:
          </p>
          <MathText value="\mathrm{SWAP} \;=\; \mathrm{CNOT}_{01}\;\mathrm{CNOT}_{10}\;\mathrm{CNOT}_{01}" display />
          <p>
            Any controlled-U, which applies U to the second qubit only when the
            first is |1⟩, takes two CNOTs. Nielsen and Chuang (Corollary 4.2)
            write U = e<sup>iα</sup> A X B X C with ABC = I, using the Euler angles of
            part 01:
          </p>
          <MathText value="\begin{gathered} A = R_z(\beta)\, R_y(\tfrac{\gamma}{2}) \\ B = R_y(-\tfrac{\gamma}{2})\, R_z(-\tfrac{\delta + \beta}{2}) \\ C = R_z(\tfrac{\delta - \beta}{2}) \end{gathered}" display />
          <p>
            Apply C, then CNOT, then B, then CNOT, then A to the target. When the
            control is |0⟩ the target sees ABC = I. When it is |1⟩ each CNOT
            applies X, and the target sees A X B X C = e<sup>−iα</sup> U. A phase gate
            P(α) = diag(1, e<sup>iα</sup>) on the control restores the missing phase.
          </p>
          <p>
            Fig. 3 opens on CZ: CNOTs 1, One-qubit gates 2, Matches CZ: yes.
            Before you press SWAP, predict how many CNOTs it takes and whether
            it needs any one-qubit gates at all. Press it and check: 3 CNOTs,
            0 one-qubit gates. The worked example below follows a basis state
            through those three. Then press Controlled-S (ABC) for 2 CNOTs and
            4 one-qubit gates, and Controlled-H for a controlled gate that needs
            only 1. SWAP's three CNOTs are the price of every move a router
            makes in <LessonLink id="transpilation_and_routing" />.
          </p>
        </Prose>

        <Worked
          title="Why three CNOTs swap"
          question="Follow the basis state |a, b⟩ through CNOT₀₁, CNOT₁₀, CNOT₀₁."
          steps={[
            { do: 'CNOT₀₁: |a, b⟩ → |a, a ⊕ b⟩.', why: 'The second bit flips when the first is 1; ⊕ is addition mod 2.' },
            { do: 'CNOT₁₀: |a, a ⊕ b⟩ → |a ⊕ a ⊕ b, a ⊕ b⟩ = |b, a ⊕ b⟩.', why: 'Now the first bit flips, and a ⊕ a = 0.' },
            { do: 'CNOT₀₁: |b, a ⊕ b⟩ → |b, a ⊕ b ⊕ b⟩ = |b, a⟩.', why: 'b ⊕ b = 0.' },
          ]}
          answer={<p>Every basis state |a, b⟩ ends as |b, a⟩, and a gate is fixed by what it does to the basis states. So the three CNOTs are SWAP exactly, with no phase.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="identities"
            label="Two-qubit gates from CNOTs"
            caption="Pick a construction. CNOTs are drawn in the accent colour. Each circuit is multiplied out and compared with the gate it builds. CZ uses one CNOT and SWAP three. Controlled-S uses two, by the ABC construction. Controlled-H needs only one, because H = A X A† for A = Ry(π/4) H."
          >
            <DecIdentities />
          </Figure>

          <Takeaway>
            CZ = (I ⊗ H) CNOT (I ⊗ H). SWAP is three CNOTs. Any controlled-U is
            two CNOTs plus one-qubit gates, and some, like controlled-H, need
            only one.
          </Takeaway>

          <Trap
            claim="A global phase never matters, so the ABC construction can skip P(α)."
            truth="The phase of U is global only for U alone. In controlled-U it multiplies the |1⟩ branch and not the |0⟩ branch, so it becomes a relative phase that changes interference. P(α) on the control puts it back."
          />
        </Rail>
        </Split>

        <Worked
          title="Controlled-S by ABC"
          question="Build controlled-S with the ABC construction."
          steps={[
            { do: <>S = e<sup>iπ/4</sup> Rz(π/2), so α = 45°, β = 90°, γ = 0, δ = 0.</>, why: 'S is a quarter turn about z.' },
            { do: 'A = Rz(π/2), B = Rz(−π/4), C = Rz(−π/4). ABC = Rz(0) = I.', why: 'Put the angles into the three formulas.' },
            { do: <>X Rz(θ) X = Rz(−θ), so A X B X C = Rz(π/2) Rz(π/4) Rz(−π/4) = Rz(π/2) = e<sup>−iπ/4</sup> S.</>, why: 'X reverses a turn about z.' },
            { do: <>P(π/4) on the control is a T gate, and supplies the factor e<sup>iπ/4</sup>.</>, why: 'P(α) with α = 45°.' },
          ]}
          answer={<p>Controlled-S is Rz(−π/4) on the target, CNOT, Rz(−π/4), CNOT, Rz(π/2), and T on the control: two CNOTs. Multiplied out, it equals controlled-S exactly.</p>}
        />

        <SelfCheck
          question="How do you make a CNOT with the control on the second qubit from one with the control on the first?"
          answer="Put H on both qubits before and after: (H ⊗ H) CNOT₀₁ (H ⊗ H) = CNOT₁₀. In the X basis the roles of control and target swap. It costs four free-standing H gates and no extra CNOT."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-kak') && (
      <Part
        id="part-kak"
        index={4}
        eyebrow="Three CNOTs suffice"
        title="No two-qubit gate needs more than three CNOTs"
        lede="Is there a two-qubit gate that needs more than three CNOTs? No. A two-qubit gate has 15 parameters. Strip away the one-qubit gates on either side and three are left, and three CNOTs are always enough to make them."
      >
        <Split>
        <div>
        <Prose>
          <p>
            Every two-qubit unitary U can be written as one-qubit gates, then a
            core, then one-qubit gates again:
          </p>
          <MathText value="\begin{aligned} U \;=\; &(A_1 \otimes B_1) \\ &\cdot\, e^{\,i(a\,X\otimes X + b\,Y\otimes Y + c\,Z\otimes Z)} \\ &\cdot\, (A_2 \otimes B_2) \end{aligned}" display />
          <p>
            This is the KAK, or Cartan, decomposition (Khaneja and Glaser 2001;
            Kraus and Cirac 2001). The four one-qubit gates hold 12 of the 15
            parameters, and the core holds the other three: a, b and c. All the
            entangling power of the gate is in the core.
          </p>
          <p>
            Three groups showed in 2004, working separately, that three CNOTs
            and one-qubit gates make any such core, and so any two-qubit gate:
            Vidal and Dawson, Vatan and Williams, and Shende, Markov and
            Bullock. Three is also the most any gate needs, because some gates,
            SWAP among them, cannot be made with two. Many gates need fewer.
          </p>
          <p>
            Shende, Markov and Bullock also gave a test that tells how many.
            Scale U so that its determinant is 1, and form
          </p>
          <MathText value="\gamma(U) \;=\; U\,(Y \otimes Y)\,U^{T}\,(Y \otimes Y)" display />
          <p>
            One-qubit gates after U leave the eigenvalues of γ(U) unchanged, and
            gates before U cancel out of it altogether, so γ(U) depends only on
            the core. The test reads:
          </p>
          <ul>
            <li>0 CNOTs if γ(U) = ±I;</li>
            <li>1 CNOT if Tr γ(U) = 0 and γ(U)² = −I;</li>
            <li>2 CNOTs if Tr γ(U) is a real number;</li>
            <li>3 CNOTs otherwise.</li>
          </ul>
          <p>
            Fig. 4 runs this test on nine gates. It opens on CNOT, whose trace
            reads 0.00 + 0.00i with CNOTs needed: 1. Press H ⊗ T: it lands at
            −4.00 and needs none, because it is two one-qubit gates side by
            side. Before you press SWAP, decide whether its dot will fall on the
            real axis. Then check: 0.00 + 4.00i, CNOTs needed: 3, the case the
            worked example below works out. iSWAP is the one to watch: it sits
            at 0 like CNOT and still needs two.
          </p>
        </Prose>

        <Worked
          title="SWAP needs three"
          question="Apply the test to SWAP."
          steps={[
            { do: <>det SWAP = −1. Multiply SWAP by a number c with c⁴ = −1, such as c = e<sup>±iπ/4</sup>, to make it 1.</>, why: 'SWAP exchanges two basis states, an odd permutation. Scaling a 4×4 matrix by c scales its determinant by c⁴.' },
            { do: 'SWAP is its own transpose and commutes with Y ⊗ Y, so SWAP (Y⊗Y) SWAP (Y⊗Y) = (Y⊗Y)² = I.', why: 'Swapping the qubits of Y ⊗ Y leaves it unchanged.' },
            { do: 'γ picks up the scale factor twice, so γ(SWAP) = c² I = ±i I, and Tr γ = ±4i.', why: 'c² = ±i for every c with c⁴ = −1.' },
            { do: '±4i is not real, so SWAP needs three CNOTs.', why: 'The last line of the test.' },
          ]}
          answer={<p>SWAP needs exactly three CNOTs, and part 03 built it with three. Which fourth root you pick changes the sign of the trace, never whether it is real.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="cnot-count"
            label="How many CNOTs, from one trace"
            caption="Pick a two-qubit gate. The dot is Tr γ(U) in the complex plane. On the real axis the gate needs two CNOTs or fewer; off it, three. CNOT, CZ, ECR, MS and controlled-H all sit at 0 and need one. iSWAP also sits at 0, but γ² is not −I, so it needs two. SWAP and √SWAP sit off the axis and need three."
          >
            <DecCnotCount />
          </Figure>

          <Takeaway>
            Any two-qubit gate is one-qubit gates around a three-parameter core,
            and three CNOTs always suffice. CNOT, CZ, ECR and MS need one,
            iSWAP two, SWAP three.
          </Takeaway>

          <Trap
            claim="SWAP is cheap, because it only moves qubits around."
            truth="SWAP is one of the most expensive two-qubit gates: three CNOTs, the maximum. That is why moving qubits on a chip is costly, which Coupling Maps, SWAPs and Heavy Hex takes up."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="ECR was IBM's native two-qubit gate on Eagle processors as of 2025. How many ECRs does a CNOT cost, and how many does SWAP cost?"
          answer="ECR passes the one-CNOT test, so ECR and CNOT are the same up to one-qubit gates: one ECR per CNOT, and three ECRs for SWAP. The same holds for CZ on Heron and MS on trapped ions."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-toffoli') && (
      <Part
        id="part-toffoli"
        index={5}
        eyebrow="The Toffoli"
        title="Six CNOTs and seven T gates"
        lede="What does a three-qubit gate cost on a machine that only has one- and two-qubit gates? The Toffoli flips a target qubit when two controls are both 1. It is the workhorse of reversible arithmetic, and most machines have no native version."
      >
        <Split>
        <div>
        <Prose>
          <p>
            The Toffoli acts on three qubits: |a, b, c⟩ → |a, b, c ⊕ ab⟩. It is
            an 8×8 matrix that swaps the last two basis states, |110⟩ and |111⟩,
            and leaves the rest alone.
          </p>
          <p>
            Nielsen and Chuang (Fig. 4.9) give a circuit of fifteen gates: two
            H, six CNOTs and seven gates that are each T or T†. Fig. 5
            multiplies the fifteen matrices and gets the Toffoli exactly, with
            no global phase. Six is the fewest CNOTs possible (Shende and Markov
            2009).
          </p>
          <p>
            Why count T separately? On a fault-tolerant machine, described in
            the <LessonLink id="fault_tolerant_quantum_computing" /> lesson, the
            Clifford gates (H, S, CNOT and their products) are cheap to protect.
            T is not a Clifford gate. Each T needs a magic state, prepared by a
            costly distillation process. So on such a machine the T count, the
            number of T and T† gates, sets the cost of a circuit, and CNOTs are
            far cheaper.
          </p>
          <p>
            T† counts as one T: T† = S† T, and S† is a Clifford gate.
          </p>
          <p>
            Fig. 5 opens with the T and T† gates picked out: T and T†: 7, Total
            gates: 15, Equals the Toffoli: yes, exactly. Before you look at
            where they sit, guess which of the three wires carries the most of
            them. Then look: the target, the bottom wire, carries four of the
            seven. Press CNOT to count the six, and H for the two that bracket
            the target. The worked example below scales these counts to a
            whole adder.
          </p>
        </Prose>

        <Worked
          title="The cost of an adder"
          question="A reversible adder uses 100 Toffolis. What does it cost after decomposition, in CNOTs and in T gates?"
          steps={[
            { do: '100 × 6 = 600 CNOTs.', why: 'Six per Toffoli.' },
            { do: '100 × 7 = 700 T or T† gates.', why: 'Seven per Toffoli.' },
            { do: 'On today\'s hardware the 600 CNOTs dominate the error. On a fault-tolerant machine the 700 T gates dominate the cost.', why: 'Each machine has its own expensive gate.' },
          ]}
          answer={<p>600 CNOTs and a T count of 700. Compilers for fault-tolerant machines spend their effort on the second number.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="toffoli"
            label="The Toffoli, gate by gate"
            caption="Pick a kind of gate to pick it out. The circuit has fifteen gates: six CNOTs, seven T or T† and two H. Multiplying the fifteen matrices gives the Toffoli exactly."
          >
            <DecToffoli />
          </Figure>

          <Takeaway>
            The Toffoli is six CNOTs, seven T or T† gates and two H. On a
            fault-tolerant machine the T count is the cost that matters.
          </Takeaway>

          <RealWorld title="Fewer T gates with help">
            Seven is the fewest T gates for a Toffoli on three qubits alone
            (Gosset and co-authors, 2013). With a helper qubit, called an
            ancilla, and a measurement, Jones (2013) needs only four. That is
            one reason fault-tolerant compilers use ancillas freely.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="What does the Toffoli do to |110⟩ and to |100⟩?"
          answer="|110⟩ → |111⟩, because both controls are 1, so the target flips. |100⟩ → |100⟩, because the second control is 0."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-counting') && (
      <Part
        id="part-counting"
        index={6}
        eyebrow="Counting gates"
        title="Most unitaries need exponentially many gates"
        lede="Can every unitary be built cheaply? Count the numbers needed to describe an n-qubit unitary, and the numbers each gate can supply. The ratio is a lower bound on the gate count."
      >
        <Split>
        <div>
        <Prose>
          <p>
            An n-qubit unitary is a 2ⁿ × 2ⁿ complex matrix with U†U = I. Such a
            matrix has 4ⁿ real parameters, and dropping the global phase leaves
          </p>
          <MathText value="4^n - 1" display />
          <p>
            For one qubit that is 3, the three Euler angles. For two it is 15,
            as in part 04. For ten it is 1,048,575.
          </p>
          <p>
            A circuit of g gates, each acting on at most two qubits, has at most
            15 free parameters per gate, so at most 15g in all. A circuit with
            fewer parameters than the target cannot reach every target: the
            unitaries it can make form a thinner set, like a curve inside a
            surface. So almost every n-qubit unitary needs at least
            (4ⁿ − 1)/15 two-qubit gates.
          </p>
          <p>
            Counting more carefully, each CNOT and the one-qubit gates after it
            add at most four new parameters. Shende, Markov and Bullock (2004)
            turned this into a bound on CNOTs:
          </p>
          <MathText value="\#\mathrm{CNOT} \;\ge\; \left\lceil \tfrac{1}{4}\left(4^n - 3n - 1\right) \right\rceil" display />
          <p>
            For two qubits this gives 3, matching part 04.
          </p>
          <p>
            The circuits used by algorithms are not typical unitaries. The
            quantum Fourier transform of the <LessonLink id="qft" /> lesson uses
            n(n − 1)/2 controlled-phase gates, plus SWAPs at the end that can be
            replaced by relabelling the qubits. A useful algorithm is a unitary with
            structure, and the structure is what makes it cheap.
          </p>
          <p>
            Fig. 6 opens at n = 3: Parameters 63, at least 14 CNOTs, and 3
            controlled phases for the QFT, the numbers of this part's self
            check. Before you drag n up, predict how fast the gap between the
            CNOT curve and the QFT curve opens. Drag to n = 10 and read
            1,048,575 parameters, at least 262,137 CNOTs and 45 controlled
            phases, the worked example below. At n = 12 the CNOT bound passes
            four million while the QFT needs 66.
          </p>
        </Prose>

        <Worked
          title="Ten qubits"
          question="How many two-qubit gates does almost every 10-qubit unitary need, and how many CNOTs?"
          steps={[
            { do: '4¹⁰ − 1 = 1,048,575 parameters.', why: '4¹⁰ = 1,048,576.' },
            { do: '1,048,575 / 15 = 69,905 two-qubit gates at least.', why: 'Each fixes at most 15 parameters.' },
            { do: '(1,048,576 − 30 − 1)/4 = 262,136.25, rounded up to 262,137 CNOTs.', why: 'The bound of Shende, Markov and Bullock.' },
          ]}
          answer={<p>At least 69,905 two-qubit gates, and at least 262,137 CNOTs. The QFT on 10 qubits needs 45 controlled-phase gates, which is 90 CNOTs at two each.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="counting"
            label="Parameters against gates"
            caption="Drag the number of qubits n. The vertical scale is logarithmic. The parameters 4ⁿ − 1 and the CNOTs that almost every unitary needs both grow by a factor of 4 per qubit. The controlled-phase gates of the QFT grow like n²/2. At 10 qubits the gap is 262,137 CNOTs against 45 controlled-phase gates."
          >
            <DecCounting />
          </Figure>

          <Takeaway>
            An n-qubit unitary has 4ⁿ − 1 parameters, so almost every one needs
            on the order of 4ⁿ gates. Algorithms are useful because their
            unitaries are rare exceptions.
          </Takeaway>

          <Trap
            claim="Since most unitaries need exponentially many gates, quantum computers cannot be efficient."
            truth="The count is about a unitary picked at random. An algorithm is not random: Grover, the QFT and phase estimation each use a number of gates polynomial in n. The bound says only that efficiency must come from structure."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="How many real parameters does a three-qubit unitary have, up to global phase, and how many CNOTs does almost every one need?"
          answer="4³ − 1 = 63 parameters. The CNOT bound is (64 − 9 − 1)/4 = 13.5, rounded up to 14."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-solovay') && (
      <Part
        id="part-solovay"
        index={7}
        eyebrow="Clifford plus T"
        title="A finite gate set approximates every gate"
        lede="What happens when the machine's gate set is finite? A fault-tolerant machine cannot offer rz(θ) for every θ. It offers a finite set, and rotations have to be approximated."
      >
        <Split>
        <div>
        <Prose>
          <p>
            The Clifford gates are the products of H, S and CNOT. On one qubit
            there are only 24 of them, up to phase. They send every Pauli
            operator to a Pauli operator, which is why error correction can
            track them cheaply, and also why they alone are not universal.
          </p>
          <p>
            Add T and the set becomes universal: products of H, S, CNOT and T
            come as close as you like to any unitary. But they reach any one
            gate only approximately. The finite products can be listed one by
            one, and the rotations Rz(θ) cannot, so most rotations are never
            hit exactly.
          </p>
          <p>
            The quality of an approximation W of a gate U is the distance
            ε = min over φ of ‖U − e<sup>iφ</sup> W‖, the largest change W makes to any
            state compared with U, ignoring global phase. For one qubit it is
            √(2 − |Tr U†W|).
          </p>
          <p>
            The simplest way to approximate is to try every word of H and T up
            to some length. Fig. 7 does exactly that, and the result is poor:
            the number of words grows exponentially with length, and the error
            falls slowly and in rare steps.
          </p>
          <p>
            The Solovay-Kitaev theorem gives a far better method, for any gate
            and any universal set. It builds an approximation whose length
            grows like a power of log(1/ε): O(log<sup>c</sup>(1/ε)), where O
            hides a constant factor. In the standard algorithm, written out by
            Dawson and Nielsen (2006), c = log 5 / log(3/2) ≈ 3.97.
          </p>
          <p>
            For a single Rz in Clifford plus T, the number-theoretic method of
            Ross and Selinger (2016) does better still: about 3 log₂(1/ε) T
            gates, plus a much smaller term that grows like log log(1/ε). That
            is linear in log(1/ε), and counting words shows no method can do
            better than a constant times log(1/ε). Every small-angle rotation
            in a fault-tolerant algorithm, the controlled phases of the QFT
            among them, pays this T count.
          </p>
          <p>
            Fig. 7 opens at θ = 22.5°. Follow the curve: it stays flat at 0.196,
            the error of doing nothing, until length 11, steps to 0.158, and
            reaches 0.056 at length 19, after 40,764 words. Before you press
            θ = 100°, predict whether a short word can get close to it. Press it
            and check: at length 2 the word TT already reaches 0.087. Some
            angles sit near a short word by luck; most do not, which is why the
            worked example below needs a real method.
          </p>
        </Prose>

        <Worked
          title="Accuracy 10⁻¹⁰"
          question="A fault-tolerant algorithm needs each Rz to accuracy ε = 10⁻¹⁰. Estimate the T count of one Rz by Ross and Selinger, and compare how log₂(1/ε) and its 3.97th power grow."
          steps={[
            { do: 'log₂(10¹⁰) = 10 × 3.32 = 33.2.', why: 'log₂ 10 ≈ 3.32.' },
            { do: '3 × 33.2 ≈ 99.7, so about 100 T gates.', why: 'Ross and Selinger, ignoring the small log log term.' },
            { do: '33.2 to the power 3.97 is about 1.1 million.', why: 'The Solovay-Kitaev growth rate, without its unknown constant factor.' },
          ]}
          answer={<p>About 100 T gates per rotation. The 1.1 million is a growth rate, not a gate count, but it shows why the exponent matters: a power 3.97 of log(1/ε) is far larger than a multiple of log(1/ε) at the accuracies algorithms need.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="search"
            label="Approximating Rz(θ) with H and T"
            caption="Pick a target angle θ. For each word length the curve shows the smallest error of any H, T word that long or shorter. Dots mark the lengths where a better word appears. For θ = 22.5° no word of length 10 or less beats doing nothing; length 11 brings the error from 0.196 to 0.158 and length 19 to 0.056. The readout counts every word tried: 40,764 in all, 15,309 of them of length 20."
          >
            <DecSearch />
          </Figure>

          <Takeaway>
            Clifford plus T is a finite universal set. It approximates Rz(θ) to
            error ε with about 3 log₂(1/ε) T gates (Ross and Selinger), and
            Solovay-Kitaev guarantees length O(log<sup>3.97</sup>(1/ε)) for any gate.
          </Takeaway>

          <Trap
            claim="With H and T you can build any rotation exactly, given a long enough word."
            truth="Only approximately. There are countably many words but uncountably many angles θ. Rz(45°) is exactly T, up to phase, but Rz(22.5°) is never reached exactly by any word."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Fig. 7 has no θ = 45° button, but the lab's search does. Predict the best error for θ = 45°, and the word length that reaches it."
          answer={<>Zero, at length 1. Rz(π/4) equals T up to the global phase e<sup>−iπ/8</sup>, so the one-letter word T is the target, and the phase-free distance ignores the phase. The lab's third guided experiment checks it.</>}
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
        lede="Could you defend each of the chapter's claims? Here are eight, each next to the formula or figure that supports it."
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
            One-qubit gates are three rotations, two-qubit gates at most three
            CNOTs, the Toffoli six CNOTs and seven T. Most unitaries cost about
            4ⁿ gates, and a finite gate set approximates a rotation with about
            3 log₂(1/ε) T gates.
          </Takeaway>

          <SelfCheck
            question="A compiler meets a controlled-H, a SWAP and an Rz(0.3) for an IBM device. What does each cost?"
            answer="Controlled-H: one CNOT, so one ecr or cz, plus one-qubit gates. SWAP: three two-qubit gates. Rz(0.3): nothing, since it is a virtual Z."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The lab below decomposes any one-qubit gate, builds two- and three-qubit gates from CNOTs, and searches H and T words for a rotation. The <Link to="/projects/transpile-and-run-on-ibm" className="lesson-link">transpile and run project</Link> puts these decompositions on a real device.</>}
        settled={[
          'Find the Euler angles of a one-qubit gate and drop its global phase.',
          'Write a gate in IBM\'s rz, sx form and explain the virtual Z.',
          'Build CZ, SWAP, controlled-U and the Toffoli from CNOTs.',
          'Say how many CNOTs a two-qubit gate needs.',
          'Explain why most unitaries are expensive and how Clifford plus T approximates a rotation.',
        ]}
        deferred={[
          {
            k: 'Placing the gates on a chip',
            v: <>A decomposed circuit still assumes any two qubits can interact. The <LessonLink id="transpilation_and_routing" /> lesson maps it onto a chip's coupling map and pays for the SWAPs.</>,
          },
          {
            k: 'Larger unitaries',
            v: 'Methods such as the quantum Shannon decomposition build any n-qubit unitary close to the CNOT lower bound of part 06. They matter for small blocks inside larger circuits.',
          },
          {
            k: 'The geometry of two-qubit gates',
            v: 'The three numbers a, b, c of the core place every two-qubit gate in a region called the Weyl chamber, where locally equivalent gates are one point.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

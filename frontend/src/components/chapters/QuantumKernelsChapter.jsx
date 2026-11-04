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
import KqFeatureSpace from './figures/KqFeatureSpace.jsx'
import KqMaps from './figures/KqMaps.jsx'
import KqEstimators from './figures/KqEstimators.jsx'
import KqMargin from './figures/KqMargin.jsx'
import KqCompare from './figures/KqCompare.jsx'
import KqGeometric from './figures/KqGeometric.jsx'
import KqConcentration from './figures/KqConcentration.jsx'
import './chapters.css'

/**
 * Quantum Kernels and the QSVM, the Classical and Quantum-Assisted Machine
 * Learning elective (AICTE: "Quantum counterparts: QSVM").
 *
 * Follows Schuld and Petruccione, Supervised Learning with Quantum Computers
 * (the chapter on kernel methods), Havlíček et al., Nature 567, 209 (2019),
 * Schuld and Killoran, PRL 122, 040504 (2019), Huang et al., Nat. Commun.
 * 12, 2631 (2021), Liu, Arunachalam and Temme, Nat. Phys. 17, 1013 (2021),
 * Thanasilp et al. on exponential concentration and Shaydulin and Wild on
 * bandwidth.
 *
 * Builds on classical_ml_basics (the SVM and the kernel trick) and
 * quantum_machine_learning (encoding and the Gram matrix), and leaves the
 * hands-on build to the quantum-kernel-svm project. This lesson adds the SVM
 * proper, the two ways to measure an entry, the honest comparison, the
 * geometric test, and concentration.
 *
 *  - 01 the kernel trick, and a quantum state as a feature vector.
 *  - 02 feature maps as circuits: the angle map and the ZZ map.
 *  - 03 measuring one entry: compute-uncompute and the swap test.
 *  - 04 the support vector machine, and what makes it a QSVM.
 *  - 05 three datasets, two kernels, one split.
 *  - 06 when a quantum kernel can help: Liu et al. and the geometric test.
 *  - 07 exponential concentration, and bandwidth.
 *  - 08 the chapter on one page.
 *
 * Every number comes from lib/ml/quantumKernels.js, which reuses the
 * project's lib/quantum/quantumKernel.js; the chapter test pins them.
 */

const FIGURES = ['featureSpace', 'maps', 'estimators', 'margin', 'compare', 'geometric', 'concentration']

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="classical_ml_basics" /> (the support vector machine and the kernel trick), <LessonLink id="quantum_machine_learning" /> (encoding data and building a Gram matrix), and <LessonLink id="probability_for_quantum" /> (the standard error of a frequency).</> },
  { k: 'Figures', v: '7, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'A kernel k(x, y) is an inner product of feature vectors. A feature map into n qubits gives vectors of 2ⁿ amplitudes, and the quantum kernel is k = |⟨φ(x)|φ(y)⟩|².', rests: 'The angle map gives k = Π cos²((xᵢ − yᵢ)/2): 0.770 at a gap of 1, against 0.607 for RBF (Fig. 1).' },
  { claim: 'A product of one-qubit rotations gives a kernel a classical computer evaluates in n multiplications. Only the entangling part of a map can be hard to compute classically.', rests: 'The angle map is a smooth bump; the ZZ map couples the inputs (Fig. 2). The two-qubit ZZ circuit, run forward and back, has 8 CX, 6 after compiling.' },
  { claim: 'Compute-uncompute estimates k with error √(k(1 − k)/S). The swap test needs 2n + 1 qubits and has error √((1 − k²)/S), (1 + k)/k times the shots.', rests: 'At k = 0.25 and ±0.01: 1,875 shots against 9,375 (Fig. 3). 15 training and 7 test points need 210 circuits.' },
  { claim: 'An SVM keeps only the support vectors. A QSVM is a classical SVM solver run on a kernel matrix measured on a quantum computer.', rests: 'On the ad hoc data, 7 of 15 training points are support vectors with the ZZ kernel, 13 with RBF (Fig. 4).' },
  { claim: 'The ZZ kernel wins on data labelled by its own map and loses on ordinary shapes.', rests: 'Test accuracy against RBF: ad hoc 100% against 86%, rings 86% against 100%, blobs 67% against 100% (Fig. 5).' },
  { claim: 'The geometric difference g tests whether a quantum kernel can beat a classical one on given inputs. Near 1 it cannot; large g is necessary, not sufficient.', rests: 'Against RBF: ZZ 4.1 to 5.2, angle map 1.2 to 1.4, ZZ at bandwidth 0.2 1.7 to 1.9 (Fig. 6).' },
  { claim: 'Off-diagonal values of a widely spreading map concentrate on 2⁻ⁿ, and the shots to tell them apart grow fast. A small bandwidth restores the spread but moves the kernel toward a classical one.', rests: 'ZZ spread falls from 0.215 at 2 qubits to 0.0051 at 8; at c = 0.02 it is 0.115 (Fig. 7).' },
]

export default function QuantumKernelsChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('quantum_kernels_and_qsvm', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="quantum_kernels_and_qsvm"
        title="Quantum Kernels and the QSVM"
        lede="A support vector machine only ever needs one thing from its data: how similar each pair of points is. A quantum computer can supply that number by preparing two states and measuring their overlap. This lesson builds the quantum support vector machine, counts what it costs, and tests it fairly against a classical kernel."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Write a quantum kernel as the overlap of two feature states.</li>
            <li>Say which feature maps a classical computer can evaluate directly.</li>
            <li>Choose between compute-uncompute and the swap test, and count the shots.</li>
            <li>Explain what a support vector is and what makes an SVM a QSVM.</li>
            <li>Compare a quantum kernel with a classical one on the same split, honestly.</li>
            <li>Use the geometric difference to judge whether a quantum kernel can help.</li>
            <li>Explain exponential concentration and what bandwidth does about it.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-trick') && (
      <Part
        id="part-trick"
        index={1}
        eyebrow="The kernel trick"
        title="Similarity is all a kernel method needs"
        lede="A kernel method never looks at the feature vectors themselves, only at their inner products. A quantum state can be such a vector."
      >
        <Split>
        <Prose>
          <p>
            A feature map φ sends an input x to a vector φ(x). A kernel is the
            inner product of two such vectors: k(x, y) = ⟨φ(x), φ(y)⟩. It
            measures how similar two inputs look after the map. The{' '}
            <LessonLink id="classical_ml_basics" /> lesson showed the kernel
            trick: a support vector machine can be trained and used with the
            kernel values alone, so the vectors φ(x) never have to be written
            down.
          </p>
          <p>
            A quantum state is a vector too. Encoding x into n qubits gives a
            state |φ(x)⟩ with 2ⁿ complex amplitudes. The quantum kernel is
            the squared overlap of two such states:
          </p>
          <MathText value="k(x, y) = |\langle \phi(x) | \phi(y) \rangle|^2" display />
          <p>
            It is 1 when the two states are the same and 0 when they are
            orthogonal. The square removes the global phase, which no
            measurement can see.
          </p>
          <p>
            The simplest map is the angle map: rotate qubit i by RY(x<sub>i</sub>).
            Each qubit holds cos(x<sub>i</sub>/2)|0⟩ + sin(x<sub>i</sub>/2)|1⟩, and
            the overlap of two product states is a product of overlaps:
          </p>
          <MathText value="k(x, y) = \prod_i \cos^2\!\left(\frac{x_i - y_i}{2}\right)" display />
          <p>
            Fig. 1 plots it for one input against the classical RBF kernel
            exp(−γ(x − y)²) with γ = 0.5. Both start at 1 and fall as the
            gap grows. Similar shapes, different formulas.
          </p>
        </Prose>

        <Figure
          id="featureSpace"
          label="Two kernels against the gap between inputs"
          caption="Solid: the angle-map kernel on one qubit, cos²(Δ/2). Dashed: the RBF kernel with γ = 0.5. Drag the gap Δ: at Δ = 1 the angle map gives 0.770 and RBF 0.607. Drag the qubit count: n qubits make a feature vector of 2ⁿ amplitudes, 1,024 at n = 10."
        >
          <KqFeatureSpace />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="An angle-map kernel by hand"
          question="Two inputs x = (0.4, 1.0) and y = (1.2, 0.6) go into two qubits with the angle map. What is k(x, y)?"
          steps={[
            { do: 'Gaps: 0.4 − 1.2 = −0.8 and 1.0 − 0.6 = 0.4. Halve them: −0.4 and 0.2.', why: 'Each factor is cos² of half the gap.' },
            { do: 'cos²(0.4) = 0.848 and cos²(0.2) = 0.961.', why: 'cos² is even, so the sign of the gap does not matter.' },
            { do: 'k = 0.848 × 0.961 = 0.815.', why: 'A product state has a product overlap.' },
          ]}
          answer={<p>k = 0.815. Two qubits, four amplitudes per state, and two multiplications. Nothing about this needed a quantum computer.</p>}
        />

        <Rail>
          <Takeaway>
            A quantum kernel is k = |⟨φ(x)|φ(y)⟩|², an inner product in a space
            of 2ⁿ amplitudes. The angle map gives k = Π cos²((x<sub>i</sub> − y<sub>i</sub>)/2).
          </Takeaway>

          <Trap
            claim="A feature space of 2ⁿ dimensions makes a quantum kernel powerful."
            truth="Size alone gives nothing. The angle map lives in 2ⁿ dimensions and its kernel is still a product of n cosines. What matters is whether the kernel values are hard to compute classically and suit the data."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="With the angle map on one qubit, what is k when the two inputs differ by π?"
          answer="cos²(π/2) = 0. The two states are orthogonal: RY(0)|0⟩ = |0⟩ and RY(π)|0⟩ = |1⟩."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-maps') && (
      <Part
        id="part-maps"
        index={2}
        eyebrow="Feature maps as circuits"
        title="Which maps a classical computer can shortcut"
        lede="A feature map is a circuit with the data as its angles. Whether its kernel is easy to compute classically depends on what the circuit does between the qubits."
      >
        <Split>
        <Prose>
          <p>
            A feature map is a circuit U(x) whose gate angles are set by the
            input, applied to |0…0⟩. The angle map has one rotation per qubit
            and nothing between them, so its state is a product state and its
            kernel factorises.
          </p>
          <p>
            Havlíček et al. (2019) proposed the ZZ map, which the{' '}
            <Link to="/projects/quantum-kernel-svm" className="lesson-link">quantum kernel SVM project</Link>{' '}
            builds step by step. One layer applies H to every qubit, a phase
            2x<sub>i</sub> to qubit i, and for every pair a phase
            2(π − x<sub>i</sub>)(π − x<sub>j</sub>) between CX gates. The layer is
            repeated twice. The pair terms couple the inputs: the state is
            entangled, and the kernel no longer splits into one factor per
            input.
          </p>
          <p>
            Fig. 2 shows the difference on two inputs. Each square is the input
            space [0, 2π]². The shading is k(x₀, y) for one fixed point x₀, so
            it shows which inputs the map calls similar to x₀. The angle map
            draws one smooth bump. The ZZ map draws a pattern of stripes that
            depends on both coordinates together.
          </p>
          <p>
            For two qubits a classical computer still evaluates the ZZ kernel
            in an instant, because a state of 4 amplitudes is small. The hope
            behind the ZZ map is that for many qubits the entangled overlaps
            become hard to compute classically. That is believed for some
            circuits, but it is not proven for this one.
          </p>
        </Prose>

        <Figure
          id="maps"
          label="The same point, seen by two feature maps"
          caption="Each square is the input space [0, 2π]². The shading is k(x₀, y) for x₀ = (π/2, π), the ringed point: dark where an input y looks like x₀, light where it does not. Left: the angle map, one bump, a product of two cosines. Right: the ZZ map, stripes that couple the two coordinates."
        >
          <KqMaps />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="What one ZZ kernel entry costs to run"
          question="The ZZ map on two qubits, two layers. How many CX gates does the circuit that measures one kernel entry contain?"
          steps={[
            { do: 'One layer has one pair, and each pair uses 2 CX. Two layers: 4 CX for U(x).', why: 'CX, phase, CX for every pair in every layer.' },
            { do: 'The measuring circuit runs U(x) and then U(y) backwards: 8 CX.', why: 'Part 03 explains this compute-uncompute circuit.' },
            { do: 'The last CX of U(x) and the first of U(y) backwards are the same gate and cancel: 6 CX.', why: 'A compiler removes the adjacent pair.' },
          ]}
          answer={<p>8 CX as written, 6 after compiling. The count grows with the number of pairs, n(n − 1)/2 per layer, so wide ZZ maps get expensive on hardware.</p>}
        />

        <Rail>
          <Takeaway>
            A product map (one rotation per qubit) gives a kernel a classical
            computer evaluates in n multiplications. Only the entangling part
            of a map can make the kernel hard to compute classically.
          </Takeaway>

          <RealWorld title="The project builds this map">
            The <Link to="/projects/quantum-kernel-svm" className="lesson-link">quantum kernel SVM project</Link>{' '}
            checks the ZZ state against Qiskit, derives its closed form at one
            layer, and shows that without the CX blocks it reduces to a
            cosine kernel.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Remove every CX from the ZZ map. Can a classical computer still not compute the kernel quickly?"
          answer="It can, easily. Without the CX blocks the qubits never interact, so the state is a product and the kernel is a product of one-qubit overlaps, n factors."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-estimate') && (
      <Part
        id="part-estimate"
        index={3}
        eyebrow="Measuring one entry"
        title="Two circuits for an overlap, and what each costs"
        lede="A quantum computer does not hand back k. It hands back counts, and k is estimated from them."
      >
        <Split>
        <Prose>
          <p>
            <strong>Compute-uncompute.</strong> Prepare U(x)|0…0⟩, then apply
            U(y)<sup>†</sup>, the circuit for y run backwards. The probability
            of reading all zeros is |⟨0…0|U(y)<sup>†</sup>U(x)|0…0⟩|², which is
            exactly k. It uses n qubits and twice the gates of the map.
          </p>
          <p>
            <strong>The swap test.</strong> Prepare both states side by side,
            on 2n qubits, add one ancilla qubit and measure it. The ancilla
            reads 0 with probability (1 + k)/2, so k = 2P(0) − 1. It needs only
            the forward circuits, but 2n + 1 qubits.
          </p>
          <p>
            Either way the answer is a frequency from S shots, with a standard
            error (the <LessonLink id="probability_for_quantum" /> lesson
            derived it):
          </p>
          <MathText value="\sigma_{\text{cu}} = \sqrt{\frac{k(1-k)}{S}}, \qquad \sigma_{\text{swap}} = \sqrt{\frac{1-k^2}{S}}" display />
          <p>
            The swap test always needs (1 + k)/k times as many shots for the
            same error, and the gap is largest where kernel values usually sit:
            small k (Fig. 3).
          </p>
          <p>
            An SVM needs a whole matrix. With N training points that is
            N(N − 1)/2 circuits (the diagonal is 1), plus one per test point per
            training point. Estimated entries also break a property the solver
            relies on: an exact kernel matrix is positive semidefinite (no
            negative eigenvalues), but shot noise can push its smallest
            eigenvalue below zero.
          </p>
        </Prose>

        <Figure
          id="estimators"
          label="Error of one kernel estimate, two ways"
          caption="Standard error of the estimate of k against k. Solid: compute-uncompute. Dashed: the swap test. Pick 1,000 shots and set k = 0.25: ±0.0137 against ±0.0306. The readout gives the shots each needs for ±0.01: 1,875 against 9,375, five times as many. Ten times the shots divides both errors by √10."
        >
          <KqEstimators />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The shot bill for a small QSVM"
          question="15 training points and 7 test points, 1,000 shots per entry, compute-uncompute. How many circuits and shots? What does the swap test change?"
          steps={[
            { do: 'Training matrix: 15 × 14 / 2 = 105 circuits.', why: 'Symmetric, with 1 on the diagonal.' },
            { do: 'Test rows: 7 × 15 = 105 circuits.', why: 'Each test point against each training point.' },
            { do: '210 circuits × 1,000 shots = 210,000 shots.', why: 'Every circuit is run S times.' },
            { do: 'Swap test: 5 qubits instead of 2, and at k = 0.25 five times the shots for the same error.', why: '2n + 1 qubits; (1 + k)/k = 5.' },
          ]}
          answer={<p>210 circuits and 210,000 shots. The matrix grows as N², so a thousand training points would need about 500,000 circuits.</p>}
        />

        <Rail>
          <Takeaway>
            Compute-uncompute: n qubits, error √(k(1 − k)/S). Swap test: 2n + 1
            qubits, error √((1 − k²)/S). A kernel matrix costs about N²/2
            circuits.
          </Takeaway>

          <Trap
            claim="Shot noise only adds a little scatter to each entry, so the matrix is still a valid kernel."
            truth="Not always. On the ad hoc data at 100 shots per entry the smallest eigenvalue of the estimated matrix is −0.086, so it is no longer positive semidefinite. Here the SVM still classifies every test point correctly, but the usual repair is to clip negative eigenvalues to zero."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="At k = 0.9, how many times more shots does the swap test need than compute-uncompute for the same error?"
          answer="(1 + k)/k = 1.9/0.9 = 2.1 times. The penalty shrinks as k grows, and is largest for small k."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-svm') && (
      <Part
        id="part-svm"
        index={4}
        eyebrow="The support vector machine"
        title="A classical solver on a quantum matrix"
        lede="The QSVM is an ordinary support vector machine. Only its kernel matrix comes from a quantum computer."
      >
        <Split>
        <Prose>
          <p>
            A support vector machine separates two classes, labelled y = +1
            and −1, with the widest possible margin. In kernel form it predicts
            with
          </p>
          <MathText value="f(x) = \sum_i \alpha_i\, y_i\, k(x_i, x) + b" display />
          <p>
            and reports the sign of f. The weights α<sub>i</sub> come from the
            dual problem: maximise Σα<sub>i</sub> − ½ΣΣ α<sub>i</sub>α<sub>j</sub>y<sub>i</sub>y<sub>j</sub>k(x<sub>i</sub>, x<sub>j</sub>){' '}
            with 0 ≤ α<sub>i</sub> ≤ C and Σα<sub>i</sub>y<sub>i</sub> = 0. C limits
            how much any one point can pull on the boundary; here C = 10.
          </p>
          <p>
            Most α<sub>i</sub> come out exactly zero. The points with
            α<sub>i</sub> &gt; 0 are the support vectors: the points on or inside
            the margin. Only they enter f, so a prediction needs one kernel
            value per support vector, not per training point.
          </p>
          <p>
            The lab and figures solve the dual with sequential minimal
            optimisation (SMO, Platt 1998), which updates two α at a time. The
            solver is entirely classical. A QSVM is this solver handed a kernel
            matrix whose entries were measured on a quantum computer.
          </p>
          <p>
            Fig. 4 shows the trained machine on the ad hoc data, the set
            Havlíček et al. built by labelling points with the ZZ map&apos;s own
            parity. Shading is the sign of f; ringed points are support
            vectors.
          </p>
        </Prose>

        <Figure
          id="margin"
          label="The trained SVM and its support vectors"
          caption="The input square [0, 2π]². Shaded: f(x) > 0, class +1. Circles are training points and squares test points; filled is class +1, hollow class −1. Rings mark support vectors. On the ad hoc data the ZZ kernel keeps 7 of 15 training points and classifies all 7 test points correctly; RBF keeps 13 and gets 6. Switch to Rings to see the ZZ boundary cut through a class."
        >
          <KqMargin />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Support vectors on a line"
          question="Four points on a line, x = 0, 1, 3, 4, labelled −1, −1, +1, +1, with the linear kernel k(x, y) = xy + 1. Which are support vectors, and where is the boundary?"
          steps={[
            { do: 'The classes are separated by the gap between 1 and 3.', why: 'Only the nearest points of each class can limit the margin.' },
            { do: 'SMO gives α > 0 only for x = 1 and x = 3, with f(1) = −1 and f(3) = +1.', why: 'Margin points sit exactly on f = ±1.' },
            { do: 'f is linear and changes sign halfway: the boundary is at x = 2.', why: 'Symmetric margin.' },
          ]}
          answer={<p>Support vectors: x = 1 and x = 3. Delete the points at 0 and 4 and the machine does not change.</p>}
        />

        <Rail>
          <Takeaway>
            f(x) = Σ α<sub>i</sub>y<sub>i</sub>k(x<sub>i</sub>, x) + b, and only
            support vectors have α<sub>i</sub> &gt; 0. A QSVM is a classical SVM
            solver run on a quantum-measured kernel matrix.
          </Takeaway>

          <Trap
            claim="A QSVM runs the optimisation on the quantum computer."
            truth="The quantum computer only estimates kernel entries. Training is the same classical quadratic program as any SVM, solved on a classical computer."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="On the ad hoc data the ZZ kernel keeps 7 support vectors of 15. How many kernel circuits does each new prediction need?"
          answer="7: one per support vector. The least-squares form the project uses keeps every training point, so it would need 15."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-compare') && (
      <Part
        id="part-compare"
        index={5}
        eyebrow="An honest comparison"
        title="Three datasets, two kernels, one split"
        lede="A quantum kernel is only interesting if it beats a good classical kernel on the same data, with the same split and the same solver."
      >
        <Split>
        <Prose>
          <p>
            The <LessonLink id="quantum_machine_learning" /> lesson already
            set a quantum Gram matrix beside an RBF one and saw the quantum
            kernel lose on ordinary data. This part does the same with a trained
            SVM and held-out test points. A fair comparison changes only the
            kernel. Every dataset here has
            two inputs, so the quantum kernel needs two qubits. The same points
            are held out for testing (every third one), and both machines use
            the same SMO solver with C = 10. The classical kernel is RBF with
            γ = 0.5.
          </p>
          <p>
            Fig. 5 gives the result. On the ad hoc data the ZZ kernel
            classifies 7 of 7 test points and RBF 6 of 7. On rings, ZZ gets 6
            of 7 and RBF all 7. On blobs, ZZ gets 4 of 6 and RBF all 6. One
            win, two losses.
          </p>
          <p>
            The win is not a surprise. The ad hoc labels were written by the
            ZZ map&apos;s own parity, so that kernel is built to see them. Kernel-target
            alignment, the score that lesson introduced, says the same before
            training: 0.360 for ZZ against 0.118 for RBF on the ad hoc data.
          </p>
          <p>
            The angle map, a product map, is a quantum kernel in name only. It
            ties RBF on rings and blobs and does worse on ad hoc, 4 of 7.
          </p>
        </Prose>

        <Figure
          id="compare"
          label="Test accuracy: quantum kernel against RBF"
          caption="Accent: the quantum kernel. Grey: RBF with γ = 0.5. Same split and solver for both. With the ZZ map at c = 1 the quantum kernel wins on ad hoc (100% against 86%) and loses on rings (86% against 100%) and blobs (67% against 100%). Switch to c = 0.2: it ties RBF on all three. Switch to the angle map: two ties and a loss."
        >
          <KqCompare />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Reading a result with seven test points"
          question="On rings the ZZ kernel gets 6 of 7 test points and RBF 7 of 7. Is the ZZ kernel worse?"
          steps={[
            { do: 'The difference is one test point.', why: '86% against 100% is 6 against 7.' },
            { do: 'With 7 points, one point is 14 percentage points of accuracy.', why: 'Each point is 1/7 of the score.' },
            { do: 'Both kernels fit every training point, so neither is short of capacity.', why: 'Training accuracy is 100% for both.' },
          ]}
          answer={<p>On this evidence the ZZ kernel is not shown to be better, and one point is weak evidence that it is worse. A real comparison needs more data and several splits, which the project and the studio run.</p>}
        />

        <Rail>
          <Takeaway>
            Compare kernels with the same split, solver and C. Here the ZZ
            kernel wins only on data labelled by its own map, and a product map
            behaves like a classical kernel.
          </Takeaway>

          <Trap
            claim="The QSVM reaches 100% on the ad hoc data, so quantum kernels classify better."
            truth="That dataset was generated by the ZZ map itself. A classical kernel matched to how the data were made would also do well. On rings and blobs the ZZ kernel loses."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Before training, alignment on rings is 0.147 for ZZ and 0.360 for RBF. Which kernel would you expect to do better there?"
          answer="RBF: its geometry already lines up with the labels better. It does, 7 of 7 against 6 of 7. Alignment is a hint, not a guarantee."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-geometry') && (
      <Part
        id="part-geometry"
        index={6}
        eyebrow="When it can help"
        title="A proven separation, and a test for your data"
        lede="There is one construction where a quantum kernel provably wins, and one calculation that says whether it might on given data."
      >
        <Split>
        <Prose>
          <p>
            <strong>A proof that it can win.</strong> Liu, Arunachalam and Temme
            (2021) built a classification problem from the discrete logarithm,
            the problem Shor&apos;s algorithm solves. A quantum feature map makes
            the classes easy to separate, while any efficient classical learner
            does no better than guessing, unless discrete logarithms are easy
            classically. The{' '}
            <Link to="/projects/provable-quantum-kernel-speedup" className="lesson-link">provable kernel studio</Link>{' '}
            reproduces it. The data are artificial, chosen to make the proof
            work.
          </p>
          <p>
            <strong>A test for given inputs.</strong> Huang et al. (2021)
            compare two kernel matrices on the same training points with the
            geometric difference:
          </p>
          <MathText value="g = \sqrt{\left\| \sqrt{K_Q}\,(K_C + \lambda I)^{-1}\sqrt{K_Q} \right\|}" display />
          <p>
            K<sub>Q</sub> is the quantum kernel matrix, K<sub>C</sub> the classical
            one, ‖·‖ the largest eigenvalue, and λ a small regulariser (0.01
            here). Roughly, the classical learner&apos;s error bound is at most
            g times the quantum one&apos;s, for any labels. If g is near 1 the
            quantum kernel cannot pull ahead on these inputs. A large g says it
            could, if the labels follow its geometry; it does not say they do.
          </p>
          <p>
            Fig. 6 gives g against RBF. The ZZ map at c = 1 is far from RBF on
            all three datasets, 4.1 to 5.2. The angle map is close, 1.2 to 1.4.
            The ZZ map at bandwidth 0.2 sits in between, 1.7 to 1.9.
          </p>
        </Prose>

        <Figure
          id="geometric"
          label="Geometric difference from the RBF kernel"
          caption="g between each quantum kernel and RBF on the training points, with λ = 0.01. Bars in each group: ZZ at c = 1, ZZ at c = 0.2, the angle map. The dashed line is g = 1. ZZ at c = 1: 4.76, 5.16 and 4.13. The angle map: 1.44, 1.19 and 1.16. A large g is room for an advantage, not proof of one: ZZ has g = 5.16 on rings and still loses there."
        >
          <KqGeometric />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Reading g for two kernels"
          question="On blobs, g is 4.13 for ZZ at c = 1 and 1.16 for the angle map. Test accuracy is 67% and 100%. What do the two numbers say together?"
          steps={[
            { do: 'Angle map: g = 1.16 is close to 1.', why: 'Its geometry is almost RBF’s, so RBF can do as well on any labels.' },
            { do: 'ZZ: g = 4.13 is large.', why: 'The two kernels see the inputs very differently.' },
            { do: 'Yet ZZ loses, 4 of 6 against 6 of 6.', why: 'The blob labels follow distance, which RBF captures and ZZ does not.' },
          ]}
          answer={<p>A small g rules an advantage out. A large g only allows one, and here the labels do not follow the quantum geometry.</p>}
        />

        <Rail>
          <Takeaway>
            Liu et al. prove a quantum kernel can win on a problem built from
            discrete logarithms. On your own data, compute g: near 1 means no
            room for an advantage; large g is necessary, not sufficient.
          </Takeaway>

          <RealWorld title="Where the proof sits">
            The separation rests on the same hardness as breaking
            Diffie-Hellman. That makes it a real result about what quantum
            kernels can do, and also a sign that natural datasets are unlikely
            to have that structure.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="A kernel compared with itself gives g = 1. Why does that make sense?"
          answer="√K (K + λI)⁻¹ √K is close to the identity, whose largest eigenvalue is 1. Identical geometry leaves no room for either kernel to beat the other."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-concentration') && (
      <Part
        id="part-concentration"
        index={7}
        eyebrow="Concentration"
        title="Why bigger feature maps stop working"
        lede="Add qubits to a map that spreads states widely, and every pair of inputs starts to look equally unlike."
      >
        <Split>
        <Prose>
          <p>
            For random states on n qubits, the overlap of two of them averages
            2⁻ⁿ and its spread (standard deviation) is close to 2⁻ⁿ too. A feature
            map that scatters inputs as widely as random states inherits this:
            every off-diagonal kernel value crowds onto a tiny number, and the
            differences between them shrink exponentially. This is exponential
            concentration (Thanasilp et al.).
          </p>
          <p>
            Fig. 7 measures it for the ZZ map on random inputs. At bandwidth 1
            the spread falls from 0.215 at 2 qubits to 0.0051 at 8, about 40
            times, tracking the random-state line. To tell two entries apart
            the shot error must be smaller than that spread, so the shots per
            entry rise to about 18,800 at 8 qubits, and keep rising as 4ⁿ.
          </p>
          <p>
            The kernel matrix then tends to the identity: 1 on the diagonal and
            almost the same small value everywhere else. An SVM trained on it
            memorises the training points and predicts nothing.
          </p>
          <p>
            Shaydulin and Wild (2022) proposed a bandwidth: multiply every input
            by c &lt; 1 before encoding, so that all states stay close together.
            At c = 0.02 the spread at 8 qubits is 0.115, 22 times wider. The
            catch: states kept close together make a smoother kernel, nearer to
            a classical one. On two qubits, c = 0.2 ties RBF on all three
            datasets, and g against RBF falls to 1.7 to 1.9.
          </p>
        </Prose>

        <Figure
          id="concentration"
          label="Spread of the ZZ kernel against the number of qubits"
          caption="Spread of k between random pairs of inputs, log scale, 80 seeded pairs per point. Dashed grey: random states. At c = 1 the ZZ map follows it from 0.215 at 2 qubits to 0.0051 at 8, needing about 18,800 shots per entry to resolve. Pick c = 0.02: the spread at 8 qubits is 0.115 and 1,629 shots suffice."
        >
          <KqConcentration />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Shots to see a difference"
          question="At 8 qubits and c = 1 the kernel values have mean 0.0050 and spread 0.0051. How many shots make the standard error a tenth of the spread?"
          steps={[
            { do: 'Target error: 0.0051 / 10 = 0.00051.', why: 'Smaller than the differences we want to see.' },
            { do: 'Shots = k(1 − k)/σ² = 0.0050 × 0.995 / 0.00051².', why: 'Compute-uncompute error, solved for S.' },
            { do: 'About 18,800 shots per entry.', why: 'The module reports 18,845.' },
          ]}
          answer={<p>About 18,800 shots per entry, against 447 at 2 qubits. For a 100-point training set that is about 93 million shots.</p>}
        />

        <Rail>
          <Takeaway>
            A widely spreading map concentrates: off-diagonal kernel values
            crowd onto 2⁻ⁿ and the shots needed grow about as 4ⁿ. A small
            bandwidth restores the spread but pulls the kernel toward a
            classical one.
          </Takeaway>

          <Trap
            claim="Concentration is a hardware problem that better qubits will fix."
            truth="It happens on a perfect, noiseless device. It is a property of the feature map, and noise only makes it worse."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="At 2 qubits the spread is 0.215 and at 8 it is 0.0051. If it kept falling as 2⁻ⁿ, roughly what would it be at 20 qubits?"
          answer="About 2⁻²⁰, near 10⁻⁶. The shots per entry would be near 10¹², far beyond any device."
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
        lede="Seven claims, each next to the number or figure that supports it."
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
            A QSVM is a classical SVM on a quantum-measured kernel. Test it
            against a good classical kernel on the same split, check g, and
            watch the shots: a kernel that concentrates cannot be learned from.
          </Takeaway>

          <SelfCheck
            question="Your ZZ kernel beats RBF on a new dataset, and g = 1.1. What should you suspect?"
            answer="g near 1 means RBF can match it on any labels, so the win is likely chance or a tuning difference. Check more splits and tune γ before believing it."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below trains the QSVM and an RBF SVM side by side on three datasets, with exact or shot-estimated kernels, and measures concentration as qubits are added. Next in the course is <LessonLink id="quantum_neural_networks" />, which trains the circuit itself instead of only measuring overlaps.</>}
        settled={[
          'Write a quantum kernel as |⟨φ(x)|φ(y)⟩|².',
          'Tell a classically easy feature map from an entangling one.',
          'Estimate an entry by compute-uncompute or the swap test, and count the shots.',
          'Train an SVM on a precomputed kernel and read its support vectors.',
          'Compare a quantum and a classical kernel fairly, and compute g.',
          'Explain exponential concentration and what bandwidth trades away.',
        ]}
        deferred={[
          {
            k: 'Build it yourself',
            v: <>The <Link to="/projects/quantum-kernel-svm" className="lesson-link">quantum kernel SVM project</Link> builds the ZZ map, checks it against Qiskit, measures the kernel by shots and runs it under a noise model.</>,
          },
          {
            k: 'The provable case',
            v: <>The <Link to="/projects/provable-quantum-kernel-speedup" className="lesson-link">provable kernel studio</Link> reproduces Liu, Arunachalam and Temme on the discrete-logarithm problem, with shots and honest classical baselines.</>,
          },
          {
            k: 'Further reading',
            v: 'M. Schuld and F. Petruccione, Supervised Learning with Quantum Computers, Springer (2018), the chapter on kernel methods. V. Havlíček et al., Nature 567, 209 (2019). M. Schuld and N. Killoran, PRL 122, 040504 (2019). H.-Y. Huang et al., Nat. Commun. 12, 2631 (2021). Y. Liu, S. Arunachalam and K. Temme, Nat. Phys. 17, 1013 (2021). S. Thanasilp et al., exponential concentration in quantum kernel methods (2022). R. Shaydulin and S. M. Wild, PRA 106, 042407 (2022). J. Platt, sequential minimal optimisation (1998).',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

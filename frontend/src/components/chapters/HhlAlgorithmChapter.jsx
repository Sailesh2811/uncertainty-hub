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
import HhlOutput from './figures/HhlOutput.jsx'
import HhlEncoding from './figures/HhlEncoding.jsx'
import HhlRegister from './figures/HhlRegister.jsx'
import HhlRotation from './figures/HhlRotation.jsx'
import HhlKappa from './figures/HhlKappa.jsx'
import HhlCost from './figures/HhlCost.jsx'
import HhlFinePrint from './figures/HhlFinePrint.jsx'
import './chapters.css'

/**
 * HHL and its fine print, the fourth lesson of the Quantum Complexity and
 * Algorithms Theory course.
 *
 * The theory of the Harrow, Hassidim and Lloyd algorithm and the conditions
 * its speedup rests on. The hands-on circuit, shots, CNOT counts and noise
 * are the course capstone (the hhl-linear-systems project); this chapter
 * does not repeat them and links there.
 *
 * Eight parts on four pages:
 *
 *  - 01 the problem: Ax = b, and the answer is the state |x⟩, not x.
 *  - 02 amplitude encoding: N numbers in log₂ N qubits, and what loading costs.
 *  - 03 phase estimation writes each eigenvalue into a register.
 *  - 04 the controlled rotation by C/λ, post-selection, uncompute; exact runs.
 *  - 05 the condition number, the success probability, the HHL run time.
 *  - 06 later algorithms: Ambainis, Childs-Kothari-Somma, Costa et al.
 *  - 07 Aaronson's fine print, and dequantization.
 *  - 08 the chapter on one page.
 *
 * Every number comes from lib/quantum/hhlLesson.js, which uses the project's
 * lib/quantum/hhl.js for phase estimation; the chapter test pins them.
 */

const FIGURES = ['output', 'encoding', 'register', 'rotation', 'kappa', 'cost', 'fineprint']

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="complexity_classes" /> for big-O and BQP, plus phase estimation and Hamiltonian simulation from earlier courses (linked where they are used).</> },
  { k: 'Figures', v: '7, each computed from an exact simulation or formula' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'HHL prepares the normalised state |x⟩ ∝ A⁻¹|b⟩, not the vector x. A reader can then estimate expectation values ⟨x|M|x⟩.', rests: 'The output is a quantum state of log₂ N qubits; each run gives one measurement outcome (Fig. 1).' },
  { claim: 'N numbers fit in log₂ N qubits as amplitudes, but a general state of that size needs about N gates to prepare.', rests: 'Amplitude encoding divides b by its length; general state preparation has no shortcut (Fig. 2).' },
  { claim: 'Phase estimation on exp(iAt) writes each eigenvalue λⱼ into a register, entangled with its eigenvector.', rests: '|b⟩ = Σ βⱼ|uⱼ⟩, and each |uⱼ⟩ picks up the phase λⱼt; an eigenvalue between grid values spreads (Fig. 3).' },
  { claim: 'A rotation with ancilla amplitude C/λⱼ, post-selected on 1 and followed by uncomputing the register, leaves Σ (βⱼ/λⱼ)|uⱼ⟩, normalised.', rests: 'For A = [[2, 1], [1, 2]] and b = |0⟩: success 0.556, output (0.894, −0.447), fidelity 1 (Fig. 4).' },
  { claim: 'With C equal to the smallest eigenvalue, the success probability is at least 1/κ², so about κ² runs, or κ with amplitude amplification. HHL runs in Õ(log N s² κ²/ε).', rests: 'C/λⱼ ≥ 1/κ for every eigenvalue (Fig. 5).' },
  { claim: 'Later solvers reach O(κ log 1/ε) queries, which is optimal.', rests: 'Ambainis 2012, Childs, Kothari and Somma 2017, Costa et al. 2022 (Fig. 6).' },
  { claim: 'The speedup needs cheap loading of b, sparse or block-encoded A, small κ, and a question about x answered by an expectation value. Low-rank cases can be dequantized.', rests: 'Aaronson 2015; each condition costs about N when it fails (Fig. 7).' },
]

export default function HhlAlgorithmChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('hhl_algorithm', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="hhl_algorithm"
        title="HHL and Its Fine Print"
        lede="In 2009 Harrow, Hassidim and Lloyd showed how a quantum computer can solve a linear system in time that grows with log N instead of N. This chapter builds the algorithm step by step, runs it exactly on small systems, and then reads the conditions that decide whether the speedup is real."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Say what HHL outputs, and what a reader can learn from it.</li>
            <li>Count the qubits that amplitude encoding needs, and say what loading costs.</li>
            <li>Run phase estimation, the controlled rotation and the uncompute by hand on a 2×2 system.</li>
            <li>Compute the condition number and the success probability, and state the HHL run time.</li>
            <li>Name the later algorithms that improved the dependence on κ and on ε.</li>
            <li>List the four conditions of the fine print, and say when dequantization applies.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-linear-systems') && (
      <Part
        id="part-linear-systems"
        index={1}
        eyebrow="Linear systems"
        title="The quantum answer is a state, not the vector x"
        lede="A linear system asks for the vector x with Ax = b. HHL hands back a quantum state proportional to x, and that changes what you can do with the answer."
      >
        <Split>
        <Prose>
          <p>
            A linear system is a matrix A with N rows and N columns and a
            vector b with N entries. The task is to find the vector x with
            Ax = b. When A is invertible the answer is x = A⁻¹b. Solving such
            systems is the core of simulation, data fitting and engineering
            design, and a classical computer needs at least N steps just to
            write x down.
          </p>
          <p>
            HHL works with a Hermitian A: a matrix equal to its own conjugate
            transpose. A Hermitian matrix has real eigenvalues λⱼ and
            orthonormal eigenvectors |uⱼ⟩, which means A|uⱼ⟩ = λⱼ|uⱼ⟩. Any
            invertible A can be made Hermitian by a standard doubling trick, so
            this costs nothing in generality.
          </p>
          <p>
            The quantum problem statement is different from the classical one.
            HHL does not output x. It prepares the state
          </p>
          <MathText value="|x\rangle \;=\; \frac{A^{-1}|b\rangle}{\lVert A^{-1}|b\rangle \rVert}" display />
          <p>
            on log₂ N qubits. Its amplitudes are the entries of x divided by
            the length of x. The length itself is lost. Reading every amplitude
            would take many runs per entry. What one run does give is a
            measurement outcome, and many runs give an expectation value
            ⟨x|M|x⟩ for an observable M you choose. That is the kind of number
            HHL is good for: one property of x, not x itself.
          </p>
        </Prose>

        <Figure
          id="output"
          label="b, x and the state HHL returns"
          caption="A = [[2, 1], [1, 2]] is fixed. Turn the angle of b. The dashed arrow is the classical solution x at its true length. The solid arrow on the unit circle is the normalised state |x⟩, the only thing HHL prepares. At angle 0° x = (0.667, −0.333) and |x⟩ = (0.894, −0.447); the readout also gives ⟨x|Z|x⟩, one number a reader can estimate from runs."
        >
          <HhlOutput />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A 2×2 system and its state"
          question="Solve [[2, 1], [1, 2]] x = (1, 0). Then give the state |x⟩ and its expectation value of Z."
          steps={[
            { do: 'A⁻¹ = (1/3)[[2, −1], [−1, 2]], so x = (2/3, −1/3) = (0.667, −0.333).', why: 'For [[a, c], [c, d]] the inverse is [[d, −c], [−c, a]] divided by ad − c² = 3.' },
            { do: 'The length of x is √(4/9 + 1/9) = √5/3 = 0.745.', why: 'Square, add, take the root.' },
            { do: '|x⟩ = (2, −1)/√5 = (0.894, −0.447).', why: 'Divide x by its length.' },
            { do: '⟨x|Z|x⟩ = 0.894² − 0.447² = 0.8 − 0.2 = 0.600.', why: 'Z gives +1 to |0⟩ and −1 to |1⟩.' },
          ]}
          answer={<p>The quantum output is (0.894, −0.447), the direction of x. Runs of the algorithm followed by a Z measurement estimate ⟨Z⟩ = 0.600. The number 0.745, the length of x, does not appear anywhere in the state.</p>}
        />

        <Rail>
          <Takeaway>
            HHL prepares |x⟩ ∝ A⁻¹|b⟩, normalised. You get expectation values
            ⟨x|M|x⟩ from repeated runs, not the N entries of x.
          </Takeaway>

          <Trap
            claim="HHL solves Ax = b exponentially faster, so it prints the answer vector exponentially faster."
            truth="It prepares a state whose amplitudes are proportional to x. Printing all N entries would take at least about N runs, which removes the advantage before it begins."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Two right-hand sides b and 3b give two solutions x and 3x. What do the HHL output states look like?"
          answer="They are the same state. |x⟩ is x divided by its length, and 3x divided by its length is the same vector. HHL cannot tell the two systems apart, because it never reports the length."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-encoding') && (
      <Part
        id="part-encoding"
        index={2}
        eyebrow="Encoding"
        title="N numbers in log₂ N qubits, if you can load them"
        lede="The input b must also become a quantum state. Writing it as amplitudes is compact. Preparing it is the first cost that can hide."
      >
        <Split>
        <Prose>
          <p>
            Amplitude encoding stores a vector b with N entries in the
            amplitudes of a state of n = log₂ N qubits. Divide b by its length
            so the squared entries add to 1, then use entry i as the amplitude
            of the basis state |i⟩:
          </p>
          <MathText value="|b\rangle \;=\; \frac{1}{\lVert b \rVert}\sum_{i=0}^{N-1} b_i\,|i\rangle" display />
          <p>
            Each extra qubit doubles the number of amplitudes, so 20 qubits
            hold about a million numbers and 40 qubits about a trillion. This
            compression is where every claim of an exponential speedup in
            linear algebra starts.
          </p>
          <p>
            The catch is loading. A state with N arbitrary amplitudes needs, in
            general, on the order of N gates to prepare, because the circuit
            must somehow contain N independent numbers. Then HHL, which runs in
            time polylogarithmic in N, would wait about N steps for its input.
            Loading is cheap only in special cases: when b has a formula, such
            as a distribution whose partial sums can be computed (Grover and
            Rudolph, 2002), or when a quantum random access memory (QRAM) holds
            b already. A QRAM answers in about log N steps but needs hardware
            that grows with N, and no large one has been built.
          </p>
        </Prose>

        <Figure
          id="encoding"
          label="Amplitude encoding"
          caption="Top: b = (4, 2, 2, 1) has length 5, so the two-qubit state has amplitudes 0.8, 0.4, 0.4 and 0.2, and measuring gives |00⟩ with probability 0.64. Bottom: slide the exponent k, where N = 2ᵏ. The qubits grow as k, but the gates to prepare a general state grow as N, which is the same order as reading b classically."
        >
          <HhlEncoding />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Encoding four numbers"
          question="Encode b = (4, 2, 2, 1). How many qubits does it take, and what are the amplitudes and probabilities?"
          steps={[
            { do: 'N = 4, so n = log₂ 4 = 2 qubits.', why: 'Each qubit doubles the number of amplitudes.' },
            { do: 'The length is √(16 + 4 + 4 + 1) = 5.', why: 'The amplitudes must have squares adding to 1.' },
            { do: 'Amplitudes 0.8, 0.4, 0.4, 0.2 on |00⟩, |01⟩, |10⟩, |11⟩.', why: 'Divide each entry by 5.' },
            { do: 'Probabilities 0.64, 0.16, 0.16, 0.04.', why: 'Square each amplitude.' },
          ]}
          answer={<p>Two qubits hold the four numbers. For N = 1,048,576 the count is 20 qubits; a general vector of that size still needs about a million gates to load.</p>}
        />

        <Rail>
          <Takeaway>
            Amplitude encoding puts N numbers into log₂ N qubits. Preparing a
            general such state costs about N gates, so loading b can erase the
            speedup by itself.
          </Takeaway>

          <Trap
            claim="Twenty qubits store a million numbers, so twenty qubits are a million-number memory."
            truth="The amplitudes are not readable one by one. A measurement returns one basis state, and learning all the amplitudes needs many runs per entry."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="How many qubits does amplitude encoding of a vector with 1,000 entries need?"
          answer="log₂ 1000 is about 9.97, so 10 qubits, with the 24 spare amplitudes set to 0. Ten qubits hold up to 1,024 entries."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-qpe-step') && (
      <Part
        id="part-qpe-step"
        index={3}
        eyebrow="Phase estimation"
        title="Write each eigenvalue into a register"
        lede="Dividing by A is easy in A's own eigenbasis: divide each component by its eigenvalue. Phase estimation finds the eigenvalues without ever writing that basis down."
      >
        <Split>
        <Prose>
          <p>
            Expand |b⟩ in the eigenvectors of A. The coefficients are
            βⱼ = ⟨uⱼ|b⟩, and the solution is then each component divided by
            its eigenvalue:
          </p>
          <MathText value="|b\rangle = \sum_j \beta_j\,|u_j\rangle \quad\Longrightarrow\quad A^{-1}|b\rangle = \sum_j \frac{\beta_j}{\lambda_j}\,|u_j\rangle" display />
          <p>
            HHL never computes the βⱼ or the |uⱼ⟩. Instead it applies the
            unitary U = e<sup>iAt</sup> for a chosen time t. That is Hamiltonian
            simulation with A as the Hamiltonian, the subject of the{' '}
            <LessonLink id="hamiltonian_simulation" /> lesson. On each
            eigenvector U acts as a phase: U|uⱼ⟩ = e<sup>iλⱼt</sup>|uⱼ⟩.
          </p>
          <p>
            <LessonLink id="phase_estimation" /> reads that phase. With n
            register qubits it writes the integer y ≈ 2ⁿλⱼt/2π, so the
            register value y stands for the eigenvalue 2πy/(2ⁿt). Because it
            acts on each eigenvector separately, the result is a superposition:
          </p>
          <MathText value="\sum_j \beta_j\,|u_j\rangle\,|\tilde\lambda_j\rangle" display />
          <p>
            Each eigenvector is now paired with a register holding its own
            eigenvalue. This is the eigenvalue register; the capstone project
            calls it the clock. When λⱼt/2π is exactly a multiple of 1/2ⁿ the register
            reads it exactly. Otherwise the register spreads over the
            neighbouring values, and more register qubits make the grid finer.
          </p>
        </Prose>

        <Figure
          id="register"
          label="The register after phase estimation"
          caption="A has eigenvalues 1 and λ₂, b = |0⟩, so each eigenvector carries weight ½, and t = π/2, so the register grid is 4/2ⁿ. With n = 2 and λ₂ = 3 there are two bars of exactly 0.5, at readings 1 and 3. Move λ₂ to 2.5 and the second bar spreads over 2 and 3. Raise n to 3 and the grid step falls to 0.5, so 2.5 is read exactly again."
        >
          <HhlRegister />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Phase estimation on the 2×2 system"
          question="Take A = [[2, 1], [1, 2]], b = |0⟩, t = π/2 and n = 2 register qubits. Find the eigen decomposition of b and the register values."
          steps={[
            { do: 'Eigenvalues: (2 − λ)² = 1, so λ = 1 and λ = 3. Eigenvectors u₁ = (1, −1)/√2 and u₃ = (1, 1)/√2.', why: 'Solve det(A − λI) = 0, then (A − λI)u = 0.' },
            { do: 'β₁ = ⟨u₁|0⟩ = 0.707 and β₃ = ⟨u₃|0⟩ = 0.707.', why: 'The first entry of each eigenvector.' },
            { do: 'Phases λt/2π are 1/4 and 3/4. Times 2ⁿ = 4: y = 1 and y = 3, exactly.', why: 'Both sit on the grid, so there is no spread.' },
            { do: 'State: 0.707 |u₁⟩|01⟩ + 0.707 |u₃⟩|11⟩. The register reads 1 or 3 with probability 0.5 each.', why: 'Probability is |βⱼ|².' },
          ]}
          answer={<p>Each eigenvector now carries its eigenvalue in the register: 1 with u₁ and 3 with u₃. The next step only has to divide by the number in the register.</p>}
        />

        <Rail>
          <Takeaway>
            Phase estimation on exp(iAt) turns Σ βⱼ|uⱼ⟩ into
            Σ βⱼ|uⱼ⟩|λⱼ⟩. The eigenbasis is never computed; each component
            simply carries its eigenvalue.
          </Takeaway>

          <Trap
            claim="Phase estimation measures the eigenvalues, so HHL learns the spectrum of A."
            truth="Nothing is measured here. The register stays in superposition with the system. Measuring it would collapse |b⟩ onto one eigenvector and destroy the answer."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Why must 2π/t be larger than the largest eigenvalue?"
          answer="The phase λt is only known modulo 2π. If the largest eigenvalue times t reaches 2π, the register value wraps round to a small number, and the algorithm would divide that component by a small eigenvalue instead of a large one."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-inversion') && (
      <Part
        id="part-inversion"
        index={4}
        eyebrow="Inversion"
        title="Rotate an ancilla by C/λ, keep the runs where it reads 1"
        lede="Division is not a unitary operation, so HHL does it with a probability: an extra qubit is rotated by C/λ, only the runs where it reads 1 are kept, and the eigenvalue register is then uncomputed."
      >
        <Split>
        <Prose>
          <p>
            Add one more qubit, the ancilla, in |0⟩. Controlled on the register
            value λ, rotate it to
          </p>
          <MathText value="|0\rangle \;\to\; \sqrt{1 - \frac{C^2}{\lambda^2}}\;|0\rangle \;+\; \frac{C}{\lambda}\,|1\rangle" display />
          <p>
            The constant C must be no larger than the smallest eigenvalue, so
            that C/λ never exceeds 1. Now measure the ancilla. When it reads 1,
            each component has picked up the factor C/λⱼ, and the system and
            register hold Σ (Cβⱼ/λⱼ)|uⱼ⟩|λⱼ⟩, renormalised. Keeping only these
            runs is called post-selection.
          </p>
          <p>
            One problem remains: the register is still entangled with the
            system. Run phase estimation backwards, which is called
            uncomputing. Each register returns to |0⟩, and the system is left
            alone in
          </p>
          <MathText value="\sum_j \frac{C\beta_j}{\lambda_j}\,|u_j\rangle \;\propto\; A^{-1}|b\rangle" display />
          <p>
            The success probability is the squared length of that vector,
            Σ (Cβⱼ/λⱼ)². Without the uncompute the register would carry which
            eigenvalue each component had, and the system alone would be a
            mixture rather than the state |x⟩.
          </p>
          <p>
            The uncompute is exact only when every eigenvalue sits on the
            register grid. When one does not, some kept runs leave the register
            away from 0. The figures and the lab here count every run with the
            ancilla at 1; the capstone project also requires the register to
            read 0, a stricter rule. On the grid the two agree.
          </p>
        </Prose>

        <Figure
          id="rotation"
          label="The ancilla rotation and the kept state"
          caption="The worked system: eigenvalues 1 and 3, b = |0⟩, two register qubits, simulated exactly. The curve is the ancilla amplitude min(1, C/λ); the dots sit on the two eigenvalues. At C = 1 the success probability is 0.556 and the kept state matches the classical answer with fidelity 1. At C = 0.5 the fidelity stays 1 but success falls to 0.139. At C = 2 the rotation is clipped at λ = 1, success rises to 0.722 and the fidelity drops to 0.931."
        >
          <HhlRotation />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The full run on the 2×2 system"
          question="Continue the worked system with C = 1. Find the ancilla amplitudes, the success probability and the output state."
          steps={[
            { do: 'Ancilla 1-amplitudes: C/λ = 1 for λ = 1 and 1/3 = 0.333 for λ = 3.', why: 'C equals the smallest eigenvalue, the largest safe value.' },
            { do: 'Kept amplitudes: 0.707 × 1 = 0.707 on u₁ and 0.707 × 0.333 = 0.236 on u₃.', why: 'Multiply each βⱼ by C/λⱼ.' },
            { do: 'Success probability: 0.707² + 0.236² = 0.5 + 0.056 = 0.556, that is 5/9.', why: 'The squared length of the kept vector.' },
            { do: 'Kept vector: 0.707 u₁ + 0.236 u₃ = (0.667, −0.333). Normalised: (0.894, −0.447).', why: 'Add the eigenvectors, then divide by √0.556.' },
          ]}
          answer={<p>The output state equals |x⟩ from part 01: fidelity 1.000 with the classical solution, in an exact simulation of the circuit. With C = 1 the kept vector is x itself, (0.667, −0.333), before normalising.</p>}
        />

        <Rail>
          <Takeaway>
            Rotate an ancilla to amplitude C/λⱼ, keep the runs where it reads 1,
            uncompute the register. The system is left in Σ (βⱼ/λⱼ)|uⱼ⟩,
            normalised, with probability Σ (Cβⱼ/λⱼ)².
          </Takeaway>

          <RealWorld title="A 4×4 system, exactly">
            A 4×4 matrix with eigenvalues 1, 2, 3 and 4 and b = |00⟩ (each
            βⱼ = ½) succeeds with probability 0.356 and fidelity 1.000 using
            three register qubits. With only two register qubits the
            eigenvalues 1 and 3 fall between grid values and the fidelity
            drops to 0.607.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Why not choose C larger than the smallest eigenvalue, to raise the success probability?"
          answer="Then C/λ would exceed 1 for the smallest eigenvalues, which no rotation can produce. The rotation stops at amplitude 1, those components are divided by too little, and the output is no longer proportional to A⁻¹b. In the figure, C = 2 raises success to 0.722 but drops the fidelity to 0.931."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-condition-number') && (
      <Part
        id="part-condition-number"
        index={5}
        eyebrow="Condition number"
        title="κ sets both the success probability and the run time"
        lede="The ratio of the largest to the smallest eigenvalue is the number that decides how hard a system is, for classical and quantum solvers alike."
      >
        <Split>
        <Prose>
          <p>
            The condition number of A is κ = |λ|<sub>max</sub> / |λ|<sub>min</sub>,
            the ratio of its largest and smallest eigenvalue sizes. A system with large κ is
            called ill-conditioned: a small change in b can change x a lot.
          </p>
          <p>
            Scale A so its eigenvalues lie between 1/κ and 1, and take
            C = 1/κ, the largest allowed. Every factor C/λⱼ is then at least
            1/κ, so the success probability is at least 1/κ². It is exactly
            1/κ² when b lies entirely on the largest eigenvalue, the worst case.
            Repeating until success takes about κ² runs. Amplitude
            amplification, the idea behind Grover search, boosts a success
            probability p to near 1 in about 1/√p rounds, so about κ rounds.
          </p>
          <p>
            Harrow, Hassidim and Lloyd (2009) put the pieces together. For an
            A with at most s non-zero entries per row, the run time is
          </p>
          <MathText value="\tilde O\!\left(\frac{\log N \; s^2 \,\kappa^2}{\varepsilon}\right)" display />
          <p>
            where ε is the error allowed in |x⟩ and Õ hides factors that grow
            more slowly. One factor κ comes from the success probability after
            amplification. The other κ and the 1/ε come from phase estimation:
            the register must resolve eigenvalues as small as 1/κ to relative
            precision ε, and that takes simulation time about κ/ε.
          </p>
        </Prose>

        <Figure
          id="kappa"
          label="Success probability against κ"
          caption="Eigenvalues 1/κ and 1, C = 1/κ, ideal phase estimation. Slide κ and the weight w of b on the small eigenvalue; the success probability is w + (1 − w)/κ². The dashed line is the worst case w = 0, which is 1/κ². At κ = 10 and w = 0 it is 0.01: 100 runs per success, or about 7.8 amplification rounds."
        >
          <HhlKappa />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Counting runs"
          question="The worked system has eigenvalues 1 and 3. Find κ, the worst-case success probability, and the runs it implies. Repeat for κ = 100."
          steps={[
            { do: 'κ = 3/1 = 3.', why: 'Largest over smallest eigenvalue.' },
            { do: 'Worst case, b = u₃ only: success (C/λ)² = (1/3)² = 0.111.', why: 'C is the smallest eigenvalue, 1, and b sits only on the eigenvalue 3.' },
            { do: 'Runs per success: 1/0.111 = 9. Amplitude amplification: about 2.3 rounds.', why: 'Rounds are π/(4 arcsin √p).' },
            { do: 'For κ = 100: success 10⁻⁴, so 10,000 runs, or about 79 amplification rounds.', why: 'κ² against κ.' },
          ]}
          answer={<p>Doubling κ quadruples the plain runs but only doubles the amplified rounds. For the worked b, which is half on each eigenvector, the success probability is 0.556, far above the worst case.</p>}
        />

        <Rail>
          <Takeaway>
            κ is the largest eigenvalue over the smallest. The success probability is at least 1/κ², so about
            κ² runs, or κ with amplitude amplification. HHL runs in
            Õ(log N s² κ²/ε).
          </Takeaway>

          <Trap
            claim="A larger C always helps, since the success probability grows as C²."
            truth="C is capped by the smallest eigenvalue, 1/κ after scaling. That cap is exactly where the κ² comes from; raising C past it gives a wrong answer, not a faster one."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A matrix has eigenvalues between 0.5 and 2. What is κ, and what is the worst-case success probability with C = 0.5?"
          answer="κ = 2/0.5 = 4. The worst case is b on the eigenvalue 2: (0.5/2)² = 1/16 = 0.0625, so about 16 runs per success."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-improvements') && (
      <Part
        id="part-improvements"
        index={6}
        eyebrow="Improvements"
        title="From κ² down to κ"
        lede="The 2009 algorithm was not the end. Three lines of work brought the cost down to what is provably the best possible."
      >
        <Split>
        <Prose>
          <p>
            Andris Ambainis (2012) introduced variable-time amplitude
            amplification. It stops the phase estimation early on components
            with large eigenvalues, which need less precision, and amplifies as
            it goes. The κ dependence fell from κ² to κ log³ κ, at the cost of a
            worse dependence on the precision ε.
          </p>
          <p>
            Andrew Childs, Robin Kothari and Rolando Somma (2017) replaced phase
            estimation altogether. They wrote 1/x as a sum of simple functions,
            Fourier or Chebyshev series, and applied that sum to A directly
            with a technique for adding unitaries. The dependence on precision
            improved from 1/ε to polylog(1/ε), an exponential gain, with κ
            dependence close to linear.
          </p>
          <p>
            A third line used adiabatic evolution: slowly change a Hamiltonian
            whose ground state moves from |b⟩ to |x⟩. Work by Subaşı, Somma and
            Orsucci (2019) and by An and Lin brought it near κ, and Costa, An,
            Sanders, Su, Babbush and Berry (2022), using a discrete adiabatic
            theorem, reached O(κ log(1/ε)) queries to A. That matches the known
            lower bounds. HHL themselves had shown that a run time growing much
            slower than κ is impossible unless quantum computers can solve every
            PSPACE problem efficiently, which almost nobody believes.
          </p>
          <p>
            None of this touches the log N, the loading of b or the readout.
            The improvements make the core faster; the fine print in part 07
            still applies to every one of them.
          </p>
        </Prose>

        <Figure
          id="cost"
          label="Three cost formulas, constants dropped"
          caption="Bars on a log scale for sparsity s = 4 and precision ε = 0.01. HHL 2009: log₂N s² κ²/ε. Optimal 2022: log₂N s κ ln(1/ε). Conjugate gradient, a classical method for a positive definite A: N s √κ ln(1/ε). At N = 2²⁰ and κ = 100 they are 3.2e8, 3.7e4 and 1.9e8. Constants are dropped, so read the growth, not the exact crossing."
        >
          <HhlCost />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The formulas at one size"
          question="Take N = 2²⁰ (about a million), s = 4, κ = 100 and ε = 0.01. Evaluate the three formulas with constants dropped."
          steps={[
            { do: 'HHL: 20 × 16 × 10⁴ / 0.01 = 3.2 × 10⁸.', why: 'log₂ N = 20, s² = 16, κ² = 10⁴.' },
            { do: 'Optimal 2022: 20 × 4 × 100 × ln 100 = 20 × 4 × 100 × 4.61 = 3.7 × 10⁴.', why: 'Linear in s and κ, logarithmic in 1/ε.' },
            { do: 'Conjugate gradient: 2²⁰ × 4 × 10 × 4.61 = 1.9 × 10⁸.', why: 'N = 1,048,576 and √κ = 10.' },
          ]}
          answer={<p>At κ = 100 the original HHL formula is no better than the classical one, while the optimal solver is about 8,700 times cheaper than HHL and 5,200 times cheaper than conjugate gradient by this rough count. The κ dependence matters as much as the log N.</p>}
        />

        <Rail>
          <Takeaway>
            Ambainis (2012): κ log³ κ. Childs, Kothari and Somma (2017):
            polylog(1/ε). Costa et al. (2022): O(κ log 1/ε), optimal. The
            input and output conditions are unchanged.
          </Takeaway>

          <RealWorld title="Block-encodings">
            The modern solvers ask for A as a block-encoding: a unitary whose
            top-left block is A/α for some scale α. A sparse A with an oracle
            for its entries gives one, and so do some other structures. The
            cost of building that unitary is part of the fine print.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Which part of the HHL run time did Childs, Kothari and Somma improve most, and how?"
          answer="The precision: 1/ε became polylog(1/ε). They avoided phase estimation, whose precision costs time proportional to 1/ε, and applied a polynomial or Fourier approximation of 1/x to A instead."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-fine-print') && (
      <Part
        id="part-fine-print"
        index={7}
        eyebrow="The fine print"
        title="Four conditions, and any one can erase the speedup"
        lede="Scott Aaronson's 2015 essay in Nature Physics, Read the fine print, listed what an exponential speedup from HHL actually needs."
      >
        <Split>
        <Prose>
          <p>
            Aaronson's list has four items. If any one fails, the run time can
            grow to about N steps or more, which is what a classical solver
            pays anyway.
          </p>
          <p>
            1. Loading b. The state |b⟩ must be prepared in time polylogarithmic
            in N. Part 02 showed this needs special structure or a QRAM.
          </p>
          <p>
            2. Access to A. The algorithm must apply e<sup>iAt</sup>, or a
            block-encoding of A, quickly. A sparse A whose entries can be
            computed on demand works; a dense A without such structure does not.
          </p>
          <p>
            3. The condition number. The run time grows with κ. If κ grows like a
            power of N, as it does for many discretised physics problems, the speedup
            shrinks to a polynomial one or disappears.
          </p>
          <p>
            4. Reading the output. You must want an expectation value
            ⟨x|M|x⟩, not the vector x. Writing out x takes about N runs.
          </p>
          <p>
            A fifth question goes with the list. Even when all four hold, is
            the classical comparison fair? Ewin Tang (2018)
            showed that if a classical algorithm is given sampling access to
            the data, the same kind of access the quantum algorithm assumes,
            then problems with low-rank matrices can be solved classically in
            time polylogarithmic in N too. This is called dequantization, and
            the <LessonLink id="dequantization" /> lesson develops it. For
            sparse, full-rank, well-conditioned A no such classical algorithm is
            known, and matrix inversion in that setting is BQP-complete, as HHL
            proved.
          </p>
        </Prose>

        <Figure
          id="fineprint"
          label="The four conditions"
          caption="Toggle each condition. With all four holding and A full rank, an exponential speedup is possible as far as anyone has shown. Turn any one off and the verdict names the step that now costs about N. Mark A as low rank and a classical sampling algorithm can match the quantum one up to polynomial factors."
        >
          <HhlFinePrint />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The cost of one useful number"
          question="For the worked system, ⟨Z⟩ = 0.6 and the success probability is 0.556. How many runs estimate ⟨Z⟩ to a standard error of 0.01?"
          steps={[
            { do: 'Each kept run gives Z = ±1 with variance 1 − 0.6² = 0.64.', why: 'For a ±1 outcome the variance is 1 − ⟨Z⟩².' },
            { do: 'Kept runs for error 0.01: 0.64 / 0.01² = 6,400.', why: 'Standard error is √(variance / runs).' },
            { do: 'Total runs: 6,400 / 0.556 = 11,520.', why: 'Only a fraction 0.556 of runs keep the ancilla at 1.' },
          ]}
          answer={<p>About 11,520 runs give ⟨Z⟩ to two decimal places. Each further digit costs 100 times more, and that 1/ε² is a cost of reading the answer, on top of the run time of the algorithm.</p>}
        />

        <Rail>
          <Takeaway>
            The speedup needs cheap loading of b, sparse or block-encoded A, a
            small κ, and an answer you can read as ⟨x|M|x⟩. For low-rank A,
            classical sampling algorithms catch up.
          </Takeaway>

          <RealWorld title="Applications, checked">
            Proposed applications include electromagnetic scattering, finite
            element methods and machine learning. Montanaro and Pallister (2016)
            found that for finite element problems the condition number grows
            with the grid and the advantage is at most polynomial. The
            capstone project, <Link to="/projects/hhl-linear-systems" className="lesson-link">HHL for small linear systems</Link>,
            runs the circuit and tests each condition on a 2×2 system.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="A team uses HHL to compute all 10⁶ entries of x for a dense matrix loaded from a file. Which conditions fail?"
          answer="Three of the four. Loading an arbitrary b from a file costs about N. A dense A without structure has no fast exp(iAt) or block-encoding. Reading all entries needs at least about N runs. Only κ might be fine, and it no longer matters."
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
        lede="Seven claims, each next to the calculation or figure that supports it."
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
            HHL prepares |x⟩ ∝ A⁻¹|b⟩ by phase estimation, a rotation by C/λ
            and post-selection. It is fast only when b loads cheaply, A is
            sparse, κ is small and an expectation value is all you need.
          </Takeaway>

          <SelfCheck
            question="In one sentence: what does HHL compute, and when is that faster than classical?"
            answer="It prepares the normalised solution state of a linear system, from which expectation values can be estimated, and it beats classical solvers exponentially only when b loads in polylog N time, A is sparse or block-encoded, κ is small, and the matrix is not low rank."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below runs the exact algorithm on a 2×2 system with the eigenvalues, b, register size and C under your control. The course capstone, the <Link to="/projects/hhl-linear-systems" className="lesson-link">HHL linear systems project</Link>, builds the circuit, samples it with shots and counts its gates.</>}
        settled={[
          'Say what HHL outputs and what can be read from it.',
          'Count the qubits for amplitude encoding and the cost of loading.',
          'Run phase estimation, the rotation by C/λ and the uncompute on a 2×2 system.',
          'Compute κ, the success probability and the HHL run time.',
          'List the four conditions of the fine print.',
        ]}
        deferred={[
          {
            k: 'Dequantization',
            v: <>Classical algorithms with sampling access that match quantum linear algebra on low-rank data. The <LessonLink id="dequantization" /> lesson is next in this course.</>,
          },
          {
            k: 'Quantum singular value transformation',
            v: 'A single framework, from 2019, that applies a polynomial of A through a block-encoding. Matrix inversion, Hamiltonian simulation and amplitude amplification are all special cases.',
          },
          {
            k: 'Hardware',
            v: 'Small HHL demonstrations, mostly on 2×2 systems, have run on photonic, NMR and superconducting devices. None is near the size where log N helps.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

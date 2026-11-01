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
import TensorVectors from './figures/TensorVectors.jsx'
import TensorDimension from './figures/TensorDimension.jsx'
import TensorBlocks from './figures/TensorBlocks.jsx'
import TensorRule from './figures/TensorRule.jsx'
import TensorFamily from './figures/TensorFamily.jsx'
import TensorFactor from './figures/TensorFactor.jsx'
import TensorOrdering from './figures/TensorOrdering.jsx'
import './chapters.css'

/**
 * Tensor products, the fourth lesson of QTM 01, Mathematical Methods for
 * Quantum Technologies (the course once called the Mathematical Toolkit).
 *
 * Vectors and matrices for one qubit are done. This chapter builds the
 * vectors and matrices of two qubits out of them, and stops at the first
 * place where that construction fails: entanglement.
 *
 * Eight parts on four pages:
 *
 *  - 01 (a, b) ⊗ (c, d) = (ac, ad, bc, bd), and the labels 00 to 11.
 *  - 02 n qubits need 2^n amplitudes.
 *  - 03 A ⊗ B as a block matrix; X on the first qubit is X ⊗ I.
 *  - 04 the mixed product rule, and why CNOT is not a tensor product.
 *  - 05 product states, and how rare they are.
 *  - 06 the factor test α00 α11 − α01 α10 = 0, proved both ways.
 *  - 07 which qubit is written first: textbook against Qiskit.
 *  - 08 the chapter on one page.
 *
 * Every number comes from lib/toolkit/tensorProducts.js; the chapter test
 * pins the worked examples against it.
 */

const FIGURES = ['kron', 'dimension', 'blocks', 'rule', 'family', 'factor', 'order']

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="complex_numbers" />, <LessonLink id="vectors_and_kets" /> and <LessonLink id="matrices_and_operators" />: kets as columns of numbers, and matrices acting on them.</> },
  { k: 'Figures', v: '7, each computed from the vectors and matrices it shows' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: '(a, b) ⊗ (c, d) = (ac, ad, bc, bd). The four entries are the amplitudes of |00⟩, |01⟩, |10⟩, |11⟩.', rests: 'Multiply every entry of the first by every entry of the second; the first vector\'s entry picks the top or bottom half (Fig. 1).' },
  { claim: 'n qubits need 2ⁿ amplitudes; 30 qubits need 1,073,741,824.', rests: 'Each extra qubit doubles the length. n separate qubits need only 2n numbers (Fig. 2).' },
  { claim: 'A ⊗ B is the block matrix whose block (i, j) is A[i][j] · B. X on the first qubit is X ⊗ I.', rests: 'The same entry by entry rule as for vectors (Fig. 3).' },
  { claim: '(A ⊗ B)(|a⟩ ⊗ |b⟩) = A|a⟩ ⊗ B|b⟩ and (A ⊗ B)(C ⊗ D) = AC ⊗ BD.', rests: 'Check one entry of each side. So gates on different qubits can be applied one at a time (Fig. 4).' },
  { claim: 'A product state is any (a, b) ⊗ (c, d). Most two-qubit states are not one.', rests: 'cos θ|00⟩ + sin θ|11⟩ is a product only at θ = 0°, 90°, 180° (Fig. 5).' },
  { claim: 'A two-qubit state factors exactly when α00 α11 − α01 α10 = 0. The Bell state gives ½.', rests: 'The two rows (α00, α01) and (α10, α11) are multiples of one vector exactly when that number is 0 (Fig. 6).' },
  { claim: 'Textbooks write q0 leftmost. Qiskit and this app write q0 rightmost.', rests: 'The app\'s simulator stores qubit q as bit q of the index and writes the label from the highest qubit down (Fig. 7).' },
]

export default function TensorProductsChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('tensor_products', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="tensor_products"
        title="Tensor Products"
        lede="One qubit is a column of two numbers. This chapter builds the column for two qubits, and for many, out of the columns for one. It builds the matrices of gates on many qubits the same way, and ends at the first state that cannot be built like this."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Compute the tensor product of two vectors and label its entries 00, 01, 10, 11.</li>
            <li>Say how many amplitudes n qubits need, and why that number grows so fast.</li>
            <li>Write the 4 × 4 matrix of a one-qubit gate acting on one of two qubits.</li>
            <li>Use the product rule to apply gates on different qubits one at a time.</li>
            <li>Test whether a two-qubit state is a product state, and find its factors when it is.</li>
            <li>Read a two-qubit label in the textbook order and in Qiskit's order.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-kron-vectors') && (
      <Part
        id="part-kron-vectors"
        index={1}
        eyebrow="Two vectors"
        title="Every entry times every entry"
        lede="Each of two qubits is a column of two numbers. What single column describes the pair? A column of four, whose entries are all the products of one entry from each."
      >
        <Split>
        <div>
        <Prose>
          <p>
            A qubit state is a column of two numbers, its amplitudes. Take two
            qubits. The first is in the state (a, b), meaning a|0⟩ + b|1⟩. The
            second is in the state (c, d). The state of the pair is a single
            column of four numbers, written with the symbol ⊗ and called the
            tensor product:
          </p>
          <MathText value="\begin{pmatrix} a \\ b \end{pmatrix} \otimes \begin{pmatrix} c \\ d \end{pmatrix} \;=\; \begin{pmatrix} a\,c \\ a\,d \\ b\,c \\ b\,d \end{pmatrix}" display />
          <p>
            The rule is: take the first entry of the first vector and multiply
            it by the whole second vector. That gives the top two entries.
            Then take the second entry of the first vector and multiply it by
            the whole second vector. That gives the bottom two.
          </p>
          <p>
            Each of the four entries has a name. The entry ac is the amplitude
            that the first qubit is 0 and the second is 0, so it belongs to
            the label 00. In order the labels are 00, 01, 10, 11: the first
            character is the first qubit, the second character the second
            qubit. These are the numbers 0, 1, 2, 3 written in binary. The
            basis state with label 01 is written |01⟩, and it is |0⟩ ⊗ |1⟩:
          </p>
          <MathText value="|0\rangle \otimes |1\rangle = \begin{pmatrix} 1 \\ 0 \end{pmatrix} \otimes \begin{pmatrix} 0 \\ 1 \end{pmatrix} = \begin{pmatrix} 0 \\ 1 \\ 0 \\ 0 \end{pmatrix} = |01\rangle" display />
          <p>
            A short way to write |0⟩ ⊗ |1⟩ is |0⟩|1⟩, or just |01⟩. All three
            mean the same column.
          </p>
          <p>
            In parts 01 to 06, "the first qubit" means the one written first,
            on the left of ⊗ and on the left of the label. That is a choice of
            how to write things down, not a fact about the qubits. Part 07
            says which wire of this app's circuit tools it is.
          </p>
          <p>
            Fig. 1 opens on θ1 = 45° and θ2 = 0°, which is |+⟩ ⊗ |0⟩. Before
            you read the table, guess which of its four cells are zero. Then
            check: ac · |00⟩ and bc · |10⟩ read 0.707, and the other two read
            0.000, because d = 0.00 and every product that uses d vanishes.
            Now set both sliders to 45°. Stacking the two columns would give
            0.707 four times; the table gives 0.500 in every cell, the
            amplitudes of |+⟩ ⊗ |+⟩. After you answer the self check below,
            set First θ1 to 90° and Second θ2 to 0° to find your answer in
            the table.
          </p>
          <p>
            Every two-qubit state in the lessons ahead, including the Bell
            states of <LessonLink id="entanglement" />, is a column of four
            amplitudes on these labels.
          </p>
        </Prose>

        <Worked
          title="A product of two real states"
          question="Compute (0.6, 0.8) ⊗ |+⟩, where |+⟩ = (0.707, 0.707). Check that the squares add to 1."
          steps={[
            { do: 'Top half: 0.6 × (0.707, 0.707) = (0.424, 0.424).', why: 'First entry of the first vector times the whole second vector.' },
            { do: 'Bottom half: 0.8 × (0.707, 0.707) = (0.566, 0.566).', why: 'Second entry times the whole second vector.' },
            { do: 'Squares: 0.18 + 0.18 + 0.32 + 0.32 = 1.', why: '0.424² = 0.36 × 0.5 and 0.566² = 0.64 × 0.5.' },
          ]}
          answer={<p>The state is (0.424, 0.424, 0.566, 0.566) on the labels 00, 01, 10, 11. The squares add to 1 because they are 0.36 and 0.64, each split in half: the lengths of the two factors multiply.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="kron"
            label="A multiplication table"
            caption="Set the first qubit to (cos θ1, sin θ1) and the second to (cos θ2, sin θ2). The table holds every product of one entry from each. Read it row by row and you get the four amplitudes of |00⟩, |01⟩, |10⟩, |11⟩, drawn as bars. At θ1 = 45° and θ2 = 0° the state is |+⟩ ⊗ |0⟩: 0.707 on 00 and 10, zero on the rest."
          >
            <TensorVectors />
          </Figure>

          <Takeaway>
            (a, b) ⊗ (c, d) = (ac, ad, bc, bd). The entries belong to the
            labels 00, 01, 10, 11, with the first character for the first
            qubit.
          </Takeaway>

          <Trap
            claim="The tensor product of (a, b) and (c, d) is (a, b, c, d): the two columns stacked."
            truth="Stacking gives the wrong length for more qubits and the wrong numbers. The entries are products, ac, ad, bc, bd, because each one is the amplitude of a joint outcome of both qubits."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="What is |1⟩ ⊗ |0⟩ as a column, and what is its label?"
          answer="(0, 1) ⊗ (1, 0) = (0 × 1, 0 × 0, 1 × 1, 1 × 0) = (0, 0, 1, 0). The 1 sits in the third place, which is the label 10: first qubit 1, second qubit 0."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-dimension') && (
      <Part
        id="part-dimension"
        index={2}
        eyebrow="Dimensions"
        title="Each qubit doubles the length"
        lede="How long is the column for three qubits, or for thirty? Two entries times two gives four, four times two gives eight, and every further qubit doubles the length again."
      >
        <Split>
        <div>
        <Prose>
          <p>
            The tensor product works for columns of any length. A column of
            length m times a column of length k gives a column of length m × k,
            by the same rule: each entry of the first times the whole second.
            So three qubits are a column of 4 × 2 = 8 amplitudes, with labels
            000 to 111.
          </p>
          <p>
            In general, n qubits need 2 multiplied by itself n times, written
            2ⁿ, amplitudes:
          </p>
          <MathText value="\underbrace{2 \times 2 \times \cdots \times 2}_{n} \;=\; 2^n" display />
          <p>
            This number grows fast. Ten qubits need 1,024 amplitudes. Thirty
            qubits need 1,073,741,824, about a billion. A computer stores a
            complex amplitude as two numbers of 8 bytes each, so thirty qubits
            take 16 GiB of memory, and every extra qubit doubles it.
          </p>
          <p>
            If each qubit had its own separate state, the description would be
            much shorter: two numbers per qubit, 2n in total, which is 60 for
            thirty qubits. Part 05 shows that most states cannot be written
            that way. That gap is where quantum computing gets room to work,
            and the <LessonLink id="multi_qubit_system" /> lesson puts it to
            use with real gates.
          </p>
          <p>
            Fig. 2 opens at n = 30, the case worked below: Amplitudes 2ⁿ
            reads 1,073,741,824, Separate qubits 2n reads 60, and the memory
            reads 16 GiB. Guess the memory at 31 qubits before you move
            anything. Then step Qubits n up to 31: 32 GiB, double, while the
            separate count only grows from 60 to 62. Drag on to 40 for 16
            TiB, the number the worked example ends on, and to 50 for 16 PiB.
          </p>
        </Prose>

        <Worked
          title="Thirty qubits"
          question="How many amplitudes does a 30-qubit state have, and how much memory does it need at 16 bytes per amplitude?"
          steps={[
            { do: '2³⁰ = 2¹⁰ × 2¹⁰ × 2¹⁰ = 1,024³ = 1,073,741,824.', why: '2¹⁰ = 1,024.' },
            { do: '16 × 2³⁰ bytes = 2⁴ × 2³⁰ = 2³⁴ bytes.', why: '16 = 2⁴.' },
            { do: '2³⁴ bytes = 16 × 2³⁰ bytes = 16 GiB.', why: 'A GiB is 2³⁰ bytes.' },
          ]}
          answer={<p>About a billion amplitudes and 16 GiB, the memory of a good laptop. Forty qubits would need 16 TiB.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="dimension"
            label="How many numbers n qubits need"
            caption="Drag the number of qubits n. The solid line is 2ⁿ, the amplitudes of a general state; the dashed line is 2n, the numbers needed when each qubit is separate. The vertical scale counts doublings, so 2ⁿ is a straight line. At n = 30 the general state has 1,073,741,824 amplitudes and needs 16 GiB."
          >
            <TensorDimension />
          </Figure>

          <RealWorld title="Why big simulations stop">
            A program that stores the whole column, a state-vector simulator,
            runs out of memory somewhere in the 40s of qubits even on large
            machines: 50 qubits would need 16 PiB. The course capstone,
            the <Link to="/projects/statevector-simulator-from-scratch" className="lesson-link">statevector simulator project</Link>,
            builds one and meets this wall.
          </RealWorld>

          <Takeaway>
            n qubits need 2ⁿ amplitudes. Each extra qubit doubles the length
            of the column.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="How many amplitudes do 3 qubits have, and how many do 10?"
          answer="3 qubits: 2³ = 8 amplitudes, labelled 000 to 111. 10 qubits: 2¹⁰ = 1,024."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-kron-matrices') && (
      <Part
        id="part-kron-matrices"
        index={3}
        eyebrow="Two matrices"
        title="A gate on one qubit of two is a 4 × 4 matrix"
        lede="How do you write a gate that acts on one qubit of two? As a 4 × 4 matrix, built by the same rule as vectors: every entry of the first matrix times the whole second."
      >
        <Split>
        <div>
        <Prose>
          <p>
            A gate on one qubit is a 2 × 2 matrix. A gate on two qubits must be
            a 4 × 4 matrix, because it acts on columns of four. The tensor
            product of two 2 × 2 matrices A and B is that 4 × 4 matrix. Each
            entry of A multiplies the whole of B, and the four results sit in
            four blocks:
          </p>
          <MathText value="A \otimes B \;=\; \begin{pmatrix} A_{00}\,B & A_{01}\,B \\ A_{10}\,B & A_{11}\,B \end{pmatrix}" display />
          <p>
            Here A00 is the entry of A in row 0 and column 0, and A00 B means
            every entry of B multiplied by A00. A ⊗ B means: do A to the first
            qubit and B to the second, at the same time.
          </p>
          <p>
            To do X to the first qubit and nothing to the second, use the
            identity matrix I, which leaves a qubit alone. The gate is X ⊗ I.
            X has entries 0, 1, 1, 0, so the blocks are 0, I, I, 0:
          </p>
          <MathText value="X \otimes I \;=\; \begin{pmatrix} 0 & I \\ I & 0 \end{pmatrix} \;=\; \begin{pmatrix} 0&0&1&0 \\ 0&0&0&1 \\ 1&0&0&0 \\ 0&1&0&0 \end{pmatrix}" display />
          <p>
            X on the second qubit instead is I ⊗ X, with X twice on the
            diagonal blocks. The two matrices are different, so the order of
            the factors matters.
          </p>
          <p>
            Fig. 3 opens on X ⊗ I, the matrix above. Find the column headed
            |01⟩: its only 1 sits in row ⟨11|, so X ⊗ I sends |01⟩ to |11⟩.
            That is the worked example below, read straight off the table.
            Now predict where the 1s go when X acts on the second qubit
            instead, then choose A (first) = I and B (second) = X. The result
            is I ⊗ X, with X in both diagonal blocks and zeros in the shaded
            ones.
          </p>
        </Prose>

        <Worked
          title="X ⊗ I on |01⟩"
          question="Apply X ⊗ I to |01⟩ = (0, 1, 0, 0). Which basis state comes out?"
          steps={[
            { do: 'Multiplying a matrix by (0, 1, 0, 0) picks out its second column.', why: 'Only the second entry of the input is nonzero.' },
            { do: 'The second column of X ⊗ I is (0, 0, 0, 1).', why: 'Read it off the matrix above.' },
            { do: '(0, 0, 0, 1) is the label 11.', why: 'Fourth place.' },
          ]}
          answer={<p>X ⊗ I takes |01⟩ to |11⟩: the first qubit flips from 0 to 1 and the second stays 1, as "X on the first qubit" says it should.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="blocks"
            label="A ⊗ B in four blocks"
            caption="Pick A for the first qubit and B for the second. The 4 × 4 result is cut into four 2 × 2 blocks, and block (i, j) is A[i][j] times all of B. The shaded blocks are the off-diagonal ones. X ⊗ I puts I in the shaded blocks; I ⊗ X puts X in the plain ones."
          >
            <TensorBlocks />
          </Figure>

          <Takeaway>
            A ⊗ B is the block matrix with blocks A[i][j] · B. A one-qubit gate G
            on the first of two qubits is G ⊗ I; on the second it is I ⊗ G.
          </Takeaway>

          <Trap
            claim="X on the first qubit is just X; there is no need for a 4 × 4 matrix."
            truth="The state of two qubits is a column of four, and only a 4 × 4 matrix acts on it. X ⊗ I is that matrix. It says what happens to the second qubit too: nothing."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="In X ⊗ I, what is the entry in row 0 and column 2 (counting from 0)?"
          answer="1. Row 0 and column 2 lie in the top right block, which is X01 · I = 1 · I, and that block's top left entry is 1."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-mixed-product') && (
      <Part
        id="part-mixed-product"
        index={4}
        eyebrow="The product rule"
        title="Gates on separate qubits act one at a time"
        lede="Do you have to build the whole 4 × 4 matrix to apply gates on different qubits? No. Multiplying A ⊗ B into a product state gives the same column as acting on each qubit first and combining after."
      >
        <Split>
        <div>
        <Prose>
          <p>
            The rule that makes tensor products useful is called the mixed
            product rule. For a matrix acting on a state:
          </p>
          <MathText value="(A \otimes B)\,(|a\rangle \otimes |b\rangle) \;=\; A|a\rangle \otimes B|b\rangle" display />
          <p>
            You can check it entry by entry. The entry of the left side with
            label xy is a sum over the inputs x′y′ of A[x][x′] B[y][y′] a[x′] b[y′].
            That sum splits into (A|a⟩)[x] times (B|b⟩)[y], which is the entry
            of the right side with label xy.
          </p>
          <p>
            The same check gives the rule for two gates in a row:
          </p>
          <MathText value="(A \otimes B)\,(C \otimes D) \;=\; AC \otimes BD" display />
          <p>
            This is why a circuit diagram can draw gates on separate wires
            independently. Matrices act from right to left, so X on the first
            qubit followed by H on the second is (I ⊗ H)(X ⊗ I) = X ⊗ H. The
            other order, (X ⊗ I)(I ⊗ H), gives X ⊗ H too.
          </p>
          <p>
            Not every two-qubit gate splits like this. CNOT flips the second
            qubit only when the first is 1, so what happens to the second
            depends on the first. There are no A and B with CNOT = A ⊗ B. The
            proof: A ⊗ B sends a product state to a product state, by the rule
            above. CNOT sends the product |+⟩ ⊗ |0⟩ to (|00⟩ + |11⟩)/√2, and
            the worked example shows that is not a product.
          </p>
          <p>
            Fig. 4 opens on the first line of the worked example below: A = X,
            B = H, and both inputs |0⟩. Both sets of bars read 0.707 on |10⟩
            and |11⟩, and Largest difference reads 0.000. Pick other gates and
            inputs, and predict whether the two sides can ever disagree; the
            difference stays 0.000. Then choose Gate CNOT with |a⟩ = |+⟩ and
            |b⟩ = |0⟩. The bars read 0.707 on |00⟩ and |11⟩, the factor test
            of the output reads 0.500, and Output is a product state reads
            no: the rest of the worked example, done by the figure.
          </p>
        </Prose>

        <Worked
          title="(X ⊗ H) on |00⟩, and CNOT on |+⟩|0⟩"
          question="Compute (X ⊗ H)|00⟩ with the product rule. Then show that (0.707, 0, 0, 0.707), the output of CNOT on |+⟩|0⟩, is not (a, b) ⊗ (c, d) for any numbers."
          steps={[
            { do: '(X ⊗ H)(|0⟩ ⊗ |0⟩) = X|0⟩ ⊗ H|0⟩ = |1⟩ ⊗ |+⟩ = (0, 0, 0.707, 0.707).', why: 'The product rule, then part 01.' },
            { do: 'Suppose (ac, ad, bc, bd) = (0.707, 0, 0, 0.707). Then ac ≠ 0, so a ≠ 0 and c ≠ 0.', why: 'A product of two numbers is nonzero only if both are.' },
            { do: 'Also bd ≠ 0, so b ≠ 0 and d ≠ 0.', why: 'Same reason.' },
            { do: 'Then ad ≠ 0, but the 01 entry is 0. Contradiction.', why: 'a and d are both nonzero.' },
          ]}
          answer={<p>(X ⊗ H)|00⟩ = (0, 0, 0.707, 0.707). The Bell state (0.707, 0, 0, 0.707) has no factors, so CNOT is not A ⊗ B for any one-qubit A and B.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="rule"
            label="Both sides of the rule"
            caption="Pick gates A and B and input states |a⟩ and |b⟩. The left bars are the 4 × 4 matrix A ⊗ B times the column |a⟩ ⊗ |b⟩. The right bars apply each gate to its own qubit and combine after. They always agree. Switch to CNOT with inputs |+⟩ and |0⟩: the output fails the factor test of part 06, so no pair of one-qubit gates could have made it."
          >
            <TensorRule />
          </Figure>

          <Takeaway>
            (A ⊗ B)(|a⟩ ⊗ |b⟩) = A|a⟩ ⊗ B|b⟩ and (A ⊗ B)(C ⊗ D) = AC ⊗ BD.
            Gates on different qubits act independently. CNOT is not a tensor
            product.
          </Takeaway>

          <Trap
            claim="(A ⊗ B)(C ⊗ D) = AC ⊗ BD means the order of gates never matters."
            truth="It means gates on different qubits can be reordered. Two gates on the same qubit still multiply in order: AC is not CA in general."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Use the product rule to compute (H ⊗ H)|00⟩."
          answer="H|0⟩ ⊗ H|0⟩ = |+⟩ ⊗ |+⟩ = (0.707 × 0.707, ...) = (0.5, 0.5, 0.5, 0.5): an equal amplitude of 0.5 on every label."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-product-states') && (
      <Part
        id="part-product-states"
        index={5}
        eyebrow="Product states"
        title="Most two-qubit states are not products"
        lede="Can every two-qubit state be split into one qubit's state tensored with the other's? The ones that can are called product states. Most cannot."
      >
        <Split>
        <div>
        <Prose>
          <p>
            A two-qubit state is a product state when it equals (a, b) ⊗ (c, d)
            for some one-qubit states (a, b) and (c, d). Then each qubit has
            its own state, and describing the pair takes only the two short
            columns.
          </p>
          <p>
            Every two-qubit state is some column (α00, α01, α10, α11) whose
            squared sizes add to 1. Here α00 (alpha zero zero) is the amplitude
            of the label 00, and so on. The question is whether that column
            can be split.
          </p>
          <p>
            Look at two families of states that depend on an angle θ. The first
            mixes |00⟩ and |01⟩: cos θ|00⟩ + sin θ|01⟩. That is |0⟩ ⊗ (cos θ, sin θ)
            for every θ, a product state each time. The second mixes |00⟩ and
            |11⟩: cos θ|00⟩ + sin θ|11⟩. This one is a product only at θ = 0°,
            90° and 180°, where it is |00⟩, |11⟩ and −|00⟩. At every other angle it
            cannot be split, by the same argument as the Bell state in part 04.
          </p>
          <p>
            A state that is not a product state is called entangled. The
            second family is entangled almost everywhere. That is typical:
            pick four amplitudes at random and the result is almost never a
            product. Part 06 gives the exact test.
          </p>
          <p>
            Fig. 5 opens on cos θ|00⟩ + sin θ|11⟩ at θ = 30°: the bars read
            0.866 and 0.500, the factor test value of part 06 reads 0.433, and
            Product state reads no. Predict where the curve touches zero, then
            drag Angle θ: the value reads 0.000, and Product state yes, only
            at 0°, 90° and 180°. Choose Mix |00⟩ and |01⟩ and drag again. The
            value never leaves 0.000.
          </p>
          <p>
            The entangled states are what <LessonLink id="entanglement" />{' '}
            puts to work. To check the worked example below on a figure,
            press the preset |+⟩|+⟩ on Fig. 6 in the next part.
          </p>
        </Prose>

        <Worked
          title="Is (½, ½, ½, ½) a product?"
          question="Find one-qubit states (a, b) and (c, d) whose tensor product is (0.5, 0.5, 0.5, 0.5), if they exist."
          steps={[
            { do: 'Try (a, b) = (c, d) = |+⟩ = (0.707, 0.707).', why: 'Every entry is the same, so try equal factors.' },
            { do: 'ac = ad = bc = bd = 0.707 × 0.707 = 0.5.', why: 'Part 01.' },
          ]}
          answer={<p>(½, ½, ½, ½) = |+⟩ ⊗ |+⟩, a product state. Each qubit is in |+⟩ on its own.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="family"
            label="Two families, one test value"
            caption="Choose which two labels to mix and drag θ. The bars are the four amplitudes; the curve is the factor test value α00 α11 − α01 α10 of part 06, which is zero exactly for product states. Mixing |00⟩ and |01⟩ keeps it at zero for every θ. Mixing |00⟩ and |11⟩ gives ½ sin 2θ, zero only at 0°, 90° and 180°: 0.433 at 30°."
          >
            <TensorFamily />
          </Figure>

          <Takeaway>
            A product state is (a, b) ⊗ (c, d). A state that is not a product
            state is entangled, and most two-qubit states are entangled.
          </Takeaway>

          <Trap
            claim="A state with all four amplitudes nonzero must be entangled."
            truth="(½, ½, ½, ½) has all four nonzero and is |+⟩ ⊗ |+⟩. What matters is how the four numbers relate to each other, which part 06 makes exact."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Is cos θ|00⟩ + sin θ|10⟩ a product state for every θ? If so, what are the factors?"
          answer="Yes. It is (cos θ, sin θ) ⊗ |0⟩: the first qubit carries the angle and the second is always 0. The entries are (cos θ × 1, cos θ × 0, sin θ × 1, sin θ × 0)."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-schmidt-test') && (
      <Part
        id="part-schmidt-test"
        index={6}
        eyebrow="The factor test"
        title="One number says whether a state factors"
        lede="Is there a quick test for whether four amplitudes factor, without hunting for the factors? Yes. One number built from them is zero for every product state and nonzero for every entangled state."
      >
        <Split>
        <div>
        <Prose>
          <p>
            Write the four amplitudes as two rows: (α00, α01) for first qubit
            0, and (α10, α11) for first qubit 1. The factor test value is
          </p>
          <MathText value="\alpha_{00}\,\alpha_{11} \;-\; \alpha_{01}\,\alpha_{10}" display />
          <p>
            The claim: the state is a product state exactly when this number
            is 0. There are two directions to prove.
          </p>
          <p>
            Product gives zero. If the state is (ac, ad, bc, bd), the value is
            ac · bd − ad · bc = abcd − abcd = 0.
          </p>
          <p>
            Zero gives a product. Suppose α00 α11 = α01 α10. If the first row is
            all zeros, the state is (0, 1) ⊗ (α10, α11), done. Otherwise take
            (c, d) = (α00, α01), the first row. If α00 ≠ 0, set b = α10 / α00.
            Then b·α00 = α10, and b·α01 = α10 α01 / α00 = α00 α11 / α00 = α11, so
            the second row is b times the first. If α00 = 0, then α01 ≠ 0, and
            the test says α01 α10 = 0, so α10 = 0; set b = α11 / α01. Either way
            the state is (1, b) ⊗ (c, d), and dividing both factors by their
            lengths makes them proper states.
          </p>
          <p>
            The Bell state (|00⟩ + |11⟩)/√2 gives 0.707 × 0.707 − 0 × 0 = ½,
            not 0, so it is entangled. The <LessonLink id="entanglement" />{' '}
            lesson shows what that means when the qubits are measured.
          </p>
          <p>
            Fig. 6 opens on the first state of the worked example below,
            (0.36, 0.48, 0.48, 0.64). It reads 0.000, the verdict factors,
            and the factors (0.600, 0.800) ⊗ (0.600, 0.800). Guess what
            changing one sign does, then drag α11 to −0.64: the value reads
            −0.461 and the verdict turns to does not factor. Press Bell Φ+ for
            0.500, and ½, ½, ½, −½ for the −0.500 at the end of the worked
            example.
          </p>
        </Prose>

        <Worked
          title="Test, then factor"
          question="Test (0.36, 0.48, 0.48, 0.64) and, if it factors, find the factors. Then test (½, ½, ½, −½)."
          steps={[
            { do: '0.36 × 0.64 − 0.48 × 0.48 = 0.2304 − 0.2304 = 0.', why: 'The factor test value.' },
            { do: 'The rows are (0.36, 0.48) and (0.48, 0.64). Both are multiples of (0.6, 0.8): 0.6 times it and 0.8 times it.', why: 'The proof says each row is a multiple of one vector.' },
            { do: 'So the state is (0.6, 0.8) ⊗ (0.6, 0.8).', why: 'The multiples form the first factor.' },
            { do: '(½, ½, ½, −½): ½ × (−½) − ½ × ½ = −½.', why: 'Not zero.' },
          ]}
          answer={<p>(0.36, 0.48, 0.48, 0.64) = (0.6, 0.8) ⊗ (0.6, 0.8). (½, ½, ½, −½) gives −½ and is entangled, even though every amplitude has the same size.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="factor"
            label="The factor test on any four amplitudes"
            caption="Choose a preset or set the four amplitudes yourself; the figure scales them to length 1. The readout gives α00 α11 − α01 α10. When it is zero the figure splits the state into its two factors, using a nonzero row as the second qubit. The Bell state gives 0.500 and does not factor; (0.36, 0.48, 0.48, 0.64) gives 0 and splits into (0.6, 0.8) ⊗ (0.6, 0.8)."
          >
            <TensorFactor />
          </Figure>

          <RealWorld title="How entangled, not only whether">
            The size of the same number measures how entangled a state is.
            Twice its size, 2|α00 α11 − α01 α10|, is called the concurrence of
            the state (Wootters, 1998): 0 for a product state, 1 for a Bell
            state. For three or more qubits a single number is no longer
            enough.
          </RealWorld>

          <Takeaway>
            A two-qubit state factors exactly when α00 α11 − α01 α10 = 0. The
            Bell state gives ½, so it is entangled.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="Compute the factor test value for (0, 0.707, 0.707, 0), the state (|01⟩ + |10⟩)/√2."
          answer="0 × 0 − 0.707 × 0.707 = −0.5. Not zero, so this state is entangled too. It is another of the four Bell states."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-ordering') && (
      <Part
        id="part-ordering"
        index={7}
        eyebrow="Ordering"
        title="Which qubit is written first"
        lede="A textbook and a simulator give different columns for the same two qubits. Which one is wrong? Neither: they write the qubits in opposite orders, and this app follows Qiskit."
      >
        <Split>
        <div>
        <Prose>
          <p>
            So far the first qubit was written on the left. With qubits named
            q0 and q1, most textbooks put q0 on the left: the label xy means
            q0 = x and q1 = y, and the column is |q0⟩ ⊗ |q1⟩.
          </p>
          <p>
            Qiskit, IBM's software for quantum programs, does the reverse. It
            puts q0 on the right: the label xy means q1 = x and q0 = y, and
            the column is |q1⟩ ⊗ |q0⟩. This is called little-endian order,
            because the lowest-numbered qubit is the last, least significant
            digit of the binary label.
          </p>
          <p>
            This app's simulator uses Qiskit's order. It stores qubit q as bit
            q of the position in the column, so q0 decides whether the
            position is even or odd. To write the label of position i on n
            qubits, it writes bit n − 1 of i first and bit 0 last. So q0 is the
            rightmost character of every label in the sandbox and in the lesson simulators.
          </p>
          <p>
            Neither order is wrong. Both describe the same physical state, but
            the list of four amplitudes is different, and so is the 4 × 4
            matrix of a gate: X on q0 is X ⊗ I in the textbook order and I ⊗ X in
            Qiskit's. When you compare a book with a program, check the order
            first.
          </p>
          <p>
            Here is how parts 01 to 06 map onto the app. Its circuit tools draw
            q0 as the top wire, but q0 is the right character of a label. So on
            two qubits, the "first qubit" of this chapter, the left character,
            is q1, the second wire. X ⊗ I from part 03 is X on q1, and the
            CNOT of part 04, controlled by the first qubit, is a CNOT with
            control q1 and target q0.
          </p>
          <p>
            Fig. 7 opens on the worked example below: q0 = |+⟩ and q1 = |1⟩ in
            the textbook order, and Nonzero labels reads 01, 11. Predict the
            labels in the other order, then choose Qiskit (q0 right). Nonzero
            labels now reads 10, 11, and Left character changes from q0 to
            q1. The bars move; the qubits do not.
          </p>
        </Prose>

        <Worked
          title="q0 in |+⟩, q1 in |1⟩, both ways"
          question="Write the column for q0 = |+⟩ and q1 = |1⟩ in the textbook order and in Qiskit's order."
          steps={[
            { do: 'Textbook: |+⟩ ⊗ |1⟩ = (0.707 × 0, 0.707 × 1, 0.707 × 0, 0.707 × 1) = (0, 0.707, 0, 0.707).', why: 'q0 first.' },
            { do: 'Nonzero labels 01 and 11: q1 is 1 in both, and q0 takes both values.', why: 'The right character is q1.' },
            { do: 'Qiskit: |1⟩ ⊗ |+⟩ = (0, 0, 0.707, 0.707).', why: 'q1 first.' },
            { do: 'Nonzero labels 10 and 11: the left character is q1, always 1.', why: 'q0 is the right character.' },
          ]}
          answer={<p>Textbook (0, 0.707, 0, 0.707) on 01 and 11; Qiskit (0, 0, 0.707, 0.707) on 10 and 11. Same state, different columns.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="order"
            label="One state, two orders"
            caption="Choose a state for q0 and one for q1, then switch the order. The physical state does not change, but the column does: the labels 01 and 10 swap meaning. With q0 = |+⟩ and q1 = |1⟩ the textbook column has 0.707 on 01 and 11; Qiskit's has 0.707 on 10 and 11."
          >
            <TensorOrdering />
          </Figure>

          <Takeaway>
            Textbooks write |q0 q1⟩; Qiskit and this app write |q1 q0⟩, so q0 is
            the rightmost character of a label. X on q0 is X ⊗ I in one order
            and I ⊗ X in the other.
          </Takeaway>

          <Trap
            claim="If the simulator says the outcome 01 is likely, q0 was 0 and q1 was 1."
            truth="In this app q0 is the rightmost character, so 01 means q1 = 0 and q0 = 1. Reading it the textbook way swaps the two qubits."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="In this app, a three-qubit outcome reads 100. Which qubit is 1?"
          answer="q2. The label is written from the highest qubit down, q2 q1 q0, so the leftmost 1 belongs to q2, and q1 and q0 are 0."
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
        lede="Where does each claim of the chapter come from? Seven claims, each next to the rule or the figure that supports it."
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
            Columns and matrices for many qubits are tensor products of the
            ones for single qubits, until entanglement: a state whose factor
            test is not zero has no single-qubit pieces.
          </Takeaway>

          <SelfCheck
            question="In one sentence: what does α00 α11 − α01 α10 = 0 tell you about a two-qubit state?"
            answer="That the state is a product state, one qubit's state tensored with the other's, so each qubit has a state of its own."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below builds products of two states, tests any four amplitudes, and shows the 4 × 4 matrix of a gate on either qubit in either order. Next in the course is <LessonLink id="probability_for_quantum" />, and the capstone, the <Link to="/projects/statevector-simulator-from-scratch" className="lesson-link">statevector simulator project</Link>, applies gates with exactly these tensor products.</>}
        settled={[
          'Compute (a, b) ⊗ (c, d) and label the entries 00 to 11.',
          'Count the 2ⁿ amplitudes of n qubits.',
          'Write G ⊗ I and I ⊗ G as 4 × 4 block matrices.',
          'Use the product rule, and explain why CNOT is not a tensor product.',
          'Test whether a two-qubit state factors, and find its factors.',
          'Read labels in the textbook order and in Qiskit\'s.',
        ]}
        deferred={[
          {
            k: 'Entanglement in use',
            v: <>What an entangled state does when it is measured, and the gates that make one, are the subject of <LessonLink id="entanglement" /> and <LessonLink id="multi_qubit_system" />.</>,
          },
          {
            k: 'More than two qubits',
            v: 'The factor test here is for two qubits. For three or more, a state can factor in some groupings and not others, and the tool for that is the Schmidt decomposition, which needs the singular value decomposition of a matrix.',
          },
          {
            k: 'Further reading',
            v: 'Nielsen and Chuang, Quantum Computation and Quantum Information: section 2.1.7, on tensor products. Arfken and Weber, Mathematical Methods for Physicists: the chapter on determinants and matrices, where the same operation on matrices is called the direct product.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

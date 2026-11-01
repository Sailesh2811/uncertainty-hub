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
  Trap,
  Takeaway,
  Worked,
  SelfCheck,
  ChapterExit,
  Split,
  Rail,
} from './Chapter.jsx'
import { useChapterPage } from './useChapterPage.js'
import MatRowByRow from './figures/MatRowByRow.jsx'
import MatTwoOrders from './figures/MatTwoOrders.jsx'
import MatAdjoint from './figures/MatAdjoint.jsx'
import MatUnitaryCircle from './figures/MatUnitaryCircle.jsx'
import MatEigenDirections from './figures/MatEigenDirections.jsx'
import MatExpectation from './figures/MatExpectation.jsx'
import MatPauliTable from './figures/MatPauliTable.jsx'
import './chapters.css'

/**
 * Matrices and operators, the third lesson of QTM 01, Mathematical Methods
 * for Quantum Technologies (the course once called the Mathematical Toolkit).
 *
 * The lesson before it built kets, inner products and the Born rule. This
 * one adds the things that act on kets: a 2 × 2 matrix times a column, the
 * product of two matrices and why its order matters, the adjoint, unitary
 * matrices (gates) and Hermitian matrices (observables), eigenvalues, the
 * expectation value, and the commutator.
 *
 * Eight parts on four pages:
 *
 *  - 01 a matrix on a column, row by row; X|0⟩ = |1⟩.
 *  - 02 matrix products; the rightmost acts first; XZ = −ZX.
 *  - 03 transpose and adjoint; Hermitian; the Paulis are Hermitian.
 *  - 04 unitaries keep lengths; the inverse of a gate is its adjoint.
 *  - 05 eigenvalues from the characteristic equation; eigenvectors of Z, X.
 *  - 06 observables; ⟨ψ|A|ψ⟩ = Σ λ p, worked for Z; functions of a matrix
 *       through its eigenvalues, and the exponential e^{−iHt}.
 *  - 07 commutators; the Pauli table; no state has definite X and Z.
 *  - 08 the chapter on one page.
 *
 * Every number comes from lib/toolkit/matricesAndOperators.js, and the chapter
 * test pins the worked examples against it.
 */

const FIGURES = ['rows', 'orders', 'adjoint', 'circle', 'eigen', 'expect', 'pauli']

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="complex_numbers" /> and <LessonLink id="vectors_and_kets" />: complex numbers, conjugates, kets, inner products and the Born rule.</> },
  { k: 'Figures', v: '7, each computed from the matrices it shows' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'A matrix times a column: entry i of the answer is row i of the matrix times the column, entry by entry, added up.', rests: 'X(α, β) = (β, α), so X|0⟩ = |1⟩. H(0.6, 0.8) = (0.990, −0.141) (Fig. 1).' },
  { claim: 'In a product AB, B acts first. A circuit is read left to right, its matrix right to left.', rests: 'Z then H is HZ. XZ and ZX differ by a sign (Fig. 2).' },
  { claim: 'The adjoint A† is the transpose with every entry conjugated. A matrix with A† = A is Hermitian.', rests: 'X, Y and Z are Hermitian; S and T are not (Fig. 3).' },
  { claim: 'A unitary U has U†U = I. It keeps every length, so probabilities still add to 1, and its inverse is U†.', rests: 'The circle maps to itself under a unitary and to an ellipse under a stretch (Fig. 4).' },
  { claim: 'An eigenvector only gets scaled: Av = λv. The eigenvalues of a 2 × 2 solve λ² − (tr A)λ + det A = 0.', rests: 'The matrix with rows (2, 1) and (1, 2) has 3 and 1; H has +1 and −1 (Fig. 5).' },
  { claim: 'An observable is a Hermitian matrix. Its eigenvalues are the possible readings and ⟨ψ|A|ψ⟩ = Σ λ p is their average.', rests: '⟨Z⟩ = 0.36 − 0.64 = −0.28 for 0.6|0⟩ + 0.8|1⟩ (Fig. 6).' },
  { claim: '[A, B] = AB − BA. Two different Paulis from X, Y and Z never commute, and no state has a definite X value and a definite Z value together.', rests: 'XY = iZ, YX = −iZ, [X, Z] = −2iY (Fig. 7).' },
]

export default function MatricesAndOperatorsChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('matrices_and_operators', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="matrices_and_operators"
        title="Matrices and Operators"
        lede="A gate is a matrix that turns one ket into another, and a measurement is described by a matrix too. This lesson teaches the matrix arithmetic every later lesson uses, on 2 × 2 matrices you can check by hand."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Multiply a 2 × 2 matrix by a column and by another matrix, in the right order.</li>
            <li>Take the adjoint of a matrix and say whether it is Hermitian.</li>
            <li>Check that a gate is unitary, and write down its inverse.</li>
            <li>Find the eigenvalues and eigenvectors of a 2 × 2 matrix.</li>
            <li>Compute an expectation value two ways and see that they agree.</li>
            <li>Compute a commutator and say what a nonzero one means.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-matrix-vector') && (
      <Part
        id="part-matrix-vector"
        index={1}
        eyebrow="Matrix on a vector"
        title="A matrix turns one column into another"
        lede="What happens when a grid of four numbers meets a column of two? You get a new column of two, built one row at a time, and that is all a one-qubit gate ever does to a state."
      >
        <Split>
        <div>
        <Prose>
          <p>
            A matrix is a grid of numbers. A 2 × 2 matrix has two rows and two
            columns. Its entries may be complex numbers. We name the entries
            a, b in the top row and c, d in the bottom row.
          </p>
          <p>
            A ket of one qubit is a column (α, β), as the{' '}
            <LessonLink id="vectors_and_kets" /> lesson showed. To multiply the
            matrix by the column, take one row at a time. Multiply the first
            entry of the row by α, the second by β, and add. Row 1 gives the
            top entry of the answer, row 2 the bottom entry:
          </p>
          <MathText value="\begin{pmatrix} a & b \\ c & d \end{pmatrix} \begin{pmatrix} \alpha \\ \beta \end{pmatrix} \;=\; \begin{pmatrix} a\alpha + b\beta \\ c\alpha + d\beta \end{pmatrix}" display />
          <p>
            The X gate is the matrix with rows (0, 1) and (1, 0). Row 1 gives
            0·α + 1·β = β. Row 2 gives 1·α + 0·β = α. So X swaps the two
            entries: X(α, β) = (β, α). In particular X|0⟩ = |1⟩ and
            X|1⟩ = |0⟩. This is the bit flip of the{' '}
            <LessonLink id="single_gates" /> lesson, written as arithmetic.
          </p>
          <p>
            The Z gate has rows (1, 0) and (0, −1). It keeps α and changes the
            sign of β. Every one-qubit gate in this app is a 2 × 2 matrix used
            this way.
          </p>
          <p>
            Watch it happen in Fig. 1. It opens on X and |0⟩. Step from Row 1
            to Row 2 and read the line under the grids: Row 1 gives
            0.000 + 0.000 = 0.000, Row 2 gives 1.000, and the answer column is
            (0.000, 1.000), which is |1⟩. Now guess the sign of the bottom
            entry when H meets (0.6, 0.8). Choose H and (0.6, 0.8), step to
            Row 2, and check: 0.424 + −0.566 = −0.141. The worked example
            below is that same case, one line at a time.
          </p>
        </Prose>

        <Worked
          title="H on the column (0.6, 0.8)"
          question="H has rows (1/√2, 1/√2) and (1/√2, −1/√2). Find H(0.6, 0.8)."
          steps={[
            { do: 'Row 1: (0.6 + 0.8)/√2 = 1.4/√2 = 0.990.', why: 'Both entries of row 1 are 1/√2.' },
            { do: 'Row 2: (0.6 − 0.8)/√2 = −0.2/√2 = −0.141.', why: 'Row 2 has a minus sign on its second entry.' },
            { do: 'Squares: 0.990² = 0.980 and 0.141² = 0.020. They add to 1.000.', why: 'The Born rule: each probability is a squared magnitude.' },
          ]}
          answer={<p>H(0.6, 0.8) = (0.990, −0.141). The squared sizes still add to 1. Part 04 shows that this is no accident.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="rows"
            label="Row by row"
            caption="Choose a matrix and a column, then step between Row 1 and Row 2. The outlined row of the matrix meets the column, the two products are written out below, and their sum is the outlined entry of the answer. X swaps the entries, Z flips the sign of the second, H mixes them."
          >
            <MatRowByRow />
          </Figure>

          <Takeaway>
            Entry i of A times a column is row i of A times the column, entry
            by entry, added up. X(α, β) = (β, α) and Z(α, β) = (α, −β).
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="What is Z|1⟩, and what is X applied to 0.6|0⟩ + 0.8|1⟩?"
          answer="Z(0, 1) = (0, −1), so Z|1⟩ = −|1⟩. X swaps the entries: X(0.6, 0.8) = (0.8, 0.6), which is 0.8|0⟩ + 0.6|1⟩."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-matrix-product') && (
      <Part
        id="part-matrix-product"
        index={2}
        eyebrow="Matrix products"
        title="Two gates make one matrix; order matters"
        lede="Two gates in a row: which single matrix does the same job, and does it matter which gate goes first? Applying B and then A is the matrix AB, and in general AB and BA are different."
      >
        <Split>
        <div>
        <Prose>
          <p>
            Apply B to a ket, then apply A to the result. The ket you end with
            is A(B|ψ⟩). There is one matrix, called the product AB, that does
            both steps at once. Its entry in row i and column j is row i of A
            times column j of B:
          </p>
          <MathText value="\begin{gathered} \begin{pmatrix} a & b \\ c & d \end{pmatrix} \begin{pmatrix} e & f \\ g & h \end{pmatrix} \\ =\; \begin{pmatrix} ae + bg & af + bh \\ ce + dg & cf + dh \end{pmatrix} \end{gathered}" display />
          <p>
            In AB the matrix on the right, B, acts first. That is because B
            stands next to the ket. A circuit diagram is read left to right
            in time, so a circuit that applies Z and then H has the matrix HZ.
            Circuits are read left to right; products are read right to left.
          </p>
          <p>
            Order matters. Work out XZ: row 1 of X is (0, 1), which picks out
            row 2 of Z, (0, −1). Row 2 of X picks out row 1 of Z, (1, 0). So XZ
            has rows (0, −1) and (1, 0). The same steps give ZX with rows
            (0, 1) and (−1, 0). The two products are not equal: ZX = −XZ.
          </p>
          <p>
            Before you touch Fig. 2, predict: with A = X and B = Z, will its
            two grids match? The figure opens on that pair. AB = XZ has top
            row (0.000, −1.000), BA = ZX has top row (0.000, 1.000), and the
            note reads ZX = −XZ: the same entries with every sign flipped.
            Now choose A = Z and B = S. Both are diagonal, and the note says
            the order does not matter for this pair.
          </p>
          <p>
            For the worked example below, set A = H and B = Z. The circuit
            line reads matrix HZ, and the AB grid has rows (0.707, −0.707)
            and (0.707, 0.707). <LessonLink id="single_gates" /> works
            through the circuit H, Z, H with exactly this kind of product and
            finds that it does the job of a single X.
          </p>
        </Prose>

        <Worked
          title="The circuit Z then H"
          question="A circuit applies Z and then H. Find its matrix."
          steps={[
            { do: 'The matrix is HZ, with Z on the right because it acts first.', why: 'Circuits left to right, products right to left.' },
            { do: 'Z keeps the first column of H and flips the sign of the second. Row 1: (1/√2, −1/√2). Row 2: (1/√2, 1/√2).', why: 'Multiplying on the right by Z multiplies column 2 by −1.' },
            { do: 'Numerically: rows (0.707, −0.707) and (0.707, 0.707).', why: '1/√2 = 0.707.' },
          ]}
          answer={<p>HZ has rows (0.707, −0.707) and (0.707, 0.707). The other order, ZH, has rows (0.707, 0.707) and (−0.707, 0.707): a different matrix, so a different circuit.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="orders"
            label="One product, two orders"
            caption="Choose A and B. The circuit applies B first and A second, which is the matrix AB. The two grids show AB and BA. For X and Z every entry of BA is the negative of the entry of AB. Choose the same matrix twice, or Z and S, and the two orders agree."
          >
            <MatTwoOrders />
          </Figure>

          <Takeaway>
            AB means B first, then A. Circuits are read left to right and
            their products right to left. XZ ≠ ZX; in fact ZX = −XZ.
          </Takeaway>

          <Trap
            claim="The circuit H then Z has the matrix HZ, written in the order the gates appear."
            truth="Its matrix is ZH. The gate applied first stands next to the ket, on the right."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Multiply the worked HZ by H on the right. What is HZH?"
          answer="HZH has rows (0, 1) and (1, 0). That is X. So the circuit H, Z, H does the same thing as a single X gate."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-adjoint') && (
      <Part
        id="part-adjoint"
        index={3}
        eyebrow="The adjoint"
        title="Flip across the diagonal, then conjugate"
        lede="How do you turn a matrix around, the way a ket turns into a bra? Flip it across its diagonal and conjugate every entry. A matrix that comes back unchanged is called Hermitian."
      >
        <Split>
        <div>
        <Prose>
          <p>
            The transpose of A, written Aᵀ, swaps rows and columns. Row 1
            becomes column 1. The entries on the main diagonal (top left to
            bottom right) stay put, and b and c trade places.
          </p>
          <p>
            The adjoint, written A† and read "A dagger", is the transpose with
            every entry conjugated. The conjugate of a complex number x + iy is
            x − iy, as in the <LessonLink id="complex_numbers" /> lesson:
          </p>
          <MathText value="A = \begin{pmatrix} a & b \\ c & d \end{pmatrix} \quad\Longrightarrow\quad A^\dagger = \begin{pmatrix} a^{*} & c^{*} \\ b^{*} & d^{*} \end{pmatrix}" display />
          <p>
            You have met the adjoint already. The bra ⟨ψ| is the adjoint of
            the ket |ψ⟩: a column turned into a row with its entries
            conjugated. One more rule: the adjoint of a product reverses the
            order, (AB)† = B†A†.
          </p>
          <p>
            A matrix is Hermitian when A† = A. On the diagonal that forces
            a = a*, so the diagonal entries are real. Off the diagonal it
            forces c = b*. The Pauli matrices X, Y and Z are all Hermitian.
            Y has rows (0, −i) and (i, 0): its transpose has rows (0, i) and
            (−i, 0), and conjugating gives back (0, −i) and (i, 0).
          </p>
          <p>
            Fig. 3 opens on M, the matrix of the worked example below. Guess
            which entry changes between the two stages, then check. Choose
            Transpose: the 2i moves to the bottom left and reads 2.000i.
            Choose A† (then conjugate): it becomes −2.000i, and nothing else
            moves, because 2i is the only entry with an imaginary part. The
            note reads M† differs from M: M is not Hermitian. Now choose Y,
            and the note reads Y† = Y.
          </p>
          <p>
            Part 06 leans on this test: every quantity you can measure is
            described by a Hermitian matrix.
          </p>
        </Prose>

        <Worked
          title="The adjoint of M"
          question="M has rows (1, 2i) and (3, 4). Find M† and say whether M is Hermitian."
          steps={[
            { do: 'Transpose: rows (1, 3) and (2i, 4).', why: 'b = 2i and c = 3 trade places.' },
            { do: 'Conjugate: rows (1, 3) and (−2i, 4).', why: 'Only 2i has an imaginary part; its conjugate is −2i.' },
            { do: 'Compare: M has 2i top right, M† has 3. They differ.', why: 'Hermitian needs M† = M entry by entry.' },
          ]}
          answer={<p>M† has rows (1, 3) and (−2i, 4). M is not Hermitian. For it to be, its top right entry would have to be the conjugate of its bottom left entry.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="adjoint"
            label="The adjoint as flip and conjugate"
            caption="Choose a matrix and a stage. Transpose flips the grid across its main diagonal. A† then conjugates each entry, changing the sign of every imaginary part. The note says whether A† equals A. Y and H are Hermitian. The sample matrix M, S and T are not."
          >
            <MatAdjoint />
          </Figure>

          <Takeaway>
            A† is the transpose with every entry conjugated. A is Hermitian
            when A† = A: real diagonal, and opposite entries conjugate to each
            other. X, Y and Z are Hermitian.
          </Takeaway>

          <Trap
            claim="A Hermitian matrix has real entries."
            truth="Y is Hermitian and its off-diagonal entries are −i and i. What must be real is the diagonal. A real matrix can also fail: a turn of the plane by 90°, rows (0, −1) and (1, 0), is not Hermitian."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="S has rows (1, 0) and (0, i). What is S†, and is S Hermitian?"
          answer="S is diagonal, so the transpose changes nothing, and conjugating gives rows (1, 0) and (0, −i). Since −i ≠ i, S† ≠ S and S is not Hermitian."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-unitary') && (
      <Part
        id="part-unitary"
        index={4}
        eyebrow="Unitaries"
        title="Gates keep lengths, so probabilities sum to 1"
        lede="What stops a gate from turning a valid state into one whose probabilities no longer add to 1? The gate must be unitary: its adjoint undoes it, U†U = I. Every quantum gate is unitary."
      >
        <Split>
        <div>
        <Prose>
          <p>
            The identity matrix I has rows (1, 0) and (0, 1). It leaves every
            column unchanged. A matrix U is unitary when
          </p>
          <MathText value="U^\dagger U \;=\; I" display />
          <p>
            Why this matters: the squared length of a ket is ⟨ψ|ψ⟩, and by the
            Born rule it is the sum of the outcome probabilities, which must be
            1. After the gate the ket is U|ψ⟩, its bra is ⟨ψ|U†, and
          </p>
          <MathText value="\langle\psi|U^\dagger U|\psi\rangle \;=\; \langle\psi|\psi\rangle \;=\; 1" display />
          <p>
            So a unitary keeps every length, and the probabilities after the
            gate still add to 1. A matrix that is not unitary would turn a
            valid state into one whose probabilities add to something else.
          </p>
          <p>
            A quick test: U is unitary exactly when its columns have length 1
            and are orthogonal to each other (their inner product is 0).
            For a square matrix U†U = I also gives UU† = I, which is how the{' '}
            <LessonLink id="single_gates" /> lesson writes the condition. H, X, Y, Z, S and T all pass.
            Because U†U = I, the inverse of a gate (the gate that undoes it)
            is its adjoint. X, Y, Z and H are Hermitian as well, so each is
            its own inverse. S is not: its inverse is S†, with rows (1, 0) and
            (0, −i). This is why every gate in{' '}
            <LessonLink id="single_gates" /> can be undone.
          </p>
          <p>
            See what the condition protects in Fig. 4. Predict first: which
            of its six matrices will pull the shaded shape off the dashed
            circle? The figure opens on Turn 30°, with |Av| = 1.000 and
            U†U = I: yes. Click H, X and Z in turn, and the shape stays on the
            circle. Then click Stretch. The circle squashes into an ellipse,
            |Av| reads 0.866 at the opening angle of 60°, and U†U = I reads
            no. Drag the arrow angle θ to 0° and |Av| grows to 1.500; at 90°
            it shrinks to 0.500.
          </p>
        </Prose>

        <Worked
          title="Checking a gate by its columns"
          question="U has rows (1/√2, 1/√2) and (i/√2, −i/√2). Is it unitary?"
          steps={[
            { do: 'Column 1 is (1, i)/√2. Its squared length is (|1|² + |i|²)/2 = 1.', why: 'Sizes squared, not entries squared.' },
            { do: 'Column 2 is (1, −i)/√2. Its squared length is also 1.', why: '|−i|² = 1.' },
            { do: 'Their inner product: (1·1 + (−i)(−i))/2 = (1 + i²)/2 = 0.', why: 'Conjugate the first column: i becomes −i.' },
          ]}
          answer={<p>Both columns have length 1 and they are orthogonal, so U†U = I and U is unitary. Forgetting the conjugate would give (1 + i·(−i))/2 = 1 and the wrong verdict.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="circle"
            label="A unitary keeps the circle"
            caption="The dashed circle is every unit arrow (cos θ, sin θ). The shaded shape is where the chosen matrix sends all of them, and the two arrows show one input v and its image Av. A turn by 30°, H, X and Z send the circle onto itself, so |Av| stays 1.000. The stretch and the shear turn it into an ellipse and lengths change."
          >
            <MatUnitaryCircle />
          </Figure>

          <Takeaway>
            U is unitary when U†U = I. It keeps every length, so probabilities
            still add to 1, and its inverse is U†. Every gate is unitary.
          </Takeaway>

          <Trap
            claim="Unitary and Hermitian are the same thing."
            truth="S is unitary and not Hermitian. The stretch with rows (2, 0) and (0, 1) is Hermitian and not unitary. X, Y, Z and H happen to be both."
          />
        </Rail>
        </Split>

        <SelfCheck
          question={<>T has rows (1, 0) and (0, e<sup>iπ/4</sup>). What undoes T, and what is T times T?</>}
          answer={<>T† undoes it: rows (1, 0) and (0, e<sup>−iπ/4</sup>). T times T multiplies the bottom entry by e<sup>iπ/4</sup> twice, giving e<sup>iπ/2</sup> = i, so TT = S.</>}
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-eigen') && (
      <Part
        id="part-eigen"
        index={5}
        eyebrow="Eigenvectors"
        title="Some vectors are only scaled"
        lede="Which arrows does a matrix leave pointing along their own line? Those are its eigenvectors: the matrix only multiplies them by a number, called the eigenvalue."
      >
        <Split>
        <div>
        <Prose>
          <p>
            Most vectors change direction when a matrix acts on them. A few do
            not. A nonzero vector v is an eigenvector of A when
          </p>
          <MathText value="A\,v \;=\; \lambda\, v" display />
          <p>
            for some number λ (lambda), called the eigenvalue. λ may be
            negative or complex. Z|0⟩ = |0⟩ and Z|1⟩ = −|1⟩, so |0⟩ and |1⟩ are
            eigenvectors of Z with eigenvalues +1 and −1. An eigenvector that
            is a quantum state is also called an eigenstate.
          </p>
          <p>
            To find the eigenvalues of a 2 × 2 without guessing, use two
            numbers: the trace, tr A = a + d (the sum of the diagonal), and the
            determinant, det A = ad − bc. The eigenvalues are the solutions of
            the characteristic equation
          </p>
          <MathText value="\lambda^2 - (\operatorname{tr} A)\,\lambda + \det A \;=\; 0" display />
          <p>
            For the matrix with rows (2, 1) and (1, 2): tr = 4, det = 3, so
            λ² − 4λ + 3 = 0 and λ = 3 or 1. For X: tr = 0, det = −1, so
            λ² = 1 and λ = ±1. To find an eigenvector, put λ back into
            Av = λv and solve. For X the eigenvectors are |+⟩ = (1, 1)/√2 with
            +1 and |−⟩ = (1, −1)/√2 with −1. The{' '}
            <LessonLink id="measurement" /> lesson measures in exactly these
            two bases.
          </p>
          <p>
            Fig. 5 opens on the matrix with rows (2, 1) and (1, 2), arrow at
            20°, and the note reads that Av points along a different line.
            Guess where the arrow must sit for Av to stay on its line, then
            drag the arrow angle θ there. At 45° the note reads Av = 3.000 v,
            eigenvalue 3.000; at 135° it reads 1.000. Then choose Turn 90°:
            no dashed line appears, and the eigenvalues read 1.000i and
            −1.000i.
          </p>
          <p>
            For the worked example below, choose H and set θ to 22.5°. The
            note reads Av = 1.000 v: that arrow is the eigenvector the example
            finds by hand.
          </p>
        </Prose>

        <Worked
          title="The eigenvalues and an eigenvector of H"
          question="H has rows (1/√2, 1/√2) and (1/√2, −1/√2). Find its eigenvalues and the eigenvector for +1."
          steps={[
            { do: 'tr H = 1/√2 − 1/√2 = 0. det H = −1/2 − 1/2 = −1.', why: 'ad − bc.' },
            { do: 'λ² − 0·λ − 1 = 0, so λ = +1 or −1.', why: 'The characteristic equation.' },
            { do: 'For λ = 1, row 1 of Hv = v gives (x + y)/√2 = x, so y = (√2 − 1)x = 0.414x.', why: 'Row 2 gives the same condition.' },
            { do: 'Scale to length 1: v = (0.924, 0.383), the unit arrow at 22.5°.', why: '0.414 = tan 22.5°.' },
          ]}
          answer={<p>H has eigenvalues +1 and −1. The eigenvector for +1 is (0.924, 0.383), at 22.5°, halfway between |0⟩ and |+⟩. The one for −1 is (0.383, −0.924), at right angles to it.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="eigen"
            label="Directions that are only stretched"
            caption="Turn the arrow v with the slider and watch Av. Usually Av points along a new line. On a dashed line, an eigenvector, Av lies on the same line as v and the note gives the stretch λ. For rows (2, 1) and (1, 2) the dashed lines are at 45° (λ = 3) and 135° (λ = 1). A turn by 90° has no dashed line: its eigenvalues are i and −i."
          >
            <MatEigenDirections />
          </Figure>

          <Takeaway>
            Av = λv. The eigenvalues of a 2 × 2 solve
            λ² − (tr&nbsp;A)λ + det&nbsp;A = 0. Z has eigenvectors |0⟩, |1⟩
            and X has |+⟩, |−⟩, with eigenvalues +1 and −1.
          </Takeaway>

          <Trap
            claim="A matrix with real entries has real eigenvalues."
            truth="The turn by 90°, rows (0, −1) and (1, 0), has tr = 0 and det = 1, so λ² + 1 = 0 and λ = ±i. No real arrow keeps its direction under a quarter turn."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="What are the eigenvalues of S, with rows (1, 0) and (0, i)?"
          answer="S is diagonal, so |0⟩ and |1⟩ are eigenvectors and the eigenvalues are the diagonal entries, 1 and i. The characteristic equation agrees: tr = 1 + i and det = i, and λ² − (1 + i)λ + i = (λ − 1)(λ − i)."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-spectral') && (
      <Part
        id="part-spectral"
        index={6}
        eyebrow="Observables"
        title="The readings, and their average ⟨A⟩"
        lede="What can a measurement report, and what does it report on average? A measurable quantity is a Hermitian matrix: its eigenvalues are the possible readings, and ⟨ψ|A|ψ⟩ is their average."
      >
        <Split>
        <div>
        <Prose>
          <p>
            An observable is a quantity you can measure, described by a
            Hermitian matrix A. Three facts make Hermitian matrices the right
            choice. Their eigenvalues are real numbers, so they can be meter
            readings. Their eigenvectors for different eigenvalues are
            orthogonal, so they form a basis. And A can be rebuilt from them:
          </p>
          <MathText value="A \;=\; \sum_k \lambda_k\, |v_k\rangle\langle v_k|" display />
          <p>
            Here |v⟩⟨v| is a column times a row, a 2 × 2 matrix. For Z this
            reads Z = (+1)|0⟩⟨0| + (−1)|1⟩⟨1|. This is the spectral
            decomposition.
          </p>
          <p>
            What it means for a measurement: the possible readings are the
            eigenvalues λ<sub>k</sub>. After a reading of λ<sub>k</sub> the
            state is the eigenvector |v<sub>k</sub>⟩. The chance of that
            reading is the Born rule in the eigenvector basis,
            p<sub>k</sub> = |⟨v<sub>k</sub>|ψ⟩|².
          </p>
          <p>
            The expectation value is the average reading over many runs. It
            has two formulas that always agree:
          </p>
          <MathText value="\langle A\rangle \;=\; \langle\psi|A|\psi\rangle \;=\; \sum_k \lambda_k\, p_k" display />
          <p>
            The same decomposition defines a function of a matrix. Keep the
            eigenvectors and apply the function to each eigenvalue:
          </p>
          <MathText value="f(A) \;=\; \sum_k f(\lambda_k)\, |v_k\rangle\langle v_k|" display />
          <p>
            For example, the matrix with rows (2, 1) and (1, 2) has
            eigenvalues 3 and 1 (part 05), so its square has eigenvalues 9
            and 1. The function used most in quantum mechanics is the
            exponential. For a Hermitian H and a time t, the matrix
            e<sup>−iHt</sup> is unitary, because each of its eigenvalues
            e<sup>−iλt</sup> has size 1. The{' '}
            <LessonLink id="differential_equations" /> lesson teaches the
            single-number case: x(t) = e<sup>−t/τ</sup> x(0) solves a
            first-order equation. The matrix exponential is the same idea for
            a whole state, and it is how a state changes in time.
          </p>
        </Prose>

        <Worked
          title="⟨Z⟩ for 0.6|0⟩ + 0.8|1⟩"
          question="Compute ⟨ψ|Z|ψ⟩ for |ψ⟩ = 0.6|0⟩ + 0.8|1⟩ in two ways."
          steps={[
            { do: 'Readings: Z has eigenvalues +1 (for |0⟩) and −1 (for |1⟩).', why: 'Part 05.' },
            { do: 'Probabilities: p(+1) = 0.6² = 0.36 and p(−1) = 0.8² = 0.64.', why: 'p = |⟨v|ψ⟩|².' },
            { do: 'Weighted average: (+1)(0.36) + (−1)(0.64) = −0.28.', why: 'Σ λ p.' },
            { do: 'With the matrix: Z|ψ⟩ = (0.6, −0.8), and ⟨ψ|Z|ψ⟩ = 0.6·0.6 + 0.8·(−0.8) = −0.28.', why: 'Inner product of (0.6, 0.8) with (0.6, −0.8).' },
          ]}
          answer={<p>⟨Z⟩ = −0.28 both ways. For |+⟩ the two probabilities are both 0.5, so ⟨+|Z|+⟩ = 0.5 − 0.5 = 0.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="expect"
            label="An average of the readings"
            caption="Choose Z or X and a state cos θ|0⟩ + sin θ|1⟩. Each bar stands on a reading, +1 or −1, and is as tall as its probability. The triangle below the axis is the balance point Σ λ p. The last readout computes ⟨ψ|A|ψ⟩ with the matrix and always matches. For 0.6|0⟩ + 0.8|1⟩, Z gives −0.280 and X gives 0.960."
          >
            <MatExpectation />
          </Figure>

          <Takeaway>
            An observable is a Hermitian matrix. Its eigenvalues are the
            readings, its eigenvectors the states that give them for certain,
            and ⟨ψ|A|ψ⟩ = Σ λ<sub>k</sub>p<sub>k</sub> is the average reading.
          </Takeaway>

          <Trap
            claim="⟨Z⟩ = −0.28 means one measurement of Z can read −0.28."
            truth="Every single reading of Z is +1 or −1. The value −0.28 is the average over many runs, the way the average of a die roll can be 3.5 though no face shows 3.5."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="What is ⟨X⟩ for 0.6|0⟩ + 0.8|1⟩?"
          answer="X|ψ⟩ = (0.8, 0.6), so ⟨ψ|X|ψ⟩ = 0.6·0.8 + 0.8·0.6 = 0.96. Through the eigenvectors: ⟨+|ψ⟩ = 1.4/√2, so p(+1) = 0.98 and p(−1) = 0.02, and 0.98 − 0.02 = 0.96."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-commutator') && (
      <Part
        id="part-commutator"
        index={7}
        eyebrow="Commutators"
        title="AB − BA measures how much the order matters"
        lede="How do you put a number on how much the order of two matrices matters? Subtract one order from the other. That difference, the commutator, is zero exactly when the two orders agree, and for two different Paulis among X, Y and Z it is never zero."
      >
        <Split>
        <div>
        <Prose>
          <p>
            The commutator of A and B is the matrix
          </p>
          <MathText value="[A, B] \;=\; AB - BA" display />
          <p>
            It is the zero matrix exactly when AB = BA. Then A and B are said
            to commute. Two diagonal matrices always commute, so Z and S
            commute.
          </p>
          <p>
            The Pauli matrices multiply in a closed pattern. The product of
            two Paulis is again a Pauli times 1, −1, i or −i:
          </p>
          <MathText value="XY = iZ, \qquad YZ = iX, \qquad ZX = iY" display />
          <p>
            In the other order the sign flips: YX = −iZ, ZY = −iX, XZ = −iY.
            Two matrices whose product only changes sign when the order is
            swapped are said to <b>anticommute</b>. So [X, Y] = 2iZ,
            [Y, Z] = 2iX and [Z, X] = 2iY. Each Pauli times itself is I.
          </p>
          <p>
            What a nonzero commutator says about measurement: no state has a
            definite value of X and a definite value of Z at the same time.
            The reason is short. A definite value means an eigenvector, so
            such a state would have Xψ = xψ and Zψ = zψ for two numbers x and
            z. Then XZψ = xzψ and ZXψ = zxψ are equal, and [X, Z]ψ = 0. But
            [X, Z] = −2iY, so that would need Yψ = 0. That is impossible for a
            nonzero ψ, because Y times Y is I.
          </p>
          <p>
            Fig. 7 opens on row X, column Y, the case the worked example below
            does by hand: XY = iZ, YX = −iZ, and [X, Y] = 2iZ. Before you
            click, predict [X, Z], the commutator the argument above needs.
            Then choose the cell in row X, column Z: XZ = −iY, ZX = iY, and
            the commutator reads −2iY. Finally choose any cell on the
            diagonal, or row I: the two orders agree, and the note says the
            two commute.
          </p>
        </Prose>

        <Worked
          title="XY and YX by hand"
          question="X has rows (0, 1), (1, 0) and Y has rows (0, −i), (i, 0). Compute XY, YX and [X, Y]."
          steps={[
            { do: 'XY: row 1 of X picks row 2 of Y, (i, 0). Row 2 of X picks row 1 of Y, (0, −i).', why: 'X swaps rows when it multiplies from the left.' },
            { do: 'So XY has rows (i, 0) and (0, −i), which is i times Z.', why: 'Z has rows (1, 0) and (0, −1).' },
            { do: 'YX: Y times X swaps the columns of Y: rows (−i, 0) and (0, i), which is −iZ.', why: 'X on the right swaps columns.' },
            { do: '[X, Y] = iZ − (−iZ) = 2iZ.', why: 'AB − BA.' },
          ]}
          answer={<p>XY = iZ and YX = −iZ, so [X, Y] = 2iZ. The two orders differ only by a sign, which is the pattern for every pair of different Paulis.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="pauli"
            label="The Pauli multiplication table"
            caption="Each cell is row times column. Choose a cell to see the product in both orders and the commutator. The product of two different Paulis from X, Y and Z is ±i times the third, and swapping the order flips the sign, so their commutator is twice the product. I commutes with everything and each Pauli commutes with itself; every other pair does not commute."
          >
            <MatPauliTable />
          </Figure>

          <Takeaway>
            [A, B] = AB − BA. Different Paulis anticommute: XY = iZ, YX = −iZ.
            Because [X, Z] ≠ 0, no state has definite X and Z values together.
          </Takeaway>

          <Trap
            claim="Because X and Z do not commute, you cannot measure X after measuring Z."
            truth="You can measure them one after the other. What fails is a state that gives a certain result for both: after a definite Z reading, an X reading is ±1 with probability 0.5 each."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Do Z and S commute? Do X and S?"
          answer="Z and S are both diagonal, so ZS = SZ and [Z, S] = 0. X and S do not: XS has rows (0, i) and (1, 0), while SX has rows (0, 1) and (i, 0)."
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
        lede="Could you defend each claim of this chapter? Here are seven, each next to the calculation or the figure that supports it."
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
            Gates are unitary matrices and act by matrix times column.
            Observables are Hermitian matrices: their eigenvalues are the
            readings and ⟨ψ|A|ψ⟩ is the average. The order of a product
            matters, and the commutator measures by how much.
          </Takeaway>

          <SelfCheck
            question="In one sentence: why must a gate be unitary?"
            answer="Because a unitary keeps the length of every ket, so the outcome probabilities of the state still add to 1 after the gate."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below takes any 2 × 2 matrix, including one you type in, and reports its action on a state, whether it is Hermitian or unitary, its eigenvalues and eigenvectors, the expectation value, and its products with a second matrix in both orders. The course capstone, the <Link to="/projects/statevector-simulator-from-scratch" className="lesson-link">statevector simulator project</Link>, builds every gate in this lesson as a numpy array.</>}
        settled={[
          'Multiply a matrix by a column and by another matrix, in circuit order.',
          'Take an adjoint and recognise Hermitian and unitary matrices.',
          'Invert a gate by taking its adjoint.',
          'Find eigenvalues and eigenvectors of a 2 × 2.',
          'Compute ⟨ψ|A|ψ⟩ two ways, and a commutator.',
          'Apply a function to a Hermitian matrix through its eigenvalues.',
        ]}
        deferred={[
          {
            k: 'Matrices on two qubits',
            v: <>Two qubits need 4 × 4 matrices built from 2 × 2 ones. The <LessonLink id="tensor_products" /> lesson builds them with the tensor product.</>,
          },
          {
            k: 'Gates as rotations',
            v: <>Every one-qubit unitary is a rotation of the Bloch sphere. The <LessonLink id="single_gates" /> lesson draws them that way.</>,
          },
          {
            k: 'Further reading',
            v: 'Kreyszig, Advanced Engineering Mathematics: the chapters on matrices and determinants and on matrix eigenvalue problems, including its section on Hermitian and unitary matrices. Arfken and Weber, Mathematical Methods for Physicists: the chapters on determinants and matrices and on eigenvalue problems, where diagonalisation is done for any size.',
          },
          {
            k: 'The uncertainty relation',
            v: 'The commutator also bounds how sharply two observables can be known together, as a formula. This course stops at the plain statement of part 07.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

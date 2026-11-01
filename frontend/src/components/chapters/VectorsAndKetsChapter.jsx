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
import KetArrows from './figures/KetArrows.jsx'
import KetColumn from './figures/KetColumn.jsx'
import KetInner from './figures/KetInner.jsx'
import KetNormalise from './figures/KetNormalise.jsx'
import KetOrthonormal from './figures/KetOrthonormal.jsx'
import KetRotate from './figures/KetRotate.jsx'
import KetProjection from './figures/KetProjection.jsx'
import './chapters.css'

/**
 * Vectors and Kets, the second lesson of QTM 01, Mathematical Methods for
 * Quantum Technologies (the course once called the Mathematical Toolkit).
 *
 * Complex numbers came first. This chapter puts them in a column and gives
 * the column its quantum name, the ket, then builds the one operation the
 * rest of the course leans on: the inner product, with its conjugate.
 *
 * Eight parts on four pages:
 *
 *  - 01 a vector as a list and as an arrow; adding and scaling.
 *  - 02 the ket |ψ⟩ as a column of amplitudes; |0⟩ and |1⟩.
 *  - 03 the bra and the inner product, and why the conjugate is there.
 *  - 04 length and normalisation; why a state has length 1.
 *  - 05 orthonormal bases; coordinates as inner products; completeness;
 *       one Gram-Schmidt step.
 *  - 06 the X basis; the same state with other coordinates.
 *  - 07 projection, and the Born rule as a squared overlap.
 *  - 08 the chapter on one page.
 *
 * Every number comes from lib/toolkit/vectorsAndKets.js, and the chapter
 * test pins the worked examples against it.
 */

const FIGURES = ['arrows', 'column', 'inner', 'normalise', 'orthonormal', 'rotate', 'projection']

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="complex_numbers" />: i, the length |z| of a complex number and the conjugate z̄.</> },
  { k: 'Figures', v: '7, each computed from the vectors it shows' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'A vector is a list of numbers. Vectors add entry by entry and scale entry by entry.', rests: '(2, 1) + (1, 3) = (3, 4); the sum is the far corner of the parallelogram (Fig. 1).' },
  { claim: 'A ket |ψ⟩ = α|0⟩ + β|1⟩ is the column (α, β), with |0⟩ = (1, 0) and |1⟩ = (0, 1).', rests: 'α(1, 0) + β(0, 1) = (α, β): the top entry belongs to |0⟩ (Fig. 2).' },
  { claim: 'The inner product is ⟨φ|ψ⟩ = φ̄₀ψ₀ + φ̄₁ψ₁. The bra ⟨φ| is the conjugated row.', rests: 'Without the conjugate, (1, i) would have a squared length of 1 + i² = 0 (Fig. 3).' },
  { claim: 'The length is ‖ψ‖ = √⟨ψ|ψ⟩. A state has length 1, so its probabilities add to 1.', rests: '⟨ψ|ψ⟩ = |α|² + |β|². Dividing by the length normalises (Fig. 4).' },
  { claim: 'In an orthonormal basis the coordinates of ψ are the inner products ⟨bₖ|ψ⟩.', rests: 'Each basis vector has length 1 and each pair has inner product 0 (Fig. 5).' },
  { claim: 'The X basis is |±⟩ = (|0⟩ ± |1⟩)/√2, and |0⟩ = (|+⟩ + |−⟩)/√2.', rests: '⟨+|0⟩ = ⟨−|0⟩ = 1/√2. One state, two sets of coordinates (Fig. 6).' },
  { claim: 'The probability of outcome k is |⟨k|ψ⟩|², the squared length of the projection of ψ onto |k⟩.', rests: 'For ψ = (0.6, 0.8): P(+) = 0.98, P(−) = 0.02 (Fig. 7).' },
]

export default function VectorsAndKetsChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('vectors_and_kets', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="vectors_and_kets"
        title="Vectors and Kets"
        lede="A qubit's state is a short list of complex numbers. This chapter writes that list as a column, gives it the name ket, and builds the one calculation the rest of quantum computing uses all the time: the inner product of two states."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Add and scale vectors, and find the length of one.</li>
            <li>Write a ket such as α|0⟩ + β|1⟩ as a column, and read one back.</li>
            <li>Compute an inner product ⟨φ|ψ⟩ with complex entries, using the conjugate.</li>
            <li>Normalise a vector and say why a state must have length 1.</li>
            <li>Find the coordinates of a state in the Z basis and in the X basis.</li>
            <li>Compute an outcome probability as a squared overlap |⟨k|ψ⟩|².</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-vectors') && (
      <Part
        id="part-vectors"
        index={1}
        eyebrow="Vectors"
        title="A vector is a list of numbers and an arrow"
        lede="How can one object be both a list of numbers and an arrow? Start with real numbers and two entries, where every vector can be drawn on paper."
      >
        <Split>
        <div>
        <Prose>
          <p>
            A vector is an ordered list of numbers. The list (2, 1) is a vector
            with two entries. The first entry is 2 and the second is 1. Order
            matters: (1, 2) is a different vector.
          </p>
          <p>
            A list of two real numbers can also be drawn. Start at the origin,
            go 2 to the right and 1 up, and draw an arrow to that point. The
            list and the arrow carry the same information. The list is easier
            to compute with, and the arrow is easier to see.
          </p>
          <p>
            Two operations come first. To add two vectors, add the entries in
            the same position:
          </p>
          <MathText value="(2, 1) + (1, 3) \;=\; (2 + 1,\; 1 + 3) \;=\; (3, 4)" display />
          <p>
            As arrows, place the second arrow at the tip of the first. The sum
            ends at the far corner of the parallelogram the two arrows make.
            To scale a vector by a number c, multiply every entry by c. The
            arrow keeps its line, gets c times longer, and turns around when c
            is negative.
          </p>
          <p>
            The length of a real vector (a, b) comes from Pythagoras' theorem:
            √(a² + b²). The vector (3, 4) has length √(9 + 16) = √25 = 5.
          </p>
          <p>
            Try both operations in Fig. 1 before reading on. Predict where cu
            points if you set scale c to −1, then set it: cu reads (−2, −1),
            on the same line as u but pointing the other way. Now set v first
            entry to −2 and v second entry to −1. The sum u + v reads (0, 0),
            with length 0.000, because v now undoes u.
          </p>
          <p>
            From part 02 on, a qubit's state is a list like this one, so adding
            and scaling are the two moves every later lesson makes with
            states. The worked example below starts from the figure's opening
            values, u = (2, 1) and v = (1, 3), so you can check each line
            against the readout.
          </p>
        </Prose>

        <Worked
          title="Add, scale, measure"
          question="With u = (2, 1) and v = (1, 3), find u + v, 2u, and the length of each."
          steps={[
            { do: 'u + v = (2 + 1, 1 + 3) = (3, 4).', why: 'Add entry by entry.' },
            { do: 'Length of u + v = √(3² + 4²) = √25 = 5.', why: 'Pythagoras on the two entries.' },
            { do: '2u = (4, 2), of length √(16 + 4) = √20 ≈ 4.472.', why: 'Multiply each entry by 2.' },
            { do: 'The length of u is √5 ≈ 2.236, and 2 × 2.236 = 4.472.', why: 'Scaling by c multiplies the length by |c|.' },
          ]}
          answer={<p>u + v = (3, 4) with length 5, and 2u = (4, 2) with length 4.472, exactly twice the length of u.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="arrows"
            label="Adding and scaling arrows"
            caption="Set the entries of u and v and the scale c. The thick arrow is u + v: its entries are the sums of the entries, and it ends at the far corner of the dashed parallelogram. The dashed arrow cu lies on the same line as u, c times as long. With u = (2, 1) and v = (1, 3), u + v = (3, 4), of length 5."
          >
            <KetArrows />
          </Figure>

          <Takeaway>
            A vector is an ordered list of numbers. Add vectors entry by entry,
            scale them entry by entry. A real vector (a, b) has length
            √(a² + b²).
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="What is (1, −2) + (−1, 2), and what does that say about the two arrows?"
          answer="(0, 0), the zero vector. The two arrows have the same length and point in opposite directions, so placing one at the tip of the other brings you back to the origin."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-kets') && (
      <Part
        id="part-kets"
        index={2}
        eyebrow="Kets"
        title="A ket is a column of amplitudes"
        lede="How do you write a qubit's state down as numbers? Quantum states are vectors whose entries are complex numbers, and Dirac's notation gives them a name and a shape."
      >
        <Split>
        <div>
        <Prose>
          <p>
            The state of one qubit is a vector with two complex entries. The
            entries are called amplitudes. Paul Dirac introduced the notation
            |ψ⟩, read "ket psi", for such a vector. The symbol inside the
            brackets is just a name.
          </p>
          <p>
            A ket is written as a column. The two simplest states have their
            own names:
          </p>
          <MathText value="|0\rangle = \begin{pmatrix} 1 \\ 0 \end{pmatrix}, \qquad |1\rangle = \begin{pmatrix} 0 \\ 1 \end{pmatrix}" display />
          <p>
            Every other qubit state is a combination of these two. Scale |0⟩
            by a complex number α, scale |1⟩ by β, and add:
          </p>
          <MathText value="\alpha|0\rangle + \beta|1\rangle = \alpha \begin{pmatrix} 1 \\ 0 \end{pmatrix} + \beta \begin{pmatrix} 0 \\ 1 \end{pmatrix} = \begin{pmatrix} \alpha \\ \beta \end{pmatrix}" display />
          <p>
            So the top entry of the column is the amplitude of |0⟩ and the
            bottom entry is the amplitude of |1⟩. The sum α|0⟩ + β|1⟩ and the
            column (α, β) are two ways to write the same vector. The{' '}
            <LessonLink id="qubits_states" /> lesson uses both.
          </p>
          <p>
            The rules of part 01 still hold. Kets add entry by entry and scale
            entry by entry. The only change is that the entries may now be
            complex, so the arrow picture stops working. With two complex
            entries there are four real numbers, too many to draw on a page.
            The lists keep working.
          </p>
          <p>
            One word needs care. <LessonLink id="complex_numbers" /> called
            |z| the length of the number z. From here on, length means the length of
            a whole vector, so this chapter calls |z| the size of an entry.
            The symbol and its value are unchanged: |z|² = z̄ z.
          </p>
          <p>
            Press the states in Fig. 2 and watch where each amplitude lands.
            Before you press |1⟩, say which entry of the column will hold the
            1. The figure puts it at the bottom, the |1⟩ entry. Then press
            (|0⟩ + i|1⟩)/√2: β reads 0.707i, and |α|² + |β|² still reads
            1.000. That preset is the worked example below, done by hand.
          </p>
        </Prose>

        <Worked
          title="A state with an i in it"
          question="Write |ψ⟩ = (|0⟩ + i|1⟩)/√2 as a column, and find |α|² + |β|²."
          steps={[
            { do: 'α = 1/√2 ≈ 0.707 and β = i/√2 ≈ 0.707i.', why: 'Read the coefficient of |0⟩ and of |1⟩.' },
            { do: 'The column is (0.707, 0.707i).', why: 'α on top, β below.' },
            { do: '|α|² = 0.5 and |β|² = |i|²/2 = 0.5.', why: 'The size of i is 1, from the complex numbers lesson.' },
          ]}
          answer={<p>|ψ⟩ = (0.707, 0.707i), and |α|² + |β|² = 1. Part 04 explains why this sum is always 1 for a state.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="column"
            label="From a sum of kets to a column"
            caption="Pick a state. The figure writes it as α times the column of |0⟩ plus β times the column of |1⟩, and then as one column. The top entry is always the |0⟩ amplitude α, the bottom entry the |1⟩ amplitude β. For every preset |α|² + |β|² = 1."
          >
            <KetColumn />
          </Figure>

          <Takeaway>
            |ψ⟩ = α|0⟩ + β|1⟩ is the column (α, β). The top entry is the
            amplitude of |0⟩, the bottom entry the amplitude of |1⟩.
          </Takeaway>

          <Trap
            claim="|0⟩ is the zero vector."
            truth="|0⟩ is the column (1, 0), a vector of length 1. The 0 inside the ket is a label for the first basis state. The zero vector is (0, 0) and is not a state at all."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Write 0.6|0⟩ − 0.8i|1⟩ as a column."
          answer="(0.6, −0.8i). The top entry is the amplitude of |0⟩, 0.6, and the bottom entry is the amplitude of |1⟩, −0.8i."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-inner') && (
      <Part
        id="part-inner"
        index={3}
        eyebrow="The inner product"
        title="⟨φ|ψ⟩ multiplies and adds, with a conjugate"
        lede="How much do two states overlap, when their entries are complex? The inner product turns two vectors into one number that answers it, and with complex entries it needs one extra step."
      >
        <Split>
        <div>
        <Prose>
          <p>
            For real vectors the inner product (also called the dot product)
            multiplies entries in the same position and adds: (2, 1)·(1, 3) =
            2 × 1 + 1 × 3 = 5. It is 0 when the arrows are at right angles.
          </p>
          <p>
            For complex vectors there is one change. First take the conjugate
            of every entry of the first vector. The conjugate of a + bi is
            a − bi. That conjugated vector, written as a row, is called the
            bra ⟨φ|, read "bra phi". Then multiply and add as before:
          </p>
          <MathText value="\langle\varphi|\psi\rangle \;=\; \overline{\varphi_0}\,\psi_0 + \overline{\varphi_1}\,\psi_1" display />
          <p>
            Bra and ket together make a bracket, ⟨φ|ψ⟩, which is where Dirac's
            names come from. The answer is one complex number.
          </p>
          <p>
            Why the conjugate? The inner product of a vector with itself
            should give its squared length, a real number that is never
            negative and is 0 only for the zero vector. Try ψ = (1, i). With
            the conjugate, ⟨ψ|ψ⟩ = 1 × 1 + (−i) × i = 1 + 1 = 2. Without it,
            the sum is 1 + i × i = 1 − 1 = 0, which would say a nonzero vector
            has length 0. The conjugate turns each term into z̄ z = |z|², and
            those are never negative.
          </p>
          <p>
            One consequence: order matters. Swapping the two vectors
            conjugates the answer, so ⟨ψ|φ⟩ is the conjugate of ⟨φ|ψ⟩.
          </p>
          <p>
            Fig. 3 opens on ψ = (1, i) paired with itself, so the sum it shows,
            2, is ⟨ψ|ψ⟩. Predict the sum without the conjugate, then press
            Conjugate the bra to switch it off. The sum drops to 0, and the
            figure flags a nonzero vector whose squared length came out 0.
            Switch it back on and pick φ = (1 + i, 2), ψ = (3, i). That pair is
            the worked example below: the sum reads 3 − i, and 3 + 5i with the
            conjugate off.
          </p>
          <p>
            This one number carries the rest of the chapter. Lengths in part
            04, coordinates in part 05 and probabilities in part 07 are all
            inner products.
          </p>
        </Prose>

        <Worked
          title="Complex entries on both sides"
          question="Compute ⟨φ|ψ⟩ for φ = (1 + i, 2) and ψ = (3, i). Then find ⟨ψ|φ⟩."
          steps={[
            { do: 'The bra of φ is the row (1 − i, 2).', why: 'Conjugate each entry: 1 + i becomes 1 − i, and 2 stays 2.' },
            { do: 'First term: (1 − i) × 3 = 3 − 3i.', why: 'Bra entry times ket entry.' },
            { do: 'Second term: 2 × i = 2i.', why: 'Same for the second position.' },
            { do: 'Sum: 3 − 3i + 2i = 3 − i.', why: 'Add real parts and imaginary parts separately.' },
            { do: '⟨ψ|φ⟩ = 3 + i.', why: 'Swapping the vectors conjugates the answer.' },
          ]}
          answer={<p>⟨φ|ψ⟩ = 3 − i and ⟨ψ|φ⟩ = 3 + i. Forgetting the conjugate would give 3 + 5i, a different number.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="inner"
            label="The inner product, entry by entry"
            caption="Pick a pair. Each row is one entry: φ's entry, the bra's entry (marked where the conjugate changed it), ψ's entry, and their product. The products add to ⟨φ|ψ⟩. Switch the conjugate off on the first pair: ⟨ψ|ψ⟩ for ψ = (1, i) falls from 2 to 0, an impossible length."
          >
            <KetInner />
          </Figure>

          <Takeaway>
            ⟨φ|ψ⟩ = φ̄₀ψ₀ + φ̄₁ψ₁. The bra ⟨φ| is φ conjugated and written as
            a row. The conjugate makes ⟨ψ|ψ⟩ real and never negative.
          </Takeaway>

          <Trap
            claim="The conjugate goes on the second vector, or on both."
            truth="It goes on the first vector only, the one written as the bra. In the worked example, conjugating the second vector instead gives 3 + i, which is ⟨ψ|φ⟩, the conjugate of the right answer 3 − i. Conjugating both gives 3 − 5i, which is wrong too."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Compute ⟨φ|ψ⟩ for φ = (1, i) and ψ = (i, 1)."
          answer="The bra is (1, −i). Then 1 × i + (−i) × 1 = i − i = 0. The two vectors are orthogonal: their overlap is zero. Without the conjugate you would get 2i and miss it."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-norm') && (
      <Part
        id="part-norm"
        index={4}
        eyebrow="Length"
        title="A state has length 1"
        lede="Why must every qubit state have length exactly 1? The length of a ket comes from its inner product with itself, and the answer comes from what the squared amplitudes mean."
      >
        <Split>
        <div>
        <Prose>
          <p>
            The length of a vector is also called its norm and written ‖ψ‖. It
            is the square root of the inner product of the vector with itself:
          </p>
          <MathText value="\|\psi\| \;=\; \sqrt{\langle\psi|\psi\rangle} \;=\; \sqrt{|\alpha|^2 + |\beta|^2}" display />
          <p>
            For a real vector this is Pythagoras again. For a complex vector
            each entry contributes its squared size |z|².
          </p>
          <p>
            To normalise a vector means to divide it by its length. The result
            points the same way and has length 1. The vector (1, 1) has length
            √2, so the normalised vector is (1, 1)/√2 = (0.707, 0.707). The
            number 1/√2 ≈ 0.707 is the normalising factor.
          </p>
          <p>
            Why must a state have length 1? The squared sizes of the
            amplitudes, |α|² and |β|², are the probabilities of reading 0 and
            1 when the qubit is measured. Exactly one of the two outcomes
            happens, so the probabilities must add to 1. That sum is ⟨ψ|ψ⟩, so
            the length is 1. A vector of any other nonzero length describes the
            same physical state once it is normalised.
          </p>
          <p>
            Fig. 4 opens on (1, 1): length 1.414, factor 0.707. Predict what
            the unit arrow does if you set a and b both to 2. Set them: the
            length doubles to 2.828, the factor halves to 0.354, and the unit
            arrow stays where it was, still (0.707, 0.707). Normalising keeps
            the direction and discards only the length. Set both to 0 and the
            figure has nothing to normalise: the zero vector has no direction
            to keep.
          </p>
          <p>
            <LessonLink id="qubits_states" /> normalises 3|0⟩ + 4|1⟩ in exactly
            this way. The figure draws real entries only, so the worked example
            below runs the same steps on a vector with a complex entry.
          </p>
        </Prose>

        <Worked
          title="Normalise a complex vector"
          question="Normalise ψ = (3, 4i)."
          steps={[
            { do: '⟨ψ|ψ⟩ = |3|² + |4i|² = 9 + 16 = 25.', why: 'The bra is (3, −4i), and (−4i)(4i) = 16.' },
            { do: '‖ψ‖ = √25 = 5.', why: 'The length is the square root.' },
            { do: 'ψ/5 = (0.6, 0.8i).', why: 'Divide every entry by the length.' },
            { do: 'Check: |0.6|² + |0.8i|² = 0.36 + 0.64 = 1.', why: 'The normalised vector has length 1.' },
          ]}
          answer={<p>The normalised state is 0.6|0⟩ + 0.8i|1⟩. Its outcome probabilities are 0.36 and 0.64.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="normalise"
            label="Normalising a vector"
            caption="Set the two entries of a real vector (a, b). The arrow labelled (a, b) is the vector. The thick arrow labelled unit is the same vector divided by its length: it points the same way and ends on the dashed circle of radius 1. For (1, 1) the length is 1.414 and the factor is 0.707."
          >
            <KetNormalise />
          </Figure>

          <Takeaway>
            ‖ψ‖ = √⟨ψ|ψ⟩. Divide by the length to normalise. A state has
            length 1 because |α|² + |β|², the total probability, is 1.
          </Takeaway>

          <Trap
            claim="The length of (3, 4i) is √(9 + (4i)²) = √(9 − 16), which is not real."
            truth="Each entry contributes |z|², not z². |4i|² = 16, so the length is √25 = 5. Squaring without the conjugate is the mistake part 03 warned about."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Normalise (1, 2). What is the normalising factor?"
          answer="The length is √(1 + 4) = √5 ≈ 2.236, so the factor is 1/√5 ≈ 0.447 and the normalised vector is (0.447, 0.894). Check: 0.2 + 0.8 = 1."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-basis') && (
      <Part
        id="part-basis"
        index={5}
        eyebrow="Bases"
        title="An orthonormal basis reads off coordinates"
        lede="How do you find how much of each basis vector a state contains, without solving equations? A basis is a set of vectors from which every vector can be built, and when it is orthonormal, the inner product reads the amounts off directly."
      >
        <Split>
        <div>
        <Prose>
          <p>
            Two vectors are orthogonal when their inner product is 0. A vector
            is normalised when its length is 1. A pair of vectors that are
            both normalised and orthogonal to each other is called
            orthonormal. For two vectors b₀ and b₁ that means three checks:
          </p>
          <MathText value="\begin{gathered} \langle b_0|b_0\rangle = 1, \qquad \langle b_1|b_1\rangle = 1, \\ \langle b_0|b_1\rangle = 0 \end{gathered}" display />
          <p>
            A basis for qubit states is a pair of vectors from which every
            state can be built as c₀|b₀⟩ + c₁|b₁⟩. The numbers c₀ and c₁ are
            the coordinates of the state in that basis. An orthonormal pair is
            always a basis for qubit states. In general a space of vectors
            with n entries needs a basis of n vectors.
          </p>
          <p>
            For an orthonormal basis the coordinates come from inner products.
            Take the inner product of ψ = c₀|b₀⟩ + c₁|b₁⟩ with b₀. The first
            check gives 1 × c₀, the third gives 0 × c₁, so ⟨b₀|ψ⟩ = c₀.
            Likewise ⟨b₁|ψ⟩ = c₁:
          </p>
          <MathText value="|\psi\rangle \;=\; \langle b_0|\psi\rangle\,|b_0\rangle + \langle b_1|\psi\rangle\,|b_1\rangle" display />
          <p>
            This holds for every ψ, so the basis leaves nothing out. That
            property is called completeness.
          </p>
          <p>
            The pair |0⟩, |1⟩ is orthonormal. It is called the computational
            basis, or the Z basis. In it the coordinates of α|0⟩ + β|1⟩ are
            just α and β: ⟨0|ψ⟩ = α and ⟨1|ψ⟩ = β.
          </p>
          <p>
            Two vectors that do not lie on one line can always be made into
            an orthonormal pair. Normalise the first and call it b₀. From the
            second vector v, subtract its part along b₀, which is
            ⟨b₀|v⟩|b₀⟩. Then normalise what is left. This recipe is the
            Gram-Schmidt process, and in more dimensions it repeats one
            vector at a time. For example, take b₀ = |+⟩ and v = |0⟩. Then
            ⟨+|0⟩ = 1/√2, so v − (1/√2)|+⟩ = (½, −½), and normalising gives
            (1, −1)/√2, which is |−⟩.
          </p>
        </Prose>

        <Worked
          title="Check the X basis"
          question="Show that |+⟩ = (1, 1)/√2 and |−⟩ = (1, −1)/√2 are orthonormal."
          steps={[
            { do: '⟨+|+⟩ = ½ + ½ = 1.', why: 'Each entry is 1/√2, and its square is ½.' },
            { do: '⟨−|−⟩ = ½ + ½ = 1.', why: '(−1/√2)² is also ½.' },
            { do: '⟨+|−⟩ = ½ × 1 × 1 + ½ × 1 × (−1) = 0.', why: 'The entries are real, so the conjugate changes nothing.' },
          ]}
          answer={<p>All three checks pass, so |+⟩ and |−⟩ form an orthonormal basis. It is the X basis, used in part 06.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="orthonormal"
            label="Which pairs are orthonormal"
            caption="Pick a pair of vectors. The left card runs the three checks. The right card takes the inner products of ψ = (0.6, 0.8) with each vector and rebuilds c₀|b₀⟩ + c₁|b₁⟩. For the three orthonormal pairs the rebuilt vector is ψ. For (1, 1), (1, −1) it is 2ψ, and for |0⟩, |+⟩ it is (1.3, 0.7)."
          >
            <KetOrthonormal />
          </Figure>

          <Takeaway>
            Orthonormal: each vector has length 1 and each pair has inner
            product 0. In an orthonormal basis the coordinates of ψ are
            ⟨bₖ|ψ⟩.
          </Takeaway>

          <Trap
            claim="(1, 1) and (1, −1) are an orthonormal basis because they are at right angles."
            truth="They are orthogonal but each has length √2. Coordinates read with inner products come out √2 times too big, and the rebuilt vector is 2ψ. Divide each by √2 first."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="What are the Z-basis coordinates of ψ = (0.6, 0.8)?"
          answer="⟨0|ψ⟩ = 1 × 0.6 + 0 × 0.8 = 0.6 and ⟨1|ψ⟩ = 0 × 0.6 + 1 × 0.8 = 0.8. In the Z basis the coordinates are just the entries of the column."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-change-basis') && (
      <Part
        id="part-change-basis"
        index={6}
        eyebrow="Changing basis"
        title="One state, new coordinates in the X basis"
        lede="If a state is one vector, why does it have more than one pair of coordinates? Each basis describes the same vector with its own pair of numbers."
      >
        <Split>
        <div>
        <Prose>
          <p>
            The X basis is the pair
          </p>
          <MathText value="\begin{gathered} |+\rangle = \tfrac{1}{\sqrt 2}\big(|0\rangle + |1\rangle\big), \\ |-\rangle = \tfrac{1}{\sqrt 2}\big(|0\rangle - |1\rangle\big) \end{gathered}" display />
          <p>
            Drawn in the plane of real amplitudes, |+⟩ points at 45° and |−⟩
            at −45°: the Z axes turned by 45°.
          </p>
          <p>
            To write |0⟩ in the X basis, take its inner products with |+⟩
            and |−⟩. Both are 1/√2, so
          </p>
          <MathText value="|0\rangle \;=\; \tfrac{1}{\sqrt 2}\big(|+\rangle + |-\rangle\big)" display />
          <p>
            In the Z basis |0⟩ has coordinates (1, 0). In the X basis it has
            coordinates (0.707, 0.707). The vector is the same. Only the
            description changed, because the axes it is measured against
            changed.
          </p>
          <p>
            This matters because a measurement is always made in some basis.
            The <LessonLink id="measurement" /> lesson measures in the Z basis
            and in the X basis. A state can be certain in one basis and evenly
            split in the other: |0⟩ always gives 0 in Z, and gives + or − with
            probability 0.5 each in X.
          </p>
          <p>
            Fig. 6 opens on the worked example below: ψ = (0.6, 0.8) in the X
            basis, with coordinates 0.990 and −0.141. Predict whether the arrow
            ψ moves when you press Z basis. It does not. Only the numbers
            change, to 0.600 and 0.800. Then drag turn t across its range and
            watch the two coordinates trade size while the sum of squares stays
            at 1.000. Press |0⟩ with the X basis to see the case worked out
            above: 0.707 and 0.707.
          </p>
        </Prose>

        <Worked
          title="ψ = (0.6, 0.8) in the X basis"
          question="Find the coordinates of ψ = 0.6|0⟩ + 0.8|1⟩ in the X basis, and check that their squares add to 1."
          steps={[
            { do: '⟨+|ψ⟩ = (0.6 + 0.8)/√2 = 1.4/√2 ≈ 0.990.', why: 'The bra of |+⟩ is (1/√2, 1/√2).' },
            { do: '⟨−|ψ⟩ = (0.6 − 0.8)/√2 = −0.2/√2 ≈ −0.141.', why: 'The bra of |−⟩ is (1/√2, −1/√2).' },
            { do: '0.990² + 0.141² = 0.98 + 0.02 = 1.', why: 'Exactly 1.96/2 and 0.04/2.' },
          ]}
          answer={<p>ψ ≈ 0.990|+⟩ − 0.141|−⟩. The coordinates changed from (0.6, 0.8) to (0.990, −0.141), and the length stayed 1.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="rotate"
            label="One arrow, two sets of axes"
            caption="The dark arrow is the state. Choose the Z basis, the X basis, or turn the axes by t. The dashed lines drop from the tip of the state onto each axis, and where they land are the coordinates. The arrow never moves. For ψ = (0.6, 0.8) the Z coordinates are 0.6 and 0.8, the X coordinates 0.990 and −0.141, and in every basis their squares add to 1."
          >
            <KetRotate />
          </Figure>

          <Takeaway>
            The X basis is |±⟩ = (|0⟩ ± |1⟩)/√2. In it, |0⟩ = (|+⟩ + |−⟩)/√2.
            Changing basis changes the coordinates, never the state or its
            length.
          </Takeaway>

          <Trap
            claim="|0⟩ and |+⟩ are different kinds of thing: one a basis state, the other a superposition."
            truth="Both are ordinary unit vectors. |0⟩ is a basis vector of Z and a combination of |+⟩ and |−⟩. |+⟩ is a basis vector of X and a combination of |0⟩ and |1⟩. Which one looks simple depends on the basis."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="What are the X-basis coordinates of |+⟩, and of |1⟩?"
          answer="|+⟩ has coordinates (1, 0) in its own basis. For |1⟩: ⟨+|1⟩ = 1/√2 and ⟨−|1⟩ = −1/√2, so |1⟩ = (|+⟩ − |−⟩)/√2, coordinates (0.707, −0.707)."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-projection') && (
      <Part
        id="part-projection"
        index={7}
        eyebrow="Projection"
        title="A probability is a squared overlap"
        lede="When you measure in a basis, what sets the odds of each outcome? The measurement asks how much of the state lies along each basis vector. The answer is an inner product, and its squared size is a probability."
      >
        <Split>
        <div>
        <Prose>
          <p>
            The projection of ψ onto a unit vector |k⟩ is the part of ψ that
            points along |k⟩:
          </p>
          <MathText value="\text{projection of } \psi \text{ onto } |k\rangle \;=\; \langle k|\psi\rangle\,|k\rangle" display />
          <p>
            In the picture it is the shadow of ψ on the line through |k⟩, the
            foot of the dashed line in Fig. 6. In an orthonormal basis the
            projections onto the basis vectors add back to ψ.
          </p>
          <p>
            The number ⟨k|ψ⟩ is called the overlap of ψ with |k⟩. Its size
            |⟨k|ψ⟩| is the length of the projection. The rule that connects
            vectors to experiments, the Born rule (Max Born, 1926), says:
            measure a normalised state ψ in an orthonormal basis, and the
            probability of the outcome k is the squared size of the overlap,
          </p>
          <MathText value="P(k) \;=\; |\langle k|\psi\rangle|^2" display />
          <p>
            In the Z basis this is the rule you already know: ⟨0|ψ⟩ = α and
            ⟨1|ψ⟩ = β, so P(0) = |α|² and P(1) = |β|². In the X basis it gives
            new numbers from the same state. The probabilities add to 1 in
            every orthonormal basis, because the squared coordinates add to
            ⟨ψ|ψ⟩ = 1.
          </p>
          <p>
            What happens to the state after the outcome, and how counts from
            repeated runs estimate these numbers, are in the{' '}
            <LessonLink id="measurement" /> lesson. This chapter only needs the
            number.
          </p>
          <p>
            Predict before you touch Fig. 7: at what angle a does the + bar
            reach 1? Drag a to 45°. The state now lies along |+⟩, so the + bar
            reads 1.000 and the − bar 0.000. Press ψ = (0.6, 0.8) to return to
            the worked example's state, then switch between Z basis and X
            basis. The bars go from 0.360 and 0.640 to 0.980 and 0.020, and
            the arrow ψ never moves.
          </p>
        </Prose>

        <Worked
          title="Probabilities in the X basis, with a complex amplitude"
          question="For ψ = (0.6, 0.8), find P(+), P(−) and the projection onto |+⟩. Then find P(+) for ψ = (|0⟩ + i|1⟩)/√2."
          steps={[
            { do: 'P(+) = 0.990² = 0.98 and P(−) = 0.141² = 0.02.', why: 'Square the X coordinates from part 06.' },
            { do: 'Projection onto |+⟩: 0.990 × (0.707, 0.707) = (0.7, 0.7).', why: '⟨+|ψ⟩ times the vector |+⟩; exactly (1.4/2, 1.4/2).' },
            { do: 'For (|0⟩ + i|1⟩)/√2: ⟨+|ψ⟩ = (1 + i)/2.', why: 'The bra of |+⟩ is real, so add the entries and divide by √2 twice.' },
            { do: '|(1 + i)/2|² = (1 + 1)/4 = 0.5.', why: '|1 + i|² = 1² + 1² = 2.' },
          ]}
          answer={<p>For (0.6, 0.8), P(+) = 0.98 and P(−) = 0.02. For (|0⟩ + i|1⟩)/√2, P(+) = 0.5: that state splits evenly in both the Z and the X basis.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="projection"
            label="Projections and their squares"
            caption="Set the angle a of a real state (cos a, sin a), or press the preset for ψ = (0.6, 0.8), and choose a basis. The thick arrows are the two projections ⟨k|ψ⟩|k⟩, and they add back to ψ. The bars are their squared lengths, the outcome probabilities. For ψ = (0.6, 0.8) the X bars read 0.980 and 0.020, the Z bars 0.360 and 0.640."
          >
            <KetProjection />
          </Figure>

          <Takeaway>
            The probability of outcome k is P(k) = |⟨k|ψ⟩|², the squared length
            of the projection of ψ onto |k⟩. It works in any orthonormal basis.
          </Takeaway>

          <Trap
            claim="The probability is the overlap ⟨k|ψ⟩ itself."
            truth="The overlap can be negative or complex, as ⟨−|ψ⟩ ≈ −0.141 is. The probability is its squared size: 0.02, a number between 0 and 1."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="For ψ = 0.6|0⟩ + 0.8|1⟩, what is the probability of outcome 1 in the Z basis?"
          answer="⟨1|ψ⟩ = 0.8, so P(1) = 0.8² = 0.64. The same state gives outcome − in the X basis with probability only 0.02."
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
        lede="What can you now do with a column of amplitudes, and why should you believe each step? Seven claims, each next to the calculation or the figure that supports it."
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
            A state is a unit column of amplitudes. The inner product, with its
            conjugate, gives lengths, coordinates and probabilities. Changing
            basis changes the coordinates, not the state.
          </Takeaway>

          <SelfCheck
            question="In one sentence: what is ⟨k|ψ⟩, and what is its squared size?"
            answer="⟨k|ψ⟩ is the coordinate of ψ along the basis vector |k⟩, found by conjugating k's entries, multiplying and adding; its squared size is the probability of outcome k."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The lab below lets you set a qubit state, choose a basis, read its coordinates and probabilities, and normalise it with one press. It can also set the state by two angles, as cos(θ/2)|0⟩ + e<sup>iφ</sup> sin(θ/2)|1⟩, which always has length 1. <LessonLink id="qubits_states" /> explains those angles. Because φ is an angle there, the lab calls its second state χ (chi), so the overlap reads ⟨χ|ψ⟩. The next lesson, <LessonLink id="matrices_and_operators" />, makes the vectors move. The course capstone, the <Link to="/projects/statevector-simulator-from-scratch" className="lesson-link">statevector simulator project</Link>, stores every state as exactly the column built here.</>}
        settled={[
          'Add and scale vectors and find their length.',
          'Write α|0⟩ + β|1⟩ as a column.',
          'Compute ⟨φ|ψ⟩ with complex entries, conjugating the bra.',
          'Normalise a vector.',
          'Find coordinates in the Z and X bases.',
          'Make an orthonormal pair from two vectors with one Gram-Schmidt step.',
          'Compute P(k) = |⟨k|ψ⟩|².',
        ]}
        deferred={[
          {
            k: 'Matrices',
            v: <>A gate is a matrix that turns one column into another and keeps its length. That is <LessonLink id="matrices_and_operators" />, and the gates themselves are in <LessonLink id="single_gates" />.</>,
          },
          {
            k: 'More than one qubit',
            v: <>Two qubits need a column of four amplitudes, built from two columns of two. That is <LessonLink id="tensor_products" />.</>,
          },
          {
            k: 'Further reading',
            v: 'Kreyszig, Advanced Engineering Mathematics: the linear algebra chapters, on vectors and on inner product spaces. Arfken and Weber, Mathematical Methods for Physicists: the chapter on vector spaces, which treats inner products, orthonormal bases and the Gram-Schmidt process in any dimension.',
          },
          {
            k: 'Global phase',
            v: 'Multiplying a state by a number of size 1, such as −1 or i, changes no probability in any basis. The qubit lessons treat ψ and −ψ as the same physical state for this reason.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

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
import LwBasis from './figures/LwBasis.jsx'
import LwBabai from './figures/LwBabai.jsx'
import LwReduce from './figures/LwReduce.jsx'
import LwDecode from './figures/LwDecode.jsx'
import LwRing from './figures/LwRing.jsx'
import LwBudget from './figures/LwBudget.jsx'
import LwAborts from './figures/LwAborts.jsx'
import './chapters.css'

/**
 * Lattice-Based Cryptography, the Post-Quantum Cryptography elective
 * (AICTE: "Lattice cryptography"; learning with errors, Kyber and Dilithium).
 *
 * Follows Peikert, "A Decade of Lattice Cryptography" (2016), Regev (2005,
 * 2009), Micciancio and Regev in Bernstein, Buchmann and Dahmen (eds.),
 * Post-Quantum Cryptography (2009), the CRYSTALS-Kyber and CRYSTALS-Dilithium
 * specifications, and FIPS 203 and FIPS 204 (2024).
 *
 * Builds on post_quantum_cryptography, which already teaches a toy Regev
 * encryption with n = 4, m = 8, q = 97 (lib/crypto/lwe.js), its failures and
 * the sizes of the standards. This lesson recaps that in one paragraph and
 * owns the rest: lattices and bases, the shortest and closest vector
 * problems, Babai rounding, Gauss and LLL reduction, LWE as decoding near a
 * lattice and the worst-case reductions, ring and module LWE, the
 * module-LWE encryption inside ML-KEM, and Fiat-Shamir with aborts inside
 * ML-DSA.
 *
 *  - 01 a lattice and its bases.
 *  - 02 the hard problems: shortest and closest vectors, Babai, and quantum.
 *  - 03 reduction: Gauss in 2D, LLL, and why it fails in high dimension.
 *  - 04 learning with errors as decoding near a lattice.
 *  - 05 ring and module LWE.
 *  - 06 inside ML-KEM: the encryption and its noise budget.
 *  - 07 inside ML-DSA: Fiat-Shamir with aborts.
 *  - 08 the chapter on one page.
 *
 * Every number comes from lib/pqc/lattice.js; the chapter test pins them.
 * Everything is a toy, small enough to print, and the text says so.
 */

const FIGURES = ['basis', 'babai', 'reduce', 'decode', 'ring', 'budget', 'aborts']

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="post_quantum_cryptography" /> (learning with errors and the NIST standards in outline), <LessonLink id="rsa_and_the_quantum_threat" /> (why Shor breaks RSA), and vectors and determinants from <LessonLink id="matrices_and_operators" />.</> },
  { k: 'Figures', v: '7, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'A lattice is every whole-number combination of a basis. Many bases give the same lattice; they differ by an integer matrix of determinant ±1, and the cell area stays the same.', rests: '(6, 1), (1, 5) and (20, 13), (27, 19) give the same points, cell area 29. The angle between the vectors is 69.2° against 2.1° (Fig. 1).' },
  { claim: 'The shortest and closest vector problems are easy with a short, nearly square basis and hard with a long, skewed one.', rests: 'For t = (7.6, 11.5) Babai rounding returns (8, 11) at distance 0.64 with the good basis and (15, 17) at 9.22 with the bad one (Fig. 2).' },
  { claim: 'Reduction turns a bad basis into a good one. In 2D Gauss always succeeds; in high dimension LLL and its successors only get within a factor that grows with the dimension.', rests: 'Gauss: three steps to (−1, −5), (6, 1). At dimension 500, LLL promises a factor of about 10⁷⁵ and delivers about 50,600 (Fig. 3).' },
  { claim: 'Learning with errors is a closest vector problem: b = A s + e is a lattice point moved by a small error. Small errors decode uniquely, but only a good description finds the answer.', rests: 'At error length 2, below λ₁/2 = 2.55, rounding with the good basis decodes 36 of 36 directions, with the bad basis 6 (Fig. 4).' },
  { claim: 'Ring and module LWE replace numbers by polynomials with n coefficients mod q, multiplied modulo xⁿ + 1. One polynomial stands for an n × n matrix, so keys shrink and arithmetic speeds up.', rests: 'In Z[x]/(x⁴ + 1), (1 + 2x + 3x³)(2 − x + x²) = 5 − x² + 8x³, the same as the 4 × 4 matrix times s (Fig. 5). ML-KEM-768 is module rank 3 over n = 256.' },
  { claim: 'ML-KEM decrypts ⌈q/2⌋ m plus noise eᵀr − sᵀe1 + e2. A bit is right while its noise stays inside ±q/4.', rests: 'Noise variance k n η²/2 + η/2. At q = 97, k = 2, η = 3: 6 wrong bits in 1,600; at q = 3329, none (Fig. 6).' },
  { claim: 'ML-DSA publishes z = y + c s. Without rejection, z leaks s; rejection sampling makes z independent of s at the cost of retries.', rests: '20,000 toy signatures average to (0.98, −0.89, 0.01, 1.02) without rejection and (0.01, 0.13, −0.08, −0.01) with it; 0.819 of attempts survive (Fig. 7).' },
]

export default function LatticeCryptoChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('lattice_cryptography', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="lattice_cryptography"
        title="Lattice-Based Cryptography"
        lede="The key exchange and the main signature that are replacing RSA and elliptic curves both rest on lattices: regular grids of points in many dimensions. This lesson builds the geometry from two dimensions up, shows why finding a short or a close point is hard without a good description of the grid, and then opens up ML-KEM and ML-DSA to see where that hardness sits. Every number is a toy, small enough to check by hand and far too small to be secure."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Say when two bases describe the same lattice, and what makes a basis good or bad.</li>
            <li>State the shortest and closest vector problems, and run Babai rounding by hand.</li>
            <li>Reduce a 2D basis with Gauss&apos;s method, and say what LLL does and does not promise.</li>
            <li>Explain learning with errors as decoding a point near a lattice.</li>
            <li>Multiply in Z[x]/(xⁿ + 1) and say why ring and module LWE shrink keys.</li>
            <li>Follow an ML-KEM encryption and read its noise budget.</li>
            <li>Explain why ML-DSA throws some signatures away.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-lattice') && (
      <Part
        id="part-lattice"
        index={1}
        eyebrow="Lattices"
        title="A grid of points, and many ways to describe it"
        lede="A lattice is a set of points. A basis is one description of it, and the same lattice has infinitely many."
      >
        <Split>
        <Prose>
          <p>
            Take two vectors b<sub>1</sub> and b<sub>2</sub> in the plane that
            do not point the same way. The <b>lattice</b> they generate is
            every point you can reach with whole-number steps along them:
          </p>
          <MathText value="L = \{\, c_1 b_1 + c_2 b_2 \;:\; c_1, c_2 \text{ integers} \,\}" display />
          <p>
            The two vectors are a <b>basis</b> of the lattice. In n dimensions
            a basis has n vectors and the lattice is every whole-number
            combination of them. Cryptography uses n in the hundreds.
          </p>
          <p>
            A lattice has many bases. Write the basis vectors as the rows of a
            matrix B. If U is a matrix of whole numbers with determinant +1 or
            −1, the rows of U B are another basis of exactly the same lattice.
            Such a U is called <b>unimodular</b>. Its inverse is also a whole
            number matrix, so you can always get back.
          </p>
          <p>
            Fig. 1 shows the lattice of the good basis (6, 1), (1, 5). The bad
            basis (20, 13), (27, 19) is U times it, with U = [[3, 2], [4, 3]],
            and draws the very same dots. Two things do not change between
            bases: the points, and the area of the cell the two vectors span.
            That area is the absolute value of the determinant, here 29.
          </p>
          <p>
            What changes is the shape. The good basis has short vectors at
            69.2° to each other. The bad basis has vectors four to six and a half times
            longer, only 2.1° apart. Both are complete descriptions, but only
            the good one makes the grid easy to work with, as part 02 shows.
          </p>
        </Prose>

        <Figure
          id="basis"
          label="One lattice, two bases"
          caption="The grey dots are the lattice. The arrows are the basis vectors and the shaded parallelogram is the cell they span. Switch between the good and the bad basis: the dots do not move and the cell area stays 29, but the vectors grow long and almost parallel, 69.2° apart becomes 2.1°."
        >
          <LwBasis />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Two bases, one lattice"
          question="Show that (20, 13) and (27, 19) generate the same lattice as (6, 1) and (1, 5)."
          steps={[
            { do: '(20, 13) = 3 · (6, 1) + 2 · (1, 5), and (27, 19) = 4 · (6, 1) + 3 · (1, 5).', why: 'So every point of the bad basis is a point of the good lattice. U = [[3, 2], [4, 3]].' },
            { do: 'det U = 3 · 3 − 2 · 4 = 1.', why: 'Determinant ±1 means U has a whole-number inverse.' },
            { do: 'The inverse is [[3, −2], [−4, 3]]: 3 · (20, 13) − 2 · (27, 19) = (6, 1) and −4 · (20, 13) + 3 · (27, 19) = (1, 5).', why: 'So the good vectors are lattice points of the bad basis too.' },
            { do: 'Both determinants: 6 · 5 − 1 · 1 = 29 and 20 · 19 − 13 · 27 = 29.', why: 'The cell area is the same, as it must be.' },
          ]}
          answer={<p>Each basis builds the other with whole numbers, so they generate the same lattice, with cell area 29.</p>}
        />

        <Rail>
          <Takeaway>
            A lattice is every whole-number combination of a basis. Bases of
            the same lattice differ by a whole-number matrix of determinant
            ±1, and share the cell area. Good bases are short and nearly
            square; bad bases are long and skewed.
          </Takeaway>

          <Trap
            claim="A basis with longer vectors describes a bigger, sparser lattice."
            truth="The bad basis here has vectors over 20 long, yet it gives exactly the points of the good one. Length tells you about the description, not about the lattice. The cell area, 29, is what measures how dense the points are."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Is (3, 3) a point of the lattice generated by (6, 1) and (1, 5)? Is (7, 6)?"
          answer="Solve c₁ (6, 1) + c₂ (1, 5) = (3, 3): c₁ = 12/29 and c₂ = 15/29, not whole numbers, so (3, 3) is not in the lattice. (7, 6) = (6, 1) + (1, 5), so it is."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-hard-problems') && (
      <Part
        id="part-hard-problems"
        index={2}
        eyebrow="The hard problems"
        title="Find a short vector, or the point nearest a target"
        lede="Two questions about lattices are easy with a good basis and believed hard with a bad one, even for a quantum computer."
      >
        <Split>
        <Prose>
          <p>
            The <b>shortest vector problem</b> (SVP): given a basis, find a
            nonzero lattice point closest to the origin. Its length is written
            λ<sub>1</sub>. In our lattice the shortest vector is (1, 5), with
            λ<sub>1</sub> = √26 ≈ 5.10.
          </p>
          <p>
            The <b>closest vector problem</b> (CVP): given a basis and a target
            point t that is not on the lattice, find the lattice point nearest
            t.
          </p>
          <p>
            With a good basis there is a quick method for CVP, <b>Babai
            rounding</b> (Babai, 1986). Write t in the basis, t = x<sub>1</sub>{' '}
            b<sub>1</sub> + x<sub>2</sub> b<sub>2</sub>, with real coefficients.
            Round each coefficient to the nearest whole number. The lattice
            point with those whole coefficients is the answer.
          </p>
          <p>
            Rounding moves each coefficient by at most ½, so the answer is at
            most half of each basis vector away from t. With short, nearly
            square vectors that is a small error. With long, skewed vectors the
            same rounding is stretched along vectors over 20 long, and the
            result can be far from t. Fig. 2 shows both on t = (7.6, 11.5).
          </p>
          <p>
            In two dimensions you could just search every nearby point. In
            hundreds of dimensions the number of nearby points is astronomical,
            and the only fast route to the answer is a good basis. That is the
            asymmetry lattice cryptography uses.
          </p>
        </Prose>

        <Figure
          id="babai"
          label="Babai rounding with a good and a bad basis"
          caption="The cross is the target t = (7.6, 11.5). The filled ring is where Babai rounding lands, joined to t by a dashed line; the dashed grey ring is the true closest point. With the good basis they coincide at (8, 11), 0.64 away. Switch to the bad basis: rounding lands on (15, 17), 9.22 away, although the closest point has not moved. Drag the target to find spots where even the good basis misses."
        >
          <LwBabai />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Babai rounding by hand"
          question="Round t = (7.6, 11.5) with the good basis (6, 1), (1, 5), whose determinant is 29."
          steps={[
            { do: 'x₁ = (7.6 · 5 − 11.5 · 1)/29 = 26.5/29 = 0.914.', why: 'Cramer\'s rule for t = x₁ b₁ + x₂ b₂.' },
            { do: 'x₂ = (6 · 11.5 − 1 · 7.6)/29 = 61.4/29 = 2.117.', why: 'The second coefficient.' },
            { do: 'Round to (1, 2): the point 1 · (6, 1) + 2 · (1, 5) = (8, 11).', why: 'Nearest whole coefficients.' },
            { do: 'Distance √(0.4² + 0.5²) = √0.41 = 0.64.', why: 'From (7.6, 11.5) to (8, 11).' },
          ]}
          answer={<p>(8, 11), 0.64 from t, which is the closest point. The bad basis gives coefficients (−5.728, 4.524), rounds to (−6, 5), and lands on (15, 17), 9.22 away.</p>}
        />

        <Rail>
          <Takeaway>
            SVP: find a shortest nonzero lattice point. CVP: find the lattice
            point nearest a target. Babai rounding solves CVP well with a good
            basis and badly with a bad one.
          </Takeaway>

          <RealWorld title="What a quantum computer is known to do">
            Shor&apos;s algorithm needs a hidden period in a group, which
            factoring and discrete logarithms have and lattice problems are not
            known to have. The best known quantum gains are modest: sieving
            for short vectors drops from about 2<sup>0.292 d</sup> steps to about
            2<sup>0.265 d</sup> in dimension d. In April 2024 a preprint claimed
            a fast quantum algorithm for learning with errors; within about
            ten days a flaw was found and the claim was withdrawn.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="With the good basis, Babai rounding sends t = (15.2, 9.6) to (13, 7), 3.41 away. Is that the closest point?"
          answer="No. (14, 12) is 2.68 away. A good basis is not perfectly square here (69.2°, not 90°), so rounding can still miss by one step. It always lands near the answer, which is what makes it useful; a bad basis can land anywhere."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-reduction') && (
      <Part
        id="part-reduction"
        index={3}
        eyebrow="Reduction"
        title="Turning a bad basis into a good one"
        lede="An attacker holding a bad basis tries to improve it. In two dimensions that always works. In hundreds it does not."
      >
        <Split>
        <Prose>
          <p>
            <b>Lattice reduction</b> takes any basis and searches for a better
            one of the same lattice: shorter vectors, closer to square. The
            moves are the unimodular ones from part 01, such as subtracting a
            whole multiple of one basis vector from another.
          </p>
          <p>
            In two dimensions Lagrange and Gauss found a method that always
            finishes with a shortest vector. Keep the shorter vector u first.
            Subtract from the other vector v the whole multiple m of u that
            makes it shortest, where m is the rounded value of ⟨u, v⟩/⟨u, u⟩.
            If the result is still longer than u, stop; otherwise swap and
            repeat. Fig. 3 runs it on the bad basis.
          </p>
          <p>
            <b>LLL</b> (Lenstra, Lenstra and Lovász, 1982) extends this to any
            dimension. It size-reduces each vector against the earlier ones,
            and swaps neighbours when the later one is much shorter than the
            earlier one allows. It runs in polynomial time. On a 3D example,
            the basis (1, 1, 1), (−1, 0, 2), (3, 5, 6), with lengths 1.73,
            2.24 and 8.37, becomes (0, 1, 0), (1, 0, 1), (−2, 0, 1), with
            lengths 1, 1.41 and 2.24, after two swaps.
          </p>
          <p>
            The catch is how well it does in high dimension. LLL only promises
            a first vector within a factor 2<sup>(d − 1)/2</sup> of the shortest.
            At d = 500 that factor is about 10<sup>75</sup>. In practice it does
            far better, about 1.0219<sup>d</sup> (Gama and Nguyen, 2008), but
            that is still about 50,600 at d = 500. Stronger methods such as
            BKZ cost more the closer they get, and the cost grows exponentially
            with how close you ask.
          </p>
        </Prose>

        <Figure
          id="reduce"
          label="Gauss reduction in 2D, and the factors in high dimension"
          caption="Top: step through Gauss reduction of the bad basis (20, 13), (27, 19). Step 1 subtracts 1 times the shorter vector, step 2 subtracts 3 times, step 3 subtracts −1 times, and the basis is (−1, −5), (6, 1): the good lattice again, with a shortest vector first. Bottom: drag the dimension d to read what LLL promises, what it achieves in practice, and the cost exponents of the best known sieves, classical and quantum."
        >
          <LwReduce />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Gauss reduction, step by step"
          question="Reduce the bad basis (20, 13), (27, 19)."
          steps={[
            { do: 'u = (20, 13), v = (27, 19). ⟨u, v⟩/⟨u, u⟩ = 787/569 = 1.38, so m = 1: v − u = (7, 6).', why: '(7, 6) is shorter than u, so it becomes the new u.' },
            { do: 'u = (7, 6), v = (20, 13). 218/85 = 2.56, so m = 3: v − 3u = (−1, −5).', why: 'Shorter again; swap.' },
            { do: 'u = (−1, −5), v = (7, 6). −37/26 = −1.42, so m = −1: v + u = (6, 1).', why: '(6, 1) has length 6.08, longer than |u| = 5.10, so stop.' },
          ]}
          answer={<p>The basis (−1, −5), (6, 1): the good basis up to a sign, with a shortest vector first. Three subtractions undid the scrambling.</p>}
        />

        <Rail>
          <Takeaway>
            Reduction looks for a short, square basis of the same lattice.
            Gauss always succeeds in 2D. LLL is fast in any dimension but only
            approximate, and the approximation gets worse exponentially as the
            dimension grows.
          </Takeaway>

          <Trap
            claim="LLL breaks lattice cryptography, since it finds short vectors in polynomial time."
            truth="It finds vectors that are short only up to a factor growing like 1.0219 to the power d in practice. Lattice schemes are built so that this factor is far too large to help, and that closing the gap needs exponential time."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Why does Gauss reduction stop as soon as the new vector is longer than u?"
          answer="Because then no whole multiple of u can shorten v further, and u is already the shorter of the two. For a 2D basis that also means u is a shortest nonzero lattice vector: here |u| = √26, which matches the search in part 02."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-lwe') && (
      <Part
        id="part-lwe"
        index={4}
        eyebrow="Learning with errors"
        title="A secret hidden near a lattice point"
        lede="Learning with errors, the problem behind ML-KEM and ML-DSA, is a closest vector problem in disguise."
      >
        <Split>
        <Prose>
          <p>
            The <LessonLink id="post_quantum_cryptography" /> lesson built a
            toy learning with errors (LWE) scheme: a public matrix A, a secret
            vector s, and b = A s + e mod q with a small error vector e. It
            encrypted one bit with n = 4, m = 8, q = 97, decrypted it by hand,
            and counted how failures rise with the noise. This part says what
            that problem is in the language of lattices.
          </p>
          <p>
            Take every vector A s mod q, for every possible s, and add every
            vector whose entries are multiples of q. Together they form a
            lattice in m dimensions. So b = A s + e is a lattice point moved
            by the small error e. Recovering s means finding the lattice point nearest b. That is
            a closest vector problem, with the guarantee that the answer is
            close.
          </p>
          <p>
            When the error is shorter than half of λ<sub>1</sub>, the nearest
            lattice point is always the one you started from, so the answer is
            unique. Fig. 4 tries this in 2D with our lattice: λ<sub>1</sub>/2 =
            2.55. An attacker sees A, which is a bad description of the
            lattice, and has to decode anyway.
          </p>
          <p>
            Why trust that this is hard? Regev (2005) proved a worst-case to
            average-case reduction: an algorithm that solves random LWE
            instances could be turned into a quantum algorithm that solves
            approximate SVP in every lattice of a related dimension. Peikert
            (2009) gave a classical version for some parameters, and Ajtai
            (1996) did the same for a related problem. Real parameter sets are
            chosen from the cost of the best known attacks rather than from the
            reduction, but the reduction is why the problem family is trusted.
          </p>
        </Prose>

        <Figure
          id="decode"
          label="Decoding a point moved by a small error"
          caption="The black dot is the lattice point P = (8, 11). Each of the 36 small dots is P moved by an error of length r in a different direction. A filled dot decodes back to P by Babai rounding; a hollow dot does not. The dashed circle has radius λ₁/2 = 2.55. At r = 2 the good basis decodes all 36, the bad basis only 6. Push r to 3 and even the closest point is P in only 24 directions: errors that large are ambiguous."
        >
          <LwDecode />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="When is decoding unique?"
          question="The lattice has λ₁ = √26 ≈ 5.10. A point is moved by an error of length 2. Can the nearest lattice point be anything other than the one it started from?"
          steps={[
            { do: 'Suppose another lattice point Q were nearer: |b − Q| < |b − P| = 2.', why: 'b is the moved point.' },
            { do: '|P − Q| ≤ |P − b| + |b − Q| < 2 + 2 = 4.', why: 'The triangle inequality.' },
            { do: 'P − Q is a nonzero lattice vector, so |P − Q| ≥ λ₁ = 5.10.', why: 'No lattice vector is shorter than λ₁.' },
            { do: '4 < 5.10 contradicts that, so no such Q exists.', why: 'The bound works for any error below λ₁/2 = 2.55.' },
          ]}
          answer={<p>No. Below λ₁/2 the answer is unique. Finding it is the hard part: at error 2 the bad basis decodes only 6 of 36 directions correctly.</p>}
        />

        <Rail>
          <Takeaway>
            LWE is decoding: b = A s + e is a lattice point plus a short error.
            Short errors make the answer unique; a bad description of the
            lattice makes it hard to find.
          </Takeaway>

          <Trap
            claim="The worst-case reduction proves that ML-KEM is secure."
            truth="It says random LWE is at least as hard as approximate lattice problems in the worst case, for parameters that are larger than the ones deployed. ML-KEM's parameters are set by the cost of the best known attacks, and rest on those attacks staying expensive."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="If the error in b were longer than λ₁, what could go wrong even for someone holding a perfect basis?"
          answer="b could be nearer to a different lattice point than the one it came from, so even an exact closest-vector search would return the wrong s. That is why the noise must stay small compared with the lattice spacing, and why decryption can fail when it does not."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-ring') && (
      <Part
        id="part-ring"
        index={5}
        eyebrow="Ring and module LWE"
        title="Polynomials instead of numbers, to shrink the keys"
        lede="Plain LWE needs a large random matrix. Replacing numbers by polynomials gives that matrix a structure that is cheap to store and fast to multiply."
      >
        <Split>
        <Prose>
          <p>
            In plain LWE the public matrix A has m × n random entries. For n in
            the hundreds that is hundreds of thousands of numbers, and
            multiplying by it takes as many steps.
          </p>
          <p>
            <b>Ring LWE</b> replaces each number by a polynomial with n
            coefficients, taken in the ring Z<sub>q</sub>[x]/(x<sup>n</sup> + 1).
            In this ring you add and multiply polynomials as usual, reduce the
            coefficients mod q, and replace x<sup>n</sup> by −1 whenever it
            appears. So a term that would pass x<sup>n − 1</sup> wraps around to
            the start with its sign flipped. This is called negacyclic
            multiplication.
          </p>
          <p>
            Multiplying by a fixed polynomial a is a linear map on the n
            coefficients, so it has an n × n matrix. Fig. 5 draws it for
            n = 4. Each column is the column before, shifted down one place,
            with the entry that falls off the bottom put back on top with its
            sign flipped. One polynomial of n numbers stands for a whole n × n
            matrix. The product can also be computed in about n log n steps
            with the number theoretic transform, instead of n<sup>2</sup>.
          </p>
          <p>
            <b>Module LWE</b> sits between the two: A is a small k × k matrix
            whose entries are ring elements. ML-KEM uses n = 256 and k = 2, 3
            or 4, so ML-KEM-768 works in dimension k n = 768. Its matrix A is
            not even sent: it is expanded from a 32-byte seed. The public key
            is the seed plus t = A s + e, which is 3 polynomials of 256
            coefficients at 12 bits each.
          </p>
        </Prose>

        <Figure
          id="ring"
          label="One ring element is a whole matrix"
          caption="The 4 × 4 matrix of multiplying by a in Z[x]/(x⁴ + 1). Each column is a shifted down one place; entries that wrap around the top (tinted) have their sign flipped, because x⁴ = −1. Pick a = x to see a plain cyclic shift with one sign flip. The readout multiplies by s = 2 − x + x²: the polynomial product and the matrix product agree, 5 − x² + 8x³ for the worked a."
        >
          <LwRing />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A product in Z[x]/(x⁴ + 1)"
          question="Multiply a = 1 + 2x + 3x³ by s = 2 − x + x²."
          steps={[
            { do: 'Ordinary product: 2 + 3x − x² + 8x³ − 3x⁴ + 3x⁵.', why: 'Multiply out and collect powers of x.' },
            { do: 'Replace x⁴ by −1: −3x⁴ becomes +3.', why: 'x⁴ = −1 in this ring.' },
            { do: 'Replace x⁵ = x · x⁴ by −x: 3x⁵ becomes −3x.', why: 'The same rule, one power higher.' },
            { do: 'Collect: (2 + 3) + (3 − 3)x − x² + 8x³ = 5 − x² + 8x³.', why: 'Matches the matrix product in Fig. 5.' },
          ]}
          answer={<p>a · s = 5 − x² + 8x³. Four stored numbers did the work of a 4 × 4 matrix.</p>}
        />

        <Rail>
          <Takeaway>
            Ring LWE uses polynomials in Z<sub>q</sub>[x]/(x<sup>n</sup> + 1),
            where x<sup>n</sup> = −1. One polynomial stands for an n × n matrix.
            Module LWE uses a k × k matrix of them; ML-KEM-768 has k = 3, n = 256.
          </Takeaway>

          <Trap
            claim="The extra structure is free security-wise."
            truth="Structure is something an attacker could exploit. Some attacks do use it for special related problems, but none is known that exploits the module structure at ML-KEM's parameters. Module rank k is partly a hedge: it keeps the scheme closer to plain LWE than a pure ring scheme."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="In Z[x]/(x⁴ + 1), what is x³ times x? What is x³ times x²?"
          answer="x³ · x = x⁴ = −1. x³ · x² = x⁵ = x · x⁴ = −x."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-kem') && (
      <Part
        id="part-kem"
        index={6}
        eyebrow="Inside ML-KEM"
        title="An encryption with a noise budget"
        lede="ML-KEM's core is a module-LWE encryption of a 256-bit message. Decryption works because the noise stays inside a budget."
      >
        <Split>
        <Prose>
          <p>
            The private key is a short vector s of k polynomials, with small
            coefficients drawn from a <b>centred binomial distribution</b>: the
            sum of η coin flips minus the sum of η more. Its values lie between
            −η and η, with variance η/2. The public key is A and t = A s + e,
            with e drawn the same way.
          </p>
          <p>
            To encrypt a message m of n bits, the sender draws fresh small r,
            e<sub>1</sub> and e<sub>2</sub>, and sends
          </p>
          <MathText value="\begin{gathered} u = A^{T} r + e_1, \\ v = t^{T} r + e_2 + \lceil q/2 \rfloor\, m. \end{gathered}" display />
          <p>
            Each message bit sits in one coefficient of v, as 0 or as ⌈q/2⌋,
            which is 1665 for q = 3329. To decrypt, compute w = v − sᵀu. The
            terms with A cancel and leave
          </p>
          <MathText value="w = \lceil q/2 \rfloor\, m + \left( e^{T} r - s^{T} e_1 + e_2 \right)." display />
          <p>
            Read each coefficient as 1 when its centred value is nearer ±q/2
            than 0, that is when it is larger than q/4 in size. That is right
            as long as the noise in brackets stays inside ±q/4. Each noise
            coefficient sums k n products of two small numbers, so its
            variance is k n η<sup>2</sup>/2 + η/2.
          </p>
          <p>
            Fig. 6 runs 200 toy exchanges with n = 8. At q = 3329, k = 2 and
            η = 2 the spread is 5.74 and q/4 is 832, so nothing ever fails. At
            q = 97, q/4 is only 24.25: η = 2 still gives no wrong bits, η = 3
            gives 6 of 1,600, and k = 3 gives 30.
          </p>
        </Prose>

        <Figure
          id="budget"
          label="The decryption noise against the budget ±q/4"
          caption="The histogram is the decryption noise of 1,600 message bits: 200 seeded exchanges of 8 bits each. A bit decrypts correctly while its noise stays inside ±q/4, the dashed lines. Start at q = 97, k = 2, η = 3: the tails cross the lines and 6 bits are wrong, close to the normal estimate of 7.5. Choose η = 2 and none are. Choose q = 3329 and the budget, 832, is off the chart."
        >
          <LwBudget />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Reading a decrypted coefficient"
          question="In the toy exchange at seed 1 (n = 8, k = 2, q = 3329, η = 2), the centred coefficients of w are 15, −2, −1664, −1656, 0, −4, −6 and −1647. What message was sent?"
          steps={[
            { do: 'q/4 = 832.25. Sizes above it: −1664, −1656 and −1647.', why: 'Those are nearer ±q/2 than 0.' },
            { do: 'The message is 0, 0, 1, 1, 0, 0, 0, 1.', why: 'Positions 3, 4 and 8 read as 1.' },
            { do: 'The noise is 15, −2, 0, 8, 0, −4, −6, 17: for example −1656 = 1665 + 8 mod 3329.', why: 'Each value is ⌈q/2⌋ m plus its noise.' },
            { do: 'The largest noise, 17, is far inside 832.', why: 'So every bit was safe.' },
          ]}
          answer={<p>00110001. Both sides then hash the message into the shared key; in the lab they agree on the toy key 79eb7b1c.</p>}
        />

        <Rail>
          <Takeaway>
            Decryption gives ⌈q/2⌋ m plus noise eᵀr − sᵀe1 + e2, of variance
            k n η<sup>2</sup>/2 + η/2. A bit is right while its noise stays inside
            ±q/4. Parameters trade noise, which gives security, against q,
            which gives room.
          </Takeaway>

          <RealWorld title="What the real ML-KEM adds">
            It compresses u and v, which adds rounding noise, and FIPS 203
            states a failure probability of about 2<sup>−164</sup> for
            ML-KEM-768. It derives the shared key with SHA-3 hashes, and on
            decapsulation it re-encrypts the recovered message and checks the
            ciphertext matches (the Fujisaki-Okamoto transform), so tampered
            ciphertexts reveal nothing. Sizes follow from the encoding: an
            encapsulation key is 384 k + 32 bytes and a ciphertext 32 times
            (10 k + 4) bytes, giving 800 and 768 bytes for ML-KEM-512, 1,184
            and 1,088 for ML-KEM-768, and 1,568 and 1,568 for ML-KEM-1024 (whose
            ciphertext uses 11 and 5 bits).
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Why can't the designers simply make the noise tiny, so decryption never fails?"
          answer="Because the noise is the security. With no error, t = A s and s falls to Gaussian elimination, as the overview lesson showed. The noise must be large enough to hide s and small enough to decrypt; q sets how much room there is between the two."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-signatures') && (
      <Part
        id="part-signatures"
        index={7}
        eyebrow="Inside ML-DSA"
        title="A signature that throws some attempts away"
        lede="ML-DSA signs by proving it knows a short secret. Done naively, each signature leaks a little of that secret; rejection sampling stops the leak."
      >
        <Split>
        <Prose>
          <p>
            Start with a proof of knowledge. The signer has a short secret s
            and publishes t = A s (the real scheme adds a small error and
            rounds; this part leaves that out). To prove it knows s, it draws
            a random masking vector y, sends w = A y, receives a small
            challenge c, and answers z = y + c s. The verifier checks that
            A z − c t = w, which holds because A z − c t = A y.
          </p>
          <p>
            The <b>Fiat-Shamir</b> trick turns this into a signature: instead
            of a verifier choosing c, the signer computes c by hashing w
            together with the message. Anyone can recompute the hash and run
            the same check.
          </p>
          <p>
            The problem is z. It is the secret plus a mask, z = y + c s. On
            average the mask cancels: the average of c · z<sub>i</sub> over many
            signatures is s<sub>i</sub>. An eavesdropper who collects enough
            signatures can read the secret off the averages. Fig. 7 does this
            with a toy signer whose y is uniform from −20 to 20.
          </p>
          <p>
            The fix (Lyubashevsky, 2009) is <b>rejection sampling</b>. Publish
            z only if every coefficient is within γ − β of zero, where y runs
            up to γ and β is the largest size c s can have; otherwise throw it
            away and try again with a new y. Every value in that narrower range
            is equally likely whatever s is, so the published z carries no
            information about s. The cost is retries.
          </p>
        </Prose>

        <Figure
          id="aborts"
          label="The secret leaking through unfiltered signatures"
          caption="Bars: the average of c · zᵢ over the signatures seen, for the toy secret s = (1, −1, 0, 1), shown as black ticks. With no rejection the bars walk onto the ticks: after 20,000 signatures they are 0.98, −0.89, 0.01, 1.02, and rounding recovers all of s. Switch on rejection: the bars stay near 0 (0.01, 0.13, −0.08, −0.01), and each signature takes about 1.2 attempts."
        >
          <LwAborts />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The leak, and the price of stopping it"
          question="The toy signer has n = 4 coefficients, y uniform from −20 to 20, c = ±1 and β = 1. Why does the average of c · zᵢ tend to sᵢ without rejection, and what fraction of attempts survive with it?"
          steps={[
            { do: 'c · zᵢ = c · yᵢ + c² sᵢ = c · yᵢ + sᵢ.', why: 'c² = 1.' },
            { do: 'c · yᵢ averages to 0, so c · zᵢ averages to sᵢ.', why: 'y is symmetric about 0 and independent of c.' },
            { do: 'With rejection, keep zᵢ in −19..19: 39 of the 41 values of yᵢ survive for each coefficient.', why: 'γ − β = 19.' },
            { do: 'All four survive with probability (39/41)⁴ = 0.819.', why: 'The coefficients are independent.' },
          ]}
          answer={<p>About 82% of attempts are published, so a signature takes about 1.22 attempts on average; the lab measures 24,347 attempts for 20,000 signatures, 1.217 each. The real ML-DSA has stricter checks and repeats a few times per signature on average.</p>}
        />

        <Rail>
          <Takeaway>
            ML-DSA proves knowledge of a short s by publishing z = y + c s with
            c from a hash. Without rejection, z leaks s. Rejection sampling
            publishes only z values that look the same for every s, at the cost
            of retries.
          </Takeaway>

          <RealWorld title="ML-DSA in numbers">
            FIPS 204 uses q = 8380417 and n = 256, with module ranks 4 × 4,
            6 × 5 and 8 × 7. Public keys are 32 + 320 k bytes: 1,312, 1,952 and
            2,592 for ML-DSA-44, 65 and 87. Signatures are 2,420, 3,309 and
            4,627 bytes, mostly the l polynomials of z at 18 or 20 bits per
            coefficient.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Why must the challenge c come from a hash of w and the message, rather than being chosen by the signer?"
          answer="If the signer could pick c after seeing the check, it could pick z first and then solve for a w that passes, without knowing s. Hashing w with the message fixes c only after w is committed, as a verifier choosing c would."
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
            Lattice cryptography hides a short secret behind a bad description
            of a lattice. Reduction cannot repair the description in hundreds
            of dimensions, structure keeps keys to kilobytes, a noise budget
            lets decryption work, and rejection sampling keeps signatures from
            leaking.
          </Takeaway>

          <SelfCheck
            question="Which single change in Fig. 6 would make the toy at q = 97, k = 3, η = 3 decrypt every bit correctly?"
            answer="Raise q. At q = 257 the budget q/4 is 64.25 and none of the 1,600 bits fail. Lowering η or k would also help, but they also lower the noise that protects s."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below has three benches: a 2D lattice to reduce and round on, a toy module-LWE encryption with its noise budget and one full exchange, and a toy signer to eavesdrop on with rejection switched on or off. All of it is a toy: small numbers, and not secure. Next in the course is <LessonLink id="code_and_hash_cryptography" />, the two families that rest on assumptions other than lattices.</>}
        settled={[
          'Tell whether two bases give the same lattice.',
          'Run Babai rounding and explain why a bad basis fails.',
          'Reduce a 2D basis by Gauss, and say what LLL promises.',
          'Read LWE as decoding a point near a lattice.',
          'Multiply in Z[x]/(xⁿ + 1).',
          'Follow an ML-KEM encryption and its noise budget.',
          'Explain rejection sampling in ML-DSA.',
        ]}
        deferred={[
          {
            k: 'Deploying the standards',
            v: <>Hybrid key exchange, migration and the sizes on the wire are in <LessonLink id="post_quantum_cryptography" />; the standards, their attacks and their use are in <LessonLink id="nist_standards_and_attacks" />.</>,
          },
          {
            k: 'What breaks the old schemes',
            v: <>The quantum side of the story is <LessonLink id="shors_algorithm" />.</>,
          },
          {
            k: 'Further reading',
            v: 'C. Peikert, A Decade of Lattice Cryptography, Foundations and Trends in Theoretical Computer Science (2016). O. Regev, On lattices, learning with errors, random linear codes, and cryptography, STOC 2005 and J. ACM (2009). D. Micciancio and O. Regev, Lattice-based Cryptography, in D. J. Bernstein, J. Buchmann and E. Dahmen (eds.), Post-Quantum Cryptography, Springer (2009). L. Babai, On Lovász lattice reduction and the nearest lattice point problem (1986). A. K. Lenstra, H. W. Lenstra and L. Lovász, Factoring polynomials with rational coefficients (1982). N. Gama and P. Q. Nguyen, Predicting lattice reduction, EUROCRYPT 2008. V. Lyubashevsky, Fiat-Shamir with aborts, ASIACRYPT 2009. NIST FIPS 203 (ML-KEM) and FIPS 204 (ML-DSA), August 2024.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

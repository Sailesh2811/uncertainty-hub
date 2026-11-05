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
import IsCurve from './figures/IsCurve.jsx'
import IsVelu from './figures/IsVelu.jsx'
import IsGraph from './figures/IsGraph.jsx'
import IsSidh from './figures/IsSidh.jsx'
import IsSecrets from './figures/IsSecrets.jsx'
import IsMq from './figures/IsMq.jsx'
import IsForms from './figures/IsForms.jsx'
import IsInvariant from './figures/IsInvariant.jsx'
import './chapters.css'

/**
 * Isogeny and Multivariate Cryptography, the Post-Quantum Cryptography
 * elective (AICTE: "isogeny and multivariate cryptography", and the attacks
 * that broke some schemes).
 *
 * Two families, each with a scheme that broke in 2022. The chapter is
 * precise about what broke: SIDH fell because it published torsion-point
 * images, not because isogeny problems fell; Rainbow fell to an attack on
 * its layers, while plain unbalanced oil and vinegar stands.
 *
 *  - 01 elliptic curves over a finite field, and why Shor ends ECC.
 *  - 02 isogenies: maps between curves, Vélu's formulas, the j-invariant.
 *  - 03 the supersingular 2-isogeny graph for p = 431, and the path problem.
 *  - 04 SIDH, computed for p = 431.
 *  - 05 the 2022 break, and what survived: CSIDH, SQIsign.
 *  - 06 multivariate quadratic systems and the cost of guessing.
 *  - 07 oil and vinegar: sign by linear algebra, verify by evaluation.
 *  - 08 Kipnis-Shamir, UOV, Rainbow and its break.
 *  - 09 the chapter on one page.
 *
 * Follows De Feo, "Mathematics of isogeny based cryptography" (2017 notes),
 * Costello, "Supersingular isogeny key exchange for beginners" (the p = 431
 * example), Washington, Elliptic Curves (Vélu, Thm 12.16), Castryck and
 * Decru (Eurocrypt 2023), Bernstein, Buchmann and Dahmen (the multivariate
 * chapter), Kipnis, Patarin and Goubin (1999) and Beullens (2022).
 *
 * Every number comes from lib/pqc/isogenyMultivariate.js; the chapter test
 * pins them. Everything is toy sized and not secure, and the chapter says so.
 */

const FIGURES = ['curve', 'velu', 'graph', 'sidh', 'secrets', 'mq', 'forms', 'invariant']

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="rsa_and_the_quantum_threat" /> (modular arithmetic, and why Shor breaks RSA), <LessonLink id="post_quantum_cryptography" /> (why new families are needed) and <LessonLink id="matrices_and_operators" /> (solving a linear system).</> },
  { k: 'Figures', v: '8, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Eight worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'The points of an elliptic curve over a finite field form a group. Its discrete logarithm problem is hard for classical computers and easy for Shor’s algorithm.', rests: 'y² = x³ + 3x + 2 over F₉₇ has 103 points; G = (0, 14) plus H = (1, 43) is (64, 70). A toy exchange with secrets 17 and 42 agrees on (61, 63) (Fig. 1).' },
  { claim: 'An isogeny is a map between curves that respects addition. Its kernel decides it, and Vélu’s formulas compute the target curve from the kernel.', rests: 'The three points of order 2 on y² = x³ + x over the field with 431² elements give three 2-isogenies, to j = 1728, 19 and 19 (Fig. 2).' },
  { claim: 'Supersingular curves joined by 2-isogenies form a graph with about p/12 vertices and three edges at each. Finding a path between two given curves is the hard problem.', rests: 'For p = 431: 37 vertices, diameter 7; a random walk from 1728 is 0.096 from uniform after 20 steps (Fig. 3).' },
  { claim: 'In SIDH each party walks a secret path and publishes the end curve and the images of the other party’s torsion points. Both reach curves with the same j.', rests: 'With a = 7 and b = 2: Alice reaches j = 150, Bob j = 234, and both end at j = 304 + 67i (Fig. 4).' },
  { claim: 'In 2022 Castryck and Decru recovered SIDH secrets from those published images. The general path problem was not broken, and schemes that publish no such images (CSIDH, SQIsign) were not affected.', rests: 'At toy size, secrets 7 and 15 reach the same j = 150, but only 7 reproduces the published images (Fig. 5).' },
  { claim: 'Solving m random quadratic equations over GF(q) by guessing takes about qᵐ tries; the general problem is NP-hard.', rests: 'q = 31, m = 2: 961 tries expected, 455 in one seeded forgery. q = 256, m = 44 would need 2³⁵² (Fig. 6).' },
  { claim: 'Oil and vinegar hides a quadratic system with no oil-times-oil terms. Fixing the vinegar leaves linear equations in the oil, which the owner solves.', rests: 'Target (7, 19): vinegar (19, 0, 16, 30), oil (20, 19), signature (2, 25, 30, 1, 28, 7), and the public key confirms it (Fig. 7).' },
  { claim: 'Balanced oil and vinegar leaks its oil space as an invariant subspace; unbalanced oil and vinegar (UOV) does not. Rainbow, a layered variant, was broken in 2022; UOV stands.', rests: 'The span of O and its image is 2 for every balanced toy key and 4 for every unbalanced one (Fig. 8).' },
]

export default function IsogenyMultivariateChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('isogeny_and_multivariate', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="isogeny_and_multivariate"
        title="Isogeny and Multivariate Cryptography"
        lede="Two more families of schemes built to resist a quantum computer. One hides a secret path between elliptic curves; the other hides an easy system of quadratic equations inside a hard-looking one. Each family had a leading scheme broken in 2022, and this lesson is careful about exactly what broke and what did not. Every example is toy sized and not secure."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Add points on an elliptic curve over a finite field, and say why Shor’s algorithm ends elliptic-curve cryptography.</li>
            <li>Explain what an isogeny is and how its kernel decides it.</li>
            <li>Describe the supersingular isogeny graph and the hard problem it gives.</li>
            <li>Follow a toy SIDH exchange, and name the extra information it publishes.</li>
            <li>Say what the 2022 attack on SIDH used, and which schemes it did not touch.</li>
            <li>Sign and verify with a toy oil-and-vinegar key.</li>
            <li>Explain why balanced oil and vinegar broke, why UOV stands, and what happened to Rainbow.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-curves') && (
      <Part
        id="part-curves"
        index={1}
        eyebrow="Elliptic curves"
        title="Points on a curve form a group"
        lede="An elliptic curve over a finite field is a finite set of points with a way to add them. Its hard problem protects most of today’s key exchanges, and Shor’s algorithm solves it."
      >
        <Split>
        <Prose>
          <p>
            An elliptic curve is the set of solutions of an equation of this
            form, plus one extra point called the point at infinity, written ∞:
          </p>
          <MathText value="y^2 = x^3 + Ax + B" display />
          <p>
            We take x and y from a finite field: the numbers 0 to p − 1 with
            arithmetic mod p, for a prime p. The toy curve here is
            y² = x³ + 3x + 2 with p = 97. It has 102 finite points and ∞, 103
            in all. Hasse’s theorem says the count is always within 2√p of
            p + 1, and 103 is.
          </p>
          <p>
            Two points add by a fixed rule. Draw the line through P and Q. It
            meets the curve in a third point; reflect that point in the x
            axis, and the result is P + Q. With the slope λ of the line, this
            becomes arithmetic mod p:
          </p>
          <MathText value="x_3 = \lambda^2 - x_1 - x_2, \qquad y_3 = \lambda (x_1 - x_3) - y_1" display />
          <p>
            Adding a point to itself k times gives kP. Computing kP is fast:
            double and add, about log₂ k steps. Going back, from G and kG to
            k, is the elliptic-curve discrete logarithm problem. For a curve
            with about 2²⁵⁶ points the best classical method takes about
            2¹²⁸ steps.
          </p>
          <p>
            Shor’s algorithm solves this problem in polynomial time, just as it
            factors (<LessonLink id="rsa_and_the_quantum_threat" />). So the
            elliptic-curve key exchange in today’s TLS falls to a large
            quantum computer, along with RSA. The curves in the rest of this
            lesson are used differently: the secret is a map between curves,
            not a multiple of a point.
          </p>
        </Prose>

        <Figure
          id="curve"
          label="The 102 finite points of y² = x³ + 3x + 2 over F₉₇"
          caption="Each dot is a point (x, y) with both coordinates from 0 to 96. Add mode rings G = (0, 14), H = (1, 43) and their sum (64, 70). Multiply mode rings kG: move k and watch the multiple jump around the grid with no visible pattern. That lack of pattern is the discrete logarithm problem. Since 103 is prime, every point except ∞ generates the whole group."
        >
          <IsCurve />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Adding G and H"
          question="On y² = x³ + 3x + 2 over F₉₇, add G = (0, 14) and H = (1, 43)."
          steps={[
            { do: 'λ = (43 − 14)/(1 − 0) = 29.', why: 'The slope of the line through the two points.' },
            { do: 'x = 29² − 0 − 1 = 840 ≡ 64 (mod 97).', why: 'x₃ = λ² − x₁ − x₂.' },
            { do: 'y = 29 × (0 − 64) − 14 = −1870 ≡ 70 (mod 97).', why: 'y₃ = λ(x₁ − x₃) − y₁.' },
            { do: 'Check: 70² ≡ 50 and 64³ + 3 × 64 + 2 ≡ 50 (mod 97).', why: 'The sum lies on the curve.' },
          ]}
          answer={<p>G + H = (64, 70). In a toy exchange, Alice sends 17G = (8, 76), Bob sends 42G = (88, 64), and both compute 714G = (61, 63).</p>}
        />

        <Rail>
          <Takeaway>
            Curve points add by a chord-and-tangent rule. kP is easy to
            compute and hard to undo classically, but Shor’s algorithm undoes
            it, so elliptic-curve cryptography is not post-quantum.
          </Takeaway>

          <Trap
            claim="Isogeny cryptography uses elliptic curves, so Shor breaks it too."
            truth="Shor solves the discrete logarithm in a group of points. Isogeny schemes hide a map between different curves, and no polynomial-time quantum algorithm is known for finding such maps."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="The toy curve has 103 points. G = (0, 14) has order 103. What is 102G?"
          answer="103G = ∞, so 102G = −G, the reflection of G: (0, −14) = (0, 83)."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-isogenies') && (
      <Part
        id="part-isogenies"
        index={2}
        eyebrow="Isogenies"
        title="Maps between curves, decided by their kernels"
        lede="An isogeny sends the points of one curve to the points of another and respects addition. Choose which points go to ∞, and the isogeny is fixed."
      >
        <Split>
        <Prose>
          <p>
            An isogeny φ from a curve E to a curve E′ is a map given by
            fractions of polynomials that sends ∞ to ∞ and respects addition:
            φ(P + Q) = φ(P) + φ(Q). The points that φ sends to ∞ form its
            kernel, a finite subgroup of E. For the isogenies used here, the
            size of the kernel is the degree of φ.
          </p>
          <p>
            The kernel decides everything. Vélu’s formulas (1971) take a finite
            subgroup of E and return the target curve and the map. For a
            kernel point (x<sub>Q</sub>, y<sub>Q</sub>) of order 2 they read:
          </p>
          <MathText value="v = 3x_Q^2 + A, \qquad w = x_Q v, \qquad A' = A - 5v, \qquad B' = B - 7w" display />
          <p>
            Curves are told apart by their j-invariant. Two curves with the
            same j are isomorphic: the same curve written in different
            coordinates. So a vertex in the pictures that follow is a j value.
          </p>
          <MathText value="j = 1728 \cdot \frac{4A^3}{4A^3 + 27B^2}" display />
          <p>
            From here on the field is larger: F<sub>p²</sub>, the numbers
            a + bi with a and b mod p = 431 and i² = −1. The starting curve
            is E0: y² = x³ + x, with j = 1728, which is 4 mod 431. Its points
            of order 2 are where y = 0: the roots of x³ + x, namely x = 0, i
            and −i. Each one is the kernel of a different 2-isogeny.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="velu"
            label="Three 2-isogenies out of j = 1728"
            caption="Choose which point of order 2 is the kernel. Vélu’s formulas give the target curve and its j. The kernel x = 0 gives y² = x³ − 4x, whose j is again 1728: a loop. The kernels x = i and x = −i give two different curves, both with j = 19, so they are isomorphic. In the graph of Fig. 3 these are the three edges out of 1728."
          >
            <IsVelu />
          </Figure>

          <Takeaway>
            An isogeny is fixed by its kernel. Vélu turns a kernel into the
            target curve. The j-invariant names a curve up to isomorphism.
          </Takeaway>
        </Rail>
        </Split>

        <Split lean>
        <Worked
          title="The j of the starting curve and of one neighbour"
          question="E0 is y² = x³ + x over F₄₃₁(i). Find its j, and the curve the 2-isogeny with kernel (0, 0) reaches."
          steps={[
            { do: 'A = 1, B = 0, so j = 1728 × 4/4 = 1728 ≡ 4 (mod 431).', why: 'The 27B² term vanishes.' },
            { do: 'Kernel x = 0: v = 3 × 0 + 1 = 1, w = 0 × 1 = 0.', why: 'Vélu for a point of order 2.' },
            { do: 'A′ = 1 − 5 = −4, B′ = 0 − 0 = 0.', why: 'A′ = A − 5v, B′ = B − 7w.' },
            { do: 'j′ = 1728 × 4(−64)/(4(−64)) = 1728.', why: 'Again B′ = 0.' },
          ]}
          answer={<p>E0 has j = 1728, and the kernel (0, 0) leads to y² = x³ − 4x, a different equation with the same j: a loop at 1728.</p>}
        />

        <Rail>
          <RealWorld title="Composing small steps">
            A kernel of order 2⁴ = 16 is not handled in one go. Its isogeny is
            four 2-isogenies in a row, each from a kernel of order 2. That is
            how SIDH computes long secret walks with small formulas.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Kernels x = i and x = −i give different equations with the same j. Are the two target curves the same vertex of the graph?"
          answer="Yes. Equal j means isomorphic curves, and the graph has one vertex per j. That is why vertex 1728 has two edges to 19."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-graph') && (
      <Part
        id="part-graph"
        index={3}
        eyebrow="The isogeny graph"
        title="A graph where every vertex is a curve"
        lede="Supersingular curves joined by 2-isogenies form a small, tangled graph. Finding a path between two of its vertices is the hard problem isogeny cryptography rests on."
      >
        <Split>
        <Prose>
          <p>
            Supersingular curves are a special class of elliptic curves. Over
            F<sub>p²</sub> there are only about p/12 of them, counted by j:
            exactly ⌊p/12⌋ + 2 when p leaves remainder 11 on division by 12.
            For p = 431 that is 35 + 2 = 37.
          </p>
          <p>
            Join two of them by an edge when a 2-isogeny maps one to the
            other. Every curve has three subgroups of order 2, so every vertex
            has three edges, counted with multiplicity. The result is the
            supersingular 2-isogeny graph. The edges out of a vertex j are the
            roots Y of the modular polynomial Φ₂(j, Y), which is how the graph
            for p = 431 was computed and checked.
          </p>
          <p>
            The graph mixes fast. It is an expander, in fact a Ramanujan
            graph (Pizer, 1990): a random walk forgets where it started after
            a number of steps proportional to log p. For p = 431, a walk from
            1728 is 0.619 from the uniform distribution after 5 steps, 0.324
            after 10 and 0.096 after 20. The diameter is 7.
          </p>
          <p>
            The hard problem: given two supersingular curves, find an isogeny
            between them, a path in this graph. With 37 vertices a computer
            finds one instantly. A real parameter has p near 2⁴³⁴, so about
            2⁴³⁰ vertices. No known classical or quantum algorithm finds paths
            in time polynomial in log p.
          </p>
        </Prose>

        <Figure
          id="graph"
          label="The supersingular 2-isogeny graph for p = 431"
          caption="37 curves, each a dot, on rings by distance from j = 1728 at the centre; lines are 2-isogenies (loops and doubled edges drawn once). Path mode draws a shortest path: to j = 0 it takes 7 steps, the most any pair needs. Walk mode shades each curve by the chance a random walk of k steps ends there: by 20 steps the shading is nearly even, 0.096 from uniform."
        >
          <IsGraph />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Counting the vertices"
          question="How many supersingular j-invariants are there for p = 431, and roughly how many for a prime near 2⁴³⁴?"
          steps={[
            { do: '431 = 12 × 35 + 11.', why: 'The remainder picks the correction.' },
            { do: '⌊431/12⌋ + 2 = 35 + 2 = 37.', why: 'The count for remainder 11.' },
            { do: '2⁴³⁴/12 ≈ 2⁴³⁰.', why: 'log₂ 12 ≈ 3.6.' },
          ]}
          answer={<p>37 vertices for the toy prime, about 2⁴³⁰ for a real one. Exhaustive search is out of the question at that size.</p>}
        />

        <Rail>
          <Takeaway>
            Supersingular curves and their 2-isogenies form a graph with about
            p/12 vertices and three edges each. It mixes fast, and finding a
            path between two given curves is hard.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="A walk takes four steps from 1728. Using the rings of Fig. 3, can it end at j = 0?"
          answer="No. j = 0 is at distance 7 from 1728, so any path to it needs at least 7 steps."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-sidh') && (
      <Part
        id="part-sidh"
        index={4}
        eyebrow="SIDH"
        title="Two secret walks that end at the same curve"
        lede="SIDH, the supersingular isogeny Diffie-Hellman exchange, lets two parties take secret walks and still meet. To make that work, each must publish more than a curve."
      >
        <Split>
        <Prose>
          <p>
            SIDH (Jao and De Feo, 2011) picks a prime p = 2<sup>eA</sup>·3<sup>eB</sup> − 1.
            The toy prime is 431 = 2⁴·3³ − 1. Then E0 has all points of order
            16 and of order 27 defined over F<sub>p²</sub>. Alice gets two
            points P<sub>A</sub>, Q<sub>A</sub> of order 16; Bob gets
            P<sub>B</sub>, Q<sub>B</sub> of order 27.
          </p>
          <p>
            Alice picks a secret a from 0 to 15. Her kernel is generated by
            P<sub>A</sub> + aQ<sub>A</sub>, a point of order 16, so her
            isogeny is a walk of four 2-steps. Bob picks b from 0 to 26 and
            walks three 3-steps with kernel P<sub>B</sub> + bQ<sub>B</sub>.
          </p>
          <p>
            Isogeny walks do not commute, so each party cannot just repeat its
            walk from the other’s curve. Alice needs to know where her kernel
            point lands on Bob’s curve. So Bob publishes, with his curve E<sub>B</sub>,{' '}
            the images φ<sub>B</sub>(P<sub>A</sub>) and φ<sub>B</sub>(Q<sub>A</sub>),
            and Alice does the same for Bob. These are called torsion-point
            images.
          </p>
          <p>
            Alice then walks from E<sub>B</sub> with kernel
            φ<sub>B</sub>(P<sub>A</sub>) + aφ<sub>B</sub>(Q<sub>A</sub>), and
            Bob walks from E<sub>A</sub> in the same way. They end on
            isomorphic curves, and the shared key is their j-invariant.
          </p>
        </Prose>

        <Figure
          id="sidh"
          label="The SIDH square, computed for p = 431"
          caption="Top left is E0, j = 1728. Alice’s four 2-steps reach EA (top right); Bob’s three 3-steps reach EB (bottom left). The dashed arrows are the second walks, which need the published images. Move either secret: the two keys printed below always match. With a = 7 and b = 2, Alice publishes j = 150, Bob j = 234, and both end at j = 304 + 67i."
        >
          <IsSidh />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The default exchange"
          question="Run toy SIDH with a = 7 and b = 2."
          steps={[
            { do: 'Alice: 1728 → 19 → 234 → 189 → 150.', why: 'Four 2-isogenies; each step is an edge of Fig. 3.' },
            { do: 'Bob: 1728 → 102 → 143 → 234.', why: 'Three 3-isogenies, a different graph.' },
            { do: 'Each sends its curve and the images of the other’s two points.', why: 'The other side needs them to place its kernel.' },
            { do: 'Alice from j = 234 and Bob from j = 150 both end at j = 304 + 67i.', why: 'The shared key.' },
          ]}
          answer={<p>The shared key is j = 304 + 67i. With 16 × 27 = 432 secret pairs and only 37 vertices, this toy is trivial to break; real SIKE used a prime near 2⁴³⁴.</p>}
        />

        <Rail>
          <Takeaway>
            In SIDH each party walks a secret isogeny and publishes the end
            curve plus the images of the other party’s two torsion points.
            Both reach curves with the same j.
          </Takeaway>

          <RealWorld title="SIKE">
            SIKE, the standardised form of SIDH, reached the fourth round of
            NIST’s process in 2022. Its public keys were among the smallest of
            any candidate, at the cost of slow computation.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Why could Alice not reach the shared curve by repeating her own four steps starting from Bob’s curve?"
          answer="Her kernel is a specific subgroup of E0. On Bob’s curve she needs that subgroup’s image under Bob’s isogeny, which only Bob can compute. That is why Bob publishes the images of her points."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-break') && (
      <Part
        id="part-break"
        index={5}
        eyebrow="The 2022 break"
        title="The extra information was enough"
        lede="In July 2022 SIDH was broken on an ordinary computer. The attack used exactly the torsion-point images SIDH had to publish."
      >
        <Split>
        <Prose>
          <p>
            Castryck and Decru showed how to recover Alice’s secret from her
            public curve and the images of Bob’s points. Their method builds
            a higher-dimensional isogeny, between products of two curves,
            using a 1997 theorem of Kani. It recovers the secret one step at a
            time. Their paper reports recovering a key for the smallest SIKE
            parameters in about an hour on a single core. Maino and
            Martindale found a similar attack at the same time, and Robert
            extended it to run in polynomial time for any starting curve.
          </p>
          <p>
            Be precise about what broke. The attack needs the torsion-point
            images, and it needs to know how the isogeny acts on them. It does
            not find paths between arbitrary curves in the graph of Fig. 3.
            The general isogeny path problem is still believed hard, for
            classical and quantum computers.
          </p>
          <p>
            Schemes that publish no torsion-point images were not affected.
            CSIDH (2018) uses a commutative action of a group on curves defined
            over F<sub>p</sub>, so the two walks commute and nothing extra is
            sent. It has its own weakness: a known quantum algorithm runs in
            subexponential time against it, which forces larger primes.
            SQIsign (2020) is a signature with very small keys and signatures;
            it was submitted to NIST’s call for additional signatures in 2023.
          </p>
          <p>
            Fig. 5 shows, at toy size, that the images carry information. It
            is not the real attack: at real size no one can try every secret.
          </p>
        </Prose>

        <Figure
          id="secrets"
          label="What Alice’s public data reveals, at toy size"
          caption="Each cell is a possible secret a′ from 0 to 15 and the j its walk reaches. Outlined cells reach the same j as Alice’s published curve; the filled cell also reproduces her published torsion-point images. With a = 7, secrets 7 and 15 both reach j = 150, so the curve alone does not single out the secret, but only 7 reproduces the images."
        >
          <IsSecrets />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Narrowing the secret at toy size"
          question="Alice’s secret is 7 and she publishes a curve with j = 150 and two point images. An attacker tries all 16 secrets. What do they learn from the curve alone, and from the images?"
          steps={[
            { do: 'Walk all 16 kernels from E0 and record each j.', why: 'There are only 16 candidates here.' },
            { do: 'Two secrets, 7 and 15, reach j = 150.', why: 'The curve alone leaves two candidates.' },
            { do: 'Push Bob’s points along both walks; only 7 gives the published images.', why: 'The images pin the secret.' },
          ]}
          answer={<p>The images single out a = 7. At real size, trying 2²¹⁶ secrets is impossible; the 2022 attack used the images through Kani’s theorem instead.</p>}
        />

        <Rail>
          <Trap
            claim="The 2022 attack broke isogeny-based cryptography."
            truth="It broke SIDH and SIKE, which publish torsion-point images. The general problem of finding an isogeny between two curves is not affected, and CSIDH and SQIsign do not publish those images."
          />

          <Takeaway>
            The attack recovered SIDH secrets from the torsion-point images.
            SIKE was withdrawn; isogeny schemes that publish no such images
            continue.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="A colleague proposes a new isogeny key exchange that publishes images of points of known order under the secret isogeny. What should worry you?"
          answer="That is exactly the information the 2022 attacks used. A new scheme must explain why those images do not let Kani-style higher-dimensional isogenies recover the secret."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-mq') && (
      <Part
        id="part-mq"
        index={6}
        eyebrow="Multivariate systems"
        title="Many quadratic equations are hard to solve"
        lede="The second family rests on a different problem: solving a system of quadratic equations over a finite field."
      >
        <Split>
        <Prose>
          <p>
            Take m quadratic equations in n unknowns over GF(q), the integers
            mod a prime q. Each equation is a sum of terms like
            c·x<sub>i</sub>x<sub>j</sub> set equal to a target value. Finding
            a solution is the MQ problem (multivariate quadratic). For general
            systems it is NP-hard, and no quantum algorithm is known to solve
            it fast; Grover-style search at best takes the square root of a
            brute-force search.
          </p>
          <p>
            A multivariate signature uses this directly. The public key is a
            system P of m quadratic equations. A signature on a message with
            hash t is any input s with P(s) = t. Checking is easy: evaluate m
            quadratics. Producing one should need a secret.
          </p>
          <p>
            The simplest attack is guessing. A random input gives a random
            output, which equals t with probability q⁻ᵐ, so a forger needs
            about qᵐ tries. In this lesson’s toy, q = 31 and m = 2: about
            961 tries, and one seeded forger got lucky after 455. For
            illustration, q = 256 and m = 44 would need 2³⁵² tries.
          </p>
          <p>
            Guessing is not the best attack. Algebraic methods such as Gröbner
            bases solve some systems much faster, so real parameters are set
            against those methods, not only against guessing.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="mq"
            label="The cost of forging by guessing"
            caption="Bits of work, m log₂ q, against the number of equations m, for q = 31 and q = 256. The dashed line is 128 bits. Move m: at q = 31 the toy’s 2 equations cost under 10 bits; 26 equations would pass 128. Guessing is a floor on the attacker’s cost, not the real cost."
          >
            <IsMq />
          </Figure>

          <Takeaway>
            A multivariate signature is an input s with P(s) = t. Verifying is
            evaluation; forging by guessing costs about qᵐ tries.
          </Takeaway>
        </Rail>
        </Split>

        <Split lean>
        <Worked
          title="Guessing a toy signature"
          question="The toy public key has m = 2 equations over GF(31). How many guesses does a forger expect, and how many bits is that?"
          steps={[
            { do: 'Each guess hits with probability 31⁻² = 1/961.', why: 'Two independent values must match.' },
            { do: 'Expected tries: 961.', why: 'One over the hit probability.' },
            { do: 'log₂ 961 ≈ 9.9 bits.', why: 'Far below 128.' },
          ]}
          answer={<p>About 961 guesses, under 10 bits of work. One seeded run found a forgery after 455 tries. This is why the toy is not secure.</p>}
        />

        <Rail>
          <Trap
            claim="NP-hard means every instance is hard."
            truth="NP-hardness is about the worst case. A signature scheme needs a system that its owner can solve, so it is never a random system, and the hidden structure can be attacked. That is the story of the next two parts."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="If guessing were the only attack, how many equations over GF(256) would reach 128 bits?"
          answer="Each equation adds log₂ 256 = 8 bits, so 16 equations. Real schemes use more, because algebraic attacks beat guessing."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-ov') && (
      <Part
        id="part-ov"
        index={7}
        eyebrow="Oil and vinegar"
        title="A trapdoor made of missing terms"
        lede="Oil and vinegar builds a system its owner can solve with linear algebra, then disguises it."
      >
        <Split>
        <Prose>
          <p>
            Split the n variables into two kinds: v vinegar variables and o
            oil variables, with o equal to the number of equations m. The
            secret central map F has o quadratic equations of a special shape:
            they may multiply vinegar by vinegar and vinegar by oil, but
            never oil by oil.
          </p>
          <MathText value="f_k(x) = \sum_{i,j \in V} \alpha_{ij}\, x_i x_j + \sum_{i \in V,\, j \in O} \beta_{ij}\, x_i x_j" display />
          <p>
            To sign a target t, the owner picks random values for the
            vinegar variables. Every term then becomes a number or a number
            times one oil variable, so the o equations are linear in the o oil
            variables. Solve them; if the system is singular, pick new
            vinegar.
          </p>
          <p>
            The disguise is a secret invertible change of variables T. The
            public key is P(s) = F(Ts), and the signature is s = T⁻¹x, where x
            is the vinegar and oil found above. A verifier evaluates P(s) and
            checks it equals t. In the public forms the missing oil block is
            spread across every coefficient, as Fig. 7 shows.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="forms"
            label="The secret form and the public form"
            caption="The toy key over GF(31): 4 vinegar variables (v1 to v4) and 2 oil variables (o1, o2). Shading is the size of each coefficient. Left, a secret form: the outlined oil-times-oil block is empty. Right, the same form after the change of variables T: no empty block remains, so nothing in the public key shows which directions are oil. Switch to equation 2: the same holds."
          >
            <IsForms />
          </Figure>

          <Takeaway>
            Oil and vinegar: no oil-times-oil terms, so fixing the vinegar
            makes the equations linear in the oil. A secret change of
            variables hides that structure.
          </Takeaway>
        </Rail>
        </Split>

        <Split lean>
        <Worked
          title="Signing t = (7, 19) with the toy key"
          question="The toy key has q = 31, 4 vinegar and 2 oil variables. Sign t = (7, 19)."
          steps={[
            { do: 'Vinegar values (seeded): (19, 0, 16, 30).', why: 'Chosen at random by the signer.' },
            { do: 'The equations become 3o₁ + 14o₂ = 16 and 14o₁ + 11o₂ = 24 (mod 31).', why: 'Vinegar-only terms moved to the right side.' },
            { do: 'Solve: o₁ = 20, o₂ = 19. Check: 3 × 20 + 14 × 19 = 326 ≡ 16.', why: 'A 2 × 2 linear system.' },
            { do: 's = T⁻¹(19, 0, 16, 30, 20, 19) = (2, 25, 30, 1, 28, 7).', why: 'Undo the disguise.' },
            { do: 'P(s) = (7, 19).', why: 'Anyone verifies with the public key.' },
          ]}
          answer={<p>The signature is (2, 25, 30, 1, 28, 7). The signer did one 2 × 2 linear solve; the forger, without T, faces the quadratic system.</p>}
        />

        <Rail>
          <RealWorld title="Signature sizes">
            Oil-and-vinegar schemes have very short signatures and very large
            public keys, because the public key lists every coefficient of
            every quadratic form. That trade-off shapes where they are used.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Why must the signer pick fresh vinegar values for each new message, rather than reuse them?"
          answer="With the vinegar fixed, the signature is a linear function of the target. Signatures on several targets with the same vinegar would let an attacker learn that linear map and the hidden structure."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-rainbow') && (
      <Part
        id="part-rainbow"
        index={8}
        eyebrow="Breaks and survivors"
        title="Balanced broke, unbalanced stands, Rainbow fell"
        lede="The shape of the trapdoor decides its fate. The same idea has been broken, repaired and broken again, in different forms."
      >
        <Split>
        <Prose>
          <p>
            Patarin’s original oil and vinegar (1997) used as many vinegar as
            oil variables. Kipnis and Shamir broke it in 1998. The oil space O,
            the inputs whose secret coordinates have no vinegar, makes every
            public form vanish. With symmetric matrices S₁ and S₂ of two public
            forms, the map S₁⁻¹S₂ sends O into O when v = o. An invariant
            subspace can be found from the public key by linear algebra.
          </p>
          <p>
            With more vinegar than oil the invariance fails: S₁⁻¹S₂ sends O to
            a larger space. Kipnis, Patarin and Goubin (1999) proposed
            Unbalanced Oil and Vinegar, UOV, with v at least about twice o.
            UOV has resisted attack for over two decades.
          </p>
          <p>
            Rainbow (Ding and Schmidt, 2005) stacked several oil-and-vinegar
            layers to shrink keys and signatures. It was a finalist in NIST’s
            third round. In 2022 Beullens published a key-recovery attack on
            the level 1 parameters that ran in about a weekend on a laptop;
            the layers added structure an attacker could use. NIST did not
            standardise it.
          </p>
          <p>
            Both 2022 breaks hit finalists that had been studied for years.
            The lesson is not that the families failed: UOV, CSIDH and SQIsign
            remain. It is that standards need more than one family of
            assumptions, which is the subject of{' '}
            <LessonLink id="nist_standards_and_attacks" />.
          </p>
        </Prose>

        <Figure
          id="invariant"
          label="The invariant-subspace check, balanced against unbalanced"
          caption="O is the 2-dimensional oil space hidden in the public key. Apply S₁⁻¹S₂ to a basis of O and count the dimensions O and its images span. Balanced keys (v = o = 2): 2, so O maps into itself and can be found. Unbalanced keys (v = 4, o = 2): 4, so the images leave O. Move the seed: the result holds for every toy key."
        >
          <IsInvariant />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Reading the check"
          question="For a balanced toy key, O and its image under S₁⁻¹S₂ span 2 dimensions; for an unbalanced one, 4. What does each tell an attacker?"
          steps={[
            { do: 'Balanced: the span is dim O = 2.', why: 'S₁⁻¹S₂ maps O into itself.' },
            { do: 'An invariant subspace of a known matrix can be computed from its characteristic polynomial.', why: 'Linear algebra on the public key.' },
            { do: 'Unbalanced: the span is 4, larger than O.', why: 'O is not invariant, so that route is closed.' },
          ]}
          answer={<p>Balanced oil and vinegar leaks O through an invariant subspace; UOV does not. Both toy keys still make every public form vanish on O, which is the trapdoor itself.</p>}
        />

        <Rail>
          <Takeaway>
            Balanced oil and vinegar broke (1998); UOV stands. Rainbow’s layers
            were broken in 2022. Schemes break even after years of study, so
            standards spread their bets.
          </Takeaway>

          <Trap
            claim="Rainbow’s break means oil and vinegar is broken."
            truth="The attack used Rainbow’s layered structure. Plain UOV, with v well above o, is not affected and is among the schemes NIST is still evaluating."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A designer proposes oil and vinegar with v = o to halve the key size. What is the objection?"
          answer="With v = o the oil space is an invariant subspace of S₁⁻¹S₂ and can be found from the public key, the Kipnis-Shamir attack. v must be well above o."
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
            Isogeny schemes hide a path between curves; multivariate schemes
            hide an easy system inside a hard one. SIDH and Rainbow broke
            through extra structure, while the underlying problems stand.
          </Takeaway>

          <SelfCheck
            question="What did the SIDH and Rainbow breaks have in common?"
            answer="Neither solved the general hard problem. Each used extra structure the scheme added for efficiency: the torsion-point images in SIDH, the layers in Rainbow."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below adds points on the toy curve, walks the p = 431 isogeny graph, runs toy SIDH with your own secrets, and signs and verifies with a toy oil-and-vinegar key. Everything in it is toy sized and not secure. Next in the course is <LessonLink id="nist_standards_and_attacks" />, on which schemes were standardised and how they are attacked in practice.</>}
        settled={[
          'Add points on a curve over a finite field, and say why Shor ends ECC.',
          'Explain what an isogeny is and how its kernel fixes it.',
          'Describe the supersingular isogeny graph and its path problem.',
          'Follow a toy SIDH exchange and name the torsion-point images it publishes.',
          'Say what the 2022 SIDH attack used, and what it left standing.',
          'Sign and verify with oil and vinegar, and explain why UOV is unbalanced.',
        ]}
        deferred={[
          {
            k: 'Isogenies in depth',
            v: 'This lesson used Vélu’s formulas for degree 2 and 3 only. CSIDH’s group action, SQIsign’s quaternion algebras and the higher-dimensional isogenies of the 2022 attacks are beyond it.',
          },
          {
            k: 'Algebraic attacks',
            v: 'Gröbner bases and XL, the methods that set real multivariate parameters, are named but not worked here.',
          },
          {
            k: 'Further reading',
            v: 'L. De Feo, Mathematics of isogeny based cryptography (2017 lecture notes, arXiv:1711.04062). C. Costello, Supersingular isogeny key exchange for beginners (2019), the p = 431 example. L. C. Washington, Elliptic Curves: Number Theory and Cryptography, 2nd ed., the section on Vélu’s formulas. W. Castryck and T. Decru, An efficient key recovery attack on SIDH, Eurocrypt 2023. D. J. Bernstein, J. Buchmann and E. Dahmen (eds.), Post-Quantum Cryptography (Springer, 2009), the chapter on multivariate public key cryptography. A. Kipnis, J. Patarin and L. Goubin, Unbalanced oil and vinegar signature schemes, Eurocrypt 1999. W. Beullens, Breaking Rainbow takes a weekend on a laptop, Crypto 2022.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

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
import PdKetBra from './figures/PdKetBra.jsx'
import PdSpectrum from './figures/PdSpectrum.jsx'
import PdProjection from './figures/PdProjection.jsx'
import PdExpectation from './figures/PdExpectation.jsx'
import PdUncertainty from './figures/PdUncertainty.jsx'
import PdEvolution from './figures/PdEvolution.jsx'
import PdWavefunction from './figures/PdWavefunction.jsx'
import PdComposite from './figures/PdComposite.jsx'
import './chapters.css'

/**
 * The Postulates in Dirac Notation, the first lesson of QTM 02 Principles of
 * Quantum Mechanics (AICTE syllabus lines: "Postulates of quantum mechanics";
 * "Dirac bra-ket notation").
 *
 * Follows Shankar 2e, the postulates chapter (Sections 4.1 to 4.3), Griffiths
 * 3e, the formalism chapter (Sections 3.1 to 3.6), and Nielsen and Chuang
 * Section 2.2. Books number the postulates differently; this chapter states
 * five (state, observables, measurement, evolution, composite systems) and
 * says where Nielsen and Chuang fold two of them together.
 *
 * Nine parts on four pages:
 *
 *  - 01 the state: kets, bras, inner products, global phase.
 *  - 02 observables: Hermitian operators, eigenvalues as outcomes.
 *  - 03 measurement: the Born rule and the projection postulate.
 *  - 04 expectation value and spread.
 *  - 05 commutators and Robertson's uncertainty relation.
 *  - 06 time evolution: the Schrödinger equation and stationary states.
 *  - 07 continuous bases: wavefunctions, position and momentum.
 *  - 08 composite systems.
 *  - 09 the chapter on one page.
 *
 * Units: ħ = 1 in every worked number. Every number comes from
 * lib/qm/postulates.js; the chapter test pins them.
 */

const FIGURES = ['ketbra', 'spectrum', 'projection', 'expectation', 'uncertainty', 'evolution', 'wavefunction', 'composite']

const RECORD = [
  { k: 'Assumes', v: <>Kets and inner products from <LessonLink id="vectors_and_kets" />, eigenvalues and Hermitian matrices from <LessonLink id="matrices_and_operators" />, and <LessonLink id="tensor_products" /> for part 08.</> },
  { k: 'Figures', v: '8, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Eight worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'A state is a unit ket |ψ⟩. Its bra ⟨ψ| has the conjugated entries, and ⟨φ|ψ⟩ is a complex number. A global phase changes nothing measurable.', rests: '(3|0⟩ + 4i|1⟩)/5 has the bra (3/5, −4i/5) and |⟨+|ψ⟩|² = 0.5 (Fig. 1).' },
  { claim: 'An observable is a Hermitian operator. Its eigenvalues are the only possible results, and its eigenvectors form an orthonormal basis.', rests: 'A = rows (1, 2), (2, −2) has eigenvalues 2 and −3, eigenvectors (2, 1)/√5 and (1, −2)/√5 (Fig. 2).' },
  { claim: 'p(a) = ⟨ψ|Pₐ|ψ⟩, and after reading a the state is Pₐ|ψ⟩ normalised. A repeated eigenvalue projects onto its whole subspace.', rests: '|0⟩ gives 2 with 0.8 and −3 with 0.2. A degenerate result keeps (|0⟩ + |1⟩)/√2 (Fig. 3).' },
  { claim: '⟨A⟩ = ⟨ψ|A|ψ⟩ is the mean over many runs, and ΔA = √(⟨A²⟩ − ⟨A⟩²) is the spread. An eigenstate has no spread.', rests: 'For |0⟩: ⟨A⟩ = 1 and ΔA = 2, although no run gives 1 (Fig. 4).' },
  { claim: 'Observables that commute share an eigenbasis. For any two, ΔA ΔB ≥ ½|⟨[A, B]⟩|.', rests: '[X, Y] = 2iZ. At θ = 60°, φ = 45°: 0.625 against a bound of 0.5 (Fig. 5).' },
  { claim: 'i d|ψ⟩/dt = H|ψ⟩, so |ψ(t)⟩ = exp(−iHt)|ψ(0)⟩, which is unitary. An energy eigenstate only gains a phase.', rests: 'Under H = (ω/2)Z, |+⟩ reaches |−⟩ at 0.5 µs while P(0) stays 0.5 (Fig. 6).' },
  { claim: 'In the position basis ψ(x) = ⟨x|ψ⟩, |ψ(x)|² is a density, and [x, p] = iħ gives Δx Δp ≥ ħ/2.', rests: 'The box state √2 sin(πx): P(0 to 0.25) = 0.091, Δx Δp = 0.568ħ (Fig. 7).' },
  { claim: 'Two systems together live in the tensor product. Measuring one part uses Pₐ ⊗ I and leaves the other part in a new state.', rests: '(|00⟩ + |01⟩ + |10⟩)/√3: the left reads 0 with 2/3 and leaves the right in |+⟩ (Fig. 8).' },
]

export default function PostulatesChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('postulates_and_dirac', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="postulates_and_dirac"
        title="The Postulates in Dirac Notation"
        lede="Quantum mechanics rests on a short list of rules. They say what a state is, what can be measured, what a measurement does, how a state changes in time, and how two systems combine. This lesson states each rule in bra-ket notation and works it out on small examples you can check by hand."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Write a state as a ket, its bra, and an inner product between two states.</li>
            <li>Say why an observable is a Hermitian operator and list its possible results.</li>
            <li>Compute outcome probabilities and the state after a measurement, including a repeated eigenvalue.</li>
            <li>Compute an expectation value and a spread.</li>
            <li>Test whether two observables commute and check Robertson&apos;s uncertainty relation.</li>
            <li>Evolve a state with e<sup>−iHt</sup> and recognise a stationary state.</li>
            <li>Read a wavefunction as the state in the position basis.</li>
            <li>Measure one part of a two-part system.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-state') && (
      <Part
        id="part-state"
        index={1}
        eyebrow="Postulate 1: the state"
        title="A state is a unit vector, written as a ket"
        lede="What describes an isolated system completely? One unit vector, and everything that can be known about the system is in it."
      >
        <Split>
        <div>
        <Prose>
          <p>
            <strong>Postulate 1.</strong> The state of an isolated system is a
            unit vector |ψ⟩ in a complex vector space with an inner product.
            Such a space is called a Hilbert space. The symbol |ψ⟩ is a ket. For
            a qubit the space has two dimensions, and |ψ⟩ = α|0⟩ + β|1⟩, with
            complex amplitudes α and β.
          </p>
          <p>
            Each ket has a partner called a bra, written ⟨ψ|. If the ket is a
            column of amplitudes, the bra is the row of their complex
            conjugates. So |ψ⟩ = (α, β) has ⟨ψ| = (α*, β*). The star means
            complex conjugate: change the sign of the imaginary part.
          </p>
          <p>
            A bra next to a ket makes a number, the inner product:
          </p>
          <MathText value="\langle \varphi | \psi \rangle = \varphi_0^{*}\psi_0 + \varphi_1^{*}\psi_1" display />
          <p>
            It is a complex number. Its squared size, |⟨φ|ψ⟩|², is the
            probability of finding |ψ⟩ in the state |φ⟩, which part 03 makes a
            rule. &quot;Unit vector&quot; means ⟨ψ|ψ⟩ = 1, so the
            probabilities over a basis add to 1. The <LessonLink id="vectors_and_kets" /> lesson
            builds these ideas from the start.
          </p>
          <p>
            Two kets that differ only by an overall factor e<sup>iγ</sup> are the
            same physical state. That factor is a global phase. It cancels in
            every |⟨φ|ψ⟩|², so no experiment can detect it. A relative phase,
            between α and β, is different: it changes inner products and can be
            measured.
          </p>
          <p>
            Fig. 1 opens on the worked example&apos;s state with
            ⟨φ| = ⟨1|: the readout gives ⟨φ|ψ⟩ = 0.800i and |⟨φ|ψ⟩|² = 0.640.
            The dashed arrows are the solid ones reflected in the real axis,
            which is all a bra is. Before you press ⟨φ| = ⟨+|, guess the
            probability, then press it and check your guess against step 4
            of the worked example. Then choose |+⟩ with ⟨φ| = ⟨−|: two
            states at right angles give 0.000.
          </p>
        </Prose>

        <Worked
          title="A bra and two inner products"
          question="|ψ⟩ = (3|0⟩ + 4i|1⟩)/5. Check that it is a unit vector, write its bra, and find |⟨1|ψ⟩|² and |⟨+|ψ⟩|², where |+⟩ = (|0⟩ + |1⟩)/√2."
          steps={[
            { do: '⟨ψ|ψ⟩ = (3/5)² + |4i/5|² = 9/25 + 16/25 = 1.', why: 'Add the squared sizes of the amplitudes.' },
            { do: '⟨ψ| = (3/5, −4i/5).', why: 'Conjugate each amplitude.' },
            { do: '⟨1|ψ⟩ = 4i/5, so |⟨1|ψ⟩|² = 16/25 = 0.64.', why: '⟨1| picks the second amplitude.' },
            { do: '⟨+|ψ⟩ = (3 + 4i)/(5√2), and |3 + 4i|² = 25, so |⟨+|ψ⟩|² = 25/50 = 0.5.', why: 'The bra of |+⟩ is (1/√2, 1/√2).' },
          ]}
          answer={<p>|ψ⟩ is a unit vector with bra (3/5, −4i/5). It is found in |1⟩ with probability 0.64 and in |+⟩ with probability 0.5.</p>}
        />

        </div>

        <Rail>
          <Figure
            id="ketbra"
            label="A ket, its bra, and an inner product"
            caption="Solid arrows: the two amplitudes α and β of |ψ⟩ on the complex plane. Dashed arrows: the bra's entries α* and β*, the same arrows reflected in the real axis. Pick a basis state |φ⟩ to read ⟨φ|ψ⟩ and its squared size. For the example state, ⟨1|ψ⟩ = 0.8i and the probability is 0.64."
          >
            <PdKetBra />
          </Figure>

          <Takeaway>
            A state is a unit ket. Its bra has the conjugated amplitudes. ⟨φ|ψ⟩
            is a complex number, and |⟨φ|ψ⟩|² is a probability. A global phase
            is not measurable.
          </Takeaway>

          <Trap
            claim="The bra of |ψ⟩ = (α, β) is the row (α, β)."
            truth="The bra is the row of conjugates, (α*, β*). Without the conjugate, ⟨ψ|ψ⟩ for (3/5, 4i/5) would be 9/25 − 16/25, a negative length."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="|ψ⟩ and −|ψ⟩ are measured in the same basis. Do they give different probabilities?"
          answer="No. −1 = exp(iπ) is a global phase. Every |⟨φ|ψ⟩|² is unchanged, so the two kets describe the same state."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-observables') && (
      <Part
        id="part-observables"
        index={2}
        eyebrow="Postulate 2: observables"
        title="What you can measure is a Hermitian operator"
        lede="Which numbers can a measurement return? Each measurable quantity is an operator, and only its eigenvalues ever appear on the meter."
      >
        <Split>
        <div>
        <Prose>
          <p>
            <strong>Postulate 2.</strong> Every measurable quantity, called an
            observable, is a Hermitian operator A. Hermitian means A equals its
            own conjugate transpose: A = A<sup>†</sup>.
          </p>
          <p>
            An eigenvector of A is a vector that A only stretches:
            A|a⟩ = a|a⟩. The number a is its eigenvalue. Hermitian operators
            have two properties that make them the right choice. Their
            eigenvalues are real, so they can be read on a meter. Their
            eigenvectors can be chosen orthonormal and form a basis, so any
            state can be written in them.
          </p>
          <p>
            The possible results of measuring A are exactly its eigenvalues.
            No other number can appear on the meter. Grouping the eigenvectors
            by eigenvalue gives the spectral decomposition:
          </p>
          <MathText value="A = \sum_a a\, P_a, \qquad P_a = \sum_k |a, k\rangle\langle a, k|" display />
          <p>
            P<sub>a</sub> is the projector onto all eigenvectors with eigenvalue
            a. When an eigenvalue has more than one eigenvector, it is called
            degenerate, and k counts them. On a qubit, Z has eigenvalues +1 and
            −1 with eigenvectors |0⟩ and |1⟩. X has the same eigenvalues with
            |+⟩ and |−⟩. When a qubit is read out later in the course, the
            measurement is of Z, so its two eigenvalues are the only two
            outcomes, reported as 0 and 1.
          </p>
          <p>
            Fig. 2 opens with v along |0⟩ (α = 0°), and the readout gives
            Av = (1.00, 2.00): A has turned v, so |0⟩ is not an eigenvector
            of A. Predict roughly where on the slider v and Av will line up,
            then move the α slider until the readout says v is an
            eigenvector: near 26.5° it reads Av = 2 v, and near −63.5° it
            reads Av = −3 v. Those two numbers are the only results a
            measurement of A can give. Press Z and the dashed lines become
            the axes, at 0° and 90°.
          </p>
        </Prose>

        <Worked
          title="The spectrum of A"
          question="A has rows (1, 2) and (2, −2). Find its eigenvalues and unit eigenvectors, and check its spectral decomposition."
          steps={[
            { do: 'Trace −1 and determinant −2 − 4 = −6, so λ² + λ − 6 = 0.', why: 'det(A − λI) = 0 for a 2 × 2.' },
            { do: 'λ = 2 or λ = −3.', why: 'The roots: (λ − 2)(λ + 3) = 0.' },
            { do: 'For 2: −v₀ + 2v₁ = 0, so |a₁⟩ = (2, 1)/√5. For −3: 4v₀ + 2v₁ = 0, so |a₂⟩ = (1, −2)/√5.', why: 'Solve (A − λI)v = 0 and normalise.' },
            { do: '2|a₁⟩⟨a₁| − 3|a₂⟩⟨a₂| = [2 × rows (4, 2), (2, 1) − 3 × rows (1, −2), (−2, 4)]/5 = rows (1, 2), (2, −2).', why: 'A = Σ a Pₐ rebuilds the matrix.' },
          ]}
          answer={<p>A can only read 2 or −3. Its eigenvectors (2, 1)/√5 and (1, −2)/√5 are orthogonal: 2 − 2 = 0.</p>}
        />

        </div>

        <Rail>
          <Figure
            id="spectrum"
            label="Eigenvectors are the directions an observable only stretches"
            caption="v is a real unit vector at angle α, and the arrow labelled Av is A applied to it. The dashed lines are the eigenvectors of the chosen observable. Move the α slider until v lies on a dashed line: Av then lies on the same line, scaled by the eigenvalue. For A the lines sit near α = 26.5° (eigenvalue 2) and α = −63.5° (eigenvalue −3)."
          >
            <PdSpectrum />
          </Figure>

          <Takeaway>
            An observable is Hermitian. Its eigenvalues are the only possible
            results, and its eigenvectors form an orthonormal basis.
            A = Σ a P<sub>a</sub>.
          </Takeaway>

          <Trap
            claim="Measuring A can return a diagonal entry, such as 1 or −2."
            truth="Only eigenvalues come out. For A they are 2 and −3. The diagonal entries are expectation values in |0⟩ and |1⟩, which part 04 explains."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Why could a non-Hermitian matrix such as rows (0, 1), (0, 0) not be an observable?"
          answer="Its only eigenvalue is 0 with a single eigenvector, so its eigenvectors do not form a basis: some states could not be expanded in them, and the outcome probabilities would not be defined."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-born') && (
      <Part
        id="part-born"
        index={3}
        eyebrow="Postulate 3: measurement"
        title="The Born rule, and the state it leaves"
        lede="When you measure, how likely is each result, and what is the state afterwards? The measurement rule has one half for each question."
      >
        <Split>
        <div>
        <Prose>
          <p>
            <strong>Postulate 3.</strong> Measuring A on |ψ⟩ gives the eigenvalue
            a with probability
          </p>
          <MathText value="p(a) = \langle \psi | P_a | \psi \rangle" display />
          <p>
            This is the Born rule. When a has one eigenvector it reduces to
            p(a) = |⟨a|ψ⟩|²: the squared size of the component of |ψ⟩ along
            |a⟩. The probabilities add to 1 because the projectors add to the
            identity.
          </p>
          <p>
            Right after the result a, the state is the projection, rescaled to
            unit length:
          </p>
          <MathText value="|\psi\rangle \;\longrightarrow\; \frac{P_a|\psi\rangle}{\sqrt{p(a)}}" display />
          <p>
            This is the projection postulate, often called collapse. Measuring A
            again at once gives a again, with certainty. The{' '}
            <LessonLink id="measurement" /> lesson shows this rule on a single
            qubit measured in Z and X.
          </p>
          <p>
            A degenerate eigenvalue matters here. If a has two eigenvectors, the
            state after is projected onto the plane they span, not onto one of
            them. Take three levels and D = diag(1, 1, −1). The state
            (|0⟩ + |1⟩ + √2|2⟩)/2 reads +1 with probability ¼ + ¼ = 0.5, and the
            state after is (|0⟩ + |1⟩)/√2. Both components survive, with their
            relative phase.
          </p>
          <p>
            Fig. 3 opens on |0⟩, the worked example&apos;s state. The readout
            gives p(2) = 0.800 with the state after (0.89, 0.45), which is
            (2, 1)/√5 to two places, and p(−3) = 0.200. Predict the θ that
            makes p(2) reach 1, then move the θ slider until it does, and
            read the state after: it is the eigenvector itself. This is also
            how an experiment prepares a state: measure, and the result
            tells you which eigenvector the system now holds.
          </p>
        </Prose>

        <Worked
          title="Measuring A on |0⟩"
          question="A qubit in |0⟩ is measured with A, whose eigenvectors are |a₁⟩ = (2, 1)/√5 for 2 and |a₂⟩ = (1, −2)/√5 for −3. Find both probabilities and the state after each result."
          steps={[
            { do: '⟨a₁|0⟩ = 2/√5, so p(2) = 4/5 = 0.8.', why: 'p(a) = |⟨a|ψ⟩|² for a single eigenvector.' },
            { do: '⟨a₂|0⟩ = 1/√5, so p(−3) = 1/5 = 0.2.', why: 'Check: 0.8 + 0.2 = 1.' },
            { do: 'After 2 the state is |a₁⟩ = (2, 1)/√5; after −3 it is |a₂⟩.', why: 'Pₐ|ψ⟩/√p(a) with Pₐ = |a⟩⟨a|.' },
            { do: 'Measure A again on |a₁⟩: p(2) = 1.', why: 'An eigenvector gives its own eigenvalue every time.' },
          ]}
          answer={<p>2 with probability 0.8 and −3 with 0.2. The result is then repeatable, because the state has become the eigenvector.</p>}
        />

        </div>

        <Rail>
          <Figure
            id="projection"
            label="The Born rule as a projection"
            caption="The arrow labelled |ψ⟩ is the state cos(θ/2)|0⟩ + sin(θ/2)|1⟩. The dashed lines are the eigenvectors of A. Each thick segment along a dashed line is the projection of the state onto that eigenvector: its squared length is the probability of that result, printed beside it, and its direction is the state after. At θ = 0 the state is |0⟩: 0.80 for 2 and 0.20 for −3."
          >
            <PdProjection />
          </Figure>

          <Takeaway>
            p(a) = ⟨ψ|P<sub>a</sub>|ψ⟩. After the result a the state is
            P<sub>a</sub>|ψ⟩, normalised. Measuring again repeats the result. A
            repeated eigenvalue keeps a whole subspace.
          </Takeaway>

          <Trap
            claim="Measuring a degenerate eigenvalue picks one of its eigenvectors at random."
            truth="It projects onto the subspace they span. (|0⟩ + |1⟩ + √2|2⟩)/2 reading +1 for D becomes (|0⟩ + |1⟩)/√2, not |0⟩ or |1⟩."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="The same three-level state (|0⟩ + |1⟩ + √2|2⟩)/2 is measured with Sz = diag(1, 0, −1) instead. What are the probabilities?"
          answer="Sz has three different eigenvalues, so each level is its own outcome: p(1) = ¼ = 0.25, p(0) = 0.25 and p(−1) = (√2/2)² = 0.5."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-expectation') && (
      <Part
        id="part-expectation"
        index={4}
        eyebrow="Expectation and spread"
        title="The mean of many runs is ⟨ψ|A|ψ⟩"
        lede="Can you get the average of many runs without listing the probabilities first? ⟨ψ|A|ψ⟩ gives it in one line."
      >
        <Split>
        <div>
        <Prose>
          <p>
            Repeat the same preparation and measurement many times. The average
            of the results is the expectation value. From part 03 it is
            Σ a p(a), and the spectral decomposition turns that sum into one
            matrix product:
          </p>
          <MathText value="\langle A \rangle = \sum_a a\,p(a) = \langle \psi | A | \psi \rangle" display />
          <p>
            The spread of the results is the standard deviation ΔA, the square
            root of the variance:
          </p>
          <MathText value="(\Delta A)^2 = \langle A^2 \rangle - \langle A \rangle^2" display />
          <p>
            ΔA is 0 exactly when |ψ⟩ is an eigenvector of A, because then every
            run gives the same eigenvalue. These are the mean and variance of
            the <LessonLink id="probability_for_quantum" /> lesson, applied to
            the distribution the Born rule produces.
          </p>
          <p>
            ⟨A⟩ need not be a possible result. For |0⟩ and the observable A it
            is 1, a number no single run ever shows: the runs give 2 and −3,
            and 1 is their average.
          </p>
          <p>
            Fig. 4 opens on |0⟩: the bars read 0.80 for 2 and 0.20 for −3, and
            the triangle sits at ⟨A⟩ = 1.000, a point where no bar stands. The
            band reaches ΔA = 2.000 to each side. Guess what the band does as
            the state turns onto the eigenvector for 2, then move the θ
            slider to 53°: ΔA reads 0.006 and ⟨A⟩ reads 2.000.
          </p>
        </Prose>

        <Worked
          title="⟨A⟩ and ΔA for |0⟩"
          question="Compute ⟨A⟩ and ΔA for |0⟩ two ways: from the probabilities, and from matrix entries."
          steps={[
            { do: 'From probabilities: ⟨A⟩ = 2(0.8) + (−3)(0.2) = 1.6 − 0.6 = 1.', why: 'Σ a p(a).' },
            { do: 'From the matrix: ⟨0|A|0⟩ is the top-left entry, 1.', why: '⟨0| and |0⟩ pick row 0 and column 0.' },
            { do: 'A² has rows (5, −2), (−2, 8), so ⟨A²⟩ = 5. Also 4(0.8) + 9(0.2) = 5.', why: 'Square the matrix, or square the eigenvalues.' },
            { do: '(ΔA)² = 5 − 1² = 4, so ΔA = 2.', why: '⟨A²⟩ − ⟨A⟩².' },
          ]}
          answer={<p>⟨A⟩ = 1 and ΔA = 2. For |1⟩ the same steps give ⟨A⟩ = −2 (the other diagonal entry) and ΔA = 2.</p>}
        />

        </div>

        <Rail>
          <Figure
            id="expectation"
            label="Expectation value and spread of A"
            caption="The bars are the probabilities of 2 and −3 for the state cos(θ/2)|0⟩ + sin(θ/2)|1⟩. The triangle is ⟨A⟩, the balance point of the bars. The shaded band is ⟨A⟩ ± ΔA. At θ = 0, ⟨A⟩ = 1 and ΔA = 2. Near θ = 53° the state is the eigenvector for 2 and the band shrinks to nothing."
          >
            <PdExpectation />
          </Figure>

          <Takeaway>
            ⟨A⟩ = ⟨ψ|A|ψ⟩ is the mean over many runs. ΔA = √(⟨A²⟩ − ⟨A⟩²) is
            the spread. ΔA = 0 only for an eigenvector.
          </Takeaway>

          <RealWorld title="Expectation values on hardware">
            A quantum computer reports counts, not ⟨A⟩. An expectation value is
            estimated from those counts, with the error bars of{' '}
            <LessonLink id="probability_for_quantum" />. Algorithms such as{' '}
            <LessonLink id="vqe" /> spend most of their run time estimating
            expectation values this way.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="A qubit is in |+⟩. What are ⟨Z⟩ and ΔZ?"
          answer="p(+1) = p(−1) = 0.5, so ⟨Z⟩ = 0. Z² = I, so ⟨Z²⟩ = 1 and ΔZ = √(1 − 0) = 1, the largest spread a ±1 outcome can have."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-commutators') && (
      <Part
        id="part-commutators"
        index={5}
        eyebrow="Commutators and uncertainty"
        title="When two observables cannot both be sharp"
        lede="Can two quantities both be sharp in the same state? Only if their operators commute. Otherwise the commutator puts a floor under the product of the spreads."
      >
        <Split>
        <div>
        <Prose>
          <p>
            The commutator of two operators is [A, B] = AB − BA. If it is zero,
            A and B commute, and the order of applying them does not matter.
          </p>
          <p>
            Two Hermitian operators commute exactly when they share a basis of
            eigenvectors. Such observables are called compatible. A state from
            that shared basis has a definite value of both, so both spreads are
            zero at once. Sz = diag(1, 0, −1) and D = diag(1, 1, −1) are
            compatible: both are diagonal in the same basis.
          </p>
          <p>
            When they do not commute, Robertson&apos;s uncertainty relation
            bounds the product of the spreads in every state:
          </p>
          <MathText value="\Delta A\,\Delta B \;\ge\; \tfrac{1}{2}\,\bigl\lvert \langle [A, B] \rangle \bigr\rvert" display />
          <p>
            For the Pauli operators, [X, Y] = 2iZ, so ΔX ΔY ≥ |⟨Z⟩|. In |0⟩,
            ⟨Z⟩ = 1 and each of ΔX and ΔY is 1: the product meets the bound.
            In |+⟩, ⟨Z⟩ = 0 and the bound is 0, and indeed ΔX = 0. The bound
            depends on the state, through ⟨[A, B]⟩.
          </p>
          <p>
            The relation is about spreads over many identical preparations. It
            does not describe one measurement disturbing another; that is a
            separate question, taken up in{' '}
            <LessonLink id="quantum_measurement_theory" />.
          </p>
          <p>
            Fig. 5 opens on the worked example&apos;s state, θ = 60° and
            φ = 45°. It reads ΔX = 0.791, ΔY = 0.791, ΔX ΔY = 0.625 and the
            bound |⟨Z⟩| = 0.500: the filled dot sits above the open one.
            Predict what happens to the gap when φ goes to 0°, then move the
            φ slider there and watch the solid curve fall onto the dashed one
            at every θ. Try φ = 90° as well. Part 07 applies the same
            inequality to position and momentum.
          </p>
        </Prose>

        <Worked
          title="Checking the bound at θ = 60°, φ = 45°"
          question="For cos(θ/2)|0⟩ + exp(iφ) sin(θ/2)|1⟩ the expectations are ⟨X⟩ = sin θ cos φ, ⟨Y⟩ = sin θ sin φ, ⟨Z⟩ = cos θ. Check Robertson's relation for X and Y at θ = 60°, φ = 45°."
          steps={[
            { do: 'sin²60° = 0.75 and cos²45° = sin²45° = 0.5, so ⟨X⟩² = ⟨Y⟩² = 0.375.', why: 'Square the expectations.' },
            { do: 'X² = Y² = I, so (ΔX)² = (ΔY)² = 1 − 0.375 = 0.625.', why: '(ΔA)² = ⟨A²⟩ − ⟨A⟩².' },
            { do: 'ΔX ΔY = √0.625 × √0.625 = 0.625.', why: 'Multiply the spreads.' },
            { do: 'Bound: ½|⟨2iZ⟩| = |cos 60°| = 0.5.', why: '[X, Y] = 2iZ.' },
          ]}
          answer={<p>0.625 ≥ 0.5, so the relation holds with room to spare. It is met with equality whenever φ is a multiple of 90° or the state is |0⟩ or |1⟩: the gap (ΔX ΔY)² − ⟨Z⟩² works out to sin⁴θ cos²φ sin²φ.</p>}
        />

        </div>

        <Rail>
          <Figure
            id="uncertainty"
            label="Robertson's relation for X and Y"
            caption="For the state with Bloch angles θ and φ, the solid curve is ΔX ΔY against θ, and the dashed curve is the bound |⟨Z⟩|. Move the φ and θ sliders: the solid curve never dips below the dashed one. At φ = 0° or 90° they coincide; at θ = 60°, φ = 45° the product is 0.625 against a bound of 0.5."
          >
            <PdUncertainty />
          </Figure>

          <Takeaway>
            [A, B] = AB − BA. Commuting observables share eigenvectors and can
            both be sharp. Otherwise ΔA ΔB ≥ ½|⟨[A, B]⟩|. For X and Y the
            bound is |⟨Z⟩|.
          </Takeaway>

          <Trap
            claim="The uncertainty relation means the measuring device is clumsy."
            truth="It is a property of the state: over many identical preparations, the two spreads cannot both be small. A perfect device obeys it too."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A qubit is in |0⟩. What does Robertson's relation say about ΔX ΔY, and what are the actual spreads?"
          answer="⟨Z⟩ = 1, so ΔX ΔY ≥ 1. ⟨X⟩ = ⟨Y⟩ = 0 and X² = Y² = I give ΔX = ΔY = 1, so the product is exactly 1."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-evolution') && (
      <Part
        id="part-evolution"
        index={6}
        eyebrow="Postulate 4: time evolution"
        title="The Schrödinger equation and stationary states"
        lede="What happens to a state between measurements? It changes smoothly, by a unitary operator built from the energy."
      >
        <Split>
        <div>
        <Prose>
          <p>
            <strong>Postulate 4.</strong> Between measurements, the state of an
            isolated system obeys the Schrödinger equation:
          </p>
          <MathText value="i\hbar\,\frac{d}{dt}|\psi(t)\rangle = H\,|\psi(t)\rangle" display />
          <p>
            H is the Hamiltonian, the observable for energy. ħ is the reduced
            Planck constant; this chapter sets ħ = 1, so an energy is measured
            as an angular frequency. The equation is a first-order differential
            equation, like the decay equation of{' '}
            <LessonLink id="differential_equations" />, with a matrix in place
            of a number. Its solution is the matrix exponential from{' '}
            <LessonLink id="matrices_and_operators" />:
          </p>
          <MathText value="\begin{gathered} |\psi(t)\rangle = U(t)\,|\psi(0)\rangle \\ U(t) = e^{-iHt/\hbar} = \sum_E e^{-iEt/\hbar}\,|E\rangle\langle E| \end{gathered}" display />
          <p>
            U(t) is unitary, so lengths and inner products are kept and
            probabilities still add to 1.
          </p>
          <p>
            An eigenvector |E⟩ of H only gains the phase e<sup>−iEt/ħ</sup>.{' '}
            That is a global phase, so every probability stays fixed. Such a
            state is called stationary. A superposition of two energies gains
            two different phases. Their difference grows at the rate
            (E<sub>1</sub> − E<sub>0</sub>)/ħ, and probabilities in other bases
            oscillate at that rate.
          </p>
          <p>
            Fig. 6 opens on the worked example: H ∝ Z, start |+⟩ and
            t = 0.25 µs, where P(+) = 0.500 and P(0) = 0.500. Move the t
            slider to 0.50 and P(+) reads 0.000 while P(0) is still 0.500.
            Now predict what happens to |+⟩ under the other Hamiltonian, then
            press H ∝ X: both curves go flat, P(+) at 1.000 and P(0) at
            0.500, because |+⟩ is an eigenvector of X and so a stationary
            state.
          </p>
        </Prose>

        <Worked
          title="|+⟩ under H = (ω/2)Z"
          question="H = (ω/2)Z with ω = 2π × 1 MHz (ħ = 1). Start in |+⟩. Find the state at time t, P(+) at 0.25 µs and 0.5 µs, and P(0) at any time."
          steps={[
            { do: 'The energies are ±ω/2 with eigenvectors |0⟩ and |1⟩.', why: 'H is diagonal.' },
            { do: '|ψ(t)⟩ = (exp(−iωt/2)|0⟩ + exp(iωt/2)|1⟩)/√2.', why: 'Each eigenvector gains exp(−iEt).' },
            { do: 'P(+) = |⟨+|ψ(t)⟩|² = cos²(ωt/2). At 0.25 µs, ωt/2 = π/4: P(+) = 0.5. At 0.5 µs, ωt/2 = π/2: P(+) = 0.', why: '⟨+| adds the two amplitudes.' },
            { do: 'P(0) = |exp(−iωt/2)/√2|² = 0.5 at every t.', why: 'A phase does not change a size.' },
          ]}
          answer={<p>The state turns into |−⟩ at 0.5 µs and back to |+⟩ at 1 µs, while the Z probabilities never move. Energy eigenstates |0⟩ and |1⟩ would not change at all.</p>}
        />

        </div>

        <Rail>
          <Figure
            id="evolution"
            label="Time evolution under a Hamiltonian"
            caption="H is (ω/2)Z or (ω/2)X, with ω = 2π × 1 MHz. Solid: the probability of + when X is measured. Dashed: the probability of 0 when Z is measured. Under Z, |+⟩ turns about the z axis: P(+) falls from 1 to 0 at 0.5 µs and returns at 1 µs, while P(0) stays at 0.5. A starting state that is an eigenvector of the chosen H gives two flat lines."
          >
            <PdEvolution />
          </Figure>

          <Takeaway>
            iħ d|ψ⟩/dt = H|ψ⟩, so |ψ(t)⟩ = e<sup>−iHt/ħ</sup>|ψ(0)⟩, a unitary
            step. An energy eigenstate only gains a phase. A superposition of
            energies changes at the rate of their difference.
          </Takeaway>

          <RealWorld title="Free precession of a qubit">
            A superconducting qubit left alone has H = (ω/2)Z with ω/2π of a
            few gigahertz. In the frame that rotates with it, which control
            electronics use, the same equation with a small detuning gives the
            fringes of <LessonLink id="ramsey_interferometry" />.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="A qubit starts in |0⟩ under H = (ω/2)X, ω = 2π × 1 MHz. When does it first reach |1⟩?"
          answer="P(1) = sin²(ωt/2), which first reaches 1 when ωt/2 = π/2, at t = 0.5 µs. This is a π pulse, the Rabi oscillation of Differential Equations. Check it in Fig. 6 with H ∝ X and start |0⟩."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-position') && (
      <Part
        id="part-position"
        index={7}
        eyebrow="Continuous bases"
        title="A wavefunction is a state in the position basis"
        lede="How does a particle on a line fit the rules for kets? The basis becomes continuous, sums become integrals, and the components form a function."
      >
        <Split>
        <div>
        <Prose>
          <p>
            A particle moving on a line has a position eigenstate |x⟩ for every
            real x. Its components in that basis form a function, the
            wavefunction:
          </p>
          <MathText value="\psi(x) = \langle x | \psi \rangle, \qquad \int |\psi(x)|^2\,dx = 1" display />
          <p>
            |ψ(x)|² is a probability density: the probability of finding the
            particle between a and b is the integral of |ψ(x)|² from a to b.
            The rules of parts 01 to 06 carry over with sums turned into
            integrals. The basis states are not normalisable; instead
            ⟨x|x′⟩ = δ(x − x′), the Dirac delta, which is zero unless x = x′.
          </p>
          <p>
            Position x and momentum p are observables. In the position basis,
            p acts as −iħ d/dx. Their commutator is the most important one in
            physics:
          </p>
          <MathText value="[x, p] = i\hbar \quad\Longrightarrow\quad \Delta x\,\Delta p \;\ge\; \frac{\hbar}{2}" display />
          <p>
            This is Robertson&apos;s relation with ⟨[x, p]⟩ = iħ in every state:
            Heisenberg&apos;s uncertainty principle. A Gaussian wavefunction
            meets it with equality. The box state √2 sin(πx) on 0 ≤ x ≤ 1, the
            lowest state in <LessonLink id="one_dimensional_potentials" />, has Δx = 0.181 and Δp = πħ, so
            Δx Δp = 0.568ħ.
          </p>
          <p>
            Fig. 7 opens on the box state with a = 0 and b = 0.25: the shaded
            area reads 0.091, the first answer of the worked example. Before
            you move the sliders, guess whether the middle half holds more or
            less than half the probability, then set a to 0.25 and b to 0.75
            and read it. The readout also gives Δx = 0.181 and Δp = 3.14ħ, a
            product of 0.568ħ, above the floor of ħ/2.
          </p>
        </Prose>

        <Worked
          title="Where is the particle in the box?"
          question="ψ(x) = √2 sin(πx) for 0 ≤ x ≤ 1, zero outside. Find the probability that the particle is in the first quarter, 0 ≤ x ≤ 0.25, and in the middle half."
          steps={[
            { do: '|ψ|² = 2 sin²(πx) = 1 − cos(2πx).', why: 'The double-angle identity.' },
            { do: '∫ from 0 to a of |ψ|² dx = a − sin(2πa)/(2π).', why: 'Integrate term by term.' },
            { do: 'a = 0.25: 0.25 − 1/(2π) = 0.25 − 0.159 = 0.091.', why: 'sin(π/2) = 1.' },
            { do: 'Middle half: (0.75 + 1/(2π)) − (0.25 − 1/(2π)) = 0.5 + 1/π = 0.818.', why: 'sin(3π/2) = −1.' },
          ]}
          answer={<p>About 9% in the first quarter and 82% in the middle half: the particle is most likely near the centre, where |ψ|² peaks at 2.</p>}
        />

        </div>

        <Rail>
          <Figure
            id="wavefunction"
            label="A wavefunction and its probability density"
            caption="The curve is |ψ(x)|² on 0 ≤ x ≤ 1. Move the a and b sliders: the shaded area between them is the probability of finding the particle there. Box state: P(0 to 0.25) = 0.091 and P(0.25 to 0.75) = 0.818, with Δx Δp = 0.568ħ. After the self check, choose the Gaussian and compare its product with the box state's."
          >
            <PdWavefunction />
          </Figure>

          <Takeaway>
            ψ(x) = ⟨x|ψ⟩. |ψ(x)|² is a probability density whose integral is 1.
            [x, p] = iħ, so Δx Δp ≥ ħ/2 in every state.
          </Takeaway>

          <Trap
            claim="ψ(x) is the probability of finding the particle at x."
            truth="|ψ(x)|² is a density. The probability of an exact point is zero; only an interval has a probability. The density can be larger than 1, as the box state's peak of 2 shows."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A Gaussian packet has Δx = 0.1 (in units where ħ = 1). What is the smallest Δp it can have, and does a Gaussian reach it?"
          answer="Δp ≥ 1/(2 × 0.1) = 5. A Gaussian reaches it: Δx Δp = 0.5 exactly."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-composite') && (
      <Part
        id="part-composite"
        index={8}
        eyebrow="Postulate 5: composite systems"
        title="Two systems together live in the tensor product"
        lede="How do you describe two systems at once? Their spaces combine, dimensions multiply, and measuring one part can change what the other will show."
      >
        <Split>
        <div>
        <Prose>
          <p>
            <strong>Postulate 5.</strong> The state space of two systems taken
            together is the tensor product of their spaces. Two qubits live in
            a space of dimension 2 × 2 = 4, with basis |00⟩, |01⟩, |10⟩, |11⟩.
            n qubits need 2<sup>n</sup> amplitudes. The{' '}
            <LessonLink id="tensor_products" /> lesson builds this product.
          </p>
          <p>
            A measurement on the left system alone uses the observable A ⊗ I:
            A on the left, nothing on the right. The Born rule then reads
          </p>
          <MathText value="p(a) = \langle \psi |\,(P_a \otimes I)\,| \psi \rangle" display />
          <p>
            In the Z basis this means: keep the amplitudes whose left bit is a,
            and add their squared sizes. The state after keeps only those
            amplitudes, rescaled. If the two systems are entangled, which{' '}
            <LessonLink id="entanglement" /> takes up in full, this changes
            what the right system will show.
          </p>
          <p>
            Nielsen and Chuang list four postulates: they fold observables into
            the measurement postulate. The content is the same.
          </p>
          <p>
            Fig. 8 opens on the worked example&apos;s state with the left
            qubit reading 0: the kept rows |00⟩ and |01⟩ add to
            p(left = 0) = 0.667, and the right qubit is left in
            (0.707, 0.707), which is |+⟩. Press left reads 1 and it is left
            in (1.000, 0.000) instead. Now predict for |+⟩|0⟩: does the state
            left on the right depend on the left result? Choose it and press
            both results: each leaves (1.000, 0.000), because a product state
            carries no correlation.
          </p>
        </Prose>

        <Worked
          title="Measuring the left qubit"
          question="|ψ⟩ = (|00⟩ + |01⟩ + |10⟩)/√3. The left qubit is measured in Z. Find both probabilities and the right qubit's state after each."
          steps={[
            { do: 'Left = 0 keeps |00⟩ and |01⟩: p = 1/3 + 1/3 = 2/3.', why: 'Sum the squared sizes of the kept amplitudes.' },
            { do: 'Right after: (|0⟩ + |1⟩)/√2 = |+⟩.', why: 'Divide (1/√3, 1/√3) by √(2/3).' },
            { do: 'Left = 1 keeps |10⟩ only: p = 1/3, right after |0⟩.', why: 'The amplitude of |11⟩ is 0.' },
          ]}
          answer={<p>0 with 2/3, leaving |+⟩; 1 with 1/3, leaving |0⟩. Which state the right qubit is in depends on the left result: the pair is entangled.</p>}
        />

        </div>

        <Rail>
          <Figure
            id="composite"
            label="Measuring one part of two qubits"
            caption="The four amplitudes of the chosen state, left bit first. Choose the left qubit's result: the highlighted rows are the ones kept. Their squared sizes add to the probability, and their amplitudes, rescaled, are the right qubit's state. For (|00⟩ + |01⟩ + |10⟩)/√3, left = 0 has probability 0.667 and leaves the right qubit in |+⟩."
          >
            <PdComposite />
          </Figure>

          <Takeaway>
            A composite system lives in the tensor product, and dimensions
            multiply. Measuring one part uses P<sub>a</sub> ⊗ I, and the other
            part is left in the rescaled kept amplitudes.
          </Takeaway>

          <Trap
            claim="Measuring the left qubit of a Bell pair sends a signal to the right one."
            truth="The right qubit's own statistics, averaged over the left results, are 0.5 and 0.5 whether or not the left is measured. Only the comparison of both records shows the correlation."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="For the Bell pair (|00⟩ + |11⟩)/√2, what is p(left = 0), and what is the right qubit's state after?"
          answer="p = ½. The kept amplitude is the one on |00⟩, so the right qubit is in |0⟩."
        />
      </Part>
      )}

      {/* 09 */}
      {show('part-recap') && (
      <Part
        id="part-recap"
        index={9}
        eyebrow="The chapter on one page"
        title="Every claim, and what it rests on"
        lede="Which example backs each rule? Eight claims, each next to the example or the figure that supports it."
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
            States are unit kets, observables are Hermitian, results are
            eigenvalues with probability ⟨ψ|P<sub>a</sub>|ψ⟩, the state is then
            projected, evolution is e<sup>−iHt/ħ</sup>, and composite systems
            use the tensor product.
          </Takeaway>

          <SelfCheck
            question="A qubit is in |1⟩ and A has rows (1, 2), (2, −2). What are p(2), p(−3) and ⟨A⟩?"
            answer="⟨a₁|1⟩ = 1/√5 and ⟨a₂|1⟩ = −2/√5, so p(2) = 0.2 and p(−3) = 0.8. ⟨A⟩ = 0.4 − 2.4 = −2, the bottom-right entry."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below prepares a qubit or a three-level state, measures any of several observables with the Born rule and collapse, checks Robertson&apos;s relation for any pair, and evolves the state under a chosen Hamiltonian. Next in the course is <LessonLink id="one_dimensional_potentials" />, where the Schrödinger equation is solved in the position basis.</>}
        settled={[
          'Write kets, bras and inner products, and ignore a global phase.',
          'List the possible results of an observable from its eigenvalues.',
          'Compute Born probabilities and the state after a measurement.',
          'Compute ⟨A⟩ and ΔA, and check ΔA ΔB ≥ ½|⟨[A, B]⟩|.',
          'Evolve a state with exp(−iHt) and recognise a stationary state.',
          'Measure one part of a composite system.',
        ]}
        deferred={[
          {
            k: 'Uncertain preparations',
            v: <>A state known only as a mixture of kets needs the density operator, taught in <LessonLink id="density_matrices" />.</>,
          },
          {
            k: 'Systems that are not isolated',
            v: <>Postulate 4 assumes an isolated system. <LessonLink id="open_quantum_systems" /> drops that assumption.</>,
          },
          {
            k: 'Further reading',
            v: 'R. Shankar, Principles of Quantum Mechanics, 2nd ed., Sections 4.1 to 4.3 (the postulates). D. J. Griffiths, Introduction to Quantum Mechanics, 3rd ed., Sections 3.1 to 3.6 (the formalism, the generalised statistical interpretation, the uncertainty principle, Dirac notation). M. A. Nielsen and I. L. Chuang, Quantum Computation and Quantum Information, Section 2.2 (the postulates of quantum mechanics).',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

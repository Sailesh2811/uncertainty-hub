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
import EntShannon from './figures/EntShannon.jsx'
import EntVonNeumann from './figures/EntVonNeumann.jsx'
import EntRecipe from './figures/EntRecipe.jsx'
import EntSchmidt from './figures/EntSchmidt.jsx'
import EntConditional from './figures/EntConditional.jsx'
import EntHolevo from './figures/EntHolevo.jsx'
import EntChain from './figures/EntChain.jsx'
import './chapters.css'

/**
 * Quantum entropy, in QTM 04 Classical and Quantum Information Theory, after
 * the Shannon Entropy lesson and the channels and distance chapters it leans
 * on.
 *
 * The superdense coding chapter stated the Holevo bound and the networking
 * chapter used the binary entropy h(p). This chapter recaps Shannon's
 * definition (taught in full in shannon_entropy), carries it to density
 * matrices, uses it to measure the entanglement of pure pairs, and proves the
 * Holevo bound from one cited inequality, with the quantum relative entropy
 * and Klein's inequality alongside.
 *
 * Eight parts on four pages:
 *
 *  - 01 Shannon entropy as the average number of yes or no questions.
 *  - 02 von Neumann entropy: the Shannon entropy of the eigenvalues of ρ.
 *  - 03 the entropy of ρ never exceeds the entropy of a recipe for it.
 *  - 04 the Schmidt form: both halves of a pure pair share their spectrum.
 *  - 05 entanglement entropy, and a conditional entropy that goes negative.
 *  - 06 the Holevo quantity and the accessible information.
 *  - 07 the Holevo bound, from data processing.
 *  - 08 the chapter on one page.
 *
 * Every number comes from lib/quantum/densityMatrix.js; the chapter test
 * pins the worked examples against it.
 */

const FIGURES = ['shannon', 'vn', 'recipe', 'schmidt', 'conditional', 'holevo', 'chain']

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="shannon_entropy" />, <LessonLink id="density_matrices" />, <LessonLink id="quantum_channels" /> and <LessonLink id="distance_measures" />: entropy in bits, ρ and its eigenvalues, the partial trace, channels, and the best guess between two states.</> },
  { k: 'Figures', v: '7, each computed from the states it shows' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'Shannon entropy H = −Σ p log₂ p is the average number of yes or no questions an outcome needs.', rests: 'The best question tree for (1/2, 1/4, 1/8, 1/8) asks 1.75 questions on average, which equals H (Fig. 1).' },
  { claim: 'The von Neumann entropy S(ρ) is the Shannon entropy of the eigenvalues of ρ.', rests: '0 for a pure state, 1 bit for I/2, and h((1 + |r|)/2) for a qubit (Fig. 2).' },
  { claim: 'A mixture of non-orthogonal states has less entropy than its recipe.', rests: '|0⟩ or |+⟩, half each, is 1 bit of recipe and 0.601 bits of state (Fig. 3).' },
  { claim: 'The two halves of a pure pair have the same eigenvalues, so the same entropy.', rests: 'The Schmidt form Σ cᵢ|aᵢ⟩|bᵢ⟩ gives both halves the eigenvalues cᵢ² (Fig. 4).' },
  { claim: 'A pure pair\'s entanglement is the entropy of either half, and its conditional entropy can be negative.', rests: 'Φ+ has S(AB) = 0, S(A) = 1, so S(A|B) = −1. Classical bits never go below 0 (Fig. 5).' },
  { claim: 'The Holevo quantity χ bounds what any measurement learns about which state was sent.', rests: 'For |0⟩ or |+⟩, χ = 0.601 while the best measurement learns 0.399 (Fig. 6).' },
  { claim: 'One qubit carries at most one bit.', rests: 'I(X:Y) ≤ χ ≤ S(ρ̄) ≤ log₂ 2, from data processing of mutual information (Fig. 7).' },
]

export default function QuantumEntropyChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('quantum_entropy', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="quantum_entropy"
        title="Quantum Entropy"
        lede="Entropy counts uncertainty in bits. This chapter starts from Shannon's entropy of a list of probabilities, carries it to density matrices, and uses it to answer two questions: how entangled is a pair of qubits, and how much information can one qubit carry?"
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Compute the Shannon entropy of a distribution and say what it counts.</li>
            <li>Compute the von Neumann entropy of a density matrix from its eigenvalues.</li>
            <li>Explain why a mixture of non-orthogonal states has less entropy than its recipe.</li>
            <li>Find the Schmidt coefficients of a pure pair and its entanglement entropy.</li>
            <li>Compute a conditional entropy and say what a negative value means.</li>
            <li>State the Holevo bound, compute χ for an ensemble, and follow its proof.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-shannon') && (
      <Part
        id="part-shannon"
        index={1}
        eyebrow="Shannon entropy"
        title="Entropy counts the questions you must ask"
        lede="Before any quantum mechanics: how uncertain is an outcome with known probabilities? Claude Shannon's answer, from 1948, is a number in bits."
      >
        <Split>
        <Prose>
          <p>
            The <LessonLink id="shannon_entropy" /> lesson builds this in full,
            with joint and conditional entropy. Here is the short version this
            chapter needs. When X names the random outcome, the entropy is
            written H(X); written as a function of the list of probabilities
            p, it is H(p). Both mean the same number.
          </p>
          <p>
            Someone draws one of several outcomes, with probabilities p₁, p₂,
            and so on, and you must find out which by asking yes or no
            questions. With the best strategy, the average number of questions
            is close to the Shannon entropy:
          </p>
          <MathText value="H(p) \;=\; -\sum_i p_i \log_2 p_i" display />
          <p>
            The unit is the bit, because a yes or no answer is one bit. A term
            with pᵢ = 0 counts as zero. Two facts set the range. A certain
            outcome has H = 0: no questions needed. N equally likely outcomes
            have H = log₂ N, the most N outcomes can have: a fair coin is 1
            bit and a fair four-sided die is 2 bits.
          </p>
          <p>
            For two outcomes with probabilities p and 1 − p the entropy has its
            own name, the binary entropy h(p). The{' '}
            <LessonLink id="quantum_networking" /> lesson used it to count the
            cost of errors in a key.
          </p>
          <p>
            Try it in Fig. 1. Pick the 1/2, 1/4, 1/8, 1/8 preset and read H.
            Before you do, guess whether it comes out above or below the fair
            die's 2 bits.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="shannon"
          label="Four outcomes and their entropy"
          caption="Set the weights of four outcomes, or pick a preset. The bars are the probabilities and the readout is H in bits. A fair die gives 2 bits, the most four outcomes can have. Making one outcome more likely lowers H, and a certain outcome gives 0."
        >
          <EntShannon />
        </Figure>

          <Takeaway>
            H(p) = −Σ p log₂ p bits. It is 0 for a certain outcome and log₂ N
            for N equally likely outcomes. It counts the average yes or no
            questions needed.
          </Takeaway>
        </Rail>
        </Split>

        <Worked
          title="Questions for (1/2, 1/4, 1/8, 1/8)"
          question="Outcomes a, b, c, d have probabilities 1/2, 1/4, 1/8, 1/8. Compute H, and compare it with a question tree."
          steps={[
            { do: 'H = ½ × 1 + ¼ × 2 + ⅛ × 3 + ⅛ × 3 = 1.75 bits.', why: '−log₂(1/2) = 1, −log₂(1/4) = 2, −log₂(1/8) = 3.' },
            { do: 'Ask "is it a?" first. Half the time that ends it: 1 question.', why: 'Put the likeliest outcome first.' },
            { do: 'If not, ask "is it b?": 2 questions, a quarter of the time. Otherwise ask "is it c?": 3 questions, a quarter of the time.', why: 'c and d share the last question.' },
            { do: 'Average: ½ × 1 + ¼ × 2 + ¼ × 3 = 1.75.', why: 'The same number as H.' },
          ]}
          answer={<p>The tree asks 1.75 questions on average, exactly H. When every probability is a power of one half the best tree meets H exactly; otherwise it comes within one question, and coding many draws together closes the gap.</p>}
        />

        <SelfCheck
          question="What is the entropy of a fair coin, and of a coin that lands heads 90% of the time?"
          answer="A fair coin has h(1/2) = 1 bit. The biased coin has h(0.9) = −0.9 log₂ 0.9 − 0.1 log₂ 0.1 ≈ 0.137 + 0.332 = 0.469 bits: less than half a question on average, if you code many tosses together."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-vn') && (
      <Part
        id="part-vn"
        index={2}
        eyebrow="von Neumann entropy"
        title="The entropy of a state is the entropy of its eigenvalues"
        lede="How do you measure the uncertainty in a quantum state, not just in a list of probabilities? A density matrix hides a list in its eigenvalues, and their Shannon entropy is the answer."
      >
        <Split>
        <Prose>
          <p>
            The <LessonLink id="density_matrices" /> lesson showed that every ρ
            can be written as λ₁|e₁⟩⟨e₁| + λ₂|e₂⟩⟨e₂| + …, a recipe of orthogonal
            states weighted by its eigenvalues. John von Neumann defined the
            entropy of ρ as the Shannon entropy of those eigenvalues:
          </p>
          <MathText value="S(\rho) \;=\; -\mathrm{Tr}\,\rho\log_2\rho \;=\; -\sum_i \lambda_i \log_2 \lambda_i" display />
          <p>
            A pure state has eigenvalues 1 and 0, so S = 0. I/2 has eigenvalues
            1/2 and 1/2, so S = 1 bit, the most a qubit can have. In general a
            system with d basis states (dimension d) has at most log₂ d bits,
            reached only by I/d.
          </p>
          <p>
            For one qubit the eigenvalues are (1 ± |r|)/2, so S depends only on
            the Bloch length: S = h((1 + |r|)/2). Purity and entropy both
            measure how mixed a state is, and both depend only on |r| for a
            qubit, but entropy is the one measured in bits.
          </p>
          <p>
            Drag the Bloch length in Fig. 2 from the surface toward the centre
            and watch S climb. Predict first where it rises fastest: just off
            the surface, or near the centre.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="vn"
          label="Entropy against Bloch length"
          caption="Drag the Bloch length. The solid curve is S = h((1 + |r|)/2) and the dot marks the chosen length. The dashed curve is the purity (1 + |r|²)/2. Entropy runs from 1 bit at the centre down to 0 on the sphere, and falls fastest near the surface."
        >
          <EntVonNeumann />
        </Figure>

          <Takeaway>
            S(ρ) = −Σ λ log₂ λ over the eigenvalues. Pure: 0. Maximally mixed:
            log₂ d. One qubit: h((1 + |r|)/2).
          </Takeaway>

          <Trap
            claim="The entropy of ρ is computed from its diagonal entries."
            truth="Only when ρ is diagonal. |+⟩⟨+| has diagonal 1/2 and 1/2, whose Shannon entropy is 1 bit, yet it is pure and S = 0. The diagonal is the entropy of a Z measurement, not of the state."
          />
        </Rail>
        </Split>

        <Worked
          title="A qubit with |r| = 0.6"
          question="The state from the density matrices lesson has Bloch length 0.6. Find its entropy."
          steps={[
            { do: 'Eigenvalues: (1 ± 0.6)/2 = 0.8 and 0.2.', why: 'The qubit formula.' },
            { do: 'S = −0.8 log₂ 0.8 − 0.2 log₂ 0.2 = 0.258 + 0.464 = 0.722 bits.', why: 'Shannon entropy of the eigenvalues.' },
          ]}
          answer={<p>S = 0.722 bits. Its purity is 0.68. Both say the state is mixed, but only the entropy can be compared with bits of information.</p>}
        />

        <SelfCheck
          question="A unitary U turns ρ into UρU†. What happens to S?"
          answer="Nothing. UρU† has the same eigenvalues as ρ, so the same entropy. Gates move a state around; only noise, measurement, or ignoring part of a system changes its entropy."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-recipe') && (
      <Part
        id="part-recipe"
        index={3}
        eyebrow="Recipe against state"
        title="A mixture holds less than its recipe"
        lede="If a machine makes one bit of random choices, must the qubits it emits carry one bit? A fair coin between |0⟩ and |+⟩ says no."
      >
        <Split>
        <Prose>
          <p>
            A recipe that prepares |ψᵢ⟩ with probability pᵢ has the Shannon
            entropy H(p) of its choices. The state it produces has entropy
            S(ρ). For any recipe,
          </p>
          <MathText value="S\Big(\sum_i p_i\,|\psi_i\rangle\langle\psi_i|\Big) \;\le\; H(p)" display />
          <p>
            with equality exactly when the states in the recipe are
            orthogonal. If the states overlap, some of the choices leave no
            trace a measurement could read: the{' '}
            <LessonLink id="distance_measures" /> lesson showed that
            non-orthogonal states can never be told apart for certain. The
            entropy of ρ counts only the uncertainty that is really in the
            qubit.
          </p>
          <p>
            The recipe built from the eigenvectors of ρ is the one with the
            least entropy, S(ρ) itself. No recipe for the same ρ has less.
          </p>
          <p>
            In Fig. 3 the two bars are the recipe entropy H(w) and the state
            entropy S(ρ). Set the two states a right angle apart, then close
            the angle toward 0: predict which bar moves and which holds.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="recipe"
          label="The entropy of a recipe and of its state"
          caption="The recipe picks |0⟩ with probability w and a second pure state, an angle Δ away on the Bloch circle, otherwise. The first bar is the recipe's entropy H(w). The second is the state's entropy S(ρ). Close the angle and S falls while H(w) stays; open it to 180° and the two meet."
        >
          <EntRecipe />
        </Figure>

          <Takeaway>
            S(ρ) ≤ H(p) for any recipe of ρ, with equality only for
            orthogonal states. Overlapping states hide part of the choice.
          </Takeaway>
        </Rail>
        </Split>

        <Worked
          title="|0⟩ or |+⟩ by a fair coin"
          question="Compute the recipe entropy and the state entropy for |0⟩ and |+⟩, half each."
          steps={[
            { do: 'The recipe: H(1/2, 1/2) = 1 bit.', why: 'A fair coin.' },
            { do: 'ρ has Bloch vector (1/2, 0, 1/2), the average of (0, 0, 1) and (1, 0, 0). Its length is 1/√2 = 0.707.', why: 'Average the Bloch vectors.' },
            { do: 'Eigenvalues (1 ± 0.707)/2 = 0.854 and 0.146.', why: 'The qubit formula.' },
            { do: 'S = h(0.854) = 0.601 bits.', why: 'Shannon entropy of the eigenvalues.' },
          ]}
          answer={<p>One bit of choices produces 0.601 bits of state entropy. The other 0.399 bits are lost to the overlap between |0⟩ and |+⟩. Part 06 shows that a measurement does even worse.</p>}
        />

        <SelfCheck
          question="The recipe |0⟩ or |1⟩, half each, and the recipe |+⟩ or |−⟩, half each, have the same ρ. Do they have the same S(ρ)? The same H(p)?"
          answer="Both give I/2, so S = 1 bit for both. Both recipes also have H = 1 bit, and here they meet S because each recipe uses orthogonal states."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-schmidt') && (
      <Part
        id="part-schmidt"
        index={4}
        eyebrow="The Schmidt form"
        title="Every pure pair is a sum of matched pairs of states"
        lede="Can every entangled pair be written in one standard form? Any pure state of two qubits rewrites with at most two terms, each a product of one state of A and one of B."
      >
        <Split>
        <Prose>
          <p>
            Take any pure state |ψ⟩ of qubits A and B. There is an orthonormal
            basis |a₁⟩, |a₂⟩ of A and another |b₁⟩, |b₂⟩ of B such that
          </p>
          <MathText value="|\psi\rangle \;=\; c_1\,|a_1\rangle|b_1\rangle + c_2\,|a_2\rangle|b_2\rangle, \qquad c_1 \ge c_2 \ge 0,\quad c_1^2 + c_2^2 = 1" display />
          <p>
            This is the Schmidt form, and c₁, c₂ are the Schmidt coefficients.
            The state cos(θ/2)|00⟩ + sin(θ/2)|11⟩ of the density matrices lesson
            is already in this form.
          </p>
          <p>
            Trace out B and the cross terms vanish, because |b₁⟩ and |b₂⟩ are
            orthogonal: ρ<sub>A</sub> = c₁²|a₁⟩⟨a₁| + c₂²|a₂⟩⟨a₂|. Trace out A
            and ρ<sub>B</sub> has the same eigenvalues c₁² and c₂². The two
            halves can be very different matrices, but they always share their
            eigenvalues, so they have the same entropy.
          </p>
          <p>
            One coefficient equal to zero means a product state. Two equal
            coefficients, 1/√2 each, mean a maximally entangled pair such as Φ+.
          </p>
          <p>
            Draw a few random pairs in Fig. 4. Before each one, predict whether
            qubit A and qubit B will come out with the same entropy or different
            ones.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="schmidt"
          label="Two halves, one spectrum"
          caption="Use the dial, or draw random pure pairs. The two grids are qubit A alone and qubit B alone. For a random pair they look nothing alike, yet the readout always shows the same eigenvalues and the same entropy for both, set by the two Schmidt coefficients."
        >
          <EntSchmidt />
        </Figure>

          <Takeaway>
            Every pure pair is c₁|a₁⟩|b₁⟩ + c₂|a₂⟩|b₂⟩. Both halves have
            eigenvalues c₁² and c₂², so the same entropy.
          </Takeaway>
        </Rail>
        </Split>

        <Worked
          title="The dial at θ = 60°"
          question="Find the Schmidt coefficients and the entropy of each half of cos(30°)|00⟩ + sin(30°)|11⟩."
          steps={[
            { do: 'c₁ = cos 30° = 0.866 and c₂ = sin 30° = 0.5.', why: 'The state is already in Schmidt form.' },
            { do: 'Each half has eigenvalues 0.75 and 0.25.', why: 'The squares of the coefficients.' },
            { do: 'S = h(0.25) = 0.811 bits for each half.', why: 'Shannon entropy of 0.75 and 0.25.' },
          ]}
          answer={<p>Both halves carry 0.811 bits. The pair itself is pure, with entropy 0.</p>}
        />

        <SelfCheck
          question="A pure pair has Schmidt coefficients 1 and 0. What can you say about it?"
          answer="It is a product |a₁⟩|b₁⟩: one term only. Both halves are pure, with entropy 0, and there is no entanglement."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-conditional') && (
      <Part
        id="part-conditional"
        index={5}
        eyebrow="Entanglement in bits"
        title="The whole can be less uncertain than its part"
        lede="How entangled is a pair, counted in bits, and can the whole be more certain than its parts? For a pure pair the entropy of either half answers the first, and a classical impossibility answers the second."
      >
        <Split>
        <Prose>
          <p>
            For a pure pair, the entanglement entropy is S(ρ<sub>A</sub>), which
            by part 04 equals S(ρ<sub>B</sub>). It is 0 for a product state and
            1 bit for a Bell state such as Φ+. It counts entanglement in units
            of Bell pairs: a pair with 1 bit of it can be used for one
            teleportation. It works only for pure pairs; the{' '}
            <LessonLink id="entanglement_measures" /> lesson measures mixed
            ones.
          </p>
          <p>
            Classically, a pair of random variables always has at least as much
            entropy as either one: H(AB) ≥ H(A). The conditional entropy
            H(A|B) = H(AB) − H(B), the uncertainty about A that remains once B
            is known, is never negative. The quantum version is
          </p>
          <MathText value="S(A|B) \;=\; S(AB) - S(B)" display />
          <p>
            For Φ+ it is 0 − 1 = −1. The pair is known exactly, yet each half
            is a fair coin. No classical pair of bits can do this. A negative
            S(A|B) is always a sign of entanglement, although some entangled
            states have a positive one, as the lab shows.
          </p>
          <p>
            Compare two perfectly correlated classical bits, |00⟩ or |11⟩ by a
            fair coin. Each bit has 1 bit of entropy and so does the pair, so
            S(A|B) = 0. The mutual information I(A:B) = S(A) + S(B) − S(AB) is 1
            bit for the classical pair and 2 bits for Φ+. Mutual information is
            never negative, quantum or classical, because S(AB) ≤ S(A) + S(B).
            That inequality is called subadditivity.
          </p>
          <p>
            Pick Φ+ in Fig. 5 and read the four bars. Predict first which one
            is drawn left of the centre line.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="conditional"
          label="Entropy of a pair and of its parts"
          caption="Pick a two-qubit state. The bars show the entropy of the pair, of each half, and the conditional entropy S(A|B), drawn left of the centre line when negative. The product has zeros. The classical correlation has 1, 1, 1 and 0. Φ+ has 0, 1, 1 and −1."
        >
          <EntConditional />
        </Figure>

          <Takeaway>
            Entanglement entropy S(A) measures how entangled a pure pair is: 0
            for a product, 1 bit for Φ+. S(A|B) = S(AB) − S(B) can be negative,
            and only for entangled states.
          </Takeaway>

          <RealWorld title="What a negative value buys">
            A negative conditional entropy is a resource. In state merging
            (Horodecki, Oppenheim and Winter, 2005), Alice hands her half of a
            shared state to Bob. When S(A|B) is negative, they can do it with
            classical messages alone and end with −S(A|B) spare Bell pairs per
            copy of the state: one for Φ+.
          </RealWorld>
        </Rail>
        </Split>

        <Worked
          title="Φ+ against two correlated coins"
          question="Compute S(AB), S(A), S(A|B) and I(A:B) for Φ+ and for |00⟩ or |11⟩ by a fair coin."
          steps={[
            { do: 'Φ+: pure, so S(AB) = 0. Each half is I/2, so S(A) = S(B) = 1.', why: 'From the density matrices lesson.' },
            { do: 'Φ+: S(A|B) = 0 − 1 = −1, and I(A:B) = 1 + 1 − 0 = 2.', why: 'The definitions.' },
            { do: 'Coins: ρ has eigenvalues 1/2, 1/2, 0, 0, so S(AB) = 1. Each half is I/2, so S(A) = S(B) = 1.', why: 'A diagonal mixture.' },
            { do: 'Coins: S(A|B) = 0, I(A:B) = 1.', why: 'The definitions.' },
          ]}
          answer={<p>Both pairs give perfectly correlated Z outcomes. Φ+ also correlates X outcomes, and its information shows it: 2 bits of mutual information against 1, and a conditional entropy of −1.</p>}
        />

        <SelfCheck
          question="A pure pair has S(A) = 0.5 bits. What are S(B), S(AB) and S(A|B)?"
          answer="S(B) = 0.5, because both halves share their spectrum. S(AB) = 0, because the pair is pure. So S(A|B) = 0 − 0.5 = −0.5 bits."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-holevo') && (
      <Part
        id="part-holevo"
        index={6}
        eyebrow="Information in a qubit"
        title="How much can Bob learn about Alice's choice?"
        lede="Alice encodes a choice into a qubit and sends it. Bob measures. The Holevo quantity caps what he can learn, and a real measurement often learns less."
      >
        <Split>
        <Prose>
          <p>
            Alice picks x with probability pₓ and sends the state ρₓ. Bob
            measures and gets an outcome y. What he learns about x is the
            classical mutual information I(X:Y) = H(Y) − H(Y|X), in bits. The
            most any measurement can achieve is called the accessible
            information.
          </p>
          <p>
            Alexander Holevo proved in 1973 that it never exceeds
          </p>
          <MathText value="\chi \;=\; S\Big(\sum_x p_x \rho_x\Big) \;-\; \sum_x p_x\, S(\rho_x)" display />
          <p>
            the Holevo quantity: the entropy of the average state minus the
            average entropy of the states. For pure states the second term is
            zero, so χ = S(ρ̄), the entropy of the average.
          </p>
          <p>
            χ is a ceiling, and often not reached. For two pure states sent
            with equal odds the best measurement is the guess from the{' '}
            <LessonLink id="distance_measures" /> lesson. With D the trace
            distance between the two states, it errs with probability
            (1 − D)/2 and learns 1 − h((1 − D)/2) bits. That is less than χ
            unless the states are orthogonal.
          </p>
          <p>
            Open the angle Δ from 0 in Fig. 6. Predict whether the dashed curve,
            what the measurement learns, ever catches the solid χ ceiling before
            180°.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="holevo"
          label="The ceiling and what is reached"
          caption="Alice sends |0⟩ or a second pure state an angle Δ away, with equal odds: 1 bit of choice. The solid curve is χ, the ceiling on what Bob can learn. The dashed curve is what the best measurement learns. Both are 0 at Δ = 0° and 1 at 180°. In between, the measurement always falls short of χ."
        >
          <EntHolevo />
        </Figure>

          <Takeaway>
            The Holevo quantity χ = S(ρ̄) − Σ p S(ρₓ) caps what any measurement
            learns about the choice. For pure states χ = S(ρ̄). A real
            measurement can fall short of it.
          </Takeaway>
        </Rail>
        </Split>

        <Worked
          title="|0⟩ or |+⟩, again"
          question="Alice sends |0⟩ or |+⟩ by a fair coin. Compute χ and what the best measurement learns."
          steps={[
            { do: 'Both states are pure, so χ = S(ρ̄) = 0.601 bits.', why: 'Part 03 computed this entropy.' },
            { do: 'D = 0.707, so the best guess errs with probability (1 − 0.707)/2 = 0.146.', why: 'The best guess from the distance lesson.' },
            { do: 'It learns 1 − h(0.146) = 1 − 0.601 = 0.399 bits.', why: 'One bit of choice, less the uncertainty its errors leave.' },
          ]}
          answer={<p>One bit of choice, a ceiling of 0.601 bits, and 0.399 bits actually learned. For two pure states the guess is the best measurement for learning, too.</p>}
        />

        <SelfCheck
          question="Alice sends |0⟩ or |1⟩ by a fair coin. What are χ and the accessible information?"
          answer="ρ̄ = I/2, so χ = 1 bit. A Z measurement reads the choice exactly, so it learns 1 bit too. Orthogonal states are the case where the ceiling is reached."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-proof') && (
      <Part
        id="part-proof"
        index={7}
        eyebrow="The bound, proved"
        title="Why one qubit never carries more than one bit"
        lede="Why can one qubit never carry more than one bit, whatever it is chosen from? The proof is a short chain of inequalities, with one link cited rather than proved."
      >
        <Split>
        <Prose>
          <p>
            Keep Alice's choice in a register X, a system with orthogonal
            states |x⟩. Before Bob looks, X and the qubit Q are in the state
          </p>
          <MathText value="\rho_{XQ} \;=\; \sum_x p_x\, |x\rangle\langle x| \otimes \rho_x" display />
          <p>
            Step 1. The quantum mutual information I(X:Q) = S(X) + S(Q) − S(XQ)
            equals χ. Here S(X) = H(p), S(Q) = S(ρ̄), and S(XQ) = H(p) + Σ pₓ
            S(ρₓ), because the blocks of ρ<sub>XQ</sub> sit on orthogonal |x⟩.
            Subtract and what is left is χ.
          </p>
          <p>
            Step 2. Bob's measurement is a channel on Q alone. Mutual
            information never grows when a channel acts on one side. This is
            the data processing inequality; it follows from strong
            subadditivity, proved by Lieb and Ruskai in 1973, which we cite
            rather than prove.
          </p>
          <p>
            The same fact has a cleaner form. The quantum relative entropy
            S(ρ‖σ) = Tr ρ log₂ ρ − Tr ρ log₂ σ measures how far ρ is from σ in
            bits. Klein&apos;s inequality says it is never negative, and is 0
            only when ρ = σ. Mutual information is one case:
            I(A:B) = S(ρ<sub>AB</sub>‖ρ<sub>A</sub> ⊗ ρ<sub>B</sub>), which is
            why it is never negative. Data processing is the statement that no
            channel increases S(ρ‖σ) (Lindblad 1975, Uhlmann 1977).
          </p>
          <p>
            Step 3. After the measurement, Q holds only Bob's classical
            outcome Y, so the mutual information is the classical I(X:Y).
            Putting the links together:
          </p>
          <MathText value="I(X\!:\!Y) \;\le\; \chi \;\le\; S(\bar\rho) \;\le\; \log_2 d" display />
          <p>
            For one qubit, d = 2, so Bob learns at most 1 bit, however many
            states Alice chooses from. <LessonLink id="superdense_coding" /> does
            not break this: Bob ends up holding two qubits, d = 4, and the
            bound is 2 bits.
          </p>
          <p>
            Pick an ensemble in Fig. 7. Try BB84, four states: predict whether
            its 2 bits of choice push the Holevo bar past the one-qubit limit.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="chain"
          label="Bits of choice against the Holevo ceiling"
          caption="Pick an ensemble sent with equal odds. The bars are the bits of choice H(X), the Holevo quantity χ, and the 1-bit limit of one qubit. BB84 has 2 bits of choice and χ = 1. The trine has 1.585 bits of choice and χ = 1. No ensemble pushes χ past the third bar."
        >
          <EntChain />
        </Figure>

          <Takeaway>
            I(X:Y) ≤ χ ≤ S(ρ̄) ≤ log₂ d. A qubit can carry at most one bit,
            however many states it is chosen from.
          </Takeaway>

          <Trap
            claim="A qubit holds infinitely many bits, because its Bloch vector has two continuous angles."
            truth="It takes infinitely many bits to describe a qubit's state, but at most one bit can be read out of it. The angles never reach Bob except through a measurement, and the chain above caps every measurement at log₂ 2 = 1 bit."
          />
        </Rail>
        </Split>

        <Worked
          title="Four states, one bit"
          question="Alice sends one of the four BB84 states |0⟩, |1⟩, |+⟩, |−⟩ with equal odds. Bound what Bob can learn."
          steps={[
            { do: 'The choice is 2 bits: four equally likely options.', why: 'H = log₂ 4.' },
            { do: 'ρ̄ = ¼(|0⟩⟨0| + |1⟩⟨1| + |+⟩⟨+| + |−⟩⟨−|) = I/2.', why: 'Each pair averages to I/2.' },
            { do: 'All four states are pure, so χ = S(I/2) = 1 bit.', why: 'χ = S(ρ̄) for pure states.' },
          ]}
          answer={<p>Bob can learn at most 1 of the 2 bits. A Z measurement learns 0.5 bits: it settles the choice when Alice used |0⟩ or |1⟩, and gives a fair coin when she used |+⟩ or |−⟩. Quantum key distribution builds on this gap.</p>}
        />

        <SelfCheck
          question="The trine is three pure states 120° apart on a great circle of the Bloch sphere. Its χ is 1 bit. The best measurement learns log₂ 3 − 1 ≈ 0.585 bits. Does that contradict the bound?"
          answer="No. The bound says I(X:Y) ≤ χ = 1, and 0.585 is below it. The trine is a case where the ceiling is not reached by any measurement, as for |0⟩ or |+⟩."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-claims') && (
      <Part
        id="part-claims"
        index={8}
        eyebrow="The chapter on one page"
        title="Every claim, and what it rests on"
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
            von Neumann entropy is the Shannon entropy of the eigenvalues. It
            measures mixedness, entanglement of pure pairs, and the most
            information a system can carry: one bit per qubit.
          </Takeaway>

          <SelfCheck
            question="In one sentence: why can the conditional entropy of a pair of qubits be negative?"
            answer="Because an entangled pair can be pure, with zero entropy, while each of its halves is mixed, so subtracting the entropy of one half leaves a negative number."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below splits pairs and measures their entropies, adds noise to a Bell pair, and sends bits through qubits. The next lesson, <LessonLink id="entanglement_measures" />, measures the entanglement of mixed pairs, where the entropy of a half no longer works.</>}
        settled={[
          'Compute Shannon and von Neumann entropy.',
          'Explain why a mixture holds less than its recipe.',
          'Find Schmidt coefficients and entanglement entropy.',
          'Compute a conditional entropy and read its sign.',
          'Compute the Holevo quantity and follow the proof of the bound.',
          'State Klein’s inequality and read mutual information as a relative entropy.',
        ]}
        deferred={[
          {
            k: 'Strong subadditivity',
            v: 'S(ABC) + S(B) ≤ S(AB) + S(BC) is the one inequality cited here and not proved. Its proof is a well known hard result of matrix analysis.',
          },
          {
            k: 'Channel capacities',
            v: <>How many bits a noisy channel carries per use, and how many qubits, are both entropy questions. The quantum capacity needs coding over many uses at once. <LessonLink id="quantum_channel_capacity" /> answers both.</>,
          },
          {
            k: 'Mixed-state entanglement',
            v: <>For mixed pairs the entropy of a half no longer measures entanglement. <LessonLink id="entanglement_measures" /> teaches the measures that do, including the entanglement of formation and the partial transpose test from the channels lesson.</>,
          },
          {
            k: 'Further reading',
            v: 'Nielsen and Chuang, Quantum Computation and Quantum Information, Sections 11.1 to 11.4 (Shannon and von Neumann entropy, relative entropy, subadditivity and strong subadditivity) and 12.1 (the Holevo bound). Manenti and Motta, Quantum Information Science, on entropy. Wilde, Quantum Information Theory, on quantum entropy and its inequalities.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

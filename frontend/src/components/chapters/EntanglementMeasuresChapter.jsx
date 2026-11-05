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
import EmTwoStates from './figures/EmTwoStates.jsx'
import EmLocc from './figures/EmLocc.jsx'
import EmPure from './figures/EmPure.jsx'
import EmPartialTranspose from './figures/EmPartialTranspose.jsx'
import EmConcurrence from './figures/EmConcurrence.jsx'
import EmWerner from './figures/EmWerner.jsx'
import EmDistill from './figures/EmDistill.jsx'
import './chapters.css'

/**
 * Measuring Entanglement, QTM 04 Classical and Quantum Information Theory
 * (AICTE syllabus line: "Entanglement and its measures").
 *
 * Follows Nielsen and Chuang, Section 12.5 (entanglement), the review by
 * Horodecki, Horodecki, Horodecki and Horodecki, Rev. Mod. Phys. 81, 865
 * (2009), Wootters, PRL 80, 2245 (1998), and Vidal and Werner, PRA 65,
 * 032314 (2002). The entanglement entropy and the Schmidt form are taught in
 * quantum_entropy, the partial transpose as a map in quantum_channels, and
 * the Werner pair's CHSH value in bell_inequalities; this chapter turns them
 * into measures.
 *
 * Eight parts on four pages:
 *
 *  - 01 separable and entangled mixed states; one half cannot tell.
 *  - 02 LOCC and monotones; the filter that wins sometimes and loses on
 *       average.
 *  - 03 pure pairs: the entanglement entropy, ebits, concentration.
 *  - 04 the partial transpose test, negativity, log-negativity.
 *  - 05 the concurrence and the entanglement of formation.
 *  - 06 the Werner pair: three thresholds and a fidelity witness.
 *  - 07 distillation, distillable entanglement and entanglement cost.
 *  - 08 the chapter on one page.
 *
 * Every number comes from lib/info/entanglementMeasures.js; the chapter test
 * pins the worked examples against it.
 */

const FIGURES = ['twostates', 'locc', 'pure', 'pt', 'concurrence', 'werner', 'distill']

const RECORD = [
  { k: 'Assumes', v: <>ρ and the partial trace from <LessonLink id="density_matrices" />, the CHSH value of a noisy pair from <LessonLink id="bell_inequalities" />, the entanglement entropy and the Schmidt form from <LessonLink id="quantum_entropy" />, and Kraus noise and the transpose from <LessonLink id="quantum_channels" />.</> },
  { k: 'Figures', v: '7, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'A state is separable when it is a mixture of product states. Otherwise it is entangled. For mixed states, one half alone cannot tell which.', rests: 'Φ+, the classical coins and I/4 all have ρA = I/2 and S(A) = 1 (Fig. 1).' },
  { claim: 'An entanglement measure is zero on separable states and never increases, on average, under local operations and classical communication (LOCC).', rests: 'At θ = 60° a Z measurement takes C from 0.866 to 0; a filter that sometimes makes Φ+ leaves 0.5 ebits on average, below 0.811 (Fig. 2).' },
  { claim: 'For a pure pair the entanglement entropy S(ρA) is the measure: n copies convert to and from about nE Bell pairs.', rests: 'θ = 60° gives E = 0.811, so 1,000 copies give about 811 Bell pairs (Fig. 3).' },
  { claim: 'A separable state stays a state when one half is transposed. A negative eigenvalue proves entanglement, and for two qubits the test is exact. The negativity N is the size of that negative part.', rests: 'Werner v = 0.5 has partial transpose eigenvalues 0.375 three times and −0.125, so N = 0.125 and EN = 0.322 (Fig. 4).' },
  { claim: 'Wootters gave the concurrence C and the entanglement of formation EF = h((1 + √(1 − C²))/2) of any two-qubit state in closed form.', rests: 'Damping of 0.36 on half of Φ+ leaves C = 0.8 and EF = 0.722 ebits (Fig. 5).' },
  { claim: 'The Werner pair is entangled for v > 1/3 but violates CHSH only for v > 1/√2. A fidelity F > ½ to a Bell state certifies entanglement.', rests: 'At v = 0.6: F = 0.7, C = 0.4, S = 1.697 (Fig. 6).' },
  { claim: 'Distillation turns many noisy pairs into fewer better ones by LOCC. It works whenever F > ½ for Werner pairs, at a cost in pairs.', rests: 'One BBPSSW round takes F = 0.75 to 0.788, keeping 0.361 pairs per pair (Fig. 7).' },
]

export default function EntanglementMeasuresChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('entanglement_measures', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="entanglement_measures"
        title="Measuring Entanglement"
        lede="Entanglement is a resource. Teleportation, superdense coding and entanglement-based key distribution each use it up. A resource needs a unit and a way to count it. This lesson says when a noisy pair is entangled at all, and then how much entanglement it holds."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Say what makes a mixed state separable, and why that is hard to test.</li>
            <li>State what an entanglement measure must satisfy under LOCC.</li>
            <li>Count the ebits in a pure pair.</li>
            <li>Run the partial transpose test and compute the negativity.</li>
            <li>Compute the concurrence and the entanglement of formation of two qubits.</li>
            <li>Place a Werner pair against the entanglement, witness and CHSH thresholds.</li>
            <li>Run one round of entanglement distillation.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-separable') && (
      <Part
        id="part-separable"
        index={1}
        eyebrow="Separable and entangled"
        title="A mixture of products, or not"
        lede="When is a mixed, noisy pair entangled at all? For a pure pair it means not a product, but a mixed state needs one more word: mixture."
      >
        <Split>
        <Prose>
          <p>
            A pure pair is entangled when it cannot be written as a product
            |a⟩|b⟩. Noise makes pairs mixed, and a mixed state needs a wider
            definition.
          </p>
          <p>
            A two-qubit state ρ is separable when it is a mixture of product
            states:
          </p>
          <MathText value="\rho \;=\; \sum_k p_k\, \rho_A^{(k)} \otimes \rho_B^{(k)}, \qquad p_k \ge 0,\ \sum_k p_k = 1" display />
          <p>
            Alice and Bob can make any separable state with no quantum
            contact. They share a random number k, drawn with probability
            p<sub>k</sub>. Each then prepares their own state for that k. A
            state that is not separable is entangled.
          </p>
          <p>
            A separable state can still be correlated. The classical coins,
            |00⟩ or |11⟩ by a fair coin, always give equal Z results. It is
            separable: the two terms are products.
          </p>
          <p>
            The test is hard because a mixed state has infinitely many
            decompositions. A state is separable if any one of them uses only
            products, so failing to find one proves nothing. For large
            systems, deciding separability is NP-hard (Gurvits, 2003).
          </p>
          <p>
            One half alone does not help. In Fig. 1, before you look, guess
            which of the three pairs is entangled. Then pick each and read
            qubit A on the right: all three show I/2, so the half cannot tell,
            yet only Φ+ is entangled.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="twostates"
          label="Three pairs with the same half"
          caption="Pick a state. Left: the whole pair, ρ. Right: qubit A alone, the partial trace of ρ over B. Φ+, the classical coins and I/4 give the same I/2 and the same 1 bit of entropy on A. Only Φ+ is entangled, so the verdict needs the whole ρ."
        >
          <EmTwoStates />
        </Figure>

          <Takeaway>
            Separable means a mixture of product states. Correlation alone
            does not mean entanglement, and one half alone cannot show it.
          </Takeaway>
        </Rail>
        </Split>

        <Worked
          title="Is it a mixture of products?"
          question="Show that the classical coins ½|00⟩⟨00| + ½|11⟩⟨11| and the fully mixed pair I/4 are separable, and that Φ+ is not."
          steps={[
            { do: 'Coins: |00⟩⟨00| = |0⟩⟨0| ⊗ |0⟩⟨0|, and the same for |11⟩. Two product terms with weights ½.', why: 'The definition, read off directly.' },
            { do: 'I/4 = ¼(|00⟩⟨00| + |01⟩⟨01| + |10⟩⟨10| + |11⟩⟨11|): four products, each with weight ¼.', why: 'The identity is diagonal in the product basis.' },
            { do: 'Φ+ is pure. A pure state can only be a mixture of itself, so it would have to be a product. It is not.', why: 'A pure state has one decomposition.' },
          ]}
          answer={<p>The coins and I/4 are separable. Φ+ is entangled. All three have the same reduced state I/2.</p>}
        />

        <SelfCheck
          question="Alice and Bob each hold a qubit. They flip one shared coin: heads, both prepare |+⟩; tails, both prepare |−⟩. Is their pair entangled?"
          answer="No. The state is ½|++⟩⟨++| + ½|−−⟩⟨−−|, a mixture of products. A shared coin makes correlation, never entanglement."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-locc') && (
      <Part
        id="part-locc"
        index={2}
        eyebrow="LOCC"
        title="What local operations cannot create"
        lede="What must any honest measure of entanglement never do? Grow when the two sides act only on their own halves."
      >
        <Split>
        <Prose>
          <p>
            LOCC stands for local operations and classical communication.
            Alice and Bob may each do anything to their own qubits: gates,
            noise, measurements. They may also send each other ordinary
            messages, such as measurement results. They may not send qubits.
          </p>
          <p>
            LOCC can make every separable state, by the shared-coin recipe of
            part 01. It cannot make an entangled state from a separable one.
            So entanglement is exactly what LOCC cannot create, and that
            fixes the rules for a measure E:
          </p>
          <ul>
            <li>E(ρ) = 0 for every separable ρ.</li>
            <li>E does not increase under LOCC, on average over the outcomes. A function with this property is called an entanglement monotone.</li>
            <li>In particular, a local unitary U<sub>A</sub> ⊗ U<sub>B</sub> leaves E unchanged, because it can be undone by another local unitary.</li>
          </ul>
          <p>
            &quot;On average&quot; matters. A local measurement can turn a
            weakly entangled pair into Φ+ on some runs, if it leaves a product
            state on the others. The worked example below does this. The
            average over both outcomes still falls.
          </p>
          <p>
            Fig. 2 applies four local operations to qubit A of the pair
            cos(θ/2)|00⟩ + sin(θ/2)|11⟩ and reads two measures, the
            concurrence C and the negativity N, which parts 04 and 05 define.
            Set θ = 60° and, before you act, guess whether any operation can
            raise C above where it starts. Then apply each: a Hadamard holds C
            at 0.866, depolarizing lowers it, a Z measurement takes it to 0.
            Neither measure ever rises.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="locc"
          label="Local operations on one half"
          caption="Set θ and pick an operation on qubit A. The table gives two measures and the fidelity to Φ+ before and after. At θ = 60°: a Hadamard leaves C at 0.866; depolarizing with p = 0.5 lowers it to 0.217; a Z measurement takes it to 0. The Hadamard drops the fidelity from 0.933 to 0.033, so fidelity is not a measure."
        >
          <EmLocc />
        </Figure>

          <Takeaway>
            An entanglement measure is zero on separable states, unchanged by
            local unitaries, and never increased by LOCC on average.
          </Takeaway>

          <Trap
            claim="The fidelity to Φ+ measures entanglement."
            truth="A local Hadamard on half of a pair cannot change its entanglement, yet at θ = 60° it moves the fidelity from 0.933 to 0.033. Fidelity to one Bell state depends on which local basis you use."
          />
        </Rail>
        </Split>

        <Worked
          title="A filter that sometimes wins"
          question="The pair is cos 30°|00⟩ + sin 30°|11⟩ (θ = 60°), with E = 0.811 ebits. Alice applies the filter M = diag(tan 30°, 1) and measures whether it passed. What does she get, and is E raised on average?"
          steps={[
            { do: 'Pass: M takes cos 30°|00⟩ + sin 30°|11⟩ to sin 30°(|00⟩ + |11⟩), which normalises to Φ+.', why: 'tan 30° × cos 30° = sin 30°.' },
            { do: 'Probability of passing = 2 sin² 30° = 0.5.', why: 'The squared length of the unnormalised result.' },
            { do: 'Fail: the other outcome removes |11⟩ and leaves |00⟩, a product.', why: 'The complementary operator is zero on |1⟩.' },
            { do: 'Average after = 0.5 × 1 + 0.5 × 0 = 0.5 ebits.', why: 'Weight each outcome by its probability.' },
          ]}
          answer={<p>Half the time Alice gets a perfect Bell pair, which is more than she started with. On average she has 0.5 ebits, less than 0.811. LOCC can concentrate entanglement into some runs, but not create it.</p>}
        />

        <SelfCheck
          question="Alice measures her half of Φ+ in Z and tells Bob the result. How much entanglement do they share afterwards?"
          answer="None. After the measurement the pair is |00⟩ or |11⟩, a product in either case. Measuring one half in any basis breaks the entanglement."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-pure') && (
      <Part
        id="part-pure"
        index={3}
        eyebrow="Pure pairs"
        title="One number is enough: the entanglement entropy"
        lede="For a pure pair, how much entanglement is there in a single number? You already met the answer in the entropy lesson."
      >
        <Split>
        <Prose>
          <p>
            Recall from <LessonLink id="quantum_entropy" />: every pure pair
            has a Schmidt form √p<sub>0</sub>|u<sub>0</sub>v<sub>0</sub>⟩ +
            √p<sub>1</sub>|u<sub>1</sub>v<sub>1</sub>⟩. Both halves have the
            eigenvalues p<sub>0</sub> and p<sub>1</sub>. The entanglement
            entropy is their Shannon entropy:
          </p>
          <MathText value="E(\psi) \;=\; S(\rho_A) \;=\; -p_0 \log_2 p_0 - p_1 \log_2 p_1" display />
          <p>
            The unit is the ebit: one Bell pair holds 1 ebit. A product has 0.
          </p>
          <p>
            Why this formula and not another? Bennett, Bernstein, Popescu and
            Schumacher (1996) showed that n copies of ψ can be turned into
            about nE(ψ) Bell pairs by LOCC, with errors that vanish as n
            grows. This is called entanglement concentration. The reverse,
            dilution, makes n copies of ψ from about nE(ψ) Bell pairs. So
            E(ψ) is the exchange rate between ψ and Bell pairs, in both
            directions. Any measure that agrees with this rate for many copies
            must equal E on pure states.
          </p>
          <p>
            Other measures still exist for pure states. Each is a different
            function of the Schmidt probabilities. For the pair
            cos(θ/2)|00⟩ + sin(θ/2)|11⟩, the concurrence is C = sin θ and the
            negativity is N = ½ sin θ. They rise with E but at different
            rates. All of them put any two pure pairs in the same order.
          </p>
          <p>
            In Fig. 3, move the θ slider and predict the order of the four
            bars before you read them. At θ = 60° they come out C = 0.866,
            E = 0.811, EF = 0.811 and N = 0.433: different heights, same
            ranking of how entangled the pair is.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="pure"
          label="Four measures of one pure pair"
          caption="Move the θ slider. The pair is cos(θ/2)|00⟩ + sin(θ/2)|11⟩. Every bar is 0 at θ = 0, a product, and reaches its largest value at θ = 90°, Φ+: 1 for E, C and EF, ½ for N. The entanglement of formation (part 05) equals E on every pure state. At 60° the Schmidt probabilities are 0.75 and 0.25, and E = 0.811."
        >
          <EmPure />
        </Figure>

          <Takeaway>
            For a pure pair, E = S(ρA) in ebits. It is the rate at which
            copies convert to and from Bell pairs.
          </Takeaway>

          <RealWorld title="Ebits as currency">
            One teleported qubit spends 1 ebit; one superdense-coded message
            of two bits spends 1 ebit. Counting ebits is how a network budget
            for those protocols is written.
          </RealWorld>
        </Rail>
        </Split>

        <Worked
          title="Ebits in the pair at θ = 60°"
          question="The pair is cos 30°|00⟩ + sin 30°|11⟩. Find E, and the number of Bell pairs 1,000 copies can be concentrated into."
          steps={[
            { do: 'p0 = cos² 30° = 0.75 and p1 = sin² 30° = 0.25.', why: 'The squared Schmidt coefficients.' },
            { do: 'E = −0.75 log₂ 0.75 − 0.25 log₂ 0.25 = 0.311 + 0.5 = 0.811 ebits.', why: 'The entropy of the Schmidt probabilities.' },
            { do: '1,000 × 0.811 ≈ 811 Bell pairs.', why: 'Concentration runs at the rate E.' },
          ]}
          answer={<p>E = 0.811 ebits. A thousand copies give about 811 Bell pairs; the count becomes exact only as the number of copies grows.</p>}
        />

        <SelfCheck
          question="At θ = 30° the Schmidt probabilities are 0.933 and 0.067. What are E and C?"
          answer="E = h(0.933) = 0.355 ebits. C = sin 30° = 0.5. Both are smaller than at 60°, in the same order."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-ppt') && (
      <Part
        id="part-ppt"
        index={4}
        eyebrow="The partial transpose"
        title="A test that works on mixed states"
        lede="How do you test a mixed pair once the entropy of one half no longer works? Transpose one half instead."
      >
        <Split>
        <Prose>
          <p>
            For mixed states S(ρ<sub>A</sub>) is no longer a measure. The
            classical coins have S(ρ<sub>A</sub>) = 1, the same as Φ+, and
            they are separable. Mixing adds entropy that has nothing to do
            with entanglement.
          </p>
          <p>
            The partial transpose transposes only qubit B. In entries, it
            swaps ⟨a b|ρ|c d⟩ with ⟨a d|ρ|c b⟩. Write it ρ<sup>TB</sup>. The
            test (Peres, 1996) follows in three lines:
          </p>
          <ul>
            <li>The transpose of a one-qubit state is a state. Its eigenvalues are unchanged.</li>
            <li>So each term ρ<sub>A</sub> ⊗ ρ<sub>B</sub><sup>T</sup> of a separable state is a state, and so is their mixture.</li>
            <li>A separable state therefore has a partial transpose with no negative eigenvalue. A negative eigenvalue proves entanglement.</li>
          </ul>
          <p>
            The <LessonLink id="quantum_channels" /> lesson used the same
            calculation to show the transpose is not a channel: on Φ+ it gives
            the eigenvalue −½.
          </p>
          <p>
            For two qubits, and for a qubit with a three-level system, the
            converse also holds (Horodecki, Horodecki and Horodecki, 1996): no
            negative eigenvalue means separable. For larger systems there are
            entangled states that pass the test. Part 07 returns to them.
          </p>
          <p>
            The size of the negative part becomes a measure. The negativity is
          </p>
          <MathText value="N(\rho) \;=\; \sum_{\lambda_i < 0} |\lambda_i|, \qquad E_N \;=\; \log_2(1 + 2N)" display />
          <p>
            where λ<sub>i</sub> are the eigenvalues of ρ<sup>TB</sup>. E<sub>N</sub>{' '}
            is the log-negativity, 1 for Φ+. Vidal and Werner (2002) showed
            that N is an entanglement monotone. It is easy to compute for any
            size, which is why experiments report it.
          </p>
          <p>
            In Fig. 4, pick a state and predict whether any bar turns red
            before you read it. Φ+ drops one eigenvalue to −0.5, and a Werner
            pair at v = 0.5 shows −0.125 beside 0.375 three times, so N = 0.125.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="pt"
          label="The partial transpose test"
          caption="Pick a state. Left: ρ. Right: ρ with qubit B transposed. The bars are the four eigenvalues of the right-hand matrix; a red bar is negative and proves entanglement. Φ+ gives −0.5 once. The coins and the product give nothing negative. A Werner pair goes negative for v above 1/3: at v = 0.5 the bars are −0.125 and 0.375 three times."
        >
          <EmPartialTranspose />
        </Figure>

          <Takeaway>
            Transpose one half. A negative eigenvalue proves entanglement, and
            for two qubits its absence proves separability. N is the size of
            the negative part.
          </Takeaway>

          <Trap
            claim="A mixed pair with S(ρA) = 1 is maximally entangled."
            truth="The classical coins have S(ρA) = 1 and are separable. For mixed states the entropy of a half counts mixing as well as entanglement."
          />
        </Rail>
        </Split>

        <Worked
          title="The Werner pair at v = 0.5"
          question="The pair is 0.5|Φ+⟩⟨Φ+| + 0.5 I/4. Its partial transpose has eigenvalues (1 + v)/4 three times and (1 − 3v)/4 once. Is it entangled, and what are N and EN?"
          steps={[
            { do: '(1 + 0.5)/4 = 0.375, three times. (1 − 1.5)/4 = −0.125.', why: 'The eigenvalues at v = 0.5.' },
            { do: 'One eigenvalue is negative, so the pair is entangled.', why: 'The partial transpose test.' },
            { do: 'N = 0.125. EN = log₂(1 + 0.25) = 0.322.', why: 'The definitions.' },
          ]}
          answer={<p>Entangled, with N = 0.125 and EN = 0.322. The negative eigenvalue appears for every v above 1/3.</p>}
        />

        <SelfCheck
          question="The classical coins have partial transpose eigenvalues 0, 0, 0.5 and 0.5. What does the test say, and what is N?"
          answer="No eigenvalue is negative, so for two qubits the state is separable, and N = 0. This agrees with part 01, where it was written as a mixture of products."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-concurrence') && (
      <Part
        id="part-concurrence"
        index={5}
        eyebrow="Concurrence"
        title="The entanglement of formation, in closed form"
        lede="How much entanglement does a mixed two-qubit state hold, as one number? It is a minimum over all its recipes, which Wootters solved exactly for two qubits."
      >
        <Split>
        <Prose>
          <p>
            A mixed state can be prepared from many ensembles of pure states.
            The entanglement of formation E<sub>F</sub> takes the cheapest:
          </p>
          <MathText value="E_F(\rho) \;=\; \min_{\{p_k, \psi_k\}} \sum_k p_k\, E(\psi_k), \qquad \rho = \sum_k p_k |\psi_k\rangle\langle\psi_k|" display />
          <p>
            It is the average number of ebits needed to make one copy of ρ, if
            each copy is made from one pure state of the ensemble. It is 0
            exactly on separable states, and equal to E on pure states.
          </p>
          <p>
            A minimum over all ensembles is hard to compute in general.
            Wootters (1998) solved it for two qubits. Define the spin-flipped
            state ρ̃ = (Y ⊗ Y)ρ*(Y ⊗ Y), where ρ* is the complex conjugate of
            ρ and Y is the Pauli matrix. Let λ<sub>1</sub> ≥ λ<sub>2</sub> ≥
            λ<sub>3</sub> ≥ λ<sub>4</sub> be the square roots of the
            eigenvalues of √ρ ρ̃ √ρ. Then
          </p>
          <MathText value="C(\rho) = \max(0,\ \lambda_1 - \lambda_2 - \lambda_3 - \lambda_4), \qquad E_F = h\!\left(\frac{1 + \sqrt{1 - C^2}}{2}\right)" display />
          <p>
            C is the concurrence, between 0 and 1, and h is the binary entropy.
            E<sub>F</sub> is an increasing function of C, so for two qubits the
            two always agree on which state is more entangled.
          </p>
          <p>
            Fig. 5 damps qubit A of Φ+ by amplitude damping of strength p,
            the T1 process of <LessonLink id="quantum_channels" />. The
            concurrence is √(1 − p): entanglement survives any damping short
            of p = 1. Move the p slider and predict where the dot lands on the
            curve: at p = 0.36 it sits at C = 0.8 and EF = 0.722, below the
            dashed diagonal.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="concurrence"
          label="Entanglement of formation against concurrence"
          caption="The curve is EF against C: it starts at 0, ends at 1, and stays below the dashed diagonal. The dot is Φ+ with qubit A damped by p. Move the p slider: at 0.36 the dot is at C = 0.8 and EF = 0.722 ebits. The largest CHSH value is also given: at p = 0.5 it is exactly 2, the local limit, although C is still 0.707."
        >
          <EmConcurrence />
        </Figure>

          <Takeaway>
            For two qubits, C = max(0, λ1 − λ2 − λ3 − λ4) and
            EF = h((1 + √(1 − C²))/2). Both are 0 exactly on separable states.
          </Takeaway>

          <Trap
            claim="Entanglement of formation is what it costs to make many copies."
            truth="EF prices one copy at a time. Making many copies together can be cheaper; the true asymptotic cost is the entanglement cost of part 07, which is at most EF."
          />
        </Rail>
        </Split>

        <Worked
          title="Φ+ after damping of 0.36"
          question="Qubit A of Φ+ is damped with p = 0.36. Find C and EF."
          steps={[
            { do: 'C = √(1 − 0.36) = √0.64 = 0.8.', why: 'The concurrence of a damped half, from Wootters’ formula.' },
            { do: '√(1 − C²) = √0.36 = 0.6, so (1 + 0.6)/2 = 0.8.', why: 'The argument of h.' },
            { do: 'EF = h(0.8) = −0.8 log₂ 0.8 − 0.2 log₂ 0.2 = 0.722 ebits.', why: 'The binary entropy.' },
          ]}
          answer={<p>C = 0.8 and EF = 0.722 ebits. The pair has lost 0.278 ebits, a little over a quarter, while 36% of qubit A&apos;s excitation leaked away.</p>}
        />

        <SelfCheck
          question="The damping is raised to p = 0.75. What are C and EF?"
          answer="C = √0.25 = 0.5. √(1 − 0.25) = 0.866, so EF = h(0.933) = 0.355 ebits."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-werner') && (
      <Part
        id="part-werner"
        index={6}
        eyebrow="The Werner pair"
        title="Entangled, certified, nonlocal: three different lines"
        lede="Does an entangled pair always violate a Bell inequality? One family of noisy pairs shows entanglement, its certificate and nonlocality starting at three different noise levels."
      >
        <Split>
        <Prose>
          <p>
            The Werner pair of visibility v is the noisy Bell pair met in{' '}
            <LessonLink id="bell_inequalities" />:
          </p>
          <MathText value="\rho_W \;=\; v\,|\Phi^+\rangle\langle\Phi^+| \;+\; (1 - v)\,\tfrac{I}{4}" display />
          <p>
            Werner wrote it around the singlet Ψ− in 1989. A local unitary
            turns one form into the other, so every measure is the same. Its
            measures have closed forms:
          </p>
          <MathText value="N = \max\!\left(0, \tfrac{3v - 1}{4}\right), \quad C = \max\!\left(0, \tfrac{3v - 1}{2}\right), \quad F = \tfrac{1 + 3v}{4}, \quad S_{\max} = 2\sqrt 2\, v" display />
          <p>
            Here F = ⟨Φ+|ρ|Φ+⟩ is the fidelity to Φ+ and S<sub>max</sub> is the
            largest CHSH value any measurements reach (Horodecki, Horodecki
            and Horodecki, 1995).
          </p>
          <p>
            An entanglement witness is an observable whose expectation value
            is at least 0 on every separable state. A negative reading proves
            entanglement without knowing ρ. For a Bell pair the usual witness
            is W = ½I − |Φ+⟩⟨Φ+|, with ⟨W⟩ = ½ − F. Every separable state has
            F ≤ ½, so a measured fidelity above ½ certifies entanglement.
          </p>
          <p>
            For the Werner pair the lines fall like this:
          </p>
          <ul>
            <li>v &gt; 1/3: entangled. The negativity, the concurrence and the witness all turn on here.</li>
            <li>v ≤ 1/2: Werner&apos;s local model reproduces every projective measurement, so no Bell test of that kind can see the entanglement.</li>
            <li>v &gt; 1/√2 ≈ 0.707: the CHSH inequality is violated.</li>
          </ul>
          <p>
            Between 1/3 and 1/√2 the pair is entangled and useful, and still
            fails every CHSH test. Entanglement is not the same as Bell
            nonlocality.
          </p>
          <p>
            Move the v slider and predict where the dashed CHSH curve crosses
            the local limit. The solid concurrence leaves zero at v = 1/3, and
            at v = 0.6 it reads C = 0.4 while S = 1.697 stays below 2.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="werner"
          label="The Werner pair and its thresholds"
          caption="Move the v slider. Solid: the concurrence, zero up to v = 1/3, then a straight line to 1. Dashed: S/2√2, which crosses the thin horizontal line, the local limit, at v = 1/√2. The marks are at 1/3, 1/2 and 1/√2. At v = 0.6 the pair is entangled with C = 0.4 and F = 0.7, and S = 1.697 is below 2."
        >
          <EmWerner />
        </Figure>

          <Takeaway>
            Werner pair: entangled for v &gt; 1/3, CHSH violation only for
            v &gt; 1/√2. F &gt; ½ to a Bell state certifies entanglement.
          </Takeaway>

          <RealWorld title="How experiments certify entanglement">
            Labs rarely reconstruct ρ to compute C. They measure the fidelity
            to the target Bell or GHZ state with a few settings and report
            F &gt; ½ as the certificate, exactly the witness above.
          </RealWorld>
        </Rail>
        </Split>

        <Worked
          title="A source with v = 0.6"
          question="A source makes Werner pairs with v = 0.6. Find F, the witness value, N, C, EF and the largest CHSH value."
          steps={[
            { do: 'F = (1 + 1.8)/4 = 0.7, so ⟨W⟩ = 0.5 − 0.7 = −0.2.', why: 'Negative: the witness certifies entanglement.' },
            { do: 'N = (1.8 − 1)/4 = 0.2 and C = (1.8 − 1)/2 = 0.4.', why: 'The closed forms.' },
            { do: 'EF = h((1 + √(1 − 0.16))/2) = h(0.958) = 0.250 ebits.', why: 'Wootters’ formula from part 05.' },
            { do: 'Smax = 2√2 × 0.6 = 1.697.', why: 'Below 2: no CHSH violation.' },
          ]}
          answer={<p>The pair is entangled, about a quarter of an ebit by EF, and a fidelity measurement proves it. A CHSH test would see nothing.</p>}
        />

        <SelfCheck
          question="A source has v = 0.3. Is the pair entangled? Would a fidelity measurement show anything?"
          answer="No. v = 0.3 is below 1/3, so the partial transpose has no negative eigenvalue and the pair is separable. F = (1 + 0.9)/4 = 0.475, below ½, so the witness reads +0.025."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-distill') && (
      <Part
        id="part-distill"
        index={7}
        eyebrow="Distillation"
        title="Many noisy pairs into fewer good ones"
        lede="If LOCC cannot create entanglement, how can noisy pairs be cleaned up? By spending pairs to concentrate the entanglement already there."
      >
        <Split>
        <Prose>
          <p>
            Teleportation with a Werner pair of fidelity 0.75 would be poor.
            Distillation uses LOCC on many noisy pairs to keep fewer pairs of
            higher fidelity. It cannot raise the average entanglement, by
            part 02. It concentrates it.
          </p>
          <p>
            The first protocol is BBPSSW (Bennett, Brassard, Popescu,
            Schumacher, Smolin and Wootters, 1996). Take two Werner pairs of
            fidelity F:
          </p>
          <ul>
            <li>Alice applies a CNOT from her half of pair 1 to her half of pair 2. Bob does the same with his halves.</li>
            <li>Both measure their half of pair 2 in Z and phone each other the results.</li>
            <li>If the results agree, they keep pair 1. If not, they discard it.</li>
          </ul>
          <p>
            After twirling the kept pair back to Werner form, one round gives
          </p>
          <MathText value="F' = \frac{F^2 + \left(\frac{1 - F}{3}\right)^2}{F^2 + \frac{2F(1 - F)}{3} + 5\left(\frac{1 - F}{3}\right)^2}" display />
          <p>
            The denominator is the probability that the results agree. F′ is
            larger than F whenever F &gt; ½, which for Werner pairs is the same
            as entangled. Repeating the round climbs towards 1, but each round
            spends at least two pairs for one.
          </p>
          <p>
            Two asymptotic measures come from this. The distillable
            entanglement E<sub>D</sub> is the best rate of Bell pairs out per
            copy in. The entanglement cost E<sub>C</sub> is the best rate of
            Bell pairs in per copy out. Always E<sub>D</sub> ≤ E<sub>C</sub> ≤
            E<sub>F</sub>. For pure states all three equal E.
          </p>
          <p>
            For mixed states they can be very different. In systems larger
            than a qubit and a three-level system, some entangled states pass
            the partial transpose test. No LOCC protocol distils anything from
            them, so E<sub>D</sub> = 0, although making them costs
            entanglement. This is bound entanglement (Horodecki, Horodecki and
            Horodecki, 1998).
          </p>
          <p>
            In Fig. 7, set F and predict how fast the fidelity climbs. From
            F = 0.75 one round reaches 0.788 and keeps 0.361 pairs per pair,
            and five rounds reach 0.923.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="distill"
          label="Five rounds of distillation"
          caption="Set the starting fidelity F. Dots: the fidelity after each round. Bars: pairs kept per starting pair. From F = 0.75, one round gives 0.788 and keeps 0.361 pairs per pair; five rounds reach 0.923 and keep about 1 pair in 100. At F = 0.5 the dots stay flat: there is nothing to distil."
        >
          <EmDistill />
        </Figure>

          <Takeaway>
            Distillation trades pairs for fidelity by LOCC. For Werner pairs
            it works exactly when F &gt; ½. ED ≤ EC ≤ EF, with equality for
            pure states.
          </Takeaway>

          <RealWorld title="Why repeaters distil">
            A long fibre link delivers noisy pairs. The repeaters of{' '}
            <LessonLink id="quantum_repeaters" /> swap short links into long
            ones and distil along the way, because fidelity falls at each swap.
          </RealWorld>
        </Rail>
        </Split>

        <Worked
          title="One round from F = 0.75"
          question="Two Werner pairs have F = 0.75. Find the success probability, the new fidelity, and how many pairs survive per starting pair."
          steps={[
            { do: '(1 − F)/3 = 0.0833.', why: 'The weight of each of the three wrong Bell states.' },
            { do: 'Success = 0.5625 + 0.125 + 5 × 0.00694 = 0.722.', why: 'The denominator.' },
            { do: 'F′ = (0.5625 + 0.00694)/0.722 = 0.788.', why: 'The recurrence.' },
            { do: 'Kept per pair = 0.722/2 = 0.361.', why: 'Two pairs in, one out on success.' },
          ]}
          answer={<p>Fidelity rises from 0.75 to 0.788, and 361 of every 1,000 pairs survive as better pairs. Later protocols, such as DEJMPS (Deutsch and others, 1996) and hashing, climb faster for the same cost.</p>}
        />

        <SelfCheck
          question="Two Werner pairs with F = 0.5 go through one BBPSSW round. What is F′?"
          answer="(1 − F)/3 = 1/6. F′ = (0.25 + 1/36)/(0.25 + 1/6 + 5/36) = (10/36)/(20/36) = 0.5. Nothing improves: F = ½ is the separable edge, and LOCC cannot create entanglement."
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
        lede="Seven claims, each next to the result or figure that supports it."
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
            Separable is a mixture of products. A measure never grows under
            LOCC. Pure pairs: E = S(ρA). Two qubits: the partial transpose
            decides, N and C measure. Entanglement, its witness and a Bell
            violation start at different noise levels.
          </Takeaway>

          <SelfCheck
            question="A two-qubit state has partial transpose eigenvalues −0.2, 0.3, 0.4 and 0.5. Is it entangled, and what are N and EN?"
            answer="Yes: one eigenvalue is negative. N = 0.2 and EN = log₂(1.4) = 0.485."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below builds a two-qubit state from Bell pairs, Werner noise, a partially entangled pair or a noisy channel, and reads every measure of this lesson; a second bench runs distillation round by round. Next in the course is <LessonLink id="quantum_channel_capacity" />, which asks how much a noisy channel can carry, entanglement included.</>}
        settled={[
          'Say what separable means for a mixed state.',
          'State the LOCC rule every measure obeys.',
          'Count ebits in a pure pair.',
          'Run the partial transpose test and compute the negativity.',
          'Compute the concurrence and the entanglement of formation.',
          'Place a Werner pair against its three thresholds.',
          'Run one round of BBPSSW distillation.',
        ]}
        deferred={[
          {
            k: 'More than two parties',
            v: 'Three qubits can be entangled in inequivalent ways, such as GHZ and W states, and no single number captures them. The Horodecki review treats multipartite measures.',
          },
          {
            k: 'Entanglement in networks',
            v: <>The <LessonLink id="quantum_repeaters" /> lesson uses swapping and distillation to carry entanglement over long distances.</>,
          },
          {
            k: 'Further reading',
            v: 'M. A. Nielsen and I. L. Chuang, Quantum Computation and Quantum Information, Section 12.5 (entanglement). R. Horodecki, P. Horodecki, M. Horodecki and K. Horodecki, Quantum entanglement, Rev. Mod. Phys. 81, 865 (2009). W. K. Wootters, PRL 80, 2245 (1998). G. Vidal and R. F. Werner, PRA 65, 032314 (2002). C. H. Bennett and others, PRL 76, 722 (1996), for BBPSSW. R. Manenti and M. Motta, Quantum Information Science, the material on entanglement.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

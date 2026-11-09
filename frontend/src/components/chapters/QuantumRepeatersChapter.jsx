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
import RepSwapOutcomes from './figures/RepSwapOutcomes.jsx'
import RepConvolution from './figures/RepConvolution.jsx'
import RepCnotTable from './figures/RepCnotTable.jsx'
import RepBbpsswMap from './figures/RepBbpsswMap.jsx'
import RepProtocolRace from './figures/RepProtocolRace.jsx'
import RepWaiting from './figures/RepWaiting.jsx'
import RepNested from './figures/RepNested.jsx'
import RepGenerations from './figures/RepGenerations.jsx'
import './chapters.css'

/**
 * Entanglement Swapping and Purification, the fourth lesson of the Quantum
 * Cryptography and Communication course.
 *
 * The research lesson quantum_networking states the repeater's ingredients
 * without derivation: the Werner swap formula, the purification threshold at
 * 1/2, a cost table. This chapter derives each of them and then builds the
 * repeater out of them.
 *
 * Eight parts on four pages:
 *
 *  - 01 swapping from the Bell-basis identity; four outcomes, four corrections.
 *  - 02 noisy pairs: swapping convolves Bell-diagonal weights; Werner formula.
 *  - 03 BBPSSW from the bilateral CNOT table; the map, its success, 1/2.
 *  - 04 DEJMPS: rotate first, keep the weights; faster than BBPSSW.
 *  - 05 heralded links: geometric waiting, two links, the memory that waits.
 *  - 06 nested repeaters (BDCZ 1998): fidelity and cost, polynomial in L.
 *  - 07 three generations of repeater, qualitatively.
 *  - 08 the chapter on one page.
 *
 * Every number comes from lib/quantum/repeaterMath.js, whose closed forms are
 * checked against explicit density-matrix simulation in its test; the
 * chapter test pins the worked examples against it.
 */

const FIGURES = ['swap', 'convolve', 'cnot', 'bbpssw', 'race', 'waiting', 'nested', 'generations']

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="quantum_teleportation" />, <LessonLink id="density_matrices" /> and <LessonLink id="entanglement_based_qkd" />: Bell states, Pauli corrections, ρ and fidelity.</> },
  { k: 'Figures', v: '8: seven computed from a simulation of what they show, one comparing the three generations' },
  { k: 'Practice', v: 'Six worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'A Bell measurement on qubits 2 and 3 of two Φ+ pairs leaves qubits 1 and 4 in one of four Bell states, each with probability 1/4.', rests: <>The identity |Φ+⟩₁₂|Φ+⟩₃₄ = ½ Σ<sub>k</sub> |B<sub>k</sub>⟩₁₄|B<sub>k</sub>⟩₂₃. The correction on qubit 4 is I, X, Z, or X then Z (Fig. 1).</> },
  { claim: <>Swapping two Bell-diagonal pairs convolves their weights: r<sub>k</sub> = Σ p<sub>i</sub>q<sub>j</sub> over i ⊕ j = k.</>, rests: 'Each pair is Φ+ with a random Pauli on one end; the two Paulis pass through the swap and multiply (Fig. 2).' },
  { claim: 'For Werner pairs this is F = F1F2 + (1 − F1)(1 − F2)/3; the Werner parameter (4F − 1)/3 multiplies.', rests: 'Only i = j gives k = 0: one term F1F2 and three terms of size (1 − F1)(1 − F2)/9.' },
  { claim: 'A bilateral CNOT keeps a round when the two bit-flip labels agree and sends the target\'s phase flip back to the control.', rests: 'The sixteen-cell table, computed on the 16 by 16 density matrix (Fig. 3).' },
  { claim: 'BBPSSW: F\' = (F² + ((1 − F)/3)²)/N with N = F² + 2F(1 − F)/3 + 5((1 − F)/3)²; fixed point 1/2.', rests: 'Add up the kept cells for Werner inputs; twirl back to Werner (Fig. 4).' },
  { claim: 'DEJMPS rotates before the CNOTs and keeps the four weights, and from 0.8 reaches 0.99 in 4 rounds against BBPSSW\'s 10.', rests: 'The rotation exchanges the Φ− and Ψ− weights, so the phase error left by one round is caught by the next (Fig. 5).' },
  { claim: 'A heralded link takes 1/p attempts on average; two take (3 − 2p)/(p(2 − p)), and the first one waits in memory meanwhile.', rests: 'Geometric waiting times; the minimum of two is geometric with success p(2 − p) (Fig. 6).' },
  { claim: 'A nested repeater with a fixed amount of purification per level costs a power of the distance, not an exponential.', rests: <>Each level multiplies the pair count by a constant c; with 2ⁿ segments that grows as L<sup>log₂ c</sup> (Fig. 7). Without nodes, no protocol beats −log₂(1 − η) per channel use (Pirandola et al. 2017).</> },
]

export default function QuantumRepeatersChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('quantum_repeaters', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="quantum_repeaters"
        title="Entanglement Swapping and Purification"
        lede="Fibre loses photons exponentially with distance, so a long link is cut into short segments joined by swapping. Swapping costs fidelity and purification buys it back with spare pairs. This chapter derives both from the circuits, then builds a repeater out of them and prices it."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Derive entanglement swapping from the Bell-basis identity, with its four corrections.</li>
            <li>Compute the fidelity of a swapped pair, for Werner and for Bell-diagonal inputs.</li>
            <li>Derive one round of BBPSSW, its success probability and its threshold at 1/2.</li>
            <li>Run DEJMPS on Bell-diagonal weights and say why it converges faster.</li>
            <li>Compute how long two heralded links take, and what the wait costs a memory.</li>
            <li>Count the raw pairs a nested repeater spends, and name the three generations of repeater.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-swap-algebra') && (
      <Part
        id="part-swap-algebra"
        index={1}
        eyebrow="Entanglement swapping"
        title="One Bell measurement makes a longer pair"
        lede="How can two qubits that never met end up entangled? Qubits 1 and 2 share a Bell pair, and so do qubits 3 and 4. Measuring 2 and 3 together leaves 1 and 4 entangled."
      >
        <Split>
        <div>
        <Prose>
          <p>
            Number four qubits 1 to 4. Alice holds qubit 1, a middle node holds
            qubits 2 and 3, and Bob holds qubit 4. Pair (1, 2) is in
            Φ+ = (|00⟩ + |11⟩)/√2, and so is pair (3, 4). A Bell measurement
            on qubits 2 and 3 is a measurement whose four outcomes are the four
            Bell states Φ+, Ψ+, Φ− and Ψ−. It is the same measurement the
            sender makes in <LessonLink id="quantum_teleportation" />.
          </p>
          <p>
            Write the joint state out. Its four terms are |0000⟩, |0011⟩,
            |1100⟩ and |1111⟩, each with amplitude ½. Reorder each term so that
            qubits 1 and 4 come first and qubits 2 and 3 second: the terms
            become |00⟩|00⟩, |01⟩|01⟩, |10⟩|10⟩ and |11⟩|11⟩. So the state is
            ½ Σ |xy⟩₁₄|xy⟩₂₃, a sum of the same basis state on both sides.
            The same sum written in the Bell basis has the same form:
          </p>
          <MathText value="\begin{gathered} |\Phi^+\rangle_{12}|\Phi^+\rangle_{34} \;=\; \tfrac12\big(|\Phi^+\rangle_{14}|\Phi^+\rangle_{23} \\ +\; |\Psi^+\rangle_{14}|\Psi^+\rangle_{23} + |\Phi^-\rangle_{14}|\Phi^-\rangle_{23} \\ +\; |\Psi^-\rangle_{14}|\Psi^-\rangle_{23}\big) \end{gathered}" display />
          <p>
            Each outcome has amplitude ½, so probability ¼. Whatever the
            middle node finds on qubits 2 and 3, qubits 1 and 4 are left in the
            same Bell state. Each Bell state is Φ+ with one Pauli on qubit 4:
            Ψ+ has an X, Φ− a Z, and Ψ− an X and a Z. The middle node sends
            its two-bit outcome to Bob, and Bob undoes that Pauli: nothing, X,
            Z, or X then Z. After the correction, qubits 1 and 4 hold Φ+.
          </p>
          <p>
            Check it in Fig. 1. Press Before, then press each outcome in turn.
            Before you press Ψ−, decide which correction Bob needs. The figure
            prints Probability 0.25 for every outcome, Correction on 4: X then
            Z for Ψ−, and Fidelity after 1.000 each time. This is the step every
            repeater in the rest of the chapter repeats, once per node. The
            worked example below is the Ψ− case written out.
          </p>
        </Prose>

        <Worked
          title="The Ψ− outcome"
          question="The middle node reports Ψ−. Show that X then Z on qubit 4 returns Φ+."
          steps={[
            { do: 'Qubits 1 and 4 hold Ψ− = (|01⟩ − |10⟩)/√2.', why: 'The outcome on 2, 3 equals the state on 1, 4.' },
            { do: 'X on qubit 4 flips its bit: (|00⟩ − |11⟩)/√2 = Φ−.', why: 'X|1⟩ = |0⟩ and X|0⟩ = |1⟩.' },
            { do: 'Z on qubit 4 changes the sign of |1⟩: (|00⟩ + |11⟩)/√2 = Φ+.', why: 'Z|1⟩ = −|1⟩.' },
          ]}
          answer={<p>X then Z on qubit 4 turns Ψ− into Φ+. The outcome arrives with probability 0.25, like each of the others, and the module checks all four on the 16-amplitude state.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="swap"
            label="Four outcomes of the middle measurement"
            caption="Pick an outcome of the Bell measurement on qubits 2 and 3. Each has probability 0.25. The arc shows the Bell state left on qubits 1 and 4, which is always the same as the outcome, and the correction Bob applies to qubit 4. After the correction the fidelity with Φ+ is 1.000 for every outcome."
          >
            <RepSwapOutcomes />
          </Figure>
          <Takeaway>
            Swapping is teleportation of half a pair. Each of the four
            outcomes has probability ¼ and leaves 1 and 4 in that same Bell
            state; the correction on qubit 4 is I, X, Z, or X then Z.
          </Takeaway>
          <Trap
            claim="Swapping sends something faster than light, since 1 and 4 become entangled at once."
            truth="Until Bob hears the two-bit outcome, qubits 1 and 4 are an equal mixture of the four Bell states, and his qubit on its own is I/2, exactly as before the swap. Nothing he can measure has changed. The link is usable only after a classical message arrives."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="The middle node reports Ψ+. What does Bob apply, and what is the probability of that report?"
          answer="Ψ+ is Φ+ with an X on qubit 4, so Bob applies X. Every outcome has probability ¼, so 0.25."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-swap-noise') && (
      <Part
        id="part-swap-noise"
        index={2}
        eyebrow="Noisy pairs"
        title="Swapping noisy pairs adds their errors"
        lede="What happens to the noise when you swap two imperfect pairs? Real pairs are not exactly Φ+. When the noise is a random Pauli, swapping combines the two errors, and the Werner formula falls out."
      >
        <Split>
        <div>
        <Prose>
          <p>
            A Bell-diagonal state is a mixture of the four Bell states,
            ρ = Σ p<sub>k</sub> |B<sub>k</sub>⟩⟨B<sub>k</sub>|, with weights
            p<sub>k</sub> that add to 1. Its fidelity F = ⟨Φ+|ρ|Φ+⟩ is the
            weight p₀. A Werner state is the special case where
            the three wrong Bell states share the error equally:
            weights (F, (1 − F)/3, (1 − F)/3, (1 − F)/3). See{' '}
            <LessonLink id="density_matrices" /> for ρ and fidelity.
          </p>
          <p>
            Label the Bell states by two bits. The bit x is 1 when the two
            qubits disagree in Z (a bit flip); the bit z is 1 when there is a
            phase flip. Φ+ is (0, 0), Ψ+ is (1, 0), Φ− is (0, 1), Ψ− is (1, 1).
            In this chapter the index is k = x + 2z, so the order is Φ+, Ψ+,
            Φ−, Ψ−. Pair (1, 2) in B<sub>i</sub> is Φ+ with the Pauli
            P<sub>i</sub> on one end, and that Pauli can be moved onto qubit 1.
            Pair (3, 4) in B<sub>j</sub> is Φ+ with P<sub>j</sub> on qubit 4.
          </p>
          <p>
            Paulis on qubits 1 and 4 are not touched by the swap, which acts
            on 2 and 3. So after the swap and correction, qubits 1 and 4 hold
            Φ+ with both Paulis on them, which is the Bell state whose label is
            the bitwise XOR i ⊕ j. Averaging over the noise, with weights
            p<sub>i</sub> for pair (1, 2) and q<sub>j</sub> for pair (3, 4):
          </p>
          <MathText value="r_k \;=\; \sum_{i \oplus j = k} p_i\, q_j" display />
          <p>
            For Werner inputs only i = j gives k = 0. One term is
            F<sub>1</sub>F<sub>2</sub>, and the three others are each
            (1 − F<sub>1</sub>)(1 − F<sub>2</sub>)/9:
          </p>
          <MathText value="F \;=\; F_1F_2 + \tfrac13 (1 - F_1)(1 - F_2)" display />
          <p>
            This is the formula the next lesson, <LessonLink id="quantum_networking" />, builds on.
            A shorter way to use it: the Werner parameter w = (4F − 1)/3
            simply multiplies, w = w<sub>1</sub>w<sub>2</sub>.
          </p>
          <p>
            Fig. 2 opens on the worked example below: F1 = 0.90 and F2 = 0.80,
            and Convolution, the formula and 16 by 16 swap all read 0.7267.
            Before you drag both sliders to 0.90, predict the result: 0.81, or a
            little more? All three readouts give 0.8133, a little more, because
            two errors can cancel. Every level of a repeater pays this formula,
            and parts 03 and 04 are about buying the loss back.
          </p>
        </Prose>

        <Worked
          title="Swapping 0.90 with 0.80"
          question="Two Werner pairs of fidelity 0.90 and 0.80 are swapped. Find the fidelity of the result two ways."
          steps={[
            { do: 'F1F2 = 0.72; (1 − F1)(1 − F2)/3 = 0.1 × 0.2/3 = 0.0067.', why: 'The Werner formula.' },
            { do: 'F = 0.7267.', why: 'Add.' },
            { do: 'w1 = (3.6 − 1)/3 = 0.8667, w2 = (3.2 − 1)/3 = 0.7333, w = 0.6356, F = (3w + 1)/4 = 0.7267.', why: 'The Werner parameter multiplies.' },
          ]}
          answer={<p>The swapped pair has fidelity 0.7267, below both inputs. A chain of 8 links at 0.95 ends at 0.682 and a chain of 16 at 0.499, below one half.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="convolve"
            label="Swapping as a convolution"
            caption={<>Set the fidelities F1 and F2 of two Werner pairs. Each cell of the grid is one product p<sub>i</sub>q<sub>j</sub>, coloured by the Bell state i ⊕ j it feeds; the four diagonal cells feed Φ+. The bars are the output weights. The readout prints the Φ+ weight from the convolution, from the Werner formula, and from an explicit 16 by 16 density matrix swap. At 0.90 and 0.80 all three give 0.7267.</>}
          >
            <RepConvolution />
          </Figure>
          <Takeaway>
            Swapping two Bell-diagonal pairs convolves their weights over XOR.
            For Werner pairs F = F1F2 + (1 − F1)(1 − F2)/3, and (4F − 1)/3
            multiplies.
          </Takeaway>
          <Trap
            claim="A swap of two 0.9 pairs gives 0.9 × 0.9 = 0.81."
            truth="That forgets the three ways two errors cancel. Ψ+ with Ψ+ gives Φ+ again. The correct value is 0.81 + 0.01/3 = 0.8133."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Pair 1 is Φ+ with weight 0.9 and Φ− with weight 0.1. Pair 2 is the same. What is the fidelity after swapping?"
          answer="Only Φ+ with Φ+ and Φ− with Φ− give Φ+, since 2 ⊕ 2 = 0. So F = 0.81 + 0.01 = 0.82, a little better than the Werner value 0.8133 for the same input fidelity."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-bbpssw') && (
      <Part
        id="part-bbpssw"
        index={3}
        eyebrow="Purification"
        title="BBPSSW: two pairs in, one better pair out"
        lede="Can local gates and one classical message turn two noisy pairs into one cleaner pair? Bennett, Brassard, Popescu, Schumacher, Smolin and Wootters (1996) showed that they can, at the price of the second pair."
      >
        <Split>
        <Prose>
          <p>
            Alice and Bob share two pairs. Pair 1 is the source and pair 2 the
            target. Each of them applies a CNOT from their pair 1 qubit to their
            pair 2 qubit. This is called a bilateral CNOT. Then both measure
            their pair 2 qubit in Z and compare the two results by a classical
            message. If they agree, pair 1 is kept. If not, it is discarded.
          </p>
          <p>
            Fig. 3 runs this on every combination of two Bell states. Two
            rules come out. The round is kept exactly when the two pairs have
            the same bit-flip label x: a CNOT copies the bit flip of pair 1 onto
            pair 2, so the measured parity is x<sub>1</sub> ⊕ x<sub>2</sub>.{' '}
            And the phase label of pair 2 moves back to pair 1: the kept pair
            has labels (x<sub>1</sub>, z<sub>1</sub> ⊕ z<sub>2</sub>).
          </p>
          <p>
            So a bit flip on one pair only is caught, but a phase flip passes
            through unseen. Φ+ with Φ− is kept and comes out as Φ−.
          </p>
          <p>
            Fig. 3 opens on exactly that cell: pair 1 Φ+, pair 2 Φ−, and the
            readout says Results at the two ends: agree. Before you press Ψ+ for
            pair 2, predict whether the check will catch it. It reads disagree,
            and the round is thrown away. Then try Φ− against Φ−: agree, and
            pair 1 comes out as Φ+, two errors cancelling.
          </p>
        </Prose>

        <Figure
          id="cnot"
          label="The bilateral CNOT, cell by cell"
          caption="Pick the Bell state of pair 1 (the control) and pair 2 (the target). Each cell is the result of the circuit run on the 16 by 16 density matrix. Grey cells are rounds the classical check throws away: the two pairs have different bit-flip labels. In kept cells, read the state pair 1 is left in. Φ+ with Φ− is kept, and pair 1 comes out as Φ−."
        >
          <RepCnotTable />
        </Figure>
        </Split>

        <Split>
        <div>
        <Prose>
          <p>
            Now feed in two Werner pairs of fidelity F. Write e = (1 − F)/3 for
            each error weight. The success probability N adds the cells where
            the bit-flip labels agree: x = 0 has weight F + e (Φ+ or Φ−) and
            x = 1 has weight 2e (Ψ+ or Ψ−), so N = (F + e)² + (2e)². The new
            fidelity comes from the two kept cells that give Φ+, namely Φ+ with
            Φ+ and Φ− with Φ−:
          </p>
          <MathText value="\begin{gathered} N = F^2 + \tfrac23 F(1-F) + 5\Big(\tfrac{1-F}{3}\Big)^2 \\ F' = \frac{F^2 + \big(\tfrac{1-F}{3}\big)^2}{N} \end{gathered}" display />
          <p>
            The kept pair is not a Werner state, because its errors are not
            equal. BBPSSW then twirls it: Alice and Bob apply a matched pair of
            random rotations, chosen together from a fixed set, and forget
            which. Twirling keeps F and spreads the error evenly, so the next
            round sees a Werner state again. (The 1996 paper wrote everything
            for the singlet Ψ− rather than Φ+; that only relabels the states.)
          </p>
          <p>
            At F = ½, e = 1/6, N = 5/9 and F' = ½: a fixed point. Above ½ every
            round raises F; below it every round lowers it. That is the
            threshold <LessonLink id="quantum_networking" /> uses to decide which links are worth repairing.
          </p>
          <p>
            Fig. 4 opens at Start F0 = 0.70. Set it to 0.80 to run the worked
            example below: One round reads 0.838 and Success N 0.769. Before
            you drag F0 to 0.45, predict which way the staircase goes. One
            round reads 0.441 and After four 0.405: below ½ purification makes
            the pair worse, so a repeater has to keep every level above ½.
          </p>
        </Prose>

        <Worked
          title="One round at F = 0.8"
          question="Two Werner pairs of fidelity 0.8 go through one BBPSSW round. Find the success probability and the new fidelity."
          steps={[
            { do: 'e = 0.2/3 = 0.0667.', why: 'Each of the three error weights.' },
            { do: 'N = 0.64 + 0.1067 + 5 × 0.00444 = 0.7689.', why: 'F² + 2F(1 − F)/3 + 5e².' },
            { do: 'F\' = (0.64 + 0.00444)/0.7689 = 0.8382.', why: '(F² + e²)/N.' },
          ]}
          answer={<p>The round succeeds 76.9% of the time and gives 0.8382. Reaching 0.95 from 0.8 takes 5 rounds and about 76 raw pairs per pair kept.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="bbpssw"
            label="The BBPSSW map"
            caption="The curve is F' against F for one round; the dashed diagonal is F' = F. The staircase follows a start F0 through four rounds. Above the fixed point at 1/2 the staircase climbs towards 1. Set F0 below 1/2 and it walks down towards 1/4 instead."
          >
            <RepBbpsswMap />
          </Figure>
          <Takeaway>
            BBPSSW keeps a round when the bit-flip labels agree. For Werner
            pairs N = F² + 2F(1 − F)/3 + 5((1 − F)/3)² and
            F' = (F² + ((1 − F)/3)²)/N. The fixed point is ½.
          </Takeaway>
          <Trap
            claim="A failed round still leaves pair 1 usable at its old fidelity."
            truth="No. Disagreeing results mean the CNOTs have entangled pair 1 with an error that was just measured. The pair is discarded and both inputs are lost."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Why does purification have a threshold, when a swap does not?"
          answer="A swap never chooses which pairs to keep; it always lowers F. Purification keeps a pair whenever the parity check passes, and the check also passes for some error combinations, such as two bit flips or any phase flip. Above F = ½ the good pairs dominate what is kept, so F rises. Below ½ the errors dominate, so F falls. At ½ exactly the two balance: N = 5/9 and F' = ½."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-dejmps') && (
      <Part
        id="part-dejmps"
        index={4}
        eyebrow="A faster protocol"
        title="DEJMPS: rotate first, keep the weights"
        lede="BBPSSW throws away what it learned about the leftover error. Can a protocol that keeps it do better? Deutsch, Ekert, Jozsa, Macchiavello, Popescu and Sanpera (1996) dropped the twirl and added one rotation at each end, and their protocol catches phase errors on alternate rounds."
      >
        <Split>
        <div>
        <Prose>
          <p>
            BBPSSW leaves its kept pair with most of the error on Φ−, the phase
            flip the CNOT could not see, and then the twirl spreads that error
            evenly. DEJMPS keeps the four Bell weights as they are. Before the
            CNOTs, Alice applies Rx(π/2) to each of her qubits and Bob applies
            Rx(−π/2) to each of his. Rx(θ) is a rotation by θ about the x axis.
          </p>
          <p>
            Simulated on the density matrix, this rotation leaves the Φ+ and Ψ+
            weights in place and exchanges the Φ− and Ψ− weights. A phase flip
            becomes a bit flip that the next CNOT check can see. With weights
            (p₀, p₁, p₂, p₃) in the order Φ+, Ψ+, Φ−, Ψ− and two equal input
            pairs:
          </p>
          <MathText value="N = (p_0 + p_3)^2 + (p_1 + p_2)^2" display />
          <MathText value="\begin{gathered} p_0' = \frac{p_0^2 + p_3^2}{N},\;\; p_1' = \frac{p_1^2 + p_2^2}{N} \\ p_2' = \frac{2p_0p_3}{N},\;\; p_3' = \frac{2p_1p_2}{N} \end{gathered}" display />
          <p>
            The papers use other letters and orders for the Bell states; the
            map above is in this chapter's order and was checked against the
            simulation. For a Werner start the first round equals BBPSSW, since
            the rotation only exchanges two equal weights. From the second
            round on DEJMPS pulls ahead, because it targets the error the last
            round left behind.
          </p>
          <p>
            Fig. 5 opens at Start F0 = 0.80, the start of the worked example
            below. Before you read the two counts, guess how many rounds each
            protocol needs to reach 0.99. DEJMPS to 0.99 reads 4 rounds, 31.7
            pairs; BBPSSW to 0.99 reads 10 rounds, 2916.9 pairs. Raw pairs are
            what a repeater spends, so the faster protocol is also the cheaper
            one, by a factor of about ninety here.
          </p>
        </Prose>

        <Worked
          title="The second round from 0.8"
          question="After one round from Werner 0.8 the weights are (0.8382, 0.0116, 0.1387, 0.0116). Run one DEJMPS round."
          steps={[
            { do: 'N = (0.8382 + 0.0116)² + (0.0116 + 0.1387)² = 0.8497² + 0.1503² = 0.7446.', why: 'Φ+ grouped with Ψ−, Ψ+ with Φ−, after the rotation.' },
            { do: 'p₀\' = (0.8382² + 0.0116²)/0.7446 = 0.9436.', why: 'Both pairs Φ+, or both Ψ−.' },
            { do: 'BBPSSW from the same point twirls first and gives 0.8736.', why: 'Werner 0.8382 through the BBPSSW map.' },
          ]}
          answer={<p>DEJMPS reaches 0.9436 where BBPSSW reaches 0.8736. The Φ− weight 0.1387 was exactly the error BBPSSW threw back into the mix.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="race"
            label="Two protocols from one start"
            caption="Set the start fidelity F0 of Werner pairs. The grey line is BBPSSW, the accent line DEJMPS, both over ten rounds, and the dashed line is 0.99. From 0.80, DEJMPS reaches 0.99 in 4 rounds for about 32 raw pairs; BBPSSW needs 10 rounds and about 2917 pairs."
          >
            <RepProtocolRace />
          </Figure>
          <Takeaway>
            DEJMPS adds Rx(π/2) at Alice and Rx(−π/2) at Bob and keeps all four
            weights. From F = 0.8 it reaches 0.99 in 4 rounds; BBPSSW needs 10.
          </Takeaway>
          <Trap
            claim="DEJMPS has a lower threshold than BBPSSW, so it rescues worse links."
            truth="For Werner inputs both have the threshold ½, since the first round is the same map. DEJMPS is faster above it, and it can do better than BBPSSW on some Bell-diagonal states, but it cannot rescue a Werner pair below ½."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Why does every DEJMPS round start with the rotation, not only the first round?"
          answer="Each round leaves new phase errors on Φ−. The next rotation turns them into bit flips that the next CNOT check catches. Without it, phase errors would build up unseen, as they do in a single BBPSSW round."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-heralding') && (
      <Part
        id="part-heralding"
        index={5}
        eyebrow="Heralded links"
        title="Waiting for a link, and paying for the wait"
        lede="How long does a segment take to deliver a pair, and what happens to the pair that arrives first? A segment does not produce a pair on demand. Each attempt succeeds with some probability, and the node only learns the result after a signal comes back."
      >
        <Split>
        <div>
        <Prose>
          <p>
            A heralded link is one where the nodes learn that an attempt
            worked, from a detector click that is reported back to them. In
            this chapter's model the attempt succeeds with probability
            p = 10<sup>−0.02 L</sup>, the transmission of a segment of L km of
            fibre at 0.2 dB per km, with every other efficiency set to 1. Each attempt waits a round
            trip τ = 2L/c for the herald, with light in fibre at about
            2 × 10⁵ km/s.
          </p>
          <p>
            The number of attempts until the first success is geometric:
            P(T = t) = p(1 − p)<sup>t − 1</sup>, with mean 1/p. A swap needs two
            neighbouring links at once. The time until both are ready is the
            larger of two geometric times. The smaller one is geometric too,
            with success probability 1 − (1 − p)² = p(2 − p), because it ends
            at the first attempt where either link succeeds. Since
            max + min = T₁ + T₂:
          </p>
          <MathText value="\begin{aligned} E[\max(T_1, T_2)] &= \frac{2}{p} - \frac{1}{p(2-p)} \\ &= \frac{3 - 2p}{p(2 - p)} \end{aligned}" display />
          <p>
            Meanwhile the link that finished first sits in a memory. A memory
            with coherence time T turns a stored Werner pair towards the fully
            mixed state: w → w e<sup>−t/T</sup>. The idle time
            W = |T₁ − T₂| has mean 2(1 − p)/(p(2 − p)) attempts, and the
            average factor the stored pair keeps works out to
            E[x<sup>W</sup>] = (p/(2 − p))(1 + qx)/(1 − qx), with q = 1 − p
            and x = e<sup>−τ/T</sup>, the factor kept per attempt.
          </p>
          <p>
            Fig. 6 opens on the worked example's link: 50 km and a 10 ms
            memory. It reads Both ready: 7.37 ms and Stored pair keeps 0.679.
            Before you press 1 ms, predict how much of the stored pair is left.
            It keeps 0.179; at 1000 ms it keeps 0.995. The memory, not the
            fibre, decides whether a slow link is still worth swapping.
          </p>
        </Prose>

        <Worked
          title="Two 50 km links"
          question="Two neighbouring 50 km links, memory time 10 ms, fresh pairs at F = 0.95. Find the mean time until both are ready and the expected swapped fidelity."
          steps={[
            { do: 'p = 10⁻¹ = 0.1 and τ = 100/(2 × 10⁵) s = 0.5 ms.', why: '0.2 dB/km × 50 km = 10 dB.' },
            { do: 'Both ready: (3 − 0.2)/(0.1 × 1.9) = 14.74 attempts, so 7.37 ms.', why: 'The formula above; a seeded simulation gives 14.62.' },
            { do: <>x = e<sup>−0.5/10</sup> = 0.951; the stored pair keeps 0.679 of w = 0.933, so its F is 0.25 + 0.75 × 0.933 × 0.679 = 0.725.</>, why: 'E[xᵂ] with q = 0.9, then F = (3w + 1)/4.' },
            { do: 'Swap 0.95 with 0.725: F = 0.694.', why: 'The Werner formula of part 02.' },
          ]}
          answer={<p>The pair arrives at 0.694. It is still worth using: a qubit teleported through it arrives at (2 × 0.694 + 1)/3 = 0.796, past the classical 2/3, because a pair beats the classical bar whenever its own fidelity is above 1/2. Without the wait the swap would give 0.903: at this length the memory, not the swap, costs most of the fidelity.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="waiting"
            label="Two links and the one that waits"
            caption="Set the segment length L and the memory time T. The bars are the mean attempts for one link, for both of two links, and the idle time of the link that finished first. The readout adds a seeded simulation of 20,000 pairs of links beside the formula. At 50 km, p = 0.100: one link takes 10 attempts, both take 14.74, and with T = 10 ms the stored pair keeps 0.679 of its Werner parameter."
          >
            <RepWaiting />
          </Figure>
          <Takeaway>
            One heralded link takes 1/p attempts, each a round trip 2L/c. Two
            take (3 − 2p)/(p(2 − p)), and the first one waits about
            2(1 − p)/(p(2 − p)) attempts in memory, decaying as it does.
          </Takeaway>
          <Trap
            claim="Two links each needing 10 attempts on average are both ready after 10."
            truth="The swap needs the later of the two, and the later of two random times is longer on average than either one. At p = 0.1 it is 14.74 attempts, not 10."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="If p = 1, how many attempts do two links take, and how long does the first wait?"
          answer="(3 − 2)/(1 × 1) = 1 attempt, and the idle time 2(1 − 1)/1 = 0. Both links succeed on the first try and nothing waits."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-nested') && (
      <Part
        id="part-nested"
        index={6}
        eyebrow="Nested repeaters"
        title="Swap in levels, purify at every level"
        lede="How do you cover a long distance without the cost growing exponentially? Briegel, Dür, Cirac and Zoller (1998) arranged swapping and purification in a tree, so that fidelity stays up and the cost grows only as a power of the distance."
      >
        <Split>
        <div>
        <Prose>
          <p>
            Cut the distance into 2ⁿ segments. At level 1, neighbouring pairs
            are swapped into pairs spanning 2 segments. At level 2, those are
            swapped into pairs spanning 4, and so on: after n levels one pair
            spans the whole distance. After every swap, m rounds of
            purification bring the fidelity back up before the next level.
          </p>
          <p>
            Count the cost in raw pairs, the elementary pairs the segments
            produce. A swap uses two pairs of the level below. A purification
            round uses two pairs of the same level and succeeds with probability
            N, so it costs 2/N of them on average. If one level, swap and
            purification together, multiplies the count by a factor c, then n
            levels cost cⁿ raw pairs. Write L₀ for the segment length (the L of
            part 05) and L = 2ⁿL₀ for the whole distance, so n = log₂(L/L₀):
          </p>
          <MathText value="c^{\,n} \;=\; c^{\log_2 (L/L_0)} \;=\; \Big(\frac{L}{L_0}\Big)^{\log_2 c}" display />
          <p>
            That is a power of the distance. Sending photons straight down the
            fibre instead succeeds with probability η = 10<sup>−0.02 L</sup>{' '}
            for L in km, so it needs 1/η attempts: an exponential.
          </p>
          <p>
            No cleverer scheme on a single fibre escapes that exponential.
            Pirandola, Laurenza, Ottaviani and Banchi (2017) proved that no
            protocol over one lossy channel of transmission η, with any
            amount of classical communication, can deliver more than
            −log₂(1 − η) ≈ 1.44 η entangled pairs or secret bits per use. This
            is the repeaterless bound that <LessonLink id="quantum_networking" />{' '}
            draws; only nodes in the middle get past it.
          </p>
          <p>
            The model here is the simplest bookkeeping: swaps always work,
            only level 1 waits in memory, and purification at higher levels
            does not wait.
          </p>
          <p>
            Fig. 7 opens on three levels with Rounds m = 2, and Final F reads
            0.947. Set Levels n to 5 to run the worked example below: Distance
            800 km, Final F 0.945, Raw pairs per pair 1.0 × 10⁵. Now set Levels
            n to 4. Before you drag Rounds m to 0, predict whether the end pair
            stays above ½. Final F reads 0.497: without purification between
            swaps, the chain falls below the line no later round can climb
            back over.
          </p>
        </Prose>

        <Worked
          title="800 km in five levels"
          question="32 segments of 25 km, F = 0.95, two BBPSSW rounds per level. Compare the cost with bare fibre."
          steps={[
            { do: 'Level 1: swap to 0.903, two rounds back to 0.949, costing 10.0 raw pairs.', why: 'Two pairs per swap, 2/N per round.' },
            { do: 'Each further level multiplies the count by about 10.1, so five levels cost about 104,000 raw pairs, and F ends at 0.945.', why: 'c⁵ with c ≈ 10.1.' },
            { do: <>Cost exponent: log₂ 10.1 ≈ 3.3, so raw pairs grow as about L<sup>3.3</sup>.</>, why: 'cⁿ = (L/L₀) to the power log₂ c.' },
            { do: 'Bare fibre over 800 km: 160 dB, so 10¹⁶ attempts per photon.', why: 'η = 10⁻¹⁶.' },
          ]}
          answer={<p>About 10⁵ raw pairs, each needing about 3 attempts over 25 km, against 10¹⁶ attempts directly. Doubling the distance multiplies the repeater's cost by about 10 and the fibre's by 10¹⁶.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="nested"
            label="A nested repeater"
            caption="Set the number of levels n and the BBPSSW rounds m per level. Segments are 25 km, fresh pairs F = 0.95, memory 1 s. Each row is one level: the boxes are the pairs at that level, their fidelity and the raw pairs behind each. With m = 2 the fidelity stays near 0.95 and each level costs about ten times the one below; with m = 0 four levels end at 0.497."
          >
            <RepNested />
          </Figure>
          <Takeaway>
            A nested repeater with m purification rounds per level costs cⁿ raw
            pairs for 2ⁿ segments, which grows as L<sup>log₂ c</sup>: polynomial
            in distance. Bare fibre is exponential, and the repeaterless bound
            says no single-channel protocol can do better.
          </Takeaway>
          <Trap
            claim="Purifying only once, at the far end, is just as good and cheaper."
            truth="Without purification between swaps, four levels of 0.95 pairs end at 0.497, below ½, and no amount of purification at the end can repair it. The tree works because no level is allowed to fall far."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="If one level costs c = 4 raw pairs, how does the cost grow when the distance doubles?"
          answer={<>Doubling L adds one level, which multiplies the cost by 4. As a power law that is L<sup>log₂ 4</sup> = L².</>}
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-generations') && (
      <Part
        id="part-generations"
        index={7}
        eyebrow="Three generations"
        title="Three generations, from two-way to one-way"
        lede="What has to come back before a repeater can take its next step? Muralidharan, Li, Kim, Lütkenhaus, Lukin and Jiang (2016) sorted repeater designs by how they deal with loss and with operation errors, and the answer differs for each."
      >
        <Split>
        <Prose>
          <p>
            Loss errors are photons that never arrive. Operation errors are
            mistakes in gates, measurements and memories. A repeater can deal
            with each in one of two ways: by heralding, which needs a signal to
            come back before going on, or by error correction, which encodes
            the qubits so that errors can be fixed without asking.
          </p>
          <p>
            First generation: heralded generation and heralded purification.
            This chapter's repeater. Every purification round needs the two
            ends to compare results, which is two-way classical signalling over
            the span being purified, and the memories have to hold their
            qubits for all of it. Hardware needs: long memory coherence time
            and a few qubits per node.
          </p>
          <p>
            Fig. 8 opens on First. Press Second and Third and read the Signals
            line each time. Before you press Third, predict whether any message
            still has to come back. Signals reads One-way, forward only: no
            arrow points back, and the Needs line shows what that costs in
            hardware.
          </p>
        </Prose>

        <Figure
          id="generations"
          label="Which signals each generation waits for"
          caption="Pick a generation. The arrows are the classical messages one step needs. The first generation sends results back and forth across the whole span being purified. The second does so only between neighbours. The third sends everything forward and never waits for a reply. The readout lists how each handles loss and errors and what it asks of the hardware."
        >
          <RepGenerations />
        </Figure>
        </Split>

        <Split>
        <Prose>
          <p>
            Second generation: heralded generation, then error correction for
            operation errors. Pairs are still made by heralded attempts between
            neighbours, but they are encoded into a quantum error correcting
            code, so the long-distance purification rounds and their two-way
            waiting are replaced by local correction. Hardware needs: many
            qubits per node and gates good enough for the code.
          </p>
          <p>
            Third generation: error correction for loss too. Encoded qubits are
            sent forward like packets, each node corrects and passes them on,
            and no signal has to come back: one-way. Nodes must be close
            together, so that few photons are lost per hop, and the gates must
            be very good. The rate is then set by how fast a node can operate,
            not by light travel time.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            Generation 1 heralds both loss and errors (two-way, long memories).
            Generation 2 heralds loss and corrects errors (encoding, many
            qubits). Generation 3 corrects both (one-way, close nodes, very
            good gates).
          </Takeaway>
          <Trap
            claim="A later generation is simply better, so the first is obsolete."
            truth="Each one asks more of the hardware. The first needs the least: a few long-lived qubits per node. It is the one experiments are working towards now, and the others wait on many-qubit nodes with fault-tolerant gates."
          />
          <RealWorld title="Memory-based experiments">
            Small first-generation networks exist in the lab. Pompili and
            colleagues at Delft (2021) linked three nitrogen-vacancy centres in
            diamond and swapped entanglement through the middle node, using a
            stored qubit as memory. Bhaskar and colleagues at Harvard (2020)
            used a silicon-vacancy memory to show a memory-assisted key
            distribution that beat the same link without memory. Neither yet
            spans the long distances of this chapter's examples.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Why does a first-generation repeater need memories that outlive a round trip across the whole link, while a third-generation one does not?"
          answer="Its top-level purification compares results between the two far ends, and the pairs must wait in memory until that message comes back. A third-generation repeater corrects errors locally and sends everything forward, so nothing waits for a reply."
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
        lede="What does each result in this chapter rest on? Eight claims, each beside the identity or figure that supports it."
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
              {RECAP.map((r, i) => (
                <tr key={i}>
                  <th scope="row">{r.claim}</th>
                  <td>{r.rests}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <Rail>
          <Takeaway>
            Swapping extends a pair and costs fidelity; purification restores
            fidelity and costs pairs. Nested in levels, the two give a cost
            polynomial in distance, as long as every level stays above ½.
          </Takeaway>

          <SelfCheck
            question="In one sentence: why can a repeater not simply swap all the way and purify at the end?"
            answer="Swapping multiplies the Werner parameter, so a long chain falls below the purification threshold of ½ before it reaches the end, and below ½ purification makes things worse."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below builds a nested repeater from its parts: fresh link fidelity, levels, purification rounds, BBPSSW or DEJMPS, memory time and segment length, and reads the fidelity after each level and the raw pairs it cost.</>}
        settled={[
          'Derive entanglement swapping and its four corrections.',
          'Swap Bell-diagonal and Werner pairs.',
          'Derive the BBPSSW map, its success and its threshold.',
          'Run DEJMPS and compare it with BBPSSW.',
          'Compute waiting times for heralded links and the cost of a nested repeater.',
        ]}
        deferred={[
          {
            k: 'Multiplexing',
            v: 'Real designs attempt many links in parallel in many memories, which cuts the waiting time. This chapter counts one memory per link.',
          },
          {
            k: 'Scheduling',
            v: 'When to purify, how many rounds, and whether to swap pairs of unequal fidelity are optimisation questions. The fixed m per level here is the simplest choice, not the best.',
          },
          {
            k: 'Key rates',
            v: <>Turning a delivered pair into secret key is the subject of <LessonLink id="entanglement_based_qkd" /> and <LessonLink id="qkd_in_practice" />.</>,
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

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
  Row,
} from './Chapter.jsx'
import { useChapterPage } from './useChapterPage.js'
import FtFaultSpread from './figures/FtFaultSpread.jsx'
import FtConcatenation from './figures/FtConcatenation.jsx'
import FtGateSet from './figures/FtGateSet.jsx'
import FtDistillation from './figures/FtDistillation.jsx'
import FtResources from './figures/FtResources.jsx'
import FtClaimsTable from './figures/FtClaimsTable.jsx'
import './chapters.css'

/**
 * Fault Tolerant Quantum Computing, the research track's fifth hand-built
 * chapter.
 *
 * Two earlier chapters already built the code. Quantum Error Correction showed
 * that an error can be caught without being looked at; Surface Codes showed a
 * code whose checks stay local and whose logical error rate falls with
 * distance. Both of them quietly assume the thing this chapter refuses to
 * assume: that the correction machinery itself does not fail.
 *
 * So the chapter opens by breaking that assumption in front of the reader. The
 * first figure runs the obvious stabiliser measurement circuit and propagates
 * one X fault through it, and four data qubits come out wrong. Every later
 * part is a consequence of taking that seriously:
 *
 *  - 01 and 02: one fault must not become many, so the ancilla becomes a cat
 *    state, and the rule that defines a fault tolerant gadget falls out.
 *  - 03 and 04: concatenation squares the error rate per level and the
 *    threshold theorem follows; the surface code wins on the threshold.
 *  - 05 and 06: transversal gates are free, and Eastin-Knill says no code has
 *    a universal set of them (Steane's hole is T, Reed-Muller's is H).
 *  - 07 and 08: a magic state moves T's difficulty into a state, and 15-to-1
 *    distillation cleans it with Cliffords only.
 *  - 09: the bill, in two budgets. 10: the chapter on one page.
 *
 * Every number in every figure is computed. See figures/faultTolerance.js and
 * figures/faultTolerance.test.js. The lab runs the same formulas through
 * lib/quantum/ftScaling.js.
 *
 * Voice: as the rest of the course. Short sentences, plain words, no em
 * dashes anywhere a reader sees.
 */

const FIGURES = ['spread', 'concat', 'gateset', 'distill', 'resources', 'claims']

const RECORD = [
  { k: 'Assumes', v: <>The stabilisers from <LessonLink id="quantum_error_correction" />, and the distance and threshold from <LessonLink id="surface_code" />, the lesson before this one</> },
  { k: 'Figures', v: '6, every number computed rather than quoted' },
  { k: 'Ends with', v: 'A guided lab and this course\'s open research questions' },
]

export default function FaultTolerantQuantumComputingChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('fault_tolerant_quantum_computing', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="fault_tolerant_quantum_computing"
        title="Fault Tolerant Quantum Computing"
        lede="You already have a code that corrects any single error. This chapter shows, in its first figure, that the circuit which runs that code can turn one fault into four errors and destroy the information it was protecting. Everything after that is what has to be done about it, and what it costs."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>State the difference between error correction and fault tolerance, and show a circuit where the first holds and the second fails.</li>
            <li>Say what makes a gadget fault tolerant, and why a shared ancilla is not one.</li>
            <li>Explain the threshold theorem as a recursion, and say why concatenation wins even though every level adds gates that can fail.</li>
            <li>Read the Eastin-Knill obstruction off a table of transversal gates, and name the gate it always costs you.</li>
            <li>Price a magic state factory, and price a whole algorithm in both of the budgets it spends.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-spread') && (
      <Part
        id="part-spread"
        index={1}
        eyebrow="The thing the code chapters assumed"
        title="A code does not survive its own correction circuit"
        lede="The error correction chapters gave you a code that fixes any one error. They also assumed that the circuits running the code never fail. Drop that assumption and the code stops working."
      >
        <Split lean>
        <Prose>
          <p>
            Here is the claim you are carrying in from the surface code
            chapter. A distance 3 code corrects any single error on its data
            qubits. That is true, and it is a statement about the code.
          </p>
          <p>
            To use the code you have to measure its stabilisers, and measuring
            a stabiliser is a circuit. For an X type check on four data qubits
            the textbook circuit is short. Prepare one ancilla in the state
            {' '}<MathText value="\lvert + \rangle" />. Apply a CNOT from that
            ancilla into each of the four data qubits. Then measure the
            ancilla. That is four gates and one extra qubit.
          </p>
          <p>
            Now ask what happens if the ancilla itself picks up an X error
            before the first CNOT runs. An X on the control of a CNOT copies
            itself onto the target. That is exact, not an approximation. It is
            how the gate acts on Pauli operators, and it takes two lines of
            algebra:
          </p>
          <MathText value="\mathrm{CNOT}\,(X \otimes I)\,\mathrm{CNOT} = X \otimes X, \qquad \mathrm{CNOT}\,(I \otimes Z)\,\mathrm{CNOT} = Z \otimes Z" display />
          <p>
            So the X on the ancilla moves down the first CNOT onto data qubit
            zero, then down the second onto data qubit one, and so on. One
            fault becomes four errors. The figure runs that propagation on the
            actual gate list, so you can move the fault and watch the count
            change.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            One X fault on a shared ancilla reaches every data qubit that the
            ancilla still controls. In a weight 4 check that is four errors, and
            a distance 3 code corrects one.
          </Takeaway>
        </Rail>
        </Split>

        <Figure
          id="spread"
          label="One fault, and how many data qubits it lands on"
          wide
          caption="A weight 4 stabiliser measurement, with a single X fault injected at a wire and a moment you choose. The Pauli frame is pushed through the real CNOTs, so the errors marked on the right are computed. Switch between the shared ancilla and the cat state ancilla and put the fault at the very start of each."
        >
          <FtFaultSpread />
        </Figure>

        <SelfCheck
          question="In the shared ancilla circuit, an X fault on the ancilla is a disaster and a Z fault on the same wire is harmless. Why?"
          answer="The two Paulis travel in opposite directions through a CNOT. X spreads from control to target, and the ancilla is the control of every gate, so an X on it reaches every data qubit ahead of it. Z spreads from target to control, and nothing targets the ancilla here, so a Z has nowhere to go. The Z type check circuit, where the ancilla is the target, fails in the mirror image of this one."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-gadget') && (
      <Part
        id="part-gadget"
        index={2}
        eyebrow="The rule"
        title="One fault may leave at most one error per block"
        lede="The repair for the shared ancilla gives the definition the rest of the subject is built on."
      >
        <Worked
          title="Why the fix is four ancillas rather than a better ancilla"
          question="The shared ancilla turns one fault into four errors. What has to change so that one fault stays one error?"
          steps={[
            { do: 'Notice which property caused the damage. The fault spread because one wire controlled four CNOTs, so a single error on it had four places to go.', why: 'The number of data qubits a fault can reach is the number of gates still ahead of it on that wire. Nothing about the code enters this.' },
            { do: 'Replace the one ancilla with four, in the entangled state (|0000⟩ + |1111⟩)/sqrt(2), and let each ancilla control exactly one data qubit.', why: 'The four ancillas together carry the same parity the single ancilla carried, so the measurement still reads the same stabiliser. No ancilla now controls more than one CNOT.' },
            { do: 'Inject the fault again, anywhere, and count.', why: 'The figure gives one. An X on any single ancilla reaches exactly one data qubit, which the code corrects. That entangled ancilla is called a cat state, and this construction is due to Shor.' },
          ]}
          answer={<p>A gadget is a small circuit that does one job on encoded qubits, such as one stabiliser measurement. A gadget is fault tolerant when a single fault anywhere inside it produces at most one error per code block. The bar is one error, not zero, because one is what the code was built to fix. The rest of this chapter applies that rule to each remaining piece of the machine.</p>}
        />

        <Row>
        <Takeaway>
          Error correction is a property of a code. Fault tolerance is a
          property of the circuits that run it. A code with a distance is worth
          nothing until every gadget touching it leaves at most one error per
          block after one fault.
        </Takeaway>

        <Trap
          claim="The cat state ancilla makes syndrome extraction fault tolerant."
          truth="It makes the extraction step fault tolerant, which is what the figure computes. Preparing the cat state is itself a circuit, and the obvious way to build it, a Hadamard then a chain of CNOTs, has the same problem. Real schemes prepare the cat state, check it with an extra parity measurement, and retry on failure. Fixing one gadget usually exposes the next one."
        />
        </Row>

        <SelfCheck
          question="A gadget leaves two errors in one block after a single fault, but the code has distance 5. Is the gadget acceptable for that code?"
          answer="For that code, yes in practice. A distance 5 code corrects any two errors, so two errors from one fault are still repaired. The general rule is that the errors a single fault produces must stay within what the code corrects. The one-error form of the rule is the version for distance 3 codes, which is the case this chapter works with."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-threshold') && (
      <Part
        id="part-threshold"
        index={3}
        eyebrow="Why any of this can work at all"
        title="The threshold theorem, as a recursion you can climb"
        lede="Once every gadget is fault tolerant you can encode the encoded qubits, and then encode those. The error rate falls faster than the cost rises."
      >
        <Split>
        <Prose>
          <p>
            Suppose every gadget obeys the rule from part two. Then an encoded
            block fails only when two separate faults land in it, because a
            single one is caught and undone. Two independent faults at rate p
            happen at a rate of about p squared, times a constant that counts
            the pairs of places a fault can land.
          </p>
          <p>
            Write that constant as one over a threshold rate p<sub>th</sub>.{' '}
            The encoded error rate is then <MathText value="p^2 / p_{\text{th}}" />.
            Encode again and the same argument applies to the new level. After
            L levels:
          </p>
          <MathText value="p_L \;=\; p_{\text{th}} \left(\frac{p}{p_{\text{th}}}\right)^{2^{L}}" display />
          <p>
            The code used for this in the original proofs is the Steane code.
            It stores one logical qubit in seven physical qubits, can correct
            any single error, and is written [[7,1,3]]: seven physical qubits,
            one logical qubit, distance 3. It appeared in the stabiliser table
            of <LessonLink id="quantum_error_correction" />.
          </p>
          <p>
            Read the exponent. It doubles with every level, so the logical
            error rate falls doubly exponentially. The cost of a level is a
            fixed factor, seven qubits per qubit for the Steane code, so the
            qubit count grows only exponentially. The result is that any
            accuracy can be reached at an overhead that grows like a power of
            the logarithm of the accuracy wanted.
          </p>
          <p>
            The condition is in the fraction. If p is smaller than the
            threshold, the base is less than one, and the doubling power drives
            it to zero. If p is larger, the base exceeds one, and the same
            doubling drives it to one.
          </p>
        </Prose>

        <Figure
          id="concat"
          label="Levels of encoding against error rate and cost"
          caption="Concatenating the Steane code. Move the physical error rate across 10^-4 and watch the error column change direction while the qubit column does not."
        >
          <FtConcatenation />
        </Figure>
        </Split>

        <Row>
        <Takeaway>
          Below threshold, arbitrarily long quantum computations are possible
          with overhead that grows only polylogarithmically in the length. The
          theorem says nothing about whether that overhead is affordable at a
          practical accuracy, which is what part nine prices.
        </Takeaway>

        <SelfCheck
          question="With p_th = 10^-4 and p = 10^-5, what is the logical error rate after two levels, and how many physical qubits does each logical qubit use?"
          answer="p over p_th is 0.1, and two levels raise it to the power 2^2 = 4, so p_2 = 10^-4 times 10^-4 = 10^-8. The qubit cost is 7^2 = 49 physical qubits per logical qubit. A third level would give 10^-4 times 10^-8 = 10^-12 for 343 qubits."
        />
        </Row>
      </Part>
      )}

      {/* 04 */}
      {show('part-surface') && (
      <Part
        id="part-surface"
        index={4}
        eyebrow="Which threshold matters"
        title="Why the field switched to the surface code"
        lede="The threshold theorem was proved for concatenated codes. The machines being built use the surface code, and the reason is one number."
      >
        <Split lean>
        <Prose>
          <p>
            Concatenation thresholds sit near 10^-4. The reason is that every
            level wraps the computation in a fresh layer of gadgets, and those
            gates can fail too. A level 1 gate is already a whole circuit of
            physical gates, so there are many places for a fault to land.
          </p>
          <p>
            The surface code threshold is nearer 10^-2, about a hundred times
            more forgiving. It buys distance by growing one flat patch rather
            than by nesting layers. Each round of checks is local and has the
            same depth whatever the size of the patch.
          </p>
        </Prose>

        <Rail>
          <RealWorld title="Where hardware sits">
            <p>
              Good superconducting and trapped ion hardware reaches physical
              error rates near 10^-3. That is below the surface code threshold
              and above the concatenation threshold. This single comparison is
              why the surface code became the default design.
            </p>
          </RealWorld>

          <Trap
            claim="The threshold is a property of the hardware."
            truth="It is a property of the code, the decoder, the noise model and the gadget constructions together. Change the decoder and the number moves. Change the noise from independent depolarizing to correlated or biased and it moves again. A single quoted threshold is shorthand for one particular scheme, not a measurement of a device."
          />

          <Trap
            claim="Error mitigation on today's machines is a stepping stone that gradually becomes error correction."
            truth="They are different techniques. Mitigation removes bias from an estimate by running many circuits and extrapolating, and its sampling cost grows exponentially with depth; it never makes one circuit more reliable. Correction makes the circuit itself reliable and pays in qubits. Progress on one does not carry across to the other."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="At p = 10^-3, concatenating the Steane code makes things worse at every level. The surface code at the same p works. Both have distance 3 at their smallest. What is different?"
          answer="The threshold, and the threshold is about the gadgets rather than the distance. Concatenation runs correction with encoded gates, so each level adds many places for a fault. The surface code runs one round of local weight 4 checks whatever the patch size. At 10^-3 the first scheme is above its threshold of 10^-4 and the second is ten times below its own."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-transversal') && (
      <Part
        id="part-transversal"
        index={5}
        eyebrow="The cheapest safe gate"
        title="A gate applied bitwise cannot spread a fault"
        lede="The safest way to perform a logical gate is to apply a physical gate to each qubit of the block separately. Some codes allow that for many gates."
      >
        <Split lean>
        <Prose>
          <p>
            A gate is transversal when the logical gate is the physical gate
            applied to each physical qubit of the block separately. No two
            qubits inside a block ever interact. That satisfies part two's rule
            automatically. One fault touches one physical qubit and has no path
            to a second, so the block holds a single error and the code fixes
            it.
          </p>
          <p>
            The Steane code has the whole Clifford group transversally. The
            Clifford group is the set of gates built from X, Z, Hadamard, the
            phase gate S, and CNOT between two blocks. That is a lot of gates.
          </p>
          <p>
            It is not enough, because the Clifford group is not universal. A
            universal gate set can approximate any operation to any accuracy.
            The Gottesman-Knill theorem says a circuit of Clifford gates can be
            simulated efficiently on an ordinary computer, so a machine with
            only Cliffords has no quantum advantage.
          </p>
          <p>
            What is missing is one gate outside the Clifford group. The usual
            choice is T, a rotation by 45 degrees about the Z axis, because
            Clifford gates plus T are universal.
          </p>
          <MathText value="T = \begin{pmatrix} 1 & 0 \\ 0 & e^{i\pi/4} \end{pmatrix}" display />
        </Prose>

        <Rail>
          <Takeaway>
            A transversal gate is fault tolerant for free. The Steane code has
            every Clifford gate transversally, and Clifford gates alone are
            classically simulable. The gate still needed is T.
          </Takeaway>

          <SelfCheck
            question="Why is a transversal CNOT between two Steane blocks still fault tolerant, even though it is a two-qubit gate?"
            answer="Each physical CNOT joins qubit i of one block to qubit i of the other, never two qubits of the same block. A fault on one CNOT can leave one error in each block, and one error per block is exactly what the rule allows. Each block's code then corrects its own single error."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {/* 06 */}
      {show('part-gates') && (
      <Part
        id="part-gates"
        index={6}
        eyebrow="The obstruction"
        title="No code gives you every gate for free"
        lede="The obvious hope is that a cleverer code has T transversally too. One does, and it loses a different gate."
      >
        <Split lean>
        <Prose>
          <p>
            The table compares three codes. The new one is the quantum
            Reed-Muller code, written [[15,1,3]]. It stores one logical qubit
            in fifteen physical qubits at distance 3, and it is built from a
            classical Reed-Muller code, a family of binary codes defined by
            polynomials. It has T transversally, which is the gate Steane
            lacks. It does not have the Hadamard.
          </p>
        </Prose>

        <Rail>
          <Trap
            claim="The surface code has transversal CNOT, so two-qubit logical gates are cheap there."
            truth="A CNOT between two surface code patches is done in practice by lattice surgery, which merges and splits patches by switching checks on and off along a shared boundary. It takes on the order of d code cycles, not one layer of gates. The yes for CNOT in the table records that the operation is fault tolerant, not that it is instantaneous."
          />

          <Takeaway>
            Eastin and Knill proved in 2009 that no quantum error correcting code
            which detects even one error can have a transversal universal gate
            set. The missing gate moves between codes and is always there. Some
            gate has to be built by another method.
          </Takeaway>
        </Rail>
        </Split>

        <Figure
          id="gateset"
          label="Which gates are transversal, in three codes"
          wide
          caption="A yes means the logical gate is the physical gate applied bitwise. Read the last column first, then read the Steane and Reed-Muller rows against each other: the holes are in different places and neither row closes."
        >
          <FtGateSet />
        </Figure>

        <SelfCheck
          question="If Steane and Reed-Muller between them hold a universal set, why is code switching not the standard answer?"
          answer="It works and some proposals use it. But switching a logical qubit from one code to another is itself a circuit that must be fault tolerant. Both codes also have checks that reach across the block, which is the property the surface code chapter named as the obstacle on a chip. The usual approach keeps one code and buys its T gates from a factory, which is the next part."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-magic') && (
      <Part
        id="part-magic"
        index={7}
        eyebrow="Buying the missing gate"
        title="Move the hard part of T into a state"
        lede="You cannot perform the T gate directly, but you can consume a special state to get its effect using only Clifford gates and a measurement."
      >
        <Split lean>
        <Prose>
          <p>
            The method is to move the difficulty into a state. A magic state
            is a single qubit state with one property: consuming one copy of
            it, with only Clifford gates and a measurement, applies a T gate to
            another qubit.
          </p>
          <MathText value="\lvert m \rangle \;=\; \frac{1}{\sqrt{2}}\left( \lvert 0 \rangle + e^{i\pi/4} \lvert 1 \rangle \right)" display />
          <p>
            This changes the problem. Cliffords are the gates every code does
            safely, so all of the T gate{"'"}s difficulty becomes one question:
            where does a clean copy of that state come from?
          </p>
          <p>
            It cannot come from a transversal operation, since Eastin-Knill
            rules that out. It comes from a physical preparation, which is
            noisy, with an error rate near 10^-3. An algorithm that needs
            billions of T gates needs each magic state to be far cleaner than
            that.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            A magic state plus Clifford gates and a measurement performs T. The
            problem of a fault tolerant T gate becomes the problem of making
            clean magic states.
          </Takeaway>

          <SelfCheck
            question="Each T gate consumes one magic state. Can a magic state be reused for a second T gate?"
            answer="No. The measurement in the consuming circuit uses the state up, so every T gate needs a fresh copy. That is why magic states are a supply problem: a computation needs them at a steady rate, not just once."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {/* 08 */}
      {show('part-distill') && (
      <Part
        id="part-distill"
        index={8}
        eyebrow="Cleaning the state"
        title="Magic state distillation, and why it dominates the machine"
        lede="Fifteen noisy copies go in and one much cleaner copy comes out. Producing enough of them is the largest single item in a fault tolerant computer."
      >
        <Split>
        <Prose>
          <p>
            Bravyi and Kitaev{"'"}s protocol takes fifteen noisy copies. It
            runs a Clifford circuit that checks them against each other, and it
            outputs one copy. That copy is wrong only when three of the inputs
            were wrong together:
          </p>
          <MathText value="p_{\text{out}} \;=\; 35\, p_{\text{in}}^{3}" display />
          <p>
            The cube makes each round very effective. Feed it 10^-3 and one
            round gives 3.5 x 10^-8. A second round gives about 10^-21, far
            past what any algorithm asks for.
          </p>
          <p>
            So distillation converges fast. It is expensive for another reason:
            each round costs a factor of fifteen in raw states, and a real
            algorithm needs billions of outputs.
          </p>
        </Prose>

        <Figure
          id="distill"
          label="Rounds of 15-to-1 distillation, in error rate and in cost"
          caption="Move the raw error rate and read the two columns. Push it past 0.169, where 35p^3 exceeds p, and every round makes the state worse instead of better."
        >
          <FtDistillation />
        </Figure>
        </Split>

        <Worked
          title="Where the machine's qubits actually go"
          question="Factoring RSA-2048 needs about 2.7 billion Toffoli gates. Each Toffoli costs about four T gates. What does that imply about the layout of the computer?"
          steps={[
            { do: 'Count the magic states. Roughly 10^10 T gates means roughly 10^10 magic states consumed over the run.', why: 'Each T gate consumes one state, as part seven said.' },
            { do: 'Count the raw states behind them. Two rounds of distillation cost 225 raw states per clean one, so about 2 x 10^12 raw preparations.', why: 'The factor is 15 per round, from the figure.' },
            { do: 'Divide by the runtime. The computation runs for hours, so the factory has to deliver roughly a million magic states per second, continuously.', why: 'That rate sets the factory size. Published layouts spend a large fraction of the chip on regions that only make magic states.' },
          ]}
          answer={<p>A fault tolerant computer is mostly a factory feeding a small computation. The algorithm{"'"}s own logical qubits occupy a minority of the chip. The next part prices the computation, and its qubit totals come out lower than the published ones because its model counts the patches and not the factories.</p>}
        />

        <Row>
        <Takeaway>
          Distillation turns many noisy magic states into fewer clean ones,
          using only Clifford gates. It cannot start from states noisier than
          about 0.169, and its output can never be cleaner than the Clifford
          gates running it.
        </Takeaway>

        <Trap
          claim="Magic state distillation is where fault tolerant computing wastes most of its effort, so a better protocol would change the picture."
          truth="The cost has already fallen a long way, and the factory is still a large fraction of the chip. Newer schemes distill in fewer rounds or grow magic states directly inside the surface code. The cause is structural: Eastin-Knill guarantees that something must supply the non-Clifford gate, and every method pays for it in space, time or both."
        />
        </Row>

        <SelfCheck
          question="A hardware team reports raw magic states with an error rate of 0.05. How many rounds does an algorithm needing 10^-12 require?"
          answer="Three. One round gives 35 x 0.05^3, about 4 x 10^-3. Two rounds give about 3 x 10^-6. Three rounds reach about 9 x 10^-16, which clears the target, at 15^3 = 3375 raw states per clean output. From 10^-3, two rounds and 225 raw states would do. Better raw preparation saves a whole round."
        />
      </Part>
      )}

      {/* 09 */}
      {show('part-bill') && (
      <Part
        id="part-bill"
        index={9}
        eyebrow="The bill"
        title="Two budgets, and the headline only ever quotes one"
        lede="This part prices five real computations in the surface code. The algorithms that are out of reach are not the ones with the largest qubit counts."
      >
        <Split lean>
        <Prose>
          <p>
            The model is the surface code chapter{"'"}s own. A patch of
            distance d fails at about <MathText value="0.1\,(p/p_{\text{th}})^{(d+1)/2}" />
            {' '}per code cycle, with the threshold near 10^-2.
          </p>
          <p>
            A computation occupies a space-time volume: its logical qubits
            multiplied by the number of code cycles it runs for. Every unit of
            that volume is one more chance to fail. So the distance must be
            large enough that the whole volume fits inside a failure budget.
          </p>
          <MathText value="N_{\text{logical}} \times N_{\text{cycles}} \times 0.1\left(\frac{p}{p_{\text{th}}}\right)^{(d+1)/2} \;<\; \tfrac{1}{2}" display />
          <p>
            Two numbers follow from that distance. A rotated patch costs about
            2d^2 physical qubits. Consuming one magic state costs about d code
            cycles, at roughly a microsecond each on superconducting hardware.
          </p>
          <p>
            The table looks up two numbers per row, the logical qubit count and
            the non-Clifford gate count, and computes the rest. One row checks
            the model. Gidney and Ekera published a full estimate for factoring
            RSA-2048. Given only their logical counts, the model picks the same
            code distance of 27 that they did.
          </p>
        </Prose>

        <Rail>
          <Trap
            claim="Quantum computers will break all encryption once they are large enough."
            truth="They break encryption based on problems Shor's algorithm solves, which is RSA and elliptic curve cryptography. Symmetric ciphers like AES face only Grover's square root speedup. The table shows AES-128 stays out of reach by twelve orders of magnitude in time, and doubling a symmetric key length restores the full margin. The response, post-quantum cryptography, is already standardised."
          />

          <Trap
            claim="Nine million physical qubits is the target, so a machine with nine million qubits can factor RSA-2048."
            truth="Only if those qubits have an error rate of 10^-3 or better, sit in a two dimensional grid, can be measured and reset in a microsecond, and keep working together for a day. Raise the error rate to 5 x 10^-3 and the required distance climbs, and the qubit count with it. Qubit quality is worth more than qubit number."
          />

          <Takeaway>
            Factoring RSA-2048 needs about nine million physical qubits and about
            a day. Searching an AES-128 key by Grover's algorithm needs a
            comparable number of qubits and about 10^12 years. Space and time are
            separate budgets, and which one binds depends on the algorithm.
          </Takeaway>
        </Rail>
        </Split>

        <Figure
          id="resources"
          label="Five computations, priced in qubits and in time"
          wide
          caption="Logical qubits and non-Clifford counts are looked up. Distance, physical qubits and runtime are computed. Compare the last two rows against each other before reading anything else."
        >
          <FtResources />
        </Figure>

        <SelfCheck
          question="The model gives about nine million physical qubits for RSA-2048 and the paper it borrows its inputs from says twenty million. Is the model wrong?"
          answer="It is incomplete in a way it states. It counts 2d^2 physical qubits per logical qubit, which pays for the patch and nothing else. It does not pay for the magic state factories, or for the routing space patches need to reach each other. Those two items are roughly the missing factor of two. The model still picks the same distance of 27, and the distance is the part that depends on the error model."
        />
      </Part>
      )}

      {/* 10 */}
      {show('part-verdict') && (
      <Part
        id="part-verdict"
        index={10}
        eyebrow="The chapter on one page"
        title="Every claim this chapter made, and what it rests on"
        lede="Seven sentences, each next to the figure or derivation that supports it."
      >
        <Split lean>
        <Figure
          id="claims"
          label="The chapter's claims, and their support"
          wide
          caption="Each row is one claim the chapter made. The right column names the figure or formula it rests on, so a row can be checked by going back to that figure."
        >
          <FtClaimsTable />
        </Figure>

        <Rail>
          <Takeaway>
            A code corrects errors; the circuits running it must also be fault
            tolerant. Below threshold the logical error rate can be driven as low
            as needed. The gate no code supplies is bought from magic state
            factories, and the bill comes in qubits and in time.
          </Takeaway>
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede="Every open question below is one this chapter's own figures ran into directly, which is why it belongs here rather than in a closing paragraph."
        settled={[
          'Separate error correction from fault tolerance, and show with the fault spread figure a circuit where the code is fine and the circuit is not.',
          'State the rule that defines a fault tolerant gadget.',
          'Run the threshold recursion for concatenated and surface codes, and read in the lab which side of threshold a physical error rate is on.',
          'Read the Eastin-Knill obstruction off a table of transversal gates, and name what it costs.',
          'Count distillation rounds and raw states for a target error rate in the lab, and read the qubit and time budgets of a whole algorithm off the resource table.',
        ]}
        deferred={[
          {
            k: 'How many physical qubits per logical qubit, really',
            v: 'This chapter\'s model gives 2d^2 and comes out about half the published total for the same computation. The missing half is factories and routing, and how that floor plan is best arranged is an active question with orders of magnitude still in it.',
          },
          {
            k: 'Which code wins',
            v: 'The surface code is the default because its threshold is high and its checks are local. Quantum LDPC codes promise a far better ratio of logical to physical qubits at the cost of long range checks, and whether hardware can supply those connections decides the answer.',
          },
          {
            k: 'Real time decoding',
            v: 'A syndrome arrives every microsecond and a decoder that falls behind loses the computation. Nothing in this chapter priced the classical machine that has to keep up, and it is a serious constraint on every architecture here.',
          },
          {
            k: 'Whether the overhead can be avoided',
            v: 'Topological qubits, biased noise codes and error mitigation are three different bets that the constants in this chapter are not the final ones. None has yet produced a logical qubit better than the surface code\'s.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

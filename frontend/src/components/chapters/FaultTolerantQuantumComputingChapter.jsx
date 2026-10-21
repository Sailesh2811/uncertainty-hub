import MathText from '../MathText.jsx'
import SectionRail from '../SectionRail.jsx'
import {
  ChapterRoot,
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
  Row,
} from './Chapter.jsx'
import { chapterPagesFor, partIdsOnPage } from './chapterPages.js'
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
 * one X fault through it, and four data qubits come out wrong. A distance 3
 * code corrects one. The circuit that was supposed to protect the information
 * has just destroyed it, and no property of the code prevented that. Every
 * later part is a consequence of taking that seriously:
 *
 *  - If one fault must not become many, the gates have to be transversal, and
 *    the ancilla has to be a cat state rather than a shared wire.
 *  - If the gadgets are fault tolerant, concatenation squares the error rate
 *    per level and the threshold theorem follows.
 *  - Eastin-Knill then says no code has a transversal universal set, which the
 *    gate table demonstrates instead of asserting: Steane's hole is T,
 *    Reed-Muller's is H, and the holes never close.
 *  - Magic state distillation buys the missing gate with Cliffords, which is
 *    the one thing every code already does safely.
 *  - And the bill for all of it is two budgets rather than one, which is the
 *    point the resource table is built to make: RSA-2048 and AES-128 need
 *    comparable numbers of physical qubits and differ by sixteen orders of
 *    magnitude in runtime.
 *
 * Every number in every figure is computed. The fault propagation is exact
 * Pauli algebra through the real gate list; the resource model is given only
 * published logical-level counts and independently reproduces Gidney and
 * Ekera's code distance of 27 for factoring RSA-2048, which is the chapter's
 * check on itself.
 *
 * See figures/faultTolerance.js and figures/faultTolerance.test.js.
 *
 * Voice: as the rest of the course. Short sentences, plain words, no em
 * dashes anywhere a reader sees.
 */

const FIGURES = ['spread', 'concat', 'gateset', 'distill', 'resources', 'claims']

const RECORD = [
  { k: 'Assumes', v: 'The Quantum Error Correction chapter\'s stabilisers, and the Surface Codes chapter\'s distance and threshold' },
  { k: 'Reading', v: 'Six short parts, about 45 minutes, plus the lab' },
  { k: 'Figures', v: '6, every number computed rather than quoted' },
  { k: 'Ends with', v: 'A guided lab and this course\'s open research questions' },
]

export default function FaultTolerantQuantumComputingChapter({ page = 0 }) {
  const pages = chapterPagesFor('fault_tolerant_quantum_computing')
  const current = pages[Math.min(Math.max(page, 0), pages.length - 1)]
  const onPage = partIdsOnPage(current)
  const show = (id) => onPage.has(id)
  const isFirstPage = current === pages[0]
  const isLastPage = current === pages[pages.length - 1]

  const rail = [
    { id: isFirstPage ? 'chapter-open' : 'chapter-page-open', label: isFirstPage ? 'Open' : 'Start' },
    ...current.parts,
    ...(isLastPage
      ? [{ id: 'simulation', label: 'Lab' }, { id: 'open-questions', label: 'Open questions' }]
      : []),
  ]

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && (
        <header className="chapter-page-open" id="chapter-page-open">
          <p className="chapter-page-open-eyebrow">
            Fault Tolerant Quantum Computing · Page {pages.indexOf(current) + 1} of {pages.length}
          </p>
          <h1 className="chapter-page-open-title">{current.title}</h1>
          <p className="chapter-page-open-lede">{current.lede}</p>
        </header>
      )}

      {isFirstPage && (
      <ChapterCover
        eyebrow="Research · Chapter 5"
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
        lede="The error correction chapters gave you a code that fixes any one error. They also assumed, without saying so, that the machinery running the code never fails. Drop that assumption and the first thing that happens is the code stops working."
      >
        <Prose>
          <p>
            Here is the claim you are carrying in from the surface code
            chapter. A distance 3 code corrects any single error on its data
            qubits. That is true, and it is a statement about the code.
          </p>
          <p>
            To use the code you have to measure its stabilisers, and measuring
            a stabiliser is a circuit. For an X type check on four data qubits
            the textbook circuit is short: prepare one ancilla in the state
            <MathText value="\lvert + \rangle" />, apply a CNOT from that
            ancilla into each of the four data qubits, then measure the
            ancilla. Four gates, one extra qubit. It is the circuit anyone
            would write.
          </p>
          <p>
            Now ask what happens if the ancilla itself picks up an X error
            before the first CNOT runs. An X on the control of a CNOT copies
            itself onto the target. That is not an approximation, it is the
            gate's action on the Pauli group, and it is two lines of algebra:
          </p>
          <MathText value="\mathrm{CNOT}\,(X \otimes I)\,\mathrm{CNOT} = X \otimes X, \qquad \mathrm{CNOT}\,(I \otimes Z)\,\mathrm{CNOT} = Z \otimes Z" display />
          <p>
            So the X on the ancilla rides down the first CNOT onto data qubit
            zero, then down the second onto data qubit one, and so on. One
            fault, four errors. The figure runs that propagation on the actual
            gate list rather than describing it, so you can move the fault
            around and watch the count change.
          </p>
        </Prose>

        <Figure
          id="spread"
          label="One fault, and how many data qubits it lands on"
          wide
          caption="A weight 4 stabiliser measurement, with a single X fault injected at a wire and a moment you choose. The Pauli frame is pushed through the real CNOTs, so the errors marked on the right are computed. Switch between the shared ancilla and the cat state ancilla and put the fault at the very start of each."
        >
          <FtFaultSpread />
        </Figure>

        <Worked
          title="Why the fix is four ancillas rather than a better ancilla"
          question="The shared ancilla turns one fault into four errors. What has to change so that one fault stays one error?"
          steps={[
            { do: 'Notice which property caused the damage. The fault spread because one wire controlled four CNOTs, so a single error on it had four places to go.', why: 'The number of data qubits a fault can reach is the number of gates still ahead of it on that wire. Nothing about the code enters this at all.' },
            { do: 'Replace the one ancilla with four, in the entangled state (|0000> + |1111>)/sqrt(2), and let each ancilla control exactly one data qubit.', why: 'The four ancillas together carry the same parity the single ancilla carried, so the measurement still reads the same stabiliser. But no ancilla now controls more than one CNOT.' },
            { do: 'Inject the fault again, anywhere, and count.', why: 'The figure gives one. An X on any single ancilla reaches exactly one data qubit, which is inside what the code corrects. That state is called a cat state, and this construction is Shor\'s.' },
          ]}
          answer={<p>The rule that came out of this is the definition of the whole subject. A gadget is fault tolerant when a single fault anywhere inside it produces at most one error per code block. Not zero errors: one, because one is what the code was built to fix. Everything in the rest of this chapter is an attempt to satisfy that rule for a different piece of the machine.</p>}
        />

        <Row>
        <Takeaway>
          Error correction is a property of a code. Fault tolerance is a
          property of the circuits that run it. A code with a distance is worth
          nothing until every gadget touching it has been checked against the
          rule that one fault leaves at most one error per block.
        </Takeaway>

        <Trap
          claim="The cat state ancilla makes syndrome extraction fault tolerant."
          truth="It makes the extraction step fault tolerant, which is what the figure computes. Preparing the cat state is itself a circuit, and the obvious way to build it is a Hadamard followed by a chain of CNOTs, which has exactly the problem this part just diagnosed. Real schemes prepare the cat state and then verify it with an extra parity measurement, discarding and retrying on failure. The pattern repeats throughout the field: fixing one gadget exposes the next one."
        />
        </Row>

        <SelfCheck
          question="In the shared ancilla circuit, an X fault on the ancilla is a disaster and a Z fault on the same wire is harmless. Why?"
          answer="Because the two Paulis travel in opposite directions through a CNOT. X propagates from control to target, and the ancilla is the control of every gate, so an X on it reaches every data qubit still ahead of it. Z propagates from target back to control, and nothing targets the ancilla in this circuit, so a Z there has nowhere to go. This is why fault tolerance is always argued for a specific circuit against a specific error model, and why the Z type check circuit, where the ancilla is the target instead, fails in the mirror image of this one."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-threshold') && (
      <Part
        id="part-threshold"
        index={2}
        eyebrow="Why any of this can work at all"
        title="The threshold theorem, as a recursion you can climb"
        lede="Once every gadget is fault tolerant you can encode the encoded qubits, and then encode those. The error rate falls faster than the cost rises, and that gap is the single result the field rests on."
      >
        <Split>
        <Prose>
          <p>
            Suppose every gadget obeys the rule from part one: one fault inside
            it, at most one error out per block. Then an encoded block only
            fails when two separate faults land in it, because a single one is
            caught and undone. Two independent faults at rate p happen at rate
            about p squared, times a constant counting how many pairs of
            locations there are.
          </p>
          <p>
            Write that constant as one over a threshold rate, and the encoded
            error rate is <MathText value="p^2 / p_{\text{th}}" />. Encode
            again and the same argument applies to the new level, so after L
            levels:
          </p>
          <MathText value="p_L \;=\; p_{\text{th}} \left(\frac{p}{p_{\text{th}}}\right)^{2^{L}}" display />
          <p>
            Read the exponent. It doubles with every level, so the logical
            error rate falls doubly exponentially. The cost of a level is a
            constant factor, seven qubits per qubit for the Steane code, so the
            qubit count only grows exponentially. Doubly exponential decay
            against exponential growth means any accuracy is reachable at
            overhead polylogarithmic in the accuracy wanted.
          </p>
          <p>
            The condition is in the fraction. If p is smaller than the
            threshold the base is less than one and raising it to a doubling
            power drives it to zero. If p is larger the base exceeds one and
            the same doubling drives it to one.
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

        <RealWorld title="Why nobody concatenates any more">
          <p>
            The threshold theorem was proved for concatenated codes and the
            field abandoned them anyway. The reason is the number in the figure:
            concatenation thresholds sit near 10^-4, because every level wraps
            the machine in a fresh layer of gates that can themselves fail.
            The surface code's threshold is nearer 10^-2, a hundred times more
            forgiving, and it buys distance by growing one flat patch instead
            of nesting layers. Hardware at 10^-3 is below one of those numbers
            and above the other, which is the whole reason the surface code
            became the default.
          </p>
        </RealWorld>

        <Row>
        <Takeaway>
          Below threshold, arbitrarily long quantum computations are possible
          with overhead that grows only polylogarithmically in the length. This
          is the result that makes the field a field. It is also a statement
          about a limit, and says nothing about whether the overhead at a
          practical accuracy is affordable, which is what part five is for.
        </Takeaway>

        <Trap
          claim="The threshold is a property of the hardware."
          truth="It is a property of the code, the decoder, the noise model and the gadget constructions together. Change the decoder and the number moves. Change the noise from independent depolarizing to correlated or biased and it moves again. Quoting a single threshold without saying which scheme produced it, as this chapter has just done twice, is a shorthand and not a measurement."
        />
        </Row>

        <SelfCheck
          question="At p = 10^-3, concatenating the Steane code makes things worse at every level. The surface code at the same p works fine. Both are error correcting codes with distance 3 at their smallest. What is different?"
          answer="The threshold, and the threshold is about the gadgets rather than the distance. A concatenated scheme runs its correction on encoded qubits with encoded gates, so a level 1 gate is a whole circuit of physical gates and there are many more places for a fault to land. The surface code performs one round of local, weight 4 checks no matter how large the patch is, so growing the distance adds data qubits without adding depth to the check. At 10^-3 the first scheme is above its threshold and the second is an order of magnitude below its own."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-gates') && (
      <Part
        id="part-gates"
        index={3}
        eyebrow="The obstruction"
        title="No code gives you every gate for free"
        lede="The cheapest fault tolerant gate is one applied bitwise, because a fault on one physical qubit then stays on one physical qubit. Every code has some gates like that, and a theorem says no code has enough of them."
      >
        <Prose>
          <p>
            A gate is transversal when the logical gate is the physical gate
            applied to each physical qubit of the block separately, with no two
            qubits inside a block ever interacting. That construction satisfies
            part one's rule automatically. One fault touches one physical qubit
            and there is no path for it to reach a second, so the block comes
            out with a single error and the code fixes it.
          </p>
          <p>
            Transversal gates are therefore the gates you want, and codes have
            some. The Steane code has the entire Clifford group transversally:
            X, Z, Hadamard, the phase gate S, and CNOT between two blocks. That
            is a lot, and it is not enough, because the Clifford group is not
            universal. Worse than not universal, it is efficiently simulable on
            a classical computer by the Gottesman-Knill theorem, so a machine
            with only Clifford gates has no quantum advantage at all.
          </p>
          <p>
            What is missing is one gate outside the Clifford group. The usual
            choice is T, a rotation by 45 degrees about the Z axis, because
            Clifford plus T is universal.
          </p>
          <MathText value="T = \begin{pmatrix} 1 & 0 \\ 0 & e^{i\pi/4} \end{pmatrix}" display />
          <p>
            The obvious hope is that a cleverer code has T transversally too.
            The table below is three codes wide, and the pattern in it is the
            answer.
          </p>
        </Prose>

        <Figure
          id="gateset"
          label="Which gates are transversal, in three codes"
          wide
          caption="A yes means the logical gate is the physical gate applied bitwise. Read the last column first, then read the Steane and Reed-Muller rows against each other: the holes are in different places and neither row closes."
        >
          <FtGateSet />
        </Figure>

        <Row>
        <Takeaway>
          Eastin and Knill proved in 2009 that no quantum error correcting code
          which detects even one error can have a transversal universal gate
          set. The hole moves between codes and never closes. Some gate always
          has to be built by a method other than applying it bitwise, and that
          method is what the rest of the machine is mostly spent on.
        </Takeaway>

        <Trap
          claim="The surface code has transversal CNOT, so two-qubit logical gates are cheap there."
          truth="A CNOT between two surface code patches is not performed bitwise in practice. It is done by lattice surgery, which merges and splits patches by turning on and off the checks along a shared boundary, and it takes on the order of d code cycles rather than a single layer of gates. The table's yes for CNOT records that the operation is fault tolerant, not that it is instantaneous."
        />
        </Row>

        <SelfCheck
          question="If Steane and Reed-Muller between them hold a universal set, why is code switching not the standard answer?"
          answer="It works and it is used in some proposals, but switching a logical qubit from one code into another is itself a circuit that has to be fault tolerant, and neither of those codes is one you would want to build a large machine out of. Both are block codes with non-local checks, exactly the property the surface code chapter identified as the obstacle to putting a code on a chip. The dominant approach instead keeps one code, accepts that its T gate is missing, and buys T gates from a factory, which is the next part."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-magic') && (
      <Part
        id="part-magic"
        index={4}
        eyebrow="Buying the missing gate"
        title="Magic state distillation, and why it dominates the machine"
        lede="You cannot perform the T gate directly, but you can consume a special state to get its effect using only Clifford operations. Those states arrive noisy, and cleaning them up is the largest single item in a fault tolerant computer."
      >
        <Prose>
          <p>
            The trick is to move the difficulty into a state. There is a single
            qubit state, called a magic state, with the property that consuming
            one copy of it using only Clifford gates and a measurement applies
            a T gate to some other qubit.
          </p>
          <MathText value="\lvert m \rangle \;=\; \frac{1}{\sqrt{2}}\left( \lvert 0 \rangle + e^{i\pi/4} \lvert 1 \rangle \right)" display />
          <p>
            That is a real change of the problem. Cliffords are the gates every
            code does transversally and safely, so the whole of the T gate's
            difficulty is now the question of where a clean copy of that state
            comes from. It cannot come from a transversal operation, since
            Eastin-Knill has just ruled that out. It comes instead from a
            physical preparation, which is noisy, at an error rate in the
            region of 10^-3.
          </p>
          <p>
            Bravyi and Kitaev's protocol takes fifteen noisy copies, runs a
            Clifford circuit that checks them against each other, and outputs
            one copy that is wrong only when three of the inputs were wrong
            together:
          </p>
          <MathText value="p_{\text{out}} \;=\; 35\, p_{\text{in}}^{3}" display />
          <p>
            The cube does an enormous amount of work. Feed it 10^-3 and one
            round gives 3.5 x 10^-8; a second round gives 10^-21, which is far
            past anything an algorithm asks for. Distillation is not expensive
            because it converges slowly. It converges absurdly fast. It is
            expensive because each round costs a factor of fifteen and a real
            algorithm wants billions of the output.
          </p>
        </Prose>

        <Figure
          id="distill"
          label="Rounds of 15-to-1 distillation, in error rate and in cost"
          caption="Move the raw error rate and read the two columns. Push it past 0.169, where 35p^3 exceeds p, and every round makes the state worse instead of better."
        >
          <FtDistillation />
        </Figure>

        <Worked
          title="Where the machine's qubits actually go"
          question="Factoring RSA-2048 needs about 2.7 billion Toffoli gates. Each Toffoli costs about four T gates. What does that imply about the layout of the computer?"
          steps={[
            { do: 'Count the magic states. Roughly 10^10 T gates means roughly 10^10 magic states consumed over the run.', why: 'Each T gate consumes one state. They are used up, not reused, which is what makes this a throughput problem rather than a storage problem.' },
            { do: 'Count the raw states behind them. Two rounds of distillation cost 225 raw states per clean one, so about 2 x 10^12 raw preparations.', why: 'The factor is 15 per round, from the figure. This is the number that has to be produced, not held.' },
            { do: 'Divide by the runtime. The computation runs for hours, so the factory has to deliver magic states at a rate of roughly a million per second, continuously.', why: 'That rate, not the qubit count of the algorithm, is what sets the factory size. Published layouts spend a large fraction of the whole chip on regions that do nothing but make magic states.' },
          ]}
          answer={<p>A fault tolerant computer is mostly not the computation. It is a factory feeding a small computation, with the algorithm's own logical qubits occupying a minority of the chip. The next part prices that, and the reason its qubit totals come out lower than the published ones is precisely that its model pays for the patches and not for the factories.</p>}
        />

        <Row>
        <Takeaway>
          Distillation converts quantity into quality using only the gates the
          code already does safely. It has two hard limits: it cannot start
          from states noisier than about 0.169, and its output can never be
          cleaner than the logical error rate of the Cliffords running it.
        </Takeaway>

        <Trap
          claim="Magic state distillation is where fault tolerant computing wastes most of its effort, so a better protocol would change the picture."
          truth="The cost has already fallen a long way and the picture has not changed much. Newer schemes distill in fewer rounds, cull states more cheaply, or cultivate magic states directly inside the surface code, and the factory is still a large fraction of the chip. The reason is structural rather than a matter of protocol quality: Eastin-Knill guarantees that something has to supply the non-Clifford gate, and every candidate has to be paid for in space, time or both."
        />
        </Row>

        <SelfCheck
          question="A hardware team reports raw magic states with an error rate of 0.05. Is one round of distillation enough for an algorithm needing 10^-12?"
          answer="No, and not two either. One round gives 35 x 0.05^3, about 4 x 10^-3. Two rounds give 35 x (4 x 10^-3)^3, about 2 x 10^-6. Three rounds reach roughly 3 x 10^-16, which clears the target, and cost 15^3 = 3375 raw states per clean output. Compare that with the 225 needed when the raw rate is 10^-3. The cube in the recursion means the raw preparation fidelity is worth a great deal, because a factor of fifty in the input saves a whole round and a factor of fifteen in the bill."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-bill') && (
      <Part
        id="part-bill"
        index={5}
        eyebrow="The bill"
        title="Two budgets, and the headline only ever quotes one"
        lede="Everything so far has been about making the machine work. This part prices five real computations in the surface code, and the useful surprise is that the algorithms which are out of reach are not the ones with the largest qubit counts."
      >
        <Prose>
          <p>
            The model is the surface code chapter's own. A patch of distance d
            fails at about <MathText value="0.1\,(p/p_{\text{th}})^{(d+1)/2}" />
            {' '}per code cycle, with the threshold near 10^-2. A computation
            occupies a space-time volume: its logical qubits, multiplied by the
            number of code cycles it runs for. Every unit of that volume is one
            more chance to fail, so the distance has to be picked large enough
            that the whole volume fits inside a failure budget.
          </p>
          <MathText value="N_{\text{logical}} \times N_{\text{cycles}} \times 0.1\left(\frac{p}{p_{\text{th}}}\right)^{(d+1)/2} \;<\; \tfrac{1}{2}" display />
          <p>
            From that distance two numbers follow. A rotated patch costs about
            2d^2 physical qubits, and consuming one magic state costs about d
            code cycles, at roughly a microsecond each on superconducting
            hardware.
          </p>
          <p>
            The table takes two looked-up numbers per row, the logical qubit
            count and the non-Clifford gate count, and computes everything else.
            One row is there to check the rest. Gidney and Ekera published a
            full estimate for factoring RSA-2048, and the model, given only
            their logical counts, picks the same code distance of 27 that they
            did.
          </p>
        </Prose>

        <Figure
          id="resources"
          label="Five computations, priced in qubits and in time"
          wide
          caption="Logical qubits and non-Clifford counts are looked up. Distance, physical qubits and runtime are computed. Compare the last two rows against each other before reading anything else."
        >
          <FtResources />
        </Figure>

        <Row cols={2}>
        <Takeaway>
          Factoring RSA-2048 needs about nine million physical qubits and about
          a day. Searching an AES-128 key by Grover's algorithm needs a
          comparable number of physical qubits and about 10^12 years. Space and
          time are separate budgets, and which one binds is a property of the
          algorithm rather than of the hardware.
        </Takeaway>

        <Trap
          claim="Quantum computers will break all encryption once they are large enough."
          truth="They break the encryption whose hardness is a structured problem Shor's algorithm solves, which is RSA and elliptic curve cryptography. Symmetric ciphers like AES only face Grover, which gives a square root speedup, and the table shows what that is worth: AES-128 stays out of reach by twelve orders of magnitude in time, and doubling a symmetric key length restores the original security margin entirely. The threat is specific and the response to it, post-quantum cryptography, is already standardised."
        />

        <Trap
          claim="Nine million physical qubits is the target, so a machine with nine million qubits can factor RSA-2048."
          truth="Only if those qubits have an error rate of 10^-3 or better, are connected in a two dimensional grid, can be measured and reset in a microsecond, and stay working together for a day. The count is the least demanding of those conditions. Set the model's error rate to 5 x 10^-3 and the required distance climbs, and with it the qubit count, which is the fastest way to see that the quality of a qubit is worth more than the number of them."
        />
        </Row>

        <SelfCheck
          question="The model gives about nine million physical qubits for RSA-2048 and the paper it borrows its inputs from says twenty million. Is the model wrong?"
          answer="It is incomplete in a way it states. The figure counts 2d^2 physical qubits per logical qubit, which pays for the patch holding the qubit and for nothing else. It does not pay for the magic state factories, which part four showed have to deliver about a million states per second, and it does not pay for the routing space patches need in order to reach each other. Those two items are roughly the missing factor of two. The check that the model is sound is elsewhere: given only the logical counts it picks the same code distance of 27, and the distance is the part that depends on the error model rather than on the floor plan."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-verdict') && (
      <Part
        id="part-verdict"
        index={6}
        eyebrow="The chapter on one page"
        title="What holds about fault tolerance, and what only sounds like it should"
        lede="This is the part of the field most often reduced to a single confident sentence. Here are the sentences, next to what this chapter computed."
      >
        <Figure
          id="claims"
          label="Six claims about fault tolerance, and whether they hold"
          wide
          caption="Each row is a sentence a reader might repeat after a short account of the field. Select one for the reason it holds or fails. The panel underneath is the ordinary reference summary."
        >
          <FtClaimsTable />
        </Figure>

        <Row cols={2}>
        <Trap
          claim="Error mitigation on today's machines is a stepping stone that gradually becomes error correction."
          truth="They are different techniques that do not accumulate into one another. Mitigation removes bias from an estimate by running many circuits and extrapolating, and it pays an exponentially growing sampling cost as circuits get deeper, without ever making a single circuit more reliable. Correction makes the circuit itself reliable and pays in qubits. Progress on one does not carry across, which is why the transition to fault tolerance is a step rather than a slope."
        />

        <Trap
          claim="Fault tolerance is a solved theoretical problem and the rest is engineering."
          truth="The theory is settled in the sense that the threshold theorem is proved and the constructions exist. What is unsettled is every constant in this chapter. Which code, at what overhead, with which decoder running fast enough to keep up with the syndrome, on which hardware, with the factory laid out how. The gap between a proof of possibility and a machine is where the whole field currently is, and the resource estimates that close it have moved by orders of magnitude in a decade."
        />
        </Row>

        <Takeaway>
          A code corrects errors; a circuit has to be fault tolerant, and one
          shared ancilla is enough to break the distinction. The rule is that
          one fault must leave at most one error per block, and transversal
          gates satisfy it for free. Below a threshold, concatenation drives
          the logical error rate down doubly exponentially at polylogarithmic
          cost, which is why any of this is possible. Eastin-Knill says no code
          has a transversal universal set, so the non-Clifford gate is always
          bought from outside, usually from a magic state factory that turns 15
          states with error p into one with error 35p^3. The bill is two
          budgets: about 2d^2 physical qubits per logical qubit and about d code
          cycles per non-Clifford gate. Which of the two binds depends on the
          algorithm, and the headline number is almost always the other one.
        </Takeaway>

        <SelfCheck
          question="One sentence: what has to change for fault tolerant quantum computing to arrive?"
          answer="Nothing conceptual and a great deal quantitative. The physical error rate has to sit comfortably below the code's threshold rather than near it, since the required distance and therefore the whole qubit count is exquisitely sensitive to that margin; the magic state factories that dominate the chip have to get cheaper; and the decoder has to run in real time on a syndrome stream arriving every microsecond, which is a classical engineering problem this chapter has not even priced."
        />
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="End of research chapter 5"
        lede="Every open question below is one this chapter's own figures ran into directly, which is why it belongs here rather than in a closing paragraph."
        settled={[
          'Separate error correction from fault tolerance, and show a circuit where the code is fine and the circuit is not.',
          'State the rule that defines a fault tolerant gadget, and check a real syndrome extraction circuit against it by propagating a Pauli frame.',
          'Derive the threshold theorem as a recursion, and say why concatenation loses to the surface code in practice despite being where the theorem was proved.',
          'Read the Eastin-Knill obstruction off a table of transversal gates, and name what it costs.',
          'Price a magic state factory and a whole algorithm, in physical qubits and in wall clock time.',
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

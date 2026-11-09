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
import RegisterIndex from './figures/RegisterIndex.jsx'
import CircuitAnatomy from './figures/CircuitAnatomy.jsx'
import GateOnWire from './figures/GateOnWire.jsx'
import ControlSymmetry from './figures/ControlSymmetry.jsx'
import Routing from './figures/Routing.jsx'
import SimulationWall from './figures/SimulationWall.jsx'
import EntanglementProfile from './figures/EntanglementProfile.jsx'
import GhzVsW from './figures/GhzVsW.jsx'
import ToffoliBuild from './figures/ToffoliBuild.jsx'
import MultiGateTable from './figures/MultiGateTable.jsx'
import ProtocolRecap from './figures/ProtocolRecap.jsx'
import './chapters.css'

/**
 * Multi-Qubit Systems, the first chapter of the intermediate track.
 *
 * The hard part of writing this one is that the obvious content is gone.
 * Chapter 5 already did two qubits properly: the tensor product, the
 * separability test, CNOT, the four Bell states, partial measurement, no
 * signalling and a Bell test. A chapter that opens with "n qubits have 2^n
 * amplitudes and CNOT makes entanglement" is repeating the beginner track with
 * a bigger number in it.
 *
 * So this chapter is about the things that only appear once there are more
 * than two qubits, and about the machine rather than the mathematics:
 *
 *  - A register is a number. |101> is amplitude five, and an algorithm that
 *    does arithmetic is doing arithmetic on that index. This is the step that
 *    turns a pile of qubits into a computer and most introductions skip it.
 *  - A circuit diagram has a grammar, and depth and width are the two numbers
 *    every paper quotes. A reader who cannot read a diagram cannot read the
 *    rest of the track.
 *  - A one qubit gate on n qubits is a 2^n by 2^n matrix and costs one sweep.
 *    Part 03 exists because readers who take the matrix literally conclude
 *    that gates get exponentially expensive, and then cannot understand how
 *    any simulator works.
 *  - CZ has no control. This is where a reader stops treating a control as a
 *    physical thing and starts reading a controlled gate as a rule about which
 *    amplitudes get touched.
 *  - Connectivity, which is invisible in every textbook circuit and dominates
 *    what actually runs on hardware.
 *  - GHZ against W. On two qubits entanglement is one number; on three it has
 *    a shape, and the two states break in opposite ways when a qubit is lost.
 *    This is the clearest possible answer to "what is new above two qubits".
 *  - The Toffoli decomposition, which is universality made concrete and the
 *    origin of the T counts quoted in fault tolerance papers.
 *
 * Unlike chapters 2 to 5, the figures here do not carry their own algebra.
 * They call lib/quantum/simulator.js, the same engine the sandbox runs. At n
 * qubits a statevector simulator is infrastructure rather than a teaching aid,
 * and a fourth copy of gate application would be a liability. See
 * figures/registerMath.js.
 *
 * Voice: as the beginner chapters. Short sentences, plain words, terms defined
 * where they first matter, and no em dashes anywhere a reader sees.
 */

/* The figure order, which is where figure numbers come from. Keep it in step
   with the JSX below. */
const FIGURES = [
  'register', 'circuit', 'wire', 'control', 'routing', 'wall', 'profile',
  'ghzw', 'toffoli', 'catalogue',
]

const RECORD = [
  { k: 'Assumes', v: <>Course 1, <LessonLink id="qubits_states" /> through <LessonLink id="entanglement" />: amplitudes, gates, measurement, and two qubit entanglement.</> },
  { k: 'Figures', v: '10, all of them live, all run on the sandbox engine' },
  { k: 'Practice', v: 'Two worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

/* The closing recap: one row per claim, with the part that argued it. The
   misconceptions stay where they were corrected, as Trap boxes. */
const RECAP = [
  { part: '01', claim: 'A register of n qubits holds one amplitude per n bit address.', rests: 'Reading |x⟩ as the number x, with q0 as the rightmost digit.' },
  { part: '02', claim: 'Width is a hardware limit and depth is a noise budget.', rests: 'Every moment is time the qubits spend exposed to their environment.' },
  { part: '03', claim: 'A one qubit gate costs one sweep of the 2ⁿ amplitudes.', rests: 'It only mixes pairs of addresses that differ in its own bit.' },
  { part: '04', claim: 'CZ is symmetric, so it has no control.', rests: 'Its condition, both qubits are 1, names no wire. The worked example shows CNOT and CZ treating the same input differently.' },
  { part: '05', claim: 'A gate between distant qubits costs SWAPs, and each SWAP is three CNOTs.', rests: 'Hardware couples each qubit to only a few neighbours.' },
  { part: '06', claim: 'Storing a general state costs 16 · 2ⁿ bytes.', rests: 'One complex number per amplitude. Circuits with a classical shortcut escape this cost.' },
  { part: '07', claim: 'A per qubit bar says how much a qubit shares, not with whom.', rests: 'Two Bell pairs and a four qubit GHZ state give the same bars.' },
  { part: '08', claim: 'GHZ breaks completely when a qubit is lost, and W keeps a Bell pair two times in three.', rests: 'Measuring one qubit of each and reading what is left.' },
  { part: '09', claim: 'A Toffoli becomes fifteen gates, seven of them T or T†.', rests: 'Universality of H, T and CNOT, and the decomposition checked against the truth table.' },
]

export default function MultiQubitSystem({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('multi_qubit_system', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="multi_qubit_system"
        title="Multi-Qubit Systems"
        lede="The first course finished with two qubits and everything that happens between them. This chapter is about the register: many qubits treated as one machine, with an address space, a circuit that has a shape, hardware that cannot connect everything to everything, and forms of entanglement that two qubits were too small to show."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Read a register as a binary number, and a circuit as a grid of moments.</li>
            <li>Say what a gate costs on n qubits, and why it is not what the matrix suggests.</li>
            <li>Explain what SWAP is for, which is not what the textbooks use it for.</li>
            <li>Tell a GHZ state from a W state by what survives losing a qubit.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-register') && (
      <Part
        id="part-register"
        index={1}
        eyebrow="From a pile of qubits to a machine"
        title="A register is a number written in binary"
        lede="Is |101⟩ just a label? No: it is amplitude number five, and algorithms do arithmetic on that number."
      >
        <Split>
        <Prose>
          <p>
            n qubits have 2ⁿ basis states, and each one is an n bit string. That
            much <LessonLink id="superposition" /> established. What it did not say is that those
            strings are addresses.
          </p>
          <MathText
            value="|\psi\rangle = \sum_{x=0}^{2^n-1} \alpha_x\,|x\rangle"
            display
          />
          <p>
            Read |x⟩ as "the basis state whose bits spell the number x". On
            three qubits |101⟩ is x = 5, so its amplitude is entry number five
            in a list of eight. The register holds one amplitude per possible
            value it could take.
          </p>
          <p>
            This is the sentence the rest of the curriculum depends on.
            Shor's algorithm computes a function of x. The quantum Fourier
            transform is a transform of the index. Grover marks a particular x.
            None of that parses if |101⟩ is only a label.
          </p>
          <p>
            One convention has to be fixed, and it is a genuine source of bugs
            rather than a pedantic note. Which qubit is which digit?
          </p>
          <p>
            The sandbox in this course, the simulator behind every figure in
            this chapter, and Qiskit all agree: qubit 0 is the rightmost digit,
            the least significant bit. So on three qubits |100⟩ means q2 is 1
            and q0 is 0. The wires are drawn q0 first and the label reads the
            other way round.
          </p>
          <p>
            The beginner chapters wrote their two qubit kets the opposite way,
            with the first qubit on the left. Both conventions are common in
            print and neither is wrong, but they are not interchangeable, and a
            circuit that looks correct can hand back a reversed answer if you
            assume the wrong one. Whenever you meet a new tool, check this
            first.
          </p>
          <p>
            Test the convention in Fig. 1. It opens on |101⟩, amplitude number
            5. Before you press q0, predict the new number. Pressing it gives
            |100⟩, number 4, because q0 is the last digit. Then drag n from 3 to
            4 and watch Amplitudes in the register go from 8 to 16: one more
            qubit, twice the list.
          </p>
        </Prose>

        <Figure
          id="register"
          label="Bits on wires, and the address they spell"
          caption="Flip individual qubits or drag the address, and watch the other one follow. Note the direction: the wires run q0 first and the label runs the other way, so q0 is the last digit. The strip at the bottom is one cell per amplitude, so it doubles in length with each qubit added."
        >
          <RegisterIndex />
        </Figure>
        </Split>

        <Row>
        <Takeaway>
          A register is a number in superposition. The bits on the wires spell
          which amplitude you are looking at, and later chapters compute with
          that number directly.
        </Takeaway>

        <Trap
          claim="Three qubits store three values."
          truth="Three qubits carry eight amplitudes, one for each of the eight values the register could take. What you get out is still one three bit string, which Superposition covered, but what the machine works with in between is the whole list."
        />
        </Row>

        <SelfCheck
          question="On five qubits the register is in |10010⟩. Which amplitude is that, and which qubits are 1?"
          answer="It is amplitude number 18, because 10010 in binary is 16 + 2, and there are 32 in total numbered 0 to 31. The qubits holding a 1 are q4 and q1, because the rightmost digit is q0 and you count leftwards from there. Reading the wires the other way round would name q0 and q3, which is a different state and a common way to get a reversed answer out of a correct circuit."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-circuit') && (
      <Part
        id="part-circuit"
        index={2}
        eyebrow="Reading the diagrams"
        title="A circuit is a grid, and it has two numbers"
        lede="How do you read a circuit diagram, and which of its numbers costs you accuracy? Wires are qubits, columns are moments, and the depth is the expensive one."
      >
        <Split>
        <Prose>
          <p>
            Every diagram from here on is a grid. Each row is one qubit for the
            whole run, drawn as a line. Nothing travels along that line: it is
            not a wire in the electrical sense, it is that qubit's life laid out
            left to right in time.
          </p>
          <p>
            Each column is a moment. Gates drawn in the same column happen at
            the same time, which they are allowed to do because they act on
            different qubits. A gate that spans two rows is one gate, not two,
            and the filled dot marks the control.
          </p>
          <p>
            Two numbers describe any circuit, and both are quoted in every paper
            you will read.
          </p>
          <p>
            Width is how many qubits it needs. That is a hardware question: a
            machine with 50 qubits cannot run a circuit of width 60, and no
            amount of patience will help.
          </p>
          <p>
            Depth is how many moments it takes. That is a noise question. Every
            moment is time the qubits spend sitting in an imperfect environment,
            and <LessonLink id="measurement" /> named what that environment does: it measures them
            without telling you. So two circuits made of exactly the same gates
            are not equally good, and the shallower one wins.
          </p>
          <p>
            Read both numbers off Fig. 2. Press A column and see which gates
            share a moment. Before you press Depth and width, count the gates
            and guess the depth from that count. The readout says 9 gates,
            counting the three measurements, but a depth of only 5, because
            gates on different wires share a column.
          </p>
        </Prose>

        <Figure
          id="circuit"
          label="One circuit, annotated"
          caption="Press each label to see what it points at. The two measurements at the end are drawn as boxes on every wire because this circuit finishes there. Width 3 and depth 5 are the numbers a hardware team would ask for first."
        >
          <CircuitAnatomy />
        </Figure>
        </Split>

        <Row>
        <RealWorld title="Why compilers fight over depth">
          <p>
            A superconducting qubit holds its state for something like a hundred
            microseconds and a two qubit gate takes a few hundred nanoseconds,
            so a few hundred moments is the practical ceiling before the answer
            is noise. Compilers spend most of their effort packing gates into
            fewer moments, and a good scheduler can be worth more than a better
            algorithm.
          </p>
        </RealWorld>

        <Takeaway>
          Width is what the machine must have. Depth is what the noise gets to
          eat. Both are properties of the drawing, and you can read them off it
          without simulating anything.
        </Takeaway>
        </Row>

        <SelfCheck
          question="A circuit has ten gates on four qubits. What is its depth?"
          answer="Not enough information. Depth is how many moments it takes, not how many gates it has. Ten gates that all touch different qubits could be packed into three moments; ten gates on the same wire take ten. The gate count is what you were charged, and the depth is how long you were charged for."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-wire') && (
      <Part
        id="part-wire"
        index={3}
        eyebrow="What a gate really costs"
        title="A one qubit gate stays cheap at any size"
        lede="Written out in full, an H on wire 2 of a 30 qubit register is a matrix with a billion billion entries. Does that make gates exponentially expensive? No, and the reason is which amplitudes a gate can reach."
      >
        <Split>
        <Prose>
          <p>
            A gate on an n qubit register is a 2ⁿ by 2ⁿ matrix. That statement
            is correct and it leads a lot of readers to a wrong conclusion,
            which is that gates get exponentially harder as the register grows.
          </p>
          <p>
            They do not, and the reason is what a one qubit gate can and cannot
            mix. It acts on wire k and leaves every other wire alone. So it can
            only ever combine two amplitudes whose addresses agree in every bit
            except the one belonging to wire k.
          </p>
          <p>
            That sorts the 2ⁿ amplitudes into 2ⁿ⁻¹ pairs. Apply the same little
            2 by 2 matrix to each pair and you are done. Every amplitude is
            touched exactly once.
          </p>
          <MathText
            value="\text{cost of one gate} = O(2^n), \quad \text{not } O(4^n)"
            display
          />
          <p>
            So the huge matrix is a description, not a plan. This is exactly how
            the simulator behind these figures works, and it is why the sandbox
            in this course runs twelve qubits in a browser tab without
            complaining.
          </p>
          <p>
            The same argument covers two qubit gates. A CNOT touches two bits of
            the address, so it works on groups of four rather than pairs, and it
            is still one sweep.
          </p>
          <p>
            See the pairs in Fig. 3. It opens on q1: row 000 pairs with 010,
            and row 101 with 111, each differing only in the middle digit.
            Predict which rows a gate on q1 can combine, then press Apply H to
            q1. Each new amplitude comes from its own row and its partner, and
            nothing else. Pick q0 instead and the partners change. The counters
            stay put: 64 numbers for the matrix, 4 pairs for the work.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="wire"
            label="Which amplitudes a gate can mix"
            caption="Pick a wire and read the pairing column: every address is joined to the one whose label differs only at that position. Apply the gate and only paired amplitudes exchange anything. The two counters at the bottom are the matrix nobody writes and the work that actually happens."
          >
            <GateOnWire />
          </Figure>

          <Takeaway>
            A gate is cheap in the number of amplitudes and the number of
            amplitudes is what is expensive. Part 06 is about the second half of
            that sentence.
          </Takeaway>
        </Rail>
        </Split>

        <Worked
          title="Counting the work for H on 20 qubits"
          question={<span>How many arithmetic operations does one Hadamard on a 20 qubit register take?</span>}
          steps={[
            {
              do: 'The register has 2²⁰ amplitudes, which is 1,048,576.',
              why: 'Every qubit doubles the count, and this is the number the simulator has in memory.',
            },
            {
              do: 'The gate pairs them up, giving 524,288 pairs.',
              why: 'Each pair is two addresses differing only in the bit the gate acts on. Nothing outside a pair is combined.',
            },
            {
              do: 'Each pair costs a handful of multiplications and additions.',
              why: 'It is one 2 by 2 matrix times a 2 vector, which is four products and two sums.',
            },
            {
              do: 'Compare with the matrix: 2²⁰ by 2²⁰ is about a trillion entries.',
              why: 'Writing that out at sixteen bytes an entry would take about 18 terabytes, and multiplying by it would take about a trillion multiplications instead of a few million.',
            },
          ]}
          answer={
            <span>
              A few million operations, which a laptop does in well under a
              second. The trillion entry matrix is a true description of the
              gate and a terrible way to compute with it.
            </span>
          }
        />

        <SelfCheck
          question="Why can a one qubit gate never entangle anything, in terms of the pairing above?"
          answer="Because it only ever mixes amplitudes inside a pair that agrees on every other bit. Whatever structure the other qubits had is carried through untouched, so a state that factored before still factors after. Entangling means mixing across those groups, and that needs a gate touching two wires."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-control') && (
      <Part
        id="part-control"
        index={4}
        eyebrow="A control is not a physical thing"
        title="CZ has no control: its two wires are equal"
        lede="In a controlled gate, which qubit is in charge? Swap the two wires of a CNOT and you get a different gate. Swap the two wires of a CZ and you get the same gate."
      >
        <Split>
        <Prose>
          <p>
            A controlled gate is drawn with a dot on one wire and a shape on the
            other, which makes it look as though one qubit is in charge. For
            CNOT that reading is fair: it flips the target when the control is
            1, and swapping the roles gives a genuinely different operation.
          </p>
          <p>
            Now take CZ. It multiplies the |11⟩ amplitude by −1 and leaves the
            other three alone.
          </p>
          <MathText
            value="\text{CZ} = \mathrm{diag}(1, 1, 1, -1)"
            display
          />
          <p>
            The condition for the sign change is that both qubits are 1. That
            condition names no wire in particular. So CZ from q0 to q1 and CZ
            from q1 to q0 are the same gate, amplitude for amplitude.
          </p>
          <p>
            The standard drawing, with a dot on one wire and a Z box on the
            other, does not show this symmetry. Many papers draw CZ as a plain
            line with a dot at each end instead.
          </p>
          <p>
            The general lesson is worth more than the fact. A controlled gate is
            not a qubit issuing orders to another qubit. It is a rule saying
            which amplitudes get touched, and control and target are labels we
            put on that rule, not always properties of it.
          </p>
          <p>
            Check it in Fig. 4. With CNOT picked, compare the |01⟩ and |11⟩
            rows: one lane reads 0.35 and 0.61, the other 0.61 and 0.35. Before
            you press CZ, predict whether the two lanes will still disagree.
            Then press it: both lanes show the same four numbers, with −0.35 on
            |11⟩.
          </p>
        </Prose>

        <Figure
          id="control"
          label="The same gate, wires swapped"
          caption="Both lanes start from the same uneven superposition, which populates all four amplitudes and has no symmetry for a gate to hide behind. CNOT disagrees between the lanes and CZ does not, at any amplitude, which is what it means to say that CZ has no control."
        >
          <ControlSymmetry />
        </Figure>
        </Split>

        <Worked
          title="CNOT and CZ on a control in superposition, amplitude by amplitude"
          question={<span>The register is 0.6|00⟩ + 0.8|01⟩: q1 is 0 and q0, the rightmost digit, is in a superposition. Apply CNOT with q0 as control and q1 as target. What comes out, and what would CZ have done instead?</span>}
          steps={[
            {
              do: 'List the four amplitudes by address: 00 is 0.6, 01 is 0.8, 10 is 0 and 11 is 0.',
              why: 'Writing every address, including the empty ones, is how you see which amplitudes a gate can reach.',
            },
            {
              do: 'Find the addresses where the control q0 is 1: they are 01 and 11.',
              why: 'q0 is the last digit. CNOT acts only on addresses with a 1 there and leaves 00 and 10 alone.',
            },
            {
              do: 'Flip q1 on those addresses, which exchanges the amplitudes of 01 and 11. Now 01 holds 0 and 11 holds 0.8.',
              why: 'Flipping the target turns address 01 into 11 and 11 into 01, so their amplitudes trade places.',
            },
            {
              do: 'Read the result: 0.6|00⟩ + 0.8|11⟩. Check it is entangled: a product state with nonzero 00 and 11 amplitudes would also have nonzero 01 and 10 amplitudes.',
              why: 'A product (a|0⟩ + b|1⟩) ⊗ (c|0⟩ + d|1⟩) has 00 amplitude ac and 11 amplitude bd. If both are nonzero, every one of a, b, c and d is nonzero, so ad and bc are nonzero too.',
            },
            {
              do: 'Now apply CZ to the original state instead. It multiplies only the 11 amplitude by −1, and that amplitude is 0.',
              why: 'CZ changes a sign, not an address. With nothing at 11, it has nothing to act on.',
            },
          ]}
          answer={
            <span>
              CNOT gives 0.6|00⟩ + 0.8|11⟩, an entangled state, and the
              probabilities stay 0.36 and 0.64. CZ leaves this input unchanged.
              The same control in superposition is entangled by one gate and
              untouched by the other, because each gate is a rule about
              particular addresses.
            </span>
          }
        />

        <Row>
        <RealWorld title="Some hardware only has CZ">
          <p>
            On several superconducting platforms the native two qubit
            interaction produces a CZ, and a CNOT is compiled as a CZ with a
            Hadamard on the target before and after. So the gate you write is
            not always the gate that runs, and the symmetric gate is often the
            one the hardware performs.
          </p>
        </RealWorld>

        <Takeaway>
          Ask what a controlled gate does to the amplitudes, not which qubit is
          giving instructions. For CZ the second question has no answer.
        </Takeaway>
        </Row>

        <SelfCheck
          question="Is SWAP a controlled gate?"
          answer="No. It has two targets and no control, which is why the diagram draws two crosses joined by a line rather than a dot and a shape. It is also symmetric, but for a different reason from CZ: it does the same thing to both qubits, rather than applying a condition that happens not to name either."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-routing') && (
      <Part
        id="part-routing"
        index={5}
        eyebrow="What SWAP is actually for"
        title="Hardware links each qubit to only a few"
        lede="Can any qubit talk to any other? Every circuit in this course so far assumed so. Almost no hardware works that way, and the fix is expensive."
      >
        <Split lean>
        <Prose>
          <p>
            On a superconducting chip each qubit is physically coupled to a few
            neighbours, two to four on today's layouts. A two qubit gate between
            qubits that are not coupled is not a slow instruction, it is not an
            instruction at all.
          </p>
          <p>
            So the compiler moves one of them. A SWAP exchanges two neighbouring
            qubits completely, and a chain of SWAPs walks a qubit along the chip
            until it is next to the one it needs, at which point the gate you
            asked for can finally run. Then, usually, everything is walked back.
          </p>
          <p>
            Here is the cost, and it is the number to remember. A SWAP is not a
            native gate either. On hardware it is built from three CNOTs, and
            every CNOT carries the two qubit error rate, the largest of any gate
            in the machine.
          </p>
          <p>
            So one CNOT written between distant qubits can become a dozen gates
            that actually run. This is why the layout question, which physical
            qubit should hold which logical one, is a real optimisation problem
            with real papers about it, and why two chips with the same qubit
            count can differ by a lot in what they can actually finish.
          </p>
          <p>
            SWAP appears in textbooks as a tool for algorithms. It is mostly a
            tool for geography.
          </p>
          <p>
            Fig. 5, below, opens on the case to remember: six qubits on a line
            and one CNOT from q0 to q4. Predict the bill before you read it.
            The readout says 3 SWAPs each way and 19 two qubit gates. Press A
            ring and the same request drops to 7; press All to all and it is 1.
          </p>
        </Prose>

        <Rail>
          <Trap
            claim="SWAP is a fundamental gate, like CNOT."
            truth="It is a convenience built from three CNOTs, and hardware rarely has it natively. It is also the one two qubit gate in the chapter that never creates entanglement, which the table in part 10 makes explicit."
          />

          <Takeaway>
            Connectivity is part of the machine, and routing is part of the cost.
            A circuit diagram with a long CNOT in it is a request, not a
            description of what will happen.
          </Takeaway>
        </Rail>
        </Split>

        <Figure
          id="routing"
          label="The gate you wrote, and the gates that run"
          wide
          caption="Choose two qubits and a layout. On a line, distant qubits need SWAPs in and SWAPs back out, and the counter multiplies by three because each SWAP is three CNOTs. Switch to all to all and the same request costs one gate, which is what every textbook circuit quietly assumes."
        >
          <Routing />
        </Figure>

        <SelfCheck
          question="Two algorithms need the same number of gates, but one uses only neighbouring pairs. Which runs better?"
          answer="The neighbouring one, and often by a wide margin. The other one pays for routing in extra two qubit gates, each carrying the worst error rate on the chip, and in extra depth while the SWAPs happen. Designing circuits to match the hardware graph is a standard part of the work."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-wall') && (
      <Part
        id="part-wall"
        index={6}
        eyebrow="The other side of the same growth"
        title="Where a classical simulator stops"
        lede="How many qubits can an ordinary computer simulate? Superposition counted the amplitudes. This part puts them in bytes, which is where the number starts to mean something."
      >
        <Split>
        <Prose>
          <p>
            To simulate a quantum computer classically you store its state, and
            that means one complex number per amplitude. At double precision
            that is sixteen bytes each.
          </p>
          <MathText value="\text{memory} = 16 \cdot 2^n \text{ bytes}" display />
          <p>
            Twenty qubits is 17 megabytes and runs anywhere. Thirty is 17
            gigabytes, which is a well specified laptop with nothing else open.
            Forty is 18 terabytes, so a cluster. Fifty is 18 petabytes, far past
            the large supercomputer mark on the scale in Fig. 6.
          </p>
          <p>
            Notice how the wall arrives. Every qubit added doubles the bill, so
            there is no gradual slowdown to warn you. One qubit is the
            difference between comfortable and impossible.
          </p>
          <p>
            One honest qualification, because leaving it out is the most common
            overclaim in this field. This is the cost of a general state. Plenty
            of circuits never produce a general state and can be simulated at
            hundreds or thousands of qubits: anything built only from H, S,
            CNOT and the Pauli gates X, Y and Z, for instance, has a classical
            shortcut that skips the statevector entirely. Adding T, from{' '}
            <LessonLink id="single_gates" />, is what breaks the shortcut.
          </p>
          <p>
            So a qubit count on its own tells you nothing about whether a
            machine has done something hard. What matters is whether the circuit
            makes a state that has no shortcut.
          </p>
          <p>
            Feel the wall in Fig. 6. Press 30, 40 and 50 and read Memory to hold
            them: 17 GB, 18 TB, 18 PB. Then drag the slider from 30 to 31 and
            watch Adding one more qubit costs go from another 17 GB to another
            34 GB. Predict the cost of qubit 51 before you look.
          </p>
        </Prose>

        <Figure
          id="wall"
          label="Amplitudes, in bytes"
          caption="A logarithmic scale, because the linear one is unreadable after twenty qubits. Drag past the landmarks and watch the last row: whatever the machine you are picturing, the next qubit costs as much again as everything before it."
        >
          <SimulationWall />
        </Figure>
        </Split>

        <Row>
        <RealWorld title="What the record attempts actually do">
          <p>
            Simulations past about fifty qubits do not store the statevector.
            They use tensor network methods that track correlations instead of
            amplitudes, and they work well exactly when the circuit does not
            entangle very much. Several claimed quantum advantage results have
            been matched afterwards by better classical methods of this kind,
            which is a healthy sign of a field checking itself.
          </p>
        </RealWorld>

        <Takeaway>
          The exponential is real and it is not the whole story. Hard to
          simulate is a property of a circuit, not of a qubit count.
        </Takeaway>
        </Row>

        <SelfCheck
          question="A vendor announces a 60 qubit machine. What have you learned about whether it can beat a classical computer?"
          answer="Almost nothing. 60 qubits is 18 exabytes of statevector, so a general state is out of classical reach, but whether that machine produces general states depends on its circuit depth and its error rates. A shallow circuit on a noisy 60 qubit device is often easy to simulate."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-profile') && (
      <Part
        id="part-profile"
        index={7}
        eyebrow="Entanglement across a register"
        title="One bar per qubit, and what it misses"
        lede="On a register, which qubits are entangled, and with whom? On two qubits one number was enough. On a register you need one per qubit, and even that leaves something out."
      >
        <Split>
        <Prose>
          <p>
            <LessonLink id="entanglement" /> measured entanglement with a single number for a single
            pair. On a register there is no one number, so the useful reading is
            per qubit: how much of this qubit's description belongs to the
            register rather than to itself.
          </p>
          <p>
            The measure comes straight from Entanglement. A qubit with a state of
            its own has a Bloch vector of length 1. Half of a Bell pair has a
            vector of length 0. So one minus the length runs from 0 for a qubit
            that is entirely its own to 1 for one that is entirely shared.
          </p>
          <p>
            Two facts show up immediately in the figure. Single qubit gates
            never move a bar, however many you apply, which is part 03's pairing
            argument seen from the other side. And one two qubit gate lights
            exactly the two bars it touched, leaving the rest of the register
            alone.
          </p>
          <p>
            Now the limitation, which is more interesting than the measure. Two
            separate Bell pairs give four full bars. One four qubit GHZ state
            also gives four full bars. Those are completely different objects
            and this reading cannot tell them apart, because it compares each
            qubit against everything else at once and never against a particular
            partner.
          </p>
          <p>
            That is not a flaw in the choice of measure. Describing how
            entanglement is distributed across many qubits genuinely takes more
            than a list of numbers, and part 08 shows the smallest case where
            the difference matters.
          </p>
          <p>
            Watch it in Fig. 7. It opens on One Bell pair: q0 and q1 read 1.00,
            q2 and q3 read 0.00. Press A gate on every wire, press Back to the
            start, and step forward with Next gate: no bar moves. Then press
            Two Bell pairs, and before
            you press All four together, predict whether its bars will differ.
            They do not: every qubit reads 1.00 in both.
          </p>
        </Prose>

        <Figure
          id="profile"
          label="One bar per qubit, gate by gate"
          caption="Step through each circuit. The four single qubit gates leave every bar flat. One CNOT lights two bars and leaves the others untouched. Then compare the last two circuits: identical bars, and one is two separable pairs while the other is a single four qubit object."
        >
          <EntanglementProfile />
        </Figure>
        </Split>

        <Row>
        <Takeaway>
          A full bar means that qubit has no state of its own. It does not say
          who it is entangled with, and on more than two qubits that question
          has a real answer the bars cannot give.
        </Takeaway>

        <Trap
          claim="A register is either entangled or it is not."
          truth="Entanglement on many qubits has structure. Some qubits can be entangled while others sit out, the entangled ones can be grouped in different ways, and two states with identical per qubit readings can behave completely differently."
        />
        </Row>

        <SelfCheck
          question="A five qubit register shows full bars on q0, q1 and q2, and flat bars on q3 and q4. What do you know?"
          answer="q3 and q4 have states of their own, so they are not entangled with anything. q0, q1 and q2 are each entangled, and the only qubits left for them to share with are each other, so the entanglement lives among those three. The bars do not say how it is arranged among them. On a larger register they would not even say which qubits share it."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-ghzw') && (
      <Part
        id="part-ghzw"
        index={8}
        eyebrow="What three qubits add"
        title="GHZ and W: two kinds of entanglement"
        lede="Is entanglement on three qubits one thing? GHZ and W are both entangled on every qubit. Lose one qubit and only one of them keeps any entanglement."
      >
        <Split>
        <Prose>
          <p>
            On two qubits, entanglement is one number and there is nothing more
            to say. On three there is genuinely more than one kind, and the two
            examples below cannot be turned into one another by any amount of
            local work.
          </p>
          <MathText
            value="\begin{gathered} |\text{GHZ}\rangle = \tfrac{1}{\sqrt{2}}(|000\rangle + |111\rangle) \\ |W\rangle = \tfrac{1}{\sqrt{3}}(|001\rangle + |010\rangle + |100\rangle) \end{gathered}"
            display
          />
          <p>
            Both are entangled on every qubit: no qubit of either has a state of
            its own. They do not give the same per qubit bars from part 07. Every
            GHZ qubit reads 0 or 1 half the time, so its Bloch vector has length
            0 and its bar is full.
          </p>
          <p>
            Every W qubit reads 1 only one time in three. Its Bloch vector then
            points along z with length 2/3 − 1/3 = 1/3, the probability of 0
            minus the probability of 1, so its bar stands at two thirds. The
            bars alone are still not the test. The state √(2/3)|000⟩ + √(1/3)|111⟩
            also has every bar at two thirds, and it breaks the way GHZ does.
          </p>
          <p>
            Now lose a qubit, which on real hardware is the ordinary case rather
            than a thought experiment. Measure one qubit of the GHZ state and
            the other two are left in a product state, whichever way the
            measurement went. Every bit of the correlation was shared between
            all three at once, so removing one destroys it completely.
          </p>
          <p>
            Do the same to the W state and two times in three the remaining pair
            is a Bell state, fully entangled. The W state keeps its correlation
            in the pairs, so losing a qubit costs you a qubit rather than the
            whole thing.
          </p>
          <p>
            This is the smallest case of a fact that governs the rest of the
            track. Entanglement across many qubits has a shape, the shape
            decides how the state fails, and error correction is largely the
            business of choosing shapes that fail gracefully.
          </p>
          <p>
            Break both in Fig. 8, which measures q2. First predict: which state
            keeps a pair? With GHZ picked, press each q2 reads branch and read
            entanglement left: 0.00 both times. Press W: the q2 reads 0 branch,
            67% of the time, leaves entanglement 1.00, and the q2 reads 1
            branch leaves 0.00.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="ghzw"
            label="Measure one qubit, and see what is left"
            caption="Press either outcome and read the bottom line of the branch. GHZ leaves nothing, at either outcome. W leaves a maximally entangled pair two times in three, and the unlucky third is the case where the single 1 happened to be on the qubit you measured."
          >
            <GhzVsW />
          </Figure>

          <Takeaway>
            Entangled is not one property. GHZ shares one correlation among all
            its qubits and breaks completely when one is lost. W spreads it
            across pairs and keeps a Bell pair two times in three.
          </Takeaway>

          <RealWorld title="GHZ states are how machines are graded">
            <p>
              Preparing a large GHZ state and confirming it is genuinely entangled
              across all its qubits is a standard benchmark, precisely because it
              is so fragile: a single failure anywhere destroys it, so success
              says something about the whole device rather than about its best
              pair. Published records are in the tens of qubits.
            </p>
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="A three qubit state shows a bar of two thirds on every qubit. Is it a W state?"
          answer="Not necessarily. The W state gives those bars, but so does √(2/3)|000⟩ + √(1/3)|111⟩, which is a lopsided GHZ state. The bars measure how much each qubit shares with the rest, not how the sharing is arranged. The test that separates the two is losing a qubit and asking what is left, which is what the figure does."
        />
      </Part>
      )}

      {/* 09 */}
      {show('part-toffoli') && (
      <Part
        id="part-toffoli"
        index={9}
        eyebrow="Universality, made concrete"
        title="One and two qubit gates are enough"
        lede="What happens to a three qubit gate on a machine that only has one and two qubit gates? It is rebuilt from them, and here is the bill."
      >
        <Split lean>
        <Prose>
          <p>
            The Toffoli gate flips its target when both of its controls are 1.
            It is the workhorse of reversible arithmetic, and most quantum
            adders are built from it.
          </p>
          <p>
            Most machines do not have one. Their hardware offers gates on one
            qubit and gates on two, and nothing else, so a Toffoli in your
            circuit is a request that the compiler has to fill.
          </p>
          <p>
            It can, and that is the content of universality: a small set of
            gates reaches every operation there is. H, T and CNOT is enough for
            anything, to any accuracy you like. The claim is usually stated and
            left abstract, so the figure does one case in full.
          </p>
          <p>
            The bill is fifteen gates, six of them CNOTs. Watch the register
            while it runs and it passes through states no Toffoli would ever
            produce, and only the last gate brings it back in line.
          </p>
          <p>
            T is the phase gate that multiplies the |1⟩ amplitude by e<sup>iπ/4</sup>,{' '}
            an eighth of a turn, and T† is its inverse. The decomposition uses
            seven of them, four T and three T†.
          </p>
          <p>
            Count the T gates, because those are the expensive ones. Under error
            correction a T gate costs far more than a CNOT, often by orders of
            magnitude, so the T count of a circuit is the number quoted when
            people estimate what a fault tolerant algorithm will cost. That
            number starts here, with decompositions like this one.
          </p>
          <p>
            Fig. 9, below, opens with both controls at 1 and all fifteen gates
            applied: Where the register is now reads |111⟩, the same as one
            Toffoli. Press Back once and it reads |101⟩, a state one Toffoli
            never produces from this input. Predict how far back you must go
            before the register is not a basis state at all; by the fifth press
            it reads in a superposition, mid decomposition. Then read the
            table under it: Agree? says yes on all four control settings.
          </p>
        </Prose>

        <Rail>
          <Trap
            claim="A three qubit gate is three times the work of a one qubit gate."
            truth="It is fifteen gates. Six are CNOTs, the gate with the worst error rate on today's chips, and seven are T or T†, the gate that is costly under error correction. Costs do not add up the way the diagram suggests, which is why circuit depth after compilation is often many times the depth you wrote."
          />

          <Takeaway>
            Any gate can be built from a small set, and the building costs depth
            and T gates. That is why compilers exist and why gate counts in papers
            are so much larger than the algorithms that produced them.
          </Takeaway>
        </Rail>
        </Split>

        <Figure
          id="toffoli"
          label="One gate becomes fifteen"
          wide
          caption="Step through and watch the register leave the truth table and come back to it. The bottom table checks the decomposition against a single Toffoli on all four control settings, and the counters are the numbers a compiler would report."
        >
          <ToffoliBuild />
        </Figure>

        <SelfCheck
          question="Why does adding T to the gate set matter, when H and CNOT already do a lot?"
          answer="Because H and CNOT alone, with the other Clifford gates, are not universal and are efficiently simulable classically. T is what breaks out of that set. It is also, not by coincidence, the gate that is expensive to protect under error correction: the useful part and the costly part are the same gate."
        />
      </Part>
      )}

      {/* 10 */}
      {show('part-traps') && (
      <Part
        id="part-traps"
        index={10}
        eyebrow="The chapter on one page"
        title="Five gates on one input, and every claim"
        lede="Which of these two qubit gates actually entangle? Pick each gate in Fig. 10 and read Does it entangle?. Before you press SWAP, predict its answer from part 05. Then each claim of the chapter in a line, with what it rests on."
      >
        <Figure
          id="catalogue"
          label="Five circuits, one input"
          wide
          caption="The input is deliberately not a basis state, because several of these gates do nothing at all on |00⟩. Read the last row of the readout first: SWAP is a real two qubit gate that moves information across the register and entangles nothing."
        >
          <MultiGateTable />
        </Figure>

        <Split>
        <ProtocolRecap
          caption="The claims of this chapter, in part order."
          rows={RECAP}
        />

        <Rail>
          <Takeaway>
            A register is an address space, a circuit is a grid with a width and a
            depth, gates are cheap and amplitudes are not, and entanglement on
            many qubits has a structure that no single number captures.
          </Takeaway>

          <SelfCheck
            question="Which idea in this chapter is the one the rest of the curriculum leans on hardest?"
            answer="That |x⟩ is an address. Every algorithm ahead computes a function of the register read as a number: the Fourier transform transforms the index, Grover marks an index, and Shor computes a modular power of it. The rest of the chapter is about what it costs to do that on a real machine."
          />
        </Rail>
        </Split>

      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>You now have the register, the circuit and the machine. Everything after this is a particular arrangement of them with a particular purpose, starting with the next lesson, <LessonLink id="superdense_coding" />.</>}
        settled={[
          'Read a register as a binary address, with the bit order stated.',
          'Read a circuit diagram, and quote its width and depth.',
          'Say what a gate costs on n qubits, and why it is not the matrix size.',
          'Explain what routing costs on hardware that is not fully connected.',
          'Tell GHZ from W by what survives the loss of a qubit.',
          'Check that a Toffoli flips its target only when both controls are 1.',
        ]}
        deferred={[
          {
            k: 'Teleportation',
            v: <>Three qubits, a Bell pair, and two classical bits. It is <LessonLink id="quantum_teleportation" />, right after <LessonLink id="superdense_coding" />, and this chapter supplied every piece it needs.</>,
          },
          {
            k: 'Computing on the index',
            v: <>Everything here treated |x⟩ as an address and never did arithmetic on it. <LessonLink id="qft" /> and <LessonLink id="phase_estimation" /> are where that starts.</>,
          },
          {
            k: 'Error correction',
            v: 'Spreading one logical qubit across many physical ones, chosen so that a local failure damages a shape that can be repaired. Part 08 is the first hint of why the shape matters.',
          },
          {
            k: 'Better simulation',
            v: 'Tensor network methods track correlations instead of amplitudes and reach far past the wall in part 06, whenever a circuit does not entangle very much.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

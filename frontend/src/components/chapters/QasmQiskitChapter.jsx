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
  RealWorld,
  Trap,
  Takeaway,
  Worked,
  SelfCheck,
  ChapterExit,
  Split,
  Rail,
  CodeListing,
} from './Chapter.jsx'
import { useChapterPage } from './useChapterPage.js'
import QkLayers from './figures/QkLayers.jsx'
import QkQasmMap from './figures/QkQasmMap.jsx'
import QkBuild from './figures/QkBuild.jsx'
import QkEndian from './figures/QkEndian.jsx'
import QkShots from './figures/QkShots.jsx'
import QkSweep from './figures/QkSweep.jsx'
import QkRouting from './figures/QkRouting.jsx'
import LISTINGS from '../../lib/programming/qasmListings.json'
import './chapters.css'

/**
 * OpenQASM and Qiskit, the second lesson of QTM 05, Programming for Quantum
 * Technologies (AICTE syllabus lines: "Python, Julia and QASM"; "Toolboxes for
 * quantum technologies"; "Frameworks: Qiskit").
 *
 * A lab course, so every program the chapter shows is real: the code and the
 * output printed beside it come from lib/programming/qasmListings.json, which
 * backend/tests/test_qasm_listings.py re-runs in the sandboxed worker. The
 * numbers the prose works out by hand come from lib/programming/qasm.js, and
 * the chapter test pins them.
 *
 * Nine parts on four pages:
 *
 *  - 01 an intermediate representation, and why OpenQASM exists.
 *  - 02 OpenQASM 2, line by line, for a Bell circuit.
 *  - 03 OpenQASM 3: types, measurement as assignment, classical control.
 *  - 04 the same circuit in Qiskit; drawing, dumps and loads.
 *  - 05 exact probabilities with Statevector; Qiskit's bit order.
 *  - 06 shots with Aer, seeds, and the spread of a count.
 *  - 07 parameters and a sweep: P(0) = cos²(θ/2) after Rx(θ).
 *  - 08 transpiling to a device: basis gates, a coupling map, routing.
 *  - 09 the chapter on one page.
 *
 * Follows the OpenQASM 2 paper (Cross, Bishop, Smolin and Gambetta 2017), the
 * OpenQASM 3 paper (Cross et al., ACM TQC 2022), the Qiskit paper
 * (Javadi-Abhari et al. 2024) and the Qiskit documentation.
 */

const FIGURES = ['layers', 'qasmmap', 'build', 'endian', 'shots', 'sweep', 'routing']

const L = LISTINGS

const RECORD = [
  { k: 'Assumes', v: <>Python from <LessonLink id="python_and_algorithms" />, two-qubit states from <LessonLink id="tensor_products" />, and the error bar on a frequency from <LessonLink id="probability_for_quantum" />. The gates used are defined where they appear.</> },
  { k: 'Figures', v: '7, each drawn from the lesson’s own module' },
  { k: 'Practice', v: 'Eight worked examples, eleven programs with their real output, one self check per part' },
  { k: 'Ends with', v: 'A code lab of five programs and a knowledge check' },
]

const RECAP = [
  { claim: 'OpenQASM is an intermediate representation: a plain text form of a circuit that many tools write and many devices read.', rests: 'With 4 front ends and 5 back ends, a shared format needs 9 converters instead of 20 (Fig. 1).' },
  { claim: 'An OpenQASM 2 program is a version line, an include, registers, then one statement per gate, barrier or measurement.', rests: 'The Bell program has 9 lines, of which 5 are operations (Fig. 2).' },
  { claim: 'OpenQASM 3 adds types, measurement written as an assignment, classical control and gate modifiers.', rests: 'qasm3.dumps prints c[0] = measure q[0]; for the same circuit.' },
  { claim: 'A QuantumCircuit is a list of instructions. qasm2.dumps turns it into text and qasm2.loads turns the text back into an equal circuit.', rests: 'The round trip printed True, with the same counts (Fig. 3).' },
  { claim: 'Qiskit labels are little-endian: qubit 0 is the rightmost digit.', rests: 'X on qubit 0 of two prints 01 (Fig. 4).' },
  { claim: 'Shots give counts that spread by √(N p (1 − p)) around N p; a seed makes a run repeatable.', rests: '1,000 fair shots: spread 15.8. Seeds 1, 2, 3 gave 482, 514, 497 (Fig. 5).' },
  { claim: 'A Parameter lets one circuit stand for many; binding a value gives an ordinary circuit.', rests: 'Rx(θ): P(0) = cos²(θ/2) gives 1, 0.75, 0.5, 0 at 0, π/3, π/2, π (Fig. 6).' },
  { claim: 'Transpiling rewrites a circuit into a device’s gates and links. A CX between qubits that are not neighbours costs a SWAP, three more CX.', rests: 'The fan GHZ went from 2 CX to 5 and depth 3 to 8; the chain needs no SWAP (Fig. 7).' },
]

export default function QasmQiskitChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('qasm_and_qiskit', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="qasm_and_qiskit"
        title="OpenQASM and Qiskit"
        lede="A quantum circuit has to be written down before anything can run it. This lesson teaches the two forms you will meet most: OpenQASM, the plain text that tools pass between them, and Qiskit, the Python library that builds, simulates and compiles circuits. Every program shown here was run, and its output is printed beside it."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Read and write a short OpenQASM 2 program, and say what OpenQASM 3 changes.</li>
            <li>Build a circuit in Qiskit, draw it, and turn it into OpenQASM and back.</li>
            <li>Read a Qiskit outcome label the right way round.</li>
            <li>Get exact probabilities, and seeded counts from shots, and judge how far counts may wander.</li>
            <li>Sweep a circuit parameter.</li>
            <li>Transpile a circuit for a device and explain what the extra gates are.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-ir') && (
      <Part
        id="part-ir"
        index={1}
        eyebrow="Why OpenQASM exists"
        title="A circuit needs a written form that every tool can read"
        lede="Between the program you write and the pulses a device plays sits a plain text description of the circuit. That text is OpenQASM."
      >
        <Split>
        <Prose>
          <p>
            A quantum program passes through several forms before it runs. You
            write Python. The library builds a circuit object in memory. A
            compiler rewrites the circuit into the gates a particular device
            has. The device&apos;s electronics turn those gates into microwave
            or laser pulses.
          </p>
          <p>
            An intermediate representation is a form of the program that sits
            between the language a person writes and the instructions a machine
            runs. It is precise enough for a machine to act on and simple
            enough for many tools to produce.
          </p>
          <p>
            OpenQASM, short for Open Quantum Assembly Language, is the most
            widely used intermediate representation for circuits. It was
            published by IBM researchers in 2017 (version 2) and extended in
            2022 (version 3). It is plain text, one gate per line.
          </p>
          <p>
            The reason it matters is counting. Suppose there are several
            libraries that build circuits (front ends) and several simulators
            and devices that run them (back ends). Without a shared format,
            every front end needs its own converter to every back end. With
            one, each tool needs a single converter: to the shared format, or
            from it. Fig. 1 shows one Bell circuit at each layer.
          </p>
        </Prose>

        <Figure
          id="layers"
          label="One circuit, five layers"
          caption="Each box is one form of the same two-gate Bell circuit, from the Python you write (top) to the pulses a device plays (bottom). Choose a layer to see the circuit written at that level. OpenQASM is the middle layer: the tools above can write it, and the tools below can read it. The transpiled layer has replaced h by three gates the device has."
        >
          <QkLayers />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Converters with and without a shared format"
          question="Four libraries build circuits and five back ends run them. How many converters are needed if each library talks to each back end directly? How many with a shared text format?"
          steps={[
            { do: 'Directly: 4 × 5 = 20 converters.', why: 'One for every pair of a library and a back end.' },
            { do: 'Shared format: 4 + 5 = 9 converters.', why: 'Each library writes the format once; each back end reads it once.' },
            { do: 'A sixth back end adds 1 converter, not 4.', why: 'It only has to read the shared format.' },
          ]}
          answer={<p>20 against 9, and the gap grows with every new tool. That is why a plain text circuit format exists.</p>}
        />

        <Rail>
          <Takeaway>
            OpenQASM is a plain text form of a circuit, one gate per line. It
            sits between the libraries that build circuits and the simulators
            and devices that run them.
          </Takeaway>

          <Trap
            claim="OpenQASM is the language you write quantum algorithms in."
            truth="You can, but you rarely do. It is a low-level description of one fixed circuit. Most programs are written in a library such as Qiskit, which generates the OpenQASM for you."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="In Fig. 1, at which layer does the circuit first contain gates the device has, rather than the gates you wrote?"
          answer="The transpiled text. The Python, the circuit object and the OpenQASM all still say h. The transpiled layer writes it as rz, sx, rz, which the device can run."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-qasm2') && (
      <Part
        id="part-qasm2"
        index={2}
        eyebrow="OpenQASM 2"
        title="Reading a program line by line"
        lede="An OpenQASM 2 program declares its registers, then lists one operation per statement, each ending in a semicolon."
      >
        <Split>
        <Prose>
          <p>
            The program in Fig. 2 makes a Bell state and measures it. It uses
            two gates. The Hadamard gate, h, turns |0⟩ into an equal
            superposition of |0⟩ and |1⟩. The controlled NOT, cx, flips its
            second qubit (the target) when its first qubit (the control) is 1.
            Together they make (|00⟩ + |11⟩)/√2, a state whose two qubits are
            always read the same.
          </p>
          <p>
            The first line names the language version. The include line loads
            qelib1.inc, the standard library that defines h, cx and the other
            common gates. Then come the registers. A register is a numbered
            group of bits: qreg declares qubits, creg declares classical bits
            that will hold measurement results. Every qubit starts in |0⟩.
          </p>
          <p>
            After that, each statement is one operation, applied to register
            entries written as q[0] or c[1]. A barrier is an instruction to the
            compiler: it changes no state, and it stops gates being moved from
            one side of it to the other. measure q[0] -&gt; c[0]; reads qubit 0
            and writes the result into bit 0.
          </p>
          <p>
            A program is only text, so a library can read it. The listing below
            hands the same program to Qiskit&apos;s qasm2.loads, which builds a
            circuit object, then prints its size and what it contains.
          </p>
        </Prose>

        <Figure
          id="qasmmap"
          label="The Bell program, one line at a time"
          caption="Left: the nine lines of the program. Right: the circuit they describe, qubit 0 on top. Choose a line. Operations light up their element in the circuit, in the order written. The first four lines set things up and draw nothing. Notice that cx names its control first."
        >
          <QkQasmMap />
        </Figure>
        </Split>

        <Split>
        <Prose>
          <p>
            qasm2.loads returns a circuit with 2 qubits and 2 classical bits.
            <code>count_ops</code> lists each kind of operation and how many times it
            appears: two measurements, one h, one cx and one barrier. These
            are the five operation lines of the program.
          </p>
          <p>
            The reverse direction exists too: a circuit object can be printed
            as OpenQASM. Part 04 shows it, and shows that the text comes back as
            the same circuit.
          </p>
        </Prose>

        <CodeListing title={L.bell_qasm2.title} code={L.bell_qasm2.code} output={L.bell_qasm2.output} />
        </Split>

        <Split lean>
        <Worked
          title="Write a program from a description"
          question="Write OpenQASM 2 for two qubits and two bits that flips qubit 1 with x and measures only qubit 1, into bit 1."
          steps={[
            { do: 'OPENQASM 2.0; and include "qelib1.inc";', why: 'Every program starts with the version and the gate library.' },
            { do: 'qreg q[2]; and creg c[2];', why: 'Two qubits and two bits, as asked.' },
            { do: 'x q[1];', why: 'The gate, then the register entry it acts on.' },
            { do: 'measure q[1] -> c[1];', why: 'The qubit, an arrow, then the bit that receives the result.' },
          ]}
          answer={<p>Six statements. Bit 0 is never written, so it stays 0, and bit 1 always reads 1.</p>}
        />

        <Rail>
          <Takeaway>
            Version line, include, qreg and creg, then one operation per
            statement. Every statement ends in a semicolon, and cx names its
            control first.
          </Takeaway>

          <Trap
            claim="cx q[1],q[0]; is the same gate as cx q[0],q[1];"
            truth="No. The first entry is the control and the second the target. Swapping them makes qubit 0 flip when qubit 1 is 1, which is a different operation."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="The Bell program has nine lines. How many of them change the state of a qubit?"
          answer="Four: h, cx and the two measurements. The version, include and register lines set things up, and the barrier only guides the compiler."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-qasm3') && (
      <Part
        id="part-qasm3"
        index={3}
        eyebrow="OpenQASM 3"
        title="What version 3 adds"
        lede="Version 3 keeps the idea of one operation per line, and adds what a real experiment needs: types, decisions made during the run, and timing."
      >
        <Split>
        <Prose>
          <p>
            The listing prints the same Bell circuit with Qiskit&apos;s
            OpenQASM 3 exporter, qasm3.dumps. Four things differ from version 2.
          </p>
          <p>
            The version line says 3.0, and the gate library is stdgates.inc.
            Registers become typed variables: qubit[2] q; declares two qubits
            and bit[2] c; two bits. A measurement is written as an assignment,
            c[0] = measure q[0];, the way a value is stored in a variable in
            most programming languages.
          </p>
          <p>
            Version 3 also adds classical control: a statement such as
            if (c[0]) x q[1]; applies a gate only when a measured bit is 1, while
            the circuit is still running. That is what teleportation and error
            correction need. It adds loops, gate modifiers (ctrl @ to add a
            control to any gate, inv @ for the inverse, pow(2) @ to repeat it),
            and timing, such as a delay of a given number of nanoseconds.
          </p>
          <p>
            Many tools still read only version 2. The Sandbox imports OpenQASM 2,
            and that is the form this site sends to IBM devices. So both
            versions are worth reading.
          </p>
        </Prose>

        <CodeListing title={L.bell_qasm3.title} code={L.bell_qasm3.code} output={L.bell_qasm3.output} />
        </Split>

        <Split lean>
        <Worked
          title="Translate two measurements"
          question="Rewrite measure q[0] -> c[0]; and measure q[1] -> c[1]; in OpenQASM 3, and declare the registers."
          steps={[
            { do: 'qubit[2] q; and bit[2] c;', why: 'Registers are typed variables in version 3.' },
            { do: 'c[0] = measure q[0];', why: 'The bit on the left receives the result, as in an assignment.' },
            { do: 'c[1] = measure q[1];', why: 'The same for the second pair.' },
          ]}
          answer={<p>The arrow form becomes an assignment, and the target moves to the left.</p>}
        />

        <Rail>
          <Takeaway>
            OpenQASM 3: qubit and bit types, c[0] = measure q[0];, classical
            if, loops, gate modifiers and timing. Many tools still read only
            version 2.
          </Takeaway>

          <Trap
            claim="A version 2 reader can run a version 3 file."
            truth="Not in general. The version line, the register syntax and the measurement syntax all differ. A tool reads the version it supports, and Qiskit has separate qasm2 and qasm3 modules."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Which OpenQASM 3 feature lets a circuit apply X to qubit 1 only when qubit 0 was measured as 1?"
          answer="Classical control: if (c[0]) x q[1]; after c[0] = measure q[0];. The decision is made during the run, which version 2 cannot express in general."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-qiskit') && (
      <Part
        id="part-qiskit"
        index={4}
        eyebrow="Qiskit"
        title="Building the circuit in Python"
        lede="In Qiskit a circuit is a Python object. Each method call appends one instruction to it."
      >
        <Split>
        <Prose>
          <p>
            Qiskit is IBM&apos;s open-source Python library for quantum
            circuits. QuantumCircuit(2, 2) creates a circuit with 2 qubits and
            2 classical bits. Qubits and bits are numbered from 0, as Python
            lists are.
          </p>
          <p>
            Each method appends one instruction: qc.h(0) a Hadamard on qubit 0,
            qc.cx(0, 1) a CNOT with control 0 and target 1, qc.barrier() a
            barrier on every qubit, and qc.measure([0, 1], [0, 1]) a measurement
            of qubit 0 into bit 0 and qubit 1 into bit 1. The arguments are the
            same numbers the OpenQASM text writes in brackets.
          </p>
          <p>
            qasm2.dumps(qc) prints the circuit as OpenQASM 2. The listing shows
            that it is, line for line, the program of part 02.
          </p>
        </Prose>

        <CodeListing title={L.bell_qiskit.title} code={L.bell_qiskit.code} output={L.bell_qiskit.output} />
        </Split>

        <Split>
        <Prose>
          <p>
            Inside the object the circuit is a list of instructions, in the
            order they were appended. Fig. 3 builds that list one call at a
            time and prints, after each call, the OpenQASM that dumps would
            produce.
          </p>
          <p>
            Two numbers describe a circuit&apos;s size. qc.size() counts its
            operations. qc.depth() counts its layers: operations on different
            qubits can happen at the same time, so they share a layer. The Bell
            circuit with its two measurements has size 4 and depth 3: h, then
            cx, then both measurements together.
          </p>
          <p>
            The reverse of dumps is qasm2.loads. Text printed by dumps and read
            back by loads gives a circuit equal to the original, which is how a
            circuit travels between tools.
          </p>
        </Prose>

        <Figure
          id="build"
          label="A circuit is a list of instructions"
          caption="Press the method calls in any order. Each press appends one instruction: the drawing grows by a column and the printed OpenQASM by a line. The readout gives the depth and the operation counts Qiskit would report. The Bell button rebuilds h, cx and the two measurements: depth 3."
        >
          <QkBuild />
        </Figure>
        </Split>

        <Split>
        <Prose>
          <p>
            The first listing beside makes the round trip and compares. back ==
            qc prints True: the circuit read back from the text is equal to the
            one that was printed. The barrier is left out of this circuit, so
            <code>count_ops</code> lists only h, cx and the measurements.
          </p>
          <p>
            The second draws the circuit as text, qubit 0 on the top wire, and
            prints its size and depth: 4 operations in 3 layers. The double
            line at the bottom is the classical register, and the numbers under
            it say which bit each measurement writes.
          </p>
        </Prose>

        <Rail>
          <CodeListing title={L.roundtrip.title} code={L.roundtrip.code} output={L.roundtrip.output} />
          <CodeListing title={L.bell_draw.title} code={L.bell_draw.code} output={L.bell_draw.output} />
        </Rail>
        </Split>

        <Split lean>
        <Worked
          title="Depth by layers"
          question="A two-qubit circuit is qc.h(0), qc.x(1), qc.cx(0, 1), qc.measure(0, 0), qc.measure(1, 1). What are its size and depth?"
          steps={[
            { do: 'Size: 5 operations.', why: 'Count every instruction.' },
            { do: 'Layer 1: h on qubit 0 and x on qubit 1.', why: 'They touch different qubits, so they run together.' },
            { do: 'Layer 2: cx. Layer 3: both measurements.', why: 'cx needs both qubits free; the measurements then touch different qubits.' },
          ]}
          answer={<p>Size 5, depth 3. Adding x on the other qubit made the circuit bigger but not deeper.</p>}
        />

        <Rail>
          <Takeaway>
            QuantumCircuit(n, m), one method per instruction. qasm2.dumps
            prints OpenQASM; qasm2.loads reads it back into an equal circuit.
            size counts operations, depth counts layers.
          </Takeaway>

          <Trap
            claim="qc.draw() shows the state the circuit makes."
            truth="It shows the operations, not the result. To learn what the circuit does you simulate it, as part 05 does."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="You write qc = QuantumCircuit(3) and call qc.h(0), qc.h(1), qc.h(2). What are its size and depth?"
          answer="Size 3 and depth 1. The three Hadamards act on different qubits, so they share one layer."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-statevector') && (
      <Part
        id="part-statevector"
        index={5}
        eyebrow="Exact simulation"
        title="Probabilities, and which digit is which qubit"
        lede="A small circuit can be simulated exactly: the state is a list of amplitudes, and the probabilities follow from it."
      >
        <Split>
        <Prose>
          <p>
            <code>Statevector.from_instruction(qc)</code> runs the circuit on a list of
            2<sup>n</sup> complex amplitudes, one per basis state, starting from
            all zeros. The circuit must have no measurements, because a
            statevector describes the state before anything is read.
          </p>
          <p>
            <code>probabilities_dict()</code> squares the size of each amplitude (the Born
            rule) and returns the nonzero ones, keyed by a label such as 00 or
            11. For the Bell circuit the result is exact: 00 and 11, each with
            probability 0.5, and nothing else. No randomness is involved.
          </p>
          <p>
            Exact simulation is only possible for small circuits. Each added
            qubit doubles the list: 30 qubits need about a billion amplitudes.
            The <LessonLink id="python_and_algorithms" /> lesson builds this
            kind of simulator in numpy.
          </p>
        </Prose>

        <CodeListing title={L.statevector.title} code={L.statevector.code} output={L.statevector.output} />
        </Split>

        <Split>
        <Prose>
          <p>
            A label lists one digit per qubit, and the order needs care. Qiskit
            writes qubit 0 as the rightmost digit and the highest-numbered qubit
            as the leftmost. This order is called little-endian: the
            lowest-numbered qubit is the least significant bit of the label, read
            as a binary number.
          </p>
          <p>
            The listing beside flips only qubit 0 of two and prints 01, not 10.
            <LessonLink id="tensor_products" /> met both orders: textbooks write
            the first qubit on the left, Qiskit on the right. Neither order is
            wrong, but mixing them is the most common mistake in reading Qiskit
            output. Fig. 4 lets you
            flip each qubit and watch which digit changes.
          </p>
        </Prose>

        <Figure
          id="endian"
          label="Qubit 0 is the rightmost digit"
          caption="Choose two or three qubits, and the qubit an X gate acts on. The one outcome the circuit gives is shown digit by digit, with each digit's qubit written under it. However many qubits there are, qubit 0 is the last digit on the right."
        >
          <QkEndian />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Reading a three-qubit label"
          question="A three-qubit Qiskit circuit gives the outcome 110. What did each qubit read? Which label does X on qubit 1 alone give?"
          steps={[
            { do: 'Read 110 from the right: qubit 0 is 0, qubit 1 is 1, qubit 2 is 1.', why: 'The rightmost digit is qubit 0.' },
            { do: 'X on qubit 1 alone sets only the middle digit: 010.', why: 'Qubit 1 is the second digit from the right.' },
          ]}
          answer={<p>110 means qubits 1 and 2 read 1 and qubit 0 read 0. X on qubit 1 gives 010.</p>}
        />

        <Rail>
          <CodeListing title={L.endian.title} code={L.endian.code} output={L.endian.output} />

          <Takeaway>
            Statevector gives exact probabilities for a circuit without
            measurements. Labels are little-endian: qubit 0 is the rightmost
            digit.
          </Takeaway>

          <Trap
            claim="The outcome 01 means qubit 0 read 0 and qubit 1 read 1."
            truth="In Qiskit it is the reverse: qubit 0 is the rightmost digit, so 01 means qubit 0 read 1 and qubit 1 read 0."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A four-qubit Qiskit circuit applies X to qubits 0 and 3 only. Which label does it give?"
          answer="1001. Qubit 3 is the leftmost digit and qubit 0 the rightmost. This label reads the same either way, which is why a test circuit should flip just one qubit."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-shots') && (
      <Part
        id="part-shots"
        index={6}
        eyebrow="Shots"
        title="Counts from a simulated run, and how far they wander"
        lede="A device returns counts, not probabilities. A shot simulator imitates that, and a seed makes its randomness repeatable."
      >
        <Split>
        <Prose>
          <p>
            A shot is one run of the circuit that ends in a measured bit
            string. Qiskit Aer is a fast simulator that runs many shots and
            returns counts: how many shots gave each outcome. The circuit
            needs its measurements, since counts are what measurements produce.
          </p>
          <p>
            <code>AerSimulator(seed_simulator=7)</code> fixes the starting point of the
            simulator&apos;s random numbers. The same seed gives the same counts
            every time, so a result can be checked and shared. A different seed
            gives a different run. In the Compiler and the code lab,
            <code>show_counts(counts)</code> draws the counts as a bar chart.
          </p>
          <p>
            The listing gives 489 and 511 for 1,000 shots of the Bell circuit.
            Neither is 500, and neither should be expected to be. The count of
            an outcome with probability p in N shots spreads around N p by
          </p>
          <MathText value="\sigma \;=\; \sqrt{N\,p\,(1 - p)}" display />
          <p>
            For N = 1,000 and p = 0.5 that is 15.8. Most runs land within two
            spreads of 500, from 468 to 532. Dividing by N gives the standard
            error of a frequency from <LessonLink id="probability_for_quantum" />:
            0.0158.
          </p>
        </Prose>

        <CodeListing title={L.shots.title} code={L.shots.code} output={L.shots.output} />
        </Split>

        <Split>
        <Prose>
          <p>
            The second listing measures one qubit after a Hadamard, a fair coin,
            with three different seeds. The counts of 0 are 482, 514 and 497.
            All three are inside the band of two spreads. Fig. 5 plots them.
          </p>
          <p>
            This is the yardstick for any count. A difference of 20 from the
            expected count at 1,000 shots is normal. A difference of 100 is more
            than six spreads, and points to a mistake in the circuit or, on a
            device, to noise.
          </p>
        </Prose>

        <Figure
          id="shots"
          label="Three seeds, one fair coin"
          caption="Each dot is the count of 0 in one run of 1,000 shots of a fair coin, with seeds 1, 2 and 3. The dashed line is the expected 500 and the shaded band is 500 plus or minus a chosen number of spreads, where one spread is 15.8. At two spreads, 468 to 532, all three runs are inside."
        >
          <QkShots />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Is 489 a normal count?"
          question="The Bell circuit gave 489 for 00 in 1,000 shots. Is that consistent with probability 0.5? What frequency would you report?"
          steps={[
            { do: 'Spread: √(1000 × 0.5 × 0.5) = 15.8.', why: 'σ = √(N p (1 − p)).' },
            { do: '|489 − 500| = 11, which is 0.7 spreads.', why: 'Compare the gap with the spread.' },
            { do: 'Frequency 0.489 ± 0.032.', why: 'Divide the count and two spreads by N.' },
          ]}
          answer={<p>11 counts is well inside the normal scatter. Report 0.489 ± 0.032, which contains 0.5.</p>}
        />

        <Rail>
          <CodeListing title={L.shots_noise.title} code={L.shots_noise.code} output={L.shots_noise.output} />

          <Takeaway>
            Aer turns a circuit into counts. A seed makes a run repeatable. A
            count spreads by √(N p (1 − p)): 15.8 at 1,000 fair shots.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="You need the spread of the count of a fair outcome to be about 50. How many shots?"
          answer="√(N × 0.25) = 50 gives N = 10,000. The spread of the count grows as √N, while the spread of the frequency, 50/10,000 = 0.005, falls."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-parameters') && (
      <Part
        id="part-parameters"
        index={7}
        eyebrow="Parameters"
        title="One circuit for many angles"
        lede="A Parameter is a named placeholder for a number. Binding a value to it gives an ordinary circuit."
      >
        <Split>
        <Prose>
          <p>
            Many algorithms run the same circuit with different angles.
            Parameter(&quot;θ&quot;) creates a placeholder, and qc.rx(theta, 0)
            uses it as the angle of a rotation. The circuit is built once.
          </p>
          <p>
            Rx(θ) rotates a qubit about the x axis of the Bloch sphere by the
            angle θ. Starting from |0⟩, the probability of reading 0 afterwards
            is
          </p>
          <MathText value="P(0) \;=\; \cos^2\!\left(\tfrac{\theta}{2}\right)" display />
          <p>
            <code>qc.assign_parameters(&#123;theta: value&#125;)</code> returns a copy with the
            number in place of the placeholder. The listing binds four values
            and prints P(0) for each: 1 at θ = 0, 0.75 at π/3, 0.5 at π/2 and 0
            at π. A loop over values like this is called a parameter sweep.
          </p>
          <p>
            Variational algorithms such as VQE and QAOA are built on it: a
            classical optimiser picks the next values, the circuit is run with
            them, and the loop repeats. The compiler can prepare the circuit
            once and only change the numbers.
          </p>
        </Prose>

        <Figure
          id="sweep"
          label="P(0) after Rx(θ)"
          caption="The curve is cos²(θ/2) for θ from 0 to 2π. The four small dots are the values the listing beside prints: 1, 0.75, 0.5 and 0 at θ = 0, π/3, π/2 and π. Drag θ and the cyan marker moves along the curve, as binding a new value to the same parameter does."
        >
          <QkSweep />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The angle for a chosen probability"
          question="Which θ makes P(0) = 0.9 after Rx(θ)?"
          steps={[
            { do: 'cos²(θ/2) = 0.9, so cos(θ/2) = √0.9 = 0.9487.', why: 'Take the square root; θ between 0 and π keeps it positive.' },
            { do: 'θ/2 = arccos(0.9487) = 0.3218.', why: 'Invert the cosine.' },
            { do: 'θ = 0.6435 rad, about 36.9°.', why: 'Double it.' },
          ]}
          answer={<p>θ = 2 arccos(√0.9) = 0.6435 rad. Binding that value to the same circuit gives P(0) = 0.9.</p>}
        />

        <Rail>
          <CodeListing title={L.sweep.title} code={L.sweep.code} output={L.sweep.output} />

          <Takeaway>
            Parameter makes a placeholder, <code>assign_parameters</code> binds a value.
            Rx(θ) on |0⟩ gives P(0) = cos²(θ/2).
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="Which θ between 0 and π gives P(0) = P(1)?"
          answer="θ = π/2. P(0) = cos²(π/4) = 0.5, so P(1) = 0.5 as well."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-transpile') && (
      <Part
        id="part-transpile"
        index={8}
        eyebrow="Transpiling"
        title="Rewriting a circuit for a device"
        lede="A device runs only its own gates, and only between qubits that are wired together. Transpiling rewrites a circuit to fit."
      >
        <Split>
        <Prose>
          <p>
            A device has a basis gate set: the few gates its hardware runs.
            IBM&apos;s devices use rz, sx, x and a two-qubit gate. Any other
            gate must be rewritten in those. For example h becomes rz(π/2), sx,
            rz(π/2), equal up to a global phase, which no measurement can see.
          </p>
          <p>
            A device also has a coupling map: the list of qubit pairs that can
            share a two-qubit gate. On many devices only neighbours are linked.
            A CX between qubits that are not linked needs a SWAP, which
            exchanges the states of two neighbours and costs three CX. Adding
            SWAPs so that every two-qubit gate is between neighbours is called
            routing.
          </p>
          <p>
            <code>transpile(qc, basis_gates=..., coupling_map=...)</code> does both, then
            simplifies. The listing transpiles a three-qubit GHZ circuit, h(0),
            cx(0, 1), cx(0, 2), onto a line of qubits 0, 1, 2, keeping each
            qubit in place. cx(0, 2) is not between neighbours, so a SWAP is
            added: the CX count goes from 2 to 5 and the depth from 3 to 8.
            The h became two rz and one sx.
          </p>
          <p>
            Fig. 7 shows the same GHZ state written as a chain, cx(0, 1) then
            cx(1, 2). Every CX is between neighbours, and nothing is added. The{' '}
            <LessonLink id="transpilation_and_routing" /> lesson covers routing
            in depth, and <LessonLink id="gate_decomposition" /> covers how any
            gate is rewritten in a basis set.
          </p>
        </Prose>

        <Figure
          id="routing"
          label="Routing on a line of three qubits"
          caption="Top: the device, qubits 0, 1 and 2 in a line. Only neighbours are linked. Bottom: the circuit as written. Choose the fan or the chain. The fan's cx(0, 2) asks for a link that is not there (dashed), so one SWAP, three CX, is added: 5 CX in all. The chain uses only existing links and keeps 2 CX."
        >
          <QkRouting />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The cost of a longer jump"
          question="On a line of four qubits, 0, 1, 2, 3, a circuit has one cx(0, 3). In the simple routing of Fig. 7, how many CX does it become?"
          steps={[
            { do: 'Qubits 0 and 3 are 3 apart, so 2 SWAPs make them neighbours.', why: 'Each SWAP moves a state one step along the line.' },
            { do: '2 SWAPs cost 2 × 3 = 6 CX.', why: 'A SWAP is three CX.' },
            { do: 'Add the CX itself: 7.', why: 'The original gate still runs.' },
          ]}
          answer={<p>One written CX becomes 7. On hardware every CX adds error, so where qubits sit matters.</p>}
        />

        <Rail>
          <CodeListing title={L.transpile.title} code={L.transpile.code} output={L.transpile.output} />

          <Takeaway>
            Transpiling rewrites gates into the device&apos;s basis set and adds
            SWAPs for missing links. Each SWAP is three CX, so write two-qubit
            gates between neighbours when you can.
          </Takeaway>

          <RealWorld title="From here to a real device">
            The Compiler hands the last circuit a program builds to the{' '}
            <Link to="/sandbox" className="lesson-link">Sandbox</Link> as
            OpenQASM 2, and the Sandbox can send a small circuit to an IBM
            device. The <LessonLink id="running_on_hardware" /> lesson compares
            what a device returns with the noiseless prediction.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Why did the transpiled GHZ circuit keep only 2 rz and 1 sx when it started with an h?"
          answer="h is not in the basis set rz, sx, x, cx, so it was rewritten as rz(π/2), sx, rz(π/2). That is the two rz and one sx in the count."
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
        lede="Eight claims, each next to the program or the figure that supports it."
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
            Write the circuit in Qiskit, print it as OpenQASM to share it,
            simulate it exactly or with seeded shots, read labels from the
            right, and transpile it before it meets a device.
          </Takeaway>

          <SelfCheck
            question="A two-qubit Qiskit run returns {'10': 1000}. Which qubit read 1?"
            answer="Qubit 1. The rightmost digit is qubit 0, which read 0; the left digit is qubit 1."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The code lab below has five short programs to finish and run on the server: an OpenQASM file, bit order, seeded shots, a parameter, and a circuit routed onto a line of qubits. Any of them opens in the <Link to="/compiler" className="lesson-link">Compiler</Link>. Next in the course is <LessonLink id="qutip_simulations" />, which simulates the physics under the gates.</>}
        settled={[
          'Read and write an OpenQASM 2 program, and the OpenQASM 3 differences.',
          'Build, draw and size a QuantumCircuit, and round trip it through text.',
          'Get exact probabilities, and read labels with qubit 0 on the right.',
          'Run seeded shots and judge a count against √(N p (1 − p)).',
          'Bind parameters and sweep them.',
          'Transpile for a device and count what routing adds.',
        ]}
        deferred={[
          {
            k: 'Other frameworks',
            v: <>The same circuits in Cirq and PennyLane, and gradients of a circuit, are in <LessonLink id="cirq_and_pennylane" />.</>,
          },
          {
            k: 'Noise',
            v: <>Every run here is noiseless. <LessonLink id="running_on_hardware" /> adds a device&apos;s errors and compares.</>,
          },
          {
            k: 'Further reading',
            v: 'A. W. Cross, L. S. Bishop, J. A. Smolin and J. M. Gambetta, Open Quantum Assembly Language, arXiv:1707.03429 (2017). A. W. Cross et al., OpenQASM 3: A Broader and Deeper Quantum Assembly Language, ACM Transactions on Quantum Computing 3, 12 (2022). A. Javadi-Abhari et al., Quantum computing with Qiskit, arXiv:2405.08810 (2024). The Qiskit documentation, docs.quantum.ibm.com, and the Qiskit Textbook.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

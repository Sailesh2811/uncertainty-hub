import Choice from '../player/Choice'
import { BuildPair, BuildThree, NameParts, OpenSandbox, StepThrough, TwoDiagrams } from './YourFirstCircuitWidgets'

// Q-Path chapter 22: your first circuit. The first chapter of unit 6, for a
// reader who has finished units 1 to 5. The arc: a circuit is the drawing
// every tool uses for a program of gates, so first name its parts (a wire
// is a qubit, a box is a gate, the dot and plus are a CNOT, a meter is a
// measurement); read it left to right as time; read the agreeing pair off a
// diagram; build it here with the drawing following each press; then build
// the same thing in the Sandbox, the site's own circuit tool, and check the
// histogram against the counts the reader already knows; extend it to three
// qubits; and learn that Export turns the drawing into OpenQASM, the text
// form the next chapter's program is built on.
//
// The drawing is player/CircuitDiagram.jsx and the state behind every bar
// is lib/qpathMany.js.

/* ── The steps ───────────────────────────────────────────── */

export const STEPS = [
  {
    id: 'parts',
    title: 'The drawing every tool uses',
    body: (
      <p>
        A <b>circuit</b> is a program of gates drawn as a picture. Every quantum tool draws it the same way,
        so once you can read one you can read them all. Tap each part of this one to find out what it is.
      </p>
    ),
    task: 'Tap a wire, a box, the dot and plus, and a meter',
    render: ({ complete }) => <NameParts complete={complete} />,
    after: (
      <p>
        Four kinds of part, and you have met all four already: a qubit, a gate, the CNOT from chapter 11, and a
        measurement. The drawing adds nothing new. It only lays them out in time.
      </p>
    ),
  },
  {
    id: 'order',
    title: 'Left to right is time',
    body: (
      <p>
        The wires run left to right, and so does time. Every qubit starts at |0⟩ at the left edge; each gate acts
        where it sits on the wire; the meters come last. Slide along the wires and watch the bars change.
      </p>
    ),
    task: 'Slide to the end of the circuit',
    render: ({ complete }) => <StepThrough complete={complete} />,
    after: (
      <p>
        Two gates, two changes of state, and the bars at the end are the ones chapter 11 built: 00 and 11, half
        each. The drawing is the program strip from unit 1 turned on its side, one wire per qubit.
      </p>
    ),
  },
  {
    id: 'read',
    title: 'Read a diagram',
    body: (
      <p>
        Two circuits, each with an H and a CNOT, in opposite orders. Read each one left to right and work out
        which makes the agreeing pair: 00 and 11 only.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <div className="qpc-stack">
        <TwoDiagrams />
        <Choice
          done={done}
          question="Which circuit makes two qubits that always agree?"
          options={['Circuit A: CNOT first, then H', 'Circuit B: H first, then CNOT', 'Both of them']}
          answer={1}
          hint="A CNOT on two qubits at |0⟩ does nothing: the control reads 0, so the target is left alone. What is the state when each CNOT acts?"
          why="In circuit B the H comes first, so when the CNOT acts the control is half 0 and half 1, and the target flips in the 1 half: 00 and 11. In circuit A the CNOT acts on 00 and changes nothing, then H gives 00 and 10: two separate arrows."
          onCorrect={complete}
        />
      </div>
    ),
  },
  {
    id: 'build',
    title: 'Build it, and watch the drawing',
    body: (
      <p>
        Now build the pair yourself. Each gate you press is added to the drawing above the buttons, in the place
        it would sit on the wire.
      </p>
    ),
    task: 'Build the agreeing pair',
    render: ({ complete }) => <BuildPair complete={complete} />,
    after: (
      <p>
        An H box on the first wire, then the dot on the first wire and the plus on the second. That drawing is the
        thing you are about to build in the Sandbox, where the gates are tiles you drop onto the wires.
      </p>
    ),
  },
  {
    id: 'sandbox',
    title: 'Open the Sandbox',
    body: (
      <p>
        The <b>Sandbox</b> is this site's circuit tool: the same wires, with gates you drag on, and a histogram
        of the counts when you run it. Open it in a new tab, build this circuit, run 1,024 <b>shots</b> (1,024
        separate runs, each measured once) and tick off what you did. Nothing here can see the Sandbox, so the
        list is your own word.
      </p>
    ),
    task: 'Tick every item once you have done it',
    render: ({ complete }) => <OpenSandbox complete={complete} />,
    after: (
      <p>
        That was a real circuit on a real simulator, drawn by you. The histogram is the counts figure from
        chapter 5, with the same two bars, because it is the same state.
      </p>
    ),
  },
  {
    id: 'histogram',
    title: 'What the histogram showed',
    body: <p>Think about what 1,024 shots of the agreeing pair look like as a bar chart.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="You ran 1,024 shots. What does the histogram show?"
        options={[
          '00 near 1,024 and nothing else',
          '00 and 11 near 512 each, 01 and 10 near zero',
          'All four patterns near 256 each',
        ]}
        answer={1}
        hint="The state is 00 and 11 half each. Half of 1,024 is 512, give or take the wobble of chapter 19."
        why="Half the shots on 00 and half on 11, so about 512 each, and never 01 or 10. The exact numbers wobble by a few dozen between runs, as any count of coin tosses does."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'three',
    title: 'Three that agree',
    body: (
      <p>
        One more wire. Make three qubits that always agree: 000 and 111 half each, nothing else. The pair from
        before is the start; the third qubit needs one gate to join in.
      </p>
    ),
    task: 'Build 000 and 111 half each',
    render: ({ complete }) => <BuildThree complete={complete} />,
    after: (
      <p>
        H, then a CNOT from the first to the second, then a CNOT from the second to the third. Each CNOT lets one
        more qubit copy the agreement along the chain. This three-way state has a name, the GHZ state, and the
        next chapter's program builds its two-qubit cousin.
      </p>
    ),
  },
  {
    id: 'export',
    title: 'The drawing as text',
    body: (
      <p>
        The Sandbox has an Export panel. One of its tabs is <b>OpenQASM</b>: the circuit written out as text,
        one line per gate, in a form every quantum toolkit can read. Which is it?
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="What does the OpenQASM export of your circuit contain?"
        options={[
          'A picture of the circuit, as an image file',
          'The circuit as text: one line per gate, in order, which the Compiler can read',
          'The counts from the last run',
        ]}
        answer={1}
        hint="QASM is short for quantum assembly: a list of instructions. Which option is a list of instructions?"
        why="OpenQASM is the drawing in words: a line declaring the wires, then h q[0]; then cx q[0], q[1]; then the measurements, in the order they sit on the wires. The next chapter writes the same circuit in Python and runs it in the Compiler."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'recap',
    title: 'What you now know',
    body: null,
    free: true,
    task: '',
    render: () => (
      <div className="qpc-recap">
        <ol>
          <li>
            <b>A circuit is a program drawn in time.</b> One wire per qubit, left to right; a box is a gate, the
            dot and plus are a CNOT, a meter is a measurement.
          </li>
          <li>
            <b>The Sandbox runs the drawing.</b> Drop the gates on the wires, run 1,024 shots, and the histogram
            is the counts you already know how to read.
          </li>
          <li>
            <b>The drawing has a text form.</b> Export gives OpenQASM, one line per gate, and the Compiler can
            read it.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: the agreeing pair is the Bell state and the three-way version is the GHZ state; a
          circuit diagram, a gate list and an OpenQASM file are three forms of the same program. The Sandbox
          keeps its circuits for a signed-in account, so what you built is still there.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'You built it yourself.',
  text: 'A circuit you can read, a circuit you built, and a Sandbox run whose histogram matched what you already knew it would show. The next chapter writes the same circuit as ten lines of Python and runs it in the Compiler.',
}

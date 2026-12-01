import Choice from '../player/Choice'
import { OpenCompiler, RunHere, TapLines, TurnInstead } from './YourFirstProgramWidgets'

// Q-Path chapter 23: your first program. The second chapter of unit 6, for a
// reader who built the agreeing pair as a circuit in chapter 22. The arc:
// the same circuit as ten lines of Python using Qiskit, read by tapping each
// key line and seeing which part of the drawing it is; which line makes the
// pair; what 1,024 shots print; a run here first, then the real thing in
// the Compiler, which runs the program on this site's servers; a change
// to the program, with the predicted counts redrawn as the slider moves;
// what measure does; and the one extra line that makes three agree.
//
// The program is lib/qpathProgram.js::BELL_PROGRAM, which a backend test
// runs for real; the counts drawn here are lib/qpathTwoQubits.js.

/* ── The steps ───────────────────────────────────────────── */

export const STEPS = [
  {
    id: 'lines',
    title: 'The same circuit, written down',
    body: (
      <p>
        This is your circuit as a <b>program</b>: ten lines of Python using <b>Qiskit</b>, the toolkit most
        quantum programs are written in. Four of the lines do the work. Tap each one to see which part of the
        drawing it is.
      </p>
    ),
    task: 'Tap the h, cx, measure and counts lines',
    render: ({ complete }) => <TapLines complete={complete} />,
    after: (
      <p>
        One line per part of the drawing, in the same order: a gate, the CNOT, the meters, then the run. The
        other lines fetch the toolkit, make an empty circuit of two qubits and two bits, and print the counts.
      </p>
    ),
  },
  {
    id: 'cx',
    title: 'Which line makes the pair',
    body: <p>Read the four working lines again and think about which one links the two qubits.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Which line makes the two qubits agree?"
        options={['qc.h(0)', 'qc.cx(0, 1)', 'qc.measure([0, 1], [0, 1])']}
        answer={1}
        hint="H acts on one qubit only, and measuring only reads. Which line names both qubits and is a gate?"
        why="cx is the CNOT: control q0, target q1. After H the control is half 0 and half 1, and cx flips the target in the 1 half, which is what makes 00 and 11 the only patterns. Without that line the two qubits stay separate arrows."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'counts',
    title: 'What the run prints',
    body: (
      <p>
        <b>AerSimulator</b> is a simulated quantum machine. The run line asks it for 1,024 <b>shots</b>: the
        circuit run 1,024 times, measured once each time. Then the program prints each pattern it saw with its
        count.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Out of the 1,024 shots, about how many land on 11?"
        options={['About 1,024', 'About 512', 'About 256', 'None']}
        answer={1}
        hint="The state is 00 and 11 half each. What is half of 1,024?"
        why="Half of the shots, about 512, land on 11 and the other half on 00. The exact count wobbles by a few dozen from run to run. The seed in the program fixes the wobble, so the same program prints the same counts every time."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'run-here',
    title: 'Run it here first',
    body: (
      <p>
        Before the real thing, run the same 1,024 shots on this page. The counts figure is the one you know, and
        under it is what the program prints: one line per pattern, the label then its count.
      </p>
    ),
    task: 'Run the 1,024 shots',
    render: ({ complete }) => <RunHere complete={complete} />,
    after: (
      <p>
        Two lines of output, 00 and 11, each near 512. That is what the Compiler should print too. If it prints
        anything else, something in the program changed on the way.
      </p>
    ),
  },
  {
    id: 'compiler',
    title: 'Open the Compiler',
    body: (
      <p>
        The <b>Compiler</b> is this site's code tool. It runs a program on our servers and shows what it prints.
        Press the button to open it with this program loaded, press Run there, and tick off what you saw.
        The Compiler needs you to be signed in, and a free account gets 10 runs a day, so one run is plenty.
      </p>
    ),
    task: 'Tick every item once you have done it',
    render: ({ complete }) => <OpenCompiler complete={complete} />,
    after: (
      <p>
        That was a real program, run on a real simulator, and it printed the counts you predicted. Everything
        on this path so far was drawn by hand; from here on, you can write it.
      </p>
    ),
  },
  {
    id: 'change',
    title: 'Change one line',
    body: (
      <p>
        A program is for changing. Swap the H for a turn of the first qubit, as in chapter 2, and the counts
        follow. At 45 degrees the turn is H. Find the turn that puts about three quarters of the shots on 11.
      </p>
    ),
    task: 'Find the turn that gives about 768 shots on 11',
    render: ({ complete }) => <TurnInstead complete={complete} />,
    after: (
      <p>
        A turn of 60 degrees: the chance of 1 is sin squared of 60, which is three quarters. The two qubits
        still agree every time, because the CNOT is unchanged. In Qiskit the line is qc.ry with the angle in
        radians, and twice as large, because Qiskit measures turns on the globe.
      </p>
    ),
  },
  {
    id: 'measure',
    title: 'What measure does',
    body: <p>The measure line names the qubits once and the bits once.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="What does qc.measure([0, 1], [0, 1]) do?"
        options={[
          'Turns both qubits by a quarter',
          'Asks each qubit up or down and writes the answer into a classical bit',
          'Links the two qubits so they agree',
        ]}
        answer={1}
        hint="A meter asks a question and keeps the answer. Where does the answer go?"
        why="It asks q0 and q1 the up-or-down question and writes the answers into bits 0 and 1 of the circuit's classical register. The counts are tallies of those bits over the shots. The QuantumCircuit(2, 2) line is what made the two bits to write into."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'three',
    title: 'Three that agree, in code',
    body: (
      <p>
        In chapter 22 you made three qubits agree with one more CNOT. The program changes to
        QuantumCircuit(3, 3), measures three qubits into three bits, and needs one more gate line.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Which line, added after qc.cx(0, 1), makes 000 and 111 the only patterns?"
        options={['qc.h(1)', 'qc.cx(1, 2)', 'qc.measure(2, 2)']}
        answer={1}
        hint="The third qubit has to copy the agreement from one of the first two. Which gate lets one qubit steer another?"
        why="cx(1, 2) lets the second qubit steer the third: wherever the second reads 1, the third flips too, so the three agree. An H on the second would break the pair, and a measure only reads. This is the ghz_shots exercise in the Programming course, where you can run it."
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
            <b>A program is the drawing as lines.</b> One line per gate, in order, then the meters, then a run
            of shots on a simulator and a tally of the patterns.
          </li>
          <li>
            <b>The Compiler runs it for real.</b> On this site's servers, signed in, and it printed the counts you
            predicted before you pressed Run.
          </li>
          <li>
            <b>Change a line and the counts follow.</b> A turn in place of H moves the shots between 00 and 11,
            and the pair still agrees.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: the program uses Qiskit, with AerSimulator as the simulated machine and
          seed_simulator making the random answers repeatable; qc.ry takes radians on the Bloch sphere, so the
          chapter's half-circle angle appears doubled. The same ten lines run unchanged on a real device by
          swapping the simulator for a backend, which the Programming course does.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'You ran your first program.',
  text: 'Ten lines, a Bell pair, and counts that came out as you said they would. The last chapter of the path maps every idea you have met to the course that goes deeper, and lets you choose a specialisation.',
}

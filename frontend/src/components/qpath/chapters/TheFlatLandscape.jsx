import Choice from '../player/Choice'
import { DialWave, GrowIt, ShallowCompare, SlopeUnderShots } from './TheFlatLandscapeWidgets'

// Q-Path, machine-learning track, chapter 4: the flat landscape. The arc:
// on two qubits one dial draws a healthy wave; grow a random circuit and the
// typical slope halves with every two qubits, the barren plateau; a slope
// that small is read through shots, and at eight qubits a hundred shots get
// its sign right only about 65 per cent of the time; shallow circuits with
// a score that asks one qubit keep their slope; so a quantum model has to
// be designed, not just made bigger.
//
// The circuits and their statistics are lib/quantum/plateau.js, reached
// through lib/qpathLearn.js (dialWave, typicalSlope, slopeUnderShots,
// deepSlope).

export const STEPS = [
  {
    id: 'wave',
    title: 'One dial, one wave',
    body: (
      <p>
        Here is a circuit on two qubits with a few gates at random and one dial we can turn. Its <b>score</b> asks
        every qubit at once: each run gives +1 if an even number of qubits answer 1 and −1 if an odd number do, and
        the score is the average. Turn the dial through ten settings.
      </p>
    ),
    task: 'Trace ten settings of the dial',
    render: ({ complete }) => <DialWave complete={complete} />,
    after: (
      <p>
        One smooth wave: a single turn of a dial always gives one, because the dial enters through a cosine and a
        sine. The slope is large over most of it, so descent from chapter 2 would have plenty to follow.
      </p>
    ),
  },
  {
    id: 'grow',
    title: 'Grow the circuit',
    body: (
      <p>
        Now make the circuit 16 layers deep and add qubits. For each size, build many random circuits and measure
        how steep the first dial's slope typically is. Try all four sizes.
      </p>
    ),
    task: 'Measure the typical slope at all four sizes',
    render: ({ complete }) => <GrowIt complete={complete} />,
    after: (
      <p>
        About 0.30 at two qubits, 0.036 at eight. Every two qubits more, the slope roughly halves. A landscape that
        flat everywhere is called a <b>barren plateau</b>.
      </p>
    ),
  },
  {
    id: 'eighteen',
    title: 'Further out',
    body: <p>Keep halving every two qubits.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Compared with 8 qubits, how steep is the typical slope at 18 qubits?"
        options={['About the same', 'About half', 'About thirty times less', 'About a million times less']}
        answer={2}
        hint="Ten more qubits is five more halvings. What is two to the five?"
        why="Five halvings is a factor of 32, so the typical slope falls from about 0.036 to about 0.001. Real models use far more than 18 qubits."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'shots',
    title: 'Reading a slope through shots',
    body: (
      <p>
        A machine never sees the exact slope. It runs each circuit a number of times, called <b>shots</b>, and each
        run answers at random. Measure twenty circuits' slopes at three settings, one at 8 qubits, and count how
        often the sign comes out right.
      </p>
    ),
    task: 'Measure at three settings, one at 8 qubits',
    render: ({ complete }) => <SlopeUnderShots complete={complete} />,
    after: (
      <p>
        At 8 qubits and 100 shots, theory expects the right sign only about 65 per cent of the time. Descent that
        cannot tell uphill from downhill is a random walk, and more shots cost more time on the machine.
      </p>
    ),
  },
  {
    id: 'what-helps',
    title: 'What keeps a slope',
    body: <p>The plateau came from two choices: a deep random circuit, and a score that asks every qubit.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Which change would you expect to keep the slope steep on 8 qubits?"
        options={[
          'More layers, so the circuit can do more',
          'Fewer layers and a score that asks only one qubit',
          'More qubits, so there is more room',
        ]}
        answer={1}
        hint="Undo both of the choices that made it flat."
        why="A shallow circuit only spreads each dial's effect to a few qubits, and a score that asks one qubit only listens to those. The next figure checks it."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'shallow',
    title: 'Shallow, and asked locally',
    body: (
      <p>
        Fix 8 qubits. Compare the score that asks every qubit with a score that asks only the first, at 1, 4 and 16
        layers.
      </p>
    ),
    task: 'Compare the two scores at all three depths',
    render: ({ complete }) => <ShallowCompare complete={complete} />,
    after: (
      <p>
        At one layer the one-qubit score has a typical slope of 0.50; the every-qubit score has 0.023. A trainable
        model is designed for it: shallow, local, and started where the slope is not flat.
      </p>
    ),
  },
  {
    id: 'questions',
    title: 'Questions to ask of a model',
    body: <p>Someone shows you a quantum model on 50 qubits that trained well.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Which two questions does this chapter suggest asking first?"
        options={[
          'How many qubits, and how many gates',
          'How many shots each step needed, and where the dials started',
          'Which company built the machine, and how cold it is',
        ]}
        answer={1}
        hint="What made the slope unreadable, and what can make it steep again at the start?"
        why="A flat landscape shows up as a huge shot bill per step, and a careful start (dials near zero, or set from a smaller model) is a common way round it. Both tell you whether the training was honest work or luck."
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
            <b>Deep random circuits go flat.</b> The typical slope halves with every two qubits: a barren plateau.
          </li>
          <li>
            <b>A small slope is a large shot bill.</b> To see a slope reliably, the shots must grow as the slope
            shrinks, or descent walks at random.
          </li>
          <li>
            <b>Shallow and local keep the slope.</b> Fewer layers and a score that asks few qubits stay trainable.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: McClean and colleagues (2018) showed the plateau for circuits random enough to be
          2-designs, which is why the slope here matches a formula. Cerezo and colleagues (2021) showed that the
          kind of score matters: global scores go flat even on shallow circuits, local ones need not.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'You have seen a landscape go flat.',
  text: 'One dial makes a healthy wave, a deep random circuit on many qubits makes a plateau, and shots turn a small slope into a guess. Last in this track: what is honestly faster, and how to read a claim of a quantum advantage in learning.',
}

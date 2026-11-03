import Choice from '../player/Choice'
import { FadeRace, GhzLadder, LinkedPair, PairFringe, TwoClocks } from './EntangledSensorsWidgets'

// Q-Path, the sensing track, chapter 4: entangled sensors. For a reader who
// has done chapter 3 and unit 3's entanglement. The arc: two separate clocks
// are twice the shots, so their average is only the square root of two
// finer; linking two qubits with H and CNOT gives them one shared dial that
// the field turns twice as fast, so its fringe is half as wide; N linked
// qubits turn N times as fast, so the error falls as one over N instead of
// one over the root of N; but the shared dial forgets N times as fast too,
// and past a short wait the linked sensor loses to separate ones.
//
// The maths is lib/qpathSensing.js over lib/quantum/entangledProbes.js; the
// figures are player/PhaseDial.jsx, player/Plot.jsx and the race bars.

const BELL = <span className="qpc-ket">(|00⟩ + |11⟩)/√2</span>

/* ── The steps ───────────────────────────────────────────── */

export const STEPS = [
  {
    id: 'two-clocks',
    title: 'Two clocks side by side',
    body: (
      <p>
        The simplest way to use two qubits is as two separate clocks in the same field. Each gives its own count.
        Run both, a hundred copies each, at a quarter turn.
      </p>
    ),
    task: 'Run both clocks',
    render: ({ complete }) => <TwoClocks complete={complete} />,
    after: (
      <p>
        Two clocks are just twice the shots. By chapter 3's rule the wobble falls by the square root of two, from
        0.05 to about 0.035, not by half.
      </p>
    ),
  },
  {
    id: 'four',
    title: 'Four separate clocks',
    body: <p>Use the square root rule again.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Four separate clocks are read together. Compared with one clock, how fine is the result?"
        options={['The same', 'Twice as fine', 'Four times as fine', 'Sixteen times as fine']}
        answer={1}
        hint="Four clocks are four times the shots. The error falls as the square root of the shots."
        why="The square root of four is two, so four separate clocks are twice as fine. A hundred would be ten times as fine. This square root is the standard quantum limit again."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'linked-pair',
    title: 'Link the pair',
    body: (
      <p>
        Now link the two qubits. H on the first and a CNOT make {BELL}, the state of chapter 5 in unit 1. The field
        turns each qubit's dial, and the pair carries the sum of the two turns on one shared dial. Undoing the CNOT
        and the H reads it.
      </p>
    ),
    task: "Set the field so the pair's dial makes a half turn",
    render: ({ complete }) => <LinkedPair complete={complete} />,
    after: (
      <p>
        The pair's dial turns twice as far as one qubit's in the same field and the same wait. The half turn came
        at about 9 µT, where a single qubit has only turned a quarter.
      </p>
    ),
  },
  {
    id: 'pair-fringe',
    title: "The pair's fringe",
    body: (
      <p>
        Trace the chance of 0 for the linked pair against the field, with one qubit's fringe dashed beside it.
      </p>
    ),
    task: 'Trace all ten points',
    render: ({ complete }) => <PairFringe complete={complete} />,
    after: (
      <p>
        The pair's fringe repeats every 17.8 µT, half of one qubit's 35.7. Twice as many ups and downs in the same
        range means twice as steep a slope, from one shared dial.
      </p>
    ),
  },
  {
    id: 'ghz',
    title: 'More qubits in the link',
    body: (
      <p>
        More CNOTs from the first qubit link more qubits into one shared dial. Each linked qubit adds its own turn
        to it. Try one, two, three and four linked qubits in the same field.
      </p>
    ),
    task: 'Try all four sizes',
    render: ({ complete }) => <GhzLadder complete={complete} />,
    after: (
      <p>
        N linked qubits turn the shared dial N times as far, and their fringe repeats every 35.7 divided by N
        microtesla. The steepness grows with N itself, not with its square root.
      </p>
    ),
  },
  {
    id: 'heisenberg',
    title: 'A hundred qubits',
    body: <p>Compare the two ways of using a hundred qubits, each read once.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="A hundred qubits all linked into one shared dial, against a hundred separate clocks. How much finer is the linked sensor than one single qubit?"
        options={['Ten times', 'A hundred times', 'Ten thousand times']}
        answer={1}
        hint="Separate clocks gain the square root of their number. A shared dial turns N times as fast."
        why="The shared dial turns a hundred times as fast, so the linked sensor is a hundred times finer than one qubit, against ten times for a hundred separate clocks. Error falling as one over N is the Heisenberg limit."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'fade-race',
    title: 'The catch',
    body: (
      <p>
        Every qubit slowly forgets its dial, as in chapter 3. The shared dial collects every qubit's forgetting as
        well as every qubit's turn. Race four linked qubits against four separate ones, and make the wait longer.
      </p>
    ),
    task: 'Find a wait where the linked sensor is the worse one',
    render: ({ complete }) => <FadeRace complete={complete} />,
    after: (
      <p>
        With no wait the linked sensor has half the error, 0.25 against 0.5. By half a microsecond it has lost: its
        fringe fades four times as fast, and the fading eats the gain.
      </p>
    ),
  },
  {
    id: 'when',
    title: 'When linking pays',
    body: <p>The gain from linking is real, but so is the faster fading.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="When is linking the qubits worth it?"
        options={[
          'Always: more links are always better',
          'When the wait has to be short compared with the memory time, or the qubits forget very slowly',
          'Only when the field is large',
          'Never',
        ]}
        answer={1}
        hint="The race was won by the linked sensor at short waits and lost at long ones. What made the waits long enough to lose?"
        why="Linking wins while the shared dial has not had time to forget. If each qubit forgets on its own and you may choose the best wait, the two ways end in a tie, so the real gains come where the wait is short for some other reason or the forgetting is slow."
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
            <b>Separate qubits gain the square root.</b> N separate clocks are the square root of N times as fine,
            the standard quantum limit.
          </li>
          <li>
            <b>Linked qubits share one dial that turns N times as fast.</b> Their fringe is N times as narrow and
            the error falls as one over N, the Heisenberg limit.
          </li>
          <li>
            <b>The shared dial forgets N times as fast.</b> Past a short wait the linked sensor loses its lead.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: the linked state is a GHZ state, (|00…0⟩ + |11…1⟩)/√2, and reading it gives a parity
          signal that goes as cos Nφ. Huelga and colleagues showed in 1997 that with independent dephasing and a
          free choice of wait the GHZ gain vanishes. The fading here is one of two models: forgetting that falls as
          a steady exponential in time, rather than as the square of the wait in chapter 3.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'You can beat the square root, for a while.',
  text: 'Linked qubits share one dial that turns N times as fast, which is the Heisenberg limit, and that dial also forgets N times as fast. Next: the sensors that are already out in the world, and the qubit inside each one.',
}

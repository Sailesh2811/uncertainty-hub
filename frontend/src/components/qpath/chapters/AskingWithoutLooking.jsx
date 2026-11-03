import Choice from '../player/Choice'
import { CollapseDirect, HelperCheck, SidewaysChecks, SyndromeTable } from './AskingWithoutLookingWidgets'

// Q-Path error correction, chapter 2: asking without looking. For a reader
// who has chapter 1 of this track (two kinds of mistake) and chapter 20 of
// the spine (two lights name the flipped copy). The arc: reading a copy to
// check it collapses the stored qubit; a fourth qubit, the helper, can be
// handed the parity of two copies by two CNOTs, and reading the helper
// leaves the copies' bars exactly as they were, because its answer is the
// same for both bars; after a bit flip the helper lights and both bars
// survive; two helpers give the two lights of chapter 20, now read without
// touching the data, and the pair names the copy; the same checks wrapped
// in H catch a sign flip that the straight ones miss; and checks that do
// not disturb each other, straight and sideways together, are the surface
// code of the next chapter.
//
// The maths is lib/qpathMany.js at n = 4 (three copies and a helper) and
// lib/quantum/bitFlipCode.js::locate.

/* ── The steps ───────────────────────────────────────────── */

export const STEPS = [
  {
    id: 'look',
    title: 'Looking breaks it',
    body: (
      <p>
        The three copies of chapter 1 hold a bar of 0.87 on 000 and 0.50 on 111. The obvious way to check a copy is
        to measure it. Measure copy 1 three times.
      </p>
    ),
    task: 'Measure copy 1 three times',
    render: ({ complete }) => <CollapseDirect complete={complete} />,
    after: (
      <p>
        The first reading kept one bar and the other vanished; the next readings only repeated it. Checking a copy
        by measuring it destroyed what the copies were there to guard.
      </p>
    ),
  },
  {
    id: 'helper',
    title: 'Ask a helper instead',
    body: (
      <p>
        Bring in a fourth qubit, the <b>helper</b>, starting at 0. A CNOT from copy 1 flips it when copy 1 reads 1,
        and a CNOT from copy 2 flips it again when copy 2 reads 1. So the helper ends at 1 only when the two copies
        disagree. Run both CNOTs, then read the helper and nothing else.
      </p>
    ),
    task: 'Run both CNOTs and read the helper',
    render: ({ complete }) => <HelperCheck complete={complete} want="quiet" />,
    after: (
      <p>
        The helper read 0, and the bars of the copies did not move at all: 0.87 and 0.50, exactly. The helper learned
        that copies 1 and 2 agree, and nothing more.
      </p>
    ),
  },
  {
    id: 'why-safe',
    title: 'Why nothing collapsed',
    body: <p>Chapter 5 showed that reading one qubit of an entangled pair can change the other. Here it changed nothing.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Why did reading the helper leave the bars of the copies alone?"
        options={[
          'The helper was read gently',
          'Copies 1 and 2 agree in both 000 and 111, so the helper reads 0 either way and cannot choose between the bars',
          'The CNOTs undid the reading afterwards',
        ]}
        answer={1}
        hint="A reading collapses the bars it can tell apart. Could the helper's answer ever tell 000 from 111?"
        why="The answer 0 belongs to both bars, so it picks neither and nothing collapses. A measurement disturbs only what it can tell apart."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'flip-caught',
    title: 'A flip lights the helper',
    body: <p>Now put a bit flip on a copy before the check, and run the same two CNOTs.</p>,
    task: 'Flip a copy the check watches, then read the helper',
    render: ({ complete }) => <HelperCheck complete={complete} flips want="lit" />,
    after: (
      <p>
        The helper read 1, every time, and the bars moved only by the flip itself: with copy 2 flipped, 010 at 0.87
        and 101 at 0.50. The check found the disagreement and kept both bars.
      </p>
    ),
  },
  {
    id: 'table',
    title: 'Two checks name the copy',
    body: (
      <p>
        One helper watches copies 1 and 2; a second watches copies 2 and 3. These are the two lights of chapter 20,
        read now without touching the copies. Run both checks with no flip and with a flip on each copy.
      </p>
    ),
    task: 'Fill all four rows',
    render: ({ complete }) => <SyndromeTable complete={complete} />,
    after: (
      <p>
        Four cases, four different pairs of answers. The pair is called the <b>syndrome</b>: it names the flipped
        copy and says nothing about the qubit the copies store.
      </p>
    ),
  },
  {
    id: 'fix',
    title: 'Then fix it',
    body: <p>Use the table.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Both checks read on. What do you do?"
        options={['Measure copy 2 to be sure', 'Apply X to copy 2', 'Encode the qubit again']}
        answer={1}
        hint="Which copy does on, on name, and which gate undoes a bit flip?"
        why="On, on names copy 2, and X undoes the flip, putting the bars back as they were. Nothing was read off the copies, so nothing was lost."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'sideways-checks',
    title: 'Checks that look sideways',
    body: (
      <p>
        Chapter 1 found that straight copies miss a sign flip. Store the copies sideways, with H on each, and wrap
        each check in H on the two copies it watches: it then compares front or back instead of up or down. Run a
        sign flip on copy 2 through both kinds.
      </p>
    ),
    task: 'Catch the sign flip that the straight checks miss',
    render: ({ complete }) => <SidewaysChecks complete={complete} />,
    after: (
      <p>
        Straight, the sign flip read off, off: missed. Sideways, on, on: copy 2, caught. Try the bit flip too: each
        kind of check is blind to the mistake the other kind catches.
      </p>
    ),
  },
  {
    id: 'both-at-once',
    title: 'Both kinds at once',
    body: <p>To guard against both mistakes, one set of qubits needs straight checks and sideways checks together.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="What must be true of the straight and the sideways checks for both to run on the same qubits?"
        options={[
          'They must run on different days',
          'Neither kind may disturb what the other one asks, so all their answers can be known together',
          'Each check needs its own copy of the data',
        ]}
        answer={1}
        hint="A check is safe when its answer cannot tell apart anything the qubits are storing. What must a straight check not tell apart about a sideways one?"
        why="A straight check and a sideways check that share exactly two qubits do not disturb each other. Laid out on a grid so that every pair shares two qubits or none, they make the surface code, the next chapter."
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
            <b>A helper asks without looking.</b> Two CNOTs hand it the parity of two copies, and reading it leaves the
            copies' bars alone.
          </li>
          <li>
            <b>The syndrome names the mistake.</b> Two checks give four answers: no flip, or which copy flipped.
          </li>
          <li>
            <b>Straight checks catch bit flips, sideways checks sign flips.</b> Checks that share two qubits do not
            disturb each other, so both kinds can run together.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: the helper is an ancilla qubit. A straight check measures the parity Z Z of two qubits and a
          sideways check X X; operators like these, which leave a stored state unchanged, are the code's stabilisers,
          and the list of their answers is the syndrome. A real machine repeats its checks, because a helper can be
          read wrong, as chapter 19 showed.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'You can find a mistake without looking.',
  text: 'A helper learns whether two copies agree and nothing else, so the stored qubit survives the question. Next: a grid of qubits whose checks catch mistakes from every side.',
}

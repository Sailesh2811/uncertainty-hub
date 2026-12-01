import Choice from '../player/Choice'
import { CopyArrow, CopyBit, CopyGap, TryAnything } from './WhyItCannotBeCopiedWidgets'

// Q-Path chapter 12: no-cloning. For a reader who has done chapter 11.
// The arc: CNOT copies a bit onto a fresh 0, so it looks like a copier; fed
// the arrow at 45 it makes the agreeing pair instead of two copies; no
// program of any gates copies three test arrows at once, and the reason is
// that a program which copies 0 and 1 copies the two pieces of any arrow
// separately; the gap between the copied pieces and two copies closes only
// at 0 and 90; so an unknown arrow cannot be learned by copying it, and a
// stolen qubit cannot be read and passed on unchanged.
//
// The maths is lib/qpathTwoQubits.js and lib/qpathMany.js.

const ZERO = <span className="qpc-ket">|0⟩</span>
const ONE = <span className="qpc-ket">|1⟩</span>
const PLUS = <span className="qpc-ket">|+⟩</span>

/* ── The steps ───────────────────────────────────────────── */

export const STEPS = [
  {
    id: 'copy-a-bit',
    title: 'CNOT copies a bit',
    body: (
      <p>
        A <b>copy</b> of a qubit is a second qubit left in the same state as the first, with the first unchanged.
        Put a bit on the first qubit, a fresh 0 on the second, and send them through CNOT. Try both bits.
      </p>
    ),
    task: 'Copy a 0 and a 1',
    render: ({ complete }) => <CopyBit complete={complete} />,
    after: (
      <p>
        0 gave 00 and 1 gave 11. For a plain bit, CNOT onto a fresh 0 is a perfect copier.
      </p>
    ),
  },
  {
    id: 'copy-one',
    title: 'Read the copier',
    body: <p>Use what the switches showed.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="The first qubit is 1 and the second is a fresh 0. After CNOT, what is the pattern?"
        options={['10', '11', '01', '00']}
        answer={1}
        hint="The first qubit is the control and reads 1, so the second one flips."
        why="The control reads 1, so the fresh 0 flips to 1: the pattern 11, two qubits that both read 1."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'copy-the-arrow',
    title: 'Now copy an arrow',
    body: (
      <p>
        Take the arrow at 45°, half way between {ZERO} and {ONE}, and send it through the same copier. Two copies
        of it would be two separate arrows, both at 45°.
      </p>
    ),
    task: 'Run CNOT, then compare',
    render: ({ complete, done }) => <CopyArrow complete={complete} done={done} />,
    after: (
      <p>
        CNOT made the agreeing pair of chapter 5, 00 and 11 only. Two separate arrows at 45° would give all four
        patterns a quarter each. The copier that worked on bits did not copy the arrow.
      </p>
    ),
  },
  {
    id: 'try-anything',
    title: 'Try any program',
    body: (
      <p>
        Maybe CNOT is the wrong copier. Build any program you like from X, Z, H, a turn and CNOT. It is checked on
        three arrows at once, 0°, 90° and 45°, because a copier has to work on an arrow it does not know.
      </p>
    ),
    task: 'Check a program on all three arrows',
    render: ({ complete, done }) => <TryAnything complete={complete} done={done} />,
    after: (
      <p>
        Every program fails at least one arrow. Copying 0 and 1 forces what happens to 45°, and what it forces is
        not a copy.
      </p>
    ),
  },
  {
    id: 'pieces',
    title: 'Why the pieces matter',
    body: <p>Think about the arrow at 45° as two pieces.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question={`A program copies |0⟩ and |1⟩ perfectly. What does it do to |+⟩, the arrow at 45°?`}
        options={[
          'It copies it too',
          'It makes the agreeing pair, because it copies the piece along 0 and the piece along 1 separately',
          'It leaves both qubits at 0',
        ]}
        answer={1}
        hint="|+⟩ is a piece along |0⟩ plus a piece along |1⟩, and every gate acts on each piece on its own."
        why="The piece along 0 becomes 00 and the piece along 1 becomes 11, and the two add up to the agreeing pair. Two copies of |+⟩ would need 01 and 10 as well, and nothing puts them there."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'the-gap',
    title: 'Where the copy breaks',
    body: (
      <p>
        Turn the arrow and compare what CNOT makes with two real copies. The number is the largest difference
        between the bars: 0 means the copy worked.
      </p>
    ),
    task: 'Find an angle where the gap closes',
    render: ({ complete, done }) => <CopyGap complete={complete} done={done} />,
    after: (
      <p>
        The gap closes only at 0° and 90°, the two arrows that are plain bits. Every arrow between them, the ones
        that are really quantum, comes out as an agreeing pair instead.
      </p>
    ),
  },
  {
    id: 'learn-by-copying',
    title: 'A thousand copies',
    body: (
      <p>
        Chapter 1 found an arrow's angle by measuring many fresh copies of it. Suppose someone hands you one qubit
        and does not say its angle.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Can you copy the unknown qubit a thousand times and measure the copies to learn its angle?"
        options={[
          'Yes, with the right program',
          'No: no program copies an unknown arrow, so you get one measurement and one answer',
          'Yes, if you measure it first and then copy it',
        ]}
        answer={1}
        hint="The copier has to work on an arrow it does not know. What did the three test arrows show?"
        why="A copier would have to work for every angle, and none does. Measuring first does not help either: a measurement gives one bit and leaves the arrow at a pole."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'why-it-matters',
    title: 'Why it matters',
    body: (
      <p>
        Picture Alice sending qubits to Bob, each one an arrow at an angle only she knows. A spy, Eve, catches one on
        the way.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Can Eve keep a copy of the qubit and pass the original on to Bob unchanged?"
        options={[
          'Yes, a copy costs nothing',
          'No: she cannot copy it, and reading it with the wrong question changes it',
          'Yes, if she measures it gently',
        ]}
        answer={1}
        hint="Eve does not know the angle, and chapter 9 showed what a question about the wrong axis does."
        why="She has no copier, and a measurement leaves the qubit at a pole of the axis she asked about. Either way Bob can receive something different from what Alice sent, and that change is what lets Alice and Bob catch her."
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
            <b>CNOT copies bits, not arrows.</b> A 0 or a 1 onto a fresh 0 comes out as two of the same; the arrow at
            45° comes out as the agreeing pair.
          </li>
          <li>
            <b>No program copies every arrow.</b> Copying {ZERO} and {ONE} copies the two pieces of {PLUS} separately,
            and the pieces add up to 00 and 11, never two copies.
          </li>
          <li>
            <b>So an unknown qubit cannot be cloned.</b> You cannot learn its angle from copies, and nobody can read
            it on the way and pass it on unchanged.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: this is the no-cloning theorem (Wootters and Zurek, and Dieks, 1982). It holds for every
          state, complex amplitudes included, and for every machine allowed by quantum mechanics, not only programs of
          these gates. It is the reason quantum key distribution can detect a spy. The next chapter moves an arrow
          without copying it.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'An unknown arrow cannot be copied.',
  text: 'CNOT copies bits, but a copier of 0 and 1 copies the pieces of an arrow separately and makes the agreeing pair. No program copies every arrow. Next: if you cannot copy an arrow, you can still move it, with one entangled pair and two ordinary bits.',
}

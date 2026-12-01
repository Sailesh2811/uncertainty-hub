import Choice from '../player/Choice'
import {
  BuildProgram,
  FlipZero,
  HFromPoles,
  PredictProgram,
  TurnDial,
  TwoPrograms,
  UndoLab,
  XMirror,
  ZInvisible,
} from './GatesTurnTheArrowWidgets'

// Q-Path chapter 2: gates turn the arrow. For a reader who has done chapter 1
// and nothing else. The arc: a gate is a rule that moves every arrow the same
// way; X is the mirror at 45 degrees (the bit flip); Z is the mirror along
// the |0> axis, a move measuring cannot see; H is the mirror from chapter 1;
// a turn by any amount reaches every arrow; gates in a row are a program,
// order matters, and every gate can be undone, unlike a measurement. The
// last task runs H, Z, H from |0> and gets 1 every time: a hidden change made
// visible by H, which is the seed of chapter 3.
//
// Still real amplitudes on the half circle (lib/qpathQubit.js); the recap
// says what gates this picture leaves out.

const ZERO = <span className="qpc-ket">|0⟩</span>
const ONE = <span className="qpc-ket">|1⟩</span>

/* ── The steps ───────────────────────────────────────────── */

export const STEPS = [
  {
    id: 'gate',
    title: 'A gate is a move',
    body: (
      <p>
        A quantum computer changes a qubit with <b>gates</b>. A gate is a rule that moves the arrow, and it moves
        every arrow by the same rule. The first gate is called <b>X</b>. Apply it to {ZERO}, then apply it again.
      </p>
    ),
    task: 'Apply X twice',
    render: ({ complete }) => <FlipZero complete={complete} />,
    after: (
      <p>
        X sends {ZERO} to {ONE} and {ONE} back to {ZERO}. On a bit this would be the NOT switch, and that is what X
        is usually called: the flip.
      </p>
    ),
  },
  {
    id: 'x-mirror',
    title: 'X on an arrow in between',
    body: (
      <p>
        Now try X on an arrow that is not at {ZERO} or {ONE}. The dashed line is drawn for you. Watch what X does
        with it, and find the one arrow X does not move.
      </p>
    ),
    task: 'Find the arrow X leaves where it is',
    render: ({ complete }) => <XMirror complete={complete} />,
    after: (
      <p>
        X is a mirror along the line at 45 degrees. It swaps the two shadows, so an arrow at 45, whose shadows are
        already equal, sits on the mirror and stays put. Every gate on this half circle is either a mirror or a
        turn.
      </p>
    ),
  },
  {
    id: 'x-check',
    title: 'Swapped shadows, swapped odds',
    body: <p>If X swaps the two shadows, it also swaps the two chances.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="An arrow gives 1 with a chance of 0.8. After X, what is its chance of giving 1?"
        options={['0.8', '0.2', '0.5', '1']}
        answer={1}
        hint="The chance of 1 was 0.8, so the chance of 0 was 0.2. X swaps them."
        why="The shadow that was along |1⟩ is now along |0⟩, and the other way round, so the odds swap: 0.2 for 1, 0.8 for 0."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'z',
    title: 'Z: the move you cannot see',
    body: (
      <p>
        The gate called <b>Z</b> is a mirror along the {ZERO} axis. Measure 100 copies of this arrow, apply Z, then
        measure 100 copies again.
      </p>
    ),
    task: 'Measure before, apply Z, measure after',
    render: ({ complete }) => <ZInvisible complete={complete} />,
    after: (
      <p>
        The arrow moved and the counts did not. Z flips the sign of the shadow along {ONE}, and squaring hides a
        sign. These are the two arrows from chapter 1 that measuring could not tell apart: Z is how you make one
        from the other.
      </p>
    ),
  },
  {
    id: 'z-check',
    title: 'What does Z leave alone?',
    body: (
      <p>
        An arrow on a mirror line does not move. Remember from chapter 1 that an arrow and its exact opposite are
        the same qubit.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Which arrows does Z leave unchanged?"
        options={['Only |0⟩', 'Both |0⟩ and |1⟩', 'Only the arrow at 45 degrees']}
        answer={1}
        hint="|0⟩ lies on the mirror. Where does Z send |1⟩, and is that a different qubit?"
        why="|0⟩ is on the mirror, so it stays. |1⟩ is reflected to point straight down, which is the same qubit as straight up. So Z changes neither of the two answers a measurement can give, which is why it is invisible to one."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'h',
    title: 'H, the mirror you have met',
    body: (
      <p>
        In chapter 1, <b>H</b> told two arrows apart. H is a mirror too, along the line at 22.5 degrees. Send{' '}
        {ZERO} through it, then {ONE}.
      </p>
    ),
    task: 'Send |0⟩ to 45 and |1⟩ to minus 45 with H',
    render: ({ complete }) => <HFromPoles complete={complete} />,
    after: (
      <p>
        H turns a certain answer into a fair coin: from {ZERO} it makes the arrow at 45 degrees, which gives 0 or 1
        half the time each. That arrow has a name, <span className="qpc-ket">|+⟩</span>, and the one at minus 45
        is <span className="qpc-ket">|−⟩</span>. Nearly every quantum program starts with an H.
      </p>
    ),
  },
  {
    id: 'turn',
    title: 'Turning by any amount',
    body: (
      <p>
        Mirrors only reach a few arrows from {ZERO}. A <b>turn</b> reaches them all: pick an angle and the arrow
        turns by exactly that much. Land on the mark.
      </p>
    ),
    task: 'Turn the arrow onto 60 degrees',
    render: ({ complete }) => <TurnDial complete={complete} target={60} />,
    after: (
      <p>
        At 60 degrees the chance of 1 is 75%, the arrow you built by hand in chapter 1. A turn is a real gate on
        real machines, where it is called a rotation, and it is how a program sets any odds it wants.
      </p>
    ),
  },
  {
    id: 'program',
    title: 'Gates in a row',
    body: (
      <p>
        A quantum <b>program</b> is a list of gates applied in order, each one to wherever the arrow is now. Using
        only X, Z and H, take {ZERO} to the mark at minus 45 degrees.
      </p>
    ),
    task: 'Land on minus 45 with X, Z and H',
    render: ({ complete }) => (
      <BuildProgram complete={complete} start={0} target={-45} hint="H gets you halfway. Which mirror sends 45 to minus 45?" />
    ),
    after: (
      <p>
        H then Z works, and so does X then H. Two programs that land the same arrow are the same program as far as
        any measurement can tell.
      </p>
    ),
  },
  {
    id: 'order',
    title: 'Does order matter?',
    body: <p>Program A does H then X. Program B does X then H. Both start from {ZERO}. Run them and compare.</p>,
    task: 'Run both programs, then answer',
    render: ({ complete, done }) => <TwoPrograms complete={complete} done={done} />,
  },
  {
    id: 'undo',
    title: 'Every gate can be undone',
    body: (
      <p>
        A mirror used twice puts everything back. Starting from the marked arrow, apply each gate twice in a row
        and watch the arrow return.
      </p>
    ),
    task: 'Undo X, Z and H by applying each twice',
    render: ({ complete }) => <UndoLab complete={complete} start={20} />,
    after: (
      <p>
        X twice, Z twice and H twice each do nothing at all, and a turn is undone by the opposite turn. Nothing a
        gate does is lost.
      </p>
    ),
  },
  {
    id: 'undo-check',
    title: 'The one thing you cannot undo',
    body: <p>Compare what a gate does to the arrow with what a measurement did to it in chapter 1.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Which of these cannot be undone?"
        options={['X', 'H', 'A turn by 30 degrees', 'A measurement']}
        answer={3}
        hint="After a measurement, where does the arrow point, and does it remember where it was?"
        why="A gate moves the arrow by a rule, so running the rule backwards restores it. A measurement throws the arrow onto the answer it gave and forgets where it came from. That is why a program measures last."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'puzzle',
    title: 'Puzzle: land the arrow',
    body: (
      <p>
        Start from {ONE} this time. Reach the arrow at 45 degrees using only X, Z and H. Two gates will do it, and
        there is more than one way.
      </p>
    ),
    task: 'Take |1⟩ to 45 degrees',
    render: ({ complete }) => (
      <BuildProgram
        complete={complete}
        start={90}
        target={45}
        hint="Where does H send |1⟩? Then which mirror flips that to 45? Or flip first, then H."
      />
    ),
    after: (
      <p>
        H then Z, or X then H. Planning a route for the arrow is what writing a quantum program is, and a real
        compiler does the same thing with thousands of gates.
      </p>
    ),
  },
  {
    id: 'predict',
    title: 'Predict a program',
    body: (
      <p>
        Here is a three-gate program. Work out where the arrow ends up, commit to an answer, and only then run it
        and measure.
      </p>
    ),
    task: 'Predict, then run the program and measure 100 copies',
    render: ({ complete, done }) => <PredictProgram complete={complete} done={done} />,
    after: (
      <p>
        Z on its own changed nothing you could measure. Put it between two H gates and it became a full flip. A
        change that is invisible on its own and visible after H is the idea the next chapter is built on.
      </p>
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
            <b>A gate moves the arrow by a rule.</b> X is the mirror at 45 degrees and flips 0 and 1. Z is the
            mirror along {ZERO} and changes nothing a measurement can see. H is the mirror at 22.5 degrees and
            turns a certain answer into a fair coin.
          </li>
          <li>
            <b>A turn reaches any arrow</b>, so a program can set any odds it wants.
          </li>
          <li>
            <b>A program is gates in order.</b> Order matters, every gate can be undone, and only the measurement
            at the end cannot.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: every gate here keeps the arrow on the half circle. Real machines also have gates that
          turn the arrow out of it, into the twist called phase, where Z does something you can draw. That needs
          the sphere, and it comes in unit 2.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'You can move a qubit.',
  text: 'Gates are mirrors and turns, a program is gates in a row, and the arrow remembers every one of them until you measure. Next: what happens when two routes to the same answer meet.',
}

import Choice from '../player/Choice'
import { BoxAsSign, HiddenRule, OneTry, PiecesOfRules, TwoInputBox } from './AnsweredInOneTryWidgets'

// Q-Path chapter 14: a question answered in one try. The first chapter of
// unit 4, for a reader who has done chapter 13. The arc: a box holds one of
// four rules and the reader must say whether it is constant or balanced;
// asking classically takes two questions, and one can never settle it; a
// quantum box takes every input at once and writes its answer as a sign on
// each input's bar; H before and H after turn those signs into one answer,
// 0 for constant and 1 for balanced, in one try; the reason is chapter 3's
// pieces, which add when the signs agree and cancel when they differ; the
// same program on a two-input box, and on a thousand-input box, still asks
// once; and the honest frame: a contrived puzzle, but the first proof that
// cancelling paths beats asking.
//
// The maths is lib/qpathMany.js (signFlip is the box) and
// lib/qpathQubit.js (hPieces); the figures are in AnsweredInOneTryWidgets.jsx.

const ZERO = <span className="qpc-ket">|0⟩</span>
const ONE = <span className="qpc-ket">|1⟩</span>

/* ── The steps ───────────────────────────────────────────── */

export const STEPS = [
  {
    id: 'hidden-rule',
    title: 'A box with a hidden rule',
    body: (
      <p>
        The box takes one bit in and gives one bit out. Inside is one of four rules: always 0, always 1, same (0
        gives 0, 1 gives 1) or opposite (0 gives 1, 1 gives 0). The first two are <b>constant</b>: the same answer
        whatever goes in. The other two are <b>balanced</b>: one 0 and one 1. Ask the box and say which kind it
        holds.
      </p>
    ),
    task: 'Ask the box, then classify the rule',
    render: ({ complete }) => <HiddenRule complete={complete} />,
    after: (
      <p>
        Two questions, one per input. The counter reads 2 because you needed both answers: the first one on its
        own could have come from a constant rule or a balanced one.
      </p>
    ),
  },
  {
    id: 'one-question',
    title: 'Can one question ever do it?',
    body: <p>Suppose you may ask the box only once, with 0 or with 1, and then you must decide.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Can a single classical question tell constant from balanced every time?"
        options={[
          'Yes, ask with 0 and look at the answer',
          'Yes, as long as the answer is 1',
          'No. Each answer is shared by one constant rule and one balanced rule',
        ]}
        answer={2}
        hint="If you ask with 0 and get 0, which rules could the box hold? Is there one of each kind?"
        why="Ask with 0 and get 0: it could be always 0 (constant) or same (balanced). Ask with 1 and get 1: always 1 or same. Every answer to every single question leaves one of each kind standing, so two questions is the classical floor."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'box-sign',
    title: 'The box writes its answer as a sign',
    body: (
      <p>
        Now the box is a gate on a qubit. Put the qubit halfway, so it carries one bar for the input 0 and one bar
        for the input 1, both inputs at once. The box answers each input on its own bar: where the answer is 1 it
        turns the bar negative, where the answer is 0 it leaves it alone. Try every rule.
      </p>
    ),
    task: 'Pick each of the four rules and watch the bars',
    render: ({ complete }) => <BoxAsSign complete={complete} />,
    after: (
      <p>
        The box answered both inputs in one go, but the chances did not move: 50 per cent each, whatever the rule.
        A sign is invisible to a measurement. On its own the box has told you nothing you could read.
      </p>
    ),
  },
  {
    id: 'one-try',
    title: 'One try',
    body: (
      <p>
        Here is the whole program: H, so the qubit carries both inputs; the box; H again; then measure. Pick a
        rule and run it once. Read 0 and the rule is constant. Read 1 and it is balanced.
      </p>
    ),
    task: 'Run all four rules, one try each',
    render: ({ complete }) => <OneTry complete={complete} />,
    after: (
      <p>
        The two constant rules read 0 every time and the two balanced rules read 1 every time, from a single
        question to the box. The second H is what turned the hidden signs into an answer you can read.
      </p>
    ),
  },
  {
    id: 'cancel',
    title: 'Why the second H settles it',
    body: (
      <p>
        Chapter 3 drew H as pieces: each bar is split in two, one piece sent to the answer 0 and one to the answer
        1, and the pieces at each answer add up before you square. The box left a sign on each bar.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="After the box, the second H sends a piece of each bar to the answer 0. When do those two pieces cancel?"
        options={[
          'When the box wrote the same sign on both bars',
          'When the box wrote different signs on the two bars',
          'Never. H always lands on 0',
        ]}
        answer={1}
        hint="Two equal pieces with the same sign add. Two equal pieces with opposite signs cancel. Which rules give the two bars opposite signs?"
        why="A balanced rule turns exactly one bar negative, so the two pieces to 0 are equal and opposite and add to nothing. A constant rule leaves both bars with the same sign, so the pieces to 0 add and the pieces to 1 cancel instead. The answer is decided by whether the signs agree, which is exactly constant against balanced."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'pieces',
    title: 'The pieces, drawn',
    body: (
      <p>
        The same pieces figure as chapter 3, now fed the qubit the box leaves behind. Compare a constant rule with
        a balanced one and watch which answer the pieces add up at.
      </p>
    ),
    task: 'Look at the pieces for a constant rule and for a balanced rule',
    render: ({ complete }) => <PiecesOfRules complete={complete} />,
    after: (
      <p>
        Constant: the pieces to 0 agree and the pieces to 1 cancel. Balanced: the other way round. The box never
        said which input it was answering. The signs it left did the comparing, and H turned the comparison into
        one bar of full height.
      </p>
    ),
  },
  {
    id: 'two-inputs',
    title: 'A bigger box',
    body: (
      <p>
        Now the box takes two bits in, so it has four inputs, and the promise is the same: the rule is constant or
        it is balanced (1 on exactly two of the four inputs). Two qubits with H on both carry all four inputs at
        once. The same program, and the pattern 00 means constant.
      </p>
    ),
    task: 'Run one constant rule and one balanced rule',
    render: ({ complete }) => <TwoInputBox complete={complete} />,
    after: (
      <p>
        Still one question to the box. Four inputs went in together, the box wrote four signs, and the second pair
        of H gates added the pieces: all into 00 when the signs agreed, and none into 00 when half of them
        differed.
      </p>
    ),
  },
  {
    id: 'big-box',
    title: 'Ten bits in',
    body: (
      <p>
        A box with ten bits in has 1,024 inputs. Half of them is 512. A balanced rule answers 1 on exactly 512 of
        them, and you may be unlucky about the order you ask in.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="To be certain, how many questions could a classical reader need in the worst case, and how many runs does the quantum program need?"
        options={['10 questions, against 10 runs', '513 questions, against 1 run', '1,024 questions, against 1,024 runs']}
        answer={1}
        hint="A balanced rule could answer 0 on the first 512 inputs you happen to try. What does the 513th answer tell you?"
        why="Five hundred and twelve answers of 0 in a row still fit a balanced rule, so only the 513th settles it. The quantum program puts ten qubits through H, asks the box once, puts them through H again, and reads all zeros for constant and anything else for balanced."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'honest',
    title: 'What this does and does not show',
    body: (
      <p>
        Nobody needs to classify boxes for a living, and the promise that the rule is constant or balanced is
        doing a lot of the work. It is worth being exact about what you have just seen.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="What did this chapter actually show?"
        options={[
          'A quantum computer answers any question in one try',
          'For one contrived puzzle, with a promise about the rule, cancelling paths beats asking',
          'A quantum computer is faster at every task',
        ]}
        answer={1}
        hint="How many of the steps depended on the promise? And did any step speed up a task that was not this puzzle?"
        why="The puzzle is contrived and the promise is what makes one run enough. What it proves is the mechanism: a box asked with every input at once writes its answers as signs, and H turns agreeing signs into one answer and disagreeing signs into another. The next two chapters use that same mechanism on problems people do care about."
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
            <b>A box can be asked with every input at once.</b> H puts a bar on each input, and the box writes its
            answer on each bar as a sign, which no measurement can see on its own.
          </li>
          <li>
            <b>H after the box compares the signs.</b> Pieces that agree add into one answer; pieces that differ
            cancel. One run reads constant or balanced for certain.
          </li>
          <li>
            <b>The win is real and the problem is contrived.</b> One run against 513 questions, for a puzzle built
            around a promise. The mechanism is what carries forward.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: this is the Deutsch-Jozsa algorithm, and the box is an oracle. A real box flips a
          target qubit rather than writing a sign, but with the target set to {ONE} passed through H the flip comes
          out as a sign on the input, which is called phase kickback. Reading {ZERO} for constant is the same
          interference as chapter 3's fringe, on every input at once.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'One question, every input.',
  text: 'A box asked with all its inputs at once writes its answers as signs, and a second H turns agreeing signs into one answer and disagreeing signs into another. Next: the same sign trick, repeated, to find one box among many.',
}

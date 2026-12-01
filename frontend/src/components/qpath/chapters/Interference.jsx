import Choice from '../player/Choice'
import { AimCertain, FringeTrace, PathSum, PeekRun, SignFlip } from './InterferenceWidgets'

// Q-Path chapter 3: interference. For a reader who has done chapters 1 and
// 2. The arc: for marbles, chances add; for a qubit, it is the shadows that
// add, and a shadow can be negative. H sends each shadow to both answers as
// a signed piece; at an answer the two pieces add or cancel, and only then
// is the sum squared. A sign flip in between (Z) swaps which answer cancels;
// a turn in between sweeps a smooth curve, the fringe; a measurement in
// between throws away one path and the cancelling stops. The edge of a
// quantum computer is arranging the pieces so wrong answers cancel.
//
// Still real amplitudes on the half circle (lib/qpathQubit.js::hPieces);
// a phase is a sign here, and the recap says the sphere is coming.

const ZERO = <span className="qpc-ket">|0⟩</span>
const ONE = <span className="qpc-ket">|1⟩</span>

/* ── The steps ───────────────────────────────────────────── */

export const STEPS = [
  {
    id: 'marbles',
    title: 'Two ways to the same place',
    body: (
      <p>
        Drop a marble into a box with two routes to bin A. Some marbles take the left route, some the right, and
        the chance of ending in A is the two chances added together. Think about what adding a route can do.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="A second route to bin A is opened up. Can the chance of a marble ending in A go down?"
        options={['No. Another way in can only add to the chance', 'Yes, if the new route is narrow', 'Yes, routes can cancel each other']}
        answer={0}
        hint="A marble takes one route or the other. Each route only ever delivers marbles."
        why="For marbles, chances add. Keep this answer in mind, because a qubit is about to break it."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'pieces',
    title: 'H sends every shadow both ways',
    body: (
      <p>
        Here is the H gate written as routes. The arrow's shadow along {ZERO} is split into two equal pieces, one
        sent to the answer 0 and one to the answer 1. The shadow along {ONE} is split the same way, except that
        its piece sent to 1 is <b>flipped negative</b>. At each answer the two pieces add up. Drag the input arrow
        and watch the pieces.
      </p>
    ),
    task: 'Find the arrow whose two pieces to 1 cancel',
    render: ({ complete }) => <PathSum complete={complete} cancelAt={1} start={20} />,
    after: (
      <p>
        At 45 degrees the two shadows are equal, so the pieces to 1 are equal and opposite and add to nothing. The
        pieces to 0 both point up and add to 1. That is why H sends the halfway arrow straight to {ZERO}.
      </p>
    ),
  },
  {
    id: 'cancel-check',
    title: 'Pieces add before you square',
    body: (
      <p>
        At 45 degrees the pieces to 1 are plus 0.5 and minus 0.5. For marbles you would add two chances. For a
        qubit you add the pieces first, and only then square to get the chance.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Pieces of +0.5 and −0.5 arrive at the answer 1. What is the chance of measuring 1?"
        options={['0.5, the two chances of 0.25 added', '0, the pieces cancel and zero squared is zero', '0.25']}
        answer={1}
        hint="Add the two pieces first. What do you get before squaring?"
        why="0.5 minus 0.5 is 0, and 0 squared is 0. Two routes to the same answer wiped each other out. This is interference, and no marble can do it."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'sign',
    title: 'Flip a sign, flip the answer',
    body: (
      <p>
        The Z gate from chapter 2 flips the sign of the shadow along {ONE}. Flipping that sign flips the piece it
        sends, so the pieces that used to cancel now add, and the ones that added now cancel. Try H with Z off,
        then with Z on.
      </p>
    ),
    task: 'Apply H with Z off and with Z on',
    render: ({ complete }) => <SignFlip complete={complete} />,
    after: (
      <p>
        Z moved no odds on its own, chapter 2 showed that. But it flipped a sign, and the sign decides which answer
        the pieces cancel at. A change nobody can measure directly becomes a certain 1 after H.
      </p>
    ),
  },
  {
    id: 'fringe',
    title: 'A knob in between',
    body: (
      <p>
        Instead of a full sign flip, put a turn between the two H gates and sweep it. The chance of 0 at the end
        traces a smooth curve: all the pieces adding, then partly cancelling, then cancelling completely.
      </p>
    ),
    task: 'Sweep the turn to trace the curve',
    render: ({ complete }) => <FringeTrace complete={complete} need={10} />,
    after: (
      <p>
        This curve is called an <b>interference fringe</b>. Every quantum algorithm is a way of setting a knob like
        this so that the answer you want ends up at the top of the curve and the answers you do not want end up at
        the bottom.
      </p>
    ),
  },
  {
    id: 'fringe-check',
    title: 'Read the curve',
    body: <p>Use the curve you traced, or follow the arrow: H sends {ZERO} to 45, the turn adds to that, and H reflects it back.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="The turn between the two H gates is 60 degrees. What is the chance of 0 at the end?"
        options={['0.75', '0.5', '0.25', '0']}
        answer={2}
        hint="After H and the turn the arrow is at 105 degrees, which is the same arrow as minus 75. Reflect that in the H mirror and find the shadow along |0⟩."
        why="The arrow ends at minus 60 degrees. Its shadow along |0⟩ is 0.5, and 0.5 squared is 0.25. Halfway between the top of the curve and the bottom in angle is not halfway in chance."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'peek',
    title: 'Peeking in the middle',
    body: (
      <p>
        Program A is H then H: the pieces to 1 cancel and it gives 0 every time. Program B is the same, but the
        qubit is measured between the two H gates and the answer is thrown away without being read. Run both.
      </p>
    ),
    task: 'Run both programs',
    render: ({ complete }) => <PeekRun complete={complete} />,
    after: (
      <p>
        One measurement in the middle, even one nobody reads, and the cancelling is gone: B is a fair coin. The
        measurement threw the arrow onto {ZERO} or {ONE}, so only one route was left, and one route has nothing to
        cancel against.
      </p>
    ),
  },
  {
    id: 'peek-check',
    title: 'Why peeking breaks it',
    body: <p>Say in words what the measurement in the middle did.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Why does measuring between the two H gates stop the pieces cancelling?"
        options={[
          'It adds noise to the qubit',
          'It flips a sign, like Z',
          'It picks one route, so there is no second piece left to cancel the first',
        ]}
        answer={2}
        hint="After a measurement the arrow points straight at |0⟩ or |1⟩. How many shadows does such an arrow have?"
        why="Measuring collapses the arrow onto one axis. From there H sends one shadow both ways with nothing to meet it, and you get a coin. Interference needs the qubit left alone until the end."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'aim',
    title: 'Puzzle: cancel the wrong answer',
    body: (
      <p>
        Set the turn so that the program gives 1 every time. You are choosing the knob so that the pieces to 0
        cancel exactly, which is the whole trick of a quantum algorithm in one knob.
      </p>
    ),
    task: 'Make the program give 1 every time',
    render: ({ complete }) => <AimCertain complete={complete} want={1} />,
    after: (
      <p>
        A turn of 90 degrees does it. Grover's search and the factoring algorithm do the same thing with many
        qubits and many knobs: the wrong answers' pieces cancel and the right answer's pieces pile up.
      </p>
    ),
  },
  {
    id: 'waves',
    title: 'Where else pieces cancel',
    body: <p>Pieces that can be negative are what a wave has: a crest and a trough that cancel when they meet.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Which of these works the way the pieces do?"
        options={['Two marbles rolled into one bin', 'Noise-cancelling headphones', 'Two dice added together']}
        answer={1}
        hint="Which one can make something smaller by adding to it?"
        why="The headphones play a sound that is the opposite of the noise, trough against crest, and the two cancel. Sound is a wave with a sign, and so is a qubit's shadow. Marbles and dice only ever add."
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
            <b>Shadows add, chances do not.</b> H sends each shadow to both answers as a signed piece; the pieces at
            an answer add first, and the sum is squared last.
          </li>
          <li>
            <b>A sign decides what cancels.</b> Z flips one, a turn sets it anywhere in between, and the result is a
            fringe from certain 0 to certain 1.
          </li>
          <li>
            <b>A measurement in the middle ends it.</b> One route cannot cancel against nothing, so a quantum
            program measures only at the end.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: a sign is the simplest kind of phase. A real qubit can carry any phase, not just plus or
          minus, and the fringe you traced is then a curve on a sphere. Unit 2 draws it.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'You know where the edge comes from.',
  text: 'A qubit adds signed pieces where a marble adds chances, so routes to a wrong answer can be made to cancel. Everything a quantum computer does better than a classical one is a way of arranging that cancellation.',
}

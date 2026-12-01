import Choice from '../player/Choice'
import { buildSurfaceCode, codeDistance } from '../../../lib/quantum/surfaceCode'
import { DecoderDemo, FlipAndLook, FoolIt, MatchGame } from './ASurfaceOfQubitsWidgets'

// Q-Path error correction, chapter 3: a surface of qubits. For a reader who
// has chapters 1 and 2 of this track (two kinds of mistake, checks read off
// a helper). The arc: nine qubits in a 3 by 3 grid with straight checks
// between them, each lighting when an odd number of its corners flipped; a
// flip in the middle lights two checks, a flip on the left or right side one;
// the lights point to a place; hidden flips are found by the fewest flips
// that explain the lights, and lights out is not enough when the marks and
// the flips together run from side to side; a decoder does the same thing by
// shortest chains; two flips on the top row fool it into completing the
// row, which is a logical error; the width of the grid is the fewest flips
// that can do that; and a 5 by 5 grid at a lower rate holds more.
//
// The maths is lib/quantum/surfaceCode.js (bit flips only, perfect checks,
// a minimum-weight matching decoder); the figure is player/QubitGrid.jsx.

const D5 = buildSurfaceCode(5)
const DIST5 = codeDistance(5)
const FIXES5 = (DIST5 - 1) / 2

/* ── The steps ───────────────────────────────────────────── */

export const STEPS = [
  {
    id: 'centre',
    title: 'A grid of checks',
    body: (
      <p>
        Lay nine qubits out in a 3 by 3 grid. The numbered squares between them are straight checks, read off helpers
        as in chapter 2: each watches the qubits at its corners (four in the middle, two on the top or bottom edge) and
        lights when an odd number of them have flipped. Tap qubit 4, the centre, to flip it.
      </p>
    ),
    task: 'Flip the centre qubit',
    render: ({ complete }) => (
      <FlipAndLook complete={complete} goal={(errors) => errors.size === 1 && errors.has(4)} goalText="flip qubit 4 and nothing else" />
    ),
    after: (
      <p>
        Two checks lit, the two whose corners include the centre. A qubit in the middle is watched from two sides, so a
        flip there lights a pair.
      </p>
    ),
  },
  {
    id: 'side',
    title: 'A side has one watcher',
    body: <p>Clear the grid and flip one qubit in the left or right column, a corner such as qubit 0.</p>,
    task: 'Flip one qubit that lights a single check',
    render: ({ complete }) => (
      <FlipAndLook complete={complete} goal={(errors, lit) => errors.size === 1 && lit.filter(Boolean).length === 1} goalText="one flip that lights exactly one check" />
    ),
    after: (
      <p>
        One light. Every qubit in the left and right columns is watched by a single check, so a chain of flips can end
        on those sides without lighting anything there. Remember the two sides: they matter in a moment.
      </p>
    ),
  },
  {
    id: 'read-lights',
    title: 'Read the lights',
    body: <p>Now go backwards, from lights to a qubit.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Checks 1 and 3 are lit and no other. Which single qubit flipped?"
        options={['Qubit 0', 'Qubit 1', 'Qubit 2', 'Qubit 4']}
        answer={1}
        hint="Check 3 is the small one on the top edge, watching qubits 1 and 2. Which of those does check 1 also watch?"
        why="Qubit 1 is the only qubit both checks watch. On a grid the lights, the syndrome, point to a place."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'match',
    title: 'Find the hidden flips',
    body: (
      <p>
        Now the flips are hidden and you see only the lights. Tap a qubit to mark it as one you will flip back. Put
        every light out. Three rounds: one hidden flip, then two.
      </p>
    ),
    task: 'Win three rounds',
    render: ({ complete }) => <MatchGame complete={complete} />,
    after: (
      <p>
        The fewest marks that put the lights out was the right answer each time. Lights out alone is not enough: marks
        that, with the flips, run from the left side to the right leave every check dark and the qubit wrong.
      </p>
    ),
  },
  {
    id: 'decoder',
    title: 'Let a program guess',
    body: (
      <p>
        That rule, the fewest flips that explain the lights, is what a <b>decoder</b> does. Here each qubit flips by
        itself with a chance of 12 per cent. Press Decode: the dashed lines are the shortest chains it draws between
        lit checks, or from a check out to a side.
      </p>
    ),
    task: 'Decode three rounds that have flips in them',
    render: ({ complete }) => <DecoderDemo complete={complete} d={3} p={0.12} />,
    after: (
      <p>
        Most rounds come out fixed. A lost round is one where the real flips took a longer route than the shortest
        one, so the decoder's fix and the flips together ran across the grid.
      </p>
    ),
  },
  {
    id: 'fool',
    title: 'Fool the decoder',
    body: <p>Make that happen on purpose. Flip qubits 1 and 2, side by side on the top row, then press Decode.</p>,
    task: 'Find flips the decoder undoes the wrong way',
    render: ({ complete }) => <FoolIt complete={complete} />,
    after: (
      <p>
        One light, check 1. The decoder chose qubit 0, one flip being likelier than two. With your two, the whole top
        row is flipped: every check is dark and the stored qubit is wrong. That is a <b>logical error</b>.
      </p>
    ),
  },
  {
    id: 'distance',
    title: 'How many flips it takes',
    body: <p>On the 3 by 3 grid, two flips out of a row of three were enough.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="On a 5 by 5 grid, what is the fewest flips that can fool the decoder?"
        options={['Two', 'Three', 'Five']}
        answer={1}
        hint="The decoder finishes a row with whichever part is shorter. A row of five has five qubits. How many must flip before the missing part is the shorter one?"
        why={`Three of a row of five: the decoder finishes the row with the two that are missing. The fewest flips that run from side to side unseen is the code's distance, ${DIST5} here, and a grid of distance ${DIST5} fixes any ${FIXES5} flips.`}
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'bigger',
    title: 'A bigger grid',
    body: (
      <p>
        The 5 by 5 grid has {D5.nData} qubits and {D5.stabs.length} straight checks. Each qubit flips with a chance of
        8 per cent. Decode three rounds.
      </p>
    ),
    task: 'Decode three rounds that have flips in them',
    render: ({ complete }) => <DecoderDemo complete={complete} d={5} p={0.08} />,
    after: (
      <p>
        More flips per round, and still mostly fixed. A wider grid needs more flips in the wrong places before the
        decoder is fooled. Whether that always helps is the next chapter.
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
            <b>Checks on a grid point to a place.</b> Each lit square says an odd number of its corners flipped.
          </li>
          <li>
            <b>A decoder picks the shortest explanation.</b> It joins the lit checks by the fewest flips, and it is fooled
            when the real flips took the long way.
          </li>
          <li>
            <b>The distance is the shortest way across.</b> A grid d wide needs (d + 1) / 2 flips on one row to fool its
            decoder.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: this is the rotated surface code. The squares are its Z stabilisers, which catch bit flips; X
          stabilisers sit on the other squares and catch sign flips the same way, and are not drawn. The decoder is
          minimum-weight perfect matching, a chain of flips from side to side is a logical X error, and the width of the
          grid is the code distance.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'You have seen the surface code.',
  text: 'Qubits in a grid, checks between them, and a decoder that joins the lights by the shortest chains. Next: whether a bigger grid always helps. It does only when each qubit is good enough.',
}

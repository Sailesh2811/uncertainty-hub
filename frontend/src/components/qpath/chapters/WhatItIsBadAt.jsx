import { groverChance } from '../../../lib/qpathMany'
import Choice from '../player/Choice'
import { LoadingCost, NoPeeking, TenLooks } from './WhatItIsBadAtWidgets'

// Q-Path chapter 17: what it is bad at. The last chapter of unit 4, short
// on purpose, for a reader who has done chapters 14 to 16. The arc: eight
// bars measured ten times never show themselves, only patterns, so n qubits
// hand out n bits a run however many bars they hold; looking in the middle
// of a search turns the bars into one pattern and the search falls back to
// one blind guess; the speed-ups so far differ wildly (a rhythm: huge; a
// search: a square root; adding numbers: none); writing a list into the
// machine costs a step per item, more than a search of it saves; so a
// quantum computer is a special tool beside a laptop, not a faster laptop.
//
// The maths is lib/qpathMany.js (productN, measureAllN, signFlip,
// diffusion, groverChance, bestRounds); the figures are in
// WhatItIsBadAtWidgets.jsx.

const CLEAN = Math.round(groverChance(3, '101', 2) * 1000) / 10

/* ── The steps ───────────────────────────────────────────── */

export const STEPS = [
  {
    id: 'ten-looks',
    title: 'The bars never show',
    body: (
      <p>
        Three qubits hold eight bars, each with its own height. This figure draws them, because it is a
        simulation. A real machine never shows them to you: each measurement hands back one pattern. Measure ten
        fresh copies.
      </p>
    ),
    task: 'Measure ten copies',
    render: ({ complete }) => <TenLooks complete={complete} />,
    after: (
      <p>
        Ten measurements gave ten patterns of three bits. Every bar is in the machine, but what comes out of one
        run is one pattern, never the list of bars.
      </p>
    ),
  },
  {
    id: 'bits-out',
    title: 'How much comes out',
    body: (
      <p>
        Thirty qubits hold about a billion bars, one per pattern of thirty bits. It is tempting to think of that
        as a billion numbers stored and read for free.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="How much does one run of a thirty-qubit machine hand back?"
        options={['A billion numbers, one per bar', 'Thirty bits: one pattern', 'About a megabyte']}
        answer={1}
        hint="What did each measurement in the last step give you?"
        why="A measurement reads each qubit once, so thirty qubits give thirty bits per run. The billion bars are real, but they are only useful if a program like the last three chapters' makes the answer you want the likely pattern before you look."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'no-peeking',
    title: 'No peeking',
    body: (
      <p>
        Chapter 15's search reached {CLEAN} per cent in two rounds. Suppose you look once, just after the first ask
        of the box, to check how it is going, and then finish the rounds. Run the search both ways.
      </p>
    ),
    task: 'Run the search without and with a peek',
    render: ({ complete }) => <NoPeeking complete={complete} />,
    after: (
      <p>
        The peek collapsed the eight bars to one pattern, and the reflections that follow had nothing to swing.
        A quantum program must run to the end without being looked at; the only look is the last one.
      </p>
    ),
  },
  {
    id: 'which-speedup',
    title: 'Which problems gain what',
    body: (
      <p>
        You have now seen three programs: one answered a puzzle in one try, one searched, one found a rhythm. Most
        everyday tasks are none of these.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Finding a rhythm, searching a list, adding up a column of numbers: how much faster is each on a quantum computer?"
        options={[
          'All three are hugely faster',
          'Rhythm: hugely faster. Search: a square root faster. Adding up: no faster at all',
          'Search: hugely faster. Rhythm and adding up: a square root faster',
        ]}
        answer={1}
        hint="Chapter 15 ended on a square root. Chapter 16 said the rhythm gain goes far beyond it. Is there any interference trick in adding numbers?"
        why="Finding a rhythm turns a walk round a huge loop into a few measured shots. Search saves a square root: a million boxes in under a thousand rounds. Adding a column needs every number read once, and no cancelling of paths changes that; a laptop does it faster and cheaper."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'loading',
    title: 'Getting the data in',
    body: (
      <p>
        Chapter 15 assumed the box already knew the prize. If the boxes are a list of real data, every item must
        be written into the machine first, at least one step per item. Compare that with the search rounds.
      </p>
    ),
    task: 'Slide to the smallest and the largest list',
    render: ({ complete }) => <LoadingCost complete={complete} />,
    after: (
      <p>
        Loading always costs more than the square root saves, at every size. Search pays off only when the box is
        a circuit that recognises the answer, not a table copied in from outside.
      </p>
    ),
  },
  {
    id: 'laptop',
    title: 'Not a faster laptop',
    body: (
      <p>
        Put the pieces together: one pattern out per run, no looking midway, big gains only for problems with
        hidden structure, and data that is slow to load.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Will a quantum computer replace your laptop?"
        options={[
          'Yes, once it has enough qubits',
          'No. It is a special tool for a few problems with the right structure, used alongside ordinary computers',
          'No, because quantum computers are slower at everything',
        ]}
        answer={1}
        hint="Which of this unit's programs would help you write an email or add up a bill?"
        why="For most tasks there is no interference trick to play, and a quantum computer would be slower and far more expensive. For a few problems, finding rhythms, simulating molecules, some searches, it can do what no laptop can. The two work together."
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
            <b>One run gives one pattern.</b> The bars are never read out; n qubits hand back n bits, so a program
            must make the wanted answer likely before the only look.
          </li>
          <li>
            <b>Looking midway ruins it.</b> A measurement collapses the bars, and a search that is peeked at falls
            back to a blind guess.
          </li>
          <li>
            <b>The gain depends on the problem.</b> Huge for rhythms, a square root for search, nothing for adding
            numbers, and loading data can eat any saving.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: the problems a quantum computer solves efficiently form a class called BQP. It contains
          factoring, which no one knows how to do quickly on an ordinary computer, but nobody expects it to contain
          every hard problem. The honest rule for any claim of a quantum speed-up: ask what the answer is, how it
          comes out in a few bits, and how the data gets in.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'A special tool, honestly described.',
  text: 'One pattern out per run, no peeking, big gains only for the right structure, and data that is slow to load. Next: the noise that makes even those gains hard to reach on a real machine.',
}

import Choice from '../player/Choice'
import { Doubling, PatternWalk, PilesGame, TerrainWalk } from './AProblemAsALandscapeWidgets'

// Optimisation and finance, chapter 1: a problem as a landscape. The first
// chapter of the track, for a reader who has finished the spine. The arc: a
// hard choice is a list of yes-or-no decisions with a score, and lower is
// better; the scores laid out side by side are a landscape with a lowest
// point; the obvious way to search it, step only downhill, gets stuck in a
// dip that is not the bottom; the same thing happens on the patterns of the
// piles game; and listing every pattern instead doubles with each decision,
// which is why the search is hard at all. Chapter 2 writes the same game in
// qubits.
//
// The scores come from lib/quantum/adiabatic.js::partitionCosts and the
// figures are in AProblemAsALandscapeWidgets.jsx.

/* ── The steps ───────────────────────────────────────────── */

export const STEPS = [
  {
    id: 'piles',
    title: 'A choice with a score',
    body: (
      <p>
        Four numbers, 5, 2, 3, 4, go into two piles, and the piles should add up to the same. The 5 stays in pile
        A, so there are three decisions: which pile the 2, the 3 and the 4 go in. Give the choice a <b>score</b>:
        the difference of the two piles, squared. Lower is better, and 0 means the piles are equal.
      </p>
    ),
    task: 'Move chips between the piles until the score is 0',
    render: ({ complete }) => <PilesGame complete={complete} />,
    after: (
      <p>
        5 and 2 against 3 and 4: seven and seven, score 0. A score turns "is this a good choice" into a number,
        and the task into finding the choice with the lowest one. The physicists' word for this score is{' '}
        <b>energy</b>, and the track uses both words for the same thing.
      </p>
    ),
  },
  {
    id: 'score',
    title: 'Read a score off the rule',
    body: <p>Use the rule: the difference of the piles, squared.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Pile A holds 5 and 3, pile B holds 2 and 4. What is the score?"
        options={['0', '2', '4', '16']}
        answer={2}
        hint="Add each pile up first. Then take the difference, and square it."
        why="Eight against six, a difference of two, squared is four. Not the answer, but close to it: a score says how far from the answer a choice is, not only whether it is one."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'terrain',
    title: 'Lay the scores out as ground',
    body: (
      <p>
        Put every choice in a row and draw its score as the height of the ground there. The task is now to find
        the lowest point. Here is a terrain with twelve positions. Walk the ball by one rule: step only to a
        neighbour that is lower.
      </p>
    ),
    task: 'Walk the ball until it can go no further',
    render: ({ complete }) => <TerrainWalk complete={complete} start={1} />,
    after: (
      <p>
        It stops at position 3, height 4, with the real bottom at position 10, height 0, out of reach. A dip that
        is not the bottom is called a <b>local minimum</b>, and a walk that only goes downhill ends in the first
        one it meets.
      </p>
    ),
  },
  {
    id: 'starts',
    title: 'Where you start decides where you end',
    body: <p>Same terrain, same rule, a different starting position.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="From which starting positions does the downhill rule reach the bottom at 10, whichever lower neighbour it takes?"
        options={['Only 10 itself', 'Positions 7 to 11', 'Positions 4 to 11', 'Every position']}
        answer={1}
        hint="From position 6, height 8, both neighbours are lower. Which way leads to the bottom, and which way leads to the dip at 3?"
        why="From 7 to 11 every downhill step leads to 10. From 6 it depends on the first step, and from 0 to 5 the walk ends in the dip at 3. The rule has no memory and no view: it only knows the two neighbours."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'walk',
    title: 'The same walk on the piles',
    body: (
      <p>
        The piles game has eight choices, one per pattern of three bits, where 0 means the number stays in pile A
        and 1 means it moves to pile B. A step is one change of one decision. Start at 100 and take the best single
        change, as long as it lowers the score.
      </p>
    ),
    task: 'Walk from 100 until no single change helps',
    render: ({ complete }) => <PatternWalk complete={complete} start="100" />,
    after: (
      <p>
        100 steps to 101, score 4, and stops. 011, the answer, is two changes away, and both of those changes on
        their own make the score worse. This is <b>local search</b>, the workhorse of optimisation, and this is
        how it gets stuck.
      </p>
    ),
  },
  {
    id: 'two-changes',
    title: 'Why the walk cannot see the answer',
    body: <p>Look at the scores one change away from 101: 001 is 36, 111 is 16, 100 is 100.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="101 scores 4 and 011 scores 0. What stops the downhill walk getting from one to the other?"
        options={[
          'Nothing. One more step reaches it',
          'It needs two changes, and each one alone raises the score',
          '011 is not a pattern the game allows',
        ]}
        answer={1}
        hint="How many bits differ between 101 and 011? And what does each of those single changes score?"
        why="101 and 011 differ in two bits. Changing the first gives 001, score 36; changing the second gives 111, score 16. The walk would have to go uphill first, and the rule forbids it."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'doubling',
    title: 'Why not list them all',
    body: (
      <p>
        Three decisions have eight patterns, and a list of eight is easy. Each extra decision doubles the list.
        Drag the slider and watch what a computer checking a billion patterns a second would need.
      </p>
    ),
    task: 'Take the slider to 40 decisions',
    render: ({ complete }) => <Doubling complete={complete} start={3} target={40} />,
    after: (
      <p>
        Forty decisions is about twenty minutes. Sixty is decades. A delivery route, a shift rota or a portfolio
        has hundreds of decisions, so listing is out, and so is walking downhill. Everything that follows is a
        way between the two.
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
            <b>A choice has a score, and lower is better.</b> The decisions are bits, the score is a number, and the
            task is the pattern with the lowest score.
          </li>
          <li>
            <b>The scores are a landscape.</b> Walking downhill finds a dip, and a dip is not always the bottom. The
            answer can sit two changes away, each one uphill.
          </li>
          <li>
            <b>Listing every pattern doubles with each decision.</b> Fine at twenty, hopeless at sixty, and real
            problems have hundreds.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: the score is called the objective function, the dip a local minimum, the walk local
          search, and the piles game number partitioning, one of the classic hard problems. Chapter 2 writes the
          same game on three qubits and calls the score an energy.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'You can see the landscape.',
  text: 'A hard choice is a landscape of scores with a lowest point, a downhill walk gets stuck in a dip, and listing every pattern doubles with each decision. Chapter 2 puts one qubit on each decision and reads the answer off the lowest bar.',
}

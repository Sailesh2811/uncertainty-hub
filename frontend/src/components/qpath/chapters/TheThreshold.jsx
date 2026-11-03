import Choice from '../player/Choice'
import { ErrorRain, GridRace, LambdaLadder } from './TheThresholdWidgets'

// Q-Path error correction, chapter 4: the threshold. For a reader who has
// the surface code of chapter 3 (checks on a grid, a decoder, a logical
// error, the distance). The arc: rain flips on the 3 by 3 at a chosen rate
// and count the rounds lost; a grid is worth its qubits only when it loses
// fewer rounds than one bare qubit would; race the 3 by 3 against the 5 by 5
// and the bigger grid wins at low noise and loses at high noise; the rate
// where the two cross is the threshold, near 10 per cent in this picture;
// well below it each step of width divides the losses by a steady factor;
// that factor decides how many steps a target needs; and a real chip,
// whose threshold is near 1 per cent once gates and readings can fail too,
// showed the losses falling with size in 2024.
//
// The maths is lib/quantum/surfaceCode.js (logicalErrorRate, lambdaOf);
// the figures are player/QubitGrid.jsx, LevelBars.jsx and Plot.jsx.

/* ── The steps ───────────────────────────────────────────── */

export const STEPS = [
  {
    id: 'rain',
    title: 'Error rain',
    body: (
      <p>
        Each round, every qubit of the 3 by 3 grid flips by itself with the same chance, the <b>error rate</b>, and
        the decoder of chapter 3 makes its fix. A round is <b>lost</b> when the flips and the fix together run from
        side to side. Set the rate to 10 per cent and run ten rounds.
      </p>
    ),
    task: 'Run ten rounds at 10 per cent',
    render: ({ complete }) => <ErrorRain complete={complete} />,
    after: (
      <p>
        Some rounds lost, most kept. Try 2 per cent and 20 per cent as well: the share lost grows much faster than the
        error rate does.
      </p>
    ),
  },
  {
    id: 'helps-when',
    title: 'When the grid is worth it',
    body: <p>The grid stores one qubit's worth of data on nine qubits.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="A single bare qubit is wrong after a round with the same chance as each qubit of the grid. When is the grid worth its nine qubits?"
        options={['Always: more qubits, more protection', 'When the grid loses a smaller share of rounds than that chance', 'Only when the chance is zero']}
        answer={1}
        hint="Compare the grid with the thing it replaces: one qubit on its own."
        why="The grid has to beat one bare qubit. If it loses more rounds than a lone qubit would go wrong, its eight extra qubits only added places for flips to happen."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'race-low',
    title: 'Race the grids at low noise',
    body: (
      <p>
        Now pit the 3 by 3 against the 5 by 5. A race runs 3000 rounds of each at the rate you pick and draws the share
        each one lost. Find a rate where the bigger grid loses fewer rounds.
      </p>
    ),
    task: 'Find a rate of 8 per cent or less where the 5 by 5 wins',
    render: ({ complete }) => <GridRace complete={complete} goal="wins" start={0.15} />,
    after: (
      <p>
        At low noise the bigger grid wins, by a long way at 2 per cent: fooling it takes three flips in the wrong places,
        where the 3 by 3 needs only two.
      </p>
    ),
  },
  {
    id: 'race-high',
    title: 'Race the grids at high noise',
    body: <p>Now look for the opposite: a rate where the bigger grid loses more rounds than the smaller one.</p>,
    task: 'Find a rate of 12 per cent or more where the 5 by 5 loses',
    render: ({ complete }) => <GridRace complete={complete} goal="loses" start={0.05} />,
    after: (
      <p>
        At high noise the 5 by 5 loses more. More qubits means more flips each round, and past some rate they arrive
        faster than the extra width can catch them.
      </p>
    ),
  },
  {
    id: 'threshold',
    title: 'Where the curves cross',
    body: <p>Look at where the two curves swapped places in your races.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Below some error rate the bigger grid wins and above it the bigger grid loses. What is that rate called, and where is it here?"
        options={['The distance, at 5', 'The threshold, near 10 per cent', 'The threshold, near 1 per cent']}
        answer={1}
        hint="The 5 by 5 won at 8 per cent and lost at 12. The crossing lies between."
        why="It is the threshold, near 10 per cent in this picture. Below it every step up in width helps; above it, none does."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'ladder',
    title: 'What one step buys',
    body: (
      <p>
        At 5 per cent, well under the threshold, run the 3 by 3, the 5 by 5 and the 7 by 7. The number between two
        widths is how many times fewer rounds the wider grid loses.
      </p>
    ),
    task: 'Run all three grids',
    render: ({ complete }) => <LambdaLadder complete={complete} />,
    after: (
      <p>
        Each step of width divided the losses again, by roughly two. Keep dividing and a stored qubit can be made to
        outlast any computation, at a price in qubits.
      </p>
    ),
  },
  {
    id: 'lambda-steps',
    title: 'Counting the steps',
    body: <p>Suppose each step of width halves the losses.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="How many steps take the losses from 1 round in a thousand to 1 in a million?"
        options={['3', 'About 10', 'About 1000']}
        answer={1}
        hint="A million is a thousand times a thousand. How many halvings make a thousand?"
        why="Ten halvings divide by 1024, about a thousand, so about ten steps, each two qubits wider. The size of the factor per step decides how large a machine must be: a factor of 10 per step would need only three."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'real-chip',
    title: 'A real chip',
    body: (
      <p>
        This picture flips only the qubits and reads every check perfectly. On a real chip the gates and the helper
        readings fail too, and the threshold falls to about 1 per cent. Google's 2024 chip had errors near 0.5 per cent.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Did a bigger grid help on that chip?"
        options={['No: 0.5 per cent is not close enough to zero', 'Yes: 0.5 per cent is under the 1 per cent threshold', 'No: the threshold is 10 per cent']}
        answer={1}
        hint="Which threshold applies to a chip whose gates and readings can fail?"
        why="Under the threshold, so each step of width helped: from 3 by 3 to 5 by 5 to 7 by 7 the losses fell by a factor of about 2.1 per step. It was the first chip to show losses shrinking as the grid grew."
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
            <b>Bigger helps only below a threshold.</b> Under it each step of width divides the losses; over it a bigger
            grid loses more.
          </li>
          <li>
            <b>The threshold depends on what can fail.</b> Near 10 per cent when only the qubits flip, near 1 per cent
            when gates and readings fail too.
          </li>
          <li>
            <b>What one step buys is the number to watch.</b> Roughly two here at 5 per cent, and 2.1 on Google's 2024
            chip.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: flipping only the data qubits, with perfect checks, is the code-capacity noise model. Letting
          every gate, reset and reading fail is circuit-level noise, and it brings the surface code's threshold to about
          1 per cent. The factor between distance d and d + 2 is called Lambda; Google's Willow chip reported about 2.1
          in 2024.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'Below the threshold, size buys safety.',
  text: 'Each step of width divides the losses, but only when each qubit is good enough. Next: how many noisy qubits one clean qubit costs.',
}

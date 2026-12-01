import Choice from '../player/Choice'
import { ColourSquare, LandscapeMap, MixTurn, ScoreTurn, TuneRun, TwoRounds } from './AlternatingTurnsWidgets'

// Optimisation and finance, chapter 4: alternating turns. The arc: a new
// small problem, colouring the corners of a square so no side joins two
// corners of the same colour, has two answers in sixteen. The even spread
// hits one 1 time in 8. A gate machine cannot run chapter 3's smooth blend,
// so it takes it in two alternating turns: a score turn that writes each
// colouring's score into its hidden dial (no chance moves), then a mixing
// turn that turns those dials into odds (the answers pass 50 per cent).
// The two angles make a landscape, a classical tuner climbs it in 77
// tries, and two rounds reach an answer every time. This is QAOA. Chapter
// 5 asks where any of it beats a good classical method.
//
// Every number comes from lib/quantum/qaoa.js through lib/qpathOptimise.js,
// and the figures are in AlternatingTurnsWidgets.jsx.

export const STEPS = [
  {
    id: 'colour',
    title: 'A new problem: colour the square',
    body: (
      <p>
        Colour the four corners of a square, each one of two colours. The <b>score</b> is the number of sides
        that join two corners of the same colour. Lower is better. Each corner is a yes-or-no decision, so this
        is four qubits.
      </p>
    ),
    task: 'Colour the corners to score 0',
    render: ({ complete }) => <ColourSquare complete={complete} />,
    after: (
      <p>
        Alternate the colours round the square: 0101 or 1010, score 0. Two answers out of sixteen colourings.
        Splitting a network in two so as many links as possible cross the split is called <b>Max-Cut</b>, and
        this is its smallest interesting case.
      </p>
    ),
  },
  {
    id: 'spread-odds',
    title: 'Guessing again',
    body: <p>H on all four qubits gives sixteen bars of the same height.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="One measurement of the even spread of four qubits. How often does it give one of the two answers?"
        options={['1 in 16', '1 in 8', '1 in 2', 'Every time']}
        answer={1}
        hint="Each colouring has a chance of 1 in 16. How many colourings are answers?"
        why="Two answers, each 1 in 16: 1 in 8 together. The two turns that follow should do better."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'score-turn',
    title: 'The score turn',
    body: (
      <p>
        A gate machine cannot blend smoothly, so it takes the blend in turns. The first, the <b>score turn</b>,
        turns each colouring's hidden dial (from unit 2) by an amount set by its score. Turn it and watch the
        dials and the chances.
      </p>
    ),
    task: 'Set the score turn so 0101 points to a half turn and 0001 straight down',
    render: ({ complete }) => <ScoreTurn complete={complete} />,
    after: (
      <p>
        At 67.5° the three dials point three different ways, one per score, and the sixteen chances have not
        moved at all. The score is written into the dials, where no measurement can see it yet.
      </p>
    ),
  },
  {
    id: 'mix-turn',
    title: 'The mixing turn',
    body: (
      <p>
        The second turn, the <b>mixing turn</b>, is the same small turn on every qubit, which mixes the dials
        together as H did in unit 1. Keep the score turn at 67.5° and turn the mixing turn.
      </p>
    ),
    task: 'Lift the two answers above 50 per cent together',
    render: ({ complete }) => <MixTurn complete={complete} gamma={67.5} />,
    after: (
      <p>
        Around 22.5° the answers rise above half, from 12.5 per cent. The mixing turn adds the dials together,
        and dials that point the right ways add up on the answers. That is interference, steered by the score.
      </p>
    ),
  },
  {
    id: 'landscape',
    title: 'Two dials, one landscape',
    body: (
      <p>
        Every pair of turns gives an average score over many measurements. Laid out on a grid, the averages are
        a landscape, like chapter 1's terrain, in two directions. Darker is worse.
      </p>
    ),
    task: 'Find turns with an average score of 1.05 or less',
    render: ({ complete }) => <LandscapeMap complete={complete} />,
    after: (
      <p>
        The best one round can do is an average of 1.00, against 2.00 for a random colouring. The landscape has
        more than one pale spot, and they are all equally good.
      </p>
    ),
  },
  {
    id: 'half-shots',
    title: 'Half the shots are answers',
    body: <p>At the best turns, a measurement gives an answer 53 per cent of the time.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="A machine gives an answer half the time and a worse colouring the rest. How do you use it?"
        options={[
          'You cannot: an answer that is right only half the time is useless',
          'Run it several times, work out the score of each colouring it gives, and keep the best',
          'Average the colourings it gives',
        ]}
        answer={1}
        hint="Checking a colouring is easy: count the sides that join two corners of the same colour."
        why="Scoring a colouring takes a moment, so you keep the best of a few runs. Five runs miss an answer only about 2 per cent of the time."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'tune',
    title: 'Let a computer tune the turns',
    body: (
      <p>
        On a real problem nobody can draw the landscape. Instead an ordinary computer tries a pair of turns,
        reads the average score off the quantum machine, and picks the next pair to try. Press Tune.
      </p>
    ),
    task: 'Run the tuner',
    render: ({ complete, done }) => <TuneRun complete={complete} done={done} />,
    after: (
      <p>
        77 tries to reach an average of 1.00, at a different pale spot from the one you found. Each try is a
        whole batch of runs on the quantum machine, so tuning is most of the cost.
      </p>
    ),
  },
  {
    id: 'two-rounds',
    title: 'Two rounds',
    body: (
      <p>
        Nothing stops you taking the two turns twice: score, mix, score, mix, with four angles to tune. More
        rounds are a finer copy of the slow blend of the last chapter.
      </p>
    ),
    task: 'Tune two rounds and reach an answer 99 per cent of the time',
    render: ({ complete }) => <TwoRounds complete={complete} />,
    after: (
      <p>
        One round, 53 per cent. Two rounds, 100 per cent: every measurement is an answer. On this tiny square two
        rounds are enough. On large problems the rounds needed grow, and so does the tuning.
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
            <b>The score turn writes the score into the dials.</b> No chance moves: the information is in the
            hidden angles.
          </li>
          <li>
            <b>The mixing turn turns dials into odds.</b> Pointed the right ways, the dials add up on the answers.
          </li>
          <li>
            <b>A classical tuner sets the turns.</b> It climbs a landscape of average scores, and more rounds reach
            the answer more often.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: this is QAOA, the quantum approximate optimisation algorithm (Farhi, Goldstone and Gutmann,
          2014). The score turn is exp(−iγH_C) for the cost Hamiltonian H_C, the mixing turn exp(−iβΣX), and p
          rounds alternate them. In the limit of many small rounds it becomes chapter 3's slow blend cut into
          slices, which is called Trotterisation.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'You can turn the dials in turns.',
  text: 'A score turn writes the score into the hidden dials, a mixing turn turns them into odds, and a classical tuner sets the angles. Two rounds solve the square every time. Chapter 5 asks the hard question: where does any of this beat a good classical method?',
}

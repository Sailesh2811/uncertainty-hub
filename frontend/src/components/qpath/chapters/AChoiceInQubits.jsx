import Choice from '../player/Choice'
import { DecisionSwitches, LowestBar, MarkAndReflect, SignFlipMeasure, SpreadAndMeasure } from './AChoiceInQubitsWidgets'

// Optimisation and finance, chapter 2: a choice in qubits. The arc: the
// three decisions of the piles game become three qubits, one per decision,
// and every pattern of the qubits carries a score, so the answer is the
// lowest of eight bars. Putting the qubits in the even spread holds all
// eight choices at once, but a measurement then finds the answer only one
// time in eight. Marking the answer with a sign changes nothing a
// measurement sees, until the mark is followed by a reflection about the
// average: two rounds take 011 from 12.5 to 94.5 per cent. The catch, said
// plainly at the end: here the marking gate was told the answer, and a
// real search has to mark by score instead. Chapter 3 finds the answer a
// different way, by turning the score on slowly.
//
// The scores come from lib/quantum/adiabatic.js::partitionCosts through
// lib/qpathOptimise.js, the states from lib/qpathMany.js, and the figures
// are in AChoiceInQubitsWidgets.jsx.

export const STEPS = [
  {
    id: 'switches',
    title: 'One qubit per decision',
    body: (
      <p>
        The piles game from chapter 1 has three decisions: where the 2, the 3 and the 4 go. Give each decision a
        bit: 0 means the number stays in pile A, 1 means it moves to pile B. Three bits, three qubits.
      </p>
    ),
    task: 'Set the switches to the pattern that scores 0',
    render: ({ complete }) => <DecisionSwitches complete={complete} />,
    after: (
      <p>
        011: the 2 stays, the 3 and the 4 move, seven and seven. The answer to the problem is now a pattern of
        bits, which is exactly what measuring three qubits gives you.
      </p>
    ),
  },
  {
    id: 'lowest-bar',
    title: 'Every pattern has a score',
    body: (
      <p>
        Here is the score of every pattern, drawn as a bar. A list of scores, one per pattern, is called a{' '}
        <b>cost function</b>. The answer is the pattern under the lowest bar.
      </p>
    ),
    task: 'Tap the lowest bar',
    render: ({ complete, done }) => <LowestBar complete={complete} done={done} />,
    after: (
      <p>
        With eight bars you can see the lowest at a glance. With sixty decisions there would be a billion billion
        bars, and nobody can draw them. The question is how qubits can find the low bar without
        anyone drawing them all.
      </p>
    ),
  },
  {
    id: 'spread',
    title: 'Hold every choice at once',
    body: (
      <p>
        H on each of the three qubits gives the even spread from unit 3: eight bars of the same height, one per
        pattern. Every choice is in the state at once. Now measure.
      </p>
    ),
    task: 'Make the even spread, then measure 40 copies',
    render: ({ complete }) => <SpreadAndMeasure complete={complete} />,
    after: (
      <p>
        Every pattern turns up, 011 about five times in forty. Holding every choice is not the same as finding
        the good one: the measurement picks a pattern at random.
      </p>
    ),
  },
  {
    id: 'one-in-eight',
    title: 'How often does the spread find it',
    body: <p>Each of the eight bars of the even spread is 0.35 tall, and a chance is the height squared.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="One measurement of the even spread. How often does it give 011?"
        options={['Every time', 'About 1 in 2', '1 in 8', 'Never']}
        answer={2}
        hint="There are eight patterns, all with bars of the same height. Square one height."
        why="0.35 squared is 0.125, one in eight. That is no better than writing down a random pattern, which needs no qubits at all."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'sign-flip',
    title: 'Mark the answer with a sign',
    body: (
      <p>
        A gate can flip the sign of one pattern's bar, as in unit 4: the bar of 011 points down instead of up.
        A gate that marks patterns this way is called a <b>phase oracle</b>. Flip it, then measure again.
      </p>
    ),
    task: 'Flip the sign of 011, then measure 40 copies',
    render: ({ complete }) => <SignFlipMeasure complete={complete} />,
    after: (
      <p>
        The counts look the same as before. The mark is in the state, but a measurement cannot see a sign.
      </p>
    ),
  },
  {
    id: 'invisible',
    title: 'Why the mark is invisible',
    body: <p>The bar of 011 is now −0.35 instead of +0.35.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="What is the chance of 011 after the sign flip?"
        options={['0, because a chance cannot be negative', '12.5 per cent, the same as before', '25 per cent', 'Minus 12.5 per cent']}
        answer={1}
        hint="A chance is the height of the bar squared. What is −0.35 squared?"
        why="−0.35 squared is 0.125, the same as +0.35 squared. A sign only matters when bars are added together, and the next step adds them."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'amplify',
    title: 'Mark, then reflect',
    body: (
      <p>
        Unit 4's second move reflects every bar about the average of all the bars. After a mark, the average sits
        a little below the other bars, so the reflection lifts the marked bar far above them.
      </p>
    ),
    task: 'Mark and reflect until 011 has a 90 per cent chance',
    render: ({ complete }) => <MarkAndReflect complete={complete} />,
    after: (
      <p>
        One round gives 78.1 per cent, two give 94.5. This is Grover's search from unit 4 pointed at the piles
        game, and two rounds beat guessing seven times over.
      </p>
    ),
  },
  {
    id: 'knew-it',
    title: 'What the marking gate had to know',
    body: (
      <p>
        Look back at the mark: the gate flipped 011 because it was told to. If you already know the answer you
        do not need a search.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="A real search does not know the answer. What can its marking gate do instead?"
        options={[
          'Flip a pattern at random and hope',
          'Work out each pattern\'s score inside the circuit, and flip every pattern that scores below a threshold',
          'Measure first, then flip the pattern it saw',
        ]}
        answer={1}
        hint="Computing a score is easy: add up the piles and square the difference. Which option only needs that?"
        why="A circuit can compute the score of every pattern in the spread and flip those below a chosen threshold. Each search then lowers the threshold to the best score found so far. This is called Grover adaptive search."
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
            <b>A decision is a qubit, a choice is a pattern.</b> The cost function gives every pattern a score,
            and the answer is the pattern under the lowest bar.
          </li>
          <li>
            <b>The even spread holds every choice, and finds the answer only by luck.</b> One time in eight here,
            one time in a trillion at forty decisions.
          </li>
          <li>
            <b>A sign mark, then a reflection, lifts the answer.</b> But the mark must come from the score, not
            from knowing the answer already.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: writing each decision as a spin z (+1 for pile A, −1 for pile B) turns the score into
          (5 + 2z₁ + 3z₂ + 4z₃)², an Ising energy; written with bits instead it is a QUBO, a quadratic function
          of zeros and ones. The sign flip is a phase oracle, and marking by threshold is Grover adaptive search,
          built on Dürr and Høyer's 1996 method for finding a minimum. Its speed-up is a square root, not an exponential.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'The answer is a pattern of qubits.',
  text: 'One qubit per decision, a score per pattern, and the answer is the lowest bar. A sign mark and a reflection lift it, if the mark can be computed from the score. Chapter 3 finds the lowest bar another way: start from an easy problem and turn the real one on slowly.',
}

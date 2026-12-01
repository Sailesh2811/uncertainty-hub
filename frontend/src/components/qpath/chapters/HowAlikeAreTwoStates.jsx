import Choice from '../player/Choice'
import { KernelVote, MeasureOverlap, OverlapDial, TwoKernels } from './HowAlikeAreTwoStatesWidgets'

// Q-Path, machine-learning track, chapter 3: how alike are two states. The
// arc: two arrows are alike by cos squared of the angle between them; a
// machine measures that by encoding one point, undoing the other and
// counting zeros; a classifier can then let the training points vote,
// each as strongly as it is alike, which is a kernel method; the quantum
// machine supplies only the similarities and an ordinary computer does the
// rest; and the choice of feature map changes what alike means, though a
// map that is hard to compute is not by that fact a better one.
//
// The maths is lib/qpathLearn.js (similarity1, similarity2, voteScore,
// encodeSeparate, encodeLinked).

const ZERO = <span className="qpc-ket">|0⟩</span>

export const STEPS = [
  {
    id: 'overlap',
    title: 'How alike are two arrows',
    body: (
      <p>
        Two arrows pointing the same way are the same state. Two at right angles are as different as states get.
        In between, the <b>similarity</b> is cos squared of the angle between them: 1 for the same, 0 for right
        angles. Turn your arrow until it is 50 per cent like the fixed one.
      </p>
    ),
    task: 'Make the similarity 50 per cent',
    render: ({ complete }) => <OverlapDial complete={complete} />,
    after: (
      <p>
        45 degrees apart, either side. Similarity is the same rule as the chance of 0, with the second arrow
        standing where {ZERO} stood: the chance of 0 is how alike a state is to {ZERO}.
      </p>
    ),
  },
  {
    id: 'measure',
    title: 'Measuring a similarity',
    body: (
      <p>
        A machine cannot see two arrows at once. It can encode one number, then turn back by the other, and ask.
        If the two were the same, the arrow comes home to {ZERO}. Measure three pairs, one of them with both
        numbers equal.
      </p>
    ),
    task: 'Measure three pairs, one with both numbers equal',
    render: ({ complete }) => <MeasureOverlap complete={complete} />,
    after: (
      <p>
        The share of zeros estimates the similarity. Encode, undo, count zeros: this is the
        <b> compute-uncompute</b> circuit, and it works for any feature map that can be run backwards.
      </p>
    ),
  },
  {
    id: 'thirty-sixty',
    title: 'Predict a similarity',
    body: <p>Two arrows sit at 30 degrees and at 60 degrees.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="How alike are they?"
        options={['25 per cent', '50 per cent', '75 per cent', '100 per cent']}
        answer={2}
        hint="They are 30 degrees apart. What is cos squared of 30 degrees?"
        why="Cos 30 is about 0.87, and its square is 0.75. Only the angle between them matters, not where each one points."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'vote',
    title: 'Let the training data vote',
    body: (
      <p>
        Here is a way to classify with nothing but similarities. Class A is 1, 2 and 3; class B is 7, 8 and 9. Each
        training number votes for its class, as strongly as it is alike to the new number, and the total decides.
        Find the number where the vote is a tie.
      </p>
    ),
    task: 'Find the tie',
    render: ({ complete }) => <KernelVote complete={complete} />,
    after: (
      <p>
        At 5 the two classes pull equally; just below it, at 4.5, A wins by 0.37. A rule built only from
        similarities is a <b>kernel method</b>, and the similarity is called the kernel.
      </p>
    ),
  },
  {
    id: 'who-does-what',
    title: 'Who does what',
    body: <p>Think about which parts of the vote needed a qubit.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="In a quantum kernel method, what does the quantum machine do?"
        options={[
          'All of it, from data to answer',
          'Only the similarities between pairs of points; an ordinary computer does the voting',
          'Only the voting',
        ]}
        answer={1}
        hint="Look at the vote: once the similarities are known, is anything left that needs a qubit?"
        why="Every pair of points costs one compute-uncompute circuit, and the table of results, the kernel matrix, goes to an ordinary computer. The best-known voter is the support vector machine."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'two-kernels',
    title: 'The map decides what alike means',
    body: (
      <p>
        Put two features on two qubits. Encode them separately, as in chapter 1, or link them: turn each, apply a
        CNOT, turn the second again. Compare each point to (0, 0) under both, and find a point where the two
        similarities differ by 30 per cent or more.
      </p>
    ),
    task: 'Find a point where the two kernels differ by 30 per cent',
    render: ({ complete }) => <TwoKernels complete={complete} />,
    after: (
      <p>
        At (0, 5) the separate map says 50 per cent alike and the linked map says not alike at all. The feature
        map is a choice, and it is the whole of what a quantum kernel brings.
      </p>
    ),
  },
  {
    id: 'hard-not-better',
    title: 'Hard is not the same as good',
    body: (
      <p>
        With separate arrows, each bar is a product, so the similarity is a product of one-qubit similarities: easy
        for any laptop. With links, the bars are not products.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="A linked map on 20 features gives a similarity that sums over about a million bars. What does that tell you?"
        options={[
          'The quantum kernel will classify better',
          'An ordinary computer may struggle to copy it, but that says nothing about whether it fits the data',
          'Nothing, 20 features is too few',
        ]}
        answer={1}
        hint="Being hard to compute and being right about the data are two separate questions."
        why="Two to the 20 is about a million. A kernel that is hard to compute classically is worth something only if it also matches the data's pattern, and chapter 5 tests exactly that."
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
            <b>Similarity is a squared overlap.</b> For two arrows, cos squared of the angle between them; a machine
            measures it by encoding, undoing and counting zeros.
          </li>
          <li>
            <b>A kernel method votes by similarity.</b> The quantum machine fills the table of similarities and an
            ordinary computer classifies with it.
          </li>
          <li>
            <b>The feature map is the whole choice.</b> Linking qubits changes what alike means; hard to copy is not
            the same as good.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: the squared overlap is called the fidelity, the table of every pair is the kernel matrix,
          and the usual voter is a support vector machine. The linked map here is a small cousin of the ZZ feature
          map of Havlíček and colleagues (2019).
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'You can measure how alike two states are.',
  text: 'Cos squared of the angle between them, read off as a share of zeros, and a classifier that votes by it. Next, back to circuits with dials, and a landscape that goes flat as the circuit grows.',
}

import { Link } from 'react-router-dom'
import { COURSES } from '../../../lib/courses'
import Choice from '../player/Choice'
import { ClaimSorter, ConcentrationLadder, NoisyKernel, RaceBoard } from './WhatIsHonestlyFasterWidgets'

// Q-Path, machine-learning track, chapter 5: what is honestly faster. The
// arc: race a classical kernel against the quantum kernel of chapter 3 on
// three datasets, and the quantum one wins only where the labels were
// written by its own map; every similarity is estimated from shots, which
// adds a wobble; as features grow, unrelated points all look equally
// unlike, so the shots needed grow four times per feature; and what is
// actually shown is narrow: a proof for a problem built on the discrete
// logarithm, and encodings with no known classical shortcut. The track ends
// with three questions to ask of any claim, and a link to the course.
//
// The kernels and datasets are lib/quantum/quantumKernel.js, reached
// through lib/qpathLearn.js (race, kernelPair, kernelEstimates,
// kernelValues, shotGrowth).

const QML = COURSES.find((c) => c.key === 'qml')

export const STEPS = [
  {
    id: 'race',
    title: 'A fair race',
    body: (
      <p>
        Two kernels, one classical and one quantum, the linked kind from chapter 3. Each is trained on 70 per cent
        of a dataset and scored on the 30 per cent it never saw, by its <b>accuracy</b>: the share it labels right.
        Race them on all three datasets.
      </p>
    ),
    task: 'Race the two kernels on all three datasets',
    render: ({ complete }) => <RaceBoard complete={complete} />,
    after: (
      <p>
        The classical kernel scores 100 per cent on blobs and rings, where the quantum one does worse. The quantum
        kernel wins on one dataset only, the one called ad hoc.
      </p>
    ),
  },
  {
    id: 'ad-hoc',
    title: 'Why it won there',
    body: <p>The ad hoc dataset was not collected from the world. It was made up for the race.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Why does the quantum kernel win on the ad hoc dataset?"
        options={[
          'Quantum kernels are better at every pattern',
          'Its labels were written by the quantum feature map itself',
          'The dataset is larger',
        ]}
        answer={1}
        hint="Ask how each point got its label."
        why="Each ad hoc point is labelled by a quantity computed from the same quantum feature map. A kernel that fits its own map's pattern proves the machinery works, not that it helps on real data."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'shots',
    title: 'Every similarity is a count',
    body: (
      <p>
        On a machine, each similarity is the share of zeros from the compute-uncompute circuit, so it wobbles like
        every count. Estimate the same similarity twelve times at 100, 1000 and 10000 shots.
      </p>
    ),
    task: 'Estimate the similarity at all three shot counts',
    render: ({ complete }) => <NoisyKernel complete={complete} />,
    after: (
      <p>
        Ten times the shots narrows the wobble by only about three times. At 10000 shots the estimates sit close to
        the exact value; at 100 they scatter widely, and a classifier fed them inherits the scatter.
      </p>
    ),
  },
  {
    id: 'concentration',
    title: 'Everything looks unlike',
    body: (
      <p>
        Now grow the feature map: one qubit per feature. Pick random pairs of points and compute their similarity.
        Reveal the rows from 2 to 6 features.
      </p>
    ),
    task: 'Reveal all five rows',
    render: ({ complete }) => <ConcentrationLadder complete={complete} />,
    after: (
      <p>
        The dots crowd towards zero, with the average near one over two to the n. When every pair is nearly zero,
        telling pairs apart takes ever finer counts. This is called <b>exponential concentration</b>, and it
        happens on a perfect machine.
      </p>
    ),
  },
  {
    id: 'shot-bill',
    title: 'The shot bill',
    body: <p>To see differences that are four times smaller, you need sixteen times the shots, so the bill grows about four times per feature.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Going from 6 features to 16, about how many times more shots does each similarity need?"
        options={['About 10 times', 'About 1000 times', 'About a million times']}
        answer={2}
        hint="Ten more features at four times each: what is four to the ten?"
        why="Four to the ten is 1,048,576, about a million. Sixteen features is a small dataset, and the bill is already beyond any machine's time."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'claims',
    title: 'What has actually been shown',
    body: (
      <p>
        Here are four claims you will meet. Sort each: <b>shown</b> means a proof or a careful experiment exists,
        not shown means it is hoped or asserted.
      </p>
    ),
    task: 'Sort all four claims',
    render: ({ complete }) => <ClaimSorter complete={complete} />,
    after: (
      <p>
        Two shown, both narrow: a speed-up proved for a problem built for it, and maps no one knows how to copy
        quickly. Neither says a quantum model helps on everyday data.
      </p>
    ),
  },
  {
    id: 'three-questions',
    title: 'Reading a claim',
    body: <p>A press release says a quantum model beat a classical one.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Which three questions should you ask first?"
        options={[
          'How many qubits, how cold, and which company',
          'Against which classical baseline, on what data, and at what shot cost',
          'How fast it trained, how big the model was, and how new the machine is',
        ]}
        answer={1}
        hint="This chapter's races were won and lost on exactly three things."
        why="A weak baseline, data built for the quantum map, or a shot bill left out of the comparison each turn a loss into a win. Ask all three before believing a speed-up."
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
            <b>A quantum kernel wins where the data was built for it.</b> On blobs and rings a classical kernel did
            better.
          </li>
          <li>
            <b>Shots and concentration set the bill.</b> Each similarity is a count, and as features grow the counts
            needed grow about four times per feature.
          </li>
          <li>
            <b>Ask for the baseline, the data and the shot cost.</b> What is shown is narrow; what is hoped is wide.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: the linked map is the ZZ feature map of Havlíček and colleagues (2019), who introduced the
          ad hoc dataset. Liu, Arunachalam and Temme (2021) proved the discrete logarithm separation. Several
          proposed quantum speed-ups for learning were later matched by classical methods, a result called
          dequantisation. The track continues in the <Link to={`/learn?course=${QML.key}`}>{QML.short}</Link> course.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'You can read a quantum learning claim.',
  text: `Data as arrows, a circuit that learns, a similarity you can measure, a landscape that goes flat, and a race that is only fair with the right baseline, data and shot bill. The ${QML.short} course takes each of these further.`,
}

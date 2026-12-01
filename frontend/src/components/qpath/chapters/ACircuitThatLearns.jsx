import Choice from '../player/Choice'
import { Descent, LossCurve, LossMeter, ModelDial, StepSize } from './ACircuitThatLearnsWidgets'

// Q-Path, machine-learning track, chapter 2: a circuit that learns. The
// arc: after the encoding comes one dial, and the model's answer is the
// chance of 0; a loss scores how far the answers are from the targets; the
// loss drawn against the dial is a valley; the slope says which way is
// down, and gradient descent walks there one step at a time; the step size
// matters; a trained model then answers numbers it never saw; and on a real
// machine every slope costs runs.
//
// The maths is lib/qpathLearn.js (output, DATA, loss, slope, descentStep,
// descentPath, BEST_THETA).

const ZERO = <span className="qpc-ket">|0⟩</span>

export const STEPS = [
  {
    id: 'model',
    title: 'A dial after the data',
    body: (
      <p>
        Chapter 1 put a number on a qubit. Now add one gate after it: a turn by an angle we are free to set, called
        a <b>dial</b>. The model's answer is the chance of 0. Set the dial so that the number 5 answers 0 at least
        85 per cent of the time.
      </p>
    ),
    task: 'Make 5 answer 0 at 85 per cent or more',
    render: ({ complete }) => <ModelDial complete={complete} />,
    after: (
      <p>
        Turning back by between about 22.5 and 67.5 degrees brings 5 near {ZERO}. The data fixes where the arrow starts; the
        dial is the part a machine can change. That is all a <b>variational circuit</b> is: encoding, then dials.
      </p>
    ),
  },
  {
    id: 'loss',
    title: 'A score for the whole data set',
    body: (
      <p>
        One number is not a data set. Here are six: 5, 6 and 7 are class A and want the answer 0 every time, 8, 9
        and 10 are class B and want it never. The <b>loss</b> is a score: the average of each squared gap between
        an answer and its target. Lower is better. Get it to 0.10 or less.
      </p>
    ),
    task: 'Get the loss to 0.10 or less',
    render: ({ complete }) => <LossMeter complete={complete} />,
    after: (
      <p>
        No single dial makes every gap zero, because one turn moves all six arrows together. The best it can do is
        split them about the middle, and the loss says how close each setting comes.
      </p>
    ),
  },
  {
    id: 'curve',
    title: 'The loss as a landscape',
    body: (
      <p>
        Each dial setting has one loss. Draw the loss against the dial and it makes a curve, a landscape with
        hills and a valley. Move the dial to trace twelve points on it.
      </p>
    ),
    task: 'Trace twelve points of the loss curve',
    render: ({ complete }) => <LossCurve complete={complete} />,
    after: (
      <p>
        One valley, with its floor at −22.5 degrees. Training means finding the floor. With one dial you can look
        at the whole curve; with fifty dials there are too many settings to try them all.
      </p>
    ),
  },
  {
    id: 'which-way',
    title: 'Which way is down',
    body: (
      <p>
        The <b>slope</b> is how much the loss rises per degree of dial. A machine can measure it at one setting
        without seeing the curve.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="At a dial of 10 degrees the slope is positive: the loss rises as the dial goes up. Which way should the dial move?"
        options={['Up, with the slope', 'Down, against the slope', 'It does not matter']}
        answer={1}
        hint="A positive slope means a bigger dial gives a bigger loss. Which way gives a smaller one?"
        why="Against the slope is downhill. Stepping the dial by a multiple of the slope, against it, is gradient descent, and the multiple is the step size."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'descent',
    title: 'Walking downhill',
    body: (
      <p>
        Start at 30 degrees. Each step measures the slope and moves the dial against it by 1000 times the slope.
        Take steps until the dial is within 3 degrees of the floor.
      </p>
    ),
    task: 'Step until the dial is within 3 degrees of the floor',
    render: ({ complete }) => <Descent complete={complete} />,
    after: (
      <p>
        Big steps on the steep side, small ones near the floor, with nobody choosing them: the slope itself shrinks.
        This is <b>gradient descent</b>, and almost every model, quantum or not, is trained this way.
      </p>
    ),
  },
  {
    id: 'step-size',
    title: 'Too big a step',
    body: (
      <p>
        The multiple, here 1000, is called the <b>learning rate</b>. Run eight steps with a rate of 4000, then eight
        with a rate of 1000 or less, and compare where they end.
      </p>
    ),
    task: 'Run eight steps at 4000 and eight at 1000 or less',
    render: ({ complete }) => <StepSize complete={complete} />,
    after: (
      <p>
        At 4000 the dial jumps over the floor and back again, never settling. At 300 it crawls. The learning rate is
        not learned: someone chooses it, and a poor choice wastes every step.
      </p>
    ),
  },
  {
    id: 'new-number',
    title: 'A number it never saw',
    body: <p>The trained dial is −22.5 degrees. The number 6.5 was not in the data.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="What does the trained model say about 6.5?"
        options={['Class A, answering 0 about 65 per cent of the time', 'Class B, answering 1 most of the time', 'Nothing, it was not trained on 6.5']}
        answer={0}
        hint="6.5 encodes to 58.5 degrees. Turn it back by 22.5 and take cos squared."
        why="58.5 minus 22.5 is 36 degrees, and cos squared of 36 is about 0.65. A model that answers sensibly on new data is said to generalise, and that is the point of training."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'cost',
    title: 'What a slope costs',
    body: (
      <p>
        On a real machine the slope is not read off a curve. For each dial, the circuit is run twice, with the dial
        shifted a quarter turn either way, and the two answers give its slope exactly.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="A model has 50 dials. How many different circuits does one descent step need?"
        options={['1', '50', '100', '2500']}
        answer={2}
        hint="Two circuits per dial, and every dial needs its own slope."
        why="Two per dial, so 100 circuits, and each is run many times to estimate its chance. The cost of a step grows with the number of dials, which is one reason quantum models stay small."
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
            <b>A variational circuit is encoding, then dials.</b> The dials are the only part training can change.
          </li>
          <li>
            <b>The loss is a landscape.</b> The mean squared gap between answers and targets, drawn against the
            dials; training looks for its floor.
          </li>
          <li>
            <b>Gradient descent steps against the slope.</b> The learning rate sets how far, and too large a rate
            never settles.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: the two runs per dial are the parameter shift rule, which gives the exact slope of a
          rotation, where this page used a small central difference. Each run is itself an average over many shots,
          so a real slope is also noisy. Chapter 4 shows how badly that can go.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'Your circuit learned.',
  text: 'A dial after the data, a loss that scores it, and a walk downhill against the slope. Next, a different way to use a quantum circuit for learning: not as a model with dials, but as a measure of how alike two data points are.',
}

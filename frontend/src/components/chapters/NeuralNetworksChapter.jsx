import MathText from '../MathText.jsx'
import SectionRail from '../SectionRail.jsx'
import LessonLink from '../LessonLink.jsx'
import {
  ChapterRoot,
  ChapterPageOpen,
  ChapterCover,
  Part,
  Prose,
  Figure,
  RealWorld,
  Trap,
  Takeaway,
  Worked,
  SelfCheck,
  ChapterExit,
  Split,
  Rail,
} from './Chapter.jsx'
import { useChapterPage } from './useChapterPage.js'
import NnNeuron from './figures/NnNeuron.jsx'
import NnXor from './figures/NnXor.jsx'
import NnBackprop from './figures/NnBackprop.jsx'
import NnTraining from './figures/NnTraining.jsx'
import NnConv from './figures/NnConv.jsx'
import NnRnn from './figures/NnRnn.jsx'
import NnQlearn from './figures/NnQlearn.jsx'
import './chapters.css'

/**
 * Neural Networks, lesson 2 of the Classical and Quantum-Assisted Machine
 * Learning elective (AICTE syllabus lines: "Deep learning and reinforcement
 * learning; backpropagation; generative and agentic AI; Neural networks:
 * RNN, CNN, GNN, KNN").
 *
 * Follows Goodfellow, Bengio and Courville, Deep Learning (the chapters on
 * deep feedforward networks, optimisation, convolutional networks and
 * sequence modelling); Bishop, Pattern Recognition and Machine Learning
 * (the chapter on neural networks); Sutton and Barto, Reinforcement
 * Learning, Section 6.5 (Q-learning); Rumelhart, Hinton and Williams (1986).
 *
 * Nine parts on four pages:
 *
 *  - 01 a neuron: weighted sum, bias and activation.
 *  - 02 XOR: why one layer is not enough and two are.
 *  - 03 backpropagation by hand on a 2-2-1 network, with a gradient check.
 *  - 04 training: learning rate, SGD and Adam, overfitting.
 *  - 05 convolution, weight sharing and pooling.
 *  - 06 recurrent networks and the vanishing gradient; graph networks.
 *  - 07 nearest neighbours, and Q-learning on a grid.
 *  - 08 generative models and agents, honestly.
 *  - 09 the chapter on one page.
 *
 * Every number comes from lib/ml/neuralNets.js; the chapter test pins the
 * worked examples against it.
 */

const FIGURES = ['neuron', 'xor', 'backprop', 'training', 'conv', 'rnn', 'qlearn']

const RECORD = [
  { k: 'Assumes', v: <>The <LessonLink id="classical_ml_basics" /> lesson (loss functions, gradient descent, classification), and matrices and the chain rule from <LessonLink id="matrices_and_operators" />.</> },
  { k: 'Figures', v: '7, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'A neuron computes a weighted sum plus a bias, z = w · x + b, then applies an activation such as sigmoid, tanh or ReLU.', rests: 'w = (2, −1), b = 0.5, x = (1, 3): z = −0.5, sigmoid 0.378, tanh −0.462, ReLU 0 (Fig. 1).' },
  { claim: 'One neuron draws one straight boundary, so it cannot compute XOR. One hidden layer can.', rests: 'No line gets more than 3 of the 4 XOR points right; OR and AND as hidden units get all 4 (Fig. 2).' },
  { claim: 'Backpropagation computes every gradient in one backward pass: the output error a − y, passed back through each weight and scaled by f′(z).', rests: 'The 2-2-1 example: output 0.512, error −0.488, output weight gradients −0.304 and −0.280. Finite differences agree to better than one part in 10⁸ (Fig. 3).' },
  { claim: 'Training moves each weight against its gradient. The step size matters, and Adam adapts it per weight.', rests: 'On the moons, 300 epochs: no hidden layer 0.264, SGD 0.266, Adam 0.0077 and 100% accuracy (Fig. 4).' },
  { claim: 'A convolution slides one small kernel over the whole input, so it needs very few weights.', rests: 'A vertical edge kernel answers 3 at the edge and 0 elsewhere; 80 weights against 78,500 for a dense layer (Fig. 5).' },
  { claim: 'A recurrent network reuses one cell along a sequence, and its gradients shrink as a product of factors.', rests: 'w = 0.5 over ten steps: 1.62 × 10⁻³ (Fig. 6). A graph network passes messages along edges instead.' },
  { claim: 'k-nearest neighbours needs no training. Q-learning learns values from rewards alone.', rests: 'The query (2.5, 2.5) changes class between k = 1 and k = 3. After 50 episodes the start value is the optimal 0.9⁵ = 0.590 (Fig. 7).' },
  { claim: 'Generative models learn the distribution of their data; agents put a model in a loop with tools. Both are trained with the same gradients.', rests: 'Part 08.' },
]

export default function NeuralNetworksChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('neural_networks', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="neural_networks"
        title="Neural Networks"
        lede="A neural network is a function with many adjustable numbers, built from one simple unit repeated many times. This lesson builds that unit, shows why stacking it helps, derives how its numbers are learned, and then meets the shapes of network used for pictures, sequences, graphs and decisions."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Compute the output of a neuron with a sigmoid, tanh or ReLU activation.</li>
            <li>Explain why one layer cannot compute XOR and two can.</li>
            <li>Run backpropagation by hand on a small network and check it numerically.</li>
            <li>Choose a learning rate and say what Adam changes.</li>
            <li>Compute a convolution and say why it needs so few weights.</li>
            <li>Explain the vanishing gradient in a recurrent network.</li>
            <li>Run one message-passing step on a graph and a k-nearest-neighbour vote.</li>
            <li>Describe how Q-learning learns from rewards.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-neuron') && (
      <Part
        id="part-neuron"
        index={1}
        eyebrow="One neuron"
        title="A weighted sum, then a bend"
        lede="Every network in this lesson is built from one unit. It adds up its inputs with weights, then passes the total through a fixed curve."
      >
        <Split>
        <Prose>
          <p>
            A neuron takes a list of inputs x₁, x₂, and so on. It multiplies
            each input by a weight, adds the products, and adds one more
            number called the bias. The result is the weighted sum z:
          </p>
          <MathText value="z = w_1 x_1 + w_2 x_2 + \dots + b = \mathbf{w} \cdot \mathbf{x} + b" display />
          <p>
            The weights say how much each input matters, and in which
            direction. The bias shifts the sum up or down whatever the inputs
            are. Weights and bias together are the neuron&apos;s parameters:
            the numbers that training will adjust.
          </p>
          <p>
            The neuron then applies an activation function f to z, and its
            output is a = f(z). The activation must bend. If it were a
            straight line, a stack of neurons would still compute a straight
            line, and depth would add nothing. Three activations are common:
          </p>
          <ul>
            <li>the sigmoid, 1/(1 + e<sup>−z</sup>), which squashes any z into (0, 1) and is read as a probability;</li>
            <li>tanh, which squashes z into (−1, 1) and is centred on 0;</li>
            <li>ReLU, the rectified linear unit, which is z when z is positive and 0 otherwise.</li>
          </ul>
          <p>
            When a network must choose among several classes, the last layer
            uses softmax. It turns a list of scores into probabilities that
            add to 1, by exponentiating each score and dividing by the total.
            The scores 2, 1 and 0 become 0.665, 0.245 and 0.090.
          </p>
        </Prose>

        <Figure
          id="neuron"
          label="Three activations"
          caption="The weighted sum z runs along the bottom. Accent: the sigmoid, between 0 and 1. Dark dashed: tanh, between −1 and 1. Cyan dotted: ReLU, zero for negative z and equal to z above. Drag z. At z = −0.5 the dots read 0.378, −0.462 and 0. Notice that tanh is steepest at 0, the sigmoid has slope at most 0.25, and ReLU has slope exactly 1 wherever it is on."
        >
          <NnNeuron />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="One neuron, three activations"
          question="A neuron has weights w = (2, −1) and bias b = 0.5. The input is x = (1, 3). Find z and the output with each activation."
          steps={[
            { do: 'z = 2 × 1 + (−1) × 3 + 0.5 = −0.5.', why: 'Weighted sum plus bias.' },
            { do: 'Sigmoid: 1/(1 + e⁰·⁵) = 0.378.', why: 'Below 0.5 because z is negative.' },
            { do: 'tanh(−0.5) = −0.462.', why: 'tanh is odd: negative z gives a negative output.' },
            { do: 'ReLU(−0.5) = 0.', why: 'ReLU passes only positive z.' },
          ]}
          answer={<p>z = −0.5. The outputs are 0.378, −0.462 and 0. The same sum gives three different outputs, so the activation is part of the model.</p>}
        />

        <Rail>
          <Takeaway>
            A neuron computes z = w · x + b, then a = f(z). The activation
            must be nonlinear, or stacking neurons adds nothing.
          </Takeaway>

          <Trap
            claim="A neural network works like a brain."
            truth="An artificial neuron is a weighted sum and a fixed curve. The name is historical. Everything it does follows from that arithmetic."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="With the same weights and bias, which input x makes z exactly 0, if x₁ = 1?"
          answer="2 × 1 − x₂ + 0.5 = 0 gives x₂ = 2.5. Then the sigmoid gives 0.5, tanh and ReLU give 0."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-xor') && (
      <Part
        id="part-xor"
        index={2}
        eyebrow="Why depth"
        title="One neuron cannot compute XOR"
        lede="A single neuron splits its input space with one straight line. Some patterns need more than one line, and a hidden layer supplies them."
      >
        <Split>
        <Prose>
          <p>
            A neuron with a sigmoid output says class 1 when z &gt; 0. The
            boundary z = 0 is the set of points where w₁x₁ + w₂x₂ + b = 0: a
            straight line in the plane. Everything on one side is class 1,
            everything on the other is class 0.
          </p>
          <p>
            XOR, exclusive or, is 1 when exactly one of its two bits is 1. The
            points (0, 1) and (1, 0) are class 1; (0, 0) and (1, 1) are class
            0. They sit on the corners of a square, with each class on a
            diagonal. No line separates them.
          </p>
          <p>
            The proof takes four lines. Suppose one did. Then (0, 0) gives
            b ≤ 0. (1, 0) and (0, 1) give w₁ + b &gt; 0 and w₂ + b &gt; 0.
            Adding those two, w₁ + w₂ + b &gt; −b ≥ 0. But (1, 1) needs
            w₁ + w₂ + b ≤ 0. The two conditions contradict each other, so no
            such line exists.
          </p>
          <p>
            A hidden layer is a layer of neurons between the input and the
            output. With two hidden units the problem falls apart. Let one
            unit compute OR (on when x₁ + x₂ &gt; 0.5) and the other AND (on
            when x₁ + x₂ &gt; 1.5). XOR is OR and not AND. The output unit
            draws a line in the space of the hidden units, where the problem
            has become separable.
          </p>
          <p>
            A network with one hidden layer of enough units can approximate
            any continuous function on a bounded region as closely as you
            like. This is the universal approximation theorem. It says such a
            network exists; it does not say training will find it, or how many
            units it needs.
          </p>
        </Prose>

        <Figure
          id="xor"
          label="XOR: one line against two hidden units"
          caption="Filled points are XOR = 1, open points XOR = 0. One line: the line x₁ + x₂ = 0.5, the best any single neuron can do, gets three points right and circles (1, 1) as wrong. Two hidden units: the OR line and the AND line, with the band between them shaded as class 1. All four points are right."
        >
          <NnXor />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="XOR by hand"
          question="Hidden unit h₁ is on when x₁ + x₂ − 0.5 &gt; 0 and h₂ when x₁ + x₂ − 1.5 &gt; 0. The output is on when h₁ − h₂ − 0.5 &gt; 0. Check all four inputs."
          steps={[
            { do: '(0, 0): h₁ = 0, h₂ = 0, output 0.', why: 'Neither sum passes its threshold.' },
            { do: '(0, 1) and (1, 0): h₁ = 1, h₂ = 0, output 1.', why: 'The sum 1 passes 0.5 but not 1.5.' },
            { do: '(1, 1): h₁ = 1, h₂ = 1, output 0.', why: '1 − 1 − 0.5 is negative.' },
          ]}
          answer={<p>The outputs are 0, 1, 1, 0: XOR. The hidden layer turned two inputs into OR and AND, and one line on those finishes the job.</p>}
        />

        <Rail>
          <Takeaway>
            One neuron draws one line. XOR needs two, so it needs a hidden
            layer. Hidden layers build new features in which the problem
            becomes simple.
          </Takeaway>

          <Trap
            claim="More layers always help."
            truth="Depth gives more ways to bend the boundary, but also more parameters to fit and harder training. A model too big for its data memorises it, which part 04 returns to."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Can one neuron compute AND of two bits? Give a line if so."
          answer="Yes. x₁ + x₂ − 1.5 &gt; 0 holds only for (1, 1). AND is linearly separable; XOR is not."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-backprop') && (
      <Part
        id="part-backprop"
        index={3}
        eyebrow="Backpropagation"
        title="Every gradient in one backward pass"
        lede="Training needs the slope of the loss with respect to every weight. Backpropagation gets them all from the chain rule, working from the output back."
      >
        <Split>
        <Prose>
          <p>
            Training changes the weights to make a loss smaller. The loss
            measures how wrong the network is. For a probability p of class 1
            and a true label y of 0 or 1, the cross-entropy loss is
            −[y ln p + (1 − y) ln(1 − p)]. It is 0 for a confident right
            answer and large for a confident wrong one. The{' '}
            <LessonLink id="classical_ml_basics" /> lesson used the same loss
            for logistic regression.
          </p>
          <p>
            Gradient descent needs ∂L/∂w for every weight w: how fast the
            loss changes when that weight moves. A network has many weights,
            and each one affects the loss only through the layers after it.
            The chain rule says how such effects multiply.
          </p>
          <p>
            Backpropagation organises the chain rule. Give each unit an error
            δ, the slope of the loss with respect to that unit&apos;s z. For a
            sigmoid output with cross-entropy loss the output error is simply
          </p>
          <MathText value="\delta_{\text{out}} = a - y" display />
          <p>
            Each earlier unit&apos;s error is the sum of the errors it feeds,
            weighted by the connecting weights, times the slope of its own
            activation:
          </p>
          <MathText value="\delta_j = f'(z_j) \sum_k w_{kj}\, \delta_k, \qquad \frac{\partial L}{\partial w_{kj}} = \delta_k\, a_j" display />
          <p>
            The gradient of a weight is the error at its far end times the
            activation at its near end. One forward pass stores every z and
            a; one backward pass computes every δ. The cost is about two
            forward passes, whatever the number of weights.
          </p>
        </Prose>

        <Figure
          id="backprop"
          label="A 2-2-1 network, forward and backward"
          caption="Two inputs, two sigmoid hidden units h₁ and h₂, one sigmoid output; biases are 0. Forward: for the input (1, 0) the hidden units give 0.622 and 0.574, and the output 0.512. Backward: with target 1 the output error is −0.488; it reaches h₁ as −0.115 and h₂ as +0.119, with opposite signs because the output weights are +1 and −1. The labels on the right-hand edges are the gradients of the output weights."
        >
          <NnBackprop />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Backpropagation on the 2-2-1 network"
          question="Input (1, 0), target 1. First-layer weight rows (0.5, −0.5) and (0.3, 0.8), output weights (1, −1), all biases 0, sigmoid everywhere. Find the output, the loss, and the gradients of the output weights and of the first weight into h₁."
          steps={[
            { do: 'z₁ = 0.5 and z₂ = 0.3, so h₁ = 0.622 and h₂ = 0.574.', why: 'Only x₁ = 1 contributes; sigmoid of each.' },
            { do: 'z = 0.622 − 0.574 = 0.048, so the output is 0.512 and the loss −ln 0.512 = 0.669.', why: 'Forward to the output; y = 1.' },
            { do: 'The output error is δ = 0.512 − 1 = −0.488.', why: 'Output error a − y.' },
            { do: 'Output weight gradients: −0.488 × 0.622 = −0.304 and −0.488 × 0.574 = −0.280.', why: 'δ at the far end times a at the near end.' },
            { do: 'δ for h₁ = 0.235 × 1 × (−0.488) = −0.115; its first weight has gradient −0.115 × 1 = −0.115.', why: 'σ′(0.5) = 0.235, the weight to the output is 1, and x₁ = 1.' },
          ]}
          answer={<p>Output 0.512, loss 0.669. Gradient descent will raise both output weights a little more towards h₁ and raise the weight from x₁ to h₁, pushing the output up towards 1. Weights from x₂ get gradient 0, because x₂ = 0.</p>}
        />

        <Rail>
          <Takeaway>
            Output error a − y; each earlier error is f′(z) times the
            weighted errors it feeds; each weight&apos;s gradient is the error
            ahead of it times the activation behind it.
          </Takeaway>

          <RealWorld title="Check it numerically">
            Nudge one weight by ±10⁻⁵ and difference the loss. On this network
            and on a 2-4-1 network trained on 100 points, the analytic and
            numerical gradients agree to better than one part in 10⁸. A
            gradient check like this catches most backpropagation bugs.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="If the target were 0 instead of 1, what would the output error be, and which way would the output weights move?"
          answer="The output error is 0.512 − 0 = +0.512. The gradients flip sign, so gradient descent lowers the weight from h₁ and pushes the output towards 0."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-training') && (
      <Part
        id="part-training"
        index={4}
        eyebrow="Training"
        title="Step size, optimisers and overfitting"
        lede="Gradients say which way to move. How far to move, and how to know when to stop, decide whether training works."
      >
        <Split>
        <Prose>
          <p>
            Gradient descent updates every weight by w ← w − η ∂L/∂w. The
            step size η is the learning rate. Too small, and training crawls.
            Too large, and each step overshoots the minimum and the loss can
            grow instead of shrink.
          </p>
          <p>
            Full-batch gradient descent uses the whole dataset for each step.
            Stochastic gradient descent, SGD, uses a small random batch
            instead: each step is cheaper and noisier, and the noise often
            helps escape flat regions. This lesson&apos;s figures and lab use
            the full batch, so every run can be repeated exactly.
          </p>
          <p>
            Adam keeps a running average of each weight&apos;s gradient and of
            its square, and divides the first by the square root of the
            second. Each weight gets its own effective step: large where the
            gradient is small but steady, small where it is large or noisy.
            It is the default optimiser in much of deep learning.
          </p>
          <p>
            Initial weights are random, with a spread set by the number of
            inputs to each unit (about 1/√n), so the sums z start neither tiny
            nor huge. Start every weight at the same value and every hidden
            unit computes the same thing forever.
          </p>
          <p>
            Overfitting is a model fitting the noise in its training data
            rather than the pattern. Its training loss keeps falling while
            its loss on held-out data rises. Remedies are more data, a
            smaller model, stopping early, and regularisation: a penalty on
            large weights added to the loss.
          </p>
        </Prose>

        <Figure
          id="training"
          label="Three training runs on the moons data"
          caption="Loss against epoch for 100 points in two interleaved half circles, 300 full-batch epochs from the same seeded start. Grey dotted: no hidden layer, SGD. Dark dashed: one hidden layer of 4 tanh units, SGD at η = 0.5. Accent: the same network with Adam at η = 0.05. Drag the epoch. At 300 the losses are 0.264, 0.266 and 0.0077. With SGD the hidden layer has not yet helped; Adam uses it and classifies all 100 points."
        >
          <NnTraining />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A learning rate too large"
          question="Minimise L(w) = w² from w = 1 by gradient descent. The gradient is 2w. Take one step with η = 0.1 and one with η = 1.1."
          steps={[
            { do: 'η = 0.1: w = 1 − 0.1 × 2 = 0.8, and L falls from 1 to 0.64.', why: 'A small step towards 0.' },
            { do: 'η = 1.1: w = 1 − 1.1 × 2 = −1.2, and L rises to 1.44.', why: 'The step jumps past 0 to the other side, further out.' },
            { do: 'Each step multiplies w by 1 − 2η, so it shrinks only while η is below 1.', why: '|1 − 2η| < 1.' },
          ]}
          answer={<p>η = 0.1 converges; η = 1.1 diverges. The safe range depends on the curvature of the loss, which is why adaptive methods such as Adam help.</p>}
        />

        <Rail>
          <Takeaway>
            w ← w − η ∂L/∂w. Too large an η diverges, too small crawls. Adam
            adapts the step for each weight. Watch held-out loss for
            overfitting.
          </Takeaway>

          <Trap
            claim="Training loss near 0 means a good model."
            truth="It means the model fits its training data. Only loss on data it has never seen says whether it learned the pattern or memorised the points."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="The 2-4-1 network has how many parameters? Count weights and biases."
          answer="2 × 4 weights and 4 biases into the hidden layer, 4 weights and 1 bias into the output: 8 + 4 + 4 + 1 = 17."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-cnn') && (
      <Part
        id="part-cnn"
        index={5}
        eyebrow="Convolutional networks"
        title="One small pattern detector, slid over the whole picture"
        lede="A picture has structure: nearby pixels belong together, and a pattern means the same thing wherever it appears. A convolution builds both facts in."
      >
        <Split>
        <Prose>
          <p>
            A dense layer connects every input to every unit. For a 28 × 28
            picture and 100 hidden units that is 78,400 weights plus 100
            biases, and the layer has no idea that pixel 1 sits next to
            pixel 2.
          </p>
          <p>
            A convolutional layer uses a kernel instead: a small grid of
            weights, such as 3 × 3. It places the kernel over each 3 × 3
            patch of the picture, multiplies matching entries and adds them.
            That gives one output per position, a feature map. The same nine
            weights are used everywhere. This is weight sharing, and it means
            a pattern learned in one corner is recognised in every corner.
          </p>
          <p>
            Strictly, machine learning libraries compute a cross-correlation,
            without the flip of the kernel that mathematics calls
            convolution. The name stuck. On a line of numbers, the kernel
            (−1, 0, 1) applied to 0, 0, 1, 1, 1, 0, 0 gives 1, 1, 0, −1, −1:
            positive where the signal rises, negative where it falls, zero
            where it is flat. It is an edge detector.
          </p>
          <p>
            Pooling shrinks a feature map. Max pooling keeps the largest value
            in each 2 × 2 block, so the map keeps what was found and forgets
            exactly where. A convolutional network, a CNN, stacks convolution
            and pooling layers: early kernels find edges, later ones combine
            edges into shapes. A few dense layers at the end make the
            decision.
          </p>
        </Prose>

        <Figure
          id="conv"
          label="A kernel slid over a picture"
          caption="A 6 × 6 picture, dark on the left and bright from column 4, with a bright bar along row 5. Choose Vertical edge: the feature map reads 3 along the edge, 2 lower down where the bar&apos;s uniform row sits inside the window, and 0 elsewhere. Pooling keeps 3, 3, 2, 2. Choose Horizontal edge: only the windows centred just above the bar respond, 3, 2, 1, 0 from the left. Blur averages; Identity copies the centre."
        >
          <NnConv />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Two entries of the feature map"
          question="Apply the vertical edge kernel, rows (−1, 0, 1) three times, to the picture. Find the entries for the window at rows 1 to 3, columns 2 to 4, and at rows 3 to 5, columns 2 to 4."
          steps={[
            { do: 'Rows 1 to 3, columns 2 to 4: each row reads 0, 0, 1, so each gives −0 + 0 + 1 = 1. Total 3.', why: 'The window straddles the edge.' },
            { do: 'Rows 3 to 5: rows 3 and 4 give 1 each; row 5 is the bar, 1, 1, 1, giving −1 + 0 + 1 = 0. Total 2.', why: 'A uniform row has no edge.' },
            { do: 'Windows entirely in the dark or bright region give 0.', why: 'Equal left and right columns cancel.' },
          ]}
          answer={<p>3 and 2. The kernel answers only to a change from left to right, with the same nine weights at every position.</p>}
        />

        <Rail>
          <Takeaway>
            A convolution slides one kernel over the input. Weight sharing
            makes it cheap and position independent; pooling keeps what was
            found and drops where.
          </Takeaway>

          <RealWorld title="Weights compared">
            Eight 3 × 3 kernels, each with a bias, need 80 parameters for any
            size of picture. A dense layer of 100 units on a 28 × 28 picture
            needs 78,500.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="A 3 × 3 kernel slides over a 6 × 6 picture without padding. How big is the feature map, and how big after 2 × 2 max pooling?"
          answer="6 − 3 + 1 = 4, so 4 × 4. Pooling halves each side: 2 × 2."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-sequences-graphs') && (
      <Part
        id="part-sequences-graphs"
        index={6}
        eyebrow="Recurrent and graph networks"
        title="Networks for sequences and for graphs"
        lede="Some data comes in order, like words or a time series. Some comes as a graph, like a molecule. Each has a network shape that reuses its weights along the structure."
      >
        <Split>
        <Prose>
          <p>
            A recurrent network, an RNN, reads a sequence one item at a time.
            It keeps a hidden state h, a short list of numbers that carries
            what it has seen so far. At each step the same cell combines the
            new input xₜ with the previous state:
          </p>
          <MathText value="h_t = \tanh(W h_{t-1} + U x_t + b)" display />
          <p>
            The same W and U are used at every step, as a convolution reuses
            its kernel across positions. To train it, the network is unrolled
            into one long chain and backpropagated through time.
          </p>
          <p>
            That chain is the problem. The gradient of a late state with
            respect to an early one is a product of one factor per step, each
            W times the slope of tanh. If the factors are below 1 the product
            vanishes; above 1 it can explode. The network forgets the start of
            a long sequence. The long short-term memory cell, LSTM, adds gates
            that can pass the state along unchanged, which keeps gradients
            alive over hundreds of steps.
          </p>
          <p>
            A graph network, a GNN, works on nodes joined by edges. In one
            message-passing step each node collects its neighbours&apos;
            features, averages or sums them, and combines them with its own
            through shared weights. After k steps a node has heard from
            everything k edges away. Molecules are a natural case: atoms as
            nodes, bonds as edges. The{' '}
            <LessonLink id="quantum_chemistry" /> lesson computes molecular
            energies the quantum way.
          </p>
        </Prose>

        <Figure
          id="rnn"
          label="The vanishing gradient"
          caption="A one-number recurrent cell, hₜ = tanh(w hₜ₋₁ + xₜ), fed a single 1 then zeros. The curve is the size of the gradient of the last state with respect to the first, on a log axis, against the sequence length. With w = 0.5 it falls by about half each step: 1.62 × 10⁻³ at length 10. w = 1 decays more slowly. w = 1.5 decays fastest early, because the first steps saturate tanh and its slope collapses."
        >
          <NnRnn />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="One message-passing step"
          question="A graph has a ring A, B, C and a fourth atom D bonded to C. The features are A = 1, B = 0, C = 0, D = 2. Each node takes its own feature plus the mean of its neighbours&apos;, then ReLU. Find the new features."
          steps={[
            { do: 'A: neighbours B and C, mean 0. New A = 1 + 0 = 1.', why: 'Own feature plus neighbour mean.' },
            { do: 'B: neighbours A and C, mean 0.5. New B = 0.5.', why: '(1 + 0)/2.' },
            { do: 'C: neighbours A, B and D, mean 1. New C = 1.', why: '(1 + 0 + 2)/3.' },
            { do: 'D: neighbour C, mean 0. New D = 2.', why: 'D hears only from C.' },
          ]}
          answer={<p>(1, 0.5, 1, 2). B and C now carry information from A and D. A second step gives (1.75, 1.5, 2.17, 3): every node has heard from every other.</p>}
        />

        <Rail>
          <Takeaway>
            An RNN reuses one cell along a sequence; its gradients are
            products and vanish or explode. A GNN reuses one update along
            edges; k steps reach k edges away.
          </Takeaway>

          <Trap
            claim="A bigger recurrent weight fixes the vanishing gradient."
            truth="It pushes tanh into saturation, where its slope is near 0, so the product can shrink even faster. Gated cells such as the LSTM fix it by design."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Each factor of the RNN gradient is w × (1 − h²), at most |w|. For w = 0.5 and ten steps, what is the largest the gradient through nine factors can be?"
          answer="0.5⁹ = 1.95 × 10⁻³. The real value, 1.62 × 10⁻³, is a little smaller because 1 − h² is below 1."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-neighbours-rl') && (
      <Part
        id="part-neighbours-rl"
        index={7}
        eyebrow="Neighbours and rewards"
        title="A model with no training, and learning from rewards"
        lede="Two ideas sit beside neural networks. Nearest neighbours keeps the data instead of learning weights. Reinforcement learning learns from rewards instead of labels."
      >
        <Split>
        <Prose>
          <p>
            k-nearest neighbours, KNN, classifies a new point by looking up
            the k training points closest to it and taking a majority vote.
            There is no training step: the model is the dataset. Small k
            follows every quirk of the data; large k smooths it. Prediction
            gets slow as the data grows, because every query measures every
            distance.
          </p>
          <p>
            Reinforcement learning has no labels at all. An agent acts in an
            environment, and the environment returns a new state and a
            reward. The agent must learn which actions lead to reward, even
            when the reward comes many steps later.
          </p>
          <p>
            Q-learning keeps a table Q(s, a): its estimate of the total
            future reward from taking action a in state s and acting well
            after. After each move it nudges the entry towards the reward
            plus the discounted best value of where it landed:
          </p>
          <MathText value="Q(s, a) \leftarrow Q(s, a) + \alpha \left[ r + \gamma \max_{a'} Q(s', a') - Q(s, a) \right]" display />
          <p>
            α is the learning rate. γ, between 0 and 1, discounts the future:
            a reward d moves away is worth γ to the power d − 1 now. To learn
            anything the agent must sometimes try a random move, with
            probability ε, instead of the best one it knows. This trade
            between using what it knows and trying what it does not is called
            exploration.
          </p>
        </Prose>

        <Figure
          id="qlearn"
          label="Q-learning on a grid"
          caption="A 4 × 4 grid with two walls. The agent starts top left (outlined in cyan) and is paid 1 on reaching the goal, bottom right. α = 0.5, γ = 0.9, ε = 0.2, seed 1. Each cell shows the best value learned and the move the agent would take. After 10 episodes it has learned nothing at the start. After 50, the start value is 0.590, the optimal 0.9⁵, and the greedy path takes 6 moves. Cells off that path are still poorly known: the one right of the start reads 0.264, not 0.656."
        >
          <NnQlearn />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A vote that depends on k"
          question="Training points of class 0 at (1, 1), (2, 1), (1, 2); class 1 at (4, 4), (5, 4), (4, 5), (3, 2). Classify the query (2.5, 2.5) with k = 1 and with k = 3."
          steps={[
            { do: 'Distances: (3, 2) is 0.707 away; (2, 1) and (1, 2) are 1.581; the rest are further.', why: 'Straight-line distance.' },
            { do: 'k = 1: the nearest point, (3, 2), is class 1.', why: 'One vote.' },
            { do: 'k = 3: one vote for class 1, two for class 0. Class 0.', why: 'Majority of three.' },
          ]}
          answer={<p>Class 1 with k = 1, class 0 with k = 3. The single nearest point is an outlier near the class 0 cluster; a larger k outvotes it.</p>}
        />

        <Rail>
          <Takeaway>
            KNN stores the data and votes. Q-learning updates Q towards
            r + γ max Q of the next state, and learns well only where it
            explores.
          </Takeaway>

          <RealWorld title="Deep Q-learning">
            When the states are pictures, a table is impossible. Deep
            Q-learning replaces it with a neural network that maps a state to
            a value for each action, trained with the same update. This is
            how agents learned to play video games from the screen alone.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="With γ = 0.9, what is the optimal value of the cell just left of the goal, and of a cell three moves away?"
          answer="One move away: γ⁰ = 1. Three moves away: γ² = 0.81. Each move further multiplies by 0.9."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-generative') && (
      <Part
        id="part-generative"
        index={8}
        eyebrow="Generative models and agents"
        title="Models that make data, and models that act"
        lede="The networks so far map an input to a label. Generative models produce new data, and agents use a model to choose actions. They are built from the same parts."
      >
        <Split>
        <Prose>
          <p>
            A classifier learns which label goes with an input. A generative
            model learns what the inputs themselves look like, well enough to
            produce new ones. Four families matter today.
          </p>
          <p>
            An autoencoder squeezes its input through a narrow middle layer
            and is trained to rebuild the input from it. The middle layer
            becomes a compact description of the data. A variational
            autoencoder makes that description a probability distribution, so
            sampling from it gives new examples.
          </p>
          <p>
            A diffusion model is trained to remove a little noise from a noisy
            picture. Starting from pure noise and denoising step by step
            produces a new picture. Most current image generators work this
            way.
          </p>
          <p>
            A transformer reads a whole sequence at once and uses attention:
            each position computes a weighted average over all the others,
            with weights it learns to set. Trained to predict the next word
            of a vast amount of text, a transformer becomes a large language
            model. Its output is the most plausible continuation, which is
            often right and sometimes confidently wrong.
          </p>
          <p>
            An agent puts such a model in a loop. The model reads a goal,
            chooses an action such as running code or searching, reads the
            result, and chooses again. Agentic AI is this loop with tools.
            It inherits both the model&apos;s abilities and its errors, so
            agents are checked with tests and limits rather than trusted.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            Generative models learn the data&apos;s distribution:
            autoencoders, diffusion and transformers. Agents loop a model
            with tools. All are neurons, layers and backpropagation at scale.
          </Takeaway>

          <Trap
            claim="A large language model looks facts up."
            truth="It predicts likely text from patterns in its training data. It has no built-in source of truth, which is why its answers need checking and why agents give it tools that do."
          />

          <RealWorld title="Where quantum models enter">
            The next lessons replace a layer of neurons with a quantum
            circuit whose gates have adjustable angles, trained with
            gradients in the same way. Whether that helps, and when, is the
            question the rest of the elective answers.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Which part of training is the same for a classifier, an autoencoder and a language model?"
          answer="All three define a loss, compute its gradient by backpropagation, and step the weights against it. Only the data and the loss change: labels, the input itself, or the next word."
        />
      </Part>
      )}

      {/* 09 */}
      {show('part-recap') && (
      <Part
        id="part-recap"
        index={9}
        eyebrow="The chapter on one page"
        title="What the chapter showed, and what each claim rests on"
        lede="Eight claims, each next to the rule or the figure that supports it."
      >
        <Split>
        <div className="fig-nm-recap">
          <table>
            <thead>
              <tr>
                <th scope="col">Claim</th>
                <th scope="col">What it rests on</th>
              </tr>
            </thead>
            <tbody>
              {RECAP.map((r) => (
                <tr key={r.claim}>
                  <th scope="row">{r.claim}</th>
                  <td>{r.rests}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <Rail>
          <Takeaway>
            Neurons, layers and backpropagation are the whole machinery.
            Convolutions, recurrence and message passing are ways of sharing
            weights along the structure of the data.
          </Takeaway>

          <SelfCheck
            question="A 2-8-8-1 network: how many parameters?"
            answer="2 × 8 + 8 = 24, then 8 × 8 + 8 = 72, then 8 + 1 = 9. Total 105."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below trains networks on XOR, moons and spirals, slides kernels over a picture, and trains a Q-learning agent. Next in the course is <LessonLink id="quantum_machine_learning" />, which asks where a quantum computer could take part in learning.</>}
        settled={[
          'Compute a neuron\'s output with sigmoid, tanh or ReLU.',
          'Explain why XOR needs a hidden layer.',
          'Backpropagate by hand and check the gradient numerically.',
          'Choose a learning rate, and say what Adam changes.',
          'Compute a convolution and count its weights.',
          'Explain the vanishing gradient of an RNN, and run a GNN message step.',
          'Vote with k-nearest neighbours, and update a Q-learning table.',
        ]}
        deferred={[
          {
            k: 'Attention in detail',
            v: 'Transformers were described, not derived. Their attention is a learned weighted average; Vaswani et al. (2017) give the full construction.',
          },
          {
            k: 'Quantum counterparts',
            v: <>The <LessonLink id="quantum_kernels_and_qsvm" /> and <LessonLink id="quantum_neural_networks" /> lessons build the quantum versions of a kernel machine and of a trained network.</>,
          },
          {
            k: 'Further reading',
            v: 'I. Goodfellow, Y. Bengio and A. Courville, Deep Learning, the chapters on deep feedforward networks, optimisation for training deep models, convolutional networks, and sequence modelling. C. M. Bishop, Pattern Recognition and Machine Learning, the chapter on neural networks. R. S. Sutton and A. G. Barto, Reinforcement Learning: An Introduction, Section 6.5 (Q-learning). D. E. Rumelhart, G. E. Hinton and R. J. Williams, Nature 323, 533 (1986). D. P. Kingma and J. Ba, Adam, arXiv:1412.6980 (2014). S. Hochreiter and J. Schmidhuber, Neural Computation 9, 1735 (1997). A. Vaswani et al., Attention Is All You Need (2017).',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

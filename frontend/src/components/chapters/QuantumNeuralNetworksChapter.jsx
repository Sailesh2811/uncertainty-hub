import { Link } from 'react-router-dom'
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
import QnModel from './figures/QnModel.jsx'
import QnFit from './figures/QnFit.jsx'
import QnShift from './figures/QnShift.jsx'
import QnClassifier from './figures/QnClassifier.jsx'
import QnQcnn from './figures/QnQcnn.jsx'
import QnQrnn from './figures/QnQrnn.jsx'
import QnPlateau from './figures/QnPlateau.jsx'
import './chapters.css'

/**
 * Quantum Neural Networks, the last lesson of the Classical and
 * Quantum-Assisted Machine Learning elective (AICTE: "Quantum counterparts:
 * quantum backpropagation, QRNN, QCNN; use cases: image, face, voice and
 * character recognition, weather, satellite imaging").
 *
 * Follows Schuld and Petruccione, Supervised Learning with Quantum Computers
 * (variational classifiers), Schuld, Sweke and Meyer PRA 103, 032430 (2021),
 * Pérez-Salinas et al., Quantum 4, 226 (2020), Cong, Choi and Lukin, Nat.
 * Phys. 15, 1273 (2019), McClean et al., Nat. Commun. 9, 4812 (2018),
 * Cerezo et al., Nat. Commun. 12, 1791 (2021), and Bowles, Ahmed and Schuld
 * (2024) on benchmarking.
 *
 * Builds on neural_networks (the classical model), quantum_machine_learning
 * (encoding, the frequency bound, plateaus as spectra), cirq_and_pennylane
 * (the parameter-shift rule in code) and variational_quantum_algorithms
 * (barren plateaus). This lesson trains models and compares them fairly.
 *
 *  - 01 the model: a circuit with a measured output.
 *  - 02 re-uploading, and what frequencies a model can fit.
 *  - 03 the parameter-shift rule, and what one training step costs.
 *  - 04 a two-qubit classifier beside a classical network of the same size.
 *  - 05 a QCNN on the Ising chain, beside a one-number classical rule.
 *  - 06 a QRNN cell, as a sketch.
 *  - 07 trainability: gradient variance against qubits.
 *  - 08 use cases, and how to judge a claim.
 *  - 09 the chapter on one page.
 *
 * Every number comes from lib/ml/qnn.js; the chapter test pins them.
 */

const FIGURES = ['model', 'fit', 'shift', 'classifier', 'qcnn', 'qrnn', 'plateau']

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="neural_networks" /> (a classical network and backpropagation), <LessonLink id="quantum_machine_learning" /> (encoding data in a circuit), <LessonLink id="quantum_kernels_and_qsvm" />, <LessonLink id="cirq_and_pennylane" /> (the parameter-shift rule in code) and <LessonLink id="variational_quantum_algorithms" /> (barren plateaus).</> },
  { k: 'Figures', v: '7, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'A QNN is a circuit with trainable angles and a measured output. Its output is an expectation value between −1 and 1.', rests: 'RX(x) then RY(θ) on |0⟩ gives cos θ · cos x. One angle sets the amplitude: cos θ = 0.8 at θ = 0.644 (Fig. 1).' },
  { claim: 'Uploading x L times through RX lets the output hold frequencies up to L and no higher.', rests: 'Fitting 0.8 cos 2x: one upload ends at loss 0.320 with every frequency at 0.000; two uploads reach 0.000 (Fig. 2).' },
  { claim: 'The parameter-shift rule gives an exact gradient from two circuit runs per rotation.', rests: '[f(θ + π/2) − f(θ − π/2)]/2 = −sin θ for f = cos θ: −0.597 at θ = 0.64 (Fig. 3).' },
  { claim: 'Training cost grows with angles times data points times shots, unlike classical backpropagation.', rests: '18 angles on 40 points: 1,440 circuits a step, 172,800 over 120 steps.' },
  { claim: 'On a small 2D task a QNN and a classical network of the same size do about equally well.', rests: '18 angles, test 0.890; 17 weights, test 0.910; one standard error is 0.021 (Fig. 4).' },
  { claim: 'A QCNN can learn a phase, and a one-number classical rule can too.', rests: 'QCNN, 14 angles: 18 of 19 test fields right. The end correlator ⟨Z0 Z3⟩: 19 of 19 (Fig. 5).' },
  { claim: 'A QRNN carries a memory qubit from step to step; its angles are what training sets.', rests: 'A controlled RY(π) reads out the parity of the bits so far (Fig. 6).' },
  { claim: 'Deep circuits and global costs flatten the gradient as qubits grow; a shallow circuit with a local cost does not.', rests: 'Deep, global: 0.277 to 0.0158 from 2 to 6 qubits. Shallow, local: 0.345 to 0.380 (Fig. 7).' },
]

export default function QuantumNeuralNetworksChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('quantum_neural_networks', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="quantum_neural_networks"
        title="Quantum Neural Networks"
        lede="A quantum neural network is a circuit whose rotation angles are learned from data, the way the weights of a classical network are. This lesson builds one, trains it with the parameter-shift rule, gives it the shapes of a convolutional and a recurrent network, and then asks the honest question at every step: does a classical model of the same size do just as well?"
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Write the output of a small QNN as a function of its input and its angles.</li>
            <li>Say which frequencies a re-uploading model can fit, and why.</li>
            <li>Compute a gradient with the parameter-shift rule, and count what training costs.</li>
            <li>Train a QNN classifier and compare it with a classical network of the same size.</li>
            <li>Describe a QCNN and a QRNN, and what each is built to exploit.</li>
            <li>Recognise a barren plateau, and judge a claimed quantum advantage in learning.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-model') && (
      <Part
        id="part-model"
        index={1}
        eyebrow="The model"
        title="A circuit with a measured output"
        lede="A quantum neural network, QNN for short, turns an input into a number with a circuit, and learns by changing the circuit's angles."
      >
        <Split>
        <Prose>
          <p>
            A classical neural network is a function with weights. Data goes
            in, a number comes out, and training adjusts the weights until
            the number matches the labels. The <LessonLink id="neural_networks" /> lesson
            built one from layers of weighted sums and nonlinear functions.
          </p>
          <p>
            A QNN keeps the same plan and changes the machinery. It has three
            pieces. First, an encoding: the input x sets the angle of some
            gates, which writes x into a quantum state. Second, trainable
            gates: rotations whose angles θ are the model&apos;s weights.
            Third, a measurement: the output is an expectation value, such
            as ⟨Z⟩, the average of the outcomes +1 and −1. So the output is
            always between −1 and 1.
          </p>
          <p>
            The smallest example has one qubit. Start in |0⟩. Apply RX(x),
            a rotation about the x axis by the input itself. Then apply
            RY(θ), a rotation about the y axis by the trainable angle. Then
            read Z. Working through the rotations gives
          </p>
          <MathText value="f(x) = \langle Z \rangle = \cos\theta \,\cos x" display />
          <p>
            The input decides the shape, a cosine. The angle decides how tall
            it is. Training this model means choosing θ so that cos θ cos x
            matches the data. That is all a QNN does, with more qubits, more
            gates and more angles.
          </p>
          <p>
            Some names come from classical networks and fit only loosely.
            There are no neurons and no activation function. The nonlinearity
            in x comes from the encoding: x enters through a cosine. The
            model is linear in the quantum state and nonlinear in x and θ.
          </p>
        </Prose>

        <Figure
          id="model"
          label="The smallest quantum neural network"
          caption="Top: the circuit, |0⟩ then RX(x) then RY(θ), read in Z. Below: the output against x (accent) and the target 0.8 cos x (dashed). Drag θ: the output is always cos θ times cos x, so θ only changes the height. At θ = 0.64 the two curves almost agree; at θ = 1.57 the output is flat at zero."
        >
          <QnModel />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Fitting one amplitude by hand"
          question="The data follow 0.8 cos x. Which θ makes the model fit them exactly, and what does the model output at x = 0?"
          steps={[
            { do: 'Set cos θ cos x = 0.8 cos x for every x, so cos θ = 0.8.', why: 'The shapes already agree; only the height must.' },
            { do: 'θ = arccos 0.8 = 0.644 rad.', why: 'The inverse cosine.' },
            { do: 'At x = 0: f = cos θ · 1 = 0.8.', why: 'cos 0 = 1.' },
          ]}
          answer={<p>θ = 0.644 rad, and the model outputs 0.8 at x = 0. Training would find the same angle by descending the error.</p>}
        />

        <Rail>
          <Takeaway>
            QNN = encode x, apply trainable rotations, read an expectation
            value. The output lies between −1 and 1. Training sets the
            angles.
          </Takeaway>

          <Trap
            claim="A QNN stores its input in many qubits at once, so it must be more powerful than a classical network."
            truth="This model has one qubit and computes cos θ cos x, which a calculator can do. Power depends on what the circuit computes and whether a classical computer can reproduce it, not on the word quantum."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="With the same circuit, which θ makes the output exactly zero for every input?"
          answer="cos θ = 0, so θ = π/2 = 1.571 rad. The rotation then turns every encoded state onto the equator, where ⟨Z⟩ is 0."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-reupload') && (
      <Part
        id="part-reupload"
        index={2}
        eyebrow="Re-uploading"
        title="What a model can fit depends on how often it sees x"
        lede="Each time the input is encoded, the output gains one more frequency. Training cannot add frequencies the circuit does not have."
      >
        <Split>
        <Prose>
          <p>
            Write x into the circuit once and the output is built from cos x
            and sin x and a constant. Nothing else. To fit faster wiggles,
            the model must encode x again. Re-uploading means alternating:
            encode x, apply trainable rotations, encode x again, and so on.
          </p>
          <p>
            The <LessonLink id="quantum_machine_learning" /> lesson proved and
            measured the rule behind this, from Schuld, Sweke and Meyer: with
            L uploads through a Pauli rotation, the output is a Fourier series
            that stops at frequency L.
          </p>
          <MathText value="f(x) = \sum_{\omega=-L}^{L} c_\omega \, e^{i\omega x}" display />
          <p>
            The trainable angles set the coefficients c<sub>ω</sub>; they cannot add
            a frequency above L. That lesson read the bound off a spectrum.
            This part asks the training question: what happens when you try
            to fit a target the circuit cannot hold?
          </p>
          <p>
            The model in Fig. 2 starts with a trainable rotation W, then
            repeats L times: encode RX(x), apply W. Each W is RY, RZ, RY,
            three angles, so the model has 3(L + 1) angles. It is trained on
            16 points of 0.8 cos kx by gradient descent for 150 steps.
          </p>
          <p>
            With one upload and the target cos x, the loss falls to 0.000.
            With one upload and the target cos 2x, the loss stops at 0.320,
            and every frequency in the trained model is 0.000. The model has
            learned to output zero, because zero is the best it can do. The
            mean of (0.8 cos 2x)<sup>2</sup> is 0.32, so that is exactly the error of
            predicting nothing. Two uploads fit cos 2x with loss 0.000 and
            frequency ω = 2 at 0.800.
          </p>
        </Prose>

        <Figure
          id="fit"
          label="Fitting a cosine with one, two or three uploads"
          caption="Top: the target 0.8 cos kx (dashed), its 16 training points, and the trained model (accent). Bottom: the size of each frequency ω in the trained model, accent where ω ≤ L. Choose cos 2x with L = 1: the fit is flat and the loss is 0.320. Switch to L = 2: the fit lands on the curve and ω = 2 reads 0.80. Try cos 3x with L = 2: flat again."
        >
          <QnFit />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The error of a model that cannot fit"
          question="A model with one upload is trained on 0.8 cos 2x. What is the smallest loss it can reach, and why?"
          steps={[
            { do: 'One upload gives frequencies 0 and 1 only.', why: 'The output stops at frequency L = 1.' },
            { do: 'cos 2x has no part at frequency 0 or 1, so the best fit is f = 0.', why: 'Fourier parts at different frequencies are independent.' },
            { do: 'Loss = mean of (0.8 cos 2x)², which is 0.64 × ½ = 0.32.', why: 'The mean of cos² is ½.' },
          ]}
          answer={<p>0.320, the loss of predicting zero everywhere, which is what the trained model in Fig. 2 does.</p>}
        />

        <Rail>
          <Takeaway>
            L uploads through RX give frequencies up to L. Training sets the
            coefficients; it cannot add frequencies. Upload as often as the
            target needs.
          </Takeaway>

          <Trap
            claim="If a QNN fails to fit, it needs more training steps."
            truth="Not if the target needs a frequency the circuit lacks. With one upload, cos 2x stays at loss 0.320 however long you train. The fix is another upload, not more steps."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="The target is 0.5 cos x + 0.3 cos 3x. What is the fewest uploads that can fit it exactly?"
          answer="Three. The highest frequency is 3, and L uploads reach frequency L. With two uploads the cos 3x part is out of reach."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-shift') && (
      <Part
        id="part-shift"
        index={3}
        eyebrow="Quantum backpropagation"
        title="An exact gradient from two circuit runs"
        lede="Training needs the slope of the output with respect to each angle. For rotation gates there is an exact rule that uses only the circuit itself."
      >
        <Split>
        <Prose>
          <p>
            Gradient descent moves every angle a little downhill on the loss.
            It needs the derivative of the output with respect to each angle.
            A classical network gets all its derivatives at once by
            backpropagation: one pass forward, one pass backward, and the
            chain rule. A circuit cannot be run backward and read in the
            middle, because measuring the middle would change the state.
          </p>
          <p>
            For a gate R(θ) = e<sup>−iθP/2</sup> with P a Pauli matrix, such as RX,
            RY or RZ, there is an exact rule. Run the circuit twice, once
            with θ moved up by π/2 and once moved down by π/2:
          </p>
          <MathText value="\frac{\partial f}{\partial \theta} = \frac{f(\theta + \pi/2) - f(\theta - \pi/2)}{2}" display />
          <p>
            This is the parameter-shift rule. It is not an approximation like
            a finite difference: the shift is large and the answer is exact.
            The <LessonLink id="cirq_and_pennylane" /> lesson checked it
            against PennyLane&apos;s gradient. The lab in
            the <LessonLink id="quantum_machine_learning" /> lesson took a
            shortcut instead: a finite difference with a step of π/100,
            which is cheap in a simulator but only approximate, and useless
            on hardware, where shot noise swamps a small step. Every model
            in this lesson trains with the exact shift rule. It is sometimes
            called quantum backpropagation, but it differs from
            backpropagation in the way that matters most: cost.
          </p>
          <p>
            A model with P rotation angles needs 2P circuit runs for one
            gradient at one data point. Training on N points needs 2PN runs
            per step. And each run is an expectation value, so on hardware
            it is estimated from S shots, with a standard error of at most
            1/√S. The classifier in the next part has 18 angles and 40
            points: 1,440 circuits per step, and 172,800 over 120 steps. At
            1,000 shots each, that is 1.7 × 10<sup>8</sup> shots. Backpropagation on the
            classical network of the same size costs about two passes per
            point per step.
          </p>
        </Prose>

        <Figure
          id="shift"
          label="The parameter-shift rule on cos θ"
          caption="The output of the Fig. 1 model at x = 0 is f(θ) = cos θ. The solid dot is f at θ; the hollow dots are f at θ + π/2 and θ − π/2. Half the difference of their heights equals the slope of the tangent exactly. Drag θ: the two readouts always agree. At θ = 0.64 both read −0.597."
        >
          <QnShift />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The shift rule by hand"
          question="For f(θ) = cos θ, apply the shift rule at θ = 0.64 and compare with the exact derivative."
          steps={[
            { do: 'f(θ + π/2) = cos(0.64 + 1.571) = −sin 0.64 = −0.597.', why: 'cos(θ + π/2) = −sin θ.' },
            { do: 'f(θ − π/2) = cos(0.64 − 1.571) = sin 0.64 = 0.597.', why: 'cos(θ − π/2) = sin θ.' },
            { do: '(−0.597 − 0.597)/2 = −0.597.', why: 'The shift rule.' },
            { do: 'Exact: d(cos θ)/dθ = −sin 0.64 = −0.597.', why: 'They agree to every digit.' },
          ]}
          answer={<p>−0.597 both ways. The rule is exact for any θ, not only small steps.</p>}
        />

        <Rail>
          <Takeaway>
            ∂f/∂θ = [f(θ + π/2) − f(θ − π/2)]/2, exactly, for Pauli
            rotations. Cost: 2 runs per angle per data point, times shots.
          </Takeaway>

          <RealWorld title="Why this cost matters">
            On a simulator the shift rule is cheap, and libraries often use
            faster tricks. On hardware every one of the 2PN runs is a
            batch of shots, so training time grows with the number of
            angles in a way classical training does not.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="A model has 12 rotation angles and you train on 25 points. How many circuit runs does one gradient step need, and how many shots at 500 shots per run?"
          answer="2 × 12 × 25 = 600 runs, and 600 × 500 = 300,000 shots for a single step."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-classifier') && (
      <Part
        id="part-classifier"
        index={4}
        eyebrow="A classifier, and a fair baseline"
        title="Training a QNN beside a classical network of the same size"
        lede="A result means something only next to a baseline. Here the baseline has as many trained numbers, sees the same data, and is trained the same way."
      >
        <Split>
        <Prose>
          <p>
            The task is the circle: points spread evenly over a square from
            −1 to 1 in each direction, labelled +1 inside a circle that holds
            half the area and −1 outside. There are 40 training points and
            200 test points. The test points are never used in training, so
            they measure how well each model generalises: how well it does
            on data it has not seen.
          </p>
          <p>
            The QNN has two qubits. Each layer encodes the first coordinate
            as RY(πx<sub>1</sub>) on qubit 0 and the second as RY(πx<sub>2</sub>) on qubit 1,
            rotates each qubit by RY, RZ, RY, and links them with a CNOT.
            Three layers give 18 angles. The label is read from ⟨Z0 Z1⟩: positive
            means inside.
          </p>
          <p>
            The baseline is a classical network with two inputs, four hidden
            units with a tanh function, and one tanh output: 17 weights. Both
            minimise the same squared error by gradient descent for 120
            steps. Neither is tuned for this task.
          </p>
          <p>
            The QNN scores 1.000 on the training points and 0.890 on the test
            points. The classical network scores 0.875 and 0.910. With 200
            test points, an accuracy near 0.9 has a standard error of
            √(0.9 × 0.1/200) = 0.021, so a gap of 0.020 is within one
            standard error. The honest reading is a tie. The QNN fits its
            training points better and generalises no better.
          </p>
        </Prose>

        <Figure
          id="classifier"
          label="A QNN and a classical network on the same data"
          caption="Each square is the input space; the dashed circle is the true boundary. Shading is where a model answers inside. Filled dots are inside points, hollow dots outside. Left: the QNN with 18 angles. Right: the classical network with 17 weights. Switch to the 200 test points: both boundaries are close to the circle, and each misses some points near the edge. Test accuracy: 0.890 and 0.910."
        >
          <QnClassifier />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Is a 0.02 gap a real difference?"
          question="Two models score 0.890 and 0.910 on the same 200 test points. Is one better?"
          steps={[
            { do: 'Standard error of an accuracy p on N points: √(p(1 − p)/N).', why: 'Each test point is a yes or no, a binomial count.' },
            { do: '√(0.9 × 0.1 / 200) = 0.021.', why: 'p near 0.9, N = 200.' },
            { do: 'The gap 0.020 is about one standard error.', why: 'Differences under two standard errors are common by chance.' },
          ]}
          answer={<p>No meaningful difference. To tell two models apart by 0.02 you need several times more test points, and several training seeds.</p>}
        />

        <Rail>
          <Takeaway>
            Compare a QNN with a classical model of the same size on the
            same data, and quote the test error with its standard error. On
            this task they tie.
          </Takeaway>

          <Trap
            claim="The QNN scored 1.000 on training, so it is the better model."
            truth="Training accuracy measures fitting, not learning. On the 200 unseen points it scores 0.890 against 0.910 for the classical network, a tie within the error."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="With one layer (6 angles) the QNN scores 0.755 on test and a classical network with 2 hidden units (9 weights) scores 0.790. What would you conclude?"
          answer="Both are too small for the circle, and the 0.035 gap is under two standard errors (about 0.03 each). Neither result says the quantum or the classical model is better; both need more capacity."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-qcnn') && (
      <Part
        id="part-qcnn"
        index={5}
        eyebrow="Quantum convolutional networks"
        title="Sharing angles across qubits, then halving them"
        lede="A QCNN borrows two ideas from image networks: the same small filter applied everywhere, and pooling that keeps fewer, more informative units."
      >
        <Split>
        <Prose>
          <p>
            A convolutional network for images applies one small filter at
            every position and then pools: it keeps one number from each
            neighbourhood. Sharing the filter means few weights; pooling
            means each layer is smaller than the last. Cong, Choi and Lukin
            built the quantum version in 2019, a QCNN, meant for quantum
            data: states that come from a quantum system rather than numbers
            written into one.
          </p>
          <p>
            The QCNN in Fig. 5 has four qubits. A convolution is a block of
            gates on two neighbouring qubits: RY on each, a CNOT, RY on
            each, four angles. The same four angles act on qubits 0 and 1 and
            on qubits 2 and 3; that sharing is the convolution. Another block
            joins 1 and 2. Pooling then folds qubit 0 into qubit 1 and qubit
            3 into qubit 2 with a CNOT and two angles, and qubits 0 and 3
            are never used again. A last block acts on the two qubits left,
            and ⟨Z⟩ of qubit 2 is the output. That is 14 angles in all.
          </p>
          <p>
            The data are the ground states of four spins in a line, with
            energy H = −Σ Z<sub>i</sub>Z<sub>i+1</sub> − h Σ X<sub>i</sub>. When the field h is small the
            spins line up; when it is large they point along the field. For
            an infinitely long chain the change happens at h = 1, a phase
            transition. The QCNN is trained on eight fields, four on each
            side, to output +1 for the ordered side and −1 for the other.
          </p>
          <p>
            After 80 steps it labels all eight training states correctly and
            18 of the 19 test fields from 0.1 to 2.0. Its output crosses zero
            at h = 0.81, so it calls h = 0.9 disordered. Four spins are a
            short chain, and its change is gradual, so the boundary is
            blurred.
          </p>
          <p>
            Now the baseline. Measure one number, the correlation between
            the two end spins, ⟨Z0 Z3⟩, and call the state ordered when it is
            above the midpoint of the training values, 0.257. This one-number
            rule gets all 19 test fields right, and crosses at h = 0.95.
          </p>
        </Prose>

        <Figure
          id="qcnn"
          label="A QCNN on the Ising chain, and a one-number rule"
          caption="Top: the QCNN's layers. C acts on qubits 0 and 1 and on 2 and 3 with the same angles; P pools qubits 0 and 3 into 1 and 2; the last C acts on the two left; qubit 2 is read. Below: the trained output against the field h, with the training fields marked (filled: ordered). It crosses zero at h = 0.81. Switch to the correlator rule: ⟨Z0 Z3⟩ falls from 0.957 at h = 0.2 and crosses its threshold at h = 0.95."
        >
          <QnQcnn />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Counting a QCNN's angles"
          question="Count the trained angles in this QCNN, and say how many it would need without sharing."
          steps={[
            { do: 'First convolution on (0, 1) and (2, 3): 4 shared angles.', why: 'One block, used twice.' },
            { do: 'Convolution on (1, 2): 4. Pooling, shared: 2. Last convolution: 4.', why: 'Each block counted once.' },
            { do: 'Total: 4 + 4 + 2 + 4 = 14.', why: 'Sharing saves one first-layer block and one pooling block.' },
            { do: 'Without sharing: 4 + 4 + 4 + 2 + 2 + 4 = 20.', why: 'Every block with its own angles.' },
          ]}
          answer={<p>14 angles, against 20 without sharing. On a longer chain the saving grows, because each layer reuses one block across all its pairs.</p>}
        />

        <Rail>
          <Takeaway>
            QCNN: the same small block on every pair (convolution), then
            fewer qubits (pooling). Here it learns the phase, and so does
            one classical number.
          </Takeaway>

          <RealWorld title="Where QCNNs may matter">
            The case for a QCNN is quantum data: states from a quantum
            sensor or simulator that would be expensive to read out in full.
            On four spins the ground state is easy to compute classically,
            which is why a simple rule can match it here.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Why does the QCNN call h = 0.9 disordered when the label says ordered?"
          answer="Its output crosses zero at h = 0.81, below 0.9. With four spins the change from ordered to disordered is gradual, so states near h = 1 look alike, and the model draws its line a little early."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-qrnn') && (
      <Part
        id="part-qrnn"
        index={6}
        eyebrow="Quantum recurrent networks"
        title="A memory qubit carried from step to step, as a sketch"
        lede="A recurrent network reads a sequence one item at a time and keeps a memory. The quantum version keeps the memory in qubits."
      >
        <Split>
        <Prose>
          <p>
            A recurrent network, an RNN, reads a sequence such as a sentence
            or a time series. At each step it combines the new item with a
            hidden state from the step before, and passes the new hidden
            state on. The same weights act at every step.
          </p>
          <p>
            A quantum recurrent network, QRNN, keeps its hidden state in
            memory qubits. At each step a fresh input qubit is prepared from
            the next item, the same trainable circuit acts on the memory and
            the input, and the input qubit is then reset or measured. The
            memory qubits are never reset, so they carry what came before.
          </p>
          <p>
            Fig. 6 shows the smallest cell. One memory qubit starts in |0⟩.
            Each input bit b sets an input qubit to |b⟩. A controlled RY(α)
            turns the memory by α when the input is 1. After k ones the
            memory reads ⟨Z⟩ = cos kα. With α = π this is the parity of the
            bits so far: +1 after an even number of ones, −1 after an odd
            number. With α = π/4 the readings 1, 0.71, 0, −0.71, −1 tell counts of 0 to 4 ones apart; beyond four the cosine repeats its values.
          </p>
          <p>
            This is a sketch, not a trained model. Training a QRNN means
            choosing angles like α from data, by the same shift rule. Small
            QRNNs have been trained in simulation on short sequences, and no
            advantage over classical recurrent networks has been shown. The
            difficulty is real: the memory must stay coherent for the whole
            sequence, and measuring it to read an output disturbs it.
          </p>
        </Prose>

        <Figure
          id="qrnn"
          label="A QRNN cell carrying memory"
          caption="Top row: the six input bits; click one to flip it. Below: the memory's ⟨Z⟩ after each step. With α = π the memory flips on every 1, so it reads the parity: for 1, 0, 1, 1, 0, 1 the readings are −1, −1, +1, −1, −1, +1. Choose α = π/4: each 1 turns the memory by a quarter of a half turn, and the readings step down from 0.71 to −1.00."
        >
          <QnQrnn />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Reading the memory"
          question="The cell has α = π/2. The bits are 1, 0, 1, 1. What is ⟨Z⟩ of the memory after each step?"
          steps={[
            { do: 'Ones so far: 1, 1, 2, 3.', why: 'Count the ones up to each step.' },
            { do: '⟨Z⟩ = cos(kπ/2): 0, 0, −1, 0.', why: 'cos(π/2) = 0, cos π = −1, cos(3π/2) = 0.' },
          ]}
          answer={<p>0, 0, −1, 0. Every odd count reads 0, so one reading of Z cannot tell one 1 from three. Choosing α is choosing what the memory can distinguish.</p>}
        />

        <Rail>
          <Takeaway>
            QRNN: the same circuit at every step, with memory qubits that
            are never reset. Training sets its angles. No advantage has been
            shown yet.
          </Takeaway>

          <Trap
            claim="A QRNN can read its memory at every step, like a classical RNN reads its hidden state."
            truth="Measuring the memory collapses it. A QRNN must either measure only some qubits, measure weakly, or wait until the end, which limits how it can produce outputs along the way."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="With α = π, what does the memory read after the bits 1, 1, 0, 1?"
          answer="Three ones, an odd number, so ⟨Z⟩ = cos 3π = −1."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-trainability') && (
      <Part
        id="part-trainability"
        index={7}
        eyebrow="Trainability"
        title="When the gradient fades as the circuit grows"
        lede="A model you cannot train is no use however expressive it is. For many circuits the gradient shrinks as qubits are added."
      >
        <Split>
        <Prose>
          <p>
            Pick the angles at random and compute one gradient. Do this many
            times. If the gradients average to zero and their spread, the
            variance, is tiny, then almost everywhere the loss is flat. A
            region like that is called a barren plateau. Gradient descent has
            no slope to follow, and estimating a tiny slope from shots takes
            very many shots. The <LessonLink id="variational_quantum_algorithms" /> lesson
            met this for energy problems, and
            the <LessonLink id="quantum_machine_learning" /> lesson measured
            how a local readout&apos;s advantage over a global one shrinks as
            re-uploading depth grows, at four qubits. This part adds the
            other axis, the number of qubits, and the reasons behind it.
          </p>
          <p>
            Why does the gradient vanish? A deep random circuit spreads its
            output state almost evenly over all 2<sup>n</sup> basis states. Averaged
            over such states, an expectation value like ⟨Z0 Z1 ... Z<sub>n−1</sub>⟩
            concentrates near zero, and its spread shrinks like 2<sup>−n</sup>. A
            gradient is a difference of two expectation values, so it
            shrinks the same way. Four things make it worse: a circuit
            expressive enough to reach almost any state, a cost that reads
            every qubit, input states that are highly entangled, and noise,
            which on its own flattens the landscape as depth grows, even
            for a fixed number of qubits (Wang and co-workers, 2021).
          </p>
          <p>
            Fig. 7 measures it. Each circuit has layers of RY on every qubit
            followed by CZ between neighbours. Deep means 3n layers for n
            qubits; shallow means 2. The cost is either global, the product
            ⟨Z0 Z1 ... Z<sub>n−1</sub>⟩ of every qubit, or local, ⟨Z0⟩ of one qubit. Each
            point is the variance of the first angle&apos;s gradient over 200
            random angle sets.
          </p>
          <p>
            Deep circuits with a global cost lose the most: the variance
            falls from 0.277 at 2 qubits to 0.0158 at 6, about 17 times. A
            deep circuit with a local cost falls less, from 0.254 to 0.069.
            A shallow circuit with a local cost does not fall at all: 0.345
            at 2 qubits and 0.380 at 6. McClean and co-workers showed the
            first effect in 2018, and Cerezo and co-workers the protection a
            shallow local cost gives, in 2021.
          </p>
          <p>
            There is a catch. A shallow circuit with a local cost is easy to
            train partly because it is also easy to simulate on a classical
            computer. Recent work argues that many circuits proven free of
            barren plateaus can be simulated classically for that reason.
            Trainability and quantum advantage pull in opposite directions.
          </p>
        </Prose>

        <Figure
          id="plateau"
          label="Gradient variance against the number of qubits"
          caption="The variance of one gradient over 200 random angle sets, on a log scale, for 2 to 6 qubits. Accent: deep circuits (3n layers). Grey: shallow (2 layers). Solid: global cost. Dashed: local cost. The solid lines fall steadily, 0.277 to 0.0158 for deep and global. The grey dashed line stays near 0.37: a shallow circuit with a local cost keeps its gradient."
        >
          <QnPlateau />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="How many shots a small gradient needs"
          question="A gradient has standard deviation √0.0158 = 0.126 across the landscape. To estimate a gradient of that size to within a tenth of it with the shift rule, roughly how many shots per run do you need?"
          steps={[
            { do: 'Target error: 0.0126.', why: 'A tenth of 0.126.' },
            { do: 'The shift-rule estimate has error at most 1/√(2S).', why: 'Two runs, each with error at most 1/√S, halved.' },
            { do: '1/√(2S) = 0.0126 gives S = 1/(2 × 0.0126²) = 3,150.', why: 'Solve for S.' },
          ]}
          answer={<p>About 3,000 shots per run. At 2 qubits the same accuracy needs about 180. As the variance falls exponentially, the shots needed grow exponentially.</p>}
        />

        <Rail>
          <Takeaway>
            Barren plateau: gradient variance falls fast with qubits.
            Deep circuits and global costs suffer most; shallow circuits
            with local costs do not.
          </Takeaway>

          <Trap
            claim="A barren plateau is a local minimum, so a better optimiser escapes it."
            truth="It is a flat region almost everywhere, not a dip. Every optimiser that uses gradients sees slopes too small to measure without enormous numbers of shots."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Your QNN reads ⟨Z0 Z1 ... Z9⟩ on ten qubits after a deep circuit, and training stalls. What two changes does Fig. 7 suggest?"
          answer="Use a local cost such as ⟨Z0⟩ or an average of single-qubit terms, and make the circuit shallower. Both raise the gradient variance, though a shallow local circuit may also be easier to simulate classically."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-use-cases') && (
      <Part
        id="part-use-cases"
        index={8}
        eyebrow="Use cases"
        title="Images, voice, weather and satellites: where results stand"
        lede="QNNs have been tried on many real tasks. Reading those results needs the same care as the classifier in part 04."
      >
        <Split>
        <Prose>
          <p>
            Images, faces and handwritten characters are the most common
            tests. A full image has far more pixels than a small device has
            qubits, so studies shrink images to a few pixels or compress
            them first with a classical method, then classify the result.
            Voice and weather data are time series, a natural fit for
            recurrent models in principle, and satellite images combine both
            problems: large inputs and many classes. In all of these, the
            published QNNs are small, run mostly on simulators, and use
            inputs a classical network handles easily.
          </p>
          <p>
            A large comparison by Bowles, Ahmed and Schuld in 2024 trained
            many published QNN designs and standard classical models on the
            same small datasets with the same care. Out-of-the-box classical
            models generally did better, and removing the entanglement from
            several quantum models often did not make them worse. That second
            finding matters: if a model works as well without entanglement,
            the quantum part is not what made it work.
          </p>
          <p>
            None of this rules out quantum advantage in learning. Proven
            advantages exist for specially built data, such as the discrete
            logarithm problem in the Provable QML studio, and for quantum
            data, where the input is already a quantum state. What it rules
            out is reading a single good accuracy as evidence.
          </p>
          <p>
            A fair benchmark asks five things. Does the baseline have as many
            trained numbers, and was it tuned as carefully? Is the error
            reported on held-out test data, with a standard error? Were
            several seeds and dataset sizes tried? Does the model still work
            without entanglement? And would the advantage grow with problem
            size, or only hold at the size tested?
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            Published QNN use cases are small and mostly simulated. Judge a
            claim by its baseline, its test error and its scaling, not by
            its best accuracy.
          </Takeaway>

          <RealWorld title="Where to look for an advantage">
            The strongest cases are quantum data from sensors or
            simulations, and problems built so that a classical learner
            provably struggles. Ordinary images, voice and weather are where
            classical networks are hardest to beat.
          </RealWorld>

          <Trap
            claim="A QNN reached 98% on a digit dataset, so quantum machine learning works for images."
            truth="Ask what a classical model of the same size reached on the same shrunken images. On such tasks a small classical network usually matches or beats it."
          />
        </Rail>
        </Split>

        <Worked
          title="Reading a claim"
          question="A paper reports a QNN at 0.95 test accuracy on 100 test images, against 0.92 for a classical network with ten times fewer weights. What would you check?"
          steps={[
            { do: 'Standard error: √(0.95 × 0.05/100) = 0.022.', why: 'The gap 0.03 is under 1.5 standard errors.' },
            { do: 'Ask for a classical model with the same number of weights.', why: 'Ten times fewer is not a fair comparison.' },
            { do: 'Ask for results over several seeds, and without entanglement.', why: 'One run can be lucky; entanglement may not matter.' },
          ]}
          answer={<p>As stated, the result does not show an advantage: the gap is within the noise and the baseline is smaller. It would need a matched baseline, more test data and repeated runs.</p>}
        />

        <SelfCheck
          question="Removing all entangling gates from a QNN leaves its test accuracy unchanged. What does that tell you?"
          answer="The model's success does not depend on entanglement, so it could be simulated qubit by qubit on a classical computer. Whatever it learned, it did not need to be quantum."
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
        lede="Eight claims, each next to the result or the figure that supports it."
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
            A QNN is a trainable circuit. It fits the frequencies it
            uploads, trains by the shift rule at a cost of 2 runs per angle,
            and on ordinary data ties a classical model of its size.
          </Takeaway>

          <SelfCheck
            question="A model uploads x three times, has 12 angles and trains on 30 points. What is its highest frequency, and how many circuit runs is one gradient step?"
            answer="Frequency 3, and 2 × 12 × 30 = 720 runs per step."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here, and so does the Classical and Quantum-Assisted Machine Learning elective. The lab below fits cosines with one to three uploads, trains a QNN and a classical network side by side, and measures gradient variance as qubits are added. The elective&apos;s capstone, the <Link to="/projects/quantum-kernel-svm" className="lesson-link">quantum kernel SVM project</Link>, trains a quantum kernel and compares it with a classical one, with the same care about baselines.</>}
        settled={[
          'Write a QNN as encoding, trainable rotations and a measured expectation value.',
          'Say which frequencies L uploads can fit.',
          'Compute a gradient with the parameter-shift rule, and count its cost in circuits and shots.',
          'Compare a QNN with a classical model of the same size, with a standard error.',
          'Describe a QCNN and a QRNN, and what each shares across qubits or steps.',
          'Recognise a barren plateau, and the costs and circuits that avoid it.',
        ]}
        deferred={[
          {
            k: 'Kernels instead of trained circuits',
            v: <><LessonLink id="quantum_kernels_and_qsvm" /> fixes the circuit and trains only a classical classifier on its overlaps, which avoids gradients through the circuit entirely.</>,
          },
          {
            k: 'Plateaus in other algorithms',
            v: <><LessonLink id="variational_quantum_algorithms" /> measures the same effect for VQE and QAOA.</>,
          },
          {
            k: 'Further reading',
            v: 'M. Schuld and F. Petruccione, Supervised Learning with Quantum Computers, the chapter on variational circuits as models. M. Schuld, R. Sweke and J. J. Meyer, Physical Review A 103, 032430 (2021). A. Pérez-Salinas et al., Quantum 4, 226 (2020). I. Cong, S. Choi and M. D. Lukin, Nature Physics 15, 1273 (2019). J. R. McClean et al., Nature Communications 9, 4812 (2018). M. Cerezo et al., Nature Communications 12, 1791 (2021). J. Bowles, S. Ahmed and M. Schuld, Better than classical? The subtle art of benchmarking quantum machine learning models (2024).',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

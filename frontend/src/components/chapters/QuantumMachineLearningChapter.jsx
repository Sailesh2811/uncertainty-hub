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
  Row,
} from './Chapter.jsx'
import { useChapterPage } from './useChapterPage.js'
import QmlReuploadSpectrum from './figures/QmlReuploadSpectrum.jsx'
import QmlKernelGram from './figures/QmlKernelGram.jsx'
import QmlPlateauDepth from './figures/QmlPlateauDepth.jsx'
import QmlAlignmentChart from './figures/QmlAlignmentChart.jsx'
import VariationalRecap from './figures/VariationalRecap.jsx'
import './chapters.css'

/**
 * Quantum Machine Learning, the third lesson of the Classical and
 * Quantum-Assisted Machine Learning elective (2026-10-30). It follows the two
 * classical lessons (classical_ml_basics, neural_networks) and is the
 * elective's overview of the quantum side: what QML is, how data is encoded,
 * the model families, and the claims with their caveats. The two lessons
 * after it go deeper: quantum_kernels_and_qsvm on kernels and the QSVM,
 * quantum_neural_networks on trainable circuits and their training. Parts 02
 * to 04 here keep their measured kernel and trainability results and point
 * forward to those lessons for the full treatment.
 *
 * The Variational Quantum Algorithms chapter already named the loop every
 * member of that family runs: a parameterized circuit prepares a state, a
 * measurement turns it into a number, a classical optimizer updates the
 * parameters, and the cycle repeats. QML runs the identical loop with one
 * extra step bolted onto the front, encoding a classical input into a
 * quantum state, and this chapter's job is to say what that one extra step
 * buys and what it costs, using evidence computed for this chapter rather
 * than restated from that one.
 *
 * Every figure here answers a question the project's own statevector engine
 * can actually settle. The encoding figure measures a provable bound
 * (Schuld, Sweke and Meyer, 2020): a circuit that re-uploads its input
 * `L` times can represent a function of that input with no frequency
 * component above `L`, and the figure checks that bound as an exact
 * equality rather than a trend. The kernel figure builds an actual Gram
 * matrix, quantum and classical, on an ordinary toy dataset built with no
 * adversarial structure, and reports the honest, slightly humbling result:
 * the plain classical kernel separates this particular dataset's two
 * classes more cleanly than the quantum feature map does. The trainability
 * figure extends the VQE and VQA chapters' gradient-variance measurement to
 * a circuit that re-uploads data at every layer, so the cost of the
 * richness the encoding figure measures can be read on the same axis. The
 * alignment figure is a second reading of the kernel figure's own Gram
 * matrices, scoring how much each kernel's geometry already agrees with the
 * labels before any training happens.
 *
 * The provable, robust quantum-kernel advantage this chapter is careful not
 * to claim is real, and this course already has it: the Provable QML
 * research studio, built on a discrete-log dataset designed for exactly
 * that purpose. This chapter cites that result rather than re-deriving it,
 * the same way the VQA chapter cited VQE and QAOA rather than re-deriving
 * either.
 *
 * See figures/qmlSurvey.js and figures/qmlSurvey.test.js, which pin the
 * frequency bound, the Gram-matrix separations, the alignment scores and the
 * gradient-variance trend exactly or in closed form.
 *
 * Voice: as the rest of the course. Short sentences, plain words, no em
 * dashes anywhere a reader sees.
 */

const FIGURES = ['encode', 'kernel', 'plateau', 'align', 'claims']

/* The closing recap: each claim the chapter made, and what it rests on. */
const RECAP = [
  { claim: 'A QML model is the variational loop with an encoding step in front.', rests: 'The state U(theta) U(x)|0⟩: data in U(x), trainable angles in U(theta) (part 1).' },
  { claim: 'L uploads of x allow no output frequency above L.', rests: 'The spectrum computed exactly: every bar past L is below 1e-9 (part 1, after Schuld, Sweke and Meyer, 2020).' },
  { claim: 'A quantum kernel is an overlap between encoded states.', rests: 'K(x, x\') = |⟨phi(x)|phi(x\')⟩|^2, computed on the sandbox\'s simulator (part 2).' },
  { claim: 'On ordinary data, this feature map does worse than a classical RBF kernel.', rests: 'The two Gram matrices on sixteen toy points (part 2).' },
  { claim: 'The depth that widens the spectrum also shrinks the gradient.', rests: 'The local-to-global gradient variance ratio at four qubits, against re-uploading depth (part 3).' },
  { claim: 'Kernel-target alignment is a cheap filter, not a guarantee.', rests: 'Alignment scores from the same Gram matrices, computed from training labels only (part 4).' },
  { claim: 'A provable quantum kernel advantage needs a dataset built for it.', rests: 'The discrete-log construction in the Provable QML research studio, cited rather than re-derived.' },
]

const RECORD = [
  { k: 'Assumes', v: <>Supervised learning, losses and kernels from <LessonLink id="classical_ml_basics" />, and training by gradients from <LessonLink id="neural_networks" />. The shared loop from <LessonLink id="variational_quantum_algorithms" />: prepare, measure, optimize, repeat. <LessonLink id="vqe" /> for the gradient variance measurement it reuses</> },
  { k: 'Figures', v: '5: four live figures computed on the same simulator as the sandbox, and a closing recap table' },
  { k: 'Ends with', v: 'A guided lab and the open research questions in quantum machine learning' },
]

export default function QuantumMachineLearningChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('quantum_machine_learning', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="quantum_machine_learning"
        title="Quantum Machine Learning"
        lede="A quantum machine learning model is the same variational loop the earlier lessons already named, with one extra step in front of it: turning a classical input into a quantum state. This chapter measures what that step buys, in the richness of the functions it can represent, and what it costs, in the same currency the earlier chapter spent, gradient variance."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Name the three pieces of a QML pipeline, and place the extra one, encoding, in front of the loop the VQA chapter already named.</li>
            <li>State the exact frequency bound that re-uploading a classical input sets on a model's output, with a measured example rather than a plausible sentence.</li>
            <li>Build an actual kernel matrix from a quantum feature map, and say honestly whether it beats a classical kernel on ordinary data.</li>
            <li>Show that the same re-uploading depth that widens a model's spectrum also drives its gradient toward zero, the identical trade the VQA chapter found for a generic ansatz.</li>
            <li>Use kernel-target alignment as a cheap pre-training check, and say precisely what it does and does not guarantee.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-encode') && (
      <Part
        id="part-encode"
        index={1}
        eyebrow="The extra step"
        title="Encode, vary, read out: the one new piece in front of an old loop"
        lede="A QML pipeline runs the VQA chapter's loop with one addition in front of it. How many times the input passes through that addition sets, exactly, how rich a function of it the whole circuit can represent."
      >
        <Split>
        <Prose>
          <p>
            A quantum machine learning model needs three things. First, an
            encoding: a rule that turns a classical input x into a quantum
            state. Second, a trainable circuit, which is the VQA chapter's
            ansatz under a new name, applied to the encoded state rather
            than to a fixed starting state. Third, a readout: a measurement
            turned into a prediction, a label or a number, and compared
            against the truth by an ordinary classical loss.
          </p>
          <MathText value="\lvert\psi(x,\theta)\rangle \;=\; U(\theta)\,U(x)\,\lvert 0\rangle" display />
          <p>
            U(x) is the encoding, built from the classical input with no
            trainable freedom in it at all. U(theta) is the ansatz, built
            from trainable angles with no data in it at all. Everything the
            VQA chapter said about U(theta), prepare, measure, optimize,
            repeat, still applies once U(x) has run first. The new question
            this chapter has to answer is what U(x) itself is doing.
          </p>
          <p>
            There are three common ways to encode. Basis encoding writes a
            bit string straight into the qubits: the input 101 becomes the
            state |101⟩. Amplitude encoding stores a vector of 2ⁿ numbers as
            the amplitudes of n qubits, which is compact but needs a deep
            circuit to prepare. Angle encoding turns each classical value
            into a rotation angle.
          </p>
          <p>
            Angle encoding is the common choice on current hardware: a
            classical value x becomes a rotation angle, most often about the
            Y axis, RY(x). One occurrence of x is one rotation on one qubit.
          </p>
          <p>
            Data re-uploading repeats that encoding gate several times through
            the circuit, once per layer, each time on the same input x.
            Trainable rotations sit between the re-uploads. Nothing about the
            classical input changes between uploads. What changes is how many
            times the circuit acts on it.
          </p>
          <p>
            Two model families use the encoding. A kernel method fixes the
            encoding and trains only a classical classifier on the overlaps
            between encoded states; part 02 builds one, and{' '}
            <LessonLink id="quantum_kernels_and_qsvm" /> develops it into the
            quantum support vector machine. A quantum neural network trains
            angles inside the circuit as well; part 03 measures what that
            costs, and <LessonLink id="quantum_neural_networks" /> covers how
            such circuits are trained and built.
          </p>
        </Prose>

        <Figure
          id="encode"
          label="How many uploads, how rich a function"
          wide
          caption="The magnitude of each integer Fourier frequency of the model's output, as a function of the encoded input x, for a chosen number of re-uploading layers. Every bar past the layer count is exactly zero."
        >
          <QmlReuploadSpectrum />
        </Figure>
        </Split>

        <Worked
          title="Why a one-layer encoding cannot represent two separate bumps"
          question="A target function of x has two separate peaks over one period. Why can a circuit with a single RY(x) encoding, however its trainable rotations are tuned, never fit it exactly?"
          steps={[
            { do: 'Write the model\'s output as a sum over integer frequencies m of the input x: a Fourier series, since <Z>(x) is a real, bounded, periodic function of x once the circuit is fixed.', why: 'Any well-behaved periodic function of one real variable has such a decomposition; this is not specific to a quantum circuit.' },
            { do: 'The encoding gate RY(x) has a generator with eigenvalues +1/2 and -1/2, and one occurrence of it can only ever contribute a frequency of -1, 0 or +1 to that sum.', why: 'This is the mechanism, not an assumption: a single rotation by an angle proportional to x produces sines and cosines of x and nothing of higher frequency, whatever gate comes before or after it.' },
            { do: 'A function with two separate peaks over one period needs at least a frequency-2 component to be nonzero, by the same Fourier decomposition.', why: 'A pure frequency-1 signal, a single sine or cosine, has exactly one hump and one trough per period. Two humps needs a shorter wavelength somewhere in the sum.' },
          ]}
          answer={<p>The circuit's output has no frequency-2 component available to it at all, at one encoding layer, regardless of the trainable angles. The figure computes the spectrum exactly, and every frequency past the layer count measures below 1e-9 in magnitude, which is zero up to rounding, at every layer count.</p>}
        />

        <Row>
        <Takeaway>
          Re-uploading a classical input L times bounds the model's output at
          frequency L in that input, exactly. More layers buys a richer
          function to fit with; the trainable rotations between uploads only
          decide how the available frequencies are weighted, not whether a
          new one appears.
        </Takeaway>

        <Trap
          claim="A quantum circuit can represent any function of its classical input, given enough trainable parameters."
          truth="It can represent any function expressible as a Fourier series with frequencies bounded by the number of times the input is encoded, and no others, however many trainable parameters sit between those encodings. Expressive power comes from re-uploading the data, not from adding more angles to a fixed number of uploads."
        />
        </Row>

        <SelfCheck
          question="A colleague proposes fixing the frequency limitation by adding ten more trainable rotation layers, with the input still encoded only once. Will this let the model represent a two-peaked target function?"
          answer="No. The frequency bound is set by how many times x itself is encoded, not by how many trainable angles sit in the circuit. Ten more trainable layers redistribute weight among the frequencies already available, at most frequency 1 here, and cannot introduce a frequency the single encoding never produced. The input has to be re-uploaded at least twice to reach frequency 2."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-kernel') && (
      <Part
        id="part-kernel"
        index={2}
        eyebrow="A different way to use the encoding"
        title="A kernel is an inner product between encoded states, and nothing more mysterious"
        lede="A quantum kernel skips the trainable circuit entirely and asks a narrower question: how much do two encoded inputs overlap. Built and measured on ordinary data, it is not automatically better than a classical kernel on the same data."
      >
        <Split lean>
        <Prose>
          <p>
            A kernel method never has to see a feature vector directly; it
            only needs a similarity score between two inputs, K(x, x'). A
            quantum feature map supplies one by encoding each input into a
            state and measuring the overlap between the two states:
          </p>
          <MathText value="K(x, x') \;=\; \bigl|\langle \phi(x) \,|\, \phi(x') \rangle\bigr|^2" display />
          <p>
            where phi(x) is whatever encoding circuit U(x) produces from
            x. This is computed exactly like any other quantity in this
            course, on the same simulator the sandbox uses: build phi(x)
            and phi(x') as two circuits, run them, and read the fidelity
            between the two output states. No new machinery is needed, and
            none is used here.
          </p>
          <p>
            The natural next question is whether that kernel is any good, and
            the only way to answer it is to build one and check. The figure
            does that on a small toy dataset of sixteen points in two classes.
            It uses an ordinary two-qubit feature map: encode, entangle,
            encode. No structure is built into the data to favour either side.
          </p>
          <p>
            The classical comparison is the RBF kernel, exp(-γ(x - x')^2),
            which scores two inputs close to 1 when they are near each other
            and close to 0 when they are far apart. On this dataset, the plain
            RBF kernel separates the two classes more cleanly than the quantum
            feature map does. <LessonLink id="quantum_kernels_and_qsvm" />{' '}
            takes this further: estimating each kernel value from a finite
            number of shots, training the support vector machine on top, and
            the concentration that makes kernel values all look alike as the
            number of qubits grows.
          </p>
        </Prose>

        <Rail>
          <RealWorld title="Why the honest result still matters">
            <p>
              A quantum feature map is not a special object just because its
              Hilbert space is exponentially large. A kernel computed from it
              is only as good as the geometry that particular map happens to
              place the data in, exactly the way a classical kernel is only as
              good as the distance function it happens to use. Building one
              and measuring it, as this figure does, is the only way to find
              out which case a given problem is.
            </p>
          </RealWorld>

          <Trap
            claim="Because a quantum feature map lives in an exponentially large Hilbert space, its kernel is automatically richer and better than a classical one."
            truth="An exponentially large space is available to the map; nothing guarantees the map actually places a given dataset's structure usefully inside it. This chapter's own Gram matrix, on ordinary data, is measurably worse separated than a plain classical kernel's. A provable, robust separation exists, but on a dataset purpose-built for it, not on an arbitrary problem."
          />

          <Takeaway>
            A quantum kernel is an inner product between encoded states,
            computed the same way every other quantity in this course is
            computed. On an ordinary dataset with no special structure, this
            chapter's own feature map does not automatically beat a plain
            classical kernel, and on the dataset measured here it does worse.
          </Takeaway>
        </Rail>
        </Split>

        <Figure
          id="kernel"
          label="An actual Gram matrix, quantum and classical"
          wide
          caption="The kernel value between every pair of sixteen toy data points, rows and columns ordered by class. A cleanly split square of bright and dark quadrants means the kernel separates the classes; a smeared one means it does not, cleanly."
        >
          <QmlKernelGram />
        </Figure>

        <SelfCheck
          question="The Provable QML research studio elsewhere in this course shows a quantum kernel dramatically outperforming a classical one. Why does that not contradict this chapter's figure, which shows the opposite?"
          answer="They measure different datasets. That studio's data is built from a discrete-logarithm construction specifically designed so that the structure separating the classes is invisible to a classical learner working from the raw numbers, and visible to the quantum feature map used there. This chapter's toy dataset has no such adversarial structure, so there is no reason a quantum feature map should have any advantage on it, and this figure's numbers show it does not."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-plateau') && (
      <Part
        id="part-plateau"
        index={3}
        eyebrow="What the richness costs"
        title="The same depth that widens the spectrum narrows the gradient"
        lede="The VQE and VQA chapters both found that an ansatz's reach and its trainability pull against each other. The same trade shows up in the encoding step itself, measured directly rather than assumed to carry over."
      >
        <Split>
        <Prose>
          <p>
            Part one's figure showed that more re-uploading layers buy a
            circuit a richer function of its input to represent. That
            richness is not free. The VQA chapter already measured one axis
            of the cost: a generic ansatz's gradient variance falls as its
            circuit gets deeper at fixed width. This figure asks the same
            question of a circuit built specifically to re-upload data, at a
            fixed width of four qubits, sweeping the number of re-uploading
            layers instead of a generic depth.
          </p>
          <p>
            The measurement is the identical one the VQE chapter introduced
            and the VQA chapter reused: draw random parameters, take one
            exact parameter-shift derivative, and report how much that
            derivative varies across many draws. A single-qubit readout
            (local) is compared against a whole-register readout (global),
            because the VQE chapter's own result is that a local observable
            resists this effect far better than a global one.
          </p>
          <p>
            At shallow re-uploading depth, the local readout carries several
            times more gradient variance than the global one, the same
            local advantage the VQE chapter found. As depth grows, at the
            same fixed width, that advantage erodes toward one and, in this
            measurement, past it. The two figures in this chapter move
            together on the same axis: more layers, richer spectrum, and
            less trainable gradient.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="plateau"
            label="Trainability, against the same axis part one measures"
            caption="The ratio of a local readout's gradient variance to a global readout's, at a fixed four-qubit width, against re-uploading depth. A ratio near the dashed line means little local advantage is left."
          >
            <QmlPlateauDepth />
          </Figure>

          <Trap
            claim="Data re-uploading is a strictly better encoding, since it only ever adds expressive power."
            truth="It adds expressive power and it costs trainability, in the same measured direction the VQA chapter's ansatz-expressibility and barren-plateau figures already found for a generic ansatz. A model with a spectrum too narrow to fit its target is useless; a model too deep to train past a plateau is equally useless. The right depth depends on the target function's own frequency content, not on adding layers until the plateau appears."
          />

          <Takeaway>
            Re-uploading depth is not a free knob. The identical depth that
            widens a model's accessible frequency spectrum, part one's claim,
            also drives its gradient variance down, this part's claim, and the
            two figures use the same axis on purpose so the trade can be read
            directly.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="A dataset genuinely needs a frequency-6 component to be fit well. What does this chapter's own evidence say about the trainability cost of getting there?"
          answer="At least six re-uploading layers are needed, since the frequency bound from part one is exact: fewer layers cannot represent frequency 6 at all, however the trainable rotations are tuned. This chapter's own plateau figure shows the local-to-global gradient-variance ratio has already fallen most of the way toward one by six layers at a four-qubit width, so the depth this target requires is close to the depth at which the local-observable advantage has largely eroded. Neither fact can be avoided by picking a different ansatz; both are properties of the depth the target itself demands."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-align') && (
      <Part
        id="part-align"
        index={4}
        eyebrow="Before any training happens"
        title="A cheap check for whether a kernel is even pointed at the right structure"
        lede="Kernel-target alignment scores how much a kernel's own geometry already agrees with the labels, without running a single optimization step. It is worth checking, and worth not overtrusting."
      >
        <Split lean>
        <Prose>
          <p>
            Training a kernel machine costs nothing on the kernel itself;
            the kernel is fixed the moment the feature map is chosen, and
            only the classifier built on top of it is trained. So a kernel
            that is a poor match to a problem cannot be rescued by more
            training, and it is worth having a cheap way to check the match
            before spending any training budget at all.
          </p>
          <MathText value="A(K, y) \;=\; \frac{\sum_{i,j} K_{ij}\, y_i y_j}{n \, \lVert K \rVert_F}" display />
          <p>
            Kernel-target alignment compares a kernel's own values against the
            training labels directly. Each label y is +1 or -1, so the product
            y_i y_j is +1 for a pair in the same class and -1 for a pair in
            different classes. The score is large when same-class pairs have
            large kernel values and different-class pairs do not. The
            denominator, n times the size of the whole matrix, keeps it
            between -1 and 1.
          </p>
          <p>
            Computed on the same Gram matrices the previous figure built, the
            classical kernel here scores measurably higher than the quantum
            feature map. That is the kernel figure's result, read a second way.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="align"
            label="How well each kernel already agrees with the labels"
            caption="Kernel-target alignment for the quantum feature map and the classical RBF kernel, on the same toy dataset the kernel figure builds."
          >
            <QmlAlignmentChart />
          </Figure>

          <RealWorld title="Where this check actually gets used">
            <p>
              A practitioner choosing between several candidate feature maps
              for a new problem can compute this score for each candidate
              before training any of them, and rule out the ones with low
              alignment cheaply. It is a filter on the front of the pipeline,
              not a substitute for measuring test accuracy once a candidate
              has actually been trained.
            </p>
          </RealWorld>
        </Rail>
        </Split>

        <Row>
        <Takeaway>
          Kernel-target alignment is computed from the training labels
          alone, which makes it cheap and makes it a proxy rather than a
          guarantee. A kernel expressive enough to fit noise in those labels
          can score well here and still generalize badly to data it has not
          seen; a low score, on the other hand, is a real warning worth
          heeding before training starts.
        </Takeaway>

        <Trap
          claim="High kernel-target alignment on the training set means the trained model will generalize well."
          truth="Alignment measures agreement with the labels the kernel is being scored against, which is exactly the set a sufficiently expressive kernel can fit regardless of whether it has learned anything transferable. It is worth computing before training, as a filter; it is not a substitute for measuring accuracy on held-out data after training."
        />
        </Row>

        <SelfCheck
          question="Two candidate quantum feature maps score 0.85 and 0.30 on kernel-target alignment for the same training set. What can be said, and what cannot, before either is actually trained?"
          answer="The 0.30 map is a poor match to this training set's structure and is unlikely to be worth training at all; ruling it out before spending any optimization budget is exactly what the score is for. Nothing here says the 0.85 map will generalize to new data: that has to be checked separately, by training it and measuring accuracy on data withheld from this alignment computation."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-verdict') && (
      <Part
        id="part-verdict"
        index={5}
        eyebrow="The chapter on one page"
        title="Every claim, and what it rests on"
        lede="A recap of the chapter in one table. Each row is something the chapter said about quantum machine learning, next to the bound, figure or citation that supports it."
      >
        <Split lean>
        <Figure
          id="claims"
          label="The chapter's claims, and their support"
          wide
          caption="One row per claim, in the order the chapter made them. The right-hand column names what each claim rests on: an exact bound, a figure computed on the project's statevector engine, or a cited construction. None of the rows claims an advantage over classical machine learning on a practical task."
        >
          <VariationalRecap rows={RECAP} />
        </Figure>

        <Rail>
          <RealWorld title="Three checks on any claimed advantage">
            <p>
              First, dequantization: for several proposed quantum learning
              algorithms, classical algorithms with the same kind of data
              access were later found that run almost as fast (see{' '}
              <LessonLink id="dequantization" />). Second, the power of data:
              Huang and colleagues (2021) showed that a classical learner
              given training data can match many quantum models, and gave a
              test for when it cannot. Third, benchmarking: a comparison is
              only fair against a well-tuned classical model on the same
              data, and careful studies that do this find the classical model
              usually wins on today&apos;s problems.
            </p>
          </RealWorld>

          <Takeaway>
            A QML pipeline runs the variational loop with an encoding step in
            front of it. The number of uploads bounds how rich a function of the
            input the model can represent, and the same depth narrows the
            trainable gradient. A quantum kernel is an inner product between
            encoded states, and it is not automatically better than a classical
            one. Kernel-target alignment is a cheap check, not a guarantee.
          </Takeaway>

          <SelfCheck
            question="One sentence: what does this chapter add that the VQA chapter does not already say?"
            answer="That the extra step in front of the VQA loop, encoding, has its own measurable trade between expressive power and trainability, exactly parallel to the ansatz's own trade that chapter already found, and that the field's kernel methods carry a second, separate limit: a provable quantum advantage exists but needs a dataset built for it, not an arbitrary quantum feature map on arbitrary data."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>QML is not a settled subject with two remaining details. Every open question below is a question this chapter&apos;s own figures ran into directly, which is why it belongs here rather than as a closing paragraph. Next in the elective, <LessonLink id="quantum_kernels_and_qsvm" /> builds the quantum support vector machine on the kernel of part 02.</>}
        settled={[
          'Place encoding, the trainable circuit, and the readout into the VQA chapter\'s own loop, as the one genuinely new piece.',
          'State and check, exactly rather than approximately, the frequency bound that re-uploading depth sets on a model\'s output.',
          'Build an actual quantum kernel and compare it honestly against a classical one on ordinary data, rather than asserting an advantage that needs a special dataset to appear.',
          'Show that a QML encoding\'s expressive power and its trainable gradient pull against each other, on the same axis the expressive-power claim is made on.',
          'Use kernel-target alignment correctly: as a cheap pre-training filter, not a generalization guarantee.',
        ]}
        deferred={[
          {
            k: 'Quantum generative models',
            v: 'Circuits trained to sample from a target distribution rather than to classify or regress, an active and separate line of QML research this chapter does not measure.',
          },
          {
            k: 'The provable-advantage construction itself',
            v: 'The discrete-log dataset and the margin argument behind it live in the Provable QML research studio, cited here rather than re-derived.',
          },
          {
            k: 'Noise-aware QML training',
            v: 'How shot noise and hardware error specifically distort a QML loss landscape, beyond the shot-noise results the VQE chapter already measured for a simpler cost function.',
          },
          {
            k: 'Trainable circuits in depth',
            v: <><LessonLink id="quantum_neural_networks" /> covers training by the parameter-shift rule, quantum convolutional and recurrent networks, and barren plateaus beyond the measurement in part 03.</>,
          },
          {
            k: 'Further reading',
            v: 'M. Schuld and F. Petruccione, Machine Learning with Quantum Computers (Springer, 2021), the chapters on data encoding, kernel methods and variational circuits. J. Biamonte et al., Quantum machine learning, Nature 549, 195 (2017). M. Schuld, R. Sweke and J. J. Meyer, Effect of data encoding on the expressive power of variational quantum machine learning models, Phys. Rev. A 103, 032430 (2021). H.-Y. Huang et al., Power of data in quantum machine learning, Nature Communications 12, 2631 (2021). M. Cerezo et al., Challenges and opportunities in quantum machine learning, Nature Computational Science 2, 567 (2022). C. M. Bishop, Pattern Recognition and Machine Learning, the chapter on kernel methods, for the classical side.',
          },
          {
            k: 'Whether any practical task needs QML at all',
            v: 'This chapter\'s own open question: no result here or in the wider field yet shows a QML model doing something a strong classical model cannot already do on a problem anyone actually has.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

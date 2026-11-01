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
import MlLoss from './figures/MlLoss.jsx'
import MlDescent from './figures/MlDescent.jsx'
import MlOverfit from './figures/MlOverfit.jsx'
import MlLogistic from './figures/MlLogistic.jsx'
import MlConfusion from './figures/MlConfusion.jsx'
import MlKmeans from './figures/MlKmeans.jsx'
import MlSvm from './figures/MlSvm.jsx'
import MlKernel from './figures/MlKernel.jsx'
import './chapters.css'

/**
 * Statistical Learning Basics, the first lesson of the Classical and
 * Quantum-Assisted Machine Learning elective (AICTE syllabus lines:
 * "Statistical approaches: regression, classification"; "Supervised and
 * unsupervised learning; SVMs").
 *
 * Follows Bishop, Pattern Recognition and Machine Learning (polynomial curve
 * fitting, linear models for regression and classification, kernel methods,
 * sparse kernel machines, k-means), and Hastie, Tibshirani and Friedman, The
 * Elements of Statistical Learning (shrinkage, cross-validation, support
 * vector machines).
 *
 * Nine parts on four pages:
 *
 *  - 01 a model, a loss, training and test data.
 *  - 02 least squares in closed form and by gradient descent.
 *  - 03 overfitting, validation error and ridge regularisation.
 *  - 04 logistic regression and cross-entropy.
 *  - 05 judging a classifier: confusion matrix, precision, recall,
 *       cross-validation.
 *  - 06 k-means, learning without labels.
 *  - 07 support vector machines: margin, support vectors, hinge loss.
 *  - 08 the kernel trick, and the bridge to quantum kernels.
 *  - 09 the chapter on one page.
 *
 * Every number comes from lib/ml/statLearning.js; the chapter test pins the
 * worked examples against it.
 */

const FIGURES = ['loss', 'descent', 'overfit', 'logistic', 'confusion', 'kmeans', 'svm', 'kernel']

const RECORD = [
  { k: 'Assumes', v: <>Means and variances from <LessonLink id="probability_for_quantum" />, the Gaussian from <LessonLink id="statistics_and_noise" />, and lists and loops from <LessonLink id="python_and_algorithms" />.</> },
  { k: 'Figures', v: '8, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Eight worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'Learning means choosing the parameters of a model to make a loss small on training data, then checking it on data it never saw.', rests: 'The line ŷ = 1 + x has mean squared error 0.250 on four points (Fig. 1).' },
  { claim: 'Least squares has a closed form; gradient descent reaches the same answer step by step, if the step size is small enough.', rests: 'a = b = 0.9 and error 0.175. Step 0.1 gets there in 29 steps; step 0.25 is past 2/8.405 = 0.238 and diverges (Fig. 2).' },
  { claim: 'More parameters always lower the training error, but past a point raise the error on new data. Ridge regularisation pulls it back.', rests: 'Degree 9 on 10 points: training 0.000, validation 2.238. With λ = 0.01: 0.047 and 0.053 (Fig. 3).' },
  { claim: 'Logistic regression turns a score into a probability with σ(z) and is trained on cross-entropy; its boundary is a straight line.', rests: 'From ln 2 = 0.693 to 0.103 in 300 epochs, 96.3% of training points right (Fig. 4).' },
  { claim: 'Accuracy alone hides which mistakes are made. Precision and recall separate them, and the threshold trades one for the other.', rests: 'On the moons test set: 0.837 and 0.900 at threshold 0.5; 1.000 and 0.625 at 0.9 (Fig. 5).' },
  { claim: 'k-means finds k clusters with no labels by alternating nearest-centre assignment and averaging.', rests: '1, 2, 3, 8, 9, 10 settle at centres 2 and 9; the blobs settle in 5 assignments (Fig. 6).' },
  { claim: 'A support vector machine picks the boundary with the widest margin; only the support vectors fix it.', rests: 'C = 0.1, 1, 10: 22, 12, 10 support vectors and margins 2.005, 1.300, 0.701 (Fig. 7).' },
  { claim: 'A kernel is an inner product of features, computed without building the features. It lets a linear method draw curved boundaries.', rests: '(x · z)² = 25 = φ(x) · φ(z). On the circles: linear 51.2%, RBF 100.0% (Fig. 8).' },
]

export default function StatisticalLearningChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('classical_ml_basics', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="classical_ml_basics"
        title="Statistical Learning Basics"
        lede="Machine learning is fitting a model to data so that it predicts well on data it has not seen. This lesson builds the classical methods from that one idea: fitting a line, the danger of fitting too well, drawing a boundary between two classes, judging the result honestly, finding clusters without labels, and the support vector machine with its kernel trick, which the quantum kernel lessons later reuse."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Fit a line by least squares, in closed form and by gradient descent.</li>
            <li>Recognise overfitting from training and validation errors, and reduce it with ridge regularisation.</li>
            <li>Train a logistic regression and read its decision boundary.</li>
            <li>Judge a classifier with a confusion matrix, precision, recall and cross-validation.</li>
            <li>Run k-means by hand on a small set of points.</li>
            <li>Explain the margin, the support vectors and the hinge loss of an SVM.</li>
            <li>Show that a kernel is an inner product of features.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-learning') && (
      <Part
        id="part-learning"
        index={1}
        eyebrow="Learning from data"
        title="A model, a loss, and data held back"
        lede="To learn is to choose the parameters of a model so that a loss is small. To check what was learned, you need data the model never saw."
      >
        <Split>
        <Prose>
          <p>
            A model is a formula with adjustable numbers, called parameters.
            The simplest is a straight line, ŷ = a + b x. It takes an input x
            and predicts an output ŷ. The intercept a and the slope b are its
            two parameters.
          </p>
          <p>
            A loss is one number that says how bad the predictions are. For
            numbers, the usual choice is the mean squared error (MSE): the
            average of the squared differences between prediction and truth.
          </p>
          <MathText value="\text{MSE} = \frac{1}{n}\sum_{i=1}^{n} (\hat y_i - y_i)^2" display />
          <p>
            Each difference ŷᵢ − yᵢ is called a residual. Squaring makes every
            residual count as positive and punishes large ones most.
            Learning, for this model, means finding the a and b that make the
            MSE as small as possible.
          </p>
          <p>
            The data used to choose the parameters is the training set.
            A small training loss does not show that the model has learned
            anything general: it may only have memorised. So some data is held
            back as a test set and used once, at the end, to measure how well
            the model predicts new points. This is supervised learning: every
            training point comes with its correct answer, its label.
          </p>
        </Prose>

        <Figure
          id="loss"
          label="A line through four points, and its loss"
          caption="The four points are (0, 1), (1, 2), (2, 2) and (3, 4). The accent line is ŷ = a + b x; each dashed segment is a residual. Move a and b and watch the mean squared error. The guess a = 1, b = 1 gives 0.250. No setting goes below 0.175, reached at a = 0.9, b = 0.9."
        >
          <MlLoss />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The loss of a guessed line"
          question="For the points (0, 1), (1, 2), (2, 2) and (3, 4), find the mean squared error of the line ŷ = 1 + x."
          steps={[
            { do: 'Predictions: 1, 2, 3, 4.', why: 'ŷ = 1 + x at x = 0, 1, 2, 3.' },
            { do: 'Residuals: 0, 0, 1, 0.', why: 'ŷ − y for each point.' },
            { do: 'MSE = (0 + 0 + 1 + 0)/4 = 0.25.', why: 'Average of the squares.' },
          ]}
          answer={<p>The guess has MSE 0.250. Part 02 finds the line with the smallest possible MSE, 0.175.</p>}
        />

        <Rail>
          <Takeaway>
            A model has parameters; a loss scores its predictions. Learning
            makes the training loss small. A test set, kept apart, says
            whether that carries over to new data.
          </Takeaway>

          <Trap
            claim="A model with zero training loss has learned the data perfectly."
            truth="It may have memorised it. Only the error on data it never saw measures what it learned. Part 03 builds a model with zero training error that predicts new points badly."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="For the same four points, what is the mean squared error of the flat line ŷ = 2?"
          answer="Residuals 1, 0, 0, −2. MSE = (1 + 0 + 0 + 4)/4 = 1.25, much worse than the slanted guess."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-descent') && (
      <Part
        id="part-descent"
        index={2}
        eyebrow="Fitting a line"
        title="Least squares by formula, and by walking downhill"
        lede="The best line has a closed form. Gradient descent finds the same line by many small steps, and it is the method that scales to every model in this elective."
      >
        <Split>
        <Prose>
          <p>
            For a straight line, setting the derivatives of the MSE to zero
            gives the least-squares solution in closed form. With x̄ and ȳ the
            means of the inputs and outputs:
          </p>
          <MathText value="b = \frac{\sum_i (x_i - \bar x)(y_i - \bar y)}{\sum_i (x_i - \bar x)^2}, \qquad a = \bar y - b\,\bar x" display />
          <p>
            Most models have no such formula. Gradient descent works for all
            of them. The gradient is the list of partial derivatives of the
            loss with respect to each parameter. It points uphill. So take a
            small step the other way, and repeat:
          </p>
          <MathText value="a \leftarrow a - \eta\,\frac{\partial\,\text{MSE}}{\partial a}, \qquad b \leftarrow b - \eta\,\frac{\partial\,\text{MSE}}{\partial b}" display />
          <p>
            The step size η (eta), also called the learning rate, sets how far
            each step goes. This is the same idea as stepping a differential
            equation in the <LessonLink id="differential_equations" /> lesson:
            follow the local slope, one small step at a time.
          </p>
          <p>
            Too small a step wastes time. Too large a step overshoots the
            bottom and can climb out of it. For the four points the loss is a
            bowl whose steepest curvature is 8.405, and any η above
            2/8.405 = 0.238 makes the steps grow without limit.
          </p>
        </Prose>

        <Figure
          id="descent"
          label="Gradient descent on the four points"
          caption="Left: the line after k steps, starting from a = b = 0. Right: the loss against the step number, clipped at 7; the dashed line is the best possible loss, 0.175. With η = 0.1 the loss is within 1% of the best by step 29. η = 0.2 gets there by step 14 but jumps about first. η = 0.25 is past the limit 0.238: the loss grows every step."
        >
          <MlDescent />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The least-squares line by formula"
          question="Find the least-squares line through (0, 1), (1, 2), (2, 2), (3, 4), and its MSE."
          steps={[
            { do: 'x̄ = 1.5, ȳ = 2.25.', why: 'Means of x and y.' },
            { do: 'Σ(x − x̄)(y − ȳ) = 1.875 + 0.125 − 0.125 + 2.625 = 4.5.', why: 'The numerator.' },
            { do: 'Σ(x − x̄)² = 2.25 + 0.25 + 0.25 + 2.25 = 5.', why: 'The denominator.' },
            { do: 'b = 4.5/5 = 0.9 and a = 2.25 − 0.9 × 1.5 = 0.9.', why: 'The closed form.' },
            { do: 'Residuals −0.1, −0.2, 0.7, −0.4: MSE = 0.70/4 = 0.175.', why: 'Square, add, divide by 4.' },
          ]}
          answer={<p>ŷ = 0.9 + 0.9 x with MSE 0.175, lower than the guess ŷ = 1 + x at 0.250.</p>}
        />

        <Rail>
          <Takeaway>
            Least squares minimises the MSE. Gradient descent reaches the same
            minimum by repeating a ← a − η × slope; it converges only if η is
            small enough for the curvature of the loss.
          </Takeaway>

          <Trap
            claim="A bigger learning rate always trains faster."
            truth="Only up to a limit. Here η = 0.2 is faster than 0.1, but η = 0.25 diverges: each step overshoots further than the last."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Start at a = b = 0 with η = 0.1. The gradient there is (−4.5, −9). Where is the line after one step?"
          answer="a = 0 − 0.1 × (−4.5) = 0.45 and b = 0 − 0.1 × (−9) = 0.9. The loss falls from 6.25 to 0.3775."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-overfitting') && (
      <Part
        id="part-overfitting"
        index={3}
        eyebrow="Overfitting"
        title="Fitting the noise instead of the pattern"
        lede="A flexible model can match every training point and still predict new points badly. Validation data shows it, and regularisation reduces it."
      >
        <Split>
        <Prose>
          <p>
            Replace the line by a polynomial of degree d: ŷ = w₀ + w₁x + w₂x²
            + … + w<sub>d</sub>x<sup>d</sup>. It is still fitted by least squares; it just
            has d + 1 parameters instead of two.
          </p>
          <p>
            The data in Fig. 3 are ten points from the curve sin(πx) plus
            random noise, and forty more points from the same source held
            back for validation. A validation set is like a test set, but it
            may be used many times to choose between models.
          </p>
          <p>
            Degree 1 is too stiff: training error 0.390, validation error
            0.291. It underfits. Degree 3 follows the curve: 0.061 and 0.060.
            Degree 9 has ten parameters for ten points, so it passes through
            every one: training error 0.000. It also bends wildly between
            them, and its validation error is 2.238. It has overfitted: it
            learned the noise.
          </p>
          <p>
            Ridge regularisation adds a penalty λ Σ w<sub>k</sub>² to the loss, which
            punishes large coefficients and so wild bends. With λ = 0.01
            the degree 9 fit has training error 0.047 and validation error
            0.053, better than degree 3. The two failure modes have names:
            bias is error from a model too stiff to follow the pattern,
            variance is error from a model so flexible that it follows the
            noise. Regularisation trades a little bias for much less
            variance.
          </p>
        </Prose>

        <Figure
          id="overfit"
          label="Polynomial fits of rising degree"
          caption="Filled points: the ten training points. Hollow points: forty validation points from the same source. Dashed: the true curve sin(πx). Raise the degree from 1 to 9 with λ = 0: the training error falls to 0.000 while the curve swings between the points and the validation error jumps to 2.238. Now choose λ = 0.01: the curve calms and the validation error drops to 0.053."
        >
          <MlOverfit />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Why degree 9 fits ten points exactly"
          question="Ten training points have different x values. Why can a degree 9 polynomial reach zero training error, and why does that not help?"
          steps={[
            { do: 'Degree 9 has 10 coefficients, w₀ to w₉.', why: 'One per power, from x⁰ to x⁹.' },
            { do: 'Requiring p(xᵢ) = yᵢ at 10 points gives 10 linear equations in 10 unknowns, with a unique solution.', why: 'Polynomial interpolation.' },
            { do: 'The solution matches the noise in each yᵢ, not just sin(πx).', why: 'It has no way to tell the two apart.' },
          ]}
          answer={<p>Zero training error is guaranteed by counting, so it says nothing about learning. The validation error, 2.238, is what reveals the problem.</p>}
        />

        <Rail>
          <Takeaway>
            Training error always falls as a model gets more flexible. Choose
            the model by validation error. Ridge, λ Σ w<sub>k</sub>², shrinks
            coefficients and cuts variance.
          </Takeaway>

          <Trap
            claim="Pick the degree with the lowest training error."
            truth="That is always the highest degree, here degree 9 with 0.000. Its validation error, 2.238, is the worst of all."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Can adding one more degree to a least-squares polynomial ever raise its training error?"
          answer="No. The higher degree can set its new coefficient to zero and reproduce the old fit, so its best fit is at least as good on the training data. Only validation error can go up."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-logistic') && (
      <Part
        id="part-logistic"
        index={4}
        eyebrow="Classification"
        title="Logistic regression: a probability for each class"
        lede="When the answer is a class instead of a number, the model predicts a probability, and the loss rewards confident correct answers."
      >
        <Split>
        <Prose>
          <p>
            Classification predicts a label, here 0 or 1, from an input point
            x = (x₁, x₂). Logistic regression first computes a score, a
            weighted sum z = w₁x₁ + w₂x₂ + b, then squashes it into a
            probability with the sigmoid function:
          </p>
          <MathText value="p(y = 1 \mid x) = \sigma(z) = \frac{1}{1 + e^{-z}}" display />
          <p>
            σ(0) = 0.5, a large positive z gives nearly 1 and a large negative
            z nearly 0. The model predicts class 1 when p ≥ 0.5, which is when
            z ≥ 0. The set of points where z = 0 is the decision boundary, and
            for this model it is a straight line.
          </p>
          <p>
            The loss for one point is the cross-entropy, −ln p if the label
            is 1 and −ln(1 − p) if it is 0. A confident right answer costs
            almost nothing; a confident wrong answer costs a lot. Training
            minimises the average cross-entropy by gradient descent, as in
            part 02.
          </p>
          <p>
            In Fig. 4 the weights start at zero, so every point gets p = 0.5
            and the loss is ln 2 = 0.693. After one pass over the data, called
            an epoch, it is 0.511; after 300 epochs, 0.103, with 96.3% of
            the training points and 97.5% of fresh test points on the right
            side.
          </p>
        </Prose>

        <Figure
          id="logistic"
          label="Logistic regression on two blobs"
          caption="Eighty training points: accent circles are class 1, grey squares class 0. The shading is the predicted class and the line is the boundary, where the probability is one half. Step from 1 to 300 epochs: the boundary barely moves but the weights grow, the probabilities become more confident, and the loss falls from 0.511 to 0.103."
        >
          <MlLogistic />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The loss of one prediction"
          question="A point has score z = 2. Find the predicted probability of class 1, and the cross-entropy if its label is 1 and if it is 0."
          steps={[
            { do: 'p = 1/(1 + e⁻²) = 0.881.', why: 'The sigmoid.' },
            { do: 'Label 1: −ln 0.881 = 0.127.', why: 'A confident right answer is cheap.' },
            { do: 'Label 0: −ln(1 − 0.881) = −ln 0.119 = 2.127.', why: 'A confident wrong answer is expensive.' },
          ]}
          answer={<p>p = 0.881. The loss is 0.127 if the point is class 1, but 2.127, about seventeen times more, if it is class 0.</p>}
        />

        <Rail>
          <Takeaway>
            Logistic regression: p = σ(w · x + b), trained on cross-entropy.
            The boundary is where w · x + b = 0, a straight line.
          </Takeaway>

          <Trap
            claim="The sigmoid output is the true probability that the point is class 1."
            truth="It is the model's estimate. A model can be confident and wrong, and probabilities from a model trained too long tend to be overconfident."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A point sits exactly on the decision boundary. What probability does the model give it?"
          answer="On the boundary z = 0, so p = σ(0) = 0.5, and the cross-entropy is ln 2 = 0.693 whatever the label."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-evaluation') && (
      <Part
        id="part-evaluation"
        index={5}
        eyebrow="Judging a classifier"
        title="Which mistakes, and how sure you can be"
        lede="Accuracy counts mistakes but not their kind. A confusion matrix separates them, and cross-validation makes the most of little data."
      >
        <Split>
        <Prose>
          <p>
            Call class 1 the positive class. Each test point lands in one of
            four cells. A true positive (TP) is class 1 called 1; a false
            negative (FN) is class 1 called 0; a false positive (FP) is
            class 0 called 1; a true negative (TN) is class 0 called 0. This
            table is the confusion matrix.
          </p>
          <p>
            Accuracy is (TP + TN) divided by all points. Precision,
            TP/(TP + FP), is the share of points called 1 that really are.
            Recall, TP/(TP + FN), is the share of real 1s that were found.
          </p>
          <p>
            In Fig. 5 a logistic regression trained on the moons is scored on
            80 fresh points. At threshold 0.5: TP 36, FN 4, FP 7, TN 33, so
            accuracy 0.863, precision 0.837, recall 0.900. Raise the
            threshold to 0.9 and the model calls 1 only when very sure:
            precision rises to 1.000 and recall falls to 0.625.
          </p>
          <p>
            With little data, one train and validation split wastes points.
            k-fold cross-validation splits the training data into k parts,
            fits on k − 1 of them and scores on the one left out, k times,
            and averages. On the ten regression points of part 03, 5-fold
            cross-validation gives errors 0.699 for degree 1, 0.239 for
            degree 3 and 0.230 for degree 5. It rules out degree 1 clearly
            but cannot separate 3 from 5: with ten points, its own estimate
            is noisy too.
          </p>
        </Prose>

        <Figure
          id="confusion"
          label="A confusion matrix and its threshold"
          caption="Eighty test points of the moons, scored by a logistic regression trained on other points. Ringed points are misclassified. Move the threshold: at 0.5, precision 0.837 and recall 0.900; at 0.9 every point called 1 is right (precision 1.000) but 15 real 1s are missed (recall 0.625)."
        >
          <MlConfusion />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Reading a qubit, scored"
          question="A readout classifier is tested on 100 shots, 50 prepared in |1⟩ (positive) and 50 in |0⟩. It gives TP 40, FN 10, FP 5, TN 45. Find accuracy, precision and recall."
          steps={[
            { do: 'Accuracy = (40 + 45)/100 = 0.85.', why: 'Right calls over all calls.' },
            { do: 'Precision = 40/(40 + 5) = 0.889.', why: 'Of 45 shots called |1⟩, 40 were.' },
            { do: 'Recall = 40/(40 + 10) = 0.8.', why: 'Of 50 real |1⟩ shots, 40 were found.' },
          ]}
          answer={<p>0.85, 0.889 and 0.8. The classifier misses a fifth of the |1⟩ shots, which accuracy alone does not show.</p>}
        />

        <Rail>
          <Takeaway>
            Precision = TP/(TP + FP), recall = TP/(TP + FN). The threshold
            trades one for the other. k-fold cross-validation reuses scarce
            data, and its estimate is noisy too.
          </Takeaway>

          <RealWorld title="Readout is classification">
            Reading a superconducting qubit means classifying one point in the
            IQ plane as 0 or 1. The <LessonLink id="running_on_hardware" />{' '}
            lesson&apos;s readout errors are exactly the FP and FN rates of
            that classifier.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="A test set has 990 negatives and 10 positives. A model calls everything 0. What are its accuracy and recall?"
          answer="Accuracy 990/1000 = 0.99, but recall 0/10 = 0. High accuracy on unbalanced data can hide a useless model."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-kmeans') && (
      <Part
        id="part-kmeans"
        index={6}
        eyebrow="Unsupervised learning"
        title="k-means: finding groups with no labels"
        lede="Unsupervised learning looks for structure in data that comes with no answers. k-means is the simplest example."
      >
        <Split>
        <Prose>
          <p>
            In unsupervised learning the data has no labels. The task is to
            find structure, such as groups of nearby points, called clusters.
          </p>
          <p>
            k-means splits the points into a chosen number k of clusters.
            Start with k centres. Then repeat two steps until nothing
            changes. First, assign each point to its nearest centre. Second,
            move each centre to the mean of the points assigned to it.
          </p>
          <p>
            Each repetition can only lower the inertia: the sum of squared
            distances from each point to its centre. So the algorithm always
            stops, but at a local minimum that depends on the starting
            centres. In practice it is run from several starts and the lowest
            inertia kept.
          </p>
          <p>
            In Fig. 6 the blob points are drawn by the cluster k-means gives
            them, not by their true class. It settles after 5 assignments,
            and its clusters agree with the hidden labels for 93.8% of the
            points. On the moons, whose classes are curved and interleaved,
            the agreement is 85.0%: k-means assumes round clusters.
          </p>
        </Prose>

        <Figure
          id="kmeans"
          label="k-means on the blobs, one iteration at a time"
          caption="Points are coloured and shaped by their current cluster; the crosses are the two centres. Step from iteration 1, where the centres start at two random data points, to iteration 5. Each step reassigns points and moves the centres to the means. They settle near (−0.95, −0.95) and (1.01, 0.83), close to the true blob centres (−1, −1) and (1, 1)."
        >
          <MlKmeans />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="k-means by hand"
          question="Cluster the numbers 1, 2, 3, 8, 9, 10 into k = 2 groups, starting from centres 1 and 2."
          steps={[
            { do: 'Assign: 1 goes to centre 1; 2, 3, 8, 9, 10 go to centre 2.', why: 'Nearest centre.' },
            { do: 'Update: centres 1 and (2 + 3 + 8 + 9 + 10)/5 = 6.4.', why: 'Mean of each group.' },
            { do: 'Assign: 1, 2, 3 to centre 1 (3 is 2 from 1 and 3.4 from 6.4); 8, 9, 10 to 6.4.', why: 'Nearest centre again.' },
            { do: 'Update: centres 2 and 9. Assign again: nothing changes.', why: 'Stopped.' },
            { do: 'Inertia = 1 + 0 + 1 + 1 + 0 + 1 = 4.', why: 'Squared distances to the centres.' },
          ]}
          answer={<p>Clusters {'{1, 2, 3}'} and {'{8, 9, 10}'}, centres 2 and 9, inertia 4, after three assignments.</p>}
        />

        <Rail>
          <Takeaway>
            k-means: assign each point to the nearest centre, move each centre
            to its points&apos; mean, repeat. It needs k chosen in advance and
            finds round clusters.
          </Takeaway>

          <Trap
            claim="k-means finds the right number of groups."
            truth="You choose k. It returns k clusters whatever the data, and its inertia always falls as k grows, so the inertia alone cannot choose k."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="In the worked example, start instead from centres 9 and 10. Where does k-means stop?"
          answer="Assign: 1, 2, 3, 8, 9 to 9 and 10 to 10. Update: 4.6 and 10. Assign: 1, 2, 3 to 4.6; 8, 9, 10 to 10 (8 is 3.4 from 4.6 and 2 from 10). Update: 2 and 9. The same answer, from a different start."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-svm') && (
      <Part
        id="part-svm"
        index={7}
        eyebrow="Support vector machines"
        title="The boundary with the widest margin"
        lede="Many lines separate two clusters. A support vector machine chooses the one that stays furthest from both."
      >
        <Split>
        <Prose>
          <p>
            A support vector machine (SVM) is a classifier with a straight
            boundary w · x + b = 0, like logistic regression, but chosen by a
            different rule. Among all lines that separate the classes, it
            picks the one with the widest margin: the widest empty strip
            around the boundary.
          </p>
          <p>
            Scale w and b so that the closest points of each class sit on
            the lines w · x + b = +1 and −1. The strip between them is
            2/|w| wide, so a wide margin means a small |w|. The closest points
            are the support vectors. Only they fix the boundary: move any
            other point, without crossing the margin, and nothing changes.
          </p>
          <p>
            Real classes overlap, so some points must fall inside the margin.
            The hinge loss charges each one: for a label y = ±1 and a score
            s = w · x + b, the loss is max(0, 1 − y s). A point safely on its
            side costs 0. The penalty C sets the balance between a wide margin
            and few violations.
          </p>
          <p>
            In Fig. 7, C = 0.1 tolerates violations: a margin 2.005 wide with
            22 support vectors. C = 10 punishes them: a margin 0.701 wide with
            10 support vectors. All three give 97.5% on the test points.
          </p>
        </Prose>

        <Figure
          id="svm"
          label="A linear SVM and its margin"
          caption="The solid line is the boundary w · x + b = 0; the dashed lines are w · x + b = ±1, the edges of the margin. Ringed points are support vectors. Choose C = 0.1, 1 and 10: the margin narrows from 2.005 to 1.300 to 0.701 and the support vectors fall from 22 to 12 to 10."
        >
          <MlSvm />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The widest margin between two points"
          question="Class 1 is the single point (1, 1) and class 0 the single point (−1, −1). Find the maximum-margin boundary and the margin width, then the hinge loss of a class 1 point with score 0.4."
          steps={[
            { do: 'By symmetry the boundary is the perpendicular bisector, x₁ + x₂ = 0.', why: 'It is equally far from both points.' },
            { do: 'w = (0.5, 0.5), b = 0 puts (1, 1) at w · x + b = 1 and (−1, −1) at −1.', why: 'The scaling convention.' },
            { do: 'Width 2/|w| = 2/0.707 = 2.828, the distance between the points.', why: '|w| = √(0.25 + 0.25).' },
            { do: 'Hinge loss max(0, 1 − 1 × 0.4) = 0.6.', why: 'Inside the margin, on the right side.' },
          ]}
          answer={<p>Boundary x₁ + x₂ = 0, margin 2.828, both points support vectors. A class 1 point at score 0.4 costs 0.6; at score 1.5 it would cost 0.</p>}
        />

        <Rail>
          <Takeaway>
            An SVM maximises the margin 2/|w|. Only the support vectors fix
            the boundary. Hinge loss max(0, 1 − y s); C trades margin for
            violations.
          </Takeaway>

          <Trap
            claim="Every training point shapes the SVM's boundary."
            truth="Only the support vectors do. Deleting a point outside the margin leaves the boundary exactly where it was."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A class 0 point (label −1) has score s = −0.3. What is its hinge loss, and which side of the boundary is it on?"
          answer="max(0, 1 − (−1)(−0.3)) = max(0, 0.7) = 0.7. Its score is negative, so it is on the right side, but inside the margin."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-kernels') && (
      <Part
        id="part-kernels"
        index={8}
        eyebrow="The kernel trick"
        title="Curved boundaries from inner products"
        lede="An SVM needs only inner products between points. Replace them with a kernel and a straight-line method draws curves."
      >
        <Split>
        <Prose>
          <p>
            Some classes no straight line can separate. In Fig. 8 one class
            sits on a circle and the other inside it. A linear SVM scores
            51.2% on fresh points, no better than guessing.
          </p>
          <p>
            One fix is to map each point to new features, for example
            φ(x) = (x₁², √2 x₁x₂, x₂²). In these features the circle becomes a
            flat plane, and a straight boundary in feature space is a curve
            back in the original plane.
          </p>
          <p>
            The SVM&apos;s training and prediction use the data only through
            inner products x · z. So it never needs φ(x) itself, only
            φ(x) · φ(z). A kernel is a function k(x, z) that equals such an
            inner product. For the map above, φ(x) · φ(z) = (x · z)², which
            costs one dot product and one square.
          </p>
          <MathText value="k(x, z) = \varphi(x)\cdot\varphi(z), \qquad k_{\text{RBF}}(x, z) = e^{-\gamma |x - z|^2}" display />
          <p>
            The radial basis function (RBF) kernel corresponds to infinitely
            many features, yet costs one exponential. With γ = 2 it draws a
            closed boundary round the inner class and scores 100.0% on the
            test points, with 25 support vectors.
          </p>
          <p>
            A quantum kernel follows the same recipe: a circuit maps x to a
            quantum state, and the kernel is the overlap of two such states,
            measured on a quantum computer. That is the subject of the{' '}
            <LessonLink id="quantum_kernels_and_qsvm" /> lesson.
          </p>
        </Prose>

        <Figure
          id="kernel"
          label="A linear kernel against an RBF kernel"
          caption="One class on a circle of radius 1 (grey squares), the other inside at radius 0.5 (accent circles). Hollow points are the test set; ringed points are support vectors. The linear kernel finds no useful line: 51.2% on test points, with 76 of 80 points as support vectors. The RBF kernel draws a closed curve: 100.0% with 25."
        >
          <MlKernel />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A kernel is an inner product of features"
          question="For x = (1, 2) and z = (3, 1), compute (x · z)² directly, then φ(x) · φ(z) with φ(x) = (x₁², √2 x₁x₂, x₂²)."
          steps={[
            { do: 'x · z = 1 × 3 + 2 × 1 = 5, so (x · z)² = 25.', why: 'The kernel, directly.' },
            { do: 'φ(x) = (1, 2√2, 4) and φ(z) = (9, 3√2, 1).', why: 'Build the features.' },
            { do: 'φ(x) · φ(z) = 9 + 12 + 4 = 25.', why: '2√2 × 3√2 = 12.' },
          ]}
          answer={<p>Both give 25. The kernel gets the feature-space inner product without ever building the features.</p>}
        />

        <Rail>
          <Takeaway>
            A kernel k(x, z) = φ(x) · φ(z) lets a linear method work in a
            feature space without building it. RBF: e to the −γ|x − z|².
            Quantum kernels replace φ by a circuit.
          </Takeaway>

          <Trap
            claim="A more powerful kernel is always better."
            truth="A kernel flexible enough to fit anything overfits like degree 9 did in part 03. γ and C are chosen by validation, and the same holds for quantum kernels."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="For x = (1, 0) and z = (2, 3), what is the quadratic kernel (x · z)²?"
          answer="x · z = 2, so the kernel is 4. Check: φ(x) = (1, 0, 0) and φ(z) = (4, 6√2, 9), whose inner product is also 4."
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
        lede="Eight claims, each next to the number or the figure that supports it."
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
            Fit on training data, choose on validation data, report on test
            data. Every method here is a model, a loss and a way to minimise
            it.
          </Takeaway>

          <SelfCheck
            question="Which of the chapter's methods use no labels at all?"
            answer="Only k-means. Linear and logistic regression and the SVM are supervised: every training point comes with its answer."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below fits polynomials of any degree with and without ridge, and trains logistic regression, two SVMs and k-means on four datasets, scored on fresh test points. Next in the course is <LessonLink id="neural_networks" />, which stacks many logistic units into layers and trains them with the same gradient descent.</>}
        settled={[
          'Fit a line by least squares and by gradient descent.',
          'Spot overfitting with validation error, and reduce it with ridge.',
          'Train a logistic regression and read its boundary.',
          'Judge a classifier with precision, recall and cross-validation.',
          'Run k-means by hand.',
          'Explain the margin, support vectors and hinge loss of an SVM.',
          'Show that a kernel is an inner product of features.',
        ]}
        deferred={[
          {
            k: 'Quantum kernels',
            v: <>The kernel trick with a circuit as the feature map is in the <LessonLink id="quantum_kernels_and_qsvm" /> lesson, and the course project <Link to="/projects/quantum-kernel-svm" className="lesson-link">trains a quantum kernel SVM</Link> against a classical one.</>,
          },
          {
            k: 'Probabilistic models',
            v: 'Bayesian regression, Gaussian mixtures and the expectation maximisation algorithm, which generalises k-means to soft assignments, are in Bishop.',
          },
          {
            k: 'Further reading',
            v: 'C. M. Bishop, Pattern Recognition and Machine Learning, Sections 1.1 (polynomial curve fitting), 3.1 (linear basis function models), 4.3 (probabilistic discriminative models), 6.1 and 6.2 (kernels), 7.1 (maximum margin classifiers) and 9.1 (k-means). T. Hastie, R. Tibshirani and J. Friedman, The Elements of Statistical Learning, the sections on shrinkage methods, cross-validation and support vector machines. J. Platt, Sequential Minimal Optimization (1998), the algorithm the lab uses to train its SVMs.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

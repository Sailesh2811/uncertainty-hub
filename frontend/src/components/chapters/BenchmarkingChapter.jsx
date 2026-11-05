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
import BenchSpam from './figures/BenchSpam.jsx'
import BenchTwirl from './figures/BenchTwirl.jsx'
import BenchRb from './figures/BenchRb.jsx'
import BenchInterleaved from './figures/BenchInterleaved.jsx'
import BenchXeb from './figures/BenchXeb.jsx'
import BenchLayer from './figures/BenchLayer.jsx'
import BenchQv from './figures/BenchQv.jsx'
import './chapters.css'

// Subscripted symbols, written once. Worked steps, traps, self checks and the
// recap table render strings as they are, so a bare F_XEB would show its
// underscore; these keep the notation identical on every surface.
const FXEB = <>F<sub>XEB</sub></>
const FAVG = <>F<sub>avg</sub></>
const FE = <>F<sub>e</sub></>
const PINT = <>p<sub>int</sub></>
const RG = <>r<sub>G</sub></>
const PIDEAL = <>p<sub>ideal</sub></>

/**
 * RB, XEB and Quantum Volume, the last chapter of the Compiling and Running
 * on Real Hardware course.
 *
 * The course so far took a circuit to a chip: native gates, routing, shots
 * and readout, pulses. This chapter asks how good the chip is, and answers
 * with the three benchmarks hardware teams quote.
 *
 * Eight parts on four pages:
 *
 *  - 01 SPAM: one gate's error hides under preparation and readout errors.
 *  - 02 twirling: averaging over Cliffords makes any error depolarising.
 *  - 03 RB: the decay A p^m + B and r = (d − 1)(1 − p)/d.
 *  - 04 interleaved RB: one named gate's error, and its guaranteed range.
 *  - 05 XEB: F_XEB = 2^n ⟨p_ideal(x)⟩ − 1 on random circuits.
 *  - 06 from gate errors to circuit fidelity; layer fidelity and EPLG.
 *  - 07 quantum volume: square circuits, heavy outputs, the 2/3 test.
 *  - 08 the chapter on one page.
 *
 * Every number comes from lib/quantum/benchmarking.js, which builds on the
 * Clifford group and RB fit of lib/research/pulseControl.js and the random
 * circuits of lib/research/rcsXeb.js; the chapter test pins the worked
 * examples against it.
 */

const FIGURES = ['spam', 'twirl', 'rb', 'interleaved', 'xeb', 'layer', 'qv']

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="gate_decomposition" />, <LessonLink id="running_on_hardware" /> and <LessonLink id="pulse_level_control" />: native gates, shots and readout error, and where gate errors come from.</> },
  { k: 'Figures', v: '7, each computed from a simulated experiment or a closed form' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'A single gate read directly mixes its error with preparation and readout (SPAM) errors, which are often ten times larger.', rests: 'One X gate with r = 0.001 and ε = 0.02 shows an error of 0.040 (Fig. 1).' },
  { claim: 'Averaging any error over random Cliffords gives a depolarising channel with the same average gate fidelity.', rests: 'An over-rotation by 0.1 rad twirls to p = 0.99667, r = (1 − cos θ)/3 = 0.00167 (Fig. 2).' },
  { claim: 'RB fits survival to A pᵐ + B and reports r = (d − 1)(1 − p)/d. SPAM changes A and B, not p.', rests: 'The simulated fit gives r = 0.00201 for a true 0.002 with SPAM 0.03 (Fig. 3).' },
  { claim: <>Interleaved RB estimates one gate: {RG} ≈ (d − 1)(1 − {PINT}/p)/d, inside a guaranteed but wide range.</>, rests: <>p = 0.996 and {PINT} = 0.994 give 0.0010, guaranteed between 0 and 0.0040.</> },
  { claim: <>XEB scores samples from a random circuit by their ideal probabilities: {FXEB} = 2ⁿ ⟨{PIDEAL}(x)⟩ − 1, an estimate of the circuit fidelity.</>, rests: <>Six qubits, depth 8, 400 runs in the lab: {FXEB} = 0.81 ± 0.03, against the predicted 0.775 and the true 0.791.</> },
  { claim: 'Circuit fidelity is close to the product of (1 − e) over every gate; layer fidelity measures that product for real simultaneous layers.', rests: 'A 100-qubit chain at 0.5% per two-qubit gate has LF = 0.609 and EPLG = 0.005 (Fig. 6).' },
  { claim: 'Quantum volume is 2ⁿ for the largest square circuit whose heavy-output probability beats 2/3 with two-sigma confidence.', rests: 'At 1% CNOT error, width 5 passes (0.672) and width 6 fails (0.611): QV = 32 in this model (Fig. 7).' },
]

export default function BenchmarkingChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('benchmarking', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="benchmarking"
        title="RB, XEB and Quantum Volume"
        lede="A data sheet says a two-qubit gate is 99.5% good and a chip has quantum volume 64. This chapter shows how each of those numbers is measured, what it assumes, and what it does not tell you."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Say why a gate's error cannot be read from one run of the gate.</li>
            <li>Explain twirling and why it makes any error look depolarising.</li>
            <li>Fit a randomised benchmarking decay and turn p into an error per gate.</li>
            <li>Estimate one gate's error with interleaved RB, and give its guaranteed range.</li>
            <li>Compute {FXEB} from samples and compare it with the product of gate fidelities.</li>
            <li>Run the quantum volume test and say what it rewards.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-spam') && (
      <Part
        id="part-spam"
        index={1}
        eyebrow="Preparation and readout"
        title="A small gate error hides under larger SPAM errors"
        lede="To test one gate you must prepare a state before it and measure after it. Both steps have errors of their own, and they are usually larger than the gate's."
      >
        <Split>
        <Prose>
          <p>
            The simplest test of an X gate is: prepare |0⟩, apply X, measure,
            and count how often the answer is not 1. The count mixes three
            errors. The preparation can leave the qubit in |1⟩ instead of |0⟩.
            The gate can fail. The measurement can report the wrong bit, as the{' '}
            <LessonLink id="running_on_hardware" /> lesson showed. Together the
            first and last are called SPAM errors: state preparation and
            measurement.
          </p>
          <p>
            Take a model with numbers. The preparation is flipped with
            probability ε, the readout is flipped with probability ε, and the
            gate has a depolarising error r. The error read from one run is
          </p>
          <MathText value="P(\text{wrong}) \;=\; \tfrac12 - \tfrac12\,(1 - 2\varepsilon)^2\,(1 - 2r) \;\approx\; 2\varepsilon + r" display />
          <p>
            Good superconducting gates have r near 0.001, while readout errors
            of 1% to 3% are common. The gate is then a small fraction of what
            the test counts, and nothing in one run separates the two.
          </p>
          <p>
            A first idea: apply the gate m times in a row, so its error grows
            with m while SPAM happens only once. That is the right instinct,
            and the next parts build on it. Two things go wrong with the plain
            version. A coherent error, such as an over-rotation by a fixed
            angle, adds up in angle rather than in probability, so the curve
            depends on the starting state and on m in a way that is hard to
            fit. And errors that happen to cancel in one particular sequence
            go unseen. The fix is to measure a decay over many random
            sequences, not a single value.
          </p>
        </Prose>

        <Figure
          id="spam"
          label="One gate read directly, and a decay"
          caption="Set the gate error r and the SPAM error ε. The readout gives the error one X gate shows when read directly: with r = 0.001 and ε = 0.02 it is 0.040, forty times r. The curves show the average survival after m gates, the decay part 03 fits, for ε = 0 (dashed) and for your ε (solid). SPAM lowers the start of the curve but not how fast it falls."
        >
          <BenchSpam />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A good gate behind a mediocre readout"
          question="An X gate has depolarising error r = 0.001. Preparation and readout each flip with probability ε = 0.02. What error does one direct run show?"
          steps={[
            { do: '(1 − 2ε)² = 0.96² = 0.9216.', why: 'Each SPAM step shrinks the signal by 1 − 2ε.' },
            { do: '(1 − 2r) = 0.998, and 0.9216 × 0.998 = 0.9198.', why: 'The gate shrinks it once more.' },
            { do: 'P(wrong) = ½ − 0.9198/2 = 0.0401.', why: 'The formula above.' },
          ]}
          answer={<p>The run shows an error of 0.040. Of that, about 0.039 is SPAM and 0.001 is the gate. Reporting 0.040 as the gate error would be forty times too pessimistic.</p>}
        />

        <Rail>
          <Takeaway>
            SPAM error is the error of preparing the input and reading the
            output. It is paid once per run, it is often larger than a gate
            error, and a single run cannot separate the two.
          </Takeaway>

          <Trap
            claim="Repeating the gate 100 times multiplies its error by 100, so just divide by 100."
            truth="Only a random, incoherent error adds up like that. An over-rotation by 0.01 rad, repeated 100 times, turns the state by 1 rad and fails 23% of the time, while a random error with the same average fidelity fails only 0.17% of the time. Coherent errors add in amplitude, not probability."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="With ε = 0.02 and a perfect gate (r = 0), what error does one direct run show?"
          answer="½ − ½ × 0.96² = ½ − 0.4608 = 0.0392. All of it is SPAM: the test reports almost 4% error for a gate that has none."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-twirl') && (
      <Part
        id="part-twirl"
        index={2}
        eyebrow="Twirling"
        title="Averaging over random Cliffords makes any error depolarising"
        lede="An error has a direction and a size. Randomising the frame it acts in throws the direction away and keeps the size."
      >
        <Split>
        <Prose>
          <p>
            The Clifford group on one qubit is the 24 gates that map the six
            states ±x, ±y, ±z of the Bloch sphere onto each other. They are
            built from H and S, and every one of them can be undone by another
            Clifford.
          </p>
          <p>
            Twirling means: pick a random Clifford C, apply it, let the error
            channel 𝓔 act, then apply C† to undo the frame change. Averaged
            over all 24 choices of C, the result is a new channel:
          </p>
          <MathText value="\mathcal{E}_{\text{tw}}(\rho) \;=\; \frac{1}{24}\sum_{C} C^\dagger\,\mathcal{E}\big(C\rho C^\dagger\big)\,C \;=\; p\,\rho + (1 - p)\,\frac{I}{2}" display />
          <p>
            For any error channel on one qubit, the twirled channel is
            depolarising: with probability p the state is untouched, otherwise
            it is replaced by I/2. The direction of the original error is lost
            because each Clifford points it a different way, and the average of
            all those directions has none.
          </p>
          <p>
            What survives is the size. The average gate fidelity F<sub>avg</sub>,{' '}
            the mean over pure inputs of how well each survives (defined in
            the <LessonLink id="distance_measures" /> lesson), is the same
            before and after twirling. For a depolarising channel it is
            F<sub>avg</sub> = p + (1 − p)/d, so the error per gate is
          </p>
          <MathText value="r \;=\; 1 - F_{\text{avg}} \;=\; \frac{(d-1)(1-p)}{d}, \qquad d = 2^n" display />
          <p>
            For one qubit, d = 2 and r = (1 − p)/2. An over-rotation by θ
            about x twirls to p = (1 + 2 cos θ)/3, so r = (1 − cos θ)/3.
          </p>
        </Prose>

        <Figure
          id="twirl"
          label="An over-rotation and its twirl"
          caption="Set the over-rotation angle θ. Left: the error as a 3 × 3 matrix acting on the Bloch vector (rows and columns x, y, z). It mixes y and z. Right: the same error averaged over the 24 Cliffords, computed entry by entry. Only the diagonal survives, and its three entries are equal: a depolarising channel. The average gate fidelity is printed for both and does not change."
        >
          <BenchTwirl />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Twirling an over-rotation of 0.1 rad"
          question="A gate over-rotates by θ = 0.1 rad about x. Find p of the twirled channel, its average gate fidelity and the error per gate."
          steps={[
            { do: 'The rotation matrix has diagonal 1, cos θ, cos θ, with cos 0.1 = 0.99500.', why: 'An x rotation leaves x alone and turns y and z.' },
            { do: 'p = (1 + 2 × 0.99500)/3 = 0.99667.', why: 'The twirl keeps the average of the diagonal.' },
            { do: <>{FAVG} = (1 + p)/2 = 0.99833, and r = (1 − p)/2 = 0.00167.</>, why: <>{FAVG} = p + (1 − p)/2 for one qubit.</> },
          ]}
          answer={<p>The twirled channel is depolarising with p = 0.99667 and r = 0.00167, the same average fidelity as the over-rotation. Fig. 2 at θ = 0.10 shows these numbers.</p>}
        />

        <Rail>
          <Takeaway>
            Twirling over the Clifford group turns any one-qubit error into a
            depolarising channel with the same average gate fidelity. Then
            r = (d − 1)(1 − p)/d.
          </Takeaway>

          <Trap
            claim="Twirling removes the error."
            truth={<>It changes the error&apos;s kind, not its average size. The coherent over-rotation becomes a random one with the same {FAVG}. On hardware, randomised compiling uses the same idea to stop coherent errors from adding up in a long circuit.</>}
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A channel leaves the state alone with probability 0.99 and applies a Pauli X otherwise. After twirling, what is p and what is r?"
          answer="X leaves the x component alone and flips y and z, so the Bloch matrix is diagonal with entries 1, 0.98 and 0.98 (0.99 − 0.01). The twirl averages the diagonal: p = (1 + 0.98 + 0.98)/3 = 0.98667, so r = (1 − p)/2 = 0.00667. That is 2/3 of the flip probability, as the distance measures lesson found."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-rb') && (
      <Part
        id="part-rb"
        index={3}
        eyebrow="Randomised benchmarking"
        title="Survival against sequence length gives the error per gate"
        lede="Run random Clifford sequences that should do nothing, and watch how fast they stop doing nothing."
      >
        <Split>
        <Prose>
          <p>
            Randomised benchmarking, introduced by Knill and colleagues in 2008
            and put in its standard form by Magesan, Gambetta and Emerson in
            2011, goes like this. Choose m random Cliffords. Compute the one
            Clifford that undoes all of them, which is possible because
            Cliffords are easy to multiply on a classical computer. Run the m
            gates and then the inverse. Ideally the qubit is back in |0⟩.
            Measure, and record the survival: the fraction of shots that
            return 0.
          </p>
          <p>
            Each random Clifford twirls the error of the gate before it, so on
            average every step applies the same depolarising channel. After m
            steps the signal has shrunk by p<sup>m</sup>. Averaged over many
            random sequences, the survival is
          </p>
          <MathText value="S(m) \;=\; A\,p^m + B" display />
          <p>
            Fit A, p and B to the averages at several lengths m. The error per
            Clifford is then r = (d − 1)(1 − p)/d.
          </p>
          <p>
            SPAM enters once per sequence, whatever m is. So it scales the
            curve, which changes A, and sets the floor, which is B. It cannot
            change p, the rate at which the curve falls with m. In the model of
            part 01, A = (1 − 2ε)²/2 and B = ½. This is the whole point of RB: p
            is free of SPAM.
          </p>
          <p>
            The result is an error per Clifford, averaged over the group. A
            Clifford is compiled from native gates, as in the{' '}
            <LessonLink id="gate_decomposition" /> lesson. Written as virtual Z
            rotations around two X90 pulses, a one-qubit Clifford costs at most
            two pulses, and the Z rotations cost none. If every Clifford is
            compiled to two pulses, the error per pulse is about half the error
            per Clifford.
          </p>
        </Prose>

        <Figure
          id="rb"
          label="A simulated RB experiment"
          caption="Thirty random Clifford sequences at each length, 100 shots each, with depolarising error r after every Clifford and SPAM error ε. Faint dots are single sequences, solid dots their averages, the line the fit A pᵐ + B. At the start (r = 0.002, ε = 0.03) the fit gives r = 0.00201 and A = 0.445. Move ε and watch A change while the fitted r stays near the true value."
        >
          <BenchRb />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Reading Fig. 3"
          question="The fit in Fig. 3 gives p = 0.99598 and A = 0.445 with SPAM ε = 0.03. Find r, and compare A with the SPAM model."
          steps={[
            { do: 'r = (1 − 0.99598)/2 = 0.00201.', why: 'r = (d − 1)(1 − p)/d with d = 2.' },
            { do: 'The true error is 0.002, so the fit is within 0.5%.', why: 'Thirty sequences of 100 shots at ten lengths.' },
            { do: 'The SPAM model predicts A = (1 − 0.06)²/2 = 0.442; the fit gives 0.445.', why: 'A carries the SPAM, not p.' },
          ]}
          answer={<p>RB returns r = 0.00201 for a true 0.002, even with SPAM of 3% per step, fifteen times the gate error. The SPAM shows up in A.</p>}
        />

        <Rail>
          <Takeaway>
            RB fits S(m) = A pᵐ + B over random Clifford sequences and
            reports r = (d − 1)(1 − p)/d. SPAM changes A and B, never p.
          </Takeaway>

          <Trap
            claim="Any set of lengths will do."
            truth="If the longest sequences never get near the floor B, the fit can trade a lower B for a slower decay. In the lab, lengths up to 200 for r = 0.002 return about 0.0013, a third too low. Choose lengths that reach well into the decay."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A two-qubit RB experiment (d = 4) fits p = 0.98. What is the error per two-qubit Clifford?"
          answer="r = (d − 1)(1 − p)/d = 3 × 0.02/4 = 0.015. A two-qubit Clifford needs about 1.5 CNOTs on average, which is why a CNOT's own error is quoted separately, often from interleaved RB."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-interleaved') && (
      <Part
        id="part-interleaved"
        index={4}
        eyebrow="Interleaved RB"
        title="Put one gate between the random ones to measure it alone"
        lede="RB gives an average over the Clifford group. To measure one named gate, compare two RB runs."
      >
        <Split>
        <Prose>
          <p>
            Interleaved RB (Magesan and colleagues, 2012) runs two experiments.
            The reference is ordinary RB, with decay p. The interleaved run puts
            the target gate G after every random Clifford, and the inverse at
            the end undoes G as well. G must itself be a Clifford, such as X or
            CNOT. Its decay is p<sub>int</sub>.
          </p>
          <p>
            If every error is depolarising, each step of the interleaved run
            shrinks the signal by p × p<sub>G</sub>, so p<sub>int</sub> =
            p × p<sub>G</sub>. Divide, and convert to an error:
          </p>
          <MathText value="r_G \;\approx\; \frac{(d-1)\,(1 - p_{\text{int}}/p)}{d}" display />
          <p>
            Real errors are not exactly depolarising, so the ratio is an
            estimate. Magesan and colleagues proved that the true r<sub>G</sub>{' '}
            lies within E of it, where
          </p>
          <MathText value="E \;=\; \min\!\left\{ \frac{(d-1)\big(|p - p_{\text{int}}/p| + (1-p)\big)}{d},\;\; \frac{2(d^2-1)(1-p)}{p\,d^2} + \frac{4\sqrt{1-p}\,\sqrt{d^2-1}}{p} \right\}" display />
          <p>
            The interval is usually wide when the reference Cliffords are no
            better than the target gate. That is a limit of what the data can
            guarantee, not a flaw in the estimate.
          </p>
        </Prose>

        <Figure
          id="interleaved"
          label="Reference and interleaved decays"
          caption="Set the error of the random Cliffords and of the target X gate. The accent curve is the reference run, the dark grey curve the run with X after every Clifford: it falls faster. The readout gives the ratio estimate of the X error next to the true value, and the range the bound guarantees."
        >
          <BenchInterleaved />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Interleaved RB on one qubit"
          question={<>The reference decay is p = 0.996 and the interleaved decay is {PINT} = 0.994. Estimate the gate error and its guaranteed range.</>}
          steps={[
            { do: <>{PINT}/p = 0.994/0.996 = 0.997992.</>, why: 'The ratio removes the Clifford errors.' },
            { do: <>{RG} = (1 − 0.997992)/2 = 0.0010.</>, why: 'd = 2.' },
            { do: 'E = ½(|0.996 − 0.997992| + 0.004) = ½(0.001992 + 0.004) = 0.0030.', why: 'The first bound; the second is far larger here.' },
            { do: 'The range is 0.0010 ± 0.0030, cut off at 0: from 0 to 0.0040.', why: 'An error cannot be negative.' },
          ]}
          answer={<p>The estimate is r<sub>G</sub> = 0.0010, and the data guarantee only that it lies between 0 and 0.0040. With better reference Cliffords the range would close in.</p>}
        />

        <Rail>
          <Takeaway>
            Interleaved RB estimates one Clifford gate's error from two decays:
            r<sub>G</sub> ≈ (d − 1)(1 − p<sub>int</sub>/p)/d, with a guaranteed
            range that can be wide.
          </Takeaway>

          <Trap
            claim="Interleaved RB works for any gate, such as a T gate."
            truth="The target must be a Clifford, so that the inverting gate at the end is still a Clifford that can be computed and run. A T gate needs other methods."
          />
        </Rail>
        </Split>

        <SelfCheck
          question={<>If {PINT} = p, what does interleaved RB say about the gate?</>}
          answer={<>{RG} = (d − 1)(1 − 1)/d = 0: adding the gate made the decay no faster, so the estimate is that it adds no error. The guaranteed range does not shrink to zero, though: the first bound gives E = 2(d − 1)(1 − p)/d, because the reference itself is imperfect.</>}
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-xeb') && (
      <Part
        id="part-xeb"
        index={5}
        eyebrow="Cross-entropy"
        title="Score random circuits by how likely their outputs were"
        lede="RB tests gates one or two qubits at a time. Cross-entropy benchmarking tests a whole circuit on many qubits at once."
      >
        <Split>
        <Prose>
          <p>
            Cross-entropy benchmarking, XEB (Boixo and colleagues, 2018), runs
            a random circuit: layers of random one-qubit gates and two-qubit
            gates between neighbours. A classical computer computes the ideal
            probability p<sub>ideal</sub>(x) of every output bitstring x. The
            device produces samples x₁, x₂, and so on. The linear XEB fidelity
            is
          </p>
          <MathText value="F_{\text{XEB}} \;=\; 2^n\,\big\langle p_{\text{ideal}}(x_i)\big\rangle_i \;-\; 1" display />
          <p>
            the average ideal probability of the strings the device returned,
            scaled by 2<sup>n</sup>, minus one.
          </p>
          <p>
            Why this works. The outputs of a deep random circuit follow the
            Porter-Thomas distribution: a few strings are much more likely than
            average and many are much less. A perfect device lands on the likely
            ones and scores F<sub>XEB</sub> = 1. A device that returns uniform random
            strings scores exactly 0, because the average of p<sub>ideal</sub>{' '}
            over all strings is 1/2<sup>n</sup>. If the device runs the circuit
            correctly with probability f and returns noise otherwise, then
            F<sub>XEB</sub> = f.
          </p>
          <p>
            That last model, called global depolarising noise, is an
            idealisation. A real error hits one or two qubits partway through
            the circuit, and F<sub>XEB</sub> is then an estimate of the
            fidelity, not an exact measurement of it. It is a good estimate
            when the circuit is deep enough to spread each error over all the
            qubits. In shallow circuits, and in wider circuits at low
            fidelity, it can read above the true fidelity.
          </p>
          <p>
            The lab and Fig. 5 use the normalised form, which divides by
            2<sup>n</sup> Σ p<sub>ideal</sub>² − 1, so a perfect sampler scores
            exactly 1 even on small circuits that are not quite Porter-Thomas.
          </p>
        </Prose>

        <Figure
          id="xeb"
          label="XEB fidelity against depth"
          caption={<>Six qubits, random circuits of growing depth, with random Pauli errors inside the circuit: 0.1% after each one-qubit gate and e2 after each CZ. Dots are {FXEB} from 200 noisy runs with two standard errors; the dashed line is the product of (1 − e) over every gate. Raise e2 and both fall together. At the shallowest depths the circuit has not yet spread its errors over all six qubits, and the dots can sit above the line.</>}
        >
          <BenchXeb />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Six qubits, depth 8"
          question={<>A random circuit on 6 qubits at depth 8 has 54 one-qubit gates at error 0.001 and 20 CZ gates at error 0.01. Predict {FXEB}, and compare with the simulated value.</>}
          steps={[
            { do: '0.999⁵⁴ = 0.947 and 0.99²⁰ = 0.818.', why: 'Each gate survives with probability 1 − e.' },
            { do: 'F = 0.947 × 0.818 = 0.775.', why: 'Independent gates multiply.' },
            { do: <>The lab, with 400 noisy runs, measures {FXEB} = 0.808 ± 0.030. The simulation&apos;s true fidelity is 0.791.</>, why: 'Errors inserted at random inside the circuit.' },
          ]}
          answer={<p>The prediction 0.775, the true fidelity 0.791 and the XEB value 0.808 agree within about one standard error. XEB estimated the circuit fidelity from samples and ideal probabilities alone.</p>}
        />

        <Rail>
          <Takeaway>
            F<sub>XEB</sub> = 2ⁿ ⟨p<sub>ideal</sub>(x)⟩ − 1 over the device&apos;s
            samples. It is 1 for a perfect device, 0 for uniform noise, and an
            estimate of the circuit fidelity in between.
          </Takeaway>

          <RealWorld title="Sycamore, 2019">
            Arute and colleagues ran random circuits on 53 qubits for 20
            cycles and measured F<sub>XEB</sub> of about 0.2%, close to what their gate
            errors predicted. Computing p<sub>ideal</sub> for the largest
            circuits was the hard part, which is what made the experiment a
            claim of quantum advantage.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question={<>A device returns uniformly random bitstrings. Why is its {FXEB} zero, whatever the circuit?</>}
          answer={<>Each returned string is any of the 2ⁿ strings with equal chance, so the average of {PIDEAL} over its samples tends to the average over all strings, which is 1/2ⁿ because the probabilities sum to 1. Then 2ⁿ × 1/2ⁿ − 1 = 0.</>}
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-layer-fidelity') && (
      <Part
        id="part-layer-fidelity"
        index={6}
        eyebrow="Layer fidelity"
        title="From gate errors to a circuit's fidelity"
        lede="If every gate fails independently, a circuit's fidelity is the product of its gates' fidelities. Layer fidelity measures that product on the chip as it really runs."
      >
        <Split>
        <Prose>
          <p>
            The digital error model says: each gate fails with its own
            probability e, independently of the others, and any failure spoils
            the run. Then the circuit fidelity is
          </p>
          <MathText value="F_{\text{circuit}} \;\approx\; \prod_{\text{gates}} (1 - e_g) \times \prod_{\text{qubits}} (1 - e_{\text{readout}})" display />
          <p>
            Fig. 5 showed that this product tracks F<sub>XEB</sub> on random
            circuits.
            It is the quick way to predict whether a circuit is worth running:
            200 CNOTs at 0.5% give 0.995<sup>200</sup> = 0.367.
          </p>
          <p>
            Two cautions. First, a gate's error from isolated RB can be lower
            than its error while neighbours run at the same time, because of
            crosstalk. Second, RB reports average gate fidelity, while a
            product of survivals needs process fidelity F<sub>e</sub> (the
            fidelity of the whole channel with the ideal one). They are related
            by
          </p>
          <MathText value="F_{\text{avg}} \;=\; \frac{d\,F_e + 1}{d + 1}" display />
          <p>
            Layer fidelity (McKay and colleagues at IBM, 2023) addresses both.
            Pick a chain of N qubits. Its N − 1 neighbouring pairs fit into two
            layers of simultaneous two-qubit gates. Benchmark each layer as it
            really runs, all gates at once, and multiply the process
            fidelities of all the pieces. The product is the layer fidelity
            LF. The error per layered gate is
          </p>
          <MathText value="\text{EPLG} \;=\; 1 - \text{LF}^{\,1/(N-1)}" display />
          <p>
            the error each two-qubit gate would have if the whole loss were
            shared equally among them. Fig. 6 uses a simplified version: every
            two-qubit gate and every one-qubit slot in the two layers has the
            same process infidelity.
          </p>
        </Prose>

        <Figure
          id="layer"
          label="Layer fidelity of a chain"
          caption="Set the chain length N, the two-qubit process infidelity and the one-qubit infidelity per layer. The curve is layer fidelity against N; the dot is your chain. With 1% two-qubit and 0.1% one-qubit infidelity, a chain of 10 has LF = 0.895 and EPLG = 0.0122: the one-qubit errors are folded into the per-gate figure."
        >
          <BenchLayer />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A 100-qubit chain"
          question="A chain of 100 qubits has two-qubit gates with process fidelity 0.995 and perfect one-qubit gates. Find LF and EPLG."
          steps={[
            { do: 'The chain has 99 neighbouring pairs.', why: 'N − 1 gates.' },
            { do: 'LF = 0.995⁹⁹ = 0.609.', why: 'Multiply the process fidelities.' },
            { do: <>EPLG = 1 − 0.609<sup>1/99</sup> = 0.005.</>, why: 'Share the loss equally among the 99 gates.' },
          ]}
          answer={<p>LF = 0.609 and EPLG = 0.005. When nothing else contributes, EPLG is the two-qubit process infidelity itself. In a real layer it also carries crosstalk and the one-qubit gates.</p>}
        />

        <Rail>
          <Takeaway>
            Circuit fidelity ≈ ∏(1 − e). Layer fidelity measures that product
            for real simultaneous layers on a chain, and
            EPLG = 1 − LF<sup>1/(N − 1)</sup> turns it into one error per gate.
          </Takeaway>

          <Trap
            claim="A two-qubit gate with average gate fidelity 0.992 has process fidelity 0.992."
            truth={<>For two qubits d = 4, so {FE} = ((d + 1){FAVG} − 1)/d = (5 × 0.992 − 1)/4 = 0.99. Process infidelity is (d + 1)/d times the average infidelity, 25% larger for two qubits.</>}
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A circuit has 50 CNOTs at 1% error and reads 5 qubits at 2% each. What does the digital error model predict?"
          answer="0.99⁵⁰ × 0.98⁵ = 0.605 × 0.904 = 0.547. About half the runs are clean, so the ideal answer should still stand out above the noise."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-qv') && (
      <Part
        id="part-qv"
        index={7}
        eyebrow="Quantum volume"
        title="The largest square circuit a machine runs well"
        lede="Quantum volume asks one question: how wide can a circuit be, if it is as deep as it is wide, before the machine's answers stop being better than a fixed bar?"
      >
        <Split>
        <Prose>
          <p>
            Cross, Bishop, Sheldon, Nation and Gambetta defined quantum volume
            in 2019. A model circuit of width n has n qubits and n layers. Each
            layer applies a random permutation of the qubits and then a random
            two-qubit unitary, drawn uniformly from SU(4), to each pair. The
            device must compile the circuit to its own gates and connectivity,
            with whatever routing that needs.
          </p>
          <p>
            Sort the 2<sup>n</sup> output strings by their ideal probability.
            The heavy outputs are the strings above the median. For an ideal
            device, the probability of landing on a heavy output tends to
            (1 + ln 2)/2 ≈ 0.85 as n grows; for uniform noise it is ½.
          </p>
          <MathText value="h_{\text{ideal}} \;\to\; \frac{1 + \ln 2}{2} \approx 0.847, \qquad h_{\text{noise}} \;=\; \tfrac12" display />
          <p>
            Run many such circuits, at least 100, and average the heavy-output
            probability h. Width n passes if h exceeds 2/3 with two-sigma
            confidence, h − 2σ &gt; 2/3, where σ = √(h(1 − h)/N) for N
            circuits. The quantum volume is 2<sup>n</sup> for the largest n
            that passes.
          </p>
          <p>
            Fig. 7 uses a simplified model, implemented in this lesson: each
            SU(4) costs three CNOTs with error e2 each (the general cost from
            the <LessonLink id="gate_decomposition" /> lesson), connectivity is
            all-to-all so no SWAPs are needed, and a failed circuit returns a
            random string. Then h = f h<sub>ideal</sub> + (1 − f)/2 with
            f = (1 − e2)<sup>3n⌊n/2⌋</sup>.
          </p>
          <p>
            What it does and does not reward. Quantum volume rewards good
            gates, good compilation and connectivity together: a machine whose
            qubits all interact needs no SWAPs, and the{' '}
            <LessonLink id="transpilation_and_routing" /> lesson showed how
            much a heavy hex chip pays for them. It says nothing direct about
            circuits much wider than they are deep, and it stops growing
            meaningfully once n passes what a classical computer can simulate,
            because the heavy outputs must be computed. Layer fidelity, which
            IBM introduced in 2023, was designed for chips of a hundred qubits
            and more.
          </p>
        </Prose>

        <Figure
          id="qv"
          label="Heavy-output probability by width"
          caption="Set the CNOT error e2. Each bar is one width from 2 to 6: the line is the mean heavy-output probability over 100 model circuits, the box its two-sigma band. A width passes when the bottom of the box clears the dashed 2/3. At e2 = 0.010, widths up to 5 pass and 6 fails: QV = 32. Raise e2 to 0.020 and the volume falls to 8."
        >
          <BenchQv />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Width 5 at 1% CNOT error"
          question="In the model, width 5 uses 30 CNOTs at error 0.01, and its ideal circuits have h = 0.849 on average over 100 circuits. Does it pass?"
          steps={[
            { do: 'f = 0.99³⁰ = 0.740.', why: '3 CNOTs × 5 layers × 2 pairs.' },
            { do: 'h = 0.740 × 0.849 + 0.260 × 0.5 = 0.758.', why: 'Failed runs are heavy half the time.' },
            { do: 'σ = √(0.758 × 0.242/100) = 0.043, so h − 2σ = 0.672.', why: 'The two-sigma rule with 100 circuits.' },
            { do: '0.672 > 0.667: pass. Width 6 (54 CNOTs) gives f = 0.581 and h − 2σ = 0.611: fail.', why: 'Compare with 2/3.' },
          ]}
          answer={<p>Width 5 passes by a narrow margin and width 6 fails, so QV = 2⁵ = 32 at 1% CNOT error in this model.</p>}
        />

        <Rail>
          <Takeaway>
            QV = 2ⁿ for the largest square circuit (n qubits, n layers) whose
            heavy-output probability beats 2/3 with two-sigma confidence. A
            circuit needs fidelity above about 0.48 to clear it.
          </Takeaway>

          <RealWorld title="Who reports it">
            IBM introduced quantum volume and reported it for its devices for
            several years. Trapped-ion machines, whose qubits all interact
            directly, have reported some of the largest volumes, which is the
            connectivity reward described in the text.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Why must the circuit fidelity be above about 0.476, not 2/3, to give h = 2/3?"
          answer="A failed run still lands on a heavy string half the time. Solving f × 0.85 + (1 − f)/2 = 2/3 gives f = (1/6)/0.35 = 0.476. With the two-sigma margin the real requirement is a little higher."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-recap') && (
      <Part
        id="part-recap"
        index={8}
        eyebrow="The chapter on one page"
        title="What the chapter showed, and what each claim rests on"
        lede="Seven claims, each next to the number or figure that supports it."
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
              {RECAP.map((r, i) => (
                <tr key={i}>
                  <th scope="row">{r.claim}</th>
                  <td>{r.rests}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <Rail>
          <Takeaway>
            RB gives an error per gate free of SPAM, interleaved RB one named
            gate, XEB a whole circuit's fidelity, layer fidelity a chip's
            simultaneous layers, and quantum volume one pass or fail number per
            width.
          </Takeaway>

          <SelfCheck
            question="A vendor quotes only a quantum volume. Name one thing you would still want to know before running a 50-qubit circuit."
            answer="Its gate errors under simultaneous operation, such as a layer fidelity or EPLG on a chain of that size. Quantum volume is measured on square circuits small enough to simulate, so it does not say how a wide, shallow circuit on 50 qubits will fare."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here, and so does the course. The lab below runs RB, XEB and the quantum volume test with every dial the chapter turned. The course capstone, the <Link to="/projects/transpile-and-run-on-ibm" className="lesson-link">transpile and run project</Link>, takes a circuit through decomposition and routing to a real device and compares the counts with a prediction built from the calibration.</>}
        settled={[
          'Say why SPAM hides a gate error, and why a decay separates them.',
          'Explain twirling and r = (d − 1)(1 − p)/d.',
          'Fit an RB decay and estimate one gate with interleaved RB.',
          'Compute F_XEB and the product of gate fidelities.',
          'Run the quantum volume test and read what it rewards.',
        ]}
        deferred={[
          {
            k: 'RB in depth',
            v: <>Leakage out of the qubit, three-level transmons and DRAG pulses benchmarked with real RB are in the <Link to="/projects/pulse-level-drag-control" className="lesson-link">pulse-level DRAG studio</Link>.</>,
          },
          {
            k: 'XEB at scale',
            v: <>Whether XEB still tracks fidelity at higher error rates, and how a classical spoofer scores, are in the <Link to="/projects/random-circuit-sampling-xeb" className="lesson-link">random circuit sampling studio</Link>.</>,
          },
          {
            k: 'Beyond averages',
            v: 'Gate set tomography and cycle benchmarking characterise errors in more detail than an average fidelity, at the cost of more experiments. Mirror circuits and application benchmarks test whole workloads.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}

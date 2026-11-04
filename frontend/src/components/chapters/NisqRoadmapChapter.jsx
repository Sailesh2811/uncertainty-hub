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
import NrBudget from './figures/NrBudget.jsx'
import NrDepth from './figures/NrDepth.jsx'
import NrClaims from './figures/NrClaims.jsx'
import NrLambda from './figures/NrLambda.jsx'
import NrResources from './figures/NrResources.jsx'
import NrRoadmap from './figures/NrRoadmap.jsx'
import './chapters.css'

/**
 * NISQ Processors and the Roadmap, the last lesson of QTM 10.5 Quantum
 * Computation 5 (AICTE: "Current status: NISQ processors, quantum advantage
 * claims, roadmap").
 *
 * The course built codes, decoders and fault tolerant gadgets. This lesson
 * asks where the hardware is: what a processor without error correction can
 * run, which claims of quantum advantage still stand, how far the first
 * logical qubits have come, and what a useful fault tolerant computation
 * will cost.
 *
 *  - 01 what NISQ means (Preskill 2018).
 *  - 02 the error budget: F as a product of survival probabilities.
 *  - 03 the depth limit, and what error mitigation costs.
 *  - 04 advantage claims and the classical replies.
 *  - 05 below threshold: Λ and the projection to a target.
 *  - 06 logical qubits on three platforms.
 *  - 07 what useful fault tolerance costs: RSA-2048.
 *  - 08 roadmaps, read as claims.
 *  - 09 the chapter on one page.
 *
 * Every number comes from lib/ft/roadmap.js, which imports the surface code
 * heuristic and the RSA pricing from figures/faultTolerance.js; the chapter
 * test pins them. Experimental figures are quoted from the papers.
 */

const FIGURES = ['budget', 'depth', 'claims', 'lambda', 'resources', 'roadmap']

const RECORD = [
  { k: 'Assumes', v: <>Noise channels from <LessonLink id="noise_model" />, the distance and threshold from <LessonLink id="surface_code" />, and the resource model from <LessonLink id="fault_tolerant_quantum_computing" />. Cross-entropy benchmarking is defined here from the start.</> },
  { k: 'Figures', v: '6: four computed from the numbers they show, two tables of dated claims' },
  { k: 'Practice', v: 'Five worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'A NISQ processor has tens to a few thousand qubits and no error correction, so every gate adds error that is never removed.', rests: 'Preskill (2018), who named the era; the noise channels of the noise model lesson.' },
  { claim: 'If errors are independent, a circuit\'s fidelity is the product of its operations\' survival probabilities, close to e to the minus the expected number of faults.', rests: 'A 20 by 20 brickwork circuit at 0.05%, 0.5% and 1%: 1.4 expected faults, F = 0.246 (Fig. 1).' },
  { claim: 'The usable depth falls as width and error grow, and error mitigation can stretch it only at a sampling cost near 1/F².', rests: 'Width 50 keeps F ≥ 0.01 for 27 layers at 0.5% and 54 at 0.2%; F = 0.0299 costs about 1,116 times the shots (Fig. 2).' },
  { claim: 'Every finite advantage claim so far has been narrowed by better classical methods; the asymptotic argument stands.', rests: 'Sycamore 2019, Jiuzhang 2020, IBM utility 2023, Willow 2024, each with its reply (Fig. 3).' },
  { claim: 'Below threshold, each step of two in code distance divides the logical error by Λ; the 2024 experiment measured Λ = 2.14.', rests: '0.143% per cycle at distance 7; one in a million needs distance 27 at Λ = 2.14 and 19 at Λ = 4 (Fig. 4).' },
  { claim: 'Logical qubits now exist on superconducting, trapped ion and neutral atom hardware, but none yet at the error rates algorithms need.', rests: 'Google 2023 and 2024, Harvard and QuEra 2023, Quantinuum and Microsoft 2024.' },
  { claim: 'Useful fault tolerant algorithms need millions of physical qubits, and the estimate depends strongly on Λ and on the algorithm.', rests: 'The model: 9.03 million at p = 10⁻³ and 93.7 million at Λ = 2.14; published: 20 million (2019), under a million (2025) (Fig. 5).' },
  { claim: 'A roadmap is a plan. Read its dates as intentions and check them against measured Λ and logical error rates.', rests: 'IBM, Google, Quantinuum and PsiQuantum as announced (Fig. 6).' },
]

export default function NisqRoadmapChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('nisq_and_roadmap', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="nisq_and_roadmap"
        title="NISQ Processors and the Roadmap"
        lede="This course built the tools of error correction: noise models, codes, decoders and fault tolerant gates. This lesson asks where real machines stand. It works out what a processor without error correction can run, reads four claims of quantum advantage next to the classical replies they drew, measures the first logical qubits against the threshold, and prices a useful fault tolerant computation. It ends with the companies' roadmaps, read as plans rather than results."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Say what NISQ means and what separates a NISQ processor from a fault tolerant one.</li>
            <li>Estimate a circuit&apos;s fidelity from its gate counts and error rates.</li>
            <li>Find the largest depth a processor can run, and say what error mitigation costs.</li>
            <li>Read an advantage claim next to its classical reply, and say what each does and does not show.</li>
            <li>Use a measured suppression factor Λ to project the code distance a target error needs.</li>
            <li>Compare published estimates for factoring RSA-2048 and say why they differ.</li>
            <li>Read a hardware roadmap as a set of dated claims and name the numbers that would test it.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-nisq') && (
      <Part
        id="part-nisq"
        index={1}
        eyebrow="What NISQ means"
        title="Noisy, intermediate scale, and not corrected"
        lede="A name for the machines that exist now, and for what they lack."
      >
        <Split>
        <Prose>
          <p>
            In 2018 John Preskill named the period we are in the
            <b> NISQ era</b>, for <b>noisy intermediate-scale quantum</b>.
            <b> Intermediate scale</b> meant about fifty to a few hundred
            qubits: too many to simulate exactly on a classical computer,
            far too few to run error correction for a useful algorithm.
            <b> Noisy</b> meant that every gate fails with some small
            probability and nothing removes the errors.
          </p>
          <p>
            That second word is the definition that matters. A NISQ
            processor runs the circuit it is given on <b>physical
            qubits</b>, the qubits of the chip itself. A <b>fault tolerant</b>{' '}
            processor runs it on <b>logical qubits</b>: each one is a code
            block of many physical qubits, checked every cycle, as in{' '}
            <LessonLink id="surface_code" />. On a NISQ machine errors only
            add up. On a fault tolerant machine they are found and removed
            faster than they arrive.
          </p>
          <p>
            Processors today have from tens to over a thousand physical
            qubits. The best two-qubit gates fail somewhere between about
            one time in a thousand and one time in a hundred, and reading a
            qubit out fails somewhat more often. Those three error rates
            decide what a NISQ machine can do, and the next part turns them
            into one number.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            NISQ means physical qubits with no error correction. Every gate
            adds error, and nothing takes it away.
          </Takeaway>

          <Trap
            claim="More qubits means a more powerful NISQ processor."
            truth="Only if the circuit can use them before the noise wins. A wider circuit has more gates per layer, so its fidelity falls faster. Past a point, extra qubits add error faster than they add room."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A chip has 1,000 qubits and runs the surface code on 49 of them as one distance 5 logical qubit. Is it a NISQ processor or a fault tolerant one?"
          answer="It is a NISQ processor running an error correction experiment. One logical qubit, whose error is not yet below what algorithms need, does not make the computer fault tolerant. Fault tolerance needs many logical qubits, logical gates between them, and logical errors low enough for the whole computation."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-budget') && (
      <Part
        id="part-budget"
        index={2}
        eyebrow="The error budget"
        title="A circuit's fidelity is the product of its gates' fidelities"
        lede="With independent errors, one multiplication says how much of a circuit's output is signal."
      >
        <Split>
        <Prose>
          <p>
            Give every operation an <b>error rate</b>: the probability that
            it goes wrong. Call the one-qubit gate error e<sub>1</sub>, the
            two-qubit gate error e<sub>2</sub> and the readout error
            e<sub>m</sub>. If the errors are independent, the probability that
            a run has no error at all is the product of the probabilities
            that each operation survives:
          </p>
          <MathText value="F = (1 - e_1)^{N_1}\,(1 - e_2)^{N_2}\,(1 - e_m)^{n}." display />
          <p>
            Here N<sub>1</sub> and N<sub>2</sub> count the one- and two-qubit
            gates and n is the number of qubits read out. F is called the
            <b> circuit fidelity</b>. For small error rates each factor is
            close to an exponential, so
          </p>
          <MathText value="F \approx e^{-\lambda}, \qquad \lambda = N_1 e_1 + N_2 e_2 + n\, e_m," display />
          <p>
            where λ is the <b>expected number of faults</b> in one run. The
            rule of thumb follows at once: a circuit with one expected fault
            keeps about 37% of its signal, and one with five keeps under 1%.
          </p>
          <p>
            Figure 1 uses a <b>brickwork</b> circuit, the layout of
            benchmark experiments. Each layer applies a one-qubit gate to
            every qubit and a two-qubit gate to every neighbouring pair, so a
            circuit of width n and depth D has nD one-qubit gates and about
            nD/2 two-qubit gates. The device has e<sub>1</sub> = 0.05%,
            e<sub>2</sub> = 0.5% and e<sub>m</sub> = 1%, numbers typical of a
            good superconducting chip in 2024.
          </p>
        </Prose>

        <Figure
          id="budget"
          label="Fidelity falls exponentially with depth"
          caption="Circuit fidelity F against depth for widths 10, 20 and 50, on a log axis, with one-qubit error 0.05% and readout error 1% fixed. Move the slider to change the two-qubit error. Each curve is a straight line because every layer multiplies F by the same factor. The dotted lines mark F = 0.5 and F = 0.01. At 0.5% and depth 20, width 10 keeps 0.496, width 20 keeps 0.246 and width 50 keeps 0.0299."
        >
          <NrBudget />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The budget of a 20 by 20 circuit"
          question="A brickwork circuit has width 20 and depth 20 on the device above. Find its gate counts, the expected number of faults, and its fidelity both ways."
          steps={[
            { do: 'N1 = 20 × 20 = 400 one-qubit gates, N2 = 10 × 20 = 200 two-qubit gates, and 20 readouts.', why: 'Ten pairs per layer, twenty layers.' },
            { do: 'λ = 400 × 0.0005 + 200 × 0.005 + 20 × 0.01 = 0.2 + 1.0 + 0.2 = 1.4.', why: 'Add the expected faults of each kind.' },
            { do: 'The product gives F = 0.246; the approximation e to the −1.4 gives 0.247.', why: 'The two agree when every error rate is small.' },
          ]}
          answer={<p>F = 0.246. Three quarters of the runs contain at least one error, and the two-qubit gates cause most of them: 1.0 of the 1.4 expected faults.</p>}
        />

        <Rail>
          <Takeaway>
            F ≈ e to the minus λ, where λ is the expected number of faults.
            One expected fault leaves 37% of the signal; five leave under 1%.
          </Takeaway>

          <RealWorld title="Where the budget goes">
            On most chips the two-qubit gates dominate λ, as here. That is
            why a two-qubit error rate is the first number a hardware
            announcement quotes.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="The same 20 by 20 circuit runs on a chip whose two-qubit error is halved to 0.25%. Roughly what is F now?"
          answer="λ becomes 0.2 + 0.5 + 0.2 = 0.9, so F is about e to the −0.9, roughly 0.41. Halving the dominant error rate raised the fidelity by two thirds."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-depth') && (
      <Part
        id="part-depth"
        index={3}
        eyebrow="The depth limit"
        title="How deep a noisy circuit can go, and what mitigation costs"
        lede="Set a floor for F, and the error budget turns into a largest usable depth."
      >
        <Split>
        <Prose>
          <p>
            A circuit is useful only while its output still carries signal.
            Two floors are common. Above <b>F = 0.5</b>, most runs are right
            and the answer can be read straight off the counts. Between 0.5
            and about <b>0.01</b>, the signal is still there but buried, and
            <b> error mitigation</b> can dig it out: techniques that run extra
            circuits and combine the results to estimate what a noiseless
            circuit would have given.
          </p>
          <p>
            Mitigation is not free. The noise shrinks the signal by about F,
            and estimating a shrunken signal to the same precision takes
            about 1/F² times as many runs, or <b>shots</b>. At F = 0.1 that is
            100 times the shots; at F = 0.01, ten thousand times. Below about
            0.01 the cost is out of reach, and the circuit is lost in noise.
          </p>
          <p>
            Solving the error budget for depth gives the largest depth that
            keeps F above a floor. Figure 2 plots it against the two-qubit
            error. Over most of the range the depth grows as one over
            e<sub>2</sub>, so halving the error doubles the depth. At very
            small e<sub>2</sub> the one-qubit gates and the readout take over
            and the curves flatten.
          </p>
          <p>
            Readout sets a limit of its own. Reading 1,000 qubits at 1% error
            each leaves F = 0.99 to the power 1,000, about
            4.32 × 10⁻⁵, before a single gate has run.
          </p>
        </Prose>

        <Figure
          id="depth"
          label="The largest depth that keeps a signal"
          caption="The largest brickwork depth that keeps F ≥ 0.01, against the two-qubit error, for widths 20, 50 and 100, with one-qubit error 0.05% and readout error 1%. Both axes are logarithmic. The dotted line marks 0.5%, where the depths are 73, 27 and 11 layers. Wider circuits hit the floor sooner because each layer holds more gates."
        >
          <NrDepth />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="How deep can a 50 qubit circuit go?"
          question="On the same device, what is the largest depth at width 50 that keeps F ≥ 0.01? What if the two-qubit error falls to 0.2%, or rises to 1%?"
          steps={[
            { do: 'Readout uses up 50 × 0.01 = 0.5 of the allowed λ = ln 100 = 4.6.', why: 'F ≥ 0.01 means λ ≤ 4.6.' },
            { do: 'Each layer costs 50 × 0.0005 + 25 × 0.005 = 0.15, so about 4.1/0.15 = 27 layers.', why: 'Divide what is left by the cost of one layer.' },
            { do: 'At 0.2% a layer costs 0.075, giving 54 layers; at 1% it costs 0.275, giving 14.', why: 'The same division with the new rate.' },
          ]}
          answer={<p>27 layers at 0.5%, 54 at 0.2% and 14 at 1%. To keep F above 0.5 instead, the same chip manages only 1 layer at width 50.</p>}
        />

        <Rail>
          <Takeaway>
            Usable depth falls with width and with error. Mitigation can
            rescue F down to about 0.01, at roughly 1/F² times the shots.
          </Takeaway>

          <Trap
            claim="Error mitigation is error correction done in software."
            truth="Mitigation estimates what a noiseless circuit would have given, averaged over many runs, at a cost that grows exponentially with circuit size. Correction removes errors inside each run, at a cost that grows only slowly. Mitigation stretches the NISQ era; it does not end it."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A 50 by 20 circuit on this device has F = 0.0299. About how many times the shots does mitigation need, compared with a noiseless circuit?"
          answer="About 1/F² = 1/0.0299², roughly 1,116 times. A measurement that took one minute on an ideal machine would take most of a day."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-advantage') && (
      <Part
        id="part-advantage"
        index={4}
        eyebrow="Advantage claims"
        title="Four claims of quantum advantage, and the replies they drew"
        lede="A claim of quantum advantage says a quantum device did a task that no classical computer could do in reasonable time. Each one so far has been tested by better classical methods."
      >
        <Split>
        <Prose>
          <p>
            <b>Quantum advantage</b> (sometimes called quantum supremacy) is a
            claim about one task: a quantum device solved it, and the best
            known classical method would take far longer. The task need not
            be useful. The first claims used <b>sampling</b> tasks, where the
            device returns random bitstrings from a distribution that is
            believed hard to sample classically; the theory behind that
            belief is in <LessonLink id="complexity_classes" />.
          </p>
          <p>
            A sampling claim needs a way to check the samples. <b>Linear
            cross-entropy benchmarking</b> (XEB) computes, on a classical
            computer, the ideal probability p(x) of each bitstring x the
            device returned, and averages:
          </p>
          <MathText value="F_{\mathrm{XEB}} = 2^{n}\,\langle p(x) \rangle - 1." display />
          <p>
            For a perfect device it is about 1. For uniform noise it is 0.
            For a noisy device it estimates the circuit fidelity F of part
            02. Because each sample&apos;s contribution has a spread of about
            one, N samples measure F<sub>XEB</sub> with a standard error of
            about 1/√N.
          </p>
          <p>
            Figure 3 lists four claims. Each reply below it narrowed a
            specific claim: it found a classical method that was faster than
            the one the claim compared with, often by exploiting the
            experiment&apos;s low fidelity. None of the replies shows that
            sampling is easy in general. The honest summary is that the
            asymptotic argument is strong, and every finite claim is a
            moving target.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            An advantage claim is about one task and one comparison. Read it
            next to the best classical reply, and note its date.
          </Takeaway>

          <RealWorld title="Sycamore, 2019">
            Google ran random circuits on 53 qubits for 20 cycles and
            reported F<sub>XEB</sub> of about 0.224%, 200 seconds for a
            million samples, and an estimated 10,000 years on a
            supercomputer. IBM answered within days with an estimate of 2.5
            days using disk storage.
          </RealWorld>
        </Rail>
        </Split>

        <Figure
          id="claims"
          label="Four claims and four replies"
          caption="Four advantage claims, each with its date, device and task, the claim as its authors made it, and the classical reply. Every finite claim so far has been narrowed by a better classical method. None of the replies refutes the argument that such sampling is hard as the problem grows."
          wide
        >
          <NrClaims />
        </Figure>

        <Worked
          title="Predicting Sycamore's signal from its error budget"
          question="The 53 qubit, 20 cycle circuit had about 1,113 one-qubit gates, 430 two-qubit gates and 53 readouts, with average errors 0.16%, 0.62% and 3.8%. Predict F, and the number of samples needed to see F = 0.002 at five standard errors."
          steps={[
            { do: 'λ = 1,113 × 0.0016 + 430 × 0.0062 + 53 × 0.038 = 6.46.', why: 'The expected number of faults per run.' },
            { do: 'The product of survival probabilities gives F = 0.149%.', why: 'About e to the −6.5.' },
            { do: 'Five standard errors of 1/√N equal 0.002 when N = (5/0.002)² = 6.25 million samples.', why: 'The standard error of the XEB score is about 1/√N.' },
          ]}
          answer={<p>The simple budget predicts 0.149%, the same order as the measured 0.224%; the paper&apos;s own model used per-gate calibrations and landed closer. Seeing a signal that small needs millions of samples, which the experiment collected over several circuits.</p>}
        />

        <SelfCheck
          question="A classical algorithm reproduces Sycamore's XEB score of 0.2% in a few hours. Does this show random circuit sampling is classically easy?"
          answer="No. It shows that sampling at that size and that low fidelity is within classical reach. Matching a 0.2% signal is much easier than sampling the ideal distribution, and the method's cost still grows exponentially as circuits get larger and cleaner."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-threshold') && (
      <Part
        id="part-threshold"
        index={5}
        eyebrow="Below threshold"
        title="Λ: what one step in code distance buys"
        lede="The 2024 surface code experiment measured the number that decides whether error correction scales."
      >
        <Split>
        <Prose>
          <p>
            <LessonLink id="fault_tolerant_quantum_computing" /> priced a
            computation with the surface code rule
          </p>
          <MathText value="p_L = 0.1 \left(\frac{p}{p_{\mathrm{th}}}\right)^{(d+1)/2}," display />
          <p>
            where p is the physical error rate, p<sub>th</sub> = 1% is the
            threshold, d is the code distance and p<sub>L</sub> is the logical
            error per cycle. Going from distance d to d + 2 divides
            p<sub>L</sub> by the same factor, called <b>Λ</b> (lambda):
          </p>
          <MathText value="\Lambda = \frac{p_L(d)}{p_L(d+2)} = \frac{p_{\mathrm{th}}}{p}." display />
          <p>
            Λ above 1 means a bigger code is better: the device is
            <b> below threshold</b>. Λ is what an experiment can measure
            directly, by running codes of several distances on one chip, and
            it does not depend on the model&apos;s prefactor.
          </p>
          <p>
            In 2024 Google Quantum AI ran surface code memories at distances
            3, 5 and 7 and measured <b>Λ = 2.14</b>, with a logical error of
            0.143% per cycle at distance 7. The distance 7 patch used 49 data
            qubits and 48 measure qubits, 97 in all, which is 2d² − 1; the
            pricing model rounds this to 2d². In the rule above, Λ = 2.14
            corresponds to p = 0.467%; Λ = 10 would need p = 0.1%.
          </p>
          <p>
            Figure 4 projects from that one measured point. Each step of two
            in distance divides the error by Λ, so the distance that reaches
            a target follows from a logarithm.
          </p>
        </Prose>

        <Figure
          id="lambda"
          label="Projecting the logical error from a measured Λ"
          caption="Logical error per cycle against code distance, anchored at the measured point of 2024 (distance 7, 0.143%, in the signal colour) and projected with suppression factor Λ per step of two in distance. Move the slider to change Λ. The dotted line is one error per million cycles. At Λ = 2.14 it takes distance 27, about 1,458 physical qubits per logical qubit; at Λ = 4, distance 19 and 722."
        >
          <NrLambda />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The distance for one error in a million cycles"
          question="Start from 0.143% per cycle at distance 7 with Λ = 2.14. What distance reaches 10⁻⁶ per cycle, and how many physical qubits does each logical qubit need?"
          steps={[
            { do: 'The error must fall by 0.00143/10⁻⁶ = 1,430.', why: 'From where we are to where we want to be.' },
            { do: 'Steps needed: ln 1,430 / ln 2.14 = 9.5, so 10 steps of two.', why: 'Each step divides by Λ, and steps are whole.' },
            { do: 'Distance 7 + 20 = 27, so about 2 × 27² = 1,458 physical qubits.', why: 'About 2d² per logical qubit.' },
          ]}
          answer={<p>Distance 27 and about 1,458 physical qubits per logical qubit, for a projected 7.10 × 10⁻⁷ per cycle. At Λ = 4 the same target needs distance 19 and 722 qubits: improving the physical qubits halves the bill.</p>}
        />

        <Rail>
          <Takeaway>
            Λ is the factor one step of two in distance buys. Measured Λ = 2.14
            means error correction works; larger Λ makes it cheaper.
          </Takeaway>

          <Trap
            claim="Below threshold means the logical qubit is good enough to compute with."
            truth="Below threshold means bigger codes help. At Λ = 2.14 and distance 7 the logical error is still 0.143% per cycle, worse than the best physical two-qubit gates. Reaching the 10⁻⁶ or lower that algorithms need takes much larger codes or a much larger Λ."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Projected from distance 7 at Λ = 2.14, what is the logical error at distance 3?"
          answer="0.143% × 2.14² = 0.655% per cycle. A smaller code is worse, which is what being below threshold means."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-logical') && (
      <Part
        id="part-logical"
        index={6}
        eyebrow="Logical qubits"
        title="The first logical qubits, on three kinds of hardware"
        lede="Between 2023 and 2024 three platforms crossed lines that error correction had promised for decades."
      >
        <Split>
        <Prose>
          <p>
            A <b>logical qubit</b> is useful only if it beats the physical
            qubits it is made from. Three milestones mark the way: a bigger
            code beating a smaller one (being below threshold), a logical
            qubit outliving the best physical qubit on the chip (called
            <b> breakeven</b>), and logical gates between several logical
            qubits.
          </p>
          <p>
            <b>Superconducting qubits.</b> Google reported in 2023 that a
            distance 5 surface code did slightly better than distance 3, the
            first sign of scaling. The 2024 experiment of part 05 then
            measured Λ = 2.14 up to distance 7, with a logical qubit that
            lived more than twice as long as its best physical qubit, and
            ran the decoder in real time at distance 5.
          </p>
          <p>
            <b>Neutral atoms.</b> In late 2023 a Harvard, MIT and QuEra team
            moved atoms with optical tweezers to run logical circuits on up
            to 48 logical qubits made from 280 atoms, using small codes. The
            atoms can be rearranged between gates, which makes long-range
            connections cheap.
          </p>
          <p>
            <b>Trapped ions.</b> In 2024 Quantinuum and Microsoft reported
            logical qubits on an ion trap processor whose logical error rates
            were far below the physical ones, using error detection and
            post-selection: runs where a check flagged an error were
            discarded.
          </p>
          <p>
            Each result comes with conditions. Some discard flagged runs,
            which a long computation cannot afford. Some use codes too small
            to correct more than one error. None has yet shown a logical
            error per operation near 10⁻⁶ with many logical qubits and a
            universal gate set. That combination is what the roadmaps of
            part 08 promise.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            Below threshold, beyond breakeven, logical gates: all three have
            been shown, on different hardware. None yet at the scale and
            error rate an algorithm needs.
          </Takeaway>

          <RealWorld title="Platforms trade differently">
            Superconducting chips run cycles in about a microsecond but
            connect only neighbours. Ions and atoms are slower, with gates in
            tens to hundreds of microseconds, but can connect any pair.
            <LessonLink id="qubit_modalities" /> compares the platforms.
          </RealWorld>

          <Trap
            claim="A logical error rate measured with post-selection is the error rate a computation will see."
            truth="Post-selection throws away the runs where an error was detected. In a long computation almost every run has some detected error, so nothing would be left. Correction, not detection, is what scales."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="An experiment reports a logical qubit with error 10⁻⁴ per round, but it discarded 30% of runs because a check fired. Why can't a 1,000 round computation use this logical qubit as reported?"
          answer="If 30% of runs are discarded per round, the fraction surviving 1,000 rounds is 0.7 to the power 1,000, effectively zero. The low error rate holds only for runs that were kept. A computation needs errors corrected in place, not runs thrown away."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-resources') && (
      <Part
        id="part-resources"
        index={7}
        eyebrow="What useful fault tolerance costs"
        title="Millions of qubits, and why the estimates move"
        lede="Factoring a 2048 bit RSA key is the standard benchmark for a fault tolerant machine. Its price has fallen by twenty times in six years."
      >
        <Split>
        <Prose>
          <p>
            <LessonLink id="fault_tolerant_quantum_computing" /> priced
            RSA-2048 from the logical counts of Gidney and Ekerå (2019): about
            6,190 logical qubits and 2.7 billion Toffoli gates. At a physical
            error of 10⁻³, which is Λ = 10 in the model, it chose distance 27,
            giving about 9.03 million physical qubits and 72,900 seconds,
            about 20.3 hours, at a microsecond per code cycle.
          </p>
          <p>
            Run the same model at the error rate that gives the measured
            Λ = 2.14 and the answer changes completely: distance 87 and about
            93.7 million physical qubits. The bill depends far more on Λ than
            on any other number in it.
          </p>
          <p>
            The published estimates differ again, for two reasons. Gidney and
            Ekerå counted what the model leaves out, the <b>magic state
            factories</b> that make T gates and the routing space between
            patches, and arrived at about 20 million qubits for about 8
            hours. Gidney (2025) changed the algorithm and the error
            correction layout, and estimated under a million noisy qubits
            running for under a week. Figure 5 sets the four numbers side by
            side.
          </p>
          <p>
            The lesson is not any one number. A resource estimate is a
            product of hardware assumptions (error rate, cycle time,
            connectivity) and algorithm choices. When either improves, the
            estimate moves, often by a factor of ten.
          </p>
        </Prose>

        <Figure
          id="resources"
          label="Four estimates for factoring RSA-2048"
          caption="Physical qubits to factor RSA-2048, on a log axis. The two coloured bars are this course's model, priced from the same logical counts: at a physical error of 10⁻³ (distance 27, 9.03 million) and at the error that gives the measured Λ = 2.14 (distance 87, 93.7 million). The grey bars are quoted, not derived: about 20 million (Gidney and Ekerå, 2019) and under a million (Gidney, 2025)."
        >
          <NrResources />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The model's bill, and how it moves with Λ"
          question="With 6,190 logical qubits and 2.7 billion Toffoli gates, the model picks distance 27 at p = 10⁻³. Find the physical qubits and the run time at one microsecond per cycle and d cycles per Toffoli. Then repeat at distance 87."
          steps={[
            { do: '6,190 × 2 × 27² = 9,025,020 physical qubits, about 9.03 million.', why: 'About 2d² per logical qubit.' },
            { do: '2.7 × 10⁹ × 27 × 1 µs = 72,900 s, about 20.3 hours.', why: 'd cycles per Toffoli, one at a time.' },
            { do: 'At distance 87: 6,190 × 2 × 87² = 93.7 million qubits and 234,900 s, about 65.3 hours.', why: 'The same arithmetic with the larger code.' },
          ]}
          answer={<p>9.03 million qubits for 20.3 hours at Λ = 10, and 93.7 million for 65.3 hours at Λ = 2.14. A five-fold change in Λ changed the machine size ten-fold.</p>}
        />

        <Rail>
          <Takeaway>
            Useful fault tolerance needs on the order of a million physical
            qubits or more. The estimate depends on Λ and on the algorithm,
            and both are still improving.
          </Takeaway>

          <RealWorld title="Why the benchmark matters">
            RSA keys protect much of today&apos;s internet. The falling
            estimates are why standards bodies published post-quantum
            replacements in 2024; <LessonLink id="post_quantum_cryptography" /> covers them.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Why does the model's 9.03 million differ from Gidney and Ekerå's 20 million, though both use the same logical counts and the same distance of 27?"
          answer="The model counts only the code patches that hold the logical qubits. The paper also pays for the magic state factories and the routing space between patches, which roughly doubles the count."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-roadmap') && (
      <Part
        id="part-roadmap"
        index={8}
        eyebrow="Roadmaps"
        title="Reading a roadmap as a set of dated claims"
        lede="Companies publish plans for fault tolerant machines. Each plan can be checked against numbers this lesson has taught."
      >
        <Split>
        <Prose>
          <p>
            A <b>roadmap</b> is a company&apos;s public plan: which machines it
            intends to build, and by when. Figure 6 lists four, as each
            company announced them by 2025. They are claims about the future,
            not results, and some earlier roadmap dates have slipped while
            others were met.
          </p>
          <p>
            The tools of this lesson turn a roadmap into questions with
            numerical answers. What Λ does the plan assume, and has any chip
            measured it? What logical error per operation does the planned
            machine need for its stated number of gates? A machine that runs
            100 million logical gates needs a logical error well below
            10⁻⁸ per gate, or the computation fails. How many physical qubits
            per logical qubit does that imply at the measured Λ, and does the
            plan have them?
          </p>
          <p>
            Two further numbers decide whether a fault tolerant machine is
            useful: the <b>cycle time</b>, which sets how long a computation
            takes, and the <b>decoder</b>, which must keep up with the cycles
            in real time. Plans that are vague about either deserve the most
            caution.
          </p>
          <p>
            Running real circuits on today&apos;s processors, and measuring
            their errors yourself, is the subject of{' '}
            <LessonLink id="running_on_hardware" /> and
            <LessonLink id="benchmarking" />.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            A roadmap is a plan. Test it with Λ, the logical error it needs,
            the qubits per logical qubit, the cycle time and the decoder.
          </Takeaway>

          <Trap
            claim="A company's roadmap date is a forecast of when useful quantum computers will exist."
            truth="It is a target the company has chosen to announce. Some targets have been met and some have slipped. The measured numbers, Λ and logical error rates, are the evidence; the dates are not."
          />
        </Rail>
        </Split>

        <Figure
          id="roadmap"
          label="Roadmaps as the companies stated them"
          caption="Four roadmaps as announced by 2025: what each company said it would build and when it said so. Every row is a plan, not a result. Read each one with the questions of this part: what Λ it needs, and what logical error per operation its stated gate count demands."
          wide
        >
          <NrRoadmap />
        </Figure>

        <SelfCheck
          question="A roadmap promises 200 logical qubits running 100 million gates. Roughly what logical error per gate does that need for the computation to succeed most of the time?"
          answer="The expected number of logical faults must stay below about one, so the error per gate must be below about 1/10⁸ = 10⁻⁸. That is a hundred thousand times below the 0.143% per cycle measured at distance 7 in 2024."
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
        lede="Eight claims, each next to the number or figure that supports it."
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
            NISQ machines are limited by F ≈ e to the minus λ. Fault tolerance
            is limited by Λ. The road between them is measured, not
            announced.
          </Takeaway>

          <SelfCheck
            question="A new chip has two-qubit error 0.1% and runs a surface code with Λ = 4. Name one thing it can do that a 0.5%, Λ = 2.14 chip cannot, and one it still cannot do."
            answer="At width 50 it can run brickwork circuits about three times as deep before F falls to 0.01, 82 layers against 27, and it reaches one error in a million cycles at distance 19 instead of 27. It still cannot factor RSA-2048: that needs hundreds of thousands to millions of physical qubits."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here, and so does QTM 10.5, Error Correction and the Road Ahead. The lab below has two benches: a circuit budget that says whether a circuit can run on a NISQ chip, and a fault tolerance bench that turns a measured Λ into a code distance and a qubit count.</>}
        settled={[
          'Say what NISQ means and what separates it from fault tolerance.',
          'Estimate a circuit fidelity from gate counts and error rates.',
          'Find the largest usable depth, and the cost of error mitigation.',
          'Read an advantage claim next to its classical reply.',
          'Project the code distance a target needs from a measured Λ.',
          'Compare resource estimates for RSA-2048 and say why they differ.',
          'Test a roadmap against measured numbers.',
        ]}
        deferred={[
          {
            k: 'Where to go next',
            v: <>Run circuits on a real processor in <LessonLink id="running_on_hardware" />, measure gate errors with <LessonLink id="benchmarking" />, and compare hardware platforms in <LessonLink id="qubit_modalities" />.</>,
          },
          {
            k: 'Not covered',
            v: 'The details of error mitigation methods (zero noise extrapolation, probabilistic error cancellation), qLDPC codes that may need fewer qubits than the surface code, and the engineering of real-time decoders.',
          },
          {
            k: 'Further reading',
            v: 'J. Preskill, "Quantum Computing in the NISQ era and beyond", Quantum 2, 79 (2018). F. Arute et al., Nature 574, 505 (2019), the Sycamore experiment. F. Pan, K. Chen and P. Zhang, Phys. Rev. Lett. 129, 090502 (2022). H.-S. Zhong et al., Science 370, 1460 (2020), Jiuzhang. Y. Kim et al., Nature 618, 500 (2023), the IBM utility experiment. Google Quantum AI, "Quantum error correction below the surface code threshold", Nature (2025; preprint 2024). D. Bluvstein et al., Nature 626, 58 (2024). C. Gidney and M. Ekerå, Quantum 5, 433 (2021; preprint 2019). C. Gidney, "How to factor 2048 bit RSA integers with less than a million noisy qubits" (2025).',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}
